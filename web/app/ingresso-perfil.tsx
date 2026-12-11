import type { CSSProperties } from "react";
import type { Secao } from "./catalogo";
import { desenhoDaEstrela } from "./ficha-diario";
import { LinkAssistidos } from "./lista-assistidos";

function Estrelas({ cheias }: { cheias?: boolean }) {
  return [1, 2, 3, 4, 5].map(n => <svg key={n} viewBox="0 0 24 24" data-cheia={cheias} aria-hidden="true"><path d={desenhoDaEstrela} /></svg>);
}

export function IngressoPerfil({ secao, concluidas, resenhas, media, avaliacoes, usuario }: {
  secao: Secao; concluidas: number; resenhas: number; media: string | null; avaliacoes: number; usuario?: string;
}) {
  const livros = secao === "livros";
  const nota = media ? Number(media.replace(",", ".")) : 0;
  return <dl className="ingresso-perfil" data-secao={secao}>
    <div>
      <dt>{livros ? "Livros lidos" : <LinkAssistidos usuario={usuario} />}</dt>
      <dd className="etiqueta-ingresso" aria-hidden="true">{livros ? "Lidos" : "Ingressos"}</dd>
      <dd className="numero-ingresso">{concluidas}</dd>
    </div>
    <div>
      <dt>Resenhas</dt>
      <dd className="etiqueta-ingresso" aria-hidden="true">{livros ? "Anotações" : "Críticas"}</dd>
      <dd className="numero-ingresso">{resenhas}</dd>
    </div>
    <div>
      <dt>{avaliacoes ? "Média de " + avaliacoes + (avaliacoes === 1 ? " avaliação" : " avaliações") : "Nenhuma avaliação ainda"}</dt>
      <dd className="etiqueta-ingresso" aria-hidden="true">{livros ? "Parecer" : "Nota da casa"}</dd>
      <dd className="numero-ingresso">
        <span className="estrelas-media" aria-hidden="true"><Estrelas /><span style={{ "--cheias": Math.floor(nota), "--fracao": nota % 1 } as CSSProperties}><Estrelas cheias /></span></span>
        <span className="valor-media">{media ?? "—"}</span>
      </dd>
    </div>
  </dl>;
}
