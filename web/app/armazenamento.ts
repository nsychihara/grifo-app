import { chaveDoGrifo, podeGravarFavoritos, prefixoFavoritos } from "./chaves";
import type { Secao } from "./catalogo";

type Estado = { conta: string | null; dados?: Record<string,string> };
let conta: string | null = null;
let itens = new Map<string,string>();
let fila: Promise<unknown> = Promise.resolve();

export function emOrdem<T>(operacao: () => Promise<T>) {
  const proxima = fila.then(operacao);
  fila = proxima.catch(() => {});
  return proxima;
}

export async function requisitar(corpo?: object) {
  const resposta = await fetch("/api/conta", corpo ? {
    method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(corpo),
  } : {cache:"no-store"});
  const dados = await resposta.json().catch(() => null);
  if (!resposta.ok || !dados || typeof dados !== "object") throw new Error(dados?.erro || "Não foi possível acessar a conta. Tente novamente.");
  return dados;
}

export function aplicar(estado: Estado) {
  conta = estado.conta;
  itens = new Map(Object.entries(estado.dados || {}));
}

export function dadosLocais() {
  return Object.fromEntries(Object.keys(localStorage).filter(chaveDoGrifo).map(k => [k, localStorage.getItem(k)]));
}

export const armazenamento = {
  chaves: () => conta ? Array.from(itens.keys()) : Object.keys(localStorage),
  getItem: (chave: string) => conta ? itens.get(chave) ?? null : localStorage.getItem(chave),
  async gravar(chave: string, valor: string | null) {
    await armazenamento.gravarDados({[chave]: valor});
  },
  async gravarDados(dados: Record<string, string | null>) {
    const titular = conta;
    const alteracoes = Object.entries(dados);
    if (!titular) {
      for (const [chave, valor] of alteracoes) {
        if (valor === null) localStorage.removeItem(chave);
        else localStorage.setItem(chave, valor);
      }
      return;
    }
    await emOrdem(async () => {
      if (titular !== conta) throw new Error("A conta mudou.");
      await requisitar({acao:"gravar",conta:titular,dados});
      for (const [chave, valor] of alteracoes) {
        if (valor === null) itens.delete(chave);
        else itens.set(chave, valor);
      }
    });
  },
  async gravarFavoritos(secao: Secao, dados: Record<string, string | null>) {
    const titular = conta;
    const prefixo = prefixoFavoritos(secao);
    const alteracoes = Object.entries(dados);

    await emOrdem(async () => {
      if (titular !== conta) throw new Error("A conta mudou. Tente novamente.");
      if (!titular) {
        function salvarLocalmente() {
          const atuais = new Set(Object.keys(localStorage).filter(chave => chave.startsWith(prefixo)));
          if (!podeGravarFavoritos(atuais, alteracoes)) {
            throw new Error("Seus favoritos mudaram. Confira a lista e tente novamente.");
          }
          for (const [chave, valor] of alteracoes) {
            if (valor !== null) localStorage.setItem(chave, valor);
          }
          for (const [chave, valor] of alteracoes) {
            if (valor === null) localStorage.removeItem(chave);
          }
        }
        if (navigator.locks) await navigator.locks.request(prefixo, salvarLocalmente);
        else salvarLocalmente();
        return;
      }
      try {
        const resultado = await requisitar({acao:"gravar",conta:titular,dados});
        for (const chave of itens.keys()) {
          if (chave.startsWith(prefixo)) itens.delete(chave);
        }
        for (const [chave, valor] of Object.entries<string>(resultado.favoritos)) itens.set(chave, valor);
      } catch (erro) {
        const estado = await requisitar().catch(() => null);
        if (estado?.conta === titular) aplicar(estado);
        throw erro;
      }
    });
  },
};
