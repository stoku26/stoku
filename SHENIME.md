# Shënime për Claude — Stoku (stoku.site)

Ky skedar ekziston që **çdo bisedë e re** (edhe nëse s'e ka memorien e bisedave të kaluara) të mund ta
lexojë dhe ta kuptojë menjëherë projektin: çka është, si punon, çka është bërë deri tash, dhe çka duhet
respektuar kur shtohet diçka e re. Lexoje këtë skedar TË PARIN, para se të bësh çfarëdo ndryshimi.

Përditësoje këtë skedar sa herë bën një ndryshim domethënës (jo për çdo "typo fix", por për çdo veçori
të re, ndryshim arkitekture, apo mësim të rëndësishëm) — në të njëjtin PR me ndryshimin, ose në një PR
më vete menjëherë pas.

## Çka është Stoku

App web (PWA) për menaxhimin e stokut në një market/dyqan: skanim barkodesh, foldera/kategori, eksport
Excel/PDF, dhe modulin "Afatet" (datat e skadimit të produkteve, me lexim automatik të fletëve të
shkruara me dorë përmes AI-së). Pronari (menaxherja) e përdor kryesisht në kompjuter; punëtorët e
telefonit/PDA-së skanojnë mallin. Të dhënat sinkronizohen automatikisht mes pajisjeve përmes Firebase.

- **Faqja e vërtetë:** https://stoku.site (GitHub Pages, degë `main`, skedari `CNAME`)
- **Repo:** stoku26/stoku
- **Gjuha:** kodi vetëm shqip (komente, emra ndryshoresh/funksionesh, identifikues): vendim i qëllimshëm. Pamja (UI) që nga v355
  është **shqip + anglisht** (pronari 22.11.2026: "A munesh gjuhen anglisht 100% ... jo ne kod po veq ne pamje ose ui edhe me majt men
  mos e harro"). RREGULL I PËRHERSHËM: çdo tekst i ri që shfaqet (web tel, PC, Android github + play) duhet të ketë edhe përkthimin
  anglisht te `perkthimi/en.json` (pastaj `python3 teste/perkthimi-gjenero.py`); `python3 teste/perkthimi-nxirr.py krejt` duhet të
  japë "0 pa përkthim" (teste/v355.js, v356.js). Vargjet që s'janë tekst i pamjes (kod, CSS, emra teknikë) shkojnë te "injoro". Ora dhe të tjerat: jo ende (pronari: "Ntjera jo niher kshyrmi ma von").
- **Përdoruesi (pronari i repo-s) flet shqip (dialekti i Kosovës), joformal, shkurt.** Përgjigju gjithmonë
  shqip, në të njëjtin regjistër — jo shqipe letrare e ngurtë.

## Struktura e skedarëve

| Skedar | Çka është |
|---|---|
| `index.html` | Versioni për **telefon/PDA**: vetëm HTML (v238: kodi te `app-tel.js`, `fillimi-tel.js`, `firebase-tel.js`; CSP pa skripta inline). |
| `pc.html` | Versioni për **kompjuter**: vetëm HTML (v238: kodi te `app-pc.js`, `fillimi-pc.js`, `firebase-pc.js`); e njëjta bazë e të dhënave, UI ndryshe. |
| `afatet.js` | Logjika e përbashkët për "Afatet" (data, statuse, lexim AI, formatim). Përdoret nga të dy faqet **dhe** nga `sw.js` (për njoftimet në sfond). |
| `bashkimi.js` | Logjika e bashkimit të të dhënave mes pajisjeve (LWW me kohë, fshirjet si tombstones). E përbashkët. |
| `ruajtja.js` | Ndarja e dyqanit në Firestore në disa dokumente (shih më poshtë "Firebase"). |
| `skedaret.js` | v229: Excel dhe PDF nga telefoni/PDA-ja te PC-ja ("Dërgo në PC"; Firestore `dyqane/{uid}/skedaret`, copa ≤ 900 KB). E përbashkët. |
| `lejet.js` | v230: lejet e përdoruesve (katalogu i 21 lejeve, `lejet/{uid}`, gjendja e pajisjes me localStorage). E përbashkët; faqja "Përdoruesit" vetëm për administratorin. v231: çka s'lejohet zhduket pa asnjë mesazh. |
| `porta.js` | Ekrani i hyrjes/kyçjes (login gate) — hapet para faqes kryesore te të dyja versionet. |
| `njoftimet.js` | Njoftimet push për afatet (30 ditë para skadimit, dhe kur skadon) — logjikë e përbashkët për faqen dhe `sw.js`. |
| `teRejat.js` | Lista "Çka ka të re" (shënimet e versioneve) — tregohet në hyrje. **Shto këtu një hyrje për çdo ndryshim domethënës të ri**, shih udhëzimin brenda skedarit. |
| `xlsx.js` | Ndërton dhe lexon skedarë `.xlsx` pa librari të jashtme. |
| `sw.js` | Service worker: cache për punë pa internet + **përditësim automatik** (shih poshtë). |
| `404.html` | Faqja "Kjo faqe s'u gjet": GitHub Pages e shfaq për çdo adresë që s'ekziston (me adresa absolute, "/logo/…"). |
| `manifest.webmanifest` | PWA manifest (emri "Stoku", ikonat). |
| `css/` | Pamja (v126): `stoku-tokens.css` (fontet, ngjyrat e çelëta/errëta), `stoku.css` (telefoni), `stoku-pc.css` (kompjuteri). |
| `fonts/` | Onest dhe JetBrains Mono (woff2, OFL), që pamja të punojë edhe pa internet. |
| `logo/` | v314: logoja "stoku." (SVG/PNG), ikonat e errëta (nr. 4) dhe të çelëta (nr. 5), favicon "s.", badge; i shkruan `teste/logot-gjenero.py` + `teste/logot-png.js`. |
| `logot.js` | v314: logoja me shkronja "stoku.", vizatimi në canvas (PDF/foto), favicon-i sipas temës (e errët / e çelët). DATA e gjeneruar. |

## Rregulla teknike THEMELORE (mos i harro)

0. **PA VIZË TË GJATË ("—") në asnjë tekst që e sheh përdoruesi** (tituj, mesazhe, toast, "Çka ka të re",
   njoftime, placeholder). Përdoruesi e sheh si shenjë që teksti është shkruar me AI (v117 u pastruan krejt).
   Në fjali: presje, pikë, dy pika ose kllapa. Si ndarës: "·" (p.sh. "Sinkronizuar · 12:21") ose "•" (titulli
   i dritares: "Ekipa • Përmbledhja • Stoku"). Qelizë bosh në tabelë: "–" (vizë e shkurtër). Te komentet e kodit
   s'ka rëndësi. Kontrolli: `gjej-vizat.js` (scratchpad) duhet të japë "gjithsej 0".

0000000. **v387 (1.84.1) + Android Hyrja 145: "nuk skadon" kudo (2.1.2027; telefoni GATI te `main`, te Play PRET FJALËN E PRONARIT)**.
   - Pronari, pasi e pa te ora: "Po boni kudo qe osht qashtu boni nuk skadon". "s'skadon" / "s'ka skaduar" u ndërruan te PC-ja (Ballina, Grupi → Përmbledhja dhe Kalendari), telefoni (Cilësimet → Njoftimet), Android
     (`NjoftimetUI.kt`), "Çfarë ka të re" dhe çelësat e `perkthimi/en.json` (anglishtja e njëjtë). MOS i rikthe: `v387.js` i kërkon te krejt skedarët (web, `vendas/`, `ora/`, Worker, fjalori; SHENIME jo).
   - Vetëm fjalët e skadimit: "s'…" te fjalitë e tjera (rreth 340 tekste: "s'u ruajt", "s'ka internet") mbetën si ishin, se pronari s'i përmendi. Te ora janë krejt "nuk …".
   - Me këtë version hynë te `perkthimi-en.js` edhe tekstet e reja të orës (`pa-web`).
   - **`teste/regresioni-shpejt.sh`**: krejt testet e `regresioni.sh` në 8 pjesë njëkohësisht (rreth 15 min në vend të 30), secila me kopjen e commit-it dhe rrjetin e vet
     (`unshare -n`, pa internet); ai që s'kalon provohet edhe një herë vetëm, me internet ("(vetëm)"). Testi i ri shtohet, si gjithmonë, te lista e `regresioni.sh`.
   - Regresioni v387: 218 teste OK. Pesë kaluan vetëm në provën e dytë: `v386`, `v252`, `v351`, `skedaret-e2e-v229` (duan internet) dhe `v263` (kamera, 1,5 sekonda: nga ngarkesa).
0000000. **Ora: pa ✓, "nuk skadon" dhe kontrolli i plotë (2.1.2027; PA version të web-it; GATI te `main`, te Play PRET FJALËN E PRONARIT)**.
   - Pronari, me foto të orës: "Hiqja bre qat shenj tick kudo ... s'skadon shum lew po tingllon bone nuk skadon ... a mujna me qit barkodin nfusha pa kliku nto ... gjej gjdo bugs, gabime e permirsime te nevojshme edhe rregulloji ... nfund nuk e qojm ne play veq e rujm tkallxoj kur me qu une vet".
   - **Kërkesat**: asnjë ✓ në orë (kartat, butonat, shiriti); "s'…" i shkurtuar u bë "nuk …" te krejt tekstet e orës (`RrjedhaOraTest.tekstetPaShenjenDhePaShkurtesa` e ndal kthimin); MOS i rikthe ✓ te ora.
   - **Barkodi VETËM kur hapet produkti**: u provua te çdo kartë (PR #411), pronari i pa fotot dhe tha: "Veq hiqja barkodin leje qysh u kon veq me kliko nto e me pa". U hoq nga krejt kartat (edhe te ato të sotmet, ku dilte që moti pas sasisë); te `Detaji` mbetet në rresht më vete (`Afat.barkodiVec`). MOS e rikthe te kartat (`RrjedhaOraTest.barkodiVetemTeProdukti`).
   - **Fotoja tregonte edhe një gabim**: ora lart ("14:07") shkruhej MBI kartat. `KohaLart` (scrollAway) e largon bashkë me rreshtin e parë.
   - **Gabimet e gjetura**: (1) Wear OS 6 me targetSdk 36 e mban aplikacionin përpara kur ulet dora: onPause/onResume s'vijnë, lista s'rifreskohej, "Zhbëj" mbetej, ekrani i kodit e pyeste serverin pa pushim; tani edhe ACTION_SCREEN_OFF/ON (`Rikthimi.para/prapa`). (2) Lista e ruajtur dje i nxirrte të djeshmet te "SKADOJNË SOT" (edhe pllaka/komplikacioni): `Lista.tani()` e ndan sipas ditës së sotme, `eMarre` = dita kur e dha serveri. (3) Serveri jep 60 rreshta për pjesë: me 75 të skaduara "Hiqi të gjitha" i linte 15; plotësohen nga `/ora/krejt`. (4) "Zhbëj": KV-ja vonon deri 60 s dhe produkti i kthyer zhdukej prapë (`kthyer`, 2 min). (5) Kërkimi pa internet i nxirrte prapë të hequrat pas 2 min (`krejtPa`). (6) "Mbrapa" para përgjigjes e ndalte kërkesën te kolegu. (7) Kur kthehej interneti lista s'merrej vetë (`deshtoi`). (8) Pa listë shkruante "SKADOJNË SOT · 0". (9) uid i përsëritur e rrëzonte listën e kolegëve. (10) Konfirmimi "Shkëput orën" s'skadonte kurrë (tani 5 s).
   - Kërkimi: barkodi me hapësira/viza, disa fjalë pa renditje, krejt rezultatet (më parë 80). Marketi te kartat e listës kryesore (kur ka disa markete). Ekranet me tekst rrëshqiten edhe me bezel. Etiketa e komplikacionit sipas gjuhës (`values-sq`).
     Rezultati i parë i kërkimit del menjëherë nën kërkimin ("✕ Pastro" kaloi në fund). Tekstet në mes ndahen në rreshta të barabartë (`LineBreak.Heading` te `Text` i Gjuha.kt).
   - **Worker** (stoku-push, mbetet 179 se asnjë aplikacion s'varet prej tij): `ora-hequr` mban deri `AFATET_MAKS` heqje, jo 200 (`wp/ora-krejt-prova.mjs`).
   - `python3 teste/perkthimi-gjenero.py pa-web`: kur ndryshojnë vetëm tekstet e orës/telefonit, `perkthimi-en.js` s'preket (v376 do të kërkonte "?v="); hyjnë aty me versionin e radhës të web-it. `v373-anglisht.js` e lexon `perkthimi/en.json`.
   - Testet: `RrjedhaOraTest` (+11), `HapjaOraTest` (ekrani i fikur/ndezur), `PllakaOraTest`, `PamjetOraTest` (pamjet shqip `ora-sq-*`).
     Te testet e orës rreshti gjendet me `shko()` (`Ndihma.kt`), KURRË me `performScrollToNode`: te ScalingLazyColumn lëviz pa fund dhe CI-ja ngec; testet kanë kufi 8 minuta (`build.gradle.kts`). E patestuar në orë të vërtetë.
   - `shenimet-play.py`: pamjet e dyqanit (`vendas/play/`) s'numërohen si kod i telefonit (pas #411 ndërtimi i telefonit u ndal kot: "Ka version për Play (vendas/play/…png)").
   - **Kur pronari thotë "dërgoje" për orën**: `ora-apk.yml` në `main` me `dergo=po` (shënimet janë gati: 424/395 shenja) dhe ndërro pamjet e orës te listing-u i Play (`vendas/play/pamjet-ora/` shqip, `pamjet-ora-en/` anglisht).
0000000. **v386 (1.84.0) + Android Hyrja 144 + ora + Worker 179: gabimet raportohen vetë te administratori (1.1.2027; telefoni 1.0.92 [499] dhe ora 1.0.71 [1000208] u DËRGUAN te Play Production)**.
   - Pronari: "veq kur jan dergu gabime me dal ky opsion te cilesimet e kur ska mu fsheh ... gabimet crash mu dergu automatikisht edhe me u njoftu perdoruesi ... edhe me thon qe kemi me rregullu se shpejti ... e nese ska internet, kur te lidhet".
   - **Worker 179**: `POST /gabimi` (token, `X-Stoku-Ora` ose pa llogari; KUFIRI_IP), `GET /gabimet` dhe `POST /gabimet/fshi` vetëm administratori. Ruhen te Firestore `gabimet/{id}` (pa rregull = vetëm serveri; rregullat s'ndryshuan). I njëjti gabim = një raport me numër. Vlerat nga mesazhi hiqen (`pastroMesazhin`). Maks. 200 raporte, 90 ditë (Cron), 5 njoftime në orë, njoftim vetëm për gabim TË RI (`nl:'gabim'`). `/admin/fshi` e heq emrin nga raportet.
   - **Web**: `gabimet.js` (radha `stoku:gabimet:radha`, shiriti `#gbShirit`, faqja `#gabimetLista`); dërgon vetëm nga stoku.site (te testet: `__stokuProve.gabimet`).
   - **Android** `Gabimet.kt` (radha `gabimet_radha`, `GabimetJob` me rrjet, ekrani i ri pas rrëzimit në vend të kodit për fotografim, `ui/GabimetUI.kt`); gabimet e ndalura te `StokuApp.trajtuesi` raportohen, përveç atyre të internetit/Firebase. `gabimi_i_fundit` u hoq. **Ora** `Gabimet.kt` + `PasRrezimit`. Emrat e klasave te gjurma janë të shkurtuar nga R8: ktheji me "mapping"-un e AAB-së së atij versioni.
   - Regresioni: 217 teste OK (1.1.2027); Worker 179 live = GitHub (sha256). Pronari (1.1.2027): "dergoje mat rejen"; të dyja u dërguan nga `main` 84c10e7.
   - Play Console, Data safety: "Crash logs" u shtua 1.1.2027 (collected, jo shared, jo ephemeral, required, qëllimi vetëm Analytics) dhe u dërgua për kontroll.
   - `v386.js` dhe `v366.js` varen nga rrjeti: `v386` kërkon rrjet (navigator.onLine), `v366` s'duhet ta arrijë Firebase-in e vërtetë.
   - Testet: `v386.js`, `wp/gabimet-prova.mjs`, `GabimetTest.kt`, `PamjetTest` (pasRrezimit, gabimetFaqja), `PamjetOraTest`. E patestuar në pajisje të vërteta.
0000000. **v385 (1.83.4) + Android Hyrja 143: rrëzimi te "Afat i ri" kur viti është 100..999 me 4 shifra (31.12.2026; telefoni 1.0.87 [494] u DËRGUA te Play Production, pronari: "2shin")**.
   - Pronari, foto e ekranit të rrëzimit nga 1.0.76: NullPointerException te `AfatiFlete` (AfatetEkrani.kt, `Afatet.ditetDeri(iso)!!`), gjetur me "mapping"-un e AAB-së 483. "31-12-0202" pranohej si datë dhe
     dilte "202-12-31", që `dataNgaIso` s'e lexon. Web-i s'rrëzohej, por e ruante të prishur. Edhe 1.0.84 [491] e ka: kontrolli i v384 s'e kapi.
   - Tani `ndertoIso`/`fundiMuajit` (afatet.js = Afatet.kt) refuzojnë vitin nën 1000, `gabimiIDates` e tregon arsyen, dhe "!!" u hoq. "0026" mbetet 2026. Testet: `v385.js`, `AfatetTest` (viti 0..9999, 6 formate).
0000000. **v384 (1.83.3) + Android Hyrja 142 + ora + Worker 178 + stoku-afatet v5 + rregullat e Firestore: kontrolli i plotë, rresht për rresht (31.12.2026; telefoni 1.0.84 [491] dhe ora 1.0.65 [1000202] u DËRGUAN te Play Production me fjalën e pronarit)**.
   - Pronari: "Komplet projektin rresht per rresht kontrolloji per bugs e gabime sigurie me web app me android app playstore me appin e ores e me krejta ... Edhe nfund i dergon ne play direkt"
     (leja për Play vlen vetëm për këtë dërgim: telefoni dhe ora). U lexua krejt kodi (rregullat, Worker-at, web-i, `vendas/`, `ora/`, faqet, workflow-t) dhe historia e git-it (1157 commit-e): asnjë sekret.
   - **Rregullat**: `/lejet/{uid}` vetë llogaria e fshin vetëm kur po fshihet (më parë një llogari me leje të kufizuara e fshinte dhe i merrte krejt lejet); `emriIm()` = emri vetëm nga
     `@stoku-app.local` (regjistrimi te Firebase është i hapur edhe jashtë aplikacionit: "duli96@x.com" dilte si "duli96"); administratori i sheh `skedaret` dhe `pajisjet` e një llogarie vetëm
     kur ajo po fshihet; te `ftesat` / `kerkesat_grupi` `eshteAdmin()` i pari (pyetja e tij refuzohej). Testet: `emu/siguria-v384.mjs`, `emu/fshirja-admin-v384.mjs`.
   - **Worker 178**: `GET /fotot?uid=a,b` (deri 150) jep vetëm ata që kërkohen; pa `?uid=` (versionet e vjetra) vetja + grupi, administratori krejt (më parë çdo llogari i merrte uid-të dhe fotot e
     krejt përdoruesve). `/ora/kodi` (kod i ri) dhe `/ora/lidh` me `KUFIRI_IP`; ora e lidhur s'e rikrijon kodin. Emri nga emaili i Auth vetëm `[a-z0-9_.-]{3,64}` (hyn te shtegu `rivendosjet/{emri}`).
     Cron-i: gjendja e dërgimeve te KV `orari-gjendja` (jo te `orari-indeksi`, ku mbishkruante një orar të vendosur në të njëjtin çast), prova shënohet PARA dërgimit, 40 pajisje për minutë. Gabimi i
     leximit të KV-së hidhet (më parë `{}` → shkrimi pas tij i fshinte krejt). Prova: `wp/siguria-v178-prova.mjs`.
   - **stoku-afatet v5**: kufiri ditor i AI-së s'kalohet dot me kërkesa njëkohësisht; binding opsional `KUFIRI_SHPEJT` (ratelimit 6/min për llogari).
   - PUBLIKUAR 31.12.2026 (PR #406): Worker 178 dhe stoku-afatet v5 (live = GitHub me sha256; `KUFIRI_SHPEJT` u shtua, namespace 1078, si `KUFIRI_IP` 1077 te stoku-push; lidhjet e tjera s'u prekën),
     rregullat i publikoi vetë workflow-i (live = repo), webi v384, Play: telefoni dhe ora, të dyja në kontroll te Google. Dërgimi i radhës te Play përsëri vetëm kur e thotë pronari.
   - **Regjistri i përbashkët (web + Android)**: te pajisja e administratorit "e kontrolluar" (`s`) vlen VETËM nga `kujtesa/*`, jo nga kujtesa e grupit (`paTeKontrolluarat`), që e shkruan çdo anëtar:
     një `s` e falsifikuar kalonte te regjistri i krejt llogarive pa kontroll. Në web dëgjuesi i "Produktet e reja" rinis pas gabimit. Testi: `v384-regjistri.js`.
   - **Grupi (ekipa.js + Grupi.kt)**: kur hyn sërish në të NJËJTIN grup, afatet dhe malli dërgohen prapë (`hyriSe` te nënshkrimi i publikimit); grupi i ri e merr edhe mallin; gabimi i një dëgjuesi s'e
     bllokon faqen; hyrjet e prishura të kolegëve pastrohen (`afatetEPastra`, `rreshtiIMallit`); llogaria tjetër në të njëjtën pajisje s'i dërgon të dhënat e së parës; administratori që fshin një
     llogari e fshin edhe grupin e zbrazët, skedarët dhe pajisjet e saj. Testi: `v384-grupi.js`.
   - **Sinkronizimi (ruajtja.js + Sinkronizimi.kt)**: kur llogaria ndërrohet ndërsa pritet leximi, të dhënat e së parës s'shkruhen te dyqani i së dytës (kontroll pas çdo leximi; `v384.js` pjesa G).
   - **Hartat me çelës nga përdoruesi = `Object.create(null)`** (furnizues, folder, barkod ose emër "constructor" / "__proto__" e rrëzonte faqen): mbaje kështu për çdo hartë të re.
   - **Web**: importet refuzojnë barkodin me hapësirë ose "::" (`AF.gabimiIBarkodit`) dhe sasinë mbi 6 shifra; fshirja e folderit merr edhe produktet që erdhën gjatë pyetjes; PDF: shkronjat jashtë
     WinAnsi (č ć đ ş, cirilikja) kthehen në më të afërtën (`pergatitPdf`); "Konfirmo dhe vazhdo" pa internet s'thotë më "Fjalëkalimi s'është i saktë"; `stoku:email:i-ri` = "emri|email";
     privatësia: Resend te "Ku ruhen", kodi i fjalëkalimit s'i shkon më administratorit. Testi: `v384.js`.
   - **Android Hyrja 142**: pas daljes njoftimet e asaj llogarie s'vijnë më (`Push.caktivizo`; pa internet shenja `fcm_pastro` → tokeni i vjetër fshihet kur kthehet interneti; edhe te dalja nga distanca);
     emri i ri me `updateEmail` të SDK-së dhe gjithmonë me fjalëkalim (me REST telefoni dilte vetë nga llogaria); kujtesa e barkodeve dhe marketi ku je harrohen kur hyn një llogari tjetër; orari ditor
     kontrollohet çdo 3 orë; `Renditesi` (një Collator për fije); Excel me `<!DOCTYPE` refuzohet; Code128 pa Ð Ñ Ò Ó; fotot EXIF te Android 8; ikona e re ndizet para se të fiket e vjetra.
   - **Ora**: kërkesa e nisur para "Shkëput orën" s'e kthen më listën e llogarisë së vjetër (`shkeputurNderkohe`).
   - Lënë me vetëdije (rrezik i vogël, mos i hap sërish pa arsye): push endpoint-i mund të jetë çdo https; anëtarët e grupit mund ta ndryshojnë kujtesën dhe listën push të grupit të vet; `pikat` i shton çdo
     llogari; REST regjistron një emër të dikurshëm; "Shkëput" i një pajisjeje varet nga vetë pajisja; `android.html` e mban `api.github.com` te CSP (`siguria-v239.js`); rregullat `ekipa_*` të vjetra.
0000000. **v383 (1.83.2) + Android Hyrja 141: Afatet njësoj në web dhe Android, ideja 1 "Vetëm zbehen" (31.12.2026; 1.0.76 [483] u DËRGUA te Play Production me fjalën e pronarit)**.
   - Pronari: "Qajo te expiry dates spom pelqen ndryshe web app ndryshe play app", pastaj "Bone 1 per dyjat edhe dergoje play nfund" (leja për Play vlen vetëm për këtë dërgim).
   - Lëvizja (të dyja njësoj): butonat e mëdhenj zbehen në vend gjatë 80 px, të vegjlit shfaqen te 98 px me .3 s, pa përkulje, pa 3D, pa radhë. `afKoka` (app-tel.js) = `KokaEAfateve`.
   - Madhësitë: web-i "Normale" = zoom .9 (v296), Android-i 1. Faqja Afatet te Android-i vizatohet tani .9 (`MasatEAfateve`, edhe dritaret `Flete` të saj); "E madhe" 1.12 × .9 = 1 = "E madhe" e
     web-it. Faqet e tjera të Android-it s'u prekën. Hija e kartës blu: në temë të errët e zezë, si web-i. Testet: `teste/v379.js` (15), `KokaEAfateveTest`.
0000000. **v382 (1.83.1): butoni i vogël zyrtar i Google Play nën versionin te Cilësimet (30.12.2026, vetëm web telefon)**.
   - Pronari (ideja 5 nga 6: "Bone nr5 veq qaj version qaty duhet mu kon i web appit"): "Stoku 1.83.1" (versioni i WEB-it, `versioni.js`), poshtë tij butoni (`#njAndroidBtn`, vetëm Chrome Android).
     E ndali rreshtin me ikonën tonë të gjelbër. `google-play.png` = figura zyrtare anglisht nga play.google.com/intl/en_us/badges, E PANDRYSHUAR: Google lejon butonin e plotë (min. 28 px, hapësirë
     1/4 e lartësisë), jo trekëndëshin vetëm, jo ndryshime. Shqipja (sq_badge) i ka ngjyrat e vjetra, ndaj s'u përdor. Testi: `teste/v255.js` (B, C).
0000000. **Android Hyrja 140: karta blu zmadhohej sa ekrani te Afatet (30.12.2026, vetëm Android; 1.0.69 [476] u DËRGUA te Play Production me fjalën e pronarit)**.
   - Pronari, video nga 1.0.65: kur ngjitet lista, "Fotografo fletën" mbushte krejt ekranin; njësoj Shto/Importo/Eksporto ("Jo veq karta blu po edhe tjerat ndjatht"). Shkaku: `rotationX` me `cameraDistance` të vogël (Hyrja 138); kamera varet nga dendësia
     e ekranit dhe Robolectric-u s'e vizaton perspektivën, ndaj pamjet dilnin mirë. Tani `scaleY`/`scaleX` (pa 3D). MOS përdor rotationX/rotationY (`KokaEAfateveTest.paRrotullim3D`).
     `perkthimi-en.js` s'u ndryshua (pa version web-i): fjalia e Hyrjes 140 futet vetë me gjenerimin e radhës.
0000000. **Android 1.0.65 (472) u dërgua te Play Production (30.12.2026, pronari: "Dergo edhe nplay")**: Hyrjet 137, 138 dhe 139 bashkë (para saj ishte 1.0.36).
   - Shënimet poshtë "E PADËRGUAR" për këto tri hyrje s'vlejnë më. Pret kontrollin e Google-it. Ora s'u prek (1.0.40). Dërgimi i radhës përsëri vetëm kur e thotë pronari.
0000000. **Afatet: ideja 5 "Filtri brenda kërkimit" (30.12.2026, web v381 = 1.83.0, Android Hyrja 139: GATI por E PADËRGUAR te Play)**.
   - Pronari (nga 10 ide për filtrat): "Ideja nr 5 e mir veq qaj butoni i rrethekum ... sduhet me kon se searchi veq osht" dhe "shkronjat afatet rriti kur osht qeshtu slide te nalt".
     Dy rreshtat e filtrave u hoqën. Kërkimi rri gjithmonë i ngjitur nën titull, me ikonën e filtrit brenda; dritarja (`#dlgAfFiltro`, Android `ui/FiltriIAfateve.kt`) ka gjendjen dhe
     muajin me numra, "Trego N afate" e mbyll. Të zgjedhurit dalin nën kërkim dhe hiqen me ×. Lupa e vogël te titulli u hoq: MOS e rikthe. Titulli i ngjitur 24 (ishte 21).
   - `#afFiltrat` dhe `#afMuajt` kanë mbetur me të njëjtat id, por brenda dritares. Numrat e gjendjeve ndjekin muajin e zgjedhur. Me kokën e vogël, filtri ose kërkimi me pak rezultate
     lë vend bosh poshtë (`minHeight` te #afLista; `mbaj`/`vendiBosh` te KokaEAfateve.kt) që koka të mos kërcejë. PC-ja s'preket.
     Android: fusha e kërkimit rri MBI listë (`KerkimiINgjitur`), jo si `stickyHeader`: dhe vendi bosh është `contentPadding`, jo element: brenda LazyColumn-it lista rrëzohej ("measure is called on a deactivated node"). Testet: `v379.js` (i ndryshuar), `KokaEAfateveTest`.
0000000. **Afatet: kartat dilnin anash filtrave të ngjitur (30.12.2026, web v380 = 1.82.1; Android brenda Hyrjes 138, e padërguar)**.
   - Pronari, foto nga telefoni (tema e errët): "Doket permas". Vija e kartës (hije 1 px jashtë saj) dilte majtas e djathtas `.af-ngjit`. Tani sfondi i tij shkon deri në skajet e
     ekranit (Android: `drawBehind` 20 dp anash). Testi: `v379.js` pika 6b kontrollon që sfondi shkon deri në skaj.
0000000. **Afatet: ideja 7 "Kthehen si letra" (29.12.2026, web v379 = 1.82.0, Android Hyrja 138: Android-i GATI por E PADËRGUAR te Play)**.
   - Pronari: "Kur e boj qet pjes slide te nalt komplet me butona me krejt shkon te nalt", "ju bjen ikonave shum me leviz", "ku shkrun afatet mundohu me lon", "Bone nr7 veq
     play ... mos e dergo veq e man gati kur thom une". Butonat e mëdhenj përkulen prapa dhe zhduken në vend, pastaj 5 të vegjël (Kërko, Importo, Eksporto, Shto, kamera) kthehen
     një nga një pranë titullit; "Afatet" mbetet gjithmonë i shkruar, filtrat ngjiten nën titull, muajt ikin me listën. Ikonat s'udhëtojnë nëpër ekran (pronari s'e deshi).
   - Web: `.af-vogel`, `.af-ngjit`, `.af-ik` (css/stoku.css), `afKoka` (app-tel.js). Android: `ui/KokaEAfateve.kt` + `stickyHeader` te AfatetEkrani. Të njëjtat masa: ndryshoji bashkë.
     Lista e shkurtër (pragu s'arrihet) s'zhduk asgjë; "pa lëvizje" = vetëm zbehje; lejet si te butonat e mëdhenj; te webi gjatë zgjedhjes s'dalin. Testet: `v379.js`, `KokaEAfateveTest`. PC-ja s'preket.
0000000. **Google Play vetëm kur e thotë pronari + shiritat pa komanda të vjetruara (29.12.2026, Android Hyrja 137, GATI por E PADËRGUAR, pa version web-i)**.
   - Pronari: "asniher prej sotit mos dergo ne play automatikisht pa te thon une ... nese ndryshimi e prek edhe faqen stoku.site aty i dergon ska problem". Punët `release`
     (telefoni dhe ora) nisin vetëm me Run workflow në `main` me `dergo=po`. Push-i s'dërgon kurrë. MOS e kthe automatikisht.
   - Play Console te 1.0.36 (live) kishte 2 rekomandime (jo refuzim): "Edge-to-edge may not display" (këshillim i përgjithshëm) dhe "deprecated APIs"
     (setStatusBarColor, setNavigationBarColor, SHORT_EDGES). Burimi: `enableEdgeToEdge()` i AndroidX-it (edhe 1.13.1 i ka) dhe FletaEkrani. Tani `ui/Shiritat.kt` + themes.xml,
     libraritë s'u prekën. AAB-ja e degës u kontrollua: 0 thirrje të setStatusBarColor/setNavigationBarColor. `perkthimi-en.js` (webi) s'u ndryshua këtu që të mos duhet
     version web-i: 2 fjalitë e Hyrjes 137 futen vetë me gjenerimin e radhës. Testi `ShiritatTest` (Android 9, 11, 14; e çelët/e errët). Rekomandimi hiqet, nëse hiqet, vetëm pasi versioni i ri të dalë te Play.
0000000. **Ora: Play e refuzoi 1.0.27 (24.12.2026): "Missing app icon in splash screen" (WO-V15) dhe "functionality not working as described"** (web v378 = 1.81.1).
   - Hapja: `core-splashscreen:1.2.0`, tema `StokuHapja` (res/values/temat.xml) → pas hapjes `Stoku`; `installSplashScreen()` PARA `super.onCreate`. Ikona 48 dp mbi të
     zezë: `drawable/hapja.xml` (layer-list) + `ikona_hapjes.xml` (nga `teste/logot-gjenero.py`; vija e hollë rreth rrethit, se ikona e errët s'shihej mbi të zezën).
     MOS e hiq: Google e kontrollon në çdo version. Testi `HapjaOraTest` (48 dp, në mes, 192/227 dp, Android 11 dhe 14).
   - Pllaka (Tile): te ora 192 dp ose me shkronja të mëdha butoni dilte jashtë rrethit; tani e ngjeshur (`tile(l, lartesia, shkalla)`), testi `PllakaOraTest`.
   - Teksti anglisht në orë thoshte "Link the watch", butoni te telefoni "Connect watch": u barazua (fjalori, prandaj web v378).
   - `vendas/PLAY.md`: "Compatible watches" te përshkrimi (Wear OS 3+), udhëzimi i ri i rishikuesit (më parë i thoshim "smartwatch app is optional and not needed for the
     review"). Të dyja i ngjit pronari te Play Console: Store listing dhe App access.
   - 24.12.2026: pronari i dërgoi 7 ndryshimet, "Changes in review": Production 1.0.36, Alpha 1.0.10, ora Production 1.0.40, "Ora - Closed testing" 1.0.40, përshkrimi
     shq/ang, Data safety me Email. Udhëzimi i rishikuesit lejon vetëm 500 shenja (teksti i shkurtër te PLAY.md); ruajtja e tij s'u pa e konfirmuar.
     Sa është në kontroll: mos dërgo version të ri te Play pa e pyetur pronarin.
   - 29.12.2026: pronari i ndaloi me "Pause track" testimet (Closed dhe Internal). API-ja i tregon prapë "completed" (pauzën s'e tregon). Mos dërgo gjë aty.
   - **Shënimet e versionit (Release notes) në ÇDO version** (pronari 29.12.2026: "Maje men ne qdo update me i qu me u dok aty kur ka version te ri"): shkonin vetëm
     anglisht, kurse faqja te Play është en-US + sq, prandaj shqip s'dilnin. Tani `shenimet-play.py` i shkruan të dyja (`whatsnew-en-US`, `whatsnew-sq`): telefoni nga
     TeRejat.kt, ora nga `ora/play-te-rejat.txt` + `ora/play-te-rejat-sq.txt`. Pastaj (pronari: "aty shkrujke e njejta me versionin e kalum dmth nuk ishin ndrru"): më parë
     dilnin gjithmonë 3 hyrjet e fundit; tani VETËM ato pas versionit të fundit që Play e pranoi (`play-fundit.sh`). Kod i ndryshuar pa hyrje të re = CI ndalet.
     Workflow-i "Gjendja te Google Play" i tregon shënimet e çdo versioni dhe gjuhët e faqes.
0000000. **Email: hyrja, konfirmimi dhe fjalëkalimi i harruar (v377 = 1.81.0, 23.12.2026, web + Worker 177 + Android Hyrja 136)**. Pronari: "komplet e migrojm ne email heke
   iden me kodin mi ardh administratorit, perdoruesit me verifiku emailin perveq userit googletest ... perdoruesit e ri me mujt mu kyq me email ose me username".
   - Identiteti mbetet emri (`emri@stoku-app.local`; asnjë llogari ekzistuese s'ndryshon). Emaili vetëm te serveri, pa rregulla të reja Firestore: `llogariaEmail/{uid}`
     {email, verifikuar}, `emailet/{sha256}` {uid} (vetëm i verifikuari: një email = një llogari), `kodetEmail/{uid}`, `rivendosjet/{emri}`, `emailKufiri/{uid}` (8 në ditë, 45 s).
   - Worker 177: `/email/gjendja|vendos|verifiko` (token), `/email/hyr` (emri kthehet VETËM me fjalëkalimin e saktë), `/email/admin` (administratori ia shton emailin dikujt që
     s'ka), `/fjalekalimi/*` me emër ose email. Emaili i panjohur merr të njëjtën përgjigje. `njoftoAdminin` u hoq: MOS e rikthe kodin te administratori.
   - `PA_EMAIL = ['googletest']` (llogaria e Google Play): s'pyetet, s'merr email, administratori s'njoftohet.
   - Regjistrimi e kërkon emailin; llogaria punon edhe pa e konfirmuar (Cilësimet → Llogaria: "Ende pa u konfirmuar"; dritarja një herë në 24 orë, "Më vonë"). Resetimi e konfirmon.
   - Dizajni i emailit (shqip/anglisht): `ndertoEmailin` te Worker-i; gjuha = ajo e aplikacionit. Butoni: `https://stoku.site/#/rivendos/{emri}/{kodi}` (porta.js, kodi hiqet nga adresa).
   - Resend: domeni stoku.site (eu-west-1) i verifikuar, DNS te Cloudflare (resend._domainkey, send MX+TXT, rsend CNAME); nga `noreply@stoku.site`; çelësi vetëm-dërgim për
     stoku.site = sekreti `RESEND_API_KEY` te stoku-push (KURRË në repo). Falas: 100 në ditë, 3000 në muaj, bashkë me domenin tjetër të pronarit.
   - Web: `emaili.js` (i ri). Android: `Emaili.kt`, `ui/EmailiUI.kt`. Testet: `wp/fjalekalimi-prova.mjs`, `rivendos-test.js`, `v377.js`, RrjedhaTelTest.
   - Pika e kuqe (`.em-pike`, `html.em-pa`; Android `PikaEKuqe`) te tabi Cilësimet, karta e profilit, rreshti Llogaria dhe karta e emailit derisa të konfirmohet; jo te googletest.
   - PUBLIKUAR 23.12.2026 (pronari: "dergoje ne krejta me web e me krejt edhe playstore e krejta"): Worker 177 (binding i ri `KUFIRI_IP`, ratelimit 20/min për IP), webi v377, telefoni
     Hyrja 135 + 136 në Production. Pronari duhet ta shënojë Email address te Play Console → Data safety (vendas/PLAY.md).
   - Provuar live me dy llogari të përkohshme (delivered+…@resend.dev, të fshira pas provës): kode të ndryshme, kodi i njërit s'vlen për tjetrin, një herë, fjalëkalimi i vjetër s'vlen më.
   - Android: `Dialog` + `verticalScroll` + `Fusha` = vizatim pa ndalur (AppNotIdle, 60 s te testet): për dritare me fusha teksti përdor `Flete`.

0000000. **Pamja e prishur e Cilësimeve pas v375 (v376 = 1.80.4, 23.12.2026)**. Pronari (foto): "qka ke bo more". Shkaku: `css/stoku-pc.css` ndryshoi, por `?v=55` mbeti i njëjtë:
   HTML-ja e re doli me CSS-në e vjetër nga cache-i (shirit gri me X në mes). Testet s'e kapën se hapin faqen pa cache. Tash `teste/v376.js` krahason me `origin/main`: çdo skedar
   me `?v=` që ndryshon pa ia rritur numrin = GABIM. Nise PARA çdo merge.

0000000. **PC: Cilësimet si "Dritare e madhe" (v375 = 1.80.3, 23.12.2026, vetëm pc.html)**. Pronari (foto e idesë 9): "settings me e hek qato qe e kemi zgjedh edhe
   me bo qeto". Ideja 8 (faqja e plotë me tri kolona, v372) U HOQ. Tash: dritare pothuaj sa ekrani (sfondi i errësuar), majtas titulli, profili dhe menyja, X lart
   djathtas, kartat krah për krah; Pamja pa përshkrime dhe pa parapamjen "Kështu duket Stoku"; ngjyrat = rrathë në një rresht (`#opsNgjyrat`, vetëm CSS mbi temat.js).
   - U hoqën `PJESET`, `rifreskoMesin`, `#opsMesLista`, `data-p`, `.ops-jo`, `#opsProve`, `#opsLogo`. `#opsMes` mbetet vetëm te Përdoruesit dhe Marketet (lista + detajet/harta).
   - Malli: lart ato që presin kontrollin, poshtë Furnizuesit | Produktet; listat rrëshqasin brenda kartës. "Dil nga llogaria" te karta e profilit.
   - Testi `teste/v372.js` u rishkrua.

0000000. **Logoja vetëm "stoku.", pa barkod dhe pa lëvizje (v375 = 1.80.3, 23.12.2026, web + Android Hyrja 135)**. Pronari: "logoja e stokut qe po ndryshohet prej
   barkodit ne logo mos e le mu bo fshije bone veq stoku me shkru". U hoq krejt skanimi barkod → logo (v324, v325, v349, v350, v368): `SK_CSS`/`BARKODI`/
   `stoku:logo:skanuar` te logot.js e porta.js, `LogoSkanim.kt` te Android-i. MOS e rikthe. Ora e kishte tashmë pa lëvizje. Testet v325, v349, v350 u fshinë
   (provonin vetëm skanimin); i ri: `teste/v375.js`. Shkronjat te hyrja mbeten në mes (translateX 13 px / offset 13 dp).
   PUBLIKIMI (23.12.2026, pronari: "dergoje ne krejta perveq ne production mos e dergo as te telefonit as te ores se hala e vjetra osht ne review"): webi v375 live;
   pjesa Android (Hyrja 135: Logo.kt, pa LogoSkanim.kt) mbeti jashtë main-it deri te v377 (u publikua bashkë me emailin). Shkon në main
   (= Production) kur ta thotë pronari. Deri atëherë çdo PR web: pa skedarë `vendas/` e `ora/`, përndryshe niset dërgimi te Play.

0000000. **Fotot e pronarit: anglishtja, "Disconnect", Ballina e PC-së pa butona, APK-të e vjetra (v374 = 1.80.2, 22.12.2026, web + Android Hyrja 134 + ora)**.
   Pronari: "E added duli96 qka osht ky perkthim more", "butonat disconnect so ngjyra mir", "te ballina qeto butona spom doket normale ... heki se svyjn aty masi
   jan te afatet", "fshij krejta totalisht".
   - Ballina e PC-së: U HOQËN Afat i ri, Lexo nga foto, Importo Excel, PDF për printim (si te telefoni, v336). MOS i rikthe.
   - Shumësi: në anglisht dilte "11 day" / "91 producte": "1 ditë" dhe "1 produkt" kapnin fundin e numrit. Copa që nis me numër vlen vetëm kur para saj s'ka
     numër (perkthimi.js, Perkthimi.kt, ora/Gjuha.kt: të tre bashkë); modelet globale nisin me `([^...\d]|^)1 `.
   - `teste/v374.js`: hap krejt faqet (PC + telefoni) si ADMINISTRATOR në anglisht (v355 hyn vetëm si vizitor: grupi, marketet, pajisjet, përdoruesit s'shiheshin) dhe
     mat kontrastin e çdo teksti në 20 temat (kufiri 3). Pamjet: `DALJA=/dosja TEMA=9 node teste/v374.js`.
   - Emri që përdoruesi ia ka vënë telefonit s'përkthehet (data-pa-perkthim; te Kotlin `Text(..., perkthe = false)`).
   - GitHub: 38 APK të vjetra (artifacts stoku-tel-apk / stoku-native-apk, tetor) u fshinë. Artifacts mbeten vetëm AAB.
   - PC, Cilësimet → Llogaria: rreshti "Fshi llogarinë" s'del te administratori (ai s'e fshin dot veten; hapej faqe bosh).
   - AI NË TELEFON (Gemma 4, LiteRT-LM, Hyrja 131) U HOQ KREJT (pronari: "Foto 1 fshije komplet. Foto 2 leje veq opsionin 1 sikur qysh u kon se spo bojke gemma"):
     pa "Leximi me AI" te Cilësimet, pa ModeletAI/MotoriAI/PyetjaELeximit, pa litertlm; fleta lexohet vetëm me cloud. `pastroModeletAI` (StokuApp) e fshin modelin e
     shkarkuar nga telefoni. MOS e rikthe pa e kërkuar pronari. AAB-ja bëhet sërish e vogël (31 MB në vend të 53).
   - Versioni i orës te Android: 1.0.142 ishte numri i ndërtimit = 1.0.5 te Google Play; i drejtë që nga 1.0.18 [425].
0000000. **Production direkt, pritja vetëm te administratori, ora pa ekranin "Zhbëj", kontrolli i plotë (v373 = 1.80.1, 22.12.2026, web + Android
   Hyrja 133 + ora)**. Pronari: "Ato nuk duhet me pa perdoruesit tjer perveq meje si administrator qe duna mi kontrollu", "komplet android appin
   e bon check per bugs", "ora ... osht ka jet ne at ekranin zhbej ose undo", "Mos qo mo ne internal testing ose closed alpha. Prej ktij momenti
   gjith i qon ne production sa her qe ndryshojna diqka ne app ose ne app te ores".
   - RREGULL I PËRHERSHËM (Play): çdo version i telefonit shkon te track-u `production`, ora te `wear:production`. KURRË te internal/alpha/closed.
     vendas-apk.yml / ora-apk.yml: në main `release` pret `build` + `provat` (krejt testet Robolectric); `concurrency: google-play` (telefoni dhe ora
     njëri pas tjetrit; më parë "This Edit has been deleted"); push që prek vetëm fjalorin (assets/en.json), testet ose .md S'publikon version të ri
     (secili kalon kontrollin e Google-it): për ta dërguar megjithatë, Run workflow në main. Release me AAB në GitHub VETËM kur Play s'e pranoi
     (pronari: "e qet veq aab kur na duhet"); AAB-ja mbetet edhe te artifacts e run-it 90 ditë. `PLAY_TRACK` s'përdoret më.
   - `play-gjendja.yml` ("Gjendja te Google Play", vetëm lexim, me dorë) + `.github/apk/play-gjendja.py`: track-et, versionet, statusi (del si
     shënim "play" te run-i). Më 22.12.2026 para këtij versioni: production 1.0.0 [407], wear:production 1.0.5 [1000142].
   - DËRGIMI I PARË direkt në Production (22.12.2026, 19:03 UTC, PR #386): telefoni 1.0.18 [425], ora 1.0.22 [1000159], të dyja me sukses në provën e
     parë ("completed"), presin kontrollin e Google-it. Veprimet e palëve të treta te puna `release` janë të fiksuara te SHA-ja e atij dërgimi.
   - Pritja: "Produktet e reja" / "Furnizuesit e rinj" (web tel, PC, Android: menyja, faqet, statusi, kërkimi i Ballinës) vetëm për
     administratorin; edhe pas ndërrimit të llogarisë lista e fshehur pastrohet. Të tjerët shtojnë si më parë. Testi `teste/v373.js`.
   - Ora: shkaku i ekranit që mbetej: `delay(3000)` numëron vetëm kohën zgjuar; kur ulet dora ora fle dhe ekrani ishte ende aty. Tani pas "E hoqa
     nga rafti" del lista menjëherë + shirit `Shiriti.kt` "↶ Zhbëj" (3 s, gabimet 6 s) që vlen vetëm deri te fikja e parë e ekranit. Radha e
     heqjeve ruhet para dërgimit (Api.sheno/dergo), `RadhaJob` i dërgon edhe me aplikacion të mbyllur, të hequrat s'kthehen nga lista e vjetër e
     serverit. Rrëshqitja djathtas = mbrapa; pllaka e hap gjithmonë listën (singleTop). RrjedhaOraTest (server i rremë).
   - Heqjet nga ora (telefoni/PC): së pari shkon lista e re e afateve te serveri, pastaj pastrohen heqjet (më parë, kur Stoku mbyllej ndërkohë, ora i
     shihte sërish). Kush e ndryshon: `zbatoHeqjetNgaOra` te app-tel.js, app-pc.js, Push.kt bashkë.
   - Android, gabimet e gjetura: njoftimi i shkurtër (Toast) dilte PRAPA dritares nga poshtë (Flete = dritare më vete), p.sh. "Shkruaj datën" te "Afat
     i ri" s'shihej: `Flete` ka ToastPamja-n e vet; `Fusha` me KeyboardActions(onAny) e hiqte veprimin e zakonshëm: "Done" s'e mbyllte tastierën, "Next"
     s'kalonte (tani `vazhdo`); "Mbrapa" te zgjedhja e afateve dhe te "Krijo llogari"; Kontrollo fletën = LazyColumn, rreshti i paplotë me të kuqe
     dhe lista zbret te ai; dëgjuesit e Firestore rinisen pas gabimit (1, 2 … 10 min, pa e pastruar grupin në ekran); skedarët me fsync (`shkruajSigurt`); leximi me modelin në telefon që
     ndalet te 4096 shenja i mban rreshtat e plotë; drita e skanerit; harta; Excel në sfond; dy foto me emër të njëjtë. Testi RrjedhaTelTest.
   - Anglishtja: emrat e përdoruesit s'përkthehen ("Mars 51g" dilte "March 51g"): `StokuGjuha.lidhEmrat` / `EmratEMi.kt`. Rreth 100 fjali dhe etiketa
     mbeteshin gjysmë shqip edhe pse kontrolli i copave thoshte "0 pa përkthim": (a) perkthimi-nxirr.py i hidhte fjalitë që nisin me ". "; (b) motori e
     krahason tekstin PA hapësirat anash dhe zëvendëson brenda tekstit vetëm copat me ≥ 8 shenja, prandaj çelësat "Je te: ", "Rreshti ", "Kolona ",
     "U ruajt: ", "Muajt: " s'punonin fare (duhet model `^Rreshti (\d+)$` ose çelësi pa hapësirë); (c) teksti me " · " ndahet para copave: çelësi
     " · e shkroi " kërkon edhe modelin `^e shkroi (.+)$`. RREGULL: fjalia e re me vlera brenda shtohet te `teste/anglishtja-fjali.json`; testi
     `teste/v373-anglisht.js` e provon me motorin e vërtetë (asnjë fjalë shqip) dhe shikon edhe çdo tekst që del vetë (nyje teksti, textContent).
   - Versioni i orës te telefoni/web = si te Google Play (1.0.(ndërtimi - 137)). Hyrja: rregullat e emrit dhe të fjalëkalimit duken te "Krijo llogari".
0000000. **PC: Cilësimet si faqe e plotë me tri kolona (v372 = 1.80.0, 22.12.2026, vetëm pc.html)**. Pronari: "qomi 10 ide qysh mujna settings me bo
   se spom pelqen ... edhe dritarja e vogel me scroll", pastaj "bone nr8 optimizoje sa ma mir". Ideja 8: kategoria → lista në mes → detajet.
   - `#dlgOpsione` mbetet .mbulese (hapDialog, Esc), por mbulon krejt ekranin. Lista e mesit `#opsMesLista` vizatohet nga `PJESET` (app-pc.js):
     pjesë e re = kartë me `data-p="..."` te faqja + hyrje te PJESET; `rifreskoMesin()` thirret kur ndryshon një vlerë/numër. Përdoruesit: `#pdLista`
     në mes, `#pdPamja` djathtas (i pari zgjidhet vetë); Marketet: `#htMes` (lista) dhe harta sa krejt lartësia; Shkurtoret pa kolonë mesi.
   - U hoqën: X-i i rrumbullakët (tash "Kthehu te Stoku", ende .ops-mbyll), palosja e kartave (v200), "← Të gjithë përdoruesit", skrolli brenda listave.
   - Parapamja `#opsProve` përdor variablat e vërteta (--rresht-lart, --tabela-shkronja, --sb-*). "Mbrapa" i shfletuesit i mbyll Cilësimet
     (history.pushState { ops: 1 }).
   - ≤1240 px menyja vetëm me ikona; ≤1000 px kolonat 60 + 236 px. Testi `teste/v372.js`; testet e vjetra: `pw.opsKrejt(faqja)` i tregon krejt pjesët.
0000000. **PC: çdo rezolucion, prej 4K e deri te dritaret e ngushta (v371 = 1.79.0, 22.12.2026, vetëm pc.html)**. Pronari: "faqen stoku.site
   per kompjuter bone prej 4k e te posht optimizoje me u dok mir ri-organizoje ne qdo rezolucion me ju pershtat krejta".
   - Shkalla: `--shk` te pc.html sipas gjerësisë DHE lartësisë (≥2200x1050 1.15, ≥2800x1150 1.25, ≥3100x1500 1.6, ≥3600x1750 1.9, ≥4600x2300 2.5);
     `--zm` = `--shk` × 1.12 kur "E madhe". Zmadhohen anësorja, faqja, dritaret, menyja, tosti dhe hyrja (porta-pc). RREGULL: çdo `vh`/`vw`
     BRENDA tyre shkruhet `calc(NNvh / var(--zm))`; në JS pikselat nga getBoundingClientRect/clientX pjesëtohen me `zmadhimi(el)`.
     Anësorja: ndrysho `--ane` (jo grid-template-columns).
   - Faqja deri 1760 px (më parë 1440; ultrawide 2040). Statistika 6 numra dhe 3 karta në rresht; në laptop (≤1440) kolegët te Grupi →
     Përmbledhja kalojnë poshtë; ≤820 px lartësi: logo dhe menyja më kompakte; ≤1000 px gjerësi: anësorja 196 px, kolonat dytësore fshihen.
   - Gabim i vjetër: në ≤1366 px butoni "+" i sasisë te Malli ishte i prerë (kolona 112 → 136 px).
   - Pamjet e çdo faqeje në çdo madhësi: `DALJA=... FAQET=... MADHESITE=... node teste/rezolucionet-pamje.js`. Testi `teste/v371.js`.
0000000. **Pa APK, vetëm Google Play + emri i produktit te Aktiviteti (v370 = 1.78.3, 22.12.2026, web tel + PC + Android Hyrja 132 + ora)**.
   - Pronari: "Qaj butoni shkarko appin ne android ... duhet me kon shkarko ne google play e jo apk ... veq versioni aab na vyn per playstore
     jo tjeter. Fshije total apk", pastaj "Edhe dergoje total". RREGULL: MOS e rikthe APK-në. U fshi: flavor-i `github` (vendas + ora:
     `src/github`, `proguard-github.pro`), PerditesimiUI.kt, `faqja-android.js`, `nenshkruaj.sh`, `celesat.sh`, `apk-celesat.yml`. APK-të
     e vjetra te GitHub Releases: sesioni s'ka leje t'i fshijë (HTTP 403); pronari i fshin me Actions → "Fshi Releases e vjetra" → Run workflow. Mbeten: çelësat te `tel/` dhe `ora/`, sekreti APK_FJALEKALIMI (nënshkruan AAB-në).
   - Web tel (Chrome Android): butoni te Cilësimet = "Shkarko nga Google Play" → play.google.com/...id=app.stoku.android; `android.html` mbetet
     për lidhjet e vjetra, me butonin e Play-it dhe udhëzimin për ata që kanë ende APK-në. `api.github.com` mbeti te CSP (s'prish punë; heqja
     do rregullën te Cloudflare).
   - Paketa te `defaultConfig` = app.stoku.android; `play` = i vetmi flavor. Workflow-et kanë emër të ri ("Stoku Play (telefoni)" / "(ora)"),
     por SKEDARËT s'guxojnë të riemërtohen: numri i ndërtimit (versionCode) do të niste nga 1. PamjetTest ecën tash te flavor-i play (shqip me
     @Before). vendas-apk.yml: kur Google s'pranon dërgim automatik, provohet me `changesNotSentForReview`, pastaj draft.
   - Ora 146 s'u ngarkua: "Changes are sent for review automatically. The query parameter changesNotSentForReview must not be set." (Google
     e hoqi kufizimin e refuzimit). ora-apk.yml tash si telefoni: së pari normal, pastaj me `changesNotSentForReview`, pastaj draft.
   - Kush ka ende APK-në (site.stoku.vendas): s'merr më përditësime; duhet Google Play + hyrje me llogari.
   - Produktet e reja (administratori): teksti i kuq "1 produkt i kontrolluar s'ka arritur ende në cloud" dilte e zhdukej brenda 1 s në çdo
     ruajtje (dërgimi normal). Tani (`PaDerguarNeCloud`, ui/RegjistriUI.kt) del vetëm kur dërgimi dështoi ose zgjat mbi 8 s.
   - Grupi → Aktiviteti (web tel + PC + Android; edhe Ballina dhe detajet): "Mos e le me thon ti shtove 1 afat te ri ... bone ti shtove
     edhe emri produktit". `produktetEShtuara(ng)` te ekipa.js dhe GrupiLogjika.kt merr emrat nga `artikujt` e ngjarjes: "shtove Kos
     500g"; deri në 3 emra, pastaj "e N të tjera"; i njëjti produkt disa herë: "Kos (2 afate)"; pa emër: barkodi. Ngjarjet shumë të vjetra
     pa `artikujt` (para v284) mbeten "1 afat të ri". Testi `teste/v370.js`.
0000000. **Ora: Play e refuzoi 1.0.0 (15.12.2026) për "Wear App Quality Guidelines": "Wear font size" dhe "Play listing description"**.
   - Font size (WO-V1/WO-V14: tekst ≥ 12 sp për tekstin kryesor, ndjek madhësinë e shkronjave të sistemit pa u prerë): krejt `11.sp` →
     `12.sp`; `Lidhja` dhe `Konfirmim` s'rrëshqitnin (Column në mes): tani `EkraniNeQender` (BoxWithConstraints + verticalScroll +
     heightIn(min) + 22 dp lart/poshtë për ekranin e rrumbullakët); kodi i lidhjes 34 → 30 sp, me mbështjellje; emrat/etiketat e
     chip-ave `maxLines` 1 → 2 me ellipsis; rrethi 24 dp me shkronjën → defaultMinSize; Tile: numri 64 → 52 sp.
     PamjetOraTest: pamje edhe me `@Config(fontScale = 1.3f)` (`-shkronja-te-medha`) + `konfirmimi`.
   - Listing description (WO-G2): përshkrimi i Play Store duhet t'i përmendë funksionet e orës (Wear OS, Tile, komplikacioni). Teksti i
     ri te `vendas/PLAY.md` → "Full description"; e ndryshon pronari te Play Console (Store listing). Pastaj ora e re dërgohet sërish.
   - Ngarkimi i orës 140 dështoi: "Changes cannot be sent for review automatically. Please set changesNotSentForReview to true".
     ora-apk.yml: `changesNotSentForReview: true` (ngarkohet, pronari shtyp "Send for review"). vendas-apk.yml s'u ndryshua ende (do
     ta niste një version të telefonit ndërsa 1.0.0 është në kontroll); shtoje te ndryshimi i radhës i telefonit nëse del i njëjti gabim.
0000000. **Play: versionName 1.0.0 pas pranimit në production (10.12.2026)**. Pronari: "jemi pranu per production ... edhe oren edhe appin
   per playstore dyjat me version 1.0.0 ... veq mos i qo ne production ti qomi sefte .aab". Vetëm flavor-i play: telefoni
   `versionName = "1.0." + (numri - 407)`, ora `"1.0." + (numri - 137)` (407/137 = ndërtimet e main-it pas këtij merge-i).
   versionCode s'ndryshoi (telefoni = numri, ora = 1 000 000 + numri): Play kërkon versionCode gjithmonë më të madh, emri s'ka rëndësi.
   Versionet github (APK) mbeten 0.1.N / 1.0.N. AAB-të i ngarkon workflow-i te Closed testing (alpha), jo production; pronari i merr
   edhe si skedarë dhe i nxjerr vetë në production.
0000000. **Android Hyrja 131 (09.12.2026): AI në telefon për leximin e fletës (vetëm versioni play)**. PIKA E KTHIMIT: main para këtij
   ndryshimi = `01b0c6522409c091e721c2e3ec1a4e63532ca146` (tag-et s'lejohen nga sesioni, ndaj shënohet këtu). Për ta kthyer krejt si
   ishte: revert i merge-it të PR-it "AI në telefon" (një hap). Pronari: "Shtoje ni opsion te settings ... sa gb i kan ... prej mat mires
   te ma e dopta ... ndefault asnjona mos mu kon e shkarkume ... veq ne appin per playstore ... masi ta fotografojn ... me e pyt a me ai
   cloud ... apo me ato qka i kemi shkarku, e nese skemi asnjo te shkarkume me perdor direkt ato qe veqse e ka". Pronari zgjodhi "Vetëm
   Gemma 4" (Qwen3-VL/PaddleOCR do kërkonin llama.cpp të ndërtuar vetë).
   - Motori: LiteRT-LM i Google-it `com.google.ai.edge.litertlm:litertlm-android:0.19.1` (playImplementation; 0.20.x ishte më i ri se 2
     javë), `src/play/.../MotoriAI.kt` (GPU, pastaj CPU; foto JPEG ≤1536 px + udhëzimi), `src/github/.../MotoriAI.kt` pa motor.
     Vetëm 64-bit (libraria s'ka armeabi-v7a). proguard-play: keep `com.google.ai.edge.**`.
   - Modelet (`ModeletAI.kt`, nga më i miri): AI në cloud (si më parë) → Gemma 4 E4B `gemma-4-E4B-it.litertlm` 3 659 530 240 B → Gemma 4
     E2B `gemma-4-E2B-it.litertlm` 2 588 147 712 B, nga huggingface.co/litert-community (Apache 2.0, pa llogari). DownloadManager →
     `getExternalFilesDir/modelet/`; i shkarkuar = madhësia e saktë dhe pa shkarkim aktiv. Asnjë s'shkarkohet vetë.
   - Cilësimet → "Leximi me AI" (`ui/ModeletAIUI.kt`, faqja "ai", edhe te "Kërko gjithçka"), RAM-i dhe vendi i lirë, Shkarko/Anulo/Fshi.
   - Pas fotos (`LeximiAI.lexoMeZgjedhje`, `PyetjaAI` + `PyetjaELeximit()` te FletaEkrani dhe KuFletaDritarja): pa model → cloud
     direkt; me model → "Me çka ta lexoj fletën?". Udhëzimi = UDHEZIMI i worker/stoku-afatet.js (i kopjuar), pastrimi si nxirrRreshtat.
   - S'është testuar në telefon të vërtetë (as shpejtësia, as saktësia e Gemma-s me shkrim dore).
0000000. **Ora (04.12.2026): njëjësi te titujt e listës**. Pronari (foto e orës, "KANË SKADUAR · 1"): "Kur osht veq 1 produkt ... ka skaduar e
   kur ka ma shum se nje ... kanë skaduar". ora/MainActivity.kt: "KA SKADUAR · 1" / "KANË SKADUAR · N" dhe "SKADON SOT · 1" /
   "SKADOJNË SOT · N"; en.json: modelet "^KA SKADUAR · (\\d+)$" → "EXPIRED · $1", "^SKADON SOT · (\\d+)$" → "EXPIRES TODAY · $1";
   fikstura e përkthimeve u rigjenerua. Vetëm ora (web/telefoni s'u prekën). S'është testuar në orë të vërtetë.
0000000. **Play: përditësimet shkojnë direkt te Closed testing (alpha), jo te Internal (04.12.2026)**. Pronari: "kur boj updates te reja edhe
   per stokun telefon playstore edhe per oren playstore mi qit direkt ne closed alpha ... pa e qu ne internal hiq". Te vendas-apk.yml dhe
   ora-apk.yml parazgjedhja `vars.PLAY_TRACK || 'alpha'` (ora: `wear:alpha`). Ndryshorja `PLAY_TRACK` s'mund të lexohet/ndryshohet nga
   sesioni (proxy-ja e ndalon Actions variables): nëse pronari e vendos, ajo fiton. Merge-i i këtij ndryshimi ngarkon versionin aktual te alpha.
   - Ora: Play s'ka `wear:alpha`; track-u i mbyllur i orës quhet **`wear:Ora - Closed testing`** (track-et: production, beta, alpha,
     internal, wear:Ora - Closed testing, wear:beta, wear:internal, wear:production). ora-apk.yml e përdor atë si parazgjedhje.
0000000. **v369 (1.78.2) + Android Hyrja 130: dritarja e njoftimeve të detyrueshme (03.12.2026)**. Pronari (foto, anglisht): "of grupit"
   (fjalë shqip), "for the" pas "lets you know about:" s'është mirë, dhe "produktet e skadume qiti nalt e ato qe skadojn sot posht".
   "grupit" ishte te `injoro` i en.json, ndaj s'përkthehej: hequr, tani "group". Rreshtat: "the products that have expired" / "the products
   that expire today" / "the requests and notifications of the group" (pa "for"). Renditja: kanë skaduar → skadojnë sot → grupi
   (index.html `#dlgNjoftimet` dhe NjoftimetUI.kt). Testi `teste/v369.js`. S'është testuar në pajisje.
   - CI Android ra te PerkthimiTest/PerkthimiOraTest: kur ndryshon një përkthim ekzistues, rigjenero `node teste/perkthimi-fikstura.js`
     (`vendas/logjika/src/test/resources/perkthimi-raste.json`) në të njëjtin commit.
0000000. **Ora: Play "SDK outdated" androidx.fragment:fragment 1.1.0 (01.12.2026)**. Pronari (foto e Play Console, 1.0.120): "Rregulloje asap".
   Burimi: `watchface-complications-data(-source) 1.2.1` (edhe 1.3.0) → `androidx.preference:preference:1.1.0` → `fragment:1.1.0`.
   `ora/app/build.gradle.kts`: `implementation("androidx.fragment:fragment:1.9.1")` (minCompileSdk 34, AGP ≥ 8.1.1: OK me 37 / 9.5.0).
   Nëse Play ankohet më vonë për `preference 1.1.0` ose `appcompat`: detyroji njësoj. S'është testuar në orë të vërtetë.
0000000. **Ora (01.12.2026): konfirmimi "U shënua: hequr nga rafti" mbyllet pas 3 s (ishte 5 s)**. Pronari (foto e orës): "Ora ne qet ekran
   po rrin shum gat masi e heki ni produkt. Leje mu hek mas 3 sekondave, nese se ka qu nserver e kryn nbackground". `Pamja.Hequr`
   (ora/MainActivity.kt) delay 3000; heqja te serveri ishte tashmë në sfond (`scope.launch`, "Zhbëj" pret `heqjet[id]`), s'ndryshoi.
   `ora/play-te-rejat.txt` u përditësua. S'është testuar në orë të vërtetë.
0000000. **v368 (1.78.1) + Android Hyrja 129: barkodi i hyrjes në mes (28.11.2026)**. Pronari (foto e hyrjes, ora 23:00): "Nashta logoja
   shkronjat jan nvi po barkodi kur hyn para se mu bo logo stoku me shkronja qeshtu osht jo ncenter". Shkaku: v367 e zhvendos logon +13 që
   SHKRONJAT (0 → 90.87) të jenë në mes, por barkodi i skanimit shtrihet 2 → 99.2 (qendra 50.6). Tani vetëm te hyrja barkodi zhvendoset
   -5.165 njësi (qendra 45.435 = e shkronjave): web `#porta.porta-tel .pk-logo .lg-bk { transform: translateX(-5.165px) }` + svg
   `overflow: visible`; Android `LogoMeSkanim(barkodiX)`, `LogoEPlote` (vetëm te Porta) jep -5.165f. Koka (logoja sipër) s'ndryshoi.
   - Pronari (foto e web app-it, vija të kuqe sipër e poshtë): "posht ... si perhimt ne web app. Edhe nalt te status bari zi bone mu dok
     web appi". Hyrja e telefonit (web) tani #000 (si Android-i dhe si më parë), jo #0b0d10; `meta#metaTema` (theme-color) #000000 sa është
     hapur hyrja (`ngjyraSiper()` te porta.js), pas saj ngjyra e temës (app-tel.js e ruan te `data-ngjyra`). Android: `ShiritatEErret()`
     te Porta/DukeULidhur: ikonat e shiritave të bardha mbi hyrjen edhe me temë të çelët, rikthehen pas.
   Testi `teste/v368.js` (barkodi dhe shkronjat 195/390, theme-color). S'është testuar në pajisje.
   - Regresioni (203): v226 (theme-color me hyrjen hapur = #000000, ngjyra e temës te data-ngjyra), v325/v350 (`luaj = true, barkodiX`)
     u përshtatën; v301 ra vetëm se testi kaloi mesnatën e Kosovës (23:00 UTC), veç kaloi. Krejt OK.
0000000. **v367 (1.78.0, telefoni web) + Android Hyrja 128: hyrja e re në krejt ekranin (28.11.2026)**. Pronari zgjodhi te 5 idetë
   (artifact "Stoku hyrja me ikona", Claude Design) idenë 4: "perfekt osht ... ne stoku.site telefon edhe te appi per playstore", pastaj
   "Ikonat permas ... bonu zig zag", "Nalu veq pak", logoja "numrin 2" dhe "krejta ... i balancon djatht majt nalt posht 100% sakt".
   - Pa kutinë me qoshe: sfondi #0b0d10 + mozaiku i ikonave (29 ikona: ushqime, pije, kutia, kamioni, barkodi...), pllakë 6×6 me qeliza
     56 px e përzier me LCG (fara 7), çdo rresht i dytë -28 px (zig-zag), kënde [-12,0,10,-6,4,14,-9,7,-3], opacity .16 + maska vertikale,
     lëviz 336 px poshtë-djathtas për 84 s pa kërcim; `prefers-reduced-motion` e ndal. I njëjti algoritëm te `porta.js` (TEL) dhe
     `vendas/.../ui/MozaikuIHyrjes.kt` (Android: ANIMATOR_DURATION_SCALE 0 e ndal).
   - Logoja 269×72 px (Android 72 dp), e zhvendosur +13 që SHKRONJAT "stoku" të jenë saktë në mes (pika varet djathtas); përmbajtja
     64 px mbi mes; fushat 54 px me ikona (pa etiketa të dukshme), "Më mbaj mend" + "Ke harruar fjalëkalimin?" në një rresht, "Hyr" 54 px,
     poshtë "Krijo llogari"/"Kam llogari" (po ata butona #pkTabKrijo/#pkTabHyr, testet e vjetra punojnë) + "Hyr si vizitor" krah për krah
     ("Vazhdo provën" kur prova ekziston); "Privatësia · Kushtet" në fund. Krejt 24 px nga të dy anët.
   - Web: vetëm index.html (`#porta.porta-tel`); pc.html s'ndryshoi. Zoom .9 i "Normale" kompensohet (zoom 1.1111 te porta) që
     madhësitë të jenë si te dizajni. Testi `teste/v367.js`; vizitor-test përshtatur ("Vazhdo provën" te telefoni). S'është testuar në pajisje.
   - Regresioni (v366+v367 bashkë, 202 teste): pas rregullimeve krejt OK. U gjetën: `inset:` te mozaiku (TV-ja s'e njeh, v319-tv) →
     top/right/bottom/left; `VERSIONI_FJALORIT` te perkthimi.js duhet rritur bashkë me perkthimi-en.js (v363); "krejt ekranin" → "tërë
     ekranin" (v281); v314/v324 pranojnë logon 269 px dhe sfondin #0b0d10 të hyrjes së re. Kontejneri u rinis dy herë gjatë regresionit
     (procesi në sfond ndalet kur biseda mbetet pa punë): rri në kthesë me pritje 10-minutëshe derisa të mbarojë.
0000000. **v366 (1.77.0, telefoni web) + Worker: Ballina, Gjuha, "Kërko gjithçka", llojet e njoftimeve si te aplikacioni (28.11.2026)**.
   Pronari (foto e stoku.site në telefon): "ndryshimet qe i kemi bo te appi per playstore si ke bo ne stoku.site qe me kliku nsecilen e
   met qit ku ke kliku plus ato ndjatht met kuqe edhe te njoftimet sjon opsionet".
   - app-tel.js Ballina: `blKarta(…, null, …)` pa "Hape"/"Krejt"; `blTreNumra` x[3] = prekja e numrit; `blHapAfatet({filtri|muaji})`
     vendos `afFiltri`/`afMuaji` (Të skaduara/Pa datë → skaduar, Skadojnë së shpejti → afer, karta → aktive, shtylla → muaji);
     Ora → Cilësimet → Ora. CSS `.bl-num-prek` (index.html).
   - Cilësimet: rreshti `#tabGjuha` + faqja `data-faqe="gjuha"` (segGjuha u zhvendos nga Pamja); `#blKerko` "Kërko gjithçka";
     kërkimi i Cilësimeve me `FJALET_CIL` për çdo faqe (shqip + Gjuha.t).
   - Llojet e njoftimeve (web): `LLOJET_NJ` te app-tel.js, `#njLlojet` te faqja Njoftimet; zgjedhja te localStorage
     "stoku:njoftimet:fikur" → `aktivizoPush(true)` → ekipa.js e shkruan te grupet/{g}/push/{id} si `fikur` (pajisjaPushOk lejon fusha
     të reja, s'u prekën rregullat). Worker: `llojiINjoftimit(ng)` + `llojiIFikur(a, ng)` te `dergoPush` (s'dërgon; ditor/fjalekalimi
     kurrë). Filtrimi te serveri, jo te sw.js: shfletuesi (sidomos iPhone) e ndëshkon push-in që s'shfaq njoftim. Testi wp/llojet-prova.mjs.
   - PC s'u prek (s'ka Ballinë; Gjuha mbetet te Pamja e PC-së). Testi `teste/v366.js`; v327/v365 u përshtatën. S'është testuar në pajisje.
   - Faqja e hyrjes: pronarit iu dërguan 5 dizajne (artifact "Stoku hyrja: 5 ide"); pritet zgjedhja, pastaj Android + web njësoj.

0000000. **v365 (1.76.10) + Android Hyrja 127 (28.11.2026): Malli pa afatet**. Pronari (foto e Mallit, Android): "te malli o qajo e
   rrethekumja spo besoj qe duhet me kon qit tjeter qka heke ato te afateve". Te karta e numrave të Mallit "Të skaduara" (tel web,
   Android) dhe KPI "Të skaduara në raft" (PC, #kpiRrjeti) → "Copë gjithsej" (shuma e sasive > 0; en "Total pieces"); s'varet më nga
   leja "Afatet". lejet-e2e-v231.js: 'Folderat|Sasi 0|Copë gjithsej'. PC: KPI-ja "Të skaduara në raft" te faqja e Afateve (rreshti
   ~4938) mbeti. Testi `teste/v365.js`. S'është testuar në pajisje.

0000000. **URGJENT: stoku.site s'lidhej me serverin (28.11.2026)**. Pronari (foto, Chrome te telefoni): "S'u lidh me serverin...
   Qka sbojka more ne stoku.site ntelefon?". Shkaku: te PR #362 (27.11) `_config.yml` mori `exclude: [..., "firebase"]` për dosjen
   firebase/, por Jekyll përjashton çdo skedar që NIS me atë emër: `firebase-tel.js` dhe `firebase-pc.js` dhanë 404 (faqja pa Firebase,
   hyrja s'punonte; kush kishte cache-in e vjetër të service worker-it s'e vuri re). Ndreqja: përjashtohen vetëm
   `firebase/rregullat-publiko.py` dhe `firebase/publiko-automatikisht.txt`. Testi i ri `teste/pages-config.js` (në regresion)
   kontrollon që asnjë skedar i faqes (SHELL i sw.js, skriptet e HTML-ve, skedarët e rrënjës) s'përputhet me exclude (edhe sipas
   "fillon me"). RREGULL: mos shto emra të shkurtër te exclude; shkruaj rrugën e plotë të skedarit.

0000000. **Android Hyrja 126 + Worker "nl" (28.11.2026): llojet e njoftimeve, "Kërko gjithçka", dritarja e njoftimeve, shkronjat**.
   Pronari (foto nga 0.1.380): "shto opsionet per krejta llojet e njoftimeve qe mun stoku mi qu ... me mujt ti me selektu se qka po do
   met njoftu e qka jo"; "rregulloje qat problem me shkronjat qoshin e majt posht"; "kerko kudo ... e len thjesht kerko gjithqka ...
   anglisht search everything ... me mujt me lyp qaty edhe settings e krejta"; "kur po i pranon njoftimet e detyrushme faqja ... rrin
   dikun 5 sekonda".
   - Njoftimet.kt: `LLOJET` (ditor e fjalekalimi të detyrueshëm; kerkesa, heqje, afate, admini, grupi me çelës, pref "njoftimi_<k>",
     parazgjedhur po), `llojiINjoftimit(nl, tag, lloji, titulli)`; FcmSherbimi s'e shfaq llojin e fikur (ora i merr nga telefoni).
     Cilësimet → Njoftimet → "Llojet e njoftimeve". Grupi.kt: afati i kthyer vendor vetëm kur "afate" lejohet.
   - Worker stoku-push.js: çdo push ka `nl` (lloji i dokumentit: kerkese-heqje/kerkese-kryer, hequr, heqje-*, afat-*, admin-afat,
     lajmerim, admin-i-ri, ftese, kerkese-grupi, fjalekalimi, ditor); `nl` futet te data e FCM. Pa `nl` (Worker i vjetër): sipas
     tag-ut (ek-kerkese-, ek-ft-, ek-kr-, stoku-ditor), njoftimet e grupit dalin gjithmonë.
   - Ballina: "Kërko gjithçka" ("Search everything"); kërkimi i Cilësimeve me fjalë për çdo faqe (tema, gjuha, PDA, kamera, njoftimi
     ditor, ora, harta, renditja, fjalëkalimi, pajisjet…), shqip dhe anglisht (Gjuha.t). TreNumra/grafiku pa `clip` (priste shkronjat
     majtas poshtë, gabim i Hyrjes 124).
   - NjoftimetUI: dritarja e detyrueshme mbyllet sapo leja jepet (më parë priste 8 s për kontrollin e njoftimit ditor).
   - Përkthimi: "✓ Serveri punon. Njoftimi i radhës: nesër në 08:00." (model i ri; "nesër në" dilte shqip).
   Vetëm Android (+ Worker); web-i s'u prek. S'është testuar në pajisje.

0000000. **v364 (1.76.9) + Android Hyrja 125 (28.11.2026): data e pasaktë, sugjerimet e furnizuesit, "Kontrollo fletën"**. Pronari
   (foto nga 0.1.380): "Kshyre nalt ngjyren e status barit. Edhe butonat posht ... jan gjysa e butonave nen ekran"; "nese shkrun dat
   tpasakt ... nuk te thot hiq qe so mir cili muj i ka 33 dit"; "hiqe mbyll kur i fshin krejt shkronjat mu mshel vet ... mos e le me ra
   ner tastier"; "Kshyre mos osht ky prb edhe ne faqe te pc ose tel".
   - `gabimiIDates(v)` te afatet.js = `Afatet.gabimiIDates` (logjika, fikstura "gabimiDates" + AfatetTest): "Dita duhet të jetë nga 1
     deri 31." / "Muaji ... 1 deri 12." / "Viti shkruhet me 2 shifra (26) ose me 4 (2026)." / "Ky muaj ka vetëm N ditë." / "Kjo datë
     s'ekziston." / "Shkruaje datën si DD-MM-VV…"; '' kur është në rregull ose gjysmë e shkruar. Del me të kuqe nën fushë (tel
     #afatDataHint.gabim, PC #afdGabim, Android Text n.exp) dhe te rreshtat e "Kontrollo fletën" (tel/PC/Android); edhe mesazhi i Ruaj.
   - Sugjerimet e furnizuesit (web tel `sugjerimetEFurnizuesit`, Android `SugjerimetEFurnizuesit`): pa "Mbyll" (u hoq edhe CSS
     .sugj-mbyll), vetëm kur ka shkronja (zbrazja e fushës e mbyll), më së shumti 5, s'del kur emri është i saktë dhe i vetëm;
     Android: mbyllet kur fusha humb fokusin; te Produktet (RegjistriUI) lista u kalua MBI fushë. PC: <datalist> i shfletuesit (pa "Mbyll").
     v252.js u përshtat (pa "Mbyll"; Escape; zbrazja e mbyll; data 33-05-26 dhe 31-04-27).
   - Android FletaEkrani: Dialog-u (decorFitsSystemWindows=false) s'i merrte hapësirat e sistemit: tani dritarja e dialogut me shirita
     të tejdukshëm + ngjyrat e temës (DialogWindowProvider), hapësirat = systemBars ∪ ato të dritares së aktivitetit; shiriti i
     butonave e merr hapësirën poshtë brenda sfondit të vet.
   - Pronari: "Edhe per playstore version e bon veq. Jo te apk": kodi është i përbashkët; publikimi në main e ngarkon te Play (edhe
     Release-i i APK-së del vetë nga workflow-i; s'u ndryshua). Regresioni u nis me Google të bllokuar (HTTPS_PROXY=127.0.0.1:9), shih v363.
   Testi `teste/v364.js`. S'është testuar në pajisje.

0000000. **Android (Hyrja 124, 28.11.2026): Ballina pa "Hape"/"Krejt", Gjuha te Cilësimet, "Kontrollo te Google Play"**. Pronari (me foto
   të 0.1.378): "qato qe i kam rretheku nuk e kryjn funksionin qe shkrun. Heki krejt edhe bone kur e prek ne widget me dal qaty ku jan
   qato info"; "heke gjuhen prej pamja, qite gjuha te cilesimet edhe aty me kon nveti"; "ceke qe me kontrollu ne playstore per perditsim".
   - BallinaEkrani.kt: `PjesaEBallines` pa lidhje; karta hap Afatet me `veprimiIAfateve` "filtri:aktive" (më parë hapAfatin(null) e
     linte filtrin/kërkimin e mbetur, ndaj "Hape" dukej sikur s'bën gjë). Numrat: Të skaduara/Pa datë → "filtri:skaduar", Skadojnë së
     shpejti → "filtri:afer"; shtylla e grafikut → "muaji:VVVV-MM"; furnizuesi → "kerko:emri"; Malli → tabi Malli; Ora → Cilësimet → Ora.
     AfatetEkrani.kt i pranon "filtri:" dhe "muaji:".
   - CilesimetEkrani.kt: rreshti "Gjuha" (Ik.Gjuha, globi) pas Pamjes, faqja "gjuha" (ZgjedhjaEGjuhes); hiqet nga Pamja; kërkimi kudo
     e gjen "Gjuha". PamjetTest: cilesimetGjuha + pa "Krejt"/"Open"/"All" te Ballina anglisht.
   - Versioni play: butoni "Kontrollo te Google Play" (BuildConfig.PLAY), toast "Duke kontrolluar te Google Play…" / "Ke versionin më
     të ri nga Google Play"; logjika (Play in-app update IMMEDIATE, ose faqja e Play Store) s'ndryshoi. Versioni github: si më parë.
   - Vetëm Android (web-i s'u prek: Ballina e web-it ka ende "Hape"; perkthimi-en.js mori vetëm 7 fjalë të reja të Android-it).
   S'është testuar në pajisje.

0000000. **v363 (1.76.8): anglishtja e telefonit, orës dhe web-it (28.11.2026)**. Pronari: "Appin e telefonit edhe ores qe jan per
   playstore ... e kontrollon per drejtshkrim ne anglisht ... nese ka hala fjal shqip ... edhe i publikon meniher dyjat nplay console".
   U lexuan krejt 1479 tekstet e Android-it + orës në anglisht. Gjetjet (krejt te `perkthimi/en.json`, i njëjti fjalor për web/tel/orë):
   - Aktiviteti i grupit: subjekti ("Ti" → "You") përkthehet veç nga teksti (Compose AnnotatedString / `<b>` te web-i), prandaj
     "e hoqe nga rafti" etj. tani janë PA "you" ("You removed it…", jo "You you removed it…"). Kur janë bashkë në një rresht (Ballina,
     app-tel 4831, app-pc 968) i kap modeli `^([^·]+?) (shtove .+|…|e fshiu: .+|…)$` → "@1 @2". Modele për çdo `cfare` të
     GrupiLogjika.tekstiNgjarjes / ekipa.js (e fshiu/ndryshoi/kërkoi/shtoi N afate/pranuar nga/për X/mbetet në raft · …).
   - Njoftimet e Worker-it: "s'e pranoi (brenda 10 ditëve) afatin: X. E ke te lista jote." → "…It's back in your list.",
     "e N të tjera)"/"e 1 tjetër)" → "and N more)", fallback-u "produkt" → "product".
   - RREGULL: emrat e produkteve te modelet merren me `$` (jo `@`): me `@` "Kos 500g" (produkt shembull i vizitorit te fjalori)
     do të bëhej "Yogurt 500g" edhe te njoftimet e vërteta. Vetëm pjesa pas " · " (data, copët, koha) përkthehet (`@`).
   - Pyetjet: fshirja e folderit, rikthimi nga cloud, eksporti, bashkimi i furnizuesve, marketi ekzistues, "Do të fshihet…".
   - US English: "Forgot password", "Expiry dates and group requests", "Existing", "guest" (jo "visitor").
   Regresioni (28.11.2026, 00:xx): v323/v327/v329/v331 dështuan njësoj edhe me kodin e v362: rrjeti i kontejnerit tani e lejon
   www.gstatic.com, ndaj Firebase-i i vërtetë ngarkohet, e zëvendëson `__stokuCloud` e rremë dhe hap portën e hyrjes. Me Google të
   bllokuar (`HTTPS_PROXY=http://127.0.0.1:9 NO_PROXY=127.0.0.1,localhost node vNNN.js`) kalojnë të katërt. S'është gabim i kodit.
   Testi `teste/v363.js` (44 raste). TeRejat.kt Hyrja 123 + `ora/play-te-rejat.txt` (Play "What's new"). S'është testuar në pajisje.

0000000. **Rregullat e Firebase-it nga GitHub (28.11.2026)**. Pronari: "Qysh me mujt edhe firebase me lidh?" Pa connector Firebase: pronari i
   dha service account-it `stoku-play@stoku-appi` (Workload Identity, si Play) rolin IAM **Firebase Rules Admin** (vetëm rregullat, pa të
   dhëna). `.github/workflows/firebase-rregullat.yml` (push te main kur ndryshon SHENIME.md / rregullat.js / firebase/, ose me dorë):
   `node teste/emu/rregullat.js` → `firebase/rregullat-publiko.py` (API firebaserules v1: lexon releases/cloud.firestore, krahason; publiko
   = POST rulesets + PATCH release + kontroll live = repo). Fillimisht `firebase/publiko-automatikisht.txt` = "jo" (vetëm krahasim);
   pasi të shihet që live = SHENIME, bëhet "po". `firebase/` s'publikohet në stoku.site (`_config.yml`). Krahasimi i parë (run 1):
   live = repo, 22 595 shkronja (ruleset i 21.11.2026) → `publiko-automatikisht.txt` = "po": tani çdo ndryshim i bllokut te SHENIME
   publikohet vetë pas bashkimit në main (pas testeve te teste/emu), pa e kopjuar pronari me dorë.

0000000. **Cloudflare me lidhje të plotë (27.11.2026)**. Pronari lidhi "Cloudflare API" (mcp.cloudflare.com, full access). Kontrolli vetëm
   me lexim: llogaria 1, zona stoku.site, Worker-at `stoku-push` dhe `stoku-afatet` live = IDENTIKË bajt për bajt me `worker/*.js`
   (sha256 e pjesës `worker.js` te `GET /accounts/{id}/workers/scripts/{emri}/content/v2`, përgjigje multipart); rregulla "Siguria"
   (`/zones/{id}/rulesets/phases/http_response_headers_transform/entrypoint`) e ndezur, CSP = `CSP_CLOUDFLARE` (sha256 e njëjtë).
   Tani Worker-at dhe CSP-në i përditëson Claude (pas testeve), jo më pronari me dorë; Firebase-i ende jo (pa lidhje).

0000000. **Ora play: R8 (27.11.2026, pa version web-i)**. Play Console (foto, ora 1.0.89): "DEX code optimization is below our threshold ...
   Obfuscation (1%) ... Fix by Feb 2027" + "critical note" te androidx.wear.tiles 1.4.0 dhe protolayout-proto 1.2.0. Ora s'kishte fare R8.
   Tani (`ora/app/build.gradle.kts`, si telefoni): release `isMinifyEnabled` + `isShrinkResources`, `proguard-rules.pro` (i përbashkët),
   `proguard-play.pro` (R8 i plotë) dhe `proguard-github.pro` (-dontshrink/-dontoptimize/-dontobfuscate: APK-ja e GitHub-it si më parë).
   tiles 1.4.0 → 1.5.0, protolayout 1.2.0 → 1.3.0. `aab.sh` e ndal AAB-në nëse R8 riemërton klasat e manifestit (tile, komplikacioni).
   Pas publikimit: provo në orë listën, kërkimin, tile-in dhe komplikacionin (R8 s'provohet dot këtu pa orë).

0000000. **Kontrolli i versioneve Play, telefoni + ora (27.11.2026, pa version web-i)**. Pronari: "versionet playstore te dyjat 100%
   kontrolloj per bugs ... edhe tel edhe te ores". U kontrolluan AAB-të e publikuara (telefoni 371, ora 95): manifesti (paketa
   app.stoku.android, lejet, uses-feature, komponentët, pa REQUEST_INSTALL_PACKAGES), simbolet native, 16 KB, mapping-u i R8-it (asnjë
   nga 80 klasat e manifestit s'është riemërtuar), kodi play (PerditesimiPlay, Perditesimi stub, pa GitHub/APK te kodi i përbashkët).
   Gabimet e gjetura (vetëm ora play): (1) versionCode i Play-it është 1 000 000 + numri: Cilësimet shkruanin "1.0.1000095" dhe Worker-i
   (`numerOres` < 100 000) e hidhte, telefoni/web-i tregonin "Versioni në orë: –" → `Api.versioni()` = versionCode % 1 000 000;
   (2) "Kontrollo për përditësim" hapte Play Store dhe njëkohësisht shkruante "Ke versionin më të ri ✓" pa kontrolluar → versioni play
   (`Perditesimi.NGA_PLAY`): "Përditësimet · Hap Google Play", pa atë mesazh. CI: `.github/apk/aab.sh` ndal AAB-në kur R8 riemërton
   ndonjë klasë të manifestit (lexon manifestin protobuf pa bundletool).
   Pastaj (pronari: "bone edhe release notes me i shkru sakt se ... nuk pat kurgjo sa e bona update ne 371 ... po boni qato qka tha"):
   (a) **Shënimet "What's new" te Play** (më parë bosh): `.github/apk/shenimet-play.py` → `whatsnew/whatsnew-en-US` (gjuha bazë e
   listimit është en-US; ≤ 500 shkronja): telefoni nga 3 hyrjet e fundit të `TeRejat.kt` të përkthyera me `perkthimi/en.json`, ora nga
   paragrafi i parë i `ora/play-te-rejat.txt` (anglisht: SHKRUAJE kur ndryshon ora). `whatsNewDirectory: whatsnew` te të dy hapat e
   ngarkimit (completed + draft). (b) **Ora anglisht**: `ora/.../Gjuha.kt` (Gjuha + `Text` që përkthen + kopja e motorit `Perkthyesi`
   me org.json), fjalori te `ora/app/src/main/assets/en.json` (e shkruan `perkthimi-gjenero.py`), `perkthimi-nxirr.py krejt` lexon edhe
   orën; play nis anglisht, github shqip; Cilësimet e orës → "Gjuha"; pllaka dhe komplikacioni përkthehen (`Gjuha.nis` te StokuOraApp).
   Test CI: `PerkthimiOraTest` (ora = web, rastet e telefonit). (c) Telefoni (play): te Cilësimet → Ora e dorës "Instaloje Stoku në orë
   nga Google Play". Android Hyrja 122.

0000000. **v362 (27.11.2026): PËRDITËSIMI PA RINDEZJE TË KOTË + EKRANI I PËRDITËSIMIT**. Pronari: "kur ruhet cache, edhe hyn prap mas
   ni kohe ... logoja e gjithqka fillon qysh ka pas mbet tana mas refreshit ... bohet komplet refresh ... me bo njo kishe osht tu u
   mush ose loading". Shkaku: faqja hapet nga interneti (sw.js network-first për index/pc.html) pra është TASHMË versioni i ri, por
   service worker-i i ri instalohej pas `load` dhe `controllerchange` e rindizte prapë faqen pas disa sekondash. Tani (app-tel.js,
   app-pc.js): te `controllerchange` krahasohet `StokuVersioni.v` me cache-in e SW-së së re (`caches.keys()` → `stoku-vNN`; të
   vjetrat fshihen te activate): faqja e re → pa rindezje. KUJDES: `CACHE` te sw.js dhe `v` te versioni.js duhet të jenë gjithmonë i
   njëjti numër (teste/v362.js e kontrollon). Kur rindezja duhet vërtet (faqja e hapur para publikimit), del ekrani i përditësimit
   (`html.stk-perditesim`: logoja `logo/stoku-icon.svg` (tani te SHELL) + rrethi, CSS te index/pc.html) para rindezjes dhe, me
   `sessionStorage['stoku:perditesimi']`, edhe pas saj (fillimi-*.js) derisa `load` + 0,5 s, pastaj zbehet (siguria 8 s). Kthimi te
   Stoku i hapur > 1 min kur ka dalë versioni i ri: ekrani del te `updatefound` (20 s siguria). fillimi-tel.js s'e merr shenjën kur
   kalon te pc.html (adresa e PC-së është "/", rifreskimi kalon nga index.html). Test: `teste/v362.js` (kopje e faqes në dosje të
   përkohshme, "publikimi" = rritet CACHE + v; tel + PC).

0000000. **Google Play automatikisht (27.11.2026, pa version web-i)**. Pronari: "kur boj updates me i qit automatikisht" (AAB-të te Play
   pa i ngarku me dorë). Punët `release` të `vendas-apk.yml` dhe `ora-apk.yml`: "Hyrja te Google" (`google-github-actions/auth@v2`,
   Workload Identity, PA çelës JSON) + "Google Play" (`r0adkll/upload-google-play@v1`, paketa `app.stoku.android`). Track-u nga ndryshorja
   `PLAY_TRACK` (pa të `internal`; ora `wear:` + i njëjti). Provohet `completed`, e nëse dështon (aplikacioni draft) si `draft`. Krejt
   hapat `continue-on-error`. Konfigurimi te Google Cloud/Play Console (pool `github`/provider `stoku`, service account `stoku-play`
   pa çelës, i ftuar te Play Console vetëm për Stoku me lejet e release) dhe tabela "Ku është konfiguruar krejt": `vendas/PLAY.md` →
   "Përditësimet e mëvonshme". U provua: run 369 (telefoni) dhe 95 (ora) u ngarkuan me sukses te Internal testing. S'ka çelës
   JSON dhe s'duhet: mos e kërko dhe mos e krijo.

0000000. **v361 / Android Hyrja 121 (26.11.2026): RUAJTJA NË CLOUD PROVOHET VETË SËRISH**. Pronari: "Edhe kontrollo stoku.site
   faqen 100% pas qdo ndryshimi me u rujt qdo sen ne cloud, gjithashtu edhe ne appet". Kontrolli: sinkronizimi kryesor (dyqane/{uid},
   afatet/malli/folderat) kishte tashmë riprovim çdo 15 s (web tel `kryeSinkronizimin`, PC `sink.riprovo`, Android `Sinkronizimi.kt`)
   dhe radha e aktivitetit/njoftimeve (`shtoNeRadhe`) ruhet te localStorage derisa serveri ta pranojë. Pa riprovim (vetëm me
   ndryshimin e radhës) ishin: web `ekipa.js` regjistri (administratori + pritja e të tjerëve), kujtesa e grupit, `publikoTani`
   (afatet për kolegët), `publikoMallinTani`; Android `Regjistri.kt` kujtesa e grupit + pritja, `Grupi.kt` publikoTani/publikoMallin.
   Tani të gjitha: `pritjaERiprovimit(n)` = 15 s, 30 s, 1 min, ... deri 10 min (gabimi "leje" s'riprovohet, si më parë). Web-i si
   Android-i (PR #355): dëgjimi i regjistrit që dështon riprovohet pas 1 min (`degjoRegjistrinTani`), administratori dërgon edhe
   pa regjistrin (`mundDergimin`), dërgimi që po punon s'ndërpritet (`dukeDerguar` + `serish`). Firestore Android i mban vetë
   shkrimet e papranuara edhe pas rinisjes; web-i jo gjithmonë, prandaj riprovimi aty ka më shumë rëndësi. Test: `teste/v361.js`
   (shkrimi te kujtesa/* dështon një herë → produkti arrin vetë në cloud pas ~18 s, pa ndryshim tjetër).

0000000. **Android: "Produktet e reja" që s'arrinin në cloud (26.11.2026, pa version web-i)**. Pronari (foto e "Produktet e reja"):
   "Gjeje pse pas kontrolles nuk i rujti ne cloud edhe pse i hina ruaj". `vendas/Regjistri.kt` kishte dy dobësi: (1) kur leximi i
   `kujtesa/*` dështonte një herë (pa internet, token, etj.), dëgjimi s'nisej më deri në rihapje dhe `planifikoRegjistrin` priste
   `regjGati`, pra ruajtjet e administratorit s'dërgoheshin FARE; (2) kur `set` te `kujtesa/pX` dështonte, provohej vetëm me ndryshimin
   e radhës, pa asnjë njoftim. Tani: leximi provohet sërish pas 1 min (`degjoRegjistrin`); administratori dërgon edhe pa regjistrin
   (të tjerët e presin si më parë); dështimi → riprovim vetë 15 s, 30 s, ... deri 10 min + Toast me arsyen (kodi i Firebase-it); te
   "Produktet e reja" / "Produktet" administratori sheh "N produkte të kontrolluara s'kanë arritur ende në cloud", "Arsyeja: ..." dhe
   "Provo tani" (`Regjistri.provoTani`). Dërgimi që po punon s'ndërpritet më nga një ndryshim i ri (`dukeDerguar`), ndërprerja nga
   ndërrimi i llogarisë s'numërohet si dështim. Në hapje, `perDergim` i ridërgon vetë të kontrolluarat e mëparshme që s'kishin arritur.
   Arsyeja e saktë te telefoni i pronarit s'dihet pa pajisjen: tani del në ekran (nëse përsëritet, kërkoja tekstin "Arsyeja").
   Tekstet e reja edhe anglisht (`perkthimi/en.json`, rigjeneruar edhe `perkthimi-en.js` pa rritur VERSIONI_FJALORIT: web-i s'i përdor
   ende, i merr me versionin e radhës). Test: `teste/regjistri-dergimi-android.js`. Web-i (`ekipa.js` planifikoRegjistrin) ka ende të
   njëjtën sjellje (provohet me ndryshimin e radhës); s'u ndryshua këtu.

0000000. **Ora në Google Play (26.11.2026, pa version web-i)**. Pronari: "Krejt 100% identik ... sikur ne github ... e qesmi bashk me telefon".
   `ora/app/build.gradle.kts`: flavors **github** (si deri tani: `site.stoku.ora`, APK, vetë-përditësimi) dhe **play** (`app.stoku.android`,
   versionCode 1 000 000 + numri). `Perditesimi.kt` → `src/github/`; `src/play/Perditesimi.kt` pa GitHub/APK (Cilësimet → "Kontrollo për
   përditësim" hap Play Store). REQUEST_INSTALL_PACKAGES vetëm te `src/github/AndroidManifest.xml`. `ora-apk.yml`: `assembleGithubRelease`
   (rruga e re e APK-së) + `bundlePlayRelease` → `aab.sh` (i njëjti upload key si telefoni) → `stoku-ora-play-NN.aab` te Release `ora-vNN`.
   `aab.sh`: simbolet native kërkohen vetëm kur ka `.so`; 16 KB edhe për x86_64. Pa R8 te ora (si github). Udhëzimi: PLAY.md → "Ora".
   Pamjet e orës për Play (pronari: "pamjet sja ke bo ores"): `ora/app/src/test/.../PamjetOraTest.kt` (Robolectric, `w227dp-h283dp-round-xhdpi`
   = 454 x 454 pas shiritave), puna `pamjet` te `ora-apk.yml` (blob-e si te vendas); ruajtur te `vendas/play/pamjet-ora/`.

0000000. **v360 / Android Hyrja 120 (25.11.2026): KONTROLLI I VERSIONIT PLAY**. Pronari: "Kontrolloje versionin .aab qe osht per playstore
   per bugs 100% jepe edhe rregulloje qdo problem qe e ka". Gjetjet dhe rregullimet:
   - **Vetë-përditësimi jashtë AAB-së**: `Perditesimi.kt` (GitHub Releases, shkarkimi i APK-së, instaluesi, MANAGE_UNKNOWN_APP_SOURCES) u
     zhvendos te `vendas/app/src/github/`; `src/play/.../Perditesimi.kt` ka të njëjtin API, vetëm `PerditesimiPlay.kontrollo` (rregullat e Play-it
     ndalojnë kodin që instalon aplikacione jashtë Play-it edhe kur s'thirret). AAB 338 i kishte të treja vargjet; `aab.sh` tani e ndal CI-në.
   - **16 KB**: `libimage_processing_util_jni.so` (CameraX 1.3.4) kishte segmente 4 KB në arm64: Play s'e pranon. CameraX → 1.4.2 (16 KB);
     `aab.sh` kontrollon krejt `.so` arm64 (python, ELF p_align ≥ 16384). armeabi-v7a s'kërkohet.
   - **Privatësia te hyrja** (Porta.kt): "Privatësia · Kushtet e përdorimit" poshtë portës, sipas gjuhës (Play: politika brenda aplikacionit).
   - **Anglishtja e teksteve të përbëra**: skripti i kontrollit (vargjet me `+` dhe `$` te Kotlin, të provuara me perkthimi.js) gjeti ~50 tekste
     gjysmë shqip ("3 folders dhe 45 products u fshinë…", "Delete llogarinë (5)" te fshirja e llogarisë, rivendosja e fjalëkalimit, Grupi,
     marketet). U shtuan 58 modele te `perkthimi/en.json` (në krye; `^(.+) \((\d+)\)$` → "@1 ($2)" i pari). Modelet e përgjithshme
     ("^nga …", "^Afatet e …", "^dërgoi …") pranojnë vetëm emra përdoruesish [a-z0-9_.-] (përndryshe e prishnin "Afatet e produkteve…").
     Krahasimi me 7743 rastet e fiksturës: vetëm përmirësime.
   - **Folderat e parazgjedhur dhe të dhënat e vizitorit** (Ushqimore, Pije, Higjiene, Kos 500g…) hoqën nga "injoro": në anglisht Groceries,
     Drinks… (pronari: përkthehet krejt përveç produkteve që i emëron vetë përdoruesi). PamjetTest.anglisht klikon "Drinks".
   - Firebase: çelësi është i njëjtë për web-in dhe Android-in, prandaj s'është i kufizuar sipas aplikacioneve: paketa e re s'do asgjë.
   - Pa ndryshim, për pronarin: `KohaKosoves` (v282) e vendos orën e Kosovës edhe për përdoruesit e Play jashtë Kosovës.
   Testi `teste/v360.js`.
   **Pas v360 (pronari, foto e Play Console 25.11.2026: "DEX code optimization ... Obfuscation 1%", afati shkurt 2027)**: R8 i ndezur
   për `release` (APK github + AAB play), `vendas/app/proguard-rules.pro`: `-keep class site.stoku.** { *; }` (kodi ynë i paprekur), libraritë
   ngjishen/fshihen me rregullat e veta. AAB 25,3 → 21,7 MB. Mapping-u shkon vetë brenda AAB-së (Play s'kërkon më "deobfuscation file").
   S'është provuar në telefon: nëse diçka mbyllet, ekrani i rrëzimit e tregon arsyen (shto rregull -keep për atë librari).
   Pas raportit të Play Console për 347 (Optimization 52%, Obfuscation 53%, Shrinking 52%, pa Resource Shrinking; pronari: "rregulloj 100%
   veq per appin play"): **play** = R8 i plotë pa përjashtime (`proguard-play.pro` bosh), `isShrinkResources = true`,
   `android.r8.optimizedResourceShrinking=true` (gradle.properties); **github** = `proguard-github.pro` (-dontshrink -dontoptimize
   -dontobfuscate + keep site.stoku), APK si para R8-it. `-dontwarn com.squareup.okhttp.**` (gRPC i Firestore-it). AAB 20,9 MB.
   Ekrani i rrëzimit merr 10 rreshtat e parë (te play emrat e klasave janë të riemërtuar). Stoku s'përdor reflection.
   Simbolet native (Play: "you've not uploaded debug symbols"): `debugSymbolLevel = "SYMBOL_TABLE"` s'nxjerr asgjë (libraritë nga Maven vijnë
   të zhveshura), prandaj `aab.sh` i fut vetë `.so`-të (tabelat .dynsym) si `BUNDLE-METADATA/com.android.tools.build.debugsymbols/<abi>/<lib>.so.sym`
   para nënshkrimit (s'shkojnë në telefon). **Gabim i rregulluar te aab.sh**: `unzip | grep -q` me `set -o pipefail` (grep e mbyll tubin herët
   → SIGPIPE → rezultati "s'u gjet" edhe kur gjendej): kontrolli i REQUEST_INSTALL_PACKAGES dhe ai i kodit të vetë-përditësimit s'kapnin
   asgjë. Tani shkruhen në skedarë (manifest.bin, dex.bin, lista.txt) dhe kontrollohen me grep; u provua me AAB 338 (e kap).
   **Rrëzimi i kamerës te versioni play 0.1.347** (pronari, foto: Malli dhe Afatet, sa hapet kamera): NullPointerException te
   `KameraPamja` (BarcodeScanning.getClient). Me "mapping"-un e AAB-së 347: `qn4` = ML Kit `barcode.internal.zzg`, `ao4` = `zzi`:
   MlKitContext.get(zzg) → null pasi R8 (full mode) e optimizoi ML Kit-in. `proguard-play.pro`: `-keep` për `com.google.mlkit.**`,
   `com.google.android.gms.internal.mlkit_*`, `com.google.android.gms.vision.**`, `com.google.firebase.components.**`. `aab.sh` e ndal CI-në
   nëse "mapping"-u tregon ML Kit të riemërtuar (354 do të kapej). Mapping-u: `unzip -p AAB BUNDLE-METADATA/com.android.tools.build.obfuscation/proguard.map`.
   Paralajmërimi "16 KB" te Play Console ishte për 338; 345 e ka në rregull. Ikona e Play Store (e errët mbi temën e errët): 5 propozime u
   dërguan (e bardhë, blu, e gjelbër, gradient blu, e errët me unazë të gjelbër); pronari zgjedh dhe e ngarkon te Store listing.

0000000. **v359 / Android Hyrja 119 (24.11.2026): "TODAY" NË NJË RRESHT + PLAY CONSOLE**. Pronari: "krejta kryj edhe qoma apet play.md
   nese ka nevoj tja qes lokal chatit". Te pamjet anglisht të Play-it (PlayTest) "Today" në kutinë e ditëve (52 dp/px) ndahej "Toda / y".
   Android `KutiaEDiteve` (AfatetEkrani.kt): 14 sp, një rresht kur `Gjuha.en` dhe "Sot"; web app-tel.js `sb-days__big--sot` + CSS
   `.sb[lang="en"] .sb-days__big--sot` (14px, nowrap; `<html class="sb">`, prandaj jo `html[lang] .sb`). Shqip "Sot" mbetet 19.
   Testi `teste/v359.js`. PLAY.md: Firebase s'do asgjë (REST pa paketë/SHA-1), publikimi Internal → Closed (12 testues, 14 ditë) →
   Production, përgjigjet e App content (Content rating, App access, Data safety...), versionet github/play janë aplikacione të ndara,
   pamjet anglisht `vendas/play/pamjet-en/` (9:16, anët e mbushura; Play s'pranon më shumë se 2:1, Robolectric jep 780x1688).
   Gjendja te Play Console (pronari, 24.11.2026): App content, Store listing dhe Store settings të kryera; Internal testing 0.1.335 draft;
   Closed testing pa nisur (duhen 12 testues). teste/v346.js: kufiri Privatësi-Kushte 600 shenja (lidhjet sipas gjuhës).
   Pas v359 (pronari: "Qomi 6 screenshota ne anglisht"): PlayTest ka edhe `pamjetShtese` (folderi, Pamja) dhe `pamjetErret`
   (Ballina, Afatet në temë të errët); pamjet dalin si blob te shënimet e job-it "pamjet" dhe ruhen te `vendas/play/pamjet-en/` (9:16).

0000000. **v358 / Android Hyrja 118 (24.11.2026): PRIVATËSIA DHE KUSHTET NË ANGLISHT**. Pronari: "Boni ne anglisht termet dhe kushtet
   edhe privatesine kur osht appi ne anglisht kto me kon anglisht. Kur osht ne shqip me shkru ne shqip te dyja". Faqet e reja
   `privacy.html` dhe `terms.html` = binjakët anglisht të `privatesia.html` / `kushtet.html` (e njëjta përmbajtje, CSP, stil, #fshirja;
   lidhje "English"/"Shqip" lart djathtas). Kur ndryshon njëra, NDRYSHO edhe tjetrën. Lidhjet sipas gjuhës: porta.js (F_PRIV/F_KUSH),
   app-tel.js + app-pc.js (Cilësimet), Android CilesimetEkrani.kt + Porta.kt (`Gjuha.en`). Play Console: privacy URL
   `https://stoku.site/privacy.html` (PLAY.md). CSP tani në 8 faqe (csp-v238.js i kontrollon). Testi `teste/v358.js`.
   **Paketa e versionit play: `app.stoku.android`** (pronari, 24.11.2026: te Play Console `com.stoku.app` doli "already in use";
   "app.stoku.android e pranoi, boje ate"). Ndryshuar te build.gradle.kts, aab.sh, workflow, PlayTest, v357.js, PLAY.md. Hyrja v357 më
   poshtë që thotë `com.stoku.app` vlen tani për `app.stoku.android`. Pasi të publikohet në Play, s'ndryshon MË KURRË.

0000000. **v357 / Android Hyrja 117 (24.11.2026): VERSIONI PLAY = com.stoku.app, NIS NË ANGLISHT**. Pronari: "Versionit per playstore
   bonja ne com.stoku.app edhe kshyr mos prish naj sen 100% mir bone. Edhe kshyre versionin per playstore 100% qdo cep kontrolloje per
   gabime drejtshkrimore ne anglisht edhe bone anglishten default ne start."
   - `vendas/app/build.gradle.kts`: vetëm flavor-i `play` ka `applicationId = "com.stoku.app"`; github mbetet `site.stoku.vendas`
     (përdoruesit e tanishëm s'preken). Namespace/klasat s'ndryshojnë; paketa merret kudo nga `packageName`/`${applicationId}`
     (FileProvider `.skedaret`, ikonat e jashtme me ComponentName(packageName, "site.stoku.vendas.Ikona…"), lidhja e Play-it).
     MOS e ndrysho më pasi të publikohet në Play. `.github/apk/aab.sh` e kontrollon paketën në AAB.
   - `ui/Gjuha.kt`: pa zgjedhje të ruajtur, versioni play nis në anglisht (`BuildConfig.PLAY`), github në shqip.
   - Anglisht edhe: përshkrimet e TalkBack-ut (mbështjellësi `Icon` te ui/Gjuha.kt + `semantics { contentDescription = Gjuha.t(..) }`),
     Toast-et e Perditesimi/PerditesimiPlay, eksportet Android (Excel: `Xlsx.build(te, tr)`, kolonat/fleta/"Gjithsej"; PDF: `tekst`/
     `gjeresia`/`nxe`; foto: `tekst`/`rreshtat`), njoftimet push të serverit (worker/stoku-push.js futet te perkthimi-nxirr.py;
     Android-i i përkthen me fjalorin), "Çfarë ka të re" (10 hyrjet e fundit të TeRejat.kt kanë anglisht; në anglisht shfaqen
     vetëm hyrjet e përkthyera krejt; perkthimi-nxirr.py i kërkon).
   - Motori (perkthimi.js + Perkthimi.kt, njësoj): pjesët e " · " dhe rreshtat përkthehen krejt (edhe copat/modelet). Modele të reja:
     "Pjesa X nga Y", "Faqja X nga Y", "ora HH:MM", "Krijo N foto", "Ke N ftesa", "N faqe A4", foto/ftesa/kërkesa/rresht.
   - perkthimi-nxirr.py: s'i kalon më fjalët e vetme me shkronja të vogla (p.sh. "muaj", " produkte"); kodi/CSS shkon te "injoro".
   - Drejtshkrimi: u kontrolluan krejt 1032 fjalët anglisht të fjalorit (s'u lejua instalimi i pyspellchecker, u kontrollua me dorë);
     drejtshkrim amerikan (color, center, canceled).
   - Testet: `teste/v357.js`; Android `src/testPlay/.../PlayTest.kt` (CI "Versioni Play (com.stoku.app, anglisht)": paketa, anglishtja
     si parazgjedhje, asnjë tekst shqip në Ballinë/Malli/Afatet/Grupi/Cilësimet dhe faqet e tyre, pamjet `play-en-*.png` për Play Store).
   - PLAY.md: gjuha bazë en-US, tekstet e Store-it në anglisht, Firebase me paketën e re (vetëm nëse çelësi është i kufizuar).

0000000. **v356 / Android Hyrja 116 (22.11.2026): ANGLISHTJA, TEKSTET E HARRUARA**. Pronari (foto e Ballinës në Android në anglisht,
   "Krejt" e rrethuar): "Perveq produkteve qe secili i emeron qysh te dojn, kshyr kunke harru fjale ose fjali pa i perkthy". Shkaku:
   `perkthimi-nxirr.py` merrte vetëm vargjet me ë/ç ose me fjalë shqipe të njohura, prandaj fjalët e vetme si "Krejt", "Aktive", "Mbrapa",
   muajt e shkurtër (DHJ...), emrat e ngjyrave (Mesnata...) mbetën pa përkthim. Tani filtri merr ÇDO varg me ≥ 2 shkronja (web +
   Android main/github/play); çdo varg duhet ose te `fjalet` ose te `injoro` (kod, CSS, të dhëna shembull, emra teknikë). U shtuan
   ~180 përkthime; ditët e javës së kalendarit (Hën Mar Mër...: "Mar"/"Sht" të paqarta) merren direkt në anglisht te app-tel.js,
   app-pc.js, GrupiEkrani.kt; Toast-et e Perditesimi.kt dhe PerditesimiPlay.kt (versioni play) përkthehen. Testi `teste/v356.js`;
   PamjetTest.anglisht: "All" del, "Krejt" jo.

0000000. **v355 / Android Hyrja 115 (22.11.2026): GJUHA ANGLISHT NË PAMJE** (web tel, PC, Android github + play). Pronari: "A munesh
   gjuhen anglisht 100% me ja qit komplet web appit, jo ne kod po veq ne pamje ose ui edhe me majt men mos e harro ... Ne web pc mu kon,
   edhe android app, edhe android app qe o per playstore. Ntjera jo niher". Cilësimet → Pamja → **Gjuha**: Shqip / English (ruhet në
   pajisje: `stoku:gjuha` te web-i, pref `gjuha` te Android-i; ndërrimi e rihap faqen/ekranin).
   - Fjalori i përbashkët `perkthimi/en.json`: `fjalet` (tekst shqip → anglisht), `modelet` (shprehje me numra/data/muaj; "^" = krejt
     teksti, pa "^" = kudo brenda tekstit; `$1` grupi siç është, `@1` grupi i përkthyer), `injoro` (vargje që s'janë tekst i pamjes).
     `python3 teste/perkthimi-gjenero.py` shkruan `perkthimi-en.js` (web) dhe `vendas/app/src/main/assets/en.json` (Android): mos i
     ndrysho me dorë. `python3 teste/perkthimi-nxirr.py krejt` gjen tekstet pa përkthim (duhet 0).
   - Web: `perkthimi.js` (në head, pas `vjeter.js`): MutationObserver që përkthen tekstet + placeholder/title/aria-label/alt; fjalori
     (150 KB) ngarkohet vetëm në anglisht (document.write; `VERSIONI_FJALORIT` = `?v=` te SHELL i sw.js). Rradha: teksti i plotë →
     modelet "^" → pjesët " · " → rreshtat → copat (tekstet ≥ 8 shenja brenda tekstit) + modelet kudo. `data-pa-perkthim` = mos e
     përkthe. Të dhënat e përdoruesit (emrat e produkteve, folderave) s'preken, përveç kur janë saktë një tekst i Stoku-t.
   - Android: `site.stoku.logjika.Perkthyesi` (Perkthimi.kt, binjaku i perkthimi.js; PerkthimiTest me 7110 raste nga
     `node teste/perkthimi-fikstura.js` duhet të japë saktë si web-i) + `ui/Gjuha.kt`: mbështjellësi `Text(...)` (në vend të
     material3.Text, në krejt skedarët) + njoftimet e sistemit. Kur shtohet `import androidx.compose.material3.Text`, teksti s'përkthehet.
   - S'përkthehen ende: PDF/Excel/foto e eksportit (dokumente), "Çfarë ka të re", njoftimet push te shfletuesi, ora.
   - Testi: `teste/v355.js` (zgjedhja, ruajtja, zvarritësi i faqeve dhe dritareve në anglisht si vizitor; çdo buton klikohet
     një herë, rreth 5 min, nën kufirin 420 s të regresionit). Regresioni v355: krejt 0 gabime (si v354); CI Stoku APK në rregull,
     me PamjetTest.anglisht (pamjet light-44..47-en).

0000000. **Rregull i përhershëm (17.11.2026)**: pronari: "Qoma gjithmon fajlin per firebase hi aty e mar". Kur ndryshojnë rregullat
   e Firestore, i dërgohet GJITHMONË skedari me krejt rregullat (`node teste/emu/rregullat.js`, nga blloku "## Rregullat e Firestore"),
   jo pjesë dhe jo tekst i kopjuar me dorë në chat. Shkaku: në chat u shkrua gabim 'lemma' në vend të 'lista' (/publike/furnizuesit).
   Edhe te CLAUDE.md.

0000000. **v354 / Android Hyrja 114 (22.11.2026): TABI I NDALUAR LË VENDIN BOSH**. Pronari (foto: pa "Malli" tabet shtyheshin majtas):
"Balancoj ... qaty ku jan me kon jo mu ndryshu ... Lej ku jan kur i kan tlejume krejta. E nese i ndaloj diqka veq qaj buton me i mungu".
Shiriti poshtë ka gjithmonë 5 vende; tabi që s'lejohet s'duket (pa dry, pa mesazh: v352 u refuzua), vendi i tij mbetet bosh, të tjerët
s'lëvizin (Ballina saktë në mes). Web: zbatoLejet() `.leja-ndaluar` → `.tab-bosh` (visibility hidden, pointer-events none, aria-hidden,
tabIndex -1) te `#tabet .tab[data-leja]`. Android: MainActivity `TE_GJITHA_TABET` (5) → `Box(weight 1f)` bosh për tabin e ndaluar;
`Llogaria.vendosLejetPerProve` + PamjetTest `tabetBosh` (dark-43-tabet-bosh). Teste: v354.js (vendet e njëjta për të gjitha lejet / pa Mallin
/ pa Mallin e Afatet), lejet-e2e-v231.js (`duket` edhe me visibility). Pa testim në pajisje.

0000000. **v353 / Android Hyrja 113 (22.11.2026): v352 U KTHYE MBRAPA**. Pronari: "A munesh me kthy te mas ndryshimin e fundit se spom
pelqen". `git revert -m 1 868a546` (PR #339): tabet e ndaluara sërish zhduken si te v231 (pa dry, pa "Nuk ke qasje në këtë shërbim."),
pastaj versionet v353 (CACHE, ?v=, versioni.js 1.75.2), që pajisjet ta marrin vetë. MOS E RIKTHE (shtuar te "Gjëra që përdoruesi i ka
refuzuar"). Problemi fillestar mbetet: pa një tab (p.sh. Malli) Ballina s'është saktë në mes; pronari s'e ka zgjedhur ende zgjidhjen.

0000000. **v351 / Android Hyrja 111 / Worker 176 (21.11.2026): GOOGLE PLAY + FSHIRJA E LLOGARISË NGA VETË PËRDORUESI**. Pronari: "A munesh me
bo gati 100% stokun per playstore krejt qka duhet edhe me .aab file edhe llogarite mos harro qe aty duhet update me u bo prej playstore.
Qatij versioni duhet me ja hek update qe e ka mrena vetvetiu. A ket versionin android qka e kem mos e fshij nihere."
(1) **Dy versione të Android-it** (`productFlavors`, dimensioni `shperndarja`): `github` = si më parë (APK te Releases `vendas-vNN`,
Perditesimi.kt), `play` = AAB për Google Play, `BuildConfig.PLAY`: Perditesimi.kontrollo → `PerditesimiPlay` (src/play, Play In-App
Updates `com.google.android.play:app-update:2.1.0`, IMMEDIATE ose faqja e Play-it); `REQUEST_INSTALL_PACKAGES` kaloi te
`src/github/AndroidManifest.xml`. E njëjta paketë `site.stoku.vendas`. CI: `assembleGithubRelease` (APK-ja si më parë),
`bundlePlayRelease` + `.github/apk/aab.sh` (heq nënshkrimin e Gradle-it, nënshkruan me çelësin e ri të `tel/` si "upload key", kontrollon që
s'ka REQUEST_INSTALL_PACKAGES), artifact `stoku-play-aab` + skedar te Release-i (faqja-android.js dhe Perditesimi marrin vetëm `.apk`).
Detyrat e testeve/lint u bënë `testGithubDebugUnitTest`/`lintGithubDebug`. Udhëzuesi për Play Console, tekstet, Data safety: `vendas/PLAY.md`;
figurat: `vendas/play/` (ikona 512, banda 1024x500, pamjet 1080x2160 nga PamjetTest). Upload key SHA-1 `CE:78:DC:…:87`.
(2) **Fshirja e llogarisë nga vetë përdoruesi** (kërkesë e Play-it): Cilësimet → Llogaria → "Fshi llogarinë" (web tel `#llFshiKarta`
`#llFshiTitulli`, PC `#llFshiKarta`, Android `FshirjaELlogarise`; jo administratori): fjalëkalimi + konfirmimi 5 s → web
`__stokuCloud.fshiLlogarineTime` (firebase-tel/pc: reauth, caktivizoPush, ndalPranine, `ekipa.fshijLlogarineTime`, deleteUser), Android
`Llogaria.fshiLlogarineTime`. Rendi: shënimi `ekipa_fshire/{uid}` {emri, fshireSe, fshireNga:'vete'} I PARI (mbyll shkrimet në krejt
pajisjet; pajisjet e tjera dalin vetë me "Llogaria jote u fshi.", kjo pajisje e shpërfill me `__stokuFshirjaVetes`/`poFshihet`), pastaj
grupi (push/feed/afatet/malli e mia; admin bëhet më i vjetri; i vetmi: grupi krejt + ftesat/kërkesat/grupet_publike), ekipa_*, ftesat,
kerkesat_grupi, dyqane (skedaret, pjeset, fletet), perdoruesit (njoftimet, pajisjet), lejet, kujtesa_pritje, Worker `/admin/fshi` (v176 lejon
vetveten). **emrat/ mbeten** (rregulla e pronarit: lirohen vetëm nga administratori). Rregullat v351: `ekipa_fshire` create vetë (vete),
`perdoruesit`/`lejet` delete vetë, `dyqane` + pjeset/fletet `list, delete` vetë edhe pas shënimit, `ekipa_afatet` delete vetë.
privatesia.html `#fshirja` (adresa për Play) + kushtet.html. Teste: v351.js (fs-server me rregullat e reja + `ref` te pyetjet),
`teste/emu/fshirja-v351.mjs` (emulatori i vërtetë, KREJT OK), wp/admin-fshi-prova.mjs. VERSIONI_WORKER 176 (ekipa.js, Push.kt).
PRONARI: ngjit Worker-in stoku-push (176) dhe rregullat e reja. Pa testim në pajisje të vërteta.

0000000. **v350 / Android Hyrja 110 (21.11.2026): KOKA BARKOD 1 s**. Pronari: "Hej logo nalt prej barkodit qe bohet logo bone me u
shendrru per 1 sekond apet. Tjeter qka mos prek". VETËM logoja e kokës (pas hyrjes): barkodi 1 s → skanimi 1 s (2 s gjithsej). Web:
klasa `stk-logo--koka` (luajKoken) me keyframes `stkSkLk/stkSkBk/stkSkVk` (50%, `2s`); Android: `LogoMeSkanim(..., koka = true)` me
`KOHA_KOKA_MS = 2000`, `NIS_KOKA = .5f`. Hyrja (porta) mbetet 1.5 s si v349; "një herë për hapje" i pandryshuar. Test: v350.js.

0000000. **v349 / Android Hyrja 109 (20.11.2026): LOGOJA BARKOD → STOKU PAS 1.5 s**. Pronari: "Bone pas 1.5 sekondave me u ndryshu nga
barkodi ne logo stoku. Edhe me u ndryshu qdo her kur e sheh. Nese bohesh login niher ... edhe mo me met veq logo stoku deri sa te mbyllet e
hapet prap stoku web appi e android appi edhe pc". (1) Kohët: barkodi 1.5 s, skanimi 1 s, 2.5 s gjithsej (logot.js keyframes 60%, `2.5s`;
LogoSkanim.kt `KOHA_MS = 2500`, `NIS = .6f`). (2) Hyrja (porta): skanimi sa herë del (si më parë). (3) Koka pas hyrjes: NJË herë për çdo
hapje. Web: shënimi `stoku:logo:skanuar` kaloi nga localStorage te **sessionStorage** (mbetet gjatë rifreskimit/përditësimit të SW,
fshihet kur mbyllet skeda ose aplikacioni; çelësi i vjetër te localStorage fshihet në ngarkim); porta.js `harroSkaniminEKokes` fshin të dyja.
Android: pref-i `logo_skanuar` u hoq, në vend të tij `SkanimiILogos.kokaLuajti` në memorie; `MainActivity.onCreate` me
`savedInstanceState == null` e fshin (hapje e re, jo rrotullim), Porta e fshin me `harro()`. Teste: v349.js (tel + PC: 1.4 s barkod,
1.6 s skanim; rifreskim = vetëm logo; skedë e re = sërish), v325.js u përshtat (1/2/3 s, sessionStorage). Pa testim në pajisje të vërteta.

0000000. **Android Hyrja 108 (20.11.2026, vetëm Android): SHKAKU I VËRTETË I QOSHEVE**. Pronari (foto e dytë): kutia e Kushteve kishte dy
   qoshet e MAJTA të prera (e merchandiser-it jo). Shkaku: te `KutiaEKushteve` rreshti i brendshëm (kutia + "Pajtohem me ") kishte
   `.clip(RoundedCornerShape(10.dp))` dhe lartësinë e kutisë (20 dp, pa padding vertikal): klipi 10 dp ia priste kutisë qoshet e majta.
   Te `Kutia` s'ndodhte se rreshti ka padding vertikal 6 dp. U hoq klipi. Mësim: mos e kliko rreshtin kur kutia është në skaj të tij.
   Verifikuar me pamjen e Robolectric-ut `dark-00-porta-krijo.png` (test i ri `PamjetTest.portaKrijo`, blob-i te njoftimi "pamjet" i CI-së):
   të dyja kutitë identike. `PamjetTest` s'kompilohej (Gjendja pa `teReja`): u ndreq; testet e vjetra eksportet/eksportiFoto/eksportiPdf/
   ballina dështojnë ende (s'gjejnë tekste të ndryshuara), s'lidhen me këtë.

0000000. **Android Hyrja 107 (20.11.2026, vetëm Android): QOSHET E KUTIVE TE "KRIJO LLOGARI"**. Pronari (foto, rrethuar): "Kshyja qoshat
   boxit kushteve bre rregulloje". Te `Porta.kt` (`Kutia`, `KutiaEKushteve`) kutia bëhej me `clip` + `background` + `border` me të njëjtën
   formë: qoshet e vijës dilnin të prera. Tash vetëm `border(2.dp, n.muted, RoundedCornerShape(4.dp))` (e pashënuar) ose vetëm
   `background(n.accent, RoundedCornerShape(4.dp))` (e shënuar), pa clip. Web-i s'e kishte problemin (u kontrollua i zmadhuar 4×).

0000000. **v348 / Android Hyrja 106 (20.11.2026): KUTITË DHE MESAZHI I KUSHTEVE**. Pronari zgjodhi "pamjen 1" (nga 5 opsione) për kutitë e
   "Krijo llogari" (Kushtet + merchandiser; edhe "Më mbaj mend"): katror klasik 20 px, kënde 4 px, vija 2 px `--sb-muted`, pa sfond
   (Android: `Kutia`/`KutiaEKushteve` 20 dp, 4 dp, `n.muted`). Mesazhi (pronari, i shkruar nga ai, rregulluar gramatikisht): "Për të
   vazhduar, duhet t'i lexoni dhe t'i pranoni Kushtet e përdorimit." (porta.js 2 herë, Porta.kt, Llogaria.kt, v347.js).

0000000. **v347 / Android Hyrja 105 (20.11.2026): PRANIMI I DETYRUESHËM I KUSHTEVE TE "KRIJO LLOGARI"**. Pronari (foto e formës):
   "Kur krijon llogari bone ni kerkes me tick qe mi pranu kushtet. Nese se klikon tick dmth mos me mujt me qel llogari".
   - Pronari pastaj: "Qite permi punoj si merchandiser, edhe tekstin ndrro se po i bjen si me detyru mi pranu": kutia e para (mbi
     merchandiser), teksti "Pajtohem me Kushtet e përdorimit", mesazhi "Për të vazhduar, shëno që pajtohesh me Kushtet e përdorimit."
   - Web (`porta.js`, tel + PC): kutia `#pkKushtet` "Pajtohem me Kushtet e përdorimit" (lidhja `#pkKushtetLidhja` hap `kushtet.html`
     në dritare të re pa e shënuar kutinë), vetëm te "Krijo llogari", mbi "Punoj si merchandiser"; kalimi te "Hyr" e heq. Pa të:
     "Për të vazhduar, shëno që pajtohesh me Kushtet e përdorimit." dhe s'thirret `regjistrohu`.
   - `firebase-tel.js` / `firebase-pc.js` `regjistrohu`: pa `opsionet.kushtet` kthen `stoku/kushtet` (edhe nëse thirret nga diku tjetër;
     `kryeRregjistrimHyrje`/`hyrOseKrijo` te app-tel/app-pc s'thirren askund). Me të: `perdoruesit/{uid}.kushtetPranuarSe` (= krijuarSe).
   - Android: `Porta.kt` `KutiaEKushteve` + mesazhi; `Llogaria.regjistrohu(…, kushtet)` e refuzon pa të dhe e ruan `kushtetPranuarSe`.
   - Llogaritë ekzistuese s'pyeten (vetëm llogaritë e reja). Vizitori s'preket.
   - Teste: `teste/v347.js`; `marketet-v241.js` dhe `emu/e2e.js` (regjistrohu) e shënojnë kutinë (`#pkKushtetLbl .pk-tick`; mos e kliko
     mesin e etiketës: aty është lidhja).

0000000. **v346 / Android Hyrja 104 (20.11.2026): KUSHTET E PËRDORIMIT**. Pronari: "A munesh me i shtu terms and services ne shqip
   gramatik 100% pa gabime. Mi lon afer privatesis jo bashk me to po kudo qe osht privatesia naper ui kto me lon qaty afer".
   - Faqja `kushtet.html` (si `privatesia.html`: e njëjta CSP, `tema.js`, adresa absolute, pa skripta inline): llogaria, përdorimi i
     lejuar, grupet, të dhënat (mbeten të përdoruesit; regjistri i përbashkët pas kontrollit të administratorit), afatet/AI (data
     kontrollohet te produkti), shërbimi "ashtu siç është", kufizimi i përgjegjësisë, pezullimi/fshirja, ndryshimet, ligjet e Kosovës,
     kontakti. Faqe më vete (jo brenda Privatësisë); dy faqet lidhen me njëra-tjetrën.
   - Lidhja menjëherë PAS Privatësisë kudo: Cilësimet te telefoni (`#opsKushtet`, ikona fletë, ngjyra gri), PC (`.ops-nav-privatesia`),
     poshtë hyrjes (`porta.js`: "Privatësia · Kushtet e përdorimit") dhe Android (`CilesimetEkrani.kt`, `Ik.Kushtet`).
   - CSP: tash 6 faqe me meta (edhe `kushtet.html`); `csp-v238.js`, `siguria-v239.js`, `v281.js` e përfshijnë. Test: `teste/v346.js`.
   - Teksti s'është këshillë ligjore: nëse Stoku bëhet me pagesë ose firmë, kushtet duhen rishikuar.

0000000. **WORKFLOW "Fshi Releases e vjetra" (20.11.2026)**: pronari kërkoi fshirjen e Releases të vjetra ("veq tfundit lej"). Sesionet e
   Claude s'lejohen t'i fshijnë Releases (HTTP 403 "not permitted for this session type"), prandaj `.github/workflows/fshi-releases.yml`
   (vetëm `workflow_dispatch`, `contents: write`): e nis PRONARI me dorë (Actions → "Fshi Releases e vjetra" → Run workflow). Mban vetëm
   `vendas-vNN` dhe `ora-vNN` me numrin më të madh (aplikacionet, ora dhe android.html marrin vetëm të fundit), fshin krejt të tjerat
   (edhe `tel-vNN` e aplikacionit të vjetër); etiketat (tags) mbeten. Mos e nis vetë (Claude): është anashkalim i ndalesës.

0000000. **PASTRIMI I REPO-S (20.11.2026, pa version të web-it: s'preket asnjë skedar që e ngarkon faqja)**. Pronari: "kontrolloje 100%
   githubin edhe fshij filet qka nuk nevojitet 100%". U kontrollua çdo skedar: referencat në HTML, `sw.js`, JS, CSS, manifest, Kotlin,
   resurset Android, workflows dhe teste; edhe e kundërta (asnjë skedar që kërkohet nga faqet/SHELL s'mungon). U fshinë VETËM
   `orari-1.png`, `orari-2.png`, `orari-3.png` (rrënja): pamje ekrani të `teste/orari-test.js` të futura gabimisht te v289, pa asnjë
   referencë; `.gitignore` i ndalon tash. Mbeten qëllimisht: `logo/*` (arkivi i logove, vendim i pronarit v223), `fonts/OFL-*.txt` dhe
   `vendas/.../assets/OFL-*.txt` (licencat e shkronjave, të detyrueshme), çelësat e nënshkrimit, `worker/stoku-afatet.js`, krejt testet
   (secili përdoret nga regresioni, emulatori ose gradle). GitHub: vetëm degët `main` + dega e punës; Releases (APK të vjetra
   `vendas-vNN`/`ora-vNN`) s'u prekën.

0000000. **v345 / Android Hyrja 103 / stoku-push v175 (19.11.2026): PIKAT 4-6 TË KONTROLLIT**. Pronari: "4, 5, 6 rregulloji komplet".
   - Regresioni: `gabim=N` te `regresioni.sh` numëronte edhe rreshtat "pa gabime" (dukej sikur 130 teste kishin gabime); tash vetëm
     rreshtat që nisin me GABIM/✗ dhe pageerror. Gabimet e vërteta ishin 4: v306/v316 (versioni i Worker-it, u rregulluan te v344),
     v323 (titujt e "Çfarë ka të re" në PC të shkruar me dorë: tash llogariten nga teRejat.js), librarite-v235 (s'ishte gabim: rreshti OK
     me "ERR_FAILED" të CDN-it të bllokuar). Krahasimi me regresionet para v345: numrat `gabim=` s'krahasohen drejtpërdrejt.
   - Emulatori (`teste/emu`, s'është te regresioni): pikat-v246 (administratori me uid-në e vërtetë, v302) dhe grupi-dalja-v246
     ("Largohu" te Cilësimet e grupit, v321) u përshtatën; krejt testet e emulatorit kalojnë.
   - Worker 175: `GET /fotot` e rindërton `indeksi` nga çelësat `foto:*` (metadata.koha), më së shumti një herë në orë për isolate
     (`indeksiKontrolluarSe`), shkruan vetëm kur ndryshon. `VERSIONI_WORKER` 175 te ekipa.js dhe Push.kt. Prova: `wp/foto-indeksi-prova.mjs`.
   - Rregullat e Firestore: `ngjarjaOk` (≤ 60 fusha, shenim ≤ 1000, produktet ≤ 100, emri ≤ 80) te `grupet/{g}/feed` dhe
     `perdoruesit/{uid}/njoftimet` (create); `pajisjaPushOk` (≤ 30 fusha, endpoint ≤ 1000, emri ≤ 80) te `grupet/{g}/push`. Aplikacioni
     shkruan ≤ 30 produkte dhe shënim ≤ 300. Prova me emulatorin: `teste/emu/kufijte-v345.mjs`. **PRONARI i vendos rregullat e reja.**
   - Datat në teste: 41 teste i ndërtonin datat e afateve me `toISOString().slice(0, 10)` (UTC), kurse aplikacioni përdor datën lokale;
     mes 00:00 dhe 01:00 (02:00 në verë) të Kosovës ato ndryshojnë dhe v284/v334 dështonin. Tash data lokale (`getFullYear/getMonth/getDate`).
     Rregull: në teste mos përdor `toISOString().slice(0, 10)` për datat e afateve.
   - Workflows: actions/checkout, setup-java, upload/download-artifact dhe gradle/actions/setup-gradle v4 → v5 (Node 24; s'del më paralajmërimi).
   - **PRONARI**: `worker/stoku-push.js` v175 te Cloudflare (zëvendëson v174) + rregullat e Firestore (skedari i plotë).

0000000. **v344 / Android Hyrja 102 / stoku-push v174 (19.11.2026): KONTROLLI I PIKAVE 6-10 (Android pjesa tjetër, stoku-push, ora,
   rregullat e Firebase, CSS/workflows/faqet)**. Pronari: "edhe pikat prej 6 deri 10 kontrolloj, per bugs, permirsime, stabilitet, edhe performanc".
   - GABIMI KRYESOR: kur administratori fshinte një llogari, te Worker-i (KV) mbeteshin fotoja publike e profilit (`foto:{uid}` + `indeksi`),
     njoftimi ditor (`orari:{uid}:*`, `orari-indeksi`, `orari-afatet:{uid}`: vazhdonte të dërgohej te pajisjet e llogarisë së fshirë), ora
     e lidhur (`ora-ka`, `ora-tok`, `ora-hequr`: ora vazhdonte t'i shfaqte afatet) dhe `afat-kolegu`. Rruga e re **POST `/admin/fshi`**
     (`trajtoFshirjenEAdminit`): vetëm me biletë të verifikuar të ADMIN_UID; administratori vetë s'fshihet. Thirret nga `ekipa.js`
     (`fshijLlogarine`, brenda try: Worker-i i vjetër s'e ka rrugën) dhe `Admini.kt` (`Push.fshiLlogarineTeServeri`).
     **PRONARI duhet ta vendosë `worker/stoku-push.js` (v174) te Cloudflare**; derisa ta vendosë, fshirja punon si më parë.
     `VERSIONI_WORKER` 174 te ekipa.js dhe Push.kt: derisa të vendoset, Njoftimet tregojnë "Serveri ka kodin e vjetër".
   - Android: `remember` për llogaritjet e rënda (Malli: zero/sotN/tefundit, edhe gjatë zvarritjes së dosjeve; Afatet: lista, muajt,
     numrat; Grupi Përmbledhja: skaduara/javes); `Emrat.harta()` ruhet derisa ndryshojnë burimet (identiteti i listave) ose emrat
     (numëruesi `ndryshime`). "Lejo njoftimet në telefon" (Grupi → Njoftimet) para Android 13 hap cilësimet e njoftimeve.
   - Vërejtje pa ndryshim: indeksi i fotove te KV mund të humbë një hyrje kur dy ngarkime ndodhin njëkohësisht (rrallë, rregullohet
     në ngarkimin e radhës); fushat te rregullat pa kufi madhësie (Firestore e ka 1 MB për dokument); workflows me veprimet v4 (paralajmërim
     Node 20, punojnë); `Regjistri.planifikoMesimin` në thread-in kryesor (i lehtë).
   - Teste: `teste/v344.js`, `teste/wp/admin-fshi-prova.mjs` (te regresioni; Worker-i i vjetër jep 13 GABIM); v343.js pranon versione më të reja.

0000000. **v343 (19.11.2026): NJOFTIMET PUSH NË IPHONE PA "Stoku · " NË TITULL**. Pronari (foto e njoftimit në iPhone: "Stoku · Hiqe nga
   rafti / from Stoku"): "from Stoku" e shton iOS-i (web app në ekranin bazë), s'hiqet nga ne. `sw.js` `titulliPush`: kur userAgent-i
   i service worker-it ka iPhone/iPad/iPod, prefiksi "Stoku · " hiqet nga titulli (p.sh. "Hiqe nga rafti"). Android (web app + aplikacioni,
   FCM) dhe PC mbeten si më parë (pronari: "skisha pas qef me met pa to"). Worker-i s'ndryshon. iPad-i në "desktop mode" (UA Macintosh) e
   mban prefiksin. Test: `teste/v343.js`.

0000000. **v342 / Android Hyrja 101 / stoku-afatet v4 (19.11.2026): DY VËREJTJET E KONTROLLIT U RREGULLUAN**. Pronari: "Ok rregulloj".
   (1) Leximi i Excel-it (`xlsx.js` read + `Xlsx.kt`): qelizat nga kolona 200 (GS) e tutje dhe rreshtat nga 100.001 e poshtë injorohen
   (`KOL_MAKS = 200`, `RRESHT_MAKS = 100000`, të njëjtët në web dhe Kotlin; Kotlini kishte më parë kufi 20000 kolona). Më parë një qelizë
   te XFD ose një rresht i fundit 1048576 me tekst krijonte mijëra qeliza / qindra-mijëra rreshta bosh. Fikstura "dore" e
   `vendas-fikstura.js` ka rreshtin 7 me GR/GS/XFD dhe rreshtin 100001. (2) Worker-i `stoku-afatet` v4: çelësat e Google-it (JWK) mbahen
   sipas Cache-Control (si stoku-push), dhe një `kid` i panjohur i rishkarkon menjëherë (jo më shpesh se 1 herë në minutë); më parë 1 orë
   fikse, kështu ndërrimi i çelësave mund ta ndalte leximin me AI deri në një orë. **Pronari duhet ta vendosë `worker/stoku-afatet.js`
   te Cloudflare.** Teste: `teste/v342.js`, `teste/wp/afatet-ai-prova.mjs` (pika 8).

0000000. **v341 / Android Hyrja 100 (19.11.2026): KONTROLLI I PLOTË I PROJEKTIT (pjesa 2, "prej a deri zh")**. Pronari: "Komplet projektin me
   skanu 100% ... web pc, web app tel. Android app, appi ne ore, workerat, kodin e firebase". Gjetjet dhe rregullimet: (1) Web tel: Ballina
   (dlgBallina, e hapur gati gjithmonë që nga v327) llogaritej si "dialog i hapur", kështu `eshteCastIQete` (rinisja pas përditësimit të
   service worker-it) dhe rilidhja pas 'online' (kur Firebase s'u ngarkua) s'ndodhnin kurrë pa dalë në sfond: tani `:not(#dlgBallina)`.
   (2) PC: `toast(teksti, 4000)` → `{ ms: 4000 }` (te PC toast-i merr opsione, numri injorohej); zvarritja nga jashtë mbi folder
   (`application/x-stoku-produkte` me JSON të prishur) jepte gabim: tani JSON.parse me try. (3) Android: `Grupi.hiqNgaGrupi` fshin edhe
   `grupet/{g}/push` të kolegut (si ekipa.js; Worker-i i filtronte gjithsesi); `Admini.fshijLlogarine` fshin edhe `grupet/{g}/malli/{u}`.
   Rregullat e lejojnë të dyja (s'ndryshojnë). Kontrolluar pa gabime: krejt app-tel.js, app-pc.js, libraritë e përbashkëta, Android
   (Sinkronizimi, Dyqani, Push, Grupi, Llogaria, MainActivity, Merchandiseri, Perditesimi, Admini, Regjistri), Worker-at (stoku-push,
   stoku-afatet), ora (ndryshimet pas v316), rregullat e Firestore. Vërejtje pa ndryshim: stoku-afatet i mban çelësat e Google 1 orë
   (stoku-push sipas Cache-Control); xlsx me rreshta shumë të rrallë krijon lista të mëdha. Test: `teste/v341.js`.

0000000. **v340 / Android Hyrja 99 (19.11.2026): KONTROLLI I PLOTË I PROJEKTIT (pjesa 1)**. Pronari: "Kontrolloje komplet projektin per bugs,
   permirsime, stabilitet, performanc. Edhe ne rast qe limiti arrihet me ja nis vet". (1) Web tel: kërkimi i Ballinës vizatohet 120 ms pas
   shkronjës së fundit; `malliIKolegeve` (ekipa.js) e mban mallin e zbërthyer në WeakMap derisa të vijë malli i ri (më parë zbërthente mijëra
   rreshta për çdo shkronjë). (2) Web + Android: malli i ndarë me kolegët mbahet nën ~900 KB (emri ≤120, furnizuesi/folderi ≤60 shenja; pastaj
   produktet e tepërta s'dërgohen): dokumenti i Firestore-it lejon deri 1 MiB dhe pa kufi shkrimi dështonte krejt. Kontrolluar pa gjetur gabime:
   sw.js, innerHTML (vetëm ikona statike), JSON.parse i localStorage (krejt me try), pyetjet e Firestore-it (pa indekse të përbëra), intervalet.
   Test: `teste/v340.js`.

0000000. **v339 / Android Hyrja 98 (18.11.2026): KONTROLLI I ANDROID-IT + MALLI I KOLEGËVE S'RUHEJ NË FIREBASE**. Pronari: "Kontrolloje
   android appin per bugs, gabime, permirsime, performanc, stabilitet". Gabimi kryesor (edhe web, v335): `grupet/{g}/malli/{uid}.p` ishte
   listë listash ([[barkodi, emri, ...]]); Firestore i vërtetë s'e pranon ("Nested arrays are not supported"), kështu shkrimi dështonte në
   heshtje dhe kolegët s'e shihnin kurrë mallin. Tani çdo produkt është tekst `barkodi⇥emri⇥sasia⇥furnizuesi⇥folderi` (⇥ = tab; tab/rresht
   i ri brenda fushave → hapësirë); leximi pranon edhe formatin e vjetër. Rregullat s'ndryshojnë (p is list, ≤ 8000). `teste/fs-server.js`
   tani e refuzon listën brenda liste (invalid-argument), si Firestore. Android: `kerkoKudo` (Ballina) bëhet në Dispatchers.Default me 120 ms
   vonesë (produceState; null = ende po kërkon), Regex-i i shenjave krijohet një herë; `publikoMallin` (8000 produkte + hash) në sfond.
   Test: `teste/v339.js`; v335.js u përshtat. Kompilimi i Android-it kontrollohet nga GitHub Actions (s'ka SDK këtu).

0000000. **v338 (18.11.2026): KTHEHET LOGOJA DJATHTAS TE NJOFTIMET (ANULON v337)**. Pas v337 Samsung-u vuri djathtas një "S" gri (kur
   njoftimi s'ka `icon`, telefoni vë shkronjën e parë të faqes); majtas ikonën e web app-it e vendos telefoni vetë dhe s'hiqet. Pronari:
   "Jojo logo ndreqe te stokut". `icon: icon-192.png` u kthye te sw.js (push), njoftimet.js dhe app-tel.js. Hyrja e teRejat për v337
   u hoq (s'ka më çka të thotë). Mos e hiq `icon` sërish. Test: `teste/v337.js` (tani kontrollon që icon ekziston).

0000000. **v337 (18.11.2026): NJOFTIMET E WEB APP-IT TË TELEFONIT PA IKONËN DJATHTAS**. Pronari (foto e njoftimit në Android): "Kur e qet
   ikonen ntmajt sdi pse edhe ndjatht e qet hekja qato ndjatht ... sigurohu qe edhe ne iphone e ka ato ntmajt". Shkaku: opsioni `icon` i
   `showNotification` në Chrome Android del si foto e madhe djathtas (majtas del vetë ikona e aplikacionit). U hoq `icon` te sw.js (push),
   njoftimet.js (njoftimet ditore) dhe app-tel.js (kompjuteri s'ka njoftime, v304, pronari: "Ne kompjuter ska njoftime"). iPhone: `icon` s'përdoret fare; majtas del ikona e aplikacionit nga `apple-touch-icon`/manifest. U ANULUA te v338 (Samsung-u
   vuri "S" gri djathtas). Test: `teste/v337.js`.

0000000. **v336 / Android Hyrja 97 (18.11.2026): CILËSIMET NË VIJË + PA BUTONAT E SHPEJTË TE BALLINA**. Pronari: "cilesimet ku shkrun nalt
   nuk jan ne te njejten vi me emrat e tabeve tjer si malli afatet edhe emri grupit" dhe "hiqi qato mos i le as te opsionet e as te widgets
   nqosh ku o. Edhe android app edhe web app." (1) Web tel: `.sb #dlgOpsione .opsione-krye` si Afatet/Grupi (12px + 44px, h2 26/700, te
   css/stoku.css); Android `CilesimetEkrani`: Row padding(top=12).heightIn(min=44). (2) Butonat e shpejtë të Ballinës (Skano, Afat i ri,
   Skanim i shpejtë, PDF) u hoqën krejt: web tel (BL_PJESET pa 'butonat', blButonat/blSkano/blAfatIRi/blSkanimShpejt, CSS .bl-buton*) dhe
   Android (Pjesa "butonat", butonat(), ButonatEShpejte, fleta e folderit). "butonat:1" i ruajtur më parë injorohet (s'njihet më).
   Mos i rikthe. PC-ja ka butonat e veta te Ballina (.bl-btn, v334): s'u prekën. Test: `teste/v336.js`; u përshtatën v326/v327.

0000000. **v335 / Android Hyrja 96 (18.11.2026): MALLI I KOLEGËVE TE KËRKIMI I BALLINËS (RREGULL I RI FIREBASE)**. Pronari: "Po" (pas pyetjes
   se kolegët do t'i shohin sasitë e mallit të njëri-tjetrit). Koleksioni `grupet/{g}/malli/{uid}` = { uid, emri, p: [[barkodi, emri, sasia,
   furnizuesi, folderi], ...] (≤ 8000, renditur sipas barkodit), ndryshuarSe }. Rregulli (blloku "## Rregullat e Firestore" + fs-server.js):
   lexon grupi/admini; create/update vetëm vetë (`request.auth.uid == u && !uFshi(u) && anetarIGrupit(g)`, hasOnly 4 fushat, p ≤ 8000);
   delete vetë/pronari i grupit/admini. Web (`ekipa.js`): `publikoMallin` (E) + kontrolluesi `publikoMallin(produktet, foldera)` me vonesë
   2.5 s dhe nënshkrim (`stoku:ekipa:publikuar-malli`), thirret pas sinkronizimit (app-tel + app-pc, me lejen "stoku"); dëgjuesi `malli`
   brenda `hap()` (gabim i rregullave → `malliGabim`, pa provë tjetër); `malliIKolegeve()` (pa mua, vetëm anëtarët e dukshëm). Fshirja: dalja
   nga grupi, heqja e kolegut, fshirja e llogarisë dhe e grupit (`kol` + 'malli'). Kërkimi (web tel `blKerko`, Android `kerkoKudo`): grupi
   "Malli i kolegëve" ("besa · barkodi · folderi · N copë"), prekja hap Grupi → Kolegët. Android `Grupi.kt`: `malli` (StateFlow), dëgjuesi
   te `nisGrupin`, `publikoMallin()` (pref `grupi_malli_publikuar`). Testi `teste/v335.js`. Rregullat iu dërguan pronarit si skedar.
0000000. **v334 / Android Hyrja 95 (18.11.2026): BALLINA E RE NË PC (ideja 2) + GRUPI PA DATË**. Pronari zgjodhi nga 5 ide "2" (përshëndetja +
   fjalia e ditës + butonat + numrat lart, tabela e 14 ditëve), pastaj "2b" (Grupi te anësorja) dhe "2shin me grafikun" (djathtas poshtë grafiku i 6
   muajve, jo Grupi/Malli). `renderBallinen()`: `.bl-hero` (Mirëmëngjes/Mirëdita/Mirëmbrëma + emri + data; fjalia nga skaduar/sot/nesër;
   butonat sipas lejeve: Afat i ri `hapAfatinPc`, Lexo nga foto `#afBtnFoto`, Importo Excel `hapImportinEAfateve`, PDF `apHap`; 3 numra →
   #/afatet), `.bl-rrjeti` (tabela `.bl-tabela` 10 rreshta skaduar/afër ≤ 14 ditë | Furnizuesit + grafiku). Pa leje afatesh: karta e Mallit.
   Anësorja: `#blAnesore` (mbi `#akordStokuTrupi`) vetëm te Ballina me grup: "Grupi tani" (online së pari, `ekAvatar`, koha) + 3 ngjarjet e
   fundit; `ekK.hap()` edhe te Ballina (s'mbyllet), `ekKurNdryshon` → `renderBallinenAnesore()`. Data mbi titull u hoq (`#blNen` hidden).
   CSS `.bl-hero*`, `.bl-btn`, `.bl-tabela`, `.bl-an-*` (stoku-pc.css v52). Grupi te telefoni (pronari: "Hekja daten nalt, edhe balancoje
   titullin njejten lartesi ... si malli, afatet edhe cilesimet"): web `#ekipiData` display none, koka 12px + 44px si `#dlgAfatet`, h2 26/700,
   zilja 44 (stoku.css v76); Android `GrupiEkrani` pa `dataSot()`, titulli 26/700 në rresht min 44. Testi `teste/v334.js`.
0000000. **v333 / Android Hyrja 94 (18.11.2026): "KREU" → "BALLINA" KUDO + KËRKIMI ME AFATET E KOLEGËVE**. Pronari: "Butoni posht ... me pas emrin
   Ballina amo ne web app tel edhe android app veq ikon e len ... Kreu shtepi shpia ja hek kto emra e len 100% Ballina" + "search bar ... me
   mujt me lyp ... krejt kolegt qe jan ne qat grup edhe mallin e tyne ... veq brenda grupit". (1) Riemërtim mekanik (skripti te scratchpad):
   `dlgKreu*`→`dlgBallina*`, `tabKreu`→`tabBallina`, `hapKreun/mbyllKreun/vizatoKreun`→`...Ballinen`, `kreuHapur`→`ballinaHapur`,
   `__stokuPaKreu`→`__stokuPaBallina`, `pw.meKreu`→`pw.meBallina`, prefiksi `kr*`/`kr-*`/`KR_*` (app-tel.js, index.html) → `bl*`/`bl-*`/`BL_*`
   (PC i ka `.sbp .bl-*` te stoku-pc.css: faqe të ndara, s'përplasen); Android `KreuEkrani.kt`→`BallinaEkrani.kt`, `KREU`→`BALLINA`,
   `PjesetEKreut`→`PjesetEBallines`, tabi "ballina". Çelësat e radhës: `stoku:ballina:pjeset` / `ballina_pjeset`, me lexim të çelësit të
   vjetër (`stoku:` + `kreu:pjeset`, `"k" + "reu_pjeset"`) që radha e ruajtur të mos humbë. Edhe hyrjet e vjetra te "Çfarë ka të re". Hyrjet e
   vjetra te SHENIME mbeten me "Kreu" (histori). (2) Kërkimi te Ballina: grupi "Afatet e kolegëve" (pa të hequrat, pa veten; vetëm grupi
   im: web `ekAnetaret()` → `afatet`, Android `Grupi.permbledhjet`); web tel nis dëgjuesit e grupit (`ekK.hap()`) kur kërkohet dhe i mbyll kur
   mbyllet Ballina (nëse Grupi s'është hapur). Prekja hap Grupi → afatet e kolegut. MALLI I KOLEGËVE (hapi 2): rregullat lejojnë `dyqane/{uid}`
   vetëm pronarin dhe administratorin: duhet koleksion i ri i grupit + rregull i ri (pronari). Testi `teste/v333.js`.
0000000. **v332 / Android Hyrja 93 (18.11.2026): PA "ONLINE TANI" TE PËRMBLEDHJA E GRUPIT + "DIL" TE KARTA E PROFILIT (web tel)**. Pronari
   (2 foto): "hiqi komplet te rrethekumen prej permbledhjes let jen veq te tabi koleget" / "butoni dil nuk osht si ne android app, ish hala
   mrena llogaris heke prej aty qite qaty". (1) Grupi → Përmbledhja pa "Online tani": web tel (`ek-online-rrip` s'vizatohet më), PC (KPI
   "Online tani" te `ekVPulti`), Android (`GrupiEkrani.kt`, edhe `val nOn` i papërdorur). Kolegët e tregojnë ende ("N online nga ...").
   (2) Web tel: `#cloudDilBtn` u zhvendos nga faqja Llogaria te `#opsProfilRresht` (mbështjellës i `#opsProfil`, s'ka buton brenda butonit):
   `.ops-profil-dil` (ikona + "Dil", e kuqe) majtas shigjetës; del vetëm me llogari (`rifreskoProfilin`). Teksti s'vendoset më nga
   lista e përkthimeve (pa `prop: 'text'`). `css/stoku.css` v75. Testi `teste/v332.js`.
0000000. **v331 (18.11.2026): BALLINA NË PC (opsioni D)**. Pronari zgjodhi nga 4 fotot (A pllakë e 4-t, B rreth te logoja, C katror te kërkimi,
   D rresht mbi pllakat): "Bone opsionin D amo quaje ballina". `pc.html`: `#btnBallina` (shtëpia + "Ballina" + "afatet, malli, grupi") mbi
   `.sbp-pllakat`; `#pamjaBallina` me `#blPjeset`. `app-pc.js`: pamja `ballina` (`hashPer` → `#/ballina`), faqja e parë kur adresa është bosh
   (`ballinaEPare()` = `!window.__stokuPaKreu`, si Kreu i telefonit: testet e vjetra pa `pw.meKreu` nisin si më parë te `#/malli`);
   `moduliIPamjes('ballina')` = 'ballina' (asnjë pllakë aktive, pa nënmeny); s'kërkon leje (çdo kartë del vetëm me lejen e vet: afatet/stoku/grupi).
   `renderBallinen()`: Afatet (4 numra, gjerë), Skadojnë së pari (5), grafiku 6 muajt, Malli (produkte/folderat/sasia), Furnizuesit, Grupi
   (kërkesat + online); çdo kartë → `shkoTe(...)`. Rifreskohet çdo minutë me intervalin e kohëve. CSS `.sbp-ballina`, `.bl-*` te
   `css/stoku-pc.css` (v51). Telefoni mbetet me "Kreu". Testi `teste/v331.js`; `v329.js` pranon `hashPer` me ballina.
0000000. **v330 / Android Hyrja 92 (18.11.2026): "ÇFARË KA TË RE" GJATË SHKARKIMIT + ORA PA "FLASH" + "KODI NGA ORA"**. Pronari (2 foto):
   "qaty qite qfare ka te re qysh u kon ma heret" / "qato nalt (Galaxy/Apple) po i qet edhe kur jam i lidht me or amo shum shpejt heken
   rregulloje nkrejt projektin" / "kodi nga ora rregullo tekstin keq po doket". (1) Android `PerditesimiUI.kt`: lista "ÇFARË KA TË RE"
   (nga Release-i) del edhe gjatë shkarkimit (më parë `!shkarkim` e fshihte). (2) Ora e dorës: derisa vjen `/ora/oret` s'del as segmenti
   Galaxy/Apple as kutia e kodit, vetëm "Duke kontrolluar orën…"; ora e fundit mbahet në kujtesë për uid-në: web tel `localStorage`
   `stoku:ora:oret` ({uid, oret}), Android `oretKujtesa` (në memorie). Pa internet: pas përgjigjes së dështuar del si më parë (s'ngec).
   PC s'ka faqe të orës. (3) Android `Fusha(stiliPlaceholder)`: "Kodi nga ora" me 14/500 pa letterSpacing (web e kishte tashmë me CSS).
   (4) Excel-i i mallit (`xlsx.js build` + binjaku `Xlsx.kt hyrjetEBuild`): pronari "exceli i mallit ... sasia numri me fillu anen e
   majt": shtohet `xl/styles.xml` (cellXfs 1 = numër, alignment left), qeliza e sasisë `s="1"`; fikstura.json rigjeneruar.
   PC (`buildWorkbook`) e kishte tashmë (v323).
   Testi `teste/v330.js`; `v321.js` pranon `if (gati && oret.isEmpty())`.
0000000. **v329 / Android Hyrja 91 (18.11.2026): "STOKU" → "MALLI" KUDO QË DUKET (PC + LEJET)**. Pronari: "foto 1 ne pc butoni stoku ...
   emertoje malli kudo ... edhe ne link pc po thirka permbledhja ... kur klikon nto bone nlink me dal malli ... kshyri krejta lidhjet pa prish
   kurgjo". PC: pllaka `btnAkordStoku` tani "Malli" (title, nëntitulli "Malli dhe afatet"), Cilësimet → "Malli" (nav + h2), adresa e
   Përmbledhjes së Mallit tani `#/malli` (`hashPer`); `#/permbledhja` dhe çdo adresë e panjohur të çojnë aty (replaceState). Tekstet:
   "Malli dhe afatet e tua/tij", "Malli është bosh", "te Malli, te Përmbledhja", Grupi `stoku: 'Malli i kolegëve'` (i fshehur).
   Lejet: lejet.js dhe Lejet.kt `grupi: 'Malli'`, leja `stoku` quhet "Malli" (fikstura.json rigjeneruar). Android: EksportetUI, GrupiEkrani.
   MBETEN (s'preken): çelësi i lejes `stoku`, id-të (`btnAkordStoku`, `pllStokuNen`, `opsStokuNen`, `ekSegStoku`, MODULET `['stoku','Stoku']`
   që ndërton id-të), emri i aplikacionit "Stoku" (versioni te Cilësimet, "Stoku në kompjuter", "Stoku në orë", njoftimet).
   Testi `teste/v329.js`; `pllakat-test.js` pret tani `#/malli`; `v323.js` kontrollon "Çfarë ka të re" pa u varur nga hyrjet e vjetra. Regresioni v329 = v328.
0000000. **Android Hyrja 90 + ora (18.11.2026): ANDROID 17 (API 37) PËR TELEFONIN, WEAR OS 6 (API 36) PËR ORËN**. Pronari: telefoni S24 Ultra
   (One UI 9, Android 17), ora Galaxy Watch Ultra 2025 (One UI 8 Watch): "bone mat rivin". Shkaku: te leja "Nearby devices" Samsung-u
   paralajmëronte "designed for an older version of Android" (targetSdk 34); Stoku s'përdor rrjetin lokal as Bluetooth (leja mund të ndalohet).
   - `vendas`: compileSdk/targetSdk 37, **minSdk mbetet 26** (Android 8). `ora`: compileSdk 37, targetSdk 36, minSdk mbetet 30.
   - Mjetet: AGP **9.5.0** (Kotlin i brendshëm: pa pluginin `org.jetbrains.kotlin.android`, pa `kotlinOptions`; jvmTarget nga
     compileOptions 17), Kotlin/Compose plugin **2.4.10**, Gradle **9.6.0** te workflow-et (vendas-apk.yml, ora-apk.yml).
   - Robolectric 4.13 s'e njeh API 37: `vendas/app/src/test/resources/robolectric.properties` → `sdk=34` (pamjet si më parë).
   - Kontrolli i ndryshimeve të sjelljes (API 35-37): edge-to-edge (gati), "mbrapa" parashikues (BackHandler i Compose), rrjeti lokal
     (s'përdoret), PendingIntent IMMUTABLE, pa shërbime në plan të parë, pa sensorë shëndeti, ekranet e mëdha (portreti i PDA-së injorohet
     vetëm në sw≥600dp). Lint: pa gabime të reja; `ResourceType` te EksportiFoto (fontet si raw) u hesht me shpjegim.
   - Ndërtimi, pamjet (Robolectric), lint-i: në rregull te GitHub Actions (telefoni + ora). **S'është testuar në telefon/orë të vërtetë.**
0000000. **v328 (18.11.2026): RRETHI I SHTËPISË I PLOTË NË ÇDO TAB (web tel)**. Pronari (foto): "te tjerat tabs del ngjysm". Faqet e plota
   (Kreu, Afatet, Grupi, Cilësimet, z 21) mbulonin pjesën e `.tab-kreu-rreth` mbi shirit (#tabet z 19); te Malli (pa faqe) dilte mirë.
   `rifreskoTabet` vendos `body.tabet-siper` kur shiriti duket dhe s'ka dritare tjetër sipër (`dialogiISiperm()`), dhe atëherë
   `#tabet` ka z 22. Dritaret e zakonshme (z 20+) e mbulojnë shiritin si më parë. Test: `v327.js` (rrethi i plotë te Kreu/Afatet/Cilësimet).
0000000. **v327 / Android Hyrja 89 (18.11.2026): KREU NË WEB APP TË TELEFONIT + MALLI ME TITULL + KËRKO KUDO**.
   - Pronari: "Edhe ne web app duhet me kon veq ne telefon. Jo ne pc. Edhe logon stoku te malli e hek e len veq tekst qysh o te afatet
     ... ne faqe kryesore ... qite ni search bar. Qe kur te lyp qaty diqka ne krejt projektin me lyp e me ta qit qaty".
   - **Web tel (index.html, jo PC)**: `#dlgKreu` (faqe e plotë, z 21) me logon (`#logoSlika`/`#logoButon` u zhvendosën nga koka te Kreu),
     `#krPershtat`, `#krKerko`, `#krRezultatet`, `#krPjeset`; `#dlgKreuPershtat` dhe `#dlgKreuFolder` (z 22). Shiriti: `#tabMalli`
     (dikur `#tabStoku`), `#btnAfatet`, `#tabKreu` (`.tab-kreu-rreth` 62 px, 16 px mbi shirit), `#btnEkipi`, `#btnOpsione`. Kreu =
     `faqjaBaze()` (`krAktiv()`): hapet në fillim dhe kur mbyllet çdo tab tjetër; `__malliZgjedhur` (tabi Malli) e ndal rihapjen;
     `niveletEHapura` +1 kur Kreu s'është i hapur, që "mbrapa" nga Malli/tabet të kthejë te Kreu. Pjesët si te Android-i, ruhen te
     `stoku:kreu:pjeset` ("id:1,id:0,…"). Koka e Mallit: `#titulli.titulli-faqes` "Malli"; Cilësimet → "Malli" (`tabLista`).
   - **Testet e vjetra**: `teste/pw.js` u vendos `window.__stokuPaKreu` (si `__stokuPaNjoftime`): Kreu s'është faqja bazë dhe `#tabKreu`
     fshihet, që testet të nisin si më parë nga Malli. Testi i Kreut (`v327.js`, `logo-v238.js`) e ndez me `pw.meKreu = true`.
   - **Kërko kudo** (web `krKerko()`, Android `kerkoKudo()` te KreuEkrani.kt): malli (emri/barkodi/furnizuesi), folderat, afatet,
     furnizuesit (nga afatet dhe malli), kolegët e grupit, marketet (merchandiseri), faqet e Cilësimeve; pa dallim shkronjash dhe
     "ë/ç"; deri 5 për grup. Prekja: produkti hapet në folderin e vet, afati te Afatet, furnizuesi = kërkimi te Afatet
     (Android `veprimiIAfateve = "kerko:<emri>"`), Cilësimet (Android `MainActivity.cilesimiKerkuar`).
   - **Android Malli**: pa `EtiketaStoku`, titulli `Text("Malli", tx(26, 700))`. PamjetTest: kërkimi te Kreu (`light-42-kreu-kerkimi`).
0000000. **v326 / Android Hyrja 88 (17.11.2026): KREU + MALLI, KAMERA SI ANDROID, FOKUSI NË KUTI, EKSPORTI SI PDF**.
   - **Android Kreu** (pronari: "ni buton ... me emer loko hiq pa emer so tab kryesor ... kur te bohet login ose me qel android app met qit
     qaty direkt"; ikona: shtëpia pa pikë, ideja 3; "balanco qat buton pak ma posht"): `ui/KreuEkrani.kt`. Shiriti: Malli, Afatet, [Kreu],
     Grupi, Cilësimet; Kreu = rreth 62 dp (`KREU_MADHESIA`) që del 16 dp (`KREU_MBI_SHIRIT`) mbi shirit, unazë me ngjyrën e faqes, i
     gjelbër kur je aty. Hapet i pari (`tabi = "kreu"`), "Mbrapa" kthen te Kreu. 9 pjesë (`PjesetEKreut`): butonat e shpejtë (Skano,
     Afat i ri, Skanim i shpejtë, PDF), numrat e afateve, 3 që skadojnë së pari, grafiku 6 muaj, malli, furnizuesit (jo merchandiseri),
     grupi, marketi (`CipiIMarketit`), ora (vetëm me orë të lidhur). Pa "Mirë se vjen" (pronari). Lart djathtas "Përshtat faqen"
     (`Ik.Pershtat`): çelës për secilën + zvarritja nga ☰, "Si në fillim", "Ruaj"; ruhet te pref `kreu_pjeset` ("id:1,id:0,…", vetëm në
     këtë telefon). Skano: produkti i malli hapet te Malli (`MainActivity.produktiKerkuar`), përndryshe "Afat i ri" me barkodin
     (`MainActivity.veprimiIAfateve` = "i-ri:<barkod>" / "pdf").
   - **"Stoku" → "Malli"** edhe në kod (pronari: "mos ja le emrin stoku ne kod"): tabi `"malli"`, `ui/MalliEkrani.kt` (`MalliEkrani`,
     `FaqjaEMallit`), `Ik.Malli`, Cilësimet → "Malli" (`MalliCilesimet`). **Leja mbetet `"stoku"`** (ruhet te llogaritë, rregullat dhe
     web-i); njoftimet me tabin e vjetër "stoku" hapin Mallin. Emri i aplikacionit "Stoku" s'preket. Web-i/PC s'u ndryshuan.
   - Logoja e kokës (Android): pa `clip(RoundedCornerShape(6.dp))` (i priste qoshet e barkodit, foto e pronarit).
   - **Kamera e web app-it si Android** (pronari: "boxin e barkodit identik si te android appit me vi komplet tbardh edhe tjerat
     funksione"): kutia e bardhë e plotë 78% (`78cqw`, `container-type` te `#kamera`), lartësia 0.55, qoshet 24; X (`#mbyllKamere`,
     teksti vetëm `title`/`aria-label`) lart majtas; `#kameraZoom` + `#kameraDrita` lart djathtas (më parë poshtë, v292); hint nën kuti;
     `.kamera-tekst` poshtë (s'del te Skanimi i shpejtë). `.skan-qoshe` dhe `.kamera-poshte` u hoqën.
   - **Fokusi vetëm brenda kutisë** (pronari: "fokusi i kameres me u kon 100% gjat gjith kohes vetem brenda kutis"): web
     `pikaNeFigure()` (mesi i kutisë në koordinatat e figurës, object-fit cover) → `pointsOfInterest` te `aplikoAutofokusin`, rivendoset çdo
     2.5 s; prekja kufizohet brenda kutisë. Android `Skaneri.kt`: `FocusMeteringAction` (AF + AE, `disableAutoCancel`) te mesi i kutisë,
     madhësia 0.2, çdo 2 s (`FOKUSI_CDO_MS`); prekja `coerceIn` brenda kutisë. **S'është testuar në telefon të vërtetë.**
   - **Dritaret e eksportit si "PDF për printim"** (web tel + Android): Excel me rreshtat "Muaji"/"Furnizuesi" (ikonë + vlerë + shigjetë,
     `#axRreshtat`, `axVlerat()`); "Si foto" me rreshtin "Furnizuesit" (`#aefRr`) që hap listën (`#aefPanel`), në fillim të gjithë të
     zgjedhur; Anulo + Krijo në një rresht. PC: `.sbp input.inp.mono { font-size: inherit; }` (barkodi te "Afat i ri" me shkronja të
     vogla). Teste: `v326.js`; v274/v279/v292 u përshtatën; `PamjetTest` (Kreu, "Malli").
0000000. **v325 / Android Hyrja 87 (17.11.2026): SKANIMI I LOGOS NJË HERË**. Pronari: "nonstop po rrin tu u bo her barkod her logo. Bone
   kshtu kur e hap ... te porta me u shendrru prej barkodit ne logo pas 1 sekonde ... edhe me nejt logo ... masi te bohesh login me pa barkodin
   mas 1 sekonde me dal logo ... nese e mshel ... e e qel mos me u ndrru mo vetem 1 her ... deri ne loginin tjeter". Pa loop: barkod 1 s →
   skanim 1 s → logo (mbetet). Web: keyframes 2 s `both`; hyrja (#porta, `svgLogo('...porta...')`) luan sa herë del; koka luan NJË herë kur
   mbyllet hyrja (ngjarja `stoku-porta-hapur`) nëse s'ka `stoku:logo:skanuar`='1', pastaj e vendos; porta.js e fshin te `hap()` dhe kur hapet
   pa llogari. Faqja bosh e PC-së: vetëm logo. Android: `LogoMeSkanim(luaj, kurNis)` me Animatable 2 s; hyrja `luaj = true`; koka me pref
   `logo_skanuar`; `PortaBrenda` thërret `SkanimiILogos.harro()`. Teste: `v325.js` (v324.js pa kontrollet e loop-it).

0000000. **v324 / Android Hyrja 86 (17.11.2026): LOGOJA ME SKANIM + HYRJA E RE**.
   - **Logoja**: pronari pa 10 GIF "barkodi shndërrohet në logo" dhe zgjodhi 02 (skanimi): "bone sa ma high quality ... edhe tjen nloop
     mos tdoket keq ne nisje edhe mbarim. Kudo qe osht qashtu e madhe logoja". Vala e v322 u hoq krejt (web, Android, ora: `LogoVala.kt`
     u fshinë). Tani te logot e mëdha (koka tel, PC, hyrja; Android koka + hyrja): barkod → vija e gjelbër majtas-djathtas → "stoku."
     (~3 s) → vija → barkod, 6 s në loop. Web `logot.js` (`skanimKudo`, `svgLogo`, `@keyframes stkSkL/stkSkB/stkSkV`, `BARKODI` me PRNG
     seed 7 si GIF-i): dy `<clipPath>` me drejtkëndësha 150 të gjerë që lëvizin me translateX; në kalimet mes pjesëve secili mbulon krejt
     logon ose asgjë, prandaj loop-i s'kërcen. Android `ui/LogoSkanim.kt` (`SkanimiILogos.gjendja(p)` = të njëjtat kohë; `clipRect`).
     "Zvogëlo lëvizjet" (web) / animacionet e fikura (Android): vetëm logoja. Ora: logoja statike (e vogël).
   - **Hyrja**: pronari zgjodhi idenë 1 për PC dhe tekstin "Malli dhe afatet, nën kontroll." (në vend të "Regjistrimi i mallit ...");
     "qesaj pjese mos e le me ju ndrru ngjyra as ne pc as ne web app as ne android app dmth portes": `#porta` ka variablat `--sb-*` fikse
     (e zezë, vjollcë #5b3cf5); Android `NgjyratEPortes` + `PortaTema` (Porta, DukeULidhur). PC (`<html class="sbp">`, ≥ 1000 px):
     `.porta-pc`, majtas `.pk-ana` (logoja me skanim, h1, 3 pika), djathtas `.pk-djathtas` me formën ("Mirë se vjen"); më ngushtë si telefoni.
   - Teste: `v324.js` (v322.js u fshi); v314 (hyrja: 3 shtigje).

0000000. **v323 / Android Hyrja 85 (17.11.2026): "ÇFARË KA TË RE" U RIKTHYE + EXCEL MË I THJESHTË**.
   - **"Çfarë ka të re"**: pronari: "shtoja apet cfare ka te re se pa to spo bojka ... te versioni pc e len veq te cilesimet ... ne web app
     telefon e len te cilesimet afer privatesise ... ne android app ajo dritarja qe tdel kur ka version te ri ... mu kon qfare ka te re
     ... edhe te cilesimet afer privatesise". U rikthyen nga 67ba1be^: `teRejat.js` (+ hyrjet v319 deri v323), `#dlgTeRejat` + `#opsTeRejat`
     (tel + PC, CSS `.tr-*`), Android `TeRejat.kt` (+ Hyrja 81 deri 85), `TeRejatFlete` + rreshti te Cilësimet, `Ik.TeRejat`, lista te
     faqja e përditësimit (`Perditesimi.teReja` nga trupi i Release-it) dhe workflow-i që e shkruan trupin e Release-it nga TeRejat.kt.
     NUK u rikthye shfaqja vetë: web `tregoTeRejat`/`tregoTeRejatKurGati`, Android `TeRejatFlete` te MainActivity (teste/v318.js).
     Numri i versionit te Cilësimet mbetet nga `versioni.js`. Çdo version i ri: hyrje te teRejat.js (web) dhe TeRejat.kt (Android).
   - **Excel**: pronari (foto e Excel-it të PC-së): "statusi ... dite te mbetura, qfare duhet bere, hequr nga rafti si dhe shtuar nga ...
     mos i le as si opsione as ne excel"; "sasia ... me fillu prej anes majt ne qdo excel"; "hiqe per furnizuesit ... krejt i len me ni
     faqe"; foto e Android-it: "Bone thjesht kur e zgjedh excel sikur ne pc". Tani kudo (tel `AX_KOLONAT`, PC `eksportoAfatet`, Android
     `Eksportet.KOLONAT_E_AFATEVE`): Barkodi, Emri i produktit, Sasia (copë), Furnizuesi, Skadon më (merchandiseri pa furnizuesin);
     dritarja e telefonit/Android "Eksporto afatet në Excel" vetëm me muajin dhe furnizuesin (si PC); `stoku:afatet:excel-kolonat` fshihet.
     `xlsx.js` + `Xlsx.kt`: stilet e numrave dhe datave (3, 4, 6, 7, 8) me `<alignment horizontal="left"/>` (çdo Excel); fikstura u rigjenerua.
   - Teste: `v323.js`; `v318.js` tani kontrollon që s'del vetë; v319-tv (pa kontrollin "s'ekziston"), v252 (kolonat e merchandiserit).

0000000. **v322 / Android / ora (17.11.2026): LOGOJA ME VALË (GIF 17)**. Pronari: "bone logon 17 ne krejta ku osht qajo logo qe shkrun
   qashtu gat, amo masi ta kryn me u nal pa u vrejt si loop dmth me perfundu sakt". Shkronjat e "stoku." anohen si valë NJË herë kur
   shfaqet logoja (njëra pas tjetrës 0.08 s, 1.4 s secila; kënde 0 → 9 → -7 → 4 → -1.5 → 0°), pika s'lëviz; mbaron saktë në 0°.
   - Web: `logot.js` (jashtë bllokut DATA): `shkronjat()` ndan shtegun në 5 shkronja (nën-shtigjet afër = një shkronjë, "o" me vrimë),
     `valeKudo()` i ndan logot statike të kokës (telefon, PC; blloku LOGO-FILLIMI mbetet i gjeneruar) dhe `svgLogo()` i jep të ndara
     (hyrja, PC pa faqe); stili `#stkValeStil` shtohet nga JS (`@keyframes stkVale`, pa valë me prefers-reduced-motion).
   - Android: `ui/LogoVala.kt` (`ValaELogos` + `LogoMeVale`): koka ("koka") dhe hyrja ("porta"), një herë për çdo hapje të aplikacionit.
   - Ora: `LogoVala.kt` lexon shtigjet nga `res/drawable/logo_stoku.xml` (pa i kopjuar të dhënat); pa to del fotoja e vjetër.
   - Pikat kyçe janë të njëjta në të tre vendet (teste/v322.js i kontrollon). v314.js: logoja e hyrjes ka 6 shtigje (5 + pika).

0000000. **v321 / Android (17.11.2026): GRUPI, ORA, PDF**. Pronari (5 foto):
   - **"Grupi yt"**: "hekja ngjyren e kalter butonit ... edhe pak ma te vogel komplet": rreshti 48 (ishte 56), "+" pa blu (si "⋮"),
     laps 30, tekstet pak më të vogla (web `.ek-grupi-rresht`, Android `height(48.dp)`). "⋮" tani për çdo koleg (jo vetëm adminët).
   - **"Largohu nga grupi"**: "qite si buton tkuq ... te cilesimet e grupit": s'është më poshtë listës; është në fund të "Cilësimet e
     grupit" si buton me kornizë të kuqe (web: klasa `ora-lidhur__shkeput`, si "Shkëput orën"; id-ja `ekLargohu` mbeti). PC s'ndryshoi.
   - **"Llogaritë e tjera" u hoq krejt** (web tel, PC `ekLlogaritePanel`, Android); ekipa.js e mban `llogariteJashte`/`krejtLlogarite`
     (Emrat i përdor). Ftesa: "+" → shkruan emrin → "Fto" (si më parë). Shih listën e refuzimeve.
   - **Ora e dorës**: "mos me ta qit qato kur perdoruesi veq se osht i lidht me or": `#segOra` fshihet kur ka orë të lidhur dhe hapet
     faqja Galaxy (edhe në iPhone); Android: `if (oret.isEmpty()) Row(...)`.
   - **PC "PDF për printim"**: "Ditët e skanimit" (buton `.inp`) dukej si butoni gri i shfletuesit: `button.inp` hyri te stilet e fushave
     (pc.html + `.sbp button.inp` te stoku-pc.css), me shigjetën e select-it. Select-et e tjera ishin në rregull.
   - **PDF**: "hiqe periudha bone njo sa furnizus jan nqat list": koka s'ka më "Periudha: …"; ka "N furnizues" (`EX.nrFurnizuesve` =
     `EksportiPdf.nrFurnizuesve`: furnizues të ndryshëm me emër), emrin kur zgjidhet një furnizues, muajin vetëm kur zgjidhet një muaj.
   - **5 GIF me logon** (pa e ndryshuar): pika rreh, valë, mbushja, pika kërcen, shkëlqim; u dërguan si skedarë (s'janë në repo).
   - Teste: `v321.js`; u përshtatën v320, v275, v299, grupet-test, grupi-dalja-v246.

0000000. **v320 (vazhdim): "GRUPI YT" I BALANCUAR, "CILËSIMET E GRUPIT", PA NJOFTIMIN PËR KREJT GRUPIN**. Pronari (3 foto):
   "balancoj qeto komplet ... grupi yt me at butonin per shtim ... butonin ndrysho emrin bone me ikon tvogel ... shtoje edhe ni buton me
   tri pika vertikal per cilesime te grupit ... komplet i balancon jo njo e madhe njo e vogel", "menaxho koleget e shtin mrena cilesimeve
   te grupit te qaj butoni ... me tri pika", "e fshin komplet te rrethekumen (Njoftim për të gjithë grupin) ... mos le naj gjurm".
   - Web tel (`app-tel.js`, `index.html`) + Android (`GrupiEkrani.kt`, `Ik.TrePika`): rreshti "Grupi yt" 56 px (fillimisht 72; pronari: "mat
     holl komplet se gjon shum"; web `.ek-grupi-rresht`,
     zoom-i e zvogëlon njësoj): karta + "+" (katror, i kaltër) + "⋮" (katror, i bardhë me kufi; pronari ose administratori).
     "Ndrysho emrin" = laps 34 px brenda kartës (`#ekRiemerto`). "⋮" (`#ekGrupiCil`) hap `#dlgGrupiCil` / `Flete` "Cilësimet e grupit":
     "Menaxho kolegët" (pronari: Bëje admin / Hiq / Fshi) + "Llogaritë e tjera (vetëm administratori)". Te faqja s'janë më.
     `vizatoPanelinEPronarit` → `vizatoMenaxhimin`; dritarja rifreskohet bashkë me grupin; konfirmimi del mbi të (z-index 26 > 24).
     PC: vetëm u hoq njoftimi (paneli "Admini i grupit" mbetet me "Pastro të gjithë aktivitetin").
   - Njoftimi për krejt grupin u fshi (shih "Gjëra që ... refuzuar"): `lajmeroEkipen` (ekipa.js + Grupi.kt), tekstet te
     GrupiLogjika + ekipa.js, `FushaShumeRreshta`, CSS `.ek-admin-njoftim`, `#ekAdminTekst/#ekAdminDergo` (PC). `paLajmerime` (web +
     Android) i fsheh ato të vjetrat. Mbetet vetëm një rresht te Worker-i (`tekstiINjoftimit`, 'lajmerim'): s'thirret më kurrë; hiqe
     herën tjetër kur ndryshon Worker-i (që pronari të mos e ngjisë kodin vetëm për këtë). Fikstura e Kotlinit u rigjenerua.
   - `window.__stokuEkipaK` edhe te app-tel.js (testet). Testet: `v320.js` (i ri); v284, v303, v308, v309 pa 'lajmerim'.

0000000. **v320 / Android Hyrja 82 (17.11.2026): SHKËPUTJA E PAJISJES QË ISHTE E MBYLLUR**. Pronari: "nese e shkeputi nje llogari web
   app ne telefon ose pc funksionon pa problem. po nese du me shkeput nga appi ne android aty nuk po bojka, nuk osht ne list mo pajisja
   po kur hy ne app android nuk ka nevoje me u kyq prap". Shkaku (web + Android): kur aplikacioni/faqja hapej sërish, pajisja e
   KRIJONTE dokumentin e vet nga e para (`set` me krijuarSe), kështu që shkëputja e bërë ndërsa ishte e mbyllur humbiste. Te web-i
   dukej se punon sepse faqja ishte e hapur (dëgjuesi e kapte fshirjen menjëherë).
   - Tani ruhet uid-ja për të cilën pajisja u regjistrua (web `stoku:pajisja:uid`, Android pref `pajisja_uid`). Rihapja me të njëjtën
     llogari = vetëm `updateDoc` (paraSe, emri, lloji, v); nëse Firebase kthen `not-found` = u shkëput → del vetë (si "Dil") me
     mesazhin "U shkëpute nga llogaria nga një pajisje tjetër." Regjistrimi harrohet kur del (Dil, shkëputje, përdoruesi null), që
     hyrja tjetër ta krijojë nga e para. Edhe `rifresko` (çdo 30 min) e kap shkëputjen në të njëjtën mënyrë.
   - Rregullat e Firebase s'ndryshojnë: emulatori i vërtetë kthen `not-found` (jo permission-denied) për update-in me fushat e plota
     (`teste/emu/pajisjet-v319.mjs`, pjesa 5). Kujdes: një update vetëm me `paraSe` do të jepte permission-denied (rregulli kërkon emri).
   - Pajisjet që u shkëputën para këtij përditësimi s'kanë regjistrimin e ruajtur: pas përditësimit shkëputen edhe një herë dhe pastaj
     punon. firebase-tel/pc importojnë `updateDoc`; fs-server.js ka `updateDoc`. Test: v319.js pjesa 6.

0000000. **v319 (vazhdim, 17.11.2026): SHFLETUESIT E VJETËR (LG TV)**. Pronari (foto nga shfletuesi i TV-së LG): paneli i hyrjes dhe
   Cilësimet dilnin si kuti lart majtas, jo në krejt ekranin; teksti ngjitur pas ikonave. Shkaku: shfletuesi i TV-ve (webOS) është
   Chrome i vjetër (rreth 68 deri 79). Nuk i njeh: `inset:` (Chrome < 87), `:is()` (< 88), `:has()` dhe `:focus-visible` (në një listë
   selektorësh e hedhin KREJT rregullin), `gap` te flex-i (< 84). E njëjta gjë ndodh në telefonat e vjetër Android dhe TV të tjerë.
   - `inset: 0` → `top: 0; right: 0; bottom: 0; left: 0` (porta.js, index.html, pc.html); `:is(...)` u shpalos (stoku-pc.css, pc.html);
     `:has()` dhe `:focus-visible` në rregulla veç e veç (stoku.css, stoku-pc.css, pc.html). RREGULL: mos i përdor këto në CSS-në tonë.
   - `vjeter.js` (i ri, në kokë të index/pc + SHELL): VETËM kur flex-gap mungon, i shënon kontejnerët flex me gap (`pg-r`/`pg-c` +
     `--pg`) dhe fëmijëve u jep `pg-pas` (margin pas) ose `pg-para` (pas tekstit të lirë); MutationObserver + kontroll pas klikimit.
     Shfletuesit e rinj: s'bën asgjë. `color-mix()` (3 te index.html) mbetet: vetëm ngjyrë, s'e prish faqen.
   - Test `teste/v319-tv.js` (pa inset/:is/:has në listë; pa flex-gap hapësira mes ikonës dhe tekstit mbetet). Pa test në TV të vërtetë.
   - Rregulli `pajisjet` u fut edhe te blloku i plotë "## Rregullat e Firestore" (brenda `match /perdoruesit/{uid}`); pronarit iu dha
     krejt blloku për ta ngjitur. Provuar në emulatorin e vërtetë: `teste/emu/pajisjet-v319.mjs` (KREJT OK).
   - Pronari: "Qfar ka te re u fshi, kontrollo 100% projektin": mbetej te `privatesia.html` ("Ndryshimet e mëdha njoftohen te
     \"Çfarë ka të re\"") u hoq; data 17 nëntor 2026; privatësia tani përmend edhe "Pajisjet ku je i kyçur". README e Android-it
     u pastrua; klasa `ops-nav-terejat` → `ops-nav-privatesia` (pc.html); `njoftoTeRejat` → `njoftoLlogaritEReja` (Admini.kt, llogaritë
     e reja te administratori, s'kishte lidhje). v319-tv.js kontrollon krejt skedarët e git-it (pa komentet) që "Çfarë ka të re" s'mbetet.

0000000. **v319 / Android Hyrja 81 (17.11.2026): PAJISJET E LLOGARISË, KALENDARI I PDF-SË, EKSPORTO SI IMPORTO, GRUPI, IKONA E WEB APP-IT**.
   Pronari (5 foto + foto e ikonave):
   - **Pajisjet ku je i kyçur** (Cilësimet → Llogaria; web tel `#llPajisjet`, PC, Android `PajisjetEMia`): `pajisjet.js` (i ri) / `Pajisjet.kt`.
     Firestore `perdoruesit/{uid}/pajisjet/{id}` = { emri ("Chrome në Android", emri i telefonit te Android-i), lloji tel|pc|android,
     krijuarSe, paraSe (rifreskohet ≤ 1 herë në 30 min), v }. Id-ja e pajisjes: localStorage `stoku:pajisja:id`, Android pref `pajisja_id`.
     "Shkëput" = fshirja e dokumentit; pajisja e dëgjon dokumentin e vet dhe kur zhduket (pasi është parë) del vetë (si "Dil") me
     mesazhin "U shkëpute nga llogaria nga një pajisje tjetër." "Dil" e fshin dokumentin e vet. **RREGULLI I RI (pronari e shton te
     Firebase, brenda `match /perdoruesit/{uid}`, pranë `match /njoftimet/{nid}`)**:
     ```
     match /pajisjet/{p} {
       allow read, delete: if request.auth != null && request.auth.uid == uid;
       allow create, update: if request.auth != null && request.auth.uid == uid && !uFshi(uid)
         && request.resource.data.keys().hasOnly(['emri', 'lloji', 'krijuarSe', 'paraSe', 'v'])
         && request.resource.data.emri is string && request.resource.data.emri.size() <= 80;
     }
     ```
     Pa rregullin, lista s'ngarkohet ("Duke i ngarkuar pajisjet…") dhe asgjë tjetër s'prishet. Kufiri: Firebase s'mund ta nxjerrë
     me forcë një pajisje pa internet; ajo del sapo të lidhet.
   - **PDF "Ditët e skanimit"** (në vend të "Shtuar", që pronarit i dukej pa kuptim): kalendar nën rresht (EX.kalendari te eksportet.js;
     Android `KalendariIDiteve`), preken ditët një nga një (sa të duash) kur janë shtuar afatet; ditët pa afate s'preken; "Pastro".
     Asnjë ditë = të gjitha. PDF-ja s'shkruan më "Shtuar: …" te rreshti i të dhënave.
   - **Eksporto si Importo**: butoni "Eksporto" te Afatet hap dritaren `#dlgAfEksporto` (Android `EksportoFlete`) me titull, tekst dhe
     tre rreshta me ikonë (Excel, PDF për printim, Si foto), jo më menynë e vogël (`#afExcelMenu` tani është lista brenda dritares).
   - **Grupi** (web tel + Android; PC pa ndryshim): Përmbledhja pa fjalinë e madhe "N produkte skadojnë këtë javë", në vend të saj
     shiriti me numra si te Grupi → Afatet (Në raft, Skaduara, Këtë javë, Afër, Hequra); Aktiviteti me të njëjtin shirit (Skadojnë sot,
     Skaduara, Hequr sot); Kolegët: "Fto një shok në grup" s'është më seksion i hapur, "Grupi yt" më e ngushtë me butonin katror
     (një njeri me plus) që e hap/mbyll fushën e ftesës; "Pastro të gjithë aktivitetin" u zhvendos në fund të Aktivitetit (admini i grupit).
   - **Ikona e web app-it** (pronari: e Android-it "perfekt", e web-it me shkronja më të mëdha): `logo/stoku-icon-maskable.svg` (e re,
     nga `teste/logot-gjenero.py`) e mbulon rrjetën 108 nga 10.8 deri 97.2 (86.4), që kur Chrome-i e pret, shkronjat dalin si te Android-i;
     manifest ?v=90, maskable ?v=6. iPhone (apple-touch-icon) kishte tashmë të njëjtat përmasa. Ikona e re del pasi Chrome-i ta
     përditësojë (disa ditë) ose kur web app-i hiqet e shtohet sërish.
   - Teste: `teste/v319.js` (i ri); u përshtatën v274, v275, v277, v278, v280, v287, v299, v300, v301, v312, v317, v318, v226-manifest,
     PamjetTest; fs-server.js njeh `perdoruesit/{uid}/pajisjet`.

0000000. **v318 / Android Hyrja 80 (17.11.2026): "ÇFARË KA TË RE" U FSHI KREJT**. Pronari: "A mujna me fshi 100% cfare ka te re se so ka
   vyn kurgjo?". MOS E RIKTHE (shtuar te "Gjëra që përdoruesi i ka refuzuar").
   - Web: u fshi `teRejat.js` (lista, `teRejatPas`, `FJALET_E_LEJEVE`), dritarja `#dlgTeRejat` (tel + PC) me CSS-in `.tr-*`, rreshti/butoni
     `#opsTeRejat` te Cilësimet, shfaqja vetë në hyrje dhe `lejaPerTeRejat`. Pajisjet e fshijnë `stoku:te-rejat:pare` në hapje.
     Versioni te Cilësimet ("Stoku 1.64.0") vjen tani nga `versioni.js` (`{ v, emri }`, rrite me çdo version të web-it).
   - Android: u fshi `TeRejat.kt`, `TeRejatFlete` (Cilësimet + dritarja pas përditësimit te MainActivity), ikona `Ik.TeRejat`, lista
     "ÇKA KA TË RE" te faqja e përditësimit (`Perditesimi.Gjendja` pa `teReja`); `StokuApp` fshin pref-in `te_rejat_pare`.
   - `vendas-apk.yml`: trupi i Release-it vetëm me përshkrimin (pa "Çka ka të re" nga TeRejat.kt).
   - CLAUDE.md: hapi 4 i punës në web tani = rrit `versioni.js` (jo më hyrje te teRejat).
   - Teste: `teste/v318.js`; u hoqën kontrollet e teRejat nga testet e vjetra (v253 deri v291, lejet-e2e/pc, marketet-v241, v258,
     v317), v216-test dhe v311 përdorin dritare tjetër (dlgKonfirmo / dlgAfPdf), vizitor-test kontrollon që dritarja s'ekziston.
   - Siguria (pronari solli 3 pika nga ChatGPT): (1) lejet zbatohen vetëm në aplikacion: e njohur dhe e pranuar (shih "Të mbetura"
     te v234); rregullat `dyqane/{kodi}` lejojnë vetëm pronarin e dyqanit ose administratorin, pra një llogari e kufizuar mund të
     ndryshojë me API vetëm dyqanin e VET. (2) firebase-pc.js përdor vetëm `auth.currentUser.uid` / uid-në e vet; rregullat e mbrojnë.
     (3) çelësi API i Firebase-it është publik sipas dizajnit. Asnjë ndryshim i rregullave.

0000000. **v317 / Android Hyrja 79 (16.11.2026): PDF E AFATEVE PA FUND, MË E VOGËL, FILTRI "SHTUAR"**. Pronari (foto e PDF-së dhe e dritares):
   "Hiqja krejt qeto mos le kurgjo ne fund te fletave te eksportume si pdf afate", "gjeje arsyjen pse pdf e web appit ntel ka ma shum kb
   ndersa ajo e android app ka ma pak kb", "hiqe gjendjen qite ni opsion me mujt me eksportu nkohen kur jan shtu afatet ... me zgjedh dita ti vet".
   - Fundi: u hoq "https://stoku.site" (web `apPdf` te eksportet.js + `EksportiPdf.kt`); asgjë poshtë në asnjë faqe. Faqja 1 tani shkon deri te
     FUND 290 si faqet e tjera: plani 34 + 37 + … rreshta (më parë 33 + 37).
   - Madhësia: jsPDF krijohej pa `compress: true`, pra vizatimet e faqeve DHE logoja (PNG) ruheshin pa u ngjeshur: PDF me 11 afate ~660 KB,
     me 80 afate ~725 KB. Tani ~26 KB / ~32 KB. `PdfDocument` i Android-it i ngjesh gjithmonë, prandaj ishte më e vogël. Testet e lexojnë
     tekstin me `teste/pdf-tekst.js` (i hap rrjedhat me zlib). PDF-të e tjera te app-pc.js (2169, 2288) janë ende pa compress (s'u prekën).
   - "Gjendja" → "Shtuar" (web telefon, PC, Android): Të gjitha, Sot, Dje, 7 / 14 / 30 ditët e fundit, Zgjidh datat (Nga / Deri: web
     `<input type="date">` #apNga/#apDeri te #apDatat; Android `DatePickerDialog`). Sipas `krijuarSe` (ora e Kosovës te web-i, zona e
     telefonit te Android-i). Të hequrat s'hyjnë kurrë; afatet pa `krijuarSe` vetëm te "Të gjitha". PDF-ja shkruan "Shtuar: …" te rreshti
     i të dhënave. Logjika e pastër: `EX.SHTUAR / intervaliShtuar / shtuarOk / tekstiIntervalit` te eksportet.js = `EksportiPdf.SHTUAR /
     intervali / filtro / tekstiIntervalit` (v317.js krahason listat).
   - Teste: `teste/v317.js` (i ri); u përshtatën v275, v299, v300, v301, v311, v313 dhe PamjetTest.eksportiPdf.

0000000. **v316 / Android Hyrja 78 / ora / Worker 173 (16.11.2026): ORA E DORËS**. Pronari (4 foto, aprovoi propozimet):
   (1) "kur osht i lidht me oren ... me te tregu me qfar ore osht e lidh e detaje tjera e jo me ta qit apet me u lidh me tjeter, edhe me
   mujt me shkput prej appit tel": Cilësimet → Ora e dorës: karta "Ora është e lidhur" (modeli, llogaria, u lidh, hera e fundit aktive,
   versioni) + "Shkëput orën" (prek dy herë); kutia e kodit vetëm pa orë. Web tel `rifreskoOret`/`vizatoOret` (#oraLidhur, #oraLidhKuti),
   Android `OraELidhurKarta`/`Push.oretELidhura`. Worker 173: `/ora/kodi` merr `model`, `v`; `ora-tok` ruan `model`, `v`, `aktiv`
   (`/ora/sot?v=&m=` e përditëson më së shumti një herë në orë, kufiri i shkrimeve KV); `/ora/oret`, `/ora/shkeput-tel {id = 16 shkronjat e
   para të hash-it}`, `/ora/emri`. Serveri i vjetër: faqja mbetet me kodin (s'del gabim). (3) "kur dikush po e ndrrojke username ... me
   ta qit userin e ri": `/ora/emri` pas ndryshimit të emrit (`pasNdryshimitTeEmrit`, Android `ndryshoEmrin`) dhe kur hapet faqja e orës.
   (2) ora: "8 deri 30 ditë" = `ChipGrupi` (hapet `Pamja.Grupi("muaji")`); (4) pa "PËR T'U HEQUR · N"; kur s'ka të skaduara, sot as këtë
   javë: "✓ Asgjë për t'u hequr këtë javë" me të gjelbër. Kontrolli i orës: 401 te `/ora/sot` fshin edhe `krejt`; ora dërgon modelin
   (`Settings.Global device_name`) dhe versionin. **Pronari: ngjite `worker/stoku-push.js` (versioni 173) te Cloudflare.**
   Teste: `teste/v316.js`, `teste/wp/ora-oret-prova.mjs`.

0000000. **v315 / Android Hyrja 77 (16.11.2026): HEQJA NGA RAFTI PAS KËRKESËS + NGJYRAT (CYAN, PORTOKALLI, IKONAT "B")**.
   (1) Pronari: "ja qova e heki prej rafti erdh njoftimi po produkti hala osht si ne raft nfaqe te afatet": kur kolegu shtyp "E hoqa
   nga rafti" (`kryejKerkesen`), kërkuesi merr "kerkese-kryer" (njoftim + ngjarje me `kerkuesUid`), por afati i tij s'ndryshonte.
   Tani `zbatoKerkesatEKryera` (ekipa.js, kontrolluesi; Android `Grupi.zbatoKerkesatEKryera`) i shënon "hequr" (hequrNga = kolegu)
   afatet që përputhen sipas `afatetEKerkesesKryer` (barkodi + data kur dihet; emri kur s'ka barkod; jo të hequrat, jo ato të
   ndryshuara pas kryerjes), një herë për kërkesë (`stoku:ekipa:kerkese-kryer:{uid}` / pref `kerkese_kryer_{uid}`). Konfirmim shtesë
   para dërgimit s'u shtua (pronarit iu propozua; dërgimi është vetë konfirmimi). Test: `kerkese-test.js` (pika v315), `v315.js`.
   (2) Ngjyrat (pronari: "heke trendafil shtoja njo tportokallt ... mokë ndrroje me cyan", zgjodhi idenë "B" "edhe per white mode"):
   e errëta 6 Mokë → Cyan, 10 Trëndafili → Portokalli; e çelëta 10 Trëndafili → Portokalli (`teste/temat-gjenero.py`). Miniatura e
   temës = "stoku." (ink, pika accent) + butoni accent (`temat.js` `miniatura`, `.tm-w`; Android `MiniaturaETemes`). Kush kishte
   Mokën / Trëndafilin merr Cyan / Portokallin (i njëjti numër). (3) Ikona e Stoku-t të instaluar nga Chrome/Safari s'ndërron sipas
   temës (kufizim i shfletuesve): Chrome e përditëson vetë pas 1-3 ditësh (ndoshta me pyetje), Safari jo (hiqet e shtohet sërish).

0000000. **v314 / Android Hyrja 76 / ora (16.11.2026): LOGOJA ME SHKRONJA, IKONA E ERRËT / E ÇELËT, PA 25 LOGOT**. Pronari (foto e kokës):
   "hiqja ikonen ndersa bone si logo me shkronja te mdhaja ... komplet qat hapsir edhe boxin permas hiqja", "mush krejt qat hapsir ne
   pc", "nr 4 osht perfekt per ikonat" e pastaj "bone 4-shin kur e ka perdoruesi dark mode ... 5-shin e bon ne white mode", "te
   cilesimet pamja qato logot komplet fshij", "useri qe osht te logo ... mos tdalin qaty mo", "mos harro edhe te hyrja ... qite logon",
   "sigurohu qe mu ndrru edhe ikona e jashtme e appit kur zgjidhet dark mode ose white mode". (1) **Logoja** = "stoku." (Onest 800,
   pika e gjelbër #16a34a / #4ade80) pa shenjë: koka (telefon 152 px; PC sa krejt anësorja, `.stk-logo--pc` 100%), hyrja (porta
   172 px, Android `LogoEPlote`), faqja bosh e PC-së, PDF/foto, ora (`logo_stoku.xml`). `.stk-etiketa` pa kuti, emri (`#sbDyqani`,
   `#sbpBrandNen`) i fshehur me CSS (elementet mbeten për JS); Android `EtiketaStoku` vetëm Image. (2) **Ikonat**: nr. 4 (e zezë
   #14161b, "stoku." e bardhë) dhe nr. 5 (e bardhë, "stoku." e zezë); në madhësi të vogla (favicon, njoftimi, komplikacioni, fundi i
   fotos) "s.". Web: favicon-i ndryshon me `data-tema` (logot.js `rifreskoFavicon`, MutationObserver); ikona e PWA-së së instaluar
   (manifest, apple-touch) s'mund të ndryshojë sipas temës: mbetet e errëta. Android: `activity-alias` `.IkonaErret` (parazgjedhja) /
   `.IkonaCelet` (`mipmap/ic_launcher_celet`), `IkonaJashtme.perditeso` te `MainActivity.onStop` sipas `Opsionet.tema` (auto =
   tema e telefonit). Me përditësimin e parë launcher-i mund ta heqë ikonën nga ekrani bazë (komponenti i ri); kur ndërrohet tema,
   disa launcher-a e vendosin ikonën te lista. Ora: vetëm e errëta (ora s'ka temë të çelët). (3) **Pa 25 logot**: hiqen `vizato`,
   `#pamjaLogoja`, `#opsLogoja`, `data-logo`, `stoku:logoja` (fshihet), `pamja.logo` (s'shkruhet, injorohet), Android `GrupiLogos`,
   `Opsionet.logoja`, `ikonaStoku`; `logo/stoku-mark.svg` u fshi. Gjeneruesi `teste/logot-gjenero.py` u rishkrua (pa shenjën).
   Testet: `teste/v314.js` (i ri); `v313.js` pa kontrollet e logove; `v268.js` (kërkimi nga 72), `v226` (manifest ?v=89).

0000000. **v313 / Android Hyrja 75 / ora (16.11.2026): LOGOJA 60 ME 25 NGJYRA + NJOFTIMET E DETYRUESHME MË TË FORTA**. Pronari zgjodhi
   nga 100 setet e Claude Design (artefakti "Stoku: 100 logo dhe ikona") setin **60 "Lista e kontrollit"** dhe kërkoi: "Boni krejta qeto
   te cilesimet > pamja ni opsion minimized ... me ju bo synced ne llogari ... Si tbohen login me ju kthy edhe me ju vendos kudo".
   (1) **Logoja 60 e parazgjedhur kudo** ("60" e gjelbër: sfond #2e7d4f, shenja e bardhë, theksi #d9f99d; fjala "stoku" + pika, Onest
   800): ikonat e web-it (favicon, PWA, maskable, apple-touch, badge), ikona e Android-it (sfondi `ikona_sfondi` #2E7D4F, para,
   njëngjyrëshja e re `ic_launcher_monochrome`, `ic_njoftim`), ora (ikona, Tile, komplikacioni, `logo_stoku.xml` te ekrani i lidhjes).
   (2) **25 kombinime** ("60", "60-1" … "60-24") te Cilësimet → Pamja → **Logoja** (grup i mbyllur si "Ngjyrat"; web tel `#pamjaLogoja`,
   PC `#opsLogoja`, Android `GrupiLogos`). Ruhet në pajisje (`stoku:logoja` / pref `logoja`) dhe te llogaria
   (`perdoruesit/{uid}.pamja.logo`, ekipa.js `pamjaEPastert`/`pamjaNjejte`, Android `Llogaria` + `Opsionet.logoja`); kthehet pas hyrjes.
   Zbatohet në kokë (`.stk-etiketa`: logoja në vend të "STOKU" + barkodit), hyrje (porta, edhe para hyrjes: zgjedhja e pajisjes),
   skedën e shfletuesit (favicon dinamik `data:`), faqen bosh të PC-së, PDF/foto (web `StokuLogot.vizatoLogon`, Android
   `EksportiFoto.logo`) dhe ngjyrën e njoftimeve të Android-it. Ikona e aplikacionit në ekranin bazë (web/Android/ora) mbetet "60"
   për të gjithë (ndërrimi i ikonës në Android me activity-alias e heq ikonën nga ekrani bazë në shumë telefona).
   **Si është ndërtuar**: `teste/logot-gjenero.py` (fontTools + HarfBuzz + skia-pathops, `pip` në një venv jashtë repo-s) e rrafshon
   shenjën (vijat → forma, prerjet → vrima të vërteta) dhe e shkruan VETËM ai: `logot.js` (DATA), `css/stoku-logot.css` (ngjyrat sipas
   `data-logo` + `data-tema`), logon e kokës te index/pc (midis `<!-- LOGO-FILLIMI -->`), `logo/*.svg`, `ui/Logot.kt`, XML-të e Android-it
   dhe të orës; PNG-të pastaj me `node teste/logot-png.js`. `fillimi-*.js` e vendos `data-logo` para vizatimit. Ikonat `?v=4`
   (badge `?v=2`). (3) **Njoftimet** (pronari: "nese i ka nal njoftimet ma heret lypja edhe bonja te detyrushme secilit ... mos e le me
   kalu ne dritare tjeter pa i aktivizu"): "Njoftimi ditor" (kush ka lejen e afateve) s'fiket më (çelësi e refuzon me toast) dhe dritarja
   e detyrueshme pyet edhe kur leja është dhënë, por njoftimi ditor është i fikur (`ditoriMungon`, web + Android); kur ndezja dështon
   nga serveri/interneti, pushon 30 min; kur shfletuesi/telefoni s'e pranon push-in ("pa-push", p.sh. pa shërbimet e Google), 24 orë.
   Android: kanali "Njoftimet e Stoku-t" i fikur = "bllokuar"; kontrolli edhe sa herë kthehet në aplikacion (ON_RESUME). iPhone në
   Safari (iOS 16.4+, pa Stoku në ekranin bazë): dritarja tregon si shtohet në ekranin bazë (pa buton, s'kalon); iOS më i vjetër dhe
   shfletuesit pa njoftime (p.sh. brenda Facebook-ut, PDA me shfletues të vjetër) s'detyrohen. PC dhe vizitori: si më parë, pa detyrim.
   (4) **PDF/foto e afateve** (pronari, foto e fundit të faqes 1 me rrathë rreth "Krijuar me Stoku · https://stoku.site · data, ora" dhe
   "Faqja 1 nga 3": "edhe qajo 'krijuar me stoku' hiqe kto veq webin leje"): poshtë faqes 1 vetëm `https://stoku.site` (majtas, si më
   parë; pa "Krijuar me Stoku", datën me orën dhe "Faqja 1 nga N"; data mbetet lart djathtas), web `apPdf` + `EksportiPdf.kt`; faqet 2+
   pa fund si te v300. Fotoja (`aefVizato` + `EksportiFoto.kt`): "stoku.site" pa "Krijuar me Stoku" (pjesa/ora djathtas mbeten).
   Testet: `teste/v313.js` (i ri); të përshtatura: `v304.js` (me leje + njoftim ditor të ndezur s'del dritarja), `orari-test.js` (prekja
   s'e fik më; e fikura provohet pa orar në pajisje), `v226-manifest-test.js` (manifest `?v=88`), `v309.js` (gjerësia e logos në PDF
   `4.2 * apRaporti()`), `v310.js` (vetëm grupet e ngjyrave `.tm-grupi[data-k]`), `v275.js`/`v299.js`/`v300.js`/`v311.js` (fundi i
   PDF-së vetëm adresa), `v268.js` (etiketa me logon 22 px është 54 px si `EtiketaStoku`: kërkimi nga 80, më parë 94). Regresioni
   `teste/regresioni-v313.txt` (në dy gjysma: 69 testet e para para ndryshimit të PDF-së, që s'i prek): si v312, përveç `v313.js`
   të ri. S'ka rregulla të reja Firebase.

0000000. **v312 / Android Hyrja 74 (15.11.2026, pronari: "te permbledhja zgjedhe 3shin", "bone 2shin te afatet", vetëm telefon: web + Android,
   jo PC)**: Grupi → Përmbledhja: 6 pllakat (`af-permb ek-permb-nr` / `RrjetaEPllakave`) u zëvendësuan me një fjali të madhe
   (`.ek-rez`, `FjaliaERezymese`): e kuqe "N produkte kanë skaduar" (etiketa "Vëmendje") kur ka të skaduara, e verdhë "N produkte
   skadojnë këtë javë" kur ka (`st.javes`), e gjelbër "Asnjë produkt nuk skadon këtë javë"; poshtë "84 në raft, 46 afër skadimit,
   15 të hequr këtë muaj" me numra të prekshëm (hapin të njëjtat lista si pllakat: `ekHapAnetarin`). Grupi → Afatet: 4 pllakat-filtra u
   zëvendësuan me shirit segmentuar me 5 pjesë (`.ek-segm`, `ShiritiSegmentuar`): Të gjitha (`n.aktive`), Skaduara, Afër, Rregull,
   Hequra; `ekFiltri = null` = Të gjitha. PC (`app-pc.js`) pa ndryshim. Pronari e refuzoi një ri-organizim të plotë të Grupit
   (shih "Gjëra që përdoruesi i ka refuzuar"). Test: `teste/v312.js`.
0000000. **v311 / Android Hyrja 73 (15.11.2026, pronari: "ngjyren qe e zgjedh useri me majt men kur del e kur bohet login apet, synced mu kon
   kudo ne web app edhe android app"; "stoku.site shtoja https"; "ajo vija nuk bohet slide posht ... nese e bo slide shpejt me u hek
   direkt"; "kto bone si box nmes te ekranit")**: (1) **Pamja te llogaria**: `perdoruesit/{uid}.pamja = { tema, e, c, t }` (tema
   auto|light|dark, e/c = ngjyra e errët/e çelët 1..10). Rregullat e `perdoruesit` e lejojnë pronarin të shkruajë çdo fushë
   përveç `emri`: S'DUHEN rregulla të reja. `ekipa.js`: cloud `degjoPamjen` (injoron jehonën `hasPendingWrites`) / `ruajPamjen`,
   kontrollues `nisPamjen` (nis bashkë me ftesat; cloud-i fiton kur ka vlerë; pa vlerë dhe pajisja ka zgjedhje jo të parazgjedhura
   → ngarkohet) dhe `pamjaNdryshoi` (thirret nga app-tel/app-pc kur përdoruesi ndryshon temën ose ngjyrat); `o.pamjaTani` /
   `o.vendosPamjen` janë të aplikacionit (tel: `stoku:tema` + `stoku:ngjyrat`; PC: `ops.tema` + `stoku:ngjyrat`). Android:
   `Llogaria.degjoPamjen` / `ruajPamjen`, `Opsionet.tema` (StateFlow, më parë `remember` te MainActivity) / `vendosTemen` /
   `zbatoPamjenNgaLlogaria`. (2) PDF e afateve: "Krijuar me Stoku · https://stoku.site · …" (web + `EksportiPdf.kt`; fotoja e
   eksportit mbeti me "stoku.site"). (3) **Dritarja e njoftimeve** (`#dlgNjoftimet`, e detyrueshme) = kuti në mes të ekranit, pa
   vijën, e ridizajnuar: "Njoftimet janë të detyrueshme, sepse Stoku të lajmëron:" + tre rreshta me ikonë me ngjyrë (e verdhë "për
   produktet që skadojnë sot", e kuqe "për produktet që kanë skaduar", blu "për kërkesat dhe njoftimet e grupit"), pa "(edhe në orë)";
   e njëjta pamje te Android (`NjoftimetUI.kt`). (4) **Rrëshqitje poshtë** për dritaret "bottom sheet" (`app-tel.js`, pas
   MutationObserver): nga vija/koka ose kudo kur përmbajtja është në krye; mbyllet me `mbyllShtresenMeTeFundit` (si "mbrapa", vetëm
   dritarja e sipërme); prag min(120 px, 30% e lartësisë) ose shpejtësi > 0.5 px/ms; përjashtim: dlgOpsione, dlgAfatet, dlgEkipi,
   dlgNjoftimet, `.faqe-e-plote`. Test: `teste/v311.js` (prekje të vërteta me CDP).
0000000. **v310 / Android Hyrja 72 (15.11.2026, pronari: "qomi 10 per dark mode 10 per white mode ... te cilesimet > pamja", pastaj
   "bone opsion me hi nto ... ato dark mode i qet veq te dark mode ... bone mu bo expand edhe minimize", "si duket hiqe komplet")**:
   20 temat e ngjyrave nga NJË burim: `teste/temat-gjenero.py` (lista e ngjyrave + rregullat e ngjyrave të prejardhura) shkruan
   `css/stoku-temat.css` (blloqe `:root[data-tema="dark"][data-ngj-e="2..10"]` / `[data-tema="light"][data-ngj-c="2..10"]` që
   mbishkruajnë tokenat `--sb-*`), listën `DATA` te `temat.js` (midis `TEMAT-FILLIMI` / `TEMAT-FUNDI`) dhe `ui/Temat.kt`. Tema 1
   (Mesnata, Letër) = ngjyrat e deritanishme (pa bllok). Kur ndryshon një ngjyrë: gjeneruesi + rrit ?v= (testi v310 kontrollon që
   skedarët janë të freskët dhe që Android = web). Zgjedhja vetëm në pajisje: localStorage `stoku:ngjyrat` = `{"e":N,"c":N}`
   (telefon + PC në të njëjtin shfletues), Android prefs `ngjyrat_e` / `ngjyrat_c` (`Opsionet`). `fillimi-tel.js` / `fillimi-pc.js`
   vendosin `data-ngj-*` para vizatimit; `temat.js` `zbato()`, `vizato(vendi, menyra, kurNdryshon)`, `sfondi()` (meta theme-color),
   `emri()`. Cilësimet → Pamja (tel `#temaNgjyrat`, PC `#opsNgjyrat`, Android `GrupiNgjyrave`): rreshti "Ngjyrat" hapet/mbyllet;
   "E errët" vetëm 10 të errëtat, "E çelët" vetëm 10 të çelëtat, "Automatike" dy rreshta. Shembulli i afatit te Pamja ("Si duket")
   u hoq (tel + Android). Menyja e telefonit: "E errët · Oqeani". Test: `teste/v310.js`.
0000000. **v309 / Android Hyrja 71 (15.11.2026, pronari: "userat qka i kom pas ma heret boni me kon t'zont ... nese une si administrator
   e fshij bone me u liru qaj username"; adresa "#/grupi"; skedarët nga telefoni në vendin e duhur; PDF e afateve)**:
   (1) **Emrat e zënë**: koleksioni `emrat/{emri}` → `{ uid, ndryshuarSe }` (që nga v302 për ftesat) tani i rezervon emrat. Emri i
   vjetër s'fshihet më kur ndryshon emrin (`ekipa.js` `regjistroEmrin`, `Llogaria.kt`); i zëni s'mbishkruhet (krijohet vetëm kur
   s'ekziston). Regjistrimi (`firebase-tel/pc.js` `pronariIEmrit`, `Llogaria.kt`) refuzon emrin e zënë ("Ky emër përdoruesi është i
   zënë"); ndryshimi i emrit lejohet vetëm te emri i lirë ose te një emër i vetes. Administratori (vetëm uid) i zë vetë emrat e vjetër
   (`zeEmratEVjeter`: `EMRAT_E_VJETER` = `mendurberisha` → ADMIN_UID, emrat e tanishëm të llogarive, aliaset me një uid të vetme te
   `Emrat`; localStorage `stoku:emrat:zene`, Android pref `emrat_zene`). Fshirja e llogarisë nga administratori (`fshijLlogarine`, web +
   `Admini.kt`) i fshin krejt `emrat` me atë uid, pra emrat lirohen. S'ka buton "liroje emrin". **Rregullat e reja të `emrat`** (te
   blloku i rregullave më poshtë) duhet t'i vendosë pronari; deri atëherë leximi pa hyrje mund të dështojë dhe kontrolli lejon (s'bllokon).
   (2) **Adresa e PC-së** `#/grupi`, Kolegët `#/grupi/koleget` (pronari e lejoi vetëm adresën); `#/ekipa...`, `#/ekipa/anetaret`,
   `#ekipa-...` (njoftimet, sw.js) punojnë njësoj. Identifikuesit e të dhënave (`stoku:ekipa:*`, "ekipa", `anetaret`) s'ndryshuan.
   Tekstet: "Kolegët e grupit tënd" (privatesia.html), "(ishe ende në grup)" (web + `GrupiEkrani.kt`).
   (3) **Skedarët nga telefoni te PC-ja**: `app-pc.js` `eSkedarAfatesh` (titulli "Afatet" ose emri `afatet_...`) → te Afatet (pllaka
   `afPllSkedaret`, skeda `afTabSkedaret`, lista `afSkedaretTel`), të tjerët te Stoku → Përmbledhja; telefoni (`kuNePc`) dhe
   `EksportetUI.kt` thonë ku del. (4) **PDF e afateve** (`eksportet.js` `AP.MESI` = 18.5, `EksportiPdf.kt` `MESI`): titulli me rreshtin
   "Periudha" si bllok në mes të faqes (matur: 105 mm), logoja, blloku dhe data me të njëjtën qendër vertikale (18.5 mm); tabela në
   vend. Test: `teste/v309.js`.
0000000. **v308 / Android Hyrja 70 (15.11.2026, pronari: "kudo qe ka gjurm qaj person qe e ka ndrru emrin me dal me emer te ri ...
   i njejti person osht lidhi me uid")**: emri i TANISHËM kudo, vetëm gjatë shfaqjes (të dhënat në Firestore s'ndryshohen). `ekipa.js`:
   `Emrat` (localStorage `stoku:emrat:v1`: `aktual` uid → emri i tanishëm nga anëtarët/vetja/llogaritë e administratorit; `aliaset`
   emri i vjetër → uid-të, mësuar nga çdo dokument me uid + emër: ngjarjet, njoftimet, ftesat, pikat), `emriAktual`, `meEmratAktuale`
   (çiftet uid/emri, pronariUid/pronariEmri, kerkues…, anetari…, per…, nga…, nePritje…, pronar…, uid/perdoruesi; pikat
   krijuarNga/krijuarNgaEmri; fushat vetëm me emër krijuarNga, hequrNga, ftuarNga, kontrolluarNga, nga[], kerkuesEmri, pronarEmri
   ndërrohen VETËM kur emri i ka përkitur një uid-je të vetme, që një emër i liruar e i marrë nga dikush tjetër të mos ngatërrohet).
   Kontrolluesi: ngjarjet, njoftimet, afatet e kolegëve, ftesat, kërkesat, grupiInfo, kërkimi i grupeve; ri-zbatohet kur ndryshojnë
   anëtarët. Web: `EN(emri, uid)` te "Shtuar nga", regjistri, fletët, pikat, lejet, eksporti. Android: binjaku
   `GrupiLogjika.HartaEEmrave/emriAktual/meEmratAktuale/ciftetEEmrave` (test te GrupiTest) + `Emrat.kt` (pref `emrat_v1`) te
   `Grupi.kt` dhe ekranet. Test: `teste/v308.js`. S'është testuar në pajisje të vërtetë.

0000000. **v307 / Android Hyrja 69 (15.11.2026, pronari: foto e Aktivitetit pa foto te ngjarjet e "mendurberisha")**: avatarët e
   Aktivitetit, të dritares "vetëm shiko", të njoftimeve (zilja) dhe të ftesave e kërkonin foton sipas EMRIT të shkruar te dokumenti
   (`Fotot.apliko({ emri })` / `Fotot.uidPerEmrin`); pas ndryshimit të emrit të përdoruesit (p.sh. mendurberisha → duli96) ngjarjet e
   vjetra mbeteshin vetëm me shkronjë. Tani sipas uid-së: `ekipa.js uidIAvatarit(ng)` (autori; te "anetar-i-ri" i pranuar nga tjetri:
   `anetariUid`) + binjaku `GrupiLogjika.uidIAvatarit` (Kotlin, test te GrupiTest); web tel + PC `ekAvatar({ uid, emri })` kudo; Android
   `AvatariLehte(uid = ...)` te Ngjarja, NgjarjaFlete, njoftimet dhe `RreshtiMenaxhimit` (ftesat, kolegët, llogaritë). Shkronja dhe
   teksti i ngjarjeve të vjetra mbeten me emrin e vjetër (ashtu siç u ruajtën). Test: `teste/v307.js`. S'është testuar në pajisje të vërtetë.

0000000. **v306 (15.11.2026, nga kontrolli i plotë i projektit, vetëm web)**: (1) **GABIM**: `app-tel.js` e ndizte vetë njoftimin
   ditor (`ndizDitorinNeseSKaOrar`, v304/v305) me një kusht që vlerësohej kur ngarkohej skripti, para Firebase-it (modul):
   `perdoruesiAktual()` ishte gjithmonë null, pra s'ndizej KURRË për ata që e kishin lejen e njoftimeve (vetëm pas dhënies së lejes
   te dritarja). Tani `provoDitorin()` pas 4 s dhe pas çdo `stoku-auth-ndryshoi` (funksioni mbetet "një herë për llogari").
   (2) `ekipa.js` `VERSIONI_WORKER` 168 → 172 (si Worker-i dhe Android). (3) Teksti "Sot s'skadon dhe s'ka skaduar asnjë produkt".
   (4) `mkZgjidh` (Cilësimet → Marketet): klikimi s'jepet më si pozicion te `hapZgjedhjenEMarketit` (tani `pozEFundit()`).
   (5) `fshira` te rikthimi nga cloud-i me `marketet: {}`. PC (`app-pc.js`): dëgjuesi `storage` edhe për `MK.KEY_LISTA`;
   `duhetShkruar` edhe për fshirjet e marketeve; Kalendari i Grupit: "Unë e hoqa" vetëm me `ekLejohetHeqja(a)`. Test: `teste/v306.js`.
   Kontrolli i plotë mbaroi: Android, web tel + PC (krejt app-tel.js, app-pc.js, modulet e përbashkëta), Worker-at, rregullat, ora.
   S'kërkohet vendosje e re e Worker-it apo e rregullave. S'është testuar në pajisje të vërtetë.

0000000. **ANDROID HYRJA 68 (15.11.2026, vetëm Android, nga kontrolli i plotë i ekraneve)**: (1) `ui/EksportetUI.kt` AfatetFotoFlete
   ("Eksporto si foto"): butonat ishin në një `Row` ku "Krijo foton" me `fillMaxWidth()` ua merrte gjerësinë dy "Anulo"-ve (s'dukeshin);
   tani njëri nën tjetrin, një "Anulo" i vetëm. (2) `ui/HartaUI.kt`: `gabim` ("Harta s'u hap") pastrohet kur stili ngarkohet. (3)
   `ui/AfatetEkrani.kt` `barkodiTekst(a)`: barkodi i ruajtur si numër (afat i vjetër) del si tekst te lista dhe te forma (më parë
   fusha dilte bosh dhe ruajtja e fshinte barkodin). (4) `Push.VERSIONI_WORKER` 171 → 172 (Worker-i i vjetër lajmërohet te Njoftimet). Kontrolli: krejt `vendas/` u lexua rresht për rresht; Worker-at dhe rregullat e
   Firestore-it u lexuan pa gjetje që kërkojnë vendosje të re. S'është testuar në pajisje të vërtetë.

0000000. **v305 / Android Hyrja 67 (15.11.2026, gjetur gjatë kontrollit të plotë të projektit): njoftimi ditor s'mund të mbetej i fikur.**
   Te v304 njoftimi ditor ndizej vetë sa herë hapej Stoku dhe s'kishte orar; por fikja e FSHIN orarin (web `KEY_ORARI`, Android pref
   `orari` = null), pra ndizej prapë. Tani vetëm NJË herë për llogari në pajisje: web `KEY_NJ_DITOR_AUTO` (`stoku:nj:ditor-auto` = uid)
   te `ndizDitorinNeseSKaOrar` (app-tel.js), Android pref `ditori_auto` = uid te `ndizDitorinNjeHere` (ui/NjoftimetUI.kt). Kush e ka
   tashmë orarin shënohet menjëherë. Tekstet "Njoftimi ditor" përmendin edhe të skaduarat (Worker 172). `Merchandiseri.kontrolloGps`:
   `gpsDukePunuar` kthehet false edhe pas një gabimi të papritur (try/finally). Testi `teste/v305.js`. S'është testuar në pajisje të vërtetë.

0000000. **NJOFTIMET E DETYRUESHME + PA "30 DITË" + ORA (v304 = 1.58.3, 14.11.2026, web tel + Android Hyrja 66 + stoku-push 172)**:
   pronari: "Detyroj njoftimet mi aktivizu ne android app edhe web app tel. Ndersa ne pc jo. Vetem pasi dikush kyqet ne llogari
   nese osht si vizitor mos e detyro. Edhe gjeje pse ne ore galaxy watch pse aty svjen asni njoftim hiq. Edhe njoftimin qe vjen per
   produktet qe skadojn brenda 30 diteve hiqe krejt, leje veq ato ditor per ato produkte qka kan skadu qe duhen mu hek edhe ato qka
   skadojn sot". (1) **Web tel** `#dlgNjoftimet`: pa "Jo tani" (`njJoTani` u hoq), z-index 39 (mbi çdo dritare, nën toast-in 40), "mbrapa"/Escape s'e mbyllin
   (`mbyllShtresenMeTeFundit`), hapet sa herë `duhenNjoftimet()` (Notification e mbështetur + me llogari + jo vizitor + leja ≠
   granted; s'kërkon më aplikacionin të instaluar, `eshteInstaluar` u hoq); leja "denied" → udhëzimet `#njBllokuar` + "I lejova,
   kontrollo sërish"; rikontroll te `visibilitychange` dhe `stoku-auth-ndryshoi`. Pas lejes: push, kontrolli periodik dhe
   `ndizDitorinNeseSKaOrar` (njoftimi ditor ndizet vetë kur `orariIm()` s'ekziston ende, ora e zgjedhur/08:00; kush e fiku vetë
   mbetet i fikur). `njRefuzuar`: shfletuesi e refuzoi kërkesën pa e ndryshuar lejen (dritare private) → tregohen udhëzimet.
   VETËM për testet: `window.__stokuPaNjoftime` (e vendos `teste/pw.js` te çdo kontekst, sepse headless e ka lejen "denied";
   `require('./pw.js').meNjoftime = true` e fik, si te v304.js); `stoku:njoftimet:jo-tani` s'ka më kuptim; përdoruesi s'ka buton. PC: asgjë. iPhone pa ekranin bazë (pa Notification): s'detyrohet. (2) **Android** `PyetjaENjoftimeve`:
   `Dialog` me `dismissOnBackPress = false, dismissOnClickOutside = false`, pa "Jo tani"; e bllokuar → "Hape cilësimet e
   njoftimeve" (ACTION_APP_NOTIFICATION_SETTINGS); kontrollohet çdo 1.5 s; pas lejes `Push.aktivizo(true)` + njoftimi ditor vetë
   (`Push.orariIm() == null`). Pa vizitorin. (3) **Pa "30 ditë"**: njoftimet.js `teReja` vetëm `skaduar` + `afer` me n == 0
   ("Skadon sot"); grupi "N produkte skadojnë sot". Worker 172 `njoftimiDitor`: ato që skadojnë sot + ato që KANË SKADUAR (pa
   u hequr), çdo ditë derisa të hiqen; titulli "Stoku · Skadon sot" / "Stoku · Hiqi nga rafti" / "... dhe të skaduara". (4) **Ora**:
   aplikacioni i orës (`ora/`) s'ka njoftime të vetat (vetëm lista, Tile, komplikacioni); njoftimet në orë janë ato të telefonit
   (Galaxy Wearable i pasqyron). Pa njoftime në telefon (gabimi i regjistrimit te Hyrja 65) s'ka as në orë; te Galaxy Wearable →
   Njoftimet duhet të jetë ndezur "Stoku"; Samsung i dërgon në orë vetëm kur ekrani i telefonit është i fikur. **PRONARI**:
   stoku-push 172. Testet: teste/v304.js, wp/orari-prova (të skaduarat), teste/pw.js (shenja e testeve).

0000000. **ANDROID HYRJA 65: "S'U LIDH ME SERVERIN E NJOFTIMEVE" (14.11.2026, vetëm Android)**: pronari (foto, Cilësimet →
   Njoftimet: "Aktive kur Stoku është hapur" + "S'u lidh me serverin e njoftimeve. Kontrollo internetin" ndërsa poshtë "✓ Serveri
   punon"). `Push.aktivizo`: "ok" dhe çdo gabim (afati 15 s i shkrimit te grupet/{g}/push, gabime të Firestore-it pa leje,
   përjashtime) dilnin njësoj "Kontrollo internetin". Tash: afati 30 s; pa konfirmim → pajisja ruhet "pritje" (shkrimi mbetet në radhë
   të Firestore-it) dhe provohet sërish (`r["pritje"]`), kodi "kohe"; gabimet e tjera me kodin (`firestore-…`, `gabim-…`); serveri
   (GET /) kontrollohet me `ok` (jo vetëm a ktheu JSON), kodi `serveri-…`. NjoftimetUI tregon arsyen dhe kodin. `VERSIONI_WORKER` 171.
   Arsyeja e vërtetë te telefoni i pronarit s'dihet ende (s'kemi telefon): pas përditësimit, mesazhi tregon kodin.

0000000. **KREJT NJOFTIMET PUSH + FTESAT VETËM SIPAS UID-SË (v303 = 1.58.2, 14.11.2026, web + Android Hyrja 64 + stoku-push 171 +
   RREGULLAT)**: pronari: "boni 3-jat opsionet ... krejta njoftimet mu kon push jo gjysa po gjysa jo" + "useri ri i jemi si
   administrator osht duli96 po mos u kap fort per to ma mir me uid" (emri i administratorit u ndryshua në `duli96`; uid-ja
   mbetet `USfaW6Lbm3dbxEF95aKMKadIaok1`, CLAUDE.md u përditësua; askund s'përdoret emri). (1) **Push**: Android dërgonte push
   vetëm për "afat për koleg"; tash `Grupi.njoftimMePush(per, g, te)` (shkrimi + `Push.njoftoNjoftim`) për hequr, admin-afat,
   heqje-pranuar/refuzuar, admin-i-ri, lajmerim; "Kërko heqje" dhe "U krye" (`shtoNgjarje` me lloji kerkese-*, `kerkoHeqjen`) →
   `Push.njoftoKerkese(id, g)` (/kerkese, si web-i). Worker: teksti `admin-i-ri` mungonte (bosh → 400, s'dilte push as nga web-i).
   E RE: Worker `/grupi` `{ lloji: 'ftese'|'kerkese', id }`: dokumenti (ftesat/{id} ose kerkesat_grupi/{id}) lexohet me tokenin e
   dërguesit (rregullat) dhe duhet të jetë i tiji (ngaUid / uid) e i freskët; pajisjet e marrësit (i ftuari: te grupi i tij,
   `perdoruesit/{uid}.grupi`; kërkesa: pronarët e grupit) me tokenin e administratorit (FCM_SA). Tag-u si njoftimi i aplikacionit
   (`ek-ft-{id}`, `ek-kr-{id}`), url `#ekipa-anetaret` / `#/ekipa/anetaret` (`dergoPushPerdoruesit` sipas `pamja`). I ftuari pa grup
   s'ka pajisje të regjistruara (push-i i Stoku-t regjistrohet te grupet/{g}/push) → s'merr push (e sheh kur e hap). Web:
   `njoftoPushGrupi` pas `ftoNeGrup`, `pranoKerkesen` ("Admini të pranoi"), `dergoKerkesen`; Android `Push.njoftoGrupin`. (2) **Ftesat
   VETËM sipas uid-së**: hiqet ftesa sipas emrit (web, Android, rregullat): pa `emrat/{emri}` → `{ ok: false, arsye: 'pa-llogari' }`
   ("S'u gjet asnjë llogari me këtë emër ... le ta hapë Stoku-n një herë"); dëgjohen vetëm `uid == uid-ja ime`; rregullat: lexim
   uid/anëtar/admin, krijim vetëm me uid, hyrja në grup vetëm me `{g}_{u}`. Ftesat e vjetra sipas emrit që kanë mbetur s'shihen
   më (pronari e fton sërish). (3) Kontrolli i Android-it (#37): hap më vete pas v303. **PRONARI**: rregullat e reja + stoku-push
   171. Testet: teste/v303.js, wp/grupi-push-prova.mjs; ftesa-test, grupet-test, v302 (sipas uid-së).

0000000. **LLOGARITË NJIHEN NGA UID-JA (v302 = 1.58.1, 14.11.2026, web + Android Hyrja 63 + stoku-push 170 + stoku-afatet v3 +
   RREGULLAT)**: pronari: "kaloje ne uid dmth userin tem me njoft si administrator permes uid e jo permes username se ka raste qe
   mduhet me e ndryshu" + "qdo perdorues mu identifiku permes uid". (1) **Administratori = uid `USfaW6Lbm3dbxEF95aKMKadIaok1`**
   (llogaria mendurberisha; uid-ja e dha pronari nga Console → Authentication). Kudo: rregullat `eshteAdmin()` (pa email-in, pa
   fushën `emri`), ekipa.js `ADMIN_UID` + `eshteUidAdmin(u)` (eksportohen; `ADMIN_EMRI` u hoq), app-tel/app-pc
   `eshteAdminiIStokut()` → `StokuEkipa.eshteUidAdmin(uid)`, flamuri `admin` te anëtarët/llogaritë sipas uid-së, Kotlin
   `Lejet.ADMIN_UID` + `Lejet.eshteAdmin(uid)` (Llogaria, Admini, Grupi, Regjistri, RegjistriUI, GrupiEkrani), stoku-push
   (`njoftoAdminin`: direkt te ADMIN_UID, pa kërkim sipas emrit), stoku-afatet (pa kufi për ADMIN_UID). Emri "mendurberisha" s'jep
   MË asnjë leje: pronari mund ta ndryshojë emrin (Cilësimet → Llogaria) pa humbur asgjë. (2) **Ftesat në grup sipas uid-së**: id
   `{grupi}_{uid}` me fushën `uid` (ishte `{grupi}_{emri}`); pronari e kthen emrin në uid me `emrat/{emri}` → `{ uid, ndryshuarSe }`
   (koleksion i ri: secili e shkruan vetë kur hyn, `stoku:emri-regjistruar` / pref `emri_regjistruar`; kur ndryshon emrin, i vjetri
   fshihet; `get` për kushdo, pa listë). Pranimi i kërkesës (kerkesat_grupi ka uid) dhe administratori (lista e llogarive) e japin
   uid-në direkt. Rregullat: hyrja në grup vetëm me ftesën `{g}_{uid}` me `uid == u`, ose (përputhshmëri) ftesën e vjetër
   `{g}_{emri}` PA fushën uid. Llogaria pa `emrat/{emri}` (s'e ka hapur versionin e ri) merr ende ftesë sipas emrit. Rregullat e
   vjetra: pranimi i kërkesës provon sërish sipas emrit. Pas ndryshimit të emrit: `ekK.pasNdryshimitTeEmrit()` (tel/PC),
   Android `regjistroPerdoruesin`. Ftesat dëgjohen sipas `uid == uid-ja ime` + (të vjetrat) `perdoruesi == emri im`. Fshirja e
   llogarisë nga administratori fshin edhe ftesat sipas uid-së dhe `emrat/{emri}`. Mbeten sipas emrit (me qëllim): rivendosja e
   fjalëkalimit (`rivendosjet/{emri}`: personi di vetëm emrin), fushat për t'u shfaqur (emri, ngaEmri, pronarEmri, kontrolluarNga),
   që rregullat i krahasojnë me emrin e hyrjes (`emriIm()`) vetëm që të mos falsifikohen. **PRONARI**: rregullat e reja (teksti më
   poshtë te "rules_version") + Worker-at stoku-push 170 dhe stoku-afatet v3. Testet: fs-server.js `ADMIN_UID`, `adminVetemUid`
   (pa "administrator prove"), `S.paEmrat`, `window.__stokuProve.adminUid` (vetëm pamja; testet e vjetra me llogarinë e provës
   "mendurberisha"); teste/v302.js; grupet-test/grupi-kerkesa (ftesat sipas uid-së); wp/afatet-ai-prova + wp/fjalekalimi-prova.

0000000. **PC: "EKSPORTO" SI TE TELEFONI (v301 = 1.58.0, 14.11.2026, PC + telefoni pa ndryshim në pamje)**: pronari (foto e PC-së): "Butoni
   excel qe osht ne pc bone identik edhe emertoje eksporto sikur ne web app tel qe osht me qato opsione edhe ne android" (Android e
   kishte tashmë). `#afBtnExcel` te pc.html: "Eksporto" me ikonën e eksportit (pa "XLS" te stoku-pc.css), hap `hapMenu` me Eksporto
   Excel (`hapEksportinEAfateve`, si më parë), Eksporto PDF (`#dlgAfPdf` i PC-së: Periudha, Gjendja, Furnizuesi, Renditja, si te
   telefoni) dhe Eksporto si foto (`#dlgAfEksFoto` i PC-së: furnizuesit, të skaduarit lart, kërkimi, "Të gjithë"); skedarët
   shkarkohen direkt (`shkarko`). Ctrl+E te Afatet hap direkt Excel-in. I RI: `eksportet.js` (StokuEksportet: vizatoFoton,
   skedariFotos, fontet, logo, planiPdf, pdf(l, o, paFurnizues), FOTO_MAKS, NGJ): kodi i vizatimit u zhvendos PA NDRYSHIME nga
   app-tel.js (aefVizato, apPdf, AP, AEF_*), që telefoni dhe PC-ja ta ndajnë; telefoni i thërret me emrat e vjetër (aefVizato,
   apPdf, apPlani). Ngarkohet pas afatet.js te index.html, pc.html dhe SHELL i sw.js. Android: EksportiFoto.kt / EksportiPdf.kt
   mbeten binjakët (ndryshoji bashkë). Pronari: "importo ne web pc e paska gabim ikonen bone si ne telefon": `#afBtnImport` me shigjetën
   poshtë në kuti (si `#afImporto` te telefoni), "Eksporto" me shigjetën lart. Test: `teste/v301.js` (PC, edhe ikonat); v274/v275/v299/v300 (telefoni) kalojnë pa ndryshim.
0000000. **PDF E AFATEVE: FUNDI I FAQEVE (v300 = 1.57.3, 14.11.2026, telefoni + Android Hyrja 62)**: pronari (dy foto, "Qomi foto para
   se me i bo" → i pa krahasimin para/pas: "Po bone perfekt osht"): faqja 1 "rregulloje qat problem me vijen e poshtme" (vija 286.4 mbi
   "Krijuar me Stoku" + vija e rreshtit të fundit dukeshin të dyfishta) → pa vijë, vetëm teksti "Krijuar me Stoku · data, ora" dhe
   "Faqja 1 nga N"; faqet 2+ "fshija qeto komplet" (pa "Krijuar me Stoku" as "Faqja X nga Y") "edhe rregulloje zbraztiren posht" →
   tabela deri te `AP.FUND2` / `FUND2` 290 (37 rreshta; plani 80 → 33, 37, 10). PC-ja s'ka PDF të afateve (vetëm raportin e stokut):
   pronari: "npc kshyrmi e boj naj her". Test: `teste/v300.js` (83 vija për 80 afate); v275/v299 të përshtatur.
0000000. **PDF E AFATEVE: KOKA VETËM NË FAQEN 1, "COPË" MË MAJTAS (v299 = 1.57.2, 14.11.2026, telefoni + Android Hyrja 61)**:
   pronari (foto e faqes 2): logoja + "Lista e afateve" + "Periudha … produkte … copë" "duhet mos mu kon ne faqe tjera ... veq te
   faqja e par"; "cope ... qoje pak ma ntmajt se osht shum afer skadon". `apPdf` (app-tel.js) = `EksportiPdf` (Kotlin): faqet 2+
   vetëm koka e tabelës te 12.7, trupi nga `AP.KOKA` 15.3 (36 rreshta; plani 80 → 33, 36, 11); kolonat: PRODUKTI 70 (pa furnizues 104),
   COPË 18 mm me numrin `AP.SASIA_P` / `P_SASIA` = 6 mm para skajit. Test: `teste/v299.js` (ndihmësit e `v275.js`).
0000000. **LEXIMI ME AI: 10 FLETË NË DITË + WORKER-I stoku-afatet NË REPO (v298 = 1.57.1, 13.11.2026, telefoni + PC + Android Hyrja 60
   + stoku-afatet v2)**: pronari, pas kontrollit të Worker-ave: "bone opsionin a [kodi në repo], gjithashtu edhe opsionin b [kufi
   ditor + leja në server] veq leje 10 foto ne dite". `worker/stoku-afatet.js` = kodi i Worker-it të AI-së (i dhënë nga pronari,
   pa çelësa: GEMINI_API_KEY / ANTHROPIC_API_KEY janë Secrets te Cloudflare; MOS shto kurrë çelës në këtë skedar). v2: (1) kufiri
   ditor `KUFIRI_DITOR` (parazgjedhur 10) për çdo llogari, dita sipas orës së Kosovës, KV binding `KUFIRI` (mund të jetë i njëjti
   namespace si FOTO te stoku-push; çelësi `ai-dita:{uid}:{VVVV-MM-DD}`, skadon pas 2 ditësh); llogaritet vetëm leximi që kthen
   rreshta; i 11-ti → 429 `{ gabim: 'kufiri', kufiri, mbeten: 0 }` pa e thirrur AI-në; përgjigjja e suksesshme ka `mbeten`;
   administratori (email mendurberisha@stoku-app.local) pa kufi; pa binding `KUFIRI` s'ka kufi (si më parë). (2) Leja në server:
   lexon `lejet/{uid}` me tokenin e përdoruesit; afatet: `afatetAI` + `afatet`, `synim: 'stok'`: `stokuImporto` + `stoku`; vetëm
   `false` ndalon → 403 `{ gabim: 'leje' }`; Firestore pa përgjigje = s'bllokohet. GET tregon `versioni: 2` dhe `kufiri` (null pa
   KV). Mesazhet `kufiri` / `leje` te MESAZHET_AI (app-tel, app-pc) dhe LeximiAI.MESAZHET (Android). Testet: `teste/v298.js`
   (stoku:ai-url te një adresë e rreme), `teste/wp/afatet-ai-prova.mjs` (token RS256 i vërtetë, Gemini/Firestore/KV të rremë;
   regresioni e kopjon si `wp/afatet-worker.mjs`, i injoruar nga git). PRONARI: ngjit `worker/stoku-afatet.js` te Cloudflare →
   stoku-afatet, shto binding KV me emrin `KUFIRI` (Settings → Bindings → KV namespace, i njëjti si FOTO), Deploy; kontrollo që
   GET tregon `"versioni":2,"kufiri":10`.
0000000. **"AFAT PËR NJË KOLEG" (v297 = 1.57.0, 13.11.2026, telefoni + PC + Android Hyrja 59 + Worker 169)**: pronari: "Bone met
   shtu dikush tjeter afate e ti me vendos a me ja aprovu a jo"; butoni "si varianti b ... posht anen e majt k te butoni ku shkrun
   ruaj afatin ... bone katror", ikona 2 (njeri me shigjetë të vogël në qoshe); "ne rast se kolega se pranon ate afat, ai afat nuk
   guxon me u fshi ... me i mbet edhe me njoftu"; "butonin duhen krejta me e pas on nfillim ... administratori ... me mujt me ja
   nal"; "nese afati nuk pranohet brenda 10 ditesh me dal te ai qe e ka dergu ... deri ne 10 dit mos me dal kerkun nlist ne
   pritje"; "mi ardh sakt edhe pa e hap stokun" (pra Worker-i, Cron). RRJEDHA: "Afat i ri" → butoni katror `#afatKoleg` (PC
   `#afdKoleg`; Android `Ik.PerKoleg` te `AfatiFlete`) → "Për cilin koleg?" (`#dlgKolegu`, online së pari) → shiriti "Për X"
   (`#afatPer`, Ndrysho / ✕) + "Dërgo te X për miratim". S'shtohet te lista e dërguesit; njoftimi `afat-dergim` me `afat`
   (`afatiPerKolegun`: barkodi, emri, data, sasia, furnizuesi; PA market) shkon te `perdoruesit/{koleg}/njoftimet`. Kolegu:
   Prano (`vendosPerAfatin` → vendim 'pranuar', afati hyn me bashkimin e v295, dërguesi merr `afat-pranuar` me id "p"+id) ose
   Refuzo (vendim 'refuzuar', dërguesi merr `afat-kthyer` arsye 'refuzoi' me id "k"+id). Fshirja e një `afat-dergim` pa vendim
   = Refuzo (afati s'humbet). Dërguesi: `afat-kthyer` pa `zbatuar` → afati hyn me id të caktuar "kd"+id (dy pajisje s'e
   dyfishojnë; i fshiri s'rikthehet), pastaj `zbatuar: true`. 10 ditë (`gjendjaEAfatitKolegut`: koha + 10 ditë → 'skadoi',
   edhe pa vendim në server): kolegu s'sheh më Prano ("Kaluan 10 ditë: iu kthye X"). WORKER 169: `/njoftim` për `afat-dergim`
   e regjistron te KV `afat-kolegu` ({ id: { per, uid, g, koha, afat } }; një lexim në minutë, shkrim vetëm kur ndryshon);
   Cron-i (`ktheAfatetEKolegeve`, deri 8 në minutë, me FCM_SA) pas 10 ditëve: pa vendim → PATCH me updateMask (vendim
   'skadoi', lexuar) + krijim `k`+id te dërguesi (vetëm krijim: refuzimi i njëkohshëm s'dyfishohet) + push; i fshirë nga kolegu
   → kthehet vetëm kur s'ka "p"+id. REZERVA (pa Worker): dërgimet e mia ruhen të fshehura te pajisja (`stoku:ekipa:afat-
   derguar:{uid}`, Android pref `afat_derguar_{uid}`); 10 ditë + 1 orë pas, `kontrolloDergimet` e lexon njoftimin te kolegu
   (`allow get` i dërguesit; i fshirë = "permission-denied") dhe e kthen vetë. Kolegët për butonin: `kolegetPerAfat` (ekipa.js
   ngarkon anëtarët edhe pa tabin Grupi, `nisAnetaret`, me kopje te `stoku:ekipa:koleget:{uid}`). Android s'thërriste kurrë
   `/njoftim`: tani `Push.njoftoNjoftim` për njoftimet e kësaj veçorie. LEJA e re `grupiAfatKolegu` ("Afat për një koleg",
   prindi 'grupi', e ndezur për të gjithë) te lejet.js + Lejet.kt + FJALET_E_LEJEVE. Rregullat e Firestore-it S'NDRYSHOJNË.
   Teksti: `tekstiNjoftimit` (ekipa.js = GrupiLogjika = Worker) + fiksturat. Edhe: web `#afatSasia:focus::placeholder` i
   tejdukshëm; Android (foto e pronarit) "0" e zbehtë fshihet kur fusha në mes ka fokus (`Fusha`), sugjerimet e furnizuesit dalin
   MBI fushë dhe fleta lëviz që të duken mbi tastierë. Testet: `teste/v297.js` (telefon + PC), `teste/wp/afat-kolegu-prova.mjs`;
   `fs-server.js` tani e lejon `get` e dërguesit si rregullat e vërteta. PRONARI: ngjit `worker/stoku-push.js` te Cloudflare
   (versioni 169); Cron-i "* * * * *" dhe KV `FOTO` mbeten si janë.
0000000. **SHPEJTËSIA ME SHUMË TË DHËNA (v285 = 1.52.1, 10.11.2026, telefoni + PC + ora e dorës; Android te hyrja më poshtë)**: pronari:
   "mundohu per permirsim ne performance edhe stabilitet te komplet stoku.site tel edhe pc edhe appeve dyjave". Matja
   (scratchpad `perf.js`: 6000 produkte + 3000 afate, CPU 4 herë më i ngadaltë te telefoni, 2 herë te PC, numërohen "long tasks"):
   hapja e Afateve te telefoni bllokonte 3.3 s, kërkimi aty 0.9 s për shkronjë, tabela e Afateve te PC 1.3 s. SHKAKU KRYESOR
   (regres i v282, ora e Kosovës): `AF.statusi` / `ditetDeri` thërrisnin `Intl.DateTimeFormat.formatToParts` për ÇDO afat, dhe
   `AF.krahaso` (renditja) dy herë për çdo krahasim. Rregullimet te `afatet.js` (rezultatet s'ndryshojnë, binjaku Kotlin s'preket,
   fiksturat mbeten të njëjta): `pjesetKs` e mban përgjigjen e sekondës së fundit (`pjesetKsPaKujtese` = llogaritja e vërtetë),
   `mesnataESotme(tani)` e mban mesnatën e Kosovës për të njëjtën minutë, `msEDates(iso)` e mban datën e lexuar (kujtesë
   `Object.create(null)`, zbrazet pas 4000 datash); `vendosZonen` i zbraz vetë (çelësi përfshin zonën). MOS e kthe `dataKs(...)`
   brenda `ditetDeri`. Vizatimi pjesë-pjesë: telefoni `renderAfatet` (120 kartat e para menjëherë, pastaj grupe prej 200 me
   `setTimeout(0)`; `afVizatimi` ndal pjesët e një vizatimi të vjetër; `afIdsEListes` = të gjitha afatet e listës, që "Të gjitha"
   t'i zgjedhë edhe ato që s'janë vizatuar ende; karta e vizatuar më vonë e merr vetë klasën `zgjedhur`), PC `renderAfatetPc`
   (300 rreshta, pastaj grupe prej 400). KUJDES: kodi që i numëron kartat/rreshtat nga DOM-i menjëherë pas vizatimit sheh vetëm
   pjesën e parë kur lista ka mbi 120 / 300 afate. Pas rregullimit (e njëjta matje): hapja e Afateve 0.26 s, kërkimi 0.2 s,
   tabela e PC-së 0.14 s (pjesa më e gjatë), hapja e faqes së telefonit nga 0.77 në rreth 0.4 s. Ora e dorës (`ora/MainActivity.kt`):
   `normalizo` e krijonte shprehjen e rregullt për çdo produkt (tri herë, në çdo vizatim) → `SHENJAT_E_SHKRONJAVE` një herë;
   rezultatet e kërkimit dhe lista "8 deri 30 ditë" me `remember` (llogariten vetëm kur ndryshojnë të dhënat). Testi
   `teste/v285.js`. S'është testuar në pajisje të vërtetë.

0000000. **ANDROID: BUTONI "KRIJO PDF-NË" MUNGONTE (13.11.2026, vetëm `vendas/`, Hyrja 58)**: pronari (foto e "PDF për printim" në web):
   "Qeky buton ish tu mungu ne android app sdi njeri qysh me kriju pdf-n". Te `PdfFlete` (EksportetUI.kt) butoni ishte brenda një
   `Column` me `Modifier.weight(1.4f)`: te një kolonë brenda `verticalScroll`, pesha vertikale i jepte lartësi 0, pra s'dukej fare (që nga
   Hyrja 36). Tani `Row` me "Anulo" (`weight(1f)`, tekst) + "Krijo PDF-në" (`weight(1.4f)`), si te web-i. Dritaret e tjera të eksportit
   (Excel, foto, importi) e kishin rreshtin si duhet. S'është testuar në pajisje të vërtetë.

0000000. **MADHËSIA E SHKRONJAVE: DY ZGJEDHJE (v296 = 1.56.1, 12.11.2026, vetëm web telefoni)**: pronari (foto e Cilësimet → Pamja):
   "fshije komplet qato qka osht e madhe ... tash aktuale qe osht e vogel ndrroja emrin ne normale, a normales aktuale ... emrin e madhe.
   Edhe per qdo perdorus e len default menjiher madhsin ntmajt". Çelësat e brendshëm s'u ndryshuan: `e_vogel` (zoom .9) quhet tani
   **"Normale"** dhe është parazgjedhja, `normale` (zoom 1) quhet **"E madhe"**; `e_madhe` (zoom 1.12) u hoq krejt (butoni, CSS
   `body[data-madhesi="e_madhe"]`, teksti); vlera e ruajtur `e_madhe` ose e panjohur → `e_vogel`. Migrim një herë për çdo pajisje
   (shenja `stoku:madhesia:v296`): `opsione.madhesia = 'e_vogel'` dhe ruhet; pastaj zgjedhja e përdoruesit mbetet. `#segMadhesia` me dy
   kolona (stoku.css v68). PC-ja dhe Android-i s'u prekën (kanë "Normale" / "E madhe" të tyre). `teste/v272.js` u përshtat; `teste/v296.js`
   i ri. TESTET E PAMJES: parazgjedhja .9 i bën të gjitha masat 10% më të vogla (72 → 65 px etj.), prandaj testet që matin piksel për
   zoom 1 (v268, v269, v271, v273, v275, v277, v279, v280, tre-test) nisen tani me "E madhe" (`hapFaqen(chromium, { madhesia: 'normale' })` te
   kamera-e-rreme.js, ose një `addInitScript` që vendos `madhesia: 'normale'` + shenjën `stoku:madhesia:v296`); me zoom 1 kalojnë si më
   parë. `harta-v244.js`: pika e prekjes llogaritet me shkallën e kanavacës (`r.width / canvas.clientWidth`); me prekje të vërteta harta
   punon edhe me .9 (MapLibre e llogarit vetë shkallën). Pamja me .9 (shiriti poshtë, butoni lundrues, kamera e plotë) provohet te v272.
   KËRCIMI I LOGOS: `ikonat-test` zbuloi që faqja vizatohej një herë me zoom 1 dhe pastaj zvogëlohej (logoja 152 → 137 px). Tani
   fillimi-tel.js (v296, në <head>) vendos `data-madhesi="e_vogel"` te <html> para vizatimit të parë (përveç kur përdoruesi ka zgjedhur
   "E madhe" pas v296); CSS `html[data-madhesi="e_vogel"] body, body[data-madhesi="e_vogel"] { zoom: .9 }`; `zbatoMadhesine` i vendos
   të dyja.
   S'është testuar në pajisje të vërtetë.

0000000. **AFATET E PRODUKTIT TE "AFAT I RI" + BASHKIMI I SASISË (v295 = 1.56.0, 12.11.2026, telefoni + PC + Android Hyrja 57)**:
   pronari (pas idesë 2 të propozuar, që s'ekzistonte): "Bone kur e skanon tnjejtin produkt me te njejtin barkod met dal afatet qe i ki
   te qatij produkti, e ne rast se osht afati i njejt kur e shton me ju shtu sasi qasaj date te afatit". Logjika te afatet.js (binjaku
   Afatet.kt, krahasuar te `vendas-fikstura.js` → AfatetTest `afatetEBarkoditDheBashkimi`): `afatetEBarkodit(lista, barkodi, pervec)`
   = afatet jo të hequra me të njëjtin barkod (`pastroBarkodin`), sipas datës (tekst) pastaj `krijuarSe`; `afatiINjejte(lista, b, data,
   m, meMarkete)` = i pari me të njëjtën datë (dhe marketin kur `kaMarkete()`, pra merchandiserët); `sasiaEBashkuar(a, b)` = shuma, ose
   njëra kur tjetra mungon. UI: vetëm te "Afat i ri" (jo te ndryshimi i një afati): telefoni `#afatEkzistuese` nën barkodin (`input` dhe
   `change` te `#afatBarkodi`, edhe pas skanimit), PC `#afdEkzistuese` mbi sasinë, Android `AfatetEkzistuese` mbi datën; deri në 6
   rreshta (data, copët, marketi, çipi Skaduar/Sot/Nesër/N ditë) + "+ N të tjera" + shënimi; prekja vendos datën (dhe marketin) dhe
   fokusin te sasia. Ruajtja e afatit të ri: kur `afatiINjejte` gjen afat, `perditesoAfatin` (PC `ndryshoAfatet`, me "Zhbëj") me sasinë
   e bashkuar (emri/furnizuesi plotësohen vetëm kur mungonin), njoftimi "U shtuan N copë te afati i DD.MM.VVVV (gjithsej M copë)." ose,
   pa sasi, "Ky afat ekziston tashmë"; s'ka ngjarje "afate të reja" te Grupi për bashkimin. Importi nga Excel dhe leximi i fletës me
   AI s'u prekën (sillen si më parë). Testi `teste/v295.js`. S'është testuar në pajisje të vërtetë.

0000000. **ZËRAT E SKANIMIT U HOQËN (v294 = 1.55.2, 12.11.2026, telefoni + Android Hyrja 56)**: pronari: "Heke komplet zerin e skanimit
   kthe qysh u kon". U hoq krejt pjesa e zërave të v292: web `ZERAT`/`luajZerin`/`provoZerin`/`ndertoZerat`/`zbatoZerin`, `opsione.zeri`,
   karta "Zëri i skanimit" (`#titZeri`, `#seksionZeri`, `#listaZerave`), CSS `.ops-zerat`/`.zeri-nr` (stoku.css v67); `bip()` si para
   v292 (oshilator katror 1800 Hz, gain 0.2, 0.15 s); teksti "Një bip i shkurtër sa herë lexohet një barkod.". Android: `ui/Zerat.kt` u
   fshi, `bip()` me `ToneGenerator(STREAM_MUSIC, 80)` / `TONE_PROP_BEEP` 150 ms, `Opsionet.zeri` dhe karta te CilesimetEkrani u hoqën
   (Opsionet.kt dhe CilesimetEkrani.kt si para v292; te Skaneri.kt mbeti ndreqja e v293 për `LocalLifecycleOwner`). Pref-i "zeri" /
   `opsione.zeri` i ruajtur në pajisje thjesht injorohet. MBETEN nga v292: zmadhimi poshtë majtas dhe drita poshtë djathtas te kamera e
   web-it, dhe rikontrolli i dritës. `teste/v292.js` mbeti vetëm për kamerën; `teste/v294.js` i ri. S'është testuar në pajisje të vërtetë.

0000000. **KONTROLLI I PROJEKTIT PAS v292 (v293 = 1.55.1, 12.11.2026, telefoni + PC + Android Hyrja 55; ora dhe Worker-i pa ndryshim)**:
   pronari: "jepja komplet projektit ni sy edhe permirso bugs e gabime tjera ... performanc e stabilitet". Mënyra: ESLint (rregullat e
   saktësisë: no-undef, no-redeclare, no-shadow, kod i paarritshëm etj.) mbi krejt JS-in e web-it dhe Worker-in; paralajmërimet e
   Kotlin-it nga ndërtimi i CI-së; kërkim i thirrjeve që mund ta rrëzojnë Android-in (`!!`, `.first()`, indekse); matje e hapjes.
   Gjetjet: (1) **ekipa.js**: brenda `krijoKontrollues` `var KEY_PUBLIKUAR = 'stoku:grupi:publikuar'` (v242, për `siguroGrupinPublik`)
   e mbulonte çelësin e jashtëm 'stoku:ekipa:publikuar' edhe për `publikoTani` (përmbledhja e afateve): të dyja shkruanin në të njëjtin
   çelës dhe njëra e fshinte shenjën e tjetrës, prandaj pas çdo hapjeje të faqes dërgoheshin sërish përmbledhja dhe grupi publik
   (shkrime të tepërta në Firestore). Tani `KEY_GRUPI_PUBLIKUAR` (vlera e vjetër 'stoku:grupi:publikuar'); 'stoku:ekipa:publikuar' s'u
   ndryshua. Android s'e kishte (`grupi_publikuar` vetëm për afatet). (2) **"Shto" te Afatet (v290)**: `.then` pas `hapKamere()`
   thërriste `hapAfatin(null)` sa herë kamera s'ishte e hapur: edhe kur përdoruesi e mbyllte me ✕ ndërsa kamera ende ndizej, dhe
   pas një skanimi që mbaronte para se `hapKamere` të kthehej (forma rihapej bosh, barkodi humbiste). Tani `kameraDeshtoi` (vendoset
   vetëm kur kamera s'është gati, pa leje, ose `nisKamere` dështon) dhe `uSkanua`. (3) app-tel.js: `var kg` dy herë te faqja e grupit
   (kartës iu vu `kk`). (4) Android: `android.os.CancellationSignal` në vend të `androidx.core.os` (i vjetruar) te Merchandiseri,
   `androidx.lifecycle.compose.LocalLifecycleOwner` te Skaneri. Pa gabime të tjera: s'ka emra të papërcaktuar, kod të paarritshëm apo
   thirrje të rrezikshme në Android. Performanca: 4 bibliotekat nga jsDelivr (PDF, JsBarcode, html5-qrcode, ponyfill) shtojnë rreth
   0.1 s në hapje me CPU 4× më të ngadaltë, por figura e parë del njësoj shpejt (FCP i njëjtë); ngarkimi sipas nevojës s'u bë (rrezik
   për PDF-në dhe kamerën, fitim i vogël). Regresioni v292: v254/v274/v275/v284 dështojnë VETËM midis 00:00 dhe 01:00 të Kosovës
   (testet llogarisin "sot" me UTC, faqja me orën e Kosovës); njësoj edhe me kodin e v291. Testi `teste/v293.js`. S'është testuar në
   pajisje të vërtetë.

0000000. **10 ZËRA PËR SKANIMIN, ZMADHIMI DHE DRITA POSHTË (v292 = 1.55.0, 11.11.2026, telefoni + Android Hyrja 54)**: pronari
   (foto): "te cilesimet > skanimi shtoja ni opsion per me ja ndryshu soundin kur skanohet nje barkod, 10 sounda te ndryshem ... krejta te
   ndryshme" dhe "te skanimi ne web app flash-in leje ndjatht ... zoomin 1x ... posht ntmajt". (1) Zërat: `ZERAT` te app-tel.js (10, i pari
   `klasik` = bip-i i vjetër 1800 Hz square 150 ms, parazgjedhja); nota = [Hz, fillimi ms, kohëzgjatja ms, forma, Hz në fund, shuhet].
   `luajZerin` (oshilatorë Web Audio me hyrje/dalje të butë), `bip()` luan `opsione.zeri`; dridhja mbetet. Cilësimet → Skanimi: titulli
   "Zëri i skanimit" + `#listaZerave` (dy kolona, `.ops-zerat` te stoku.css v66); prekja e zgjedh, e ruan dhe e luan (edhe me tingullin e
   fikur, atëherë lista zbehet `.fikur`); fshihet në PDA si tingulli. Android: `ui/Zerat.kt` me të njëjtat nota (AudioTrack statik, mostra
   16-bit të gjeneruara), `bip()` te Skaneri.kt luan `prefs "zeri"` (ToneGenerator u hoq), `Opsionet.zeri`, karta te CilesimetEkrani
   (`ZgjedhjaEZerit`). KUJDES: kur ndryshon `ZERAT`, ndrysho edhe `Zerat.kt` (teste/v292.js i krahason). (2) Web: `#kameraZoom` dhe
   `#kameraDrita` nga lart (pranë "Mbyll") te `.kamera-poshte` brenda figurës: zmadhimi poshtë majtas, drita poshtë djathtas (56 px; te
   Skanimi i shpejtë 44 px në fund të figurës së shkurtër). Fotoja e pronarit s'kishte fare dritë: disa Android-a e tregojnë `torch`
   vetëm pasi kamera jep figurë, prandaj `rikontrolloKontrollet` pas 1.2 s dhe 3 s e shfaq dritën (dhe zmadhimin) nëse del më vonë.
   Android-i (Skaneri.kt) s'u prek për butonat. Testi `teste/v292.js`. S'është testuar në pajisje të vërtetë.

0000000. **AUTOFOKUSI I KAMERËS NË WEB (v291 = 1.54.1, 11.11.2026, vetëm web telefoni)**: pronari: "ne web app autofokusi i kameres
   so ka bon. Rregulloje edhe mos prish naj sen tjeter". Më parë fokusi i vazhdueshëm kërkohej te `getUserMedia` dhe një herë
   pas nisjes (`aplikoAutofokusin`), dhe vetëm kur kamera e ofronte `continuous`. Tani `mbajFokusin()` (te `pasNisjes`): e vendos
   menjëherë dhe sërish pas 0.7 s dhe 2 s (disa telefona e harrojnë kërkesën e parë sa ndizet kamera); kur kamera ofron vetëm
   `single-shot` (pa `continuous`) e fokuson çdo 2.5 s sa kohë skanohet; pas zmadhimit (1×/2×/3×) dhe dritës fokusi vendoset
   sërish; `ndalFokusin()` te `ndalSkanerin` i ndal të gjitha. Pa kontroll fokusi (iPhone, shfletues pa `focusMode`): asgjë s'thirret,
   si më parë. Prekja e figurës (fokusi në pikë) mbetet. Android-i (ML Kit / CameraX) ka autofokusin e vet dhe s'u prek. Testi
   `teste/v291.js` (gjurmë kamere me `getCapabilities` / `applyConstraints` të rreme). KUJDES: s'kam telefon, prandaj shkaku i saktë
   në telefonin e pronarit s'është vërtetuar; nëse vazhdon, duhet modeli i telefonit dhe shfletuesi. S'është testuar në pajisje të vërtetë.

0000000. **"SHTO" ME SKANIM, KUTIA LART, KËRKESA VETËM ME TË SKADUARAT (v290 = 1.54.0, 11.11.2026, telefoni + PC + Android Hyrja 53)**:
   pronari (5 foto). (1) "Kërko heqje nga rafti": "zhduke [Produktet e mia] leje veq te skadumet": `zgjedhesIKerkeses` (ekipa.js, tel +
   PC) pa tabet (`.krk-tab` s'krijohet më; CSS-ja te `stoku-tokens.css` mbeti pa përdorim), lista = `burimet.skaduara`; tel/PC s'e
   ndërtojnë më listën e produkteve; Android `KerkesaFlete` pa tabet; teksti "Shëno një ose disa produkte të skaduara." dhe
   "Zgjidh produktet e skaduara". MOS e rikthe "Produktet e mia". (2) "Asnjë produkt i skaduar në raft" pa "Shumë mirë!" ("qajo
   shum mire ne fund po ja prish"), kudo (tel, PC edhe 👍, Android). (3) Android: `Modifier.rrotullimMeZbehje()` (Perberesit.kt;
   zbehje 28 dp me `BlendMode.DstIn`, vetëm në anën ku ka ende çipa, si `.af-filtrat.fade-*` te web-i) në vend të
   `.horizontalScroll(rememberScrollState())` te: filtrat dhe muajt e Afateve, çipat e eksporteve dhe të importit, folderat te
   FletaEkrani, "Online tani" dhe kolegët te kërkesa (GrupiEkrani). (4) "Shto" te Afatet (tel + Android): hap DIREKT skanimin; pas
   barkodit del "Afat i ri" me barkodin (emri/furnizuesi plotësohen nga kujtesa, fokusi te emri ose data). Web: `kameraPerAfat`
   te `#afShto`; ✕ s'hap asgjë; PDA, pa leje `kamera`, ose kur kamera s'hapet → forma direkt. Android: `skano { b -> skanuar = b;
   hapur = "" }`; PDA, pa leje `kamera` ose pa lejen CAMERA të telefonit → forma direkt (aty butoni i skanimit e kërkon lejen).
   Produkti pa barkod: ✕ nuk hap formën (pronari s'e kërkoi; mund ta kërkojë). (5) Kutia e skanerit lart ("nto qite nalt se sdi pse
   osht nmes"), kudo ku ka kamerë barkodi: web `#kamera:not(.shpejt) .skan-mbulese` (flex-start, padding si `--ss-siper`);
   `figuraNenKuti` lexon pozicionin e kutisë nga DOM-i, pra leximi e ndjek vetë. Android `Skaneri` (kamera e plotë): `kutiaSiper` =
   shiriti i sipërm + `KONTROLLET_LART`, si te Skanimi i shpejtë (`brendaKutise` / `kutiaESkanimit` e përdorin). Testet:
   `teste/v290.js` i ri; `kerkese-test.js` (dy afate të skaduara, pa tabe) dhe `v268.js` ("Shto" kalon nga kamera) u përshtatën.
   S'është testuar në pajisje të vërtetë.

0000000. **ORA E SAKTË E HEQJES EDHE PA INTERNET NË ORË (v289 = 1.53.3, Worker 168, ora e dorës, 11.11.2026; Android Hyrja 52)**:
   pronari pas v288: "bone edhe nese jam offline ne or me shku sakt sa ora jan hek produktet". **Ora e dorës** (`ora/Api.kt`): çdo
   heqje në radhë (`radha`, pa internet) e mban orën e shtypjes `"k"` (`shtoNeRadhe(..., kur)`); `dergoRadhenPaKyc` e dërgon si
   `kohet` (njësoj si `ids`) për grupin dhe `koha` për një; edhe heqjet me internet (`hiq`, `hiqShume`, rruga një-nga-një) dërgojnë
   `koha` = ora e shtypjes (jo ora pas radhës / riprovimit). Heqjet e vjetra në radhë (pa `"k"`) shkojnë pa orë → ora e serverit.
   **Worker-i** (`/ora/hiq`, `VERSIONI_WORKER` 168): ruan `koha` / `kohet[n]` te `ora-hequr:{uid}` vetëm kur është kohë e kaluar
   deri 7 ditë; e ardhshme (ora e dorës përpara), më e vjetër ose e pavlefshme → `Date.now()` (si më parë). Telefoni/PC/Android e
   marrin këtë orë përmes `/ora/hequrat` dhe v288 e çon te Aktiviteti (`kohaENgjarjes`, deri 30 ditë). `ekipa.js` dhe
   `Push.VERSIONI_WORKER` = 168: derisa PRONARI ta ngjisë Worker-in e ri te Cloudflare, Cilësimet → Njoftimet thonë "Serveri ka kodin
   e vjetër"; pa të, ora e dorës punon si më parë (serveri i vjetër e shpërfill `koha`). Ora e dorës matet me orën e vet: nëse
   ora e saj është gabim, edhe ora e heqjes del gabim (brenda kufijve më sipër). Testi `teste/wp/ora-koha-prova.mjs`;
   `teste/orari-test.js` dhe `wp/marketet-prova.mjs` u përshtatën për 168. S'është testuar në pajisje të vërtetë.

0000000. **ORA E SAKTË E HEQJES TE AKTIVITETI (v288 = 1.53.2, 11.11.2026, telefoni + PC + Android Hyrja 51; ora e dorës dhe Worker-i jo)**:
   pronari (foto e Aktivitetit te Android, tri "Ti e hoqe nga rafti" me të njëjtën orë 13:22): "kur diqka u hek prej raftit pse nuk e
   qet nsa ora u hek po or tjeter". Shkaku: heqjet e bëra në ORËN E DORËS ruhen te Worker-i (`ora-hequr:{uid}`, me `koha`) dhe
   telefoni/PC i zbaton kur hapet (`zbatoHeqjetNgaOra` → `GET /ora/hequrat`); afati merrte `hequrSe = h.koha` (saktë), por ngjarja
   e aktivitetit shkruhej me `koha = tani` (ora e marrjes), prandaj disa heqje dilnin me të njëjtën orë. Tani `shtoNgjarje` (ekipa.js;
   Android `Grupi.shtoNgjarje`) e merr orën nga `kohaENgjarjes(ng.koha, tani)` (binjaku `GrupiLogjika.kohaENgjarjes`, fikstura
   `grupi.kohetNg`): `ng.koha` mbahet vetëm kur është numër, e kaluar dhe jo më e vjetër se 30 ditë; përndryshe "tani" (si më parë
   për të gjitha ngjarjet e tjera). Thirrësit: telefoni `ekNgjarjeAfati('hequr', a, { koha: h.koha })`, PC `ekNgjarjeAfati(lloji, a,
   koha)`, Android `Grupi.ngjarjeAfati("hequr", a, kur)` te `Push.zbatoHeqjetNgaOra`. Ngjarjet e vjetra (me orën e gabuar) mbeten siç
   janë. KUFIZIM: kur ora e dorës ishte pa internet, `h.koha` është ora kur heqja mbërriti te serveri (ora s'e dërgon kohën e vet):
   për ta rregulluar duhet Worker-i + aplikacioni i orës. Testi `teste/v288.js`. S'është testuar në pajisje të vërtetë.

0000000. **XHAMI U HOQ KREJT (v287 = 1.53.1, 10.11.2026, telefoni + Android Hyrja 50)**: pronari pasi e pa në telefon: "Ktheje te mas
   komplet qeto se mut e ke bo heke glassin edhe nweb edhe ne android app". U hoq gjithçka e v286 dhe e Hyrjes 48 / 49: blloku
   "XHAMI" te `css/stoku.css` (tani `?v=65`), `ui/Xhami.kt`, `turbulloPasDritares` / `ngjyraEDritares` / `turbullKurKaDritare`
   te `Flete`, `Konfirmo`, Cilësimet, dritaret e marketeve dhe `MainActivity`; hyrja v286 te `teRejat.js` dhe Hyrjet 48 dhe 49 te
   `TeRejat.kt` (në vend të tyre v287 / Hyrja 50 "Dritaret si më parë"); `teste/v286.js` u fshi, `teste/v278.js` u kthye si ishte.
   Dritaret janë prapë me ngjyrë të plotë (`--sb-surface` / `n.surface`) dhe hija `--sb-overlay` / `n.overlay`. MOS e propozo dhe
   mos e rikthe xhamin / tejdukshmërinë / turbullimin (është te lista e të refuzuarave). Dy hyrjet më poshtë (v286 dhe "xhami
   s'dukej") mbeten vetëm si histori. Testi `teste/v287.js`. S'është testuar në pajisje të vërtetë.

0000000. **ANDROID: XHAMI S'DUKEJ (10.11.2026, vetëm `vendas/`, Hyrja 49)**: pronari pas v286: "Pse ne android app njejt kirnifar dallimi
   so?". Shkaku: `turbulloPasDritares()` mbështetej te turbullimi i sistemit (`FLAG_BLUR_BEHIND` + `isCrossWindowBlurEnabled`), por
   (a) `ModalBottomSheet` i Material 3 1.3 s'është `Dialog` (s'ka `DialogWindowProvider`), pra te dritaret nga poshtë s'vendosej
   kurrë; (b) shumë telefona e kanë të fikur turbullimin mes dritareve. Tani turbullohet VETË FAQJA e aplikacionit:
   `Xhami.hapura` (numri i dritareve të hapura, gjendje e Compose-it) + `Modifier.turbullKurKaDritare()` (`blur(22.dp)`) te Column-i
   kryesor i `Rrenja` (`MainActivity`; njoftimi i shkurtër mbetet jashtë, i qartë); `turbulloPasDritares()` vetëm e rrit/zbret numrin. Punon në çdo telefon me Android 12+ (`Modifier.blur`
   = RenderEffect, pa leje të sistemit); nën Android 12 dritaret mbeten me ngjyrë të plotë. MOS u kthe te `FLAG_BLUR_BEHIND`.
   Kufizim: dritarja që hapet mbi një dritare tjetër e turbullon vetëm faqen, jo dritaren poshtë saj. S'është testuar në pajisje
   të vërtetë (as kjo s'është parë me sy).

0000000. **DRITARET SI XHAM (v286 = 1.53.0, 10.11.2026, telefoni + Android Hyrja 48; PC dhe ora jo)**: pronari (foto e dritares "Çfarë
   ka të re"): "A munesh mi bo te tejdukshme pak qeto ku dalin si xham po jo bash ekstrem"; pas shembullit me 3 shkallë (A 86%,
   B 74%, C 60%) zgjodhi C: "Bone c, po nese sum pelqen e hekmi. Kudo qe ka qesi qe dalin permi faqen kryesore". MUND TA KËRKOJË
   HEQJEN: është bërë që të hiqet me një lëvizje. **Web (telefoni)**: NJË bllok në fund të `css/stoku.css` ("v286: XHAMI" deri
   "FUNDI I XHAMIT"; fshije bllokun dhe gjithçka kthehet si më parë): variablat `--sb-xham` (e çelët `rgba(255,255,255,.60)`,
   e errët `rgba(44,49,62,.60)`: pak më e çelët se sfondi, përndryshe xhami s'duket), `--sb-xham-buze` (vija e ndritshme lart),
   `--sb-xham-hije`, `--sb-xham-mbulese` (hija mbi faqe më e lehtë: .26 / .34 në vend të .5 / .6), `--sb-xham-toast`; brenda
   `@supports (backdrop-filter)`: `.mbulese:not(.faqe-e-plote):not(#dlgOpsione) > .dialog` (të gjitha dritaret nga poshtë dhe
   konfirmimi `dlgFshirje`), `.sb-menu` (menyja e eksportit, të dy temat), `#toast`, shiriti ngjitës `#dlgAfImport .veprime`:
   `blur(28px) saturate(1.6)` (toast 20 px). Faqet e plota (`.faqe-e-plote`: Afatet, Grupi) dhe Cilësimet (`#dlgOpsione`) mbeten
   me ngjyrë të plotë. `css/stoku.css?v=64`. **Android**: `ui/Xhami.kt` (`Xhami.AKTIV = false` e heq krejt): `turbulloPasDritares()`
   thirret brenda përmbajtjes së dritares, e gjen dritaren (`DialogWindowProvider`) dhe vendos `FLAG_BLUR_BEHIND` me
   `blurBehindRadius` 22 dp; vetëm Android 12+ dhe kur `isCrossWindowBlurEnabled` (jo në kursim baterie); `ngjyraEDritares(turbull)`
   = ngjyra 60% kur ka turbullim, përndryshe `n.surface` e plotë (teksti s'bëhet kurrë i palexueshëm). U lidh te `Flete` (të gjitha
   dritaret nga poshtë; edhe `scrimColor` më i lehtë), `Konfirmo`, konfirmimi i produkteve pa emër (Cilësimet) dhe dy dritaret e
   marketeve. NDRYSHIM NGA WEB-i: te Android turbullohet e gjithë faqja pas dritares (jo vetëm pjesa nën të), sepse sistemi turbullon
   pas gjithë dritares. Menytë e Android-it (`DropdownMenu`, `Popup`) dhe njoftimi i shkurtër mbetën si më parë (pa turbullim do
   të ishin të palexueshme). Testi `teste/v286.js`. S'është testuar në pajisje të vërtetë (te Android s'e kam parë fare me sy).

0000000. **ANDROID: SHPEJTËSIA ME SHUMË TË DHËNA + LEXIMI I KODIT (10.11.2026, vetëm `vendas/`, Hyrja 47)**: vazhdim i v285. Matja
   me JVM (scratchpad `logjika-lokale/perf/PerfTest.kt`: 3000 afate + 6000 produkte; telefoni është disa herë më i ngadaltë):
   renditja 116 → 43 ms (e ftohtë), bashkimi + krahasimi i dyqanit rreth 50 deri 80 ms. (1) `Afatet.kt` (rezultatet s'ndryshojnë,
   testet e fiksturave kalojnë): `dataETani` e mban ditën e sotme për të njëjtën sekondë dhe zonë (`Sot`, `@Volatile`),
   `dataNgaIso` me kujtesë (`ConcurrentHashMap`, zbrazet pas 4000), `krahaso`: dy data të vlefshme "VVVV-MM-DD" krahasohen si
   tekst i thjeshtë (pa normalizimin NFD të `krahasoTekst`), shprehjet e rregullta një herë (`MUAJI_FILLIM`, `HAPESIRAT`).
   (2) Shprehje të rregullta që krijoheshin për çdo element: `ImportiAfateve.kt` (çdo qelizë e skedarit), `Marketet.emriINormalizuar`,
   `Grupi.normalizoEmrin` (çdo grup i listës publike në çdo kërkim), `MarketetUI.emriPerKerkim`, `Dyqani.furnizuesitPerSugjerim`;
   `Dyqani.furnizuesiNgaBarkodi` pa renditur të gjitha afatet (`filter` + `maxByOrNull`). (3) `Sinkronizimi.kt`: bashkimi dhe
   krahasimet e dyqanit të plotë (`bashkoPaFshirje`, `Bashkimi.eNjejte`) bëhen te `Dispatchers.Default`, zbatimi mbetet në fillin
   kryesor: `zbatoNgaCloudBashkuar` punon një nga një (`dukeZbatuar`; ndryshimi që vjen ndërkohë pret te `remoteNePritje`) dhe
   e zbaton rezultatin VETËM kur `Dyqani.versioniLokal` s'ka ndryshuar dhe s'po sinkronizohet (përndryshe provon sërish me gjendjen
   e re); `kryeSinkronizimin` e mban `dukeSinkronizuar` true deri pas krahasimit; `Dyqani.zbatoBashkimin(b, dihetQeNdryshon)`
   e kapërcen krahasimin e dytë. Leximi rresht për rresht (pa gabime funksionale): `ora/` e gjitha; `vendas/`: Dyqani, Grupi,
   Sinkronizimi, Llogaria, Push, KoleksioniMeKopje, StokuApp, MainActivity, ruajtja e afatit te AfatetEkrani. Pa u lexuar rresht
   për rresht mbetën pamjet (`ui/*` përveç pjesëve të përmendura), Regjistri, Merchandiseri, Admini, LeximiAI, Eksportet.
   S'është testuar në pajisje të vërtetë.

0000000. **KONTROLLI I PROJEKTIT PAS v284 (10.11.2026, vetëm `vendas/`, Hyrja 46; web, ora dhe Worker-i pa ndryshim)**: pronari:
   "Kontrolloje komplet projektin ... per bugs edhe permirsime urgjente ... critical bugs". U kontrollua: ESLint (no-undef,
   no-dupe-keys, no-unreachable etj.) mbi të gjithë JS-në e web-it dhe Worker-in (pa gabime të vërteta), rregullat e Firestore
   për `feed` (lejojnë fushën e re `artikujt`), leximi i `Sinkronizimi.kt`, `Api.kt` + `MainActivity.kt` të orës, rrugët e
   Worker-it (`/ora/*`, `/fjalekalimi/*`), kërkimi i kasteve të rrezikshme te Kotlini, dritarja `dlgEkNgjarja` me 30 artikuj me
   emra shumë të gjatë në 320 / 390 / 1024 px (asgjë jashtë ekranit), "majmuni" (prekje të rastësishme, tel + PC, dy temat).
   Gabim kritik s'u gjet. Dy rregullime qëndrueshmërie te Android: (1) `Sinkronizimi.sinkronizoNeHyrje`: kur leximi i parë
   dështon pa ndryshim rrjeti (gabim i çastit), provohet vetë pas 15 s dhe te `neRikthim()`; më parë dëgjuesi i pajisjeve të
   tjera s'nisej deri te rihapja e aplikacionit ose ndërrimi i rrjetit; (2) `GrupiEkrani.afatetE`: vetëm afatet me `id`, një herë
   secili (LazyColumn rrëzohet me çelësa të dyfishtë; të dhënat e kolegëve vijnë nga pajisje të tjera). S'është testuar në
   pajisje të vërtetë.

0000000. **AKTIVITETI: DRITARJA "VETËM SHIKO" (v284 = 1.52.0, 10.11.2026, telefoni + PC + Android Hyrja 45; ora e dorës jo)**: pronari:
   "Kur po klikoj 'ti shtove 1 afat të ri' ose 'filani shtoi nje afat te ri' nuk po e qet bash qat afat po veq po tqet te afatet e
   qatij personi. Bone jo veq te kjo po te krejt opsionet kur klikon te aktiviteti me mujt me pa qka ka shtu psh cilin afat ose
   produkt, jo me mujt me ndryshu po veq me pa, edhe e len krejt pjestart e qatij grupi me mujt me pa". E ZËVENDËSON lundrimin e
   v283 (u hoqën çipi "Nga aktiviteti · N afate ✕", `ekIdsFiltri` / `ekV.ids` / `idsF` dhe hapja e dritares së ndryshimit; mos i
   rikthe). Tani ÇDO rresht i Aktivitetit (edhe lajmërimi, anëtari i ri, kërkesat) është i prekshëm dhe hap një dritare vetëm
   për shikim: `dlgEkNgjarja` (statike te `index.html` dhe `pc.html`, vetëm butoni "Mbyll"; te telefoni edhe te
   `ANULO_SIPAS_DIALOGUT`), te Android `NgjarjaFlete` + `KartaEArtikullit` (GrupiEkrani.kt). Logjika e pastër te `ekipa.js`
   (binjaku `GrupiLogjika.kt`, fiksturat `grupi.detajet` / `grupi.artikujt` / `grupi.anetaretD`, `GrupiTest.detajet`):
   `detajetENgjarjes(ng, uidIm, anetaret, tani)` → `{ lloji, kush, cfare, avatar, kur, rreshtat: [{ e, v }], tekst, artikujt, shenim }`;
   çdo artikull ka fushat e pastra (`id, emri, barkodi, data, sasia?, furnizuesi?, mk?`) + `st` ('' = pa kuti ditësh), `n`, `mesazh`,
   `shenim`. Mesazhi është neutral (pa "Ky produkt duhet të hiqet" dhe pa "Plotësoje", se shikuesi s'është pronari). Burimi i
   artikullit: afati i TANISHËM i pronarit kur gjendet sipas id-së (te lista e `anetaretMeAfate()`), përndryshe FOTOGRAFIA që e
   mban vetë ngjarja. Fotografia: ngjarja `afate-te-reja` dërgohet tani edhe me `artikujt` (deri 30, `artikulliINgjarjes(a)`, me
   emrin e marketit `mk`; rregullat e Firestore s'ndryshojnë, se `feed` lejon fusha shtesë), që çdo anëtar ta shohë afatin edhe
   kur fshihet më vonë ose kur lista e kolegut s'është ngarkuar; ngjarjet e tjera i kanë prej kohësh `produkti/barkodi/data/sasia`.
   Ngjarjet e vjetra "shtoi N afate" pa `ids` (para v283): afatet gjenden sipas kohës (`krijuarSe`, ose `ndryshuarSe` te
   përmbledhjet e kolegëve: zinxhir me hapa deri 30 s para ngjarjes) dhe del shënimi "Aktivitet i vjetër…"; kur s'gjendet asgjë:
   "Ky afat nuk gjendet më. Mund të jetë fshirë ose ndryshuar.". "Nuk gjendet më në listë." del vetëm kur lista e pronarit është
   ngarkuar dhe ngjarja është më e vjetër se 10 min (përmbledhja publikohet me pak vonesë). Kontrolluesi: `ekK.detajetENgjarjes(ng)`
   + opsioni i ri `afatetMeEmra()` (afatet e mia me `mk`); Android: `Grupi.detajetENgjarjes(ng, anetaret, tani)`.
   `objektiINgjarjes` mbeti te logjika (pa përdorim te pamjet). Testi: `teste/v284.js` (pjesët 2 dhe 3 të `teste/v283.js` u hoqën).
   S'është testuar në pajisje të vërtetë.

0000000. **AKTIVITETI HAP AFATIN (v283 = 1.51.0, 09.11.2026, telefoni + PC + Android Hyrja 44; ora e dorës jo)**: pronari: "kur klikon
   te ni produkt ose 1 afat qe u shtu me ta hap direkt qat produkt ose afat". `StokuEkipa.objektiINgjarjes(ng)` (binjaku
   `GrupiLogjika.objektiINgjarjes` + fikstura `objektet`) kthen `{pronari, ids, kerko}` për ngjarjet e afateve (hequr, heqje-*,
   rikthyer, admin-afat, afate-te-reja, kerkese-*). `afate-te-reja` tani ruan edhe `ids` (deri 30; rregullat e Firestore s'e
   ndalojnë fushën shtesë). Prekja: afat i yti me 1 id → hapet dialogu i afatit; ndryshe → afatet e anëtarit (ose të gjithë grupit)
   të filtruara me ato id (çipi "Nga aktiviteti · N afate ✕") ose me kërkim sipas barkodit/emrit për ngjarjet e vjetra pa id.
   Ora s'ka listë aktiviteti, ndaj s'u prek. Testi `teste/v283.js`.
0000000. **ORA E KOSOVËS KUDO (v282 = 1.50.0, 09.11.2026, telefoni + PC + Android Hyrja 43 + ora e dorës)**: pronari (foto: Aktiviteti
   "06:25" në vend të "07:25"): "ora duhet mu kon prej stoku e jo prej telefonit ose galaxy watch ... 24 oresh ... automatik kur tbohet
   ora verore". RREGULL: koha e Stoku-t = `Europe/Belgrade` (ora e Kosovës), JO zona e pajisjes. Web: `afatet.js` → `dataKs(ms)` (Date me
   fushat lokale = ora në Kosovë, me `Intl.DateTimeFormat` + `formatToParts`), `oraKs`, `sot(tani)`, `ditetDeri`, `msNgaKs(v,m,d,h,mi)`
   (momenti i vërtetë, p.sh. mesnata/fillimi i muajit), `vendosZonen`/`zona` (testet: UTC). `ekipa.js` (kohaRelative, titulliDites,
   kalendari, statistikat, `zonaKohore()` për orarin e njoftimeve), `app-tel.js`/`app-pc.js` (`oraKs()`, PC `mesnataKs()`), `porta.js`
   (oraNga, prova), `xlsx.js` (dataExcel dhe ora e zip-it). MOS përdor `new Date()`/`getHours()` direkt për kohë që shfaqet. Android +
   ora e dorës: `KohaKosoves` (`TimeZone.setDefault(Europe/Belgrade)` në `StokuApp`/`StokuOraApp` + rivendosje te `onResume` dhe kur sistemi
   ndërron zonën/orën) → krejt `systemDefault()`, `SimpleDateFormat`, `LocalDate.now()` dhe `tz` që u dërgohet serverit. Fiksturat:
   `vendosZonen(process.env.TZ)` (të njëjta me para). Testi `teste/v282.js` (pajisje në UTC, New York, Tokio). S'është testuar në pajisje të vërtetë.

0000000. **ORA: PRODUKTET ME 8 DERI 30 DITË NË LISTËN KRYESORE (vetëm aplikacioni i orës; kontrolli i krejt projektit, 09.11.2026)**:
   gabim i vjetër: kur u hoq chip-i "8 deri 30 ditë" (shiko më poshtë "ORA: PA PAMJA…"), pronari tha "dalin lart te lista kryesore",
   por lista kryesore kishte vetëm "Kanë skaduar", "Skadojnë sot", "Këtë javë" (serveri: 1–7 ditë) dhe chip-in "Mbi 30 ditë" →
   produktet me 8–30 ditë s'dilnin askund (vetëm te kërkimi). Tani `ListaEkrani` ngarkon edhe `/ora/krejt` (`ngarkoKrejt()` bashkë me
   `ngarko()` dhe te "Rifresko") dhe pas "Këtë javë" shfaq "8 DERI 30 DITË · n" (`d7 < data ≤ d30`, pa ato të "Këtë javë"). Worker-i
   s'u prek. S'është testuar në orë të vërtetë.

0000000. **RREGULL (pronari, 09.11.2026): "KREJT PROJEKTI" = KATËR PJESË**: kur pronari thotë "krejt projektin" (p.sh. "kontrolloje
   krejt projektin për bugs"), fjala është GJITHMONË për: web-in e telefonit (`index.html`/`app-tel.js`), web-in e PC-së
   (`pc.html`/`app-pc.js`), aplikacionin Android (`vendas/`) dhe aplikacionin e orës (`ora/`), pra krejt çka ka Stoku. Kontrolli
   për gabime duhet të mbulojë kodin e të katërtave (jo vetëm testet automatike të web-it) dhe raporti thotë qartë çka u kontrollua
   dhe çka jo. (v281 kontrolloi kryesisht web-in; pronari e vuri re.)

0000000. **GJUHA STANDARDE + KONTROLLI I PROJEKTIT (v281 = 1.49.6, 08.11.2026, telefoni + PC + Android Hyrja 42 + ora)**: pronari:
   "gjuhen apet ke shtu ... fjal sikur qysh e foli une e jo me gramatik". RREGULL: tekstet që i sheh përdoruesi (web, "Çka/Çfarë
   ka të re", Android, ora) janë në shqipe STANDARDE, edhe pse me pronarin flasim joformal: "të gjitha / i gjithë / e gjithë X"
   (jo "krejt X"; "krejt" mbetet vetëm si ndajfolje: "zhduket krejt"), "tani" (jo "tash"), "çfarë" (jo "çka": "Çfarë ka të re"),
   pa paskajore gege ("me i importu"). U ndryshuan edhe `lejet.js` + `Lejet.kt` (përshkrimet), fiksturat, testet që kontrollonin
   tekstet. Testi `teste/v281.js` i kërkon këto forma te tekstet. Kontrolli: id-të e JS ekzistojnë në HTML, ekranet kryesore (390/320
   px, të dy temat, PC) pa gabime JS dhe pa dalë jashtë ekranit; data e sotme llogaritet lokalisht (jo UTC). Worker-i s'u prek.
   S'është testuar në telefon të vërtetë.

0000000. **MENYJA E "EKSPORTO" SA TEKSTI + TEKSTI I IMPORTIT (v280 = 1.49.5, 08.11.2026, telefoni + PC + Android Hyrja 41)**: pronari:
   "ngushtoje boxin sa teksti" → `.sb-menu` `width: max-content` (pa `min-width: 210px`), `.sb-menu__item` `nowrap`; Android pa
   `widthIn(min = 210.dp)` te `MenyjaEksportit`. Teksti i importit, forma "C" (vetëm për importin, pa muajt): "Importo afatet nga një
   skedar Excel (.xlsx) ose .csv." (telefoni `#aiHapi1 .hint`, PC `#aiZona small`, Android `AfatetImportFlete`). Testi `teste/v280.js`.
   S'është testuar në telefon të vërtetë.

0000000. **"EKSPORTO SI FOTO" E RI-ORGANIZUAR (v279 = 1.49.4, 07.11.2026, telefoni + Android Hyrja 40)**: pronari ("shum keq u doka";
   pas 5 ideve zgjodhi "ideja 5"): "Të gjithë" pranë titullit (`.aef-koka`), nëntitulli "Një foto për secilin furnizues.", kërkimi i
   furnizuesit (`#aefKerko`, vetëm kur janë 6 e më shumë; filtron pa i humbur të zgjedhurit), lart "Me afate të skaduara" (etiketa e kuqe)
   e poshtë "Të tjerët" ("Furnizuesit" kur s'ka të skaduar), secili grup në kartë `surface-2` me rreshta: kutia 24 (vijë `faint` 2, e
   qartë në temën e errët), emri, "N afate" djathtas. Lista lëviz vetë (web `max-height: 52vh`, Android 50% e ekranit), butoni "Krijo"
   me ikonë poshtë saj, "Anulo" nën të. Android `AfatetFotoFlete` + `RreshtiIFurnizuesit`. Testi `teste/v279.js`; v274 u përshtat.
   **Muaji nga emri i fletës (pronari: "kerkush si emerton mujt qeshtu")**: `muajiNgaEmri` (afatet.js + `ImportiAfateve.kt`) pranon
   vetëm emrin e saktë shqip të muajit (pa dallim shkronjash të mëdha/vogla, ë/ç, hapësira anash); "Nëntor2", "Nëntor (2)", "nov",
   "November", "Dhjetor 2026" → null. MOS e rikthe "Nëntor2". Teksti i importit: "(Nëntor, Dhjetor…)". Fiksturat e rifreskuara.
   Android: menyja e "Eksporto" me ikonat si te web-i (`Ik.ExcelFleta`, `Ik.Pdf`, `Ik.Foto`, 18 dp, `muted`).
   S'është testuar në telefon të vërtetë.

0000000. **"SHTO" SI "IMPORTO" / "EKSPORTO" + MENYJA E QARTË NË TEMËN E ERRËT (v278 = 1.49.3, 07.11.2026, telefoni + Android Hyrja 39)**:
   pronari (foto nga telefoni): menyja e "Eksporto" "menxi po dallohet ne dark mode"; "Shto" pa vijën e kaltër, "njejt si" Importo /
   Eksporto. "Shto" tash me kornizë `line` dhe ngjyrë `ink` (ikona e barkodit mbetet). Menyja në temën e errët: sfondi `surface-2`
   + vijë e bardhë 16% (web `.sb[data-tema="dark"] .sb-menu`, vlen për krejt `.sb-menu`; Android `DropdownMenu(border = …)` te
   `MenyjaEksportit`). Testi `teste/v278.js`. S'është testuar në telefon të vërtetë.

0000000. **"SHTO" ME KORNIZË BLU + "IMPORTO" / "EKSPORTO" TË NDARË (v277 = 1.49.2, 07.11.2026, telefoni + Android Hyrja 38)**: pronari
   s'e deshi v276 ("shum keq u doka"); pas 10 ideve për ndryshim total zgjodhi "ideja 10" me "B": "Shto" = kornizë `accent-text` 1.5,
   pa sfond, ikona 19 me këndet e skanerit dhe tri vija barkodi (pa "+", sa ikonat poshtë; `Ik.ShtoBarkod`) + teksti "Shto". "Skedarët"
   u nda në dy butona pranë njëri-tjetrit nën "Shto" (kornizë `line`, ikona 19 sipër tekstit 12): "Importo" (`#afImporto`, hap direkt
   importin e Excel-it, leja `afatetImporto`) dhe "Eksporto" (`#afExcel`, menyja Eksporto Excel / PDF / si foto; fshihet pa
   `eksportExcel` dhe `eksportPdf`). Web: `.sb-action-shto`, `.sb-ie`, `.sb-action-kv` (padding horizontal 0 që flex-i t'i bëjë
   të barabartë). Android: `ButoniShto`, `ButoniKatror`, `MenyjaEksportit`; contentDescription "Shto afat", "Importo", "Eksporto".
   U hoqën `Ik.KalendarPlus`, `Ik.Dosje`, `Ik.ShigjetatLartPoshte`. Testi `teste/v277.js` (zëvendëson v276.js). S'është testuar në telefon të vërtetë.

0000000. **BUTONAT "SHTO" DHE "SKEDARËT" VETËM ME IKONA (v276 = 1.49.1, 07.11.2026, telefoni + Android Hyrja 37)**: pronari ("Excel" s'i
   shkonte më se ka edhe PDF/foto/import; pas shumë idesh) zgjodhi "ideja 8": dy katrorë gri (`--sb-surface-2` / `n.surface2`), pa tekst
   e pa ngjyra. "Shto" = kalendar me "+" (`Ik.KalendarPlus`, 30), ish "Excel" = dosja me rrethin e shigjetave lart/poshtë poshtë djathtas
   ("C1", "pak ma mrena"): rrethi `ink` me shigjetat dhe unazën me ngjyrën e butonit (web: një SVG me `overflow=visible`, `.ik-shenja`;
   Android `IkonaESkedareve`). Emrat mbeten për lexuesin e ekranit: aria-label / contentDescription "Shto afat" dhe "Skedarët" (testet
   e Android-it i prekin me to). Menyja e njëjtë. Testi `teste/v276.js`. S'është testuar në telefon të vërtetë.

0000000. **AFATET NË PDF PËR PRINTIM + BARKODET PA ZERO ME PIKË (v275 = 1.49.0, 07.11.2026, telefoni + PC + Android Hyrja 36)**: pronari:
   "bone edhe me i eksportu afatet krejt qka i ke skenu ose te ni muaji te caktum etj me pas opsione tjera, me i eksportu ne pdf file per me
   printu ... veq ne white mode". Zgjodhi (pas 5 ideve) "ideja 1" (tabela) dhe dritaren "A"; pastaj: "hiqja pdf-s gjendja" (ditët e mbetura
   s'vlejnë të nesërmen), "koka 1" për faqen e parë me vetëm datën (pa "Printuar"), "Të gjitha" e jo "Krejt" te Periudha. Afatet → "Excel"
   → "Eksporto PDF" (leja `eksportPdf`, pas "Eksporto Excel"). Dritarja (web `#dlgAfPdf`, Android `AfatetPdfFlete`): katër rreshta si te
   Cilësimet (Periudha / Gjendja / Furnizuesi / Renditja, me ikona me ngjyrë); te web-i një `<select>` i padukshëm mbulon krejt rreshtin
   (lista e telefonit), te Android-i DropdownMenu. Numrat te zgjedhjet; "N afate · F faqe A4". PDF-ja (web jsPDF me helvetica, Android
   `EksportiPdf.kt` me PdfDocument dhe Onest; mm njësoj, ndryshoji bashkë): faqja 1 logoja e vogël + data djathtas, "Lista e afateve" në
   mes, poshtë "Periudha: Të gjitha · 11 produkte · 80 copë" (vlerat të trasha), 33 rreshta; faqet e tjera kokë e ngushtë (logoja, titulli
   në mes, të dhënat djathtas), 35 rreshta; kolonat # / Produkti / Barkodi / Furnizuesi (jo te merchandiseri) / Copë / Skadon, rreshtat me
   sfond të lehtë një po një jo; poshtë "Krijuar me Stoku · data, ora" dhe "Faqja X nga Y". Pastaj si eksportet e tjera: "Dërgo në PC" ose
   "Shkarko këtu" (Android: SkedariFlete). **Barkodet** (pronari: "zeroja ... po doket si 8"): JetBrains Mono (zeroja me pikë te TTF-ja e
   Android-it; varianti s'ekziston te fonti ynë) u zëvendësua me Onest + shifra me gjerësi të njëjtë (`tabular-nums` / `tnum`) te: web
   `.sb-row__code`, `.artikull .kodi`, `.af-kodi`, `#afatBarkodi`, `.ss-kodi`, PC `.sbp .mono` (barkodet e tabelave dhe fushat); Android
   `txNum` (kartat, lista e stokut, Grupi, Skanimi i shpejtë, fusha e barkodit, kodi 6-shifror), fotoja për furnizuesin, PDF-ja, numri
   poshtë barkodit te etiketat PDF (JsBarcode `font: 'Onest'`, Android Paint). Mono mbetet vetëm te "XLS", logoja, kodet e grupit, ekrani i
   rrëzimit. Testet: `teste/v275.js` (menuja, 4 rreshtat, zgjedhjet, PDF-ja 1 faqe dhe 3 faqe, me muaj, pa lejen), `PamjetTest.eksportiPdf`.
   S'është testuar në telefon të vërtetë as në printer.

0000000. **AFATET SI FOTO PËR FURNIZUESIN (v274 = 1.48.0, 07.11.2026, telefoni + Android Hyrja 35)**: pronari (pas 5 ideve, zgjodhi
   "ideja 5"): "boma ideja 5 po ja pershtat edhe per white mode nese e ka dikush aktiv. edhe butonin per eksport si foto e len qaty ku po
   shkrun excel te afatet qe osht ner shto". Afatet → "Excel" (nën "Shto") → "Eksporto si foto" (pas "Importo Excel" / "Eksporto Excel",
   leja `eksportExcel`). Dritarja (web `#dlgAfEksFoto`, Android `AfatetFotoFlete`): furnizuesit e afateve aktive të marketit
   (`furnizuesitELista`, "Pa furnizues" në fund) me "N afate · M të skaduara", "Të gjithë"/"Asnjë"; i vetmi zgjidhet vetë. Për secilin
   furnizues një JPG: 540 njësi × 2 = 1080 px e gjerë, aq e gjatë sa afatet (krejt në një foto; mbi 100 afate "Pjesa 1 nga 2"), pa të
   hequrat, renditur si lista (`krahaso`). Pamja (ideja 5): logoja + data (cip i verdhë), "AFATET E PRODUKTEVE", emri i furnizuesit,
   "marketi · dërgoi agim", tri kutitë (të skaduara + pa datë / afër / në rregull), rreshtat me vijën me ngjyrë majtas (emri deri në 2
   rreshta, "copë · data", barkodi mono) dhe ditët djathtas ("−2 ditë më parë", "Sot skadon", "12 ditë", "2 muaj"), poshtë "Krijuar me
   Stoku · stoku.site" dhe ora. Tema sipas aplikacionit (`htTema()` / `N.erret`): e errët #0f1115 ose e çelët #f6f5f2. Web: canvas
   (`aefVizato` te app-tel.js, Path2D për shkronjat e logos), `toDataURL` sinkron që `navigator.share` të mbetet brenda prekjes; pa
   "Shpërndaj" shkarkohen. Android: `EksportiFoto.kt` (Canvas + Paint, Onest/JetBrains Mono nga res/font, `PathParser`), në
   `Dispatchers.Default`, `cache/eksportet`, `ACTION_SEND` / `ACTION_SEND_MULTIPLE` me FileProvider. Dy kodet e vizatimit janë njësoj:
   ndryshoji bashkë. Merchandiseri (pa furnizues): krejt afatet në një foto me emrin e marketit. PC-ja s'u prek. Testet: `teste/v274.js`
   (menuja, dritarja, 2 foto 1080, e çelët/e errët, shkarkimi, pa lejen), `PamjetTest.eksportiFoto` (dritarja + fotot + emrat). Kujdes:
   WhatsApp i zvogëlon fotot shumë të gjata (me "HD" ose si dokument mbeten të qarta). S'është testuar në telefon të vërtetë.

0000000. **ANDROID: KURSORI TE DATA (05.11.2026, vetëm `vendas/`, Hyrja 34)**: pronari (foto e "Afat i ri", "23-01-"): "kur je tu e shkru
   daten vijen po ta qitke mas cursorit". Shkaku: `Fusha` (BasicTextField me String) e merrte tekstin e formatuar nga thirrësi
   (`formatoDatenGjateShkrimit`: "23" → "23-"), por kursori mbetej te pozicioni i tastierës (para vizës), kështu që shifra e radhës hynte
   para vizës ("0", "1" → "23-10"). Tash `Fusha(..., formato = { riu, para -> ... })`: fusha mban vetë `TextFieldValue` dhe e vendos
   kursorin me `kursoriPasFormatimit` (pas po aq shifrave sa ishin para tij + pas vizave të shtuara menjëherë pas tyre); ndryshimi nga
   jashtë e vë kursorin në fund. Përdoret te "Afat i ri" (AfatetEkrani) dhe te rreshtat e fletës (FletaEkrani). Testi
   `PamjetTest.dataShkruhetMeRadhe` ("230126" → "23-01-26"; fshirja + "0" → "23-0"). Web-i s'u prek. S'është testuar në telefon të vërtetë.

0000000. **ANDROID: PËRDITËSIMI SI FAQE E PLOTË + KONTROLLI SA HERË HYN (04.11.2026, vetëm `vendas/` + workflow, Hyrja 33)**: pronari
   (foto e dritares gri "Version i ri i Stoku-t" të Android-it): "Qomi njo 5 ide per ket kutin e update-it ... qysh e ka me ju
   pershtat android appit"; pas 5 ideve në foto: "Bone opsionin 5, met dal si te hish ne app meniher mu bo check for update qdo her.
   Amo qekjo mu kon veq ne android app". Web-i s'u prek.
   - `Perditesimi.kt`: pa `AlertDialog`; `gjendja: MutableStateFlow<Gjendja?>` (faza "pyet" | "shkarkim" | "gabim", lexuar/gjithsej,
     `teReja`), `shkarko(a)`, `anulo()`, `mbyll()` ("Më vonë": del sërish në hyrjen e radhës). `kontrollo` sa herë `onResume`, me
     `PUSHIMI_MS` = 2 min (kalimet e shpejta s'e përsërisin), pas dështimit 5 min; `If-None-Match` + `perditesimi_etag` /
     `perditesimi_rez` (304 s'numërohet te kufiri 60/orë/IP i GitHub-it: shumë telefona në të njëjtin Wi-Fi); `per_page=20`.
   - `ui/PerditesimiUI.kt` `PerditesimiFaqja()` (mbi gjithçka te `MainActivity`, në `Box` me `Rrenja`/`EkraniIRrezimit`): ikona e shkarkimit
     në katror blu 96, "Përditëso Stoku-n", cipat "0.1.<i tanishmi> → 0.1.<i riu>", karta "ÇKA KA TË RE" (deri 6 pika), "Të dhënat dhe
     hyrja mbeten siç janë.", "Përditëso tani" (56) + "Më vonë"; shkarkimi: "Duke e shkarkuar…", shiriti, "3,2 MB nga 9,4 MB (34%)",
     "Anulo"; gabimi: "Provo prapë". BackHandler = "Më vonë" / "Anulo".
   - **"Çka ka të re" e versionit të ri**: `vendas-apk.yml` (hapi "Shënimet e versionit") e shkruan trupin e Release-it nga `TeRejat.kt`
     (5 hyrjet e fundit: "[nr] titulli" + "• pika"), `body_path: shenimet.md` (artifact-i bashkë me APK-në). `Perditesimi.teReja(body)` merr
     vetëm hyrjet me `nr` > më i madhi te `TeRejat.LISTA` i telefonit. Release-t e vjetra (pa këto rreshta): faqja pa kartën.
   - Telefonat me versionin ≤ 116 e shohin edhe një herë dritaren e vjetër (kodi i ri vjen me APK-në e re).
   - `PamjetTest`: `light/dark-41-perditesimi`, `-42-perditesimi-shkarkim` (+ `teReja` dhe "Më vonë"). S'është testuar në telefon të vërtetë.

0000000. **VENDI I BUTONIT TË SKANIMIT: MAJTAS / NË MES / DJATHTAS (v273 = 1.47.0, 04.11.2026, telefoni + Android Hyrja 32)**: pronari
   (foto e butonit blu/i verdhë brenda folderit): "Shto opsion te cilesimet > skenimi ... me mujt me i qit anen e majt, te djatht ose ne
   mes ... A standard me qen nmes per krejt. Ne android app edhe web app boni. Edhe shtonja ni foto tvogel te cilesimet skenimi"; pastaj
   (pas fotos së parë): "Nalt ku osht mir po doket me foto, po qaty posht ren ku jan 3 aty mos e qit foto ska nevoj".
   - **Web (telefoni)**: `opsione.vendiFab` ('majtas' | 'mes' | 'djathtas', parazgjedhja 'mes' për krejt, edhe për ata që s'kanë zgjedhur);
     `zbatoVendinEFabit()` vendos `#skanFab[data-vendi]` (CSS: mes = `left: 50%; translateX(-50%)`, majtas = 20 nga ana, djathtas si më
     parë). Cilësimet → Skenimi: `#titVendiFab` "Butoni i skanimit" + `#seksionVendiFab` (karta: `.ops-fab-pill` = fotoja e vogël e
     butonit me të dy ikonat + shpjegimi; `#segVendiFab` tri butona vetëm me emër, 48 të lartë, stili i `.ops-tema`). Fshihet në PDA
     dhe pa lejet (kamera / Skanim i shpejtë) te `rifreskoFabin`. Toast-i brenda folderit (`html.me-fab #toast`) del 102 nga fundi, mbi butonin.
   - **Android**: `Opsionet.vendiFab` (pref "vendi_fab", `VENDET_FAB`), `ButoniLundrues` me `Alignment.BottomStart/Center/End`;
     `Skenimi()`: `TitulliGrupit("Butoni i skanimit")` + `KartaOps` me `FotoEButonit()` dhe tri `ZgjedhjaEPamjes` pa shembull (heightIn 48;
     `ZgjedhjaEPamjes` tash e qendron përmbajtjen vertikalisht). Toast-i brenda folderit: 108 dp + navigationBarsPadding (MainActivity).
   - **Pamja e re (pronari, pas 3 ideve në foto: "Bone 2shin amo pa tekst hiq beq ikonat e brendshme rriti sa katroret")**: kapsula u
     zëvendësua me dy katrorë të ndarë 72 × 72 (kënde 20, 12 ndërmjet, secili me hijen e vet), ikonat 40 (web `.skan-fab button svg`,
     Android `ButoniLundrues` `Modifier.size(72.dp)` + `Icon(…, 40.dp)`); pa lejen "Skanim i shpejtë" mbetet vetëm katrori blu. Fotoja
     e vogël te Skenimi (`.ops-fab-pill` / `FotoEButonit`): të njëjtët katrorë 40 × 40 me ikona 22; titulli "Butonat e skanimit".
   - **Kamera e web-it pa vijën e kuqe** (pronari: "vija kuqe ... heke krejt ... keq po doket"): `.skan-vije` + `@keyframes skanRrjedh`
     u hoqën (vetëm zbukurim, s'e përdorte asnjë JS/test); kutia me qoshet mbetet. Android-i s'kishte vijë të tillë.
   - Testet: `teste/v273.js`; v268 dhe v272 presin tash dy katrorët në mes. S'është testuar në pajisje të vërteta.
   - Refuzuar: kapsula blu/e verdhë e v268 ("si kapsull po doket") dhe ekranet e vogla me butonin te tri zgjedhjet e vendit.

0000000. **SHKRONJA TË VOGLA NË TELEFON (v272 = 1.46.0, 31.10.2026, vetëm web-i i telefonit)**: pronari: "Ne web app veq ne telefon te
   qato madhesi qe jan shtoje edhe ni opsion per shkronja te vogla". Cilësimet → Pamja → Madhësia e shkronjave: "E vogël" (`data-v="e_vogel"`,
   `#madhesiaEVogel`, "Aa" 15 px) para "Normale" dhe "E madhe"; `body[data-madhesi="e_vogel"] { zoom: .9 }` (si `e_madhe` 1.12, krejt
   faqja). `.ops-madhesia` tash 3 kolona (si `.ops-tema`); `opsione.madhesia` pranon `e_vogel`. Shiriti poshtë, butoni lundrues,
   dritaret dhe kamera e plotë u kontrolluan me .9 (mbeten në skajet e ekranit). PC-ja (`#opsMadhesia`) dhe Android-i s'u prekën.
   Testi `teste/v272.js`. S'është testuar në telefon të vërtetë.

0000000. **PA BUTONIN E SINKRONIZIMIT DHE PA MUAJIN (v271 = 1.45.3, 31.10.2026, telefoni + PC + Android Hyrja 31) + NJOFTIMET NË
   ANDROID**: pronari (foto e Afateve në Android): "Heqja qat buton nalt anen e djatht qe o per sinkronizim edhe daten, leje
   sinkronizimin me u bo pas qdo ndryshimi automatik. Ne web app edhe android app nese o naj kun edhe npc heke."
   - **Telefoni (web)**: `#afMuaji` ("Tetor 2026") dhe `#afSinkStatus` (ikona e cloud-it) u hoqën nga koka e Afateve, bashkë me
     `vendosStatusinEAfateve`, `IKONAT_SINK`, `MUAJT_PLOTE` dhe CSS-në `.af-sink`/`.sb-muaji`. Koka mbetet 44 e lartë
     (`#dlgAfatet .opsione-krye { height: 44px; box-sizing: content-box }`), kartat 72 nga lart si më parë.
   - **PC**: `#sinkStatus` ("Sinkronizuar · ora" nën emrin në anësore, prekja = sinkronizo tani) u hoq; `vendosStatusin` e shkruan
     statusin vetëm te Cilësimet (`#opsNavSub`, `#opsLlStatusi`, `#llStatusi`); "Dil" tash `grid-row: 1`.
   - **Android**: `AfatetEkrani`: pa muajin dhe pa `ButonIkone` e cloud-it (`Row(heightIn(min = 44.dp))`); ikonat `Ik.ReOk/RePune/ReGabim` u hoqën.
   - Sinkronizimi ishte tashmë automatik kudo: web `planifikoSinkronizimin` (1.5 s; afatet 300 ms), PC `sink.kohez` + riprovim pas
     15 s, Android `Dyqani.kurNdryshon → Sinkronizimi.planifiko(1500)`. "Sinkronizo tani" te Cilësimet → Llogaria mbetet (s'u kërkua).
   - **Njoftimet (Android, foto e dytë: "S'u lidh me serverin e njoftimeve" edhe pse "✓ Serveri punon")**: `gjendjaENjoftimeve`
     jepte "lokale" ("Aktive kur Stoku është hapur" + "Provo sërish lidhjen") edhe kur përdoruesi s'është në asnjë grup (ose grupi
     ende s'ishte ngarkuar): `Push.aktivizo` s'kishte çka të regjistronte, kthente "ok", `pushAktiv()` false → mesazhi i internetit.
     Tash: pa grup → "aktive"; `aktivizo` kthen "pa-grup" / "rregullat" (PERMISSION_DENIED i Firestore-it) / "rrjeti" dhe, si
     `aktivizoPush` te web-i, e pyet serverin (`serveri()`, që `push_server` të jetë i freskët); gjendja rillogaritet pas kontrollit të
     serverit dhe kur ndryshon `Grupi.gjendja`; mesazhet sipas arsyes. Web-i (`gjendjaENjoftimeve` te app-tel.js) s'u prek.
   - Testet: `teste/v271.js`; përshtatur v215-test (D: statusi te Cilësimet), v248, vizitor-test, v268 (pa `#afSinkStatus`).
     S'është testuar në pajisje të vërteta.

0000000. **ORA: KONTROLLI PËR GABIME (30.10.2026, vetëm `ora/` + CI, pa version të web-it)**: përdoruesi: "Tash kontrolloje appin e
   ores per bugs edhe rregulloji". Rishikim i kodit + **lint** (job i ri `lint` te `ora-apk.yml`, si te `vendas-apk.yml`: vetëm në degët
   e punës, s'e ndal CI-në, rezultatet në log si `LINT …`). U rregulluan:
   (1) **401 s'e fshin më lidhjen**: më parë çdo 401 (edhe i çastit, kur KV-ja e Cloudflare-it s'e kishte ende `ora-tok` në atë vend)
   thërriste `Api.shkeput` = POST `/ora/shkeput` (e fshinte lidhjen e vërtetë te serveri) + sekret i ri, pra duhej lidhur sërish me kod.
   Tash `Api.humbiLidhja` (PaLidhje te `ListaEkrani`/`ZgjedhKolegun`, parametri `kurHumbetLidhja`): vetëm `lidhur=false`, pa thirrje te
   serveri, me të njëjtin sekret; ekrani i kodit (`/ora/kodi` e kthen `lidhur: true` kur `ora-tok` ekziston) kthehet vetë te lista.
   `Api.shkeput` (vetëm Cilësimet → Shkëput orën) s'është më `suspend`: i fshin menjëherë prefs-at dhe e njofton serverin në sfond
   (`Api.sfondi`); më parë ekrani priste deri në 25 s pa internet. (2) **Heqja që dështonte te serveri**: produkti mbetej i fshehur me
   "Provo prapë" pa pasur si; tash `ngarko()` + `riktheTeKrejt(a)`. `postoHeqjen`: 5xx/429/408 (`provoMeVone`, p.sh. KV-ja ~1 shkrim/s
   për `ora-hequr:{uid}` kur "Zhbëj" shtypet menjëherë pas heqjes) provohen sërish pas 1.2 s, pastaj ruhen te radha si pa internet
   (`PA_INTERNET_HEQJA` tash "Pa lidhje me serverin: … dërgohet vetë më vonë."). Radha: 429/408 s'e hedhin më heqjen (më parë vetëm
   ≥ 500 mbetej), pushimi 1.1 s edhe pas një grupi. (3) **Gabimet që fshiheshin menjëherë**: "N heqje s'u ruajtën" dhe "Zhbërja s'u
   ruajt" vendoseshin para `ngarko()`, që i fshinte me `gabim = null`; tash pas tij. (4) **Tile-i/komplikacioni** numëronin edhe
   produktet që presin heqjen në radhë (`listaERuajtur`/`krejtERuajtur` tash me `paHequrat`); radha nga tile-i me kufijtë `shpejt`;
   gabimi i papritur te `onTileRequest` kthehet te sistemi (`setException`) në vend që ta rrëzojë aplikacionin. (5) **"Mbi 30 ditë" dhe
   kërkimi**: pas heqjes kthehesh aty ku ishe (`Pamja.Hequr.nga`, edhe "Zhbëj" dhe mbrapa); `krejt` ngarkohet vetëm kur hapen nga lista
   kryesore (`hapMeKrejt`), jo pas çdo produkti (serveri mund ta kthente produktin e sapohequr); "Hiqi krejt" i heq edhe nga `krejt`;
   "Zhbëj" e rikthen produktin edhe aty. (6) **Përditësimi**: `Perditesimi.kontrollo` kërkon deri në 5 faqe Releases (më parë vetëm 100 të
   parat: me shumë publikime `vendas-v*` pas versionit të fundit të orës, ora s'e gjente më); lidhjet mbyllen. (7) `sekreti`/`kodi`
   `@Synchronized`. Pa testim në orë të vërtetë (s'kemi orë).

0000000. **ANDROID: KONTROLLI I DYTË PËR GABIME (30.10.2026, vetëm `vendas/` + CI, Hyrja 30)**: përdoruesi: "Kontrolloje android appin per
   bugs edhe probleme, edhe rregulloji te gjitha". Rishikim i kodit + **lint** i Android-it (job i ri `lint` te `vendas-apk.yml`, vetëm
   në degët e punës, s'e ndal CI-në; rezultatet dalin në log si `LINT …`). U rregulluan:
   (1) `SasiaEDrejtperdrejte` (StokuEkrani): numri ruhej vetëm me "Done", tash edhe kur fusha humb fokusin (si `change` te web-i) dhe në
   prekje zgjidhet krejt numri (TextFieldValue). (2) `Skaneri.KameraPamja`: `mbyllur` te DisposableEffect: kamera e hapur dhe e mbyllur
   para se `ProcessCameraProvider` të gatitej s'lidhet më (mbetej e lidhur me aktivitetin, e ndezur në sfond); leximet e vonuara të ML Kit
   s'pranohen pas mbylljes; `fut.get()` me try. (3) Shpejtësia: `nrNeFolder` (Kryefaqja, më parë folder × produkte në çdo vizatim, edhe
   gjatë zvarritjes) dhe renditja/filtri i folderit me `remember` (s'renditet me Collator në çdo shkronjë të barkodit). (4) "Dil"
   (CilesimetEkrani): `MainScope` në vend të scope-it të ekranit (kalimi në një tab tjetër gjatë pritjes 9 s e anulonte daljen).
   (5) `Fotot.pergatit` në Android 8 (pa ImageDecoder): leximi me `inSampleSize` + `catch OutOfMemoryError` (rrëzim me foto të mëdha).
   (6) lint `StateFlowValueCalledInComposition` (NjoftimetUI): `perdoruesi` me `collectAsState`. Paralajmërimet e tjera të lint-it
   (POST_NOTIFICATIONS < 33 vetëm kur gjendja është "fikur", `commit()` te trajtuesi i rrëzimit, `StaticFieldLeak` me applicationContext,
   AutoboxingStateCreation) s'janë gabime. S'është testuar në telefon.

0000000. **KAMERA NË KREJT EKRANIN (v270 = 1.45.2, 29.10.2026, vetëm web telefoni)**: përdoruesi (2 foto, Skanim i shpejtë dhe
   kamera e zakonshme në web): "a pe sheh zi nalt ... mundohu mi eliminu let doket kamera komplet nqat hapsiren e zez".
   - Kamera e zakonshme: `#kamera .kamera-krye` tash `position: absolute` mbi kamerë (si Skanimi i shpejtë që te v264), pa shirit të zi
     më vete; kamera nga lart deri poshtë, kutia në mes (`index.html`).
   - Shiriti i orës (i zi, `theme-color` #000): faqja s'mund të vizatojë nën të në PWA të Android-it, prandaj `kameraNeEkranTePlote()`
     (Fullscreen API, `navigationUI: 'hide'`) thirret te `hapKamere()` nga prekja e përdoruesit, vetëm kur `(pointer: coarse)`; te
     `ndalKamere()` `kameraDilNgaEkraniIPlote()` del vetëm nëse ekranin e plotë e hapi kamera (kyçja e PDA-së s'preket). iPhone s'ka API:
     aty mbetet `black-translucent` + `viewport-fit=cover`. Android-i (vendas) e kishte tashmë kamerën nën shiritin e orës.
   - Testi `teste/v270.js`; `v264.js` pret edhe kamerën e zakonshme nga lart; `kamera-e-rreme.js` pranon `{ prekje: true }`.
     S'është testuar në pajisje të vërteta.

0000000. **FOLDERI: PYETJA E FSHIRJES SI TE ANDROID-I, TITULLI PA NUMËR, "KËRKO" ME 🔍 (v269 = 1.45.1, 29.10.2026, web telefoni
   + Android Hyrja 29)**: përdoruesi (3 foto): "Bone identik si ne android app qysh osht e thjesht qashtu" (pyetja "Të fshihen të
   gjitha?" te web-i dilte si dritare nga poshtë me butona teksti), "mos ta cekin sa produkte jan po veq emrin e folderit", pastaj për
   fushat Barkodi/Kërko zgjodhi nga 3 foto "opsionin 3".
   - Web `#dlgFshirje`: dritare në mes si `Konfirmo` (46 nga anët, rrezja 24, 22 brenda, titulli 20, teksti 15), "Anulo" `btn dyte`
     (0.7) + `#fshiKonfirmo` `btn kuqe` (1.3, e kuqe me shkronja të bardha, gri gjatë numërimit "Fshi të gjitha (5)"), 10 brenda që
     numri të mos pritet. Teksti `fshirjaTekst` pa shënimin "Nëse do një kopje… Excel" (si te Android-i). Android `Konfirmo` me
     `vonesa`: 0.7 / 1.3 dhe `Buton(brenda = 10.dp)` (parametër i ri, 16 si më parë).
   - Titulli i folderit vetëm emri (web `renderLista`, Android `FolderiEkrani`).
   - Fushat (opsioni 3): rreshti `.barkodi-rresht` = Barkodi + `#btnKerko` 50 × 50 (rrezja 14, 🔍 21; i kaltër `aktiv` kur hapet);
     `#kerkoFushe` `hidden` derisa prek 🔍 ose `#kerko` ka tekst (p.sh. skanimi pa leje "stokuNdrysho" e mbush). Prekja e dytë / Escape
     e mbyll dhe e pastron. Web `rifreskoKerkimin()` / `ndryshoKerkimin()` (thirret edhe nga `renderLista` dhe `hapFolderin`);
     Android `kerkoHapur` + `kerkoDuket = kerkoHapur || kerkimi.isNotEmpty()`, kursori te "Kërko" kur hapet.
   - Testi `teste/v269.js`; `v268.js` (pozicionet: lista 60 më lart), `fuzz-te-dhena.js`, `pda-tastiera-test.js`, `audit.js` prekin 🔍 para
     "Kërko". S'është testuar në pajisje të vërteta.

0000000. **BUTONI LUNDRUES I NDARË TE FOLDERI + TELEFONI SI ANDROID-I NË MADHËSI (v268 = 1.45.0, 29.10.2026, web telefoni + Android
   Hyrja 28)**: përdoruesi s'i deshi pllakat ("spom pelqen"), zgjodhi nga 10 idetë e reja të Claude Design idenë 5 ("butonat lundrues")
   si një buton i vetëm: "5 butonat lundrues bone ne nje buton gjys t'kalter gjys te verdh ... hiq veq me ikona", pastaj "perfekt osht
   tasht, bone nr 5" + "web appi ne telefon me madhesi te njejt si android appi ... per shkronjat edhe ui".
   - Folderi: poshtë djathtas `#skanFab` (web) / `ButoniLundrues` (Android, `StokuEkrani.kt`): 68 i lartë, rrezja 34, gjysma blu
     `#btnKamera` 76 (ikona 30) + vija 2 me ngjyrën e sfondit + gjysma e verdhë `#btnSkanimShpejt` #E8A92E (njësoj në temë të errët)
     76; vetëm ikona, emrat te `aria-label`. 20 nga djathtas dhe nga fundi. Pa leje
     "skanimShpejt" vetëm rrethi blu 68; pa "kamera" dhe në PDA s'del fare (PDA: "Fshih/Shfaq tastierën" `#btnTastiera` poshtë barkodit).
     `rifreskoFabin()` te `app-tel.js` (thirret nga `rifreskoPamjen`, `zbatoPda`, `zbatoLejet`); `html.me-fab` → `#lista` 100px poshtë.
   - "Eksporto Excel" / "Eksporto PDF": ikona 42 (gjelbër / kuqe) pranë titullit (`#kryeButonatFolderi`); mbrapa 42.
   - "Fshi të gjitha produktet": përdoruesi zgjodhi nga 3 foto opsionin 1 ("opsionin 1 bone, edhe leja veq 5 sekonda me tu aktivizu
     butoni kur te pyt a je i sigurt"): shiriti poshtë (`#footerFolderi`) u hoq; mbi listë koka `#listaKrye` "Produktet" (17/700)
     + lidhja e kuqe `#btnFshiTeGjitha` (kosh 16 + "Fshi të gjitha" 13/600, emri i plotë te title/aria-label, gri kur folderi është
     bosh), si "+ Folder i ri". Android: `TitulliISeksionit("Produktet") { … Ik.Kosh … }` + Hapesire(4). Butoni lundrues tash 20
     nga fundi (lista 104 poshtë). Pyetja: web `hapFshirjen()` 5 sekonda (ishte 10), "Fshi të gjitha (5)" … (1); Android
     `Konfirmo(…, vonesa = 5)` (parametër i ri, butonat 0.8 / 1.2 që teksti me numër të mos pritet).
   - Pllakat e v265/v267 u hoqën krejt (`#folderPllakat`, `.sb-pllaka*`, Android `PllakaVeprimi`, `PllakatDyNeRresht`); testet
     `v265.js`/`v267.js` u fshinë (dhe nga `regresioni.sh`).
   - Madhësitë si në Android (krahasuar pamje për pamje me `PamjetTest` në 2x): `.sb body { line-height: 1.275 }` (Onest
     0.97 + 0.305; "normal" i Chrome-it rrumbullakohej lart, p.sh. 12 px → 16 në vend të 15.3; barkodet mono 1.32), shiriti poshtë
     64 + vija (ikona 26, shenja 18), butonat lart 46 (Stoku, Grupi) / 42 (folderi) / 44 (cloud te Afatet), fushat 50 (ikona 20),
     rreshti i produktit 12 + 50 + 12, − / + 30, dritarja e produktit − / + 44×50, Afatet (koka 12 + 44, kartat 140/65, 16 px),
     "Afat i ri" (titulli 26, hapësira 14 si `Flete`, sasia 70, barkodi mono 18), titujt Cilësimet 26 / Grupi 28/800, "Fshi të
     gjitha produktet" 16 + 15 px + 16. Blloku në fund të `css/stoku.css` (v=54).
   - Testi `teste/v268.js`; `v263.js`, `v266.js`, `skedaret-e2e-v229.js` lexojnë `aria-label`; `tre-test.js` pret shiritin 65 (ishte 66);
     `kamera-e-rreme.js` pranon `{ dpr: 2 }`. Regresioni `teste/regresioni-v268.txt` njësoj si v267 (përveç testeve të reja/fshira).
     S'është testuar në pajisje të vërteta.

0000000. **EMRAT E QARTË TE PLLAKAT, NJË TEKST (v267 = 1.44.2, 29.10.2026, web telefoni + Android Hyrja 27)**: përdoruesi (foto e folderit):
   "Rregulloja emrat butonave, se sdi palidhje jan te emrume, edhe leje veq 1 font jo 2 tmadhe edhe tvogel". Pllakat e folderit kanë
   tash vetëm emrin, 15px/600: "Skano me kamerë", "Skanim i shpejtë", "Eksporto Excel", "Eksporto PDF" (PDA: "Fshih/Shfaq tastierën");
   u hoqën shpjegimet e vogla (`.sb-pllaka__n`; Android `PllakaVeprimi(ikona, ngjyra, emri, …)` pa `nentitulli`, emri deri 2 rreshta).
   Web: STATIKE `skanoKamer`, `skanimShpejt`, `pllExcel`, `pllPdf`; `css/stoku.css` v=52. Testi `teste/v267.js`; `v265.js`, `v263.js`,
   `skedaret-e2e-v229.js` me emrat e rinj; `PamjetTest.eksportet` klikon sërish "Eksporto Excel". S'është testuar në pajisje.

0000000. **KAMERA NJEH KREJT BARKODET PËRVEÇ QR; AFATET PA PLLAKA (v266 = 1.44.1, 29.10.2026, web telefoni + Android Hyrja 26)**:
   përdoruesi: "Veq te afatet mos e bo bine veq te stoku" dhe "mi njoft krejta barkodet qe egzistojn perveq qr code". (1) Afatet:
   `#afShto`/`#afExcel` (web) dhe `AfatetEkrani.kt` (Android, `KartaVeprimi`) u kthyen si para v265; `.sb-actions` sërish 1.4fr/1fr;
   pllakat mbeten vetëm te folderi. (2) Formatet: web `FORMATET_E_BARKODIT` = krejt formatet e standardit BarcodeDetector (shtuar
   `data_matrix`, `pdf417`, `aztec`); ZXing (iPhone) `FORMATET_E_BARKODIT_WASM` edhe `databar`, `databar_expanded`, `databar_limited`,
   `maxi_code` (me rikthim te lista standarde kur versioni s'i njeh; Micro QR / rMQR jo, janë QR); html5-qrcode edhe DATA_MATRIX,
   PDF_417, AZTEC, RSS_14, RSS_EXPANDED, MAXICODE; Android ML Kit edhe FORMAT_DATA_MATRIX, FORMAT_PDF417, FORMAT_AZTEC (ML Kit s'ka
   DataBar). QR-ja lexohet ende vetëm për njoftimin "Ke skenuar një kod QR". Kodet 2D kanë shpesh tekst të gjatë/me hapësira: nga
   kamera s'kontrollohen më me `duketSiDiçkaTjeter` (Android `hapBarkodin(.., "kamera")`, Skanimi i shpejtë web + Android), vetëm
   "::" (ndarësi i çelësit `folder::barkodi`) refuzohet; fusha e barkodit (skaneri i jashtëm/PDA) e mban kontrollin. Kamera e rreme
   ruan `window.__formatet`. Testi `teste/v266.js`; `v265.js` (Afatet pa pllaka). S'është testuar në pajisje (sidomos Data Matrix
   i vogël në kutinë e gjerë).

0000000. **PLLAKAT ME NGJYRA TE BUTONAT (v265 = 1.44.0, 29.10.2026, web telefoni + Android Hyrja 25)**: përdoruesi (foto e folderit, "shum
   tbajatshem") kërkoi 5 ide me Claude Design (faqja "Butonat e folderit: 5 ide", e çelët/e errët), pastaj: "Opsionin 4 bone jo veq te
   folderat po kudo qe jan kta butona". Ideja 4 = pllakë (sfond i bardhë/i errët, 1px vijë, 20px qoshe, min 76px) me katror 44px me
   ngjyrë (blu = theksi, e verdhë = `--stk-qelibar` me ikonë #2b2100, e gjelbër #1e7f45, e kuqe #c23030, gri), titull 15/700 dhe
   shpjegim 12px, dy nga dy. Web: `.sb-pllakat`/`.sb-pllaka` te `css/stoku.css` (v=50); folderi `#folderPllakat`: `#btnKamera` "Skano /
   Me kamerë", `#btnSkanimShpejt` "I shpejtë / Kamera s'mbyllet", `#btnTastiera` (vetëm PDA) "Fshih tastierën / Tastiera në ekran",
   `#btnEksport` "Excel / Tabela e stokut", `#btnEksportPdf` "PDF / Etiketat me barkod"; titujt te `#...T` (STATIKE `pllSkano`…,
   `zbatoTastieren`, "Duke krijuar…" i PDF-së). Afatet: `#afShto` "Shto / Afat i ri", `#afExcel` "Excel / Importo, eksporto" (menyja si
   më parë); `.sb-actions` 1.25fr/1fr. "Fotografo fletën" mbeti kartë e madhe blu. Android: `PllakaVeprimi` + `PllakatDyNeRresht`
   (Perberesit.kt), `Ik.Pdf`; `FolderiEkrani` dhe `AfatetEkrani` (`KartaVeprimi` u hoq; rreshti me `IntrinsicSize.Min`, karta blu
   `fillMaxHeight`). PC-ja s'u prek. Testet: `teste/v265.js` i ri; `pda-tastiera-test.js`, `skedaret-e2e-v229.js`, `v263.js` lexojnë
   titullin e pllakës; `PamjetTest.eksportet` klikon "Tabela e stokut". S'është testuar në pajisje.

0000000. **SKANIM I SHPEJTË: KAMERA MË E VOGËL, DERI LART (v264 = 1.43.1, 29.10.2026, web telefoni + Android Hyrja 24)**: përdoruesi
   (2 foto): Android "ngushtoje edhe pak heke hapsiren e kameres ... [poshtë tekstit] se nuk vyn ... kjo posht let zmadhohet" (edhe web);
   web "qajo pjesa zez [shiriti me 'Skanim i shpejtë', 1×, Mbyll] ... mu dok krejt kamer si ne android app". Android: lartësia e
   kamerës = shiriti i sipërm + `KONTROLLET_LART` (76 dp) + kutia (78% e gjerësisë × 0.55) + `NEN_KUTI` (68 dp); kutia fillon te
   `kutiaSiper` (parametri i ri i `KameraPamja` / `kutiaESkanimit` / `brendaKutise`; kamera e plotë: null, si më parë). U hoq
   ngushtimi me tastierën e hapur (kamera tash është gjithsesi e vogël). Web: `#kamera.shpejt` me `--ss-siper` (shiriti + 68px) dhe
   `--ss-kuti` (min(46vw, 185px)): `.kamera-krye` `position: absolute` mbi kamerë, `.kamera-video-shtrat` = siper + kuti + 68px,
   `.skan-mbulese` me kutinë lart. Kamera e zakonshme e web-it s'u prek (shiriti i zi mbetet aty). Testi `teste/v264.js`.
   S'është testuar në pajisje.

0000000. **ORA: U ANULUA NDRYSHIMI I v262 (28.10.2026, vetëm `ora/`)**: përdoruesi: "te aplikacioni ores kthej te mas qato
   ndryshimet e fundit ... qajo me ngjyre gri edhe te verdh se e ke keqkuptu". `MainActivity.kt` dhe `StokuKomplikacion.kt` u kthyen
   si para v262 (commit-i `7fb670f^`): "PËR T'U HEQUR · N" = skadojnë sot + kanë skaduar, seksioni gri "KËTË JAVË" u rikthye,
   komplikacioni sërish sot + të skaduarat. Pjesa e orës te hyrja v262 më poshtë s'vlen më.

0000000. **SKANIM I SHPEJTË NË WEB (v263 = 1.43.0, 28.10.2026, telefoni)**: si Android-i (Hyrja 22, shiko më poshtë), e njëjta
   kërkesë dhe zgjedhjet (ruhet menjëherë; +1 jo më shpesh se 1.5 s sa kohë shihet). `#btnSkanimShpejt` (nën rreshtin "Skano me
   kamerë"; fshihet në PDA te `zbatoPda` dhe pa `lejaSkanimShpejt()` = `kamera` + `stokuShto`/`stokuNdrysho` te `zbatoLejet`, që e
   mbyll edhe kur leja hiqet). `#kamera.shpejt`: kamera 42dvh lart (min 220px), `#skanShpejt` poshtë: `#ssGjithsej`, `#ssNen` (folderi ·
   produktet), `#ssMbaro`, `#ssBosh`, `#ssLista`. `kuSuksesiSkanimi` (pas votimit 7 nga 10, kutisë dhe QR-së) → `pranoShpejt` (i njëjti
   `nrBarkodi`/NUMRIM_INTERVALI_MS/NUMRIM_PUSHIMI_MS si numërimi) → `shtoShpejt(barkodi, sasia)`: i ri me `emriNgaProduktet`/
   `furnizuesiNgaAfatet` (pa `mesoNgaPerdoruesi`), ai që ekziston +N (s'bëhet negativ), lejet si te `ruajProduktin`, kontrolli
   `duketSiDiçkaTjeterVeçBarkod`. Rreshtat krijohen një herë (`krijoRreshtinShpejt`, `data-barkodi`, vetëm `textContent`): i riu lart,
   ai që ekziston mbetet në vend (`ss-fundit`), që fusha ku po shkruhet të mos e humbë fokusin; `scrollIntoView` vetëm kur s'po
   shkruhet. Fusha "+ copë": numër (edhe negativ), Enter ose "Shto" (klasa `me-tekst`). Selektori `.ss-rresht input.ss-shto`, sepse
   `input[type="text"]` e përgjithshëm ka `width: 100%`. `ndalKamere` → `mbyllSkanimShpejt` (X, "Mbaro", mbrapa); `renderLista`
   rivizaton panelin (edhe pas sinkronizimit). Testi `teste/v263.js` (kamera e rreme: i ri pa emër, 1.5 s, ekzistuesi, s'del dy
   herë, +5/-1, −/+, vetëm numra, jashtë kutisë, QR, Mbaro/X, kamera e zakonshme pa panel, PDA, lejet, versionet).
   **Pas provës së përdoruesit në Android** (foto, rrethi te numri): "anash numrit ja shton ato butonat plus minus" (web + Android) dhe
   "e shtin nlist aty te perdoruesit ... me ja nal e me ja lshu dikujt". Butonat **− / +** te çdo rresht (`sasia-hap-btn ss-pm` /
   `ButonPM`): ±1 te seanca dhe te stoku; "−" joaktiv kur sasia e seancës është 0. Leja e re **`skanimShpejt`** "Skanim i shpejtë"
   te `lejet.js` (v=5) dhe `Lejet.kt` (fikstura e re), grupi "Skanimi dhe skedarët", `prindi: 'kamera'`; si çdo leje e re, e
   lejuar kur mungon (krejt llogaritë e kanë). `lejaSkanimShpejt()` = `skanimShpejt` + (`stokuShto` ose `stokuNdrysho`); Android
   njësoj te `FolderiEkrani`, dhe `SkanimiShpejt.shto` e mbyll kur leja hiqet ndërkohë. Android: Hyrja 23. `kamera-e-rreme.js`:
   `hapFaqen(chromium, { uid, emri, lejet })` për llogari që s'janë administratori. **Shiriti i sipërm** (foto e dytë: ora/bateria
   mbi kamerë pa hije): Android, te Skanimi i shpejtë kamera tash zë edhe vendin nën shiritin e sipërm (`statusBars` + lartësia) dhe
   hijezohet si pjesa jashtë kutisë; kontrollet me `statusBarsPadding`. Arsyeja: kuadri i `PreviewView` (SurfaceView, FILL_CENTER)
   del jashtë kufijve të vet dhe dukej aty pa hije. Web: `rifreskoMetaTemen` e bën `theme-color` #000000 sa kohë `#kamera` është
   e hapur (thirret te `hapKamere`/`ndalKamere`), që shiriti i telefonit të mos dalë i çelët mbi kamerën e zezë. S'është testuar
   në pajisje.

0000000. **ANDROID: SKANIM I SHPEJTË BRENDA FOLDERIT (Hyrja 22, 28.10.2026, `vendas/`; web-i vjen me v263)**: përdoruesi (foto e
   folderit): "e shton ni buton Skanim i shpejt ... e qel kameren me engine e krejta te njejtat ... kutia ... me kon nalt edhe mos
   mu mshel kamera asniher ... posht ... produktet qka i ke skanu edhe sasin ... i njejti veq me ju shtu sasia ... pa pop up ...
   sa copa tjera ki me i shtu ... total ... pa emer ... veq te stoku" (jo te Afatet). Zgjedhjet e tij: ruhet **menjëherë**;
   përsëritja **si numërimi +/-** (+1 jo më shpesh se 1.5 s sa kohë shihet). `SkanimiShpejt.kt`: `Skaneri(shpejt, paneli)` (kamera
   ~44% lart, 30% me tastierën e hapur; paneli poshtë me `imePadding`), `KameraPamja` me `shpejt` s'vendos `perfunduar` (i njëjti
   votim 7 nga 10, vetëm brenda kutisë, `nrBarkodi`/NUMRIM_INTERVALI_MS si numërimi). `shto(barkodi, sasia)`: produkti i ri me
   `emriNgaBarkodi`/`furnizuesiNgaBarkodi` (përndryshe pa emër; s'mësohet te regjistri), ai që ekziston `vendosSasine` (+N, s'bëhet
   negativ); lejet `stokuShto`/`stokuNdrysho` si te dritarja. Lista: i riu lart, ai që ekziston mbetet në vend dhe shënohet
   (`accentTint`), lista shkon te ai (jo kur tastiera është hapur); fusha "+ copë" (edhe negativ, për korrigjim), "Shto" del vetëm
   me tekst; lart "Gjithsej: N copë", folderi · produktet, "Mbaro". Butoni te `FolderiEkrani` (nën "Skano me kamerë", jo në PDA,
   me lejen `kamera` + `stokuShto`/`stokuNdrysho`), gjendja `skanimiShpejt` te `Rrenja` (mbyllet kur njoftimi hap tab tjetër).
   Edhe: `ToastPamja` tash brenda `Skaneri` (njoftimet, p.sh. kodi QR, s'mbeteshin më nën kamerë). Prova: `PamjetTest.skanimiShpejt`
   (light-24-skanimi-shpejte). S'është testuar në pajisje.

0000000. **SKANIMI: 7 TË NJËJTA NGA 10 TENTIME, "SKANO PËRSËRI", VETËM BRENDA KUTISË; ORA: VETËM TË SKADUARAT (v262 = 1.42.2,
   28.10.2026, web + Android + ora)**: përdoruesi (2 foto: kutia e Android-it; web-i që kap barkodin poshtë kutisë): "prej 10
   tentimeve minimum ... 7 her barkodin e njejt ... perndryshe ... skano perseri edhe mos e le me bo sound", "mos e le jashta
   boxit me u marr kurgjo". **Votimi** (`krijoVotimin` te app-tel.js = `VotimiIBarkodit` te vendas/logjika, API e re `tentim(kodi|null)`):
   votimi nis me leximin e parë brenda kutisë; çdo kuadër i shqyrtuar pas tij është një **tentim** (edhe pa barkod: motori nativ/
   ZXing çdo `detect()`, html5-qrcode edhe `kuGabimiSkanimi`, ML Kit çdo `process()`); **7 të njëjta → pranohet** (bip); kur 7 s'arrihet
   dot më (maksimumi + tentimet e mbetura < 7) → **"Skano përsëri"** te `#skanHint` (klasa `perseri`, e kuqe, 1.5 s; Android: teksti
   nën kuti), **pa zë**, dhe votimi nis sërish me leximin e radhës. S'ka më pranim me 1 lexim (as EAN i saktë) dhe s'ka kohëmatës:
   "0.5 s" = 10 tentime në një telefon të zakonshëm; në telefona të ngadaltë (p.sh. html5-qrcode me 10 kuadra/s) 10 tentimet zgjasin
   më shumë, që skanimi të mos bllokohet (kufi i fortë 0.5 s do ta bënte të pamundur atje). **Vetëm brenda kutisë**: web
   `figuraNenKuti` llogarit edhe `kutiaNeFigure` (figura ka 10%/35% hapësirë rreth kutisë që i ndihmon detektorit), `barkodiBrendaKutise`
   pranon vetëm barkodin që është i tëri brenda (4% lejim), ai më afër mesit; Android: ML Kit lexon krejt kuadrin, prandaj kutia e
   barkodit (koordinatat e figurës së drejtë) kthehet në pikselat e `PreviewView` (FILL_CENTER: shkallë "cover" në mes; pamja dhe
   analiza me `AspectRatioStrategy.RATIO_16_9_FALLBACK_AUTO_STRATEGY`) dhe krahasohet me `kutiaESkanimit()` (e njëjta me vizatimin).
   QR njoftohet vetëm brenda kutisë. Testet: `teste/kamera-e-rreme.js` (i përbashkët), `v260.js`/`v261.js` me rregullin e ri, `v262.js`
   (brenda/jashtë/gjysmë/dy barkode/QR/stili/versionet), `VotimiTest.kt`. **Ora**: lista kryesore "PËR T'U HEQUR · N" numëron vetëm
   të skaduarat (më parë + "skadojnë sot"); u hoq krejt seksioni gri "KËTË JAVË"; komplikacioni ("Për t'u hequr nga rafti") vetëm të
   skaduarat. Tile-i ("skadojnë sot", "+N këtë javë") mbeti si ishte. Çka ka të re: web v262 (tel), Android Hyrja 21. S'është testuar
   në pajisje (sidomos përputhja e kutisë në Android dhe shpejtësia e 7 leximeve në telefona të ngadaltë).

0000000. **VOTIM MË I RREPTË: 5 VOTA NGA DERI NË 10 LEXIME (v261 = 1.42.1, 28.10.2026, web + Android)**: përdoruesi pyeti për
   10 lexime; i shpjegova se saktësia pothuajse s'rritet (leximet brenda 1 s s'janë të pavarura) dhe e ngadalëson skanimin, dhe
   i propozova më të dobishmet: Android vetëm brenda kutisë (tash ML Kit lexon krejt pamjen: mund të kapë barkodin e produktit
   ngjitur), vetëm formatet e produkteve (EAN/UPC + QR), zmadhimi automatik. Ai zgjodhi **vetëm "Votim më i rreptë"** (të
   tjerat jo tani: mos i bëj pa pyetur). `VOTIMI_MAKS = 10, VOTIMI_FITON = 5` (app-tel.js) dhe `VotimiIBarkodit(maks = 10,
   fiton = 5)`; rregullat e tjera si v260 (1 s, barazimi, 1 votë vetëm EAN/UPC i sigurt). Me kamerën e rreme: 5 lexime → dritarja
   pas ~0.25 s; 4 → pas sekondës. Testet: `teste/v261.js` (i ri), `teste/v260.js` dhe `VotimiTest.kt` me numrat e rinj.
   Çka ka të re: web v261 (tel), Android Hyrja 20. S'është testuar në pajisje.

0000000. **SKANIMI ME VOTIM: BARKODI LEXOHET DISA HERË DHE FITON MË I SHPESHTI (v260 = 1.42.0, 28.10.2026, web + Android)**:
   përdoruesi: "kape barkodin 4-5 her ... brenda 1 sekondi edhe boni bashk qato numra ... vendose qato qe e ka kap mas shumti ...
   ne krejt projektin". Rregulli (i njëjtë në të dy): nga leximi i parë, brenda 1 s mblidhen lexime; kodi me **3 vota fiton
   menjëherë** (nga 5 lexime s'e kalon dot më asnjë tjetër); pas **5 leximeve** fiton ai në krye nëse është vetëm (me barazim
   pritet); kur mbaron **sekonda** fiton ai në krye (barazim: i sigurti, pastaj i pari). Kodi me 1 votë pranohet vetëm kur është
   "i sigurt" (EAN-13/EAN-8/UPC-A me shifrën e kontrollit të saktë); Code 128/39 etj. duan 2 lexime të njëjta (si më parë).
   QR s'kalon nga votimi (njoftohet menjëherë). **Web** (`app-tel.js`, i vetmi vend me kamerë në web; PC s'ka skanim me kamerë):
   `krijoVotimin()` (edhe `window.StokuVotimi` për testet), `votoLeximin()` për motorin nativ, ZXing-WASM të iPhone-it dhe
   html5-qrcode (`leximiNgaHtml5`); kohëmatësi i skadimit fshihet te `hapKamere`/`ndalKamere` (`rinisVotimin`), që kamera e
   mbyllur të mos hapë dritaren më vonë. U hoq `leximiIKonfirmuar` (2 lexime rresht / EAN menjëherë). Numërimi i vazhdueshëm
   (+1) merr çdo vendim të votimit si "u pa". **Android** (`vendas/logjika/VotimiIBarkodit.kt`, `VotimiTest.kt` me të njëjtat
   raste si `teste/v260.js`): `Skaneri.kt` → `pranoje()` + `skadimi` (postDelayed), u hoq `hera/iFundit`. Ora s'ka kamerë.
   Testet me barkode EAN të vërteta (3800001000019/26/33). Çka ka të re: web v260 (tel), Android Hyrja 19. S'është testuar në pajisje.

0000000. **ANDROID: PROVA E PAMJEVE "EKSPORTET" PUNON PRAPË (28.10.2026, vetëm `vendas/`, vetëm prova)**: `PamjetTest.eksportet`
   dështonte që nga vendas-v74 (Excel-i te Afatet u bë meny "Excel" → Importo/Eksporto): kërkonte butonin e vjetër "Eksporto Excel"
   (shënimi te CI: "Failed to inject touch input"; puna s'ndalej). Tash klikon "Excel" para "Eksporto Excel" / "Importo Excel".
   Aplikacioni s'ndryshon (merge-i në main nxjerr vetëm një numër të ri versioni). Logoja e re (paketa Stoku_brand_assets) u bë dhe
   u anulua në të njëjtën ditë me kërkesë të përdoruesit ("e ka bo mut"): mos e rikthe pa kërkesë.

0000000. **ANDROID: KONTROLLI I PLOTË I APLIKACIONIT, MË I QËNDRUESHËM (27.10.2026, vetëm `vendas/`)**: përdoruesi: "Kontrolloje
   komplet appin android per bugs edhe permirsoj". Rishikimi s'gjeti rrëzime të sigurta (funksionet suspend kanë try/catch, cast-et
   janë të mbrojtura); u rregulluan këto: (1) `object Dita` (MainActivity.kt): dita e sotme si gjendje; ora e mesnatës (+2 s) dhe
   `onResume` e rifreskojnë, tabi vizatohet nga e para me `key(sot)` dhe `nAf` e ka `sot` te çelësat. Me një `Flete` të hapur
   (`Dita.hapura`, numërohet te `Flete` para kontrollit të skanerit) pret derisa të mbyllet, që të mos humbet çka po shkruhet.
   (2) `Merchandiseri.kontrolloGps`: `Toast.pastro(DUKE_GJETUR)` pas `pritPikat()` ("Duke e gjetur vendndodhjen…" s'mbetet 15 s kur
   del "Ku je?"); `Toast.pastro(t)` e heq vetëm atë tekst. (3) `Perditesimi`: kontrolli te `onResume` (jo më te `onCreate`, ku
   përsëritej), shkarkimi me AlertDialog + ProgressBar (MB, %), "Anulo" (AtomicBoolean), skedari i paplotë fshihet.
   (4) `ImportiAfateveFlete`: `lexoSkedarinEImportit` në `Dispatchers.IO` (leximi me kufi 40 MB gjatë leximit, `OutOfMemoryError` →
   "Skedari është shumë i madh për këtë telefon."), butoni "Duke e lexuar…", `plani` me `remember`. (5) Rrjeta e sigurisë:
   `StokuApp.trajtuesi(meToast)` (CoroutineExceptionHandler; ruan "gabimi_i_fundit", te testet e hedh gabimin) te scope-et e
   moduleve (Grupi, Merchandiseri, Push, Regjistri, Admini, Sinkronizimi, Llogaria: pa toast; Skedaret.fusha: me toast) dhe
   `rememberFusha()` (Perberesit.kt) në vend të `rememberCoroutineScope()` te krejt ekranet: "Diçka s'shkoi mirë. Provo përsëri.".
   Cilësimet: poshtë versionit "Një gabim u ndal pa e mbyllur aplikacionin · Shiko" (teksti + "Fshije"). Rrëzimet e vërteta mbeten
   te `rrezimi_i_fundit` / `EkraniIRrezimit`. Çka ka të re 18. S'është testuar në telefon.

0000000. **ANDROID: DRITARET NGA POSHTË S'SHKOJNË NËN KAMERË (27.10.2026, vetëm `vendas/`)**: përdoruesi (foto e "Çka ka të re"):
   "po shkon shum nalt permi kamer permirsoje". `Flete` (ModalBottomSheet) merr `Modifier.statusBarsPadding().padding(top = 16.dp)`:
   kur përmbajtja është e gjatë, dritara ndalet nën shiritin e orës (vlen për krejt `Flete`). Çka ka të re 17. S'është testuar në telefon.

0000000. **WEB: ADMINISTRATORI I FSHIN VETË PRODUKTET E PROVËS NGA "PRODUKTET E REJA" (v258 = 1.41.2, 27.10.2026)**: përdoruesi: "Te foto
   2 a mos e ke lon pa e rregullu edhe ne web a?". Web-i s'e kishte gabimin (porta.js e fshin 'stoku:kujtesa:v1' dhe e rinis faqen
   kur hyn pas provës; ekipa s'niset në faqen e vizitorit), por pastrimi i asaj që kishte hyrë ishte vetëm te Android-i (vendas-v72).
   Tash edhe `ekipa.js` (tel + PC): `PROVA_PRODUKTET` (13 barkodet me emrat e `mbushProven`) + `PROVA_FURNIZUESIT` (A/B/C),
   `eShembullIProves(k, x)`; `pastroProven()` në fund të `zbatoPritjet` (administratori: `K.fshij` / `K.fshijFurnizuesin`, fshirja
   s:1 shkon te regjistri) dhe `planifikoRegjistrin` i të tjerëve s'i dërgon te pritja. Vetëm kur barkodi dhe emri janë saktësisht
   si te prova. "Çka ka të re" v258 (vetemAdmini). Testi `teste/v258.js` (pa ndryshimin: 7 GABIM, si te fotoja; me të: krejt OK).
   S'është testuar me Firebase-in e vërtetë.

0000000. **ANDROID: AFATET PA "SKANO" + "EXCEL" NË NJË BUTON, FLLUSKA E ROLIT, PROVA S'HYN TE REGJISTRI (27.10.2026, vetëm `vendas/`)**:
   përdoruesi (3 foto): (1) roli te Kolegët dilte si toast poshtë: "ndreqe me dal si ne web app afer emrit"; (2) te web-i (Cilësimet →
   Stoku) "Furnizuesit e rinj 3" dhe "Produktet e reja 13" ishin të dhënat shembull të provës si vizitor: "mos i shti … vlen veq kur
   dikush do me provu"; (3) "hiqe wat butonin skano … importo excel dhe eksporto excel boni ne nje buton si ne web app".
   - **Afatet** (`AfatetEkrani.kt`): si `.sb-actions` (majtas "Fotografo fletën" 1.4, djathtas "Shto" + `MenyjaExcel`: "XLS Excel" me
     DropdownMenu "Importo Excel" / "Eksporto Excel", sipas lejeve afatetImporto/eksportExcel). Karta "Skano" u hoq.
   - **Roli** (`IkonaERolit` → `FlluskaERolit`): Popup me `PopupPositionProvider` (sipër ikonës, poshtë kur s'ka 72 dp lart, 12 dp nga
     skajet, shigjeta drejt ikonës si `--zhvendosja`), mbyllet me prekje tjetër ose pas 5 s (jo në testet: `StokuApp.neProve`).
   - **Shkaku i (2)**: te Android, gjatë provës `Regjistri.planifikoMesimin` ("plotëso") i mësonte produktet shembull në `kujtesa.json`;
     pas hyrjes me llogari `dergoRegjistrin` i dërgonte te `kujtesa_pritje/{uid}` dhe administratori i merrte "në pritje". Tash:
     `Dyqani.ProvaEVizitorit` (të dhënat shembull, edhe për `mbushProven`), `Regjistri.neProve()` (pronari VIZITOR ose vizitor) ndal
     krejt mësimin, `eShembull` i heq nga pritja, `pastroProven()`: administratori i fshin (si me dorë: tombstone s:1 → regjistri, zhduken
     edhe te web-i), të tjerët vetëm në telefon; një herë pas hyrjes dhe te çdo `zbatoPritjet`. Web-i s'ndryshoi (porta.js e fshin
     'stoku:kujtesa:v1' në hyrje dhe e rinis faqen, prandaj s'kishte këtë gabim).
   - Çka ka të re 16; pamja light-g8-roli, light-04-afatet. S'është testuar në telefon të vërtetë.

0000000. **ANDROID: "DIL" TE KARTA E PROFILIT (27.10.2026, vetëm `vendas/`)**: përdoruesi (me foton e Cilësimeve, rrethi i kuq djathtas
   te karta e profilit): "qite ni buton per me dal prej llogaris, hiqe ato mrena qe osht te llogaria". `Menyja` (`CilesimetEkrani.kt`):
   butoni "Dil" (ikona Dil, sfondi expTint) para "›" te karta e profilit, vetëm me llogari; konfirmimi "Të dilet nga llogaria?" me
   Push.caktivizo + Llogaria.dil u zhvendos këtu. Te `LlogariaFaqja` "Dil nga llogaria" u hoq. Web-i mbetet si ishte (`#cloudDilBtn`).
   Çka ka të re 15. S'është testuar në telefon të vërtetë.

0000000. **ANDROID: KREJT OPSIONET E WEB-IT TË TELEFONIT (27.10.2026, vetëm `vendas/` + fikstura e ekipa.js)**: përdoruesi: "Shtoj krejta
   opsionet qka i ka web appi mobile e qe sjan ne android app". Krahasimi u bë me funksionet e `app-tel.js`/`index.html` dhe me
   një skript që i kërkon tekstet e web-it te Kotlin-i. U shtuan (Çka ka të re 14):
   - **Kamera** (`ui/Skaneri.kt`): zmadhimi 1×/2×/3× (`DritaKamere.nivelet` nga `zoomState`, baza ≥ 1×, si `kontrolletKam`), drita vetëm
     kur ka blic, fokusi me prekje (`FocusMeteringAction`, 1.5 s), kodi QR = toast "Ke skenuar një kod QR…" (çdo 2 s) dhe kamera vazhdon,
     hint-i "Vendos vetëm një barkod brenda kutisë", **numërimi i vazhdueshëm** (`Skaneri(shtoNjeCope)`: produkti që ekziston në
     folder merr +1 jo më shpesh se 1.5 s sa kohë shihet, mbaron pas 3 s, "+N" mbi kornizë; lejet stokuNdrysho + stokuPlusMinus si
     `eLejuarSasiaShpejte`). `MainActivity`: `skanoMeNumerim` vetëm për folderin.
   - **Zvarritja e folderave** (`Kryefaqja`): `detectDragGesturesAfterLongPress`, karta ndjek gishtin (graphicsLayer), objektivi me
     vijë blu; në lëshim `Dyqani.renditFolderat` (para/pas si te web-i). Leja stokuFoldera.
   - **Fleta**: numrat e rreshtave mbi foton e zmadhuar (`NumratMbiFoton`, r.x/r.y si `vizatoNumratMbiFoton`); **"Ku do ta kontrollosh
     fletën?"** (`KuFletaDritarja`, me llogari + leja pc): AI këtu → `LeximiAI.fotoPerDergim` (JPEG < 800 000 shenja) →
     `LeximiAI.dergoFleten` = `dyqane/{uid}/fletet` { krijuarSe, nga, foto, rreshtat, lloji:"stok"? }, edhe për importin e stokut.
   - **Hyr si vizitor** (`Llogaria.vizitor`, pref "vizitor"; `Dyqani.mbushProven` = mbushProven i porta.js, pronari `Dyqani.VIZITOR`):
     porta ("ose", "Hyr si vizitor"/"Vazhdo provën si vizitor", pyetja kur ka të dhëna të një llogarie), shiriti "Vizitor · provë pa
     llogari…" + "Hyr", etiketa "Vizitor · provë", Cilësimet → Llogaria ("Je si vizitor", "Hyr ose krijo llogari", "Fillo nga e para"),
     Grupi "Grupi punon me llogari". Hyrja me llogari e mbyll provën (Sinkronizimi → `vendosPronarin` i fshin të dhënat e provës).
     Porta: "Më mbaj mend emrin e përdoruesit" (pref "mbaj_emrin", parazgjedhja po).
   - **Njoftimet**: `PyetjaENjoftimeve` (si dlgNjoftimet: Android 13+, pa leje dhe pa u pyetur, "Jo tani" = 3 ditë; pas "Çka ka të re";
     jo në testet e pamjeve: `StokuApp.neProve`) dhe "Lejo njoftimet në telefon" te zilja e Grupit.
   - **PDA**: "Afat i ri" pa butonin e kamerës, me "Skano barkodin me skanerin e PDA-së."; te folderi butoni "Fshih tastierën"/"Shfaq tastierën".
   - **Administratori te Grupi**: te afatet e kolegëve "Ktheje në raft"/"Shëno të hequr"/"Fshije" (`Grupi.adminNdryshoAfatin` me
     `Sinkronizimi.ndryshoDyqaninE` + `GrupiLogjika.ndryshoAfatinNeGjendje`, fikstura e re `grupi.adminAfat` te `vendas-fikstura.js`,
     `GrupiTest.adminAfat`; përmbledhja e kolegut, njoftimi "admin-afat" dhe aktiviteti), "Fshi" te Menaxho kolegët dhe "Llogaritë e
     tjera (vetëm administratori)" (Fto/Fshi, 15 + "Shfaq krejt"), `Admini.fshijLlogarine` = fshijLlogarine i ekipa.js.
   - **Llogaria e fshirë nga administratori** (`Llogaria.degjoFshirjen`, `ekipa_fshire/{uid}`): Push.caktivizo, fshirja e llogarisë
     së hyrjes (ose dalja), të dhënat hiqen (`vendosPronarin("llogari-e-fshire")`), porta: "Kjo llogari u fshi nga administratori."
   Mbeten jashtë qëllimisht: "Stoku" te Grupi (u hoq te web-i që te v183), instalimi i PWA-së, kyçja/rrotullimi i PDA-së i web-it.
   Pamjet e reja: light-37 (numrat), light-38/39/40 (vizitori). S'është testuar në telefon të vërtetë.

0000000. **ANDROID: MARKETI ME SHKRIM TE "AFAT I RI", KAMERA PA DRITAREN SIPËR (27.10.2026, vetëm `vendas/`)**: përdoruesi (2 foto
   të "Afat i ri" në Android): "Bone me shkru met dal marketi e jo si ne foto" (rreshti me çipa "Zgjidh marketin | Albi Market
   34 | …") dhe "Nuk u heka qekjo faqe kur klikoj me shtu afat permes kameres" (kamera hapej poshtë dritares).
   - `ZgjedhjaEMarketit` (`ui/MarketetUI.kt`): fushë me ikonën e vendit ("Shkruaj emrin e marketit"); në fokus/gjatë shkrimit
     del lista (`SUGJERIMET_MAKS` 6, "Edhe N të tjerë: shkruaj më shumë shkronja.", "Mbyll"), kërkimi pa shkronja të mëdha dhe pa
     ë/ç (`emriPerKerkim`, Normalizer NFD). Kur teksti përputhet saktë me një market, zgjidhet vetë; kur ndryshon nga emri i
     zgjedhur, marketi hiqet (ruajtja pyet sërish "Zgjidh marketin…"). "✕" e pastron. Web-i mbetet me `select#afatMarketi`.
   - Kamera: `Flete` (ModalBottomSheet = dritare më vete, prandaj dilte mbi `Skaneri`) s'vizatohet sa kohë
     `SkaneriIHapur.hapur` (vendoset nga `Skaneri`, që e fsheh edhe tastierën); gjendja e "Afat i ri" ruhet te `AfatiFlete`,
     pas skanimit dritarja del sërish me barkodin. Vlen për çdo `Flete`.
   - Çka ka të re 13; pamjet `afatiMeMarket` (light-34/35/36). S'është testuar në telefon të vërtetë.

0000000. **MARKETET FQINJE: GPS-I S'I DALLON → MBETET AKTIVI OSE "KU JE?" (v257 = 1.41.1, 27.10.2026)**: përdoruesi (me hartën
   satelitore, Viva Fly dhe Viva Fresh 110 matanë rrugës): "Me se shumti brenda 100m? Qka nese jem te njoni prej ktyne
   marketeve?", pastaj "Provoje a e kap … edhe testoje a bon mir a jo". Simulimi (marketet 55–65 m larg, 4000 matje GPS me
   gabim ±15…±60 m, në 5 vende brenda dy marketeve) tregoi se "më i afërti" zgjidhte fqinjin deri në 35% të rasteve me GPS
   të dobët brenda ndërtesës. Tash `gjejMarketin(l, poz, aktivId)` (marketet.js + `Marketet.kt`, fikstura "fqinjet" + `gjejM`):
   kur disa markete brenda rrezes ndryshojnë në largësi më pak se max(`PAQARTESIA_MIN_M` 10 m, `PAQARTESIA_K` 0.8 ×
   pasaktësia), mbetet aktivi (nëse është njëri prej tyre), përndryshe `{ paqarte, kandidatet }` → "Ku je?" me tekstin "Je afër
   disa marketeve dhe GPS-i s'i dallon dot. Zgjidh ku je: zgjedhja jote mbetet." (rregullat e vjetra: një herë në 3 orë pa
   e kërkuar). Rezultati: gabimet ≤ 10%, me marketin e duhur aktiv mbetet aty ≥ 88%. `gjej()` mbetet si ishte (fikstura).
   Testi `teste/v257.js` (njësitë, simulimi, telefoni). Android: `Merchandiseri.kontrolloGps`, `Dritarja.KuJe(paqarte)`,
   Çka ka të re 12. S'është testuar në telefon të vërtetë: koordinatat e vërteta të dy marketeve s'i kam (janë te Firebase).

0000000. **MARKETET + HARTA NË NJË FAQE, "JE TE" NË METRA, FOTOT E KOLEGËVE NË ANDROID (v256 = 1.41.0, 27.10.2026)**:
   përdoruesi (4 foto): (1) "fotografit e profilit qaty ku jan te rrethekum kolegt … nuk osht ka i qet ne app" (Grupi →
   Online tani në Android); (2) "i bon bashk harta dhe marketet, opsionin te cilesimet e len me emrin Marketet edhe me ikonen
   … brenda dyjave qka ka mrrena i ri-organizon"; (3) "nshpi jam ma qet marketin mat afert … kishe jom te viva fresh 2 …
   bone me metra nese sje nqat hapsir mos me ta qit".
   - **"Je te" (marketet.js + `logjika/Marketet.kt`, fikstura)**: `RREZJA_M` 250 → **60 m**, `PASAKTESIA_MAKS_M` 150 → **40 m**
     (më së shumti 100 m); me pasaktësi mbi `PASAKTESIA_E_PRANUESHME_M` (150 m) `gjej` = null. Zgjedhja me dorë (3 orë) bie kur
     GPS-i i saktë të tregon mbi `LARG_M` (300 m) + pasaktësia larg saj: `largNgaMarketi(l, id, poz)` → `pasGps(…, larg)`
     (app-tel.js `kontrolloGps`, `Merchandiseri.kontrolloGps`). Në shtëpi tash del "Krejt marketet" (dhe "Ku je?" sipas
     rregullit të vjetër, një herë në 3 orë).
   - **Web (telefoni)**: faqja `marketet` përmban gjithçka: `#mkIntro` (teksti sipas rolit), `#mkAktivKarta` (merchandiseri),
     harta (`#htHarta`, `htHapFaqen` kur hapet), `#htShtoKuti` (administratori), një listë e vetme `#htLista` (merchandiseri:
     "· je këtu" + afatet; administratori: ndryshimi i emrit / fshirja), `#mkShtoKuti` (merchandiseri, "Market i ri").
     `#tabHarta` dhe faqja `harta` u hoqën (`aktivizoTabin('harta')` → `marketet`); `#mkLista` s'ekziston më. Rreshti
     `#tabMarketet` (pa `data-leja`; klasa `leja-ndaluar` nga `lejaMarketet()` = administratori ose merchandiseri me Afatet),
     statusi i administratorit "Marketet në hartë". **PC**: skeda `opsSkedaHarta` quhet "Marketet" (ikona e gjelbër e
     marketeve), titulli i faqes "Marketet" (data-faqe mbetet `harta`). Testet e përshtatura: marketet-v241 (njësitë, zgjedhja
     me dorë 2 km larg tash bie, pritja pas "Gjej me GPS"), harta-v244/v247, v250, v251, v253, pikat-v246, v255; i ri `v256.js`.
   - **Android**: `ui/HartaUI.kt` (MapLibre Native `org.maplibre.gl:android-sdk:11.8.0`, stili i njëjtë si `harta.js`, sateliti
     me OkHttp që i shton Referer `https://stoku.site/` kërkesave të arcgis.com, `abiFilters` arm64-v8a + armeabi-v7a: APK-ja vendas-v56 është
     40 MB, më parë 32 MB; pa filtrin do të ishte shumë më e madhe), `MarketetFaqja` e bashkuar, administratori sheh "Marketet" (pikat i dëgjon edhe ai,
     `shtoPikenNgaAdmini`/`ndryshoEmrinEPikes`/`fshiPiken`). Në testet e pamjeve (Robolectric, pa OpenGL) harta del si kuti.
     Grupi: `Avatari`/`AvatariLehte` me `fotoEProfilit(uid ?: Fotot.uidPerEmrin(emri))`; `Fotot.rifresko()` kur hapet Grupi.
   - Regresioni v256: 77 me exit=0 (`skedaret-e2e-v229.js` dështon herë pas here te `page.goto` gjatë regresionit, edhe para
     këtyre ndryshimeve; vetëm kalon). S'është testuar në telefon të vërtetë (as harta në Android).

0000000. **APLIKACIONI I VJETËR I TELEFONIT (WEBVIEW) U FSHI (v255 = 1.40.0, 27.10.2026)**: përdoruesi: "A munesh me fshi
   gjithqka rreth appit tjeter qe sosht native aj webview qe osht, zhduke komplet, kto native app qe osht kto kem me perdor
   prej tash". U fshinë: kodi i `tel/` (`site.stoku.app`, MainActivity/Ura/FcmSherbimi/Perditesimi, Gradle), workflow-i
   `tel-apk.yml`, `android.js` (ura `window.StokuAndroid`: njoftimet, ndarja, tastiera e PDA-së, tokeni FCM), `android.json`
   (Firebase për APK-në e vjetër), `teste/android-test.js`, dhe te web-i: `ekipa.js` (FCM i WebView-it te `pajisjaPush`),
   `app-tel.js` (thirrjet `fshihTastieren`/`tastieraFshehur`, butoni "Kontrollo për përditësim" brenda WebView-it), SHELL i
   `sw.js`. Release-t `tel-vNN` (10 copë, tel-v3 deri tel-v23) dhe tag-et e tyre **i fshin pronari me dorë** te GitHub →
   Releases (sesioni s'kishte leje për fshirje); `android.html` s'i përdor më. **Mbeten qëllimisht te `tel/`**: `stoku-tel.jks`, `celesi-i-ri.p12.enc`,
   `celesi.lineage` (me to nënshkruhet aplikacioni `vendas/`: pa to telefonat s'e pranojnë përditësimin) + `tel/README.md`.
   **APP_ID-ja e Android-it te Firebase** (`1:107114545225:android:c661…`, e regjistruar për `site.stoku.app`) përdoret nga
   `vendas/` (`StokuApp.kt`): pronari s'duhet ta fshijë atë aplikacion te Firebase Console. `android.html` +
   `faqja-android.js` tash shkarkojnë APK-në më të re `vendas-vNN` ("Versioni 0.1.NN") dhe këshillojnë çinstalimin e të
   vjetrit; butoni i Chrome Android "Shkarko aplikacionin Android" mbetet. Worker-i s'ndryshoi (FCM i shërben `vendas/`).
   `apk-celesat.yml` nis tash `vendas-apk.yml`. Testi `teste/v255.js`; `pda-tastiera-v238.js` kontrollon që ura s'thirret.
   Shënimet e mëhershme për `tel/`, `android.js`, `android.json` më poshtë janë vetëm histori. S'është testuar në telefon.

0000000. **PA DATAT E SHPEJTA TE "AFAT I RI" (v254 = 1.39.2, 27.10.2026)**: përdoruesi (me foton e "Afat i ri" në Android):
   "Hekja qeto ne krejt projektin", pastaj zgjodhi "Datat e shpejta". U hoqën kutitë 1 javë / 2 javë / 1 muaj / 3 muaj:
   web-i i telefonit (`#afatDatat` te index.html, `AF_DATAT_SHPEJTA`/`dataEShpejte`/`vizatoDatatEShpejta` te app-tel.js,
   `.sb-date*` te css/stoku.css; `hapAfatin` thërret tani `rifreskoDatenEAfatit()` për "Skadon për N ditë") dhe aplikacioni
   Android (`AfatetEkrani.kt`, Çka ka të re 10). Kompjuteri s'i kishte. Fusha DD-MM-VV dhe teksti i ditëve mbeten.
   Testi `teste/v254.js`; seksioni B i `v215-test.js` (datat nga 31 janari) u hoq. S'është testuar në telefon të vërtetë.

0000000. **STOKU PËR ANDROID: CILËSIMET SI TE WEB-I (27.10.2026)**: kërkesa: "Kshyri edhe niher komplet cilesimet edhe i bon
   sa ma identik te mujshme". Cilësimet janë navigator me faqe të plota (`CilesimetEkrani.kt`: `faqja` + PRINDI si
   PRINDI_I_FAQES, BackHandler), menyja me profilin (foto), "Aplikacioni" (Pamja, Skenimi, Njoftimet, Ora e dorës, Marketet,
   Stoku, Përdoruesit; secili sipas lejes), "Llogaria", "Rreth Stoku", "Kontrollo për përditësim" dhe versioni. Pjesët e CSS-it
   (.ops-grupi, .kategori-rresht, .ops-radio, .ops-furn-rresht, .ops-furn-edit…) janë te `ui/CilesimetPerberes.kt`.
   Kujtesa e produkteve = `logjika/Kujtesa.kt` (krijoKujtesen e afatet.js, me `KujtesaTest` hap pas hapi nga fikstura.json,
   blloku "kujtesa" te `teste/vendas-fikstura.js`) + `logjika/Furnizuesit.kt` (listaEFurnizuesve, renditSipasRuajtjes,
   furnizuesiEkzistues, riemertoFurnizuesin; Collator-i i Java-s s'i llogarit hapësirat, prandaj `krahasoBaze` krahason fjalë
   pas fjale si ICU). `Regjistri.kt` = sinkronizimi i ekipa.js: `kujtesa/{p0..p9,px}` (administratori shkruan me merge vetëm
   çka ka kontrolluar), `kujtesa_pritje/{uid}` (të tjerët; administratori i dëgjon krejt), `grupet/{g}/kujtesa`,
   `publike/furnizuesit`; mëson nga afatet, stoku, importet (Excel, fotoja e fletës) dhe në sfond ("plotëso"). Skedari
   `kujtesa.json` te filesDir. Faqet Furnizuesit / Furnizuesit e rinj / Produktet e reja / Produktet = `ui/RegjistriUI.kt`.
   Foto e profilit = `Fotot.kt` (Worker-i: GET /fotot, PUT/DELETE /foto, JPEG 256×256). Kopja e të fshirave (v232) te
   `Dyqani.kt` (`kopja-fshirjeve.json`, 30 ditë, Rikthe / Hiq kopjen). **S'është bërë ende**: Harta (web-i: Cilësimet →
   Harta) dhe fshirja e llogarisë nga administratori. S'është testuar në telefon të vërtetë.

0000000. **STOKU PËR ANDROID: CILËSIMET → PËRDORUESIT (23.10.2026)**: vazhdim i "Shtoji te gjitha opsionet qe mungojn".
   `Admini.kt` (vetëm kur hyn mendurberisha: dëgjuesit e `perdoruesit` dhe `lejet`, ruajtja si `lejet.js ruaj`: { lejet: pastro(),
   kontrolluarSe, kontrolluarNga, emri }, llogaritë e reja si toast + "të parat" te pref "perdoruesit_pare"), `ui/AdminiUI.kt`
   (lista "Pa u kontrolluar"/"Të kontrolluar", lejet sipas grupeve me çelës, "U kontrollua", "Lejo krejt", "Ndalo krejt",
   "Shëno krejt…", afatet e llogarisë sipas marketeve me `Sinkronizimi.merrDyqanin`). Administratori s'del në listë dhe
   `Admini.ruaj` s'e prek kurrë. `Lejet.kt` mori grupin/përshkrimin e çdo leje dhe krejt/meZgjedhjet/teNdaluara/statusi
   (`LejetTest` me fikstura nga lejet.js). Fshirja e llogarisë nga administratori (ekipa.js fshijLlogarine) s'është shtuar.

0000000. **STOKU PËR ANDROID: NJOFTIMET PUSH, NJOFTIMI DITOR DHE ORA E DORËS (23.10.2026)**: vazhdim i "Shtoji te gjitha
   opsionet qe mungojn". `firebase-messaging` + `FcmSherbimi` (mesazhet "data" të Worker-it: titulli, teksti, tag, url →
   njoftimi; prekja hap tabin Grupi/Afatet), kanali "stoku", leja POST_NOTIFICATIONS (Android 13+). `Push.kt` = pjesa push e
   ekipa.js: pajisja te `grupet/{g}/push/{uid}_{hashTekst(endpoint)}` = { uid, emri, platforma: "tel", koha, endpoint: "fcm:…",
   fcm } (pa lejen "Grupi" hiqet), POST /orari (aktiv, ora, tz, pajisja), kopja e afateve { afatet: [{ i, e, b, d, s, f, mk }] }
   (hash + një herë në ditë, `vetemMeOrar` pa orar), statusi i serverit, rinovimi kur serveri e ka fshirë orarin, pastrimi në
   dalje (edhe pas daljes pa internet: pref "orari_pastro"), /ora/lidh me kod dhe /ora/hequrat në rikthim (çdo 2 min).
   Cilësimet → Njoftimet (gjendja, "Aktivizo njoftimet"/"Hap cilësimet e njoftimeve", njoftimi ditor me orë 24-orëshe nga
   TimePicker, kontrolli i serverit) dhe → Ora e dorës. **`rt` për orën**: Firebase-i i Android-it s'e jep refresh token-in,
   prandaj në hyrje (dhe pas ndryshimit të fjalëkalimit) merret një me REST `accounts:signInWithPassword` dhe ruhet te pref
   "ora_rt" (hiqet në dalje); llogaritë e hyra para këtij versioni e kanë bosh deri në hyrjen e radhës (ora punon, por pa
   kërkesat te Grupi). **FCM me paketën `site.stoku.vendas`**: APP_ID është i aplikacionit `site.stoku.app` në Firebase;
   nëse tokeni s'vjen (Cilësimet → Njoftimet: "Telefoni s'është lidhur ende me shërbimin e njoftimeve"), pronari duhet ta
   shtojë aplikacionin Android `site.stoku.vendas` te Firebase (Project settings → Add app) dhe APP_ID te StokuApp.kt ndërrohet.

0000000. **STOKU PËR ANDROID: EXCEL, PDF, IMPORTI DHE "DËRGO NË PC" (23.10.2026)**: vazhdim i "Shtoji te gjitha opsionet qe
   mungojn". Logjika e re në `vendas/logjika`: `Xlsx.kt` (= xlsx.js: build, buildWorkbook, read me deflate/sharedStrings, CSV si
   `lexoCsvTel`), `ImportiAfateve.kt` (= pjesa e importit te afatet.js: muajiNgaEmri, dataNgaQeliza, hamendesoKolonat, plani,
   afatetNgaPlani; me `tani` opsional për testet), `Barkodi.kt` (= JsBarcode: EAN13/UPC/EAN8 me shifrën e kontrollit, përndryshe
   CODE128 auto A/B/C). `ExcelTest` i krahason me kodin e web-it: `teste/vendas-fikstura.js` tash ekzekuton edhe xlsx.js `read()` në
   Chromium (Playwright, `teste/pw.js`, sepse kërkon DOMParser) dhe JsBarcode nga `teste/npm` (kërkon `npm ci` atje). Në JSON s'ruhet
   -0 (bëhet 0): mos e përdor në fikstura. Aplikacioni: `Eksportet.kt` (Excel-i i folderit, etiketat PDF me `PdfDocument`: A4 3×8,
   vijat e barkodit si vektor, Excel-i i afateve me AX_KOLONAT, kolonat e ruajtura te pref "afatet_excel_kolonat"), `Skedaret.kt`
   (protokolli i skedaret.js me `Blob`, copa 900 KB, 45 s për shkrim; "Ruaje në telefon" = MediaStore Downloads në Android 10+,
   "Ruaj si…" në 8/9; "Ndaje" me FileProvider `cache/eksportet/`), `ui/EksportetUI.kt` (SkedariFlete, AfatetExcelFlete,
   ImportiAfateveFlete). Butonat: folderi "Eksporto në Excel/PDF", Afatet "Importo Excel"/"Eksporto Excel", shiriti i zgjedhjes
   "Excel" dhe "Zgjidh të gjitha". Mbeten: "Dërgo në PC" për fotot e fletëve (dlgKuFleta), stoku i kolegut te Grupi.

0000000. **STOKU PËR ANDROID: CILËSIMET E PLOTA (23.10.2026)**: kërkesa: "Shtoji te gjitha opsionet qe mungojn" (krahasuar me
   web-in). Faza 1: `Opsionet.kt` (madhësia "normale"/"e_madhe" = dendësia ×1.12; PDA: ekrani portret, pa butonin e kamerës,
   kursori gjithmonë te barkodi; "Fshih tastierën" vetëm me PDA, te `Fusha` tastiera fshihet në fokus dhe në prekje; "Pa emër"
   me numërimin 5 s si te web-i, vetëm me lejen e stokut; tingulli; kursori te barkodi pas ruajtjes; parazgjedhjet si te web-i),
   Llogaria: ndrysho emrin (deri te Hyrja 141 me REST `accounts:update`; që nga Hyrja 142 me `FirebaseUser.updateEmail`), ndrysho fjalëkalimin
   (me rihyrje me fjalëkalimin aktual kur Firebase e kërkon), "Rikthe nga cloud" (`Sinkronizimi.riktheNgaCloud`, harron
   fshirjet në pritje), "Çka ka të re" (`TeRejat.kt`: lista e aplikacionit, del vetë një herë për hyrjet e reja; instalimet e
   vjetra nisin nga nr 4). **Kujdes**: te `Fusha` parametri `tastiera` është `KeyboardType`; kontrolluesi i tastierës quhet
   `kontrolliTastieres` (emri i njëjtë e prishi ndërtimin). Fazat e ardhshme: Excel/PDF/importi/Dërgo në PC, njoftimet + ora,
   faqet e administratorit.

0000000. **SHKAKU I MBYLLJES PAS HYRJES: `(?U)` TE REGEX-I (23.10.2026, v25)**: fotoja e ekranit të mbylljes (v24):
   `ExceptionInInitializerError` te `StokuEkrani.Kryefaqja` ← `Afatet.<clinit>` (Afatet.kt:74) ← `PatternSyntaxException`
   te `(?U)[\s-]` (`HAPESIRA_VIZA`, shtuar me `normalizoRreshtin` për fletën me AI). Në JVM (testet, Robolectric) `(?U)` punon,
   në Android (ICU) jo: objekti `Afatet` s'krijohej dhe çdo ekran pas hyrjes mbyllte aplikacionin. U zëvendësua me klasën e
   hapësirave të JavaScript-it (`[\s\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\uFEFF-]`, punon kudo).
   **Rregull**: në Kotlin-in e `vendas/` pa `(?U)`/`UNICODE_CHARACTER_CLASS` (ICU s'i njeh); testi `AndroidTest` (logjika)
   e kontrollon kodin. Kujdes: Robolectric përdor regex-in e JVM-it, prandaj pamjet s'e kapin këtë lloj gabimi.

0000000. **HYRJA TE APLIKACIONI ANDROID "S'PO BËHET" (23.10.2026)**: përdoruesi: "spo bohet as login". Firebase-i u
   kontrollua nga serveri (curl te identitytoolkit me çelësin, si web dhe si Android `site.stoku.vendas`/`site.stoku.app`):
   çelësi s'është i kufizuar, reCAPTCHA s'kërkohet (`ENFORCEMENT_STATE_UNSPECIFIED`), hyrja me llogari të panjohur jep
   `EMAIL_NOT_FOUND` (pra kërkesa pranohet). **Te Firebase s'duhet ndryshuar asgjë për aplikacionin e ri.** (Kujdes: 6 prova
   radhazi me llogari të rreme dhanë `TOO_MANY_ATTEMPTS_TRY_LATER` për IP-në e kontejnerit; mos provo më shumë se 2-3 herë.)
   Që shkaku të shihet pa telefon: gabimi i hyrjes tash shton poshtë arsyen teknike (`Klasa: mesazhi`), dhe kur aplikacioni
   mbyllet nga një gabim, `StokuApp` e ruan (prefs `rrezimi_i_fundit`, rreshti i parë + rreshtat `site.stoku`) dhe herën
   tjetër del dritarja "Aplikacioni u mbyll papritur herën e kaluar". Pritet përgjigjja e përdoruesit (çka shkruan saktë).
   Përgjigjja e parë: "Kur i shkrujt user pass hi hyr mshelet krejt appi" (mbyllet menjëherë pas "Hyr"). Prandaj (v23):
   pas një mbylljeje, `StokuApp` s'i nis modulet (Dyqani, Sinkronizimi me Llogarinë, Merchandiseri, Grupi) derisa përdoruesi
   ta shohë ekranin e plotë `EkraniIRrezimit` (thread-i, 4 rreshtat e parë, "Caused by" + 2 rreshta, rreshtat `site.stoku`)
   dhe të shtypë "Vazhdo" (`StokuApp.nisModulet()`); përndryshe me llogarinë e ruajtur aplikacioni mbyllej prapë para se
   të lexohej arsyeja. Dyshimet: puna e rëndë e bashkimit në thread-in kryesor (Sinkronizimi: `njofto`, `zbatoBashkimin`,
   `Bashkimi.eNjejte` për dyqane të mëdha), ose të dhëna reale që s'janë në fikstura.

0000000. **APLIKACIONI ANDROID `vendas/` QUHET "STOKU" (23.10.2026)**: përdoruesi: "nderroja appit native komplet emrin kudo qe e ke shkru
   stoku native ... ja len veq Stoku ... per arsyje qe appi webview android aj ka me u fshi". Emri i aplikacionit `vendas/`
   (`app_name`), Cilësimet ("Aplikacioni Stoku", teksti poshtë), mesazhi i lejes së kamerës, README, workflow-i ("Stoku APK",
   Release "Stoku për Android NN", skedari `stoku-NN.apk`, artifact `stoku-apk`) dhe skedari i përditësimit (`stoku.apk`).
   Paketa mbetet `site.stoku.vendas` dhe tag-u `vendas-vNN` (përndryshe telefonat s'e marrin përditësimin vetë).
   **Aplikacioni WebView `tel/` (`site.stoku.app`) u fshi te v255** (vendim i pronarit): mos e propozo dhe mos e rikthe.

0000000. **STOKU PËR ANDROID: APLIKACIONI PA WEBVIEW (`vendas/`, faza 1; APK `vendas-vNN`)**: kërkesa: "krijoma 100% native
   android aplikacion jo webview, mundohu sa ma identik me bo, te kamera ta perdorin google lens". Pa ndryshim në web.
   - **Projekti** `vendas/` (Gradle: `:app` Android + Compose, `:logjika` Kotlin pa Android). Paketa **`site.stoku.vendas`**,
     emri "Stoku" (deri më 23.10.2026 "Stoku Native"; i ndarë nga `site.stoku.app` i `tel/`, i cili do të fshihet).
     Nënshkrimi si `tel/` (`nenshkruaj.sh tel`). Workflow `vendas-apk.yml`: `:logjika:test` + APK; main → Release
     `vendas-vNN`; `Perditesimi.kt` e kërkon vetë (`vendas-v`).
   - **Firebase**: i njëjti projekt (`stoku-appi`), opsionet në kod (`StokuApp.kt`, appId i Android-it nga `android.json`, çelësi
     publik). Hyrja `emri@stoku-app.local`; `perdoruesit/{uid}` (perdoruesi, kycurSe; regjistrimi: krijuarSe + merchandiser);
     flamuri merchandiser si v251 (vetëm nga serveri; "po" s'kthehet në "jo"); `lejet/{uid}` (si lejet.js, ruhen edhe në telefon).
   - **Logjika = web-i**: `Bashkimi.kt` (bashkimi.js), `Ruajtja.kt` (bashkoPjeset, ndajNePjese, hash FNV-1a si `Math.imul`,
     pjesaKanonike), `Afatet.kt`, `Lejet.kt`, `Js.kt` (objektet si te JS: Map me renditje, numrat Long/Double, JSON, kanonik,
     renditja e çelësave-indeks si `Object.keys`, localeCompare e përafërt). Testet në `vendas/logjika/src/test` e krahasojnë me
     kodin e vërtetë të web-it (`fikstura.json` nga `node teste/vendas-fikstura.js`: 150 bashkime të rastësishme, ndarja në pjesë,
     dyqan me 6000 produkte, hash-i, afatet, datat, lejet). **Kur ndryshon bashkimi.js/ruajtja.js/afatet.js/lejet.js, rikrijo
     fiksturat dhe përshtat Kotlinin.** Lokalisht: Gradle + Kotlin JVM (Maven Central) te një projekt në scratchpad me
     `srcDir` te `vendas/logjika`; Android-i (AGP/AndroidX nga Google Maven) kompilohet vetëm te GitHub Actions.
   - **Sinkronizimi** (`Sinkronizimi.kt`, si app-tel.js): hyrja (telefon i paprekur → gjendja e cloud-it; përndryshe bashkim),
     transaksion lexim+bashkim+shkrim pas 1.5 s (afatet 0.3 s), vetëm pjesët e ndryshuara, dëgjuesi i kryesorit + `pjeset` (me
     `remoteNePritje`), riprovim 15 s, `NetworkCallback`, dërgim kur aplikacioni del në sfond. Dyqani në telefon: `dyqani.json`
     (pronari = uid; hyrja me llogari tjetër i fshin të dhënat e vjetra, si porta.js).
   - **Pamja** (si web-i i telefonit): ngjyrat e `stoku-tokens.css` (e çelët/e errët/automatike), Onest + JetBrains Mono (ttf nga
     woff2), ikonat e `index.html` (`Ikonat.kt`), logoja; tabet Stoku · Afatet · Cilësimet; porta (Hyr/Krijo llogari, merchandiser,
     "Ke harruar fjalëkalimin?" me Worker-in `/fjalekalimi/*`); Stoku (karta e numrave, folderat 3 në rresht me ikona, "Ndryshuar
     së fundi", kërkimi global, folderi me +/-/sasi, dritarja e produktit, zhvendosja, fshirja, folder i ri me ikonë); Afatet
     (kartat me ngjyra, kutia e ditëve, filtrat dhe muajt, grupimi sipas furnizuesit te "Afër skadimit", afat i ri/ndryshim me
     datat e shpejta, "U hoq nga rafti"/"Rikthe si aktiv", zgjedhja me shtypje të gjatë + fshirja); Cilësimet (pamja, renditja,
     llogaria, versioni). Merchandiseri pa furnizues (si v252). Regjistri i përbashkët `kujtesa/*` për emrin/furnizuesin nga barkodi.
   - **Kamera**: CameraX + ML Kit Barcode Scanning (i njëjti motor si Google Lens, pa internet): EAN/UPC me shifrën e kontrollit
     të saktë pranohet menjëherë, të tjerat pas 2 leximeve; bip + dridhje; drita.
   - **"Fotografo fletën"** (`LeximiAI.kt` + `ui/FletaEkrani.kt`, si lexoFleten te app-tel.js): kamera e sistemit (TakePicture,
     skedari te `cache/fleta/` përmes FileProvider; leja CAMERA kërkohet para, sepse manifesti e ka për skanerin) ose galeria →
     JPEG si `pergatitFoton` (≤ 16.7 MP, ana ≤ 8192, cilësia 95→85, pastaj zvogëlim, kthimi sipas EXIF) → POST
     `stoku-afatet.mendurb.workers.dev` `{image, mime, sot}` me `Authorization: Bearer <ID token>` dhe **`Origin: https://stoku.site`**
     (Worker-i mund ta kontrollojë origjinën; nëse kthen "origjina", pronari duhet ta lejojë) → `Afatet.normalizoRreshtin` (= web-i,
     me fikstura) → "Kontrollo fletën" (fotoja, statusi, rreshtat me shiritin e ngjyrës, "⚠ kontrolloje", "Në fletë: …", "+ Shto
     rresht me dorë", "Ruaj N afate" me kontrollin e përsëritjeve dhe `ngaFoto: true`). Pa "Dërgo në PC" dhe pa marketin (ende).
   - **Marketet**: `Marketet.kt` = marketet.js (v253 përfshirë; 120 raste me fikstura). Ekrani i merchandiserit (`Merchandiseri.kt`
     + `ui/MarketetUI.kt`): pikat `pikat/{id}` me kopje në pajisje (`KoleksioniMeKopje.kt`, vetëm ndryshimet nga `ndryshuarSe`),
     sinkronizimi me pikat, marketi aktiv (prefs `marketi_aktiv`), GPS me `LocationManagerCompat.getCurrentLocation` (më e mira
     brenda 15 s; kur hapet aplikacioni, jo më shpesh se 2 min), "Ku je?" me "Afër teje", "Je te: …", "Market i ri" (vetëm me
     vendndodhje të saktë, jo mbi një market ekzistues), afatet sipas marketit (grupimi + shenja te karta + zgjedhja te afati),
     Cilësimet → Marketet.
   - **Grupi** (si tabi "Grupi" i web-it, ekipa.js): `GrupiLogjika.kt` (funksionet e pastra: prania, koha relative, përmbledhja e
     afateve, heqjet e kolegëve në pritje, kalendari, statistikat, tekstet e aktivitetit/njoftimeve, kërkesat; `GrupiTest` me
     fikstura nga ekipa.js, ora UTC) + `Grupi.kt` (Firestore: treguesi `perdoruesit/{uid}.grupi` me rikthimin e v243, anëtarët,
     `grupet/{g}/afatet/{uid}` me përmbledhjen e afateve të mia pas 1.5 s, aktiviteti `feed` (afatet e reja mblidhen 20 s),
     prania çdo 90 s, ftesat, kërkesat për t'u futur, njoftimet personale, heqja e afatit të kolegut me miratimin e pronarit,
     "Kërko heqje nga rafti", krijo/riemërto/largohu/hiq/bëje admin, pastrimi i aktivitetit) + `ui/GrupiEkrani.kt` (Përmbledhja,
     Afatet, Aktiviteti, Kalendari, Kolegët, zilja, pa grup). Pa njoftimet e sistemit (push) dhe pa veprimet e administratorit
     `mendurberisha` (fshirja e llogarive, ndryshimi i afateve të të tjerëve): ato mbeten te web-i.
   - **Pamjet pa telefon**: `PamjetTest.kt` (Robolectric + Roborazzi, 390×844 dp) → job-i `pamjet` i workflow-t i ruan PNG-të si
     blob-e (`::notice title=pamjet::emri=sha`); lexohen me `gh api repos/stoku26/stoku/check-runs/<job>/annotations` dhe
     `gh api repos/stoku26/stoku/git/blobs/<sha> --jq .content | base64 -d`. Krahasuar me pamjet e web-it: pothuajse identike
     (titujt 26 px si `.sb .opsione-krye h2`, brenda folderit pa tabe). Kujdes: `/*` brenda një komenti Kotlin hap koment të ri.
     Testi i fletës (foto provë + `LeximiAI.lexoPerProve`) gjeti një gabim të vërtetë: `BitmapFactory.decodeStream` me
     `inJustDecodeBounds` kthen gjithmonë null (vlejnë vetëm outWidth/outHeight). Në Robolectric skedari i fotos duhet
     regjistruar (`registerInputStreamSupplier`); FileProvider mban dosjen e testit të parë (prandaj `uri` mund të jetë null).
   - **Importi i stokut nga foto** (dy butonat lart te Stoku, si `btnImportGaleria`/`btnImportStok`): i njëjti ekran me
     `stok = true` ("Kontrollo listën", `synim: 'stok'` te Worker-i, zgjedhja e folderit + "+ Folder i ri…", "Importo N
     produkte"; sasia i shtohet produktit me të njëjtin barkod, emri/furnizuesi ekzistues mbeten, si te web-i).
   - **Mungon ende** (vendas/README.md): importet nga Excel, Excel/PDF, "Dërgo në PC", push (njoftimet e sistemit), ora,
     harta e marketeve, faqet e administratorit.

0000000. **MARKETE AFËR NJËRI-TJETRIT (v253 = 1.39.1)**: pronari (administratori, Cilësimet → Harta, "+ Shto market në hartë",
   me foto): "dy markete … nuk po len aq afer me u kon … spo muj me shtu marketin ne te djatht" (Viva Fly dhe marketi matanë
   rrugës, rreth 55 m: v250 s'lejonte asnjë market brenda `LIDHJA_M` = 60 m).
   - **`MK.AFER_M` = 20 m** = "i njëjti vend". Administratori (tel + PC, `htShtoRuaj`): s'shton vetëm kur një pikë është brenda 20 m
     (`MK.pikaShumeAfer` → "Këtu është tashmë marketi "X" (N m). Vendose shenjën mbi marketin e ri.").
   - **Merchandiseri (`kontrolloShtimin`)**: ≤ 20 m → `ekziston` (zgjidhet ai, si më parë); deri në 20 m + pasaktësia e GPS-it
     (më së shumti 60 m) → arsye e re **`afer`** {emri, largesia, sakt}: "Afër (N m) është marketi "X" dhe vendndodhja ka pasaktësi
     rreth S m. Nëse je te ai, zgjidhe te "Ku je?". Përndryshe prit pak brenda marketit dhe provo sërish." (s'zgjidhet vetë: s'dihet
     a je te ai apo te fqinji); më larg → shtohet.
   - **`pikaPerMarketin`** (marketi i vjetër pa pikë, edhe te `sinkronizoMePikat`): brenda 20 m çfarëdo emri, ose brenda 60 m vetëm
     me të njëjtin emër (që marketi i vjetër i një fqinji të mos lidhet me pikën e gabuar).
   - Teste: `teste/v253.js` (njësitë; administratori tel + PC: 10 m jo, 55 m/35 m po; merchandiseri: "afer", zgjedhja e më të
     afërtit, shtimi 60 m larg; "Çka ka të re" vetëm për merchandiserët/administratorin). `v250.js` u përshtat (27 m me pasaktësi
     20 m = "afer"; 14 m = "ekziston").
   - Regresioni v253: 76/76 me exit=0, asnjë `GABIM` (si v252 + `v253.js`).

0000000. **KOPJA E MARKETEVE/REGJISTRIT NË PAJISJE + MERCHANDISERI PA FURNIZUES + SUGJERIMET E FURNIZUESIT + PUNA PA INTERNET
   (v252 = 1.39.0; Android tel + ora: APK e re)**: kërkesat: (a) "ok bone" (telefoni i mban marketet dhe listën e produkteve në
   memorie, merr vetëm ndryshimet: leximet e Firebase-it); (b) merchandiseri pa furnizues "kur shton ni afat ose qka do tjeter";
   (c) të tjerët: furnizuesi "me mujt me shkru nese so ne list, edhe me mujt me mbyll qat faqe"; (d) "android app, ora, web app
   i instaluar: offline mode, qdo ndryshim … me u rujt sync meniher si te lidhet".
   - **(a) `degjoMeKopje` (ekipa.js)** për `pikat` (`stoku:kopja:pikat`), regjistrin `kujtesa/*` (`stoku:kopja:regjistri`) dhe
     kujtesën e grupit (`stoku:kopja:grupi`, me `pronari` = grupi; e fshin porta kur ndërrohet llogaria): kopja del menjëherë
     (`info.ngaKopja`, edhe pa internet); pastaj vetëm `where('ndryshuarSe', '>', sinkSe - 1 orë)` (dëgjues) +
     `getCountFromServer` (1 lexim për 1000; numër ndryshe = fshirje → lexim i plotë); kopja > 24 orë → lexim i plotë. `serveri`
     = true vetëm kur numri përputhet (heqja e marketeve të pikave të fshira). Regjistri/kujtesa e grupit: thirrja nga kopja vetëm
     plotëson emrat, dërgimi pret serverin. `getCountFromServer` u shtua te firebase-tel/pc.js dhe te Firestore-i i rremë (bashkë me
     `where '>'`). Matja (Firestore i rremë, 50 markete, grup me 10): hapja e parë 119 lexime, hapja tjetër rreth 40 (më parë 125).
   - **(b) `paFurnizues()` = `eshteMerchandiser()` (tel + PC)**: `body.pa-furnizues` fsheh `.furn-vetem` (forma e afatit, produkti,
     importi AI/stok, kolona e Excel-it dhe "Cili furnizues?", fletët e fotografuara, "Grupo sipas furnizuesit", lista e produkteve);
     ruajtja e mban furnizuesin që kishte afati/produkti (afati i ri: pa furnizues, edhe kur kujtesa e njeh); kartat pa furnizuesin;
     "Afër skadimit" pa grupim sipas furnizuesit; PC: kolona "Produkti", eksporti pa kolonën dhe pa fletën "Për furnizuesit".
   - **(c) Telefoni pa `<datalist>`** (`#afatFurnizuesi`, `#dlgFurnizuesi`): `sugjerimetEFurnizuesit(input, lista)` = lista mbi
     fushë (`.sugj-lista`, poshtë është tastiera), filtrim sipas shkronjave, "+ Furnizues i ri: "X"", "Mbyll"; mbyllet edhe me
     Enter/Escape/dalje nga fusha. Te Android-i datalist-a hapej si listë ku s'shkruhej dhe s'mbyllej. Fusha `#afatFurnizuesi`
     kishte lartësi të vogël (pa stil): tash 48 px. PC mbetet me datalist (shfletuesit e kompjuterit e mbyllin me Esc).
   - **(d) Pa internet**: `sw.js` e ruan Firebase-in (gstatic 12.19.0: app, auth, firestore) te `CDN_BIBLIOTEKA` (më parë humbte në
     çdo përditësim: hapja pa internet → pa Firebase → s'sinkronizonte as kur kthehej interneti); faqja pa Firebase rihapet vetë
     te ngjarja "online" (pas 10 s nga hapja, pa dritare të hapur a fushë aktive, më së shumti 1 herë në 5 min). Android (tel/):
     `ACCESS_NETWORK_STATE` (WebView-i i jep faqes "online"/"offline"), pa internet `LOAD_CACHE_ELSE_NETWORK`, `NetworkCallback`:
     faqja "pa internet" rihapet vetë kur kthehet rrjeti. Ora (ora/): heqjet/zhbërjet pa internet ruhen te `radha` (prefs, me
     renditje) dhe dërgohen vetë (para çdo `merrListen`/`merrKrejt`, tile/komplikacioni, `NetworkCallback` → `Rikthimi.n++`);
     zhbërja e një heqjeje ende në radhë e anulon; lista e serverit shfaqet pa produktet në radhë; "Pa internet: heqja u ruajt në
     orë…". `hiqShume` kthen -1 kur u ruajt në radhë. Kotlin s'kompilohet këtu: e kontrollon GitHub Actions.
   - Teste: `teste/v252.js` (kopja: pyetja e ndryshimeve, emri i ri, fshirja, 24 orë; merchandiseri pa furnizues tel + PC;
     sugjerimet; Firebase te SW; rihapja pa Firebase).
   - Regresioni v252: 75/75 me exit=0, asnjë `GABIM`. Emulatori (SDK-ja e vërtetë + rregullat): `teste/emu/merch-e2e-v251.js` tash
     kontrollon edhe kopjen e pikave (hapja e dytë vetëm me ndryshimet, numërimi lejohet nga rregullat). APK-të tel + ora u
     ndërtuan pa gabime te GitHub Actions (dega).

0000000. **RREGULLAT E FIRESTORE v250 TË VENDOSURA (22.10.2026)**: pronari e ngjiti krejt tekstin e rregullave (seksioni "Rregullat
   e Firestore", i njëjti për v250 dhe v251) te Firebase dhe tha "i vendosa rregullat". Tash funksionojnë në prodhim: pikat e
   përbashkëta (`pikat/{id}`, v246), marketet e njëjta për krejt merchandiserët (v250) dhe vetëm administratori i ndryshon/fshin.
   Pa ndryshim kodi (vetëm SHENIME).

0000000. **ÇIPI I MARKETIT ("JE TE") S'ZHDUKET + MERCHANDISERI NGA ADMINISTRATORI MERR MARKETET (v251 = 1.38.1)**: përdoruesi:
   "pse ne android app so tu e qit hiq, amo po ka raste edhe ne web app po heket kjo qe e zgjedh marketin ku je" (me llogari
   merchandiser, jo me administratorin). Tri shkaqe:
   - **Flamuri "merchandiser" nga leximi i memories**: `lexoMerchandiserin` (firebase-tel/pc.js) bënte një `getDoc` të vetëm
     pas hyrjes; kur vinte nga memoria e pajisjes (internet i dobët, WebView sapo hapur; në emulator ndodhi 1 herë në 4) dokumenti
     s'e kishte `merchandiser` → `stoku:merchandiser` = false → pa çip (Android: kurrë; web: çipi dilte nga vlera e ruajtur dhe
     zhdukej pas leximit). Tash: `onSnapshot(perdoruesit/{uid}, includeMetadataChanges)` që nga `onAuthStateChanged`, vetëm
     fotografitë nga serveri (`!metadata.fromCache`); "po" e pajisjes s'kthehet kurrë në "jo" nga dokumenti (dokumenti s'e heq
     zgjedhjen; administratori e fik te `lejet/{uid}.marketet`); kur dokumenti s'e ka por pajisja po → shkruhet `merchandiser:
     true` (vetëm kur dokumenti ekziston).
   - **Merchandiseri i ndezur nga administratori (lejet)**: `lejetG.ndryshoi` vendoste `__merchPara` vetë, ndaj
     `rifreskoMerchandiserin` s'thirrej: pa `nisPikat` (marketet e Stoku-t s'vinin kurrë), pa GPS, pa "Harta" (tel + PC).
     Tash `ndryshoi` thërret `rifreskoMerchandiserin`, që nis edhe `nisPikat`.
   - **Gjendja e cloud-it në pajisje të re** (`zbatoGjendjenNgaCloud` te telefoni, `sinkronizoNeHyrje`/"Rikthe nga cloud" te PC)
     e mbishkruante listën me marketet e dyqanit (p.sh. []) pas sinkronizimit me pikat: tash `pasPikave` thirret sërish.
   - Administratori (mendurberisha) mbetet pa çip (s'është merchandiser; s'del te Përdoruesit).
   - Teste: `teste/v251.js` (Firestore i rremë; në main: 6 gabime, tash 0) dhe `teste/emu/merch-e2e-v251.js` (SDK-ja e vërtetë +
     emulatorët: regjistrimi në web, hyrja në pajisje të pastër si Android, dokumenti pa flamur, ndezja nga administratori;
     3 herë rresht pa gabime).
   - Regresioni v251: 74/74 me exit=0, asnjë `GABIM` (si v250 + `v251.js`).

0000000. **MARKETET E STOKU-T TË NJËJTAT PËR KREJT MERCHANDISERËT + SHTIMI VETËM BRENDA MARKETIT + ADMINI SHTON NË HARTË
   (v250 = 1.38.0, RREGULLA TË REJA: `pikat` update vetëm administratori)**: kërkesa: "mos i lejo merchandiser me i fshi marketet
   ose me ja u ndryshu emrat … lejoja vetem … me shtu ndonje market te ri, nese ne ate lokacion veq eshte vendosur nje market mos
   lejo shtim tjeter … administratorit lejoja shtimin manual ne maps … merchandisereve lejoja vetem kur jan ne market … marketet
   duhet te shihen nga te gjithe merchandiseret … sync … mos lejo shtim marketi me approximate location po vetem kur osht precise".
   - **Lista e merchandiserit = pikat e Stoku-t** (`MK.sinkronizoMePikat(l, pikat, afatet, serveri)`, tel + PC, `pasPikave()`
     në çdo ndryshim të `pikat` dhe pas bashkimit me cloud-in): çdo pikë → market me id **`'k' + pika.id`** (i njëjti në krejt
     pajisjet, pa dyfishe); emri/vendndodhja vijnë nga pika; marketi i vjetër me vendndodhje pa pikë lidhet me pikën në të njëjtin
     vend (≤ `LIDHJA_M` = 60 m); dy markete për një pikë → mbetet ai me afate. Marketi i një pike të fshirë hiqet (me shënim te
     `fshira.marketet`) VETËM kur lista vjen nga serveri (`degjoPikat` me `includeMetadataChanges`, `info.serveri`), lista ka
     < 3000 pika, marketi s'ka afate dhe s'është krijuar/ndryshuar në 10 minutat e fundit (`FRESKET_MS`); përndryshe mbetet.
     Telefoni lidh marketet e vjetra me vendndodhje me pikë (`lidhMePike`); PC jo (s'ka GPS, që të mos krijohen pika të dyfishta).
   - **Shtimi (vetëm telefoni)**: Cilësimet → Marketet ("Shto"), "Në cilin market je?", "Ku je?" → "+ Market i ri": gjithmonë
     me vendndodhjen ku je (`shtoMarketKetu`); hiqet zgjedhja "Jam brenda" (`mkrVendi`) dhe marketi pa vendndodhje.
     `MK.kontrolloShtimin(poz, marketet, pikat)`: saktësia > `SAKTESIA_MAKS_M` = 100 m → "Vendndodhja s'është e saktë (rreth N m).
     Lejo "vendndodhjen e saktë"…" (Android: "e përafërt" jep ±1-3 km); një market ose pikë ≤ 60 m → s'krijohet, zgjidhet ai
     ("Këtu është tashmë marketi …"). Emri unik në krejt Stoku-n (`marketet` + `pikat`); emri i një marketi të vjetër pa
     vendndodhje e merr vendndodhjen (s'krijohet i dyti).
   - **Merchandiseri s'riemërton, s'fshin, s'zhvendos**: Cilësimet → Marketet vetëm për t'u parë ("Me vendndodhje" / "Pa
     vendndodhje: shtoje sërish me këtë emër kur je brenda tij"); Harta (tel + PC) një listë e vetme, pa laps. "Ku je?": "Afër
     teje" me marketet e listës deri 2 km (largësia + afatet), pastaj "Marketet e tjera"; butoni `mkdMenaxho` = "Marketet".
   - **Administratori shton market me dorë** (tel + PC, Cilësimet → Harta, `#htShtoKuti` vetëm për të): "+ Shto market në hartë" →
     shenja portokalli në mes të hartës (`inst.shenjestra(true)`, `inst.qendra()` te `harta.js`), emri, "Ruaj këtu" (Enter; PC
     Escape mbyll): zmadhimi ≥ 15, emri unik, asnjë pikë ≤ 60 m → `ekipa.shtoPiken` (krijuarNga = administratori). Riemërtimi i
     adminit kontrollon edhe emrin unik. Fshirja: "Të fshihet marketi?" (hiqet nga lista e merchandiserëve pa afate aty).
   - **Rregullat** (SHENIME + `fs-server.js` + `teste/emu/pikat-v246.mjs`, provuar në emulator): `allow update` te `pikat/{id}`
     vetëm `eshteAdmin()` (krijuesi s'e ndryshon më). Pronari i vendosi më 22.10.2026 (bashkë me ato të v246).
   - CSP te Cloudflare: pronari e ngjiti vlerën më 22.10.2026, identike me `CSP_CLOUDFLARE` (Esri i lejuar).
   - Teste: `teste/v250.js` i ri (njësitë, besa shton te Albi, drini e merr vetë, e përafërt 800 m, 30 m nga Albi, emri, pikat e
     fshira, admini shton në hartë tel + PC); përshtatur: `pikat-v246.js`, `marketet-v241.js`, `marketi-ri-v242.js`,
     `harta-v244.js`, `harta-v247.js`.
   - Regresioni v250: 73/73 me exit=0, asnjë `GABIM` (si v249 + `v250.js`). Pas tij: `typeof PK` mbrojtje te thirrja e
     `pasPikave` pas bashkimit me cloud-in (tel + PC); `v250.js`, `pikat-v246.js`, `marketet-v241.js` u provuan sërish.

0000000. **SATELITI AKTIV: ÇELËSI I ESRI-T (v249 = 1.37.0)**: pronari krijoi te location.arcgis.com (portali `stoku`) kredencialet
   "stoku": API key, **Public application**, pa item access, privilegjet vetëm **Basemaps** (Basemap styles service + Static
   basemap tiles), referrer `https://stoku.site`, skadon rreth **21.10.2027**. "API key 1" është te `harta.js` (`ESRI_CELESI`,
   publik si ai i Firebase-it); "API key 2" mbetet rezervë: para skadimit pronari e gjeneron, e vendosim te `ESRI_CELESI`, pastaj
   ai e fshin të parin. Butoni "Satelit" tash del te krejt hartat (administratori dhe merchandiserët). **Pronari duhet ta ketë
   ndryshuar CSP-në te Cloudflare** (`https://ibasemaps-api.arcgis.com`, rreshti `CSP_CLOUDFLARE`), përndryshe sateliti
   kthehet vetë te "Hartë" me mesazhin "Pamja satelitore s'u hap…". Kontejneri s'e arrin `ibasemaps-api.arcgis.com` (proxy 403):
   çelësi s'u provua dot këtu; `harta-v247.js` kontrollon që është vendosur.

0000000. **PC PA "MIRË SE ERDHE" PAS RIFRESKIMIT + AFATET SIPAS MARKETEVE + PRODUKTET E KONTROLLUARA S'KTHEHEN (v248 = 1.36.1)**:
   pronari: (1) PC, i kyçur: pas rifreskimit për rreth 1 s del faqja "pa llogari" (karta "Mirë se erdhe" me hyrjen, "Hyr ·
   Vetëm në këtë kompjuter"), pastaj faqja e vërtetë; (2) merchandiserëve (vetëm atyre) afatet s'duhet t'u përzihen: të ndara
   sipas marketeve/pikave, dhe te kartat me ngjyra të shihet në cilin market është afati; (3) te telefoni i administratorit
   "Produktet e reja" i nxori sërish për kontroll produkte të kontrolluara më herët ("nga tonnyaliu").
   - **(1) Shkaku:** Firebase e kthen hyrjen (IndexedDB) pas ~1 s; `renderPermbledhjen` e shfaqte `#kartaMireseardhje` kur
     `__stokuCloud` ekzistonte pa përdorues, edhe para `authGati`. **Rregullimi (`app-pc.js`, `porta.js`):** `hyrjaNePritje()` =
     `StokuPorta.hyrjaEFundit()` (KEY_HYRJA `stoku:porta:hyrja`, vetëm kur `stoku:pronari-uid` është i njëjti; hiqet me "Dil")
     derisa `authGati`, jo vizitor, jo më shumë se 10 s (`HYRJA_PRITJA_MS`; pastaj rivizatohet). Gjatë saj: pa kartën, emri te
     `#perdoruesiCip`/`#sbpBrandNen`/avatari, `#sinkTekst` "Duke u lidhur…" (pika "pune"), "Llogaria: X" te përmbledhja.
   - **(2) Afatet (tel + PC, vetëm `kaMarkete()`):** çdo kartë (tel `.af-market`, çip i gjelbër me ikonën e pikës) / rresht (PC
     `.af-prod-mk`) e ka marketin, edhe kur je te një market; afati pa market: "Pa market". Te "Krejt marketet" lista ndahet
     me `MK.grupo` (renditja e marketeve, "Pa market" në fund): tel `.af-grup-krye.af-grup-market` "Albi · 2", PC
     `tr.af-grup-market` "Albi · 2 produkte"; brenda tyre grupimi sipas furnizuesit ("Afër skadimit" te tel, "Grupo" te PC) si
     nëngrupe (`af-grup-krye--nen`, `tr.af-grup-nen`).
   - **(3) Shkaku (më i mundshëm, s'u pa në Firebase të vërtetë):** kujtesa e pajisjes ka kufi 20 000 hyrje
     (`KUJTESA_MAKS`) dhe kur mbushej hiqte më të VJETRAT, pra shpesh produktet e kontrolluara para shumë kohësh. Pastaj pritja e
     kolegut (`kujtesa_pritje/{uid}`, p.sh. tonnyaliu me produktet e skanuara dikur) i shtonte si të reja (pa `s`, "nga X"),
     derisa regjistri të ndryshonte sërish. Edhe pajisja e kolegut i dërgonte për kontroll kur kishte një kopje të
     administratorit më të re se regjistri (p.sh. nga kujtesa e grupit). **Rregullimi:** `afatet.js` `shkruaj`: kur kujtesa
     kalon kufirin hiqen së pari hyrjet e mësuara vetë, pastaj të kolegëve, të fundit të administratorit (`klasaEHyrjes`, pastaj
     koha). `ekipa.js`: `vendosurNgaAdmini(b)` (regjistri e ka me `s`): administratori s'e merr nga pritjet (`zbatoPritjet`;
     pritjet që vijnë para regjistrit ruhen te `regj.pritjet` dhe zbatohen pas tij, ose pas gabimit të regjistrit), dhe
     kolegët s'e dërgojnë te pritja e tyre. Te telefoni i administratorit, ato që tash dalin gabimisht kthehen vetë te Produktet
     me ndryshimin e radhës të regjistrit.
   - **Testi `teste/v248.js`**: kujtesa plot në node (i kontrolluari mbetet); regjistri + pritja e vjetër e tonnyaliu-t:
     administratori (telefon i ri dhe PC me kujtesë plot) sheh vetëm produktin vërtet të ri; pritja e re e tonnyaliu-t pa to;
     afatet sipas marketit (tel + PC); PC me `__stokuCloud` pa `authGati` (me/pa hyrje të fundit, 10 s). Kodi i vjetër (v247)
     dështon në 8 kontrolle. S'u testua në telefon/PC të vërtetë as me Firebase të vërtetë.

0000000. **HARTA: SATELITI (ESRI) + KREJT MARKETET PËR MERCHANDISERIN + "KU JE?" ME PIKAT AFËR (v247 = 1.36.0, SHËRBIM I RI I
   JASHTËM: CSP + CLOUDFLARE + ÇELËS)**: pronari: "bone me Esri" (sateliti; Google u refuzua: kartë bankare, s'lejon përzierjen me
   OpenStreetMap); "te Harta shkruaje marketet, e shohin vetëm administratori dhe merchandiserët; Marketet në hartë, jo Marketet e
   tua në hartë"; "opsionet e pikës mos u hiqen kurrë: edhe kur GPS-i e di ku je, te Stoku dhe te Afatet me mujt me ndryshu me dorë".
   - **Sateliti (`harta.js`)**: `ESRI_CELESI` (çelës API i ArcGIS Location Platform, privilegji Basemaps, i kufizuar te
     `https://stoku.site/*` si referrer; publik si ai i Firebase-it, s'është sekret). Pa çelës (`''`) butoni s'del dhe s'ka
     burim satelitor. Me çelës: burimi raster `satelit` = `https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/
     MapServer/tile/{z}/{y}/{x}?token=…` (256 px, maxzoom 19), shtresa `satelit` pas `sfondi`, `visibility: none` derisa zgjidhet
     (shtresa e fshehur s'kërkon pllaka). Butoni `.ht-pamja-btn` ("Satelit" / "Hartë", grup kontrolli i MapLibre-s poshtë
     zmadhimit), zgjedhja te `stoku:harta:pamja` (kjo pajisje). Mbi satelit: uji, lumenjtë dhe rrugët fshihen; emrat e
     vendbanimeve të bardhë me kufi të errët (`NGJYRAT.satelit`). Atribuimi i Esri-t te burimi (`Powered by Esri | Esri, Vantor,
     Earthstar Geographics, and the GIS User Community`) + etiketa `.ht-esri` "Powered by Esri" që s'palohet (fshihet vetëm kur
     burimet janë të hapura). Pllakat refuzohen (401/403) ose ≥4 gabime: kthehet te "Hartë" pa e fshirë zgjedhjen +
     `kurSkaSatelit` ("Pamja satelitore s'u hap…"). Free tier i Esri-t: 2 milionë pllaka në muaj (sipas faqes së çmimeve).
     Çelësat e rinj të ArcGIS-it kanë datë skadimi (deri 1 vit): kur skadon, sateliti kthehet vetë te harta me mesazhin; pronari
     krijon një të ri dhe e ndërrojmë te `ESRI_CELESI` (version i ri i web-it).
   - **CSP**: `connect-src` + `https://ibasemaps-api.arcgis.com` te 5 faqet dhe te `CSP_CLOUDFLARE`. **PRONARI duhet: (1) të krijojë
     çelësin te location.arcgis.com dhe të ma japë; (2) ta ndryshojë rregullën "siguria" te Cloudflare.** Deri atëherë butoni s'del.
     Privatësia: Esri te "Ku ruhen" (vetëm kur zgjedh "Satelit"). SW s'i ruan pllakat (kalojnë drejt).
   - **Merchandiseri (tel + PC)**: harta i ka të vetat (si më parë, i riemërton te telefoni) + pikat e të tjerëve (`tjeter: true`,
     ngjyrë gri `pikaTjeter`, "E shtoi X" / "E shtove ti", pa ndryshim emri; prekja vetëm e zgjedh në hartë), me titujt "Marketet e
     mia" / "Marketet e tjera të Stoku-t". PC tash e dëgjon `pikat` edhe për merchandiserin. Nëntitulli i rreshtit te Cilësimet:
     "Marketet në hartë" (tel `#tabHartaStatus`, PC `#opsHartaNen`, edhe për administratorin). Harta dhe Marketet: vetëm
     administratori dhe merchandiserët (si më parë; testi e kontrollon).
   - **"Ku je?" (telefoni)**: `PK.poz` = vendndodhja e fundit, VETËM në memorie (15 min, `pozEFundit`). Çipi (Stoku dhe Afatet)
     hap `zgjidhMarketin('zgjidh', pozEFundit())`: "Afër teje" me pikat deri 2 km edhe kur GPS-i e ka gjetur marketin; nëntitulli
     "…Nëse GPS-i s'e ka gjetur mirë, zgjidhe vetë." Teksti "S'je te asnjë market i njohur…" vetëm kur pyet vetë (`panjohur`).
     Çipi s'fshihet kurrë për merchandiserin (as më parë).
   - **Teste**: `teste/harta-v247.js` (njësitë e stilit me/pa çelës përmes `vm`, CSP 5 faqe + Cloudflare; shfletuesi me harta.js
     me çelës prove përmes `ctx.route`: pa kërkesa te Esri para "Satelit", token, "Powered by Esri", emrat mbi satelit, zgjedhja pas
     rifreskimit, 401 → kthim; PC; agim pa Harta/Marketet; "Ku je?" nga çipi me "Afër teje"); `harta-v244.js` pret krejt marketet te
     merchandiseri. S'u testua me pllaka të vërteta të Esri-t (kontejneri s'arrin internetin) as në telefon të vërtetë.

0000000. **DALJA NGA GRUPI + MARKETI KU JE + PIKAT E PËRBASHKËTA + ATRIBUIMI I HARTËS (v246 = 1.35.0, RREGULLA TË REJA: `pikat`)**:
   pronari: (1) "kur përdoruesi kërkon me dalë prej grupit, s'mundet, prap e kthen në grup; nëse je i fundit fshije komplet grupin";
   (2) "aplikacioni s'shfaq opsion në cilën pikë je, as s'të kërkon leje për lokacionin" (vetëm llogaritë "Punoj si merchandiser",
   p.sh. testmorina); (3) atribuimi i hartës ("OpenFreeMap © OpenMapTiles Data from OpenStreetMap") "me ia zhduk"; (4) sateliti.
   - **Grupi (`ekipa.js`)**: shkaku: `mundTeLargohet` e ndalte adminin e vetëm me kolegë ("Je admini i vetëm… bëje dikë tjetër
     admin"); pronari e lexonte si "s'po më lë me dalë". Tash kthen `{ ok, trashegimtari, trashegimtariEmri }`: admin bëhet kolegu me
     `kycurSe` (= `hyriSe` i anëtarësisë) më të vjetër. `largohu(fshiGrupin, paTregues, trashegimtari)`: SË PARI `perditesoAnetarin`
     (batch `update`, roli 'pronar'), pa sukses s'largohet (`arsye: 'trashegimtari'`); pastaj njoftimi `admin-i-ri` te
     `perdoruesit/{trashegimtari}/njoftimet` ("X u largua nga grupi dhe tash ti je admini i grupit."), pastaj largimi si më parë.
     Edhe `pranoFtesen` (kalimi te një grup tjetër) e merr trashëgimtarin. I fundit: si më parë, grupi fshihet krejt (feed, afatet,
     push, ftesat, kërkesat, grupi, `grupet_publike`; kujtesa mbetet, v198). Admini i ri e publikon vetë grupin me emrin e vet te
     `grupet_publike`. `grupet/{g}.pronarUid` mbetet i themeluesit: `gjejGrupinTim` e kontrollon anëtarësinë, s'e rikthen.
     Tekstet e pyetjes (tel + PC): "Je admini i grupit: kur largohesh, admin bëhet X." / "Je i fundit në grup: grupi fshihet komplet".
   - **Pikat e përbashkëta `pikat/{id}`** (`ekipa.js`: `degjoPikat` (limit 3000), `shtoPiken`, `ndryshoPiken(id, te, ngaAdmini)`,
     `fshiPiken`): `{ emri, lat, lng, krijuarNga, krijuarNgaEmri, krijuarSe, ndryshuarSe, emriNgaAdmini? }`. Marketi i
     merchandiserit me vendndodhje lidhet me një pikë (`m.p`, `marketet.js`): pika ekzistuese me të njëjtin emër (normalizuar)
     brenda `LIDHJA_M` = 60 m, ose krijohet e re; pika e krijuesit ndjek vendndodhjen e marketit. Emri i pikës fiton
     (`emratNgaPikat`): kur e ndryshon administratori (`emriNgaAdmini: true`, pastaj krijuesi s'e ndryshon më) ose krijuesi.
     Vetëm administratori i fshin. Te Cilësimet → Marketet, marketi i lidhur me pikën e dikujt tjetër s'riemërtohet (tekst
     "Këtë market e shtoi X…" / "…e ka caktuar administratori").
   - **Merchandiseri (telefoni, `app-tel.js`, `kontrolloGps`)**: vetëm `eshteMerchandiser()`. Sa hapet aplikacioni (1,2 s) dhe kur
     kthehet në pamje (jo më shpesh se `KONTROLLI_MS` = 2 min) kërkohet vendndodhja (leja e telefonit del këtu herën e parë; te
     aplikacioni Android duhet APK v241+). Marketi im brenda `RREZJA_M` → "Je te: X"; përndryshe pika e Stoku-t afër → shtohet te
     marketet e mia (`shtoNgaPika`) + "Je te: X (u shtua te marketet e tua)"; përndryshe (jo nëse e zgjodhi me dorë ose u pyet
     brenda `DORE_MS` = 3 orë, `stoku:marketet:kuje`, dhe jo mbi një dritare tjetër) "Ku je?" me seksionin "Afër teje" (pikat deri
     2 km që s'i kam, `.mk-afer`, zgjedhja "p:" + id) dhe "Marketet e mia"; pa markete dhe pa pika afër: "Në cilin market je?".
     Llogaritë jo-merchandiser: asgjë (as GPS). Rregullat para v246 (pa `pikat`): `degjoPikat` dështon, marketet punojnë si më parë.
   - **Harta (administratori, tel + PC)**: pikat vijnë nga `pikat` (jo më nga dyqanet e merchandiserëve: `mblidhPikat`/`riemerto` u
     hoqën), riemërtimi = `ndryshoPiken(id, { emri }, true)` → te merchandiserët përmes `emratNgaPikat`; "Fshije pikën". Atribuimi:
     s'hiqet (licenca ODbL e OpenStreetMap + OpenMapTiles e kërkojnë); `compact` dhe palohet vetë te (i) pas 5 s ose në lëvizjen e
     parë të hartës (`palosBurimet`), si te udhëzimet e OSMF-së. **Sateliti: s'u bë** (pret vendimin e pronarit; opsioni më i
     mirë: Esri World Imagery me çelës falas ArcGIS Location Platform, 2 milionë pllaka/muaj, lejon përdorim komercial; do
     të duhej CSP + Cloudflare).
   - **Rregullat**: `pikaOk` + `match /pikat/{id}` (më poshtë; pronari i vendosi më 22.10.2026, me v250). Pa to merchandiserët s'i shohin
     pikat e të tjerëve dhe harta e administratorit mbetet bosh). Teste: `teste/pikat-v246.js` (Firestore i rremë: shtimi vetë te
     pika e njohur, "Afër teje", migrimi, riemërtimi/fshirja nga admini, leja e ndaluar, jo-merchandiser), `teste/grupi-dalja-v246.js`
     (admini largohet → admin kolegu më i vjetër + njoftimi, rifreskimi s'e kthen, i fundit → grupi fshihet), emulatori:
     `teste/emu/pikat-v246.mjs` (rregullat) dhe `teste/emu/grupi-dalja-v246.js`; `grupet-test.js` hapi 11 tash pret
     "admin bëhet agim" (dhe lexon `STOKU_B`). S'u testua në telefon/Firebase të vërtetë.

0000000. **HARTA: EMRAT E LAGJEVE (v245 = 1.34.1)**: pronari (pas Cloudflare-it): "hartën po e shoh, po emrat e lagjeve s'janë".
   - **Shkaku (jo gabim i kodit):** pllakat e OpenFreeMap (Planetiler, profili OpenMapTiles, `Place.java`) e kanë `minzoom`:
     qytet/qytezë 7 (ose sipas rank-ut), fshat 8, `hamlet`/`suburb` 11, **`quarter`/`neighbourhood`/`isolated_dwelling` 14**;
     deri në z12 edhe një kufi etiketash për rrjetë (`LABEL_GRID_LIMITS`). Vetëm nyjet `place=*` (`osm_city_point`; klasat
     city, town, village, hamlet, borough, suburb, quarter, neighbourhood, isolated_dwelling); lagjet e vizatuara vetëm si
     sipërfaqe pa nyje s'dalin fare. Harta hapej te pamja e pikave (shpesh z12-13) → pa lagje.
   - **Ndryshimi (`harta.js?v=245`):** `borough` te VENDBANIMET; `LAGJET` (borough, suburb, quarter, neighbourhood) me shkronja
     të mëdha, `text-letter-spacing` 0.08, ngjyrë më e butë (`tekstiLagje`); nën `ZOOM_LAGJET` = 14 butoni `.ht-udhezim`
     "Zmadho për emrat e lagjeve" (sipër majtas në hartë, `easeTo` z14), fshihet në z14+. CSS te stoku.css v43 / stoku-pc.css v35.
   - **Testi** `harta-v244.js`: butoni nën z14, prekja → z14, emri i lagjes në hartë; pllakat e rreme kanë edhe `borough` "Qendra".
     S'u pa me pllaka të vërteta (kontejneri s'arrin OpenFreeMap): nëse në z14+ ende s'ka lagje në një vend, ato s'janë në OSM si nyje.

0000000. **HARTA E MARKETEVE TE CILËSIMET (v244 = 1.34.0, SHËRBIM I RI I JASHTËM: CSP + CLOUDFLARE)**: pronari: "shto te cilësimet
   opsion për maps; kur një pikë emërohet nga dikush, unë me mujt me ia ndërru emrin pikës në sistemin e Stoku-t; maps me i përdor
   emrat vetëm të qyteteve, qytezave, fshatrave edhe lagjeve, kurgjë tjetër mos me qenë në maps përveç pikave ose marketeve".
   - **`harta.js` (i ri, tel + PC, `StokuHarta`)**: MapLibre GL JS **5.24.0** (UMD, jo 6.x që është vetëm ESM pa SRI) nga jsDelivr
     me SRI, ngarkohet vetëm kur hapet harta; `css/maplibre-gl.css` = kopje e paketës (BSD-3) me një koment në krye. Pllakat:
     **OpenFreeMap** (`https://tiles.openfreemap.org/planet`, skema OpenMapTiles, falas, pa çelës, lejon përdorim komercial;
     shkronjat `.../fonts/Noto Sans Regular|Bold/...`). **Stili është YNI** (`stili()`): sfondi, `water`, `waterway`,
     `transportation` (vetëm vija, pa emra), `boundary` (admin_level ≤ 2) dhe nga `place` VETËM klasat `city, town, village,
     hamlet, suburb, quarter, neighbourhood` (emri `name:sq` ose `name`); asnjë shtresë tjetër me emra (poi, transportation_name,
     water_name, housenumber, mountain_peak, aerodrome_label, shtete, rajone). Pikat: burim GeoJSON `pikat` (rreth + emri),
     e zgjedhura portokalli. Kontrollet e MapLibre-s me tekste shqip (`locale`), pa rrotullim/pjerrësi; atribuimi (OpenFreeMap,
     OpenMapTiles, OpenStreetMap) del vetë (i detyrueshëm). `api.eFundit` = harta e fundit (testet).
   - **Kush e sheh**: Cilësimet → **Harta** (tel `#tabHarta`, PC `#opsSkedaHarta`) vetëm administratori dhe merchandiserët.
     Administratori: pikat e krejt merchandiserëve (`pdLista().filter(pdMerchandiser)` → `merrDyqaninEPerdoruesit`, 4 njëherësh,
     `mblidhPikat`, kujtesa 60 s), lista "Nga X" + "Pa vendndodhje"; prekja e pikës (ose e rreshtit) e zgjedh, harta shkon aty dhe
     hapet ndryshimi i emrit. **Riemërtimi** (`riemerto`): `ndryshoDyqaninEPerdoruesit(uid, fn)` (transaksion; `fn` mund të
     thirret sërish, flamujt rivendosen) → `marketet[i].emri` + `ndryshuarSe`; bashkimi.js (fiton `ndryshuarSe` më i ri) e çon te
     pajisjet e merchandiserit. S'pranohet emri që ai e ka te një market tjetër ("X e ka edhe një market me këtë emër"); pika e
     fshirë hiqet nga lista. Merchandiseri: vetëm marketet e veta (telefoni i riemërton si te Marketet; PC vetëm i sheh).
     Pa WebGL / pa internet: mesazh + "Provo sërish"; lista mbetet.
   - **CSP**: `connect-src` + `https://tiles.openfreemap.org` te 5 faqet dhe te `CSP_CLOUDFLARE` (PRONARI duhet ta ndryshojë te
     Cloudflare, përndryshe harta s'i merr pllakat). Worker-i i MapLibre-s është `blob:` (i lejuar). SW s'i ruan pllakat (kalojnë
     drejt), e ruan MapLibre-n nga jsDelivr si libraritë e tjera. Privatësia: OpenFreeMap te "Ku ruhen"; admini i sheh marketet në hartë.
   - **Testi `harta-v244.js`**: MapLibre nga `teste/npm` (shtuar: maplibre-gl 5.24.0, geojson-vt, vt-pbf, smp-noto-glyphs),
     `teste/harta-pllakat.js` = pllaka të rreme të Prishtinës (edhe "Kosova" si shtet, rajon, POI, emra rrugësh e uji, që s'duhet
     të dalin) + shkronjat; Chromium me `--enable-unsafe-swiftshader --use-angle=swiftshader` (WebGL pa GPU). Kontrollon
     `queryRenderedFeatures`: vetëm `vendbanimet` (klasat e lejuara) dhe `pikat-emri`; riemërtimi (tel + PC) te dyqani dhe te
     telefoni i merchandiserit; pa shkelje CSP (header-i si Cloudflare). Kontejneri s'arrin `tiles.openfreemap.org` (proxy 403):
     **harta me pllaka të vërteta s'është parë kurrë këtu**.

0000000. **GRUPI QË "FSHIHEJ" PAS RIFRESKIMIT + KËRKIMI QË S'E GJENTE (v243 = 1.33.1, NJË RREGULL E RE)**: pronari (foto:
   testmorina kërkon "Albi Market 34" → "S'u gjet asnjë grup me këtë emër"): "grupi me qat emër ekziston po s'u gjet; kur dikush
   krijon grup, grupi fshihet masi ta bon refresh; gjeje menjëherë edhe rregulloje 100%".
   - **Shkaku (ekzistonte që nga v164, s'e kapte Firestore-i i rremë):** në hapje `regjistroTani` shkruan `setDoc(perdoruesit/{uid},
     {perdoruesi, kycurSe}, {merge:true})`. Firestore-i i vërtetë (kujtesa në memorie) ia jep dëgjuesit të `perdoruesit/{uid}`
     MENJËHERË kopjen lokale të pjesshme (`fromCache: true`, `hasPendingWrites: true`) PA fushën `grupi`. `degjoGrupin` e merrte si
     "llogari pa tregues" → `provoGrupinEVjeter` (s'gjente anëtarësi te "ekipa") → shkruante `grupi: ''`. Kështu çdo grup i krijuar
     me `krijoGrupin` (ose i pranuar me ftesë/kërkesë) e humbte treguesin në rifreskim; grupi "ekipa" s'preku sepse rigjendej.
     Pronari i grupit, pa tregues, s'e publikonte më grupin (`siguroGrupinPublik` vetëm për pronarin brenda grupit) dhe grupet e
     krijuara para v242 s'ishin fare te `grupet_publike` → "S'u gjet". U vërtetua me emulatorët e vërtetë dhe SDK 12.19.0
     (edhe v241 e kishte gabimin).
   - **Rregullimi (`ekipa.js?v=243`):** dëgjuesi me `{ includeMetadataChanges: true }`; snapshot `fromCache` pa fushën `grupi`
     injorohet (pritet serveri; pa `includeMetadataChanges` llogaria e re ngecte, sepse konfirmimi i serverit pa ndryshim të
     dhënash është vetëm metadata). Para se të shkruhet `''`, `provoGrupinEVjeterNjeHere` e pyet serverin (`getDoc`).
   - **Rikthimi i treguesve të humbur:** kur treguesi është `''` (një herë për dëgjues), `gjejGrupinTim` provon (≤10): grupi i
     fundit i pajisjes (`stoku:grupi:ifundit` {uid, g}, ruhet kur je anëtar, fshihet kur largohesh/të heqin), grupet me
     `pronarUid == uid` (RREGULLA E RE `allow list` te `grupet/{g}`) dhe `grupet_publike` me `pronarEmri == emri`; vlen vetëm ai ku
     `grupet/{g}/anetaret/{uid}` ekziston. Anëtari (jo pronar) pa tregues: "Kërko të hysh" te ai grup → `dergoKerkesen` sheh që
     anëtarësia ekziston → `vendosTreguesin(g)`, `{ ok, rikthyer }`, toast "U ktheve në grupin X (ishe ende anëtar)", pa kërkesë.
   - **Kërkimi:** `normalizoEmrin` heq shenjat (çdo jo-shkronjë/numër = hapësirë), `perputhet` (nënvarg, pa hapësira, krejt fjalët
     në çfarëdo renditje), lista ruhet 15 s dhe lexohet sërish kur s'gjendet asgjë (>2 s), që grupi i sapokrijuar të dalë.
   - **Rregulla e re (pronari e vendosi më 21.10.2026):** te `match /grupet/{g}` shtohet `allow list: if request.auth != null &&
     resource.data.pronarUid == request.auth.uid;` (si `allow` më vete: brenda `allow read` me `||` query-ja ndalohej, sepse
     `anetarIGrupit(g)` s'llogaritet për lista). Pa të, pronari i grupit të vjetër (pa listë publike, pa pajisje) s'rikthehet vetë.
   - **Testet:** `teste/grupi-tregues-v243.js` (fs i rremë me metadata, si SDK-ja: kopja e pjesshme te `setDoc`; me ekipa.js e
     vjetër jep 5 GABIM); **`teste/emu/` (i ri, jashtë regresionit):** emulatorët e vërtetë (Auth 9099 + Firestore 8089 nga
     `firebase-tools`), SDK 12.19.0 e ndërtuar me esbuild, rregullat nxirren nga ky skedar (`rregullat.js`): `bash teste/emu/nis.sh`,
     `node teste/emu/grupi-v243.mjs` (rregulla + rikthimi), `node teste/emu/grupi-e2e-v243.js` (faqet e vërteta tel + PC:
     rifreskimet, rikthimi nga lista publike dhe nga pronarUid, merchandiseri, kërkesa/pranimi, "Kërko të hysh" = rikthim, PC).
     Përdore sa herë ndryshon diçka që varet nga sjellja e Firestore-it të vërtetë (kopjet e pajisjes, metadata, rregullat).

0000000. **HYR NË GRUP ME KËRKESË + REGJISTRI I PËRBASHKËT + MARKETI I PARË (v242 = 1.33.0, RREGULLA TË REJA)**: tri kërkesa të
   pronarit: (1) "useri i ri vetëm krijon grup; bone edhe me hy në një grup: me lyp me emër, me çu kërkesë, admini i grupit e
   aprovon"; (2) "useri i ri s'ka furnizues as produkte te lista; kushdo që ka llogari duhet t'i shohë, kur skanon me dalë emri
   nëse është në regjistër, dhe produktet e reja të kujtdo me dalë për kontroll te admini (Cilësimet → Stoku)"; (3) "merchandiseri
   te useri i ri s'po funksionon: s'e qet asnjë lokacion, s'të pyet për emër të marketit".
   - **(1) Kërkesat për grup** (`ekipa.js?v=242`): lista publike `grupet_publike/{g}` {emri, pronarEmri, ndryshuarSe}: e shkruan
     pronari (`publikoGrupin` pas krijimit/riemërtimit; grupet e vjetra: `siguroGrupinPublik` një herë për emër/pajisje,
     `stoku:grupi:publikuar`), fshihet me grupin (pas grupit: rregulli e lejon kur grupi s'ekziston; edhe kërkuesi e heq kur
     kërkesa refuzohet sepse grupi s'ekziston). Kërkimi: `kerkoGrupet` (lista ≤ 2000 lexohet një herë në 60 s, kërkimi pa
     dallim shkronjash/ë/ç, ≥ 2 shkronja, ≤ 30 rezultate). Kërkesa `kerkesat_grupi/{g}_{uid}` {gid, grupiEmri, uid, emri,
     koha}; pronari: `pranoKerkesen` = ftesë (`ftesat/{g}_{emri}`, rregulli ekzistues) + fshirja e kërkesës në një batch;
     `refuzoKerkesen` = fshirja. Kërkuesi: grupet e kërkuara te `stoku:grupi:kerkuar` {uid, g}; `provoPranimetAuto` e pranon
     vetë ftesën e grupit të kërkuar kur je pa grup (edhe kur hapet më vonë); kërkesa që zhduket pa ftesë (pas 3 s, kur të
     dy dëgjuesit janë gati) = refuzim → njoftim "Admini i grupit "X" s'e pranoi kërkesën tënde."; anulimi s'del si refuzim.
     Krijimi i grupit / pranimi i një ftese fshin kërkesat e mia (`fshijKerkesatEMia`). Pronari: dëgjuesi `kerkesatEGrupit`
     (kur je në grup), njoftim një herë, shenja (`numriKerkesave` + kërkesat), tel: pulti + Kolegët (`.ek-kerkesa-grupi`),
     PC: Pulti (`#ekPultKerkesat`), Kolegët (`#ekKerkesatEGrupit`), anësorja "1 kërkesë". UI pa grup: tel "Hyr në një grup"
     (`#ekGrupiKerko`, `#ekGrupiRezultatet`, kërkesat e mia me "Anulo"; dërgimi e lëshon fushën që pamja të rifreskohet), PC
     karta `#ekHyrKarta` + "Ose krijo grupin tënd". Llogaria e fshirë nga admini: fshihen edhe kërkesat dhe pritja e saj.
   - **(2) Regjistri i përbashkët**: `kujtesa/{p0..p9,px}` (si kujtesa e grupit) e lexon kushdo me llogari (`degjoRegjistrin`
     → `K.bashko`), e shkruan VETËM administratori dhe vetëm çka ka kontrolluar (hyrjet me `s` dhe pa `r`, edhe fshirjet e tij);
     herën e parë (pasi dihet që është admin, `regjistriPasAdminit`) dërgon `K.perDergim(regjistri)` të filtruar. Të tjerët:
     `kujtesa_pritje/{uid}` {p, emri, ndryshuarSe} = çka di pajisja dhe s'është (ose s'fiton) te regjistri, pa fshirjet, ≤ 3000
     më të rejat, zëvendësohet krejt (pa merge) vetëm kur ndryshon (`stoku:kujtesa:pritja` = hash), 2,5 s pas ndryshimit.
     Administratori dëgjon krejt pritjet (`degjoPritjet`): çdo hyrje pa `s` (një `s` i falsifikuar s'e kalon kontrollin), me
     `n` = autori → del te "Produktet e reja" "nga X"; pasi e ruan, kalon te regjistri dhe del vetë nga pritja e autorit.
     Kujtesa e grupit mbetet si ishte (kolegët shohin edhe çka pret kontrollin brenda grupit). Tekstet te Cilësimet → Stoku:
     "Regjistri i Stoku-t…", "Furnizuesit e regjistrit të Stoku-t…". Pa rregullat e reja: kujtesa e pajisjes + grupi si më parë.
   - **(3) Merchandiseri**: GABIMI: `#dlgMarketi` ("Ku je?") s'kishte z-index → dilte PRAPA faqes së Afateve (`.faqe-e-plote`
     21 > `.mbulese` 20): në telefon çipi dukej sikur s'bën asgjë. Tash `#dlgMarketi, #dlgMarketiRi { z-index: 24 }`. E reja:
     pa asnjë market merchandiseri sheh çipin "Marketi / Shto marketin ku punon" (Afatet + kryefaqja); herën e parë që hap Afatet
     (`stoku:marketet:pyetur` = uid) del vetë `#dlgMarketiRi` "Në cilin market je?" (emri + "Jam brenda këtij marketi tani" =
     ruaj vendndodhjen me GPS, kërkon lejen); te "Ku je?" butoni "+ Market i ri" (`#mkdIRi`). `shtoMarketERi` /
     `ruajVendinEMarketit` të përbashkëta me Cilësimet → Marketet.
   - **Rregullat e reja** (blloku më poshtë: `kujtesa`, `kujtesa_pritje`, `grupet_publike`, `kerkesat_grupi`) **i vendos
     pronari te Firebase**. Pa to: kërkimi tregon "s'është gati ende", regjistri s'punon (asgjë s'prishet).
   - Testet: `grupi-kerkesa-v242.js` (52: kërkimi, kërkesa, pranimi vetë, refuzimi, anulimi, tel + PC, siguria, lista publike),
     `regjistri-v242.js` (24: llogari e re pa grup sheh produktet/furnizuesit dhe emrin kur skanon, pritja, kontrolli i adminit,
     siguria), `marketi-ri-v242.js` (20: çipi, pyetja e parë, GPS, "+ Market i ri", dritaret mbi Afatet, jo-merchandiseri).
     `marketet-v241.js`: merchandiseri pa markete sheh "Shto marketin ku punon"; `kujtesa-grupi-test.js`: shkrimet numërohen
     vetëm te grupi. `fs-server.js`: rregullat e katër koleksioneve.
0000000. **MARKETET PËR MERCHANDISERËT (v241 = 1.32.0, Worker 167)**: pronari: "projekti deri tash ishte për 1 grup në 1 market; tash
   edhe merchandiserët (kolegë jashtë nesh) që punojnë në shumë markete brenda ditës: afatet sipas marketeve me emra që i
   shkruajnë vetë, te marketi 1 afatet e marketit 1…, njoftimet sipas marketeve". Vendimet e pronarit (pyetje me opsione):
   marketi njihet **automatikisht me GPS**; **admini i sheh afatet e tyre**, ata hapin **grupin e vet** (grupet ekzistuese) dhe
   kolegët e grupit ia shohin afatet njëri-tjetrit; **një njoftim ditor i ndarë sipas marketeve**; **Stoku (folderat, sasitë) s'ndahet**.
   - **`marketet.js`** (i ri, tel + PC + teste): `pastro`, `largesia` (haversine), `gjej` (rrezja 250 m + pasaktësia e GPS-it
     deri 150 m, më i afërti), `filtro`, `meEmra` (kopje me `mk` = emri), `vendosPaMarket`, `grupo`, marketi aktiv i pajisjes
     `stoku:marketi:aktiv` {id|null, menyra 'gps'|'dore', koha, kontrolluarSe}, `pasGps` (zgjedhja me dorë fiton 3 orë; jashtë
     krejt marketeve → null = "Krejt marketet"), `pozita` (getCurrentPosition, **maximumAge 0**: një pikë e vjetër e ngatërronte
     marketin, testi e kapi), GPS-i kontrollohet në hapje/visibilitychange jo më shpesh se 2 min dhe **vetëm kur një market ka
     vendndodhje** (pa markete s'pyetet kurrë).
   - **Të dhënat**: `marketet: [{id, emri, lat, lng, ndryshuarSe}]` te dyqani (kryesori, `ruajtja.js` i ruan fushat e panjohura),
     `bashkimi.js?v=241` i bashkon si folderat + `fshira.marketet`, `eNjejte` i sheh marketet dhe `afat.m`. Afati: fusha `m` (id).
     Lokalisht `stoku:marketet:v1`; `porta.js` i fshin të dy çelësat kur ndërrohet llogaria. Kolegët (`FUSHAT_E_PERMBLEDHJES` +
     'mk') dhe serveri (`/orari` `mk` ≤ 60, ekipa.js, edhe kopja e `kontrolloNjoftimet`) marrin emrin e marketit.
   - **Telefoni**: Cilësimet → **Marketet** (data-leja afatet): shto (emri ≤ 60, pa dyfishe), prek → riemërto / **"Ruaj
     vendndodhjen këtu"** / fshi (afatet mbeten pa market). Marketi i parë merr krejt afatet pa market. Çipi **"Je te: X ▾"**
     (`#afMarketi`, edhe te kryefaqja; "Po sheh: Krejt marketet") → dritarja `#dlgMarketi` (marketet me numrat, Krejt, "Gjej me
     GPS", "Marketet e mia"). Afatet, numrat, shenja e tabit dhe eksporti = marketi aktiv (`afatetEMarketit()`); te "Krejt"
     karta e tregon marketin. "Afat i ri": `#afatMarketi` (i detyrueshëm kur ka markete); importi nga Excel dhe fleta nga foto
     → marketi aktiv, ose pyet `zgjidhMarketin('te-reja')`; përsëritja e fletës krahasohet brenda të njëjtit market.
   - **Admini**: Përdoruesit → përdoruesi → **"Afatet e X"** (tel: nënfaqja `perdoruesiAfatet`; PC: `#pdAfatetBtn` → `#dlgPdAfatet`):
     `merrDyqaninEPerdoruesit` (rregullat e lejojnë për adminin), grupuar me `MK.grupo`, vetëm lexim, "Shfaq edhe të hequrat".
   - **PC**: marketet menaxhohen te telefoni; PC ka `#afMarketiPc` (zgjedhje me dorë, pa GPS), filtrimin, `#afdMarketi`, emrin
     e marketit te rreshti (Krejt). Importi/fleta me "Krejt marketet" → toast "Zgjidh marketin" (s'ruhet).
   - **Privatësia** (21.10.2026): marketet + vendndodhja e marketeve; vendndodhja e personit krahasohet vetëm në telefon.
   - **Worker 167** (e ngjit pronari te Cloudflare; aplikacioni pret 167): `/orari` ruan `mk` (≤ 60); `njoftimiDitor` me
     markete: "3 produkte skadojnë sot. Albi Mall: Kos, Bukë · Viva Fresh: Jogurt." (deri 4 për market, "+N", ≤ 220 shenja; pa
     markete si më parë); `/ora/sot` dhe `/ora/krejt` e kthejnë `mk` (ora). Testi `teste/wp/marketet-prova.mjs`.
   - **VETËM PËR MERCHANDISERËT** (pronari: "mos e lësho për përdoruesit aktualë, vetëm për ata që hapin llogari nga ky moment
     me opsionin 'Punoj si merchandiser'; si admin te Përdoruesit me mujt me ja lejt ose nal, nëse e ka zgjedh gabim"):
     - Porta (`porta.js`): te "Krijo llogari" kutia **"Punoj si merchandiser (në disa markete)"** (`#pkMerch`, e pazgjedhur;
       kalimi te "Hyr" e heq) → `cloud.regjistrohu(emri, fj, { merchandiser })`. Pronari: "Më mbaj mend emrin e përdoruesit"
       s'duhet te "Krijo llogari" → `#pkMbajLbl` vetëm te "Hyr" (zgjedhja e ruajtur vlen njësoj edhe pas krijimit).
     - `firebase-tel.js` / `firebase-pc.js?v=241`: `regjistrohu` shkruan `perdoruesit/{uid}.merchandiser = true` (vetëm kur
       zgjidhet) dhe `localStorage 'stoku:merchandiser' = {uid, v}`; `regjistroTani` pas çdo hyrjeje e lexon
       (`lexoMerchandiserin`, getDoc) dhe njofton `stoku-merchandiser` vetëm kur ndryshon. Çelësi s'është te
       `CELESAT_E_TE_DHENAVE` (lidhet me uid-in). `ekipa.js` `degjoKrejtLlogarite` jep `merchandiser`.
     - `lejet.js?v=4`: leja e re **"Merchandiser (disa markete)"** `marketet` (`prindi: 'afatet'`, **`zgjedhje: true`**): ndryshe
       nga të tjerat, **mungon = e fikur** (`lejohet`), `pastro` e ruan vetëm kur caktohet, `krejt()` s'e prek, `meZgjedhjet()`
       e ruan vlerën e mëparshme te "Lejo krejt" / "Ndalo krejt" / "U kontrollua", `teNdaluara` s'e numëron, `zgjedhja()`
       kthen true/false/null. Rregullat e Firestore s'ndryshojnë (admini e shkruan te `lejet/{uid}` si leje tjetër).
     - Aplikacioni (`app-tel.js`, `app-pc.js`): `eshteMerchandiser()` = i kyçur + Afatet + (zgjedhja e adminit te lejet, ose
       flamuri i regjistrimit); `leja('marketet')` e përdor atë; `kaMarkete()` = merchandiser + të paktën një market.
       Cilësimet → Marketet `data-leja="marketet"`. Ndryshimi (event-i, hyrja, admini) → `rifreskoMerchandiserin()` /
       `zbatoLejet()` në kohë reale. Jo-merchandiserët: asnjë çip, asnjë pyetje për GPS, krejt afatet (edhe nëse dyqani ka
       markete), "Çka ka të re" pa hyrjet për marketet (`FJALET_E_LEJEVE` + `['marketet', /market/i]`; admini i sheh).
     - Admini (tel + PC): te lejet e përdoruesit "Merchandiser" (i ndezur sipas regjistrimit derisa ta ndryshojë),
       "merchandiser" te rreshti i listës dhe "Merchandiser" te të dhënat e llogarisë.
   - **Android (`tel/`)**: ACCESS_FINE/COARSE_LOCATION, WebView `setGeolocationEnabled(true)`, `onGeolocationPermissionsShowPrompt`
     vetëm për stoku.site (kërkon lejen e Android-it, `L_VENDI = 24`). **Ora (`ora/`)**: `Afat.marketi` (`mk` nga serveri)
     para datës te lista dhe në kërkim. APK-të i ndërton GitHub Actions.
   - **U krye nga pronari (21.10.2026)**: Worker 167 te Cloudflare; Cloudflare, rregulla "siguria", `Permissions-Policy` =
     `camera=(self), geolocation=(self), microphone=(), payment=(), usb=()` (njësoj si `teste/server-cloudflare.py`); APK-të
     e reja (telefoni v21, ora v49).
   - Testi `teste/marketet-v241.js` (95 OK): njësitë (+ lejet me zgjedhje, "Çka ka të re"), telefoni (GPS i simuluar me
     Playwright: dy markete, ndërrimi, zgjedhja me dorë, "Gjej me GPS", jashtë marketeve, sinkronizimi, /orari me `mk`,
     fshirja), llogari e vjetër me markete në dyqan (asnjë ndryshim, asnjë pyetje GPS), admini (afatet; "Merchandiser" ndez/fik
     në kohë reale, "Lejo krejt" s'e prek), PC, porta (kutia → `{ merchandiser }`, marketet po/jo pas hyrjes).
     `lejet-e2e-v231.js` / `lejet-pc-e2e-v231.js`: numërimet pa lejet me zgjedhje. `fs-server.js` e lexon `merchandiser` si
     firebase-tel.js.

0000000. **SASIA E SHPEJTË (+/-) SI LEJE TE PËRDORUESIT + TESTET NË REPO + CLAUDE.md (v240 = 1.31.0)**: pronari (foto e
   PC-së te Grupi → Anëtarët, kolona "+/-"): "hiqe prej qaty, qite te Cilësimet → Përdoruesit, me ja leju ose jo, bone
   aktive për të gjithë dhe çdo user të ri".
   - `lejet.js?v=3`: leja e re `stokuPlusMinus` "Sasia e shpejtë (+/-)" (butonat +/- te lista dhe numërimi me kamerë kur
     skanohet një produkt që ekziston), `prindi: 'stokuNdrysho'`; `lejohet()` e ndjek krejt zinxhirin e prindërve
     (+/- → Ndrysho produktet → Stoku). Çelësi që mungon = i lejuar, prandaj vlen për krejt llogaritë (edhe dokumentet e
     lejeve të ruajtura para v240), llogaritë e reja dhe vizitorin. "Ndrysho produktet" s'i përmend më butonat +/-.
     Rregullat e Firestore s'ndryshojnë (`lejet` ≤ 60 çelësa).
   - `eLejuarSasiaShpejte()` (app-tel.js, app-pc.js) = `leja('stokuNdrysho') && leja('stokuPlusMinus')`. U hoqën: emrat
     "farë" (`SASIA_SHPEJTE_EMRAT`, `EMRAT_FARE_SASIA`), `localStorage 'stoku:leja:sasia-shpejte'` (fshihet në hapje),
     ngjarja `stoku-leja-ndryshoi`, leximi/shkrimi i `perdoruesit/{uid}.sasiaShpejte` (firebase-*.js), `vendosLejen` dhe
     `sasiaShpejte` te `ekipa.js` (fusha e vjetër te `grupet/{g}/anetaret` injorohet; rregullat ende e lejojnë), kolona
     `#ekKolLeja`/`.k-leja` te PC (pc.html, `stoku-pc.css?v=32`) dhe "Butonat +/- te lista" te Grupi i telefonit.
   - teRejat 1.31.0: tel + PC (butonat për të gjithë; tel edhe numërimi me kamerë) dhe një hyrje `vetemAdmini` (ku është leja).
   - Testi `teste/plusminus-v240.js`: zinxhiri i lejeve, Grupi pa "+/-" (PC 7 kolona, tel pa "Butonat +/-"), llogari e
     vjetër dhe e re i kanë +/-, admini e ndal/kthen në kohë reale, pa "Ndrysho produktet" çelësi çaktivizohet.
   - **Testet në repo** (`teste/`, shih "Konventat e testimit") dhe **`CLAUDE.md`** (Claude e lexon vetë në fillim të çdo
     bisede: e dërgon te ky skedar, rregullat kryesore, rrjedha e punës). `_config.yml`: `exclude` teste/, CLAUDE.md,
     SHENIME.md (s'publikohen më në stoku.site; repo-ja mbetet publike në GitHub).
   - Siguria, gjendja përfundimtare (pronari, 21.10.2026): HSTS 12 muaj, DKIM `*._domainkey` `v=DKIM1; p=`, Protego A+
     91/100 (mbeten vetëm HSTS includeSubDomains/preload, me qëllim), securityheaders.com A+.

0000000. **SIGURIA: HEADER-AT E CLOUDFLARE + PORTA (v239 = 1.30.1)**: pronari solli raportet e skanerëve pas lidhjes së
   `stoku.site` me Cloudflare (securityheaders.com A+, pentest-tools Low, Protego D 57/100).
   - **Cloudflare (i vendos PRONARI, unë s'kam qasje)**: nameservers `amy`/`lamar.ns.cloudflare.com` (Hostinger), SSL Full, TLS 1.3
     minimum, HSTS (No-Sniff), Managed Transforms "Add security headers" (X-Frame-Options SAMEORIGIN, X-XSS-Protection, Referrer-Policy
     same-origin, Expect-CT), DNSSEC aktiv (DS te Hostinger: Key Tag 2371, Algorithm 13, Digest Type 2), CAA `letsencrypt.org` +
     `pki.goog`, SPF `v=spf1 -all`, DMARC `_dmarc` `v=DMARC1; p=reject;` (domaini s'dërgon email), Domain lock + Privacy protection.
     Transform Rule "siguria" (Rules → response header, "Set static"): `Permissions-Policy: camera=(self), geolocation=(self), microphone=(),
     payment=(), usb=()` (v241: `geolocation=(self)` për marketet me GPS, e ndryshoi pronari më 21.10.2026) (kamera vetëm për vetë stoku.site, për skanerin; testuar me `getUserMedia`: kamera po, mikrofoni jo),
     `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin` dhe CSP e plotë si header (bashkimi i
     meta-ve të 5 faqeve + `frame-ancestors 'none'`; më parë vetëm `frame-ancestors 'none'`, skanerët ankoheshin "pa default-src,
     script-src, base-uri, object-src" sepse meta s'e lexojnë). **RREGULL: shërbim i ri i jashtëm = shtoje te meta e 5 faqeve DHE
     te rreshti `CSP_CLOUDFLARE` më poshtë DHE kërkoji pronarit ta ndryshojë te Cloudflare** (header-i dhe meta zbatohen të dyja: ajo
     që mungon te njëra bllokohet). `siguria-v239.js` kontrollon që `CSP_CLOUDFLARE` = bashkimi i meta-ve + frame-ancestors.
     CSP_CLOUDFLARE: `default-src 'self'; script-src 'self' https://cdn.jsdelivr.net https://www.gstatic.com https://apis.google.com 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self' data: blob: https://*.googleapis.com https://*.mendurb.workers.dev https://cdn.jsdelivr.net https://fastly.jsdelivr.net https://www.gstatic.com https://tiles.openfreemap.org https://ibasemaps-api.arcgis.com https://api.github.com; frame-src https://stoku-appi.firebaseapp.com; worker-src 'self' blob:; media-src 'self' data: blob:; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'`
     (v244: + `https://tiles.openfreemap.org` te connect-src për hartën; pronari e ndryshoi te Cloudflare më 21.10.2026.)
     Testuar me një server lokal që i shton këto header-a çdo përgjigjeje (`cf-csp/server.py`): regresioni i plotë + service
     worker-i (instalimi, pa internet, kërkesat e lejuara pa shkelje, `example.com` bllokohet nga connect-src i SW-së).
     `siguria-v234.js`: me frame-ancestors si header shfletuesi s'e ngarkon fare faqen në iframe të huaj (korniza = faqe gabimi);
     testi e pranon edhe këtë ("bllokuar"), përveç fshehjes nga `kornize.js` (pa header, p.sh. GitHub Pages direkt).
   - **Protego "Hardcoded Password" (high)**: s'ishte fjalëkalim. Porta.js e vendoste `autocomplete` me dy vargje të plota
     ("new-..." / "current-..." me fjalën password, të ndara me ` : `), që modeli i skanerit e lexon si fjalëkalim = "...". Tash `(krijo ? 'new' : 'current') + '-password'`.
     `siguria-v239.js` kontrollon krejt skedarët që shërbehen (pa tel/, ora/, worker/) për modelet `password|passwd|pwd` = "...".
     Çelësi `apiKey` i Firebase në firebase-*.js/android.json është publik me qëllim (e mbrojnë rregullat), s'është sekret.
   - Të tjerat nga raportet: "Server/technology disclosed" (Cloudflare, GitHub Pages, Fastly) s'fshihet; "API endpoint
     manifest.webmanifest" = alarm i rremë; DKIM mungon sepse s'ka email (opsionale: `*._domainkey` TXT `v=DKIM1; p=`); HSTS 12 muaj
     (pronari); HSTS preload NUK u bë (e vështirë të kthehet, kërkon includeSubDomains); COEP NUK vendoset (bllokon jsDelivr/Firebase);
     CSP report-uri jo (vetëm info).

0000000. **ORA: PA "PAMJA", "KËRKO" SI BUTON, PA "8 DERI 30 DITË" (vetëm aplikacioni i orës, pa version të web-it)**: pronari
   (pas v238, me foto nga ora): (1) Cilësimet → "Pamja" (ngjyra kryesore) u hoq krejt: ngjyrat duhet të ndjekin datën e afatit;
   `Tema.theks` = gjithmonë e verdha e Stoku-t, `Tema.ngarko` fshin zgjedhjen e vjetër (`stoku-pamja`); u hoqën `Pamja.Ngjyrat`,
   `PamjaEkrani`, `RrethiNgjyres`, `NGJYRAT`. (2) "Kërko" s'është më chip: `ButoniKerko` (thjerrëza `IkonaKerko`) në rreshtin e
   poshtëm, mes `ButoniRifresko` dhe `ButoniCilesimet`. (3) "8 deri 30 ditë" u hoq (dalin lart te lista kryesore); mbetet vetëm
   "Mbi 30 ditë" (`Pamja.Grupi("gjelber")`). Pa ndryshim te Worker-i dhe web-i. Pa testim në orë të vërtetë.
   (4) Kërkimi: me `BasicTextField` shkronjat e fshira mbeteshin (tastiera e orës në ekran të plotë s'ia kalonte fshirjet) dhe
   rezultatet dilnin gjatë shkrimit. Tash `KerkoEkrani` përdor hyrjen e sistemit të orës (`android.app.RemoteInput` me intent-in
   "android.support.wearable.input.action.REMOTE_INPUT", si te mesazhet; tastierë ose zë): rezultatet vetëm pas konfirmimit;
   chip-i me pyetjen e rihap hyrjen, "✕ Pastro" e zbraz. Hapet vetë herën e parë. MOS përdor fusha teksti brenda aplikacionit të orës.

0000000. **KONTROLLI PËR ÇDO PRODUKT/FURNIZUES, CSP E PLOTË, LOGOJA, PDA, ORA (v238 = 1.30.0, Worker 166)**: kërkesat e pronarit:
   (1) "te Cilësimet > Stoku më janë shtuar furnizues e produkte pa dalë për kontroll... çdo import (foto e fletës, skedar, skanim,
   shkrim me dorë) të dalë për kontroll"; (2) raporti i tretë i sigurisë (UpGuard): "CSP implemented unsafely"; (3) logoja në PC:
   hapësira djathtas saj njihej si logo ("Përmbledhja"); klikimi i logos = rifreskim + risinkronizim (PC, web, Android); (4) PDA:
   "Fshih tastierën" aktiv = asnjë tastierë në ekran askund; (5) ora: krejt produktet, të gjelbrat (>30 ditë) te një buton në fund,
   kërkimi sipas produktit/furnizuesit/barkodit.
   - **(1) Shkaku**: (a) mësimi në sfond (`planifikoMesimin` → `mesoShume(..., 'plotëso')` nga afatet, stoku dhe afatet e kolegëve)
     krijonte hyrje automatike (`a:1`) pa autor = të kontrolluara, direkt te Produktet; (b) `ruajFurnizuesitEMiratuar` (sfondi i
     administratorit) i ruante si të KONTROLLUAR furnizuesit e afateve/stokut pa hyrje; (c) `listaEFurnizuesve`: furnizuesi pa hyrje
     dilte i kontrolluar sapo kishte një afat/produkt; (d) shkrimi pa autor (llogaria ende e panjohur) s'priste kontrollin.
     **afatet.js?v=238**: `eshteNePritje(x) = !x.x && (x.s ? x.r : (x.n || x.r))` (r edhe pa s); 'plotëso' i ri ose mbi një në
     pritje → `r:1`; 'mbishkruaj' pa autor ose mbi një në pritje → `r:1`; `vendos`/`regjistroIRi` pa autor → `r:1`;
     `siguroFurnizuesitNePritje` (produkt pa autor) → furnizuesi me `r:1`; `hyrjaEPastruar`/`hyrjePerGrup` e ruajnë `r` edhe pa `s`;
     metodë e re `regjistroFurnizuesitNePritje(emrat)` (vetëm administratori, kohë 1, vetëm emrat pa asnjë hyrje, as të fshirë), që
     e zëvendëson `regjistroFurnizuesit` te `ruajFurnizuesitEMiratuar` (tel + PC); `listaEFurnizuesve`: pa hyrje = në pritje
     (`r.pritje = !r.regjistruar`). Migrimi një herë për pajisje (`stoku:kujtesa:kontrolli-v238`): të mësuarat vetë (`a`, pa m/s/n/r)
     e 30 ditëve të fundit → `r:1` (vetëm lokalisht, koha s'ndryshon). Lista publike e sugjerimeve (`publikoFurnizuesit`) ka vetëm të
     kontrolluarit. Testi `kontrolli-v238-njesi.js` (24; me kodin e vjetër 9 gabime); u përditësuan kujtesa-njesi, kujtesa-test,
     kujtesa-grupi-test, harro-sync-test (furnizuesi i kontrolluar te `grupet/g1/kujtesa/px`), furn-ruaj-test, furn-sugjerim-test.
   - **(2) CSP pa 'unsafe-inline'**: krejt skriptat inline u nxorën në skedarë: `kornize.js` (kundër iframe), `fillimi-tel.js` /
     `fillimi-pc.js` (koka), **`app-tel.js` (KODI KRYESOR I TELEFONIT, ~7270 rreshta) / `app-pc.js` (i kompjuterit, ~6010)**,
     `firebase-tel.js` / `firebase-pc.js` (moduli), emri i dyqanit poshtë logos te `fillimi-*.js` (MutationObserver, para
     vizatimit të parë; një skript i jashtëm në body e vonte: ikonat-test "logoja e qëndrueshme"), `es2020.js` (zëvendëson `new Function` te
     porta.js: `window.__stokuES2020`), `tema.js` (404 + privatësia), `faqja-404.js`, `faqja-android.js`. CSP në meta te 5 faqet:
     `default-src 'self'; script-src 'self' cdn.jsdelivr.net www.gstatic.com apis.google.com 'wasm-unsafe-eval'` (ZXing),
     style 'unsafe-inline', img https:/data:/blob:, connect *.googleapis.com, *.mendurb.workers.dev, jsDelivr (+ api.github.com
     te android.html), frame-src stoku-appi.firebaseapp.com, object-src 'none', base-uri/form-action 'self'. **RREGULL I RI: s'ka më
     skripta inline as `onclick=` në HTML; kodi i ri shkon te app-tel.js/app-pc.js (rrit ?v= te faqja dhe sw.js). Shërbim i ri i
     jashtëm = shtoje te CSP-ja e 5 faqeve.** Testi `csp-v238.js` (asnjë shkelje: porta, Cilësimet, PDF, ZXing, html5-qrcode,
     404/android/privatësia; skripti/onerror i injektuar s'ekzekutohet).
   - **(3) Logoja**: `#logoButon` = vetë `.stk-etiketa` (tel te `#logoSlika`, PC te `#logo`), `title="Rifresko dhe sinkronizo"`;
     `rifreskoMeLogo()` (app-tel/app-pc): `kryeSinkronizimin()` (≤ 5 s) + `reg.update()` (≤ 1,5 s) + `location.reload()`. PC
     `#logo` s'ka më kursor/rol/"Përmbledhja". CSS te stoku-tokens.css?v=6. Testi `logo-v238.js`.
   - **(4) PDA**: `MutationObserver` (`vezhgoFushatERe`) u jep `inputmode="none"` fushave të reja para fokusit; `pointerdown`
     readonly 120 ms edhe kur fusha është e fokusuar; `mbyllTastierenMeVonese` (0/60/250 ms) te pointerdown/focusin/click;
     aplikacioni Android (APK e re): `StokuAndroid.tastieraFshehur(po)` (SOFT_INPUT_STATE_ALWAYS_HIDDEN) dhe
     `StokuAndroid.fshihTastieren()` (WindowInsets ime + InputMethodManager). Testi `pda-tastiera-v238.js`.
   - **(5) Ora**: Worker 166 `GET /ora/krejt` → `{ dita, d7, d30, krejt }` (krejt afatet aktive, sipas datës) + fusha `f`
     (furnizuesi ≤ 80) te `/orari` (ekipa.js e dërgon). Ora: `Afat.furnizuesi`, `Krejt`, `Api.merrKrejt/krejtERuajtur`
     (kopje "krejt"); në fund të listës `ChipGrupi`: "8 deri 30 ditë", "Mbi 30 ditë" (e gjelbër), "Kërko"; `ListaEGrupit`,
     `KerkoEkrani` (BasicTextField, pa dallim shkronjash/shenjash); `Pamja.Detaji(nga)` kthehet te ekrani nga erdhi. Testi
     `wp/ora-krejt-prova.mjs`. Duhet: Worker 166 te Cloudflare + APK e re e orës (GitHub Actions).
   - Pa testim në pajisje të vërtetë (as ora, as PDA, as aplikacioni Android).

0000000. **PRIVATËSIA + SECURITY.TXT (v237 = 1.29.4)**: pronari: kontakti publik `mendurb@gmail.com`, emri i biznesit "Stoku".
   - `privatesia.html` (adresa absolute si 404.html, tema e çelët/errët, CSP minimale): çka ruhet (llogaria, dyqani, skedarët 7 ditë,
     grupi, foto e profilit, njoftimet/ora, lejet, kodi i fjalëkalimit), leximi me AI (Gemini/Claude/Workers AI, pa ruajtje), pajisja
     (localStorage, pa cookies/reklama/gjurmim), kush e sheh (vetë, grupi, administratori), ku ruhet (Firebase, Cloudflare, GitHub
     Pages, jsDelivr), afatet e mbajtjes, të drejtat + AIP e Kosovës. **Përditësoje kur Stoku fillon të ruajë diçka të re.**
   - Lidhjet: `<link rel="privacy-policy">` te index/pc, porta (`.pk-fund`, poshtë kartës, `target=_blank`), tel Cilësimet → Rreth
     Stoku `#opsPrivatesia`, PC poshtë majtas te Cilësimet `#opsPrivatesia` (`window.open(..., '_blank', 'noopener')`). porta.js?v=237.
   - `/.well-known/security.txt` (Contact, **Expires 2027-10-01: rinovoje para kësaj date**, Canonical) + `_config.yml`
     (`include: [".well-known"]`, pa të Jekyll i GitHub Pages i injoron dosjet me ".").
   - Testi: `privatesia-v237.js`.

0000000. **PENTEST-TOOLS (v236, pa hyrje te "Çka ka të re")**: raporti "Light" i pentest-tools.com (20.10.2026): rreziku **Low**, 0
   critical/high/medium. Gjetjet: CSP pa `script-src`/`default-src` (CSP-ja minimale e v234 në meta; e plotë s'vendoset, shih v234),
   pa `X-Content-Type-Options` dhe `Strict-Transport-Security` (GitHub Pages; zgjidhja: Cloudflare Transform Rules + HSTS, pronari
   po e lidh `stoku.site` me Cloudflare: nameservers `amy`/`lamar.ns.cloudflare.com` te Hostinger), "Suspicious Comment" (komenti
   HTML `<!-- v230: vetëm administratori (mendurberisha)… -->` te faqja "Përdoruesit": **u hoq** nga index.html dhe pc.html;
   **mos shkruaj emra llogarish ose fjalë si "admin" në komente HTML**, se shihen në burimin e faqes), teknologjitë (info),
   `security.txt` mungon (pritet email-i i kontaktit nga pronari), "API endpoint" `manifest.webmanifest` (gabim i skanerit).
   CACHE `stoku-v236`.

0000000. **LIBRARITË E PËRDITËSUARA (v235 = 1.29.3)**: pronari dërgoi raporte nga skanerë online (Sucuri, ImmuniWeb, pentest-tools).
   ImmuniWeb: "4 outdated dependencies". `npm audit` me versionet e Stoku-t: **jsPDF 3.0.3 kishte 10 këshilla sigurie** (1 critical:
   path traversal vetëm në Node; në shfletues: injektim në AcroForm/addJS/FreeText, DoS me BMP/GIF, "HTML injection in New Window
   paths"), të ndrequra te 4.2.1. Stoku përdor vetëm text/rect/line/addImage/addPage/output, por përditësimi është i lirë.
   - jsPDF 3.0.3 → **4.2.1**, JsBarcode 3.11.5 → **3.12.3**, barcode-detector 3.2.2 → **3.2.3** me zxing-wasm 3.1.3 → **3.1.6** (ponyfill-i
     3.2.3 e pret 3.1.6; `WASM_ZXING` te index.html duhet të përputhet). Me SRI të ri (hash-et nga `npm pack`), sw.js `CDN_BIBLIOTEKA`.
   - **Firebase mbetet 12.19.0** (versioni i fundit 12.x). 13.0.0 (7 tetor 2026) është version i madh dhe shumë i ri; këshillat e
     `npm audit` për firebase vijnë nga `@grpc/grpc-js` (vetëm Node), jo nga build-i i shfletuesit.
   - Testi: `librarite-v235.js` (PC: PDF lista + etiketat shkarkohen, me figura; tel: ZXing 3.1.6 e lexon EAN-13 të vizatuar me
     JsBarcode 3.12.3). Kopjet lokale te `scratchpad/npm` u përditësuan (kopja e vjetër: `npm-vjeter-v234`).
   - Pjesa tjetër e raporteve: header-at (HSTS, X-Frame-Options, CSP si header, X-Content-Type-Options, Referrer-Policy,
     Permissions-Policy) dhe "Website Firewall" kërkojnë Cloudflare para GitHub Pages (Transform Rules), e bën pronari. GDPR: s'ka
     faqe privatësie (pritet përgjigjja e pronarit për të dhënat e kontaktit). PCI DSS: Stoku s'merr pagesa me kartelë.

0000000. **SIGURIA (v234 = 1.29.2, Worker 165)**: pronari: "disa faqe online thonë që ky web app ka shumë vulnerabilities".
   Kontroll i plotë (klienti, rregullat e Firestore, Worker-i, sw.js, sekretet në repo). Të ndrequra:
   - **Worker 165, fjalëkalimi i harruar**: `/fjalekalimi/verifiko|ndrysho` e lexonte `provat` dhe e shkruante pas krahasimit,
     prandaj kërkesat njëkohësisht e anashkalonin kufirin e 5 provave (riprodhuar: 60 prova paralele, krejt 60 krahasoheshin,
     edhe kodi i saktë pranohej). Tani prova shkruhet PARA krahasimit me `currentDocument.updateTime` (shkrim me kusht;
     `lexoDoc` jep `_versioni`, `vendosDoc(rruga, obj, token, kushti)` kthen `updateTime`); kërkesat që humbin garën marrin
     429 `zene` (porta: "Diçka shkoi keq te serveri. Provo përsëri pas pak."). Kodi i saktë e kthen provën mbrapsht (me kusht).
     `ekipa.js?v=234` pret Worker 165 (administratori sheh "ngjite kodin e ri" derisa ta vendosë).
   - **SRI** (`integrity="sha384-…"`) te 4 skriptat e jsDelivr (html5-qrcode, barcode-detector, JsBarcode, jsPDF), te index.html
     dhe pc.html. Hash-et nga tarball-et e npm (të njëjtat bajte që jep jsDelivr). sw.js i ruan si përgjigje CORS (`cache.add`),
     prandaj SRI kalon edhe pa internet. Kur ndërrohet versioni i një librarie, DUHET ndërruar edhe hash-i (përndryshe s'ngarkohet).
   - **Kundër "clickjacking"**: GitHub Pages s'lejon header-a (X-Frame-Options / frame-ancestors s'punojnë në meta), prandaj
     `<style id="paKornize">html{display:none}` hiqet vetëm kur `window.self === window.top`; në iframe provon `top.location`.
   - **CSP minimale** në meta: `object-src 'none'; base-uri 'self'; form-action 'self'` + `referrer` strict-origin-when-cross-origin.
     CSP e plotë (script-src) NUK u vendos: kodi ka shumë skripta inline, porta.js përdor `new Function` për ta njohur shfletuesin e
     vjetër, ZXing kërkon `wasm-unsafe-eval`, Firebase Auth ngarkon iframe nga firebaseapp.com; gabim aty = Stoku s'hapet.
   - **sw.js**: `notificationclick` hap vetëm adresa të së njëjtës origjinë.
   - Testi: `siguria-v234.js` (SRI ngarkon/refuzon skriptin e ndryshuar, iframe nga origjinë tjetër në portin 8766 = e fshehur,
     sw), `wp/fjalekalimi-prova.mjs` 8–8c (gara). Pa testim në pajisje të vërtetë.
   - **Jo dobësi (raportet automatike i shënojnë gabimisht)**: çelësi `AIza…` i Firebase-it në HTML është publik sipas dizajnit
     (mbrojtja = rregullat e Firestore). Mund të kufizohet te Google Cloud Console (API restrictions), jo me referrer (Worker-i dhe
     aplikacioni Android e përdorin pa referrer).
   - **Të mbetura (vendim i pronarit)**: lejet (lejet.js) zbatohen vetëm në aplikacion, jo te rregullat e `dyqane/{uid}`; një llogari
     mund ta vendosë vetë `perdoruesit/{uid}.sasiaShpejte` (butonat +/-, vetëm te dyqani i vet); `/fjalekalimi/kerko` tregon a ekziston
     një emër; fjalëkalimi minimum 6 shenja; `tel/stoku-tel.jks` dhe `ora/stoku-ora.jks` në repo (të mbrojtura me `APK_FJALEKALIMI`).

0000000. **DYQANI S'MBETET PA FOLDERA (v233 = 1.29.1)**: pronari, pas v232: folderat e pda34 "po i heken", edhe pse s'ia
   ka ndaluar t'i ketë (pda34 s'ka lejen "Krijo dhe ndrysho folderat", prandaj s'ka as "Folder i ri"). **Shkaku**: 4
   folderat e parazgjedhur kanë të njëjtat id në krejt llogaritë (`ushqimore`, `pije`, `higjiene`, `fresh`) dhe s'kanë
   `ndryshuarSe` (koha 0). Në cloud-in e pda34 kishte shënime fshirjeje për ta, të ardhura nga llogaria e administratorit
   përmes gabimit të dy dritareve (v232; administratori i ka fshirë 4 të parazgjedhurit). Shënimet mbahen 120 ditë dhe çdo
   shënim fiton ndaj kohës 0, prandaj sa herë që aplikacioni i krijonte (pajisje e re, ose `zbatoGjendjenNgaCloud` kur
   cloud-i s'ka foldera), bashkimi i hiqte pas 200 ms (riprodhuar: `[4, 0]`, tel dhe PC). v232 e ndal rrjedhjen e re, por
   shënimet e vjetra mbetën.
   - **bashkimi.js?v=233**: `sigurojFolderat(g, tani)`. Kur gjendja e bashkuar s'ka asnjë folder, kthehen 4 të parazgjedhurit
     me `ndryshuarSe: tani` (fitojnë ndaj shënimeve të vjetra) dhe hiqen shënimet e fshirjeve për id-të e tyre (edhe ato me
     kohë në të ardhmen, nga një orë e gabuar). Përjashtim: një shënim fshirjeje folderi nga 10 minutat e fundit
     (`FSHIRJE_E_FRESKET_MS`, me vlerë absolute): dikush sapo i fshiu qëllimisht, prandaj s'kthehen menjëherë; pas 10
     minutash, në sinkronizimin e radhës, kthehen. Llogaria me foldera s'preket (p.sh. administratori, që i ka fshirë 4 të
     parazgjedhurit dhe ka folderat e vet).
   - Thirret pas çdo bashkimi me cloud-in: tel `bashkoPaFshirje` (transaksioni, hyrja, dëgjuesi, `zbatoRemoteNePritje`), PC
     `bashkoMeCloud` (`kryeSinkronizimin`, `zbatoNgaCloud`, `zbatoRemoteNePritje`). Kthimi shkon në cloud në të njëjtin
     transaksion, pa dridhje në ekran. Vlen për krejt llogaritë, pa varësi nga lejet.
   - Testet: `folderat-v233-njesi.js` (9: pda34, pajisja tjetër me shënimet lokale, dyqan bosh, fshirja e freskët, pas 10
     minutash, llogari me foldera, ora e gabuar) dhe `folderat-v233.js` (telefoni i pda34 me 0 foldera dhe pa lejen
     `stokuFoldera`, pajisje e re, rifreskim, PC me 0 foldera, PC i ri, fshirja e qëllimshme e krejt folderave nga X: s'kthehet
     as nga Y, pas 10 minutash kthehet). Me kodin e v232 dështojnë 11 kontrolle (`[4, 0]`). Pa testim në pajisje të vërtetë.

0000000. **FOLDERAT S'HUMBIN MË (v232 = 1.29.0)**: pronari: "Gjej problemin pse i hup folderat" (llogaria pda34 te Chrome i
   telefonit: 0 foldera, 0 produkte). **Shkaku**: aplikacioni i instaluar nga Chrome dhe skeda e Chrome-it (ose dy skeda) e
   ndajnë `localStorage`-in dhe hyrjen e Firebase-it. Kur në njërën ndërrohej llogaria, porta aty i fshinte të dhënat e vjetra
   dhe shkruante pronarin e ri (`stoku:pronari-uid`), por dritarja tjetër merrte vetëm ndryshimin e hyrjes: pronari ishte
   tashmë i riu, s'rifreskohej dhe sinkronizonte në llogarinë e re të dhënat e llogarisë së vjetër që i kishte në memorie
   (bashkë me shënimet e fshirjeve, `fshira`). Kështu folderat përziheshin mes llogarive ose fshiheshin (p.sh. fshirjet e 4
   folderave të parazgjedhur të administratorit kalonin te pda34). Telefoni punon nga memoria (`gjendjaPerCloud`), prandaj
   preket ai; PC-ja i lexon nga `localStorage` (provuar, s'u prek, por mbrohet njësoj).
   - **porta.js?v=232**: `pronariIFaqes` = pronari i të dhënave në memorie (lexohet në hapje, bëhet uid-i në hyrjen e parë).
     `kontrollo`: kur pronari i ruajtur është tashmë uid-i i ri, por faqja ka të dhënat e një llogarie tjetër, faqja vetëm
     rifreskohet (me `stopImmediatePropagation`, para sinkronizimit). Dëgjuesi `storage`: çdo faqe me llogari (jo vetëm prova)
     rifreskohet sapo `stoku:pronari-uid` ndryshon nga pronari i saj. `StokuPorta.teDhenatELlogarise(uid)`: tel
     `perdoruesiAktual()` dhe PC `perdoruesi()` kthejnë `null` derisa faqja të rifreskohet (s'sinkronizon, s'dërgon afate).
     `stoku:kopja-fshirjeve:v1` hyri te `CELESAT_E_TE_DHENAVE` (fshihet me ndërrimin e llogarisë).
   - **Kopja e të fshirave** (tel + PC): kur sinkronizimi heq foldera ose produkte që ishin në këtë pajisje
     (`ruajTeFshiratNeKopje`, para se të zbatohet gjendja e re: tel `zbatoBashkimin` / `zbatoGjendjenNgaCloud`, PC
     `zbatoNgaCloud`), ato ruhen te `stoku:kopja-fshirjeve:v1` (`{uid, foldera, produktet, koha}`, 30 ditë, deri 20000
     produkte). Produkti i zhvendosur (i njëjti barkod në folder tjetër) s'llogaritet i fshirë; folderi i parazgjedhur bosh e
     i paprekur (pa `ndryshuarSe`) s'ruhet; pajisja e paprekur dhe "Rikthe nga cloud" (tel `zbatoGjendjenNgaCloud(te, true)`)
     s'bëjnë kopje. Te Cilësimet → Llogaria (tel `#llKopjaSeksion`, PC `#opsKopja`) del "Të fshira nga një pajisje tjetër"
     me çka mungon tani (`teMungueshmetNgaKopja`); "Rikthe" i kthen me kohë të re (`ndryshuarSe` / `prekurSe`, hiqen shënimet
     e fshirjeve), pra fitojnë edhe në cloud dhe në pajisjet e tjera; "Hiq kopjen" e heq. Kur krejt çka ishte në kopje është
     sërish këtu (p.sh. u rikthye nga një pajisje tjetër), kopja hiqet vetë (`rifreskoKopjen`, pas zbatimit të gjendjes).
   - Pa ndryshim në rregullat e Firestore, Worker, `bashkimi.js`, `ruajtja.js`. Të dhënat e humbura para v232 s'kthehen
     vetë: në cloud mbeten vetëm shënimet e fshirjeve (id-të dhe kohët), pa emra e sasi. Një pajisje që i ka ende në memorie
     dhe e hap v232 para se të sinkronizojë, i ruan në kopje kur i heq, dhe kthehen me "Rikthe".
   - Testet: `dy-skeda-llogari.js` (telefoni: dy faqe në një kontekst, ndërrimi i llogarisë: pda34 i mban 4 folderat, asnjë
     folder i administratorit s'kalon, aplikacioni rifreskohet, fshirja e pda34 s'kalon te administratori; dështonte para
     v232), `dy-skeda-llogari-pc.js` (njësoj për PC), `kopja-v232.js` (2 telefona + PC: kopja, teksti, "Rikthe" nga telefoni
     dhe nga PC-ja, "Hiq kopjen", folderi i parazgjedhur bosh, ndërrimi i llogarisë). `fs-server.js` (scratchpad):
     `__fsNdrroLlogarine(uid, email)` dhe `__fsLlogaria` (llogaria e ndërruar vlen edhe pas rifreskimit). Pa testim në
     pajisje të vërtetë.

0000000. **LEJET PA ASNJË MESAZH (v231 = 1.28.1)**: kërkesa e pronarit: kur ndalohet një opsion, i zhduket krejt përdoruesit,
   që ai të mos e dijë as që ekziston; jo mesazhe si "e ke të ndaluar nga administratori".
   - **U hoqën**: `lejaOse` (njoftimi "Kjo s'të lejohet… Pyete administratorin."; çdo kontroll tani është `leja(k)`, pa zë),
     njoftimi "Administratori t'i ndryshoi lejet e llogarisë.", seksioni "Lejet e llogarisë" te Cilësimet → Llogaria (tel
     `#llLejetSeksion`, PC `#opsLejet`), karta "Stoku s'është i lejuar" (tel), mbulesa `#lejaPcMbulese` (PC), shënimi
     "Vetëm për t'u parë…" te afati (dritarja mbetet vetëm për lexim, pa shënim), "Pyete administratorin" te mungesa e folderave.
   - **Telefoni pa `stoku`**: s'del as tabi "Stoku" (`#tabStoku` me `data-leja`). Faqja bazë (`faqjaBaze()`): Afatet, ose
     Grupi, ose Cilësimet kur s'ka asnjërën; hapet si kryefaqe (`hapFaqenBaze()`, nga `zbatoLejet` dhe në hapje). S'numërohet
     si nivel te `niveletEHapura()` ("mbrapa" aty del nga aplikacioni, si te kryefaqja); kur mbyllet një tab tjetër
     (`mbyllAfatetFaqe` / `mbyllEkipiFaqe` / `mbyllOpsionet` → `pasMbylljesSeTabit()`, mikrodetyrë), rihapet faqja bazë
     nëse s'u hap tjetër në vend të tij.
   - **Pa `pc`**: në kompjuter hapet versioni i telefonit, pa dritare. Koka e `pc.html` lexon `stoku:lejet:v1` dhe bën
     `location.replace('./')` para vizatimit; gjatë punës `zbatoLejet` → `kaloTeTelefoni()` (vetëm kur leja e ruajtur ka
     `pc:false`, që të mos ketë qark). Koka e `index.html`: në kompjuter s'ridrejton te `pc.html` kur leja e ruajtur ka
     `pc:false` (`window.__stokuPaPc`); kur leja kthehet (ose dilet nga llogaria), `ndryshoi` → `pc.html`. Në PC `leja(k)`
     s'lejon asgjë pa `pc`. "Dërgo në PC" (tel) kërkon edhe `pc` (`lejaDergoNePc()`); fleta me AI vazhdon direkt në telefon.
   - **Skanimi pa leje, neutral**: barkodi që ekziston pa `stokuNdrysho` filtrohet në listë/tabelë (pa dritare); barkodi i ri
     pa `stokuShto`: "Ky barkod s'është në këtë folder."; rreshti i produktit pa `stokuNdrysho` s'hapet; PC: kërkimi global
     dhe "Ndryshuar së fundi" të çojnë te folderi i filtruar (`shfaqOseHapProduktin`).
   - **Edhe**: pa `afatet` s'del "Të skaduara" (tel kryefaqja, PC Përmbledhja). Tel, Cilësimet: "Skanimi" fshihet pa Stok dhe
     pa Afate, "Produkte pa emër" pa Stok, "Njoftimet" pa Afate dhe pa Grup, "Njoftimi ditor për afatet" pa Afate. PC:
     shkurtoret e tastierës vetëm për çka lejohet (`LEJA_E_SHKURTORES`); pa asnjë pjesë, `#pamjaMbyllur` ka vetëm logon.
   - **Jashtë faqes** (`zbatoLejetJashte()`, tel + PC, në çdo ndryshim lejesh dhe te `stoku-cloud-gati` /
     `stoku-auth-ndryshoi`): pa `grupi` pajisja s'regjistrohet te `grupet/{g}/push` (ekipa.js `lejoPushinEGrupit(false)` →
     `hiqPajisjenNgaGrupi()`; `aktivizoPush` s'e regjistron, as kur leja hiqet gjatë regjistrimit), pra Worker-i s'i
     dërgon asnjë kërkesë a njoftim të grupit (edhe Android/FCM); `njoftoNgaEkipa` / `ekNjofto` s'nxjerrin asgjë; te
     Njoftimet gjendja `aktive` pa tekst për Grupin. Pa `afatet`: `dergoAfatetPerOrarin([])` (tel `afatetPerServerin()`,
     PC `lejaELlogarise('afatet')`), pra s'vjen njoftimi ditor dhe ora e dorës s'tregon produkte; kur leja kthehet,
     dërgohet lista e vërtetë. Në PC për këto përdoret leja e llogarisë pa kushtin `pc` (`lejaELlogarise`).
   - **"Çka ka të re"**: fusha e re `vetemAdmini` te `teRejat.js` (`teRejatPas(v, platforma, admin, lejohet)`); hyrjet v230
     dhe v231 i sheh vetëm administratori. Me `lejohet(k)` (tel `lejaPerTeRejat`, PC `leja`) s'dalin as hyrjet që flasin
     për një pjesë të ndaluar: `lejetEHyrjes(h)` i gjen pjesët nga teksti me `FJALET_E_LEJEVE` (fjalë kyçe; "Stoku" me
     shkronjë të madhe është emri i aplikacionit). Hyrje e re që flet për një pjesë duhet ta përmendë me fjalët kyçe. Te faqja e administratorit (detajet e përdoruesit): "Çka s'i lejohet, i zhduket krejt, pa
     asnjë mesazh." `lejet.js?v=2`: vetëm përshkrimet e `pc` dhe `dergoNePc`; `ekipa.js?v=231`. Rregullat e Firestore dhe
     Worker-i s'ndryshuan (mbeten v230 dhe 164).
   - Testet: `lejet-e2e-v231.js` (telefoni, 82 kontrolle: asnjë "lejohet/lejuar/administrator/ndaluar" në faqe e njoftime,
     faqja bazë, "mbrapa", skanimi, pa PC, "Çka ka të re") dhe `lejet-pc-e2e-v231.js` (PC, 64: PC → telefon → PC, faqja bosh,
     shkurtoret, fusha e barkodit, kërkimi), `lejet-push-v231.js` (pa Grup: pajisja jashtë `grupet/{g}/push`, pa njoftim
     të grupit; pa Afate: lista bosh te serveri; kthimi i lejeve). Pa testim në pajisje të vërtetë.

0000000. **LEJET E PËRDORUESVE (v230 = 1.28.0)**: kërkesa e pronarit: te Cilësimet, te grupi "Aplikacioni", një opsion që
   e sheh VETËM administratori `mendurberisha`, me krejt përdoruesit; brenda secilit, krejt veçoritë e Stoku-t për t'i
   lejuar ose ndaluar. Llogaritë e reja i kanë KREJT lejet derisa administratori t'i kontrollojë, dhe dalin aty për kontroll.
   - **`lejet.js`** (i ri, i përbashkët): `KATALOGU` me 21 leje në 5 grupe (Stoku: `stoku`, `stokuShto`, `stokuNdrysho`,
     `stokuFshi`, `stokuFoldera`, `stokuImporto`; Afatet: `afatet`, `afatetShto`, `afatetNdrysho`, `afatetFshi`, `afatetAI`,
     `afatetImporto`; Grupi: `grupi`, `grupiHeq`, `grupiKerkesat`; Skanimi dhe skedarët: `kamera`, `eksportExcel`,
     `eksportPdf`, `dergoNePc`; Pajisjet: `ora`, `pc`). `prindi`: pa pjesën (p.sh. `afatet`) s'ka as veprimet e saj.
     Firestore `lejet/{uid}` = `{ lejet: {çelësi: bool}, kontrolluarSe, kontrolluarNga, emri }`; pa dokument = "Pa u
     kontrolluar" = krejt të lejuara; çelësi që mungon = i lejuar (leje të reja në të ardhmen s'ndalojnë asgjë).
     `krijoGjendjen`: dëgjon dokumentin e llogarisë, e ruan te `localStorage` `stoku:lejet:v1` ({uid, lejet}) që kufizimet
     të vlejnë që në hapje (edhe para se Firebase të dijë a je hyrë, edhe pa internet); me daljen fshihet. Administratori
     dhe vizitori: pa kufizime. Gabim leximi (p.sh. rregullat para v230) = mbeten lejet e ruajtura (ose krejt të lejuara).
   - **Zbatimi** (v231 i hoqi krejt mesazhet e mëposhtme, shih hyrjen v231) (vetëm në aplikacion, jo në rregullat e
     dyqanit): butonat me `data-leja="çelësi"` marrin `.leja-ndaluar`
     (`display:none !important`); çdo veprim kontrollohet edhe vetë me `leja(k)` / `lejaOse(k)` (njoftimi "Kjo s'të lejohet
     në këtë llogari. Pyete administratorin."), që shkurtoret, njoftimet dhe thirrjet e drejtpërdrejta të mos e anashkalojnë.
     Ndryshimi nga administratori vjen në kohë reale ("Administratori t'i ndryshoi lejet e llogarisë."): faqet e ndaluara
     mbyllen, listat rivizatohen. Te Cilësimet → Llogaria (tel `#llLejetSeksion`, PC `#opsLejet`) shkruan çka s'lejohet.
     Pa `stoku` s'del as Cilësimet → Stoku; "Prano/Refuzo" për heqjen që e bëri një koleg kërkon `afatetNdrysho`.
     - Telefoni: pa `stoku` kryefaqja tregon kartën "Stoku s'është i lejuar" (pa kërkim, import, foldera); pa `afatet` /
       `grupi` tabi s'del (edhe njoftimi s'e hap); pa `afatetNdrysho` afati hapet vetëm për t'u parë (`#dlgAfat.vetem-lexim`);
       butonat +/- dhe numërimi me kamerë kërkojnë edhe `stokuNdrysho`; pa `dergoNePc` eksporti shkarkohet/ndahet direkt
       (pa `#dlgKuSkedari`); pa `ora` s'del "Ora e dorës" dhe heqjet nga ora s'zbatohen; pa `afatet` s'ka njoftime skadimi.
     - PC: pamja që s'lejohet kalon te pjesa e parë e lejuar (Stoku → Afatet → Grupi), pa asnjë: `#pamjaMbyllur`; pa `pc`:
       mbulesa `#lejaPcMbulese` (s'mbyllet me Esc/klik, vetëm "Dil nga llogaria"); menuja e folderit, dritarja e eksportit,
       rreshtat e tabelave dhe fletët nga telefoni tregojnë vetëm çka lejohet.
   - **Cilësimet → Përdoruesit** (vetëm administratori; tel: rreshti `#tabPerdoruesit` te "Aplikacioni", faqet `perdoruesit`
     dhe nënfaqja `perdoruesi`; PC: skeda `#opsSkedaPerdoruesit`, faqja `#pdPamja` me listë → detaje). Dy dëgjues
     (`ekipa.degjoKrejtLlogarite` + `lejet.degjoKrejt`) që nisin 2,5 s pas hyrjes së administratorit. Lista: "Pa u
     kontrolluar" (më e reja e para) dhe "Të kontrolluar"; detajet: çelës për çdo leje (ruhet menjëherë dhe e shënon
     llogarinë të kontrolluar), "U kontrollua", "Lejo krejt", "Ndalo krejt" (me pyetje), "Shëno krejt si të kontrolluar".
     Llogari e re = pa dokument lejesh dhe e pa parë në këtë pajisje (`stoku:perdoruesit:pare`; herën e parë llogaritë
     e vjetra pa `krijuarSe` s'njoftohen): njoftim "Llogari e re: X" (PC me "Shiko") + shenja te tabi Cilësimet (tel).
     `perdoruesit/{uid}.krijuarSe` shkruhet në regjistrim (tel + PC); `degjoKrejtLlogarite` e kthen. Fshirja e llogarisë
     nga administratori fshin edhe `lejet/{uid}` (ekipa.js).
   - **Rregullat e Firestore v230** (te "Rregullat e Firestore" më poshtë, `match /lejet/{uid}`): lexon llogaria vetë ose
     administratori; shkruan/fshin VETËM administratori, me fushat e lejuara dhe `lejet` map ≤ 60. PA PUBLIKIMIN E TYRE
     lejet s'lexohen e s'ruhen (faqja e administratorit e thotë; krejt llogaritë mbeten me krejt lejet).
   - Kufizim i ditur: lejet i zbaton aplikacioni (fsheh dhe bllokon veprimet); rregullat e dyqanit (`dyqane/{uid}`) s'i
     njohin, sepse stoku dhe afatet janë në të njëjtat dokumente. Mjafton për punëtorët, jo për dikë që e ndryshon kodin.
   - Testet: `emu/lejet-prova.mjs` (emulatori i vërtetë, rregullat v230 + `lejet.js`), `lejet-e2e-v230.js` (telefoni:
     llogari e kufizuar, llogari e re, administratori, kohë reale, rregullat para v230), `lejet-pc-e2e-v230.js` (PC).
     Pa testim në pajisje të vërtetë.
0000000. **EXCEL DHE PDF: "DËRGO NË PC" PËR TË GJITHË (v229 = 1.27.0)**: pas kthimit të v227 (v228), pronari e sqaroi: jo vetëm
   për PDA dhe jo me çelës te Cilësimet, por për krejt, me zgjedhje sa herë klikohen "Eksporto në Excel"/"Eksporto në PDF";
   në PC skedari del me "Shkarko". Fullscreen-i i PDA-së MBETET si në v226 (heqja e tij s'u kërkua sërish).
   - **Telefoni** (`index.html`): `ndajOseShkarko(f, titulli)` hap dritaren `#dlgKuSkedari` ("Excel-i/PDF-ja është gati":
     emri + madhësia, "Dërgo në PC" `#ksPc`, "Shkarko këtu" `#ksKetu`, "Anulo"), si `#dlgKuFleta`. Vlen për të katër
     eksportet (Excel i folderit, PDF me etiketa, Excel i afateve, Excel i stokut të kolegut). "Shkarko këtu" =
     `ndajOseShkarkoKetu` (ndarja/shkarkimi si më parë). "Dërgo në PC" = `skedaret.dergo`: gjendjet "Duke e dërguar…",
     "U dërgua në PC" (mbyllet vetë pas 2,5 s), gabim (internet / rregullat / mbi 15 MB) me "Provo sërish në PC" dhe
     "Shkarko këtu". Pa llogari (vizitor): "Dërgo në PC" i çaktivizuar, me shpjegim. Premtimi mbaron kur mbyllet dritarja.
   - **PC** (`pc.html`, si në v227): kartat `#skedaretTel` te Përmbledhja (Shkarko/Fshi, "U shkarkua"), numri
     `#stokTabSkedaret` te pllaka Stoku, njoftim me "Shkarko" kur mbërrin; të skaduarit (7 ditë) i fshin PC-ja.
   - **`skedaret.js`** (i njëjti si në v227): `dyqane/{uid}/skedaret/{id}` + copat `…/pjeset/000…` (Bytes ≤ 900 KB,
     maksimumi 15 MB); copat të parat, dokumenti i fundit; dështimi i pastron copat; afat 45 s për shkrim.
   - **Rregullat e Firestore v229** (të njëjtat me v227, te "Rregullat e Firestore" më poshtë): PA PUBLIKIMIN E TYRE
     "Dërgo në PC" s'punon (dritarja thotë "rregullat duhet të përditësohen").
   - Testet: `skedaret-njesi.js` (25), `emu/skedaret-prova.mjs` (38, emulatori), `skedaret-e2e-v229.js` (tel → PC me
     Firestore të simuluar), `tre-test.js` (eksporti i afateve kalon nga "Shkarko këtu"). Pa testim në pajisje të vërtetë.
0000000. **KTHIMI I PLOTË I v227 (CACHE `stoku-v228`, pa hyrje te "Çka ka të re")**: me kërkesë të pronarit ("ktheje te mas
   komplet qeto se s'e ke bo mirë") v227 (PR #173) u kthye krejt me `git revert`: PDA-ja kalon sërish në fullscreen për ta
   kyçur portretin (si deri në v226), dhe "Excel dhe PDF në PC" (`skedaret.js`, çelësi te Cilësimet, kartat në PC,
   rregullat `match /skedaret`) s'ekziston më. Kodi është identik me v226 (1da8106); ndryshon vetëm CACHE (v228), që pajisjet
   me v227 të kthehen vetë. Pa hyrje te teRejat: versioni që shihet mbetet 1.25.2 dhe hyrjet e 1.26.0 u hoqën bashkë me
   kodin. Përjashtim i vetëm nga rregulli "CACHE = v i hyrjes së fundit": versioni i ardhshëm është **v229**. Pronari s'tha
   çka saktësisht s'ishte mirë: MOS i rikthe këto dy ndryshime pa kërkesë të re dhe të qartë.
0000000. **SHIRITI POSHTË I ERRËT (v226 = 1.25.2, Stoku i instaluar nga Chrome)**: v225 (pa `theme_color`) s'mjaftoi.
   Më 15 tetor, pasi Chrome e përditësoi WebAPK-në, vija e lëvizjes poshtë u bë e bardhë (Chrome s'i jep më ngjyrë
   shiritit), por shiriti mbeti #f6f5f2. Shkaku: Chrome i ri e lë shiritin të tejdukshëm dhe poshtë tij duket dritarja e
   aplikacionit, që merr `background_color` të manifestit (po ajo ngjyrë edhe për ekranin e nisjes). Faqja s'mund të
   vizatojë poshtë shiritit në aplikacionin e instaluar (`viewport-fit=cover` s'vlen aty), dhe manifesti s'ka variant të
   errët që Chrome ta lexojë. Zgjidhja: `theme_color` dhe `background_color` = `#0f1115` (`manifest.webmanifest?v=87`):
   shiriti poshtë del i errët me vijë të bardhë në çdo temë. Kostoja e pranuar: në temën e çelët shiriti poshtë dhe
   ekrani i nisjes janë të errët. Shiriti sipër ndjek ende `metaTema` (i çelët / i errët). Aplikacioni Android (tel/)
   s'preket. Chrome e merr manifestin e ri kur e përditëson WebAPK-në (zakonisht brenda një dite); te `chrome://webapks`
   shihen ngjyrat që i ka ruajtur. MOS i kthe ngjyrat e manifestit në të çelëta. Pa testim në pajisje të vërtetë.
0000000. **SHIRITI POSHTË NË TEMËN E ERRËT (v225 = 1.25.1, vetëm Stoku i instaluar nga Chrome)**: në telefonin me temë të
   errët, Stoku i instaluar nga Chrome (jo aplikacioni Android) kishte poshtë një shirit të bardhë (#f6f5f2) te vija e
   lëvizjes, ndërsa sipër ishte i errët. Shkaku: versionet e reja të Chrome-it e ngjyrosin shiritin e navigimit të
   aplikacionit të instaluar me `theme_color` të manifestit (një vlerë e vetme, pa variant të errët); më 6 tetor ishte ende
   i zi. U hoq `theme_color` nga `manifest.webmanifest` (?v=86): pa të, Chrome e lë shiritin sipas temës së telefonit.
   Shiriti sipër s'preket: e ndjek `<meta name="theme-color" id="metaTema">` (rifreskoMetaTemen), si më parë. Aplikacioni
   Android (tel/) s'preket: aty të dy shiritat i ngjyros `StokuAndroid.ngjyrat()`. Chrome e merr manifestin e ri kur e
   përditëson WebAPK-në (zakonisht brenda një dite ose dy, pa e riinstaluar). Nuk mjaftoi: shih v226 më sipër.
0000000. **PDA: "FSHIH TASTIERËN" (v224 = 1.25.0, vetëm telefoni)**: kërkesë e pronarit (PDA Zebra me tastierë fizike):
   kur është ndezur PDA, te folderi del `#btnTastiera` ("Fshih tastierën" / "Shfaq tastierën", në rreshtin e kamerës që
   fshihet në PDA) dhe te Cilësimet → Skanimi `#opsTastiera` (`#seksionTastiera`, vetëm në PDA). `opsione.tastieraFshehur`
   ruhet te `stoku:opsione:v1`; vlen vetëm me `opsione.pda` (`tastieraEFshehur()`), prandaj fikja e PDA-së e rikthen
   tastierën. `zbatoTastieren()` (thirret nga `zbatoPda`): krejt fushat e shkrimit (input text/search/tel/number/email/
   url/password, textarea) marrin `inputmode="none"` + `virtualkeyboardpolicy="manual"` (inputmode-i i vjetër ruhet te
   `data-im-orig` dhe rikthehet); `focusin`/`pointerdown` (capture) e bëjnë njësoj për fushat e reja (dritaret, porta) dhe
   `navigator.virtualKeyboard.hide()`; në prekje fusha është `readonly` për 120 ms (disa Zebra e injorojnë inputmode-in).
   Ka pasur diçka të ngjashme deri më 24 shtator (butoni ⌨️ te barkodi), që u hoq me një ngarkim të ri të skedarit. Nëse
   prapë del tastiera te ndonjë model: Settings → System → Languages & input → Physical keyboard → "Use on-screen
   keyboard" OFF (vlen për krejt pajisjen). Testi: `pda-tastiera-test.js` (scratchpad).
0000000. **FAQJA 404 (pa version të aplikacionit: s'preket asnjë skedar i tij)**: `404.html` në rrënjë; GitHub Pages e shfaq
   (me statusin 404) për çdo adresë që s'ekziston, p.sh. `visitor.html` ose `beta/` të fshira, në vend të faqes angleze
   të GitHub-it. Logo dhe ngjyrat e Stoku-t, tema si te aplikacioni (`stoku:tema`, përndryshe e sistemit), "Kjo faqe s'u
   gjet" + butoni "Hap Stoku-n" (`/`, që e zgjedh vetë telefonin ose kompjuterin) dhe ridrejtim vetë pas 6 s. Çregjistron
   service worker-at jashtë rrënjës (scope ≠ "/"): e merr përsipër pastrimin që e bënte `beta/` (Stoku ka vetëm SW-në te
   "/"). Krejt adresat absolute (faqja shfaqet në çdo dosje). Testi: `faqja404-test.js` (scratchpad, server si GitHub
   Pages), 15 kontrolle.
0000000. **PASTRIMI I SKEDARËVE (v223, pa hyrje te "Çka ka të re": s'shihet nga përdoruesit)**: me kërkesë të pronarit u
   fshinë skedarët që s'i përdorte askush: `visitor.html` (faqja e provës së vizitorit, 12 tetor, ishte vetëm ridrejtim),
   `beta/index.html` + `beta/sw.js` (pastruesi i Stoku Beta, që ishte gjallë vetëm 30 shtator deri 1 tetor), `logo.png`
   (kopje e saktë e `logo/stoku-logo.png`) dhe `logo/stoku-icon.svg`: dy të fundit s'dilnin askund, vetëm shkarkoheshin
   kot nga `sw.js`. `sw.js`: `CACHE = 'stoku-v223'`, pa këto dy te SHELL (përndryshe instalimi i ri dështonte), pa
   përjashtimin e `/beta/` te `fetch`. Mbeten qëllimisht: `tel|ora/*.jks` + `celesi-i-ri.p12.enc` + `celesi.lineage`
   (nënshkrimi i APK-ve), `android.json` (Firebase për Android-in), `fonts/OFL-*.txt` (licenca), `CNAME`, variantet e
   logos te `logo/` (arkiv; pronari zgjodhi t'i mbajë) dhe gjeneruesi i çelësave `apk-celesat.yml` + `celesat.sh`.
0000000. **HISTORIKU PA CHAT (v222 = 1.24.2)**: me kërkesë të pronarit ("po hiqi edhe ato te historiku"), te `teRejat.js` u
   hoqën përmendjet e chat-it nga 13 shënime të vjetra (v109 deri v188): pikat dhe titujt u shkurtuan (p.sh. v182 "Ekipa:
   Përmbledhja e re", v130 tel "Njoftimet edhe në orë", v109 "Ekipa: afatet, aktiviteti dhe më shumë", v110 "Unë e hoqa"
   s'humbet pa internet); dy shënimet që ishin vetëm për chat-in (v111 "chat-i lart djathtas" dhe v130 PC) u hoqën krejt.
   Ndryshuan vetëm `teRejat.js?v=222` dhe `CACHE` (pa kod tjetër). SHENIME (historiku teknik) mbetet siç është.
0000000. **CHAT-I U HOQ KREJT (v221 = 1.24.1, Worker 164, rregullat pa chat)**: chat-i ishte fshehur nga UI në v182; tani
   s'ka më asnjë gjurmë në kod. Web (tel + PC): pa `#ekChatBtn`/`#ekChatFund`/`#navEkChat`/`#ekVChat`/`#ekAdminPastroChat`,
   pa CSS-në e mesazheve (`.ek-mesazh`, `.ek-dita`, `.ek-chat-*`, edhe te `css/stoku.css` v39 dhe `css/stoku-pc.css` v30);
   pamja 'chat' s'ekziston më (PC: `EK_NENET` pa të; adresat e vjetra `#/ekipa/chat` dhe `#ekipa-chat` → Pulti/Grupi).
   Teksti i vizitorit te Grupi: "afatet e përbashkëta dhe aktiviteti" (tel), "ndani afatet dhe aktivitetin" (PC). PC: butoni
   i administratorit "Pastro krejt aktivitetin" me dëgjues të vetin. `ekipa.js`: pa `dergoMesazh`/`degjoChatin`/
   `fshijMesazhin`/`hapChatin`/`mbyllChatin`/`kaChatTePalexuar`/`shenoChatinTeLexuar`/`pastroChatin`/`njoftoPushChat`, pa
   `KEY_CHAT_LEXUAR`, `gj.chat*`, `mesazhiFundit`; radha pa `kohaEDergimit` (`shtoNeRadhe(rruga, te, opt)`, `dergoOp(op)`);
   migrimi s'kopjon `ekipa_chat`; fshirja e grupit pastron vetëm `feed`/`afatet`/`push`; `pastroKoleksionin` vetëm 'feed';
   `VERSIONI_WORKER: 164`. `sw.js`: çdo push del si njoftim (u hoq përjashtimi "Stoku përpara" që vlente vetëm për chat-in).
   **Worker 164**: pa `/chat` (404 `rruga`); adresa e njoftimit gjithmonë `#ekipa-njoftimet` / `#/ekipa/njoftimet`.
   **Android (tel/)**: `FcmSherbimi` s'e shikon më llojin, u hoq `MainActivity.nePerpara` (del APK e re e telefonit; ora
   s'preket). **Rregullat** (seksioni më poshtë): pa `ekipa_chat` dhe `grupet/{g}/chat`, i vendos përdoruesi; mesazhet e
   vjetra, nëse ka, fshihen vetëm nga Console. Historiku (teRejat, SHENIME) mbetet siç ishte. Provat: push-test.js,
   grupet-test.js, orari-test.js (5a3), wp/prova.mjs, wp/grupi-prova.mjs, wp/fcm-prova.mjs, wp/v216-prova.mjs (tubacioni i
   njoftimeve tani provohet me `/kerkese`), wp/fjalekalimi-prova.mjs (versioni 163+).
   **Fjalëkalimi (kërkesë e pronarit):** njoftimi i kodit (push + zilja, Worker 164) mbaron te "(vlen 30 minuta)." pa
   fjalinë "Jepja vetëm pasi ta njohësh personin."; edhe "Çka ka të re" v220 pa "pasi të të njohë" (porta.js v221: vetëm
   komenti). Njoftimet e vjetra te zilja e ruajnë tekstin e vjetër derisa të fshihen.
0000000. **FJALËKALIMI I HARRUAR (v220 = 1.24.0, Worker 163)**: llogaritë janë `emri@stoku-app.local` (pa email të vërtetë),
   prandaj Firebase s'dërgon dot link rikthimi. **Porta** (`porta.js`): "Ke harruar fjalëkalimin?" (vetëm te "Hyr") hap
   `#pkRiv` me tre hapa: emri → `POST /fjalekalimi/kerko`; kodi 6-shifror → `/verifiko`; fjalëkalimi i ri dy herë →
   `/ndrysho`, pastaj `cloud.hyr` me fjalëkalimin e ri (+ `ruajKredencialet`), pjesa tjetër si te hyrja e zakonshme. Me
   `gjendja.rivendosje`, `kontrollo` (pa përdorues) dhe `shfaqFormen` s'e mbulojnë; `mbyll()` e mbyll. Worker-i i vjetër
   (401 `pa-hyrje` / 404 `rruga`) → "s'është aktivizuar ende te serveri". **Worker 163** (`trajtoFjalekalimin`, para
   kontrollit të tokenit): `tokeniAdmin` = llogaria e shërbimit `FCM_SA` me scope `cloud-platform` (Identity Toolkit
   `accounts:lookup`/`accounts:update` + Firestore pa rregullat e aplikacionit). `kerko`: llogaria ekziston (jo e
   çaktivizuar, jo `ekipa_fshire`); një kërkesë aktive për llogari (`rivendosjet/{emri}`: `uid`, `hash` = SHA-256(uid:kodi),
   `skadon` 30 min, `provat`); kodi i ri vetëm pasi të skadojë i vjetri (edhe pas 5 provave); njoftimi
   `perdoruesit/{admin}/njoftimet/fj…` (`lloji: 'fjalekalimi'`, me kodin) + push te pajisjet e administratorit
   (`grupet/{grupi}/push`, FCM + Web Push). `verifiko`/`ndrysho`: 5 prova, `skadoi` 410, `shume-prova` 429; `ndrysho`
   (6 deri 100 shenja, `WEAK_PASSWORD` → `i-dobet`) fshin kodin dhe i lë administratorit shënimin "e vendosi fjalëkalimin
   e ri" (pa push). Koleksioni `rivendosjet` s'ka rregull: aplikacioni s'e lexon (rregullat s'ndryshojnë). `ekipa.js`:
   titulli "Stoku · Fjalëkalimi", `VERSIONI_WORKER: 163`. Provat: `wp/fjalekalimi-prova.mjs` (Worker, 35),
   `rivendos-test.js` (porta tel + PC, 24). Nëse e harron vetë administratori, kodi i vjen te pajisjet e tij ku është ende i kyçur.
0000000. **VULA E RE E APK-VE (telefoni + ora, pa version të web-it)**: çelësat e vjetër (`tel/stoku-tel.jks`,
   `ora/stoku-ora.jks`, fjalëkalimet te `build.gradle.kts`) janë publikë, prandaj u shtua ndërrimi me APK Signature Scheme v3.
   **Një herë**: workflow-i "Çelësat e rinj të APK-ve (një herë)" (`apk-celesat.yml`, vetëm me dorë) thërret
   `.github/apk/celesat.sh`: krijon vulën e re (RSA 4096, PKCS12) brenda GitHub Actions, zinxhirin `apksigner rotate` vjetër → i
   ri me `--set-rollback false`, e enkripton (`openssl enc -aes-256-cbc -pbkdf2 -iter 600000`) me sekretin `APK_FJALEKALIMI`
   (≥ 24 shenja, e di vetëm pronari; s'duhet humbur as ndërruar), shkruan në main `<app>/celesi-i-ri.p12.enc` +
   `<app>/celesi.lineage` dhe nis `tel-apk.yml` + `ora-apk.yml`; s'krijon dy herë. **Çdo build**: `.github/apk/nenshkruaj.sh`
   (pas Gradle-it): pa vulë të re APK-ja mbetet si më parë; me të: `apksigner sign` vjetër + `--next-signer` i ri + `--lineage`
   + `--rotation-min-sdk-version 28` = v2 me çelësin e vjetër (Android 8), v3 me vulën e re (Android 9+), dhe kontroll që
   Android 9+ sheh vulën e re. **Provuar** në GitHub Actions me vula të rreme (workflow i përkohshëm, i hequr): Android i emuluar
   API 30: përditësimi me vulën e re pranohet, APK me vetëm çelësin e vjetër refuzohet (`INSTALL_FAILED_UPDATE_INCOMPATIBLE`);
   API 27: përditësimi pranohet, çelësi i vjetër mbetet i pranuar (Android 8 s'e njeh zinxhirin: kufizim i ditur, tel minSdk 26).
   `adb install --incremental` (v4, vetëm për zhvillim) dështon herën e parë dhe `adb` kalon vetë te instalimi i zakonshëm.
   Gjurmët e vulës së re (SHA-1/SHA-256) i shtyp log-u i workflow-it; duhen vetëm nëse çelësi i API-së në Google Cloud
   kufizohet me SHA-1. Udhëzimi: `tel/README.md` → Nënshkrimi.
0000000. **WORKER 162 NË CLOUDFLARE (v219 = 1.23.2)**: pronari e ngjiti Worker-in 162 (adresa e Worker-it tregon
   `"versioni":162`), prandaj aplikacioni tash e pret 162 (`ekipa.js` `VERSIONI_WORKER: 162`): te Cilësimet → Njoftimet, statusi i
   njoftimit ditor paralajmëron "Serveri (Cloudflare) ka kodin e vjetër" kur serveri është më i vjetër se 162 (për 161 pa arsye
   shtesë në tekst). Veçoritë e 162 (Cron me deri në 3 prova, `/ora/hiq` me `ids`, `ora-ka` si listë, `/orari` heq oraret e
   llogarive të tjera të së njëjtës pajisje) tash punojnë. `orari-test.js`: serveri "i ri" në provë = 162, plus 161 → paralajmërim.
0000000. **PORTA: TEKSTET NËN "HYR" DHE "HYR SI VIZITOR" (v218 = 1.23.1)**: me kërkesën e pronarit, `#pkShenim` (tabi "Hyr")
   = "Rekomandohet hapja e një llogarie, që të dhënat të ruhen në cloud." (tabi "Krijo llogari" i mban rregullat e emrit dhe
   fjalëkalimit); `#pkVizitorShenim` = "Hyr si vizitor për të parë si funksionojnë shërbimet e Stoku-t (kujdes: të dhënat nuk
   ruhen në cloud)." dhe, kur prova ekziston, "Prova jote si vizitor është ende në këtë pajisje (kujdes: të dhënat nuk ruhen në
   cloud)." `.pk-shenim` me `text-wrap: balance` (pa fjalë të vetme në rreshtin e fundit; shfletuesit e vjetër e injorojnë).
0000000. **HYR SI VIZITOR (v217 = 1.23.0, pa ndryshim në Worker ose Firebase)**: porta (`porta.js`) ka "Hyr si vizitor" në telefon
   dhe kompjuter (edhe në aplikacionin Android, sepse ai e hap web-in). **Gjendja**: `stoku:vizitor` = '1' dhe `stoku:pronari-uid` =
   'vizitor'; `eVizitor()` i kërkon të dyja. `ngaVizitori` caktohet një herë në ngarkimin e faqes dhe s'ndryshon deri në rifreskim:
   të dhënat e asaj faqeje janë shembull, prandaj sinkronizimi (`kryeSinkronizimin`, `sinkronizoNeHyrje`), Grupi (`ekNisOseNdal` →
   `ndalGjithmone`), pyetja për njoftimet dhe "Çka ka të re" s'nisen kurrë në të, edhe nëse dikush hyn me llogari në një skedë tjetër.
   **Hyrja me llogari bëhet vetëm te porta**: `StokuPorta.hapHyrjen()` heq `stoku:vizitor` dhe e hap portën; format e hyrjes brenda
   aplikacionit (tel: `#cloudHyrjeSeksion.si-vizitor` fsheh `.ll-forma` dhe tregon `.ll-vizitor`; tel `kryeRregjistrimHyrje`, PC
   `hyrOseKrijo`/`hapLlogarine`) e hapin portën. `kontrollo` me përdorues: kur pronari ≠ uid ose `ngaVizitori`, fshin
   `CELESAT_E_TE_DHENAVE` dhe bën `location.reload()` (me `stopImmediatePropagation`), kështu të dhënat shembull s'arrijnë kurrë në
   cloud. "Vazhdo provën si vizitor" e kthen provën pa e fshirë. **Të dhënat shembull** (`mbushProven`): 4 folderat e paracaktuar,
   12 produkte (barkode 2000100000014 deri 2000400000035, njëri me sasi 0, furnizuesit A, B, C, `prekurSe` të shpërndara në 5 ditët
   e fundit) dhe 7 afate (`prova1` deri `prova7`: skaduar, sot, +2, +6, +21, +150 ditë dhe një i hequr). Kur pajisja ka të dhënat e
   një llogarie (pronari = uid), porta pyet para se t'i heqë (në cloud mbeten); shfletuesi që s'ruan (Safari privat, memorie plot) →
   gabim, prova s'hapet. **Pamja**: tel: shiriti `#vizShirit` ("Vizitor · provë pa llogari…" + "Hyr"), "Vizitor · provë" nën logo,
   Cilësimet → Llogaria "Je si vizitor" ("Hyr ose krijo llogari", "Fillo nga e para"), Grupi "Grupi punon me llogari" + buton;
   PC: karta `#kartaVizitori` te Përmbledhja (në vend të mirëseardhjes), anësorja "Vizitor · provë" dhe "Provë pa llogari",
   Cilësimet → Llogaria "Je si vizitor" + "Fillo provën nga e para", Grupi me tekstin e vizitorit (edhe "poshtë majtas" në vend të
   "lart djathtas" për butonin e hyrjes). Testi: `vizitor-test.js` (tel, PC, paralajmërimi, Grupi, asnjë shkrim në cloud).
0000000. **KONTROLLI I PLOTË ME RISHIKIM TË KODIT (v216 = 1.22.2, Worker 162)**: rishikim skedar për skedar (web, Worker,
   tel/, ora/, CSS, workflows) dhe rregullimet. **Përbashkëta**: `pergatitFoton` me `Math.floor` (iOS refuzonte kanavacën 1 piksel
   mbi kufirin); `dataNgaQeliza`: zeroja që Excel-i e heq kthehet vetëm te x.1 → x.10 ("12.10" = 12 tetor, jo janar) dhe x.20y → x.20y0
   (muaji.viti); "12.5", "15.3", "5.2026" lexohen si më parë; kolona
   "Furnitori" njihet; `ditetParaTekst` ("para 5 ditësh", "para 1 dite"); `riemertoFurnizuesin` njëson hapësirat; kujtesa:
   `indeksiIFurnizuesve` një herë për veprim (bashkimi me grupin/`mesoShume` ishin O(rreshta × hyrje), sekonda në PDA);
   `fshijFurnizuesin` harron produktin pa emër; `afatetNgaPlani` me hartë (jo n²); `xlsx` emri i fletës pa apostrof në skaje pas
   shkurtimit, `DecompressionStream('deflate-raw')` i pambështetur → 'pa-dekompresim'. `njoftimet.js`: një lidhje IndexedDB,
   `tx.onabort` (memoria plot ngecte zinxhirin), `pastro()` pas daljes nga llogaria (index: `stoku-auth-ndryshoi`). `sw.js`:
   navigimi vetëm për /, /index.html, /pc, /pc.html (android.html zinte vendin e index.html në cache); instalimi paralel;
   `notificationclick` e njeh dritaren e PC-së edhe nga "#/". `ruajtja.js`: kryesori s'rishkruhet kur ndryshon vetëm `koha`
   (`kryesoriKanonik`); mënyra e vjetër (pa pjesë) vetëm kur kryesori lexohet e p0 jo (`rregullaTeVjetra`). **ekipa.js**:
   `fshijAnetaresine` (largimi/heqja nga grupi "ekipa" heq edhe `ekipa_anetaret` në një batch); nënshkrimi i publikimit përfshin
   grupin (+ ripublikim pas ndryshimit të grupit); "U krye"/vendimi për heqjen kalojnë nga radha (`shtoNeRadhe` me
   `{id, perditeso}` = `batch.update`, s'rikrijon njoftimin e fshirë), s'ngecin pa internet; `caktivizoPush`/`dil` me afat (8 s/5 s); dalja pa internet lë `stoku:orari:pastro` → `pastroOrarinEJetim`
   në hyrjen tjetër (Worker: `pastroPajisjen`, me `edheTimin` kur kjo llogari s'ka orar këtu); `provoGrupinEVjeter` një herë njëkohësisht; `ndryshoRolin`/`vendosLejen` me
   `update` (s'rikrijojnë anëtarin e hequr); `fshijLlogarine` fshin edhe ftesat e emrit; `shenoTeLexuara` toleron njoftimet e
   fshira. **Worker 162** (duhet ngjitur te Cloudflare): gabimet e papritura → JSON me CORS (`kv-limit`); freskia sipas
   `createTime` të Firestore-it (jo ora e pajisjes); më së shumti 36 pajisje për push (kufiri 50 kërkesa); Cron-i: dita shënohet
   vetëm pas suksesit/asgjë/404-410, deri në 3 prova; `/orari` (pas kontrollit të të dhënave) heq oraret e llogarive të tjera për të njëjtën pajisje dhe
   s'e rishkruan indeksin pa ndryshim; `/ora/hiq` pranon `ids`; `ora-ka:{uid}` = lista e orëve të lidhura (JSON), `/ora/shkeput`
   heq vetëm orën e vet (`ora-hequr` mbetet për telefonin; vlera e vjetër "1" mbetet); formatuesit e zonave kohore ruhen (vetëm
   të vlefshmit, ≤ 300). Aplikacioni pret ende 161 (s'del paralajmërim); veçoritë e reja punojnë pasi të ngjitet 162. **Telefoni**: seanca
   e kamerës (`seancaKamere`): mbyllja gjatë nisjes e ndal rrjedhën që vjen më vonë; `ruajBaze`/`ruajAfatet` sinkronizojnë edhe
   kur localStorage është plot; Kolegët: rindërtimi pritet gjatë shkrimit dhe tekstet rikthehen (`ekTeShkruarat`); sasia ≤ 6
   shifra (dialogu + +/-); numërimi +/- s'ndodh kur kamera është për afatin; "Mbrapa" mbyll dialogun e sipërm (`__rendiDialogeve`);
   `oraEZgjedhur` me try; produkti në folder të fshirë → mesazh, jo "null::"; afati i fshirë ndërkohë → ruhet si i ri; skanimi
   me dritare të hapur e zbraz fushën; leximi me AI me numër seance; dëgjuesi i cloud-it rinis pas gabimit (15 s → 5 min);
   ndërrimi i ditës rivizaton afatet/kryefaqen/Grupin; `stoku-leja-ndryshoi` → `renderLista`; "Rikthe nga cloud" dallon gabimin nga
   cloud-i bosh; Z-A me produktet pa emër në fund; flluska e rolit mbyllet me prekjen e dytë; shënimet e fshirjeve me shumicë
   ruhen një herë; kryefaqja s'vizatohet brenda folderit; fshirja e llogarisë nga administratori çaktivizon njoftimin ditor.
   **Kompjuteri**: leximi me AI me numër seance (s'mbishkruan fletën e telefonit); "Zhbëj" prek vetëm folderat e vetë veprimit;
   Enter te filtri zbaton filtrin e pritur; sasia ≤ 6 shifra; kutiza e rreshtit (pa `preventDefault`); Ctrl+E/I te Afatet =
   eksporti/importi i afateve, te Grupi asgjë; ankora e Shift-it me çelës; `hashIDekoduar`/`pamjaNgaHash` (një "%" s'e ndal
   faqen, "chat"/"stoku" → Pulti, adresa korrigjohet); shkurtoret me një shkronjë pas 45 ms (`veproPasPak`); importi njëson
   emrat e folderave pa dallim shkronjash; kërkimi global rihapet vetëm me fokus; `normalizo` te Grupi/Cilësimet; pas
   sinkronizimit s'rishkruhet krejt dyqani; dëgjuesi rinis pas gabimit; çdo minutë vetëm qelizat e kohës te tabela.
   **Android (tel/)**: `restoreState` null → `loadUrl`; historia pastrohet pas ngarkimeve të aplikacionit (njoftimi, "Provo
   sërish" me `#stoku-riprovo`); `onRenderProcessGone` → WebView e re (`recreate`); WebView `destroy` në `onDestroy`;
   përditësimi: pas dështimit riprovohet pas 30 min (jo 6 orë, as në çdo rikthim), `isDestroyed`, APK-ja në pritje te prefs
   bashkë me numrin e versionit (e vjetëruara fshihet), "Po kontrollohet…" kur një kontroll është në rrugë. **Ora**: `Api.hiq` hedh gabim kur serveri s'e
   ruajti; `hiqShume` (një kërkesë, rezervë 1.1 s njëra pas tjetrës me Worker-in e vjetër); "Zhbëj" pret heqjen (`join`);
   `CancellationException` s'kapet si gabim; `javaN` zbret; "Mbrapa" nga kolegët kthehet te produkti; çelësat e listës unikë;
   tile/komplikacioni me afate të shkurtra dhe kopje të freskët (< 3 min);
   lista e ndryshuar në orë ruhet si kopje (`ruajListen`); `allowBackup=false`; etiketa e komplikacionit.
   **CSS**: rregulli ≤ 360px pas bazës; ikonat e folderave pa `opacity .85` në temën e errët; "Fshi" i shiritit të zgjedhjes
   lexohet në temën e errët (PC). **Workflows**: `!tel/**/*.md`, `!ora/**/*.md`; ndërtimi me `contents: read`, Release-i në punë
   më vete (vetëm main). **Mbetur (s'u ndryshuan, kërkojnë vendim)**: çelësat e nënshkrimit të APK-ve janë në repo publik
   (`tel/stoku-tel.jks`, `ora/stoku-ora.jks` + fjalëkalimet te build.gradle.kts): duhen kaluar te GitHub Secrets dhe ndërruar
   (instalim i ri një herë); action-at e GitHub me SHA; `fshira` brenda kryesorit (kufiri 1 MB pas shumë fshirjeve);
   rritja e `n` rishpërndan pjesët; transaksioni lexon krejt pjesët; indeksi i KV-së (`orari-indeksi`) me shkrime njëkohësisht;
   rrëshqitja djathtas te ora mbyll aplikacionin nga ekranet e brendshme (do `SwipeToDismissBox`, kërkon provë në orë).
   Testet: v216-njesi.js (22), v216-test.js (19), wp/v216-prova.mjs (21). U kontrollua edhe vetë ndryshimi me rishikim kodi.
0000000. **RREGULLI I FTESËS (rregullat v216, pa ndryshim në aplikacion)**: te `grupet/{g}/anetaret/{u}` (create, roli
   'anetar' me ftesë) u shtua `&& !existsAfter(/databases/$(database)/documents/ftesat/$(g + '_' + emriIm()))`: ftesa duhet të
   fshihet në të njëjtin batch me hyrjen, që një ftesë e vjetër të mos përdoret dy herë (p.sh. pasi pronari e heq kolegun) nga
   një klient i modifikuar. Aplikacioni e bën këtë që nga v164 (`pranoFtesen`: `b.set(anetaret) + b.delete(ftesat)`), pra
   krejt versionet punojnë njësoj; migrimi i grupit "ekipa" (dega `g == 'ekipa'`) s'preket. Mock-u `fs-server.js` e ndjek me
   `!pas('ftesat/…')`. Testi: ftesa-test.js (6; pa rregullin dështojnë 3). **Vendosja: rregullat e reja te Firebase.**
0000000. **KONTROLLI I PLOTË: DREJTSHKRIMI + BUGS (v215 = 1.22.1)**: (1) Drejtshkrimi/gramatika në krejt tekstet (web, tel/,
   ora/): "Fshi" (jo "Fshij") te butonat, "furnizues" (jo "furnitor"), njëjës/shumës me `nrEmer(n, nje, shume)` (index.html pas
   FJALORI-t; pc.html pas `produkteTekst`, me `num`), Kotlin-i i orës ("1 e skaduar", "1 koleg", "1 ka skaduar"), tekste të
   vjetra të chat-it u hoqën nga Njoftimet. (2) Bugs: telefoni `ruajAfatin` krahasonte furnizuesin me `afatNeDialog.furnizuesi`
   (`afatNeDialog` është id-ja) → çdo ruajtje e një afati të vjetër e kthente në pritje një furnizues të fshirë; tash merret nga
   vetë afati (si te PC `afPara`). `kujtesa.mesoShume` (mbishkruaj): rreshti pa barkod me furnizues → `regjistroIRi` (importet e
   afateve pa barkod); `plotëso` jo. `shkruaj()` i kujtesës: kur kalon 20 000, s'hiqen kurrë çelësat "furnizuesi …" (kanë kohën 1,
   ishin të parët që hiqeshin). Datat e shpejta "1/3 muaj" (telefoni `dataEShpejte`): 31.01 → 28.02 (jo 03.03). Sinkronizimi (tel
   `kryeSinkronizimin`, PC `sink.duke`): try/catch rreth `bashkoDheRuaj`, që një gabim i papritur s'e ngec "Duke sinkronizuar…".
   `konfirmo()` (tel + PC): pyetja e mëparshme e pa përgjigjur merr `false`. Telefoni: pas ri-identifikimit toast-i sipas veprimit
   (emri / fjalëkalimi); "Njoftimi ditor" pa `Notification` (Safari jo i instaluar) jep mesazh, jo ReferenceError. PC: shkronjat e
   një skanimi USB (≥ 2 shenja brenda 60 ms) s'janë shkurtore ("N" hapte "Produkt i ri" në mes të barkodit); "Rikthe nga cloud"
   kalon nga `pastroFolderat/Produktet/Afatet`; zvarritja e folderit kontrollon që të dy ekzistojnë. Ora (Wear OS): `Rikthimi.perpara`
   (onResume/onPause): ekrani i lidhjes s'pyet serverin dhe s'krijon kode të reja kur ekrani është fikur (më parë: kod i ri çdo 15 s
   + kërkesë çdo 3 s pa fund, harxhonte baterinë dhe kufirin ditor të shkrimeve të KV-së). Testet: v215-njesi.js, v215-test.js (A-E).
   Pa ndryshime në Firebase/Worker (rregulli i ftesës u shtua pas, te "rregullat v216").
0000000. **FURNIZUESIT E RINJ RUHEN MË VETE + KONTROLLI EDHE PËR ADMINISTRATORIN (v214 = 1.22.0)**: problemi: furnizuesi i
   ri i një kolegu dilte te "Furnizuesit e rinj" vetëm nga produktet e tij në pritje; kur administratori i fshinte ato, zhdukej.
   Tash (afatet.js, kujtesa): `regjistroIRi` (nga `mesoNje`, `vendos`, `regjistroFurnizuesinERi`) i jep çdo furnizuesi të ri
   (të panjohur pa dallim shkronjash) hyrjen e vet "furnizuesi X" NË PRITJE: i kolegut `{e, k, n}`, i administratorit
   `{e, k, s:1, r:1, n}`. `eshteNePritje(x)` = `!x && (s ? r : n)`; fusha e re `r` ("rishiko") ruhet në `hyrjaEPastruar` dhe
   shkon te grupi (`hyrjePerGrup` me `r: 0/1`). Produkti i ri (ose me emër/furnizues të ndryshuar) i administratorit merr `r`
   (pret kontrollin); një i njohur me të njëjtin emër (p.sh. vetëm sasia te stoku) s'kalon në pritje. "Ruaj" te Cilësimet
   (`vendos`, `regjistroFurnizuesit(.., true)`, riemërtimi) e heq `r`. Sfondi (`regjistroFurnizuesit` pa detyro, koha 1) ruan si të
   kontrolluar vetëm emrat pa asnjë hyrje (të vjetrit). Migrimi: `siguroFurnizuesitNePritje` (në `bashko`) krijon hyrjen në pritje
   për produktet në pritje pa të (përveç kur furnizuesi u fshi pas produktit). Sinkronizimi: për çelësat e furnizuesve, "i fshirë"
   kundër "në pritje" fiton më i riu (`hyrjaFiton(r, l, b)`), që një i fshirë del sërish në pritje kur dikush e shkruan sërish.
   `listaEFurnizuesve`: hyrja më vete vendos gjendjen (e kontrolluar / në pritje). Lista publike (`publikoFurnizuesit`) pa ata në
   pritje. Aktiviteti (ekipa.js `tekstiNgjarjes`): "Ti e fshive/e hoqe/e ktheve" (`FJALA_E_VEPRIMIT_TI`), "e hoqe ti",
   "e kishe hequr ti", "me kërkesën tënde". Testet: furn-pritje-test.js (i ri); u përditësuan kujtesa-njesi, kujtesa-test,
   furn-ruaj-test, stok-furn-test (sjellja e re: të rejat e administratorit presin kontrollin).
0000000. **PC: ANËSORJA ME TRI PLLAKA (v213 = 1.21.0)**: akordioni (Stoku/Afatet/Grupi me shigjeta) u zëvendësua me
   `.sbp-pllakat`: tri butona `role="tab"` me id-të e vjetra `btnAkordStoku/Afatet/Ekipi` (ikonë, emër, `#pllStokuNen` = numri i
   produkteve, `#pllAfatetNen` = "N skaduar" (kuqe) / "N afër" (verdhë) / numri i afateve, `#pllEkipiNen` = teksti i
   `#ekNavOnline` ose "Pa grup"; shenjat `#stokTabFleta`, `#afPllFleta` (kopje e `#afTabFleta`), `#ekAkordShenja` në qoshe, pa ikonë).
   Poshtë: `.sbp-moduli` (`#akordStokuTrupi`, `#akordAfatetTrupi`, `#akordEkipiTrupi`), vetëm ai i pamjes aktuale pa `hidden`
   (`vendosPllakat()` nga `renderAnesoren`; `rifreskoPllakat()` edhe nga `renderAfatetAnesore` dhe `ekShenjat`). Klikimi: te pllaka
   tjetër të çon te faqja e fundit e saj (Stoku: `faqjaEFunditEStokut`, folder/të gjitha/përmbledhja; Afatet: filtri i fundit;
   Grupi: nënfaqja e fundit); te pllaka aktive: te faqja kryesore (Përmbledhja / "Afatet e produkteve" / Përmbledhja e grupit).
   Rreshtat e menysë kanë sërish ikona (`.sbp-moduli .nav-rresht > svg`), "FOLDERAT" si titull i vogël. CSS-ja e akordionit u
   hoq (pc.html + stoku-pc.css). Telefoni s'ndryshon. Testi: pllakat-test.js (zëvendëson anesorja-v117.js dhe akord-mbyll.js).
0000000. **FURNITORI TE PRODUKTET E STOKUT + RENDITJA E RE (v212 = 1.20.0)**: produkti i stokut ka fushën opsionale
   `furnizuesi` (mungon kur s'ka; s'ruhet asnjëherë si varg bosh). Dialogu i produktit: PC `#prFurnizuesi` (datalist
   `afdFurnizuesit`), telefoni `#dlgFurnizuesi` (datalist `afFurnizuesit`, fshihet me `paEmer`); produkt i ri: nga kujtesa/afatet,
   përndryshe bosh; fusha e zbrazur te një produkt ekzistues e heq. Ruhet edhe kur zhvendoset në folder tjetër (tel + PC). Importi
   Excel/CSV në PC: `#imKolFurnizuesi` (hamendësohet nga titulli); me "shto"/"kalo" mbetet ai i produktit, me "zëvendëso" fiton i
   skedarit. Eksportet Excel (PC `fletaFolderi`/`fletaMeFolder`, telefoni `StokuXlsx.build`, `fletetEStokut` e ekipës): kolona
   "Furnizuesi" pas "Sasia"; PDF-raporti e shton kolonën vetëm kur të paktën një produkt ka furnitor. Lista (tel) dhe tabela (PC,
   `.k-furn`) e tregojnë; kërkimi e gjen. Renditja te Cilësimet → Stoku: `AF.renditSipasRuajtjes` (afatet.js), të ruajturat nga
   administratori në krye sipas kohës (furnizuesit: `koha` e regjistrit, 1 = në sfond = e panjohur; produktet: hyrjet `s` jo
   automatike), të tjerat pas tyre sipas alfabetit. `regjistroFurnizuesinEAdminit`: furnitori i ri te një afat pa barkod
   regjistrohet me kohën e tanishme (vetëm kur ndryshon te afati). Testi: stok-furn-test.js.
0000000. **FURNIZUESIT SI SUGJERIM PËR KREJT + FSHIRJA E NJOFTIMEVE (v211 = 1.19.4)**: `furnizuesitPerSugjerim()` (tel + PC)
   bashkon pa dublikata (pa dallim shkronjash) afatet e veta, furnizuesit e miratuar të kujtesës (grupi) dhe listën publike të
   administratorit `publike/furnizuesit` (cache `stoku:furnizuesit:publike`, lexohet në hyrje dhe më së shumti çdo 30 min). Kjo
   mbush datalist-at e "Furnitori"; shfletuesi i filtron sipas shkronjave. Administratori e publikon listën (`publikoFurnizuesit`,
   3 s pas `ruajFurnizuesitEMiratuar`, vetëm kur ndryshon). KËRKON RREGULLAT E REJA (blloku `match /publike/furnizuesit` më
   poshtë); pa to leximi dështon në heshtje dhe mbeten vetëm afatet e veta + grupi. Njoftimet: ✕ për rresht dhe "Fshiji të
   gjitha" (`ekK.fshijNjoftimet(ids)`, batch delete te `perdoruesit/{uid}/njoftimet`; rregullat ekzistuese e lejojnë). Testi:
   furn-sugjerim-test.js.
0000000. **PC: TEKSTET E FLETËVE NGA TELEFONI (v210 = 1.19.3)**: njoftimi në hapje "Ke 1 fletë … që pret kontrollin" /
   "Ke N fleta … që presin kontrollin"; rreshti i fletës "1 rresht pret kontrollin" / "N rreshta presin kontrollin"; pas "Anulo"
   te një fletë stoku: "E gjen te "Përmbledhja"" (jo "Afatet e produkteve"). Testet: fleta-numri-test.js, fleta-pritje-test.js.
0000000. **IMPORTET NË KONTROLL + "FSHIJE" (v209 = 1.19.2)**: dy rrugë importi s'e shënonin autorin te kujtesa (produktet
   mësoheshin vetëm në sfond si "automatike", pra dilnin direkt te lista): importi i afateve nga Excel në telefon (`aiBtn`) dhe
   importi i stokut nga Excel/CSV në PC (`imBtn`). Tash thërrasin `mesoShume(..., 'mbishkruaj')` si importet nga foto: te
   kolegët presin kontrollin, te administratori ruhen si të kontrolluara. `ruajFurnizuesitEMiratuar` ruan vetëm furnizuesit e
   afateve/stokut të administratorit dhe të produkteve me `s` (jo ata që Stoku i mësoi vetë nga afatet e kolegëve, që të
   rinjtë të presin kontrollin). Butoni "Harroje" te Produktet (tel + PC) quhet "Fshije". Testi: import-pritje-test.js.
0000000. **PC: FOLDER I RI TE IMPORTI I FLETËS (v208 = 1.19.1)**: `#lxFolderKuti` (`.lexim-folderi`): titulli dhe zgjedhja në një
   rresht, zgjedhja 260px. Opsioni "+ Folder i ri…" (`LX_FOLDER_RI`) hap `dlgFolder` (z-index 52, mbi `dlgLexim`) me
   `hapFolderIRi(pasKrijimit)`: folderi i ri zgjidhet te importi pa u hapur faqja e tij; me "Anulo" mbetet folderi i mëparshëm.
   `dialogISiperm` merr parasysh z-index (Esc mbyll dritaren e sipërme). Pa folder: "Zgjidh folderin". Testi: lx-folder-test.js.
0000000. **FURNIZUESIT E RUAJTUR MË VETE (v207 = 1.19.0)**: kujtesa ka edhe hyrje furnizuesish me çelës `"furnizuesi " + emri`
   (me hapësirë: s'përzihen me barkodet, versionet e vjetra i injorojnë; sinkronizohen te `grupet/{g}/kujtesa` si produktet).
   Vetëm administratori i ruan: me çdo ruajtje të tij me furnizues, kur e miraton/riemërton një furnizues, dhe automatikisht
   (`ruajFurnizuesitEMiratuar`, në sfond, me kohën 1 që s'mund ta mundë një fshirje) krejt furnizuesit e miratuar.
   `listaEFurnizuesve(..., regjistri)`: të ruajturit dalin edhe pa produkte ("Pa produkte"); të fshirët (pa dallim shkronjash)
   s'dalin më, përveç kur një koleg e shkruan sërish (pret kontrollin). `fshijFurnizuesin`: shënim i fshirë `{x,s}` + produktet
   mbeten pa furnizues (afatet s'preken). Riemërtimi fshin të vjetrin dhe ruan të riun. UI: "Fshije" te forma e furnizuesit
   (tel + PC), "Ruaj" për furnizuesit e rinj (PC me një klik; tel me formën pa ndryshim emri). Testi: furn-ruaj-test.js,
   kujtesa-njesi +12. Pa ndryshime në Firebase.
0000000. **"HARROJE" QË S'KTHEHET (v206 = 1.18.5)**: shkaku: shënimi "i harruar" (`{x:1}`) kishte klasën 1, ndërsa hyrja e
   administratorit (`s`) klasën 2, kështu që `hyrjaFiton` mbante versionin e vjetër të administratorit: pajisjet e tjera s'e
   pranonin harrimin dhe ia kthenin grupit produktin. Tash `fshij` / `vendos` bosh nga administratori ruajnë `{x:1, s:1}`
   (klasa 2, fiton më i riu); `hyrjaEPastruar` dhe `hyrjePerGrup` e ruajnë `s` te të harruarat; kolegët s'e rikthejnë një
   produkt të harruar nga administratori (`meso` refuzon mbi `x+s`). Furnizuesit (riemërtimi) ishin në rregull: u provua
   me dy pajisje. Testi: harro-sync-test.js (PC + telefon i administratorit + koleg), kujtesa-njesi +10.
0000000. **FURNIZUESIT E GRUPIT + FURNIZUESIT E RINJ (v205 = 1.18.4)**: `listaEFurnizuesve(afatet, produktet, kujtesa)` merr
   edhe `K.lista()`: furnizuesit e produkteve të grupit dalin te të gjithë (produkte = barkode të ndryshme stoku + kujtesa).
   `nePritje` kur furnizuesi del vetëm te produktet në pritje të kolegëve (`nga` = autorët) → tel nënfaqja `furnPritje`
   (rreshti `#stFurnPritje`), PC karta `#opsFurnPritjeSeksion`. Administratori mund ta riemërtojë (edhe bashkim); kalon te
   Furnizuesit kur ruhen produktet e tij. Rregullim: "Ruaj" me një klik te Produktet e reja (PC) merr gjendjen e tanishme
   (`KJ().merr`), dhe pas riemërtimit të furnizuesit rifreskohen edhe produktet. Pa ndryshime në Firebase.
0000000. **PC: BUTONI I DALJES TE ANËSORJA (v204 = 1.18.3)**: `#sbpDil` te `.sbp-account` (kolona 2, mbi të dy rreshtat),
   vetëm ikonë; teksti "Dil nga llogaria" del me `::after` (`data-tip`) kur mausi qëndron mbi të. Thërret `dil()` (pyet para
   daljes). Fshihet pa llogari. Nën 1180px karta bëhet pak më kompakte që statusi i sinkronizimit të mos pritet.
   stoku-pc.css v26. Testi: dil-pc.js.
0000000. **"SHFAQ EDHE …" TE PRODUKTET (v203 = 1.18.2)**: listat e kujtesës (tel 100, PC 150 në fillim) kanë në fund butonin
   `butoniMeShume` që shton edhe aq (`kujSaShfaqen`, `pritjeSaShfaqen`; kthehen në fillim kur hapet faqja ose ndryshon
   kërkimi). `rifreskoKujtesen` ruan pozicionin e scroll-it (tel `.opsione-trup`, PC listat + `.ops-djathtas`) dhe thërret
   `vizatoKujtesen`. css stoku v36, stoku-pc v25. Testi: meshume-test.js.
0000000. **TEL: STOKU ME NËNFAQE (v202 = 1.18.1)**: te Cilësimet → Stoku (tel) mbetet vetëm Renditja + rreshtat
   `#stokuHyrjet` (`data-nenfaqe`: furnizuesit, pritje, produktet; numrat te `rifreskoHyrjetEStokut`, "Produktet e reja"
   fshihet kur s'ka). Secili hap `.opsione-faqe` më vete (`faqjaEOpsioneve`, `PRINDI_I_FAQES`, `TITULLI_I_NENFAQES`); "←" dhe
   "mbrapa" i Android-it (`niveletEHapura` +1, `mbyllShtresenMeTeFundit`) kthehen te Stoku. Ndryshimet nga grupi / llogaria:
   `rifreskoStokunNeCilesime` (vetëm faqja që shihet). PC s'ndryshon. css/stoku.css v35.
0000000. **PRODUKTET E REJA NË PRITJE (v201 = 1.18.0)**: kujtesa: hyrja është "në pritje" kur ka autor (`n`) dhe s'është e
   administratorit (`!s`) (`eshteNePritje`, `lista()[].nePritje`, `numriNePritje()`). Autori ruhet vetëm kur dikush e shkruan
   produktin për herë të parë ose e ndryshon (i njëjti emër/furnizues s'e kalon në pritje); riemërtimi i furnizuesit nga
   administratori s'e miraton hyrjen në pritje. Cilësimet → Stoku: seksioni i ri "Produktet e reja" (tel `#kujPritjeSeksion`,
   PC karta `#opsKujPritjeSeksion`, e palosshme) para Produkteve; fshihet kur s'ka asgjë. Administratori: "Ndrysho" / "Ruaj"
   (PC edhe me një klik) → `vendos` → s=1 → kalon te Produktet. Të tjerët e shohin vetëm për t'u parë. Menyja: tel
   `tabListaStatus`, PC `opsStokuNen` tregojnë "N produkte të reja për kontroll" (vetëm administratori). Plotësimi gjatë
   skanimit s'ndryshon (edhe ato në pritje plotësojnë). Rregullat e Firebase s'ndryshojnë. css stoku v34, stoku-pc v24.
0000000. **PC: KARTAT E PALOSSHME + X JASHTË (v200 = 1.17.3)**: te Cilësimet → Stoku (PC) kartat Furnizuesit dhe Produktet
   kanë klasën `mbyllur` (lista + kërkimi te `.ops-furn-trup` fshihen), hapen me klikim te `.ops-furn-krye` / `.ops-palos`
   (`palosKarten`, aria-expanded) dhe mbyllen sërish sa herë hapet skeda (`zgjidhSkeden('stoku')`). Numri te `opsFurnNumri` /
   `opsKujNumri`. X-i (`.ops-mbyll`) u zhvendos nga `.ops-djathtas` (që lëviz) te `.ops-dlg` (`overflow: visible`, rrumbullakimi
   te `.opsione-trup`): djathtas jashtë dritares; nën 1100px mbi dritare; nën 1100px dhe 720px lartësi brenda, në cep.
   stoku-pc.css v23. Testi: palos-pc.js (5 madhësi/tema, edhe "E madhe").
0000000. **CILËSIMET → STOKU PËR TË GJITHË (v199 = 1.17.2)**: kategoria Stoku (tel `#tabLista`, PC skeda `stoku`) del
   sërish për këdo; u hoq `rifreskoQasjenEStokut`. Renditja fillestare e ndryshon secili. Furnizuesit dhe Produktet shfaqen
   për këdo, por te jo-administratori rreshtat janë vetëm për t'u parë (tel `div` pa laps, PC pa butonin "Ndrysho"), teksti
   shpjegues ndryshon sipas rolit (`furnIntro`/`kujtesaIntro`, PC `opsFurnHint`/`opsKujHint`), dhe ruajtja/harrimi kontrollojnë
   sërish `eshteAdminiIStokut()`. Te `stoku-auth-ndryshoi` listat rifreskohen nëse faqja është hapur. css/stoku.css v33.
0000000. **KUJTESA: VETËM ADMINISTRATORI E RREGULLON (v198 = 1.17.1)**: Cilësimet → Stoku (tel `#tabLista`, PC skeda `stoku`)
   vetëm për `eshteAdminiIStokut()` (mendurberisha): `rifreskoQasjenEStokut` + mbrojtje te `aktivizoTabin` / `zgjidhSkeden`.
   Kujtesa: fusha e re `s` (nga administratori) dhe `n` (kush e shtoi); `K.vendosAutorin(emri, admin)` thirret nga `KJ()` te
   faqet. Klasat: s (2) > përdoruesi / e harruar (1) > automatike (0). Ruajtja e një kolegu s'e mbishkruan hyrjen e
   administratorit (afati i kolegut ruhet me emrin e tij, kujtesa jo). Produktet e reja të kolegëve dalin te lista "nga {emri}".
   Kujtesa s'fshihet më me grupin (`kol` pa 'kujtesa') dhe kopja e pajisjes s'pastrohet kur ndërrohet grupi. Rregullat e
   Firebase s'ndryshojnë (s/n janë brenda map-it p). Testet: kujtesa-njesi.js (+10), kujtesa-grupi-test.js (16: agim tel +
   mendurberisha PC), kujtesa-test.js (si administrator).
0000000. **KUJTESA E GRUPIT (v197 = 1.17.0, rregullat v197)**: kujtesa e produkteve sinkronizohet me
   `grupet/{g}/kujtesa/{p0..p9,px}` (sipas shifrës së fundit të barkodit; `{ p: { barkodi: {e,f,k,a,m,x} }, ndryshuarSe }`).
   ekipa.js: `degjoKujtesen` (onSnapshot i koleksionit) → `K.bashko(remote)`; ndryshimet lokale (`K.degjo`) → `pritje` → pas 2 s
   `ruajKujtesen` (setDoc merge për çdo pjesë të prekur; hyrjet me krejt fushat a/m/x 0|1, që bashkimi i thellë i Firestore-it
   të mos lërë mbetje). Hera e parë në grup: `K.perDergim(remote)` (çka di pajisja më mirë). Rregulli i fituesit (`hyrjaFiton`):
   hyrja e përdoruesit (pa `a`) mbi atë automatike; e njëjta klasë → më e reja. 'plotëso' s'prek më hyrjet e përdoruesit (vetëm
   të rejat ose automatiket). Ndërrimi i grupit (`stoku:kujtesa:grupi`) e pastron kopjen e pajisjes. Fshirja e grupit fshin edhe
   `kujtesa`. Faqet: `thirr('kujtesa')` rifreskon vetëm listën Produktet nëse është hapur. Rregulli i ri te `grupet/{g}`:
   `match /kujtesa/{pjesa}` (lexim/shkrim anëtarët, `pjesa` p0-9/px, vetëm fushat p + ndryshuarSe). Mock-u fs-server: merge i
   thellë (si Firestore) + rregulli. Testet: kujtesa-njesi.js (+9), kujtesa-grupi-test.js (11, agim tel + besa PC).
   **Vendosja: rregullat e reja te Firebase** (pa to, kujtesa mbetet vetëm në pajisje, pa gabime).
0000000. **KUJTESA E PRODUKTEVE (v196 = 1.16.0)**: barkodi → { emri, furnizuesi } vetëm në pajisje (localStorage
   `stoku:kujtesa:v1`, JO Firebase/Cloudflare), `AF.kujtesa()` / `AF.krijoKujtesen(ruajtja)` te afatet.js. Hyrja `{e, f, k, m}`
   (m = ndryshuar me dorë) ose `{x:1, k}` = harruar ("Harroje"); maks 20000 (hiqen më të vjetrat). Mësimi: `meso(..., 'mbishkruaj')`
   kur përdoruesi ruan afatin / produktin / leximin me foto / importin e stokut; `mesoShume(..., 'plotëso')` në sfond
   (`planifikoMesimin`, 1,5 s pas çdo ruajtjeje dhe në hapje) nga afatet (më të rejat të parat), stoku dhe `ekK.anetaretMeAfate()`
   (kolegët). 'plotëso' s'prek hyrjet me dorë/të harruara. Kërkimi: `emriNgaProduktet`/`furnizuesiNgaAfatet` (tel) dhe
   `emriNgaBarkodi`/`furnizuesiNgaBarkodi` (PC) pyesin kujtesën të parën; Stoku → produkt i ri merr emrin (fokusi te sasia).
   Riemërtimi i furnizuesit (admin) ndryshon edhe kujtesën. Cilësimet → Stoku → "Produktet" (për të gjithë, jo vetëm admin):
   kërkim, ndrysho (emri + furnitori), Harroje. porta.js: çelësi hiqet kur në pajisje hyn një llogari tjetër.
   Bug i vjetër i rregulluar: ruajtja e produktit (tel `ruajProduktin`, PC `ruajProduktin`) e rishkruante objektin dhe humbte
   `furnizuesi`; tash `Object.assign`. Testet: kujtesa-njesi.js (19), kujtesa-test.js (17, tel + PC).
0000000. **NJOFTIMET E GRUPIT ME STOKU TË MBYLLUR (v195 = 1.15.0, Worker 161, rregullat v195)**: më parë vetëm kërkesat
   "Hiqe nga rafti" (feed → /kerkese) vinin si push; njoftimet personale (`perdoruesit/{uid}/njoftimet`: `hequr` që pret
   miratimin, `heqje-pranuar`/`heqje-refuzuar`, `admin-afat`, `lajmerim`) dilnin vetëm kur hapej aplikacioni (dëgjuesi i
   Firestore-it). Tash: ekipa.js `dergoOp` → pas shkrimit të njoftimit `njoftoPushNjoftim(id, per, grupi)` → Worker
   `POST /njoftim {id, per, grupi}`: e lexon dokumentin ME TOKENIN E DËRGUESIT (rregulli i ri `allow get` kur
   `resource.data.uid == request.auth.uid`), kontrollon uid/grupi/freskinë (< 3 min) dhe që s'është `kerkese-*`, ndërton tekstin
   (`tekstiINjoftimit`, i njëjti me `tekstiNjoftimit`) dhe e dërgon vetëm te pajisjet e marrësit në `grupet/{g}/push` (vetëm
   anëtarë të tanishëm). Tag-u `ek-nj-{id}` = ai i njoftimit lokal, ndaj s'dyfishohet. `kontrolloServerin` ruan `versioni`
   (`stoku:push:versioni`); `pushPerNjoftimet()` (push aktiv + Worker ≥ 161) → njoftimi lokal në sfond lihet (`vetemNePerpara`).
   VERSIONI_WORKER 161 (Cilësimet → Njoftimet: "ngjite kodin e ri… që të vijnë edhe njoftimet e Grupit"). sw.js: veprimi
   "Hap njoftimet" (jo më "Hap chat-in"). Testet: wp/njoftim-prova.mjs (17), njoftim-push-test.js (5).
   **Vendosja (përdoruesi): 1) rregullat e reja te Firebase (blloku më poshtë, rreshti `allow get` te njoftimet), 2) Worker-i
   `worker/stoku-push.js` te Cloudflare.** Pa rregullat, /njoftim kthen 403 `rregullat` dhe njoftimet vijnë si më parë vetëm në hapje.
0000000. **ANËTARËT → KOLEGËT (v194 = 1.14.7)**: vetëm tekstet e dukshme te index.html dhe pc.html (skripti anetar-koleg.py:
   anëtar/anëtari/anëtarë/anëtarët/anëtarëve → koleg/kolegu/kolegë/kolegët/kolegëve; "je anëtari i fundit" → "je i fundit në grup";
   "mbetet anëtar i thjeshtë" → "mbetet koleg pa rol admini"). Identifikuesit (`anetaret`, `#/ekipa/anetaret`, Firestore
   `grupet/{g}/anetaret`) s'u prekën; kodi-krahaso: 0 ndryshime kodi. Ora, Android dhe Worker s'kishin tekst "anëtar" të dukshëm.
0000000. **TABELA E ANËTARËVE (v193 = 1.14.6, pc)**: v192 e bënte edhe `.tabela-mbajtese` overflow: visible kur hapej flluska, dhe
   kjo nxori jashtë kartës butonat e kolonës `.k-av`, që ishte e ngushtë (195px) për tre butona (~270px) që kur u shtua "Fshij"
   (ishin të prerë edhe pa flluskë: "Fshij" s'shihej). Tash: vetëm `td` merr `.me-flluske`; kornizat e tjera janë kufi (lart →
   poshtë → `anash`, djathtas ikonës). `#ekTabAnetaret .k-av` 300px (≤1366px: 262px + butona me padding 8px), `.k-leja` 60px
   pa "…"; te `.ek-anetar-qeliza` emri shkurtohet me "…" dhe ikonat mbeten `flex: none`. Provuar 1947/1366/1280/1180px + grup
   me një anëtar.
0000000. **FLLUSKA E ROLIT NË TABELË (v192 = 1.14.5, pc)**: flluska (fëmijë i `.ek-roli`) mbetej e prerë nga `td { overflow: hidden }`
   dhe `.tabela-mbajtese { overflow: hidden }`. Tash `ekTregoFlluskeRoli` u vë klasën `.me-flluske` (overflow: visible) paraardhësve
   me overflow hidden/clip sa kohë është e hapur (hiqet te `ekMbyllFlluske`); paraardhësit me auto/scroll mbeten kufi. Në tabelë s'del
   mbi `thead` (kalon poshtë ikonës). Qoshet e sipërme të `th` të rrumbullakuara (16px), që të mos dalin katrore.
0000000. **GRUPI PA BUTON MBRAPA (v191 = 1.14.4, tel)**: `#ekipiPrapa` fshihet gjithmonë te `vizatoEkipen` (më parë dilte te
   çdo pamje përveç Përmbledhjes). Navigimi bëhet me pllakat sipër; mbrapa i sistemit (popstate, klasa `ne-anetar`) kthen ende te
   Përmbledhja.
0000000. **KONTROLL I PLOTË I PROJEKTIT (v190 = 1.14.3)**: ESLint (no-undef, no-unused-vars etj.) mbi krejt JS-në + skriptet
   inline, zvarritësi (686 klikime tel+PC, e çelët/e errët: 0 gabime konsole), regresioni + testet e vjetra, leximi i Kotlin-it
   (tel/ora) dhe i Worker-it. Rregullime: " (ti)"/"ti" pas emrit u hoq (tel titulli i afateve të anëtarit, PC KPI "Online tani",
   kolona e pronarit te afatet e grupit); `cloudRiktheTani` tash e kontrollon `dukeRikthyerNgaCloud` (ishte vendosur por s'lexohej);
   kodi i vdekur: `vizatoChatin`, `ekPllakaEl`, `chatNisurSe`, `admin` i papërdorur; `#impRuaj`/`#lxRuaj` me tekst fillestar.
   Ora: tile-i shkruan "Pa lidhje · lista e DD.MM" kur `dita` e listës së ruajtur s'është sot. Testi wp/orari-prova kishte
   `iat` të biletës 2 ditë para kohës reale, ndërsa koha e testit është 6 tetor: pas 8 tetorit Worker-i e refuzonte (401).
   S'ishte bug i serverit; në test `iat` u bë 400 ditë më parë.
0000000. **IKONAT E ROLEVE VETËM TE ANËTARËT (v189 = 1.14.2)**: përdoruesi s'i do ikonat e vogla nën avatar (dukeshin keq).
   U hoqën nga "Online tani" (tel), pulti dhe kartat e Afateve (PC); mbeten vetëm te lista e Anëtarëve (tel `vizatoAnetaret`,
   PC tabela `#ekAnetaretTrup`). U hoq varianti `vogel` (`.ek-roli.vogel`, `.ek-rrip-rolet`) nga `ekIkonaRoli` dhe CSS.
0000000. **IKONAT E ROLEVE KUDO + KONTROLLI I PROJEKTIT (v188 = 1.14.1)**: `ekIkonaRoli(roli, krijo, njofto, vogel)`; ikonat e vogla
   (`.ek-roli.vogel`) nën avatar te "Online tani" (`.ek-rrip-rolet`, tel) dhe te anëtarët e pultit + kartat KPI (PC), pa " (ti)".
   Kontrolli: `releases?per_page=100` (tel/Perditesimi.kt, ora/Perditesimi.kt, android.html), se me shumë publikime `ora-v*`
   `tel-v*` dilte jashtë 40 të parave dhe përditësimi s'gjendej. ekipa.js: u hoq dëgjuesi `chatFundit` (chat-i u hoq në v182,
   ishte lexim i kotë + njoftim "Chat" që s'hapej). Tekstet e Grupit (tel: prania "sot 00:03", "Sipas anëtarëve", ftesat, leja e sasisë): `.kodi.ek-stat-nen` pa shkronjën mono.
0000000. **EKIPA → GRUPI, PA "PRONAR" (v187 = 1.14.0)**: përdoruesi do "Grupi" kudo. Vetëm tekstet u ndryshuan (tel, PC,
   ekipa.js, ora, kanali i njoftimeve në Android, teksti i push-it te Worker-i pa ndryshim versioni): ekipa→grupi, ekipën→grupin,
   ekipës→grupit, ekipë→grup, "Krijo grupin tënd", "Grupi yt", "Emri i grupit të ri", "e këtij grupi", "Secili grup".
   Roli: "pronar" → "admin i grupit" (Bëje admin / Hiqe si admin / Ti je admin i grupit); flluskat: "Admin i Grupit",
   "Administrator". Fallback-et e emrit (pronari i afatit) → "Kolegu/kolegut".
   - MOS i ndrysho: identifikuesit (`ekipa`, `ekK`, `ekGrupi*`, `#ekipa-`), çelësat `stoku:ekipa:*` (gjendja e ruajtur),
     id-ja e grupit të vjetër "ekipa" dhe emri i tij 'Ekipa' në migrim (të dhëna). U verifikua me kodi-krahaso: 0 ndryshime kodi.
0000000. **FLLUSKA BRENDA IKONËS + FADE TE FILTRAT (v186 = 1.13.4)**: flluska (fixed) dilte e zhvendosur te aplikacioni Android;
   tash është fëmijë i `.ek-roli` (position: absolute, bottom: 100% + 10px), `--zhvendosja` e mban brenda ekranit, poshtë kur s'ka vend
   nën kokë; mbyllet pas 5 s. `.af-filtrat`: klasat `fade-majtas/fade-djathtas` (scroll + ResizeObserver + MutationObserver) → mask-image.
0000000. **FLLUSKA E ROLIT + FILTRAT BRENDA VIJAVE (v185 = 1.13.3)**: `ekTregoFlluskeRoli` (tel + PC): `.ek-flluska` fixed mbi/nën
   ikonën, shigjeta te `--shigjeta-x`, mbyllet me prekje/scroll ose pas 3.5 s. `.sb .af-filtrat` pa margin negative (-20px):
   rreshtat e statusit/muajve rrëshqasin brenda gutter-it 20px.
0000000. **ROLET SI IKONA (v184 = 1.13.2)**: `ekIkonaRoli(roli, krijo, njofto)` (tel + PC): kurora (pronar, `--sb-near`) dhe mburoja
   (admin, `--sb-accent`), 22px, title/aria-label, prekja → toast me shpjegimin. Shenja "ti" u hoq kudo (edhe rripi Online tregon emrin).
0000000. **EKIPA: PA STOKUN, IKONA OFFLINE (v183 = 1.13.1)**: `#ekChipStoku` (tel) dhe `#ekSegStoku` (PC) gjithmonë të fshehur, pamja
   'stoku' → përmbledhja/pulti, edhe për adminin. `praniaIkone` offline: ikona e pajisjes (IK_TEL/IK_PC) + `.pk` gri në vend të IK_OFF
   (wifi e prerë); përdoruesi zgjodhi "Pajisja gri + pikë gri".
0000000. **EKIPA: PËRMBLEDHJA, PA CHAT, MENYJA E PALËVIZSHME (v182 = 1.13.0)**:
   - Chat-i u hoq nga UI (tel + PC): `#ekChatBtn`/`#navEkChat`/`ekAdminPastroChat` të fshehur, pamja 'chat' → përmbledhja,
     njoftimet me pamja 'chat' injorohen, s'ka pikë chat-i. Kodi i chat-it te ekipa.js mbeti (s'thirret nga UI).
   - Tel: `ekPamja` = permbledhja | afatet | aktiviteti | kalendari | anetaret | stoku; shtëpia = 'permbledhja'
     (`vizatoPermbledhjen`: 6 numra të prekshëm + kërko heqje + online + duhet hequr + këtë javë + aktiviteti i fundit (3)
     + `ekSeksionetEStatistikave`). 'statistika' u hoq; 'afatet' pa anëtar = krejt ekipa ("Afatet").
   - Menyja `#ekMenu` gjithmonë në kokë (u hoq `.ek-shtepi .ek-menu-kuti {display:none}` dhe `.ek-pult-pllakat` brenda
     listës, pa `scrollIntoView`), koka me min-height e njëjtë → menyja s'lëviz kur ndërron pamjen. css v25.
0000000. **EKIPA (TEL): PA HERO, MENYJA ME IKONA (v181 = 1.12.2)**: `vizatoPultin` s'e ka më `.ek-pult-hero`. `.ek-pllakat` (#ekMenu)
   dhe `.ek-pult-pllakat`: kuti 46px me SVG-në `.ek-pl-ik` (ishte e fshehur) + emri poshtë; aktiv = `--sb-accent`. css v24. Vetëm tel.
0000000. **NJOFTIMI I HEQJES PA FJALI SHTESË (v180 = 1.12.1)**: `tekstiNjoftimit` (hequr) s'ka më "Pranoje që të hiqet..." /
   "E pranove/E refuzove"; vendimi del vetëm te butonat (✓ E pranove / ✕ E refuzove).
0000000. **HEQJA NGA KOLEGU ME MIRATIM (v179 = 1.12.0, pa ndryshim rregullash)**: më parë "Unë e hoqa" te afati i kolegut e
   hiqte vetë te pronari (`zbatoHeqjet` nga dëgjuesi i njoftimeve). Tash:
   - Kolegu: i njëjti njoftim `hequr` + ngjarje `hequr` (me pronariUid). `mbivendosHeqjen` s'e shfaq më të hequr, por
     `nePritjeNga/nePritjeUid/nePritjeSe` → "Në pritje" (tel: `ek-kart-pritje`, `ek-pill-pritje`; PC: `.ek-pritje`).
   - Pronari: s'ka zbatim automatik. Zilja: `ekButonatEHeqjes` (Prano / Refuzo) → `ekK.vendosPerHeqjen(nj, pranoj)` →
     njoftimi i vet {vendim, vendosurSe, lexuar}, njoftim te kolegu `heqje-pranuar|heqje-refuzuar`, ngjarje me të njëjtin
     lloji te feed-i (pronariUid, afatId, kerkuesUid/Emri). Pranimi → `o.zbatoHeqjet([nj])` (pa kushtin "ka skaduar").
   - `ePritur` mban të palexuar `hequr` pa vendim (shenja e ziljes mbetet). Test: `miratimi-test.js` (tel + PC).
0000000. **ORA: KARTELAT E KUQE/TË VERDHA (v178 = 1.11.6)**: `RreshtiAfatit` s'është më gri: e skaduar = sfond #3A1513 + vijë e
   kuqe, afër (sot/këtë javë) = #33280A + vijë e verdhë (`AfatAfer`, fikse, s'ndjek ngjyrën e Pamjes).
0000000. **ORA: RIFRESKO SILLET, CILËSIMET PA MBRAPA (v177 = 1.11.5)**: `ButoniRifresko` s'çaktivizohet më dhe s'ndërrohet me
   spinner (dukej si bug): ikona rrotullohet (Animatable, 800 ms/rrotullim, përfundon drejt), ngarkimi zgjat ≥700 ms. `Koka` vetëm
   titull: Wear OS ka butonin fizik + rrëshqitjen për mbrapa (`ButoniMbrapa`/`ShigjetaMbrapa` u hoqën).
0000000. **ORA: RIFRESKIM VETËM NË HYRJE + BUTONI RIFRESKO (v176 = 1.11.4)**: u hoq cikli 60 s dhe rreshti "prek për
   rifreskim"; mbetet `Rikthimi.n` (onResume). Poshtë listës: `ButoniRifresko` (majtas, rrotullim gjatë ngarkimit) + `ButoniCilesimet`.
0000000. **ORA: PA PULLREFRESH, INGRANAZH, VERSIONI NË FUND (v175 = 1.11.3)**: rrëshqitja poshtë në orë hapte panelin e
   sistemit → u hoq `pullRefresh` (dhe varësia compose-material). Tash `Rikthimi` (onResume → n++, rifreskim) + çdo 60 s kur
   lista është në ekran + rreshti "Rifreskuar HH:mm · prek për rifreskim". `ButoniCilesimet` (ImageVector nga SVG-ja e
   ingranazhit të telefonit, me PathParser; pikë kur ka version të ri). Cilësimet: llogaria + "Stoku për orë · 1.0.N" në fund.
0000000. **HERO E ÇELËT NË TEMËN E ÇELËT (v174 = 1.11.2)**: `.sb-summary` (tel) dhe `.kpi-hero` (PC) ishin `--sb-hero`
   (#14161b) edhe në temën e çelët; tash `html.sb(p):not([data-tema="dark"])` → `--sb-surface` + vijë. `.sb-scan` (afati i ri) mbeti i errët.
0000000. **#oraKodi PA NUMËR SHEMBULL (v173 = 1.11.1)**: placeholder "482913" dukej si kod i vërtetë → "Kodi nga ora"
   (::placeholder pa letter-spacing, css v21); mesazhi i gabimit pa shembull numri.
0000000. **ORA: PAMJA, MBRAPA, RRËSHQIT PËR RIFRESKIM, KODI ÇDO 15 S (v172 = 1.11.0)**: `ora/Tema.kt`: `Tema` (8 ngjyra,
   prefs "stoku-pamja"/"ngjyra"), `Verdhe` tash getter i `Tema.theks` (tile mbetet e verdhë), `ButoniMbrapa` (ImageVector i njëjtë
   me SVG-në e telefonit), ekrani `PamjaEkrani` te Cilësimet. Lista: `pullRefresh` (androidx.compose.material) në vend
   të chip-it "Rifresko". Lidhja: `Api.kodiIRi` çdo 15 s me numërim; kodet e vjetra vlejnë sa i lë Worker-i (15 min, pa ndryshim).
0000000. **SHIGJETA MBRAPA SVG (v171 = 1.10.2)**: "←" (germë) brenda rrethit dukej keq; tash SVG chevron (`M15 18l-6-6 6-6`, 20px,
   stroke 2.4) te #btnMbrapa, #opsPrapa, #afPrapa, #ekipiPrapa, #impPrapa, #lxPrapa (+ aria-label "Mbrapa"); css/stoku.css v20.
0000000. **CILËSIMET MË TË PASTRA (v170 = 1.10.1, ora pa ndryshim funksional)**: përdoruesi: "Ora dhe aplikacioni" të ketë
   vetëm orën; kontrolli i përditësimit të aplikacionit si buton i hollë mes "Çka ka të re" dhe versionit; "←" me rreth.
   - Kategoria `#tabOra` → "Ora e dorës" (status "Galaxy Watch, Apple Watch"), faqja vetëm me orën (karta Android u hoq).
   - `#njAndroidBtn.ops-app-btn` (css/stoku.css, pill i hollë me kufi) para `.ops-fundi`: brenda aplikacionit "Kontrollo
     për përditësim" → `StokuAndroid.kontrolloPerditesimin()` (Toast-i i Android-it jep përgjigjen); Chrome Android "Shkarko
     aplikacionin Android" → android.html; tjetërkund i fshehur. Listener-i vendoset NJË herë (jashtë `hapOpsionet`).
   - css/stoku.css: `#opsPrapa/#afPrapa/#ekipiPrapa/#btnMbrapa` s'janë më transparente: rreth si `.btn-ikone` (40px).
   - Ora: tekstet e rrugës → "Cilësimet → Ora e dorës".
0000000. **CILËSIMET "ORA DHE APLIKACIONI" + EKIPA PA "GRUP" + ORA: CILËSIMET (v169 = 1.10.0)**: përdoruesi s'e kuptonte
   pse lidhja e orës dhe shkarkimi i aplikacionit ishin te Njoftimet, dhe "Ekipa / Anëtarët / Grupi" i dukeshin tri gjëra.
   - Telefoni: kategori e re te Cilësimet `#tabOra` → faqja `data-faqe="ora"` ("Ora e dorës": `#segOra`, `#oraKodi`,
     `#oraLidh`, udhëzimet Galaxy/Apple; "Aplikacioni Android": `#njAndroidGrupi` + `#njAndroidKarta`). Njoftimet kanë
     vetëm njoftimet. Statusi i kategorisë `#tabOraStatus` sipas pajisjes (aplikacioni + versioni / Chrome Android / iPhone).
     Në Android karta e aplikacionit del E PARA (hapi 1 i Galaxy: "më lart në këtë faqe"). Pa Android (iPhone, shfletues
     tjetër): kategoria quhet "Ora e dorës" (`FJALORI.tabOra` + `.kat-tekst`), `#oraIntro` pa aplikacionin.
   - BUG i rregulluar (nga v167): blloku i kartës Android ishte BRENDA `hapOpsionet()` → çdo hapje e Cilësimeve shtonte
     edhe një "click" te `#njAndroidBtn` (3 hapje = 3 dritare "Shkarko" / 3 kontrolle). Tash ekzekutohet një herë.
   - Ekipa: në UI s'ka më "grup": kudo "ekipa" (tel + PC + ekipa.js + teRejat): "Krijo ekipën tënde", "Fto një shok në
     ekipë", "Pronari i ekipës", "Largohu nga ekipa", "Pa ekipë" etj. Kodi/Firestore mbeten `grupet/{g}`, `grupiInfo`,
     `ekGrupi*` (vetëm tekstet u ndryshuan; u verifikua me krahasim të kodit pa stringje/komente: 0 ndryshime kodi).
     Struktura: Ekipa (titulli = emri i ekipës) → Anëtarët = "Ekipa jote" (karta) + fto + "Anëtarët" + largohu.
   - Ora (`ora/`): ekran `Pamja.Cilesimet` (chip-i i fundit i listës, në vend të "Shkëput orën"): versioni, llogaria,
     "Kontrollo për përditësim" → "Përditëso tani" (`Perditesimi.kontrollo(detyro = true)` / `instalo`), mesazhi
     "S'u kontrollua: s'ka internet" kur `Perditesimi.deshtoi`, "Shkëput orën" me dy prekje. Rruga te telefoni:
     "Cilësimet → Ora dhe aplikacioni → Lidh orën".
0000000. **"SAHAT" → "ORA" + KONTROLL I PLOTË (v168 = 1.9.1)**: përdoruesi s'e do fjalën "sahat" (krahinore); kudo (web
   tel/PC, teRejat, ora/, worker, README, SHENIME) u zëvendësua sipas gramatikës: sahati → ora, sahatin → orën, sahatit →
   orës, sahat → orë (p.sh. "Lidh orën", "Shkëput orën", "Stoku në orë"). MOS e përdor më "sahat" në asnjë tekst.
   - Android: `onNewIntent` → `window.__stokuHapNgaNjoftimi(hash)` (index.html) hap chat-in/afatet pa ringarkim; kontrolli i
     versionit edhe në `onResume` (6 orë); fotot e përkohshme të kamerës fshihen pas 1 dite. Udhëzimi i orës (Galaxy) tregon
     aplikacionin Android si hapin e parë.
   - Kontrolli: regresioni + testet e vjetra + zvarritësi (çdo buton, tel/PC, temë e çelët/e errët) + offline (SW v168).
     Testet e vjetruara (para grupeve/dizajnit të ri, s'janë gabime): `ekipa-admin-paemri-test.js`,
     `kerkesat-v115-paemri.js`, `fshirja-v116-paemri.js`, `v133.js` (KPI), `sw-root.js` (#logoSlika), `flete.js` (s'është test).
0000000. **SAHATI: TË SKADUARAT NË KRYE (ora, pa ndryshim në web)**: lista e orës tash fillon me "KANË SKADUAR" (të kuqe),
   pastaj "SKADOJNË SOT", "KËTË JAVË"; titulli "PËR T'U HEQUR · n" (sot + të skaduara). Detaji i të skaduarës: "Skadoi më
   dd.MM" + "✓ E hoqa nga rafti"; me 2+ të skaduara chip "Hiqi krejt nga rafti" → konfirmim (`Pamja.HiqKrejt`, `/ora/hiq` për
   secilën). Tile: rresht i kuq "n kanë skaduar"; komplikacioni = sot + të skaduara. Serveri (`/ora/sot` skaduaraL) s'ndryshoi.
0000000. **APLIKACIONI ANDROID `tel/` (v167 = 1.9.0, Worker 160, APK `tel-vNN`)**: përdoruesi s'donte të dilte kur fshin
   "Cookies, cache, and other site data" në Chrome Android (dhe njoftimet ndaleshin). Asnjë faqe s'e mbijeton atë fshirje,
   prandaj: aplikacion Android (WebView me hapësirë të vetën) që e hap stoku.site. Paketa `site.stoku.app`, minSdk 26,
   çelësi `tel/stoku-tel.jks` (fjalëkalimi `stokutel`, në repo si te ora). Workflow `tel-apk.yml` → Release `tel-v{run}`.
   - Kotlin: `MainActivity` (WebView vetëm për stoku.site, të tjerat hapen jashtë; kamera me leje; zgjedhësi i skedarëve
     me foto nga kamera; faqe "pa internet"), `Ura` (`window.StokuAndroid`: tokenFcm, leja, kerkoLejen, njofto, ndaj,
     ngjyrat, versioni, kontrolloPerditesimin), `FcmSherbimi`, `Njoftimet` (kanali "stoku"), `Perditesimi` (GitHub API
     → "Version i ri" → shkarkim + instalues; 1 herë në 6 orë), `StokuApp` (Firebase nis nga `android.json` i faqes).
   - Firebase për Android NUK është në APK: `android.json` (rrënja e faqes) {projectId, senderId, apiKey, appId}; pa
     `appId` (Android App ID nga Firebase Console) aplikacioni punon pa push. Worker-i: sekreti `FCM_SA` (service account
     JSON) → OAuth RS256 → FCM HTTP v1, mesazhe "data" me prioritet të lartë; 404/UNREGISTERED → pajisja fshihet.
   - Web: `android.js` (i pari te index.html, s'bën asgjë në shfletues): polyfill `Notification` + `showNotification` →
     njoftimet e Android-it, `navigator.share`/`<a download>` blob → "Ndaj", `navigator.standalone`, ngjyra e shiritave
     sipas `#metaTema`, ngjarja `stoku-android-token` → `aktivizoPush(true)`. ekipa.js: `pajisjaPush()` = Web Push
     {endpoint,p256dh,auth} ose Android {endpoint:'fcm:'+t, fcm:t} (dokumenti te `grupet/{g}/push`, `/orari` pajisja).
   - Cilësimet → Njoftimet: karta "Aplikacioni Stoku për Android" (Chrome Android: shkarko → `android.html`, faqe që
     gjen APK-në e fundit; brenda aplikacionit: versioni + "Kontrollo për version të ri").
   - Ora (`ora/`): `Perditesimi.kt` + chip "Përditëso" te lista kur ka `ora-vNN` më të ri (FileProvider, leje instalimi).
   - Testet: `android-test.js` (urë e simuluar, 12 OK), `wp/fcm-prova.mjs` (10 OK). APK-të ndërtohen vetëm në GitHub
     (dl.google.com është i bllokuar këtu); gabimet shihen me `gh api .../actions/runs/{id}/jobs` + logs.
0000000. **v166 = 1.8.2: U HOQ "MOS DIL KUR I FSHIN TË DHËNAT" (v165)**: karta te Cilësimet → Llogaria (fjalëkalimi →
   `credentials.store`) dhe udhëzimi te porta ("shtyp Ruaj") u hoqën me kërkesë të përdoruesit: në Chrome Android
   (Delete browsing data → "Cookies, cache, and other site data") prapë dilte. porta.js, index.html, pc.html = si te v164
   (mbetet vetëm `credentials.store` pas hyrjes me formë dhe `credentials.get` në portë, pa asnjë tekst/opsion).
   E vërteta teknike: ajo fshirje heq KREJT të dhënat e faqes (IndexedDB i Firebase-it, localStorage, service worker-in
   dhe abonimin push), pra dalja + humbja e njoftimeve s'ndalohen dot nga brenda faqes. Mos u mundo me "ruajtje që i
   mbijeton fshirjes" (cache/supercookie): është teknikë gjurmimi dhe s'bëhet. Zgjidhja e vërtetë: aplikacion Android
   me hapësirë të vetën (WebView), që Chrome s'e prek; i propozuar përdoruesit, pret përgjigjen.
0000000. **GRUPET TE EKIPA (v164 = 1.8.0, Worker 159, RREGULLA TË REJA)**: kush sapo regjistrohet s'sheh askënd derisa
   ta krijojë një grup ose ta pranojë një ftesë. Një përdorues = një grup.
   - Të dhënat: `grupet/{g}` {emri, pronarUid, pronarEmri, krijuarSe}; `grupet/{g}/anetaret/{uid}` {emri, roli
     'pronar'|'anetar', hyriSe, aktivSe, online, platforma, sasiaShpejte?}; nënkoleksionet `afatet`, `feed`, `chat`, `push`
     (si `ekipa_*` më parë); `ftesat/{g}_{emri}` {gid, grupiEmri, perdoruesi, ngaUid, ngaEmri, koha}. Treguesi
     `perdoruesit/{uid}.grupi`: '' = pa grup; pa fushën fare = ende pa kaluar (provohet ekipa e vjetër një herë).
     Njoftimet (`perdoruesit/{u}/njoftimet`) kanë fushën `grupi` (rregullat: dërguesi dhe marrësi në të njëjtin grup).
   - Ekipa e vjetër = grupi me id `ekipa` (emri "Ekipa"). Admini, kur e hap versionin e ri, e migron një herë
     (`migroEkipenEVjeter`, shenja `perdoruesit/{admin}.grupetMigruarSe`): anëtarët e `ekipa_anetaret`, 150 mesazhet/ngjarjet
     e fundit, `ekipa_afatet`; admini bëhet pronar. Anëtari i vjetër hyn vetë te `ekipa` (`provoGrupinEVjeter`, rregulla:
     ekziston `ekipa_anetaret/{uid}`); kur largohet ose hiqet nga "ekipa", fshihet edhe `ekipa_anetaret/{uid}` (s'rihyn).
   - Pronari: fton (me emrin e përdoruesit), anulon ftesat, heq anëtarë (edhe afatet dhe pajisjet e tyre për push),
     ndryshon rolin (gjithmonë të paktën një pronar), riemërton, lajmëron grupin, pastron chat-in/aktivitetin, jep lejen e
     +/- (`sasiaShpejte` te anëtarësia). Admini global (mendurberisha) mban vetëm: fshirjen e llogarive ("Llogaritë e
     tjera", lista e `perdoruesit` lejohet vetëm për të) dhe pamjen e stokut. Kur fshin pronarin e vetëm, anëtari më i
     vjetër bëhet pronar.
   - Krijimi i grupit: grupi + anëtarësia e pronarit në NJË batch (rregulla me `getAfter`: pronari hyn vetë vetëm në
     çastin e krijimit, që themeluesi i hequr mos ta rimarrë grupin). Pranimi i ftesës: së pari anëtarësia e re + fshirja
     e ftesës (batch), pastaj largimi nga grupi i vjetër (i fundit → grupi fshihet krejt), pastaj treguesi; ftesa e
     anuluar → `arsye: 'ftesa-skadoi'` dhe mbetesh ku ishe. Kur pronari të heq, aplikacioni yt e pastron treguesin.
   - Worker 159: `/chat` dhe `/kerkese` marrin `grupi` (rrugët `grupet/{g}/chat|feed|push`; pa të: `ekipa_*` për
     versionet e vjetra); push vetëm te pajisjet e anëtarëve të tanishëm (të tjerat fshihen). `/ora/*` sipas
     `perdoruesit/{uid}.grupi`: '' ose i hequr nga grupi → s'ka kolegë (jo "rilidh").
   - UI pa grup: tel "Ose krijo grupin tënd" + ftesat (Prano/Refuzo); PC `#ekPaGrup`, dhe `ekShenjat` i fsheh nën-faqet e
     Ekipës te anësorja, "Kërko heqje" dhe "Chat" (mbetet Përmbledhja me ftesat).
   - Pa rregullat e reja: Ekipa tregon "Grupet s'janë gati ende" (stoku/afatet punojnë). Testet: `grupet-test.js`
     (3 përdorues + admini, tel + PC, siguria), `wp/grupi-prova.mjs`, mock-u `fs-server.js` me rregullat e grupeve
     (edhe `getAfter` te batch-i).
0000000. **EXCEL SIPAS FURNIZUESIT, HYRJA PAS FSHIRJES, TABET NË iPHONE (v163 = 1.7.0)**:
   - `afatet.js`: `furnizuesitELista(lista)` (emrat pa dallim shkronjash/hapësirash, "Pa furnizues" = `__pa__` në fund)
     dhe `celesiFurnizuesit(a)`. Tel: `#axFurn` te dritarja e eksportit (lista sipas muajit të zgjedhur; fshihet me < 2
     furnizues), fleta dhe skedari marrin emrin e furnizuesit. PC: `#aeFurn`, `afatetPerEksport(muaji, furn)`, edhe fleta
     "Për furnizuesit" filtrohet.
   - Hyrja: fshirja e të dhënave të shfletuesit e fshin edhe sesionin e Firebase-it (s'ka vend tjetër në faqe ku të ruhet).
     `porta.js`: pas hyrjes `navigator.credentials.store(new PasswordCredential({id, password}))` (Chrome / Google
     Password Manager); kur porta hapet pa hyrje, `credentials.get({password: true, mediation: 'optional'})` një herë →
     hyn vetë ose Chrome pyet me një prekje; pas "Dil" me dorë (`StokuPorta.dilMeDore`: `preventSilentAccess` + LS
     `stoku:porta:dil`) vetëm `silent`. Ndryshimi i fjalëkalimit e përditëson kredencialin. Safari s'e ka API-n: forma ka
     `autocomplete="username"`/`"current-password"` për iCloud Keychain; aplikacioni i instaluar në iPhone (ekrani kryesor)
     ka hapësirë të veçantë, që s'fshihet me "Clear History and Website Data" të Safari-t.
   - iPhone në Safari (jo i instaluar): Safari (iOS 26) e raporton `env(safe-area-inset-bottom)` edhe pse shiriti i tij
     e mbulon zonën poshtë → tabet ngriheshin. Klasa `ios-shfletues` (skript në `<head>`) e bën `--sab: 0px`; krejt
     `env(safe-area-inset-bottom)` te index.html/stoku.css → `var(--sab)`.
0000000. **KËRKESAT NGA SAHATI (v162 = 1.6.0, Worker 158)**: te `/ora/lidh` telefoni dërgon edhe `rt`
   (`auth.currentUser.refreshToken`), i ruajtur te `ora-tok:*`; Worker-i e kthen në ID token (securetoken.googleapis.com,
   çelësi publik i Firebase) dhe vepron SI PËRDORUESI, pra rregullat e Firestore vlejnë njësoj: `GET /ora/koleget`
   (ekipa_anetaret pa veten), `POST /ora/kerkese {produktet, perUid, perEmri}` shkruan `ekipa_feed/{id}` +
   `perdoruesit/{u}/njoftimet/*` (të njëjtat fusha si `kerkoHeqjen` te ekipa.js) dhe dërgon push përmes `W.fetch('/kerkese')`.
   Pa `rt` (lidhje e vjetër) → 403 `rilidh`. `POST /ora/shkeput` e fshin lidhjen. `/ora/sot` kthen edhe `skaduaraL` dhe
   `ekipa`. Ora: prekja e produktit hap detajin (✓ U hoq / Kërko heqje → Krejt ekipa ose koleg), seksioni "Kanë skaduar";
   ikona opsioni 5 (gri e ndritshme, gradient #4B505B→#2A2D34, shufra të bardha + një e verdhë).
0000000. **IKONA E SAHATIT (v161 = 1.5.1)**: ikona adaptive e `ora/` kishte sfond #14161B (s'dukej mbi sfondin e zi
   të Galaxy Watch); tash sfond #F5B70A me shufrat e barkodit të zeza (+ kënde skanimi), shkallë 1.08 (këndet brenda rrethit të dukshëm). `lidhOrenMeKod`:
   `arsye 'rruga'` (Worker i vjetër pa `/ora/*`) → mesazh "ngjite kodin e ri".
0000000. **STOKU PËR SAHAT (v160 = 1.5.0, Worker 157)**: aplikacion Wear OS te `ora/` (Kotlin + Compose for Wear OS:
   lista e sotme me ✓/Zhbëj, tile, komplikacion SHORT_TEXT). APK ndërtohet nga `.github/workflows/ora-apk.yml`
   (artifact; në main edhe Release `ora-vNN`), i nënshkruar me `ora/stoku-ora.jks` (në repo, që përditësimet të
   instalohen sipër). Worker 157: `POST /ora/kodi` (ora: kodi 6-shifror + sekret 64-hex, `ora-kodi:*` TTL 15 min),
   `POST /ora/lidh` (telefoni, me llogari → `ora-tok:{sha256(sekret)}` = uid, `ora-ka:{uid}`), `GET /ora/sot?tz=`
   (header `X-Stoku-Ora`), `POST /ora/hiq {i, zhbej}` → `ora-hequr:{uid}`, `POST /ora/hequrat {pastro}` (telefoni/PC i
   zbatojnë si heqje dhe i pastrojnë; ato që s'gjenden lokalisht mbeten). Afatet e dërguara kanë tash `i` (id) dhe `s`
   (sasia); dërgohen nga çdo pajisje me `vetemMeOrar` kur s'ka orar këtu (serveri i ruan nëse ka orar ose orë;
   `paOrar` mbahet 10 min në LS). Njoftimi ditor i përjashton të hequrat nga ora. UI: `#oraKodi`/`#oraLidh` te
   Njoftimet → Galaxy Watch.
0000000. **KONTROLLI I PLOTË + AFATET NGA PC (v159 = 1.4.10, Worker 156)**: zvarritësi (416 klikime, tel + PC, temë e
   çelët + e errët) pa asnjë problem; regresioni krejt OK. Mangësia e gjetur: serveri e merrte listën e afateve vetëm nga
   telefoni (kur hapej), kështu afati i shtuar në PC që skadon sot s'dilte te njoftimi ditor. Tash `shkruajLokalisht` te
   pc.html thërret `dergoAfatetPerNjoftiminDitor` (pritje 4 s) → `dergoAfatetPerOrarin(afatet, true)` me `vetemMeOrar`;
   Worker 156 i ruan vetëm nëse uid-i ka orar në ndonjë pajisje (`paOrar` përndryshe, pa shkrim në KV). Worker 155 i
   ruan gjithsesi, prandaj `VERSIONI_WORKER` te aplikacioni mbetet 155 (s'del "kodi i vjetër").
0000000. **NJOFTIMI DITOR VETËM PËR SOT (v158 = 1.4.9, Worker 155)**: sipas kërkesës, `njoftimiDitor` s'bën më
   përmbledhje (të skaduarat + java): merr vetëm afatet me `d === sot` ("X skadon sot. Hiqe nga rafti." / "N produkte
   skadojnë sot: …", titulli "Stoku · Skadon sot"); pa to kthen `null` dhe `rez = 'asgje'`, pa njoftim. `shtoDite` u hoq.
   Te Cilësimet "Përmbledhje çdo ditë" → "Njoftimi ditor", teksti ndihmës dhe "Sot s'skadon asnjë produkt".
   `VERSIONI_WORKER: 155`.
0000000. **DIAGNOZA E CRON-IT (v157 = 1.4.8, Worker 154)**: shenja `orari-cron` s'u rifreskua pas ndryshimit të Cron-it
   në "Every minute" (mbeti 18:00:49 me `0,15,30,45`), ndërsa Metrics s'tregonte gabime: Worker 153 e shkruante shenjën
   në fund të `dergoNjoftimetDitore` dhe çdo gabim (edhe `put` i KV-së) gëlltitej. Worker 154: `scheduled()` e shkruan
   shenjën SË PARI (`shenoCronin`), `console.log('stoku-push cron: …')` për Logs, gabimet ruhen te `orari-cron-gabim`
   (`shenoGabimin`: i njëjti mesazh më së shumti një herë në 10 min, që Cron-i çdo minutë të mos e harxhojë limitin 1000
   shkrime/ditë) dhe dalin te health si `cronGabim`. `GET /?kv=1` provon një shkrim (`kv-prove`, maks një herë në 10 min)
   e kthen `kv: {ok, mesazh}`, që të dallohet limiti ditor i KV-së (atëherë as gabimi s'ruhet dot). Aplikacioni:
   `cronMeFjale` ("çdo 15 minuta" në vend të yjeve që s'shfaqeshin), `cronVonesaMaks` (Cron i ndalur sipas shpeshtësisë,
   jo 45 min fikse), `gabimiICronit`, dhe `provoKV()` (ekipa.js) thirret vetëm kur Cron-i duket i ndalur.
   `VERSIONI_WORKER: 154`.
0000000. **ORARI RIREGJISTROHET VETË (v156 = 1.4.7)**: te Metrics u pa `fcm.googleapis.com 4xx` (adresa push e vjetër, pas
   riinstalimit) → Worker-i e fshin orarin (404/410), por telefoni mbetej "i ndezur". `ekipa.js
   rinovoOrarinNesesMungon(detyro, stNjohur)`: nëse orari lokal është aktiv dhe `/orari {statusi}` thotë `!ekziston` →
   `vendosOrarin` sërish (+ afatet). Thirret pas `kontrolloServerin` te `aktivizoPush` (maks 1 herë/3 orë) dhe te
   Cilësimet → Njoftimet (menjëherë). Cron-i i përdoruesit tani "Every minute".

0000000. **PA NJOFTIME TË TEPËRTA NË HAPJE (v155 = 1.4.6)**: me orar aktiv, `kontrolloNjoftimet` e vendoste flamurin e
   IndexedDB ('orari') para se `kontrolloServerin()` (në `aktivizoPush`) të shkruante `cron-ok` → në hapje dilte
   "34 produkte skadojnë brenda 30 ditëve". Tani, kur orari është aktiv dhe `orariPunon()` s'është konfirmuar, pritet
   `kontrolloServerin()` (maks 6 s) para vendimit. Njoftimi "Chrome · Stoku · Tap to copy the URL for this app" është i
   Chrome-it: del kur Stoku është i shtuar si shkurtore (jo WebAPK); s'varet nga kodi.

0000000. **ORA E RE VLEN QË SOT (v154 = 1.4.5, Worker 153)**: `/orari` me orë të re: `dita = ''` kur ora e re s'ka kaluar
   sot (më parë, nëse sot ishte dërguar/kontrolluar një herë, mbetej `dita = sot` → asgjë deri nesër); e njëjta orë
   sërish → asgjë s'ndryshon. App: paralajmërim kur ora te serveri (`im.ora`) ≠ ora te telefoni. Përdoruesi kishte
   ende Cron `0,15,30,45 * * * *` → minutat jashtë tyre s'kapeshin; duhet `* * * * *`.

0000000. **ORA 24-ORËSHE (v153 = 1.4.4)**: `input type=time` tregonte AM/PM sipas gjuhës së telefonit → `#njOra` tani
   `type=text inputmode=numeric maxlength=5`; gjatë shkrimit vetëm shifra dhe ":" pas orës; `oraNgaTeksti()` ("9" →
   09:00, "905" → 09:05, "1705" → 17:05; jashtë 00:00–23:59 refuzohet). Ruhet te `change` (blur/Enter).

0000000. **ORA E LIRË NË MINUTË (v152 = 1.4.3)**: `#njOra` = `<input type="time" step="60">` (çdo minutë). Worker 152:
   `ORA_RE` pranon HH:MM; Cron-i duhet **`* * * * *`** (çdo minutë) — kështu e ka vendosur përdoruesi; `orari-cron` tani
   JSON {koha, shprehja} (nga `event.cron`) dhe shkruhet vetëm kur ndryshon shprehja ose çdo 10 min (kufiri 1000
   shkrime/ditë i KV-së falas); GET `/` kthen edhe `cronShprehja`. App: `cronKapMinuten(shprehja, ora)` → paralajmërim
   kur Cron-i s'e kap minutën e zgjedhur; serveri i vjetër kthen 400 'ora' për minutat jashtë :00/:15/:30/:45.

0000000. **NJOFTIMI DITOR: DIAGNOZA + RRUGËDALJA (v151 = 1.4.2)**: përdoruesi s'mori njoftim (Galaxy Watch). Gabim imi:
   me orar aktiv, njoftimet lokale ndaleshin edhe kur Cron-i/kodi i ri s'ishte vendosur → asgjë s'vinte. Tani:
   - Worker `VERSIONI_WORKER = 151`; GET `/` kthen edhe `versioni` dhe `cron` (koha e ekzekutimit të fundit të
     `scheduled()`, KV `orari-cron`). Indeksi ruan `rez` ('derguar' | 'asgje' | 'gabim-<status>') dhe `kohaRez`.
     POST `/orari {statusi:true, pajisja}` → { ekziston, ora, dita, rez, kohaRez, cron, afatet }.
   - `ekipa.js`: `shenoCronin(health)` → LS `stoku:orari:cron-ok` (versioni ≥ 151, KV, Cron < 45 min); `orariPunon()`
     (orar aktiv + cron-ok < 36 orë). Vetëm atëherë `StokuNjoftimet.vendosOrarin(true)` (ndalen njoftimet lokale).
     `statusiIOrarit()` për Cilësimet.
   - Tel, Cilësimet → Njoftimet: `#njOraServer` (jeshile/portokalli): kodi i vjetër, mungon KV, mungon/ndalur Cron-i,
     pajisja s'ka orar te serveri, ose "✓ Sot u dërgua në 08:00" / "s'kishte afate".
   **Kodi i Worker-it duhet ngjitur sërish.**

0000000. **KONTROLLI I PLOTË (v150 = 1.4.1)**: zvarritësi `zv2.js` (416 klikime, tel + PC, e çelët + e errët; shtuar
   cil-njoftimet, ekipa-kerko, ekipa-zile; `zv-lib.js KONTROLLO` tani i kalon elementet me `visibility:hidden`, që
   jepnin alarme të rreme për dritaret e mbyllura jashtë ekranit), `tur-errët.js` (pamje me llogari, 2 tema), lint,
   krejt testet e regresionit. Rregullime:
   - Kërkesat `kerkese-heqje` të pakryera s'shënohen të lexuara kur hapet lista (mbeten te zilja deri "E hoqa");
     `kryeresiIKerkeses(nj)` (njoftimi im `kryer` ose feed `kerkese-kryer` me të njëjtin `kerkeseId`) → "✓ E hoqi X";
     `numriNjoftimeve` s'i numëron kërkesat e kryera nga një koleg.
   - Tel: `.ek-pllakat/.ek-pult-pllakat` me `flex-wrap` + padding më i vogël (në 375px "Statistika" pritej).
   - PC: `#ekPultTabela` kolona anësore më të ngushta (emri i produktit kishte ~80px; "Furnizuesi" pritej).
   - Tel: lidhja e shkarkimit (Excel) `display:none`; hoqa `NGJYRAT_FOLDERAVE` të papërdorur.

0000000. **NJOFTIMI DITOR NË ORËN E ZGJEDHUR + PA PROVË (v149 = 1.4.0)**:
   - Hoqa "Dërgo njoftim provë" (butoni, `provoPush`, rruga `/prove` te Worker-i); hapat e orës s'e përmendin më.
   - Telefoni, Cilësimet → Njoftimet: "Përmbledhje çdo ditë" (`#njDitor`) + "Ora e njoftimit" (`#njOra`, çdo 15 min, 96
     opsione; parazgjedhur 08:00, ora e zgjedhur mbahet te `stoku:orari:ora-zgjedhur`). Kërkon leje njoftimesh + hyrje.
   - `ekipa.js` cloud: `vendosOrarin({aktiv, ora})` → POST `/orari` {aktiv, ora, tz (Intl), platforma, pajisja (abonimi
     push)}; `orariIm()` (LS `stoku:orari`, për uid-in aktual); `dergoAfatetPerOrarin(afatet)` → POST `/orari` {afatet:
     [{e,b,d}]} (pa të hequrat; vetëm kur ndryshon hash-i ose 1 herë/ditë; thirret te `kontrolloNjoftimet`). `caktivizoPush`
     (dalja) e fik orarin e pajisjes. `aktivizoPush` e rinovon orarin kur ndryshon endpoint-i.
   - `njoftimet.js vendosOrarin(aktiv)` (IndexedDB 'orari'): me orar aktiv `kontrollo()` s'nxjerr njoftimet e menjëhershme
     për afatet (as nga periodicsync), që të mos dalin në orë të rastit.
   - Worker: POST `/orari` (token i VERIFIKUAR RS256) → KV (i njëjti binding `FOTO`): `orari:{uid}:{hash endpoint}`
     {uid, ora, tz, platforma, pajisja}, `orari-indeksi` {celes: {ora, tz, dita}}, `orari-afatet:{uid}`. `scheduled()`
     (Cron Trigger "0,15,30,45 * * * *", e shton PËRDORUESI te Cloudflare): për çdo orar, kur ora lokale (tz) është
     brenda [ora, ora+60 min) dhe s'është dërguar sot → `njoftimiDitor(afatet, sot)`: "Kos ka skaduar. Hiqe nga rafti." /
     "3 produkte kanë skaduar: A, B, C. 2 skadojnë këtë javë." (asgjë kur s'ka); 404/410 → orari fshihet. URL: afatet.
   - Testet: `orari-test.js` (UI + thirrjet), `wp/orari-prova.mjs` (Worker-i: tekstet, zona kohore, cron, 410).
   - Kufizim: kopja e afateve te serveri rifreskohet nga telefoni me orar (kur hapet/ndryshon); ndryshimet e bëra vetëm në
     PC arrijnë kur telefoni hapet herën tjetër.

0000000. **KËRKO HEQJE: ZGJEDHJE NGA LISTA (v148 = 1.3.1)**: pa fushë teksti; `ekipa.js zgjedhesIKerkeses(rrenja, burimet,
   kurNdryshon)` (tabet "Të skaduarat" = afatet e mia me statusi 'skaduar', "Produktet e mia" = stoku; kërkim + shenja,
   maks 30). Kërkesa ka `produktet: [{ produkti, barkodi, data }]` (produkti/barkodi = i pari, për të vjetrat);
   `listaEKerkeses(k)`, `rreshtiIProduktit(x)`; teksti me disa: "3 produkte (A, B, C)". Te njoftimet del lista
   `.ek-nj-produktet`. Worker: `vleraNga` lexon edhe `arrayValue`; teksti i push-it me listën. `kerkesaNgaTeksti` u hoq.
   **Kodi i Worker-it duhet ngjitur sërish** (pa të, push-i për disa produkte tregon vetëm të parin).

0000000. **KËRKO HEQJE NGA RAFTI (v147 = 1.3.0)**: çdo anëtar i kërkon një kolegu (ose krejt ekipës) ta heqë nga rafti
   një produkt, edhe pa afat në Stoku. S'ka rregulla të reja Firestore (përdor ekipa_feed + perdoruesit/{uid}/njoftimet).
   - `ekipa.js` cloud: `kerkoHeqjen(k, listaUid)` → `ekipa_feed` {lloji:'kerkese-heqje', produkti, barkodi, shenim, perUid,
     perEmri} + njoftim te secili marrës {lloji:'kerkese-heqje', kerkeseId, perKrejt}; `kryejKerkesen(nj)` → njoftimi i vet
     {kryer:true} (setDoc merge), njoftim te kërkuesi {lloji:'kerkese-kryer'} + feed {lloji:'kerkese-kryer', kerkuesUid}.
     Pas shkrimit të feed-it me lloji `kerkese-*` → push `/kerkese {id}`. Kontrolluesi: `koleget()`, `kerkoHeqjen`,
     `kryejKerkesen`. `kerkesaNgaTeksti(tekst, produktet)` (emri / barkodi / "Emri · barkodi" → produkt i njohur).
     Njoftimi lokal i sistemit për `kerkese-*` s'del kur push-i është aktiv (`vetemNePerpara`), si te chat-i.
   - Worker: `POST /kerkese {id}`: lexon ekipa_feed/{id} me tokenin e dërguesit, kërkon uid = dërguesi, lloji kerkese-*,
     koha < 3 min; marrësit: perUid ose krejt përveç dërguesit; "u krye" → vetëm kerkuesUid. URL: tel
     `./index.html#ekipa-njoftimet`, PC `./pc.html#/ekipa/njoftimet` (edhe chat-i tani `#ekipa-chat`). sw.js: pamja
     'njoftimet' → hapet Ekipa + dritarja e njoftimeve (tel `hapEkipenNgaNjoftimi`, PC mesazhi + hash në nisje).
     **Kërkon që përdoruesi ta ngjisë sërish kodin e Worker-it** (pa binding të ri); pa të, njoftimi brenda aplikacionit punon.
   - Telefoni: karta `#ekKerkoHeqje` te pulti i Ekipës, `#dlgKerkese`; PC: butoni "Kërko heqje" te koka e Ekipës.
     Te Njoftimet: "E hoqa nga rafti" / "✓ E hoqe nga rafti". Testet: `kerkese-test.js`, `wp/kerkese-prova.mjs`.

0000000. **PA IKONË TE VERSIONI (v146 = 1.2.2)**: hoqa ikonën e Stoku-t te fundi i Cilësimeve (tel `.ops-fundi`,
   PC `.ops-versioni`); mbeti vetëm "Stoku 1.x.x".

0000000. **HAPJA PA "DUKE HYRË SI…" (v145 = 1.2.1)**: në Android (PWA e instaluar) pas splash-it të sistemit (ikona e
   madhe në `background_color`, s'mund të hiqet) dilte edhe karta e portës "Duke hyrë si X…" → dukej si dy ekrane.
   Tani `porta.js`: nëse `stoku:porta:hyrja.uid === stoku:pronari-uid`, porta fshihet menjëherë (pa animacion) dhe
   `stoku-porta-hapur` dërgohet pas `load` (që dëgjuesit e faqes të jenë regjistruar). Firebase konfirmon në sfond:
   pa përdorues → `hap()`; llogari tjetër → pastrim + rinisje (si më parë). Pas "Dil" hyrja fshihet → porta del normalisht.
   Test: `porta-shpejt.js`.

0000000. **IKONAT E FOLDERAVE + LOGOJA PA DRIDHJE (v144 = 1.2.0)**:
   - `afatet.js`: `IKONAT_FOLDERAVE` (16 ikona, `d` = path-at SVG, `ngj` = klasa `.ngj-*`), `ikonaEFolderit(f)` (`f.ikona` ose
     sipas emrit me regex, përndryshe "kutia"), `svgEIkones(ik, masa)`, `zgjedhesIIkonave(cont, emriFn)` (rrjetë radio;
     sugjeron sipas emrit derisa përdoruesi zgjedh me dorë). Folderi ruan `ikona` (opsionale; undefined s'ruhet).
     `bashkimi.js eNjejte` përfshin `ikona` (që ndryshimi i ikonës të rivizatohet te pajisja tjetër).
   - Telefoni: `.folder-ikona` në vend të katrorëve me ngjyrë; "Folder i ri" ka `#dlgFolderIkonat`. PC: `.sbp-fik` te
     anësorja; `#dlgFolder` ka `#flIkonat` edhe për "Ndrysho emrin / ikonën…" (ish "Riemërto…"). Telefoni s'ka ende
     ndryshim të folderit ekzistues. Ngjyrat e tjera të folderave në PC (çipat, shiritat) mbetën si ishin.
   - Logoja dridhej në hapje: (1) `#titulli` "STOKU" ishte i dukshëm derisa `renderFolderat` e fshihte (shtynte logon
     51px) → tani `display:none` në HTML; (2) teksti kalonte "Vetëm në këtë telefon" → emri → tani skript inline lexon
     `stoku:porta:hyrja.emri` menjëherë, dhe teksti i parazgjedhur vendoset vetëm kur `authGati` pa përdorues
     (`emriNeKrye()` tel, `rifreskoLlogarine` PC); (3) `.stk-etiketa` gjerësi fikse 152px; preload JetBrains Mono.
     Test: `ikonat-test.js` (mat pozicionin/tekstin e logos çdo frame gjatë 3 s).

0000000. **MË MBAJ MEND EMRIN (v143 = 1.1.2)**: porta (`porta.js`) ka kutinë `#pkMbaj` "Më mbaj mend emrin e përdoruesit"
   (e shënuar si parazgjedhje). `stoku:porta:mbaj-emrin` = '0' kur hiqet shenja → `stoku:porta:emri` fshihet menjëherë
   dhe s'shkruhet më (as te hyrja, as te `kontrollo`). Fjalëkalimi s'ruhet kurrë. Test: `mbaj-test.js`.

0000000. **LOGOJA NË KRYE (v142 = 1.1.1)**: varianti nr 14 "Etiketë barkodi" (zgjedhur nga 20 në Claude Design):
   `.stk-etiketa` te `css/stoku-tokens.css` (e përbashkët tel + PC): STOKU 18/800, barkodi SVG (shufra `currentColor`,
   një `--stk-qelibar`), poshtë emri i përdoruesit me JetBrains Mono. Telefoni: `#logoSlika` (teksti `#sbDyqani`);
   PC: `#logo` (teksti `#sbpBrandNen`: emri ose "Stoku dhe afatet"). Ikona e jashtme e aplikacionit s'preket.

0000000. **FOTOT E PROFILIT (v141 = 1.1.0)**, pa Firebase: ruhen te Cloudflare KV përmes të njëjtit Worker `stoku-push`.
   - Worker-i (`worker/stoku-push.js`): binding KV me emrin `FOTO` (namespace `stoku-foto`, e krijon PËRDORUESI te
     Cloudflare). `GET /foto/{uid}?v=koha` publike (uid s'merret me mend; me `?v=` cache 1 vit, immutable),
     `GET /fotot` → `{uid: koha}` (çelësi KV `indeksi`), `PUT /foto` (trupi = fotoja, maks 150KB, JPEG/PNG/WebP nga
     bajtët e parë), `DELETE /foto`. Tri të fundit kërkojnë `Authorization: Bearer <ID token>`, që Worker-i e VERIFIKON
     vetë (RS256 me çelësat publikë të Google `securetoken@system`, `iss/aud = stoku-appi`, `exp/iat`) → uid = `sub`;
     secili ndryshon vetëm foton e vet. Pa binding → 500 `mungon-kv`. GET `/` tregon `fotot: true/false`.
   - Klienti (`ekipa.js`): `StokuEkipa.Fotot` (moduli): `apliko(el, {uid, emri} | emri)` vendos `data-foto-uid/-emri`,
     klasën `.me-foto` dhe `background-image` (shkronja mbetet poshtë, `color: transparent`); `riapliko()` kur ndryshon
     indeksi ose harta emër→uid (nga `degjoAnetaret`). Indeksi + emrat te localStorage (`stoku:fotot:*`).
     `pergatit(file)` → katror 256×256 (prerë në mes), JPEG 0.82 (~10KB). Cloud: `rifreskoFotot()` (në hyrje dhe kur
     faqja bëhet e dukshme, maks 1 herë / 10 min), `ngarkoFoton(file)`, `hiqFoton()`. Ngjarja `stoku-fotot-ndryshuan`.
   - Telefoni: Cilësimet → Llogaria "Shto foto / Ndrysho foton / Hiq foton" (+ klik te avatari); avatarët: karta e
     profilit, Llogaria, `ekAvatar`, `ekAv`. PC: Llogaria rreshti "Fotoja e profilit"; `#sbpAvatar`, `#opsNavAv`,
     `#opsLlAv`, `ekAvatar`. Testet: `foto-test.js` (Worker i simuluar, tel + PC), `wp/foto-prova.mjs` (Worker-i real).

0000000. **ADMINI NGA LLOGARIA (v140 = 1.0.2)**: përdoruesi s'mund të bënte asgjë si admin (s'fshinte llogari etj.) —
   admini njihej VETËM nga `perdoruesit/{uid}.emri == 'mendurberisha'` (fushë që vendoset vetëm nga Console, që
   te ai mungonte). Tani: ekipa.js `eshteAdmin()` → true nëse emri i llogarisë (email-i i hyrjes) është
   `mendurberisha`, përndryshe si më parë; lista e anëtarëve/kërkesave e njeh adminin edhe nga `perdoruesi`. Rregullat:
   `eshteAdmin()` = `request.auth.token.email == 'mendurberisha@stoku-app.local' || ...data.get('emri','') == ...`
   (email-i s'falsifikohet; `perdoruesi` mbrohet nga rregullat). Emulatori `fs-server.js` njësoj. Testet:
   `ekipa-admin-paemri-test.js`, `fshirja-v116-paemri.js`, `kerkesat-v115-paemri.js` (admin pa fushën `emri`).

0000000. **ZGJEDHJA E TEKSTIT (v139 = 1.0.1)**: telefoni — `html.sb body` ka `user-select: none` + `-webkit-touch-callout:
   none` (shtypja e gjatë zgjidhte krejt faqen, foto e përdoruesit); zgjidhen vetëm `input/textarea/select`,
   `.artikull .emri/.kodi`, `.sb-row__name/__code`, `.kodi-dialog`, `.ek-mesazh .flluska` (inputet DUHET të kenë `text`,
   përndryshe iOS s'lejon shkrim). Kartat e afateve mbeten pa zgjedhje (shtypja e gjatë = zgjedhje e shumë afateve).
   PC — `none` vetëm te anësorja, butonat, KPI, titujt, filtrat, dialog-krye; tabela ishte tashmë pa zgjedhje teksti
   (barkodi kopjohet nga dritarja e produktit). Testet: `zgjedhja.js`, `zg3.js` (scratchpad).

0000000. **FURNIZUESIT TE CILËSIMET (v137 = Stoku 1.1)**, vetëm për `mendurberisha` (kontroll me emrin e llogarisë së kyçur;
   të dhënat janë të dyqanit lokal, s'ka rrezik sigurie): telefoni — kategoria "Lista" u quajt "Stoku" (`tabLista`),
   seksioni `#furnSeksion` (lista `#furnLista`, kërkimi `#furnKerko` vetëm me 8+ furnizues, editim në rresht); PC —
   Cilësimet → Stoku, karta `#opsFurnSeksion` (`#opsFurnLista`, `#opsFurnKerko`, Enter = ruaj, Escape = anulo vetëm
   editimin). Logjika e përbashkët te afatet.js: `listaEFurnizuesve(afatet, produktet)`, `furnizuesiEkzistues(lista, emri,
   pervec)` (pa dallim shkronjash), `riemertoFurnizuesin(...)` (afatet: `ndryshuarSe = tani`; produktet: `prekurSe + 1`
   që të fitojnë sinkronizimin pa u ngjitur te "Ndryshuar së fundi"). Bashkimi (emër që ekziston pa dallim shkronjash)
   pyet me `konfirmo` dhe të dy grupet marrin saktësisht emrin e shkruar. Testi: `furn-test.js` (scratchpad).

0000000. **EMRI I VERSIONIT (MAJOR.MINOR.PATCH, nga v138 = "Stoku 1.0.0")**, me kërkesë të përdoruesit: çdo hyrje e re
   te teRejat.js ka fushën `versioni` ("1.0.1"); `emriVersionit(v)` e merr nga hyrja me atë `v` (hyrjet pa `versioni`,
   para 1.0.0, shfaqen vetëm me datë). RREGULLI për hyrjet e ardhshme: rregullim i vogël/gabim/tekst → rrit të fundit
   (1.0.0 → 1.0.1); diçka e re që përdoret → rrit të mesit dhe i fundit 0 (→ 1.1.0); ndryshim i madh i krejt
   aplikacionit → 2.0.0. Hyrjet tel + pc me të njëjtin `v` kanë të njëjtin `versioni`. Gjithmonë i thuhet përdoruesit
   cili version u bë. Historia: v135 "2.9" dhe v136/v137 "1.0"/"1.1" (numra të shkurtër) u zëvendësuan nga kjo skemë.
   Numri i brendshëm (`v`, CACHE, `?v=`) vazhdon si më parë për përditësimet.

0000000. **PA "SASI E ULËT" (v134)**, me kërkesë, telefon + PC: u hoq krejt koncepti 1–5 copë (`eshtePak`, `ops.pragu`,
   `PRAGU_PAK`, filtri `data-f="pak"`, KPI, ngjyra portokalli `.pak`/`--near`/`sasia--pak`). Mbetet vetëm "Sasi 0" (e kuqe).
   PC: karta "Sasia më e ulët" → **"Pa stok"** (`#permbTeUleta`, sasi 0, më të ndryshuarat lart, numri te `#permbPaStokNr`,
   "Shih të gjitha" → filtri `zero`); 3 KPI. Telefoni: karta e kryefaqes ka [Folderat, Sasi 0, Të skaduara] (afatet e
   skaduara + pa datë, nga `StokuAfatet.numero(afatet)`). Renditja "Sasia: nga më e vogla" mbetet (s'është "sasi e ulët").

0000000. **ANËSORJA E PC-SË (v133)**, me kërkesë: u hoq ⚙ te karta e llogarisë (rreshti "Cilësimet" i anësores mori id-në
   `#btnOpsione`); u hoq `#btnImport` ("Importo nga Excel / CSV") nga `.anesore-fund` (importi i stokut: menyja e
   folderit "Importo në këtë folder…" + Ctrl+I); u hoq cilësimi "Kufiri i sasisë së ulët" (`#opsPragu`) — `ops.pragu`
   mbetet fiks 5 (si `PRAGU_PAK` te telefoni), vlera e ruajtur injorohet.

0000000. **"E MADHE" NË PC + BUTONI CILËSIMET (v132)**: me `madhesia: 'e_madhe'` pc.html vinte `zoom: 1.12` te `body` →
   `.trupi` (100dvh) bëhej 12% më e lartë se ekrani; `body` ka `overflow: hidden`, prandaj kur fokusi kthehej te butoni
   poshtë (p.sh. pas mbylljes së Cilësimeve) shfletuesi e zhvendoste faqen lart dhe s'kishte kthim me scroll (foto e
   përdoruesit: pa logo/kërkim, KPI të prera). Tani zoom-i vendoset te `.trupi > aside`, `.trupi > main`, `.mbulese > *`,
   `.toast` (JO te body dhe jo te `.menu`, që pozicionohet me koordinatat e mausit); anësorja 296/278/260/246px me
   E madhe; `.ops-dlg` lartësia `min(700px, 92vh - 24px)` (me E madhe ndahet me 1.12). Telefoni s'e kishte problemin
   (faqja = ekrani, u mat). Zvarritësi (`zv-lib.js`) kontrollon tani edhe "faqja më e lartë se ekrani" dhe `scrollY > 0`.
   PC: rresht "Cilësimet" (`#btnCilesimetAnes`) te `.anesore-fund`, pranë ikonës ⚙ te karta e llogarisë.

0000000. **APPLE WATCH (v131)**: iPhone (iOS 16.4+, Stoku i shtuar në ekranin bazë nga Safari) merr Web Push nga i njëjti
   Worker; Apple Watch i pasqyron vetë (Watch → Njoftimet → "Mirror iPhone Alerts From" → Stoku). Ndryshime: JWT VAPID
   me afat 1 orë (Apple refuzon afat të gjatë; ruhet deri 10 min para skadimit); `sw.js` në Apple (iPhone/iPad/Safari)
   tregon GJITHMONË njoftim për çdo push (përndryshe Apple e anulon regjistrimin); `fetch` pa `keepalive`. Cilësimet →
   Njoftimet: karta "Njoftimet në orë" me `#segOra` (Galaxy Watch / Apple Watch, zgjidhet vetë sipas pajisjes).
   Testi: `sw-push-ios.js` (UA i iPhone-it në nivel shfletuesi, që ta shohë edhe SW-ja).

0000000. **NJOFTIMET PUSH TË CHAT-IT + ORA (v130)**: mesazhet e chat-it vijnë si njoftim edhe kur Stoku është krejt i mbyllur.
   - Serveri: `worker/stoku-push.js` (Cloudflare Worker "stoku-push" → `https://stoku-push.mendurb.workers.dev`), pa varësi.
     Secrets: `VAPID_PUBLIC`, `VAPID_PRIVATE` (VETËM te Cloudflare, kurrë në repo), `VAPID_SUBJECT`. POST `/chat {id}` me
     `Authorization: Bearer <ID token i Firebase>`: lexon `ekipa_chat/{id}` me tokenin e dërguesit (Firestore REST → rregullat
     vlejnë), kërkon `uid` = dërguesi dhe `koha` < 3 min, lexon `ekipa_push` dhe dërgon Web Push (RFC 8291 aes128gcm + VAPID
     RFC 8292) secilës pajisje përveç dërguesit (një herë për endpoint; 404/410 → fshihet). POST `/prove {vonesa}` → vetëm te
     pajisjet e veta (me vonesë deri 10 s, që të fiket ekrani). GET → `{ok, celesat}` (kontrolli i shëndetit).
   - Klienti (`ekipa.js` → krijoCloud): `aktivizoPush()` (me leje: `pushManager.subscribe` me `PUSH_VAPID`, shkruan
     `ekipa_push/{uid}_{hash}`; rishkruan vetëm kur ndryshon ose çdo 7 ditë), `caktivizoPush()` (në dalje), `pushAktiv()`
     (pajisja e regjistruar + Worker-i u përgjigj mirë brenda 7 ditëve — vetëm atëherë hiqet njoftimi lokal i chat-it, pa
     dyfishim; pa Worker punohet si më parë), `provoPush()`. Pas çdo mesazhi të dërguar (edhe nga radha offline) →
     `/chat`. Thirret vetë kur qasja në ekipë është 'ok' dhe pas dhënies së lejes.
   - `sw.js`: `push` → `showNotification` (badge `logo/badge-96.png` monokrom, vibrim, veprimi "Hap chat-in", url sipas
     platformës: pc → `pc.html#/ekipa/chat`); nëse dritarja e Stoku-t është përpara dhe aktive, chat-i s'nxjerr njoftim.
   - Telefoni: Cilësimet → **Njoftimet** (`data-faqe="njoftimet"`): gjendja (Aktive / kur është hapur / të fikura /
     të bllokuara / s'mbështeten), "Aktivizo njoftimet", "Dërgo njoftim provë" (8 s), udhëzimi për Galaxy Watch (Galaxy
     Wearable → Njoftimet → Njoftimet e aplikacioneve → Stoku). Ora i pasqyron vetë njoftimet e sistemit të telefonit.
   - Testet (scratchpad): `push-test.js` (dy përdorues, Firestore i simuluar me rregullat e reja), `sw-push.js` (SW i
     vërtetë, CDP `ServiceWorker.deliverPushMessage`), `wp/prova.mjs` (Worker-i: enkriptimi verifikohet me `http_ece`).

0000000. **KONTROLLI I PLOTË (v129)**: zvarritës automatik (379 klikime në çdo buton, tel + PC) pa asnjë gabim JS, kontroll
   i kontrastit (tel + PC, i çelët + i errët), 23 testet e regresionit në rregull. Rregullime:
   - `.af-sink` (reja e sinkronizimit te Afatet) kishte ende stilin e header-it blu (e bardhë mbi të bardhë) → stil i ri te stoku.css.
   - Te folderi (telefon) sasia 0 = `.sasia--zero` (e kuqe), 1–5 = `.sasia--pak` (portokalli), me `PRAGU_PAK` si te kryefaqja.
   - Faqet e plota të mbyllura (`#dlgOpsione`, `.faqe-e-plote`) marrin `visibility: hidden` (me vonesë pas animacionit):
     Tab-i/skaneri s'futet më në fusha të fshehura.
   - PC: numrat/titujt e anësores me `--sb-muted` (ishin `--sb-faint`, kontrast i ulët).
   - Telefoni: u hoq "Versioni për kompjuter" nga Cilësimet (+ `.lidhje-pc`).

0000000. **CILËSIMET E REJA + AFATET ME NGJYRA (v128)**:
   - U HOQËN "Ngjyra kryesore" (telefon + PC) dhe "Motivi i sfondit" (telefon): markup, CSS, JS dhe `data-aksent`/`data-sfond`
     s'vendosen më (opsionet e vjetra `aksent`/`sfondi` në localStorage injorohen). Stoku ka vetëm blunë e dizajnit.
   - Telefoni (index.html, `#dlgOpsione`): karta e profilit `#opsProfil` (avatari, emri, statusi i sinkronizimit), grupe
     si karta (`.ops-grupi`, `.ops-grupi-titull`) me ikona me ngjyrë (`.ngj-blu/vjollce/portokalli/gjelber/roze/gri/kuqe`,
     tokenat `--sb-ic-*` te stoku-tokens.css), "Çka ka të re" (`#opsTeRejat`, 6 versionet e fundit) dhe versioni në fund.
     Pamja: shembull i një karte afati + tema me mostra (`.ops-tema`/`.ops-mock`) + madhësia "Aa". Skenimi: rreshta me
     ikonë dhe shpjegim. Lista: rreshta me rreth (`#rendiLista`) që ndryshojnë select-in e fshehur `#opsRendi`.
     Llogaria: avatari + statusi, emri/fjalëkalimi në një kartë, "Dil nga llogaria". `rregulloVijatNdarese()` punon
     edhe brenda `.ops-grupi`. CSS: seksioni "Cilësimet (v128)" te css/stoku.css.
   - Kompjuteri (pc.html): dialogu `.ops-dlg` (940px): menyja majtas me profil, ikona dhe "Çka ka të re"; faqet me
     titull + karta; tema/dendësia/madhësia me mostra (`.ops-zgjedhje`). CSS te css/stoku-pc.css.
   - Afatet: kartat e telefonit dhe rreshtat e tabelës në PC kanë ngjyra të lehta sipas statusit (tokenat
     `--sb-card-exp/near/ok/rem` + `-line`).
   - CSS `?v=2`, CACHE `stoku-v128`.

0000000. **LOGO BARKODI (v127)**: logoja "S me pikë" u zëvendësua me barkodin (nr. 5 nga 20 propozimet): katror
   `#14161b`, 8 vija të bardha, vija e 5-të e verdhë `#f5b942`, plus një vijë e hollë e bardhë (16%) rreth katrorit që
   të duket në temën e errët (jo te PNG-të e aplikacionit). Krejt `logo/` + `icon-192/512.png`, `apple-touch-icon.png`,
   `logo.png` u rikrijuan; referencat kaluan në `?v=3` (index, pc, manifest, sw.js SHELL, porta.js?v=119,
   njoftimet.js?v=119). Fjala "stoku" në `stoku-logo(-dark).svg` mbeti e njëjtë.

0000000. **PAMJA E RE (v126), nga Claude Design ("Stoku Premium" / "Stoku PC", paketa "stoku_publikimi"), DIREKT te
   Stoku (telefon + kompjuter). Beta (/beta/, v124–v125) U HOQ me kërkesë të përdoruesit ("Heke beta").**
   - Skedarët: `css/stoku-tokens.css` (fontet Onest + JetBrains Mono nga `fonts/`, ngjyrat e temës së çelët dhe të
     errët: tema e errët = `html[data-tema="dark"]`, që e vendos vetë aplikacioni nga cilësimi Tema; ngjyrat e
     aksentit jo-blu vijnë nga `--primar`), `css/stoku.css` (telefoni, gjithçka nën `html.sb`), `css/stoku-pc.css`
     (kompjuteri, nën `html.sbp`). Ngarkohen PAS stilit të brendshëm dhe e mbishkruajnë atë (variablat e vjetra
     `--sfond`, `--tekst`, `--karta`… marrin vlerat e tokenave). Ngjyrat VETËM nga tokenat `var(--sb-…)`.
   - Logo e re (S me pikë të verdhë): `logo/` (svg + favicon + maskable); `icon-192.png`, `icon-512.png`,
     `apple-touch-icon.png`, `logo.png` u zëvendësuan (me `?v=2` kudo: SW i kopjon skedarët me të njëjtën adresë
     nga cache-i i vjetër, pa `?v` të ri telefonat do mbanin ikonat e vjetra). Hyrja (porta.js) me `logo/stoku-logo(-dark).svg`.
   - Telefoni (index.html): header i çelët me logo katrore + emri i llogarisë (`#logoSlika` = `.sb-brand`); kryefaqja
     `vizatoKryefaqen()` brenda `#folderaLista` (karta e errët me numrat, "Folderat" + "+ Folder i ri", katrori me ngjyrë
     te folderat, "Ndryshuar së fundi"); folderat mbeten rrjetë (zvarritja punon). Afatet: "Fotografo fletën" e madhe +
     galeria, Shto, "Excel" me menu (`#afExcel` → `#afImporto`/`#afEksporto`), filtrat me numra, karta me kutinë e
     ditëve `kutiaEDiteve()` (edhe te Ekipa). "Afat i ri": karta e errët e skanimit (barkodi + emri), datat e shpejta
     (1 javë, 2 javë, 1 muaj, 3 muaj) + "Skadon për N ditë", sasia − / +, "Ruaj afatin"; Anulo lart djathtas.
     Dialogët si "bottom sheet". Pragu "Sasi e ulët" në telefon = 5 (s'ka cilësim).
   - Kompjuteri (pc.html): header-i blu U HOQ; logo + "Kërko kudo" (Ctrl K) në krye të anësores, menyja lëviz
     (`.sbp-menyja`), poshtë: Importo, Shkurtoret, "Tema: E çelët/E errët" (`#sbpTema`, ndërron `ops.tema`) dhe
     karta e llogarisë (`#btnLlogaria` me avatar, `#btnOpsione` ingranazhi, `#sinkStatus`). Përmbledhja: 4 numrat e
     dizajnit (kartela e errët "Produkte gjithsej" + "+N sot", Sasi e ulët, Sasi 0, Të skaduara në raft), 3 kartat.
     Ngjyrat e folderave me radhë `ngjyraEFolderit()`/`folderCip()` (anësore, shirita, tabela). Tabela: sasia me ngjyrë
     (pa "Pa stok"/"E ulët"), filtrat si "chips". Afatet: pa rreshtin e numrave, numrat te filtrat (me pikë ngjyre),
     "Grupo sipas furnizuesit" si çelës, "Shëno të hequr" (butoni i errët). Ekipa: skedat me vijë poshtë.
   - **Kthimi mbrapa** (nëse duhet pamja e vjetër): gjendja para ridizajnit = commit `b66a98b` (main pas PR #66, v125).
     Tag-u `para-ridizajnit` s'u pranua nga proxy-ja e git-it. Kthimi: rikthe skedarët nga `b66a98b` dhe rrit CACHE te sw.js.
   - Mbeti me vendim të përdoruesit: kolona "Ditët e mbetura" (jo "Çfarë duhet bërë" e dizajnit), teksti i afatit
     (pershkrimi) në telefon.
   - /beta/: `beta/index.html` vetëm e kthen te Stoku dhe çregjistron SW-në e betës; `beta/sw.js` fshin cache-t
     `stoku-beta-*`, çregjistrohet dhe i kthen dritaret te `../`. sw.js i rrënjës i fshin krejt cache-t e tjera dhe
     s'e trajton /beta/ (që faqja e ridrejtimit të mos ruhet si index.html).
   - Testet (scratchpad): `tel-shot.js` (BW, TEMA), `pc-shot.js` (PW, PH, TEMA, FAQET), `dlg-shot.js` (krejt dialogët,
     TEMA) + `flete.js` (fletë kontakti), `dizajn-funk.js` (zvarritja, sasia − / +, datat, tema, Ctrl K, KPI),
     `swtest/sw-test3.js` (përditësimi v125 → v126), `sw-root.js` (pa internet), `md-shot.js` (PDA, "E madhe", dendësia),
     `porta-shot.js`. `audit.js` u përditësua (Excel te afatet në PC hap dialogun e muajit; s'ka më "Lajmërova").

000000. **v122, kërkesë e përdoruesit:** Ekipa tregon praninë me IKONA (jo tekst): `EK.praniaIkone()` në ekipa.js
   (telefon/monitor + pikë e gjelbër kur është online; wifi-off gri + koha kur s'është), klasa `.ek-prania.on/.off`
   në të dy faqet. Te telefoni, shkronjat e afateve janë në madhësinë e VJETËR (përdoruesi s'i deshi më të mëdha);
   **v123: edhe NUMRAT u kthyen si para v121** (fonti i zakonshëm, madhësitë e vjetra, telefon + PC); fonti
   `numrat.woff2` (StokuNumrat) u fshi krejt, edhe nga SHELL i sw.js. MOS I RIKTHE fonte/madhësi të reja pa pyetur. Kolona "Çfarë duhet bërë" u bë "Ditët e mbetura" (`AF.ditetEMbetura()` →
   {para, nr, pas}, qeliza `qelizaEDiteve()` në pc.html; "Skadoi para" del si rresht i vogël mbi numrin); nën datë
   s'shfaqen më ditët (përveç Pultit). Nën 1180px fshihet kolona "Statusi" te #afTabela/#ekTabela që emri të mos zhduket.

00000. **Afatet (v121), kërkesë e përdoruesit:** U HOQ krejt lajmërimi i furnizuesit nga UI ("Lajmëro furnizuesin", "…sa më
   parë", butoni "Lajmërova", "Shëno si të lajmëruara", kolonat e Excel-it). MOS I RIKTHE pa pyetur. (Fusha `lajmeruarSe`
   mbetet në të dhënat e vjetra, s'përdoret.) Te v122 u hoqën edhe "Dërgo listën" (tel) dhe "Kopjo mesazhin për
   furnizuesin" (PC), bashkë me `mesazhiFurnizuesit` në afatet.js. MOS I RIKTHE pa pyetur. (Fonti i numrave i v121
   u hoq te v123 me kërkesë të përdoruesit; te PC tekstet e tabelës së afateve mbetën pak më të mëdha.)
0000. **Afatet: importi nga Excel + muajt (v120)**: logjika e përbashkët në `afatet.js`: `muajiNgaEmri` ("Nëntor2" → 11,
   numrat/shenjat harrohen; "Marketi" s'është muaj), `dataNgaQeliza` (serial Excel, tekst, ose vetëm dita + muaji i
   fletës), `hamendesoKolonatEAfateve` (sipas titujve ose përmbajtjes), `planiImportitAfateve` (ekzistuese = i njëjti
   barkod/emër + datë, kalohen; të përsëriturat bashkohen, sasitë mblidhen), `afatetNgaPlani`, `muajtELista`,
   `celesiMuajit`. PC: `#afBtnImport` → `#dlgAfImport`, filtri `af.muaji` (`#afMuajt`), eksporti `#dlgAfEksport`.
   Telefon: `#afImporto`/`#afEksporto`, `afMuaji`, `#dlgAfImport`, muaji te `#dlgAfExcel` (`axKrejt`). Filtri i
   muajit është sipas DATËS SË SKADIMIT (jo foldera). Testet: `import-af-njesi.js`, `import-af-pc.js`, `import-af-tel.js`.
000. **"Çka ka të re" (v119)**: shfaqet me `tregoTeRejatKurGati()`: jo kur faqja është në sfond, jo kur një service
   worker po instalohet (pret rifreskimin); shënohet si e parë (`stoku:te-rejat:pare`) VETËM kur dritarja mbyllet
   (MutationObserver te `#dlgTeRejat`), jo kur shfaqet. Më parë rifreskimi i përditësimit e zhdukte dhe s'dilte më.
   Testi me service worker real: `swtest/sw-test2.js` (scratchpad, server në portin 8766).
00. **Tabelat e PC-së me `table-layout: fixed`**: kolona e emrit s'ka gjerësi, merr çka mbetet. Nëse kolonat fikse
   i kalojnë gjerësisë së tabelës, emri ZHDUKET pa asnjë gabim (ndodhi te 1024–1280px, v118). Kur shton kolonë
   fikse, kontrollo me `skano-gjeresi.js` (scratchpad, `GJ=1024,1280,1366`) dhe shto rregull te blloqet
   `@media (max-width: 1440/1366/1180px)` në fund të stilit të pc.html. Rrjetet (grid) me `minmax(0, 1fr)`, jo `1fr`.

1. **Cache-busting është MANUAL dhe i domosdoshëm.** Kur ndryshon një skedar JS të përbashkët
   (`afatet.js`, `bashkimi.js`, `ruajtja.js`, `porta.js`, `njoftimet.js`, `teRejat.js`, `xlsx.js`), duhet
   me dorë:
   - të rrisësh numrin `?v=NN` te çdo `<script src="...">` që e ngarkon (index.html, pc.html) **dhe**
     te lista `SHELL` në `sw.js` **dhe** te `importScripts(...)` në krye të `sw.js` nëse skedari importohet
     atje (afatet.js dhe njoftimet.js importohen nga sw.js).
   - të rrisësh `var CACHE = 'stoku-vNN'` në `sw.js` (numri kryesor i versionit të krejt aplikacionit).
   - **NUK duhet të harmonizosh numrat `?v=` të skedarëve të ndryshëm me njëri-tjetrin** — secili ka
     numrin e vet, i pavarur nga numri i CACHE dhe nga numrat e skedarëve të tjerë. P.sh. tani (shih
     `git log` për numrin aktual) CACHE mund të jetë v9x ndërsa `xlsx.js?v=58`, `bashkimi.js?v=81`, etj.
     Kontrollo numrat AKTUALË me `grep -n "CACHE = \|\.js?v=" sw.js index.html pc.html` para se të fillosh,
     mos supozo bazuar në këtë skedar (mund të jetë vjetëruar).
   - Nëse harron ndonjë nga këto, telefonat/kompjuterat me app-in e instaluar (PWA) do të vazhdojnë të
     përdorin kopjen e vjetër të ruajtur, sepse service worker-i shërben nga cache.

2. **Përditësimi automatik (që nga versioni ~91):** aplikacioni tani e kontrollon vetë në sfond (në hyrje,
   kur rikthehesh në skedë, dhe çdo 30 min) a ka version të ri të `sw.js`. Nëse ka, e shkarkon dhe **rinis
   vetë faqen** në çastin e parë të qetë (pa dialog të hapur, pa fushë ku po shkruhet, pa ruajtje në cloud
   në pritje) ose sapo kalon në sfond. **Kjo do të thotë: pas çdo merge në `main`, brenda ~10 minutash
   (koha e cache-it HTTP të GitHub Pages) çdo pajisje e hap vetë versionin e ri, pa u dashur me e mbyllë
   dhe rihapë me dorë.** Kjo ishte kërkesë eksplicite e përdoruesit (s'donte "background sync" për vetë
   idenë e sfondit — donte thjesht mos me pritë deri sa cache të skadojë vetë).

3. **"Çka ka të re" (teRejat.js):** sa herë shton një ndryshim që ia vlen përdoruesi ta dijë (veçori e re,
   përmirësim i dukshëm), SHTO NJË HYRJE në krye të `LISTA` në `teRejat.js`, me `v` = numri i ri i CACHE,
   `data`, `titulli` i shkurtër, dhe `pikat` — fjali të thjeshta për punëtorë/menaxhere, jo teknike, në
   shqip. Kjo shfaqet automatikisht si dritare "Çka ka të re" në hyrje të parë pas versionit të ri.
   **Që nga v109: `platforma: 'tel'` ose `'pc'`** te hyrjet që vlejnë vetëm për njërën (p.sh. "Kompjuteri: …"
   → `'pc'`); pa `platforma` = të dyja. Telefoni thërret `teRejatPas(v, 'tel')`, PC-ja `teRejatPas(v, 'pc')`
   — kërkesë e përdoruesit: "në telefon mos i shfaq të rejat e PC-së, dhe anasjelltas".

4. **Firebase (projekti `stoku-appi`):**
   - Auth me emër përdoruesi (jo email): shndërrohet vetë në `emri@stoku-app.local` për Firebase Auth,
     përdoruesi kurrë s'e sheh/shkruan email.
   - Firestore, `initializeFirestore(app, { ignoreUndefinedProperties: true })`.
   - **Sharding:** dyqani (produktet + afatet) NUK është në një dokument të vetëm (kufiri 1MB i Firestore),
     por i ndarë: `dyqane/{uid}` (kryesori: foldera, fshira, rendiKoha, numri i pjesëve) +
     `dyqane/{uid}/pjeset/p0..pN` (produktet/afatet, ~600KB/pjesë). Logjika është në `ruajtja.js`.
     Kompatibël prapa: dokument i vjetër (para sharding) lexohet dhe migrohet vetë.
   - `dyqane/{uid}/fletet` — fletët e fotografuara në telefon, dërguar për kontroll në PC (jo hapen
     automatikisht, del si njoftim/kartë).
   - Rregullat e Firestore i mban dhe i vendos vetë përdoruesi (unë s'kam akses direkt); duhet lejuar
     nënkoleksioni `pjeset` dhe `fletet`, plus rregulla ekzistuese për `perdoruesit/{uid}` dhe admin
     (`mendurberisha`). **Mos i propozoj kurrë rregulla që heqin admin-in ose `perdoruesit`.**
   - **Që nga "Ekipi" (v105):** klienti SHKRUAN vetë te `perdoruesit/{uid}` (`{perdoruesi, kycurSe}` — kurrë
     `emri`) në çdo `regjistrohu`/`hyr`/`onAuthStateChanged` (pa dyfishim: `regjistroPerdoruesin` mban një
     premtim për uid, v110).
   - **Që nga v110 dyqani (`dyqane/{uid}` + `pjeset`) lexohet sërish VETËM nga pronari dhe admin-i.** Kolegët
     s'e lexojnë më stokun e tjetrit: Ekipa lexon `ekipa_afatet/{uid}` (përmbledhje vetëm e afateve, shih pikën 10).
     Shih rregullat aktuale në fund të këtij skedari.
   - **ruajtja.js (v110):** një pjesë rishkruhet vetëm nëse ndryshoi — krahasimi bëhet me `pjesaKanonike()`
     (fushat e renditura + listat pa rend), sepse Firestore i kthen fushat me rend tjetër nga objekti lokal
     (me `JSON.stringify` çdo sinkronizim i rishkruante KREJT pjesët dhe çdo pajisje i shkarkonte sërish).
     Leximet e pjesëve në transaksion bëhen njëkohësisht (`Promise.all`).
   - **S'kam Firebase real as pajisje reale për testim.** Krejt testimi bëhet me Playwright + mock
     `window.__stokuCloud` (shih "Testimi" poshtë).

5. **Bashkimi i të dhënave (bashkimi.js):** LWW (last-write-wins) sipas kohës (`prekurSe`/`ndryshuarSe`);
   fshirjet ruhen si "tombstones" (kohë fshirjeje) 120 ditë, që një pajisje me kopje të vjetër të mos
   "ringjallë" diçka të fshirë; asgjë që thjesht mungon (pa u fshi qëllimisht) s'fshihet kurrë.
   **Pastrimi (v113):** `bashko()` i pastron vetë hyrjet (`pastroFolderat`/`pastroProduktet`/`pastroAfatet` — rreshtat
   null/pa id hiqen, sasia tekst → numër, barkodi numër → tekst); faqet i përdorin edhe kur lexojnë localStorage dhe
   kur marrin gjendjen e cloud-it "ashtu siç është" (pajisje e re). Më parë një `null` te folderat e rrëzonte telefonin.
   Testi: `fuzz-te-dhena.js` (scratchpad). "Dil" pa internet paralajmëron (porta i fshin të dhënat lokale kur hyn
   llogari tjetër).
   Dy ndryshime të njëkohshme të sasisë së TË NJËJTIT produkt nga dy pajisje: fiton më i riu (s'mblidhen) —
   vendim i qëllimshëm (bashkimi me 3 anë do të kërkonte "bazën" për çdo produkt dhe rrezikon dyfishime).
   **Dëgjuesi i cloud-it (v110, tel `__remoteNePritje` / PC `sink.remoteNePritje`):** një gjendje nga cloud-i
   që mbërrin ndërsa ruajtja jonë është në rrugë NUK hidhet më — ruhet dhe bashkohet sapo mbaron ruajtja
   (më parë ndryshimi i një pajisjeje tjetër, i ruajtur menjëherë pas nesh, s'shfaqej deri në ndryshimin e
   radhës). Kur pret vetëm kohëmatësi i ruajtjes, gjendja e cloud-it bashkohet menjëherë (bashkimi s'humb
   asgjë lokale). Testi: `sink-pritje.js` (scratchpad).

6. **Porta (porta.js):** ekran hyrjeje i detyrueshëm para faqes kryesore (telefon dhe PC). Lejon punë pa
   internet vetëm nëse kjo pajisje ka hyrë më parë. Kur hyn një llogari tjetër në të njëjtën pajisje, të
   dhënat lokale të llogarisë së mëparshme hiqen (janë të ruajtura në cloud-in e saj).
   **v115 ("userat s'po mund të kyçen"):** Firebase v12 kërkon ES2020 (Chrome/WebView 80+, Safari 13.1+) —
   në shfletues të vjetër moduli s'ngarkohet fare; porta e zbulon (`SHFLETUES_I_VJETER`, provë me `?.`/`??`)
   dhe thotë "përditëso Chrome / Android System WebView", jo "s'ka internet". Kur Firebase vonon (>7 s),
   mesazhi është "lidhja po zgjat" dhe "Hyr" PRET deri 25 s (`pritCloudin`) në vend që të dështojë menjëherë.
   Gabimet e panjohura tregojnë kodin (p.sh. "(auth/…)") që përdoruesi ta raportojë. Nëse shkrimi i
   `stoku:pronari-uid` dështon (memoria plot) gjatë ndërrimit të llogarisë, pronari zbrazet → pa rifreskime
   pa fund. Testi: `porta-v115.js` + `porta-test.js` (scratchpad). Kujdes: me rregullat v110+ një llogari e re
   HYN normalisht, por Ekipa i thotë "Në pritje të miratimit" derisa administratori ta pranojë — v115 i tregon
   adminit një baner "X pret miratimin · Prano" në krye të Pultit (tel + PC). Migrimi (një herë) tani i pranon
   krejt llogaritë që mungojnë, jo vetëm kur `ekipa_anetaret` është bosh. Testi: `kerkesat-v115.js`.

7. **Butoni "mbrapa" i Android-it / historia e shfletuesit** (index.html): çdo "shtresë" e hapur (folder,
   dialog, kamerë, tab) i shton një hyrje historisë; "mbrapa" mbyll vetëm shtresën e fundit, kurrë s'del
   nga app-i. Logjika: `niveletEHapura()`, `sinkronizoHistorineEDritareve()`, `ANULO_SIPAS_DIALOGUT`.
   Kur shtohet një dialog/tab i ri, duhet përfshirë në këtë logjikë (shiko si janë `dlgTeRejat`,
   `dlgNjoftimet` etj. në `ANULO_SIPAS_DIALOGUT`).

8. **Shiriti me tabe (telefon, që nga v90; 4 tabe që nga v105):** navigimi kryesor në telefon tani është
   4 tabe poshtë ekranit (Stoku / Afatet / Ekipi / Cilësimet), jo butona në kokë. Shiriti fshihet
   automatikisht brenda një folderi, te kamera, te leximi i fletës, dhe kur një fushë ka fokusin
   (tastiera hapur). Shiko `#tabet` në CSS/JS të index.html nëse ndryshon navigimin.

9. **"Opsionet" quhet tani "Cilësimet"** (që nga v90) — mos e kthe mbrapsht pa u pyetur.

10. **"Ekipa" (v105 si "Ekipi"; rindërtuar krejt në v109; siguria në v110).** Tab/seksion për llogaritë e Stoku-t
    si një ekip i vetëm (s'ka ftesa/grupe — kërkesë eksplicite). **Vetëm afatet, jo stoku** (v109, kërkesë e
    përdoruesit).
    - **Anëtarësia me miratim (v110):** regjistrimi është i hapur për këdo, prandaj një llogari e re e sheh Ekipën
      vetëm pasi ta pranojë administratori (`mendurberisha`) — `ekipa_anetaret/{uid}` (e shkruan vetëm admin-i).
      Llogaria në pritje sheh "Në pritje të miratimit"; stoku/afatet e saj punojnë normalisht. Admin-i sheh
      kërkesat te Ekipa → Anëtarët ("Prano" / "Prano krejt"), shenjë te tabi/anësorja dhe një njoftim; "Hiq nga
      ekipa" (tel: poshtë listës së anëtarit; PC: kolona e fundit te Anëtarët). **Migrimi:** herën e parë që
      aplikacioni i admin-it gjen rregullat e reja dhe `ekipa_anetaret` bosh, i pranon krejt llogaritë ekzistuese
      njëherësh (shënohet `perdoruesit/{admin}.ekipaMigruarSe`, bëhet vetëm një herë). "X u bashkua me ekipën" te
      aktiviteti e shkruan admin-i kur pranon (`anetariUid`/`anetariEmri`), jo më llogaria e re.
      **Me rregullat e vjetra** (para se përdoruesi t'i vendosë): `ekipa_anetaret` s'lexohet → `anetaresia =
      'pa-rregulla'` → gjithçka punon si në v109 (krejt llogaritë = ekipa, afatet nga dyqanet).
    - **`ekipa_afatet/{uid}` (v110):** përmbledhja e afateve të secilit (`permbledhjaEAfateve`: vetëm fushat që
      duhen, afatet në raft + të hequrat e 40 ditëve, ≤700 KB), e publikon pronari pas çdo sinkronizimi të
      suksesshëm (`ekK.publikoAfatet(afatet)`, vetëm kur ndryshon nënshkrimi). Ekipa e dëgjon në kohë reale.
      Koleg pa përmbledhje (s'e ka hapur ende versionin e ri) → provohet dyqani i tij (vetëm me rregullat e
      vjetra/admin); ndryshe "Pa të dhëna ende".
    - **Radha e dërgimit (v110):** aktiviteti, chat-i dhe njoftimet shkruhen me `setDoc` me id të caktuar dhe
      ruhen te `stoku:ekipa:radha:{uid}` derisa serveri t'i pranojë → pa internet s'humbin, edhe nëse
      aplikacioni mbyllet. Rregullat lejojnë vetëm krijimin, kështu një ridërgim i së njëjtës id refuzohet (s'ka
      dyfishime) dhe hiqet nga radha. "Unë e hoqa" pa internet: "njoftohet sapo të ketë internet".
    - **Emrat s'falsifikohen (rregullat v110):** `emri` te aktiviteti/chat-i/njoftimet dhe `perdoruesi` te
      `perdoruesit/{uid}` duhet të jenë = emri i llogarisë (`request.auth.token.email`). Admin-i mund të fshijë
      çdo mesazh të chat-it.
    - Heqja e mbivendosur (`mbivendosHeqjen`) vlen vetëm për afate të SKADUARA — njësoj si `duhetZbatuarHeqja`.
    - **Administratori 100% (v112)** — vetëm `mendurberisha` (`ekK.eshteAdmin()`): (1) pamja "Stoku" (tel: çipi
      `#ekChipStoku`, PC: segmenti `#ekSegStoku`, `#/ekipa/stoku`) — stoku i plotë i secilit, vetëm lexim, + Excel
      (`fletetEStokut`); (2) te afatet e kolegëve: "Shëno të hequr"/"Ktheje"/"Fshije" (`adminNdryshoAfatin` →
      `__stokuCloud.ndryshoDyqaninEPerdoruesit(uid, fn)` = transaksion direkt në dyqanin e tij, `ndryshoAfatinNeGjendje`
      me `ndryshuarSe`/tombstone që bashkimi te pronari ta pranojë; pastaj ripublikon `ekipa_afatet/{uid}` dhe e
      njofton pronarin `lloji:'admin-afat'`); (3) te Anëtarët: leja +/- për secilin (`perdoruesit/{uid}.sasiaShpejte`,
      `false` = e hequr qëllimisht — "fara" me emër s'e rikthen; lokalisht `stoku:leja:sasia-shpejte = '!uid'`; vlen
      herën tjetër që hapet aplikacioni); (4) njoftim për krejt ekipën (`lloji:'lajmerim'` te zilja e secilit + aktiviteti)
      dhe "Pastro krejt chat-in/aktivitetin". Testi: `ekipa-admin-test.js` (scratchpad). Telefon: tabi i tretë `#btnEkipi`/`#dlgEkipi`; PC: seksioni i tretë i akordionit
    (`#btnAkordEkipi`) me nën-zëra `[data-ek]`, faqja `#pamjaEkipi`, adresa `#/ekipa[/<nën-pamja>]`
    (`#/ekipi` i vjetër pranohet). ID-të e brendshme mbetën "ekipi" — vetëm tekstet u bënë "Ekipa".
    - **`ekipa.js` (i ri, i përbashkët tel+PC)**: (1) `krijoCloud(fs, db, auth, platforma)` → `__stokuCloud.ekipa`
      (prania, aktiviteti, chat-i, njoftimet personale); (2) funksione të pastra të testueshme me node
      (`kohaRelative`, `eshteOnline`, `kalendari`, `statistikat`, `tekstiNgjarjes`, `duhetZbatuarHeqja`…);
      (3) `krijoKontrollues(o)` — mban gjendjen + dëgjuesit; faqet (index/pc) VETËM vizatojnë kur thirret
      `o.ndryshoi(cfare)`. Çdo ndryshim logjike bëje TE ekipa.js, jo dy herë.
    - **Firestore**: `perdoruesit/{uid}` (+ `aktivSe`, `online`, `platforma` për praninë — rrahje çdo 90 s kur
      aplikacioni është përpara; "online" = `online:true` dhe rrahja < 4 min), `perdoruesit/{uid}/njoftimet`
      (njoftimet personale; pronari i lexon/shënon `lexuar`), `ekipa_feed` (aktiviteti), `ekipa_chat`.
      Asnjë indeks i përbërë s'nevojitet (vetëm `orderBy('koha')` ose `where('lexuar','==',false)`).
    - **Dyqani i secilit mbetet i PRONARIT.** "Unë e hoqa" te një afat i SKADUAR i kolegut: shkruan një
      njoftim te `perdoruesit/{pronari}/njoftimet` + një ngjarje te `ekipa_feed`. Aplikacioni i pronarit (kur
      hapet, ose menjëherë nëse është hapur) e zbaton vetë (`zbatoHeqjetEKolegeve` tel / `ekZbatoHeqjet` PC):
      `statusi:'hequr'`, `hequrNga` = emri i kolegut — VETËM nëse `duhetZbatuarHeqja()` (afati ka skaduar
      vërtet dhe s'është ndryshuar pas heqjes). Deri atëherë, të tjerët e shohin si "të hequr" nga aktiviteti
      (`mbivendosHeqjen`). Kështu askush s'ka nevojë për leje shkrimi te dyqani i tjetrit.
    - **Aktiviteti** mbushet nga: `shenoHequr`, `shenoLajmeruar`/lista e furnizuesit, `riktheAktiv`, afatet e
      reja (mblidhen 20 s → "shtoi N afate"), anëtar i ri. Afatet e kolegëve lexohen (jo dëgjohen) kur hapet
      Ekipa, dhe rifreskohen vetëm për kolegun që ka një ngjarje të re (stoku ndryshon shpesh — s'ia vlen).
    - **Zilja** = njoftimet personale; **njoftim i sistemit** vetëm kur aplikacioni është HAPUR në sfond (s'ka
      server/FCM — kur aplikacioni është krejt i mbyllur, njoftimi del te zilja herën tjetër që hapet).
      SW-ja (`notificationclick`) i dërgon dritares `hap-ekipa` (tel: `#ekipa-<pamja>`, PC: `#/ekipa/…`).
    - **Dizajni "Pulti" (v114, opsioni A nga 5 dizajne që përdoruesi i zgjodhi — mos e ndrysho pa pyetur):**
      tel: faqja kryesore e Ekipës = `ekEshteShtepi()` (pamja 'afatet' pa anëtar) → `vizatoPultin()`: koka blu me datën
      (`#ekipiData`), karta e madhe me 3 numrat + shiritin me ngjyra (klik → lista e krejt ekipës me filtër), pllakat me
      ikona (`.ek-pult-pllakat`, `ekPllaka()`), "Online tani" (`.ek-online-rrip`, klik → afatet e atij), "Duhet hequr nga
      rafti" (me "Unë e hoqa") dhe "Skadojnë këtë javë". Në çdo pamje tjetër pllakat dalin si shirit sipër (`#ekMenu`, i
      fshehur te faqja kryesore) dhe `ne-anetar` e bën "mbrapa" të kthehet te Pulti. PC: nën-pamja `pulti` ("Përmbledhja",
      e parazgjedhura; `#/ekipa` = pulti, `#/ekipa/afatet` = afatet) me 4 KPI, tabelën "Duhet vepruar" (`ekRreshtAfati(x, true,
      true)`) dhe listën e anëtarëve djathtas.
    - **Pamjet** (tel: pllakat `#ekMenu`; PC: `.segmente#ekMenu` + anësorja): Afatet (kartat e anëtarëve →
      lista/tabela me "Unë e hoqa"), Aktiviteti, Chat, Kalendari (ngjyra për ditë: e kuqe/verdhë/gjelbër,
      e ndërprerë = të hequra), Anëtarët (online/parë së fundi, pajisja), Statistika. **Chat-i (v111) s'është më çip te menuja:** hapet nga ikona/butoni lart djathtas pranë ziles (`#ekChatBtn`, pika `#ekChatPike`; prekja sërish kthen te pamja e mëparshme) — kërkesë e përdoruesit. Dizajni përdor VETËM pjesët
      ekzistuese (folder-karta, af-numer, af-karta, artikull, af-filtrat / kpi, segmente, tabela, shiritat e
      Përmbledhjes) — 5 dizajne të veçanta u refuzuan si "palidhje" para këtij.
    - Testi me dy përdorues: `ekipa-server.js` (Firebase i simuluar në node, `exposeBinding`) +
      `ekipa-tel-test.js` / `ekipa-pc-test.js` (scratchpad) — agimi në telefon, blerta në PC.
    - **Testi me kodin e VËRTETË (v110):** `fs-server.js` (scratchpad) = Firestore i simuluar me rregullat
      (`rregullat: 'reja'` ose `'vjetra'`); faqet përdorin `ruajtja.js` + `ekipa.js` të vërteta mbi një `fs` të rremë
      (`__stokuCloud` ndërtohet te `DOMContentLoaded`). `ekipa-v110-test.js` (miratimi, migrimi, përmbledhjet,
      radha offline me rihapje, mashtrimet e refuzuara, admin-i) dhe `ekipa-v110-vjetra-test.js` (rregullat e vjetra).

11. **Leja e "sasisë së shpejtë" (butonat +/- te lista) ndjek LLOGARINË, jo emrin (v108).** Më parë ishte e
    lidhur me emrin `albidepo34` në kod — kur ai e ndërroi emrin në `tonnyaliu`, e humbi. Tani: flamuri
    `sasiaShpejte:true` te `perdoruesit/{uid}` + kopje lokale `stoku:leja:sasia-shpejte` (= uid). Emrat në
    `SASIA_SHPEJTE_EMRAT`/`EMRAT_FARE_SASIA` (vetëm `tonnyaliu` që nga v110 — `albidepo34` u hoq, sepse emri u
    lirua dhe kushdo që regjistrohej me të do ta merrte lejen) janë vetëm "farë": sapo llogaria hyn me
    njërin, flamuri ruhet dhe e mban edhe pas çdo ndërrimi emri. Për t'ia dhënë këtë leje dikujt tjetër:
    shto emrin e tij në të dyja listat (index.html + pc.html), ose vendos `sasiaShpejte: true` te dokumenti i tij
    në Firebase. `ndryshoEmrin()` tani përditëson menjëherë `perdoruesit/{uid}.perdoruesi` (lista e Ekipit).
    Rregulla: kurrë mos lidh leje/veçori me emër përdoruesi — përdor uid ose flamur te `perdoruesit/{uid}`.

## Historiku i shkurtër i veçorive kryesore (kronologjik, PR-të kryesore)

- Skanimi i barkodeve: BarcodeDetector nativ (Android), ZXing-WASM me rezolucion të plotë për iPhone
  (html5-qrcode ishte shumë i ngadaltë/i pasaktë për Safari — historia e vjetër).
- Foldera/kategori, eksport Excel (xlsx.js vetjak, pa librari), eksport PDF me etiketa+barkod (JsBarcode).
- Sinkronizim automatik telefon↔PC↔PDA përmes Firebase, me sharding (pika 4 lart) pasi u arrit kufiri 1MB.
- Moduli "Afatet": foto → lexim me AI (Cloudflare Worker, jo në këtë repo) → kontroll nga përdoruesi →
  ruaj. Ngjyra: e kuqe=skaduar, e verdhë=brenda 30 ditësh, e gjelbër=ok, gri=hequr nga rafti.
- "U hoq nga rafti" — buton që del VETËM për produktet e skaduara (jo për "afër skadimit").
- Data e skadimit shkruhet me vit 2-shifror (`DD-MM-VV`, p.sh. `01-12-26` = 2026); pranohet edhe 4-shifror.
- Eksport Excel i afateve të zgjedhura, me zgjedhje të kolonave (checkbox-a, mbahen mend).
- Njoftime push (Notification API) për afatet — 30 ditë para dhe kur skadon, jo më shpesh se 1x/produkt/datë.
- Login i detyrueshëm (porta.js) para faqes kryesore.
- Ridizajnimi i Opsioneve/Cilësimeve në telefon (grupe, ikona me ngjyra) — **u ANULUA** një herë me kërkesë
  të përdoruesit ("palidhje"), pastaj u ri-implementua ndryshe (shirit tabesh) dhe u pranua.
- Shiriti me tabe poshtë ekranit (telefon), riemërtimi "Cilësimet".
- Përditësimi automatik në sfond + "Çka ka të re" (kjo bisedë/PR më e fundit, ~v91).
- Skedar shënimesh `SHENIME.md` (ky skedar).
- Importi i stokut nga foto (faqja kryesore, ikonat lart djathtas): fotografo/zgjidh nga galeria →
  AF.lexoMeAI() (i njëjti endpoint AI si Afatet, me `ekstra: {synim:'stok'}` — Worker-i aktual s'e
  përdor ende, është përgatitje) → kontrollo/korrigjo rreshtat (barkodi+emri+sasia+furnizuesi, jo
  data) → zgjidh folderin (ose "+ Folder i ri…" aty për aty, hap dlgFolder mbi dlgImportStok) → ruaj
  (bashkohet me barkodin ekzistues në atë folder: sasia mblidhet, emri/furnizuesi ekzistues mbeten
  nëse janë vendosur). **Konfirmuar me AI real** (~19 rreshta të lexuar saktë nga një faturë e vërtetë).
  Pas fotos, telefoni pyet "Ku do ta kontrollosh fletën?" (dialogu i përbashkët `dlgKuFleta`, njësoj si
  te Afatet): "Vazhdo këtu" → dlgImportStok si më sipër; "Dërgo në PC" → e lexon këtu (me
  `synim:'stok'`), e dërgon te `dyqane/{uid}/fletet` me `lloji:'stok'`, dhe kompjuteri (i njëjti
  llogari) e hap vetë dialogun ekzistues `dlgLexim` në "modin stok" (`lx.lloji`): heq kolonën e
  datës, shton kutinë e zgjedhjes së folderit (`#lxFolderKuti`/`#lxFolderi`, kujtohet si
  `stoku:import-stok:folderi`), dhe ruajtja (`ruajLeximinStok()`) bashkohet me `produktet` njësoj si
  në telefon. Folderi NUK zgjidhet në telefon para dërgimit — zgjidhet vetëm në anën ku kontrollohet
  (telefon ose PC). (~v94; furnizuesi + dërgo-në-PC janë ~v94, pjesa bazë ~v92-93.)
  **Radhitja e rreshtave në fotot me disa kolona**: udhëzimi (`UDHEZIMI`) i Worker-it (kopja lokale në
  scratchpad, JO në këtë depo) u përditësua për të kërkuar leximin kolonë-për-kolonë (majtas→djathtas,
  secila kolonë lart→poshtë) në vend të rresht-për-rresht përgjatë gjithë gjerësisë. **Kjo ËSHTË
  DEPLOYED** (përdoruesi e konfirmoi "version saved" pas kopjimit të kodit në Cloudflare).
- **Numrat mbi foto** (~v96-97, i njëjti update i Worker-it si radhitja më sipër — **gjithashtu DEPLOYED**):
  Worker-i tani i kërkohet edhe pozicionin `x`/`y` (0..1, fraksion i gjerësisë/lartësisë) të secilit
  rresht në foto — shtuar te `SKEMA`, `UDHEZIMI` dhe të tri format-hints-et (`meWorkersAI`/`meGemini`/
  `meClaude`) të kopjes lokale të Worker-it. `AF.normalizoRreshtin()` (afatet.js) i kalon tej si `r.x`/
  `r.y` (ose `null` nëse mungojnë/kopje e vjetër e Worker-it). Klienti (telefon: `vizatoNumratMbiFoton()`
  në index.html, mbi `#impFoto`/`#lxFoto`; PC: `fotoPamja.vendosNumrat()` në pc.html, si SVG e veçantë
  `lexim-numrat` mbi lapsin, me TË NJËJTIN transform zoom/pan si foto+lapsi) vizaton nga këto koordinata
  një numër (1, 2, 3…, sipas rendit në tabelë/listë) të kuq mbi foto, pranë fillimit të rreshtit — që
  përdoruesi ta krahasojë lehtë rreshtin e tabelës me rreshtin në foto. Rreshtat pa `x`/`y` (shtuar me
  dorë, ose lexuar me kopje të vjetër të Worker-it) thjesht s'kanë numër mbi foto — nuk është gabim.
  **Deri sa Worker-i i ri të vendoset (deploy), fusha `x`/`y` do të vijnë bosh nga AI-ja aktuale dhe
  asnjë numër s'do të shfaqet** — kodi klientit është gati dhe pret vetëm updatin e Worker-it.
- **Furnizuesi i shpikur**: përdoruesi raportoi që AI-ja po vendoste TË NJËJTIN emër furnizuesi (të
  shpikur, s'ekzistonte në fletë) te ÇDO rresht. Udhëzimi (`UDHEZIMI`, fusha `furnizuesi`) u fortësua
  eksplicit: "KURRË MOS E SHPIK... lëre bosh te ÇDO rresht" nëse s'shkruhet askund në fletë.
- **Saktësia e `y`**: me fleta të gjata (50+ rreshta reale), numrat mbi foto dilnin dukshëm mbi rreshtin e
  vet (jo saktë në vijë). Udhëzimi i `y` u bë më eksplicit: "SAKTËSISHT në QENDRËN E SHKRONJAVE, jo maja
  e rreshtit", dhe theksohet të mos llogaritet si distancë e barabartë mes rreshtash (shkrimi dorë s'është
  i barabartë) — çdo rresht të kontrollohet veç e veç.
  **As furnizuesi-i-shpikur, as saktësia e `y` NUK janë ende të konfirmuara si deployed** — ia dhashë
  përdoruesit skedarin e ri (të konsoliduar me krejt ndryshimet deri tash), por s'e kam konfirmimin
  "u ngjit" për këta të dy specifikisht (ndryshe nga radhitja+x/y bazë, që u konfirmua me "version saved").

## Konventat e testimit (S'KA Firebase real, s'ka telefon real)

Meqë s'ka akses te Firebase-i i vërtetë as te pajisje fizike, çdo veçori testohet me **Playwright**:

- **v240: krejt testet janë te `teste/`** (më parë në scratchpad-in e sesionit, që humbte në çdo bisedë të re):
  `bash teste/regresioni.sh > teste/regresioni-vNNN.txt` (rreth 30 min; v387: `regresioni-shpejt.sh`, rreth 15 min). Herën e parë: `(cd teste/npm && npm ci)` dhe
  `(cd teste/wp && npm ci)`. Serveri `teste/server-cloudflare.py` (8765) i shton header-at e Cloudflare (CSP nga
  `CSP_CLOUDFLARE` më lart); `teste/keq/` (8766) është faqja "e huaj" për testin e iframe-it. Testet e reja shkojnë
  te `teste/` dhe te lista e `regresioni.sh`; dalja (`*.png`, `r5-*.txt`) është te `.gitignore`. Shtigjet janë
  relative (`STOKU_DIR`, `__dirname/..`), Playwright nga `teste/pw.js`. Testet e Worker-it krijojnë çelësa prove vetë.
- Server lokal (për prova të shpejta): `python3 -m http.server 8765` (ose port tjetër) brenda rrënjës së repo-s.
- Mock i cloud-it: `page.addInitScript(() => { window.__stokuCloud = { authGati: true,
  perdoruesiAktual: () => ({...}), merr: async () => ({ok:true, gjendja:...}), bashkoDheRuaj: async fn =>
  {...}, degjo: () => () => {} }; localStorage.setItem('stoku:pronari-uid', 'u1');
  localStorage.setItem('stoku:porta:hyrja', '1'); })` — kjo e anashkalon `porta.js` (login gate) dhe
  Firebase-in e vërtetë.
- CDN-të e jashtme (jsdelivr, workers.dev) bllokohen te rrjeti i vërtetë i kësaj mjedisi — route-ohen te
  kopje lokale (npm/node_modules) me `ctx.route(...)`.
- Për të testuar **service worker-in real** (përditësimin automatik, cache): duhet `serviceWorkers: 'allow'`
  (jo `'block'`) dhe një kopje e vërtetë e skedarëve në disk (jo route-im), sepse SW punon me `fetch` të
  vërtetë ndaj serverit lokal. Shih historinë e bisedës për skriptet `perditesim.js`/`perditesim2.js` si
  shembull (simulojnë ndryshimin e `CACHE` në `sw.js` dhe kontrollojnë rinisjen).
  - viewport telefoni: `{ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }`,
    userAgent Android Chrome.
  - viewport PC: `{ width: 1280-1600, height: 700-800 }`, pa userAgent special (ridrejtohet vetë te
    pc.html sipas rregullit "kompjuter = ka maus / s'është touch-only").
- **Emulatorët e vërtetë në repo (v243): `teste/emu/`** (Auth + Firestore nga `firebase-tools`, SDK-ja e njëjtë si stoku.site,
  rregullat nga ky skedar). `bash teste/emu/nis.sh` (herën e parë `npm ci` + shkarkimi i JAR-it), pastaj testet `teste/emu/*`.
  Faqet e vërteta lidhen me emulatorët vetëm në test (`e2e.js`: route i gstatic → SDK-ja e ndërtuar, pa CSP, `connect*Emulator`).
  S'janë në regresion (kërkojnë Java dhe ~1 min nisje). Firestore-i i rremë (`fs-server.js`) s'i imiton kopjet lokale të
  pjesshme të SDK-së: gabimi i v243 u gjet vetëm këtu. Nisi me dorë kur ndryshojnë rregullat, `ekipa.js` ose `ruajtja.js`: krejt `*.mjs`,
  `grupi-e2e-v243.js`, `grupi-dalja-v246.js`, `merch-e2e-v251.js` (v384: `regjistrohu` e plotëson emailin dhe shtyp "Më vonë").
- v384: te Firestore-i i rremë produktet "e kontrolluara" të grupit duhen edhe te regjistri: `F.regjistroTeKontrolluarat('g1')`.
- **Rregullat e Firestore me emulatorin e vërtetë** (v164): Java është në mjedis; JAR-i shkarkohet nga
  `https://storage.googleapis.com/firebase-preview-drop/emulator/cloud-firestore-emulator-v1.19.9.jar` (~64 MB),
  `npm i @firebase/rules-unit-testing@4 firebase@11` në një dosje të scratchpad-it (`emu/`), nisja
  `java -jar firestore-emu.jar --host=127.0.0.1 --port=8089`, provat `node rregullat-prova.mjs` (lexon `firestore.rules`
  të nxjerrë nga ky skedar). v164: 105 prova OK (krijimi i grupit me `getAfter`, ftesat me query `gid ==`, njoftimet
  brenda grupit, heqja/rihyrja, llogaria pa profil). Scratchpad-i s'mbetet mes bisedave: rikrijoje kur ndryshojnë rregullat.
- **v313: regresioni në sfond ndalet kur kontejneri fiket** (pak minuta pasi biseda mbetet pa punë, edhe me `setsid nohup`). Nise
  me `setsid nohup` dhe rri aktiv: një `Bash` me `run_in_background` (until-loop që pret `DONE`) ose `Monitor` që i ndjek rreshtat.
  Nëse u ndal (uptime i vogël, pa `regresioni.sh`), nise prapë nga fillimi.
- **Gjithmonë bëhet edhe një regresion i plotë** (folderat, skanimi, eksporti, afatet, sinkronizimi) para
  se të hapet PR, jo vetëm testi i veçorisë së re — disa gabime u zbuluan kështu (jo nga testi i
  synuar, por nga regresioni i plotë).
- Screenshot-et u dërgohen përdoruesit (SendUserFile) si provë vizuale — e vlerëson shumë këtë, sidomos
  për ndryshime UI.

## Rrjedha e punës (git/PR)

- Branch pune: `claude/qysh-funksionon-ilbmdw` (emër fiks, mos e ndrysho pa u kërkuar).
- Pas çdo ndryshimi: commit + push + hap PR, pastaj shpjegoj shqip çka ndryshoi dhe pse, thjesht, si për dikë
  jo-teknik. Kur përdoruesi e kërkon ("bone merge"), e bëj vetë merge-in me mjetin e GitHub-it
  (p.sh. PR #45–#50 u bënë merge kështu).
- Nëse PR paraardhëse u bë merge para se të fillonte puna e re: `git fetch origin main` dhe
  `git checkout -B claude/qysh-funksionon-ilbmdw origin/main` (rifillo nga main i pastër), mos vazhdo mbi
  histori të vjetruar.
- Commits/PR MOS përfshijnë identifikues modeli (asnjë "Claude Opus/Sonnet/...", "generated by model X")
  brenda mesazhit apo kodit — vetëm rreshtat e atribuimit standarde në fund (Co-Authored-By / Claude-Session
  / linku "Generated with Claude Code") sipas udhëzimit të sistemit në atë bisedë.
- Çdo PR duhet përshkrim të plotë shqip: çka ndryshoi, si u testua, çfarë numrash versioni u prekën.

## Gjëra që përdoruesi i ka refuzuar/anuluar shprehimisht (mos i propozo/rikthe pa pyetur)

- **Ora: barkodi te kartat e listës (2.1.2027)**: e kërkoi, e pa në foto dhe e hoqi: "Veq hiqja barkodin leje qysh u kon veq me kliko nto e me pa". Barkodi vetëm te faqja e produktit.
- **20 pamjet krejt të ndryshme (1.1.2027, vetëm skica, kurrë në aplikacion)**: Moti, Banka, Rafti, Kalendari, Aeroporti, Metroja, Kroskoti, Fatura,
  Fletorja, Pazari, Qilimi, Neoni, Luksi, Plastelina, Komiku, Forma, Stadiumi, Vetëm shkronja, Loja, Gjeometria (Stoku i "veshur" si diçka tjetër).
  Pronari: "Katastrof fshi krejta". U fshinë krejt; mos i propozo më, as njërën veç e veç. Mbetet e hapur ankesa e parë: "kombinimi ngjyrave bre spom
  pelqen hiq qysh po doket te stoku si ntel edhe npc ... diqysh identik doket veq pse ngjyrat ndrrojn". Para provës së radhës merr nga ai shembuj që i pëlqejnë.
- **20 pamjet serioze (1.1.2027, vetëm skica, kurrë në aplikacion)**: Grupe, Tone të buta, Pa kuti, Koka e errët, Numri në mes, Tabela, Lista e punëve,
  Data në krye, Lista dhe detajet, Një nga një, Unaza, Shiriti, E zezë dhe e bardhë, Rrjeti, Kutitë, Shkronja klasike, Skedat, Kompakt, E madhe dhe e lehtë,
  Tri fusha (të pastra, bardhë e zi me pak ngjyrë, si iPhone/Gmail/Revolut/Linear). Pronari: "Krejta fshij keq jan". U fshinë krejt; mos i propozo më.
  Pra s'i pëlqyen as të "veshurat", as të thjeshtat. MOS dërgo më 20 skica përnjëherë dhe MOS e hamendëso shijen me zgjedhje të mia: së pari merr nga pronari
  një foto (ose emrin) e një aplikacioni që i pëlqen si duket, pastaj bëj VETËM 1 pamje dhe ndryshoje bashkë me të derisa t'i pëlqejë.
- **Kodi i fjalëkalimit te administratori** (v377, 23.12.2026): kodi shkon vetëm me email te vetë personi.
- **Animacioni i logos nga barkodi në "stoku."** (v375, 23.12.2026): logoja vetëm e shkruar, pa lëvizje, kudo.
- **Rinovimi automatik i domenit stoku.site te Hostinger (28.11.2026)**: domeni është "non_renewing", skadon 25.09.2027. Pronari:
  "Kshillen 1 jo mos e bon e boj vet kur te afrohet koha. Edhe maje men mos e permen mo". MOS e ndiz rinovimin dhe MOS e përmend më
  (as si paralajmërim, as si këshillë).
- **v352 (22.11.2026): tabet e ndaluara poshtë si butona të zbehur me dry + "Nuk ke qasje në këtë shërbim."** (u kthye me v353: "spom pelqen").
- **Butonat e shpejtë te Ballina (18.11.2026, v336 / Hyrja 97)**: Skano, Afat i ri, Skanim i shpejtë, PDF (web tel + Android), edhe si pjesë
  te "Përshtat faqen". Pronari: "hiqi qato mos i le as te opsionet e as te widgets nqosh ku o". Mos i rikthe.
- **"Llogaritë e tjera" te Grupi (17.11.2026, v321)**: lista e administratorit me llogaritë jashtë grupit (Fto / Fshi) te "Cilësimet
  e grupit" (tel, Android) dhe karta te PC. Pronari: "Llogarit e tjera hiqi komplet"; ftesa bëhet vetëm me emrin te butoni "+".
  Fshirja e llogarisë mbetet te kolegët e grupit (Menaxho kolegët / faqja e kolegut). Mos e rikthe.
- **"Njoftim për të gjithë grupin" (17.11.2026, v320 / Hyrja 82)**: fusha + "Dërgo te i gjithë grupi" te Kolegët (admini i grupit).
  Pronari: "e fshin komplet te rrethekumen edhe mos le naj gjurm per to". U fshi te web tel, PC, Android, ekipa.js, Grupi.kt,
  GrupiLogjika; ato të vjetrat (lloji `lajmerim`) s'dalin te aktiviteti as te zilja. Mos e rikthe.
- **"Çfarë ka të re" që del VETË** (v318 u fshi krejt; v323 pronari e riktheu vetëm te Cilësimet afër Privatësisë, web tel + PC + Android,
  dhe te faqja e përditësimit të Android-it): mos e shfaq vetë në hyrje ose pas përditësimit (as web, as Android).
- **Excel i afateve me zgjedhje kolonash / kolonat Statusi, Ditë të mbetura, Çfarë duhet bërë, Hequr nga rafti, Shtuar nga / faqja
  "Për furnizuesit" (17.11.2026, v323)**: "mos i le as si opsione as ne excel", "Bone thjesht kur e zgjedh excel sikur ne pc",
  "hiqe per furnizuesit se svyn". Mos i rikthe.
- **Ridizajnimi i plotë dhe riorganizimi i opsioneve (14.11.2026, vetëm propozime, asgjë s'u fut në projekt)**: kërkoi 10 dizajne
  të reja (PC, telefon, Android, orë) dhe riorganizim (5 pjesë: Sot, Afatet, Stoku, Grupi, Profili). Asnjë dizajn s'i pëlqeu
  ("Kurgjo hiq sum pelqej"); riorganizimin e pa si foto provë mbi dizajnin e tashëm dhe e anuloi: "Jo anuloje komplet edhe
  riorganizimin edhe dizajnet". Mbeten dizajni dhe renditja e tashme (4 tabe: Stoku, Afatet, Grupi, Cilësimet); mos propozo
  tab "Sot", "Profili" në vend të "Cilësimet", as ridizajnim pa e kërkuar vetë.
- **Ri-organizimi i plotë i Grupit (15.11.2026, vetëm foto propozimi, asgjë s'u fut në projekt)**: pasi i pëlqeu fjalia te Përmbledhja
  dhe shiriti segmentuar te Afatet (v312), kërkoi "ri-organizim 100%" të Grupit dhe pa foto provë (4 skeda: Sot, Afatet me çelës
  Listë/Kalendar, Aktiviteti, Kolegët; çipa kolegësh; statistika te Kolegët). E refuzoi: "fshije qfar ri organizimi katastrofal ke
  bo". Mbeten 5 skedat e Grupit (Përmbledhja, Afatet, Aktiviteti, Kalendari, Kolegët) dhe 4 tabet e poshtme; mos propozo "Sot", mos e
  bashko Kalendarin te Afatet, as ri-organizim të Grupit pa e kërkuar vetë. Ndryshime të vogla (si v312) pranohen kur i kërkon ai.
- **Zgjedhja e zërit të skanimit (10 zëra, v292 / Android Hyrja 54)**: e hoqi menjëherë (v294 / Hyrja 56): "Heke komplet zerin e
  skanimit kthe qysh u kon". Skanimi ka vetëm bip-in e zakonshëm (ndezës "Tingulli" po/jo); mos e rikthe zgjedhjen e zërit.
- **Dritaret "si xham" (tejdukshmëri + turbullim, v286 / Hyrja 48 dhe 49)**: i pa në telefon dhe i hoqi menjëherë (v287): "mut e ke bo
  heke glassin edhe nweb edhe ne android app". Dritaret, menytë dhe njoftimi i shkurtër mbeten me ngjyrë të plotë.

- Pllakat me ngjyra (ideja 4, v265/v267) edhe brenda folderit: "spom pelqen" → u zëvendësuan me butonin lundrues të ndarë (v268).
- Pllakat me ngjyra (ideja 4) te Afatet ("Shto", "Excel"), v265 → u hoqën te v266: "veq te stoku". Pllakat vetëm brenda folderit.
- Ora (v262, u anulua 28.10.2026): "Për t'u hequr" vetëm me të skaduarat (pa të verdhat "skadojnë sot") dhe hiqja e seksionit
  gri "KËTË JAVË" ("e ke keqkuptu"). Lista e orës mbetet si para v262; mos e ndrysho pa pyetur çka do saktësisht.
- Logoja e re (28.10.2026): 20 idetë e Claude Design ("asnjona s'po m'pëlqen", faqja u fshi) dhe paketa `Stoku_brand_assets.zip`
  (dy gjashtëkëndësha blu #2563FF / cian #00D4FF si "S", "Stoku" në Arial Bold): u vendos në web, Android dhe orë, pastaj u anulua
  para merge-it ("ktheje te mas komplet qysh u kon logo"). Logoja mbetet ajo me barkod + shufrën e verdhë.
  **Ndryshim (16.11.2026, v313)**: pronari kërkoi vetë 100 logo, zgjodhi setin 60 dhe 25 ngjyrat e tij te Pamja. Mos i rikthe
  gjashtëkëndëshat e vitit 28.10 as logon me barkod pa e kërkuar ai.
  **Ndryshim (16.11.2026, v314)**: pronari e hoqi shenjën (lista me kuti) dhe 25 ngjyrat ("te cilesimet pamja qato logot komplet
  fshij"): logoja = vetëm shkronjat "stoku." pa kuti e pa emrin e përdoruesit; ikona nr. 4 (e zezë) për temën e errët, nr. 5
  (e bardhë) për të çelëtën. Mos i rikthe shenjën 60, zgjedhjen e logove te Pamja as emrin poshtë logos.
- Opsioni "Mos dil kur i fshin të dhënat" te Cilësimet → Llogaria dhe udhëzimi "shtyp Ruaj" te porta (v165, u hoq
  te v166): "hiq bash kurgjo ske bo, hiqe fshije".
- Chat-i i Grupit (u fsheh te v182, u hoq krejt te v221: "zhduke 100% se e kemi hek chatin"; te v222 edhe nga historiku
  "Çka ka të re"): mos e rikthe as si emër, as si buton, as në tekste, as në Worker/rregulla.
- Fjalia "Jepja vetëm pasi ta njohësh personin" (dhe "pasi të të njohë") te kodi i fjalëkalimit të harruar (u hoq te
  v221: "heke krejt se s'duhet"). Njoftimi i kodit mbaron te "(vlen 30 minuta)."

- Marking/vijëzim automatik i rreshtave në fletë (u keqkuptua kërkesa origjinale; u zëvendësua me "laps"
  të kuq të vizatuar me dorë nga përdoruesi mbi foton, që mbetet gjatë zoom-it).
- Butoni "versioni për telefon" te pc.html (u hoq krejt).
- Font i veçantë / numra më të mëdhenj te Afatet (v121/v122, u kthyen si më parë te v123).
- Pamje/dizajne të mia (dy raunde u refuzuan); pamja e sotme (v126) është dizajni i vetë përdoruesit nga Claude Design.
- Çdo gjë për furnizuesin si mesazh/lajmërim (v121 + v122): "Lajmëro furnizuesin", "Lajmërova", "Dërgo listën",
  "Kopjo mesazhin për furnizuesin". Grupimi sipas furnizuesit mbetet (vetëm si listë).
- Aplikacioni i vjetër i telefonit me WebView (`tel/`, `site.stoku.app`, `android.js`/`window.StokuAndroid`, Release-t
  `tel-vNN`): u fshi krejt te v255 ("zhduke komplet"). Mbetet vetëm aplikacioni `vendas/`. Mos e rikthe.
- Datat e shpejta te "Afat i ri" (1 javë, 2 javë, 1 muaj, 3 muaj): u hoqën te v254 nga web-i dhe aplikacioni Android
  ("Hekja qeto ne krejt projektin"). Mos i rikthe.
- Placeholder-a tip "p.sh." në fusha — përdoruesi i pëlqen hint-e përshkruese, jo shembuj konkretë.
- Teksti "ose komercialistin" te mesazhet e afateve — u hoq, mbetet vetëm "furnizuesin".
- Zoom me pinch-to-zoom në telefon — u ç'aktivizua (maximum-scale=1, user-scalable=no, touch-action).
- Kompjuteri, ndarja Stoku/Afatet — HISTORIA (mos e rifillo pa pyetur, thjesht respekto gjendjen aktuale):
  1) taba lart me `#tabStoku`/`#tabAfatet` (PR #32) → 2) u ANULUA ("tepër palidhje", PR #33, mbrapa te
  `#navAfatet` në fund të anësores) → 3) u kërkua sërish (PR #37, tabet lart) → 4) u ANULUA PËRSËRI
  ("tmerr u doka") dhe u kërkua "Stoku"/"Afatet" si dy tituj statikë në anësore, secili me nën-artikujt
  gjithmonë të dukshëm poshtë emrit (PR #38) → 5) u kërkua NJË RREGULLIM I FUNDIT: jo dy seksione
  gjithmonë të hapura njëkohësisht (dukeshin "të ndara"/larg njëra-tjetrës) — në vend të kësaj, **AKORDION**:
  të dyja titujt ("Stoku"/"Afatet", butona `#btnAkordStoku`/`#btnAkordAfatet`, klasë `.akordion-krye`,
  me shigjetë `.akordion-shigjeta` që rrotullohet) ngjitur njëri pas tjetrit lart në anësore; kliko njërin
  → hapet VETËM ai (nën-artikujt e tij shfaqen poshtë, brenda `.akordion-trup.hapur`) dhe tjetri mbyllet
  automatikisht; gjendja e hapur/mbyllur ndiqet nga `pamja` (`vendosAkordionin()`, e thirrur nga
  `renderAnesoren()`). **v117 (kërkesë e përdoruesit):** secili titull (Stoku/Afatet/Ekipa) është
  `div.akordion-krye.ak-{stoku|afatet|ekipi}` me DY butona: emri `#btnAkordX` (`.akordion-emri`, me ikonë me
  ngjyrë `.akordion-ikona`: blu/portokalli/jeshile) të çon te kategoria (ose e hap/mbyll kur je aty), dhe
  shigjeta `#btnAkordXShigjeta` (`.akordion-shigjeta-btn`, me kornizë) vetëm e hap/mbyll PA navigim. Vijë
  ndarëse sipër çdo kategorie (përveç të parës). Testi: `anesorja-v117.js`. "Stoku" i hapur → kthehet gjithmonë te "Përmbledhja" (jo te pamja e fundit — u hoq
  qëllimisht kompleksiteti i `fundiPamjesStoku`). `#navAfatet` mbetet brenda `#akordAfatetTrupi`.
  **PAS PROVËS REALE, 3 rregullime shtesë (~v102-103)**: (a) tranzicioni u bë "slide" i vërtetë me
  `grid-template-rows: 0fr→1fr` (jo `max-height` që s'animohet në CSS) + `.anesore-fund{margin-top:auto}`
  që footer-i të mbetet gjithmonë në fund; (b) të dyja seksionet mund të jenë të hapura NJËKOHËSISHT tani
  (`akordoniStokuHapur`/`akordoniAfatetHapur`, dy boolean të pavarur — jo më "vetëm njëri i hapur"; klikimi
  i titullit kur je TASHMË te ajo pamje thjesht e hap/mbyll atë, pa e prekur tjetrin; navigimi nga një pamje
  tjetër e hap tjetrin PA e mbyllur këtë); (c) nën "Afatet" u shtuan edhe "Të skaduara"/"Afër skadimit"
  (`#navAfSkaduara`/`#navAfAfer`, vendosin `af.filtri` dhe lundrojnë te 'afatet'); (d) **RREGULLIM I
  RËNDËSISHËM**: fletët e dërguara nga telefoni ndaheshin vetëm me TEKST ("Fletë stoku" vs "Fletë afatesh")
  por të dyja llojet shfaqeshin GJITHMONË brenda faqes së Afateve (`#afFletetTel`, i vetmi kontejner që
  ekzistonte) — përdoruesi e pa këtë si "gabim, fletë stoku po del te Afatet". Tani ka DY kontejnerë të
  veçantë: `#stokFletetTel` (brenda `#pamjaPermbledhja`, vetëm fletë `lloji==='stok'`) dhe `#afFletetTel`
  (vetëm afatet), me badge-e të veçanta `#stokTabFleta` (mbi titullin "Stoku") dhe `#afTabFleta`, filtruar
  brenda `renderFletetETelefonit()`.
  **KJO ËSHTË GJENDJA PËRFUNDIMTARE (~v103)**. Testet Playwright që lidhen me këtë zonë duhet të klikojnë
  `#btnAkordStoku`/`#btnAkordAfatet` PARA se të klikojnë diçka brenda tyre (p.sh. `#navPermbledhja`,
  `#afBtnShto`) — një seksion i mbyllur mund të hapet pa e mbyllur tjetrin, por elementet brenda TIJ vetë
  s'janë të klikueshme derisa të hapet.
  Nëse ndonjëherë duket sikur duhet ndryshuar përsëri kjo zonë, PYET së pari çka saktësisht don ndryshe,
  në vend që të provosh dizajne të reja vetë — kjo zonë ka ndryshuar 4 herë tashmë.

## Rregullat e Firestore (v384 kontrolli i sigurisë, v250 pikat vetëm administratori i ndryshon, v246 pikat e marketeve, v243 rikthimi i grupit (pronarUid), v242 regjistri + kërkesat për grup, v164 grupet, v221 pa chat, v229 skedarët në PC, v230 lejet; më parë v116 + v130 ekipa_push + v140 admini nga llogaria): publikohen vetë nga `firebase-rregullat.yml` kur bashkohen në `main`

**Gjendja (v384, 31.12.2026):** burimi është blloku më poshtë; workflow-i i krahason me live dhe i publikon (`firebase/publiko-automatikisht.txt` = "po"). Sa herë ndryshojnë: krejt skedari edhe te pronari.
**v384:** `emriIm()` vetëm nga `@stoku-app.local`; `lejet` i fshin vetë llogaria vetëm kur po fshihet; administratori te `skedaret` / `pajisjet` vetëm për një llogari që po fshihet.
**Më herët:** rregullat **v250** (krejt teksti më poshtë: v246 `pikaOk` + `pikat/{id}` dhe v250 `allow update` te `pikat` vetëm për administratorin) i vendosi pronari në Firebase më **22.10.2026** (i konfirmoi vetë pas v251). Më parë: v243 më 21.10.2026.

Teksti i plotë që iu dha përdoruesit (zëvendëson krejt skedarin e rregullave). Dyqani lexohet vetëm nga pronari/admin-i;
`emri`/`perdoruesi` s'falsifikohen (= emri i llogarisë); aplikacioni s'mund ta shtojë/ndryshojë fushën `emri` te
`perdoruesit/{uid}` (admin-i ndreqet vetëm nga Console).
**v116 (fshirja e llogarisë nga admin-i):** `ekipa_fshire/{uid}` (shkruan vetëm admin-i, lexon vetë llogaria): llogaria e
shënuar s'ka më qasje te dyqani/profili/afatet; admin-i fshin `perdoruesit/{uid}`, njoftimet, anëtarësinë në grup dhe
pajisjet e tij. Aplikacioni i llogarisë së fshirë (`degjoFshirjen`) i fshin të dhënat lokale, thërret `deleteUser` dhe
tregon "Kjo llogari u fshi nga administratori." te porta. Testi: `fshirja-v116.js` (scratchpad).
**v164 (grupet):** Ekipa = `grupet/{g}` me anëtarësinë, ftesat te `ftesat/{g}_{emri}`; lista e `perdoruesit` vetëm për
admin-in; njoftimet vetëm brenda grupit (fusha `grupi`). Koleksionet e vjetra `ekipa_*` mbeten vetëm për aplikacionin
e vjetër (para përditësimit). Mock-u në scratchpad (`fs-server.js`, `rregullat: 'reja'`) i ndjek këto rregulla.
**v221 (pa chat):** u hoqën `ekipa_chat/{id}` dhe `grupet/{g}/chat/{id}`: askush s'lexon/shkruan më aty (as aplikacioni i
vjetër: krijimi refuzohet, fshirja e grupit vazhdon pa to). Mesazhet e vjetra, nëse ka, fshihen vetëm nga Console.
**v230 (lejet):** `lejet/{uid}`: e lexon vetë llogaria (për t'i zbatuar) ose administratori (faqja "Përdoruesit"); e
shkruan dhe e fshin VETËM administratori. Testi: `emu/lejet-prova.mjs` (scratchpad, emulatori i vërtetë).
**v242:** `kujtesa/{p0..p9,px}` = regjistri i përbashkët (lexon kushdo me llogari, shkruan VETËM administratori);
`kujtesa_pritje/{uid}` = çka mëson/shkruan secili, për kontroll (vetja + administratori); `grupet_publike/{g}` = emri i grupit
dhe admini për kërkimin (lexon kushdo; shkruan pronari i grupit; fshin pronari/admini ose kushdo kur grupi s'ekziston më);
`kerkesat_grupi/{g}_{uid}` = kërkesa për t'u futur (e krijon vetë kërkuesi, jo anëtar, grupi duhet të ekzistojë; e lexojnë
kërkuesi dhe anëtarët e grupit; e fshin kërkuesi ose pronari). Pranimi = ftesë (rregulli ekzistues i `ftesat`).

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // v302: administratori njihet VETËM nga uid-ja e llogarisë (s'ndryshon kurrë), jo nga emri i përdoruesit
    function eshteAdmin() {
      return request.auth != null && request.auth.uid == 'USfaW6Lbm3dbxEF95aKMKadIaok1';
    }
    // Anëtar i ekipës së vjetër (para grupeve): vetëm për versionet e vjetra të aplikacionit
    function neEkipe() {
      return exists(/databases/$(database)/documents/ekipa_anetaret/$(request.auth.uid)) || eshteAdmin();
    }
    // Llogari e fshirë nga administratori: s'ka më qasje në asgjë
    function uFshi(uid) {
      return exists(/databases/$(database)/documents/ekipa_fshire/$(uid));
    }
    // Emri i llogarisë (emri@stoku-app.local), s'mund të falsifikohet nga aplikacioni. v384: llogaria me domen tjetër (e hapur me
    // API-në e Firebase-it, p.sh. "agim@x.com") mbetet me krejt adresën: s'del kurrë si "agim" dhe s'e zë dot emrin e tij.
    function emriIm() {
      return request.auth.token.email.matches('[^@]+@stoku-app[.]local') ? request.auth.token.email.split('@')[0] : request.auth.token.email;
    }
    // v164: grupet
    function anetarIGrupit(g) {
      return exists(/databases/$(database)/documents/grupet/$(g)/anetaret/$(request.auth.uid));
    }
    function pronarIGrupit(g) {
      return anetarIGrupit(g)
        && get(/databases/$(database)/documents/grupet/$(g)/anetaret/$(request.auth.uid)).data.get('roli', '') == 'pronar';
    }
    function emriIGrupitOk(d) {
      return d.emri is string && d.emri.size() >= 2 && d.emri.size() <= 60;
    }
    // v246: pika e përbashkët e një marketi (emri + vendndodhja)
    // v345: kufij madhësie për dokumentet që i lexojnë të tjerët (aktiviteti, njoftimet, pajisjet e push-it): aplikacioni
    // s'i afrohet kurrë (≤ 30 produkte, shënimi ≤ 300 shkronja), por një shkrim i keq s'i rëndon më kolegët
    function ngjarjaOk(d) {
      return d.size() <= 60
        && (!('shenim' in d) || (d.shenim is string && d.shenim.size() <= 1000))
        && (!('produktet' in d) || (d.produktet is list && d.produktet.size() <= 100))
        && (!('emri' in d) || (d.emri is string && d.emri.size() <= 80));
    }
    function pajisjaPushOk(d) {
      return d.size() <= 30
        && (!('endpoint' in d) || (d.endpoint is string && d.endpoint.size() <= 1000))
        && (!('emri' in d) || (d.emri is string && d.emri.size() <= 80));
    }
    function pikaOk(d) {
      return d.keys().hasOnly(['emri', 'lat', 'lng', 'krijuarNga', 'krijuarNgaEmri', 'krijuarSe', 'ndryshuarSe', 'emriNgaAdmini'])
        && d.emri is string && d.emri.size() >= 1 && d.emri.size() <= 60
        && d.lat is number && d.lat >= -90 && d.lat <= 90 && d.lng is number && d.lng >= -180 && d.lng <= 180;
    }
    match /dyqane/{kodi} {
      allow read, write: if request.auth != null && ((request.auth.uid == kodi && !uFshi(kodi)) || eshteAdmin());
      // v351 (Google Play): fshirja e llogarisë nga vetë përdoruesi: i zoti e fshin dyqanin edhe pas shënimit ekipa_fshire
      allow delete: if request.auth != null && request.auth.uid == kodi;
      match /pjeset/{pjesa} {
        allow read, write: if request.auth != null && ((request.auth.uid == kodi && !uFshi(kodi)) || eshteAdmin());
        allow list, delete: if request.auth != null && request.auth.uid == kodi; // v351: gjetja e pjesëve për fshirjen e vetes
      }
      match /fletet/{fleta} {
        allow read, write: if request.auth != null && ((request.auth.uid == kodi && !uFshi(kodi)) || eshteAdmin());
        allow list, delete: if request.auth != null && request.auth.uid == kodi; // v351: gjetja e pjesëve për fshirjen e vetes
      }
      // v229: skedarët (Excel, PDF) që telefoni/PDA-ja ia dërgon PC-së së vet; copat te /pjeset (Bytes ≤ 900 KB)
      match /skedaret/{sk} {
        // v384: administratori vetëm për fshirjen e një llogarie (pas shënimit ekipa_fshire)
        allow read, delete: if request.auth != null && (request.auth.uid == kodi || (eshteAdmin() && uFshi(kodi)));
        allow create: if request.auth != null && request.auth.uid == kodi && !uFshi(kodi)
          && request.resource.data.keys().hasOnly(['emri', 'lloji', 'titulli', 'pajisja', 'madhesia', 'pjeset', 'krijuarSe', 'skadon'])
          && request.resource.data.emri is string && request.resource.data.emri.size() > 0 && request.resource.data.emri.size() <= 150
          && request.resource.data.madhesia is int && request.resource.data.madhesia > 0 && request.resource.data.madhesia <= 15728640
          && request.resource.data.pjeset is int && request.resource.data.pjeset > 0 && request.resource.data.pjeset <= 20;
        allow update: if request.auth != null && request.auth.uid == kodi && !uFshi(kodi)
          && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['shkarkuarSe']);
        match /pjeset/{p} {
          allow read, delete: if request.auth != null && (request.auth.uid == kodi || (eshteAdmin() && uFshi(kodi)));
          allow create: if request.auth != null && request.auth.uid == kodi && !uFshi(kodi)
            && request.resource.data.keys().hasOnly(['i', 'b']) && request.resource.data.b is bytes
            && request.resource.data.b.size() <= 1000000;
        }
      }
    }
    match /perdoruesit/{uid} {
      allow get: if request.auth != null && (request.auth.uid == uid || neEkipe());
      // v164: lista e krejt llogarive vetëm për administratorin
      allow list: if request.auth != null && eshteAdmin();
      allow create: if request.auth != null && request.auth.uid == uid && !uFshi(uid)
        && !request.resource.data.keys().hasAny(['emri'])
        && (!('perdoruesi' in request.resource.data) || request.resource.data.perdoruesi == emriIm());
      allow update: if request.auth != null && ((request.auth.uid == uid && !uFshi(uid)
        && !request.resource.data.diff(resource.data).affectedKeys().hasAny(['emri'])
        && (!request.resource.data.diff(resource.data).affectedKeys().hasAny(['perdoruesi'])
            || request.resource.data.perdoruesi == emriIm()))
        || (eshteAdmin() && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['sasiaShpejte'])));
      allow delete: if request.auth != null && (eshteAdmin() || request.auth.uid == uid); // v351: edhe vetë llogaria
      match /njoftimet/{nid} {
        allow read, delete: if request.auth != null && (request.auth.uid == uid || eshteAdmin());
        // v195: dërguesi e lexon njoftimin që e shkroi vetë (Worker-i, me tokenin e tij, e dërgon si push te marrësi)
        allow get: if request.auth != null && resource.data.uid == request.auth.uid;
        allow update: if request.auth != null && request.auth.uid == uid;
        // v164: dërguesi dhe marrësi në të njëjtin grup (fusha `grupi`), ose administratori
        allow create: if request.auth != null
          && request.resource.data.uid == request.auth.uid && request.resource.data.emri == emriIm()
          && ngjarjaOk(request.resource.data)
          && ((request.resource.data.get('grupi', '') is string && request.resource.data.get('grupi', '') != ''
               && anetarIGrupit(request.resource.data.grupi)
               && exists(/databases/$(database)/documents/grupet/$(request.resource.data.grupi)/anetaret/$(uid)))
              || eshteAdmin());
      }
      // v319: pajisjet ku je i kyçur (Cilësimet → Llogaria); vetëm vetë llogaria i sheh dhe i shkëput (v384: administratori
      // vetëm për fshirjen e një llogarie, pas shënimit ekipa_fshire)
      match /pajisjet/{p} {
        allow read, delete: if request.auth != null && (request.auth.uid == uid || (eshteAdmin() && uFshi(uid)));
        allow create, update: if request.auth != null && request.auth.uid == uid && !uFshi(uid)
          && request.resource.data.keys().hasOnly(['emri', 'lloji', 'krijuarSe', 'paraSe', 'v'])
          && request.resource.data.emri is string && request.resource.data.emri.size() <= 80;
      }
    }
    match /ekipa_fshire/{uid} {
      allow read: if request.auth != null && (request.auth.uid == uid || eshteAdmin());
      allow write: if request.auth != null && eshteAdmin();
      // v351 (Google Play): përdoruesi e fshin vetë llogarinë (jo administratori): shënimi i mbyll qasjen në krejt pajisjet
      allow create: if request.auth != null && request.auth.uid == uid && !eshteAdmin()
        && request.resource.data.keys().hasOnly(['emri', 'fshireSe', 'fshireNga'])
        && request.resource.data.fshireNga == 'vete' && request.resource.data.emri == emriIm();
    }
    // v230: lejet e secilës llogari (çka mund të përdorë në Stoku). I ndryshon vetëm administratori (Cilësimet →
    // Përdoruesit); llogaria lexon vetëm të vetat. Pa dokument = llogari e pakontrolluar, me krejt lejet.
    match /lejet/{uid} {
      allow read: if request.auth != null && (request.auth.uid == uid || eshteAdmin());
      allow create, update: if request.auth != null && eshteAdmin()
        && request.resource.data.keys().hasOnly(['lejet', 'kontrolluarSe', 'kontrolluarNga', 'emri'])
        && request.resource.data.lejet is map && request.resource.data.lejet.size() <= 60;
      // v351: edhe vetë llogaria, por (v384) vetëm kur po fshihet: më parë një llogari me leje të kufizuara e fshinte këtë dokument
      // dhe i merrte vetë krejt lejet
      allow delete: if request.auth != null && (eshteAdmin() || (request.auth.uid == uid && uFshi(uid)));
    }
    // Ekipa e vjetër (para grupeve): mbetet për versionet e vjetra të aplikacionit
    match /ekipa_anetaret/{uid} {
      allow read: if request.auth != null && (request.auth.uid == uid || neEkipe());
      allow write: if request.auth != null && eshteAdmin();
      // v164: largimi nga grupi "ekipa" (vetë) ose heqja nga pronari i tij
      allow delete: if request.auth != null && (request.auth.uid == uid || pronarIGrupit('ekipa'));
    }
    match /ekipa_afatet/{uid} {
      allow read: if request.auth != null && neEkipe();
      allow write: if request.auth != null && ((request.auth.uid == uid && !uFshi(uid)) || eshteAdmin());
      allow delete: if request.auth != null && request.auth.uid == uid; // v351
    }
    match /ekipa_feed/{id} {
      allow read: if request.auth != null && neEkipe();
      allow create: if request.auth != null && neEkipe()
        && request.resource.data.uid == request.auth.uid && request.resource.data.emri == emriIm();
      allow delete: if request.auth != null && (resource.data.uid == request.auth.uid || eshteAdmin());
    }
    match /ekipa_push/{id} {
      allow read: if request.auth != null && neEkipe();
      allow create, update: if request.auth != null && neEkipe() && request.resource.data.uid == request.auth.uid
        && id.matches(request.auth.uid + '_[A-Za-z0-9]+');
      allow delete: if request.auth != null && neEkipe();
    }
    // v164: grupet. Anëtarët te grupet/{g}/anetaret/{uid} (roli 'pronar' | 'anetar'); treguesi te perdoruesit/{uid}.grupi
    match /grupet/{g} {
      allow read: if request.auth != null && (anetarIGrupit(g) || eshteAdmin());
      allow list: if request.auth != null && resource.data.pronarUid == request.auth.uid; // v243: pronari e gjen grupin e vet (rikthimi)
      allow create: if request.auth != null && (eshteAdmin() || (!uFshi(request.auth.uid)
        && request.resource.data.pronarUid == request.auth.uid && request.resource.data.pronarEmri == emriIm()
        && request.resource.data.keys().hasOnly(['emri', 'pronarUid', 'pronarEmri', 'krijuarSe'])
        && emriIGrupitOk(request.resource.data) && g != 'ekipa'));
      allow update: if request.auth != null && (eshteAdmin() || (pronarIGrupit(g)
        && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['emri']) && emriIGrupitOk(request.resource.data)));
      allow delete: if request.auth != null && (pronarIGrupit(g) || eshteAdmin());
      match /anetaret/{u} {
        allow read: if request.auth != null && (request.auth.uid == u || anetarIGrupit(g) || eshteAdmin());
        // Hyrja vetë: pronari vetëm bashkë me krijimin e grupit (i njëjti batch); anëtari vetëm me ftesë, që fshihet
        // në të njëjtin batch (v216: një ftesë s'përdoret dy herë);
        // anëtari i ekipës së vjetër te grupi "ekipa". Administratori shton kë të dojë (migrimi).
        allow create: if request.auth != null && (eshteAdmin() || (request.auth.uid == u && !uFshi(u)
          && request.resource.data.emri == emriIm()
          && request.resource.data.keys().hasOnly(['emri', 'roli', 'hyriSe', 'aktivSe', 'online', 'platforma'])
          && ((request.resource.data.roli == 'pronar' && !exists(/databases/$(database)/documents/grupet/$(g))
                && getAfter(/databases/$(database)/documents/grupet/$(g)).data.pronarUid == u)
              // v303: vetëm me ftesën sipas uid-së ({g}_{uid}, fusha uid == u), që fshihet në të njëjtin batch
              || (request.resource.data.roli == 'anetar' && exists(/databases/$(database)/documents/grupet/$(g))
                && exists(/databases/$(database)/documents/ftesat/$(g + '_' + u))
                && get(/databases/$(database)/documents/ftesat/$(g + '_' + u)).data.get('uid', '') == u
                && !existsAfter(/databases/$(database)/documents/ftesat/$(g + '_' + u)))
              || (g == 'ekipa' && request.resource.data.roli == 'anetar'
                && exists(/databases/$(database)/documents/ekipa_anetaret/$(u))))));
        // Vetë: prania. Pronari: roli dhe leja e +/- (sasiaShpejte).
        allow update: if request.auth != null && (eshteAdmin()
          || (request.auth.uid == u && request.resource.data.emri == emriIm()
              && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['emri', 'aktivSe', 'online', 'platforma']))
          || (pronarIGrupit(g) && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['roli', 'sasiaShpejte'])
              && request.resource.data.roli in ['pronar', 'anetar']));
        allow delete: if request.auth != null && (request.auth.uid == u || pronarIGrupit(g) || eshteAdmin());
      }
      match /afatet/{u} {
        allow read: if request.auth != null && (anetarIGrupit(g) || eshteAdmin());
        allow write: if request.auth != null && ((request.auth.uid == u && !uFshi(u) && anetarIGrupit(g)) || eshteAdmin());
        allow delete: if request.auth != null && (request.auth.uid == u || pronarIGrupit(g));
      }
      // v335: malli i secilit (barkodi, emri, sasia, furnizuesi, folderi) për kërkimin te Ballina: e shkruan vetëm ai, e lexon grupi
      match /malli/{u} {
        allow read: if request.auth != null && (anetarIGrupit(g) || eshteAdmin());
        allow create, update: if request.auth != null && request.auth.uid == u && !uFshi(u) && anetarIGrupit(g)
          && request.resource.data.keys().hasOnly(['uid', 'emri', 'p', 'ndryshuarSe'])
          && request.resource.data.p is list && request.resource.data.p.size() <= 8000;
        allow delete: if request.auth != null && (request.auth.uid == u || pronarIGrupit(g) || eshteAdmin());
      }
      match /feed/{id} {
        allow read: if request.auth != null && (anetarIGrupit(g) || eshteAdmin());
        allow create: if request.auth != null && (eshteAdmin() || (anetarIGrupit(g)
          && request.resource.data.uid == request.auth.uid && request.resource.data.emri == emriIm()
          && ngjarjaOk(request.resource.data)));
        allow delete: if request.auth != null && (resource.data.uid == request.auth.uid || pronarIGrupit(g) || eshteAdmin());
      }
      // v197: kujtesa e produkteve e grupit (barkodi → emri, furnizuesi), e ndarë sipas shifrës së fundit: p0..p9, px
      match /kujtesa/{pjesa} {
        allow read: if request.auth != null && (anetarIGrupit(g) || eshteAdmin());
        allow create, update: if request.auth != null && (anetarIGrupit(g) || eshteAdmin())
          && pjesa.matches('p[0-9x]') && request.resource.data.keys().hasOnly(['p', 'ndryshuarSe'])
          && request.resource.data.p is map;
        allow delete: if request.auth != null && (anetarIGrupit(g) || eshteAdmin());
      }
      // Pajisjet për push (Worker-i i lexon me tokenin e dërguesit). Id = {uid}_{hash i endpoint-it}.
      match /push/{id} {
        allow read: if request.auth != null && (anetarIGrupit(g) || eshteAdmin());
        allow create, update: if request.auth != null && anetarIGrupit(g) && request.resource.data.uid == request.auth.uid
          && id.matches(request.auth.uid + '_[A-Za-z0-9]+') && pajisjaPushOk(request.resource.data);
        allow delete: if request.auth != null && (anetarIGrupit(g) || eshteAdmin());
      }
    }
    // v164: ftesat. v303: VETËM sipas uid-së: id = {grupi}_{uid} me fushën uid (ftesa i lidhet asaj llogarie; `perdoruesi`
    // është vetëm emri për t'u shfaqur). I ftuari i sheh me pyetjen uid == uid-ja e tij, anëtarët e grupit me gid == grupi.
    match /ftesat/{id} {
      // v384: administratori i pari: pyetja e tij sipas uid-së (fshirja e një llogarie) refuzohej, se `gid` s'dihet te një listë
      allow read: if request.auth != null
        && (eshteAdmin() || resource.data.get('uid', '') == request.auth.uid || anetarIGrupit(resource.data.gid));
      allow create, update: if request.auth != null && pronarIGrupit(request.resource.data.gid)
        && request.resource.data.uid is string && request.resource.data.uid.matches('[A-Za-z0-9_-]{1,128}')
        && id == request.resource.data.gid + '_' + request.resource.data.uid
        && request.resource.data.perdoruesi is string && request.resource.data.perdoruesi.matches('[a-z0-9_.-]{3,40}')
        && request.resource.data.ngaUid == request.auth.uid && request.resource.data.ngaEmri == emriIm()
        && request.resource.data.keys().hasOnly(['gid', 'grupiEmri', 'perdoruesi', 'uid', 'ngaUid', 'ngaEmri', 'koha'])
        && request.resource.data.get('grupiEmri', '') is string && request.resource.data.get('grupiEmri', '').size() <= 60;
      allow delete: if request.auth != null
        && (resource.data.get('uid', '') == request.auth.uid || pronarIGrupit(resource.data.gid) || eshteAdmin());
    }
    // v302: emrat/{emri} → { uid }: pronari e gjen llogarinë që fton (pa listë). Secili shkruan vetëm emrin e vet
    // (emri i hyrjes); e fshin i zoti (kur e ndryshon emrin) ose administratori.
    // v309 (pronari): çdo emër që e ka pasur një llogari mbetet i saj (edhe pasi e ndryshon); askush tjetër s'e merr. Lexohet edhe
    // pa hyrje (kontrolli para krijimit të llogarisë); s'mbishkruhet nga një llogari tjetër; e fshin VETËM administratori (fshirja e
    // llogarisë i liron krejt emrat e saj); administratori i zë edhe emrat e vjetër për pronarin e tyre.
    match /emrat/{em} {
      allow get: if true;
      allow list: if request.auth != null && eshteAdmin();
      allow create: if request.auth != null && !uFshi(request.auth.uid)
        && request.resource.data.keys().hasOnly(['uid', 'ndryshuarSe'])
        && ((em == emriIm() && request.resource.data.uid == request.auth.uid) || eshteAdmin());
      allow update: if request.auth != null && !uFshi(request.auth.uid)
        && resource.data.uid == request.auth.uid && request.resource.data.uid == request.auth.uid
        && request.resource.data.keys().hasOnly(['uid', 'ndryshuarSe']);
      allow delete: if request.auth != null && eshteAdmin();
    }
    // v242: regjistri i përbashkët i produkteve dhe furnizuesve (barkodi → emri, furnizuesi): e lexon kushdo me llogari,
    // e shkruan vetëm administratori (çka ka kontrolluar). I ndarë si kujtesa e grupit: p0..p9, px.
    match /kujtesa/{pjesa} {
      allow read: if request.auth != null;
      allow create, update: if request.auth != null && eshteAdmin() && pjesa.matches('p[0-9x]')
        && request.resource.data.keys().hasOnly(['p', 'ndryshuarSe']) && request.resource.data.p is map;
      allow delete: if request.auth != null && eshteAdmin();
    }
    // v242: produktet dhe furnizuesit që secili i mëson/shkruan, për kontrollin e administratorit
    match /kujtesa_pritje/{u} {
      allow read: if request.auth != null && (request.auth.uid == u || eshteAdmin());
      allow create, update: if request.auth != null && request.auth.uid == u && !uFshi(u)
        && request.resource.data.keys().hasOnly(['p', 'emri', 'ndryshuarSe']) && request.resource.data.p is map
        && request.resource.data.p.size() <= 4000 && request.resource.data.emri == emriIm();
      allow delete: if request.auth != null && (request.auth.uid == u || eshteAdmin());
    }
    // v242: grupet për kërkimin "Hyr në një grup" (emri i grupit dhe admini); i shkruan pronari i grupit
    match /grupet_publike/{g} {
      allow read: if request.auth != null;
      allow create, update: if request.auth != null && pronarIGrupit(g) && !uFshi(request.auth.uid)
        && request.resource.data.keys().hasOnly(['emri', 'pronarEmri', 'ndryshuarSe'])
        && emriIGrupitOk(request.resource.data) && request.resource.data.pronarEmri == emriIm();
      allow delete: if request.auth != null && (pronarIGrupit(g) || eshteAdmin()
        || !exists(/databases/$(database)/documents/grupet/$(g)));
    }
    // v246: pikat e përbashkëta të marketeve (v250: marketet e Stoku-t, të njëjtat për krejt merchandiserët). I lexon kushdo me
    // llogari; i krijon merchandiseri në emër të vet (kur është brenda marketit) ose administratori (me dorë në hartë);
    // v250: emrin/vendndodhjen i ndryshon dhe i fshin VETËM administratori.
    match /pikat/{id} {
      allow read: if request.auth != null;
      allow create: if request.auth != null && !uFshi(request.auth.uid) && pikaOk(request.resource.data)
        && request.resource.data.krijuarNga == request.auth.uid && request.resource.data.krijuarNgaEmri == emriIm()
        && !('emriNgaAdmini' in request.resource.data);
      allow update: if request.auth != null && eshteAdmin() && pikaOk(request.resource.data);
      allow delete: if request.auth != null && eshteAdmin();
    }
    // v242: kërkesat për t'u futur në një grup. Id = {grupi}_{uid}. Pronari e pranon me një ftesë (ftesat).
    match /kerkesat_grupi/{id} {
      allow read: if request.auth != null
        && (eshteAdmin() || resource.data.uid == request.auth.uid || anetarIGrupit(resource.data.gid)); // v384: administratori i pari (si te ftesat)
      allow create, update: if request.auth != null && !uFshi(request.auth.uid)
        && request.resource.data.uid == request.auth.uid && request.resource.data.emri == emriIm()
        && id == request.resource.data.gid + '_' + request.auth.uid
        && request.resource.data.keys().hasOnly(['gid', 'grupiEmri', 'uid', 'emri', 'koha'])
        && request.resource.data.gid is string
        && exists(/databases/$(database)/documents/grupet/$(request.resource.data.gid))
        && !anetarIGrupit(request.resource.data.gid)
        && request.resource.data.get('grupiEmri', '') is string && request.resource.data.get('grupiEmri', '').size() <= 60;
      allow delete: if request.auth != null
        && (resource.data.uid == request.auth.uid || pronarIGrupit(resource.data.gid) || eshteAdmin());
    }
    // v211: furnizuesit e administratorit, si sugjerim për krejt përdoruesit (edhe jashtë grupit)
    match /publike/furnizuesit {
      allow read: if request.auth != null;
      allow create, update: if eshteAdmin()
        && request.resource.data.keys().hasOnly(['lista', 'ndryshuarSe'])
        && request.resource.data.lista is list && request.resource.data.lista.size() <= 3000;
    }
  }
}
```

Pas vendosjes: admin-i duhet ta hapë aplikacionin një herë (telefon ose PC) me v164: ekipa e vjetër bëhet grupi "Ekipa"
(anëtarët, aktiviteti, afatet). Anëtarët e vjetër hyjnë vetë aty; të tjerët s'shohin askënd derisa të krijojnë
grup ose të pranojnë ftesë. Pa këto rregulla, Ekipa tregon "Grupet s'janë gati ende" (stoku/afatet punojnë).

## Kontakte/aksese që s'i kam

- Cloudflare Worker-i që lexon fotot me AI (`afatet-worker.js`) — **s'është në këtë repo**; përdoruesi e
  bën deploy vetë manualisht kur i jap kodin. Mos supozo qasje direkte në Cloudflare.
- Cloudflare Worker-i i njoftimeve (`worker/stoku-push.js`, NË repo) — e vendos përdoruesi te Cloudflare; çelësi privat
  VAPID i është dhënë vetëm atij (s'ruhet në repo). Nëse humbet: gjenero çift të ri, ndrysho `PUSH_VAPID` te ekipa.js
  dhe secrets te Worker-i (pajisjet riregjistrohen vetë, sepse çelësi ndryshon).
- Firebase console (rregullat, konfigurimi) — vetëm përdoruesi ka qasje; unë i jap tekstin e rregullave,
  ai i ngjit vetë.
- Pajisje reale (telefon/PDA/tablet) — asnjë provë s'është bërë në pajisje fizike, gjithçka është
  Playwright/mock. Thuaje këtë çdo herë kur raportosh se diçka "u testua" — sqaro se s'është provuar në
  pajisje reale.
