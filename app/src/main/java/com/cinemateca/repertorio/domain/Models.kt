package com.cinemateca.repertorio.domain

/** Os dois modos independentes do app. Troca de modo reseta o detalhe aberto. */
enum class Mode(val label: String) {
    LIVROS("Livros"),
    FILMES("Filmes"),
}

/** Os quatro destinos com tela propria. O quinto (Registrar) abre a bottom sheet. */
enum class Tab {
    FEED,
    SEARCH,
    LISTS,
    PROFILE,
}

/** Uma obra: livro ou filme. O vocabulario muda, a forma nao. */
data class Work(
    val id: String,
    val title: String,
    val year: String,
    /** Linha de tipo: "Livro · 2019 · 264 paginas" / "Filme · 2022 · 102 min". */
    val kindLine: String,
    /** Autor ou diretor, sozinho. Aparece ao lado das estrelas no feed. */
    val creator: String,
    /** Linha completa do detalhe: "Itamar Vieira Junior · Todavia". */
    val credits: String,
    val synopsis: String,
    /** Versao curta do credito, para a grade de busca. Vazio cai em [creator]. */
    val creatorShort: String = "",
    /**
     * Paginas (livros) ou minutos (filmes). E o que as estatisticas do perfil
     * somam para chegar em "11.482 Paginas" / "246h Em tela".
     */
    val unitCount: Int = 0,
    /** Capa/poster, retrato 2:3. Vazio cai no placeholder listrado do design. */
    val coverUrl: String = "",
    /**
     * Imagem paisagem para o hero do detalhe (o "still" do handoff). So a TMDB
     * tem; livros ficam sem, e o hero cai no poster sem cortar.
     */
    val backdropUrl: String = "",
    val average: String = "",
    val ratingsCount: String = "",
    /** Distribuicao de notas 1..5, em porcentagem da barra mais alta. */
    val distribution: List<Int> = emptyList(),
    val reviews: List<Review> = emptyList(),
)

data class Review(
    val user: String,
    val initial: String,
    val rating: Double,
    val text: String,
)

/** Card "em andamento": lendo ou assistindo. */
data class InProgress(
    val work: Work,
    /** "Lendo" / "Assistindo". */
    val kindLabel: String,
    val progress: Float,
    /** "pag. 289 de 624" / "parou em 31 min". */
    val note: String,
)

/** Item do feed de atividade. */
data class FeedEntry(
    /** Id do registro no diario: chave estavel da lista. */
    val id: String,
    val user: String,
    val initial: String,
    val whenLabel: String,
    val work: Work,
    val rating: Double,
    val text: String,
)

data class Shelf(
    val id: Long,
    val name: String,
    val description: String,
    /** "24 livros · privada". */
    val meta: String,
    val coverCount: Int = 5,
)

data class Stat(val value: String, val label: String)

data class Goal(
    val title: String,
    val counter: String,
    val progress: Float,
    val note: String,
)

data class Profile(
    val name: String,
    val handle: String,
    val initials: String,
    val stats: List<Stat>,
    val distribution: List<Int>,
    val goal: Goal,
)

/** Tudo o que as telas de um modo precisam. */
data class ModeContent(
    val mode: Mode,
    val feedTitle: String,
    val searchTitle: String,
    val searchPlaceholder: String,
    val searchEyebrow: String,
    val listsTitle: String,
    val inProgress: List<InProgress>,
    val feed: List<FeedEntry>,
    val tags: List<String>,
    val results: List<Work>,
    val shelves: List<Shelf>,
    val profile: Profile,
    /** Chips de contexto da sheet: reli/audiolivro/... ou revi/no cinema/... */
    val moods: List<String>,
    /** Obra assumida quando a sheet abre pelo FAB, sem detalhe aberto. */
    val defaultWork: Work,
)

/** O que o usuario registra na bottom sheet. */
data class DiaryEntry(
    val mode: Mode,
    /** A obra inteira, nao so o id: o registro guarda um retrato dela. */
    val work: Work,
    /** 0 = salvo sem nota. */
    val rating: Int,
    val review: String,
    val mood: String?,
)
