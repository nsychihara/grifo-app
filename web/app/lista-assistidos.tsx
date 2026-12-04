import Link from "next/link";
import { useContext, useEffect, useRef, useState } from "react";
import { useAcompanhamento } from "./acompanhamento";
import { useFilmesVistos } from "./assisti";
import { Capa } from "./busca";
import { selecao, type Obra, type Registro } from "./catalogo";
import { PerfilDaConta } from "./conta";
import { Ficha, PainelObra } from "./detalhes";
import { lerRegistros, resumir } from "./registros";
import { consultar, type PerfilPublico } from "./social";

type Ordem = "titulo" | "recentes" | "antigos";
const porTitulo = new Intl.Collator("pt-BR", { sensitivity: "base" });
const filmesLocais = new Map(selecao.filmes.map(filme => [filme.id, filme]));

function anoDoFilme(obra: Obra) {
  return obra.lancamento?.slice(0, 4) || /(?:^| · )(\d{4})$/.exec(obra.detalhe)?.[1];
}

export function LinkAssistidos({ usuario }: { usuario?: string }) {
  const endereco = usuario ? "/@" + usuario + "/assistidos" : "/assistidos";
  return <Link className="link-assistidos" href={endereco} prefetch={false} onNavigate={evento => {
    evento.preventDefault();
    history.pushState(null, "", endereco);
    window.scrollTo(0, 0);
  }}>Filmes assistidos</Link>;
}

function GradeAssistidos({ obras, voltar }: { obras: Obra[]; voltar: () => void }) {
  const [ordem, ordenar] = useState<Ordem>("titulo");
  const [obra, selecionar] = useState<Obra>();
  const modal = useRef<HTMLDialogElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const filmes = obras.map(item => ({ ...filmesLocais.get(item.id), ...item })).sort((a, b) => {
    const titulo = porTitulo.compare(a.titulo, b.titulo);
    if (ordem === "titulo") return titulo;
    const anoA = anoDoFilme(a), anoB = anoDoFilme(b);
    if (!anoA || !anoB) return Number(!anoA) - Number(!anoB) || titulo;
    const direcao = ordem === "recentes" ? -1 : 1;
    return direcao * anoA.localeCompare(anoB) ||
      Number(!a.lancamento) - Number(!b.lancamento) ||
      direcao * (a.lancamento ?? "").localeCompare(b.lancamento ?? "") || titulo;
  });

  return <main className="pagina-assistidos">
    <button type="button" className="voltar" onClick={voltar}>← Voltar ao perfil</button>
    <div className="cabecalho-assistidos">
      <h1 tabIndex={-1} ref={titulo}>Filmes assistidos</h1>
      {filmes.length > 0 && <label>Ordenar por
        <select value={ordem} onChange={evento => ordenar(evento.currentTarget.value as Ordem)}>
          <option value="titulo">Título (A–Z)</option>
          <option value="recentes">Lançamento (mais recentes)</option>
          <option value="antigos">Lançamento (mais antigos)</option>
        </select>
      </label>}
    </div>
    {filmes.length ? <ul className="grade-capas grade-assistidos">
      {filmes.map(item => {
        const ano = anoDoFilme(item);
        return <li key={item.id}>
          <button type="button" aria-label={ano ? item.titulo + ", " + ano : item.titulo} aria-haspopup="dialog"
            onClick={() => { selecionar(item); modal.current?.showModal(); }}>
            <Capa obra={item} carregamento="lazy" tamanhos="(max-width: 480px) 29vw, (max-width: 760px) 23vw, 165px" />
            <span className="legenda-assistidos" aria-hidden="true"><b>{item.titulo}</b>{ano && <small>{ano}</small>}</span>
          </button>
        </li>;
      })}
    </ul> : <p className="vazio">Nenhum filme assistido ainda.</p>}
    <PainelObra modal={modal} aoFechar={() => {
      if (obra && !obras.some(item => item.id === obra.id)) titulo.current?.focus();
      selecionar(undefined);
    }}>{obra && <Ficha key={obra.id} obra={obra} secao="filmes" />}</PainelObra>
  </main>;
}

function AssistidosProprios({ voltar }: { voltar: () => void }) {
  const { obras } = useFilmesVistos();
  const { progressos } = useAcompanhamento("filmes");
  const [registros, definir] = useState<Registro[]>([]);
  useEffect(() => {
    function carregar() { definir(lerRegistros("filmes")); }
    carregar();
    window.addEventListener("storage", carregar);
    window.addEventListener("grifo-atualizado", carregar);
    return () => { window.removeEventListener("storage", carregar); window.removeEventListener("grifo-atualizado", carregar); };
  }, []);
  return <GradeAssistidos obras={resumir(registros, progressos, new Date().getFullYear(), obras).obras} voltar={voltar} />;
}

function AssistidosDaPessoa({ usuario, voltar }: { usuario: string; voltar: () => void }) {
  const proprio = useContext(PerfilDaConta)?.perfil?.usuario === usuario;
  const [dados, definir] = useState<PerfilPublico>();
  const [aviso, avisar] = useState("");
  useEffect(() => {
    let ativo = true;
    function carregar() {
      consultar<PerfilPublico>({ ver: "perfil", usuario, secao: "filmes", ano: String(new Date().getFullYear()) })
        .then(resultado => { if (ativo) { definir(resultado); avisar(""); } })
        .catch(erro => { if (ativo) avisar(erro instanceof Error ? erro.message : "Não foi possível abrir esta lista."); });
    }
    carregar();
    window.addEventListener("grifo-social", carregar);
    if (proprio) window.addEventListener("grifo-atualizado", carregar);
    return () => {
      ativo = false;
      window.removeEventListener("grifo-social", carregar);
      window.removeEventListener("grifo-atualizado", carregar);
    };
  }, [usuario, proprio]);
  if (!dados?.visivel) return <main className="pagina-assistidos">
    <button type="button" className="voltar" onClick={voltar}>← Voltar ao perfil</button>
    <h1>Filmes assistidos</h1>
    <p role="status">{aviso || (dados ? "Este perfil é privado." : "Carregando filmes assistidos…")}</p>
  </main>;
  return <GradeAssistidos obras={resumir(dados.registros, dados.progressos, new Date().getFullYear(), dados.assistidos).obras} voltar={voltar} />;
}

export function PaginaAssistidos({ usuario, voltar }: { usuario: string | null; voltar: () => void }) {
  return usuario ? <AssistidosDaPessoa key={usuario} usuario={usuario} voltar={voltar} /> : <AssistidosProprios voltar={voltar} />;
}
