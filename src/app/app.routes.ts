import { Routes } from '@angular/router';
import { Inicio } from './pages/inicio/inicio';
import { Login } from './pages/login/login';
import { Mapa } from './pages/mapa/mapa';
import { Guia } from './pages/guia/guia';
import { Conquistas } from './pages/conquistas/conquistas';
import { Cadastro } from './paginas/cadastro/cadastro';
import { AnalisarResiduo } from './pages/analisar-residuo/analisar-residuo';
import { Perfil } from './pages/perfil/perfil';
import { authGuard } from './auth/auth-guard';

export const routes: Routes = [
  { path: '', redirectTo: 'inicio', pathMatch: 'full' },
  { path: 'inicio', component: Inicio },
  { path: 'login', component: Login },
  { path: 'cadastro', component: Cadastro },

  { path: 'mapa', component: Mapa },
  { path: 'guia', component: Guia },
  { path: 'conquistas', component: Conquistas },
  { path: 'perfil', component: Perfil, canActivate: [authGuard] },
  { path: 'analisar-residuo', component: AnalisarResiduo },
  { path: '**', redirectTo: 'inicio' }
];
