import type { Progresso } from "./acompanhamento";
import { armazenamento } from "./armazenamento";
import { marcacaoAntiga, prefixoAssistidos } from "./chaves";
import type { Obra, Registro, Secao } from "./catalogo";

export const prefixoDiario = "grifo.diario.v1.";

function lerItens<T>(prefixo: string): T[] {
  return armazenamento.chaves().filter(k => k.startsWith(prefixo)).flatMap(k => {
    const valor = armazenamento.getItem(k);
    return valor ? [JSON.parse(valor) as T] : [];
  });
}

export function lerRegistros(secao: Secao) {
  return lerItens<Registro>(prefixoDiario).filter(r => r.secao === secao && !marcacaoAntiga(r)).sort((a, b) => b.data.localeCompare(a.data));
}

export function lerMarcacoesAssistidos() {
  const antigas = lerItens<Registro>(prefixoDiario).filter(marcacaoAntiga);
  return { antigas, obras: [...antigas.map(registro => registro.obra), ...lerItens<Obra>(prefixoAssistidos)] };
}

export function resumir(registros: Registro[], progressos: Progresso[], ano: number, assistidos: Obra[] = []) {
  const obras = new Map(assistidos.map(obra => [obra.id, obra]));
  for (const { obra } of [...registros].reverse()) obras.set(obra.id, { ...obras.get(obra.id), ...obra });
  const noAno = new Set(registros.filter(r => new Date(r.data).getFullYear() === ano).map(r => r.obra.id));
  for (const p of progressos) {
    if ((p.concluido || p.anosConcluidos?.length || p.conclusaoSemData) && !obras.has(p.obra.id)) obras.set(p.obra.id, p.obra);
    if (p.anosConcluidos?.includes(ano)) noAno.add(p.obra.id);
  }
  const avaliacoes = registros.flatMap(item => item.nota === null ? [] : [item.nota]);
  return {
    concluidas: obras.size,
    obras: [...obras.values()],
    realizadas: noAno.size,
    notas: [1, 2, 3, 4, 5].map(n => registros.filter(r => r.nota === n).length),
    resenhas: registros.filter(r => r.resenha.trim()).length,
    unidades: progressos.reduce((soma, p) => soma + p.atual, 0),
    avaliacoes,
    media: avaliacoes.length ? (avaliacoes.reduce((total, nota) => total + nota, 0) / avaliacoes.length)
      .toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : null,
  };
}
