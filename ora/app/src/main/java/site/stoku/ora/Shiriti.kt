package site.stoku.ora

import android.os.Build
import android.os.SystemClock
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.wear.compose.foundation.BasicSwipeToDismissBox
import androidx.wear.compose.foundation.SwipeToDismissKeys
import androidx.wear.compose.material.Chip
import androidx.wear.compose.material.ChipDefaults
import kotlinx.coroutines.delay

/**
 * Shiriti poshtë pas një veprimi: "Zhbëj" pas heqjes nga rafti, "U dërgua", ose gabimi i një heqjeje. Del MBI listën, që hapet menjëherë.
 *
 * Pronari (22.12.2026): "apet osht ka jet ne at ekranin zhbej ose undo qe osht kur klikon me hek diqka prej rafti". SHKAKU: konfirmimi ishte
 * ekran më vete dhe mbyllej me `delay(3000)`, që numëron vetëm kohën kur ora është zgjuar. Kur dora ulej menjëherë pas prekjes, ekrani fikej,
 * ora flinte dhe kur ktheheshe konfirmimi ishte ende aty (edhe pas orësh). Tash s'ka më ekran që mund të mbetet: lista shihet menjëherë, dhe
 * shiriti ikën pas 3 sekondash (ShiritiKoha) ose sapo fiket ekrani (vlen).
 * titulli përkthehet këtu; tekst shfaqet siç është (emri i produktit, ose tekst i përkthyer nga thirrësi).
 */
class Shiriti(val titulli: String, val tekst: String, val gabim: Boolean = false, val zhbej: (() -> Unit)? = null) {
    private val pauza = Rikthimi.pauzat
    /** Ekrani u fik (ose aplikacioni kaloi prapa) pasi doli shiriti: s'shihet më, as për një çast kur kthehesh. Gabimi e pret përdoruesin. */
    fun vlen(): Boolean = gabim || pauza == Rikthimi.pauzat
}

const val SHIRITI_MS = 3000L
const val SHIRITI_GABIM_MS = 6000L

/**
 * Kur ikën shiriti: pas 3 s (gabimi pas 6 s, vetëm kur ekrani është i ndezur). Matet edhe me orën e sistemit që numëron gjumin
 * (elapsedRealtime): `delay` ndalet kur ora fle, prandaj vetë s'mjafton.
 */
@Composable
fun ShiritiKoha(shiriti: Shiriti?, perpara: Boolean, mbyll: () -> Unit) {
    LaunchedEffect(shiriti, perpara) {
        val s = shiriti ?: return@LaunchedEffect
        if (!perpara) return@LaunchedEffect
        val ms = if (s.gabim) SHIRITI_GABIM_MS else SHIRITI_MS
        val deri = SystemClock.elapsedRealtime() + ms
        var kaluar = 0L
        while (kaluar < ms && SystemClock.elapsedRealtime() < deri) { delay(250); kaluar += 250 }
        mbyll()
    }
}

/** Pamja e shiritit: një buton i vetëm poshtë (me "Zhbëj"), me hije që të ndahet nga lista. 28 dp nga skaji dhe teksti në mes: qoshet s'priten
 *  nga ekrani i rrumbullakët. */
@Composable
fun BoxScope.ShiritiPoshte(s: Shiriti, mbyll: () -> Unit) {
    val ngjyra = if (s.gabim) Kuqe else Gjelber
    Box(
        Modifier.align(Alignment.BottomCenter).fillMaxWidth()
            .background(Brush.verticalGradient(0f to Color.Transparent, 0.35f to Color(0xF0000000), 1f to Color.Black))
            .padding(start = 31.dp, end = 31.dp, top = 24.dp, bottom = 28.dp)
            .semantics { liveRegion = LiveRegionMode.Polite },
        contentAlignment = Alignment.Center,
    ) {
        Chip(
            modifier = Modifier.fillMaxWidth(),
            onClick = { val z = s.zhbej; mbyll(); z?.invoke() }, // pa "Zhbëj": prekja vetëm e mbyll
            label = { Text(if (s.zhbej != null) "↶  " + Gjuha.t("Zhbëj") else (if (s.gabim) "" else "✓ ") + Gjuha.t(s.titulli), maxLines = if (s.gabim) 2 else 1, overflow = TextOverflow.Ellipsis,
                fontWeight = FontWeight.Bold, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth(), color = if (s.zhbej != null) Verdhe else if (s.gabim) Color(0xFFFFA39B) else Color.White, perkthe = false) },
            secondaryLabel = { Text(if (s.zhbej != null) "✓ " + Gjuha.t(s.titulli) + ": " + s.tekst else s.tekst, maxLines = if (s.zhbej != null || s.gabim) 1 else 2,
                overflow = TextOverflow.Ellipsis, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth(), color = if (s.gabim) Color.White else Color(0xFF9BE7B9), perkthe = false) },
            colors = ChipDefaults.chipColors(backgroundColor = Kartela, contentColor = Color.White, secondaryContentColor = Gri),
            border = ChipDefaults.chipBorder(borderStroke = BorderStroke(1.dp, ngjyra.copy(alpha = 0.55f))),
        )
    }
}

/**
 * Rrëshqitja djathtas = mbrapa. Në Wear OS 6 (API 36) e jep vetë sistemi (BackHandler). Në orët më të vjetra sistemi e mbyllte krejt
 * aplikacionin edhe nga ekranet e brendshme (produkti, kërkimi, Cilësimet): këtu rrëshqitet vetëm ekrani i hapur dhe poshtë shihet ai nga
 * erdhe, si te SwipeDismissableNavHost i Google-it. Te lista kryesore (para = null) rrëshqitja mbetet e sistemit: mbyll aplikacionin.
 */
@Composable
fun MeRreshqitje(tani: Pamja, para: Pamja?, mbrapa: () -> Unit, api: Int = Build.VERSION.SDK_INT, ekrani: @Composable (Pamja) -> Unit) {
    if (api >= 36) { ekrani(tani); return }
    BasicSwipeToDismissBox(onDismissed = mbrapa, userSwipeEnabled = para != null, backgroundKey = para ?: SwipeToDismissKeys.Background, contentKey = tani) { prapa ->
        if (!prapa) ekrani(tani) else if (para != null) ekrani(para)
    }
}
