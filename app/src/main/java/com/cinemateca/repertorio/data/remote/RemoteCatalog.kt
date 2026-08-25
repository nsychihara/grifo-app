package com.cinemateca.repertorio.data.remote

import android.util.Log
import com.cinemateca.repertorio.data.CoverUrls
import com.cinemateca.repertorio.data.Formats
import com.cinemateca.repertorio.domain.Mode
import com.cinemateca.repertorio.domain.Work

/**
 * O catálogo de fora, com uma cara só para as duas fontes.
 *
 * Regra de falha: **nada aqui propaga exceção**. Sem rede, sem chave da TMDB ou
 * com o serviço fora do ar, a busca devolve lista vazia e o detalhe devolve a
 * obra como estava. O handoff não desenhou estados de erro; até desenhar, a
 * degradação silenciosa é melhor que um crash.
 */
class RemoteCatalog(
    private val openLibrary: OpenLibraryApi,
    private val tmdb: TmdbApi,
    private val tmdbEnabled: Boolean,
) {

    suspend fun search(mode: Mode, query: String): List<Work> = runCatching {
        when (mode) {
            Mode.LIVROS -> openLibrary.search(query).docs.map { it.toWork() }
            Mode.FILMES -> if (!tmdbEnabled) emptyList() else tmdb.search(query).results.map { it.toWork() }
        }
    }.onFailure { Log.w(TAG, "busca falhou para $mode/$query", it) }.getOrDefault(emptyList())

    /** Recomendações a partir de uma obra semente; sem semente, o que está em alta. */
    suspend fun discover(mode: Mode, seed: Work?): List<Work> = runCatching {
        when (mode) {
            Mode.LIVROS -> {
                val query = seed?.creator?.takeIf { it.isNotBlank() }?.let { "author:\"$it\"" }
                    ?: "subject:brazilian_literature"
                openLibrary.search(query).docs.map { it.toWork() }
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
    }.onFailure { Log.w(TAG, "descoberta falhou para $mode", it) }.getOrDefault(emptyList())

    /**
     * Completa a obra com o que só o detalhe precisa: sinopse, ficha técnica,
     * média e distribuição de notas. Se falhar, devolve [work] intacta.
     */
    suspend fun details(mode: Mode, work: Work): Work = runCatching {
        when (mode) {
            Mode.LIVROS -> {
                val id = work.openLibraryId ?: return@runCatching work
                val synopsis = runCatching { openLibrary.work(id).text }.getOrDefault("")
                val ratings = runCatching { openLibrary.ratings(id) }.getOrNull()
                val counts = ratings?.counts.orEmpty()
                    .mapNotNull { (key, value) -> key.toIntOrNull()?.let { it to value } }
                    .toMap()

                work.copy(
                    synopsis = synopsis.ifBlank { work.synopsis },
                    average = ratings?.summary?.average?.let { Formats.average(it) }.orEmpty(),
                    ratingsCount = ratings?.summary?.count?.let { Formats.compactCount(it) }.orEmpty(),
                    distribution = Formats.distribution(counts),
                )
            }

            Mode.FILMES -> {
                val id = work.tmdbId ?: return@runCatching work
                if (!tmdbEnabled) return@runCatching work
                tmdb.movie(id).toWork().let { full ->
                    // A busca não traz runtime nem elenco; o detalhe traz.
                    if (full.title.isBlank()) work else full
                }
            }
        }
    }.onFailure { Log.w(TAG, "detalhe falhou para ${work.id}", it) }.getOrDefault(work)

    private companion object {
        const val TAG = "RemoteCatalog"
    }
}

// --- Identificadores -----------------------------------------------------------

/**
 * Os ids carregam a origem: "ol:OL123W" e "tmdb:550". Assim uma obra gravada no
 * diário sabe de onde voltar a buscar, e ids locais (do acervo semente) não
 * colidem com os remotos.
 */
private const val OL_PREFIX = "ol:"
private const val TMDB_PREFIX = "tmdb:"

val Work.openLibraryId: String?
    get() = if (id.startsWith(OL_PREFIX)) id.removePrefix(OL_PREFIX) else null

val Work.tmdbId: Int?
    get() = if (id.startsWith(TMDB_PREFIX)) id.removePrefix(TMDB_PREFIX).toIntOrNull() else null

// --- Mapeamento ----------------------------------------------------------------

private fun OlDoc.toWork(): Work {
    val year = firstPublishYear?.toString().orEmpty()
    val author = authorName.firstOrNull().orEmpty()
    val pages = pages ?: 0
    val publisher = publisher.firstOrNull().orEmpty()

    return Work(
        id = OL_PREFIX + key.substringAfterLast('/'),
        title = title,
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
        synopsis = "",
        unitCount = pages,
        coverUrl = CoverUrls.byOpenLibraryCoverId(coverId),
    )
}

private fun TmdbMovie.toWork(): Work {
    val director = credits?.director.orEmpty()
    val leads = credits?.leads.orEmpty()
    val minutes = runtime ?: 0

    return Work(
        id = TMDB_PREFIX + id,
        title = title,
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
        // A TMDB avalia de 0 a 10; o app mostra de 0 a 5.
        average = if (voteCount > 0) Formats.average(voteAverage / 2.0) else "",
        ratingsCount = if (voteCount > 0) Formats.compactCount(voteCount) else "",
        // A TMDB não expõe a distribuição por nota, só a média.
        distribution = emptyList(),
    )
}
