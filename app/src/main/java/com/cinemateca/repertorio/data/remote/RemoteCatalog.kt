package com.cinemateca.repertorio.data.remote

import android.util.Log
import com.cinemateca.repertorio.data.CoverUrls
import com.cinemateca.repertorio.data.Formats
import com.cinemateca.repertorio.domain.Mode
import com.cinemateca.repertorio.domain.Work
import kotlinx.coroutines.CancellationException

/**
 * O catálogo de fora, com uma cara só para as fontes.
 *
 * - **Livros**: Google Books, em português. A Open Library entra só no detalhe,
 *   para a distribuição por nota — que é dado que o Google Books não expõe.
 * - **Filmes**: TMDB.
 *
 * Regra de falha: **nada aqui propaga exceção**. Sem rede, sem chave ou com o
 * serviço fora do ar, a busca devolve lista vazia e o detalhe devolve a obra como
 * estava. O handoff não desenhou estados de erro; até desenhar, a degradação é
 * silenciosa.
 */
class RemoteCatalog(
    private val googleBooks: GoogleBooksApi,
    private val openLibrary: OpenLibraryApi,
    private val tmdb: TmdbApi,
    private val googleBooksEnabled: Boolean,
    private val tmdbEnabled: Boolean,
) {

    suspend fun search(mode: Mode, query: String): List<Work> = runCatching {
        when (mode) {
            Mode.LIVROS -> books(query)
            Mode.FILMES -> if (!tmdbEnabled) emptyList() else tmdb.search(query).results.map { it.toWork() }
        }
    }.orLogged("busca falhou para $mode/$query", emptyList())

    /** Recomendações a partir de uma obra semente; sem semente, o que está em alta. */
    suspend fun discover(mode: Mode, seed: Work?): List<Work> = runCatching {
        when (mode) {
            Mode.LIVROS -> {
                val query = seed?.creator?.takeIf { it.isNotBlank() }?.let { "inauthor:\"$it\"" }
                    ?: "subject:\"Ficção brasileira\""
                books(query)
            }

            Mode.FILMES -> {
                if (!tmdbEnabled) return@runCatching emptyList()
                val seedId = seed?.tmdbId
                if (seedId != null) {
                    tmdb.recommendations(seedId).results.map { it.toWork() }
                } else {
                    tmdb.trending().results.map { it.toWork() }
                }
            }
        }
    }.orLogged("descoberta falhou para $mode", emptyList())

    /**
     * Completa a obra com o que só o detalhe precisa: sinopse inteira, ficha
     * técnica, média e distribuição de notas. Se falhar, devolve [work] intacta.
     */
    suspend fun details(mode: Mode, work: Work): Work = runCatching {
        when (mode) {
            Mode.LIVROS -> {
                val id = work.googleBooksId ?: return@runCatching work
                if (!googleBooksEnabled) return@runCatching work

                val volume = googleBooks.volume(id)
                val completo = volume.toWork()
                val comunidade = communityRatings(volume)

                completo.copy(
                    // A nota da Open Library manda quando existe: tem muito mais
                    // votos que a do Google Books, e traz a distribuição junto.
                    average = comunidade?.average ?: completo.average,
                    ratingsCount = comunidade?.count ?: completo.ratingsCount,
                    distribution = comunidade?.distribution.orEmpty(),
                )
            }

            Mode.FILMES -> {
                val id = work.tmdbId ?: return@runCatching work
                if (!tmdbEnabled) return@runCatching work
                tmdb.movie(id).toWork().let { full -> if (full.title.isBlank()) work else full }
            }
        }
    }.orLogged("detalhe falhou para ${work.id}", work)

    /**
     * Busca em português; se nada aparecer, repete sem restrição de idioma —
     * melhor achar o livro em inglês do que não achar.
     */
    private suspend fun books(query: String): List<Work> {
        if (!googleBooksEnabled) return emptyList()
        val emPortugues = googleBooks.search(query).items
        val items = emPortugues.ifEmpty { googleBooks.search(query, language = null).items }
        return items.map { it.toWork() }
    }

    private data class CommunityRatings(
        val average: String,
        val count: String,
        val distribution: List<Int>,
    )

    /** ISBN → obra na Open Library → notas. Best-effort: nulo se qualquer elo faltar. */
    private suspend fun communityRatings(volume: GbVolume): CommunityRatings? = runCatching {
        val isbn = volume.isbn ?: return@runCatching null
        val workId = openLibrary.edition(isbn).workId ?: return@runCatching null

        val ratings = openLibrary.ratings(workId)
        val summary = ratings.summary ?: return@runCatching null

        // Obra sem nenhuma nota volta com `average: 0, count: 0` em vez de nulo —
        // exibir isso daria um "0,0 · MÉDIA · 0" que parece nota péssima, não ausência.
        val total = summary.count ?: 0
        val average = summary.average ?: 0.0
        if (total <= 0 || average <= 0.0) return@runCatching null

        val counts = ratings.counts
            .mapNotNull { (nota, quantas) -> nota.toIntOrNull()?.let { it to quantas } }
            .toMap()

        CommunityRatings(
            average = Formats.average(average),
            count = Formats.compactCount(total),
            distribution = Formats.distribution(counts),
        )
    }.orLogged("notas da comunidade falharam", null)

    /**
     * `runCatching` captura `Throwable`, o que inclui a `CancellationException`
     * que o debounce da busca dispara a cada tecla. Engoli-la quebra o
     * cancelamento de corrotina e enche o log de falha que não é falha.
     */
    private fun <T> Result<T>.orLogged(message: String, fallback: T): T =
        onFailure { erro ->
            if (erro is CancellationException) throw erro
            Log.w(TAG, message, erro)
        }.getOrDefault(fallback)

    private companion object {
        const val TAG = "RemoteCatalog"
    }
}

// --- Identificadores -----------------------------------------------------------

/**
 * Os ids carregam a origem: "gb:A3bNDwAAQBAJ" e "tmdb:550". Assim uma obra gravada
 * no diário sabe de onde voltar a buscar, e ids locais (do acervo semente) não
 * colidem com os remotos.
 */
private const val GB_PREFIX = "gb:"
private const val TMDB_PREFIX = "tmdb:"

val Work.googleBooksId: String?
    get() = if (id.startsWith(GB_PREFIX)) id.removePrefix(GB_PREFIX) else null

val Work.tmdbId: Int?
    get() = if (id.startsWith(TMDB_PREFIX)) id.removePrefix(TMDB_PREFIX).toIntOrNull() else null

// --- Mapeamento ----------------------------------------------------------------

/**
 * Apara o ponto final que sobra em muitos títulos de catálogo
 * ("Os crimes da rua morgue." → "Os crimes da rua morgue").
 *
 * Só um ponto solto no fim: reticências são intencionais e ficam,
 * e nada mais do título é reescrito — o dado é do catálogo, não nosso.
 */
private fun String.tidyTitle(): String {
    val limpo = trim()
    if (limpo.endsWith("...")) return limpo
    return limpo.removeSuffix(".").trim()
}

private val HTML_TAG = Regex("<[^>]*>")
private val WHITESPACE = Regex("\\s+")

/** As sinopses do Google Books vêm com HTML no meio. */
private fun String.stripHtml(): String = HTML_TAG.replace(this, " ")
    .replace("&nbsp;", " ")
    .replace("&amp;", "&")
    .replace("&quot;", "\"")
    .replace("&#39;", "'")
    .replace("&lt;", "<")
    .replace("&gt;", ">")
    .replace(WHITESPACE, " ")
    .trim()

private fun GbVolume.toWork(): Work {
    val info = volumeInfo
    val year = info.publishedDate?.take(4).orEmpty()
    val author = info.authors.firstOrNull().orEmpty()
    val pages = info.pageCount ?: 0
    val publisher = info.publisher?.trim().orEmpty()

    return Work(
        id = GB_PREFIX + id,
        title = info.title.tidyTitle(),
        year = year,
        kindLine = listOfNotNull(
            "Livro",
            year.takeIf { it.isNotBlank() },
            pages.takeIf { it > 0 }?.let { "$it páginas" },
        ).joinToString(" · "),
        creator = author,
        credits = listOfNotNull(
            author.takeIf { it.isNotBlank() },
            publisher.takeIf { it.isNotBlank() },
        ).joinToString(" · "),
        synopsis = info.description?.stripHtml().orEmpty(),
        unitCount = pages,
        coverUrl = CoverUrls.googleBooks(info.imageLinks?.thumbnail),
        average = info.averageRating?.let { Formats.average(it) }.orEmpty(),
        ratingsCount = info.ratingsCount?.takeIf { it > 0 }?.let { Formats.compactCount(it) }.orEmpty(),
        // O Google Books não expõe distribuição por nota; ela vem da Open Library
        // no detalhe, quando o ISBN resolve.
        distribution = emptyList(),
    )
}

private fun TmdbMovie.toWork(): Work {
    val director = credits?.director.orEmpty()
    val leads = credits?.leads.orEmpty()
    val minutes = runtime ?: 0

    return Work(
        id = TMDB_PREFIX + id,
        title = title.tidyTitle(),
        year = year,
        kindLine = listOfNotNull(
            "Filme",
            year.takeIf { it.isNotBlank() },
            minutes.takeIf { it > 0 }?.let { "$it min" },
        ).joinToString(" · "),
        creator = director,
        credits = listOfNotNull(
            director.takeIf { it.isNotBlank() },
            leads.takeIf { it.isNotEmpty() }?.let { "com ${it.joinToString(" e ")}" },
        ).joinToString(" · "),
        synopsis = overview,
        unitCount = minutes,
        coverUrl = CoverUrls.movie(posterPath),
        backdropUrl = CoverUrls.backdrop(backdropPath),
        // A TMDB avalia de 0 a 10; o app mostra de 0 a 5.
        average = if (voteCount > 0) Formats.average(voteAverage / 2.0) else "",
        ratingsCount = if (voteCount > 0) Formats.compactCount(voteCount) else "",
        // A TMDB não expõe a distribuição por nota, só a média.
        distribution = emptyList(),
    )
}
