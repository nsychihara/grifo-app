import type { Obra } from "../catalogo";
import { mesmoAutor } from "../autoria";
import { edicaoDaCapa, isbnDeEdicao, paginasDaEdicao } from "../edicao-livro";
import { normalizar, relevancia } from "./busca/relevancia";
import { editorasBrasileiras, editorasDeReferencia } from "./autor/edicoes";

type Volume = {
  id: string;
  accessInfo?: { viewability?: string };
  volumeInfo?: {
    title?: string;
    subtitle?: string;
    authors?: string[];
    publisher?: string;
    pageCount?: number;
    publishedDate?: string;
    description?: string;
    averageRating?: number;
    ratingsCount?: number;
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
    autores: info.authors,
    capa: capa?.replace(/^http:/, "https:"),
    edicao: "google:" + volume.id,
    paginas: paginasDaEdicao(info.pageCount),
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

export const derivados = /\b(?:resumo|analise|summary|analysis|sparknotes|study guide|guia de (?:estudo|leitura))\b/;
export const especiais = /\b(?:quadrinhos|hq|graphic|colecionador|ilustrad[ao]|especial|adaptacao|box)\b/;

function isbnDoVolume(volume: Volume) {
  return volume.volumeInfo?.industryIdentifiers?.find(codigo => codigo.type?.startsWith("ISBN") && isbnDeEdicao.test(codigo.identifier ?? ""))?.identifier;
}

function capaDaOpenLibrary(volume: Volume) {
  const isbn = isbnDoVolume(volume);
  return isbn ? `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg?default=false` : undefined;
}

export const isbnBrasileiro = (isbn = "") => /^(?:978)?(?:85|65)/.test(isbn);

const edicaoBrasileira = (volume: Volume) => Number(volume.volumeInfo?.industryIdentifiers?.some(codigo =>
  codigo.type?.startsWith("ISBN") && isbnBrasileiro(codigo.identifier)) ?? false);

export type EdicaoExterna = { titulos: string[]; autores: string[]; ano?: number; capa?: string; edicao?: string; isbns?: string[]; editoras?: string[]; brasileira: boolean };

type Edicao = { obra: Obra; volume: Volume; posicao: number };

const reduzidas = /\b(?:essencial|adaptad[ao]|recontad[ao]|condensad[ao]|resumid[ao]|para ocupados|para criancas|infantil|juvenil)\b/;
const editoras = [editorasDeReferencia, ...editorasBrasileiras].map(grupo => grupo.map(normalizar));

function nivelDoNome(nomes: string[]) {
  const nivel = editoras.findIndex(grupo => grupo.some(nome => nomes.some(editora => ` ${normalizar(editora)} `.includes(` ${nome} `))));
  return nivel < 0 ? editoras.length : nivel;
}

function nivelDaEditora(volume: Volume) {
  return edicaoBrasileira(volume) ? nivelDoNome([volume.volumeInfo?.publisher ?? ""]) : editoras.length;
}

function ordenarEdicoes<T extends { volume: Volume }>(edicoes: T[], comparar: (a: T, b: T) => number) {
  const titulo = ({ volume }: T) => normalizar(volume.volumeInfo?.title ?? "");
  const paginas = new Map<string, number>();
  edicoes.forEach(edicao => paginas.set(titulo(edicao), Math.max(paginas.get(titulo(edicao)) ?? 0, edicao.volume.volumeInfo?.pageCount ?? 0)));
  const reduzida = (edicao: T) => {
    const info = edicao.volume.volumeInfo;
    const texto = normalizar(`${info?.title ?? ""} ${info?.subtitle ?? ""}`);
    return Number([reduzidas, derivados, especiais].some(padrao => padrao.test(texto)) || (info?.pageCount || Infinity) * 3 < (paginas.get(titulo(edicao)) ?? 0));
  };
  return [...edicoes].sort((a, b) => reduzida(a) - reduzida(b) || comparar(a, b));
}

const pesoDaCapa = ({ obra, volume }: Edicao) =>
  obra.capa ? (["PARTIAL", "ALL_PAGES"].includes(volume.accessInfo?.viewability ?? "") ? 2 : 1) : 0;

function agruparVolumes(q: string, volumes: Volume[], edicoesExternas: EdicaoExterna[], priorizarBrasileira = false) {
  const consulta = normalizar(q);
  const grupos: { titulo: string; sobrenomes: string[]; edicoes: Edicao[] }[] = [];
  volumes.forEach((volume, posicao) => {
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

  const semelhanca = ({ titulo, sobrenomes }: typeof grupos[number], externa: EdicaoExterna) =>
    externa.autores.some(autor => sobrenomes.some(sobrenome => relevancia(sobrenome, normalizar(autor).split(" ").at(-1) ?? "") > 0)) ?
      Math.max(...externa.titulos.filter(outro => especiais.test(titulo) === especiais.test(normalizar(outro)))
        .map(outro => Math.max(relevancia(titulo, outro), relevancia(normalizar(outro), titulo)))) : 0;
  const melhor = (externa: EdicaoExterna) => Math.max(...grupos.map(grupo => semelhanca(grupo, externa)));

  return grupos.map(grupo => {
    const { edicoes } = grupo;
    const ordenadas = ordenarEdicoes(edicoes, (a, b) => {
      const pais = edicaoBrasileira(b.volume) - edicaoBrasileira(a.volume);
      const capa = pesoDaCapa(b) - pesoDaCapa(a);
      return Number(!!b.obra.capa) - Number(!!a.obra.capa) || nivelDaEditora(a.volume) - nivelDaEditora(b.volume) ||
        (priorizarBrasileira ? pais || capa : capa || pais);
    });
    const autores = ordenadas.find(({ volume }) => volume.volumeInfo?.authors?.some(Boolean))?.volume.volumeInfo.authors;
    const externa = edicoesExternas.filter(edicao => semelhanca(grupo, edicao) >= Math.max(3, melhor(edicao)))
      .sort((a, b) => semelhanca(grupo, b) - semelhanca(grupo, a))[0];
    const anos = [externa?.ano, ...edicoes.map(({ volume }) => volume.volumeInfo?.publishedDate?.slice(0, 4))].map(Number).filter(ano => ano > 0);
    const brasileiraDoGoogle = !!ordenadas[0].obra.capa && !!edicaoBrasileira(ordenadas[0].volume) &&
      nivelDaEditora(ordenadas[0].volume) <= nivelDoNome(externa?.editoras ?? []);
    const capas = [...new Set([externa?.brasileira && !brasileiraDoGoogle ? externa.capa : undefined, ...ordenadas.map(({ obra }) => obra.capa), externa?.capa,
      ...ordenadas.map(({ volume }) => capaDaOpenLibrary(volume))].filter(Boolean))];
    const capaExterna = externa?.capa && externa.capa === capas[0];
    const volumeDaCapa = ordenadas.find(({ obra }) => obra.capa === capas[0] && obra.capa)?.obra;
    const edicao = capaExterna ? externa.edicao : volumeDaCapa?.edicao ?? edicaoDaCapa(capas[0]) ?? (!capas[0] ? ordenadas[0].obra.edicao : undefined);
    const mesmoIsbn = capaExterna ? ordenadas.find(({ obra, volume }) => obra.paginas && volume.volumeInfo?.industryIdentifiers?.some(codigo =>
      codigo.identifier && isbnDeEdicao.test(codigo.identifier) && externa.isbns?.includes(codigo.identifier))) : undefined;
    const obra: Obra = {
      ...ordenadas[0].obra,
      detalhe: [autores?.join(", "), anos.length ? Math.min(...anos) : undefined].filter(Boolean).join(" · "), autores,
      capa: capas[0], capaAlternativa: capas[1],
      edicao, paginas: capaExterna ? mesmoIsbn?.obra.paginas : (capas[0] ? volumeDaCapa : ordenadas[0].obra)?.paginas,
      sinopse: ordenadas.find(({ obra }) => obra.sinopse)?.obra.sinopse,
      media: ordenadas.find(({ obra }) => obra.media !== undefined)?.obra.media,
    };
    return {
      obra, quantidade: edicoes.length, posicao: edicoes[0].posicao,
      pontos: Math.max(relevancia(consulta, obra.titulo), relevancia(consulta, obra.titulo + " " + (autores?.join(", ") ?? ""))),
      avaliacoes: Math.max(...edicoes.map(({ volume }) => volume.volumeInfo?.ratingsCount ?? 0)),
      portugues: edicoes.some(({ volume }) => volume.volumeInfo?.language?.startsWith("pt")),
      rebaixado: !autores?.length || (!derivados.test(consulta) && derivados.test(normalizar(obra.titulo))),
      semCapa: !externa?.capa && !edicoes.some(({ obra }) => obra.capa),
    };
  });
}

export async function buscarGoogleBooks(q: string, externas: Promise<EdicaoExterna[]> = Promise.resolve([])) {
  const [volumes, edicoesExternas] = await Promise.all([buscarVolumesGoogleBooks(q), externas]);
  const grupos = agruparVolumes(q, volumes, edicoesExternas);
  const relevantes = grupos.filter(grupo => grupo.pontos > 0);
  return (relevantes.length ? relevantes : grupos).sort((a, b) => Number(a.rebaixado) - Number(b.rebaixado) ||
    Number(a.semCapa) - Number(b.semCapa) || Number(b.portugues) - Number(a.portugues) || b.pontos - a.pontos || b.quantidade - a.quantidade || a.posicao - b.posicao)
    .slice(0, 15).map(({ obra }) => obra);
}

export async function buscarAutorNoGoogle(autor: string) {
  const volumes = await buscarVolumesGoogleBooks(`inauthor:"${autor.replaceAll('"', "")}"`, 6000);
  const doAutor = volumes.filter(volume => volume.volumeInfo?.authors?.some(nome => mesmoAutor(autor, nome)));
  const grupos = agruparVolumes(autor, doAutor, [], true).filter(grupo => !grupo.rebaixado && !especiais.test(normalizar(grupo.obra.titulo)));
  const obras = grupos.filter(grupo => grupo.portugues || !grupos.some(outro => outro.portugues))
    .sort((a, b) => b.avaliacoes - a.avaliacoes || Number(!!b.obra.capa) - Number(!!a.obra.capa) || a.posicao - b.posicao).map(({ obra }) => obra);
  const brasileiras = ordenarEdicoes(doAutor.filter(edicaoBrasileira).flatMap((volume, posicao) => {
    const obra = mapearVolume(volume);
    return obra ? [{ obra, volume, posicao }] : [];
  }), (a, b) => nivelDaEditora(a.volume) - nivelDaEditora(b.volume) || pesoDaCapa(b) - pesoDaCapa(a) || a.posicao - b.posicao).map(({ obra }) => obra);
  return { obras, brasileiras, titulos: doAutor.flatMap(volume => volume.volumeInfo?.title ?? []) };
}

export async function detalharGoogleBooks(id: string) {
  const volume: Volume | null = await consultarGoogleBooks("/" + id);
  if (!volume) return null;
  const obra = mapearVolume(volume);
  return obra ? { ...obra, isbn: isbnDoVolume(volume) } : null;
}

export async function encontrarLivroNoGoogle(titulo: string, autor: string) {
  const tituloNormalizado = normalizar(titulo);
  const autorNormalizado = normalizar(autor);
  if (!tituloNormalizado || !autorNormalizado) return;
  const volumes = await buscarVolumesGoogleBooks(`intitle:"${titulo.replaceAll('"', "")}" inauthor:"${autor.replaceAll('"', "")}"`, 8500);
  const correspondencias = ordenarEdicoes(volumes.map(volume => ({ volume })), (a, b) =>
    edicaoBrasileira(b.volume) - edicaoBrasileira(a.volume) || nivelDaEditora(a.volume) - nivelDaEditora(b.volume)).flatMap(({ volume }) => {
    const obra = mapearVolume(volume);
    if (!obra || normalizar(obra.titulo) !== tituloNormalizado || !normalizar(obra.detalhe).includes(autorNormalizado)) return [];
    const imagens = volume.volumeInfo?.imageLinks;
    const previa = volume.accessInfo?.viewability;
    const capaMaior = imagens?.medium || imagens?.large || imagens?.extraLarge || imagens?.small || previa === "PARTIAL" || previa === "ALL_PAGES";
    return [{ obra, capaMaior, portugues: !!volume.volumeInfo?.language?.startsWith("pt") }];
  });
  const escolhida = correspondencias.find(({ obra, capaMaior }) => obra.capa && capaMaior) ??
    correspondencias.find(({ obra }) => obra.capa) ?? correspondencias[0];
  const sinopse = [escolhida, ...correspondencias].find(item => item?.portugues && item.obra.sinopse)?.obra.sinopse;
  return escolhida && { ...escolhida.obra, sinopse: sinopse ?? escolhida.obra.sinopse };
}
