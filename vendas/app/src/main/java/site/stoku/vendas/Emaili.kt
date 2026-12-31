package site.stoku.vendas

import kotlinx.coroutines.flow.MutableStateFlow
import site.stoku.logjika.Obj

/**
 * Hyrja 136 (web v377, emaili.js; pronari: "komplet e migrojm ne email"): emaili i llogarisë. Emri i përdoruesit mbetet identiteti
 * (Firebase: emri@stoku-app.local); emaili ruhet vetëm te serveri (stoku-push /email/…, Worker 177), konfirmohet me kod 6-shifror dhe
 * shërben për hyrje dhe për fjalëkalimin e harruar. Llogarisë "googletest" serveri s'ia kërkon (duhet = false).
 */
object Emaili {
    data class Gjendja(val email: String, val verifikuar: Boolean, val duhet: Boolean)
    /** Dritarja: `vete` = doli vetë ("Më vonë" 24 orë); `dergo` = kodi kërkohet sapo hapet */
    data class Dritarja(val vete: Boolean, val email: String, val dergo: Boolean)

    val gjendja = MutableStateFlow<Gjendja?>(null)
    val dritarja = MutableStateFlow<Dritarja?>(null)
    private var uidGj = ""
    private var pyetur = ""
    private val RX = Regex("^[^\\s@<>\"',;:()\\[\\]\\\\]+@[a-z0-9-]+(\\.[a-z0-9-]+)*\\.[a-z]{2,24}$", RegexOption.IGNORE_CASE)

    /** Pika e kuqe te Cilësimet dhe Llogaria: emaili mungon ose s'është konfirmuar */
    fun paKonfirmuar(g: Gjendja?) = g != null && g.duhet && !g.verifikuar

    fun iVlefshem(e: String) = e.length <= 120 && RX.matches(e) && !e.endsWith("@stoku-app.local", ignoreCase = true)
    private fun gjuha() = if (site.stoku.vendas.ui.Gjuha.en) "en" else "sq"

    fun teksti(arsye: String, te: Obj = emptyMap()): String = when (arsye) {
        "email" -> "Emaili s'është i saktë. Shembull: emri@gmail.com"
        "zene" -> "Ky email përdoret nga një llogari tjetër."
        "kodi" -> "Kodi s'është i saktë." + ((te["mbetur"] as? Number)?.toInt()?.takeIf { it > 0 }?.let { if (it == 1) " Të ka mbetur 1 provë." else " Të kanë mbetur $it prova." } ?: "")
        "skadoi" -> "Kodi ka skaduar (vlen 30 minuta). Kërko kod të ri."
        "shume-prova" -> "Shumë prova të gabuara. Provo përsëri pas 30 minutash."
        "prit" -> "Prit ${(te["prit"] as? Number)?.toInt() ?: 45} sekonda para se të kërkosh kod tjetër."
        "shume-emaila" -> "U dërguan shumë kode sot. Provo përsëri nesër."
        "dergimi" -> "Emaili s'u dërgua. Provo përsëri pas pak."
        "rrjeti" -> "S'ka lidhje me serverin. Kontrollo internetin dhe provo përsëri."
        else -> "Diçka shkoi keq te serveri. Provo përsëri pas pak."
    }

    /** Hyrja me email → emri i llogarisë (serveri e kthen vetëm kur fjalëkalimi është i saktë) ose teksti i gabimit */
    suspend fun emriNga(email: String, fjalekalimi: String): Pair<String?, String> {
        val r = Push.thirrEmailin("/email/hyr", mapOf("email" to email.trim(), "fjalekalimi" to fjalekalimi), meToken = false)
        val emri = r.te["emri"] as? String
        if (r.ok && !emri.isNullOrEmpty()) return emri to ""
        return null to when (r.arsye) {
            "gabim" -> "Emri i përdoruesit ose fjalëkalimi është gabim."
            "shume-prova" -> "Shumë prova të gabuara. Prit pak minuta dhe provo përsëri."
            else -> teksti(r.arsye)
        }
    }

    private fun vendos(te: Obj, email: String = "") {
        gjendja.value = Gjendja((te["email"] as? String) ?: email, te["verifikuar"] == true, te["duhet"] as? Boolean ?: gjendja.value?.duhet ?: true)
    }

    /** → null (kodi u dërgua), "" (ishte tashmë i konfirmuar) ose teksti i gabimit; `kodi` = kalohet te hapi i kodit edhe me gabim */
    class Dergimi(val kodi: Boolean, val iKonfirmuar: Boolean, val gabim: String)
    suspend fun dergo(email: String): Dergimi {
        val r = Push.thirrEmailin("/email/vendos", mapOf("email" to email, "gjuha" to gjuha()))
        if (r.ok && r.te["verifikuar"] == true) { vendos(r.te, email); return Dergimi(false, true, "") }
        val kodi = r.ok || r.arsye == "prit" || r.arsye == "shume-prova"
        if (kodi && gjendja.value?.verifikuar != true) vendos(mapOf("email" to email, "verifikuar" to false))
        return Dergimi(kodi, false, if (r.ok) "" else teksti(r.arsye, r.te))
    }

    /** → null (u konfirmua) ose teksti i gabimit */
    suspend fun konfirmo(kodi: String): String? {
        val r = Push.thirrEmailin("/email/verifiko", mapOf("kodi" to kodi))
        if (!r.ok) return teksti(r.arsye, r.te)
        vendos(r.te); StokuApp.vendosPref("email_me_vone", ""); return null
    }

    /** Emaili i shkruar te "Krijo llogari": kodi dërgohet sapo të hapet Stoku. Hyrja 142 (web v384): "emri|emaili", vetëm për llogarinë
     *  që e hapi (një llogari tjetër në të njëjtin telefon s'e merr) */
    fun pasRegjistrimit(email: String, emri: String) =
        StokuApp.vendosPref("email_i_ri", if (email.isBlank()) "" else emri.trim().lowercase() + "|" + email.trim().lowercase())
    /** Emaili i ruajtur nga regjistrimi, nëse është i kësaj llogarie; vlera e vjetër (pa emër) pranohet si më parë */
    internal fun emailiIRegjistrimit(ruajtur: String, emri: String?): String =
        if ('|' !in ruajtur) ruajtur else ruajtur.substringAfter('|').takeIf { ruajtur.substringBefore('|') == emri?.trim()?.lowercase() } ?: ""

    fun meVone(uid: String) = StokuApp.vendosPref("email_me_vone", uid + "|" + System.currentTimeMillis())

    /** Gjendja nga serveri; kur emaili mungon ose s'është konfirmuar, hapet dritarja (një herë në 24 orë) */
    suspend fun kontrollo(uid: String) {
        if (uid != uidGj) { gjendja.value = null; dritarja.value = null; uidGj = uid }
        val ruajtur = StokuApp.prefsOse("email_i_ri", "")
        if (ruajtur.isNotEmpty()) {
            StokuApp.vendosPref("email_i_ri", "")
            val iRi = emailiIRegjistrimit(ruajtur, Llogaria.perdoruesi.value?.emri)
            if (iVlefshem(iRi)) { pyetur = uid; gjendja.value = Gjendja(iRi, false, true); dritarja.value = Dritarja(true, iRi, true); return }
        }
        val r = Push.thirrEmailin("/email/gjendja", emptyMap<String, Any?>())
        if (!r.ok || r.te["duhet"] !is Boolean || uid != uidGj || Llogaria.perdoruesi.value?.uid != uid) return
        vendos(r.te)
        val g = gjendja.value ?: return
        if (g.verifikuar || !g.duhet || pyetur == uid) return
        val v = (StokuApp.prefsOse("email_me_vone", "") ?: "").split("|")
        if (v.size == 2 && v[0] == uid && System.currentTimeMillis() - (v[1].toLongOrNull() ?: 0L) < 24 * 3600000L) return
        pyetur = uid
        dritarja.value = Dritarja(true, g.email, false)
    }

    fun harro() { gjendja.value = null; dritarja.value = null; uidGj = ""; pyetur = "" }
}
