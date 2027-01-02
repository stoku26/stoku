package site.stoku.ora

import android.app.Application
import android.content.Context
import androidx.compose.runtime.snapshots.Snapshot
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.hasScrollToNodeAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollToNode
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.swipeRight
import androidx.test.core.app.ApplicationProvider
import com.github.takahirom.roborazzi.captureRoboImage
import com.sun.net.httpserver.HttpExchange
import com.sun.net.httpserver.HttpServer
import org.json.JSONArray
import org.json.JSONObject
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import java.net.InetSocketAddress
import java.time.LocalDate
import java.util.concurrent.CopyOnWriteArrayList
import java.util.concurrent.CountDownLatch
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicInteger

/**
 * Pronari (22.12.2026): "apet osht ka jet ne at ekranin zhbej ose undo qe osht kur klikon me hek diqka prej rafti". Rrjedha e vërtetë e
 * ekranit të orës (ListaEkrani + Api) me një server të rremë si Worker-i: pas heqjes lista hapet menjëherë, "Zhbëj" ikën pas 3 s ose sapo
 * fiket ekrani, heqja s'humb pa internet dhe produkti s'kthehet kur serveri vonon.
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], qualifiers = "w227dp-h283dp-round-xhdpi", application = Application::class) // +56 dp për shiritat e Robolectric-ut (si te PamjetOraTest)
class RrjedhaOraTest {
    @get:Rule val r = createComposeRule()
    private val ctx: Context get() = ApplicationProvider.getApplicationContext()
    private val sot = LocalDate.now()
    private fun d(n: Long) = sot.plusDays(n).toString()

    // ---- Worker-i i rremë ----
    private lateinit var srv: HttpServer
    private val hequr = LinkedHashSet<String>()
    private val postimet = CopyOnWriteArrayList<JSONObject>()
    @Volatile private var vonese = false // KV-ja: lista e vjetër edhe pas heqjes
    @Volatile private var statusi = 200
    @Volatile private var ndalo: Pair<CountDownLatch, CountDownLatch>? = null // përgjigjja mbahet në rrugë: (arriti kërkesa, lëshoje)
    private fun prisNeRruge() { ndalo?.let { (arriti, leshoje) -> arriti.countDown(); leshoje.await(10, TimeUnit.SECONDS) } }
    private val lexime = AtomicInteger()
    private val kerkesat = CopyOnWriteArrayList<JSONObject>() // kërkesat për heqje te kolegët
    @Volatile private var kthimiVonon = false // KV-ja: produkti del si i hequr edhe pas "Zhbëj"
    private var krejt = listOf(Triple("a1", "Mars 51g", -2L), Triple("a2", "Jogurt 150g", -1L), Triple("a3", "Qumesht 1L", 0L), Triple("a4", "Djathe 400g", 3L), Triple("a5", "Leng 10 copë", 45L))
    private fun af(filtri: (Long) -> Boolean) = JSONArray(krejt.filter { filtri(it.third) && (vonese || it.first !in hequr) }
        .map { JSONObject().put("i", it.first).put("e", it.second).put("b", "389" + it.first.drop(1)).put("d", d(it.third)).put("s", 3) })
    private fun te60(a: JSONArray) = JSONArray((0 until minOf(60, a.length())).map { a.get(it) }) // si Worker-i: më së shumti 60 rreshta, numri i plotë
    private fun pergjigju(x: HttpExchange, kodi: Int, j: JSONObject) { val b = j.toString().toByteArray(); x.sendResponseHeaders(kodi, b.size.toLong()); x.responseBody.use { it.write(b) } }

    @Before fun nis() {
        srv = HttpServer.create(InetSocketAddress("127.0.0.1", 0), 0)
        srv.executor = Executors.newCachedThreadPool()
        srv.createContext("/ora/sot") { x ->
            val sk = af { it < 0 }; val jv = af { it in 1..7 }
            lexime.incrementAndGet(); prisNeRruge()
            pergjigju(x, 200, JSONObject().put("ok", true).put("dita", sot.toString()).put("emri", "besa").put("ekipa", true).put("sot", af { it == 0L })
                .put("java", te60(jv)).put("javaN", jv.length()).put("skaduara", sk.length()).put("skaduaraL", te60(sk)))
        }
        srv.createContext("/ora/krejt") { x -> prisNeRruge(); pergjigju(x, 200, JSONObject().put("ok", true).put("dita", sot.toString()).put("d7", d(7)).put("d30", d(30)).put("krejt", af { true })) }
        srv.createContext("/ora/hiq") { x ->
            val t = JSONObject(x.requestBody.bufferedReader().readText())
            if (statusi == 200) {
                postimet.add(t)
                val ids = t.optJSONArray("ids")?.let { a -> (0 until a.length()).map { a.getString(it) } } ?: listOf(t.getString("i"))
                synchronized(hequr) { if (!t.optBoolean("zhbej")) hequr.addAll(ids) else if (!kthimiVonon) hequr.removeAll(ids.toSet()) }
            }
            pergjigju(x, statusi, JSONObject().put("ok", statusi == 200))
        }
        srv.createContext("/ora/koleget") { x -> // "u1" dy herë: më parë e rrëzonte listën (çelës i përsëritur)
            pergjigju(x, 200, JSONObject().put("ok", true).put("koleget", JSONArray(listOf("u1" to "Agim", "u2" to "Besa", "u1" to "Agim").map { JSONObject().put("uid", it.first).put("emri", it.second) })))
        }
        srv.createContext("/ora/kerkese") { x ->
            kerkesat.add(JSONObject(x.requestBody.bufferedReader().readText())); prisNeRruge()
            pergjigju(x, statusi, JSONObject().put("ok", statusi == 200).put("n", 1))
        }
        srv.start()
        Api.serveri = "http://127.0.0.1:" + srv.address.port
        Rikthimi.perpara = true; Rikthimi.deshtoi = false
        Api.humbiLidhja(ctx) // "Zhbëj" i testit të mëparshëm mbahet në memorie 2 minuta (Api.kthyer)
        ctx.getSharedPreferences("stoku", Context.MODE_PRIVATE).edit().clear().putBoolean("lidhur", true).commit()
        gjuha("sq") // testet e tjera (StokuOraApp) e lënë anglisht
    }
    private fun gjuha(g: String) { ctx.getSharedPreferences("gjuha", Context.MODE_PRIVATE).edit().putString("gjuha", g).commit(); Gjuha.nis(ctx) }
    @After fun mbyll() { srv.stop(0) }

    private fun hapListen() {
        r.setContent { ListaEkrani(kurShkeputet = {}, kurHumbetLidhja = {}) }
        r.waitUntil(10_000) { r.onAllNodesWithText("Mars 51g").fetchSemanticsNodes().isNotEmpty() }
    }
    private val ruajtja get() = ctx.getSharedPreferences("stoku", Context.MODE_PRIVATE)
    private fun <T> pris(f: suspend () -> T): T = kotlinx.coroutines.runBlocking { f() }
    private fun foto(emri: String) { r.waitForIdle(); r.onRoot().captureRoboImage("build/pamjet/ora-$emri.png") }
    private fun ka(t: String, pjese: Boolean = false) = r.onAllNodesWithText(t, substring = pjese).fetchSemanticsNodes().isNotEmpty()
    private fun hiqe(emri: String) { r.onNodeWithText(emri).performClick(); r.waitForIdle(); r.onNodeWithText("E hoqa nga rafti").performClick() }
    private fun prit(kushti: () -> Boolean) = r.waitUntil(10_000, kushti)
    private fun shko(t: String) { r.onNode(hasScrollToNodeAction()).performScrollToNode(hasText(t)); r.waitForIdle() }
    private fun prek(t: String) { shko(t); r.onNodeWithText(t).performClick() }

    @Test fun pasHeqjesListaMenjehereDheZhbejIkenPas3s() {
        hapListen()
        r.mainClock.autoAdvance = false
        r.onNodeWithText("Mars 51g").performClick(); r.mainClock.advanceTimeBy(500)
        r.onNodeWithText("E hoqa nga rafti").performClick(); r.mainClock.advanceTimeBy(300)
        r.onNodeWithText("E hoqa nga rafti").assertDoesNotExist() // s'është më te produkti
        r.onNodeWithText("KA SKADUAR · 1").assertIsDisplayed() // lista është hapur menjëherë (njëjës: mbeti 1)
        r.onNodeWithText("Zhbëj", substring = true).assertIsDisplayed()
        r.onNodeWithText("Mars 51g").assertDoesNotExist()
        r.mainClock.advanceTimeBy(2000); assertTrue("para 3 s ende duket", ka("Zhbëj", true))
        r.mainClock.advanceTimeBy(1500); assertFalse("pas 3 s s'duket më", ka("Zhbëj", true))
        prit { postimet.isNotEmpty() }
        assertEquals("a1", postimet[0].getString("i")); assertFalse(postimet[0].getBoolean("zhbej")); assertTrue(postimet[0].getLong("koha") > 0)
        prit { Api.neRadhe(ctx) == 0 }
    }

    /** Shkaku i vërtetë: dora ulej menjëherë, ora flinte dhe koha s'numërohej. Tash fikja e ekranit e mbyll shiritin në çast. */
    @Test fun ekraniIFikurEMbyllMenjehere() {
        hapListen()
        r.mainClock.autoAdvance = false
        r.onNodeWithText("Mars 51g").performClick(); r.mainClock.advanceTimeBy(500)
        r.onNodeWithText("E hoqa nga rafti").performClick(); r.mainClock.advanceTimeBy(100)
        assertTrue(ka("Zhbëj", true))
        // onPause dhe onResume njëri pas tjetrit, pa asnjë kornizë në mes (ora fiket menjëherë dhe kthehet më vonë): as atëherë s'shihet më
        r.runOnUiThread { Rikthimi.perpara = false; Rikthimi.pauzat++; Rikthimi.perpara = true; Snapshot.sendApplyNotifications() }
        r.mainClock.advanceTimeByFrame(); r.mainClock.advanceTimeByFrame()
        assertFalse("ekrani u fik: shiriti iku", ka("Zhbëj", true)); assertTrue(ka("KA SKADUAR · 1"))
    }

    /** Kërkesa e nisur para "Shkëput orën" mbaron pas saj: lista e llogarisë së vjetër s'kthehet në orë (as te pllaka) */
    @Test fun kerkesaENisurParaShkeputjesSRuhet() {
        val arriti = CountDownLatch(2); val leshoje = CountDownLatch(1); ndalo = arriti to leshoje
        val sekreti = Api.sekreti(ctx)
        val gabimet = CopyOnWriteArrayList<Throwable>()
        val fijet = listOf<suspend () -> Unit>({ Api.merrListen(ctx) }, { Api.merrKrejt(ctx) }).map { f ->
            kotlin.concurrent.thread { try { kotlinx.coroutines.runBlocking { f() } } catch (e: Throwable) { gabimet += e } }
        }
        assertTrue(arriti.await(10, TimeUnit.SECONDS))
        Api.shkeput(ctx); ndalo = null; leshoje.countDown()
        fijet.forEach { it.join(15_000) }
        val p = ctx.getSharedPreferences("stoku", Context.MODE_PRIVATE)
        assertNull(p.getString("lista", null)); assertNull(p.getString("krejt", null)); assertFalse(Api.lidhur(ctx))
        assertTrue("sekret i ri", Api.sekreti(ctx) != sekreti)
        assertEquals("të dyja kërkesat", 2, gabimet.count { it is PaLidhje })
    }

    @Test fun zhbejEKthenMenjehere() {
        hapListen(); hiqe("Mars 51g")
        r.onNodeWithText("Zhbëj", substring = true).performClick(); r.waitForIdle()
        assertTrue("produkti u kthye", ka("Mars 51g")); assertTrue(ka("KANË SKADUAR · 2")); assertFalse(ka("Zhbëj", true))
        prit { Api.neRadhe(ctx) == 0 }
        assertTrue("te serveri s'mbetet e hequr", synchronized(hequr) { hequr.isEmpty() })
        assertFalse(Api.teHequrat(ctx).contains("a1"))
    }

    /** Serveri (KV) e jep ende listën e vjetër: produkti i sapohequr s'kthehet te lista kur dora ngrihet sërish */
    @Test fun serveriMeVoneseSeKthenProduktin() {
        vonese = true
        hapListen(); hiqe("Mars 51g"); prit { postimet.isNotEmpty() && Api.neRadhe(ctx) == 0 }
        val para = lexime.get()
        Rikthimi.n++ // onResume: lista merret sërish
        prit { lexime.get() > para }; Thread.sleep(300); r.waitForIdle()
        assertFalse(ka("Mars 51g")); assertTrue(ka("KA SKADUAR · 1"))
    }

    @Test fun paInternetRuhetDheDergohetVete() {
        hapListen()
        val porta = Api.serveri
        Api.serveri = "http://127.0.0.1:1" // pa lidhje
        hiqe("Mars 51g"); r.waitForIdle()
        prit { Api.neRadhe(ctx) == 1 }
        assertFalse(ka("Mars 51g")); assertTrue(postimet.isEmpty())
        // Aplikacioni u mbyll: radha dhe lista janë në orë; pllaka/komplikacioni e shohin pa produktin
        assertTrue("a1" in Api.teHequrat(ctx)); assertEquals(1, Api.listaERuajtur(ctx)!!.skaduara)
        Api.serveri = porta
        val d = kotlinx.coroutines.runBlocking { Api.dergoRadhen(ctx) } // RadhaJob
        assertTrue(d.krejt); assertEquals(0, Api.neRadhe(ctx)); assertEquals("a1", postimet.single().getString("i"))
    }

    /** Pa internet: heqja dhe "Zhbëj" anulohen në orë, asgjë s'shkon te serveri */
    @Test fun zhbejPaInternetEAnulon() {
        Api.serveri = "http://127.0.0.1:1"
        Api.sheno(ctx, listOf("a1", "a2"), zhbej = false); assertEquals(2, Api.neRadhe(ctx))
        Api.sheno(ctx, listOf("a1"), zhbej = true); assertEquals(1, Api.neRadhe(ctx)); assertEquals(setOf("a2"), Api.teHequrat(ctx))
        Api.sheno(ctx, listOf("a2"), zhbej = true); assertEquals(0, Api.neRadhe(ctx)); assertTrue(Api.teHequrat(ctx).isEmpty())
    }

    @Test fun serveriSePranonKthehetMeGabim() {
        hapListen(); statusi = 400
        hiqe("Mars 51g")
        prit { ka("Mars 51g") }
        assertTrue("gabimi del poshtë", ka("Heqja nuk u ruajt. Provo prapë.")); assertEquals(0, Api.neRadhe(ctx)); assertFalse("a1" in Api.teHequrat(ctx))
    }

    @Test fun hiqiTeGjithaMeZhbej() {
        hapListen()
        r.onNode(hasScrollToNodeAction()).performScrollToNode(hasText("Hiqi të gjitha nga rafti"))
        r.onNodeWithText("Hiqi të gjitha nga rafti").performClick(); r.waitForIdle()
        r.onNodeWithText("Po, i hoqa të gjitha").performClick(); r.waitForIdle()
        assertFalse(ka("Mars 51g")); assertFalse(ka("Jogurt 150g"))
        prit { postimet.isNotEmpty() }
        assertEquals("një kërkesë për krejt", listOf("a1", "a2"), postimet[0].getJSONArray("ids").let { a -> (0 until a.length()).map { a.getString(it) } }.sorted())
        r.onNodeWithText("Zhbëj", substring = true).performClick(); r.waitForIdle()
        r.onNode(hasScrollToNodeAction()).performScrollToNode(hasText("KANË SKADUAR · 2"))
        assertTrue(ka("Mars 51g") && ka("Jogurt 150g") && ka("KANË SKADUAR · 2"))
        prit { Api.neRadhe(ctx) == 0 }; assertTrue(synchronized(hequr) { hequr.isEmpty() })
    }

    /** Prekja e dytë e shpejtë bie mbi listën që sapo u hap: s'hap dhe s'heq produkt tjetër */
    @Test fun prekjaEDyfishteSHeqProduktTjeter() {
        hapListen()
        r.onNodeWithText("Mars 51g").performClick(); r.waitForIdle()
        r.onNodeWithText("E hoqa nga rafti").performClick()
        r.onAllNodesWithText("Jogurt 150g").fetchSemanticsNodes().let { if (it.isNotEmpty()) r.onNodeWithText("Jogurt 150g").performClick() }
        r.waitForIdle()
        assertFalse(ka("E hoqa nga rafti")); prit { Api.neRadhe(ctx) == 0 }
        assertEquals(setOf("a1"), synchronized(hequr) { hequr.toSet() })
    }

    /** Orët para Wear OS 6: rrëshqitja djathtas te produkti kthen te lista (më parë mbyllte krejt aplikacionin) */
    @Test fun rreshqitjaKthenTeLista() {
        hapListen()
        r.onNodeWithText("Mars 51g").performClick(); r.waitForIdle(); assertTrue(ka("E hoqa nga rafti"))
        r.onRoot().performTouchInput { swipeRight() }; r.waitForIdle()
        assertFalse(ka("E hoqa nga rafti")); assertTrue(ka("KANË SKADUAR · 2"))
    }

    /** Anglisht (gjuha e Play-it): emrat e produkteve siç janë shkruar ("Mars" s'është muaji "March", "10 copë" mbetet në emër) */
    @Test fun emratSiJaneShkruar() {
        try {
            gjuha("en"); assertTrue(Gjuha.en)
            hapListen()
            assertTrue(ka("Mars 51g")); assertFalse(ka("March", true)); assertTrue(ka("EXPIRED · 2"))
            assertEquals("22.12 · 3 pcs · Mars Shpk", poshteMeFurnizues(Afat("x", "Mars", "", "2026-12-22", 3, "Mars Shpk")))
            r.onNodeWithText("Mars 51g").performClick(); r.waitForIdle(); r.onNodeWithText("I removed it from the shelf").performClick(); r.waitForIdle()
            assertTrue(ka("Undo", true)); assertTrue(ka("Removed: Mars 51g", true))
        } finally { gjuha("sq") }
    }

    // ---------- 2.1.2027 (pronari: "Hiqja bre qat shenj tick kudo ... bone nuk skadon ... qit barkodin nfusha pa kliku ... gjej gjdo bugs") ----------

    /** Barkodi shihet te karta, pa hyrë te produkti; te produkti në rresht më vete; asnjë ✓ */
    @Test fun barkodiTeKarta() {
        hapListen()
        assertTrue("te lista", ka("3891")); assertTrue(ka("3892")); assertFalse(ka("✓", true))
        r.onNodeWithText("Mars 51g").performClick(); r.waitForIdle()
        assertTrue(ka("3891")); assertTrue(ka("Skadoi më " + dataShkurt(d(-2)) + " · 3 copë")); assertTrue(ka("E hoqa nga rafti")); assertFalse(ka("✓", true))
        r.onNodeWithText("E hoqa nga rafti").performClick(); r.waitForIdle()
        assertTrue(ka("U hoq: Mars 51g")); assertFalse(ka("✓", true))
    }

    /** Lista e ruajtur dje, pa internet: ajo që skadonte dje s'është më "sot", ajo e sotmja s'është "këtë javë" */
    @Test fun listaEDjeshmePaInternet() {
        fun a(i: String, n: Long) = JSONObject().put("i", i).put("e", "P$i").put("b", "59$i").put("d", d(n))
        ruajtja.edit().putString("lista", JSONObject().put("ok", true).put("dita", d(-1)).put("emri", "besa").put("ekipa", true).put("sot", JSONArray(listOf(a("x", -1))))
            .put("java", JSONArray(listOf(a("y", 0), a("z", 3)))).put("javaN", 2).put("skaduara", 1).put("skaduaraL", JSONArray(listOf(a("w", -4)))).toString())
            .putString("krejt", JSONObject().put("ok", true).put("dita", d(-1)).put("d7", d(6)).put("d30", d(29))
                .put("krejt", JSONArray(listOf(a("w", -4), a("x", -1), a("y", 0), a("z", 3), a("q", 7), a("p", 30)))).toString()).commit()
        val l = Api.listaERuajtur(ctx)!!; val k = Api.krejtERuajtur(ctx)!!
        assertEquals(listOf("x", "w"), l.skaduaraL.map { it.id }); assertEquals(2, l.skaduara); assertEquals(listOf("y"), l.sot.map { it.id })
        assertEquals("edhe dita e 7-të, nga lista e plotë", listOf("z", "q"), l.java.map { it.id }); assertEquals(2, l.javaN)
        assertEquals(sot.toString(), l.dita); assertEquals(d(-1), l.eMarre); assertEquals(d(7), k.d7); assertEquals(d(30), k.d30)
        // E ruajtur prapë (heqje pa internet): mban mend se cilës ditë i përket
        Api.ruajListen(ctx, l); assertEquals(d(-1), Api.listaERuajtur(ctx)!!.eMarre); assertEquals(l, Api.listaERuajtur(ctx))
        Api.serveri = "http://127.0.0.1:1"
        r.setContent { ListaEkrani(kurShkeputet = {}, kurHumbetLidhja = {}) }
        prit { ka("Pa lidhje · lista e " + dataShkurt(d(-1))) }
        assertTrue(ka("KANË SKADUAR · 2")); assertTrue(ka("Px")); foto("sq-lista-e-djeshme")
        r.onNode(hasScrollToNodeAction()).performScrollToNode(hasText("SKADON SOT · 1"))
    }

    /** Pa internet dhe pa listë të ruajtur: s'shkruan "SKADOJNË SOT · 0"; kur kthehet lidhja, lista merret */
    @Test fun paListeDhePaInternet() {
        val porta = Api.serveri; Api.serveri = "http://127.0.0.1:1"
        r.setContent { ListaEkrani(kurShkeputet = {}, kurHumbetLidhja = {}) }
        prit { ka("Nuk ka lidhje me serverin.") }
        assertFalse(ka("SKADOJNË SOT", true)); foto("sq-pa-lidhje")
        prit { Rikthimi.deshtoi } // MainActivity.onAvailable e shikon këtë
        Api.serveri = porta; r.runOnUiThread { Rikthimi.n++ }
        prit { ka("Mars 51g") }; assertFalse(Rikthimi.deshtoi); assertFalse(ka("Nuk ka lidhje", true))
    }

    /** Mbi 60 të skaduara: serveri jep 60 rreshta, lista i nxjerr krejt dhe "Hiqi të gjitha" i heq krejt (më parë 15 mbeteshin) */
    @Test fun mbi60TeSkaduara() {
        krejt = (1..75).map { Triple("k$it", "Produkti $it", -1L - it % 5) }
        r.setContent { ListaEkrani(kurShkeputet = {}, kurHumbetLidhja = {}) }
        prit { ka("KANË SKADUAR · 75") }
        r.onNode(hasScrollToNodeAction()).performScrollToNode(hasText("Hiqi të gjitha nga rafti"))
        assertTrue(ka("75 të skaduara"))
        r.onNodeWithText("Hiqi të gjitha nga rafti").performClick(); r.waitForIdle(); foto("sq-hiqi-krejt")
        r.onNodeWithText("Po, i hoqa të gjitha").performClick(); r.waitForIdle()
        prit { Api.neRadhe(ctx) == 0 }
        assertEquals(75, synchronized(hequr) { hequr.size }); assertTrue(ka("Asgjë për t'u hequr\nkëtë javë"))
    }

    /** "Zhbëj": serveri (KV) e mban edhe pak si të hequr; produkti i kthyer s'zhduket prapë në rifreskimin e parë */
    @Test fun iKthyeriSZhduketKurServeriVonon() {
        val a1 = pris { Api.merrListen(ctx) }.skaduaraL.first { it.id == "a1" }
        Api.sheno(ctx, listOf("a1"), zhbej = false); pris { Api.dergoRadhen(ctx) }
        kthimiVonon = true
        Api.sheno(ctx, listOf("a1"), zhbej = true); Api.uKthyen(listOf(a1)); pris { Api.dergoRadhen(ctx) }
        assertTrue("serveri ende s'e jep", "a1" in synchronized(hequr) { hequr.toSet() })
        val l = pris { Api.merrListen(ctx) }
        assertTrue("a1" in l.skaduaraL.map { it.id }); assertEquals(2, l.skaduara); assertTrue(pris { Api.merrKrejt(ctx) }.krejt.any { it.id == "a1" })
        Api.sheno(ctx, listOf("a1"), zhbej = false) // u hoq vërtet: s'kthehet
        assertFalse("a1" in Api.listaERuajtur(ctx)!!.skaduaraL.map { it.id }); assertFalse("a1" in pris { Api.merrListen(ctx) }.skaduaraL.map { it.id })
    }

    /** Lista e plotë e ruajtur (kërkimi pa internet): i hequri s'kthehet as pas 2 minutash */
    @Test fun iHequriSKthehetTeKerkimi() {
        pris { Api.merrKrejt(ctx) }; assertTrue(Api.krejtERuajtur(ctx)!!.krejt.any { it.id == "a1" })
        Api.sheno(ctx, listOf("a1"), zhbej = false); pris { Api.dergoRadhen(ctx) }
        ruajtja.edit().remove("hequrTash").commit() // kaluan 2 minuta
        assertFalse(Api.krejtERuajtur(ctx)!!.krejt.any { it.id == "a1" })
        Api.sheno(ctx, listOf("a1"), zhbej = true); assertTrue(Api.krejtERuajtur(ctx)!!.krejt.any { it.id == "a1" })
    }

    /** Kërkesa te kolegu: uid e përsëritur s'e rrëzon listën; kthimi mbrapa para përgjigjes s'e ndal kërkesën dhe "U dërgua" del prapë */
    @Test fun kerkesaTeKolegu() {
        hapListen()
        r.onNodeWithText("Mars 51g").performClick(); r.waitForIdle(); prek("Kërko heqje nga grupi")
        prit { ka("I gjithë grupi") }; assertTrue(ka("2 kolegë")); foto("sq-koleget")
        val arriti = CountDownLatch(1); val leshoje = CountDownLatch(1); ndalo = arriti to leshoje
        prek("Agim"); assertTrue(arriti.await(10, TimeUnit.SECONDS)); prek("Mbrapa"); r.waitForIdle()
        assertTrue("te produkti", ka("E hoqa nga rafti")); ndalo = null; leshoje.countDown()
        prit { ka("U dërgua") }; assertTrue("mbetet te produkti", ka("E hoqa nga rafti"))
        assertEquals("u1", kerkesat.single().getString("perUid"))
        // Serveri s'e pranon: gabimi shihet menjëherë poshtë
        prit { !ka("U dërgua") } // shiriti ikën vetë
        statusi = 500; prek("Kërko heqje nga grupi"); prit { ka("I gjithë grupi") }
        prek("Besa"); prit { ka("Nuk u dërgua. Provo prapë.") }; foto("sq-nuk-u-dergua")
    }

    /** Kërkimi: barkodi me hapësira, disa fjalë pa renditje, pa shenja; dalin krejt rezultatet */
    @Test fun kerkimi() {
        val l = listOf(Afat("1", "Jaffa Plus Dredhëz 2L", "5901234123457", d(3), 1, "Jaffa Shpk"), Afat("2", "Qumësht 1L", "3890010010012", d(40), 6, "Vita", "Viva Fresh"), Afat("3", "4006381333931", "4006381333931", d(1), 2))
        fun g(q: String) = kerko(l, q).map { it.id }
        assertEquals(listOf("1"), g("590 1234")); assertEquals(listOf("1"), g("5901-2341 23457")); assertEquals(listOf("1"), g("jaffa 2l")); assertEquals(listOf("1"), g("Dredhez jaffa."))
        assertEquals(listOf("2"), g("qumesht viva")); assertEquals(listOf("2"), g("QUMËSHT")); assertEquals(listOf("3"), g("4006")); assertTrue(g("").isEmpty()); assertTrue(g(" . ").isEmpty()); assertTrue(g("jaffa vita").isEmpty())
        assertEquals("", l[2].barkodiVec); assertEquals("5901234123457", l[0].barkodiVec)
        assertEquals(200, kerko((1..200).map { Afat("$it", "Kos $it", "", d(1), 1) }, "kos").size)
        r.setContent { KerkoEkrani(Krejt(sot.toString(), d(7), d(30), l), false, null, "5901 234", {}, kurPreket = { _, _, _ -> }) }
        r.waitForIdle(); assertTrue(ka("1 produkt")); assertTrue(ka("5901234123457")); foto("sq-kerkimi")
    }

    /** "Shkëput orën": konfirmimi vlen 5 sekonda, pastaj prekja e parë s'e shkëput më */
    @Test fun konfirmimiIShkeputjesSkadon() {
        var shkeputur = 0
        r.mainClock.autoAdvance = false
        r.setContent { Cilesimet(emri = "besa", kurShkeputet = { shkeputur++ }) }
        r.mainClock.advanceTimeBy(100)
        r.onNodeWithText("Shkëput orën").performClick(); r.mainClock.advanceTimeBy(300); assertTrue(ka("Prek sërish për ta shkëputur"))
        r.mainClock.advanceTimeBy(5500); assertTrue("u harrua", ka("Shkëput orën")); assertEquals(0, shkeputur)
        r.onNodeWithText("Shkëput orën").performClick(); r.mainClock.advanceTimeBy(300); r.onNodeWithText("Prek sërish për ta shkëputur").performClick(); assertEquals(1, shkeputur)
    }

    /** Asnjë ✓ dhe asnjë "s'…" te tekstet e orës (komentet s'numërohen) */
    @Test fun tekstetPaShenjenDhePaShkurtesa() {
        val f = java.io.File("src/main").walkTopDown().filter { it.extension == "kt" || it.extension == "xml" }.toList(); assertTrue("skedarë: " + f.size, f.size > 15)
        val vargu = Regex("\"(?:[^\"\\\\\\n]++|\\\\.)*+\"") // pa kthim mbrapa (++, *+): vizatimet te XML-të kanë vargje shumë të gjata
        for (x in f) {
            val t = x.readText(); assertFalse(x.name, t.any { it in "✓✔☑" })
            val pa = t.replace(Regex("/\\*.*?\\*/", RegexOption.DOT_MATCHES_ALL), "").replace(Regex("(?m)(^|[^:\"])//.*$"), "$1")
            for (m in vargu.findAll(pa)) assertFalse(x.name + ": " + m.value, Regex("(^|[^A-Za-zËÇëç])[Ss]'[a-zëç]").containsMatchIn(m.value))
        }
    }
}
