import { useEffect, useRef, useState, type MouseEvent, type ReactNode, type RefObject } from "react";
import { Capa } from "./busca";
import { criarLista, guardarNaLista, lerListas } from "./listas";
import type { Obra, Secao } from "./catalogo";

function clicouNoFundo(evento: MouseEvent<HTMLDialogElement>) {
  if (evento.target !== evento.currentTarget) return false;
  const { left, right, top, bottom } = evento.currentTarget.getBoundingClientRect();
  return evento.clientX < left || evento.clientX >= right || evento.clientY < top || evento.clientY >= bottom;
}

export function PainelObra({ modal, aoFechar, children }: {
  modal: RefObject<HTMLDialogElement | null>;
  aoFechar: () => void;
  children: ReactNode;
}) {
  const pressionouFundo = useRef(false);

  return <dialog className="detalhe-obra" ref={modal} aria-labelledby="registrar"
    onPointerDown={evento => { pressionouFundo.current = clicouNoFundo(evento); }}
    onClick={evento => {
      if (pressionouFundo.current && clicouNoFundo(evento)) evento.currentTarget.close();
      pressionouFundo.current = false;
    }}
    onClose={() => { pressionouFundo.current = false; aoFechar(); }}>
    <button type="button" className="fechar-obra" onClick={() => modal.current?.close()} aria-label="Fechar detalhes">×</button>
    {children}
  </dialog>;
}

export function Ficha({ obra, secao }: { obra: Obra; secao: Secao }) {
  const [dados, definir] = useState<Partial<Obra> & { fonte?: string; ondeAssistir?: { tipo: string; servicos: { nome: string; logo: string }[] }[] }>({});
  const [carregando, carregar] = useState(true);
  const autor = obra.detalhe.split(" · ")[0];
  useEffect(() => {
    const controle = new AbortController();
    async function buscar() {
      try {
        const parametros = new URLSearchParams({ id: obra.id });
        if (secao === "livros") { parametros.set("titulo", obra.titulo); parametros.set("autor", autor); }
        const resposta = await fetch("/api/detalhe?" + parametros, {signal: controle.signal});
        if (resposta.ok) {
          const resultado = await resposta.json();
          if (!controle.signal.aborted) definir(resultado);
        }
      } catch {} finally { if (!controle.signal.aborted) carregar(false); }
    }
    buscar();
    return () => controle.abort();
  }, [obra.id, obra.titulo, autor, secao]);
  const ficha = { ...obra, ...dados, capaAlternativa: dados.capaAlternativa ?? (dados.capa && dados.capa !== obra.capa ? obra.capa : obra.capaAlternativa) };
  const fonte = dados.media !== undefined && dados.fonte ? dados.fonte : secao === "filmes" ? "TMDB" : obra.id.startsWith("google:") ? "Google Books" : "Open Library";
  return <>
    <div className="cabecalho-obra"><Capa key={ficha.capa} obra={ficha} validarProporcao={secao === "livros"} /><div>
      <small>{secao === "livros" ? "Livro" : "Filme"}</small><h2 id="registrar">{obra.titulo}</h2>
      <p>{obra.detalhe}</p><small>{typeof ficha.media === "number" ?
        "★ " + ficha.media.toLocaleString("pt-BR", {maximumFractionDigits:1}) + " / 5 · " + fonte :
        carregando ? "Consultando nota média…" : "Nota média indisponível"}</small>
    </div></div>
    <h3>Sinopse</h3><p className="sinopse">{(dados.fonte === "Google Books" ? dados.sinopse : undefined) || obra.sinopse || ficha.sinopse || (carregando ? "Carregando sinopse…" : "O catálogo não disponibilizou uma sinopse.")}</p>
    {secao === "filmes" && (carregando || dados.ondeAssistir) && <section className="onde-assistir"><h3>Onde assistir</h3>
      {carregando ? <p>Consultando streamings…</p> : dados.ondeAssistir?.length ? <div className="grupos-streaming">
        {dados.ondeAssistir.map(grupo => <div key={grupo.tipo}><small>{grupo.tipo}</small><ul>
          {grupo.servicos.map(servico => <li key={servico.nome}><img src={servico.logo} alt={servico.nome} title={servico.nome} width={44} height={44} /></li>)}
        </ul></div>)}
      </div> : <p>Não está em nenhum streaming no Brasil no momento.</p>}
      {dados.ondeAssistir && <small className="fonte-streaming">Dados de JustWatch</small>}
    </section>}
  </>;
}

export function DestinoLista({ obra, secao }: { obra: Obra; secao: Secao }) {
  const [listas, definir] = useState<ReturnType<typeof lerListas>>([]);
  const [destino, escolher] = useState("");
  const [nome, renomear] = useState("");
  const [aviso, avisar] = useState("");
  const tipo = secao === "livros" ? "estante" : "sessão";
  useEffect(() => {
    function atualizar() {
      try { definir(lerListas(secao)); }
      catch { avisar("Não foi possível ler suas listas."); }
    }
    atualizar();
    window.addEventListener("storage", atualizar);
    window.addEventListener("grifo-atualizado", atualizar);
    return () => { window.removeEventListener("storage", atualizar); window.removeEventListener("grifo-atualizado", atualizar); };
  }, [secao]);
  const lista = listas.find(item => item.id === destino);
  const incluida = lista?.obras.some(item => item.id === obra.id);
  return <details className="destino"><summary>Adicionar a uma {tipo}</summary>
    <form onSubmit={async evento => {
      evento.preventDefault();
      try {
        const id = lista?.id ?? await criarLista(secao, nome);
        escolher(id);
        await guardarNaLista(id, obra);
        avisar("Obra adicionada a “" + (lista?.nome ?? nome.trim()) + "”.");
      } catch { avisar("Não foi possível adicionar a obra."); }
      try { definir(lerListas(secao)); } catch {}
    }}>
      <label>Destino<select value={destino} onChange={e => { escolher(e.target.value); avisar(""); }}>
        <option value="">Nova {tipo}</option>
        {listas.map(item => <option key={item.id} value={item.id}>{item.nome}</option>)}
      </select></label>
      {!lista && <label>Nome da {tipo}<input value={nome} onChange={e => renomear(e.target.value)} required maxLength={100} /></label>}
      <div className="controles"><button disabled={incluida || (!lista && !nome.trim())}>{incluida ? "Já adicionada" : "Adicionar"}</button></div>
      <small role="status">{aviso}</small>
    </form>
  </details>;
}
