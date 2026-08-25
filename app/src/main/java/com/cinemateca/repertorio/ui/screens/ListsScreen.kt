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
import androidx.compose.ui.unit.dp
import com.cinemateca.repertorio.domain.ModeContent
import com.cinemateca.repertorio.domain.Shelf
import com.cinemateca.repertorio.ui.components.StripedSurface
import com.cinemateca.repertorio.ui.theme.Rep
import com.cinemateca.repertorio.ui.theme.RepShape
import com.cinemateca.repertorio.ui.theme.RepType

/**
 * Listas — "Estantes" em Livros, "Sessões" em Filmes.
 *
 * Cada card abre com uma fileira de cinco mini-capas listradas: no app real
 * elas serão as capas das primeiras obras da lista.
 */
@Composable
fun ListsScreen(
    content: ModeContent,
    onNewList: () -> Unit,
    modifier: Modifier = Modifier,
) {
    LazyColumn(
        modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(start = 22.dp, end = 22.dp, top = 18.dp, bottom = 24.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        item(key = "header") {
            Row(
                Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.Bottom,
                horizontalArrangement = Arrangement.SpaceBetween,
            ) {
                Text(
                    text = content.listsTitle,
                    color = Rep.text,
                    style = RepType.screenTitle,
                    modifier = Modifier.weight(1f),
                )
                Text(
                    text = "+ nova".uppercase(),
                    color = Rep.accent,
                    style = RepType.action,
                    modifier = Modifier
                        .clickable(onClickLabel = "Criar nova lista", onClick = onNewList)
                        .padding(vertical = 4.dp),
                )
            }
            Spacer(Modifier.height(8.dp))
        }

        items(content.shelves, key = { it.id }) { shelf ->
            ShelfCard(shelf)
        }
    }
}

@Composable
private fun ShelfCard(shelf: Shelf, modifier: Modifier = Modifier) {
    Column(
        modifier
            .fillMaxWidth()
            .background(Rep.surface, RepShape.card)
            .border(1.dp, Rep.ink(0.08f), RepShape.card)
            .padding(15.dp)
    ) {
        Row(horizontalArrangement = Arrangement.spacedBy(5.dp)) {
            repeat(shelf.coverCount) {
                StripedSurface(
                    modifier = Modifier.size(width = 40.dp, height = 59.dp),
                    light = Rep.blush3,
                    dark = Rep.blush4,
                    shape = RepShape.miniCover,
                    borderColor = Rep.ink(0.06f),
                )
            }
        }
        Spacer(Modifier.height(13.dp))
        Text(text = shelf.name, color = Rep.text, style = RepType.listName)
        Spacer(Modifier.height(5.dp))
        Text(text = shelf.description, color = Rep.ink(0.6f), style = RepType.listDesc)
        Spacer(Modifier.height(11.dp))
        Text(
            text = shelf.meta.uppercase(),
            color = Rep.ink(0.36f),
            style = RepType.caption,
        )
    }
}
