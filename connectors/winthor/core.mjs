import { Buffer } from "node:buffer";
export const CONNECTOR_VERSION = "1.1.0";
export const productFields = {
  ncm: ["NBM", "NCM"],
  reference: ["CODFAB", "REFERENCE"],
  packaging: ["EMBALAGEM", "PACKAGING"],
  brandCode: ["CODMARCA", "BRAND_CODE"],
  departmentCode: ["CODEPTO", "DEPARTMENT_CODE"],
  sectionCode: ["CODSEC", "SECTION_CODE"],
  supplierCode: ["CODFORNEC", "SUPPLIER_CODE"],
  observation: ["OBS2", "OBSERVATION"],
  blockedFlag: ["BLOQUEIO", "BLOCKED_FLAG"],
  grossWeight: ["PESOBRUTO", "GROSS_WEIGHT"],
  netWeight: ["PESOLIQ", "NET_WEIGHT"],
  unitsPerCase: ["QTUNITCX", "UNITS_PER_CASE"],
};
export const productLookups = {
  brand: ["PCMARCA", "CODMARCA", "MARCA", "CODMARCA", "BRAND"],
  department: ["PCDEPTO", "CODEPTO", "DESCRICAO", "CODEPTO", "DEPARTMENT"],
  section: ["PCSECAO", "CODSEC", "DESCRICAO", "CODSEC", "SECTION"],
  supplier: ["PCFORNEC", "CODFORNEC", "FORNECEDOR", "CODFORNEC", "SUPPLIER"],
};
const lookupAvailable = (found, [table, key, label, foreign]) =>
  found.has(`PCPRODUT.${foreign}`) &&
  found.has(`${table}.${key}`) &&
  found.has(`${table}.${label}`);
export function availableProductFields(found) {
  return [
    ...Object.entries(productFields)
      .filter(([, [column]]) => found.has(`PCPRODUT.${column}`))
      .map(([key]) => key),
    ...Object.entries(productLookups)
      .filter(([, entry]) => lookupAvailable(found, entry))
      .map(([key]) => key),
    ...(found.has("PCEST.QTBLOQUEADA") ? ["blockedQuantity"] : []),
    ...(found.has("PCPRODUT.DTEXCLUSAO") ? ["excludedAt"] : []),
  ];
}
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
  if (value === null) return null;
  const invalid = () =>
    new Error(
      "Quantidade invalida ou fora do intervalo suportado. A leitura nao foi publicada.",
    );
  if (typeof value !== "string" || value.length > 512) throw invalid();
  const match =
    /^([+-]?)(?:(\d+)(?:\.(\d*))?|\.(\d+))(?:[eE]([+-]?\d{1,3}))?$/.exec(
      value.trim(),
    );
  if (!match) throw invalid();
  const integer = match[2] ?? "0";
  const fraction = match[3] ?? match[4] ?? "";
  const digits = integer + fraction;
  // Only the small, bounded exponent is converted to a JS number.
  // The quantity itself is expanded as text without floating-point arithmetic.
  const point = integer.length + Number(match[5] ?? "0");
  let expanded;
  if (point <= 0) expanded = `0.${"0".repeat(-point)}${digits}`;
  else if (point >= digits.length)
    expanded = digits + "0".repeat(point - digits.length);
  else expanded = `${digits.slice(0, point)}.${digits.slice(point)}`;
  let [whole, decimal = ""] = expanded.split(".");
  whole = whole.replace(/^0+(?=\d)/, "");
  decimal = decimal.replace(/0+$/, "");
  if (whole.length > 126 || decimal.length > 130) throw invalid();
  const normalized = whole + (decimal ? `.${decimal}` : "");
  return match[1] === "-" && normalized !== "0" ? `-${normalized}` : normalized;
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
  const extras = [
    `${found.has("PCEST.QTBLOQUEADA") ? numeric("e.QTBLOQUEADA") : "NULL"} AS BLOCKED_QUANTITY`,
    `${found.has("PCPRODUT.DTEXCLUSAO") ? "TO_CHAR(p.DTEXCLUSAO,'YYYY-MM-DD')" : "NULL"} AS EXCLUDED_AT`,
    ...Object.values(productFields).map(
      ([column, alias]) => `${optional("PCPRODUT", column, "p")} AS "${alias}"`,
    ),
    ...Object.values(productLookups).map((entry) => {
      const [table, key, label, foreign, alias] = entry;
      return `${lookupAvailable(found, entry) ? `(SELECT CASE WHEN COUNT(*)=1 THEN MIN(d.${label}) END FROM ${owner}.${table} d WHERE d.${key}=p.${foreign})` : "NULL"} AS "${alias}"`;
    }),
  ];
  return `SELECT CAST(e.CODFILIAL AS VARCHAR2(40)) AS BRANCH, CAST(e.CODPROD AS VARCHAR2(40)) AS PRODUCT,
    p.DESCRICAO AS NAME, ${optional("PCPRODUT", "CODAUXILIAR", "p")} AS BARCODE,
    ${optional("PCPRODUT", "UNIDADE", "p")} AS UNIT,
    ${numeric("e.QTESTGER")} AS BALANCE, ${found.has("PCEST.QTRESERV") ? numeric("e.QTRESERV") : "NULL"} AS RESERVED,
    ${extras.join(",\n    ")}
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
  const context = `Filial ${branch}, produto ${product}: `;
  if (name.length > 32767)
    throw new Error(`${context}descricao excede 32767 caracteres.`);
  const barcode = String(row.BARCODE ?? "").trim(),
    unit = String(row.UNIT ?? "").trim();
  if (barcode.length > 80 || unit.length > 20)
    throw new Error(`${context}codigo de barras ou unidade fora do limite.`);
  const amount = (field, source) => {
    try {
      return quantity(row[field]);
    } catch (error) {
      throw new Error(`${context}${source}: ${error.message}`);
    }
  };
  const balance = amount("BALANCE", "QTESTGER");
  const reserved = row.RESERVED == null ? null : amount("RESERVED", "QTRESERV");
  const attributes = Object.fromEntries(
    [
      ...Object.entries(productFields).map(([key, [, alias]]) => [key, alias]),
      ...Object.entries(productLookups).map(([key, entry]) => [key, entry[4]]),
    ].map(([key, alias]) => [
      key,
      row[alias] == null ? null : String(row[alias]).trim() || null,
    ]),
  );
  attributes.blockedQuantity =
    row.BLOCKED_QUANTITY == null
      ? null
      : amount("BLOCKED_QUANTITY", "QTBLOQUEADA");
  attributes.excludedAt =
    row.EXCLUDED_AT == null ? null : String(row.EXCLUDED_AT).trim() || null;
  for (const [key, value] of Object.entries(attributes))
    if (value && value.length > 32767)
      throw new Error(`${context}${key}: texto fora do limite suportado.`);
  return {
    branch,
    product,
    name,
    barcode,
    unit,
    balance,
    reserved,
    attributes,
  };
}
// Leave room for the message envelope under the API's 700000-byte limit.
// Descriptions are preserved; split UTF-8 payloads instead of truncating them.
export function stockBatches(rows) {
  const batches = [];
  let current = [],
    bytes = 2;
  for (const row of rows) {
    const size = Buffer.byteLength(JSON.stringify(row), "utf8");
    if (size + 2 > 600000)
      throw new Error(
        `Filial ${row.branch}, produto ${row.product}: registro excede o limite de envio.`,
      );
    if (
      current.length &&
      (current.length === 500 || bytes + size + 1 > 600000)
    ) {
      batches.push(current);
      current = [];
      bytes = 2;
    }
    bytes += size + (current.length ? 1 : 0);
    current.push(row);
  }
  if (current.length) batches.push(current);
  return batches;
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
