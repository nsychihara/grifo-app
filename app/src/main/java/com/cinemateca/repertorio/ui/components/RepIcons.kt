package com.cinemateca.repertorio.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

/**
 * Os ícones do protótipo, redesenhados em Canvas.
 *
 * Todos vêm de SVG inline com viewBox 21×21 (o "+" usa 18×18), então cada
 * função converte as coordenadas originais pelo fator [s] — assim os números
 * abaixo continuam sendo os mesmos do handoff e dá para conferir lado a lado.
 * Podem ser trocados pelos equivalentes do Material Symbols se um dia
 * a consistência com o sistema pesar mais que a fidelidade ao desenho.
 */
private const val VIEW_BOX = 21f

/** Livro: retângulo + linha de lombada. Usado no seletor de modo e na aba Diário. */
@Composable
fun BookIcon(
    size: Dp,
    color: Color,
    modifier: Modifier = Modifier,
    strokeWidth: Float = 1.5f,
    /** Duas linhas internas: só a versão da barra inferior as tem. */
    withPageLines: Boolean = false,
    /** Ativo na barra inferior: retângulo preenchido, linhas viram recortes. */
    filled: Boolean = false,
    cutColor: Color = Color.Unspecified,
) {
    Canvas(modifier.size(size)) {
        val s = this.size.minDimension / VIEW_BOX
        val sw = strokeWidth * s
        val topLeft = Offset(3.5f * s, 2.5f * s)
        val box = Size(14f * s, 16f * s)
        val corner = CornerRadius(1.5f * s, 1.5f * s)

        if (filled) {
            drawRoundRect(color, topLeft, box, corner)
        } else {
            drawRoundRect(color, topLeft, box, corner, style = Stroke(sw))
        }

        val strokes = if (filled) cutColor else color
        drawLine(strokes, Offset(7f * s, 2.5f * s), Offset(7f * s, 18.5f * s), sw)
        if (withPageLines) {
            drawLine(strokes, Offset(10f * s, 7f * s), Offset(14.5f * s, 7f * s), sw)
            drawLine(strokes, Offset(10f * s, 10.5f * s), Offset(14.5f * s, 10.5f * s), sw)
        }
    }
}

/** Rolo de filme: retângulo + duas linhas verticais. */
@Composable
fun FilmIcon(
    size: Dp,
    color: Color,
    modifier: Modifier = Modifier,
    strokeWidth: Float = 1.5f,
) {
    Canvas(modifier.size(size)) {
        val s = this.size.minDimension / VIEW_BOX
        val sw = strokeWidth * s
        drawRoundRect(
            color = color,
            topLeft = Offset(2.5f * s, 4.5f * s),
            size = Size(16f * s, 12f * s),
            cornerRadius = CornerRadius(1.5f * s, 1.5f * s),
            style = Stroke(sw),
        )
        drawLine(color, Offset(6.5f * s, 4.5f * s), Offset(6.5f * s, 16.5f * s), sw)
        drawLine(color, Offset(14.5f * s, 4.5f * s), Offset(14.5f * s, 16.5f * s), sw)
    }
}

/** Lupa. */
@Composable
fun SearchIcon(size: Dp, color: Color, modifier: Modifier = Modifier, strokeWidth: Float = 1.4f) {
    Canvas(modifier.size(size)) {
        val s = this.size.minDimension / VIEW_BOX
        val sw = strokeWidth * s
        drawCircle(color, radius = 6f * s, center = Offset(9f * s, 9f * s), style = Stroke(sw))
        drawLine(color, Offset(13.4f * s, 13.4f * s), Offset(18f * s, 18f * s), sw)
    }
}

/** Três linhas, a última mais curta. */
@Composable
fun ListsIcon(size: Dp, color: Color, modifier: Modifier = Modifier, strokeWidth: Float = 1.4f) {
    Canvas(modifier.size(size)) {
        val s = this.size.minDimension / VIEW_BOX
        val sw = strokeWidth * s
        drawLine(color, Offset(3f * s, 5.5f * s), Offset(18f * s, 5.5f * s), sw, cap = StrokeCap.Round)
        drawLine(color, Offset(3f * s, 10.5f * s), Offset(18f * s, 10.5f * s), sw, cap = StrokeCap.Round)
        drawLine(color, Offset(3f * s, 15.5f * s), Offset(12f * s, 15.5f * s), sw, cap = StrokeCap.Round)
    }
}

/** Cabeça e ombros. Preenchido quando a aba Perfil está ativa. */
@Composable
fun ProfileIcon(
    size: Dp,
    color: Color,
    modifier: Modifier = Modifier,
    strokeWidth: Float = 1.4f,
    filled: Boolean = false,
) {
    Canvas(modifier.size(size)) {
        val s = this.size.minDimension / VIEW_BOX
        val sw = strokeWidth * s
        val shoulders = shouldersPath(s, closed = filled)

        if (filled) {
            drawCircle(color, radius = 3.6f * s, center = Offset(10.5f * s, 7.5f * s))
            drawPath(shoulders, color)
        } else {
            drawCircle(color, radius = 3.6f * s, center = Offset(10.5f * s, 7.5f * s), style = Stroke(sw))
            drawPath(shoulders, color, style = Stroke(sw))
        }
    }
}

private fun shouldersPath(s: Float, closed: Boolean): Path = Path().apply {
    moveTo(3.8f * s, 18.2f * s)
    cubicTo(3.8f * s, 14.8f * s, 6.8f * s, 12.8f * s, 10.5f * s, 12.8f * s)
    cubicTo(14.2f * s, 12.8f * s, 17.2f * s, 14.8f * s, 17.2f * s, 18.2f * s)
    if (closed) close()
}

/** O "+" do FAB de registrar. viewBox 18×18. */
@Composable
fun PlusIcon(size: Dp, color: Color, modifier: Modifier = Modifier, strokeWidth: Float = 1.6f) {
    Canvas(modifier.size(size)) {
        val s = this.size.minDimension / 18f
        val sw = strokeWidth * s
        drawLine(color, Offset(9f * s, 2.5f * s), Offset(9f * s, 15.5f * s), sw, cap = StrokeCap.Round)
        drawLine(color, Offset(2.5f * s, 9f * s), Offset(15.5f * s, 9f * s), sw, cap = StrokeCap.Round)
    }
}

/** Círculo vazado de 11dp que faz o papel de lupa dentro do campo de busca. */
@Composable
fun SearchFieldGlyph(color: Color, modifier: Modifier = Modifier) {
    Canvas(modifier.size(11.dp)) {
        val sw = 1.5.dp.toPx()
        drawCircle(color, radius = (this.size.minDimension - sw) / 2f, style = Stroke(sw))
    }
}
