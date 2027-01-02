/*
 * "Çfarë ka të re", lista e ndryshimeve (telefon dhe PC). v318 u fshi, v323 u rikthye (pronari: "shtoja apet cfare ka te re"):
 * hapet VETËM nga Cilësimet (afër Privatësisë), s'del më vetë në hyrje. Numri i versionit te Cilësimet vjen nga versioni.js.
 *
 * SI PUNON: sa herë del një version i ri, shto NJË HYRJE NË KRYE të listës, me:
 *   v      = numri i versionit — I NJËJTI me numrin te sw.js (var CACHE = 'stoku-vNN') dhe te "teRejat.js?v=NN"
 *   versioni = ai që sheh përdoruesi, "1.0.1" (MAJOR.MINOR.PATCH): rregullim i vogël → rrit të fundit (1.0.1 → 1.0.2);
 *            diçka e re → rrit të mesit, i fundit 0 (1.0.2 → 1.1.0); ndryshim i madh i të gjithë aplikacionit → 2.0.0.
 *            Nëse ka dy hyrje me të njëjtin v (tel + pc), të dyja e kanë të njëjtin `versioni`.
 *            në index.html, pc.html dhe sw.js (SHELL);
 *   data   = data e publikimit (VVVV-MM-DD);
 *   titulli = një rresht i shkurtër;
 *   pikat  = çfarë u shtua ose u përmirësua, me fjalë të thjeshta për punëtorët dhe menaxheren (jo teknike).
 *   platforma (opsionale) = 'tel' (vetëm telefoni) ose 'pc' (vetëm kompjuteri); pa të = të dyja.
 *            Telefoni s'i tregon hyrjet 'pc', kompjuteri s'i tregon hyrjet 'tel'.
 *   vetemAdmini (opsionale) = true: e sheh vetëm administratori (p.sh. lejet e përdoruesve, që të tjerët s'duhet
 *            ta dinë as që ekzistojnë).
 * Aplikacioni e mban mend versionin e fundit që përdoruesi e ka parë; në hyrje i tregon vetëm hyrjet më të reja.
 */
(function (root) {
  'use strict';

  var LISTA = [
    { v: 387, versioni: '1.84.1', data: '2027-01-02', titulli: 'Tekste më të qarta për afatet', pikat: [
      'Kudo shkruan "nuk skadon", që të lexohet më lehtë.'
    ] },
    { v: 386, versioni: '1.84.0', data: '2027-01-01', titulli: 'Problemet raportohen vetë', pikat: [
      'Kur ndodh një gabim, raporti na dërgohet vetë dhe ti e sheh që u dërgua. Pa internet dërgohet kur të lidhesh.',
      'Raporti s\'përmban fjalëkalime, produkte ose afate.'
    ] },
    { v: 386, versioni: '1.84.0', data: '2027-01-01', titulli: 'Cilësimet: Gabimet', vetemAdmini: true, pikat: [
      'Te Cilësimet del "Gabimet" kur ndonjë aplikacion ka dërguar një raport; kur s\'ka gabime, fshihet.'
    ] },
    { v: 385, versioni: '1.83.4', data: '2026-12-31', titulli: 'Rregullim te data e afatit', pikat: [
      'Kur viti shkruhet gabim (p.sh. 0202), Stoku e tregon menjëherë dhe s\'e ruan një datë të pasaktë.'
    ] },
    { v: 384, versioni: '1.83.3', data: '2026-12-31', titulli: 'Siguria dhe rregullime', pikat: [
      'Stoku u kontrollua i tëri: u ndreqën gabime të vogla dhe u forcua siguria.',
      'Kur hyn sërish në një grup, kolegët i shohin menjëherë afatet dhe produktet e tua.',
      'Mesazhet tregojnë qartë kur s\'ka internet dhe kur fjalëkalimi s\'është i saktë.',
      'Te etiketat PDF shkronjat e huaja (p.sh. serbisht, turqisht) dalin të lexueshme.'
    ] },
    { v: 383, versioni: '1.83.2', data: '2026-12-31', titulli: 'Afatet: njësoj kudo', platforma: 'tel', pikat: [
      'Butonat sipër zbehen qetë kur e ngjit listën, pa u përkulur, njësoj si te aplikacioni Android.'
    ] },
    { v: 382, versioni: '1.83.1', data: '2026-12-30', titulli: 'Stoku në Google Play', platforma: 'tel', pikat: [
      'Te Cilësimet, poshtë versionit, është tani butoni i vogël i Google Play.'
    ] },
    { v: 381, versioni: '1.83.0', data: '2026-12-30', titulli: 'Afatet: filtri te kërkimi', platforma: 'tel', pikat: [
      'Te Afatet, kërkimi rri gjithmonë sipër dhe filtri është brenda tij: zgjidh gjendjen dhe muajin, hiqi me ×.'
    ] },
    { v: 380, versioni: '1.82.1', data: '2026-12-30', titulli: 'Rregullim te Afatet', platforma: 'tel', pikat: [
      'Kartat s\'dalin më anash filtrave kur e ngjit listën.'
    ] },
    { v: 379, versioni: '1.82.0', data: '2026-12-29', titulli: 'Afatet: butonat mbeten pranë', platforma: 'tel', pikat: [
      'Te Afatet, kur e ngjit listën, butonat dalin të vegjël pranë titullit dhe filtrat mbeten sipër.'
    ] },
    { v: 378, versioni: '1.81.1', data: '2026-12-24', titulli: 'Rregullim në anglisht', pikat: [
      'Udhëzimi për lidhjen e orës e ka të njëjtin emër si butoni.'
    ] },
    { v: 377, versioni: '1.81.0', data: '2026-12-23', titulli: 'Hyrja me email', pikat: [
      'Shto emailin tënd te Cilësimet, Llogaria, dhe konfirmoje me kodin që të vjen.',
      'Hyn me emrin e përdoruesit ose me email.',
      'Nëse e harron fjalëkalimin, kodi për ta ndryshuar të vjen me email.'
    ] },
    { v: 376, versioni: '1.80.4', data: '2026-12-23', titulli: 'Rregullim', platforma: 'pc', pikat: [
      'Dritarja e Cilësimeve hapet si duhet edhe kur kompjuteri e kishte ruajtur pamjen e vjetër.'
    ] },
    { v: 375, versioni: '1.80.3', data: '2026-12-23', titulli: 'Logoja pa lëvizje', pikat: [
      'Logoja është gjithmonë vetëm "stoku.", pa u ndryshuar nga barkodi.'
    ] },
    { v: 375, versioni: '1.80.3', data: '2026-12-23', titulli: 'Cilësimet në një dritare të madhe', platforma: 'pc', pikat: [
      'Cilësimet hapen në një dritare të madhe: menyja majtas, kartat krah për krah.',
      'Mbyllen me X, me Esc ose duke klikuar jashtë dritares.'
    ] },
    { v: 374, versioni: '1.80.2', data: '2026-12-22', titulli: 'Ballina më e pastër', platforma: 'pc', pikat: [
      'Ballina është pa butonat e afateve: të njëjtat veprime janë te Afatet.',
      'Butonat "Shkëput" te pajisjet dhe tekstet e zbehta lexohen mirë në çdo temë.',
      'Anglishtja u ndreq në shumë vende (p.sh. "Added by", "11 days").'
    ] },
    { v: 374, versioni: '1.80.2', data: '2026-12-22', titulli: 'Rregullime', platforma: 'tel', pikat: [
      'Tekstet e zbehta lexohen mirë në çdo temë.',
      'Anglishtja u ndreq në shumë vende (p.sh. "Added by", "11 days").'
    ] },
    { v: 373, versioni: '1.80.1', data: '2026-12-22', titulli: 'Rregullime dhe përmirësime', pikat: [
      'Në anglisht, emrat e produkteve mbeten si i ke shkruar (p.sh. "Mars 51g").',
      'Produkti që e heq nga rafti në orë s\'kthehet më te lista e orës.'
    ] },
    { v: 373, versioni: '1.80.1', data: '2026-12-22', titulli: 'Kontrolli vetëm te ti', vetemAdmini: true, pikat: [
      'Produktet dhe furnizuesit që presin kontrollin i sheh vetëm administratori.'
    ] },
    { v: 372, versioni: '1.80.0', data: '2026-12-22', titulli: 'Cilësimet në faqe të plotë', platforma: 'pc', pikat: [
      'Cilësimet s\'janë më dritare e vogël: hapen në krejt ekranin, me kategoritë majtas, listën në mes dhe detajet djathtas.',
      'Te Pamja sheh menjëherë si duket Stoku me temën, ngjyrat, dendësinë dhe shkronjat që zgjedh.'
    ] },
    { v: 371, versioni: '1.79.0', data: '2026-12-22', titulli: 'Faqja përshtatet në çdo ekran', platforma: 'pc', pikat: [
      'Në ekranet e mëdha (4K, QHD, ultrawide) shkronjat dhe butonat zmadhohen vetë dhe faqja e mbush ekranin.',
      'Në laptop dhe në dritare të ngushta emrat e produkteve kanë më shumë vend, dhe butoni "+" te sasia s\'pritet më.'
    ] },
    { v: 370, versioni: '1.78.3', data: '2026-12-22', titulli: 'Aktiviteti me emrin e produktit', pikat: [
      'Te Aktiviteti i grupit del emri i produktit (p.sh. "Ti shtove Kos 500g"), jo më vetëm numri i afateve.'
    ] },
    { v: 370, versioni: '1.78.3', data: '2026-12-22', titulli: 'Stoku nga Google Play', platforma: 'tel', pikat: [
      'Në telefon Android, butoni te Cilësimet të çon direkt te Stoku në Google Play.'
    ] },
    { v: 369, versioni: '1.78.2', data: '2026-12-03', titulli: 'Dritarja e njoftimeve', platforma: 'tel', pikat: [
      'Dritarja e njoftimeve: anglishtja u ndreq dhe produktet që kanë skaduar dalin të parat, para atyre që skadojnë sot.'
    ] },
    { v: 368, versioni: '1.78.1', data: '2026-11-28', titulli: 'Barkodi në mes', platforma: 'tel', pikat: [
      'Te hyrja, barkodi që kthehet në logo është tani saktë në mes të ekranit, si shkronjat.',
      'Hyrja është e zezë deri në skaj: shiriti sipër dhe poshtë kanë të njëjtën ngjyrë.'
    ] },
    { v: 367, versioni: '1.78.0', data: '2026-11-28', titulli: 'Hyrja e re', platforma: 'tel', pikat: [
      'Faqja e hyrjes zë tërë ekranin, pa kutinë: në sfond ikonat e Stoku-t (ushqime, pije, kutia, kamioni) lëvizin shumë ngadalë, në zig-zag.',
      'Logoja më e madhe; poshtë "Hyr" janë "Krijo llogari" dhe "Hyr si vizitor" krah për krah.'
    ] },
    { v: 366, versioni: '1.77.0', data: '2026-11-28', titulli: 'Ballina dhe njoftimet si te aplikacioni', platforma: 'tel', pikat: [
      'Ballina: kartat s\'kanë më "Hape" dhe "Krejt"; prek kartën, numrin ose muajin te grafiku dhe hapet pikërisht ajo që tregon.',
      'Cilësimet → Njoftimet → "Llojet e njoftimeve": zgjedh cilat njoftime të vijnë.',
      'Gjuha është rresht më vete te Cilësimet; kërkimi te Ballina quhet "Kërko gjithçka" dhe gjen edhe cilësimet.'
    ] },
    { v: 365, versioni: '1.76.10', data: '2026-11-28', titulli: 'Malli pa afatet', pikat: [
      'Te Malli, në vend të numrit të afateve të skaduara, del sasia e copëve gjithsej në stok (afatet janë te faqja e tyre).',
      'U rregullua hyrja te stoku.site: faqja nuk lidhej me serverin ("S\'u lidh me serverin").'
    ] },
    { v: 364, versioni: '1.76.9', data: '2026-11-28', titulli: 'Data dhe furnizuesi më të qartë', pikat: [
      'Kur data e skadimit s\'është e saktë (p.sh. 33-05-26), Stoku të thotë menjëherë pse: dita 1 deri 31, muaji 1 deri 12, sa ditë ka ai muaj.',
      'Lista e furnizuesve (telefoni) s\'ka më "Mbyll": del kur shkruan dhe mbyllet vetë kur i fshin krejt shkronjat.'
    ] },
    { v: 363, versioni: '1.76.8', data: '2026-11-27', titulli: 'Anglishtja më e saktë', pikat: [
      'Në anglisht, aktiviteti i grupit dhe njoftimet s\'kanë më fjalë shqip (p.sh. "You removed it from the shelf").',
      'Te njoftimet, emrat e produkteve mbeten siç i ke shkruar, edhe kur gjuha është anglisht.',
      'Disa tekste anglisht u bënë më të qarta (US English).'
    ] },
    { v: 362, versioni: '1.76.7', data: '2026-11-27', titulli: 'Përditësimi pa rindezje', pikat: [
      'Kur hap Stoku-n pas një versioni të ri, faqja s\'rindizet më pas pak sekondash (logoja dhe krejt nga fillimi).',
      'Kur përditësimi kërkon rindezje, del një ekran i shkurtër me logon derisa versioni i ri të jetë gati.'
    ] },
    { v: 361, versioni: '1.76.6', data: '2026-11-26', titulli: 'Ruajtja në cloud më e sigurt', pikat: [
      'Kur ruajtja në cloud dështon për një moment (p.sh. pa internet), Stoku provon vetë sërish derisa të ruhet, pa pritur ndryshimin tjetër.',
      'Kjo vlen për produktet e kontrolluara nga administratori, produktet e grupit dhe afatet e mallin që i shohin kolegët.'
    ] },
    { v: 360, versioni: '1.76.5', data: '2026-11-25', titulli: 'Gjuha anglisht', pikat: [
      'Në anglisht përkthehen edhe tekstet me emra dhe numra (p.sh. "3 foldera dhe 45 produkte u fshinë…", kodi i rivendosjes së fjalëkalimit, butonat me numërim).',
      'Në anglisht edhe folderat e parazgjedhur dhe të dhënat shembull të vizitorit dalin anglisht.'
    ] },
    { v: 359, versioni: '1.76.4', data: '2026-11-24', titulli: 'Gjuha anglisht', pikat: [
      'Në anglisht, fjala "Today" te kutia e ditëve të afatit s\'ndahet më në dy rreshta.'
    ] },
    { v: 358, versioni: '1.76.3', data: '2026-11-24', titulli: 'Privatësia dhe kushtet', pikat: [
      'Faqet e privatësisë dhe të kushteve të përdorimit hapen në gjuhën e aplikacionit (anglisht ose shqip).'
    ] },
    { v: 357, versioni: '1.76.2', data: '2026-11-24', titulli: 'Gjuha anglisht', pikat: [
      'Në anglisht përkthehen më mirë tekstet me numra të ndarë me " · " (p.sh. "5 afate · 1 faqe A4").'
    ] },
    { v: 356, versioni: '1.76.1', data: '2026-11-22', titulli: 'Gjuha anglisht', pikat: [
      'Në anglisht janë përkthyer edhe tekstet që kishin mbetur shqip (p.sh. "Krejt", muajt, ditët e javës, emrat e ngjyrave).'
    ] },
    { v: 355, versioni: '1.76.0', data: '2026-11-22', titulli: 'Gjuha anglisht', pikat: [
      'Stoku tani mund të përdoret edhe në anglisht: Cilësimet → Pamja → Gjuha → English. Zgjedhja ruhet në këtë pajisje.'
    ] },
    { v: 354, versioni: '1.75.3', data: '2026-11-22', titulli: 'Shiriti poshtë', pikat: [
      'Butonat poshtë janë gjithmonë në të njëjtin vend, me Ballinën në mes. Kur një pjesë s\'të lejohet, mungon vetëm butoni i saj.'
    ], platforma: 'tel' },
    { v: 353, versioni: '1.75.2', data: '2026-11-22', titulli: 'Shiriti poshtë', pikat: [
      'Shiriti poshtë është sërish si më parë.'
    ], platforma: 'tel' },
    { v: 351, versioni: '1.75.0', data: '2026-11-21', titulli: 'Fshi llogarinë', pikat: [
      'Llogarinë mund ta fshish vetë te Cilësimet → Llogaria → "Fshi llogarinë": shkruan fjalëkalimin dhe konfirmon.',
      'Fshihen përgjithmonë stoku, afatet, fotoja e profilit, njoftimet dhe anëtarësia në grup, në të gjitha pajisjet.'
    ] },
    { v: 350, versioni: '1.74.4', data: '2026-11-21', titulli: 'Logoja', pikat: [
      'Logoja lart, pas hyrjes, kthehet nga barkodi në "stoku." pas 1 sekonde.'
    ] },
    { v: 349, versioni: '1.74.3', data: '2026-11-20', titulli: 'Logoja', pikat: [
      'Logoja duket si barkod 1.5 sekonda, pastaj kthehet në "stoku.". Në hyrje kjo ndodh sa herë del.',
      'Pas hyrjes, logoja lart e bën këtë vetëm një herë; pastaj mbetet vetëm "stoku." derisa ta mbyllësh dhe ta hapësh sërish Stoku-n.'
    ] },
    { v: 348, versioni: '1.74.2', data: '2026-11-20', titulli: 'Krijimi i llogarisë', pikat: [
      'Kutitë "Pajtohem me Kushtet e përdorimit" dhe "Punoj si merchandiser" kanë pamje më të thjeshtë, si katrorë të vegjël.'
    ] },
    { v: 347, versioni: '1.74.1', data: '2026-11-20', titulli: 'Krijimi i llogarisë', pikat: [
      'Kur krijon një llogari të re, shëno kutinë "Pajtohem me Kushtet e përdorimit" (e para, mbi "Punoj si merchandiser").'
    ] },
    { v: 346, versioni: '1.74.0', data: '2026-11-20', titulli: 'Kushtet e përdorimit', pikat: [
      'Te Cilësimet, afër Privatësisë, tani janë edhe Kushtet e përdorimit: rregullat për përdorimin e Stoku-t. Lidhja është edhe poshtë faqes së hyrjes.'
    ] },
    { v: 345, versioni: '1.73.10', data: '2026-11-19', titulli: 'Fotot e profilit', pikat: [
      'Fotoja e profilit e një kolegu s\'humbet më nga lista kur dy veta e ndryshojnë foton në të njëjtën kohë.'
    ] },
    { v: 344, versioni: '1.73.9', data: '2026-11-19', titulli: 'Fshirja e llogarisë', vetemAdmini: true, pikat: [
      'Kur administratori fshin një llogari, fshihen edhe fotoja e profilit, njoftimi ditor dhe lidhja me orën e dorës te serveri i njoftimeve.'
    ] },
    { v: 343, versioni: '1.73.8', data: '2026-11-19', titulli: 'Njoftimet në iPhone', platforma: 'tel', pikat: [
      'Në iPhone njoftimet s\'e përsërisin më "Stoku" në titull (iPhone e shkruan vetë "from Stoku" poshtë tij).'
    ] },
    { v: 342, versioni: '1.73.7', data: '2026-11-19', titulli: 'Importi nga Excel', pikat: [
      'Excel-ët me shkrime shumë larg djathtas ose shumë poshtë në fletë importohen pa e ngadalësuar aplikacionin.'
    ] },
    { v: 341, versioni: '1.73.6', data: '2026-11-19', titulli: 'Rregullime', platforma: 'tel', pikat: [
      'Versioni i ri i aplikacionit ngarkohet vetë edhe kur je te Ballina (më parë duhej ta mbyllje e ta hapje aplikacionin).',
      'Kur kthehet interneti, aplikacioni lidhet sërish vetë edhe nga Ballina.'
    ] },
    { v: 341, versioni: '1.73.6', data: '2026-11-19', titulli: 'Rregullime', platforma: 'pc', pikat: [
      'Mesazhet pas shkëputjes së pajisjeve qëndrojnë aq sa duhet në ekran.',
      'Zvarritja e diçkaje nga jashtë mbi një folder s\'shkakton më gabim.'
    ] },
    { v: 340, versioni: '1.73.5', data: '2026-11-19', titulli: 'Kërkimi më i shpejtë', platforma: 'tel', pikat: [
      'Kërkimi te Ballina s\'e ngadalëson më shkrimin, edhe kur kolegët kanë shumë mall.'
    ] },
    { v: 339, versioni: '1.73.4', data: '2026-11-18', titulli: 'Malli i kolegëve', platforma: 'tel', pikat: [
      'U rregullua ndarja e mallit me kolegët e grupit: më parë s\'ruhej dot dhe kolegët s\'e gjenin mallin tënd te kërkimi i Ballinës.'
    ] },
    { v: 339, versioni: '1.73.4', data: '2026-11-18', titulli: 'Malli i kolegëve', platforma: 'pc', pikat: [
      'U rregullua ndarja e mallit me kolegët e grupit: më parë s\'ruhej dot dhe kolegët s\'e gjenin te kërkimi.'
    ] },
    { v: 336, versioni: '1.73.1', data: '2026-11-18', titulli: 'Ballina dhe Cilësimet', platforma: 'tel', pikat: [
      'Te Ballina s\'ka më butonat e shpejtë (Skano, Afat i ri, Skanim i shpejtë, PDF), as te "Përshtat faqen".',
      'Titulli i Cilësimeve është tani në të njëjtën vijë si te Malli, Afatet dhe Grupi.'
    ] },
    { v: 335, versioni: '1.73.0', data: '2026-11-18', titulli: 'Malli i kolegëve', platforma: 'tel', pikat: [
      'Kërkimi te Ballina gjen edhe mallin e kolegëve të grupit tënd: emrin, barkodin, folderin dhe sasinë (vetëm brenda grupit).',
      'Malli yt ndahet vetë me kolegët e grupit (vetëm për kërkim). Kur del nga grupi, hiqet.'
    ] },
    { v: 335, versioni: '1.73.0', data: '2026-11-18', titulli: 'Malli me grupin', platforma: 'pc', pikat: [
      'Malli yt ndahet vetë me kolegët e grupit, që ta gjejnë te kërkimi i Ballinës në telefon. Kur del nga grupi, hiqet.'
    ] },
    { v: 334, versioni: '1.72.0', data: '2026-11-18', titulli: 'Ballina e re', platforma: 'pc', pikat: [
      'Ballina ka pamje të re: lart përshëndetja dhe fjalia e ditës ("1 produkt skadon sot, 2 nesër"), butonat Afat i ri, Lexo nga foto, Importo Excel, PDF për printim dhe numrat kryesorë.',
      'Poshtë është tabela e afateve të 14 ditëve të ardhshme, djathtas furnizuesit dhe grafiku i 6 muajve.',
      'Te Ballina, anësorja majtas tregon kolegët e grupit (kush është online) dhe aktivitetin e fundit.'
    ] },
    { v: 334, versioni: '1.72.0', data: '2026-11-18', titulli: 'Grupi', platforma: 'tel', pikat: [
      'Te Grupi s\'del më data lart, dhe titulli është në të njëjtën lartësi si te Malli, Afatet dhe Cilësimet.'
    ] },
    { v: 333, versioni: '1.71.2', data: '2026-11-18', titulli: 'Ballina', platforma: 'tel', pikat: [
      'Faqja kryesore (butoni me ikonën në mes të shiritit poshtë) tani quhet Ballina, si në kompjuter.',
      'Kërkimi te Ballina gjen edhe afatet e kolegëve të grupit tënd (vetëm brenda grupit). Me një prekje hapet Grupi te afatet e atij kolegu.'
    ] },
    { v: 332, versioni: '1.71.1', data: '2026-11-18', titulli: 'Grupi dhe butoni Dil', platforma: 'tel', pikat: [
      'Te Grupi → Përmbledhja s\'del më "Online tani" me rrathët e kolegëve: kush është online e sheh te Kolegët.',
      'Butoni "Dil" tani është te karta e profilit, në krye të Cilësimeve (si te aplikacioni Android), jo më brenda faqes Llogaria.'
    ] },
    { v: 332, versioni: '1.71.1', data: '2026-11-18', titulli: 'Grupi', platforma: 'pc', pikat: [
      'Te Grupi → Përmbledhja s\'del më karta "Online tani": kush është online e sheh te Kolegët.'
    ] },
    { v: 331, versioni: '1.71.0', data: '2026-11-18', titulli: 'Ballina', platforma: 'pc', pikat: [
      'Në kompjuter ka faqe të re të parë: Ballina (butoni me shtëpinë mbi Malli, Afatet dhe Grupi). Adresa: stoku.site/#/ballina.',
      'Aty sheh me një shikim afatet, çfarë skadon së pari, grafikun e 6 muajve, mallin, furnizuesit dhe grupin. Çdo kartë hap faqen e vet.'
    ] },
    { v: 330, versioni: '1.70.3', data: '2026-11-18', titulli: 'Ora e dorës', platforma: 'tel', pikat: [
      'Kur ora është e lidhur, te Cilësimet → Ora e dorës s\'del më për një moment zgjedhja Galaxy Watch / Apple Watch as kutia e kodit: derisa kontrollohet del "Duke kontrolluar orën…", pastaj karta e orës.',
      'Excel-i i mallit (Eksporto te folderi): sasia tani fillon nga ana e majtë, si te afatet.'
    ] },
    { v: 329, versioni: '1.70.2', data: '2026-11-18', titulli: 'Malli edhe në kompjuter', platforma: 'pc', pikat: [
      'Pllaka "Stoku" në kompjuter tani quhet "Malli" dhe adresa e saj është stoku.site/#/malli (lidhja e vjetër #/permbledhja të çon aty vetë).',
      'Te Cilësimet, te lejet e kolegëve dhe te Grupi, pjesa e produkteve tani quhet "Malli" kudo.'
    ] },
    { v: 329, versioni: '1.70.2', data: '2026-11-18', titulli: 'Malli te lejet', platforma: 'tel', pikat: [
      'Te Cilësimet, te lejet e kolegëve dhe te Grupi, pjesa e produkteve tani quhet "Malli" kudo (më parë "Stoku").'
    ] },
    { v: 328, versioni: '1.70.1', data: '2026-11-18', titulli: 'Butoni i shtëpisë', platforma: 'tel', pikat: [
      'Rrethi i shtëpisë në mes të shiritit tani del i plotë në çdo tab (më parë te Afatet, Grupi dhe Cilësimet dilte përgjysmë).'
    ] },
    { v: 327, versioni: '1.70.0', data: '2026-11-18', titulli: 'Ballina dhe Malli', platforma: 'tel', pikat: [
      'Në mes të shiritit poshtë ka butonin e ri me shtëpinë: Ballina. Hapet i pari sa hyn, dhe "Mbrapa" kthen gjithmonë aty.',
      'Te Ballina sheh me një shikim afatet, çfarë skadon së pari, grafikun e muajve, mallin, furnizuesit dhe grupin. Me butonin lart djathtas zgjedh çfarë del dhe me çfarë radhe.',
      'Kërko kudo: shkruaj një barkod, produkt, afat, furnizues, koleg ose një faqe të Cilësimeve dhe e hap me një prekje.',
      'Tabi "Stoku" tani quhet "Malli" dhe lart ka vetëm titullin; logoja është te Ballina.'
    ] },
    { v: 326, versioni: '1.69.0', data: '2026-11-17', titulli: 'Kamera dhe eksporti', platforma: 'tel', pikat: [
      'Kamera e skanimit duket si në aplikacionin Android: kutia e bardhë, X lart majtas, zmadhimi dhe drita lart djathtas.',
      'Kamera fokusohet vetëm brenda kutisë së bardhë, ku vendos barkodin.',
      'Dritaret "Eksporto në Excel" dhe "Eksporto si foto" tani janë si "PDF për printim": rreshta me ikonë që i prek për t\'i ndryshuar.'
    ] },
    { v: 326, versioni: '1.69.0', data: '2026-11-17', titulli: 'Fusha e barkodit', platforma: 'pc', pikat: [
      'Te "Afat i ri" barkodi shkruhet me shkronja të së njëjtës madhësi si fushat e tjera.'
    ] },
    { v: 325, versioni: '1.68.1', data: '2026-11-17', titulli: 'Logoja', pikat: [
      'Barkodi kthehet në logo vetëm një herë: te hyrja pas 1 sekonde, dhe lart pas çdo hyrjeje në llogari. Pastaj mbetet logoja, edhe kur e mbyll dhe e hap Stoku-n.'
    ] },
    { v: 324, versioni: '1.68.0', data: '2026-11-17', titulli: 'Hyrja dhe logoja e re', pikat: [
      'Logoja e Stoku-t lart dhe te hyrja tani nis si barkod: një vijë e gjelbër skanimi e kalon dhe e kthen në "stoku.".',
      'Hyrja ka gjithmonë të njëjtat ngjyra (e zezë me vjollcë), cilado temë që ke zgjedhur, dhe teksti i ri: "Malli dhe afatet, nën kontroll."'
    ] },
    { v: 324, versioni: '1.68.0', data: '2026-11-17', titulli: 'Hyrja në kompjuter', platforma: 'pc', pikat: [
      'Në kompjuter hyrja është e ndarë dysh: majtas logoja dhe çfarë bën Stoku, djathtas forma e hyrjes.'
    ] },
    { v: 323, versioni: '1.67.0', data: '2026-11-17', titulli: 'Excel më i thjeshtë', pikat: [
      'Kur eksporton afatet në Excel, zgjedh vetëm muajin dhe furnizuesin. Excel-i ka gjithmonë të njëjtat kolona: Barkodi, Emri i produktit, Sasia, Furnizuesi dhe Skadon më.',
      'Numrat (sasia) dhe datat në Excel nisin nga ana e majtë, si teksti.',
      '"Çfarë ka të re" u kthye te Cilësimet, afër Privatësisë.'
    ] },
    { v: 323, versioni: '1.67.0', data: '2026-11-17', titulli: 'Excel me një faqe', platforma: 'pc', pikat: [
      'Excel-i i afateve ka vetëm një faqe: faqja "Për furnizuesit" u hoq.'
    ] },
    { v: 322, versioni: '1.66.1', data: '2026-11-17', titulli: 'Logoja me valë', pikat: [
      'Kur hapet Stoku, shkronjat e logos "stoku." bëjnë një valë të shkurtër dhe ndalen në vendin e tyre.'
    ] },
    { v: 321, versioni: '1.66.0', data: '2026-11-17', titulli: 'Grupi dhe PDF-ja', platforma: 'tel', pikat: [
      'Grupi yt: rreshti është më i vogël dhe butoni për të ftuar një shok s\'është më blu.',
      '"Largohu nga grupi" tani është te butoni me tri pika (Cilësimet e grupit), si buton i kuq.',
      'Te Cilësimet → Ora e dorës, kur ora është e lidhur, s\'del më zgjedhja Galaxy Watch / Apple Watch.',
      'Lart te PDF-ja e afateve, në vend të "Periudha", del sa furnizues ka lista.'
    ] },
    { v: 321, versioni: '1.66.0', data: '2026-11-17', titulli: 'PDF-ja e afateve', platforma: 'pc', pikat: [
      'Lart te PDF-ja e afateve, në vend të "Periudha", del sa furnizues ka lista.',
      'Te dritarja "PDF për printim", "Ditët e skanimit" tani duket si fushat e tjera.'
    ] },
    { v: 320, versioni: '1.65.1', data: '2026-11-17', titulli: 'Grupi yt', platforma: 'tel', pikat: [
      'Te Kolegët, "Grupi yt" është një rresht i hollë: emri i grupit, lapsi i vogël për ta ndryshuar, butoni për të ftuar dhe butoni me tri pika për "Cilësimet e grupit".',
      'Kur e shkëput një pajisje nga Cilësimet → Llogaria, ajo del nga llogaria edhe nëse ishte e mbyllur atë kohë.'
    ] },
    { v: 319, versioni: '1.65.0', data: '2026-11-17', titulli: 'PDF, Grupi dhe pajisjet', pikat: [
      'Te PDF-ja e afateve, "Shtuar" u zëvendësua me "Ditët e skanimit": zgjedh në kalendar ditët kur i ke shtuar afatet.',
      'Te Cilësimet → Llogaria shihen pajisjet ku je i kyçur, dhe secila mund të shkëputet nga larg.',
      'Stoku tani shfaqet mirë edhe në shfletuesit e vjetër (p.sh. në televizor).'
    ] },
    { v: 319, versioni: '1.65.0', data: '2026-11-17', titulli: 'Grupi', platforma: 'tel', pikat: [
      'Grupi → Përmbledhja dhe Aktiviteti kanë shiritin me numra si te Afatet. Te Kolegët, shoku ftohet me butonin me plus te "Grupi yt".'
    ] },
    { v: 317, versioni: '1.63.3', data: '2026-11-16', titulli: 'PDF e afateve', pikat: [
      'Te "Eksporto PDF" rreshti "Gjendja" u zëvendësua me "Shtuar": zgjedh afatet sipas ditës kur i ke shtuar (Sot, Dje, 7, 14 ose 30 ditët e fundit), ose "Zgjidh datat" për një ditë a disa ditë sipas dëshirës.',
      'Poshtë faqeve të PDF-së s\'del më asgjë, dhe tabela e faqes së parë shkon deri poshtë.',
      'PDF-ja nga telefoni tani është shumë më e vogël (rreth 25 herë), si ajo e aplikacionit Android.'
    ] },
    { v: 316, versioni: '1.63.2', data: '2026-11-16', titulli: 'Ora e dorës', platforma: 'tel', pikat: [
      'Te Cilësimet → Ora e dorës, kur ora është e lidhur, tani del cila orë është, kur u lidh, kur ishte aktive dhe versioni. Ora shkëputet direkt nga telefoni me "Shkëput orën".',
      'Kur e ndryshon emrin e përdoruesit, ora e merr vetë emrin e ri, pa e lidhur prapë.',
      'Në orë: "8 deri 30 ditë" është tani një buton që hapet me prekje, dhe titulli "Për t\'u hequr" u hoq. Kur s\'ka asgjë për t\'u hequr këtë javë, lart del me të gjelbër.'
    ] },
    { v: 315, versioni: '1.63.1', data: '2026-11-16', titulli: 'Heqja nga rafti dhe ngjyrat', pikat: [
      'Kur i kërkon një kolegu ta heqë një produkt nga rafti dhe ai shtyp "E hoqa nga rafti", produkti te Afatet e tua tani shënohet vetë i hequr (me emrin e tij).',
      'Te Cilësimet → Pamja → Ngjyrat: "Trëndafili" u zëvendësua me "Portokalli" (edhe te temat e çelëta) dhe "Mokë" me "Cyan". Secila ngjyrë tani tregohet me "stoku." dhe një buton me ngjyrën e saj.'
    ] },
    { v: 314, versioni: '1.63.0', data: '2026-11-16', titulli: 'Logoja me shkronja', pikat: [
      'Logoja e Stoku-t tani është vetëm me shkronja: "stoku." e madhe lart, pa kuti dhe pa emrin e përdoruesit poshtë saj. Në kompjuter zë krejt gjerësinë e anës së majtë.',
      'Ikona e Stoku-t ndërron sipas temës: e zezë kur përdor temën e errët, e bardhë kur përdor të çelëtën (edhe te skeda e shfletuesit).',
      'Zgjedhja e 25 ngjyrave të logos te Cilësimet → Pamja u hoq.'
    ] },
    { v: 313, versioni: '1.62.0', data: '2026-11-16', titulli: 'Logoja e re', pikat: [
      'Stoku ka logo të re: një listë me shenjë. Te Cilësimet → Pamja → Logoja zgjedh njërën nga 25 ngjyrat e saj. Logoja e zgjedhur del kudo: lart në Stoku, në hyrje, në skedën e shfletuesit, te PDF-ja dhe fotoja e afateve.',
      'Logoja që zgjedh ruhet te llogaria jote: kur hyn prapë, ose në një telefon, kompjuter ose aplikacion tjetër, e gjen të njëjtën.'
    ] },
    { v: 313, versioni: '1.62.0', data: '2026-11-16', titulli: 'Njoftimet e detyrueshme', platforma: 'tel', pikat: [
      '"Njoftimi ditor" për afatet tani është i detyrueshëm dhe s\'fiket më. Kush e kishte fikur, Stoku e pyet sërish dhe s\'vazhdon pa e aktivizuar.',
      'Në iPhone, kur Stoku hapet nga Safari, të tregon si ta shtosh në ekranin bazë, sepse vetëm ashtu vijnë njoftimet.'
    ] },
    { v: 313, versioni: '1.62.0', data: '2026-11-16', titulli: 'PDF dhe fotoja e afateve', platforma: 'tel', pikat: [
      'Poshtë faqes së PDF-së së afateve tani del vetëm adresa https://stoku.site, pa "Krijuar me Stoku", pa datën me orën dhe pa "Faqja 1 nga …". Data mbetet lart djathtas.',
      'Edhe fotoja e afateve s\'ka më "Krijuar me Stoku": poshtë del vetëm stoku.site.'
    ] },
    { v: 312, versioni: '1.61.1', data: '2026-11-15', titulli: 'Grupi më i qartë', platforma: 'tel', pikat: [
      'Grupi → Përmbledhja: në vend të 6 kutive me numra, tani del një fjali e madhe që të thotë çfarë ka rëndësi ("9 produkte skadojnë këtë javë"). Numrat e tjerë poshtë janë të prekshëm dhe të çojnë te lista përkatëse.',
      'Grupi → Afatet: në vend të 4 kutive, një shirit me pjesë (Të gjitha, Skaduara, Afër, Rregull, Hequra). Prek një pjesë dhe lista filtrohet; e zgjedhura ngrihet.'
    ] },
    { v: 311, versioni: '1.61.0', data: '2026-11-15', titulli: 'Ngjyrat e tua kudo', pikat: [
      'Ngjyrat që i zgjedh te Cilësimet → Pamja ruhen te llogaria jote: kur hyn prapë, ose në një telefon, kompjuter ose aplikacion tjetër, i gjen të njëjtat.',
      'Dritarja "Aktivizo njoftimet" ridizajnohet: del si kuti në mes të ekranit.',
      'Dritaret që e kanë vijën lart (si "Çfarë ka të re") mbyllen tani kur i tërheq poshtë, edhe kur rrëshqet shpejt.',
      'PDF-ja e afateve: poshtë shkruan adresën e plotë, https://stoku.site.'
    ] },
    { v: 310, versioni: '1.60.0', data: '2026-11-15', titulli: '20 tema ngjyrash', pikat: [
      'Te Cilësimet → Pamja ke "Ngjyrat": 10 tema për pamjen e errët dhe 10 për të çelëtën. Prek rreshtin që të hapet, zgjidh një temë dhe krejt Stoku ndërron ngjyrat menjëherë.',
      'Te "E errët" dalin vetëm temat e errëta, te "E çelët" vetëm të çelëtat. Me "Automatike" zgjedh një për ditën dhe një për natën.',
      'Zgjedhja ruhet vetëm në këtë pajisje.'
    ] },
    { v: 309, versioni: '1.59.0', data: '2026-11-15', titulli: 'Emrat e përdoruesve mbeten të tutë', pikat: [
      'Çdo emër përdoruesi që e ke pasur mbetet i yti: askush tjetër s\'mund ta marrë, as kur ti e ndryshon emrin. Nëse do, mund të kthehesh te një emër i yti i vjetër.',
      'Skedarët që i dërgon nga telefoni te kompjuteri dalin në vendin e duhur: lista e afateve te Afatet, malli te Stoku.',
      'PDF-ja e afateve: titulli në mes të faqes, logoja dhe data në të njëjtën vijë me të.',
      'Faqja e kolegëve te kompjuteri ka adresë të re (Grupi → Kolegët). Lidhjet e vjetra punojnë njësoj.'
    ] },
    { v: 308, versioni: '1.58.7', data: '2026-11-15', titulli: 'Emri i ri kudo', pikat: [
      'Kur një koleg e ndryshon emrin e përdoruesit, emri i ri del kudo: te Aktiviteti (edhe te ngjarjet e vjetra), njoftimet, ftesat, afatet ("Shtuar nga", "U hoq nga"), produktet dhe marketet.',
      'Stoku e njeh personin nga llogaria e tij, jo nga emri: dikush tjetër që merr emrin e vjetër s\'ngatërrohet me të.'
    ] },
    { v: 307, versioni: '1.58.6', data: '2026-11-15', titulli: 'Fotot te Aktiviteti', pikat: [
      'Te Grupi → Aktiviteti, njoftimet dhe ftesat, fotoja e kolegut del edhe te ngjarjet e vjetra, edhe pasi ai ta ketë ndryshuar emrin e përdoruesit.'
    ] },
    { v: 306, versioni: '1.58.5', data: '2026-11-15', titulli: 'Njoftimi ditor ndizet vetë', platforma: 'tel', pikat: [
      'Rregullim: kur Stoku e kishte tashmë lejen për njoftime, "Njoftimi ditor" s\'ndizej vetë. Tani ndizet vetë herën e parë që hap Stoku-n (pasi ta fikësh, mbetet i fikur).',
      'Te Cilësimet → Njoftimet, mesazhi "nuk erdhi njoftim" tani thotë qartë që sot nuk skadon dhe nuk ka skaduar asnjë produkt.'
    ] },
    { v: 306, versioni: '1.58.5', data: '2026-11-15', titulli: 'Rregullime të vogla', platforma: 'pc', pikat: [
      'Grupi → Kalendari: butoni "Unë e hoqa" del vetëm kur ke leje t\'i heqësh produktet nga rafti (si te lista e afateve).',
      'Marketet e ndryshuara në një skedë tjetër të shfletuesit shfaqen menjëherë edhe këtu.'
    ] },
    { v: 305, versioni: '1.58.4', data: '2026-11-15', titulli: 'Njoftimi ditor mbetet i fikur kur e fik', platforma: 'tel', pikat: [
      'Rregullim: nëse e fikje "Njoftimi ditor", ai ndizej vetë herën tjetër që hapje Stoku-n. Tani ndizet vetë vetëm herën e parë; pasi ta fikësh, mbetet i fikur.'
    ] },
    { v: 304, versioni: '1.58.3', data: '2026-11-14', titulli: 'Njoftimet: të detyrueshme dhe më të qarta', platforma: 'tel', pikat: [
      'Pas hyrjes me llogari, Stoku të kërkon t\'i aktivizosh njoftimet dhe s\'mund të vazhdosh pa to (vizitori jo).',
      'Njoftimi "skadon brenda 30 ditëve" u hoq. Vijnë vetëm produktet që skadojnë sot dhe, çdo ditë, ato që kanë skaduar e duhen hequr nga rafti.',
      'Njoftimi ditor ndizet vetë (ora 08:00, mund ta ndryshosh te Cilësimet → Njoftimet).'
    ] },
    { v: 303, versioni: '1.58.2', data: '2026-11-14', titulli: 'Njoftimet e grupit edhe me Stoku të mbyllur', pikat: [
      'Ftesa në grup dhe kërkesa për t\'u futur në grup të vijnë si njoftim në telefon/PC edhe kur Stoku është i mbyllur.',
      'Ftesa i dërgohet vetëm llogarisë së personit. Nëse ai s\'e ka hapur ende Stoku-n pas përditësimit, të del "S\'u gjet asnjë llogari me këtë emër": le ta hapë një herë dhe provo përsëri.'
    ] },
    { v: 302, versioni: '1.58.1', data: '2026-11-14', titulli: 'Llogaria njihet nga ID-ja e saj', pikat: [
      'Secila llogari njihet nga ID-ja e saj e përhershme, jo nga emri i përdoruesit: emrin mund ta ndryshosh pa i humbur lejet dhe të dhënat.',
      'Ftesa në grup i shkon llogarisë së personit: edhe nëse ai e ndryshon emrin, ftesa mbetet e tij dhe s\'mund ta marrë dikush tjetër me emrin e vjetër.'
    ] },
    { v: 301, versioni: '1.58.0', data: '2026-11-14', titulli: 'Eksporto: Excel, PDF dhe foto', platforma: 'pc', pikat: [
      'Te Afatet, butoni "Excel" tani quhet "Eksporto" dhe ka tri mundësi si te telefoni: Eksporto Excel, Eksporto PDF dhe Eksporto si foto.',
      'PDF-ja për printim zgjedh periudhën, gjendjen, furnizuesin dhe renditjen; fotoja krijohet për secilin furnizues të zgjedhur.'
    ] },
    { v: 300, versioni: '1.57.3', data: '2026-11-14', titulli: 'PDF e afateve: fundi i faqeve', platforma: 'tel', pikat: [
      'Faqja e parë s\'ka më vijë të dyfishtë poshtë tabelës.',
      'Faqet e tjera s\'kanë më "Krijuar me Stoku" poshtë: tabela vazhdon deri në fund të faqes, pa zbrazëti.'
    ] },
    { v: 299, versioni: '1.57.2', data: '2026-11-14', titulli: 'PDF e afateve më e pastër', platforma: 'tel', pikat: [
      'Te PDF-ja e afateve, logoja, titulli dhe të dhënat dalin vetëm në faqen e parë; faqet e tjera nisin direkt me tabelën.',
      'Kolona "Copë" është pak më majtas, larg datës së skadimit.'
    ] },
    { v: 298, versioni: '1.57.1', data: '2026-11-13', titulli: 'Leximi i fletës me AI: 10 në ditë', pikat: [
      'Leximi i fletës me AI ("Fotografo fletën") lejohet deri në 10 fletë në ditë për çdo llogari.',
      'Kur e arrin kufirin, del një mesazh i qartë: provo nesër, ose shkruaji rreshtat me dorë.'
    ] },
    { v: 297, versioni: '1.57.0', data: '2026-11-13', titulli: 'Afat për një koleg', platforma: 'tel', pikat: [
      'Te "Afat i ri", butoni katror majtas "Ruaj afatin" e dërgon afatin te një koleg i grupit: zgjedh kolegun dhe prek "Dërgo te ... për miratim".',
      'Kolegu e sheh te zilja dhe e pranon (hyn te lista e tij) ose e refuzon. Kur e refuzon, afati kthehet te lista jote dhe të vjen njoftim.',
      'Nëse kolegu s\'e pranon brenda 10 ditëve, afati kthehet vetë te lista jote dhe të vjen njoftim.'
    ] },
    { v: 297, versioni: '1.57.0', data: '2026-11-13', titulli: 'Afat për një koleg', platforma: 'pc', pikat: [
      'Te "Afat i ri", butoni katror poshtë majtas e dërgon afatin te një koleg i grupit për miratim.',
      'Kolegu e pranon ose e refuzon te zilja. Kur e refuzon, ose s\'e pranon brenda 10 ditëve, afati kthehet te lista jote dhe të vjen njoftim.'
    ] },
    { v: 297, versioni: '1.57.0', data: '2026-11-13', titulli: 'Leje e re: Afat për një koleg', vetemAdmini: true, pikat: [
      'Te Cilësimet → Përdoruesit ka leje të re "Afat për një koleg" (te Grupi). Është e ndezur për të gjithë; mund t\'ia fikësh kujt të duash.'
    ] },
    { v: 296, versioni: '1.56.1', data: '2026-11-12', titulli: 'Madhësia e shkronjave', platforma: 'tel', pikat: [
      'Te Cilësimet → Pamja ka tani dy madhësi: "Normale" dhe "E madhe". Madhësia shumë e madhe u hoq.',
      'Të gjithë kalojnë një herë te "Normale"; nëse do shkronja më të mëdha, zgjidh "E madhe".'
    ] },
    { v: 295, versioni: '1.56.0', data: '2026-11-12', titulli: 'Afatet e produktit kur e skanon', platforma: 'tel', pikat: [
      'Te "Afat i ri", sapo skanon ose shkruan barkodin, del lista e afateve që ka ai produkt (data, copët, sa ditë kanë mbetur).',
      'Prek një afat nga lista dhe merr datën e tij.',
      'Kur ruan të njëjtin produkt me të njëjtën datë, copët i shtohen atij afati dhe s\'krijohet rresht i ri.'
    ] },
    { v: 295, versioni: '1.56.0', data: '2026-11-12', titulli: 'Afatet e produktit kur e skanon', platforma: 'pc', pikat: [
      'Te "Afat i ri", sapo shkruan ose skanon barkodin, del lista e afateve që ka ai produkt; klikimi e merr datën e tij.',
      'Kur ruan të njëjtin produkt me të njëjtën datë, copët i shtohen atij afati dhe s\'krijohet rresht i ri.'
    ] },
    { v: 294, versioni: '1.55.2', data: '2026-11-12', titulli: 'Zëri i skanimit si më parë', platforma: 'tel', pikat: [
      'Zgjedhja e zërit te Cilësimet → Skanimi u hoq: skanimi bën prapë bip-in e zakonshëm.'
    ] },
    { v: 293, versioni: '1.55.1', data: '2026-11-12', titulli: 'Rregullime të vogla', platforma: 'tel', pikat: [
      'Te Afatet, "Shto": nëse e mbyll kamerën ndërsa ende ndizet, s\'hapet më "Afat i ri" pa e dashur.',
      'Barkodi i skanuar shumë shpejt s\'fshihet më nga dritarja "Afat i ri".',
      'Grupi dërgon më pak të dhëna te serveri (përmbledhja e afateve s\'dërgohet sërish pa ndryshim).'
    ] },
    { v: 293, versioni: '1.55.1', data: '2026-11-12', titulli: 'Rregullime të vogla', platforma: 'pc', pikat: [
      'Grupi dërgon më pak të dhëna te serveri (përmbledhja e afateve s\'dërgohet sërish pa ndryshim).'
    ] },
    { v: 292, versioni: '1.55.0', data: '2026-11-11', titulli: '10 zëra për skanimin, butonat e kamerës poshtë', platforma: 'tel', pikat: [
      'Te Cilësimet → Skanimi zgjidh njërin nga 10 zërat që bie kur skanohet një barkod. Prek një zë për ta dëgjuar.',
      'Te kamera, zmadhimi (1×) është poshtë majtas dhe drita poshtë djathtas.',
      'Drita del edhe në telefonat që e tregojnë pak më vonë pasi hapet kamera.'
    ] },
    { v: 291, versioni: '1.54.1', data: '2026-11-11', titulli: 'Kamera fokusohet më mirë', platforma: 'tel', pikat: [
      'Kamera e skanimit e mban fokusin automatik më mirë, edhe pas zmadhimit dhe dritës.',
      'Në telefonat ku kamera s\'ka fokus të vazhdueshëm, Stoku e fokuson vetë çdo pak sekonda.'
    ] },
    { v: 290, versioni: '1.54.0', data: '2026-11-11', titulli: '"Shto" me skanim, kutia lart', platforma: 'tel', pikat: [
      'Te Afatet, "Shto" hap direkt kamerën: skano barkodin dhe pastaj del "Afat i ri" për datën dhe të dhënat e tjera.',
      'Kutia ku vendoset barkodi te kamera është tani lart, nën butonat, jo në mes.',
      '"Kërko heqje nga rafti" tregon vetëm produktet e skaduara.'
    ] },
    { v: 290, versioni: '1.54.0', data: '2026-11-11', titulli: '"Kërko heqje nga rafti" vetëm me të skaduarat', platforma: 'pc', pikat: [
      '"Kërko heqje nga rafti" tregon vetëm produktet e skaduara.'
    ] },
    { v: 289, versioni: '1.53.3', data: '2026-11-11', titulli: 'Ora e saktë e heqjes edhe pa internet në orë', platforma: 'tel', pikat: [
      'Kur hiqni një produkt nga rafti në orën e dorës pa internet, te Aktiviteti del ora kur e shtypët, jo ora kur ora e dorës u lidh sërish.',
      'Kërkon versionin e ri të aplikacionit në orë dhe të serverit të njoftimeve.'
    ] },
    { v: 289, versioni: '1.53.3', data: '2026-11-11', titulli: 'Ora e saktë e heqjes edhe pa internet në orë', platforma: 'pc', pikat: [
      'Kur hiqni një produkt nga rafti në orën e dorës pa internet, te Aktiviteti del ora kur e shtypët, jo ora kur ora e dorës u lidh sërish.'
    ] },
    { v: 288, versioni: '1.53.2', data: '2026-11-11', titulli: 'Ora e saktë e heqjes te Aktiviteti', platforma: 'tel', pikat: [
      'Kur një produkt hiqet nga rafti në orën e dorës, te Grupi → Aktiviteti del ora kur u hoq vërtet, jo ora kur telefoni e mori heqjen.'
    ] },
    { v: 288, versioni: '1.53.2', data: '2026-11-11', titulli: 'Ora e saktë e heqjes te Aktiviteti', platforma: 'pc', pikat: [
      'Kur një produkt hiqet nga rafti në orën e dorës, te Grupi → Aktiviteti del ora kur u hoq vërtet, jo ora kur kompjuteri e mori heqjen.'
    ] },
    { v: 287, versioni: '1.53.1', data: '2026-11-10', titulli: 'Dritaret si më parë', platforma: 'tel', pikat: [
      'Dritaret që dalin mbi faqe janë prapë me ngjyrë të plotë, si më parë. Pamja "si xham" u hoq.'
    ] },
    { v: 285, versioni: '1.52.1', data: '2026-11-10', titulli: 'Afatet hapen shumë më shpejt', platforma: 'tel', pikat: [
      'Lista e Afateve hapet dhe kërkon shumë më shpejt, sidomos kur ke qindra ose mijëra afate.',
      'Lista e gjatë mbushet pjesë-pjesë, që ekrani të mos ngrijë. "Të gjitha" i zgjedh të gjitha afatet e listës.'
    ] },
    { v: 285, versioni: '1.52.1', data: '2026-11-10', titulli: 'Afatet hapen shumë më shpejt', platforma: 'pc', pikat: [
      'Tabela e Afateve dhe Përmbledhja hapen shumë më shpejt, sidomos kur ke qindra ose mijëra afate.',
      'Tabela e gjatë mbushet pjesë-pjesë, që faqja të mos ngrijë.'
    ] },
    { v: 284, versioni: '1.52.0', data: '2026-11-10', titulli: 'Shiko çfarë u shtua te Aktiviteti', platforma: 'tel', pikat: [
      'Te Grupi → Aktiviteti, prek cilindo rresht (p.sh. "shtoi 1 afat të ri") dhe hapet saktësisht ai afat ose produkt: emri, barkodi, sasia, data dhe gjendja.',
      'Dritarja është vetëm për shikim: aty nuk ndryshohet asgjë. E sheh çdo anëtar i grupit, edhe kur afati fshihet më vonë.'
    ] },
    { v: 284, versioni: '1.52.0', data: '2026-11-10', titulli: 'Shiko çfarë u shtua te Aktiviteti', platforma: 'pc', pikat: [
      'Te Grupi → Aktiviteti, kliko cilindo rresht (p.sh. "shtoi 1 afat të ri") dhe hapet saktësisht ai afat ose produkt: emri, barkodi, sasia, data dhe gjendja.',
      'Dritarja është vetëm për shikim: aty nuk ndryshohet asgjë. E sheh çdo anëtar i grupit, edhe kur afati fshihet më vonë.'
    ] },
    { v: 283, versioni: '1.51.0', data: '2026-11-09', titulli: 'Aktiviteti hap afatin', platforma: 'tel', pikat: [
      'Te Grupi → Aktiviteti, prek një ngjarje me produkt ose afat dhe hapet direkt ai afat.',
      'Kur janë shtuar disa afate njëherësh ("shtoi 5 afate"), hapen afatet e atij personi vetëm me ato afate.'
    ] },
    { v: 282, versioni: '1.50.0', data: '2026-11-09', titulli: 'Ora e Kosovës kudo', platforma: 'tel', pikat: [
      'Oraret në Stoku (aktiviteti, njoftimet, "sot", skedarët) janë tani gjithmonë sipas orës së Kosovës, në format 24-orësh, pavarësisht si është vendosur ora në telefon ose kompjuter.',
      'Ndërrimi i orës verore dhe dimërore bëhet vetë.'
    ] },
    { v: 281, versioni: '1.49.6', data: '2026-11-08', titulli: 'Tekstet në shqipe standarde', platforma: 'tel', pikat: [
      'Tekstet e aplikacionit u rregulluan sipas shqipes standarde, p.sh. "të gjitha afatet", "tani", "Çfarë ka të re".',
      'U kontrollua i gjithë aplikacioni (telefon dhe kompjuter) për gabime.'
    ] },
    { v: 280, versioni: '1.49.5', data: '2026-11-08', titulli: 'Menyja e Eksportit dhe importi', platforma: 'tel', pikat: [
      'Menyja e "Eksporto" është tani aq e gjerë sa teksti.',
      'Te importi nga Excel, teksti është më i shkurtër dhe më i qartë.'
    ] },
    { v: 279, versioni: '1.49.4', data: '2026-11-07', titulli: 'Eksporto si foto më e qartë', platforma: 'tel', pikat: [
      'Te "Eksporto si foto", furnizuesit me afate të skaduara dalin lart, të tjerët poshtë.',
      'Mund ta kërkosh furnizuesin, "Të gjithë" është pranë titullit dhe butoni "Krijo" mbetet gjithmonë poshtë.',
      'Te importi nga Excel, fleta e jep muajin vetëm kur quhet saktë si muaji (p.sh. "Nëntor", "Dhjetor"), jo "Nëntor2".'
    ] },
    { v: 278, versioni: '1.49.3', data: '2026-11-07', titulli: 'Butonat e Afateve më të qartë', platforma: 'tel', pikat: [
      '"Shto" është tani njësoj si "Importo" dhe "Eksporto", pa vijën e kaltër.',
      'Menyja e "Eksporto" dallohet më mirë në temën e errët.'
    ] },
    { v: 277, versioni: '1.49.2', data: '2026-11-07', titulli: 'Importo dhe Eksporto te Afatet', platforma: 'tel', pikat: [
      'Te Afatet, "Shto" ka tani kornizë blu dhe ikonën e barkodit.',
      'Poshtë tij janë dy butona: "Importo" e hap direkt zgjedhjen e Excel-it, "Eksporto" hap Excel, PDF ose foto.'
    ] },
    { v: 276, versioni: '1.49.1', data: '2026-11-07', titulli: 'Butonat e rinj te Afatet', platforma: 'tel', pikat: [
      'Te Afatet, "Shto" dhe "Excel" janë tani dy katrorë vetëm me ikona: kalendari me "+" shton një afat, dosja me shigjetat hap Importo / Eksporto (Excel, PDF, foto).'
    ] },
    { v: 275, versioni: '1.49.0', data: '2026-11-07', titulli: 'Afatet në PDF për printim', platforma: 'tel', pikat: [
      'Te Afatet → Excel ka tani edhe "Eksporto PDF": një listë e bardhë A4 me afatet, gati për printim.',
      'Para krijimit zgjedh periudhën (të gjitha ose një muaj), gjendjen, furnizuesin dhe renditjen.',
      'Barkodet dalin kudo me shifra më të qarta: zeroja s\'ngjan më me 8.'
    ] },
    { v: 275, versioni: '1.49.0', data: '2026-11-07', titulli: 'Barkodet më të qarta', platforma: 'pc', pikat: [
      'Barkodet dalin me shifra më të qarta, edhe te etiketat PDF: zeroja s\'ngjan më me 8.'
    ] },
    { v: 274, versioni: '1.48.0', data: '2026-11-07', titulli: 'Afatet si foto për furnizuesin', platforma: 'tel', pikat: [
      'Te Afatet → Excel ka tani edhe "Eksporto si foto": zgjedh një ose disa furnizues dhe për secilin del një foto me të gjitha afatet e tij, gati për ta dërguar me Viber ose WhatsApp.',
      'Fotoja tregon lart sa produkte kanë skaduar, sa janë afër skadimit dhe sa në rregull, pastaj çdo produkt me datën, copët dhe barkodin. Del e errët ose e çelët, si e ke aplikacionin.'
    ] },
    { v: 273, versioni: '1.47.0', data: '2026-11-04', titulli: 'Butonat e rinj të skanimit', platforma: 'tel', pikat: [
      'Butonat e skanimit brenda folderit janë tani dy katrorë të ndarë me ikona më të mëdha: blu për kamerën, i verdhë për Skanimin e shpejtë. Dalin në mes, poshtë.',
      'Te Cilësimet → Skenimi → "Butonat e skanimit" zgjedh vetë ku të dalin: majtas, në mes ose djathtas. Aty i sheh edhe në një foto të vogël.',
      'Te kamera s\'ka më vijën e kuqe që lëvizte brenda kutisë.'
    ] },
    { v: 272, versioni: '1.46.0', data: '2026-10-31', titulli: 'Shkronja të vogla', platforma: 'tel', pikat: [
      'Te Cilësimet → Pamja → Madhësia e shkronjave ka tani edhe "E vogël": i gjithë teksti dhe butonat dalin pak më të vegjël, që të nxë më shumë në ekran.'
    ] },
    { v: 271, versioni: '1.45.3', data: '2026-10-31', titulli: 'Afatet pa butonin e cloud-it', platforma: 'tel', pikat: [
      'Lart te Afatet s\'ka më muajin dhe butonin e cloud-it. Ndryshimet ruhen dhe sinkronizohen vetë pas çdo ndryshimi; gjendjen e sheh te Cilësimet → Llogaria.'
    ] },
    { v: 271, versioni: '1.45.3', data: '2026-10-31', titulli: 'Pa statusin e sinkronizimit poshtë', platforma: 'pc', pikat: [
      'Poshtë në anën e majtë, nën emrin, s\'ka më "Sinkronizuar · ora". Ndryshimet sinkronizohen vetë pas çdo ndryshimi; gjendjen e sheh te Cilësimet → Llogaria.'
    ] },
    { v: 270, versioni: '1.45.2', data: '2026-10-29', titulli: 'Kamera në të gjithë ekranin', platforma: 'tel', pikat: [
      'Kamera zë tani të gjithë ekranin, si në aplikacionin Android: pa shiritin e zi lart, me butonat mbi kamerë. Kur e mbyll, ekrani kthehet si ishte.'
    ] },
    { v: 269, versioni: '1.45.1', data: '2026-10-29', titulli: 'Folderi më i pastër', platforma: 'tel', pikat: [
      'Pyetja "Të fshihen të gjitha?" del tani në mes të ekranit, njësoj si në aplikacionin Android: "Anulo" dhe "Fshi të gjitha" e kuqe.',
      'Lart te folderi shkruan vetëm emri i folderit, pa numrin e produkteve.',
      'Brenda folderit ka vetëm fushën "Barkodi" dhe pranë saj butonin 🔍. Fusha "Kërko" del kur e prek dhe mbyllet kur e prek prapë.'
    ] },
    { v: 268, versioni: '1.45.0', data: '2026-10-29', titulli: 'Butoni i ri i skanimit', platforma: 'tel', pikat: [
      'Brenda folderit, poshtë djathtas, ka një buton të vetëm: gjysma blu hap kamerën, gjysma e verdhë hap Skanimin e shpejtë.',
      '"Eksporto Excel" dhe "Eksporto PDF" janë tani dy ikona lart, pranë emrit të folderit.',
      '"Fshi të gjitha" është tani me të kuqe mbi listën e produkteve. Kur të pyet "A je i sigurt?", butoni për fshirje aktivizohet pas 5 sekondash.',
      'Shkronjat, butonat dhe fushat në telefon kanë tani të njëjtën madhësi si në aplikacionin Android.'
    ] },
    { v: 267, versioni: '1.44.2', data: '2026-10-29', titulli: 'Emrat e qartë te butonat', platforma: 'tel', pikat: [
      'Pllakat brenda folderit kanë tani emrat e plotë: "Skano me kamerë", "Skanim i shpejtë", "Eksporto Excel" dhe "Eksporto PDF", me një tekst të vetëm.'
    ] },
    { v: 266, versioni: '1.44.1', data: '2026-10-29', titulli: 'Kamera njeh të gjitha barkodet', platforma: 'tel', pikat: [
      'Kamera tani njeh të gjitha llojet e barkodeve, edhe kodet katrore Data Matrix (p.sh. te ilaçet), PDF417 dhe Aztec. Vetëm kodi QR s\'merret si barkod produkti.',
      'Te Afatet butonat "Shto" dhe "Excel" janë si më parë; pllakat me ngjyra mbeten vetëm brenda folderit te Stoku.'
    ] },
    { v: 265, versioni: '1.44.0', data: '2026-10-29', titulli: 'Butonat e rinj me ngjyra', platforma: 'tel', pikat: [
      'Brenda folderit butonat janë tani pllaka me ngjyra: Skano (blu), I shpejtë (e verdhë), Excel (e gjelbër) dhe PDF (e kuqe), secila me një shpjegim të shkurtër.'
    ] },
    { v: 264, versioni: '1.43.1', data: '2026-10-29', titulli: 'Skanim i shpejtë: kamera më e vogël, lista më e madhe', platforma: 'tel', pikat: [
      'Kamera e Skanimit të shpejtë nis që lart, me butonat mbi të, dhe zë vetëm sa duhet për kutinë. Lista e produkteve poshtë ka më shumë vend.'
    ] },
    { v: 263, versioni: '1.43.0', data: '2026-10-28', titulli: 'Skanim i shpejtë', platforma: 'tel', pikat: [
      'Brenda një folderi te Stoku ka butonin e ri "Skanim i shpejtë": kamera hapet lart dhe s\'mbyllet, kështu skanon produktet njërin pas tjetrit.',
      'Çdo barkod shtohet menjëherë në folder (+1), edhe pa emër. I njëjti produkt s\'del dy herë në listë: i rritet sasia (sa kohë e mban para kamerës, +1 çdo 1.5 sekonda).',
      'Poshtë kamerës del lista me sasitë dhe gjithsej. Anash numrit janë butonat − dhe +; për më shumë copë shkruaj numrin te produkti (p.sh. 5), pa asnjë dritare tjetër.',
      'Administratori mund ta ndalojë Skanimin e shpejtë për dikë te Cilësimet → Përdoruesit (leja "Skanim i shpejtë", nën "Skano me kamerë").'
    ] },
    { v: 262, versioni: '1.42.2', data: '2026-10-28', titulli: 'Skanimi: 7 herë njësoj, vetëm brenda kutisë', platforma: 'tel', pikat: [
      'Kur skanon me kamerë, barkodi pranohet vetëm kur lexohet 7 herë njësoj nga 10 tentime (rreth gjysmë sekonde). Përndryshe poshtë kutisë del "Skano përsëri", pa zë, dhe mund ta provosh sërish menjëherë.',
      'Lexohet vetëm barkodi që është i tëri brenda kutisë. Barkodi i produktit ngjitur, ose ai që del jashtë kutisë, s\'merret më.'
    ] },
    { v: 261, versioni: '1.42.1', data: '2026-10-28', titulli: 'Skanimi edhe më i saktë', platforma: 'tel', pikat: [
      'Skanimi me kamerë tani e pranon barkodin kur lexohet 5 herë njësoj (nga deri në 10 lexime brenda një sekonde), në vend të 3 herëve. Mund të zgjasë pak më shumë, por gabimet janë edhe më të rralla.'
    ] },
    { v: 260, versioni: '1.42.0', data: '2026-10-28', titulli: 'Skanimi më i saktë', platforma: 'tel', pikat: [
      'Kur skanon me kamerë, Stoku s\'e merr barkodin nga një shikim i vetëm: brenda një sekonde e lexon disa herë dhe zgjedh numrin që ka dalë më shpesh. Kështu një lexim i gabuar (p.sh. kur dridhet dora) s\'kalon, dhe barkodi s\'humbet edhe kur shihet vetëm për një çast.'
    ] },
    { v: 258, versioni: '1.41.2', data: '2026-10-27', titulli: 'Pa produktet e provës te regjistri', vetemAdmini: true, pikat: [
      'Produktet dhe furnizuesit shembull të provës si vizitor ("Furnizuesi A/B/C") s\'dalin më te "Produktet e reja" dhe "Furnizuesit e rinj". Ato që kishin hyrë fshihen vetë.'
    ] },
    { v: 257, versioni: '1.41.1', data: '2026-10-27', titulli: 'Marketet fqinje', platforma: 'tel', pikat: [
      'Kur dy markete janë afër njëri-tjetrit (p.sh. matanë rrugës) dhe GPS-i brenda ndërtesës s\'i dallon dot, Stoku s\'zgjedh më vetë fqinjin e gabuar: mbetet marketi ku je, ose të pyet "Ku je?" me të dy marketet në krye. Zgjedhja jote mbetet.'
    ] },
    { v: 256, versioni: '1.41.0', data: '2026-10-27', titulli: 'Marketet dhe harta në një vend', platforma: 'tel', pikat: [
      'Te Cilësimet, "Harta" dhe "Marketet" tani janë një faqe e vetme: "Marketet". Aty janë marketi ku je, harta, lista e marketeve të Stoku-t dhe shtimi i marketit ku je.',
      '"Je te: …" del vetëm kur je vërtet brenda marketit (deri rreth 100 m larg tij). Në shtëpi ose larg marketeve s\'del më, edhe kur e ke zgjedhur vetë më herët.'
    ] },
    { v: 256, versioni: '1.41.0', data: '2026-10-27', titulli: 'Harta quhet "Marketet"', platforma: 'pc', pikat: [
      'Te Cilësimet, skeda "Harta" tani quhet "Marketet", me ikonën e marketeve, si te telefoni.'
    ] },
    { v: 255, versioni: '1.40.0', data: '2026-10-27', titulli: 'Aplikacioni i ri Stoku për Android', platforma: 'tel', pikat: [
      '"Shkarko aplikacionin Android" (te Cilësimet, poshtë "Çfarë ka të re") tani jep aplikacionin e ri Stoku: i shpejtë dhe punon edhe pa internet.',
      'Aplikacioni i vjetër (ai që e hapte faqen stoku.site) s\'mbahet më. Nëse e ke në telefon, instaloje të riun dhe çinstaloje të vjetrin.'
    ] },
    { v: 254, versioni: '1.39.2', data: '2026-10-27', titulli: 'Afat i ri më i thjeshtë', platforma: 'tel', pikat: [
      'Te "Afat i ri" u hoqën datat e shpejta (1 javë, 2 javë, 1 muaj, 3 muaj). Data shkruhet te fusha, si më parë, dhe poshtë saj del sa ditë ka deri në skadim.'
    ] },
    { v: 253, versioni: '1.39.1', data: '2026-10-23', titulli: 'Markete afër njëri-tjetrit', pikat: [
      'Dy markete tani mund të jenë afër njëri-tjetrit (p.sh. në dy anët e rrugës). Marketi i ri s\'shtohet vetëm kur je më pak se 20 m nga një market tjetër.',
      'Kur afër ka një market tjetër dhe vendndodhja s\'është mjaft e saktë, Stoku të tregon cili market është dhe sa larg: zgjidhe atë te "Ku je?", ose prit pak brenda marketit dhe provo sërish.'
    ] },
    { v: 253, versioni: '1.39.1', data: '2026-10-23', titulli: 'Market afër një tjetri në hartë', vetemAdmini: true, pikat: [
      'Te Cilësimet → Harta mund ta shtosh një market edhe afër një tjetri (p.sh. matanë rrugës). S\'lejohet vetëm mbi të njëjtin vend (më pak se 20 m).'
    ] },
    { v: 252, versioni: '1.39.0', data: '2026-10-23', titulli: 'Furnizuesi më i lehtë', pikat: [
      'Te "Afat i ri" dhe te produkti, furnizuesi zgjidhet nga lista që del mbi fushë, ose shkruhet një i ri ("+ Furnizues i ri"). Lista mbyllet me "Mbyll".'
    ] },
    { v: 252, versioni: '1.39.0', data: '2026-10-23', titulli: 'Merchandiserët pa furnizues', pikat: [
      'Merchandiserët s\'e shohin më furnizuesin: as kur shtojnë afate në market, as te stoku, as te Excel-i.'
    ] },
    { v: 252, versioni: '1.39.0', data: '2026-10-23', titulli: 'Punë pa internet', pikat: [
      'Stoku punon edhe pa internet (në telefon, aplikacionin Android dhe kompjuter): çdo ndryshim ruhet në pajisje dhe sinkronizohet vetë sa kthehet interneti.',
      'Listat e përbashkëta të Stoku-t ruhen në pajisje: hapja është më e shpejtë dhe merren vetëm ndryshimet.'
    ] },
    { v: 251, versioni: '1.38.1', data: '2026-10-22', titulli: 'Marketi ku je s\'zhduket më', pikat: [
      'Te telefoni (edhe te aplikacioni Android) dhe te kompjuteri, "Je te" (marketi ku je) s\'zhduket më pas pak sekondash dhe del edhe kur hyn me llogarinë tënde në një telefon të ri.',
      'Kur administratori ta ndez "Merchandiser", marketet e Stoku-t dhe vendndodhja vijnë menjëherë, pa e rifreskuar faqen.'
    ] },
    { v: 250, versioni: '1.38.0', data: '2026-10-22', titulli: 'Të njëjtat markete për të gjithë', pikat: [
      'Të gjithë merchandiserët i shohin të njëjtat markete: kur dikush shton një market, ai del vetë edhe te ti.',
      'Marketin e shton vetëm kur je brenda tij, me vendndodhjen e saktë të telefonit (jo "të përafërt"). Aty ku ka tashmë një market, s\'shtohet tjetër: zgjidhet ai.',
      'Emrat e marketeve dhe fshirjen i bën vetëm administratori.'
    ] },
    { v: 250, versioni: '1.38.0', data: '2026-10-22', titulli: 'Shto market në hartë', vetemAdmini: true, pikat: [
      'Te Cilësimet → Harta prek "+ Shto market në hartë": lëviz hartën derisa shenja të jetë mbi market, shkruaj emrin dhe prek "Ruaj këtu". Merchandiserët e shohin menjëherë.'
    ] },
    { v: 249, versioni: '1.37.0', data: '2026-10-22', titulli: 'Harta me satelit', pikat: [
      'Te Cilësimet → Harta ("Marketet në hartë") prek "Satelit" për ta parë hartën me imazhe satelitore; "Hartë" e kthen pamjen e zakonshme. Stoku e mban mend zgjedhjen.'
    ] },
    { v: 248, versioni: '1.36.1', data: '2026-10-22', titulli: 'Afatet sipas marketeve', pikat: [
      'Merchandiserët: te çdo afat shihet marketi ku ndodhet. Te "Të gjitha marketet" afatet ndahen sipas marketit, që të mos përzihen.'
    ] },
    { v: 248, versioni: '1.36.1', data: '2026-10-22', titulli: 'Kompjuteri pas rifreskimit', platforma: 'pc', pikat: [
      'Kur e rifreskon faqen, s\'del më për një çast faqja e hyrjes ("Mirë se erdhe…"): deri sa të lidhet, poshtë majtas shihet llogaria jote dhe "Duke u lidhur…".'
    ] },
    { v: 248, versioni: '1.36.1', data: '2026-10-22', titulli: 'Produktet e kontrolluara', vetemAdmini: true, pikat: [
      'Produktet që i ke kontrolluar një herë s\'dalin më sërish te "Produktet e reja" kur një koleg i skanon a i dërgon prapë.'
    ] },
    { v: 247, versioni: '1.36.0', data: '2026-10-22', titulli: 'Ndërro marketin kur të duash', platforma: 'tel', pikat: [
      'Lart te Stoku dhe te Afatet, prek "Je te" dhe zgjidh marketin vetë, edhe kur GPS-i e ka gjetur. Kështu e ndreq kur GPS-i s\'e ka kapur mirë.',
      'Aty dalin edhe marketet e Stoku-t afër teje ("Afër teje"), që i shton me një prekje.'
    ] },
    { v: 247, versioni: '1.36.0', data: '2026-10-22', titulli: 'Të gjitha marketet në hartë', pikat: [
      'Te Cilësimet → Harta ("Marketet në hartë") i sheh të gjitha marketet e Stoku-t: të tuat me blu, të tjerat me gri. Emrin e ndryshon vetëm te marketet e tua.'
    ] },
    { v: 246, versioni: '1.35.0', data: '2026-10-22', titulli: 'Dalja nga grupi', pikat: [
      'Edhe admini i vetëm i grupit tani mund të dalë nga grupi: adminin e merr vetë kolegu që ka hyrë më herët në grup, dhe atij i vjen njoftim.',
      'Kur del i fundit nga grupi, grupi fshihet komplet, bashkë me aktivitetin.'
    ] },
    { v: 246, versioni: '1.35.0', data: '2026-10-22', titulli: 'Stoku e gjen vetë marketin ku je', platforma: 'tel', pikat: [
      'Merchandiserët: kur e hap Stoku-n, të kërkon lejen për vendndodhjen dhe e gjen vetë marketin ku je ("Je te: …").',
      'Kur je te një market që e ka ruajtur më herët një merchandiser tjetër, Stoku e njeh dhe e shton vetë te marketet e tua.',
      'Te "Ku je?" dalin në krye marketet afër teje ("Afër teje"), që i zgjedh me një prekje.',
      'Vendndodhja jote s\'ruhet askund: ruhet vetëm vendndodhja e marketit.'
    ] },
    { v: 246, versioni: '1.35.0', data: '2026-10-22', titulli: 'Pikat e marketeve', vetemAdmini: true, pikat: [
      'Te Cilësimet → Harta dalin pikat e marketeve të të gjithë Stoku-t: një pikë për çdo market, edhe kur e kanë ruajtur disa merchandiserë. Emri që ia jep ti vlen për të gjithë merchandiserët.',
      'Pikën e gabuar e heq me "Fshije pikën".',
      'Burimet e hartës (OpenStreetMap) palosen vetë te butoni (i) pas pak sekondash.'
    ] },
    { v: 245, versioni: '1.34.1', data: '2026-10-22', titulli: 'Harta e marketeve: lagjet', pikat: [
      'Emrat e lagjeve dalin kur e zmadhon hartën afër rrugëve. Kur je më larg, prek "Zmadho për emrat e lagjeve" sipër në hartë.',
      'Lagjet shkruhen me shkronja të mëdha, që të dallohen nga qytetet dhe fshatrat.'
    ] },
    { v: 244, versioni: '1.34.0', data: '2026-10-21', titulli: 'Harta e marketeve', vetemAdmini: true, pikat: [
      'Te Cilësimet → Harta i sheh në hartë të gjitha marketet që i kanë ruajtur merchandiserët. Harta tregon vetëm emrat e qyteteve, fshatrave dhe lagjeve, asgjë tjetër.',
      'Prek një pikë (ose emrin te lista) dhe ndrysho emrin e saj: emri ndryshon për të gjithë Stoku-n, edhe te merchandiseri që e ruajti.'
    ] },
    { v: 244, versioni: '1.34.0', data: '2026-10-21', titulli: 'Marketet në hartë', pikat: [
      'Te Cilësimet → Harta i sheh marketet e tua në hartë (ato që kanë vendndodhje). Harta tregon vetëm emrat e qyteteve, fshatrave dhe lagjeve.'
    ] },
    { v: 243, versioni: '1.33.1', data: '2026-10-21', titulli: 'Grupi s\'humbet më', pikat: [
      'U rregullua gabimi që e nxirrte nga grupi atë që e krijoi grupin (ose që u fut rishtas) pas rifreskimit të faqes.',
      'Kush e humbi grupin më herët kthehet vetë në të kur e hap Stoku-n. Nëse s\'kthehesh vetë: kërko grupin dhe prek "Kërko të hysh"; nëse je ende anëtar, hyn menjëherë, pa pritur admin.',
      'Kërkimi i grupit e gjen më lehtë: s\'ka rëndësi shkronja e madhe a e vogël, ë/ç, hapësirat ose renditja e fjalëve.'
    ] },
    { v: 242, versioni: '1.33.0', data: '2026-10-21', titulli: 'Hyr në një grup me kërkesë', pikat: [
      'Pa grup: te Grupi kërko grupin me emrin e tij dhe prek "Kërko të hysh". Kur ta pranojë admini i grupit, hyn vetë në grup.',
      'Admini i grupit e sheh kërkesën te Grupi (edhe me njoftim) dhe e pranon ose e refuzon.'
    ] },
    { v: 242, versioni: '1.33.0', data: '2026-10-21', titulli: 'Produktet dhe furnizuesit për të gjithë', pikat: [
      'Të gjitha llogaritë e Stoku-t e kanë të njëjtin regjistër produktesh dhe furnizuesish: kur skanon, emri del vetë, edhe pa grup.',
      'Produktet e reja i kontrollon administratori para se t\'u dalin të tjerëve.'
    ] },
    { v: 242, versioni: '1.33.0', data: '2026-10-21', titulli: 'Marketi i parë më lehtë', platforma: 'tel', pikat: [
      'Merchandiserët: te Afatet del "Shto marketin ku punon". Herën e parë Stoku të pyet vetë "Në cilin market je?" dhe e ruan edhe vendndodhjen e marketit.',
      'Te "Ku je?" ka "+ Market i ri", kur arrin në një market që s\'e ke shtuar ende.',
      'Dritarja "Ku je?" tani del mbi faqen e Afateve.'
    ] },
    { v: 242, versioni: '1.33.0', data: '2026-10-21', titulli: 'Produktet e reja nga të gjitha llogaritë', vetemAdmini: true, pikat: [
      'Te Cilësimet → Stoku → Produktet e reja dalin produktet e reja të kujtdo (edhe jashtë grupit tënd), me emrin e kujt i shtoi. Pasi t\'i ruash, i sheh i gjithë Stoku.'
    ] },
    { v: 241, versioni: '1.32.0', data: '2026-10-21', titulli: 'Marketet', platforma: 'tel', pikat: [
      'Për merchandiserët (ata që punojnë në disa markete): kur e hap llogarinë zgjedh "Punoj si merchandiser". Pastaj te Cilësimet → Marketet i shton marketet e tua, me emrat që do ti.',
      'Kur je brenda marketit, ruaje vendndodhjen e tij: herët e tjera Stoku e njeh vetë ku je (GPS) dhe tregon vetëm afatet e atij marketi. Lart te Afatet e ndërron marketin edhe me dorë, ose zgjedh "Të gjitha marketet".',
      'Afatet e reja (me dorë, nga fotoja e fletës ose nga Excel) ruhen te marketi ku je. Kolegët e grupit e shohin marketin te çdo afat.',
      'Vendndodhja jote s\'ruhet askund: krahasohet vetëm në telefon me vendndodhjen e marketeve.'
    ] },
    { v: 241, versioni: '1.32.0', data: '2026-10-21', titulli: 'Marketet', platforma: 'pc', pikat: [
      'Kush punon në disa markete i shton marketet te telefoni (Cilësimet → Marketet). Këtu, te Afatet, zgjedh marketin lart dhe sheh vetëm afatet e tij, ose "Të gjitha marketet".',
      'Afatet e reja ruhen te marketi i zgjedhur.'
    ] },
    { v: 241, versioni: '1.32.0', data: '2026-10-21', titulli: 'Afatet e përdoruesve', vetemAdmini: true, pikat: [
      'Te Cilësimet → Përdoruesit → një përdorues → "Afatet e …": i sheh afatet e tij, të ndara sipas marketeve (vetëm për t\'u parë).',
      'Marketet i ka vetëm kush e zgjedh "Punoj si merchandiser" kur e hap llogarinë (llogaritë e vjetra s\'i kanë). Te lejet e përdoruesit, "Merchandiser" ia ndez ose ia fik.'
    ] },
    { v: 240, versioni: '1.31.0', data: '2026-10-21', titulli: 'Sasia e shpejtë për të gjithë', platforma: 'tel', pikat: [
      'Butonat + dhe - te lista e produkteve tani i ka çdo llogari: sasinë e ndryshon me një prekje.',
      'Kur skanon me kamerë një produkt që e ke, sasia i shtohet vetë (numërimi), pa hapur dritare.'
    ] },
    { v: 240, versioni: '1.31.0', data: '2026-10-21', titulli: 'Sasia e shpejtë për të gjithë', platforma: 'pc', pikat: [
      'Butonat + dhe - te tabela e produkteve tani i ka çdo llogari: sasinë e ndryshon me një klikim.'
    ] },
    { v: 240, versioni: '1.31.0', data: '2026-10-21', titulli: 'Leja e sasisë së shpejtë', vetemAdmini: true, pikat: [
      'Butonat +/- s\'janë më te Grupi: leja "Sasia e shpejtë (+/-)" është te Cilësimet → Përdoruesit, te lejet e Stoku-t, dhe është e ndezur për të gjitha llogaritë, edhe për ato të reja.'
    ] },
    { v: 239, versioni: '1.30.1', data: '2026-10-21', titulli: 'Më shumë siguri', pikat: [
      'stoku.site tani kalon përmes Cloudflare: lidhja është gjithmonë e enkriptuar dhe faqja mbrohet më mirë nga sulmet.',
      'Rregullime të vogla sigurie te ekrani i hyrjes.'
    ] },
    { v: 238, versioni: '1.30.0', data: '2026-10-20', titulli: 'Kontrolli, logoja, PDA dhe ora', pikat: [
      'Çdo produkt dhe furnizues i ri (nga fotografimi i fletës, importi, skanimi, shkrimi me dorë ose afatet e kolegëve) pret kontrollin e administratorit te Cilësimet → Stoku, para se të kalojë te Produktet dhe Furnizuesit.',
      'Prek logon e Stoku-t: sinkronizon me cloud-in dhe rifreskon faqen. Hapësira bosh anash logos s\'bën më asgjë.',
      'PDA: kur "Fshih tastierën" është aktiv, tastiera në ekran s\'del askund. Shkruhet vetëm me tastierën e PDA-së dhe me skanerin.',
      'Ora e dorës: në fund të listës ke "8 deri 30 ditë", "Mbi 30 ditë" dhe "Kërko" (sipas produktit, furnizuesit ose barkodit).',
      'Mbrojtje më e fortë: faqja ekzekuton vetëm kodin e Stoku-t dhe të shërbimeve të lejuara.'
    ] },
    { v: 237, versioni: '1.29.4', data: '2026-10-20', titulli: 'Privatësia', pikat: [
      'Faqja e re "Privatësia" tregon çfarë ruan Stoku, ku ruhet, kush e sheh dhe si i fshin të dhënat e tua. E gjen te Cilësimet dhe poshtë ekranit të hyrjes.',
      'Stoku s\'përdor cookies, reklama ose gjurmim.'
    ] },
    { v: 235, versioni: '1.29.3', data: '2026-10-20', titulli: 'PDF dhe skaneri të përditësuar', pikat: [
      'Pjesa që krijon PDF-të u përditësua në versionin më të ri, që i ndreq disa dobësi sigurie të njohura. PDF-të duken njësoj si më parë.',
      'U përditësuan edhe skaneri i barkodeve dhe vizatimi i barkodeve te etiketat.'
    ] },
    { v: 234, versioni: '1.29.2', data: '2026-10-20', titulli: 'Më shumë siguri', pikat: [
      'Skriptat që Stoku i merr nga interneti (skaneri, PDF, barkodet) kontrollohen para se të hapen: nëse dikush i ndryshon, s\'ekzekutohen.',
      'Stoku s\'hapet më brenda një faqeje tjetër, që askush të mos të mashtrojë me klikime të fshehura.',
      'Prekja e njoftimit hap vetëm faqet e Stoku-t.',
      'Kodi për fjalëkalimin e harruar s\'mund të gjendet më me shumë prova njëkohësisht (pas përditësimit të serverit).'
    ] },
    { v: 233, versioni: '1.29.1', data: '2026-10-16', titulli: 'Dyqani s\'mbetet pa foldera', pikat: [
      'Te disa llogari folderat dilnin për një çast dhe pastaj zhdukeshin, edhe kur llogaria s\'kishte leje t\'i krijonte vetë. Tani dyqani s\'mbetet kurrë pa foldera: kur s\'ka asnjë, kthehen vetë Ushqimore, Pije, Higjiene dhe Fresh.',
      'Kur i fshin vetë të gjithë folderat, ata s\'kthehen menjëherë: ke kohë t\'i krijosh folderat e tu. Nëse pas 10 minutash s\'ka ende asnjë folder, kthehen 4 të parazgjedhurit.'
    ] },
    { v: 232, versioni: '1.29.0', data: '2026-10-16', titulli: 'Folderat s\'humbin më', pikat: [
      'Kur Stoku ishte i hapur dy herë në të njëjtën pajisje (p.sh. aplikacioni i instaluar dhe Chrome, ose dy skeda) dhe në njërën hyhej me llogari tjetër, folderat dhe produktet mund të përziheshin mes llogarive ose të fshiheshin. Tani dritarja tjetër rifreskohet vetë me të dhënat e llogarisë së re.',
      'Kur një pajisje tjetër fshin foldera ose produkte, kjo pajisje e ruan një kopje 30 ditë. Te Cilësimet → Llogaria del "Të fshira nga një pajisje tjetër", me "Rikthe" që i kthen në të gjitha pajisjet.'
    ] },
    { v: 231, versioni: '1.28.1', data: '2026-10-15', titulli: 'Lejet: pa asnjë mesazh', platforma: 'tel', vetemAdmini: true, pikat: [
      'Çfarë nuk i lejohet një llogarie zhduket krejt: s\'i del asnjë mesazh se diçka është ndaluar, as te Cilësimet → Llogaria.',
      'Pa "Stoku", llogaria s\'e sheh as tabin Stoku: hapet direkt te Afatet (ose te Grupi). Pa "Stoku në kompjuter", në kompjuter hapet versioni i telefonit.',
      'Pa "Grupi" s\'i vijnë as njoftimet e Grupit; pa "Afatet" s\'i vjen as njoftimi ditor dhe ora e dorës s\'tregon produkte.',
      'Te "Çfarë ka të re" s\'i dalin shënimet për pjesët që s\'i ka. Kjo hyrje dhe ajo e lejeve u dalin vetëm administratorit.'
    ] },
    { v: 231, versioni: '1.28.1', data: '2026-10-15', titulli: 'Lejet: pa asnjë mesazh', platforma: 'pc', vetemAdmini: true, pikat: [
      'Çfarë nuk i lejohet një llogarie zhduket krejt: s\'i del asnjë mesazh se diçka është ndaluar, as te Cilësimet → Llogaria.',
      'Pa "Stoku në kompjuter", llogaria hap në kompjuter versionin e telefonit, pa asnjë dritare që e thotë.',
      'Pa "Grupi" s\'i vijnë as njoftimet e Grupit; pa "Afatet" s\'i vjen as njoftimi ditor dhe ora e dorës s\'tregon produkte.',
      'Te "Çfarë ka të re" s\'i dalin shënimet për pjesët që s\'i ka. Kjo hyrje dhe ajo e lejeve u dalin vetëm administratorit.'
    ] },
    { v: 230, versioni: '1.28.0', data: '2026-10-15', titulli: 'Lejet e përdoruesve', platforma: 'tel', vetemAdmini: true, pikat: [
      'Administratori i sheh të gjithë përdoruesit te Cilësimet → Aplikacioni → Përdoruesit dhe cakton çfarë mund të përdorë secili: stokun, afatet, grupin, eksportet, kamerën, orën, kompjuterin dhe veprimet brenda tyre.',
      'Llogaritë e reja i kanë të gjitha lejet derisa administratori t\'i kontrollojë; dalin te "Pa u kontrolluar" dhe administratorit i vjen njoftim.'
    ] },
    { v: 230, versioni: '1.28.0', data: '2026-10-15', titulli: 'Lejet e përdoruesve', platforma: 'pc', vetemAdmini: true, pikat: [
      'Administratori i sheh të gjithë përdoruesit te Cilësimet → Përdoruesit dhe cakton çfarë mund të përdorë secili: stokun, afatet, grupin, eksportet, importin, kompjuterin dhe veprimet brenda tyre.',
      'Llogaritë e reja i kanë të gjitha lejet derisa administratori t\'i kontrollojë; dalin te "Pa u kontrolluar" dhe administratorit i vjen njoftim.'
    ] },
    { v: 229, versioni: '1.27.0', data: '2026-10-15', titulli: 'Excel dhe PDF: dërgo në PC', platforma: 'tel', pikat: [
      'Kur shtyp "Eksporto në Excel" ose "Eksporto në PDF", zgjedh: "Dërgo në PC" ose "Shkarko këtu".',
      'Me "Dërgo në PC", skedari del te Stoku në kompjuter, te Përmbledhja, ku e shkarkon. Në PC duhet e njëjta llogari. Skedarët mbahen 7 ditë.'
    ] },
    { v: 229, versioni: '1.27.0', data: '2026-10-15', titulli: 'Skedarët nga telefoni dhe PDA-ja', platforma: 'pc', pikat: [
      'Excel-i dhe PDF-ja që i dërgon telefoni ose PDA-ja dalin te Përmbledhja, me "Shkarko" dhe "Fshi". Kur mbërrin një skedar i ri, del njoftim me "Shkarko".',
      'Numri te pllaka "Stoku" tregon sa skedarë s\'janë shkarkuar ende. Mbahen 7 ditë.'
    ] },
    { v: 226, versioni: '1.25.2', data: '2026-10-15', titulli: 'Shiriti poshtë i errët', platforma: 'tel', pikat: [
      'Te Stoku i instaluar nga Chrome, shiriti i telefonit poshtë s\'del më i bardhë: tani është i errët, si te aplikacioni Android.',
      'Ndryshimi vjen vetë kur Chrome e përditëson Stoku-n e instaluar, zakonisht brenda një dite.'
    ] },
    { v: 224, versioni: '1.25.0', data: '2026-10-14', titulli: 'PDA: tastiera në ekran mund të fshihet', platforma: 'tel', pikat: [
      'Kur është ndezur "Ky është PDA", te folderi del butoni "Fshih tastierën": tastiera e Android-it s\'del më te Stoku dhe shkruan me tastierën e PDA-së dhe me skanerin.',
      'Me "Shfaq tastierën" kthehet si më parë. I njëjti çelës është edhe te Cilësimet → Skanimi.'
    ] },
    { v: 222, versioni: '1.24.2', data: '2026-10-14', titulli: 'Historiku i përditësimeve më i pastër', pikat: [
      'Te "Çfarë ka të re" u hoqën shënimet për veçoritë që s\'ekzistojnë më.'
    ] },
    { v: 221, versioni: '1.24.1', data: '2026-10-13', titulli: 'Grupi më i pastër', pikat: [
      'U hoqën të gjitha pjesët e vjetra të Grupit që s\'përdoreshin më: aplikacioni është pak më i lehtë.',
      'Për vizitorët, faqja e Grupit tregon saktë çfarë ofron Grupi me llogari: afatet e përbashkëta dhe aktivitetin.'
    ] },
    { v: 220, versioni: '1.24.0', data: '2026-10-13', titulli: 'Ke harruar fjalëkalimin? Tani ka zgjidhje', pikat: [
      'Te faqja e hyrjes ka "Ke harruar fjalëkalimin?": shkruan emrin e përdoruesit dhe administratorit i vjen një kod 6-shifror.',
      'Administratori ta jep kodin; e shkruan, vendos fjalëkalimin e ri dy herë dhe hyn direkt. Të dhënat s\'humbin.',
      'Kodi vlen 30 minuta dhe bllokohet pas 5 provave të gabuara.'
    ] },
    { v: 219, versioni: '1.23.2', data: '2026-10-13', titulli: 'Serveri i njoftimeve u përditësua', pikat: [
      'Njoftimi ditor i afateve provohet sërish (deri në 3 herë) kur dështon dërgimi, në vend që dita të humbasë.',
      'Ora: kur shkëputet një orë, orët e tjera të lidhura me të njëjtën llogari mbeten të lidhura.',
      'Kur e njëjta pajisje kalon në një llogari tjetër, njoftimi ditor i llogarisë së mëparshme s\'vjen më aty.'
    ] },
    { v: 218, versioni: '1.23.1', data: '2026-10-13', titulli: 'Faqja e hyrjes: tekste më të qarta', pikat: [
      'Nën "Hyr" tani shkruan që rekomandohet hapja e një llogarie, që të dhënat të ruhen në cloud.',
      'Nën "Hyr si vizitor" shkruan qartë që vizitori e sheh si funksionon Stoku, por të dhënat e tij nuk ruhen në cloud.'
    ] },
    { v: 217, versioni: '1.23.0', data: '2026-10-13', titulli: 'Hyr si vizitor: provo Stoku-n pa llogari', pikat: [
      'Te faqja e hyrjes ka butonin e ri "Hyr si vizitor": Stoku hapet pa llogari, me disa produkte dhe afate shembull.',
      'Si vizitor mund të shtosh, ndryshosh dhe fshish lirisht: gjithçka mbetet vetëm në atë pajisje, s\'dërgohet në cloud dhe s\'prek asnjë llogari.',
      'Kur vizitori hyn ose krijon llogari, prova fshihet nga pajisja dhe hapen të dhënat e llogarisë.',
      '"Fillo nga e para" i kthen të dhënat shembull: te Cilësimet → Llogaria në telefon, te Përmbledhja në kompjuter.'
    ] },
    { v: 216, versioni: '1.22.2', data: '2026-10-11', titulli: 'Kontroll i plotë: rregullime në të gjithë Stoku-n', pikat: [
      'Kamera: kur e mbyll ndërsa ende po hapet, s\'mbetet më e ndezur në sfond dhe s\'skanon më vetë.',
      'Sasia: një barkod i skanuar gabimisht te fusha e sasisë s\'ruhet më si sasi; del paralajmërimi.',
      'Butoni "Mbrapa" mbyll dritaren e sipërme (p.sh. "Zhvendos"), jo atë poshtë saj.',
      'Edhe kur memoria e telefonit është plot, ndryshimet ruhen në cloud.',
      'Grupi → Kolegët: teksti që po shkruan (ftesa, njoftimi për grupin) s\'fshihet më kur kolegët hyjnë ose dalin.',
      'Afatet nga Excel: data "12.10" (që Excel-i e ruan si 12.1) lexohet 12 tetor; kolona "Furnitori" njihet vetë.',
      'Pas daljes nga llogaria, pajisja s\'njofton më për afatet e saj.',
      'Kompjuter: kutiza e rreshtit, kërkimi me skaner, "Zhbëj" (s\'prek folderat e krijuar më pas), importi i folderave me shkronja të mëdha ose të vogla dhe kërkimi pa ë/ç te Grupi dhe Cilësimet.',
      'Ora: "Hiqi të gjitha" ruhet me një kërkesë të vetme, "Zhbëj" s\'ngatërrohet me heqjen dhe numrat në listë janë të saktë.',
      'Aplikacioni Android: "Mbrapa" s\'të kthen më te faqja "S\'ka lidhje me internetin", dhe Stoku rihapet vetë nëse faqja rrëzohet.'
    ] },
    { v: 215, versioni: '1.22.1', data: '2026-10-11', titulli: 'Kontroll i plotë: drejtshkrimi dhe disa rregullime', pikat: [
      'Tekstet u kontrolluan në të gjithë Stoku-n (telefon, kompjuter, ora): "Fshi" në vend të "Fshij", "furnizues" kudo, dhe numrat sipas njëjësit ose shumësit ("1 afat", "2 afate", "1 ka skaduar").',
      'Kur ndryshon një afat ekzistues (p.sh. vetëm sasinë), furnizuesi që e ka fshirë administratori s\'del më si "i ri".',
      'Afatet pa barkod që importohen nga Excel e ruajnë furnizuesin e ri më vete, që të mos humbasë kur fshihen.',
      'Datat e shpejta "1 muaj" dhe "3 muaj" nga fundi i muajit (p.sh. 31 janar) japin ditën e fundit të muajit (28 shkurt), jo fillimin e muajit tjetër.',
      'Sinkronizimi s\'ngec më te "Duke sinkronizuar…" pas një gabimi të papritur: riprovohet vetë.',
      'Kompjuter: barkodet me shkronja nga skaneri USB s\'hapin më shkurtoret e tastierës ("N", "M", "B") në mes të skanimit.',
      'Ora: ekrani "Lidhe me telefonin" s\'e pyet më serverin kur ekrani i orës fiket (kursen baterinë).'
    ] },
    { v: 214, versioni: '1.22.0', data: '2026-10-11', titulli: 'Furnizuesit e rinj s\'humbin më', pikat: [
      'Furnizuesi i ri që e shkruan dikush s\'fshihet më kur fshihen produktet e tij: mbetet te Cilësimet → Stoku → Furnizuesit e rinj derisa ta ruajë, ta riemërtojë ose ta fshijë administratori.',
      'Edhe produktet dhe furnizuesit e rinj që i shton administratori dalin te "Produktet e reja" / "Furnizuesit e rinj", që t\'i kontrollojë dhe t\'i ruajë kur të dojë.',
      'Fshirja e furnizuesit s\'i fshin produktet e tij.',
      'Aktiviteti: "Ti e fshive", "e hoqe ti", "me kërkesën tënde" (u rregulluan disa gabime drejtshkrimore).'
    ] },
    { v: 213, versioni: '1.21.0', data: '2026-10-10', platforma: 'pc', titulli: 'Anësorja e re me tri pllaka', pikat: [
      'Sipër anësores janë tri pllaka: Stoku, Afatet dhe Grupi, secila me numrat e vet (produktet, të skaduarat, kolegët online).',
      'Poshtë pllakave del vetëm menyja e pllakës së zgjedhur, pa listat e tjera.',
      'Kur kthehesh te një pllakë, të çon aty ku ishe (p.sh. te folderi i fundit). Klikimi i dytë të çon te faqja e saj kryesore.'
    ] },
    { v: 212, versioni: '1.20.0', data: '2026-10-10', titulli: 'Furnizuesi te produktet e stokut', pikat: [
      'Kur shton ose ndryshon një produkt te Stoku, mund ta shënosh edhe furnizuesin. Është opsional: nëse s\'e shkruan, mbetet bosh.',
      'Importi nga Excel/CSV e lexon edhe kolonën e furnizuesit (nëse ka). Eksporti në Excel ka kolonën "Furnizuesi", bosh kur s\'ka.',
      'Furnizuesi shihet te lista e produkteve dhe mund ta kërkosh.',
      'Cilësimet → Stoku: furnizuesit dhe produktet që i ruan administratori dalin në krye, më i riu i pari.'
    ] },
    { v: 211, versioni: '1.19.4', data: '2026-10-10', titulli: 'Sugjerimet e furnizuesit për të gjithë', pikat: [
      'Te "Furnizuesi" (afat i ri, ndrysho afatin) secili përdorues, edhe jashtë grupit, i sheh si sugjerim furnizuesit që i ka kontrolluar administratori. Shkruaj disa shkronja dhe zgjidhe nga lista.',
      'Njoftimet: secili i fshin njoftimet e veta, një nga një me ✕ ose të gjitha me "Fshiji të gjitha".'
    ] },
    { v: 210, versioni: '1.19.3', data: '2026-10-10', titulli: 'Fletët nga telefoni, me tekst më të saktë', pikat: [
      'Kompjuter: "Ke 1 fletë nga telefoni që pret kontrollin" / "Ke 2 fleta … që presin kontrollin", edhe "1 rresht pret kontrollin" te fleta.',
      'Kur e mbyll një fletë stoku pa e ruajtur, të tregon që e gjen te "Përmbledhja" (fletët e afateve: te "Afatet e produkteve").'
    ] },
    { v: 209, versioni: '1.19.2', data: '2026-10-10', titulli: 'Importet kalojnë në kontroll', pikat: [
      'Kur një koleg importon afate ose produkte nga foto ose Excel, produktet dhe furnizuesit e rinj dalin te Cilësimet → Stoku → Produktet e reja / Furnizuesit e rinj, që t\'i kontrollojë administratori.',
      'Te Produktet, butoni "Harroje" tani quhet "Fshije", si te Furnizuesit.'
    ] },
    { v: 208, versioni: '1.19.1', data: '2026-10-10', titulli: 'Folder i ri gjatë importit në kompjuter', pikat: [
      'Kontrollo fletën e lexuar (kompjuter): zgjedhja e folderit është më e vogël dhe ka "+ Folder i ri…": e krijon dhe e emëron folderin pa e mbyllur fletën, si në telefon.'
    ] },
    { v: 207, versioni: '1.19.0', data: '2026-10-10', titulli: 'Furnizuesit ruhen më vete', pikat: [
      'Furnizuesit që i ka kontrolluar administratori s\'fshihen më kur fshihen produktet e tyre: mbeten te Cilësimet → Stoku → Furnizuesit edhe pa asnjë produkt.',
      'Administratori mund ta fshijë një furnizues (Ndrysho emrin → Fshije). Produktet e tij mbeten te Produktet, pa furnizues.',
      'Furnizuesit e rinj të kolegëve mund të ruhen me një klik ("Ruaj") ose me emër të ndryshuar.'
    ] },
    { v: 206, versioni: '1.18.5', data: '2026-10-10', titulli: 'Produktet e harruara s\'kthehen më', pikat: [
      'Rregullim: kur administratori e harron një produkt (Cilësimet → Stoku → Produktet → Harroje), tani hiqet menjëherë edhe në pajisjet e tjera dhe s\'kthehet më, as kur e hap Stoku-n sërish.',
      'Ndryshimet e emrave të furnizuesve vlejnë njësoj në të gjitha pajisjet.'
    ] },
    { v: 205, versioni: '1.18.4', data: '2026-10-10', titulli: 'Furnizuesit e përbashkët për grupin', pikat: [
      'Cilësimet → Stoku → Furnizuesit: tani del e gjithë lista e furnizuesve të grupit, edhe te kolegët që s\'kanë afate të tyre.',
      'Furnizuesit e rinj që i shkruajnë kolegët presin te "Furnizuesit e rinj" derisa administratori t\'i kontrollojë; emrat i ndryshon vetëm administratori.'
    ] },
    { v: 204, versioni: '1.18.3', data: '2026-10-10', titulli: 'Dalja nga llogaria me një klik', pikat: [
      'Në kompjuter, poshtë majtas te karta e llogarisë, ka një buton të vogël për të dalë nga llogaria. Kur e mban mausin mbi të, shkruan "Dil nga llogaria".'
    ] },
    { v: 203, versioni: '1.18.2', data: '2026-10-10', titulli: 'Të gjitha produktet në listë', pikat: [
      'Cilësimet → Stoku → Produktet: kur ka shumë produkte, në fund të listës del butoni "Shfaq edhe …" që i shton të tjerat, pa pasur nevojë të kërkosh.'
    ] },
    { v: 202, versioni: '1.18.1', data: '2026-10-10', titulli: 'Stoku në telefon pa scroll të gjatë', pikat: [
      'Cilësimet → Stoku: Furnizuesit, Produktet e reja dhe Produktet janë tani rreshta me numrin e tyre. Prek njërin për ta hapur listën në faqe më vete.',
      'Butoni "←" (ose "mbrapa" i telefonit) të kthen te Stoku.'
    ] },
    { v: 201, versioni: '1.18.0', data: '2026-10-10', titulli: 'Produktet e reja presin kontrollin', pikat: [
      'Produktet që i shkruajnë kolegët s\'shkojnë më direkt te lista e produkteve: presin te Cilësimet → Stoku → Produktet e reja.',
      'Administratori i kontrollon emrat, i ndryshon nëse duhet dhe i ruan: pastaj kalojnë te Produktet.',
      'Te menyja e Cilësimeve, administratori sheh sa produkte të reja presin kontrollin.'
    ] },
    { v: 200, versioni: '1.17.3', data: '2026-10-10', titulli: 'Cilësimet më të rregullta në kompjuter', pikat: [
      'Cilësimet → Stoku: Furnizuesit dhe Produktet dalin të mbyllura, me numrin e tyre. Kliko te njëra për ta hapur listën.',
      'Butoni për mbylljen e Cilësimeve është tani jashtë dritares, lart djathtas, dhe s\'lëviz kur bën scroll.'
    ] },
    { v: 199, versioni: '1.17.2', data: '2026-10-10', titulli: 'Cilësimet → Stoku për të gjithë', pikat: [
      'Cilësimet → Stoku e sheh sërish kushdo: renditjen fillestare e zgjedh secili vetë, ndërsa furnizuesit dhe produktet mund t\'i shohë.',
      'Emrat e furnizuesve dhe produktet i ndryshon vetëm administratori.'
    ] },
    { v: 198, versioni: '1.17.1', data: '2026-10-09', titulli: 'Produktet i rregullon administratori', pikat: [
      'Cilësimet → Stoku e sheh vetëm administratori. Produktet e reja që shkruajnë kolegët ruhen aty me emrin e tyre, që t\'i rregullojë.',
      'Kur skanon një produkt, del emri dhe furnizuesi siç i ka ruajtur administratori. Mund t\'i ndryshosh për afatin tënd, por produkti mbetet siç e ka bërë ai.',
      'Produktet e mësuara s\'fshihen kur del nga grupi: mbeten si kujtesë.'
    ] },
    { v: 197, versioni: '1.17.0', data: '2026-10-09', titulli: 'Produktet e përbashkëta për të gjithë grupin', pikat: [
      'Produktet që Stoku i mban mend (emri dhe furnizuesi sipas barkodit) tani janë të përbashkëta për të gjithë kolegët e grupit: kur dikush e plotëson një produkt, e njohin të gjithë, në telefon, aplikacionin Android dhe kompjuter.',
      'Ndryshimet te Cilësimet → Stoku → Produktet (ndrysho ose harroje) vlejnë për të gjithë grupin. Pa grup, produktet mbeten vetëm në pajisjen tënde.'
    ] },
    { v: 196, versioni: '1.16.0', data: '2026-10-09', titulli: 'Stoku i mban mend produktet', pikat: [
      'Kur e skanon një barkod që e ke plotësuar një herë, emri (p.sh. "Coca Cola 1.25L") dhe furnizuesi plotësohen vetë: te afati i ri, te leximi i fletës me foto dhe te Stoku.',
      'Stoku i mëson edhe nga afatet dhe produktet që i ke tashmë, si dhe nga afatet e kolegëve të grupit. Ruhen vetëm në këtë pajisje, nuk zënë vend në llogari.',
      'Cilësimet → Stoku → Produktet: kërko, ndrysho emrin ose furnizuesin e një produkti, ose harroje.',
      'Rregullim: kur ndryshon sasinë e një produkti te Stoku, furnizuesi i tij s\'humb më.'
    ] },
    { v: 195, versioni: '1.15.0', data: '2026-10-09', titulli: 'Njoftimet e Grupit edhe me Stoku të mbyllur', pikat: [
      'Kur një koleg heq një nga produktet e tua dhe pret miratimin, kur e pranon ose e refuzon heqjen, kur administratori të ndryshon një afat ose njofton të gjithë grupin: njoftimi vjen menjëherë, edhe kur Stoku është i mbyllur (telefon, aplikacioni Android, kompjuter).',
      'Njoftimi s\'del dy herë: kur e hap Stoku-n, i njëjti njoftim vetëm përditësohet.'
    ] },
    { v: 194, versioni: '1.14.7', data: '2026-10-09', titulli: 'Anëtarët tani quhen Kolegët', pikat: [
      'Te Grupi, "Anëtarët" tani quhen "Kolegët" (telefon dhe kompjuter), një fjalë që vlen për të gjithë.'
    ] },
    { v: 193, versioni: '1.14.6', data: '2026-10-09', titulli: 'Tabela e anëtarëve rregulluar', platforma: 'pc', pikat: [
      'Te Grupi → Anëtarët, butonat "Bëje admin", "Hiq nga grupi" dhe "Fshi" tani nxihen të plotë brenda tabelës (më parë "Fshi" s\'shihej).',
      'Flluska e kurorës / mburojës s\'i nxjerr më butonat jashtë tabelës; kur s\'ka vend lart, del poshtë ose anash ikonës.',
      'Në ekrane më të ngushta emri shkurtohet, ndërsa kurora dhe mburoja mbeten gjithmonë të dukshme.'
    ] },
    { v: 192, versioni: '1.14.5', data: '2026-10-09', titulli: 'Flluska e rolit te Anëtarët', platforma: 'pc', pikat: [
      'Te Grupi → Anëtarët, kur klikon kurorën ose mburojën, flluska "Admin i Grupit" / "Administrator" tani shihet e plotë (më parë mbetej e prerë nën kokën e tabelës).'
    ] },
    { v: 191, versioni: '1.14.4', data: '2026-10-09', titulli: 'Grupi pa butonin mbrapa', platforma: 'tel', pikat: [
      'Te Grupi, kur je te Afatet, Aktiviteti, Kalendari ose Anëtarët, s\'ka më buton mbrapa lart. Kalon nga kategoritë sipër; mbrapa i telefonit të kthen te Përmbledhja.'
    ] },
    { v: 190, versioni: '1.14.3', data: '2026-10-09', titulli: 'Kontroll i plotë, rregullime të vogla', pikat: [
      'Te Grupi s\'del më "ti" pas emrit (as te "Online tani" në kompjuter, as te afatet e kolegëve).',
      'Butoni "Rikthe tani" te Llogaria s\'nis dy rikthime njëkohësisht kur preket dy herë.',
      'Ora: kur s\'ka internet, Stoku në ekranin që del kur e rrëshqet orën tregon që lista është e një dite tjetër.'
    ] },
    { v: 189, versioni: '1.14.2', data: '2026-10-08', titulli: 'Ikonat e roleve vetëm te Anëtarët', pikat: [
      'Kurora dhe mburoja shihen tani vetëm te Grupi → Anëtarët, jo më te "Online tani" apo te pulti.'
    ] },
    { v: 188, versioni: '1.14.1', data: '2026-10-08', titulli: 'Ikonat e roleve kudo, rregullime', pikat: [
      'Kurora dhe mburoja shihen tani edhe te "Online tani" dhe te anëtarët në kompjuter.',
      'Te Grupi, koha e fundit online dhe statistikat me shkrim më të lexueshëm.',
      'Aplikacioni Android dhe ora e gjejnë gjithmonë versionin e ri, edhe kur ka shumë publikime.',
      'Grupi harxhon më pak internet.'
    ] },
    { v: 187, versioni: '1.14.0', data: '2026-10-08', titulli: 'Ekipa tani quhet Grupi', pikat: [
      'Kudo në Stoku (telefon, kompjuter, ora dhe aplikacioni Android) "Ekipa" tani quhet "Grupi".',
      'S\'ka më "pronar": kurora te emri tregon "Admin i Grupit", mburoja "Administrator".'
    ] },
    { v: 186, versioni: '1.13.4', data: '2026-10-08', titulli: 'Flluska mbi ikonë, filtrat me zbehje', pikat: [
      'Flluska e kurorës dhe e mburojës tani del gjithmonë mbi ikonë dhe mbyllet vetë pas 5 sekondash.',
      'Te Afatet, rreshtat e filtrave zbehen butë te skajet kur ka edhe butona anash.'
    ] },
    { v: 185, versioni: '1.13.3', data: '2026-10-08', titulli: 'Rregullime të vogla në pamje', pikat: [
      'Kur prek kurorën ose mburojën te Anëtarët, shpjegimi del në një flluskë të vogël pikërisht te ikona.',
      'Te Afatet, rreshtat e filtrave (statusi dhe muajt) rrëshqasin brenda kufijve të faqes, pa dalë skaj më skaj.'
    ] },
    { v: 184, versioni: '1.13.2', data: '2026-10-08', titulli: 'Rolet me ikona', pikat: [
      'Te Ekipa, në vend të teksteve "pronar" dhe "admin" tani dalin ikona të vogla: kurora për pronarin, mburoja për administratorin. Kur i prek, të tregon çfarë janë.',
      'Shenja "ti" u hoq.'
    ] },
    { v: 183, versioni: '1.13.1', data: '2026-10-08', titulli: 'Ekipa: pa Stokun, ikona e re offline', pikat: [
      'Te Ekipa u hoq "Stoku".',
      'Kur një koleg është offline, tani del pajisja e tij (telefon ose kompjuter) me ngjyrë gri dhe pikë gri, pastaj kur u pa së fundi.'
    ] },
    { v: 182, versioni: '1.13.0', data: '2026-10-08', titulli: 'Ekipa: Përmbledhja e re', pikat: [
      'Te Ekipa e para del Përmbledhja: numrat (në raft, të skaduara, ≤ 7 ditë, afër skadimit, hequr këtë muaj, online), kërkesa për heqje, kolegët, çfarë duhet hequr, aktiviteti i fundit dhe statistikat.',
      'Statistika u bashkua te Përmbledhja.',
      'Menyja e Ekipës rri gjithmonë në të njëjtin vend: kur kalon te Afatet, Aktiviteti e të tjerat, faqja s\'lëviz më lart e poshtë.'
    ] },
    { v: 181, versioni: '1.12.2', data: '2026-10-08', titulli: 'Ekipa më e pastër', platforma: 'tel', pikat: [
      'Te Ekipa u hoq kartela "Në raft te e gjithë ekipa".',
      'Afatet, Aktiviteti, Kalendari, Anëtarët, Statistika dhe Stoku tani janë butona me ikona, me emrin poshtë, në temë të çelët dhe të errët.'
    ] },
    { v: 180, versioni: '1.12.1', data: '2026-10-08', titulli: 'Njoftimet më të shkurtra', pikat: [
      'Njoftimi kur një koleg e heq produktin tënd tani është i shkurtër; poshtë tij janë vetëm butonat "Prano" dhe "Refuzo".'
    ] },
    { v: 179, versioni: '1.12.0', data: '2026-10-08', titulli: 'Heqja nga kolegu me miratim', pikat: [
      'Kur një koleg heq nga rafti një nga produktet e tua, ai s\'hiqet menjëherë: te zilja e Ekipës të del njoftimi me "Prano" dhe "Refuzo".',
      'Produkti hiqet nga afatet e tua vetëm kur e pranon; nëse e refuzon, mbetet në raft dhe kolegu njoftohet.',
      'Deri atëherë te Ekipa produkti shfaqet "Në pritje" të miratimit.'
    ] },
    { v: 178, versioni: '1.11.6', data: '2026-10-08', titulli: 'Ora: produktet me ngjyra si te telefoni', pikat: [
      'Ora: produktet që kanë skaduar dalin në kartela të kuqe, ato që skadojnë sot ose këtë javë në kartela të verdha, njësoj si te telefoni.'
    ] },
    { v: 177, versioni: '1.11.5', data: '2026-10-07', titulli: 'Ora: rifreskimi sillet', pikat: [
      'Ora: kur e prek butonin e rifreskimit, ikona sillet derisa të ngarkohet lista.',
      'Ora: Cilësimet s\'kanë më butonin mbrapa; kthehesh me butonin e orës ose duke rrëshqitur djathtas.'
    ] },
    { v: 176, versioni: '1.11.4', data: '2026-10-07', titulli: 'Ora: butoni i rifreskimit', pikat: [
      'Ora: lista rifreskohet vetë vetëm kur hyn në Stoku; poshtë, majtas ingranazhit të Cilësimeve, ka butonin e rifreskimit.'
    ] },
    { v: 175, versioni: '1.11.3', data: '2026-10-07', titulli: 'Ora: rifreskim vetë dhe Cilësimet me ingranazh', pikat: [
      'Ora: lista rifreskohet vetë kur e hap ose kthehesh në Stoku, dhe çdo minutë; prekja e "Rifreskuar ..." e rifreskon menjëherë. Rrëshqitja poshtë u hoq, sepse hapte panelin e orës.',
      'Ora: Cilësimet hapen me butonin e rrumbullakët me ingranazh, si te telefoni.',
      'Ora: llogaria dhe versioni dalin në fund të Cilësimeve.'
    ] },
    { v: 174, versioni: '1.11.2', data: '2026-10-07', titulli: 'Përmbledhja e bardhë në temën e çelët', pikat: [
      'Në temën e çelët kartela "Produkte gjithsej" tani është e bardhë si kartelat e tjera; në temën e errët mbetet e errët.'
    ] },
    { v: 173, versioni: '1.11.1', data: '2026-10-07', titulli: 'Lidhja e orës më e qartë', platforma: 'tel', pikat: [
      'Te "Lidh orën" fusha e kodit tani shkruan "Kodi nga ora" në vend të një numri shembull që dukej si kod i vërtetë.'
    ] },
    { v: 172, versioni: '1.11.0', data: '2026-10-07', titulli: 'Ora: Pamja me ngjyra dhe rifreskim me rrëshqitje', pikat: [
      'Ora: te Cilësimet ka opsion të ri "Pamja" ku zgjedh ngjyrën kryesore (8 ngjyra).',
      'Ora: lista rifreskohet duke e tërhequr poshtë; butoni "Rifresko" u hoq.',
      'Ora: Cilësimet kanë shigjetën mbrapa në rreth, njësoj si telefoni.',
      'Kodi 6-shifror për lidhjen e orës ndërrohet çdo 15 sekonda.'
    ] },
    { v: 171, versioni: '1.10.2', data: '2026-10-07', titulli: 'Shigjeta mbrapa më e pastër', platforma: 'tel', pikat: [
      'Butoni mbrapa në krye të faqeve ka tani një shigjetë të re, të hollë dhe në mes të rrethit.'
    ] },
    { v: 170, versioni: '1.10.1', data: '2026-10-07', titulli: 'Cilësimet më të pastra', platforma: 'tel', pikat: [
      'Te Cilësimet kategoria "Ora e dorës" ka vetëm lidhjen e orës.',
      'Aplikacioni Android: "Kontrollo për përditësim" (ose "Shkarko aplikacionin Android" në Chrome) është tani një buton i hollë poshtë "Çfarë ka të re".',
      'Shigjeta "←" në krye të faqeve ka tani rreth, si butonat e tjerë.'
    ] },
    { v: 169, versioni: '1.10.0', data: '2026-10-07', titulli: 'Cilësimet e orës dhe Ekipa më e qartë', pikat: [
      'Te Cilësimet ka kategori të re "Ora dhe aplikacioni" (në iPhone "Ora e dorës"): aty e lidh orën dhe, në Android, e shkarkon aplikacionin Stoku. Njoftimet tani kanë vetëm njoftimet.',
      'Ekipa tani është një gjë e vetme: s\'ka më "grup". Te Ekipa → Anëtarët e sheh ekipën tënde, i fton shokët dhe largohesh.',
      'Ora: Cilësimet e reja në orë, me "Kontrollo për përditësim" dhe "Përditëso tani" direkt nga ora.'
    ] },
    { v: 168, versioni: '1.9.1', data: '2026-10-07', titulli: 'Ora e dorës dhe rregullime', pikat: [
      'Kudo në Stoku (telefon, kompjuter, aplikacioni Android dhe ora) tani shkruan "ora" në vend të "sahat".',
      'Ora: produktet që kanë skaduar dalin të parat, me butonin "Hiqi të gjitha nga rafti".',
      'Aplikacioni Android: njoftimi i prekur hap direkt Grupin ose afatet, pa e ringarkuar Stoku-n.'
    ] },
    { v: 167, versioni: '1.9.0', data: '2026-10-06', titulli: 'Stoku si aplikacion Android', pikat: [
      'Aplikacioni i ri Stoku për Android: s\'del nga llogaria kur i fshin cookies dhe të dhënat e Chrome-it dhe njoftimet vijnë menjëherë. Shkarkohet te Cilësimet, poshtë "Çfarë ka të re": "Shkarko aplikacionin Android".',
      'Çdo përmirësim i Stoku-t del njëkohësisht në telefon, kompjuter dhe aplikacion. Kur del version i ri i vetë aplikacionit (edhe në orë), të pyet vetë "Përditëso".'
    ] },
    { v: 166, versioni: '1.8.2', data: '2026-10-06', titulli: 'Cilësimet e llogarisë më të thjeshta', pikat: [
      'U hoq opsioni "Mos dil kur i fshin të dhënat" te Cilësimet → Llogaria.'
    ] },
    { v: 164, versioni: '1.8.0', data: '2026-10-06', titulli: 'Ekipa me ftesa', pikat: [
      'Ekipa tani është me ftesa: krijo ekipën tënde dhe fto shokët me emrin e tyre të përdoruesit. Vetëm anëtarët e një ekipe e shohin njëri-tjetrin, aktivitetin dhe kërkesat.',
      'Kush sapo është regjistruar s\'sheh askënd derisa ta krijojë një ekipë ose ta pranojë një ftesë.',
      'Pronari i ekipës fton dhe heq anëtarë, ia ndërron emrin ekipës dhe mund ta bëjë edhe dikë tjetër pronar.',
      'Ekipa e deritanishme vazhdon si ekipa "Ekipa", me anëtarët dhe historikun e vet.'
    ] },
    { v: 163, versioni: '1.7.0', data: '2026-10-06', titulli: 'Excel sipas furnizuesit dhe hyrje që mbetet', pikat: [
      'Te Afatet → Eksporto Excel mund të zgjedhësh vetëm një furnizues: në skedar dalin vetëm afatet e tij.',
      'Kur e fshin historinë dhe të dhënat e shfletuesit, Stoku hyn vetë me fjalëkalimin e ruajtur në Chrome (ose të pyet me një prekje). Në iPhone, Keychain e plotëson vetë emrin dhe fjalëkalimin.',
      'iPhone (Safari): shiriti me tabe poshtë rri tani sa më poshtë.'
    ] },
    { v: 162, versioni: '1.6.0', data: '2026-10-06', titulli: 'Kërkesa te ekipa nga ora', pikat: [
      'Nga ora mund t\'i kërkosh një kolegu (ose të gjithë ekipës) ta heqë një produkt nga rafti; ai merr njoftim si nga telefoni.',
      'Në orë dalin edhe produktet që kanë skaduar, jo vetëm ato të sotme.',
      'Ikona e re e Stoku-t në orë. Orën e lidhur më herët lidhe edhe një herë me kodin, që të mund të dërgojë kërkesa.'
    ] },
    { v: 161, versioni: '1.5.1', data: '2026-10-02', titulli: 'Ikona e orës më e qartë', platforma: 'tel', pikat: [
      'Ikona e Stoku-t në orë tani është e verdhë, që të duket mirë mbi sfondin e zi të Galaxy Watch.',
      'Kur serveri s\'është përditësuar, "Lidh orën" e thotë qartë këtë.'
    ] },
    { v: 160, versioni: '1.5.0', data: '2026-10-02', titulli: 'Stoku në orë (Galaxy Watch)', pikat: [
      'Aplikacioni i ri Stoku për Galaxy Watch: në orë sheh produktet që skadojnë sot, me tile dhe numër në fytyrën e orës.',
      'Lidhja: hape Stoku në orë dhe shkruaje kodin te Cilësimet → Njoftimet → Galaxy Watch → Lidh orën.',
      'Kur e shënon një produkt "u hoq" në orë, shënohet vetë edhe këtu sapo e hap Stoku-n.'
    ] },
    { v: 159, versioni: '1.4.10', data: '2026-10-02', titulli: 'Njoftimi ditor merr edhe afatet nga kompjuteri', pikat: [
      'Afatet që i shton ose i ndryshon në kompjuter futen menjëherë edhe në njoftimin ditor të telefonit, pa pasur nevojë ta hapësh Stoku-n në telefon.'
    ] },
    { v: 158, versioni: '1.4.9', data: '2026-10-02', titulli: 'Njoftimi ditor vetëm për sot', platforma: 'tel', pikat: [
      'Në orën që zgjedh, njoftimi të tregon vetëm produktet që skadojnë atë ditë. Nëse nuk skadon asnjë, nuk vjen njoftim.'
    ] },
    { v: 157, versioni: '1.4.8', data: '2026-10-02', titulli: 'Kontroll më i qartë i serverit', platforma: 'tel', pikat: [
      'Te Cilësimet → Njoftimet, kontrolli i serverit tregon me fjalë sa shpesh punon ora automatike dhe, nëse serveri ka gabim, çfarë saktësisht nuk po punon.'
    ] },
    { v: 156, versioni: '1.4.7', data: '2026-10-02', titulli: 'Njoftimi ditor rregullohet vetë', platforma: 'tel', pikat: [
      'Nëse serveri e humb lidhjen me telefonin (p.sh. pas riinstalimit të Stoku-t), njoftimi ditor regjistrohet vetë sërish kur e hap aplikacionin.'
    ] },
    { v: 155, versioni: '1.4.6', data: '2026-10-02', titulli: 'Pa njoftime të tepërta', platforma: 'tel', pikat: [
      'Kur njoftimi ditor është i ndezur, njoftimi "X produkte skadojnë brenda 30 ditëve" s\'del më kur hapet Stoku: afatet vijnë vetëm në orën e zgjedhur.'
    ] },
    { v: 154, versioni: '1.4.5', data: '2026-10-02', titulli: 'Ndryshimi i orës vlen që sot', platforma: 'tel', pikat: [
      'Kur e ndryshon orën e njoftimit ditor, njoftimi vjen që sot në orën e re (nëse ajo s\'ka kaluar), edhe nëse sot ka ardhur një herë.'
    ] },
    { v: 153, versioni: '1.4.4', data: '2026-10-02', titulli: 'Ora 24-orëshe', platforma: 'tel', pikat: [
      'Ora e njoftimit ditor shkruhet në formatin 24-orësh (p.sh. 17:05), pa AM/PM. Mjafton të shkruash shifrat, ":" vendoset vetë.'
    ] },
    { v: 152, versioni: '1.4.3', data: '2026-10-02', titulli: 'Njoftimi ditor në minutë të saktë', platforma: 'tel', pikat: [
      'Te Cilësimet → Njoftimet ora e njoftimit ditor shkruhet lirshëm, me orë dhe minuta (p.sh. 17:07), dhe njoftimi vjen pikërisht atëherë.'
    ] },
    { v: 151, versioni: '1.4.2', data: '2026-10-02', titulli: 'Njoftimi ditor: kontroll i serverit', platforma: 'tel', pikat: [
      'Te Cilësimet → Njoftimet, kur njoftimi ditor është ndezur, shfaqet a punon serveri dhe çfarë ndodhi sot ("u dërgua", "s\'kishte afate", ose çfarë duhet rregulluar).',
      'Derisa serveri i njoftimit ditor të mos jetë gati, njoftimet e zakonshme për afatet vijnë si më parë, që të mos mbetesh pa asnjë njoftim.'
    ] },
    { v: 150, versioni: '1.4.1', data: '2026-10-01', titulli: 'Rregullime pas kontrollit të plotë', pikat: [
      'Kërkesat për heqje nga rafti mbeten te zilja derisa të shtypet "E hoqa". Kur i kërkohet të gjithë ekipës dhe një koleg e heq, të tjerët shohin "✓ E hoqi …" në vend të butonit.',
      'Telefon: tabet e Ekipës (Afatet … Statistika) s\'priten më në ekranet e ngushta.',
      'Kompjuter: tabela "Duhet vepruar" te Ekipa ka më shumë vend për emrin e produktit.'
    ] },
    { v: 149, versioni: '1.4.0', data: '2026-10-01', titulli: 'Njoftimi ditor në orën tënde', platforma: 'tel', pikat: [
      'Te Cilësimet → Njoftimet ndiz "Përmbledhje çdo ditë" dhe zgjedh orën. Çdo ditë në atë orë të vjen një njoftim me produktet e skaduara dhe ato që skadojnë këtë javë, edhe kur Stoku është i mbyllur.',
      'Butoni "Dërgo njoftim provë" u hoq.'
    ] },
    { v: 148, versioni: '1.3.1', data: '2026-10-01', titulli: 'Kërko heqje: zgjedh nga lista', pikat: [
      'Te "Kërko heqje nga rafti" s\'ke më nevojë të shkruash emrin ose barkodin: shëno produktet nga lista, te "Të skaduarat" ose "Produktet e mia". Mund të zgjedhësh disa njëherësh.',
      'Kolegu i sheh të gjitha produktet e kërkesës te Njoftimet, me barkodin dhe datën e skadimit.'
    ] },
    { v: 147, versioni: '1.3.0', data: '2026-10-01', titulli: 'Kërko heqje nga rafti', pikat: [
      'Te Ekipa ka butonin "Kërko heqje nga rafti": zgjedh produktin (ose shkruan barkodin), kolegun ose të gjithë ekipën dhe një shënim. Vlen edhe për produkte pa afat në Stoku.',
      'Kolegu e merr njoftimin edhe në telefon. Te Njoftimet shtyp "E hoqa nga rafti" dhe ti njoftohesh që u krye. E gjithë kjo shihet edhe te Aktiviteti.'
    ] },
    { v: 146, versioni: '1.2.2', data: '2026-10-01', titulli: 'Cilësimet më të pastra', pikat: [
      'Poshtë te Cilësimet mbeti vetëm "Stoku" me versionin, pa ikonën.'
    ] },
    { v: 145, versioni: '1.2.1', data: '2026-10-01', titulli: 'Hapje më e shpejtë', pikat: [
      'Kur je i kyçur, Stoku hapet direkt te dyqani, pa ekranin "Duke hyrë si…" pas ekranit të hapjes së telefonit.'
    ] },
    { v: 144, versioni: '1.2.0', data: '2026-10-01', titulli: 'Ikona për folderat', pikat: [
      'Folderat kanë tani ikona (shportë, pije, gjethe, bulmet, furrë, të ngrira e të tjera) që përshtaten me temën e çelët dhe të errët. Folderat ekzistues e marrin ikonën vetë sipas emrit.',
      'Te "Folder i ri" zgjedh ikonën nga 16; në kompjuter mund ta ndryshosh edhe më vonë (Veprime → Ndrysho emrin / ikonën).',
      'Logoja lart s\'dridhet më kur hapet aplikacioni.'
    ] },
    { v: 143, versioni: '1.1.2', data: '2026-10-01', titulli: 'Më mbaj mend emrin', pikat: [
      'Te hyrja ka një kuti "Më mbaj mend emrin e përdoruesit". Kur është e shënuar, emri del i shkruar vetë herën tjetër; kur e heq shenjën, emri s\'ruhet. Fjalëkalimi nuk ruhet kurrë.'
    ] },
    { v: 142, versioni: '1.1.1', data: '2026-10-01', titulli: 'Logo e re në krye', pikat: [
      'Lart majtas Stoku ka logo të re si etiketë barkodi, me emrin tënd poshtë. Përshtatet vetë me temën e çelët dhe të errët.'
    ] },
    { v: 141, versioni: '1.1.0', data: '2026-10-01', titulli: 'Foto e profilit', pikat: [
      'Te Cilësimet → Llogaria mund të vendosësh foton tënde të profilit (ose ta heqësh). Fotoja del te Ekipa, aktiviteti dhe Cilësimet, dhe e sheh e gjithë ekipa.'
    ] },
    { v: 140, versioni: '1.0.2', data: '2026-10-01', titulli: 'Administratori njihet gjithmonë', pikat: [
      'Llogaria "mendurberisha" njihet si administrator direkt nga llogaria: pranimi i anëtarëve, fshirja e llogarive, lejet dhe veprimet te afatet e kolegëve punojnë pa ndonjë cilësim shtesë në Firebase.'
    ] },
    { v: 139, versioni: '1.0.1', data: '2026-10-01', titulli: 'Pa zgjedhje të të gjithë faqes', platforma: 'tel', pikat: [
      'Shtypja e gjatë s\'e zgjedh më të gjithë faqen (titujt, butonat, menytë). Barkodet, emrat e produkteve dhe fushat mund të zgjidhen dhe kopjohen si më parë.'
    ] },
    { v: 139, versioni: '1.0.1', data: '2026-10-01', titulli: 'Butonat pa zgjedhje teksti', platforma: 'pc', pikat: [
      'Dykliku te butonat, menyja anësore dhe titujt s\'e zgjedh më tekstin e tyre.'
    ] },
    { v: 138, versioni: '1.0.0', data: '2026-10-01', titulli: 'Stoku 1.0.0', pikat: [
      'Versionet tani kanë tre numra. Numri i fundit rritet për rregullime të vogla (1.0.1, 1.0.2…), ai i mesit kur shtohet diçka e re (1.1.0) dhe i pari vetëm kur ndryshon i gjithë aplikacioni (2.0.0).'
    ] },
    { v: 137, data: '2026-10-01', titulli: 'Furnizuesit te Cilësimet', pikat: [
      'Për administratorin: te Cilësimet → Stoku ka listën e të gjithë furnizuesve, me sa afate ka secili.',
      'Prek një furnizues për t\'ia ndryshuar emrin: ndryshon te të gjitha afatet dhe produktet. Nëse i jep emrin e një furnizuesi tjetër (p.sh. "laberion" dhe "Laberion"), të dy bashkohen në një.',
      'Në telefon, kategoria "Lista" te Cilësimet tani quhet "Stoku", si te kompjuteri.'
    ] },
    { v: 134, data: '2026-10-01', titulli: 'Pa "Sasi e ulët"', platforma: 'tel', pikat: [
      'U hoq "Sasi e ulët" dhe ngjyra portokalli te sasitë. Me të kuqe mbetet vetëm sasia 0.',
      'Te karta e kryefaqes, në vend të "Sasi e ulët" tani shihet sa afate të skaduara janë ende në raft.'
    ] },
    { v: 134, data: '2026-10-01', titulli: 'Pa "Sasi e ulët"', platforma: 'pc', pikat: [
      'U hoqën kutia dhe filtri "Sasi e ulët" dhe ngjyra portokalli te sasitë. Me të kuqe mbetet vetëm sasia 0.',
      'Te Përmbledhja, karta "Sasia më e ulët" u bë "Pa stok": produktet me sasi 0, që duhen porositur.'
    ] },
    { v: 133, data: '2026-10-01', titulli: 'Anësorja më e pastër', platforma: 'pc', pikat: [
      'Cilësimet hapen nga rreshti "Cilësimet" te menyja anësore (ikona e vogël pranë emrit u hoq).',
      'U hoq "Importo nga Excel / CSV" nga fundi i anësores. Importi mbetet: klik i djathtë (ose ···) te një folder → "Importo në këtë folder…", ose Ctrl+I.',
      'U hoq cilësimi "Kufiri i sasisë së ulët". "Sasi e ulët" është tani gjithmonë 1 deri 5 copë, si te telefoni.'
    ] },
    { v: 132, data: '2026-10-01', titulli: 'Rregullime në kompjuter', platforma: 'pc', pikat: [
      'Me "Madhësia e shkronjave: E madhe" faqja mund të mbetej e prerë lart (pa titull dhe pa kërkim) dhe s\'kthehej me scroll. U rregullua: faqja mbetet gjithmonë sa ekrani.',
      'Te menyja anësore ka tani butonin "Cilësimet" (poshtë "Shkurtoret e tastierës").',
      'Dritarja e Cilësimeve del e plotë edhe në ekrane të ulëta (laptopë).'
    ] },
    { v: 131, data: '2026-10-01', titulli: 'Njoftimet edhe në Apple Watch', platforma: 'tel', pikat: [
      'Njoftimet vijnë edhe në iPhone (Stoku i shtuar në ekranin bazë) dhe në Apple Watch.',
      'Te Cilësimet → Njoftimet, te "Njoftimet në orë" zgjidh Galaxy Watch ose Apple Watch për udhëzimin hap pas hapi.'
    ] },
    { v: 130, data: '2026-10-01', titulli: 'Njoftimet edhe në orë', platforma: 'tel', pikat: [
      'Njoftimet dalin edhe në orë (p.sh. Galaxy Watch). Te Cilësimet → Njoftimet ke udhëzimin hap pas hapi dhe butonin "Dërgo njoftim provë".',
      'Ikona e vogël e njoftimeve tani është barkodi i Stoku-t.'
    ] },
    { v: 129, data: '2026-10-01', titulli: 'Rregullime të vogla', platforma: 'tel', pikat: [
      'Butoni i sinkronizimit lart te Afatet (reja me pikën e gjelbër) tani shihet qartë.',
      'Brenda folderit, sasia 0 del me të kuqe dhe sasia e ulët (1 deri 5) me portokalli.',
      'Te Cilësimet u hoq "Versioni për kompjuter".'
    ] },
    { v: 129, data: '2026-10-01', titulli: 'Rregullime të vogla', platforma: 'pc', pikat: [
      'Numrat dhe titujt te menyja anësore lexohen më lehtë.'
    ] },
    { v: 128, data: '2026-10-01', titulli: 'Cilësimet e reja dhe afatet me ngjyra', platforma: 'tel', pikat: [
      'Cilësimet kanë pamje të re: llogaria në krye, grupe të qarta me ikona me ngjyra dhe shembull i drejtpërdrejtë te Pamja.',
      'Te Afatet, kartat kanë sërish ngjyra të lehta: e kuqe për të skaduarat, e verdhë për ato afër skadimit, e gjelbër për ato në rregull.',
      'Renditja e listës zgjidhet me një prekje. Te "Çfarë ka të re" mund t\'i shohësh ndryshimet e fundit kurdo.',
      'U hoqën "Ngjyra kryesore" dhe "Motivi i sfondit".'
    ] },
    { v: 128, data: '2026-10-01', titulli: 'Cilësimet e reja dhe afatet me ngjyra', platforma: 'pc', pikat: [
      'Cilësimet kanë pamje të re: menyja me ikona majtas, llogaria në krye dhe zgjedhje me pamje për temën, dendësinë dhe shkronjat.',
      'Te Afatet, rreshtat kanë ngjyra të lehta: e kuqe për të skaduarat, e verdhë për ato afër skadimit, e gjelbër për ato në rregull.',
      'Te Cilësimet ka "Çfarë ka të re", për t\'i parë ndryshimet e fundit kurdo.',
      'U hoq "Ngjyra kryesore".'
    ] },
    { v: 127, data: '2026-10-01', titulli: 'Logo e re', pikat: [
      'Stoku ka logo të re: një barkod i bardhë me një vijë të verdhë, në telefon, në kompjuter dhe te ikona e aplikacionit.'
    ] },
    { v: 126, data: '2026-09-30', titulli: 'Stoku me pamje të re', pikat: [
      'Pamje e re në telefon dhe në kompjuter: ngjyra më të qeta, shkronja më të qarta dhe logo e re.',
      'Tema e errët punon kudo. Në kompjuter ndërrohet shpejt poshtë menysë anësore (Tema: E çelët / E errët).',
      'Telefoni: faqja kryesore tregon sa produkte ke, sasitë e ulëta dhe çfarë ndryshove së fundi. Te "Afat i ri" ka data të shpejta dhe butonat − / + për sasinë.',
      'Kompjuteri: logo, kërkimi dhe llogaria janë te menyja anësore; numrat kryesorë dalin në krye të Përmbledhjes.'
    ] },
    { v: 123, data: '2026-09-30', titulli: 'Numrat e afateve si më parë', pikat: [
      'Numrat te Afatet (datat, sasitë, ditët) u kthyen në fontin dhe madhësinë e mëparshme, në telefon dhe në kompjuter.'
    ] },
    { v: 122, data: '2026-09-30', titulli: 'Ekipa me ikona dhe afatet më të qarta', pikat: [
      'Te Ekipa, kush është online tregohet me ikonën e telefonit ose të kompjuterit dhe një pikë të gjelbër; kush s\'është, me ikonën "jashtë linje" dhe kohën kur u pa.',
      'Te Afatet në kompjuter, kolona "Çfarë duhet bërë" u bë "Ditët e mbetura", me numrin të madh; nën datë s\'përsëriten më ditët.',
      'Numrat në kompjuter kanë të njëjtin font si në telefon; shkronjat në telefon u kthyen në madhësinë e mëparshme.',
      'U hoqën butonat për mesazhin e furnizuesit ("Kopjo mesazhin për furnizuesin" dhe "Dërgo listën").'
    ] },
    { v: 121, data: '2026-09-30', titulli: 'Afatet më të lexueshme', pikat: [
      'Datat, sasitë dhe ditët te Afatet kanë font të ri, më të madh dhe më të trashë, që lexohen menjëherë.',
      'Emrat e produkteve dhe tekstet te Afatet janë pak më të mëdha.',
      'U hoqën "Lajmëro furnizuesin" dhe butoni "Lajmërova".'
    ] },
    { v: 120, data: '2026-09-30', titulli: 'Afatet: import nga Excel dhe muajt', pikat: [
      'Te Afatet ka butonin "Importo" (Excel ose CSV): kolonat gjenden vetë, dhe para importit sheh çfarë shtohet, çfarë ekziston dhe çfarë ka gabim.',
      'Fletët me emrin e muajit në Excel (p.sh. "Nëntor", "Dhjetor") lexohen si ai muaj.',
      'Mbi listën e afateve ka butona për muajt (Tetor, Nëntor…): kliko njërin dhe shfaqen vetëm afatet që skadojnë atë muaj.',
      'Eksporti në Excel të pyet cilin muaj do: vetëm Tetorin, vetëm Nëntorin, ose të gjithë muajt.'
    ] },
    { v: 119, data: '2026-09-30', titulli: '"Çfarë ka të re" s\'humbet më', pikat: [
      'Kjo dritare s\'zhduket më kur aplikacioni rifreskohet vetë për përditësim: del pasi të përfundojë përditësimi.',
      'Shënohet si e lexuar vetëm kur e mbyll ti. Nëse e humb, del sërish herën tjetër.'
    ] },
    { v: 118, data: '2026-09-30', titulli: 'Kompjuter me ekran më të vogël', pikat: [
      'Në laptopë dhe ekrane më të vogla (1024 deri 1366), emri i produktit s\'zhduket më nga tabelat e stokut, afateve dhe ekipës.',
      'Te Ekipa, butonat e administratorit dhe emrat e anëtarëve s\'dalin më jashtë tabelës.',
      'Përmbledhja s\'del më jashtë ekranit kur një folder ka emër të gjatë.'
    ], platforma: 'pc' },
    { v: 117, data: '2026-09-30', titulli: 'Anësore më e qartë në kompjuter', pikat: [
      'Kategoritë Stoku, Afatet dhe Ekipa kanë secila ikonën dhe ngjyrën e vet, me një vijë ndarëse, që dallohet menjëherë ku fillon secila.',
      'Shigjeta në të djathtë të secilës kategori tani është buton më vete: e hap ose e mbyll kategorinë pa të çuar te ajo.',
      'Tekstet në aplikacion u pastruan: pa viza të gjata, me shenja më të thjeshta.'
    ], platforma: 'pc' },
    { v: 116, data: '2026-09-30', titulli: 'Administratori: heqja dhe fshirja e anëtarëve', pikat: [
      'Te Ekipa → Anëtarët administratori mund ta heqë kujtdo nga ekipa, ose ta fshijë llogarinë komplet (stoku, afatet dhe profili).',
      'Llogaria e fshirë del vetë nga Stoku dhe s\'mund të hyjë më; emri lirohet për një llogari të re.',
      'Edhe kërkesat për t\'u bashkuar kanë butonin "Fshi", për llogaritë e panjohura.'
    ] },
    { v: 115, data: '2026-09-30', titulli: 'Hyrja më e qëndrueshme', pikat: [
      'Me internet të dobët, "Hyr" pret derisa të lidhet me serverin, në vend që të thotë menjëherë "s\'ka internet".',
      'Në telefona ose PDA me shfletues shumë të vjetër, ekrani i hyrjes tregon saktë se duhet përditësuar Chrome / Android System WebView.',
      'Administratori sheh në krye të Ekipës kush pret miratimin dhe i pranon me një prekje.'
    ] },
    { v: 114, data: '2026-09-30', titulli: 'Ekipa me pamje të re', pikat: [
      'Ekipa hapet me një përmbledhje: sa produkte kanë skaduar, sa janë afër skadimit dhe sa janë në rregull te e gjithë ekipa.',
      'Poshtë saj: kush është online tani, çfarë duhet hequr nga rafti (me "Unë e hoqa" aty për aty) dhe çfarë skadon këtë javë.',
      'Aktiviteti, Kalendari, Anëtarët dhe Statistika hapen nga butonat me ikona; "mbrapa" të kthen te përmbledhja.'
    ] },
    { v: 113, data: '2026-09-30', titulli: 'Rregullime gabimesh', pikat: [
      'Një e dhënë e dëmtuar (p.sh. një folder ose afat pa emër/id) s\'e bllokon më aplikacionin: hiqet ose rregullohet vetë.',
      'Kur del nga llogaria pa internet, aplikacioni të paralajmëron që ndryshimet e fundit s\'janë ruajtur ende në cloud.',
      'Importi i Excel-it (kompjuter) s\'ngrin më me skedarë që kanë shumë rreshta bosh në fund.'
    ] },
    { v: 112, data: '2026-09-30', titulli: 'Administratori: opsione të reja', pikat: [
      'Administratori sheh te Ekipa → "Stoku" stokun e plotë të secilit anëtar dhe e shkarkon në Excel.',
      'Administratori mund ta heqë nga rafti, ta kthejë ose ta fshijë afatin e kujtdo, dhe pronari njoftohet.',
      'Administratori ua jep ose ua heq lejen e butonave +/- kujtdo (te Anëtarët), dhe dërgon një njoftim që i del të gjithë ekipës te zilja.',
      'Administratori mund ta pastrojë të gjithë aktivitetin.'
    ] },
    { v: 110, data: '2026-09-29', titulli: 'Ekipa më e sigurt, sinkronizim më i shpejtë', pikat: [
      'Një llogari e re e sheh Ekipën vetëm pasi ta pranojë administratori (te Ekipa → Anëtarët). Anëtarët e sotëm mbeten në ekipë.',
      'Kolegët shohin vetëm afatet e tua, ndërsa stoku yt mbetet vetëm i yti.',
      '"Unë e hoqa" s\'humbet pa internet: dërgohet vetë sapo të kthehet interneti, edhe nëse e mbyll aplikacionin.',
      'Ndryshimet nga pajisjet e tjera s\'humbin më kur mbërrijnë gjatë një ruajtjeje, dhe ruajtja në cloud dërgon vetëm pjesët që ndryshuan (më shpejt, më pak internet).'
    ] },
    { v: 109, data: '2026-09-29', titulli: 'Ekipa: afatet, aktiviteti dhe më shumë', pikat: [
      '"Ekipi" tani quhet "Ekipa" dhe tregon vetëm afatet e kolegëve (jo stokun).',
      'Kur një produkt i një kolegu ka skaduar, mund ta heqësh ti nga rafti me "Unë e hoqa", dhe kolegu njoftohet me emrin tënd.',
      'Zilja lart djathtas: njoftimet, p.sh. kur dikush heq nga rafti një nga produktet e tua.',
      'Aktiviteti (kush çfarë hoqi, shtoi ose lajmëroi), kalendari me ngjyra për çdo ditë, anëtarët (kush është online tani) dhe statistika.'
    ] },
    { v: 105, data: '2026-09-29', titulli: 'Ekipi: stoku i përbashkët i të gjitha llogarive', pikat: [
      'U shtua "Ekipi": te telefoni si tab i tretë (pas Stoku-t dhe Afateve), te kompjuteri si seksion i tretë në anësore.',
      'Aty shihen stoku dhe afatet e TË GJITHA llogarive, të shënuara me emrin e secilit përdorues.',
      'Secili sheh gjithçka, por fshin/ndryshon vetëm produktet dhe afatet e veta. Të tjerëve u shikohen, s\'u ndryshohen.'
    ] },
    { v: 103, platforma: 'pc', data: '2026-09-29', titulli: 'Kompjuteri: përmirësime te anësorja', pikat: [
      '"Stoku" dhe "Afatet" tani mund të jenë të dyja të hapura njëkohësisht, dhe hapja/mbyllja rrëshqet butë.',
      'Nën "Afatet" u shtuan "Të skaduara" dhe "Afër skadimit" si shkurtore të drejtpërdrejta.',
      'Fletët e dërguara nga telefoni tani shfaqen te faqja e duhur: fletët e stokut te "Stoku", fletët e afateve te "Afatet" (jo më të dyja te Afatet).'
    ] },
    { v: 101, platforma: 'pc', data: '2026-09-29', titulli: 'Kompjuteri: "Stoku"/"Afatet" si akordion në anësore', pikat: [
      '"Stoku" dhe "Afatet" tani janë ngjitur njëri pas tjetrit lart në anësore. Kliko njërin dhe hapet vetëm ai, me opsionet e tij poshtë emrit.'
    ] },
    { v: 99, platforma: 'pc', data: '2026-09-29', titulli: 'Kompjuteri: "Stoku" dhe "Afatet" të ndarë në anësore', pikat: [
      'Anësorja majtas tani i ka të dyja të qarta: "Stoku" lart (Përmbledhja, Të gjitha produktet, folderat) dhe "Afatet" poshtë (Afatet e produkteve).'
    ] },
    { v: 94, platforma: 'tel', data: '2026-09-29', titulli: 'Importi i stokut: furnizuesi + dërgo në kompjuter', pikat: [
      'Te importi i stokut nga foto, tani lexohet edhe furnizuesi për çdo produkt (jo vetëm barkodi/emri/sasia).',
      'Pas fotos, mund të zgjedhësh: vazhdo këtu në telefon, ose dërgoje në kompjuter për ta kontrolluar atje, njësoj si te Afatet.'
    ] },
    { v: 93, platforma: 'tel', data: '2026-09-29', titulli: 'Importi i stokut: krijo folder të ri aty për aty', pikat: [
      'Te importi i stokut nga foto, në zgjedhjen e folderit tani ka edhe "+ Folder i ri…", që e krijon dhe e zgjedh menjëherë, pa dalë nga kontrolli i listës.'
    ] },
    { v: 92, platforma: 'tel', data: '2026-09-29', titulli: 'Importo stokun nga një fletë e fotografuar', pikat: [
      'Në faqen kryesore, lart djathtas: fotografo (ose zgjidh nga galeria) një fletë ku janë shkruar produktet (barkodi, emri, sasia) dhe AI-ja i lexon rreshtat.',
      'I kontrollon dhe i korrigjon njësoj si te Afatet, zgjedh folderin ku shkojnë, dhe i ruan; nëse barkodi ekziston tashmë atje, sasia i shtohet.'
    ] },
    { v: 91, data: '2026-09-27', titulli: 'Përditësim automatik dhe kjo dritare', pikat: [
      'Aplikacioni e kontrollon vetë në sfond a ka version të ri sa herë hapet, dhe kalon te versioni i ri pa u dashur të mbyllet e të rihapet.',
      'Sa herë shtohet diçka e re ose përmirësohet, të tregohet këtu në hyrje.'
    ] },
    { v: 90, platforma: 'tel', data: '2026-09-27', titulli: 'Tabet poshtë ekranit (telefon)', pikat: [
      'Shirit i ri poshtë ekranit me tri tabe: Stoku, Afatet dhe Cilësimet, që arrihen me gishtin e madh, pa e lëvizur dorën.',
      'Te tabi Afatet shihet gjithmonë numri i produkteve të skaduara ose afër skadimit.',
      '"Opsionet" tani quhen "Cilësimet".'
    ] },
    { v: 89, platforma: 'tel', data: '2026-09-27', titulli: 'Afatet: më lehtë për t\'u shkruar', pikat: [
      'Data e skadimit shkruhet me vit 2-shifror: 011226 bëhet 01-12-26.',
      'Fusha e sasisë tregon "Copë" si tekst ndihmës.',
      'Ekrani nuk zmadhohet më me dy gishta.',
      'Mesazhi i afateve: "lajmëro furnizuesin sa më parë".'
    ] },
    { v: 86, platforma: 'tel', data: '2026-09-26', titulli: 'Njoftime, Excel dhe rregullime', pikat: [
      'Njoftime në telefon kur një produkti i kanë mbetur 30 ditë deri në skadim, dhe kur skadon.',
      'Te Afatet: zgjidh produkte dhe eksportoji në Excel, me kolonat që i zgjedh vetë.',
      'Ikona e cloud-it në krye të faqes së afateve tregon a janë ruajtur në cloud.',
      '"U hoq nga rafti" del vetëm për produktet e skaduara.',
      'Emri i aplikacionit tani është vetëm "Stoku".',
      'U rregulluan disa gabime të sinkronizimit mes telefonit dhe kompjuterit.'
    ] }
  ];

  function versioni() { return LISTA.length ? LISTA[0].v : 0; }
  // v231 (lejet.js): një llogari me leje të kufizuara s'i sheh hyrjet që flasin për një pjesë që s'e ka, që të mos e dijë
  // as që ekziston. Pjesët gjenden nga teksti i hyrjes (titulli + pikat) me fjalët kyçe më poshtë: më mirë fshihet një
  // hyrje më shumë se sa të dalë një pjesë e ndaluar. "Stoku" me shkronjë të madhe është emri i aplikacionit, jo pjesa.
  var FJALET_E_LEJEVE = [
    ['stoku', /[Ff]older|[Pp]rodukt|[Bb]arkod|[Ff]urnizues|\bstok(u|un|ut)\b/],
    ['stokuImporto', /import/i],
    ['afatet', /afat|skad|raft|njoftimi ditor/i],
    ['afatetAI', /\bAI\b|[Ff]let[ëa]/],
    ['afatetImporto', /import/i],
    ['grupi', /grup|koleg|ekip|anëtar/i],
    ['grupiKerkesat', /kërkes/i],
    ['grupiAfatKolegu', /për një koleg|afat(in|e)? (te|për) (një )?koleg/i],
    ['kamera', /kamer/i],
    ['eksportExcel', /excel/i],
    ['eksportPdf', /\bpdf/i],
    ['dergoNePc', /dërgo në pc/i],
    ['ora', /watch|\bora\b|\borës\b|\borën\b|\borë(?=[\s.,;:)]|$)/i],
    ['pc', /kompjuter|\bpc\b/i],
    ['marketet', /market/i] // v241: vetëm merchandiserët (dhe administratori)
  ];
  function lejetEHyrjes(h) {
    var t = [h.titulli || ''].concat(h.pikat || []).join('\n');
    return FJALET_E_LEJEVE.filter(function (x) { return x[1].test(t); }).map(function (x) { return x[0]; });
  }
  // Hyrjet më të reja se versioni i fundit që përdoruesi e ka parë (nga më e reja te më e vjetra), vetëm për
  // këtë platformë ('tel' | 'pc'): hyrjet pa `platforma` vlejnë për të dyja. Hyrjet `vetemAdmini` vetëm kur admin = true.
  // lejohet(çelësi) (opsionale): pa të s'filtrohet asgjë sipas lejeve.
  function teRejatPas(vPare, platforma, admin, lejohet) {
    return LISTA.filter(function (h) {
      return h.v > (Number(vPare) || 0) && (!h.platforma || !platforma || h.platforma === platforma) && (!h.vetemAdmini || !!admin) &&
        (typeof lejohet !== 'function' || lejetEHyrjes(h).every(function (k) { return lejohet(k); }));
    });
  }
  function formatoDaten(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    return m ? m[3] + '.' + m[2] + '.' + m[1] : (iso || '');
  }

  // Emri i versionit që sheh përdoruesi ("Stoku 1.0.1") = fusha `versioni` e hyrjes me atë `v` (numri i brendshëm v,
  // CACHE te sw.js, mbetet për përditësimet). Hyrjet pa `versioni` (para 1.0.0) shfaqen vetëm me datë.
  function emriVersionit(v) {
    v = Number(v) || 0;
    for (var i = 0; i < LISTA.length; i++) if (LISTA[i].v === v && LISTA[i].versioni) return LISTA[i].versioni;
    return '';
  }
  var MUAJT = ['janar', 'shkurt', 'mars', 'prill', 'maj', 'qershor', 'korrik', 'gusht', 'shtator', 'tetor', 'nëntor', 'dhjetor'];
  // "2026-10-01" → "1 tetor 2026"
  function dataEPlote(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    return m ? Number(m[3]) + ' ' + MUAJT[Number(m[2]) - 1] + ' ' + m[1] : (iso || '');
  }

  // Rreshti nën titullin e një hyrjeje: "Stoku 1.0 · 1 tetor 2026" (ose vetëm data për përditësimet e vjetra)
  function etiketa(h) {
    var e = emriVersionit(h.v);
    return (e ? 'Stoku ' + e + ' · ' : '') + dataEPlote(h.data);
  }

  var api = { LISTA: LISTA, versioni: versioni, teRejatPas: teRejatPas, lejetEHyrjes: lejetEHyrjes, formatoDaten: formatoDaten, emriVersionit: emriVersionit, dataEPlote: dataEPlote, etiketa: etiketa };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.StokuTeRejat = api;
})(typeof self !== 'undefined' ? self : this);
