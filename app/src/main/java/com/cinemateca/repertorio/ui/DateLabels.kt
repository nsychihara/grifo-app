package com.cinemateca.repertorio.ui

import java.time.DayOfWeek
import java.time.LocalDate

/**
 * As duas datas que aparecem no app, no formato exato do handoff.
 *
 * Escritas à mão em vez de via DateTimeFormatter porque o desenho pede
 * "Quinta, 20 ago" — os padrões de locale do pt-BR devolvem "quinta-feira,
 * 20 de ago." e a diferença apareceria na tela.
 */
object DateLabels {

    private val WEEKDAYS = mapOf(
        DayOfWeek.MONDAY to "Segunda",
        DayOfWeek.TUESDAY to "Terça",
        DayOfWeek.WEDNESDAY to "Quarta",
        DayOfWeek.THURSDAY to "Quinta",
        DayOfWeek.FRIDAY to "Sexta",
        DayOfWeek.SATURDAY to "Sábado",
        DayOfWeek.SUNDAY to "Domingo",
    )

    private val MONTHS = listOf(
        "jan", "fev", "mar", "abr", "mai", "jun",
        "jul", "ago", "set", "out", "nov", "dez",
    )

    /** Cabeçalho do Diário: "Quinta, 20 ago" (a tela exibe em caixa alta). */
    fun diaryHeader(date: LocalDate): String =
        "${WEEKDAYS.getValue(date.dayOfWeek)}, ${date.dayOfMonth} ${MONTHS[date.monthValue - 1]}"

    /** Data da bottom sheet: "Hoje, 20 ago". */
    fun sheetDate(date: LocalDate): String =
        "Hoje, ${date.dayOfMonth} ${MONTHS[date.monthValue - 1]}"
}
