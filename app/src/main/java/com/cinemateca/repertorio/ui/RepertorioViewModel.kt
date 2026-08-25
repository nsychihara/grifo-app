package com.cinemateca.repertorio.ui

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import com.cinemateca.repertorio.RepertorioApplication
import com.cinemateca.repertorio.domain.DiaryEntry
import com.cinemateca.repertorio.domain.Mode
import com.cinemateca.repertorio.domain.ModeContent
import com.cinemateca.repertorio.domain.RepertorioRepository
import com.cinemateca.repertorio.domain.Tab
import com.cinemateca.repertorio.domain.Work
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

/**
 * Todo o estado do app, como o handoff descreve na tabela "Estado necessário".
 *
 * [content] é nulo até o repositório responder pela primeira vez. Estados de
 * carregamento, erro e vazio não estão desenhados — enquanto não estiverem, a
 * tela fica no fundo limpo.
 */
data class RepertorioUiState(
    val mode: Mode = Mode.LIVROS,
    val tab: Tab = Tab.FEED,
    val content: ModeContent? = null,
    /** Detalhe aberto, sobreposto à aba atual. */
    val detail: Work? = null,
    val sheetOpen: Boolean = false,
    val rating: Int = 0,
    val favorite: Boolean = false,
    val mood: String? = null,
    val query: String = "",
    val reviewText: String = "",
    /** Nulo = mostrar as recomendações; lista = resultado de uma busca digitada. */
    val searchResults: List<Work>? = null,
) {
    val detailOpen: Boolean get() = detail != null

    /** A sheet aberta pelo FAB assume a obra padrão do modo, como no protótipo. */
    val sheetWork: Work? get() = detail ?: content?.defaultWork

    val saveLabel: String get() = if (rating > 0) "Salvar no diário" else "Salvar sem nota"

    val ratingLabel: String get() = if (rating > 0) "$rating de 5" else "toque para avaliar"
}

class RepertorioViewModel(
    private val repository: RepertorioRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(RepertorioUiState())
    val state: StateFlow<RepertorioUiState> = _state.asStateFlow()

    private var searchJob: Job? = null
    private var detailJob: Job? = null

    init {
        loadMode(Mode.LIVROS)
    }

    /** Trocar de modo troca o conjunto de dados inteiro e fecha o detalhe. */
    fun selectMode(mode: Mode) {
        if (mode != _state.value.mode) loadMode(mode)
    }

    private fun loadMode(mode: Mode) {
        searchJob?.cancel()
        detailJob?.cancel()
        viewModelScope.launch {
            val content = repository.content(mode)
            _state.update {
                it.copy(
                    mode = mode,
                    content = content,
                    detail = null,
                    query = "",
                    searchResults = null,
                    favorite = false,
                )
            }
        }
    }

    /** Recarrega o modo atual — depois de gravar, o feed e as estatísticas mudam. */
    private fun reload() = loadMode(_state.value.mode)

    /** Trocar de aba também fecha o detalhe. */
    fun selectTab(tab: Tab) {
        detailJob?.cancel()
        _state.update { it.copy(tab = tab, detail = null) }
    }

    /**
     * Abre o detalhe imediatamente com o que a lista já tinha, e completa em
     * seguida com sinopse, média e distribuição. A navegação não espera a rede.
     */
    fun openWork(work: Work) {
        _state.update { it.copy(detail = work, favorite = false) }
        val mode = _state.value.mode

        detailJob?.cancel()
        detailJob = viewModelScope.launch {
            val favorite = repository.isFavorite(mode, work.id)
            _state.update { if (it.detail?.id == work.id) it.copy(favorite = favorite) else it }

            val full = repository.details(mode, work)
            _state.update { if (it.detail?.id == work.id) it.copy(detail = full) else it }
        }
    }

    fun back() {
        detailJob?.cancel()
        _state.update { it.copy(detail = null) }
    }

    fun openSheet() {
        _state.update { it.copy(sheetOpen = true) }
    }

    /** Fechar descarta o rascunho: o handoff não prevê rascunho persistente. */
    fun closeSheet() {
        _state.update { it.copy(sheetOpen = false, rating = 0, mood = null, reviewText = "") }
    }

    fun setRating(stars: Int) {
        _state.update { it.copy(rating = stars) }
    }

    fun toggleFavorite() {
        val snapshot = _state.value
        val work = snapshot.detail ?: return
        val next = !snapshot.favorite

        // Otimista: o toque responde na hora, a gravação vai atrás.
        _state.update { it.copy(favorite = next) }
        viewModelScope.launch { repository.setFavorite(snapshot.mode, work, next) }
    }

    /** Tocar de novo no mesmo chip desmarca. */
    fun toggleMood(mood: String) {
        _state.update { it.copy(mood = if (it.mood == mood) null else mood) }
    }

    fun setReviewText(text: String) {
        _state.update { it.copy(reviewText = text) }
    }

    /**
     * Busca a cada tecla, com uma pausa curta antes de sair para a rede — sem
     * ela, digitar "Bolaño" dispararia seis requisições.
     */
    fun setQuery(query: String) {
        _state.update { it.copy(query = query) }
        searchJob?.cancel()

        if (query.isBlank()) {
            _state.update { it.copy(searchResults = null) }
            return
        }

        searchJob = viewModelScope.launch {
            delay(SEARCH_DEBOUNCE_MS)
            val results = repository.search(_state.value.mode, query)
            _state.update { if (it.query == query) it.copy(searchResults = results) else it }
        }
    }

    fun save() {
        val snapshot = _state.value
        val work = snapshot.sheetWork ?: return
        viewModelScope.launch {
            repository.save(
                DiaryEntry(
                    mode = snapshot.mode,
                    work = work,
                    rating = snapshot.rating,
                    review = snapshot.reviewText,
                    mood = snapshot.mood,
                )
            )
            closeSheet()
            reload()
        }
    }

    companion object {
        private const val SEARCH_DEBOUNCE_MS = 300L

        /** Pega o repositório do [RepertorioApplication] sem precisar de Hilt. */
        val Factory: ViewModelProvider.Factory = viewModelFactory {
            initializer {
                val app = this[ViewModelProvider.AndroidViewModelFactory.APPLICATION_KEY]
                    as RepertorioApplication
                RepertorioViewModel(app.container.repository)
            }
        }
    }
}

