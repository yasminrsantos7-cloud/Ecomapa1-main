import { Injectable } from '@angular/core';

export interface BadgeProgresso {
  id: string;
  titulo: string;
  descricao: string;
  desbloqueado: boolean;
  dataDesbloqueio?: string;
  progresso: number;
}

export interface RegistroProgresso {
  id: string;
  data: string;
  material: string;
  pontoColeta: string;
  pontosGanhos: number;
}

export interface PerfilProgresso {
  nome: string;
  nivel: number;
  xpAtual: number;
  xpProximoNivel: number;
  pontosAcumulados: number;
  totalDescartes: number;
  estagioHorta: string;
}

export interface DadosProgresso {
  perfil: PerfilProgresso;
  badges: BadgeProgresso[];
  historico: RegistroProgresso[];
}

export interface ContextoProgressoChat {
  autenticado: boolean;
  disponivel: boolean;
  perfil?: Omit<PerfilProgresso, 'nome'>;
  badges?: BadgeProgresso[];
  descartesPorMaterial?: Record<string, number>;
}

export interface ContagemMaterial {
  material: string;
  quantidade: number;
}

export const MATERIAIS_CONQUISTAS = [
  'Plástico',
  'Papel e papelão',
  'Vidro',
  'Metal',
  'Resíduos eletrônicos',
  'Medicamentos',
  'Pilhas e baterias',
  'Resíduos orgânicos',
  'Óleo de cozinha',
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function normalizarMaterial(material: string): string | null {
  const texto = material.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
  if (texto.includes('plastico')) return 'Plástico';
  if (texto.includes('papel')) return 'Papel e papelão';
  if (texto.includes('vidro')) return 'Vidro';
  if (texto.includes('metal')) return 'Metal';
  if (texto.includes('eletron')) return 'Resíduos eletrônicos';
  if (texto.includes('medicamento')) return 'Medicamentos';
  if (texto.includes('pilha') || texto.includes('bateria')) return 'Pilhas e baterias';
  if (texto.includes('organico')) return 'Resíduos orgânicos';
  if (texto.includes('oleo')) return 'Óleo de cozinha';
  return null;
}

export function resumirDescartesPorMaterial(
  historico: RegistroProgresso[],
): ContagemMaterial[] {
  const contagens: Record<string, number> = {};
  for (const material of MATERIAIS_CONQUISTAS) contagens[material] = 0;

  for (const registro of historico) {
    const material = normalizarMaterial(registro.material);
    if (material) contagens[material] += 1;
  }

  return Object.entries(contagens)
    .map(([material, quantidade]) => ({ material, quantidade }))
    .sort((a, b) => b.quantidade - a.quantidade || a.material.localeCompare(b.material, 'pt-BR'));
}

function isDadosProgresso(value: unknown): value is DadosProgresso {
  if (!isRecord(value) || !isRecord(value['perfil'])) return false;

  const perfil = value['perfil'];
  const badges = value['badges'];
  const historico = value['historico'];
  return typeof perfil['nome'] === 'string'
    && Number.isSafeInteger(perfil['nivel'])
    && Number.isSafeInteger(perfil['xpAtual'])
    && Number.isSafeInteger(perfil['xpProximoNivel'])
    && Number.isSafeInteger(perfil['pontosAcumulados'])
    && Number.isSafeInteger(perfil['totalDescartes'])
    && typeof perfil['estagioHorta'] === 'string'
    && Array.isArray(badges)
    && badges.every((badge) => isRecord(badge)
      && typeof badge['id'] === 'string'
      && typeof badge['titulo'] === 'string'
      && typeof badge['descricao'] === 'string'
      && typeof badge['desbloqueado'] === 'boolean'
      && Number.isFinite(badge['progresso']))
    && Array.isArray(historico)
    && historico.every((registro) => isRecord(registro)
      && typeof registro['id'] === 'string'
      && typeof registro['data'] === 'string'
      && typeof registro['material'] === 'string'
      && typeof registro['pontoColeta'] === 'string'
      && Number.isSafeInteger(registro['pontosGanhos']));
}

@Injectable({ providedIn: 'root' })
export class ProgressoConquistas {
  private readonly chaveBase = 'ecomapa_conquistas_dados';

  obterChaveDoUsuarioAtual(): string | null {
    if (sessionStorage.getItem('autenticado') !== 'true') return null;

    const email = sessionStorage.getItem('usuarioEmail')?.trim().toLowerCase();
    return email ? `${this.chaveBase}:${encodeURIComponent(email)}` : null;
  }

  carregar(chave: string | null): DadosProgresso | null {
    if (!chave) return null;

    const salvo = localStorage.getItem(chave);
    if (!salvo) return null;

    try {
      const dados: unknown = JSON.parse(salvo);
      if (!isDadosProgresso(dados)) {
        console.error('Os dados salvos de conquistas estão em formato inválido.');
        return null;
      }
      return dados;
    } catch (error) {
      console.error('Erro ao carregar dados salvos de conquistas.', error);
      return null;
    }
  }

  salvar(chave: string | null, dados: DadosProgresso): void {
    if (!chave) return;
    localStorage.setItem(chave, JSON.stringify(dados));
  }

  limpar(chave: string | null): void {
    if (!chave) return;
    localStorage.removeItem(chave);
  }

  obterContextoChat(): ContextoProgressoChat {
    const chave = this.obterChaveDoUsuarioAtual();
    if (!chave) return { autenticado: false, disponivel: false };

    const dados = this.carregar(chave);
    if (!dados) return { autenticado: true, disponivel: false };

    const descartesPorMaterial = Object.fromEntries(
      resumirDescartesPorMaterial(dados.historico)
        .map(({ material, quantidade }) => [material, quantidade]),
    );

    return {
      autenticado: true,
      disponivel: true,
      perfil: {
        nivel: dados.perfil.nivel,
        xpAtual: dados.perfil.xpAtual,
        xpProximoNivel: dados.perfil.xpProximoNivel,
        pontosAcumulados: dados.perfil.pontosAcumulados,
        totalDescartes: dados.perfil.totalDescartes,
        estagioHorta: dados.perfil.estagioHorta,
      },
      badges: dados.badges,
      descartesPorMaterial,
    };
  }
}
