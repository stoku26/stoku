package site.stoku.ora

import android.app.job.JobInfo
import android.app.job.JobParameters
import android.app.job.JobScheduler
import android.app.job.JobService
import android.content.ComponentName
import android.content.Context
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch

/**
 * Heqjet që mbetën në orë (pa internet, ose aplikacioni u mbyll menjëherë pas prekjes): Android-i i dërgon vetë sapo ka internet, edhe me
 * aplikacionin e mbyllur (pronari: "nese se ka qu nserver e kryn nbackground"). Më parë prisnin hapjen e aplikacionit ose pllakën.
 */
class RadhaJob : JobService() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private var puna: Job? = null

    override fun onStartJob(p: JobParameters): Boolean {
        val c = applicationContext
        puna = scope.launch {
            val kreu = try {
                if (Api.neRadhe(c) == 0) true
                else Api.dergoRadhen(c).krejt.also { if (it) Api.rifreskoTileDheKomplikacionin(c) }
            } catch (e: PaLidhje) { true /* lidhja u hoq: s'ka kujt t'ia dërgojë */ } catch (e: CancellationException) { throw e } catch (e: Exception) { false }
            jobFinished(p, !kreu)
        }
        return true
    }

    override fun onStopJob(p: JobParameters): Boolean { puna?.cancel(); return true }
    override fun onDestroy() { scope.cancel(); super.onDestroy() }

    companion object {
        private const val ID = 1
        private fun js(ctx: Context) = ctx.getSystemService(Context.JOB_SCHEDULER_SERVICE) as? JobScheduler

        /** Rezervë: aplikacioni e dërgon vetë menjëherë; puna nis pas 10 s dhe s'bën asgjë kur radha është zbrazur */
        fun planifiko(ctx: Context) {
            try {
                val j = js(ctx) ?: return
                if (j.getPendingJob(ID) != null) return
                j.schedule(JobInfo.Builder(ID, ComponentName(ctx, RadhaJob::class.java)).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                    .setMinimumLatency(10_000L).setBackoffCriteria(30_000L, JobInfo.BACKOFF_POLICY_EXPONENTIAL).build())
            } catch (e: Exception) { }
        }
        fun anulo(ctx: Context) { try { js(ctx)?.cancel(ID) } catch (e: Exception) { } }
    }
}
