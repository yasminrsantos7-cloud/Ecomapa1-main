import { DOCUMENT } from '@angular/common';
import { inject, Injectable, signal } from '@angular/core';

type TemaPreferencia = 'light' | 'dark';

@Injectable({ providedIn: 'root' })
export class Tema {
  private readonly document = inject(DOCUMENT);
  private readonly storage = this.document.defaultView?.localStorage;

  readonly tema = signal<TemaPreferencia>('light');

  inicializar(): void {
    const savedTheme = this.storage?.getItem('ecomapa-theme');
    const legacyDarkTheme = savedTheme === null && this.storage?.getItem('modoEscuro') === 'true';
    const theme: TemaPreferencia = savedTheme === 'dark' || legacyDarkTheme ? 'dark' : 'light';
    this.aplicarTema(theme);
  }

  alternar(): void {
    this.aplicarTema(this.tema() === 'dark' ? 'light' : 'dark');
  }

  private aplicarTema(theme: TemaPreferencia): void {
    this.tema.set(theme);
    this.document.documentElement.setAttribute('data-theme', theme);
    this.document.querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'dark' ? '#171b16' : '#f8f2d7');
    this.storage?.setItem('ecomapa-theme', theme);
    this.storage?.removeItem('modoEscuro');
  }
}
