import { CommonModule } from '@angular/common';
import { Component, computed, HostListener, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import pontosColeta from '../../data/pontos-coleta.json';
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
  posicao: { left: string; top: string };
}

@Component({
  selector: 'app-mapa',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, ThemeSwitch],
  templateUrl: './mapa.html',
})
export class Mapa {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthService);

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
  readonly zoomMapa = signal(1);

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
    const precisao = this.zoomMapa() >= 1.15 ? 3 : 2;
    const grupos = new Map<string, PontoColeta[]>();

    this.pontosFiltrados().forEach((ponto) => {
      const chave = `${ponto.lat.toFixed(precisao)},${ponto.lng.toFixed(precisao)}`;
      const grupo = grupos.get(chave) ?? [];
      grupo.push(ponto);
      grupos.set(chave, grupo);
    });

    return Array.from(grupos.entries(), ([id, pontos], indice) => ({
      id,
      pontos,
      categoriaId: pontos[0].categoriasAceitas[0],
      posicao: this.posicaoPin(indice)
    }));
  });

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
    this.zoomMapa.update((zoom) => Math.min(1.35, Math.max(0.85, zoom + delta)));
  }

  selecionarMarcador(marcador: MarcadorMapa): void {
    if (marcador.pontos.length > 1) {
      this.ajustarZoom(0.15);
      return;
    }

    this.selecionarPonto(marcador.pontos[0]);
  }

  marcadorSelecionado(marcador: MarcadorMapa): boolean {
    return marcador.pontos.some((ponto) => ponto.id === this.pontoSelecionado()?.id);
  }

  marcadorEmHover(marcador: MarcadorMapa): boolean {
    return marcador.pontos.some((ponto) => ponto.id === this.pontoEmHover());
  }

  abrirMapaComLocaisProximos(): void {
    this.usarMinhaLocalizacao();
  }

  usarMinhaLocalizacao(): void {
    if (!navigator.geolocation) {
      this.mensagemLocalizacao.set('Este navegador não oferece suporte à localização.');
      return;
    }

    const janela = window.open('about:blank', '_blank');
    if (!janela) {
      this.mensagemLocalizacao.set('Permita a abertura de novas janelas para usar sua localização.');
      return;
    }
    janela.opener = null;
    this.mensagemLocalizacao.set('Obtendo sua localização...');

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const consulta = encodeURIComponent(`ecopontos perto de ${coords.latitude},${coords.longitude}`);
        if (janela.closed) {
          this.mensagemLocalizacao.set('A aba de localização foi fechada antes de abrir o Google Maps.');
          return;
        }
        janela.location.href = `https://www.google.com/maps/search/?api=1&query=${consulta}`;
        this.mensagemLocalizacao.set('Abrindo pontos próximos no Google Maps.');
      },
      (error: GeolocationPositionError) => {
        janela.close();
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

  posicaoPin(indice: number): { left: string; top: string } {
    const posicoes = [
      { left: 18, top: 28 }, { left: 36, top: 55 }, { left: 57, top: 36 },
      { left: 76, top: 24 }, { left: 70, top: 68 }, { left: 30, top: 76 },
      { left: 49, top: 18 }, { left: 86, top: 47 }, { left: 14, top: 55 }
    ];
    const posicao = posicoes[indice % posicoes.length];
    const repeticao = Math.floor(indice / posicoes.length);
    return {
      left: `${Math.min(posicao.left + repeticao * 2, 92)}%`,
      top: `${Math.min(posicao.top + repeticao * 2, 84)}%`
    };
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
