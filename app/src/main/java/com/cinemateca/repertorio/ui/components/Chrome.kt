package com.cinemateca.repertorio.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import com.cinemateca.repertorio.domain.Mode
import com.cinemateca.repertorio.domain.Tab
import com.cinemateca.repertorio.ui.theme.Rep
import com.cinemateca.repertorio.ui.theme.RepShape
import com.cinemateca.repertorio.ui.theme.RepType

/**
 * O seletor de modo, fixo acima do conteúdo rolável.
 *
 * Trocar de modo troca todo o conteúdo, os títulos, as unidades e as
 * estatísticas — e fecha o detalhe que estiver aberto (quem cuida disso é o
 * ViewModel; aqui só emitimos a escolha).
 */
@Composable
fun ModeSwitcher(
    mode: Mode,
    onSelect: (Mode) -> Unit,
    modifier: Modifier = Modifier,
) {
    Column(modifier.fillMaxWidth().background(Rep.bg)) {
        Row(
            Modifier.padding(start = 22.dp, end = 22.dp, top = 14.dp, bottom = 12.dp),
            horizontalArrangement = Arrangement.spacedBy(4.dp),
        ) {
            Segment(
                active = mode == Mode.LIVROS,
                shape = RepShape.segmentStart,
                label = Mode.LIVROS.label,
                onClick = { onSelect(Mode.LIVROS) },
                modifier = Modifier.weight(1f),
            ) { tint -> BookIcon(size = 15.dp, color = tint) }

            Segment(
                active = mode == Mode.FILMES,
                shape = RepShape.segmentEnd,
                label = Mode.FILMES.label,
                onClick = { onSelect(Mode.FILMES) },
                modifier = Modifier.weight(1f),
            ) { tint -> FilmIcon(size = 15.dp, color = tint) }
        }
        HairLine(alpha = 0.07f)
    }
}

@Composable
private fun Segment(
    active: Boolean,
    shape: Shape,
    label: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    icon: @Composable (Color) -> Unit,
) {
    val tint = if (active) Rep.textOnPrimary else Rep.ink(0.5f)
    val background = if (active) Rep.primary else Color.Transparent
    val border = if (active) Rep.primary else Rep.ink(0.14f)

    Row(
        modifier
            .clip(shape)
            .background(background)
            .border(1.dp, border, shape)
            .clickable(onClickLabel = label, role = Role.Tab, onClick = onClick)
            .padding(vertical = 11.dp),
        horizontalArrangement = Arrangement.Center,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        icon(tint)
        Spacer(Modifier.width(7.dp))
        Text(text = label.uppercase(), color = tint, style = RepType.segment)
    }
}

/**
 * Barra inferior com cinco destinos. O terceiro não é uma aba: é o FAB que
 * abre a bottom sheet de registro.
 *
 * O handoff pede `backdrop-filter: blur(12px)` atrás da barra. Aqui ficou só a
 * cor com 94% de opacidade — o blur de fundo real precisa de RenderEffect
 * (API 31+) e ainda não valeu a complexidade sobre um fundo estático.
 */
@Composable
fun BottomBar(
    tab: Tab,
    detailOpen: Boolean,
    onTab: (Tab) -> Unit,
    onLog: () -> Unit,
    modifier: Modifier = Modifier,
) {
    /** Com o detalhe aberto nenhuma aba fica acesa — ele se sobrepõe a todas. */
    fun isActive(candidate: Tab) = tab == candidate && !detailOpen

    Column(modifier.fillMaxWidth().background(Rep.bgBar)) {
        HairLine(alpha = 0.09f)
        Row(
            Modifier
                .fillMaxWidth()
                .padding(start = 22.dp, end = 22.dp, top = 10.dp, bottom = 12.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            NavButton(
                label = "Diário",
                active = isActive(Tab.FEED),
                onClick = { onTab(Tab.FEED) },
            ) { tint ->
                BookIcon(
                    size = 21.dp,
                    color = tint,
                    strokeWidth = 1.4f,
                    withPageLines = true,
                    filled = isActive(Tab.FEED),
                    cutColor = Rep.bg,
                )
            }

            NavButton(
                label = "Buscar",
                active = isActive(Tab.SEARCH),
                onClick = { onTab(Tab.SEARCH) },
            ) { tint ->
                SearchIcon(size = 21.dp, color = tint)
            }

            Box(
                Modifier
                    .size(44.dp)
                    .clip(RepShape.pill)
                    .background(Rep.primary)
                    .clickable(onClickLabel = "Registrar", role = Role.Button, onClick = onLog),
                contentAlignment = Alignment.Center,
            ) {
                PlusIcon(size = 18.dp, color = Rep.textOnPrimary)
            }

            NavButton(
                label = "Listas",
                active = isActive(Tab.LISTS),
                onClick = { onTab(Tab.LISTS) },
            ) { tint ->
                ListsIcon(size = 21.dp, color = tint)
            }

            NavButton(
                label = "Perfil",
                active = isActive(Tab.PROFILE),
                onClick = { onTab(Tab.PROFILE) },
            ) { tint ->
                ProfileIcon(size = 21.dp, color = tint, filled = isActive(Tab.PROFILE))
            }
        }
    }
}

@Composable
private fun NavButton(
    label: String,
    active: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    icon: @Composable (Color) -> Unit,
) {
    Box(
        modifier
            .clip(RepShape.button)
            .clickable(onClickLabel = label, role = Role.Tab, onClick = onClick)
            .padding(horizontal = 14.dp, vertical = 10.dp),
        contentAlignment = Alignment.Center,
    ) {
        icon(if (active) Rep.text else Rep.ink(0.36f))
    }
}
