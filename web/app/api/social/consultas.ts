import { banco } from "../conta/banco";

// Em todas as consultas sociais, $1 é a conta de quem está vendo (ou NULL para visitantes) e "p" é o perfil exibido.
export const pessoa = `json_build_object('usuario', p.usuario, 'apelido', p.apelido, 'foto', f.foto, 'privado', p.privado,
  'sigo', CASE WHEN eu_sigo.aceito IS NOT NULL THEN 'sim' WHEN eu_sigo.seguidor IS NOT NULL THEN 'pedido' ELSE 'nao' END,
  'meSegue', ele_segue.seguidor IS NOT NULL, 'eu', COALESCE(p.conta = $1::int, false)) AS pessoa`;
export const juntarPessoa = `LEFT JOIN fotos_perfil f ON f.conta = p.conta
  LEFT JOIN seguidores eu_sigo ON eu_sigo.seguidor = $1::int AND eu_sigo.seguido = p.conta
  LEFT JOIN seguidores ele_segue ON ele_segue.seguidor = p.conta AND ele_segue.seguido = $1::int AND ele_segue.aceito IS NOT NULL`;
export const visivel = "COALESCE(NOT p.privado OR p.conta = $1::int OR eu_sigo.aceito IS NOT NULL, false)";
export const prefixoRegistro = "grifo.diario.v1.";
export const curtidasDoRegistro = `
  (SELECT count(*)::int FROM curtidas c WHERE c.autor = i.conta AND c.registro = substr(i.chave, ${prefixoRegistro.length + 1})) AS curtidas,
  EXISTS (SELECT 1 FROM curtidas c WHERE c.autor = i.conta AND c.registro = substr(i.chave, ${prefixoRegistro.length + 1}) AND c.conta = $1::int) AS curti`;
export const eventos = `WITH eventos AS (
  SELECT 'seguiu' AS tipo, criado AS quando, seguidor AS autor, NULL AS registro FROM seguidores WHERE seguido = $1 AND aceito IS NOT NULL
  UNION ALL SELECT 'pedido', criado, seguidor, NULL FROM seguidores WHERE seguido = $1 AND aceito IS NULL
  UNION ALL SELECT 'aceitou', aceito, seguido, NULL FROM seguidores WHERE seguidor = $1 AND aceito > criado
  UNION ALL SELECT 'curtiu', criado, conta, registro FROM curtidas WHERE autor = $1 AND conta <> $1
)`;

export async function contarNovidades(conta: number) {
  const {rows} = await banco().query<{total:number}>(`${eventos}
    SELECT count(*)::int AS total FROM eventos e JOIN perfis p ON p.conta = e.autor AND p.usuario IS NOT NULL
    WHERE e.quando > (SELECT vistas FROM perfis WHERE conta = $1)`, [conta]);
  return rows[0].total;
}
