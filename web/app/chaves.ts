import type { Obra, Registro, Secao } from "./catalogo";

export const limiteFavoritos = 5;
export const prefixoWatchlist = "grifo.acompanhamento.v1.filmes.watchlist.";
export const prefixoQueroLer = "grifo.acompanhamento.v1.livros.quero-ler.";
export const prefixoAssistidos = "grifo.acompanhamento.v1.filmes.assistido.";
export const prefixoOrdemFavoritos = "grifo.ordem-favoritos.v1.";

export function marcacaoAntiga(registro: Registro) {
  return registro.secao === "filmes" && registro.id.startsWith("visto-") && registro.nota === null && !registro.resenha.trim();
}

export type ItemParaDepois = Obra & { adicionadoEm?: number };
export type ObraAssistida = Obra & { assistidoEm?: number };

export function prefixoParaDepois(secao: Secao) {
  return secao === "livros" ? prefixoQueroLer : prefixoWatchlist;
}

export function ordenarParaDepois(itens: ItemParaDepois[]) {
  return itens.sort((a, b) => (b.adicionadoEm ?? 0) - (a.adicionadoEm ?? 0) || a.titulo.localeCompare(b.titulo, "pt-BR"))
    .map(({ adicionadoEm: _adicionadoEm, ...obra }) => obra);
}

export function chaveOrdemFavoritos(secao: Secao) {
  return prefixoOrdemFavoritos + secao;
}

export function lerOrdemFavoritos(valor: string) {
  try {
    const ids: unknown = JSON.parse(valor);
    return Array.isArray(ids) && ids.every(id => typeof id === "string" && id.length > 0 && id.length <= 2048) &&
      new Set(ids).size === ids.length ? ids as string[] : null;
  } catch { return null; }
}

export function prefixoFavoritos(secao: Secao) {
  return "grifo.acompanhamento.v1." + secao + ".favorito.";
}

export function podeGravarFavoritos(atuais: ReadonlySet<string>, alteracoes: [string, string | null][]) {
  const inclusoes = alteracoes.filter(([chave, valor]) => valor !== null && !atuais.has(chave));
  const retiradas = alteracoes.filter(([, valor]) => valor === null);
  if (!inclusoes.length) return !retiradas.length || retiradas.length === alteracoes.length;
  return retiradas.every(([chave]) => atuais.has(chave)) &&
    atuais.size + inclusoes.length - retiradas.length <= limiteFavoritos;
}

export function chaveDoGrifo(chave: string) {
  return /^grifo\.(diario\.v1\.[\w-]+|listas\.v1\.(livros|filmes)\.[\w-]+\.(nome|obra\..+)|acompanhamento\.v1\.((livros|filmes)\.(favorito|progresso)|filmes\.(watchlist|assistido)|livros\.quero-ler)\..+|meta\.v1\.(livros|filmes)\.\d{4}|ordem-favoritos\.v1\.(livros|filmes))$/.test(chave);
}
