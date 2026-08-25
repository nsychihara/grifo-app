package com.cinemateca.repertorio.domain

/**
 * Única porta de dados do app.
 *
 * Duas implementações: [com.cinemateca.repertorio.data.SampleRepertorioRepository],
 * com o conteúdo do protótipo em memória (útil para preview e teste), e
 * [com.cinemateca.repertorio.data.LiveRepertorioRepository], que é a de verdade —
 * catálogo na Open Library / TMDB e o diário do usuário em Room.
 */
interface RepertorioRepository {

    /** Conteúdo completo de um modo: feed, busca, listas e perfil. */
    suspend fun content(mode: Mode): ModeContent

    /** Uma obra por id, para abrir o detalhe a partir de um link ou deep link. */
    suspend fun work(mode: Mode, id: String): Work?

    /**
     * Completa a obra com o que só o detalhe usa (sinopse, média, distribuição).
     * A lista já traz o suficiente para a grade; isto custa rede, então só roda
     * quando o detalhe abre. Nunca lança: em caso de falha devolve [work].
     */
    suspend fun details(mode: Mode, work: Work): Work

    /** Busca por título, autor/diretor, editora/elenco. */
    suspend fun search(mode: Mode, query: String): List<Work>

    /** Grava um registro no diário. */
    suspend fun save(entry: DiaryEntry)

    suspend fun isFavorite(mode: Mode, workId: String): Boolean

    suspend fun setFavorite(mode: Mode, work: Work, favorite: Boolean)
}
