import { useContext, useEffect, useRef, useState, type FormEvent, type MouseEvent, type ReactNode } from "react";
import { Capa } from "./busca";
import type { Obra } from "./catalogo";
import { ComentariosResenha } from "./comentarios";
import { PerfilDaConta } from "./conta";
import { PainelObra } from "./detalhes";
import { Coracao } from "./icones";
import { abrirPessoa, abrirResenha, agir, consultar, haQuanto, nomeDe, normalizarUsuario, pedirEntrada, problemaNoUsuario, type Atividade, type Notificacao, type Pessoa } from "./social";

function irPara(evento: MouseEvent<HTMLElement>, usuario: string) {
  evento.currentTarget.closest("dialog")?.close();
  abrirPessoa(usuario);
}

export function Avatar({ pessoa, tamanho = 40 }: { pessoa: Pick<Pessoa, "usuario" | "apelido" | "foto">; tamanho?: number }) {
  if (pessoa.foto) return <img className="avatar" src={pessoa.foto} alt="" width={tamanho} height={tamanho} />;
  return <span className="avatar" aria-hidden="true" style={{ width: tamanho, height: tamanho, fontSize: tamanho * .42 }}>
    {Array.from(pessoa.apelido || pessoa.usuario)[0]?.toLocaleUpperCase("pt-BR")}
  </span>;
}

type Seguir = { pessoa: Pessoa; seguidores: number; seguindo: number };
export function BotaoSeguir({ pessoa, aoMudar }: { pessoa: Pessoa; aoMudar?: (dados: Seguir) => void }) {
  const conta = useContext(PerfilDaConta);
  const [sigo, definir] = useState(pessoa.sigo);
  const [ocupado, ocupar] = useState(false);
  const [aviso, avisar] = useState("");
  if (pessoa.eu) return null;
  const rotulo = sigo === "sim" ? "Seguindo" : sigo === "pedido" ? "Pedido enviado" : pessoa.meSegue ? "Seguir de volta" : pessoa.privado ? "Pedir para seguir" : "Seguir";

  async function alternar() {
    if (!conta) { pedirEntrada(); return; }
    ocupar(true); avisar("");
    try {
      const dados = await agir<Seguir>(conta.email, sigo === "nao" ? "seguir" : "deixar", { usuario: pessoa.usuario });
      definir(dados.pessoa.sigo);
      aoMudar?.(dados);
    } catch (erro) { avisar(erro instanceof Error ? erro.message : "Tente novamente."); }
    finally { ocupar(false); }
  }

  return <>
    <button type="button" className={sigo === "nao" ? "seguir principal" : "seguir"} aria-pressed={sigo !== "nao"} disabled={ocupado} onClick={alternar}
      aria-label={sigo === "nao" ? rotulo + " @" + pessoa.usuario : rotulo + ". Toque para " + (sigo === "sim" ? "deixar de seguir" : "cancelar o pedido")}>
      <span className="rotulo-seguir">{rotulo}</span>
      {sigo !== "nao" && <span className="rotulo-desfazer" aria-hidden="true">{sigo === "sim" ? "Deixar de seguir" : "Cancelar pedido"}</span>}
    </button>
    {aviso && <small role="alert">{aviso}</small>}
  </>;
}

export function PessoaLinha({ pessoa, extra }: { pessoa: Pessoa; extra?: ReactNode }) {
  const detalhes = [pessoa.apelido && "@" + pessoa.usuario, pessoa.meSegue && "Segue você"].filter(Boolean).join(" · ");
  return <li className="pessoa-linha">
    <button type="button" className="abrir-pessoa" onClick={evento => irPara(evento, pessoa.usuario)}>
      <Avatar pessoa={pessoa} /><span><b>{nomeDe(pessoa)}</b>{detalhes && <small>{detalhes}</small>}</span>
    </button>
    <div className="controles">{extra}<BotaoSeguir key={pessoa.usuario + pessoa.sigo} pessoa={pessoa} /></div>
  </li>;
}

export function ListaPessoas({ usuario, tipo, proprio, aoFechar }: { usuario: string; tipo: "seguidores" | "seguindo"; proprio?: boolean; aoFechar: () => void }) {
  const conta = useContext(PerfilDaConta);
  const modal = useRef<HTMLDialogElement>(null);
  const [pessoas, definir] = useState<Pessoa[] | null>(null);
  const [aviso, avisar] = useState("");

  useEffect(() => {
    modal.current?.showModal();
    consultar<{ pessoas: Pessoa[] }>({ ver: tipo, usuario }).then(dados => definir(dados.pessoas))
      .catch(erro => avisar(erro instanceof Error ? erro.message : "Não foi possível carregar a lista."));
  }, [tipo, usuario]);

  async function remover(pessoa: Pessoa) {
    if (!conta) return;
    try {
      await agir(conta.email, "remover", { usuario: pessoa.usuario });
      definir(atual => atual?.filter(item => item.usuario !== pessoa.usuario) ?? null);
      avisar(nomeDe(pessoa) + " não segue mais você.");
    } catch (erro) { avisar(erro instanceof Error ? erro.message : "Tente novamente."); }
  }

  return <PainelObra modal={modal} aoFechar={aoFechar} rotulo="titulo-lista-pessoas">
    <h2 id="titulo-lista-pessoas">{tipo === "seguidores" ? "Seguidores" : "Seguindo"}</h2>
    <p role="status">{aviso}</p>
    {pessoas === null ? !aviso && <p>Carregando…</p> : !pessoas.length ? <p className="vazio">
      {tipo === "seguidores" ? "Ninguém segue este perfil ainda." : "Este perfil ainda não segue ninguém."}</p> :
      <ul className="pessoas">{pessoas.map(pessoa => <PessoaLinha key={pessoa.usuario} pessoa={pessoa}
        extra={proprio && tipo === "seguidores" && <button type="button" onClick={() => remover(pessoa)}>Remover</button>} />)}</ul>}
  </PainelObra>;
}

export function Curtir({ autor, registro, curtidas, curti }: { autor: Pessoa; registro: string; curtidas: number; curti: boolean }) {
  const conta = useContext(PerfilDaConta);
  const [estado, definir] = useState({ curtidas, curti });
  const [ocupado, ocupar] = useState(false);
  if (autor.eu) return estado.curtidas ? <small className="curtidas">♥ {estado.curtidas}</small> : null;

  async function alternar() {
    if (!conta) { pedirEntrada(); return; }
    const anterior = estado;
    ocupar(true);
    definir({ curti: !anterior.curti, curtidas: anterior.curtidas + (anterior.curti ? -1 : 1) });
    try { definir(await agir(conta.email, anterior.curti ? "descurtir" : "curtir", { usuario: autor.usuario, registro })); }
    catch { definir(anterior); }
    finally { ocupar(false); }
  }

  return <button type="button" className="curtir" aria-pressed={estado.curti} disabled={ocupado} onClick={alternar}
    aria-label={(estado.curti ? "Descurtir" : "Curtir") + " a resenha de " + nomeDe(autor) + (estado.curtidas ? ", " + estado.curtidas + (estado.curtidas === 1 ? " curtida" : " curtidas") : "")}>
    <Coracao />
    <span aria-hidden="true">{estado.curtidas || "Curtir"}</span>
  </button>;
}

export function CartaoAtividade({ atividade, abrirObra }: { atividade: Atividade; abrirObra: (obra: Obra) => void }) {
  const { pessoa, registro } = atividade;
  return <article className="atividade-social">
    <button type="button" className="abrir-pessoa" onClick={evento => irPara(evento, pessoa.usuario)}>
      <Avatar pessoa={pessoa} tamanho={36} />
      <span><b>{nomeDe(pessoa)}</b><small>{registro.secao === "livros" ? "leu" : "assistiu"} · <time dateTime={registro.data}>{haQuanto(registro.data)}</time></small></span>
    </button>
    <div className="obra-atividade">
      <button type="button" className="capa-atividade" tabIndex={-1} aria-hidden="true" onClick={() => abrirObra(registro.obra)}><Capa obra={registro.obra} /></button>
      <div>
        <b><button type="button" className="titulo-obra" onClick={() => abrirObra(registro.obra)}>{registro.obra.titulo}</button></b>
        <small>{registro.obra.detalhe}</small>
        <span className="nota-registro">{registro.nota === null ? "Assistido" : "★ " + registro.nota + "/5"}</span>
        {registro.resenha.trim() && <p className="resenha">{registro.resenha}</p>}
      </div>
      {registro.resenha.trim() && <div className="interacoes-resenha">
        <ComentariosResenha usuario={pessoa.usuario} registro={registro.id}>
          <Curtir autor={pessoa} registro={registro.id} curtidas={atividade.curtidas} curti={atividade.curti} />
        </ComentariosResenha>
      </div>}
    </div>
  </article>;
}

export function CampoUsuario({ inicial = "" }: { inicial?: string }) {
  const [valor, definir] = useState(inicial);
  const [retorno, definirRetorno] = useState<{ livre: boolean; aviso: string } | null>(null);

  useEffect(() => {
    if (!valor || valor === inicial) { definirRetorno(null); return; }
    const problema = problemaNoUsuario(valor);
    if (problema) { definirRetorno({ livre: false, aviso: problema }); return; }
    definirRetorno(null);
    const controle = new AbortController();
    const espera = setTimeout(() => {
      consultar<{ livre: boolean; aviso: string }>({ ver: "disponivel", usuario: valor })
        .then(dados => { if (!controle.signal.aborted) definirRetorno(dados); }).catch(() => {});
    }, 350);
    return () => { clearTimeout(espera); controle.abort(); };
  }, [valor, inicial]);

  return <label className="campo-usuario">Nome de usuário
    <span className="entrada-usuario"><span aria-hidden="true">@</span>
      <input name="usuario" required minLength={3} maxLength={20} value={valor} autoComplete="off" autoCapitalize="none" spellCheck={false}
        aria-invalid={retorno?.livre === false} aria-describedby="aviso-usuario" onChange={evento => definir(normalizarUsuario(evento.target.value))} />
    </span>
    <small id="aviso-usuario" aria-live="polite" data-livre={retorno?.livre}>
      {retorno?.aviso ?? (inicial && valor === inicial ? "Este é o seu @ atual." : "Letras, números, ponto e _. É por ele que as pessoas acham você.")}
    </small>
  </label>;
}

export function OpcaoPrivado({ marcado }: { marcado?: boolean }) {
  return <label className="opcao-privado"><input type="checkbox" name="privado" defaultChecked={marcado} />
    <span><b>Perfil privado</b><small>Só quem você aprovar vê seu diário, suas notas e resenhas.</small></span>
  </label>;
}

export function EscolherUsuario({ salvar, sair, ocupado }: { salvar: (usuario: string, privado: boolean) => Promise<void>; sair: () => void; ocupado: boolean }) {
  const modal = useRef<HTMLDialogElement>(null);
  const [aviso, avisar] = useState("");
  const [salvando, definirSalvando] = useState(false);
  useEffect(() => { modal.current?.showModal(); }, []);

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const dados = new FormData(evento.currentTarget);
    definirSalvando(true); avisar("");
    try { await salvar(String(dados.get("usuario")), dados.get("privado") === "on"); }
    catch (erro) { avisar(erro instanceof Error ? erro.message : "Não foi possível salvar seu @."); }
    finally { definirSalvando(false); }
  }

  return <dialog className="escolher-usuario" ref={modal} aria-labelledby="titulo-escolher-usuario"
    onCancel={evento => evento.preventDefault()} onClose={evento => evento.currentTarget.showModal()}>
    <form onSubmit={enviar}>
      <h2 id="titulo-escolher-usuario">Escolha seu @</h2>
      <p>O Grifo agora tem perfis públicos. Com um @, as pessoas encontram você, seguem seu diário e curtem suas resenhas.</p>
      <CampoUsuario />
      <OpcaoPrivado />
      <p role="alert">{aviso}</p>
      <div className="acoes">
        <button type="button" disabled={ocupado || salvando} onClick={sair}>Sair da conta</button>
        <button className="principal" disabled={salvando}>Salvar meu @</button>
      </div>
    </form>
  </dialog>;
}

const textos: Record<Notificacao["tipo"], string> = {
  seguiu: "começou a seguir você.",
  pedido: "pediu para seguir você.",
  aceitou: "aceitou seu pedido. Agora você vê o diário.",
  curtiu: "curtiu sua resenha.",
  comentou: "comentou na sua resenha.",
};

export function Notificacoes({ email, usuario, novidades, aoVer }: { email: string; usuario: string; novidades: number; aoVer: () => void }) {
  const [aberto, abrir] = useState(false);
  const [lista, definir] = useState<Notificacao[] | null>(null);
  const [vistas, definirVistas] = useState(0);
  const [aviso, avisar] = useState("");
  const area = useRef<HTMLDivElement>(null);
  const sino = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!aberto) return;
    function fecharAoClicarFora(evento: globalThis.MouseEvent) {
      if (evento.target instanceof Node && area.current?.contains(evento.target)) return;
      abrir(false);
    }
    document.addEventListener("click", fecharAoClicarFora, true);
    return () => document.removeEventListener("click", fecharAoClicarFora, true);
  }, [aberto]);

  async function carregar() {
    avisar("");
    try {
      const dados = await consultar<{ notificacoes: Notificacao[]; vistas: number }>({ ver: "notificacoes" });
      definir(dados.notificacoes); definirVistas(dados.vistas);
      if (novidades) { await agir(email, "vistas"); aoVer(); }
    } catch (erro) { avisar(erro instanceof Error ? erro.message : "Não foi possível carregar as notificações."); }
  }

  async function responder(notificacao: Notificacao, acao: "aceitar" | "recusar") {
    try {
      await agir(email, acao, { usuario: notificacao.pessoa.usuario });
      definir(atual => atual?.flatMap(item => item !== notificacao ? [item] :
        acao === "aceitar" ? [{ ...item, tipo: "seguiu" as const, pessoa: { ...item.pessoa, meSegue: true } }] : []) ?? null);
    } catch (erro) { avisar(erro instanceof Error ? erro.message : "Tente novamente."); }
  }

  return <div className="notificacoes" ref={area}>
    <button type="button" className="sino" ref={sino} aria-expanded={aberto} aria-label={novidades ? "Notificações, " + novidades + (novidades === 1 ? " nova" : " novas") : "Notificações"}
      onClick={() => { if (!aberto) void carregar(); abrir(!aberto); }}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2H4.5zM10 20.5a2.2 2.2 0 0 0 4 0" /></svg>
      {novidades > 0 && <span className="contador" aria-hidden="true">{novidades > 9 ? "9+" : novidades}</span>}
    </button>
    {aberto && <section className="painel-notificacoes" aria-label="Notificações">
      <h2>Notificações</h2>
      {aviso && <p role="alert">{aviso}</p>}
      {lista === null ? !aviso && <p>Carregando…</p> : !lista.length ? <p className="vazio">Curtidas, comentários e novos seguidores aparecem aqui.</p> :
        <ul>{lista.map(item => <li key={item.comentario ?? [item.tipo, item.pessoa.usuario, item.quando, item.registro].join(":")} data-nova={item.quando > vistas}>
          <button type="button" className="abrir-pessoa" aria-haspopup={item.registro ? "dialog" : undefined} onClick={() => {
            abrir(false);
            if (item.registro) { sino.current?.focus(); abrirResenha(usuario, item.registro); }
            else abrirPessoa(item.pessoa.usuario);
          }}>
            <Avatar pessoa={item.pessoa} tamanho={36} />
            <span><b>{nomeDe(item.pessoa)}</b> {textos[item.tipo]}<small>{haQuanto(item.quando)}</small></span>
          </button>
          {item.tipo === "pedido" && <div className="controles">
            <button type="button" className="seguir principal" onClick={() => responder(item, "aceitar")}>Aceitar</button>
            <button type="button" onClick={() => responder(item, "recusar")}>Recusar</button>
          </div>}
          {item.tipo === "seguiu" && item.pessoa.sigo === "nao" && <div className="controles"><BotaoSeguir pessoa={item.pessoa} /></div>}
        </li>)}</ul>}
    </section>}
  </div>;
}
