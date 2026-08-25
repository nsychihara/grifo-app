@file:OptIn(
    androidx.compose.animation.ExperimentalAnimationApi::class,
    androidx.compose.foundation.layout.ExperimentalLayoutApi::class,
)

package com.cinemateca.repertorio.ui.screens

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.ime
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.union
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import androidx.compose.ui.unit.sp
import com.cinemateca.repertorio.domain.Work
import com.cinemateca.repertorio.ui.components.CoverArt
import com.cinemateca.repertorio.ui.theme.Rep
import com.cinemateca.repertorio.ui.theme.RepShape
import com.cinemateca.repertorio.ui.theme.RepType

/**
 * Bottom sheet de registro.
 *
 * É uma folha própria em vez do ModalBottomSheet do Material: o handoff define
 * scrim, raio, alça e paddings com precisão, e o componente do Material traria
 * decoração e comportamento que teriam de ser desfeitos em seguida.
 *
 * O scrim faz fade; a folha desliza de baixo em 200ms, como o handoff sugere.
 */
@Composable
fun LogSheet(
    visible: Boolean,
    work: Work?,
    todayLabel: String,
    rating: Int,
    ratingLabel: String,
    saveLabel: String,
    reviewText: String,
    moods: List<String>,
    selectedMood: String?,
    onRating: (Int) -> Unit,
    onReviewChange: (String) -> Unit,
    onMood: (String) -> Unit,
    onCancel: () -> Unit,
    onSave: () -> Unit,
    modifier: Modifier = Modifier,
) {
    AnimatedVisibility(
        visible = visible && work != null,
        enter = fadeIn(tween(150)),
        exit = fadeOut(tween(150)),
        modifier = modifier,
    ) {
        // Sem indication: tocar no scrim fecha a folha, mas não deve piscar ripple.
        val scrimInteraction = remember { MutableInteractionSource() }

        Box(
            Modifier
                .fillMaxSize()
                .background(Rep.scrim)
                .clickable(
                    interactionSource = scrimInteraction,
                    indication = null,
                    onClickLabel = "Fechar",
                    onClick = onCancel,
                ),
            contentAlignment = Alignment.BottomCenter,
        ) {
            if (work != null) {
                SheetBody(
                    work = work,
                    todayLabel = todayLabel,
                    rating = rating,
                    ratingLabel = ratingLabel,
                    saveLabel = saveLabel,
                    reviewText = reviewText,
                    moods = moods,
                    selectedMood = selectedMood,
                    onRating = onRating,
                    onReviewChange = onReviewChange,
                    onMood = onMood,
                    onCancel = onCancel,
                    onSave = onSave,
                    modifier = Modifier.animateEnterExit(
                        enter = slideInVertically(tween(200)) { height -> height },
                        exit = slideOutVertically(tween(200)) { height -> height },
                    ),
                )
            }
        }
    }
}

@Composable
private fun SheetBody(
    work: Work,
    todayLabel: String,
    rating: Int,
    ratingLabel: String,
    saveLabel: String,
    reviewText: String,
    moods: List<String>,
    selectedMood: String?,
    onRating: (Int) -> Unit,
    onReviewChange: (String) -> Unit,
    onMood: (String) -> Unit,
    onCancel: () -> Unit,
    onSave: () -> Unit,
    modifier: Modifier = Modifier,
) {
    // Cliques na folha não devem vazar para o scrim atrás dela.
    val blockInteraction = remember { MutableInteractionSource() }

    Column(
        modifier
            .fillMaxWidth()
            .clip(RepShape.sheet)
            .background(Rep.surfaceSheet)
            .border(1.dp, Rep.ink(0.11f), RepShape.sheet)
            .clickable(interactionSource = blockInteraction, indication = null) {}
            .windowInsetsPadding(WindowInsets.navigationBars.union(WindowInsets.ime))
            .padding(start = 22.dp, end = 22.dp, top = 18.dp, bottom = 22.dp)
    ) {
        Box(
            Modifier
                .align(Alignment.CenterHorizontally)
                .size(width = 38.dp, height = 3.dp)
                .clip(RepShape.pill)
                .background(Rep.ink(0.18f))
        )
        Spacer(Modifier.height(20.dp))

        Row(horizontalArrangement = Arrangement.spacedBy(14.dp)) {
            CoverArt(
                url = work.coverUrl,
                modifier = Modifier.size(width = 60.dp, height = 89.dp),
            )
            Column(Modifier.weight(1f)) {
                Text(
                    text = work.kindLine.uppercase(),
                    color = Rep.ink(0.4f),
                    style = RepType.kindLine,
                )
                Spacer(Modifier.height(5.dp))
                Text(text = work.title, color = Rep.text, style = RepType.sheetTitle)
                Spacer(Modifier.height(7.dp))
                Text(text = todayLabel, color = Rep.ink(0.42f), style = RepType.handle)
            }
        }

        Spacer(Modifier.height(24.dp))

        Row(
            Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                (1..5).forEach { star ->
                    Text(
                        text = "★",
                        color = if (star <= rating) Rep.accent else Rep.ink(0.15f),
                        style = RepType.button.copy(fontSize = 27.sp),
                        modifier = Modifier.clickable(
                            onClickLabel = "$star de 5",
                            role = Role.RadioButton,
                        ) { onRating(star) },
                    )
                }
            }
            Text(text = ratingLabel, color = Rep.ink(0.46f), style = RepType.counter)
        }

        Spacer(Modifier.height(20.dp))

        BasicTextField(
            value = reviewText,
            onValueChange = onReviewChange,
            modifier = Modifier
                .fillMaxWidth()
                .defaultMinSize(minHeight = 92.dp)
                .clip(RepShape.button)
                .background(Rep.surfaceInput)
                .border(1.dp, Rep.ink(0.09f), RepShape.button)
                .padding(14.dp),
            textStyle = RepType.input.copy(color = Rep.text),
            cursorBrush = SolidColor(Rep.accent),
            decorationBox = { inner ->
                if (reviewText.isEmpty()) {
                    Text(
                        text = "O que ficou com você?",
                        color = Rep.ink(0.35f),
                        style = RepType.input,
                    )
                }
                inner()
            },
        )

        Spacer(Modifier.height(15.dp))

        FlowRow(
            horizontalArrangement = Arrangement.spacedBy(7.dp),
            verticalArrangement = Arrangement.spacedBy(7.dp),
        ) {
            moods.forEach { mood ->
                MoodChip(
                    label = mood,
                    selected = mood == selectedMood,
                    onClick = { onMood(mood) },
                )
            }
        }

        Spacer(Modifier.height(22.dp))

        Row(
            Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(9.dp),
        ) {
            Text(
                text = "Cancelar",
                color = Rep.ink(0.65f),
                style = RepType.button,
                modifier = Modifier
                    .clip(RepShape.button)
                    .border(1.dp, Rep.ink(0.13f), RepShape.button)
                    .clickable(onClickLabel = "Cancelar", role = Role.Button, onClick = onCancel)
                    .padding(horizontal = 20.dp, vertical = 15.dp),
            )
            Text(
                text = saveLabel,
                color = Rep.textOnPrimary,
                style = RepType.button,
                textAlign = TextAlign.Center,
                modifier = Modifier
                    .weight(1f)
                    .clip(RepShape.button)
                    .background(Rep.primary)
                    .clickable(onClickLabel = saveLabel, role = Role.Button, onClick = onSave)
                    .padding(15.dp),
            )
        }
    }
}

/** Chip de contexto: reli / audiolivro / abandonei / favorito (um por vez). */
@Composable
private fun MoodChip(
    label: String,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    Text(
        text = label,
        color = if (selected) Rep.accent else Rep.ink(0.5f),
        style = RepType.tag.copy(letterSpacing = 0.08.em),
        modifier = modifier
            .clip(RepShape.pill)
            .background(if (selected) Rep.primarySoft else Color.Transparent)
            .border(
                1.dp,
                if (selected) Rep.primary else Rep.ink(0.11f),
                RepShape.pill,
            )
            .clickable(onClickLabel = label, role = Role.Checkbox, onClick = onClick)
            .padding(horizontal = 13.dp, vertical = 7.dp),
    )
}
