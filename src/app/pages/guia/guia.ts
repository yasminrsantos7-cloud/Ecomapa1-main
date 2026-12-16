import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Guia } from './guia';

<<<<<<< HEAD
describe('Guia', () => {
  let component: Guia;
  let fixture: ComponentFixture<Guia>;
  let el: HTMLElement;
=======
export interface CategoriaResiduo {
  id: string;
  nome: string;
  icone: string;
  cor: string;
  corFundo: string;
}
>>>>>>> 9e7c2ca48a2bea4fcb560b894873ed842e442fc5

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

<<<<<<< HEAD
    expect(cabecalho).toBeTruthy();
    expect(links.length).toBe(0);
  });
=======
  readonly categorias = signal<CategoriaResiduo[]>([
    { id: 'plastico', nome: 'Plástico', icone: 'water_bottle_large', cor: '#c84c4c', corFundo: '#fae8e6' },
    { id: 'papel', nome: 'Papel', icone: 'description', cor: '#3478b9', corFundo: '#e5f0fa' },
    { id: 'vidro', nome: 'Vidro', icone: 'glass_cup', cor: '#388653', corFundo: '#e5f3e9' },
    { id: 'metal', nome: 'Metal', icone: 'home_improvement_and_tools', cor: '#ae8410', corFundo: '#f8f0d7' },
    { id: 'eletronico', nome: 'Eletrônico', icone: 'devices_other', cor: '#7054a0', corFundo: '#eee8f7' },
    { id: 'medicamentos', nome: 'Medicamentos', icone: 'medication_liquid', cor: '#397c83', corFundo: '#e5f2f1' },
    { id: 'pilhas', nome: 'Pilhas/Baterias', icone: 'battery_profile', cor: '#c86c2f', corFundo: '#faeee4' }
  ]);
>>>>>>> 9e7c2ca48a2bea4fcb560b894873ed842e442fc5

  it('deve renderizar um card para cada categoria', () => {
    const cards = el.querySelectorAll('.card-atalho');

    expect(component.categorias().length).toBe(7);
    expect(cards.length).toBe(component.categorias().length);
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

  // Testes da paleta única

<<<<<<< HEAD
  it('não deve aplicar estilos inline aos cards ou aos seus elementos', () => {
    const elementosComEstiloInline = el.querySelectorAll(
      '.card-atalho[style], .card-atalho [style]'
    );

    expect(elementosComEstiloInline.length).toBe(0);
  });

  it('não deve manter propriedades de cor nos dados das categorias', () => {
    // Verifica nomes de propriedades usados normalmente para definir cores.
    const propriedadesDeCor =
      /^(cor|color|background|backgroundColor|background-color|bg)$/i;

    component.categorias().forEach((categoria) => {
      const chavesDeCor = Object.keys(categoria).filter((chave) =>
        propriedadesDeCor.test(chave)
      );

      expect(chavesDeCor)
        .withContext(`categoria "${categoria.id}"`)
        .toEqual([]);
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
  fecharMenu(): void {
    this.menuAberto = false;
  }
}
>>>>>>> 9e7c2ca48a2bea4fcb560b894873ed842e442fc5
