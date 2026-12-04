import type { Obra } from "../catalogo";

export type Filme = { id: number; title: string; original_title?: string; popularity?: number; release_date?: string; poster_path?: string; backdrop_path?: string; overview?: string; vote_count?: number; vote_average?: number };

export async function consultarTmdb(caminho: string, parametros: Record<string, string>, signal: AbortSignal): Promise<Filme[]> {
  const url = new URL("https://api.themoviedb.org/3" + caminho);
  url.search = new URLSearchParams({ ...parametros, language: "pt-BR", api_key: process.env.TMDB_API_KEY! }).toString();
  const resposta = await fetch(url, { signal, next: { revalidate: 900 } });
  if (!resposta.ok) throw new Error("Catálogo indisponível");
  return (await resposta.json()).results;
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
