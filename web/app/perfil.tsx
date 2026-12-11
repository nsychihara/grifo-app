import { armazenamento } from "./armazenamento";
import { PerfilDaConta } from "./conta";
import { useContext, useEffect, useLayoutEffect, useRef, useState, type ChangeEvent, type FormEvent, type Ref, type RefObject } from "react";
import { BotaoParaDepois, EditorProgresso, posicaoDoProgresso, useAcompanhamento } from "./acompanhamento";
import { useFilmesVistos } from "./assisti";
import { Capa } from "./busca";
import { lerRegistros, resumir } from "./registros";
import { selecao, type Obra, type Registro, type Secao } from "./catalogo";
import { ComentariosResenha } from "./comentarios";
import { Ficha, PainelObra } from "./detalhes";
import { FavoritosPerfil } from "./favoritos-perfil";
import { FichaDoDiario } from "./ficha-diario";
import { IngressoPerfil } from "./ingresso-perfil";
import { CampoUsuario, ListaPessoas, OpcaoPrivado } from "./pessoas";
import { abrirPessoa, compartilhar, consultar } from "./social";
import { RecorteFoto } from "./recorte-foto";

function AtividadeRecente({ secao, registros, abrirDiario, ref }: { secao: Secao; registros: Registro[]; abrirDiario: () => void; ref?: Ref<HTMLElement> }) {
  const [registroAberto, selecionar] = useState<Registro>();
  const modal = useRef<HTMLDialogElement>(null);
  const livros = secao === "livros";
  const Cartao = livros ? "div" : "button";
  const botaoDiario = <div className="controles"><button type="button" onClick={abrirDiario}>Abrir diário</button></div>;

  return <article ref={ref} className={livros ? "atividade-recente" : "atividade-recente atividade-filmes"}>
    <div className="cabecalho-atividade">
      <h2>Atividade recente</h2>
      {!livros && botaoDiario}
    </div>
    {registros.length === 0 ? <p className={livros ? undefined : "vazio"}>{livros ? "Suas avaliações e resenhas do diário aparecem aqui." : "Os filmes que você registrar no diário aparecem aqui."}</p> :
      <ul className="grade-registros">
        {registros.slice(0, 4).map(registro => <li key={registro.id}>
          <Cartao className="registro-recente" {...(livros ? {} : {
            type: "button" as const, "aria-label": "Ver ficha de " + registro.obra.titulo, "aria-haspopup": "dialog" as const,
            "aria-describedby": "dados-registro-" + registro.id,
            onClick: () => { selecionar(registro); modal.current?.showModal(); },
          })}>
            <span className="capa-registro-perfil">
              <Capa obra={registro.obra} tamanhoLivro={livros ? "resultado" : undefined}
                tamanhos={livros ? undefined : "(max-width: 760px) 43vw, (max-width: 1099px) 22vw, 170px"} />
              {!livros && <span className="abrir-registro" aria-hidden="true">›</span>}
            </span>
            <span className="titulo-registro-perfil">{registro.obra.titulo}</span>
            <small className="dados-registro" id={"dados-registro-" + registro.id}><time dateTime={registro.data}>{new Date(registro.data).toLocaleDateString("pt-BR")}</time>
              <span className="nota-registro">{registro.nota === null ? "Assistido" : "★ " + registro.nota + "/5"}</span>
            </small>
            {registro.resenha && <small className="trecho-perfil">{registro.resenha}</small>}
          </Cartao>
        </li>)}
      </ul>}
    {livros && botaoDiario}
    {!livros && <PainelObra modal={modal} aoFechar={() => selecionar(undefined)}>{registroAberto && <>
      <Ficha key={registroAberto.obra.id} secao="filmes"
        obra={{ ...selecao.filmes.find(obra => obra.id === registroAberto.obra.id), ...registroAberto.obra }} />
      <section className="anotacao-registro">
        <h3>Meu registro</h3>
        <div className="dados-registro">
          <time dateTime={registroAberto.data}>{new Date(registroAberto.data).toLocaleDateString("pt-BR")}</time>
          <span className="nota-registro">{registroAberto.nota === null ? "Assistido" : "★ " + registroAberto.nota + "/5"}</span>
        </div>
        {registroAberto.resenha.trim() && <>
          <p className="resenha">{registroAberto.resenha}</p>
          <ComentariosResenha registro={registroAberto.id} />
        </>}
      </section>
    </>}</PainelObra>}
  </article>;
}

function ListaParaDepois({ secao, acompanhamento, vizinho }: { secao: Secao; acompanhamento: ReturnType<typeof useAcompanhamento>; vizinho?: RefObject<HTMLElement | null> }) {
  const { listaParaDepois, alternarParaDepois, aviso } = acompanhamento;
  const [obra, selecionar] = useState<Obra>();
  const [mensagem, avisar] = useState("");
  const [inteira, mostrarInteira] = useState(false);
  const [altura, definirAltura] = useState<number>();
  const [ocultos, definirOcultos] = useState(0);
  const modal = useRef<HTMLDialogElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const artigo = useRef<HTMLElement>(null);
  const lista = useRef<HTMLUListElement>(null);
  const livros = secao === "livros";
  const marcado = listaParaDepois.some(item => item.id === obra?.id);
  const recolhida = altura !== undefined && !inteira;
  const visiveis = inteira || recolhida ? listaParaDepois : listaParaDepois.slice(0, 4);

  useLayoutEffect(() => {
    const alvo = vizinho?.current, proprio = artigo.current;
    if (!alvo || !proprio) return;
    function medir() { definirAltura(alvo!.getBoundingClientRect().top === proprio!.getBoundingClientRect().top ? alvo!.offsetHeight : undefined); }
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(alvo);
    return () => observador.disconnect();
  }, [vizinho]);

  useLayoutEffect(() => {
    const itens = lista.current;
    if (!recolhida || !itens) { definirOcultos(0); return; }
    function contar() {
      const filhos = [...itens!.children] as HTMLElement[];
      const falta = filhos[0].getBoundingClientRect().bottom - itens!.getBoundingClientRect().bottom;
      if (falta > 1) definirAltura(atual => atual! + Math.ceil(falta));
      definirOcultos(filhos.filter(filho => filho.offsetLeft > filhos[0].offsetLeft).length);
    }
    contar();
    const observador = new ResizeObserver(contar);
    observador.observe(itens);
    return () => observador.disconnect();
  }, [recolhida, listaParaDepois]);

  return <article ref={artigo} className={recolhida ? "lista-para-depois recolhida" : "lista-para-depois"} style={recolhida ? { height: altura } : undefined}
    aria-labelledby="titulo-para-depois">
    <h2 id="titulo-para-depois" tabIndex={-1} ref={titulo}>{livros ? "Quero ler" : "Watchlist"}</h2>
    {mensagem && <p role="status">{mensagem}</p>}
    {listaParaDepois.length === 0 ? <p className="vazio">{livros ? "Use “Quero ler” na ficha de um livro para guardá-lo aqui." :
      "Use “+ Watchlist” na ficha de um filme para guardar aqui o que quer ver depois."}</p> :
      <><ul ref={lista}>{visiveis.map((item, indice) => <li key={item.id} inert={recolhida && indice >= visiveis.length - ocultos}>
        <button type="button" className="item-perfil" aria-label={"Ver ficha de " + item.titulo} aria-haspopup="dialog"
          onClick={() => { avisar(""); selecionar({ ...selecao[secao].find(local => local.id === item.id), ...item }); modal.current?.showModal(); }}>
          <Capa obra={item} /><span><b>{item.titulo}</b><small>{item.detalhe}</small></span>
          <span className="seta-para-depois" aria-hidden="true">›</span>
        </button>
      </li>)}</ul>
      {(inteira || (recolhida ? ocultos > 0 : listaParaDepois.length > 4)) && <button type="button" className="editar-pagina" aria-expanded={inteira}
        onClick={() => mostrarInteira(!inteira)}>{inteira ? "Mostrar menos" : "Ver todos os " + listaParaDepois.length + " " + secao}</button>}</>}
    <PainelObra modal={modal} aoFechar={() => { if (!marcado) titulo.current?.focus(); selecionar(undefined); }}>{obra && (livros ?
      <FichaDoDiario key={obra.id} obra={obra} secao={secao} acompanhamento={acompanhamento} fechar={() => modal.current?.close()} avisar={avisar} /> : <>
      <Ficha key={obra.id} secao={secao} obra={obra} />
      <div className="controles"><BotaoParaDepois secao={secao} marcado={marcado} alternar={() => alternarParaDepois(obra)} /></div>
      {aviso && <p role="alert">{aviso}</p>}
    </>)}</PainelObra>
  </article>;
}

export function Perfil({ secao, abrirDiario }: { secao: Secao; abrirDiario: () => void }) {
  const conta = useContext(PerfilDaConta);
  const perfil = conta?.perfil;
  const [editarPerfil, definirEdicao] = useState(false);
  const [salvandoPerfil, definirSalvando] = useState(false);
  const [avisoPerfil, definirAviso] = useState("");
  const [arquivoFoto, definirArquivoFoto] = useState<File>();
  const [fotoRecortada, definirFotoRecortada] = useState<string>();
  const campoFoto = useRef<HTMLInputElement>(null);
  const [social, definirSocial] = useState<{ seguidores: number; seguindo: number }>();
  const [lista, abrirLista] = useState<"seguidores" | "seguindo">();
  const atividade = useRef<HTMLElement>(null);

  useEffect(() => {
    const usuario = perfil?.usuario;
    if (!usuario) return;
    function carregar() { consultar<{ seguidores: number; seguindo: number }>({ ver: "resumo", usuario: usuario! }).then(definirSocial).catch(() => {}); }
    carregar();
    window.addEventListener("grifo-social", carregar);
    return () => window.removeEventListener("grifo-social", carregar);
  }, [perfil?.usuario]);

  function escolherFoto(evento: ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.currentTarget.files?.[0];
    evento.currentTarget.value = "";
    if (!arquivo) return;
    definirAviso("");
    if (arquivo.size > 10 * 1024 * 1024) {
      definirAviso("Escolha uma imagem de até 10 MB.");
      return;
    }
    definirArquivoFoto(arquivo);
  }

  async function salvarPerfil(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!conta || salvandoPerfil || arquivoFoto) return;
    const dados = new FormData(evento.currentTarget);
    definirSalvando(true);
    definirAviso("");
    try {
      await conta.salvar({apelido:String(dados.get("apelido")), bio:String(dados.get("bio")), foto:fotoRecortada,
        usuario:String(dados.get("usuario")), privado:dados.get("privado") === "on"});
      definirFotoRecortada(undefined);
      definirEdicao(false);
      definirAviso("Perfil salvo.");
    } catch (erro) {
      definirAviso(erro instanceof Error ? erro.message : "Não foi possível salvar o perfil.");
    } finally { definirSalvando(false); }
  }
  const livros = secao === "livros";
  const ano = new Date().getFullYear();
  const chave = "grifo.meta.v1." + secao + "." + ano;
  const padrao = livros ? 24 : 100;
  const [meta, setMeta] = useState(padrao);
  const [editando, editar] = useState(false);
  const [leituraEmEdicao, editarLeitura] = useState<string>();
  const [aviso, setAviso] = useState("");
  const [registros, setRegistros] = useState<Registro[]>([]);
  const acompanhamento = useAcompanhamento(secao);
  const assistidos = useFilmesVistos().obras;

  useEffect(() => {
    function carregar() {
      try {
        setRegistros(lerRegistros(secao));
        const valor = Number(armazenamento.getItem(chave));
        setMeta(Number.isSafeInteger(valor) && valor > 0 ? valor : padrao);
      } catch { setAviso("Não foi possível ler os dados do perfil."); }
    }
    carregar();
    window.addEventListener("storage", carregar);
    window.addEventListener("grifo-atualizado", carregar);
    return () => { window.removeEventListener("storage", carregar); window.removeEventListener("grifo-atualizado", carregar); };
  }, [secao, chave, padrao]);

  const { concluidas, realizadas, notas, resenhas, avaliacoes, media } = resumir(registros, acompanhamento.progressos, ano, livros ? [] : assistidos);
  const andamento = acompanhamento.progressos.filter(item => !item.concluido);

  async function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const valor = Number(new FormData(evento.currentTarget).get("meta"));
    if (!Number.isSafeInteger(valor) || valor <= 0) {
      setAviso("Use um número inteiro maior que zero.");
      return;
    }
    try {
      await armazenamento.gravar(chave, String(valor));
      setMeta(valor); editar(false); setAviso("Meta salva.");
    } catch { setAviso("Não foi possível salvar sua meta neste navegador."); }
  }

  const foto = fotoRecortada ?? perfil?.foto;
  return <main className="pagina-perfil"><h1>Perfil de <em>{secao}</em></h1>
    {conta && <div className="identidade-perfil">
      {foto ? <img className="foto-perfil" src={foto} alt="Foto de perfil" /> :
        <span aria-hidden="true">{Array.from(perfil?.apelido || perfil?.usuario || "✦")[0].toLocaleUpperCase("pt-BR")}</span>}
      <div className="nome-perfil">
        {perfil?.apelido && <h2>{perfil.apelido}</h2>}
        {!perfil?.apelido && <h2>{perfil?.usuario ? "@" + perfil.usuario : "Meu perfil"}</h2>}
        <small>{perfil?.usuario && perfil.apelido ? "@" + perfil.usuario + " · " : ""}{conta.email}</small>
      </div>
      {!editarPerfil && <div className="controles"><button onClick={() => { definirEdicao(true); definirAviso(""); }}>Editar perfil</button>
        {perfil?.usuario && <button onClick={() => compartilhar(perfil.usuario!, perfil.apelido || "@" + perfil.usuario)
          .then(definirAviso).catch(() => definirAviso("Não foi possível copiar o link."))}>Compartilhar perfil</button>}
        <button disabled={conta.ocupado} onClick={conta.sair}>Sair da conta</button></div>}
      {perfil?.bio && <p>{perfil.bio}</p>}
      {editarPerfil ? <form className="editar-identidade perfil" onSubmit={salvarPerfil}>
        <div className="controles">
          <button type="button" disabled={salvandoPerfil} onClick={() => campoFoto.current?.click()}>
            {foto ? "Trocar foto de perfil" : "Escolher foto de perfil"}
          </button>
          <input ref={campoFoto} type="file" accept="image/jpeg,image/png,image/webp" disabled={salvandoPerfil} onChange={escolherFoto} hidden />
        </div>
        <CampoUsuario inicial={perfil?.usuario ?? ""} />
        <label>Apelido<input name="apelido" maxLength={40} defaultValue={perfil?.apelido} autoFocus /></label>
        <label>Bio<textarea name="bio" rows={3} maxLength={200} defaultValue={perfil?.bio} /></label>
        <OpcaoPrivado marcado={perfil?.privado} />
        <div className="acoes">
          <button type="button" disabled={salvandoPerfil} onClick={() => { definirEdicao(false); definirFotoRecortada(undefined); definirAviso(""); }}>Cancelar</button>
          <button className="principal" disabled={salvandoPerfil}>Salvar perfil</button>
        </div>
      </form> : <IngressoPerfil secao={secao} concluidas={concluidas} resenhas={resenhas} media={media} avaliacoes={avaliacoes.length} />}
      {arquivoFoto && <RecorteFoto arquivo={arquivoFoto} aoConfirmar={definirFotoRecortada} aoFechar={() => definirArquivoFoto(undefined)} />}
      {perfil?.usuario && !editarPerfil && <div className="social-perfil">
        <button type="button" onClick={() => abrirLista("seguidores")}><b>{social?.seguidores ?? "–"}</b> {social?.seguidores === 1 ? "seguidor" : "seguidores"}</button>
        <button type="button" onClick={() => abrirLista("seguindo")}><b>{social?.seguindo ?? "–"}</b> seguindo</button>
        {perfil.privado && <span className="selo">Perfil privado</span>}
        <button type="button" className="ver-publico" onClick={() => abrirPessoa(perfil.usuario!)}>Ver como os outros veem →</button>
      </div>}
      {lista && perfil?.usuario && <ListaPessoas usuario={perfil.usuario} tipo={lista} proprio aoFechar={() => abrirLista(undefined)} />}
      {avisoPerfil && <p role="status">{avisoPerfil}</p>}
      {conta.importar && <div className="importar-perfil">
        <p>Este navegador tem dados fora da sua conta, como registros, favoritos e itens das listas Quero ler e Watchlist. Itens já existentes na conta são preservados.</p>
        <div className="controles"><button disabled={conta.ocupado} onClick={conta.importar}>Importar dados deste navegador</button></div>
      </div>}
    </div>}
    <FavoritosPerfil {...acompanhamento} secao={secao} abrirDiario={abrirDiario} />
    {!conta && <IngressoPerfil secao={secao} concluidas={concluidas} resenhas={resenhas} media={media} avaliacoes={avaliacoes.length} />}
    <div className="atividade-perfil">
      <AtividadeRecente ref={atividade} secao={secao} registros={registros} abrirDiario={abrirDiario} />
      <div>
        {!livros && <ListaParaDepois secao={secao} acompanhamento={acompanhamento} vizinho={atividade} />}
        {(livros || andamento.length > 0) && <article>
          <h2>{livros ? "Lendo agora" : "Assistindo agora"}</h2>
          {andamento.length === 0 && <p>Nenhuma obra em andamento.</p>}
          {(livros ? andamento : andamento.slice(0, 3)).map(item => {
            const aberta = leituraEmEdicao === item.obra.id;
            return <div key={item.obra.id}>
              <div className="item-perfil">
                <Capa obra={item.obra} />
                <div><b>{item.obra.titulo}</b><small>{posicaoDoProgresso(item, secao)}</small>
                  {livros && <button type="button" className="editar-pagina" aria-expanded={aberta}
                    aria-label={"Atualizar página de " + item.obra.titulo}
                    onClick={() => editarLeitura(aberta ? undefined : item.obra.id)}>Atualizar página</button>}
                </div>
              </div>
              {livros && aberta && <EditorProgresso obra={item.obra} item={item} secao={secao}
                atualizar={acompanhamento.atualizarProgresso}
                fechar={() => editarLeitura(atual => atual === item.obra.id ? undefined : atual)} />}
            </div>;
          })}
        </article>}
        {livros && <ListaParaDepois secao={secao} acompanhamento={acompanhamento} />}
      </div>
    </div>
    <div className="colunas perfil">
      <article><h2>Meta de {ano}</h2>
        <p className="placar-meta"><strong>{realizadas}</strong> de {meta} {secao}</p>
        <progress aria-label="Progresso da meta anual" max={meta} value={Math.min(realizadas, meta)} />
        <p>{realizadas >= meta ? "Meta alcançada!" : (meta - realizadas) + " para alcançar a meta deste ano."}</p>
        {editando ? <form onSubmit={salvar}><label>Quantidade de {secao}
          <input type="number" name="meta" defaultValue={meta} min="1" step="1" required autoFocus /></label>
          <div className="acoes"><button type="button" onClick={() => editar(false)}>Cancelar</button><button className="principal">Salvar meta</button></div>
        </form> : <div className="controles"><button onClick={() => { editar(true); setAviso(""); }}>Editar meta</button></div>}
        <div role="status">{aviso || acompanhamento.aviso}</div>
      </article>
      <article><h2>Distribuição das notas</h2>
        {notas.map((quantidade, i) => <div className="faixa-nota" key={i}>
          <span aria-label={i + 1 + " estrelas"}>{i + 1} ★</span>
          <progress aria-label={i + 1 + " estrelas, " + quantidade + " avaliações"} max={Math.max(1, ...notas)} value={quantidade} />
          <small>{quantidade}</small>
        </div>)}
        <small>{avaliacoes.length === 1 ? "1 avaliação" : avaliacoes.length + " avaliações"}</small>
      </article>
    </div>
  </main>;
}
