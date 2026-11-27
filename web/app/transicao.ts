import { flushSync } from "react-dom";

export function nomeDeTransicao(prefixo: string, id: string) {
  return prefixo + "-" + id.replace(/[^\w-]/g, "-");
}

export function transicao(mudar: () => void, tipo?: string) {
  if (!("startViewTransition" in document) || document.querySelector("dialog[open]") ||
    matchMedia("(prefers-reduced-motion: reduce)").matches) {
    mudar();
    return;
  }
  const raiz = document.documentElement;
  if (tipo) raiz.dataset.transicao = tipo;
  const atual = document.startViewTransition(() => flushSync(mudar));
  atual.ready.catch(() => {});
  atual.updateCallbackDone.catch(() => {});
  atual.finished.catch(() => {}).finally(() => {
    if (raiz.dataset.transicao === tipo) delete raiz.dataset.transicao;
  });
}
