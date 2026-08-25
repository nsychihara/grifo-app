package com.cinemateca.repertorio.data

import com.cinemateca.repertorio.domain.DiaryEntry
import com.cinemateca.repertorio.domain.FeedEntry
import com.cinemateca.repertorio.domain.Goal
import com.cinemateca.repertorio.domain.InProgress
import com.cinemateca.repertorio.domain.Mode
import com.cinemateca.repertorio.domain.ModeContent
import com.cinemateca.repertorio.domain.Profile
import com.cinemateca.repertorio.domain.RepertorioRepository
import com.cinemateca.repertorio.domain.Review
import com.cinemateca.repertorio.domain.Shelf
import com.cinemateca.repertorio.domain.Stat
import com.cinemateca.repertorio.domain.Work

/**
 * Dados de exemplo do protótipo, servidos pela porta de [RepertorioRepository].
 *
 * Todo o conteúdo aqui é ilustrativo: veio do handoff de design, para as telas
 * poderem ser construídas e revisadas antes de existir backend. As capas ficam
 * vazias de propósito — o protótipo não inclui arte, e o app cai no placeholder
 * listrado do design. Ligar em dados reais = uma nova implementação da interface.
 */
class SampleRepertorioRepository : RepertorioRepository {

    override suspend fun content(mode: Mode): ModeContent = when (mode) {
        Mode.LIVROS -> LIVROS
        Mode.FILMES -> FILMES
    }

    override suspend fun work(mode: Mode, id: String): Work? =
        catalogo(mode).firstOrNull { it.id == id }

    override suspend fun search(mode: Mode, query: String): List<Work> {
        val termo = query.trim()
        if (termo.isEmpty()) return content(mode).results
        return catalogo(mode).filter {
            it.title.contains(termo, ignoreCase = true) ||
                it.credits.contains(termo, ignoreCase = true)
        }
    }

    /** O acervo de exemplo já vem completo; não há o que completar. */
    override suspend fun details(mode: Mode, work: Work): Work = work

    /** Sem persistência: favoritar não sobrevive à sessão. */
    override suspend fun isFavorite(mode: Mode, workId: String): Boolean = false

    override suspend fun setFavorite(mode: Mode, work: Work, favorite: Boolean) = Unit

    /** Sem persistência ainda: o registro só existe enquanto a sessão dura. */
    override suspend fun save(entry: DiaryEntry) = Unit

    private fun catalogo(mode: Mode) = when (mode) {
        Mode.LIVROS -> CATALOGO_LIVROS
        Mode.FILMES -> CATALOGO_FILMES
    }
}

// --- Constantes compartilhadas ------------------------------------------------

private const val AVERAGE = "4,2"
private const val RATINGS_COUNT = "8,4 mil"

private val DIST_LIVROS = listOf(22, 40, 66, 100, 61)
private val DIST_FILMES = listOf(28, 46, 72, 100, 58)

private val REVIEWS_LIVROS = listOf(
    Review("caio.l", "C", 5.0, "A troca de narradora na segunda parte reorganiza tudo."),
    Review("bia", "B", 4.5, "Li em três dias e passei uma semana sem conseguir começar outro."),
)

private val REVIEWS_FILMES = listOf(
    Review("marina", "M", 4.5, "Passei o dia inteiro pensando naquela pista de dança."),
    Review("tulio", "T", 4.0, "A câmera de vídeo como narrador não confiável. Poucos filmes confiam tanto em quem assiste."),
)

// --- Fábricas -----------------------------------------------------------------

private fun book(
    id: String,
    title: String,
    year: String,
    pages: Int,
    creator: String,
    credits: String,
    synopsis: String,
    creatorShort: String = "",
    isbn: String = "",
) = Work(
    id = id,
    title = title,
    year = year,
    kindLine = "Livro · $year · $pages páginas",
    unitCount = pages,
    creator = creator,
    credits = credits,
    synopsis = synopsis,
    creatorShort = creatorShort,
    coverUrl = CoverUrls.book(isbn),
    average = AVERAGE,
    ratingsCount = RATINGS_COUNT,
    distribution = DIST_LIVROS,
    reviews = REVIEWS_LIVROS,
)

private fun movie(
    id: String,
    title: String,
    year: String,
    minutes: Int,
    creator: String,
    credits: String,
    synopsis: String,
    creatorShort: String = "",
    posterPath: String = "",
) = Work(
    id = id,
    title = title,
    year = year,
    kindLine = "Filme · $year · $minutes min",
    unitCount = minutes,
    creator = creator,
    credits = credits,
    synopsis = synopsis,
    creatorShort = creatorShort,
    coverUrl = CoverUrls.movie(posterPath),
    average = AVERAGE,
    ratingsCount = RATINGS_COUNT,
    distribution = DIST_FILMES,
    reviews = REVIEWS_FILMES,
)

// --- Catálogo de livros -------------------------------------------------------

private val TORTO_ARADO = book(
    id = "torto-arado",
    title = "Torto Arado",
    year = "2019",
    pages = 264,
    creator = "Itamar Vieira Junior",
    creatorShort = "Itamar Vieira Jr",
    credits = "Itamar Vieira Junior · Todavia",
    synopsis = "Duas irmãs encontram uma faca embaixo da cama da avó, e o que acontece em seguida define a vida das duas na Chapada Diamantina.",
)

private val A_VEGETARIANA = book(
    id = "a-vegetariana",
    title = "A Vegetariana",
    year = "2007",
    pages = 184,
    creator = "Han Kang",
    credits = "Han Kang · Todavia",
    synopsis = "Depois de um sonho, Yeong-hye para de comer carne, e a recusa se espalha até dissolver a família inteira.",
)

private val OS_ANOS = book(
    id = "os-anos",
    title = "Os Anos",
    year = "2008",
    pages = 240,
    creator = "Annie Ernaux",
    credits = "Annie Ernaux · Fósforo",
    synopsis = "Uma autobiografia sem primeira pessoa: a memória coletiva de uma geração francesa.",
)

private val OS_DETETIVES_SELVAGENS = book(
    id = "os-detetives-selvagens",
    title = "Os Detetives Selvagens",
    year = "1998",
    pages = 624,
    creator = "Roberto Bolaño",
    credits = "Roberto Bolaño · Companhia das Letras",
    synopsis = "Dois poetas procuram uma escritora desaparecida pelo deserto de Sonora, e o rastro atravessa vinte anos e três continentes.",
)

private val SOLENOIDE = book(
    id = "solenoide",
    title = "Solenoide",
    year = "2015",
    pages = 632,
    creator = "Mircea Cărtărescu",
    creatorShort = "Cărtărescu",
    credits = "Mircea Cărtărescu · Editora 34",
    synopsis = "O diário de um professor de romeno em Bucareste, e os túneis embaixo da cidade.",
)

private val PONCIA_VICENCIO = book(
    id = "poncia-vicencio",
    title = "Ponciá Vicêncio",
    year = "2003",
    pages = 128,
    creator = "Conceição Evaristo",
    credits = "Conceição Evaristo · Pallas",
    synopsis = "Ponciá deixa a roça rumo à cidade e carrega a herança de um bisavô escravizado.",
)

private val O_AVESSO_DA_PELE = book(
    id = "o-avesso-da-pele",
    title = "O Avesso da Pele",
    year = "2020",
    pages = 208,
    creator = "Jeferson Tenório",
    credits = "Jeferson Tenório · Companhia das Letras",
    synopsis = "Um filho reconstrói o pai, professor negro morto pela polícia em Porto Alegre.",
)

private val CATALOGO_LIVROS = listOf(
    TORTO_ARADO,
    A_VEGETARIANA,
    OS_ANOS,
    OS_DETETIVES_SELVAGENS,
    SOLENOIDE,
    PONCIA_VICENCIO,
    O_AVESSO_DA_PELE,
)

// --- Catálogo de filmes -------------------------------------------------------

private val AFTERSUN = movie(
    id = "aftersun",
    title = "Aftersun",
    year = "2022",
    minutes = 102,
    creator = "Charlotte Wells",
    credits = "Charlotte Wells · com Paul Mescal e Frankie Corio",
    synopsis = "Vinte anos depois, Sophie revisita as fitas das férias na Turquia com o pai e tenta reconciliar o homem que conheceu com o homem que ele era.",
)

private val AINDA_ESTOU_AQUI = movie(
    id = "ainda-estou-aqui",
    title = "Ainda Estou Aqui",
    year = "2024",
    minutes = 135,
    creator = "Walter Salles",
    credits = "Walter Salles · com Fernanda Torres",
    synopsis = "Rio de Janeiro, 1971. Eunice Paiva refaz a vida da família depois que o marido é levado por agentes da ditadura.",
)

private val CLOSE = movie(
    id = "close",
    title = "Close",
    year = "2022",
    minutes = 104,
    creator = "Lukas Dhont",
    credits = "Lukas Dhont",
    synopsis = "Dois meninos de treze anos e o que o olhar dos outros faz com uma amizade.",
)

private val PETITE_MAMAN = movie(
    id = "petite-maman",
    title = "Petite Maman",
    year = "2021",
    minutes = 72,
    creator = "Céline Sciamma",
    credits = "Céline Sciamma",
    synopsis = "Nelly encontra uma menina da sua idade construindo uma cabana na floresta.",
)

private val VERAO_DE_85 = movie(
    id = "verao-de-85",
    title = "Verão de 85",
    year = "2020",
    minutes = 100,
    creator = "François Ozon",
    credits = "François Ozon",
    synopsis = "Um verão na Normandia que termina numa promessa impossível.",
)

private val O_FAROL = movie(
    id = "o-farol",
    title = "O Farol",
    year = "2019",
    minutes = 109,
    creator = "Robert Eggers",
    credits = "Robert Eggers",
    synopsis = "Dois faroleiros, uma ilha, e a bebida acabando.",
)

private val BACURAU = movie(
    id = "bacurau",
    title = "Bacurau",
    year = "2019",
    minutes = 131,
    creator = "Kleber Mendonça Filho e Juliano Dornelles",
    creatorShort = "Kleber M. Filho",
    credits = "Kleber Mendonça Filho e Juliano Dornelles",
    synopsis = "Um povoado do sertão some do mapa e recebe visitas armadas.",
)

private val NADA_DE_NOVO_NO_FRONT = movie(
    id = "nada-de-novo-no-front",
    title = "Nada de Novo no Front",
    year = "2022",
    minutes = 148,
    creator = "Edward Berger",
    credits = "Edward Berger",
    synopsis = "Um jovem alemão se alista com entusiasmo e descobre a trincheira.",
)

private val CATALOGO_FILMES = listOf(
    AFTERSUN,
    AINDA_ESTOU_AQUI,
    CLOSE,
    PETITE_MAMAN,
    VERAO_DE_85,
    O_FAROL,
    BACURAU,
    NADA_DE_NOVO_NO_FRONT,
)

// --- Conteúdo por modo --------------------------------------------------------

private val LIVROS = ModeContent(
    mode = Mode.LIVROS,
    feedTitle = "Sua estante",
    searchTitle = "Descobrir livros",
    searchPlaceholder = "Título, autor, editora",
    searchEyebrow = "Porque você leu Torto Arado",
    listsTitle = "Estantes",
    inProgress = listOf(
        InProgress(OS_DETETIVES_SELVAGENS, "Lendo", 0.46f, "pág. 289 de 624"),
        InProgress(SOLENOIDE, "Lendo", 0.12f, "pág. 74 de 632"),
    ),
    feed = listOf(
        FeedEntry(
            id = "caio.l-1",
            user = "caio.l",
            initial = "C",
            whenLabel = "5h",
            work = TORTO_ARADO,
            rating = 5.0,
            text = "A troca de narradora na segunda parte reorganiza tudo o que você achava que tinha entendido.",
        ),
        FeedEntry(
            id = "rafa-2",
            user = "rafa",
            initial = "R",
            whenLabel = "ontem",
            work = A_VEGETARIANA,
            rating = 3.5,
            text = "Estranho do jeito certo. Terminei sem saber se era sobre recusa ou sobre virar planta.",
        ),
        FeedEntry(
            id = "marina-3",
            user = "marina",
            initial = "M",
            whenLabel = "terça",
            work = OS_ANOS,
            rating = 4.5,
            text = "Uma vida contada em terceira pessoa, como se a memória fosse de todo mundo ao mesmo tempo.",
        ),
    ),
    tags = listOf("#brasileiro", "#autoficção", "#lido em 2026", "#menos de 200 pág", "#prêmio Jabuti"),
    results = listOf(TORTO_ARADO, OS_ANOS, SOLENOIDE, A_VEGETARIANA, PONCIA_VICENCIO, O_AVESSO_DA_PELE),
    shelves = listOf(
        Shelf(1, "Domingo devagar", "Nada com mais de 200 páginas.", "24 livros · privada"),
        Shelf(2, "Brasil, século XXI", "O que a literatura daqui fez nos últimos vinte anos.", "41 livros · pública"),
        Shelf(3, "Comecei e parei", "Volto quando tiver paciência.", "9 livros · privada"),
    ),
    profile = Profile(
        name = "Ana Luiza linda perfeita",
        handle = "@luizalivross · 214 seguindo",
        initials = "AL",
        stats = listOf(
            Stat("38", "Lidos em 2026"),
            Stat("11.482", "Páginas"),
            Stat("27", "Resenhas"),
        ),
        distribution = DIST_LIVROS,
        goal = Goal(
            title = "Meta de leitura 2026",
            counter = "38 / 52 livros",
            progress = 0.73f,
            note = "Você está 4 livros à frente do ritmo necessário.",
        ),
    ),
    moods = listOf("reli", "audiolivro", "abandonei", "favorito"),
    defaultWork = TORTO_ARADO,
)

private val FILMES = ModeContent(
    mode = Mode.FILMES,
    feedTitle = "Sua sessão",
    searchTitle = "Descobrir filmes",
    searchPlaceholder = "Título, diretor, elenco",
    searchEyebrow = "Porque você gostou de Aftersun",
    listsTitle = "Sessões",
    inProgress = listOf(
        InProgress(NADA_DE_NOVO_NO_FRONT, "Assistindo", 0.22f, "parou em 31 min"),
        InProgress(O_FAROL, "Assistindo", 0.58f, "parou em 63 min"),
    ),
    feed = listOf(
        FeedEntry(
            id = "marina-4",
            user = "marina",
            initial = "M",
            whenLabel = "2h",
            work = AFTERSUN,
            rating = 4.5,
            text = "Passei o dia inteiro pensando naquela pista de dança. Um filme sobre o que a memória não consegue guardar.",
        ),
        FeedEntry(
            id = "bia-5",
            user = "bia",
            initial = "B",
            whenLabel = "ontem",
            work = AINDA_ESTOU_AQUI,
            rating = 5.0,
            text = "Fernanda Torres sustenta o filme com o queixo erguido. Chorei no cartão de Natal.",
        ),
        FeedEntry(
            id = "tulio-6",
            user = "tulio",
            initial = "T",
            whenLabel = "ontem",
            work = CLOSE,
            rating = 4.0,
            text = "Treze anos é a idade em que o olhar dos outros começa a pesar mais que o próprio.",
        ),
    ),
    tags = listOf("#coming-of-age", "#cinema brasileiro", "#memória", "#visto no cinema", "#menos de 100 min"),
    results = listOf(PETITE_MAMAN, VERAO_DE_85, CLOSE, O_FAROL, BACURAU, AINDA_ESTOU_AQUI),
    shelves = listOf(
        Shelf(4, "Vi no cinema em 2026", "Só o que passou em tela grande.", "19 filmes · pública"),
        Shelf(5, "Adaptações que sobreviveram", "A versão filmada acrescenta algo em vez de resumir.", "18 filmes · pública"),
        Shelf(6, "Sessão da madrugada", "Para quando o sono não vem.", "32 filmes · privada"),
    ),
    profile = Profile(
        name = "Ana Luiza linda perfeita",
        handle = "@luizalivross · 214 seguindo",
        initials = "AL",
        stats = listOf(
            Stat("142", "Vistos em 2026"),
            Stat("246h", "Em tela"),
            Stat("34", "Resenhas"),
        ),
        distribution = DIST_FILMES,
        goal = Goal(
            title = "Meta de 2026",
            counter = "142 / 200 filmes",
            progress = 0.71f,
            note = "Ritmo de 2,7 filmes por semana desde janeiro.",
        ),
    ),
    moods = listOf("revi", "no cinema", "abandonei", "favorito"),
    defaultWork = AFTERSUN,
)

/**
 * Acesso ao conteudo de exemplo de fora deste arquivo — usado pela semente do
 * banco local e como acervo de reserva quando o catalogo remoto nao responde.
 */
object SampleContent {

    fun of(mode: Mode): ModeContent = when (mode) {
        Mode.LIVROS -> LIVROS
        Mode.FILMES -> FILMES
    }

    fun catalog(mode: Mode): List<Work> = when (mode) {
        Mode.LIVROS -> CATALOGO_LIVROS
        Mode.FILMES -> CATALOGO_FILMES
    }
}
