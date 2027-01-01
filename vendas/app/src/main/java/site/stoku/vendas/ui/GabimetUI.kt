package site.stoku.vendas.ui

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.launch
import site.stoku.vendas.Gabimet

fun statusiIGabimeve(n: Int) = if (n == 1) "1 gabim" else "$n gabime"
private val KU = mapOf("android" to "Aplikacioni i telefonit", "ora" to "Aplikacioni i orës", "web-tel" to "stoku.site në telefon", "web-pc" to "stoku.site në kompjuter")
private fun dataOra(ms: Long) = java.time.format.DateTimeFormatter.ofPattern("dd.MM.yyyy HH:mm").format(java.time.Instant.ofEpochMilli(ms).atZone(java.time.ZoneId.systemDefault()))

private fun fushat(g: Gabimet.Gabimi): List<Pair<String, String>> {
    val kush = g.kush.joinToString(", ") { it.ifEmpty { Gjuha.t("Pa llogari") } }.ifEmpty { Gjuha.t("Pa llogari") }
    return listOf("Ku" to Gjuha.t(KU[g.ku] ?: g.ku), "Versioni" to g.v.ifEmpty { "?" }, "Pajisja" to Gjuha.t(g.pajisja.ifEmpty { "?" }), "Sistemi" to g.sistemi.ifEmpty { "?" },
        "Sa herë" to g.n.toString(), "Kush" to kush, "Hera e parë" to dataOra(g.pare), "Hera e fundit" to dataOra(g.fundit))
}

/** Cilësimet → Gabimet (si vizato() te gabimet.js): vetëm administratori, vetëm kur ka gabime */
@Composable
fun GabimetFaqja(mbrapa: () -> Unit) {
    val n = N
    val ctx = LocalContext.current
    val scope = rememberFusha()
    val lista by Gabimet.lista.collectAsState()
    var hapur by remember { mutableStateOf(setOf<String>()) }
    var pyet by remember { mutableStateOf<String?>(null) } // id, ose "krejt"
    LaunchedEffect(Unit) { Gabimet.rifresko() }
    FaqjaECilesimeve("Gabimet", mbrapa) {
        IntroOps("Gabimet që aplikacionet i dërguan vetë. I njëjti gabim del një herë, me numrin sa herë ndodhi. Kur rregullohet, prek \"U rregullua\". Këtë faqe e sheh vetëm administratori.")
        lista.forEach { g ->
            KartaOps {
                Text(g.titulli, perkthe = false, style = txR(15f, 700, n.ink, 1.4f))
                Spacer(Modifier.height(12.dp))
                fushat(g).forEach { (k, v) ->
                    Row(Modifier.fillMaxWidth().padding(vertical = 2.5f.dp)) {
                        Text(k, style = txF(13.5f, 400, n.ink4), modifier = Modifier.width(100.dp))
                        Text(v, perkthe = false, style = txF(13.5f, 600, n.ink2), modifier = Modifier.weight(1f))
                    }
                }
                val h = g.id in hapur
                if (h) Text(g.teksti, perkthe = false, style = txMono(11f, n.ink2), modifier = Modifier.padding(top = 12.dp).fillMaxWidth().clip(RoundedCornerShape(12.dp))
                    .background(n.surface2).heightIn(max = 320.dp).verticalScroll(rememberScrollState()).padding(12.dp))
                Row(Modifier.padding(top = 14.dp).horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    ButonOps(if (h) "Mbylle" else "Shihe krejt", { hapur = if (h) hapur - g.id else hapur + g.id })
                    ButonOps("Kopjo", {
                        val t = fushat(g).joinToString("\n") { (k, v) -> Gjuha.t(k) + ": " + v } + "\n\n" + g.teksti
                        val ok = try { (ctx.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager).setPrimaryClip(ClipData.newPlainText("Stoku", t)); true } catch (e: Exception) { false }
                        Toast.trego(if (ok) "U kopjua" else "S'u kopjua")
                    })
                    ButonOps("U rregullua", { pyet = g.id })
                }
            }
        }
        if (lista.size > 1) ButonOps("Fshiji të gjitha", { pyet = "krejt" }, Modifier.align(Alignment.CenterHorizontally).padding(top = 4.dp))
        if (lista.isEmpty()) Text("Asnjë gabim.", style = txF(14f, 400, n.ink4), textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(18.dp))
    }
    pyet?.let { id ->
        Konfirmo(if (id == "krejt") "Të fshihen të gjitha gabimet?" else "A u rregullua ky gabim?",
            if (id == "krejt") "Raportet fshihen nga lista. Nëse ndonjë gabim ndodh prapë, të vjen sërish." else "Raporti fshihet nga lista. Nëse gabimi ndodh prapë, të vjen sërish.",
            if (id == "krejt") "Fshiji të gjitha" else "Po, fshije", rrezik = false, mbyll = { pyet = null }) {
            scope.launch { if (!Gabimet.fshi(id.takeIf { it != "krejt" })) Toast.trego("S'u fshi. Provo përsëri.", 3500) }
        }
    }
}
