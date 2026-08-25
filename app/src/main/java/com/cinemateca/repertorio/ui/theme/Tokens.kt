package com.cinemateca.repertorio.ui.theme

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp

/**
 * Tokens de cor do tema "coquette" (claro).
 *
 * Fonte da verdade: design_handoff_repertorio/README.md, secao "Tokens de design".
 * Nao inventar cores novas aqui: se uma tela precisa de um tom diferente,
 * ele sai de [ink] com a opacidade correspondente do handoff.
 */
object Rep {
    val bg = Color(0xFFEFE1D8)

    /** bg com 94% de opacidade — fundo da barra inferior. */
    val bgBar = Color(0xF0EFE1D8)

    val surface = Color(0xFFFAF3EC)
    val surfaceSheet = Color(0xFFFCF6F0)
    val surfaceInput = Color(0xFFF5EBE2)

    val primary = Color(0xFFA83B52)
    val accent = Color(0xFFC25E75)
    val secondary = Color(0xFF9C6B72)

    val text = Color(0xFF4A2C31)
    val textOnPrimary = Color(0xFFFFF7F4)

    val blush1 = Color(0xFFF3DEE2)
    val blush2 = Color(0xFFEFD4D9)
    val blush3 = Color(0xFFF1D9DD)
    val blush4 = Color(0xFFE9C8CE)

    /** Barras do histograma no detalhe: rgba(168,59,82,.75) */
    val primaryOnDist = primary.copy(alpha = 0.75f)

    /** Fundo de chip selecionado: rgba(232,183,190,.6) */
    val primarySoft = Color(0xFFE8B7BE).copy(alpha = 0.6f)

    /** Scrim atras da bottom sheet: rgba(74,44,49,.32) */
    val scrim = text.copy(alpha = 0.32f)

    /** Borda das tags de busca: rgba(156,107,114,.42) */
    val secondaryBorder = secondary.copy(alpha = 0.42f)

    /** Texto/borda em cima do fundo: opacidades de #4A2C31 usadas no handoff. */
    fun ink(alpha: Float): Color = text.copy(alpha = alpha)
}

/** Raios do handoff: 2, 3, 8, 10, 18 (topo da sheet) e 100 (pilulas). */
object RepShape {
    val miniCover = RoundedCornerShape(2.dp)
    val cover = RoundedCornerShape(3.dp)
    val button = RoundedCornerShape(8.dp)
    val card = RoundedCornerShape(10.dp)
    val sheet = RoundedCornerShape(topStart = 18.dp, topEnd = 18.dp)
    val pill = RoundedCornerShape(100.dp)

    /** Segmento esquerdo do seletor de modo: 8px 2px 2px 8px */
    val segmentStart = RoundedCornerShape(topStart = 8.dp, topEnd = 2.dp, bottomEnd = 2.dp, bottomStart = 8.dp)

    /** Segmento direito do seletor de modo: 2px 8px 8px 2px */
    val segmentEnd = RoundedCornerShape(topStart = 2.dp, topEnd = 8.dp, bottomEnd = 8.dp, bottomStart = 2.dp)
}

/** Espacamentos recorrentes. Padding lateral das telas: 22dp. */
object RepSpace {
    val screenH = 22.dp
    val screenBottom = 24.dp
}
