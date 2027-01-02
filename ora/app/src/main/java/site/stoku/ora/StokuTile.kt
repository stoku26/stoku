package site.stoku.ora

import androidx.concurrent.futures.CallbackToFutureAdapter
import androidx.wear.protolayout.ActionBuilders
import androidx.wear.protolayout.ColorBuilders.argb
import androidx.wear.protolayout.DimensionBuilders.dp
import androidx.wear.protolayout.DimensionBuilders.expand
import androidx.wear.protolayout.DimensionBuilders.sp
import androidx.wear.protolayout.LayoutElementBuilders
import androidx.wear.protolayout.ModifiersBuilders
import androidx.wear.protolayout.ResourceBuilders
import androidx.wear.protolayout.TimelineBuilders
import androidx.wear.tiles.RequestBuilders
import androidx.wear.tiles.TileBuilders
import androidx.wear.tiles.TileService
import com.google.common.util.concurrent.ListenableFuture
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeoutOrNull

// Tile: rrëshqit ekranin e orës dhe sheh sa produkte skadojnë sot. Prekja e hap aplikacionin.
class StokuTile : TileService() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)

    override fun onDestroy() {
        scope.cancel()
        super.onDestroy()
    }

    override fun onTileRequest(requestParams: RequestBuilders.TileRequest): ListenableFuture<TileBuilders.Tile> =
        CallbackToFutureAdapter.getFuture { c ->
            scope.launch {
                // gabimi i papritur kthehet te sistemi (më parë e rrëzonte aplikacionin dhe tile-i mbetej pa përgjigje)
                try {
                    val lista = withTimeoutOrNull(12000) { Api.merrMeCache(this@StokuTile) } ?: Api.listaERuajtur(this@StokuTile)
                    val p = requestParams.deviceConfiguration
                    c.set(tile(lista, p.screenHeightDp, p.fontScale))
                } catch (e: kotlinx.coroutines.CancellationException) { c.setCancelled() } catch (e: Exception) { c.setException(e) }
            }
            "stoku-tile"
        }

    override fun onTileResourcesRequest(requestParams: RequestBuilders.ResourcesRequest): ListenableFuture<ResourceBuilders.Resources> =
        CallbackToFutureAdapter.getFuture { c ->
            c.set(ResourceBuilders.Resources.Builder().setVersion(VERSIONI).build())
            "stoku-burimet"
        }

    private fun teksti(t: String, madhesia: Float, ngjyra: Int, trashe: Boolean = false, rreshta: Int = 2) =
        LayoutElementBuilders.Text.Builder()
            .setText(Gjuha.t(t))
            .setMaxLines(rreshta)
            .setMultilineAlignment(LayoutElementBuilders.TEXT_ALIGN_CENTER)
            .setFontStyle(
                LayoutElementBuilders.FontStyle.Builder()
                    .setSize(sp(madhesia))
                    .setColor(argb(ngjyra))
                    .setWeight(if (trashe) LayoutElementBuilders.FONT_WEIGHT_BOLD else LayoutElementBuilders.FONT_WEIGHT_NORMAL)
                    .build()
            )
            .build()

    private fun hapesire(h: Float) = LayoutElementBuilders.Spacer.Builder().setHeight(dp(h)).build()

    /**
     * lartesia = ekrani në dp (orët e rrumbullakëta: 192 deri 240), shkalla = madhësia e shkronjave të sistemit. Play WO-V16/WO-V1: asgjë s'guxon
     * të pritet nga skaji i rrumbullakët, prandaj te ora e vogël ose me shkronja të mëdha pllaka del e ngjeshur.
     */
    internal fun tile(l: Lista?, lartesia: Int, shkalla: Float): TileBuilders.Tile {
        val f = if (shkalla > 0f) shkalla else 1f
        val ngjeshur = lartesia < 215 || f > 1.05f
        val pakVend = lartesia / f < 170f // ora e vogël me shkronja të mëdha: vetëm numri, të skaduarat dhe butoni
        val hap = ActionBuilders.LaunchAction.Builder()
            .setAndroidActivity(
                ActionBuilders.AndroidActivity.Builder()
                    .setPackageName(packageName)
                    .setClassName(MainActivity::class.java.name)
                    .build()
            )
            .build()
        val klikim = ModifiersBuilders.Clickable.Builder().setId("hap").setOnClick(hap).build()

        val kolona = LayoutElementBuilders.Column.Builder()
            .setHorizontalAlignment(LayoutElementBuilders.HORIZONTAL_ALIGN_CENTER)
        if (!pakVend) kolona.addContent(teksti("STOKU", if (ngjeshur) 12f else 13f, BARDHE, true)).addContent(hapesire(if (ngjeshur) 2f else 4f))
        if (l == null) {
            // Gjerësi e kufizuar: me shkronja të mëdha rreshti i parë e prekte gati skajin e rrumbullakët
            kolona.addContent(
                LayoutElementBuilders.Box.Builder().setWidth(dp(lartesia * 0.76f))
                    .addContent(teksti(if (Api.lidhur(this)) "Nuk ka lidhje" else "Hape Stoku për ta lidhur me telefonin", 15f, GRI, rreshta = 3)).build()
            )
        } else {
            kolona.addContent(teksti(l.sot.size.toString(), if (ngjeshur) 34f else 52f, if (l.sot.isEmpty()) GJELBER else VERDHE, true))
                .addContent(teksti(if (l.sot.size == 1) "skadon sot" else "skadojnë sot", if (ngjeshur) 14f else 17f, BARDHE, true))
            if (l.skaduara > 0) kolona.addContent(hapesire(2f)).addContent(teksti(if (l.skaduara == 1) "1 ka skaduar" else "${l.skaduara} kanë skaduar", if (ngjeshur) 13f else 14f, KUQE, true))
            val vjeter = l.eMarre.isNotBlank() && l.eMarre != java.time.LocalDate.now().toString()
            if (l.javaN > 0 && !vjeter && !pakVend) kolona.addContent(hapesire(2f)).addContent(teksti("+ ${l.javaN} këtë javë", if (ngjeshur) 12f else 13f, GRI))
            // Pa internet: lista e ruajtur një ditë tjetër (numrat janë sipas ditës së sotme, por pa produktet e shtuara ndërkohë)
            if (vjeter)
                kolona.addContent(hapesire(2f)).addContent(teksti("Pa lidhje · lista e " + dataShkurt(l.eMarre), 12f, GRI))
        }
        kolona.addContent(hapesire(if (ngjeshur) 6f else 10f))
            .addContent(
                LayoutElementBuilders.Box.Builder()
                    .setWidth(dp(if (ngjeshur) 100f else 120f))
                    .setHeight(dp(if (ngjeshur) 32f else 36f))
                    .setModifiers(
                        ModifiersBuilders.Modifiers.Builder()
                            .setBackground(
                                ModifiersBuilders.Background.Builder()
                                    .setColor(argb(VERDHE))
                                    .setCorner(ModifiersBuilders.Corner.Builder().setRadius(dp(18f)).build())
                                    .build()
                            )
                            .setClickable(klikim)
                            .build()
                    )
                    .addContent(teksti(if (l == null && !Api.lidhur(this)) "Hap Stoku" else "Shiko listën", if (ngjeshur) 12f else 14f, ZEZE, true)) // e palidhur: s'ka listë
                    .build()
            )

        val rrenja = LayoutElementBuilders.Box.Builder()
            .setWidth(expand())
            .setHeight(expand())
            .setHorizontalAlignment(LayoutElementBuilders.HORIZONTAL_ALIGN_CENTER)
            .setVerticalAlignment(LayoutElementBuilders.VERTICAL_ALIGN_CENTER)
            .setModifiers(ModifiersBuilders.Modifiers.Builder().setClickable(klikim).build())
            .addContent(kolona.build())
            .build()

        return TileBuilders.Tile.Builder()
            .setResourcesVersion(VERSIONI)
            .setFreshnessIntervalMillis(30 * 60 * 1000L)
            .setTileTimeline(TimelineBuilders.Timeline.fromLayoutElement(rrenja))
            .build()
    }

    companion object {
        const val VERSIONI = "1"
        const val VERDHE = 0xFFF5B70A.toInt()
        const val GJELBER = 0xFF3DDC84.toInt()
        const val GRI = 0xFF9AA0A8.toInt()
        const val BARDHE = 0xFFFFFFFF.toInt()
        const val KUQE = 0xFFFF5A4E.toInt()
        const val ZEZE = 0xFF111111.toInt()
    }
}
