import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import {
  Conquistas,
  META_AMIGO_PONTOS,
  META_EMBAIXADOR_NIVEL,
  META_EMBAIXADOR_PONTOS,
  META_GUARDIAO_DESCARTES,
} from './conquistas';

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

  it('deve exigir mais pontos e descartes nas medalhas', () => {
    expect(META_AMIGO_PONTOS).toBe(2000);
    expect(META_GUARDIAO_DESCARTES).toBe(25);
    expect(META_EMBAIXADOR_NIVEL).toBe(10);
    expect(META_EMBAIXADOR_PONTOS).toBe(5000);
    expect(component.badges.find(b => b.id === '2')?.descricao).toContain('2.000');
    expect(component.badges.find(b => b.id === '3')?.descricao).toContain('25');
    expect(component.badges.find(b => b.id === '4')?.descricao).toContain('nível 10');
  });

  it('não deve desbloquear medalhas altas com poucos descartes', () => {
    component.registrarDescarte('Eletrônicos', 'Ponto Teste');

    expect(component.perfil.pontosAcumulados).toBe(200);
    expect(component.badges.find(b => b.id === '2')?.desbloqueado).toBeFalse();
    expect(component.badges.find(b => b.id === '3')?.desbloqueado).toBeFalse();
    expect(component.badges.find(b => b.id === '4')?.desbloqueado).toBeFalse();
  });

  it('deve desbloquear o Guardião ao atingir a nova meta de descartes', () => {
    for (let i = 0; i < META_GUARDIAO_DESCARTES; i++) {
      component.registrarDescarte('Plástico', 'Ponto Teste');
    }

    expect(component.perfil.totalDescartes).toBe(META_GUARDIAO_DESCARTES);
    expect(component.badges.find(b => b.id === '3')?.desbloqueado).toBeTrue();
    expect(component.badges.find(b => b.id === '2')?.desbloqueado).toBeTrue();
  });
});
