import type { Obra, Registro } from "./catalogo";

export type Pessoa = { usuario: string; apelido: string; foto?: string | null; privado: boolean; sigo: "sim" | "pedido" | "nao"; meSegue: boolean; eu: boolean };
export type Atividade = { pessoa: Pessoa; registro: Registro; curtidas: number; curti: boolean };
export type Notificacao = { tipo: "seguiu" | "pedido" | "aceitou" | "curtiu" | "comentou"; quando: number; pessoa: Pessoa; registro: string | null; comentario: string | null };
export type DestinoResenha = { usuario: string; registro: string };
export type ComentarioResenha = { id: string; pessoa: Pick<Pessoa, "usuario" | "apelido">; texto: string; criado: number };
export type PaginaComentarios = { comentarios: ComentarioResenha[]; anterior: string | null; podeComentar: boolean; comentariosIndisponiveis?: boolean };
export type ResenhaSocial = Atividade & PaginaComentarios;
export const limiteComentario = 1000;
export type PerfilPublico = {
  pessoa: Pessoa; bio: string; seguidores: number; seguindo: number; visivel: boolean;
  registros: (Registro & { curtidas: number; curti: boolean })[];
  favoritos: Obra[]; progressos: { obra: Obra; atual: number; total: number | null; concluido: boolean; anosConcluidos?: number[]; conclusaoSemData?: boolean }[];
  queroLer: Obra[]; watchlist: Obra[]; assistidos: Obra[]; listas: { id: string; nome: string; obras: Obra[] }[]; meta: number | null;
};

const reservados = new Set(["grifo", "admin", "administrador", "about", "sobre", "api", "suporte", "ajuda", "contato", "perfil", "perfis",
  "conta", "contas", "entrar", "sair", "login", "cadastro", "usuario", "usuarios", "comunidade", "diario", "estantes", "sessoes",
  "livros", "filmes", "notificacoes", "configuracoes", "seguidores", "seguindo", "oficial", "equipe", "moderacao", "sistema",
  "root", "null", "undefined", "www", "app", "static"]);

export function normalizarUsuario(valor: string) {
  return valor.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().replace(/^@+/, "").toLowerCase();
}

export function problemaNoUsuario(usuario: string) {
  if (!usuario) return "Escolha um nome de usuário.";
  if (usuario.length < 3) return "Use pelo menos 3 caracteres.";
  if (usuario.length > 20) return "Use até 20 caracteres.";
  if (!/^[a-z0-9._]+$/.test(usuario)) return "Use só letras sem acento, números, ponto e _.";
  if (/^\.|\.$|\.\./.test(usuario)) return "O ponto não pode ficar no começo, no fim nem repetido.";
  if (!/[a-z]/.test(usuario)) return "Inclua pelo menos uma letra.";
  if (reservados.has(usuario)) return "Esse @ é reservado.";
  return null;
}

export function usuarioDoEndereco(caminho: string) {
  const trecho = /^\/(?:@|%40)([^/]+)\/?$/i.exec(caminho)?.[1];
  const usuario = trecho ? normalizarUsuario(trecho) : "";
  return usuario && !problemaNoUsuario(usuario) ? usuario : null;
}

export function nomeDe(pessoa: Pick<Pessoa, "apelido" | "usuario">) {
  return pessoa.apelido || "@" + pessoa.usuario;
}

const relativo = new Intl.RelativeTimeFormat("pt-BR", { numeric: "auto" });
export function haQuanto(quando: string | number) {
  const segundos = (new Date(quando).getTime() - Date.now()) / 1000;
  const escalas: [number, Intl.RelativeTimeFormatUnit][] = [[60, "second"], [60, "minute"], [24, "hour"], [7, "day"], [4.35, "week"], [12, "month"]];
  let valor = segundos;
  for (const [limite, unidade] of escalas) {
    if (Math.abs(valor) < limite) return unidade === "second" ? "agora" : relativo.format(Math.round(valor), unidade);
    valor /= limite;
  }
  return relativo.format(Math.round(valor), "year");
}

export async function consultar<T>(parametros: Record<string, string>, signal?: AbortSignal) {
  const resposta = await fetch("/api/social?" + new URLSearchParams(parametros), { cache: "no-store", signal });
  const dados = await resposta.json();
  if (!resposta.ok) throw new Error(dados.erro || "Não foi possível falar com o Grifo.");
  return dados as T;
}

export function lerResenha(destino: DestinoResenha, antes?: string, signal?: AbortSignal) {
  return consultar<ResenhaSocial>({ver: "resenha", ...destino, ...(antes ? {antes} : {})}, signal);
}

export async function agir<T>(conta: string, acao: string, campos: Record<string, string> = {}) {
  const resposta = await fetch("/api/social", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ acao, conta, ...campos }),
  });
  const dados = await resposta.json();
  if (!resposta.ok) throw new Error(dados.erro || "Não foi possível concluir. Tente novamente.");
  if (!["curtir", "descurtir", "comentar", "vistas"].includes(acao)) window.dispatchEvent(new Event("grifo-social"));
  return dados as T;
}

export async function compartilhar(usuario: string, nome: string) {
  const url = location.origin + "/@" + usuario;
  if (navigator.share) {
    try { await navigator.share({ title: nome + " no Grifo", url }); return ""; }
    catch (erro) { if (erro instanceof DOMException && erro.name === "AbortError") return ""; }
  }
  await navigator.clipboard.writeText(url);
  return "Link copiado: " + url.replace(/^https?:\/\//, "");
}

export function abrirPessoa(usuario: string) {
  window.dispatchEvent(new CustomEvent("grifo-pessoa", { detail: usuario }));
}

export function abrirResenha(usuario: string, registro: string) {
  window.dispatchEvent(new CustomEvent<DestinoResenha>("grifo-resenha", { detail: {usuario, registro} }));
}

export function pedirEntrada() {
  window.scrollTo({ top: 0, behavior: "smooth" });
  window.dispatchEvent(new Event("grifo-entrar"));
}
