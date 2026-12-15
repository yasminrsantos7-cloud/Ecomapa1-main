import { Component, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { Tema } from './services/tema';
import { AnalisarResiduo } from './pages/analisar-residuo/analisar-residuo';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, AnalisarResiduo],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  private readonly tema = inject(Tema);
  private readonly router = inject(Router);
  readonly mostrarChat = signal(false);

  constructor() {
    this.router.events
      .pipe(filter((evento): evento is NavigationEnd => evento instanceof NavigationEnd))
      .subscribe(({ urlAfterRedirects }) => {
        const caminho = urlAfterRedirects.split(/[?#]/, 1)[0];
        this.mostrarChat.set(!['/login', '/cadastro'].includes(caminho));
      });
  }
}
