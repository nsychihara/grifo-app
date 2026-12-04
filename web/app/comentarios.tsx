import { useContext, useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { PerfilDaConta } from "./conta";
import { agir, haQuanto, lerResenha, limiteComentario, nomeDe, pedirEntrada, type ComentarioResenha, type DestinoResenha, type PaginaComentarios } from "./social";

export function ComentariosResenha({ usuario, registro, children }: { usuario?: string; registro: string; children?: ReactNode }) {
  const meuUsuario = useContext(PerfilDaConta)?.perfil?.usuario;
  const autor = usuario ?? meuUsuario;
  const [aberto, abrir] = useState(false);
  const id = useId();
  if (!autor) return children ?? null;

  return <>
    <div className="reacoes-resenha">
      {children}
      <button type="button" className="ver-comentarios" aria-expanded={aberto} aria-controls={id} onClick={() => abrir(!aberto)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11.5a7.5 7.5 0 0 1-8 7.5 9 9 0 0 1-3.2-.6L4 20l1.4-4.1A7 7 0 0 1 4 11.5 7.5 7.5 0 0 1 12 4a7.5 7.5 0 0 1 8 7.5Z" /></svg>
        Comentários
      </button>
    </div>
    <div id={id}>{aberto && <Comentarios usuario={autor} registro={registro} />}</div>
  </>;
}

export function Comentarios({ usuario, registro, inicial }: DestinoResenha & { inicial?: PaginaComentarios }) {
  const conta = useContext(PerfilDaConta);
  const [dados, definirDados] = useState(inicial);
  const [tentativa, tentar] = useState(0);
  const [texto, definirTexto] = useState("");
  const [aviso, avisar] = useState("");
  const [erroEnvio, avisarEnvio] = useState("");
  const [ocupado, ocupar] = useState<"enviando" | "anteriores">();
  const envio = useRef<{id: string; texto: string}>(null);

  useEffect(() => {
    if (inicial) return;
    let controle: AbortController;
    function carregar() {
      controle?.abort();
      const busca = new AbortController();
      controle = busca;
      lerResenha({usuario, registro}, undefined, busca.signal)
        .then(resenha => { if (!busca.signal.aborted) definirDados(resenha); })
        .catch(erro => {
          if (!busca.signal.aborted) avisar(erro instanceof Error ? erro.message : "Não foi possível carregar os comentários.");
        });
    }
    carregar();
    window.addEventListener("grifo-social", carregar);
    return () => { controle.abort(); window.removeEventListener("grifo-social", carregar); };
  }, [usuario, registro, inicial, tentativa]);

  async function anteriores() {
    if (!dados?.anterior || ocupado) return;
    ocupar("anteriores"); avisar("");
    try {
      const pagina = await lerResenha({usuario, registro}, dados.anterior);
      definirDados(atual => atual?.anterior === dados.anterior ? {...pagina, comentarios: [...pagina.comentarios, ...atual.comentarios]} : atual);
    } catch (erro) { avisar(erro instanceof Error ? erro.message : "Não foi possível carregar os comentários."); }
    finally { ocupar(undefined); }
  }

  async function comentar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const mensagem = texto.trim();
    if (!conta || !dados?.podeComentar || !mensagem || ocupado) return;
    ocupar("enviando"); avisarEnvio("");
    try {
      if (envio.current?.texto !== mensagem) envio.current = {id: crypto.randomUUID(), texto: mensagem};
      const {comentario} = await agir<{comentario: ComentarioResenha}>(conta.email, "comentar", {usuario, registro, ...envio.current});
      definirDados(atual => atual && {...atual, comentarios: [...atual.comentarios.filter(item => item.id !== comentario.id), comentario]});
      definirTexto(""); envio.current = null;
    } catch (erro) { avisarEnvio(erro instanceof Error ? erro.message : "Não foi possível enviar o comentário."); }
    finally { ocupar(undefined); }
  }

  return <section className="comentarios-resenha" aria-label="Comentários da resenha">
    {!dados ? aviso ? <div className="controles"><button type="button" onClick={() => { avisar(""); tentar(tentativa + 1); }}>Tentar novamente</button></div>
      : <p role="status">Carregando comentários…</p> : dados.comentariosIndisponiveis ?
      <p className="comentarios-vazios">Os comentários estão temporariamente indisponíveis.</p> : <>
      {dados.anterior && <div className="controles"><button type="button" disabled={!!ocupado} onClick={anteriores}>
        {ocupado === "anteriores" ? "Carregando…" : "Ver comentários anteriores"}
      </button></div>}
      {dados.comentarios.length ? <ol className="lista-comentarios">{dados.comentarios.map(comentario => <li key={comentario.id}>
        <div><strong>{nomeDe(comentario.pessoa)}</strong><time dateTime={new Date(comentario.criado).toISOString()}>{haQuanto(comentario.criado)}</time></div>
        <p>{comentario.texto}</p>
      </li>)}</ol> : <p className="comentarios-vazios">Ainda não há comentários.</p>}
      {dados.podeComentar && conta ? <form className="form-comentario" onSubmit={comentar}>
        <textarea aria-label="Seu comentário" placeholder="Escreva um comentário" rows={2} maxLength={limiteComentario}
          value={texto} onChange={evento => { definirTexto(evento.target.value); avisarEnvio(""); }} disabled={ocupado === "enviando"} required />
        {erroEnvio && <p className="aviso-comentarios" role="alert">{erroEnvio}</p>}
        <div className="acoes"><button className="principal" disabled={!!ocupado || !texto.trim()}>
          {ocupado === "enviando" ? "Enviando…" : "Comentar"}
        </button></div>
      </form> : conta ? <p className="comentarios-vazios">Siga @{usuario} para comentar.</p> : <div className="controles">
        <button type="button" onClick={evento => { evento.currentTarget.closest("dialog")?.close(); pedirEntrada(); }}>Entrar para comentar</button>
      </div>}
    </>}
    {aviso && <p className="aviso-comentarios" role="alert">{aviso}</p>}
  </section>;
}
