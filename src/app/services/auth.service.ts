import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, map, of, tap } from 'rxjs';
import { apiUrl } from './api-url';

export interface UsuarioSessao {
  id: string;
  nome: string;
  email: string;
  criadoEm: string;
}

interface RespostaUsuario {
  usuario: UsuarioSessao;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly api = apiUrl('/api/auth');
  private readonly usuarioSignal = signal<UsuarioSessao | null>(null);
  readonly usuarioAtual = this.usuarioSignal.asReadonly();
  readonly autenticado = computed(() => this.usuarioSignal() !== null);

  constructor() {
    // Contas do protótipo antigo incluíam senhas em claro; não migrar esses dados.
    localStorage.removeItem('usuario_cadastrado');
  }

  cadastrar(dados: { nome: string; email: string; senha: string }): Observable<UsuarioSessao> {
    return this.http.post<RespostaUsuario>(`${this.api}/register`, dados, { withCredentials: true })
      .pipe(map(({ usuario }) => usuario));
  }

  entrar(dados: { email: string; senha: string }): Observable<UsuarioSessao> {
    return this.http.post<RespostaUsuario>(`${this.api}/login`, dados, { withCredentials: true })
      .pipe(map(({ usuario }) => usuario), tap((usuario) => this.definirUsuario(usuario)));
  }

  verificarSessao(): Observable<UsuarioSessao | null> {
    return this.http.get<RespostaUsuario>(`${this.api}/me`, { withCredentials: true }).pipe(
      map(({ usuario }) => usuario),
      tap((usuario) => this.definirUsuario(usuario)),
      catchError(() => {
        this.limparUsuario();
        return of(null);
      }),
    );
  }

  atualizarNome(nome: string): Observable<UsuarioSessao> {
    return this.http.patch<RespostaUsuario>(`${this.api}/profile`, { nome }, { withCredentials: true }).pipe(
      map(({ usuario }) => usuario),
      tap((usuario) => this.definirUsuario(usuario)),
    );
  }

  alterarSenha(senhaAtual: string, novaSenha: string): Observable<void> {
    return this.http.patch<{ mensagem: string }>(
      `${this.api}/password`,
      { senhaAtual, novaSenha },
      { withCredentials: true },
    ).pipe(map(() => undefined));
  }

  sair(): Observable<void> {
    return this.http.post<void>(`${this.api}/logout`, {}, { withCredentials: true }).pipe(
      catchError(() => of(undefined)),
      tap(() => this.limparUsuario()),
    );
  }

  mensagemErro(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse && typeof error.error?.erro === 'string') {
      return error.error.erro;
    }
    if (error instanceof HttpErrorResponse && error.status === 0) {
      return 'Não foi possível conectar ao servidor de contas. Verifique se o serviço está disponível.';
    }
    return fallback;
  }

  private definirUsuario(usuario: UsuarioSessao): void {
    this.usuarioSignal.set(usuario);
    sessionStorage.setItem('autenticado', 'true');
    sessionStorage.setItem('usuarioEmail', usuario.email);
    sessionStorage.setItem('usuarioNome', usuario.nome);
    localStorage.removeItem('token');
  }

  private limparUsuario(): void {
    this.usuarioSignal.set(null);
    sessionStorage.removeItem('autenticado');
    sessionStorage.removeItem('usuarioEmail');
    sessionStorage.removeItem('usuarioNome');
    localStorage.removeItem('token');
  }
}
