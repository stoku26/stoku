# Stoku në Google Play: udhëzuesi

Aplikacioni (telefoni dhe ora) del VETËM në Google Play, si AAB (`stoku-play-NN.aab`), paketa **`app.stoku.android`**, nis në **anglisht**.
Përditësimi vetëm nga Play (PerditesimiPlay.kt, "Play In-App Updates"). Versioni "github" (APK te Releases, `site.stoku.vendas` /
`site.stoku.ora`, vetë-përditësimi) u fshi krejt më 22.12.2026 (pronari: "veq versioni aab na vyn per playstore jo tjeter. Fshije total
apk"). `play` ka mbetur si i vetmi `productFlavor`, që dosjet `src/play` dhe punët e CI-së të mos ndryshojnë.

**Paketa (pronari, 24.11.2026):** versioni play ka `applicationId = "app.stoku.android"` (te `defaultConfig`); kodi
(namespace `site.stoku.vendas`, klasat) s'ndryshon dhe çdo vend që do paketën e merr nga `packageName` / `${applicationId}`
(FileProvider `app.stoku.android.skedaret`, ikonat e jashtme, lidhja e Play-it). Pasi të publikohet në Play, paketa s'mund të ndryshohet më kurrë.
**Gjuha:** versioni play nis në anglisht (kur s'ka zgjedhje të ruajtur); shqipja te Settings → Language (Cilësimet → Gjuha, faqe më vete që nga 28.11.2026).
Testi `PlayTest` (vetëm play, CI "Versioni Play") e kontrollon paketën, anglishten dhe që asnjë ekran s'ka tekst shqip.

## Ku e gjen skedarin .aab
S'duhet me dorë: çdo version shkon vetë te Google Play (shiko "Përditësimet e mëvonshme"). Kur duhet skedari: GitHub → Actions → "Stoku Play
(telefoni)" ose "Stoku Play (ora)" → run-i → Artifacts → `stoku-play-aab` / `stoku-ora-play-aab` (90 ditë). Te Releases del vetëm kur Play s'e pranoi.

Nënshkrimi i AAB-së: me "çelësin e ngarkimit" (upload key), që është çelësi i ri i `tel/` (`tel/celesi-i-ri.p12.enc`, i enkriptuar me
sekretin `APK_FJALEKALIMI`; `.github/apk/aab.sh`). Gjurmët e tij (publike):

- SHA-1: `CE:78:DC:C7:F6:5D:1D:F9:E4:9E:58:45:B7:E3:64:DF:88:DD:F6:87`
- SHA-256: `E7:E5:38:84:E3:58:9F:81:8A:DC:68:51:E2:6D:1D:CC:8D:2B:E1:E8:17:9E:92:01:BD:DD:9C:19:7C:2C:B6:52`

## Hapat te Play Console (një herë; të kryer, aplikacioni është në Production)
1. **Llogaria e zhvilluesit**: https://play.google.com/console → regjistrimi (25 $ një herë) dhe verifikimi i identitetit.
   Kujdes: llogaritë personale të reja duhet ta testojnë aplikacionin së pari me **të paktën 12 testues për 14 ditë**
   ("Closed testing") para se ta publikojnë për të gjithë. Llogaria e organizatës (biznesit) s'e ka këtë kusht.
2. **Krijo aplikacionin**: emri `Stoku`, gjuha bazë **English (United States) – en-US**, App, Falas. Paketa merret vetë nga
   AAB-ja e parë: `app.stoku.android`.
3. **Play App Signing**: lëre si e propozon Google ("Google generates and manages the app signing key"). Ngarko
   `stoku-play-NN.aab`; Google e pranon çelësin e ngarkimit më lart.
4. **Firebase: s'duhet asgjë.** Aplikacioni lidhet me Firebase me REST (si web-i), pa e dërguar paketën as SHA-1, prandaj një
   kufizim i çelësit sipas aplikacioneve Android është i rrezikshëm. Paketa e re `app.stoku.android`
   punon njësoj (hyrja, të dhënat, njoftimet). S'ka nevojë për *Add app* te Firebase as për google-services.json.
5. **Përmbajtja e aplikacionit** (*Policy → App content*): krejt përgjigjet janë te pjesa "Përgjigjet për App content" më poshtë.
6. **Faqja te Play Store** (*Grow → Store listing*): tekstet më poshtë dhe figurat te `vendas/play/`:
   - Ikona: `vendas/play/ikona-512.png` (512 x 512)
   - Banda: `vendas/play/banda-1024x500.png`
   - Pamjet e telefonit (anglisht, 950 x 1688, 9:16): `vendas/play/pamjet-en/1-home.png`, `2-expiry-dates.png`, `3-stock.png`,
     `4-folder.png`, `5-home-dark.png`, `6-settings.png` (nga `PlayTest`, anët e zgjatura që raporti të jetë brenda kufirit 2:1 të Play-it; Grupi s'futet se pa
     server del vetëm "Connecting to the group..."). Linku: https://github.com/stoku26/stoku/tree/main/vendas/play/pamjet-en Pamjet shqip `vendas/play/pamjet/*.png` janë për listën shqip (opsionale, *Add translations → Albanian*).
7. **Publikimi**, me radhë (llogari personale e re):
   1. **Internal testing** (opsional, për provë të shpejtë): *Test and release → Testing → Internal testing → Create new release*
      → ngarko `stoku-play-NN.aab` → shënimet → *Next* → *Save and publish*. Testuesit (email Gmail) e marrin brenda pak minutash.
   2. **Closed testing** (i detyrueshëm para Production): *Closed testing → Create track* (ose "Alpha") →
      *Countries/regions*: Kosova, Shqipëria, Maqedonia e Veriut, Gjermania, Zvicra (ose krejt vendet) →
      *Testers*: listë me **të paktën 12** llogari Gmail (më mirë 14-15) → *Create new release* → *Add from library* (AAB-ja e fundit)
      → *Next* → *Save* → *Send for review*. Pas miratimit, secili testues e hap linkun e testit, shtyp *Become a tester* dhe e instalon.
   3. **14 ditë** pa ndërprerje me të paktën 12 testues të regjistruar (opted-in). Mos e çinstalojnë gjatë kësaj kohe.
   4. **Production**: *Dashboard → Apply for production* → pyetjet e Google-it për testin → pas miratimit *Production → Create new
      release* → *Add from library* → *Send for review*.
   - *Publishing overview → Send changes for review* hapet vetëm pasi të publikohet Internal testing ose të dërgohet Closed testing.
   - Paralajmërimet për "deobfuscation file" dhe "debug symbols" janë vetëm këshilla (s'duhen).
   - CI (`.github/apk/aab.sh`) e ndal AAB-në kur: ka lejen REQUEST_INSTALL_PACKAGES, kod të vetë-përditësimit (GitHub/APK), paketë tjetër
     nga `app.stoku.android`, ose libraritë arm64 pa faqe 16 KB (Google Play i refuzon që nga nëntori 2025).

## Përditësimet e mëvonshme (automatikisht, direkt te Production)
Pronari (22.12.2026): "Mos qo mo ne internal testing ose closed alpha. Prej ktij momenti gjith i qon ne production sa her qe ndryshojna diqka ne app ose
ne app te ores." Pas çdo ndryshimi të kodit në `main`, GitHub Actions i kalon testet e ekraneve (puna `provat`), e ndërton `stoku-play-NN.aab` (dhe
`stoku-ora-play-NN.aab` për orën) dhe i ngarkon vetë te Google Play, **Production** (telefoni) dhe **Wear OS Production** (ora): hapat "Hyrja te Google" dhe
"Google Play" te punët `release` të `vendas-apk.yml` dhe `ora-apk.yml`. Numri i versionit (`versionCode`) rritet vetë me çdo ndërtim. Google e kontrollon çdo
version para se të dalë (nga disa orë deri në disa ditë); pastaj del vetë, përveç kur te Play Console është ndezur *Managed publishing* (atëherë shtypet
*Publish changes* te *Publishing overview*).

- **S'del version i ri** kur push-i prek vetëm fjalorin (`assets/en.json`), testet ose dokumentet (p.sh. një version vetëm i web-it). Për ta dërguar
  megjithatë: Actions → "Stoku Play (telefoni)" ose "Stoku Play (ora)" → *Run workflow* → `main`.
- **Çka ka te Play tani:** Actions → "Gjendja te Google Play" → *Run workflow* (vetëm lexim); e njëjta listë del edhe në fund të çdo publikimi.

- **Pa çelës, pa sekret:** GitHub hyn te Google me *Workload Identity Federation* (27.11.2026): projekti `stoku-appi` (nr. 107114545225),
  pool `github`, provider `stoku` (OIDC `https://token.actions.githubusercontent.com`, kushti `assertion.repository=='stoku26/stoku'`),
  si service account-i `stoku-play@stoku-appi.iam.gserviceaccount.com` (roli *Workload Identity User* për repo-n stoku26/stoku).
  Te Play Console ky email është i ftuar te *Users and permissions* me lejet e release për Stoku. Asnjë skedar JSON s'është krijuar.
- **Track-u:** i shkruar në workflow: `production` dhe `wear:production` (ndryshorja `PLAY_TRACK` s'përdoret më). Track-et e testimit (internal, alpha,
  `wear:Ora - Closed testing`) mbeten te Play Console me versionet e vjetra; testuesit marrin versionin e Production, se e ka numrin më të madh.
- **Statusi:** provohet `completed` (100% e përdoruesve pas kontrollit). Kur Google s'pranon dërgim automatik për kontroll (p.sh. pas një refuzimi), provohet
  me `changesNotSentForReview` (pronari shtyp *Send for review* te *Publishing overview*), pastaj si `draft`.
- **Telefoni dhe ora njëri pas tjetrit** (`concurrency: google-play`): janë i njëjti aplikacion dhe Play mban vetëm një ndryshim të hapur njëherësh.
- **AAB-ja në GitHub vetëm kur duhet:** Release krijohet vetëm kur Play s'e pranoi, që të ngarkohet me dorë. Përndryshe AAB-ja mbetet 90 ditë te *Artifacts* e
  run-it. Rezultati ("u dërgua në Production" ose pse jo) del si shënim te run-i.

### Ku është konfiguruar krejt (për ta gjetur ose ndryshuar më vonë)
| Ku | Çka | Adresa |
|---|---|---|
| Google Cloud, projekti `stoku-appi` | *Google Play Android Developer API* dhe *IAM Service Account Credentials API* të aktivizuara | https://console.cloud.google.com/apis/dashboard?project=stoku-appi |
| Google Cloud → IAM → Service Accounts | `stoku-play@stoku-appi.iam.gserviceaccount.com` (pa asnjë çelës) | https://console.cloud.google.com/iam-admin/serviceaccounts?project=stoku-appi |
| Google Cloud → IAM → Workload Identity Federation | pool `github`, provider `stoku` (OIDC GitHub, kushti `assertion.repository=='stoku26/stoku'`, mapping `google.subject=assertion.sub`, `attribute.repository=assertion.repository`); *Connected service accounts*: `stoku-play` për `repository = stoku26/stoku` | https://console.cloud.google.com/iam-admin/workload-identity-pools/pool/github?project=stoku-appi |
| Play Console (llogaria "Duli", mendurb@gmail.com) → Users and permissions | `stoku-play@...` aktiv, vetëm aplikacioni Stoku, lejet: *View app information*, *Edit and delete draft apps*, *Release to production...*, *Release apps to testing tracks* (asnjë financë, s'është admin) | https://play.google.com/console/u/0/developers/6334670304860510181/users-and-permissions |
| GitHub stoku26/stoku | workflow-et `.github/workflows/vendas-apk.yml` dhe `ora-apk.yml` (puna `release`, `id-token: write`); track-u `production` / `wear:production` është i shkruar aty | https://github.com/stoku26/stoku/actions |

- **Dërgimi i parë direkt në Production (22.12.2026):** telefoni 1.0.18 [425] dhe ora 1.0.22 [1000159], të dyja me sukses ("Rezultati" te puna `release`).
- **Prova e parë (27.11.2026):** "Stoku APK" run 369 dhe "Stoku Ora APK" run 95: të dy hapat "Google Play" me sukses, si `completed` te
  Internal testing (telefoni) dhe Wear OS Internal testing (ora).
- **Për ta ndalur ngarkimin automatik:** te Play Console hiqe `stoku-play` nga Users and permissions (ose te Google Cloud fshije lidhjen e
  pool-it `github`). Atëherë AAB-ja e çdo versioni del te GitHub Releases, për ngarkim me dorë.

## Telefonat që kanë ende APK-në e vjetër
APK-ja e vjetër (`site.stoku.vendas`) është aplikacion më vete dhe s'merr më versione të reja. Instalohet Stoku nga Google Play, hyhet me
të njëjtën llogari (malli, afatet dhe grupi vijnë nga cloud), pastaj çinstalohet e vjetra. Vizitori (pa llogari) duhet të krijojë llogari para kësaj.

## Përgjigjet për App content (Play Console → Policy → App content)
- **Privacy policy:** `https://stoku.site/privacy.html` (shqip: `privatesia.html`)
- **App access (Sign in details):** *Is any part of your app restricted?* **Yes** → *Add instructions*:
  - Name `Test account`, Username / Password të një llogarie prove (p.sh. `googletest`) që e krijon pronari, e bën admin të një grupi
    dhe i shton disa produkte e afate. Mos e fshij dhe mos ia ndrysho fjalëkalimin. Kurrë llogarinë e administratorit.
  - *Any other information:*
    ```
    Only the username and password above are needed. There is no 2-step verification, code or payment.
    The test account is the admin of a group, so all sections are available (stock, expiry dates, group, activity, settings).
    Barcode scanning uses the camera, but barcodes can also be typed by hand.
    Location is optional and only used for the "Markets" section; markets can also be added without location.
    Wear OS app: 1) Open Stoku on the watch: a 6-digit code appears (it changes every 15 seconds; each code stays valid for 15 minutes).
    2) On the phone, sign in with the test account and open Settings > Watch > type the code > Connect watch.
    3) Within a few seconds the watch shows the expiry list of the test account. Tile and complication: add "Stoku" from the watch.
    ```
- **Ads:** *No, my app does not contain ads*. Nëse shtohen reklama më vonë: ndryshoje në *Yes* para atij versioni dhe përditëso Data safety.
- **Content rating:** Email `mendurb@gmail.com`, Category **All Other App Types**, prano IARC Terms.
  - Downloaded App (ratings-relevant content): **No**
  - User Content Sharing: interact/exchange content **Yes**; UGC primary source **No**; public nudity **No**; public graphic violence
    **No**; block users **Yes** (admini e heq kolegun, kushdo largohet vetë); report users **No**; chat moderation **No**;
    limited to invited friends only **Yes**
  - Online Content: krejt **No**. Age-Restricted Products: krejt **No**. Miscellaneous: krejt **No**.
- **Target audience:** vetëm **18 and over**; *Appeal to children* **No**.
- **Data safety:** shih "Data safety (përgjigjet)" më poshtë.
- **Government apps:** **No**. **Financial features:** *My app doesn't provide any financial features*. **Health:** asnjë.
- **App category:** App, **Business**. **Contact:** email `mendurb@gmail.com`, website `https://stoku.site`.

## Tekstet për Play Store (anglisht, gjuha bazë)
**Name:** Stoku

**Short description (≤ 80 characters):**
Stock and expiry dates under control: scan, track and work with your team.

**Full description:**
Stoku is an app for keeping track of stock and expiry dates in stores and for merchandisers.

• Stock: folders, products with barcodes, quantity with +/-, search and Excel.
• Expiry dates: add a date by scanning the barcode, see what has expired and what expires soon, mark "Removed from the shelf".
• Photograph the sheet: expiry dates are read automatically from a photo of the sheet.
• Group: work together with colleagues, see the whole group's expiry dates, removal requests and activity.
• Notifications: a daily notification about expiry dates at the time you choose.
• Merchandisers: markets, "You're at" and expiry dates by market.
• PDF for printing, Excel and a photo of the expiry dates.
• Works offline too; your data is saved in the cloud and you see it on every device, also at stoku.site.
• Light and dark, with the colors you choose.
• English and Albanian.

Stoku on your watch (Wear OS app):
• See the products that have expired and those that expire today or this week, right on your watch.
• Tap a product to see the details and mark it "Removed from the shelf"; it syncs with the phone app and the team.
• Search products, suppliers or barcodes from the watch.
• Tile: how many products expire today, at a glance.
• Complication: the number of products to remove, on your watch face.
• Pair the watch from the phone (Settings → Watch → Connect watch) with a 6-digit code.

Compatible watches:
• Round watches with Wear OS 3 or later, for example Samsung Galaxy Watch4 and newer, Google Pixel Watch and newer.
• The watch needs a Stoku account, the phone app for pairing, and an internet connection (Wi-Fi, mobile data or through the phone).

You can delete your account yourself at any time in Settings → Account.

## Tekstet për Play Store (shqip, përkthim opsional)
**Emri:** Stoku

**Përshkrimi i shkurtër (≤ 80 shenja):**
Malli dhe afatet e skadimit, nën kontroll: skano, shëno dhe puno me grupin.

**Përshkrimi i plotë:**
Stoku është aplikacion për regjistrimin e mallit dhe të afateve të skadimit në dyqan dhe për merchandiserët.

• Malli: folderat, produktet me barkod, sasia me +/-, kërkimi dhe Excel-i.
• Afatet: shto afatin me skanimin e barkodit, shiko çka ka skaduar dhe çka skadon së shpejti, shëno "U hoq nga rafti".
• Fotografo fletën: afatet lexohen vetë nga foto e fletës.
• Grupi: puno bashkë me kolegët, shiko afatet e krejt grupit, kërkesat për heqje nga rafti dhe aktivitetin.
• Njoftimet: njoftimi ditor për afatet në orën që zgjedh.
• Merchandiserët: marketet, "Je te" dhe afatet sipas marketit.
• PDF për printim, Excel dhe foto e afateve.
• Punon edhe pa internet; të dhënat ruhen në cloud dhe i sheh në çdo pajisje, edhe te stoku.site.
• E çelët dhe e errët, me ngjyrat që i zgjedh vetë.
• Shqip dhe anglisht.

Aplikacioni për orë (Wear OS):
• Shiko në orë produktet që kanë skaduar dhe ato që skadojnë sot ose këtë javë.
• Prek produktin për detajet dhe shënoje "U hoq nga rafti"; sinkronizohet me telefonin dhe me grupin.
• Kërko produkte, furnizues ose barkode nga ora.
• Tile: sa produkte skadojnë sot, me një shikim.
• Komplikacioni (complication): numri i produkteve për t'u hequr, në fytyrën e orës.
• Lidhe orën nga telefoni (Cilësimet → Ora e dorës → Lidh orën) me një kod 6-shifror.

Orët e përshtatshme:
• Orët e rrumbullakëta me Wear OS 3 e më të re, p.sh. Samsung Galaxy Watch4 e më të reja, Google Pixel Watch e më të reja.
• Duhen llogaria Stoku, aplikacioni në telefon për lidhjen dhe interneti (Wi-Fi, të dhënat ose përmes telefonit).

Llogarinë mund ta fshish vetë në çdo kohë te Cilësimet → Llogaria.

## Data safety (përgjigjet)
- Mbledh të dhëna: **Po**. Të enkriptuara gjatë dërgimit: **Po**. Krijimi i llogarisë: **Username and password**.
- Përdoruesi mund të kërkojë fshirjen: **Po**, URL `https://stoku.site/privacy.html#fshirja` (në aplikacion: Settings → Account → Delete account).
- Të dhënat (krejt për "App functionality", asnjë për reklama, asnjë s'shitet):
  - *Personal info → Email address* (Hyrja 136; **shënoje PARA se të dalë ky version**): Collected po, Shared jo (Resend = ofrues shërbimi), i ruajtur (jo *ephemeral*), i detyrueshëm
    për llogaritë e reja, qëllimi **Account management**. Kodet dërgohen nga `noreply@stoku.site`.
  - *Personal info → User IDs*: emri i përdoruesit (i detyrueshëm).
  - *Photos*: fotoja e profilit (opsionale) dhe foto e fletës që lexohet me AI (opsionale, s'ruhet).
  - *Location → Precise location*: vendndodhja e marketit kur e shton (vetëm merchandiserët, opsionale).
  - *App activity → Other user-generated content*: produktet, afatet, aktiviteti i grupit.
  - *Device or other IDs*: tokeni i njoftimeve (Firebase Cloud Messaging).
- Ndarja me palë të treta: Jo (Firebase/Google dhe Cloudflare janë "service providers" që punojnë për Stoku-n).

## Lejet e aplikacionit (versioni play)
Interneti, kamera (skanimi dhe foto e fletës), vendndodhja (vetëm kur aplikacioni është i hapur, për marketet), njoftimet, dridhja.

## Ora (Galaxy Watch / Wear OS) te i njëjti aplikacion
Pronari (26.11.2026): ora bashkë me telefonin te Play Store.
- `ora/` del vetëm si AAB (`stoku-ora-play-NN.aab`), paketa **`app.stoku.android`** si telefoni, përditësimi vetëm nga Play,
  versionCode 1 000 000 + NN që të mos përplaset me telefonin.
- AAB-ja e orës nënshkruhet me të njëjtin "upload key" si telefoni (`.github/apk/aab.sh`, gjurma SHA-1 CE:78:DC:…:F6:87).
- Play Console, një herë: *Test and release → Advanced settings → Form factors → **Add form factor → Wear OS*** (pranoje).
  Pastaj te *Testing* zgjidh lart **Wear OS** (në vend të "Phones, Tablets…") → *Create new release* → ngarko `stoku-ora-play-NN.aab`.
- *Store listing → Wear OS*: pamjet e orës (katrore, të paktën 384 x 384, pa kornizë) janë te `vendas/play/pamjet-ora/` (454 x 454,
  nga `ora/app/src/test/.../PamjetOraTest.kt`, CI "Stoku Play (ora)" → puna "pamjet"). Ose nga ora: dy butonat anash njëkohësisht.
- *App access* (udhëzimi për rishikuesin), shto:
  ```
  Watch app: open Stoku on the watch, a 6-digit code appears. On the phone app (signed in with the test account): Settings → Watch, enter the code and tap Connect watch.
  ```

