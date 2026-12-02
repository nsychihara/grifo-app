"use client";

import { armazenamento } from "./armazenamento";
import { BotaoAssisti, FilmesAssistidos } from "./assisti";
import { Comunidade } from "./comunidade";
import { Conta } from "./conta";
import { PerfilPessoa } from "./pessoa";
import { usuarioDoEndereco } from "./social";
import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { type Secao, type Obra, type Registro } from "./catalogo";

import { Busca, Capa } from "./busca";
import { BotaoFavoritos, BotaoWatchlist, CartaoProgresso, useAcompanhamento } from "./acompanhamento";
import { Listas } from "./listas";

import { selecao } from "./catalogo";
import { DestinoLista, Ficha, PainelObra } from "./detalhes";
import { Perfil } from "./perfil";
import { lerRegistros, prefixoDiario } from "./registros";
import { nomeDeTransicao, transicao } from "./transicao";

const rotulosDaNota = ["Ruim", "Regular", "Bom", "Muito bom", "Excelente"];
const desenhoDaEstrela = "M12 2.9l2.8 5.7 6.3.9-4.55 4.45 1.07 6.27L12 17.27l-5.62 2.95 1.07-6.27L2.9 9.5l6.3-.9z";

function Estrelas({ nota }: { nota: number }) {
  return <span className="estrelas" role="img" aria-label={nota + " de 5 estrelas"}>
    {[1,2,3,4,5].map(n => <svg key={n} viewBox="0 0 24 24" data-cheia={n <= nota} aria-hidden="true"><path d={desenhoDaEstrela} /></svg>)}
  </span>;
}

function agruparPorMes(registros: Registro[]) {
  const meses = new Map<string, Registro[]>();
  for (const registro of registros) {
    const data = new Date(registro.data);
    const chave = data.getFullYear() + "-" + data.getMonth();
    meses.set(chave, [...meses.get(chave) ?? [], registro]);
  }
  return [...meses];
}

function nomeDoMes(data: string) {
  const nome = new Date(data).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  return nome[0].toLocaleUpperCase("pt-BR") + nome.slice(1);
}

export default function Pagina() {
  return <Conta><FilmesAssistidos><Inicio /></FilmesAssistidos></Conta>;
}

function Inicio() {
  const [secao, setSecao] = useState<Secao>("livros");
  const [pessoa, setPessoa] = useState(() => typeof window === "undefined" ? null : usuarioDoEndereco(location.pathname));
  const [area, setArea] = useState<"diario" | "listas" | "perfil" | "comunidade" | "pessoa">(pessoa ? "pessoa" : "diario");
  const [termoTopo, setTermoTopo] = useState("");
  const [buscaTopo, setBuscaTopo] = useState({ termo: "", envio: 0 });
  const areaAnterior = useRef<typeof area>("diario");

  useEffect(() => {
    function abrirPerfil() { setArea("perfil"); }
    function abrirPessoa(evento: Event) {
      setPessoa((evento as CustomEvent<string>).detail);
      setArea("pessoa");
      window.scrollTo(0, 0);
    }
    function lerEndereco() {
      const usuario = usuarioDoEndereco(location.pathname);
      if (usuario) { setPessoa(usuario); setArea("pessoa"); }
      else setArea(atual => atual === "pessoa" ? areaAnterior.current : atual);
    }
    window.addEventListener("grifo-perfil", abrirPerfil);
    window.addEventListener("grifo-pessoa", abrirPessoa);
    window.addEventListener("popstate", lerEndereco);
    return () => {
      window.removeEventListener("grifo-perfil", abrirPerfil);
      window.removeEventListener("grifo-pessoa", abrirPessoa);
      window.removeEventListener("popstate", lerEndereco);
    };
  }, []);

  useEffect(() => {
    if (area !== "pessoa") {
      areaAnterior.current = area;
      document.title = "Grifo · Diário de livros e filmes";
    }
    const endereco = area === "pessoa" && pessoa ? "/@" + pessoa : "/";
    if (location.pathname.toLowerCase() !== endereco) history.pushState(null, "", endereco);
  }, [area, pessoa]);

  function buscarNoTopo(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const termo = termoTopo.trim();
    if (!termo) return;
    setBuscaTopo(anterior => ({ termo, envio: anterior.envio + 1 }));
    setArea("diario");
  }

  return <><header className="cabecalho-revista" data-secao={secao}>
    <button type="button" className="marca-revista" aria-label="Grifo, abrir diário" onClick={() => setArea("diario")}>
      <img src="/grifo-marca.png" width={76} height={54} alt="" />
      <strong>Grifo</strong>
    </button>
    <nav className="seletor-revista" aria-label="Seção">{(["livros", "filmes"] as const).map(s =>
    <button key={s} data-destino={s} aria-pressed={s === secao} onClick={evento => {
      if (s === secao) return;
      const { left, top, width, height } = evento.currentTarget.getBoundingClientRect();
      document.documentElement.style.setProperty("--origem-x", left + width / 2 + "px");
      document.documentElement.style.setProperty("--origem-y", top + height / 2 + "px");
      transicao(() => { setSecao(s); setTermoTopo(""); setBuscaTopo({ termo: "", envio: 0 }); }, s);
    }}><span className="icone-secao" aria-hidden="true" /><span className="rotulo-secao">{s === "livros" ? "Livros" : "Filmes"}</span></button>)}</nav>

    <nav className="atalhos" aria-label="Área da seção">
      <button aria-pressed={area === "diario"} onClick={() => setArea("diario")}>Diário</button>
      <button aria-pressed={area === "listas"} onClick={() => setArea("listas")}>{secao === "livros" ? "Estantes" : "Sessões"}</button>
      <button aria-pressed={area === "comunidade"} onClick={() => setArea("comunidade")}>Comunidade</button>
    </nav>
    {area !== "diario" && <form className="busca busca-topo" role="search" aria-label="Busca no cabeçalho" onSubmit={buscarNoTopo}>
      <input type="search" aria-label={secao === "filmes" ? "Buscar filme no cabeçalho" : "Buscar livro no cabeçalho"}
        placeholder={secao === "filmes" ? "Buscar filme" : "Buscar livro"}
        value={termoTopo} onChange={evento => setTermoTopo(evento.target.value)} maxLength={160} />
      <button disabled={!termoTopo.trim()}>Buscar</button>
    </form>}
    </header>
    {area === "listas" && <Listas key={secao} secao={secao} />}{area === "diario" && <Diario key={secao} secao={secao} buscaTopo={buscaTopo} />}{area === "perfil" && <Perfil key={secao} secao={secao} abrirDiario={() => setArea("diario")} />}
    {area === "comunidade" && <Comunidade key={secao} secao={secao} />}
    {area === "pessoa" && pessoa && <PerfilPessoa key={secao + pessoa} usuario={pessoa} secao={secao} abrirMeuPerfil={() => setArea("perfil")} />}</>;
}

function Diario({ secao, buscaTopo }: { secao: Secao; buscaTopo: { termo: string; envio: number } }) {
  const livro = secao === "livros";
  const [registros, setRegistros] = useState<Registro[]>([]);
  const [mensagem, setMensagem] = useState("");
  const [obra, selecionar] = useState<Obra>();
  const [nota, setNota] = useState(0);
  const [erro, setErro] = useState("");
  const modal = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    function carregar() {
      try {
        setRegistros(lerRegistros(secao));
      } catch { setMensagem("Não foi possível ler o diário deste navegador."); }
    }
    carregar();
    window.addEventListener("storage", carregar);
    window.addEventListener("grifo-atualizado", carregar);
    return () => { window.removeEventListener("storage", carregar); window.removeEventListener("grifo-atualizado", carregar); };
  }, [secao]);

  const acompanhamento = useAcompanhamento(secao);
  const { favoritos, watchlist, progressos, favoritar, alternarWatchlist, atualizarProgresso } = acompanhamento;
  const emAndamento = progressos.filter(item => !item.concluido);
  const concluidos = progressos.filter(item => item.concluido);
  const progresso = progressos.find(item => item.obra.id === obra?.id);

  function abrirObra(item: Obra) {
    selecionar({ ...selecao[secao].find(local => local.id === item.id), ...item });
    setNota(0);
    setErro("");
    modal.current?.showModal();
  }

  async function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!obra || !nota) { setErro("Selecione uma nota para registrar."); return; }
    const visto = !livro && registros.find(r => r.obra.id === obra.id && r.nota === null);
    const registro = { obra, nota, secao, id: visto ? visto.id : crypto.randomUUID(), data: visto ? visto.data : new Date().toISOString(), resenha: String(new FormData(evento.currentTarget).get("resenha") || "").trim() };
    try { await armazenamento.gravar(prefixoDiario + registro.id, JSON.stringify(registro)); }
    catch { setErro("O navegador não conseguiu salvar. Sua resenha continua aqui."); return; }
    modal.current?.close();
    transicao(() => { window.dispatchEvent(new Event("grifo-atualizado")); setMensagem("Registro salvo no diário."); });
  }

  return <main className="diario" data-secao={secao}><Busca key={buscaTopo.envio} termoInicial={buscaTopo.termo} editorial secao={secao} acao="Abrir obra" escolher={abrirObra} />
    <h2 className="titulo-diario">Minha atividade</h2>
    {!obra && acompanhamento.aviso && <p role="alert">{acompanhamento.aviso}</p>}
    {(livro || progressos.length > 0) && <section className="andamento-diario" aria-label={livro ? "Progresso de leitura" : "Progresso dos filmes"}>
      {(livro || emAndamento.length > 0) && <>
        <div className="titulo"><h3>{livro ? "Lendo agora" : "Assistindo agora"}</h3><small>{emAndamento.length}</small></div>
        <div className="trilho-andamento">
          {livro && !emAndamento.length && <p className="convite-andamento">Abra um livro e escolha “Estou lendo” para acompanhar as páginas.</p>}
          {emAndamento.map(item => <CartaoProgresso key={item.obra.id} item={item} secao={secao} atualizar={atualizarProgresso} abrir={abrirObra} />)}
        </div>
      </>}
      {!!concluidos.length && <details className="concluidas"><summary>{livro ? "Leituras concluídas" : "Filmes concluídos"} ({concluidos.length})</summary>
        <div className="lista-concluidas">{concluidos.map(item => <CartaoProgresso key={item.obra.id} item={item} secao={secao} atualizar={atualizarProgresso} abrir={abrirObra} />)}</div>
      </details>}
    </section>}
    <div className="corpo-diario">
      <section className="registros-diario" aria-labelledby="titulo-registros">
        <div className="titulo"><h3 id="titulo-registros">Meus registros</h3><small>{registros.length}</small></div>
        <div role="status">{mensagem}</div>
        {!registros.length && <p className="convite-andamento">{livro ? "Abra um livro, dê uma nota e salve no diário." : "Marque um filme com “Assisti” ou registre uma avaliação."} Cada registro aparece aqui com a data em que foi feito.</p>}
        {agruparPorMes(registros).map(([chave, doMes]) => <section className="mes-diario" key={chave} aria-label={nomeDoMes(doMes[0].data)}>
          <h4>{nomeDoMes(doMes[0].data)}</h4>
          <ol className="linha-do-tempo">{doMes.map(r => {
            const data = new Date(r.data);
            return <li key={r.id} style={{ viewTransitionName: nomeDeTransicao("registro", r.id) }}>
              <time dateTime={r.data}><span className="dia">{data.getDate()}</span><small>{data.toLocaleDateString("pt-BR", { weekday: "short" })}</small></time>
              <button type="button" className="capa-registro" tabIndex={-1} aria-hidden="true" onClick={() => abrirObra(r.obra)}><Capa obra={r.obra} /></button>
              <div className="texto-registro">
                <b><button className="titulo-obra" onClick={() => abrirObra(r.obra)}>{r.obra.titulo}</button></b>
                <small>{r.obra.detalhe}</small>
                {r.nota === null ? <small>Assistido</small> : <Estrelas nota={r.nota} />}
                {r.resenha && <p className="resenha">{r.resenha}</p>}
              </div>
            </li>;
          })}</ol>
        </section>)}
      </section>
      <section className="favoritos-diario" aria-labelledby="titulo-favoritos">
        <div className="titulo"><h3 id="titulo-favoritos">Favoritos</h3><small>{favoritos.length}</small></div>
        {!favoritos.length && <p className="orientacao">Use “Favoritar” na ficha de uma obra para guardá-la aqui.</p>}
        {!!favoritos.length && <ul className="prateleira">{favoritos.map(item => <li key={item.id} style={{ viewTransitionName: nomeDeTransicao("favorito", item.id) }}>
          <button type="button" aria-label={"Abrir ficha de " + item.titulo} onClick={() => abrirObra(item)}><Capa obra={item} /><span>{item.titulo}</span></button>
        </li>)}</ul>}
      </section>
    </div>
    <PainelObra modal={modal} aoFechar={() => selecionar(undefined)}>{obra && <>
    <Ficha key={obra.id} obra={obra} secao={secao} mostrarAssisti={false} />
    <div className={livro ? "controles" : "controles acoes-filme"} key={`controles-${obra.id}`}>
      {!livro && <BotaoAssisti obra={obra} />}
      <BotaoFavoritos obra={obra} favoritos={favoritos} favoritar={favoritar} />
      {livro ? <button type="button" disabled={!!progresso && !progresso.concluido}
        onClick={() => { modal.current?.close(); void atualizarProgresso({ obra, atual: 0, total: progresso?.total ?? null, concluido: false }); }}>
        {progresso && !progresso.concluido ? "Em andamento" : "Estou lendo"}
      </button> : <BotaoWatchlist marcado={watchlist.some(item => item.id === obra.id)} alternar={() => alternarWatchlist(obra)} />}
    </div>
    {acompanhamento.aviso && <p role="alert">{acompanhamento.aviso}</p>}
    <DestinoLista obra={obra} secao={secao} />
    <form onSubmit={salvar}><h3>Registrar no diário</h3><fieldset className="avaliar"><legend>Sua nota<small>{nota ? nota + " de 5 · " + rotulosDaNota[nota - 1] : "Escolha de 1 a 5"}</small></legend>
      <div className="escala-nota">{[1,2,3,4,5].map(n => <label key={n} className="estrela" data-ativa={n <= nota} style={{ "--i": n } as CSSProperties}><input type="radio" name="nota" required aria-label={n + " de 5, " + rotulosDaNota[n - 1]} checked={nota === n} onChange={() => setNota(n)} /><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d={desenhoDaEstrela} /></svg></span></label>)}</div></fieldset>
    <label>Sua resenha<textarea name="resenha" rows={5} placeholder="O que ficou com você?" /></label>
    <p role="alert">{erro}</p><div className="acoes"><button type="button" onClick={() => modal.current?.close()}>Cancelar</button><button className="principal">Salvar no diário</button></div></form></>}</PainelObra></main>;
}
