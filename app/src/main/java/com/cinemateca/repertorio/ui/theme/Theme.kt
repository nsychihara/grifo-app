package com.cinemateca.repertorio.ui.theme

import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider

/**
 * O tema "coquette" é claro e único: o handoff não desenha modo escuro,
 * então não há um a inventar aqui.
 *
 * As telas passam sempre um estilo explícito de [RepType] — o Material só entra
 * para que ripple, seleção de texto e cursor saiam nas cores certas.
 */
@Composable
fun RepertorioTheme(content: @Composable () -> Unit) {
    val colors = lightColorScheme(
        primary = Rep.primary,
        onPrimary = Rep.textOnPrimary,
        primaryContainer = Rep.primarySoft,
        onPrimaryContainer = Rep.accent,
        secondary = Rep.secondary,
        onSecondary = Rep.textOnPrimary,
        tertiary = Rep.accent,
        background = Rep.bg,
        onBackground = Rep.text,
        surface = Rep.surface,
        onSurface = Rep.text,
        surfaceVariant = Rep.surfaceInput,
        onSurfaceVariant = Rep.ink(0.66f),
        outline = Rep.ink(0.13f),
        outlineVariant = Rep.ink(0.09f),
        scrim = Rep.scrim,
    )

    MaterialTheme(colorScheme = colors) {
        // Rede de segurança: qualquer Text sem estilo cai na serifada do app,
        // nunca na Roboto padrão do Material.
        CompositionLocalProvider(
            LocalTextStyle provides RepType.review.copy(color = Rep.text),
            content = content,
        )
    }
}
