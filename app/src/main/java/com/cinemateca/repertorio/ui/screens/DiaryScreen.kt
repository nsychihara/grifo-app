package com.cinemateca.repertorio.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.cinemateca.repertorio.domain.FeedEntry
import com.cinemateca.repertorio.domain.InProgress
import com.cinemateca.repertorio.domain.ModeContent
import com.cinemateca.repertorio.domain.Work
import com.cinemateca.repertorio.ui.components.CoverArt
import com.cinemateca.repertorio.ui.components.HairLine
import com.cinemateca.repertorio.ui.components.InitialsAvatar
import com.cinemateca.repertorio.ui.components.ProgressTrack
import com.cinemateca.repertorio.ui.components.SectionLabel
import com.cinemateca.repertorio.ui.components.Stars
import com.cinemateca.repertorio.ui.components.StripedSurface
import com.cinemateca.repertorio.ui.theme.Rep
import com.cinemateca.repertorio.ui.theme.RepShape
import com.cinemateca.repertorio.ui.theme.RepType

/**
 * Diário — a home. "Sua estante" em Livros, "Sua sessão" em Filmes.
 *
 * Três blocos: cabeçalho com a data, os dois cards "em andamento" e o feed de
 * atividade — hoje, os registros do próprio usuário (ver LiveRepertorioRepository).
 */
@Composable
fun DiaryScreen(
    content: ModeContent,
    /** "Quinta, 20 ago" — vem do relógio do aparelho, não dos dados. */
    todayLabel: String,
    onOpenWork: (Work) -> Unit,
    modifier: Modifier = Modifier,
) {
    LazyColumn(
        modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(start = 22.dp, end = 22.dp, top = 18.dp, bottom = 24.dp),
    ) {
        item(key = "header") {
            Header(content = content, todayLabel = todayLabel)
            Spacer(Modifier.height(20.dp))
        }

        item(key = "in-progress") {
            SectionLabel("Em andamento")
            Spacer(Modifier.height(11.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                content.inProgress.forEach { item ->
                    InProgressCard(
                        item = item,
                        onClick = { onOpenWork(item.work) },
                        modifier = Modifier.weight(1f),
                    )
                }
            }
            Spacer(Modifier.height(30.dp))
            SectionLabel("Atividade")
            Spacer(Modifier.height(14.dp))
        }

        items(content.feed, key = { it.id }) { entry ->
            FeedRow(entry = entry, onOpenWork = onOpenWork)
            Spacer(Modifier.height(18.dp))
        }
    }
}

@Composable
private fun Header(content: ModeContent, todayLabel: String) {
    Row(
        verticalAlignment = Alignment.Bottom,
        horizontalArrangement = Arrangement.SpaceBetween,
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(Modifier.weight(1f)) {
            Text(
                text = todayLabel.uppercase(),
                color = Rep.ink(0.38f),
                style = RepType.sectionLabel,
            )
            Spacer(Modifier.height(4.dp))
            Text(text = content.feedTitle, color = Rep.text, style = RepType.screenTitle)
        }
        InitialsAvatar(
            initials = content.profile.initials,
            size = 38.dp,
            textStyle = RepType.avatarSmall,
        )
    }
}

/** Card "em andamento": mini-capa listrada, rótulo, progresso e a nota da posição. */
@Composable
private fun InProgressCard(
    item: InProgress,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    Column(
        modifier
            .clip(RepShape.card)
            .background(Rep.surface)
            .border(1.dp, Rep.ink(0.08f), RepShape.card)
            .clickable(onClick = onClick)
            .padding(13.dp)
    ) {
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            StripedSurface(
                modifier = Modifier.size(width = 38.dp, height = 56.dp),
                shape = RepShape.cover,
            )
            Column(Modifier.weight(1f)) {
                Text(
                    text = item.kindLabel.uppercase(),
                    color = Rep.secondary,
                    style = RepType.progressKind,
                )
                Spacer(Modifier.height(4.dp))
                Text(text = item.work.title, color = Rep.text, style = RepType.cardTitle)
            }
        }
        Spacer(Modifier.height(12.dp))
        ProgressTrack(progress = item.progress, height = 2.dp)
        Spacer(Modifier.height(7.dp))
        Text(text = item.note, color = Rep.ink(0.42f), style = RepType.note)
    }
}

/** Item do feed: capa, quem registrou, obra, nota, autor/diretor e a resenha. */
@Composable
private fun FeedRow(
    entry: FeedEntry,
    onOpenWork: (Work) -> Unit,
    modifier: Modifier = Modifier,
) {
    Column(modifier) {
        Row(horizontalArrangement = Arrangement.spacedBy(14.dp)) {
            CoverArt(
                url = entry.work.coverUrl,
                modifier = Modifier
                    .size(width = 70.dp, height = 104.dp)
                    .clickable { onOpenWork(entry.work) },
            )
            Column(Modifier.weight(1f)) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(7.dp),
                ) {
                    InitialsAvatar(
                        initials = entry.initial,
                        size = 19.dp,
                        textStyle = RepType.avatarTiny,
                        background = Rep.blush2,
                        textColor = Rep.ink(0.68f),
                        borderColor = null,
                    )
                    Text(
                        text = "${entry.user} · ${entry.whenLabel}",
                        color = Rep.ink(0.46f),
                        style = RepType.byline,
                    )
                }
                Spacer(Modifier.height(7.dp))
                Text(
                    text = titleWithYear(entry.work),
                    color = Rep.text,
                    style = RepType.feedTitle,
                    modifier = Modifier.clickable { onOpenWork(entry.work) },
                )
                Spacer(Modifier.height(5.dp))
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(9.dp),
                ) {
                    Stars(rating = entry.rating, fontSize = 12.5.sp)
                    Text(
                        text = entry.work.creator,
                        color = Rep.secondary,
                        style = RepType.credit,
                    )
                }
                Spacer(Modifier.height(9.dp))
                Text(text = entry.text, color = Rep.ink(0.66f), style = RepType.review)
            }
        }
        Spacer(Modifier.height(18.dp))
        HairLine(alpha = 0.07f)
    }
}

/** "Torto Arado 2019" — o ano em 15sp e ink(.38), na mesma linha do título. */
@Composable
private fun titleWithYear(work: Work) = buildAnnotatedString {
    append(work.title)
    append(" ")
    withStyle(SpanStyle(color = Rep.ink(0.38f), fontSize = 15.sp)) {
        append(work.year)
    }
}
