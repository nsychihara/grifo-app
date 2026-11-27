import { armazenamento } from "./armazenamento";
import { useEffect, useState, type FormEvent } from "react";
import { Busca, Capa } from "./busca";
import type { Obra, Secao } from "./catalogo";

type Lista = { id: string; nome: string; obras: Obra[] };

export function lerListas(secao: Secao): Lista[] {
  const prefixo = "grifo.listas.v1." + secao + ".";
  const chaves = armazenamento.chaves().filter(chave => chave.startsWith(prefixo));
  return chaves.filter(chave => chave.endsWith(".nome")).map(chave => {
    const base = chave.slice(0, -4);
    const obras = chaves.filter(k => k.startsWith(base + "obra.")).map(k => JSON.parse(armazenamento.getItem(k)!) as Obra);
    return { id: base, nome: armazenamento.getItem(chave)!, obras };
  }).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

export async function criarLista(secao: Secao, nome: string) {
  const id = "grifo.listas.v1." + secao + "." + crypto.randomUUID() + ".";
  await armazenamento.gravar(id + "nome", nome.trim());
  return id;
}

export async function guardarNaLista(id: string, obra: Obra) {
  await armazenamento.gravar(id + "obra." + obra.id, JSON.stringify(obra));
}

export function Listas({ secao }: { secao: Secao }) {
  const livros = secao === "livros";
  const titulo = livros ? "Estantes" : "Sessões";
  const tipo = livros ? "estante" : "sessão";
  const [listas, setListas] = useState<Lista[]>([]);
  const [aberta, abrir] = useState("");
  const [nome, setNome] = useState("");
  const [aviso, setAviso] = useState("");
  const lista = listas.find(item => item.id === aberta);

  useEffect(() => {
    function carregar() {
      try { setListas(lerListas(secao)); }
      catch { setAviso("Não foi possível ler as listas deste navegador."); }
    }
    carregar();
    window.addEventListener("storage", carregar);
    window.addEventListener("grifo-atualizado", carregar);
    return () => { window.removeEventListener("storage", carregar); window.removeEventListener("grifo-atualizado", carregar); };
  }, [secao]);

  async function criar(evento: FormEvent) {
    evento.preventDefault();
    if (!nome.trim()) return;
    try {
      const id = await criarLista(secao, nome);
      setListas(lerListas(secao));
      abrir(id);
      setNome("");
      setAviso("");
    } catch { setAviso("Não foi possível salvar a lista neste navegador."); }
  }

  async function adicionar(obra: Obra) {
    if (!lista) return;
    try {
      await guardarNaLista(lista.id, obra);
      setListas(lerListas(secao));
      setAviso("“" + obra.titulo + "” faz parte de " + lista.nome + ".");
    } catch { setAviso("Não foi possível salvar a obra. Tente novamente."); }
  }

  return <main className="listas">
    {lista ? <>
      <button className="voltar" onClick={() => { abrir(""); setAviso(""); }}>← {titulo}</button>
      <h1>{lista.nome}</h1>
      <div className="colunas">
        <Busca secao={secao} acao={"Adicionar à " + tipo} incluidas={lista.obras} escolher={adicionar} />
        <section><div className="titulo"><h2>{livros ? "Livros na estante" : "Filmes na sessão"}</h2><small>{lista.obras.length}</small></div>
          <p role="status">{aviso}</p>
          {!lista.obras.length && <div className="vazio"><p>Escolha {livros ? "um livro" : "um filme"} na busca para começar.</p></div>}
          {lista.obras.map(obra => <article className="linha" key={obra.id}><Capa obra={obra} /><div><b>{obra.titulo}</b><small>{obra.detalhe}</small></div></article>)}
        </section>
      </div>
    </> : <>
      <h1>{titulo} de <em>{secao}</em></h1>
      <div className="colunas">
        <section><h2>Nova {tipo}</h2><form className="busca" onSubmit={criar}>
          <input aria-label={"Nome da " + tipo} placeholder={"Nome da " + tipo} maxLength={100} value={nome} onChange={evento => setNome(evento.target.value)} />
          <button disabled={!nome.trim()}>Criar</button>
        </form><p role="status">{aviso}</p></section>
        <section><h2>Minhas {titulo.toLowerCase()}</h2>
          {!listas.length && <div className="vazio"><p>Crie sua primeira {tipo} para reunir {secao}.</p></div>}
          {listas.map(item => <button className="cartao-lista" key={item.id} onClick={() => { abrir(item.id); setAviso(""); }}>
            {!!item.obras.length && <span className="capas">{item.obras.slice(0, 5).map(obra => <Capa key={obra.id} obra={obra} />)}</span>}
            <b>{item.nome}</b><small>{item.obras.length} {item.obras.length === 1 ? (livros ? "livro" : "filme") : secao}</small>
          </button>)}
        </section>
      </div>
    </>}
  </main>;
}
