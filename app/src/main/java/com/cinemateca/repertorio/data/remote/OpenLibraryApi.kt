package com.cinemateca.repertorio.data.remote

import kotlinx.serialization.Serializable
import retrofit2.http.GET
import retrofit2.http.Path

/**
 * Open Library — só as notas da comunidade.
 *
 * O catálogo de livros passou para o Google Books, mas a Open Library continua
 * sendo a única das duas que expõe **distribuição por nota**, e é dela que sai o
 * histograma do detalhe. O caminho é ISBN → obra → notas.
 *
 * Pública, sem chave.
 */
interface OpenLibraryApi {

    /** Resolve um ISBN até a edição, que aponta para a obra. Segue redirecionamento. */
    @GET("isbn/{isbn}.json")
    suspend fun edition(@Path("isbn") isbn: String): OlEdition

    @GET("works/{id}/ratings.json")
    suspend fun ratings(@Path("id") id: String): OlRatingsResponse

    companion object {
        const val BASE_URL = "https://openlibrary.org/"
    }
}

@Serializable
data class OlEdition(
    val works: List<OlWorkRef> = emptyList(),
) {
    /** "/works/OL1168083W" vira "OL1168083W". */
    val workId: String?
        get() = works.firstOrNull()?.key?.substringAfterLast('/')?.takeIf { it.isNotBlank() }
}

@Serializable
data class OlWorkRef(val key: String = "")

@Serializable
data class OlRatingsResponse(
    val summary: OlRatingSummary? = null,
    /** Contagem por nota, com as chaves "1".."5". */
    val counts: Map<String, Int> = emptyMap(),
)

@Serializable
data class OlRatingSummary(
    val average: Double? = null,
    val count: Int? = null,
)
