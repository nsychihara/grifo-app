import { createInterface } from "node:readline";
import { Readable } from "node:stream";
import { createGunzip } from "node:zlib";
import { Client } from "pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("Configure DATABASE_URL antes de importar as notas do IMDb.");

const tiposDeFilme = new Set(["movie", "tvMovie", "short", "video", "tvSpecial"]);
const lote = 20000;

async function* linhas(arquivo, campos) {
  const resposta = await fetch("https://datasets.imdbws.com/" + arquivo);
  if (!resposta.ok) throw new Error(`Não foi possível baixar ${arquivo} (HTTP ${resposta.status}).`);
  const leitor = createInterface({ input: Readable.fromWeb(resposta.body).pipe(createGunzip()), crlfDelay: Infinity });
  let cabecalho = true;
  for await (const linha of leitor) {
    if (cabecalho) cabecalho = false;
    else yield linha.split("\t", campos);
  }
}

const filmes = new Set();
for await (const [tconst, tipo] of linhas("title.basics.tsv.gz", 2)) {
  if (tiposDeFilme.has(tipo)) filmes.add(Number(tconst.slice(2)));
}

const titulos = [], notas = [], votos = [];
for await (const [tconst, media, quantidade] of linhas("title.ratings.tsv.gz", 3)) {
  const titulo = Number(tconst.slice(2)), nota = Math.round(Number(media) * 10), total = Number(quantidade);
  if (!filmes.has(titulo) || !Number.isSafeInteger(nota) || nota < 10 || nota > 100 || !Number.isSafeInteger(total) || total < 1) continue;
  titulos.push(titulo); notas.push(nota); votos.push(total);
}
if (titulos.length < 100000) throw new Error(`O arquivo do IMDb veio com só ${titulos.length} notas de filmes. Nada foi alterado.`);

const cliente = new Client({connectionString, enableChannelBinding:true});
try {
  await cliente.connect();
  await cliente.query("BEGIN");
  await cliente.query("CREATE TEMP TABLE notas_novas (LIKE notas_imdb) ON COMMIT DROP");
  for (let inicio = 0; inicio < titulos.length; inicio += lote) {
    const fim = inicio + lote;
    await cliente.query("INSERT INTO notas_novas SELECT * FROM unnest($1::int[], $2::smallint[], $3::int[])",
      [titulos.slice(inicio, fim), notas.slice(inicio, fim), votos.slice(inicio, fim)]);
  }
  await cliente.query("ANALYZE notas_novas");
  const {rowCount: alteradas} = await cliente.query(`
    INSERT INTO notas_imdb SELECT * FROM notas_novas
    ON CONFLICT (titulo) DO UPDATE SET nota=excluded.nota, votos=excluded.votos
    WHERE (notas_imdb.nota, notas_imdb.votos) IS DISTINCT FROM (excluded.nota, excluded.votos)
  `);
  const {rowCount: removidas} = await cliente.query("DELETE FROM notas_imdb n WHERE NOT EXISTS (SELECT 1 FROM notas_novas WHERE titulo=n.titulo)");
  await cliente.query("COMMIT");
  console.log(`${titulos.length} notas de filmes do IMDb: ${alteradas} gravadas ou atualizadas, ${removidas} removidas.`);
} catch (erro) {
  await cliente.query("ROLLBACK").catch(() => {});
  throw erro;
} finally {
  await cliente.end();
}
