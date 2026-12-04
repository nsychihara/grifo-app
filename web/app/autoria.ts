import { normalizar } from "./api/busca/relevancia";
import type { Obra } from "./catalogo";

export function autorValido(nome: string | null): nome is string {
  return !!nome && nome.length <= 160 && /\p{L}/u.test(nome) && !/[\p{Cc}/]/u.test(nome) &&
    !/^(?:(?:autor(?:a)? )?desconhecid[oa]|anonim[oa]|sem autor|unknown)$/.test(normalizar(nome));
}

export function autoresDaObra(obra: Obra) {
  return [...new Set((obra.autores ?? obra.detalhe.split(" · ")[0].split(", ")).map(nome => nome.trim()).filter(autorValido))];
}

export function mesmoAutor(nome: string, outro: string) {
  const chave = (valor: string) => normalizar(valor.replace(/^([^,]+),\s*(.+)$/, "$2 $1"));
  return chave(nome) === chave(outro);
}

export function chaveDoTitulo(titulo: string) {
  return normalizar(titulo).replace(/^(?:[ao]s?|the|el|la|los|las|le|les) /, "");
}

export function enderecoDoAutor(nome: string) {
  return "/autores/" + encodeURIComponent(nome);
}

export function autorDoEndereco(caminho: string) {
  const trecho = /^\/autores\/([^/]+)\/?$/.exec(caminho)?.[1];
  if (!trecho) return null;
  try {
    const nome = decodeURIComponent(trecho).trim();
    return autorValido(nome) ? nome : null;
  } catch { return null; }
}
