package com.cinemateca.repertorio.data.remote

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import retrofit2.http.GET
import retrofit2.http.Path
import retrofit2.http.Query

/**
 * TMDB — catálogo de filmes.
 *
 * Precisa de chave (`TMDB_API_KEY` em local.properties) e **exige atribuição**
 * visível no app antes de publicar: "This product uses the TMDB API but is not
 * endorsed or certified by TMDB."
 *
 * A chave entra por interceptor no cliente OkHttp, não em cada método.
 */
interface TmdbApi {

    @GET("search/movie")
    suspend fun search(
        @Query("query") query: String,
        @Query("language") language: String = LANGUAGE,
        @Query("include_adult") includeAdult: Boolean = false,
    ): TmdbPage

    @GET("movie/{id}")
    suspend fun movie(
        @Path("id") id: Int,
        @Query("language") language: String = LANGUAGE,
        @Query("append_to_response") append: String = "credits",
    ): TmdbMovie

    @GET("movie/{id}/recommendations")
    suspend fun recommendations(
        @Path("id") id: Int,
        @Query("language") language: String = LANGUAGE,
    ): TmdbPage

    @GET("trending/movie/week")
    suspend fun trending(@Query("language") language: String = LANGUAGE): TmdbPage

    companion object {
        const val BASE_URL = "https://api.themoviedb.org/3/"
        const val LANGUAGE = "pt-BR"
    }
}

@Serializable
data class TmdbPage(
    val results: List<TmdbMovie> = emptyList(),
)

@Serializable
data class TmdbMovie(
    val id: Int = 0,
    val title: String = "",
    val overview: String = "",
    @SerialName("release_date") val releaseDate: String? = null,
    @SerialName("poster_path") val posterPath: String? = null,
    @SerialName("backdrop_path") val backdropPath: String? = null,
    val runtime: Int? = null,
    @SerialName("vote_average") val voteAverage: Double = 0.0,
    @SerialName("vote_count") val voteCount: Int = 0,
    val credits: TmdbCredits? = null,
) {
    val year: String get() = releaseDate?.take(4).orEmpty()
}

@Serializable
data class TmdbCredits(
    val cast: List<TmdbPerson> = emptyList(),
    val crew: List<TmdbCrew> = emptyList(),
) {
    val director: String
        get() = crew.firstOrNull { it.job == "Director" }?.name.orEmpty()

    /** Os dois primeiros nomes do elenco, como o design mostra na ficha. */
    val leads: List<String>
        get() = cast.take(2).map { it.name }
}

@Serializable
data class TmdbPerson(val name: String = "")

@Serializable
data class TmdbCrew(val name: String = "", val job: String = "")
