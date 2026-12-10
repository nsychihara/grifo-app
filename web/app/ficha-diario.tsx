import { useState, type CSSProperties, type FormEvent } from "react";
import { armazenamento } from "./armazenamento";
import { BotaoAssisti } from "./assisti";
import { BotaoFavoritos, BotaoParaDepois, EditorProgresso, posicaoDoProgresso, useAcompanhamento } from "./acompanhamento";
import type { Obra, Registro, Secao } from "./catalogo";
import { DestinoLista, Ficha } from "./detalhes";
import { prefixoDiario } from "./registros";
import { transicao } from "./transicao";

const rotulosDaNota = ["Ruim", "Regular", "Bom", "Muito bom", "Excelente"];
export const desenhoDaEstrela ="M12 2.9l2.8 5.7 6.3.9-4.55 4.45 1.07 6.27L12 17.27l-5.62 2.95 1.07-6.27L2.9 9.5l6.3-.9z";

export function Estrelas({ nota }: { nota: number }) {
  return <span className="estrelas" role="img" aria-label={nota + " de 5 estrelas"}>
    {[1,2,3,4,5].map(n => <svg key={n} viewBox="0 0 24 24" data-cheia={n <= nota} aria-hidden="true"><path d={desenhoDaEstrela} /></svg>)}
  </span>;
}

export function FichaDoDiario({ obra, secao, acompanhamento, registros, fechar, avisar, priorizarCapa }: {
  obra: Obra;
  secao: Secao;
  acompanhamento: ReturnType<typeof useAcompanhamento>;
  registros?: Registro[];
  fechar: () => void;
  avisar: (mensagem: string) => void;
  priorizarCapa?: boolean;
}) {
  const [nota, setNota] = useState(0);
  const [erro, setErro] = useState("");
  const [editandoLeitura, editarLeitura] = useState(false);
  const livro = secao === "livros";
  const { favoritos, listaParaDepois, progressos, favoritar, alternarParaDepois, atualizarProgresso } = acompanhamento;
  const progresso = progressos.find(item => item.obra.id === obra.id);
  const lendo = progresso && !progresso.concluido;

  async function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!nota) { setErro("Selecione uma nota para registrar."); return; }
    const visto = !livro && registros?.find(r => r.obra.id === obra.id && r.nota === null);
    const registro = { obra, nota, secao, id: visto ? visto.id : crypto.randomUUID(), data: visto ? visto.data : new Date().toISOString(), resenha: String(new FormData(evento.currentTarget).get("resenha") || "").trim() };
    try { await armazenamento.gravar(prefixoDiario + registro.id, JSON.stringify(registro)); }
    catch { setErro("O navegador não conseguiu salvar. Sua resenha continua aqui."); return; }
    fechar();
    transicao(() => { window.dispatchEvent(new Event("grifo-atualizado")); avisar("Registro salvo no diário."); });
  }

  return <Ficha key={obra.id} obra={obra} secao={secao} mostrarAssisti={false} priorizarCapa={priorizarCapa} acoes={<>
      {!livro && <BotaoAssisti obra={obra} />}
      <BotaoFavoritos obra={obra} favoritos={favoritos} favoritar={favoritar} />
      {livro ? <>
        <button type="button" aria-expanded={editandoLeitura} onClick={() => editarLeitura(!editandoLeitura)}>
          {lendo ? "Atualizar página" : "Estou lendo"}
        </button>
        {progresso && <small role="status">{progresso.concluido ? "Leitura concluída" : posicaoDoProgresso(progresso, secao)}</small>}
      </> : <BotaoParaDepois secao={secao} marcado={listaParaDepois.some(item => item.id === obra.id)} alternar={() => alternarParaDepois(obra)} />}
    </>} rodape={paginas => <>
    {editandoLeitura && <EditorProgresso obra={obra} item={progresso?.concluido ? { ...progresso, atual: 0 } : progresso}
      secao={secao} totalSugerido={paginas} atualizar={atualizarProgresso} fechar={() => editarLeitura(false)} />}
    {!editandoLeitura && acompanhamento.aviso && <p role="alert">{acompanhamento.aviso}</p>}
    <DestinoLista obra={obra} secao={secao} />
    <form onSubmit={salvar}><h3>Registrar no diário</h3><fieldset className="avaliar"><legend>Sua nota<small>{nota ? nota + " de 5 · " + rotulosDaNota[nota - 1] : "Escolha de 1 a 5"}</small></legend>
      <div className="escala-nota">{[1,2,3,4,5].map(n => <label key={n} className="estrela" data-ativa={n <= nota} style={{ "--i": n } as CSSProperties}><input type="radio" name="nota" required aria-label={n + " de 5, " + rotulosDaNota[n - 1]} checked={nota === n} onChange={() => setNota(n)} /><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d={desenhoDaEstrela} /></svg></span></label>)}</div></fieldset>
    <label>Sua resenha<textarea name="resenha" rows={5} placeholder="O que ficou com você?" /></label>
    <p role="alert">{erro}</p><div className="acoes"><button type="button" onClick={() => fechar()}>Cancelar</button><button className="principal">Salvar no diário</button></div></form></>} />;
}
