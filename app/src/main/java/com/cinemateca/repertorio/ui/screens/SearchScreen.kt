@file:OptIn(androidx.compose.foundation.layout.ExperimentalLayoutApi::class)

package com.cinemateca.repertorio.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.cinemateca.repertorio.domain.ModeContent
import com.cinemateca.repertorio.domain.Work
import com.cinemateca.repertorio.ui.components.CoverArt
import com.cinemateca.repertorio.ui.components.SearchFieldGlyph
import com.cinemateca.repertorio.ui.components.SectionLabel
import com.cinemateca.repertorio.ui.theme.Rep
import com.cinemateca.repertorio.ui.theme.RepShape
import com.cinemateca.repertorio.ui.theme.RepType

/**
 * Buscar — campo, tags e uma grade de três colunas.
 *
 * A grade é o container rolável da tela inteira: cabeçalho, campo e tags entram
 * como um item de largura cheia. Aninhar um grid vertical dentro de uma
 * LazyColumn não é permitido no Compose, e essa é a forma canônica de resolver.
 */
@Composable
fun SearchScreen(
    content: ModeContent,
    query: String,
    results: List<Work>?,
    onQueryChange: (String) -> Unit,
    onOpenWork: (Work) -> Unit,
    modifier: Modifier = Modifier,
) {
    /** Sem busca digitada, a grade mostra as recomendações do modo. */
    val shown = results ?: content.results

    LazyVerticalGrid(
        columns = GridCells.Fixed(3),
        modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(start = 22.dp, end = 22.dp, top = 18.dp, bottom = 24.dp),
        horizontalArrangement = Arrangement.spacedBy(13.dp),
        verticalArrangement = Arrangement.spacedBy(13.dp),
    ) {
        item(key = "header", span = { GridItemSpan(maxLineSpan) }) {
            Column {
                Text(text = content.searchTitle, color = Rep.text, style = RepType.screenTitle)
                Spacer(Modifier.height(18.dp))
                SearchField(
                    query = query,
                    placeholder = content.searchPlaceholder,
                    onQueryChange = onQueryChange,
                )
                Spacer(Modifier.height(20.dp))
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(7.dp),
                    verticalArrangement = Arrangement.spacedBy(7.dp),
                ) {
                    content.tags.forEach { tag -> Tag(tag) }
                }
                Spacer(Modifier.height(26.dp))
                SectionLabel(
                    if (results != null) "Resultados para $query" else content.searchEyebrow
                )
                Spacer(Modifier.height(13.dp))
            }
        }

        items(shown, key = { it.id }) { work ->
            ResultCell(work = work, onClick = { onOpenWork(work) })
        }
    }
}

/**
 * Campo de busca. É um [BasicTextField] de propósito: o design especifica a
 * moldura, o padding e a tipografia à mão, e um TextField do Material traria
 * decoração que teria de ser desfeita em seguida.
 */
@Composable
private fun SearchField(
    query: String,
    placeholder: String,
    onQueryChange: (String) -> Unit,
    modifier: Modifier = Modifier,
) {
    Row(
        modifier
            .fillMaxWidth()
            .clip(RepShape.button)
            .background(Rep.surface)
            .border(1.dp, Rep.ink(0.09f), RepShape.button)
            .padding(horizontal = 14.dp, vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        SearchFieldGlyph(color = Rep.ink(0.38f))
        BasicTextField(
            value = query,
            onValueChange = onQueryChange,
            modifier = Modifier.weight(1f),
            textStyle = RepType.input.copy(color = Rep.text),
            cursorBrush = SolidColor(Rep.accent),
            singleLine = true,
            keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
            decorationBox = { inner ->
                if (query.isEmpty()) {
                    Text(text = placeholder, color = Rep.ink(0.35f), style = RepType.input)
                }
                inner()
            },
        )
    }
}

@Composable
private fun Tag(label: String) {
    Text(
        text = label,
        color = Rep.secondary,
        style = RepType.tag,
        modifier = Modifier
            .clip(RepShape.pill)
            .border(1.dp, Rep.secondaryBorder, RepShape.pill)
            .padding(horizontal = 12.dp, vertical = 6.dp),
    )
}

/** Célula da grade: capa 2/3, título clicável e o crédito curto. */
@Composable
private fun ResultCell(
    work: Work,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    Column(modifier) {
        CoverArt(
            url = work.coverUrl,
            modifier = Modifier
                .fillMaxWidth()
                .aspectRatio(2f / 3f)
                .clickable(onClick = onClick),
        )
        Spacer(Modifier.height(8.dp))
        Text(
            text = work.title,
            color = Rep.text,
            style = RepType.gridTitle,
            maxLines = 2,
            overflow = TextOverflow.Ellipsis,
            modifier = Modifier.clickable(onClick = onClick),
        )
        Spacer(Modifier.height(3.dp))
        // Autor e ano em Texts separados: o ano é curto e informativo, e não pode
        // ser o que some quando o nome do autor é longo demais para a coluna.
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(
                text = work.creatorShort.ifBlank { work.creator },
                modifier = Modifier.weight(1f, fill = false),
                color = Rep.ink(0.4f),
                style = RepType.gridMeta,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            if (work.year.isNotBlank()) {
                Text(
                    text = " · ${work.year}",
                    color = Rep.ink(0.4f),
                    style = RepType.gridMeta,
                    maxLines = 1,
                )
            }
        }
    }
}
