package site.stoku.vendas

import android.content.Context
import com.google.ai.edge.litertlm.Backend
import com.google.ai.edge.litertlm.Content
import com.google.ai.edge.litertlm.Contents
import com.google.ai.edge.litertlm.ConversationConfig
import com.google.ai.edge.litertlm.Engine
import com.google.ai.edge.litertlm.EngineConfig
import com.google.ai.edge.litertlm.SamplerConfig
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/**
 * Pronari (09.12.2026): leximi i fletës me një model AI të shkarkuar në telefon (Gemma 4, ModeletAI). Vetëm versioni play
 * (te github ky skedar s'ekziston: atje MotoriAI s'mbështetet). Motori: LiteRT-LM i Google-it (fotoja + teksti → tekst).
 * Provohet me GPU; nëse GPU-ja s'punon në këtë telefon, me CPU (më ngadalë).
 */
object MotoriAI {
    const val MBESHTETET = true

    /** Fotoja (JPEG) + udhëzimi → përgjigjja e modelit (tekst). Hedh gabim nëse modeli s'u hap ose s'u përgjigj. */
    suspend fun lexo(ctx: Context, skedari: String, jpeg: ByteArray, udhezimi: String): String = withContext(Dispatchers.Default) {
        var gabimi: Throwable? = null
        for (gpu in listOf(true, false)) {
            try { return@withContext provo(ctx, skedari, jpeg, udhezimi, gpu) } catch (e: Throwable) {
                if (e is kotlinx.coroutines.CancellationException) throw e
                gabimi = e
            }
        }
        throw gabimi ?: IllegalStateException("motori")
    }

    private fun provo(ctx: Context, skedari: String, jpeg: ByteArray, udhezimi: String, gpu: Boolean): String {
        val konfig = EngineConfig(
            modelPath = skedari,
            backend = if (gpu) Backend.GPU() else Backend.CPU(),
            visionBackend = if (gpu) Backend.GPU() else Backend.CPU(),
            maxNumTokens = 4096,
            maxNumImages = 1,
            cacheDir = ctx.cacheDir.path
        )
        Engine(konfig).use { motori ->
            motori.initialize()
            motori.createConversation(
                ConversationConfig(
                    systemInstruction = Contents.of("Ti lexon fletë me afate dhe kthen vetëm JSON."),
                    samplerConfig = SamplerConfig(topK = 1, topP = 1.0, temperature = 0.0, seed = 0)
                )
            ).use { biseda ->
                val pergjigjja = biseda.sendMessage(Contents.of(Content.ImageBytes(jpeg), Content.Text(udhezimi)))
                return pergjigjja.contents.contents.filterIsInstance<Content.Text>().joinToString("") { it.text }
            }
        }
    }
}
