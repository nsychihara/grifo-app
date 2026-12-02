import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { banco } from "./banco";

export type Conta = {id:number; email:string};

export function resposta(valor: unknown, status = 200) {
  return NextResponse.json(valor, {status, headers: {"Cache-Control":"private, no-store"}});
}
export function erro(mensagem: string, status: number) { return resposta({erro: mensagem}, status); }
export function hash(token: string) { return createHash("sha256").update(token).digest("hex"); }
export function origemDe(req: NextRequest) { return process.env.GRIFO_ORIGIN || req.nextUrl.protocol + "//" + req.headers.get("host"); }

export async function sessao(req: NextRequest) {
  const token = req.cookies.get("grifo_sessao")?.value;
  if (!token) return;
  const {rows} = await banco().query<Conta>(
    "SELECT id,email FROM contas JOIN sessoes ON contas.id=sessoes.conta WHERE hash=$1 AND vence>$2",
    [hash(token), Date.now()]);
  return rows[0];
}

export async function permitir(chave: string, limite: number, janela: number) {
  const {rows} = await banco().query<{total:number}>(`
    INSERT INTO tentativas (chave,janela,total) VALUES ($1,$2,1)
    ON CONFLICT (chave) DO UPDATE SET
      janela=GREATEST(tentativas.janela,excluded.janela),
      total=CASE WHEN tentativas.janela < excluded.janela THEN 1 ELSE tentativas.total+1 END
    RETURNING total
  `, [chave, janela]);
  return rows[0].total <= limite;
}
