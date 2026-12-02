import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { armazenamento } from "./armazenamento";
import type { Obra, Registro } from "./catalogo";
import { prefixoWatchlist } from "./chaves";
import { lerRegistros, prefixoDiario } from "./registros";

const FilmesVistos = createContext<Map<string, Registro>>(new Map());

export function FilmesAssistidos({ children }: { children: ReactNode }) {
  const [vistos, definir] = useState<Map<string, Registro>>(new Map());
  useEffect(() => {
    function atualizar() {
      const filmes = new Map<string, Registro>();
      for (const registro of lerRegistros("filmes")) {
        if (!filmes.has(registro.obra.id) || registro.nota !== null) filmes.set(registro.obra.id, registro);
      }
      definir(filmes);
    }
    atualizar();
    window.addEventListener("grifo-atualizado", atualizar);
    window.addEventListener("storage", atualizar);
    return () => {
      window.removeEventListener("grifo-atualizado", atualizar);
      window.removeEventListener("storage", atualizar);
    };
  }, []);
  return <FilmesVistos.Provider value={vistos}>{children}</FilmesVistos.Provider>;
}

export function BotaoAssisti({ obra, compacto = false }: { obra: Obra; compacto?: boolean }) {
  const visto = useContext(FilmesVistos).get(obra.id);
  const [salvando, salvar] = useState(false);
  const [erro, avisar] = useState("");
  const avaliado = visto != null && visto.nota !== null;
  const rotulo = (avaliado ? "Já assisti a " : visto ? "Desmarcar como assistido: " : "Marcar como assistido: ") + obra.titulo;
  async function marcar() {
    if (salvando || avaliado) return;
    salvar(true);
    avisar("");
    try {
      const registros = lerRegistros("filmes").filter(item => item.obra.id === obra.id);
      if (visto && registros.some(item => item.id === visto.id && item.nota === null)) {
        await armazenamento.gravar(prefixoDiario + visto.id, null);
      } else if (!visto && !registros.length) {
        const registro: Registro = { obra, secao: "filmes", id: "visto-" + encodeURIComponent(obra.id).replaceAll("%", "_"),
          data: new Date().toISOString(), nota: null, resenha: "" };
        await armazenamento.gravarDados({
          [prefixoDiario + registro.id]: JSON.stringify(registro),
          [prefixoWatchlist + obra.id]: null,
        });
      }
      window.dispatchEvent(new Event("grifo-atualizado"));
    } catch { avisar("Não foi possível atualizar o diário. Tente novamente."); }
    finally { salvar(false); }
  }
  return <><button type="button" className="botao-assisti" aria-label={rotulo} title={rotulo}
    aria-pressed={!!visto} disabled={salvando || avaliado} onClick={marcar}>
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" />
    </svg>{!compacto && (visto ? "Já assisti" : "Assisti")}
  </button>{erro && <small role="alert">{erro}</small>}</>;
}
