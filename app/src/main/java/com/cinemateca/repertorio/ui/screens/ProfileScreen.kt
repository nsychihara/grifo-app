package com.cinemateca.repertorio.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.cinemateca.repertorio.domain.Goal
import com.cinemateca.repertorio.domain.ModeContent
import com.cinemateca.repertorio.domain.Stat
import com.cinemateca.repertorio.ui.components.HairLine
import com.cinemateca.repertorio.ui.components.Histogram
import com.cinemateca.repertorio.ui.components.HistogramLabels
import com.cinemateca.repertorio.ui.components.InitialsAvatar
import com.cinemateca.repertorio.ui.components.ProgressTrack
import com.cinemateca.repertorio.ui.components.SectionLabel
import com.cinemateca.repertorio.ui.theme.Rep
import com.cinemateca.repertorio.ui.theme.RepShape
import com.cinemateca.repertorio.ui.theme.RepType

/**
 * Perfil — identidade, três estatísticas, o histograma "como você avalia"
 * e o card de meta anual. Os números e as unidades trocam com o modo.
 */
@Composable
fun ProfileScreen(
    content: ModeContent,
    modifier: Modifier = Modifier,
) {
    val profile = content.profile

    Column(
        modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(start = 22.dp, end = 22.dp, top = 18.dp, bottom = 24.dp)
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(15.dp),
        ) {
            InitialsAvatar(
                initials = profile.initials,
                size = 58.dp,
                textStyle = RepType.avatarLarge,
                textColor = Rep.ink(0.75f),
            )
            Column(Modifier.weight(1f)) {
                Text(text = profile.name, color = Rep.text, style = RepType.profileName)
                Spacer(Modifier.height(4.dp))
                Text(text = profile.handle, color = Rep.ink(0.42f), style = RepType.handle)
            }
        }

        Spacer(Modifier.height(26.dp))

        HairLine(alpha = 0.09f)
        Row(Modifier.fillMaxWidth().padding(vertical = 18.dp)) {
            profile.stats.forEach { stat ->
                StatCell(stat, Modifier.weight(1f))
            }
        }
        HairLine(alpha = 0.09f)

        Spacer(Modifier.height(28.dp))

        // Antes da primeira nota não há o que distribuir; o histograma só
        // aparece quando existe pelo menos um registro avaliado.
        if (profile.distribution.isNotEmpty()) {
            SectionLabel("Como você avalia")
            Spacer(Modifier.height(15.dp))
            Histogram(
                values = profile.distribution,
                height = 90.dp,
                gap = 9.dp,
                color = Rep.primary,
                modifier = Modifier.fillMaxWidth(),
            )
            Spacer(Modifier.height(9.dp))
            HistogramLabels(count = profile.distribution.size, gap = 9.dp)

            Spacer(Modifier.height(30.dp))
        }

        GoalCard(profile.goal)
    }
}

@Composable
private fun StatCell(stat: Stat, modifier: Modifier = Modifier) {
    Column(modifier) {
        Text(text = stat.value, color = Rep.text, style = RepType.statNumber)
        Spacer(Modifier.height(5.dp))
        Text(
            text = stat.label.uppercase(),
            color = Rep.ink(0.4f),
            style = RepType.caption,
        )
    }
}

@Composable
private fun GoalCard(goal: Goal, modifier: Modifier = Modifier) {
    Column(
        modifier
            .fillMaxWidth()
            .background(Rep.surface, RepShape.card)
            .border(1.dp, Rep.ink(0.08f), RepShape.card)
            .padding(17.dp)
    ) {
        Row(
            Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.Bottom,
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
            Text(
                text = goal.title,
                color = Rep.text,
                style = RepType.goalTitle,
                modifier = Modifier.weight(1f),
            )
            Text(text = goal.counter, color = Rep.accent, style = RepType.counter)
        }
        Spacer(Modifier.height(13.dp))
        ProgressTrack(progress = goal.progress, height = 3.dp)
        Spacer(Modifier.height(12.dp))
        Text(text = goal.note, color = Rep.ink(0.6f), style = RepType.goalNote)
    }
}
