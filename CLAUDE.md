# Stoku (stoku.site): udhëzimet për Claude

**Para çdo pune lexo `SHENIME.md`** (memoria e projektit): të paktën "Rregulla teknike THEMELORE", hyrjet e fundit
`0000000.` në krye, "Gjëra që përdoruesi i ka refuzuar/anuluar", "Rrjedha e punës (git/PR)" dhe "Konventat e testimit".
Përditësoje në të njëjtin PR me çdo ndryshim domethënës.

## Komunikimi
- Përgjigju gjithmonë **shqip** (Kosovë, joformal) dhe thjesht, si për dikë jo-teknik.
- Pa vizë të gjatë ("—") në asnjë tekst që e sheh përdoruesi (në aplikacion dhe në përgjigje).
- Mos e përdor fjalën "sahat": ora, orën, orës.
- Thuaj gjithmonë që ndryshimi s'është testuar në pajisje të vërteta (s'kemi telefon, PDA, orë as Firebase real).

## Vazhdimi pas kufirit (rregull i përhershëm, nga pronari)
- Nëse puna ndërpritet përgjysmë se u arrit kufiri 5-orësh ose ai javor, pasi kufiri të rivendoset **vazhdo vetë ku ke mbetur**, automatikisht.
  Mos pritë që pronari të thotë "vazhdo". Vlen gjithmonë, në çdo bisedë, jo vetëm për një punë.
- Për ta bërë të mundur: gjatë punës së gjatë mbaj listën e detyrave (TaskCreate/TaskUpdate) të përditësuar dhe, kur ka punë të nisur
  (regresion në sfond, PR pa u bashkuar, publikim përgjysmë), planifiko një rikthim me `send_later` pas rreth një ore e vazhdo me të
  njëjtin plan; kur ai rikthim vjen, kontrollo gjendjen (git, CI, regresioni) dhe vazhdo, pastaj planifiko të radhën nëse mbeti punë.
- Pas rikthimit mos e ripërsërit çka u bë: lexo gjendjen (git log/status, lista e detyrave, SHENIME) dhe vazhdo nga hapi i parë i pambaruar.

## Projekti
- "Krejt projekti" = web (`index.html` telefoni/PDA, `pc.html` kompjuteri; kodi te `app-tel.js` / `app-pc.js`) +
  aplikacioni Android "Stoku" `vendas/` (Kotlin/Compose, pa WebView; i vetmi aplikacion i telefonit) + aplikacioni i orës
  `ora/` + Worker-i `worker/stoku-push.js`. Aplikacioni i vjetër `tel/` (WebView) u fshi (v255): te `tel/` kanë mbetur vetëm
  çelësat e nënshkrimit të `vendas/`; mos e rikthe as kodin, as urën `window.StokuAndroid`, as Release-t `tel-vNN`.
- `vendas/logjika` = bashkimi.js/ruajtja.js/afatet.js (edhe importi nga Excel)/lejet.js/marketet.js/xlsx.js + pjesa e pastër e ekipa.js (GrupiLogjika)
  + barkodet e JsBarcode-it (etiketat PDF) në Kotlin: kur ndryshon ndonjëri, `node teste/vendas-fikstura.js` (përdor Playwright)
  dhe përshtat Kotlinin (testet e krahasojnë me web-in).
- stoku.site = GitHub Pages pas Cloudflare. Rregullat e Firebase-it (28.11.2026): `.github/workflows/firebase-rregullat.yml` i
  krahason/publikon vetë nga SHENIME.md (stoku-play, "Firebase Rules Admin"); publikim automatik vetëm kur
  `firebase/publiko-automatikisht.txt` = "po", përndryshe me dorë (workflow_dispatch, menyra=publiko). Pa këtë: jepja pronarit skedarin.
  Cloudflare (27.11.2026, pronari: "e ndreqa cloudflare hina full access"): lidhja "Cloudflare API" (mcp.cloudflare.com) jep
  qasje të plotë te llogaria (Worker-at stoku-push/stoku-afatet, zona stoku.site, rregulla "Siguria"). Publiko vetëm pasi të kalojnë
  testet, pastaj krahaso kodin live me GitHub-in (sha256 e `worker.js` te `/workers/scripts/{emri}/content/v2`) dhe tregoja pronarit.
- Rregullat e Firebase (pronari, 17.11.2026: "Qoma gjithmon fajlin per firebase hi aty e mar"): sa herë ndryshojnë, dërgoja
  GJITHMONË si skedar krejt rregullat (`node teste/emu/rregullat.js > rregullat-firestore.txt` te scratchpad + SendUserFile), jo
  vetëm pjesën e re dhe jo të kopjuara me dorë në chat (në chat u gabua një herë 'lista' → 'lemma').

- Temat e ngjyrave (v310): `css/stoku-temat.css`, lista te `temat.js` dhe `vendas/.../ui/Temat.kt` i shkruan VETËM
  `python3 teste/temat-gjenero.py` (mos i ndrysho me dorë).

## Rregulla që s'thyhen
- Asnjë sekret në repo: çelësi privat VAPID, JSON-i i service account-it të FCM (vetëm te Cloudflare, `FCM_SA`),
  fjalëkalimi i APK-ve (sekreti `APK_FJALEKALIMI` në GitHub: mos e kërko, mos e ndrysho, mos e fshi).
  Mbeten në repo: `tel/stoku-tel.jks`, `ora/stoku-ora.jks`, `celesi-i-ri.p12.enc`, `celesi.lineage`.
- Mos e hiq kurrë administratorin (njihet VETËM nga uid-ja `USfaW6Lbm3dbxEF95aKMKadIaok1`: rregullat, ekipa.js, Lejet.kt,
  Worker-at; emri i përdoruesit ishte `mendurberisha`, 14.11.2026 u ndryshua në `duli96` dhe mund të ndryshojë sërish) as
  koleksionin `perdoruesit`.
- Mos i rikthe gjërat e refuzuara (lista e plotë te SHENIME), p.sh. chat-i, mesazhet e furnizuesve, "Jepja vetëm
  pasi ta njohësh personin", "Mos dil kur i fshin të dhënat", PDA v227, ngjyrat e çelëta te manifest-i.
- CSP: pa skripta inline dhe pa `onclick=` në HTML; kodi i ri te `app-tel.js` / `app-pc.js`. Shërbim i ri i jashtëm =
  CSP në meta të 8 faqeve (edhe `kushtet.html` v346, `privacy.html`/`terms.html` v358) + rreshti `CSP_CLOUDFLARE` te SHENIME + pronari e ndryshon rregullën "siguria" te Cloudflare.
- Ora e dorës: pa fusha teksti brenda aplikacionit (hyrja e sistemit, RemoteInput).
- Ora e dorës (pronari, 2.1.2027): asnjë shenjë ✓ dhe "nuk …", jo "s'…", te tekstet; barkodi shihet VETËM kur hapet produkti, jo te kartat (e provoi dhe e hoqi).
- "nuk skadon", jo "s'skadon" (pronari, 2.1.2027: "Po boni kudo"): kudo në web, telefon dhe orë; `v387.js` e ndal kthimin.
- Mos i ndrysho identifikuesit `stoku:ekipa:*`, grupin "ekipa", `anetaret`. Adresa e PC-së është `#/grupi` (`#/grupi/koleget`, v309);
  `#/ekipa/anetaret` dhe `#/ekipa...` duhet të punojnë gjithmonë.
- Emrat e përdoruesve (`emrat/{emri}`) mbeten të llogarisë; lirohen vetëm kur administratori e fshin llogarinë (v309).
- Pa emra ose identifikues modelesh të AI-së në commit, PR, kod ose skedarë.
- Gjuha (v355, pronari: "me majt men mos e harro"): kodi shqip, pamja shqip + anglisht (web tel, PC, Android). Çdo tekst
  i ri i pamjes duhet edhe anglisht te `perkthimi/en.json`, pastaj `python3 teste/perkthimi-gjenero.py`; `python3 teste/perkthimi-nxirr.py
  krejt` duhet "0 pa përkthim"; `privatesia.html`/`kushtet.html` kanë binjakët anglisht `privacy.html`/`terms.html` (v358): ndryshoji bashkë (merr çdo varg me shkronja; ai që s'është tekst i pamjes shkon te "injoro"). Android: `Text` nga `site.stoku.vendas.ui` (jo `androidx.compose.material3.Text`).

## Çdo ndryshim në web
1. `git fetch origin main && git checkout -B claude/qysh-funksionon-ilbmdw origin/main` (ose dega e bisedës).
2. Ndryshimi + test i ri te `teste/` (shtoje edhe te lista e `teste/regresioni.sh`).
3. Rrit `CACHE` te `sw.js` dhe `?v=` të çdo skedari të ndryshuar: `index.html`, `pc.html` dhe SHELL te `sw.js`.
4. Te `versioni.js` rrit `v` dhe `emri` (versioni te Cilësimet) dhe shto hyrje te `teRejat.js` ("Çfarë ka të re", v323: del VETËM te
   Cilësimet, jo vetë në hyrje); për Android hyrje te `TeRejat.kt` (del te faqja e përditësimit dhe te Cilësimet).
   Release notes te Google Play në ÇDO version, shqip + anglisht (pronari, 29.12.2026: "Maje men ne qdo update me i qu"): telefoni nga `TeRejat.kt`,
   ora nga `ora/play-te-rejat.txt` + `ora/play-te-rejat-sq.txt` (paragraf i ri në krye te të dyja). Vetëm çka është e re: kurrë i njëjti tekst me versionin e kaluar (CI e ndal).
5. Hyrje e re në krye të listës `0000000.` te `SHENIME.md`.
6. `node teste/gjej-vizat.js index.html pc.html app-tel.js app-pc.js fillimi-tel.js fillimi-pc.js firebase-tel.js
   firebase-pc.js versioni.js porta.js afatet.js privatesia.html kushtet.html privacy.html terms.html 404.html android.html` duhet të japë "gjithsej 0".
7. Regresioni i plotë: pas commit-it `bash teste/regresioni-shpejt.sh > teste/regresioni-vNNN.txt` (8 pjesë njëkohësisht, rreth 15 min, në sfond);
   krahasoje me të fundit. Një nga një: `bash teste/regresioni.sh` (rreth 30 min; mos i ndrysho skedarët ndërsa punon).
8. Commit, push, PR (përshkrim shqip), merge me SHA-në e plotë, sinkronizo degën me main, prit deploy-in e Pages.

Ndryshimet vetëm në `vendas/` ose `ora/` (Kotlin): pa version të web-it, vetëm shënim te SHENIME; AAB-të i ndërton
GitHub Actions (në push, vetëm për kontroll). Tekste të reja vetëm për telefonin/orën: `python3 teste/perkthimi-gjenero.py pa-web`.
Vetëm AAB për Google Play (pronari, 22.12.2026: "veq versioni aab na vyn ... Fshije total apk"): versioni `github` (APK) u fshi te `vendas/`
dhe `ora/`; MOS e rikthe. MOS i riemërto `vendas-apk.yml` / `ora-apk.yml` (versionCode numërohet sipas skedarit). Udhëzuesi `vendas/PLAY.md`.
Google Play VETËM kur e thotë pronari (29.12.2026: "asniher prej sotit mos dergo ne play automatikisht pa te thon une"): push-i në `main` ndërton dhe provon, por
s'dërgon gjë, as telefonin as orën. Ndryshimet mblidhen në `main`; kur pronari thotë "dërgoje": Run workflow i `vendas-apk.yml` / `ora-apk.yml` në `main` me
`dergo=po` (vetëm atë që e tha), track `production` / `wear:production`, pa çelës/sekret (Workload Identity, service account `stoku-play`). Para dërgimit shiko që shënimet
e mbledhura hyjnë në 500 shenja. Webi (stoku.site) publikohet si më parë, pa pyetur. KURRË te
internal, alpha ose closed pa "ok" të qartë nga pronari për atë rast ("mos qo mo ne closed testing edhe internal testing pa te thon une ok"). AAB-ja te GitHub Releases vetëm kur Play s'e pranoi. Mos
shto çelës JSON as sekret `PLAY_SA_JSON`; mos e fshi lidhjen. Çka ka te Play tani: workflow "Gjendja te Google Play". Detajet: `vendas/PLAY.md` →
"Përditësimet e mëvonshme".

## Testet (`teste/`)
- Fjalia e re me vlera brenda (emër, numër, datë) shtohet edhe te `teste/anglishtja-fjali.json` (`v373-anglisht.js`: asnjë fjalë shqip në anglisht).
- Playwright + Firestore i rremë (`fs-server.js`); `teste/wp/` për Worker-in. Herën e parë në kontejner të ri:
  `(cd teste/npm && npm ci) && (cd teste/wp && npm ci)`.
- `teste/server-cloudflare.py` (porti 8765) i shton çdo përgjigjeje header-at si Cloudflare (CSP nga `CSP_CLOUDFLARE`).
- `teste/` s'publikohet në stoku.site (`_config.yml`). Dalja e testeve (pamjet, `r5-*.txt`) s'futet në git.
