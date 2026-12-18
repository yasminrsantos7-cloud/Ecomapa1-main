import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter, Router } from '@angular/router';
import { Guia } from './guia';

describe('Guia', () => {
  let component: Guia;
  let fixture: ComponentFixture<Guia>;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Guia],
      providers: [provideRouter([]), provideHttpClient()]
    }).compileComponents();

    fixture = TestBed.createComponent(Guia);
    component = fixture.componentInstance;
    el = fixture.nativeElement;
    fixture.detectChanges();
  });

  it('deve criar o componente', () => {
    expect(component).toBeTruthy();
  });

  it('deve exibir o cabeçalho sem links de navegação', () => {
    expect(el.querySelector('.navbar')).toBeTruthy();
    expect(el.querySelectorAll('.menu a').length).toBe(0);
  });

  it('deve renderizar um card para cada uma das sete categorias', () => {
    const cards = el.querySelectorAll('.card-atalho');

    expect(component.categorias().length).toBe(7);
    expect(cards.length).toBe(component.categorias().length);
  });

  it('deve usar as cores semânticas corretas para cada resíduo', () => {
    const coresEsperadas: Record<string, string> = {
      plastico: 'var(--material-plastic)',
      papel: 'var(--material-paper)',
      vidro: 'var(--material-glass)',
      metal: 'var(--material-metal)',
      eletronico: 'var(--material-electronics)',
      medicamentos: 'var(--material-medicine)',
      pilhas: 'var(--material-battery)'
    };
    const fundosEsperados: Record<string, string> = Object.fromEntries(
      Object.entries(coresEsperadas).map(([id, cor]) => [
        id,
        `color-mix(in srgb, ${cor} 12%, var(--surface-2))`
      ])
    );
    const cards = el.querySelectorAll<HTMLElement>('.card-atalho');

    component.categorias().forEach((categoria, index) => {
      expect(categoria.cor)
        .withContext(`cor da categoria "${categoria.id}"`)
        .toBe(coresEsperadas[categoria.id]);
      expect(cards[index].style.getPropertyValue('--cor-categoria'))
        .withContext(`cor CSS do card "${categoria.id}"`)
        .toBe(categoria.cor);
      expect(categoria.corFundo)
        .withContext(`fundo claro da categoria "${categoria.id}"`)
        .toBe(fundosEsperados[categoria.id]);
    });
  });

  it('deve atualizar o guia ao selecionar metal', () => {
    component.selecionarCategoria('metal');
    fixture.detectChanges();

    expect(component.guiaAtual().nomeItem).toBe('Metal');
    expect(component.guiaAtual().etapas.length).toBe(4);
  });

  it('deve exibir informações próprias para cada categoria', () => {
    component.categorias().forEach((categoria) => {
      component.selecionarCategoria(categoria.id);
      fixture.detectChanges();

      expect(component.guiaAtual().idCategoria).toBe(categoria.id);
      expect(component.guiaAtual().etapas.length).toBe(4);
      expect(component.guiaAtual().curiosidade.texto).toBeTruthy();
    });
  });

  it('deve abrir o mapa filtrado pelo resíduo selecionado', () => {
    const router = TestBed.inject(Router);
    const navegar = spyOn(router, 'navigate').and.resolveTo(true);

    component.selecionarCategoria('metal');
    component.navegarParaMapa();

    expect(navegar).toHaveBeenCalledWith(['/mapa'], {
      queryParams: { categoria: 'metais' }
    });
  });

  it('deve marcar apenas o card selecionado como ativo', () => {
    component.selecionarCategoria('metal');
    fixture.detectChanges();

    const ativos = el.querySelectorAll('.card-atalho.ativo');

    expect(ativos.length).toBe(1);
    expect(ativos[0].textContent).toContain('Metal');
  });

  it('deve trocar o card ativo ao selecionar outra categoria', () => {
    component.selecionarCategoria('metal');
    fixture.detectChanges();

    component.selecionarCategoria('vidro');
    fixture.detectChanges();

    const ativos = el.querySelectorAll('.card-atalho.ativo');

    expect(ativos.length).toBe(1);
    expect(ativos[0].textContent).toContain('Vidro');
  });
});
