import { armazenamento } from "./armazenamento";
import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { Capa } from "./busca";
import type { Obra, Secao } from "./catalogo";
import { limiteFavoritos, ordenarWatchlist, prefixoFavoritos, prefixoWatchlist, type ItemWatchlist } from "./chaves";
import { Coracao } from "./icones";
import { nomeDeTransicao, transicao } from "./transicao";

export type Progresso = { obra: Obra; atual: number; total: number | null; concluido: boolean; anosConcluidos?: number[]; conclusaoSemData?: boolean };

export function useAcompanhamento(secao: Secao) {
  const base = "grifo.acompanhamento.v1." + secao + ".";
  const prefixoFavorito = prefixoFavoritos(secao);
  const [favoritos, setFavoritos] = useState<Obra[]>([]);
  const [watchlist, setWatchlist] = useState<Obra[]>([]);
  const [progressos, setProgressos] = useState<Progresso[]>([]);
  const [aviso, setAviso] = useState("");

  function carregar() {
    const obras: Obra[] = [];
    const paraAssistir: ItemWatchlist[] = [];
    const andamento: Progresso[] = [];
    for (const chave of armazenamento.chaves()) {
      if (!chave.startsWith(base)) continue;
      const valor = armazenamento.getItem(chave);
      if (!valor) continue;
      if (chave.startsWith(prefixoFavorito)) obras.push(JSON.parse(valor));
      if (chave.startsWith(prefixoWatchlist)) paraAssistir.push(JSON.parse(valor));
      if (chave.startsWith(base + "progresso.")) andamento.push(JSON.parse(valor));
    }
    setFavoritos(obras.sort((a, b) => a.titulo.localeCompare(b.titulo, "pt-BR")));
    setWatchlist(ordenarWatchlist(paraAssistir));
    setProgressos(andamento.sort((a, b) => a.obra.titulo.localeCompare(b.obra.titulo, "pt-BR")));
  }

  useEffect(() => {
    function atualizar() {
      try { carregar(); }
      catch { setAviso("Não foi possível carregar o acompanhamento."); }
    }
    atualizar();
    window.addEventListener("storage", atualizar);
    window.addEventListener("grifo-atualizado", atualizar);
    return () => { window.removeEventListener("storage", atualizar); window.removeEventListener("grifo-atualizado", atualizar); };
  }, [base]);

  async function gravar(chave: string, valor: ItemWatchlist | Progresso | null) {
    try {
      if (valor === null) await armazenamento.gravar(base + chave, null);
      else await armazenamento.gravar(base + chave, JSON.stringify(valor));
      if (chave.startsWith("watchlist.")) window.dispatchEvent(new Event("grifo-atualizado"));
      else transicao(carregar);
      setAviso("");
      return true;
    } catch { setAviso("Não foi possível salvar a alteração neste navegador."); return false; }
  }

  async function favoritar(obra: Obra, retirar: string[]) {
    const marcado = favoritos.some(item => item.id === obra.id);
    const dados: Record<string, string | null> = Object.fromEntries(retirar.map(id => [prefixoFavorito + id, null]));
    dados[prefixoFavorito + obra.id] = marcado ? null : JSON.stringify(obra);
    try { await armazenamento.gravarFavoritos(secao, dados); }
    finally { window.dispatchEvent(new Event("grifo-atualizado")); }
  }

  function alternarWatchlist(obra: Obra) {
    const marcado = watchlist.some(item => item.id === obra.id);
    return gravar("watchlist." + obra.id, marcado ? null : { ...obra, adicionadoEm: Date.now() });
  }

  function atualizarProgresso(item: Progresso) {
    const anterior = progressos.find(p => p.obra.id === item.obra.id);
    const anos = new Set(anterior?.anosConcluidos);
    if (item.concluido && !anterior?.concluido) anos.add(new Date().getFullYear());
    const conclusaoSemData = anterior?.conclusaoSemData || (anterior?.concluido && !anterior.anosConcluidos);
    return gravar("progresso." + item.obra.id, { ...item, anosConcluidos: [...anos], conclusaoSemData });
  }

  return { favoritos, watchlist, progressos, aviso, favoritar, alternarWatchlist, atualizarProgresso };
}

export function BotaoFavoritos({ obra, favoritos, favoritar }: {
  obra: Obra; favoritos: Obra[]; favoritar: (obra: Obra, retirar: string[]) => Promise<void>;
}) {
  const modal = useRef<HTMLDialogElement>(null);
  const [escolhendo, escolher] = useState(false);
  const [retirar, definirRetirada] = useState<string[]>([]);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const marcado = favoritos.some(item => item.id === obra.id);
  const quantidade = Math.max(0, favoritos.length - limiteFavoritos + 1);
  const selecionados = retirar.filter(id => favoritos.some(item => item.id === id));

  async function salvar(ids: string[]) {
    setSalvando(true);
    setErro("");
    try {
      await favoritar(obra, ids);
      modal.current?.close();
    } catch (falha) {
      setErro(falha instanceof Error && falha.name === "Error" ? falha.message : "Não foi possível salvar os favoritos. Tente novamente.");
    } finally { setSalvando(false); }
  }

  function alternar() {
    if (salvando) return;
    if (marcado || !quantidade) { void salvar([]); return; }
    setErro("");
    escolher(true);
    modal.current?.showModal();
  }

  return <>
    <button type="button" className="botao-favorito" aria-label="Favoritar" title={marcado ? "Remover dos favoritos" : "Favoritar"}
      aria-pressed={marcado} aria-disabled={salvando} onClick={alternar}>
      <Coracao />
    </button>
    {!escolhendo && erro && <p role="alert">{erro}</p>}
    <dialog className="escolha-favoritos" ref={modal} aria-labelledby="titulo-escolha-favoritos" aria-describedby="descricao-escolha-favoritos"
      onCancel={evento => { if (salvando) evento.preventDefault(); }}
      onClose={evento => { evento.stopPropagation(); escolher(false); definirRetirada([]); setErro(""); }}>
      <h2 id="titulo-escolha-favoritos">{quantidade ? "Substituir favorito" : "Adicionar favorito"}</h2>
      <p id="descricao-escolha-favoritos">{marcado ? <><strong>{obra.titulo}</strong> já está nos favoritos.</> :
        quantidade === 0 ? <>Há uma vaga para <strong>{obra.titulo}</strong>.</> :
        <>Para adicionar <strong>{obra.titulo}</strong>, escolha {quantidade === 1 ? "um favorito" : quantidade + " favoritos"} para retirar.</>}</p>
      <form onSubmit={evento => {
        evento.preventDefault();
        if (!salvando && !marcado && selecionados.length === quantidade) void salvar(selecionados);
      }}>
        {quantidade > 0 && !marcado && <div className="opcoes-favoritos" role="group" aria-label="Favoritos atuais">
          {favoritos.map(item => <label key={item.id}>
            <input type={quantidade === 1 ? "radio" : "checkbox"} name="retirar-favorito" checked={selecionados.includes(item.id)} disabled={salvando}
              onChange={evento => {
                if (quantidade === 1) definirRetirada([item.id]);
                else definirRetirada(evento.target.checked ? [...selecionados, item.id] : selecionados.filter(id => id !== item.id));
              }} />
            <Capa obra={item} /><span><b>{item.titulo}</b><small>{item.detalhe}</small></span>
          </label>)}
        </div>}
        {erro && <p role="alert">{erro}</p>}
        <div className="acoes">
          <button type="button" disabled={salvando} onClick={() => modal.current?.close()}>Cancelar</button>
          <button className="principal" disabled={salvando || marcado || selecionados.length !== quantidade}>
            {quantidade ? "Confirmar troca" : "Adicionar"}
          </button>
        </div>
      </form>
    </dialog>
  </>;
}

export function BotaoWatchlist({ marcado, alternar }: { marcado: boolean; alternar: () => Promise<boolean> }) {
  const [salvando, setSalvando] = useState(false);

  async function salvar() {
    setSalvando(true);
    try { await alternar(); }
    finally { setSalvando(false); }
  }

  return <button type="button" aria-label="Watchlist" title={marcado ? "Remover da Watchlist" : "Adicionar à Watchlist"}
    aria-pressed={marcado} aria-disabled={salvando}
    onClick={() => { if (!salvando) void salvar(); }}>
    {marcado ? "✓ Na Watchlist" : "+ Watchlist"}
  </button>;
}

function tempo(minutos: number) {
  return Math.floor(minutos / 60) + ":" + String(minutos % 60).padStart(2, "0");
}

export function CartaoProgresso({ item, secao, atualizar, abrir }: {
  item: Progresso; secao: Secao; atualizar: (item: Progresso) => Promise<boolean>; abrir: (obra: Obra) => void;
}) {
  const [editando, editar] = useState(false);
  const [erro, setErro] = useState("");
  const [cenaComErro, marcarCenaComErro] = useState(false);
  const livro = secao === "livros";
  const unidade = livro ? "páginas" : "minutos";
  const emQuadro = !livro && !item.concluido;
  const cena = emQuadro && !cenaComErro ? item.obra.imagemDestaque : undefined;
  const fracao = item.concluido ? 1 : item.total ? Math.min(1, item.atual / item.total) : 0;
  const posicao = item.concluido ? (livro ? "Leitura concluída" : "Filme concluído") :
    (livro ? "Página " : "Minuto ") + item.atual + (item.total ? " de " + item.total : "");
  const marcador = (item.total || item.concluido) && <span className="marcador" role="progressbar" aria-label={"Progresso de " + item.obra.titulo}
    aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(fracao * 100)} aria-valuetext={posicao}
    style={{ "--alvo": fracao * 100 + "%" } as CSSProperties}><span /></span>;
  const legenda = <div className="legenda-andamento">
    <div className="sobre-andamento"><b>{item.obra.titulo}</b><small>{item.obra.detalhe}</small></div>
    {emQuadro && item.total ? <div className="medida-andamento">
      <span className="tempo" aria-hidden="true">{tempo(item.atual)}</span>{marcador}<span className="tempo" aria-hidden="true">{tempo(item.total)}</span>
    </div> : <div className="medida-andamento">
      <p>{posicao}</p>
      {livro && item.total && !item.concluido && <span className="percentual" aria-hidden="true">{Math.round(fracao * 100)}%</span>}
      {!emQuadro && marcador}
    </div>}
  </div>;

  async function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const dados = new FormData(evento.currentTarget);
    const atual = Number(dados.get("atual"));
    const total = dados.get("total") ? Number(dados.get("total")) : null;
    if (total !== null && atual > total) {
      setErro("A posição precisa ser menor ou igual ao total.");
      return;
    }
    if (await atualizar({ ...item, atual, total, concluido: atual === total })) editar(false);
  }

  return <article className={emQuadro ? "andamento em-quadro" : "andamento"} style={{ viewTransitionName: nomeDeTransicao("andamento", item.obra.id) }}>
    <div className="quadro-andamento">
      {cena ? <img src={cena} alt="" onError={() => marcarCenaComErro(true)} /> : <Capa obra={item.obra} />}
      <button type="button" className="abrir-andamento" aria-label={"Abrir ficha de " + item.obra.titulo} onClick={() => abrir(item.obra)} />
      {emQuadro && legenda}
    </div>
    {!emQuadro && legenda}
    {editando ? <form onSubmit={salvar} className="editar-progresso">
      <label>{livro ? "Página atual" : "Minuto atual"}<input autoFocus name="atual" type="number" min="0" step="1" required defaultValue={item.atual} /></label>
      <label>Total de {unidade} (opcional)<input name="total" type="number" min="1" step="1" defaultValue={item.total ?? ""} /></label>
      {erro && <p role="alert">{erro}</p>}
      <div className="acoes"><button type="button" onClick={() => editar(false)}>Cancelar</button><button className="principal">Salvar progresso</button></div>
    </form> : <div className="controles">
      <button onClick={() => { editar(true); setErro(""); }}>{item.concluido ? "Revisar progresso" : "Atualizar progresso"}</button>
      {!item.concluido && <button onClick={() => atualizar({ ...item, atual: item.total ?? item.atual, concluido: true })}>Concluir</button>}
    </div>}
  </article>;
}
