# Contexto recente do Grifo

O Grifo web é um diário de livros e filmes, com avaliações, resenhas, favoritos, acompanhamento de progresso, estantes ou sessões e um perfil com estatísticas. Este arquivo resume as mudanças recentes para retomar o trabalho a partir da versão atual.

## Interface, conta e perfil

- Livros usa fundo creme e Filmes usa fundo ameixa escuro. As duas seções compartilham a assinatura com o G em forma de grifo, o cabeçalho roxo e os destaques em âmbar.
- O cabeçalho não tem mais a aba **Perfil**. Com conta, o perfil abre pela foto no canto direito. Sem foto, o botão mostra o apelido ou "Meu perfil". No perfil, a foto ganha um anel na cor da seção.
- O e-mail, **Sair da conta** e **Importar dados deste navegador** ficam no bloco de identidade do perfil. A importação só aparece quando o navegador tem dados fora da conta.
- Sem conta, **Entrar ou criar conta** abre o painel de login, que fecha ao clicar fora. O painel tem **Ver meu perfil** para o visitante chegar às estatísticas e à meta guardadas no navegador.
- No painel de login, **Esqueci minha senha** pede o e-mail e envia um link que vale por 1 hora e só funciona uma vez. A resposta é a mesma exista a conta ou não. O link abre o painel com **Nova senha**; ao salvar, a pessoa entra na conta e as sessões dos outros aparelhos são encerradas.
- A meta anual começa em 24 livros e 100 filmes. Uma meta que a pessoa já tenha salvo continua valendo.
- O botão **Quero ler** na ficha adiciona ou retira o livro da lista **Quero ler**. Cada item abre a ficha no próprio perfil. Ao salvar a primeira página em **Estou lendo**, o livro sai de **Quero ler** e aparece em **Lendo agora**. Outros visitantes só veem a lista quando têm acesso ao conteúdo do perfil.
- Na **Atividade recente** do perfil de filmes, os quatro registros mais recentes aparecem com cartazes maiores, data, nota e trecho da resenha. A grade usa até quatro colunas no desktop e duas no celular.
- Cada cartaz da atividade abre a ficha no próprio perfil. A ficha mostra os dados do TMDB e, em **Meu registro**, a data, a nota e a resenha completa daquela entrada. O perfil e o diário usam o mesmo painel de detalhes.
- Os favoritos de livros no perfil usam a prateleira com animação ao passar o mouse, inclusive durante a reordenação. Nos filmes, os cartazes têm moldura de película.
- A faixa de favoritos é compacta: pôsteres de até 132 px, nome do filme em 16 px (14 px no celular) com no máximo duas linhas, título "Favoritos" de até 40 px e 3 pôsteres por linha no celular. Vale para o próprio perfil e para o perfil público.
- As estatísticas do perfil ficam dentro do bloco de identidade, abaixo da bio: obras concluídas, resenhas e nota média em estrelas com fração, seguida do número e da quantidade de avaliações. Em filmes, a faixa é um ingresso com recortes nas laterais e divisões picotadas. Em livros, é uma ficha pautada em que cada texto se apoia numa linha do papel. Sem conta, a faixa aparece sozinha. O perfil público usa a mesma faixa, que some quando o perfil é privado. Páginas e minutos marcados saíram do perfil.
- No próprio perfil, **Editar perfil**, **Compartilhar perfil** e **Sair da conta** ficam na linha do nome.
- Os títulos usam Source Serif 4. O rodapé inclui o link **About**, que abre o resumo da aplicação em `/about`.

## Social

- Toda conta tem um @ único. Ele é obrigatório no cadastro, e o formulário avisa na hora se está livre. O @ aceita de 3 a 20 caracteres: letras sem acento, números, ponto e _, com pelo menos uma letra. Maiúsculas e acentos são convertidos (@João vira @joao). Alguns nomes são reservados, como grifo, admin e about. O banco recusa @ repetidos.
- Contas criadas antes do social veem a janela **Escolha seu @** ao entrar. Ela só sai quando a pessoa escolhe o @ ou sai da conta. O aviso explica que o diário passa a aparecer no perfil público.
- O @ pode ser trocado no **Editar perfil**, uma vez a cada 30 dias. Ali também fica a opção **Perfil privado**.
- O perfil público abre em `/@usuario`, com título e prévia próprios para compartilhar. Visitantes sem conta também veem perfis públicos. Ele mostra foto, nome, @, bio, seguidores, seguindo, estatísticas, favoritos, diário com resenhas, meta (quando a pessoa definiu uma), leituras ou filmes em andamento, Watchlist e Estantes/Sessões. O e-mail nunca aparece. Os favoritos usam a mesma faixa do próprio perfil: prateleira com animação nos livros e moldura de película nos filmes, sem o botão de reordenar.
- **Seguir**: em perfil privado, vira **Pedir para seguir**. Com o mouse, "Seguindo" mostra "Deixar de seguir". Aparecem os selos "Segue você" e "Vocês se seguem". Quando um perfil privado volta a ser público, os pedidos pendentes são aprovados.
- Seguidores e seguindo abrem uma lista lateral. No próprio perfil, a lista de seguidores tem **Remover**. **Ver como os outros veem** abre o perfil público, e **Compartilhar perfil** usa o compartilhamento do celular ou copia o link.
- A aba **Comunidade** (ao lado de Diário e Estantes/Sessões) tem a busca por @ ou nome e os feeds **De quem você segue** e **Agora na comunidade** (perfis públicos que você não segue), conforme a seção atual.
- As resenhas têm **curtir** com contagem, no feed, no perfil público e na ficha. Visitantes que tentam seguir ou curtir veem o painel de login.
- A ficha de qualquer obra mostra **Quem você segue**: nota, resenha e curtidas de quem você segue e registrou aquela obra.
- O sino ao lado da conta mostra quantas novidades há: novo seguidor, pedido para seguir (com Aceitar e Recusar), pedido aceito e curtida em resenha. O contador atualiza a cada minuto com a aba visível e zera ao abrir o painel.
- O botão Voltar do navegador sai de um perfil e volta para a tela anterior.

## Abertura do Diário

- O título ocupa uma linha, com a frase de apoio embaixo e a busca à direita. No celular, tudo fica empilhado. Durante uma busca, o título e a busca continuam no topo e os resultados aparecem abaixo.
- A **Seleção do Grifo** é um palco na largura da página. Uma obra fica em destaque com capa grande, autor, sinopse de até quatro linhas e o botão **Ver ficha**. As cinco capas pequenas ficam no canto e trocam o destaque.
- Clicar numa capa pequena só troca o destaque. A ficha abre pela capa grande ou por **Ver ficha**. O título das capas pequenas aparece no destaque e ao passar o mouse.
- Em **Livros**, a capa em destaque é um livro em 3D com a borda das páginas visível e gira mais com o mouse por cima.
- Em **Filmes**, a cena do TMDB ocupa o fundo do palco, em w1280 quando disponível, e o pôster usa w342. Sem cena, o palco fica ameixa escuro.
- A troca de destaque é uma fusão leve em livros e filmes. A capa ou o pôster troca no lugar, e o texto entra com um leve deslize. Em filmes, a cena de fundo se dissolve por baixo da camada escura. As cenas e os pôsteres dos cinco filmes são carregados antes, para a troca não piscar. Só o palco participa da animação, sem envolver o resto da página.
- Em filmes, a altura da seleção permanece estável ao trocar de título. Quando o TMDB oferece cenas alternativas, só o fundo alterna. Os cinco filmes compartilham um ciclo de um minuto com a aba visível. Escolher outro filme mantém a contagem, e a preferência por movimento reduzido desativa a rotação automática.
- No celular, as cinco capas pequenas cabem lado a lado, sem faixa deslizante.
- Os resultados de busca e as listas **Em alta nesta semana** e **Nos cinemas no Brasil** usam cartões com a capa grande, o título em serifa e, embaixo, o ano ou o autor e, nos livros, a nota da comunidade, quando houver. São 6 colunas no desktop, 4 no tablet e 3 no celular. Os livros têm sombra de lombada, e os filmes usam pôster em w342. Com o mouse por cima, a capa sobe e aparece um "+" no canto.

## Estantes e Sessões

- Ao abrir uma Estante ou Sessão, o painel de busca começa vazio. **Buscar um livro** ou **Buscar um filme** aparece em uma linha acima do campo, tanto no desktop quanto no celular.
- Enviar a pesquisa mostra os resultados em linhas. **Limpar** volta ao campo vazio. O **+** adiciona uma obra à lista e o **×** ao lado de uma obra já incluída a remove daquela Estante ou Sessão.
- Clicar na capa ou no título de uma obra da lista abre a ficha, a mesma do diário e do perfil. Em filmes, ela traz onde assistir e o botão de olho.

## Páginas de autor

- O nome na ficha de um livro abre a página compartilhável `/autores/[autor]`. Em livros com coautoria, cada nome leva à própria página. **Voltar** preserva a busca quando a pessoa veio de uma ficha dos resultados.
- A página traz um livro em destaque e uma estante com **Carregar mais livros**. A ordem usa a quantidade de registros de leitura na Open Library. Se a busca inicial vier vazia ou falhar, o Grifo tenta o Google Books, que ordena pela quantidade de avaliações, e depois a seleção local. Cada livro abre a ficha com favoritos, progresso, estantes e registro no diário.
- O autor é localizado pelo cadastro da Open Library, incluindo nomes alternativos e cadastros duplicados. Assim, Jorge Amado (cadastrado como Jorge Leal Amado de Faria) e Liev Tolstói (Leo Tolstoy) trazem a obra completa, e o *1984* de George Orwell, que está num cadastro separado, aparece em primeiro.
- A estante e a ficha aberta por ela priorizam o título e a capa da edição brasileira, nesta ordem: edição confirmada no catálogo, Editora 34, editoras brasileiras de referência (Penguin-Companhia, Companhia das Letras, Todavia, Record, Rocco, Suma, Zahar, Antofágica e outras), demais editoras brasileiras (Planeta, Agir, Ática e outras) e qualquer edição com ISBN 978-85 ou 978-65. Depois vem a capa brasileira do Google Books, a edição em português e, por último, a capa da obra. As listas de editoras ficam em `web/app/api/autor/edicoes.ts`. Edições de Portugal não passam à frente da brasileira (*A revolução dos bichos*, e não *O Triunfo dos Porcos*). A troca de edição preserva a posição no ranking e o identificador da obra.
- A Open Library devolve só uma edição brasileira por obra e não informa qual é a mais lida, por isso a preferência por editora. Em Dostoiévski, *Crime e Castigo*, *Memórias do Subsolo*, *Noites Brancas*, *Os Demônios* e *O jogador* saem com a capa da Editora 34; *Os irmãos Karamázov* e *O idiota*, com a da Penguin-Companhia (a Open Library não tem as da 34). A busca por ISBN brasileiro foi descartada: em autores com muitas edições ela leva mais de 10 segundos e falha.
- Quando a Open Library separa uma tradução como obra própria (*White Nights* com 3 edições, ao lado de *Noites Brancas* com 125), o Grifo compara com o título em inglês das obras da página e descarta a tradução avulsa. Se a duplicata tiver a edição brasileira e a obra mais lida não, a posição de cima herda a capa brasileira (*O demônio e a srta. Prym*, de Paulo Coelho). A capa brasileira também é procurada pelo título, quando a obra brasileira está mais abaixo no ranking.
- Entre grafias equivalentes do mesmo título, vence a que tem mais acentos e pontuação (*Água viva*, e não *Agua viva*; *A paixão segundo G.H.*, e não *GH*). O Google Books só troca a grafia da Open Library quando é mais completa.
- Ficam fora da estante: antologias com muitos autores, adaptações, boxes, séries e coletâneas de vários livros, resumos, livros com o nome do autor como título, títulos em alfabeto não latino ou transliterados e livros sem capa. Traduções catalogadas como obra separada também saem: para autores de língua portuguesa, as versões em inglês ou outro idioma; para os demais, as que não estão em português nem no idioma do autor. Duplicatas com pequenas variações de grafia aparecem uma vez só.
- Quando a Open Library traz um título com erro de digitação, o Grifo usa a grafia que o Google Books confirma (*Capitães da Areia*). Títulos de edição em caixa alta ou com conectivos maiúsculos são ajustados (*Tieta do Agreste*), títulos de catálogo com artigo no fim voltam à ordem normal (*O Eterno Marido*), e sufixos como "(Edição de bolso)" saem.
- A ficha aberta pela página do autor prefere a sinopse em português do Google Books, quando existe.
- Se a Open Library não responder à busca do autor, a página vai direto para o Google Books, em cerca de 5 segundos, sem esperar as demais consultas falharem.
- Na página do Paulo Coelho, **Onze minutos** aparece na posição que *Eleven Minutes* ocupava, com a capa brasileira da Paralela. **Brida** e **O Zahir** também exibem capas brasileiras. Na página da J. K. Rowling, a edição brasileira aparece como **Harry Potter e as Relíquias da Morte**.

## Minha atividade

- **Lendo agora / Assistindo agora** é uma faixa que desliza para o lado. Em livros, o cartão mostra a capa e uma barra desenhada como a borda das páginas, com fita marcadora e porcentagem. Em filmes, o cartão é um quadro 16:9 com a cena do filme e uma barra de player em horas e minutos. Sem cena, usa o pôster. Com um filme só, o quadro fica mais largo.
- Clicar na capa ou no quadro abre a ficha. As obras concluídas ficam numa lista recolhível, em formato compacto.
- **Meus registros** é uma linha do tempo agrupada por mês, com o dia em destaque, o dia da semana, a nota e a resenha. A nota usa o mesmo desenho de estrela do formulário, em 18 px: cheias até a nota e vazadas depois. As notas compactas do perfil, da ficha e dos cartões continuam como "★ 4,2".
- **Favoritos** é uma prateleira. Em livros, as capas ficam sobre uma tábua. No celular, os favoritos aparecem antes dos registros e deslizam para o lado.
- A nota do registro usa cinco estrelas desenhadas, sem borda nem caixa em volta. Têm 36 px, contorno mais grosso na cor da seção e se preenchem em sequência ao serem marcadas. A área de toque de cada estrela é um quadrado de 52 px, colado ao da vizinha, sem espaço morto. Ao lado de "Sua nota" aparece a nota com um rótulo: Ruim, Regular, Bom, Muito bom ou Excelente. Com o mouse, a estrela apontada cresce um pouco e as anteriores mostram a prévia. A estrela marcada dá um pulo.
- A ficha do livro mostra o total de páginas quando o catálogo identifica a edição e informa a contagem. **Estou lendo** sugere esse total, que pode ser editado. A página atual é obrigatória e o total é opcional. Para atualizar a leitura depois, use **Atualizar página** na ficha ou em **Lendo agora** no próprio perfil, ou **Atualizar progresso** no Diário. Leituras que ainda estão na página zero aparecem como **Página não informada**.
- Na ficha de um filme, **Watchlist** guarda o título para ver depois. No perfil de filmes, é possível abrir os títulos da Watchlist e removê-los pela ficha. O progresso dos filmes já registrado continua no Diário.
- O olho na ficha e na busca guarda o filme sem data em **Filmes assistidos** e o retira da Watchlist. Abra a galeria pelo total no perfil. A grade tem ordenação por título, por assistidos recentemente e por lançamento, mostra título e ano sobre a capa e abre a ficha ao clicar. A galeria mostra 40 filmes por página, com números de página e setas embaixo. Trocar a ordenação volta para a página 1. **Assistidos recentemente** usa o momento em que o olho foi marcado (ou o filme favoritado) e a data dos registros do diário. Marcações pelo olho feitas antes dessa ordenação não têm data e ficam no fim, por título. O Diário, a Atividade recente e a meta anual usam registros com data. As marcações antigas feitas só pelo olho aparecem na galeria.

## Animações

- Trocar de seção abre Filmes em círculo a partir do botão e volta para Livros como uma página virando.
- Salvar um registro, concluir, atualizar progresso e favoritar animam os itens até o novo lugar. A troca de destaque usa fusão.
- As barras de progresso enchem ao abrir a página e andam até o novo valor quando o progresso muda.
- Com "reduzir movimento" ativo, com a ficha aberta ou em navegadores sem suporte, a troca acontece sem animação.
- Um elemento que recebe nome de transição perde o efeito 3D. Por isso, o 3D do livro em destaque fica num elemento interno.

## Destaques

- Os pôsteres de filmes vêm da versão em inglês do TMDB, mesmo com título e sinopse em português. Busca e vitrine fazem a consulta nos dois idiomas em paralelo. Filme que não aparece na lista em inglês ganha uma consulta própria, e a ficha também pede o pôster em inglês. A busca também compara com o título em inglês e ignora artigos no início ("The", "A", "O"…), então "handmaiden" encontra *A Criada* primeiro. Filmes que o TMDB só encontra pelo título em inglês também entram na busca, com título e sinopse em português buscados à parte (ex.: "fallen angels" traz *Anjos Caídos*, de 1995). Quando não há título em português, fica o inglês. Obras já salvas no diário e nos favoritos guardam o pôster da época, mas a ficha mostra o novo.
- **Filmes** seguem a ordem das tendências da semana do TMDB. Quando faltam títulos, a vitrine completa com filmes em cartaz no Brasil e, depois, com a seleção local, sem duplicatas. As consultas ao TMDB são revalidadas após 15 minutos.
- **Livros** trocam toda segunda-feira à meia-noite, no horário de Fortaleza. O rodízio reúne 20 obras em português em quatro seleções de cinco livros, com romances, poesia, contos, teatro e reportagem. Os títulos só voltam a aparecer depois do ciclo completo. Cada semana tem cinco autores diferentes, e semanas consecutivas não repetem autores. Uma aba aberta verifica a virada a cada minuto.

## Onde assistir

- A ficha de filme mostra, abaixo da sinopse, os logos dos serviços onde o filme está no Brasil. Os logos ficam em três grupos: **Assinatura**, **Grátis** (inclui gratuito com anúncios) e **Aluguel ou compra**. Os logos não têm link, por decisão do projeto. O nome do serviço aparece ao passar o mouse.
- A ficha de filmes mostra só a nota do IMDb, em texto e sem link, com a quantidade de votos ("IMDb 8,1 / 10 · 1,4 mi votos"). A nota do TMDB saiu do app: nem a ficha nem os cartões de busca e da vitrine mostram nota de filme. Livros continuam com a média do Google Books ou da Open Library. A nota vem dos arquivos públicos do IMDb, que permitem só uso pessoal e não comercial. Uma tarefa diária do GitHub Actions baixa os arquivos e grava as notas de filmes, curtas, telefilmes e especiais na tabela `notas_imdb`. O TMDB informa o código do IMDb de cada filme. Sem nota na tabela, aparece "Nota do IMDb indisponível".
- Os dados vêm do TMDB, que repassa o JustWatch. Eles chegam na mesma consulta da ficha, sem chamada extra, e ficam em cache por um dia. Embaixo dos logos aparece "Dados de JustWatch", atribuição exigida pelo TMDB.
- Versões repetidas do mesmo serviço viram um logo só. Por exemplo, "com anúncios", "Standard", "Premium" e o mesmo serviço via Amazon Channel. Um canal que só existe via Amazon, como o Telecine, continua aparecendo.
- Sem nenhum serviço no Brasil, a ficha mostra "Não está em nenhum streaming no Brasil no momento". Se a consulta ao TMDB falhar ou não houver chave, a seção some. Os dados podem atrasar alguns dias quando um filme entra ou sai de um catálogo.

## Google Books e capas

- O Google Books é a primeira fonte para a busca de livros, as capas dos destaques e os dados das fichas. A busca recorre à Open Library quando o Google não devolve resultados ou falha. A seleção semanal é definida pelo Grifo, e o Google fornece dados e capas para os títulos escolhidos.
- Nos destaques, se a capa do Google falhar, o Grifo tenta a capa alternativa cadastrada, quando disponível. Sem uma imagem utilizável, mostra a inicial do título.
- Quando o Google Books junta várias edições do mesmo título num card, a edição que dá capa, identificador e sinopse ao card segue esta ordem: primeiro saem do caminho as versões resumidas ou adaptadas (subtítulo como "O essencial…", "Adaptado", "para Ocupados", "Versão condensada", resumos, edições especiais, ou menos de um terço das páginas da edição mais longa); depois vem a que tem capa; depois a edição brasileira das editoras de referência, na ordem de `web/app/api/autor/edicoes.ts`. A mesma regra vale para a capa do Google na ficha, nos destaques e na página de autor. Exemplo: em **Os irmãos Karamázov**, a Google lista primeiro uma versão de 95 páginas da Amora; o card passou a usar a Penguin-Companhia, com 1.352 páginas.
- Na busca, a capa brasileira da Open Library só passa na frente quando a principal edição do Google não é brasileira ou é de editora menos indicada em `web/app/api/autor/edicoes.ts`. Em **Duna**, o card usa a capa clássica da Aleph, e não a tiragem com capa do filme que a Open Library escolhe. Em **Crime e castigo**, a capa da Editora 34 continua. A edição da Open Library só vai para o card de título mais parecido: **Duna: Casa Atreides** não herda capa nem ano de *Duna*. Livros que o Google acha só pelo texto interno (como os almanaques alemães de 1896 que aparecem em "Duna") saem quando há resultados com o termo no título ou no autor, e os resultados em português vêm antes dos demais.
- Uma capa que não termina de carregar em 8 segundos depois de entrar na tela é trocada pela alternativa e, sem alternativa, pela inicial. Isso evita o cartão piscando para sempre quando o servidor de capas da Open Library trava sem responder. Na página de autor, a capa alternativa é de preferência de outro servidor (Google Books), para cobrir essa queda.
- Enquanto uma capa carrega, aparece um cartão neutro com brilho, e a imagem entra com uma fusão rápida. A inicial colorida fica só para obras sem capa, como alguns filmes sem pôster no TMDB. A página já abre conexão com o TMDB, o Google Books e a Open Library ao carregar. Nos resultados de filmes, o navegador escolhe entre os pôsteres w185 e w342 conforme o tamanho e a densidade da tela.
- Sinopses longas aparecem resumidas na ficha, com **Ler sinopse completa** para abrir o texto inteiro. O resumo tem cerca de 480 caracteres e termina no fim de uma frase ou de um parágrafo; se ficar curto demais, inclui mais uma frase. Frases sobre edição, editora, coleção, exemplares vendidos ou lançamento ficam de fora do resumo, porque não contam a história. Textos de até uns 620 caracteres aparecem inteiros. Algumas edições do Google trazem só propaganda da coleção (como Memórias Póstumas de Brás Cubas), e aí nem o texto completo fala da história.
- Nos 20 livros da Seleção do Grifo, a ficha usa a sinopse escrita pelo Grifo em `catalogo.ts`, a mesma do destaque. Capa, nota e o resto dos dados continuam vindo do Google. Os mesmos livros abertos pela busca têm outro id e seguem com a sinopse do Google.
- A ficha de livro usa a miniatura da busca quando a imagem maior vem achatada. Isso foi confirmado com **Quarto de Despejo**, edição de 1963. O Google retornou uma imagem maior de 575 × 92 pixels, e a ficha exibiu a miniatura. **Dom Casmurro** continuou mostrando a capa maior. A primeira edição de Quarto de Despejo retornada na busca veio sem capa, tanto no resultado quanto na ficha.

## Validação recente

- As páginas de autor foram conferidas localmente no Chromium em 1366, 900, 390 e 320 px. Foram testados o link pela ficha, o acesso direto, o retorno à busca, a coautoria, o carregamento, a nova tentativa após falha e o estado vazio. A revisão das edições brasileiras confirmou a capa de **Onze minutos** na estante e na ficha. O livro apareceu uma única vez mesmo ao carregar mais resultados. O build e a checagem de tipos passaram.
- Nas Estantes e Sessões, a busca foi conferida no navegador em 1360 e 390 px, ao abrir, ao exibir um resultado simulado e após limpar o campo.
- A ficha aberta pela lista foi conferida numa sessão de filmes em 1366 e 390 px e numa estante de livros em 390 px. O × continua só retirando a obra, sem abrir a ficha.
- O social foi testado num Postgres local (Docker), sem tocar no Neon, com contas de teste: cadastro com @ livre e @ repetido, janela de @ para conta antiga (o Esc não fecha), perfil privado com pedido, aceitar, recusar e remover, volta para perfil público, troca de @ bloqueada antes de 30 dias, curtidas, feed, "Quem você segue", notificações, busca e o endereço `/@usuario` (inclusive abrir direto, Voltar e Avançar). Telas conferidas em 1366, 390 e 320 px, em livros e filmes, sem rolagem horizontal. O `next build` passou.
- Ainda não testado com o social: envio de foto (o teste local não tinha o Vercel Blob), Safari, Firefox e celulares reais.

- A abertura e a **Minha atividade** foram conferidas em livros e filmes, no desktop (1366 px), no tablet (900 px) e em celulares de 390 e 320 pixels, sem rolagem horizontal. O modo de busca, a edição de progresso, a lista de concluídas e o registro pela ficha também foram abertos.
- As transições foram verificadas pausando as animações no meio: troca de seção, troca de destaque, registro novo e obra voltando das concluídas para a faixa.
- A abertura do perfil pela foto foi conferida com conta simulada no navegador, sem gravar nada no banco: com foto, sem foto, em livros e filmes, no desktop e em celulares de 390 e 320 pixels. O botão de sair também foi testado. O painel de visitante foi aberto com o botão **Ver meu perfil**.
- As estrelas da nota foram conferidas em livros (desktop, com clique e prévia do mouse) e filmes (celular de 320 pixels, com toque). As estrelas da linha do tempo foram conferidas em livros no desktop e em filmes no celular de 390 pixels.
- **Onde assistir** foi conferido com Clube da Luta (6 serviços de assinatura), Pulp Fiction (grátis, aluguel e compra) e Enfeitiçadas (sem streaming), no desktop e em celulares de 390 e 320 pixels.
- Os registros, progressos e favoritos usados na prévia são dados de teste e ficam só no navegador de prévia. Safari, Firefox e celulares reais ainda não foram testados.
- Em validações anteriores, as cinco capas da seleção da semana carregaram com o Google Books real, e o ciclo de quatro semanas foi testado com datas simuladas.

## Onde encontrar no projeto

- `web/app/catalogo.ts` reúne a seleção de livros, o cálculo da semana e os filmes da seleção local.
- `web/app/busca.tsx` renderiza a abertura, o palco da seleção, os resultados de busca e as capas.
- `web/app/page.tsx` contém o cabeçalho, a troca de seção e o Diário, com a faixa de andamento, a linha do tempo e os favoritos. `web/app/ficha-diario.tsx` reúne as ações e o formulário de registro usados no Diário e na página de autor.
- `web/app/autores/[autor]/page.tsx` atende o endereço compartilhável e `web/app/autor.tsx` monta a estante. `web/app/api/autor/route.ts` busca e ordena as obras, e `web/app/api/autor/edicoes.ts` guarda as equivalências de títulos e as edições confirmadas.
- `web/app/acompanhamento.tsx` cuida de favoritos, progresso e do cartão de andamento.
- `web/app/transicao.ts` concentra as transições animadas.
- `web/app/api/destaques/route.ts`, `web/app/api/google-books.ts` e `web/app/api/tmdb.ts` cuidam das consultas de catálogo usadas nos destaques. `web/app/api/detalhe/route.ts` monta os dados da ficha, incluindo onde assistir.
- `web/app/conta.tsx` cuida do botão da conta, do login e do aviso que abre o perfil. `web/app/perfil.tsx` contém a identidade com as ações da conta e a atividade recente. `web/app/detalhes.tsx` reúne a ficha e o painel que também aparece no diário. `web/app/style.css` concentra os estilos.
- `web/app/social.ts` tem as regras do @, os tipos e as chamadas do social usadas pelas telas. `web/app/pessoas.tsx` reúne as peças: avatar, seguir, linha de pessoa, lista de seguidores, curtir, cartão do feed, campo do @, janela "Escolha seu @" e notificações. `web/app/comunidade.tsx` é a aba Comunidade, e `web/app/pessoa.tsx` é o perfil de outra pessoa.
- `web/app/api/social/route.ts` atende o social (perfil público, busca, feed, ficha, notificações, seguir e curtir), e `web/app/api/social/consultas.ts` guarda os trechos de consulta reaproveitados. `web/app/api/conta/sessao.ts` concentra a leitura da sessão, usada pelas rotas de conta e social. `web/app/[usuario]/page.tsx` atende `/@usuario` e gera o título e a prévia do link.
- `web/db/esquema.sql` ganhou o @, o perfil privado e as tabelas `seguidores` e `curtidas`. **Antes de publicar, rode `npm run db:setup` contra o Neon**: o código novo depende dessas colunas. O script pode ser repetido sem perder dados.
- `.claude/launch.json` conecta a prévia do navegador ao servidor de desenvolvimento na porta 3000.
- `web/README.md` explica como rodar o app e configurar as chaves. `AGENTS.md` registra as orientações do projeto, incluindo a revisão visual em desktop e celular e a proibição de fazer commit ou push.
