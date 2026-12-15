package site.stoku.ora

import android.app.RemoteInput
import android.content.Intent
import android.os.Bundle
import android.os.Parcelable
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.compose.setContent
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
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.wear.compose.foundation.lazy.ScalingLazyColumn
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
import kotlinx.coroutines.Job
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
    var n by mutableStateOf(0)
    // A është aplikacioni përpara (ekrani ndezur)? Kur ekrani fiket, ekrani i lidhjes s'pyet më serverin.
    @Volatile var perpara = false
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
    override fun onPause() { Rikthimi.perpara = false; super.onPause() }
    override fun onCreate(savedInstanceState: Bundle?) {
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
    var lidhur by remember { mutableStateOf(Api.lidhur(ctx)) }
    if (!lidhur) Lidhja(kurLidhet = { lidhur = true })
    else ListaEkrani(
        // Cilësimet → Shkëput orën: menjëherë te ekrani i kodit (serveri njoftohet në sfond)
        kurShkeputet = { Api.shkeput(ctx); lidhur = false },
        // Serveri s'e njeh lidhjen (401): ekrani i kodit me të njëjtin sekret; kur lidhja ekziston ende (gabim i çastit), kthehet vetë
        kurHumbetLidhja = { if (lidhur) { Api.humbiLidhja(ctx); lidhur = false } },
    )
}

// Ekrani i parë: kodi që shkruhet te telefoni. Kodi ndërrohet çdo 15 sekonda; lidhja kontrollohet çdo 3 sekonda.
const val KODI_SEKONDA = 15

@Composable
fun Lidhja(kurLidhet: () -> Unit) {
    val ctx = LocalContext.current
    var kodi by remember { mutableStateOf(Api.kodiIRi(ctx)) }
    var mbeten by remember { mutableStateOf(KODI_SEKONDA) }
    var gabim by remember { mutableStateOf(false) }
    LaunchedEffect(Unit) {
        var kohaKodit = System.currentTimeMillis()
        var kontrolli = 0L
        while (true) {
            // Ekrani i fikur / aplikacioni prapa: pa kërkesa te serveri (bateria dhe kufiri ditor i shkrimeve).
            // Kur kthehesh, del menjëherë kod i ri.
            if (!Rikthimi.perpara) { delay(500); continue }
            val tani = System.currentTimeMillis()
            if (tani - kohaKodit >= KODI_SEKONDA * 1000L) {
                kodi = Api.kodiIRi(ctx); kohaKodit = tani; kontrolli = 0L
            }
            mbeten = (KODI_SEKONDA - ((tani - kohaKodit) / 1000L).toInt()).coerceIn(1, KODI_SEKONDA)
            if (tani - kontrolli >= 3000L) {
                kontrolli = tani
                try {
                    if (Api.kontrolloLidhjen(ctx)) { kurLidhet(); break }
                    gabim = false
                } catch (e: Exception) { gabim = true }
                kodi = Api.kodi(ctx) // mund të ndryshojë kur kodi është i zënë
            }
            delay(250)
        }
    }
    // Play (15.12.2026, "Wear font size"): me shkronja të mëdha teksti s'pritet: ekrani rrëshqet (EkraniNeQender)
    EkraniNeQender(26.dp) {
        Logo()
        Spacer(Modifier.height(6.dp))
        Text("Lidhe me telefonin", fontSize = 15.sp, fontWeight = FontWeight.SemiBold, color = Color.White)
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
    // nga: ekrani ku kthehet pas konfirmimit ("Mbi 30 ditë", kërkimi; përndryshe lista kryesore)
    data class Hequr(val a: Afat, val nga: Pamja? = null) : Pamja()
    data class Derguar(val tekst: String) : Pamja()
    // v238: "gjelber" = mbi 30 ditë ("muaj", 8 deri 30 ditë, u hoq: dalin lart te lista kryesore)
    data class Grupi(val lloji: String) : Pamja()
    object Kerko : Pamja()
}

@Composable
fun ListaEkrani(kurShkeputet: () -> Unit, kurHumbetLidhja: () -> Unit) {
    val ctx = LocalContext.current
    val scope = rememberCoroutineScope()
    var lista by remember { mutableStateOf(Api.listaERuajtur(ctx)) }
    var duke by remember { mutableStateOf(true) }
    var gabim by remember { mutableStateOf<String?>(null) }
    var pamja by remember { mutableStateOf<Pamja>(Pamja.Lista) }
    // v252: lista para heqjes së fundit: "Zhbëj" pa internet e rikthen produktin menjëherë
    var listaParaHeqjes by remember { mutableStateOf<Lista?>(null) }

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
    var iRi by remember { mutableStateOf<Pair<Int, String>?>(null) }
    var dukePerditesuar by remember { mutableStateOf(false) }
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
    // Produkti kthehet te "Mbi 30 ditë" dhe kërkimi (heqja u zhbë ose s'u ruajt)
    fun riktheTeKrejt(a: Afat) {
        krejt = krejt?.let { k -> if (k.krejt.any { it.id == a.id }) k else k.copy(krejt = (k.krejt + a).sortedWith(compareBy({ it.data }, { it.emri }))) }
    }
    // "Mbi 30 ditë" dhe kërkimi: të gjitha produktet ngarkohen kur hapen nga lista kryesore (jo sa herë kthehesh nga një produkt: atëherë
    // serveri mund ta kthente sërish produktin e sapohequr, sepse heqja ishte ende në rrugë)
    fun hapMeKrejt(p: Pamja) { pamja = p; scope.launch { ngarkoKrejt() } }
    // Lista kryesore: edhe produktet me 8 deri 30 ditë (pronari: "dalin lart te lista kryesore"; serveri i jep te /ora/krejt)
    LaunchedEffect(Rikthimi.n) { ngarko(); ngarkoKrejt() }
    LaunchedEffect(Unit) { iRi = Perditesimi.kontrollo(ctx) }
    // Heqjet në rrugë (sipas id-së): "Zhbëj" pret që heqja të mbarojë, që të dy kërkesat të mos garojnë te serveri
    val heqjet = remember { mutableMapOf<String, Job>() }
    BackHandler(enabled = pamja !is Pamja.Lista) {
        val p0 = pamja
        pamja = when (p0) {
            is Pamja.Kolegu -> p0.nga ?: Pamja.Lista
            is Pamja.Detaji -> p0.nga ?: Pamja.Lista
            is Pamja.Hequr -> p0.nga ?: Pamja.Lista
            else -> Pamja.Lista
        }
    }

    when (val p = pamja) {
        is Pamja.Detaji -> Detaji(
            a = p.a,
            sot = p.sot,
            skaduar = p.skaduar,
            ekipa = lista?.ekipa == true,
            kurHiqet = {
                val a = p.a
                pamja = Pamja.Hequr(a, p.nga)
                listaParaHeqjes = lista
                lista = lista?.let { l -> l.copy(sot = l.sot.filter { it.id != a.id }, java = l.java.filter { it.id != a.id }, skaduaraL = l.skaduaraL.filter { it.id != a.id },
                    javaN = if (l.java.any { it.id == a.id }) (l.javaN - 1).coerceAtLeast(0) else l.javaN,
                    skaduara = if (l.skaduaraL.any { it.id == a.id }) (l.skaduara - 1).coerceAtLeast(0) else l.skaduara) }
                lista?.let { Api.ruajListen(ctx, it) }
                krejt = krejt?.let { k -> k.copy(krejt = k.krejt.filter { it.id != a.id }) }
                val pune = scope.launch {
                    try { if (!Api.hiq(ctx, a.id)) gabim = PA_INTERNET_HEQJA } catch (e: PaLidhje) { kurHumbetLidhja() } catch (e: CancellationException) { throw e } catch (e: Exception) {
                        // produkti kthehet te lista (më parë mbetej i fshehur dhe s'kishte si të provohej prapë); gabimi pas ngarkimit, që të mos fshihet
                        ngarko(); riktheTeKrejt(a)
                        gabim = "Heqja s'u ruajt. Provo prapë."
                    }
                    Api.rifreskoTileDheKomplikacionin(ctx, ndryshoi = true)
                }
                heqjet[a.id] = pune
                pune.invokeOnCompletion { if (heqjet[a.id] === pune) heqjet.remove(a.id) }
            },
            kurKerkon = { pamja = Pamja.Kolegu(p.a, p) },
            mbrapa = { pamja = p.nga ?: Pamja.Lista },
        )
        is Pamja.Grupi -> {
            val gjelber = p.lloji == "gjelber"
            val k = krejt
            ListaEGrupit(
                titulli = if (gjelber) "MBI 30 DITË" else "8 DERI 30 DITË",
                ngjyra = if (gjelber) Gjelber else AfatAfer,
                lista = k?.let { kk -> if (gjelber) kk.krejt.filter { it.data > kk.d30 } else kk.krejt.filter { it.data > kk.d7 && it.data <= kk.d30 } },
                duke = dukeKrejt,
                gabim = gabimKrejt,
                kurPreket = { a -> pamja = Pamja.Detaji(a, false, false, p) },
            )
        }
        Pamja.Kerko -> {
            KerkoEkrani(
                krejt = krejt,
                duke = dukeKrejt,
                gabim = gabimKrejt,
                pyetja = kerkimi,
                kurNdryshon = { kerkimi = it },
                kurPreket = { a, sot, skaduar -> pamja = Pamja.Detaji(a, sot, skaduar, Pamja.Kerko) },
            )
        }
        is Pamja.HiqKrejt -> HiqKrejt(
            n = p.l.size,
            kurPo = {
                val ids = p.l.map { it.id }.toSet()
                lista = lista?.let { l -> l.copy(skaduaraL = l.skaduaraL.filter { it.id !in ids }, skaduara = (l.skaduara - ids.size).coerceAtLeast(0)) }
                lista?.let { Api.ruajListen(ctx, it) }
                krejt = krejt?.let { k -> k.copy(krejt = k.krejt.filter { it.id !in ids }) } // edhe te kërkimi
                pamja = Pamja.Derguar(if (ids.size == 1) "U shënua 1 produkt: hequr nga rafti" else "U shënuan ${ids.size} produkte: hequr nga rafti")
                scope.launch {
                    // Një kërkesë për krejt (jo 5 njëra pas tjetrës: serveri s'i ruante dot të gjitha)
                    val deshtoi = try { Api.hiqShume(ctx, ids.toList()) } catch (e: PaLidhje) { kurHumbetLidhja(); return@launch } catch (e: CancellationException) { throw e } catch (e: Exception) { ids.size }
                    if (deshtoi < 0) gabim = PA_INTERNET_HEQJA
                    // ngarkimi i pari: përndryshe ai e fshinte menjëherë gabimin
                    if (deshtoi > 0) { ngarko(); gabim = if (deshtoi == 1) "1 heqje s'u ruajt. Provo prapë." else "$deshtoi heqje s'u ruajtën. Provo prapë." }
                    Api.rifreskoTileDheKomplikacionin(ctx, ndryshoi = true)
                }
            },
            mbrapa = { pamja = Pamja.Lista },
        )
        Pamja.Cilesimet -> Cilesimet(
            emri = lista?.emri ?: "",
            iRiFillim = iRi,
            kurGjendetIRi = { iRi = it },
            kurShkeputet = kurShkeputet,
            mbrapa = { pamja = Pamja.Lista },
        )
        is Pamja.Kolegu -> ZgjedhKolegun(
            a = p.a,
            kurDergohet = { tekst -> pamja = Pamja.Derguar(tekst) },
            kurHumbetLidhja = kurHumbetLidhja,
            mbrapa = { pamja = p.nga ?: Pamja.Detaji(p.a, false, lista?.skaduaraL?.any { it.id == p.a.id } == true) },
        )
        is Pamja.Hequr -> {
            val a = p.a
            // pas konfirmimit: aty ku ishe ("Mbi 30 ditë", kërkimi), jo gjithmonë te lista kryesore
            // pronari (01.12.2026: "po rrin shum gat ... leje mu hek mas 3 sekondave"): 3 s; heqja te serveri vazhdon në sfond (scope.launch)
            LaunchedEffect(a.id) { delay(3000); if ((pamja as? Pamja.Hequr)?.a?.id == a.id) pamja = p.nga ?: Pamja.Lista }
            Konfirmim(
                titulli = a.emri,
                tekst = "U shënua: hequr nga rafti",
                butoni = "Zhbëj",
                kurButoni = {
                    pamja = p.nga ?: Pamja.Lista
                    scope.launch {
                        heqjet.remove(a.id)?.join() // heqja (nëse ende në rrugë) mbaron e para, pastaj zhbërja
                        var gabimZ: String? = null
                        val derguar = try { Api.hiq(ctx, a.id, zhbej = true) } catch (e: PaLidhje) { kurHumbetLidhja(); return@launch } catch (e: CancellationException) { throw e } catch (e: Exception) { gabimZ = "Zhbërja s'u ruajt. Provo prapë."; true }
                        if (!derguar) { // pa lidhje: produkti kthehet menjëherë te lista (zhbërja ruhet në orë)
                            listaParaHeqjes?.let { l -> lista = l; Api.ruajListen(ctx, l) }
                            gabimZ = "Pa lidhje me serverin: zhbërja u ruajt në orë dhe dërgohet vetë më vonë."
                        }
                        // produkti kthehet edhe te "Mbi 30 ditë" dhe kërkimi (më parë mungonte deri në ngarkimin e radhës)
                        if (!derguar || gabimZ == null) riktheTeKrejt(a)
                        Api.rifreskoTileDheKomplikacionin(ctx, ndryshoi = true)
                        if (derguar) ngarko()
                        gabimZ?.let { gabim = it } // pas ngarkimit, që të mos fshihet menjëherë
                    }
                },
            )
        }
        is Pamja.Derguar -> {
            LaunchedEffect(p) { delay(3500); if (pamja == p) pamja = Pamja.Lista }
            Konfirmim(titulli = "U dërgua", tekst = p.tekst, butoni = "OK", kurButoni = { pamja = Pamja.Lista })
        }
        Pamja.Lista -> {
            val gjendja = rememberScalingLazyListState()
            // 8 deri 30 ditë (pa ato që janë te "Këtë javë"): llogaritet vetëm kur ndryshojnë listat, jo në çdo vizatim
            val muaji830 = remember(lista, krejt) {
                val l0 = lista; val k0 = krejt
                if (l0 == null || k0 == null) emptyList() else { val teJaves = l0.java.map { it.id }.toSet(); k0.krejt.filter { it.data > k0.d7 && it.data <= k0.d30 && it.id !in teJaves } }
            }
            // Play (15.12.2026, pamja e Google-it): me shkronja të mëdha teksti lart pritej nga skaji: kur s'ka gjë, ai del në mes
            val boshTani = lista?.let { it.skaduaraL.isEmpty() && it.skaduara == 0 && it.sot.isEmpty() && it.javaN == 0 } == true
            LaunchedEffect(boshTani) { if (boshTani) try { gjendja.scrollToItem(0) } catch (e: Exception) { } }
            Scaffold(timeText = { TimeText() }, positionIndicator = { PositionIndicator(scalingLazyListState = gjendja) }) {
                ScalingLazyColumn(state = gjendja, modifier = Modifier.fillMaxSize().background(Color.Black), autoCentering = androidx.wear.compose.foundation.lazy.AutoCenteringParams(itemIndex = 0)) {
                    val l = lista
                    // v316 (pronari: "per tu hequr heke komplet ... nese nuk ka skadu kurgjo ose nuk ka me skadu kurgjo nqet jav met gjelbert
                    // bone me shkru"): pa titullin "PËR T'U HEQUR"; kur s'ka asgjë të skaduar, sot as këtë javë: një rresht i gjelbër
                    val bosh = l != null && l.skaduaraL.isEmpty() && l.skaduara == 0 && l.sot.isEmpty() && l.javaN == 0
                    if (bosh) item {
                        Text("✓ Asgjë për t'u hequr\nkëtë javë", textAlign = TextAlign.Center, color = Gjelber, fontWeight = FontWeight.Bold, fontSize = 15.sp,
                            modifier = Modifier.fillMaxWidth().padding(start = 20.dp, end = 20.dp, top = 18.dp, bottom = 10.dp))
                    }
                    iRi?.let { v ->
                        item {
                            Chip(
                                modifier = Modifier.fillMaxWidth(),
                                onClick = {
                                    if (!dukePerditesuar) {
                                        dukePerditesuar = true
                                        scope.launch { gabim = Perditesimi.instalo(ctx, v.second); dukePerditesuar = false }
                                    }
                                },
                                label = { Text(if (dukePerditesuar) "Duke shkarkuar…" else "Përditëso", fontWeight = FontWeight.Bold) },
                                secondaryLabel = { Text("Version i ri 1.0.${v.first}", color = Color.Black) },
                                colors = ChipDefaults.primaryChipColors(),
                            )
                        }
                    }
                    if (l == null && duke) item { CircularProgressIndicator(indicatorColor = Verdhe) }
                    // Të skaduarat të parat: duhen hequr nga rafti menjëherë
                    if (l != null && l.skaduaraL.isNotEmpty()) {
                        item { ListHeader { Text((if (l.skaduara == 1) "KA SKADUAR · " else "KANË SKADUAR · ") + l.skaduara /* pronari 04.12.2026: njëjës me 1 */, color = Kuqe, fontWeight = FontWeight.Bold) } }
                        val ck = celesaUnike("k", l.skaduaraL)
                        items(l.skaduaraL.size, key = { ck[it] }) { i ->
                            val a = l.skaduaraL[i]
                            RreshtiAfatit(a, "Skadoi " + dataShkurt(a.data) + (a.sasia?.let { " · $it copë" } ?: ""), Kuqe) { pamja = Pamja.Detaji(a, false, true) }
                        }
                        if (l.skaduaraL.size > 1) item {
                            Chip(
                                modifier = Modifier.fillMaxWidth(),
                                onClick = { pamja = Pamja.HiqKrejt(l.skaduaraL) },
                                label = { Text("Hiqi të gjitha nga rafti", fontWeight = FontWeight.Bold) },
                                secondaryLabel = { Text(if (l.skaduaraL.size == 1) "1 e skaduar" else "${l.skaduaraL.size} të skaduara", color = Color.Black) },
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
                            RreshtiAfatit(a, pershkrimi(a), AfatAfer) { pamja = Pamja.Detaji(a, true) }
                        }
                    }
                    if (l != null && l.java.isNotEmpty()) {
                        item { ListHeader { Text("KËTË JAVË · ${l.javaN}", color = Gri, fontWeight = FontWeight.SemiBold) } }
                        val cj = celesaUnike("j", l.java)
                        items(l.java.size, key = { cj[it] }) { i ->
                            val a = l.java[i]
                            RreshtiAfatit(a, dataShkurt(a.data) + (a.sasia?.let { " · $it copë" } ?: ""), AfatAfer) { pamja = Pamja.Detaji(a, false) }
                        }
                    }
                    // 8 deri 30 ditë: pas "Këtë javë" (pa ato që janë te "Këtë javë" dhe pa të hequrat në radhë)
                    // v316 (pronari: "8 deri 30 dit bone te minimizume sikur ajo met gjelbert"): buton i mbyllur, lista hapet me prekje
                    if (l != null && muaji830.isNotEmpty()) {
                        item { ChipGrupi("8 deri 30 ditë · ${muaji830.size}", "Prek për listën", AfatAfer) { hapMeKrejt(Pamja.Grupi("muaji")) } }
                    }
                    // v238: produktet me afat mbi 30 ditë (jo në faqen kryesore); kërkimi është butoni poshtë
                    if (l != null) {
                        item { ChipGrupi("Mbi 30 ditë", "Afat i gjatë", Gjelber) { hapMeKrejt(Pamja.Grupi("gjelber")) } }
                    }
                    gabim?.let { g -> item { Text(g, fontSize = 12.sp, color = Kuqe, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(horizontal = 18.dp, vertical = 6.dp)) } }
                    // Poshtë: rifresko (majtas), kërko (mes) dhe Cilësimet (djathtas)
                    item {
                        Row(Modifier.fillMaxWidth().padding(top = 6.dp), horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically) {
                            ButoniRifresko(duke = duke) { scope.launch { ngarko(); ngarkoKrejt() } }
                            Spacer(Modifier.size(6.dp))
                            ButoniKerko { hapMeKrejt(Pamja.Kerko) }
                            Spacer(Modifier.size(6.dp))
                            ButoniCilesimet(kaTeRe = iRi != null) { pamja = Pamja.Cilesimet }
                        }
                    }
                }
            }
        }
    }
}

// Kartela e produktit si te telefoni: e kuqe kur ka skaduar, e verdhë kur skadon së shpejti (ngjyrat s'varen nga Pamja)
@Composable
fun RreshtiAfatit(a: Afat, poshte: String, ngjyra: Color, kurPreket: () -> Unit) {
    val kuq = ngjyra == Kuqe
    val gjelber = ngjyra == Gjelber // v238: produktet me afat mbi 30 ditë
    val dyte = if (kuq) Color(0xFFFFA39B) else if (gjelber) Color(0xFF9BE7B9) else Color(0xFFFFD36B)
    Chip(
        modifier = Modifier.fillMaxWidth(),
        onClick = kurPreket,
        label = { Text(a.emri, maxLines = 2, overflow = TextOverflow.Ellipsis, fontWeight = FontWeight.Bold, color = Color.White) },
        secondaryLabel = { Text(poshte, maxLines = 2, overflow = TextOverflow.Ellipsis, color = dyte) },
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

// v241: emri i marketit para datës (merchandiserët: në cilin market është produkti)
fun poshteMeFurnizues(a: Afat): String =
    (if (a.marketi.isNotBlank()) a.marketi + " · " else "") + dataShkurt(a.data) + (a.sasia?.let { " · $it copë" } ?: "") + (if (a.furnizuesi.isNotBlank()) " · " + a.furnizuesi else "")

// Kërkimi pa dallim shkronjash dhe pa shenja (ë = e, ç = c)
private val SHENJAT_E_SHKRONJAVE = Regex("\\p{Mn}+") // një herë (më parë krijohej për çdo produkt, tri herë, në çdo vizatim)
fun normalizo(s: String): String =
    java.text.Normalizer.normalize(s.lowercase(), java.text.Normalizer.Form.NFD).replace(SHENJAT_E_SHKRONJAVE, "").trim()

// v238: lista e një grupi (8 deri 30 ditë ose mbi 30 ditë)
@Composable
fun ListaEGrupit(titulli: String, ngjyra: Color, lista: List<Afat>?, duke: Boolean, gabim: String?, kurPreket: (Afat) -> Unit) {
    val gjendja = rememberScalingLazyListState()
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
fun KerkoEkrani(krejt: Krejt?, duke: Boolean, gabim: String?, pyetja: String, kurNdryshon: (String) -> Unit, kurPreket: (Afat, Boolean, Boolean) -> Unit) {
    val gjendja = rememberScalingLazyListState()
    var paHyrje by remember { mutableStateOf(false) }
    val hyrja = rememberLauncherForActivityResult(ActivityResultContracts.StartActivityForResult()) { r ->
        val t = r.data?.let { RemoteInput.getResultsFromIntent(it)?.getCharSequence(CELESI_KERKIMIT) }?.toString()
        if (t != null) kurNdryshon(t.trim())
    }
    fun hapHyrjen() {
        val ri = RemoteInput.Builder(CELESI_KERKIMIT).setLabel(Gjuha.t("Produkti, furnizuesi ose barkodi")).build()
        val i = Intent("android.support.wearable.input.action.REMOTE_INPUT")
            .putExtra("android.support.wearable.input.extra.REMOTE_INPUTS", arrayOf<Parcelable>(ri))
            .putExtra("android.support.wearable.input.extra.TITLE", "Kërko")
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
                    label = { Text(if (pyetja.isEmpty()) "Prek për të kërkuar" else pyetja, fontWeight = FontWeight.Bold, color = Color.White, maxLines = 2, overflow = TextOverflow.Ellipsis) },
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
                RreshtiAfatit(a, (if (skaduar) "Skadoi " else "") + poshteMeFurnizues(a), ngjyra) { kurPreket(a, sot, skaduar) }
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
                modifier = Modifier.fillMaxWidth().padding(horizontal = 18.dp)) }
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
            item { Text(a.emri, fontSize = 13.sp, color = Color.White, maxLines = 2, overflow = TextOverflow.Ellipsis, textAlign = TextAlign.Center) }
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
                        label = { Text(k.emri, maxLines = 2, overflow = TextOverflow.Ellipsis) },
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

@Composable
fun Konfirmim(titulli: String, tekst: String, butoni: String, kurButoni: () -> Unit) {
    EkraniNeQender(28.dp) {
        Box(Modifier.size(40.dp).background(Color(0xFF173A24), CircleShape), contentAlignment = Alignment.Center) {
            Text("✓", fontSize = 22.sp, color = Gjelber, fontWeight = FontWeight.Bold)
        }
        Spacer(Modifier.height(8.dp))
        Text(titulli, fontSize = 15.sp, fontWeight = FontWeight.ExtraBold, textAlign = TextAlign.Center, maxLines = 2, overflow = TextOverflow.Ellipsis)
        Text(tekst, fontSize = 12.sp, color = Gri, textAlign = TextAlign.Center)
        Spacer(Modifier.height(8.dp))
        androidx.wear.compose.material.CompactChip(onClick = kurButoni, label = { Text(butoni, fontWeight = FontWeight.Bold) }, colors = ChipDefaults.secondaryChipColors())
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
    return if (p.isEmpty()) "Skadon sot" else p.joinToString(" · ")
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

// Cilësimet e orës: versioni, përditësimi direkt nga ora, llogaria e lidhur, shkëputja
@Composable
fun Cilesimet(emri: String, iRiFillim: Pair<Int, String>?, kurGjendetIRi: (Pair<Int, String>?) -> Unit, kurShkeputet: () -> Unit, mbrapa: () -> Unit) {
    val ctx = LocalContext.current
    val scope = rememberCoroutineScope()
    val versioni = remember { Api.versioni(ctx) } // pa pjesën e Play-it (1 000 000 + numri)
    var iRi by remember { mutableStateOf(iRiFillim) }
    var duke by remember { mutableStateOf(false) }
    var mesazh by remember { mutableStateOf<String?>(null) }
    var pyetShkeputje by remember { mutableStateOf(false) }
    val gjendja = rememberScalingLazyListState()
    Scaffold(positionIndicator = { PositionIndicator(scalingLazyListState = gjendja) }) {
        ScalingLazyColumn(state = gjendja, modifier = Modifier.fillMaxSize().background(Color.Black), autoCentering = androidx.wear.compose.foundation.lazy.AutoCenteringParams(itemIndex = 0)) {
            item { Koka("Cilësimet") }
            item {
                val v = iRi
                Chip(
                    modifier = Modifier.fillMaxWidth(),
                    onClick = {
                        if (!duke) {
                            duke = true; mesazh = null
                            scope.launch {
                                if (v != null) {
                                    mesazh = Perditesimi.instalo(ctx, v.second)
                                } else {
                                    val r = Perditesimi.kontrollo(ctx, detyro = true)
                                    iRi = r; kurGjendetIRi(r)
                                    // Versioni play: u hap Google Play (s'kontrollohet këtu); më parë shkruante gabimisht "Ke versionin më të ri ✓"
                                    mesazh = if (r != null || Perditesimi.NGA_PLAY) null else if (Perditesimi.deshtoi) "S'u kontrollua: s'ka internet." else "Ke versionin më të ri ✓"
                                }
                                duke = false
                            }
                        }
                    },
                    label = { Text(if (Perditesimi.NGA_PLAY) "Përditësimet" else if (duke) (if (v != null) "Duke shkarkuar…" else "Duke kontrolluar…") else if (v != null) "Përditëso tani" else "Kontrollo për përditësim", fontWeight = FontWeight.Bold) },
                    secondaryLabel = { Text(if (Perditesimi.NGA_PLAY) "Hap Google Play" else if (v != null) "Version i ri: 1.0.${v.first}" else "Version i ri i aplikacionit", color = if (v != null) Color.Black else Gri, maxLines = 2, overflow = TextOverflow.Ellipsis) },
                    colors = if (v != null) ChipDefaults.primaryChipColors() else ChipDefaults.secondaryChipColors(),
                )
            }
            mesazh?.let { m -> item { Text(m, fontSize = 12.sp, color = if (m.endsWith("✓")) Gjelber else Kuqe, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(horizontal = 18.dp, vertical = 6.dp)) } }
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
            if (emri.isNotBlank()) item { Text("Llogaria: $emri", fontSize = 12.sp, color = Gri, textAlign = TextAlign.Center, modifier = Modifier.padding(top = 8.dp)) }
            item { Text("Stoku për orë · 1.0.$versioni", fontSize = 12.sp, color = Gri, textAlign = TextAlign.Center) }
        }
    }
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
