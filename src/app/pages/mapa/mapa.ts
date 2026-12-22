import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, computed, ElementRef, effect, HostListener, inject, OnDestroy, signal, ViewChild } from '@angular/core';
import { ActivatedRoute, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import * as L from 'leaflet';
import pontosColeta from '../../data/pontos-coleta.json';
import { AccountMenu } from '../../shared/account-menu';
import { ThemeSwitch } from '../../shared/theme-switch';
import { AuthService } from '../../services/auth.service';

export interface PontoColeta {
  id: string;
  nome: string;
  endereco: string;
  distanciaKm: number;
  status: string;
  horario: string;
  avaliacao: number;
  categoriasAceitas: string[];
  lat: number;
  lng: number;
  telefone?: string;
  telefones?: string[];
  idsOriginais?: string[];
}

export interface CategoriaFiltro {
  id: string;
  nome: string;
  icone: string;
}

interface MarcadorMapa {
  id: string;
  pontos: PontoColeta[];
  categoriaId: string;
  lat: number;
  lng: number;
}

@Component({
  selector: 'app-mapa',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, AccountMenu, ThemeSwitch],
  templateUrl: './mapa.html',
})
export class Mapa implements AfterViewInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthService);
  @ViewChild('mapaSatelliteHost') private mapaSatelliteHost?: ElementRef<HTMLDivElement>;
  private mapaSatelite: L.Map | null = null;
  private camadaMarcadores: L.LayerGroup | null = null;

  menuAberto = false;

  menuItens = [
    { rotulo: 'Início', link: '/inicio' },
    { rotulo: 'Guia', link: '/guia' },
    { rotulo: 'Mapa', link: '/mapa' },
    { rotulo: 'Conquistas', link: '/conquistas' },
  ];

  menuCabecalho: { rotulo: string; link: string }[] = [];

  readonly categorias = signal<CategoriaFiltro[]>([
    { id: 'eletronicos', nome: 'Eletrônicos', icone: 'devices_other' },
    { id: 'pilhas', nome: 'Pilhas/Baterias', icone: 'battery_profile' },
    { id: 'medicamentos', nome: 'Medicamentos', icone: 'medication_liquid' },
    { id: 'metais', nome: 'Metais', icone: 'home_improvement_and_tools' },
    { id: 'plasticos', nome: 'Plásticos', icone: 'water_bottle_large' },
    { id: 'papel', nome: 'Papel', icone: 'description' },
    { id: 'vidro', nome: 'Vidro', icone: 'glass_cup' }
  ]);

  readonly categoriaFiltro = signal<string>('');
  readonly categoriasFiltro = signal<string[]>([]);
  readonly termoBusca = signal<string>('');
  readonly pontoSelecionado = signal<PontoColeta | null>(null);
  readonly pontoEmHover = signal<string | null>(null);
  readonly ordemPontos = signal<'proximos' | 'abertos'>('proximos');
  readonly listaRecolhida = signal(false);
  readonly mensagemCopia = signal('');
  readonly mensagemLocalizacao = signal('');
  readonly zoomMapa = signal(13);

  readonly pontos = signal<PontoColeta[]>(pontosColeta);

  constructor() {
    this.route.queryParams
      .pipe(takeUntilDestroyed())
      .subscribe((params) => {
        const categoria = params['categoria'];
        if (typeof categoria !== 'string' || !this.categorias().some((item) => item.id === categoria)) {
          return;
        }

        this.categoriasFiltro.set([categoria]);
        this.categoriaFiltro.set(categoria);
        this.listaRecolhida.set(false);
        this.pontoSelecionado.set(this.pontosFiltrados()[0] ?? null);
      });
  }

  ngAfterViewInit(): void {
    const host = this.mapaSatelliteHost?.nativeElement;
    if (!host) return;

    this.mapaSatelite = L.map(host, { zoomControl: false }).setView([-12.9784, -38.5014], 13);
    L.tileLayer('https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 19,
      attribution: 'Powered by <a href="https://www.esri.com/" target="_blank" rel="noopener noreferrer">Esri</a> | Sources: Esri, Vantor, Earthstar Geographics, and the GIS User Community'
    }).addTo(this.mapaSatelite);
    this.camadaMarcadores = L.layerGroup().addTo(this.mapaSatelite);
    this.mapaSatelite.on('zoomend', () => {
      if (this.mapaSatelite) this.zoomMapa.set(this.mapaSatelite.getZoom());
    });
    this.sincronizarMarcadoresLeaflet(this.marcadoresMapa());
    window.setTimeout(() => this.mapaSatelite?.invalidateSize(), 0);
  }

  ngOnDestroy(): void {
    this.mapaSatelite?.remove();
    this.mapaSatelite = null;
    this.camadaMarcadores = null;
  }

  readonly pontosFiltrados = computed(() => {
    const categoria = this.categoriaFiltro();
    const categorias = this.categoriasFiltro();
    const busca = this.normalizarTexto(this.termoBusca());

    if (!categorias.length && !categoria) {
      return [];
    }

    const filtrados = this.pontos().filter((ponto) => {
      const atendeCategoria = categorias.length > 0
        ? categorias.some((id) => ponto.categoriasAceitas.includes(id))
        : ponto.categoriasAceitas.includes(categoria);
      const atendeBusca =
        !busca ||
        this.normalizarTexto(ponto.nome).includes(busca) ||
        this.normalizarTexto(ponto.endereco).includes(busca);

      return atendeCategoria && atendeBusca;
    });

    return filtrados.sort((a, b) => {
      if (this.ordemPontos() === 'abertos') {
        const statusA = a.status.includes('Aberto');
        const statusB = b.status.includes('Aberto');
        if (statusA !== statusB) return statusA ? -1 : 1;
      }
      return a.distanciaKm - b.distanciaKm;
    });
  });

  readonly marcadoresMapa = computed<MarcadorMapa[]>(() => {
    const precisao = this.zoomMapa() >= 16 ? 5 : 3;
    const grupos = new Map<string, PontoColeta[]>();

    this.pontosFiltrados().forEach((ponto) => {
      const chave = `${ponto.lat.toFixed(precisao)},${ponto.lng.toFixed(precisao)}`;
      const grupo = grupos.get(chave) ?? [];
      grupo.push(ponto);
      grupos.set(chave, grupo);
    });

    return Array.from(grupos.entries(), ([id, pontos]) => ({
      id,
      pontos,
      categoriaId: pontos[0].categoriasAceitas[0],
      lat: pontos.reduce((total, ponto) => total + ponto.lat, 0) / pontos.length,
      lng: pontos.reduce((total, ponto) => total + ponto.lng, 0) / pontos.length
    }));
  });

  private readonly sincronizacaoMarcadores = effect(() => {
    this.sincronizarMarcadoresLeaflet(this.marcadoresMapa());
  });

  private sincronizarMarcadoresLeaflet(marcadores: MarcadorMapa[]): void {
    if (!this.camadaMarcadores) return;
    this.camadaMarcadores.clearLayers();

    for (const marcador of marcadores) {
      const ponto = marcador.pontos[0];
      const item = L.circleMarker([marcador.lat, marcador.lng], {
        radius: marcador.pontos.length > 1 ? 11 : 8,
        color: '#ffffff',
        weight: 2,
        fillColor: this.corCategoria(marcador.categoriaId),
        fillOpacity: 0.98
      });
      item.bindTooltip(marcador.pontos.length > 1
        ? `${marcador.pontos.length} pontos de coleta próximos`
        : ponto.nome);
      item.on('click', () => {
        if (marcador.pontos.length > 1 && this.mapaSatelite) {
          this.mapaSatelite.setView([marcador.lat, marcador.lng], Math.min(this.mapaSatelite.getZoom() + 2, 19));
          return;
        }
        this.selecionarPonto(ponto);
      });
      item.addTo(this.camadaMarcadores);
    }
  }

  filtrarPorCategoria(idCat: string): void {
    const selecionadas = this.categoriasFiltro();
    const atualizadas = selecionadas.includes(idCat)
      ? selecionadas.filter((id) => id !== idCat)
      : [...selecionadas, idCat];
    this.categoriasFiltro.set(atualizadas);
    this.categoriaFiltro.set(atualizadas[0] ?? '');
    this.listaRecolhida.set(false);
    const primeiro = this.pontosFiltrados()[0] ?? null;
    if (primeiro) {
      this.selecionarPonto(primeiro);
    } else {
      this.pontoSelecionado.set(null);
    }
  }

  limparFiltros(): void {
    this.categoriasFiltro.set([]);
    this.categoriaFiltro.set('');
    this.termoBusca.set('');
    this.pontoSelecionado.set(null);
  }

  definirOrdem(ordem: 'proximos' | 'abertos'): void {
    this.ordemPontos.set(ordem);
  }

  atualizarOrdem(event: Event): void {
    const valor = (event.target as HTMLSelectElement).value;
    if (valor === 'proximos' || valor === 'abertos') {
      this.definirOrdem(valor);
    }
  }

  alternarListaMobile(): void {
    this.listaRecolhida.update((recolhida) => !recolhida);
  }

  categoriaDoPonto(ponto: PontoColeta): CategoriaFiltro | undefined {
    const id = ponto.categoriasAceitas[0];
    return this.categorias().find((categoria) => categoria.id === id);
  }

  categoriasAceitasNoLocal(ponto: PontoColeta): string[] {
    const endereco = this.normalizarTexto(ponto.endereco);
    const categoriasDoLocal = this.pontos()
      .filter((outro) => outro.lat === ponto.lat
        && outro.lng === ponto.lng
        && this.normalizarTexto(outro.endereco) === endereco)
      .flatMap((outro) => outro.categoriasAceitas);
    const categoriasUnicas = new Set(categoriasDoLocal);

    return this.categorias()
      .map((categoria) => categoria.id)
      .filter((id) => categoriasUnicas.has(id));
  }

  nomeCategoria(id: string): string {
    return this.categorias().find((categoria) => categoria.id === id)?.nome
      ?? id.replace(/^./, (letra) => letra.toUpperCase());
  }

  corCategoria(id: string): string {
    const cores: Record<string, string> = {
      eletronicos: 'var(--material-electronics)',
      pilhas: 'var(--material-battery)',
      medicamentos: 'var(--material-medicine)',
      metais: 'var(--material-metal)',
      plasticos: 'var(--material-plastic)',
      papel: 'var(--material-paper)',
      vidro: 'var(--material-glass)'
    };
    return cores[id] ?? 'var(--primary)';
  }

  corCategoriaClara(_id: string): string {
    return 'var(--surface-2)';
  }

  ajustarZoom(delta: number): void {
    if (!this.mapaSatelite) return;
    if (delta > 0) this.mapaSatelite.zoomIn(Math.round(delta));
    else if (delta < 0) this.mapaSatelite.zoomOut(Math.round(Math.abs(delta)));
  }

  abrirMapaComLocaisProximos(): void {
    this.usarMinhaLocalizacao();
  }

  usarMinhaLocalizacao(): void {
    if (!navigator.geolocation) {
      this.mensagemLocalizacao.set('Este navegador não oferece suporte à localização.');
      return;
    }

    this.mensagemLocalizacao.set('Obtendo sua localização...');

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        this.mapaSatelite?.setView([coords.latitude, coords.longitude], 16);
        this.mensagemLocalizacao.set('Mapa centralizado na sua localização.');
      },
      (error: GeolocationPositionError) => {
        const mensagem = error.code === error.PERMISSION_DENIED
          ? 'Permita o acesso à localização para encontrar pontos próximos.'
          : error.code === error.TIMEOUT
            ? 'A localização demorou demais. Tente novamente.'
            : 'Não foi possível obter sua localização.';
        this.mensagemLocalizacao.set(mensagem);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
    );
  }

  @HostListener('window:resize')
  redimensionarMapa(): void {
    this.mapaSatelite?.invalidateSize();
  }

  textoHorarioStatus(ponto: PontoColeta): string {
    const [abertura, fechamento] = ponto.horario.split(' - ');
    return ponto.status.includes('Aberto')
      ? `Fecha às ${fechamento ?? '—'}`
      : `Abre às ${abertura ?? '—'}`;
  }

  private normalizarTexto(texto: string): string {
    return texto
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  async copiarEndereco(endereco: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(endereco);
      this.mensagemCopia.set('Endereço copiado');
    } catch (error) {
      console.error('Não foi possível copiar o endereço.', error);
      this.mensagemCopia.set('Não foi possível copiar o endereço');
    }
  }

  atualizarBusca(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.termoBusca.set(input.value);
    this.mensagemLocalizacao.set('');
    const primeiro = this.pontosFiltrados()[0] ?? null;
    this.pontoSelecionado.set(primeiro);
  }

  pesquisarNoGoogleMaps(): void {
    const busca = this.termoBusca().trim();

    if (!busca) {
      this.mensagemLocalizacao.set('Digite um endereço, bairro ou nome de ecoponto para pesquisar.');
      return;
    }

    this.mensagemLocalizacao.set('');
    const consulta = encodeURIComponent(busca);
    window.open(`https://www.google.com/maps/search/?api=1&query=${consulta}`, '_blank', 'noopener,noreferrer');
  }

  selecionarPonto(ponto: PontoColeta): void {
    this.pontoSelecionado.set(ponto);
    this.listaRecolhida.set(false);
    this.mapaSatelite?.flyTo([ponto.lat, ponto.lng], Math.max(this.mapaSatelite.getZoom(), 15), { duration: 0.6 });
    setTimeout(() => {
      document.getElementById(`ponto-${ponto.id}`)?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest'
      });
    });
  }

  @HostListener('document:keydown.escape')
  fecharDetalhesComEsc(): void {
    this.pontoSelecionado.set(null);
  }

  tracarRota(ponto: PontoColeta): void {
    const destino = encodeURIComponent(ponto.endereco);
    const url = `https://www.google.com/maps/dir/?api=1&destination=${destino}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  navegarPara(rota: string): void {
    this.router.navigate([`/${rota}`]);
  }

  sair(): void {
    this.auth.sair().subscribe(() => this.router.navigate(['/login']));
  }

  alternarMenu(): void {
    this.menuAberto = !this.menuAberto;
  }

  fecharMenu(): void {
    this.menuAberto = false;
  }
}

function mensagemLocalizacao() {
  throw new Error('Function not implemented.');
}
