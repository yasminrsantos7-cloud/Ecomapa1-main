import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';

import { Mapa } from './mapa';

describe('Mapa', () => {
  let component: Mapa;
  let fixture: ComponentFixture<Mapa>;
  let routerSpy: jasmine.SpyObj<Router>;
  let queryParams: BehaviorSubject<Record<string, string>>;

  beforeEach(async () => {
    queryParams = new BehaviorSubject<Record<string, string>>({});
    routerSpy = jasmine.createSpyObj('Router', ['navigate', 'createUrlTree', 'serializeUrl']);
    routerSpy.createUrlTree.and.returnValue({} as any);
    routerSpy.serializeUrl.and.callFake((url: unknown) => String(url));
    Object.defineProperty(routerSpy, 'events', { value: of([]), writable: true });
    Object.defineProperty(routerSpy, 'url', { value: '/mapa', writable: true });

    await TestBed.configureTestingModule({
      imports: [Mapa],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        { provide: Router, useValue: routerSpy },
        {
          provide: ActivatedRoute,
          useValue: {
            queryParams: queryParams.asObservable()
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(Mapa);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('deve aguardar a escolha de uma categoria antes de exibir pontos', () => {
    expect(component.categoriaFiltro()).toBe('');
    expect(component.categoriasFiltro()).toEqual([]);
    expect(component.pontosFiltrados()).toEqual([]);
  });

  it('deve ocultar todos os pontos sem uma categoria selecionada', () => {
    component.categoriaFiltro.set('');
    component.categoriasFiltro.set([]);

    expect(component.pontosFiltrados()).toEqual([]);
  });

  it('deve aplicar a categoria recebida da página Guia e selecionar o ponto mais próximo', () => {
    queryParams.next({ categoria: 'vidro' });

    expect(component.categoriaFiltro()).toBe('vidro');
    expect(component.categoriasFiltro()).toEqual(['vidro']);
    expect(component.pontoSelecionado()?.categoriasAceitas).toContain('vidro');
  });

  it('deve filtrar os pontos pelo termo da busca', () => {
    component.categoriaFiltro.set('eletronicos');
    component.termoBusca.set('Portão da Piedade');
    fixture.detectChanges();

    expect(component.pontosFiltrados().length).toBe(1);
    expect(component.pontosFiltrados()[0].nome).toBe('Ecoponto Portão da Piedade');
  });

  it('deve encontrar endereços mesmo quando a busca não tem acentos', () => {
    component.filtrarPorCategoria('plasticos');
    component.termoBusca.set('Mauritania');

    expect(component.pontosFiltrados().length).toBe(1);
    expect(component.pontosFiltrados()[0].nome).toBe('Ponto de Plásticos Mauritânia');
  });

  it('deve exibir o horário correto conforme o status do ponto', () => {
    const ponto = component.pontos()[0];

    expect(component.textoHorarioStatus(ponto)).toBe('Fecha às 18:00');
    expect(component.textoHorarioStatus({ ...ponto, status: 'Fechado' })).toBe('Abre às 08:00');
  });

  it('deve selecionar um ponto', () => {
    const ponto = component.pontos()[0];
    component.selecionarPonto(ponto);

    expect(component.pontoSelecionado()?.id).toBe(ponto.id);
  });

  it('deve listar os cinco pontos de pilhas', () => {
    component.filtrarPorCategoria('pilhas');

    expect(component.pontosFiltrados().length).toBe(5);
    expect(component.pontosFiltrados().every((ponto) => ponto.categoriasAceitas.includes('pilhas'))).toBeTrue();
  });

  it('deve listar os cinco pontos de medicamentos', () => {
    component.filtrarPorCategoria('medicamentos');

    expect(component.pontosFiltrados().length).toBe(5);
    expect(component.pontosFiltrados().every((ponto) => ponto.categoriasAceitas.includes('medicamentos'))).toBeTrue();
  });

  it('deve listar os quatro pontos de metais', () => {
    component.filtrarPorCategoria('metais');

    expect(component.pontosFiltrados().length).toBe(4);
    expect(component.pontosFiltrados().every((ponto) => ponto.categoriasAceitas.includes('metais'))).toBeTrue();
  });

  it('deve listar os quatro pontos de plásticos', () => {
    component.filtrarPorCategoria('plasticos');

    expect(component.pontosFiltrados().length).toBe(4);
    expect(component.pontosFiltrados().every((ponto) => ponto.categoriasAceitas.includes('plasticos'))).toBeTrue();
  });

  it('deve listar os cinco pontos de papel', () => {
    component.filtrarPorCategoria('papel');

    expect(component.pontosFiltrados().length).toBe(5);
    expect(component.pontosFiltrados().every((ponto) => ponto.categoriasAceitas.includes('papel'))).toBeTrue();
  });
});
