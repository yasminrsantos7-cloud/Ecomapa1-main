import { Component, inject } from '@angular/core';
import { Tema } from '../services/tema';

@Component({
  selector: 'app-theme-switch',
  standalone: true,
  template: `
    <button
      class="theme-switch"
      type="button"
      (click)="tema.alternar()"
      [attr.aria-label]="tema.tema() === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'"
      [attr.title]="tema.tema() === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'"
    >
      <span class="material-symbols-outlined" aria-hidden="true">{{ tema.tema() === 'dark' ? 'light_mode' : 'dark_mode' }}</span>
      <span>Modo {{ tema.tema() === 'dark' ? 'escuro' : 'claro' }}</span>
    </button>
  `,
  styles: [`
    :host {
      display: inline-flex;
      flex: 0 0 auto;
    }

    .theme-switch {
      display: inline-flex;
      min-height: 40px;
      align-items: center;
      justify-content: center;
      gap: 7px;
      padding: 7px 12px;
      border: 1px solid var(--border);
      border-radius: 10px;
      background: var(--surface-2);
      color: var(--text);
      cursor: pointer;
      font: inherit;
      font-size: 13px;
      font-weight: 650;
      white-space: nowrap;
    }

    .theme-switch:hover {
      border-color: var(--primary);
      background: var(--primary);
      color: var(--primary-contrast);
    }

    .theme-switch .material-symbols-outlined {
      color: inherit;
      font-size: 19px;
    }

    @media (max-width: 520px) {
      .theme-switch {
        min-height: 36px;
        gap: 5px;
        width: 36px;
        padding: 6px;
        font-size: 0;
      }

      .theme-switch .material-symbols-outlined {
        font-size: 17px;
      }
    }
  `]
})
export class ThemeSwitch {
  readonly tema = inject(Tema);
}
