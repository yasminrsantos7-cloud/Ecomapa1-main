import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, effect, ElementRef, HostBinding, HostListener, inject, Input, OnDestroy, OnInit, signal, ViewChild } from '@angular/core';
import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ProgressoConquistas } from '../../services/progresso-conquistas';
import { apiUrl } from '../../services/api-url';
import { ThemeSwitch } from '../../shared/theme-switch';

type ConfiancaAnalise = 'alta' | 'média' | 'baixa';

interface ResultadoAnalise {
  item: string;
  material: string;
  lixeira: string;
  destino: string;
  preparo: string[];
  reciclavel: boolean;
  dica: string;
  confianca: ConfiancaAnalise;
}

interface MensagemChat {
  role: 'user' | 'model';
  texto: string;
  imagemUrl?: string;
  horario?: number;
}

interface CoordenadasUsuario {
  latitude: number;
  longitude: number;
}

@Component({
  selector: 'app-analisar-residuo',
  standalone: true,
  imports: [DatePipe, NgTemplateOutlet, RouterLink, ThemeSwitch],
  templateUrl: './analisar-residuo.html',
  styleUrl: './analisar-residuo.css',
})
export class AnalisarResiduo implements OnInit, OnDestroy {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly progressoConquistas = inject(ProgressoConquistas);

  private static nextInputId = 0;

  @Input() popupMode = false;
  @HostBinding('class.popup-host')
  get isPopupHost(): boolean {
    return this.popupMode;
  }

  readonly inputId = `foto-residuo-${AnalisarResiduo.nextInputId++}`;
  readonly resultado = signal<ResultadoAnalise | null>(null);
  readonly carregando = signal(false);
  readonly erro = signal('');
  readonly apiOnline = signal<boolean | null>(null);
  readonly arquivoSelecionado = signal<File | null>(null);
  readonly previaUrl = signal<string | null>(null);
  readonly popupAberto = signal(false);
  private readonly mensagemInicialChat: MensagemChat = {
    role: 'model',
    texto: 'Olá! Envie uma foto ou pergunte sobre o descarte de resíduos.',
    horario: Date.now(),
  };
  readonly mensagensChat = signal<MensagemChat[]>([this.mensagemInicialChat]);
  readonly mensagemChat = signal('');
  readonly mensagemLocalizacaoChat = signal('');
  readonly localizandoPontos = signal(false);
  readonly coordenadasCompartilhadas = signal<CoordenadasUsuario | null>(null);
  readonly fotoChat = signal<File | null>(null);
  readonly fotoChatUrl = signal<string | null>(null);
  readonly cameraAberta = signal(false);

  readonly chatFotoInputId = `chat-foto-${AnalisarResiduo.nextInputId++}`;
  private chaveHistoricoChat: string | null = null;
  private readonly urlsChat = new Set<string>();
  private cameraStream: MediaStream | null = null;
  private cameraVideoElement: HTMLVideoElement | null = null;
  private cameraRequestId = 0;
  private chatRequestId = 0;
  private locationRequestId = 0;
  private readonly sincronizarHistoricoConta = effect(() => {
    const email = this.auth.usuarioAtual()?.email ?? sessionStorage.getItem('usuarioEmail');
    this.atualizarContaHistorico(email);
  });

  @ViewChild('cameraPreview')
  set cameraPreview(element: ElementRef<HTMLVideoElement> | undefined) {
    this.cameraVideoElement = element?.nativeElement ?? null;
    if (this.cameraVideoElement && this.cameraStream) {
      this.cameraVideoElement.srcObject = this.cameraStream;
      void this.cameraVideoElement.play().catch(() => {
        this.erro.set('Não foi possível iniciar a prévia da câmera.');
        this.fecharCamera();
      });
    }
  }

  ngOnInit(): void {
    this.verificarApi();
  }

  verificarApi(): void {
    this.apiOnline.set(null);
    this.http.get<{ status: string }>(apiUrl('/api/health')).subscribe({
      next: (resposta) => this.apiOnline.set(resposta.status === 'ok'),
      error: () => this.apiOnline.set(false),
    });
  }

  abrirPopup(): void {
    this.popupAberto.set(true);
  }

  fecharPopup(): void {
    this.chatRequestId += 1;
    this.locationRequestId += 1;
    this.fecharCamera();
    this.mensagensChat.update((mensagens) => mensagens.map((mensagem) => {
      if (!mensagem.imagemUrl) return mensagem;
      const marcadorImagem = '[Imagem enviada]';
      return {
        role: mensagem.role,
        texto: mensagem.texto ? `${mensagem.texto}\n${marcadorImagem}` : marcadorImagem,
        horario: mensagem.horario,
      };
    }));
    this.salvarHistoricoChat();
    this.mensagemChat.set('');
    this.mensagemLocalizacaoChat.set('');
    this.localizandoPontos.set(false);
    this.coordenadasCompartilhadas.set(null);
    this.limparFotoChatPendente();
    this.erro.set('');
    this.carregando.set(false);
    for (const url of this.urlsChat) {
      URL.revokeObjectURL(url);
    }
    this.urlsChat.clear();
    this.popupAberto.set(false);
  }

  @HostListener('document:keydown.escape')
  fecharPopupComEscape(): void {
    if (this.popupMode && this.popupAberto()) {
      if (this.cameraAberta()) {
        this.fecharCamera();
      } else {
        this.fecharPopup();
      }
    }
  }

  selecionar(event: Event): void {
    const input = event.target as HTMLInputElement;
    const arquivo = input.files?.[0];
    input.value = '';
    if (!arquivo) return;

    this.limparPrevia();
    this.resultado.set(null);
    this.erro.set('');

    if (!arquivo.type.startsWith('image/')) {
      this.erro.set('Selecione um arquivo de imagem.');
      input.value = '';
      return;
    }

    if (arquivo.size > 7 * 1024 * 1024) {
      this.erro.set('A imagem deve ter no máximo 7 MB.');
      input.value = '';
      return;
    }

    this.arquivoSelecionado.set(arquivo);
    this.previaUrl.set(URL.createObjectURL(arquivo));
  }

  atualizarMensagemChat(event: Event): void {
    this.mensagemChat.set((event.target as HTMLTextAreaElement).value);
  }

  selecionarFotoChat(event: Event): void {
    const input = event.target as HTMLInputElement;
    const arquivo = input.files?.[0];
    input.value = '';
    if (!arquivo) return;

    if (!arquivo.type.startsWith('image/')) {
      this.erro.set('Selecione um arquivo de imagem.');
      input.value = '';
      return;
    }

    if (arquivo.size > 7 * 1024 * 1024) {
      this.erro.set('A imagem deve ter no máximo 7 MB.');
      input.value = '';
      return;
    }

    this.selecionarFotoChatArquivo(arquivo);
  }

  removerFotoChat(): void {
    this.limparFotoChatPendente();
  }

  baixarFotoChat(): void {
    const foto = this.fotoChat();
    if (!foto) return;
    this.baixarArquivo(foto);
  }

  baixarFotoDaMensagem(url: string | undefined): void {
    if (!url) return;
    const link = document.createElement('a');
    link.href = url;
    link.download = `foto-residuo-${Date.now()}.jpg`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  baixarPreviaAnalise(): void {
    const arquivo = this.arquivoSelecionado();
    if (!arquivo) return;
    this.baixarArquivo(arquivo);
  }

  private baixarArquivo(arquivo: File): void {
    const url = URL.createObjectURL(arquivo);
    const link = document.createElement('a');
    link.href = url;
    link.download = arquivo.name || `foto-residuo-${Date.now()}.jpg`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async abrirCamera(): Promise<void> {
    this.erro.set('');
    if (!navigator.mediaDevices?.getUserMedia) {
      this.erro.set('A câmera não está disponível. Acesse o site por HTTPS ou localhost.');
      return;
    }

    this.cameraAberta.set(true);
    const requestId = ++this.cameraRequestId;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: 'environment' } },
      });
      if (requestId !== this.cameraRequestId) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      this.cameraStream = stream;
      if (this.cameraVideoElement) {
        this.cameraVideoElement.srcObject = this.cameraStream;
        await this.cameraVideoElement.play();
      }
    } catch (error) {
      if (requestId !== this.cameraRequestId) return;
      this.fecharCamera();
      if (error instanceof DOMException && error.name === 'NotAllowedError') {
        this.erro.set('Permita o acesso à câmera nas configurações do navegador e tente novamente.');
      } else if (error instanceof DOMException && error.name === 'NotFoundError') {
        this.erro.set('Nenhuma câmera foi encontrada neste dispositivo.');
      } else {
        this.erro.set('Não foi possível abrir a câmera. Verifique a conexão e a permissão do navegador.');
      }
    }
  }

  capturarFotoChat(): void {
    const video = this.cameraVideoElement;
    if (!video?.videoWidth || !video.videoHeight) {
      this.erro.set('A câmera ainda está carregando. Tente novamente em instantes.');
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext('2d');
    if (!context) {
      this.erro.set('Não foi possível capturar a foto. Tente novamente.');
      return;
    }

    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (!blob) {
        this.erro.set('Não foi possível gerar a foto. Tente novamente.');
        return;
      }

      const arquivo = new File([blob], `foto-residuo-${Date.now()}.jpg`, { type: 'image/jpeg' });
      if (arquivo.size > 7 * 1024 * 1024) {
        this.erro.set('A foto deve ter no máximo 7 MB.');
        return;
      }

      this.selecionarFotoChatArquivo(arquivo);
      this.fecharCamera();
    }, 'image/jpeg', 0.9);
  }

  fecharCamera(): void {
    this.cameraRequestId += 1;
    this.cameraStream?.getTracks().forEach((track) => track.stop());
    this.cameraStream = null;
    this.cameraVideoElement?.pause();
    if (this.cameraVideoElement) this.cameraVideoElement.srcObject = null;
    this.cameraAberta.set(false);
  }

  enviarChatPorEnter(event: Event): void {
    const teclado = event as KeyboardEvent;
    if (teclado.key === 'Enter' && !teclado.shiftKey) {
      teclado.preventDefault();
      this.enviarMensagemChat();
    }
  }

  buscarPontosProximos(): void {
    if (!navigator.geolocation) {
      this.mensagemLocalizacaoChat.set('Este navegador não oferece suporte à localização.');
      return;
    }

    this.localizandoPontos.set(true);
    this.coordenadasCompartilhadas.set(null);
    this.mensagemLocalizacaoChat.set('Solicitando permissão para acessar sua localização...');
    const requestId = ++this.locationRequestId;
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (requestId !== this.locationRequestId) return;
        this.localizandoPontos.set(false);
        this.mensagemLocalizacaoChat.set(
          'Localização compartilhada nesta conversa. Você pode perguntar por um tipo de resíduo.',
        );
        const coordenadas = {
          latitude: coords.latitude,
          longitude: coords.longitude,
        };
        this.coordenadasCompartilhadas.set(coordenadas);
        const pergunta = this.mensagemChat().trim()
          || 'Encontre pontos de descarte próximos à minha localização.';
        this.enviarMensagemChat(coordenadas, pergunta);
      },
      (error: GeolocationPositionError) => {
        if (requestId !== this.locationRequestId) return;
        this.localizandoPontos.set(false);
        const mensagem = error.code === error.PERMISSION_DENIED
          ? 'Permita o acesso à localização para encontrar pontos próximos.'
          : error.code === error.TIMEOUT
            ? 'A localização demorou demais. Tente novamente.'
            : 'Não foi possível obter sua localização.';
        this.mensagemLocalizacaoChat.set(mensagem);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    );
  }

  private consultaProgressoPessoal(texto: string): boolean {
    const pergunta = texto
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLocaleLowerCase();

    return /\bdescartei\b|\bmeus descartes\b|\bmeu historico\b|\bminhas conquistas\b|\bminha conquista\b|\bmeu progresso\b/.test(pergunta)
      || /\b(historico|registros?)\b.{0,30}\b(descartes?|residuos?)\b/.test(pergunta)
      || /\b(meu|minha|meus|minhas)\b.{0,30}\b(nivel|ponto|xp|horta|descarte|historico|conquista)\w*\b/.test(pergunta)
      || /\b(qual|quanto|quantos|quantas)\b.{0,35}\b(nivel|ponto|xp|horta|descarte|historico|conquista)\w*\b/.test(pergunta)
      || /\bconquista\w*\b.*\b(tenho|obtive|desbloque|andamento|falta|progresso|papel|plastico|vidro|metal|eletronico)\w*\b/.test(pergunta)
      || /\b(quanto|quantos|quantas|em qual)\b.*\b(falta|descarte|vezes|residuo|tipo)\w*\b/.test(pergunta);
  }

  enviarMensagemChat(
    coordenadas?: CoordenadasUsuario,
    textoForcado?: string,
  ): void {
    const texto = textoForcado ?? this.mensagemChat().trim();
    const foto = this.fotoChat();
    if ((!texto && !foto) || this.carregando()) return;

    const historico = this.mensagensChat();
    const requestId = this.chatRequestId;
    const fotoUrl = this.fotoChatUrl() ?? undefined;
    this.mensagensChat.set([
      ...historico,
      { role: 'user', texto, imagemUrl: fotoUrl, horario: Date.now() },
    ]);
    this.salvarHistoricoChat();

    const formData = new FormData();
    if (texto) formData.append('mensagem', texto);
    if (foto) formData.append('foto', foto);
    const localizacao = coordenadas ?? this.coordenadasCompartilhadas();
    if (localizacao) {
      formData.append('latitude', String(localizacao.latitude));
      formData.append('longitude', String(localizacao.longitude));
    }
    // Mantém o histórico completo na interface, mas limita o contexto enviado à API.
    formData.append('historico', JSON.stringify(
      historico.slice(-8).map(({ role, texto: conteudo }) => ({ role, text: conteudo })),
    ));
    const conversaSobreProgresso = this.consultaProgressoPessoal(texto)
      || historico.some((mensagem) =>
        mensagem.role === 'user' && this.consultaProgressoPessoal(mensagem.texto),
      );
    if (conversaSobreProgresso) {
      formData.append('conquistas', JSON.stringify(this.progressoConquistas.obterContextoChat()));
    }

    this.mensagemChat.set('');
    this.limparFotoChatPendente(false);
    this.erro.set('');
    this.carregando.set(true);

    this.http
      .post<{ resposta: string }>(apiUrl('/api/chat-residuo'), formData)
      .subscribe({
        next: ({ resposta }) => {
          if (requestId !== this.chatRequestId) return;
          this.mensagensChat.update((mensagens) => [
            ...mensagens,
            { role: 'model', texto: resposta, horario: Date.now() },
          ]);
          this.salvarHistoricoChat();
          this.carregando.set(false);
        },
        error: (error: HttpErrorResponse) => {
          if (requestId !== this.chatRequestId) return;
          const mensagem = error.error?.erro;
          this.erro.set(
            typeof mensagem === 'string'
              ? mensagem
              : this.mensagemErroPorStatus(error.status),
          );
          this.carregando.set(false);
        },
      });
  }

  analisar(): void {
    const arquivo = this.arquivoSelecionado();
    if (!arquivo) return;

    this.erro.set('');
    this.resultado.set(null);

    const formData = new FormData();
    formData.append('foto', arquivo);
    this.carregando.set(true);

    this.http
      .post<ResultadoAnalise>(apiUrl('/api/analisar-residuo'), formData)
      .subscribe({
        next: (resultado) => {
          this.resultado.set(resultado);
          this.carregando.set(false);
        },
        error: (error: HttpErrorResponse) => {
          const mensagem = error.error?.erro;
          const mensagemPorStatus =
            error.status === 0
              ? 'Não foi possível conectar à API. Verifique se o serviço está disponível.'
              : error.status === 429
                ? 'Limite de uso atingido. A quota do Gemini pode estar esgotada; aguarde o reset do limite.'
                : error.status === 503
              ? 'Serviço ocupado, tente novamente'
                : error.status === 504
                  ? 'O serviço demorou para responder. Tente novamente.'
                  : error.status >= 500
                    ? `Erro interno da API (HTTP ${error.status}). Confira o terminal onde ela está rodando.`
                    : `Não foi possível analisar a foto (HTTP ${error.status}).`;
          this.erro.set(typeof mensagem === 'string' ? mensagem : mensagemPorStatus);
          this.carregando.set(false);
        },
      });
  }

  nomeMaterial(id: string): string {
    const nomes: Record<string, string> = {
      plastico: 'Plástico',
      papel: 'Papel e papelão',
      vidro: 'Vidro',
      metal: 'Metal',
      eletronico: 'Resíduos eletrônicos',
      medicamentos: 'Medicamentos',
      'pilhas-baterias': 'Pilhas e baterias',
      organico: 'Resíduos orgânicos',
      outro: 'Outro',
    };

    return nomes[id] ?? id;
  }

  limparHistoricoChat(): void {
    this.chatRequestId += 1;
    this.fecharCamera();
    this.limparFotoChatPendente();
    this.mensagemChat.set('');
    this.erro.set('');
    this.carregando.set(false);
    for (const url of this.urlsChat) URL.revokeObjectURL(url);
    this.urlsChat.clear();
    this.mensagensChat.set([this.mensagemInicialChat]);
    this.salvarHistoricoChat();
  }

  ngOnDestroy(): void {
    this.fecharCamera();
    this.limparPrevia();
    for (const url of this.urlsChat) {
      URL.revokeObjectURL(url);
    }
  }

  private mensagemErroPorStatus(status: number): string {
    if (status === 0) {
      return 'Não foi possível conectar à API. Verifique se o serviço está disponível.';
    }
    if (status === 429) {
      return 'Limite de uso atingido. Aguarde a renovação da quota do Gemini.';
    }
    if (status === 503) return 'Serviço ocupado, tente novamente';
    if (status === 504) return 'O serviço demorou para responder. Tente novamente.';
    return `Não foi possível enviar a mensagem (HTTP ${status}).`;
  }

  private atualizarContaHistorico(email: string | null): void {
    const chave = email?.trim()
      ? `ecomapa:chat:v1:${encodeURIComponent(email.trim().toLowerCase())}`
      : null;
    if (chave === this.chaveHistoricoChat) return;

    this.chaveHistoricoChat = chave;
    this.chatRequestId += 1;
    this.carregando.set(false);
    this.popupAberto.set(false);
    this.mensagemChat.set('');
    this.mensagemLocalizacaoChat.set('');
    this.localizandoPontos.set(false);
    this.coordenadasCompartilhadas.set(null);
    this.erro.set('');
    this.fecharCamera();
    this.limparFotoChatPendente();
    for (const url of this.urlsChat) URL.revokeObjectURL(url);
    this.urlsChat.clear();
    this.mensagensChat.set([this.mensagemInicialChat]);
    if (chave) this.carregarHistoricoChat(chave);
  }

  private carregarHistoricoChat(chave: string): void {
    try {
      const salvo = localStorage.getItem(chave);
      if (!salvo) return;
      const dados: unknown = JSON.parse(salvo);
      if (!Array.isArray(dados)) return;
      const mensagens = dados.filter((item): item is MensagemChat => {
        if (typeof item !== 'object' || item === null) return false;
        const mensagem = item as MensagemChat;
        return (mensagem.role === 'user' || mensagem.role === 'model')
          && typeof mensagem.texto === 'string';
      }).map(({ role, texto, horario }) => ({
        role,
        texto,
        horario: typeof horario === 'number' && Number.isFinite(horario) ? horario : undefined,
      }));
      if (mensagens.length) this.mensagensChat.set([this.mensagemInicialChat, ...mensagens]);
    } catch {
      // Ignora dados locais corrompidos ou indisponibilidade do armazenamento do navegador.
    }
  }

  private salvarHistoricoChat(): void {
    if (!this.chaveHistoricoChat) return;
    const mensagens = this.mensagensChat().slice(1).map(({ role, texto, imagemUrl, horario }) => ({
      role,
      texto: imagemUrl
        ? `${texto}${texto ? '\n' : ''}[Imagem enviada]`
        : texto,
      ...(typeof horario === 'number' ? { horario } : {}),
    })).filter(({ texto }) => texto.trim().length > 0);
    try {
      if (mensagens.length) {
        localStorage.setItem(this.chaveHistoricoChat, JSON.stringify(mensagens));
      } else {
        localStorage.removeItem(this.chaveHistoricoChat);
      }
    } catch {
      // A indisponibilidade ou quota local não deve impedir o uso do chat.
    }
  }

  private limparFotoChatPendente(limparUrl = true): void {
    const url = this.fotoChatUrl();
    if (limparUrl && url) URL.revokeObjectURL(url);
    this.fotoChat.set(null);
    this.fotoChatUrl.set(null);
  }

  private selecionarFotoChatArquivo(arquivo: File): void {
    this.limparFotoChatPendente();
    const url = URL.createObjectURL(arquivo);
    this.urlsChat.add(url);
    this.fotoChat.set(arquivo);
    this.fotoChatUrl.set(url);
    this.erro.set('');
  }

  private limparPrevia(): void {
    const url = this.previaUrl();
    if (url) URL.revokeObjectURL(url);
    this.previaUrl.set(null);
    this.arquivoSelecionado.set(null);
  }
}
