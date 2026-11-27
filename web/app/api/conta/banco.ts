import { Pool, type PoolClient } from "pg";

let conexao: Pool;

export function banco() {
  if (conexao) return conexao;
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("Configure DATABASE_URL para acessar o banco do Grifo.");
  conexao = new Pool({connectionString, enableChannelBinding:true});
  conexao.on("error", erro => console.error("Erro na conexão com o banco do Grifo:", erro.message));
  return conexao;
}

export async function transacao<T>(executar: (cliente: PoolClient) => Promise<T>) {
  const cliente = await banco().connect();
  let descartar = false;
  try {
    await cliente.query("BEGIN");
    const resultado = await executar(cliente);
    await cliente.query("COMMIT");
    return resultado;
  } catch (erro) {
    try { await cliente.query("ROLLBACK"); } catch { descartar = true; }
    throw erro;
  } finally {
    cliente.release(descartar);
  }
}
