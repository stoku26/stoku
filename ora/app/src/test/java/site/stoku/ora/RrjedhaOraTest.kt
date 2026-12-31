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
@Config(sdk = [34], qualifiers = "w227dp-h227dp-round-xhdpi", application = Application::class)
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
    private val krejt = listOf(Triple("a1", "Mars 51g", -2L), Triple("a2", "Jogurt 150g", -1L), Triple("a3", "Qumesht 1L", 0L), Triple("a4", "Djathe 400g", 3L), Triple("a5", "Leng 10 copë", 45L))
    private fun af(filtri: (Long) -> Boolean) = JSONArray(krejt.filter { filtri(it.third) && (vonese || it.first !in hequr) }
        .map { JSONObject().put("i", it.first).put("e", it.second).put("b", "389" + it.first.drop(1)).put("d", d(it.third)).put("s", 3) })
    private fun pergjigju(x: HttpExchange, kodi: Int, j: JSONObject) { val b = j.toString().toByteArray(); x.sendResponseHeaders(kodi, b.size.toLong()); x.responseBody.use { it.write(b) } }

    @Before fun nis() {
        srv = HttpServer.create(InetSocketAddress("127.0.0.1", 0), 0)
        srv.executor = Executors.newCachedThreadPool()
        srv.createContext("/ora/sot") { x ->
            val sk = af { it < 0 }; val jv = af { it in 1..7 }
            lexime.incrementAndGet(); prisNeRruge()
            pergjigju(x, 200, JSONObject().put("ok", true).put("dita", sot.toString()).put("emri", "besa").put("ekipa", true).put("sot", af { it == 0L })
                .put("java", jv).put("javaN", jv.length()).put("skaduara", sk.length()).put("skaduaraL", sk))
        }
        srv.createContext("/ora/krejt") { x -> prisNeRruge(); pergjigju(x, 200, JSONObject().put("ok", true).put("dita", sot.toString()).put("d7", d(7)).put("d30", d(30)).put("krejt", af { true })) }
        srv.createContext("/ora/hiq") { x ->
            val t = JSONObject(x.requestBody.bufferedReader().readText())
            if (statusi == 200) {
                postimet.add(t)
                val ids = t.optJSONArray("ids")?.let { a -> (0 until a.length()).map { a.getString(it) } } ?: listOf(t.getString("i"))
                synchronized(hequr) { if (t.optBoolean("zhbej")) hequr.removeAll(ids.toSet()) else hequr.addAll(ids) }
            }
            pergjigju(x, statusi, JSONObject().put("ok", statusi == 200))
        }
        srv.start()
        Api.serveri = "http://127.0.0.1:" + srv.address.port
        Rikthimi.perpara = true
        ctx.getSharedPreferences("stoku", Context.MODE_PRIVATE).edit().clear().putBoolean("lidhur", true).commit()
        gjuha("sq") // testet e tjera (StokuOraApp) e lënë anglisht
    }
    private fun gjuha(g: String) { ctx.getSharedPreferences("gjuha", Context.MODE_PRIVATE).edit().putString("gjuha", g).commit(); Gjuha.nis(ctx) }
    @After fun mbyll() { srv.stop(0) }

    private fun hapListen() {
        r.setContent { ListaEkrani(kurShkeputet = {}, kurHumbetLidhja = {}) }
        r.waitUntil(10_000) { r.onAllNodesWithText("Mars 51g").fetchSemanticsNodes().isNotEmpty() }
    }
    private fun ka(t: String, pjese: Boolean = false) = r.onAllNodesWithText(t, substring = pjese).fetchSemanticsNodes().isNotEmpty()
    private fun hiqe(emri: String) { r.onNodeWithText(emri).performClick(); r.waitForIdle(); r.onNodeWithText("✓ E hoqa nga rafti").performClick() }
    private fun prit(kushti: () -> Boolean) = r.waitUntil(10_000, kushti)

    @Test fun pasHeqjesListaMenjehereDheZhbejIkenPas3s() {
        hapListen()
        r.mainClock.autoAdvance = false
        r.onNodeWithText("Mars 51g").performClick(); r.mainClock.advanceTimeBy(500)
        r.onNodeWithText("✓ E hoqa nga rafti").performClick(); r.mainClock.advanceTimeBy(300)
        r.onNodeWithText("✓ E hoqa nga rafti").assertDoesNotExist() // s'është më te produkti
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
        r.onNodeWithText("✓ E hoqa nga rafti").performClick(); r.mainClock.advanceTimeBy(100)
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
        assertTrue("gabimi del poshtë", ka("Heqja s'u ruajt. Provo prapë.")); assertEquals(0, Api.neRadhe(ctx)); assertFalse("a1" in Api.teHequrat(ctx))
    }

    @Test fun hiqiTeGjithaMeZhbej() {
        hapListen()
        r.onNode(hasScrollToNodeAction()).performScrollToNode(hasText("Hiqi të gjitha nga rafti"))
        r.onNodeWithText("Hiqi të gjitha nga rafti").performClick(); r.waitForIdle()
        r.onNodeWithText("✓ Po, i hoqa të gjitha").performClick(); r.waitForIdle()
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
        r.onNodeWithText("✓ E hoqa nga rafti").performClick()
        r.onAllNodesWithText("Jogurt 150g").fetchSemanticsNodes().let { if (it.isNotEmpty()) r.onNodeWithText("Jogurt 150g").performClick() }
        r.waitForIdle()
        assertFalse(ka("✓ E hoqa nga rafti")); prit { Api.neRadhe(ctx) == 0 }
        assertEquals(setOf("a1"), synchronized(hequr) { hequr.toSet() })
    }

    /** Orët para Wear OS 6: rrëshqitja djathtas te produkti kthen te lista (më parë mbyllte krejt aplikacionin) */
    @Test fun rreshqitjaKthenTeLista() {
        hapListen()
        r.onNodeWithText("Mars 51g").performClick(); r.waitForIdle(); assertTrue(ka("✓ E hoqa nga rafti"))
        r.onRoot().performTouchInput { swipeRight() }; r.waitForIdle()
        assertFalse(ka("✓ E hoqa nga rafti")); assertTrue(ka("KANË SKADUAR · 2"))
    }

    /** Anglisht (gjuha e Play-it): emrat e produkteve siç janë shkruar ("Mars" s'është muaji "March", "10 copë" mbetet në emër) */
    @Test fun emratSiJaneShkruar() {
        try {
            gjuha("en"); assertTrue(Gjuha.en)
            hapListen()
            assertTrue(ka("Mars 51g")); assertFalse(ka("March", true)); assertTrue(ka("EXPIRED · 2"))
            assertEquals("22.12 · 3 pcs · Mars Shpk", poshteMeFurnizues(Afat("x", "Mars", "", "2026-12-22", 3, "Mars Shpk")))
            r.onNodeWithText("Mars 51g").performClick(); r.waitForIdle(); r.onNodeWithText("✓ I removed it from the shelf").performClick(); r.waitForIdle()
            assertTrue(ka("Undo", true)); assertTrue(ka("Removed: Mars 51g", true))
        } finally { gjuha("sq") }
    }
}
