import { NextRequest } from "next/server";
import { chaveOrdemFavoritos, lerOrdemFavoritos, prefixoFavoritos, prefixoWatchlist } from "../../chaves";
import type { Obra, Registro, Secao } from "../../catalogo";
import { normalizarUsuario, problemaNoUsuario } from "../../social";
import { banco } from "../conta/banco";
import { erro, origemDe, permitir, resposta, sessao } from "../conta/sessao";
import { contarNovidades, curtidasDoRegistro, eventos, juntarPessoa, pessoa, prefixoRegistro, visivel } from "./consultas";

export const dynamic = "force-dynamic";
const semAcento = (coluna: string) => `translate(lower(${coluna}), 'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc')`;
const registrosComPessoa = `SELECT ${pessoa}, i.valor AS registro, ${curtidasDoRegistro}`;
const juntarRegistros = `JOIN itens i ON i.conta = p.conta AND starts_with(i.chave, '${prefixoRegistro}') AND i.valor IS NOT NULL`;

type Cabecalho = {conta:number; bio:string; pessoa:Record<string, unknown>; visivel:boolean; seguidores:number; seguindo:number};
async function cabecalho(eu: number | null, usuario: string) {
  const {rows} = await banco().query<Cabecalho>(`
    SELECT p.conta, p.bio, ${pessoa}, ${visivel} AS visivel,
      (SELECT count(*)::int FROM seguidores WHERE seguido = p.conta AND aceito IS NOT NULL) AS seguidores,
      (SELECT count(*)::int FROM seguidores WHERE seguidor = p.conta AND aceito IS NOT NULL) AS seguindo
    FROM perfis p ${juntarPessoa} WHERE p.usuario = $2`, [eu, usuario]);
  return rows[0];
}

function atividades(linhas: {pessoa:unknown; registro:string; curtidas:number; curti:boolean}[]) {
  return linhas.map(({registro, ...resto}) => ({...resto, registro: JSON.parse(registro) as Registro}));
}

async function perfil(eu: number | null, usuario: string, secao: Secao, ano: number) {
  const topo = await cabecalho(eu, usuario);
  if (!topo) return;
  const {conta, ...dados} = topo;
  if (!topo.visivel) return {...dados, registros: [], favoritos: [], progressos: [], watchlist: [], listas: [], meta: null};
  const db = banco();
  const [{rows: itens}, {rows: curtidas}] = await Promise.all([
    db.query<{chave:string; valor:string}>("SELECT chave,valor FROM itens WHERE conta=$1 AND valor IS NOT NULL", [conta]),
    db.query<{registro:string; total:number; curti:boolean}>(
      "SELECT registro, count(*)::int AS total, bool_or(conta = $2::int) AS curti FROM curtidas WHERE autor=$1 GROUP BY registro", [conta, eu]),
  ]);
  const curtidasPorRegistro = new Map(curtidas.map(linha => [linha.registro, linha]));
  const favorito = prefixoFavoritos(secao);
  const progresso = "grifo.acompanhamento.v1." + secao + ".progresso.";
  const lista = "grifo.listas.v1." + secao + ".";
  const listas = new Map<string, {id:string; nome:string; obras:Obra[]}>();
  const resultado = {...dados, registros: [] as (Registro & {curtidas:number; curti:boolean})[], favoritos: [] as Obra[],
    progressos: [] as unknown[], watchlist: [] as Obra[], meta: null as number | null};
  let ordem: string[] = [];
  for (const {chave, valor} of itens) {
    if (chave.startsWith(prefixoRegistro)) {
      const registro: Registro = JSON.parse(valor);
      const curtida = curtidasPorRegistro.get(registro.id);
      if (registro.secao === secao) resultado.registros.push({...registro, curtidas: curtida?.total ?? 0, curti: curtida?.curti ?? false});
    } else if (chave.startsWith(favorito)) resultado.favoritos.push(JSON.parse(valor));
    else if (chave.startsWith(progresso)) resultado.progressos.push(JSON.parse(valor));
    else if (secao === "filmes" && chave.startsWith(prefixoWatchlist)) resultado.watchlist.push(JSON.parse(valor));
    else if (chave === chaveOrdemFavoritos(secao)) ordem = lerOrdemFavoritos(valor) ?? [];
    else if (chave === "grifo.meta.v1." + secao + "." + ano) resultado.meta = Number(valor);
    else if (chave.startsWith(lista)) {
      const nome = chave.endsWith(".nome");
      const base = nome ? chave.slice(0, -4) : chave.slice(0, chave.indexOf(".obra.") + 1);
      const atual = listas.get(base) ?? {id: base, nome: "", obras: []};
      if (nome) atual.nome = valor; else atual.obras.push(JSON.parse(valor));
      listas.set(base, atual);
    }
  }
  const posicoes = new Map(ordem.map((id, i) => [id, i]));
  resultado.registros.sort((a, b) => b.data.localeCompare(a.data));
  resultado.favoritos.sort((a, b) => a.titulo.localeCompare(b.titulo, "pt-BR"))
    .sort((a, b) => (posicoes.get(a.id) ?? posicoes.size) - (posicoes.get(b.id) ?? posicoes.size));
  resultado.watchlist.sort((a, b) => a.titulo.localeCompare(b.titulo, "pt-BR"));
  return {...resultado, listas: [...listas.values()].filter(item => item.nome).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))};
}

export async function GET(req: NextRequest) {
  const parametros = req.nextUrl.searchParams;
  const ver = parametros.get("ver");
  const secao: Secao = parametros.get("secao") === "filmes" ? "filmes" : "livros";
  const conta = await sessao(req);
  const eu = conta?.id ?? null;
  const db = banco();

  if (ver === "disponivel") {
    const usuario = normalizarUsuario(parametros.get("usuario") ?? "");
    const problema = problemaNoUsuario(usuario);
    if (problema) return resposta({livre: false, aviso: problema});
    const {rows} = await db.query<{conta:number}>("SELECT conta FROM perfis WHERE usuario=$1", [usuario]);
    const livre = !rows[0] || rows[0].conta === eu;
    return resposta({livre, aviso: livre ? "@" + usuario + " está livre." : "@" + usuario + " já está em uso."});
  }
  if (ver === "resumo") {
    const topo = await cabecalho(eu, normalizarUsuario(parametros.get("usuario") ?? ""));
    if (!topo) return erro("Não encontramos esse perfil.", 404);
    const {conta: _conta, ...dados} = topo;
    return resposta(dados);
  }
  if (ver === "novidades") return resposta({novidades: eu === null ? 0 : await contarNovidades(eu)});
  if (ver === "perfil") {
    const ano = Number(parametros.get("ano"));
    const dados = await perfil(eu, normalizarUsuario(parametros.get("usuario") ?? ""), secao, Number.isSafeInteger(ano) ? ano : new Date().getFullYear());
    return dados ? resposta(dados) : erro("Não encontramos esse perfil.", 404);
  }
  if (ver === "seguidores" || ver === "seguindo") {
    const topo = await cabecalho(eu, normalizarUsuario(parametros.get("usuario") ?? ""));
    if (!topo) return erro("Não encontramos esse perfil.", 404);
    if (!topo.visivel) return erro("Este perfil é privado.", 403);
    const [lado, outro] = ver === "seguidores" ? ["seguidor", "seguido"] : ["seguido", "seguidor"];
    const {rows} = await db.query(`SELECT ${pessoa} FROM seguidores s JOIN perfis p ON p.conta = s.${lado} AND p.usuario IS NOT NULL
      ${juntarPessoa} WHERE s.${outro} = $2 AND s.aceito IS NOT NULL ORDER BY s.aceito DESC LIMIT 300`, [eu, topo.conta]);
    return resposta({pessoas: rows.map(linha => linha.pessoa)});
  }
  if (ver === "busca") {
    const termo = (parametros.get("termo") ?? "").trim().slice(0, 60);
    if (!termo) return resposta({pessoas: []});
    const usuario = normalizarUsuario(termo) || null;
    const nome = termo.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    const {rows} = await db.query(`SELECT ${pessoa} FROM perfis p ${juntarPessoa}
      WHERE p.usuario IS NOT NULL AND (starts_with(p.usuario, $2) OR strpos(${semAcento("p.apelido")}, $3) > 0)
      ORDER BY p.usuario = $2 DESC, starts_with(p.usuario, $2) DESC, p.usuario LIMIT 20`, [eu, usuario, nome]);
    return resposta({pessoas: rows.map(linha => linha.pessoa)});
  }
  if (ver === "feed") {
    const [seguindo, comunidade, novos] = await Promise.all([
      eu === null ? {rows: []} : db.query(`${registrosComPessoa} FROM seguidores s JOIN perfis p ON p.conta = s.seguido AND p.usuario IS NOT NULL
        ${juntarRegistros} ${juntarPessoa}
        WHERE s.seguidor = $1::int AND s.aceito IS NOT NULL AND i.valor::jsonb->>'secao' = $2
        ORDER BY i.valor::jsonb->>'data' DESC LIMIT 30`, [eu, secao]),
      db.query(`${registrosComPessoa} FROM perfis p ${juntarRegistros} ${juntarPessoa}
        WHERE p.usuario IS NOT NULL AND NOT p.privado AND p.conta IS DISTINCT FROM $1::int AND eu_sigo.aceito IS NULL
          AND i.valor::jsonb->>'secao' = $2
        ORDER BY i.valor::jsonb->>'data' DESC LIMIT 20`, [eu, secao]),
      db.query(`SELECT ${pessoa} FROM perfis p ${juntarPessoa}
        WHERE p.usuario IS NOT NULL AND p.conta IS DISTINCT FROM $1::int
        ORDER BY p.conta DESC LIMIT 8`, [eu]),
    ]);
    return resposta({seguindo: atividades(seguindo.rows), comunidade: atividades(comunidade.rows), novos: novos.rows.map(linha => linha.pessoa)});
  }
  if (ver === "obra") {
    if (eu === null) return resposta({atividades: []});
    const {rows} = await db.query(`${registrosComPessoa} FROM seguidores s JOIN perfis p ON p.conta = s.seguido AND p.usuario IS NOT NULL
      ${juntarRegistros} ${juntarPessoa}
      WHERE s.seguidor = $1::int AND s.aceito IS NOT NULL AND i.valor::jsonb->'obra'->>'id' = $2
      ORDER BY i.valor::jsonb->>'data' DESC LIMIT 20`, [eu, parametros.get("id") ?? ""]);
    return resposta({atividades: atividades(rows)});
  }
  if (ver === "notificacoes") {
    if (eu === null) return erro("Entre na sua conta para ver as notificações.", 401);
    const [{rows}, {rows: [visto]}] = await Promise.all([
      db.query(`${eventos}
        SELECT e.tipo, e.quando::float8 AS quando, ${pessoa}, i.valor::jsonb->'obra'->>'titulo' AS obra
        FROM eventos e JOIN perfis p ON p.conta = e.autor AND p.usuario IS NOT NULL ${juntarPessoa}
        LEFT JOIN itens i ON e.tipo = 'curtiu' AND i.conta = $1 AND i.chave = '${prefixoRegistro}' || e.registro
        WHERE e.tipo <> 'curtiu' OR i.valor IS NOT NULL
        ORDER BY e.quando DESC LIMIT 40`, [eu]),
      db.query<{vistas:number}>("SELECT vistas::float8 AS vistas FROM perfis WHERE conta=$1", [eu]),
    ]);
    return resposta({notificacoes: rows, vistas: visto?.vistas ?? 0});
  }
  return erro("Consulta inválida.", 400);
}

export async function POST(req: NextRequest) {
  if (req.headers.get("origin") !== origemDe(req)) return erro("Origem inválida.", 403);
  if (!req.headers.get("content-type")?.startsWith("application/json")) return erro("Formato inválido.", 415);
  let corpo;
  try {
    const texto = await req.text();
    if (texto.length > 4096) return erro("Dados muito grandes.", 413);
    corpo = JSON.parse(texto);
    if (!corpo || typeof corpo !== "object") throw new Error();
  } catch { return erro("Dados inválidos.", 400); }

  const conta = await sessao(req);
  if (!conta || conta.email !== corpo.conta) return erro("A sessão mudou. Recarregue a página para continuar.", 401);
  const db = banco();
  const agora = Date.now();
  const {rows: [eu]} = await db.query<{usuario:string | null}>("SELECT usuario FROM perfis WHERE conta=$1", [conta.id]);
  if (!eu?.usuario) return erro("Escolha seu @ antes de interagir com outras pessoas.", 403);
  if (corpo.acao === "vistas") {
    await db.query("UPDATE perfis SET vistas=$2 WHERE conta=$1", [conta.id, agora]);
    return resposta({ok: true});
  }
  if (!await permitir("social:" + conta.id, 300, Math.floor(agora / 600000)))
    return erro("Muitas ações seguidas. Aguarde alguns minutos.", 429);
  const usuario = typeof corpo.usuario === "string" ? normalizarUsuario(corpo.usuario) : "";
  const {rows: [alvo]} = await db.query<{conta:number; privado:boolean}>("SELECT conta,privado FROM perfis WHERE usuario=$1", [usuario]);
  if (!alvo) return erro("Não encontramos esse perfil.", 404);
  if (alvo.conta === conta.id) return erro("Essa ação não vale para o seu próprio perfil.", 400);

  if (corpo.acao === "curtir" || corpo.acao === "descurtir") {
    const registro = typeof corpo.registro === "string" && /^[\w-]{1,100}$/.test(corpo.registro) ? corpo.registro : "";
    const {rows} = await db.query(`SELECT 1 FROM itens i JOIN perfis p ON p.conta = i.conta
      LEFT JOIN seguidores eu_sigo ON eu_sigo.seguidor = $1::int AND eu_sigo.seguido = p.conta
      WHERE i.conta = $2 AND i.chave = $3 AND i.valor IS NOT NULL AND ${visivel}`, [conta.id, alvo.conta, prefixoRegistro + registro]);
    if (!rows.length) return erro("Esse registro não está mais disponível.", 404);
    if (corpo.acao === "curtir") await db.query("INSERT INTO curtidas (conta,autor,registro,criado) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING",
      [conta.id, alvo.conta, registro, agora]);
    else await db.query("DELETE FROM curtidas WHERE conta=$1 AND autor=$2 AND registro=$3", [conta.id, alvo.conta, registro]);
    const {rows: [total]} = await db.query<{curtidas:number}>("SELECT count(*)::int AS curtidas FROM curtidas WHERE autor=$1 AND registro=$2",
      [alvo.conta, registro]);
    return resposta({curtidas: total.curtidas, curti: corpo.acao === "curtir"});
  }
  if (corpo.acao === "seguir") await db.query(
    "INSERT INTO seguidores (seguidor,seguido,criado,aceito) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING",
    [conta.id, alvo.conta, agora, alvo.privado ? null : agora]);
  else if (corpo.acao === "deixar") await db.query("DELETE FROM seguidores WHERE seguidor=$1 AND seguido=$2", [conta.id, alvo.conta]);
  else if (corpo.acao === "aceitar") await db.query(
    "UPDATE seguidores SET aceito=$3 WHERE seguidor=$1 AND seguido=$2 AND aceito IS NULL", [alvo.conta, conta.id, agora]);
  else if (corpo.acao === "recusar") await db.query(
    "DELETE FROM seguidores WHERE seguidor=$1 AND seguido=$2 AND aceito IS NULL", [alvo.conta, conta.id]);
  else if (corpo.acao === "remover") await db.query("DELETE FROM seguidores WHERE seguidor=$1 AND seguido=$2", [alvo.conta, conta.id]);
  else return erro("Ação inválida.", 400);
  const {bio, pessoa: atualizada, seguidores, seguindo} = (await cabecalho(conta.id, usuario))!;
  return resposta({bio, pessoa: atualizada, seguidores, seguindo});
}
