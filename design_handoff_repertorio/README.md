# Handoff: Repertório — app de livros e filmes (Android)

## Visão geral
Aplicativo mobile Android para registrar, avaliar e descobrir **livros** e **filmes**, no espírito de um diário pessoal (referências: Letterboxd + Skoob). O app é dividido em **dois modos principais e independentes — Livros e Filmes** —, alternados por um seletor fixo no topo. Cada modo tem seu próprio conteúdo, vocabulário (páginas × minutos, autor × diretor) e estatísticas.

Cinco destinos na barra inferior: **Diário, Buscar, Registrar (+), Listas, Perfil**. O registro de avaliação acontece numa bottom sheet.

## Sobre os arquivos deste pacote
Os arquivos aqui são **referências de design feitas em HTML** — protótipos que mostram aparência e comportamento pretendidos, **não código de produção para copiar**. A tarefa é **recriar estes designs no ambiente do codebase de destino** (Kotlin/Jetpack Compose, React Native, Flutter etc.), usando os padrões e bibliotecas já estabelecidos ali. Se ainda não existe codebase, escolher a stack mais adequada — para Android nativo, **Jetpack Compose com Material 3** é o caminho natural, já que o protótipo assume a moldura Android (status bar + barra de gestos).

`Cinemateca.dc.html` é um componente HTML autocontido: o template (markup) está no `<x-dc>` e a lógica/dados na classe `Component` no `<script data-dc-script>` ao final do arquivo. Abra direto no navegador para navegar pelo protótipo.

## Fidelidade
**Alta fidelidade (hifi).** Cores, tipografia, espaçamentos e interações são finais e devem ser reproduzidos com precisão. Ressalvas:

- As **capas de livros e pôsteres de filmes são placeholders** — não há arte real no protótipo.
- Os dados (títulos, resenhas, usuários, números) são de exemplo e devem vir da API real.
- A moldura Android desenhada no HTML é apenas contexto visual; no app real, o sistema fornece status bar e navegação.

---

## Tokens de design

### Cores — tema "coquette" (claro)
| Token | Hex | Uso |
|---|---|---|
| `bg` | `#EFE1D8` | fundo da tela, barra do seletor de modo, barra inferior (com 94% de opacidade: `rgba(239,225,216,.94)`) |
| `surface` | `#FAF3EC` | cards (em andamento, listas, meta), campo de busca |
| `surfaceSheet` | `#FCF6F0` | bottom sheet de registro |
| `surfaceInput` | `#F5EBE2` | textarea da resenha |
| `primary` | `#A83B52` | botões primários, FAB de registrar, barras de progresso, gráficos, segmento ativo |
| `primaryOnDist` | `rgba(168,59,82,.75)` | barras do histograma no detalhe |
| `primarySoft` | `rgba(232,183,190,.6)` | fundo de chips selecionados (favorito, humores) |
| `accent` | `#C25E75` | estrelas, links, "+ nova", número da meta |
| `secondary` | `#9C6B72` | autor/diretor no feed, rótulo "Lendo/Assistindo", tags de busca |
| `secondaryBorder` | `rgba(156,107,114,.42–.5)` | borda das tags de busca |
| `text` | `#4A2C31` | texto principal |
| `textOnPrimary` | `#FFF7F4` | texto sobre `primary` |
| `blush1` | `#F3DEE2` | avatares, faixa clara dos placeholders listrados |
| `blush2` | `#EFD4D9` | faixa escura dos placeholders listrados, avatar pequeno |
| `blush3 / blush4` | `#F1D9DD` / `#E9C8CE` | listras das mini-capas nas listas |
| `scrim` | `rgba(74,44,49,.32)` | fundo escurecido atrás da bottom sheet |

Opacidades de `#4A2C31` usadas em texto e bordas: `.07 .08 .09 .11 .12 .13 .18 .36 .38 .40 .42 .46 .5 .55 .6 .65 .66 .72 .75`.

### Tipografia
- **Newsreader** (serifa, Google Fonts) — títulos, nomes de obras, corpo de texto, botões.
- **DM Mono** (mono, Google Fonts) — rótulos, metadados, seletor de modo, barra inferior. Sempre em CAIXA ALTA com `letter-spacing` de `.06em` a `.16em` nos rótulos.

Escala em uso: 32px (título de tela), 36px (título no detalhe), 28px/30px (nome no perfil, números de estatística), 24px (título na sheet), 21px (obra no feed), 19px (nome da lista), 17px (meta), 16px (corpo do detalhe, inputs, botões), 15px (resenha, obra em andamento), 14.5px, 13.5px (título na grade de busca), 11px/10.5px/10px/9.5px/9px/8.5px (mono).

`letter-spacing: -.01em a -.02em` nos títulos serifados; `line-height` 1.06–1.2 em títulos, 1.45–1.6 em corpo. Corpo usa `text-wrap: pretty`.

### Espaçamento e forma
- Padding lateral das telas: **22px**. Padding inferior do conteúdo: 24px.
- Gaps: 4–5px (mini-capas), 7px (chips), 9px (botões), 12–14px (cards e itens de feed), 18px (itens de atividade).
- Raios: 2px (mini-capa de lista), 3px (capas), 8px (botões, campo de busca, segmento externo), 10px (cards), 18px topo (bottom sheet), 100px (chips e pílulas).
- Divisores: `1px solid rgba(74,44,49,.07–.09)`.
- Sem sombras — a hierarquia vem de tonalidade e borda.

---

## Telas

### 0. Seletor de modo (persistente, topo)
Barra fixa acima do conteúdo rolável, fundo `bg`, `padding: 14px 22px 12px`, borda inferior `rgba(74,44,49,.07)`. Dois botões `flex:1` com `gap:4px`:

- **LIVROS** — raio `8px 2px 2px 8px`, ícone de livro 15×15 (retângulo + linha de lombada, stroke 1.5).
- **FILMES** — raio `2px 8px 8px 2px`, ícone de rolo 15×15 (retângulo + duas linhas verticais).

Estado ativo: fundo `primary`, texto `#FFF7F4`, borda `primary`. Inativo: fundo transparente, texto `rgba(74,44,49,.5)`, borda `rgba(74,44,49,.14)`. Rótulo em DM Mono 11px, `letter-spacing:.16em`, maiúsculas, `padding: 11px 0`.

Trocar de modo **reseta o detalhe aberto** e mantém a aba atual.

### 1. Diário (Home)
- **Cabeçalho**: data em mono 9.5px (`QUINTA, 20 AGO`) + título serifado 32px — "Sua estante" (Livros) / "Sua sessão" (Filmes). À direita, avatar 38px circular, fundo `blush1`, iniciais em 14px.
- **Em andamento**: rótulo de seção em mono 9.5px `.16em`; dois cards lado a lado (`flex:1`, gap 12px), fundo `surface`, borda `rgba(74,44,49,.08)`, raio 10px, padding 13px. Cada card: mini-capa listrada 38×56 + rótulo (`LENDO` / `ASSISTINDO`) em `secondary` e título 15px; barra de progresso 2px (`primary` sobre `rgba(74,44,49,.1)`); nota em mono 9px ("pág. 289 de 624" / "parou em 31 min").
- **Atividade**: lista com divisor inferior, gap 18px. Cada item: capa 70×104 à esquerda (slot de imagem) + coluna com avatar 19px, `usuário · quando` em mono 9.5px, título serifado 21px com ano em 15px `.38`, linha de estrelas em `accent` 12.5px seguida do autor/diretor em `secondary` mono 9px, e a resenha em 15px.

### 2. Buscar
- Título 32px ("Descobrir livros" / "Descobrir filmes").
- Campo de busca: fundo `surface`, borda `rgba(74,44,49,.09)`, raio 8px, padding 12×14, com um círculo de 11px (borda 1.5px) como ícone e input serifado 16px. Placeholder por modo: "Título, autor, editora" / "Título, diretor, elenco".
- Tags: pílulas com borda `secondaryBorder` e texto `secondary` em mono 10px.
- Rótulo de recomendação ("Porque você leu Torto Arado" / "Porque você gostou de Aftersun").
- Grade 3 colunas, gap 13px: capa em `aspect-ratio 2/3`, título 13.5px (clicável → detalhe) e metadado mono 8.5px (autor/diretor · ano).

### 3. Listas ("Estantes" / "Sessões")
- Cabeçalho com título 32px e ação "+ NOVA" em mono 10px, cor `accent`.
- Cards (fundo `surface`, raio 10px, padding 15px): fileira de 5 mini-capas 40×59 listradas, nome da lista 19px, descrição 14px `.6`, rodapé mono 9px ("24 livros · privada").

### 4. Perfil
- Avatar 58px + nome 28px + `@usuário · 214 seguindo` em mono 10px.
- Faixa de 3 estatísticas com bordas horizontais, padding 18px: número 30px + rótulo mono 9px. Livros: `38 Lidos em 2026 / 11.482 Páginas / 27 Resenhas`. Filmes: `142 Vistos em 2026 / 246h Em tela / 34 Resenhas`.
- Histograma "Como você avalia": 5 barras `primary`, altura 90px, gap 9px, rótulos 1–5 abaixo.
- Card de meta: título 17px, contador em `accent` mono 10.5px, barra 3px e nota 14.5px.

### 5. Detalhe do título
- Hero 246px (slot de imagem, `shape="rect"`), com botão "VOLTAR" absoluto no topo-esquerdo: fundo `rgba(252,246,240,.88)`, borda `rgba(74,44,49,.13)`, raio 100px, `z-index:2`.
- Corpo: tipo/ano/duração em mono 9px, título 36px, ficha em itálico 15px, faixa com média 28px + histograma 34px de altura.
- Ações: **Registrar** (`flex:1`, fundo `primary`, texto `#FFF7F4`, raio 8px, padding 15px), **★ favoritar** (52px, alterna entre borda neutra e `primary` + fundo `primarySoft` + ícone `accent`) e **+ adicionar a lista** (52px, contorno neutro).
- Sinopse 16px, depois "Resenhas de quem você segue" (avatar, usuário, estrelas, texto).

### 6. Registrar (bottom sheet)
- Scrim `rgba(74,44,49,.32)`; folha com raio 18px no topo, fundo `surfaceSheet`, alça de 38×3px.
- Cabeçalho: capa 60×89 + tipo, título 24px e data ("Hoje, 20 ago").
- Avaliação: 5 estrelas de 27px, `accent` quando preenchidas e `rgba(74,44,49,.15)` quando vazias; à direita, "toque para avaliar" → "4 de 5".
- Textarea "O que ficou com você?", fundo `surfaceInput`, mínimo 92px, serifada 16px.
- Chips de contexto (multi-estado, um por vez no protótipo): Livros `reli / audiolivro / abandonei / favorito`; Filmes `revi / no cinema / abandonei / favorito`. Selecionado: fundo `primarySoft`, borda `primary`, texto `accent`.
- Rodapé: **Cancelar** (contorno) e **Salvar no diário** — o rótulo vira "Salvar sem nota" quando não há estrelas.

### Barra inferior (5 destinos)
Fundo `rgba(239,225,216,.94)` com `backdrop-filter: blur(12px)`, borda superior `rgba(74,44,49,.09)`, `padding: 10px 22px 12px`. Ícones SVG 21×21, stroke 1.4:

1. **Diário** — livro; quando ativo, o retângulo é **preenchido** com a cor corrente e as linhas internas viram recortes na cor do fundo (`#EFE1D8`).
2. **Buscar** — lupa (contorno).
3. **Registrar** — FAB 44px circular, fundo `primary`, ícone de "+" em `#FFF7F4`.
4. **Listas** — três linhas.
5. **Perfil** — cabeça e ombros; **preenchido** quando ativo.

Ativo: `#4A2C31`. Inativo: `rgba(74,44,49,.36)`.

---

## Interações e comportamento
- **Modo (Livros/Filmes)**: troca todo o conteúdo, títulos, unidades e estatísticas; fecha o detalhe aberto.
- **Abas**: trocar de aba fecha o detalhe.
- **Abrir detalhe**: tocar num item do feed (capa/título), num card "em andamento" ou no título na grade de busca.
- **Voltar**: botão sobre o hero.
- **FAB +** e **Registrar**: abrem a bottom sheet; **Cancelar** e **Salvar** fecham.
- **Estrelas**: tocar em N define a nota N (1–5); sem meia-estrela na interação, embora o feed exiba ★★★★½ vindo de dados.
- **Favorito**: alterna estado visual no detalhe.
- **Chips de contexto**: tocar seleciona; tocar de novo desmarca.
- Sem animações no protótipo. Sugestão para implementação: transição de 150–200ms `ease-out` na troca de modo e slide-up padrão do Material na sheet.
- Estados de carregamento, erro e vazio **não** estão desenhados — precisam ser definidos.

## Estado necessário
| Estado | Valores | Efeito |
|---|---|---|
| `mode` | `'livros' \| 'filmes'` | seleciona todo o conjunto de dados e rótulos |
| `tab` | `'feed' \| 'search' \| 'lists' \| 'profile'` | tela ativa |
| `detail` | objeto do título ou `null` | sobrepõe a aba atual |
| `sheet` | boolean | bottom sheet de registro |
| `rating` | 0–5 | estrelas na sheet |
| `fav` | boolean | favorito no detalhe |
| `mood` | string ou `null` | chip de contexto selecionado |
| `query` | string | texto da busca |

### Dados a buscar
Por modo: itens em andamento (com progresso), feed de atividade de quem o usuário segue, recomendações/busca, listas, estatísticas do perfil e meta anual; no detalhe, ficha da obra, média e distribuição de notas, resenhas de amigos.

## Capas (assets)
Não há arte no pacote — **nenhuma capa ou pôster foi incluído** (material protegido por direitos autorais). O protótipo usa placeholders listrados e slots de imagem preenchíveis.

A lógica já traz a tabela `CATALOGO`, com um registro por título aguardando `isbn` (livros) ou `tmdb` (filmes), e a função `cover(title)` que monta a URL:

- **Livros** — `https://covers.openlibrary.org/b/isbn/{isbn}-L.jpg` (Open Library, público, sem chave). Alternativa: Google Books API.
- **Filmes** — `https://image.tmdb.org/t/p/w500{poster_path}` (TMDB; chave gratuita necessária para descobrir o `poster_path` a partir do id).

Verifique os termos de uso de cada serviço antes de publicar; a TMDB exige atribuição.

Ícones: todos são SVG inline desenhados no protótipo (livro, rolo de filme, lupa, linhas, pessoa, "+"). Podem ser substituídos pelos equivalentes do Material Symbols.

Fontes: Newsreader e DM Mono, ambas no Google Fonts (licença SIL Open Font).

## Capturas de tela
Em `screenshots/`, uma por estado (zoom reduzido para caber a moldura inteira):
`01-diario-livros`, `02-busca-livros`, `03-listas-livros`, `04-perfil-livros`, `05-diario-filmes`, `06-detalhe-filme`, `07-registrar-sheet`.

## Arquivos
- `Cinemateca.dc.html` — o protótipo completo (template + lógica + dados de exemplo). Abre direto no navegador.
- `android-frame.jsx` — moldura Android usada só para enquadrar o protótipo; não faz parte do app.
- `image-slot.js` — componente de placeholder de imagem do protótipo; não faz parte do app.
- `support.js` — runtime que renderiza o arquivo `.dc.html`; não faz parte do app.
