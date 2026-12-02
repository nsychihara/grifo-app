import type { Obra } from "../catalogo";
import { normalizar, relevancia } from "./busca/relevancia";

type Volume = {
  id: string;
  accessInfo?: { viewability?: string };
  volumeInfo?: {
    title?: string;
    authors?: string[];
    publishedDate?: string;
    description?: string;
    averageRating?: number;
    language?: string;
    industryIdentifiers?: { type?: string; identifier?: string }[];
    imageLinks?: { extraLarge?: string; large?: string; medium?: string; small?: string; thumbnail?: string; smallThumbnail?: string };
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
  const capa = imagens?.medium || imagens?.large || imagens?.extraLarge || imagens?.small || imagens?.thumbnail || imagens?.smallThumbnail;
  return {
    id: "google:" + volume.id,
    titulo: info.title,
    detalhe: [info.authors?.join(", "), info.publishedDate?.slice(0, 4)].filter(Boolean).join(" · "),
    capa: capa?.replace(/^http:/, "https:"),
    sinopse: info.description?.replace(/<\/?(?:p|div|br)\b[^>]*>/gi, "\n").replace(/<[^>]+>/g, "").trim() || undefined,
    media: info.averageRating,
  };
}

async function buscarVolumesGoogleBooks(q: string, prazo?: number) {
  const dados: { items?: Volume[] } | null = await consultarGoogleBooks("", {
    q, langRestrict: "pt", printType: "books", maxResults: "40",
  }, prazo);
  return dados?.items ?? [];
}

const derivados = /\b(?:resumo|analise|summary|analysis|sparknotes|study guide|guia de (?:estudo|leitura))\b/;

function capaDaOpenLibrary(volume: Volume) {
  const isbn = volume.volumeInfo?.industryIdentifiers?.find(codigo => codigo.type?.startsWith("ISBN"))?.identifier;
  return isbn && /^[\dX]+$/.test(isbn) ? `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg?default=false` : undefined;
}

type Edicao = { obra: Obra; volume: Volume; posicao: number };

const pesoDaCapa = ({ obra, volume }: Edicao) =>
  obra.capa ? (["PARTIAL", "ALL_PAGES"].includes(volume.accessInfo?.viewability ?? "") ? 2 : 1) : 0;

export async function buscarGoogleBooks(q: string) {
  const consulta = normalizar(q);
  const grupos: { titulo: string; sobrenomes: string[]; edicoes: Edicao[] }[] = [];
  (await buscarVolumesGoogleBooks(q)).forEach((volume, posicao) => {
    const obra = mapearVolume(volume);
    if (!obra) return;
    const titulo = normalizar(obra.titulo);
    const sobrenomes = (volume.volumeInfo?.authors ?? []).map(autor => normalizar(autor).split(" ").at(-1)).filter(Boolean);
    const grupo = grupos.find(grupo => grupo.titulo === titulo && (!grupo.sobrenomes.length || !sobrenomes.length ||
      grupo.sobrenomes.some(sobrenome => sobrenomes.some(outro => relevancia(sobrenome, outro) > 0))));
    if (!grupo) grupos.push({ titulo, sobrenomes, edicoes: [{ obra, volume, posicao }] });
    else {
      grupo.edicoes.push({ obra, volume, posicao });
      grupo.sobrenomes.push(...sobrenomes);
    }
  });

  return grupos.map(({ edicoes }) => {
    const ordenadas = [...edicoes].sort((a, b) => pesoDaCapa(b) - pesoDaCapa(a));
    const autores = ordenadas.find(({ volume }) => volume.volumeInfo?.authors?.some(Boolean))?.volume.volumeInfo.authors.join(", ");
    const anos = edicoes.map(({ volume }) => Number(volume.volumeInfo?.publishedDate?.slice(0, 4))).filter(ano => ano > 0);
    const capas = [...new Set([...ordenadas.map(({ obra }) => obra.capa), ...ordenadas.map(({ volume }) => capaDaOpenLibrary(volume))].filter(Boolean))];
    const obra: Obra = {
      ...ordenadas[0].obra,
      detalhe: [autores, anos.length ? Math.min(...anos) : undefined].filter(Boolean).join(" · "),
      capa: capas[0], capaAlternativa: capas[1],
      sinopse: ordenadas.find(({ obra }) => obra.sinopse)?.obra.sinopse,
      media: ordenadas.find(({ obra }) => obra.media !== undefined)?.obra.media,
    };
    return {
      obra, quantidade: edicoes.length, posicao: edicoes[0].posicao,
      pontos: Math.max(relevancia(consulta, obra.titulo), relevancia(consulta, obra.titulo + " " + (autores ?? ""))),
      portugues: edicoes.some(({ volume }) => volume.volumeInfo?.language?.startsWith("pt")),
      rebaixado: !autores || (!derivados.test(consulta) && derivados.test(normalizar(obra.titulo))),
    };
  }).sort((a, b) => Number(a.rebaixado) - Number(b.rebaixado) || b.pontos - a.pontos ||
    Number(b.portugues) - Number(a.portugues) || b.quantidade - a.quantidade || a.posicao - b.posicao)
    .slice(0, 15).map(({ obra }) => obra);
}

export async function detalharGoogleBooks(id: string) {
  const volume: Volume | null = await consultarGoogleBooks("/" + id);
  return volume ? mapearVolume(volume) : null;
}

export async function encontrarLivroNoGoogle(titulo: string, autor: string) {
  const tituloNormalizado = normalizar(titulo);
  const autorNormalizado = normalizar(autor);
  if (!tituloNormalizado || !autorNormalizado) return;
  const volumes = await buscarVolumesGoogleBooks(`intitle:"${titulo.replaceAll('"', "")}" inauthor:"${autor.replaceAll('"', "")}"`, 8500);
  const correspondencias = volumes.flatMap(volume => {
    const obra = mapearVolume(volume);
    if (!obra || normalizar(obra.titulo) !== tituloNormalizado || !normalizar(obra.detalhe).includes(autorNormalizado)) return [];
    const imagens = volume.volumeInfo?.imageLinks;
    const previa = volume.accessInfo?.viewability;
    const capaMaior = imagens?.medium || imagens?.large || imagens?.extraLarge || imagens?.small || previa === "PARTIAL" || previa === "ALL_PAGES";
    return [{ obra, capaMaior }];
  });
  return correspondencias.find(({ obra, capaMaior }) => obra.capa && capaMaior)?.obra ??
    correspondencias.find(({ obra }) => obra.capa)?.obra ?? correspondencias[0]?.obra;
}
