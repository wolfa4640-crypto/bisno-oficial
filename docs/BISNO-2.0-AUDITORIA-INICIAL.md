# BISNO 2.0 — Auditoria inicial e plano de execução

Data: 2026-12-01
Repositório: https://github.com/wolfa4640-crypto/bisno-oficial
Ramo de trabalho: `bisno-2.0/reforma-inicial`

## Estado confirmado no código

- Aplicação Node.js com Express 5, CommonJS e servidor em `server.js`.
- Persistência PostgreSQL via `pg`; a aplicação exige `DATABASE_URL` e contém inicialização de esquema em `data/database.js`.
- Sessões persistidas em PostgreSQL com `connect-pg-simple`; cookie da sessão `bisno.sid`.
- Rotas separadas para autenticação, anúncios, área social, lojas, pedidos de compradores e administração.
- Armazenamento de imagens através de API compatível com S3, configurado por variáveis `AWS_*`.
- Interface servida a partir de `public/`, com PWA, manifest, service worker e scripts próprios.
- Já existem folhas de estilo sobrepostas (`style.css`, `bisno-pro.css`, `bisno-design-refresh.css`, `bisno-visual-system.css`, `bisno-layout-stability.css`) e estilos inline em `index.html`. A próxima fase deve consolidar gradualmente esta cascata, sem remover estilos antes de comparar o resultado.
- Existem testes Node.js e workflow GitHub Actions com PostgreSQL de serviço e `npm ci && npm test`.

## Discrepâncias e riscos identificados

1. O ficheiro `LEIA-ME.txt` descrevia SQLite e armazenamento local, mas o código atual usa PostgreSQL e exige `DATABASE_URL`. A documentação foi atualizada nesta branch para evitar instruções operacionais incorretas.
2. A página pública do Render foi inspecionada em 01-12-2026 e apresentou o ecrã de arranque/wake-up do Render, sem chegar a mostrar a aplicação durante a inspeção. Não foi possível confirmar visualmente o site em produção nesta sessão.
3. O painel Cloudflare consultado contém apenas o projeto `alpha-cycle-site`; não existe ainda um projeto Bisno.
4. O backend Express não deve ser tratado como um site estático Pages. Para Cloudflare Pages, a estratégia proposta é manter inicialmente o backend atual e criar uma camada Pages Function/Worker de proxy para encaminhar as rotas dinâmicas para a origem Express. A base Neon e o armazenamento de imagens permanecem inalterados nesta primeira etapa.
5. Antes de configurar o proxy, é obrigatório confirmar a origem backend ativa, cookies/sessões, cabeçalhos de proxy, caminhos `/api/*`, `/admin` e `/uploads/*`, bem como os redirecionamentos e a entrega de ficheiros estáticos.

## Trabalho inicial nesta branch

- Criada a camada `public/bisno-2.0-polish.css`, carregada depois das folhas atuais. Esta camada refina tipografia, consistência de superfícies, foco, interações, overflow e acessibilidade sem alterar rotas ou lógica de negócio.
- A camada é intencionalmente conservadora: não muda a estrutura do DOM, não altera nomes de campos, IDs, endpoints ou regras de autenticação.

## Arquitetura de publicação proposta

**Etapa A — staging Cloudflare**
- Criar um projeto Cloudflare Pages separado para Bisno, ligado ao repositório correto.
- Usar `public/` como diretório de saída, sem executar um build fictício.
- Criar uma Pages Function/Worker que encaminhe para a origem Express as rotas de API, administração e uploads.
- Guardar a origem backend como variável de ambiente/secreto no projeto; nunca colocar credenciais no repositório.
- Preservar Neon PostgreSQL e o bucket S3 atual; não migrar nem copiar dados nesta etapa.

**Etapa B — validação**
- Testar registo/login/logout, renovação de sessão, cookies, recuperação de palavra-passe, anúncios, uploads, mensagens, notificações, lojas, administração e rotas diretas.
- Verificar comportamento com e sem sessão, no telemóvel e computador.
- Confirmar persistência dos dados e imagens.
- Só depois de passar a validação, considerar domínio final e promoção para produção.

## Limites desta etapa

- Não foi feito merge para `main`.
- Não foi feito deploy nem alteração no serviço de produção.
- Não foram alteradas tabelas, dados, credenciais ou variáveis de ambiente.
- A camada CSS e a documentação precisam de CI e validação visual no preview antes de serem consideradas aprovadas.
- Não se deve mudar DNS, desligar Render ou alterar a origem de produção até a camada de proxy e o plano de rollback estarem testados.


## Proxy Cloudflare Pages — correção de segurança e arquitetura

A inspeção do código de `server.js` confirmou que a rota `/` aplica `exigirPaginaAutenticada` e só serve `acesso.html` sem sessão. A rota `/admin` também valida sessão e compara o email com `ADMIN_EMAIL`.

Por isso, um Worker que encaminhe apenas `/api/*`, `/admin` e `/uploads/*` para o Express, servindo `index.html` diretamente por Pages Assets, contorna a proteção da rota inicial. Essa abordagem foi substituída.

O ficheiro `public/_worker.js` agora encaminha **todas as rotas** para o Express:
- preserva o gate de autenticação na página inicial;
- mantém as verificações de sessão e autorização administrativa;
- encaminha APIs, ficheiros estáticos, uploads e páginas de recuperação;
- mantém cookies de sessão no domínio público, reescrevendo redirects da origem;
- usa exclusivamente a variável runtime `BISNO_API_ORIGIN`, sem URL de origem hardcoded.

**Configuração obrigatória no Pages:** `BISNO_API_ORIGIN=https://bisno-oficial.onrender.com` em runtime variables, para Preview e Production. Sem esta variável o Worker devolve 503 de forma explícita.

**Não promover para produção sem validar** o backend Express ativo, cookies `bisno.sid`, login/logout, sessão persistente, uploads autenticados e a proteção da rota `/admin`.


## Cloudflare Pages staging — estado de configuração

- Projeto Pages correto: `bisno-marketplace`.
- URL prevista: `https://bisno-marketplace.pages.dev`.
- Repositório ligado: `wolfa4640-crypto/bisno-oficial`.
- Branch de produção: `bisno-2.0/reforma-inicial`.
- Framework preset: None.
- Build command: vazio.
- Output directory: `public`.
- Runtime variable `BISNO_API_ORIGIN`: configurada em Production e Preview com a origem do Express existente.
- A inspeção do painel encontrou zero deployments listados, apesar da ligação GitHub. Esta atualização documental gera um novo commit na branch para solicitar o primeiro deployment automático.
- Validar o URL Pages depois do deployment e testar o proxy de ponta a ponta antes de anunciar o endereço.
