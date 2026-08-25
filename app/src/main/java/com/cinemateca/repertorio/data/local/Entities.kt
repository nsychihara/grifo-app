package com.cinemateca.repertorio.data.local

import androidx.room.Embedded
import androidx.room.Entity
import androidx.room.PrimaryKey
import com.cinemateca.repertorio.domain.Mode
import com.cinemateca.repertorio.domain.Work

/**
 * Uma cópia dos campos da obra, gravada junto de cada registro local.
 *
 * O catálogo mora em serviços de terceiros (Open Library, TMDB), mas o diário é
 * do usuário: uma obra que saiu do ar, ou uma busca sem rede, não pode apagar o
 * que ele escreveu. Por isso o snapshot, em vez de só guardar o id e refazer a
 * chamada toda vez.
 */
data class WorkSnapshot(
    val workId: String,
    val title: String,
    val year: String,
    val kindLine: String,
    val creator: String,
    val credits: String,
    val synopsis: String,
    val creatorShort: String,
    val unitCount: Int,
    val coverUrl: String,
) {
    fun toWork(): Work = Work(
        id = workId,
        title = title,
        year = year,
        kindLine = kindLine,
        creator = creator,
        credits = credits,
        synopsis = synopsis,
        creatorShort = creatorShort,
        unitCount = unitCount,
        coverUrl = coverUrl,
    )

    companion object {
        fun of(work: Work) = WorkSnapshot(
            workId = work.id,
            title = work.title,
            year = work.year,
            kindLine = work.kindLine,
            creator = work.creator,
            credits = work.credits,
            synopsis = work.synopsis,
            creatorShort = work.creatorShort,
            unitCount = work.unitCount,
            coverUrl = work.coverUrl,
        )
    }
}

/** Um registro no diário: o que a bottom sheet grava. */
@Entity(tableName = "diary_entries")
data class DiaryEntryEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val mode: Mode,
    @Embedded val work: WorkSnapshot,
    /** 0 = salvo sem nota. */
    val rating: Int,
    val review: String,
    val mood: String?,
    val loggedAt: Long,
)

/** Lendo / assistindo: alimenta os cards "em andamento" do Diário. */
@Entity(tableName = "progress", primaryKeys = ["mode", "workId"])
data class ProgressEntity(
    val mode: Mode,
    @Embedded val work: WorkSnapshot,
    val progress: Float,
    /** "pág. 289 de 624" / "parou em 31 min". */
    val note: String,
    val updatedAt: Long,
)

/** Favorito marcado na tela de detalhe. */
@Entity(tableName = "favorites", primaryKeys = ["mode", "workId"])
data class FavoriteEntity(
    val mode: Mode,
    val workId: String,
    val markedAt: Long,
)

/** Estante (livros) ou sessão (filmes). */
@Entity(tableName = "shelves")
data class ShelfEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val mode: Mode,
    val name: String,
    val description: String,
    val isPrivate: Boolean,
)

@Entity(tableName = "shelf_items", primaryKeys = ["shelfId", "workId"])
data class ShelfItemEntity(
    val shelfId: Long,
    @Embedded val work: WorkSnapshot,
    val addedAt: Long,
)

/** Meta anual, uma por modo. */
@Entity(tableName = "goals")
data class GoalEntity(
    @PrimaryKey val mode: Mode,
    val year: Int,
    val target: Int,
)
