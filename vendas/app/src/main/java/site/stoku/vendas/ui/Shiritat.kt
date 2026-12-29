package site.stoku.vendas.ui

import android.os.Build
import android.view.Window
import android.view.WindowManager
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsControllerCompat

/**
 * Ekrani i plotë (edge-to-edge) pa komandat e vjetruara që i raporton Play Console (29.12.2026: setStatusBarColor, setNavigationBarColor,
 * LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES): enableEdgeToEdge() i AndroidX-it i ka brenda, edhe versioni 1.13.1. Prandaj MOS e rikthe.
 * E njëjta sjellje: ngjyrat e tejdukshme i jep tema (themes.xml, vlejnë para Android 15; pastaj sistemi i ka vetë), Android 9 dhe 10 marrin
 * "shortEdges" nga tema, Android 11+ ALWAYS këtu.
 */
object Shiritat {
    fun ekraniPlote(w: Window, erret: Boolean, kontrastiPoshte: Boolean) {
        WindowCompat.setDecorFitsSystemWindows(w, false)
        if (Build.VERSION.SDK_INT >= 29) { w.isStatusBarContrastEnforced = false; w.isNavigationBarContrastEnforced = kontrastiPoshte }
        ngjyraIkonave(w, erret)
    }

    /** Vetëm për aktivitetin, para se të shfaqet: përmbajtja del edhe prapa kamerës së ekranit */
    fun prapaKameres(w: Window) {
        if (Build.VERSION.SDK_INT >= 30) w.attributes.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
    }

    fun ngjyraIkonave(w: Window, erret: Boolean) {
        WindowInsetsControllerCompat(w, w.decorView).apply { isAppearanceLightStatusBars = !erret; isAppearanceLightNavigationBars = !erret }
    }
}
