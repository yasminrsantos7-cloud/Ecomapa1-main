# EcoMapa

Aplicação Angular 20 para informações e progresso de descarte sustentável. Instale as dependências e inicie o frontend:

```bash
npm install
npm start
```

Acesse `http://localhost:4200`.

## Perfil e autenticação

Cadastro e login usam a API Express mínima deste repositório, em `server/auth-server.js`. Ela contém somente endpoints de autenticação (`/api/auth/register`, `/login`, `/me`, `/password` e `/logout`) e verificação de saúde (`/api/health`); não inclui a antiga API de chat/Gemini, análise de imagens nem dados removidos do projeto. Para iniciar a API em outro terminal:

```bash
npm run start:api
```

O Perfil fica em `/perfil`, protegida por verificação de sessão no servidor. O cadastro não salva senha no navegador. O servidor deriva hashes com `scrypt` e salt aleatório, compara hashes com comparação timing-safe e entrega sessão aleatória em cookie `HttpOnly`, `SameSite=Strict`; em `NODE_ENV=production`, o cookie também usa `Secure`. A senha atual é validada no servidor antes da troca, e a mudança revoga as demais sessões daquela conta.

Por padrão, contas são gravadas em `data/usuarios.json`; o arquivo é ignorado pelo Git e criado com permissões restritas no servidor. Para apontar outro armazenamento persistente, defina `ECOMAPA_USERS_FILE`. Configure `FRONTEND_ORIGIN` com a origem exata do frontend se não usar `http://localhost:4200`. Em produção, o frontend chama `/api/*` na própria origem e o `vercel.json` do site encaminha essas requisições para `https://ecomapa-api-ahfg.onrender.com/api/*`, onde a API está hospedada no Render. Esse proxy mantém o cookie de sessão first-party no domínio do site. O entrypoint `index.js` monta as rotas de autenticação Express; o serviço no Render precisa publicar essas rotas (`/api/auth/login`, `/register`, `/me`, `/profile`, `/password` e `/logout`) além de `/api/health`.

Em produção, use HTTPS, defina `NODE_ENV=production`, configure a origem permitida e mantenha os dados em armazenamento persistente, com backups e acesso restrito ao processo. O armazenamento JSON e as sessões em memória servem para desenvolvimento ou uma única instância: sistemas serverless como Vercel podem reiniciar ou substituir instâncias, e o sistema de arquivos da implantação não é armazenamento persistente. Para produção, substitua o arquivo por banco de dados e sessões compartilhadas (por exemplo, Redis), e acrescente limitação de tentativas, monitoramento e recuperação de conta. Não armazene contas de produção em arquivo local da função.

As credenciais criadas pelo protótipo antigo não são importadas, pois ele guardava senhas em texto claro no navegador. A chave antiga `usuario_cadastrado` é removida pelo cliente, sem reutilizar a senha; usuários antigos precisam criar nova conta. Os pontos, descartes e conquistas continuam em armazenamento local do navegador, separados por e-mail da sessão ativa. Esses dados não são sincronizados ao servidor, podem ser alterados no navegador e não são registros verificados. O login e a senha são autenticados pelo backend; isso não torna o progresso local confiável.

## Validação

```bash
npm run build
npm test -- --watch=false --browsers=ChromeHeadless
npm run test:auth
```
