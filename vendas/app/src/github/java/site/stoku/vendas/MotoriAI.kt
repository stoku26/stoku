package site.stoku.vendas

import android.content.Context

/** Versioni github: pa AI në telefon (pronari: vetëm te aplikacioni i Google Play-t). Shih src/play/.../MotoriAI.kt */
object MotoriAI {
    const val MBESHTETET = false

    @Suppress("UNUSED_PARAMETER")
    suspend fun lexo(ctx: Context, skedari: String, jpeg: ByteArray, udhezimi: String): String =
        throw UnsupportedOperationException("pa-ai-ne-telefon")
}
