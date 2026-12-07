import { autorValido, autoresDaObra, chaveDoTitulo, mesmoAutor } from "../../autoria";
import { selecao, type Obra } from "../../catalogo";
import { chaveDaEdicaoOpenLibrary, edicaoDaCapa } from "../../edicao-livro";
import { normalizar, relevancia } from "../busca/relevancia";
import { buscarAutorNoGoogle, derivados, especiais, isbnBrasileiro } from "../google-books";
import { edicoesConfirmadas, editorasBrasileiras, editorasDeReferencia, tituloCatalogado } from "./edicoes";

type Edicao = { key?: string; title?: string; cover_i?: number; language?: string[]; isbn?: string[] };
type Livro = { key: string; title: string; author_name?: string[]; author_key?: string[]; first_publish_year?: number; cover_i?: number;
  ratings_average?: number; language?: string[]; edition_count?: number; editions?: { docs?: Edicao[] } };
type Traducao = { chave: string; edicoes: number };
type Autor = { key: string; name?: string; alternate_names?: string[]; work_count?: number };
type Google = Awaited<ReturnType<typeof buscarAutorNoGoogle>>;

const porPagina = 24;
const capaDaOpenLibrary = (id?: number) => id && id > 0 ? `https://covers.openlibrary.org/b/id/${id}-L.jpg?default=false` : undefined;
const capaDaEdicao = (edicao?: Edicao) => ({ capa: capaDaOpenLibrary(edicao?.cover_i), edicao: chaveDaEdicaoOpenLibrary(edicao?.key) });
const colecoes = /\b(?:adaptation|adapted|adaptad[ao]|connections|kit|omnibus|boxed|series|trilogy|trilogia|collection|colecao)\b/;
const limparTitulo = (titulo: string) => titulo.replace(/\s*(?:\([^)]*\)|\[[^\]]*\])\s*$/, "").replace(/\s+[-–]\s+edi[cç][aã]o\b.*$/i, "")
  .replace(/(?<=\p{Ll}{2})\.$/u, "").replace(/^(.+?),\s*(O|A|Os|As|Um|Uma)$/, "$2 $1").trim() || titulo;
const porEditora = (editoras: string[]) => `publisher:(${editoras.map(nome => `"${nome}"`).join(" OR ")})`;
const emIngles = /\b(?:the|of|and|to|with|from|for|an|by|on|at|is|my)\b/;
const legivel = (titulo: string) => !/[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]|[\u02b9\u0361\ufe20-\ufe23]/u.test(titulo);
const isbnLegivel = (isbn: string, principal?: string) => {
  const codigo = isbn.length === 10 ? "978" + isbn : isbn;
  return /^978(?:85|65|972|989)/.test(codigo) || (principal !== "por" && /^(?:978[01]|9798)/.test(codigo));
};
const chaveBase = (titulo: string) => chaveDoTitulo(limparTitulo(titulo).split(/:| [-–] /)[0]);
const semelhantes = (titulo: string, outro: string) => relevancia(normalizar(titulo), outro) > 0 || relevancia(normalizar(outro), titulo) > 0;
const mesmaGrafia = (titulo: string, outro: string) => normalizar(titulo).replaceAll(" ", "") === normalizar(outro).replaceAll(" ", "");
const riqueza = (titulo: string) => titulo.match(/[^A-Za-z0-9 ]/g)?.length ?? 0;
const chaveCurta = (titulo: string) => normalizar(limparTitulo(titulo).replace(/['’]/g, "")).split(" ").filter(palavra => palavra.length > 3 || /\d/.test(palavra)).join(" ");
const conectivos = /(?<=[^\s:.!?–-]\s+)(?:E|De|Da|Do|Das|Dos|A|O|As|Os|Em|No|Na|Nos|Nas|Com|Por|Para|Um|Uma)(?=\s)/g;

async function consultarOpenLibrary(caminho: string, parametros: Record<string, string>, prazo: number, revalidate = 900) {
  const url = new URL("https://openlibrary.org" + caminho);
  url.search = new URLSearchParams(parametros).toString();
  const resposta = await fetch(url, { signal: AbortSignal.timeout(prazo), next: { revalidate } });
  if (!resposta.ok) throw new Error("Open Library indisponível");
  return resposta.json();
}

async function chavesDoAutor(autor: string): Promise<string[]> {
  const dados: { docs: Autor[] } = await consultarOpenLibrary("/search/authors.json",
    { q: autor, limit: "20", fields: "key,name,alternate_names,work_count" }, 5000, 86400);
  return dados.docs.filter(item => /^OL\d+A$/.test(item.key) && item.work_count &&
    [item.name ?? "", ...item.alternate_names ?? []].some(nome => mesmoAutor(nome, autor)))
    .sort((a, b) => (b.work_count ?? 0) - (a.work_count ?? 0)).slice(0, 8).map(item => item.key);
}

async function livrosDaOpenLibrary(q: string, limite: number, inicio = 0, prazo = 6500) {
  const dados: { docs: Livro[]; numFound?: number; num_found?: number } = await consultarOpenLibrary("/search.json", {
    q, lang: "pt", sort: "readinglog", limit: String(limite), offset: String(inicio),
    fields: "key,title,author_name,author_key,first_publish_year,cover_i,ratings_average,language,edition_count,editions,editions.key,editions.title,editions.cover_i,editions.language,editions.isbn",
  }, prazo);
  return { livros: dados.docs, mais: inicio + limite < (dados.numFound ?? dados.num_found ?? 0) };
}

async function titulosEmIngles(livros: Livro[]) {
  const titulos = new Map<string, Traducao>();
  const chaves = livros.map(livro => livro.key).filter(chave => /^\/works\/OL\d+W$/.test(chave));
  const busca = await livrosDaOpenLibrary(`key:(${chaves.join(" OR ")}) language:eng`, chaves.length, 0, 4000).catch(() => null);
  for (const livro of busca?.livros ?? []) {
    const titulo = livro.editions?.docs?.[0]?.title;
    const edicoes = livro.edition_count ?? 0;
    if (titulo && edicoes > (titulos.get(chaveBase(titulo))?.edicoes ?? 0)) titulos.set(chaveBase(titulo), { chave: livro.key, edicoes });
  }
  return titulos;
}

function idiomaPrincipal(livros: Livro[]) {
  const contagem = new Map<string, number>();
  for (const idioma of livros.flatMap(livro => livro.language ?? [])) contagem.set(idioma, (contagem.get(idioma) ?? 0) + 1);
  return [...contagem].sort((a, b) => b[1] - a[1])[0]?.[0];
}

function mapearLivros(livros: Livro[], autor: string, chaves: string[], preferidas: Map<string, Edicao>[], ingleses: Map<string, Traducao>, google: Google | null) {
  const principal = idiomaPrincipal(livros);
  const nomeDoAutor = " " + normalizar(autor);
  const titulosDoGoogle = [...new Set([...google?.titulos ?? [], ...google?.obras.map(obra => obra.titulo) ?? []]
    .map(titulo => limparTitulo(titulo).split(/:| [-–] /)[0].trim()).filter(legivel))];
  const chavesDoGoogle = new Set(titulosDoGoogle.map(chaveBase));
  const edicoesPorTitulo = new Map<string, Edicao>();
  for (const edicao of preferidas.flatMap(edicoes => [...edicoes.values()])) {
    const chave = edicao.title ? chaveBase(edicao.title) : "";
    if (chave.length > 4 && (!edicoesPorTitulo.has(chave) || (edicao.cover_i && !edicoesPorTitulo.get(chave)?.cover_i))) edicoesPorTitulo.set(chave, edicao);
  }
  const candidatas = livros.flatMap((livro): { obra: Obra; chaves: string[]; qualidade: number }[] => {
    const autoria = livro.author_key ?? livro.author_name ?? [];
    const original = normalizar(livro.title ?? "");
    if (!/^\/works\/OL\d+W$/.test(livro.key) || !original || autoria.length > 4 || mesmoAutor(livro.title, autor) || /\s\/\s|\s[-–]\s.+\s[-–]\s/.test(livro.title) ||
      derivados.test(original) || especiais.test(original) || colecoes.test(original)) return [];
    if (!chaves.length && !livro.author_name?.some(nome => mesmoAutor(nome, autor))) return [];

    const confirmada = edicoesConfirmadas.find(edicao => edicao.chave === livro.key && mesmoAutor(edicao.autor, autor));
    const representante = livro.editions?.docs?.[0];
    const brasileira = preferidas.map(edicoes => edicoes.get(livro.key)).find(Boolean) ?? (representante?.isbn?.some(isbnBrasileiro) ? representante : undefined);
    const portuguesa = representante?.language?.join() === "por" ? representante : undefined;
    const idiomas = livro.language ?? [];
    if (!brasileira && !portuguesa && idiomas.length && (principal === "por" ? emIngles.test(original) || !idiomas.includes("por") :
      !idiomas.some(idioma => idioma === "por" || idioma === principal))) return [];
    if (!brasileira && !portuguesa && !idiomas.length && representante?.isbn?.length &&
      !representante.isbn.some(isbn => isbnLegivel(isbn, principal))) return [];
    const traducao = ingleses.get(chaveBase(livro.title));
    if (!confirmada && !brasileira && !portuguesa && traducao && traducao.chave !== livro.key && traducao.edicoes > (livro.edition_count ?? 0)) return [];

    const candidatos = [confirmada?.titulo, brasileira?.title, tituloCatalogado(autor, livro.title), portuguesa?.title, livro.title]
      .filter((titulo): titulo is string => !!titulo?.trim() && legivel(titulo)).map(limparTitulo);
    if (!candidatos.length) return [];
    const escolhido = candidatos[0];
    const validado = confirmada || chavesDoGoogle.has(chaveBase(escolhido)) ? escolhido :
      candidatos.find(outro => chavesDoGoogle.has(chaveBase(outro)) && semelhantes(outro, escolhido)) ?? escolhido;
    const grafias = confirmada ? [validado] : [validado, ...candidatos, ...titulosDoGoogle].filter(outro => mesmaGrafia(outro, validado));
    const frequencia = (titulo: string) => grafias.filter(outro => outro === titulo).length;
    const grafado = grafias.reduce((melhor, outro) => (riqueza(outro) - riqueza(melhor) || frequencia(outro) - frequencia(melhor)) > 0 ? outro : melhor);
    const daEdicao = !titulosDoGoogle.includes(grafado) && [brasileira?.title, portuguesa?.title].some(outro => outro && limparTitulo(outro) === grafado);
    const caixaAlta = !/\p{Ll}/u.test(grafado.replace(conectivos, "")) && /\p{Lu}{3}/u.test(grafado);
    const ajustado = confirmada ? grafado : caixaAlta ? grafado.toLocaleLowerCase("pt-BR") :
      daEdicao ? grafado.replace(conectivos, palavra => palavra.toLowerCase()) : grafado;
    const titulo = ajustado.replace(/^\p{Ll}/u, letra => letra.toLocaleUpperCase("pt-BR")).normalize();

    if (mesmoAutor(titulo, autor) || !legivel(titulo)) return [];
    const doGoogle = google?.brasileiras.find(obra => obra.capa && chaveBase(obra.titulo) === chaveBase(titulo));
    const equivalente = brasileira ? undefined : edicoesPorTitulo.get(chaveBase(titulo));
    const opcoes: (Pick<Obra, "capa" | "edicao" | "paginas"> | undefined)[] = [
      confirmada, capaDaEdicao(brasileira), capaDaEdicao(equivalente), doGoogle, capaDaEdicao(portuguesa),
      { capa: capaDaOpenLibrary(livro.cover_i), edicao: livro.cover_i === representante?.cover_i ? chaveDaEdicaoOpenLibrary(representante?.key) : undefined },
      capaDaEdicao(representante), google?.obras.find(obra => obra.capa && chaveBase(obra.titulo) === chaveBase(titulo)),
    ];
    const edicaoDaObra = opcoes.find(opcao => opcao?.capa);
    const capa = edicaoDaObra?.capa;
    if (!capa) return [];
    const capas = [...new Set(opcoes.flatMap(opcao => opcao?.capa ? [opcao.capa] : []))];
    const capaAlternativa = capas.find(outra => new URL(outra).host !== new URL(capa).host) ?? capas[1];
    const autores = [...new Set(livro.author_name?.map((nome, indice) => chaves.includes(livro.author_key?.[indice] ?? "") ||
      nomeDoAutor.endsWith(" " + normalizar(nome)) ? autor : nome))];
    return [{ obra: { id: livro.key, titulo, autores, detalhe: [autores.join(", "), livro.first_publish_year].filter(Boolean).join(" · "),
      capa, capaAlternativa, edicao: edicaoDaObra?.edicao ?? edicaoDaCapa(capa), paginas: edicaoDaObra?.paginas, media: livro.ratings_average },
      chaves: [livro.key, chaveBase(titulo), chaveBase(livro.title), chaveCurta(titulo), chaveCurta(livro.title)].filter(chave => chave.length > 4),
      qualidade: confirmada ? 3 : brasileira || equivalente?.cover_i ? 2 : portuguesa ? 1 : 0 }];
  });

  const obras: { obra: Obra; qualidade: number }[] = [];
  const posicoes = new Map<string, number>();
  for (const { obra, chaves: chavesDaObra, qualidade } of candidatas) {
    const posicao = chavesDaObra.map(chave => posicoes.get(chave)).find(indice => indice !== undefined);
    if (posicao === undefined) obras.push({ obra, qualidade });
    else if (qualidade > obras[posicao].qualidade) {
      const { id, autores, detalhe, media } = obras[posicao].obra;
      obras[posicao] = { obra: { ...obra, id, autores, detalhe, media: media ?? obra.media }, qualidade };
    }
    chavesDaObra.forEach(chave => posicoes.set(chave, posicao ?? obras.length - 1));
  }
  return obras.map(({ obra }) => obra);
}

export async function GET(request: Request) {
  const parametros = new URL(request.url).searchParams;
  const autor = parametros.get("nome")?.trim() ?? null;
  const pagina = Number(parametros.get("pagina") ?? 1);
  if (!autorValido(autor) || !Number.isSafeInteger(pagina) || pagina < 1) return Response.json({}, { status: 400 });

  const google = buscarAutorNoGoogle(autor).catch(() => null);
  const chaves = await chavesDoAutor(autor).catch(() => null);
  const consulta = chaves?.length ? `author_key:(${chaves.join(" OR ")})` : `author:"${autor.replace(/["\\]/g, " ")}"`;
  const [biblioteca, ...buscas] = !chaves ? [null] : await Promise.all([
    livrosDaOpenLibrary(consulta, porPagina, (pagina - 1) * porPagina).catch(() => null),
    livrosDaOpenLibrary(`${consulta} ${porEditora(editorasDeReferencia)}`, 100).catch(() => null),
    ...editorasBrasileiras.map(editoras => livrosDaOpenLibrary(`${consulta} language:por ${porEditora(editoras)}`, 100).catch(() => null)),
  ]);
  const preferidas = buscas.map(busca => new Map<string, Edicao>(busca?.livros.flatMap((livro): [string, Edicao][] => {
    const edicao = livro.editions?.docs?.[0];
    return edicao?.title?.trim() ? [[livro.key, edicao]] : [];
  })));
  if (biblioteca && (biblioteca.livros.length || pagina > 1)) {
    const semTitulo = biblioteca.livros.some(livro => !preferidas.some(edicoes => edicoes.has(livro.key)) &&
      livro.editions?.docs?.[0]?.language?.join() !== "por");
    const ingleses = semTitulo ? await titulosEmIngles(biblioteca.livros) : new Map<string, Traducao>();
    const obras = mapearLivros(biblioteca.livros, autor, chaves ?? [], preferidas, ingleses, await google);
    if (obras.length || pagina > 1) return Response.json({ obras, mais: biblioteca.mais, fonte: "biblioteca" });
  }
  if (pagina > 1) return Response.json({}, { status: 503 });

  const doGoogle = await google;
  if (doGoogle?.obras.length) return Response.json({ obras: doGoogle.obras, fonte: "google", mais: false });

  const obras = selecao.livros.filter(obra => autoresDaObra(obra).some(nome => mesmoAutor(nome, autor)));
  if (obras.length) return Response.json({ obras, fonte: "grifo", mais: false });
  if (biblioteca?.mais) return Response.json({ obras, mais: true, fonte: "biblioteca" });
  return Response.json({ obras, mais: false }, { status: biblioteca ? 200 : 503 });
}
