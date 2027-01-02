package site.stoku.ora

import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.test.hasScrollToNodeAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performScrollToIndex
import androidx.compose.ui.test.performScrollToNode
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.swipeUp
import androidx.wear.compose.foundation.lazy.rememberScalingLazyListState
import androidx.wear.compose.material.Colors
import androidx.wear.compose.material.MaterialTheme
import com.github.takahirom.roborazzi.captureRoboImage
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.time.LocalDate

/**
 * Pronari (26.11.2026: "pamjet sja ke bo ores"): pamjet e orës për Google Play (Wear OS: katrore, të paktën 384 x 384), pa orë të vërtetë.
 * Ekranet e vërteta të aplikacionit (RreshtiAfatit, ChipGrupi, butonat, Detaji, Cilesimet) me të dhëna shembull, pa server:
 * lista kryesore ndërtohet si te ListaEkrani (pamja "Lista"), që s'ka nevojë për internet. Dalja: app/build/pamjet/ora-*.png (454 x 454).
 */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [34], qualifiers = "w227dp-h283dp-round-xhdpi") // +56 dp për shiritat e sistemit të Robolectric: pamja del 454 x 454
class PamjetOraTest {
    @get:Rule val r = createComposeRule()

    private val sot = LocalDate.now()
    private fun d(n: Long) = sot.plusDays(n).toString()
    private val skaduara = listOf(
        Afat("a1", "Kos 500g", "3890010010005", d(-2), 4, "Furnizuesi A"),
        Afat("a2", "Jogurt frutash 150g", "3890010010036", d(-1), 6, "Furnizuesi A"),
    )
    private val sotL = listOf(Afat("a3", "Qumësht 1L", "3890010010012", d(0), 6, "Furnizuesi A"))
    private val java = listOf(
        Afat("a4", "Djathë i bardhë 400g", "3890010010029", d(3), 2, "Furnizuesi B"),
        Afat("a5", "Bukë e bardhë 500g", "3890010010043", d(5), 10, "Furnizuesi C"),
    )

    private fun tema(c: @androidx.compose.runtime.Composable () -> Unit) =
        r.setContent { MaterialTheme(colors = Colors(primary = Verdhe, onPrimary = Color.Black, surface = Kartela)) { c() } }

    // Play (15.12.2026, "Wear font size"): me shkronjat e mëdha të sistemit (fontScale 1.3) pamjet dalin me "-shkronja-te-medha"
    private fun foto(emri: String) {
        r.waitForIdle()
        val fs = org.robolectric.RuntimeEnvironment.getApplication().resources.configuration.fontScale
        r.onRoot().captureRoboImage("build/pamjet/ora-$emri" + (if (fs > 1.01f) "-shkronja-te-medha" else "") + ".png")
    }

    @Test @Config(fontScale = 1.3f) fun listaShkronjaTeMedha() = lista()
    @Test @Config(fontScale = 1.3f) fun detajiShkronjaTeMedha() = detaji()
    @Test @Config(fontScale = 1.3f) fun cilesimetShkronjaTeMedha() = cilesimet()
    /** Pamja që e pa Google (15.12.2026): lista pa asgjë për t'u hequr, "Mbi 30 ditë" dhe butonat poshtë */
    @Test fun listaBosh() {
        tema { ListaKryesore(Lista(sot.toString(), emptyList(), emptyList(), 0, 0, emptyList(), true, "besa"), 0, false, null, rememberScalingLazyListState(), {}, {}, {}) }
        foto("lista-bosh")
    }
    @Test @Config(fontScale = 1.3f) fun listaBoshShkronjaTeMedha() = listaBosh()

    /** Pas "E hoqa nga rafti" (22.12.2026): lista e vërtetë menjëherë, "Zhbëj" si shirit poshtë (më parë ekran më vete që mbetej hapur) */
    private fun meShirit(s: Shiriti) = tema {
        androidx.compose.foundation.layout.Box(Modifier.fillMaxSize()) {
            ListaKryesore(Lista(sot.toString(), sotL, java, java.size, skaduara.size, skaduara, true, "besa"), 4, false, null, rememberScalingLazyListState(), {}, {}, {})
            ShiritiPoshte(s) {}
        }
    }
    @Test fun zhbej() { meShirit(Shiriti("U hoq", "Bravo Green Apple 1.5L") {}); foto("zhbej") }
    @Test @Config(fontScale = 1.3f) fun zhbejShkronjaTeMedha() = zhbej()
    @Test fun uDergua() { meShirit(Shiriti("U dërgua", Gjuha.t("Kërkesa iu dërgua: Agim"))); foto("u-dergua") }
    @Test fun gabimi() { meShirit(Shiriti("Heqja nuk u ruajt. Provo prapë.", "Kos 500g", gabim = true)); foto("gabimi") }

    /** Lista e vërtetë (pa server): të skaduarat, sot, këtë javë, 8 deri 30 ditë, mbi 30 ditë, butonat poshtë */
    @Test fun lista() {
        tema { ListaKryesore(Lista(sot.toString(), sotL, java, java.size, skaduara.size, skaduara, true, "besa"), 4, false, null, rememberScalingLazyListState(), {}, {}, {}) }
        foto("1-lista")
    }

    /** Ora e vogël (Play: "Wear OS small round", 192 dp; WO-V16): ekrani i kodit, që Google e sheh i pari, dhe lista */
    /** Web v386: ekrani pas një mbylljeje të papritur; raporti ruhet në orë */
    @Test fun pasRrezimit() {
        val ctx = org.robolectric.RuntimeEnvironment.getApplication()
        Gabimet.ngaRrezimi(ctx, "main", IllegalStateException("x")); Gabimet.ngaRrezimi(ctx, "main", Error("y"))
        org.junit.Assert.assertEquals(2, Gabimet.neRadhe(ctx)); org.junit.Assert.assertTrue(Gabimet.uRrezua(ctx))
        Gabimet.uPa(ctx); org.junit.Assert.assertFalse(Gabimet.uRrezua(ctx)); org.junit.Assert.assertEquals(2, Gabimet.neRadhe(ctx))
        Gabimet.gjendja.value = "pret"
        tema { PasRrezimit {} }
        r.onRoot().captureRoboImage("build/pamjet/ora-pas-rrezimit.png")
        Gabimet.gjendja.value = "derguar"
    }

    @Test @Config(qualifiers = "w192dp-h248dp-round-xhdpi") fun lidhjaEVogel() {
        Rikthimi.perpara = false // pa kërkesa te serveri
        tema { Lidhja {} }
        foto("lidhja-192")
    }
    @Test @Config(qualifiers = "w192dp-h248dp-round-xhdpi", fontScale = 1.3f) fun lidhjaEVogelShkronjaTeMedha() = lidhjaEVogel()
    @Test @Config(qualifiers = "w192dp-h248dp-round-xhdpi") fun listaEVogel() { tema {
        ListaKryesore(Lista(sot.toString(), sotL, java, java.size, skaduara.size, skaduara, true, "besa"), 4, false, null, rememberScalingLazyListState(), {}, {}, {})
    }; foto("lista-192") }
    @Test @Config(qualifiers = "w192dp-h248dp-round-xhdpi") fun detajiIVogel() {
        tema { Detaji(skaduara[0], sot = false, skaduar = true, ekipa = true, kurHiqet = {}, kurKerkon = {}, mbrapa = {}) }; foto("detaji-192")
    }
    @Test @Config(qualifiers = "w192dp-h248dp-round-xhdpi") fun cilesimetEVogla() { tema { Cilesimet(emri = "besa", kurShkeputet = {}) }; foto("cilesimet-192") }

    @Test fun detaji() {
        tema { Detaji(skaduara[0], sot = false, skaduar = true, ekipa = true, kurHiqet = {}, kurKerkon = {}, mbrapa = {}) }
        foto("2-detaji")
    }

    @Test fun detajiSot() {
        tema { Detaji(sotL[0], sot = true, ekipa = true, kurHiqet = {}, kurKerkon = {}, mbrapa = {}) }
        foto("3-sot")
    }

    @Test fun cilesimet() {
        tema { Cilesimet(emri = "besa", kurShkeputet = {}) }
        foto("4-cilesimet")
    }

    // ---------- 2.1.2027: si te ora e pronarit (shqip, barkode 13-shifrore): ato që i kërkoi dhe ekranet tjera ----------

    private val produktet = listOf(
        Afat("p1", "Jaffa Plus Dredhëz 2L", "3890076011012", d(2), 1), Afat("p2", "Activia Kos me Borovnicë 125g", "3838606932019", d(4), 6),
        Afat("p3", "Kinder Bueno 43g", "80052760", d(5), 12), Afat("p4", "5449000131805", "5449000131805", d(6), 3))
    private val teSkaduara = listOf(Afat("s1", "Jogurt Vita 1L", "3900001012348", d(-2), 4), Afat("s2", "Milka Alpine Milk 100g", "7622210449283", d(-5), 2))
    private fun shqip(gj: String = "sq") {
        val ctx = org.robolectric.RuntimeEnvironment.getApplication()
        ctx.getSharedPreferences("gjuha", android.content.Context.MODE_PRIVATE).edit().putString("gjuha", gj).commit(); Gjuha.nis(ctx)
        android.provider.Settings.System.putString(ctx.contentResolver, android.provider.Settings.System.TIME_12_24, if (gj == "sq") "24" else "12") // ora lart si te ora e pronarit (14:07)
    }
    @org.junit.After fun anglisht() = shqip("en") // si parazgjedhja: testet tjera i presin pamjet anglisht
    private fun listaPronarit(sk: List<Afat> = emptyList(), st: List<Afat> = emptyList()) = Lista(sot.toString(), st, produktet, 10, sk.size, sk, true, "besa")
    private fun kryesorja(l: Lista, gabim: String? = null) { shqip(); tema { ListaKryesore(l, 4, false, gabim, rememberScalingLazyListState(), {}, {}, {}) } }
    private fun rreshqit(nr: Int) { r.onNode(hasScrollToNodeAction()).performScrollToIndex(nr); r.waitForIdle() }

    /** Fotoja e pronarit: asgjë sot, dhjetë këtë javë */
    @Test fun sqAsgjeSot() { kryesorja(listaPronarit()); foto("sq-asgje-sot") }
    @Test @Config(fontScale = 1.3f) fun sqAsgjeSotShkronjaTeMedha() = sqAsgjeSot()
    @Test @Config(qualifiers = "w192dp-h248dp-round-xhdpi") fun sqAsgjeSotEVogel() { kryesorja(listaPronarit()); foto("sq-asgje-sot-192") }
    /** Të skaduarat në krye: ora lart dhe karta e parë */
    @Test fun sqTeSkaduarat() { kryesorja(listaPronarit(teSkaduara)); foto("sq-te-skaduarat") }
    /** E njëjta listë e lëvizur: ora lart s'guxon të shkruhet mbi kartat (fotoja e pronarit: "14:07" mbi "Skadoi 31.12") */
    @Test fun sqELevizur() {
        kryesorja(listaPronarit(teSkaduara)); r.onRoot().performTouchInput { swipeUp(startY = centerY + 60f, endY = centerY - 60f, durationMillis = 600) }; foto("sq-e-levizur")
        rreshqit(2); foto("sq-e-levizur-2")
    }
    @Test @Config(fontScale = 1.3f) fun sqELevizurShkronjaTeMedha() = sqELevizur()
    /** Këtë javë: kartat me barkod; edhe një produkt pa emër (emri është vetë barkodi: s'shkruhet dy herë) */
    @Test fun sqKeteJave() { kryesorja(listaPronarit()); rreshqit(4); foto("sq-kete-jave"); rreshqit(6); foto("sq-pa-emer") }
    @Test @Config(fontScale = 1.3f) fun sqKeteJaveShkronjaTeMedha() = sqKeteJave()
    @Test fun sqSot() { kryesorja(listaPronarit(st = listOf(Afat("t1", "Bukë e bardhë 500g", "3830001234563", d(0), 8)))); foto("sq-skadon-sot") }
    @Test fun sqBosh() { kryesorja(Lista(sot.toString(), emptyList(), emptyList(), 0, 0, emptyList(), true, "besa")); foto("sq-bosh") }
    @Test fun sqPaInternet() {
        kryesorja(listaPronarit(teSkaduara).copy(eMarre = d(-1)), LISTA_E_VJETER); foto("sq-lista-e-vjeter")
        r.onNode(hasScrollToNodeAction()).performScrollToNode(hasText(LISTA_E_VJETER)); foto("sq-lista-e-vjeter-fundi")
    }
    @Test fun sqGrupi() {
        shqip(); tema { ListaEGrupit("8 DERI 30 DITË", AfatAfer, produktet.mapIndexed { i, a -> a.copy(data = d(9L + i), furnizuesi = "Vita Sh.p.k", marketi = "Viva Fresh") }, false, null) {} }
        foto("sq-grupi"); rreshqit(2); foto("sq-grupi-i-levizur")
    }
    @Test fun sqDetaji() { shqip(); tema { Detaji(teSkaduara[0].copy(furnizuesi = "Vita Sh.p.k"), sot = false, skaduar = true, ekipa = true, kurHiqet = {}, kurKerkon = {}, mbrapa = {}) }; foto("sq-detaji") }
    @Test @Config(fontScale = 1.3f) fun sqDetajiShkronjaTeMedha() = sqDetaji()
    @Test @Config(qualifiers = "w192dp-h248dp-round-xhdpi") fun sqDetajiIVogel() {
        shqip(); tema { Detaji(produktet[1].copy(emri = "Activia Kos me Borovnicë dhe Drithëra 4 x 125g Paketim Familjar", furnizuesi = "Vita Sh.p.k", marketi = "Viva Fresh"), sot = false, ekipa = false, kurHiqet = {}, kurKerkon = {}, mbrapa = {}) }; foto("sq-detaji-192")
    }
    @Test fun sqHiqiKrejt() { shqip(); tema { HiqKrejt(12, {}, {}) }; foto("sq-hiqi-krejt-pyetja") }
    @Test @Config(fontScale = 1.3f) fun sqHiqiKrejtShkronjaTeMedha() = sqHiqiKrejt()
    @Test fun sqUHoq() {
        shqip(); tema { androidx.compose.foundation.layout.Box(Modifier.fillMaxSize()) {
            ListaKryesore(listaPronarit(teSkaduara.drop(1)), 4, false, null, rememberScalingLazyListState(), {}, {}, {}); ShiritiPoshte(Shiriti("U hoq", "Jogurt Vita 1L") {}) {}
        } }; foto("sq-u-hoq")
    }
    @Test fun sqCilesimet() {
        shqip(); tema { Cilesimet(emri = "besa", kurShkeputet = {}) }; foto("sq-cilesimet")
        r.onNode(hasScrollToNodeAction()).performScrollToNode(hasText("Stoku për orë", substring = true)); foto("sq-cilesimet-2")
    }
    @Test fun sqLidhja() { Rikthimi.perpara = false; shqip(); tema { Lidhja {} }; foto("sq-lidhja") }
}
