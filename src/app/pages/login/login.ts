import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ThemeSwitch } from '../../shared/theme-switch';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, ThemeSwitch],
  templateUrl: './login.html',
  styleUrls: ['./login.css']
})
export class Login {
  email = '';
  senha = '';
  carregando = false;
  mensagemErro = '';

  constructor(
    private readonly router: Router,
    private readonly route: ActivatedRoute,
    private readonly auth: AuthService,
  ) {
    this.email = this.route.snapshot.queryParamMap.get('email') ?? '';
  }

  fazerLogin(event: SubmitEvent): void {
    event.preventDefault();
    this.mensagemErro = '';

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

    this.carregando = true;
    this.auth.entrar({ email, senha: this.senha }).subscribe({
      next: () => {
        const destino = this.route.snapshot.queryParamMap.get('returnUrl') || '/inicio';
        this.router.navigateByUrl(destino).finally(() => { this.carregando = false; });
      },
      error: (error: unknown) => {
        this.mensagemErro = this.auth.mensagemErro(error, 'Não foi possível entrar. Confira seus dados.');
        this.carregando = false;
      },
    });
  }

  irParaCadastro(): void {
    this.router.navigate(['/cadastro']);
  }
}
