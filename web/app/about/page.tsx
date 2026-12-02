import Link from "next/link";

export const metadata = { title: "Sobre o Grifo · Grifo" };

export default function Sobre() {
  return <main className="sobre-grifo">
    <Link href="/">← Voltar ao diário</Link>
    <h1>Sobre o <em>Grifo</em></h1>
    <p>O Grifo é um diário pessoal de livros e filmes. É onde você guarda o que leu, o que assistiu e o que achou de cada obra.</p>
    <section><h2>Da descoberta ao registro</h2>
      <p>Explore a seleção semanal de livros ou procure um título no catálogo. Durante a leitura, marque a página em que parou. Se precisar pausar um filme, guarde o minuto. Quando terminar, registre a data, dê uma nota e escreva uma resenha para lembrar o que ficou daquela história.</p>
    </section>
    <section><h2>O acervo é seu</h2>
      <p>Use as Estantes para reunir livros e as Sessões para organizar filmes. Dá para montar uma estante de autores brasileiros, por exemplo, ou uma sessão de cinema para o fim de semana. A Watchlist guarda os filmes que você ainda quer ver.</p>
      <p>No perfil, escolha seus favoritos, reveja as notas que deu e acompanhe quanto falta para alcançar suas metas de leitura e de cinema no ano.</p>
    </section>
    <section><h2>Comunidade</h2>
      <p>Toda conta tem um @ e um perfil público, com endereço próprio para compartilhar. Siga outras pessoas para acompanhar o que elas leem e assistem, curta as resenhas de que gostar e veja, na ficha de cada obra, o que quem você segue achou dela.</p>
      <p>Se preferir, deixe o perfil privado. Assim, só quem você aprovar vê seu diário, suas notas e suas resenhas.</p>
    </section>
    <section><h2>Seu diário em outros dispositivos</h2>
      <p>Você pode começar como visitante. Os registros ficam salvos no navegador em que foram feitos. Para levar o diário a outro dispositivo, crie uma conta, importe os dados deste navegador pelo perfil e entre com a mesma conta no outro aparelho.</p>
    </section>
  </main>;
}
