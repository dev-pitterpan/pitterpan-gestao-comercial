# Sincronização da Shopify no servidor próprio

O Workflow SDK usa um executor gerenciado na Vercel. Em um servidor Next.js
próprio, a sincronização precisa do Postgres World e de seu worker em execução.
Sem eles, a exportação da Shopify pode ser recebida, mas as etapas seguintes
podem não avançar.

## Instalação no srv-a01

Na pasta `C:\projetos-pitterpan\gestao-produtos`:

1. Instale as dependências da versão publicada com `npm ci`.
2. Confirme que o PostgreSQL de `DATABASE_URL` está acessível. O World usa a
   mesma conexão quando `WORKFLOW_POSTGRES_URL` não está definida.
3. Acrescente `WORKFLOW_TARGET_WORLD=@workflow/world-postgres` ao `.env` do
   servidor. Não copie esse valor para as variáveis da Vercel.
4. Execute `npm run workflow:setup` para criar as tabelas da fila. É seguro
   repetir esse comando após uma atualização.
5. Execute `npm run build` e reinicie a tarefa agendada que inicia o Next.js.
6. Confira no log de inicialização se o servidor iniciou sem erro. Na página
   `/gestor/sincronizacoes/`, a execução antiga sem progresso será marcada
   como falha. Inicie uma nova sincronização e confira se o contador de
   variantes cresce após o download dos registros.

Não é necessário trocar o token da Shopify: o diagnóstico em 17/12/2026
mostrou que a exportação retornou 88.853 registros; o bloqueio ocorreu depois
do download. A publicação anterior do catálogo permanece acessível até a
conclusão de uma nova importação.

O worker do Postgres World é iniciado em `instrumentation.ts` somente na
instalação própria com `WORKFLOW_TARGET_WORLD` configurada. O botão de nova
sincronização recusa uma instalação própria em produção sem essa configuração.
