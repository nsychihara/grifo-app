import type { Progresso } from "./acompanhamento";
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

export function resumir(registros: Registro[], progressos: Progresso[], ano: number) {
  const obras = new Set(registros.map(r => r.obra.id));
  const noAno = new Set(registros.filter(r => new Date(r.data).getFullYear() === ano).map(r => r.obra.id));
  for (const p of progressos) {
    if (p.concluido || p.anosConcluidos?.length || p.conclusaoSemData) obras.add(p.obra.id);
    if (p.anosConcluidos?.includes(ano)) noAno.add(p.obra.id);
  }
  const avaliacoes = registros.flatMap(item => item.nota === null ? [] : [item.nota]);
  return {
    concluidas: obras.size,
    realizadas: noAno.size,
    notas: [1, 2, 3, 4, 5].map(n => registros.filter(r => r.nota === n).length),
    resenhas: registros.filter(r => r.resenha.trim()).length,
    unidades: progressos.reduce((soma, p) => soma + p.atual, 0),
    avaliacoes,
    media: avaliacoes.length ? (avaliacoes.reduce((total, nota) => total + nota, 0) / avaliacoes.length)
      .toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : null,
  };
}
