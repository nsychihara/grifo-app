import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { del, put } from "@vercel/blob";
import { after, NextRequest } from "next/server";
import type { PoolClient } from "pg";
import { chaveDoGrifo, chaveOrdemFavoritos, lerOrdemFavoritos, podeGravarFavoritos, prefixoAssistidos, prefixoFavoritos, prefixoOrdemFavoritos, prefixoQueroLer, prefixoWatchlist } from "../../chaves";
import type { Secao } from "../../catalogo";
import { normalizarUsuario, problemaNoUsuario } from "../../social";
import { contarNovidades, prefixoRegistro } from "../social/consultas";
import { banco, transacao } from "./banco";
import { enviarRedefinicao } from "./email";
import { type Conta, erro, hash, origemDe, permitir, resposta, sessao } from "./sessao";

export const dynamic = "force-dynamic";
const derivar = promisify(scrypt);
const prazo = 30 * 86400;
const intervaloDoUsuario = 30 * 86400000;
const validadeDaRedefinicao = 3600000;
const secoesFavoritos = ["livros", "filmes"] as const;
type Item = [string, string | null];

async function estado(conta?: Conta) {
  if (!conta) return {conta:null};
  const db = banco();
  const [itens, perfis] = await Promise.all([
    db.query<{chave:string; valor:string}>("SELECT chave,valor FROM itens WHERE conta=$1 AND valor IS NOT NULL", [conta.id]),
    db.query("SELECT apelido,bio,foto,usuario,privado FROM perfis LEFT JOIN fotos_perfil USING(conta) WHERE conta=$1", [conta.id]),
  ]);
  const perfil = perfis.rows[0];
  const novidades = perfil?.usuario ? await contarNovidades(conta.id) : 0;
  return {conta:conta.email, perfil, novidades, dados:Object.fromEntries(itens.rows.map(l => [l.chave,l.valor]))};
}
export async function GET(req: NextRequest) { return resposta(await estado(await sessao(req))); }

function usuarioDuplicado(falha: unknown) {
  return falha instanceof Error && "code" in falha && falha.code === "23505" && "constraint" in falha && falha.constraint === "perfis_usuario_key";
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
    if (obra.autores != null && (!Array.isArray(obra.autores) || obra.autores.some((autor: unknown) => typeof autor !== "string"))) return false;
    if (["capa","sinopse"].some(campo => obra[campo] != null && typeof obra[campo] !== "string")) return false;
    if (obra.lancamento != null && (typeof obra.lancamento !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(obra.lancamento))) return false;
    if (registro) return chave === "grifo.diario.v1." + item.id && ["livros","filmes"].includes(item.secao) &&
      ((item.secao === "filmes" && item.nota === null) || (Number.isInteger(item.nota) && item.nota >= 1 && item.nota <= 5)) && typeof item.resenha === "string" &&
      typeof item.data === "string" && Number.isFinite(Date.parse(item.data));
    if (progresso) return typeof item.concluido === "boolean" && Number.isSafeInteger(item.atual) && item.atual >= 0 &&
      (item.total == null || Number.isSafeInteger(item.total) && item.total >= item.atual) &&
      (item.anosConcluidos == null || Array.isArray(item.anosConcluidos) && item.anosConcluidos.every(Number.isSafeInteger));
    if (chave.startsWith(prefixoWatchlist) && item.adicionadoEm !== undefined)
      return Number.isSafeInteger(item.adicionadoEm) && item.adicionadoEm > 0;
    if (chave.startsWith(prefixoQueroLer))
      return chave === prefixoQueroLer + obra.id && Number.isSafeInteger(item.adicionadoEm) && item.adicionadoEm > 0;
    if (chave.startsWith(prefixoAssistidos)) return chave === prefixoAssistidos + obra.id &&
      (item.assistidoEm === undefined || Number.isSafeInteger(item.assistidoEm) && item.assistidoEm > 0);
    return true;
  } catch { return false; }
}

async function salvarItens(cliente: Pick<PoolClient, "query">, conta: Conta, itens: Item[], importar: boolean, apagados: string[]) {
  const conflito = importar ? "DO NOTHING" : "DO UPDATE SET valor=excluded.valor";
  await cliente.query(`
    INSERT INTO itens (conta,chave,valor)
    SELECT $1,chave,valor FROM unnest($2::text[], $3::text[]) AS dados(chave,valor)
    ORDER BY chave COLLATE "C"
    ON CONFLICT (conta,chave) ${conflito}
  `, [conta.id, itens.map(([chave]) => chave), itens.map(([,valor]) => valor)]);
  if (apagados.length) {
    const {rows: [tabelas]} = await cliente.query<{comentarios:boolean}>(`
      WITH curtidas_apagadas AS (DELETE FROM curtidas WHERE autor=$1 AND registro=ANY($2))
      SELECT to_regclass('comentarios') IS NOT NULL AS comentarios
    `, [conta.id, apagados]);
    if (tabelas.comentarios) await cliente.query("DELETE FROM comentarios WHERE autor=$1 AND registro=ANY($2)", [conta.id, apagados]);
  }
}

function salvarComFavoritos(conta: Conta, itens: Item[], secoes: Secao[], importar: boolean, apagados: string[]) {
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

    if (permitidos.length) await salvarItens(cliente, conta, permitidos, importar, apagados);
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
  const origem = origemDe(req);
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
    const usuario = normalizarUsuario(typeof corpo.usuario === "string" ? corpo.usuario : "");
    const problema = acao === "criar" && problemaNoUsuario(usuario);
    if (problema) return erro(problema,400);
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
        if (id !== undefined) await cliente.query("INSERT INTO perfis (conta,apelido,bio,usuario) VALUES ($1,'','',$2)", [id, usuario]);
      }
      if (id === undefined) return;
      const agora = Date.now();
      await cliente.query("DELETE FROM sessoes WHERE vence<=$1 OR hash=$2",
        [agora, hash(req.cookies.get("grifo_sessao")?.value || "")]);
      await cliente.query("INSERT INTO sessoes (hash,conta,vence) VALUES ($1,$2,$3)",
        [hash(token), id, agora + prazo * 1000]);
      return id;
    }).catch(falha => {
      if (usuarioDuplicado(falha)) return null;
      throw falha;
    });
    if (id === null) return erro("@" + usuario + " já está em uso. Escolha outro.",409);
    if (id === undefined) return erro("Não foi possível criar uma conta com este e-mail.",409);
    const res = resposta(await estado({id,email}));
    res.cookies.set("grifo_sessao",token,{httpOnly:true,sameSite:"lax",secure:origem.startsWith("https:"),path:"/",maxAge:prazo});
    return res;
  }
  if (acao === "esquecer") {
    const email = typeof corpo.email === "string" ? corpo.email.trim().toLowerCase() : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return erro("Confira o e-mail.",400);
    const db = banco();
    const janela = Math.floor(Date.now() / 600000);
    await db.query("DELETE FROM tentativas WHERE janela < $1", [janela]);
    if (!await permitir("global",300,janela) || !await permitir("redefinir:" + email,3,janela))
      return erro("Muitas tentativas. Aguarde alguns minutos.",429);
    const base = process.env.GRIFO_ORIGIN || (process.env.NODE_ENV === "production" ? "" : origem);
    after(async () => {
      if (!base) return console.error("Configure GRIFO_ORIGIN para enviar links de redefinição de senha.");
      try {
        const {rows:[existente]} = await db.query<{id:number}>("SELECT id FROM contas WHERE email=$1", [email]);
        if (!existente) return;
        const token = randomBytes(32).toString("hex");
        const agora = Date.now();
        await db.query("DELETE FROM redefinicoes WHERE vence<=$1 OR conta=$2", [agora, existente.id]);
        await db.query("INSERT INTO redefinicoes (hash,conta,vence) VALUES ($1,$2,$3)", [hash(token), existente.id, agora + validadeDaRedefinicao]);
        await enviarRedefinicao(email, base + "/?redefinir=" + token);
      } catch (falha) {
        console.error("Falha ao preparar a redefinição de senha:", falha instanceof Error ? falha.message : "erro desconhecido");
      }
    });
    return resposta({ok:true});
  }
  if (acao === "redefinir") {
    const {token, senha} = corpo;
    if (typeof token !== "string" || !/^[0-9a-f]{64}$/.test(token)) return erro("Este link não é válido. Peça um novo.",400);
    if (typeof senha !== "string" || senha.length < 10 || senha.length > 256) return erro("Use pelo menos 10 caracteres na senha.",400);
    const {rowCount} = await banco().query("SELECT 1 FROM redefinicoes WHERE hash=$1 AND vence>$2", [hash(token), Date.now()]);
    if (!rowCount) return erro("Este link expirou ou já foi usado. Peça um novo.",400);
    const sal = randomBytes(16).toString("hex");
    const derivada = await derivar(senha,sal,64) as Buffer;
    const novaSessao = randomBytes(32).toString("hex");
    const conta = await transacao(async cliente => {
      const agora = Date.now();
      const {rows:[pedido]} = await cliente.query<Conta>(`
        DELETE FROM redefinicoes r USING contas c WHERE r.hash=$1 AND r.vence>$2 AND c.id=r.conta
        RETURNING c.id,c.email`, [hash(token), agora]);
      if (!pedido) return;
      await cliente.query("UPDATE contas SET sal=$2,senha=$3 WHERE id=$1", [pedido.id, sal, derivada]);
      await cliente.query("DELETE FROM redefinicoes WHERE conta=$1", [pedido.id]);
      await cliente.query("DELETE FROM sessoes WHERE conta=$1 OR vence<=$2", [pedido.id, agora]);
      await cliente.query("INSERT INTO sessoes (hash,conta,vence) VALUES ($1,$2,$3)", [hash(novaSessao), pedido.id, agora + prazo * 1000]);
      return pedido;
    });
    if (!conta) return erro("Este link expirou ou já foi usado. Peça um novo.",400);
    const res = resposta(await estado(conta));
    res.cookies.set("grifo_sessao",novaSessao,{httpOnly:true,sameSite:"lax",secure:origem.startsWith("https:"),path:"/",maxAge:prazo});
    return res;
  }
  const conta = await sessao(req);
  if (!conta || conta.email !== corpo.conta) return erro("A sessão mudou. Recarregue a página para continuar.",401);
  if (acao === "perfil") {
    const { apelido, bio, foto, privado } = corpo;
    if (typeof apelido !== "string" || typeof bio !== "string" || apelido.trim().length > 40 || bio.trim().length > 200)
      return erro("Use até 40 caracteres no apelido e até 200 na bio.",400);
    const usuario = normalizarUsuario(typeof corpo.usuario === "string" ? corpo.usuario : "");
    const problema = problemaNoUsuario(usuario);
    if (problema) return erro(problema,400);
    if (privado !== undefined && typeof privado !== "boolean") return erro("Dados inválidos.",400);
    const {rows:[atual]} = await banco().query<{usuario:string | null; usuario_alterado:string | null}>(
      "SELECT usuario,usuario_alterado FROM perfis WHERE conta=$1", [conta.id]);
    const trocar = !!atual?.usuario && atual.usuario !== usuario;
    const liberado = Number(atual?.usuario_alterado ?? 0) + intervaloDoUsuario;
    if (trocar && liberado > Date.now())
      return erro("Você poderá trocar seu @ de novo em " + new Date(liberado).toLocaleDateString("pt-BR", {timeZone:"America/Sao_Paulo"}) + ".",400);
    if (foto !== undefined && (typeof foto !== "string" || foto.length > 400000 || !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(foto)))
      return erro("Foto de perfil inválida.",400);
    let enviada: string | undefined;
    if (foto !== undefined) {
      try {
        enviada = (await put(`fotos-perfil/${conta.id}.jpg`, Buffer.from(foto.slice(foto.indexOf(",") + 1), "base64"),
          {access:"public", contentType:"image/jpeg", addRandomSuffix:true})).url;
      } catch (falha) {
        console.error("Falha ao enviar a foto de perfil:", falha instanceof Error ? falha.message : "erro desconhecido");
        return erro("Não foi possível salvar a foto. Tente novamente.",503);
      }
    }
    const anterior = await transacao(async cliente => {
      const {rows:[salvo]} = await cliente.query<{privado:boolean}>(`
        INSERT INTO perfis (conta,apelido,bio,usuario,privado) VALUES ($1,$2,$3,$4,COALESCE($5,false))
        ON CONFLICT (conta) DO UPDATE SET apelido=excluded.apelido,bio=excluded.bio,usuario=excluded.usuario,
          privado=COALESCE($5,perfis.privado),usuario_alterado=CASE WHEN $6 THEN $7 ELSE perfis.usuario_alterado END
        RETURNING privado`, [conta.id, apelido.trim(), bio.trim(), usuario, privado ?? null, trocar, Date.now()]);
      if (!salvo.privado) await cliente.query("UPDATE seguidores SET aceito=$2 WHERE seguido=$1 AND aceito IS NULL", [conta.id, Date.now()]);
      if (!enviada) return;
      const {rows} = await cliente.query<{foto:string}>("SELECT foto FROM fotos_perfil WHERE conta=$1 FOR UPDATE", [conta.id]);
      await cliente.query("INSERT INTO fotos_perfil (conta,foto) VALUES ($1,$2) ON CONFLICT (conta) DO UPDATE SET foto=excluded.foto",
        [conta.id, enviada]);
      return rows[0]?.foto;
    }).catch(async falha => {
      if (enviada) await del(enviada).catch(() => {});
      if (usuarioDuplicado(falha)) return null;
      throw falha;
    });
    if (anterior === null) return erro("@" + usuario + " já está em uso. Escolha outro.",409);
    if (anterior?.startsWith("https://")) await del(anterior).catch(() => {});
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
  const apagados = itens.flatMap(([chave, valor]) => valor === null && chave.startsWith(prefixoRegistro) ? [chave.slice(prefixoRegistro.length)] : []);
  const secoes = secoesFavoritos.filter(secao => itens.some(([chave]) => chave.startsWith(prefixoFavoritos(secao))));
  if (secoes.length) {
    const resultado = await salvarComFavoritos(conta, itens, secoes, importar, apagados);
    if (!resultado) return erro("Seus favoritos mudaram. Confira a lista e tente novamente.",409);
    if (importar) return resposta({ ...await estado(conta), favoritosNaoImportados: resultado.favoritosNaoImportados });
    return resposta({ ok:true, favoritos: resultado.favoritos });
  }
  if (apagados.length) await transacao(cliente => salvarItens(cliente, conta, itens, importar, apagados));
  else if (itens.length) await salvarItens(banco(), conta, itens, importar, apagados);
  return importar ? resposta(await estado(conta)) : resposta({ok:true});
}
