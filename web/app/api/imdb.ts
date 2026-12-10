import { banco } from "./conta/banco";

export async function notaDoImdb(id?: string | null) {
  const titulo = /^tt(\d+)$/.exec(id ?? "")?.[1];
  if (!titulo || !process.env.DATABASE_URL) return undefined;
  try {
    const {rows: [linha]} = await banco().query<{ nota: number; votos: number }>("SELECT nota,votos FROM notas_imdb WHERE titulo=$1", [Number(titulo)]);
    return linha && { id: "tt" + titulo, nota: linha.nota / 10, votos: linha.votos };
  } catch { return undefined; }
}
