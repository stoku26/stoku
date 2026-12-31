# Stoku për orë (Galaxy Watch / Wear OS)

Aplikacion i vogël që tregon produktet që skadojnë sot, me:
- **Tile** (rrëshqit ekranin e orës): numri i produkteve që skadojnë sot.
- **Komplikacion** (numri në fytyrën e orës).
- **Listë**: prek një produkt për ta shënuar "u hoq nga rafti" (me "Zhbëj"); heqja ruhet në orë, shkon te serveri
  sapo ka internet (edhe me aplikacionin e mbyllur) dhe zbatohet te telefoni/PC sapo hapet Stoku.

Të dhënat vijnë nga Worker-i `stoku-push` (rrugët `/ora/*`, nga versioni 157).

## Ndërtimi
GitHub Actions (`.github/workflows/ora-apk.yml`) e ndërton dhe e provon AAB-në në çdo ndryshim te `ora/`. Te Google Play (Wear OS,
**Production**: `wear:production`) dërgohet VETËM kur e thotë pronari (*Run workflow* me `dergo=po`). S'ka më APK.

## Instalimi në orë
1. Në orë hap **Play Store**, kërko **Stoku** dhe instaloje.
2. Hape **Stoku** në orë: del kodi 6-shifror → në telefon: Stoku → Cilësimet → **Ora e dorës** → **Lidh orën**.
3. Tile: rrëshqit djathtas në orë → **+ Shto tile** → Stoku. Komplikacioni: mbaj gishtin te fytyra e orës → Customize → zgjidh **Stoku: skadojnë sot**.

## Nënshkrimi
AAB-ja nënshkruhet me çelësin e ngarkimit te `tel/` (`.github/apk/aab.sh`). Çelësat e vjetër te `ora/` (`stoku-ora.jks`,
`celesi-i-ri.p12.enc`, `celesi.lineage`) mbeten në repo, mos i fshi.
