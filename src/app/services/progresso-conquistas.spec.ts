import { ProgressoConquistas } from './progresso-conquistas';

describe('ProgressoConquistas', () => {
  let service: ProgressoConquistas;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    service = new ProgressoConquistas();
  });

  function dadosDeExemplo() {
    return {
      perfil: {
        nome: 'Eco Cidadão',
        nivel: 2,
        xpAtual: 50,
        xpProximoNivel: 150,
        pontosAcumulados: 150,
        totalDescartes: 2,
        estagioHorta: 'Muda em Crescimento',
      },
      badges: [{
        id: '1',
        titulo: 'Primeiro Passo',
        descricao: 'Realize o seu 1º descarte no aplicativo.',
        desbloqueado: true,
        dataDesbloqueio: '01/01/2025',
        progresso: 100,
      }],
      historico: [
        { id: '1', data: '01/01/2025', material: 'Vidro ', pontoColeta: 'Local A', pontosGanhos: 150 },
        { id: '2', data: '02/01/2025', material: 'Vidro (🍼)', pontoColeta: 'Local B', pontosGanhos: 150 },
        { id: '3', data: '03/01/2025', material: 'Papel/Papelão ', pontoColeta: 'Local C', pontosGanhos: 80 },
      ],
    };
  }

  it('separa armazenamento por e-mail e não atribui dados antigos sem identidade', () => {
    localStorage.setItem('ecomapa_conquistas_dados', JSON.stringify(dadosDeExemplo()));
    sessionStorage.setItem('autenticado', 'true');
    sessionStorage.setItem('usuarioEmail', 'Pessoa@Exemplo.com');

    const chavePessoaA = service.obterChaveDoUsuarioAtual();
    expect(chavePessoaA).toBe('ecomapa_conquistas_dados:pessoa%40exemplo.com');
    expect(service.carregar(chavePessoaA)).toBeNull();

    service.salvar(chavePessoaA, dadosDeExemplo());
    sessionStorage.setItem('usuarioEmail', 'outra@exemplo.com');
    expect(service.carregar(service.obterChaveDoUsuarioAtual())).toBeNull();
    expect(localStorage.getItem('ecomapa_conquistas_dados')).not.toBeNull();
  });

  it('gera contagens normalizadas do histórico da conta ativa', () => {
    sessionStorage.setItem('autenticado', 'true');
    sessionStorage.setItem('usuarioEmail', 'pessoa@exemplo.com');
    service.salvar(service.obterChaveDoUsuarioAtual(), dadosDeExemplo());

    const contexto = service.obterContextoChat();
    expect(contexto.autenticado).toBeTrue();
    expect(contexto.disponivel).toBeTrue();
    expect(contexto.descartesPorMaterial?.['Vidro']).toBe(2);
    expect(contexto.descartesPorMaterial?.['Papel e papelão']).toBe(1);
    expect(contexto.perfil?.totalDescartes).toBe(2);
    expect(contexto.perfil?.nome).toBe('Eco Cidadão');
    expect(contexto.badges?.length).toBe(1);
    expect(contexto.historico?.length).toBe(3);
    expect(contexto.historico?.[0]).toEqual(dadosDeExemplo().historico[0]);
  });

  it('não disponibiliza progresso quando não há sessão autenticada', () => {
    expect(service.obterContextoChat()).toEqual({
      autenticado: false,
      disponivel: false,
    });
  });
});
