package com.cinemateca.repertorio.data.remote

import kotlinx.serialization.Serializable
import retrofit2.http.GET
import retrofit2.http.Path
import retrofit2.http.Query

/**
 * Google Books — catálogo de livros.
 *
 * Substituiu a Open Library como fonte do catálogo porque é orientada a edição:
 * `langRestrict=pt` devolve o registro brasileiro direto, com o título e a capa
 * que o leitor daqui reconhece. Na Open Library o título traduzido existia, mas
 * dependia de garimpar a edição certa dentro da obra, e o dado era irregular.
 *
 * A chave entra por interceptor no cliente OkHttp, não em cada método.
 */
interface GoogleBooksApi {

    @GET("volumes")
    suspend fun search(
        @Query("q") query: String,
        @Query("langRestrict") language: String? = PORTUGUESE,
        @Query("maxResults") maxResults: Int = 21,
        @Query("printType") printType: String = "books",
        @Query("country") country: String = COUNTRY,
    ): GbVolumes

    /** O detalhe traz a sinopse inteira; a busca costuma vir com ela cortada. */
    @GET("volumes/{id}")
    suspend fun volume(
        @Path("id") id: String,
        @Query("country") country: String = COUNTRY,
    ): GbVolume

    companion object {
        const val BASE_URL = "https://www.googleapis.com/books/v1/"
        const val PORTUGUESE = "pt"

        /** Sem `country` a API responde 403 em parte dos volumes. */
        const val COUNTRY = "BR"
    }
}

@Serializable
data class GbVolumes(
    val items: List<GbVolume> = emptyList(),
    val totalItems: Int = 0,
)

@Serializable
data class GbVolume(
    val id: String = "",
    val volumeInfo: GbVolumeInfo = GbVolumeInfo(),
) {
    /** ISBN, a ponte até as notas da comunidade na Open Library. */
    val isbn: String?
        get() = volumeInfo.industryIdentifiers.firstOrNull { it.type == "ISBN_13" }?.identifier
            ?: volumeInfo.industryIdentifiers.firstOrNull { it.type == "ISBN_10" }?.identifier
}

@Serializable
data class GbVolumeInfo(
    val title: String = "",
    val subtitle: String? = null,
    val authors: List<String> = emptyList(),
    val publisher: String? = null,
    /** Vem como "2020-03-01", "2020-03" ou só "2020". */
    val publishedDate: String? = null,
    /** Pode conter HTML. */
    val description: String? = null,
    val pageCount: Int? = null,
    val averageRating: Double? = null,
    val ratingsCount: Int? = null,
    val imageLinks: GbImageLinks? = null,
    val industryIdentifiers: List<GbIdentifier> = emptyList(),
    val language: String? = null,
)

@Serializable
data class GbImageLinks(
    val smallThumbnail: String? = null,
    val thumbnail: String? = null,
)

@Serializable
data class GbIdentifier(
    val type: String = "",
    val identifier: String = "",
)
