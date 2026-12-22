require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('node:path');
const { AuthService } = require('./auth-service');

const app = express();
const accountService = new AuthService(
  process.env.ECOMAPA_USERS_FILE || path.join(__dirname, '..', 'data', 'usuarios.json'),
);
const AUTH_COOKIE = 'ecomapa_session';
const allowedOrigins = new Set([
  'http://localhost:4200',
  'https://ecomapaia.vercel.app',
  ...(process.env.FRONTEND_ORIGIN ? [process.env.FRONTEND_ORIGIN] : []),
]);

app.use(cors({
  origin(origin, callback) {
    callback(null, !origin || allowedOrigins.has(origin));
  },
  credentials: true,
}));
app.use(express.json({ limit: '16kb' }));

function readCookie(request, name) {
  const cookies = request.headers.cookie?.split(';') ?? [];
  const entry = cookies.map((cookie) => cookie.trim()).find((cookie) => cookie.startsWith(`${name}=`));
  return entry ? decodeURIComponent(entry.slice(name.length + 1)) : '';
}

function setSessionCookie(response, token) {
  const attributes = [
    `${AUTH_COOKIE}=${encodeURIComponent(token)}`,
    'HttpOnly',
    'Path=/api/auth',
    'SameSite=Strict',
    'Max-Age=43200',
  ];
  if (process.env.NODE_ENV === 'production') attributes.push('Secure');
  response.setHeader('Set-Cookie', attributes.join('; '));
}

function clearSessionCookie(response) {
  const attributes = [`${AUTH_COOKIE}=`, 'HttpOnly', 'Path=/api/auth', 'SameSite=Strict', 'Max-Age=0'];
  if (process.env.NODE_ENV === 'production') attributes.push('Secure');
  response.setHeader('Set-Cookie', attributes.join('; '));
}

function validateOrigin(request, response, next) {
  const origin = request.get('Origin');
  if (origin && !allowedOrigins.has(origin)) {
    return response.status(403).json({ erro: 'Origem da solicitação não permitida.' });
  }
  return next();
}

async function requireSession(request, response, next) {
  try {
    const token = readCookie(request, AUTH_COOKIE);
    const user = await accountService.getSessionUser(token);
    if (!user) {
      clearSessionCookie(response);
      return response.status(401).json({ erro: 'Sessão expirada. Entre novamente.' });
    }
    request.usuario = user;
    request.tokenSessao = token;
    return next();
  } catch (error) {
    return next(error);
  }
}

app.post('/api/auth/register', validateOrigin, async (request, response) => {
  try {
    const usuario = await accountService.register({
      nome: request.body?.nome,
      email: request.body?.email,
      senha: request.body?.senha,
    });
    return response.status(201).json({ usuario });
  } catch (error) {
    return response.status(error.status || 500).json({
      erro: error.status ? error.message : 'Não foi possível criar a conta.',
    });
  }
});

app.post('/api/auth/login', validateOrigin, async (request, response) => {
  try {
    const result = await accountService.login({
      email: request.body?.email,
      senha: request.body?.senha,
    });
    setSessionCookie(response, result.token);
    return response.json({ usuario: result.usuario });
  } catch (error) {
    return response.status(error.status || 500).json({
      erro: error.status ? error.message : 'Não foi possível entrar.',
    });
  }
});

app.get('/api/auth/me', requireSession, (request, response) => {
  response.json({ usuario: request.usuario });
});

app.patch('/api/auth/profile', validateOrigin, requireSession, async (request, response) => {
  try {
    const usuario = await accountService.updateName(request.usuario.id, request.body?.nome);
    return response.json({ usuario });
  } catch (error) {
    return response.status(error.status || 500).json({
      erro: error.status ? error.message : 'Não foi possível atualizar o perfil.',
    });
  }
});

app.patch('/api/auth/password', validateOrigin, requireSession, async (request, response) => {
  try {
    await accountService.changePassword(
      request.usuario.id,
      request.body?.senhaAtual,
      request.body?.novaSenha,
    );
    accountService.revokeUserSessions(request.usuario.id);
    const token = accountService.createSession(request.usuario.id);
    setSessionCookie(response, token);
    return response.json({ mensagem: 'Senha alterada com sucesso.' });
  } catch (error) {
    return response.status(error.status || 500).json({
      erro: error.status ? error.message : 'Não foi possível alterar a senha.',
    });
  }
});

app.post('/api/auth/logout', validateOrigin, (request, response) => {
  accountService.revokeSession(readCookie(request, AUTH_COOKIE));
  clearSessionCookie(response);
  return response.status(204).end();
});

app.get('/api/health', (_request, response) => response.json({ status: 'ok' }));

app.use((error, _request, response, _next) => {
  if (error instanceof SyntaxError && Object.prototype.hasOwnProperty.call(error, 'body')) {
    return response.status(400).json({ erro: 'O corpo JSON da solicitação é inválido.' });
  }
  console.error('Falha na API de autenticação:', error);
  return response.status(500).json({ erro: 'Falha na API de autenticação.' });
});

const port = Number(process.env.PORT) || 3000;
if (require.main === module) {
  app.listen(port, () => console.log(`API de autenticação em http://localhost:${port}`));
}

module.exports = { app, accountService };
