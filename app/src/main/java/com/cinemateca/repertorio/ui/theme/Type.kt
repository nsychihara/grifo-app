@file:OptIn(androidx.compose.ui.text.ExperimentalTextApi::class)

package com.cinemateca.repertorio.ui.theme

import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontVariation
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.LineHeightStyle
import androidx.compose.ui.unit.em
import androidx.compose.ui.unit.sp
import com.cinemateca.repertorio.R

/**
 * Newsreader e DM Mono, empacotadas em res/font (Google Fonts, licenca SIL OFL).
 * Newsreader so existe como fonte variavel [opsz,wght]; os pesos vem de
 * FontVariation (API 26+, que e o minSdk do projeto).
 */
private fun newsreader(weight: Int, italic: Boolean = false) = Font(
    resId = if (italic) R.font.newsreader_italic else R.font.newsreader,
    weight = FontWeight(weight),
    style = if (italic) FontStyle.Italic else FontStyle.Normal,
    variationSettings = FontVariation.Settings(FontVariation.weight(weight)),
)

val Serif = FontFamily(
    newsreader(300),
    newsreader(400),
    newsreader(500),
    newsreader(600),
    newsreader(700),
    newsreader(300, italic = true),
    newsreader(400, italic = true),
    newsreader(500, italic = true),
)

val Mono = FontFamily(
    Font(R.font.dm_mono_regular, FontWeight.Normal),
    Font(R.font.dm_mono_medium, FontWeight.Medium),
)

/** Corta o espaco extra que o Compose adiciona acima/abaixo da linha. */
private val CssLeading = LineHeightStyle(
    alignment = LineHeightStyle.Alignment.Center,
    trim = LineHeightStyle.Trim.None,
)

private fun serif(
    size: Double,
    lineHeight: Double = 1.2,
    tracking: Double = 0.0,
    weight: FontWeight = FontWeight.Normal,
    italic: Boolean = false,
) = TextStyle(
    fontFamily = Serif,
    fontSize = size.sp,
    lineHeight = lineHeight.em,
    letterSpacing = tracking.em,
    fontWeight = weight,
    fontStyle = if (italic) FontStyle.Italic else FontStyle.Normal,
    lineHeightStyle = CssLeading,
)

private fun mono(
    size: Double,
    tracking: Double = 0.0,
    weight: FontWeight = FontWeight.Normal,
) = TextStyle(
    fontFamily = Mono,
    fontSize = size.sp,
    letterSpacing = tracking.em,
    fontWeight = weight,
    lineHeightStyle = CssLeading,
)

/**
 * Escala tipografica do handoff. Os nomes seguem o uso, nao o tamanho,
 * para que uma tela nova nao precise redescobrir qual estilo usar.
 */
object RepType {
    // --- Serifada (Newsreader) ---
    val screenTitle = serif(32.0, lineHeight = 1.08, tracking = -0.015)
    val detailTitle = serif(36.0, lineHeight = 1.06, tracking = -0.02)
    val statNumber = serif(30.0, lineHeight = 1.0)
    val profileName = serif(28.0, lineHeight = 1.08, tracking = -0.015)
    val average = serif(28.0, lineHeight = 1.0)
    val sheetTitle = serif(24.0, lineHeight = 1.1, tracking = -0.015)
    val feedTitle = serif(21.0, lineHeight = 1.14, tracking = -0.01)
    val feedYear = serif(15.0, lineHeight = 1.14)
    val listName = serif(19.0, lineHeight = 1.15, tracking = -0.01)
    val avatarLarge = serif(19.0, lineHeight = 1.0)
    val goalTitle = serif(17.0)
    val bodyDetail = serif(16.0, lineHeight = 1.6)
    val input = serif(16.0, lineHeight = 1.5)
    val button = serif(16.0, lineHeight = 1.2)
    val review = serif(15.0, lineHeight = 1.5)
    val reviewDetail = serif(15.0, lineHeight = 1.55)
    val cardTitle = serif(15.0, lineHeight = 1.2)
    val detailMeta = serif(15.0, lineHeight = 1.45, italic = true)
    val listDesc = serif(14.0, lineHeight = 1.45)
    val goalNote = serif(14.5, lineHeight = 1.45)
    val gridTitle = serif(13.5, lineHeight = 1.25)
    val avatarSmall = serif(14.0, lineHeight = 1.0, weight = FontWeight.Medium)
    val avatarTiny = serif(9.0, lineHeight = 1.0)

    // --- Mono (DM Mono), sempre em CAIXA ALTA quando e rotulo ---
    /** Rotulo de secao: "EM ANDAMENTO", "ATIVIDADE". */
    val sectionLabel = mono(9.5, tracking = 0.16)

    /** Rotulo do seletor de modo. */
    val segment = mono(11.0, tracking = 0.16)

    /** "+ NOVA", botao VOLTAR. */
    val action = mono(10.0, tracking = 0.1)

    /** Tag de busca. */
    val tag = mono(10.0, tracking = 0.06)

    /** "@usuario · 214 seguindo", data na sheet. */
    val handle = mono(10.0)

    /** Contador da meta, "4 de 5" na sheet. */
    val counter = mono(10.5)

    /** "caio.l · 5h" no feed. */
    val byline = mono(9.5)

    /** "pag. 289 de 624". */
    val note = mono(9.0)

    /** Autor/diretor ao lado das estrelas. */
    val credit = mono(9.0, tracking = 0.06)

    /** "24 livros · privada", rotulo de estatistica. */
    val caption = mono(9.0, tracking = 0.12)

    /** "FILME · 2022 · 102 MIN" no detalhe e na sheet. */
    val kindLine = mono(9.0, tracking = 0.14)

    /** "LENDO" / "ASSISTINDO" no card em andamento. */
    val progressKind = mono(8.5, tracking = 0.14)

    /** "MEDIA · 8,4 MIL". */
    val averageLabel = mono(8.5, tracking = 0.1)

    /** Autor · ano na grade de busca. */
    val gridMeta = mono(8.5)
}
