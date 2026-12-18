import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { Conquistas } from './conquistas';

describe('Conquistas', () => {
  let component: Conquistas;
  let fixture: ComponentFixture<Conquistas>;

  beforeEach(async () => {
    
    localStorage.clear();
    sessionStorage.clear();

    await TestBed.configureTestingModule({
      imports: [Conquistas],
      providers: [provideRouter([]), provideHttpClient()]
    }).compileComponents();

    fixture = TestBed.createComponent(Conquistas);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('deve criar o componente', () => {
    expect(component).toBeTruthy();
  });

  it('deve iniciar com os dados zerados', () => {
    expect(component.perfil.nivel).toBe(1);
    expect(component.perfil.pontosAcumulados).toBe(0);
    expect(component.perfil.totalDescartes).toBe(0);
    expect(component.historico.length).toBe(0);
  });

  it('deve mostrar sete resíduos e atualizar a contagem no card correspondente', () => {
    expect(component.contagensPorMaterial.length).toBe(7);
    expect(component.contagensPorMaterial.every(({ quantidade }) => quantidade === 0)).toBeTrue();

    component.registrarDescarte('Plástico', 'Ponto Teste');

    expect(component.contagensPorMaterial.find(({ material }) => material === 'Plástico')?.quantidade).toBe(1);
    expect(component.contagensPorMaterial.find(({ material }) => material === 'Papel')?.quantidade).toBe(0);
  });

  it('deve contabilizar medicamentos e pilhas/baterias registrados', () => {
    component.registrarDescarte('Medicamentos', 'Ponto Teste');
    component.registrarDescarte('Pilhas/Baterias', 'Ponto Teste');

    expect(component.contagensPorMaterial.find(({ material }) => material === 'Medicamentos')?.quantidade).toBe(1);
    expect(component.contagensPorMaterial.find(({ material }) => material === 'Pilhas/Baterias')?.quantidade).toBe(1);
    expect(component.perfil.pontosAcumulados).toBe(200);
  });

  it('deve evoluir o perfil ao registrar um descarte', () => {
   
    component.registrarDescarte('Vidro (🍼)', 'Ponto Teste');
    
    expect(component.perfil.totalDescartes).toBe(1);
    expect(component.perfil.pontosAcumulados).toBe(150);
    expect(component.historico.length).toBe(1);
    expect(component.badges[0].desbloqueado).toBeTrue(); 
  });
});
