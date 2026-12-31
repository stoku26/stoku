package site.stoku.ora

import android.app.Application

/** v282: aplikacioni i orës (edhe pllaka dhe komplikacioni): ora e Kosovës që në nisje */
class StokuOraApp : Application() {
    override fun onCreate() {
        super.onCreate()
        // Web v386: rrëzimi i raportohet vetë administratorit (Gabimet.kt); pastaj vazhdon trajtuesi i sistemit (edhe Play Console e merr)
        val iMeparshmi = Thread.getDefaultUncaughtExceptionHandler()
        Thread.setDefaultUncaughtExceptionHandler { t, e ->
            try { Gabimet.ngaRrezimi(this, t.name, e) } catch (x: Throwable) { }
            iMeparshmi?.uncaughtException(t, e)
        }
        KohaKosoves.nis(this)
        Gjuha.nis(this) // edhe pllaka dhe komplikacioni (shërbimet) e marrin gjuhën
    }
}
