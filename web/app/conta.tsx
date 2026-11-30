"use client";

import { createContext, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { aplicar, dadosLocais, emOrdem, requisitar } from "./armazenamento";

type PerfilPessoal = { apelido: string; bio: string; foto?: string };
export const PerfilDaConta = createContext<{
  perfil: PerfilPessoal | null;
  email: string;
  ocupado: boolean;
  salvar: (dados: PerfilPessoal) => Promise<void>;
  importar?: () => void;
  sair: () => void;
} | null>(null);

export function Conta({children}: {children:ReactNode}) {
  const [perfil, definirPerfil] = useState<PerfilPessoal | null>(null);
  const [email, definirEmail] = useState<string | null>(null);
  const [pronto, preparar] = useState(false);
  const [aberto, abrir] = useState(false);
  const [cadastro, cadastrar] = useState(false);
  const [ocupado, ocupar] = useState(false);
  const [aviso, avisar] = useState("");
  const [temLocais, indicarLocais] = useState(false);
  const menuConta = useRef<HTMLElement>(null);

  function receber(estado: {conta:string | null; dados?:Record<string,string>; perfil?:PerfilPessoal}) {
    aplicar(estado);
    definirEmail(estado.conta);
    definirPerfil(estado.perfil ?? null);
    preparar(true);
    if (estado.conta) {
      try { indicarLocais(Object.keys(dadosLocais()).length > 0); } catch { indicarLocais(false); }
    }
    window.dispatchEvent(new Event("grifo-atualizado"));
  }
  useEffect(() => {
    function carregar() {
      emOrdem(async () => receber(await requisitar())).catch(() => avisar("Não foi possível conectar ao Grifo. Tente novamente."));
    }
    carregar();
    window.addEventListener("focus", carregar);
    const canal = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("grifo-conta") : null;
    if (canal) canal.onmessage = carregar;
    return () => { window.removeEventListener("focus",carregar); canal?.close(); };
  }, []);

  useEffect(() => {
    if (!aberto) return;
    function fecharAoClicarFora(evento: MouseEvent) {
      const alvo = evento.target;
      if (alvo instanceof Node && alvo !== menuConta.current && menuConta.current?.contains(alvo)) return;
      abrir(false);
    }
    document.addEventListener("click", fecharAoClicarFora, true);
    return () => document.removeEventListener("click", fecharAoClicarFora, true);
  }, [aberto]);

  async function executar(acao: string, campos = {}) {
    ocupar(true); avisar("");
    try {
      const estado = await emOrdem(async () => {
        const estado = await requisitar({acao,conta:email,...campos});
        receber(estado);
        return estado;
      });
      if (acao === "importar") avisar(estado.favoritosNaoImportados ?
        "Dados importados. Os favoritos das seções que ultrapassariam o limite de cinco ficaram neste navegador." :
        "Dados importados. Seu diário já está na conta.");
      else {
        if (typeof BroadcastChannel !== "undefined") {
          const canal = new BroadcastChannel("grifo-conta"); canal.postMessage("sessao"); canal.close();
        }
        if (acao === "sair") abrir(false);
        cadastrar(false);
      }
    } catch (e) { avisar(e instanceof Error ? e.message : "Tente novamente."); }
    finally { ocupar(false); }
  }
  function abrirPerfil() {
    abrir(false); avisar("");
    window.dispatchEvent(new Event("grifo-perfil"));
  }
  function autenticar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const campos = new FormData(evento.currentTarget);
    void executar(cadastro ? "criar" : "entrar",{email:campos.get("email"),senha:campos.get("senha")});
  }
  return <>
    <aside className="conta" ref={menuConta}>{email ? <button className={perfil?.foto ? "link-conta com-foto" : "link-conta"}
      aria-label={perfil?.foto ? "Meu perfil" : undefined} title={perfil?.foto ? "Meu perfil" : undefined} onClick={abrirPerfil}>
      {perfil?.foto ? <img src={perfil.foto} alt="" width={42} height={42} /> : perfil?.apelido || "Meu perfil"}
    </button> : <button className="link-conta" aria-expanded={aberto} onClick={() => { abrir(!aberto); avisar(""); }}>Entrar ou criar conta</button>}
      {aberto && !email && <section className="painel-conta">
        <form onSubmit={autenticar} key={String(cadastro)}><h2>{cadastro ? "Criar conta" : "Entrar no Grifo"}</h2>
          <label>E-mail<input type="email" name="email" autoComplete="email" required maxLength={254} /></label>
          <label>Senha<input type="password" name="senha" autoComplete={cadastro ? "new-password" : "current-password"} required minLength={cadastro ? 10 : 1} maxLength={256} /></label>
          {cadastro && <small>Use pelo menos 10 caracteres.</small>}
          <button disabled={ocupado}>{cadastro ? "Criar minha conta" : "Entrar"}</button>
          <button type="button" disabled={ocupado} onClick={() => { cadastrar(!cadastro); avisar(""); }}>{cadastro ? "Já tenho conta" : "Criar conta"}</button>
        </form>
        <p>Sem conta, seu diário fica só neste navegador.</p>
        <button type="button" onClick={abrirPerfil}>Ver meu perfil</button>
      </section>}
      {aviso && <p role="status">{aviso}</p>}
    </aside>
    {pronto ? <div key={email ?? "visitante"}><PerfilDaConta.Provider value={email ? { perfil, email, ocupado, salvar: dados => emOrdem(async () => {
      receber(await requisitar({acao:"perfil", conta:email, ...dados}));
    }), importar: temLocais ? () => executar("importar",{dados:dadosLocais()}) : undefined, sair: () => executar("sair") } : null}>{children}</PerfilDaConta.Provider></div> : <main><p>Carregando diário…</p>{aviso && <button onClick={() => location.reload()}>Tentar novamente</button>}</main>}
  </>;
}
