import { spawn } from "node:child_process";

const npm = process.platform === "win32" ? "npm.cmd" : "npm";

function run(args) {
  return new Promise((resolve, reject) => {
    const child = spawn(npm, args, { stdio: "inherit", env: process.env });
    child.once("error", reject);
    child.once("exit", (code) => {
      if (code === 0) resolve();
      else
        reject(new Error(`npm ${args.join(" ")} terminou com código ${code}.`));
    });
  });
}

if (process.env.VERCEL === "1" && process.env.VERCEL_ENV === "production") {
  if (!process.env.DATABASE_URL)
    throw new Error(
      "DATABASE_URL é necessária para migrar o módulo de vendas antes do deploy.",
    );
  await run(["run", "db:migrate"]);
  await run(["run", "sales:migrate"]);
}

await run(["run", "build"]);
