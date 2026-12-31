package site.stoku.logjika

import java.text.Collator
import java.util.Locale

/**
 * Renditja e teksteve si në shqip (ë, ç, dh, sh…). Hyrja 142: një `Collator` s'duhet përdorur nga dy fije njëkohësisht, kurse kujtesa, njoftimet
 * dhe eksportet renditin në sfond ndërsa ekrani rendit listën e vet: këtu çdo fije ka të vetin (rezultati mbetet i njëjtë).
 */
class Renditesi(private val fuqia: Int) : Comparator<String> {
    private val iFijes = object : ThreadLocal<Collator>() {
        override fun initialValue(): Collator = Collator.getInstance(Locale.forLanguageTag("sq")).apply { strength = fuqia }
    }
    override fun compare(a: String, b: String): Int = iFijes.get()!!.compare(a, b)
}
