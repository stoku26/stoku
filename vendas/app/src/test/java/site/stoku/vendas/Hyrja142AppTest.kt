package site.stoku.vendas

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

/**
 * Hyrja 142 (kontrolli i plotë, web v384): emaili i regjistrimit i takon vetëm llogarisë që e hapi; serverit i kërkohen vetëm fotot e të njohurve.
 * gradle -p vendas :app:testPlayDebugUnitTest --tests site.stoku.vendas.Hyrja142AppTest
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], application = ProvaApp::class)
class Hyrja142AppTest {
    @Test fun emailiIRegjistrimitIKesajLlogarie() {
        Emaili.pasRegjistrimit(" Arta@Post.com ", " Arta ")
        assertEquals("arta|arta@post.com", StokuApp.prefsOse("email_i_ri", ""))
        assertEquals("arta@post.com", Emaili.emailiIRegjistrimit("arta|arta@post.com", "Arta"))
        assertEquals("llogari tjetër në të njëjtin telefon", "", Emaili.emailiIRegjistrimit("arta|arta@post.com", "besa"))
        assertEquals("", Emaili.emailiIRegjistrimit("arta|arta@post.com", null))
        assertEquals("vlera e vjetër, pa emër", "arta@post.com", Emaili.emailiIRegjistrimit("arta@post.com", "besa"))
        Emaili.pasRegjistrimit("", ""); assertEquals("", StokuApp.prefsOse("email_i_ri", ""))
    }

    @Test fun fototVetemTeNjohurit() {
        assertEquals(listOf("une", "k2", "k1"), Fotot.uidetPerServer("une", listOf("k2", "une"), listOf("k1", "k2")))
        assertEquals("vetëm uid të vlefshme në adresë", listOf("une"), Fotot.uidetPerServer("une", listOf("a,b&x=1", "", "a/b"), listOf("x".repeat(129))))
        val l = Fotot.uidetPerServer("une", (0 until 149).map { "e$it" }, (0 until 400).map { "m$it" })
        assertEquals(150, l.size); assertTrue("ata në ekran kanë përparësi", l.containsAll((0 until 149).map { "e$it" }) && l[0] == "une")
    }
}
