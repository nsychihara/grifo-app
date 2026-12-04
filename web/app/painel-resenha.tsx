import { useEffect, useRef, useState } from "react";
import { Comentarios } from "./comentarios";
import { PainelObra } from "./detalhes";
import { lerResenha, nomeDe, type DestinoResenha, type ResenhaSocial } from "./social";

function Resenha({ destino }: { destino: DestinoResenha }) {
  const [dados, definirDados] = useState<ResenhaSocial>();
  const [aviso, avisar] = useState("");
  const [tentativa, tentar] = useState(0);
  useEffect(() => {
    const controle = new AbortController();
    lerResenha(destino, undefined, controle.signal)
      .then(resenha => { if (!controle.signal.aborted) definirDados(resenha); })
      .catch(erro => { if (!controle.signal.aborted) avisar(erro instanceof Error ? erro.message : "Não foi possível abrir a resenha."); });
    return () => controle.abort();
  }, [destino, tentativa]);

  const registro = dados?.registro;
  return <section className="resenha-notificada">
    <h2 id="titulo-resenha-notificada">{registro?.obra.titulo ?? "Resenha"}</h2>
    {registro && dados ? <>
      <div className="dados-resenha-notificada">
        <span>{dados.pessoa.eu ? "Sua resenha" : nomeDe(dados.pessoa)}</span>
        <time dateTime={registro.data}>{new Date(registro.data).toLocaleDateString("pt-BR")}</time>
        {registro.nota !== null && <span className="nota-registro">★ {registro.nota}/5</span>}
        {dados.curtidas > 0 && <span className="curtidas">♥ {dados.curtidas}</span>}
      </div>
      <p className="resenha">{registro.resenha}</p>
      <h3>Comentários</h3>
      <Comentarios {...destino} inicial={dados} />
    </> : aviso ? <>
      <p role="alert">{aviso}</p>
      <div className="controles"><button type="button" onClick={() => { avisar(""); tentar(tentativa + 1); }}>Tentar novamente</button></div>
    </> : <p role="status">Carregando resenha…</p>}
  </section>;
}

export function PainelResenha() {
  const modal = useRef<HTMLDialogElement>(null);
  const [destino, selecionar] = useState<DestinoResenha>();
  useEffect(() => {
    function abrir(evento: Event) { selecionar((evento as CustomEvent<DestinoResenha>).detail); }
    window.addEventListener("grifo-resenha", abrir);
    return () => window.removeEventListener("grifo-resenha", abrir);
  }, []);
  useEffect(() => {
    if (destino && !modal.current?.open) modal.current?.showModal();
  }, [destino]);

  return <PainelObra modal={modal} rotulo="titulo-resenha-notificada" aoFechar={() => selecionar(undefined)}>
    {destino && <Resenha key={destino.usuario + ":" + destino.registro} destino={destino} />}
  </PainelObra>;
}
