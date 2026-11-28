package site.stoku.vendas.ui

import android.provider.Settings
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.platform.LocalContext

/**
 * Pronari (28.11.2026, dizajni "Stoku hyrja me ikona", ideja 4): sfondi i hyrjes është një mozaik i zbehtë me ikonat e Stoku-t
 * (folderat, ushqime e pije në forma të përgjithshme, pa marka) që rrëshqet shumë ngadalë drejt qoshes poshtë djathtas, pa fund.
 * Pllaka 6×6 qeliza (56 dp) me ikonat të përziera (e njëjta përzierje si te web-i: porta.js) zhvendoset saktësisht një pllakë
 * gjatë një cikli, ndaj s'ka kërcim. Lart duket pak më shumë, te fushat dhe butonat zbehet. Me animacionet e fikura (Qasshmëria): pa lëvizje.
 */
object MozaikuIkonave {
    val IKONAT = listOf(
        "M5 10h14l-1.5 9h-11zM9 10l3-6 3 6M9 14v2M12 14v2M15 14v2",
        "M10 2h4v3l1.5 2.5V20a2 2 0 0 1-2 2h-3a2 2 0 0 1-2-2V7.5L10 5zM8.5 11h7",
        "M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 1 8-1.6 6-6 10-9 10zM2 21c0-3 1.9-5.4 5.1-6",
        "M12 6.5c-1-2-3.5-2.5-5.5-1S3.5 10 4.5 14s3.5 7 5.5 7c1 0 1.5-.5 2-.5s1 .5 2 .5c2 0 4.5-3 5.5-7s0-7.5-2-8.5-4.5-.5-5.5 1.5zM12 6.5c0-2 1-3.5 3-4",
        "M9 2h6M10 2v3L8 8v12a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V8l-2-3V2M8 13h8",
        "M7 21h10V10a4 4 0 0 0 1-7.8C17 1.5 15 1 12 1S7 1.5 6 2.2A4 4 0 0 0 7 10z",
        "M12 2v20M3.3 7l17.4 10M20.7 7 3.3 17M9 4l3 2 3-2M9 20l3-2 3 2",
        "M4 21h16M5 21v-6h14v6M5 15c2 0 2-1.5 3.5-1.5S10 15 12 15s2-1.5 3.5-1.5S17 15 19 15M12 11V7M12 4.5v.5",
        "M17 8h1a4 4 0 0 1 0 8h-1M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4zM6 2v2M10 2v2M14 2v2",
        "M12 2.7 6.3 8.4a8 8 0 1 0 11.4 0z",
        "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
        "M9 3h6v6h6v6h-6v6H9v-6H3V9h6z",
        "M12.6 2.6A2 2 0 0 0 11.2 2H4a2 2 0 0 0-2 2v7.2a2 2 0 0 0 .6 1.4l8.7 8.7a2.4 2.4 0 0 0 3.4 0l6.6-6.6a2.4 2.4 0 0 0 0-3.4zM7.5 7.5h.01",
        "M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z",
        "M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z",
        "M3 5v14M7 5v14M10 5v14M14 5v14M18 5v14M21 5v14",
        "M5 4h14a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM16 2v4M8 2v4M3 10h18",
        "M21 8 12 3 3 8v8l9 5 9-5zM3 8l9 5 9-5M12 13v8",
        "M10 17h4V5H2v12h3M14 9h4l4 4v4h-2M7.5 17.5a2 2 0 1 0 0 .01M17.5 17.5a2 2 0 1 0 0 .01",
        "M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 12h10",
        "M6 3.5l2 1.2 2-1.2 2 1.2 2-1.2 2 1.2 2-1.2-.8 17 -1.2 1-2-1.2-2 1.2-2-1.2-2 1.2-2-1.2-1.2-1zM9 10.5h6M9 14h4",
        "M7 5a5 2 0 0 0 10 0 5 2 0 0 0-10 0zM7 5v14a5 2 0 0 0 10 0V5M7 10h10M7 14.5h10",
        "M10 2h4v2c0 1.5 2 3 2 5.5 0 1.6-1 2.3-1 3.5s1 2 1 4V20a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2v-3c0-2 1-2.8 1-4s-1-1.9-1-3.5C8 7 10 5.5 10 4zM8.5 14h7",
        "M8 3h8l1 2v14l-1 2H8l-1-2V5zM7 7.5h10M7 16.5h10M11 3V1.8h2",
        "M7 8h10v13H7zM7 8l2-3h6l2 3M14 5l1.5-3H18M10 13.5h4",
        "M6 3h12v18H6zM6 9h12M6 15h12M12 3v18",
        "M4 5h16v2H4zM5 7h14l-1.8 14H6.8zM8.5 12.5h7",
        "M3 17 12 6l9 6v5zM3 17h18M8 13.5h.01M15 14.5h.01M11 15.5h.01",
        "M6 5h11v16H6zM17 5l2-2v16l-2 2M6 5l2-2h11M9 10h5M9 14h5"
    )
    const val T = 6
    const val QELIZA = 56f
    val KENDET = intArrayOf(-12, 0, 10, -6, 4, 14, -9, 7, -3)
    /** Përzierja e fiksuar e pllakës (LCG si te porta.js) */
    val PLLAKA: IntArray by lazy {
        val p = IntArray(T * T) { it % IKONAT.size }
        var fara = 7L
        for (j in p.size - 1 downTo 1) {
            fara = (fara * 1103515245L + 12345L) % 2147483648L
            val x = (fara % (j + 1)).toInt()
            val t = p[j]; p[j] = p[x]; p[x] = t
        }
        p
    }
    /** Zbehja sipas lartësisë (0 = lart, 1 = poshtë), si maska te dizajni */
    fun zbehja(y: Float): Float = when {
        y < 0.30f -> 1f - 0.1f * (y / 0.30f)
        y < 0.52f -> 0.9f - 0.68f * ((y - 0.30f) / 0.22f)
        y < 0.80f -> 0.22f - 0.06f * ((y - 0.52f) / 0.28f)
        else -> 0.16f + 0.14f * ((y - 0.80f) / 0.20f)
    }
}

@Composable
fun MozaikuIHyrjes(modifier: Modifier = Modifier, ngjyra: Color = Color(0xFF9AA6B8), dukshmeria: Float = 0.16f, sekondaPerQelize: Int = 14) {
    val ctx = LocalContext.current
    val paLevizje = remember { try { Settings.Global.getFloat(ctx.contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f } catch (e: Exception) { false } }
    val rruget = remember { MozaikuIkonave.IKONAT.map { PathParser().parsePathString(it).toPath() } }
    val t = if (paLevizje) 0f else {
        val tr = rememberInfiniteTransition(label = "mozaiku")
        val v by tr.animateFloat(0f, 1f, infiniteRepeatable(tween(sekondaPerQelize * MozaikuIkonave.T * 1000, easing = LinearEasing), RepeatMode.Restart), label = "zhvendosja")
        v
    }
    Canvas(modifier) {
        val q = MozaikuIkonave.QELIZA * density
        val pllaka = q * MozaikuIkonave.T
        val zh = -pllaka + pllaka * t
        val shk = 22f * density / 24f
        val kolona = (size.width / q).toInt() + MozaikuIkonave.T + 2
        val rreshta = (size.height / q).toInt() + MozaikuIkonave.T + 1
        for (r in 0 until rreshta) {
            val y0 = zh + r * q
            if (y0 > size.height || y0 + q < 0f) continue
            val alfa = dukshmeria * MozaikuIkonave.zbehja(((y0 + q / 2f) / size.height).coerceIn(0f, 1f))
            for (k in 0 until kolona) {
                val x0 = zh + k * q - (r % 2) * q / 2f // zig-zag (pronari): çdo rresht i dytë gjysmë qelize majtas, jo kolona drejt
                if (x0 > size.width || x0 + q < 0f) continue
                val c = (r % MozaikuIkonave.T) * MozaikuIkonave.T + (k % MozaikuIkonave.T)
                val rr = rruget[MozaikuIkonave.PLLAKA[c]]
                translate(x0 + (q - 22f * density) / 2f, y0 + (q - 22f * density) / 2f) {
                    rotate(MozaikuIkonave.KENDET[c % MozaikuIkonave.KENDET.size].toFloat(), pivot = androidx.compose.ui.geometry.Offset(11f * density, 11f * density)) {
                        scale(shk, shk, pivot = androidx.compose.ui.geometry.Offset.Zero) {
                            drawPath(rr, ngjyra.copy(alpha = alfa), style = Stroke(width = 1.7f, cap = StrokeCap.Round, join = StrokeJoin.Round))
                        }
                    }
                }
            }
        }
    }
}
