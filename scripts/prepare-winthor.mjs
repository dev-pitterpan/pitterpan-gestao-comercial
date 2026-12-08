import { readFile, mkdir, writeFile } from "node:fs/promises";
import { crc32 } from "node:zlib";
const directory = new URL("../connectors/winthor/", import.meta.url);
const names = [
  "package.json",
  "package-lock.json",
  "core.mjs",
  "connector.mjs",
  "Configurar.cmd",
  "Iniciar.cmd",
  "configurar.ps1",
  "iniciar.ps1",
  "LEIA-ME.txt",
];
const chunks = [],
  central = [];
let offset = 0;
// Deterministic, store-only ZIP with no external build dependency.
for (const name of names) {
  const filename = Buffer.from(name),
    content = await readFile(new URL(name, directory)),
    checksum = crc32(content);
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50);
  local.writeUInt16LE(20, 4);
  local.writeUInt16LE(0x800, 6);
  local.writeUInt16LE(0x21, 12);
  local.writeUInt32LE(checksum, 14);
  local.writeUInt32LE(content.length, 18);
  local.writeUInt32LE(content.length, 22);
  local.writeUInt16LE(filename.length, 26);
  chunks.push(local, filename, content);
  const record = Buffer.alloc(46);
  record.writeUInt32LE(0x02014b50);
  record.writeUInt16LE(20, 4);
  record.writeUInt16LE(20, 6);
  record.writeUInt16LE(0x800, 8);
  record.writeUInt16LE(0x21, 14);
  record.writeUInt32LE(checksum, 16);
  record.writeUInt32LE(content.length, 20);
  record.writeUInt32LE(content.length, 24);
  record.writeUInt16LE(filename.length, 28);
  record.writeUInt32LE(offset, 42);
  central.push(record, filename);
  offset += local.length + filename.length + content.length;
}
const index = Buffer.concat(central),
  end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50);
end.writeUInt16LE(names.length, 8);
end.writeUInt16LE(names.length, 10);
end.writeUInt32LE(index.length, 12);
end.writeUInt32LE(offset, 16);
const target = new URL("../public/integrations/winthor/", import.meta.url);
await mkdir(target, { recursive: true });
await writeFile(
  new URL("conector-winthor.zip", target),
  Buffer.concat([...chunks, index, end]),
);
