package site.stoku.vendas.ui

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.unit.dp

/*
 * Ikonat e Stoku-t: të njëjtat vija si te web-i (index.html, stil "lucide": 24×24, vijë 2, skajet të rrumbullakëta).
 * Ngjyra vjen nga tint-i i Icon-it (currentColor te web-i).
 */
fun ikona(vararg pjeset: String, trashesia: Float = 2f): ImageVector {
    val b = ImageVector.Builder(defaultWidth = 24.dp, defaultHeight = 24.dp, viewportWidth = 24f, viewportHeight = 24f)
    pjeset.flatMap { it.split(" M").mapIndexed { i, x -> if (i == 0) x else "M$x" } }.forEach { d ->
        b.addPath(
            pathData = PathParser().parsePathString(d).toNodes(),
            fill = null,
            stroke = SolidColor(Color.Black),
            strokeLineWidth = trashesia,
            strokeLineCap = StrokeCap.Round,
            strokeLineJoin = StrokeJoin.Round
        )
    }
    return b.build()
}

object Ik {
    val Mbrapa = ikona("M15 18l-6-6 6-6")
    val Perpara = ikona("m9 18 6-6-6-6")
    val Foto = ikona("M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2Z", "M7 9a2 2 0 1 0 4 0a2 2 0 1 0 -4 0Z", "m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21")
    val Kamera = ikona("M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z", "M9 13a3 3 0 1 0 6 0a3 3 0 1 0 -6 0Z")
    val Barkod = ikona("M3 5v14", "M7 5v14", "M11 5v14", "M14 5v14", "M18 5v14", "M21 5v14")
    val Hena = ikona("M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z")
    val Gjuha = ikona("M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0Z", "M2 12h20", "M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z") // globi (Cilësimet → Gjuha)
    val Skano = ikona("M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2", "M8 7v10M12 7v10M16 7v10")
    val Rrufe = ikona("M13 2 3 14h9l-1 8 10-12h-9l1-8z") // Skanimi i shpejtë
    val Zile = ikona("M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9", "M10.3 21a1.94 1.94 0 0 0 3.4 0")
    val Ora = ikona("M9 6h6a3 3 0 0 1 3 3v6a3 3 0 0 1 -3 3h-6a3 3 0 0 1 -3 -3v-6a3 3 0 0 1 3 -3Z", "M9 6l.6-3h4.8L15 6M9 18l.6 3h4.8l.6-3", "M12 10v2.2l1.4 1")
    val Vendi = ikona("M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z", "M9 10a3 3 0 1 0 6 0a3 3 0 1 0 -6 0Z")
    val Rendi = ikona("m3 16 4 4 4-4M7 20V4M21 8l-4-4-4 4M17 4v16")
    val Perdoruesit = ikona("M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2", "M5 7a4 4 0 1 0 8 0a4 4 0 1 0 -8 0Z", "m16 11 2 2 4-4")
    val Re = ikona("M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z")
    val TeRejat = ikona("M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z", "M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z")
    val Mburoja = ikona("M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z", "M10 11h4a1 1 0 0 1 1 1v3a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1v-3a1 1 0 0 1 1 -1Z", "M10.5 11V9.5a1.5 1.5 0 0 1 3 0V11")
    /** Hyrja 144: gabimet (trekëndëshi me "!") */
    val Kujdes = ikona("M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z", "M12 9v4M12 17h.01")
    /** v346: Kushtet e përdorimit (fletë me rreshta) */
    val Kushtet = ikona("M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z", "M14 2v6h6M8 9h2M8 13h8M8 17h8")
    val Telefon = ikona("M8.5 2h7a2.5 2.5 0 0 1 2.5 2.5v15a2.5 2.5 0 0 1 -2.5 2.5h-7a2.5 2.5 0 0 1 -2.5 -2.5v-15a2.5 2.5 0 0 1 2.5 -2.5Z", "M11 18h2")
    val Tingull = ikona("M11 5 6 9H2v6h4l5 4z", "M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14")
    val Llogaria = ikona("M20 21a8 8 0 0 0-16 0", "M8 7a4 4 0 1 0 8 0a4 4 0 1 0 -8 0Z")
    val Plus = ikona("M12 5v14M5 12h14")
    val Poshte = ikona("m6 9 6 6 6-6")
    val X = ikona("M18 6 6 18M6 6l12 12")
    val Kosh = ikona("M3 6h18", "M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6", "M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2", "M10 11v6M14 11v6")
    /** Tabi kryesor (shtëpia, në mes të shiritit poshtë) */
    val Ballina = ikona("M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z")
    /** "Përshtat faqen" te Ballina */
    val Pershtat = ikona("M4 6h9M19 6h1M4 12h3M13 12h7M4 18h11M20 18h0", "M14 6a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0 -4.4 0Z", "M7.6 12a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0 -4.4 0Z", "M15.6 18a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0 -4.4 0Z")
    /** Kapja për zvarritje (radha e pjesëve te Ballina) */
    val Kapja = ikona("M5 9h14M5 15h14")
    val Malli = ikona("M21 8 12 3 3 8v8l9 5 9-5Z", "M3 8l9 5 9-5M12 13v8")
    val Afatet = ikona("M5.5 4h13a2.5 2.5 0 0 1 2.5 2.5v12a2.5 2.5 0 0 1 -2.5 2.5h-13a2.5 2.5 0 0 1 -2.5 -2.5v-12a2.5 2.5 0 0 1 2.5 -2.5Z", "M16 2v4M8 2v4M3 9.5h18", "M12 13v3l2 1.2")
    val Grupi = ikona("M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2", "M5 7a4 4 0 1 0 8 0a4 4 0 1 0 -8 0Z", "M23 21v-2a4 4 0 0 0-3-3.87", "M16 3.13a4 4 0 0 1 0 7.75")
    val Cilesimet = ikona("M9 12a3 3 0 1 0 6 0a3 3 0 1 0 -6 0Z", "M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z")
    val Filtro = ikona("M4 7h16M7 12h10M10 17h4") // Hyrja 139
    val Kerko = ikona("M4 11a7 7 0 1 0 14 0a7 7 0 1 0 -14 0Z", "m20 20-3.5-3.5")
    val Kontroll = ikona("M20 6 9 17l-5-5")
    val PerKoleg = ikona("M6 8a4 4 0 1 0 8 0a4 4 0 1 0 -8 0Z", "M3 21v-1a6 6 0 0 1 6-6h2", "M15 18h7", "M19 15l3 3-3 3") // Hyrja 59: "Për një koleg"
    val Rikthe = ikona("M3 12a9 9 0 1 0 3-6.7L3 8", "M3 3v5h5")
    val Drita = ikona("M18 6c0 2-2 2-2 4v10a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V10c0-2-2-2-2-4V2h12z", "M6 6h12M12 12v.01")
    val Folder = ikona("M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z")
    val Syri = ikona("M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z", "M9 12a3 3 0 1 0 6 0a3 3 0 1 0 -6 0Z")
    val SyriMbyllur = ikona("M9.9 4.24A9 9 0 0 1 12 4c6.5 0 10 7 10 7a18 18 0 0 1-2.16 3.19M6.6 6.6A18 18 0 0 0 2 12s3.5 7 10 7a9 9 0 0 0 5.4-1.6", "m2 2 20 20", "M14.12 14.12a3 3 0 1 1-4.24-4.24")
    val Dil = ikona("M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4", "m16 17 5-5-5-5", "M21 12H9")
    val Shkarko = ikona("M12 3v12M7 10l5 5 5-5", "M5 21h14")
    // Grupi (pllakat e menysë, roli, prania)
    val Pulti = ikona("M4.5 3h4a1.5 1.5 0 0 1 1.5 1.5v6a1.5 1.5 0 0 1 -1.5 1.5h-4a1.5 1.5 0 0 1 -1.5 -1.5v-6a1.5 1.5 0 0 1 1.5 -1.5Z",
        "M15.5 3h4a1.5 1.5 0 0 1 1.5 1.5v2a1.5 1.5 0 0 1 -1.5 1.5h-4a1.5 1.5 0 0 1 -1.5 -1.5v-2a1.5 1.5 0 0 1 1.5 -1.5Z",
        "M15.5 12h4a1.5 1.5 0 0 1 1.5 1.5v6a1.5 1.5 0 0 1 -1.5 1.5h-4a1.5 1.5 0 0 1 -1.5 -1.5v-6a1.5 1.5 0 0 1 1.5 -1.5Z",
        "M4.5 16h4a1.5 1.5 0 0 1 1.5 1.5v2a1.5 1.5 0 0 1 -1.5 1.5h-4a1.5 1.5 0 0 1 -1.5 -1.5v-2a1.5 1.5 0 0 1 1.5 -1.5Z")
    val Kohe = ikona("M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0Z", "M12 7v5l3 2")
    val Aktiviteti = ikona("M22 12h-4l-3 9L9 3l-3 9H2")
    /** v277 (Hyrja 38): "Shto" (këndet e skanerit me vijat e barkodit), "Importo" dhe "Eksporto" (si #afShto / #afImporto / #afExcel te web-i) */
    val ShtoBarkod = ikona("M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2", "M9 8.5v7M12 8.5v7M15 8.5v7")
    /** Hyrja 40: ikona e "Eksporto Excel" te menyja (si #afEksporto te web-i) */
    val ExcelFleta = ikona("M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z", "M14 2v4a2 2 0 0 0 2 2h4", "M8 13h2M14 13h2M8 17h2M14 17h2")
    val Importo = ikona("M12 3v12M7 10l5 5 5-5", "M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4")
    val Eksporto = ikona("M12 15V3M7 8l5-5 5 5", "M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4")
    val Kalendari = ikona("M5.5 4h13a2.5 2.5 0 0 1 2.5 2.5v12a2.5 2.5 0 0 1 -2.5 2.5h-13a2.5 2.5 0 0 1 -2.5 -2.5v-12a2.5 2.5 0 0 1 2.5 -2.5Z", "M16 2v4M8 2v4M3 9.5h18")
    val KalendariShto = ikona("M5.5 4h13a2.5 2.5 0 0 1 2.5 2.5v12a2.5 2.5 0 0 1 -2.5 2.5h-13a2.5 2.5 0 0 1 -2.5 -2.5v-12a2.5 2.5 0 0 1 2.5 -2.5Z", "M16 2v4M8 2v4M3 9.5h18M12 13v6M9 16h6") // Hyrja 79: "Shtuar" te PDF-ja
    val Koleget = ikona("M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2", "M5 7a4 4 0 1 0 8 0a4 4 0 1 0 -8 0Z", "M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75")
    val Kurora = ikona("M3 7l4 4 5-6 5 6 4-4-2 11H5L3 7z", "M5 21h14", trashesia = 2.3f)
    val Administratori = ikona("M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z", "m9 12 2 2 4-4", trashesia = 2.3f)
    val KoshX = ikona("M3 7h18", "M5 7v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7", "M9 7V4h6v3", "m10 12 4 4M14 12l-4 4")
    val Ndaj = ikona("M18 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z M6 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z M18 16a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z", "M8.6 13.5l6.8 4M15.4 6.5l-6.8 4")
    val Pdf = ikona("M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z", "M14 2v6h6M8 13h8M8 17h5")
    val Excel = ikona("M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z", "M14 2v6h6M8 13l4 5M12 13l-4 5")
    val Ngarko = ikona("M12 21V9M7 14l5-5 5 5", "M5 3h14")
    // 09.12.2026: leximi i fletës me AI (yjet)
    val AI = ikona("M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9Z", "M19 15l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7Z")
    val Kompjuter = ikona("M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-16a2 2 0 0 1 -2 -2v-10a2 2 0 0 1 2 -2Z", "M8 21h8M12 17v4")
    // Cilësimet (si te web-i)
    val Harta = ikona("M14.1 5.55a2 2 0 0 0 1.8 0l3.65-1.83A1 1 0 0 1 21 4.62v12.76a1 1 0 0 1-.55.9l-4.55 2.27a2 2 0 0 1-1.8 0l-4.2-2.1a2 2 0 0 0-1.8 0l-3.65 1.83A1 1 0 0 1 3 19.38V6.62a1 1 0 0 1 .55-.9L8.1 3.45a2 2 0 0 1 1.8 0z", "M15 5.76v15M9 3.24v15")
    val Pda = ikona("M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2v-16a2 2 0 0 1 2 -2Z", "M10 6h4M12 18h.01")
    val Tastiera = ikona("M4.5 5h15a2.5 2.5 0 0 1 2.5 2.5v9a2.5 2.5 0 0 1 -2.5 2.5h-15a2.5 2.5 0 0 1 -2.5 -2.5v-9a2.5 2.5 0 0 1 2.5 -2.5Z", "M6 9h.01M10 9h.01M14 9h.01M18 9h.01M6 12.5h.01M10 12.5h.01M14 12.5h.01M18 12.5h.01M8 16h8")
    val Etiketa = ikona("M12.6 2.6A2 2 0 0 0 11.2 2H4a2 2 0 0 0-2 2v7.2a2 2 0 0 0 .6 1.4l8.7 8.7a2.4 2.4 0 0 0 3.4 0l6.6-6.6a2.4 2.4 0 0 0 0-3.4z", "M7 7.5a0.5 0.5 0 1 0 1 0a0.5 0.5 0 1 0 -1 0Z")
    val Kursori = ikona("M17 22h-1a4 4 0 0 1-4-4V6a4 4 0 0 1 4-4h1M7 22h1a4 4 0 0 0 4-4v-1M7 2h1a4 4 0 0 1 4 4v1")
    val KalendarOk = ikona("M8 2v4M16 2v4", "M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2Z", "M3 10h18", "m9 16 2 2 4-4")
    val Alarm = ikona("M4 13a8 8 0 1 0 16 0a8 8 0 1 0 -16 0Z", "M12 9v4l2 2", "M5 3 2 6M22 6l-3-3")
    val RendiAZ = ikona("m3 16 4 4 4-4M7 20V4", "M14 4h4l-4 6h4M14 20l2.5-6 2.5 6M14.8 18h3.4")
    val RendiZA = ikona("m3 8 4-4 4 4M7 4v16", "M14 4h4l-4 6h4M14 20l2.5-6 2.5 6M14.8 18h3.4")
    val SasiaUlet = ikona("M3 4h4M3 9h7M3 14h11M3 19h16")
    val SasiaLart = ikona("M3 4h16M3 9h11M3 14h7M3 19h4")
    val Kamion = ikona("M10 17h4V5H2v12h3", "M20 17h2v-3.34a4 4 0 0 0-1.17-2.83L19 9h-5v8h1", "M5 17.5a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0Z", "M15 17.5a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0Z")
    val Kuti = ikona("M22 12h-6l-2 3h-4l-2-3H2", "M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z")
    val Emaili = ikona("M5.5 5h13a2.5 2.5 0 0 1 2.5 2.5v9a2.5 2.5 0 0 1 -2.5 2.5h-13a2.5 2.5 0 0 1 -2.5 -2.5v-9a2.5 2.5 0 0 1 2.5 -2.5Z", "M3.5 7.5 12 13l8.5-5.5")
    val Personi = ikona("M20 21a8 8 0 0 0-16 0", "M8 7a4 4 0 1 0 8 0a4 4 0 1 0 -8 0Z")
    val TrePika = ikona("M12 5h.01", "M12 12h.01", "M12 19h.01", trashesia = 3f) // Hyrja 82: cilësimet e grupit (tri pika vertikale)
    val FtoKoleg = ikona("M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2", "M5 7a4 4 0 1 0 8 0a4 4 0 1 0 -8 0Z", "M19 8v6M22 11h-6") // Hyrja 81: një njeri me plus (Fto)
    val Celesi = ikona("M2 15.5a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0 -11 0Z", "m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3")
    val OraDore = ikona("M6 12a6 6 0 1 0 12 0a6 6 0 1 0 -12 0Z", "M12 10v2l1 1", "m16.13 7.66-.81-4.05a2 2 0 0 0-2-1.61h-2.68a2 2 0 0 0-2 1.61l-.78 4.05", "m7.88 16.36.8 4a2 2 0 0 0 2 1.61h2.72a2 2 0 0 0 2-1.61l.81-4.05")
    val Laps = ikona("M12 20h9", "M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z")
}
