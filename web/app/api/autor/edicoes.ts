import { chaveDoTitulo, mesmoAutor } from "../../autoria";

const titulosDePauloCoelho = new Map([
  ["eleven minutes", "Onze minutos"],
  ["once minutos", "Onze minutos"],
  ["veronika decides to die", "Veronika decide morrer"],
  ["veronika decide morir", "Veronika decide morrer"],
  ["pilgrimage", "O diário de um mago"],
  ["diario de um mago", "O diário de um mago"],
  ["zahir", "O Zahir"],
  ["devil and miss prym", "O demônio e a srta. Prym"],
  ["warrior of the light", "Manual do guerreiro da luz"],
  ["manuscript found in accra", "Manuscrito encontrado em Accra"],
  ["adultery", "Adultério"],
  ["winner stands alone", "O vencedor está só"],
  ["spy", "A espiã"],
]);

export const edicoesConfirmadas = [
  { autor: "Paulo Coelho", chave: "/works/OL796601W", titulo: "Onze minutos", capa: "https://covers.openlibrary.org/b/isbn/9788584390748-L.jpg?default=false" },
  { autor: "Paulo Coelho", chave: "/works/OL796480W", titulo: "Brida", capa: "https://covers.openlibrary.org/b/isbn/9788584390694-L.jpg?default=false" },
  { autor: "Paulo Coelho", chave: "/works/OL796600W", titulo: "O Zahir", capa: "https://ciadasletras.vtexassets.com/arquivos/ids/191605/cdl-9788584391455.jpg", edicao: "isbn:9788584391455" },
  { autor: "J. K. Rowling", chave: "/works/OL82586W", titulo: "Harry Potter e as Relíquias da Morte", capa: "https://covers.openlibrary.org/b/isbn/9788532522610-L.jpg?default=false" },
];

export function tituloCatalogado(autor: string, titulo: string) {
  return mesmoAutor(autor, "Paulo Coelho") ? titulosDePauloCoelho.get(chaveDoTitulo(titulo)) : undefined;
}

export const editorasDeReferencia = ["Editora 34"];

export const editorasBrasileiras = [
  ["Penguin-Companhia", "Companhia das Letras", "Companhia de Bolso", "Seguinte", "Paralela", "Suma", "Objetiva", "Alfaguara", "Todavia", "Record",
    "José Olympio", "Bertrand Brasil", "Civilização Brasileira", "Rocco", "Intrínseca", "Sextante", "Arqueiro", "Aleph", "Biblioteca Azul", "Globo",
    "Zahar", "Antofágica", "Carambaia", "Ubu", "Cosac Naify", "Nova Fronteira", "L&PM", "Martins Fontes", "DarkSide", "Fósforo", "Autêntica",
    "HarperCollins"],
  ["Planeta", "Agir", "Ática", "Scipione", "Moderna", "Saraiva", "Ediouro", "Melhoramentos", "Ponto de Leitura", "Tábula", "Galera", "Verus",
    "BestSeller", "Novo Conceito", "Valentina", "Pallas", "Malê", "Boitempo", "Hedra", "Iluminuras", "Perspectiva", "Estação Liberdade"],
];
