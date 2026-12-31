package site.stoku.ora

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.wear.compose.foundation.lazy.ScalingLazyColumn
import androidx.wear.compose.foundation.lazy.rememberScalingLazyListState
import androidx.wear.compose.material.Colors
import androidx.wear.compose.material.ListHeader
import androidx.wear.compose.material.MaterialTheme
import androidx.wear.compose.material.PositionIndicator
import androidx.wear.compose.material.Scaffold
import androidx.wear.compose.material.Text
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
        Afat("a1", "Kos 500g", "389001000", d(-2), 4, "Furnizuesi A"),
        Afat("a2", "Jogurt frutash 150g", "389001003", d(-1), 6, "Furnizuesi A"),
    )
    private val sotL = listOf(Afat("a3", "Qumësht 1L", "389001001", d(0), 6, "Furnizuesi A"))
    private val java = listOf(
        Afat("a4", "Djathë i bardhë 400g", "389001002", d(3), 2, "Furnizuesi B"),
        Afat("a5", "Bukë e bardhë 500g", "389001004", d(5), 10, "Furnizuesi C"),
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
        tema {
            val gjendja = rememberScalingLazyListState(initialCenterItemIndex = 0) // si gjendja.scrollToItem(0) te aplikacioni
            Scaffold(positionIndicator = { PositionIndicator(scalingLazyListState = gjendja) }) {
                ScalingLazyColumn(state = gjendja, modifier = Modifier.fillMaxSize().background(Color.Black),
                    autoCentering = androidx.wear.compose.foundation.lazy.AutoCenteringParams(itemIndex = 0)) {
                    item {
                        Text("✓ Asgjë për t'u hequr\nkëtë javë", textAlign = androidx.compose.ui.text.style.TextAlign.Center, color = Gjelber,
                            fontWeight = FontWeight.Bold, fontSize = androidx.compose.ui.unit.TextUnit(15f, androidx.compose.ui.unit.TextUnitType.Sp),
                            modifier = Modifier.fillMaxWidth().padding(start = 20.dp, end = 20.dp, top = 18.dp, bottom = 10.dp))
                    }
                    item { ChipGrupi("Mbi 30 ditë", "Afat i gjatë", Gjelber) {} }
                    item {
                        Row(Modifier.fillMaxWidth().padding(top = 6.dp), horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically) {
                            ButoniRifresko(duke = false) {}
                            Spacer(Modifier.size(6.dp))
                            ButoniKerko {}
                            Spacer(Modifier.size(6.dp))
                            ButoniCilesimet {}
                        }
                    }
                }
            }
        }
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
    @Test fun gabimi() { meShirit(Shiriti("Heqja s'u ruajt. Provo prapë.", "Kos 500g", gabim = true)); foto("gabimi") }

    /** Si ListaEkrani → Pamja.Lista (pa server): të skaduarat, sot, këtë javë, 8 deri 30 ditë, mbi 30 ditë, butonat poshtë */
    @Test fun lista() {
        tema {
            val gjendja = rememberScalingLazyListState()
            Scaffold(positionIndicator = { PositionIndicator(scalingLazyListState = gjendja) }) {
                ScalingLazyColumn(state = gjendja, modifier = Modifier.fillMaxSize().background(Color.Black)) {
                    item { ListHeader { Text("KANË SKADUAR · ${skaduara.size}", color = Kuqe, fontWeight = FontWeight.Bold) } }
                    skaduara.forEach { a -> item { RreshtiAfatit(a, "Skadoi " + dataShkurt(a.data) + (a.sasia?.let { " · $it copë" } ?: ""), Kuqe) {} } }
                    item { ListHeader { Text("SKADOJNË SOT · ${sotL.size}", color = Verdhe, fontWeight = FontWeight.SemiBold) } }
                    sotL.forEach { a -> item { RreshtiAfatit(a, pershkrimi(a), AfatAfer) {} } }
                    item { ListHeader { Text("KËTË JAVË · ${java.size}", color = Gri, fontWeight = FontWeight.SemiBold) } }
                    java.forEach { a -> item { RreshtiAfatit(a, dataShkurt(a.data) + (a.sasia?.let { " · $it copë" } ?: ""), AfatAfer) {} } }
                    item { ChipGrupi("8 deri 30 ditë · 4", "Prek për listën", AfatAfer) {} }
                    item { ChipGrupi("Mbi 30 ditë", "Afat i gjatë", Gjelber) {} }
                    item {
                        Row(Modifier.fillMaxWidth().padding(top = 6.dp), horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically) {
                            ButoniRifresko(duke = false) {}
                            Spacer(Modifier.size(10.dp))
                            ButoniKerko {}
                            Spacer(Modifier.size(10.dp))
                            ButoniCilesimet {}
                        }
                    }
                }
            }
        }
        foto("1-lista")
    }

    /** Ora e vogël (Play: "Wear OS small round", 192 dp; WO-V16): ekrani i kodit, që Google e sheh i pari, dhe lista */
    /** Web v386: ekrani pas një mbylljeje të papritur; raporti ruhet në orë */
    @Test fun pasRrezimit() {
        val ctx = org.robolectric.RuntimeEnvironment.getApplication()
        Gabimet.ngaRrezimi(ctx, "main", IllegalStateException("x")); Gabimet.ngaRrezimi(ctx, "main", java.lang.Error("y"))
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
}
