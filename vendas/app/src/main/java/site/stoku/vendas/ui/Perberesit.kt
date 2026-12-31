package site.stoku.vendas.ui

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.interaction.PressInteraction
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import site.stoku.vendas.Opsionet
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.TextRange
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.TextFieldValue
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.foundation.horizontalScroll
import androidx.compose.ui.composed
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow

// ---------------- Kartat dhe butonat ----------------

/** Karta e bardhë me vijë 1 px (var(--sb-ring)) */
@Composable
fun Karta(modifier: Modifier = Modifier, rrezja: Dp = 16.dp, sfondi: Color? = null, vija: Color? = null, onClick: (() -> Unit)? = null,
          content: @Composable ColumnScope.() -> Unit) {
    val n = N
    val forma = RoundedCornerShape(rrezja)
    var m = modifier.clip(forma).background(sfondi ?: n.surface, forma).border(1.dp, vija ?: n.line, forma)
    if (onClick != null) m = m.clickable(onClick = onClick)
    Column(m, content = content)
}

/** Butoni i rrumbullakët 44×44 (btn-ikone), me shenjë numri opsionale */
@Composable
fun ButonIkone(ikona: ImageVector, pershkrimi: String, onClick: () -> Unit, modifier: Modifier = Modifier, madhesia: Dp = 46.dp,
               shenja: String? = null, ngjyra: Color? = null) {
    val n = N
    Box(modifier.size(madhesia)) {
        Box(
            Modifier.size(madhesia).clip(CircleShape).background(n.surface).border(1.dp, n.line, CircleShape).clickable(onClick = onClick),
            contentAlignment = Alignment.Center
        ) { Icon(ikona, pershkrimi, Modifier.size(22.dp), tint = ngjyra ?: n.ink) }
        if (shenja != null) Shenja(shenja, Modifier.align(Alignment.TopEnd))
    }
}

/** Shenja e kuqe me numër (af-shenje) */
@Composable
fun Shenja(teksti: String, modifier: Modifier = Modifier, ngjyra: Color? = null) {
    val n = N
    Box(modifier.heightIn(min = 18.dp).clip(RoundedCornerShape(9.dp)).background(ngjyra ?: n.badge).padding(horizontal = 5.dp),
        contentAlignment = Alignment.Center) {
        Text(teksti, style = tx(11, 700, Color.White))
    }
}

/** Butoni kryesor (btn): blu, 48 px, rrezja 14 */
@Composable
fun Buton(teksti: String, onClick: () -> Unit, modifier: Modifier = Modifier, aktiv: Boolean = true, lloji: String = "kryesor",
          ikona: ImageVector? = null, lartesia: Dp = 48.dp, brenda: Dp = 16.dp) {
    val n = N
    val ia = remember { MutableInteractionSource() }
    val shtypur by ia.collectIsPressedAsState()
    val forma = RoundedCornerShape(14.dp)
    val (sfondi, ngjyra, vija) = when {
        !aktiv -> Triple(n.surface2, n.disabled, null)
        lloji == "dyte" -> Triple(if (shtypur) n.surface2 else n.surface, n.ink, n.line)
        lloji == "tekst" -> Triple(Color.Transparent, n.accentText, null)
        lloji == "rrezik" -> Triple(Color.Transparent, n.exp, null)
        lloji == "kuqe" -> Triple(if (shtypur) n.expInk else n.exp, Color.White, null)
        else -> Triple(if (shtypur) n.accentPress else n.accent, Color.White, null)
    }
    var m = modifier.heightIn(min = lartesia).clip(forma).background(sfondi, forma)
    if (vija != null) m = m.border(1.dp, vija, forma)
    Row(m.clickable(enabled = aktiv, interactionSource = ia, indication = null, onClick = onClick).padding(horizontal = brenda),
        horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically) {
        if (ikona != null) { Icon(ikona, null, Modifier.size(18.dp), tint = ngjyra); Spacer(Modifier.width(8.dp)) }
        Text(teksti, style = tx(15, 600, ngjyra), maxLines = 1, overflow = TextOverflow.Ellipsis)
    }
}

/** Lidhje teksti (sb-link): "+ Folder i ri" */
@Composable
fun Lidhje(teksti: String, onClick: () -> Unit, modifier: Modifier = Modifier, ngjyra: Color? = null, madhesia: Int = 13) {
    Text(teksti, style = tx(madhesia, 600, ngjyra ?: N.accentText), modifier = modifier.clip(RoundedCornerShape(6.dp)).clickable(onClick = onClick).padding(vertical = 6.dp, horizontal = 2.dp))
}

// ---------------- Fushat ----------------

/** Fusha e tekstit (input): rrezja 14, vijë 1 px, në fokus vijë blu 2 px */
@Composable
fun Fusha(
    vlera: String, ndrysho: (String) -> Unit, modifier: Modifier = Modifier, placeholder: String = "",
    ikona: ImageVector? = null, tastiera: KeyboardType = KeyboardType.Text, veprimi: ImeAction = ImeAction.Done,
    kurVeprim: (() -> Unit)? = null, fjalekalim: Boolean = false, stili: TextStyle? = null, lartesia: Dp = 50.dp,
    fokusi: FocusRequester? = null, vetemLexim: Boolean = false, djathtas: (@Composable () -> Unit)? = null,
    sfondi: Color? = null, ngjyraTekstit: Color? = null, paVije: Boolean = false, rrezja: Dp = 14.dp,
    formato: ((riu: String, para: String) -> String)? = null, stiliPlaceholder: TextStyle? = null,
    vazhdo: Boolean = false // pas kurVeprim bëhet edhe veprimi i zakonshëm i butonit (Next = fusha tjetër)
) {
    val n = N
    val ia = remember { MutableInteractionSource() }
    val ne by ia.collectIsFocusedAsState()
    // PDA me "Fshih tastierën": fusha merr fokusin (për skanerin dhe tastierën e PDA-së), por tastiera në ekran s'del
    val kontrolliTastieres = LocalSoftwareKeyboardController.current
    val pda by Opsionet.pda.collectAsState()
    val paTastiere by Opsionet.paTastiere.collectAsState()
    val fshihTastieren = pda && paTastiere
    LaunchedEffect(ne, fshihTastieren) { if (ne && fshihTastieren) { delay(40); kontrolliTastieres?.hide() } }
    LaunchedEffect(ia, fshihTastieren) {
        if (fshihTastieren) ia.interactions.collect { if (it is PressInteraction.Release) { delay(40); kontrolliTastieres?.hide() } }
    }
    val forma = RoundedCornerShape(rrezja)
    val vija = if (paVije) Color.Transparent else if (ne) n.accent else n.line
    val st = (stili ?: tx(16, 400)).copy(color = ngjyraTekstit ?: n.ink)
    val m = modifier.heightIn(min = lartesia).clip(forma).background(sfondi ?: n.surface, forma).border(if (ne && !paVije) 2.dp else 1.dp, vija, forma)
    val dekorimi: @Composable (@Composable () -> Unit) -> Unit = { brenda ->
        Row(Modifier.padding(horizontal = 14.dp).heightIn(min = lartesia), verticalAlignment = Alignment.CenterVertically) {
            if (ikona != null) { Icon(ikona, null, Modifier.size(20.dp), tint = n.faint); Spacer(Modifier.width(10.dp)) }
            Box(Modifier.weight(1f)) {
                // Hyrja 59 (pronari, foto e "Sasia"): te fushat me tekst në mes, kursori dilte mbi "0" e zbehtë; me fokus ajo fshihet
                if (vlera.isEmpty() && !(ne && st.textAlign == androidx.compose.ui.text.style.TextAlign.Center))
                    Text(placeholder, style = (stiliPlaceholder ?: st).copy(color = n.faint), maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.fillMaxWidth().align(Alignment.CenterStart))
                brenda()
            }
            if (djathtas != null) { Spacer(Modifier.width(8.dp)); djathtas() }
        }
    }
    val vt = if (fjalekalim) PasswordVisualTransformation() else VisualTransformation.None
    val ko = KeyboardOptions(keyboardType = if (fjalekalim) KeyboardType.Password else tastiera, imeAction = veprimi)
    val mf = if (fokusi != null) m.focusRequester(fokusi) else m
    // Hyrja 133: KeyboardActions me onAny e zëvendëson veprimin e zakonshëm, ndaj te fushat pa kurVeprim butoni i tastierës s'bënte asgjë:
    // "Done" (✓) s'e mbyllte tastierën te kërkimet dhe "Next" (→) s'kalonte te fusha tjetër
    val veprimet = KeyboardActions(onAny = { kurVeprim?.invoke(); if (kurVeprim == null || vazhdo) defaultKeyboardAction(veprimi) })
    if (formato == null) {
        BasicTextField(
            value = vlera, onValueChange = ndrysho, singleLine = true, readOnly = vetemLexim,
            textStyle = st, cursorBrush = SolidColor(n.accent), interactionSource = ia, visualTransformation = vt,
            keyboardOptions = ko, keyboardActions = veprimet, modifier = mf, decorationBox = dekorimi
        )
        return
    }
    // Fusha me formatim gjatë shkrimit (data DD-MM-VV): fusha e mban vetë kursorin. Më parë thirrësi e shtonte vizën ("23" → "23-"),
    // por kursori mbetej para saj dhe shifra e radhës hynte para vizës ("0", "1" jepnin "23-10" në vend të "23-01").
    var tv by remember { mutableStateOf(TextFieldValue(vlera, TextRange(vlera.length))) }
    val shfaqur = if (tv.text == vlera) tv else TextFieldValue(vlera, TextRange(vlera.length)) // ndryshim nga jashtë: kursori në fund
    BasicTextField(
        value = shfaqur, onValueChange = { v ->
            val f = formato(v.text, shfaqur.text)
            tv = if (f == v.text) v else TextFieldValue(f, TextRange(kursoriPasFormatimit(v, f)))
            if (f != vlera) ndrysho(f)
        }, singleLine = true, readOnly = vetemLexim,
        textStyle = st, cursorBrush = SolidColor(n.accent), interactionSource = ia, visualTransformation = vt,
        keyboardOptions = ko, keyboardActions = veprimet, modifier = mf, decorationBox = dekorimi
    )
}

/** Kursori pas formatimit: pas po aq shkronjave/shifrave sa ishin para tij te teksti i shkruar, dhe pas vizave të shtuara menjëherë pas tyre */
fun kursoriPasFormatimit(v: TextFieldValue, f: String): Int {
    val k = v.text.take(v.selection.end.coerceIn(0, v.text.length)).count { it.isLetterOrDigit() }
    var pos = 0; var c = 0
    while (pos < f.length && c < k) { if (f[pos].isLetterOrDigit()) c++; pos++ }
    while (pos < f.length && !f[pos].isLetterOrDigit()) pos++
    return pos
}

// ---------------- Dritaret ----------------

/** Dritarja nga poshtë (si .dialog te web-i): qoshet 32 px, shiriti gri lart */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun Flete(mbyll: () -> Unit, content: @Composable ColumnScope.() -> Unit) {
    val n = N
    // Dita e re (pas mesnatës) pret derisa të mbyllet dritarja, që të mos humbet çfarë po shkruhet (edhe gjatë skanimit)
    DisposableEffect(Unit) { site.stoku.vendas.Dita.hapura++; onDispose { site.stoku.vendas.Dita.hapura-- } }
    // Gjatë skanimit me kamerë dritarja s'shfaqet (përndryshe mbetet mbi kamerën); gjendja e saj ruhet te thirrësi
    if (SkaneriIHapur.hapur) return
    val gjendja = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    ModalBottomSheet(
        onDismissRequest = mbyll, sheetState = gjendja,
        // Edhe kur përmbajtja është e gjatë (p.sh. "Çfarë ka të re"), dritarja s'shkon nën shiritin e orës dhe kamerën
        modifier = Modifier.statusBarsPadding().padding(top = 16.dp),
        shape = RoundedCornerShape(topStart = 32.dp, topEnd = 32.dp),
        containerColor = n.surface, contentColor = n.ink, scrimColor = n.overlay,
        dragHandle = { Box(Modifier.padding(top = 10.dp, bottom = 14.dp).size(40.dp, 5.dp).clip(RoundedCornerShape(3.dp)).background(n.track)) }
    ) {
        // Hyrja 141: dritarja e kthen dendësinë e telefonit; te Afatet mbetet ajo e faqes (.9, si web-i)
        androidx.compose.runtime.CompositionLocalProvider(androidx.compose.ui.platform.LocalDensity provides (LocalDendesiaEAfateve.current ?: androidx.compose.ui.platform.LocalDensity.current)) {
        Box {
            Column(
                Modifier.fillMaxWidth().verticalScroll(rememberScrollState()).padding(horizontal = 20.dp).padding(bottom = 20.dp).navigationBarsPadding().imePadding(),
                verticalArrangement = Arrangement.spacedBy(14.dp), content = content
            )
            // Hyrja 133: dritarja është një dritare më vete mbi ekranin, ndaj njoftimi i ekranit ("Shkruaj datën e skadimit…", "S'u ruajt…") dilte
            // prapa saj dhe s'shihej (dukej sikur "Ruaj" s'bën asgjë); tani del edhe këtu, mbi butonin e fundit
            Box(Modifier.matchParentSize().navigationBarsPadding().imePadding(), contentAlignment = Alignment.BottomCenter) { ToastPamja(poshte = 88.dp) }
        }
        }
    }
}

/** Konfirmimi (si konfirmo() te web-i): titulli, teksti, "Anulo" + veprimi */
@Composable
fun Konfirmo(titulli: String, teksti: String, veprimi: String, rrezik: Boolean = true, vonesa: Int = 0, mbyll: () -> Unit, po: () -> Unit) {
    val n = N
    // v268: vonesa = sekonda para se butoni i veprimit aktivizohet (si te web-i: "Fshi të gjitha (5)")
    var mbetur by remember { mutableStateOf(vonesa) }
    LaunchedEffect(Unit) { while (mbetur > 0) { delay(1000); mbetur-- } }
    Dialog(onDismissRequest = mbyll) {
        Column(Modifier.clip(RoundedCornerShape(24.dp)).background(n.surface).padding(22.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Text(titulli, style = tx(20, 700, n.ink, -0.02))
            Text(teksti, style = tx(15, 400, n.ink2))
            Row(Modifier.fillMaxWidth().padding(top = 8.dp), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                // v269: me numërim 0.7 / 1.3 dhe 10 brenda, që "Fshi të gjitha (5)" të mos pritet edhe në telefona të ngushtë (si te web-i)
                val b = if (vonesa > 0) 10.dp else 16.dp
                Buton("Anulo", mbyll, Modifier.weight(if (vonesa > 0) 0.7f else 1f), lloji = "dyte", brenda = b)
                Buton(if (mbetur > 0) "$veprimi ($mbetur)" else veprimi, { if (mbetur <= 0) { mbyll(); po() } }, Modifier.weight(if (vonesa > 0) 1.3f else 1f),
                    aktiv = mbetur <= 0, lloji = if (rrezik) "kuqe" else "kryesor", brenda = b)
            }
        }
    }
}

/**
 * Si rememberCoroutineScope(), por një gabim i papritur në një veprim (p.sh. Firebase pa internet) del si
 * "Diçka s'shkoi mirë" në vend që ta mbyllë aplikacionin. Mbyllet bashkë me ekranin, si ai i Compose-it.
 */
@Composable
fun rememberFusha(): CoroutineScope {
    val baza = rememberCoroutineScope()
    return remember(baza) { CoroutineScope(baza.coroutineContext + SupervisorJob(baza.coroutineContext[Job]) + site.stoku.vendas.StokuApp.trajtuesi(true)) }
}

// ---------------- Njoftimi i shkurtër (toast) ----------------

object Toast {
    private val _teksti = MutableStateFlow<Pair<String, Long>?>(null)
    val teksti: StateFlow<Pair<String, Long>?> get() = _teksti
    fun trego(t: String, ms: Long = 2600) { _teksti.value = t to ms }
    fun pastro() { _teksti.value = null }
    /** E heq vetëm nëse është ende ky tekst (p.sh. "Duke e gjetur…" kur s'del asnjë tekst tjetër pas tij). */
    fun pastro(t: String) { if (_teksti.value?.first == t) _teksti.value = null }
}

@Composable
fun ToastPamja(modifier: Modifier = Modifier, poshte: Dp = 90.dp) {
    val n = N
    val t by Toast.teksti.collectAsState()
    var duket by remember { mutableStateOf(false) }
    var teksti by remember { mutableStateOf("") }
    LaunchedEffect(t) {
        // null: e mbylli një ToastPamja tjetër (ekrani, dritarja dhe kamera kanë secila të vetën); pa këtë njoftimi mbetej i hapur
        val x = t ?: run { duket = false; return@LaunchedEffect }
        teksti = x.first; duket = true
        delay(x.second)
        duket = false
        Toast.pastro(x.first)
    }
    Box(modifier.fillMaxWidth().padding(bottom = poshte, start = 16.dp, end = 16.dp), contentAlignment = Alignment.BottomCenter) {
        AnimatedVisibility(duket, enter = fadeIn(), exit = fadeOut()) {
            Text(teksti, style = tx(14, 500, n.invFg), modifier = Modifier.shadow(8.dp, RoundedCornerShape(14.dp))
                .clip(RoundedCornerShape(14.dp)).background(n.invBg).padding(horizontal = 16.dp, vertical = 12.dp))
        }
    }
}

/** Titulli i seksionit (sb-section__title) me lidhje opsionale djathtas */
@Composable
fun TitulliISeksionit(titulli: String, modifier: Modifier = Modifier, djathtas: (@Composable () -> Unit)? = null) {
    Row(modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
        Text(titulli, style = tx(17, 700, N.ink, -0.01), modifier = Modifier.weight(1f))
        djathtas?.invoke()
    }
}

/** Ikona me katror me ngjyrë (folder-ikona / ngj-*) */
@Composable
fun IkonaMeNgjyre(ikona: ImageVector, ngj: String, madhesia: Dp = 40.dp, rrezja: Dp = 12.dp, ikonaMadhesia: Dp = 21.dp) {
    val (sf, ng) = N.ikonat[ngj] ?: N.ikonat["gri"]!!
    Box(Modifier.size(madhesia).clip(RoundedCornerShape(rrezja)).background(sf), contentAlignment = Alignment.Center) {
        Icon(ikona, null, Modifier.size(ikonaMadhesia), tint = ng)
    }
}

val PaddingFaqe = PaddingValues(horizontal = 20.dp)

@Composable
fun Hapesire(h: Dp) = Spacer(Modifier.height(h))

/**
 * v290 (pronari, si te web-i `.af-filtrat.fade-majtas/.fade-djathtas`): rresht horizontal që rrotullohet, me zbehje 28 dp në skaje,
 * vetëm në anën ku ka ende diçka të fshehur. Zëvendëson `.horizontalScroll(rememberScrollState())` te rreshtat me çipa.
 */
fun Modifier.rrotullimMeZbehje(): Modifier = this.then(Modifier.composed {
    val s = androidx.compose.foundation.rememberScrollState()
    val fade = with(androidx.compose.ui.platform.LocalDensity.current) { 28.dp.toPx() }
    Modifier
        .graphicsLayer { compositingStrategy = androidx.compose.ui.graphics.CompositingStrategy.Offscreen }
        .drawWithContent {
            drawContent()
            val f = minOf(fade, size.width / 3f)
            if (s.value > 2) drawRect(
                androidx.compose.ui.graphics.Brush.horizontalGradient(0f to Color.Transparent, 1f to Color.Black, startX = 0f, endX = f),
                size = androidx.compose.ui.geometry.Size(f, size.height), blendMode = androidx.compose.ui.graphics.BlendMode.DstIn)
            if (s.maxValue - s.value > 2) drawRect(
                androidx.compose.ui.graphics.Brush.horizontalGradient(0f to Color.Black, 1f to Color.Transparent, startX = size.width - f, endX = size.width),
                topLeft = androidx.compose.ui.geometry.Offset(size.width - f, 0f), size = androidx.compose.ui.geometry.Size(f, size.height),
                blendMode = androidx.compose.ui.graphics.BlendMode.DstIn)
        }
        .horizontalScroll(s)
})
