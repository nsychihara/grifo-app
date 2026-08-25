package com.cinemateca.repertorio.ui

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.cinemateca.repertorio.domain.Tab
import com.cinemateca.repertorio.ui.components.BottomBar
import com.cinemateca.repertorio.ui.components.ModeSwitcher
import com.cinemateca.repertorio.ui.screens.DetailScreen
import com.cinemateca.repertorio.ui.screens.DiaryScreen
import com.cinemateca.repertorio.ui.screens.ListsScreen
import com.cinemateca.repertorio.ui.screens.LogSheet
import com.cinemateca.repertorio.ui.screens.ProfileScreen
import com.cinemateca.repertorio.ui.screens.SearchScreen
import com.cinemateca.repertorio.ui.theme.Rep
import java.time.LocalDate

/**
 * A casca do app: seletor de modo fixo no topo, conteúdo rolável no meio,
 * barra de cinco destinos embaixo e a bottom sheet por cima de tudo.
 *
 * A navegação é dirigida por estado, como no protótipo — `tab` + `detail` +
 * `sheet` descrevem tudo o que pode estar na tela. Se um dia entrarem deep
 * links ou uma pilha de detalhes, é aqui que o Navigation Compose entra.
 */
@Composable
fun RepertorioApp(
    viewModel: RepertorioViewModel = viewModel(factory = RepertorioViewModel.Factory),
) {
    val state by viewModel.state.collectAsStateWithLifecycle()

    // Fixa a data uma vez por sessão de composição: um app aberto na virada da
    // meia-noite não deve reescrever o cabeçalho no meio de um scroll.
    val today = remember { LocalDate.now() }

    // Voltar do sistema fecha primeiro a folha, depois o detalhe.
    BackHandler(enabled = state.sheetOpen || state.detailOpen) {
        if (state.sheetOpen) viewModel.closeSheet() else viewModel.back()
    }

    Box(Modifier.fillMaxSize().background(Rep.bg)) {
        Column(Modifier.fillMaxSize()) {
            ModeSwitcher(
                mode = state.mode,
                onSelect = viewModel::selectMode,
                modifier = Modifier.windowInsetsPadding(WindowInsets.statusBars),
            )

            Box(Modifier.weight(1f)) {
                val content = state.content
                val detail = state.detail

                if (content != null) {
                    when {
                        detail != null -> DetailScreen(
                            work = detail,
                            favorite = state.favorite,
                            onBack = viewModel::back,
                            onLog = viewModel::openSheet,
                            onToggleFavorite = viewModel::toggleFavorite,
                            // Escolher a lista de destino não está desenhado no
                            // handoff; fica sem ação até a tela existir.
                            onAddToList = {},
                        )

                        state.tab == Tab.FEED -> DiaryScreen(
                            todayLabel = DateLabels.diaryHeader(today),
                            content = content,
                            onOpenWork = viewModel::openWork,
                        )

                        state.tab == Tab.SEARCH -> SearchScreen(
                            content = content,
                            query = state.query,
                            results = state.searchResults,
                            onQueryChange = viewModel::setQuery,
                            onOpenWork = viewModel::openWork,
                        )

                        state.tab == Tab.LISTS -> ListsScreen(
                            content = content,
                            // Criar lista também não está desenhado.
                            onNewList = {},
                        )

                        state.tab == Tab.PROFILE -> ProfileScreen(content = content)
                    }
                }
            }

            BottomBar(
                tab = state.tab,
                detailOpen = state.detailOpen,
                onTab = viewModel::selectTab,
                onLog = viewModel::openSheet,
                modifier = Modifier.windowInsetsPadding(WindowInsets.navigationBars),
            )
        }

        LogSheet(
            visible = state.sheetOpen,
            work = state.sheetWork,
            todayLabel = DateLabels.sheetDate(today),
            rating = state.rating,
            ratingLabel = state.ratingLabel,
            saveLabel = state.saveLabel,
            reviewText = state.reviewText,
            moods = state.content?.moods.orEmpty(),
            selectedMood = state.mood,
            onRating = viewModel::setRating,
            onReviewChange = viewModel::setReviewText,
            onMood = viewModel::toggleMood,
            onCancel = viewModel::closeSheet,
            onSave = viewModel::save,
        )
    }
}
