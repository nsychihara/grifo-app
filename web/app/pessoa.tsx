import { useContext, useEffect, useRef, useState } from "react";
import { posicaoDoProgresso } from "./acompanhamento";
import { Capa } from "./busca";
import { selecao, type Obra, type Secao } from "./catalogo";
import { ComentariosResenha } from "./comentarios";
import { PerfilDaConta } from "./conta";
import { Ficha, PainelObra } from "./detalhes";
import { FavoritosPublicos } from "./favoritos-perfil";
import { LinkAssistidos } from "./lista-assistidos";
import { Avatar, BotaoSeguir, Curtir, ListaPessoas } from "./pessoas";
import { resumir } from "./registros";
import { compartilhar, consultar, nomeDe, type PerfilPublico } from "./social";

export function PerfilPessoa({ usuario, secao, abrirMeuPerfil }: { usuario: string; secao: Secao; abrirMeuPerfil: () => void }) {
  const livros = secao === "livros";
  const proprio = useContext(PerfilDaConta)?.perfil?.usuario === usuario;
  const ano = new Date().getFullYear();
  const [dados, definir] = useState<PerfilPublico>();
  const [aviso, avisar] = useState("");
  const [lista, abrirLista] = useState<"seguidores" | "seguindo">();
  const [todos, mostrarTodos] = useState(false);
  const [obra, selecionar] = useState<Obra>();
  const modal = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let ativo = true;
    function carregar() {
      consultar<PerfilPublico>({ ver: "perfil", usuario, secao, ano: String(ano) }).then(resultado => {
        if (!ativo) return;
        definir(resultado); avisar("");
        document.title = (resultado.pessoa.apelido ? resultado.pessoa.apelido + " (@" + usuario + ")" : "@" + usuario) + " · Grifo";
      })
        .catch(erro => { if (ativo) avisar(erro instanceof Error ? erro.message : "Não foi possível abrir este perfil."); });
    }
    carregar();
    window.addEventListener("grifo-social", carregar);
    if (proprio) window.addEventListener("grifo-atualizado", carregar);
    return () => {
      ativo = false;
      window.removeEventListener("grifo-social", carregar);
      window.removeEventListener("grifo-atualizado", carregar);
    };
  }, [usuario, secao, ano, proprio]);

  if (!dados) return <main className="pagina-pessoa"><p role="status">{aviso || "Carregando perfil…"}</p></main>;

  const { pessoa } = dados;
  const nome = nomeDe(pessoa);
  const resumo = resumir(dados.registros, dados.progressos, ano, dados.assistidos);
  const andamento = dados.progressos.filter(item => !item.concluido);
  const paraDepois = livros ? dados.queroLer ?? [] : dados.watchlist;
  const registros = todos ? dados.registros : dados.registros.slice(0, 8);
  function abrirObra(item: Obra) {
    selecionar({ ...selecao[secao].find(local => local.id === item.id), ...item });
    modal.current?.showModal();
  }

  return <main className="pagina-pessoa" data-secao={secao}>
    {pessoa.eu && <p className="aviso-proprio">É assim que as pessoas veem seu perfil.
      <button type="button" className="titulo-obra" onClick={abrirMeuPerfil}>Voltar ao meu perfil</button></p>}
    <div className="identidade-perfil">
      <Avatar pessoa={pessoa} tamanho={72} />
      <div className="nome-perfil"><h1>{nome}</h1><small>{pessoa.apelido ? "@" + pessoa.usuario : ""}{pessoa.privado ? (pessoa.apelido ? " · " : "") + "Perfil privado" : ""}</small></div>
      <div className="controles">
        <BotaoSeguir key={pessoa.sigo} pessoa={pessoa} />
        <button type="button" onClick={() => compartilhar(pessoa.usuario, nome).then(avisar).catch(() => avisar("Não foi possível copiar o link."))}>Compartilhar</button>
      </div>
      {dados.bio && <p>{dados.bio}</p>}
      <div className="social-perfil">
        <button type="button" disabled={!dados.visivel} onClick={() => abrirLista("seguidores")}><b>{dados.seguidores}</b> {dados.seguidores === 1 ? "seguidor" : "seguidores"}</button>
        <button type="button" disabled={!dados.visivel} onClick={() => abrirLista("seguindo")}><b>{dados.seguindo}</b> seguindo</button>
        {pessoa.meSegue && <span className="selo">{pessoa.sigo === "sim" ? "Vocês se seguem" : "Segue você"}</span>}
      </div>
      {aviso && <p role="status">{aviso}</p>}
    </div>

    {!dados.visivel ? <div className="vazio perfil-fechado">
      <h2>Este perfil é privado</h2>
      <p>{pessoa.sigo === "pedido" ? "Seu pedido está aguardando a aprovação de " + nome + "." : "Siga " + nome + " para ver o diário, as notas e as resenhas."}</p>
    </div> : <>
      {!!dados.favoritos.length && <FavoritosPublicos favoritos={dados.favoritos} secao={secao} abrir={abrirObra} />}
      <dl className="estatisticas">
        <div><dt>{livros ? "Livros lidos" : <LinkAssistidos usuario={pessoa.usuario} />}</dt><dd>{resumo.concluidas}</dd></div>
        <div><dt>{livros ? "Páginas marcadas" : "Minutos marcados"}</dt><dd>{resumo.unidades.toLocaleString("pt-BR")}</dd></div>
        <div><dt>Resenhas</dt><dd>{resumo.resenhas}</dd></div>
        <div><dt>Nota média</dt><dd>{resumo.media ? resumo.media + " / 5" : "—"}</dd></div>
      </dl>

      <div className="atividade-perfil atividade-pessoa">
        <article>
          <h2>Diário</h2>
          {!dados.registros.length && <p className="vazio">{nome} ainda não registrou {livros ? "livros" : "filmes"}.</p>}
          <ol className="registros-pessoa">{registros.map(registro => <li key={registro.id}>
            <button type="button" className="capa-atividade" tabIndex={-1} aria-hidden="true" onClick={() => abrirObra(registro.obra)}><Capa obra={registro.obra} /></button>
            <div>
              <b><button type="button" className="titulo-obra" onClick={() => abrirObra(registro.obra)}>{registro.obra.titulo}</button></b>
              <small className="dados-registro"><time dateTime={registro.data}>{new Date(registro.data).toLocaleDateString("pt-BR")}</time>
                <span className="nota-registro">{registro.nota === null ? "Assistido" : "★ " + registro.nota + "/5"}</span></small>
              {registro.resenha.trim() && <p className="resenha">{registro.resenha}</p>}
            </div>
            {registro.resenha.trim() && <div className="interacoes-resenha">
              <ComentariosResenha usuario={pessoa.usuario} registro={registro.id}>
                <Curtir autor={pessoa} registro={registro.id} curtidas={registro.curtidas} curti={registro.curti} />
              </ComentariosResenha>
            </div>}
          </li>)}</ol>
          {dados.registros.length > registros.length && <div className="controles">
            <button type="button" onClick={() => mostrarTodos(true)}>Ver os {dados.registros.length} registros</button></div>}
        </article>
        <div>
          {dados.meta !== null && <article><h2>Meta de {ano}</h2>
            <p className="placar-meta"><strong>{resumo.realizadas}</strong> de {dados.meta} {secao}</p>
            <progress aria-label="Progresso da meta anual" max={dados.meta} value={Math.min(resumo.realizadas, dados.meta)} />
          </article>}
          {andamento.length > 0 && <article><h2>{livros ? "Lendo agora" : "Assistindo agora"}</h2>
            {andamento.slice(0, 4).map(item => <button type="button" className="item-perfil" key={item.obra.id} onClick={() => abrirObra(item.obra)}>
              <Capa obra={item.obra} />
              <span><b>{item.obra.titulo}</b><small>{posicaoDoProgresso(item, secao)}</small></span>
            </button>)}
          </article>}
          {paraDepois.length > 0 && <article><h2>{livros ? "Quero ler" : "Watchlist"}</h2>
            <ul className="grade-capas">{paraDepois.slice(0, 8).map(item => <li key={item.id}>
              <button type="button" aria-label={"Abrir ficha de " + item.titulo} title={item.titulo} onClick={() => abrirObra(item)}><Capa obra={item} /></button>
            </li>)}</ul>
          </article>}
          {dados.listas.length > 0 && <article><h2>{livros ? "Estantes" : "Sessões"}</h2>
            {dados.listas.map(item => <details className="lista-pessoa" key={item.id}>
              <summary><b>{item.nome}</b><small>{item.obras.length} {item.obras.length === 1 ? (livros ? "livro" : "filme") : secao}</small></summary>
              <ul className="grade-capas">{item.obras.map(obraDaLista => <li key={obraDaLista.id}>
                <button type="button" aria-label={"Abrir ficha de " + obraDaLista.titulo} title={obraDaLista.titulo} onClick={() => abrirObra(obraDaLista)}><Capa obra={obraDaLista} /></button>
              </li>)}</ul>
            </details>)}
          </article>}
        </div>
      </div>
    </>}
    {lista && <ListaPessoas usuario={pessoa.usuario} tipo={lista} aoFechar={() => abrirLista(undefined)} />}
    <PainelObra modal={modal} aoFechar={() => selecionar(undefined)}>{obra && <Ficha key={obra.id} obra={obra} secao={secao} />}</PainelObra>
  </main>;
}
