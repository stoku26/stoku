package site.stoku.ora

import android.app.Application
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.util.TypedValue
import android.view.ContextThemeWrapper
import androidx.test.core.app.ActivityScenario
import androidx.test.core.app.ApplicationProvider
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.io.File

/**
 * Google Play (24.12.2026) e refuzoi orën 1.0.27: "Your app does not show a 48x48dp app icon on a black background during app startup" (WO-V15).
 * Këtu: aplikacioni hapet me temën StokuHapja, sfondi i zi, ikona saktësisht 48 dp në mes, në orë të vogla (192 dp) dhe të mëdha (227 dp).
 */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [34], application = Application::class)
class HapjaOraTest {
    private val ctx: Context get() = ApplicationProvider.getApplicationContext()
    @org.junit.Before fun paServer() { Api.serveri = "http://127.0.0.1:1"; Rikthimi.perpara = false } // ekrani i kodit s'guxon ta pyesë serverin e vërtetë
    private fun vlera(attr: Int) = TypedValue().also { assertTrue(ContextThemeWrapper(ctx, R.style.StokuHapja).theme.resolveAttribute(attr, it, true)) }

    private fun kontrollo(emri: String) {
        val pm = ctx.packageManager.getActivityInfo(android.content.ComponentName(ctx, MainActivity::class.java), 0)
        assertEquals(R.style.StokuHapja, pm.themeResource)
        assertEquals(Color.BLACK, vlera(androidx.core.splashscreen.R.attr.windowSplashScreenBackground).data)
        assertEquals(R.drawable.hapja, vlera(androidx.core.splashscreen.R.attr.windowSplashScreenAnimatedIcon).resourceId)
        val dm = ctx.resources.displayMetrics
        val ana = dm.widthPixels
        val b = Bitmap.createBitmap(ana, ana, Bitmap.Config.ARGB_8888); b.eraseColor(Color.BLACK)
        ctx.getDrawable(R.drawable.hapja)!!.apply { setBounds(0, 0, ana, ana); draw(Canvas(b)) }
        // kufijtë e asaj që s'është krejt e zezë = ikona
        var x0 = ana; var x1 = -1; var y0 = ana; var y1 = -1
        for (y in 0 until ana) for (x in 0 until ana) if (b.getPixel(x, y) != Color.BLACK) { x0 = minOf(x0, x); x1 = maxOf(x1, x); y0 = minOf(y0, y); y1 = maxOf(y1, y) }
        val pritet = 48 * dm.density
        assertEquals("gjerësia", pritet, (x1 - x0 + 1).toFloat(), 2f)
        assertEquals("lartësia", pritet, (y1 - y0 + 1).toFloat(), 2f)
        assertEquals("në mes", (ana - 1) / 2f, (x0 + x1) / 2f, 1.5f)
        assertEquals("në mes", (ana - 1) / 2f, (y0 + y1) / 2f, 1.5f)
        File("build/pamjet").mkdirs()
        File("build/pamjet/ora-0-hapja-$emri.png").outputStream().use { b.compress(Bitmap.CompressFormat.PNG, 100, it) }
    }
    @Test @Config(qualifiers = "w192dp-h192dp-round-xhdpi") fun oraEVogel() = kontrollo("192")
    @Test @Config(qualifiers = "w227dp-h227dp-round-xhdpi") fun oraEMadhe() = kontrollo("227")

    /** Hapja e vërtetë e aplikacionit me temën e re (Android 11 dhe Android 14): hapet dhe kalon te tema "Stoku" pa u rrëzuar */
    private fun hape() {
        ActivityScenario.launch(MainActivity::class.java).use { s ->
            s.onActivity { a ->
                assertNotNull(a.window.decorView)
                val v = TypedValue()
                assertTrue(a.theme.resolveAttribute(android.R.attr.windowBackground, v, true))
                assertEquals(Color.BLACK, v.data)
            }
        }
    }
    @Test @Config(sdk = [34], qualifiers = "w192dp-h192dp-round-xhdpi") fun hapet14() = hape()
    @Test @Config(sdk = [30], qualifiers = "w192dp-h192dp-round-xhdpi") fun hapet11() = hape()

    /**
     * Wear OS 6 (2.1.2027): kur ulet dora, aplikacioni mbetet përpara dhe onPause/onResume s'vijnë. Ekrani i fikur/ndezur duhet ta ketë të
     * njëjtin efekt: "Zhbëj" mbyllet (pauzat), ekrani i kodit pushon (perpara) dhe ngritja e dorës e rifreskon listën (n), vetëm një herë.
     */
    private fun doraUletDheNgrihet() {
        fun dergo(v: String) { ctx.sendBroadcast(android.content.Intent(v)); org.robolectric.Shadows.shadowOf(android.os.Looper.getMainLooper()).idle() }
        ActivityScenario.launch(MainActivity::class.java).use { s ->
            assertTrue(Rikthimi.perpara); val n = Rikthimi.n; val p = Rikthimi.pauzat
            dergo(android.content.Intent.ACTION_SCREEN_OFF); assertEquals(false, Rikthimi.perpara); assertEquals(p + 1, Rikthimi.pauzat); assertEquals(n, Rikthimi.n)
            dergo(android.content.Intent.ACTION_SCREEN_ON); assertTrue(Rikthimi.perpara); assertEquals(n + 1, Rikthimi.n)
            dergo(android.content.Intent.ACTION_SCREEN_ON); assertEquals("një rifreskim", n + 1, Rikthimi.n)
            s.moveToState(androidx.lifecycle.Lifecycle.State.STARTED); assertEquals(false, Rikthimi.perpara); assertEquals(p + 2, Rikthimi.pauzat)
            dergo(android.content.Intent.ACTION_SCREEN_ON); assertEquals("prapa s'dëgjohet", false, Rikthimi.perpara)
            s.moveToState(androidx.lifecycle.Lifecycle.State.RESUMED); assertTrue(Rikthimi.perpara); assertEquals(n + 2, Rikthimi.n)
        }
        assertEquals(false, Rikthimi.perpara)
    }
    @Test @Config(sdk = [34], qualifiers = "w227dp-h227dp-round-xhdpi") fun doraUletDheNgrihet14() = doraUletDheNgrihet()
    @Test @Config(sdk = [30], qualifiers = "w227dp-h227dp-round-xhdpi") fun doraUletDheNgrihet11() = doraUletDheNgrihet()
}
