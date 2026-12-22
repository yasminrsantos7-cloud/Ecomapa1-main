import { CommonModule } from '@angular/common';
import { Component, HostListener } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AccountMenu } from '../../shared/account-menu';
import { ThemeSwitch } from '../../shared/theme-switch';
import { AuthService } from '../../services/auth.service';

interface ResiduoCategoria {
  id: string;
  nome: string;
  icone: string;
  termosBusca: string[];
  taxaReciclagem: number | null;
  escopoIndicador: string;
  observacao: string;
  destino: string;
  tipoDestino: string;
  corCategoria: string;
  corCategoriaClara: string;
  fonteNome: string;
  fonteUrl: string;
}

export interface MetricaDashboard {
  titulo: string;
  icone: string;
  valorPesquisado: string;
  dica: string;
  fonteNome: string;
  fonteUrl: string;
}

@Component({
  selector: 'app-inicio',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, AccountMenu, ThemeSwitch],
  templateUrl: './inicio.html',
  styleUrls: ['./inicio.css']
})
export class Inicio {
  termoBusca = '';
  menuAberto = false;
  modoDashboard = false;
  itemPesquisadoNome = '';

  menuItens = [
    { rotulo: 'Início', link: '/inicio' },
    { rotulo: 'Guia', link: '/guia' },
    { rotulo: 'Mapa', link: '/mapa' },
   
  ];

  menuCabecalho: { rotulo: string; link: string }[] = [];

  readonly categorias: ResiduoCategoria[] = [
    {
      id: 'plastico', nome: 'Plástico', icone: 'water_bottle_large',
      termosBusca: ['plastico', 'pet', 'garrafa pet', 'sacola plastica'],
      taxaReciclagem: 20.6,
      escopoIndicador: 'Plásticos pós-consumo reciclados mecanicamente no Brasil, 2023.',
      observacao: 'Para embalagens plásticas, o índice foi 24,3% em 2023. Os dois números usam escopos diferentes.',
      destino: 'Coleta seletiva (lixeira vermelha) ou ecoponto que aceite plástico',
      tipoDestino: 'vermelha', corCategoria: 'var(--material-plastic)', corCategoriaClara: 'var(--surface-2)',
      fonteNome: 'ABIPLAST / PICPlast', fonteUrl: 'https://www.abiplast.org.br/noticias/reciclagem-de-plasticos-no-brasil-estudo-aponta-indice-de-243-para-as-embalagens-em-2023/'
    },
    {
      id: 'papel', nome: 'Papel', icone: 'description',
      termosBusca: ['papel', 'papelao', 'jornal', 'caixa de papelao'],
      taxaReciclagem: 60.4,
      escopoIndicador: 'Todos os tipos de papel reciclados no Brasil, 2025.',
      observacao: 'Considerando apenas embalagens de papel, o índice publicado foi 66,9% em 2025.',
      destino: 'Coleta seletiva (lixeira azul) ou ecoponto que aceite papel',
      tipoDestino: 'azul', corCategoria: 'var(--material-paper)', corCategoriaClara: 'var(--surface-2)',
      fonteNome: 'Empapel / Ibá', fonteUrl: 'https://empapel.org.br/reciclagem-de-papel-no-brasil-alcanca-indice-de-604/'
    },
    {
      id: 'vidro', nome: 'Vidro', icone: 'glass_cup',
      termosBusca: ['vidro', 'garrafa de vidro', 'pote de vidro'],
      taxaReciclagem: 25.1,
      escopoIndicador: 'Embalagens de vidro certificadas que retornaram à indústria no Brasil, 2024.',
      observacao: 'O índice de 30,2% citado pela gestora é uma estimativa de destinação; não é a mesma métrica certificada.',
      destino: 'Coleta seletiva (lixeira verde) ou ecoponto que aceite vidro',
      tipoDestino: 'verde', corCategoria: 'var(--material-glass)', corCategoriaClara: 'var(--surface-2)',
      fonteNome: 'ABRAVIDRO / Circula Vidro', fonteUrl: 'https://abravidro.org.br/punoticias/meta-de-reciclagem-de-vidro-em-2024-e-alcancada-no-brasil'
    },
    {
      id: 'metal', nome: 'Metal', icone: 'home_improvement_and_tools',
      termosBusca: ['metal', 'lata', 'aluminio', 'aço', 'aco', 'ferro'],
      taxaReciclagem: null,
      escopoIndicador: 'Não há uma taxa única publicada que represente todos os metais.',
      observacao: 'Índices de latas de alumínio são específicos desse produto e não representam aço ou outros metais.',
      destino: 'Coleta seletiva (lixeira amarela) ou ecoponto que aceite metal',
      tipoDestino: 'amarela', corCategoria: 'var(--material-metal)', corCategoriaClara: 'var(--surface-2)',
      fonteNome: 'Abralatas', fonteUrl: 'https://abralatas.org.br/wp-content/uploads/2024/11/RELATORIO_ESG_ABRALATAS_2024_compressed.pdf'
    },
    {
      id: 'eletronico', nome: 'Eletrônico', icone: 'devices_other',
      termosBusca: ['eletronico', 'eletroeletronico', 'celular', 'computador', 'televisao', 'notebook'],
      taxaReciclagem: 22.3,
      escopoIndicador: 'Resíduos eletrônicos formalmente coletados e reciclados no mundo, 2022.',
      observacao: 'É um dado global, não uma taxa específica do Brasil.',
      destino: 'Ponto de recebimento de eletroeletrônicos (logística reversa)',
      tipoDestino: 'especial', corCategoria: 'var(--material-electronics)', corCategoriaClara: 'var(--surface-2)',
      fonteNome: 'Global E-waste Monitor 2024 (UNITAR / ITU)', fonteUrl: 'https://ewastemonitor.info/the-global-e-waste-monitor-2024/'
    },
    {
      id: 'medicamentos', nome: 'Medicamentos', icone: 'medication_liquid',
      termosBusca: ['medicamento', 'medicamentos', 'remedio', 'remedios', 'farmaco', 'farmacos', 'farmacia', 'farmacias'],
      taxaReciclagem: null,
      escopoIndicador: 'Não há uma taxa única apresentada para todos os medicamentos.',
      observacao: 'Devolva medicamentos vencidos ou em desuso em farmácia ou unidade participante; não descarte na pia ou no vaso.',
      destino: 'Ponto de coleta em farmácia ou unidade participante da logística reversa',
      tipoDestino: 'farmacia', corCategoria: 'var(--material-medicine)', corCategoriaClara: 'var(--surface-2)',
      fonteNome: 'Decreto Federal nº 10.388/2020', fonteUrl: 'https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2020/decreto/d10388.htm'
    },
    {
      id: 'pilhas', nome: 'Pilhas/Baterias', icone: 'battery_profile',
      termosBusca: ['pilha', 'bateria', 'baterias'],
      taxaReciclagem: null,
      escopoIndicador: 'Não há uma taxa única comparável para todos os tipos de pilhas e baterias.',
      observacao: 'Entregue em ponto de recebimento; os sistemas de logística reversa e metas dependem do tipo de bateria.',
      destino: 'Ponto de coleta de pilhas e baterias (logística reversa)',
      tipoDestino: 'especial', corCategoria: 'var(--material-battery)', corCategoriaClara: 'var(--surface-2)',
      fonteNome: 'Resolução CONAMA nº 401/2008', fonteUrl: 'https://conama.mma.gov.br/?option=com_sisconama&task=arquivo.download&id=570'
    }
  ];

  metricasDashboard: MetricaDashboard[] = [];
  readonly idsComparacao: string[] = [];
  comparacaoAberta = false;

  get categoriasEmComparacao(): ResiduoCategoria[] {
    return this.idsComparacao
      .map((id) => this.categorias.find((categoria) => categoria.id === id))
      .filter((categoria): categoria is ResiduoCategoria => categoria !== undefined);
  }

  constructor(private router: Router, private readonly auth: AuthService) {}

  buscarResiduo(): void {
    const busca = this.termoBusca.trim();
    if (!busca) {
      this.limparBusca();
      return;
    }

    this.itemPesquisadoNome = busca;
    this.modoDashboard = true;

    this.metricasDashboard = this.obterMetricasDashboard(busca);
  }

  private obterMetricasDashboard(busca: string): MetricaDashboard[] {
    const buscaNormalizada = this.normalizarTexto(busca);
    const categoria = this.categorias.find((item) =>
      item.termosBusca.some((termo) =>
        ` ${buscaNormalizada} `.includes(` ${this.normalizarTexto(termo)} `)
      )
    );

    if (!categoria) {
      return [{
        titulo: 'Informação não cadastrada',
        icone: 'info',
        valorPesquisado: 'Sem dados validados',
        dica: 'Pesquise por plástico, papel, vidro, metal, eletrônico, medicamento ou pilha/bateria.',
        fonteNome: 'EcoMapa',
        fonteUrl: ''
      }];
    }

    return [
      {
        titulo: 'Indicador publicado',
        icone: 'recycling',
        valorPesquisado: categoria.taxaReciclagem === null
          ? 'Sem percentual único'
          : `${categoria.taxaReciclagem.toLocaleString('pt-BR')}%`,
        dica: categoria.escopoIndicador,
        fonteNome: categoria.fonteNome,
        fonteUrl: categoria.fonteUrl
      },
      {
        titulo: 'Observação',
        icone: 'info',
        valorPesquisado: categoria.nome,
        dica: categoria.observacao,
        fonteNome: categoria.fonteNome,
        fonteUrl: categoria.fonteUrl
      },
      {
        titulo: 'Destino recomendado',
        icone: 'location_on',
        valorPesquisado: categoria.destino,
        dica: 'Confirme as regras de aceitação do serviço de coleta da sua cidade.',
        fonteNome: categoria.fonteNome,
        fonteUrl: categoria.fonteUrl
      }
    ];
  }

  private normalizarTexto(texto: string): string {
    return texto
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  limparBusca(): void {
    this.termoBusca = '';
    this.itemPesquisadoNome = '';
    this.modoDashboard = false;
    this.metricasDashboard = [];
  }

  selecionarCategoria(categoria: ResiduoCategoria): void {
    this.termoBusca = categoria.nome;
    this.buscarResiduo();
  }

  alternarComparacao(categoria: ResiduoCategoria): void {
    const indice = this.idsComparacao.indexOf(categoria.id);
    if (indice !== -1) {
      this.idsComparacao.splice(indice, 1);
      return;
    }

    if (this.idsComparacao.length < 3) {
      this.idsComparacao.push(categoria.id);
    }
  }

  abrirComparacao(): void {
    if (this.idsComparacao.length >= 2 && this.idsComparacao.length <= 3) {
      this.comparacaoAberta = true;
    }
  }

  fecharComparacao(): void {
    this.comparacaoAberta = false;
  }

  limparComparacao(): void {
    this.idsComparacao.length = 0;
    this.fecharComparacao();
  }

  estaSelecionadaParaComparar(categoria: ResiduoCategoria): boolean {
    return this.idsComparacao.includes(categoria.id);
  }

  @HostListener('document:keydown.escape')
  fecharComparacaoComEsc(): void {
    this.fecharComparacao();
  }

  alternarMenu(): void {
    this.menuAberto = !this.menuAberto;
  }

  fecharMenu(): void {
    this.menuAberto = false;
  }

  sair(): void {
    this.auth.sair().subscribe(() => this.router.navigate(['/login']));
  }
}
