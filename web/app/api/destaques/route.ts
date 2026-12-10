import { completarFilmes, consultarTmdb, mapearFilme } from "../tmdb";
import { encontrarLivroNoGoogle } from "../google-books";
import { livrosDaSemana } from "../../catalogo";

export async function GET(request: Request) {
  if (new URL(request.url).searchParams.get("secao") === "livros") {
    const livros = await Promise.all(livrosDaSemana().map(async obra => {
      const volume = await encontrarLivroNoGoogle(obra.titulo, obra.detalhe.split(" · ")[0]).catch(() => undefined);
      return volume?.capa ? { ...obra, capa: volume.capa, capaAlternativa: obra.capa } : obra;
    }));
    return Response.json({ livros });
  }
  if (!process.env.TMDB_API_KEY) return Response.json({});

  const signal = AbortSignal.timeout(5500);
  async function destaques(caminho: string, parametros: Record<string, string>) {
    const filmes = await consultarTmdb(caminho, parametros, signal);
    return (await completarFilmes(filmes.slice(0, 6))).map(mapearFilme);
  }

  const [emAlta, nosCinemas] = await Promise.allSettled([
    destaques("/trending/movie/week", {}),
    destaques("/movie/now_playing", { region: "BR" }),
  ]);
  return Response.json({
    emAlta: emAlta.status === "fulfilled" ? emAlta.value : [],
    nosCinemas: nosCinemas.status === "fulfilled" ? nosCinemas.value : [],
  });
}
