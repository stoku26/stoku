package site.stoku.vendas

import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import site.stoku.logjika.Obj
import site.stoku.logjika.siObj

/**
 * Emrat që i ka shkruar përdoruesi ose kolegët (produktet, furnizuesit, marketet, kolegët, regjistri i Stoku-t). Në anglisht s'përkthehen:
 * çokollata "Mars 51g" dilte "March 51g" (muaji mars) dhe "Letra 10 copë" → "Letra 10 pcs". Si lidhEmrat te perkthimi.js (web v373).
 * Prova si vizitor: të dhënat shembull përkthehen si më parë.
 */
object EmratEMi {
    private class Lista(val burimi: Any?, val emrat: Set<String>)
    @Volatile private var dyqani = Lista(null, emptySet())
    @Volatile private var kolegetAfatet = Lista(null, emptySet())
    @Volatile private var koleget = Lista(null, emptySet())
    @Volatile private var regjistri = Lista(-1, emptySet())
    @Volatile private var dukeNdertuar = false
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)

    private fun shto(m: HashSet<String>, v: Any?) { if (v is String && v.isNotBlank()) m.add(v.trim()) }
    private fun rreshti(m: HashSet<String>, o: Obj?) { if (o != null) { shto(m, o["emri"]); shto(m, o["furnizuesi"]) } }

    fun ka(s: String): Boolean = try {
        if (Llogaria.eshteVizitor()) false else s in emratEDyqanit() || s in emratEKolegeve() || s in emratERegjistrit()
    } catch (e: Exception) { false }

    // Dyqani dhe kolegët: rindërtohen vetëm kur ndryshojnë (gjendja është e pandryshueshme: objekt tjetër = ndryshim) dhe kur del një tekst i ri
    private fun emratEDyqanit(): Set<String> {
        val g = Dyqani.g
        if (dyqani.burimi !== g) dyqani = Lista(g, HashSet<String>().also { m -> g.produktet.values.forEach { rreshti(m, it) }; g.afatet.forEach { rreshti(m, it) }; g.marketet.forEach { rreshti(m, it) } })
        return dyqani.emrat
    }
    private fun emratEKolegeve(): Set<String> {
        val p = Grupi.permbledhjet.value; val a = Grupi.anetaret.value
        if (kolegetAfatet.burimi !== p) kolegetAfatet = Lista(p, HashSet<String>().also { m -> p?.values?.forEach { k -> shto(m, k["emri"]); (k["afatet"] as? List<*>)?.forEach { rreshti(m, it.siObj()) } } })
        if (koleget.burimi !== a) koleget = Lista(a, HashSet<String>().also { m -> a.forEach { shto(m, it["emri"]) } })
        return if (koleget.emrat.isEmpty()) kolegetAfatet.emrat else kolegetAfatet.emrat + koleget.emrat
    }
    // Regjistri ka mijëra emra: ndërtohet në sfond; kur mbaron, përkthimet e ruajtura harrohen (Gjuha.rifreskoEmrat)
    private fun emratERegjistrit(): Set<String> {
        val v = Regjistri.versioni.value
        if (regjistri.burimi != v && !dukeNdertuar) {
            dukeNdertuar = true
            scope.launch {
                try {
                    val m = HashSet<String>()
                    Regjistri.kujtesa.lista().forEach { shto(m, it.emri); shto(m, it.furnizuesi) }
                    Regjistri.kujtesa.furnizuesit().forEach { shto(m, it.emri) }
                    regjistri = Lista(v, m)
                    site.stoku.vendas.ui.Gjuha.rifreskoEmrat()
                } catch (e: Exception) { } finally { dukeNdertuar = false }
            }
        }
        return regjistri.emrat
    }
}
