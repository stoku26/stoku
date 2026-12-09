package site.stoku.vendas.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.delay
import site.stoku.vendas.ModeletAI

/** Statusi te menyja e Cilësimeve */
fun statusiIModeleve(ctx: android.content.Context): String {
    val t = ModeletAI.teShkarkuarat(ctx)
    return if (t.isEmpty()) "AI në cloud" else "Cloud + " + t.joinToString(", ") { it.emri }
}

/**
 * Cilësimet → "Leximi me AI" (pronari 09.12.2026, vetëm versioni play): modelet nga më i miri te më i dobëti, me madhësinë
 * në GB. Asnjë s'shkarkohet vetë; shkarkimi vazhdon edhe me aplikacionin të mbyllur (njoftimi i sistemit).
 */
@Composable
fun ModeletAIFaqja() {
    val n = N
    val ctx = LocalContext.current
    var rifresko by remember { mutableIntStateOf(0) }
    var mesazhi by remember { mutableStateOf("") }
    var perFshirje by remember { mutableStateOf<ModeletAI.Modeli?>(null) }
    // Përparimi i shkarkimit: rifreskohet çdo sekondë sa është hapur faqja
    LaunchedEffect(Unit) { while (true) { delay(1000); rifresko++ } }
    val ram = remember { ModeletAI.ramGB(ctx) }

    KartaOps {
        KokaEKartes(Ik.AI, "vjollce", "Leximi i fletës me AI", "Kur fotografon fletën me afate ose me mall")
        Text("Fleta lexohet me AI në cloud, që është tashmë e lidhur dhe s'ka nevojë për shkarkim. Përveç saj, mund të shkarkosh " +
            "një model që e lexon fletën direkt në telefon, edhe pa internet, dhe fotoja s'del nga telefoni. Modelet në telefon janë " +
            "më të ngadalshëm dhe pak më pak të saktë, sidomos me shkrim dore. Pas fotos, Stoku të pyet me cilin ta lexojë.",
            style = txR(13.5f, 400, n.ink2))
        if (ModeletAI.mbeshtetet) Text("Telefoni yt: " + String.format(java.util.Locale.US, "%.0f", ram) + " GB RAM, " +
            ModeletAI.gb(ModeletAI.vendiILire(ctx)) + " vend i lirë. Për shkarkim përdor Wi-Fi nëse mundesh.",
            style = txR(12.5f, 400, n.muted), modifier = Modifier.padding(top = 10.dp))
        else Text("Ky telefon s'i mbështet modelet AI në telefon. Fleta lexohet me AI në cloud.",
            style = txR(12.5f, 600, n.expInk), modifier = Modifier.padding(top = 10.dp))
    }

    // 1. AI në cloud (më i sakti)
    KartaOps {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("1.", style = tx(15, 700, n.muted)); Spacer(Modifier.width(8.dp))
            Text("AI në cloud", style = tx(16, 700, n.ink), modifier = Modifier.weight(1f))
            Text("✓ Gati", style = tx(13, 700, n.okInk))
        }
        Text("Më i sakti. Punon online, s'ka nevojë për shkarkim (0 GB). E lidhur tashmë.", style = txR(13f, 400, n.muted),
            modifier = Modifier.padding(top = 6.dp))
    }

    // 2.. modelet në telefon, nga më i miri te më i dobëti
    ModeletAI.MODELET.forEachIndexed { i, m ->
        val gj = rifresko.let { ModeletAI.gjendja(ctx, m) } // lexon "rifresko": rivizatohet çdo sekondë
        KartaOps {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text("${i + 2}.", style = tx(15, 700, n.muted)); Spacer(Modifier.width(8.dp))
                Text(m.emri, style = tx(16, 700, n.ink), modifier = Modifier.weight(1f))
                Text(ModeletAI.gb(m.bajte), style = tx(13, 700, n.ink3))
            }
            Text(m.pershkrimi + " Kërkon rreth " + m.ramGB + " GB RAM. Në telefon.", style = txR(13f, 400, n.muted), modifier = Modifier.padding(top = 6.dp))
            if (ModeletAI.mbeshtetet && ram > 0 && ram + 0.5 < m.ramGB) Text("Telefoni yt ka më pak RAM: ky model mund të jetë shumë i ngadalshëm ose të mos punojë.",
                style = txR(12.5f, 600, n.nearInk), modifier = Modifier.padding(top = 6.dp))
            Spacer(Modifier.height(12.dp))
            when (gj) {
                is ModeletAI.Gjendja.Gati -> Row(verticalAlignment = Alignment.CenterVertically) {
                    Text("✓ I shkarkuar", style = tx(14, 700, n.okInk), modifier = Modifier.weight(1f))
                    Buton("Fshi", { perFshirje = m }, lloji = "dyte", ikona = Ik.Kosh, lartesia = 40.dp)
                }
                is ModeletAI.Gjendja.Duke -> Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    val p = if (gj.gjithsej > 0) (gj.shkarkuar.toFloat() / gj.gjithsej).coerceIn(0f, 1f) else 0f
                    Box(Modifier.fillMaxWidth().height(8.dp).clip(RoundedCornerShape(4.dp)).background(n.track)) {
                        Box(Modifier.fillMaxWidth(p).height(8.dp).clip(RoundedCornerShape(4.dp)).background(n.accent))
                    }
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text("Duke shkarkuar… " + ModeletAI.gb(gj.shkarkuar) + " nga " + ModeletAI.gb(gj.gjithsej) + " (" + (p * 100).toInt() + "%)",
                            style = tx(13, 600, n.ink2), modifier = Modifier.weight(1f))
                        Buton("Anulo", { ModeletAI.anulo(ctx, m); rifresko++ }, lloji = "dyte", lartesia = 40.dp)
                    }
                }
                else -> Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    if (gj is ModeletAI.Gjendja.Gabim) Text(gj.teksti, style = txR(12.5f, 600, n.expInk))
                    Buton("Shkarko " + ModeletAI.gb(m.bajte), {
                        mesazhi = ModeletAI.shkarko(ctx, m) ?: ""; rifresko++
                    }, Modifier.fillMaxWidth(), aktiv = ModeletAI.mbeshtetet, ikona = Ik.Shkarko)
                }
            }
        }
    }
    if (mesazhi.isNotEmpty()) Text(mesazhi, style = txR(13f, 600, n.expInk), modifier = Modifier.padding(horizontal = 4.dp, vertical = 4.dp))
    Text("Modelet: Gemma 4 nga Google (licenca Apache 2.0), shkarkohen nga Hugging Face. Mbeten te telefoni derisa t'i fshish " +
        "ose ta çinstalosh Stoku-n.", style = txR(12f, 400, n.faint), modifier = Modifier.padding(horizontal = 4.dp, vertical = 8.dp))

    perFshirje?.let { m ->
        Konfirmo("Ta fshij " + m.emri + "?", "Lirohen " + ModeletAI.gb(m.bajte) + " në telefon. Mund ta shkarkosh sërish kur të duash.", "Fshi",
            mbyll = { perFshirje = null }) { ModeletAI.fshi(ctx, m); perFshirje = null; rifresko++ }
    }
}
