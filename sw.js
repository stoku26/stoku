/*
 * Service worker: e ruan aplikacionin në telefon që të hapet edhe pa internet, dhe e përditëson vetë.
 *
 * VERSION I RI = ndrysho numrin te CACHE (v90 → v91). Faqja e kontrollon sw.js në sfond sa herë hapet
 * aplikacioni; kur numri ndryshon, instalohet versioni i ri dhe aplikacioni rinis vetë në çastin e parë
 * të qetë. Kur ndryshon një skedar me "?v=" (xlsx.js, afatet.js, versioni.js…), ndrysho "?v=" edhe te
 * index.html, pc.html dhe te SHELL më poshtë. v318: pa "Çka ka të re"; te versioni.js vetëm numri i versionit.
 *
 * Instalimi është i lirë: skedarët e pandryshuar (bibliotekat, ikonat, skedarët me të njëjtin ?v=)
 * kopjohen nga cache-i i versionit të mëparshëm, pa u shkarkuar sërish; vetëm faqet dhe skedarët e rinj
 * merren nga interneti.
 */
var CACHE = 'stoku-v387';

// Njoftimet për afatet (kontrolli bëhet edhe kur aplikacioni është mbyllur — shih njoftimet.js)
importScripts('./afatet.js?v=385', './njoftimet.js?v=315');
var CDN_BIBLIOTEKA = [
  'https://cdn.jsdelivr.net/npm/html5-qrcode@2.3.8/html5-qrcode.min.js',
  'https://cdn.jsdelivr.net/npm/barcode-detector@3.2.3/dist/iife/ponyfill.js',
  'https://cdn.jsdelivr.net/npm/zxing-wasm@3.1.6/dist/reader/zxing_reader.wasm',
  'https://cdn.jsdelivr.net/npm/jsbarcode@3.12.3/dist/JsBarcode.all.min.js',
  'https://cdn.jsdelivr.net/npm/jspdf@4.2.1/dist/jspdf.umd.min.js',
  // v252: Firebase (hyrja dhe sinkronizimi): edhe kur Stoku hapet pa internet menjëherë pas një përditësimi, Firebase-i
  // ngarkohet nga telefoni dhe çdo ndryshim sinkronizohet vetë sa kthehet interneti
  'https://www.gstatic.com/firebasejs/12.19.0/firebase-app.js',
  'https://www.gstatic.com/firebasejs/12.19.0/firebase-auth.js',
  'https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js'
];
// Faqet: merren gjithmonë nga interneti (duke anashkaluar cache-in HTTP të shfletuesit)
var FAQET = ['./', './index.html', './pc.html'];
var SHELL = FAQET.concat([
  './xlsx.js?v=342',
  './bashkimi.js?v=281',
  './ruajtja.js?v=384',
  './skedaret.js?v=1',
  './lejet.js?v=9',
  './pajisjet.js?v=2',
  './afatet.js?v=385',
  './eksportet.js?v=384',
  './marketet.js?v=384',
  './harta.js?v=281',
  './ekipa.js?v=386',
  './porta.js?v=384',
  './emaili.js?v=384',
  './vjeter.js?v=1',
  './perkthimi.js?v=387',
  './perkthimi-en.js?v=387',
  './gabimet.js?v=386',
  './njoftimet.js?v=315',
  './temat.js?v=3',
  './logot.js?v=8',
  './versioni.js?v=387',
  './teRejat.js?v=387',
  // v238: skriptat e faqeve (më parë brenda HTML-së; CSP pa 'unsafe-inline')
  './kornize.js?v=238',
  './es2020.js?v=238',
  './fillimi-tel.js?v=362',
  './fillimi-pc.js?v=362',
  './app-tel.js?v=387',
  './app-pc.js?v=387',
  './firebase-tel.js?v=377',
  './firebase-pc.js?v=377',
  './manifest.webmanifest?v=90',
  './css/stoku-tokens.css?v=10',
  './css/stoku-logot.css?v=2',
  './css/stoku-temat.css?v=3',
  './css/stoku.css?v=383',
  './css/stoku-pc.css?v=57',
  './fonts/onest.woff2',
  './fonts/jetbrains-mono.woff2',
  './logo/stoku-logo.svg?v=5',
  './logo/stoku-logo-dark.svg?v=5',
  './logo/favicon.svg?v=5',
  './logo/stoku-icon.svg', // v362: ekrani i përditësimit (edhe pa internet)
  './logo/favicon-32.png?v=5',
  './logo/icon-maskable-512.png?v=6',
  './icon-192.png?v=5',
  './google-play.png',
  './icon-512.png?v=5',
  './apple-touch-icon.png?v=5',
  './logo/badge-96.png?v=3',
]);

async function mbushCacheEri() {
  var c = await caches.open(CACHE);
  var teVjetrat = [];
  try {
    var emrat = await caches.keys();
    for (var i = 0; i < emrat.length; i++) if (emrat[i] !== CACHE) teVjetrat.push(await caches.open(emrat[i]));
  } catch (e) { /* pa cache të vjetër */ }
  async function ngaCacheEVjeter(url) {
    for (var j = 0; j < teVjetrat.length; j++) { var r = await teVjetrat[j].match(url); if (r) return r; }
    return null;
  }
  // 1) Faqet: gjithmonë të freskëta (krejt njëherësh, jo njëra pas tjetrës: instalimi më i shpejtë në internet të ngadaltë)
  await Promise.all(FAQET.map(async function (u) {
    var pf = await fetch(u, { cache: 'reload' });
    if (!pf || !pf.ok) throw new Error('instalimi dështoi: ' + u);
    await c.put(u, pf);
  }));
  // 2) Skedarët e aplikacionit: të pandryshuarit kopjohen nga cache-i i vjetër, të rinjtë shkarkohen
  await Promise.all(SHELL.filter(function (u) { return FAQET.indexOf(u) === -1; }).map(async function (url) {
    var eVjeter = await ngaCacheEVjeter(url);
    if (eVjeter) { await c.put(url, eVjeter); return; }
    var p = await fetch(url);
    if (!p || !p.ok) throw new Error('instalimi dështoi: ' + url);
    await c.put(url, p);
  }));
  // 3) Bibliotekat e jashtme (kamera, barkodi, PDF): nëse dështojnë, aplikacioni prapë instalohet
  await Promise.all(CDN_BIBLIOTEKA.map(async function (u) {
    try {
      var e = await ngaCacheEVjeter(u);
      if (e) await c.put(u, e); else await c.add(u);
    } catch (err) { /* ok */ }
  }));
}

self.addEventListener('install', function (e) {
  e.waitUntil(mbushCacheEri().then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (emrat) {
      // Fshihen krejt cache-t e tjera (të versioneve të vjetra)
      return Promise.all(emrat.filter(function (k) { return k !== CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var kerkesa = e.request;
  if (kerkesa.method !== 'GET') return;

  // Faqet (telefon = index.html, kompjuter = pc.html): provo internetin së pari (për përditësime),
  // pastaj kopjen e ruajtur të PO ASAJ faqeje — secila ruhet veç, që njëra të mos e zëvendësojë tjetrën.
  if (kerkesa.mode === 'navigate') {
    // Vetëm faqet e aplikacionit (/, /index.html, /pc, /pc.html). Faqet e tjera (p.sh. android.html) kalojnë drejt në
    // internet: përndryshe ruheshin në vend të index.html dhe pa internet hapej ajo faqe në vend të Stoku-t.
    var rruga = new URL(kerkesa.url).pathname.slice(new URL(self.registration.scope).pathname.length);
    var faqja = rruga === 'pc' || rruga === 'pc.html' ? './pc.html' : rruga === '' || rruga === 'index.html' ? './index.html' : null;
    if (!faqja) return;
    e.respondWith(new Promise(function (zgjidh) {
      var uKthye = false;
      function kthe(r) { if (!uKthye && r) { uKthye = true; zgjidh(r); } }
      // Internet i ngadaltë (p.sh. 3G i dobët në dyqan): pas 4 s hapet kopja e ruajtur, që aplikacioni të mos
      // rrijë me ekran të bardhë; versioni i ri (nëse ka) merret ndërkohë dhe përdoret hapjen tjetër.
      var kohezuesi = setTimeout(function () { caches.match(faqja).then(kthe); }, 4000);
      // cache: 'no-cache' = rivërtetohet me serverin (ETag) — kopja HTTP e shfletuesit s'e mban faqen e vjetër deri 10 min
      fetch(kerkesa.url, { cache: 'no-cache', redirect: 'manual', credentials: 'same-origin' }).then(function (pergjigja) {
        clearTimeout(kohezuesi);
        // Ridrejtim (p.sh. adresa e vjetër → stoku.site): lëre shfletuesin ta ndjekë, mos e fsheh me kopjen e ruajtur
        if (pergjigja && pergjigja.type === 'opaqueredirect') { kthe(pergjigja); return; }
        // Nëse faqja kthen gabim (p.sh. faqja e pezulluar), mos e ruaj dhe mbaje aplikacionin e ruajtur
        if (!pergjigja || !pergjigja.ok) { caches.match(faqja).then(function (r) { kthe(r || pergjigja); }); return; }
        var kopje = pergjigja.clone();
        caches.open(CACHE).then(function (c) { c.put(faqja, kopje); });
        kthe(pergjigja);
      }).catch(function () {
        clearTimeout(kohezuesi);
        caches.match(faqja).then(function (r) { return r || caches.match('./index.html'); }).then(function (r) { kthe(r || Response.error()); });
      });
    }));
    return;
  }

  // Vetëm skedarët e vetë aplikacionit dhe bibliotekat nga CDN ruhen në telefon. Kërkesat e tjera
  // (Firebase/Firestore — sinkronizimi, hyrja, Worker-i i AI-së…) kalojnë drejt në internet: përndryshe
  // çdo lidhje e Firestore-it (GET që rri e hapur minuta të tëra, me URL gjithmonë të re) do të ruhej
  // në telefon pa fund, dhe një URL e përsëritur do të merrte përgjigje të vjetër nga kopja.
  var url = new URL(kerkesa.url);
  var eRuajtshme = url.origin === self.location.origin ||
    /^(cdn|fastly)\.jsdelivr\.net$/.test(url.hostname) ||
    (url.hostname === 'www.gstatic.com' && url.pathname.indexOf('/firebasejs/') === 0);
  if (!eRuajtshme) return;

  // Gjithçka tjetër: kopja e ruajtur së pari, pastaj interneti
  e.respondWith(
    caches.match(kerkesa).then(function (gjetur) {
      if (gjetur) return gjetur;
      return fetch(kerkesa).then(function (pergjigja) {
        if (pergjigja && pergjigja.ok) {
          var kopje = pergjigja.clone();
          caches.open(CACHE).then(function (c) { c.put(kerkesa, kopje); });
        }
        return pergjigja;
      });
    })
  );
});

// ---------- Njoftimet për afatet ----------
// Chrome në Android (app e instaluar) e zgjon service worker-in herë pas here (zakonisht ~1 herë në ditë).
self.addEventListener('periodicsync', function (e) {
  if (e.tag === 'stoku-afatet') e.waitUntil(self.StokuNjoftimet.kontrollo(self.registration));
});

// ---------- Njoftimet push (worker/stoku-push.js): kërkesat, njoftimet e Grupit, njoftimi ditor për afatet ----------
// Vijnë edhe kur Stoku është krejt i mbyllur, dhe dalin gjithmonë si njoftim i sistemit (iPhone/Safari e kërkon këtë
// për çdo push). Njoftimet e sistemit kalojnë vetë edhe te ora (p.sh. Galaxy Watch), nëse Stoku lejohet te
// aplikacioni i orës.
self.addEventListener('push', function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { teksti: e.data ? e.data.text() : '' }; }
  var op = {
    body: d.teksti || '',
    tag: d.tag || 'stoku-push',
    renotify: true,
    // v338 (pronari): logoja djathtas mbetet; pa të Samsung-u vë një "S" gri (majtas e vendos vetë telefoni, s'hiqet)
    icon: './icon-192.png?v=5',
    badge: './logo/badge-96.png?v=3',
    vibrate: [180, 80, 180],
    timestamp: d.koha || Date.now(),
    lang: 'sq',
    data: { url: d.url || './index.html#ekipa-njoftimet' },
    actions: [{ action: 'hap', title: d.lloji === 'afatet' ? 'Hap afatet' : d.nl === 'gabim' ? 'Hap gabimet' : 'Hap njoftimet' }]
  };
  e.waitUntil(self.registration.showNotification(titulliPush(d.titulli, self.navigator && self.navigator.userAgent), op));
});
// v343 (pronari): iPhone/iPad e shton vetë "from Stoku" poshtë titullit, kështu "Stoku · " te titulli përsëritej: aty hiqet.
// Android (web app dhe aplikacioni) dhe kompjuteri mbeten "Stoku · …".
function titulliPush(t, ua) {
  t = t || 'Stoku';
  if (/iPhone|iPad|iPod/.test(ua || '')) t = t.replace(/^Stoku · /, '') || 'Stoku';
  return t;
}

// Prekja e njoftimit: afatet → "Afatet e produkteve"; Ekipa (#ekipa… / #/ekipa…) → tabi Ekipa, në të njëjtin lloj
// dritareje nga erdhi njoftimi (telefon = index.html, kompjuter = pc.html)
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || './index.html#afatet';
  // v234: hapen vetëm faqet e Stoku-t (adresë relative ose e të njëjtës origjinë), asnjëherë një faqe e huaj
  try { if (new URL(url, self.location.href).origin !== self.location.origin) url = './index.html#afatet'; } catch (x) { url = './index.html#afatet'; }
  var perPc = /pc\.html/.test(url);
  // v309: adresat e reja "#grupi-…" / "#/grupi/…" (koleget = anetaret); të vjetrat "#ekipa…" punojnë njësoj
  var mesazhi = /#gabimet$/.test(url) ? { lloji: 'hap-gabimet' } : /#\/?(ekipa|grupi)/.test(url) ? { lloji: 'hap-ekipa', pamja: /anetaret|koleget/.test(url) ? 'anetaret' : /njoftimet/.test(url) ? 'njoftimet' : 'afatet' } : { lloji: 'hap-afatet' };
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (dritaret) {
    for (var i = 0; i < dritaret.length; i++) {
      var d = dritaret[i];
      // pc.html e fsheh emrin e vet nga adresa (stoku.site/#/...): njihet edhe nga "#/" (telefoni s'e përdor kurrë)
      var u = new URL(d.url);
      var eshtePc = /\/pc(\.html)?$/.test(u.pathname) || u.hash.indexOf('#/') === 0;
      if (eshtePc === perPc) {
        d.postMessage(mesazhi);
        return d.focus();
      }
    }
    return self.clients.openWindow(url);
  }));
});
