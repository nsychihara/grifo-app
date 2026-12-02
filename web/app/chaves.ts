import type { Secao } from "./catalogo";

export const limiteFavoritos = 5;
export const prefixoWatchlist = "grifo.acompanhamento.v1.filmes.watchlist.";
export const prefixoOrdemFavoritos = "grifo.ordem-favoritos.v1.";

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
  return /^grifo\.(diario\.v1\.[\w-]+|listas\.v1\.(livros|filmes)\.[\w-]+\.(nome|obra\..+)|acompanhamento\.v1\.((livros|filmes)\.(favorito|progresso)|filmes\.watchlist)\..+|meta\.v1\.(livros|filmes)\.\d{4}|ordem-favoritos\.v1\.(livros|filmes))$/.test(chave);
}
