import { useEffect, useRef, useState, type FormEvent } from "react";
import { livrosDaSemana, selecao, type Secao, type Obra } from "./catalogo";
import { transicao } from "./transicao";

const tamanhosDaCena = "(max-width: 1320px) 100vw, 1320px";

function fontesDaCena(cena: string) {
  return cena.includes("/w780/") ? cena + " 780w, " + cena.replace("/w780/", "/w1280/") + " 1280w" : undefined;
}

function cartazAmpliado(obra: Obra) {
  return { ...obra, capa: obra.capa?.replace("/w185/", "/w342/") };
}

const tamanhosDoCartaz = "(max-width: 540px) 30vw, (max-width: 760px) 21vw, (max-width: 1500px) 13.5vw, 205px";

function fontesDoCartaz(capa: string) {
  return /\/t\/p\/w(185|342)\//.test(capa) ? capa.replace(/\/w(185|342)\//, "/w185/") + " 185w, " + capa.replace(/\/w(185|342)\//, "/w342/") + " 342w" : undefined;
}

export function Capa({ obra, validarProporcao = false, tamanhos }: { obra: Obra; validarProporcao?: boolean; tamanhos?: string }) {
  const [carregada, setCarregada] = useState<string>();
  const [capaComErro, setCapaComErro] = useState<string>();
  const capa = capaComErro && capaComErro === obra.capa ? obra.capaAlternativa : obra.capa;

  function rejeitarCapa() {
    setCarregada(undefined);
    setCapaComErro(obra.capa);
  }

  return <span className="capa" aria-hidden="true"><i>{obra.titulo[0]?.toLocaleUpperCase("pt-BR")}</i>
    {capa && <img key={capa} src={capa} alt="" decoding="async" srcSet={tamanhos && fontesDoCartaz(capa)} sizes={tamanhos} data-carregada={carregada === capa}
      onLoad={({ currentTarget }) => {
        if (validarProporcao && currentTarget.naturalWidth > 2 * currentTarget.naturalHeight) {
          rejeitarCapa();
          return;
        }
        setCarregada(capa);
      }} onError={rejeitarCapa} />}
  </span>;
}

export function Busca({ secao, escolher, acao, editorial = false, incluidas = [], termoInicial = "" }: {
  secao: Secao;
  escolher: (obra: Obra) => void;
  acao: string;
  editorial?: boolean;
  termoInicial?: string;
  incluidas?: Obra[];
}) {
  const livro = secao === "livros";
  const consulta = useRef<AbortController | null>(null);
  const [termo, setTermo] = useState(termoInicial);
  const [obras, setObras] = useState(selecao[secao]);
  const [buscou, setBuscou] = useState(false);
  const [buscando, setBuscando] = useState(false);
  const [aviso, setAviso] = useState("");
  const [destaques, setDestaques] = useState<{ livros?: Obra[]; emAlta?: Obra[]; nosCinemas?: Obra[] }>({});
  const [destaque, destacar] = useState<string>();
  const [cenaComErro, marcarCenaComErro] = useState<string>();
  const [cenaAnterior, guardarCenaAnterior] = useState<string>();

  useEffect(() => {
    if (!editorial && !livro) return;
    let consultaDestaques: AbortController;
    let semana = livrosDaSemana();

    function carregarDestaques() {
      consultaDestaques?.abort();
      const controle = new AbortController();
      consultaDestaques = controle;
      fetch("/api/destaques?secao=" + secao, { signal: controle.signal })
        .then(resposta => resposta.ok ? resposta.json() : {})
        .then(dados => { if (!controle.signal.aborted) setDestaques(dados); })
        .catch(() => {});
    }
    carregarDestaques();

    const intervalo = livro ? window.setInterval(() => {
      const atual = livrosDaSemana();
      if (atual === semana) return;
      semana = atual;
      setDestaques({ livros: atual });
      carregarDestaques();
    }, 60_000) : undefined;
    return () => {
      consultaDestaques.abort();
      window.clearInterval(intervalo);
    };
  }, [editorial, livro, secao]);

  async function buscar(texto: string) {
    consulta.current?.abort();
    const controle = new AbortController();
    consulta.current = controle;
    setAviso(""); setBuscando(true); setBuscou(true); setObras([]);
    try {
      const resposta = await fetch("/api/busca?" + new URLSearchParams({ q: texto.trim(), secao }), { signal: controle.signal });
      if (!resposta.ok) throw new Error();
      const dados = await resposta.json();
      setObras(dados.obras); setAviso(dados.aviso || "");
    } catch { if (!controle.signal.aborted) setAviso("Não foi possível buscar. Tente novamente."); }
    finally { if (!controle.signal.aborted) setBuscando(false); }
  }

  useEffect(() => {
    if (termoInicial) void buscar(termoInicial);
    return () => consulta.current?.abort();
  }, [termoInicial, secao]);

  function renderizarObras(itens: Obra[]) {
    return <div className="resultados">{itens.map(obra => {
      const incluida = incluidas.some(item => item.id === obra.id);
      return <button className="obra" key={obra.id} disabled={incluida}
        aria-label={obra.titulo + " · " + (incluida ? "Já adicionado" : acao)} onClick={() => escolher(obra)}>
        <Capa obra={obra} tamanhos={editorial && !livro ? tamanhosDoCartaz : undefined} /><span><b>{obra.titulo}</b><small>{obra.detalhe}</small>
          {typeof obra.media === "number" && <small className="nota-obra">★ {obra.media.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}</small>}</span>
        <span className="mais" aria-hidden="true">{incluida ? "✓" : "＋"}</span>
      </button>;
    })}</div>;
  }

  const obrasDaAbertura = livro ? destaques.livros ?? livrosDaSemana() : [...new Map([
    ...(destaques.emAlta ?? []), ...(destaques.nosCinemas ?? []), ...selecao[secao],
  ].map(obra => [obra.id, obra])).values()].slice(0, 5);

  const mostrarDestaques = !buscou && editorial && !livro && Boolean(destaques.emAlta?.length || destaques.nosCinemas?.length);
  const emDestaque = obrasDaAbertura.find(obra => obra.id === destaque) ?? obrasDaAbertura[0];
  const cena = !livro && emDestaque?.imagemDestaque !== cenaComErro ? emDestaque?.imagemDestaque : undefined;
  const imagensDaVitrine = editorial && !livro ? obrasDaAbertura.flatMap(obra => [obra.imagemDestaque, cartazAmpliado(obra).capa]).filter(Boolean).join(" ") : "";

  useEffect(() => {
    for (const endereco of imagensDaVitrine.split(" ").filter(Boolean)) {
      const imagem = new Image();
      const fontes = fontesDaCena(endereco);
      if (fontes) { imagem.sizes = tamanhosDaCena; imagem.srcset = fontes; }
      imagem.src = endereco;
    }
  }, [imagensDaVitrine]);

  return <section className={editorial ? "catalogo-editorial" : undefined}>
    <div className={editorial ? "abertura" + (buscou ? " abertura-busca" : "") : undefined}>
      <div className="abertura-texto">
        {editorial ? <h1>Seu diário de {secao}</h1> : <h2>Buscar {livro ? "um livro" : "um filme"}</h2>}
        {editorial && !buscou && <p>{livro ? "Guarde suas leituras, acompanhe seu progresso e escreva sobre o que leu." : "Guarde os filmes que viu, acompanhe seu progresso e escreva suas críticas."}</p>}
        <form className="busca" role="search" aria-label="Buscar no catálogo" onSubmit={(evento: FormEvent<HTMLFormElement>) => { evento.preventDefault(); void buscar(termo); }}>
          <input type="search" aria-label="Título da obra" placeholder={livro ? "Buscar livro ou autor" : "Buscar filme"}
            maxLength={160} value={termo} onChange={evento => setTermo(evento.target.value)} />
          <button disabled={!termo.trim()}>Buscar</button>
          {buscou && <button type="button" onClick={() => {
            consulta.current?.abort();
            setTermo(""); setObras(selecao[secao]); setBuscou(false); setBuscando(false); setAviso("");
          }}>Limpar</button>}
        </form>
      </div>
      {editorial && !buscou && emDestaque && <section className="vitrine" aria-labelledby="titulo-vitrine">
        {cena && [...new Set([cenaAnterior ?? cena, cena])].map(endereco => <img key={endereco} className="cena-vitrine" src={endereco} alt=""
          sizes={tamanhosDaCena} srcSet={fontesDaCena(endereco)} onError={() => marcarCenaComErro(endereco)}
          onAnimationEnd={() => guardarCenaAnterior(undefined)} />)}
        <div className="vitrine-cabecalho">
          <h2 id="titulo-vitrine">Seleção do Grifo</h2>
          <p>{livro ? "Cinco livros novos toda segunda-feira." : destaques.emAlta?.length ? "Os filmes mais vistos da semana." : "Filmes escolhidos pelo Grifo."}</p>
        </div>
        <div className="vitrine-destaque">
          <button type="button" className="vitrine-objeto" aria-label={"Ver ficha de " + emDestaque.titulo} onClick={() => escolher(emDestaque)}>
            <span className="volume">
              {livro && <span className="paginas" aria-hidden="true" />}
              <Capa key={emDestaque.capa} obra={livro ? emDestaque : cartazAmpliado(emDestaque)} />
            </span>
          </button>
          <div className="vitrine-texto">
            <div className="vitrine-titulo"><h3>{emDestaque.titulo}</h3><small>{emDestaque.detalhe}</small></div>
            {emDestaque.sinopse && <p>{emDestaque.sinopse}</p>}
            <button type="button" className="ver-ficha" onClick={() => escolher(emDestaque)}>Ver ficha</button>
          </div>
        </div>
        <div className="vitrine-obras" role="group" aria-label="Escolher obra em destaque">
          {obrasDaAbertura.map(obra => <button type="button" className="vitrine-obra" key={obra.id} title={obra.titulo}
            aria-label={"Destacar " + obra.titulo} aria-pressed={obra.id === emDestaque.id}
            onClick={() => {
              if (obra.id === emDestaque.id) return;
              guardarCenaAnterior(cena);
              transicao(() => destacar(obra.id), "destaque");
            }}>
            <Capa key={obra.capa} obra={obra} />
          </button>)}
        </div>
      </section>}
    </div>
    {mostrarDestaques && <>
      {!!destaques.emAlta?.length && <><h2>Em alta nesta semana</h2>{renderizarObras(destaques.emAlta)}</>}
      {!!destaques.nosCinemas?.length && <><h2>Nos cinemas no Brasil</h2>{renderizarObras(destaques.nosCinemas)}</>}
    </>}
    {(buscou || !editorial) && <>
      {buscou && <h2>Resultados da busca</h2>}
      <div role="status">{aviso && <p>{aviso}</p>}{buscando ? "Buscando…" : buscou && !obras.length && <p>Nenhuma obra encontrada.</p>}</div>
      {renderizarObras(!buscou && livro ? obrasDaAbertura : obras)}
    </>}
  </section>;
}
