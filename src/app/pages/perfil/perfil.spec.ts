import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, RouterStateSnapshot, UrlTree } from '@angular/router';
import { Observable, of, firstValueFrom } from 'rxjs';
import { authGuard } from '../../auth/auth-guard';
import { AuthService } from '../../services/auth.service';
import { ProgressoConquistas } from '../../services/progresso-conquistas';
import { Perfil } from './perfil';

const USUARIO_A = { id: 'user-a', nome: 'Ana Conta A', email: 'ana@example.com', criadoEm: '2026-01-01T00:00:00.000Z' };
const USUARIO_B = { id: 'user-b', nome: 'Beto Conta B', email: 'beto@example.com', criadoEm: '2026-01-02T00:00:00.000Z' };

function dadosDoUsuario(nome: string, pontos: number) {
  return {
    perfil: { nome, nivel: 2, xpAtual: 40, xpProximoNivel: 150, pontosAcumulados: pontos, totalDescartes: 2, estagioHorta: 'Muda em Crescimento' },
    badges: [
      { id: '1', titulo: 'Primeiro Passo', descricao: 'Realize o seu 1º descarte no aplicativo.', desbloqueado: true, dataDesbloqueio: '01/01/2026', progresso: 100 },
      { id: '2', titulo: 'Amigo do Meio Ambiente', descricao: 'Acumule 500 pontos em descartes.', desbloqueado: false, progresso: 50 },
      { id: '3', titulo: 'Guardião da Natureza', descricao: 'Realize 10 descartes de resíduos.', desbloqueado: false, progresso: 20 },
      { id: '4', titulo: 'Embaixador da Reciclagem', descricao: 'Alcance o nível 5 e acumule 1.000 pontos.', desbloqueado: false, progresso: 10 },
    ],
    historico: [{ id: '1', data: '01/01/2026', material: 'Vidro', pontoColeta: 'Ecoponto A', pontosGanhos: 150 }],
  };
}

describe('Perfil', () => {
  let fixture: ComponentFixture<Perfil>;
  let authMock: {
    usuarioAtual: ReturnType<typeof signal<typeof USUARIO_A | null>>;
    verificarSessao: jasmine.Spy;
    alterarSenha: jasmine.Spy;
    mensagemErro: jasmine.Spy;
    sair: jasmine.Spy;
  };

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    sessionStorage.setItem('autenticado', 'true');
    sessionStorage.setItem('usuarioEmail', USUARIO_A.email);
    sessionStorage.setItem('usuarioNome', USUARIO_A.nome);
    localStorage.setItem('ecomapa_conquistas_dados:ana%40example.com', JSON.stringify(dadosDoUsuario('Ana Conta A', 250)));
    localStorage.setItem('ecomapa_conquistas_dados:beto%40example.com', JSON.stringify(dadosDoUsuario('Beto Conta B', 900)));

    authMock = {
      usuarioAtual: signal(USUARIO_A),
      verificarSessao: jasmine.createSpy().and.returnValue(of(USUARIO_A)),
      alterarSenha: jasmine.createSpy().and.returnValue(of(undefined)),
      mensagemErro: jasmine.createSpy().and.returnValue('Falha'),
      sair: jasmine.createSpy().and.returnValue(of(undefined)),
    };

    await TestBed.configureTestingModule({
      imports: [Perfil],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authMock },
        ProgressoConquistas,
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Perfil);
    fixture.detectChanges();
  });

  it('exibe os dados do usuário autenticado e seu progresso', () => {
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('Ana Conta A');
    expect(texto).toContain('ana@example.com');
    expect(texto).toContain('250');
    expect(texto).toContain('Ecoponto A');
    expect(texto).not.toContain('Beto Conta B');
  });

  it('isola o progresso pela conta ativa e não mostra o histórico de outra conta', () => {
    const component = fixture.componentInstance;
    expect(component.perfil().pontosAcumulados).toBe(250);
    expect(component.historico()[0].pontoColeta).toBe('Ecoponto A');
    expect(component.perfil().pontosAcumulados).not.toBe(900);
  });

  it('rejeita confirmação diferente antes de enviar a troca de senha', () => {
    const component = fixture.componentInstance;
    component.senhaAtual = 'senha-atual-123';
    component.novaSenha = 'senha-nova-123';
    component.confirmarNovaSenha = 'senha-diferente-123';
    component.alterarSenha(new Event('submit') as SubmitEvent);
    expect(component.erroSenha).toContain('não corresponde');
    expect(authMock.alterarSenha).not.toHaveBeenCalled();
  });

  it('valida senha atual obrigatória e tamanho mínimo da nova senha', () => {
    const component = fixture.componentInstance;
    component.novaSenha = 'curta';
    component.confirmarNovaSenha = 'curta';
    component.alterarSenha(new Event('submit') as SubmitEvent);
    expect(component.erroSenha).toContain('senha atual');

    component.senhaAtual = 'senha-atual-123';
    component.alterarSenha(new Event('submit') as SubmitEvent);
    expect(component.erroSenha).toContain('8 caracteres');
    expect(authMock.alterarSenha).not.toHaveBeenCalled();
  });

  it('envia a senha atual e limpa os campos após sucesso', () => {
    const component = fixture.componentInstance;
    component.senhaAtual = 'senha-atual-123';
    component.novaSenha = 'senha-nova-123';
    component.confirmarNovaSenha = 'senha-nova-123';
    component.alterarSenha(new Event('submit') as SubmitEvent);
    expect(authMock.alterarSenha).toHaveBeenCalledOnceWith('senha-atual-123', 'senha-nova-123');
    expect(component.mensagemSenha).toContain('sucesso');
    expect(component.senhaAtual).toBe('');
    expect(component.novaSenha).toBe('');
  });

  it('protege a rota /perfil e redireciona a sessão ausente ao login', async () => {
    const routes = await import('../../app.routes');
    expect(routes.routes.find((route) => route.path === 'perfil')?.canActivate).toContain(authGuard);
    authMock.verificarSessao.and.returnValue(of(null));
    const resultado = TestBed.runInInjectionContext(() => authGuard(
      {} as ActivatedRouteSnapshot,
      { url: '/perfil' } as RouterStateSnapshot,
    ));
    const decision = await firstValueFrom(resultado as Observable<boolean | UrlTree>);
    expect(decision instanceof UrlTree).toBeTrue();
  });
});
