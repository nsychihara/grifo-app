import { notFound } from "next/navigation";
import { cache } from "react";
import { banco } from "../api/conta/banco";
import Pagina from "../page";
import { usuarioDoEndereco } from "../social";

type Propriedades = { params: Promise<{ usuario: string }> };

const buscar = cache(async (trecho: string) => {
  const usuario = usuarioDoEndereco("/" + trecho);
  if (!usuario) notFound();
  const {rows} = await banco().query<{usuario:string; apelido:string; bio:string; foto:string | null}>(
    "SELECT usuario,apelido,bio,foto FROM perfis LEFT JOIN fotos_perfil USING(conta) WHERE usuario=$1", [usuario]);
  if (!rows[0]) notFound();
  return rows[0];
});

export async function generateMetadata({ params }: Propriedades) {
  const pessoa = await buscar((await params).usuario);
  const titulo = (pessoa.apelido ? pessoa.apelido + " (@" + pessoa.usuario + ")" : "@" + pessoa.usuario) + " · Grifo";
  const descricao = pessoa.bio || "Diário de livros e filmes de @" + pessoa.usuario + " no Grifo.";
  return { title: titulo, description: descricao, openGraph: { title: titulo, description: descricao, type: "profile", images: pessoa.foto ? [pessoa.foto] : undefined } };
}

export default async function PaginaDaPessoa({ params }: Propriedades) {
  await buscar((await params).usuario);
  return <Pagina />;
}
