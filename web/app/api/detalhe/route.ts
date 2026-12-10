import { notaDoImdb } from "../imdb";
import { filmeEmIngles } from "../tmdb";
import { detalharGoogleBooks, encontrarLivroNoGoogle } from "../google-books";
import { selecao } from "../../catalogo";
import { idEdicaoGoogle, idEdicaoOpenLibrary, isbnDeEdicao, paginasDaEdicao } from "../../edicao-livro";

type Servico = { provider_name: string; logo_path?: string; display_priority: number };
const gruposDeStreaming = [["Assinatura", "flatrate"], ["Grátis", "free", "ads"], ["Aluguel ou compra", "rent", "buy"]];

function ondeAssistir(brasil: Record<string, Servico[] | string> = {}) {
  return gruposDeStreaming.map(([tipo, ...chaves]) => {
    const servicos = new Map<string, { nome: string; logo: string }>();
    for (const servico of chaves.flatMap(chave => Array.isArray(brasil[chave]) ? brasil[chave] : []).sort((a, b) => a.display_priority - b.display_priority)) {
      const base = servico.provider_name.toLowerCase().replace(/\+/g, " plus").replace(/with ads|standard|premium|amazon channel|apple tv channel/g, "").replace(/[^a-z0-9]/g, "");
      if (servico.logo_path && !servicos.has(base)) servicos.set(base, { nome: servico.provider_name, logo: "https://image.tmdb.org/t/p/w92" + servico.logo_path });
    }
    return { tipo, servicos: [...servicos.values()] };
  }).filter(grupo => grupo.servicos.length);
}

async function consultar(url: URL) {
  const resposta = await fetch(url, { signal: AbortSignal.timeout(4500), next: { revalidate: 86400 } });
  if (!resposta.ok) throw new Error();
  return resposta.json();
}

async function paginasNaOpenLibrary(edicao: string) {
  const dados = await consultar(new URL("https://openlibrary.org" + edicao + ".json")).catch(() => null);
  return paginasDaEdicao(dados?.number_of_pages);
}

async function consultarPaginas(edicao: string, volumeConsultado?: ReturnType<typeof detalharGoogleBooks>) {
  const google = idEdicaoGoogle.exec(edicao);
  if (google) {
    const volume = await (volumeConsultado ?? detalharGoogleBooks(google[1]));
    return volume?.paginas ?? (volume?.isbn ? paginasNaOpenLibrary("/isbn/" + volume.isbn) : undefined);
  }
  if (idEdicaoOpenLibrary.test(edicao)) return paginasNaOpenLibrary(edicao);
  const isbn = edicao.startsWith("isbn:") ? edicao.slice(5) : "";
  if (isbnDeEdicao.test(isbn)) return paginasNaOpenLibrary("/isbn/" + isbn);
}

export async function GET(request: Request) {
  const parametros = new URL(request.url).searchParams;
  const id = parametros.get("id") || "";
  const google = idEdicaoGoogle.exec(id);
  const filme = /^tmdb:(\d+)$/.exec(id);
  const local = selecao.livros.find(obra => obra.id === id);
  const edicao = parametros.get("edicao") ?? "";
  const obraGoogle = google ? detalharGoogleBooks(google[1]).catch(() => null) : undefined;
  const paginasEdicao = !filme && edicao ? consultarPaginas(edicao, edicao === id ? obraGoogle : undefined).catch(() => undefined) : undefined;
  let chave = id;
  try {
    if (google) {
      const obra = await obraGoogle;
      return Response.json({ capaAlternativa: obra?.capa, sinopse: obra?.sinopse, media: obra?.media, paginasEdicao: await paginasEdicao });
    }
    if (filme) {
      if (!process.env.TMDB_API_KEY) return Response.json({});
      const url = new URL("https://api.themoviedb.org/3/movie/" + filme[1]);
      url.search = new URLSearchParams({ language: "pt-BR", append_to_response: "watch/providers,credits", api_key: process.env.TMDB_API_KEY }).toString();
      const [dados, ingles] = await Promise.all([consultar(url), filmeEmIngles(filme[1])]);
      const cartaz = ingles?.poster_path || dados.poster_path;
      const imdb = await notaDoImdb(dados.imdb_id);
      return Response.json({
        sinopse: dados.overview || undefined,
        capa: cartaz ? "https://image.tmdb.org/t/p/w500" + cartaz : undefined,
        media: dados.vote_count > 0 ? dados.vote_average / 2 : undefined,
        ondeAssistir: dados["watch/providers"] ? ondeAssistir(dados["watch/providers"].results?.BR) : undefined,
        direcao: dados.credits?.crew?.filter((pessoa: { job: string }) => pessoa.job === "Director").map((pessoa: { name: string }) => pessoa.name),
        elenco: dados.credits?.cast?.slice(0, 2).map((pessoa: { name: string }) => pessoa.name),
        imdb,
      });
    }
    const registroOpenLibrary = /^(?:\/works\/)?OL\d+W$/.test(id);
    const titulo = local?.titulo ?? parametros.get("titulo");
    const autor = local?.detalhe.split(" · ")[0] ?? parametros.get("autor");
    let volume: Awaited<ReturnType<typeof encontrarLivroNoGoogle>>;
    if ((local || registroOpenLibrary) && titulo && autor && titulo.length <= 250 && autor.length <= 250) {
      volume = await encontrarLivroNoGoogle(titulo, autor).catch(() => undefined);
      if (volume?.sinopse || (local && (volume?.capa || volume?.media !== undefined))) {
        return Response.json({
          capa: volume.capa, capaAlternativa: local?.capa, sinopse: volume.sinopse,
          media: volume.media, fonte: "Google Books", paginas: volume.paginas, paginasEdicao: await paginasEdicao,
        });
      }
    }
    let media: number | undefined;
    if (local) {
      const url = new URL("https://openlibrary.org/search.json");
      url.search = new URLSearchParams({title: local.titulo, author: local.detalhe.split(" · ")[0], limit: "1", fields: "key,ratings_average"}).toString();
      const resultado = (await consultar(url)).docs[0];
      if (!resultado) return Response.json({ paginasEdicao: await paginasEdicao });
      chave = resultado.key;
      media = resultado.ratings_average;
    }
    if (/^OL\d+W$/.test(chave)) chave = "/works/" + chave;
    if (!/^\/works\/OL\d+W$/.test(chave)) return Response.json({}, {status:400});
    const base = "https://openlibrary.org" + chave;
    const [obra, notas] = await Promise.all([
      consultar(new URL(base + ".json")).catch(() => null),
      consultar(new URL(base + "/ratings.json")).catch(() => null),
    ]);
    const capa = obra?.covers?.find((n: number) => n > 0);
    return Response.json({
      sinopse: typeof obra?.description === "string" ? obra.description : obra?.description?.value,
      capa: volume?.capa ?? (capa ? `https://covers.openlibrary.org/b/id/${capa}-L.jpg?default=false` : undefined),
      media: volume?.media ?? notas?.summary?.average ?? media ?? undefined,
      fonte: volume?.media !== undefined ? "Google Books" : undefined,
      paginas: volume?.capa || !capa ? volume?.paginas : undefined,
      paginasEdicao: await paginasEdicao,
    });
  } catch {
    const paginas = await paginasEdicao;
    return paginas ? Response.json({ paginasEdicao: paginas }) : Response.json({}, { status: 503 });
  }
}
