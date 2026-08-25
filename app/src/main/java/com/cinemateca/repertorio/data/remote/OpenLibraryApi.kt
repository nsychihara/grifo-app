package com.cinemateca.repertorio.data.remote

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import retrofit2.http.GET
import retrofit2.http.Path
import retrofit2.http.Query

/**
 * Open Library — catálogo de livros. Público, sem chave.
 *
 * A busca já devolve o suficiente para a grade; sinopse e notas custam uma
 * chamada a mais cada, feitas só quando o detalhe abre.
 */
interface OpenLibraryApi {

    @GET("search.json")
    suspend fun search(
        @Query("q") query: String,
        @Query("limit") limit: Int = 21,
        @Query("fields") fields: String = SEARCH_FIELDS,
    ): OlSearchResponse

    /** `key` vem como "/works/OL123W"; passar só o "OL123W". */
    @GET("works/{id}.json")
    suspend fun work(@Path("id") id: String): OlWorkResponse

    @GET("works/{id}/ratings.json")
    suspend fun ratings(@Path("id") id: String): OlRatingsResponse

    companion object {
        const val BASE_URL = "https://openlibrary.org/"
        const val SEARCH_FIELDS =
            "key,title,author_name,first_publish_year,cover_i,number_of_pages_median,publisher"
    }
}

@Serializable
data class OlSearchResponse(
    val docs: List<OlDoc> = emptyList(),
)

@Serializable
data class OlDoc(
    val key: String = "",
    val title: String = "",
    @SerialName("author_name") val authorName: List<String> = emptyList(),
    @SerialName("first_publish_year") val firstPublishYear: Int? = null,
    @SerialName("cover_i") val coverId: Int? = null,
    @SerialName("number_of_pages_median") val pages: Int? = null,
    val publisher: List<String> = emptyList(),
)

@Serializable
data class OlWorkResponse(
    /**
     * A Open Library devolve `description` ora como string, ora como
     * `{"type": "/type/text", "value": "..."}`. Por isso o campo cru.
     */
    val description: JsonElement? = null,
) {
    val text: String
        get() = when (val d = description) {
            is JsonPrimitive -> d.content
            is JsonObject -> (d["value"] as? JsonPrimitive)?.content.orEmpty()
            else -> ""
        }
}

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
