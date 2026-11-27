import "./style.css";
import { Conta } from "./conta";
import { preconnect } from "react-dom";
import type { ReactNode } from "react";

export const metadata = { title: "Grifo · Diário de livros e filmes", description: "Guarde suas leituras, filmes, notas e resenhas." };
export default function Layout({ children }: { children: ReactNode }) {
  for (const origem of ["https://image.tmdb.org", "https://books.google.com", "https://covers.openlibrary.org"]) preconnect(origem);
  return <html lang="pt-BR"><body><Conta>{children}</Conta></body></html>;
}
