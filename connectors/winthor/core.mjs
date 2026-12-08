export const MANAGEMENT_ORIGIN = "https://pitterpangestaocomercial.vercel.app";
export function identifier(value) {
  if (!/^[A-Z][A-Z0-9_$#]{0,29}$/.test(value))
    throw new Error("Proprietario das tabelas invalido.");
  return value;
}
export function selectedBranches(branches) {
  if (!Array.isArray(branches) || !branches.length || branches.length > 100)
    throw new Error("Selecione de 1 a 100 filiais.");
  if (
    branches.some(
      (b) =>
        !b ||
        !/^[A-Za-z0-9._-]{1,40}$/.test(b.code) ||
        typeof b.name !== "string" ||
        !b.name.trim() ||
        b.name.length > 120,
    ) ||
    new Set(branches.map((b) => b.code)).size !== branches.length
  )
    throw new Error("Selecao de filiais invalida.");
  return branches;
}
export function quantity(value) {
  if (
    typeof value !== "string" ||
    !/^[-]?(?:\d{1,15}(?:\.\d{1,6})?|\.\d{1,6})$/.test(value)
  )
    throw new Error(
      "Quantidade ausente ou fora da precisao suportada. A leitura nao foi publicada.",
    );
  return value.replace(/^(-?)\./, "$10.");
}
export function schemaColumns(rows) {
  const found = new Set(rows.map((r) => `${r.TABLE_NAME}.${r.COLUMN_NAME}`));
  const required = [
    "PCEST.CODFILIAL",
    "PCEST.CODPROD",
    "PCEST.QTESTGER",
    "PCPRODUT.CODPROD",
    "PCPRODUT.DESCRICAO",
  ];
  if (required.some((column) => !found.has(column)))
    throw new Error(
      "SCHEMA: Faltam tabelas, colunas ou permissao SELECT em PCEST e PCPRODUT. Solicite a conferencia ao responsavel pelo Oracle.",
    );
  return found;
}
export function stockQuery(owner, found, branches) {
  identifier(owner);
  selectedBranches(branches);
  const optional = (table, column, alias) =>
    found.has(`${table}.${column}`) ? `${alias}.${column}` : "NULL";
  const numeric = (value) =>
    `TO_CHAR(${value},'TM9','NLS_NUMERIC_CHARACTERS=''.,''')`;
  return `SELECT CAST(e.CODFILIAL AS VARCHAR2(40)) AS BRANCH, CAST(e.CODPROD AS VARCHAR2(40)) AS PRODUCT,
    p.DESCRICAO AS NAME, ${optional("PCPRODUT", "CODAUXILIAR", "p")} AS BARCODE,
    ${optional("PCPRODUT", "UNIDADE", "p")} AS UNIT,
    ${numeric("e.QTESTGER")} AS BALANCE, ${found.has("PCEST.QTRESERV") ? numeric("e.QTRESERV") : "NULL"} AS RESERVED
    FROM ${owner}.PCEST e LEFT JOIN ${owner}.PCPRODUT p ON p.CODPROD=e.CODPROD
    WHERE e.CODFILIAL IN (${branches.map((_, i) => `:branch${i}`).join(",")})
    ORDER BY e.CODFILIAL,e.CODPROD`;
}
export function normalizeRow(row) {
  const branch = String(row.BRANCH ?? "").trim(),
    product = String(row.PRODUCT ?? "").trim();
  if (
    !/^[A-Za-z0-9._-]{1,40}$/.test(branch) ||
    !/^[A-Za-z0-9._-]{1,40}$/.test(product)
  )
    throw new Error("Codigo de filial ou produto invalido.");
  const name = String(row.NAME ?? "").trim();
  if (!name || name.length > 240)
    throw new Error("Descricao ausente ou maior que o limite suportado.");
  const barcode = String(row.BARCODE ?? "").trim(),
    unit = String(row.UNIT ?? "").trim();
  if (barcode.length > 80 || unit.length > 20)
    throw new Error("Codigo de barras ou unidade fora do limite.");
  return {
    branch,
    product,
    name,
    barcode,
    unit,
    balance: quantity(row.BALANCE),
    reserved: row.RESERVED == null ? null : quantity(row.RESERVED),
  };
}
export async function postStock(
  token,
  body,
  fetcher = fetch,
  wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
) {
  if (!/^[a-f0-9]{64}$/.test(token ?? ""))
    throw new Error("Chave do conector ausente ou invalida.");
  for (let attempt = 0; attempt < 4; attempt++) {
    let response;
    try {
      response = await fetcher(
        `${MANAGEMENT_ORIGIN}/api/integrations/winthor/stock/`,
        {
          method: "POST",
          redirect: "error",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(30000),
        },
      );
    } catch {
      if (attempt === 3)
        throw new Error(
          "Sem resposta da Gestao Comercial. Verifique a internet e a disponibilidade do sistema.",
        );
      await wait(1000 * (attempt + 1));
      continue;
    }
    const result = await response.json().catch(() => ({}));
    if (response.ok) return result;
    if (response.status !== 429 && response.status < 500)
      throw new Error(
        result.error || `Solicitacao recusada (${response.status}).`,
      );
    if (attempt === 3)
      throw new Error(
        "A Gestao Comercial esta temporariamente indisponivel. Nenhuma leitura incompleta sera publicada.",
      );
    await wait(1000 * (attempt + 1));
  }
}
