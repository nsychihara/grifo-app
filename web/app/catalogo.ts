export type Secao = "livros" | "filmes";
export type Obra = { id: string; titulo: string; detalhe: string; autores?: string[]; capa?: string; capaAlternativa?: string; edicao?: string; paginas?: number; imagemDestaque?: string; sinopse?: string; media?: number; lancamento?: string };
export type Registro = { id: string; secao: Secao; obra: Obra; nota: number | null; resenha: string; data: string };

const rodizioLivros: Obra[][] = [
  [
    { id: "grifo:capitu", titulo: "Dom Casmurro", sinopse: "Bentinho revisita sua juventude no Rio de Janeiro e tenta reconstruir, pela memória, a história de seu casamento com Capitu.", capa: "https://covers.openlibrary.org/b/isbn/9788535910663-L.jpg?default=false", detalhe: "Machado de Assis · 1899" },
    { id: "grifo:estrela", titulo: "A Hora da Estrela", sinopse: "No Rio de Janeiro, o narrador Rodrigo S. M. tenta contar a vida de Macabéa, uma jovem datilógrafa alagoana.", capa: "https://covers.openlibrary.org/b/isbn/9788532508126-L.jpg?default=false", detalhe: "Clarice Lispector · 1977" },
    { id: "grifo:quarto", titulo: "Quarto de Despejo", sinopse: "Em seu diário, Carolina Maria de Jesus registra a criação dos filhos, a fome e o cotidiano na favela do Canindé, em São Paulo.", capa: "https://covers.openlibrary.org/b/isbn/9788508171279-L.jpg?default=false", detalhe: "Carolina Maria de Jesus · 1960" },
    { id: "grifo:cortico", titulo: "O Cortiço", sinopse: "No Rio de Janeiro do século XIX, João Romão enriquece enquanto a vida dos moradores de seu cortiço é marcada pela exploração e pela disputa por espaço.", capa: "https://www.gutenberg.org/cache/epub/69187/pg69187.cover.medium.jpg", detalhe: "Aluísio Azevedo · 1890" },
    { id: "grifo:bagagem", titulo: "Bagagem", detalhe: "Adélia Prado · 1976", sinopse: "Poemas que encontram no cotidiano, na fé e no corpo matéria para falar da experiência de estar viva." },
  ],
  [
    { id: "grifo:auto-compadecida", titulo: "Auto da Compadecida", detalhe: "Ariano Suassuna", sinopse: "No sertão paraibano, João Grilo e Chicó recorrem à esperteza para escapar de encrencas que acabam diante de um tribunal celestial." },
    { id: "grifo:capitaes-areia", titulo: "Capitães da Areia", detalhe: "Jorge Amado · 1937", sinopse: "Em Salvador, um grupo de meninos vive em um trapiche abandonado e faz das ruas seu território." },
    { id: "grifo:o-quinze", titulo: "O Quinze", detalhe: "Rachel de Queiroz · 1930", sinopse: "A seca de 1915 cruza os destinos de uma professora e de uma família de retirantes no Ceará." },
    { id: "grifo:alguma-poesia", titulo: "Alguma Poesia", detalhe: "Carlos Drummond de Andrade · 1930", sinopse: "A coletânea de estreia de Drummond reúne poemas sobre a província, a cidade e os impasses da vida moderna." },
    { id: "grifo:vida-ninguem-ve", titulo: "A Vida que Ninguém Vê", detalhe: "Eliane Brum", sinopse: "Reportagens que acompanham pessoas comuns e revelam histórias que costumam passar despercebidas." },
  ],
  [
    { id: "grifo:memorias", titulo: "Memórias Póstumas de Brás Cubas", sinopse: "Depois de morrer, Brás Cubas decide narrar a própria vida, revendo seus amores, suas ambições e os privilégios de sua classe.", capa: "https://www.gutenberg.org/cache/epub/54829/pg54829.cover.medium.jpg", detalhe: "Machado de Assis · 1881" },
    { id: "grifo:poncia-vicencio", titulo: "Ponciá Vicêncio", detalhe: "Conceição Evaristo · 2003", sinopse: "Ao deixar o interior rumo à cidade, Ponciá carrega lembranças de sua família e da comunidade onde cresceu." },
    { id: "grifo:morte-vida-severina", titulo: "Morte e Vida Severina", detalhe: "João Cabral de Melo Neto", sinopse: "Em versos, o retirante Severino acompanha o rio Capibaribe até o Recife em busca de uma vida melhor." },
    { id: "grifo:antes-baile-verde", titulo: "Antes do Baile Verde", detalhe: "Lygia Fagundes Telles", sinopse: "Contos em que as lembranças, os afetos e a morte irrompem em situações do cotidiano." },
    { id: "grifo:meu-pe-laranja-lima", titulo: "O Meu Pé de Laranja Lima", detalhe: "José Mauro de Vasconcelos · 1968", sinopse: "O menino Zezé encontra na imaginação e na amizade um jeito de enfrentar as dificuldades em casa." },
  ],
  [
    { id: "grifo:grande-sertao", titulo: "Grande Sertão: Veredas", detalhe: "João Guimarães Rosa · 1956", sinopse: "O ex-jagunço Riobaldo recorda suas travessias pelo sertão, as lutas entre bandos e a amizade com Diadorim." },
    { id: "grifo:corda-bamba", titulo: "Corda Bamba", detalhe: "Lygia Bojunga", sinopse: "Depois de perder os pais, a jovem equilibrista Maria deixa o circo e reencontra suas lembranças ao atravessar uma corda." },
    { id: "grifo:toda-poesia", titulo: "Toda Poesia", detalhe: "Paulo Leminski · 2013", sinopse: "A reunião dos poemas de Leminski passa pelo haicai, pela experimentação visual e pelos jogos de palavras." },
    { id: "grifo:a-falencia", titulo: "A Falência", detalhe: "Júlia Lopes de Almeida · 1901", sinopse: "A crise nos negócios de um comerciante de café abala a vida de sua família no Rio de Janeiro." },
    { id: "grifo:o-ateneu", titulo: "O Ateneu", detalhe: "Raul Pompeia · 1888", sinopse: "Já adulto, Sérgio relembra os anos no internato e as relações de poder entre os alunos e o diretor." },
  ],
];

const calendarioLivros = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Fortaleza", year: "numeric", month: "numeric", day: "numeric",
});
const inicioRodizioLivros = Date.UTC(2026, 10, 23);

export function livrosDaSemana(agora = new Date()) {
  const partes = calendarioLivros.formatToParts(agora);
  const dia = Number(partes.find(parte => parte.type === "day")?.value);
  const mes = Number(partes.find(parte => parte.type === "month")?.value);
  const ano = Number(partes.find(parte => parte.type === "year")?.value);
  const semanas = Math.floor((Date.UTC(ano, mes - 1, dia) - inicioRodizioLivros) / (7 * 24 * 60 * 60 * 1000));
  const indice = (semanas % rodizioLivros.length + rodizioLivros.length) % rodizioLivros.length;
  return rodizioLivros[indice];
}

export const selecao: Record<Secao, Obra[]> = {
  livros: rodizioLivros.flat(),
  filmes: [
    { id: "tmdb:666", titulo: "Central do Brasil", sinopse: "Uma ex-professora que escreve cartas para passageiros na estação Central do Brasil acompanha um menino numa viagem à procura do pai.", detalhe: "Walter Salles · 1998" },
    { id: "tmdb:598", titulo: "Cidade de Deus", sinopse: "Buscapé cresce na Cidade de Deus, no Rio de Janeiro. Enquanto tenta se tornar fotógrafo, acompanha a ascensão de grupos rivais no bairro.", detalhe: "Fernando Meirelles e Kátia Lund · 2002" },
    { id: "tmdb:496243", titulo: "Parasita", sinopse: "Uma família de Seul encontra trabalho na casa dos ricos Park. Para manter os empregos, seus integrantes escondem o parentesco.", capa: "https://image.tmdb.org/t/p/w342/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg", detalhe: "Bong Joon-ho · 2019" },
    { id: "tmdb:27205", titulo: "A Origem", detalhe: "Christopher Nolan · 2010", capa: "https://image.tmdb.org/t/p/w342/oYuLEt3zVCKq57qu2F8dT7NIa6f.jpg" },
    { id: "tmdb:557", titulo: "Homem-Aranha", detalhe: "Sam Raimi · 2002", capa: "https://image.tmdb.org/t/p/w342/gh4cZbhZxyTbgxQPxD0dOudNPTn.jpg" },
  ],
};
