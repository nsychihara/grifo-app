import { consultarTmdb, mapearFilme, type Filme } from "../tmdb";
import { buscarGoogleBooks } from "../google-books";
import { alternativas, normalizar, relevancia } from "./relevancia";
import { type Obra, selecao } from "../../catalogo";

type Livro = { key: string; title: string; author_name?: string[]; first_publish_year?: number; cover_i?: number; ratings_average?: number };


async function consultar(url: URL) {
  const prazo = AbortSignal.timeout(8500);
  for (let tentativa = 0; ; tentativa++) {
    try {
      const resposta = await fetch(url, { signal: AbortSignal.any([prazo, AbortSignal.timeout(4500)]), next: { revalidate: 900 } });
      if (resposta.ok) return await resposta.json();
      if (resposta.status < 500 || tentativa > 0) {
        throw new Error("Catálogo indisponível (HTTP " + resposta.status + ")");
      }
    } catch (erro) {
      if (tentativa > 0 || prazo.aborted || !(erro instanceof TypeError || (erro instanceof Error && erro.name === "TimeoutError"))) throw erro;
    }
  }
}

async function buscarOpenLibrary(q: string): Promise<Obra[]> {
  const url = new URL("https://openlibrary.org/search.json");
  url.search = new URLSearchParams({ q, lang: "pt", limit: "15", fields: "key,title,author_name,first_publish_year,cover_i,ratings_average" }).toString();
  const dados = await consultar(url);
  return dados.docs.map((livro: Livro) => ({
    media: livro.ratings_average, id: livro.key, titulo: livro.title,
    detalhe: [livro.author_name?.join(", "), livro.first_publish_year].filter(Boolean).join(" · "),
    capa: livro.cover_i ? `https://covers.openlibrary.org/b/id/${livro.cover_i}-L.jpg?default=false` : undefined,
  }));
}

async function livros(q: string): Promise<Obra[]> {
  try {
    const obras = await buscarGoogleBooks(q);
    if (obras.length) return obras;
  } catch (erro) {
    console.warn("Falha na busca do Google Books:", erro instanceof Error ? erro.message : "erro desconhecido");
  }
  return buscarOpenLibrary(q);
}

function consultarFilmes(q: string, signal: AbortSignal) {
  return consultarTmdb("/search/movie", { query: q }, signal);
}

async function filmes(q: string): Promise<Obra[]> {
  const consulta = normalizar(q);
  if (!consulta) return [];
  const signal = AbortSignal.timeout(6000);
  const diretos = await consultarFilmes(q, signal);
  const pontuar = (filme: Filme) => Math.max(relevancia(consulta, filme.title), relevancia(consulta, filme.original_title ?? ""));
  const candidatos = new Map(diretos.map(filme => [filme.id, filme]));
  if (!diretos.some(filme => pontuar(filme) > 0)) {
    const buscas = await Promise.allSettled(alternativas(consulta).map(termo => consultarFilmes(termo, signal)));
    for (const busca of buscas) {
      if (busca.status !== "fulfilled") continue;
      for (const filme of busca.value) {
        if (!candidatos.has(filme.id) && pontuar(filme) > 0) candidatos.set(filme.id, filme);
      }
    }
  }
  const ordenados = Array.from(candidatos.values(), filme => ({ filme, pontos: pontuar(filme) }))
    .sort((a, b) => b.pontos - a.pontos || (a.pontos > 0 ? (b.filme.popularity ?? 0) - (a.filme.popularity ?? 0) : 0));
  return ordenados.slice(0, 15).map(({ filme }) => mapearFilme(filme));
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const q = params.get("q")?.trim();
  const secao = params.get("secao");
  if (!q || q.length > 160 || (secao !== "livros" && secao !== "filmes")) {
    return Response.json({ aviso: "Informe um título e uma seção válida." }, { status: 400 });
  }
  let aviso = "Catálogo indisponível. A busca está limitada à seleção do Grifo.";
  if (secao === "filmes" && !process.env.TMDB_API_KEY) {
    aviso = "O catálogo TMDB ainda não foi configurado. Busca na seleção do Grifo.";
  } else {
    try {
      return Response.json({ obras: await (secao === "livros" ? livros(q) : filmes(q)) });
    } catch (erro) {
      if (secao === "livros") {
        const causa = erro instanceof Error && erro.cause instanceof Error ? erro.cause : erro;
        console.warn("Falha na busca da Open Library:", causa instanceof Error ? causa.message : "erro desconhecido");
      }
    }
  }
  const consulta = normalizar(q);
  const obras = consulta ? selecao[secao].filter(obra =>
    normalizar(obra.titulo + " " + obra.detalhe).includes(consulta) || relevancia(consulta, obra.titulo) > 0
  ) : [];
  return Response.json({ aviso, obras });
}
