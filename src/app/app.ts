import { Component, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AnalisarResiduo } from './pages/analisar-residuo/analisar-residuo';
import { AuthService } from './services/auth.service';
import { Tema } from './services/tema';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, AnalisarResiduo],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  readonly tema = inject(Tema);
  readonly mostrarChat = signal(false);

  constructor() {
    this.tema.inicializar();
    this.auth.verificarSessao().subscribe();
    this.router.events
      .pipe(filter((evento): evento is NavigationEnd => evento instanceof NavigationEnd))
      .subscribe(({ urlAfterRedirects }) => {
        const caminho = urlAfterRedirects.split(/[?#]/, 1)[0];
        this.mostrarChat.set(!['/login', '/cadastro'].includes(caminho));
      });
  }

}
