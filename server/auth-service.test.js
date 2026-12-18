const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { AuthService } = require('./auth-service');

let directory;
let store;

 test.beforeEach(async () => {
  directory = await fs.mkdtemp(path.join(os.tmpdir(), 'ecomapa-auth-'));
  store = new AuthService(path.join(directory, 'usuarios.json'), 60_000);
});

test.afterEach(async () => {
  await fs.rm(directory, { recursive: true, force: true });
});

test('salva hash em vez da senha e autentica apenas as credenciais corretas', async () => {
  const usuario = await store.register({ nome: 'Pessoa Teste', email: 'Pessoa@Exemplo.com', senha: 'Senha-forte-123' });
  const arquivo = await fs.readFile(path.join(directory, 'usuarios.json'), 'utf8');
  assert.equal(usuario.email, 'pessoa@exemplo.com');
  assert.equal(arquivo.includes('Senha-forte-123'), false);
  assert.match(JSON.parse(arquivo)[0].passwordHash, /^[a-f\d]{32}:[a-f\d]{128}$/i);
  await assert.rejects(() => store.login({ email: usuario.email, senha: 'senha-errada-123' }), /incorretos/);

  const sessao = await store.login({ email: usuario.email, senha: 'Senha-forte-123' });
  assert.equal((await store.getSessionUser(sessao.token)).id, usuario.id);
  assert.equal(Object.hasOwn(sessao.usuario, 'passwordHash'), false);
});

test('rejeita e-mail duplicado e mantém contas isoladas em sessões separadas', async () => {
  const primeira = await store.register({ nome: 'Pessoa A', email: 'a@example.com', senha: 'Senha-valida-123' });
  const segunda = await store.register({ nome: 'Pessoa B', email: 'b@example.com', senha: 'Senha-valida-456' });
  await assert.rejects(() => store.register({ nome: 'Outra A', email: 'A@example.com', senha: 'Senha-outra-123' }), /Já existe/);
  const sessaoA = await store.login({ email: primeira.email, senha: 'Senha-valida-123' });
  const sessaoB = await store.login({ email: segunda.email, senha: 'Senha-valida-456' });
  assert.equal((await store.getSessionUser(sessaoA.token)).id, primeira.id);
  assert.equal((await store.getSessionUser(sessaoB.token)).id, segunda.id);
});

test('só altera senha com senha atual correta e encerra as sessões anteriores', async () => {
  const usuario = await store.register({ nome: 'Pessoa Teste', email: 'pessoa@example.com', senha: 'Senha-atual-123' });
  const sessao = await store.login({ email: usuario.email, senha: 'Senha-atual-123' });
  await assert.rejects(() => store.changePassword(usuario.id, 'errada-12345', 'Senha-nova-123'), /incorreta/);
  await store.changePassword(usuario.id, 'Senha-atual-123', 'Senha-nova-123');
  store.revokeUserSessions(usuario.id);
  assert.equal(await store.getSessionUser(sessao.token), null);
  await assert.rejects(() => store.login({ email: usuario.email, senha: 'Senha-atual-123' }), /incorretos/);
  assert.equal((await store.login({ email: usuario.email, senha: 'Senha-nova-123' })).usuario.id, usuario.id);
});
