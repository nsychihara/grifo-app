package com.cinemateca.repertorio.data

/**
 * Monta URLs de capa a partir dos identificadores externos.
 *
 * Livros: Open Library, público e sem chave.
 * Filmes: TMDB, precisa de chave para descobrir o poster_path e exige atribuição.
 * Conferir os termos de uso de cada serviço antes de publicar.
 */
object CoverUrls {

    fun book(isbn: String?): String =
        if (isbn.isNullOrBlank()) "" else "https://covers.openlibrary.org/b/isbn/$isbn-L.jpg"

    /** A busca da Open Library devolve `cover_i`, que é o caminho mais direto. */
    fun byOpenLibraryCoverId(coverId: Int?): String =
        if (coverId == null || coverId <= 0) "" else "https://covers.openlibrary.org/b/id/$coverId-L.jpg"

    fun movie(posterPath: String?): String =
        if (posterPath.isNullOrBlank()) "" else "https://image.tmdb.org/t/p/w500$posterPath"
}
