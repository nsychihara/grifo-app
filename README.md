# 🦅 Grifo

**Diário pessoal de livros e filmes para Android.** Registre o que leu e assistiu, avalie, escreva resenhas e descubra novas obras, com catálogo real e todos os seus dados guardados no aparelho.

![Kotlin](https://img.shields.io/badge/Kotlin-2.2-7F52FF?logo=kotlin&logoColor=white)
![Jetpack Compose](https://img.shields.io/badge/Jetpack_Compose-Material_3-4285F4?logo=jetpackcompose&logoColor=white)
![Room](https://img.shields.io/badge/Room-2.8-3DDC84?logo=android&logoColor=white)
![Retrofit](https://img.shields.io/badge/Retrofit-2.12-48B983)
![minSdk](https://img.shields.io/badge/minSdk-26-3DDC84?logo=android&logoColor=white)

<!--
## Telas

| Diário | Busca | Detalhe | Perfil |
| --- | --- | --- | --- |
| ![Diário](docs/screenshots/diario.png) | ![Busca](docs/screenshots/busca.png) | ![Detalhe](docs/screenshots/detalhe.png) | ![Perfil](docs/screenshots/perfil.png) |
-->

## Funcionalidades

- **Dois modos independentes, Livros e Filmes**, alternados por um seletor fixo no topo. Vocabulário e unidades mudam junto com o modo.
- **Busca e descoberta com catálogo real**: Google Books para livros (em português) e TMDB para filmes.
- **Detalhe da obra** com capa, sinopse, nota média e distribuição das notas da comunidade, quando a fonte oferece esse dado.
- **Registro rápido** numa bottom sheet: nota, resenha e data, salvos localmente.
- **Diário** com o histórico dos seus registros, obras em andamento com progresso, estantes e favoritos.
- **Perfil com estatísticas**, histograma de notas e meta, tudo calculado a partir dos dados locais.
- **Diário que funciona offline**: cada registro guarda um retrato da obra, então o histórico sobrevive à falta de rede ou a uma obra sair do catálogo.

## Stack

| Camada | Tecnologia |
| --- | --- |
| Linguagem | Kotlin 2.2 |
| UI | Jetpack Compose (BOM 2026.06) + Material 3 |
| Estado | ViewModel + StateFlow |
| Persistência | Room 2.8 (KSP) |
| Rede | Retrofit 2.12 + kotlinx.serialization |
| Imagens | Coil 3 |
| Build | AGP 8.12 · Gradle 8.14 · minSdk 26 · targetSdk 36 |
| Fontes | Newsreader + DM Mono, empacotadas em `res/font` |

## Arquitetura

```mermaid
flowchart LR
    UI[Telas em Compose] --> VM[ViewModel<br/>StateFlow único]
    VM --> R[RepertorioRepository]
    R --> RC[Catálogo remoto]
    R --> DB[(Room)]
    RC --> GB[Google Books]
    RC --> OL[Open Library]
    RC --> TM[TMDB]
```

- **Camadas separadas** em `domain` (modelos e interface do repositório), `data` (APIs, Room e repositórios) e `ui` (telas, componentes e tema).
- **"Catálogo de fora, diário de dentro"**: busca, capas, sinopses e notas da comunidade vêm das APIs; registros, resenhas, estantes, progresso e meta ficam no Room.
- **Um repositório, duas implementações**: `LiveRepertorioRepository` (APIs + Room) e `SampleRepertorioRepository` (dados em memória, usado em previews).
- **Injeção de dependências manual** via `AppContainer`. O grafo é raso, e Hilt traria mais cerimônia que ganho.
- **Navegação dirigida por estado**: aba, detalhe e sheet descrevem tudo o que pode estar na tela, sem Navigation Compose.
- **Design tokens como fonte da verdade**: cores, formas e tipografia vivem em `Tokens.kt` e `Type.kt`, e nenhuma tela inventa valores próprios.
- **Falhas de rede não derrubam o app**: sem rede ou sem chave, a busca devolve vazio e o detalhe mantém o que já tinha.

## Estrutura

```text
app/src/main/java/com/cinemateca/repertorio/
├── MainActivity.kt               # única Activity, edge-to-edge
├── RepertorioApplication.kt      # guarda o AppContainer
├── domain/                       # modelos + interface do repositório
├── data/
│   ├── AppContainer.kt           # injeção manual (Retrofit, Room, repositório)
│   ├── LiveRepertorioRepository.kt
│   ├── SampleRepertorioRepository.kt
│   ├── SeedContent.kt            # conteúdo de demonstração da primeira abertura
│   ├── Formats.kt / CoverUrls.kt
│   ├── local/                    # Room: entidades, DAO e banco
│   └── remote/                   # Google Books, Open Library, TMDB e RemoteCatalog
└── ui/
    ├── RepertorioApp.kt          # seletor + conteúdo + barra inferior + sheet
    ├── RepertorioViewModel.kt    # todo o estado num StateFlow
    ├── theme/                    # tokens de cor, forma e tipografia
    ├── components/               # ícones, primitivos e chrome
    └── screens/                  # Diário, Busca, Listas, Perfil, Detalhe e LogSheet
```

## Como rodar

### Pré-requisitos

- Android Studio recente, ou JDK 17+ com o Android SDK 36 configurado
- Uma chave da [Google Books API](https://console.cloud.google.com/apis/library/books.googleapis.com)
- Uma chave da [TMDB](https://www.themoviedb.org/settings/api)

### Passos

1. Clone o repositório:

   ```bash
   git clone https://github.com/nsychihara/grifo-app.git
   ```

2. Adicione as chaves ao arquivo `local.properties`, na raiz do projeto (ele não vai para o versionamento):

   ```properties
   GOOGLE_BOOKS_API_KEY=sua_chave_do_google_books
   TMDB_API_KEY=sua_chave_da_tmdb
   ```

   > Sem a chave do Google Books, o modo Livros fica sem catálogo. Sem a da TMDB, o modo Filmes.

3. Abra o projeto no Android Studio e rode no emulador ou no aparelho. Pela linha de comando:

   ```bash
   ./gradlew assembleDebug
   ```

   O APK fica em `app/build/outputs/apk/debug/`.

Na primeira abertura, um conteúdo de demonstração preenche o diário para o app não começar vazio. A partir daí, tudo é editável.

## Decisões de produto

O app foi construído a partir de um handoff de design ([`design_handoff_repertorio/`](design_handoff_repertorio/README.md)), com as telas reconstruídas em Jetpack Compose. Algumas escolhas divergem do protótipo de propósito:

- **O feed do Diário mostra os seus próprios registros.** O protótipo previa atividade de quem você segue, mas isso depende de um servidor. Sem ele, o histórico próprio é o dado real disponível.
- **Números sociais foram removidos**, como "214 seguindo". Número inventado é pior que número nenhum.
- **Média e histograma somem quando a fonte não tem o dado**, em vez de mostrar valores vazios.
- **O blur atrás da barra inferior virou cor translúcida.** Blur real exige `RenderEffect` (API 31+) e não compensava a complexidade sobre um fundo estático.

## Próximos passos

- Estados de carregamento, erro e vazio (hoje as falhas são silenciosas)
- Telas para criar listas e atualizar o progresso de leitura
- Testes unitários e pipeline de CI

## Créditos

- Dados de livros: [Google Books API](https://developers.google.com/books) e [Open Library](https://openlibrary.org/)
- Dados de filmes: [TMDB](https://www.themoviedb.org/). *This product uses the TMDB API but is not endorsed or certified by TMDB.*
- Fontes [Newsreader](https://fonts.google.com/specimen/Newsreader) e [DM Mono](https://fonts.google.com/specimen/DM+Mono), sob a SIL Open Font License

## Autor

**Nicholas Santos Ychihara**
[LinkedIn](https://www.linkedin.com/in/nicholas-ychihara) · [GitHub](https://github.com/nsychihara)
