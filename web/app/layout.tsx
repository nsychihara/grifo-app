import "./style.css";
import Link from "next/link";
import { preconnect } from "react-dom";
import type { ReactNode } from "react";

export const metadata = { title: "Grifo · Diário de livros e filmes", description: "Guarde suas leituras, filmes, notas e resenhas." };
export default function Layout({ children }: { children: ReactNode }) {
  for (const origem of ["https://image.tmdb.org", "https://books.google.com", "https://covers.openlibrary.org"]) preconnect(origem);
  return <html lang="pt-BR"><body id="topo">
    {children}
    <footer className="rodape">
      <div className="rodape-conteudo">
        <div><img src="/grifo-assinatura.png" width={80} height={32} alt="Grifo" /><small>Diário de livros e filmes</small></div>
        <nav aria-label="Rodapé"><Link href="/about">About</Link>
          <a href="#topo">Voltar ao topo <span aria-hidden="true">↑</span></a></nav>
      </div>
    </footer>
  </body></html>;
}
