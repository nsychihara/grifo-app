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

    /**
     * A capa que o Google Books devolve precisa de três ajustes antes de servir:
     *
     * - vem em `http://`, que o Android bloqueia por padrão;
     * - vem com `edge=curl`, que desenha uma dobra de página falsa na arte;
     * - vem em `zoom=1`, minúscula — `zoom=3` é o maior tamanho que respondeu
     *   de forma consistente nos testes.
     */
    fun googleBooks(thumbnail: String?): String {
        if (thumbnail.isNullOrBlank()) return ""
        return thumbnail
            .replaceFirst("http://", "https://")
            .replace("&edge=curl", "")
            .replace("zoom=1", "zoom=3")
    }

    fun movie(posterPath: String?): String =
        if (posterPath.isNullOrBlank()) "" else "https://image.tmdb.org/t/p/w500$posterPath"

    /**
     * Still em paisagem para o hero do detalhe. Em w1280 porque o hero ocupa a
     * largura inteira da tela — w500 chega esticado e borrado.
     */
    fun backdrop(backdropPath: String?): String =
        if (backdropPath.isNullOrBlank()) "" else "https://image.tmdb.org/t/p/w1280$backdropPath"
}
