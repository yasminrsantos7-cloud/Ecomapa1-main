import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import {
  BadgeProgresso,
  DadosProgresso,
  PerfilProgresso,
  ProgressoConquistas,
  RegistroProgresso,
  resumirDescartesPorMaterial,
} from '../../services/progresso-conquistas';
import { AuthService } from '../../services/auth.service';
import { AccountMenu } from '../../shared/account-menu';
import { ThemeSwitch } from '../../shared/theme-switch';

export type Badge = BadgeProgresso;
export type HistoricoDescarte = RegistroProgresso;
export type PerfilUsuario = PerfilProgresso;

// Metas das medalhas. Os valores foram aumentados para que as conquistas
// exijam mais esforço: antes bastavam 500 pontos, 10 descartes e o nível 5
// com 1.000 pontos, o que era alcançado muito rápido.
export const META_PRIMEIRO_PASSO_DESCARTES = 1;
export const META_AMIGO_PONTOS = 2000;
export const META_GUARDIAO_DESCARTES = 25;
export const META_EMBAIXADOR_NIVEL = 10;
export const META_EMBAIXADOR_PONTOS = 5000;

@Component({
  selector: 'app-conquistas',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, AccountMenu, ThemeSwitch],
  templateUrl: './conquistas.html',
  styleUrls: ['./conquistas.css']
})
export class Conquistas implements OnInit {
  private readonly progressoConquistas = inject(ProgressoConquistas);
  private chaveProgresso: string | null = null;

  constructor(private readonly router: Router, readonly auth: AuthService) {}

  menuAberto = false;

  menuItens = [
    { rotulo: 'Início', link: '/inicio' },
    { rotulo: 'Guia', link: '/guia' },
    { rotulo: 'Mapa', link: '/mapa' },
    { rotulo: 'Conquistas', link: '/conquistas' }, 
  ];

  private readonly materiaisResumo = [
    { material: 'Plástico', chave: 'Plástico', icone: 'water_bottle_large', cor: 'var(--material-plastic)' },
    { material: 'Papel', chave: 'Papel e papelão', icone: 'description', cor: 'var(--material-paper)' },
    { material: 'Vidro', chave: 'Vidro', icone: 'glass_cup', cor: 'var(--material-glass)' },
    { material: 'Metal', chave: 'Metal', icone: 'home_improvement_and_tools', cor: 'var(--material-metal)' },
    { material: 'Eletrônico', chave: 'Resíduos eletrônicos', icone: 'devices_other', cor: 'var(--material-electronics)' },
    { material: 'Medicamentos', chave: 'Medicamentos', icone: 'medication_liquid', cor: 'var(--material-medicine)' },
    { material: 'Pilhas/Baterias', chave: 'Pilhas e baterias', icone: 'battery_profile', cor: 'var(--material-battery)' },
  ] as const;

  perfil: PerfilUsuario = {
    nome: 'Novo Eco Cidadão',
    nivel: 1,
    xpAtual: 0,
    xpProximoNivel: 100,
    pontosAcumulados: 0,
    totalDescartes: 0,
    estagioHorta: 'Semente Plantada'
  };

  pontosColeta = [
    { nome: 'Ecoponto Ladeira da Praça', endereco: 'Ladeira da Praça, 27 - Centro Histórico' },
    { nome: 'Ecoponto Portão da Piedade', endereco: 'R. Portão da Piedade, 155 - Dois de Julho' },
    { nome: 'Ecoponto Conselheiro Junqueira Ayres', endereco: 'Rua Conselheiro Junqueira Ayres, 165 - Barris' },
    { nome: 'Ecoponto Vasco da Gama', endereco: 'Av. Vasco da Gama, 437 - Engenho Velho de Brotas' },
    { nome: 'Ecoponto Granjas Rurais', endereco: 'R. da Mauritânia, 4 - Granjas Rurais' },
    { nome: 'Ponto de Pilhas Conselheiro Junqueira Ayres', endereco: 'Rua Conselheiro Junqueira Ayres, 8 - Barris' },
    { nome: 'Ponto de Pilhas Almeida Couto', endereco: 'Praça Conselheiro Almeida Couto, 6 - Nazaré' },
    { nome: 'Ponto de Pilhas Frederico Costa', endereco: 'R. Frederico Costa, 123 - Brotas' },
    { nome: 'Ponto de Pilhas Conselheiro Junqueira Ayres 2', endereco: 'Rua Conselheiro Junqueira Ayres, 8 - Barris' },
    { nome: 'Ponto de Pilhas Sete de Setembro', endereco: 'Av. Sete de Setembro, 122 - Centro' },
    { nome: 'Ponto de Medicamentos Miguel Calmon', endereco: 'R. Miguel Calmon, 37 - Comércio' },
    { nome: 'Ponto de Medicamentos Joana Angélica', endereco: 'Av. Joana Angélica, 924 - Nazaré' },
    { nome: 'Ponto de Medicamentos Joana Angélica 2', endereco: 'Av. Joana Angélica, 924 - Nazaré' },
    { nome: 'Ponto de Medicamentos Sabino Silva', endereco: 'R. Prof. Sabino Silva, 674 - Ondina' },
    { nome: 'Ponto de Medicamentos Dom João VI', endereco: 'Av. Dom João VI, 446 - Candeal' },
    { nome: 'Ponto de Metais Porto Seco', endereco: 'Rodovia BR-324, Km 618 - Porto Seco' },
    { nome: 'Ponto de Metais R. Chile', endereco: 'R. Chile, 15 - Centro Histórico' },
    { nome: 'Ponto de Metais Nova República', endereco: 'Av. Nova República, 489 - Pituba' },
    { nome: 'Ponto de Metais Tancredo Neves', endereco: 'Av. Tancredo Neves, 3133 - Caminho das Árvores' },
    { nome: 'Ponto de Plásticos Aloísio de Carvalho Filho', endereco: 'R. Prof. Aloísio de Carvalho Filho, 74 - Engenho Velho de Brotas' },
    { nome: 'Ponto de Plásticos Nova República', endereco: 'R. Nova República, 423 - Santa Cruz' },
    { nome: 'Ponto de Plásticos Nova República 2', endereco: 'Av. Nova República, 489 - Pituba' },
    { nome: 'Ponto de Plásticos Mauritânia', endereco: 'R. da Mauritânia, 4 - Granjas Rurais' },
    { nome: 'Ponto de Papel Ladeira da Independência', endereco: 'Ladeira da Independência, 57 - Tororó' },
    { nome: 'Ponto de Papel Cônego Pereira', endereco: 'R. Cônego Pereira, 179 - Barbalho' },
    { nome: 'Ponto de Papel Porto Seco', endereco: 'Rodovia BR-324, Km 618 - Porto Seco' },
    { nome: 'Ponto de Papel Aloísio de Carvalho Filho', endereco: 'R. Prof. Aloísio de Carvalho Filho, 74 - Engenho Velho de Brotas' },
    { nome: 'Ponto de Papel Cônego Pereira 2', endereco: 'R. Cônego Pereira, 179 - Barbalho' },
    { nome: 'Ponto de Vidro Santos Titara', endereco: 'R. Santos Titara, 22 - Massaranduba' },
    { nome: 'Ponto de Vidro Santos Titara 2', endereco: 'R. Santos Titara, 22 - Massaranduba' },
    { nome: 'Ponto de Vidro Ladeira da Independência', endereco: 'Ladeira da Independência, 57 - Tororó' },
    { nome: 'Ponto de Vidro Aloísio de Carvalho Filho', endereco: 'R. Prof. Aloísio de Carvalho Filho, 74 - Engenho Velho de Brotas' },
    { nome: 'Ponto de Vidro Aloísio de Carvalho Filho 2', endereco: 'R. Prof. Aloísio de Carvalho Filho, 74 - Engenho Velho de Brotas' }
  ];

  badges: Badge[] = [
    {
      id: '1',
      titulo: 'Primeiro Passo',
      descricao: `Realize o seu ${META_PRIMEIRO_PASSO_DESCARTES}º descarte no aplicativo.`,
      desbloqueado: false,
      progresso: 0
    },
    {
      id: '2',
      titulo: 'Amigo do Meio Ambiente',
      descricao: `Acumule ${META_AMIGO_PONTOS.toLocaleString('pt-BR')} pontos em descartes.`,
      desbloqueado: false,
      progresso: 0
    },
    {
      id: '3',
      titulo: 'Guardião da Natureza',
      descricao: `Realize ${META_GUARDIAO_DESCARTES} descartes de resíduos.`,
      desbloqueado: false,
      progresso: 0
    },
    {
      id: '4',
      titulo: 'Embaixador da Reciclagem',
      descricao: `Alcance o nível ${META_EMBAIXADOR_NIVEL} e acumule ${META_EMBAIXADOR_PONTOS.toLocaleString('pt-BR')} pontos.`,
      desbloqueado: false,
      progresso: 0
    }
  ];

  historico: HistoricoDescarte[] = [];

  materialSelecionado = '';
  pontoSelecionado = '';

  ngOnInit(): void {
    this.chaveProgresso = this.progressoConquistas.obterChaveDoUsuarioAtual();
    this.carregarDadosDoNavegador();
  }

  private obterPontosPorMaterial(material: string): number {
    if (material.includes('Eletrônicos')) return 200;
    if (material.includes('Vidro')) return 150;
    if (material.includes('Metal')) return 120;
    if (material.includes('Plástico')) return 100;
    if (material.includes('Papel')) return 80;
    return 100;
  }

  registrarDescarte(
    material: string = this.materialSelecionado,
    ponto: string = this.pontoSelecionado
  ): void {
    const pontosGanhos = this.obterPontosPorMaterial(material);

    this.perfil.totalDescartes += 1;
    this.perfil.pontosAcumulados += pontosGanhos;
    this.perfil.xpAtual += pontosGanhos;

    const novoRegistro: HistoricoDescarte = {
      id: Date.now().toString(),
      data: new Date().toLocaleDateString('pt-BR'),
      material,
      pontoColeta: ponto,
      pontosGanhos
    };
    this.historico.unshift(novoRegistro);

    while (this.perfil.xpAtual >= this.perfil.xpProximoNivel) {
      this.perfil.xpAtual -= this.perfil.xpProximoNivel;
      this.perfil.nivel += 1;
      this.perfil.xpProximoNivel = Math.round(this.perfil.xpProximoNivel * 1.5);
    }

    this.atualizarHorta();
    this.atualizarBadges();
    this.salvarDadosNoNavegador();
  }

  atualizarHorta(): void {
    if (this.perfil.nivel === 1) {
      if (this.perfil.totalDescartes === 0) {
        this.perfil.estagioHorta = 'Semente Plantada';
      } else {
        this.perfil.estagioHorta = 'Primeiros Brotos';
      }
    } else if (this.perfil.nivel === 2) {
      this.perfil.estagioHorta = 'Muda em Crescimento';
    } else if (this.perfil.nivel === 3) {
      this.perfil.estagioHorta = 'Planta Com Flores';
    } else {
      this.perfil.estagioHorta = 'Árvore Frutífera Aterrada';
    }
  }

  atualizarBadges(): void {
    const b1 = this.badges.find(b => b.id === '1');
    if (b1) {
      b1.progresso = Math.min((this.perfil.totalDescartes / META_PRIMEIRO_PASSO_DESCARTES) * 100, 100);
      const atingiu = this.perfil.totalDescartes >= META_PRIMEIRO_PASSO_DESCARTES;
      if (atingiu && !b1.desbloqueado) {
        b1.desbloqueado = true;
        b1.dataDesbloqueio = new Date().toLocaleDateString('pt-BR');
      } else if (!atingiu) {
        b1.desbloqueado = false;
        delete b1.dataDesbloqueio;
      }
    }

    const b2 = this.badges.find(b => b.id === '2');
    if (b2) {
      b2.progresso = Math.min((this.perfil.pontosAcumulados / META_AMIGO_PONTOS) * 100, 100);
      const atingiu = this.perfil.pontosAcumulados >= META_AMIGO_PONTOS;
      if (atingiu && !b2.desbloqueado) {
        b2.desbloqueado = true;
        b2.dataDesbloqueio = new Date().toLocaleDateString('pt-BR');
      } else if (!atingiu) {
        b2.desbloqueado = false;
        delete b2.dataDesbloqueio;
      }
    }

    const b3 = this.badges.find(b => b.id === '3');
    if (b3) {
      b3.progresso = Math.min((this.perfil.totalDescartes / META_GUARDIAO_DESCARTES) * 100, 100);
      const atingiu = this.perfil.totalDescartes >= META_GUARDIAO_DESCARTES;
      if (atingiu && !b3.desbloqueado) {
        b3.desbloqueado = true;
        b3.dataDesbloqueio = new Date().toLocaleDateString('pt-BR');
      } else if (!atingiu) {
        b3.desbloqueado = false;
        delete b3.dataDesbloqueio;
      }
    }

    const b4 = this.badges.find(b => b.id === '4');
    if (b4) {
      const progNivel = (this.perfil.nivel / META_EMBAIXADOR_NIVEL) * 50;
      const progPontos = (this.perfil.pontosAcumulados / META_EMBAIXADOR_PONTOS) * 50;
      b4.progresso = Math.min(Math.round(progNivel + progPontos), 100);
      const atingiu = this.perfil.nivel >= META_EMBAIXADOR_NIVEL && this.perfil.pontosAcumulados >= META_EMBAIXADOR_PONTOS;
      if (atingiu && !b4.desbloqueado) {
        b4.desbloqueado = true;
        b4.dataDesbloqueio = new Date().toLocaleDateString('pt-BR');
      } else if (!atingiu) {
        b4.desbloqueado = false;
        delete b4.dataDesbloqueio;
      }
    }
  }

  calcularPorcentagemXp(): number {
    if (this.perfil.xpProximoNivel === 0) return 0;
    return Math.min(Math.round((this.perfil.xpAtual / this.perfil.xpProximoNivel) * 100), 100);
  }

  get contagensPorMaterial() {
    const quantidades = Object.fromEntries(
      resumirDescartesPorMaterial(this.historico).map(({ material, quantidade }) => [material, quantidade]),
    ) as Record<string, number>;

    return this.materiaisResumo.map(({ chave, ...item }) => ({
      ...item,
      quantidade: quantidades[chave] ?? 0,
    }));
  }

  get tiposDescartados(): number {
    return this.contagensPorMaterial.filter(({ quantidade }) => quantidade > 0).length;
  }

  get conquistasObtidas(): number {
    return this.badges.filter(({ desbloqueado }) => desbloqueado).length;
  }

  get conquistasEmAndamento(): number {
    return this.badges.filter(({ desbloqueado, progresso }) => !desbloqueado && progresso > 0).length;
  }

  progressoDaConquista(badge: Badge): string {
    switch (badge.id) {
      case '1':
        return `${this.perfil.totalDescartes}/${META_PRIMEIRO_PASSO_DESCARTES} descarte`;
      case '2':
        return `${this.perfil.pontosAcumulados}/${META_AMIGO_PONTOS.toLocaleString('pt-BR')} pontos`;
      case '3':
        return `${this.perfil.totalDescartes}/${META_GUARDIAO_DESCARTES} descartes`;
      case '4':
        return `Nível ${this.perfil.nivel}/${META_EMBAIXADOR_NIVEL}; ${this.perfil.pontosAcumulados}/${META_EMBAIXADOR_PONTOS.toLocaleString('pt-BR')} pontos`;
      default:
        return `${badge.progresso}%`;
    }
  }

  faltaParaConquista(badge: Badge): string {
    switch (badge.id) {
      case '1': {
        const faltam = Math.max(0, META_PRIMEIRO_PASSO_DESCARTES - this.perfil.totalDescartes);
        return `${faltam} descarte${faltam === 1 ? '' : 's'}`;
      }
      case '2':
        return `${Math.max(0, META_AMIGO_PONTOS - this.perfil.pontosAcumulados).toLocaleString('pt-BR')} pontos`;
      case '3': {
        const faltam = Math.max(0, META_GUARDIAO_DESCARTES - this.perfil.totalDescartes);
        return `${faltam} descarte${faltam === 1 ? '' : 's'}`;
      }
      case '4':
        return `${Math.max(0, META_EMBAIXADOR_NIVEL - this.perfil.nivel)} níveis e ${Math.max(0, META_EMBAIXADOR_PONTOS - this.perfil.pontosAcumulados).toLocaleString('pt-BR')} pontos`;
      default:
        return 'meta não cadastrada';
    }
  }

  salvarDadosNoNavegador(): void {
    const dados: DadosProgresso = {
      perfil: this.perfil,
      badges: this.badges,
      historico: this.historico
    };
    this.progressoConquistas.salvar(this.chaveProgresso, dados);
  }

  carregarDadosDoNavegador(): void {
    const dados = this.progressoConquistas.carregar(this.chaveProgresso);
    if (!dados) return;
    this.perfil = dados.perfil;
    this.badges = dados.badges;
    this.historico = dados.historico;
    // Sincroniza descrições e desbloqueios já salvos com as metas atuais,
    // para que medalhas antigas não permaneçam fáceis após o aumento.
    const descricoes: Record<string, string> = {
      '1': `Realize o seu ${META_PRIMEIRO_PASSO_DESCARTES}º descarte no aplicativo.`,
      '2': `Acumule ${META_AMIGO_PONTOS.toLocaleString('pt-BR')} pontos em descartes.`,
      '3': `Realize ${META_GUARDIAO_DESCARTES} descartes de resíduos.`,
      '4': `Alcance o nível ${META_EMBAIXADOR_NIVEL} e acumule ${META_EMBAIXADOR_PONTOS.toLocaleString('pt-BR')} pontos.`,
    };
    for (const badge of this.badges) {
      if (descricoes[badge.id]) badge.descricao = descricoes[badge.id];
    }
    this.atualizarBadges();
  }

  resetarProgresso(): void {
    if (confirm('Deseja zerar todo o seu progresso?')) {
      this.progressoConquistas.limpar(this.chaveProgresso);
      window.location.reload();
    }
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
