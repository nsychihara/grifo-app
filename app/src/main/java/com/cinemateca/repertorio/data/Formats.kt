package com.cinemateca.repertorio.data

import java.util.Locale

/**
 * Números no formato do design: vírgula decimal, ponto de milhar, "8,4 mil".
 * Locale fixo em pt-BR — o app é escrito em português e o desenho conta com isso.
 */
object Formats {

    private val PT_BR = Locale.forLanguageTag("pt-BR")

    /** Nota média numa escala de 5: 4.23 -> "4,2". */
    fun average(value: Double): String = String.format(PT_BR, "%.1f", value)

    /** Contagem de votos: 842 -> "842", 8412 -> "8,4 mil", 1240000 -> "1,2 mi". */
    fun compactCount(value: Int): String = when {
        value >= 1_000_000 -> String.format(PT_BR, "%.1f mi", value / 1_000_000.0)
        value >= 1_000 -> String.format(PT_BR, "%.1f mil", value / 1_000.0)
        else -> value.toString()
    }

    /** Inteiro com ponto de milhar: 11482 -> "11.482". */
    fun grouped(value: Int): String = String.format(PT_BR, "%,d", value)

    /** Minutos em horas cheias, como "246h". */
    fun hours(minutes: Int): String = "${minutes / 60}h"

    /**
     * Distribuição de notas em porcentagem da barra mais alta, que é como o
     * design desenha o histograma (a maior sempre em 100%).
     */
    fun distribution(counts: Map<Int, Int>): List<Int> {
        val bars = (1..5).map { counts[it] ?: 0 }
        val top = bars.maxOrNull() ?: 0
        if (top == 0) return emptyList()
        // Zero continua zero: quem não recebeu nenhuma nota não ganha barra.
        return bars.map { (it * 100.0 / top).toInt() }
    }

    /** "5h", "ontem", "terça" — o carimbo de tempo do feed. */
    fun relativeLabel(millisAgo: Long): String {
        val minutes = millisAgo / 60_000
        val hours = minutes / 60
        val days = hours / 24
        return when {
            minutes < 1 -> "agora"
            minutes < 60 -> "${minutes}min"
            hours < 24 -> "${hours}h"
            days == 1L -> "ontem"
            days < 7 -> "há $days dias"
            else -> "há ${days / 7} sem"
        }
    }
}
