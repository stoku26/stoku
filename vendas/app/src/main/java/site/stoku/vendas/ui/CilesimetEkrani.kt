package site.stoku.vendas.ui

import android.app.Activity
import android.content.Intent
import android.net.Uri
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.layout
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.graphics.graphicsLayer
import kotlinx.coroutines.launch
import site.stoku.vendas.BuildConfig
import site.stoku.vendas.Llogaria
import site.stoku.vendas.Opsionet
import site.stoku.vendas.Perditesimi
import site.stoku.vendas.Sinkronizimi
import site.stoku.vendas.StokuApp
import site.stoku.vendas.TeRejat

private val TEMAT = listOf("auto" to "Automatike", "light" to "E çelët", "dark" to "E errët")

/** Renditja e produkteve (si #rendiLista te web-i): çelësi, titulli, shpjegimi, ikona, ngjyra */
private class Rendi(val k: String, val titulli: String, val hint: String, val ikona: ImageVector, val ngj: String)
private val RENDET = listOf(
    Rendi("i_ri", "Më të rejat së pari", "Ato që i ke shtuar ose ndryshuar së fundi dalin lart.", Ik.Kohe, "blu"),
    Rendi("emri", "Emri (A–Z)", "Sipas alfabetit, nga A te Zh.", Ik.RendiAZ, "vjollce"),
    Rendi("emriZA", "Emri (Z–A)", "Sipas alfabetit, së prapthi.", Ik.RendiZA, "vjollce"),
    Rendi("sasiaUlet", "Sasia: nga më e vogla", "Produktet që po mbarojnë dalin lart.", Ik.SasiaUlet, "portokalli"),
    Rendi("sasiaLart", "Sasia: nga më e madhja", "Produktet me më shumë copë dalin lart.", Ik.SasiaLart, "gjelber")
)

/** Faqet brenda faqeve (PRINDI_I_FAQES te app-tel.js): "mbrapa" kthehet te prindi */
private val PRINDI = mapOf("furnPritje" to "lista", "furnizuesit" to "lista", "pritje" to "lista", "produktet" to "lista",
    "perdoruesi" to "perdoruesit", "perdoruesiAfatet" to "perdoruesi")

/** Rreshti i menysë (ikona, ngjyra, titulli, statusi, a pret kontrollin, faqja që hap) */
private class RreshtiMenyse(val ik: ImageVector, val ngj: String, val titulli: String, val statusi: String, val pritje: Boolean, val hap: () -> Unit)

/** Cilësimet: menyja dhe faqet e saj, si te web-i (secila faqe me "mbrapa" dhe titull) */
@Composable
fun CilesimetEkrani(tema: String, ndryshoTemen: (String) -> Unit) {
    var faqja by rememberSaveable { mutableStateOf("") }
    var pdUid by rememberSaveable { mutableStateOf<String?>(null) }
    var teRejat by remember { mutableStateOf(false) }
    val hapMarketet by site.stoku.vendas.Merchandiseri.hapFaqen.collectAsState()
    LaunchedEffect(hapMarketet) { if (hapMarketet) { faqja = "marketet"; site.stoku.vendas.Merchandiseri.hapFaqen.value = false } }
    // v327: Ballina → kërkimi kudo → një faqe e Cilësimeve
    val kerkuar by site.stoku.vendas.MainActivity.cilesimiKerkuar.collectAsState()
    LaunchedEffect(kerkuar) { kerkuar?.let { faqja = it; site.stoku.vendas.MainActivity.cilesimiKerkuar.value = null } }
    val p by Llogaria.perdoruesi.collectAsState()
    site.stoku.vendas.Dyqani.gjendja.collectAsState().value
    val mbrapa: () -> Unit = { faqja = PRINDI[faqja] ?: "" }
    BackHandler(enabled = faqja.isNotEmpty()) { mbrapa() }
    // Leja u hoq ndërsa faqja ishte e hapur: kthehu te menyja (si aktivizoTabin te web-i)
    val lejuar = when (faqja) {
        "ora" -> Llogaria.leja("ora")
        "marketet" -> Llogaria.leja("marketet") || Llogaria.eshteAdmin() // v256: edhe administratori (harta)
        "lista", "furnizuesit", "produktet" -> Llogaria.leja("stoku")
        "furnPritje", "pritje" -> Llogaria.eshteAdmin() // pronari (22.12.2026): çka pret kontrollin e sheh vetëm administratori
        "perdoruesit", "perdoruesi", "perdoruesiAfatet" -> site.stoku.vendas.Admini.eshteAdmin()
        "llogaria" -> p != null || Llogaria.eshteVizitor()
        else -> true
    }
    LaunchedEffect(lejuar, faqja) { if (!lejuar) faqja = "" }

    when (if (lejuar) faqja else "") {
        "pamja" -> FaqjaECilesimeve("Pamja", mbrapa) { Pamja(tema, ndryshoTemen) }
        // Pronari (28.11.2026): "heke gjuhen prej pamja, qite gjuha te cilesimet edhe aty me kon nveti"
        "gjuha" -> FaqjaECilesimeve("Gjuha", mbrapa) { ZgjedhjaEGjuhes() }
        "skenimi" -> FaqjaECilesimeve("Skenimi", mbrapa) { Skenimi() }
        // Pronari (09.12.2026): modelet AI në telefon për leximin e fletës, vetëm versioni play
        "njoftimet" -> NjoftimetFaqja(mbrapa)
        "ora" -> OraFaqja(mbrapa)
        "marketet" -> MarketetFaqja(mbrapa)
        "lista" -> FaqjaECilesimeve("Malli", mbrapa) { MalliCilesimet { faqja = it } }
        "furnPritje" -> FurnizuesitFaqja(true, mbrapa)
        "furnizuesit" -> FurnizuesitFaqja(false, mbrapa)
        "pritje" -> ProduktetFaqja(true, mbrapa)
        "produktet" -> ProduktetFaqja(false, mbrapa)
        "perdoruesit" -> PerdoruesitFaqja(mbrapa) { pdUid = it; faqja = "perdoruesi" }
        "perdoruesi" -> PerdoruesiFaqja(pdUid, mbrapa) { faqja = "perdoruesiAfatet" }
        "perdoruesiAfatet" -> PerdoruesiAfatetFaqja(pdUid, mbrapa)
        "llogaria" -> LlogariaFaqja(mbrapa)
        else -> Menyja(tema, { faqja = it }, { teRejat = true })
    }
    if (teRejat) TeRejatFlete(TeRejat.LISTA.take(6), ngaCilesimet = true) { teRejat = false }
}

// ---------------- Menyja ----------------
@Composable
private fun Menyja(tema: String, hap: (String) -> Unit, hapTeRejat: () -> Unit) {
    val n = N
    val ctx = LocalContext.current
    val p by Llogaria.perdoruesi.collectAsState()
    val statusi by Sinkronizimi.statusi.collectAsState()
    val pda by Opsionet.pda.collectAsState()
    val njVersioni by site.stoku.vendas.Push.versioni.collectAsState()
    site.stoku.vendas.Merchandiseri.aktivi.collectAsState().value
    val kujtesa by KujtesaUI.versioni.collectAsState()
    val ll by site.stoku.vendas.Admini.llogarite.collectAsState()
    val lj by site.stoku.vendas.Admini.lejet.collectAsState()
    LaunchedEffect(p?.uid) { site.stoku.vendas.Fotot.rifresko() }
    val scope = rememberFusha()
    var dil by remember { mutableStateOf(false) }
    var gabimi by remember { mutableStateOf(StokuApp.prefsOse("gabimi_i_fundit", "")) }
    var shihGabimin by remember { mutableStateOf(false) }
    val gjE by site.stoku.vendas.Emaili.gjendja.collectAsState()
    val pikeE = p != null && site.stoku.vendas.Emaili.paKonfirmuar(gjE) // Hyrja 136: pika e kuqe derisa të konfirmohet emaili
    val nP = remember(kujtesa) { KujtesaUI.numriPerKontroll() }
    val stPd = remember(ll, lj) { statusiIPerdoruesve() }
    val stNj = remember(njVersioni) { statusiINjoftimeve(ctx) }
    // Rreshtat e "Aplikacioni" (si #kategoriMenu te web-i), vetëm ata që lejohen
    val rreshtat = listOfNotNull(
        RreshtiMenyse(Ik.Hena, "vjollce", "Pamja", TEMAT.first { it.first == tema }.second, false) { hap("pamja") },
        RreshtiMenyse(Ik.Gjuha, "blu", "Gjuha", if (Gjuha.en) "English" else "Shqip", false) { hap("gjuha") },
        RreshtiMenyse(Ik.Skano, "blu", "Skenimi", if (pda) "PDA i ndezur" else "PDA i fikur", false) { hap("skenimi") },
        RreshtiMenyse(Ik.Zile, "vjollce", "Njoftimet", stNj, false) { hap("njoftimet") },
        if (Llogaria.leja("ora")) RreshtiMenyse(Ik.Ora, "blu", "Ora e dorës", "Galaxy Watch, Apple Watch", false) { hap("ora") } else null,
        if (Llogaria.leja("marketet") || Llogaria.eshteAdmin()) RreshtiMenyse(Ik.Vendi, "gjelber", "Marketet", statusiIMarketeve(), false) { hap("marketet") } else null,
        if (Llogaria.leja("stoku")) RreshtiMenyse(Ik.Rendi, "portokalli", "Malli", if (nP > 0) (if (nP == 1) "1 produkt i ri për kontroll" else "$nP produkte të reja për kontroll")
            else RENDET.first { it.k == rendi() }.titulli, nP > 0) { hap("lista") } else null,
        if (site.stoku.vendas.Admini.eshteAdmin()) RreshtiMenyse(Ik.Perdoruesit, "kuqe", "Përdoruesit", stPd, stPd.contains("pa u kontrolluar")) { hap("perdoruesit") } else null
    )
    Column(Modifier.fillMaxSize()) {
        // v336: koka si te Afatet, Malli dhe Grupi (12 dp lart + 44 dp), që titujt të jenë në të njëjtën vijë
        Row(Modifier.fillMaxWidth().padding(start = 20.dp, end = 20.dp, top = 12.dp).heightIn(min = 44.dp), verticalAlignment = Alignment.CenterVertically) {
            Text("Cilësimet", style = tx(26, 700, n.ink, -0.025))
        }
        Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(horizontal = 20.dp).padding(top = 8.dp, bottom = 28.dp)) {
            // .ops-profil
            Row(Modifier.padding(top = 4.dp).fillMaxWidth().clip(RoundedCornerShape(22.dp)).background(n.surface).border(1.dp, n.line, RoundedCornerShape(22.dp))
                .clickable { hap("llogaria") }.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
                AvatariMadh(p?.emri ?: "?", madhesia = 52, uid = p?.uid)
                Spacer(Modifier.width(14.dp))
                Column(Modifier.weight(1f)) {
                    val viz = p == null && Llogaria.eshteVizitor()
                    Text(p?.emri ?: if (viz) "Vizitor" else "Pa llogari", style = tx(18, 700, n.ink, -0.01), maxLines = 1, overflow = TextOverflow.Ellipsis)
                    Text(if (viz) "Provë pa llogari, vetëm në këtë telefon" else statusi.ifEmpty { "Ende s'është sinkronizuar." }, style = txF(12.5f, 400, n.muted), maxLines = 1, overflow = TextOverflow.Ellipsis)
                }
                // Dalja nga llogaria (kërkesa e përdoruesit: këtu, jo brenda faqes Llogaria)
                if (p != null) {
                    Row(Modifier.padding(start = 8.dp, end = 10.dp).clip(RoundedCornerShape(12.dp)).background(n.expTint).clickable { dil = true }
                        .padding(horizontal = 12.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
                        Icon(Ik.Dil, null, Modifier.size(16.dp), tint = n.exp)
                        Spacer(Modifier.width(6.dp))
                        Text("Dil", style = tx(14, 700, n.exp))
                    }
                }
                if (pikeE) PikaEKuqe(Modifier.padding(end = 10.dp))
                Text("›", style = tx(20, 400, n.faint2))
            }
            TitulliGrupit("Aplikacioni")
            GrupiOps { rreshtat.forEachIndexed { i, r -> RreshtKategorie(r.ik, r.ngj, r.titulli, r.statusi, r.pritje, i > 0, onClick = r.hap) } }
            TitulliGrupit("Llogaria")
            GrupiOps { RreshtKategorie(Ik.Re, "gjelber", "Llogaria", p?.emri ?: if (Llogaria.eshteVizitor()) "Vizitor · provë" else "Jo i kyçur", pike = pikeE) { hap("llogaria") } }
            TitulliGrupit("Rreth Stoku")
            GrupiOps {
                RreshtKategorie(Ik.TeRejat, "roze", "Çfarë ka të re", "Ndryshimet e fundit në Stoku", onClick = hapTeRejat)
                RreshtKategorie(Ik.Mburoja, "blu", "Privatësia", "Çfarë ruan Stoku dhe kush e sheh", vije = true) {
                    try { ctx.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(if (Gjuha.en) "https://stoku.site/privacy.html" else "https://stoku.site/privatesia.html"))) } catch (e: Exception) { }
                }
                // Hyrja 104 (web v346): Kushtet e përdorimit, afër Privatësisë
                RreshtKategorie(Ik.Kushtet, "gri", "Kushtet e përdorimit", "Rregullat për përdorimin e Stoku-t", vije = true) {
                    try { ctx.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(if (Gjuha.en) "https://stoku.site/terms.html" else "https://stoku.site/kushtet.html"))) } catch (e: Exception) { }
                }
            }
            // .ops-app-btn: brenda aplikacionit "Kontrollo për përditësim"
            Row(Modifier.padding(top = 18.dp).align(Alignment.CenterHorizontally).heightIn(min = 34.dp).clip(RoundedCornerShape(50))
                .border(1.dp, n.line, RoundedCornerShape(50)).clickable { (ctx as? Activity)?.let { Perditesimi.kontrollo(it, true) } }
                .padding(horizontal = 16.dp, vertical = 7.dp), verticalAlignment = Alignment.CenterVertically) {
                Icon(Ik.Telefon, null, Modifier.size(16.dp), tint = n.muted)
                Spacer(Modifier.width(7.dp))
                // Pronari (28.11.2026): versioni Play kontrollon te Google Play (in-app update; ose hap faqen e Stoku-t te Play Store)
                Text("Kontrollo te Google Play", style = tx(13, 600, n.ink2))
            }
            // .ops-fundi
            Text(buildAnnotatedString {
                withStyle(SpanStyle(fontWeight = FontWeight.Bold, color = n.ink2)) { append("Stoku") }
                append(" " + BuildConfig.VERSION_NAME)
            }, style = tx(13, 400, n.muted), textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(top = 12.dp, bottom = 6.dp))
            // Një gabim i papritur që u ndal pa e mbyllur aplikacionin (StokuApp.trajtuesi): për ta dërguar te zhvilluesi
            if (gabimi.isNotEmpty()) Text("Një gabim u ndal pa e mbyllur aplikacionin · Shiko", style = tx(12, 600, n.muted), textAlign = TextAlign.Center,
                modifier = Modifier.fillMaxWidth().clickable { shihGabimin = true }.padding(vertical = 6.dp))
        }
    }
    if (shihGabimin) Konfirmo("Gabimi i fundit", "Bëje një foto të këtij teksti dhe dërgoja zhvilluesit.\n\n" + gabimi.take(1200), "Fshije", rrezik = false,
        mbyll = { shihGabimin = false }) { StokuApp.vendosPref("gabimi_i_fundit", ""); gabimi = "" }
    if (dil) Konfirmo("Të dilet nga llogaria?", "Të dhënat mbeten të ruajtura në llogari (cloud). Pas daljes, aplikacioni kërkon përsëri emrin e përdoruesit dhe fjalëkalimin.",
        "Dil", mbyll = { dil = false }) {
            Sinkronizimi.dergoNesePret()
            // Kjo pajisje s'merr më njoftimet e kësaj llogarie (orari ditor dhe Grupi); pa internet s'e ndal daljen
            Toast.trego("Duke dalë…")
            // v270: jo me scope-in e ekranit: nëse kalon në një faqe tjetër ndërsa pritet (pa internet deri 9 s), dalja s'anulohet
            kotlinx.coroutines.MainScope().launch(site.stoku.vendas.StokuApp.trajtuesi(false)) {
                try { kotlinx.coroutines.withTimeoutOrNull(9000) { site.stoku.vendas.Push.caktivizo() } } catch (e: Exception) { }
                try { kotlinx.coroutines.withTimeoutOrNull(4000) { site.stoku.vendas.Pajisjet.fshiVeten() } } catch (e: Exception) { } // Hyrja 81
                Llogaria.dil()
            }
        }
}

/** Hyrja 81 (web v319): pajisjet ku është i kyçur ky përdorues; "Shkëput" e nxjerr atë pajisje nga llogaria */
@Composable
private fun PajisjetEMia() {
    val n = N
    val scope = rememberCoroutineScope()
    val lista by site.stoku.vendas.Pajisjet.lista.collectAsState()
    val gabimL by site.stoku.vendas.Pajisjet.gabim.collectAsState()
    var pyet by remember { mutableStateOf<site.stoku.vendas.Pajisjet.Pajisja?>(null) }
    var krejt by remember { mutableStateOf(false) }
    val tani = System.currentTimeMillis()
    Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(18.dp)).background(n.surface).border(1.dp, n.line, RoundedCornerShape(18.dp)).padding(horizontal = 16.dp, vertical = 4.dp)) {
        if (lista.isEmpty()) Text(if (gabimL) "Pajisjet s'u lexuan. Kontrollo internetin dhe provo sërish." else "Duke i ngarkuar pajisjet…", style = tx(13, 400, n.muted), modifier = Modifier.padding(vertical = 12.dp))
        lista.forEachIndexed { i, p ->
            if (i > 0) Box(Modifier.fillMaxWidth().height(1.dp).background(n.line2))
            Row(Modifier.fillMaxWidth().padding(vertical = 12.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                Box(Modifier.size(38.dp).clip(RoundedCornerShape(12.dp)).background(n.surface2), contentAlignment = Alignment.Center) {
                    Icon(if (p.lloji == "pc") Ik.Kompjuter else Ik.Telefon, null, Modifier.size(20.dp), tint = n.ink2)
                }
                Column(Modifier.weight(1f)) {
                    Text(if (p.lloji == "android") p.emri + Gjuha.t(" (aplikacioni)") else Gjuha.t(p.emri), perkthe = false, style = tx(15, 700, n.ink), maxLines = 1, overflow = TextOverflow.Ellipsis)
                    Text(if (p.kjo) "Kjo pajisje" else "Aktive " + (if (p.paraSe > 0) site.stoku.logjika.GrupiLogjika.kohaRelative(p.paraSe, tani) else "pa datë"),
                        style = tx(12, if (p.kjo) 600 else 400, if (p.kjo) n.ok else n.muted), modifier = Modifier.padding(top = 2.dp))
                }
                if (!p.kjo) Text("Shkëput", style = tx(13, 700, n.exp), modifier = Modifier.clip(RoundedCornerShape(16.dp))
                    .border(1.5.dp, n.exp.copy(alpha = 0.6f), RoundedCornerShape(16.dp)).clickable { pyet = p }.padding(horizontal = 12.dp, vertical = 7.dp))
            }
        }
        if (lista.count { !it.kjo } > 1) Buton("Shkëput të gjitha të tjerat", { krejt = true }, Modifier.fillMaxWidth().padding(bottom = 6.dp), lloji = "tekst")
    }
    pyet?.let { p ->
        Konfirmo("Të shkëputet kjo pajisje?", "\"${p.emri}\" del nga llogaria jote sapo të lidhet me internetin. Për të hyrë sërish duhet fjalëkalimi.", "Shkëput", mbyll = { pyet = null }) {
            scope.launch { val r = site.stoku.vendas.Pajisjet.shkeput(p.id); Toast.trego(if (r == null) "Pajisja u shkëput." else "Pajisja s'u shkëput. Kontrollo internetin dhe provo përsëri.", 4000) }
        }
    }
    if (krejt) Konfirmo("Të shkëputen të gjitha pajisjet e tjera?", "Mbetesh i kyçur vetëm në këtë pajisje.", "Shkëput të gjitha", mbyll = { krejt = false }) {
        scope.launch {
            val r = lista.filter { !it.kjo }.map { site.stoku.vendas.Pajisjet.shkeput(it.id) }
            Toast.trego(if (r.all { it == null }) "U shkëputën të gjitha pajisjet e tjera." else "Disa s'u shkëputën. Kontrollo internetin.", 4000)
        }
    }
}

// ---------------- Pamja ----------------
@Composable
private fun Pamja(tema: String, ndryshoTemen: (String) -> Unit) {
    val n = N
    val madhesia by Opsionet.madhesia.collectAsState()
    // Hyrja 72 (pronari): pa shembullin e afatit; ngjyrat ndryshojnë menjëherë në krejt aplikacionin
    IntroOps("Zgjidh si duket Stoku në këtë telefon. Ndryshimet shihen menjëherë.")
    KartaOps {
        Text("Tema", style = tx(15, 700, n.ink, -0.005), modifier = Modifier.padding(bottom = 12.dp))
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            TEMAT.forEach { (k, t) -> ZgjedhjaEPamjes(t, tema == k, Modifier.weight(1f), { ndryshoTemen(k) }) { MockETemes(k) } }
        }
        Text("\"Automatike\" ndjek cilësimin e telefonit.", style = txR(12.5f, 400, n.muted), modifier = Modifier.padding(top = 12.dp))
    }
    if (tema != "light") GrupiNgjyrave(true, if (tema == "auto") "Ngjyrat e temës së errët" else "Ngjyrat")
    if (tema != "dark") GrupiNgjyrave(false, if (tema == "auto") "Ngjyrat e temës së çelët" else "Ngjyrat")
    KartaOps {
        Text("Madhësia e shkronjave", style = tx(15, 700, n.ink, -0.005), modifier = Modifier.padding(bottom = 12.dp))
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            listOf("normale" to "Normale", "e_madhe" to "E madhe").forEach { (k, t) ->
                ZgjedhjaEPamjes(t, madhesia == k, Modifier.weight(1f), { Opsionet.vendosMadhesine(k) }) {
                    Box(Modifier.height(52.dp), contentAlignment = Alignment.Center) { Text("Aa", style = tx(if (k == "e_madhe") 30 else 20, 700, n.ink, -0.02)) }
                }
            }
        }
        Text("Rrit pak madhësinë e gjithë tekstit dhe butonave, për lexueshmëri më të lehtë.", style = txR(12.5f, 400, n.muted), modifier = Modifier.padding(top = 12.dp))
    }
}

/** Cilësimet → Gjuha (web v355: Shqip / English, Gjuha.kt); emrat e gjuhëve s'përkthehen; ndërrimi e rihap ekranin.
 *  Pronari (28.11.2026): faqe më vete te Cilësimet, jo më te Pamja. */
@Composable
private fun ZgjedhjaEGjuhes() {
    val n = N
    val ctx = LocalContext.current
    KartaOps {
        Text("Gjuha", style = tx(15, 700, n.ink, -0.005), modifier = Modifier.padding(bottom = 12.dp))
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            listOf("sq" to "Shqip", "en" to "English").forEach { (k, t) ->
                ZgjedhjaEPamjes(t, (if (Gjuha.en) "en" else "sq") == k, Modifier.weight(1f), { (ctx as? Activity)?.let { Gjuha.vendos(it, k) } }) {
                    Box(Modifier.height(52.dp), contentAlignment = Alignment.Center) { Text(k.uppercase(), style = tx(20, 700, n.ink, -0.02)) }
                }
            }
        }
        Text("Gjuha e aplikacionit në këtë pajisje.", style = txR(12.5f, 400, n.muted), modifier = Modifier.padding(top = 12.dp))
    }
}

/** .ops-tema / .ops-madhesia button: pllaka me shembullin dhe emrin */
@Composable
private fun ZgjedhjaEPamjes(emri: String, aktiv: Boolean, modifier: Modifier, zgjidh: () -> Unit, shembulli: @Composable () -> Unit) {
    val n = N
    val f = RoundedCornerShape(16.dp)
    Column(modifier.clip(f).background(if (aktiv) n.accentTint else n.surface2).then(if (aktiv) Modifier.border(2.dp, n.accent, f) else Modifier)
        .clickable(onClick = zgjidh).padding(start = 8.dp, end = 8.dp, top = 10.dp, bottom = 11.dp),
        horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(9.dp, Alignment.CenterVertically)) {
        shembulli()
        Text(emri, style = txF(13.5f, 600, if (aktiv) n.accentText else n.ink3), maxLines = 1, overflow = TextOverflow.Ellipsis)
    }
}

// Hyrja 72 (web v310, pronari): "Ngjyrat" si rresht që hapet e mbyllet; te "E errët" vetëm 10 të errëtat, te "E çelët" vetëm
// 10 të çelëtat, te "Automatike" dy rreshta (secili hapet veç e veç). Zgjedhja ruhet vetëm në këtë telefon (Opsionet).
@Composable
private fun GrupiNgjyrave(erret: Boolean, titulli: String) {
    val n = N
    val lista = if (erret) Temat.erreta else Temat.celeta
    val aktivi by (if (erret) Opsionet.ngjyratE else Opsionet.ngjyratC).collectAsState()
    var hapur by rememberSaveable(erret) { mutableStateOf(false) }
    val t0 = lista.getOrNull(aktivi - 1) ?: lista[0]
    val f = RoundedCornerShape(20.dp)
    Column(Modifier.padding(bottom = 12.dp).fillMaxWidth().clip(f).background(n.surface).border(1.dp, n.line, f)) {
        Row(Modifier.fillMaxWidth().clickable { hapur = !hapur }.padding(horizontal = 16.dp, vertical = 14.dp),
            verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            MiniaturaETemes(t0.ngjyrat, Modifier.width(44.dp).height(32.dp), vetemPika = true)
            Column(Modifier.weight(1f)) {
                Text(titulli, style = tx(15, 700, n.ink))
                Text("${t0.n}. ${t0.emri}", style = tx(13, 400, n.muted), modifier = Modifier.padding(top = 2.dp))
            }
            Icon(Ik.Poshte, null, tint = n.muted, modifier = Modifier.size(20.dp).graphicsLayer { rotationZ = if (hapur) 180f else 0f })
        }
        if (hapur) Column(Modifier.padding(start = 16.dp, end = 16.dp, bottom = 16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            lista.chunked(5).forEach { rr ->
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    rr.forEach { t ->
                        val zgj = t.n == aktivi
                        val fk = RoundedCornerShape(12.dp)
                        Column(Modifier.weight(1f).clip(fk).background(if (zgj) n.accentTint else Color.Transparent)
                            .border(if (zgj) 2.dp else 1.dp, if (zgj) n.accent else n.line, fk)
                            .clickable { if (erret) Opsionet.vendosNgjyratE(t.n) else Opsionet.vendosNgjyratC(t.n) }
                            .padding(4.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(5.dp)) {
                            MiniaturaETemes(t.ngjyrat, Modifier.fillMaxWidth().height(40.dp))
                            Text(t.emri, style = txF(10.5f, 600, n.ink).copy(textAlign = TextAlign.Center, lineHeight = 12.6.sp),
                                maxLines = 2, overflow = TextOverflow.Ellipsis, modifier = Modifier.fillMaxWidth().height(26.dp))
                        }
                    }
                }
            }
        }
    }
}

/** Hyrja 77 (web v315, pronari zgjodhi idenë "B"): "stoku." me ngjyrën e tekstit të temës (pika me ngjyrën kryesore) dhe një buton poshtë */
@Composable
private fun MiniaturaETemes(q: Ngjyrat, modifier: Modifier, vetemPika: Boolean = false) {
    val f = RoundedCornerShape(8.dp)
    val m = if (vetemPika) 4.dp else 6.dp
    Box(modifier.clip(f).background(q.bg).border(1.dp, q.line, f)) {
        Text(buildAnnotatedString { append("stoku"); withStyle(SpanStyle(color = q.accent)) { append(".") } },
            style = tx(if (vetemPika) 9 else 12, 800, q.ink, -0.03), maxLines = 1, softWrap = false,
            modifier = Modifier.align(Alignment.TopStart).padding(start = m, top = if (vetemPika) 3.dp else 4.dp))
        Box(Modifier.align(Alignment.BottomCenter).padding(start = m, end = m, bottom = m).fillMaxWidth().height(if (vetemPika) 6.dp else 8.dp)
            .clip(RoundedCornerShape(4.dp)).background(q.accent))
    }
}

/** .ops-mock: ekrani i vogël i temës (e çelët, e errët ose gjysmë-gjysmë) */
@Composable
private fun MockETemes(lloji: String) {
    val celet = Color(0xFFF6F5F2); val erret = Color(0xFF0F1115)
    val inkC = Color(0xFF14161B); val inkE = Color(0xFFECEEF2)
    val rC = Color.White; val rE = Color(0xFF1F232A); val vijaR = Color(0xFFE6E4DF); val qelibar = Color(0xFFF0B95A)
    Canvas(Modifier.widthIn(max = 84.dp).fillMaxWidth().height(66.dp).clip(RoundedCornerShape(11.dp))) {
        val dp = density
        val w = size.width
        when (lloji) {
            "light" -> drawRect(celet)
            "dark" -> drawRect(erret)
            else -> { drawRect(celet, size = Size(w / 2, size.height)); drawRect(erret, Offset(w / 2, 0f), Size(w / 2, size.height)) }
        }
        val p = 8 * dp
        val brenda = w - 2 * p
        // vija e titullit
        if (lloji == "auto") {
            val gj = brenda * 0.92f
            drawRoundRect(inkC, Offset(p, p), Size(gj * 0.46f, 6 * dp), CornerRadius(3 * dp))
            drawRoundRect(inkE, Offset(p + gj * 0.54f, p), Size(gj * 0.46f, 6 * dp), CornerRadius(3 * dp))
        } else drawRoundRect(if (lloji == "dark") inkE else inkC, Offset(p, p), Size(brenda * 0.46f, 6 * dp), CornerRadius(3 * dp))
        // dy rreshtat
        listOf(21f, 42f).forEachIndexed { i, y ->
            val top = y * dp
            if (lloji == "auto") {
                drawRoundRect(Brush.horizontalGradient(0f to rC, 0.5f to rC, 0.5f to rE, 1f to rE, startX = p, endX = p + brenda), Offset(p, top), Size(brenda, 16 * dp), CornerRadius(5 * dp))
            } else drawRoundRect(if (lloji == "dark") rE else rC, Offset(p, top), Size(brenda, 16 * dp), CornerRadius(5 * dp))
            if (lloji == "light") drawRoundRect(vijaR, Offset(p, top), Size(brenda, 16 * dp), CornerRadius(5 * dp), style = Stroke(1 * dp))
            if (i == 0) drawRoundRect(qelibar, Offset(p + 4 * dp, top + 4 * dp), Size(8 * dp, 8 * dp), CornerRadius(3 * dp))
        }
        drawRoundRect(if (lloji == "dark") Color(0x1AFFFFFF) else Color(0x14000000), Offset.Zero, size, CornerRadius(11 * dp), style = Stroke(1 * dp))
    }
}

// ---------------- Skenimi ----------------
@Composable
private fun Skenimi() {
    val pda by Opsionet.pda.collectAsState()
    val paTastiere by Opsionet.paTastiere.collectAsState()
    val paEmer by Opsionet.paEmer.collectAsState()
    val tingulli by Opsionet.tingulli.collectAsState()
    val kursori by Opsionet.kursori.collectAsState()
    var pyetPaEmer by remember { mutableStateOf(false) }
    IntroOps("Si punon skanimi me kamerë, me PDA ose me skaner të lidhur.")
    GrupiOps {
        RreshtNdezes(Ik.Pda, "blu", "Ky është PDA (skaner i brendshëm)", "Kur është ndezur: ekrani kyçet në portret (pa u rrotulluar anash ose përmbys), fshihet butoni i kamerës dhe kursori qëndron te fusha e barkodit.",
            pda) { Opsionet.vendosPda(it) }
        if (pda) RreshtNdezes(Ik.Tastiera, "gri", "Fshih tastierën në ekran", "Tastiera e Android-it s'del më te Stoku: shkruan me tastierën e PDA-së dhe me skanerin. Vlen vetëm kur është ndezur PDA.",
            paTastiere, vije = true) { Opsionet.vendosPaTastiere(it); Toast.trego(if (it) "Tastiera në ekran s'del më. Shkruaj me tastierën e PDA-së." else "Tastiera në ekran del përsëri.") }
        if (Llogaria.leja("stoku")) RreshtNdezes(Ik.Etiketa, "portokalli", "Skano vetëm barkodin dhe sasinë (pa emër)", "Nuk rekomandohet. Produktet e reja regjistrohen pa emër dhe fusha e emrit fshihet.",
            paEmer, vije = true) { if (it) pyetPaEmer = true else Opsionet.vendosPaEmer(false) }
        if (!pda) RreshtNdezes(Ik.Tingull, "vjollce", "Tingulli kur skanon me kamerë", "Një bip i shkurtër sa herë lexohet një barkod.", tingulli, vije = true) { Opsionet.vendosTingullin(it) }
        if (!pda) RreshtNdezes(Ik.Kursori, "gjelber", "Kursori te fusha e barkodit", "Për skanerët me USB ose Bluetooth që shkruajnë barkodin vetë.",
            kursori, vije = true) { Opsionet.vendosKursorin(it) }
    }
    // Hyrja 32 (pronari): ku del butoni blu/i verdhë brenda folderit, me foton e vogël të butonit (si #seksionVendiFab te web-i)
    if (!pda && Llogaria.leja("kamera")) {
        val vendi by Opsionet.vendiFab.collectAsState()
        val n = N
        TitulliGrupit("Butonat e skanimit")
        KartaOps {
            Row(Modifier.fillMaxWidth().padding(bottom = 14.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                FotoEButonit()
                Text("Butonat poshtë brenda folderit: blu = Skano me kamerë, i verdhë = Skanim i shpejtë. Zgjidh ku të dalin.",
                    style = txR(12.5f, 400, n.muted), modifier = Modifier.weight(1f))
            }
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                listOf("majtas" to "Majtas", "mes" to "Në mes", "djathtas" to "Djathtas").forEach { (k, t) ->
                    // pronari: vetëm emri (fotoja e butonit mjafton lart)
                    ZgjedhjaEPamjes(t, vendi == k, Modifier.weight(1f).heightIn(min = 48.dp), { Opsionet.vendosVendinEFabit(k) }) { }
                }
            }
        }
    }
    if (pyetPaEmer) PaEmerKonfirmo({ pyetPaEmer = false }) { Opsionet.vendosPaEmer(true) }
}

/** Fotoja e vogël e butonave të skanimit (.ops-fab-pill te web-i): të njëjtët dy katrorë, 40 × 40 me ikona 22 */
@Composable
private fun FotoEButonit() {
    val n = N
    val f = RoundedCornerShape(12.dp)
    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
        Box(Modifier.size(40.dp).shadow(5.dp, f).clip(f).background(n.accent), contentAlignment = Alignment.Center) {
            Icon(Ik.Skano, null, Modifier.size(22.dp), tint = Color.White)
        }
        Box(Modifier.size(40.dp).shadow(5.dp, f).clip(f).background(Color(0xFFE8A92E)), contentAlignment = Alignment.Center) {
            Icon(Ik.Rrufe, null, Modifier.size(22.dp), tint = Color(0xFF2B2100))
        }
    }
}

/** "Pa emër" ndizet vetëm pas paralajmërimit dhe 5 sekondave (si te web-i) */
@Composable
private fun PaEmerKonfirmo(mbyll: () -> Unit, po: () -> Unit) {
    val n = N
    var mbetur by remember { mutableStateOf(5) }
    LaunchedEffect(Unit) { while (mbetur > 0) { kotlinx.coroutines.delay(1000); mbetur-- } }
    androidx.compose.ui.window.Dialog(onDismissRequest = mbyll) {
        Column(Modifier.clip(RoundedCornerShape(24.dp)).background(n.surface).padding(22.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Text("Të regjistrohen produktet pa emër?", style = tx(20, 700, n.ink, -0.02))
            Text("Nuk rekomandohet të regjistrohen produktet pa emër. Në listë dhe në Excel do të shihet vetëm barkodi, kështu që është më e vështirë të gjesh, të kontrollosh ose të njohësh një produkt më vonë, sidomos nëse ndonjë barkod është skenuar gabim.\n\nProdukteve që kanë tashmë emër nuk u fshihet emri.\n\nNëse je i sigurt, prit 5 sekonda dhe shtyp \"Aktivizo\".",
                style = tx(15, 400, n.ink2))
            Row(Modifier.fillMaxWidth().padding(top = 8.dp), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                Buton("Anulo", mbyll, Modifier.weight(1f), lloji = "dyte")
                Buton(if (mbetur > 0) "Aktivizo ($mbetur)" else "Aktivizo", { mbyll(); po() }, Modifier.weight(1f), aktiv = mbetur == 0, lloji = "kuqe")
            }
        }
    }
}

// ---------------- Stoku: renditja + furnizuesit dhe produktet ----------------
@Composable
private fun MalliCilesimet(hap: (String) -> Unit) {
    var rendi by remember { mutableStateOf(rendi()) }
    val kujtesa by KujtesaUI.versioni.collectAsState()
    TitulliGrupit("Renditja e produkteve", pare = true)
    IntroOps("Si renditen produktet brenda një folderi. Zgjedhja ruhet në këtë telefon.")
    GrupiOps {
        RENDET.forEachIndexed { i, r ->
            RreshtRadio(r.ikona, r.ngj, r.titulli, r.hint, rendi == r.k, vije = i > 0) { StokuApp.vendosPref("rendi", r.k); rendi = r.k }
        }
    }
    val p by Llogaria.perdoruesi.collectAsState()
    val dq by site.stoku.vendas.Dyqani.gjendja.collectAsState()
    val h = remember(kujtesa, p?.uid, dq) { KujtesaUI.hyrjetEStokut() } // furnPritje/produktePritje: 0 te të gjithë përveç administratorit
    TitulliGrupit("Furnizuesit dhe produktet")
    GrupiOps {
        var vije = false
        if (h.furnPritje > 0) { RreshtKategorie(Ik.Kamion, "vjollce", "Furnizuesit e rinj", if (h.furnPritje == 1) "1 pret kontrollin" else "${h.furnPritje} presin kontrollin", pritje = true) { hap("furnPritje") }; vije = true }
        RreshtKategorie(Ik.Kamion, "portokalli", "Furnizuesit", if (h.furnizues > 0) (if (h.furnizues == 1) "1 furnizues" else "${h.furnizues} furnizues") else "Ende s'ka", vije = vije) { hap("furnizuesit") }
        if (h.produktePritje > 0) RreshtKategorie(Ik.Kuti, "portokalli", "Produktet e reja", if (h.produktePritje == 1) "1 pret kontrollin" else "${h.produktePritje} presin kontrollin", pritje = true, vije = true) { hap("pritje") }
        RreshtKategorie(Ik.Barkod, "blu", "Produktet", if (h.produkte > 0) (if (h.produkte == 1) "1 produkt" else "${h.produkte} produkte") else "Ende s'ka", vije = true) { hap("produktet") }
    }
}

// ---------------- Llogaria ----------------
@Composable
private fun LlogariaFaqja(mbrapa: () -> Unit) {
    val n = N
    val scope = rememberFusha()
    val p by Llogaria.perdoruesi.collectAsState()
    val statusi by Sinkronizimi.statusi.collectAsState()
    val gabimS by Sinkronizimi.gabim.collectAsState()
    var rikthe by remember { mutableStateOf(false) }
    var rinis by remember { mutableStateOf(false) }
    // Prova si vizitor (si #cloudHyrjeSeksion.si-vizitor te web-i): hyrja/llogaria e re, ose prova nga e para
    if (p == null) {
        FaqjaECilesimeve("Llogaria", mbrapa) {
            KartaOps {
                Text("Je si vizitor", style = tx(18, 700, n.ink, -0.01))
                Text("Këto janë të dhëna shembull dhe ruhen vetëm në këtë telefon: provo lirisht. Me llogari ruhen në cloud, i sheh në çdo pajisje dhe punon me Grupin. Kur hyn, prova fshihet.",
                    style = tx(14, 400, n.ink2), modifier = Modifier.padding(top = 6.dp, bottom = 14.dp))
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Buton("Hyr ose krijo llogari", { Llogaria.hapHyrjenNgaProva() }, Modifier.fillMaxWidth())
                    ButonOps("Fillo nga e para", { rinis = true }, Modifier.fillMaxWidth())
                }
            }
        }
        if (rinis) Konfirmo("Të fillojë prova nga e para?", "Ndryshimet e tua në provë fshihen dhe kthehen të dhënat shembull.", "Fillo nga e para",
            mbyll = { rinis = false }) { Llogaria.rinisProven(); Toast.trego("Prova filloi nga e para.") }
        return
    }
    FaqjaECilesimeve("Llogaria", mbrapa) {
        KartaOps {
            Row(Modifier.fillMaxWidth().padding(bottom = 14.dp), verticalAlignment = Alignment.CenterVertically) {
                AvatariMadh(p?.emri ?: "?", uid = p?.uid)
                Spacer(Modifier.width(14.dp))
                Column(Modifier.weight(1f)) {
                    Text(p?.emri ?: "", style = tx(18, 700, n.ink, -0.01), maxLines = 1, overflow = TextOverflow.Ellipsis)
                    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(top = 2.dp)) {
                        // .ops-pika: pika e gjelbër me unazë
                        Box(Modifier.size(14.dp).clip(CircleShape).background(if (gabimS) n.expTint else n.okTint), contentAlignment = Alignment.Center) {
                            Box(Modifier.size(8.dp).clip(CircleShape).background(if (gabimS) n.exp else n.okDot))
                        }
                        Spacer(Modifier.width(6.dp))
                        Text(statusi.ifEmpty { "Ende s'është sinkronizuar." }, style = txF(12.5f, 400, n.muted))
                    }
                }
            }
            FotoJaProfilit()
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                ButonOps("Sinkronizo tani", { Sinkronizimi.rifresko() }, Modifier.weight(1f))
                ButonOps("Rikthe nga cloud", { rikthe = true }, Modifier.weight(1f))
            }
        }
        KopjaEFshirave()
        TitulliGrupit("Të dhënat e hyrjes")
        RreshtiIEmailit() // Hyrja 136
        NdryshimiILlogarise()
        TitulliGrupit("Pajisjet ku je i kyçur") // Hyrja 81
        PajisjetEMia()
        // Web v351 (Google Play): përdoruesi e fshin vetë llogarinë (jo administratori)
        if (!Llogaria.eshteAdmin()) { TitulliGrupit("Fshi llogarinë"); FshirjaELlogarise() }
        // "Dil nga llogaria" u zhvendos te karta e profilit (menyja e Cilësimeve)
    }
    if (rikthe) {
        val nr = site.stoku.vendas.Dyqani.g.produktet.size
        Konfirmo("Të rikthehen të dhënat nga cloud?",
            (if (nr == 1) "Do të zëvendësohet produkti aktual" else "Do të zëvendësohen të gjitha $nr produktet aktuale") +
                " me ato të ruajtura në cloud për këtë llogari.\n\nKy veprim nuk kthehet.", "Rikthe", mbyll = { rikthe = false }) {
            scope.launch {
                Toast.trego("Duke rikthyer nga cloud…", 2000)
                val r = Sinkronizimi.riktheNgaCloud()
                Toast.trego(when (r) { null -> "S'u lexua cloud-i. Kontrollo internetin dhe provo përsëri."; -1 -> "S'ka asnjë të dhënë të ruajtur në cloud për këtë llogari."; else -> "U rikthye nga cloud." }, 4000)
            }
        }
    }
}

/** Web v351 (Google Play, si #llFshiKarta): fjalëkalimi + "Fshi llogarinë përgjithmonë" → konfirmimi me 5 sekonda → Llogaria.fshiLlogarineTime */
@Composable
private fun FshirjaELlogarise() {
    val n = N
    val scope = rememberFusha()
    var fj by remember { mutableStateOf("") }
    var gabim by remember { mutableStateOf("") }
    var pyet by remember { mutableStateOf(false) }
    var duke by remember { mutableStateOf(false) }
    KartaOps {
        Text("Fshihen përgjithmonë stoku, afatet, fotoja e profilit, njoftimet dhe anëtarësia në grup, në të gjitha pajisjet. Kjo s'kthehet mbrapa.",
            style = tx(14, 400, n.ink2), modifier = Modifier.padding(bottom = 12.dp))
        Fusha(fj, { fj = it; gabim = "" }, Modifier.fillMaxWidth(), "Fjalëkalimi", fjalekalim = true, lartesia = 46.dp)
        Buton(if (duke) "Duke e fshirë…" else "Fshi llogarinë përgjithmonë", {
            if (fj.isEmpty()) gabim = "Shkruaj fjalëkalimin për ta konfirmuar." else pyet = true
        }, Modifier.fillMaxWidth().padding(top = 12.dp), aktiv = !duke, lloji = "kuqe")
        if (gabim.isNotEmpty()) Text(gabim, style = txR(13f, 500, n.exp), modifier = Modifier.padding(top = 8.dp))
    }
    if (pyet) KonfirmoMePritje("Të fshihet llogaria?", "Llogaria dhe të gjitha të dhënat e saj fshihen përgjithmonë, në të gjitha pajisjet. Kjo s'kthehet mbrapa.",
        "Fshi llogarinë", mbyll = { pyet = false }) {
        duke = true
        scope.launch {
            when (Llogaria.fshiLlogarineTime(fj)) {
                null -> { }
                "fjalekalimi" -> gabim = "Fjalëkalimi s'është i saktë."
                "shume-prova" -> gabim = "Shumë përpjekje. Prit pak dhe provo përsëri."
                "admin" -> gabim = "Administratori s'mund ta fshijë llogarinë e vet."
                else -> gabim = "Llogaria s'u fshi. Kontrollo internetin dhe provo prapë."
            }
            duke = false
        }
    }
}

/** Konfirmimi i një veprimi që s'kthehet: butoni i kuq aktivizohet pas 5 sekondave (si konfirmo(…, 5) te web-i) */
@Composable
private fun KonfirmoMePritje(titulli: String, teksti: String, butoni: String, mbyll: () -> Unit, po: () -> Unit) {
    val n = N
    var mbetur by remember { mutableStateOf(5) }
    LaunchedEffect(Unit) { while (mbetur > 0) { kotlinx.coroutines.delay(1000); mbetur-- } }
    androidx.compose.ui.window.Dialog(onDismissRequest = mbyll) {
        Column(Modifier.clip(RoundedCornerShape(24.dp)).background(n.surface).padding(22.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Text(titulli, style = tx(20, 700, n.ink, -0.02))
            Text(teksti, style = tx(15, 400, n.ink2))
            Row(Modifier.fillMaxWidth().padding(top = 8.dp), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                Buton("Anulo", mbyll, Modifier.weight(1f), lloji = "dyte")
                Buton(if (mbetur > 0) "$butoni ($mbetur)" else butoni, { mbyll(); po() }, Modifier.weight(1f), aktiv = mbetur == 0, lloji = "kuqe")
            }
        }
    }
}

@Composable
private fun TitulliIFushes(ik: ImageVector, ngj: String, t: String) {
    Row(Modifier.padding(bottom = 10.dp), verticalAlignment = Alignment.CenterVertically) {
        IkonaMeNgjyre(ik, ngj, madhesia = 28.dp, rrezja = 9.dp, ikonaMadhesia = 16.dp)
        Spacer(Modifier.width(10.dp))
        Text(t, style = txF(14.5f, 700, N.ink))
    }
}

/** Të dhënat e hyrjes (si #llogariaBrendaSeksion): emri i përdoruesit dhe fjalëkalimi */
@Composable
private fun NdryshimiILlogarise() {
    val n = N
    val scope = rememberFusha()
    var emriRi by remember { mutableStateOf("") }
    var fjRi by remember { mutableStateOf("") }
    var gabim by remember { mutableStateOf("") }
    var duke by remember { mutableStateOf(false) }
    // Veprimi që pret konfirmimin e fjalëkalimit aktual ("emri" ose "fjalekalimi")
    var ritentim by remember { mutableStateOf<String?>(null) }
    var fjAktual by remember { mutableStateOf("") }

    fun emri() {
        val e = emriRi.trim()
        if (e.isEmpty()) { gabim = "Shkruaj emrin e ri të përdoruesit."; return }
        if (!Regex("^[a-zA-Z0-9_.-]{3,40}$").matches(e)) { gabim = "Emri i përdoruesit duhet të ketë të paktën 3 shkronja/numra (a–z, 0–9, _ . -)."; return }
        duke = true; gabim = ""
        scope.launch {
            val r = Llogaria.ndryshoEmrin(e)
            duke = false
            when (r) {
                null -> { emriRi = ""; ritentim = null; Toast.trego("Emri i përdoruesit u ndryshua.") }
                "rihyrje" -> { ritentim = "emri"; gabim = "Për siguri, konfirmo fjalëkalimin aktual për ta vazhduar ndryshimin." }
                "zene" -> gabim = "Ky emër përdoruesi është zënë tashmë. Provo një tjetër."
                "konfigurim" -> gabim = "Ndryshimi i emrit s'lejohet nga cilësimet e Firebase-it (Email enumeration protection). Administratori duhet ta fikë te Firebase console → Authentication → Settings → User actions."
                "emri" -> gabim = "Emri i përdoruesit duhet të ketë të paktën 3 shkronja/numra (a–z, 0–9, _ . -)."
                else -> gabim = "Diçka shkoi keq. Kontrollo internetin dhe provo përsëri."
            }
        }
    }
    fun fjalekalimi() {
        if (fjRi.isEmpty()) { gabim = "Shkruaj fjalëkalimin e ri."; return }
        if (fjRi.length < 6) { gabim = "Fjalëkalimi duhet të ketë të paktën 6 shkronja/numra."; return }
        duke = true; gabim = ""
        scope.launch {
            val r = Llogaria.ndryshoFjalekalimin(fjRi)
            duke = false
            when (r) {
                null -> { fjRi = ""; ritentim = null; Toast.trego("Fjalëkalimi u ndryshua.") }
                "rihyrje" -> { ritentim = "fjalekalimi"; gabim = "Për siguri, konfirmo fjalëkalimin aktual për ta vazhduar ndryshimin." }
                "i-dobet" -> gabim = "Fjalëkalimi duhet të ketë të paktën 6 shkronja/numra."
                else -> gabim = "Diçka shkoi keq. Kontrollo internetin dhe provo përsëri."
            }
        }
    }
    KartaOps {
        TitulliIFushes(Ik.Personi, "blu", "Emri i përdoruesit")
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Fusha(emriRi, { emriRi = it.trim() }, Modifier.weight(1f), "Emri i ri", kurVeprim = { emri() }, lartesia = 46.dp)
            ButonOps("Ndrysho", { emri() }, aktiv = !duke, lartesia = 46.dp)
        }
        // .ops-ndares: vija nga skaji në skaj i kartës
        Box(Modifier.padding(top = 16.dp, bottom = 14.dp).layout { m, c -> // margin: 16px -16px 14px
            val pd = 16.dp.roundToPx(); val w = c.maxWidth + 2 * pd
            val pl = m.measure(c.copy(minWidth = w, maxWidth = w))
            layout(c.maxWidth, pl.height) { pl.place(-pd, 0) }
        }.height(1.dp).background(n.line2))
        TitulliIFushes(Ik.Celesi, "portokalli", "Fjalëkalimi")
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Fusha(fjRi, { fjRi = it }, Modifier.weight(1f), "Fjalëkalimi i ri", fjalekalim = true, kurVeprim = { fjalekalimi() }, lartesia = 46.dp)
            ButonOps("Ndrysho", { fjalekalimi() }, aktiv = !duke, lartesia = 46.dp)
        }
        if (gabim.isNotEmpty()) Text(gabim, style = txR(12.5f, 600, n.exp), modifier = Modifier.padding(top = 10.dp))
        if (ritentim != null) {
            Fusha(fjAktual, { fjAktual = it }, Modifier.fillMaxWidth().padding(top = 12.dp), "Fjalëkalimi aktual", fjalekalim = true, lartesia = 46.dp)
            Buton("Konfirmo dhe vazhdo", {
                duke = true
                scope.launch {
                    val g = Llogaria.riautentifikohu(fjAktual)
                    duke = false
                    if (g != null) {
                        gabim = when (g) {
                            "rrjeti" -> "S'ka lidhje me internetin. Kontrollo internetin dhe provo përsëri."
                            "shume-prova" -> "Shumë përpjekje. Prit pak dhe provo përsëri."
                            else -> "Fjalëkalimi aktual s'është i saktë."
                        }
                        return@launch
                    }
                    fjAktual = ""
                    if (ritentim == "emri") emri() else fjalekalimi()
                }
            }, Modifier.fillMaxWidth().padding(top = 8.dp), aktiv = !duke && fjAktual.isNotEmpty())
        }
    }
}

// ---------------- Çfarë ka të re (si #dlgTeRejat) ----------------
private val MUAJT = listOf("janar", "shkurt", "mars", "prill", "maj", "qershor", "korrik", "gusht", "shtator", "tetor", "nëntor", "dhjetor")
/** "2026-10-23" → "23 tetor 2026" (si dataEPlote te teRejat.js) */
private fun dataEPlote(iso: String): String {
    val m = Regex("^(\\d{4})-(\\d{2})-(\\d{2})$").matchEntire(iso) ?: return iso
    return m.groupValues[3].toInt().toString() + " " + MUAJT[m.groupValues[2].toInt() - 1] + " " + m.groupValues[1]
}

@Composable
fun TeRejatFlete(lista: List<TeRejat.Hyrja>, ngaCilesimet: Boolean = false, mbyll: () -> Unit) {
    val n = N
    val nen = if (ngaCilesimet) "Përditësimet e fundit" else if (lista.size == 1) dataEPlote(lista[0].data) else "${lista.size} përditësime të reja"
    Flete({ TeRejat.shenoTeLexuara(); mbyll() }) {
        Row(Modifier.padding(bottom = 2.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(52.dp).shadow(12.dp, RoundedCornerShape(16.dp), spotColor = n.accent).clip(RoundedCornerShape(16.dp))
                .background(Brush.linearGradient(listOf(Color(0xFF6B97DB), n.accent))), contentAlignment = Alignment.Center) {
                Icon(Ik.TeRejat, null, Modifier.size(26.dp), tint = Color.White)
            }
            Spacer(Modifier.width(14.dp))
            Column {
                Text("Çfarë ka të re", style = tx(22, 700, n.ink, -0.02))
                Text(nen, style = tx(13, 600, n.muted), modifier = Modifier.padding(top = 2.dp))
            }
        }
        Column {
            // v355: në anglisht shfaqen vetëm hyrjet e përkthyera krejt (10 të fundit kanë anglisht; teste/perkthimi-nxirr.py)
            lista.filter { h -> Gjuha.kaPerkthim(h.titulli) && h.pikat.all { Gjuha.kaPerkthim(it) } }.forEachIndexed { i, h ->
                if (i > 0) Box(Modifier.fillMaxWidth().height(1.dp).background(n.line))
                Column(Modifier.padding(top = if (i == 0) 2.dp else 12.dp, bottom = 8.dp)) {
                    Text(h.titulli, style = txF(15.5f, 700, n.ink))
                    Text(dataEPlote(h.data), style = tx(12, 400, n.muted), modifier = Modifier.padding(top = 2.dp, bottom = 8.dp))
                    h.pikat.forEach { p ->
                        Row(Modifier.padding(vertical = 4.dp)) {
                            Box(Modifier.padding(start = 4.dp, top = 7.dp).size(8.dp).clip(CircleShape).background(n.accent))
                            Spacer(Modifier.width(12.dp))
                            Text(p, style = txR(14.5f, 400, n.ink2))
                        }
                    }
                }
            }
        }
        Buton("Në rregull", { TeRejat.shenoTeLexuara(); mbyll() }, Modifier.fillMaxWidth())
    }
}
