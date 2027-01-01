package site.stoku.vendas

import android.app.Application
import android.content.Context
import com.google.firebase.FirebaseApp
import com.google.firebase.FirebaseOptions
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.FirebaseFirestoreSettings
import com.google.firebase.firestore.PersistentCacheSettings
import kotlinx.coroutines.CoroutineExceptionHandler

/**
 * Stoku: aplikacioni i telefonit (Android, pa WebView). Të njëjtat të dhëna si stoku.site (Firebase "stoku-appi"):
 * llogaria, dyqani (dyqane/{uid} + pjeset), lejet. Logjika e bashkimit është e njëjtë me web-in (moduli :logjika).
 */
class StokuApp : Application() {
    override fun onCreate() {
        super.onCreate()
        KohaKosoves.nis(this) // v282: ora e Kosovës për krejt aplikacionin
        app = this
        site.stoku.vendas.ui.Gjuha.nis(this) // web v355: gjuha e pamjes (Shqip / English)
        ruajRrezimet()
        nisFirebase(this)
        Njoftimet.krijoKanalin(this)
        // Pas një mbylljeje të papritur: pjesët e tjera nisen vetëm pasi përdoruesi ta ketë parë arsyen (MainActivity),
        // që aplikacioni të mos mbyllet prapë para se të lexohet
        val rrezimi = prefsOse("rrezimi_i_fundit", "")
        if (rrezimi.isEmpty()) nisModulet()
        try { Gabimet.nis(this, rrezimi) } catch (e: Exception) { }
    }

    /** Kur aplikacioni mbyllet nga një gabim: raporti i dërgohet administratorit dhe herën tjetër përdoruesit i tregohet (EkraniIRrezimit) */
    private fun ruajRrezimet() {
        val iMeparshmi = Thread.getDefaultUncaughtExceptionHandler()
        Thread.setDefaultUncaughtExceptionHandler { t, e ->
            try {
                // Hyrja 144 (pronari: "gabimet crash mu dergu automatikisht"): raporti te radha, dërgohet vetë (edhe pa u hapur aplikacioni)
                prefs(this).edit().putString("rrezimi_i_fundit", "po").commit()
                Gabimet.ngaRrezimi(this, t.name, e)
            } catch (x: Throwable) { }
            iMeparshmi?.uncaughtException(t, e)
        }
    }

    companion object {
        var moduletNisur = false
            private set
        /** Dyqani, sinkronizimi (me llogarinë), marketet dhe grupi */
        fun nisModulet() {
            if (moduletNisur) return
            moduletNisur = true
            Dyqani.nis(app)
            Sinkronizimi.nis(app)
            Merchandiseri.nis(app)
            Grupi.nis()
            Regjistri.nis(app) // kujtesa e produkteve: regjistri i përbashkët, pritja, grupi
            try { Push.nis() } catch (e: Exception) { } // njoftimet push (pa Firebase Messaging aplikacioni punon njësoj)
            Admini.nis() // vetëm për administratorin: të gjitha llogaritë dhe lejet
            pastroModeletAI()
        }

        /** Hyrja 134: AI në telefon (Gemma) u hoq (pronari: "leje veq opsionin 1 ... se spo bojke gemma"). Modeli i shkarkuar (2.6 ose 3.7 GB) ose
         *  shkarkimi i nisur fshihet nga telefoni; kur dosja s'ekziston s'bën asgjë. */
        private fun pastroModeletAI() = Thread {
            try {
                val dm = app.getSystemService(Context.DOWNLOAD_SERVICE) as android.app.DownloadManager
                for (m in listOf("gemma4-e4b", "gemma4-e2b")) prefsOse("ai_shkarkimi_$m", "").toLongOrNull()?.let { dm.remove(it); vendosPref("ai_shkarkimi_$m", "") }
                val dosja = java.io.File(app.getExternalFilesDir(null) ?: app.filesDir, "modelet")
                if (dosja.exists()) dosja.deleteRecursively()
            } catch (e: Exception) { }
        }.start()

        /**
         * Rrjeta e sigurisë për korutinat: një gabim i papritur (p.sh. nga Firebase ose interneti) s'e mbyll më krejt
         * aplikacionin. Gabimet e kodit raportohen vetë (Gabimet.ngaGabimi, Hyrja 144); kur vjen nga një veprim i
         * përdoruesit (meToast) i del "Diçka s'shkoi mirë".
         */
        fun trajtuesi(meToast: Boolean): CoroutineExceptionHandler = CoroutineExceptionHandler { _, e ->
            if (neProve) throw e // testet: gabimi duhet të duket
            android.util.Log.e("Stoku", "gabim i papritur", e)
            val raportuar = try { Gabimet.ngaGabimi(app, e) } catch (x: Throwable) { false }
            if (meToast) site.stoku.vendas.ui.Toast.trego(if (raportuar) "Diçka s'shkoi mirë. Na u raportua vetë dhe do ta rregullojmë së shpejti." else "Diçka s'shkoi mirë. Provo përsëri.", if (raportuar) 5000 else 3500)
        }

        private const val PREFS = "stoku"
        lateinit var app: Context
            private set
        /** Vetëm për testet (Robolectric): konteksti pa Firebase */
        fun vendosPerProve(c: Context) { app = c; neProve = true }
        /** Testet e pamjeve (Robolectric): pa dritaret që dalin vetë (p.sh. pyetja për njoftimet) */
        var neProve = false
        fun prefs(ctx: Context) = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        fun prefsOse(k: String, ose: String): String = prefs(app).getString(k, ose) ?: ose
        fun prefsOseB(k: String, ose: Boolean): Boolean = prefs(app).getBoolean(k, ose)
        fun vendosPref(k: String, v: String) { prefs(app).edit().putString(k, v).apply() }
        fun vendosPrefB(k: String, v: Boolean) { prefs(app).edit().putBoolean(k, v).apply() }

        // I njëjti projekt si web-i (çelësi është publik; mbrojtja = rregullat e Firestore-it). APP_ID është aplikacioni Android
        // i regjistruar te Firebase (fillimisht për aplikacionin e vjetër site.stoku.app): mos e fshi te Firebase Console.
        private const val PROJEKTI = "stoku-appi"
        private const val CELESI = "AIzaSyCttsCATjbQQ8LaspIb1BnFrsnzusKy6IY"
        /** Çelësi publik i Firebase-it (si te web-i; mbrojtja = rregullat), për thirrjet direkte të API-së */
        const val CELESI_PUBLIK = CELESI
        private const val APP_ID = "1:107114545225:android:c661e53203861d1877bf98"
        private const val DERGUESI = "107114545225"

        fun nisFirebase(ctx: Context) {
            if (FirebaseApp.getApps(ctx).isNotEmpty()) return
            val opt = FirebaseOptions.Builder()
                .setApplicationId(APP_ID)
                .setApiKey(CELESI)
                .setProjectId(PROJEKTI)
                .setGcmSenderId(DERGUESI)
                .setStorageBucket("$PROJEKTI.firebasestorage.app")
                .build()
            FirebaseApp.initializeApp(ctx, opt)
            // Kopja e Firestore-it në telefon: dëgjuesit punojnë edhe pa internet
            FirebaseFirestore.getInstance().firestoreSettings = FirebaseFirestoreSettings.Builder()
                .setLocalCacheSettings(PersistentCacheSettings.newBuilder().setSizeBytes(100L * 1024 * 1024).build())
                .build()
        }
    }
}
