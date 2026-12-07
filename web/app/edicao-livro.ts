export const idEdicaoOpenLibrary = /^\/books\/OL\d{1,12}M$/;
export const isbnDeEdicao = /^(?:\d{9}[\dX]|\d{13})$/;
export const idEdicaoGoogle = /^google:([\w-]{1,128})$/;

export function chaveDaEdicaoOpenLibrary(chave?: string) {
  const edicao = chave?.startsWith("/") ? chave : "/books/" + chave;
  return idEdicaoOpenLibrary.test(edicao) ? edicao : undefined;
}

export function paginasDaEdicao(valor: unknown) {
  return typeof valor === "number" && Number.isSafeInteger(valor) && valor > 0 ? valor : undefined;
}

export function edicaoDaCapa(capa?: string) {
  if (!capa) return;
  let url: URL;
  try { url = new URL(capa); } catch { return; }
  if (url.protocol !== "https:") return;
  if (url.hostname === "covers.openlibrary.org") {
    const isbn = /^\/b\/isbn\/(\d{9}[\dX]|\d{13})-[SML]\.jpg$/.exec(url.pathname)?.[1];
    if (isbn) return "isbn:" + isbn;
  }
  if (url.hostname === "books.google.com" && url.pathname.startsWith("/books")) {
    const id = url.searchParams.get("id");
    if (id && /^[\w-]{1,128}$/.test(id)) return "google:" + id;
  }
}
