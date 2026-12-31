package site.stoku.ora

import android.app.job.JobInfo
import android.app.job.JobParameters
import android.app.job.JobScheduler
import android.app.job.JobService
import android.content.ComponentName
import android.content.Context
import android.os.Build
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject

/**
 * Web v386 (pronari: "gabimet crash mu dergu automatikisht edhe me u njoftu perdoruesi"): si Gabimet.kt te telefoni. Rrëzimi ruhet në orë (skedar
 * më vete: "Shkëput orën" s'e fshin) dhe dërgohet te stoku-push /gabimi sapo ka internet, edhe pa u hapur aplikacioni.
 */
object Gabimet {
    private const val MAKS = 10
    private val mbyllja = Mutex()
    private val kyci = Any()
    private fun prefs(ctx: Context) = ctx.getSharedPreferences("stoku_gabimet", Context.MODE_PRIVATE)
    /** "duke" | "derguar" | "pret" (pa internet): për ekranin pas rrëzimit */
    val gjendja = MutableStateFlow("derguar")

    private fun lexo(ctx: Context): JSONArray = try { JSONArray(prefs(ctx).getString("radha", "[]") ?: "[]") } catch (e: Exception) { JSONArray() }
    private fun ruaj(ctx: Context, l: JSONArray) { prefs(ctx).edit().putString("radha", l.toString()).commit() }
    fun neRadhe(ctx: Context): Int = lexo(ctx).length()

    /** A u mbyll papritur aplikacioni herën e kaluar (del ekrani një herë) */
    fun uRrezua(ctx: Context) = prefs(ctx).getBoolean("rrezimi", false)
    fun uPa(ctx: Context) { prefs(ctx).edit().putBoolean("rrezimi", false).apply() }

    fun gjurma(threadi: String, e: Throwable): String {
        val sw = java.io.StringWriter(); e.printStackTrace(java.io.PrintWriter(sw))
        val rr = sw.toString().lines().map { it.trim() }.filter { it.isNotEmpty() }
        val zgjedhur = java.util.TreeSet<Int>()
        for (i in 0 until minOf(40, rr.size)) zgjedhur.add(i)
        rr.forEachIndexed { i, r -> if (r.startsWith("Caused by") && zgjedhur.size < 75) for (j in i until minOf(i + 12, rr.size)) zgjedhur.add(j) }
        return ("thread $threadi\n" + zgjedhur.joinToString("\n") { rr[it].take(400) }).take(8000)
    }

    /** Ndërsa procesi po mbyllet: vetëm ruajtja (commit) dhe puna në sfond */
    fun ngaRrezimi(ctx: Context, threadi: String, e: Throwable) {
        val teksti = gjurma(threadi, e); val v = Api.emriVersionit(ctx)
        synchronized(kyci) {
            val l = lexo(ctx)
            val para = (0 until l.length()).mapNotNull { l.optJSONObject(it) }.firstOrNull { it.optString("teksti") == teksti && it.optString("v") == v }
            if (para != null) para.put("n", para.optInt("n", 1) + 1).put("koha", System.currentTimeMillis())
            else l.put(JSONObject().put("ku", "ora").put("v", v).put("teksti", teksti).put("koha", System.currentTimeMillis()).put("n", 1)
                .put("pajisja", listOf(Build.MANUFACTURER.orEmpty(), Build.MODEL.orEmpty()).joinToString(" ").trim())
                .put("sistemi", "Wear OS, Android ${Build.VERSION.RELEASE} (API ${Build.VERSION.SDK_INT})"))
            while (l.length() > MAKS) l.remove(0)
            prefs(ctx).edit().putString("radha", l.toString()).putBoolean("rrezimi", true).commit()
        }
        GabimetJob.planifiko(ctx)
    }

    /** true: radha u zbraz; false: provohet më vonë */
    suspend fun dergo(ctx: Context): Boolean = withContext(Dispatchers.IO) {
        mbyllja.withLock {
            var fundi: Boolean? = null
            while (fundi == null) fundi = dergoPjesen(ctx)
            fundi
        }
    }
    private fun dergoPjesen(ctx: Context): Boolean? {
        val l = synchronized(kyci) { lexo(ctx) }
        if (l.length() == 0) { gjendja.value = "derguar"; return true }
        gjendja.value = "duke"
        val pjesa = JSONArray(); for (i in 0 until minOf(5, l.length())) pjesa.put(l.get(i))
        val st = try { Api.dergoGabimet(ctx, JSONObject().put("gabimet", pjesa)) } catch (e: Exception) { 0 }
        if (st !in 200..299 && st != 400 && st != 413) { gjendja.value = "pret"; return false }
        synchronized(kyci) {
            val tani = lexo(ctx); val mbeten = JSONArray()
            val shkuan = (0 until pjesa.length()).map { pjesa.get(it).toString() }.toSet()
            for (i in 0 until tani.length()) if (tani.get(i).toString() !in shkuan) mbeten.put(tani.get(i))
            ruaj(ctx, mbeten)
        }
        return null
    }
}

/** Raportet që presin internetin (si RadhaJob) */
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
        private const val ID = 2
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
