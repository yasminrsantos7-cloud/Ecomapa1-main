import { DOCUMENT } from '@angular/common';
import { inject, Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class Tema {
  private readonly document = inject(DOCUMENT);
  private readonly storage = this.document.defaultView?.localStorage;

  readonly modoEscuro = signal(this.storage?.getItem('modoEscuro') === 'true');

  constructor() {
    this.aplicarTema();
  }

  alternar(): void {
    this.modoEscuro.update((modoEscuro) => !modoEscuro);
    this.storage?.setItem('modoEscuro', String(this.modoEscuro()));
    this.aplicarTema();
  }

  private aplicarTema(): void {
    this.document.body.classList.toggle('dark-theme', this.modoEscuro());
  }
}
