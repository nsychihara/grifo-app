import { useContext, useEffect, useRef, useState, type FormEvent } from "react";
import { selecao, type Obra, type Secao } from "./catalogo";
import { PerfilDaConta } from "./conta";
import { Ficha, PainelObra } from "./detalhes";
import { CartaoAtividade, PessoaLinha } from "./pessoas";
import { consultar, type Atividade, type Pessoa } from "./social";

type Feed = { seguindo: Atividade[]; comunidade: Atividade[]; novos: Pessoa[] };

export function Comunidade({ secao }: { secao: Secao }) {
  const conta = useContext(PerfilDaConta);
  const livros = secao === "livros";
  const [feed, definirFeed] = useState<Feed>();
  const [aviso, avisar] = useState("");
  const [termo, definirTermo] = useState("");
  const [busca, definirBusca] = useState<{ termo: string; pessoas: Pessoa[] }>();
  const [buscando, definirBuscando] = useState(false);
  const [obra, selecionar] = useState<Obra>();
  const modal = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let ativo = true;
    function carregar() {
      consultar<Feed>({ ver: "feed", secao }).then(dados => { if (ativo) definirFeed(dados); })
        .catch(erro => { if (ativo) avisar(erro instanceof Error ? erro.message : "Não foi possível carregar a comunidade."); });
    }
    carregar();
    window.addEventListener("grifo-social", carregar);
    return () => { ativo = false; window.removeEventListener("grifo-social", carregar); };
  }, [secao]);

  async function buscar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const procurado = termo.trim();
    if (!procurado) return;
    definirBuscando(true); avisar("");
    try { definirBusca({ termo: procurado, pessoas: (await consultar<{ pessoas: Pessoa[] }>({ ver: "busca", termo: procurado })).pessoas }); }
    catch (erro) { avisar(erro instanceof Error ? erro.message : "Não foi possível buscar agora."); }
    finally { definirBuscando(false); }
  }

  function abrirObra(item: Obra) {
    selecionar({ ...selecao[secao].find(local => local.id === item.id), ...item });
    modal.current?.showModal();
  }

  return <main className="comunidade">
    <h1>Comunidade de <em>{secao}</em></h1>
    <form className="busca busca-pessoas" role="search" onSubmit={buscar}>
      <input type="search" aria-label="Buscar pessoas por @ ou nome" placeholder="Buscar pessoas por @ ou nome" maxLength={60}
        value={termo} onChange={evento => definirTermo(evento.target.value)} />
      <button disabled={!termo.trim() || buscando}>{buscando ? "Buscando…" : "Buscar"}</button>
    </form>
    <p role="status">{aviso}</p>
    {busca && <section className="resultado-pessoas" aria-labelledby="titulo-resultado-pessoas">
      <div className="titulo"><h2 id="titulo-resultado-pessoas">Pessoas</h2>
        <div className="controles"><button type="button" onClick={() => { definirBusca(undefined); definirTermo(""); }}>Limpar</button></div></div>
      {busca.pessoas.length ? <ul className="pessoas">{busca.pessoas.map(pessoa => <PessoaLinha key={pessoa.usuario} pessoa={pessoa} />)}</ul> :
        <p className="vazio">Ninguém encontrado com “{busca.termo}”.</p>}
    </section>}
    <div className="colunas comunidade-colunas">
      <section className="feed-comunidade" aria-labelledby="titulo-seguindo">
        <h2 id="titulo-seguindo">De quem você segue</h2>
        {!conta ? <div className="vazio"><p>Entre na sua conta para seguir pessoas e acompanhar o que elas andam {livros ? "lendo" : "assistindo"}.</p>
          <div className="controles"><button type="button" onClick={() => { window.scrollTo({ top: 0, behavior: "smooth" }); window.dispatchEvent(new Event("grifo-entrar")); }}>Entrar ou criar conta</button></div></div>
          : !feed ? !aviso && <p>Carregando…</p>
          : !feed.seguindo.length ? <p className="vazio">Quando quem você segue registrar {livros ? "livros" : "filmes"}, aparece aqui. Encontre gente nova em Novos no Grifo.</p>
          : <ol className="feed">{feed.seguindo.map(atividade => <li key={atividade.pessoa.usuario + atividade.registro.id}>
            <CartaoAtividade atividade={atividade} abrirObra={abrirObra} /></li>)}</ol>}
        {!!feed?.comunidade.length && <>
          <h2 className="titulo-agora">Agora na comunidade</h2>
          <ol className="feed">{feed.comunidade.map(atividade => <li key={atividade.pessoa.usuario + atividade.registro.id}>
            <CartaoAtividade atividade={atividade} abrirObra={abrirObra} /></li>)}</ol>
        </>}
      </section>
      <aside className="novos-grifo" aria-labelledby="titulo-novos">
        <h2 id="titulo-novos">Novos no Grifo</h2>
        {!feed ? null : feed.novos.length ? <ul className="pessoas">{feed.novos.map(pessoa => <PessoaLinha key={pessoa.usuario} pessoa={pessoa} />)}</ul> :
          <p className="vazio">Ainda não há outros perfis por aqui. Convide alguém pelo link do seu perfil.</p>}
      </aside>
    </div>
    <PainelObra modal={modal} aoFechar={() => selecionar(undefined)}>{obra && <Ficha key={obra.id} obra={obra} secao={secao} />}</PainelObra>
  </main>;
}
