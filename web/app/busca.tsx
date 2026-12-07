import { useEffect, useRef, useState, type FormEvent } from "react";
import { livrosDaSemana, selecao, type Secao, type Obra } from "./catalogo";
import { BotaoAssisti } from "./assisti";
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

const larguraDasCapas = { miniatura: 200, resultado: 400, destaque: 600 };
type TamanhoLivro = keyof typeof larguraDasCapas;

function ajustarCapaDoGoogle(capa: string | undefined, tamanho: TamanhoLivro | undefined) {
  if (!tamanho || !capa?.startsWith("https://books.google.com/books")) return;
  const url = new URL(capa);
  url.searchParams.set("zoom", "1");
  url.searchParams.set("fife", "w" + larguraDasCapas[tamanho]);
  url.searchParams.delete("edge");
  return url.href;
}

export function Capa({ obra, tamanhoLivro, tamanhos, carregamento, validarProporcao = Boolean(tamanhoLivro) }: {
  obra: Obra; tamanhoLivro?: TamanhoLivro; tamanhos?: string; carregamento?: "eager" | "lazy"; validarProporcao?: boolean;
}) {
  const [carregada, setCarregada] = useState<string>();
  const [capasComErro, setCapasComErro] = useState<string[]>([]);
  const fontes = [ajustarCapaDoGoogle(obra.capa, tamanhoLivro), obra.capa,
    ajustarCapaDoGoogle(obra.capaAlternativa, tamanhoLivro), obra.capaAlternativa];
  const capa = fontes.find(endereco => endereco && !capasComErro.includes(endereco));
  const imagem = useRef<HTMLImageElement>(null);

  function rejeitarCapa() {
    if (!capa) return;
    setCarregada(undefined);
    setCapasComErro(erros => [...erros, capa]);
  }

  useEffect(() => {
    const elemento = imagem.current;
    if (!elemento || elemento.complete) return;
    let espera: number | undefined;
    const observador = new IntersectionObserver(([entrada]) => {
      if (!entrada?.isIntersecting) return;
      observador.disconnect();
      espera = window.setTimeout(() => { if (!elemento.complete) rejeitarCapa(); }, 8000);
    }, { rootMargin: "200px" });
    observador.observe(elemento);
    return () => { observador.disconnect(); clearTimeout(espera); };
  }, [capa]);

  return <span className={tamanhoLivro ? "capa capa-livro" : "capa"} aria-hidden="true"><i>{obra.titulo[0]?.toLocaleUpperCase("pt-BR")}</i>
    {capa && <img key={capa} ref={imagem} src={capa} alt="" decoding="async" loading={carregamento} srcSet={tamanhos && fontesDoCartaz(capa)} sizes={tamanhos} data-carregada={carregada === capa}
      onLoad={({ currentTarget }) => {
        const { naturalWidth, naturalHeight } = currentTarget;
        if (validarProporcao && (naturalWidth <= 1 || naturalHeight <= 1 || naturalWidth > 2 * naturalHeight)) {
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
  const [obras, setObras] = useState<Obra[]>([]);
  const [buscou, setBuscou] = useState(false);
  const [buscando, setBuscando] = useState(false);
  const [aviso, setAviso] = useState("");
  const [destaques, setDestaques] = useState<{ livros?: Obra[]; emAlta?: Obra[]; nosCinemas?: Obra[] }>({});
  const [destaque, destacar] = useState<string>();
  const [cenaComErro, marcarCenaComErro] = useState<string>();
  const [cenaAlternada, alternarCena] = useState<{ id: string; endereco: string }>();
  const [cenaAnterior, guardarCenaAnterior] = useState<string>();

  useEffect(() => {
    if (!editorial) return;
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
      const cartao = <button className="obra" key={obra.id} disabled={incluida}
        aria-label={obra.titulo + " · " + (incluida ? "Já adicionado" : acao)} onClick={() => escolher(obra)}>
        <Capa obra={obra} tamanhoLivro={livro ? "resultado" : undefined} tamanhos={editorial && !livro ? tamanhosDoCartaz : undefined} /><span><b>{obra.titulo}</b><small>{obra.detalhe}</small>
          {typeof obra.media === "number" && <small className="nota-obra">★ {obra.media.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}</small>}</span>
        <span className="mais" aria-hidden="true">{incluida ? "✓" : "＋"}</span>
      </button>;
      return editorial && !livro && buscou ? <div key={obra.id} className="cartao-filme">{cartao}<BotaoAssisti obra={obra} /></div> : cartao;
    })}</div>;
  }

  const obrasDaAbertura = livro ? destaques.livros ?? livrosDaSemana() : [...new Map([
    ...(destaques.emAlta ?? []), ...(destaques.nosCinemas ?? []), ...selecao[secao],
  ].map(obra => [obra.id, obra])).values()].slice(0, 5);

  const mostrarDestaques = !buscou && editorial && !livro && Boolean(destaques.emAlta?.length || destaques.nosCinemas?.length);
  const emDestaque = obrasDaAbertura.find(obra => obra.id === destaque) ?? obrasDaAbertura[0];
  const idDoFilme = !livro && editorial && !buscou ? emDestaque?.id : undefined;
  const cenaOriginal = idDoFilme ? emDestaque?.imagemDestaque : undefined;
  const enderecoDaCena = cenaAlternada && cenaAlternada.id === idDoFilme ? cenaAlternada.endereco : cenaOriginal;
  const cena = enderecoDaCena !== cenaComErro ? enderecoDaCena : undefined;

  const filmesDaVitrine = editorial && !livro ? obrasDaAbertura.map(obra => obra.id).join(" ") : "";
  const [cicloDasCenas, avancarCiclo] = useState(0);
  const [cenasPorFilme, guardarCenas] = useState<Record<string, string[]>>({});
  const cenaAtual = useRef(cena);

  useEffect(() => {
    if (!editorial || livro) return;
    const movimento = matchMedia("(prefers-reduced-motion: reduce)");
    const ciclo = window.setInterval(() => {
      if (!document.hidden && !movimento.matches) avancarCiclo(atual => atual + 1);
    }, 60_000);
    return () => window.clearInterval(ciclo);
  }, [editorial, livro]);

  useEffect(() => {
    if (!filmesDaVitrine) return;
    const controle = new AbortController();
    for (const id of filmesDaVitrine.split(" ")) {
      fetch("/api/cenas?" + new URLSearchParams({ id }), { signal: controle.signal })
        .then(async resposta => {
          if (!resposta.ok) return;
          const dados: { cenas: string[] } = await resposta.json();
          if (!controle.signal.aborted) guardarCenas(atuais => ({ ...atuais, [id]: dados.cenas }));
        })
        .catch(() => {});
    }
    return () => controle.abort();
  }, [filmesDaVitrine]);

  const cenasDisponiveis = idDoFilme ? [...new Set([cenaOriginal, ...(cenasPorFilme[idDoFilme] ?? [])]
    .filter((item): item is string => Boolean(item)))] : [];
  const proximaCena = cenasDisponiveis[cicloDasCenas % cenasDisponiveis.length];

  useEffect(() => { cenaAtual.current = cena; }, [cena]);

  useEffect(() => {
    if (!idDoFilme || !proximaCena || proximaCena === cenaAtual.current) return;
    let cancelada = false;
    const imagem = new Image();
    const fontes = fontesDaCena(proximaCena);
    if (fontes) { imagem.sizes = tamanhosDaCena; imagem.srcset = fontes; }
    imagem.src = proximaCena;
    imagem.decode().then(() => {
      if (cancelada) return;
      guardarCenaAnterior(cenaAtual.current);
      alternarCena({ id: idDoFilme, endereco: proximaCena });
    }).catch(() => {});
    return () => { cancelada = true; };
  }, [idDoFilme, proximaCena]);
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
      <div className={editorial ? "abertura-texto" : undefined}>
        {editorial ? <h1>Seu diário de {secao}</h1> : <h2>Buscar {livro ? "um livro" : "um filme"}</h2>}
        {editorial && !buscou && <p>{livro ? "Guarde suas leituras, acompanhe seu progresso e escreva sobre o que leu." : "Guarde filmes para ver depois e escreva sobre os que já viu."}</p>}
        <form className="busca" role="search" aria-label="Buscar no catálogo" onSubmit={(evento: FormEvent<HTMLFormElement>) => { evento.preventDefault(); void buscar(termo); }}>
          <input type="search" aria-label="Título da obra" placeholder={livro ? "Buscar livro ou autor" : "Buscar filme"}
            maxLength={160} value={termo} onChange={evento => setTermo(evento.target.value)} />
          <button disabled={!termo.trim()}>Buscar</button>
          {buscou && <button type="button" onClick={() => {
            consulta.current?.abort();
            setTermo(""); setObras([]); setBuscou(false); setBuscando(false); setAviso("");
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
        {(livro ? [emDestaque] : obrasDaAbertura).map(obra => {
          const ativa = obra.id === emDestaque.id;
          return <div key={obra.id} className={ativa ? "vitrine-destaque" : "vitrine-destaque vitrine-reserva"} inert={!ativa}>
            {ativa ? <button type="button" className="vitrine-objeto" aria-label={"Ver ficha de " + obra.titulo} onClick={() => escolher(obra)}>
              <span className="volume">
                {livro && <span className="paginas" aria-hidden="true" />}
                <Capa obra={livro ? obra : cartazAmpliado(obra)} tamanhoLivro={livro ? "destaque" : undefined} />
              </span>
            </button> : <span className="vitrine-cartaz-reservado" />}
            <div className="vitrine-texto">
              <div className="vitrine-titulo"><h3>{obra.titulo}</h3><small>{obra.detalhe}</small></div>
              {(obra.sinopse || !livro) && <p>{obra.sinopse}</p>}
              <button type="button" className="ver-ficha" onClick={() => escolher(obra)}>Ver ficha</button>
            </div>
          </div>;
        })}
        <div className="vitrine-obras" role="group" aria-label="Escolher obra em destaque">
          {obrasDaAbertura.map(obra => <button type="button" className="vitrine-obra" key={obra.id} title={obra.titulo}
            aria-label={"Destacar " + obra.titulo} aria-pressed={obra.id === emDestaque.id}
            onClick={() => {
              if (obra.id === emDestaque.id) return;
              guardarCenaAnterior(cena);
              transicao(() => destacar(obra.id), "destaque");
            }}>
            <Capa obra={obra} tamanhoLivro={livro ? "miniatura" : undefined} />
          </button>)}
        </div>
      </section>}
    </div>
    {mostrarDestaques && <>
      {!!destaques.emAlta?.length && <><h2>Em alta nesta semana</h2>{renderizarObras(destaques.emAlta)}</>}
      {!!destaques.nosCinemas?.length && <><h2>Nos cinemas no Brasil</h2>{renderizarObras(destaques.nosCinemas)}</>}
    </>}
    {buscou && <>
      <h2 className="titulo-resultados">Resultados da busca</h2>
      <div role="status">{aviso && <p>{aviso}</p>}{buscando ? "Buscando…" : !obras.length && <p>Nenhuma obra encontrada.</p>}</div>
      {renderizarObras(obras)}
    </>}
  </section>;
}
