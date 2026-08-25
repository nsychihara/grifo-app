# Repertório

App Android de livros e filmes — registrar, avaliar e descobrir, no espírito de um diário
pessoal. Dois modos independentes (**Livros** e **Filmes**) alternados por um seletor fixo no
topo, cinco destinos na barra inferior (Diário, Buscar, Registrar, Listas, Perfil).

A implementação segue o handoff de design em [`design_handoff_repertorio/`](design_handoff_repertorio/README.md).
O HTML lá dentro é **referência visual**, não código de produção — as telas foram reconstruídas
em Jetpack Compose.

## Abrir o projeto

Abra a pasta `Cinemateca/` no **Android Studio** (Ladybug ou mais novo) e deixe o Gradle
sincronizar. Ele baixa o Android SDK 36 e usa o JDK que vem embutido.

Pela linha de comando é preciso um **JDK 17+** e o SDK do Android configurado
(`local.properties` com `sdk.dir`, ou a variável `ANDROID_HOME`):

```bash
./gradlew assembleDebug
```

Estado verificado: `assembleDebug` e `assembleRelease` passam, e `lintDebug` fecha com
**0 erros**. Os 17 avisos restantes são sugestões de versão mais nova de dependência (as
versões estão fixadas de propósito) e um `ObsoleteSdkInt` no ícone — tirar o qualificador
`-v26` quebra o link de recursos, então ele fica.

### Verificado rodando

Em emulador Pixel 8 / Android 17 (1080×2400), sem nenhum crash:

- as cinco telas, o detalhe e a bottom sheet, com a tipografia e as cores do handoff;
- a Open Library respondendo de verdade — capas, sinopse, média e distribuição reais;
- o ciclo completo de registro: avaliar na sheet → gravar no Room → reaparecer no topo do
  feed, com as estatísticas do perfil recalculadas;
- a troca Livros/Filmes, com vocabulário e unidades trocando junto.

O modo Filmes rodou sem chave da TMDB: catálogo vazio e placeholders listrados, como previsto.

Não há AVD versionado no projeto. Se `emulator -list-avds` vier vazio, crie um pelo Device
Manager do Android Studio.

### OneDrive

O projeto está dentro de uma pasta sincronizada pelo OneDrive, que trava arquivos enquanto
sincroniza. Isso faz o Gradle falhar com `AccessDeniedException` ao apagar intermediários:

```
Unable to delete directory '...\app\build\intermediates\...'
```

Quando acontecer, `rm -rf app/build` e rode de novo. A solução definitiva é mover o projeto
para uma pasta fora do OneDrive.

## Stack

| | |
|---|---|
| Linguagem | Kotlin 2.2.10 |
| UI | Jetpack Compose (BOM 2026.06.01) + Material 3 |
| Build | AGP 8.12.3 / Gradle 8.14.3 |
| SDK | min 26 · target/compile 36 |
| Imagens | Coil 3 |
| Rede | Retrofit 2.12 + kotlinx.serialization |
| Local | Room 2.8 (KSP) |
| Fontes | Newsreader + DM Mono, empacotadas em `res/font` (SIL OFL) |

`minSdk 26` porque a Newsreader só existe como fonte variável e os pesos vêm de
`FontVariation`, que exige API 26 — e porque `java.time` entra junto.

## Estrutura

```
app/src/main/java/com/cinemateca/repertorio/
├── MainActivity.kt              única Activity, edge-to-edge
├── RepertorioApplication.kt     guarda o AppContainer
├── domain/                      modelos + a interface do repositório
├── data/
│   ├── AppContainer.kt          fiação manual (Retrofit, Room, repositório)
│   ├── LiveRepertorioRepository.kt   catálogo remoto + diário local
│   ├── SampleRepertorioRepository.kt conteúdo do protótipo, em memória
│   ├── SeedContent.kt           semente de demonstração (remover antes de publicar)
│   ├── Formats.kt               "4,2", "8,4 mil", "11.482", "246h"
│   ├── local/                   Room: entidades, DAO, banco
│   └── remote/                  Open Library, TMDB e o mapeamento para Work
└── ui/
    ├── RepertorioApp.kt         a casca: seletor + conteúdo + barra + sheet
    ├── RepertorioViewModel.kt   todo o estado num StateFlow
    ├── DateLabels.kt            "Quinta, 20 ago" no formato do design
    ├── theme/                   Tokens.kt (cores/formas), Type.kt (escala), Theme.kt
    ├── components/              RepIcons, Primitives, Chrome (seletor + barra)
    └── screens/                 Diary, Search, Lists, Profile, Detail, LogSheet
```

**Os tokens de design são a fonte da verdade.** `Rep`, `RepType` e `RepShape` espelham as
tabelas do handoff um a um. Tela nova não inventa cor nem tamanho: puxa de lá, e opacidade
sai de `Rep.ink(alpha)`.

**A navegação é dirigida por estado**, como no protótipo: `tab` + `detail` + `sheet` descrevem
tudo o que pode estar na tela. Não há Navigation Compose — se entrarem deep links ou uma
pilha de detalhes, `RepertorioApp.kt` é onde ele entra.

## De onde vêm os dados

**Catálogo de fora, diário de dentro.**

| | Fonte |
|---|---|
| Buscar, descobrir, sinopse, capa, nota da comunidade | Open Library (livros) e TMDB (filmes) |
| Registros, notas, resenhas, favoritos, estantes, progresso, meta | Room, no aparelho |
| Estatísticas do perfil e histograma | calculados a partir do Room |

Tudo passa por `RepertorioRepository`. Há duas implementações: `LiveRepertorioRepository`
(a de verdade) e `SampleRepertorioRepository` (o conteúdo do protótipo em memória, útil para
preview e teste). A fiação é manual, em `AppContainer` — o grafo é raso e Hilt seria mais
cerimônia que ganho.

Ids carregam a origem: `ol:OL123W`, `tmdb:550`. Cada registro grava um **retrato** da obra
(`WorkSnapshot`), então o diário sobrevive a ficar sem rede ou a uma obra sair do catálogo.

### A chave da TMDB

A Open Library é pública e não precisa de nada. A TMDB precisa de chave — **sem ela o modo
Filmes fica sem catálogo** (a busca devolve vazio e a descoberta cai no acervo semente).

Pegue uma chave gratuita em [themoviedb.org](https://www.themoviedb.org/settings/api) e
acrescente a `local.properties` (que não vai para o versionamento):

```
TMDB_API_KEY=sua_chave_aqui
```

A TMDB **exige atribuição visível** antes de publicar: "This product uses the TMDB API but is
not endorsed or certified by TMDB." Ainda não há lugar no design para essa linha.

### A semente

Banco vazio na primeira execução deixaria o app em branco, e o handoff não desenhou estados
vazios. Até desenhar, `SeedContent` copia o conteúdo do protótipo para o Room na primeira
abertura — daí em diante tudo é editável e real. **É andaime: apagar antes de publicar**,
junto com a chamada em `LiveRepertorioRepository.content()`.

## O que ficou de fora, e por quê

- **Blur atrás da barra inferior.** O handoff pede `backdrop-filter: blur(12px)`; ficou só a
  cor com 94% de opacidade. Blur de fundo real precisa de `RenderEffect` (API 31+) e não
  valeu a complexidade sobre um fundo estático.
- **Carregamento, erro e vazio.** Não estão desenhados. Por ora a falha é silenciosa: sem
  rede, a busca devolve lista vazia e o detalhe fica com o que já tinha. É o próximo buraco
  de design a fechar.
- **"+ nova lista" e "adicionar a lista".** Os botões existem no design, as telas de destino
  não. Ficaram sem ação.
- **Definir progresso.** Os cards "em andamento" são exibidos e persistidos, mas nada no
  design cria ou atualiza um. Hoje só a semente os preenche.
- **Feed social.** "Resenhas de quem você segue" e a atividade de outras pessoas precisam de
  servidor. A seção some quando vem vazia.

## O que diverge do protótipo, de propósito

- **O feed do Diário mostra os registros do próprio usuário.** O desenho previa atividade de
  quem você segue; sem servidor, o histórico próprio é o que existe de verdade para pôr ali.
- **A linha do perfil** virou `@usuário · N resenhas`. O "214 seguindo" do desenho é dado
  social que não existe, e número inventado é pior que número nenhum.
- **Média e histograma somem quando não há dado.** A Open Library dá média e distribuição; a
  TMDB só a média; obra recém-catalogada não dá nenhuma das duas.
- **A data do cabeçalho** vem do relógio do aparelho (`DateLabels`), não do valor fixo
  "Quinta, 20 ago" que o protótipo traz nos dados.
- **As iniciais do avatar** no Diário são as do perfil (`AL`). O protótipo mostra `JV` no
  feed e `AL` no perfil — a inconsistência parece ser do placeholder, não uma decisão.
