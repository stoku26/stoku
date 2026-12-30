package site.stoku.vendas.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import site.stoku.logjika.Afatet

/** Hyrja 139 (pronari, ideja 5 "Filtri brenda kërkimit"): ikona te kërkimi, dritarja me gjendjen dhe muajin, të zgjedhurit me ×. Web: #dlgAfFiltro (v381) */
private val GJENDJET = listOf("aktive" to "Të gjitha", "skaduar" to "Të skaduara", "afer" to "Afër skadimit", "ok" to "Në rregull", "hequr" to "Të hequra")

@Composable
internal fun ButoniIFiltrit(aktiv: Boolean, hap: () -> Unit) {
    val n = N
    Box(Modifier.offset(x = 8.dp).size(40.dp).clip(RoundedCornerShape(12.dp)).background(if (aktiv) n.accent else n.surface2).clickable(onClick = hap)
        .semantics(mergeDescendants = true) { contentDescription = Gjuha.t("Filtro"); role = Role.Button }, contentAlignment = Alignment.Center) {
        Icon(Ik.Filtro, null, Modifier.size(20.dp), tint = if (aktiv) Color.White else n.ink)
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
internal fun TeZgjedhurit(filtri: String, numri: Int, muaji: String, hiqFiltrin: () -> Unit, hiqMuajin: () -> Unit) {
    if (filtri == "aktive" && muaji.isEmpty()) return
    FlowRow(Modifier.fillMaxWidth().padding(top = 9.dp), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        if (filtri != "aktive") CipMeX(GJENDJET.first { it.first == filtri }.second, numri, hiqFiltrin)
        if (muaji.isNotEmpty()) CipMeX(Afatet.emriMuajit(muaji), null, hiqMuajin)
    }
}

@Composable
private fun CipMeX(emri: String, numri: Int?, hiq: () -> Unit) {
    val n = N
    Row(Modifier.height(38.dp).clip(RoundedCornerShape(19.dp)).background(n.invBg).clickable(onClick = hiq).padding(start = 14.dp, end = 11.dp),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(7.dp)) {
        Text(emri, style = txF(13.5f, 600, n.invFg), maxLines = 1)
        if (numri != null) Text(numri.toString(), style = txF(13.5f, 600, n.invFg.copy(alpha = 0.7f)))
        Icon(Ik.X, "Hiq filtrin", Modifier.size(15.dp), tint = n.invFg)
    }
}

@Composable
internal fun FiltriFlete(filtri: String, numrat: Map<String, Int>, muaji: String, muajt: List<Afatet.Muaji>, gjithsej: Int, dalin: Int, vendosFiltrin: (String) -> Unit, vendosMuajin: (String) -> Unit, mbyll: () -> Unit) {
    val n = N
    Flete(mbyll) {
        Text("Gjendja", style = tx(19, 700, n.ink))
        Dyshe(GJENDJET) { (f, t), m ->
            Opsioni(t, numrat[f] ?: 0, filtri == f, when (f) { "skaduar" -> n.exp; "afer" -> n.near; "ok" -> n.ok; "hequr" -> n.rem; else -> n.accent }, m) { vendosFiltrin(f) }
        }
        if (muajt.size >= 2 || muaji.isNotEmpty()) {
            Text("Muaji", style = tx(19, 700, n.ink), modifier = Modifier.padding(top = 6.dp))
            Dyshe(listOf(Afatet.Muaji("", gjithsej, "Të gjithë muajt")) + muajt) { mu, m -> Opsioni(mu.emri, mu.n, muaji == mu.celes, null, m) { vendosMuajin(mu.celes) } }
        }
        Buton(if (dalin == 1) "Trego 1 afat" else "Trego $dalin afate", mbyll, Modifier.fillMaxWidth().padding(top = 4.dp))
    }
}

/** Opsionet dy nga dy */
@Composable
private fun <T> Dyshe(ops: List<T>, opsioni: @Composable (T, Modifier) -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        ops.chunked(2).forEach { c ->
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                c.forEach { opsioni(it, Modifier.weight(1f)) }
                if (c.size == 1) Spacer(Modifier.weight(1f))
            }
        }
    }
}

@Composable
private fun Opsioni(emri: String, numri: Int, zgjedhur: Boolean, pika: Color?, modifier: Modifier, bej: () -> Unit) {
    val n = N
    val forma = RoundedCornerShape(14.dp)
    val ng = if (zgjedhur) n.invFg else n.ink
    Row(modifier.heightIn(min = 48.dp).clip(forma).background(if (zgjedhur) n.invBg else n.surface).border(1.dp, if (zgjedhur) Color.Transparent else n.line, forma)
        .clickable(onClick = bej).semantics { selected = zgjedhur }.padding(horizontal = 13.dp, vertical = 6.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(9.dp)) {
        if (pika != null) Box(Modifier.size(9.dp).clip(CircleShape).background(pika))
        Text(emri, style = tx(14, 600, ng), modifier = Modifier.weight(1f))
        Text(numri.toString(), style = txF(12.5f, 600, if (zgjedhur) n.invFg.copy(alpha = 0.7f) else n.muted))
    }
}
