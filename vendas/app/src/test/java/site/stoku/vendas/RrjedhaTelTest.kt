package site.stoku.vendas

import androidx.activity.OnBackPressedDispatcher
import androidx.activity.compose.LocalOnBackPressedDispatcherOwner
import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.assertIsFocused
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.longClick
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performImeAction
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.text.input.ImeAction
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import site.stoku.logjika.Afatet
import site.stoku.logjika.Bashkimi
import site.stoku.logjika.Obj
import site.stoku.logjika.obj
import site.stoku.vendas.ui.Fusha
import site.stoku.vendas.ui.Gjuha
import site.stoku.vendas.ui.Porta
import site.stoku.vendas.ui.StokuTema
import site.stoku.vendas.ui.Toast
import site.stoku.vendas.ui.ToastPamja
import java.time.LocalDate

/**
 * Hyrja 133 (pronari 22.12.2026: "komplet android appin e bon check per bugs"): prekjet që një pamje s'i kap.
 * gradle -p vendas :app:testPlayDebugUnitTest --tests site.stoku.vendas.RrjedhaTelTest
 */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [34], qualifiers = "w390dp-h844dp-xhdpi", application = ProvaApp::class)
class RrjedhaTelTest {
    @get:Rule val r = createComposeRule()
    private var mbrapa: OnBackPressedDispatcher? = null

    private fun gjuha(k: String) { StokuApp.prefs(StokuApp.app).edit().putString("gjuha", k).commit(); Gjuha.nis(StokuApp.app) }

    @Before fun nis() { gjuha("sq"); Toast.pastro() }
    @After fun mbaro() {
        LeximiAI.lexoPerProve = null; Toast.pastro()
        Regjistri.vendosPerProve("", false, emptyMap())
        Llogaria.vendosPerProve(Perdoruesi("u1", "besa"))
    }

    private fun data(n: Long) = Afatet.isoNgaData(LocalDate.now().plusDays(n))
    private fun mbush() {
        val t = System.currentTimeMillis()
        val p = obj("kategoriaId" to "pije", "barkodi" to "389001000", "emri" to "Ujë Rugove 1.5L", "sasia" to 3L, "prekurSe" to t)
        Dyqani.vendosPerProve(Gjendja(foldera = listOf(obj("id" to "pije", "emri" to "Pije")),
            produktet = linkedMapOf<String, Obj>(Bashkimi.celesi("pije", p["barkodi"]) to p),
            afatet = listOf(
                obj("id" to "a1", "barkodi" to "389001000", "emri" to "Kos Vita 500g", "data" to data(-2), "sasia" to 3L, "statusi" to "aktiv", "ndryshuarSe" to t),
                obj("id" to "a2", "barkodi" to "389001001", "emri" to "Mars 51g", "data" to data(5), "sasia" to 6L, "statusi" to "aktiv", "ndryshuarSe" to t)
            ), pronari = "u1"))
        Llogaria.vendosPerProve(Perdoruesi("u1", "besa"))
    }

    private fun hap(content: @Composable () -> Unit) {
        r.setContent { StokuTema("light") { mbrapa = LocalOnBackPressedDispatcherOwner.current?.onBackPressedDispatcher; content() } }
        r.waitForIdle()
    }
    private fun sa(t: String) = r.onAllNodesWithText(t).fetchSemanticsNodes(atLeastOneRootRequired = false).size
    private fun saMe(t: String) = r.onAllNodesWithText(t, substring = true).fetchSemanticsNodes(atLeastOneRootRequired = false).size
    private fun kliko(t: String) { r.onAllNodesWithText(t)[0].performClick(); r.waitForIdle() }
    private fun shtypMbrapa() { r.runOnUiThread { mbrapa!!.onBackPressed() }; r.waitForIdle() }

    /** "Afat i ri" → "Ruaj afatin" pa asgjë: mesazhi duhet të dalë edhe brenda dritares (më parë vetëm prapa saj, ku s'shihej) */
    @Test fun mesazhiDelMbiDritare() {
        mbush()
        hap { Rrenja("light") {} }
        kliko("Afatet")
        r.onNodeWithContentDescription("Shto afat").performClick(); r.waitForIdle()
        kliko("Ruaj afatin")
        assertEquals("mesazhi te ekrani dhe te dritarja", 2, sa("Shkruaj barkodin ose emrin e produktit."))
    }

    /** Dy ToastPamja njëherësh (ekrani + dritarja): kur e para e mbyll njoftimin, e dyta s'duhet të mbetet hapur */
    @Test fun njoftimiMbylletKudo() {
        var dyta by mutableStateOf(false)
        hap { Column { ToastPamja(); if (dyta) ToastPamja() } }
        r.runOnUiThread { Toast.trego("Provë njoftimi", 1000) }; r.waitForIdle()
        assertEquals(1, sa("Provë njoftimi"))
        r.runOnUiThread { dyta = true }; r.waitForIdle()
        assertEquals(2, sa("Provë njoftimi"))
        r.mainClock.advanceTimeBy(1500); r.waitForIdle()
        assertEquals("asnjë njoftim i mbetur", 0, sa("Provë njoftimi"))
    }

    /** Butoni i tastierës te fushat pa veprim të vetin: Next → fusha tjetër (më parë s'bënte asgjë) */
    @Test fun butoniITastieres() {
        var a by mutableStateOf(""); var b by mutableStateOf(""); var c by mutableStateOf(""); var thirrur = 0
        hap { Column {
            Fusha(a, { a = it }, Modifier.testTag("a"), "Një", veprimi = ImeAction.Next)
            Fusha(b, { b = it }, Modifier.testTag("b"), "Dy", veprimi = ImeAction.Next, vazhdo = true, kurVeprim = { thirrur++ })
            Fusha(c, { c = it }, Modifier.testTag("c"), "Tre")
        } }
        r.onNodeWithTag("a").performClick(); r.waitForIdle()
        r.onNodeWithTag("a").performImeAction(); r.waitForIdle()
        r.onNodeWithTag("b").assertIsFocused()
        r.onNodeWithTag("b").performImeAction(); r.waitForIdle()
        r.onNodeWithTag("c").assertIsFocused()
        assertEquals("veprimi i fushës bëhet gjithsesi", 1, thirrur)
    }

    /** "Mbrapa" gjatë zgjedhjes së afateve e mbyll zgjedhjen dhe mbetet te Afatet */
    @Test fun mbrapaMbyllZgjedhjen() {
        mbush()
        hap { Rrenja("light") {} }
        kliko("Malli"); kliko("Afatet") // nga Malli "Afatet" është vetëm tabi (te Ballina është edhe karta)
        if (sa("Kos Vita 500g") == 0) throw AssertionError("ekrani: " + r.onAllNodes(androidx.compose.ui.test.SemanticsMatcher.keyIsDefined(androidx.compose.ui.semantics.SemanticsProperties.Text))
            .fetchSemanticsNodes().joinToString(" | ") { it.config[androidx.compose.ui.semantics.SemanticsProperties.Text].joinToString(" ") }.take(1500) + " · afate: " + Dyqani.g.afatet.size)
        r.onAllNodesWithText("Kos Vita 500g")[0].performTouchInput { longClick() }; r.waitForIdle()
        assertEquals(1, sa("1 e zgjedhur"))
        shtypMbrapa()
        assertEquals(0, sa("1 e zgjedhur"))
        r.onNodeWithContentDescription("Shto afat").assertExists()
    }

    /** "Mbrapa" nga "Krijo llogari" kthen te hyrja (më parë e mbyllte aplikacionin); rregullat duken para se të shkruhet */
    @Test fun mbrapaNgaKrijoLlogari() {
        Llogaria.vendosPerProve(null)
        hap { Porta() }
        val rregullat = "Emri: të paktën 3 shkronja ose numra, pa hapësira. Fjalëkalimi: të paktën 6 shenja."
        assertEquals(0, sa(rregullat))
        kliko("Krijo llogari")
        assertEquals(1, sa("Kam llogari")); assertEquals(1, sa(rregullat))
        shtypMbrapa()
        assertEquals(0, sa("Kam llogari")); assertEquals(0, sa(rregullat))
        assertEquals(1, sa("Krijo llogari"))
    }

    /** Hyrja 136 (web v377): hyrja me emër ose email, regjistrimi kërkon emailin, resetimi me email (pa administratorin) */
    @Test fun hyrjaMeEmail() {
        Llogaria.vendosPerProve(null)
        hap { Porta() }
        assertEquals(1, sa("Emri i përdoruesit ose emaili"))
        kliko("Krijo llogari")
        assertEquals(1, sa("Emaili")); assertEquals(1, sa("Emri i përdoruesit"))
        shtypMbrapa()
        kliko("Ke harruar fjalëkalimin?")
        assertEquals(1, sa("Shkruaj emrin e përdoruesit ose emailin. Të vjen një kod me email dhe e vendos fjalëkalimin e ri."))
        assertEquals(1, sa("Dërgo kodin"))
    }

    /** Dritarja "Shto emailin" */
    @Test fun dritarjaEEmailit() {
        Llogaria.vendosPerProve(Perdoruesi("u1", "besa"))
        Emaili.gjendja.value = Emaili.Gjendja("", false, true)
        Emaili.dritarja.value = Emaili.Dritarja(false, "", false)
        hap { site.stoku.vendas.ui.DritarjaEEmailit() }
        assertEquals(1, sa("Shto emailin")); kliko("Dërgo kodin"); assertEquals(1, sa("Shkruaj emailin."))
        kliko("Mbyll"); assertEquals(null, Emaili.dritarja.value)
        assertEquals(true, Emaili.iVlefshem("Agim.B@gmail.com")); assertEquals(false, Emaili.iVlefshem("agim@gmail")); assertEquals(false, Emaili.iVlefshem("a@stoku-app.local"))
        Emaili.harro()
    }

    /** Kontrollo fletën me shumë rreshta: "Ruaj" me një rresht pa datë zbret vetë te ai rresht (lista krijon vetëm ata që duken) */
    @Test fun fletaZbretTeRreshtiIPaplote() {
        mbush()
        val ctx = StokuApp.app
        val f = java.io.File(ctx.cacheDir, "fleta-rrjedha.jpg")
        f.outputStream().use { android.graphics.Bitmap.createBitmap(600, 800, android.graphics.Bitmap.Config.ARGB_8888).compress(android.graphics.Bitmap.CompressFormat.JPEG, 80, it) }
        val uri = android.net.Uri.fromFile(f)
        org.robolectric.Shadows.shadowOf(ctx.contentResolver).registerInputStreamSupplier(uri) { java.io.FileInputStream(f) }
        LeximiAI.lexoPerProve = { _ ->
            LeximiAI.Rez.Ok((1..30).map { i -> obj("barkodi" to (389100000 + i).toString(), "emri" to "Produkti $i", "data" to if (i == 25) "" else data(i.toLong()), "sasia" to 1L) }
                .map { Afatet.normalizoRreshtin(it) })
        }
        hap { site.stoku.vendas.ui.FletaEkrani(uri, {}) }
        for (i in 0 until 400) { r.waitForIdle(); if (sa("Ruaj 30 afate") > 0) break; Thread.sleep(50) }
        assertEquals("u lexuan 30 rreshta", 1, sa("Ruaj 30 afate"))
        assertEquals("rreshti 25 s'është krijuar ende", 0, saMe("Rreshti 25"))
        kliko("Ruaj 30 afate")
        r.mainClock.advanceTimeBy(1500); r.waitForIdle()
        assertEquals("lista zbriti te rreshti pa datë", 1, saMe("Rreshti 25"))
        assertEquals("asgjë s'u ruajt", 2, Dyqani.g.afatet.size)
    }

    /** Pronari (22.12.2026): çka pret kontrollin e sheh vetëm administratori */
    @Test fun pritjaVetemTeAdministratori() {
        mbush()
        val t = System.currentTimeMillis()
        val hyrjet = mapOf(
            "3890010001" to obj("e" to "Kos Vita 500g", "f" to "Vita", "k" to t - 100000, "s" to 1L),
            "furnizuesi Vita" to obj("e" to "Vita", "f" to "", "k" to t - 300000, "s" to 1L),
            "3890020001" to obj("e" to "Ajvar Podravka 350g", "f" to "Podravka", "k" to t - 1000, "n" to "agim")
        )
        Regjistri.vendosPerProve("besa", false, hyrjet)
        hap { Rrenja("light") {} }
        kliko("Cilësimet"); kliko("Malli")
        if (sa("Renditja e produkteve") == 0 && sa("RENDITJA E PRODUKTEVE") == 0) { val l = r.onAllNodesWithText("Malli"); l[l.fetchSemanticsNodes().size - 1].performClick(); r.waitForIdle() }
        assertEquals("përdoruesi i zakonshëm s'i sheh", 0, sa("Produktet e reja")); assertEquals(0, sa("Furnizuesit e rinj"))
        r.runOnUiThread { Llogaria.vendosPerProve(Perdoruesi(site.stoku.logjika.Lejet.ADMIN_UID, "duli96")); Regjistri.vendosPerProve("duli96", true, hyrjet) }; r.waitForIdle()
        assertEquals("administratori i sheh", 1, sa("Produktet e reja"))
        r.runOnUiThread { Llogaria.vendosPerProve(Perdoruesi("u1", "besa")) }; r.waitForIdle()
        assertEquals("pas ndërrimit të llogarisë zhduken menjëherë", 0, sa("Produktet e reja"))
    }

    /** Emrat që i shkruan përdoruesi s'përkthehen në anglisht ("Mars 51g" dilte "March 51g"); datat dhe sasitë po */
    @Test fun emratSPerkthehen() {
        gjuha("en"); mbush()
        assertEquals("Mars 51g", Gjuha.t("Mars 51g"))
        assertEquals("March 2026", Gjuha.t("Mars 2026"))
        assertEquals("10 pcs", Gjuha.t("10 copë"))
    }

    /** Dy furnizues me emra që dalin njësoj në emrin e skedarit: dy foto të ndara (më parë e dyta e zëvendësonte të parën) */
    @Test fun fototMeEmraTeNjejte() {
        val te = listOf("Elm", "Ëlm").mapIndexed { i, f -> obj("id" to "x$i", "barkodi" to "1$i", "emri" to "P$i", "data" to data(3), "sasia" to 1L, "statusi" to "aktiv", "furnizuesi" to f) }
        val furn = Afatet.furnizuesitELista(te)
        assertEquals(2, furn.size)
        val l = EksportiFoto.krijo(StokuApp.app, te, furn, "Afatet", "", false)
        assertEquals(2, l.map { it.path }.toSet().size)
        assertTrue(l.all { it.exists() && it.length() > 0 })
    }
}
