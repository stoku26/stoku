package site.stoku.vendas

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.net.Uri
import android.util.Base64
import androidx.exifinterface.media.ExifInterface
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.FirebaseFirestoreException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.tasks.await
import kotlinx.coroutines.withContext
import kotlinx.coroutines.withTimeout
import site.stoku.logjika.Afatet
import site.stoku.logjika.Json
import site.stoku.logjika.MObj
import site.stoku.logjika.siListe
import site.stoku.logjika.siObj
import java.io.ByteArrayOutputStream
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sqrt

/**
 * "Fotografo fletën" (si pergatitFoton + lexoMeAI te afatet.js): fotoja e fletës me afate → JPEG sa më i madh (kufijtë e
 * web-it) → Worker-i stoku-afatet (AI) → rreshtat (barkodi, emri, data, sasia, furnizuesi), të pastruar si te web-i.
 */
object LeximiAI {
    private const val AI_URL = "https://stoku-afatet.mendurb.workers.dev"
    private const val PIKSELA_MAKS = 16777216.0      // 4096×4096, si te web-i
    private const val ANA_MAKS = 8192.0
    private const val BASE64_MAKS = 14 * 1024 * 1024 // ≈ 10 MB JPEG (Worker-i pranon deri 16 MB)

    class Foto(val base64: String, val gjeresia: Int, val lartesia: Int, val pamja: Bitmap)
    sealed class Rez {
        class Ok(val rreshtat: List<MObj>, val iPrere: Boolean = false) : Rez() // iPrere: modeli në telefon u ndal përgjysmë (fletë e gjatë)
        class Gabim(val kodi: String) : Rez()
    }

    val MESAZHET = mapOf(
        "pa-konfigurim" to "Leximi automatik me AI s'është aktivizuar ende. Shkruaji rreshtat me dorë duke parë foton (prek foton për ta zmadhuar).",
        "pa-hyrje" to "Për leximin me AI duhet të jesh i kyçur në llogari (Cilësimet → Llogaria). Deri atëherë, shkruaji rreshtat me dorë.",
        "rrjeti" to "S'ka lidhje me internetin. Shkruaji rreshtat me dorë ose provo përsëri më vonë.",
        "foto-shume-e-madhe" to "Fotoja është shumë e madhe. Provo përsëri.",
        "pa-celes" to "Leximi me AI s'është konfiguruar plotësisht (mungon çelësi API në Worker). Shkruaji rreshtat me dorë.",
        "ai" to "Shërbimi i AI-së s'u përgjigj për momentin. Provo përsëri pas pak, ose shkruaji rreshtat me dorë.",
        "origjina" to "Kjo adresë nuk lejohet nga shërbimi i leximit. Shkruaji rreshtat me dorë.",
        // Hyrja 60 (web v298): kufiri ditor dhe leja, të kontrolluara edhe te Worker-i stoku-afatet
        "kufiri" to "Sot e ke arritur kufirin e leximit me AI (10 fletë në ditë). Provo nesër, ose shkruaji rreshtat me dorë.",
        "leje" to "Leximi i fletës me AI s'lejohet për këtë llogari. Shkruaji rreshtat me dorë.",
        // AI në telefon (09.12.2026)
        "anuluar" to "Leximi u anulua. Shkruaji rreshtat me dorë ose fotografo fletën sërish.",
        "lokal" to "Modeli në telefon s'arriti ta lexojë fletën (ndoshta s'ka mjaft memorie). Provo AI në cloud, modelin më të vogël, ose shkruaji rreshtat me dorë.",
        "lokal-json" to "Modeli në telefon s'e lexoi fletën qartë. Provo AI në cloud ose shkruaji rreshtat me dorë."
    )

    fun mesazhi(kodi: String) = MESAZHET[kodi] ?: "Fleta s'u lexua ($kodi). Provo një foto më të qartë, ose shkruaji rreshtat me dorë."

    /** Fotoja (nga kamera ose galeria) → JPEG në rezolucionin më të madh që lejohet, e kthyer drejt (EXIF) */
    suspend fun pergatitFoton(ctx: Context, uri: Uri): Foto = withContext(Dispatchers.IO) {
        val cr = ctx.contentResolver
        val kufijte = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        // Me inJustDecodeBounds dekodimi kthen gjithmonë null: vlejnë vetëm outWidth/outHeight
        val hyrja = cr.openInputStream(uri) ?: throw IOException("foto-e-palexueshme")
        hyrja.use { BitmapFactory.decodeStream(it, null, kufijte) }
        val w = kufijte.outWidth; val h = kufijte.outHeight
        if (w <= 0 || h <= 0) throw IOException("foto-e-palexueshme")
        val k = min(1.0, min(ANA_MAKS / max(w, h), sqrt(PIKSELA_MAKS / (w.toDouble() * h))))
        var hapi = 1
        while (w / (hapi * 2) >= w * k && h / (hapi * 2) >= h * k) hapi *= 2
        val rrotullimi = try { cr.openInputStream(uri)?.use { ExifInterface(it).rotationDegrees } ?: 0 } catch (e: Exception) { 0 }
        var bm = dekodo(ctx, uri, hapi)
        val tw = max(1, floor(w * k).toInt()); val th = max(1, floor(h * k).toInt())
        if (bm.width > tw || bm.height > th) bm = Bitmap.createScaledBitmap(bm, tw, th, true)
        if (rrotullimi != 0) bm = Bitmap.createBitmap(bm, 0, 0, bm.width, bm.height, Matrix().apply { postRotate(rrotullimi.toFloat()) }, true)
        // Cilësia e lartë; ulet (pastaj zvogëlohet) vetëm kur kalon kufirin e madhësisë, si te web-i
        val provat = listOf(1.0 to 95, 1.0 to 90, 1.0 to 85, 0.85 to 88, 0.7 to 88, 0.55 to 88)
        var foto: Foto? = null
        for ((i, p) in provat.withIndex()) {
            val b = if (p.first < 1.0) Bitmap.createScaledBitmap(bm, max(1, (bm.width * p.first).toInt()), max(1, (bm.height * p.first).toInt()), true) else bm
            val dalja = ByteArrayOutputStream()
            b.compress(Bitmap.CompressFormat.JPEG, p.second, dalja)
            val base64 = Base64.encodeToString(dalja.toByteArray(), Base64.NO_WRAP)
            if (base64.length <= BASE64_MAKS || i == provat.size - 1) { foto = Foto(base64, b.width, b.height, pamja(b)); break }
        }
        foto!!
    }

    private fun dekodo(ctx: Context, uri: Uri, hapi: Int): Bitmap {
        fun prova(h: Int, cfg: Bitmap.Config) = ctx.contentResolver.openInputStream(uri)?.use {
            BitmapFactory.decodeStream(it, null, BitmapFactory.Options().apply { inSampleSize = h; inPreferredConfig = cfg })
        }
        // Telefonat me pak memorie: provo sërish me gjysmën e madhësisë
        return try { prova(hapi, Bitmap.Config.ARGB_8888) } catch (e: OutOfMemoryError) { prova(hapi * 2, Bitmap.Config.RGB_565) }
            ?: throw IOException("foto-e-palexueshme")
    }

    /** Kopje e vogël për ta parë në ekran (jo për AI) */
    private fun pamja(b: Bitmap): Bitmap {
        val s = min(1.0, 1600.0 / max(b.width, b.height))
        return if (s < 1.0) Bitmap.createScaledBitmap(b, max(1, (b.width * s).toInt()), max(1, (b.height * s).toInt()), true) else b
    }

    /** Foto më e vogël për ta dërguar në PC (si fotoPerDergim te afatet.js): data URL JPEG nën 800 000 shenja */
    suspend fun fotoPerDergim(f: Foto): String = withContext(Dispatchers.Default) {
        val bajtet = Base64.decode(f.base64, Base64.NO_WRAP)
        var hapi = 1
        while (max(f.gjeresia, f.lartesia) / (hapi * 2) >= 2000) hapi *= 2
        val bm = try { BitmapFactory.decodeByteArray(bajtet, 0, bajtet.size, BitmapFactory.Options().apply { inSampleSize = hapi }) } catch (e: OutOfMemoryError) { null }
            ?: f.pamja
        val provat = listOf(2000 to 75, 1700 to 72, 1400 to 70, 1100 to 65)
        var u = ""
        for ((i, p) in provat.withIndex()) {
            val k = min(1.0, p.first.toDouble() / max(bm.width, bm.height))
            val b = if (k < 1.0) Bitmap.createScaledBitmap(bm, max(1, Math.round(bm.width * k).toInt()), max(1, Math.round(bm.height * k).toInt()), true) else bm
            val dalja = ByteArrayOutputStream()
            b.compress(Bitmap.CompressFormat.JPEG, p.second, dalja)
            u = "data:image/jpeg;base64," + Base64.encodeToString(dalja.toByteArray(), Base64.NO_WRAP)
            if (u.length < 800000 || i == provat.size - 1) break
        }
        u
    }

    /**
     * "Dërgo në PC" (si dergoFleten te firebase-tel.js): dyqane/{uid}/fletet ← { krijuarSe, nga, foto, rreshtat, lloji: "stok"? }.
     * PC-ja me të njëjtën llogari e hap vetë kontrollin e fletës. Kthen null kur u dërgua, përndryshe arsyen.
     */
    suspend fun dergoFleten(foto: String, rreshtat: List<MObj>, stok: Boolean): String? = withContext(Dispatchers.IO) {
        val uid = (try { FirebaseAuth.getInstance().currentUser?.uid } catch (e: Exception) { null }) ?: return@withContext "pa-hyrje"
        val fleta = hashMapOf<String, Any?>("krijuarSe" to System.currentTimeMillis(), "nga" to (Llogaria.perdoruesi.value?.emri ?: ""),
            "foto" to foto, "rreshtat" to rreshtat.map { HashMap(it) })
        if (stok) fleta["lloji"] = "stok"
        try {
            withTimeout(45000) { FirebaseFirestore.getInstance().collection("dyqane").document(uid).collection("fletet").add(fleta).await() }
            null
        } catch (e: Exception) {
            if (e is FirebaseFirestoreException && e.code == FirebaseFirestoreException.Code.PERMISSION_DENIED) "permission-denied" else "rrjeti"
        }
    }

    /** Gabimi i fundit gjatë përgatitjes së fotos (për diagnozë) */
    @Volatile var gabimiIFundit: String? = null

    /** Vetëm për testet e pamjeve: përgjigjja e AI-së pa rrjet */
    var lexoPerProve: (suspend (Foto) -> Rez)? = null

    /** POST te Worker-i: { image, mime, sot } me tokenin e llogarisë → rreshtat (normalizoRreshtin). synim "stok" = importi i stokut */
    suspend fun lexo(foto: Foto, synim: String? = null): Rez = withContext(Dispatchers.IO) {
        lexoPerProve?.let { return@withContext it(foto) }
        val u = (try { FirebaseAuth.getInstance().currentUser } catch (e: Exception) { null }) ?: return@withContext Rez.Gabim("pa-hyrje")
        val tokeni = try { u.getIdToken(false).await().token } catch (e: Exception) { null }
        try {
            val c = URL(AI_URL).openConnection() as HttpURLConnection
            c.requestMethod = "POST"
            c.doOutput = true
            c.connectTimeout = 20000
            c.readTimeout = 120000
            c.setRequestProperty("Content-Type", "application/json")
            c.setRequestProperty("Authorization", if (tokeni != null) "Bearer $tokeni" else "")
            // Worker-i pranon kërkesat e Stoku-t (si aplikacioni web)
            c.setRequestProperty("Origin", "https://stoku.site")
            val koka = "{\"image\":\"".toByteArray()
            val bishti = ("\",\"mime\":\"image/jpeg\",\"sot\":\"" + Afatet.sot() + "\"" + (if (synim != null) ",\"synim\":\"$synim\"" else "") + "}").toByteArray()
            val trupi = foto.base64.toByteArray(Charsets.US_ASCII)
            c.setFixedLengthStreamingMode(koka.size + trupi.size + bishti.size)
            c.outputStream.use { it.write(koka); it.write(trupi); it.write(bishti) }
            val kodi = c.responseCode
            val tekst = try { (if (kodi in 200..299) c.inputStream else c.errorStream)?.bufferedReader()?.use { it.readText() } } catch (e: Exception) { null }
            c.disconnect()
            val j = Json.lexoOse(tekst).siObj()
            if (kodi !in 200..299) return@withContext Rez.Gabim((j?.get("gabim") as? String)?.ifEmpty { null } ?: "http-$kodi")
            Rez.Ok(j?.get("rreshtat").siListe().map { Afatet.normalizoRreshtin(it) }.filter {
                (it["barkodi"] as String).isNotEmpty() || (it["emri"] as String).isNotEmpty() || (it["data"] as String).isNotEmpty()
            })
        } catch (e: Exception) {
            Rez.Gabim("rrjeti")
        }
    }

    // ---------------- Pronari (09.12.2026): AI edhe në telefon (vetëm versioni play, ModeletAI + MotoriAI) ----------------

    /** I njëjti udhëzim si UDHEZIMI te worker/stoku-afatet.js (që modeli në telefon ta lexojë fletën njësoj si cloud-i) */
    private fun udhezimi(sot: String): String = """Je asistent që lexon fletë me shkrim dore nga një market në Kosovë/Shqipëri.
Fleta përmban produkte me datat e skadimit ("afatet"). Për çdo produkt mund të jenë shkruar: barkodi, emri i produktit,
data e skadimit, sasia dhe furnizuesi (kompania që e sjell produktin ose emri i komercialistit).

Data e sotme: $sot.

Detyra: lexo ÇDO rresht/produkt në foto dhe ktheje si JSON. Rregulla:
- RENDITJA: rreshtat në rezultat duhet të jenë në TË NJËJTIN RADHITJE siç janë shkruar në fletë, kolonë pas kolone,
  jo të përzier. Nëse fleta ka MË SHUMË SE NJË KOLONË produktesh (p.sh. e ndarë në gjysmën e majtë dhe të djathtë
  të faqes, ose disa "blloqe" krah për krah), lexoje PARA KREJT kolonën/bllokun MË TË MAJTË nga LART poshtë deri
  në fund, PASTAJ vazhdo me kolonën/bllokun tjetër në të djathtë të tij nga lart poshtë, e kështu me radhë deri
  te kolona/blloku MË I DJATHTË. MOS e lexo rresht-për-rresht përgjatë gjithë gjerësisë së faqes (kjo do t'i
  përzjente produktet e kolonave të ndryshme me njëri-tjetrin).
- Mos shpik asgjë. Nëse një fushë nuk shkruhet ose s'lexohet, lëre bosh ("").
- barkodi: vetëm shifrat, pa hapësira. Kujdes me 0/O, 1/7, 5/S, 8/B.
- emri: siç është shkruar (shqip), me shkronjat ë/ç nëse duken.
- data: data e skadimit në formatin VVVV-MM-DD. Datat në fletë janë DITË.MUAJ.VIT (formati evropian), jo muaj/ditë.
  Viti me 2 shifra (p.sh. 26) = 2026. Nëse shkruhet vetëm muaji dhe viti (p.sh. 10/26), përdor ditën e fundit të muajit.
  Nëse shkruhet vetëm dita dhe muaji, zgjidh vitin më të afërt që nuk është më shumë se 6 muaj në të kaluarën.
- data_origjinale: teksti i datës saktësisht siç shkruhet në fletë.
- sasia: sa copë janë nëse shkruhet sasia/copë/pako; përndryshe bosh "". Zakonisht vetëm numri, p.sh. "12".
  KUJDES: kur punëtorit i del mall tjetër më vonë, e shton në të njëjtën kuti me "+", p.sh. "60+30" ose "20+30+5".
  Atëherë ktheje saktësisht me shenjën "+" (p.sh. "60+30"), MOS i bashko shifrat ("6030" është gabim).
  Nëse s'je i sigurt a është "+" apo shifër tjetër (p.sh. 4 ose 7), vendos dyshim: true.
- furnizuesi: emri i furnizuesit/komercialistit VETËM nëse është QARTAZI i shkruar diku në fletë (edhe nëse
  shkruhet vetëm një herë si titull për disa rreshta, vendose te secili rresht që i përket). KURRË MOS E
  SHPIK: nëse fleta s'ka fare emër furnizuesi/kompanie shkruar askund, lëre bosh ("") te ÇDO rresht — mos
  vendos të njëjtin emër (ose çfarëdo emri) te të gjithë rreshtat thjesht se s'ke gjetur gjë tjetër. Fusha
  bosh ("") është përgjigja e saktë kur furnizuesi s'shkruhet, jo një emër i shpikur.
- dyshim: true nëse s'je i sigurt për ndonjë fushë (shkrim i paqartë, shifra të dyshimta).
- x, y: POZICIONI i rreshtit NË FOTO, si pjesë e gjerësisë/lartësisë së fotos (numra nga 0 deri 1, 0=majtas/lart,
  1=djathtas/poshtë). x: pak PARA fillimit të barkodit/tekstit të atij rreshti (skaji i majtë i rreshtit).
  y: SAKTËSISHT në lartësinë vertikale të QENDRËS SË SHKRONJAVE të atij rreshti — jo maja e rreshtit, jo
  hapësira mbi të, por vetë mesi i tekstit ku është shkruar (p.sh. nëse shifrat e barkodit fillojnë në
  pikselin 300 dhe mbarojnë në pikselin 320 vertikalisht, y duhet të përgjigjet me ~310, jo 295). Kjo
  përdoret për të shënuar numrin e rreshtit mbi foto pranë vetë tekstit, prandaj y duhet të jetë SHUMË i
  saktë për ÇDO rresht veç e veç (mos e llogarit si distancë të barabartë mes rreshtash — rreshtat në
  shkrim dore s'janë të barazlartë, kontrollo secilin individualisht), edhe nëse fleta ka disa kolona
  ose shumë rreshta (40-50+).
- Injoro titujt e tabelës, nënshkrimet dhe shënimet që s'janë produkte.""" + "\n\nKthe VETËM JSON, pa asnjë tekst tjetër, në formën: {\"rreshtat\":[{\"barkodi\":\"\",\"emri\":\"\",\"data\":\"VVVV-MM-DD\",\"data_origjinale\":\"\",\"sasia\":\"\",\"furnizuesi\":\"\",\"dyshim\":false,\"x\":0,\"y\":0}]}"

    /**
     * Pas fotos (pronari: "masi ta fotografojn ... me e pyt a me ai cloud ... apo me ato qka i kemi shkarku, e nese skemi asnjo
     * te shkarkume me perdor direkt ato qe veqse e ka"): pa model të shkarkuar → cloud direkt (si më parë); me model → pyetja.
     * kurLokal(emri) thirret kur zgjidhet modeli në telefon (për tekstin e pritjes).
     */
    suspend fun lexoMeZgjedhje(ctx: Context, foto: Foto, synim: String? = null, kurLokal: (String) -> Unit = {}): Rez {
        lexoPerProve?.let { return it(foto) }
        val modelet = ModeletAI.teShkarkuarat(ctx)
        if (modelet.isEmpty()) return lexo(foto, synim)
        val z = PyetjaAI.pyet(modelet) ?: return Rez.Gabim("anuluar")
        if (z == "cloud") return lexo(foto, synim)
        val m = modelet.firstOrNull { it.id == z } ?: return lexo(foto, synim)
        kurLokal(m.emri)
        return lexoNeTelefon(ctx, m, foto)
    }

    /** Leximi me modelin e shkarkuar (pa internet; fotoja s'del nga telefoni) */
    suspend fun lexoNeTelefon(ctx: Context, m: ModeletAI.Modeli, foto: Foto): Rez {
        val jpeg = withContext(Dispatchers.Default) {
            val bajtet = Base64.decode(foto.base64, Base64.NO_WRAP)
            val bm = try { BitmapFactory.decodeByteArray(bajtet, 0, bajtet.size) } catch (e: OutOfMemoryError) { null } ?: foto.pamja
            val k = min(1.0, 1536.0 / max(bm.width, bm.height))
            val b = if (k < 1.0) Bitmap.createScaledBitmap(bm, max(1, (bm.width * k).toInt()), max(1, (bm.height * k).toInt()), true) else bm
            ByteArrayOutputStream().also { b.compress(Bitmap.CompressFormat.JPEG, 90, it) }.toByteArray()
        }
        val tekst = try { MotoriAI.lexo(ctx, ModeletAI.skedari(ctx, m).path, jpeg, udhezimi(Afatet.sot())) } catch (e: Throwable) {
            if (e is kotlinx.coroutines.CancellationException) throw e
            gabimiIFundit = "lokal: " + e.toString().take(300)
            return Rez.Gabim("lokal")
        }
        val (rreshtat, iPrere) = try { nxirrRreshtat(tekst) } catch (e: Exception) { return Rez.Gabim("lokal-json") }
        return Rez.Ok(rreshtat.map { Afatet.normalizoRreshtin(it) }.filter {
            (it["barkodi"] as String).isNotEmpty() || (it["emri"] as String).isNotEmpty() || (it["data"] as String).isNotEmpty()
        }, iPrere)
    }

    /** Si nxirrRreshtat te worker/stoku-afatet.js: JSON-i i modelit → rreshtat e pastruar */
    /** (rreshtat, a u ndal përgjysmë). Modeli në telefon ndalet te 4096 shenja: te një fletë e gjatë JSON-i mbetet pa fund dhe më parë humbte
     *  krejt leximi (1–3 minuta pritje); tani merren rreshtat që u shkruan të plotë. */
    fun nxirrRreshtat(tekst0: String): Pair<List<MObj>, Boolean> {
        var t = tekst0.trim().replace(Regex("^```(?:json)?\\s*", RegexOption.IGNORE_CASE), "").replace(Regex("```\\s*$"), "")
        val i = t.indexOf('{'); val f = t.lastIndexOf('}')
        if (i >= 0 && f > i) t = t.substring(i, f + 1)
        val j = Json.lexoOse(t)
        val iPrere = j == null
        val rr = if (iPrere) objektetEPlota(tekst0).ifEmpty { throw IllegalStateException("json") } else (j as? List<*>) ?: j.siObj()?.get("rreshtat").siListe()
        fun s(v: Any?, n: Int) = (if (v == null) "" else if (v is Double && v == Math.floor(v)) v.toLong().toString() else v.toString()).take(n)
        fun poz(v: Any?): Double? = (v as? Number)?.toDouble()?.takeIf { it.isFinite() }?.coerceIn(0.0, 1.0)
        return rr.take(300).mapNotNull { it.siObj() }.map { r ->
            MObj().apply {
                put("barkodi", s(r["barkodi"], 64)); put("emri", s(r["emri"], 120)); put("data", s(r["data"], 10))
                put("data_origjinale", s(r["data_origjinale"], 40))
                put("sasia", s(r["sasia"], 200).replace(Regex("[^0-9+]"), "").replace(Regex("^\\++|\\++$"), "").replace(Regex("\\++"), "+").take(40))
                put("furnizuesi", s(r["furnizuesi"], 80)); put("dyshim", r["dyshim"] == true)
                put("x", poz(r["x"])); put("y", poz(r["y"]))
            }
        } to iPrere
    }

    /** Objektet { … } që u mbyllën brenda listës së parë [ … ] të një JSON-i të prerë (thonjëzat dhe \" merren parasysh) */
    internal fun objektetEPlota(t: String): List<Any?> {
        val l = ArrayList<Any?>()
        var i = t.indexOf('[') + 1
        if (i == 0) return l
        var thellesia = 0; var fillimi = -1; var neTekst = false; var ikje = false
        while (i < t.length) {
            val c = t[i]
            if (neTekst) { if (ikje) ikje = false else if (c == '\\') ikje = true else if (c == '"') neTekst = false }
            else if (c == '"') neTekst = true
            else if (c == '{') { if (thellesia == 0) fillimi = i; thellesia++ }
            else if (c == '}') {
                thellesia--
                if (thellesia < 0) break
                if (thellesia == 0) Json.lexoOse(t.substring(fillimi, i + 1))?.let { l.add(it) }
            } else if (c == ']' && thellesia == 0) break
            i++
        }
        return l
    }
}

/** Pyetja pas fotos: "AI në cloud" apo një model i shkarkuar (dritarja: PyetjaELeximit te ui/FletaEkrani.kt) */
object PyetjaAI {
    class Kerkesa(val modelet: List<ModeletAI.Modeli>, val pergjigjja: kotlinx.coroutines.CompletableDeferred<String?>)
    val kerkesa = kotlinx.coroutines.flow.MutableStateFlow<Kerkesa?>(null)
    suspend fun pyet(modelet: List<ModeletAI.Modeli>): String? {
        val k = Kerkesa(modelet, kotlinx.coroutines.CompletableDeferred())
        kerkesa.value = k
        return try { k.pergjigjja.await() } finally { if (kerkesa.value === k) kerkesa.value = null }
    }
}
