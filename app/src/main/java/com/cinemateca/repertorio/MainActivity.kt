package com.cinemateca.repertorio

import android.graphics.Color
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import com.cinemateca.repertorio.ui.RepertorioApp
import com.cinemateca.repertorio.ui.theme.RepertorioTheme

/**
 * Única Activity do app.
 *
 * Vai de borda a borda porque o handoff assume a moldura Android completa: a
 * status bar e a barra de gestos ficam transparentes e o conteúdo respeita os
 * insets por dentro (o seletor de modo em cima, a barra de destinos embaixo).
 * Ícones do sistema em escuro, já que o tema é claro e único.
 */
class MainActivity : ComponentActivity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.light(Color.TRANSPARENT, Color.BLACK),
            navigationBarStyle = SystemBarStyle.light(Color.TRANSPARENT, Color.BLACK),
        )
        setContent {
            RepertorioTheme {
                RepertorioApp()
            }
        }
    }
}
