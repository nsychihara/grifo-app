package com.cinemateca.repertorio.data

import com.cinemateca.repertorio.data.local.DiaryEntryEntity
import com.cinemateca.repertorio.data.local.FavoriteEntity
import com.cinemateca.repertorio.data.local.GoalEntity
import com.cinemateca.repertorio.data.local.RepertorioDao
import com.cinemateca.repertorio.data.local.WorkSnapshot
import com.cinemateca.repertorio.data.remote.RemoteCatalog
import com.cinemateca.repertorio.domain.DiaryEntry
import com.cinemateca.repertorio.domain.FeedEntry
import com.cinemateca.repertorio.domain.Goal
import com.cinemateca.repertorio.domain.InProgress
import com.cinemateca.repertorio.domain.Mode
import com.cinemateca.repertorio.domain.ModeContent
import com.cinemateca.repertorio.domain.Profile
import com.cinemateca.repertorio.domain.RepertorioRepository
import com.cinemateca.repertorio.domain.Shelf
import com.cinemateca.repertorio.domain.Stat
import com.cinemateca.repertorio.domain.Work
import java.time.LocalDate
import java.time.ZoneId

/**
 * A implementação de verdade: catálogo de fora, diário de dentro.
 *
 * - **Catálogo** (buscar, descobrir, sinopse, notas da comunidade) vem do
 *   [RemoteCatalog] — Open Library e TMDB.
 * - **Diário** (registros, favoritos, estantes, progresso, meta) vem do Room.
 *   As estatísticas do perfil são calculadas a partir dele, não recebidas prontas.
 *
 * O feed do Diário mostra **os registros do próprio usuário**. O desenho previa
 * atividade de quem você segue, o que exige servidor; enquanto não existir, o
 * lugar certo para essa lista é o seu próprio histórico.
 */
class LiveRepertorioRepository(
    private val dao: RepertorioDao,
    private val remote: RemoteCatalog,
    private val clock: () -> Long = System::currentTimeMillis,
) : RepertorioRepository {

    override suspend fun content(mode: Mode): ModeContent {
        SeedContent.applyIfEmpty(dao, clock())

        val entries = dao.recentEntries(mode, RECENT_LIMIT)
        val latest = entries.firstOrNull()?.work?.toWork()
        val now = clock()

        val discovered = remote.discover(mode, latest)
        val results = discovered.distinctBy { it.id }.ifEmpty { SeedContent.fallbackCatalog(mode) }

        return ModeContent(
            mode = mode,
            feedTitle = if (mode == Mode.LIVROS) "Sua estante" else "Sua sessão",
            searchTitle = if (mode == Mode.LIVROS) "Descobrir livros" else "Descobrir filmes",
            searchPlaceholder = if (mode == Mode.LIVROS) "Título, autor, editora" else "Título, diretor, elenco",
            searchEyebrow = eyebrow(mode, latest),
            listsTitle = if (mode == Mode.LIVROS) "Estantes" else "Sessões",
            inProgress = dao.inProgress(mode, IN_PROGRESS_LIMIT).map {
                InProgress(
                    work = it.work.toWork(),
                    kindLabel = if (mode == Mode.LIVROS) "Lendo" else "Assistindo",
                    progress = it.progress,
                    note = it.note,
                )
            },
            feed = entries.map { it.toFeedEntry(now) },
            tags = if (mode == Mode.LIVROS) TAGS_LIVROS else TAGS_FILMES,
            results = results,
            shelves = dao.shelves(mode).map { shelf ->
                val count = dao.shelfItemCount(shelf.id)
                Shelf(
                    id = shelf.id,
                    name = shelf.name,
                    description = shelf.description,
                    meta = "$count ${if (mode == Mode.LIVROS) "livros" else "filmes"} · " +
                        if (shelf.isPrivate) "privada" else "pública",
                )
            },
            profile = buildProfile(mode),
            moods = if (mode == Mode.LIVROS) MOODS_LIVROS else MOODS_FILMES,
            defaultWork = latest
                ?: dao.inProgress(mode, 1).firstOrNull()?.work?.toWork()
                ?: results.firstOrNull()
                ?: SeedContent.fallbackCatalog(mode).first(),
        )
    }

    override suspend fun work(mode: Mode, id: String): Work? =
        dao.recentEntries(mode, RECENT_LIMIT).firstOrNull { it.work.workId == id }?.work?.toWork()
            ?: SeedContent.fallbackCatalog(mode).firstOrNull { it.id == id }

    override suspend fun details(mode: Mode, work: Work): Work = remote.details(mode, work)

    override suspend fun search(mode: Mode, query: String): List<Work> =
        if (query.isBlank()) emptyList() else remote.search(mode, query).distinctBy { it.id }

    override suspend fun save(entry: DiaryEntry) {
        val work = entry.work
        dao.insertEntry(
            DiaryEntryEntity(
                mode = entry.mode,
                work = WorkSnapshot.of(work),
                rating = entry.rating,
                review = entry.review,
                mood = entry.mood,
                loggedAt = clock(),
            )
        )
        // Registrar uma obra encerra o "em andamento" dela.
        dao.clearProgress(entry.mode, work.id)
    }

    override suspend fun isFavorite(mode: Mode, workId: String): Boolean =
        dao.isFavorite(mode, workId)

    override suspend fun setFavorite(mode: Mode, work: Work, favorite: Boolean) {
        if (favorite) {
            dao.addFavorite(FavoriteEntity(mode = mode, workId = work.id, markedAt = clock()))
        } else {
            dao.removeFavorite(mode, work.id)
        }
    }

    // --- Perfil -----------------------------------------------------------------

    private suspend fun buildProfile(mode: Mode): Profile {
        val year = LocalDate.now().year
        val yearStart = LocalDate.of(year, 1, 1)
            .atStartOfDay(ZoneId.systemDefault())
            .toInstant()
            .toEpochMilli()

        val logged = dao.countSince(mode, yearStart)
        val units = dao.unitsSince(mode, yearStart)
        val reviews = dao.reviewCount(mode)
        val counts = dao.ratingCounts(mode).associate { it.rating to it.total }
        val target = (dao.goal(mode) ?: defaultGoal(mode, year).also { dao.upsertGoal(it) }).target

        val stats = if (mode == Mode.LIVROS) {
            listOf(
                Stat(logged.toString(), "Lidos em $year"),
                Stat(Formats.grouped(units), "Páginas"),
                Stat(reviews.toString(), "Resenhas"),
            )
        } else {
            listOf(
                Stat(logged.toString(), "Vistos em $year"),
                Stat(Formats.hours(units), "Em tela"),
                Stat(reviews.toString(), "Resenhas"),
            )
        }

        return Profile(
            name = PROFILE_NAME,
            // Sem servidor não há "seguindo"; o total de registros é o que dá para dizer de verdade.
            handle = "$PROFILE_HANDLE · $reviews resenhas",
            initials = PROFILE_INITIALS,
            stats = stats,
            distribution = Formats.distribution(counts),
            goal = Goal(
                title = if (mode == Mode.LIVROS) "Meta de leitura $year" else "Meta de $year",
                counter = "$logged / $target ${if (mode == Mode.LIVROS) "livros" else "filmes"}",
                progress = if (target > 0) (logged.toFloat() / target).coerceIn(0f, 1f) else 0f,
                note = goalNote(mode, logged, target),
            ),
        )
    }

    private fun defaultGoal(mode: Mode, year: Int) = GoalEntity(
        mode = mode,
        year = year,
        target = if (mode == Mode.LIVROS) 52 else 200,
    )

    private fun goalNote(mode: Mode, logged: Int, target: Int): String {
        val unidade = if (mode == Mode.LIVROS) "livros" else "filmes"
        if (target <= 0) return "Defina uma meta para acompanhar o ritmo."

        val dayOfYear = LocalDate.now().dayOfYear
        val esperado = (target * dayOfYear / 365.0).toInt()
        val diferenca = logged - esperado

        return when {
            diferenca > 0 -> "Você está $diferenca $unidade à frente do ritmo necessário."
            diferenca < 0 -> "Faltam ${-diferenca} $unidade para alcançar o ritmo do ano."
            else -> "Exatamente no ritmo para fechar o ano na meta."
        }
    }

    private fun eyebrow(mode: Mode, latest: Work?): String = when {
        latest == null && mode == Mode.LIVROS -> "Para começar a estante"
        latest == null -> "Para começar a sessão"
        mode == Mode.LIVROS -> "Porque você leu ${latest.title}"
        else -> "Porque você gostou de ${latest.title}"
    }

    private fun DiaryEntryEntity.toFeedEntry(now: Long) = FeedEntry(
        id = id.toString(),
        user = PROFILE_HANDLE.removePrefix("@"),
        initial = PROFILE_INITIALS.take(1),
        whenLabel = Formats.relativeLabel(now - loggedAt),
        work = work.toWork(),
        rating = rating.toDouble(),
        text = review,
    )

    private companion object {
        const val RECENT_LIMIT = 30
        const val IN_PROGRESS_LIMIT = 2

        /**
         * Identidade local. Não há login nem tela de perfil desenhada no handoff —
         * quando houver, isto vira um dado de verdade.
         */
        const val PROFILE_NAME = "Ana Luiza linda perfeita"
        const val PROFILE_HANDLE = "@luizalivross"
        const val PROFILE_INITIALS = "AL"

        val TAGS_LIVROS = listOf(
            "#brasileiro", "#autoficção", "#lido em 2026", "#menos de 200 pág", "#prêmio Jabuti",
        )
        val TAGS_FILMES = listOf(
            "#coming-of-age", "#cinema brasileiro", "#memória", "#visto no cinema", "#menos de 100 min",
        )
        val MOODS_LIVROS = listOf("reli", "audiolivro", "abandonei", "favorito")
        val MOODS_FILMES = listOf("revi", "no cinema", "abandonei", "favorito")
    }
}
