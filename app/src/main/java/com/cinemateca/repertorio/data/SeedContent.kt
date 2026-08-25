package com.cinemateca.repertorio.data

import com.cinemateca.repertorio.data.local.DiaryEntryEntity
import com.cinemateca.repertorio.data.local.ProgressEntity
import com.cinemateca.repertorio.data.local.RepertorioDao
import com.cinemateca.repertorio.data.local.ShelfEntity
import com.cinemateca.repertorio.data.local.ShelfItemEntity
import com.cinemateca.repertorio.data.local.WorkSnapshot
import com.cinemateca.repertorio.domain.Mode
import com.cinemateca.repertorio.domain.Work

/**
 * Semente de demonstração.
 *
 * Num banco vazio o app abriria sem registros, sem estantes e sem nada em
 * andamento — e o handoff não desenhou estados vazios, então a primeira tela
 * seria um fundo em branco. Até esses estados existirem, a primeira execução
 * copia o conteúdo do protótipo para o Room, e a partir daí tudo é editável e
 * real: registrar, favoritar e buscar já operam sobre dados de verdade.
 *
 * **Antes de publicar, apagar esta classe e a chamada em
 * [LiveRepertorioRepository.content].** Ela é andaime, não produto.
 */
object SeedContent {

    private const val DAY_MILLIS = 24L * 60 * 60 * 1000

    /**
     * Roda uma vez, quando não há nenhum registro. Se o usuário apagar todo o
     * diário, a semente volta — aceitável para andaime, inaceitável em produção,
     * que é mais um motivo para remover isto junto com os estados vazios.
     */
    suspend fun applyIfEmpty(dao: RepertorioDao, now: Long) {
        if (dao.totalEntries() > 0) return

        Mode.entries.forEach { mode ->
            val sample = SampleContent.of(mode)

            sample.feed.forEachIndexed { index, entry ->
                dao.insertEntry(
                    DiaryEntryEntity(
                        mode = mode,
                        work = WorkSnapshot.of(entry.work),
                        rating = entry.rating.toInt(),
                        review = entry.text,
                        mood = null,
                        loggedAt = now - (index + 1) * DAY_MILLIS,
                    )
                )
            }

            sample.inProgress.forEach { item ->
                dao.upsertProgress(
                    ProgressEntity(
                        mode = mode,
                        work = WorkSnapshot.of(item.work),
                        progress = item.progress,
                        note = item.note,
                        updatedAt = now,
                    )
                )
            }

            sample.shelves.forEach { shelf ->
                val shelfId = dao.insertShelf(
                    ShelfEntity(
                        mode = mode,
                        name = shelf.name,
                        description = shelf.description,
                        isPrivate = shelf.meta.contains("privada"),
                    )
                )
                SampleContent.catalog(mode).take(shelf.coverCount).forEach { work ->
                    dao.upsertShelfItem(
                        ShelfItemEntity(
                            shelfId = shelfId,
                            work = WorkSnapshot.of(work),
                            addedAt = now,
                        )
                    )
                }
            }
        }
    }

    /** Acervo de reserva para quando o catálogo remoto não responde. */
    fun fallbackCatalog(mode: Mode): List<Work> = SampleContent.catalog(mode)
}
