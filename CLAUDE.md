# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

App Android (Kotlin + Jetpack Compose) de diário de livros e filmes. **Comentários de código,
KDoc e todas as strings de UI são em português.** Mantenha esse padrão.

A versão web fica em `web/` e tem documentação própria em `web/CLAUDE.md`. **Ao trabalhar no web,
leia aquele arquivo**: o que vem abaixo descreve o app Android, inclusive o handoff de design, que o
web não segue.

## Comandos

O JDK padrão da máquina é o 8 e o Gradle exige 17+. Sem exportar `JAVA_HOME`, todo comando falha:

```bash
export JAVA_HOME="/c/Program Files/Java/jdk-21.0.12"
```

```bash
./gradlew assembleDebug          # APK de debug
./gradlew assembleRelease        # APK de release (não assinado, minify desligado)
./gradlew lintDebug              # relatório em app/build/reports/lint-results-debug.txt
./gradlew compileDebugKotlin     # ciclo rápido: valida Kotlin + KSP/Room sem empacotar
```

### O OneDrive quebra o build

O projeto está dentro de uma pasta sincronizada. O OneDrive trava e transforma em placeholder os
intermediários do Gradle, produzindo `AccessDeniedException`, `Unable to delete directory` ou
`Cannot snapshot ... not a regular file`. **Não é erro de código.** A saída é:

```bash
rm -rf app/build
```

Isso acontece com frequência — ao ver qualquer uma dessas mensagens, limpe e rode de novo antes de
investigar. Solução definitiva seria mover o projeto para fora do OneDrive.

### Testes

**Não existem.** Só há `app/src/main`, e nenhuma dependência de teste no `app/build.gradle.kts`.
Antes de escrever o primeiro teste é preciso adicionar as dependências e criar o source set. Não
sugira `./gradlew test` como se já funcionasse.

### Rodar no emulador

```bash
SDK="/c/Users/nychi/AppData/Local/Android/Sdk"; A="$SDK/platform-tools/adb.exe"
"$SDK/emulator/emulator.exe" -avd Repertorio_Pixel8 -no-snapshot -no-boot-anim &
$A install -r app/build/outputs/apk/debug/app-debug.apk
$A shell am start -n com.cinemateca.repertorio/.MainActivity
$A exec-out screencap -p > tela.png
```

Dois tropeços conhecidos:

- O SDK **não tem `cmdline-tools`**, logo não há `avdmanager`. O AVD `Repertorio_Pixel8` foi criado
  escrevendo `~/.android/avd/Repertorio_Pixel8.ini` e `.avd/config.ini` à mão. Se sumir, recrie
  assim ou pelo Device Manager do Android Studio.
- `INSTALL_FAILED_UPDATE_INCOMPATIBLE` significa que a keystore de debug foi regerada; desinstale
  (`adb uninstall com.cinemateca.repertorio`) antes de instalar.

### Chave da TMDB

`local.properties` → `TMDB_API_KEY=...`, exposta via `BuildConfig`. Sem ela o modo **Filmes fica sem
catálogo** e cai no acervo semente — comportamento previsto, não bug. A Open Library (livros) não
precisa de chave.

## Arquitetura

### O handoff de design é a especificação

`design_handoff_repertorio/` contém o protótipo HTML e as tabelas de tokens. **Ao mexer em UI,
consulte o README de lá antes de escolher qualquer valor.** `ui/theme/Tokens.kt` e `Type.kt`
espelham aquelas tabelas um a um; opacidade sempre sai de `Rep.ink(alpha)`. Tela nova não inventa
cor, tamanho nem espaçamento.

Os ícones são desenhados em `Canvas` (`ui/components/RepIcons.kt`) com as coordenadas dos SVGs
originais em viewBox 21×21, não vector drawables.

### Uma porta de dados só

Tudo passa por `domain/RepertorioRepository`. **Nenhuma tela conhece rede ou banco.**

- `LiveRepertorioRepository` é a única implementação ligada em produção.
- `SampleRepertorioRepository` **não é instanciada em lugar nenhum hoje**. O que sobrevive daquele
  arquivo é o objeto `SampleContent`, usado por `SeedContent` como semente e acervo de reserva.

A divisão fundamental: **catálogo vem de fora, diário vem de dentro.** Busca, descoberta, sinopse,
capa e nota da comunidade são Open Library/TMDB (`data/remote/`). Registros, favoritos, estantes,
progresso e meta são Room (`data/local/`). As estatísticas do perfil são **calculadas** a partir do
Room, nunca recebidas prontas.

### Convenções que não são óbvias no código

- **`WorkSnapshot`**: cada registro grava um retrato da obra, não só o id. O diário precisa
  sobreviver a ficar sem rede e a uma obra sair do catálogo.
- **Ids carregam a origem**: `ol:OL123W`, `tmdb:550`. `RemoteCatalog` roteia por esse prefixo.
- **`RemoteCatalog` nunca propaga exceção.** Falha vira lista vazia ou a obra intacta. Estados de
  erro não foram desenhados; até serem, a degradação é silenciosa.
- **DAO é `suspend`, não `Flow`.** Depois de gravar, o ViewModel chama `reload()` do modo atual.
- **`SeedContent` é andaime.** Popula o Room na primeira abertura para o app não abrir em branco.
  Remover antes de publicar, junto com a chamada em `LiveRepertorioRepository.content()`.

### Navegação e fiação

Navegação **dirigida por estado**, sem Navigation Compose: `tab` + `detail` + `sheet` em
`RepertorioUiState` descrevem tudo o que pode estar na tela. Trocar de aba ou de modo fecha o
detalhe. `RepertorioApp.kt` é onde um Navigation Compose entraria, se deep links surgirem.

Injeção **manual** em `data/AppContainer.kt`, alcançada pelo ViewModel via
`RepertorioViewModel.Factory` (que lê `APPLICATION_KEY`). Não há Hilt — o grafo é raso.

## Divergências deliberadas do protótipo

Não "corrija" isto de volta:

- O feed do Diário mostra **os registros do próprio usuário**. Atividade de quem você segue exige
  servidor.
- A linha do perfil é `@usuário · N resenhas`; o "214 seguindo" do desenho é dado social inexistente.
- Média, histograma, sinopse e a seção de resenhas **somem quando não há dado** (a TMDB não expõe
  distribuição por nota; a Open Library expõe).
- A data do cabeçalho vem do relógio do aparelho (`ui/DateLabels.kt`), não do valor fixo do protótipo.
- O aviso de lint `ObsoleteSdkInt` em `mipmap-anydpi-v26` é intencional: tirar o qualificador `-v26`
  quebra o link de recursos.
- `minSdk 26` é obrigatório — a Newsreader só existe como fonte variável e os pesos vêm de
  `FontVariation`, que exige API 26.

## Não desenhado ainda

Carregando, erro e vazio; "+ nova lista" e "adicionar a lista" (botões existem, telas não); criar ou
atualizar progresso; feed social; atribuição visível da TMDB, exigida antes de publicar.

# Preferências

## Estilo de resposta
- Ao trabalhar comigo priorize praticidade e objetividade.
- Não explique conceitos que eu não pedi.
- Português coloquial.

## Git
- Nunca faça commit ou push sem eu pedir.
- Depois de alterações grandes, sugira títulos para o commit.