import { CommonModule } from '@angular/common';
import { Component, computed, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AccountMenu } from '../../shared/account-menu';
import { ThemeSwitch } from '../../shared/theme-switch';
import { AuthService } from '../../services/auth.service';

export interface CategoriaResiduo {
  id: string;
  nome: string;
  icone: string;
  cor: string;
  corFundo: string;
}

export interface EtapaDescarte {
  numero: number;
  icone: string;
  titulo: string;
  descricao: string;
}

export interface DetalheGuia {
  idCategoria: string;
  nomeItem: string;
  iconeItem: string;
  etapas: EtapaDescarte[];
  curiosidade: {
    titulo: string;
    texto: string;
  };
}

@Component({
  selector: 'app-guia',
  standalone: true,
  imports: [CommonModule, RouterLink, AccountMenu, ThemeSwitch],
  templateUrl: './guia.html',
  styleUrls: ['./guia.css']
})
export class Guia {
  menuAberto = false;

  readonly categorias = signal<CategoriaResiduo[]>([
    { id: 'plastico', nome: 'Plástico', icone: 'water_bottle_large', cor: 'var(--material-plastic)', corFundo: 'color-mix(in srgb, var(--material-plastic) 12%, var(--surface-2))' },
    { id: 'papel', nome: 'Papel', icone: 'description', cor: 'var(--material-paper)', corFundo: 'color-mix(in srgb, var(--material-paper) 12%, var(--surface-2))' },
    { id: 'vidro', nome: 'Vidro', icone: 'glass_cup', cor: 'var(--material-glass)', corFundo: 'color-mix(in srgb, var(--material-glass) 12%, var(--surface-2))' },
    { id: 'metal', nome: 'Metal', icone: 'home_improvement_and_tools', cor: 'var(--material-metal)', corFundo: 'color-mix(in srgb, var(--material-metal) 12%, var(--surface-2))' },
    { id: 'eletronico', nome: 'Eletrônico', icone: 'devices_other', cor: 'var(--material-electronics)', corFundo: 'color-mix(in srgb, var(--material-electronics) 12%, var(--surface-2))' },
    { id: 'medicamentos', nome: 'Medicamentos', icone: 'medication_liquid', cor: 'var(--material-medicine)', corFundo: 'color-mix(in srgb, var(--material-medicine) 12%, var(--surface-2))' },
    { id: 'pilhas', nome: 'Pilhas/Baterias', icone: 'battery_profile', cor: 'var(--material-battery)', corFundo: 'color-mix(in srgb, var(--material-battery) 12%, var(--surface-2))' }
  ]);

  readonly categoriaSelecionadaId = signal('plastico');

  private readonly dadosGuias: Record<string, DetalheGuia> = {
    eletronico: {
      idCategoria: 'eletronico',
      nomeItem: 'Eletrônico',
      iconeItem: 'devices_other',
      etapas: [
        { numero: 1, icone: '1', titulo: '1. Remova seus dados', descricao: 'Faça backup e restaure as configurações de fábrica do aparelho para proteger seus dados pessoais.' },
        { numero: 2, icone: '2', titulo: '2. Separe acessórios', descricao: 'Separe cabos, carregadores e capinhas, pois podem possuir processos de reciclagem distintos.' },
        { numero: 3, icone: '3', titulo: '3. Leve ao ponto', descricao: 'Encontre o ecoponto ou caixa de coleta autorizada mais próxima no nosso mapa interativo.' },
        { numero: 4, icone: '4', titulo: '4. Preserve o meio ambiente', descricao: 'Evite que metais pesados como chumbo e mercúrio contaminem o solo e os lençóis freáticos.' }
      ],
      curiosidade: { titulo: 'Você sabe?', texto: 'Um único celular antigo descartado incorretamente pode contaminar milhares de litros de água devido à presença de metais pesados em seus componentes!' }
    },
    plastico: {
      idCategoria: 'plastico',
      nomeItem: 'Plástico',
      iconeItem: 'water_bottle_large',
      etapas: [
        { numero: 1, icone: '1', titulo: '1. Separe dos orgânicos', descricao: 'Coloque embalagens plásticas junto aos materiais recicláveis, longe de restos de comida.' },
        { numero: 2, icone: '2', titulo: '2. Esvazie e limpe', descricao: 'Retire o conteúdo e faça uma limpeza rápida para evitar mau cheiro e contaminação.' },
        { numero: 3, icone: '3', titulo: '3. Reduza o volume', descricao: 'Amasse garrafas e empilhe embalagens para facilitar o transporte e a triagem.' },
        { numero: 4, icone: '4', titulo: '4. Encaminhe à coleta', descricao: 'Coloque os plásticos na coleta seletiva ou leve-os a uma cooperativa.' }
      ],
      curiosidade: { titulo: 'Você sabe?', texto: 'Muitos plásticos podem virar novos produtos, mas precisam chegar limpos e separados à cooperativa.' }
    },
    papel: {
      idCategoria: 'papel',
      nomeItem: 'Papel',
      iconeItem: 'description',
      etapas: [
        { numero: 1, icone: '1', titulo: '1. Separe os papéis', descricao: 'Junte jornais, folhas, caixas e embalagens de papel que estejam em boas condições para reciclagem.' },
        { numero: 2, icone: '2', titulo: '2. Mantenha seco', descricao: 'Não misture papel molhado, engordurado ou com restos de comida aos recicláveis.' },
        { numero: 3, icone: '3', titulo: '3. Desmonte as caixas', descricao: 'Abra e achate caixas de papelão para ocupar menos espaço durante o transporte.' },
        { numero: 4, icone: '4', titulo: '4. Envie para a coleta', descricao: 'Coloque o papel na coleta seletiva ou entregue em uma cooperativa de reciclagem.' }
      ],
      curiosidade: { titulo: 'Você sabe?', texto: 'Reciclar uma tonelada de papel ajuda a economizar árvores, água e energia no processo de produção.' }
    },
    vidro: {
      idCategoria: 'vidro',
      nomeItem: 'Garrafas e potes de vidro',
      iconeItem: 'glass_cup',
      etapas: [
        { numero: 1, icone: '1', titulo: '1. Proteja suas mãos', descricao: 'Use luvas para recolher cacos e nunca tente compactar o vidro com as mãos.' },
        { numero: 2, icone: '2', titulo: '2. Esvazie e lave', descricao: 'Retire os resíduos dos potes e garrafas antes de encaminhá-los.' },
        { numero: 3, icone: '3', titulo: '3. Embale os cacos', descricao: 'Envolva vidros quebrados em papelão ou coloque-os em uma caixa resistente identificada.' },
        { numero: 4, icone: '4', titulo: '4. Leve ao ponto correto', descricao: 'Encaminhe o vidro à coleta seletiva ou a um ponto que aceite esse material.' }
      ],
      curiosidade: { titulo: 'Você sabe?', texto: 'O vidro pode ser reciclado várias vezes sem perder sua qualidade, reduzindo a extração de areia e outros minerais.' }
    },
    metal: {
      idCategoria: 'metal',
      nomeItem: 'Metal',
      iconeItem: 'home_improvement_and_tools',
      etapas: [
        { numero: 1, icone: '1', titulo: '1. Separe os metais', descricao: 'Junte latas de alumínio, aço e outras embalagens metálicas aos recicláveis.' },
        { numero: 2, icone: '2', titulo: '2. Esvazie e limpe', descricao: 'Retire restos de alimentos e líquidos para evitar contaminação durante a triagem.' },
        { numero: 3, icone: '3', titulo: '3. Reduza o volume', descricao: 'Amasse as latas com cuidado para facilitar o armazenamento e o transporte.' },
        { numero: 4, icone: '4', titulo: '4. Encaminhe à coleta', descricao: 'Leve os metais à coleta seletiva ou a uma cooperativa de reciclagem.' }
      ],
      curiosidade: { titulo: 'Você sabe?', texto: 'O alumínio pode ser reciclado muitas vezes e sua reciclagem economiza grande quantidade de energia.' }
    },
    medicamentos: {
      idCategoria: 'medicamentos',
      nomeItem: 'Medicamentos',
      iconeItem: 'medication_liquid',
      etapas: [
        { numero: 1, icone: '1', titulo: '1. Separe os medicamentos', descricao: 'Reúna medicamentos vencidos ou que não serão mais usados, mantendo-os em suas embalagens.' },
        { numero: 2, icone: '2', titulo: '2. Não descarte no lixo comum', descricao: 'Não jogue medicamentos na pia, no vaso sanitário ou junto ao lixo doméstico.' },
        { numero: 3, icone: '3', titulo: '3. Procure um ponto de coleta', descricao: 'Leve os medicamentos a uma farmácia ou unidade de saúde que aceite esse tipo de resíduo.' },
        { numero: 4, icone: '4', titulo: '4. Entregue para destinação correta', descricao: 'Siga as orientações do ponto de coleta para o recebimento das embalagens e dos medicamentos.' }
      ],
      curiosidade: { titulo: 'Você sabe?', texto: 'O descarte incorreto de medicamentos pode contaminar a água e o solo.' }
    },
    pilhas: {
      idCategoria: 'pilhas',
      nomeItem: 'Pilhas e baterias',
      iconeItem: 'battery_profile',
      etapas: [
        { numero: 1, icone: '1', titulo: '1. Separe pilhas e baterias', descricao: 'Guarde as pilhas e baterias usadas separadas do lixo comum.' },
        { numero: 2, icone: '2', titulo: '2. Não abra nem danifique', descricao: 'Não tente desmontar, perfurar ou queimar pilhas e baterias.' },
        { numero: 3, icone: '3', titulo: '3. Leve a um ponto de coleta', descricao: 'Procure coletores específicos em lojas, supermercados ou ecopontos.' },
        { numero: 4, icone: '4', titulo: '4. Faça o descarte correto', descricao: 'Deposite o material no coletor indicado e siga as orientações do estabelecimento.' }
      ],
      curiosidade: { titulo: 'Você sabe?', texto: 'Pilhas e baterias devem ser encaminhadas para pontos de coleta próprios para evitar a contaminação ambiental.' }
    },
    organico: {
      idCategoria: 'organico',
      nomeItem: 'Resíduos orgânicos',
      iconeItem: 'OR',
      etapas: [
        { numero: 1, icone: '1', titulo: '1. Separe os restos', descricao: 'Separe cascas, frutas, verduras e outros resíduos orgânicos dos materiais recicláveis.' },
        { numero: 2, icone: '2', titulo: '2. Use um recipiente adequado', descricao: 'Armazene os resíduos em um recipiente fechado para evitar odores e insetos.' },
        { numero: 3, icone: '3', titulo: '3. Faça compostagem', descricao: 'Sempre que possível, encaminhe os resíduos para uma composteira doméstica ou comunitária.' },
        { numero: 4, icone: '4', titulo: '4. Aproveite o adubo', descricao: 'Use o composto produzido para nutrir plantas e devolver nutrientes ao solo.' }
      ],
      curiosidade: { titulo: 'Você sabe?', texto: 'A compostagem transforma resíduos orgânicos em adubo e reduz a quantidade de lixo enviada aos aterros.' }
    }
  };

  readonly guiaAtual = computed(() =>
    this.dadosGuias[this.categoriaSelecionadaId()] || this.dadosGuias['plastico']
  );

  menuItens = [
    { rotulo: 'Início', link: '/inicio' },
    { rotulo: 'Guia', link: '/guia' },
    { rotulo: 'Mapa', link: '/mapa' },
  ];

  menuCabecalho: { rotulo: string; link: string }[] = [];

  constructor(private readonly router: Router, private readonly auth: AuthService) {}

  selecionarCategoria(id: string): void {
    this.categoriaSelecionadaId.set(id);
  }

  navegarParaMapa(): void {
    const categoriasMapa: Record<string, string> = {
      plastico: 'plasticos',
      papel: 'papel',
      vidro: 'vidro',
      metal: 'metais'
    };
    const categoria = categoriasMapa[this.categoriaSelecionadaId()];

    if (categoria) {
      this.router.navigate(['/mapa'], { queryParams: { categoria } });
      return;
    }

    this.router.navigate(['/mapa']);
  }

  sair(): void {
    this.auth.sair().subscribe(() => this.router.navigate(['/login']));
  }

  alternarMenu(): void {
    this.menuAberto = !this.menuAberto;
  }

  fecharMenu(): void {
    this.menuAberto = false;
  }
}
