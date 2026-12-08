# Implementação da auditoria — 08/12/2026

Base desta continuação: `a62d421cc3a3f5d4df9549cae680318f80551afc`. O PR #48 já havia publicado a primeira etapa. Este registro acompanha o relatório de 07/12; não substitui suas evidências nem transforma pendências externas em funcionalidades prontas.

## Entregas desta alteração

- Movimentações financeiras por data de processamento, registros por transação, moeda, gateway e pedido; cobertura, conferência de divergências e exportação identificada da página.
- Backfill local limitado e retomável das transações, sem escrita financeira na Shopify. Nova tentativa operada pela equipe, com autorização no servidor, verificação de origem e evento administrativo.
- Diagnóstico cadastral do snapshot inteiro, busca e paginação, com link para revisar a origem. Sem alteração automática de produtos.
- Agenda com paginação de fornecedores/notas no servidor e busca remota do seletor; registros relacionados continuam identificados fora da página corrente.
- Checkouts: contagem exata, fronteira por página, leitura pela ponta mais próxima e prazo total; frete com paginação e links de mesma origem.
- Mutações sem repetição automática após resultado ambíguo e checkpoint anterior à exportação.
- Migrações transacionais, versionadas e anteriores ao build de produção; rotas com verificações de prontidão.
- Correção do Referer no mapa, CSP em observação, ETag, ferramenta de retenção em simulação e auditoria periódica de dependências.
- Tokens compartilhados da paleta de referência e tabelas novas em fichas no celular, preservando a estrutura da navegação.
- Testes reais de navegador em desktop/celular com dados sintéticos em PGlite, isolados das credenciais da loja.

## Situação por achado

| Achado | Situação |
|---|---|
| C01 — Consumidor dos webhooks | Disparo durável já publicado no PR #48; preservar e medir atraso real em produção. |
| C02 — Histórico | Corte incremental por criação já removido no PR #48; esta etapa verifica escopo para a nova carga histórica ampla. Uma instalação já sincronizada não é reinicializada automaticamente. Reimportação antiga deve ter plano e validação de cobertura. |
| C03 — Financeiro | Implementada visão por transação e conferência contra acumulados. Custos, taxas completas, repasses e conciliação bancária dependem das fontes correspondentes. |
| C04 — Exceções | Diagnóstico/reprocessamento do PR #48 preservados; painel de saúde ampliado. Alertas externos com destinatário e canal ainda precisam de configuração. |
| C05 — Login | Conta + IP publicados no PR #48. MFA/SSO e gestão de dispositivos ainda exigem implementação e inscrição das contas; não foram habilitados silenciosamente. |
| C06 — Permissões | Mantida a matriz vigente que equipara Gerente de Compras e Gestor nas rotinas operacionais, conforme a regra já adotada. Permissões individuais e segregação financeira continuam pendentes. |
| C07 — Frete de checkouts | Paginação com origem validada, deadline e orçamento de páginas. IDs não resolvidos permanecem indisponíveis, não viram frete gratuito. |
| C08 — Índice de checkouts | Primeira página não enumera todo o resultado; contagem exata, leitura pela ponta próxima e fronteira em cache. Páginas muito distantes continuam sujeitas ao orçamento e pedem redução de período se necessário. |
| C09 — Repetição de mutações | Sem repetição genérica de escrita após resposta incerta; checkpoint impede reenvio da solicitação pela mesma execução. Resultado incerto permanece para conferência. |
| C10 — Referer do mapa | Política específica corrigida, mantendo same-origin nas APIs. Verificar provedor e headers no deploy. |
| C11 — Municípios internacionais | Precisão municipal brasileira preservada; países internacionais continuam contabilizados, sem inventar coordenadas. Base internacional/geocodificação municipal adicional não contratada/configurada. |
| C12 — Limites da agenda | Busca/paginação no servidor para fornecedores e notas; compromissos/datas consultados por período, sem corte silencioso. |
| C13 — DDL em requisições | Rotas de agenda, imagens e jobs não preparam tabelas. Migrações versionadas no build de produção. Função de preparação da agenda permanece disponível para testes/setup. |
| C14 — Retenção | Ferramenta com simulação padrão; preserva metadados e versões protegidas. Nenhuma limpeza de produção foi executada. |
| C15 — Imagens no banco | Acrescentado ETag; volume e escolha de armazenamento externo ainda precisam de medição e serviço configurado. Conversão continua fiel ao formato estabelecido, sem afirmar economia de bytes em toda imagem. |
| C16 — Categoria atual em históricos | Fonte da classificação explicitada no filtro. Categoria no instante da venda não foi inventada a partir de cadastro posterior. |
| C17 — API | Leitura principal migrou para featuredMedia e ProductVariant.media, com resolução da foto específica da variante nas exportações; campo barcode não utilizado removido da exportação. Múltiplos códigos de barras para o ERP exigem evolução própria de dados e contrato. |
| C18 — CSS | Novas áreas com estilos locais e tokens; paleta compartilhada corrigida. Remoção integral de estilos antigos deve ser gradual, acompanhada de comparação visual. |
| C19 — CSP | Diretivas adicionais em Report-Only. Ativação bloqueante e coleta centralizada dependem de observar todos os fornecedores efetivamente usados. |
| C20 — Dependências | Monitoramento semanal incluído. Alertas moderados transitivos do Workflow permanecem; não se aplicou o downgrade incompatível sugerido pelo npm audit. |
| C21 — Testes operacionais | Navegador desktop/celular com dados sintéticos; autenticação, filtros/foco, movimentações, paginação e responsividade. Fluxos reais de gateway, matriz futura de permissões e WebGL com GPU continuam exigindo homologação específica. |
| C22 — Cadastro | Conferência completa do snapshot disponível e identificação de cobertura. Não é uma varredura de todos os produtos que estejam fora desse snapshot. Correções em lote da Shopify precisam de prévia concreta e revisão dos registros. |
| C23 — WinThor | A rotina 4002 passou a oferecer conector Oracle de leitura para Windows, chave por computador e recebimento de cargas completas. Instalação, credenciais e homologação com o Oracle real ainda pendem do operador. Vendas de loja e transferências continuam planejadas. Não se deduz saldo por filial do agregado Shopify. |

## Preparação e ativação

Produção usa `node scripts/vercel-build.mjs`: aplica `db:migrate` e `sales:migrate` antes de `npm run build`. Configurações existentes de banco e Shopify são suficientes para a nova leitura quando os escopos necessários estiverem concedidos. A migração é aditiva nos dados de vendas; não altera pedidos, produtos, preços ou estoque na Shopify.

As transações existentes começam como pendentes. A sincronização as confere em lotes de três e limita leituras com falha a três tentativas; atualizações de pedidos também atualizam as transações. A equipe pode usar **Conferir transações pendentes** para retomar. A indicação de cobertura deve permanecer visível enquanto houver pendências. Transações sem data não recebem uma data estimada. Uma lista retornando exatamente 250 transações é tratada como possivelmente truncada e não substitui os registros anteriores.

A conferência de divergência compara todos os eventos de recebimento/reembolso importados de um pedido com os acumulados do mesmo pedido, com tolerância de 0,01 da moeda. Não faz compensação entre moedas, não cria ajustes financeiros e não confirma repasse no banco. Diferenças exigem interpretação da origem.

Na qualidade cadastral, a nova importação acrescenta `descriptionHtml` ao material bruto, sem renderizá-lo na interface e sem enviar conteúdo de produtos para serviços externos de análise. Versões antigas sinalizam que esse critério ainda não foi verificado. Fotos ausentes e SKUs repetidos pedem conferência; não atribuir fotos por semelhança de título nem excluir variantes automaticamente.

## Manutenção e recuperação

1. Confirmar política e restauração do Neon em um destino de teste antes de qualquer limpeza. Este repositório não comprova os recursos contratados de backup/PITR.
2. Executar `npm run db:retention` para ver até dez versões elegíveis. O padrão conserva pelo menos 90 dias e três versões anteriores, além da ativa e de referências de jobs em andamento.
3. Revisar se os payloads são dispensáveis. O histórico de importações e seus relatórios permanece, mas uma versão cujo payload foi limpo não pode mais restaurar seus produtos sem nova importação.
4. Somente na manutenção explicitamente escolhida, executar `npm run db:retention -- --apply`. O seletor é reavaliado sob o lock da publicação. Não há cron de exclusão.
5. Para restauração de backup, usar um banco de homologação separado, validar contagens, vínculos e jornadas e registrar tempo de restauração e perda máxima. Não restaurar sobre o banco ativo para fazer um teste.

Rollback de código deve preservar as colunas/tabelas aditivas. Não executar DROP das novas estruturas para voltar a uma versão anterior. Mudanças futuras no SQL precisam de novos identificadores e migrações reproduzíveis, mantendo a sequência já aplicada.

## Pendências que dependem da operação

- Conexão e correspondência de códigos/filiais do WinThor, custos e movimentos físicos.
- Gateway/banco: taxas, contestações, repasses e conciliação com extratos autorizados.
- Política de segregação por função, MFA/SSO e inscrição dos usuários.
- Provedor/limites de armazenamento de imagens e cartografia, base internacional e SLA desejado.
- Verificação dos backups contratados, exercício de restauração, retenção de dados pessoais e canais/destinatários de alertas.
- Tema/repositório público separado, pagamentos/fretes nativos, fiscal, SEO, pixels e consentimento: validação com as configurações reais, sem sobrescrever trabalho paralelo da loja.

Os controles já prontos permitem acompanhar essas pendências. Nenhum item desta lista deve aparecer como concluído apenas porque o código passou no build.


## Validação da entrega

- 166 testes automatizados aprovados, incluindo datas financeiras, moedas, estornos, histórico antigo, escopos, paginação, qualidade e migrações.
- 10 cenários de navegador aprovados: cinco jornadas em desktop e celular, com dados sintéticos e sem acesso ao banco/loja reais.
- TypeScript, formatação, build e smoke HTTP aprovados. Consultas novas validadas nos contratos Shopify utilizados.
- Auditoria de dependências sem alertas altos/críticos; os 20 moderados transitivos já registrados continuam sob acompanhamento.
- A migração de produção e o deploy são acompanhados no PR; testes locais não substituem a conciliação dos dados reais ou a inscrição de MFA.
