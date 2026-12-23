package site.stoku.vendas.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Icon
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
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.launch
import site.stoku.vendas.Emaili
import site.stoku.vendas.Llogaria

/** Hyrja 136: dritarja "Shto emailin" / "Konfirmo emailin" (web: #emDlg te emaili.js). Vizatohet te Rrenja, mbi krejt tabet. */
@Composable
fun DritarjaEEmailit() {
    val d0 by Emaili.dritarja.collectAsState()
    val d = d0 ?: return
    val n = N
    val scope = rememberFusha()
    val gj by Emaili.gjendja.collectAsState()
    var hapi by remember(d) { mutableStateOf(if (d.dergo) "kodi" else "email") }
    var email by remember(d) { mutableStateOf(d.email) }
    var kodi by remember(d) { mutableStateOf("") }
    var gabim by remember(d) { mutableStateOf("") }
    var duke by remember(d) { mutableStateOf(false) }
    fun mbyll() { if (d.vete) Llogaria.perdoruesi.value?.let { Emaili.meVone(it.uid) }; Emaili.dritarja.value = null }
    fun dergo() {
        val e = email.trim().lowercase()
        if (!Emaili.iVlefshem(e)) { gabim = if (e.isEmpty()) "Shkruaj emailin." else Emaili.teksti("email"); hapi = "email"; return }
        email = e; duke = true; gabim = ""
        scope.launch {
            val r = Emaili.dergo(e)
            duke = false
            if (r.iKonfirmuar) { Emaili.dritarja.value = null; Toast.trego("Emaili është i konfirmuar."); return@launch }
            hapi = if (r.kodi) "kodi" else "email"; gabim = r.gabim
        }
    }
    fun konfirmo() {
        if (duke) return
        if (!Regex("^\\d{6}$").matches(kodi)) { gabim = "Shkruaj kodin 6-shifror."; return }
        duke = true; gabim = ""
        scope.launch {
            val g = Emaili.konfirmo(kodi)
            duke = false
            if (g != null) { gabim = g; return@launch }
            Emaili.dritarja.value = null; Toast.trego("Emaili u konfirmua. Tash mund të hysh edhe me email.", 4000)
        }
    }
    LaunchedEffect(d) { if (d.dergo) dergo() }
    androidx.compose.ui.window.Dialog(onDismissRequest = { mbyll() }, properties = androidx.compose.ui.window.DialogProperties(dismissOnClickOutside = false)) {
        Column(Modifier.clip(RoundedCornerShape(24.dp)).background(n.surface).verticalScroll(rememberScrollState()).padding(22.dp),
            horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Box(Modifier.size(52.dp).background(n.accentTint, RoundedCornerShape(16.dp)), contentAlignment = Alignment.Center) { Icon(Ik.Emaili, null, Modifier.size(25.dp), tint = n.accentText) }
            Text(if (hapi == "kodi") "Konfirmo emailin" else if (gj?.verifikuar == true) "Ndrysho emailin" else "Shto emailin", style = tx(20, 700, n.ink, -0.02), textAlign = TextAlign.Center)
            if (hapi == "kodi") Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Text("E dërguam një kod 6-shifror te", style = tx(14, 400, n.ink3), textAlign = TextAlign.Center)
                Text(email, style = tx(14, 700, n.ink), textAlign = TextAlign.Center, perkthe = false)
                Text("Shiko edhe te Spam.", style = tx(14, 400, n.ink3), textAlign = TextAlign.Center)
            } else Text("Me email hyn në llogari dhe e kthen fjalëkalimin nëse e harron. Emri i përdoruesit mbetet i njëjti.", style = tx(14, 400, n.ink3), textAlign = TextAlign.Center)
            if (hapi == "kodi") Fusha(kodi, { kodi = it.filter { c -> c.isDigit() }.take(6) }, Modifier.fillMaxWidth(), "••••••", tastiera = KeyboardType.NumberPassword, stili = txNum(22f, pesha = 500), kurVeprim = { konfirmo() })
            else Fusha(email, { email = it.trim().take(120) }, Modifier.fillMaxWidth(), "Emaili yt", tastiera = KeyboardType.Email, veprimi = ImeAction.Send, kurVeprim = { if (!duke) dergo() })
            if (gabim.isNotEmpty()) Text(gabim, style = tx(13, 600, n.exp), modifier = Modifier.fillMaxWidth())
            Buton(if (duke) "Një moment…" else if (hapi == "kodi") "Konfirmo" else "Dërgo kodin", { if (hapi == "kodi") konfirmo() else dergo() }, Modifier.fillMaxWidth(), aktiv = !duke)
            if (hapi == "kodi") Row(horizontalArrangement = Arrangement.spacedBy(20.dp)) {
                Lidhje("Dërgo kod të ri", { if (!duke) dergo() }, madhesia = 14)
                Lidhje("Ndrysho emailin", { if (!duke) { hapi = "email"; gabim = "" } }, madhesia = 14)
            }
            Lidhje(if (d.vete) "Më vonë" else "Mbyll", { mbyll() }, madhesia = 14)
        }
    }
}

/** Rreshti "Emaili" te Cilësimet → Llogaria (web: [data-emaili]) */
@Composable
fun RreshtiIEmailit() {
    val n = N
    val g0 by Emaili.gjendja.collectAsState()
    val g = g0 ?: return
    if (!g.duhet) return
    KartaOps {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text("Emaili", style = txF(14.5f, 700, n.ink))
                    if (!g.verifikuar) PikaEKuqe(Modifier.padding(start = 7.dp))
                }
                if (g.email.isNotEmpty()) Text(g.email, style = tx(13, 400, n.muted), perkthe = false)
                Text(if (g.verifikuar) "I konfirmuar" else if (g.email.isNotEmpty()) "Ende pa u konfirmuar" else "Pa email: nëse e harron fjalëkalimin, s'mund ta kthesh",
                    style = tx(13, 600, if (g.verifikuar) n.ok else n.near))
            }
            Spacer(Modifier.width(10.dp))
            ButonOps(if (g.verifikuar) "Ndrysho" else if (g.email.isNotEmpty()) "Konfirmo" else "Shto emailin",
                { Emaili.dritarja.value = Emaili.Dritarja(false, if (g.verifikuar) "" else g.email, !g.verifikuar && g.email.isNotEmpty()) }, lartesia = 46.dp)
        }
    }
}

/** Pika e kuqe: diçka pret (emaili pa u konfirmuar) */
@Composable
fun PikaEKuqe(modifier: Modifier = Modifier) {
    Box(modifier.size(10.dp).background(androidx.compose.ui.graphics.Color(0xFFE5342B), androidx.compose.foundation.shape.CircleShape))
}
