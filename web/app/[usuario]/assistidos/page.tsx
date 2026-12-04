import { notFound } from "next/navigation";
import Pagina from "../../page";
import { usuarioDoEndereco } from "../../social";

export const metadata = { title: "Filmes assistidos · Grifo" };

export default async function PaginaAssistidosDaPessoa({ params }: { params: Promise<{usuario: string}> }) {
  if (!usuarioDoEndereco("/" + (await params).usuario)) notFound();
  return <Pagina />;
}
