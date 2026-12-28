import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { signal, WritableSignal } from '@angular/core';
import { of } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { Inicio } from './inicio';

describe('Inicio', () => {
  let component: Inicio;
  let fixture: ComponentFixture<Inicio>;
  let autenticado: WritableSignal<boolean>;

  beforeEach(async () => {
    autenticado = signal(false);
    await TestBed.configureTestingModule({
      imports: [Inicio],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        {
          provide: AuthService,
          useValue: {
            autenticado,
            usuarioAtual: signal(null),
            sair: () => of(undefined),
          },
        },
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(Inicio);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('deve criar o componente', () => {
    expect(component).toBeTruthy();
  });

  it('deve exibir o cabeçalho sem links de navegação', () => {
    const cabecalho: HTMLElement = fixture.nativeElement.querySelector('.navbar');
    const links: NodeListOf<HTMLAnchorElement> =
      fixture.nativeElement.querySelectorAll('.menu a');

    expect(cabecalho).toBeTruthy();
    expect(links.length).toBe(0);
  });

  it('deve ocultar Minha conta e Sair sem sessão, mantendo o modo escuro', () => {
    const cabecalho: HTMLElement = fixture.nativeElement.querySelector('.navbar');

    expect(cabecalho.querySelector('app-account-menu')).toBeNull();
    expect(cabecalho.querySelector('.btn-sair')).toBeNull();
    expect(cabecalho.querySelector('app-theme-switch')).not.toBeNull();
  });

  it('deve mostrar os controles ao autenticar e ocultá-los ao encerrar a sessão', () => {
    const cabecalho: HTMLElement = fixture.nativeElement.querySelector('.navbar');

    autenticado.set(true);
    fixture.detectChanges();
    expect(cabecalho.querySelector('app-account-menu .account-trigger')).not.toBeNull();
    expect(cabecalho.querySelector('.btn-sair')).not.toBeNull();
    // Sair fica imediatamente à esquerda do botão de modo escuro
    const ordem = Array.from(cabecalho.querySelectorAll('.btn-sair, app-theme-switch'))
      .map((el) => el.classList.contains('btn-sair') ? 'sair' : 'tema');
    expect(ordem).toEqual(['sair', 'tema']);
    expect(cabecalho.querySelector('.menu-login-link')).toBeNull();

    autenticado.set(false);
    fixture.detectChanges();
    expect(cabecalho.querySelector('app-account-menu')).toBeNull();
    expect(cabecalho.querySelector('.btn-sair')).toBeNull();
    expect(cabecalho.querySelector('app-theme-switch')).not.toBeNull();
    // Sem sessão, o Login volta no cabeçalho, mas não dentro do menu lateral
    const loginCabecalho = cabecalho.querySelector('.btn-login-topo') as HTMLAnchorElement | null;
    expect(loginCabecalho).not.toBeNull();
    expect(loginCabecalho?.getAttribute('href')).toContain('/login');
    expect(loginCabecalho?.textContent?.trim()).toBe('Login');
    expect(fixture.nativeElement.querySelector('.sidebar-nav .menu-login-link')).toBeNull();
  });

  it('deve incluir medicamentos e pilhas/baterias nas categorias', () => {
    expect(component.categorias.map((categoria) => categoria.nome)).toContain('Medicamentos');
    expect(component.categorias.map((categoria) => categoria.nome)).toContain('Pilhas/Baterias');
  });

  it('deve mostrar informações específicas de medicamentos no dashboard', () => {
    component.termoBusca = 'Medicamentos';
    component.buscarResiduo();

    expect(component.modoDashboard).toBeTrue();
    expect(component.metricasDashboard[0].valorPesquisado).toBe('Sem percentual único');
    expect(component.metricasDashboard.some((metrica) => metrica.fonteNome.includes('10.388/2020'))).toBeTrue();
    expect(component.metricasDashboard.some((metrica) => metrica.dica.includes('farmácia'))).toBeTrue();
  });

  it('deve mostrar informações específicas de pilhas e baterias no dashboard', () => {
    component.termoBusca = 'Pilhas/Baterias';
    component.buscarResiduo();

    expect(component.modoDashboard).toBeTrue();
    expect(component.metricasDashboard[0].valorPesquisado).toBe('Sem percentual único');
    expect(component.metricasDashboard.some((metrica) => metrica.fonteNome.includes('401/2008'))).toBeTrue();
    expect(component.metricasDashboard.some((metrica) => metrica.valorPesquisado.includes('pilhas e baterias'))).toBeTrue();
  });

  it('deve associar cada taxa ao escopo e material publicados', () => {
    const plastico = component.categorias.find((categoria) => categoria.id === 'plastico');
    const metal = component.categorias.find((categoria) => categoria.id === 'metal');
    const eletronico = component.categorias.find((categoria) => categoria.id === 'eletronico');

    expect(plastico?.taxaReciclagem).toBe(20.6);
    expect(plastico?.escopoIndicador).toContain('Brasil, 2023');
    expect(metal?.taxaReciclagem).toBeNull();
    expect(metal?.escopoIndicador).toContain('todos os metais');
    expect(eletronico?.taxaReciclagem).toBe(22.3);
    expect(eletronico?.escopoIndicador).toContain('no mundo, 2022');
  });

  it('não deve inventar indicadores para uma pesquisa não reconhecida', () => {
    component.termoBusca = 'resíduo desconhecido';
    component.buscarResiduo();

    expect(component.metricasDashboard.length).toBe(1);
    expect(component.metricasDashboard[0].valorPesquisado).toBe('Sem dados validados');
  });

  it('não deve identificar a palavra pet dentro de outra palavra como plástico', () => {
    component.termoBusca = 'petróleo';
    component.buscarResiduo();

    expect(component.metricasDashboard[0].valorPesquisado).toBe('Sem dados validados');
  });

  it('deve manter os cards resumidos sem mostrar a orientação de coleta', () => {
    const card: HTMLElement = fixture.nativeElement.querySelector('.category-card');

    expect(card.textContent).toContain('Plástico');
    expect(card.textContent).toContain('Comparar');
    expect(card.textContent).not.toContain('Onde descartar');
    expect(card.textContent).not.toContain('lixeira vermelha');
    expect(card.textContent).not.toContain('20,6%');
    expect(card.textContent).not.toContain('ABIPLAST');
  });

  it('deve mostrar os dados e a fonte somente depois de abrir um material', () => {
    const cardButton: HTMLButtonElement = fixture.nativeElement.querySelector('.category-open');
    cardButton.click();
    fixture.detectChanges();

    expect(component.modoDashboard).toBeTrue();
    expect(fixture.nativeElement.textContent).toContain('20,6%');
    expect(fixture.nativeElement.textContent).toContain('ABIPLAST / PICPlast');
  });

  it('deve abrir a comparação com dois materiais selecionados', () => {
    component.alternarComparacao(component.categorias[0]);
    component.alternarComparacao(component.categorias[1]);
    component.abrirComparacao();

    expect(component.categoriasEmComparacao.length).toBe(2);
    expect(component.comparacaoAberta).toBeTrue();
  });

  it('deve limitar a seleção de comparação a três materiais', () => {
    component.categorias.slice(0, 4).forEach((categoria) => component.alternarComparacao(categoria));

    expect(component.idsComparacao.length).toBe(3);
  });
});
