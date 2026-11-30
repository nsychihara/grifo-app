import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { NextRequest, NextResponse } from "next/server";
import type { PoolClient } from "pg";
import { chaveDoGrifo, chaveOrdemFavoritos, lerOrdemFavoritos, podeGravarFavoritos, prefixoFavoritos, prefixoOrdemFavoritos } from "../../chaves";
import type { Secao } from "../../catalogo";
import { banco, transacao } from "./banco";

export const dynamic = "force-dynamic";
const derivar = promisify(scrypt);
const prazo = 30 * 86400;
const secoesFavoritos = ["livros", "filmes"] as const;
type Conta = {id:number; email:string};
type Item = [string, string | null];

function resposta(valor: unknown, status = 200) {
  return NextResponse.json(valor, {status, headers: {"Cache-Control":"private, no-store"}});
}
function erro(mensagem: string, status: number) { return resposta({erro: mensagem}, status); }
function hash(token: string) { return createHash("sha256").update(token).digest("hex"); }
async function sessao(req: NextRequest) {
  const token = req.cookies.get("grifo_sessao")?.value;
  if (!token) return;
  const {rows} = await banco().query<Conta>(
    "SELECT id,email FROM contas JOIN sessoes ON contas.id=sessoes.conta WHERE hash=$1 AND vence>$2",
    [hash(token), Date.now()]);
  return rows[0];
}
async function estado(conta?: Conta) {
  if (!conta) return {conta:null};
  const db = banco();
  const [itens, perfis] = await Promise.all([
    db.query<{chave:string; valor:string}>("SELECT chave,valor FROM itens WHERE conta=$1 AND valor IS NOT NULL", [conta.id]),
    db.query("SELECT apelido,bio,foto FROM perfis LEFT JOIN fotos_perfil USING(conta) WHERE conta=$1", [conta.id]),
  ]);
  return {conta:conta.email, perfil:perfis.rows[0], dados:Object.fromEntries(itens.rows.map(l => [l.chave,l.valor]))};
}
export async function GET(req: NextRequest) { return resposta(await estado(await sessao(req))); }

async function permitir(chave: string, limite: number, janela: number) {
  const {rows} = await banco().query<{total:number}>(`
    INSERT INTO tentativas (chave,janela,total) VALUES ($1,$2,1)
    ON CONFLICT (chave) DO UPDATE SET
      janela=GREATEST(tentativas.janela,excluded.janela),
      total=CASE WHEN tentativas.janela < excluded.janela THEN 1 ELSE tentativas.total+1 END
    RETURNING total
  `, [chave, janela]);
  return rows[0].total <= limite;
}

function valorValido(chave: string, valor: string) {
  if (chave.startsWith("grifo.listas.") && chave.endsWith(".nome")) return !!valor.trim() && valor.length <= 100;
  if (chave.startsWith(prefixoOrdemFavoritos)) return lerOrdemFavoritos(valor) !== null;
  try {
    const item = JSON.parse(valor);
    if (chave.startsWith("grifo.meta.")) return Number.isSafeInteger(item) && item > 0;
    const registro = chave.startsWith("grifo.diario.");
    const progresso = chave.startsWith("grifo.acompanhamento.") && chave.includes(".progresso.");
    const obra = registro || progresso ? item.obra : item;
    if (!obra || typeof obra.id !== "string" || typeof obra.titulo !== "string" || typeof obra.detalhe !== "string") return false;
    if (["capa","sinopse"].some(campo => obra[campo] != null && typeof obra[campo] !== "string")) return false;
    if (registro) return chave === "grifo.diario.v1." + item.id && ["livros","filmes"].includes(item.secao) &&
      Number.isInteger(item.nota) && item.nota >= 1 && item.nota <= 5 && typeof item.resenha === "string" &&
      typeof item.data === "string" && Number.isFinite(Date.parse(item.data));
    if (progresso) return typeof item.concluido === "boolean" && Number.isSafeInteger(item.atual) && item.atual >= 0 &&
      (item.total == null || Number.isSafeInteger(item.total) && item.total >= item.atual) &&
      (item.anosConcluidos == null || Array.isArray(item.anosConcluidos) && item.anosConcluidos.every(Number.isSafeInteger));
    return true;
  } catch { return false; }
}

function salvarItens(cliente: Pick<PoolClient, "query">, conta: Conta, itens: Item[], importar: boolean) {
  const conflito = importar ? "DO NOTHING" : "DO UPDATE SET valor=excluded.valor";
  return cliente.query(`
    INSERT INTO itens (conta,chave,valor)
    SELECT $1,chave,valor FROM unnest($2::text[], $3::text[]) AS dados(chave,valor)
    ORDER BY chave COLLATE "C"
    ON CONFLICT (conta,chave) ${conflito}
  `, [conta.id, itens.map(([chave]) => chave), itens.map(([,valor]) => valor)]);
}

function salvarComFavoritos(conta: Conta, itens: Item[], secoes: Secao[], importar: boolean) {
  const prefixos = secoes.map(prefixoFavoritos);
  return transacao(async cliente => {
    await cliente.query("SELECT id FROM contas WHERE id=$1 FOR NO KEY UPDATE", [conta.id]);
    const {rows} = await cliente.query<{chave:string; valor:string | null}>(`
      SELECT chave,valor FROM itens WHERE conta=$1
      AND EXISTS (SELECT 1 FROM unnest($2::text[]) AS p(prefixo) WHERE starts_with(chave,prefixo))
    `, [conta.id, prefixos]);
    const favoritos = new Map(rows.map(({chave, valor}) => [chave, valor]));
    let permitidos = itens;

    for (const secao of secoes) {
      const prefixo = prefixoFavoritos(secao);
      const ativos = new Set(rows.filter(({chave, valor}) => chave.startsWith(prefixo) && valor !== null).map(({chave}) => chave));
      const mudancas = itens.filter(([chave]) => chave.startsWith(prefixo) && (!importar || !favoritos.has(chave)));
      if (podeGravarFavoritos(ativos, mudancas)) continue;
      if (!importar) return null;
      permitidos = permitidos.filter(([chave]) => !chave.startsWith(prefixo) && chave !== chaveOrdemFavoritos(secao));
    }

    if (permitidos.length) await salvarItens(cliente, conta, permitidos, importar);
    for (const [chave, valor] of permitidos) {
      if (prefixos.some(prefixo => chave.startsWith(prefixo)) && (!importar || !favoritos.has(chave))) favoritos.set(chave, valor);
    }
    return {
      favoritos: Object.fromEntries([...favoritos].filter(([, valor]) => valor !== null)),
      favoritosNaoImportados: permitidos.length < itens.length,
    };
  });
}

export async function POST(req: NextRequest) {
  const origem = process.env.GRIFO_ORIGIN || req.nextUrl.protocol + "//" + req.headers.get("host");
  if (req.headers.get("origin") !== origem)
    return erro("Origem inválida.", 403);
  if (!req.headers.get("content-type")?.startsWith("application/json")) return erro("Formato inválido.", 415);
  const limite = 16 * 1024 * 1024;
  if (Number(req.headers.get("content-length")) > limite) return erro("Dados muito grandes.", 413);
  let corpo;
  try {
    const leitor = req.body!.getReader();
    const partes: Uint8Array[] = [];
    let tamanho = 0;
    while (true) {
      const {done,value} = await leitor.read();
      if (done) break;
      tamanho += value.length;
      if (tamanho > limite) { await leitor.cancel(); return erro("Dados muito grandes.",413); }
      partes.push(value);
    }
    corpo = JSON.parse(Buffer.concat(partes).toString());
    if (!corpo || typeof corpo !== "object") throw new Error();
  } catch { return erro("Dados inválidos.",400); }

  const {acao} = corpo;
  if (acao === "entrar" || acao === "criar") {
    const email = typeof corpo.email === "string" ? corpo.email.trim().toLowerCase() : "";
    const senha = corpo.senha;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || typeof senha !== "string" || !senha.length || senha.length > 256)
      return erro("Confira o e-mail e a senha.",400);
    if (acao === "criar" && senha.length < 10) return erro("Use pelo menos 10 caracteres na senha.",400);
    const db = banco();
    const janela = Math.floor(Date.now() / 600000);
    await db.query("DELETE FROM tentativas WHERE janela < $1", [janela]);
    if (!await permitir("global",300,janela) || !await permitir(email,20,janela))
      return erro("Muitas tentativas. Aguarde alguns minutos.",429);
    const {rows:[existente]} = await db.query<{id:number; sal:string; senha:Buffer}>(
      "SELECT id,sal,senha FROM contas WHERE email=$1", [email]);
    const sal = existente?.sal ?? randomBytes(16).toString("hex");
    const derivada = await derivar(senha,sal,64) as Buffer;
    if (acao === "entrar" && (!existente || !timingSafeEqual(derivada,existente.senha)))
      return erro("E-mail ou senha incorretos.",401);
    const token = randomBytes(32).toString("hex");
    const id = await transacao(async cliente => {
      let id = existente?.id;
      if (acao === "criar") {
        const {rows} = await cliente.query<{id:number}>(
          "INSERT INTO contas (email,sal,senha) VALUES ($1,$2,$3) ON CONFLICT (email) DO NOTHING RETURNING id",
          [email, sal, derivada]);
        id = rows[0]?.id;
      }
      if (id === undefined) return;
      const agora = Date.now();
      await cliente.query("DELETE FROM sessoes WHERE vence<=$1 OR hash=$2",
        [agora, hash(req.cookies.get("grifo_sessao")?.value || "")]);
      await cliente.query("INSERT INTO sessoes (hash,conta,vence) VALUES ($1,$2,$3)",
        [hash(token), id, agora + prazo * 1000]);
      return id;
    });
    if (id === undefined) return erro("Não foi possível criar uma conta com este e-mail.",409);
    const res = resposta(await estado({id,email}));
    res.cookies.set("grifo_sessao",token,{httpOnly:true,sameSite:"lax",secure:origem.startsWith("https:"),path:"/",maxAge:prazo});
    return res;
  }
  const conta = await sessao(req);
  if (!conta || conta.email !== corpo.conta) return erro("A sessão mudou. Recarregue a página para continuar.",401);
  if (acao === "perfil") {
    const { apelido, bio, foto } = corpo;
    if (typeof apelido !== "string" || typeof bio !== "string" || apelido.trim().length > 40 || bio.trim().length > 200)
      return erro("Use até 40 caracteres no apelido e até 200 na bio.",400);
    if (foto !== undefined && (typeof foto !== "string" || foto.length > 400000 || !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(foto)))
      return erro("Foto de perfil inválida.",400);
    await transacao(async cliente => {
      await cliente.query("INSERT INTO perfis (conta,apelido,bio) VALUES ($1,$2,$3) ON CONFLICT (conta) DO UPDATE SET apelido=excluded.apelido,bio=excluded.bio",
        [conta.id, apelido.trim(), bio.trim()]);
      if (foto !== undefined) {
        await cliente.query("INSERT INTO fotos_perfil (conta,foto) VALUES ($1,$2) ON CONFLICT (conta) DO UPDATE SET foto=excluded.foto",
          [conta.id, foto]);
      }
    });
    return resposta(await estado(conta));
  }
  if (acao === "sair") {
    await banco().query("DELETE FROM sessoes WHERE hash=$1", [hash(req.cookies.get("grifo_sessao")!.value)]);
    const res = resposta({conta:null});
    res.cookies.delete("grifo_sessao");
    return res;
  }
  if (acao !== "gravar" && acao !== "importar") return erro("Ação inválida.",400);
  if (!corpo.dados || Array.isArray(corpo.dados) || typeof corpo.dados !== "object") return erro("Dados inválidos.",400);
  const itens: Item[] = [];
  for (const [chave,valor] of Object.entries(corpo.dados)) {
    if (!chaveDoGrifo(chave) || chave.length > 2048 || (typeof valor !== "string" && !(acao === "gravar" && valor === null))) return erro("Item inválido.",400);
    if (typeof valor === "string" && !valorValido(chave,valor)) return erro("Item ilegível. Nenhuma alteração foi aplicada.",400);
    itens.push([chave,typeof valor === "string" ? valor : null]);
  }
  const importar = acao === "importar";
  const secoes = secoesFavoritos.filter(secao => itens.some(([chave]) => chave.startsWith(prefixoFavoritos(secao))));
  if (secoes.length) {
    const resultado = await salvarComFavoritos(conta, itens, secoes, importar);
    if (!resultado) return erro("Seus favoritos mudaram. Confira a lista e tente novamente.",409);
    if (importar) return resposta({ ...await estado(conta), favoritosNaoImportados: resultado.favoritosNaoImportados });
    return resposta({ ok:true, favoritos: resultado.favoritos });
  }
  if (itens.length) await salvarItens(banco(), conta, itens, importar);
  return importar ? resposta(await estado(conta)) : resposta({ok:true});
}
