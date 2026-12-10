import type { Obra } from "../catalogo";

export type Filme = { id: number; title: string; original_title?: string; popularity?: number; release_date?: string; poster_path?: string; backdrop_path?: string; overview?: string; vote_count?: number; vote_average?: number; tituloEmIngles?: string; semPortugues?: boolean };

async function pedirTmdb(caminho: string, parametros: Record<string, string>, idioma: string, signal: AbortSignal, revalidate = 900) {
  const url = new URL("https://api.themoviedb.org/3" + caminho);
  url.search = new URLSearchParams({ ...parametros, language: idioma, api_key: process.env.TMDB_API_KEY! }).toString();
  const resposta = await fetch(url, { signal, next: { revalidate } });
  if (!resposta.ok) throw new Error("Catálogo indisponível");
  return resposta.json();
}

function comIngles(filme: Filme, ingles?: Filme | null): Filme {
  return ingles ? { ...filme, poster_path: ingles.poster_path || filme.poster_path, tituloEmIngles: ingles.title } : filme;
}

export async function consultarTmdb(caminho: string, parametros: Record<string, string>, signal: AbortSignal, incluirSoEmIngles = false): Promise<Filme[]> {
  const [filmes, ingles]: Filme[][] = await Promise.all([
    pedirTmdb(caminho, parametros, "pt-BR", signal).then(dados => dados.results),
    pedirTmdb(caminho, parametros, "en-US", signal).then(dados => dados.results, () => []),
  ]);
  const emIngles = new Map(ingles.map(filme => [filme.id, filme]));
  const resultado = filmes.map(filme => comIngles(filme, emIngles.get(filme.id)));
  if (!incluirSoEmIngles) return resultado;
  const ids = new Set(filmes.map(filme => filme.id));
  return [...resultado, ...ingles.filter(filme => !ids.has(filme.id)).map(filme => ({ ...filme, tituloEmIngles: filme.title, semPortugues: true }))];
}

function filmeNoIdioma(id: number | string, idioma: string): Promise<Filme | null> {
  return pedirTmdb("/movie/" + id, {}, idioma, AbortSignal.timeout(3000), 86400).catch(() => null);
}

export function filmeEmIngles(id: number | string) {
  return filmeNoIdioma(id, "en-US");
}

export function completarFilmes(filmes: Filme[]) {
  return Promise.all(filmes.map(async filme => {
    if (filme.semPortugues) {
      const portugues = await filmeNoIdioma(filme.id, "pt-BR");
      return portugues ? { ...filme, title: portugues.title !== portugues.original_title ? portugues.title : filme.title, overview: portugues.overview } : filme;
    }
    return filme.tituloEmIngles === undefined ? comIngles(filme, await filmeEmIngles(filme.id)) : filme;
  }));
}

export function mapearFilme(filme: Filme): Obra {
  const lancamento = /^\d{4}-\d{2}-\d{2}$/.test(filme.release_date ?? "") ? filme.release_date : undefined;
  return {
    sinopse: filme.overview || undefined, media: filme.vote_count && filme.vote_average != null ? filme.vote_average / 2 : undefined,
    id: `tmdb:${filme.id}`, titulo: filme.title, detalhe: filme.release_date?.slice(0, 4) || "",
    lancamento,
    imagemDestaque: filme.backdrop_path ? `https://image.tmdb.org/t/p/w780${filme.backdrop_path}` : undefined,
    capa: filme.poster_path ? `https://image.tmdb.org/t/p/w185${filme.poster_path}` : undefined,
  };
}
