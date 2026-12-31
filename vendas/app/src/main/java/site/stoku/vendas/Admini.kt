package site.stoku.vendas

import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.FirebaseFirestoreException
import com.google.firebase.firestore.ListenerRegistration
import kotlinx.coroutines.MainScope
import kotlinx.coroutines.plus
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.launch
import kotlinx.coroutines.tasks.await
import kotlinx.coroutines.withTimeoutOrNull
import site.stoku.logjika.Json
import site.stoku.logjika.Lejet
import site.stoku.logjika.MObj
import site.stoku.logjika.Obj
import site.stoku.logjika.siListe
import site.stoku.logjika.siObj

/*
 * Cilësimet → Përdoruesit (vetëm administratori, sipas uid-së), si te app-tel.js (pd*): të gjitha llogaritë (perdoruesit/{uid})
 * dhe lejet e secilës (lejet/{uid}). Llogaria pa dokument lejesh = "Pa u kontrolluar" (i ka të gjitha lejet). Çdo ndryshim
 * ruhet menjëherë dhe e shënon llogarinë si të kontrolluar. Administratori s'del në listë dhe s'mund të preket.
 */
object Admini {
    class Llogaria(val uid: String, val emri: String, val kycurSe: Long, val krijuarSe: Long, val grupi: String?, val admin: Boolean, val merchandiser: Boolean)
    class Rreshti(val a: Llogaria, val dok: Obj?, val statusi: String) {
        val lejet: Obj? get() = dok?.get("lejet").siObj()
    }

    val llogarite = MutableStateFlow<List<Llogaria>?>(null)
    val lejet = MutableStateFlow<Map<String, Obj>?>(null)
    val gabimLlogari = MutableStateFlow(false)
    val gabimLejet = MutableStateFlow(false)
    private val db: FirebaseFirestore get() = FirebaseFirestore.getInstance()
    private var dL: ListenerRegistration? = null
    private var dLe: ListenerRegistration? = null
    private val scope = MainScope() + StokuApp.trajtuesi(false)
    private var nisur = false

    fun eshteAdmin(): Boolean = Lejet.eshteAdmin(site.stoku.vendas.Llogaria.perdoruesi.value?.uid)

    /** Dëgjuesit nisen vetëm për administratorin (pas hyrjes) dhe ndalen në dalje */
    fun nis() {
        if (nisur) return
        nisur = true
        scope.launch {
            site.stoku.vendas.Llogaria.perdoruesi.collect { p ->
                if (p != null && Lejet.eshteAdmin(p.uid)) degjo() else ndal()
            }
        }
    }

    /**
     * Hyrja 71 (si zeEmratEVjeter te ekipa.js): administratori i zë emrat e tanishëm të llogarive dhe emrat e vjetër të njohur
     * (Aktiviteti, njoftimet, ftesat: një emër që i ka përkitur vetëm një llogarie) për pronarin e tyre, që askush tjetër të mos i
     * marrë. Një emër i zënë tashmë s'preket; ata që s'u shkruan (pa internet, rregullat e vjetra) provohen herën tjetër.
     */
    private var zeniaDuke = false
    private fun zeEmratEVjeter(l: List<Llogaria>) {
        if (!Lejet.eshteAdmin(site.stoku.vendas.Llogaria.perdoruesi.value?.uid) || zeniaDuke) return
        val bere = try { Json.lexo(StokuApp.prefsOse("emrat_zene", "[]")).siListe().filterIsInstance<String>().toMutableSet() } catch (e: Exception) { mutableSetOf() }
        val kand = LinkedHashMap<String, String>()
        kand["mendurberisha"] = Lejet.ADMIN_UID // emri i vjetër i administratorit (para ruajtjes së emrave)
        l.forEach { a -> val e = a.emri.trim().lowercase(); if (!kand.containsKey(e)) kand[e] = a.uid }
        Emrat.harta().aliaset.forEach { (e, u) -> if (u.size == 1 && !kand.containsKey(e)) kand[e] = u[0] }
        val teReja = kand.filter { (e, _) -> Regex("^[a-z0-9_.-]{3,40}$").matches(e) && e !in bere }
        if (teReja.isEmpty()) return
        zeniaDuke = true
        scope.launch {
            try {
                teReja.forEach { (e, u) ->
                    try {
                        val ref = db.collection("emrat").document(e)
                        if (!ref.get().await().exists()) ref.set(mapOf("uid" to u, "ndryshuarSe" to System.currentTimeMillis())).await()
                        bere.add(e)
                    } catch (x: Exception) { }
                }
                StokuApp.vendosPref("emrat_zene", Json.shkruaj(bere.toList()))
            } finally { zeniaDuke = false }
        }
    }

    // Hyrja 142: pas një gabimi Firestore e ndal dëgjuesin; pa rinisje faqja "Përdoruesit" mbetej e zbrazët deri te rihapja e aplikacionit
    private var rinisja: kotlinx.coroutines.Job? = null
    private fun rinis() {
        rinisja?.cancel()
        rinisja = scope.launch { kotlinx.coroutines.delay(60_000); if (eshteAdmin()) degjo() }
    }

    private fun degjo() {
        degjoLlogarite(); degjoLejet()
    }
    private fun degjoLlogarite() {
        if (dL != null) return
        dL = db.collection("perdoruesit").addSnapshotListener { s, e ->
            if (e != null || s == null) { gabimLlogari.value = true; dL?.remove(); dL = null; rinis(); return@addSnapshotListener }
            gabimLlogari.value = false
            llogarite.value = s.documents.map { d ->
                val x = d.data ?: emptyMap()
                val emri = ((x["perdoruesi"] as? String)?.ifEmpty { null } ?: (x["emri"] as? String)?.ifEmpty { null } ?: d.id)
                Llogaria(d.id, emri, (x["kycurSe"] as? Number)?.toLong() ?: 0L, (x["krijuarSe"] as? Number)?.toLong() ?: 0L,
                    x["grupi"] as? String, Lejet.eshteAdmin(d.id), x["merchandiser"] == true)
            }
            njoftoLlogaritEReja()
            zeEmratEVjeter(llogarite.value.orEmpty())
        }
    }
    private fun degjoLejet() {
        if (dLe != null) return
        dLe = db.collection("lejet").addSnapshotListener { s, e ->
            if (e != null || s == null) { gabimLejet.value = true; if (lejet.value == null) lejet.value = emptyMap(); dLe?.remove(); dLe = null; rinis(); return@addSnapshotListener }
            gabimLejet.value = false
            lejet.value = s.documents.associate { it.id to (it.data ?: emptyMap<String, Any?>()) }
            njoftoLlogaritEReja()
        }
    }

    private fun ndal() {
        rinisja?.cancel(); rinisja = null
        dL?.remove(); dLe?.remove(); dL = null; dLe = null
        llogarite.value = null; lejet.value = null
    }

    /** Të gjitha llogaritë përveç administratorit, me lejet dhe statusin ("ri" | "krejt" | "kufizuar") */
    fun lista(): List<Rreshti> {
        val m = lejet.value ?: emptyMap()
        return (llogarite.value ?: emptyList()).filter { !it.admin && !Lejet.eshteAdmin(it.uid) }.map { a -> val d = m[a.uid]; Rreshti(a, d, Lejet.statusi(d)) }
    }
    fun gati(): Boolean = llogarite.value != null && lejet.value != null

    /** A punon si merchandiser (zgjedhja e administratorit fiton mbi atë të regjistrimit) */
    fun merchandiser(r: Rreshti): Boolean = Lejet.zgjedhja(r.lejet, "marketet") ?: r.a.merchandiser
    /** "Lejo të gjitha" / "Ndalo të gjitha" s'e ndërrojnë "Merchandiser" */
    fun krejtPer(r: Rreshti, vlera: Boolean): MObj = Lejet.meZgjedhjet(Lejet.krejt(vlera), lejet.value?.get(r.a.uid)?.get("lejet").siObj())

    class Fshirja(val ok: Boolean, val leje: Boolean = false, val mbetur: Int = 0)

    /**
     * Fshin llogarinë komplet (si fshijLlogarine te ekipa.js): së pari ekipa_fshire/{uid} (rregullat ia mbyllin qasjen
     * menjëherë dhe aplikacioni i saj e fshin llogarinë e hyrjes sapo hapet), pastaj dyqani (me pjesët dhe fletët),
     * anëtarësia në grup, afatet e grupit, pajisjet push, ftesat, njoftimet, profili, lejet, kujtesa në pritje, kërkesat.
     * Jo veten dhe asnjëherë administratorin.
     */
    suspend fun fshijLlogarine(u: String, emriTjeter: String): Fshirja {
        val im = site.stoku.vendas.Llogaria.perdoruesi.value
        if (!eshteAdmin() || im == null || u == im.uid) return Fshirja(false)
        val a = llogarite.value?.firstOrNull { it.uid == u }
        if (a?.admin == true || Lejet.eshteAdmin(u)) return Fshirja(false)
        val gU = try { db.collection("perdoruesit").document(u).get().await().getString("grupi") } catch (e: Exception) { null }
        try {
            db.collection("ekipa_fshire").document(u).set(mapOf("emri" to emriTjeter, "fshireSe" to System.currentTimeMillis(), "fshireNga" to im.emri)).await()
        } catch (e: Exception) {
            return Fshirja(false, leje = e is FirebaseFirestoreException && e.code == FirebaseFirestoreException.Code.PERMISSION_DENIED)
        }
        var mbetur = 0
        suspend fun fshij(ref: com.google.firebase.firestore.DocumentReference) { try { ref.delete().await() } catch (e: Exception) { mbetur++ } }
        suspend fun fshijTeGjitha(q: com.google.firebase.firestore.Query, numero: Boolean = true) {
            try { q.get().await().documents.forEach { fshij(it.reference) } } catch (e: Exception) { if (numero) mbetur++ }
        }
        if (!gU.isNullOrEmpty()) {
            val g = db.collection("grupet").document(gU)
            fshij(g.collection("anetaret").document(u)); fshij(g.collection("afatet").document(u))
            try { g.collection("malli").document(u).delete().await() } catch (e: Exception) { } // Hyrja 100: si ekipa.js (malli i kolegut)
            fshijTeGjitha(g.collection("push").whereEqualTo("uid", u), numero = false)
            // Ishte admini i vetëm: admin bëhet anëtari më i vjetër (përndryshe askush s'mund të ftojë a të heqë)
            try {
                val mbet = g.collection("anetaret").get().await().documents
                // Hyrja 142 (web v384): ishte i vetmi: grupi fshihet krejt (më parë mbetej pa asnjë anëtar, edhe te "Hyr në një grup")
                if (mbet.isEmpty() && gU != "ekipa" && gU != Grupi.grupi()) {
                    for (k in listOf("feed", "kujtesa", "push", "afatet", "malli")) fshijTeGjitha(g.collection(k))
                    fshijTeGjitha(db.collection("ftesat").whereEqualTo("gid", gU))
                    fshijTeGjitha(db.collection("kerkesat_grupi").whereEqualTo("gid", gU))
                    fshij(db.collection("grupet_publike").document(gU)); fshij(g)
                }
                if (mbet.isNotEmpty() && mbet.none { it.getString("roli") == "pronar" }) {
                    val i = mbet.minByOrNull { (it.get("hyriSe") as? Number)?.toLong() ?: 0L }!!
                    g.collection("anetaret").document(i.id).set(mapOf("roli" to "pronar"), com.google.firebase.firestore.SetOptions.merge()).await()
                }
            } catch (e: Exception) { }
        }
        val gIm = Grupi.grupi()
        if (gIm != null && gIm != gU) try { db.collection("grupet").document(gIm).collection("anetaret").document(u).delete().await() } catch (e: Exception) { }
        try { db.collection("ekipa_anetaret").document(u).delete().await() } catch (e: Exception) { }
        try { db.collection("ekipa_afatet").document(u).delete().await() } catch (e: Exception) { }
        // Ftesat në pritje për këtë emër: emri lirohet dhe një llogari e re me të njëjtin emër s'duhet t'i gjejë
        // v302: edhe ftesat sipas uid-së dhe emrat/{emri} (lidhja emër → uid)
        fshijTeGjitha(db.collection("ftesat").whereEqualTo("uid", u), numero = false)
        if (emriTjeter.isNotEmpty()) fshijTeGjitha(db.collection("ftesat").whereEqualTo("perdoruesi", emriTjeter), numero = false)
        if (emriTjeter.isNotEmpty()) try {
            val e = db.collection("emrat").document(emriTjeter)
            if (e.get().await().getString("uid") == u) e.delete().await()
        } catch (e: Exception) { }
        // Hyrja 71 (pronari): krejt emrat e kësaj llogarie (edhe të vjetrit) lirohen; vetëm fshirja nga administratori i liron
        fshijTeGjitha(db.collection("emrat").whereEqualTo("uid", u), numero = false)
        val dq = db.collection("dyqane").document(u)
        // Hyrja 142 (web v384): edhe skedarët për PC-në (me copat e tyre) dhe lista e pajisjeve
        try { dq.collection("skedaret").get().await().documents.forEach { fshijTeGjitha(it.reference.collection("pjeset")); fshij(it.reference) } } catch (e: Exception) { mbetur++ }
        fshijTeGjitha(dq.collection("pjeset"))
        fshijTeGjitha(dq.collection("fletet"))
        fshij(dq)
        val pr = db.collection("perdoruesit").document(u)
        fshijTeGjitha(pr.collection("njoftimet"))
        fshijTeGjitha(pr.collection("pajisjet"))
        fshij(pr)
        try { db.collection("lejet").document(u).delete().await() } catch (e: Exception) { }
        try { db.collection("kujtesa_pritje").document(u).delete().await() } catch (e: Exception) { }
        fshijTeGjitha(db.collection("kerkesat_grupi").whereEqualTo("uid", u), numero = false)
        // Hyrja 102 (Worker 174): edhe te serveri i njoftimeve: fotoja, njoftimi ditor, ora e lidhur (Worker-i i vjetër: s'ka këtë rrugë)
        try { Push.fshiLlogarineTeServeri(u) } catch (e: Exception) { }
        llogarite.value = llogarite.value?.filter { it.uid != u }
        return Fshirja(true, mbetur = mbetur)
    }

    /** Ruan lejet (dhe e shënon llogarinë si të kontrolluar) → null ose "leje" / "rrjeti" */
    suspend fun ruaj(uid: String, l: Obj, emri: String): String? {
        if (!eshteAdmin()) return "leje"
        val a = llogarite.value?.firstOrNull { it.uid == uid }
        if (a == null || a.admin || Lejet.eshteAdmin(a.uid)) return "leje" // administratori s'preket kurrë
        return try {
            withTimeoutOrNull(15000) {
                db.collection("lejet").document(uid).set(mapOf(
                    "lejet" to Lejet.pastro(l), "kontrolluarSe" to System.currentTimeMillis(),
                    "kontrolluarNga" to site.stoku.vendas.Llogaria.perdoruesi.value?.emri.orEmpty().take(60), "emri" to emri.take(60)
                )).await()
            } ?: return "rrjeti"
            null
        } catch (e: Exception) {
            if (e is FirebaseFirestoreException && e.code == FirebaseFirestoreException.Code.PERMISSION_DENIED) "leje" else "rrjeti"
        }
    }

    // ---- Llogaritë e reja: të parat në këtë pajisje (si KEY_PD_PARE) ----
    val teReja = MutableStateFlow(0)
    private val njoftuar = HashSet<String>()
    private fun lexoPare(): MutableList<String>? = try {
        StokuApp.prefsOse("perdoruesit_pare", "").takeIf { it.isNotEmpty() }?.let { Json.lexo(it).siListe().filterIsInstance<String>().toMutableList() }
    } catch (e: Exception) { null }
    private fun ruajPare(l: List<String>) = StokuApp.vendosPref("perdoruesit_pare", Json.shkruaj(l.takeLast(1000)))

    private fun njoftoLlogaritEReja() {
        if (!gati()) return
        val rinj = lista().filter { it.statusi == "ri" }
        var pare = lexoPare()
        if (pare == null) { // hera e parë në këtë pajisje: llogaritë e vjetra (pa krijuarSe) s'njoftohen si të reja
            pare = rinj.filter { it.a.krijuarSe == 0L }.map { it.a.uid }.toMutableList()
            ruajPare(pare)
        }
        val te = rinj.filter { !pare.contains(it.a.uid) }
        teReja.value = te.size
        val paNjoftuar = te.filter { njoftuar.add(it.a.uid) }
        if (paNjoftuar.isNotEmpty() && !faqjaHapur) site.stoku.vendas.ui.Toast.trego(
            (if (paNjoftuar.size == 1) "Llogari e re: " + paNjoftuar[0].a.emri + ". Kontrolloja lejet" else "${paNjoftuar.size} llogari të reja. Kontrolloji lejet") +
                " te Cilësimet → Përdoruesit.", 5000)
    }
    var faqjaHapur = false
    /** Administratori e hapi listën: llogaritë e pakontrolluara s'janë më "të reja" (mbeten te "Pa u kontrolluar") */
    fun shenoTeParet() {
        if (!gati()) return
        val pare = lexoPare() ?: mutableListOf()
        lista().forEach { if (it.statusi == "ri" && !pare.contains(it.a.uid)) pare.add(it.a.uid) }
        ruajPare(pare)
        teReja.value = 0
    }

    /** Afatet e një llogarie (vetëm për t'u parë): dyqani lexohet nga Firebase (rregullat e lejojnë për administratorin) */
    suspend fun afatetE(uid: String): Pair<List<Obj>, List<Obj>>? = try {
        withTimeoutOrNull(20000) { Sinkronizimi.merrDyqanin(uid) }?.let { g ->
            g["afatet"].siListe().mapNotNull { it.siObj() } to g["marketet"].siListe().mapNotNull { it.siObj() }
        }
    } catch (e: Exception) { null }
}
