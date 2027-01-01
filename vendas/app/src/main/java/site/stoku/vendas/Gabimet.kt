package site.stoku.vendas

import android.app.job.JobInfo
import android.app.job.JobParameters
import android.app.job.JobScheduler
import android.app.job.JobService
import android.content.ComponentName
import android.content.Context
import android.os.Build
import com.google.firebase.auth.FirebaseAuth
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineExceptionHandler
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.async
import kotlinx.coroutines.cancel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.tasks.await
import kotlinx.coroutines.withTimeoutOrNull
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

/**
 * Hyrja 144 (web v386). Pronari: "gabimet crash mu dergu automatikisht edhe me u njoftu perdoruesi per problemin edhe me tregu qe u dergu ...
 * e nese ska internet, kur te lidhet ne internet masanej". Si gabimet.js te web-i:
 *  - rrëzimi (StokuApp.ruajRrezimet) ruhet te radha në telefon dhe dërgohet te stoku-push /gabimi; pa internet pret, dhe GabimetJob e dërgon sapo
 *    të ketë internet, edhe kur aplikacioni s'hapet më. Serveri i heq vlerat nga mesazhi (emra produktesh, data, barkode).
 *  - administratori: lista për Cilësimet → Gabimet (GET /gabimet), që shihet vetëm kur ka gabime.
 * S'varet nga pjesët e tjera të aplikacionit (Dyqani, Grupi, Push): ato mund të jenë vetë arsyeja e rrëzimit.
 */
object Gabimet {
    private const val RADHA = "gabimet_radha"
    private const val MAKS = 10
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO + CoroutineExceptionHandler { _, _ -> })
    private val mbyllja = Mutex()
    private val kyci = Any()

    /** Raporti i rrëzimit të fundit (për ekranin pas rrëzimit): "" | "duke" | "derguar" | "pret" (pa internet) */
    val gjendja = MutableStateFlow("")

    // ---------------- Radha ----------------
    private fun lexo(ctx: Context): JSONArray = try { JSONArray(StokuApp.prefs(ctx).getString(RADHA, "[]") ?: "[]") } catch (e: Exception) { JSONArray() }
    /** commit (jo apply): procesi po mbyllet */
    private fun ruaj(ctx: Context, l: JSONArray) { StokuApp.prefs(ctx).edit().putString(RADHA, l.toString()).commit() }
    fun neRadhe(ctx: Context): Int = lexo(ctx).length()

    /** Gjurma: 40 rreshtat e parë dhe 12 pas çdo "Caused by" (emrat e klasave janë të shkurtuar nga R8; i kthen "mapping"-u i ndërtimit) */
    fun gjurma(threadi: String, e: Throwable): String {
        val sw = java.io.StringWriter(); e.printStackTrace(java.io.PrintWriter(sw))
        val rr = sw.toString().lines().map { it.trim() }.filter { it.isNotEmpty() }
        val zgjedhur = java.util.TreeSet<Int>()
        for (i in 0 until minOf(40, rr.size)) zgjedhur.add(i)
        rr.forEachIndexed { i, r -> if (r.startsWith("Caused by") && zgjedhur.size < 75) for (j in i until minOf(i + 12, rr.size)) zgjedhur.add(j) }
        return ("thread $threadi\n" + zgjedhur.joinToString("\n") { rr[it].take(400) }).take(8000)
    }

    fun shto(ctx: Context, teksti: String, versioni: String = BuildConfig.VERSION_NAME, tani: Long = System.currentTimeMillis()) = synchronized(kyci) {
        val l = lexo(ctx)
        for (i in 0 until l.length()) { // i njëjti gabim prapë (p.sh. mbyllet sa herë hapet): numërohet
            val o = l.optJSONObject(i) ?: continue
            if (o.optString("teksti") == teksti && o.optString("v") == versioni) { o.put("n", o.optInt("n", 1) + 1).put("koha", tani); ruaj(ctx, l); return@synchronized }
        }
        val prodhuesi = Build.MANUFACTURER.orEmpty(); val modeli = Build.MODEL.orEmpty()
        l.put(JSONObject().put("ku", "android").put("v", versioni).put("teksti", teksti).put("koha", tani).put("n", 1)
            .put("pajisja", if (modeli.startsWith(prodhuesi, ignoreCase = true)) modeli else "$prodhuesi $modeli")
            .put("sistemi", "Android ${Build.VERSION.RELEASE} (API ${Build.VERSION.SDK_INT})"))
        while (l.length() > MAKS) l.remove(0)
        ruaj(ctx, l)
    }

    // ---------------- Nga vijnë ----------------
    /** Nga trajtuesi i rrëzimeve, ndërsa procesi po mbyllet: vetëm ruajtja dhe puna në sfond */
    fun ngaRrezimi(ctx: Context, threadi: String, e: Throwable) { shto(ctx, gjurma(threadi, e)); GabimetJob.planifiko(ctx) }

    /** A është gabim i kodit (jo interneti, Firebase-i pa lidhje ose një punë e anuluar)? */
    fun iKodit(e: Throwable): Boolean {
        var x: Throwable? = e; var i = 0
        while (x != null && i++ < 8) {
            if (x is java.io.IOException || x is CancellationException || x is com.google.firebase.FirebaseException) return false
            x = x.cause
        }
        return true
    }
    private val raportuar = HashSet<String>()
    /** Gabimi i ndalur pa e mbyllur aplikacionin (StokuApp.trajtuesi) → a po raportohet; i njëjti një herë për çdo hapje */
    fun ngaGabimi(ctx: Context, e: Throwable): Boolean {
        if (!iKodit(e)) return false
        val t = gjurma("ndalur", e)
        synchronized(kyci) { if (raportuar.size >= 5 || !raportuar.add(t.lines().take(5).joinToString("|"))) return false }
        shto(ctx, t); GabimetJob.planifiko(ctx)
        scope.launch { dergo(ctx) }
        return true
    }

    /** Në nisje të aplikacionit: çka mbeti pa u dërguar */
    fun nis(ctx: Context, rrezimi: String) {
        // Rrëzimi i ruajtur nga një version para Hyrjes 144 (pa radhë): raportohet edhe ai ("versioni 1.0.84\nthread main\n…")
        if (rrezimi.startsWith("versioni ")) {
            shto(ctx, rrezimi.substringAfter('\n'), rrezimi.lineSequence().first().removePrefix("versioni ").trim())
            StokuApp.prefs(ctx).edit().putString("rrezimi_i_fundit", "po").commit()
        }
        if (neRadhe(ctx) == 0) { gjendja.value = if (rrezimi.isEmpty()) "" else "derguar"; return }
        gjendja.value = "duke"
        GabimetJob.planifiko(ctx)
        scope.launch { dergo(ctx) }
    }

    // ---------------- Dërgimi ----------------
    /** true: radha u zbraz */
    suspend fun dergo(ctx: Context): Boolean = mbyllja.withLock {
        var fundi: Boolean? = null
        while (fundi == null) fundi = dergoPjesen(ctx)
        fundi
    }
    /** Deri në 5 raporte → true: s'ka më; false: provohet më vonë; null: ka edhe të tjera */
    private suspend fun dergoPjesen(ctx: Context): Boolean? {
        val l = synchronized(kyci) { lexo(ctx) }
        if (l.length() == 0) { if (gjendja.value.isNotEmpty()) gjendja.value = "derguar"; return true }
        gjendja.value = "duke"
        val pjesa = JSONArray(); for (i in 0 until minOf(5, l.length())) pjesa.put(l.get(i))
        val (st, _) = thirr("POST", "/gabimi", JSONObject().put("gabimet", pjesa))
        // 400/413: serveri s'do ta pranojë kurrë; të tjerat (pa internet, i zënë) provohen më vonë
        if (st !in 200..299 && st != 400 && st != 413) { gjendja.value = "pret"; return false }
        synchronized(kyci) {
            val tani = lexo(ctx); val mbeten = JSONArray()
            val shkuan = (0 until pjesa.length()).map { pjesa.get(it).toString() }.toSet()
            for (i in 0 until tani.length()) if (tani.get(i).toString() !in shkuan) mbeten.put(tani.get(i))
            ruaj(ctx, mbeten)
        }
        return null
    }

    /** Statusi HTTP (0: s'ka lidhje) dhe përgjigjja. Lidhja bllokuese bëhet më vete, që anulimi të mos presë. */
    private suspend fun thirr(metoda: String, rruga: String, trup: JSONObject?): Pair<Int, JSONObject> = scope.async {
        if (StokuApp.neProve) return@async 0 to JSONObject()
        try {
            val token = try { withTimeoutOrNull(10000) { FirebaseAuth.getInstance().currentUser?.getIdToken(false)?.await()?.token } } catch (e: Exception) { null }
            val c = URL(ADRESA + rruga).openConnection() as HttpURLConnection
            try {
                c.connectTimeout = 15000; c.readTimeout = 20000; c.requestMethod = metoda
                if (token != null) c.setRequestProperty("Authorization", "Bearer $token")
                if (trup != null) {
                    c.doOutput = true; c.setRequestProperty("Content-Type", "application/json")
                    c.outputStream.use { it.write(trup.toString().toByteArray(Charsets.UTF_8)) }
                }
                val st = c.responseCode
                val t = (if (st in 200..299) c.inputStream else c.errorStream)?.use { it.readBytes().toString(Charsets.UTF_8) } ?: ""
                st to (try { JSONObject(t) } catch (e: Exception) { JSONObject() })
            } finally { c.disconnect() }
        } catch (e: Exception) { 0 to JSONObject() }
    }.await()
    private const val ADRESA = Push.URL_PUSH // konstante e kompajlerit: objekti Push s'niset

    // ---------------- Administratori ----------------
    data class Gabimi(val id: String, val ku: String, val v: String, val pajisja: String, val sistemi: String, val titulli: String, val teksti: String,
                      val n: Int, val pare: Long, val fundit: Long, val kush: List<String>)
    val lista = MutableStateFlow<List<Gabimi>>(emptyList())
    private var lexuarSe = 0L

    fun ngaJson(a: JSONArray?): List<Gabimi> = (0 until (a?.length() ?: 0)).mapNotNull { i ->
        val o = a?.optJSONObject(i) ?: return@mapNotNull null
        val k = o.optJSONArray("kush")
        Gabimi(o.optString("id").ifEmpty { return@mapNotNull null }, o.optString("ku"), o.optString("v"), o.optString("pajisja"), o.optString("sistemi"),
            o.optString("titulli").ifEmpty { o.optString("teksti").lineSequence().first() }, o.optString("teksti"), o.optInt("n", 1), o.optLong("pare"), o.optLong("fundit"),
            (0 until (k?.length() ?: 0)).map { k?.optJSONObject(it)?.optString("emri").orEmpty() })
    }

    /** Jo më shpesh se çdo 30 s (përveç me detyro); pa internet mbetet lista e fundit */
    suspend fun rifresko(detyro: Boolean = false) {
        if (StokuApp.neProve) return // testet e vendosin vetë listën
        if (!Admini.eshteAdmin()) { lista.value = emptyList(); lexuarSe = 0; return }
        if (!detyro && System.currentTimeMillis() - lexuarSe in 0 until 30_000) return
        val (st, j) = thirr("GET", "/gabimet", null)
        if (st != 200 || !j.optBoolean("ok") || !Admini.eshteAdmin()) return
        lexuarSe = System.currentTimeMillis()
        lista.value = ngaJson(j.optJSONArray("gabimet"))
    }

    /** "U rregullua": një raport (id) ose krejt (null) → a u fshi */
    suspend fun fshi(id: String?): Boolean {
        val (st, j) = thirr("POST", "/gabimet/fshi", if (id == null) JSONObject().put("krejt", true) else JSONObject().put("id", id))
        if (st != 200 || !j.optBoolean("ok")) return false
        if (id != null) lista.value = lista.value.filter { it.id != id }
        else if (j.optInt("mbeten") == 0) lista.value = emptyList() else rifresko(true)
        return true
    }
}

/** Raportet që presin: Android-i e nis këtë punë sapo ka internet, edhe me aplikacionin e mbyllur (si RadhaJob te ora) */
class GabimetJob : JobService() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private var puna: Job? = null
    override fun onStartJob(p: JobParameters): Boolean {
        val c = applicationContext
        puna = scope.launch {
            val kreu = try { Gabimet.dergo(c) } catch (e: CancellationException) { throw e } catch (e: Exception) { false }
            jobFinished(p, !kreu)
        }
        return true
    }
    override fun onStopJob(p: JobParameters): Boolean { puna?.cancel(); return true }
    override fun onDestroy() { scope.cancel(); super.onDestroy() }

    companion object {
        private const val ID = 144_001
        fun planifiko(ctx: Context) {
            try {
                val js = ctx.getSystemService(Context.JOB_SCHEDULER_SERVICE) as? JobScheduler ?: return
                if (js.getPendingJob(ID) != null) return
                js.schedule(JobInfo.Builder(ID, ComponentName(ctx, GabimetJob::class.java)).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                    .setMinimumLatency(5_000L).setBackoffCriteria(60_000L, JobInfo.BACKOFF_POLICY_EXPONENTIAL).build())
            } catch (e: Exception) { }
        }
    }
}
