import { completarFilmes, consultarTmdb, mapearFilme, type Filme } from "../tmdb";
import { buscarGoogleBooks, type EdicaoExterna, isbnBrasileiro } from "../google-books";
import { alternativas, normalizar, relevancia } from "./relevancia";
import { type Obra, selecao } from "../../catalogo";
import { chaveDaEdicaoOpenLibrary, isbnDeEdicao } from "../../edicao-livro";

type Livro = { key: string; title: string; author_name?: string[]; first_publish_year?: number; cover_i?: number; ratings_average?: number;
  editions?: { docs?: { key?: string; title?: string; cover_i?: number; isbn?: string[]; publisher?: string[] }[] } };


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
  url.search = new URLSearchParams({ q, lang: "pt", limit: "15",
    fields: "key,title,author_name,first_publish_year,cover_i,ratings_average,editions,editions.key,editions.cover_i" }).toString();
  const dados = await consultar(url);
  return dados.docs.map((livro: Livro) => {
    const representante = livro.editions?.docs?.[0];
    const capa = representante?.cover_i || livro.cover_i;
    return {
      media: livro.ratings_average, id: livro.key, titulo: livro.title, autores: livro.author_name,
      detalhe: [livro.author_name?.join(", "), livro.first_publish_year].filter(Boolean).join(" · "),
      capa: capa ? `https://covers.openlibrary.org/b/id/${capa}-L.jpg?default=false` : undefined,
      edicao: (!capa || representante?.cover_i === capa) ? chaveDaEdicaoOpenLibrary(representante?.key) : undefined,
    };
  });
}

async function edicoesDaOpenLibrary(q: string): Promise<EdicaoExterna[]> {
  const url = new URL("https://openlibrary.org/search.json");
  url.search = new URLSearchParams({ q, lang: "pt", limit: "5",
    fields: "key,title,author_name,first_publish_year,editions,editions.key,editions.title,editions.cover_i,editions.isbn,editions.publisher" }).toString();
  const resposta = await fetch(url, { signal: AbortSignal.timeout(2500), next: { revalidate: 900 } });
  if (!resposta.ok) return [];
  return (await resposta.json()).docs.map((livro: Livro) => {
    const edicao = livro.editions?.docs?.[0];
    const isbn = edicao?.isbn?.find(codigo => isbnDeEdicao.test(codigo));
    return {
      titulos: [livro.title, edicao?.title].filter(Boolean), autores: livro.author_name ?? [], ano: livro.first_publish_year,
      capa: edicao?.cover_i ? `https://covers.openlibrary.org/b/id/${edicao.cover_i}-L.jpg?default=false` : undefined,
      edicao: chaveDaEdicaoOpenLibrary(edicao?.key) ?? (isbn ? "isbn:" + isbn : undefined), isbns: edicao?.isbn, editoras: edicao?.publisher,
      brasileira: edicao?.isbn?.some(isbn => isbnBrasileiro(isbn)) ?? false,
    };
  });
}

async function livros(q: string): Promise<Obra[]> {
  const externas = edicoesDaOpenLibrary(q).catch(() => []);
  try {
    const obras = await buscarGoogleBooks(q, externas);
    if (obras.length) return obras;
  } catch (erro) {
    console.warn("Falha na busca do Google Books:", erro instanceof Error ? erro.message : "erro desconhecido");
  }
  return buscarOpenLibrary(q);
}

function consultarFilmes(q: string, signal: AbortSignal) {
  return consultarTmdb("/search/movie", { query: q }, signal, true);
}

async function filmes(q: string): Promise<Obra[]> {
  const consulta = normalizar(q);
  if (!consulta) return [];
  const signal = AbortSignal.timeout(6000);
  const diretos = await consultarFilmes(q, signal);
  const pontuar = (filme: Filme) => Math.max(0, ...[filme.title, filme.original_title, filme.tituloEmIngles].flatMap(titulo => titulo ?
    [titulo, titulo.replace(/^(?:the|an?|os?|as?|uma?)\s+/i, "")].map(variante => relevancia(consulta, variante)) : []));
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
  return (await completarFilmes(ordenados.slice(0, 15).map(({ filme }) => filme))).map(mapearFilme);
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
