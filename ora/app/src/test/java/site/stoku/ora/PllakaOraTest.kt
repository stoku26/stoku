package site.stoku.ora

import android.app.Application
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.os.Looper
import android.view.View
import android.view.ViewGroup
import android.widget.FrameLayout
import android.widget.TextView
import androidx.wear.protolayout.ResourceBuilders
import androidx.wear.tiles.renderer.TileRenderer
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.io.File
import java.time.LocalDate
import java.util.concurrent.Executor
import kotlin.math.hypot

/** Play WO-V16/WO-V1: pllaka (Tile) e plotë brenda rrethit të ekranit, te ora e vogël (192 dp), e madhe (227 dp) dhe me shkronja të mëdha */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [34], application = Application::class)
class PllakaOraTest {
    private fun tekstet(v: View): List<TextView> = if (v is TextView) listOf(v) else if (v is ViewGroup) (0 until v.childCount).flatMap { tekstet(v.getChildAt(it)) } else emptyList()

    private fun kontrollo(emri: String, paLidhur: Boolean = false, vjeter: Boolean = false) {
        val app = RuntimeEnvironment.getApplication()
        val dm = app.resources.displayMetrics; val ana = dm.widthPixels
        val fs = app.resources.configuration.fontScale
        val s = Robolectric.buildService(StokuTile::class.java).create().get()
        val d = LocalDate.now()
        fun a(i: Int, n: Long) = Afat("a$i", "Kos", "389", d.plusDays(n).toString(), 4, "F")
        val l = if (paLidhur) null else Lista(d.toString(), (1..12).map { a(it, 0) }, listOf(a(20, 3), a(21, 4)), 12, 14, listOf(a(30, -1)), true, "besa", if (vjeter) d.minusDays(1).toString() else d.toString())
        val tile = s.tile(l, (ana / dm.density).toInt(), fs)
        val rrenja = FrameLayout(app)
        val menjehere = Executor { it.run() }
        val f = TileRenderer(app, menjehere) { }.inflateAsync(
            tile.tileTimeline!!.timelineEntries[0].layout!!, ResourceBuilders.Resources.Builder().setVersion(StokuTile.VERSIONI).build(), rrenja)
        for (i in 0 until 100) { shadowOf(Looper.getMainLooper()).idle(); if (f.isDone) break; Thread.sleep(50) }
        f.get()
        rrenja.measure(View.MeasureSpec.makeMeasureSpec(ana, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(ana, View.MeasureSpec.EXACTLY))
        rrenja.layout(0, 0, ana, ana)
        val b = Bitmap.createBitmap(ana, ana, Bitmap.Config.ARGB_8888); b.eraseColor(Color.BLACK); rrenja.draw(Canvas(b))
        File("build/pamjet").mkdirs()
        File("build/pamjet/ora-pllaka-$emri.png").outputStream().use { b.compress(Bitmap.CompressFormat.PNG, 100, it) }
        val t = tekstet(rrenja).map { it.text.toString() }; assertTrue("tekstet: $t", t.size >= (if (paLidhur) 2 else 4))
        if (paLidhur) assertTrue("$t", t.contains(Gjuha.t("Hap Stoku")) && !t.contains(Gjuha.t("Shiko listën"))) // s'ka ende listë për të parë
        if (vjeter) assertTrue("$t", t.contains(Gjuha.t("Pa lidhje · lista e " + dataShkurt(d.minusDays(1).toString()))))
        // asnjë pikë e vizatuar jashtë rrethit (skaji i ekranit), me 2 dp hapësirë
        val r = ana / 2f; var jashte = 0
        for (y in 0 until ana) for (x in 0 until ana) if (b.getPixel(x, y) != Color.BLACK && hypot(x + 0.5f - r, y + 0.5f - r) > r - 2 * dm.density) jashte++
        assertTrue("$emri: $jashte pika jashtë rrethit", jashte == 0)
    }
    @Test @Config(qualifiers = "w192dp-h192dp-round-xhdpi") fun eVogel() = kontrollo("192")
    @Test @Config(qualifiers = "w192dp-h192dp-round-xhdpi", fontScale = 1.3f) fun ePalidhur() = kontrollo("192-e-palidhur", paLidhur = true)
    @Test @Config(qualifiers = "w192dp-h192dp-round-xhdpi") fun eDjeshme() = kontrollo("192-e-djeshme", vjeter = true)
    @Test @Config(qualifiers = "w192dp-h192dp-round-xhdpi", fontScale = 1.3f) fun eVogelShkronjaTeMedha() = kontrollo("192-shkronja-te-medha")
    @Test @Config(qualifiers = "w227dp-h227dp-round-xhdpi") fun eMadhe() = kontrollo("227")
    @Test @Config(qualifiers = "w227dp-h227dp-round-xhdpi", fontScale = 1.3f) fun eMadheShkronjaTeMedha() = kontrollo("227-shkronja-te-medha")
}
