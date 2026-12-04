import { useEffect, useRef, useState } from "react";
import { useAcompanhamento } from "./acompanhamento";
import { chaveDoTitulo } from "./autoria";
import { Capa } from "./busca";
import type { Obra } from "./catalogo";
import { PainelObra } from "./detalhes";
import { FichaDoDiario } from "./ficha-diario";

const creditoDoCatalogo = {
  biblioteca: "Por registros de leitura na Open Library",
  google: "Por número de avaliações no Google Books",
  grifo: "Da seleção do Grifo",
};

type Catalogo = { obras: Obra[]; mais: boolean; fonte?: keyof typeof creditoDoCatalogo };

function anoDaObra(obra: Obra) {
  return /(?:^| · )(\d{4})$/.exec(obra.detalhe)?.[1];
}

export function PaginaAutor({ autor }: { autor: string }) {
  const [catalogo, definir] = useState<Catalogo>({ obras: [], mais: false });
  const [pedido, pedir] = useState({ pagina: 1 });
  const [carregando, carregar] = useState(true);
  const [erro, falhar] = useState(false);
  const [mensagem, avisar] = useState("");
  const [obra, selecionar] = useState<Obra>();
  const titulo = useRef<HTMLHeadingElement>(null);
  const modal = useRef<HTMLDialogElement>(null);
  const acompanhamento = useAcompanhamento("livros");

  useEffect(() => {
    const anterior = document.title;
    document.title = autor + " · Grifo";
    titulo.current?.focus({ preventScroll: true });
    return () => { document.title = anterior; };
  }, [autor]);
  useEffect(() => {
    const controle = new AbortController();
    const parametros = new URLSearchParams({ nome: autor, pagina: String(pedido.pagina) });
    async function buscar() {
      try {
        const resposta = await fetch("/api/autor?" + parametros, { signal: controle.signal });
        if (!resposta.ok) throw new Error();
        const dados: Catalogo = await resposta.json();
        if (controle.signal.aborted) return;
        definir(anterior => {
          const obras = pedido.pagina === 1 ? [] : [...anterior.obras];
          const titulos = new Set(obras.map(item => chaveDoTitulo(item.titulo)));
          const ids = new Set(obras.map(item => item.id));
          for (const item of dados.obras) {
            const chave = chaveDoTitulo(item.titulo);
            if (ids.has(item.id) || titulos.has(chave)) continue;
            titulos.add(chave);
            ids.add(item.id);
            obras.push(item);
          }
          return { ...dados, obras };
        });
      } catch { if (!controle.signal.aborted) falhar(true); }
      finally { if (!controle.signal.aborted) carregar(false); }
    }
    void buscar();
    return () => controle.abort();
  }, [autor, pedido]);

  function buscarPagina(pagina: number) {
    carregar(true);
    falhar(false);
    pedir({ pagina });
  }

  function abrirObra(item: Obra) {
    selecionar(item);
    avisar("");
    modal.current?.showModal();
  }

  const [destaque, ...livros] = catalogo.obras;
  return <main className="pagina-autor" data-secao="livros">
    <a className="voltar-autor" href="/" onClick={evento => {
      if (!history.state?.grifoVoltarDoAutor || evento.button !== 0 || evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey) return;
      evento.preventDefault();
      history.back();
    }}><span aria-hidden="true">←</span> Voltar</a>
    <header className="cabecalho-autor">
      <h1 ref={titulo} tabIndex={-1}>{autor}</h1>
      {destaque && <div className="destaque-autor">
        <div className="destaque-autor-capa"><Capa obra={destaque} tamanhoLivro="destaque" /></div>
        <div className="destaque-autor-texto">
          <small>Em destaque</small>
          <h2>{destaque.titulo}</h2>
          {anoDaObra(destaque) && <p>{anoDaObra(destaque)}</p>}
          <button type="button" className="ver-ficha" onClick={() => abrirObra(destaque)} aria-label={"Ver ficha de " + destaque.titulo}>Ver ficha</button>
        </div>
      </div>}
    </header>
    {(!destaque || livros.length > 0 || catalogo.mais || carregando || erro || mensagem) && <section className="estante-autor catalogo-editorial" aria-labelledby="livros-do-autor">
      <div className="titulo-estante-autor">
        <h2 id="livros-do-autor">{destaque ? "Mais livros" : "Livros"}</h2>
        {catalogo.fonte && <small>{creditoDoCatalogo[catalogo.fonte]}</small>}
      </div>
      {mensagem && <p className="estado-autor aviso-autor" role="status">{mensagem}</p>}
      {livros.length > 0 && <ul className="resultados">{livros.map(item => <li key={item.id}>
        <button type="button" className="obra" onClick={() => abrirObra(item)} aria-label={"Ver ficha de " + item.titulo}>
          <Capa obra={item} tamanhoLivro="resultado" carregamento="lazy" />
          <span><b>{item.titulo}</b>{anoDaObra(item) && <small>{anoDaObra(item)}</small>}</span>
          <span className="mais" aria-hidden="true">+</span>
        </button>
      </li>)}</ul>}
      {carregando && <p className="estado-autor" role="status">Carregando livros…</p>}
      {erro && <p className="estado-autor" role="status">Não foi possível carregar os livros agora.</p>}
      {!carregando && !erro && !destaque && !catalogo.mais && <p className="estado-autor">Nenhum livro disponível no catálogo.</p>}
      {erro || catalogo.mais ? <div className="controles paginas-autor"><button type="button" disabled={carregando} onClick={() => buscarPagina(pedido.pagina + Number(!erro))}>
        {erro ? "Tentar novamente" : "Carregar mais livros"}
      </button></div> : null}
    </section>}
    <PainelObra modal={modal} aoFechar={() => selecionar(undefined)}>{obra && <FichaDoDiario key={obra.id} obra={obra} secao="livros" acompanhamento={acompanhamento} priorizarCapa
      fechar={() => modal.current?.close()} avisar={avisar} />}</PainelObra>
  </main>;
}
