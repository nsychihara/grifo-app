import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { armazenamento } from "./armazenamento";
import type { Obra } from "./catalogo";
import { prefixoAssistidos, prefixoWatchlist } from "./chaves";
import { lerMarcacoesAssistidos, lerRegistros, prefixoDiario } from "./registros";

const FilmesVistos = createContext<{ obras: Obra[]; registrados: Set<string> }>({ obras: [], registrados: new Set() });

export function useFilmesVistos() { return useContext(FilmesVistos); }

export function FilmesAssistidos({ children }: { children: ReactNode }) {
  const [vistos, definir] = useState(() => ({ obras: [] as Obra[], registrados: new Set<string>() }));
  useEffect(() => {
    function atualizar() {
      definir({ obras: lerMarcacoesAssistidos().obras, registrados: new Set(lerRegistros("filmes").map(registro => registro.obra.id)) });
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

export function BotaoAssisti({ obra }: { obra: Obra }) {
  const { obras, registrados } = useFilmesVistos();
  const [salvando, salvar] = useState(false);
  const [erro, avisar] = useState("");
  const registrado = registrados.has(obra.id);
  const visto = registrado || obras.some(item => item.id === obra.id);
  const rotulo = (registrado ? "Já assisti a " : visto ? "Desmarcar como assistido: " : "Marcar como assistido: ") + obra.titulo;
  async function marcar() {
    if (salvando || registrado) return;
    salvar(true);
    avisar("");
    try {
      if (lerRegistros("filmes").some(item => item.obra.id === obra.id)) return;
      const chave = prefixoAssistidos + obra.id;
      const { antigas } = lerMarcacoesAssistidos();
      const remover = antigas.filter(item => item.obra.id === obra.id).map(item => [prefixoDiario + item.id, null]);
      await armazenamento.gravarDados(visto ? { ...Object.fromEntries(remover), [chave]: null } : {
        [chave]: JSON.stringify({ ...obra, assistidoEm: Date.now() }), [prefixoWatchlist + obra.id]: null,
      });
      window.dispatchEvent(new Event("grifo-atualizado"));
    } catch { avisar("Não foi possível atualizar os filmes assistidos. Tente novamente."); }
    finally { salvar(false); }
  }
  return <><button type="button" className="botao-assisti" aria-label={rotulo} title={rotulo}
    aria-pressed={visto} disabled={salvando || registrado} onClick={marcar}>
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" fill={visto ? "currentColor" : "none"} />
    </svg>
  </button>{erro && <small role="alert">{erro}</small>}</>;
}
