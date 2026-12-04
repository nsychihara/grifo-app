import { useContext, useEffect, useRef, useState, type MouseEvent, type ReactNode, type RefObject } from "react";
import Link from "next/link";
import { BotaoAssisti } from "./assisti";
import { autorDoEndereco, autoresDaObra, enderecoDoAutor } from "./autoria";
import { Capa } from "./busca";
import { ComentariosResenha } from "./comentarios";
import { PerfilDaConta } from "./conta";
import { criarLista, guardarNaLista, lerListas } from "./listas";
import { selecao, type Obra, type Secao } from "./catalogo";
import { Avatar, Curtir } from "./pessoas";
import { abrirPessoa, consultar, haQuanto, nomeDe, type Atividade } from "./social";

// Frases sobre edição, venda ou coleção não contam a história; o resumo as pula, mas o texto completo continua disponível.
const fraseEditorial = /\b(edição|edições|editora|coleção|projeto gráfico|relançad\w*|direitos de publicação|prefácio|posfácio|exemplares|best-?sellers?|mais vendidos?|lançamento|traduzido para)\b|https?:\/\/|\[\d+\]|^-{3,}/i;

function resumirSinopse(texto: string, limite = 480) {
  const frases = texto.trim().split(/\n+/).flatMap(paragrafo => paragrafo.replace(/([.!?…]["”»)]?)\s+/g, "$1\n").split("\n")
    .map((frase, i) => ({ frase: frase.trim(), abreParagrafo: i === 0 }))).filter(({ frase }) => frase && !fraseEditorial.test(frase));
  const limpo = frases.map(({ frase, abreParagrafo }, i) => (i ? abreParagrafo ? "\n" : " " : "") + frase).join("");
  if (!limpo) return null;
  if (limpo.length <= limite * 1.3) return limpo === texto.trim() ? null : limpo;
  let resumo = "";
  for (const { frase, abreParagrafo } of frases) {
    if (resumo && abreParagrafo && resumo.length >= 200) break;
    const proximo = resumo + (resumo ? abreParagrafo ? "\n" : " " : "") + frase;
    if (proximo.length > limite && (resumo.length >= 250 || proximo.length > limite * 1.5)) break;
    resumo = proximo;
    if (resumo.length > limite) break;
  }
  return resumo || frases[0].frase.slice(0, frases[0].frase.lastIndexOf(" ", limite)).replace(/[,;:\s]+$/, "") + "…";
}

function Sinopse({ texto }: { texto: string }) {
  const [inteira, mostrar] = useState(false);
  const resumo = resumirSinopse(texto);
  return <>
    <p className="sinopse">{resumo && !inteira ? resumo : texto}</p>
    {resumo && <button type="button" className="mais-sinopse" aria-expanded={inteira} onClick={() => mostrar(!inteira)}>
      {inteira ? "Mostrar menos" : "Ler sinopse completa"}</button>}
  </>;
}

function QuemVoceSegue({ obra }: { obra: Obra }) {
  const usuario = useContext(PerfilDaConta)?.perfil?.usuario;
  const [atividades, definir] = useState<Atividade[]>([]);
  useEffect(() => {
    if (!usuario) return;
    let ativo = true;
    consultar<{ atividades: Atividade[] }>({ ver: "obra", id: obra.id }).then(dados => { if (ativo) definir(dados.atividades); }).catch(() => {});
    return () => { ativo = false; };
  }, [obra.id, usuario]);
  if (!atividades.length) return null;
  return <section className="quem-segue"><h3>Quem você segue</h3>
    <ul>{atividades.map(({ pessoa, registro, curtidas, curti }) => <li key={pessoa.usuario + registro.id}>
      <button type="button" className="abrir-pessoa" onClick={evento => { evento.currentTarget.closest("dialog")?.close(); abrirPessoa(pessoa.usuario); }}>
        <Avatar pessoa={pessoa} tamanho={32} />
        <span><b>{nomeDe(pessoa)}</b><small><span className="nota-registro">{registro.nota === null ? "Assistido" : "★ " + registro.nota + "/5"}</span> · {haQuanto(registro.data)}</small></span>
      </button>
      {registro.resenha.trim() && <>
        <p className="resenha">{registro.resenha}</p>
        <ComentariosResenha usuario={pessoa.usuario} registro={registro.id}>
          <Curtir autor={pessoa} registro={registro.id} curtidas={curtidas} curti={curti} />
        </ComentariosResenha>
      </>}
    </li>)}</ul>
  </section>;
}

function clicouNoFundo(evento: MouseEvent<HTMLDialogElement>) {
  if (evento.target !== evento.currentTarget) return false;
  const { left, right, top, bottom } = evento.currentTarget.getBoundingClientRect();
  return evento.clientX < left || evento.clientX >= right || evento.clientY < top || evento.clientY >= bottom;
}

export function PainelObra({ modal, aoFechar, children, rotulo = "registrar" }: {
  modal: RefObject<HTMLDialogElement | null>;
  aoFechar: () => void;
  children: ReactNode;
  rotulo?: string;
}) {
  const pressionouFundo = useRef(false);

  return <dialog className="detalhe-obra" ref={modal} aria-labelledby={rotulo}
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

export function Ficha({ obra, secao, mostrarAssisti = true, priorizarCapa = false, acoes }: {
  obra: Obra; secao: Secao; mostrarAssisti?: boolean; priorizarCapa?: boolean; acoes?: ReactNode;
}) {
  const [dados, definir] = useState<Partial<Obra> & { fonte?: string; direcao?: string[]; elenco?: string[]; ondeAssistir?: { tipo: string; servicos: { nome: string; logo: string }[] }[] }>({});
  const [carregando, carregar] = useState(true);
  const autores = secao === "livros" ? autoresDaObra(obra) : [];
  const [credito, ano] = obra.detalhe.split(" · ");
  const autor = autores[0] ?? credito;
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
  const capaPrincipal = priorizarCapa ? obra.capa : undefined;
  const capaAlternativa = capaPrincipal
    ? [obra.capaAlternativa, dados.capa, dados.capaAlternativa].find(capa => capa && capa !== capaPrincipal)
    : dados.capaAlternativa ?? (dados.capa && dados.capa !== obra.capa ? obra.capa : obra.capaAlternativa);
  const ficha = { ...obra, ...dados, capa: capaPrincipal ?? dados.capa ?? obra.capa, capaAlternativa };
  const sinopseDoGrifo = selecao.livros.find(local => local.id === obra.id)?.sinopse;
  const fonte = dados.media !== undefined && dados.fonte ? dados.fonte : secao === "filmes" ? "TMDB" : obra.id.startsWith("google:") ? "Google Books" : "Open Library";
  const exibirAssisti = secao === "filmes" && mostrarAssisti;
  return <>
    <div className="cabecalho-obra"><Capa key={ficha.capa} obra={ficha} tamanhoLivro={secao === "livros" ? "resultado" : undefined} /><div>
      <small>{secao === "livros" ? "Livro" : "Filme"}</small><h2 id="registrar">{obra.titulo}</h2>
      {autores.length ? <p className="autores-da-obra">{autores.map((nome, indice) => {
        const endereco = enderecoDoAutor(nome);
        return <span key={nome}>{indice > 0 && ", "}<Link href={endereco} prefetch={false} onClick={evento => {
          if (evento.button !== 0 || evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey) return;
          evento.preventDefault();
          evento.currentTarget.closest("dialog")?.close();
          if (autorDoEndereco(location.pathname) === nome) return;
          history.pushState({ grifoVoltarDoAutor: true }, "", endereco);
          window.scrollTo(0, 0);
        }}>{nome}</Link></span>;
      })}{ano && " · " + ano}</p> : <p>{[obra.detalhe, dados.direcao?.join(" e ")].filter(Boolean).join(" · ")}</p>}
      {dados.elenco?.length > 0 && <p>{dados.elenco.join(", ")}</p>}<small>{typeof ficha.media === "number" ?
        "★ " + ficha.media.toLocaleString("pt-BR", {maximumFractionDigits:1}) + " / 5 · " + fonte :
        carregando ? "Consultando nota média…" : "Nota média indisponível"}</small>
    </div></div>
    <h3>Sinopse</h3><Sinopse texto={sinopseDoGrifo || (dados.fonte === "Google Books" ? dados.sinopse : undefined) || obra.sinopse || ficha.sinopse || (carregando ? "Carregando sinopse…" : "O catálogo não disponibilizou uma sinopse.")} />
    {secao === "filmes" && (carregando || dados.ondeAssistir) && <section className="onde-assistir"><h3>Onde assistir</h3>
      {carregando ? <p>Consultando streamings…</p> : dados.ondeAssistir?.length ? <div className="grupos-streaming">
        {dados.ondeAssistir.map(grupo => <div key={grupo.tipo}><small>{grupo.tipo}</small><ul>
          {grupo.servicos.map(servico => <li key={servico.nome}><img src={servico.logo} alt={servico.nome} title={servico.nome} width={44} height={44} /></li>)}
        </ul></div>)}
      </div> : <p>Não está em nenhum streaming no Brasil no momento.</p>}
      {dados.ondeAssistir && <small className="fonte-streaming">Dados de JustWatch</small>}
    </section>}
    <QuemVoceSegue obra={obra} />
    {(exibirAssisti || acoes) && <div className="controles">
      {exibirAssisti && <BotaoAssisti key={obra.id} obra={obra} />}
      {acoes}
    </div>}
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
