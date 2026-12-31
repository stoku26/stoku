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
            val keq = h.map { if (it.emri != pjesa) it else Xlsx.Hyrje(it.emri, String(it.te, Charsets.UTF_8).replace(Regex("<(worksheet|workbook|Relationships) ")) { m -> "<!DOCTYPE x [<!ENTITY a \"b\">]>" + m.value }.toByteArray()) }
            assertEquals(pjesa, "jo-xlsx", try { Xlsx.read(Xlsx.zip(keq)); null } catch (e: Xlsx.GabimXlsx) { e.kodi })
        }
    }

    /** Web v384 (v384-grupi.js, 9): te administratori "e kontrolluar" (s) s'pranohet nga kujtesa e grupit, që e shkruan çdo anëtar */
    @Test fun ngaGrupiPaTeKontrolluarat() {
        val rreme = mapOf<String, Any?>("777" to obj("e" to "Emër i rremë", "f" to "", "k" to 9L, "s" to 1L), "778" to obj("x" to 1L, "s" to 1L, "k" to 9L),
            "779" to obj("e" to "Kos i kolegut", "f" to "", "k" to 5L, "n" to "besa"), "780" to obj("e" to "Në pritje", "f" to "", "k" to 6L, "s" to 1L, "r" to 1L), "781" to null, "782" to "x")
        assertEquals(setOf("779", "780", "781", "782"), Kujtesa.paTeKontrolluarat(rreme).keys)
        val k = Kujtesa(null); k.bashko(mapOf("778" to obj("e" to "Djathë", "f" to "", "k" to 1L, "s" to 1L)))
        k.bashko(Kujtesa.paTeKontrolluarat(rreme))
        assertEquals(setOf("778", "779", "780"), k.hyrjePerGrup(listOf("777", "778", "779", "780")).keys)
        assertEquals("Djathë", k.hyrjePerGrup(listOf("778"))["778"]!!["e"])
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
