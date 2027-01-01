package site.stoku.vendas

import org.json.JSONArray
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

/**
 * Hyrja 144 (web v386): raportet e gabimeve te radha.
 * gradle -p vendas :app:testPlayDebugUnitTest --tests site.stoku.vendas.GabimetTest
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], application = ProvaApp::class)
class GabimetTest {
    private val ctx get() = StokuApp.app
    private fun radha() = JSONArray(StokuApp.prefsOse("gabimet_radha", "[]"))

    @Test fun rrezimiRuhetMeGjurmen() {
        val e = IllegalStateException("jashtë", NullPointerException("brenda"))
        Gabimet.ngaRrezimi(ctx, "main", e)
        val o = radha().getJSONObject(0)
        assertEquals("android", o.getString("ku")); assertEquals(BuildConfig.VERSION_NAME, o.getString("v"))
        assertTrue(o.getString("teksti").startsWith("thread main\njava.lang.IllegalStateException"))
        assertTrue(o.getString("teksti").contains("Caused by: java.lang.NullPointerException"))
        assertTrue(o.getString("sistemi").contains("Android")); assertTrue(o.getString("pajisja").isNotBlank())
        Gabimet.ngaRrezimi(ctx, "main", e) // i njëjti rrëzim prapë: numërohet, s'e mbush radhën
        assertEquals(1, radha().length()); assertEquals(2, radha().getJSONObject(0).getInt("n"))
    }

    @Test fun radhaSMbushetPaFund() {
        for (i in 0 until 25) Gabimet.shto(ctx, "gabimi $i")
        assertEquals(10, radha().length()); assertEquals("gabimi 24", radha().getJSONObject(9).getString("teksti"))
    }

    @Test fun rrezimiIVersionitTeVjeterRaportohetNjeHere() {
        Gabimet.nis(ctx, "versioni 1.0.84\nthread main\njava.lang.Error\nat a.b(SourceFile:1)")
        val o = radha().getJSONObject(0)
        assertEquals("1.0.84", o.getString("v")); assertEquals("thread main\njava.lang.Error\nat a.b(SourceFile:1)", o.getString("teksti"))
        assertEquals("po", StokuApp.prefsOse("rrezimi_i_fundit", ""))
        Gabimet.nis(ctx, "po"); assertEquals(1, radha().length())
    }

    @Test fun vetemGabimetEKodit() {
        assertTrue(Gabimet.iKodit(NullPointerException())); assertTrue(Gabimet.iKodit(IllegalStateException(IndexOutOfBoundsException())))
        assertFalse(Gabimet.iKodit(java.net.UnknownHostException())); assertFalse(Gabimet.iKodit(RuntimeException(java.io.IOException())))
        assertFalse(Gabimet.iKodit(kotlinx.coroutines.CancellationException("x")))
        assertFalse(Gabimet.ngaGabimi(ctx, java.net.SocketTimeoutException())); assertEquals(0, radha().length())
    }

    @Test fun listaENjoftimi() {
        val l = Gabimet.ngaJson(JSONArray("""[{"id":"a","ku":"ora","v":"1.0.66","titulli":"","teksti":"X\nat y","n":4,"pare":1,"fundit":2,"kush":[{"emri":"agim"},{"emri":""}]},{"ku":"pa id"},5]"""))
        assertEquals(1, l.size); assertEquals("X", l[0].titulli); assertEquals(listOf("agim", ""), l[0].kush); assertEquals(4, l[0].n)
        assertTrue(Gabimet.ngaJson(null).isEmpty())
        assertEquals("gabimet", Njoftimet.tabiNgaUrl("./index.html#gabimet")); assertEquals("grupi", Njoftimet.tabiNgaUrl("./index.html#ekipa-njoftimet"))
        assertTrue("njoftimi i gabimit s'fiket", Njoftimet.lejohetLloji(Njoftimet.llojiINjoftimit("gabim", "gabim-1", "njoftim", "Stoku · Gabim")))
    }
}
