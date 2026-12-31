package site.stoku.ora

import android.app.RemoteInput
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.os.Parcelable
import android.os.SystemClock
import android.view.HapticFeedbackConstants
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.compose.setContent
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.wear.compose.foundation.lazy.ScalingLazyColumn
import androidx.wear.compose.foundation.lazy.ScalingLazyListState
import androidx.wear.compose.foundation.lazy.items
import androidx.wear.compose.foundation.lazy.rememberScalingLazyListState
import androidx.wear.compose.material.Chip
import androidx.wear.compose.material.ChipDefaults
import androidx.wear.compose.material.CircularProgressIndicator
import androidx.wear.compose.material.Colors
import androidx.wear.compose.material.Icon
import androidx.wear.compose.material.ListHeader
import androidx.wear.compose.material.MaterialTheme
import androidx.wear.compose.material.PositionIndicator
import androidx.wear.compose.material.Scaffold
import androidx.wear.compose.material.TimeText
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

// Ngjyra kryesore: ndiqet zgjedhja te Cilësimet → Pamja (e verdha e Stoku-t si parazgjedhje)
val Verdhe: Color get() = Tema.theks
val Kuqe = Color(0xFFFF5A4E)
val Gri = Color(0xFF9AA0A8)
val Kartela = Color(0xFF1D2026)
val Gjelber = Color(0xFF3DDC84)
// Ngjyra e afateve që skadojnë së shpejti (gjithmonë e verdhë, si te telefoni)
val AfatAfer = Color(0xFFF5B70A)

// Rifreskimi automatik: vetëm kur hyn në aplikacion (hapje ose rikthim); përndryshe me butonin poshtë
object Rikthimi {
    var n by mutableIntStateOf(0)
    // A është aplikacioni përpara (ekrani ndezur)? Kur ekrani fiket, ekrani i lidhjes s'pyet më serverin dhe shiriti "Zhbëj" mbyllet.
    var perpara by mutableStateOf(false)
    // Sa herë është fikur ekrani (ose ka kaluar prapa aplikacioni): shiriti "Zhbëj" vlen vetëm deri te fikja e parë (Shiriti.vlen)
    var pauzat by mutableIntStateOf(0)
    // Pllaka, komplikacioni ose ikona u prek ndërsa aplikacioni ishte i hapur: shko te lista kryesore
    var teLista by mutableIntStateOf(0)
}

// v252: tekstet kur heqja s'arrin te serveri (pa internet ose gabim i çastit i serverit): ruhet në orë dhe dërgohet vetë më vonë
// (Api.kt: radha)
const val PA_INTERNET_HEQJA = "Pa lidhje me serverin: heqja u ruajt në orë dhe dërgohet vetë më vonë."

class MainActivity : ComponentActivity() {
    // v252: kur kthehet interneti, heqjet e ruajtura në orë dërgohen menjëherë (rifreskimi i listës i dërgon së pari)
    private var rrjeti: android.net.ConnectivityManager.NetworkCallback? = null
    override fun onStart() {
        super.onStart()
        val cm = getSystemService(CONNECTIVITY_SERVICE) as android.net.ConnectivityManager
        val cb = object : android.net.ConnectivityManager.NetworkCallback() {
            override fun onAvailable(n: android.net.Network) {
                if (Api.neRadhe(this@MainActivity) > 0) runOnUiThread { Rikthimi.n++ }
            }
        }
        rrjeti = try { cm.registerDefaultNetworkCallback(cb); cb } catch (e: Exception) { null }
    }
    override fun onStop() {
        rrjeti?.let { cb -> try { (getSystemService(CONNECTIVITY_SERVICE) as android.net.ConnectivityManager).unregisterNetworkCallback(cb) } catch (e: Exception) { } }
        rrjeti = null
        super.onStop()
    }
    override fun onResume() { super.onResume(); KohaKosoves.vendos(); Rikthimi.perpara = true; Rikthimi.n++ }
    override fun onPause() { Rikthimi.perpara = false; Rikthimi.pauzat++; super.onPause() }
    // launchMode="singleTop": pllaka dhe komplikacioni e sjellin përpara të njëjtin ekran (më parë hapej një aplikacion i dytë mbi të parin,
    // dhe kur mbyllej dilte i pari, ku e kishe lënë)
    override fun onNewIntent(intent: Intent) { super.onNewIntent(intent); Rikthimi.teLista++ }
    override fun onCreate(savedInstanceState: Bundle?) {
        installSplashScreen() // para super.onCreate: hapja me ikonën, pastaj tema "Stoku" (Play WO-V15)
        super.onCreate(savedInstanceState)
        Tema.ngarko(this)
        setContent {
            MaterialTheme(colors = Colors(primary = Verdhe, onPrimary = Color.Black, surface = Kartela)) {
                Aplikacioni()
            }
        }
    }
}

@Composable
fun Aplikacioni() {
    val ctx = LocalContext.current
    var rrezimi by remember { mutableStateOf(Gabimet.uRrezua(ctx)) }
    LaunchedEffect(Unit) { if (Gabimet.neRadhe(ctx) > 0) try { Gabimet.dergo(ctx) } catch (e: CancellationException) { throw e } catch (e: Exception) { } }
    if (rrezimi) { PasRrezimit { Gabimet.uPa(ctx); rrezimi = false }; return }
    var lidhur by remember { mutableStateOf(Api.lidhur(ctx)) }
    if (!lidhur) Lidhja(kurLidhet = { lidhur = true })
    else ListaEkrani(
        // Cilësimet → Shkëput orën: menjëherë te ekrani i kodit (serveri njoftohet në sfond)
        kurShkeputet = { Api.shkeput(ctx); lidhur = false },
        // Serveri s'e njeh lidhjen (401): ekrani i kodit me të njëjtin sekret; kur lidhja ekziston ende (gabim i çastit), kthehet vetë
        kurHumbetLidhja = { if (lidhur) { Api.humbiLidhja(ctx); lidhur = false } },
    )
}

/** Web v386 (pronari): përdoruesi njoftohet që aplikacioni u mbyll papritur, që raporti u dërgua dhe që do të rregullohet */
@Composable
fun PasRrezimit(vazhdo: () -> Unit) {
    val gj by Gabimet.gjendja.collectAsState()
    EkraniNeQender(22.dp) {
        Text("Aplikacioni u mbyll papritur", fontSize = 15.sp, fontWeight = FontWeight.Bold, color = Color.White, textAlign = TextAlign.Center)
        Spacer(Modifier.height(6.dp))
        Text(when (gj) {
            "duke" -> "Po e dërgojmë raportin…"
            "pret" -> "Raporti dërgohet vetë kur të ketë internet. Do ta rregullojmë së shpejti."
            else -> "Raporti u dërgua. Do ta rregullojmë së shpejti."
        }, fontSize = 13.sp, color = Gri, textAlign = TextAlign.Center)
        Spacer(Modifier.height(10.dp))
        Chip(onClick = vazhdo, label = { Text("Vazhdo", fontSize = 14.sp, fontWeight = FontWeight.Bold) }, colors = ChipDefaults.primaryChipColors())
    }
}

// Ekrani i parë: kodi që shkruhet te telefoni. Kodi ndërrohet çdo 15 sekonda; lidhja kontrollohet çdo 3 sekonda.
const val KODI_SEKONDA = 15

@Composable
fun Lidhja(kurLidhet: () -> Unit) {
    val ctx = LocalContext.current
    var kodi by remember { mutableStateOf(Api.kodiIRi(ctx)) }
    var mbeten by remember { mutableIntStateOf(KODI_SEKONDA) }
    var gabim by remember { mutableStateOf(false) }
    val perpara = Rikthimi.perpara
    val kohaKodit = remember { longArrayOf(System.currentTimeMillis()) }
    LaunchedEffect(perpara) {
        // Ekrani i fikur / aplikacioni prapa: asnjë punë dhe asnjë kërkesë te serveri (bateria dhe kufiri ditor i shkrimeve; më parë
        // zgjohej çdo gjysmë sekonde). Kur kthehesh, del menjëherë kod i ri.
        if (!perpara) return@LaunchedEffect
        var kontrolli = 0L
        while (true) {
            val tani = System.currentTimeMillis()
            if (tani - kohaKodit[0] !in 0L until KODI_SEKONDA * 1000L) { // edhe kur ora e sistemit u kthye mbrapa
                kodi = Api.kodiIRi(ctx); kohaKodit[0] = tani; kontrolli = 0L
            }
            mbeten = (KODI_SEKONDA - ((tani - kohaKodit[0]) / 1000L).toInt()).coerceIn(1, KODI_SEKONDA)
            if (tani - kontrolli >= 3000L) {
                kontrolli = tani
                try {
                    if (Api.kontrolloLidhjen(ctx)) { kurLidhet(); break }
                    gabim = false
                } catch (e: CancellationException) { throw e } catch (e: Exception) { gabim = true }
                kodi = Api.kodi(ctx) // mund të ndryshojë kur kodi është i zënë
            }
            delay(250)
        }
    }
    // Play (15.12.2026, "Wear font size"): me shkronja të mëdha teksti s'pritet: ekrani rrëshqet (EkraniNeQender)
    EkraniNeQender(26.dp) {
        Logo()
        Spacer(Modifier.height(6.dp))
        Text("Lidhe me telefonin", fontSize = 15.sp, fontWeight = FontWeight.SemiBold, color = Color.White, textAlign = TextAlign.Center)
        Text(kodi.substring(0, 3) + " " + kodi.substring(3), fontSize = 30.sp, fontWeight = FontWeight.ExtraBold, color = Verdhe, letterSpacing = 2.sp, textAlign = TextAlign.Center)
        Text("Kod i ri pas $mbeten s", fontSize = 12.sp, color = Color.White)
        Text(
            if (gabim) "S'ka internet. Po provoj prapë…" else "Te telefoni: Cilësimet → Ora e dorës → Lidh orën",
            fontSize = 12.sp, color = Gri, textAlign = TextAlign.Center,
        )
    }
}

// v314: logoja me shkronja "stoku." (res/drawable/logo_stoku.xml nga teste/logot-gjenero.py)
@Composable
fun Logo() {
    Box(Modifier.fillMaxWidth(), contentAlignment = Alignment.Center) {
        androidx.compose.foundation.Image(androidx.compose.ui.res.painterResource(R.drawable.logo_stoku), "Stoku", Modifier.height(18.dp)) // web v324: në orë pa lëvizje (logo e vogël)
    }
}

// Ekranet brenda listës
sealed class Pamja {
    object Lista : Pamja()
    // nga (v238): ekrani nga erdhi ("Mbi 30 ditë", kërkimi); mbrapa kthehet aty
    data class Detaji(val a: Afat, val sot: Boolean, val skaduar: Boolean = false, val nga: Pamja? = null) : Pamja()
    data class HiqKrejt(val l: List<Afat>) : Pamja()
    object Cilesimet : Pamja()
    // nga: ekrani i produktit nga erdhi (mbrapa kthehet aty, me të njëjtën gjendje: "Skadon sot", "Skadoi më …")
    data class Kolegu(val a: Afat, val nga: Detaji? = null) : Pamja()
    // v238: "gjelber" = mbi 30 ditë ("muaj", 8 deri 30 ditë, u hoq: dalin lart te lista kryesore)
    data class Grupi(val lloji: String) : Pamja()
    object Kerko : Pamja()

    /** Ekrani ku kthehet "mbrapa" (null: lista kryesore, rrënja) */
    fun prindi(): Pamja? = when (this) {
        Lista -> null
        is Kolegu -> nga ?: Lista
        is Detaji -> nga ?: Lista
        else -> Lista
    }
}

@Composable
fun ListaEkrani(kurShkeputet: () -> Unit, kurHumbetLidhja: () -> Unit) {
    val ctx = LocalContext.current
    val view = LocalView.current
    val scope = rememberCoroutineScope()
    var lista by remember { mutableStateOf(Api.listaERuajtur(ctx)) }
    var duke by remember { mutableStateOf(true) }
    var gabim by remember { mutableStateOf<String?>(null) }
    var pamja by remember { mutableStateOf<Pamja>(Pamja.Lista) }
    var shiriti by remember { mutableStateOf<Shiriti?>(null) } // "Zhbëj", "U dërgua", gabimi: poshtë mbi listën (Shiriti.kt)
    // Vendi i listave mbahet kur hap një produkt dhe kthehesh (më parë lista nisej nga fillimi pas çdo produkti të hequr)
    val gjLista = rememberScalingLazyListState()
    var hapja by remember { mutableIntStateOf(0) } // hapje e re e "Mbi 30 ditë" ose e kërkimit: nga fillimi
    val gjGrupi = key("grupi", hapja) { rememberScalingLazyListState() }
    val gjKerko = key("kerko", hapja) { rememberScalingLazyListState() }

    suspend fun ngarko() {
        duke = true
        val fillimi = System.currentTimeMillis()
        try {
            lista = Api.merrListen(ctx); gabim = null
            Api.rifreskoTileDheKomplikacionin(ctx)
        } catch (e: PaLidhje) {
            kurHumbetLidhja(); return
        } catch (e: CancellationException) {
            throw e // një ngarkim më i ri e zëvendësoi: ky s'duhet të shkruajë gabim mbi rezultatin e tij
        } catch (e: Exception) {
            val nR = Api.neRadhe(ctx) // v252
            gabim = if (nR > 0) "Pa internet: $nR heqje janë ruajtur në orë dhe dërgohen vetë kur të ketë lidhje." else "S'ka lidhje me serverin. Lista mund të jetë e vjetër."
        }
        delay((700L - (System.currentTimeMillis() - fillimi)).coerceAtLeast(0L))
        duke = false
    }
    // v238: të gjitha produktet (8 deri 30 ditë, mbi 30 ditë, kërkimi); ngarkohen kur hapet njëri nga këto ekrane
    var krejt by remember { mutableStateOf(Api.krejtERuajtur(ctx)) }
    var dukeKrejt by remember { mutableStateOf(false) }
    var gabimKrejt by remember { mutableStateOf<String?>(null) }
    var kerkimi by remember { mutableStateOf("") }
    suspend fun ngarkoKrejt() {
        dukeKrejt = true
        try {
            krejt = Api.merrKrejt(ctx); gabimKrejt = null
        } catch (e: PaLidhje) {
            kurHumbetLidhja(); return
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            gabimKrejt = if (e.message == "serveri-404") "Serveri ka kodin e vjetër: përditësoje te Cloudflare." else "S'ka lidhje me serverin. Lista mund të jetë e vjetër."
        }
        dukeKrejt = false
    }
    // Lista kryesore: edhe produktet me 8 deri 30 ditë (pronari: "dalin lart te lista kryesore"; serveri i jep te /ora/krejt). Kur dora ngrihet
    // disa herë radhazi, krejt lista s'shkarkohet më shpesh se një herë në minutë (butoni i rifreskimit e merr gjithmonë).
    LaunchedEffect(Rikthimi.n) { ngarko(); if (krejt == null || Api.moshaEKrejt(ctx) !in 0L..60_000L) ngarkoKrejt() }
    // Pllaka ("Shiko listën") ose ikona ndërsa aplikacioni ishte i hapur në një ekran tjetër: lista kryesore
    LaunchedEffect(Rikthimi.teLista) { if (Rikthimi.teLista > 0) pamja = Pamja.Lista }

    // Prekja e dyfishtë: lista hapet menjëherë nën gisht, prandaj prekja e dytë s'duhet të hapë (dhe e treta të heqë) një produkt tjetër
    var prekja by remember { mutableLongStateOf(-1000L) }
    fun hap(p: Pamja) { if (SystemClock.uptimeMillis() - prekja > 450L) pamja = p }
    // "Mbi 30 ditë" dhe kërkimi: të gjitha produktet ngarkohen kur hapen nga lista kryesore (jo sa herë kthehesh nga një produkt)
    fun hapMeKrejt(p: Pamja) { hapja++; pamja = p; scope.launch { ngarkoKrejt() } }

    // Produktet kthehen te listat ("Zhbëj", ose heqja s'u ruajt), secili në vendin e vet
    fun ktheji(l: List<Afat>) {
        lista = lista?.me(l); lista?.let { Api.ruajListen(ctx, it) }
        krejt = krejt?.me(l)
    }
    // Dërgimi vazhdon edhe kur mbyllet aplikacioni (Api.dergo); këtu pritet vetëm rezultati për ekranin. null = lidhja u hoq.
    suspend fun derguar(): Api.Dergimi? = try { Api.dergo(ctx).await() } catch (e: PaLidhje) { kurHumbetLidhja(); null }
        catch (e: CancellationException) { throw e } catch (e: Exception) { Api.Dergimi(false, emptySet()) }

    fun zhbeji(l: List<Afat>) {
        Api.sheno(ctx, l.map { it.id }, zhbej = true)
        ktheji(l) // menjëherë; serveri e merr vesh në sfond
        scope.launch {
            val d = derguar() ?: return@launch
            if (l.any { it.id in d.refuzuar }) { ngarko(); gabim = "Zhbërja s'u ruajt. Provo prapë."; shiriti = Shiriti("Zhbërja s'u ruajt. Provo prapë.", l[0].emri, gabim = true) }
            else gabim = if (d.krejt) null else "Pa lidhje me serverin: zhbërja u ruajt në orë dhe dërgohet vetë më vonë."
            Api.rifreskoTileDheKomplikacionin(ctx)
        }
    }
    // Heqja nga rafti (një produkt ose të gjitha të skaduarat): shënohet në orë, lista hapet menjëherë me "Zhbëj" poshtë, serveri në sfond
    fun hiqi(l: List<Afat>, ku: Pamja) {
        if (l.isEmpty()) return
        val ids = l.map { it.id }.toSet()
        Api.sheno(ctx, l.map { it.id }, zhbej = false)
        lista = lista?.pa(ids); lista?.let { Api.ruajListen(ctx, it) }
        krejt = krejt?.pa(ids)
        pamja = ku; prekja = SystemClock.uptimeMillis()
        shiriti = Shiriti(if (l.size == 1) "U hoq" else "U hoqën", if (l.size == 1) l[0].emri else Gjuha.t("${l.size} produkte")) { zhbeji(l) }
        try { view.performHapticFeedback(HapticFeedbackConstants.CONFIRM) } catch (e: Exception) { }
        Api.rifreskoTileDheKomplikacionin(ctx)
        scope.launch {
            val d = derguar() ?: return@launch
            val s = l.filter { it.id in d.refuzuar }
            if (s.isNotEmpty()) {
                ktheji(s) // më parë mbetej i fshehur dhe s'kishte si të provohej prapë
                gabim = if (s.size == 1) "Heqja s'u ruajt. Provo prapë." else "${s.size} heqje s'u ruajtën. Provo prapë."
                shiriti = Shiriti(gabim!!, if (s.size == 1) s[0].emri else Gjuha.t("${s.size} produkte"), gabim = true)
                Api.rifreskoTileDheKomplikacionin(ctx)
            } else if (!d.krejt) gabim = PA_INTERNET_HEQJA
            else if (gabim == PA_INTERNET_HEQJA) gabim = null
        }
    }

    val mbrapa: () -> Unit = { pamja.prindi()?.let { pamja = it } }
    BackHandler(enabled = pamja !is Pamja.Lista) { mbrapa() }
    val shihet = shiriti?.takeIf { it.vlen() }
    ShiritiKoha(shihet, Rikthimi.perpara) { shiriti = null }

    val ekrani: @Composable (Pamja) -> Unit = { p ->
        when (p) {
            is Pamja.Detaji -> Detaji(
                a = p.a, sot = p.sot, skaduar = p.skaduar, ekipa = lista?.ekipa == true,
                kurHiqet = { if (pamja === p) hiqi(listOf(p.a), p.prindi() ?: Pamja.Lista) },
                kurKerkon = { hap(Pamja.Kolegu(p.a, p)) },
                mbrapa = mbrapa,
            )
            is Pamja.Grupi -> {
                val gjelber = p.lloji == "gjelber"
                val k = krejt
                ListaEGrupit(
                    titulli = if (gjelber) "MBI 30 DITË" else "8 DERI 30 DITË",
                    ngjyra = if (gjelber) Gjelber else AfatAfer,
                    lista = remember(k, gjelber) { k?.let { kk -> if (gjelber) kk.krejt.filter { it.data > kk.d30 } else kk.krejt.filter { it.data > kk.d7 && it.data <= kk.d30 } } },
                    duke = dukeKrejt, gabim = gabimKrejt, gjendja = gjGrupi,
                    kurPreket = { a -> hap(Pamja.Detaji(a, false, false, p)) },
                )
            }
            Pamja.Kerko -> KerkoEkrani(
                krejt = krejt, duke = dukeKrejt, gabim = gabimKrejt, gjendja = gjKerko,
                pyetja = kerkimi, kurNdryshon = { kerkimi = it },
                kurPreket = { a, sot, skaduar -> hap(Pamja.Detaji(a, sot, skaduar, Pamja.Kerko)) },
            )
            is Pamja.HiqKrejt -> HiqKrejt(n = p.l.size, kurPo = { if (pamja === p) hiqi(p.l, Pamja.Lista) }, mbrapa = mbrapa)
            Pamja.Cilesimet -> Cilesimet(emri = lista?.emri ?: "", kurShkeputet = kurShkeputet)
            is Pamja.Kolegu -> ZgjedhKolegun(
                a = p.a,
                kurDergohet = { tekst -> pamja = p.nga?.prindi() ?: Pamja.Lista; prekja = SystemClock.uptimeMillis(); shiriti = Shiriti("U dërgua", Gjuha.t(tekst)) },
                kurHumbetLidhja = kurHumbetLidhja,
                mbrapa = mbrapa,
            )
            Pamja.Lista -> {
                // 8 deri 30 ditë (pa ato që janë te "Këtë javë"): llogaritet vetëm kur ndryshojnë listat, jo në çdo vizatim
                val muaji830 = remember(lista, krejt) {
                    val l0 = lista; val k0 = krejt
                    if (l0 == null || k0 == null) 0 else { val teJaves = l0.java.map { it.id }.toSet(); k0.krejt.count { it.data > k0.d7 && it.data <= k0.d30 && it.id !in teJaves } }
                }
                ListaKryesore(
                    l = lista, muaji830 = muaji830, duke = duke, gabim = gabim, gjendja = gjLista, hap = { hap(it) },
                    hapMeKrejt = { hapMeKrejt(it) },
                    rifresko = { scope.launch { ngarko(); ngarkoKrejt() } },
                )
            }
        }
    }
    Box(Modifier.fillMaxSize().background(Color.Black)) {
        MeRreshqitje(pamja, pamja.prindi(), mbrapa, ekrani = ekrani)
        shihet?.let { s -> if (s.gabim || pamja is Pamja.Lista || pamja is Pamja.Grupi || pamja is Pamja.Kerko) ShiritiPoshte(s) { shiriti = null } }
    }
}

/** Lista kryesore: të skaduarat, sot, këtë javë, 8 deri 30 ditë, mbi 30 ditë; poshtë rifresko, kërko dhe Cilësimet */
@Composable
fun ListaKryesore(l: Lista?, muaji830: Int, duke: Boolean, gabim: String?, gjendja: ScalingLazyListState, hap: (Pamja) -> Unit, hapMeKrejt: (Pamja) -> Unit, rifresko: () -> Unit) {
    // v316 (pronari: "per tu hequr heke komplet ... nese nuk ka skadu kurgjo ose nuk ka me skadu kurgjo nqet jav met gjelbert
    // bone me shkru"): pa titullin "PËR T'U HEQUR"; kur s'ka asgjë të skaduar, sot as këtë javë: një rresht i gjelbër
    val bosh = l != null && l.skaduaraL.isEmpty() && l.skaduara == 0 && l.sot.isEmpty() && l.javaN == 0
    // Play (15.12.2026, pamja e Google-it): me shkronja të mëdha teksti lart pritej nga skaji: kur s'ka gjë, ai del në mes
    LaunchedEffect(bosh) { if (bosh) try { gjendja.scrollToItem(0) } catch (e: CancellationException) { throw e } catch (e: Exception) { } }
    Scaffold(timeText = { TimeText() }, positionIndicator = { PositionIndicator(scalingLazyListState = gjendja) }) {
        ScalingLazyColumn(state = gjendja, modifier = Modifier.fillMaxSize().background(Color.Black), autoCentering = androidx.wear.compose.foundation.lazy.AutoCenteringParams(itemIndex = 0)) {
            if (bosh) item {
                Text("✓ Asgjë për t'u hequr\nkëtë javë", textAlign = TextAlign.Center, color = Gjelber, fontWeight = FontWeight.Bold, fontSize = 15.sp,
                    modifier = Modifier.fillMaxWidth().padding(start = 20.dp, end = 20.dp, top = 18.dp, bottom = 10.dp))
            }
            if (l == null && duke) item { CircularProgressIndicator(indicatorColor = Verdhe) }
            // Të skaduarat të parat: duhen hequr nga rafti menjëherë
            if (l != null && l.skaduaraL.isNotEmpty()) {
                item { ListHeader { Text((if (l.skaduara == 1) "KA SKADUAR · " else "KANË SKADUAR · ") + l.skaduara /* pronari 04.12.2026: njëjës me 1 */, color = Kuqe, fontWeight = FontWeight.Bold) } }
                val ck = celesaUnike("k", l.skaduaraL)
                items(l.skaduaraL.size, key = { ck[it] }) { i ->
                    val a = l.skaduaraL[i]
                    RreshtiAfatit(a, poshte(a, "Skadoi "), Kuqe) { hap(Pamja.Detaji(a, false, true)) }
                }
                if (l.skaduaraL.size > 1) item {
                    Chip(
                        modifier = Modifier.fillMaxWidth(),
                        onClick = { hap(Pamja.HiqKrejt(l.skaduaraL)) },
                        label = { Text("Hiqi të gjitha nga rafti", fontWeight = FontWeight.Bold) },
                        secondaryLabel = { Text("${l.skaduaraL.size} të skaduara", color = Color.Black) },
                        colors = ChipDefaults.chipColors(backgroundColor = Kuqe, contentColor = Color.Black),
                    )
                }
            }
            if (!bosh) item { ListHeader { Text((if (l?.sot?.size == 1) "SKADON SOT · " else "SKADOJNË SOT · ") + (l?.sot?.size ?: 0), color = Verdhe, fontWeight = FontWeight.SemiBold) } }
            if (l != null && l.sot.isEmpty() && !bosh) item {
                Text("Asnjë produkt s'skadon sot ✓", textAlign = TextAlign.Center, color = Color.White, modifier = Modifier.fillMaxWidth().padding(horizontal = 18.dp, vertical = 8.dp))
            }
            if (l != null) {
                val cs = celesaUnike("s", l.sot)
                items(l.sot.size, key = { cs[it] }) { i ->
                    val a = l.sot[i]
                    RreshtiAfatit(a, pershkrimi(a), AfatAfer) { hap(Pamja.Detaji(a, true)) }
                }
            }
            if (l != null && l.java.isNotEmpty()) {
                item { ListHeader { Text("KËTË JAVË · ${l.javaN}", color = Gri, fontWeight = FontWeight.SemiBold) } }
                val cj = celesaUnike("j", l.java)
                items(l.java.size, key = { cj[it] }) { i ->
                    val a = l.java[i]
                    RreshtiAfatit(a, poshte(a), AfatAfer) { hap(Pamja.Detaji(a, false)) }
                }
            }
            // 8 deri 30 ditë: pas "Këtë javë" (pa ato që janë te "Këtë javë" dhe pa të hequrat në radhë)
            // v316 (pronari: "8 deri 30 dit bone te minimizume sikur ajo met gjelbert"): buton i mbyllur, lista hapet me prekje
            if (l != null && muaji830 > 0) {
                item { ChipGrupi("8 deri 30 ditë · $muaji830", "Prek për listën", AfatAfer) { hapMeKrejt(Pamja.Grupi("muaji")) } }
            }
            // v238: produktet me afat mbi 30 ditë (jo në faqen kryesore); kërkimi është butoni poshtë
            if (l != null) {
                item { ChipGrupi("Mbi 30 ditë", "Afat i gjatë", Gjelber) { hapMeKrejt(Pamja.Grupi("gjelber")) } }
            }
            gabim?.let { g -> item { Text(g, fontSize = 12.sp, color = Kuqe, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(horizontal = 18.dp, vertical = 6.dp)) } }
            // Poshtë: rifresko (majtas), kërko (mes) dhe Cilësimet (djathtas)
            item {
                Row(Modifier.fillMaxWidth().padding(top = 6.dp), horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically) {
                    ButoniRifresko(duke = duke, onClick = rifresko)
                    Spacer(Modifier.size(6.dp))
                    ButoniKerko { hapMeKrejt(Pamja.Kerko) }
                    Spacer(Modifier.size(6.dp))
                    ButoniCilesimet { hap(Pamja.Cilesimet) }
                }
            }
        }
    }
}

// Kartela e produktit si te telefoni: e kuqe kur ka skaduar, e verdhë kur skadon së shpejti (ngjyrat s'varen nga Pamja).
// Emri, furnizuesi dhe marketi shkruhen siç janë (perkthe = false): në anglisht "Mars 51g" dilte "March 51g".
@Composable
fun RreshtiAfatit(a: Afat, poshte: String, ngjyra: Color, kurPreket: () -> Unit) {
    val kuq = ngjyra == Kuqe
    val gjelber = ngjyra == Gjelber // v238: produktet me afat mbi 30 ditë
    val dyte = if (kuq) Color(0xFFFFA39B) else if (gjelber) Color(0xFF9BE7B9) else Color(0xFFFFD36B)
    Chip(
        modifier = Modifier.fillMaxWidth(),
        onClick = kurPreket,
        label = { Text(a.emri, maxLines = 2, overflow = TextOverflow.Ellipsis, fontWeight = FontWeight.Bold, color = Color.White, perkthe = false) },
        secondaryLabel = { Text(poshte, maxLines = 2, overflow = TextOverflow.Ellipsis, color = dyte, perkthe = false) },
        icon = { Box(Modifier.size(10.dp).background(ngjyra, CircleShape)) },
        colors = ChipDefaults.chipColors(
            backgroundColor = if (kuq) Color(0xFF3A1513) else if (gjelber) Color(0xFF0E2A1A) else Color(0xFF33280A),
            contentColor = Color.White,
            secondaryContentColor = dyte,
            iconColor = ngjyra,
        ),
        border = ChipDefaults.chipBorder(borderStroke = BorderStroke(1.dp, ngjyra.copy(alpha = 0.45f))),
    )
}

// v238: butoni në fund të listës kryesore (8 deri 30 ditë, mbi 30 ditë, kërkimi)
@Composable
fun ChipGrupi(titulli: String, nen: String, ngjyra: Color, kurPreket: () -> Unit) {
    Chip(
        modifier = Modifier.fillMaxWidth(),
        onClick = kurPreket,
        label = { Text(titulli, fontWeight = FontWeight.Bold, color = Color.White) },
        secondaryLabel = { Text(nen, maxLines = 2, overflow = TextOverflow.Ellipsis, color = Gri) },
        icon = { Box(Modifier.size(10.dp).background(ngjyra, CircleShape)) },
        colors = ChipDefaults.chipColors(backgroundColor = Kartela, contentColor = Color.White, secondaryContentColor = Gri, iconColor = ngjyra),
        border = ChipDefaults.chipBorder(borderStroke = BorderStroke(1.dp, ngjyra.copy(alpha = 0.45f))),
    )
}

/** Data dhe sasia nën emrin e produktit ("Skadoi 22.12 · 3 copë"), në gjuhën e zgjedhur */
fun poshte(a: Afat, para: String = ""): String = Gjuha.t(para + dataShkurt(a.data) + (a.sasia?.let { " · $it copë" } ?: ""))

// v241: emri i marketit para datës (merchandiserët: në cilin market është produkti); marketi dhe furnizuesi siç janë shkruar
fun poshteMeFurnizues(a: Afat, para: String = ""): String =
    (if (a.marketi.isNotBlank()) a.marketi + " · " else "") + poshte(a, para) + (if (a.furnizuesi.isNotBlank()) " · " + a.furnizuesi else "")

// Kërkimi pa dallim shkronjash dhe pa shenja (ë = e, ç = c)
private val SHENJAT_E_SHKRONJAVE = Regex("\\p{Mn}+") // një herë (më parë krijohej për çdo produkt, tri herë, në çdo vizatim)
fun normalizo(s: String): String =
    java.text.Normalizer.normalize(s.lowercase(), java.text.Normalizer.Form.NFD).replace(SHENJAT_E_SHKRONJAVE, "").trim()

// v238: lista e një grupi (8 deri 30 ditë ose mbi 30 ditë)
@Composable
fun ListaEGrupit(titulli: String, ngjyra: Color, lista: List<Afat>?, duke: Boolean, gabim: String?, gjendja: ScalingLazyListState = rememberScalingLazyListState(), kurPreket: (Afat) -> Unit) {
    Scaffold(timeText = { TimeText() }, positionIndicator = { PositionIndicator(scalingLazyListState = gjendja) }) {
        ScalingLazyColumn(state = gjendja, modifier = Modifier.fillMaxSize().background(Color.Black), autoCentering = androidx.wear.compose.foundation.lazy.AutoCenteringParams(itemIndex = 0)) {
            item { ListHeader { Text(titulli + (lista?.let { " · ${it.size}" } ?: ""), color = ngjyra, fontWeight = FontWeight.Bold) } }
            if (lista == null && duke) item { CircularProgressIndicator(indicatorColor = ngjyra) }
            if (lista != null && lista.isEmpty()) item {
                Text("Asnjë produkt këtu.", textAlign = TextAlign.Center, color = Color.White, modifier = Modifier.fillMaxWidth().padding(horizontal = 18.dp, vertical = 8.dp))
            }
            if (lista != null) {
                val ck = celesaUnike("g", lista)
                items(lista.size, key = { ck[it] }) { i ->
                    val a = lista[i]
                    RreshtiAfatit(a, poshteMeFurnizues(a), ngjyra) { kurPreket(a) }
                }
            }
            gabim?.let { g -> item { Text(g, fontSize = 12.sp, color = Kuqe, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(horizontal = 18.dp, vertical = 6.dp)) } }
        }
    }
}

// v238: kërkimi sipas emrit të produktit, furnizuesit ose barkodit (në të gjitha produktet). Teksti shkruhet me hyrjen e orës
// (tastiera ose zëri, si te mesazhet): rezultatet dalin vetëm pasi konfirmohet ("Kërko"/✓). Fusha e tekstit brenda aplikacionit
// s'punonte mirë në orë: tastiera në ekran të plotë s'ia kalonte fshirjet dhe rezultatet dilnin gjatë shkrimit.
const val CELESI_KERKIMIT = "kerko"

@Composable
fun KerkoEkrani(krejt: Krejt?, duke: Boolean, gabim: String?, pyetja: String, kurNdryshon: (String) -> Unit, gjendja: ScalingLazyListState = rememberScalingLazyListState(), kurPreket: (Afat, Boolean, Boolean) -> Unit) {
    var paHyrje by remember { mutableStateOf(false) }
    val hyrja = rememberLauncherForActivityResult(ActivityResultContracts.StartActivityForResult()) { r ->
        val t = r.data?.let { RemoteInput.getResultsFromIntent(it)?.getCharSequence(CELESI_KERKIMIT) }?.toString()
        if (t != null) kurNdryshon(t.trim())
    }
    fun hapHyrjen() {
        val ri = RemoteInput.Builder(CELESI_KERKIMIT).setLabel(Gjuha.t("Produkti, furnizuesi ose barkodi")).build()
        val i = Intent("android.support.wearable.input.action.REMOTE_INPUT")
            .putExtra("android.support.wearable.input.extra.REMOTE_INPUTS", arrayOf<Parcelable>(ri))
            .putExtra("android.support.wearable.input.extra.TITLE", Gjuha.t("Kërko"))
        try { hyrja.launch(i); paHyrje = false } catch (e: Exception) { paHyrje = true }
    }
    // Hapja e parë (pa kërkim): hyrja e tekstit hapet vetë
    LaunchedEffect(Unit) { if (pyetja.isEmpty()) hapHyrjen() }
    val q = normalizo(pyetja)
    val pa = pyetja.trim()
    // remember: kërkimi në të gjitha produktet bëhet vetëm kur ndryshon pyetja ose lista (jo në çdo vizatim / lëvizje të listës)
    val rezultatet = remember(krejt, pyetja) { if (krejt == null || q.isEmpty()) emptyList()
        else krejt.krejt.filter { a -> normalizo(a.emri).contains(q) || normalizo(a.furnizuesi).contains(q) || normalizo(a.marketi).contains(q) || (pa.isNotEmpty() && a.barkodi.contains(pa)) } }
    Scaffold(timeText = { TimeText() }, positionIndicator = { PositionIndicator(scalingLazyListState = gjendja) }) {
        ScalingLazyColumn(state = gjendja, modifier = Modifier.fillMaxSize().background(Color.Black), autoCentering = androidx.wear.compose.foundation.lazy.AutoCenteringParams(itemIndex = 0)) {
            item { ListHeader { Text("KËRKO", color = Gri, fontWeight = FontWeight.SemiBold) } }
            item {
                Chip(
                    modifier = Modifier.fillMaxWidth(),
                    onClick = { hapHyrjen() },
                    label = { Text(if (pyetja.isEmpty()) "Prek për të kërkuar" else pyetja, fontWeight = FontWeight.Bold, color = Color.White, maxLines = 2, overflow = TextOverflow.Ellipsis, perkthe = pyetja.isEmpty()) },
                    secondaryLabel = { Text(if (pyetja.isEmpty()) "Produkti, furnizuesi ose barkodi" else "Prek për kërkim tjetër", color = Gri, maxLines = 2, overflow = TextOverflow.Ellipsis) },
                    icon = { Icon(imageVector = IkonaKerko, contentDescription = null, modifier = Modifier.size(20.dp)) },
                    colors = ChipDefaults.chipColors(backgroundColor = Kartela, contentColor = Color.White, secondaryContentColor = Gri, iconColor = Color.White),
                )
            }
            if (pyetja.isNotEmpty()) item {
                Chip(onClick = { kurNdryshon("") }, label = { Text("✕ Pastro") }, colors = ChipDefaults.childChipColors())
            }
            if (paHyrje) item {
                Text("Kjo orë s'e hap dot hyrjen e tekstit.", fontSize = 12.sp, color = Kuqe, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(horizontal = 18.dp, vertical = 6.dp))
            }
            if (krejt == null && duke) item { CircularProgressIndicator(indicatorColor = Verdhe) }
            if (q.isNotEmpty() && krejt != null) item {
                Text(if (rezultatet.isEmpty()) "Asnjë produkt me këtë kërkim." else if (rezultatet.size == 1) "1 produkt" else "${rezultatet.size} produkte",
                    fontSize = 12.sp, color = Gri, textAlign = TextAlign.Center, modifier = Modifier.padding(4.dp))
            }
            val l = rezultatet.take(80)
            val ck = celesaUnike("r", l)
            items(l.size, key = { ck[it] }) { i ->
                val a = l[i]
                val skaduar = krejt != null && a.data < krejt.dita
                val sot = krejt != null && a.data == krejt.dita
                val ngjyra = if (skaduar) Kuqe else if (krejt != null && a.data > krejt.d30) Gjelber else AfatAfer
                RreshtiAfatit(a, poshteMeFurnizues(a, if (skaduar) "Skadoi " else ""), ngjyra) { kurPreket(a, sot, skaduar) }
            }
            gabim?.let { g -> item { Text(g, fontSize = 12.sp, color = Kuqe, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(horizontal = 18.dp, vertical = 6.dp)) } }
        }
    }
}

// Produkti i zgjedhur: "U hoq nga rafti" ose "Kërko heqje nga grupi"
@Composable
fun Detaji(a: Afat, sot: Boolean, skaduar: Boolean = false, ekipa: Boolean, kurHiqet: () -> Unit, kurKerkon: () -> Unit, mbrapa: () -> Unit) {
    val gjendja = rememberScalingLazyListState()
    Scaffold(positionIndicator = { PositionIndicator(scalingLazyListState = gjendja) }) {
        ScalingLazyColumn(state = gjendja, modifier = Modifier.fillMaxSize().background(Color.Black), autoCentering = androidx.wear.compose.foundation.lazy.AutoCenteringParams(itemIndex = 0)) {
            item { Text(a.emri, fontSize = 17.sp, fontWeight = FontWeight.ExtraBold, textAlign = TextAlign.Center, maxLines = 3, overflow = TextOverflow.Ellipsis,
                modifier = Modifier.fillMaxWidth().padding(horizontal = 18.dp), perkthe = false) }
            item {
                Text((if (sot) "Skadon sot" else if (skaduar) "Skadoi më " + dataShkurt(a.data) else "Afati " + dataShkurt(a.data)) + (a.sasia?.let { " · $it copë" } ?: "") + (if (a.barkodi.isNotBlank()) " · " + a.barkodi else ""),
                    fontSize = 12.sp, color = if (skaduar) Kuqe else Gri, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(horizontal = 22.dp))
            }
            item {
                Chip(
                    modifier = Modifier.fillMaxWidth(),
                    onClick = kurHiqet,
                    label = { Text("✓ E hoqa nga rafti", fontWeight = FontWeight.Bold) },
                    colors = ChipDefaults.primaryChipColors(),
                )
            }
            item {
                Chip(
                    modifier = Modifier.fillMaxWidth(),
                    onClick = kurKerkon,
                    enabled = ekipa,
                    label = { Text("Kërko heqje nga grupi", fontWeight = FontWeight.Bold) },
                    secondaryLabel = { Text(if (ekipa) "Dërgoja një kolegu" else "Lidhe sërish orën nga telefoni", maxLines = 2, color = Gri) },
                    colors = ChipDefaults.secondaryChipColors(),
                )
            }
            item { Chip(onClick = mbrapa, label = { Text("Mbrapa") }, colors = ChipDefaults.childChipColors()) }
        }
    }
}

// Kujt t'i dërgohet kërkesa: e gjithë ekipa ose një koleg
@Composable
fun ZgjedhKolegun(a: Afat, kurDergohet: (String) -> Unit, kurHumbetLidhja: () -> Unit, mbrapa: () -> Unit) {
    val ctx = LocalContext.current
    val scope = rememberCoroutineScope()
    var koleget by remember { mutableStateOf<List<Koleg>?>(null) }
    var gabim by remember { mutableStateOf<String?>(null) }
    var duke by remember { mutableStateOf(false) }
    LaunchedEffect(Unit) {
        try { koleget = Api.koleget(ctx) }
        catch (e: PaLidhje) { kurHumbetLidhja() }
        catch (e: DuhetRilidhur) { gabim = "Lidhe sërish orën nga telefoni (Cilësimet → Ora e dorës)." }
        catch (e: Exception) { gabim = "S'ka lidhje me serverin." }
    }
    fun dergo(k: Koleg?) {
        if (duke) return
        duke = true; gabim = null
        scope.launch {
            try {
                val n = Api.kerkoHeqjen(ctx, a, k)
                kurDergohet(if (k != null) "Kërkesa iu dërgua: ${k.emri}" else "Kërkesa iu dërgua grupit ($n)")
            } catch (e: PaLidhje) { kurHumbetLidhja() }
            catch (e: DuhetRilidhur) { gabim = "Lidhe sërish orën nga telefoni." }
            catch (e: Exception) { gabim = "S'u dërgua. Provo prapë." }
            duke = false
        }
    }
    val gjendja = rememberScalingLazyListState()
    Scaffold(positionIndicator = { PositionIndicator(scalingLazyListState = gjendja) }) {
        ScalingLazyColumn(state = gjendja, modifier = Modifier.fillMaxSize().background(Color.Black), autoCentering = androidx.wear.compose.foundation.lazy.AutoCenteringParams(itemIndex = 0)) {
            item { ListHeader { Text("KUJT T'IA KËRKOSH?", color = Gri, fontWeight = FontWeight.SemiBold) } }
            item { Text(a.emri, fontSize = 13.sp, color = Color.White, maxLines = 2, overflow = TextOverflow.Ellipsis, textAlign = TextAlign.Center, perkthe = false) }
            val l = koleget
            if (l == null && gabim == null) item { CircularProgressIndicator(indicatorColor = Verdhe) }
            if (l != null) {
                if (l.isEmpty()) item { Text("S'ka kolegë në grup.", color = Gri, textAlign = TextAlign.Center) }
                else item {
                    Chip(
                        modifier = Modifier.fillMaxWidth(),
                        onClick = { dergo(null) },
                        label = { Text("I gjithë grupi", fontWeight = FontWeight.Bold) },
                        secondaryLabel = { Text(if (l.size == 1) "1 koleg" else "${l.size} kolegë", color = Gri) },
                        colors = ChipDefaults.primaryChipColors(),
                    )
                }
                items(l, key = { it.uid }) { k ->
                    Chip(
                        modifier = Modifier.fillMaxWidth(),
                        onClick = { dergo(k) },
                        label = { Text(k.emri, maxLines = 2, overflow = TextOverflow.Ellipsis, perkthe = false) },
                        icon = {
                            Box(Modifier.defaultMinSize(24.dp, 24.dp).background(Kartela, CircleShape).padding(2.dp), contentAlignment = Alignment.Center) {
                                Text(k.emri.take(1).uppercase(), fontSize = 12.sp, fontWeight = FontWeight.Bold, color = Verdhe)
                            }
                        },
                        colors = ChipDefaults.secondaryChipColors(),
                    )
                }
            }
            if (duke) item { CircularProgressIndicator(indicatorColor = Verdhe) }
            gabim?.let { g -> item { Text(g, fontSize = 12.sp, color = Kuqe, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(horizontal = 18.dp, vertical = 6.dp)) } }
            item { Chip(onClick = mbrapa, label = { Text("Mbrapa") }, colors = ChipDefaults.childChipColors()) }
        }
    }
}

// Çelësat e rreshtave duhet të jenë unikë (përndryshe lista rrëzohet): dy afate pa id, ose një id i përsëritur,
// marrin "#1", "#2"…
fun celesaUnike(prefiks: String, l: List<Afat>): List<String> {
    val pare = HashMap<String, Int>()
    return l.map { a ->
        val baza = prefiks + a.id + "|" + a.data
        val n = pare[baza] ?: 0
        pare[baza] = n + 1
        if (n == 0) baza else "$baza#$n"
    }
}

fun pershkrimi(a: Afat): String {
    val p = mutableListOf<String>()
    a.sasia?.let { p.add("$it copë") }
    if (a.barkodi.isNotBlank()) p.add(a.barkodi)
    return Gjuha.t(if (p.isEmpty()) "Skadon sot" else p.joinToString(" · "))
}

fun dataShkurt(iso: String): String {
    val x = iso.split("-")
    return if (x.size == 3) x[2] + "." + x[1] else iso
}

// Konfirmimi: krejt të skaduarat u hoqën nga rafti
@Composable
fun HiqKrejt(n: Int, kurPo: () -> Unit, mbrapa: () -> Unit) {
    val gjendja = rememberScalingLazyListState()
    Scaffold(positionIndicator = { PositionIndicator(scalingLazyListState = gjendja) }) {
        ScalingLazyColumn(state = gjendja, modifier = Modifier.fillMaxSize().background(Color.Black), autoCentering = androidx.wear.compose.foundation.lazy.AutoCenteringParams(itemIndex = 0)) {
            item { Text("Hiqi të gjitha?", fontSize = 17.sp, fontWeight = FontWeight.ExtraBold, textAlign = TextAlign.Center) }
            item { Text(if (n == 1) "1 produkt që ka skaduar shënohet \"hequr nga rafti\"." else "$n produkte që kanë skaduar shënohen \"hequr nga rafti\".", fontSize = 12.sp, color = Gri, textAlign = TextAlign.Center) }
            item {
                Chip(
                    modifier = Modifier.fillMaxWidth(),
                    onClick = kurPo,
                    label = { Text("✓ Po, i hoqa të gjitha", fontWeight = FontWeight.Bold) },
                    colors = ChipDefaults.chipColors(backgroundColor = Kuqe, contentColor = Color.Black),
                )
            }
            item { Chip(onClick = mbrapa, label = { Text("Mbrapa") }, colors = ChipDefaults.childChipColors()) }
        }
    }
}

// Cilësimet e orës: përditësimet (Google Play), llogaria e lidhur, shkëputja, gjuha, versioni
@Composable
fun Cilesimet(emri: String, kurShkeputet: () -> Unit) {
    val ctx = LocalContext.current
    val versioni = remember { Api.emriVersionit(ctx) } // si te Google Play (1.0.15)
    var pyetShkeputje by remember { mutableStateOf(false) }
    val gjendja = rememberScalingLazyListState()
    Scaffold(positionIndicator = { PositionIndicator(scalingLazyListState = gjendja) }) {
        ScalingLazyColumn(state = gjendja, modifier = Modifier.fillMaxSize().background(Color.Black), autoCentering = androidx.wear.compose.foundation.lazy.AutoCenteringParams(itemIndex = 0)) {
            item { Koka("Cilësimet") }
            item {
                Chip(
                    modifier = Modifier.fillMaxWidth(),
                    onClick = { hapGooglePlay(ctx) },
                    label = { Text("Përditësimet", fontWeight = FontWeight.Bold) },
                    secondaryLabel = { Text("Hap Google Play", color = Gri, maxLines = 2, overflow = TextOverflow.Ellipsis) },
                    colors = ChipDefaults.secondaryChipColors(),
                )
            }
            item {
                Chip(
                    modifier = Modifier.fillMaxWidth(),
                    onClick = { if (pyetShkeputje) kurShkeputet() else pyetShkeputje = true },
                    label = { Text(if (pyetShkeputje) "Prek sërish për ta shkëputur" else "Shkëput orën", fontSize = 13.sp) },
                    secondaryLabel = { Text("Ora s'e sheh më llogarinë", color = Gri, maxLines = 2, overflow = TextOverflow.Ellipsis) },
                    colors = if (pyetShkeputje) ChipDefaults.chipColors(backgroundColor = Kuqe, contentColor = Color.Black) else ChipDefaults.secondaryChipColors(),
                )
            }
            // Gjuha (27.11.2026): shqip / anglisht, si te telefoni (Cilësimet → Gjuha)
            item {
                Chip(
                    modifier = Modifier.fillMaxWidth(),
                    onClick = { (ctx as? android.app.Activity)?.let { Gjuha.nderro(it) } },
                    label = { Text("Gjuha", fontSize = 13.sp) },
                    secondaryLabel = { Text(if (Gjuha.en) "English" else "Shqip", color = Gri, maxLines = 2, overflow = TextOverflow.Ellipsis) },
                    colors = ChipDefaults.secondaryChipColors(),
                )
            }
            // Në fund: llogaria dhe versioni (si "Stoku 1.x" te telefoni)
            if (emri.isNotBlank()) item { Text(Gjuha.t("Llogaria") + ": " + emri, fontSize = 12.sp, color = Gri, textAlign = TextAlign.Center, modifier = Modifier.padding(top = 8.dp), perkthe = false) }
            item { Text("Stoku për orë · $versioni", fontSize = 12.sp, color = Gri, textAlign = TextAlign.Center) }
        }
    }
}

/** Përditësimet i bën vetë Google Play: butoni hap faqen e Stoku-t te Play Store i orës */
fun hapGooglePlay(ctx: Context) {
    try { ctx.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=" + ctx.packageName)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } catch (e: Exception) { }
}

// Koka e ekraneve të Cilësimeve: vetëm titulli (mbrapa me butonin e orës ose me rrëshqitje djathtas)
@Composable
fun Koka(titulli: String) {
    Text(titulli, fontSize = 16.sp, fontWeight = FontWeight.ExtraBold, color = Color.White, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(bottom = 4.dp))
}

/**
 * Play (15.12.2026, "Wear App Quality Guidelines: Wear font size"): ekrani me përmbajtje në mes që RRËSHQET kur s'nxë (shkronjat e
 * mëdha të sistemit), me hapësirë lart e poshtë për ekranin e rrumbullakët, që asnjë tekst të mos pritet.
 */
@Composable
fun EkraniNeQender(anash: androidx.compose.ui.unit.Dp, content: @Composable androidx.compose.foundation.layout.ColumnScope.() -> Unit) {
    androidx.compose.foundation.layout.BoxWithConstraints(Modifier.fillMaxSize().background(Color.Black)) {
        val lart = maxHeight
        Column(
            modifier = Modifier.fillMaxWidth().verticalScroll(androidx.compose.foundation.rememberScrollState())
                .heightIn(min = lart).padding(horizontal = anash, vertical = 22.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center,
            content = content
        )
    }
}
