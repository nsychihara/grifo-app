import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { armazenamento } from "./armazenamento";
import { BotaoFavoritos, type useAcompanhamento } from "./acompanhamento";
import { Capa } from "./busca";
import { selecao, type Obra, type Secao } from "./catalogo";
import { chaveOrdemFavoritos, lerOrdemFavoritos, limiteFavoritos } from "./chaves";
import { Ficha, PainelObra } from "./detalhes";

type Lugar = { esquerda: number; topo: number; direita: number; base: number };
type Arrasto = {
  id: string; ponteiro: number; x: number; y: number; largura: number; altura: number;
  deslocamentoX: number; deslocamentoY: number; lugares: Lugar[]; destino: number;
};

function destinoDoArrasto(galeria: HTMLUListElement, lugares: Lugar[], x: number, y: number) {
  const limites = galeria.getBoundingClientRect();
  if (x < limites.left || x > limites.right || y < limites.top || y > limites.bottom) return -1;
  const horizontal = x - limites.left + galeria.scrollLeft;
  const vertical = y - limites.top;
  let destino = -1;
  let distancia = Infinity;
  for (const [indice, lugar] of lugares.entries()) {
    const dx = Math.max(0, lugar.esquerda - horizontal, horizontal - lugar.direita);
    const dy = Math.max(0, lugar.topo - vertical, vertical - lugar.base);
    const distanciaAoLugar = dx * dx + dy * dy;
    if (distanciaAoLugar < distancia) {
      destino = indice;
      distancia = distanciaAoLugar;
    }
  }
  return destino;
}

function reposicionar(obras: Obra[], id: string, destino: number) {
  const origem = obras.findIndex(item => item.id === id);
  if (origem === -1 || destino < 0 || destino >= obras.length || origem === destino) return obras;
  const nova = [...obras];
  nova.splice(origem, 1);
  nova.splice(destino, 0, obras[origem]);
  return nova;
}

function capaDoFavorito(item: Obra, secao: Secao, largura?: number) {
  if (secao === "livros") return <Capa obra={item} tamanhoLivro="resultado" />;
  const tamanhos = largura ? largura + "px" : "(max-width: 540px) 30vw, 132px";
  return <span className="pelicula"><Capa obra={item} tamanhos={tamanhos} /></span>;
}

function legendaDoFavorito(item: Obra, secao: Secao) {
  return secao === "livros" ? <span>{item.titulo}</span> : <span><b>{item.titulo}</b><small>{item.detalhe.replaceAll(" · ", "\u00a0·\u00a0")}</small></span>;
}

export function FavoritosPublicos({ favoritos, secao, abrir }: { favoritos: Obra[]; secao: Secao; abrir: (obra: Obra) => void }) {
  return <section className="favoritos-perfil" data-secao={secao} aria-labelledby="titulo-favoritos-publicos">
    <div className="cabecalho-favoritos"><h2 id="titulo-favoritos-publicos">Favoritos</h2></div>
    <ul className={secao === "livros" ? "prateleira prateleira-perfil" : "galeria-favoritos"}>
      {favoritos.map(item => <li key={item.id}>
        <button className={secao === "livros" ? undefined : "favorito-perfil"} type="button" aria-label={"Ver ficha de " + item.titulo} aria-haspopup="dialog"
          onClick={() => abrir(item)}>{capaDoFavorito(item, secao)}{legendaDoFavorito(item, secao)}</button>
      </li>)}
    </ul>
  </section>;
}

export function FavoritosPerfil({ favoritos, favoritar, secao, abrirDiario }: Pick<ReturnType<typeof useAcompanhamento>, "favoritos" | "favoritar"> & {
  secao: Secao; abrirDiario: () => void;
}) {
  const [obra, selecionar] = useState<Obra>();
  const [expandido, expandir] = useState(false);
  const [ordem, definirOrdem] = useState<string[]>([]);
  const [rascunho, definirRascunho] = useState<string[] | null>(null);
  const [salvando, definirSalvando] = useState(false);
  const [erro, avisar] = useState("");
  const [movimento, anunciar] = useState("");
  const [previa, definirPrevia] = useState<Arrasto>();
  const modal = useRef<HTMLDialogElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const botaoOrdem = useRef<HTMLButtonElement>(null);
  const galeria = useRef<HTMLUListElement>(null);
  const arrasto = useRef<Arrasto>(null);
  const quadro = useRef(0);
  const posicoesAnteriores = useRef<Map<string, { x: number; y: number }>>(null);
  const animacoes = useRef(new WeakMap<HTMLElement, Animation>());
  const chave = chaveOrdemFavoritos(secao);

  useEffect(() => {
    function carregar() {
      try { definirOrdem(lerOrdemFavoritos(armazenamento.getItem(chave) ?? "") ?? []); }
      catch { definirOrdem([]); }
    }
    carregar();
    window.addEventListener("storage", carregar);
    window.addEventListener("grifo-atualizado", carregar);
    return () => {
      window.removeEventListener("storage", carregar);
      window.removeEventListener("grifo-atualizado", carregar);
      cancelAnimationFrame(quadro.current);
    };
  }, [chave]);

  const posicoes = new Map((rascunho ?? ordem).map((id, i) => [id, i]));
  const ordenados = [...favoritos].sort((a, b) => (posicoes.get(a.id) ?? posicoes.size) - (posicoes.get(b.id) ?? posicoes.size));
  const editando = rascunho !== null;
  const visiveis = editando || expandido ? ordenados : ordenados.slice(0, limiteFavoritos);
  const exibidos = previa ? reposicionar(visiveis, previa.id, previa.destino) : visiveis;
  const arrastado = previa && ordenados.find(item => item.id === previa.id);
  const xPrevia = previa && Math.max(0, Math.min(previa.x - previa.deslocamentoX, innerWidth - previa.largura));
  const yPrevia = previa && Math.max(0, Math.min(previa.y - previa.deslocamentoY, innerHeight - previa.altura));

  function medirAntesDeMover() {
    const lista = galeria.current;
    if (!lista || posicoesAnteriores.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const { left, top } = lista.getBoundingClientRect();
    posicoesAnteriores.current = new Map(Array.from(lista.children, elemento => {
      const atual = elemento.getBoundingClientRect();
      return [elemento.getAttribute("data-favorito") ?? "", { x: atual.left - left, y: atual.top - top }];
    }));
  }

  useLayoutEffect(() => {
    const lista = galeria.current;
    const anteriores = posicoesAnteriores.current;
    posicoesAnteriores.current = null;
    if (!anteriores || !lista) return;
    const { left, top } = lista.getBoundingClientRect();
    const itens = Array.from(lista.children) as HTMLElement[];
    for (const item of itens) animacoes.current.get(item)?.cancel();
    for (const item of itens) {
      const antes = anteriores.get(item.dataset.favorito ?? "");
      if (!antes || item.dataset.arrastando === "true") continue;
      const depois = item.getBoundingClientRect();
      const x = antes.x + left - depois.left;
      const y = antes.y + top - depois.top;
      if (Math.abs(x) < 1 && Math.abs(y) < 1) continue;
      animacoes.current.set(item, item.animate([
        { transform: "translate3d(" + x + "px, " + y + "px, 0)" },
        { transform: "none" },
      ], { duration: 210, easing: "cubic-bezier(.2,.75,.25,1)" }));
    }
  });

  function mover(id: string, destino: number) {
    const nova = reposicionar(ordenados, id, destino);
    if (nova === ordenados || salvando) return;
    medirAntesDeMover();
    definirRascunho(nova.map(item => item.id));
    anunciar(nova[destino].titulo + " foi para a posição " + (destino + 1) + " de " + nova.length + ".");
  }

  function atualizarArrasto() {
    const atual = arrasto.current;
    if (!atual || !galeria.current) return;
    const margem = Math.min(88, innerHeight / 5);
    const distancia = atual.y < margem ? atual.y - margem : Math.max(0, atual.y - (innerHeight - margem));
    if (distancia) window.scrollBy(0, Math.max(-18, Math.min(18, distancia / 5)));
    const destino = destinoDoArrasto(galeria.current, atual.lugares, atual.x, atual.y);
    if (destino !== atual.destino) medirAntesDeMover();
    const proxima = { ...atual, destino };
    arrasto.current = proxima;
    definirPrevia(anterior => anterior?.x === proxima.x && anterior.y === proxima.y && anterior.destino === destino ? anterior : proxima);
    quadro.current = requestAnimationFrame(atualizarArrasto);
  }

  function iniciarArrasto(evento: PointerEvent<HTMLDivElement>, id: string) {
    const lista = galeria.current;
    if (!lista || evento.button !== 0 || arrasto.current || salvando) return;
    if (evento.pointerType === "touch" && !(evento.target as Element).closest(".alca-favorito")) return;
    evento.preventDefault();
    const { left, top, width, height } = evento.currentTarget.getBoundingClientRect();
    lista.setPointerCapture(evento.pointerId);
    const lugares = Array.from(lista.children, elemento => {
      const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = elemento as HTMLElement;
      return { esquerda: offsetLeft, topo: offsetTop, direita: offsetLeft + offsetWidth, base: offsetTop + offsetHeight };
    });
    arrasto.current = { id, ponteiro: evento.pointerId, x: evento.clientX, y: evento.clientY,
      largura: width, altura: height, deslocamentoX: evento.clientX - left, deslocamentoY: evento.clientY - top, lugares, destino: -1 };
  }

  function deslocarArrasto(evento: PointerEvent<HTMLUListElement>) {
    const atual = arrasto.current;
    if (atual?.ponteiro !== evento.pointerId) return;
    if (!quadro.current && Math.hypot(evento.clientX - atual.x, evento.clientY - atual.y) < 5) return;
    arrasto.current = { ...atual, x: evento.clientX, y: evento.clientY };
    if (!quadro.current) atualizarArrasto();
  }

  function cancelarArrasto() {
    if (!arrasto.current) return;
    if (quadro.current) medirAntesDeMover();
    cancelAnimationFrame(quadro.current);
    quadro.current = 0;
    arrasto.current = null;
    definirPrevia(undefined);
  }

  function soltarArrasto(evento: PointerEvent<HTMLUListElement>) {
    const atual = arrasto.current;
    if (atual?.ponteiro !== evento.pointerId) return;
    const destino = quadro.current && galeria.current ?
      destinoDoArrasto(galeria.current, atual.lugares, evento.clientX, evento.clientY) : -1;
    cancelarArrasto();
    if (destino >= 0) mover(atual.id, destino);
  }

  function fecharEdicao() {
    cancelarArrasto();
    definirRascunho(null);
    avisar("");
    anunciar("");
    requestAnimationFrame(() => (botaoOrdem.current ?? titulo.current)?.focus());
  }

  async function salvarOrdem() {
    if (salvando || arrasto.current) return;
    definirSalvando(true);
    avisar("");
    const ids = ordenados.map(item => item.id);
    try {
      await armazenamento.gravar(chave, JSON.stringify(ids));
      definirOrdem(ids);
      fecharEdicao();
    } catch { avisar("Não foi possível salvar a ordem. Tente novamente."); }
    finally { definirSalvando(false); }
  }

  const prateleira = secao === "livros";

  return <section className="favoritos-perfil" data-secao={secao} aria-labelledby="titulo-favoritos-perfil">
    <div className="cabecalho-favoritos">
      <h2 id="titulo-favoritos-perfil" tabIndex={-1} ref={titulo}>Favoritos</h2>
      {(favoritos.length > 1 || editando) && <div className="controles acoes-ordem-favoritos">
        <button type="button" ref={botaoOrdem} className={editando ? "salvar-ordem-favoritos" : undefined}
          aria-controls="galeria-favoritos" aria-disabled={salvando || !!previa}
          onClick={editando ? salvarOrdem : () => definirRascunho(ordenados.map(item => item.id))}>
          {editando ? "Salvar ordem" : "Reordenar"}
        </button>
        {editando && <button type="button" disabled={salvando} onClick={fecharEdicao}>Cancelar</button>}
        {!editando && favoritos.length > limiteFavoritos &&
          <button type="button" aria-expanded={expandido} aria-controls="galeria-favoritos" onClick={() => expandir(!expandido)}>
            {expandido ? "Mostrar menos" : "Ver todos (" + favoritos.length + ")"}
          </button>}
      </div>}
      {editando && <p className="ajuda-ordem-favoritos">Arraste pelo ícone na capa ou use as setas.</p>}
      {erro && <p role="alert">{erro}</p>}
      <span className="movimento-favoritos" role="status">{movimento}</span>
    </div>
    {favoritos.length === 0 ? <div className="favoritos-vazios">
      <p>Use “Favoritar” na ficha {secao === "livros" ? "de um livro" : "de um filme"} para destacar a obra aqui.</p>
      <div className="controles"><button type="button" onClick={abrirDiario}>Buscar {secao}</button></div>
    </div> : <ul className={prateleira ? "prateleira prateleira-perfil" : "galeria-favoritos"} id="galeria-favoritos" ref={galeria} onPointerMove={deslocarArrasto}
      onPointerUp={soltarArrasto}
      onLostPointerCapture={evento => { if (evento.target === evento.currentTarget) cancelarArrasto(); }}
      onPointerCancel={evento => { if (arrasto.current?.ponteiro === evento.pointerId) cancelarArrasto(); }}>
      {exibidos.map((item, indice) => {
        const capa = capaDoFavorito(item, secao);
        const legenda = legendaDoFavorito(item, secao);
        return <li key={item.id} data-favorito={item.id} data-arrastando={previa?.id === item.id}>
          {editando ? <>
            <div className={prateleira ? "livro-ordenavel" : "favorito-perfil"}>
              <div className="capa-ordenavel" onPointerDown={evento => iniciarArrasto(evento, item.id)}
                onDragStart={evento => evento.preventDefault()}>
                {capa}<span className="alca-favorito" aria-hidden="true">⠿</span>
              </div>
              {legenda}
            </div>
            <div className="controles setas-favoritos">
              <button type="button" aria-label={"Mover " + item.titulo + " para antes"} aria-disabled={salvando || !!previa || indice === 0}
                onClick={() => { if (!arrasto.current) mover(item.id, indice - 1); }}>←</button>
              <button type="button" aria-label={"Mover " + item.titulo + " para depois"} aria-disabled={salvando || !!previa || indice === exibidos.length - 1}
                onClick={() => { if (!arrasto.current) mover(item.id, indice + 1); }}>→</button>
            </div>
          </> : <button className={prateleira ? undefined : "favorito-perfil"} type="button" aria-label={"Ver ficha de " + item.titulo} aria-haspopup="dialog"
            onClick={() => { selecionar({ ...selecao[secao].find(local => local.id === item.id), ...item }); modal.current?.showModal(); }}>
            {capa}{legenda}
          </button>}
        </li>;
      })}
    </ul>}
    {previa && arrastado && <div className="favorito-sendo-arrastado" aria-hidden="true" style={{
      width: previa.largura,
      transform: "translate3d(" + xPrevia + "px, " + yPrevia + "px, 0)",
    }}>{capaDoFavorito(arrastado, secao, previa.largura)}</div>}
    <PainelObra modal={modal} aoFechar={() => {
      if (obra && !favoritos.some(item => item.id === obra.id)) titulo.current?.focus();
      selecionar(undefined);
    }}>{obra && <>
      <Ficha key={obra.id} secao={secao} obra={obra} />
      <div className="controles"><BotaoFavoritos key={obra.id} obra={obra} favoritos={favoritos} favoritar={favoritar} /></div>
    </>}</PainelObra>
  </section>;
}
