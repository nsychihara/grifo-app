# Contexto recente do Grifo

O Grifo web é um diário de livros e filmes, com avaliações, resenhas, favoritos, acompanhamento de progresso, estantes ou sessões e um perfil com estatísticas. Este arquivo resume as mudanças recentes para retomar o trabalho a partir da versão atual.

## Interface, conta e perfil

- Livros usa fundo claro com verde. Filmes usa grafite com âmbar.
- O cabeçalho não tem mais a aba **Perfil**. Com conta, o perfil abre pela foto no canto direito. Sem foto, o botão mostra o apelido ou "Meu perfil". No perfil, a foto ganha um anel na cor da seção.
- O e-mail, **Sair da conta** e **Importar dados deste navegador** ficam no bloco de identidade do perfil. A importação só aparece quando o navegador tem dados fora da conta.
- Sem conta, **Entrar ou criar conta** abre o painel de login, que fecha ao clicar fora. O painel tem **Ver meu perfil** para o visitante chegar às estatísticas e à meta guardadas no navegador.
- A meta anual começa em 24 livros e 100 filmes. Uma meta que a pessoa já tenha salvo continua valendo.
- Na **Atividade recente** do perfil de filmes, os quatro registros mais recentes aparecem com cartazes maiores, data, nota e trecho da resenha. A grade usa até quatro colunas no desktop e duas no celular.
- Cada cartaz da atividade abre a ficha no próprio perfil. A ficha mostra os dados do TMDB e, em **Meu registro**, a data, a nota e a resenha completa daquela entrada. O perfil e o diário usam o mesmo painel de detalhes.

## Abertura do Diário

- O título ocupa uma linha, com a frase de apoio embaixo e a busca à direita. No celular, tudo fica empilhado. Durante uma busca, o título e a busca continuam no topo e os resultados aparecem abaixo.
- A **Seleção do Grifo** é um palco na largura da página. Uma obra fica em destaque com capa grande, autor, sinopse de até quatro linhas e o botão **Ver ficha**. As cinco capas pequenas ficam no canto e trocam o destaque.
- Clicar numa capa pequena só troca o destaque. A ficha abre pela capa grande ou por **Ver ficha**. O título das capas pequenas aparece no destaque e ao passar o mouse.
- Em **Livros**, a capa em destaque é um livro em 3D com a borda das páginas visível e gira mais com o mouse por cima.
- Em **Filmes**, a cena do TMDB ocupa o fundo do palco, em w1280 quando disponível, e o pôster usa w342. Sem cena, o palco fica grafite.
- A troca de destaque é uma fusão leve em livros e filmes. A capa ou o pôster troca no lugar, e o texto entra com um leve deslize. Em filmes, a cena de fundo se dissolve por baixo da camada escura. As cenas e os pôsteres dos cinco filmes são carregados antes, para a troca não piscar. Só o palco participa da animação, sem envolver o resto da página.
- No celular, as cinco capas pequenas cabem lado a lado, sem faixa deslizante.
- Os resultados de busca e as listas **Em alta nesta semana** e **Nos cinemas no Brasil** usam cartões com a capa grande, o título em serifa e, embaixo, o ano ou o autor e a nota da comunidade, quando houver. São 6 colunas no desktop, 4 no tablet e 3 no celular. Os livros têm sombra de lombada, e os filmes usam pôster em w342. Com o mouse por cima, a capa sobe e aparece um "+" no canto. Nas Estantes e Sessões, a busca continua em linhas, agora também com a nota.

## Minha atividade

- **Lendo agora / Assistindo agora** é uma faixa que desliza para o lado. Em livros, o cartão mostra a capa e uma barra desenhada como a borda das páginas, com fita marcadora e porcentagem. Em filmes, o cartão é um quadro 16:9 com a cena do filme e uma barra de player em horas e minutos. Sem cena, usa o pôster. Com um filme só, o quadro fica mais largo.
- Clicar na capa ou no quadro abre a ficha. As obras concluídas ficam numa lista recolhível, em formato compacto.
- **Meus registros** é uma linha do tempo agrupada por mês, com o dia em destaque, o dia da semana, a nota e a resenha. A nota usa o mesmo desenho de estrela do formulário, em 18 px: cheias até a nota e vazadas depois. As notas compactas do perfil, da ficha e dos cartões continuam como "★ 4,2".
- **Favoritos** é uma prateleira. Em livros, as capas ficam sobre uma tábua. No celular, os favoritos aparecem antes dos registros e deslizam para o lado.
- A nota do registro usa cinco estrelas desenhadas, sem borda nem caixa em volta. Têm 36 px, contorno mais grosso na cor da seção e se preenchem em sequência ao serem marcadas. A área de toque de cada estrela é um quadrado de 52 px, colado ao da vizinha, sem espaço morto. Ao lado de "Sua nota" aparece a nota com um rótulo: Ruim, Regular, Bom, Muito bom ou Excelente. Com o mouse, a estrela apontada cresce um pouco e as anteriores mostram a prévia. A estrela marcada dá um pulo.
- "Estou lendo" fecha a ficha antes de salvar. Na ficha de um filme, "Watchlist" guarda o título para ver depois. No perfil de filmes, é possível abrir os títulos da Watchlist e removê-los pela ficha. O progresso dos filmes já registrado continua no Diário.

## Animações

- Trocar de seção abre Filmes em círculo a partir do botão e volta para Livros como uma página virando.
- Salvar um registro, concluir, atualizar progresso e favoritar animam os itens até o novo lugar. A troca de destaque usa fusão.
- As barras de progresso enchem ao abrir a página e andam até o novo valor quando o progresso muda.
- Com "reduzir movimento" ativo, com a ficha aberta ou em navegadores sem suporte, a troca acontece sem animação.
- Um elemento que recebe nome de transição perde o efeito 3D. Por isso, o 3D do livro em destaque fica num elemento interno.

## Destaques

- **Filmes** seguem a ordem das tendências da semana do TMDB. Quando faltam títulos, a vitrine completa com filmes em cartaz no Brasil e, depois, com a seleção local, sem duplicatas. As consultas ao TMDB são revalidadas após 15 minutos.
- **Livros** trocam toda segunda-feira à meia-noite, no horário de Fortaleza. O rodízio reúne 20 obras em português em quatro seleções de cinco livros, com romances, poesia, contos, teatro e reportagem. Os títulos só voltam a aparecer depois do ciclo completo. Cada semana tem cinco autores diferentes, e semanas consecutivas não repetem autores. Uma aba aberta verifica a virada a cada minuto.

## Onde assistir

- A ficha de filme mostra, abaixo da sinopse, os logos dos serviços onde o filme está no Brasil. Os logos ficam em três grupos: **Assinatura**, **Grátis** (inclui gratuito com anúncios) e **Aluguel ou compra**. Os logos não têm link, por decisão do projeto. O nome do serviço aparece ao passar o mouse.
- Os dados vêm do TMDB, que repassa o JustWatch. Eles chegam na mesma consulta da ficha, sem chamada extra, e ficam em cache por um dia. Embaixo dos logos aparece "Dados de JustWatch", atribuição exigida pelo TMDB.
- Versões repetidas do mesmo serviço viram um logo só. Por exemplo, "com anúncios", "Standard", "Premium" e o mesmo serviço via Amazon Channel. Um canal que só existe via Amazon, como o Telecine, continua aparecendo.
- Sem nenhum serviço no Brasil, a ficha mostra "Não está em nenhum streaming no Brasil no momento". Se a consulta ao TMDB falhar ou não houver chave, a seção some. Os dados podem atrasar alguns dias quando um filme entra ou sai de um catálogo.

## Google Books e capas

- O Google Books é a primeira fonte para a busca de livros, as capas dos destaques e os dados das fichas. A busca recorre à Open Library quando o Google não devolve resultados ou falha. A seleção semanal é definida pelo Grifo, e o Google fornece dados e capas para os títulos escolhidos.
- Nos destaques, se a capa do Google falhar, o Grifo tenta a capa alternativa cadastrada, quando disponível. Sem uma imagem utilizável, mostra a inicial do título.
- Enquanto uma capa carrega, aparece um cartão neutro com brilho, e a imagem entra com uma fusão rápida. A inicial colorida fica só para obras sem capa, como alguns filmes sem pôster no TMDB. A página já abre conexão com o TMDB, o Google Books e a Open Library ao carregar. Nos resultados de filmes, o navegador escolhe entre os pôsteres w185 e w342 conforme o tamanho e a densidade da tela.
- A ficha de livro usa a miniatura da busca quando a imagem maior vem achatada. Isso foi confirmado com **Quarto de Despejo**, edição de 1963. O Google retornou uma imagem maior de 575 × 92 pixels, e a ficha exibiu a miniatura. **Dom Casmurro** continuou mostrando a capa maior. A primeira edição de Quarto de Despejo retornada na busca veio sem capa, tanto no resultado quanto na ficha.

## Validação recente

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
- `web/app/page.tsx` contém o cabeçalho, a troca de seção e o Diário, com a faixa de andamento, a linha do tempo, os favoritos e o formulário de registro.
- `web/app/acompanhamento.tsx` cuida de favoritos, progresso e do cartão de andamento.
- `web/app/transicao.ts` concentra as transições animadas.
- `web/app/api/destaques/route.ts`, `web/app/api/google-books.ts` e `web/app/api/tmdb.ts` cuidam das consultas de catálogo usadas nos destaques. `web/app/api/detalhe/route.ts` monta os dados da ficha, incluindo onde assistir.
- `web/app/conta.tsx` cuida do botão da conta, do login e do aviso que abre o perfil. `web/app/perfil.tsx` contém a identidade com as ações da conta e a atividade recente. `web/app/detalhes.tsx` reúne a ficha e o painel que também aparece no diário. `web/app/style.css` concentra os estilos.
- `.claude/launch.json` conecta a prévia do navegador ao servidor de desenvolvimento na porta 3000.
- `web/README.md` explica como rodar o app e configurar as chaves. `AGENTS.md` registra as orientações do projeto, incluindo a revisão visual em desktop e celular e a proibição de fazer commit ou push.
