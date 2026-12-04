import type { Registro } from "../../catalogo";
import type { ComentarioResenha, ResenhaSocial } from "../../social";
import { banco } from "../conta/banco";
import { consultarComComentarios, curtidasDoRegistro, juntarPessoa, pessoa, prefixoRegistro, temResenha, visivel } from "./consultas";

const podeComentar = "COALESCE(p.conta = $1::int OR eu_sigo.aceito IS NOT NULL, false)";
const juntarRegistro = "JOIN itens i ON i.conta = p.conta AND i.chave = $3";
const resenhaVisivel = `p.usuario = $2 AND ${visivel} AND ${temResenha}`;
const porPagina = 30;

export function idDoRegistro(valor: unknown) {
  return typeof valor === "string" && /^[\w-]{1,100}$/.test(valor) ? valor : "";
}

export function idDoComentario(valor: unknown) {
  return typeof valor === "string" && /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(valor) ? valor : "";
}

export async function consultarResenha(eu: number | null, usuario: string, registro: string, antes: string | null) {
  const base = [eu, usuario, prefixoRegistro + registro];
  const comentarios = `ARRAY(
        SELECT json_build_object('id', c.id, 'texto', c.texto, 'criado', c.criado,
          'pessoa', json_build_object('usuario', autor.usuario, 'apelido', autor.apelido))
        FROM comentarios c JOIN perfis autor ON autor.conta = c.conta AND autor.usuario IS NOT NULL
        WHERE c.autor = p.conta AND c.registro = $4 AND ($5::uuid IS NULL OR (c.criado, c.id) < (
          SELECT anterior.criado, anterior.id FROM comentarios anterior
          WHERE anterior.id = $5 AND anterior.autor = p.conta AND anterior.registro = c.registro
        ))
        ORDER BY c.criado DESC, c.id DESC LIMIT ${porPagina + 1}
      )`;
  const {rows: [linha]} = await consultarComComentarios(incluir => banco().query<Omit<ResenhaSocial, "registro" | "anterior"> & {registro: string}>(`
    SELECT ${pessoa}, i.valor AS registro, ${curtidasDoRegistro}, ${incluir ? podeComentar : "false"} AS "podeComentar",
      ${!incluir} AS "comentariosIndisponiveis", ${incluir ? comentarios : "ARRAY[]::json[]"} AS comentarios
    FROM perfis p ${juntarPessoa} ${juntarRegistro}
    WHERE ${resenhaVisivel}`, incluir ? [...base, registro, antes] : base));
  if (!linha) return;
  const anterior = linha.comentarios.length > porPagina ? linha.comentarios[porPagina - 1].id : null;
  return {...linha, registro: JSON.parse(linha.registro) as Registro, anterior, comentarios: linha.comentarios.slice(0, porPagina).reverse()};
}

export async function gravarComentario(eu: number, usuario: string, registro: string, id: string, texto: string, agora: number) {
  const {rows: [salvo]} = await banco().query<Omit<ComentarioResenha, "pessoa">>(`
    INSERT INTO comentarios (id, conta, autor, registro, texto, criado)
    SELECT $4, $1, p.conta, $5, $6, $7 FROM perfis p ${juntarPessoa} ${juntarRegistro}
    WHERE ${resenhaVisivel} AND ${podeComentar} FOR SHARE OF i
    ON CONFLICT (id) DO UPDATE SET id = excluded.id
    WHERE comentarios.conta = excluded.conta AND comentarios.autor = excluded.autor
      AND comentarios.registro = excluded.registro AND comentarios.texto = excluded.texto
    RETURNING id, texto, criado::float8 AS criado`, [eu, usuario, prefixoRegistro + registro, id, registro, texto, agora]);
  return salvo;
}
