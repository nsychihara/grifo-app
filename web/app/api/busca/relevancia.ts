export function normalizar(texto: string) {
  return texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().match(/[\p{L}\p{N}]+/gu)?.join(" ") ?? "";
}

function distancia(a: string, b: string) {
  let anterior = Array.from({length: b.length + 1}, (_, i) => i);
  let penultima = anterior;
  for (let i = 1; i <= a.length; i++) {
    const atual = [i];
    for (let j = 1; j <= b.length; j++) {
      atual[j] = Math.min(atual[j - 1] + 1, anterior[j] + 1, anterior[j - 1] + Number(a[i - 1] !== b[j - 1]));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        atual[j] = Math.min(atual[j], penultima[j - 2] + 1);
      }
    }
    penultima = anterior;
    anterior = atual;
  }
  return anterior[b.length];
}

export function relevancia(consulta: string, titulo: string) {
  const texto = normalizar(titulo);
  if (texto === consulta) return 4;
  if (texto.startsWith(consulta)) return 3;
  if (texto.split(" ").some((_, i, palavras) => palavras.slice(i).join(" ").startsWith(consulta))) return 2;
  const termos = consulta.split(" ");
  if (termos.every(termo => texto.split(" ").some(palavra => palavra.startsWith(termo) ||
    (termo.length >= 4 && distancia(termo, palavra) <= (termo.length >= 8 ? 2 : 1))))) return 1;
  return 0;
}

export function alternativas(consulta: string) {
  const termos = consulta.split(" ").filter(termo => termo.length >= 4).sort((a, b) => b.length - a.length);
  const primeiro = termos[0];
  if (!primeiro) return [];
  return [...new Set([termos[1], primeiro.slice(0, Math.max(3, primeiro.length - 3)), primeiro.slice(-Math.max(4, primeiro.length - 3))])]
    .filter(termo => termo && termo !== consulta).slice(0, 3);
}
