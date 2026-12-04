"use client";

import { FilmesAssistidos } from "./assisti";
import { autorDoEndereco } from "./autoria";
import { PaginaAutor } from "./autor";
import { Comunidade } from "./comunidade";
import { Conta } from "./conta";
import { ComentariosResenha } from "./comentarios";
import { PaginaAssistidos } from "./lista-assistidos";
import { PerfilPessoa } from "./pessoa";
import { PainelResenha } from "./painel-resenha";
import { usuarioDoEndereco } from "./social";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { usePathname } from "next/navigation";
import { type Secao, type Obra, type Registro } from "./catalogo";

import { Busca, Capa } from "./busca";
import { CartaoProgresso, useAcompanhamento } from "./acompanhamento";
import { Listas } from "./listas";

import { selecao } from "./catalogo";
import { PainelObra } from "./detalhes";
import { Estrelas, FichaDoDiario } from "./ficha-diario";
import { Perfil } from "./perfil";
import { lerRegistros } from "./registros";
import { nomeDeTransicao, transicao } from "./transicao";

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
  return <Conta><FilmesAssistidos><Inicio /><PainelResenha /></FilmesAssistidos></Conta>;
}

function destinoAssistidos(caminho: string) {
  if (/^\/assistidos\/?$/.test(caminho)) return {usuario: null};
  const perfil = /^(.+)\/assistidos\/?$/.exec(caminho)?.[1];
  const usuario = perfil ? usuarioDoEndereco(perfil) : null;
  return usuario ? {usuario} : null;
}

const areasSalvas = ["diario", "listas", "perfil", "comunidade"] as const;

function telaSalva() {
  try {
    const [secao, area] = (sessionStorage.getItem("grifo-tela") ?? "").split(" ");
    return { secao: secao === "filmes" ? "filmes" : "livros", area: areasSalvas.find(salva => salva === area) ?? "diario" } as const;
  } catch { return { secao: "livros", area: "diario" } as const; }
}

function Inicio() {
  const caminho = usePathname();
  const autor = autorDoEndereco(caminho);
  const assistidos = destinoAssistidos(caminho);
  const [salva] = useState(telaSalva);
  const [secao, setSecao] = useState<Secao>(salva.secao);
  const [pessoa, setPessoa] = useState(() => typeof window === "undefined" ? null : usuarioDoEndereco(location.pathname));
  const [area, setArea] = useState<"diario" | "listas" | "perfil" | "comunidade" | "pessoa">(pessoa ? "pessoa" : salva.area);
  const [termoTopo, setTermoTopo] = useState("");
  const [buscaTopo, setBuscaTopo] = useState({ termo: "", envio: 0 });
  const [visitouDiario, marcarVisita] = useState(!autor && !assistidos);
  const areaAnterior = useRef<typeof area>(salva.area);

  const secaoAtual = assistidos ? "filmes" : autor ? "livros" : secao;

  function sairDaPagina(endereco = "/") {
    const atual = location.pathname;
    if (autorDoEndereco(atual) || destinoAssistidos(atual)) history.pushState(null, "", endereco);
  }

  function irPara(destino: typeof area) {
    if (autor || assistidos) setSecao(secaoAtual);
    sairDaPagina();
    setArea(destino);
  }

  function voltarDosAssistidos() {
    if (assistidos?.usuario) {
      setSecao("filmes");
      setPessoa(assistidos.usuario);
      setArea("pessoa");
      sairDaPagina("/@" + assistidos.usuario);
    } else irPara("perfil");
    window.scrollTo(0, 0);
  }

  useEffect(() => {
    function abrirPerfil() {
      if (destinoAssistidos(location.pathname)) setSecao("filmes");
      sairDaPagina(); setArea("perfil");
    }
    function abrirPessoa(evento: Event) {
      const usuario = (evento as CustomEvent<string>).detail;
      if (destinoAssistidos(location.pathname)) setSecao("filmes");
      sairDaPagina("/@" + usuario);
      setPessoa(usuario);
      setArea("pessoa");
      window.scrollTo(0, 0);
    }
    function lerEndereco() {
      if (autorDoEndereco(location.pathname) || destinoAssistidos(location.pathname)) return;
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
    if (autor) return;
    if (assistidos) { document.title = "Filmes assistidos · Grifo"; return; }
    marcarVisita(true);
    if (area !== "pessoa") {
      areaAnterior.current = area;
      document.title = "Grifo · Diário de livros e filmes";
    }
    const endereco = area === "pessoa" && pessoa ? "/@" + pessoa : "/";
    if (location.pathname.toLowerCase() !== endereco) history.pushState(null, "", endereco);
  }, [area, pessoa, autor, assistidos?.usuario, !!assistidos]);

  useEffect(() => {
    try { sessionStorage.setItem("grifo-tela", secao + " " + (area === "pessoa" ? areaAnterior.current : area)); } catch {}
  }, [secao, area]);

  function buscarNoTopo(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const termo = termoTopo.trim();
    if (!termo) return;
    setBuscaTopo(anterior => ({ termo, envio: anterior.envio + 1 }));
    irPara("diario");
  }

  return <><header className="cabecalho-revista" data-secao={secaoAtual}>
    <button type="button" className="marca-revista" aria-label="Grifo, abrir diário" onClick={() => irPara("diario")}>
      <img src="/grifo-marca.png" width={76} height={54} alt="" />
      <strong>Grifo</strong>
    </button>
    <nav className="seletor-revista" aria-label="Seção">{(["livros", "filmes"] as const).map(s =>
    <button key={s} data-destino={s} aria-pressed={s === secaoAtual} onClick={evento => {
      if (s === secaoAtual) { if (autor || assistidos) irPara("diario"); return; }
      const { left, top, width, height } = evento.currentTarget.getBoundingClientRect();
      document.documentElement.style.setProperty("--origem-x", left + width / 2 + "px");
      document.documentElement.style.setProperty("--origem-y", top + height / 2 + "px");
      transicao(() => { if (autor || assistidos) irPara("diario"); setSecao(s); setTermoTopo(""); setBuscaTopo({ termo: "", envio: 0 }); }, s);
    }}><span className="icone-secao" aria-hidden="true" /><span className="rotulo-secao">{s === "livros" ? "Livros" : "Filmes"}</span></button>)}</nav>

    <nav className="atalhos" aria-label="Área da seção">
      <button aria-pressed={!autor && !assistidos && area === "diario"} onClick={() => irPara("diario")}>Diário</button>
      <button aria-pressed={!autor && !assistidos && area === "listas"} onClick={() => irPara("listas")}>{secaoAtual === "livros" ? "Estantes" : "Sessões"}</button>
      <button aria-pressed={!autor && !assistidos && area === "comunidade"} onClick={() => irPara("comunidade")}>Comunidade</button>
    </nav>
    {!assistidos && (autor || area !== "diario") && <form className="busca busca-topo" role="search" aria-label="Busca no cabeçalho" onSubmit={buscarNoTopo}>
      <input type="search" aria-label={secaoAtual === "filmes" ? "Buscar filme no cabeçalho" : "Buscar livro no cabeçalho"}
        placeholder={secaoAtual === "filmes" ? "Buscar filme" : "Buscar livro"}
        value={termoTopo} onChange={evento => setTermoTopo(evento.target.value)} maxLength={160} />
      <button disabled={!termoTopo.trim()}>Buscar</button>
    </form>}
    </header>
    {((!autor && !assistidos) || visitouDiario) && <div hidden={!!autor || !!assistidos}>
    {area === "listas" && <Listas key={secao} secao={secao} />}{area === "diario" && <Diario key={secao} secao={secao} buscaTopo={buscaTopo} />}{area === "perfil" && <Perfil key={secao} secao={secao} abrirDiario={() => setArea("diario")} />}
    {area === "comunidade" && <Comunidade key={secao} secao={secao} />}
    {area === "pessoa" && pessoa && <PerfilPessoa key={secao + pessoa} usuario={pessoa} secao={secao} abrirMeuPerfil={() => setArea("perfil")} />}
    </div>}
    {assistidos && <PaginaAssistidos usuario={assistidos.usuario} voltar={voltarDosAssistidos} />}
    {autor && <PaginaAutor key={autor} autor={autor} />}</>;
}

function Diario({ secao, buscaTopo }: { secao: Secao; buscaTopo: { termo: string; envio: number } }) {
  const livro = secao === "livros";
  const [registros, setRegistros] = useState<Registro[]>([]);
  const [mensagem, setMensagem] = useState("");
  const [obra, selecionar] = useState<Obra>();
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
  const { favoritos, progressos, atualizarProgresso } = acompanhamento;
  const emAndamento = progressos.filter(item => !item.concluido);
  const concluidos = progressos.filter(item => item.concluido);

  function abrirObra(item: Obra) {
    selecionar({ ...selecao[secao].find(local => local.id === item.id), ...item });
    modal.current?.showModal();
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
        {!registros.length && <p className="convite-andamento">{livro ? "Abra um livro, dê uma nota e salve no diário." : "Abra um filme e use “Salvar no diário” para registrar a sessão."} Cada registro aparece aqui com a data em que foi feito.</p>}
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
                {r.resenha.trim() && <p className="resenha">{r.resenha}</p>}
              </div>
              {r.resenha.trim() && <div className="interacoes-resenha"><ComentariosResenha registro={r.id} /></div>}
            </li>;
          })}</ol>
        </section>)}
      </section>
      <section className="favoritos-diario" aria-labelledby="titulo-favoritos">
        <div className="titulo"><h3 id="titulo-favoritos">Favoritos</h3><small>{favoritos.length}</small></div>
        {!favoritos.length && <p className="orientacao">Use o coração na ficha de uma obra para guardá-la aqui.</p>}
        {!!favoritos.length && <ul className="prateleira">{favoritos.map(item => <li key={item.id} style={{ viewTransitionName: nomeDeTransicao("favorito", item.id) }}>
          <button type="button" aria-label={"Abrir ficha de " + item.titulo} onClick={() => abrirObra(item)}><Capa obra={item} /><span>{item.titulo}</span></button>
        </li>)}</ul>}
      </section>
    </div>
    <PainelObra modal={modal} aoFechar={() => selecionar(undefined)}>{obra && <FichaDoDiario
      key={obra.id} obra={obra} secao={secao} acompanhamento={acompanhamento} registros={registros}
      fechar={() => modal.current?.close()} avisar={setMensagem} />}</PainelObra></main>;
}
