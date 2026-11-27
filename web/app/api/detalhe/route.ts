import { detalharGoogleBooks, encontrarLivroNoGoogle } from "../google-books";
import { selecao } from "../../catalogo";

async function consultar(url: URL) {
  const resposta = await fetch(url, { signal: AbortSignal.timeout(4500), next: { revalidate: 86400 } });
  if (!resposta.ok) throw new Error();
  return resposta.json();
}

export async function GET(request: Request) {
  const parametros = new URL(request.url).searchParams;
  const id = parametros.get("id") || "";
  const google = /^google:([\w-]{1,128})$/.exec(id);
  const filme = /^tmdb:(\d+)$/.exec(id);
  const local = selecao.livros.find(obra => obra.id === id);
  let chave = id;
  try {
    if (google) {
      const obra = await detalharGoogleBooks(google[1]);
      return Response.json({ capa: obra?.capa, sinopse: obra?.sinopse, media: obra?.media });
    }
    if (filme) {
      if (!process.env.TMDB_API_KEY) return Response.json({});
      const url = new URL("https://api.themoviedb.org/3/movie/" + filme[1]);
      url.search = new URLSearchParams({ language: "pt-BR", api_key: process.env.TMDB_API_KEY }).toString();
      const dados = await consultar(url);
      return Response.json({
        sinopse: dados.overview || undefined,
        capa: dados.poster_path ? "https://image.tmdb.org/t/p/w500" + dados.poster_path : undefined,
        media: dados.vote_count > 0 ? dados.vote_average / 2 : undefined,
      });
    }
    const registroOpenLibrary = /^(?:\/works\/)?OL\d+W$/.test(id);
    const titulo = local?.titulo ?? parametros.get("titulo");
    const autor = local?.detalhe.split(" · ")[0] ?? parametros.get("autor");
    if ((local || registroOpenLibrary) && titulo && autor && titulo.length <= 250 && autor.length <= 250) {
      const volume = await encontrarLivroNoGoogle(titulo, autor).catch(() => undefined);
      if (volume?.capa || volume?.sinopse || volume?.media !== undefined) {
        return Response.json({
          capa: volume.capa, capaAlternativa: local?.capa, sinopse: volume.sinopse,
          media: volume.media, fonte: "Google Books",
        });
      }
    }
    let media: number | undefined;
    if (local) {
      const url = new URL("https://openlibrary.org/search.json");
      url.search = new URLSearchParams({title: local.titulo, author: local.detalhe.split(" · ")[0], limit: "1", fields: "key,ratings_average"}).toString();
      const resultado = (await consultar(url)).docs[0];
      if (!resultado) return Response.json({});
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
      capa: capa ? `https://covers.openlibrary.org/b/id/${capa}-L.jpg` : undefined,
      media: notas?.summary?.average ?? media ?? undefined,
    });
  } catch { return Response.json({}, { status: 503 }); }
}
