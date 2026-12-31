package site.stoku.vendas

import android.content.Context
import android.net.ConnectivityManager
import android.net.Network
import android.os.Handler
import android.os.Looper
import com.google.firebase.firestore.DocumentReference
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.ListenerRegistration
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlinx.coroutines.tasks.await
import site.stoku.logjika.Bashkimi
import site.stoku.logjika.MObj
import site.stoku.logjika.Obj
import site.stoku.logjika.Ruajtja
import site.stoku.logjika.numerOse0
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * Sinkronizimi me Firebase, si te web-i (app-tel.js + ruajtja.js):
 *  - hyrja: merret dyqani nga cloud-i dhe bashkohet me këtë telefon (telefon i ri e merr ashtu siç është);
 *  - çdo ndryshim: pas 1.5 s (afatet 0.3 s) lexim + bashkim + shkrim në një transaksion (dy pajisje njëkohësisht s'ia
 *    fshijnë ndryshimet njëra-tjetrës); vetëm pjesët që ndryshuan rishkruhen;
 *  - dëgjuesi: ndryshimet e pajisjeve të tjera vijnë brenda sekondës;
 *  - pa internet: ndryshimet mbeten në telefon dhe dërgohen vetë sa kthehet lidhja (riprovim çdo 15 s).
 */
object Sinkronizimi {
    private val db: FirebaseFirestore get() = FirebaseFirestore.getInstance()
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main + StokuApp.trajtuesi(false))
    private val dora = Handler(Looper.getMainLooper())

    private val _statusi = MutableStateFlow("")
    /** "Duke sinkronizuar…", "U sinkronizua 12:30.", "S'u sinkronizua (pa internet?)…" */
    val statusi: StateFlow<String> get() = _statusi
    private val _gabim = MutableStateFlow(false)
    val gabim: StateFlow<Boolean> get() = _gabim

    @Volatile private var uid: String? = null // lexohet edhe nga filli i transaksionit
    private var dukeSinkronizuar = false
    private var serish = false
    private var deshtoi = false
    private var uidISinkronizuar: String? = null
    private var remoteNePritje: Obj? = null
    private var dKryesori: ListenerRegistration? = null
    private var dPjeset: ListenerRegistration? = null
    private val kohezi = Runnable { kryeSinkronizimin() }
    private var kaKohezues = false

    fun nis(ctx: Context) {
        Llogaria.nis(ctx)
        Dyqani.kurNdryshon = { ms -> planifiko(ms) }
        scope.launch {
            Llogaria.perdoruesi.collect { p ->
                if (p?.uid == uid) return@collect
                ndalDegjuesin()
                uid = p?.uid
                uidISinkronizuar = null
                if (p != null) {
                    Dyqani.vendosPronarin(p.uid)
                    sinkronizoNeHyrje()
                } else _statusi.value = ""
            }
        }
        // Kthehet interneti: dërgohet menjëherë çfarë pret dhe rinis dëgjuesi
        try {
            val cm = ctx.getSystemService(ConnectivityManager::class.java)
            cm?.registerDefaultNetworkCallback(object : ConnectivityManager.NetworkCallback() {
                override fun onAvailable(network: Network) {
                    dora.post {
                        if (uid == null) return@post
                        if (uidISinkronizuar != uid) sinkronizoNeHyrje()
                        else { kryeSinkronizimin(); if (dKryesori == null) nisDegjuesin() }
                    }
                }
            })
        } catch (e: Exception) { /* ok */ }
    }

    private fun ora(): String = SimpleDateFormat("HH:mm", Locale.ROOT).format(Date())

    fun planifiko(ms: Long = 1500) {
        if (uid == null) return
        dora.removeCallbacks(kohezi)
        dora.postDelayed(kohezi, ms)
        kaKohezues = true
    }

    /** Aplikacioni kalon në sfond me një ruajtje në pritje: dërgohet menjëherë */
    fun dergoNesePret() { if (kaKohezues && uid != null) kryeSinkronizimin() }

    /** Kur kthehesh në aplikacion pas një dështimi */
    fun neRikthim() {
        if (uid == null) return
        if (uidISinkronizuar == null) sinkronizoNeHyrje() // sinkronizimi i hyrjes s'u krye ende
        else if (deshtoi) kryeSinkronizimin()
    }

    // ---------------- Ruajtja në Firestore (ruajtja.js) ----------------
    private fun refKryesor(u: String): DocumentReference = db.collection("dyqane").document(u)
    private fun refPjesa(u: String, i: Int): DocumentReference = db.collection("dyqane").document(u).collection("pjeset").document("p$i")

    private suspend fun merr(u: String): Obj? {
        val k = refKryesor(u).get().await()
        val kryesori = if (k.exists()) k.data else null
        val n = numerOse0(kryesori?.get("pjeset")).toInt()
        val pjeset = (0 until n).map { i -> refPjesa(u, i).get().await().let { if (it.exists()) it.data else null } }
        return Ruajtja.bashkoPjeset(kryesori, pjeset)
    }

    /** Dyqani i një llogarie tjetër (administratori: afatet e saj, vetëm për t'u parë) */
    suspend fun merrDyqanin(u: String): Obj? = merr(u)

    /** Administratori: ndryshon dyqanin e një llogarie tjetër në një transaksion (si ndryshoDyqaninEPerdoruesit); kthen gjendjen e re */
    suspend fun ndryshoDyqaninE(u: String, fn: (Obj?) -> Obj): Obj = bashkoDheRuaj(u, fn)

    /** Lexim + bashkim + shkrim në një transaksion; kthen gjendjen e bashkuar */
    private suspend fun bashkoDheRuaj(u: String, fnBashko: (Obj?) -> Obj): Obj = db.runTransaction { tx ->
        val s = tx.get(refKryesor(u))
        val k = if (s.exists()) s.data else null
        val nPara = numerOse0(k?.get("pjeset")).toInt()
        val pjesetPara = (0 until nPara).map { i -> tx.get(refPjesa(u, i)).let { if (it.exists()) it.data else null } }
        val eRe = fnBashko(Ruajtja.bashkoPjeset(k, pjesetPara))
        val nd = Ruajtja.ndajNePjese(eRe, nPara)
        if (k == null || Ruajtja.kryesoriKanonik(k) != Ruajtja.kryesoriKanonik(nd.kryesori)) tx.set(refKryesor(u), nd.kryesori)
        nd.pjeset.forEachIndexed { i, pj ->
            val para = pjesetPara.getOrNull(i)
            if (para == null || Ruajtja.pjesaKanonike(para) != Ruajtja.pjesaKanonike(pj)) tx.set(refPjesa(u, i), pj)
        }
        eRe
    }.await()

    private fun bashkoPaFshirje(cloud: Obj?, lokal: Obj): Obj = Bashkimi.sigurojFolderat(Bashkimi.bashko(cloud, lokal))!!

    // ---------------- Sinkronizimi ----------------
    private fun sinkronizoNeHyrje() {
        val u = uid ?: return
        if (uidISinkronizuar == u) return
        uidISinkronizuar = u
        _statusi.value = "Duke sinkronizuar…"
        scope.launch {
            try {
                val g = merr(u)
                if (uid != u) return@launch
                if (g != null) {
                    if (Dyqani.eshteIPaprekur() && (g["foldera"] as? List<*>)?.isNotEmpty() == true) Dyqani.zbatoGjendjenNgaCloud(g)
                    else {
                        // Bashkimi i një dyqani të madh jashtë fillit kryesor (ekrani s'ngrin); kur dyqani ndryshon ndërkohë, bëhet sërish
                        val v0 = Dyqani.versioniLokal; val lokal = Dyqani.gjendjaPerCloud()
                        var b = withContext(Dispatchers.Default) { bashkoPaFshirje(g, lokal) }
                        if (uid != u) return@launch
                        if (Dyqani.versioniLokal != v0) b = bashkoPaFshirje(g, Dyqani.gjendjaPerCloud())
                        Dyqani.zbatoGjendjenNgaCloud(b)
                    }
                }
            } catch (e: Exception) {
                if (uid != u) return@launch // Hyrja 142: ndërkohë u dol ose hyri një llogari tjetër: gjendja e saj s'preket
                uidISinkronizuar = null // pa internet: provohet sërish kur kthehet lidhja
                _statusi.value = "S'u sinkronizua (pa internet?) · " + ora()
                _gabim.value = true
                // Edhe pa ndryshim rrjeti (gabim i çastit i serverit): provohet vetë pas 15 s; më parë dëgjuesi i pajisjeve të tjera
                // s'nisej më deri te rihapja e aplikacionit
                dora.postDelayed({ if (uid == u && uidISinkronizuar == null) sinkronizoNeHyrje() }, 15000)
                return@launch
            }
            kryeSinkronizimin()
            nisDegjuesin()
        }
    }

    fun kryeSinkronizimin() {
        val u = uid ?: return
        dora.removeCallbacks(kohezi); kaKohezues = false
        if (dukeSinkronizuar) { serish = true; return }
        dukeSinkronizuar = true
        _statusi.value = "Duke sinkronizuar…"
        val versioniPara = Dyqani.versioniLokal
        scope.launch {
            var ok: Obj? = null
            try {
                ok = bashkoDheRuaj(u) { cloud ->
                    // Hyrja 142: transaksioni provohet disa herë; ndërkohë në telefon mund të jenë të dhënat e një llogarie tjetër (uid ndryshon para tyre)
                    val lokal = Dyqani.gjendjaPerCloud()
                    check(uid == u)
                    bashkoPaFshirje(cloud, lokal)
                }
            } catch (e: Exception) { /* pa internet */ }
            // A ndryshon gjë këtu? Krahasimi i dy dyqaneve të plota bëhet jashtë fillit kryesor (ekrani s'ngrin te dyqanet e mëdha);
            // dukeSinkronizuar mbetet true deri pas tij, që dëgjuesi të presë
            var ndryshe = true
            val rez = ok
            if (rez != null && uid == u && versioniPara == Dyqani.versioniLokal) {
                val lokal = Dyqani.gjendjaPerCloud()
                ndryshe = try { withContext(Dispatchers.Default) { !Bashkimi.eNjejte(rez, lokal) } } catch (e: kotlinx.coroutines.CancellationException) { throw e } catch (e: Exception) { true }
            }
            dukeSinkronizuar = false
            if (uid != u) { if (serish) { serish = false; planifiko(0) }; return@launch } // Hyrja 142: llogaria e re priste këtë: sinkronizohet tani
            if (ok != null) {
                Dyqani.pastroFshirjet()
                if (versioniPara == Dyqani.versioniLokal) { if (ndryshe) Dyqani.zbatoBashkimin(ok, dihetQeNdryshon = true) } else planifiko()
                _statusi.value = "U sinkronizua " + ora() + "."
                _gabim.value = false
                deshtoi = false
            } else {
                _statusi.value = "S'u sinkronizua (pa internet?) · riprovohet vetë"
                _gabim.value = true
                deshtoi = true
                dora.removeCallbacks(kohezi); dora.postDelayed(kohezi, 15000); kaKohezues = true
            }
            if (serish) { serish = false; planifiko() }
            zbatoRemoteNePritje()
        }
    }

    // Ndryshimi nga një pajisje tjetër: bashkimi dhe krahasimet (të rënda te dyqanet e mëdha) bëhen jashtë fillit kryesor; zbatimi
    // në fillin kryesor, vetëm nëse dyqani këtu s'ka ndryshuar ndërkohë (përndryshe provohet sërish me gjendjen e re). Një nga një:
    // ndryshimi që vjen gjatë punës pret te remoteNePritje.
    private var dukeZbatuar = false
    private fun zbatoNgaCloudBashkuar(remote: Obj) {
        if (dukeZbatuar) { remoteNePritje = remote; return }
        val u = uid ?: return
        dukeZbatuar = true
        val v0 = Dyqani.versioniLokal; val lokal = Dyqani.gjendjaPerCloud()
        scope.launch {
            var b: Obj? = null; var ndryshe = false; var siCloud = true
            try {
                withContext(Dispatchers.Default) {
                    val x = bashkoPaFshirje(remote, lokal)
                    b = x; ndryshe = !Bashkimi.eNjejte(x, lokal); siCloud = Bashkimi.eNjejte(x, remote)
                }
            } catch (e: kotlinx.coroutines.CancellationException) { dukeZbatuar = false; throw e } catch (e: Exception) { b = null }
            dukeZbatuar = false
            if (uid != u) return@launch
            val rez = b
            if (rez == null) { zbatoRemoteNePritje(); return@launch }
            if (Dyqani.versioniLokal != v0 || dukeSinkronizuar) {
                // dyqani ndryshoi këtu (ose po sinkronizohet): ky rezultat s'vlen më; provohet sërish me gjendjen e re
                if (remoteNePritje == null) remoteNePritje = remote
                zbatoRemoteNePritje()
                return@launch
            }
            if (ndryshe) Dyqani.zbatoBashkimin(rez, dihetQeNdryshon = true)
            if (!siCloud && !kaKohezues) planifiko()
            zbatoRemoteNePritje()
        }
    }

    private fun zbatoRemoteNePritje() {
        val r = remoteNePritje ?: return
        if (dukeSinkronizuar || dukeZbatuar) return
        remoteNePritje = null
        zbatoNgaCloudBashkuar(r)
    }

    // Dëgjuesi: kryesori + pjesët (si ruajtja.degjo)
    private fun nisDegjuesin() {
        ndalDegjuesin()
        val u = uid ?: return
        var kryesori: Map<String, Any?>? = null; var kaKryesor = false
        var pjeset: Map<String, Map<String, Any?>> = emptyMap(); var kaPjese = false
        var pritjeK = false; var pritjeP = false
        fun njofto() {
            pritjaDegjuesit = 15000L // punon: gabimi i radhës provohet sërish shpejt
            if (!kaKryesor || !kaPjese || uid != u) return
            val n = numerOse0(kryesori?.get("pjeset")).toInt()
            val l = (0 until n).map { pjeset["p$it"] }
            if (l.any { it == null }) return // pjesët e reja ende s'kanë mbërritur
            val remote = Ruajtja.bashkoPjeset(kryesori, l) ?: return
            if (pritjeK || pritjeP || dukeSinkronizuar) { remoteNePritje = remote; return }
            remoteNePritje = null
            zbatoNgaCloudBashkuar(remote)
        }
        dKryesori = refKryesor(u).addSnapshotListener { s, e ->
            if (e != null) { rinisPasPak(); return@addSnapshotListener }
            if (s == null) return@addSnapshotListener
            kryesori = if (s.exists()) s.data else null; kaKryesor = true; pritjeK = s.metadata.hasPendingWrites()
            njofto()
        }
        dPjeset = refKryesor(u).collection("pjeset").addSnapshotListener { s, e ->
            if (e != null) { rinisPasPak(); return@addSnapshotListener }
            if (s == null) return@addSnapshotListener
            pjeset = s.documents.associate { it.id to (it.data ?: emptyMap()) }; kaPjese = true; pritjeP = s.metadata.hasPendingWrites()
            njofto()
        }
    }

    private var pritjaDegjuesit = 15000L
    private fun rinisPasPak() {
        ndalDegjuesin()
        dora.postDelayed({ if (uid != null && dKryesori == null) nisDegjuesin() }, pritjaDegjuesit)
        pritjaDegjuesit = minOf(5 * 60000L, pritjaDegjuesit * 2)
    }

    private fun ndalDegjuesin() {
        dKryesori?.remove(); dKryesori = null
        dPjeset?.remove(); dPjeset = null
        remoteNePritje = null
    }

    /**
     * "Rikthe nga cloud": të dhënat e telefonit zëvendësohen me ato të ruajtura në cloud (si cloudRiktheTani te web-i)
     * → numri i produkteve të rikthyera, -1 kur cloud-i s'ka asgjë, null kur s'u lexua (internet)
     */
    suspend fun riktheNgaCloud(): Int? {
        val u = uid ?: return null
        val g = try { merr(u) } catch (e: Exception) { return null } ?: return -1
        if (uid != u) return null
        ndalDegjuesin()
        Dyqani.harroFshirjet()
        Dyqani.zbatoGjendjenNgaCloud(g)
        uidISinkronizuar = u
        nisDegjuesin()
        _statusi.value = "U rikthye nga cloud " + ora() + "."
        _gabim.value = false
        return Dyqani.g.produktet.size
    }

    /** "Sinkronizo tani" (prekja e logos): edhe rilexim nga cloud-i */
    fun rifresko() {
        if (uid == null) return
        uidISinkronizuar = null
        sinkronizoNeHyrje()
    }

    @Suppress("unused") private fun kopje(m: Map<String, Any?>): MObj = LinkedHashMap(m)
}
