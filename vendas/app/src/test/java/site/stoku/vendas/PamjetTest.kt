package site.stoku.vendas

import android.app.Application
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onLast
import androidx.compose.ui.test.performTextReplacement
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.assertCountEquals
import androidx.compose.ui.test.onAllNodesWithContentDescription
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import com.github.takahirom.roborazzi.ExperimentalRoborazziApi
import com.github.takahirom.roborazzi.captureRoboImage
import com.github.takahirom.roborazzi.captureScreenRoboImage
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
import site.stoku.vendas.ui.Porta
import site.stoku.vendas.ui.StokuTema
import java.time.LocalDate

/** Aplikacioni pa Firebase për testet e pamjeve */
class ProvaApp : Application() {
    override fun onCreate() { super.onCreate(); StokuApp.vendosPerProve(this) }
}

/**
 * Pamjet e ekraneve (si teste/… për web-in): të njëjtat të dhëna shembull si pamjet e web-it, e çelët dhe e errët.
 * Dalja: skedarët PNG te app/build/pamjet (GitHub Actions i jep si blob-e, për krahasim me web-in).
 */
@OptIn(ExperimentalRoborazziApi::class)
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [34], qualifiers = "w390dp-h844dp-xhdpi", application = ProvaApp::class)
class PamjetTest {
    @get:Rule val r = createComposeRule()

    /** Aplikacioni nis në anglisht; pamjet krahasohen me web-in shqip */
    @org.junit.Before fun shqip() {
        StokuApp.prefs(StokuApp.app).edit().putString("gjuha", "sq").commit()
        site.stoku.vendas.ui.Gjuha.nis(StokuApp.app)
    }

    private fun mbush() {
        val t = System.currentTimeMillis()
        val sot = LocalDate.now()
        fun data(n: Long) = Afatet.isoNgaData(sot.plusDays(n))
        val pm = LinkedHashMap<String, Obj>()
        listOf("Ujë Rugove 1.5L", "Coca Cola 0.5L", "Fanta 1L", "Lëng Pjeshke 1L", "Birra Peja 0.5L", "Ujë Dea 0.5L").forEachIndexed { i, e ->
            val p = obj("kategoriaId" to "pije", "barkodi" to "38900" + (1000 + i), "emri" to e, "sasia" to ((i * 7) % 23 + 1).toLong(), "prekurSe" to t - i * 60000L)
            pm[Bashkimi.celesi("pije", p["barkodi"])] = p
        }
        listOf("Miell 1kg", "Sheqer 1kg", "Oriz 500g").forEachIndexed { i, e ->
            val p = obj("kategoriaId" to "ushqimore", "barkodi" to "38911" + (1000 + i), "emri" to e, "sasia" to (5 + i).toLong(), "prekurSe" to t - i * 60000L)
            pm[Bashkimi.celesi("ushqimore", p["barkodi"])] = p
        }
        val afatet = listOf(
            obj("id" to "a1", "barkodi" to "389001000", "emri" to "Kos Vita 500g", "data" to data(-2), "sasia" to 3L, "statusi" to "aktiv", "ndryshuarSe" to t, "furnizuesi" to "Vita"),
            obj("id" to "a2", "barkodi" to "389001001", "emri" to "Qumësht Vita 1L", "data" to data(0), "sasia" to 6L, "statusi" to "aktiv", "ndryshuarSe" to t, "furnizuesi" to "Vita"),
            obj("id" to "a3", "barkodi" to "389001002", "emri" to "Djathë i bardhë", "data" to data(4), "sasia" to 2L, "statusi" to "aktiv", "ndryshuarSe" to t, "furnizuesi" to "Bylmeti"),
            obj("id" to "a4", "barkodi" to "389001003", "emri" to "Jogurt 200g", "data" to data(12), "sasia" to 10L, "statusi" to "aktiv", "ndryshuarSe" to t, "furnizuesi" to "Bylmeti"),
            obj("id" to "a5", "barkodi" to "389001004", "emri" to "Bukë e zezë", "data" to data(45), "sasia" to 4L, "statusi" to "aktiv", "ndryshuarSe" to t)
        )
        Dyqani.vendosPerProve(Gjendja(
            foldera = listOf(obj("id" to "ushqimore", "emri" to "Ushqimore"), obj("id" to "pije", "emri" to "Pije"), obj("id" to "higjiene", "emri" to "Higjiene"), obj("id" to "fresh", "emri" to "Fresh")),
            produktet = pm, afatet = afatet, pronari = "u1"
        ))
        Llogaria.vendosPerProve(Perdoruesi("u1", "besa"))
    }

    private fun foto(emri: String) { r.waitForIdle(); r.onRoot().captureRoboImage("build/pamjet/$emri.png") }
    private fun fotoEkrani(emri: String) { r.waitForIdle(); captureScreenRoboImage("build/pamjet/$emri.png") }
    private fun kliko(t: String) { r.onAllNodesWithText(t)[0].performClick(); r.waitForIdle() }
    /** I fundit me këtë tekst (p.sh. brenda një dritareje mbi faqe) */
    private fun klikoFundit(t: String) { val l = r.onAllNodesWithText(t); l[l.fetchSemanticsNodes().size - 1].performClick(); r.waitForIdle() }

    private fun krejt(tema: String) {
        mbush()
        r.setContent { StokuTema(tema) { Rrenja(tema) {} } }
        foto("$tema-00-ballina") // pronari: Ballina hapet e para
        r.onNodeWithContentDescription("Ballina").assertExists()
        kliko("Malli")
        foto("$tema-01-malli")
        kliko("Pije")
        foto("$tema-02-folderi")
        kliko("Ujë Rugove 1.5L")
        fotoEkrani("$tema-03-produkti")
        kliko("Anulo")
        r.onNodeWithContentDescription("Foldera").performClick(); r.waitForIdle() // brenda folderit s'ka tabe (si te web-i)
        kliko("Afatet")
        foto("$tema-04-afatet")
        r.onNodeWithContentDescription("Shto afat").performClick(); r.waitForIdle() // v276: vetëm ikonë
        fotoEkrani("$tema-05-afati-ri")
        kliko("Anulo")
        kliko("Cilësimet")
        foto("$tema-06-cilesimet")
    }

    /** Ballina: "Përshtat faqen" (çelësat dhe radha) */
    @Test fun ballina() {
        mbush()
        r.setContent { StokuTema("light") { Rrenja("light") {} } }
        r.onNodeWithText("Skadojnë së pari").assertExists()
        // v327: kërkimi kudo (afatet, malli, furnizuesit)
        val fusha = r.onAllNodes(hasSetTextAction())[0]
        fusha.performClick(); fusha.performTextInput("vita"); r.waitForIdle()
        // kërkimi bëhet në sfond (Dispatchers.Default): prit rezultatet
        r.waitUntil(10_000) { r.onAllNodesWithText("Kos Vita 500g").fetchSemanticsNodes().isNotEmpty() }
        r.onAllNodesWithText("Kos Vita 500g")[0].assertExists()
        r.onAllNodesWithText("Furnizuesit")[0].assertExists()
        fotoEkrani("light-42-ballina-kerkimi")
        fusha.performTextReplacement(""); r.waitForIdle()
        r.onNodeWithContentDescription("Përshtat faqen").performClick(); r.waitForIdle()
        fotoEkrani("light-41-ballina-pershtat")
        klikoFundit("Si në fillim")
        klikoFundit("Ruaj")
        r.onNodeWithText("Afatet në 6 muajt e ardhshëm").assertExists()
        // radha e ruajtur lexohet sërish njësoj; një pjesë e fikur s'del
        val l = site.stoku.vendas.ui.PjesetEBallines.lexo("grafiku:0,afatet:1,xyz:1")
        org.junit.Assert.assertEquals(listOf("grafiku" to false, "afatet" to true), l.take(2))
        org.junit.Assert.assertEquals(site.stoku.vendas.ui.PjesetEBallines.TE_GJITHA.size, l.size)
    }

    /** Web v354: pa "Malli" vendi i tij mbetet bosh; Afatet, Ballina, Grupi, Cilësimet s'lëvizin */
    @Test fun tabetBosh() {
        mbush()
        Llogaria.vendosLejetPerProve(mapOf("stoku" to false))
        r.setContent { StokuTema("dark") { Rrenja("dark") {} } }
        kliko("Grupi")
        foto("dark-43-tabet-bosh")
        Llogaria.vendosLejetPerProve(null)
    }

    /** Web v355: gjuha anglisht (Cilësimet → Gjuha): tabet dhe faqet në anglisht, të dhënat e përdoruesit si janë */
    @Test fun anglisht() {
        mbush()
        StokuApp.prefs(StokuApp.app).edit().putString("gjuha", "en").commit()
        site.stoku.vendas.ui.Gjuha.nis(StokuApp.app)
        try {
            org.junit.Assert.assertEquals("Expiry dates", site.stoku.vendas.ui.Gjuha.t("Afatet"))
            r.setContent { StokuTema("light") { Rrenja("light") {} } }
            fotoEkrani("light-44-en-ballina")
            r.onAllNodesWithText("Expiring first")[0].assertExists()
            // Pronari (28.11.2026): pa lidhjet "Hape"/"Krejt" te kartat e Ballinës (e gjithë karta hapet me prekje)
            r.onAllNodesWithText("Krejt").assertCountEquals(0); r.onAllNodesWithText("Open").assertCountEquals(0); r.onAllNodesWithText("All").assertCountEquals(0)
            kliko("Stock")
            foto("light-45-en-malli")
            kliko("Drinks") // folderi i parazgjedhur "Pije" del anglisht (Play, kontrolli 25.11.2026)
            r.onAllNodesWithText("Ujë Rugove 1.5L")[0].assertExists()
            r.onNodeWithContentDescription("Folders").performClick(); r.waitForIdle()
            kliko("Expiry dates")
            foto("light-46-en-afatet")
            kliko("Settings")
            foto("light-47-en-cilesimet")
        } finally {
            StokuApp.prefs(StokuApp.app).edit().putString("gjuha", "sq").commit()
            site.stoku.vendas.ui.Gjuha.nis(StokuApp.app)
        }
    }

    @Test fun eCelet() = krejt("light")
    @Test fun eErret() = krejt("dark")

    /** "Kontrollo fletën": foto provë (fletë e bardhë me rreshta) dhe përgjigje e AI-së pa rrjet */
    private fun fleta(tema: String, stok: Boolean = false) {
        mbush()
        val ctx = org.robolectric.RuntimeEnvironment.getApplication()
        val bm = android.graphics.Bitmap.createBitmap(1200, 1600, android.graphics.Bitmap.Config.ARGB_8888)
        val c = android.graphics.Canvas(bm)
        c.drawColor(android.graphics.Color.WHITE)
        val p = android.graphics.Paint().apply { color = android.graphics.Color.BLACK; textSize = 44f; isAntiAlias = true }
        listOf("389001000   Kos Vita 500g   26.10.26   6", "389001002   Djathe        3?.1?.26   2", "             Jogurt 200g   22.10.26   12").forEachIndexed { i, t ->
            c.drawText(t, 60f, 200f + i * 120f, p)
        }
        val f = java.io.File(ctx.cacheDir, "fleta-prove.jpg")
        f.outputStream().use { bm.compress(android.graphics.Bitmap.CompressFormat.JPEG, 90, it) }
        val sot = LocalDate.now()
        LeximiAI.lexoPerProve = if (stok) { _ ->
            LeximiAI.Rez.Ok(listOf(
                obj("barkodi" to "389001000", "emri" to "Ujë Rugove 1.5L", "sasia" to "60+30", "furnizuesi" to "Rugove"),
                obj("barkodi" to "389009999", "emri" to "Lëng Molle 1L", "sasia" to 12L),
                obj("barkodi" to "", "emri" to "Çaj i zi", "sasia" to "")
            ).map { Afatet.normalizoRreshtin(it) })
        } else { _ ->
            LeximiAI.Rez.Ok(listOf(
                obj("barkodi" to "389001000", "emri" to "Kos Vita 500g", "data" to Afatet.isoNgaData(sot.plusDays(3)), "data_origjinale" to "26.10.26", "sasia" to 6L, "furnizuesi" to "Vita", "x" to 0.06, "y" to 0.115),
                obj("barkodi" to "389001002", "data" to "", "data_origjinale" to "3?.1?.26", "sasia" to "2", "dyshim" to true, "x" to 0.06, "y" to 0.19),
                obj("emri" to "Jogurt 200g", "data" to Afatet.isoNgaData(sot.minusDays(1)), "sasia" to "12", "x" to 0.06, "y" to 0.265)
            ).map { Afatet.normalizoRreshtin(it) })
        }
        val uri = android.net.Uri.fromFile(f)
        // Robolectric i lexon skedarët e ContentResolver-it vetëm kur regjistrohen
        org.robolectric.Shadows.shadowOf(ctx.contentResolver).registerInputStreamSupplier(uri) { java.io.FileInputStream(f) }
        r.setContent { StokuTema(tema) { site.stoku.vendas.ui.FletaEkrani(uri, {}, stok) } }
        // Fotoja përgatitet në një fill tjetër: prit duke e lënë fillin kryesor të punojë
        val pritur = if (stok) "Importo 3 produkte" else "Ruaj 3 afate"
        var gati = false
        for (i in 0 until 400) {
            r.waitForIdle()
            if (r.onAllNodesWithText(pritur).fetchSemanticsNodes(atLeastOneRootRequired = false).isNotEmpty()) { gati = true; break }
            Thread.sleep(50)
        }
        fotoEkrani(if (stok) "$tema-08-lista" else "$tema-07-fleta")
        if (!gati) throw AssertionError("S'u gjet \"$pritur\". Gabimi: " + LeximiAI.gabimiIFundit)
        // Fotoja e zmadhuar: numrat e rreshtave mbi foto (si te web-i)
        if (!stok && tema == "light") {
            r.onNodeWithContentDescription("Fleta e fotografuar").performClick(); r.waitForIdle()
            fotoEkrani("light-37-fleta-numrat")
        }
        LeximiAI.lexoPerProve = null
    }

    @Test fun fletaECelet() = fleta("light")
    @Test fun fletaEErret() = fleta("dark")
    @Test fun listaEStokut() = fleta("light", stok = true)

    /** Merchandiseri me dy markete: "Të gjitha marketet" (afatet sipas marketit), "Ku je?" me marketet afër, Cilësimet → Marketet */
    @Test fun merchandiseri() {
        mbushMerchandiserin()
        r.setContent { StokuTema("light") { Rrenja("light") {} } }
        foto("light-09-merch-stoku")
        kliko("Afatet")
        foto("light-10-merch-afatet")
        Merchandiseri.dritarja.value = Merchandiseri.Dritarja.KuJe("zgjidh", site.stoku.logjika.Marketet.Pozita(42.66300, 21.16520, 12.0), true)
        fotoEkrani("light-11-kuje")
        klikoFundit("Viva Fly")
        foto("light-12-je-te")
        kliko("Cilësimet")
        kliko("Marketet")
        fotoEkrani("light-13-marketet")
        Llogaria.vendosPerProve(Perdoruesi("u1", "besa"))
    }

    /** "Afat i ri" i merchandiserit: marketi shkruhet dhe poshtë dalin marketet që përputhen (v258) */
    @Test fun afatiMeMarket() {
        mbushMerchandiserin()
        r.setContent { StokuTema("light") { Rrenja("light") {} } }
        kliko("Afatet")
        r.onNodeWithContentDescription("Shto afat").performClick(); r.waitForIdle() // v276: vetëm ikonë
        fotoEkrani("light-34-afati-marketi")
        val fusha = r.onAllNodes(hasSetTextAction()).onLast()
        fusha.performClick(); fusha.performTextReplacement("a"); r.waitForIdle()
        fotoEkrani("light-35-afati-marketi-a")
        fusha.performTextReplacement("albi mall"); r.waitForIdle()
        fotoEkrani("light-36-afati-marketi-zgjedhur")
        Llogaria.vendosPerProve(Perdoruesi("u1", "besa"))
    }

    private fun mbushMerchandiserin() {
        mbush()
        val t = System.currentTimeMillis()
        val sot = LocalDate.now()
        fun data(n: Long) = Afatet.isoNgaData(sot.plusDays(n))
        val g0 = Dyqani.g
        Dyqani.vendosPerProve(g0.copy(
            marketet = listOf(
                obj("id" to "kp1", "emri" to "Viva Fly", "lat" to 42.66290, "lng" to 21.16550, "p" to "p1", "ndryshuarSe" to t),
                obj("id" to "kp2", "emri" to "Albi Mall", "lat" to 42.64920, "lng" to 21.14600, "p" to "p2", "ndryshuarSe" to t)
            ),
            afatet = listOf(
                obj("id" to "a1", "barkodi" to "389001000", "emri" to "Kos Vita 500g", "data" to data(-2), "sasia" to 3L, "statusi" to "aktiv", "ndryshuarSe" to t, "m" to "kp1"),
                obj("id" to "a2", "barkodi" to "389001001", "emri" to "Qumësht Vita 1L", "data" to data(0), "sasia" to 6L, "statusi" to "aktiv", "ndryshuarSe" to t, "m" to "kp1"),
                obj("id" to "a3", "barkodi" to "389001002", "emri" to "Djathë i bardhë", "data" to data(4), "sasia" to 2L, "statusi" to "aktiv", "ndryshuarSe" to t, "m" to "kp2"),
                obj("id" to "a4", "barkodi" to "389001003", "emri" to "Jogurt 200g", "data" to data(12), "sasia" to 10L, "statusi" to "aktiv", "ndryshuarSe" to t, "m" to "kp2")
            )
        ))
        Llogaria.vendosPerProve(Perdoruesi("u1", "besa"), merchandiser = true)
        Merchandiseri.vendosPerProve(listOf(
            obj("id" to "p1", "emri" to "Viva Fly", "lat" to 42.66290, "lng" to 21.16550),
            obj("id" to "p2", "emri" to "Albi Mall", "lat" to 42.64920, "lng" to 21.14600),
            obj("id" to "p3", "emri" to "Meridian", "lat" to 42.66320, "lng" to 21.16610)
        ), null)
    }

    /** Grupi: të njëjtat të dhëna si pamjet e web-it (scratchpad foto-grupi.js): besa (admin), agim, drini */
    private fun mbushGrupin(): Long {
        val t = System.currentTimeMillis()
        val sot = LocalDate.now()
        fun data(n: Long) = Afatet.isoNgaData(sot.plusDays(n))
        val afA = listOf(
            obj("id" to "b1", "barkodi" to "389002000", "emri" to "Lëng Molle 1L", "data" to data(-5), "sasia" to 4L, "statusi" to "aktiv", "ndryshuarSe" to t, "furnizuesi" to "Frutomania"),
            obj("id" to "b2", "barkodi" to "389002001", "emri" to "Biskota 200g", "data" to data(7), "sasia" to 12L, "statusi" to "aktiv", "ndryshuarSe" to t, "furnizuesi" to "Plazma"),
            obj("id" to "b3", "barkodi" to "389002002", "emri" to "Çokollatë 100g", "data" to data(-1), "sasia" to 2L, "statusi" to "hequr", "hequrSe" to t - 3600_000L, "hequrNga" to "agim", "ndryshuarSe" to t)
        )
        val afD = listOf(obj("id" to "c1", "barkodi" to "389003000", "emri" to "Ujë Dea 0.5L", "data" to data(20), "sasia" to 24L, "statusi" to "aktiv", "ndryshuarSe" to t, "furnizuesi" to "Dea"))
        val an = listOf(
            obj("uid" to "u1", "emri" to "besa", "roli" to "pronar", "pronar" to true, "aktivSe" to t, "online" to true, "platforma" to "tel", "kycurSe" to t - 30 * 86_400_000L),
            obj("uid" to "u2", "emri" to "agim", "roli" to "anetar", "pronar" to false, "aktivSe" to t - 60_000L, "online" to true, "platforma" to "tel", "kycurSe" to t - 20 * 86_400_000L),
            obj("uid" to "u3", "emri" to "drini", "roli" to "anetar", "pronar" to false, "aktivSe" to t - 5 * 3600_000L, "online" to false, "platforma" to "pc", "kycurSe" to t - 10 * 86_400_000L)
        )
        val perm = mapOf<String, Obj>("u2" to obj("emri" to "agim", "afatet" to afA), "u3" to obj("emri" to "drini", "afatet" to afD))
        val ngj = listOf<Obj>(
            obj("id" to "e2", "lloji" to "hequr", "pronariUid" to "u2", "pronariEmri" to "agim", "afatId" to "b3", "produkti" to "Çokollatë 100g", "barkodi" to "389002002",
                "data" to data(-1), "uid" to "u2", "emri" to "agim", "koha" to t - 3600_000L),
            obj("id" to "e1", "lloji" to "afate-te-reja", "n" to 3L, "uid" to "u2", "emri" to "agim", "koha" to t - 2 * 3600_000L)
        )
        Grupi.vendosPerProve(Grupi.Gjendja("anetar", "g1", "pronar"), obj("id" to "g1", "emri" to "Market Besa", "pronarUid" to "u1", "pronarEmri" to "besa"),
            an, perm, ngj, "u1", "besa",
            kerkesatEGrupit = listOf(obj("id" to "g1_u4", "gid" to "g1", "grupiEmri" to "Market Besa", "uid" to "u4", "emri" to "era", "koha" to t - 600_000L)),
            nj = listOf(obj("id" to "nj1", "lloji" to "hequr", "afatId" to "a1", "produkti" to "Kos Vita 500g", "barkodi" to "389001000", "data" to data(-2),
                "grupi" to "g1", "uid" to "u2", "emri" to "agim", "koha" to t - 300_000L, "lexuar" to false)))
        return t
    }

    private fun grupi(tema: String) {
        mbush()
        val t = mbushGrupin()
        r.setContent { StokuTema(tema) { Rrenja(tema) {} } }
        kliko("Grupi")
        foto("$tema-g1-pulti")
        kliko("Afatet") // pllaka e menysë (para tabit poshtë)
        foto("$tema-g2-afatet")
        kliko("Aktiviteti")
        foto("$tema-g3-aktiviteti")
        kliko("Kalendari")
        foto("$tema-g4-kalendari")
        kliko("Kolegët")
        foto("$tema-g5-koleget")
        // Flluska e rolit (kurora): mbi ikonë, si te web-i
        if (tema == "light") {
            r.onAllNodesWithContentDescription("Admin i Grupit")[0].performClick(); r.waitForIdle()
            fotoEkrani("light-g8-roli")
            r.onAllNodesWithContentDescription("Admin i Grupit")[0].performClick(); r.waitForIdle()
        }
        r.onNodeWithContentDescription("Njoftimet").performClick(); r.waitForIdle()
        fotoEkrani("$tema-g6-zilja")
        klikoFundit("Mbyll")
        kliko("Përmbledhja")
        // Pa grup, me një ftesë (si "era" te web-i)
        Grupi.vendosPerProve(Grupi.Gjendja("pa-grup"), null, emptyList(), null, emptyList(), "u4", "era",
            ftesat = listOf(obj("id" to "g9_era", "gid" to "g9", "grupiEmri" to "Viva Fly Ekipi", "ngaUid" to "u9", "ngaEmri" to "arta", "perdoruesi" to "era", "koha" to t - 600_000L)))
        foto("$tema-g7-pa-grup")
    }

    @Test fun grupiECelet() = grupi("light")
    @Test fun grupiEErret() = grupi("dark")

    /** Hyrja 144: ekrani pas rrëzimit dhe Cilësimet → Gabimet (administratori) */
    @Test fun pasRrezimit() {
        Gabimet.gjendja.value = "pret"
        r.setContent { StokuTema("light") { EkraniIRrezimit {} } }
        r.onNodeWithText("S'ka internet tani.", substring = true).assertExists(); foto("light-60-rrezimi-pa-internet")
        Gabimet.gjendja.value = "derguar"; r.waitForIdle()
        r.onNodeWithText("Raporti i problemit u dërgua te ne. Do ta rregullojmë së shpejti.").assertExists(); foto("light-61-rrezimi")
        Gabimet.gjendja.value = ""
    }
    @Test fun gabimetFaqja() {
        val t = 1798759000000L
        Gabimet.lista.value = listOf(
            Gabimet.Gabimi("a", "android", "1.0.76", "samsung SM-S938B", "Android 16 (API 36)", "java.lang.NullPointerException", "thread main\njava.lang.NullPointerException\n" + "at y6.k.a(SourceFile:12)\n".repeat(12), 3, t, t, listOf("agim", "")),
            Gabimet.Gabimi("b", "ora", "1.0.66", "samsung SM-R960", "Wear OS", "java.lang.IllegalStateException: x", "x", 1, t, t, listOf("besa")))
        r.setContent { StokuTema("dark") { site.stoku.vendas.ui.GabimetFaqja {} } }
        r.onNodeWithText("agim, Pa llogari").assertExists(); r.onAllNodesWithText("Shihe krejt")[0].performClick(); r.waitForIdle()
        r.onNodeWithText("Fshiji të gjitha").assertExists(); foto("dark-62-gabimet")
        Gabimet.lista.value = emptyList()
    }

    /** Cilësimet: një faqe (Skenimi, Pamja, Llogaria, Çfarë ka të re) */
    private fun cilesimi(rreshti: String, emri: String) {
        mbush()
        r.setContent { StokuTema("light") { Rrenja("light") {} } }
        kliko("Cilësimet")
        kliko(rreshti)
        fotoEkrani("light-$emri")
    }
    @Test fun cilesimetSkanimi() = cilesimi("Skenimi", "14-skanimi")
    @Test fun cilesimetPamja() = cilesimi("Pamja", "15-pamja")
    @Test fun cilesimetGjuha() = cilesimi("Gjuha", "15b-gjuha") // pronari 28.11.2026: faqe më vete, jo te Pamja
    @Test fun cilesimetLlogaria() = cilesimi("Llogaria", "16-llogaria")
    @Test fun cilesimetNjoftimet() = cilesimi("Njoftimet", "22-njoftimet")
    @Test fun cilesimetOra() = cilesimi("Ora e dorës", "23-ora")

    /** Hyrja 34 (pronari: "kur je tu e shkru daten vijen po ta qitke mas cursorit"): data shkruhet shifër pas shifre me kursorin
     *  aty ku e lë tastiera; viza e shtuar vetë s'e lë kursorin para saj (më parë "230126" jepte shifrat në rend të gabuar) */
    @Test fun dataShkruhetMeRadhe() {
        val data = androidx.compose.runtime.mutableStateOf("")
        r.setContent {
            StokuTema("light") {
                site.stoku.vendas.ui.Fusha(data.value, { data.value = it }, placeholder = "DD-MM-VV", tastiera = androidx.compose.ui.text.input.KeyboardType.Number,
                    formato = { v, para -> if (v.length < para.length) v else Afatet.formatoDatenGjateShkrimit(v) })
            }
        }
        r.onNode(hasSetTextAction()).performClick()
        "230126".forEach { c -> r.onNode(hasSetTextAction()).performTextInput(c.toString()); r.waitForIdle() }
        check(data.value == "23-01-26") { "data pas shkrimit: " + data.value }
        // fshirja e vizës dhe shkrimi sërish
        r.onNode(hasSetTextAction()).performTextReplacement("23")
        r.waitForIdle()
        r.onNode(hasSetTextAction()).performTextInput("0"); r.waitForIdle()
        check(data.value == "23-0") { "pas fshirjes: " + data.value }
    }


    /** v263: paneli i Skanimit të shpejtë (lista e seancës, gjithsej, fusha "+ copë"); butoni duket te 02-folderi */
    @Test fun skanimiShpejt() {
        mbush()
        r.setContent {
            StokuTema("light") {
                site.stoku.vendas.ui.PaneliShpejt("pije", listOf("389001001", "389001000", "3800001000019"),
                    mapOf("389001001" to 3L, "389001000" to 1L, "3800001000019" to 2L), Dyqani.g.produktet, "389001000", 1, { _, _ -> true }, {})
            }
        }
        r.onNodeWithText("Gjithsej: 6 copë").assertExists()
        foto("light-24-skanimi-shpejte")
    }

    /** Excel/PDF: skedari gati ("Dërgo në PC", "Ruaje në telefon", "Ndaje"), Excel-i i afateve, importi */
    @Test fun eksportet() {
        mbush()
        r.setContent { StokuTema("light") { Rrenja("light") {} } }
        kliko("Malli") // pronari: Ballina hapet e para
        kliko("Pije")
        foto("light-18-folderi-excel")
        r.onNodeWithContentDescription("Eksporto Excel").performClick(); r.waitForIdle() // v268: ikona pranë titullit të folderit
        fotoEkrani("light-19-skedari")
        kliko("Anulo")
        r.onNodeWithContentDescription("Foldera").performClick(); r.waitForIdle()
        kliko("Afatet")
        // Hyrja 38: te Afatet "Importo" o buton i vetin, "Eksporto Excel" brenda menysë së "Eksporto"
        r.onNodeWithContentDescription("Eksporto").performClick(); r.waitForIdle() // Hyrja 38: menyja e eksportit
        klikoFundit("Excel") // web v326: menyja "Eksporto afatet" (Excel / PDF për printim / Si foto)
        fotoEkrani("light-20-afatet-excel")
        klikoFundit("Anulo")
        r.onNodeWithContentDescription("Importo").performClick(); r.waitForIdle() // Hyrja 38: buton i vetin, pa menu
        fotoEkrani("light-21-importi")
    }

    /** Hyrja 35: Afatet → Excel → "Eksporto si foto": dritarja me furnizuesit dhe fotot JPG (e çelët dhe e errët) */
    @Test fun eksportiFoto() {
        mbush()
        r.setContent { StokuTema("light") { Rrenja("light") {} } }
        kliko("Afatet")
        r.onNodeWithContentDescription("Eksporto").performClick(); r.waitForIdle() // Hyrja 38: menyja e eksportit
        klikoFundit("Si foto") // web v326: menyja "Eksporto afatet"
        fotoEkrani("light-43-afatet-foto")
        // web v326: furnizuesit janë në listën që hapet te rreshti "Furnizuesit"; në fillim "Të gjithë" të zgjedhur
        org.junit.Assert.assertTrue("Krijo 3 foto", r.onAllNodesWithText("Krijo 3 foto").fetchSemanticsNodes().isNotEmpty())
        klikoFundit("Furnizuesit")
        klikoFundit("Asnjë")
        org.junit.Assert.assertTrue("furnizuesit", r.onAllNodesWithText("Vita").fetchSemanticsNodes().isNotEmpty() &&
            r.onAllNodesWithText("Bylmeti").fetchSemanticsNodes().isNotEmpty() && r.onAllNodesWithText("Pa furnizues").fetchSemanticsNodes().isNotEmpty())
        klikoFundit("Vita")
        org.junit.Assert.assertTrue("Krijo foton", r.onAllNodesWithText("Krijo foton").fetchSemanticsNodes().isNotEmpty())
        klikoFundit("Bylmeti")
        org.junit.Assert.assertTrue("Krijo 2 foto", r.onAllNodesWithText("Krijo 2 foto").fetchSemanticsNodes().isNotEmpty())
        val ctx: android.content.Context = org.robolectric.RuntimeEnvironment.getApplication()
        val te = Dyqani.gjendja.value.afatet.sortedWith { a, b -> Afatet.krahaso(a, b) }
        val vita = te.filter { Afatet.celesiFurnizuesit(it) == "vita" }
        java.io.File("build/pamjet").mkdirs()
        for (erret in listOf(false, true)) {
            val bmp = EksportiFoto.vizato(ctx, "Vita", "dërgoi besa", vita, erret, "07.11.2026", "14:32")
            org.junit.Assert.assertEquals(1080, bmp.width)
            org.junit.Assert.assertTrue("lartësia " + bmp.height, bmp.height in 900..1400)
            // Sfondi lart majtas sipas temës (#f6f5f2 / #0f1115)
            org.junit.Assert.assertEquals(if (erret) 0xFF0F1115.toInt() else 0xFFF6F5F2.toInt(), bmp.getPixel(4, 4))
            java.io.File("build/pamjet/" + (if (erret) "dark" else "light") + "-44-foto-vita.png").outputStream().use { bmp.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it) }
        }
        // Një foto për secilin furnizues (Bylmeti, Vita, Pa furnizues), sa më shumë afate aq më e gjatë
        val fotot = EksportiFoto.krijo(ctx, te, Afatet.furnizuesitELista(te), "Afatet", "", false)
        org.junit.Assert.assertEquals(listOf("afatet_bylmeti_", "afatet_vita_", "afatet_pa_furnizues_"), fotot.map { it.name.substringBefore("20") })
        org.junit.Assert.assertTrue(fotot.all { it.length() > 1000 && it.name.endsWith(".jpg") })
        val gjate = EksportiFoto.vizato(ctx, "Krejt", "", te, false, "07.11.2026", "14:32").height
        org.junit.Assert.assertTrue("5 afate > 2 afate", gjate > EksportiFoto.vizato(ctx, "Vita", "", vita, false, "07.11.2026", "14:32").height + 300)
        org.junit.Assert.assertEquals("−2", EksportiFoto.ditet(vita[0]).m)
        org.junit.Assert.assertEquals("Sot", EksportiFoto.ditet(vita[1]).m)
    }

    /** Hyrja 36: Afatet → Excel → "Eksporto PDF": dritarja (opsionet "A") dhe faqja e parë e PDF-së ("koka 1", pa "Gjendja") */
    @Test fun eksportiPdf() {
        mbush()
        r.setContent { StokuTema("light") { Rrenja("light") {} } }
        kliko("Afatet")
        r.onNodeWithContentDescription("Eksporto").performClick(); r.waitForIdle() // Hyrja 38: menyja e eksportit
        klikoFundit("PDF për printim") // web v326: menyja "Eksporto afatet"
        fotoEkrani("light-45-afatet-pdf")
        for (t in listOf("PDF për printim", "5 afate · 1 faqe A4", "Periudha", "Ditët e skanimit", "Furnizuesi", "Renditja", "Sipas datës", "Krijo PDF-në"))
            org.junit.Assert.assertTrue(t, r.onAllNodesWithText(t).fetchSemanticsNodes().isNotEmpty())
        val ctx: android.content.Context = org.robolectric.RuntimeEnvironment.getApplication()
        val te = Dyqani.gjendja.value.afatet
        org.junit.Assert.assertEquals(5, EksportiPdf.filtro(te, "", emptySet(), "", false).size)
        org.junit.Assert.assertEquals(2, EksportiPdf.filtro(te, "", emptySet(), "vita", false).size)
        // Hyrja 81: "Ditët e skanimit" (kalendar): vetëm ditët e zgjedhura
        val sot = java.time.LocalDate.now()
        fun ms(d: java.time.LocalDate) = d.atTime(10, 0).atZone(java.time.ZoneId.systemDefault()).toInstant().toEpochMilli().toDouble()
        val sh = listOf(sot, sot.minusDays(1), sot.minusDays(6), sot.minusDays(20)).mapIndexed { i, d -> mapOf<String, Any?>("id" to "s$i", "emri" to "P$i", "data" to "2027-01-01", "statusi" to "aktiv", "krijuarSe" to ms(d)) } +
            listOf(mapOf<String, Any?>("id" to "h", "emri" to "H", "data" to "2027-01-01", "statusi" to "hequr", "krijuarSe" to ms(sot)), mapOf<String, Any?>("id" to "v", "emri" to "V", "data" to "2027-01-01", "statusi" to "aktiv"))
        org.junit.Assert.assertEquals(5, EksportiPdf.filtro(sh, "", emptySet(), "", false).size) // të hequrat s'hyjnë, "Pa kohe" po
        org.junit.Assert.assertEquals(1, EksportiPdf.filtro(sh, "", setOf(sot), "", false).size)
        org.junit.Assert.assertEquals(2, EksportiPdf.filtro(sh, "", setOf(sot.minusDays(1), sot.minusDays(20)), "", false).size)
        org.junit.Assert.assertEquals(mapOf(sot to 2, sot.minusDays(1) to 1, sot.minusDays(6) to 1, sot.minusDays(20) to 1), EksportiPdf.numratEDiteve(sh))
        org.junit.Assert.assertEquals("12.11, 16.11", EksportiPdf.tekstiDiteve(setOf(java.time.LocalDate.of(2026, 11, 16), java.time.LocalDate.of(2026, 11, 12))))
        org.junit.Assert.assertEquals("Të gjitha", EksportiPdf.tekstiDiteve(emptySet()))
        org.junit.Assert.assertEquals(listOf(5), EksportiPdf.plani(5))
        org.junit.Assert.assertEquals(listOf(34, 37, 9), EksportiPdf.plani(80)) // Hyrja 61-62: faqet 2+ pa kokë, 37 rreshta; Hyrja 79: faqja 1 pa fund, 34
        val l = EksportiPdf.rendit(EksportiPdf.filtro(te, "", emptySet(), "", false), "emri")
        org.junit.Assert.assertEquals("Bukë e zezë", l[0]["emri"])
        val o = EksportiPdf.Opsionet(listOf("Periudha: " to false, "Të gjitha" to true, " · " to false, "5" to true, " produkte" to false, " · " to false, "25" to true, " copë" to false), "07.11.2026", "14:32")
        val bmp = EksportiPdf.faqjaSiFoto(ctx, EksportiPdf.rendit(l, "data"), o, false, 0)
        org.junit.Assert.assertEquals(1240, bmp.width)
        java.io.File("build/pamjet").mkdirs()
        java.io.File("build/pamjet/light-46-pdf-faqja1.png").outputStream().use { bmp.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it) }
    }

    /** Administratori: Cilësimet → Përdoruesit (lista dhe lejet e një llogarie) */
    @Test fun perdoruesit() {
        mbush()
        Llogaria.vendosPerProve(Perdoruesi(site.stoku.logjika.Lejet.ADMIN_UID, "mendurberisha"))
        val t = System.currentTimeMillis()
        Admini.llogarite.value = listOf(
            Admini.Llogaria(site.stoku.logjika.Lejet.ADMIN_UID, "mendurberisha", t, 0, null, true, false),
            Admini.Llogaria("u1", "besa", t - 3600000, t - 86400000L * 30, "g1", false, false),
            Admini.Llogaria("u2", "agim", t - 60000, t - 7200000, null, false, true),
            Admini.Llogaria("u3", "dren", 0, 0, "g1", false, false)
        )
        Admini.lejet.value = mapOf(
            "u1" to mapOf("lejet" to mapOf("stokuFshi" to false, "pc" to false), "kontrolluarSe" to t - 86400000L, "kontrolluarNga" to "mendurberisha"),
            "u3" to mapOf("lejet" to site.stoku.logjika.Lejet.krejt(true), "kontrolluarSe" to t - 86400000L)
        )
        r.setContent { StokuTema("light") { Rrenja("light") {} } }
        kliko("Cilësimet")
        kliko("Përdoruesit")
        fotoEkrani("light-24-perdoruesit")
        klikoFundit("besa")
        fotoEkrani("light-25-lejet")
    }

    /** Rreshti më lart me këtë tekst (p.sh. "Malli" te Cilësimet, jo tabi poshtë) */
    private fun klikoSiper(t: String) {
        val l = r.onAllNodesWithText(t)
        val i = l.fetchSemanticsNodes().withIndex().minByOrNull { it.value.boundsInRoot.top }!!.index
        l[i].performClick(); r.waitForIdle()
    }

    /** Cilësimet → Malli: renditja dhe furnizuesit/produktet (përdoruesi i zakonshëm, vetëm për t'i parë) */
    @Test fun cilesimetStoku() {
        mbush()
        val t = System.currentTimeMillis()
        Regjistri.vendosPerProve("besa", false, mapOf(
            "3890010001" to obj("e" to "Kos Vita 500g", "f" to "Vita", "k" to t - 1000, "s" to 1L),
            "3890010002" to obj("e" to "Qumësht Vita 1L", "f" to "Vita", "k" to t - 2000, "s" to 1L),
            "3890010003" to obj("e" to "Djathë i bardhë", "f" to "Bylmeti", "k" to t - 3000, "s" to 1L),
            "furnizuesi Vita" to obj("e" to "Vita", "f" to "", "k" to t - 300000, "s" to 1L),
            "furnizuesi Bylmeti" to obj("e" to "Bylmeti", "f" to "", "k" to t - 400000, "s" to 1L)
        ))
        r.setContent { StokuTema("light") { Rrenja("light") {} } }
        kliko("Cilësimet")
        klikoSiper("Malli")
        fotoEkrani("light-26-stoku")
        kliko("Produktet")
        fotoEkrani("light-27-produktet")
        Regjistri.vendosPerProve("", false, emptyMap())
    }

    /** Administratori: Produktet e reja (ndryshimi i një produkti) dhe Furnizuesit */
    @Test fun cilesimetStokuAdmini() {
        mbush()
        Llogaria.vendosPerProve(Perdoruesi(site.stoku.logjika.Lejet.ADMIN_UID, "mendurberisha"))
        val t = System.currentTimeMillis()
        Regjistri.vendosPerProve("mendurberisha", true, mapOf(
            "3890010001" to obj("e" to "Kos Vita 500g", "f" to "Vita", "k" to t - 100000, "s" to 1L),
            "3890010002" to obj("e" to "Qumësht Vita 1L", "f" to "Vita", "k" to t - 200000, "s" to 1L),
            "furnizuesi Vita" to obj("e" to "Vita", "f" to "", "k" to t - 300000, "s" to 1L),
            "furnizuesi Bylmeti" to obj("e" to "Bylmeti", "f" to "", "k" to t - 400000, "s" to 1L),
            "3890020001" to obj("e" to "Ajvar Podravka 350g", "f" to "Podravka", "k" to t - 1000, "n" to "agim"),
            "3890020002" to obj("e" to "Çokollatë Milka 100g", "f" to "Mondelez", "k" to t - 5000, "n" to "besa"),
            "3890020003" to obj("e" to "Lëng Bibita 1L", "f" to "", "k" to t - 9000, "n" to "drini")
        ))
        r.setContent { StokuTema("light") { Rrenja("light") {} } }
        kliko("Cilësimet")
        klikoSiper("Malli")
        fotoEkrani("light-28-stoku-admin")
        kliko("Produktet e reja")
        fotoEkrani("light-29-produktet-reja")
        kliko("Ajvar Podravka 350g")
        fotoEkrani("light-30-produkti-ndrysho")
        kliko("Anulo")
        r.onNodeWithContentDescription("Mbrapa").performClick(); r.waitForIdle()
        kliko("Furnizuesit")
        fotoEkrani("light-31-furnizuesit")
        Llogaria.vendosPerProve(Perdoruesi("u1", "besa"))
        Regjistri.vendosPerProve("", false, emptyMap())
    }

    /** v256: administratori: Cilësimet → Marketet (harta brenda, lista e pikave, ndryshimi i emrit) */
    @Test fun marketetAdmini() {
        mbush()
        Llogaria.vendosPerProve(Perdoruesi(site.stoku.logjika.Lejet.ADMIN_UID, "mendurberisha"))
        Merchandiseri.vendosPerProve(listOf(
            obj("id" to "p1", "emri" to "Viva Fly", "lat" to 42.66290, "lng" to 21.16550, "krijuarNga" to "u1", "krijuarNgaEmri" to "besa"),
            obj("id" to "p2", "emri" to "Albi Mall", "lat" to 42.64920, "lng" to 21.14600, "krijuarNga" to "u2", "krijuarNgaEmri" to "agim", "emriNgaAdmini" to true)
        ), null)
        r.setContent { StokuTema("light") { Rrenja("light") {} } }
        kliko("Cilësimet")
        kliko("Marketet")
        fotoEkrani("light-32-marketet-admin")
        kliko("Viva Fly")
        fotoEkrani("light-33-marketet-ndrysho")
        Llogaria.vendosPerProve(Perdoruesi("u1", "besa"))
        Merchandiseri.vendosPerProve(emptyList(), null)
    }

    @Test fun porta() {
        Llogaria.vendosPerProve(null)
        r.setContent { StokuTema("light") { Porta() } }
        foto("light-00-porta")
    }

    /** Hyrja 108: "Krijo llogari" me kutitë (Kushtet + merchandiser), e errët, që të shihen qoshet e kutive */
    @Test fun portaKrijo() {
        Llogaria.vendosPerProve(null)
        r.setContent { StokuTema("dark") { Porta() } }
        kliko("Krijo llogari")
        foto("dark-00-porta-krijo")
        r.onNodeWithText("Krijo llogarinë").performClick(); r.waitForIdle()
        foto("dark-00-porta-krijo-gabim")
    }

    /** "Hyr si vizitor": të dhënat shembull, shiriti i provës, Cilësimet → Llogaria dhe Grupi pa llogari */
    @Test fun vizitori() {
        Dyqani.mbushProven()
        Llogaria.vendosPerProve(null, vizitor = true)
        r.setContent { StokuTema("light") { Rrenja("light") {} } }
        foto("light-38-vizitor")
        kliko("Grupi")
        foto("light-39-vizitor-grupi")
        kliko("Cilësimet")
        kliko("Vizitor") // karta e profilit lart
        foto("light-40-vizitor-llogaria")
        Llogaria.vendosPerProve(Perdoruesi("u1", "besa"))
    }

    /** Hyrja 136: hyrja, "Krijo llogari" me email, fjalëkalimi i harruar, dritarja dhe rreshti i emailit */
    @Test fun emailiKrijo() { Llogaria.vendosPerProve(null); r.setContent { StokuTema("light") { Porta() } }; foto("light-60-hyr"); kliko("Krijo llogari"); foto("light-61-krijo"); Llogaria.vendosPerProve(Perdoruesi("u1", "besa")) }
    @Test fun emailiHarruar() { Llogaria.vendosPerProve(null); r.setContent { StokuTema("light") { Porta() } }; kliko("Ke harruar fjalëkalimin?"); foto("light-62-harruar"); Llogaria.vendosPerProve(Perdoruesi("u1", "besa")) }
    @Test fun emailiDritarja() {
        Llogaria.vendosPerProve(Perdoruesi("u1", "besa"))
        Emaili.gjendja.value = Emaili.Gjendja("", false, true); Emaili.dritarja.value = Emaili.Dritarja(true, "", false)
        try {
            r.setContent { StokuTema("light") { androidx.compose.foundation.layout.Column { site.stoku.vendas.ui.RreshtiIEmailit() }; site.stoku.vendas.ui.DritarjaEEmailit() } }
            fotoEkrani("light-63-emaili")
        } finally { Emaili.harro() }
    }
    @Test fun emailiPika() {
        mbush(); Emaili.gjendja.value = Emaili.Gjendja("", false, true)
        r.setContent { StokuTema("light") { Rrenja("light") {} } }; kliko("Cilësimet"); foto("light-64-pika"); kliko("Llogaria"); foto("light-65-pika-llogaria"); Emaili.harro()
    }
}
