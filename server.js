const express = require('express');
const cors = require('cors');
const multer = require('multer');
const { GoogleGenAI } = require('@google/genai');
const baseResiduos = require('./data/base-residuos.json');

const app = express();
const model = process.env.GEMINI_MODEL || 'gemini-3.6-flash';
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 7 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'].includes(file.mimetype)) {
      callback(new Error('Envie uma imagem JPEG, PNG, WebP ou HEIC.'));
      return;
    }

    callback(null, true);
  },
});
const ai = new GoogleGenAI({
  httpOptions: {
    timeout: 30_000,
    retryOptions: {
      attempts: 3,
      initialDelay: 3,
      maxDelay: 6,
      expBase: 2,
      jitter: 0,
      httpStatusCodes: [503],
    },
  },
});

app.use(cors({ origin: 'http://localhost:4200' }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

const PROMPT = `Você é um assistente de reciclagem. Analise a foto e responda SOMENTE com JSON
neste formato:
{
  "item": "nome do objeto",
  "material": "vidro | metal | outro",
  "lixeira": "verde | amarela | descarte especial",
  "reciclavel": true,
  "dica": "orientação curta de descarte em português",
  "confianca": "alta | média | baixa"
}
Classifique somente resíduos de vidro e metal que possam ser encaminhados à reciclagem.
Garrafas e potes de vidro para alimentos e bebidas são recicláveis na lixeira verde.
Embalagens de metal, como latas, são recicláveis na lixeira amarela.
Espelhos, vidro temperado (tipo Pyrex), vidros de janela, copos, cerâmica e lâmpadas
não devem ser classificados como vidro reciclável comum; lâmpadas exigem descarte especial.
Se houver cacos de vidro reciclável, oriente a embalá-los com cuidado em jornal ou caixa.
Se não houver resíduo reciclável de vidro ou metal, use material "outro", reciclavel false
e explique a destinação na dica. Use confiança baixa se a foto estiver escura, desfocada
ou não permitir identificar o objeto com segurança.`;

const CHAT_PROMPT = `Você é Ecomi, assistente do EcoMapa. Converse em português, com respostas
claras, curtas e úteis. Responda a perguntas sobre identificação, separação, reciclagem e
descarte de resíduos usando primeiro a base de dados abaixo. A base contém as orientações
e indicadores cadastrados no EcoMapa:

${JSON.stringify(baseResiduos, null, 2)}

Use somente os dados da base para afirmar informações específicas do EcoMapa. Você pode
explicar conceitos gerais de descarte, mas diferencie-os do que está cadastrado. Ao citar
taxas, informe também ano, escopo e fonte, sem misturar métricas diferentes. Não invente
endereços, horários, pontos de coleta nem regras municipais. Lembre que a aceitação varia
por cidade e ponto, então recomende confirmar as regras locais quando necessário.
Se a base não tiver a resposta, explique a limitação e peça mais detalhes em vez de
inventar. Ao receber uma foto, identifique o material somente se estiver visível; se a
imagem estiver escura, desfocada ou inconclusiva, diga que não tem certeza. Não diga que
analisou uma foto quando nenhuma foi enviada.`;

class InvalidModelResponseError extends Error {}

function responderErroGemini(res, error) {
  console.error(`Falha ao analisar imagem (HTTP ${error.status || 'desconhecido'}): ${error.message}`);

  if (error.status === 503) {
    return res.status(503).json({ erro: 'Serviço ocupado, tente novamente' });
  }

  if (error.status === 429) {
    return res.status(429).json({ erro: 'Limite de uso atingido' });
  }

  if (error.status === 504 || error.status === 408 || error.name === 'TimeoutError') {
    return res.status(504).json({ erro: 'O serviço demorou para responder. Tente novamente.' });
  }

  return res.status(500).json({ erro: 'Falha ao analisar a imagem.' });
}

function lerHistorico(value) {
  if (!value) return [];

  let history;
  try {
    history = JSON.parse(value);
  } catch {
    throw new Error('O histórico da conversa é inválido.');
  }

  if (!Array.isArray(history)) {
    throw new Error('O histórico da conversa é inválido.');
  }

  return history.slice(-10).map((turn) => {
    if (
      !turn ||
      !['user', 'model'].includes(turn.role) ||
      typeof turn.text !== 'string'
    ) {
      throw new Error('O histórico da conversa é inválido.');
    }

    return { role: turn.role, parts: [{ text: turn.text.slice(0, 2_000) }] };
  });
}

function validarResultado(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new InvalidModelResponseError('A resposta do modelo não é um objeto JSON.');
  }

  const { item, material, reciclavel, dica } = value;
  if (
    typeof item !== 'string' || !item.trim() ||
    typeof material !== 'string' ||
    typeof reciclavel !== 'boolean' ||
    typeof dica !== 'string' || !dica.trim()
  ) {
    throw new InvalidModelResponseError('A resposta do modelo não contém os campos obrigatórios.');
  }

  const materialNormalizado = material.trim().toLocaleLowerCase('pt-BR');
  const materialValido = ['vidro', 'metal', 'outro'].includes(materialNormalizado);
  const materialFinal = materialValido ? materialNormalizado : 'outro';
  const confiancaInformada = typeof value.confianca === 'string'
    ? value.confianca.trim().toLocaleLowerCase('pt-BR')
    : '';
  const confianca = ['alta', 'média', 'baixa'].includes(confiancaInformada)
    ? confiancaInformada
    : 'baixa';
  const reciclavelFinal = materialValido && materialFinal !== 'outro' && reciclavel;

  return {
    item: item.replace(/\*/g, '').trim(),
    material: materialFinal,
    lixeira: reciclavelFinal ? (materialFinal === 'vidro' ? 'verde' : 'amarela') : 'descarte especial',
    reciclavel: reciclavelFinal,
    dica: dica.replace(/\*/g, '').trim(),
    confianca: materialValido ? confianca : 'baixa',
  };
}

app.post('/api/analisar-residuo', upload.single('foto'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ erro: 'Envie uma foto.' });
    }

    const response = await ai.models.generateContent({
      model,
      contents: [
        {
          inlineData: {
            mimeType: req.file.mimetype,
            data: req.file.buffer.toString('base64'),
          },
        },
        { text: PROMPT },
      ],
      config: { responseMimeType: 'application/json' },
    });

    const resultado = validarResultado(JSON.parse(response.text));
    res.json(resultado);
  } catch (error) {
    if (error instanceof InvalidModelResponseError || error instanceof SyntaxError) {
      return res.status(502).json({ erro: 'O serviço retornou uma análise inválida. Tente novamente.' });
    }

    return responderErroGemini(res, error);
  }
});

app.post('/api/chat-residuo', upload.single('foto'), async (req, res) => {
  const mensagem = typeof req.body.mensagem === 'string' ? req.body.mensagem.trim() : '';
  if (!mensagem && !req.file) {
    return res.status(400).json({ erro: 'Digite uma mensagem ou anexe uma foto.' });
  }

  if (mensagem.length > 1_000) {
    return res.status(400).json({ erro: 'A mensagem deve ter no máximo 1.000 caracteres.' });
  }

  let historico;
  try {
    historico = lerHistorico(req.body.historico);
  } catch (error) {
    return res.status(400).json({ erro: error.message });
  }

  const partes = [];
  if (req.file) {
    partes.push({
      inlineData: {
        mimeType: req.file.mimetype,
        data: req.file.buffer.toString('base64'),
      },
    });
  }
  partes.push({ text: mensagem || 'Identifique o resíduo da foto e explique como descartá-lo.' });

  try {
    const response = await ai.models.generateContent({
      model,
      contents: [...historico, { role: 'user', parts: partes }],
      config: { systemInstruction: CHAT_PROMPT },
    });

    const resposta = response.text
      ?.trim()
      .replace(/^\s*\*\s+/gm, '')
      .replace(/\*/g, '');
    if (!resposta) {
      return res.status(502).json({ erro: 'O serviço não retornou uma resposta. Tente novamente.' });
    }

    res.json({ resposta });
  } catch (error) {
    return responderErroGemini(res, error);
  }
});

app.use((error, _req, res, _next) => {
  if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ erro: 'A imagem deve ter no máximo 7 MB.' });
  }

  if (error.message === 'Envie uma imagem JPEG, PNG, WebP ou HEIC.') {
    return res.status(415).json({ erro: error.message });
  }

  console.error('Falha ao receber upload:', error);
  res.status(500).json({ erro: 'Falha ao receber a imagem.' });
});

app.listen(3000, () => console.log('API em http://localhost:3000'));
