import oracledb from "oracledb";
import { readFile, writeFile, open, rm } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import {
  CONNECTOR_VERSION,
  identifier,
  selectedBranches,
  schemaColumns,
  stockQuery,
  normalizeRow,
  stockBatches,
  availableProductFields,
  postStock,
} from "./core.mjs";
const root = new URL("./", import.meta.url);
console.log(
  `Pitter Pan - conector WinThor ${CONNECTOR_VERSION} (somente leitura)`,
);
const config = JSON.parse(
  (await readFile(new URL("config.json", root), "utf8")).replace(/^\uFEFF/, ""),
);
identifier(config.owner);
if (
  !config.user ||
  /^(SYS|SYSTEM)$/i.test(config.user) ||
  !config.connectString
)
  throw new Error(
    "Configure um usuario Oracle de consulta, diferente de SYS e SYSTEM.",
  );
if (!process.env.WINTHOR_ORACLE_PASSWORD)
  throw new Error(
    "Use Configurar.cmd ou Iniciar.cmd para abrir as credenciais locais.",
  );
if (config.oracleClientDir)
  oracledb.initOracleClient({
    libDir: config.oracleClientDir,
    ...(config.oracleConfigDir ? { configDir: config.oracleConfigDir } : {}),
  });
oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;
oracledb.fetchAsString = [oracledb.NUMBER];
async function connection() {
  const db = await oracledb.getConnection({
    user: config.user,
    password: process.env.WINTHOR_ORACLE_PASSWORD,
    connectString: config.connectString,
    ...(config.oracleConfigDir && !config.oracleClientDir
      ? { configDir: config.oracleConfigDir }
      : {}),
    ...(!config.oracleClientDir ? { connectTimeout: 15, retryCount: 0 } : {}),
  });
  db.callTimeout = 30000;
  // This is the first application SQL statement. It is never followed by DML or commit.
  try {
    await db.execute("SET TRANSACTION READ ONLY");
  } catch (error) {
    await db.close().catch(() => {});
    throw error;
  }
  return db;
}
async function columns(db) {
  const result = await db.execute(
    "SELECT TABLE_NAME,COLUMN_NAME FROM ALL_TAB_COLUMNS WHERE OWNER=:owner AND TABLE_NAME IN ('PCEST','PCPRODUT','PCFILIAL','PCMARCA','PCDEPTO','PCSECAO','PCFORNEC')",
    { owner: config.owner },
  );
  return schemaColumns(result.rows);
}
async function diagnose() {
  const db = await connection();
  try {
    const found = await columns(db);
    const codes = (
      await db.execute(
        `SELECT DISTINCT CAST(CODFILIAL AS VARCHAR2(40)) AS CODE FROM ${config.owner}.PCEST ORDER BY CODE`,
      )
    ).rows;
    let branches = codes.map((row) => ({
      code: String(row.CODE).trim(),
      name: `Filial ${String(row.CODE).trim()}`,
    }));
    const field = found.has("PCFILIAL.FANTASIA")
      ? "FANTASIA"
      : found.has("PCFILIAL.RAZAOSOCIAL")
        ? "RAZAOSOCIAL"
        : null;
    if (field && found.has("PCFILIAL.CODIGO")) {
      const labels = (
        await db.execute(
          `SELECT CAST(CODIGO AS VARCHAR2(40)) AS CODE, ${field} AS NAME FROM ${config.owner}.PCFILIAL`,
        )
      ).rows;
      branches = branches.map((branch) => ({
        ...branch,
        name: String(
          labels.find((r) => String(r.CODE).trim() === branch.code)?.NAME ||
            branch.name,
        )
          .trim()
          .slice(0, 120),
      }));
    }
    await writeFile(
      new URL("diagnostico.json", root),
      JSON.stringify(
        {
          connected: true,
          mode: oracledb.thin ? "Thin" : "Thick",
          branches,
          reservedAvailable: found.has("PCEST.QTRESERV"),
          checkedAt: new Date().toISOString(),
        },
        null,
        2,
      ),
    );
    console.log(
      "Oracle conectado. Colunas de estoque verificadas. Filiais disponiveis:",
    );
    for (const branch of branches)
      console.log(`${branch.code}: ${branch.name}`);
  } finally {
    await db.rollback().catch(() => {});
    await db.close();
  }
}
async function sync() {
  const deadline = Date.now() + 15 * 60 * 1000;
  const branches = selectedBranches(config.branches);
  const db = await connection();
  let resultSet;
  const id = randomUUID();
  let started = false;
  try {
    const found = await columns(db);
    const binds = Object.fromEntries(
      branches.map((b, i) => [`branch${i}`, b.code]),
    );
    const query = stockQuery(config.owner, found, branches);
    const count = Number(
      (
        await db.execute(
          `SELECT count(*) AS TOTAL FROM (${query.replace(/\s+ORDER BY[\s\S]*$/, "")})`,
          binds,
        )
      ).rows[0].TOTAL,
    );
    if (!Number.isSafeInteger(count) || count < 1 || count > 200000)
      throw new Error(
        "A origem retornou zero ou mais de 200 mil posicoes. Confira as filiais antes de publicar.",
      );
    const observedAt = (
      await db.execute(
        `SELECT to_char(sys_extract_utc(systimestamp),'YYYY-MM-DD"T"HH24:MI:SS.FF3"Z"') AS OBSERVED FROM dual`,
      )
    ).rows[0].OBSERVED;
    const start = await postStock(process.env.WINTHOR_TOKEN, {
      action: "start",
      id,
      observedAt,
      expectedRows: count,
      branches,
      connectorVersion: CONNECTOR_VERSION,
      metadataFields: availableProductFields(found),
    });
    started = true;
    if (start.nextBatch !== 0)
      throw new Error(
        "A nova leitura ja possui lotes. Interrompida para conferencia.",
      );
    resultSet = (
      await db.execute(query, binds, {
        resultSet: true,
        prefetchRows: 500,
        fetchArraySize: 500,
      })
    ).resultSet;
    let batch = 0,
      total = 0,
      missingDescriptions = 0,
      missingBalances = 0;
    const checkDeadline = () => {
      if (Date.now() > deadline)
        throw new Error(
          "Leitura excedeu 15 minutos. Reduza as filiais ou confira a conectividade antes de repetir.",
        );
    };
    for (;;) {
      checkDeadline();
      const rows = await resultSet.getRows(500);
      if (!rows.length) break;
      const payload = rows.map(normalizeRow);
      missingDescriptions += payload.filter((row) => !row.name).length;
      missingBalances += payload.filter((row) => row.balance === null).length;
      for (const chunk of stockBatches(payload)) {
        checkDeadline();
        const receipt = await postStock(process.env.WINTHOR_TOKEN, {
          action: "batch",
          id,
          batch,
          rows: chunk,
        });
        total += chunk.length;
        batch++;
        if (receipt.nextBatch !== batch || receipt.receivedRows !== total)
          throw new Error("Conferencia de recebimento divergente.");
        console.log(`Lote ${batch}: ${total} de ${count} posicoes recebidas.`);
      }
    }
    if (total !== count)
      throw new Error(
        "A contagem da origem mudou ou a leitura ficou incompleta.",
      );
    const receipt = await postStock(process.env.WINTHOR_TOKEN, {
      action: "finish",
      id,
    });
    if (!receipt.published || receipt.receivedRows !== total)
      throw new Error("Publicacao nao confirmada.");
    console.log(
      `Leitura concluida: ${total} posicoes em ${branches.length} filiais. Consulte a rotina 4002.`,
    );
    if (missingDescriptions)
      console.log(
        `${missingDescriptions} posicoes sem descricao na origem. Saldos preservados e identificados pelo codigo do produto na rotina 4002.`,
      );
    if (missingBalances)
      console.log(
        `${missingBalances} posicoes com QTESTGER nulo na origem. O painel mostra saldo nao informado, sem assumir zero.`,
      );
  } catch (error) {
    if (started)
      await postStock(process.env.WINTHOR_TOKEN, { action: "abort", id }).catch(
        () => {},
      );
    throw error;
  } finally {
    await resultSet?.close().catch(() => {});
    await db.rollback().catch(() => {});
    await db.close();
  }
}
function safeError(error) {
  let message = String(error?.message || "Falha nao identificada.");
  for (const secret of [
    process.env.WINTHOR_ORACLE_PASSWORD,
    process.env.WINTHOR_TOKEN,
  ])
    if (secret) message = message.split(secret).join("[protegido]");
  if (/NJS-138|NJS-116|DPI-1047/.test(message))
    message +=
      " Configure o Oracle Instant Client 19c ou compativel em Configurar.cmd, se o banco exigir modo Thick.";
  if (/ORA-01017/.test(message))
    message +=
      " Confira o usuario e a senha do Oracle. O login do WinThor pode ser diferente.";
  if (/ORA-00942|ORA-01031/.test(message))
    message +=
      " Solicite acesso SELECT nas tabelas de consulta ao responsavel pelo Oracle.";
  return message;
}
if (process.argv.includes("--diagnose")) {
  try {
    await diagnose();
  } catch (error) {
    console.error(safeError(error));
    process.exitCode = 1;
  }
} else {
  const lockPath = new URL("conector.lock", root);
  let lock;
  try {
    lock = await open(lockPath, "wx");
    await lock.writeFile(String(process.pid));
  } catch {
    const pid = Number(await readFile(lockPath, "utf8").catch(() => "0"));
    if (pid) {
      try {
        process.kill(pid, 0);
        throw new Error("O conector ja esta aberto neste computador.");
      } catch (error) {
        if (error.code !== "ESRCH") throw error;
      }
    }
    await rm(lockPath, { force: true });
    lock = await open(lockPath, "wx");
    await lock.writeFile(String(process.pid));
  }
  let stopping = false;
  process.on("SIGINT", () => {
    stopping = true;
    console.log("Encerrando apos a operacao atual...");
  });
  process.on("SIGTERM", () => {
    stopping = true;
  });
  try {
    do {
      try {
        await sync();
      } catch (error) {
        if (process.argv.includes("--once")) process.exitCode = 1;
        console.error(safeError(error));
        await postStock(process.env.WINTHOR_TOKEN, {
          action: "health",
          health: /SCHEMA:|ORA-00942|ORA-01031/.test(String(error))
            ? "schema_unavailable"
            : /ORA-|NJS-|DPI-/.test(String(error))
              ? "oracle_unavailable"
              : "sync_failed",
        }).catch(() => {});
      }
      if (process.argv.includes("--once")) break;
      console.log(
        "Proxima leitura em 10 minutos. Mantenha esta janela aberta.",
      );
      for (let second = 0; second < 600 && !stopping; second++)
        await new Promise((resolve) => setTimeout(resolve, 1000));
    } while (!stopping);
  } finally {
    await lock?.close();
    await rm(lockPath, { force: true });
  }
}
