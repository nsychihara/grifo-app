import { readFile } from "node:fs/promises";
import { Client } from "pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("Configure DATABASE_URL antes de criar as tabelas do Grifo.");

const esquema = await readFile(new URL("esquema.sql", import.meta.url), "utf8");
const cliente = new Client({connectionString, enableChannelBinding:true});
try {
  await cliente.connect();
  await cliente.query(esquema);
  console.log("Tabelas do Grifo prontas.");
} finally {
  await cliente.end();
}
