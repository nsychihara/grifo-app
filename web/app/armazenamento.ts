import { chaveDoGrifo } from "./chaves";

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
  const dados = await resposta.json();
  if (!resposta.ok) throw new Error(dados.erro || "Não foi possível acessar a conta.");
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
    const titular = conta;
    if (!titular) {
      if (valor === null) localStorage.removeItem(chave);
      else localStorage.setItem(chave,valor);
      return;
    }
    await emOrdem(async () => {
      if (titular !== conta) throw new Error("A conta mudou.");
      await requisitar({acao:"gravar",conta:titular,dados:{[chave]:valor}});
      if (valor === null) itens.delete(chave);
      else itens.set(chave,valor);
    });
  },
};
