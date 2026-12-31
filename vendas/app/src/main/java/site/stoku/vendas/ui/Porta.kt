package site.stoku.vendas.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.launch
import site.stoku.vendas.Llogaria

/** Porta e hyrjes (porta.js): Hyr / Krijo llogari */
@Composable
fun Porta() = PortaTema { ShiritatEErret(); PortaBrenda() } // web v324: ngjyrat e hyrjes s'ndryshojnë me temën

@Composable
private fun PortaBrenda() {
    val n = N
    val scope = rememberFusha()
    var krijo by remember { mutableStateOf(false) }
    var emri by remember { mutableStateOf(Llogaria.emriIFundit()) }
    var fj by remember { mutableStateOf("") }
    var fj2 by remember { mutableStateOf("") }
    var shfaq by remember { mutableStateOf(false) }
    var email by remember { mutableStateOf("") } // Hyrja 136: te "Krijo llogari"
    var merch by remember { mutableStateOf(false) }
    var kushtet by remember { mutableStateOf(false) } // Hyrja 105 (web v347): pranimi i Kushteve të përdorimit, i detyrueshëm
    var gabim by remember { mutableStateOf("") }
    var duke by remember { mutableStateOf(false) }
    var rivendosja by remember { mutableStateOf(false) }
    var njoftimi by remember { mutableStateOf("") }
    val mesazhi by Llogaria.mesazhiIHyrjes.collectAsState() // p.sh. "Kjo llogari u fshi nga administratori."
    var pyetVizitorin by remember { mutableStateOf(false) }
    var mbajEmrin by remember { mutableStateOf(Llogaria.mbajEmrin()) } // të dhënat e një llogarie hiqen për provën: pyetet më parë
    val fEm = remember { FocusRequester() }
    val fFj = remember { FocusRequester() }
    val fFj2 = remember { FocusRequester() }

    // "Mbrapa" nga "Krijo llogari", "Ke harruar fjalëkalimin?" ose pyetja e vizitorit kthen te hyrja (më parë e mbyllte aplikacionin)
    androidx.activity.compose.BackHandler(enabled = !duke && (krijo || rivendosja || pyetVizitorin)) {
        if (pyetVizitorin) pyetVizitorin = false else { krijo = false; rivendosja = false; gabim = "" }
    }

    fun dergo() {
        if (duke) return
        val e = emri.trim()
        gabim = when {
            e.isEmpty() -> if (krijo) "Shkruaj emrin e përdoruesit." else "Shkruaj emrin e përdoruesit ose emailin."
            !krijo && e.contains('@') -> if (!site.stoku.vendas.Emaili.iVlefshem(e)) site.stoku.vendas.Emaili.teksti("email") else if (fj.isEmpty()) "Shkruaj fjalëkalimin." else if (fj.length < 6) "Fjalëkalimi duhet të ketë të paktën 6 shenja." else ""
            !Regex("^[a-zA-Z0-9_.-]{3,40}$").matches(e) -> "Emri i përdoruesit: të paktën 3 shkronja ose numra (a–z, 0–9, _ . -), pa hapësira."
            krijo && email.isEmpty() -> "Shkruaj emailin."
            krijo && !site.stoku.vendas.Emaili.iVlefshem(email) -> site.stoku.vendas.Emaili.teksti("email")
            fj.isEmpty() -> "Shkruaj fjalëkalimin."
            fj.length < 6 -> "Fjalëkalimi duhet të ketë të paktën 6 shenja."
            krijo && fj2 != fj -> "Fjalëkalimet nuk përputhen."
            krijo && !kushtet -> "Për të vazhduar, duhet t'i lexoni dhe t'i pranoni Kushtet e përdorimit."
            else -> ""
        }
        if (gabim.isNotEmpty()) return
        duke = true
        scope.launch {
            if (krijo) site.stoku.vendas.Emaili.pasRegjistrimit(email, e) // para hyrjes: Rrenja e lexon sapo hapet
            val r = if (krijo) Llogaria.regjistrohu(e, fj, merch, kushtet) else Llogaria.hyr(e, fj)
            duke = false
            if (r != null) { gabim = r; if (krijo) site.stoku.vendas.Emaili.pasRegjistrimit("", "") } else { fj = ""; fj2 = "" }
        }
    }

    // Pronari (28.11.2026, dizajni "Stoku hyrja me ikona", ideja 4: "perfekt osht"): pa kutinë me qoshe, në krejt ekranin; sfondi me
    // ikonat që rrëshqasin ngadalë (MozaikuIHyrjes); logo + fushat + butonat bashkë në mes; "Privatësia · Kushtet" poshtë.
    Box(Modifier.fillMaxSize().background(n.bg)) {
        MozaikuIHyrjes(Modifier.matchParentSize())
        androidx.compose.foundation.layout.BoxWithConstraints(Modifier.fillMaxSize().systemBarsPadding().imePadding()) {
            val lart = maxHeight
            Column(
                Modifier.fillMaxWidth().verticalScroll(rememberScrollState()).heightIn(min = lart).padding(horizontal = 24.dp, vertical = 16.dp),
                horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.SpaceBetween
            ) {
                Spacer(Modifier.height(28.dp))
                Column(Modifier.widthIn(max = 420.dp).fillMaxWidth().padding(bottom = 56.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                    // Logoja (pronari: madhësia 2, shkronjat ~243 dp si te dizajni) qendërzohet sipas shkronjave "stoku": pika varet djathtas, zhvendosje = (100.52-90.87)/2 / 26.97 × lartësia
                    LogoEPlote(Modifier.height(72.dp).offset(x = 13.dp))
                    Spacer(Modifier.height(12.dp))
                    Text("Malli dhe afatet, nën kontroll.", style = tx(15, 400, n.muted), textAlign = TextAlign.Center)
                    Spacer(Modifier.height(44.dp))
                    if (rivendosja) {
                        Rivendosja(emri) { msg -> rivendosja = false; if (msg != null) { njoftimi = msg; gabim = "" } }
                        return@Column
                    }
                    if (njoftimi.isNotEmpty()) { Text(njoftimi, style = tx(13, 600, n.ok), textAlign = TextAlign.Center); Spacer(Modifier.height(12.dp)) }
                    if (mesazhi.isNotEmpty()) { Text(mesazhi, style = tx(13, 600, n.exp), textAlign = TextAlign.Center); Spacer(Modifier.height(12.dp)) }
                    Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        if (krijo) Column(Modifier.padding(bottom = 2.dp)) {
                            Text("Krijo llogari", style = tx(18, 700, n.ink))
                            // Hyrja 133 (nga një testues): rregullat duken para se të shkruhet, jo vetëm si gabim pas prekjes së butonit
                            Text("Emri: të paktën 3 shkronja ose numra, pa hapësira. Fjalëkalimi: të paktën 6 shenja.", style = txR(13f, 400, n.muted), modifier = Modifier.padding(top = 4.dp))
                        }
                        Fusha(emri, { emri = it.trim() }, Modifier.fillMaxWidth(), if (krijo) "Emri i përdoruesit" else "Emri i përdoruesit ose emaili", ikona = Ik.Personi, lartesia = 54.dp,
                            sfondi = Color(0xEB1A1E24), veprimi = ImeAction.Next, kurVeprim = { if (krijo) fEm.requestFocus() else fFj.requestFocus() })
                        if (krijo) Fusha(email, { email = it.trim().take(120) }, Modifier.fillMaxWidth(), "Emaili", ikona = Ik.Emaili, tastiera = androidx.compose.ui.text.input.KeyboardType.Email, lartesia = 54.dp,
                            sfondi = Color(0xEB1A1E24), fokusi = fEm, veprimi = ImeAction.Next, kurVeprim = { fFj.requestFocus() })
                        Fusha(fj, { fj = it }, Modifier.fillMaxWidth(), "Fjalëkalimi", ikona = Ik.Celesi, lartesia = 54.dp, sfondi = Color(0xEB1A1E24),
                            fjalekalim = !shfaq, fokusi = fFj,
                            veprimi = if (krijo) ImeAction.Next else ImeAction.Go, kurVeprim = { if (krijo) fFj2.requestFocus() else dergo() },
                            djathtas = {
                                Icon(if (shfaq) Ik.SyriMbyllur else Ik.Syri, if (shfaq) "Fshih fjalëkalimin" else "Shfaq fjalëkalimin",
                                    Modifier.size(40.dp).clip(RoundedCornerShape(10.dp)).clickable { shfaq = !shfaq }.padding(9.dp), tint = n.faint)
                            })
                        if (!krijo) Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                            Box(Modifier.weight(1f)) { Kutia(mbajEmrin, { mbajEmrin = it; Llogaria.vendosMbajEmrin(it) }, "Më mbaj mend") }
                            Lidhje("Ke harruar fjalëkalimin?", { rivendosja = true; gabim = "" })
                        }
                        if (krijo) {
                            Fusha(fj2, { fj2 = it }, Modifier.fillMaxWidth(), "Përsërit fjalëkalimin", ikona = Ik.Celesi, lartesia = 54.dp, sfondi = Color(0xEB1A1E24),
                                fjalekalim = !shfaq, fokusi = fFj2, veprimi = ImeAction.Go, kurVeprim = { dergo() })
                            KutiaEKushteve(kushtet) { kushtet = it }
                            Kutia(merch, { merch = it }, "Punoj si merchandiser (në disa markete)")
                        }
                        if (gabim.isNotEmpty()) Text(gabim, style = tx(13, 500, n.exp))
                        Box(Modifier.padding(top = 2.dp).fillMaxWidth().height(54.dp).clip(RoundedCornerShape(14.dp)).background(n.accent).clickable(enabled = !duke) { dergo() },
                            contentAlignment = Alignment.Center) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                if (duke) { CircularProgressIndicator(Modifier.size(18.dp), color = Color.White, strokeWidth = 2.5.dp); Spacer(Modifier.size(10.dp)) }
                                Text(if (duke) (if (krijo) "Duke krijuar llogarinë…" else "Duke hyrë…") else (if (krijo) "Krijo llogarinë" else "Hyr"),
                                    style = tx(16, 700, Color.White))
                            }
                        }
                        if (pyetVizitorin) {
                            val em = Llogaria.emriIFundit()
                            Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(n.nearTint).padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                Text("Në këtë pajisje janë të dhënat e një llogarie" + (if (em.isNotEmpty()) " (\"$em\")" else "") +
                                    ". Si vizitor ato hiqen nga kjo pajisje. Ato që janë ruajtur në cloud kthehen kur të hysh sërish me llogari.", style = tx(13, 500, n.nearInk))
                                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                    Buton("Anulo", { pyetVizitorin = false }, Modifier.weight(1f), lloji = "dyte", lartesia = 44.dp)
                                    Buton("Vazhdo si vizitor", { pyetVizitorin = false; Llogaria.hyrSiVizitor() }, Modifier.weight(1.3f), lartesia = 44.dp)
                                }
                            }
                        } else Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            // Krijo llogari ↔ Kam llogari (në vend të skedave), dhe "Hyr si vizitor" (provë pa llogari, vetëm në këtë telefon)
                            Buton(if (krijo) "Kam llogari" else "Krijo llogari", { krijo = !krijo; gabim = "" }, Modifier.weight(1f), lloji = "dyte", lartesia = 50.dp)
                            Buton(if (Llogaria.provaEkziston()) "Vazhdo provën" else "Hyr si vizitor", {
                                if (duke) return@Buton
                                if (Llogaria.kaTeDhenaTeLlogarise()) pyetVizitorin = true else Llogaria.hyrSiVizitor()
                            }, Modifier.weight(1f), lloji = "dyte", lartesia = 50.dp)
                        }
                    }
                }
                // Google Play (Hyrja 120): politika e privatësisë brenda aplikacionit para hyrjes, në gjuhën e aplikacionit
                val ctx = androidx.compose.ui.platform.LocalContext.current
                fun hap(f: String) { try { ctx.startActivity(android.content.Intent(android.content.Intent.ACTION_VIEW, android.net.Uri.parse("https://stoku.site/$f"))) } catch (e: Exception) { } }
                Row(Modifier.fillMaxWidth().padding(top = 20.dp), horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically) {
                    Lidhje("Privatësia", { hap(if (Gjuha.en) "privacy.html" else "privatesia.html") }, ngjyra = n.muted, madhesia = 12)
                    Text(" · ", style = tx(12, 400, n.faint))
                    Lidhje("Kushtet e përdorimit", { hap(if (Gjuha.en) "terms.html" else "kushtet.html") }, ngjyra = n.muted, madhesia = 12)
                }
            }
        }
    }
}

/** Kutia e zgjedhjes (pk-mbaj). Web v347 (pronari: "pamja 1"): katror klasik 20 dp, kënde 4 dp (edhe merchandiser, edhe Kushtet).
 *  Hyrja 107: pa clip + border njëherësh (qoshet dilnin të prera): vetëm vija ose vetëm sfondi, me të njëjtën formë */
@Composable
fun Kutia(v: Boolean, ndrysho: (Boolean) -> Unit, teksti: String) {
    val n = N
    Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(10.dp)).clickable { ndrysho(!v) }.padding(vertical = 6.dp), verticalAlignment = Alignment.CenterVertically) {
        Box(Modifier.padding(horizontal = 2.dp).size(20.dp).then(if (v) Modifier.background(n.accent, RoundedCornerShape(4.dp)) else Modifier.border(2.dp, n.muted, RoundedCornerShape(4.dp))),
            contentAlignment = Alignment.Center) {
            if (v) Icon(Ik.Kontroll, null, Modifier.size(13.dp), tint = Color.White)
        }
        Spacer(Modifier.size(10.dp))
        Text(teksti, style = tx(14, 500, n.ink2))
    }
}

/** Hyrja 105 (web v347): "Pajtohem me Kushtet e përdorimit": kutia e ndryshon zgjedhjen, lidhja e hap faqen e kushteve */
@Composable
fun KutiaEKushteve(v: Boolean, ndrysho: (Boolean) -> Unit) {
    val n = N
    val ctx = androidx.compose.ui.platform.LocalContext.current
    Row(Modifier.fillMaxWidth().padding(vertical = 6.dp), verticalAlignment = Alignment.CenterVertically) {
        // Hyrja 108: pa clip(10.dp) këtu: rreshti ka lartësinë e kutisë dhe ia priste dy qoshet e majta (foto e pronarit)
        Row(Modifier.clickable { ndrysho(!v) }, verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.padding(horizontal = 2.dp).size(20.dp).then(if (v) Modifier.background(n.accent, RoundedCornerShape(4.dp)) else Modifier.border(2.dp, n.muted, RoundedCornerShape(4.dp))),
                contentAlignment = Alignment.Center) {
                if (v) Icon(Ik.Kontroll, null, Modifier.size(13.dp), tint = Color.White)
            }
            Spacer(Modifier.size(10.dp))
            Text("Pajtohem me ", style = tx(14, 500, n.ink2))
        }
        Text("Kushtet e përdorimit", style = tx(14, 700, n.ink2).copy(textDecoration = androidx.compose.ui.text.style.TextDecoration.Underline),
            modifier = Modifier.clickable {
                try { ctx.startActivity(android.content.Intent(android.content.Intent.ACTION_VIEW, android.net.Uri.parse(if (Gjuha.en) "https://stoku.site/terms.html" else "https://stoku.site/kushtet.html"))) } catch (e: Exception) { }
            })
    }
}

/** Ekrani "Duke u lidhur…" (para se Firebase të dijë a je i kyçur) */
@Composable
fun DukeULidhur() = PortaTema { ShiritatEErret(); DukeULidhurBrenda() }

/** Hyrja 129 (pronari: shiriti sipër "bone mu dok" si hyrja): hyrja është gjithmonë e zezë, ndaj ikonat e shiritave të sistemit
 *  (ora, bateria, navigimi) dalin të bardha edhe kur tema e aplikacionit është e çelët; pas hyrjes rikthehen si ishin. */
@Composable
private fun ShiritatEErret() {
    val view = androidx.compose.ui.platform.LocalView.current
    androidx.compose.runtime.DisposableEffect(Unit) {
        val w = (view.context as? android.app.Activity)?.window
        val k = w?.let { androidx.core.view.WindowInsetsControllerCompat(it, it.decorView) }
        val s0 = k?.isAppearanceLightStatusBars; val n0 = k?.isAppearanceLightNavigationBars
        k?.isAppearanceLightStatusBars = false; k?.isAppearanceLightNavigationBars = false
        onDispose { if (k != null) { k.isAppearanceLightStatusBars = s0 ?: false; k.isAppearanceLightNavigationBars = n0 ?: false } }
    }
}

@Composable
private fun DukeULidhurBrenda() {
    val n = N
    Box(Modifier.fillMaxSize().background(n.bg), contentAlignment = Alignment.Center) {
        MozaikuIHyrjes(Modifier.matchParentSize())
        Column(Modifier.padding(24.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            LogoEPlote(Modifier.height(72.dp).offset(x = 13.dp))
            Spacer(Modifier.height(12.dp))
            Text("Malli dhe afatet, nën kontroll.", style = tx(15, 400, n.muted), textAlign = TextAlign.Center)
            Spacer(Modifier.height(32.dp))
            CircularProgressIndicator(Modifier.size(28.dp), color = n.accent, strokeWidth = 3.dp)
            Spacer(Modifier.height(14.dp))
            Text("Duke u lidhur…", style = tx(15, 400, n.ink))
        }
    }
}
