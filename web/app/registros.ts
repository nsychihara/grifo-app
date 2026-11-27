import { armazenamento } from "./armazenamento";
import type { Registro, Secao } from "./catalogo";

export const prefixoDiario = "grifo.diario.v1.";

export function lerRegistros(secao: Secao) {
  const lista = armazenamento.chaves().filter(k => k.startsWith(prefixoDiario)).flatMap(k => {
    const valor = armazenamento.getItem(k);
    return valor ? [JSON.parse(valor) as Registro] : [];
  });
  return lista.filter(r => r.secao === secao).sort((a, b) => b.data.localeCompare(a.data));
}
