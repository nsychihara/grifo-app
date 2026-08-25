package com.cinemateca.repertorio.data.local

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.Query
import androidx.room.Upsert
import com.cinemateca.repertorio.domain.Mode

/** Quantos registros existem por nota — alimenta o histograma do perfil. */
data class RatingCount(val rating: Int, val total: Int)

/**
 * Tudo o que é do usuário mora aqui: diário, favoritos, estantes, progresso e meta.
 * O catálogo (títulos, capas, sinopses) vem de fora — ver `data/remote`.
 *
 * As consultas são `suspend` em vez de `Flow` porque o repositório expõe uma
 * leitura de uma vez só; depois de gravar, o ViewModel recarrega o modo.
 */
@Dao
interface RepertorioDao {

    // --- Diário ---------------------------------------------------------------

    @Insert
    suspend fun insertEntry(entry: DiaryEntryEntity): Long

    @Query("SELECT * FROM diary_entries WHERE mode = :mode ORDER BY loggedAt DESC LIMIT :limit")
    suspend fun recentEntries(mode: Mode, limit: Int): List<DiaryEntryEntity>

    @Query("SELECT COUNT(*) FROM diary_entries WHERE mode = :mode AND loggedAt >= :since")
    suspend fun countSince(mode: Mode, since: Long): Int

    @Query("SELECT COALESCE(SUM(unitCount), 0) FROM diary_entries WHERE mode = :mode AND loggedAt >= :since")
    suspend fun unitsSince(mode: Mode, since: Long): Int

    @Query("SELECT COUNT(*) FROM diary_entries WHERE mode = :mode AND TRIM(review) != ''")
    suspend fun reviewCount(mode: Mode): Int

    @Query("SELECT rating, COUNT(*) AS total FROM diary_entries WHERE mode = :mode AND rating > 0 GROUP BY rating")
    suspend fun ratingCounts(mode: Mode): List<RatingCount>

    @Query("SELECT COUNT(*) FROM diary_entries")
    suspend fun totalEntries(): Int

    // --- Em andamento ---------------------------------------------------------

    @Query("SELECT * FROM progress WHERE mode = :mode ORDER BY updatedAt DESC LIMIT :limit")
    suspend fun inProgress(mode: Mode, limit: Int): List<ProgressEntity>

    @Upsert
    suspend fun upsertProgress(progress: ProgressEntity)

    @Query("DELETE FROM progress WHERE mode = :mode AND workId = :workId")
    suspend fun clearProgress(mode: Mode, workId: String)

    // --- Favoritos ------------------------------------------------------------

    @Query("SELECT EXISTS(SELECT 1 FROM favorites WHERE mode = :mode AND workId = :workId)")
    suspend fun isFavorite(mode: Mode, workId: String): Boolean

    @Upsert
    suspend fun addFavorite(favorite: FavoriteEntity)

    @Query("DELETE FROM favorites WHERE mode = :mode AND workId = :workId")
    suspend fun removeFavorite(mode: Mode, workId: String)

    // --- Estantes / sessões ---------------------------------------------------

    @Query("SELECT * FROM shelves WHERE mode = :mode ORDER BY id")
    suspend fun shelves(mode: Mode): List<ShelfEntity>

    @Insert
    suspend fun insertShelf(shelf: ShelfEntity): Long

    @Query("SELECT COUNT(*) FROM shelf_items WHERE shelfId = :shelfId")
    suspend fun shelfItemCount(shelfId: Long): Int

    @Query("SELECT * FROM shelf_items WHERE shelfId = :shelfId ORDER BY addedAt DESC LIMIT :limit")
    suspend fun shelfItems(shelfId: Long, limit: Int): List<ShelfItemEntity>

    @Upsert
    suspend fun upsertShelfItem(item: ShelfItemEntity)

    // --- Meta anual -----------------------------------------------------------

    @Query("SELECT * FROM goals WHERE mode = :mode")
    suspend fun goal(mode: Mode): GoalEntity?

    @Upsert
    suspend fun upsertGoal(goal: GoalEntity)
}
