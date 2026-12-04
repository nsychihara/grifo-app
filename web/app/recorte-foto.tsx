import { useEffect, useLayoutEffect, useRef, useState } from "react";

const tamanho = 320;
const inicial = { x: 0, y: 0, zoom: 1 };
const setas = new Map([
  ["ArrowLeft", [-1, 0]], ["ArrowRight", [1, 0]], ["ArrowUp", [0, -1]], ["ArrowDown", [0, 1]],
]);

function limitar(imagem: ImageBitmap, { x, y, zoom }: typeof inicial) {
  const lado = Math.min(imagem.width, imagem.height) / zoom;
  const limiteX = (imagem.width / lado - 1) / 2;
  const limiteY = (imagem.height / lado - 1) / 2;
  return { x: Math.min(limiteX, Math.max(-limiteX, x)), y: Math.min(limiteY, Math.max(-limiteY, y)), zoom };
}

export function RecorteFoto({ arquivo, aoConfirmar, aoFechar }: {
  arquivo: File; aoConfirmar: (foto: string) => void; aoFechar: () => void;
}) {
  const modal = useRef<HTMLDialogElement>(null);
  const quadro = useRef<HTMLCanvasElement>(null);
  const arrasto = useRef<{ id: number; x: number; y: number } | null>(null);
  const [imagem, definirImagem] = useState<ImageBitmap>();
  const [enquadramento, enquadrar] = useState(inicial);
  const [aviso, definirAviso] = useState("");

  useEffect(() => {
    modal.current?.showModal();
    let ativa = true;
    let carregada: ImageBitmap | undefined;
    async function carregar() {
      try {
        const foto = await createImageBitmap(arquivo);
        if (!ativa) { foto.close(); return; }
        carregada = foto;
        definirImagem(foto);
      } catch {
        if (ativa) definirAviso("Escolha uma imagem JPG, PNG ou WebP válida.");
      }
    }
    void carregar();
    return () => { ativa = false; carregada?.close(); };
  }, [arquivo]);

  useLayoutEffect(() => {
    if (!imagem) return;
    const contexto = quadro.current?.getContext("2d");
    if (!contexto) return;
    const { x, y, zoom } = enquadramento;
    const lado = Math.min(imagem.width, imagem.height) / zoom;
    contexto.fillStyle = "#fffdf7";
    contexto.fillRect(0, 0, tamanho, tamanho);
    contexto.drawImage(imagem, (imagem.width - lado) / 2 - x * lado, (imagem.height - lado) / 2 - y * lado,
      lado, lado, 0, 0, tamanho, tamanho);
  }, [imagem, enquadramento]);

  function mover(x: number, y: number) {
    if (imagem) enquadrar(atual => limitar(imagem, { ...atual, x: atual.x + x, y: atual.y + y }));
  }

  function confirmar() {
    if (!imagem) return;
    try {
      const canvas = quadro.current;
      if (!canvas?.getContext("2d")) throw new Error();
      aoConfirmar(canvas.toDataURL("image/jpeg", 0.85));
      modal.current?.close();
    } catch { definirAviso("Não foi possível recortar a foto. Escolha outra imagem."); }
  }

  return <dialog ref={modal} className="recorte-foto" aria-labelledby="titulo-recorte-foto" onClose={aoFechar}>
    <h2 id="titulo-recorte-foto">Recortar foto</h2>
    {aviso ? <p role="alert">{aviso}</p> : <>
      <p>{imagem ? "Arraste a foto para ajustar o enquadramento." : "Preparando a foto…"}</p>
      <div className="moldura-recorte-foto" data-pronta={!!imagem}>
        <canvas ref={quadro} width={tamanho} height={tamanho} tabIndex={imagem ? 0 : -1} role="group"
          aria-label="Enquadramento da foto. Use as setas para mover."
          onKeyDown={evento => {
            const direcao = setas.get(evento.key);
            if (!direcao) return;
            evento.preventDefault();
            mover(direcao[0] * .04, direcao[1] * .04);
          }}
          onPointerDown={evento => {
            if (!imagem || evento.button !== 0 || arrasto.current) return;
            evento.currentTarget.setPointerCapture(evento.pointerId);
            arrasto.current = { id: evento.pointerId, x: evento.clientX, y: evento.clientY };
          }}
          onPointerMove={evento => {
            const anterior = arrasto.current;
            if (anterior?.id !== evento.pointerId) return;
            const lado = evento.currentTarget.getBoundingClientRect().width;
            mover((evento.clientX - anterior.x) / lado, (evento.clientY - anterior.y) / lado);
            arrasto.current = { id: evento.pointerId, x: evento.clientX, y: evento.clientY };
          }}
          onLostPointerCapture={evento => { if (arrasto.current?.id === evento.pointerId) arrasto.current = null; }} />
      </div>
      <label className="zoom-recorte-foto">Zoom
        <input type="range" min="1" max="3" step="0.01" value={enquadramento.zoom} disabled={!imagem}
          aria-valuetext={Math.round(enquadramento.zoom * 100) + "%"}
          onChange={evento => {
            const zoom = Number(evento.currentTarget.value);
            if (imagem) enquadrar(atual => limitar(imagem, { x: atual.x * zoom / atual.zoom, y: atual.y * zoom / atual.zoom, zoom }));
          }} />
      </label>
    </>}
    <div className="acoes">
      <button type="button" onClick={() => modal.current?.close()}>Cancelar</button>
      <button type="button" className="principal" disabled={!imagem || !!aviso} onClick={confirmar}>Usar foto</button>
    </div>
  </dialog>;
}
