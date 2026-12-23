import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-account-menu',
  standalone: true,
  imports: [RouterLink],
  template: `
    @if (auth.autenticado()) {
      <div class="account-menu">
        <button type="button" class="account-trigger" aria-label="Abrir opções da conta" [attr.aria-expanded]="aberto()" (click)="alternarMenu()">
          <span class="material-symbols-outlined" aria-hidden="true">account_circle</span>
        </button>
        @if (aberto()) {
          <div class="account-popover" role="menu">
            <span class="account-name">{{ auth.usuarioAtual()?.nome || 'Minha conta' }}</span>
            <a routerLink="/perfil" role="menuitem" (click)="aberto.set(false)">Meu perfil</a>
            <button type="button" role="menuitem" (click)="trocarConta()">Trocar de conta</button>
          </div>
        }
      </div>
    }
  `,
  styles: [`
    :host { display:inline-flex; }
    .account-menu { position:relative; display:inline-flex; }
    .account-trigger { display:grid; place-items:center; width:42px; height:42px; border:1px solid var(--border, #ddd); border-radius:50%; background:var(--surface, #fff); color:var(--text, #222); cursor:pointer; }
    .account-trigger .material-symbols-outlined { font-size:25px; }
    .account-trigger:hover, .account-trigger:focus-visible { color:var(--primary, #397447); outline:2px solid color-mix(in srgb, var(--primary, #397447) 35%, transparent); }
    .account-popover { position:absolute; z-index:30; top:calc(100% + 8px); right:0; display:grid; min-width:190px; padding:8px; border:1px solid var(--border, #ddd); border-radius:12px; background:var(--surface, #fff); box-shadow:0 8px 28px #0002; }
    .account-popover a, .account-popover button { padding:10px 12px; border:0; border-radius:8px; background:transparent; color:var(--text, #222); text-align:left; text-decoration:none; font:inherit; cursor:pointer; }
    .account-popover a:hover, .account-popover button:hover { background:var(--surface-2, #f3f3f3); }
    .account-name { padding:8px 12px; overflow:hidden; color:var(--text-muted, #666); font-size:13px; font-weight:700; text-overflow:ellipsis; }
  `],
})
export class AccountMenu {
  readonly aberto = signal(false);
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  alternarMenu(): void {
    this.aberto.update((aberto) => !aberto);
  }

  trocarConta(): void {
    this.aberto.set(false);
    this.auth.sair().subscribe(() => this.router.navigate(['/login'], { queryParams: { trocar: '1' } }));
  }
}
