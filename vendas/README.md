# Stoku për Android (pa WebView)

Aplikacioni Stoku për telefon Android, i shkruar krejt në Kotlin (Jetpack Compose), pa WebView. Është i vetmi aplikacion
i telefonit: aplikacioni i vjetër me WebView (`site.stoku.app`) u fshi më 27.10.2026 (v255). Të njëjtat të dhëna si stoku.site: hyrja me të njëjtën llogari, dyqani (`dyqane/{uid}` + `pjeset`), lejet (`lejet/{uid}`),
regjistri i produkteve (`kujtesa/*`).

- **Pamja**: e njëjtë me web-in e telefonit (ngjyrat e `css/stoku-tokens.css`, shkronjat Onest dhe JetBrains Mono, ikonat e
  `index.html`), e çelët dhe e errët.
- **Kamera**: CameraX + ML Kit (njohja e barkodeve e Google-it, i njëjti motor si te Google Lens), punon pa internet.
- **Pa internet**: dyqani ruhet në telefon (`dyqani.json`); ndryshimet dërgohen vetë sa kthehet lidhja.
- **Përditësimet**: vetëm nga Google Play. GitHub Actions (`.github/workflows/vendas-apk.yml`) e ndërton dhe e provon AAB-në në çdo ndryshim te
  `vendas/`; te Play dërgohet VETËM kur e thotë pronari (*Run workflow* me `dergo=po`). S'ka më APK (pronari 22.12.2026: "Fshije total apk"). Shih `PLAY.md`.
- **Paketa** `app.stoku.android` (kodi, namespace: `site.stoku.vendas`). Çelësi i ngarkimit: `tel/` (shpjegimi te `tel/README.md`). Mos e fshi.
- **Shkarkimi**: https://play.google.com/store/apps/details?id=app.stoku.android (https://stoku.site/android.html të çon aty).

## Moduli `logjika/`
Logjika pa Android, e përkthyer nga web-i: `bashkimi.js` → `Bashkimi.kt`, `ruajtja.js` (pjesët, hash-i) → `Ruajtja.kt`,
`afatet.js` (statuset, datat, tekstet, rreshtat e AI-së) → `Afatet.kt`, `lejet.js` → `Lejet.kt`, `marketet.js` (pikat, kufiri
20 m, shtimi, sinkronizimi me pikat) → `Marketet.kt`, `ekipa.js` (prania, përmbledhja e afateve, heqjet në pritje, kalendari,
statistikat, tekstet e aktivitetit) → `GrupiLogjika.kt`. Testet (`logjika/src/test`) e krahasojnë me
kodin e vërtetë të web-it në qindra raste (`src/test/resources/fikstura.json`, krijuar nga `node teste/vendas-fikstura.js`):
kur ndryshon logjika e web-it, rikrijo fiksturat dhe përshtate Kotlinin derisa testet të kalojnë.

## Çka ka (faza 1)
Hyrja / krijimi i llogarisë (me "Punoj si merchandiser") dhe "Ke harruar fjalëkalimin?", Stoku (folderat, produktet,
kërkimi, +/-, skanimi, zhvendosja, fshirja, folder i ri, **importi i stokut nga foto** me AI), Afatet (lista me ngjyra, filtrat, muajt, afat i ri / ndryshimi,
"U hoq nga rafti", zgjedhja e shumëfishtë, **"Fotografo fletën"**: fotoja (kamera ose galeria) lexohet me AI nga Worker-i
`stoku-afatet`, rreshtat kontrollohen dhe ruhen si te web-i), Cilësimet (pamja dhe madhësia e shkronjave, renditja,
skanimi: PDA, fshih tastierën, pa emër, tingulli, kursori; llogaria: ndrysho emrin ose fjalëkalimin, rikthe nga cloud;
versioni), sinkronizimi me Firebase dhe lejet e llogarisë.

**Marketet e merchandiserit**: GPS kur hapet aplikacioni, "Ku je?" me marketet afër, "Je te: …", "Market i ri", afatet sipas
marketit, Cilësimet → Marketet (`Merchandiseri.kt`, `ui/MarketetUI.kt`).

**Grupi** (`Grupi.kt`, `ui/GrupiEkrani.kt`): Përmbledhja (numrat, online tani, çka duhet hequr, aktiviteti i fundit,
statistikat), Afatet e krejt grupit ose të një kolegu, Aktiviteti, Kalendari, Kolegët (ftesat, kërkesat për t'u futur,
emri i grupit, admini, njoftimi për krejt grupin, largimi), zilja me njoftimet (prano/refuzo heqjen e kolegut), "Kërko heqje
nga rafti", pa grup: ftesat, "Hyr në një grup" dhe "Krijo grupin tënd". Të dhënat janë të njëjtat që shkruan web-i.

**Excel, PDF dhe "Dërgo në PC"** (`Eksportet.kt`, `Skedaret.kt`, `ui/EksportetUI.kt`): Excel-i dhe etiketat PDF të folderit,
Excel-i i afateve (kolonat, muaji, furnizuesi, të zgjedhurat), importi i afateve nga .xlsx/.csv. Çdo skedar: "Dërgo në PC"
(protokolli i `skedaret.js`), "Ruaje në telefon" (Shkarkimet) ose "Ndaje". Logjika (`logjika/Xlsx.kt`, `ImportiAfateve.kt`,
`Barkodi.kt`) krahasohet me xlsx.js, afatet.js dhe JsBarcode në `ExcelTest`.

**Njoftimet** (`Njoftimet.kt`, `Push.kt`, `ui/NjoftimetUI.kt`): push me Firebase Cloud Messaging nga Worker-i `stoku-push`
(Grupi dhe njoftimi ditor për afatet në orën e zgjedhur), Cilësimet → Njoftimet dhe → Ora e dorës (lidhja me kod, heqjet nga ora).

**Cilësimet si te web-i** (`ui/CilesimetEkrani.kt`, `ui/CilesimetPerberes.kt`): faqe të plota me "←", menyja me profilin,
Pamja, Skenimi, Njoftimet, Ora e dorës, Marketet, Stoku, Përdoruesit (administratori), Llogaria (foto e profilit me
`Fotot.kt`, kopja e të fshirave nga një pajisje tjetër, pajisjet ku je i kyçur me `Pajisjet.kt`). Cilësimet → Stoku: renditja, Furnizuesit dhe
Produktet (`ui/RegjistriUI.kt`) nga kujtesa e produkteve (`logjika/Kujtesa.kt`, `logjika/Furnizuesit.kt`, krahasuar me
afatet.js te `KujtesaTest`) dhe regjistri i përbashkët i Stoku-t (`Regjistri.kt`, si ekipa.js).

**Marketet me hartë** (`ui/MarketetUI.kt`, `ui/HartaUI.kt`, v256): Cilësimet → Marketet = "Je te", harta (MapLibre Native,
i njëjti stil si `harta.js`: pllakat e OpenFreeMap, vetëm emrat e vendbanimeve, sateliti i Esri-t me Referer stoku.site),
lista e marketeve dhe shtimi; administratori vendos, riemërton dhe fshin pikat (`pikat/{id}`). APK-ja përfshin vetëm ARM
(`abiFilters`). Grupi tregon fotot e profilit të kolegëve (`Fotot.uidPerEmrin`).

**Leximi me AI**: aplikacioni dërgon foton te `https://stoku-afatet.mendurb.workers.dev` me tokenin e llogarisë dhe me
`Origin: https://stoku.site` (si web-i). Nëse Worker-i kthen "origjina", i duhet lejuar kjo kërkesë (pronari, te Cloudflare).

## Pamjet (pa telefon)
`app/src/test/.../PamjetTest.kt` (Robolectric + Roborazzi) i vizaton ekranet me të dhënat shembull të pamjeve të web-it.
GitHub Actions (job-i `pamjet`, vetëm jashtë `main`) i ruan PNG-të si blob-e të git-it dhe i shënon te "annotations".

## Çka mungon ende (fazat e ardhshme)
Fshirja e llogarisë nga administratori, veprimet e administratorit te Grupi, stoku i kolegut te Grupi dhe "Dërgo në PC" për fotot e fletëve.
