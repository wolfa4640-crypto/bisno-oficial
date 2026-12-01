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


## Proxy Cloudflare Pages — implementação inicial

Foi adicionado `public/_worker.js` para o modo avançado do Cloudflare Pages:
- Os pedidos estáticos seguem para `env.ASSETS.fetch(request)`.
- Apenas `/api/*`, `/admin` e `/uploads/*` são encaminhados para `BISNO_API_ORIGIN`.
- A origem é validada como HTTPS e não pode apontar para o próprio domínio.
- São encaminhados cookies e cabeçalhos de sessão, acrescentando `X-Forwarded-Host`, `X-Forwarded-Proto` e o IP do cliente.
- Redirecionamentos absolutos da origem são reescritos para o domínio público.
- Não existe origem backend fixa no código: a variável deve ser configurada no ambiente Cloudflare Pages.

**Antes de criar o projeto Pages:** confirmar a URL de origem Express ativa e configurar `BISNO_API_ORIGIN` no ambiente de preview. Testar cookies `bisno.sid`, login/logout, uploads autenticados e respostas de erro. O Worker não deve ser promovido para produção sem esses testes.
