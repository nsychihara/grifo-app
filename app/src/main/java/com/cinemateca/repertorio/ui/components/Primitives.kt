package com.cinemateca.repertorio.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import coil3.compose.AsyncImage
import com.cinemateca.repertorio.ui.theme.Rep
import com.cinemateca.repertorio.ui.theme.RepShape
import com.cinemateca.repertorio.ui.theme.RepType
import kotlin.math.floor

/**
 * O placeholder listrado do design: repeating-linear-gradient a 135°,
 * faixas de 4dp alternando duas cores a cada 8dp.
 */
@Composable
fun StripedSurface(
    modifier: Modifier = Modifier,
    light: Color = Rep.blush1,
    dark: Color = Rep.blush2,
    shape: Shape = RepShape.cover,
    borderColor: Color? = null,
) {
    Box(
        modifier
            .clip(shape)
            .then(if (borderColor != null) Modifier.border(1.dp, borderColor, shape) else Modifier)
    ) {
        Canvas(Modifier.fillMaxSize()) {
            drawRect(light)
            val band = 4.dp.toPx()
            val step = 8.dp.toPx()
            val reach = size.width + size.height
            rotate(degrees = 45f) {
                var y = -reach
                while (y < reach) {
                    drawRect(dark, topLeft = Offset(-reach, y), size = Size(reach * 3f, band))
                    y += step
                }
            }
        }
    }
}

/**
 * Capa de livro ou pôster de filme.
 *
 * Sem URL (o caso de hoje, já que o handoff não trouxe arte) cai no placeholder
 * listrado. Com URL, a listra fica atrás enquanto a imagem carrega e reaparece
 * se ela falhar — nunca some para um vazio.
 */
@Composable
fun CoverArt(
    url: String,
    modifier: Modifier = Modifier,
    shape: Shape = RepShape.cover,
    light: Color = Rep.blush1,
    dark: Color = Rep.blush2,
) {
    Box(modifier.clip(shape)) {
        StripedSurface(Modifier.fillMaxSize(), light = light, dark = dark, shape = shape)
        if (url.isNotBlank()) {
            AsyncImage(
                model = url,
                contentDescription = null,
                modifier = Modifier.fillMaxSize(),
                contentScale = ContentScale.Crop,
            )
        }
    }
}

/**
 * A nota como o design mostra: só as estrelas cheias e meia quando houver.
 * O feed exibe ★★★★½ vindo de dados; a interação da sheet não tem meia estrela.
 */
fun starsOf(rating: Double): String {
    val full = floor(rating).toInt()
    val half = rating - full >= 0.25
    return "★".repeat(full) + if (half) "½" else ""
}

@Composable
fun Stars(
    rating: Double,
    fontSize: TextUnit,
    modifier: Modifier = Modifier,
    color: Color = Rep.accent,
) {
    Text(
        text = starsOf(rating),
        modifier = modifier,
        color = color,
        style = TextStyle(fontSize = fontSize, letterSpacing = 0.1.em),
    )
}

/** Rótulo de seção em mono, caixa alta, tracking .16em. */
@Composable
fun SectionLabel(
    text: String,
    modifier: Modifier = Modifier,
    color: Color = Rep.ink(0.38f),
) {
    Text(
        text = text.uppercase(),
        modifier = modifier,
        color = color,
        style = RepType.sectionLabel,
    )
}

/** Trilho de progresso: barra primary sobre ink(.1). */
@Composable
fun ProgressTrack(
    progress: Float,
    height: Dp,
    modifier: Modifier = Modifier,
) {
    Box(
        modifier
            .fillMaxWidth()
            .height(height)
            .background(Rep.ink(0.1f))
    ) {
        Box(
            Modifier
                .fillMaxWidth(progress.coerceIn(0f, 1f))
                .fillMaxHeight()
                .background(Rep.primary)
        )
    }
}

/** Avatar circular com iniciais. */
@Composable
fun InitialsAvatar(
    initials: String,
    size: Dp,
    textStyle: TextStyle,
    modifier: Modifier = Modifier,
    background: Color = Rep.blush1,
    textColor: Color = Rep.ink(0.72f),
    borderColor: Color? = Rep.ink(0.12f),
) {
    Box(
        modifier
            .size(size)
            .clip(RepShape.pill)
            .background(background)
            .then(if (borderColor != null) Modifier.border(1.dp, borderColor, RepShape.pill) else Modifier),
        contentAlignment = Alignment.Center,
    ) {
        Text(text = initials, color = textColor, style = textStyle)
    }
}

/**
 * Histograma de notas. O perfil usa 90dp/gap 9 em [Rep.primary];
 * o detalhe usa 34dp/gap 4 em [Rep.primaryOnDist].
 */
@Composable
fun Histogram(
    values: List<Int>,
    height: Dp,
    gap: Dp,
    color: Color,
    modifier: Modifier = Modifier,
) {
    Row(
        modifier.height(height),
        horizontalArrangement = Arrangement.spacedBy(gap),
        verticalAlignment = Alignment.Bottom,
    ) {
        values.forEach { percent ->
            val fraction = (percent / 100f).coerceIn(0f, 1f)
            Box(Modifier.weight(1f).fillMaxHeight()) {
                // Nota sem nenhum registro não desenha nada: uma barra de altura
                // mínima viraria um fio solto, que se lê como defeito e não como zero.
                if (fraction > 0f) {
                    Box(
                        Modifier
                            .align(Alignment.BottomCenter)
                            .fillMaxWidth()
                            .fillMaxHeight(fraction)
                            .background(color)
                    )
                }
            }
        }
    }
}

/** Os rótulos 1..5 embaixo do histograma do perfil. */
@Composable
fun HistogramLabels(
    count: Int,
    gap: Dp,
    modifier: Modifier = Modifier,
) {
    Row(modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(gap)) {
        repeat(count) { index ->
            Text(
                text = "${index + 1}",
                modifier = Modifier.weight(1f),
                color = Rep.ink(0.38f),
                style = RepType.note,
                textAlign = TextAlign.Center,
            )
        }
    }
}

/** Divisor de 1dp nas opacidades que o handoff usa (.07 a .09). */
@Composable
fun HairLine(modifier: Modifier = Modifier, alpha: Float = 0.07f) {
    Box(
        modifier
            .fillMaxWidth()
            .height(1.dp)
            .background(Rep.ink(alpha))
    )
}

