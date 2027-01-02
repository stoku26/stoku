package site.stoku.ora

import android.content.ComponentName
import android.content.Context
import androidx.wear.tiles.TileService
import androidx.wear.watchface.complications.datasource.ComplicationDataSourceUpdateRequester
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Deferred
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.async
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.security.SecureRandom
import java.time.LocalDate
import java.util.TimeZone

// v241: marketi = emri i marketit (`mk`), kur përdoruesi punon në disa markete (merchandiserët)
data class Afat(val id: String, val emri: String, val barkodi: String, val data: String, val sasia: Int?, val furnizuesi: String = "", val marketi: String = "") {
    /** Barkodi si rresht më vete te karta dhe te produkti; "" kur vetë emri është barkodi (produkt pa emër) */
    val barkodiVec: String get() = if (barkodi.isBlank() || barkodi == emri) "" else barkodi
}

private fun shtoDite(iso: String, n: Long): String = try { LocalDate.parse(iso).plusDays(n).toString() } catch (e: Exception) { iso }

// v238: të gjitha afatet aktive (GET /ora/krejt): d7/d30 = data e sotme + 7 / + 30 ditë (krahasime teksti, si te serveri)
data class Krejt(val dita: String, val d7: String, val d30: String, val krejt: List<Afat>) {
    /** Pa produktet e hequra */
    fun pa(ids: Set<String>) = copy(krejt = krejt.filter { it.id !in ids })
    /** Produktet kthehen ("Zhbëj"), sipas datës */
    fun me(l: List<Afat>): Krejt { if (l.isEmpty()) return this; val ka = krejt.map { it.id }.toSet(); return copy(krejt = (krejt + l.filter { it.id !in ka }).sortedWith(compareBy({ it.data }, { it.emri }))) }
    /** Lista e ruajtur një ditë tjetër: kufijtë "7 ditë" dhe "30 ditë" nga dita e sotme */
    fun tani(sotD: String = LocalDate.now().toString()) = if (dita.isBlank() || dita >= sotD) this else copy(dita = sotD, d7 = shtoDite(sotD, 7), d30 = shtoDite(sotD, 30))
}

data class Lista(
    val dita: String,
    val sot: List<Afat>,
    val java: List<Afat>,
    val javaN: Int,
    val skaduara: Int,
    val skaduaraL: List<Afat>,
    val ekipa: Boolean,
    val emri: String,
    /** Dita kur e dha serveri; `dita` = dita sipas së cilës janë ndarë produktet (shih tani) */
    val eMarre: String = dita,
) {
    /** Pa produktet e hequra (edhe numrat: `java` dhe `skaduaraL` kanë më së shumti 60, numrat janë të plotë) */
    fun pa(ids: Set<String>) = copy(
        sot = sot.filter { it.id !in ids },
        java = java.filter { it.id !in ids }, javaN = (javaN - java.count { it.id in ids }).coerceAtLeast(0),
        skaduaraL = skaduaraL.filter { it.id !in ids }, skaduara = (skaduara - skaduaraL.count { it.id in ids }).coerceAtLeast(0),
    )
    /** Produktet kthehen ("Zhbëj", ose heqja s'u ruajt), secili në vendin e vet sipas datës, me renditjen e serverit */
    fun me(l: List<Afat>): Lista {
        if (l.isEmpty()) return this
        val ka = (sot + java + skaduaraL).map { it.id }.toSet()
        val reja = l.filter { it.id !in ka }
        val d7 = try { LocalDate.parse(dita).plusDays(7).toString() } catch (e: Exception) { dita }
        val sk = reja.filter { it.data < dita }; val s = reja.filter { it.data == dita }; val j = reja.filter { it.data > dita && it.data <= d7 }
        return copy(
            sot = (sot + s).sortedBy { it.emri },
            java = (java + j).sortedBy { it.data }, javaN = javaN + j.size,
            skaduaraL = (skaduaraL + sk).sortedByDescending { it.data }, skaduara = skaduara + sk.size,
        )
    }

    /** Serveri i ka prerë rreshtat e njërës pjesë (MAKS_RRESHTA): numri është i plotë, lista jo */
    val ePrere: Boolean get() = javaN > java.size || skaduara > skaduaraL.size || sot.size >= MAKS_RRESHTA

    /** 2.1.2027: me mbi 60 të skaduara titulli tregonte 75, lista 60, dhe "Hiqi të gjitha" i linte 15. Të tjerat merren nga lista e plotë. */
    private fun plotesuar(krejt: () -> Krejt?): Lista {
        if (!ePrere) return this
        val k = krejt()?.krejt ?: return this
        val ka = (sot + java + skaduaraL).mapTo(HashSet()) { it.id }; val d7 = shtoDite(dita, 7)
        val s = if (sot.size >= MAKS_RRESHTA) k.filter { it.data == dita && it.id !in ka } else emptyList()
        val j = k.filter { it.data > dita && it.data <= d7 && it.id !in ka }.sortedBy { it.data }.take((javaN - java.size).coerceAtLeast(0))
        val sk = k.filter { it.data < dita && it.id !in ka }.sortedByDescending { it.data }.take((skaduara - skaduaraL.size).coerceAtLeast(0))
        if (s.isEmpty() && j.isEmpty() && sk.isEmpty()) return this
        return copy(sot = (sot + s).sortedBy { it.emri }, java = (java + j).sortedBy { it.data }, skaduaraL = (skaduaraL + sk).sortedByDescending { it.data })
    }

    /**
     * Lista gati për ekran: me krejt rreshtat (plotesuar) dhe e ndarë sipas ditës së SOTME. 2.1.2027: lista e ruajtur një ditë tjetër (pa internet,
     * ose derisa të vijë e reja) i nxirrte produktet e djeshme ende te "SKADOJNË SOT" dhe ato të sotmet te "KËTË JAVË" (edhe pllaka dhe
     * komplikacioni i numëronin gabim). krejt: lista e plotë, lexohet vetëm kur duhet.
     */
    fun tani(sotD: String = LocalDate.now().toString(), krejt: () -> Krejt?): Lista {
        val l = plotesuar(krejt)
        if (l.dita.isBlank() || l.dita >= sotD) return l
        val kemi = l.sot + l.java + l.skaduaraL; val ka = kemi.mapTo(HashSet()) { it.id }
        val kufiri = shtoDite(l.dita, 7); val d7 = shtoDite(sotD, 7) // pas ditës së 7-të lista e vjetër s'dinte gjë: merren nga lista e plotë
        val te = kemi + krejt()?.krejt.orEmpty().filter { it.data > kufiri && it.data <= d7 && it.id !in ka }
        val jv = te.filter { it.data > sotD }.sortedBy { it.data }; val sk = te.filter { it.data < sotD }.sortedByDescending { it.data }
        return l.copy(
            dita = sotD, sot = te.filter { it.data == sotD }.sortedBy { it.emri }, java = jv, javaN = jv.size + (l.javaN - l.java.size).coerceAtLeast(0),
            skaduaraL = sk, skaduara = sk.size + (l.skaduara - l.skaduaraL.size).coerceAtLeast(0),
        )
    }
}

/** Sa rreshta jep serveri për secilën pjesë të listës (/ora/sot te stoku-push.js) */
const val MAKS_RRESHTA = 60

data class Koleg(val uid: String, val emri: String)

class DuhetRilidhur : Exception("rilidh")

class PaLidhje : Exception("pa-lidhje")

// Lidhja me serverin stoku-push (Cloudflare). Ora identifikohet me një sekret 64-hex që krijohet këtu dhe
// lidhet me llogarinë kur përdoruesi e shkruan kodin 6-shifror te telefoni (Cilësimet → Ora e dorës → Lidh orën).
object Api {
    /** Vetëm testet (server i rremë) e ndryshojnë */
    @androidx.annotation.VisibleForTesting @Volatile internal var serveri = "https://stoku-push.mendurb.workers.dev"
    private val rastesi = SecureRandom()

    private fun prefs(ctx: Context) = ctx.getSharedPreferences("stoku", Context.MODE_PRIVATE)
    // Punët që s'duhet të ndalen kur mbyllet ekrani (p.sh. njoftimi i serverit për shkëputjen)
    private val sfondi = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    // @Synchronized: aplikacioni, tile-i dhe komplikacioni mund ta kërkojnë njëkohësisht (pa të dilnin dy sekrete/kode)
    @Synchronized fun sekreti(ctx: Context): String {
        val p = prefs(ctx)
        p.getString("sekret", null)?.let { return it }
        val b = ByteArray(32).also { rastesi.nextBytes(it) }
        val s = b.joinToString("") { "%02x".format(it) }
        p.edit().putString("sekret", s).apply()
        return s
    }

    @Synchronized fun kodi(ctx: Context): String {
        val p = prefs(ctx)
        p.getString("kodi", null)?.let { return it }
        return kodiIRi(ctx)
    }

    @Synchronized fun kodiIRi(ctx: Context): String {
        val k = (100000 + rastesi.nextInt(900000)).toString()
        prefs(ctx).edit().putString("kodi", k).apply()
        return k
    }

    fun lidhur(ctx: Context) = prefs(ctx).getBoolean("lidhur", false)

    // v316 (Worker 173): modeli i orës dhe versioni i aplikacionit, që telefoni t'i tregojë te "Ora e dorës" (ora e lidhur)
    fun modeli(ctx: Context): String = (try { android.provider.Settings.Global.getString(ctx.contentResolver, "device_name") } catch (e: Exception) { null })
        ?.takeIf { it.isNotBlank() } ?: android.os.Build.MODEL.orEmpty()
    /** Numri i ndërtimit (95). Versioni play e ka versionCode 1 000 000 + numri (Play: i ndryshëm nga telefoni): hiqet pjesa e Play-it,
     *  përndryshe Cilësimet shkruanin "1.0.1000095" dhe Worker-i (numerOres < 100 000) e hidhte, telefoni tregonte "Versioni në orë: –". */
    fun versioni(ctx: Context): Int = try { (ctx.packageManager.getPackageInfo(ctx.packageName, 0).longVersionCode % 1_000_000L).toInt() } catch (e: Exception) { 0 }

    /** Emri i versionit si te Google Play ("1.0.15"); më parë Cilësimet tregonin numrin e ndërtimit ("1.0.152") */
    fun emriVersionit(ctx: Context): String = try { ctx.packageManager.getPackageInfo(ctx.packageName, 0).versionName ?: "" } catch (e: Exception) { "" }

    // Shkëputja (Cilësimet → Shkëput orën): këtu fshihet menjëherë krejt (sekreti, lista, radha) dhe krijohet sekret i ri, që ora
    // të mos e lexojë më llogarinë e vjetër; serveri njoftohet në sfond me sekretin e vjetër dhe e fshin lidhjen. Më parë ora priste
    // serverin (deri në 25 s pa internet) para se të dilte ekrani i kodit.
    fun shkeput(ctx: Context) {
        val sekret = prefs(ctx).getString("sekret", null)
        synchronized(kyci) { prefs(ctx).edit().clear().apply(); kthyer.clear() } // apply: leximet e mëpasshme e shohin menjëherë; edhe radha
        RadhaJob.anulo(ctx)
        rifreskoTileDheKomplikacionin(ctx)
        if (sekret != null) sfondi.launch { try { thirr("POST", "/ora/shkeput", JSONObject(), sekret) } catch (e: Exception) { } }
    }

    // Serveri s'e njeh lidhjen (401): vetëm ekrani i kodit, PA e fshirë lidhjen te serveri dhe pa sekret të ri. Kur 401 ishte vetëm
    // i çastit (KV-ja e Cloudflare-it s'e kishte ende lidhjen në atë vend), ekrani i kodit e gjen lidhjen me të njëjtin sekret dhe
    // kthehet vetë te lista; përndryshe ora lidhet sërish me kod nga telefoni. Më parë ora e fshinte vetë lidhjen te serveri.
    fun humbiLidhja(ctx: Context) {
        synchronized(kyci) { kthyer.clear() }
        prefs(ctx).edit().putBoolean("lidhur", false).remove("lista").remove("krejt").apply()
        rifreskoTileDheKomplikacionin(ctx)
    }

    // Serveri s'e ruajti dot tash (KV-ja pranon ~1 shkrim në sekondë për të njëjtin çelës, kufiri i Cloudflare-it, gabim i çastit):
    // kërkesa provohet sërish më vonë (jo "u ruajt", as "s'ruhet dot kurrë")
    private fun provoMeVone(st: Int) = st >= 500 || st == 429 || st == 408

    // shpejt: për tile-in dhe komplikacionin. Kërkesa e bllokuar s'ndalet nga withTimeoutOrNull, prandaj kufijtë e
    // lidhjes janë vetë të shkurtër (përndryshe tile-i rrinte bosh deri në 25 s para se të shfaqte listën e ruajtur)
    private fun thirr(metoda: String, rruga: String, trup: JSONObject?, sekret: String?, shpejt: Boolean = false): Pair<Int, JSONObject> {
        val c = URL(serveri + rruga).openConnection() as HttpURLConnection
        try {
            c.requestMethod = metoda
            c.connectTimeout = if (shpejt) 4000 else 10000
            c.readTimeout = if (shpejt) 5000 else 15000
            c.setRequestProperty("Accept", "application/json")
            if (sekret != null) c.setRequestProperty("X-Stoku-Ora", sekret)
            if (trup != null) {
                c.doOutput = true
                c.setRequestProperty("Content-Type", "application/json")
                c.outputStream.use { it.write(trup.toString().toByteArray(Charsets.UTF_8)) }
            }
            val kodi = c.responseCode
            val tekst = (if (kodi < 400) c.inputStream else c.errorStream)?.bufferedReader()?.use { it.readText() } ?: "{}"
            return kodi to (try { JSONObject(tekst) } catch (e: Exception) { JSONObject() })
        } finally {
            c.disconnect()
        }
    }

    /** Web v386: raportet e gabimeve (Gabimet.kt) → statusi HTTP; me sekretin vetëm kur ora është e lidhur (serveri e gjen llogarinë) */
    fun dergoGabimet(ctx: Context, trup: JSONObject): Int = thirr("POST", "/gabimi", trup, if (lidhur(ctx)) sekreti(ctx) else null).first

    // Kthen true kur telefoni e ka lidhur orën me llogarinë
    suspend fun kontrolloLidhjen(ctx: Context): Boolean = withContext(Dispatchers.IO) {
        fun trupi() = JSONObject().put("kodi", kodi(ctx)).put("sekret", sekreti(ctx)).put("model", modeli(ctx)).put("v", versioni(ctx))
        var (st, j) = thirr("POST", "/ora/kodi", trupi(), null)
        if (st == 409) { // kodi i zënë nga një orë tjetër: krijohet një i ri
            kodiIRi(ctx)
            val r = thirr("POST", "/ora/kodi", trupi(), null)
            st = r.first; j = r.second
        }
        // Serveri s'e ruajti kodin (shumë prova, gabim i çastit): më parë ekrani s'tregonte gjë dhe telefoni thoshte "kod i gabuar"
        if (st != 200 && st != 409) throw Exception("serveri-$st")
        val ok = st == 200 && j.optBoolean("lidhur")
        if (ok) {
            prefs(ctx).edit().putBoolean("lidhur", true).putString("emri", j.optString("emri")).apply()
            rifreskoTileDheKomplikacionin(ctx)
        }
        ok
    }

    // Kërkesa e nisur para "Shkëput orën" (deri në 25 s në rrugë, s'ndalet dot): përgjigjja e llogarisë së vjetër s'ruhet më në orë
    // (më parë lista e saj kthehej te pllaka dhe komplikacioni pas shkëputjes)
    private fun shkeputurNderkohe(ctx: Context, sekret: String) = prefs(ctx).getString("sekret", null) != sekret

    suspend fun merrListen(ctx: Context, shpejt: Boolean = false): Lista = withContext(Dispatchers.IO) {
        dergoRadhenPaGabim(ctx, shpejt) // v252: heqjet e bëra pa internet shkojnë te serveri para listës së re
        val tz = URLEncoder.encode(TimeZone.getDefault().id, "UTF-8")
        val m = URLEncoder.encode(modeli(ctx), "UTF-8")
        val sekret = sekreti(ctx)
        val (st, j) = thirr("GET", "/ora/sot?tz=$tz&v=${versioni(ctx)}&m=$m", null, sekret, shpejt)
        if (shkeputurNderkohe(ctx, sekret)) throw PaLidhje()
        if (st == 401) {
            // v316: edhe lista e plotë (ndryshe mbetej ajo e llogarisë së kaluar deri në rifreskimin e radhës)
            prefs(ctx).edit().putBoolean("lidhur", false).remove("lista").remove("krejt").apply()
            throw PaLidhje()
        }
        if (st != 200 || !j.optBoolean("ok")) throw Exception("serveri-$st")
        prefs(ctx).edit().putString("lista", j.toString()).putLong("listaKoha", System.currentTimeMillis()).apply()
        lexo(j).pa(teHequrat(ctx)).me(teKthyer())
    }

    // Lista e ndryshuar këtu (heqje nga rafti, zhbërje): ruhet si kopja e fundit, që tile-i dhe komplikacioni ta shohin menjëherë dhe
    // edhe pa internet (22.12.2026: pa e pyetur më serverin pas çdo heqjeje, dy kërkesa për secilën)
    fun ruajListen(ctx: Context, l: Lista) {
        fun arr(a: List<Afat>) = JSONArray().also { j ->
            a.forEach { x -> j.put(JSONObject().put("i", x.id).put("e", x.emri).put("b", x.barkodi).put("d", x.data).also { o -> x.sasia?.let { o.put("s", it) }; if (x.furnizuesi.isNotBlank()) o.put("f", x.furnizuesi); if (x.marketi.isNotBlank()) o.put("mk", x.marketi) }) }
        }
        val j = JSONObject().put("ok", true).put("dita", l.dita).put("sot", arr(l.sot)).put("java", arr(l.java)).put("javaN", l.javaN)
            .put("skaduara", l.skaduara).put("skaduaraL", arr(l.skaduaraL)).put("ekipa", l.ekipa).put("emri", l.emri).put("marre", l.eMarre)
        prefs(ctx).edit().putString("lista", j.toString()).apply()
    }

    // v238: të gjitha produktet (butonat "8 deri 30 ditë", "Mbi 30 ditë" dhe kërkimi); kopja e fundit ruhet për pa internet
    suspend fun merrKrejt(ctx: Context): Krejt = withContext(Dispatchers.IO) {
        dergoRadhenPaGabim(ctx)
        val tz = URLEncoder.encode(TimeZone.getDefault().id, "UTF-8")
        val sekret = sekreti(ctx)
        val (st, j) = thirr("GET", "/ora/krejt?tz=$tz", null, sekret)
        if (shkeputurNderkohe(ctx, sekret)) throw PaLidhje()
        if (st == 401) {
            prefs(ctx).edit().putBoolean("lidhur", false).remove("lista").remove("krejt").apply()
            throw PaLidhje()
        }
        if (st != 200 || !j.optBoolean("ok")) throw Exception("serveri-$st")
        val hequr = synchronized(kyci) { // bashkë: një heqje ndërkohë (fija tjetër) s'humb nga "krejtPa"
            teHequrat(ctx).also { h -> prefs(ctx).edit().putString("krejt", j.toString()).putLong("krejtKoha", System.currentTimeMillis()).putStringSet("krejtPa", h).apply() }
        }
        lexoKrejt(j).pa(hequr).me(teKthyer())
    }
    fun krejtERuajtur(ctx: Context): Krejt? = try {
        prefs(ctx).getString("krejt", null)?.let { j -> lexoKrejt(JSONObject(j)).pa(teHequrat(ctx) + krejtPa(ctx)).me(teKthyer()).tani() }
    } catch (e: Exception) { null }
    /** Produktet e hequra pas shkarkimit të fundit të listës së plotë. Kopja e ruajtur i ka ende: pa internet, 2 minuta pas heqjes
     *  (E_FRESKET_MS), dilnin prapë te kërkimi dhe te "8 deri 30 ditë". */
    private fun krejtPa(ctx: Context): Set<String> = prefs(ctx).getStringSet("krejtPa", null).orEmpty()
    /** Sa ms më parë u shkarkua krejt lista */
    fun moshaEKrejt(ctx: Context): Long = System.currentTimeMillis() - prefs(ctx).getLong("krejtKoha", 0L)
    private fun lexoKrejt(j: JSONObject) = Krejt(dita = j.optString("dita"), d7 = j.optString("d7"), d30 = j.optString("d30"), krejt = afatet(j.optJSONArray("krejt")))

    // Lista e fundit e ruajtur (për tile-in dhe komplikacionin kur s'ka internet), pa produktet që presin heqjen në radhë
    // (më parë tile-i dhe komplikacioni i numëronin ende pas heqjes pa internet), e ndarë sipas ditës së sotme
    fun listaERuajtur(ctx: Context): Lista? = try {
        prefs(ctx).getString("lista", null)?.let { j -> val k by lazy { krejtERuajtur(ctx) }; lexo(JSONObject(j)).pa(teHequrat(ctx)).me(teKthyer()).tani { k } }
    } catch (e: Exception) { null }

    // Tile-i dhe komplikacioni: kopja e ruajtur kur është e freskët (< 3 min, e së njëjtës ditë), që hapja e aplikacionit
    // të mos bëjë tre kërkesa njëra pas tjetrës (aplikacioni, tile-i, komplikacioni) përmes Bluetooth-it
    suspend fun merrMeCache(ctx: Context): Lista? {
        if (!lidhur(ctx)) return null
        val ruajtur = listaERuajtur(ctx)
        val mosha = System.currentTimeMillis() - prefs(ctx).getLong("listaKoha", 0L)
        if (ruajtur != null && mosha in 0..180_000L && ruajtur.eMarre == LocalDate.now().toString()) return ruajtur
        return try { merrListen(ctx, shpejt = true) } catch (e: Exception) { if (lidhur(ctx)) listaERuajtur(ctx) else null }
    }

    // ---------- Heqjet nga rafti (v252, 22.12.2026) ----------
    // Çdo heqje ose zhbërje shënohet së pari në orë (radha, me renditjen e bërjes), pastaj dërgohet në sfond. Kështu s'humb as kur s'ka
    // internet, as kur aplikacioni mbyllet menjëherë pas prekjes (më parë ruhej në orë vetëm pasi dështonte dërgimi). Dërgohet nga
    // aplikacioni, nga pllaka/komplikacioni dhe nga vetë Android-i sapo ka internet (RadhaJob), edhe me aplikacionin e mbyllur.
    private val radhaM = Mutex() // një dërgues në një kohë
    private val kyci = Any() // leximi + shkrimi i radhës (prekja në ekran dhe dërguesi punojnë njëkohësisht)
    private var neRruge = 0 // sa të parat e radhës po dërgohen tash: "Zhbëj" s'i anulon dot më, dërgon zhbërjen pas tyre

    /** krejt = false: diçka mbeti në radhë (pa internet); refuzuar: id-të që serveri s'i pranoi */
    class Dergimi(val krejt: Boolean, val refuzuar: Set<String>)

    private fun radha(ctx: Context): MutableList<JSONObject> = try {
        val a = JSONArray(prefs(ctx).getString("radha", "[]")); (0 until a.length()).mapTo(ArrayList()) { a.getJSONObject(it) }
    } catch (e: Exception) { ArrayList() }
    private fun ruajRadhen(ctx: Context, r: List<JSONObject>) { prefs(ctx).edit().putString("radha", JSONArray(r).toString()).apply() }
    fun neRadhe(ctx: Context): Int = synchronized(kyci) { radha(ctx).size }

    // Të hequrat e fundit (2 minuta pas heqjes ose pas dërgimit): serveri mund ta japë produktin edhe pak pas heqjes (KV-ja e Cloudflare-it
    // përhapet deri në 60 s) dhe lista mund të rifreskohet ndërsa heqja është ende në rrugë (dora u ngrit sërish): produkti s'duhet të kthehet.
    private const val E_FRESKET_MS = 120_000L
    private fun teFundit(ctx: Context): MutableMap<String, Long> {
        val m = HashMap<String, Long>()
        try { val o = JSONObject(prefs(ctx).getString("hequrTash", "{}") ?: "{}"); val tani = System.currentTimeMillis()
            o.keys().forEach { k -> val t = o.optLong(k); if (tani - t in 0..E_FRESKET_MS) m[k] = t } } catch (e: Exception) { }
        return m
    }
    private fun ruajTeFundit(ctx: Context, m: Map<String, Long>) { prefs(ctx).edit().putString("hequrTash", JSONObject(m).toString()).apply() }
    private fun ruajKrejtPa(ctx: Context, ids: Set<String>) { prefs(ctx).edit().putStringSet("krejtPa", ids).apply() }

    // "Zhbëj" para pak (2 minuta, vetëm në memorie): ana tjetër e së njëjtës vonesë. Serveri mund ta mbajë produktin si të hequr edhe deri në 60 s
    // pas zhbërjes, ose lista u nis para saj: produkti i kthyer zhdukej prapë nga lista në rifreskimin e parë.
    private val kthyer = LinkedHashMap<String, Pair<Afat, Long>>()
    fun uKthyen(l: List<Afat>) = synchronized(kyci) { val t = System.currentTimeMillis(); l.forEach { kthyer[it.id] = it to t } }
    private fun teKthyer(): List<Afat> = synchronized(kyci) {
        val t = System.currentTimeMillis(); kthyer.values.removeAll { t - it.second !in 0..E_FRESKET_MS }; kthyer.values.map { it.first }
    }

    /** Produktet që s'shfaqen: heqja pret në radhë (pa zhbërje pas saj) ose sapo u bë */
    fun teHequrat(ctx: Context): Set<String> = synchronized(kyci) {
        val h = HashSet(teFundit(ctx).keys)
        for (o in radha(ctx)) if (o.optBoolean("z")) h.remove(o.optString("i")) else h.add(o.optString("i"))
        h
    }

    /** Shënon heqjen (ose zhbërjen) në orë, menjëherë dhe pa rrjet; koha = kur u shtyp (v168). Zhbërja e një heqjeje të panisur e anulon. */
    fun sheno(ctx: Context, ids: List<String>, zhbej: Boolean) {
        val kur = System.currentTimeMillis()
        synchronized(kyci) {
            val r = radha(ctx); val f = teFundit(ctx)
            for (id in ids) {
                val j = if (zhbej) r.indices.lastOrNull { it >= neRruge && r[it].optString("i") == id && !r[it].optBoolean("z") } else null
                if (j != null) r.removeAt(j) else r.add(JSONObject().put("i", id).put("z", zhbej).put("k", kur))
                if (zhbej) f.remove(id) else { f[id] = kur; kthyer.remove(id) }
            }
            ruajRadhen(ctx, r); ruajTeFundit(ctx, f); ruajKrejtPa(ctx, if (zhbej) krejtPa(ctx) - ids.toSet() else krejtPa(ctx) + ids)
        }
        RadhaJob.planifiko(ctx)
    }

    /** Dërgimi i radhës jashtë ekranit: vazhdon edhe kur aplikacioni mbyllet; ekrani e pret vetëm rezultatin */
    fun dergo(ctx: Context): Deferred<Dergimi> { val c = ctx.applicationContext; return sfondi.async { dergoRadhen(c) } }

    // Dërgon radhën me renditje, disa bashkë kur janë të njëjtit lloj (serveri merr deri në 200). shpejt: pllaka dhe komplikacioni.
    suspend fun dergoRadhen(ctx: Context, shpejt: Boolean = false): Dergimi = withContext(Dispatchers.IO) { radhaM.withLock { dergoPaKyc(ctx, shpejt) } }
    private suspend fun dergoPaKyc(ctx: Context, shpejt: Boolean): Dergimi {
        val refuzuar = HashSet<String>()
        var riprovuar = false
        while (true) {
            val sekret = prefs(ctx).getString("sekret", null) ?: return Dergimi(true, refuzuar)
            val g = synchronized(kyci) { val r = radha(ctx); val z = r.firstOrNull()?.optBoolean("z"); r.takeWhile { it.optBoolean("z") == z }.take(100).also { neRruge = it.size } }
            if (g.isEmpty()) return Dergimi(true, refuzuar)
            val z = g[0].optBoolean("z")
            val trup = if (g.size == 1) JSONObject().put("i", g[0].optString("i")).put("zhbej", z).put("koha", g[0].optLong("k"))
                else JSONObject().put("i", "").put("ids", JSONArray(g.map { it.optString("i") })).put("zhbej", z).put("kohet", JSONArray(g.map { it.optLong("k") }))
            val st = try { thirr("POST", "/ora/hiq", trup, sekret, shpejt).first } catch (e: java.io.IOException) { 0 }
            if (st == 0 || st == 401 || provoMeVone(st)) {
                synchronized(kyci) { neRruge = 0 }
                if (st == 401) throw PaLidhje()
                // KV-ja pranon ~1 shkrim në sekondë për të njëjtin çelës (p.sh. "Zhbëj" menjëherë pas heqjes): edhe një herë pas 1.2 s
                if (st != 0 && !riprovuar && !shpejt) { riprovuar = true; delay(1200); continue }
                return Dergimi(false, refuzuar)
            }
            riprovuar = false
            val ids = g.map { it.optString("i") }
            synchronized(kyci) {
                ruajRadhen(ctx, radha(ctx).drop(g.size)); neRruge = 0
                val f = teFundit(ctx); val tani = System.currentTimeMillis()
                if (!z) ids.forEach { if (st == 200) f[it] = tani else f.remove(it) }
                // u zhbë ndërkohë (pret në radhë): s'është më e hequr
                radha(ctx).forEach { if (it.optBoolean("z")) f.remove(it.optString("i")) }
                ruajTeFundit(ctx, f)
                if (st != 200) { if (z) ids.forEach { kthyer.remove(it) } else ruajKrejtPa(ctx, krejtPa(ctx) - ids.toSet()) }
            }
            if (st != 200) refuzuar += ids // s'ruhet dot kurrë: s'provohet më
            if (neRadhe(ctx) > 0) delay(1100)
        }
    }
    private suspend fun dergoRadhenPaGabim(ctx: Context, shpejt: Boolean = false) {
        if (neRadhe(ctx) == 0) return
        try { dergoRadhen(ctx, shpejt) } catch (e: PaLidhje) { throw e } catch (e: CancellationException) { throw e } catch (e: Exception) { }
    }

    // Kolegët e ekipës (për kërkesat "hiqe nga rafti")
    suspend fun koleget(ctx: Context): List<Koleg> = withContext(Dispatchers.IO) {
        val (st, j) = thirr("GET", "/ora/koleget", null, sekreti(ctx))
        if (st == 401) throw PaLidhje()
        if (st == 403) throw DuhetRilidhur()
        if (st != 200) throw Exception("serveri-$st")
        val a = j.optJSONArray("koleget") ?: JSONArray()
        // distinctBy: uid-ja është çelësi i rreshtit, një e përsëritur do ta rrëzonte listën
        (0 until a.length()).map { val o = a.getJSONObject(it); Koleg(o.optString("uid"), o.optString("emri")) }.filter { it.uid.isNotBlank() }.distinctBy { it.uid }
    }

    // Kërkesë për heqje nga rafti te një koleg (ose te e gjithë ekipa kur koleg == null); kthen sa marrës
    suspend fun kerkoHeqjen(ctx: Context, a: Afat, koleg: Koleg?): Int = withContext(Dispatchers.IO) {
        val p = JSONArray().put(JSONObject().put("produkti", a.emri).put("barkodi", a.barkodi))
        val t = JSONObject().put("produktet", p)
        if (koleg != null) t.put("perUid", koleg.uid).put("perEmri", koleg.emri)
        val (st, j) = thirr("POST", "/ora/kerkese", t, sekreti(ctx))
        if (st == 401) throw PaLidhje()
        if (st == 403) throw DuhetRilidhur()
        if (st != 200) throw Exception(j.optString("arsye", "serveri-$st"))
        j.optInt("n")
    }

    private fun afatet(a: JSONArray?): List<Afat> {
        if (a == null) return emptyList()
        return (0 until a.length()).map { i ->
            val o = a.getJSONObject(i)
            Afat(
                id = o.optString("i"),
                emri = o.optString("e").ifBlank { o.optString("b").ifBlank { Gjuha.t("Produkt") } },
                barkodi = o.optString("b"),
                data = o.optString("d"),
                sasia = if (o.has("s")) o.optInt("s") else null,
                furnizuesi = o.optString("f"),
                marketi = o.optString("mk"),
            )
        }
    }

    private fun lexo(j: JSONObject) = Lista(
        dita = j.optString("dita"),
        sot = afatet(j.optJSONArray("sot")),
        java = afatet(j.optJSONArray("java")),
        javaN = j.optInt("javaN"),
        skaduara = j.optInt("skaduara"),
        skaduaraL = afatet(j.optJSONArray("skaduaraL")),
        ekipa = j.optBoolean("ekipa"),
        emri = j.optString("emri"),
        eMarre = j.optString("marre").ifBlank { j.optString("dita") },
    )

    fun rifreskoTileDheKomplikacionin(ctx: Context) {
        try { TileService.getUpdater(ctx).requestUpdate(StokuTile::class.java) } catch (e: Exception) { }
        try {
            ComplicationDataSourceUpdateRequester.create(ctx, ComponentName(ctx, StokuKomplikacion::class.java)).requestUpdateAll()
        } catch (e: Exception) { }
    }
}
