package com.cinemateca.repertorio.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.RectangleShape
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.cinemateca.repertorio.domain.Review
import com.cinemateca.repertorio.domain.Work
import coil3.compose.AsyncImage
import com.cinemateca.repertorio.ui.components.StripedSurface
import com.cinemateca.repertorio.ui.components.HairLine
import com.cinemateca.repertorio.ui.components.Histogram
import com.cinemateca.repertorio.ui.components.InitialsAvatar
import com.cinemateca.repertorio.ui.components.SectionLabel
import com.cinemateca.repertorio.ui.components.Stars
import com.cinemateca.repertorio.ui.theme.Rep
import com.cinemateca.repertorio.ui.theme.RepShape
import com.cinemateca.repertorio.ui.theme.RepType

/**
 * Detalhe do título. Sobrepõe a aba atual; sai pelo botão VOLTAR sobre o hero,
 * ou trocando de aba ou de modo.
 */
@Composable
fun DetailScreen(
    work: Work,
    favorite: Boolean,
    onBack: () -> Unit,
    onLog: () -> Unit,
    onToggleFavorite: () -> Unit,
    onAddToList: () -> Unit,
    modifier: Modifier = Modifier,
) {
    LazyColumn(
        modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(top = 18.dp, bottom = 24.dp),
    ) {
        item(key = "hero") {
            Box(
                Modifier
                    .fillMaxWidth()
                    .height(246.dp)
                    .background(Rep.bg)
            ) {
                val hasBackdrop = work.backdropUrl.isNotBlank()
                val heroUrl = if (hasBackdrop) work.backdropUrl else work.coverUrl

                when {
                    heroUrl.isBlank() -> StripedSurface(
                        modifier = Modifier.fillMaxSize(),
                        shape = RectangleShape,
                    )

                    else -> AsyncImage(
                        model = heroUrl,
                        contentDescription = null,
                        modifier = Modifier.fillMaxSize(),
                        // O backdrop já é paisagem: preenche a faixa perdendo quase nada.
                        // Sem ele sobra o pôster, que é 2:3 — cortar para caber decepava
                        // a arte, então ele entra inteiro e a faixa fica com folga nas laterais.
                        contentScale = if (hasBackdrop) ContentScale.Crop else ContentScale.Fit,
                    )
                }
                Text(
                    text = "voltar".uppercase(),
                    color = Rep.ink(0.78f),
                    style = RepType.action,
                    modifier = Modifier
                        .align(Alignment.TopStart)
                        .offset(x = 16.dp, y = 14.dp)
                        .clip(RepShape.pill)
                        .background(Color(0xE0FCF6F0))
                        .border(1.dp, Rep.ink(0.13f), RepShape.pill)
                        .clickable(onClickLabel = "Voltar", role = Role.Button, onClick = onBack)
                        .padding(horizontal = 13.dp, vertical = 6.dp),
                )
            }
        }

        item(key = "body") {
            Column(Modifier.padding(22.dp)) {
                Text(
                    text = work.kindLine.uppercase(),
                    color = Rep.ink(0.4f),
                    style = RepType.kindLine,
                )
                Spacer(Modifier.height(8.dp))
                Text(text = work.title, color = Rep.text, style = RepType.detailTitle)
                Spacer(Modifier.height(8.dp))
                Text(text = work.credits, color = Rep.ink(0.55f), style = RepType.detailMeta)

                // A faixa de notas só aparece quando há nota da comunidade: a
                // Open Library dá média e distribuição, a TMDB só a média, e uma
                // obra recém-catalogada pode não ter nenhuma das duas.
                if (work.average.isNotBlank() || work.distribution.isNotEmpty()) {
                    Spacer(Modifier.height(20.dp))
                    RatingStrip(work)
                }

                Spacer(Modifier.height(20.dp))
                ActionRow(
                    favorite = favorite,
                    onLog = onLog,
                    onToggleFavorite = onToggleFavorite,
                    onAddToList = onAddToList,
                )

                if (work.synopsis.isNotBlank()) {
                    Spacer(Modifier.height(24.dp))
                    Text(text = work.synopsis, color = Rep.ink(0.72f), style = RepType.bodyDetail)
                }

                // Resenhas de quem você segue dependem de servidor. Sem ele a
                // lista vem vazia, e uma seção com título e nada embaixo é pior
                // que seção nenhuma.
                if (work.reviews.isNotEmpty()) {
                    Spacer(Modifier.height(28.dp))
                    SectionLabel("Resenhas de quem você segue")
                    Spacer(Modifier.height(14.dp))
                    work.reviews.forEachIndexed { index, review ->
                        ReviewRow(review)
                        if (index != work.reviews.lastIndex) Spacer(Modifier.height(16.dp))
                    }
                }
            }
        }
    }
}

/** Média à esquerda, distribuição à direita, entre dois divisores. */
@Composable
private fun RatingStrip(work: Work, modifier: Modifier = Modifier) {
    Column(modifier.fillMaxWidth()) {
        HairLine(alpha = 0.09f)
        Row(
            Modifier.fillMaxWidth().padding(vertical = 16.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            if (work.average.isNotBlank()) {
                Column {
                    Text(text = work.average, color = Rep.text, style = RepType.average)
                    Spacer(Modifier.height(3.dp))
                    Text(
                        text = "Média · ${work.ratingsCount}".uppercase(),
                        color = Rep.ink(0.38f),
                        style = RepType.averageLabel,
                    )
                }
            }
            // A TMDB não expõe distribuição por nota; nesse caso fica só a média.
            if (work.distribution.isNotEmpty()) {
                Histogram(
                    values = work.distribution,
                    height = 34.dp,
                    gap = 4.dp,
                    color = Rep.primaryOnDist,
                    modifier = Modifier.weight(1f),
                )
            }
        }
        HairLine(alpha = 0.09f)
    }
}

/** Registrar (largo), favoritar e adicionar a lista (52dp cada). */
@Composable
private fun ActionRow(
    favorite: Boolean,
    onLog: () -> Unit,
    onToggleFavorite: () -> Unit,
    onAddToList: () -> Unit,
    modifier: Modifier = Modifier,
) {
    Row(
        modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(9.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(
            text = "Registrar",
            color = Rep.textOnPrimary,
            style = RepType.button,
            textAlign = TextAlign.Center,
            modifier = Modifier
                .weight(1f)
                .clip(RepShape.button)
                .background(Rep.primary)
                .clickable(onClickLabel = "Registrar", role = Role.Button, onClick = onLog)
                .padding(15.dp),
        )

        Box(
            Modifier
                .size(52.dp)
                .clip(RepShape.button)
                .background(if (favorite) Rep.primarySoft else Color.Transparent)
                .border(
                    1.dp,
                    if (favorite) Rep.primary else Rep.ink(0.13f),
                    RepShape.button,
                )
                .clickable(
                    onClickLabel = if (favorite) "Remover dos favoritos" else "Favoritar",
                    role = Role.Checkbox,
                    onClick = onToggleFavorite,
                ),
            contentAlignment = Alignment.Center,
        ) {
            Text(
                text = "★",
                color = if (favorite) Rep.accent else Rep.ink(0.45f),
                style = RepType.button,
            )
        }

        Box(
            Modifier
                .size(52.dp)
                .clip(RepShape.button)
                .border(1.dp, Rep.ink(0.13f), RepShape.button)
                .clickable(
                    onClickLabel = "Adicionar a uma lista",
                    role = Role.Button,
                    onClick = onAddToList,
                ),
            contentAlignment = Alignment.Center,
        ) {
            Text(text = "+", color = Rep.ink(0.65f), style = RepType.button.copy(fontSize = 19.sp))
        }
    }
}

@Composable
private fun ReviewRow(review: Review, modifier: Modifier = Modifier) {
    Column(modifier.fillMaxWidth()) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            InitialsAvatar(
                initials = review.initial,
                size = 19.dp,
                textStyle = RepType.avatarTiny,
                background = Rep.blush2,
                textColor = Rep.ink(0.68f),
                borderColor = null,
            )
            Text(text = review.user, color = Rep.ink(0.46f), style = RepType.byline)
            Stars(rating = review.rating, fontSize = 11.5.sp)
        }
        Spacer(Modifier.height(8.dp))
        Text(text = review.text, color = Rep.ink(0.66f), style = RepType.reviewDetail)
        Spacer(Modifier.height(16.dp))
        HairLine(alpha = 0.07f)
    }
}

