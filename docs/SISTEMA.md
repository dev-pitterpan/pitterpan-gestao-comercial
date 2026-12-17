# Gest�o Comercial Pitter Pan Festas

Mapa funcional e t�cnico do painel da Floresta, Am�rica e Iriri�.

## Separa��o visual e gr�ficos circulares - 09/12/2026

Os dez m�dulos mant�m os 33 c�digos e permiss�es. A barra lateral passa a ter quatro �reas com divis�rias - Painel, Opera��o comercial, Produtos e estoque, Gest�o e equipe - e cada m�dulo possui seu pr�prio bloco com borda, cabe�alho e rotinas internas. O tema permanece claro.

Distribui��es, categorias, estoque, produtos mais vendidos e situa��o de pagamento compartilham `DistributionChart`, com rosca e pizza interativas, legenda com valor/percentual, sele��o por ponteiro/teclado e acesso aos registros quando aplic�vel. Os menores grupos podem ser reunidos em "Outros grupos", mantendo a soma e a base originais; a tabela paginada conserva os valores individuais. Quando uma base expl�cita � maior que os grupos detalhados, a diferen�a aparece como "N�o detalhado", sem renormalizar os grupos conhecidos para 100%. Bases ausentes, incompat�veis, negativas ou zero n�o geram percentuais ou fatias fict�cias. M�dias, taxas e m�tricas n�o aditivas continuam em compara��o de valores.

A evolu��o temporal de financeiro, vendas e relat�rios compartilha o renderizador ECharts e abre em colunas com cantos arredondados. A linha e a compara��o anterior permanecem opcionais; a compara��o come�a desativada para reduzir sobreposi��o visual. Datas, moeda, escala com zero, lacunas, valores negativos, consulta por teclado e tabela s�o preservados. O funil de sess�es apresenta c�rculos de progresso independentes por etapa: as etapas sobrepostas n�o s�o somadas nem tratadas como fatias de uma pizza.

O acabamento fica em `erp-charts.css`, ap�s os estilos do ERP. As s�ries usam a mesma paleta nos gr�ficos novos; os antigos leques e arcos sobrepostos deixam de ser renderizados. A composi��o Bento e as dimens�es responsivas s�o preservadas. N�o h� mudan�a de depend�ncias, fonte de dados, banco, integra��es, conector ou escrita no WinThor/Oracle e Shopify.

## Organiza��o atual - m�dulos claros e gr�ficos Bento � 09/12/2026

A navega��o usa m�dulos funcionais em um menu lateral claro. Cada m�dulo abre suas rotinas, com agrupamentos internos quando necess�rios; somente um m�dulo fica aberto por vez. A navega��o e a busca identificam a rotina exata e mant�m seus c�digos vis�veis. Os 33 c�digos e endere�os existentes foram preservados, inclusive quando a rotina mudou de m�dulo. O prefixo hist�rico do c�digo n�o � recalculado a partir do m�dulo atual.

| M�dulo | Rotinas permanentes |
| --- | --- |
| In�cio | 1001 - Vis�o geral; 1002 - Minha conta |
| Vendas | 2001 - Vis�o geral de vendas; 2002 - Pedidos Shopify; 2003 - Atendimento de pedidos; 2008 - Vendas Loja (em breve) |
| Financeiro | 2004 - Recebimentos; 2005 - Estornos e reembolsos; 2009 - Movimenta��es |
| Clientes | 2006 - Ranking de clientes |
| Entregas | 2007 - Mapa de entregas |
| Produtos e cat�logo | 3001 - Todos os produtos; 3002 - Ofertas; 3003 - Produtos mais vendidos; 3004 - Cat�logos; 3006 - Altera��es na Shopify; 3007 - Qualidade cadastral |
| Estoque | 4001 - Estoque da Shopify; 4002 - Estoque por loja; 4003 - Transfer�ncias (em breve) |
| Agenda | 5001 - Agenda e fornecedores |
| An�lises e relat�rios | 6001 a 6007 - Vis�es, checkouts e relat�rios existentes |
| Administra��o | 7001 - Sincroniza��es; 7004 - Integra��o WinThor; 3005 - Imagens do cat�logo; 7002 - Equipe; 7003 - Configura��es |

Os m�dulos s�o filtrados pelas permiss�es existentes. Administra��o permanece exclusiva do administrador. Gestor e gerente de compras compartilham as consultas operacionais; atendimento continua sem acesso ao financeiro, �s opera��es WinThor e � manuten��o. O per�odo � preservado entre consultas compat�veis; cursores e crit�rios de outra rotina n�o s�o transportados como filtros v�lidos.

A �rea de gest�o usa `color-scheme: light`, menu branco, fundo gelo, textos em cinza e azul `#2563eb` nas a��es e s�ries principais. �cones dos m�dulos usam fundos claros e cores pr�prias; confirma��o, aten��o e bloqueio mant�m verde, �mbar e vermelho com r�tulos. O tema tamb�m cobre menu recolhido, navega��o m�vel e tooltips financeiros.

Os gr�ficos s�o organizados em composi��o Bento responsiva de 12 colunas. Evolu��o financeira ocupa mais espa�o que composi��o; o resumo de vendas combina o gr�fico principal com composi��o e indicadores compactos. Financeiro, cat�logo/estoque, an�lises e relat�rios recebem o mesmo acabamento de cart�es claros. No celular, os gr�ficos passam para a largura dispon�vel. A apresenta��o mant�m moedas, per�odo, escala, compara��o, navega��o por teclado e tabela de valores; n�o altera a cobertura nem converte informa��o ausente em zero.

Essa atualiza��o altera navega��o e apresenta��o. N�o muda consultas ou grava��es de neg�cio, depend�ncias, migra��es, Oracle/WinThor, Shopify ou o conector instalado. As se��es datadas abaixo registram a evolu��o anterior; esta se��o descreve a organiza��o visual vigente.

## Atualiza��o de 08/12/2026 - continuidade da auditoria

O financeiro passou a incluir a rotina **2009 - Movimenta��es**, dentro do m�dulo Financeiro. Ela l� transa��es Shopify por `processedAt`, separa SALE/CAPTURE de REFUND, ignora autoriza��es, falhas e testes, n�o soma eventos sem data e mant�m moedas separadas. O resumo comercial por data do pedido continua identificado. A nova tela informa pedidos conferidos, dados pendentes e diverg�ncias entre os acumulados dos pedidos e suas transa��es (toler�ncia de uma unidade centesimal). Isso n�o representa concilia��o banc�ria, repasse, custo ou lucro. A sincroniza��o completa o hist�rico local de transa��es em lotes; o operador pode solicitar nova confer�ncia das pend�ncias. Exporta��o identifica a p�gina, per�odo, cobertura, moeda, fuso e data de gera��o.

A rotina **3007 - Qualidade cadastral** confere todo o snapshot publicado: fotos, descri��o, categoria, marca, SKU ausente/repetido, pre�o zero e marca��es de editor no HTML. N�o altera produtos. O HTML � consultado somente ap�s uma importa��o que contenha `descriptionHtml`; vers�es anteriores s�o identificadas como n�o verificadas nesse crit�rio. A cobertura n�o inclui produtos fora do snapshot publicado.

Fornecedores e notas da agenda usam busca, contagem e pagina��o no servidor. O seletor de fornecedor consulta tamb�m registros fora da p�gina atual. Compromissos e datas s�o limitados pelo per�odo de at� 93 dias, sem o antigo truncamento silencioso. A busca n�o desmonta o formul�rio a cada letra. As novas tabelas se reorganizam em fichas no celular.

O webhook e o login refor�ados no PR #48 foram preservados. A carga inicial configurada para mais de 60 dias agora verifica `read_all_orders` no aplicativo de vendas antes de registrar cobertura. A busca incremental continua por atualiza��o, sem corte por cria��o de pedidos antigos. A rotina de checkouts obt�m contagem exata e percorre apenas at� a fronteira solicitada, partindo da ponta mais pr�xima; mant�m p�ginas numeradas, limite de tempo e cache sem PII. O frete percorre p�ginas REST com or�amento e valida origem dos links antes de encaminhar credenciais.

Chamadas GraphQL que n�o sejam leituras identificadas n�o s�o repetidas ap�s resultado incerto. A solicita��o de exporta��o do cat�logo tem checkpoint anterior � muta��o; resultados n�o confirmados exigem confer�ncia e n�o disparam outra muta��o automaticamente. `groupObjects` � expl�cito. A leitura p�blica usa `featuredMedia` e `ProductVariant.media`, inclusive no processamento de exporta��es por variante; o campo legado de barcode, que n�o era normalizado ou exibido, saiu da exporta��o. A integra��o futura de c�digos m�ltiplos com o ERP permanece pendente.

O build de produ��o executa migra��es versionadas e transacionais de plataforma e vendas antes da compila��o. Preview e testes n�o conectam ao banco de produ��o. **N�o altere o SQL de uma vers�o aplicada: crie outro identificador de migra��o e mantenha as vers�es anteriores reproduz�veis.** As rotas de agenda, imagens e sincroniza��o verificam a prepara��o sem criar tabelas durante a requisi��o. Publica��o e rollback devem manter compatibilidade com as colunas aditivas.

O modo alternativo do mapa usa `strict-origin-when-cross-origin` apenas na p�gina do mapa, mantendo a prote��o das APIs. O CSP adicional est� em Report-Only, para observa��o antes de qualquer bloqueio de scripts. A pol�tica aplicada de enquadramento/objetos/base continua ativa. A paleta compartilhada de estilos e gr�ficos voltou �s bases fornecidas: #0A0C12, #023661, #3F3A42, #76828E e #DB5227, com tons de superf�cie derivados; a estrutura da sidebar foi preservada.

Sincroniza��es inclui um painel de sa�de com recebimento, aplica��o, reconcilia��o, fila e transa��es a conferir. `npm run db:retention` produz simula��o de limpeza de payloads antigos, preservando metadados, vers�o ativa, tr�s vers�es anteriores, vers�es recentes e refer�ncias de jobs em andamento. N�o h� limpeza autom�tica habilitada. A execu��o com `-- --apply` � uma manuten��o expl�cita, posterior � valida��o de backup/restaura��o. Os arquivos WebP p�blicos recebem ETag, mantendo a origem e a estrat�gia de cache.

O CI inclui auditoria semanal de depend�ncias e testes de navegador com PostgreSQL em mem�ria e dados sint�ticos, al�m das verifica��es existentes. A limita��o de concorr�ncia da su�te evita esgotar mem�ria com inst�ncias WASM simult�neas. A situa��o de cada achado e as depend�ncias de produ��o est�o em [IMPLEMENTACAO-AUDITORIA-2026-12-08.md](IMPLEMENTACAO-AUDITORIA-2026-12-08.md).

## 1. Ambientes e fontes

| Componente                                                       | Responsabilidade                                                                                                                                                                                          |
| ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Gest�o Comercial](https://pitterpangestaocomercial.vercel.app/) | Painel autenticado. Next.js App Router, React, TypeScript e PostgreSQL.                                                                                                                                   |
| [Cat�logo digital](https://catalogopitterpanfesta.vercel.app/)   | Aplica��o p�blica com endere�o e deploy pr�prios. A gest�o oferece uma pr�via autenticada das cole��es e atalhos para o cat�logo p�blico.                                                                 |
| Shopify Admin                                                    | Fonte dos pedidos online e do cadastro publicado no cat�logo. Integra��es de cat�logo e vendas usam configura��es distintas.                                                                              |
| PostgreSQL                                                       | Guarda snapshots do cat�logo, pedidos sincronizados, fila de eventos, configura��es, usu�rios, agenda e eventos administrativos.                                                                          |
| WinThor                                                          | ERP das lojas f�sicas. Estoque por filial tem conector Oracle para configurar e homologar no computador da empresa. Vendas Loja e transfer�ncias continuam pendentes. |
| GitHub e Vercel                                                  | O reposit�rio versiona o c�digo. A Vercel hospeda a produ��o a partir de `main`. O GitHub Actions verifica a documenta��o, formata��o, tipos, testes, build e depend�ncias com alertas altos ou cr�ticos. |

Escolha ou troque a foto pelo avatar da barra lateral, em Configura��es ou em Minha conta para perfis sem acesso administrativo. As iniciais aparecem quando a conta est� sem foto. O navegador ajusta imagens de at� 25 MB ao formato quadrado de 256 � 256 px, e o servidor armazena a foto privada em WebP no PostgreSQL. Em instala��es existentes, execute `npm run db:migrate` antes de habilitar o recurso.

## 2. Mapa das telas

As abas de acesso a outras rotinas mostram o c�digo permanente ao lado do nome em Pedidos, Financeiro e An�lises. Por exemplo: **2004 - Recebimentos**, **2005 - Estornos e reembolsos** e **2009 - Movimenta��es**. A identifica��o tamb�m est� dispon�vel para leitores de tela, sem depender do tooltip ou da busca por n�mero. As rotinas agora se distribuem pelos m�dulos funcionais descritos acima; as permiss�es permanecem as mesmas.

A barra global identifica a rotina e oferece busca por nome/c�digo. Os filtros e o per�odo ficam na barra da pr�pria rotina, abaixo do t�tulo. Em Pedidos, Pagamento, Atendimento, Entrega e Categoria do produto abrem seus menus. Limpar os crit�rios mant�m o per�odo. Produtos, Ofertas e Estoque usam Categoria, Marca e Estoque e mant�m a busca na lista. Ofertas acrescenta Ordena��o. Os demais m�dulos exp�em seus crit�rios aplic�veis na mesma �rea. Menus, campos GET, pagina��o e exporta��o preservam o v�nculo com a consulta. O �cone de sair permanece no rodap� do menu claro.

A Vis�o geral re�ne os indicadores da Shopify, evolu��o financeira em granularidade di�ria ou semanal, composi��o de recebimentos e produtos mais vendidos por unidades. A compara��o com o per�odo anterior aparece quando h� cobertura suficiente. A composi��o exibe propor��es somente quando a divis�o do recebido � v�lida. O calend�rio decorativo redundante foi removido; as metodologias continuam identificadas nas respectivas consultas.

| Menu ou tela           | Rota                                                               | O que faz e de onde v�m os dados                                                                                                                                                                                     |
| ---------------------- | ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Login e recupera��o    | `/login/`, `/recuperar-senha/`                                     | Entrada da equipe e solicita��o de recupera��o. O master usa credenciais configuradas. As contas da equipe ficam no banco.                                                                                           |
| Vis�o geral            | `/gestor/`                                                         | Indicadores, evolu��o de vendas e ranking por data. A fila Aten��o agora considera as pend�ncias do hist�rico importado. Tamb�m re�ne categorias, estoque e mudan�as de cat�logo.                                    |
| Resumo Shopify         | `/gestor/vendas/resumo/`                                           | Indicadores e situa��o dos pedidos. Os cart�es abrem o detalhe no per�odo selecionado.                                                                                                                               |
| Vendas Shopify         | `/gestor/vendas/`                                                  | Lista de pedidos recentes com filtros, pagamento, entrega e itens. Exibe oito pedidos por p�gina em uma tabela com rolagem interna. A confer�ncia tem rolagem vertical na janela e horizontal na tabela de produtos. |
| Atendimento de pedidos | `/gestor/vendas/atendimento/`                                      | Fila de preparo e retirada, com detalhes do atendimento.                                                                                                                                                             |
| Recebimentos           | `/gestor/vendas/recebimentos/`                                     | Evolu��o di�ria do recebido e do l�quido, com total em destaque, leitura por dia e consulta dos pedidos que comp�em o resultado.                                                                                     |
| Estornos e reembolsos  | `/gestor/vendas/reembolsos/`                                       | Evolu��o e pedidos com reembolso total ou parcial, incluindo cancelados quando houver valor devolvido.                                                                                                               |
| Produtos mais vendidos | `/gestor/produtos-vendidos/`                                       | Ranking e consulta paginada de produtos e variantes vendidos, com busca e filtros.                                                                                                                                   |
| Mapa de entregas       | `/gestor/mapa/`                                                    | Agrupa destinos dos pedidos online por munic�pio e UF quando identificados.                                                                                                                                          |
| Vendas Loja            | `/gestor/winthor/balcao/`                                          | �rea reservada para vendas de caixa por filial. A integra��o est� pendente.                                                                                                                                          |
| Todos os produtos      | `/gestor/produtos/`                                                | Pesquisa, filtros e indicadores das variantes do cat�logo publicado. A tabela tem rolagem interna e pagina��o com intervalo, total e bot�es Anterior e Pr�xima, tamb�m usados em Estoque e Ofertas.                  |
| Ofertas                | `/gestor/ofertas/`                                                 | Variantes em que o pre�o de compara��o supera o pre�o atual.                                                                                                                                                         |
| Cat�logos              | `/gestor/catalogos/`, `/gestor/[slug]/`                            | Cole��es em cart�es compactos, com �cones por categoria e a��es para abrir, copiar ou compartilhar.                                                                                                                  |
| Altera��es na Shopify  | `/gestor/alteracoes/`                                              | Compara publica��es sucessivas. Exibe inclus�o, aus�ncia e campos modificados. Filtra pela detec��o na sincroniza��o e mostra a data Shopify quando dispon�vel.                                                      |
| Estoque da Shopify     | `/gestor/estoque/`                                                 | Saldo agregado da �ltima publica��o. Classifica estoque baixo, sem estoque e indispon�vel conforme dados e limites configurados.                                                                                     |
| Estoque por loja       | `/gestor/winthor/estoque-por-loja/`                                | Rotina 4002: configura��o do conector Windows e consulta da �ltima leitura completa por filial. A ativa��o depende de acesso real ao Oracle e confer�ncia com o WinThor. |
| Transfer�ncias         | `/gestor/winthor/transferencias/`                                  | �rea reservada para hist�rico de movimenta��es WinThor. A etapa inicial � mapear a fonte e uma amostra real.                                                                                                         |
| Agenda e fornecedores  | `/gestor/agenda/`, `/gestor/calendario/`, `/gestor/reunioes/[id]/` | Fornecedores, compromissos, calend�rio e reuni�es. Permite importar uma exporta��o HTML de fornecedores do WinThor. Videochamada depende da configura��o do Jitsi.                                                   |
| An�lises Shopify       | `/gestor/analises/`, `/gestor/analises/checkouts/`                 | Submenu expans�vel na barra lateral com vis�o geral, vendas, checkouts, relat�rios, atribui��o e clientes, conforme as permiss�es e a disponibilidade na Shopify.                                                    |
| Relat�rios             | `/gestor/relatorios/`                                              | Entrada para relat�rios dispon�veis ao perfil autenticado.                                                                                                                                                           |
| Sincroniza��es         | `/gestor/sincronizacoes/`                                          | Acompanha importa��o, valida��o e publica��o do cat�logo.                                                                                                                                                            |
| Minha conta            | `/gestor/minha-conta/`                                             | Informa��es da sess�o e a��es dispon�veis para a pr�pria conta.                                                                                                                                                      |
| Equipe                 | `/gestor/usuarios/`                                                | Gest�o das contas da equipe e perfis. Acesso Admin.                                                                                                                                                                  |
| Configura��es          | `/gestor/configuracoes/`                                           | Limites de estoque e informa��es de acesso e integra��o. Acesso Admin.                                                                                                                                               |

### Endere�os na lista de pedidos e gr�ficos de evolu��o - 26/11/2026

A coluna **Endere�o de entrega** fica ao lado de **Entrega escolhida**. A rota autenticada consulta os dados postais da p�gina em lote na Shopify, inclusive ao navegar entre p�ginas. O endere�o completo n�o � gravado na base da gest�o. A coluna distingue retirada, endere�o ausente e falha de consulta.

O �cone de Motoboy usa azul-cobalto na moto, azul-marinho nas rodas e amarelo na caixa de entrega.

Pedidos cancelados t�m faixa coral e o selo **Cancelado**. Reembolsos com valor registrado t�m selo dourado de **Reembolso total** ou **Reembolso parcial** e valor em destaque na coluna **Estornado**. Os dois selos podem aparecer juntos. Se um pedido cancelado recebeu pagamento e ainda tem estorno zero, a tabela exibe **Sem estorno registrado**.

Pedidos e Recebimentos tamb�m consultam em lote a �ltima tentativa de reembolso na Shopify para os pedidos pagos da p�gina. Tentativas com falha ou pendentes t�m selo pr�prio e n�o s�o somadas ao valor estornado. Uma tentativa conclu�da substitui o aviso anterior.

Recebimentos, estornos e relat�rios de evolu��o que usavam a visualiza��o triangular adotam a �rea suave em fundo claro, com a op��o de colunas arredondadas. A curva percorre os valores originais, respeita lacunas e mant�m a compara��o hist�rica quando dispon�vel. Compara��es por categoria usam colunas arredondadas no modo comparativo.

### Identidade e gr�ficos financeiros

A identidade atual � clara, com cores sem�nticas e gr�ficos Bento. A composi��o final da interface fica em `src/shared/styles/admin/erp-suite.css`, depois das bases compartilhadas. As cores das s�ries ficam em `src/shared/lib/admin/brand-colors.ts` e `chart-style.ts`.

A evolu��o financeira usa ECharts com renderizador SVG e altern�ncia entre linha e colunas. O padr�o de abertura � colunas. A linha opcional n�o usa suaviza��o nem conecta lacunas. A leitura di�ria pode comparar o per�odo anterior quando h� cobertura. O gr�fico oferece leitura por ponteiro e teclado e consulta em tabela. APIs, permiss�es e agrega��o no servidor mant�m as regras de origem.

## 3. Acesso e responsabilidades

- **Admin** pode acessar os m�dulos de opera��o, gerenciar Equipe e Configura��es.
- **Gestor e Gerente de Compras** compartilham as permiss�es operacionais. Incluem vendas, financeiro, clientes, entregas, an�lises, agenda e consultas de cat�logo e estoque. Sincroniza��es e demais ferramentas de administra��o s�o exclusivas do Admin.
- **Atendimento** tem acesso �s telas liberadas para seu perfil, sem acesso aos indicadores financeiros e m�dulos WinThor. A prote��o � validada nas rotas e no servidor.
- Os eventos de equipe e configura��o registram a��o, respons�vel e hor�rio no banco. Esses registros ficam restritos aos fluxos administrativos; a antiga tela de vers�es foi removida. Credenciais n�o fazem parte dos registros de atividade.

## 4. Como os dados circulam

### Cat�logo

1. A integra��o consulta produtos, variantes e cole��es Shopify. A normaliza��o preserva identificadores de produto e variante, SKU, pre�o, imagem, tipo, marca e saldo quando informado.
2. O importador prepara uma vers�o candidata e valida a carga. Na publica��o, o ponteiro do cat�logo ativo muda para a nova vers�o.
3. As telas do painel consultam o snapshot publicado. A compara��o de altera��es usa pares de vers�es da mesma loja.
4. No modo local sem banco, o painel pode usar os JSON de cat�logo como refer�ncia. O estado da tela indica quando a fonte est� indispon�vel ou quando o hist�rico depende de importa��o.

### Vendas Shopify

As telas de vendas abrem com um per�odo m�vel de 30 dias por padr�o. O calend�rio permite escolher um dia ou intervalo e voltar � janela padr�o.

Pedidos, vis�o geral, an�lises, destinos e hist�rico de altera��es usam o mesmo seletor de per�odo. As datas podem ser digitadas em DD/MM/AAAA ou escolhidas no calend�rio do painel. Os seletores de data �nica da agenda usam o mesmo padr�o de popover e grade. O calend�rio mensal da agenda � uma visualiza��o de compromissos.

1. A integra��o recebe os eventos de vendas e mant�m uma fila persistente com tentativas. A rota de webhook valida assinatura e loja antes de registrar.
2. O processamento consulta a Shopify, atualiza pedidos e itens e registra o checkpoint. Repeti��es e interrup��es podem ser retomadas pela fila.
3. A janela autom�tica usa at� 60 dias. Per�odos anteriores consultam o hist�rico dispon�vel no banco. O painel mostra o hor�rio da �ltima sincroniza��o.
4. Valor l�quido representa recebido menos reembolsos. Pagamento, cancelamento, atendimento e modalidade de entrega s�o dimens�es distintas.
5. A fila Aten��o agora tem escopo independente do filtro comercial. A modalidade local e a retirada exibem frete conforme o valor registrado no pedido.
6. O cron da Vercel est� declarado para 09h UTC (06h de Bras�lia). A ativa��o depende de `CRON_SECRET`; confira a resposta da rota e os logs no ambiente de produ��o. Webhooks v�lidos tamb�m iniciam o workflow de vendas depois que o evento entra na fila. A rota do cron responde 202: isso confirma aceita��o, n�o conclus�o. O workflow continua os lotes com checkpoint e exclusividade no banco, espera quando outro processo possui o lote e encerra com erro vis�vel no workflow se atingir 2.000 lotes. A a��o manual e os scripts continuam dispon�veis aos perfis autorizados.
7. O ranking de clientes usa o mesmo hist�rico sincronizado e considera pedidos em BRL pagos ou parcialmente reembolsados, n�o cancelados nem de teste, com recebido maior que reembolsado e identifica��o Shopify do cliente. Mostra a �ltima sincroniza��o completa em Bras�lia, eventos pendentes e pedidos sem identifica��o. Uma sincroniza��o ausente ou com mais de 26 horas gera aviso; esse hor�rio n�o comprova concilia��o integral com a Shopify. Use `npm run sales:audit-ranking -- AAAA-MM-DD AAAA-MM-DD` para comparar, somente em leitura, quantidades e valores l�quidos de cada cliente. O comando retorna c�digo 1 em diverg�ncias ou falha; n�o imprime nomes ou credenciais.

### Hist�ricos operacionais

| Hist�rico                | Unidade de registro                   | Data exibida                                                             |
| ------------------------ | ------------------------------------- | ------------------------------------------------------------------------ |
| Altera��es na Shopify    | Diferen�a entre snapshots do cat�logo | Detec��o na sincroniza��o e �ltima atualiza��o Shopify quando dispon�vel |
| Sincroniza��es           | Execu��o ou publica��o de cat�logo    | In�cio e conclus�o da importa��o                                         |
| Atividade administrativa | Evento de equipe ou configura��o      | Data e hora do evento no banco                                           |

Para o hor�rio exato da publica��o do sistema, consulte o deploy associado ao commit na Vercel. A atividade administrativa mostra eventos registrados a partir das a��es existentes do painel.

## 5. Transfer�ncias WinThor

### Conector de estoque por filial - 08/12/2026

A rotina **4002 - Estoque por loja** oferece o pacote Windows em `/integrations/winthor/conector-winthor.zip`. O administrador gera uma chave para o computador; uma nova chave revoga a anterior e as cargas incompletas. Somente o hash da chave fica no PostgreSQL. A chave n�o permite ler dados administrativos, alterar pedidos ou escrever no Oracle. A tela informa o �ltimo contato, a data observada da origem, a publica��o e leituras com mais de 30 minutos.

O computador precisa de Windows, Node.js 24 ou superior, internet e acesso de rede ao banco. **Ter o programa WinThor instalado n�o garante possuir um usu�rio Oracle de consulta.** O respons�vel pelo banco precisa informar conex�o/servi�o ou alias TNS, propriet�rio das tabelas e credenciais com SELECT. O configurador usa o driver oficial `oracledb` 26.1.0. Thin atende bases compat�veis a partir de 12.1; Thick requer Instant Client compat�vel e pode atender bases 11.2+. As bibliotecas n�o s�o baixadas silenciosamente. Senha e chave s�o protegidas pelo DPAPI do Windows, vinculadas � conta que executa a configura��o. As credenciais Oracle n�o s�o enviadas � Vercel; somente a chave pr�pria do conector autentica as requisi��es HTTPS de integra��o. N�o h� instala��o de servi�o nem tarefa autom�tica de inicializa��o.

Depois de extrair o ZIP, executar `Configurar.cmd`. O diagn�stico executa `SET TRANSACTION READ ONLY`, confere as colunas vis�veis em `ALL_TAB_COLUMNS` e lista as filiais de `PCEST`; `PCFILIAL` s� fornece nomes quando dispon�vel. O operador seleciona os c�digos encontrados e confirma a correspond�ncia com as lojas. O conector l� `PCEST.CODFILIAL/CODPROD/QTESTGER`, `PCPRODUT.CODPROD/DESCRICAO` e, quando dispon�veis, `QTRESERV`, `CODAUXILIAR` e `UNIDADE`. **QTESTGER � apresentado como saldo gerencial; n�o se deduz estoque dispon�vel para venda, estoque f�sico, custo ou reserva ausente. CODAUXILIAR � c�digo de barras e n�o confirma o v�nculo com o SKU Shopify.** Uma amostra deve ser comparada com o relat�rio efetivamente usado na instala��o antes de confiar no painel.

`Iniciar.cmd` mant�m leituras a cada dez minutos enquanto a janela permanece aberta, o computador est� ligado e h� conectividade. O agente envia somente por HTTPS para a Gest�o Comercial, sem abrir o Oracle � internet. Cada carga usa uma transa��o Oracle de leitura consistente, contagem inicial e lotes idempotentes de at� 500 posi��es. O receptor s� publica ao conferir o total completo, recusa filiais n�o selecionadas e produtos duplicados na mesma filial e conserva a vers�o anterior quando h� falha. Cargas vazias e volumes acima de 200 mil posi��es s�o interrompidos para confer�ncia. Uma conex�o interrompida sem conseguir abortar pode exigir at� 30 minutos para a carga em aberto expirar. Cargas completas preservam a ativa e at� duas vers�es anteriores dos saldos; metadados antigos de cargas encerradas expiram ap�s sete dias. Isso n�o altera a reten��o de cat�logos ou de vendas Shopify.

Em 09/12/2026, o conector 1.0.1 passou a preservar posi��es sem descri��o (texto vazio, sem fabricar cadastro), identificadas pelo c�digo na rotina 4002, com contagem de pend�ncias na leitura completa. Descri��es de at� 32.767 caracteres s�o mantidas integralmente; o painel oferece uma pr�via expans�vel. Lotes tamb�m respeitam o tamanho UTF-8 de 600 mil bytes, abaixo do limite HTTP de 700 mil bytes, sem descartar posi��es nem cortar textos. Os limites de c�digos, quantidades, total da carga, filiais e duplicatas continuam obrigat�rios. N�o h� migra��o de tabelas: o campo de descri��o j� � `text`. Para atualizar um computador j� configurado, fechar o conector e substituir apenas `core.mjs` e `connector.mjs` pelos arquivos do ZIP atualizado, preservando configura��o, credenciais locais e depend�ncias; depois abrir `Iniciar.cmd` na pasta original. A conex�o Oracle foi confirmada pelo operador, mas a primeira carga completa e a compara��o dos saldos ainda precisam ser conclu�das na instala��o real.

Na vers�o 1.0.2, a leitura deixou de impor seis casas decimais �s quantidades do WinThor. Valores em nota��o cient�fica s�o expandidos como texto decimal exato, sem convers�o do saldo para ponto flutuante, arredondamento ou corte de casas, dentro do intervalo de at� 126 d�gitos inteiros e 130 casas decimais. `QTESTGER` nulo � mantido como nulo, sinalizado na contagem da leitura e exibido como "N�o informado"; n�o representa zero. `QTRESERV` nulo mant�m o mesmo significado anterior. Valores malformados, n�o finitos ou fora desse intervalo continuam bloqueando a carga, identificando campo, filial e produto. A migra��o aditiva `2026-12-09-winthor-exact-quantities-v1` remove o `NOT NULL` do saldo e a escala fixa das duas quantidades **somente no PostgreSQL da Gest�o Comercial**, preservando a leitura publicada. N�o se modifica a migra��o original nem se executa DDL/DML no Oracle. Publicar o receptor e aplicar sua migra��o antes de substituir os dois arquivos locais. O operador ainda precisa concluir uma carga real e comparar uma amostra com o relat�rio do WinThor.

As tabelas `pitterpan_winthor_*` s�o criadas pela migra��o aditiva `2026-12-08-winthor-stock-v1`, executada por `db:migrate` antes do build de produ��o. O ZIP � gerado no prebuild e cont�m somente os arquivos listados em `scripts/prepare-winthor.mjs`, nunca configura��o, diagn�stico, senha, chave ou depend�ncias locais. Os testes cobrem cargas parciais, reenvios, revoga��o, filiais, precis�o, bloqueio por perfil, download e jornada no navegador com origem sint�tica. **A instala��o no computador Windows e a conex�o ao Oracle real ainda precisam ser executadas e homologadas pelo operador. Vendas de loja e transfer�ncias continuam sem integra��o operacional.**

### Primeira etapa, consulta de movimenta��es existentes

A documenta��o TOTVS descreve o relat�rio da rotina **1124 - Transferir produto entre filial/dep�sito**. Na aba **Relat�rio**, filtre filial de origem, filial de destino e per�odo, ou localize pela nota fiscal de transfer�ncia. Confirme com a equipe quais rotinas e tipos de movimenta��o de fato cobrem o hist�rico da Pitter Pan. O formato dispon�vel para exporta��o precisa ser validado na instala��o. [Procedimento oficial TOTVS](https://centraldeatendimento.totvs.com/hc/pt-br/articles/1500012182141)

| Dado a confirmar na fonte                                       | Uso na Gest�o Comercial                                                         |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| ID da transfer�ncia ou chave est�vel da nota, s�rie e filial    | Identificar a opera��o e evitar duplicidade ao reimportar                       |
| C�digos de origem e destino                                     | Mapear Floresta, Am�rica e Iriri� e distinguir dep�sitos internos               |
| Data da movimenta��o e situa��o                                 | Filtrar por per�odo e exibir cancelamentos e status fornecidos                  |
| Identificador da linha, c�digo de produto, unidade e quantidade | Montar detalhes da opera��o e preservar linhas repetidas leg�timas              |
| Como o relat�rio representa sa�da e entrada                     | Exibir uma transfer�ncia por opera��o, mesmo quando os dois movimentos aparecem |
| Per�odo mais antigo dispon�vel                                  | Definir a cobertura da carga inicial e informar lacunas                         |

Para homologar, use um relat�rio anonimizado com duas transfer�ncias, itens e quantidades, al�m de uma opera��o cancelada se houver. Valide os totais e as filiais com o relat�rio original. O painel deve importar em leitura, deduplicar reenvios e manter a origem, a cobertura e o hor�rio da carga. Depois de confirmar o formato, a mesma estrutura pode receber um servi�o WinThor dispon�vel na instala��o. **Estado atual:** a tela est� preparada e a leitura de dados reais depende dessa amostra ou do contrato do servi�o.

Vendas f�sicas ser�o tratadas em outra etapa. Para conciliar a Shopify com o WinThor, confirme como o ERP registra o n�mero de pedido online. O canal da compra e a filial de atendimento devem ser campos distintos.

## 6. Mapa do c�digo

| Caminho                                             | Responsabilidade                                                                                             |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `src/app/gestor/(dashboard)/`                       | Rotas e composi��o do painel. O layout exige sess�o e fornece sidebar e janelas de confer�ncia.              |
| `src/app/api/`                                      | Endpoints HTTP, autentica��o, valida��o, respostas e integra��o de servidor.                                 |
| `src/shared/components/admin/`                      | Componentes do painel, calend�rio, tabelas, formul�rios, gr�ficos e confer�ncia de pedidos.                  |
| `src/shared/lib/admin/` e `src/shared/lib/agenda/`  | Regras e utilit�rios compartilhados para filtros, per�odos, estoque, links, relat�rios e agenda.             |
| `src/shared/server/auth/`                           | Sess�es, permiss�es, hashes de senha, limites e utilit�rios de autentica��o.                                 |
| `src/shared/server/admin/`                          | Reposit�rio de cat�logo administrativo, indicadores e altera��es.                                            |
| `src/shared/server/agenda/`                         | Consultas e persist�ncia da agenda, fornecedores e reuni�es.                                                 |
| `src/shared/server/shopify/`                        | Cliente Shopify, consultas de cat�logo, cache e normaliza��o.                                                |
| `src/shared/server/sales/`                          | Configura��o e sincroniza��o de pedidos, filtros, valores, atendimento, destinos, relat�rios e persist�ncia. |
| `src/shared/server/database/`                       | Pool, esquema do cat�logo, importa��es e reposit�rios.                                                       |
| `src/shared/server/sync/` e `src/shared/workflows/` | Controle e execu��o da sincroniza��o longa de cat�logo.                                                      |
| `src/shared/server/http/`                           | Utilit�rios HTTP e implementa��o compartilhada de APIs de cat�logo.                                          |
| `src/shared/styles/`, `public/` e `config/`         | Estilos, arquivos p�blicos, dados locais e mapeamento de cole��es.                                           |
| `scripts/`, `tests/`, `.github/workflows/`          | Rotinas de implanta��o, manuten��o e verifica��o.                                                            |

### Endpoints

| Endpoints                                                                                                          | Responsabilidade                                                           |
| ------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| `/api/health/`                                                                                                     | Verifica que a aplica��o responde.                                         |
| `/api/auth/login/`, `logout/`, `password/`                                                                         | Sess�o e a��es de senha, com valida��o de origem e acesso conforme a a��o. |
| `/api/admin/overview/`, `products/`, `settings/`, `users/`                                                         | Resumo administrativo, pesquisa de produtos, limites e equipe.             |
| `/api/admin/agenda/`, `agenda/video/`, `campaigns/`                                                                | Agenda, reuni�es e planejamento.                                           |
| `/api/admin/sales/`, `sales/customers/`, `sales/fulfillment/`, `sales/events/`                                      | Listagem de vendas, clientes, confer�ncia de itens e diagn�stico/reprocessamento de eventos esgotados. |
| `/api/admin/analytics/`, `destinations/`                                                                           | An�lises e destinos dos pedidos.                                           |
| `/api/admin/sync/`                                                                                                 | Dispara e acompanha sincroniza��o de cat�logo.                             |
| `/api/webhooks/shopify/sales/`, `/api/cron/sales/`                                                                 | Entrada assinada de eventos com disparo de workflow dur�vel e reconcilia��o agendada autenticada. |
| `/api/catalogs/[slug]/`, `/api/categories/[slug]/`, `/api/catalog-banner/[slug]/`, `/api/product-image/[variant]/` | Leitura de cole��es, categorias e imagens para o cat�logo.                 |
| `/api/cart/`, `/api/checkout/`                                                                                     | Opera��es de cat�logo e checkout de acordo com o fluxo da vitrine.         |

## 7. Configura��o, opera��o e publica��o

- Use Node.js 24 e `npm ci`. Configure o arquivo de ambiente pelo modelo [.env.example](../.env.example) e rode `npm run dev` para abrir a gest�o local. A porta padr�o da gest�o � 3001.
- `DATABASE_URL` configura o banco. `CATALOG_DATA_SOURCE` seleciona a fonte da vitrine. `NEXT_PUBLIC_CATALOG_URL` aponta para a aplica��o p�blica.
- `SHOPIFY_*` configura cat�logo. `SHOPIFY_SALES_*` configura vendas; `SHOPIFY_SALES_BACKFILL_FROM` (opcional, `AAAA-MM-DD`) define o in�cio da importa��o hist�rica inicial, que exige que o app Shopify tenha acesso ao per�odo. Sem a vari�vel, a carga inicial usa 60 dias. `ADMIN_*` controla acesso inicial e sess�o. `CRON_SECRET` protege o cron. `JITSI_BASE_URL` configura videochamadas.
- Execute `npm run db:migrate` para preparar o esquema principal e `npm run sales:migrate` para o m�dulo de vendas no banco correto. O build de produ��o da Vercel executa `sales:migrate` antes de compilar; previews e builds locais n�o conectam ao banco de produ��o. Execute `npm run admin:setup` no ambiente autorizado quando precisar preparar a conta inicial. Altera��es na fila de eventos tamb�m s�o aditivas e entram por `sales:migrate`.
- Cat�logo usa `shopify:sync`, `shopify:publish` e `shopify:report`. Vendas usa `sales:setup`, `sales:webhooks`, `sales:sync`, `sales:retry` e `sales:audit`. Webhooks v�lidos s�o guardados antes de iniciar o workflow. Eventos que atingirem dez falhas aparecem em Vendas para diagn�stico e reprocessamento por perfil operacional; a causa registrada � resumida e sanitizada. Consulte o [README](../README.md) e os scripts antes de operar em produ��o.
- Para validar altera��es, rode `npm run format:check`, `npm run typecheck`, `npm test`, `npm run build` e `npm run test:server`. O teste HTTP usa ambiente local com dados de teste. Confira o login, as permiss�es e a fonte de dados antes de considerar uma integra��o homologada.
- Segredos ficam nas vari�veis do ambiente autorizado. Use dados fict�cios ou anonimizados em testes e documenta��o.
- Ap�s publicar, confira o status e o commit na Vercel e a resposta de `/api/health/`. Em caso de regress�o, identifique o commit e restaure uma vers�o est�vel pela Vercel ou pelo hist�rico do reposit�rio, levando em conta qualquer migra��o j� aplicada.

## 8. Manuten��o da documenta��o

1. Na mesma altera��o de c�digo, atualize este mapa com a rota, dados, permiss�es ou procedimento afetado.
2. O workflow executa `node scripts/check-system-docs.mjs` para verificar o mapa do sistema.
3. Confira o commit em execu��o na Vercel ap�s o deploy. Altera��es de produto e sincroniza��o t�m hist�ricos pr�prios, conforme a se��o 4.

## Imagens do cat�logo

Em Cat�logos  Imagens do cat�logo, administradores podem selecionar imagens, converter todas as pendentes ou tentar novamente as que falharam. O hist�rico compara formato, dimens�es e bytes antes e depois e registra o hor�rio do processamento. A sincroniza��o processa as imagens pendentes ap�s publicar o cat�logo. A vers�o WebP usa 1000 � 1000 px, fundo branco e enquadramento sem cortes.

Execute `npm run db:migrate` no PostgreSQL usado pelo cat�logo e pela Gest�o Comercial. A vitrine p�blica usa a foto convertida quando consulta o mesmo PostgreSQL em modo `postgres`. Fotos pendentes ou que falharam continuam dispon�veis pelo arquivo original. O hist�rico consolida URLs de imagem compartilhadas entre variantes.

## Auditoria de 23/11/2026

Consulte [a auditoria t�cnica](AUDITORIA-2026-11-23.md) para evid�ncias, corre��es e limita��es da confer�ncia. O Next.js est� fixado em 16.4.6. A conex�o PostgreSQL explicita `verify-full` quando a URL usa os aliases de verifica��o do pg 8 (`prefer`, `require`, `verify-ca`), preservando a valida��o atual de certificado. A op��o expl�cita `uselibpqcompat=true` continua respeitada. N�o registre URLs de conex�o em logs.

## Identidade visual do painel - 24/11/2026

A Gest�o usa uma base clara inspirada na organiza��o do painel Healthy e no tratamento de gr�ficos do Insighta, adaptados para a identidade Pitter Pan. O tema usa fundo cinza frio, cards brancos, azul principal, grafite e coral avermelhado para destaques, sem rosa, verde ou lil�s nos gr�ficos. R�tulos e valores acompanham as cores; o significado n�o depende s� da cor.

- `src/shared/styles/admin/theme.css`: tokens sem�nticos, tipografia, navega��o, superf�cies, indicadores, controles e tabelas. Importado no layout autenticado depois dos estilos funcionais existentes.
- `src/shared/styles/admin/charts.css`: acabamento dos gr�ficos, grades discretas, sele��o e barras. Mant�m controles por teclado e redu��o de movimento.
- `src/shared/lib/admin/chart-style.ts`: paleta de s�ries e interpola��o monot�nica compartilhada. As curvas passam pelos pontos reais, sem criar picos/vales entre amostras. Valores ausentes continuam separando os trechos; um gr�fico bonito n�o deve sugerir continuidade onde n�o h� informa��o.
- `geist/font/sans`: fonte vari�vel Geist distribu�da pelo pacote oficial e servida localmente no build, sem requisi��o ao Google Fonts. A vari�vel fica dispon�vel no documento; a fam�lia � aplicada no tema administrativo.

No desktop, sidebar e conte�do t�m moldura discreta, sem faixa colorida superior. Em larguras menores, o tema preserva o menu m�vel e remove a moldura para aproveitar a tela. N�o altera regras financeiras, fontes de dados, permiss�es ou sincroniza��o. A pr�via tempor�ria de teste usa somente dados fict�cios locais; nenhum dado de demonstra��o � publicado ou gravado no banco da opera��o.

## Ambiente de trabalho - reformula��o estrutural de 24/11/2026

A navega��o administrativa usa dois n�veis: uma barra fixa de m�dulos e um painel contextual de rotinas, recolh�vel no desktop e apresentado como gaveta no celular. A pesquisa localiza rotinas entre todos os m�dulos permitidos ao usu�rio. As permiss�es continuam centralizadas no servidor; itens futuros permanecem identificados como "Em breve".

A vis�o geral usa 30 dias por padr�o e separa indicadores comerciais, desempenho, fila de atendimento, prioridades e cat�logo. Os gr�ficos de evolu��o permitem alternar colunas e �reas; a distribui��o de estoque usa an�is conc�ntricos. O calend�rio mostra at� 35 dias de pedidos pagos do per�odo selecionado, com links para o dia e indica��o expl�cita de dias sem cobertura confirmada. N�o s�o usados valores demonstrativos em produ��o.

Arquivos estruturais: `workspace-navigation.ts` define os m�dulos e as regras de sele��o; `WorkspaceNavigation.tsx` apresenta as duas camadas; `DashboardShell.tsx` controla a navega��o e o foco; `workspace.css` cont�m o layout e seus pontos de quebra. `SalesActivity.tsx` apresenta o calend�rio. `document-theme.ts` preserva as classes de fontes e acessibilidade ao trocar os temas do cat�logo.

Valida��o: testes automatizados de permiss�es, rotas, filtros e preserva��o de classes; compila��o de produ��o e verifica��o HTTP. A homologa��o visual em navegadores e dispositivos reais continua necess�ria.

## Categorias de conte�do e filtros - 24/11/2026

A vis�o geral agora renderiza exclusivamente a categoria selecionada em `secao`: desempenho, cat�logo ou prioridades. As categorias s�o URLs reais, preservam o per�odo e funcionam com recarga e hist�rico do navegador. Atendimento recebe somente a categoria cat�logo. A publica��o e o estoque s�o consultados na categoria cat�logo; indicadores comerciais e pend�ncias permanecem nas categorias permitidas.

`content-categories.ts` centraliza sele��o, permiss�es e links entre as rotinas comerciais, produtos/cat�logos/estoque, clientes, an�lises e administra��o. `ContentCategories.tsx` apresenta essa navega��o abaixo do t�tulo. A sidebar mant�m sua estrutura. A agenda continua renderizando uma �rea de cada vez, agora com sua navega��o no conte�do.

O per�odo dos pedidos continua vis�vel. `SalesFilterPanel.tsx` re�ne os demais crit�rios em pagamento, atendimento, entrega e produto; apenas um assunto aparece por vez, com navega��o por teclado, crit�rios remov�veis e limpeza da sele��o. A pesquisa textual de situa��o foi preservada dentro de pagamento. O status impl�cito de recebimentos/reembolsos n�o � transportado para outra rotina.

`FilterDisclosure.tsx` organiza filtros densos de outras p�ginas. Os campos permanecem montados mesmo recolhidos, preservando os formul�rios autom�ticos e seus valores. Consultas simples, como per�odo do ranking, busca de cat�logo e per�odo de an�lises, continuam diretamente acess�veis. Datas das an�lises s�o preservadas ao abrir categorias ou relat�rios.

`content.css` aplica superf�cies claras, tipografia Geist e cores sem�nticas somente ao conte�do administrativo; n�o altera a geometria nem os estilos da sidebar. O painel de desempenho usa quatro indicadores reais: recebido ap�s reembolsos, pedidos pagos n�o cancelados, ticket desses pedidos e reembolsos dos pedidos do per�odo. Valores de moedas diferentes permanecem separados. O calend�rio e a s�rie principal continuam distinguindo aus�ncia de dados de valores zero. N�o h� migra��o de banco nesta mudan�a.

## Central de prioridades - 24/11/2026

A categoria Prioridades tem componente e consulta pr�prios (`PrioritiesOverview.tsx` e `priority-queue.ts`), sem carregar o relat�rio financeiro. A antiga pr�via de cinco pedidos e a repeti��o de indicadores foram substitu�das por uma fila paginada de oito pedidos, cobrindo todo o hist�rico importado. As categorias Todas, A preparar e Retiradas prontas t�m URLs pr�prias; a ordena��o aceita mais antigos ou mais recentes e a pagina��o � recalculada quando necess�rio.

Contagens e linhas usam a mesma regra `awaitingFulfillmentSql`: loja correta, pedidos n�o teste, pagos ou parcialmente reembolsados com saldo positivo, sem cancelamento e ainda n�o atendidos. A consulta � executada em transa��o de leitura com snapshot consistente. A sele��o de per�odo permanece nos links de navega��o, mas n�o limita esta fila.

O resumo compacto apresenta pedidos a preparar, retiradas prontas e a idade do pedido mais antigo. Cada linha mostra foto de um item ativo, t�tulo, quantidade de itens/unidades, cliente, data, valor original, situa��o, modalidade e confer�ncia de atendimento. Aus�ncia de imagem usa o placeholder existente. "H� N dias" mede dias de calend�rio em Bras�lia desde o pedido e n�o significa prazo vencido ou atraso de entrega. A sincroniza��o ausente, antiga ou em andamento fica expl�cita.

`priorities.css` cont�m layout pr�prio, sem posicionamento absoluto nem �reas nomeadas de grid. A antiga regra global `#overview-pending { grid-area: pending }`, que criava colunas impl�citas e deslocava o card, foi restrita ao componente legado. A sidebar e os outros m�dulos mant�m a estrutura. Nenhuma migra��o ou altera��o de dados � necess�ria.

## Distribui��o mundial de entregas - 24/11/2026

A se��o de entregas foi reconstru�da com duas categorias exclusivas: Mapa de entregas e Destinos detalhados. A navega��o, os filtros e o per�odo ficam registrados na URL. O per�odo permanece vis�vel; pa�s, UF, modalidade, atendimento e busca ficam em filtros recolh�veis, com crit�rios remov�veis. A sele��o de pa�s limpa a UF anterior; selecionar uma UF define Brasil.

O mapa mundial usa um card horizontal escuro, pa�ses/bandeiras e quantidades no topo, continentes em cinza e destaques em violeta nos pa�ses com pedidos. N�o h� bloco lateral de estado nem destaque artificial de pa�ses sem pedidos. Pa�ses com pedidos podem ser selecionados com mouse ou teclado para filtrar a consulta. O painel de cidades em destaque usa as mesmas linhas filtradas, com barras proporcionais �s quantidades reais; a tabela detalhada tem oito destinos por p�gina. Retiradas e destinos incompletos permanecem vis�veis na contextualiza��o.

`world-countries.json` cont�m contornos locais derivados da base Natural Earth 1:110m; fonte, transforma��o e limita��es est�o em `docs/data/world-map.md`. `world-deliveries.ts` agrega os pa�ses. Territ�rios pequenos sem contorno e pedidos sem pa�s permanecem contabilizados na tabela e s�o identificados no card. O mapa indica distribui��o por pa�s, sem endere�o individual. A imagem da geometria foi conferida com uma renderiza��o est�tica de teste; a inspe��o do aplicativo em navegador e dispositivos reais continua necess�ria.

`DeliveryMapView.tsx` apresenta um �nico mapa escuro: `DeliveryMap.tsx` usa Leaflet com cartografia pontilhada local em Canvas, proje��o Web Mercator e agrupamento de cidades por dist�ncia na tela. Selecionar um pa�s destacado aproxima seu contorno e exibe seus munic�pios localizados; clicar em um agrupamento aproxima os pontos, e clicar ou focar um ponto consulta pedidos/unidades. O bot�o de retorno limpa o pa�s e volta ao mundo. `delivery-map-geometry.ts` projeta os contornos e identifica o pa�s clicado por seus pol�gonos. A antiga URL `painel=cities` abre esse mesmo mapa, sem duplica��o. `DestinationsDashboard.tsx` apresenta a organiza��o completa da se��o e mant�m os filtros e os estados de carregamento/erro. O mapa mundial n�o depende de tiles, geocodifica��o, chaves ou novas bibliotecas. O filtro `country` � validado pela API e aplicado sobre o mesmo conjunto de destinos usado nos demais indicadores. N�o h� migra��o nem mudan�a de permiss�es.

## Atendimento fixado e navega��o - 24/11/2026

Ao fixar uma janela de confer�ncia � esquerda, a navega��o atual (`workspace-navigation`) acompanha o mesmo deslocamento `--fulfillment-left-width` usado pela aplica��o. A regra anterior abrangia somente a sidebar legada e deixava o menu atual atr�s da janela. O deslocamento continua restrito ao modo de encaixe desktop, a partir de 1100px, e desaparece ao soltar ou fechar a janela. O cabe�alho atual tamb�m participa da quebra de linha usada quando h� pain�is fixados.

As larguras continuam sendo calculadas pelo gerenciador de janelas, inclusive durante redimensionamento e com pain�is dos dois lados. Nenhuma mudan�a de dados, permiss�es ou migra��o foi necess�ria.

## C�digos permanentes de rotinas - 24/11/2026

Todas as entradas da navega��o t�m c�digo expl�cito e �nico: faixas 1000 In�cio, 2000 Comercial, 3000 Cat�logo, 4000 Estoque, 5000 Agenda, 6000 An�lises e 7000 Sistema. O cat�logo completo est� em `docs/ROTINAS.md`. IDs s�o independentes do WinThor, da ordem de exibi��o e do perfil; rotinas planejadas mant�m a indica��o de funcionalidade futura. Novos itens precisam de c�digo livre e c�digos retirados n�o devem ser reutilizados.

O mesmo registro alimenta menu, pesquisa, identifica��o do cabe�alho e badge junto ao t�tulo. N�meros usam Geist Mono, enquanto os textos mant�m Geist Sans. A pesquisa aceita c�digo, prefixo, nome e combina��es; Enter abre um �nico resultado permitido ao perfil, usando os links existentes e preservando as regras de contexto comercial. `activeRoutine` centraliza a identifica��o de rotas e subvis�es. N�o foram alterados caminhos, regras de acesso ou banco de dados.

O mapa unificado n�o requisita tiles externos. Coordenadas continuam aproximadas por munic�pio brasileiro; destinos sem coordenadas permanecem na tabela e n�o recebem pontos inventados. A base Natural Earth � simplificada e n�o serve para navega��o de ruas. N�o � necess�ria migra��o.

### Fotos na fila de pedidos - 25/11/2026

A fila consultava somente `pitterpan_sales_items.image_url`: pedidos hist�ricos sem essa informa��o exibiam o espa�o reservado, mesmo com foto dispon�vel no cat�logo. `sales/product-photos.ts` prefere a foto atual do cat�logo ativo da mesma loja e preserva a hist�rica como alternativa, por ID exato da variante (ou produto quando n�o h� variante). Para cat�logo Shopify ao vivo, `loadPriorities` consulta em lote apenas os IDs da p�gina, com cache de cinco minutos e prazo de 2,5 segundos para essa consulta opcional, depois de liberar a transa��o do banco. Prefere imagem da variante e recorre � principal do produto. N�o compara t�tulos/SKUs e n�o usa importa��es antigas ou outra loja. Aus�ncia real ou integra��o indispon�vel preservam as imagens hist�ricas dispon�veis e, como �ltimo recurso, o placeholder, sem bloquear a fila. URLs passam pelo validador de m�dia Shopify. N�o h� migra��o nem altera��o de pedidos/produtos na Shopify.

Limite da auditoria: a consulta direta � Shopify foi conclu�da na rechecagem abaixo; a URL hist�rica efetivamente salva no banco de produ��o e o resultado visual autenticado no painel n�o foram inspecionados.

### Rechecagem das fotos da fila - 25/11/2026

A primeira corre��o cobria somente URLs vazias, mantendo URLs hist�ricas preenchidas mesmo quando o arquivo deixava de carregar. A fila agora prefere a imagem atual da mesma variante/produto e preserva a anterior como alternativa. A consulta usa `ProductVariant.media` e `Product.featuredMedia`, validada na API Shopify 2026-10. `ProductThumbnail` tenta a vers�o reduzida, a original sem redimensionamento e a imagem alternativa antes do placeholder; reinicia a sequ�ncia quando as URLs mudam e interrompe tentativas no �ltimo recurso. Pedidos sem imagem recebem a indica��o "Sem foto dispon�vel".

Auditoria direta da Shopify: PP-1022 (SKU 1834) e PP-1043 (SKU 1884) possuem foto atual na m�dia principal do produto; ambas as variantes est�o sem m�dia pr�pria. As duas URLs atuais responderam HTTP 200, inclusive com `width=120`. PP-1039 (SKU 2481) retorna imagem, produto e variante nulos na linha do pedido: n�o h� associa��o atual para recuperar sua foto por ID. Esse resultado comprova aus�ncia do v�nculo, mas n�o distingue sozinho exclus�o do produto de uma linha personalizada. A busca atual pelo SKU 2481 tamb�m n�o encontrou variantes. N�o ser� vinculada automaticamente uma foto por semelhan�a de t�tulo ou reutiliza��o de SKU. N�o houve altera��o de pedidos ou produtos na Shopify.

A sess�o do painel ainda exige autentica��o; a URL hist�rica efetivamente salva no banco de produ��o n�o foi inspecionada. A hip�tese de URL antiga deve permanecer distinta da evid�ncia confirmada de foto atual dispon�vel. Sem migra��o.

### Agenda da equipe - calend�rio reformulado em 25/11/2026

A rotina 5001 mant�m os mesmos dados, permiss�es e endpoints de agenda, fornecedores, notas e videochamadas. O calend�rio passou a ter composi��o pr�pria em `calendar-premium.css`, com navega��o compacta, resumos reais do m�s, vis�es M�s/Lista e painel do dia selecionado ao lado da grade. Abaixo de 1250px o painel desce; em larguras de celular a grade mant�m sete colunas sem largura m�nima fixa e usa indicadores compactos, com t�tulos completos no painel do dia ou na lista.

`MeetingCalendar.tsx` coordena a sele��o e os formul�rios. `CalendarMonth.tsx`, `CalendarDayPanel.tsx` e `CalendarScheduleList.tsx` separam grade, consulta do dia e programa��o mensal. Selecionar um dia consulta a programa��o; os bot�es Novo compromisso e + abrem o cadastro. As setas do teclado, Home e End navegam pelos dias; navegar por um dia adjacente troca o m�s. O bot�o Hoje retorna � data atual de Bras�lia. Datas ocultas, planejamento de ocasi�es, compromissos conclu�dos/cancelados e links de reuni�o continuam acess�veis. Cancelados n�o ocupam a grade/lista principal, mas permanecem no detalhe do dia.

`CalendarEditorDialog.tsx` usa di�logo nativo, conten��o de foco, fechamento por Escape e devolu��o do foco ao acionador. O seletor de data consome Escape antes do di�logo externo. Durante grava��o o di�logo n�o fecha. Ao carregar outro m�s, `AgendaWorkspace` mant�m o calend�rio montado, separa o m�s carregado do solicitado e n�o mostra zeros como se fossem contagens confirmadas. Consulta externa ao banco e l�gica de persist�ncia n�o foram alteradas. Os helpers de calend�rio tratam sele��o entre meses, navega��o por teclado, sobreposi��o mensal com fim exclusivo e continuidade de compromissos noturnos.

Verifica��o visual executada em uma pr�via isolada com componentes e estilos reais, compromissos fict�cios e adaptador de rotas apenas para a pr�via. Foram conferidos desktop, viewport de 390px, aus�ncia de overflow horizontal, di�logo, seletor de data, retorno de foco, setas, troca de m�s e Hoje. N�o foram criados compromissos ou alterados dados no ambiente de produ��o. A pr�via n�o substitui valida��o da sess�o autenticada no site. Sem novas depend�ncias ou migra��o de banco.

### Consulta direta de pedidos e destinos - 25/11/2026

Em **Conferir itens**, o endere�o de entrega � consultado na Shopify ao abrir o pedido. A rota continua limitada aos perfis autorizados, retorna uma resposta sem cache e preserva a confer�ncia caso o endere�o esteja ausente ou indispon�vel. A lista de Pedidos mostra **Sem envio a atender** quando a Shopify sinaliza que o atendimento n�o � necess�rio e nenhuma modalidade de entrega foi registrada.

O bot�o "Refinar consulta" e os assuntos aninhados foram retirados de vendas e do mapa de entregas. `SalesFilterPanel` mostra diretamente Pagamento, Atendimento, Entrega e Categoria, com r�tulos permanentes e sele��o atual vis�vel. A busca textual duplicada por situa��o foi removida; o seletor conserva os estados suportados e s� mostra o estado legado NO_MATCH quando j� selecionado. Recebimentos e reembolsos exibem apenas entrega/categoria, preservando seu escopo financeiro. O per�odo permanece no cabe�alho e n�o � redefinido por Limpar filtros. Mudan�as continuam combinadas, autom�ticas e reiniciam a pagina��o; categoria mant�m o debounce existente.

Destinos usa a mesma apresenta��o para pa�s, UF, entrega, atendimento e busca por local. Selecionar UF mant�m o v�nculo com Brasil; mudar pa�s limpa UF. Chips removem crit�rios individualmente e Limpar filtros remove apenas os crit�rios adicionais. O mapa e os endpoints permanecem iguais. `query-filters.css` organiza os controles em quatro, duas ou uma coluna conforme a largura, sem recortar os menus. Sidebar e categorias de navega��o n�o foram alteradas. Sem novas depend�ncias ou migra��o de banco.

Valida��o: 133 testes, build de produ��o e testes HTTP autenticados com dados isolados, incluindo aus�ncia dos controles financeiros indevidos. Pr�via isolada com os componentes reais verificou combina��o, remo��o individual, limpeza preservando datas, navega��o por teclado e largura de 390px sem overflow horizontal. N�o houve altera��o de dados de produ��o; a sess�o autenticada online n�o foi inspecionada.

### M�dulos comerciais e resumo Shopify - 25/11/2026

A �rea Comercial passa a exibir os m�dulos Vis�o geral, Pedidos, Financeiro, Clientes e Entregas no menu. Pedidos cont�m Lista de pedidos e Atendimento; Financeiro cont�m Recebimentos e Estornos/reembolsos. `commercial-modules.ts` � o contrato compartilhado pelo menu e pelas op��es internas. As rotinas 2001-2008 preservam seus c�digos e URLs; a busca por nome/c�digo continua encontrando as fun��es internas. O cabe�alho e o item ativo da sidebar permanecem no m�dulo enquanto as op��es internas mudam. O estilo e a geometria da sidebar permanecem os mesmos. N�o h� mais a faixa com cinco destinos comerciais repetida em todas as telas, nem o atalho de Clientes para Entregas no conte�do.

As op��es internas mant�m per�odo, categoria e modalidade compat�veis, descartando pagina��o e cursores. Pagamento e atendimento s�o mantidos entre as vis�es de Pedidos. Cada vis�o financeira aplica seu pr�prio escopo (CASH_FLOW ou REFUNDS) e ignora atendimento, evitando filtro invis�vel herdado. As permiss�es continuam exigidas no servidor; agrupar o menu n�o cria acesso a novas rotinas.

`ShopifySummary.tsx` substitui os antigos blocos do Resumo Shopify: quatro indicadores, gr�fico real de recebido/l�quido, confer�ncia financeira e situa��es da opera��o. A apresenta��o usa azul, grafite, cinza e coral, com contraste pr�prio para os cart�es escuros. O resumo solicita a s�rie di�ria � API existente, na mesma sele��o dos totais. Moedas s�o selecionadas individualmente, sem somar valores entre moedas. N�o exibe varia��o percentual fict�cia ou compara��o sem cobertura. Dias ausentes permanecem desconhecidos fora da janela autom�tica conclu�da, durante importa��o parcial e no dia atual. Totais n�o mudam de defini��o: recebido inclui frete/impostos; l�quido � recebido menos reembolsado; datas s�o as dos pedidos, n�o as dos pagamentos; cancelamento n�o equivale a estorno. Informa��es da importa��o ficam no rodap� e os alertas de dados parciais/diverg�ncias permanecem vis�veis.

Gr�fico, controles e cart�es usam componentes e dados existentes; sem nova depend�ncia, migra��o ou altera��o dos pedidos da Shopify. O agrupamento modular desta entrega se aplica � �rea Comercial; Cat�logo, Estoque, Agenda, An�lises e Sistema conservam suas rotinas atuais.

Na vis�o geral sem crit�rios adicionais, apenas o per�odo e a moeda s�o necess�rios: os filtros detalhados ficam em Pedidos/Financeiro. Links antigos de resumo com situa��o, categoria, modalidade ou atendimento continuam funcionando e mostram os controles aplicados, evitando um indicador filtrado sem indica��o vis�vel.

Valida��o desta entrega: 136 testes de dom�nio, build de produ��o, TypeScript, formata��o e testes HTTP de permiss�es/rotas antigas e dos m�dulos, incluindo resumo com filtros expl�citos e aus�ncia de atendimento oculto nas vis�es financeiras. Pr�via isolada com componentes reais e dados fict�cios conferiu composi��o desktop, contraste do indicador escuro, modos linha/barras, troca recebido/l�quido, contexto e per�odo entre as op��es financeiras e largura de 390px sem overflow. Nenhum pedido ou pagamento foi alterado durante a valida��o visual.

### Identidade visual azul e coral - 25/11/2026

A identidade da gest�o usa a refer�ncia de azul profundo #023661, quase preto #0A0C12, grafite #3F3A42 e cinza #76828E. O laranja da refer�ncia foi adaptado para coral avermelhado #C4473D. Fundos claros e cinzas derivados equilibram o contraste; a paleta dos gr�ficos n�o introduz verde, rosa ou lil�s. `brand.css`, importado ap�s os estilos legados no layout protegido, define os tokens da identidade e os aplica � sidebar, navega��o, cabe�alhos, seletores, agenda e mapa. Os seletores ficam sob `.admin-app.workspace-shell`, preservando os temas dos cat�logos p�blicos e do login.

O Resumo Shopify usa azul profundo no indicador principal, azuis nos gr�ficos e coral nos destaques. `query-filters.css` segue os mesmos azuis. `brand-colors.ts` concentra as cores usadas por SVG/canvas: `chart-style.ts`, legendas financeiras e n�veis do mapa de destinos. O mapa permanece �nico e mant�m as regras de agrupamento/zoom; apenas sua paleta muda. As cores complementam r�tulos e valores, sem substituir nomes de situa��es. N�o h� altera��o de navega��o, c�lculos, filtros, dados, permiss�es ou depend�ncias; sem migra��o.

Valida��o: 136 testes, TypeScript, build, formata��o e testes HTTP do painel passaram. Pr�via isolada com componentes reais verificou os estilos calculados do cart�o principal (azul #023661 com texto branco) e do destaque coral, gr�fico azul em linha/barras e viewport de 390px sem overflow horizontal. Contrastes de branco sobre azul/coral s�o, respectivamente, 12,33:1 e 4,87:1; isso n�o equivale a uma auditoria de contraste de todos os estados do sistema. A verifica��o visual n�o gravou dados.

### Paleta estrita, sem rosa/lil�s/verde - 25/11/2026

A revis�o anterior ainda permitia fundos rosados em estados de reembolso/cancelamento e tons pr�prios em an�lises, calend�rio e �cones sazonais do cat�logo. Esta revis�o elimina esses tons de todos os estilos da gest�o e dos �cones SVG administrativos. Azul #023661, quase preto #0A0C12, grafite #3F3A42, cinza #76828E e coral avermelhado #C4473D passam a ser as refer�ncias. Branco e cinzas neutros comp�em as superf�cies; os azuis derivados ficam nos gr�ficos/sele��es. Fundos de destaque deixam de misturar coral com branco, pois essa mistura gerava rosa. Reembolsos e alertas usam coral s�lido como detalhe sobre fundo neutro. Sucesso/pagamento confirmado usa azul, preservando o r�tulo do estado.

Classes legadas `rose`, `violet`, `green` e `amber` permanecem como identificadores de estados, mas j� n�o definem rosa, lil�s, verde ou amarelo. `brand.css` tamb�m cobre os aliases do CSS administrativo de base, sem alterar login. �cones do cat�logo e de entrega seguem a mesma paleta; fotos de produtos, logotipo e bandeiras preservam suas imagens reais. N�o h� altera��o de filtros, valores, status, permiss�es ou navega��o. Sem depend�ncias ou migra��o.

Valida��o: 136 testes de dom�nio, TypeScript e build de produ��o passaram; testes HTTP conferem rotas e isolamento. A revis�o est�tica cobriu todos os estilos de `styles/admin`, exceto o tema separado de login, e as cores inline dos �cones administrativos. Pr�via isolada confirmou que reembolsos t�m fundo RGB(248,248,248) e cancelamentos RGB(251,251,251), ambos neutros, com detalhes em azul/coral. N�o foram alterados dados ou imagens reais de produtos.

### Padr�es financeiros de gr�ficos - 25/11/2026

O resumo comercial adapta a refer�ncia de fluxo, anel e evolu��o com barras/linha � identidade azul, quase preto, grafite, cinza e coral avermelhado. `FinancialFlowChart` mostra recebido menos reembolsado e l�quido na mesma moeda/filtros. As linhas de fluxo s�o ilustra��o da rela��o financeira; as propor��es est�o no anel e nos percentuais expl�citos. Os valores permanecem os do servidor e os cart�es abrem as respectivas consultas financeiras. N�o s�o apresentados lucro, margem, CAC, metas ou previs�es sem dados que sustentem esses indicadores.

`financialComposition` admite anel somente com base recebida positiva, valores v�lidos e reembolso entre zero e recebido. Sem base, valores inv�lidos, l�quido divergente ou reembolso superior ao recebido, a propor��o n�o � desenhada; as mensagens explicam a situa��o. `SalesTrendChart` ganha op��o combinada no resumo: barras e curva representam o mesmo indicador di�rio, declarado na legenda. Linha/barras isoladas e altern�ncia recebido/l�quido permanecem dispon�veis. As outras telas mant�m a apresenta��o anterior. Dias desconhecidos e valores negativos preservam o tratamento existente.

O fluxo usa SVG decorativo com valores em HTML e links acess�veis. Em celular, as linhas decorativas cedem lugar ao anel e aos valores em blocos leg�veis. Sem novas depend�ncias, altera��o de dados ou migra��o.

Valida��o: 137 testes, TypeScript e build, incluindo composi��o integral, parcial, sem recebimento, reembolso excedente e dados inv�lidos. Pr�via isolada dos componentes reais conferiu desktop e viewport de 390px sem overflow horizontal, presen�a simult�nea de barras e curva no modo combinado, altern�ncia recebido/l�quido e consulta por setas do teclado. Os testes HTTP preservam as rotas/permiss�es do painel; n�o houve altera��o de pedidos ou pagamentos.

### Resumo comercial em bento - 25/11/2026

A composi��o anterior foi substitu�da por uma grade bento de 12 colunas e componentes novos, sem reutilizar `SalesTrendChart` no resumo. `BentoRevenueChart` � o gr�fico principal, agora sobre a base compartilhada de colunas e �reas em fundo grafite; alterna Recebido/L�quido e Dia/Semana, permite consultar valores por ponteiro ou setas e preserva negativos. `BentoComposition` usa an�is conc�ntricos para l�quido e reembolsado sobre o recebido. `BentoActivity` mostra calend�rio de intensidade, com sele��o e valor exato de cada dia. Blocos menores apresentam pedidos pagos, ticket e pend�ncias; blocos intermedi�rios mostram confer�ncia financeira e exce��es. Abaixo de 980px a grade se reorganiza; em celular os gr�ficos ocupam a largura dispon�vel e os indicadores menores ficam em pares.

`bento-series.ts` agrupa semanas por segunda-feira, incluindo mudan�as de ano, e n�o converte dias sem cobertura em zero. Uma semana com algum valor desconhecido permanece sem total completo. O calend�rio diferencia valor zero de aus�ncia de dados e mostra no m�ximo os �ltimos 35 dias da sele��o, com essa limita��o expl�cita no pr�prio bloco; isso n�o altera os totais do per�odo. Moedas continuam separadas. As regras de composi��o financeira e os alertas existentes s�o preservados; n�o h� previs�o, lucro ou compara��o fict�cia.

O antigo painel de fluxo e seus estilos (`FinancialFlowChart`, `financial-patterns.css`, `shopify-summary.css`) foram retirados. `SalesTrendChart` permanece nas telas financeiras, sem mudar o comportamento delas. Sidebar, filtros, endpoints, permiss�es e dados da Shopify n�o foram alterados. Sem novas depend�ncias ou migra��o.

Valida��o: 139 testes, TypeScript e build de produ��o. Os novos testes conferem agrupamento semanal entre anos, totais com dados desconhecidos, valores negativos, alinhamento de calend�rio e janela de 35 dias. Pr�via isolada com componentes reais verificou a grade desktop, sele��o de semana por teclado, leitura do dia no calend�rio e viewport de 390px sem rolagem horizontal. As rotas protegidas e o isolamento permanecem cobertos pelos testes HTTP. Nenhum pedido, pagamento ou produto foi alterado.

A Vis�o Geral inicial tamb�m usa os novos gr�ficos em `BentoPerformance`, alimentados pelo mesmo snapshot comercial j� carregado pelo servidor. O gr�fico antigo de performance foi substitu�do ali; os atalhos de indicadores e os avisos da importa��o permanecem. O calend�rio passa a mostrar valores recebidos por data do pedido, com esse nome expl�cito, sem misturar moedas. O resumo e o in�cio compartilham os mesmos componentes de colunas, composi��o e intensidade.

### Gr�ficos por finalidade - 25/11/2026

Todos os pontos de entrada que exibem gr�ficos na Gest�o compartilham a fam�lia de infogr�ficos: Vis�o Geral e Resumo Shopify, recebimentos e reembolsos, vis�o executiva e relat�rios do Analytics, composi��o do cat�logo e estoque. A sidebar permanece com a estrutura existente. O mapa de entregas continua sendo a visualiza��o geogr�fica �nica, com sua intera��o e paleta j� definidas.

- `InfographicTimeline.tsx`: colunas com marcadores e �rea linear sobre tela grafite, leitura exata por clique/toque e setas, compara��o anterior tracejada quando fornecida. Eixos incluem negativos; zero tem altura zero e lacunas desconhecidas n�o s�o conectadas.
- `InfographicRadial.tsx`: an�is conc�ntricos com base expl�cita, legenda selecion�vel e retorno � base. At� nove an�is; a legenda conserva todos os grupos. Base zero, dados incompletos, negativos ou composi��o financeira divergente desabilitam propor��es.
- `InfographicRanking.tsx`: compara��o por barras com marcadores, valores assinados, pagina��o de seis grupos e participa��o opcional. O denominador considera todos os grupos retornados, sem recalcular a propor��o por p�gina. A interface informa que isso n�o � o universo de toda a fonte. Taxas, m�dias, horas e raz�es n�o recebem participa��o somada.
- `SessionJourney` em `AnalyticsCharts.tsx`: funil de sess�es, carrinho, checkout e compra, com propor��es sobre sess�es. Sequ�ncias inconsistentes da fonte mant�m seus valores e recebem aviso.
- `infographics.css`: acabamento compartilhado e organiza��o bento dos conjuntos financeiro e cat�logo/estoque. `infographic.ts` concentra dom�nios, valida��o de propor��es e paleta derivada azul/grafite/coral. Os gr�ficos 3D decorativos e controles duplicados foram substitu�dos.

`BentoRevenueChart`, `BentoComposition`, `SalesTrendChart`, `RevenueChart`, `InteractiveColumns`, `PartyChart`, `StockOverview` e `FinanceOverview` consomem essa base. O agrupamento Dia/Semana e a distin��o entre dados desconhecidos e zero do Resumo continuam preservados. Fontes, consultas, permiss�es, moedas, filtros, exporta��es e crit�rios financeiros n�o s�o alterados por esta reformula��o. Nenhuma migra��o ou nova depend�ncia � necess�ria.

Valida��o: 141 testes unit�rios, tipos, build e rotas HTTP; pr�via dos gr�ficos com teclado, troca de estilo, participa��o, pagina��o, valores negativos, aus�ncia de dados e largura de celular de 390 px, sem transbordamento horizontal. Dados da pr�via s�o fict�cios e n�o integram o c�digo de produ��o.

A confer�ncia online tamb�m removeu o limite legado de 740 px da se��o de recebimentos: o gr�fico financeiro usa toda a largura do m�dulo, sem moldura externa duplicada. Havendo v�rias moedas, cada gr�fico continua separado e a grade adapta o n�mero de colunas � largura dispon�vel.

### Geometria da refer�ncia de infogr�ficos - 25/11/2026

A segunda revis�o segue mais de perto a linguagem visual da refer�ncia enviada: fundo grafite pontilhado, divis�rias finas, �cones centrais, r�tulos com linhas de chamada e gr�ficos em SVG pr�prios. A estrutura da sidebar e a paleta azul/grafite/coral permanecem. O novo `reference-charts.css`, ap�s a base de gr�ficos, controla a apresenta��o compacta; n�o altera cat�logos p�blicos nem login.

`InfographicRadial` oferece tr�s desenhos: leque de setores de �ngulo constante e �rea proporcional ao valor para categorias, c�rculos segmentados para composi��o financeira e arcos espessos sobrepostos para estoque. �cones e r�tulos s�o decorativos ou descritivos; percentuais s�o calculados da base informada. A sele��o por clique ou teclado preserva os links para os produtos da categoria e os filtros de estoque. Valores negativos, base zero e dados incompletos continuam sem propor��o artificial.

`InfographicPeaks` compara at� seis grupos por p�gina com tri�ngulos de base constante e altura proporcional ao valor. A escala � definida sobre todos os grupos retornados, permanecendo constante entre p�ginas; o leque tamb�m mant�m o mesmo m�ximo. `reference-geometry.ts` concentra o desenho dos setores, a escala por �rea dos leques e os picos assinados. Os testes verificam proporcionalidade de �rea, setores pequenos e de 360 graus, zero e negativos.

`InfographicJourney` desenha as etapas de convers�o em arcos sobrepostos com a mesma base de sess�es. As etapas n�o s�o somadas nem tratadas como fatias exclusivas; valores inconsistentes preservam os n�meros e recebem aviso.

A evolu��o temporal agora abre em picos triangulares, com op��o de colunas e �rea, mantendo as datas, agrupamento semanal quando dispon�vel e as lacunas desconhecidas. O valor inicial destacado � o maior valor real da s�rie, identificado pela data; a sele��o passa a mostrar o dia consultado. O calend�rio de intensidade conserva seus dados e passa a usar marcadores circulares. A composi��o bento do Resumo e da Vis�o Geral usa os novos desenhos. A mudan�a n�o cria dados, depend�ncias ou migra��es.

Verifica��o: 143 testes unit�rios, TypeScript, formata��o, build e testes HTTP; pr�via desktop e largura de celular de 390 px sem rolagem horizontal, sele��o dos setores, pagina��o, consulta dos picos por teclado, estados sem base e dados ausentes. As figuras de teste usam dados fict�cios fora do reposit�rio.

### Miniaturas nos pedidos e identifica��o de entregas - 26/11/2026

A lista de pedidos recentes, recebimentos e reembolsos passa a apresentar uma coluna Produtos com at� tr�s fotos por pedido, o primeiro t�tulo, quantidade de itens e unidades originais. Pedidos com mais itens mostram +N; o detalhamento completo continua em Conferir itens. Sem itens importados h� um aviso, e fotos indispon�veis usam o fallback existente de `ProductThumbnail`.

`order-previews.ts` l� apenas os oito pedidos da p�gina e no m�ximo tr�s linhas de cada um, com contagens calculadas sobre todos os itens originais. As fotos usam o registro do pedido e o cat�logo ativo da mesma loja, por ID exato de variante/produto. A imagem hist�rica continua como alternativa. O resultado fica em `orderPreviews`, separado dos dados financeiros e da pagina��o dos pedidos. Uma consulta opcional � Shopify para fotos ausentes ocorre ap�s liberar a conex�o do banco, com timeout e fallback; falha de foto n�o impede abrir a lista. N�o h� migra��o ou mudan�a de pedidos/valores.

`OrderProductPreview.tsx` apresenta as miniaturas e t�tulos. `order-media.css` adapta a coluna a telas estreitas com a rolagem da tabela j� existente. `DeliveryMark.tsx` diferencia os ve�culos por cores: Sedex amarelo/azul, PAC azul, Jadlog vermelho e motoboy coral com caixa dourada; a loja de retirada tem toldo dourado. As cores se restringem �s ilustra��es; r�tulos e classifica��o de entrega s�o preservados.

O teste das miniaturas verifica limite de tr�s, total original dos itens, sele��o somente dos pedidos solicitados, fallback hist�rico e isolamento entre lojas mesmo com IDs iguais. Valida��o: 144 testes unit�rios, tipos, formata��o, build e rotas HTTP passaram. A pr�via verifica miniaturas, fallback de imagem e largura de 390 px sem transbordamento horizontal da p�gina.

### Organiza��o das consultas � 26/11/2026

A barra local separa a��es da rotina dos atalhos gerais. Per�odo, atualiza��o de pedidos e filtros ficam no conte�do. "Filtrar" abre e recolhe os crit�rios no fluxo da p�gina; Escape recolhe a �rea e devolve o foco ao bot�o, sem fechar seletores que trataram a tecla. Os controles comerciais passaram depois � disposi��o compacta descrita na se��o seguinte.

Na lista de pedidos, "Conferir itens" aparece na coluna Pedido, abaixo do n�mero e da data, seguindo o padr�o financeiro. A coluna de entrega mostra somente modalidade, frete e atendimento. Fotos dos produtos, �cones coloridos, pagina��o e janelas de confer�ncia mant�m seu funcionamento.

### Filtros comerciais e per�odo � 26/11/2026

Nos m�dulos de Pedidos, Financeiro e Vis�o geral comercial, os crit�rios da consulta ficam diretamente vis�veis no topo do conte�do, sem bot�o expans�vel. Pagamento, atendimento, entrega e categoria ocupam uma linha compacta; o Financeiro mant�m somente os crit�rios compat�veis com o m�dulo. Logo abaixo, as op��es internas ficam � esquerda e o calend�rio � direita da mesma faixa. A atualiza��o de pedidos, quando dispon�vel, acompanha o per�odo. Em telas estreitas, os campos se reorganizam e o per�odo passa � linha seguinte sem encobrir as abas. Os chips aparecem apenas quando existem crit�rios adicionais, mantendo a limpeza individual e geral e preservando o per�odo. As demais rotinas mant�m sua barra de consulta.

O cabe�alho global mant�m somente a identifica��o da tela e o controle da navega��o. Os atalhos da direita (sincroniza��o, cat�logo p�blico e perfil) foram removidos. Sincroniza��es, Cat�logos e Minha conta continuam acess�veis nas rotinas do menu, e o encerramento da sess�o permanece no �cone da base da barra azul. A renderiza��o do cabe�alho deixa de consultar a configura��o do cat�logo e as solicita��es de recupera��o apenas para compor esses atalhos.

### Posi��o dos filtros na barra do sistema � 26/11/2026

Pagamento, Atendimento, Entrega e Categoria ficam na barra global superior, ao lado da identifica��o da rotina, no espa�o liberado pela remo��o dos atalhos da direita. O conte�do deixa de ter um cart�o de filtros acima das abas. O calend�rio permanece � direita das op��es internas do m�dulo. Os crit�rios continuam controlados pelo estado da consulta; trocar ou limpar um filtro preserva o per�odo. O bot�o de limpeza geral permanece acess�vel na barra. Em larguras menores, os campos se reorganizam na pr�pria barra sem encobrir a navega��o.

### Categorias de filtros no cabe�alho � 26/11/2026

As op��es ficam recolhidas em categorias clic�veis no cabe�alho, sem cart�es de filtros no conte�do. Pedidos e Financeiro usam os crit�rios aplic�veis ao m�dulo; Produtos, Ofertas e Estoque t�m Categoria, Marca e Estoque. Em Entregas, o grupo Destinos re�ne os crit�rios geogr�ficos e operacionais. Clientes, An�lises, Hist�rico de altera��es, Cat�logos, Imagens e Checkouts mant�m per�odo, busca ou filtros no cabe�alho, conforme a rotina. O calend�rio de Pedidos e Financeiro continua junto �s abas internas.

Os campos de formul�rios GET permanecem no formul�rio original: apenas os bot�es dos grupos s�o movidos. Os pain�is usam popovers ancorados no bot�o, com Escape, fechamento ao clicar fora, foco de entrada e limites da tela. Menus de sele��o mant�m navega��o por teclado e sinalizam crit�rios ativos. Exporta��es e pesquisas �nicas s�o preservadas.

### Pagina��o numerada � 07/12/2026

As listas usam o componente compartilhado TablePagination: n�meros de p�gina, primeira/�ltima p�gina, retic�ncias para intervalos extensos, p�gina atual destacada, total e acesso direto por "Ir para". As setas s�o atalhos complementares. A navega��o preserva filtros, busca, ordena��o e pagina��es independentes (por exemplo, o ranking e os pedidos do cliente). Ao alterar filtros, as listas reiniciam sua pagina��o; p�ginas que deixaram de existir s�o limitadas ao �ltimo resultado v�lido.

O padr�o cobre produtos, ofertas, estoque, pedidos, financeiro, prioridades, clientes e suas compras, hist�rico, imagens, produtos vendidos, destinos, relat�rios, fornecedores, notas, grupos de gr�ficos e listas de produtos/categorias dos cat�logos. Pedidos e Financeiro passam a consultar p�ginas num�ricas diretamente no PostgreSQL, com total sob os mesmos filtros e ordena��o est�vel por data e ID. A API preserva o cursor anterior por compatibilidade e oferece orderPage; n�o � necess�rio percorrer p�ginas intermedi�rias. Imagens retornam contagem e total de p�ginas do conjunto filtrado. N�o h� migra��o de banco.

Checkouts utilizam um �ndice leve de cursores da Shopify para permitir acesso por n�mero. O �ndice armazena somente as fronteiras de p�ginas e a contagem, usa uma janela de leitura por minuto e cache de at� 60 segundos; o frete � consultado somente para os 25 itens da p�gina escolhida. Os detalhes preservam o per�odo e a p�gina da lista.

O acesso direto valida n�meros inteiros dentro do total, tem r�tulos acess�veis, funciona por Enter e fica desabilitado durante o carregamento. Seu campo n�o participa do formul�rio de filtros, evitando que digitar uma p�gina reinicie a consulta.

Na valida��o da entrega, a auditoria de depend�ncias exigiu atualizar somente `cross-spawn` (7.1.2) e `ws` (8.23.1) no lockfile, sem alterar as depend�ncias diretas. Os controles compactos tamb�m mant�m largura fixa para caber na navega��o de categorias.

### Contraste da pagina��o � 07/12/2026

A p�gina atual usa fundo azul suave e n�mero azul escuro. Os bot�es numerados n�o herdam mais a classe gen�rica `admin-button`, evitando que o tema global sobrescreva o contraste do n�mero e as dimens�es do controle. Navega��o, filtros e totais permanecem com o mesmo comportamento.

### Explorador de entregas � 07/12/2026

O mapa de entregas passa a usar um painel �nico, com cartografia vetorial clara em azul, contornos de pa�ses e marcadores municipais agrupados conforme o zoom. Substitui o visual pontilhado e a lista de destaques separada. N�o h� requisi��es para provedores de mapas nem envio de endere�os a terceiros; a base Natural Earth e as coordenadas municipais existentes continuam locais.

O gestor pode arrastar, ampliar/reduzir, reenquadrar destinos, expandir o painel e alternar entre pedidos e unidades. Clicar em um pa�s aplica o filtro geogr�fico existente; clicar em agrupamentos aproxima; selecionar uma cidade pela lista ou pelo ponto destaca sua posi��o e abre um resumo de pedidos e unidades. A lista tem busca local sem distin��o de acentos, ordena��o pelo indicador e pagina��o numerada. Cidades sem coordenadas permanecem contabilizadas e acess�veis, com indica��o expl�cita de que n�o possuem ponto.

Os filtros e per�odo continuam no topo do sistema. Durante uma nova consulta, o mapa anterior fica identificado como atualizando; falhas limpam os resultados e exibem o aviso de erro. Retiradas permanecem fora do mapa e atendimento conclu�do n�o � tratado como comprova��o de entrega. A localiza��o � aproximada por cidade, sem precis�o de endere�o ou rotas de ve�culos.

Valida��o inclui busca por nome/UF, independ�ncia entre munic�pios hom�nimos, ordena��o por indicador e conserva��o das quantidades durante agrupamento e separa��o pelo zoom.

### Mapa detalhado com MapLibre � 07/12/2026

A implementa��o vetorial simplificada foi substitu�da por **MapLibre GL JS 6.21**, com a base clara Positron do OpenFreeMap. Ruas, bairros, nomes das localidades e limites passam a acompanhar o n�vel de zoom. A paleta da base � suavizada em azul/cinza; marcadores de pedidos/unidades continuam azuis, com destino selecionado em vermelho queimado. Dados de pedidos permanecem no navegador: os provedores recebem somente as requisi��es da cartografia de fundo, sem nomes de clientes, identificadores de pedidos ou endere�os individuais.

O worker do MapLibre � servido pelo pr�prio projeto, no caminho versionado `/vendor/maplibre/<vers�o>/maplibre-gl-worker.mjs`. `scripts/prepare-maplibre.mjs`, executado automaticamente nos hooks `predev` e `prebuild`, copia o worker e a licen�a da depend�ncia instalada. A pasta gerada � ignorada pelo Git; n�o h� worker carregado por CDN. A verifica��o HTTP confirma que o worker est� publicado com conte�do JavaScript e vers�o compat�vel.

O painel foi refinado com lista lateral de leitura mais confort�vel e resumo do destino abaixo do mapa, sem encobrir os pontos. Selecionar um marcador sincroniza tamb�m a p�gina da lista, inclusive quando h� busca local ativa. O painel expandido controla foco, fecha com Escape, restaura o foco e bloqueia a rolagem da p�gina ao fundo. Gestos cooperativos no mapa vetorial evitam capturar a rolagem normal da tela.

**Compatibilidade:** quando a inicializa��o informa aus�ncia de WebGL2, o sistema usa automaticamente Leaflet com tiles padr�o do OpenStreetMap, carregados somente para a �rea vis�vel, sem prefetch nem download offline, com cache normal do navegador e atribui��o vis�vel. Esse modo mant�m zoom, busca, agrupamentos, sele��o e expans�o do mesmo painel. Erros de rede mostram aviso e op��o de tentar novamente, preservando a consulta na lista. Atribui��es dos fornecedores permanecem vis�veis.

A localiza��o continua municipal e aproximada: ampliar o mapa n�o representa precis�o de endere�o, rastreamento ao vivo ou c�lculo de rota. A valida��o visual no navegador de testes cobre o modo de compatibilidade, pois esse ambiente n�o oferece WebGL2; a renderiza��o vetorial requer valida��o adicional em navegador com suporte gr�fico. Os testes de compila��o e do worker cobrem a distribui��o local do MapLibre.

A base Positron e as camadas de pa�ses, filtros e paleta foram validadas contra o esquema de estilos MapLibre. O layout tamb�m usa consultas de tamanho do pr�prio painel para reorganizar mapa e lista quando a sidebar reduz a largura dispon�vel, mesmo em telas de desktop.


### Estoque por loja - ficha e apresenta��o � 09/12/2026

A rotina 4002 foi reorganizada com indicadores de c�digos distintos e posi��es, fotos, filiais identificadas por cor, filtros por categoria no cabe�alho, uma busca na tabela, pagina��o de oito posi��es e ficha central acess�vel por teclado. A ficha preserva descri��o completa, identifica��o, NCM cadastrado, refer�ncia, embalagem, marca/departamento/se��o/fornecedor (nome e c�digo quando acess�veis), pesos e fator cadastrado e compara��o do produto entre as filiais da leitura. N�o soma quantidades com unidades diferentes e n�o deduz estoque dispon�vel para venda. A configura��o do conector fica recolhida durante o uso operacional.

O operador confirmou que o SKU Shopify � o CODPROD WinThor. Fotos usam exclusivamente SKU exatamente igual ao c�digo, �nico na publica��o ativa do cat�logo. SKUs duplicados, sem foto ou sem correspond�ncia mant�m indica��o expl�cita, sem atribuir imagens por t�tulo, sem usar outra publica��o e sem acessar caminhos de arquivos do computador. As fotos s�o identificadas como provenientes do cat�logo digital; os demais dados v�m do cadastro consultado do Oracle.

O conector 1.1.0 detecta as colunas dispon�veis em ALL_TAB_COLUMNS e acrescenta somente consultas opcionais permitidas. NCM vem de PCPRODUT.NBM; situa��o fora de linha segue a marca��o de OBS2. QTBLOQUEADA � apresentado como quantidade bloqueada, e BLOQUEIO como marca��o cadastral quando esse campo est� dispon�vel; esses estados n�o s�o confundidos com saldo positivo/zero, com outras regras comerciais ou com reserva. DTEXCLUSAO mant�m os produtos exclu�dos vis�veis e identificados. Os filtros s�o expl�citos e nunca removem esses produtos da carga. As consultas a nomes de PCMARCA, PCDEPTO, PCSECAO e PCFORNEC exigem colunas vis�veis e correspond�ncia �nica. Valores n�o consultados s�o distinguidos dos valores vazios. As informa��es adicionais exigem nova leitura com o conector 1.1.0; fotos do cat�logo podem aparecer com a vers�o anterior.

Fotos com falha no redimensionamento tentam o arquivo original, inclusive quando a falha ocorre antes da hidrata��o da p�gina. A ficha ocupa a largura completa no celular e mant�m rolagem interna para consultar os saldos por filial sem cortar os campos.

A migra��o aditiva 2026-12-09-winthor-product-details-v1 altera apenas o PostgreSQL da Gest�o Comercial, acrescentando atributos e cobertura de campos por leitura; preserva os snapshots existentes e o protocolo das vers�es anteriores do conector. Atualizar somente core.mjs e connector.mjs, mantendo config.json, segredos.json e depend�ncias. Nenhuma inclus�o, altera��o, exclus�o ou configura��o � executada no WinThor/Oracle. A primeira carga real de estoque foi conclu�da pelo operador (98.790 posi��es em tr�s filiais); a nova cobertura cadastral e os bloqueios ainda precisam ser conferidos ap�s a atualiza��o local.

Refer�ncias de leitura: [campo NBM/NCM](https://centraldeatendimento.totvs.com/hc/pt-br/articles/56845184007315) e [OBS2 e DTEXCLUSAO](https://centraldeatendimento.totvs.com/hc/pt-br/articles/56865170468115), conforme documenta��o TOTVS. N�o se aplicam os procedimentos de altera��o sugeridos nesses artigos; a integra��o usa somente consulta.


## Padr�o ERP e administra��o - 09/12/2026

O usu�rio solicitou a reformula��o de todo o sistema com identidade �nica: azul cobalto (#214bc4), vermelho Pitter Pan, amarelo, cinza escuro e gelo. A navega��o usa cinza escuro; a��es/sele��es, cobalto; aten��o, amarelo; bloqueios/falhas, vermelho. Fundos e tabelas preservam contraste, r�tulos e dados exatos. Tokens de gr�ficos, formul�rios, filtros de categoria no cabe�alho, tabelas, pagina��o e cart�es seguem essa identidade. Valores ativos dos filtros ficam vis�veis; os popovers t�m cabe�alho, fechamento e navega��o por teclado. A rotina 4002 recebe o mesmo acabamento, incluindo marcas de restri��o nas linhas e indicadores por cor e texto.

Administra��o (Admin) concentra sincroniza��o e diagn�sticos Shopify (7001), equipe (7002), configura��es (7003), imagens do cat�logo (3005, com ID e endere�o preservados) e integra��o WinThor (nova rotina 7004). Chave, download, instala��o e manuten��o saem da rotina 4002 e ficam em /gestor/administracao/winthor/. A tela do estoque mant�m dados operacionais e estado da �ltima leitura, sem configura��o t�cnica. Reprocessamento de eventos e confer�ncia de transa��es ficam em Sincroniza��es, com prote��o de administrador tamb�m nos endpoints; GET de movimenta��es continua liberado para os gestores. Atalhos t�cnicos ficam ocultos para os demais perfis. Gerente de Compras mant�m a equival�ncia operacional com Gestor. Nenhuma conta ou permiss�o armazenada � alterada.

Esta mudan�a � do aplicativo web: n�o altera os arquivos do conector 1.1.0, as consultas Oracle, o WinThor, a Shopify nem o contrato da integra��o. O kit j� instalado continua funcionando. N�o h� migra��o de banco nesta entrega. Testes incluem a navega��o por perfis e acesso direto �s p�ginas e APIs, al�m de capturas sint�ticas de computador/celular para revis�o do padr�o visual.

A revis�o visual inclui largura de leitura dos avisos no celular e abas completas da vis�o geral. As miniaturas da listagem usam o componente compartilhado com recupera��o do arquivo original e placeholder, incluindo falhas ocorridas antes da hidrata��o; imagens ausentes n�o deixam o �cone quebrado do navegador. A pagina��o p�blica mant�m sua apresenta��o, com a identidade cobalto aplicada apenas no escopo da Gest�o.


## Repagina��o integral do ERP - proposta aprovada em 09/12/2026

O usu�rio aprovou o conceito com contadores dentro de filtros, menu �nico e liberdade de paleta. A navega��o passa a ser uma �rvore lateral compacta por �rea, com c�digos permanentes, busca por nome/c�digo, Enter para resultado �nico, Ctrl/Cmd+K e controle acess�vel no celular. Os filtros passam para a barra da pr�pria rotina, abaixo do t�tulo. Administra��o e os perfis continuam com a mesma separa��o e prote��o no servidor.

A paleta sem�ntica usa �ndigo para sele��o, verde/teal para confirmado, �mbar para aten��o, vermelho para bloqueios, violeta e azul para categorias/s�ries, sobre superf�cies neutras. Listagens trocam cart�es de totais por filtros com contadores. Quantidades de produtos, posi��es de estoque e valores monet�rios n�o s�o confundidos: dados que n�o representam um filtro ficam em uma faixa compacta ou na legenda do gr�fico. Produtos/ofertas/estoque Shopify passam a oito registros por p�gina; os filtros de estoque contam a mesma busca/categoria/marca, antes do crit�rio de saldo. Qualidade cadastral conta no escopo da busca e permite ocorr�ncias sobrepostas. Altera��es preservam o per�odo ao filtrar tipos.

WinThor 4002 agrupa a listagem por produto, com as filiais em colunas e at� oito c�digos por p�gina. A pagina��o conta c�digos distintos; o total de posi��es � identificado � parte. Um saldo ausente na origem permanece N�o informado; uma posi��o inexistente permanece N�o importado. Nunca s�o convertidos em zero. Os filtros selecionam os produtos e a matriz preserva a compara��o das filiais. As restri��es consideram as filiais exibidas, sem alterar atributos de origem; a ficha mant�m a quantidade bloqueada por filial e os valores exatos. Fotos continuam vinculadas por SKU �nico da publica��o ativa.

Gr�ficos financeiros permitem escolher linha ou colunas, comparar o per�odo anterior quando dispon�vel, navegar por teclado e consultar os valores em tabela. Lacunas n�o s�o conectadas nem tratadas como zero; linhas sem suaviza��o preservam os pontos reais. Rankings usam barras horizontais com nomes, valores e oito grupos por p�gina, escala comum entre p�ginas e percentuais sobre todos os grupos retornados. Distribui��es inv�lidas/desconhecidas n�o oferecem participa��o. Indicadores financeiros mant�m moeda, per�odo e metodologia. O calend�rio decorativo repetido do painel financeiro d� lugar � leitura temporal principal.

Sem nova depend�ncia, migra��o de banco, altera��o de conta ou substitui��o do conector. Nenhuma escrita ou modifica��o no WinThor/Oracle ou na Shopify; esta entrega altera apresenta��o e consultas ao PostgreSQL local da Gest�o. A vers�o 1.1.0 instalada continua em opera��o. As valida��es abrangem filtros/pagina��o, matriz de filiais, navega��o, acessos por perfil, gr�ficos e capturas sint�ticas em computador e celular.
# Executor da sincroniza��o em servidor pr�prio (17/12/2026)

Na Vercel, a rotina 7001 usa o executor gerenciado do Workflow SDK. Na instala��o
do `srv-a01`, a mesma rotina precisa do Postgres World e de um worker iniciado
com o Next.js. `WORKFLOW_TARGET_WORLD=@workflow/world-postgres` no `.env`
ativa o worker, usando `DATABASE_URL` como conex�o padr�o. Antes de reiniciar,
execute `npm run workflow:setup` para criar a fila no banco. O procedimento
completo est� em [SINCRONIZACAO-SERVIDOR.md](SINCRONIZACAO-SERVIDOR.md).

Sincroniza��es sem progresso por 30 minutos s�o encerradas com falha para
permitir nova tentativa; a publica��o anterior do cat�logo permanece ativa.
O servidor recusa novas sincroniza��es em produ��o sem o executor configurado.
