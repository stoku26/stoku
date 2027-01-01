package site.stoku.vendas

import kotlinx.coroutines.launch
import androidx.lifecycle.lifecycleScope
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.widthIn
import androidx.compose.ui.draw.clip
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import site.stoku.vendas.ui.Icon
import site.stoku.vendas.ui.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp
import androidx.core.view.WindowInsetsControllerCompat
import site.stoku.logjika.Afatet
import site.stoku.vendas.ui.AfatetEkrani
import site.stoku.vendas.ui.CilesimetEkrani
import site.stoku.vendas.ui.DukeULidhur
import site.stoku.vendas.ui.Ik
import site.stoku.vendas.ui.N
import site.stoku.vendas.ui.DritaretEMarketeve
import site.stoku.vendas.ui.GrupiEkrani
import site.stoku.vendas.ui.Porta
import site.stoku.vendas.ui.Shenja
import site.stoku.vendas.ui.Skaneri
import site.stoku.vendas.ui.MalliEkrani
import site.stoku.vendas.ui.BallinaEkrani
import site.stoku.vendas.ui.BallinaButoni
import site.stoku.vendas.ui.BALLINA
import site.stoku.vendas.ui.BALLINA_MADHESIA
import site.stoku.vendas.ui.BALLINA_MBI_SHIRIT
import site.stoku.vendas.ui.StokuTema
import site.stoku.vendas.ui.ToastPamja
import site.stoku.vendas.ui.tx

/**
 * Dita e sotme si gjendje e Compose-it: ndryshon pas mesnatës (ose kur kthehesh në aplikacion një ditë tjetër).
 * Me një dritare (Flete) të hapur pret derisa të mbyllet, që ekrani të mos vizatohet nga e para ndërsa shkruan.
 */
object Dita {
    var sot by mutableStateOf(java.time.LocalDate.now())
        private set
    var hapura by mutableStateOf(0)
    fun rifresko() { val d = java.time.LocalDate.now(); if (d != sot && hapura <= 0) sot = d }
}

class MainActivity : ComponentActivity() {
    companion object {
        /** Tabi që kërkohet nga jashtë (njoftimi i prekur): "afatet", "grupi" */
        val tabiKerkuar = kotlinx.coroutines.flow.MutableStateFlow<String?>(null)
        /** v283: afati që duhet hapur te Afatet (prekja e një ngjarjeje te Aktiviteti) */
        val afatiKerkuar = kotlinx.coroutines.flow.MutableStateFlow<String?>(null)
        /** Ballina: veprimi te Afatet: "i-ri", "i-ri:<barkodi>" ose "pdf" */
        val veprimiIAfateve = kotlinx.coroutines.flow.MutableStateFlow<String?>(null)
        /** Ballina (kërkimi kudo): faqja e Cilësimeve që hapet ("pamja", "skenimi", "lista", "llogaria"…) */
        val cilesimiKerkuar = kotlinx.coroutines.flow.MutableStateFlow<String?>(null)
        /** Ballina: produkti i skanuar që hapet te Malli (folderi, barkodi) */
        val produktiKerkuar = kotlinx.coroutines.flow.MutableStateFlow<Pair<String, String>?>(null)
    }

    private fun lexoTabin(i: android.content.Intent?) {
        val t = i?.getStringExtra(Njoftimet.EXTRA_TABI)?.takeIf { it.isNotEmpty() } ?: return
        if (t != "gabimet") { tabiKerkuar.value = t; return }
        // Hyrja 144: njoftimi "Gabim i ri" → Cilësimet → Gabimet (faqja lejohet vetëm pasi të lexohet lista)
        tabiKerkuar.value = "cilesimet"
        lifecycleScope.launch { try { Gabimet.rifresko(true) } catch (e: Exception) { }; if (Gabimet.lista.value.isNotEmpty()) cilesimiKerkuar.value = "gabimet" }
    }

    override fun onNewIntent(intent: android.content.Intent) {
        super.onNewIntent(intent)
        lexoTabin(intent)
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        site.stoku.vendas.ui.Gjuha.nis(this) // web v355: gjuha e zgjedhur (edhe pas recreate())
        // Njoftimi i prekur e hap tabin e vet vetëm herën e parë: jo pas rrotullimit, ndërrimit të gjuhës ose hapjes nga aplikacionet e fundit
        if (savedInstanceState == null && ((intent?.flags ?: 0) and android.content.Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) == 0) lexoTabin(intent)
        val nate = resources.configuration.uiMode and android.content.res.Configuration.UI_MODE_NIGHT_MASK == android.content.res.Configuration.UI_MODE_NIGHT_YES
        site.stoku.vendas.ui.Shiritat.ekraniPlote(window, erret = nate, kontrastiPoshte = true) // pa enableEdgeToEdge(): shih Shiritat.kt
        site.stoku.vendas.ui.Shiritat.prapaKameres(window)
        setContent {
            val tema by Opsionet.tema.collectAsState() // v311: edhe nga llogaria
            val madhesia by Opsionet.madhesia.collectAsState()
            val pda by Opsionet.pda.collectAsState()
            val ngjE by Opsionet.ngjyratE.collectAsState()
            val ngjC by Opsionet.ngjyratC.collectAsState()
            // PDA: ekrani kyçet në portret (si te web-i)
            LaunchedEffect(pda) {
                requestedOrientation = if (pda) android.content.pm.ActivityInfo.SCREEN_ORIENTATION_PORTRAIT else android.content.pm.ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED
            }
            // "E madhe": i gjithë teksti dhe butonat pak më të mëdhenj (si zoom-i i web-it)
            val d0 = androidx.compose.ui.platform.LocalDensity.current
            val dendesia = if (madhesia == "e_madhe") androidx.compose.ui.unit.Density(d0.density * 1.12f, d0.fontScale) else d0
            androidx.compose.runtime.CompositionLocalProvider(androidx.compose.ui.platform.LocalDensity provides dendesia) {
            StokuTema(tema, ngjE, ngjC) {
                val erret = N.erret
                LaunchedEffect(erret) {
                    WindowInsetsControllerCompat(window, window.decorView).apply {
                        isAppearanceLightStatusBars = !erret; isAppearanceLightNavigationBars = !erret
                    }
                }
                var rrezimi by remember { mutableStateOf(StokuApp.prefsOse("rrezimi_i_fundit", "")) }
                Box(Modifier.fillMaxSize()) {
                    if (rrezimi.isNotEmpty() || !StokuApp.moduletNisur) EkraniIRrezimit {
                        StokuApp.vendosPref("rrezimi_i_fundit", ""); rrezimi = ""; StokuApp.nisModulet()
                        Grupi.vendosPerpara(true) // Hyrja 142: onStart kaloi para se të niseshin modulet (prania "Online tani")
                    } else Rrenja(tema) { Opsionet.vendosTemen(it) }
                }
            }
            }
        }
    }

    override fun onResume() {
        KohaKosoves.vendos()
        super.onResume()
        Dita.rifresko() // u kthye në aplikacion një ditë tjetër
        Pajisjet.rifresko() // Hyrja 81: "Aktive" te lista e pajisjeve
        Perditesimi.kontrollo(this, false) // sa herë hyn në aplikacion: a ka version të ri te Google Play
        if (!StokuApp.moduletNisur) return
        Sinkronizimi.neRikthim()
        Merchandiseri.kontrolloGps(false) // si web-i: vendndodhja kur hapet Stoku (jo më shpesh se 2 min)
        // Heqjet nga rafti të bëra në orën e dorës zbatohen këtu (jo më shpesh se 2 min)
        lifecycleScope.launch {
            val n = try { Push.zbatoHeqjetNgaOra(false) } catch (e: Exception) { 0 }
            if (n > 0) site.stoku.vendas.ui.Toast.trego(if (n == 1) "1 produkt u shënua i hequr nga rafti (nga ora)." else "$n produkte u shënuan të hequra nga rafti (nga ora).", 4000)
            try { Push.kontrolloOrarin() } catch (e: Exception) { } // Hyrja 142: njoftimi ditor që serveri e hoqi rinovohet vetë
        }
    }

    override fun onStart() {
        super.onStart()
        if (StokuApp.moduletNisur) Grupi.vendosPerpara(true) // prania te kolegët e grupit ("Online tani")
    }

    override fun onStop() {
        super.onStop()
        IkonaJashtme.perditeso(applicationContext) // Hyrja 76: ikona e ekranit bazë sipas temës (e errët / e çelët)
        if (!StokuApp.moduletNisur) return
        Sinkronizimi.dergoNesePret() // ndryshimi i fundit shkon në cloud edhe kur aplikacioni kalon në sfond
        Grupi.vendosPerpara(false)
    }
}

@Composable
internal fun Rrenja(tema: String, ndryshoTemen: (String) -> Unit) {
    val n = N
    val gati by Llogaria.gati.collectAsState()
    val p by Llogaria.perdoruesi.collectAsState()
    val vizitor by Llogaria.vizitor.collectAsState() // prova pa llogari (si "Hyr si vizitor" te web-i)
    when {
        !gati -> { DukeULidhur(); return }
        p == null && !vizitor -> { Porta(); Box(Modifier.fillMaxSize(), contentAlignment = Alignment.BottomCenter) { ToastPamja(poshte = 40.dp) }; return }
    }
    // Hyrja 136: emaili i llogarisë (mungon ose s'është konfirmuar → dritarja)
    LaunchedEffect(p?.uid) { val u = p?.uid; if (u != null && !StokuApp.neProve) { kotlinx.coroutines.delay(2500); try { Emaili.kontrollo(u) } catch (e: Exception) { } } }
    if (p != null) site.stoku.vendas.ui.DritarjaEEmailit()
    val gjEm by Emaili.gjendja.collectAsState()
    val lejet by Llogaria.lejet.collectAsState()
    val merch by Llogaria.merchandiserIRegjistrimit.collectAsState()
    remember(lejet, merch) { 0 } // rivizatohet kur ndryshojnë lejet
    var tabi by rememberSaveable { mutableStateOf("ballina") } // pronari: pas hyrjes dhe sa herë hapet aplikacioni, Ballina
    var folderi by rememberSaveable { mutableStateOf<String?>(null) }
    var skanimi by remember { mutableStateOf<((String) -> Unit)?>(null) }
    var numerimi by remember { mutableStateOf<((String) -> Boolean)?>(null) } // +1 pa e mbyllur kamerën (folderi)
    var skanimiShpejt by remember { mutableStateOf<String?>(null) } // v263: folderi i Skanimit të shpejtë
    val g by Dyqani.gjendja.collectAsState()
    val aktiviM by Merchandiseri.aktivi.collectAsState() // numri te tabi Afatet sipas marketit ku je
    val njGr by Grupi.njoftimet.collectAsState()
    val ftGr by Grupi.ftesatEMia.collectAsState()
    val krGr by Grupi.kerkesatEGrupit.collectAsState()
    val ngjGr by Grupi.ngjarjet.collectAsState()
    val gjGr by Grupi.gjendja.collectAsState()
    // Dita e sotme (si rifreskoNeseNderroiDita te web-i): pas mesnatës afatet rillogariten ("Sot", "Nesër", ngjyrat, numrat)
    val sot = Dita.sot
    LaunchedEffect(Unit) { androidx.compose.runtime.snapshotFlow { Dita.hapura }.collect { if (it <= 0) Dita.rifresko() } }
    LaunchedEffect(Unit) {
        if (StokuApp.neProve) return@LaunchedEffect
        while (true) {
            val tani = java.time.LocalDateTime.now()
            kotlinx.coroutines.delay(java.time.Duration.between(tani, tani.toLocalDate().plusDays(1).atStartOfDay()).toMillis() + 2000)
            Dita.rifresko()
        }
    }

    // Ballina (shtëpia) është gjithmonë në mes të shiritit dhe hapet i pari; tabi "Malli" (dikur "Stoku") ka ende lejen "stoku"
    // (çelësi i lejes ruhet te llogaritë dhe te web-i, prandaj s'ndryshohet)
    val TE_GJITHA_TABET = listOf("malli", "afatet", BALLINA, "grupi", "cilesimet")
    val tabet = listOfNotNull(
        if (Llogaria.leja("stoku")) Triple("malli", "Malli", Ik.Malli) else null,
        if (Llogaria.leja("afatet")) Triple("afatet", "Afatet", Ik.Afatet) else null,
        Triple(BALLINA, "Ballina", Ik.Ballina),
        if (Llogaria.leja("grupi")) Triple("grupi", "Grupi", Ik.Grupi) else null,
        Triple("cilesimet", "Cilësimet", Ik.Cilesimet)
    )
    if (tabet.none { it.first == tabi }) tabi = BALLINA
    // Njoftimi i prekur hap tabin e vet (Grupi, Afatet)
    val kerkuar by MainActivity.tabiKerkuar.collectAsState()
    LaunchedEffect(kerkuar) {
        val k = kerkuar ?: return@LaunchedEffect
        val k2 = if (k == "stoku") "malli" else k
        if (tabet.any { it.first == k2 }) { tabi = k2; folderi = null; skanimiShpejt = null }
        MainActivity.tabiKerkuar.value = null
    }

    BackHandler(enabled = skanimi == null && skanimiShpejt == null && (folderi != null || tabi != BALLINA)) {
        if (tabi == "malli" && folderi != null) folderi = null else tabi = BALLINA
    }

    Box(Modifier.fillMaxSize().background(n.bg)) {
        // Brenda një folderi shiriti me tabe fshihet (si te web-i: faqja e folderit zë të gjithë ekranin)
        val meTabe = !(tabi == "malli" && folderi != null)
        Column(Modifier.fillMaxSize()) {
            Box(Modifier.weight(1f).statusBarsPadding().then(if (meTabe) Modifier else Modifier.navigationBarsPadding())) {
                val skano: ((String) -> Unit) -> Unit = { cb -> numerimi = null; skanimi = cb }
                val skanoMeNumerim: ((String) -> Unit, (String) -> Boolean) -> Unit = { cb, nr -> numerimi = nr; skanimi = cb }
                // Kur ndërrohet dita, ekranet vizatohen nga e para (statuset e afateve varen nga data e sotme)
                androidx.compose.runtime.key(sot) {
                    when (tabi) {
                        BALLINA -> BallinaEkrani(skano, hapTabin = { t -> folderi = null; tabi = t }) { skanimiShpejt = it }
                        "malli" -> MalliEkrani(folderi, { folderi = it }, skanoMeNumerim) { skanimiShpejt = it }
                        "afatet" -> site.stoku.vendas.ui.MasatEAfateve { AfatetEkrani(skano) }
                        "grupi" -> GrupiEkrani()
                        else -> CilesimetEkrani(tema, ndryshoTemen)
                    }
                }
            }
            // Shiriti me tabe poshtë
            if (meTabe) Box(Modifier.fillMaxWidth().height(1.dp).background(n.line))
            if (meTabe) Box(Modifier.fillMaxWidth().background(n.surface).navigationBarsPadding().height(64.dp)) {
                val nAf = remember(g, aktiviM, lejet, merch, sot) { Afatet.numero(Merchandiseri.afatetEMarketit(g.afatet)) }
                val nGr = remember(njGr, ftGr, krGr, ngjGr, gjGr, vizitor) { if (vizitor && p == null) 0 else Grupi.numriNjoftimeve() + Grupi.numriKerkesave() } // si te web-i: zilja + ftesat/kërkesat (vizitori: asnjë)
                Row(Modifier.fillMaxSize()) {
                    // Web v354 (pronari: "Lej ku jan kur i kan tlejume krejta. E nese i ndaloj diqka veq qaj buton me i mungu"): 5 vendet
                    // mbeten gjithmonë; tabi që s'lejohet mungon, por vendi i tij mbetet bosh (të tjerët s'lëvizin, Ballina në mes)
                    TE_GJITHA_TABET.forEach { k0 ->
                        val x = tabet.firstOrNull { it.first == k0 }
                        if (x == null) { Box(Modifier.weight(1f).fillMaxSize()); return@forEach }
                        val (k, t, ik) = x
                        // Ballina: vetëm vendi bosh në mes; butoni i rrumbullakët vizatohet mbi shirit (BallinaButoni)
                        if (k == BALLINA) { Box(Modifier.weight(1f).fillMaxSize()); return@forEach }
                        val nr = when (k) { "afatet" -> nAf.skaduar + nAf.afer + nAf.paDate; "grupi" -> nGr; else -> 0 }
                        val pike = k == "cilesimet" && p != null && Emaili.paKonfirmuar(gjEm) // Hyrja 136
                        val shenja = nr.takeIf { it > 0 }?.let { if (it > 99) "99+" else it.toString() } ?: if (pike) "" else null
                        Tabi(t, ik, tabi == k, shenja, Modifier.weight(1f)) {
                            if (k == "malli" && tabi == "malli") folderi = null
                            tabi = k
                        }
                    }
                }
            }
        }
        // Ballina: rrethi me shtëpinë, pak mbi shiritin poshtë (në mes)
        if (meTabe) BallinaButoni(tabi == BALLINA, Modifier.align(Alignment.BottomCenter).navigationBarsPadding().padding(bottom = 64.dp - BALLINA_MADHESIA + BALLINA_MBI_SHIRIT)) { tabi = BALLINA }
        // Hyrja 32: brenda folderit toast-i del mbi butonin e skanimit (tash në mes si parazgjedhje), jo mbi të
        ToastPamja(Modifier.align(Alignment.BottomCenter).then(if (meTabe) Modifier else Modifier.navigationBarsPadding()), poshte = if (meTabe) 90.dp else 108.dp)
        DritaretEMarketeve(hapMarketet = { tabi = "cilesimet"; Merchandiseri.hapFaqen.value = true })
        site.stoku.vendas.ui.PyetjaENjoftimeve() // si dlgNjoftimet te web-i (Hyrja 80: pa "Çfarë ka të re")
        skanimi?.let { cb ->
            Skaneri(mbyll = { skanimi = null }, shtoNjeCope = numerimi) { b -> skanimi = null; cb(b) }
        }
        // v263: Skanimi i shpejtë i folderit (kamera lart, lista poshtë)
        skanimiShpejt?.let { f -> site.stoku.vendas.ui.SkanimiShpejt(f) { skanimiShpejt = null } }
    }
}

@Composable
private fun Tabi(t: String, ik: ImageVector, aktiv: Boolean, shenja: String?, modifier: Modifier, onClick: () -> Unit) {
    val n = N
    val ngjyra = if (aktiv) n.accentText else n.faint
    Column(modifier.fillMaxSize().clickable(interactionSource = remember { MutableInteractionSource() }, indication = null, onClick = onClick),
        horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = androidx.compose.foundation.layout.Arrangement.Center) {
        Box {
            Icon(ik, t, Modifier.size(26.dp), tint = ngjyra)
            if (shenja == "") site.stoku.vendas.ui.PikaEKuqe(Modifier.align(Alignment.TopEnd).offset(x = 5.dp, y = (-3).dp))
            else if (shenja != null) Shenja(shenja, Modifier.align(Alignment.TopEnd).offset(x = 12.dp, y = (-6).dp))
        }
        Text(t, style = tx(11, if (aktiv) 600 else 500, ngjyra), modifier = Modifier.padding(top = 4.dp))
    }
}

/** Herën e kaluar aplikacioni u mbyll nga një gabim. Hyrja 144 (pronari: "me u njoftu perdoruesi per problemin edhe me tregu qe u dergu edhe me
 *  thon qe kemi me rregullu se shpejti"): më parë kodi i gabimit që duhej fotografuar. */
@Composable
internal fun EkraniIRrezimit(vazhdo: () -> Unit) {
    val n = N
    val gj by Gabimet.gjendja.collectAsState()
    Box(Modifier.fillMaxSize().background(n.bg).statusBarsPadding().navigationBarsPadding(), contentAlignment = Alignment.Center) {
        Column(Modifier.padding(20.dp).widthIn(max = 420.dp).clip(androidx.compose.foundation.shape.RoundedCornerShape(24.dp)).background(n.surface).padding(24.dp),
            horizontalAlignment = Alignment.CenterHorizontally) {
            Box(Modifier.size(56.dp).clip(androidx.compose.foundation.shape.RoundedCornerShape(18.dp)).background(n.accentTint), contentAlignment = Alignment.Center) {
                Icon(Ik.Kujdes, null, Modifier.size(28.dp), tint = n.accentText)
            }
            Text("Aplikacioni u mbyll papritur", style = tx(20, 700, n.ink, -0.015), textAlign = androidx.compose.ui.text.style.TextAlign.Center, modifier = Modifier.padding(top = 16.dp))
            Text("Na vjen keq. Të dhënat e tua janë të ruajtura.", style = tx(15, 400, n.ink2), textAlign = androidx.compose.ui.text.style.TextAlign.Center, modifier = Modifier.padding(top = 8.dp))
            Text(when (gj) {
                "duke" -> "Po e dërgojmë raportin e problemit…"
                "pret" -> "S'ka internet tani. Raporti i problemit dërgohet vetë sapo të lidhesh. Do ta rregullojmë së shpejti."
                else -> "Raporti i problemit u dërgua te ne. Do ta rregullojmë së shpejti."
            }, style = tx(15, 400, n.ink2), textAlign = androidx.compose.ui.text.style.TextAlign.Center, modifier = Modifier.padding(top = 8.dp))
            site.stoku.vendas.ui.Buton("Vazhdo", vazhdo, Modifier.fillMaxWidth().padding(top = 20.dp))
        }
    }
}
