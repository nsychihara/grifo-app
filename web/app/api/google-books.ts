import type { Obra } from "../catalogo";
import { normalizar } from "./busca/relevancia";

type Volume = {
  id: string;
  volumeInfo?: {
    title?: string;
    authors?: string[];
    publishedDate?: string;
    description?: string;
    averageRating?: number;
    imageLinks?: { medium?: string; small?: string; thumbnail?: string; smallThumbnail?: string };
  };
};

async function consultarGoogleBooks(caminho: string, parametros: Record<string, string> = {}, prazo = 3500) {
  const chave = process.env.GOOGLE_BOOKS_API_KEY?.trim();
  if (!chave) return null;

  const url = new URL("https://www.googleapis.com/books/v1/volumes" + caminho);
  url.search = new URLSearchParams(parametros).toString();
  const resposta = await fetch(url, {
    headers: { "X-Goog-Api-Key": chave },
    signal: AbortSignal.timeout(prazo),
    next: { revalidate: 900 },
  });
  if (!resposta.ok) throw new Error("Google Books indisponível (HTTP " + resposta.status + ")");
  return resposta.json();
}

function mapearVolume(volume: Volume): Obra | null {
  const info = volume.volumeInfo;
  if (!/^[\w-]+$/.test(volume.id) || !info?.title?.trim()) return null;

  const imagens = info.imageLinks;
  const capa = imagens?.medium || imagens?.small || imagens?.thumbnail || imagens?.smallThumbnail;
  return {
    id: "google:" + volume.id,
    titulo: info.title,
    detalhe: [info.authors?.join(", "), info.publishedDate?.slice(0, 4)].filter(Boolean).join(" · "),
    capa: capa?.replace(/^http:/, "https:"),
    sinopse: info.description?.replace(/<\/?(?:p|div|br)\b[^>]*>/gi, "\n").replace(/<[^>]+>/g, "").trim() || undefined,
    media: info.averageRating,
  };
}

export async function buscarGoogleBooks(q: string, prazo?: number) {
  const dados: { items?: Volume[] } | null = await consultarGoogleBooks("", {
    q, langRestrict: "pt", printType: "books", maxResults: "15",
  }, prazo);
  return (dados?.items ?? []).map(mapearVolume).filter((obra): obra is Obra => obra !== null);
}

export async function detalharGoogleBooks(id: string) {
  const volume: Volume | null = await consultarGoogleBooks("/" + id);
  return volume ? mapearVolume(volume) : null;
}

export async function encontrarLivroNoGoogle(titulo: string, autor: string) {
  if (!normalizar(titulo) || !normalizar(autor)) return;
  const obras = await buscarGoogleBooks(`intitle:"${titulo.replaceAll('"', "")}" inauthor:"${autor.replaceAll('"', "")}"`, 8500);
  const correspondencias = obras.filter(obra =>
    normalizar(obra.titulo) === normalizar(titulo) &&
    normalizar(obra.detalhe).includes(normalizar(autor))
  );
  return correspondencias.find(obra => obra.capa) ?? correspondencias[0];
}
