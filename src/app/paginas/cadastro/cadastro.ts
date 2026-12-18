import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ThemeSwitch } from '../../shared/theme-switch';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-cadastro',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, ThemeSwitch],
  templateUrl: './cadastro.html',
  styleUrls: ['./cadastro.css']
})
export class Cadastro {
  menuAberto = false;
  nome = '';
  email = '';
  senha = '';
  confirmarSenha = '';
  aceitouTermos = false;
  carregando = false;
  mensagemErro = '';
  mensagemSucesso = '';

  menuCabecalho: { rotulo: string; link: string }[] = [];

  constructor(private readonly router: Router, private readonly auth: AuthService) {}

  alternarMenu(): void {
    this.menuAberto = !this.menuAberto;
  }

  fecharMenu(): void {
    this.menuAberto = false;
  }

  cadastrarUsuario(event: SubmitEvent): void {
    event.preventDefault();
    this.mensagemErro = '';
    this.mensagemSucesso = '';

    if (this.nome.trim().length < 2) {
      this.mensagemErro = 'Por favor, informe seu nome completo.';
      return;
    }

    const email = this.email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
      this.mensagemErro = 'Por favor, digite um e-mail válido.';
      return;
    }

    if (this.senha.length < 8) {
      this.mensagemErro = 'A senha deve conter no mínimo 8 caracteres.';
      return;
    }

    if (this.senha !== this.confirmarSenha) {
      this.mensagemErro = 'As senhas não coincidem.';
      return;
    }

    if (!this.aceitouTermos) {
      this.mensagemErro = 'Você precisa aceitar os Termos de Uso e LGPD.';
      return;
    }

    this.carregando = true;
    this.auth.cadastrar({ nome: this.nome.trim(), email, senha: this.senha }).subscribe({
      next: () => {
        this.mensagemSucesso = 'Cadastro realizado com sucesso! Redirecionando para o login...';
        this.senha = '';
        this.confirmarSenha = '';
        this.carregando = false;
        setTimeout(() => this.router.navigate(['/login'], { queryParams: { email } }), 1200);
      },
      error: (error: unknown) => {
        this.mensagemErro = this.auth.mensagemErro(error, 'Não foi possível criar a conta. Tente novamente.');
        this.carregando = false;
      },
    });
  }
}
