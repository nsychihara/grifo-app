import { notFound } from "next/navigation";
import Pagina from "../../page";
import { autorValido } from "../../autoria";

type Propriedades = { params: Promise<{ autor: string }> };

export async function generateMetadata({ params }: Propriedades) {
  const { autor } = await params;
  return { title: autor + " · Grifo", description: "Explore os livros de " + autor + " no Grifo." };
}

export default async function PaginaDoAutor({ params }: Propriedades) {
  if (!autorValido((await params).autor)) notFound();
  return <Pagina />;
}
