package site.stoku.vendas.ui

import android.provider.Settings
import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.Orientation
import androidx.compose.foundation.gestures.scrollable
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.offset
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.unit.IntOffset
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.CompositingStrategy
import androidx.compose.ui.graphics.TransformOrigin
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.PointerEventType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.positionInParent
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/**
 * Hyrja 138 (pronari, ideja 7 "Kthehen si letra"): koka e Afateve kur lista ngjitet. Butonat e mëdhenj përkulen prapa dhe zhduken në vend,
 * pastaj të vegjlit kthehen një nga një pranë titullit; "Afatet" mbetet gjithmonë i shkruar. Të njëjtat masa si `afKoka` te app-tel.js (v379).
 */
@Stable
internal class KokaEAfateve(private val lista: LazyListState, private val dendesia: Float, val paLevizje: Boolean) {
    /** Vendi i rreshtit të butonave të mëdhenj (dp) brenda elementit të parë të listës, dhe lartësia (0 = pa asnjë leje) */
    var veprimetY by mutableFloatStateOf(16f)
    var veprimetL by mutableFloatStateOf(0f)
    var vogel by mutableStateOf(false)
        private set
    /** Lartësia e kërkimit bashkë me filtrat e zgjedhur (dp) */
    var kerkimiL by mutableFloatStateOf(66f)
    /** Hyrja 139: lista mbushet me vend bosh, që koka të mbetet e vogël kur filtri ose kërkimi gjen pak afate */
    var mbaj by mutableStateOf(false)
    private val pragu get() = if (veprimetL > 0f) maxOf(0f, veprimetL - 80f) + 68f else 48f
    var listaL by mutableFloatStateOf(0f)
    /** Pak afate me kokën e vogël: vendi bosh (dp) nën [n] karta (rreth 84 dp secila), që koka të mos kthehet e madhe gjatë filtrimit ose shkrimit.
     *  Si hapësirë e listës, jo si element: elementi që lexonte layoutInfo e rrëzonte listën */
    fun vendiBosh(n: Int) = if (mbaj) maxOf(0f, listaL - kerkimiL - n * 84f) else 0f

    /** Sa është ngjitur lista (dp); 0 kur lista është aq e shkurtër sa pragu s'arrihet: atëherë s'zhduket asgjë */
    fun ngjitja(): Float {
        if (lista.firstVisibleItemIndex > 0) return Float.MAX_VALUE
        val y = lista.firstVisibleItemScrollOffset / dendesia - (veprimetY - 16f)
        val i = lista.layoutInfo
        val f = i.visibleItemsInfo.lastOrNull() ?: return 0f
        val mbetur = i.totalItemsCount - 1 - f.index
        if (mbetur < 4) {
            val fundi = (f.offset + f.size * (1 + mbetur) + i.afterContentPadding - i.viewportEndOffset) / dendesia
            if (maxOf(0f, fundi) + y < pragu + 20f) return 0f
        }
        return y
    }

    fun paVeprime() { veprimetY = 16f; veprimetL = 0f }
    fun rifresko() { if (lista.firstVisibleItemIndex == 0 && lista.firstVisibleItemScrollOffset == 0) mbaj = false; val y = ngjitja(); vogel = y > pragu || (vogel && y > pragu - 24f) }
    fun zbehjaEButonave(vonesa: Float) = if (veprimetL <= 0f) 0f else ((ngjitja() - vonesa) / 88f).coerceIn(0f, 1f)
}

@Composable
internal fun rememberKokaEAfateve(lista: LazyListState): KokaEAfateve {
    val ctx = LocalContext.current
    val d = LocalDensity.current.density
    val k = remember(lista, d) {
        KokaEAfateve(lista, d, try { Settings.Global.getFloat(ctx.contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f } catch (e: Exception) { false })
    }
    LaunchedEffect(k) { snapshotFlow { k.ngjitja() to k.veprimetL }.collect { k.rifresko() } }
    return k
}

internal fun Modifier.vendiIVeprimeve(k: KokaEAfateve, dendesia: Float) = onGloballyPositioned {
    k.veprimetY = it.positionInParent().y / dendesia; k.veprimetL = it.size.height / dendesia
}

/** Hyrja 140 (pronari, video): përkulja si tkurrje, PA rrotullim 3D. Kamera 3D varet nga dendësia e ekranit: te telefoni i vërtetë karta blu zmadhohej
 *  sa krejt ekrani, dhe pamjet e provave s'e tregonin. MOS i kthe rrotullimet 3D. */
private fun kosinusi(shkalle: Float) = maxOf(0f, kotlin.math.cos(Math.toRadians(shkalle.toDouble())).toFloat())

/** Përkulet prapa dhe zbehet në vend; kur s'shihet më, s'merr prekje (por lista rrëshqet) dhe lexuesi i ekranit s'e lexon */
internal fun Modifier.perkulet(k: KokaEAfateve, u: () -> Float) =
    (if (k.vogel) this.clearAndSetSemantics {} else this).graphicsLayer {
        val x = u()
        alpha = 1f - x
        compositingStrategy = CompositingStrategy.ModulateAlpha // hija e kartës blu s'pritet
        if (x > 0f && !k.paLevizje) { scaleY = kosinusi(62f * x); transformOrigin = TransformOrigin(0.5f, 0f) }
    }.pointerInput(k) {
        awaitPointerEventScope {
            while (true) {
                val e = awaitPointerEvent(PointerEventPass.Initial)
                if (e.type == PointerEventType.Press && u() >= 1f) e.changes.forEach { it.consume() }
            }
        }
    }

internal class VeprimIVogel(val pershkrimi: String, val ikona: ImageVector, val kryesor: Boolean = false, val bej: () -> Unit)

/** Rreshti i titullit: "Afatet" gjithmonë, dhe butonat e vegjël kur të mëdhenjtë janë ngjitur */
@Composable
internal fun TitulliIAfateve(k: KokaEAfateve, veprimet: List<VeprimIVogel>) {
    val n = N
    val madhesia by animateFloatAsState(if (k.vogel) 24f else 26f, tween(220), label = "titulli")
    Row(Modifier.fillMaxWidth().padding(start = 20.dp, end = 20.dp, top = 12.dp).height(44.dp), verticalAlignment = Alignment.CenterVertically) {
        Text("Afatet", style = txF(madhesia, 700, n.ink).copy(letterSpacing = (-0.025f * madhesia).sp), maxLines = 1, softWrap = false)
        Row(Modifier.weight(1f).padding(start = 10.dp), horizontalArrangement = Arrangement.spacedBy(6.dp, Alignment.End)) {
            veprimet.forEachIndexed { i, v ->
                val p by animateFloatAsState(if (k.vogel) 1f else 0f,
                    if (k.vogel) tween(420, i * 60, CubicBezierEasing(0.2f, 0.8f, 0.3f, 1f)) else tween(180), label = "vogel")
                if (k.vogel || p > 0f) {
                    val forma = RoundedCornerShape(14.dp)
                    Box(Modifier.weight(1f, fill = false).widthIn(max = 40.dp).fillMaxWidth().height(40.dp).graphicsLayer {
                        alpha = p.coerceIn(0f, 1f)
                        if (!k.paLevizje) scaleX = kosinusi(95f * (1f - p))
                    }.clip(forma).background(if (v.kryesor) n.accent else n.surface).border(1.dp, if (v.kryesor) Color.Transparent else n.line, forma)
                        .clickable(enabled = k.vogel, onClick = v.bej)
                        .semantics(mergeDescendants = true) { contentDescription = Gjuha.t(v.pershkrimi); role = Role.Button },
                        contentAlignment = Alignment.Center) {
                        Icon(v.ikona, null, Modifier.size(19.dp), tint = if (v.kryesor) Color.White else n.ink)
                    }
                }
            }
        }
    }
}

/** Hyrja 139: kërkimi mbi listë. Lëviz me vendin e vet te lista ("filtrat") dhe ndalet nën titull; tërheqja mbi të e rrëshqet listën */
@Composable
internal fun KerkimiINgjitur(k: KokaEAfateve, lista: LazyListState, permbajtja: @Composable ColumnScope.() -> Unit) {
    val n = N
    val d = LocalDensity.current.density
    Column(Modifier.offset {
        val y = if (lista.firstVisibleItemIndex > 0) 0 else lista.layoutInfo.visibleItemsInfo.firstOrNull { it.key == "filtrat" }?.offset ?: lista.layoutInfo.viewportEndOffset
        IntOffset(0, maxOf(0, y))
    }.fillMaxWidth().onSizeChanged { k.kerkimiL = it.height / d }
        .drawBehind { if (k.vogel || k.veprimetL <= 0f) drawRect(n.bg) } // vetëm e ngjitur: përndryshe ia priste hijen kartës blu
        .scrollable(lista, Orientation.Vertical, reverseDirection = true).padding(start = 20.dp, end = 20.dp, top = 6.dp, bottom = 10.dp), content = permbajtja)
}
