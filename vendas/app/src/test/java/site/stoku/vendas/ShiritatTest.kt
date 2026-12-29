package site.stoku.vendas

import android.graphics.Color
import android.view.View
import android.view.Window
import android.view.WindowManager
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.SideEffect
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.compose.ui.window.DialogWindowProvider
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import site.stoku.vendas.ui.Shiritat

/**
 * Play Console (29.12.2026): pa setStatusBarColor/setNavigationBarColor. Shiritat duhet të mbeten të tejdukshëm edhe para Android 15 (nga tema),
 * te aktiviteti dhe te dritarja e plotë "Kontrollo fletën" (dikur dilte e zezë).
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [28, 30, 34], application = ProvaApp::class)
class ShiritatTest {
    @Suppress("DEPRECATION")
    private fun tejdukshem(ku: String, w: Window) {
        assertEquals("$ku: shiriti sipër", Color.TRANSPARENT, w.statusBarColor)
        assertEquals("$ku: shiriti poshtë", Color.TRANSPARENT, w.navigationBarColor)
        assertEquals("$ku: përmbajtja nën shirita", View.SYSTEM_UI_FLAG_LAYOUT_STABLE.takeIf { android.os.Build.VERSION.SDK_INT < 30 } ?: 0,
            w.decorView.systemUiVisibility and View.SYSTEM_UI_FLAG_LAYOUT_STABLE)
    }

    private fun prova(erret: Boolean) {
        val a = Robolectric.buildActivity(ComponentActivity::class.java)
        a.get().setTheme(R.style.Tema)
        val akt = a.setup().get()
        var dialogu: Window? = null
        Shiritat.ekraniPlote(akt.window, erret, kontrastiPoshte = true); Shiritat.prapaKameres(akt.window)
        akt.setContent {
            Dialog({}, DialogProperties(usePlatformDefaultWidth = false, decorFitsSystemWindows = false)) {
                val w = (LocalView.current.parent as? DialogWindowProvider)?.window
                SideEffect { w?.let { Shiritat.ekraniPlote(it, erret, kontrastiPoshte = false) }; dialogu = w }
                Box(Modifier.fillMaxSize())
            }
        }
        shadowOf(android.os.Looper.getMainLooper()).idle()
        tejdukshem("aktiviteti", akt.window)
        assertNotNull("dialogu u hap", dialogu)
        tejdukshem("dialogu", dialogu!!)
        val pritet = if (android.os.Build.VERSION.SDK_INT >= 30) WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
            else WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
        assertEquals("prapa kamerës", pritet, akt.window.attributes.layoutInDisplayCutoutMode)
        a.pause().stop().destroy()
    }

    @Test fun eCelet() = prova(false)
    @Test @Config(qualifiers = "night") fun eErret() = prova(true)
}
