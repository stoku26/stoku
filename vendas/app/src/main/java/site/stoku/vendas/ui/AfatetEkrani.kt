package site.stoku.vendas.ui

import site.stoku.vendas.Emrat
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.wrapContentHeight
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.foundation.relocation.bringIntoViewRequester
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import site.stoku.logjika.Afatet
import site.stoku.logjika.Marketet
import site.stoku.logjika.Obj
import site.stoku.logjika.jsString
import site.stoku.logjika.obj
import site.stoku.vendas.Dyqani
import site.stoku.vendas.Grupi
import site.stoku.vendas.Llogaria
import site.stoku.vendas.Merchandiseri
import kotlinx.coroutines.launch


/** Afatet: lista me ngjyra sipas statusit, filtrat, kërkimi, "+ Shto" */
@OptIn(ExperimentalFoundationApi::class)
@Composable
fun AfatetEkrani(skano: ((String) -> Unit) -> Unit) {
    val n = N
    val g by Dyqani.gjendja.collectAsState()
    var filtri by remember { mutableStateOf("aktive") }
    var muaji by remember { mutableStateOf("") }
    var kerkimi by remember { mutableStateOf("") }
    var hapur by remember { mutableStateOf<String?>(null) } // id, ose "" = afat i ri
    val kontekstiShto = androidx.compose.ui.platform.LocalContext.current
    // v283: prekja e një ngjarjeje te Aktiviteti (Grupi) e hap afatin këtu
    val afatiKerkuar by site.stoku.vendas.MainActivity.afatiKerkuar.collectAsState()
    LaunchedEffect(afatiKerkuar) {
        val id = afatiKerkuar ?: return@LaunchedEffect
        if (g.afatet.any { it["id"] == id }) hapur = id
        site.stoku.vendas.MainActivity.afatiKerkuar.value = null
    }
    var zgjedhja by remember { mutableStateOf<Set<String>?>(null) }
    var fshiZgjedhjen by remember { mutableStateOf(false) }
    var fleta by remember { mutableStateOf<android.net.Uri?>(null) } // fotoja e fletës për leximin me AI
    var excel by remember { mutableStateOf<String?>(null) } // "krejt" = e gjithë lista (me muajin), "zgjedhura" = vetëm të zgjedhurat
    var importi by remember { mutableStateOf(false) }
    var foto by remember { mutableStateOf(false) } // Hyrja 35: "Eksporto si foto"
    var pdf by remember { mutableStateOf(false) } // Hyrja 36: "Eksporto PDF" (për printim)
    var skedari by remember { mutableStateOf<site.stoku.vendas.Skedari?>(null) }
    var kuFleta by remember { mutableStateOf<android.net.Uri?>(null) } // "Ku do ta kontrollosh fletën?" (PC ose këtu)
    val (fotografo, ngaGaleria) = rememberFotoEFletes { if (mundDergoFletenNePc()) kuFleta = it else fleta = it }
    // Ballina: "Afat i ri" (me barkodin e skanuar, nëse ka) ose "PDF"
    val veprimi by site.stoku.vendas.MainActivity.veprimiIAfateve.collectAsState()
    LaunchedEffect(veprimi) {
        val v = veprimi ?: return@LaunchedEffect
        site.stoku.vendas.MainActivity.veprimiIAfateve.value = null
        when {
            v == "pdf" -> if (Llogaria.leja("eksportPdf")) pdf = true
            v.startsWith("kerko:") -> { kerkimi = v.removePrefix("kerko:"); filtri = "aktive"; muaji = "" } // v327: kërkimi kudo → furnizuesi
            // Ballina (pronari 28.11.2026: "kur e prek ne widget me dal qaty ku jan qato info"): filtri ose muaji që tregon numri i prekur
            v.startsWith("filtri:") -> { filtri = v.removePrefix("filtri:"); kerkimi = ""; muaji = ""; zgjedhja = null }
            v.startsWith("muaji:") -> { filtri = "aktive"; kerkimi = ""; muaji = v.removePrefix("muaji:"); zgjedhja = null }
            v.startsWith("i-ri") -> if (Llogaria.leja("afatetShto")) { skanuar = v.removePrefix("i-ri").removePrefix(":"); hapur = "" }
        }
    }
    LaunchedEffect(Unit) { Merchandiseri.pyetMarketinEPare() } // merchandiseri pa asnjë market: pyetet një herë
    if (!Llogaria.leja("afatet")) return
    // "Mbrapa" gjatë zgjedhjes e mbyll zgjedhjen (më parë dilte nga Afatet te Ballina dhe zgjedhja humbte)
    androidx.activity.compose.BackHandler(enabled = zgjedhja != null) { zgjedhja = null }

    val aktiviM by Merchandiseri.aktivi.collectAsState()
    val lejet by Llogaria.lejet.collectAsState()
    remember(aktiviM, lejet) { 0 }
    val kaM = Merchandiseri.kaMarkete()
    val idM = Merchandiseri.idAktiv()
    // Hyrja 102: listat llogariten vetëm kur ndryshojnë afatet, filtri, kërkimi, muaji ose dita (më parë në çdo rivizatim)
    val sotK = java.time.LocalDate.now().toEpochDay()
    val te = remember(g.afatet, idM, aktiviM) { Merchandiseri.afatetEMarketit(g.afatet) } // v241: afatet e marketit ku je ("Të gjitha marketet" = të gjitha)
    val nr = remember(te, sotK, muaji) { Afatet.numero(if (muaji.isEmpty()) te else te.filter { Afatet.celesiMuajit(it) == muaji }) } // me muajin e zgjedhur
    val numrat = mapOf("aktive" to nr.aktive, "skaduar" to nr.skaduar + nr.paDate, "afer" to nr.afer, "ok" to nr.ok, "hequr" to nr.hequr)
    fun eFiltruara(mu: String): List<Obj> {
        val k = kerkimi.trim().lowercase()
        return te.filter { a ->
            if (mu.isNotEmpty() && Afatet.celesiMuajit(a) != mu) return@filter false
            val st = Afatet.statusi(a)
            when (filtri) {
                "aktive" -> if (st == "hequr") return@filter false
                "skaduar" -> if (st != "skaduar" && st != "pa-date") return@filter false
                else -> if (st != filtri) return@filter false
            }
            if (k.isNotEmpty()) {
                val t = ((a["emri"] as? String).orEmpty() + " " + jsString(a["barkodi"] ?: "") + " " + (a["furnizuesi"] as? String).orEmpty()).lowercase()
                if (!t.contains(k)) return@filter false
            }
            true
        }.sortedWith { a, b -> Afatet.krahaso(a, b) }
    }
    val lista = remember(te, filtri, kerkimi, muaji, sotK) { eFiltruara(muaji) }
    val muajtBaze = remember(te, filtri, kerkimi, sotK) { Afatet.muajtELista(eFiltruara("")) }
    val muajt = muajtBaze.toMutableList()
    if (muaji.isNotEmpty() && muajt.none { it.celes == muaji }) muajt.add(Afatet.Muaji(muaji, 0, Afatet.emriMuajit(muaji)))
    val paFurnizues = Llogaria.eshteMerchandiser()

    // Hyrja 138: koka (ideja 7), shih KokaEAfateve.kt
    val rreshqitja = androidx.compose.foundation.lazy.rememberLazyListState()
    val koka = rememberKokaEAfateve(rreshqitja)
    val fusha = androidx.compose.runtime.rememberCoroutineScope()
    val dendesia = androidx.compose.ui.platform.LocalDensity.current.density
    var filtriHapur by remember { mutableStateOf(false) }
    /** Filtri ose kërkimi i ri: me kokën e vogël lista nis nga i pari */
    fun siper() { if (koka.vogel) { koka.mbaj = true; fusha.launch { rreshqitja.scrollToItem(1) } } }
    var eksportoHapur by remember { mutableStateOf(false) }
    val ai = Llogaria.leja("afatetAI")
    val shto = Llogaria.leja("afatetShto")
    val lejaImp = Llogaria.leja("afatetImporto")
    val lejaEks = Llogaria.leja("eksportExcel")
    val lejaPdf = Llogaria.leja("eksportPdf")
    val kaEks = lejaEks || lejaPdf
    val kaExcel = lejaImp || kaEks // menyja "Excel" s'ka kuptim pa asnjë nga këto
    // v290 (pronari): "Shto" hap direkt skanimin; pas barkodit del "Afat i ri" me të. PDA, pa leje për kamerën ose pa
    // lejen e telefonit për kamerën ende: dritarja direkt (aty butoni i skanimit e kërkon lejen), si më parë
    fun shtoAfat() {
        val kaKamere = !site.stoku.vendas.Opsionet.pda.value && Llogaria.leja("kamera") &&
            androidx.core.content.ContextCompat.checkSelfPermission(kontekstiShto, android.Manifest.permission.CAMERA) == android.content.pm.PackageManager.PERMISSION_GRANTED
        if (kaKamere) skano { b -> skanuar = b; hapur = "" } else hapur = ""
    }

    Box(Modifier.fillMaxSize()) {
      Column(Modifier.fillMaxSize()) {
        TitulliIAfateve(koka, listOfNotNull(
            if (lejaImp) VeprimIVogel("Importo", Ik.Importo) { importi = true } else null,
            if (kaEks) VeprimIVogel("Eksporto", Ik.Eksporto) { eksportoHapur = true } else null,
            if (shto) VeprimIVogel("Shto afat", Ik.ShtoBarkod) { shtoAfat() } else null,
            if (ai) VeprimIVogel("Fotografo fletën", Ik.Kamera, kryesor = true) { fotografo() } else null
        ))
        Box(Modifier.weight(1f).fillMaxWidth().clipToBounds().onSizeChanged { koka.listaL = it.height / dendesia }) {
        LazyColumn(Modifier.fillMaxSize(), rreshqitja, contentPadding = PaddingValues(start = 20.dp, end = 20.dp, bottom = 24.dp + koka.vendiBosh(lista.size).dp)) {
            item {
              Column {
                Hapesire(16.dp)
                CipiIMarketit(Modifier.padding(bottom = 12.dp))
                // Si .sb-actions te web-i: majtas "Fotografo fletën", djathtas "Shto" dhe poshtë tij "Importo" / "Eksporto"
                if (ai || shto || kaExcel) {
                    // key: rreshti ndërtohet nga e para kur ndryshon koka (përshkrimet për lexuesin e ekranit shtohen dhe hiqen bashkë me të)
                    androidx.compose.runtime.key(koka.vogel) {
                    Row(Modifier.fillMaxWidth().vendiIVeprimeve(koka, dendesia), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        // Karta kryesore: "Fotografo fletën" (afatet lexohen me AI) + galeria; pa këtë leje: "Afat i ri"
                        if (ai || shto) Column(Modifier.weight(1.4f).zbehet(koka) { koka.zbehjaEButonave() }.heightIn(min = 140.dp).shadow(14.dp, RoundedCornerShape(22.dp), spotColor = if (n.erret) Color.Black else n.accent, ambientColor = if (n.erret) Color.Black else n.accent)
                            .clip(RoundedCornerShape(22.dp)).background(n.accent).clickable { if (ai) fotografo() else hapur = "" }.padding(16.dp)) {
                            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.Top) {
                                Box(Modifier.size(40.dp).clip(RoundedCornerShape(12.dp)).border(1.5.dp, Color(0x80FFFFFF), RoundedCornerShape(12.dp)), contentAlignment = Alignment.Center) {
                                    Icon(if (ai) Ik.Kamera else Ik.Plus, null, Modifier.size(22.dp), tint = Color.White)
                                }
                                Spacer(Modifier.weight(1f))
                                if (ai) Box(Modifier.size(40.dp).clip(RoundedCornerShape(12.dp)).background(Color(0x29FFFFFF)).clickable { ngaGaleria() },
                                    contentAlignment = Alignment.Center) { Icon(Ik.Foto, "Zgjidh foto nga galeria", Modifier.size(20.dp), tint = Color.White) }
                            }
                            Spacer(Modifier.weight(1f))
                            Text(if (ai) "Fotografo fletën" else "Afat i ri", style = tx(17, 700, Color.White))
                            Text(if (ai) "Afatet lexohen nga foto automatikisht" else "Skano barkodin ose shkruaje, pastaj zgjidh datën", style = tx(12, 400, Color(0xD9FFFFFF)))
                        }
                        // v277 (Hyrja 38, ideja 10 "B"): "Shto" me kornizë blu; poshtë "Importo" dhe "Eksporto" pranë njëri-tjetrit
                        if (shto || kaExcel) Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            if (shto) Box(Modifier.zbehet(koka) { koka.zbehjaEButonave() }) { ButoniShto { shtoAfat() } }
                            if (kaExcel) Row(Modifier.fillMaxWidth().zbehet(koka) { koka.zbehjaEButonave() }, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                if (lejaImp) ButoniKatror("Importo", Ik.Importo, Modifier.weight(1f)) { importi = true }
                                if (kaEks) ButoniKatror("Eksporto", Ik.Eksporto, Modifier.weight(1f)) { eksportoHapur = true }
                            }
                        }
                    }
                    }
                    Hapesire(6.dp)
                } else androidx.compose.runtime.SideEffect { koka.paVeprime() }
              }
            }
            // Vendi i kërkimit (KerkimiINgjitur, mbi listë): fusha s'rri brenda listës, se LazyColumn me fushë me fokus te rreshti i ngjitur rrëzohej
            item(key = "filtrat") { Spacer(Modifier.height(koka.kerkimiL.dp)) }
            item(key = "muajt") {
              Column {
                if (lista.isEmpty()) {
                    val (titulli, teksti) = when {
                        te.isEmpty() && idM != null -> "S'ka ende afate te ky market" to "Fotografo fletën ose shtoji me \"Shto\": ruhen te " + Merchandiseri.emri(idM) + "."
                        te.isEmpty() -> "S'ka ende asnjë afat" to "Fotografo fletën ku janë shkruar afatet, ose shtoji me \"Shto\"."
                        kerkimi.isNotBlank() -> "Asgjë s'u gjet" to "Provo një kërkim tjetër."
                        filtri == "skaduar" -> "Asnjë produkt i skaduar" to ""
                        filtri == "afer" -> "Asnjë produkt afër skadimit" to "Asgjë nuk skadon brenda 30 ditëve."
                        filtri == "hequr" -> "Asnjë produkt i hequr ende" to ""
                        filtri == "ok" -> "Asnjë" to ""
                        else -> "Asnjë afat aktiv" to ""
                    }
                    Column(Modifier.fillMaxWidth().padding(vertical = 32.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(titulli, style = tx(16, 700, n.ink))
                        if (teksti.isNotEmpty()) Text(teksti, style = tx(14, 400, n.muted), textAlign = TextAlign.Center, modifier = Modifier.padding(top = 4.dp))
                    }
                }
              }
            }
            if (kaM && idM == null) {
                // v248: merchandiseri te "Të gjitha marketet": secili market me afatet e veta
                Marketet.grupo(lista, Merchandiseri.marketet()).forEach { gr ->
                    item(key = "m:" + gr.id) { TitulliIMarketit((gr.id.ifEmpty { null }?.let { gr.emri } ?: "Pa market") + " · " + gr.afatet.size) }
                    items(gr.afatet, key = { "a:" + it["id"] }) { a -> KartaEAfatit(a, zgjedhja, paFurnizues, { hapur = a["id"] as String }, { zgjedhja = ndryshoZgjedhjen(zgjedhja, a["id"] as String) }) }
                }
            } else if (filtri == "afer" && !paFurnizues) {
                // Hyrja 142: jo toSortedMap (dy furnizues që renditja i quan të barabartë bëheshin një dhe afatet e njërit zhdukeshin nga lista)
                lista.groupBy { (it["furnizuesi"] as? String).orEmpty() }.entries
                    .sortedWith { (a, _), (b, _) -> if (a == b) 0 else if (a.isEmpty()) 1 else if (b.isEmpty()) -1 else Afatet.KOLATORI.compare(a, b) }
                    .forEach { (f, l) ->
                        item(key = "g:$f") { Text(f.ifEmpty { "Pa furnizues" } + " · " + l.size, style = tx(13, 700, n.ink3), modifier = Modifier.padding(top = 6.dp, bottom = 8.dp)) }
                        items(l, key = { "a:" + it["id"] }) { a -> KartaEAfatit(a, zgjedhja, paFurnizues, { hapur = a["id"] as String }, { zgjedhja = ndryshoZgjedhjen(zgjedhja, a["id"] as String) }) }
                    }
            } else items(lista, key = { "a:" + it["id"] }) { a ->
                KartaEAfatit(a, zgjedhja, paFurnizues, { hapur = a["id"] as String }, { zgjedhja = ndryshoZgjedhjen(zgjedhja, a["id"] as String) })
            }
        }
        // Hyrja 139 (pronari, ideja 5): kërkimi me filtrin brenda ngjitet nën titull; të zgjedhurit dalin poshtë tij dhe hiqen me ×
        KerkimiINgjitur(koka, rreshqitja) {
            Fusha(kerkimi, { kerkimi = it; siper() }, Modifier.fillMaxWidth(), "Kërko emër, barkod ose furnizues", ikona = Ik.Kerko,
                djathtas = { ButoniIFiltrit(filtri != "aktive" || muaji.isNotEmpty()) { filtriHapur = true } })
            TeZgjedhurit(filtri, numrat[filtri] ?: 0, muaji, { filtri = "aktive"; zgjedhja = null; siper() }, { muaji = ""; siper() })
        }
        }
      }
        // Shiriti i zgjedhjes (mbaj gishtin te një afat)
        zgjedhja?.let { z ->
            Row(Modifier.align(Alignment.BottomCenter).padding(16.dp).fillMaxWidth().shadow(10.dp, RoundedCornerShape(18.dp)).clip(RoundedCornerShape(18.dp))
                .background(n.invBg).padding(horizontal = 14.dp, vertical = 10.dp), verticalAlignment = Alignment.CenterVertically) {
                Icon(Ik.X, "Anulo", Modifier.size(32.dp).clip(CircleShape).clickable { zgjedhja = null }.padding(6.dp), tint = n.invFg)
                Text(if (z.size == 1) "1 e zgjedhur" else "${z.size} të zgjedhura", style = tx(14, 600, n.invFg), modifier = Modifier.weight(1f).padding(start = 6.dp))
                // "Zgjidh të gjitha" (sërish = asnjë), si afZgjTeGjitha te web-i
                val idsLista = lista.mapNotNull { it["id"] as? String }
                Icon(Ik.Kontroll, "Zgjidh të gjitha", Modifier.size(36.dp).clip(CircleShape).clickable {
                    zgjedhja = if (idsLista.isNotEmpty() && idsLista.all { z.contains(it) }) emptySet() else idsLista.toSet()
                }.padding(8.dp), tint = n.invFg)
                if (Llogaria.leja("eksportExcel")) Row(Modifier.clip(RoundedCornerShape(10.dp)).clickable { if (z.isNotEmpty()) excel = "zgjedhura" }.padding(8.dp),
                    verticalAlignment = Alignment.CenterVertically) {
                    Icon(Ik.Excel, null, Modifier.size(18.dp), tint = n.invFg); Spacer(Modifier.width(6.dp)); Text("Excel", style = tx(14, 600, n.invFg))
                }
                if (Llogaria.leja("afatetFshi")) Row(Modifier.clip(RoundedCornerShape(10.dp)).clickable { if (z.isNotEmpty()) fshiZgjedhjen = true }.padding(8.dp), verticalAlignment = Alignment.CenterVertically) {
                    Icon(Ik.Kosh, null, Modifier.size(18.dp), tint = n.exp); Spacer(Modifier.width(6.dp)); Text("Fshi", style = tx(14, 600, n.exp))
                }
            }
        }
    }

    hapur?.let { id -> AfatiFlete(id.ifEmpty { null }, skanuar.also { skanuar = "" }, skano) { hapur = null } }
    kuFleta?.let { u -> KuFletaDritarja(u, stok = false, mbyll = { kuFleta = null }) { fleta = u } }
    fleta?.let { u -> FletaEkrani(u, mbyll = { fleta = null }) { f -> filtri = f; muaji = ""; zgjedhja = null } }
    excel?.let { lloji ->
        val zgj = if (lloji == "zgjedhura") zgjedhja.orEmpty().let { z -> te.filter { a -> (a["id"] as? String)?.let { z.contains(it) } == true } } else null
        AfatetExcelFlete(zgj, { mu -> eFiltruara(mu) }, muaji, filtri, mbyll = { excel = null }) { sk -> skedari = sk }
    }
    if (filtriHapur) FiltriFlete(filtri, numrat, muaji, muajt, muajtBaze.sumOf { it.n }, lista.size, { filtri = it; zgjedhja = null; siper() }, { muaji = it; siper() }) { filtriHapur = false }
    if (eksportoHapur) EksportoFlete(lejaEks, lejaPdf, { eksportoHapur = false },
        { if (te.isEmpty()) Toast.trego("S'ka afate për eksport.") else excel = "krejt" },
        { if (te.isEmpty()) Toast.trego("S'ka afate për eksport.") else pdf = true },
        { if (te.none { Afatet.statusi(it) != "hequr" }) Toast.trego("S'ka afate për eksport.") else foto = true })
    if (foto) AfatetFotoFlete(te) { foto = false }
    if (pdf) AfatetPdfFlete(te, mbyll = { pdf = false }) { sk -> skedari = sk }
    if (importi) ImportiAfateveFlete(mbyll = { importi = false }) { filtri = "aktive"; muaji = ""; zgjedhja = null }
    skedari?.let { sk -> SkedariFlete(sk) { skedari = null } }
    if (fshiZgjedhjen) {
        val ids = zgjedhja.orEmpty()
        Konfirmo(if (ids.size == 1) "Të fshihet 1 afat?" else "Të fshihen ${ids.size} afate?",
            "Fshihen nga të gjitha pajisjet. Nëse produktet thjesht u hoqën nga rafti, përdor \"U hoq nga rafti\" (mbeten si histori).", "Fshi",
            mbyll = { fshiZgjedhjen = false }) {
            if (Llogaria.leja("afatetFshi")) {
                Dyqani.fshijAfatet(ids)
                Toast.trego(if (ids.size == 1) "U fshi 1 afat." else "U fshinë ${ids.size} afate.")
                zgjedhja = null
            }
        }
    }
}

private var skanuar = "" // barkodi i skanuar para hapjes së "Afat i ri"

private fun ndryshoZgjedhjen(z: Set<String>?, id: String): Set<String>? =
    (z ?: emptySet()).let { if (id in it) it - id else it + id }.ifEmpty { null }

/** v277 (pronari, ideja 10 "B"; v278: pa kornizën blu, njësoj si "Importo" / "Eksporto"): "Shto" me ikonën e barkodit (19 dp, sa ikonat e "Importo" / "Eksporto"), si #afShto te web-i */
@Composable
private fun ButoniShto(onClick: () -> Unit) {
    val n = N
    Row(Modifier.fillMaxWidth().height(65.dp).clip(RoundedCornerShape(18.dp)).border(1.5.dp, n.line, RoundedCornerShape(18.dp)).clickable(onClick = onClick)
        .semantics(mergeDescendants = true) { contentDescription = site.stoku.vendas.ui.Gjuha.t("Shto afat"); role = androidx.compose.ui.semantics.Role.Button },
        horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically) {
        Icon(Ik.ShtoBarkod, null, Modifier.size(19.dp), tint = n.ink)
        Spacer(Modifier.width(8.dp))
        Text("Shto", style = tx(15, 600, n.ink))
    }
}

/** "Importo" / "Eksporto": kornizë e hollë, pa sfond, ikona 19 dp sipër tekstit (si .sb-action-kv te web-i) */
@Composable
private fun ButoniKatror(teksti: String, ikona: androidx.compose.ui.graphics.vector.ImageVector, modifier: Modifier, onClick: () -> Unit) {
    val n = N
    Column(modifier.height(65.dp).clip(RoundedCornerShape(16.dp)).border(1.5.dp, n.line, RoundedCornerShape(16.dp)).clickable(onClick = onClick)
        .semantics(mergeDescendants = true) { contentDescription = site.stoku.vendas.ui.Gjuha.t(teksti); role = androidx.compose.ui.semantics.Role.Button },
        horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
        Icon(ikona, null, Modifier.size(19.dp), tint = n.ink)
        Spacer(Modifier.height(5.dp))
        Text(teksti, style = tx(12, 600, n.ink), maxLines = 1)
    }
}

/** "Eksporto" (si #afExcel te web-i). Hyrja 81 (pronari: "dritaret te afatet importo exporto sjan te njejta bone ... sikur importo"):
 *  hap një dritare nga poshtë si "Importo" (titull, tekst dhe opsionet si rreshta me ikonë), jo më menynë e vogël */
@Composable
private fun EksportoFlete(lejaEks: Boolean, lejaPdf: Boolean, mbyll: () -> Unit, eksporto: () -> Unit, pdf: () -> Unit, foto: () -> Unit) {
    val n = N
    Flete(mbyll) {
        Text("Eksporto afatet", style = tx(22, 700, n.ink, -0.02))
        Text("Zgjidh si do t'i nxjerrësh afatet.", style = tx(14, 400, n.muted))
        val ops = listOfNotNull(
            if (lejaEks) listOf("Excel", "Tabelë .xlsx me kolonat që zgjedh", "gjelber", Ik.ExcelFleta, eksporto) else null,
            if (lejaPdf) listOf("PDF për printim", "Lista e afateve në fletë A4", "kuqe", Ik.Pdf, pdf) else null,
            if (lejaEks) listOf("Si foto", "Një foto për secilin furnizues, për Viber ose WhatsApp", "blu", Ik.Foto, foto) else null
        )
        Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(18.dp)).border(1.dp, n.line, RoundedCornerShape(18.dp))) {
            ops.forEachIndexed { i, o ->
                @Suppress("UNCHECKED_CAST") val f = o[4] as () -> Unit
                val (bg, fg) = n.ikonat[o[2] as String] ?: (n.surface2 to n.ink3)
                if (i > 0) Box(Modifier.fillMaxWidth().height(1.dp).background(n.line2))
                Row(Modifier.fillMaxWidth().heightIn(min = 64.dp).clickable { mbyll(); f() }.padding(horizontal = 14.dp, vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.size(36.dp).clip(RoundedCornerShape(11.dp)).background(bg), contentAlignment = Alignment.Center) {
                        Icon(o[3] as androidx.compose.ui.graphics.vector.ImageVector, null, Modifier.size(19.dp), tint = fg)
                    }
                    Spacer(Modifier.width(12.dp))
                    Column(Modifier.weight(1f)) {
                        Text(o[0] as String, style = tx(15, 600, n.ink))
                        Text(o[1] as String, style = tx(12, 400, n.muted), modifier = Modifier.padding(top = 1.dp))
                    }
                    Icon(Ik.Perpara, null, Modifier.size(18.dp), tint = n.faint)
                }
            }
        }
        Buton("Anulo", mbyll, Modifier.fillMaxWidth(), lloji = "tekst")
    }
}

@Composable
fun Cip(teksti: String, numri: String?, aktiv: Boolean, onClick: () -> Unit) {
    val n = N
    Row(Modifier.height(36.dp).clip(RoundedCornerShape(18.dp)).background(if (aktiv) n.invBg else n.surface)
        .border(if (aktiv) 0.dp else 1.dp, if (aktiv) Color.Transparent else n.line, RoundedCornerShape(18.dp)).clickable(onClick = onClick).padding(horizontal = 14.dp),
        verticalAlignment = Alignment.CenterVertically) {
        Text(teksti, style = tx(13, 600, if (aktiv) n.invFg else n.ink2))
        if (numri != null) { Spacer(Modifier.width(7.dp)); Text(numri, style = tx(11, 600, (if (aktiv) n.invFg else n.ink2).copy(alpha = 0.7f))) }
    }
}

/** Kutia e ditëve (sb-days): numri i madh + teksti i vogël */
@Composable
internal fun KutiaEDiteve(st: String, d: Int?) {
    val n = N
    val (madh, vogel, lloji) = when {
        st == "hequr" -> Triple("✓", "hequr", "rem")
        d == null -> Triple("–", "pa datë", "exp")
        d < 0 -> Triple((-d).toString(), "ditë më parë", "exp")
        d == 0 -> Triple("Sot", "skadon", "exp")
        d >= 60 -> Triple(Math.round(d / 30.0).toString(), "muaj", "ok")
        else -> Triple(d.toString(), "ditë", if (st == "afer") "near" else "ok")
    }
    val (sf, ng) = when (lloji) { "exp" -> n.expTint to n.exp; "near" -> n.nearTint to n.near; "rem" -> n.remTint to n.rem; else -> n.okTint to n.ok }
    Column(Modifier.size(52.dp).clip(RoundedCornerShape(14.dp)).background(sf), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
        // "Today" (anglisht) s'nxë me 19 në kutinë 52 dp: më e vogël, në një rresht
        Text(madh, style = tx(if (Gjuha.en && madh == "Sot") 14 else 19, 700, ng), maxLines = 1, softWrap = false)
        Text(vogel, style = txF(9.5f, 600, ng), textAlign = TextAlign.Center, lineHeight = androidx.compose.ui.unit.TextUnit.Unspecified, maxLines = 2,
            modifier = Modifier.padding(top = 3.dp, start = 2.dp, end = 2.dp))
    }
}

@OptIn(ExperimentalFoundationApi::class)
@Composable
private fun KartaEAfatit(a: Obj, zgjedhja: Set<String>?, paFurnizues: Boolean, hap: () -> Unit, zgjidh: () -> Unit) {
    val n = N
    val st = Afatet.statusi(a)
    val d = Afatet.ditetDeri(a["data"])
    val (sfondi, vija, mesazhi) = when (st) {
        "skaduar", "pa-date" -> Triple(n.cardExp, n.cardExpLine, n.exp)
        "afer" -> Triple(n.cardNear, n.cardNearLine, n.near)
        "ok" -> Triple(n.cardOk, n.cardOkLine, n.ok)
        else -> Triple(n.cardRem, n.cardRemLine, n.rem)
    }
    val zgjedhur = (a["id"] as? String)?.let { zgjedhja?.contains(it) } == true
    Row(Modifier.fillMaxWidth().padding(bottom = 9.dp).clip(RoundedCornerShape(18.dp)).background(sfondi)
        .border(if (zgjedhur) 2.dp else 1.dp, if (zgjedhur) n.accent else vija, RoundedCornerShape(18.dp))
        .combinedClickable(onClick = { if (zgjedhja != null) zgjidh() else hap() }, onLongClick = zgjidh).padding(14.dp),
        horizontalArrangement = Arrangement.spacedBy(14.dp)) {
        KutiaEDiteve(st, d)
        Column(Modifier.weight(1f)) {
            Text((a["emri"] as? String)?.ifEmpty { null } ?: barkodiTekst(a).ifEmpty { null } ?: "(pa emër)", style = tx(15, 600, n.ink))
            // v248: merchandiseri: te çdo afat shihet marketi ku ndodhet
            if (Merchandiseri.kaMarkete()) {
                val mk = a["m"] as? String
                ShenjaEMarketit(if (mk != null && Marketet.sipasId(Merchandiseri.marketet(), mk) != null) Merchandiseri.emri(mk) else "Pa market", Modifier.padding(top = 4.dp))
            }
            val nen = listOf(if (paFurnizues) "" else (a["furnizuesi"] as? String).orEmpty(), Afatet.sasiaTekst(a), if ((a["data"] as? String).orEmpty().isNotEmpty()) Afatet.formato(a["data"]) else "")
                .filter { it.isNotEmpty() }.joinToString(" · ")
            if (nen.isNotEmpty()) Text(nen, style = tx(12, 400, n.muted), modifier = Modifier.padding(top = 3.dp))
            if ((a["emri"] as? String).orEmpty().isNotEmpty() && barkodiTekst(a).isNotEmpty())
                Text(barkodiTekst(a), style = txNum(11.5f, n.faint), modifier = Modifier.padding(top = 2.dp))
            Text(Afatet.pershkrimi(a), style = tx(12, 600, mesazhi), modifier = Modifier.padding(top = 4.dp))
            if (Llogaria.leja("afatetNdrysho") && (st == "skaduar" || st == "hequr")) {
                val ng = if (st == "skaduar") n.exp else n.rem
                Row(Modifier.padding(top = 8.dp).clip(RoundedCornerShape(10.dp)).border(1.5.dp, ng, RoundedCornerShape(10.dp))
                    .clickable { if (st == "skaduar") shenoHequr(a) else riktheAktiv(a) }.padding(horizontal = 11.dp, vertical = 6.dp),
                    verticalAlignment = Alignment.CenterVertically) {
                    Icon(if (st == "skaduar") Ik.Kontroll else Ik.Rikthe, null, Modifier.size(15.dp), tint = ng)
                    Spacer(Modifier.width(6.dp))
                    Text(if (st == "skaduar") "U hoq nga rafti" else "Rikthe si aktiv", style = tx(13, 700, ng))
                }
            }
        }
    }
}

/** Barkodi i afatit si tekst: edhe kur një afat i vjetër e ka të ruajtur si numër (web-i e kthen në tekst; këtu fusha dilte bosh dhe ruajtja e fshinte) */
fun barkodiTekst(a: Obj?): String { val b = a?.get("barkodi"); return if (b == null) "" else jsString(b) }

fun shenoHequr(a: Obj) {
    if (!Llogaria.leja("afatetNdrysho")) return
    Dyqani.perditesoAfatin(a["id"] as String, mapOf("statusi" to "hequr", "hequrSe" to System.currentTimeMillis(), "hequrNga" to (Llogaria.perdoruesi.value?.emri ?: "")))
    Toast.trego("\"" + ((a["emri"] as? String)?.ifEmpty { null } ?: jsString(a["barkodi"])) + "\" u shënua si i hequr nga rafti.")
    Grupi.ngjarjeAfati("hequr", a) // aktiviteti i grupit: kush çfarë hoqi
}

fun riktheAktiv(a: Obj) {
    if (!Llogaria.leja("afatetNdrysho")) return
    Dyqani.perditesoAfatin(a["id"] as String, mapOf("statusi" to "aktiv", "hequrSe" to 0L))
    Grupi.ngjarjeAfati("rikthyer", a)
}

// ---------------- Dritarja: shto / ndrysho një afat ----------------
@OptIn(ExperimentalFoundationApi::class)
@Composable
fun AfatiFlete(id: String?, barkodiISkanuar: String, skano: ((String) -> Unit) -> Unit, mbyll: () -> Unit) {
    val n = N
    val a = remember(id) { id?.let { Dyqani.afati(it) } }
    if (a == null && !Llogaria.leja("afatetShto")) { LaunchedEffect(Unit) { mbyll() }; return }
    val vetemLexim = a != null && !Llogaria.leja("afatetNdrysho")
    val paFurnizues = Llogaria.eshteMerchandiser()
    val pda by site.stoku.vendas.Opsionet.pda.collectAsState()
    var barkodi by remember { mutableStateOf(if (a != null) barkodiTekst(a) else barkodiISkanuar) }
    var emri by remember { mutableStateOf((a?.get("emri") as? String) ?: Dyqani.emriNgaBarkodi(barkodiISkanuar)) }
    var data by remember { mutableStateOf(Afatet.formatoPerFushe(a?.get("data"))) }
    var sasia by remember { mutableStateOf(a?.get("sasia")?.takeIf { it != "" }?.let { jsString(it) } ?: "") }
    var furn by remember { mutableStateOf((a?.get("furnizuesi") as? String) ?: if (a == null) Dyqani.furnizuesiNgaBarkodi(barkodiISkanuar) else "") }
    var fshi by remember { mutableStateOf(false) }
    var sugjerimet by remember { mutableStateOf(false) }
    // Hyrja 59 (web v297): "Afat për një koleg" (vetëm te "Afat i ri")
    var perKolegun by remember { mutableStateOf<Obj?>(null) }
    var zgjedhKolegun by remember { mutableStateOf(false) }
    var dukeDerguar by remember { mutableStateOf(false) }
    val anetaretG by Grupi.anetaret.collectAsState()
    val mundKoleg0 = remember(anetaretG) { Grupi.mundAfatPerKoleg() }
    val mundKoleg = a == null && !vetemLexim && mundKoleg0
    val scopeA = androidx.compose.runtime.rememberCoroutineScope()
    // v241: marketi (vetëm kur ka markete); afati i ri merr marketin ku je
    val kaM = Merchandiseri.kaMarkete()
    var mk by remember { mutableStateOf(if (a != null) (a["m"] as? String)?.takeIf { Marketet.sipasId(Merchandiseri.marketet(), it) != null } else Merchandiseri.idAktiv()) }
    val fEmri = remember { FocusRequester() }
    val fData = remember { FocusRequester() }
    val fSasia = remember { FocusRequester() }
    val fBarkodi = remember { FocusRequester() }

    fun plotesoNgaBarkodi() {
        val b = barkodi.trim()
        if (emri.isBlank()) emri = Dyqani.emriNgaBarkodi(b)
        if (furn.isBlank()) furn = Dyqani.furnizuesiNgaBarkodi(b)
    }

    fun ruaj() {
        if (vetemLexim) { mbyll(); return }
        if (!Llogaria.leja(if (a != null) "afatetNdrysho" else "afatetShto")) return
        val b = barkodi.trim().replace(Regex("\\s+"), "")
        val em = emri.trim()
        val iso = Afatet.lexoDatenEFushes(data) ?: ""
        val st = sasia.trim()
        val s = Afatet.lexoSasine(st)
        if (st.isNotEmpty() && s == "") { Toast.trego("Sasia duhet të jetë numër i plotë (p.sh. 12)."); return }
        if (b.isEmpty() && em.isEmpty()) { Toast.trego("Shkruaj barkodin ose emrin e produktit."); fBarkodi.requestFocus(); return }
        if (iso.isEmpty()) { Toast.trego(Afatet.gabimiIDates(data).ifEmpty { "Shkruaj datën e skadimit, p.sh. 31-12-26." }); fData.requestFocus(); return }
        val koleg = if (a == null) perKolegun else null
        if (kaM && a == null && mk == null && koleg == null) { Toast.trego("Zgjidh marketin ku është ky produkt."); return }
        val afPara = id?.let { Dyqani.afati(it) }
        val furnPara = (afPara?.get("furnizuesi") as? String).orEmpty()
        val f = if (paFurnizues) furnPara else furn.trim()
        // Herën tjetër ky barkod plotëson vetë emrin dhe furnizuesin; furnizuesi i ri pret kontrollin (v212, v214)
        site.stoku.vendas.Regjistri.mesoNgaPerdoruesi(b, em, f)
        if (f.isNotEmpty() && f != furnPara) site.stoku.vendas.Regjistri.regjistroFurnizuesinERi(f)
        if (koleg != null) {
            if (dukeDerguar) return
            val ke = (koleg["emri"] as? String).orEmpty()
            dukeDerguar = true
            scopeA.launch {
                val r = Grupi.dergoAfatKolegut(koleg["uid"] as String, obj("barkodi" to b, "emri" to em, "data" to iso, "sasia" to s, "furnizuesi" to f))
                dukeDerguar = false
                if (r == null) { Toast.trego("Afati iu dërgua $ke. Hyn te lista e $ke pasi ta pranojë.", 4500); mbyll() }
                else Toast.trego(if (r == "anetari") "$ke s'është më në grup." else "Afati s'u dërgua. Kontrollo internetin dhe provo sërish.", 4500)
            }
            return
        }
        val tani = System.currentTimeMillis()
        if (id != null && afPara != null) {
            Dyqani.perditesoAfatin(id, mapOf("barkodi" to b, "emri" to em, "data" to iso, "sasia" to s, "furnizuesi" to f) + (if (kaM) mapOf("m" to (mk ?: "")) else emptyMap()))
            Toast.trego("Afati u ruajt.")
        } else {
            // Hyrja 57 (pronari): afati i njëjtë (barkodi + data, + marketi) ekziston: copat i shtohen atij, s'krijohet rresht i ri
            val ekz = if (id == null) Afatet.afatiINjejte(Dyqani.g.afatet, b, iso, mk, kaM) else null
            if (ekz != null) {
                val sRe = Afatet.sasiaEBashkuar(ekz["sasia"], s)
                val ndr = mutableMapOf<String, Any?>("sasia" to sRe)
                if ((ekz["emri"] as? String).isNullOrEmpty() && em.isNotEmpty()) ndr["emri"] = em
                if ((ekz["furnizuesi"] as? String).isNullOrEmpty() && f.isNotEmpty()) ndr["furnizuesi"] = f
                Dyqani.perditesoAfatin(ekz["id"] as String, ndr)
                Toast.trego(if (s == "") "Ky afat ekziston tashmë (" + Afatet.formato(iso) + "). S'u krijua rresht i ri."
                    else "U shtuan " + jsString(s) + " copë te afati i " + Afatet.formato(iso) + (if (sRe != "") " (gjithsej " + jsString(sRe) + " copë)." else "."), 4500)
                mbyll()
                return
            }
            val idIRi = Afatet.idERe()
            Dyqani.shtoAfatin(obj("id" to idIRi, "barkodi" to b, "emri" to em, "data" to iso, "sasia" to s, "furnizuesi" to f,
                "statusi" to "aktiv", "krijuarSe" to tani, "ndryshuarSe" to tani, "krijuarNga" to (Llogaria.perdoruesi.value?.emri ?: "")).also { o -> if (kaM && mk != null) o["m"] = mk })
            Toast.trego(if (id != null) "Ky afat u fshi nga një pajisje tjetër ndërkohë. U ruajt si afat i ri." else "Afati u ruajt.", if (id != null) 4500 else 2600)
            Grupi.afateTeReja(1, false, listOf(idIRi))
        }
        mbyll()
    }

    Flete(mbyll) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(if (a != null) ((a["emri"] as? String)?.ifEmpty { null } ?: barkodiTekst(a).ifEmpty { null } ?: "Afati") else "Afat i ri",
                style = tx(26, 700, n.ink, -0.02), modifier = Modifier.weight(1f), maxLines = 2, overflow = TextOverflow.Ellipsis)
            Text(if (vetemLexim) "Mbyll" else "Anulo", style = tx(15, 500, n.muted), modifier = Modifier.clip(RoundedCornerShape(8.dp)).clickable(onClick = mbyll).padding(6.dp))
        }
        perKolegun?.let { k -> ShiritiPerKolegun(k, ndrysho = { zgjedhKolegun = true }, hiq = { perKolegun = null }) }
        if (a != null) {
            val st = Afatet.statusi(a)
            val (sf, ng) = when (st) { "skaduar", "pa-date" -> n.expTint to n.expInk; "afer" -> n.nearTint to n.nearInk; "ok" -> n.okTint to n.okInk; else -> n.remTint to n.ink3 }
            Text(Afatet.pershkrimi(a) + ((a["krijuarNga"] as? String)?.takeIf { it.isNotEmpty() }?.let { "\nShtuar nga: " + Emrat.emri(it) } ?: ""),
                style = tx(14, 600, ng), modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(sf).padding(12.dp))
            if (!vetemLexim && (st == "skaduar" || st == "hequr")) Buton(if (st == "skaduar") "U hoq nga rafti" else "Rikthe si aktiv",
                { mbyll(); if (st == "skaduar") shenoHequr(a) else riktheAktiv(a) }, Modifier.fillMaxWidth(), lloji = "dyte",
                ikona = if (st == "skaduar") Ik.Kontroll else Ik.Rikthe)
        }
        // Barkodi + emri (karta e errët si te web-i); PDA: pa kamerë, barkodi vjen nga skaneri i PDA-së
        Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(22.dp)).background(n.hero).padding(start = 18.dp, end = 12.dp, top = 12.dp, bottom = 14.dp)) {
            if (pda && a == null) Row(Modifier.padding(bottom = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                Box(Modifier.size(8.dp).clip(androidx.compose.foundation.shape.CircleShape).background(n.okDot))
                Spacer(Modifier.width(8.dp))
                Text("Skano barkodin me skanerin e PDA-së.", style = tx(12, 400, n.heroMuted))
            }
            Row(verticalAlignment = Alignment.CenterVertically) {
                Fusha(barkodi, { barkodi = it }, Modifier.weight(1f), "Barkodi", tastiera = KeyboardType.Ascii, fokusi = fBarkodi, vetemLexim = vetemLexim,
                    stili = txNum(18f, pesha = 500), sfondi = Color.Transparent, ngjyraTekstit = Color.White, paVije = true,
                    veprimi = ImeAction.Next, kurVeprim = { plotesoNgaBarkodi(); fEmri.requestFocus() })
                if (!vetemLexim && !pda && Llogaria.leja("kamera")) Box(Modifier.size(48.dp).clip(RoundedCornerShape(12.dp)).background(Color(0x1FFFFFFF))
                    .clickable { skano { b -> barkodi = b; plotesoNgaBarkodi() } }, contentAlignment = Alignment.Center) {
                    Icon(Ik.Skano, "Skano barkodin", Modifier.size(24.dp), tint = Color.White)
                }
            }
            Box(Modifier.fillMaxWidth().padding(end = 60.dp).height(2.dp).background(Color(0x55FFFFFF)))
            Fusha(emri, { emri = it }, Modifier.fillMaxWidth(), "Emri i produktit", fokusi = fEmri, vetemLexim = vetemLexim,
                stili = tx(18, 600), sfondi = Color.Transparent, ngjyraTekstit = Color.White, paVije = true, veprimi = ImeAction.Next,
                kurVeprim = { fData.requestFocus() })
        }
        // Hyrja 57 (pronari): "kur e skanon të njëjtin produkt me të njëjtin barkod me dal afatet që i ke të atij produkti"
        // (si #afatEkzistuese te web-i); prekja e vendos datën (dhe marketin), që copat t'i shtohen atij afati
        if (a == null) {
            val ekzistuese = remember(barkodi) { Afatet.afatetEBarkodit(Dyqani.g.afatet, barkodi) }
            if (ekzistuese.isNotEmpty()) AfatetEkzistuese(ekzistuese, kaM) { e ->
                (e["data"] as? String)?.takeIf { it.isNotEmpty() }?.let { data = Afatet.formatoPerFushe(it) }
                if (kaM) (e["m"] as? String)?.takeIf { Marketet.sipasId(Merchandiseri.marketet(), it) != null }?.let { mk = it }
            }
        }
        Text("Data e skadimit", style = tx(13, 600, n.ink3))
        // v254: pa datat e shpejta (1 javë, 2 javë, 1 muaj, 3 muaj), vetëm fusha e datës (si te web-i)
        // Hyrja 34: formatimi brenda Fusha-s, që kursori të kalojë pas vizës së shtuar (shiko kursoriPasFormatimit)
        Fusha(data, { data = it }, Modifier.fillMaxWidth(), "DD-MM-VV",
            tastiera = KeyboardType.Number, fokusi = fData, vetemLexim = vetemLexim, veprimi = ImeAction.Next, kurVeprim = { fSasia.requestFocus() },
            formato = { v, para -> if (v.length < para.length) v else Afatet.formatoDatenGjateShkrimit(v) })
        // Pronari (28.11.2026): data e pasaktë (p.sh. 33-05-426) tregon pse, me të kuqe, që në shkrim
        val gabimiDates = remember(data) { Afatet.gabimiIDates(data) }
        if (gabimiDates.isNotEmpty() && !vetemLexim) Text(gabimiDates, style = tx(13, 600, n.exp))
        Afatet.lexoDatenEFushes(data)?.let { Afatet.ditetDeri(it) }?.let { d -> // Hyrja 143: pa "!!" (rrëzohej me vitin 0202)
            Text(when { d < -1 -> "Ka skaduar para " + Afatet.ditetParaTekst(-d) + "."; d == -1 -> "Skadoi dje."; d == 0 -> "Skadon sot."; d == 1 -> "Skadon nesër."; else -> "Skadon për " + Afatet.ditetTekst(d) + "." },
                style = tx(13, 500, n.ink3))
        }
        // Sasia
        Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(18.dp)).background(n.surface).border(1.dp, n.line, RoundedCornerShape(18.dp)).padding(start = 18.dp, end = 10.dp, top = 10.dp, bottom = 10.dp),
            verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text("Sasia", style = tx(15, 600, n.ink))
                Text("copë", style = tx(12, 400, n.muted))
            }
            if (!vetemLexim) Box(Modifier.size(44.dp).clip(RoundedCornerShape(12.dp)).background(n.surface2).clickable {
                val v = (Afatet.lexoSasine(sasia) as? Long) ?: 0L; sasia = maxOf(0L, v - 1).toString()
            }, contentAlignment = Alignment.Center) { Text("−", style = tx(22, 600, n.ink)) }
            Fusha(sasia, { sasia = it.take(30) }, Modifier.width(80.dp), "0", tastiera = KeyboardType.Number, fokusi = fSasia, vetemLexim = vetemLexim,
                stili = tx(22, 700).copy(textAlign = TextAlign.Center), paVije = true, sfondi = Color.Transparent)
            if (!vetemLexim) Box(Modifier.size(44.dp).clip(RoundedCornerShape(12.dp)).background(n.accent).clickable {
                val v = (Afatet.lexoSasine(sasia) as? Long) ?: 0L; sasia = (v + 1).toString()
            }, contentAlignment = Alignment.Center) { Text("+", style = tx(22, 600, Color.White)) }
        }
        if (kaM) ZgjedhjaEMarketit(mk, a == null, vetemLexim) { mk = it }
        if (!paFurnizues) {
            // Hyrja 59 (pronari: "furnizuesi që rekomandohet mos të jetë ngjitur ashtu se mezi e selektojsha"): lista dilte nën fushë,
            // poshtë tastierës. Tani del MBI fushë (si te web-i, .sugj-lista) dhe fleta lëviz vetë që lista + fusha të duken mbi tastierë.
            val bivr = remember { androidx.compose.foundation.relocation.BringIntoViewRequester() }
            val sugjDuken = sugjerimet && !vetemLexim
            LaunchedEffect(sugjDuken, furn) { if (sugjDuken) { kotlinx.coroutines.delay(120); try { bivr.bringIntoView() } catch (e: Exception) { } } }
            Column(Modifier.fillMaxWidth().bringIntoViewRequester(bivr), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                if (sugjDuken) SugjerimetEFurnizuesit(furn) { furn = it; sugjerimet = false }
                Fusha(furn, { furn = it; sugjerimet = true }, Modifier.fillMaxWidth().onFocusChanged { sugjerimet = it.isFocused && !vetemLexim },
                    "Furnizuesi (zgjidh ose shkruaj)", vetemLexim = vetemLexim, kurVeprim = { sugjerimet = false; ruaj() })
            }
        }
        // Hyrja 59: butoni katror majtas "Ruaj afatin" (sa lartësia e tij) hap "Për cilin koleg?"
        if (!vetemLexim) Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            if (mundKoleg && perKolegun == null) Box(Modifier.size(56.dp).clip(RoundedCornerShape(14.dp)).background(n.surface2).clickable { zgjedhKolegun = true }
                .semantics { contentDescription = site.stoku.vendas.ui.Gjuha.t("Për një koleg"); role = androidx.compose.ui.semantics.Role.Button }, contentAlignment = Alignment.Center) {
                Icon(Ik.PerKoleg, null, Modifier.size(26.dp), tint = n.ink3)
            }
            val ke = (perKolegun?.get("emri") as? String).orEmpty()
            Buton(if (dukeDerguar) "Duke dërguar…" else if (perKolegun != null) "Dërgo te $ke për miratim" else "Ruaj afatin", { ruaj() },
                Modifier.weight(1f).shadow(12.dp, RoundedCornerShape(14.dp), spotColor = n.accent), lartesia = 56.dp)
        }
        if (a != null && Llogaria.leja("afatetFshi")) Buton("Fshi afatin", { fshi = true }, Modifier.fillMaxWidth(), lloji = "rrezik")
    }
    LaunchedEffect(Unit) {
        kotlinx.coroutines.delay(250)
        try { if (a == null && barkodiISkanuar.isEmpty()) fBarkodi.requestFocus() else if (a == null && emri.isEmpty()) fEmri.requestFocus() else if (a == null) fData.requestFocus() } catch (e: Exception) { }
    }
    if (zgjedhKolegun) ZgjedhKolegun({ zgjedhKolegun = false }) { k -> perKolegun = k; zgjedhKolegun = false }
    if (fshi && id != null) Konfirmo("Të fshihet afati?", "Afati fshihet nga të gjitha pajisjet. Nëse produkti thjesht u hoq nga rafti, përdor \"U hoq nga rafti\" (mbetet si histori).",
        "Fshi", mbyll = { fshi = false }) { if (Llogaria.leja("afatetFshi")) { Dyqani.fshijAfatin(id); mbyll() } }
}

/** Hyrja 59: shiriti "Për X" (si #afatPer te web-i): Ndrysho / ✕ (kthehet "Ruaj afatin") */
@Composable
private fun ShiritiPerKolegun(k: Obj, ndrysho: () -> Unit, hiq: () -> Unit) {
    val n = N
    val ke = (k["emri"] as? String).orEmpty()
    Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(n.accentTint).border(1.5.dp, n.accent, RoundedCornerShape(16.dp))
        .padding(start = 12.dp, end = 6.dp, top = 9.dp, bottom = 9.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
        AvatariLehte(ke, madhesia = 32.dp, uid = k["uid"] as? String)
        Text(androidx.compose.ui.text.buildAnnotatedString {
            append("Për ")
            pushStyle(androidx.compose.ui.text.SpanStyle(fontWeight = androidx.compose.ui.text.font.FontWeight.Bold, color = n.ink)); append(ke); pop()
        }, style = tx(15, 600, n.ink2), modifier = Modifier.weight(1f), maxLines = 1, overflow = TextOverflow.Ellipsis)
        Text("Ndrysho", style = txF(13.5f, 600, n.accentText), modifier = Modifier.clip(RoundedCornerShape(10.dp)).background(n.surface2).clickable(onClick = ndrysho).padding(horizontal = 10.dp, vertical = 7.dp))
        Box(Modifier.size(34.dp).clip(CircleShape).clickable(onClick = hiq).semantics { contentDescription = site.stoku.vendas.ui.Gjuha.t("Ruaje te lista jote") }, contentAlignment = Alignment.Center) {
            Text("✕", style = tx(17, 700, n.muted))
        }
    }
    Text("Hyn te lista e $ke pasi ta pranojë. ✕ e ruan te lista jote.", style = tx(13, 500, n.ink2),
        modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(n.surface2).padding(horizontal = 12.dp, vertical = 9.dp))
}

/** Hyrja 59: "Për cilin koleg?" (si #dlgKolegu te web-i): online së pari, pastaj sipas emrit */
@Composable
private fun ZgjedhKolegun(mbyll: () -> Unit, zgjidh: (Obj) -> Unit) {
    val n = N
    val anetaret by Grupi.anetaret.collectAsState()
    val perm by Grupi.permbledhjet.collectAsState()
    var q by remember { mutableStateOf("") }
    val tani = System.currentTimeMillis()
    val kol = remember(anetaret) { Grupi.kolegetPerAfat() }
    Flete(mbyll) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("Për cilin koleg?", style = tx(24, 700, n.ink, -0.02), modifier = Modifier.weight(1f))
            Text("Anulo", style = tx(15, 500, n.muted), modifier = Modifier.clip(RoundedCornerShape(8.dp)).clickable(onClick = mbyll).padding(6.dp))
        }
        Text("Afati i shkon kolegut për miratim. Hyn te lista e tij vetëm pasi ta pranojë.", style = tx(13, 400, n.ink2))
        if (kol.size >= 6) Fusha(q, { q = it }, Modifier.fillMaxWidth(), "Kërko kolegun")
        val ql = q.trim().lowercase()
        val lista = kol.filter { ql.isEmpty() || (it["emri"] as? String).orEmpty().lowercase().contains(ql) }
            .sortedWith(compareBy<Obj>({ if (site.stoku.logjika.GrupiLogjika.eshteOnline(it, tani)) 0 else 1 }, { (it["emri"] as? String).orEmpty().lowercase() }))
        if (lista.isEmpty()) Text(if (ql.isNotEmpty()) "S'u gjet asnjë koleg." else "S'ka kolegë në grup.", style = tx(14, 500, n.muted))
        Column {
            lista.forEach { k ->
                val on = site.stoku.logjika.GrupiLogjika.eshteOnline(k, tani)
                Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).clickable { zgjidh(k) }.padding(horizontal = 4.dp, vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    AvatariLehte(k["emri"] as? String, madhesia = 40.dp, online = on, uid = k["uid"] as? String)
                    Column(Modifier.weight(1f)) {
                        Text((k["emri"] as? String).orEmpty(), style = tx(16, 600, n.ink), maxLines = 1, overflow = TextOverflow.Ellipsis)
                        Text(if (on) "Online tani" else site.stoku.logjika.GrupiLogjika.tekstiPranise(k, tani), style = tx(12, 400, n.muted))
                    }
                    val p = (k["uid"] as? String)?.let { perm?.get(it) }
                    if (p != null) {
                        val nr = p["afatet"].let { l -> (l as? List<*>)?.count { (it as? Map<*, *>)?.get("statusi") != "hequr" } ?: 0 }
                        Column(horizontalAlignment = Alignment.End) {
                            Text(nr.toString(), style = tx(16, 700, n.ink))
                            Text("në raft", style = tx(11, 500, n.muted))
                        }
                    }
                }
            }
        }
    }
}

/** Hyrja 57: afatet që ka tashmë ky barkod (.af-ekzistuese te web-i), deri në 6 */
@Composable
private fun AfatetEkzistuese(lista: List<Obj>, kaM: Boolean, zgjidh: (Obj) -> Unit) {
    val n = N
    val f = RoundedCornerShape(16.dp)
    Column(Modifier.fillMaxWidth().clip(f).border(1.dp, n.line, f)) {
        Text(if (lista.size == 1) "Ky produkt ka 1 afat:" else "Ky produkt ka ${lista.size} afate:", style = tx(13, 700, n.muted),
            modifier = Modifier.padding(start = 14.dp, end = 14.dp, top = 10.dp, bottom = 6.dp))
        lista.take(6).forEach { e ->
            Box(Modifier.fillMaxWidth().height(1.dp).background(n.line))
            val st = Afatet.statusi(e)
            val d = Afatet.ditetDeri(e["data"])
            val info = listOf(Afatet.sasiaTekst(e), if (kaM && (e["m"] as? String).orEmpty().isNotEmpty()) Merchandiseri.emri(e["m"]) else "")
                .filter { it.isNotEmpty() }.joinToString(" · ")
            Row(Modifier.fillMaxWidth().clickable { zgjidh(e) }.padding(horizontal = 14.dp, vertical = 10.dp),
                verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                Text(if ((e["data"] as? String).orEmpty().isNotEmpty()) Afatet.formato(e["data"]) else "Pa datë", style = tx(15, 700, n.ink))
                Text(info, style = tx(13, 400, n.muted), modifier = Modifier.weight(1f), maxLines = 1, overflow = TextOverflow.Ellipsis)
                if (d != null) {
                    val (sf, ng) = when (st) { "skaduar" -> n.expTint to n.expInk; "afer" -> n.nearTint to n.nearInk; else -> n.surface2 to n.ink3 }
                    Text(when { d < 0 -> "Skaduar"; d == 0 -> "Sot"; d == 1 -> "Nesër"; else -> Afatet.ditetTekst(d) }, style = tx(12, 700, ng),
                        modifier = Modifier.clip(RoundedCornerShape(10.dp)).background(sf).padding(horizontal = 8.dp, vertical = 3.dp))
                }
            }
        }
        if (lista.size > 6) {
            Box(Modifier.fillMaxWidth().height(1.dp).background(n.line))
            Text("+ ${lista.size - 6} të tjera te lista e afateve.", style = tx(12, 400, n.muted), modifier = Modifier.padding(horizontal = 14.dp, vertical = 8.dp))
        }
        Box(Modifier.fillMaxWidth().height(1.dp).background(n.line))
        Text("Me të njëjtën datë, copat i shtohen atij afati (s'krijohet rresht i ri).", style = tx(12, 400, n.muted),
            modifier = Modifier.padding(start = 14.dp, end = 14.dp, top = 8.dp, bottom = 10.dp))
    }
}

/** Sugjerimet e furnizuesit (v252): lista dhe "+ Furnizues i ri". Pronari (28.11.2026): pa "Mbyll"; lista del vetëm kur ka shkronja
 *  (kur i fshin krejt, mbyllet vetë) dhe mbyllet kur zgjedh, shtyp "Done"/Enter ose del nga fusha; më së shumti 5, që të mos zërë ekranin. */
@Composable
fun SugjerimetEFurnizuesit(q0: String, zgjidh: (String) -> Unit) {
    val n = N
    val q = q0.replace(Regex("\\s+"), " ").trim(); val ql = q.lowercase()
    if (q.isEmpty()) return
    val te = Dyqani.furnizuesitPerSugjerim().filter { it.lowercase().contains(ql) }
    val sakte = te.any { it.lowercase() == ql }
    if (sakte && te.size == 1) return // e shkrove saktë: s'ka çfarë të sugjerohet
    Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(n.surface).border(1.dp, n.line, RoundedCornerShape(14.dp)).padding(6.dp)) {
        te.take(5).forEach { f -> Text(f, style = tx(15, 500, n.ink), modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(10.dp)).clickable { zgjidh(f) }.padding(12.dp)) }
        if (q.isNotEmpty() && !sakte) Text("+ Furnizues i ri: \"$q\"", style = tx(15, 600, n.accentText), modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(10.dp)).clickable { zgjidh(q) }.padding(12.dp))
    }
}
