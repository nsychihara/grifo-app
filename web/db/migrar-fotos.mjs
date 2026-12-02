import { put } from "@vercel/blob";
import { Client } from "pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("Configure DATABASE_URL antes de migrar as fotos de perfil.");
if (!process.env.BLOB_READ_WRITE_TOKEN) throw new Error("Configure BLOB_READ_WRITE_TOKEN antes de migrar as fotos de perfil.");

const cliente = new Client({connectionString, enableChannelBinding:true});
try {
  await cliente.connect();
  const {rows} = await cliente.query("SELECT conta,foto FROM fotos_perfil WHERE foto LIKE 'data:%'");
  for (const {conta, foto} of rows) {
    const {url} = await put(`fotos-perfil/${conta}.jpg`, Buffer.from(foto.slice(foto.indexOf(",") + 1), "base64"),
      {access:"public", contentType:"image/jpeg", addRandomSuffix:true});
    await cliente.query("UPDATE fotos_perfil SET foto=$1 WHERE conta=$2 AND foto=$3", [url, conta, foto]);
  }
  console.log(`${rows.length} foto(s) de perfil enviada(s) para o Vercel Blob.`);
} finally {
  await cliente.end();
}
