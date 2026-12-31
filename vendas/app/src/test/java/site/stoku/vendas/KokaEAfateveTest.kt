package site.stoku.vendas

import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.test.assertCountEquals
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.hasScrollToIndexAction
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onAllNodesWithContentDescription
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.isRoot
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performScrollToIndex
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.test.printToString
import androidx.compose.ui.unit.dp
import com.github.takahirom.roborazzi.ExperimentalRoborazziApi
import com.github.takahirom.roborazzi.captureRoboImage
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import site.stoku.logjika.Afatet
import site.stoku.logjika.obj
import site.stoku.vendas.ui.Gjuha
import site.stoku.vendas.ui.StokuTema
import java.time.LocalDate

/** Hyrja 138, 141 (ideja 1 "Vetëm zbehen", masat .9 si web-i): te Afatet butonat e mëdhenj zbehen në vend kur ngjitet lista, të vegjlit dalin pranë titullit; "Afatet" mbetet. Web: v379.js */
@OptIn(ExperimentalRoborazziApi::class)
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [34], qualifiers = "w390dp-h844dp-xhdpi", application = ProvaApp::class)
class KokaEAfateveTest {
    @get:Rule val r = createComposeRule()
    private val vegjlit = listOf("Importo", "Eksporto", "Shto afat", "Fotografo fletën")

    private fun hap(n: Int, gjuha: String = "sq", tema: String = "light") {
        StokuApp.prefs(StokuApp.app).edit().putString("gjuha", gjuha).commit(); Gjuha.nis(StokuApp.app)
        val t = System.currentTimeMillis(); val sot = LocalDate.now()
        Dyqani.vendosPerProve(Gjendja(foldera = listOf(obj("id" to "pije", "emri" to "Pije")), produktet = LinkedHashMap(), pronari = "u1",
            afatet = (0 until n).map { i -> obj("id" to "a$i", "barkodi" to "38900${1000 + i}", "emri" to "Produkti $i", "data" to Afatet.isoNgaData(sot.plusDays(if (i < 3) -1L else i * 3L)),
                "sasia" to 3L, "statusi" to "aktiv", "ndryshuarSe" to t, "furnizuesi" to "Vita") }))
        Llogaria.vendosPerProve(Perdoruesi("u1", "besa"))
        r.setContent { StokuTema(tema) { Rrenja(tema) {} } }
        r.waitForIdle(); r.onAllNodesWithText(Gjuha.t("Afatet"))[0].performClick(); r.waitForIdle()
        r.onNodeWithContentDescription(Gjuha.t("Hiq filtrin")).performClick(); r.waitForIdle() // karta e Ballinës hap "Afër skadimit"
    }
    private fun lista() = r.onNode(hasScrollToIndexAction())
    private fun ngjit(dp: Float) { lista().performSemanticsAction(SemanticsActions.ScrollBy) { it(0f, dp * 2f * 0.9f) }; r.waitForIdle() } // xhdpi: 1 dp = 2 px, faqja .9
    private fun foto(e: String) { r.onAllNodes(isRoot()).let { it[it.fetchSemanticsNodes().size - 1] }.captureRoboImage("build/pamjet/$e.png") }
    private fun titulliSiper() = r.onAllNodesWithText(Gjuha.t("Afatet")).let { l -> (0 until l.fetchSemanticsNodes().size).map { l[it].getUnclippedBoundsInRoot() }.filter { it.top < 60.dp } }

    @Test fun vetemZbehen() {
        hap(30)
        foto("koka-1-fillimi")
        r.onAllNodesWithContentDescription("Fotografo fletën").assertCountEquals(0) // të vegjlit s'janë ende
        val para = titulliSiper().single()
        // Hyrja 141: të njëjtat masa si web-i me "Normale" (zoom .9): butoni "Shto" 65 → 58.5, anash 20 → 18
        r.onNodeWithContentDescription("Shto afat").fetchSemanticsNode().boundsInRoot.let { assertEquals(58.5f, it.height / 2, 0.6f); assertEquals(372f, it.right / 2, 0.6f) } // në px: dp-të e nyjës janë veç .9
        ngjit(60f); foto("koka-2-zbehen")
        r.onAllNodesWithContentDescription("Fotografo fletën").assertCountEquals(0)
        r.mainClock.autoAdvance = false
        lista().performSemanticsAction(SemanticsActions.ScrollBy) { it(0f, 200f) }
        r.mainClock.advanceTimeBy(260); foto("koka-3-dalin")
        r.mainClock.autoAdvance = true; r.waitForIdle(); foto("koka-4-vegjlit")
        vegjlit.forEach { r.onAllNodesWithContentDescription(it).assertCountEquals(1); r.onNodeWithContentDescription(it).assertIsDisplayed() }
        val pas = titulliSiper().single()
        assertEquals("titulli në vend", para.left.value, pas.left.value, 0.5f)
        val b = vegjlit.map { r.onNodeWithContentDescription(it).getUnclippedBoundsInRoot() }
        assertTrue("titulli s'i prek butonat", pas.right <= b[0].left)
        b.zipWithNext().forEach { (x, y) -> assertTrue("radha", x.right <= y.left) }
        assertTrue("brenda ekranit", b.last().right <= 414.dp)
        // Filtrat mbeten nën titull edhe thellë në listë; filtri i ri e nis listën nga i pari
        lista().performScrollToIndex(20); r.waitForIdle(); foto("koka-5-thelle")
        assertTrue(r.onNode(hasSetTextAction()).getUnclippedBoundsInRoot().top < 110.dp)
        r.onNodeWithContentDescription("Filtro").performClick(); r.waitForIdle()
        r.onNodeWithText("Në rregull").performClick(); r.waitForIdle(); foto("koka-6-dritarja")
        r.onNodeWithText("Trego 19 afate").performScrollTo().performClick(); r.waitForIdle(); foto("koka-6-filtri")
        r.onNodeWithText("Produkti 11").assertIsDisplayed()
        r.onNodeWithContentDescription("Fotografo fletën").assertIsDisplayed()
        // Eksporto i vogël hap dritaren; kërkimi me pak rezultate e mban kokën të vogël
        r.onNodeWithContentDescription("Eksporto").performClick(); r.waitForIdle()
        r.onNodeWithText("Eksporto afatet").assertExists()
        r.onNodeWithText("Anulo").performClick(); r.waitForIdle()
        r.onNode(hasSetTextAction()).performTextInput("Produkti 29"); r.waitForIdle(); foto("koka-6-kerkimi")
        r.onNodeWithContentDescription("Fotografo fletën").assertIsDisplayed()
        assertTrue(r.onNode(hasSetTextAction()).getUnclippedBoundsInRoot().top < 110.dp)
        r.onNodeWithContentDescription("Hiq filtrin").performClick(); r.waitForIdle()
        r.onAllNodesWithContentDescription("Hiq filtrin").assertCountEquals(0)
        ngjit(-3000f) // me gisht deri sipër
        r.onAllNodesWithContentDescription("Fotografo fletën").assertCountEquals(0)
        foto("koka-9-siper"); val b0 = r.onAllNodesWithText("Fotografo fletën").let { l -> (0 until l.fetchSemanticsNodes().size).map { l[it].getUnclippedBoundsInRoot() } }
        assertTrue("butoni i madh u kthye: $b0 " + r.onRoot(useUnmergedTree = true).printToString().lines().filter { "Text" in it || "Descr" in it }.joinToString(" "), b0.size == 1 && b0[0].top > 60.dp && b0[0].bottom < 260.dp)
    }

    /** Hyrja 140: rrotullimi 3D te telefoni i vërtetë e zmadhonte kartën sa ekrani, por pamjet e provave s'e tregojnë: s'lejohet fare */
    @Test fun paRrotullim3D() {
        val me = java.io.File("src/main/java").walk().filter { it.extension == "kt" }.filter { f -> Regex("rotationX|rotationY|cameraDistance").containsMatchIn(f.readText()) }.map { it.name }.toList()
        assertTrue("rrotullim 3D te $me", me.isEmpty() && java.io.File("src/main/java").isDirectory)
    }

    /** Lista e shkurtër: rrëshqet pak dhe s'zhduket asgjë */
    @Test fun listaEShkurter() {
        hap(2); ngjit(2000f); foto("koka-7-shkurt")
        r.onAllNodesWithContentDescription("Fotografo fletën").assertCountEquals(0)
        r.onNodeWithContentDescription("Shto afat").assertExists()
    }

    @Test @Config(qualifiers = "w320dp-h640dp-xhdpi") fun anglishtEkraniIVogel() {
        hap(30, "en", "dark"); lista().performScrollToIndex(12); r.waitForIdle(); foto("koka-8-anglisht")
        val t = titulliSiper().single(); val b = vegjlit.map { r.onNodeWithContentDescription(Gjuha.t(it)).getUnclippedBoundsInRoot() }
        assertTrue("titulli s'i prek butonat", t.right <= b[0].left); assertTrue("brenda ekranit", b.last().right <= 336.dp)
        b.forEach { assertTrue("aq i gjerë sa ikona", it.right - it.left >= 22.dp) }
    }
}
