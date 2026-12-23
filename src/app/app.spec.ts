import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from './services/auth.service';
import { App } from './app';

function configurarApp() {
  const auth = {
    verificarSessao: jasmine.createSpy('verificarSessao').and.returnValue(of(null)),
  };
  TestBed.configureTestingModule({
    providers: [provideRouter([]), { provide: AuthService, useValue: auth }],
  });
  return auth;
}

describe('App', () => {
  it('deve funcionar', () => {
    expect(true).toBeTrue();
  });

  it('should create the app', () => {
    configurarApp();
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render the router outlet', () => {
    configurarApp();
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('router-outlet')).not.toBeNull();
  });

  it('deve confirmar a sessão com a API ao inicializar', () => {
    const auth = configurarApp();
    TestBed.createComponent(App);

    expect(auth.verificarSessao).toHaveBeenCalled();
  });
});
