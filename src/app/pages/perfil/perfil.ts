import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AccountMenu } from '../../shared/account-menu';
import { ThemeSwitch } from '../../shared/theme-switch';
import { AuthService, UsuarioSessao } from '../../services/auth.service';
import {
  BadgeProgresso,
  PerfilProgresso,
  ProgressoConquistas,
  RegistroProgresso,
  resumirDescartesPorMaterial,
} from '../../services/progresso-conquistas';

const PERFIL_INICIAL: PerfilProgresso = {
  nome: 'Novo Eco Cidadão', nivel: 1, xpAtual: 0, xpProximoNivel: 100,
  pontosAcumulados: 0, totalDescartes: 0, estagioHorta: 'Semente Plantada',
};

const CONQUISTAS_INICIAIS: BadgeProgresso[] = [
  { id: '1', titulo: 'Primeiro Passo', descricao: 'Realize o seu 1º descarte no aplicativo.', desbloqueado: false, progresso: 0 },
  { id: '2', titulo: 'Amigo do Meio Ambiente', descricao: 'Acumule 500 pontos em descartes.', desbloqueado: false, progresso: 0 },
  { id: '3', titulo: 'Guardião da Natureza', descricao: 'Realize 10 descartes de resíduos.', desbloqueado: false, progresso: 0 },
  { id: '4', titulo: 'Embaixador da Reciclagem', descricao: 'Alcance o nível 5 e acumule 1.000 pontos.', desbloqueado: false, progresso: 0 },
];

@Component({
  selector: 'app-perfil',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, AccountMenu, ThemeSwitch],
  templateUrl: './perfil.html',
  styleUrl: './perfil.css',
})
export class Perfil implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly progressoConquistas = inject(ProgressoConquistas);
  private readonly router = inject(Router);

  readonly usuario = signal<UsuarioSessao | null>(null);
  readonly perfil = signal<PerfilProgresso>(PERFIL_INICIAL);
  readonly badges = signal<BadgeProgresso[]>(CONQUISTAS_INICIAIS);
  readonly historico = signal<RegistroProgresso[]>([]);
  readonly carregando = signal(true);
  readonly erroCarregamento = signal('');
  readonly contagensPorMaterial = computed(() => resumirDescartesPorMaterial(this.historico()));
  readonly tiposComRegistro = computed(() => this.contagensPorMaterial().filter((item) => item.quantidade > 0).length);
  readonly conquistasObtidas = computed(() => this.badges().filter((badge) => badge.desbloqueado).length);
  readonly conquistasEmAndamento = computed(() => this.badges().filter((badge) => !badge.desbloqueado && badge.progresso > 0).length);

  nomeEditado = '';
  salvandoPerfil = false;
  mensagemPerfil = '';
  erroPerfil = '';
  senhaAtual = '';
  novaSenha = '';
  confirmarNovaSenha = '';
  salvandoSenha = false;
  mensagemSenha = '';
  erroSenha = '';

  ngOnInit(): void {
    const usuarioCarregado = this.auth.usuarioAtual();
    if (usuarioCarregado) {
      this.carregarPerfil(usuarioCarregado);
      return;
    }
    this.auth.verificarSessao().subscribe((usuario) => {
      this.carregando.set(false);
      if (!usuario) {
        this.erroCarregamento.set('Sua sessão expirou. Entre novamente para acessar seu perfil.');
        return;
      }
      this.carregarPerfil(usuario);
    });
  }

  private carregarPerfil(usuario: UsuarioSessao): void {
    this.carregando.set(false);
    this.usuario.set(usuario);
    this.nomeEditado = usuario.nome;
    const dados = this.progressoConquistas.carregar(this.progressoConquistas.obterChaveDoUsuarioAtual());
    if (dados) {
      this.perfil.set(dados.perfil);
      this.badges.set(dados.badges);
      this.historico.set(dados.historico);
    } else {
      this.perfil.update((perfil) => ({ ...perfil, nome: usuario.nome }));
    }
  }

  salvarPerfil(event: SubmitEvent): void {
    event.preventDefault();
    this.erroPerfil = '';
    this.mensagemPerfil = '';
    const nome = this.nomeEditado.trim();
    if (nome.length < 2 || nome.length > 100) {
      this.erroPerfil = 'Informe um nome entre 2 e 100 caracteres.';
      return;
    }
    this.salvandoPerfil = true;
    this.auth.atualizarNome(nome).subscribe({
      next: (usuario) => {
        this.usuario.set(usuario);
        this.perfil.update((perfil) => ({ ...perfil, nome: usuario.nome }));
        this.progressoConquistas.salvar(this.progressoConquistas.obterChaveDoUsuarioAtual(), {
          perfil: this.perfil(), badges: this.badges(), historico: this.historico(),
        });
        this.mensagemPerfil = 'Perfil atualizado.';
        this.salvandoPerfil = false;
      },
      error: (error: unknown) => {
        this.erroPerfil = this.auth.mensagemErro(error, 'Não foi possível atualizar seu perfil.');
        this.salvandoPerfil = false;
      },
    });
  }

  alterarSenha(event: SubmitEvent): void {
    event.preventDefault();
    this.erroSenha = '';
    this.mensagemSenha = '';
    if (!this.senhaAtual) {
      this.erroSenha = 'Informe sua senha atual.';
      return;
    }
    if (this.novaSenha.length < 8) {
      this.erroSenha = 'A nova senha deve conter no mínimo 8 caracteres.';
      return;
    }
    if (this.novaSenha.length > 128) {
      this.erroSenha = 'A nova senha deve conter no máximo 128 caracteres.';
      return;
    }
    if (this.novaSenha === this.senhaAtual) {
      this.erroSenha = 'A nova senha deve ser diferente da senha atual.';
      return;
    }
    if (this.novaSenha !== this.confirmarNovaSenha) {
      this.erroSenha = 'A confirmação da nova senha não corresponde.';
      return;
    }

    this.salvandoSenha = true;
    this.auth.alterarSenha(this.senhaAtual, this.novaSenha).subscribe({
      next: () => {
        this.mensagemSenha = 'Senha alterada com sucesso.';
        this.senhaAtual = '';
        this.novaSenha = '';
        this.confirmarNovaSenha = '';
        this.salvandoSenha = false;
      },
      error: (error: unknown) => {
        this.erroSenha = this.auth.mensagemErro(error, 'Não foi possível alterar a senha. Tente novamente.');
        this.salvandoSenha = false;
      },
    });
  }

  sair(): void {
    this.auth.sair().subscribe(() => this.router.navigate(['/login']));
  }
}
