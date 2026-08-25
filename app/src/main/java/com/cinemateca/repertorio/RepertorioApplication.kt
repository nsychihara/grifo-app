package com.cinemateca.repertorio

import android.app.Application
import com.cinemateca.repertorio.data.AppContainer

/**
 * Guarda o [AppContainer] pelo tempo de vida do processo.
 * O ViewModel chega até ele pela factory em `ui/RepertorioViewModel.kt`.
 */
class RepertorioApplication : Application() {

    lateinit var container: AppContainer
        private set

    override fun onCreate() {
        super.onCreate()
        container = AppContainer(this)
    }
}
