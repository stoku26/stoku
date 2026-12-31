package site.stoku.logjika

import org.junit.Assert.assertEquals
import org.junit.Test

/** Afatet dhe lejet në Kotlin = afatet.js dhe lejet.js (fikstura.json, teste/vendas-fikstura.js) */
class AfatetTest {
    private val f: Obj = Json.lexo(javaClass.getResource("/fikstura.json")!!.readText()).siObj()!!["afatet"].siObj()!!
    private val tani = (f["TANI_A"] as Number).toLong()

    @Test fun statusetDheTekstet() {
        f["rastet"].siListe().forEach { x ->
            val r = x.siObj()!!; val a = r["a"].siObj()!!; val id = a["id"] as String
            assertEquals("statusi $id", r["statusi"], Afatet.statusi(a, tani))
            assertEquals("ditet $id", (r["ditet"] as? Number)?.toInt(), Afatet.ditetDeri(a["data"], tani))
            assertEquals("pershkrimi $id", r["pershkrimi"], Afatet.pershkrimi(a, tani))
            val m = r["mbetura"].siObj()!!; val mk = Afatet.ditetEMbetura(a, tani)
            assertEquals("mbetura $id", listOf(m["para"], m["nr"], m["pas"]), listOf(mk.para, mk.nr, mk.pas))
            assertEquals("formato $id", r["formato"], Afatet.formato(a["data"]))
            assertEquals("muaji $id", r["muaji"], Afatet.celesiMuajit(a))
            assertEquals("sasiaTekst $id", r["sasiaTekst"], Afatet.sasiaTekst(a))
            assertEquals("fusha $id", r["fusha"], Afatet.formatoPerFushe(a["data"]))
        }
    }

    @Test fun renditja() {
        val afatet = f["rastet"].siListe().map { it.siObj()!!["a"].siObj()!! }
        assertEquals(f["renditur"], afatet.sortedWith { a, b -> Afatet.krahaso(a, b, tani) }.map { it["id"] }) // web-i: ora e ndalur te TANI_A
        val n = f["numero"].siObj()!!; val nk = Afatet.numero(afatet, tani)
        assertEquals(listOf(n["skaduar"], n["afer"], n["ok"], n["hequr"], n["pa-date"], n["aktive"]).map { (it as Number).toInt() },
            listOf(nk.skaduar, nk.afer, nk.ok, nk.hequr, nk.paDate, nk.aktive))
        assertEquals(kanonik(f["furn"]), kanonik(Afatet.furnizuesitELista(afatet).map { listOf(it.celes, it.n, it.emri) }))
    }

    @Test fun afatetEBarkoditDheBashkimi() { // v295
        val lista = f["lista295"].siListe()
        f["barkodet295"].siListe().forEach { x ->
            val r = x.siObj()!!
            assertEquals("barkodi " + r["b"], r["ids"], Afatet.afatetEBarkodit(lista, r["b"]).map { it["id"] })
            assertEquals("pa b1 " + r["b"], r["pa"], Afatet.afatetEBarkodit(lista, r["b"], "b1").map { it["id"] })
        }
        f["njejte295"].siListe().forEach { x ->
            val r = x.siObj()!!
            assertEquals("njejte $r", r["id"], Afatet.afatiINjejte(lista, r["b"], r["d"] as? String, r["m"], r["mm"] == true)?.get("id"))
        }
        f["bashkimi295"].siListe().forEach { x ->
            val r = x.siObj()!!
            assertEquals("bashkimi $r", kanonik(r["s"]), kanonik(Afatet.sasiaEBashkuar(r["a"], r["b"])))
        }
    }

    @Test fun datatDheSasite() {
        f["datat"].siListe().forEach { x -> val r = x.siObj()!!; assertEquals("data " + r["t"], r["iso"], Afatet.lexoDaten(r["t"])) }
        f["shkrimi"].siListe().forEach { x -> val r = x.siObj()!!; assertEquals("shkrimi " + r["t"], r["v"], Afatet.formatoDatenGjateShkrimit(r["t"] as String)) }
        // Hyrja 143: çdo datë që pranohet duhet t'i ketë ditët (përndryshe "Afat i ri" rrëzohej), për çdo vit 0..9999
        for (v in 0..9999) for (t in listOf("31-12-%04d", "%04d-01-15", "05/%04d", "5 maj %04d", "maj %04d", "0102%04d")) {
            val s = String.format(java.util.Locale.ROOT, t, v); val iso = Afatet.lexoDaten(s)
            if (iso != null) org.junit.Assert.assertNotNull(s + " → " + iso, Afatet.ditetDeri(iso))
        }
        f["gabimiDates"].siListe().forEach { x -> val r = x.siObj()!!; assertEquals("gabimiDates " + r["t"], r["g"], Afatet.gabimiIDates(r["t"] as String)) }
        f["sasite"].siListe().forEach { x ->
            val r = x.siObj()!!
            assertEquals("sasia " + r["v"], kanonik(r["s"]), kanonik(Afatet.lexoSasine(r["v"])))
            assertEquals("shuma " + r["v"], r["shume"], Afatet.sasiaSiShume(r["v"]))
            assertEquals("pranueshme " + r["v"], r["pranueshme"], Afatet.sasiaEPranueshme(r["v"]))
        }
    }

    @Test fun rreshtatEAI() {
        f["ai"].siListe().forEach { x -> val r = x.siObj()!!; assertEquals("ai " + Json.shkruaj(r["r"]), kanonik(r["n"]), kanonik(Afatet.normalizoRreshtin(r["r"]))) }
    }

    @Test fun ikonatDheLejet() {
        f["ikonat"].siListe().forEach { x -> val r = x.siObj()!!; assertEquals(r["id"], Afatet.ikonaEFolderit(r["f"].siObj()).id) }
        f["lejet"].siListe().forEach { x -> val r = x.siObj()!!; assertEquals("leja " + r["k"] + " " + Json.shkruaj(r["l"]), r["po"], Lejet.lejohet(r["l"].siObj(), r["k"] as String)) }
    }
}
