import { spawn } from "node:child_process";
import { writeFile } from "node:fs/promises";
process.env.NODE_ENV = "production";
const { hashPassword, signSession, credentialVersion, COOKIE_NAME } =
  await import("../../src/shared/server/auth/crypto.ts");
const passwordHash = await hashPassword("fixture-password-for-browser-tests");
const secret = "fixture-browser-secret-for-tests-only-with-48-characters";
const token = signSession(
  {
    sub: "bootstrap",
    email: "browser@example.test",
    name: "Equipe de teste",
    role: "admin",
    version: credentialVersion(passwordHash, secret),
  },
  secret,
);
await writeFile(
  new URL(".session.json", import.meta.url),
  JSON.stringify({
    name: COOKIE_NAME,
    value: token,
    domain: "127.0.0.1",
    path: "/",
    httpOnly: true,
    secure: true,
    sameSite: "Lax",
  }),
  { mode: 0o600 },
);
for (const [index, role] of [
  "gestor",
  "gerente_compras",
  "atendimento",
].entries()) {
  const session = signSession(
    {
      sub: `11111111-1111-4111-8111-${String(index + 1).padStart(12, "0")}`,
      email: `${role}@example.test`,
      name: `Perfil ${role}`,
      role,
      version: credentialVersion(passwordHash, secret),
    },
    secret,
  );
  await writeFile(
    new URL(`.session-${role}.json`, import.meta.url),
    JSON.stringify({
      name: COOKIE_NAME,
      value: session,
      domain: "127.0.0.1",
      path: "/",
      httpOnly: true,
      secure: true,
      sameSite: "Lax",
    }),
    { mode: 0o600 },
  );
}
const env = {
  ...process.env,
  PORT: "3211",
  NODE_ENV: "production",
  CATALOG_DATA_SOURCE: "json",
  DATABASE_URL: "postgresql://fixture.invalid/browser-test",
  ADMIN_EMAIL: "browser@example.test",
  ADMIN_NAME: "Equipe de teste",
  ADMIN_PASSWORD_HASH: passwordHash,
  ADMIN_SESSION_SECRET: secret,
  NEXT_TELEMETRY_DISABLED: "1",
  JITSI_BASE_URL: "",
};
for (const key of Object.keys(env))
  if (key.startsWith("SHOPIFY_")) delete env[key];
Object.assign(env, {
  SHOPIFY_SALES_STORE_DOMAIN: "fixture.myshopify.com",
  SHOPIFY_SALES_CLIENT_ID: "fixture",
  SHOPIFY_SALES_CLIENT_SECRET: "fixture-for-tests",
});
env.NODE_OPTIONS = `--import ${new URL("database.mjs", import.meta.url).href}`;
const child = spawn(process.execPath, ["scripts/run-next.ts", "start"], {
  env,
  stdio: "inherit",
});
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => child.kill(signal));
child.on("exit", (code) => process.exit(code || 0));
