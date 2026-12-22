package site.stoku.vendas.ui

import site.stoku.vendas.Skedaret
import kotlinx.coroutines.launch
import android.Manifest
import android.content.pm.PackageManager
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.runtime.SideEffect
import androidx.compose.foundation.layout.only
import androidx.compose.foundation.layout.union
import androidx.compose.foundation.layout.systemBars
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import site.stoku.logjika.Afatet
import site.stoku.logjika.obj
import site.stoku.vendas.Dyqani
import site.stoku.vendas.Grupi
import site.stoku.vendas.LeximiAI
import site.stoku.vendas.PyetjaAI
import site.stoku.vendas.Llogaria
import site.stoku.vendas.Merchandiseri
import site.stoku.vendas.StokuApp
import java.io.File

/** Butonat që hapin kamerën ose galerinë për fletën: → (kamera, galeria). leja: "afatetAI" ose "stokuImporto" */
@Composable
fun rememberFotoEFletes(leja: String = "afatetAI", kurFoto: (Uri) -> Unit): Pair<() -> Unit, () -> Unit> {
    val ctx = LocalContext.current
    val uri = remember {
        try {
            val f = File(File(ctx.cacheDir, "fleta").apply { mkdirs() }, "fleta.jpg")
            FileProvider.getUriForFile(ctx, ctx.packageName + ".skedaret", f)
        } catch (e: Exception) { null }
    }
    val kamera = rememberLauncherForActivityResult(ActivityResultContracts.TakePicture()) { ok -> if (ok && uri != null) kurFoto(uri) }
    val lejaKamera = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { po ->
        if (po && uri != null) kamera.launch(uri) else if (!po) Toast.trego("Stoku s'ka leje për kamerën. Lejoje te cilësimet e telefonit, ose zgjidh foton nga galeria.", 4500)
    }
    val galeria = rememberLauncherForActivityResult(ActivityResultContracts.GetContent()) { u -> if (u != null) kurFoto(u) }
    return Pair({
        if (!Llogaria.leja(leja)) return@Pair
        if (uri == null) { Toast.trego("Kamera s'u hap. Zgjidh foton nga galeria."); return@Pair }
        try {
            if (ContextCompat.checkSelfPermission(ctx, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) kamera.launch(uri)
            else lejaKamera.launch(Manifest.permission.CAMERA)
        } catch (e: Exception) { Toast.trego("Kamera s'u hap. Zgjidh foton nga galeria.") }
    }, {
        if (!Llogaria.leja(leja)) return@Pair
        try { galeria.launch("image/*") } catch (e: Exception) { Toast.trego("Galeria s'u hap.") }
    })
}

/** "Ku do ta kontrollosh fletën?" ka kuptim vetëm me llogari dhe me lejen "Stoku në kompjuter" (si zgjidhKuFleta te web-i) */
fun mundDergoFletenNePc(): Boolean = Skedaret.kaLlogari() && Llogaria.leja("pc")

/**
 * Pas fotos së fletës (si dlgKuFleta te web-i): "Dërgo në PC" e lexon fletën me AI këtu, pastaj ia dërgon rreshtat dhe një
 * foto më të vogël PC-së së së njëjtës llogari (aty hapet vetë kontrolli i fletës); "Vazhdo këtu në telefon" hap kontrollin këtu.
 * stok = true: fleta e stokut (importi), përndryshe fleta e afateve.
 */
@Composable
fun KuFletaDritarja(uri: Uri, stok: Boolean, mbyll: () -> Unit, vazhdoKetu: () -> Unit) {
    val n = N
    val ctx = LocalContext.current
    val scope = rememberFusha()
    var gjendja by remember { mutableStateOf("zgjedhje") } // zgjedhje | pune | gati | gabim
    var teksti by remember { mutableStateOf("Në kompjuter ekrani është më i madh: rreshtat kontrollohen dhe korrigjohen më lehtë.") }
    fun gabim(t: String) { gjendja = "gabim"; teksti = t }
    fun dergo() {
        if (gjendja == "pune") return
        gjendja = "pune"; teksti = "Duke përgatitur foton…"
        scope.launch {
            try {
                val f = LeximiAI.pergatitFoton(ctx, uri)
                teksti = "Duke e lexuar fletën me AI… (zakonisht 5–20 sekonda)"
                val rez = LeximiAI.lexoMeZgjedhje(ctx, f, if (stok) "stok" else null) { emri -> teksti = "Duke e lexuar fletën me $emri në telefon… (mund të zgjasë 1–3 minuta)" }
                if (rez is LeximiAI.Rez.Gabim) { gabim((LeximiAI.MESAZHET[rez.kodi] ?: "Fleta s'u lexua.") + " Mund ta vazhdosh këtu në telefon."); return@launch }
                val rreshtat = (rez as LeximiAI.Rez.Ok).rreshtat
                teksti = "Duke e dërguar në PC…"
                val r = LeximiAI.dergoFleten(LeximiAI.fotoPerDergim(f), rreshtat, stok)
                if (r != null) {
                    gabim(if (r == "permission-denied") "Dërgimi në PC s'lejohet ende nga rregullat e Firebase-it (duhen përditësuar një herë). Vazhdoje këtu në telefon."
                        else "Fleta s'u dërgua. Kontrollo internetin dhe provo sërish, ose vazhdoje këtu në telefon.")
                    return@launch
                }
                val nr = rreshtat.size
                gjendja = "gati"
                teksti = (if (nr == 1) "U lexua 1 rresht" else "U lexuan $nr rreshta") + ". Në kompjuter (me të njëjtën llogari) do të dalë njoftimi për fletën. Mund ta kontrollosh kur të kesh kohë."
            } catch (e: Throwable) {
                if (e is kotlinx.coroutines.CancellationException) throw e
                gabim("Diçka s'shkoi mirë. Vazhdoje këtu në telefon.")
            }
        }
    }
    PyetjaELeximit()
    Flete(mbyll) {
        Text(when (gjendja) { "gati" -> "U dërgua në PC"; "pune" -> "Duke e dërguar në PC…"; else -> "Ku do ta kontrollosh fletën?" }, style = tx(22, 700, n.ink, -0.02))
        val (sfondi, ngjyra) = when (gjendja) { "gati" -> n.okTint to n.okInk; "gabim" -> n.expTint to n.expInk; else -> n.surface2 to n.ink2 }
        Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(sfondi).padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
            if (gjendja == "pune") { Rrotullues(); Spacer(Modifier.width(10.dp)) }
            Text(teksti, style = tx(14, 400, ngjyra))
        }
        if (gjendja == "zgjedhje") Buton("Dërgo në PC", { dergo() }, Modifier.fillMaxWidth(), ikona = Ik.Kompjuter)
        if (gjendja == "zgjedhje" || gjendja == "gabim") Buton("Vazhdo këtu në telefon", { mbyll(); vazhdoKetu() }, Modifier.fillMaxWidth(),
            lloji = if (gjendja == "gabim") "kryesor" else "dyte", ikona = Ik.Telefon)
        Buton(if (gjendja == "gati") "Mbyll" else "Anulo", mbyll, Modifier.fillMaxWidth(), lloji = "tekst")
    }
}

/** Një rresht i fletës gjatë kontrollit (si lx.rreshtat te web-i) */
private class Rreshti(
    barkodi: String, emri: String, data: String, sasia: String, furnizuesi: String,
    val dataOrigjinale: String, dyshim: Boolean, val iRi: Boolean,
    /** Vendi i rreshtit në foto (0..1, nga AI-ja), për numrin mbi foton e zmadhuar */
    val x: Double? = null, val y: Double? = null
) {
    val nr: Int = RADHA.incrementAndGet() // çelësi i kartës te lista
    companion object { private val RADHA = java.util.concurrent.atomic.AtomicInteger() }
    var barkodi by mutableStateOf(barkodi)
    var emri by mutableStateOf(emri)
    var data by mutableStateOf(data) // DD-MM-VV në fushë
    var sasia by mutableStateOf(sasia)
    var furnizuesi by mutableStateOf(furnizuesi)
    var dyshim by mutableStateOf(dyshim)
    val iso: String get() = Afatet.lexoDatenEFushes(data) ?: ""
}

/**
 * "Kontrollo fletën" (si dlgAfatLexim te web-i): fotoja lart (prek për ta zmadhuar), statusi i leximit me AI, rreshtat
 * e lexuar (barkodi, emri, data, sasia, furnizuesi) për t'u krahasuar me foton e korrigjuar, "Ruaj N afate".
 * stok = true: "Kontrollo listën" (si dlgImportStok): barkodi, emri, sasia, furnizuesi → "Importo" në një folder; sasia i
 * shtohet produktit ekzistues me të njëjtin barkod.
 * kurRuhet(filtri): pas ruajtjes së afateve, filtri që duhet hapur te Afatet ("skaduar", "afer" ose "aktive").
 */
@Composable
fun FletaEkrani(uri: Uri, mbyll: () -> Unit, stok: Boolean = false, kurRuhet: (String) -> Unit = {}) {
    val n = N
    val ctx = LocalContext.current
    val paFurnizues = Llogaria.eshteMerchandiser()
    var foto by remember { mutableStateOf<ImageBitmap?>(null) }
    var eMadhe by remember { mutableStateOf(false) }
    var statusi by remember { mutableStateOf("Duke përgatitur foton…") }
    var gabim by remember { mutableStateOf(false) }
    var punon by remember { mutableStateOf(true) }
    var iPrere by remember { mutableStateOf(false) } // modeli në telefon s'e mbaroi fletën: mund të mungojnë rreshta
    val rreshtat = remember { mutableStateListOf<Rreshti>() }
    var anulo by remember { mutableStateOf(false) }
    val gj by Dyqani.gjendja.collectAsState()
    var folderi by remember { mutableStateOf(StokuApp.prefsOse("import_folderi", "")) }
    if (stok && gj.foldera.none { it["id"] == folderi }) folderi = (gj.foldera.firstOrNull()?.get("id") as? String) ?: ""
    var folderIRi by remember { mutableStateOf(false) }
    val gjLista = rememberLazyListState()
    val scope = rememberFusha()
    var uProvua by remember { mutableStateOf(false) } // pas "Ruaj" me rreshta të paplotë: ata dalin me vijë të kuqe derisa të plotësohen
    PyetjaELeximit() // 09.12.2026: cloud apo modeli në telefon

    // Rreshti krejt bosh s'ruhet dhe s'numërohet si gabim; i paplotë = pa datë, pa emër e barkod, ose me sasi që s'është numër
    fun bosh(r: Rreshti) = r.barkodi.isBlank() && r.emri.isBlank() && (if (stok) r.furnizuesi.isBlank() && r.sasia.isBlank() else r.data.isBlank())
    fun iPaplote(r: Rreshti) = !bosh(r) && (if (stok) r.barkodi.isBlank() || Afatet.lexoSasine(r.sasia) == ""
        else r.iso.isEmpty() || (r.barkodi.isBlank() && r.emri.isBlank()) || (r.sasia.isNotBlank() && Afatet.lexoSasine(r.sasia) == ""))
    fun shkoTeIPaploti() { // lista zbret te rreshti i parë i paplotë (te një fletë me 40 rreshta duhej kërkuar me dorë)
        uProvua = true
        val i = rreshtat.indexOfFirst { iPaplote(it) }
        if (i >= 0) scope.launch { gjLista.animateScrollToItem(i + 1) }
    }

    fun shtoRresht() {
        rreshtat.add(Rreshti("", "", "", "", rreshtat.lastOrNull()?.furnizuesi ?: "", "", false, true))
    }

    LaunchedEffect(uri) {
        val f = try { LeximiAI.pergatitFoton(ctx, uri) } catch (e: Throwable) {
            if (e is kotlinx.coroutines.CancellationException) throw e
            LeximiAI.gabimiIFundit = e.toString() + " @ " + e.stackTrace.take(4).joinToString(" < ")
            statusi = "Fotoja s'u hap. Provo një foto tjetër."; gabim = true; punon = false; return@LaunchedEffect
        }
        foto = f.pamja.asImageBitmap()
        statusi = "Duke e lexuar fletën me AI… (zakonisht 5–20 sekonda)" + if (stok) "" else " · foto ${f.gjeresia}×${f.lartesia} (" +
            String.format(java.util.Locale.US, "%.1f", f.gjeresia * f.lartesia / 1e6) + " MP)"
        when (val rez = LeximiAI.lexoMeZgjedhje(ctx, f, if (stok) "stok" else null) { emri ->
            statusi = "Duke e lexuar fletën me $emri në telefon… (mund të zgjasë 1–3 minuta; fotoja s'del nga telefoni)"
        }) {
            is LeximiAI.Rez.Gabim -> { statusi = LeximiAI.mesazhi(rez.kodi); gabim = true; shtoRresht() }
            is LeximiAI.Rez.Ok -> {
                iPrere = rez.iPrere && rez.rreshtat.isNotEmpty()
                rez.rreshtat.forEach { r ->
                    val b = r["barkodi"] as String
                    val iso = r["data"] as String
                    rreshtat.add(Rreshti(b, (r["emri"] as String).ifEmpty { Dyqani.emriNgaBarkodi(b) }, if (iso.isNotEmpty()) Afatet.formatoPerFushe(iso) else "",
                        r["sasia"].let { if (it == "") "" else it.toString() },
                        if (paFurnizues) "" else (r["furnizuesi"] as String).ifEmpty { Dyqani.furnizuesiNgaBarkodi(b) },
                        if (stok) "" else (r["dataOrigjinale"] as? String).orEmpty(), !stok && r["dyshim"] == true, false,
                        (r["x"] as? Number)?.toDouble(), (r["y"] as? Number)?.toDouble()))
                }
                val nr = rreshtat.size
                val nDyshim = rreshtat.count { it.dyshim }
                gabim = nr == 0
                statusi = if (nr == 0 && stok) "Në foto s'u gjet asnjë rresht. Provo një foto më të qartë ose shkruaji me dorë."
                else if (nr == 0) "Në foto s'u gjet asnjë rresht me afat. Provo një foto më të qartë ose shkruaji me dorë."
                else (if (nr == 1) "U lexua 1 rresht. Krahasoje" else "U lexuan $nr rreshta. Krahasoji") + " me foton dhe korrigjo ku duhet" +
                    (if (nDyshim == 0) "." else ". " + if (nDyshim == 1) "1 është shënuar me të verdhë si i paqartë." else "$nDyshim janë shënuar me të verdhë si të paqarta.")
                if (nr == 0) shtoRresht()
            }
        }
        punon = false
    }

    fun importo() {
        if (!Llogaria.leja("stokuImporto")) return
        val fid = folderi
        if (fid.isEmpty() || Dyqani.g.foldera.none { it["id"] == fid }) { Toast.trego("Zgjidh folderin ku do të importohen produktet."); return }
        val pa = rreshtat.count { iPaplote(it) }
        val teVlefshem = rreshtat.filter { !bosh(it) }
        if (pa > 0) {
            shkoTeIPaploti()
            Toast.trego(if (pa == 1) "1 rresht s'ka barkod ose sasi (numër i plotë). Plotësoje ose hiqe me ✕."
            else "$pa rreshta s'kanë barkod ose sasi (numër i plotë). Plotësoji ose hiqi me ✕.", 4000)
            return
        }
        if (teVlefshem.isEmpty()) { mbyll(); return }
        val celesat = HashSet<String>()
        teVlefshem.forEach { r ->
            val b = r.barkodi.trim()
            val e = Dyqani.produkti(fid, b)
            val emri = (e?.get("emri") as? String)?.ifEmpty { null } ?: r.emri.trim()
            // Emri dhe furnizuesi ekzistues mbeten (si te web-i); sasia i shtohet
            val furn = if ((e?.get("furnizuesi") as? String).isNullOrEmpty()) (if (paFurnizues) "" else r.furnizuesi.trim()).ifEmpty { null } else null
            Dyqani.ruajProduktin(fid, b, emri, Afatet.lexoSasine(r.sasia) as Long, furn)
            celesat.add(b)
        }
        // Të kontrolluara nga përdoruesi: kujtesa i merr si të sakta
        site.stoku.vendas.Regjistri.mesoNgaImporti(teVlefshem.map { r -> obj("barkodi" to r.barkodi.trim(), "emri" to r.emri, "furnizuesi" to r.furnizuesi) })
        StokuApp.vendosPref("import_folderi", fid)
        val nr = celesat.size
        Toast.trego((if (nr == 1) "U importua 1 produkt" else "U importuan $nr produkte") + " në folderin \"" + Dyqani.emriFolderit(fid) + "\"." +
            (if (teVlefshem.size != nr) " (disa rreshta u bashkuan te i njëjti barkod)" else ""), 4000)
        mbyll()
    }

    fun ruajTeMarketi(teVlefshem: List<Rreshti>, mkId: String?) {
        val tani = System.currentTimeMillis()
        // E njëjta datë e të njëjtit produkt s'shtohet dy herë (në një market tjetër s'është përsëritje)
        val ekzistuese = HashSet<String>()
        Dyqani.g.afatet.forEach { a -> if (a["statusi"] != "hequr") ekzistuese.add(((a["m"] as? String) ?: "") + "|" + ((a["barkodi"] as? String)?.ifEmpty { null } ?: (a["emri"] as? String).orEmpty()) + "|" + a["data"]) }
        var perseritur = 0
        val teReja = ArrayList<Map<String, Any?>>()
        teVlefshem.forEachIndexed { i, r ->
            val b = r.barkodi.trim().replace(Regex("\\s+"), "")
            val celes = (mkId ?: "") + "|" + (b.ifEmpty { r.emri.trim() }) + "|" + r.iso
            if (!ekzistuese.add(celes)) { perseritur++; return@forEachIndexed }
            teReja.add(obj("id" to Afatet.idERe(), "barkodi" to b, "emri" to r.emri.trim(), "data" to r.iso, "sasia" to Afatet.lexoSasine(r.sasia),
                "furnizuesi" to if (paFurnizues) "" else r.furnizuesi.trim(), "statusi" to "aktiv", "krijuarSe" to tani + i, "ndryshuarSe" to tani,
                "krijuarNga" to (Llogaria.perdoruesi.value?.emri ?: ""), "ngaFoto" to true).also { o -> if (mkId != null) o["m"] = mkId })
        }
        Dyqani.shtoAfatet(teReja) // një ndryshim i vetëm (më parë një për secilin rresht)
        site.stoku.vendas.Regjistri.mesoNgaImporti(teReja) // v209: si importet e tjera (kolegët: presin kontrollin)
        Grupi.afateTeReja(teReja.size, true, teReja.mapNotNull { it["id"] as? String })
        val nk = teReja.count { Afatet.statusi(it) == "skaduar" }
        val nv = teReja.count { Afatet.statusi(it) == "afer" }
        Toast.trego((if (teReja.size == 1) "U ruajt 1 afat" else "U ruajtën ${teReja.size} afate") +
            (if (perseritur > 0) " (" + (if (perseritur == 1) "1 ekzistonte" else "$perseritur ekzistonin") + " tashmë)" else "") +
            (if (nk > 0) " · " + (if (nk == 1) "1 ka skaduar!" else "$nk kanë skaduar!") else "") +
            (if (nv > 0) " · " + (if (nv == 1) "1 skadon" else "$nv skadojnë") + " brenda 30 ditëve" else "") + ".", 5000)
        kurRuhet(if (nk > 0) "skaduar" else if (nv > 0) "afer" else "aktive")
        mbyll()
    }

    fun ruaj() {
        if (stok) { importo(); return }
        if (!Llogaria.leja("afatetShto") && !Llogaria.leja("afatetAI")) return
        val pa = rreshtat.count { iPaplote(it) }
        val teVlefshem = rreshtat.filter { !bosh(it) }
        if (pa > 0) {
            shkoTeIPaploti()
            Toast.trego(if (pa == 1) "1 rresht s'ka datë ose emër/barkod (ose sasia s'është numër). Plotësoje ose hiqe me ✕."
            else "$pa rreshta s'kanë datë ose emër/barkod (ose sasia s'është numër). Plotësoji ose hiqi me ✕.", 4000)
            return
        }
        if (teVlefshem.isEmpty()) { mbyll(); return }
        // v241: marketi ku ruhen (aktivi, ose pyetet te "Të gjitha marketet")
        Merchandiseri.marketiPerTeReja { mkId -> ruajTeMarketi(teVlefshem, mkId) }
    }

    fun anuloLeximin() {
        if (rreshtat.any { it.barkodi.isNotBlank() || it.emri.isNotBlank() || (if (stok) it.furnizuesi else it.data).isNotBlank() }) anulo = true else mbyll()
    }

    Dialog(onDismissRequest = { anuloLeximin() }, properties = DialogProperties(usePlatformDefaultWidth = false, decorFitsSystemWindows = false)) {
        // Pronari (28.11.2026, foto e "Kontrollo fletën"): shiriti i statusit dilte i zi dhe butonat "Anulo"/"Ruaj" gjysmë nën shiritin
        // e navigimit. Dritarja e dialogut s'i merrte gjithmonë hapësirat e sistemit (0 poshtë) dhe s'ishte e tejdukshme si aplikacioni:
        // tani vizatohet nën shiritat (si MainActivity, enableEdgeToEdge), me ngjyrat e temës, dhe hapësirat merren edhe nga dritarja
        // e aktivitetit (rezervë), që butonat të jenë gjithmonë mbi shiritin e navigimit.
        val dritarja = (androidx.compose.ui.platform.LocalView.current.parent as? androidx.compose.ui.window.DialogWindowProvider)?.window
        val erret = n.erret
        SideEffect {
            dritarja?.let { w ->
                androidx.core.view.WindowCompat.setDecorFitsSystemWindows(w, false)
                @Suppress("DEPRECATION") run { w.statusBarColor = android.graphics.Color.TRANSPARENT; w.navigationBarColor = android.graphics.Color.TRANSPARENT }
                if (android.os.Build.VERSION.SDK_INT >= 29) { w.isStatusBarContrastEnforced = false; w.isNavigationBarContrastEnforced = false }
                androidx.core.view.WindowInsetsControllerCompat(w, w.decorView).apply { isAppearanceLightStatusBars = !erret; isAppearanceLightNavigationBars = !erret }
            }
        }
        val shiritat = remember(ctx) {
            val ri = (ctx as? android.app.Activity)?.window?.decorView?.let { androidx.core.view.ViewCompat.getRootWindowInsets(it) }
                ?.getInsets(androidx.core.view.WindowInsetsCompat.Type.systemBars() or androidx.core.view.WindowInsetsCompat.Type.displayCutout())
            androidx.compose.foundation.layout.WindowInsets(ri?.left ?: 0, ri?.top ?: 0, ri?.right ?: 0, ri?.bottom ?: 0)
        }.let { androidx.compose.foundation.layout.WindowInsets.systemBars.union(it) }
        val anash = androidx.compose.foundation.layout.WindowInsetsSides.Top + androidx.compose.foundation.layout.WindowInsetsSides.Horizontal
        Column(Modifier.fillMaxSize().background(n.bg).windowInsetsPadding(shiritat.only(anash)).imePadding()) {
            Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 10.dp), verticalAlignment = Alignment.CenterVertically) {
                ButonIkone(Ik.Mbrapa, "Anulo", { anuloLeximin() }, madhesia = 40.dp)
                Spacer(Modifier.width(12.dp))
                Text(if (stok) "Kontrollo listën" else "Kontrollo fletën", style = tx(26, 700, n.ink, -0.025), modifier = Modifier.weight(1f))
            }
            // Hyrja 133: listë "dembele": një fletë me 40–50 rreshta (4–5 fusha secili) krijohej krejt përnjëherë dhe ekrani ngecte, sidomos në PDA
            LazyColumn(Modifier.weight(1f).fillMaxWidth(), state = gjLista, contentPadding = PaddingValues(horizontal = 20.dp)) {
                item(key = "koka") { Column {
                foto?.let { b ->
                    Box(Modifier.fillMaxWidth()) {
                        Image(b, "Fleta e fotografuar", contentScale = ContentScale.Fit,
                            modifier = Modifier.fillMaxWidth().then(if (eMadhe) Modifier else Modifier.heightIn(max = 180.dp))
                                .clip(RoundedCornerShape(12.dp)).background(Color.Black).clickable { eMadhe = !eMadhe })
                        // Numrat e rreshtave mbi foto (si vizatoNumratMbiFoton te web-i): vetëm kur fotoja është e zmadhuar
                        if (eMadhe) NumratMbiFoton(b, rreshtat.map { it.x to it.y })
                    }
                    Spacer(Modifier.size(10.dp))
                }
                Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(if (gabim) n.expTint else n.surface2).padding(12.dp),
                    verticalAlignment = Alignment.CenterVertically) {
                    if (punon) { Rrotullues(); Spacer(Modifier.width(10.dp)) }
                    Text(statusi, style = tx(14, 400, if (gabim) n.expInk else n.ink2))
                }
                if (iPrere) Text("Leximi u ndal përgjysmë: kontrollo nëse mungojnë rreshta në fund të fletës dhe shtoji me dorë.",
                    style = tx(13, 600, n.nearInk), modifier = Modifier.padding(top = 8.dp).fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(n.nearTint).padding(12.dp))
                Spacer(Modifier.size(12.dp))
                if (stok) {
                    Text("Importo në folderin", style = tx(13, 600, n.ink3), modifier = Modifier.padding(start = 2.dp, bottom = 6.dp))
                    Row(Modifier.fillMaxWidth().rrotullimMeZbehje().padding(bottom = 12.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        gj.foldera.forEach { f -> val id = f["id"] as String; Cip(Dyqani.emriFolderit(id), null, folderi == id) { folderi = id } }
                        if (Llogaria.leja("stokuFoldera")) Cip("+ Folder i ri…", null, false) { folderIRi = true }
                    }
                }
                } }
                itemsIndexed(rreshtat, key = { _, r -> r.nr }) { i, r -> KartaERreshtit(i, r, paFurnizues, stok, uProvua && iPaplote(r)) { rreshtat.remove(r) } }
                if (!punon) item(key = "shto") { Buton("+ Shto rresht me dorë", { shtoRresht() }, Modifier.fillMaxWidth().padding(top = 4.dp, bottom = 16.dp), lloji = "dyte") }
            }
            Row(Modifier.fillMaxWidth().background(n.surface).windowInsetsPadding(shiritat.only(androidx.compose.foundation.layout.WindowInsetsSides.Bottom))
                .padding(horizontal = 20.dp, vertical = 12.dp), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                Buton("Anulo", { anuloLeximin() }, Modifier.weight(1f), lloji = "tekst")
                val nr = rreshtat.size
                val teksti = if (stok) (if (nr == 0) "Importo" else if (nr == 1) "Importo 1 produkt" else "Importo $nr produkte")
                else (if (nr == 0) "Ruaj" else if (nr == 1) "Ruaj 1 afat" else "Ruaj $nr afate")
                Buton(teksti, { ruaj() }, Modifier.weight(1.4f), aktiv = nr > 0 && !punon)
            }
        }
        ToastPamjaNeDialog()
    }
    if (anulo) Konfirmo("Të anulohet?", if (stok) "Rreshtat e lexuar nuk do të importohen." else "Rreshtat e lexuar nuk do të ruhen.",
        if (stok) "Anulo importin" else "Anulo leximin", mbyll = { anulo = false }) { anulo = false; mbyll() }
    if (folderIRi) {
        val para = remember { gj.foldera.map { it["id"] } }
        FolderIRiFlete {
            folderIRi = false
            Dyqani.g.foldera.firstOrNull { it["id"] !in para }?.let { folderi = it["id"] as String }
        }
    }
}

/** Numri i çdo rreshti (1, 2, …) mbi foto, në vendin ku AI-ja e gjeti; zhvendosur pak majtas, jo mbi tekst */
@Composable
private fun BoxScope.NumratMbiFoton(foto: ImageBitmap, vendet: List<Pair<Double?, Double?>>) {
    BoxWithConstraints(Modifier.matchParentSize()) {
        val kw = maxWidth; val kh = maxHeight
        val shk = minOf(kw / foto.width.toFloat(), kh / foto.height.toFloat())
        val rw = shk * foto.width.toFloat(); val rh = shk * foto.height.toFloat()
        val ox = (kw - rw) / 2; val oy = (kh - rh) / 2
        vendet.forEachIndexed { i, (x, y) ->
            if (x == null || y == null) return@forEachIndexed
            Box(Modifier.offset(ox + rw * x.toFloat() - 13.dp - 10.dp, oy + rh * y.toFloat() - 10.dp).size(20.dp)
                .clip(CircleShape).background(Color.White).border(2.dp, Color(0xFFE53935), CircleShape), contentAlignment = Alignment.Center) {
                Text((i + 1).toString(), style = tx(11, 800, Color(0xFFE53935)))
            }
        }
    }
}

/** Toast-i duket edhe mbi dritaren e plotë të fletës */
@Composable
private fun ToastPamjaNeDialog() {
    Box(Modifier.fillMaxSize(), contentAlignment = Alignment.BottomCenter) { ToastPamja(poshte = 90.dp) }
}

@Composable
internal fun Rrotullues() {
    val n = N
    val k by rememberInfiniteTransition(label = "rrotullimi").animateFloat(0f, 360f, infiniteRepeatable(tween(800, easing = LinearEasing), RepeatMode.Restart), label = "k")
    Box(Modifier.size(20.dp).rotate(k).drawBehind {
        drawArc(n.accent, -90f, 270f, false, style = Stroke(2.5.dp.toPx()), topLeft = Offset.Zero, size = size)
    })
}

@Composable
private fun KartaERreshtit(i: Int, r: Rreshti, paFurnizues: Boolean, stok: Boolean, iPaplote: Boolean, hiq: () -> Unit) {
    val n = N
    val iso = r.iso
    val st = if (iso.isNotEmpty()) Afatet.statusi(mapOf("data" to iso)) else ""
    val ngj = when (st) { "skaduar" -> n.exp; "afer" -> n.near; "ok" -> n.ok; else -> n.line }
    val forma = RoundedCornerShape(14.dp)
    // Shiriti i ngjyrës majtas (6 px) sipas statusit të datës; i verdhë rreth kartës kur AI-ja s'është e sigurt
    Row(Modifier.fillMaxWidth().padding(bottom = 10.dp).clip(forma).background(n.surface)
        .drawBehind { drawRect(ngj, size = Size(6.dp.toPx(), size.height)) }
        .border(if (r.dyshim || iPaplote) 2.dp else 1.dp, if (iPaplote) n.exp else if (r.dyshim) n.near else n.line, forma).padding(start = 6.dp)) {
        Column(Modifier.weight(1f).padding(start = 10.dp, end = 10.dp, top = 10.dp, bottom = 4.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text("Rreshti ${i + 1}" + if (r.dyshim) " · ⚠ kontrolloje" else "", style = tx(12, 700, n.muted), modifier = Modifier.weight(1f).padding(start = 2.dp))
                Box(Modifier.size(30.dp).clip(CircleShape).clickable(onClick = hiq), contentAlignment = Alignment.Center) {
                    Icon(Ik.X, "Hiq rreshtin", Modifier.size(16.dp), tint = n.muted)
                }
            }
            Fusha(r.barkodi, { r.barkodi = it.trim() }, Modifier.fillMaxWidth(), "Barkodi", tastiera = KeyboardType.Ascii, lartesia = 44.dp,
                veprimi = ImeAction.Next, vazhdo = true, kurVeprim = { if (r.emri.isBlank()) r.emri = Dyqani.emriNgaBarkodi(r.barkodi) })
            Fusha(r.emri, { r.emri = it }, Modifier.fillMaxWidth(), "Emri i produktit", lartesia = 44.dp, veprimi = ImeAction.Next)
            if (stok) Fusha(r.sasia, { r.sasia = it.take(30) }, Modifier.fillMaxWidth(), "Sasia", tastiera = KeyboardType.Phone, lartesia = 44.dp,
                veprimi = ImeAction.Next, vazhdo = true, kurVeprim = { if (Afatet.sasiaSiShume(r.sasia).isNotEmpty()) r.sasia = Afatet.lexoSasine(r.sasia).toString() })
            else Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                Fusha(r.data, { r.data = it; r.dyshim = false },
                    Modifier.weight(1f), "Data (DD-MM-VV)", tastiera = KeyboardType.Number, lartesia = 44.dp, veprimi = ImeAction.Next,
                    formato = { v, para -> if (v.length < para.length) v else Afatet.formatoDatenGjateShkrimit(v) })
                Fusha(r.sasia, { r.sasia = it.take(30) }, Modifier.weight(1f), "Sasia", tastiera = KeyboardType.Phone, lartesia = 44.dp, veprimi = ImeAction.Next, vazhdo = true,
                    kurVeprim = { Afatet.lexoSasine(r.sasia).let { s -> if (s != "") r.sasia = s.toString() } })
            }
            // Pronari (28.11.2026): data e pasaktë tregon pse (si te "Afat i ri")
            if (!stok) Afatet.gabimiIDates(r.data).takeIf { it.isNotEmpty() }?.let { Text(it, style = tx(12, 700, n.exp), modifier = Modifier.padding(start = 2.dp)) }
            if (!paFurnizues) Fusha(r.furnizuesi, { r.furnizuesi = it }, Modifier.fillMaxWidth(), "Furnizuesi", lartesia = 44.dp)
            if (r.dataOrigjinale.isNotEmpty() || (iso.isNotEmpty() && !r.iRi)) {
                Text((if (r.dataOrigjinale.isNotEmpty()) "Në fletë: \"" + r.dataOrigjinale + "\"" else "") +
                    (if (iso.isNotEmpty()) " → " + Afatet.pershkrimi(mapOf("data" to iso)) else ". Data s'u kuptua, zgjidhe me dorë."),
                    style = tx(12, if (iso.isEmpty()) 700 else 400, if (iso.isEmpty()) n.nearInk else n.muted), modifier = Modifier.padding(start = 2.dp, bottom = 6.dp))
            }
        }
    }
}


/**
 * Pronari (09.12.2026): pas fotos, kur në telefon është shkarkuar të paktën një model AI (Cilësimet → Leximi me AI), pyetet
 * me çka të lexohet fleta: AI në cloud (si më parë) ose modeli në telefon. Pa model të shkarkuar s'del (cloud direkt).
 */
@Composable
fun PyetjaELeximit() {
    val n = N
    val k by PyetjaAI.kerkesa.collectAsState()
    val kerkesa = k ?: return
    Flete({ kerkesa.pergjigjja.complete(null) }) {
        Text("Me çfarë ta lexoj fletën?", style = tx(22, 700, n.ink, -0.02))
        Text("AI në cloud është më i sakti. Modeli në telefon punon edhe pa internet dhe fotoja s'del nga telefoni, por është më i ngadalshëm.",
            style = tx(14, 400, n.ink2))
        Buton("AI në cloud", { kerkesa.pergjigjja.complete("cloud") }, Modifier.fillMaxWidth(), ikona = Ik.Re)
        kerkesa.modelet.forEach { m ->
            Buton(m.emri + " (në telefon)", { kerkesa.pergjigjja.complete(m.id) }, Modifier.fillMaxWidth(), lloji = "dyte", ikona = Ik.Telefon)
        }
        Buton("Anulo", { kerkesa.pergjigjja.complete(null) }, Modifier.fillMaxWidth(), lloji = "tekst")
    }
}
