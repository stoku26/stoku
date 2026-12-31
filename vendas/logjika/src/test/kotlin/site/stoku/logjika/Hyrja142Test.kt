package site.stoku.logjika

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Test
import java.text.Collator
import java.util.concurrent.Callable
import java.util.concurrent.Executors
import kotlin.random.Random

/** Hyrja 142 (kontrolli i plotë, web v384): barkodi që ruhet, etiketa me shenja të panjohura, Excel-i me DOCTYPE, renditja nga disa fije */
class Hyrja142Test {
    @Test fun barkodiQeRuhet() {
        listOf("3890000000011", "A-1/2", "ABC:1", "x".repeat(64), "Ñ1").forEach { assertNull(it, Afatet.gabimiIBarkodit(it)) }
        assertEquals("Shkruaj barkodin.", Afatet.gabimiIBarkodit(""))
        assertEquals("Barkodi është shumë i gjatë.", Afatet.gabimiIBarkodit("1".repeat(65)))
        listOf("389 001", "a\tb", "a\u00A0b", "f1::389", "a\nb").forEach { assertEquals(it, "Barkodi s'mund të ketë hapësira ose \"::\".", Afatet.gabimiIBarkodit(it)) }
    }

    /** Më parë "Ñ12" e rrëzonte etiketën PDF (indeks jashtë tabelës) */
    @Test fun etiketaMeShenjaTePanjohura() {
        listOf("Ñ12", "Ð", "Ó-9", "abÒ", "Кефир").forEach { assertNull(it, Barkodi.code128(it)); assertNull(it, Barkodi.koduar(it)) }
        listOf("AB-12", "abc def", "\tA").forEach { assertNotNull(it, Barkodi.code128(it)) }
    }

    /** Një skedar me <!DOCTYPE …> (entitete që zgjerohen pa fund) refuzohet para se ta lexojë XML-ja */
    @Test fun exceliMeDoctype() {
        val h = Xlsx.hyrjetEBuild(listOf(obj("barkodi" to "1", "emri" to "Kos", "sasia" to 1L)))
        assertEquals("Kos", Xlsx.read(Xlsx.zip(h))[0].rows[1][1])
        for (pjesa in listOf("xl/worksheets/sheet1.xml", "xl/workbook.xml", "xl/_rels/workbook.xml.rels")) {
            val keq = h.map { if (it.emri != pjesa) it else Xlsx.Hyrje(it.emri, String(it.te, Charsets.UTF_8).replaceFirst(Regex("<(worksheet|workbook|Relationships)")) { m -> "<!DOCTYPE x [<!ENTITY a \"b\">]>" + m.value }.toByteArray()) }
            assertEquals(pjesa, "jo-xlsx", try { Xlsx.read(Xlsx.zip(keq)); null } catch (e: Xlsx.GabimXlsx) { e.kodi })
        }
    }

    @Test fun renditjaNgaDisaFije() {
        val emrat = listOf("Zana", "ëmbël", "Çaj", "Cigare", "dhi", "Djathë", "Shah", "Sapun", "xixë", "Xhem", "Ujë", "uji", "Qumësht", "Kos", "kafe", "Limon")
        val pritet = emrat.sortedWith(Renditesi(Collator.TERTIARY))
        val r = Renditesi(Collator.TERTIARY)
        val ex = Executors.newFixedThreadPool(8)
        try {
            ex.invokeAll(List(48) { i -> Callable { (0 until 200).firstNotNullOfOrNull { k -> emrat.shuffled(Random(i * 1000 + k)).sortedWith(r).takeIf { it != pritet } } } })
                .forEach { assertNull(it.get()) }
        } finally { ex.shutdownNow() }
    }
}
