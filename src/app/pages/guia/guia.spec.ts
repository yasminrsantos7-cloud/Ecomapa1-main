
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Guia } from './guia';

describe('Guia', () => {
  let component: Guia;
  let fixture: ComponentFixture<Guia>;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Guia],
      providers: [provideRouter([])]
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
    const cabecalho = el.querySelector('.navbar');
    const links = el.querySelectorAll('.menu a');

    expect(cabecalho).toBeTruthy();
    expect(links.length).toBe(0);
  });

<<<<<<< HEAD
  // Corrigido: o teste antigo esperava 6 categorias, mas a tela mostra 7
  // (Plástico, Papel, Vidro, Metal, Eletrônico, Medicamentos, Pilhas/Baterias).
  // Agora o número esperado vem da própria lista de categorias.
  it('deve renderizar um card para cada categoria', () => {
    const cards = el.querySelectorAll('.card-atalho');

    expect(component.categorias().length).toBe(7);
    expect(cards.length).toBe(component.categorias().length);
=======
  it('deve renderizar as sete categorias de resíduos', () => {
    const botoes = fixture.nativeElement.querySelectorAll('.card-atalho');

    expect(botoes.length).toBe(7);
  });

  it('deve usar as cores correspondentes às categorias da página Início', () => {
    const coresEsperadas: Record<string, string> = {
      plastico: '#c84c4c',
      papel: '#3478b9',
      vidro: '#388653',
      metal: '#ae8410',
      eletronico: '#7054a0',
      medicamentos: '#397c83',
      pilhas: '#c86c2f'
    };

    component.categorias().forEach((categoria) => {
      expect(categoria.cor)
        .withContext(`cor da categoria "${categoria.id}"`)
        .toBe(coresEsperadas[categoria.id]);
    });
>>>>>>> 9e7c2ca48a2bea4fcb560b894873ed842e442fc5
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

      expect(component.guiaAtual().idCategoria).toBe(categoria.id);
      expect(component.guiaAtual().etapas.length).toBe(4);
      expect(component.guiaAtual().curiosidade.texto).toBeTruthy();
    });
  });
<<<<<<< HEAD

  it('deve abrir o mapa filtrado pelo resíduo selecionado', () => {
    const router = TestBed.inject(Router);
    const navegar = spyOn(router, 'navigate').and.resolveTo(true);
    component.selecionarCategoria('metal');

    component.navegarParaMapa();

    expect(navegar).toHaveBeenCalledWith(['/mapa'], {
      queryParams: { categoria: 'metais' }
    });
  });

  // ---------- Novos testes: paleta única (sem cores por categoria) ----------

  it('não deve usar cores inline nos cards e ícones das categorias', () => {
    const comEstiloInline = el.querySelectorAll(
      '.card-atalho[style], .card-atalho [style]'
    );

    expect(comEstiloInline.length).toBe(0);
  });

  it('não deve manter propriedades de cor nas categorias', () => {
    const regexCor = /cor|color|background|bg/i;

    component.categorias().forEach((categoria) => {
      const chavesDeCor = Object.keys(categoria).filter((k) => regexCor.test(k));

      expect(chavesDeCor).withContext(`categoria "${categoria.id}"`).toEqual([]);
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
=======
});
>>>>>>> 9e7c2ca48a2bea4fcb560b894873ed842e442fc5
