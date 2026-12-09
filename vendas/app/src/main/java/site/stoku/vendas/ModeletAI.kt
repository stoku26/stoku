package site.stoku.vendas

import android.app.ActivityManager
import android.app.DownloadManager
import android.content.Context
import android.net.Uri
import android.os.Build
import java.io.File

/**
 * Pronari (09.12.2026): "Shtoje ni opsion te settings per kto ... sa gb i kan ... prej mat mires te ma e dopta edhe ndefault
 * asnjona mos mu kon e shkarkume ... veq ne appin per playstore". Modelet AI që e lexojnë fletën direkt në telefon (MotoriAI,
 * LiteRT-LM). Shkarkohen vetëm kur përdoruesi e zgjedh (DownloadManager i sistemit: vazhdon edhe me aplikacionin të mbyllur),
 * te dosja e aplikacionit (fshihet bashkë me aplikacionin). Burimi: Hugging Face "litert-community" (Google), Apache 2.0, pa llogari.
 */
object ModeletAI {
    class Modeli(val id: String, val emri: String, val skedari: String, val url: String, val bajte: Long, val ramGB: Int, val pershkrimi: String)

    /** Nga më i miri te më i dobëti (pronari: "prej mat mires te ma e dopta") */
    val MODELET = listOf(
        Modeli("gemma4-e4b", "Gemma 4 E4B", "gemma-4-E4B-it.litertlm",
            "https://huggingface.co/litert-community/gemma-4-E4B-it-litert-lm/resolve/main/gemma-4-E4B-it.litertlm",
            3659530240L, 8, "Më i sakti në telefon. Për telefona të fuqishëm."),
        Modeli("gemma4-e2b", "Gemma 4 E2B", "gemma-4-E2B-it.litertlm",
            "https://huggingface.co/litert-community/gemma-4-E2B-it-litert-lm/resolve/main/gemma-4-E2B-it.litertlm",
            2588147712L, 6, "Më i shpejtë dhe më i vogël, pak më pak i saktë. Për shumicën e telefonave.")
    )

    sealed class Gjendja {
        object Jo : Gjendja()
        class Duke(val shkarkuar: Long, val gjithsej: Long) : Gjendja()
        object Gati : Gjendja()
        class Gabim(val teksti: String) : Gjendja()
    }

    /** Vetëm versioni play dhe vetëm telefonat 64-bit (motori s'ka version 32-bit) */
    val mbeshtetet: Boolean get() = MotoriAI.MBESHTETET && Build.SUPPORTED_64_BIT_ABIS.any { it == "arm64-v8a" || it == "x86_64" }

    fun gb(bajte: Long): String = String.format(java.util.Locale.US, "%.1f GB", bajte / 1e9)

    private fun dosja(ctx: Context): File = File(ctx.getExternalFilesDir(null) ?: ctx.filesDir, "modelet")
    fun skedari(ctx: Context, m: Modeli): File = File(dosja(ctx), m.skedari)
    private fun celesi(m: Modeli) = "ai_shkarkimi_" + m.id

    private fun idShkarkimit(m: Modeli): Long = StokuApp.prefsOse(celesi(m), "").toLongOrNull() ?: -1L

    fun eShkarkuar(ctx: Context, m: Modeli): Boolean = idShkarkimit(m) < 0 && skedari(ctx, m).let { it.isFile && it.length() == m.bajte }

    fun teShkarkuarat(ctx: Context): List<Modeli> = if (!mbeshtetet) emptyList() else MODELET.filter { eShkarkuar(ctx, it) }

    /** RAM-i i telefonit në GB (afërsisht) */
    fun ramGB(ctx: Context): Double = try {
        val mi = ActivityManager.MemoryInfo(); (ctx.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager).getMemoryInfo(mi); mi.totalMem / 1e9
    } catch (e: Exception) { 0.0 }

    fun vendiILire(ctx: Context): Long = try { dosja(ctx).apply { mkdirs() }.usableSpace } catch (e: Exception) { 0L }

    fun gjendja(ctx: Context, m: Modeli): Gjendja {
        val id = idShkarkimit(m)
        if (id < 0) return if (eShkarkuar(ctx, m)) Gjendja.Gati else Gjendja.Jo
        val dm = ctx.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
        dm.query(DownloadManager.Query().setFilterById(id))?.use { c ->
            if (!c.moveToFirst()) { StokuApp.vendosPref(celesi(m), ""); return Gjendja.Jo }
            val st = c.getInt(c.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS))
            val sh = c.getLong(c.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR))
            return when (st) {
                DownloadManager.STATUS_SUCCESSFUL -> {
                    StokuApp.vendosPref(celesi(m), "")
                    if (eShkarkuar(ctx, m)) Gjendja.Gati else { skedari(ctx, m).delete(); Gjendja.Gabim("Shkarkimi s'u krye plotësisht. Provo sërish.") }
                }
                DownloadManager.STATUS_FAILED -> {
                    StokuApp.vendosPref(celesi(m), ""); skedari(ctx, m).delete(); dm.remove(id)
                    Gjendja.Gabim("Shkarkimi dështoi. Kontrollo internetin dhe vendin e lirë, pastaj provo sërish.")
                }
                else -> Gjendja.Duke(sh, m.bajte)
            }
        }
        return Gjendja.Jo
    }

    /** Nis shkarkimin; kthen null kur nisi, përndryshe arsyen */
    fun shkarko(ctx: Context, m: Modeli): String? {
        if (!mbeshtetet) return "Ky telefon s'i mbështet modelet AI në telefon."
        if (vendiILire(ctx) < m.bajte + 300_000_000L) return "S'ka vend të mjaftueshëm në telefon. Duhen të paktën " + gb(m.bajte + 300_000_000L) + " të lira."
        val f = skedari(ctx, m); f.parentFile?.mkdirs(); f.delete()
        return try {
            val k = DownloadManager.Request(Uri.parse(m.url))
                .setTitle("Stoku: " + m.emri)
                .setDescription(gb(m.bajte))
                .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                .setDestinationUri(Uri.fromFile(f))
                .setAllowedOverMetered(true)
                .setAllowedOverRoaming(false)
            val id = (ctx.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager).enqueue(k)
            StokuApp.vendosPref(celesi(m), id.toString())
            null
        } catch (e: Exception) { "Shkarkimi s'nisi. Provo sërish." }
    }

    fun anulo(ctx: Context, m: Modeli) {
        val id = idShkarkimit(m)
        if (id >= 0) try { (ctx.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager).remove(id) } catch (e: Exception) { }
        StokuApp.vendosPref(celesi(m), "")
        skedari(ctx, m).delete()
    }

    fun fshi(ctx: Context, m: Modeli) = anulo(ctx, m)
}
