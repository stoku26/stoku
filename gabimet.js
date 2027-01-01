/* v386 (pronari: "gabimet crash mu dergu automatikisht edhe me u njoftu perdoruesi ... e nese ska internet, kur te lidhet ne internet masanej"):
 * raportet e gabimeve të webit. Ngarkohet para skripteve të aplikacionit, që t'i kapë edhe gabimet e tyre.
 *  - një gabim i papritur (vetëm nga kodi i Stoku-t) shkon te stoku-push /gabimi: gjurma, versioni, shfletuesi. Pa internet pret në këtë pajisje.
 *  - përdoruesit i del një shirit: çka ndodhi dhe që raporti u dërgua (ose dërgohet kur të ketë internet).
 *  - administratori: lista (GET /gabimet) për faqen Cilësimet → Gabimet, që shihet vetëm kur ka gabime. */
(function () {
  'use strict';
  var SERVERI = 'https://stoku-push.mendurb.workers.dev', KEY = 'stoku:gabimet:radha', MAKS = 10;
  var KU = (document.currentScript && document.currentScript.getAttribute('data-ku')) === 'pc' ? 'web-pc' : 'web-tel';
  // Provat dhe kopjet lokale s'dërgojnë kurrë raporte të rreme te serveri i vërtetë
  function ndezur() { return /^(www\.)?stoku\.site$|^stoku26\.github\.io$/.test(location.hostname) || !!(window.__stokuProve && window.__stokuProve.gabimet); }
  function lexo() { try { var l = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
  function shkruaj(l) { try { if (l.length) localStorage.setItem(KEY, JSON.stringify(l)); else localStorage.removeItem(KEY); return true; } catch (e) { return false; } }
  function cloud() { return window.__stokuCloud; }
  async function token() { try { return cloud() && cloud().token ? await cloud().token() : null; } catch (e) { return null; } }
  function T(x) { return window.StokuGjuha && window.StokuGjuha.t ? window.StokuGjuha.t(x) : x; }

  // ---------- Kapja ----------
  var RRJETI = /failed to fetch|load failed|networkerror|network request failed|importing a module script|dynamically imported|aborted|the internet connection/i;
  function eJona(gjurma) { return gjurma.indexOf(location.origin + '/') !== -1 && !/-extension:\/\//.test(gjurma); }
  var pare = {}, sa = 0;
  function raporto(gabimi, premtim) {
    if (!ndezur() || !gabimi) return false;
    var m = String(gabimi.message || ''), gj = String(gabimi.stack || '');
    if (!eJona(gj) || RRJETI.test(m)) return false;
    // Premtimet e refuzuara: vetëm gabimet e kodit (jo rrjeti, Firebase-i, lejet)
    if (premtim && (gabimi.code || !/^(TypeError|ReferenceError|RangeError|SyntaxError)$/.test(gabimi.name))) return false;
    var krye = (gabimi.name || 'Error') + ': ' + m;
    var teksti = (gj.indexOf(krye) === 0 ? gj : krye + '\n' + gj).slice(0, 6000);
    var celesi = teksti.split('\n').slice(0, 3).join('|');
    if (pare[celesi] || sa >= 5) return false; // një herë për çdo hapje të faqes, më së shumti 5
    pare[celesi] = true; sa++;
    var P = window.StokuPajisjet, pajisja = '';
    try { pajisja = P && P.emriNgaUA ? P.emriNgaUA(navigator.userAgent) : ''; } catch (e) { /* ok */ }
    var l = lexo(); l.push({ ku: KU, v: (window.StokuVersioni && window.StokuVersioni.emri) || '', pajisja: pajisja, sistemi: String(navigator.userAgent || '').slice(0, 300), teksti: teksti, koha: Date.now() });
    radha = l.slice(-MAKS); shkruaj(radha);
    dergo().then(function (ok) { njofto(ok); });
    return true;
  }
  window.addEventListener('error', function (e) { try { raporto(e.error, false); } catch (x) { /* raporti s'guxon të bëjë gabim tjetër */ } });
  window.addEventListener('unhandledrejection', function (e) { try { raporto(e.reason, true); } catch (x) { /* ok */ } });

  // ---------- Dërgimi ----------
  var radha = lexo(), duke = null;
  function gati() { // Firebase niset pas faqes: pritet pak që raporti ta ketë emrin e llogarisë
    return new Promise(function (z) { var t0 = Date.now(); (function p() { if ((cloud() && cloud().authGati) || Date.now() - t0 > 6000) z(); else setTimeout(p, 200); })(); });
  }
  function dergo() {
    if (duke) return duke.then(function () { return radha.length ? dergo() : true; });
    if (!ndezur()) return Promise.resolve(false);
    if (!radha.length) return Promise.resolve(true);
    if (navigator.onLine === false) return Promise.resolve(false);
    duke = (async function () {
      await gati();
      var tk = await token(), l = radha.slice(0, 5), h = { 'Content-Type': 'application/json' };
      if (tk) h.Authorization = 'Bearer ' + tk;
      try {
        var r = await fetch(SERVERI + '/gabimi', { method: 'POST', headers: h, body: JSON.stringify({ gabimet: l }) });
        if (!r.ok && r.status !== 400 && r.status !== 413) return false; // serveri i zënë: provohet më vonë
        radha = radha.filter(function (x) { return l.indexOf(x) === -1; }); shkruaj(radha);
        return r.ok;
      } catch (e) { return false; }
    })();
    return duke.then(function (ok) { duke = null; return ok && radha.length ? dergo() : ok; });
  }
  window.addEventListener('online', function () { dergo(); });
  window.addEventListener('load', function () { setTimeout(dergo, 4000); });

  // ---------- Mesazhi te përdoruesi ----------
  var stili = document.createElement('style');
  stili.textContent = [
    '#gbShirit { position: fixed; left: 12px; right: 12px; bottom: calc(14px + env(safe-area-inset-bottom, 0px)); z-index: 9500; box-sizing: border-box; max-width: 460px; margin: 0 auto; padding: 14px 14px 14px 16px; border-radius: 18px; display: flex; align-items: center; gap: 12px; background: var(--sb-surface, #fff); color: var(--sb-ink, #14161b); box-shadow: 0 0 0 1px var(--sb-line, #e6e4df), 0 14px 40px rgba(0,0,0,.28); font: 400 13.5px/1.45 Onest, system-ui, sans-serif; }',
    '#gbShirit b { display: block; font-size: 15px; font-weight: 700; margin-bottom: 2px; }',
    '#gbShirit div { flex: 1; min-width: 0; }',
    '#gbShirit button { flex: none; min-height: 44px; padding: 0 16px; border: 0; border-radius: 13px; background: var(--sb-accent, #1f5fc4); color: #fff; font: 700 14px Onest, system-ui, sans-serif; cursor: pointer; }',
    '.gb-karta { padding: 16px; margin: 0 0 12px; border-radius: 20px; background: var(--sb-surface); box-shadow: var(--sb-ring); }',
    '.gb-titull { font-size: 15px; line-height: 1.4; font-weight: 700; color: var(--sb-ink); overflow-wrap: anywhere; }',
    '.gb-fushat { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 5px 14px; margin: 12px 0 0; font-size: 13.5px; line-height: 1.4; }',
    '.gb-fushat dt { color: var(--sb-ink-4); } .gb-fushat dd { margin: 0; color: var(--sb-ink-2); font-weight: 600; overflow-wrap: anywhere; }',
    '.gb-krejt { margin: 12px 0 0; padding: 12px; max-height: 320px; overflow: auto; border-radius: 12px; background: var(--sb-sunken); color: var(--sb-ink-2); font: 400 11.5px/1.55 "JetBrains Mono", monospace; white-space: pre-wrap; overflow-wrap: anywhere; user-select: text; -webkit-user-select: text; }',
    '.gb-butonat { display: flex; flex-wrap: wrap; gap: 8px; margin: 14px 0 0; }',
    '.gb-butonat button, .gb-fund button { min-height: 44px; padding: 0 15px; border: 0; border-radius: 13px; background: var(--sb-surface-2); color: var(--sb-accent-text); font: 700 14px Onest, system-ui, sans-serif; cursor: pointer; }',
    '.gb-butonat button.gb-po, .gb-fund button.gb-po { background: var(--sb-exp-tint); color: var(--sb-exp-ink); }',
    '.gb-fund { text-align: center; padding: 4px 0 12px; }',
    '.gb-bosh { padding: 18px 6px; text-align: center; font-size: 14px; color: var(--sb-ink-4); }'
  ].join('\n');
  document.head.appendChild(stili);
  function el(tag, klasa, tekst) { var e = document.createElement(tag); if (klasa) e.className = klasa; if (tekst !== undefined) e.textContent = tekst; return e; }
  function njofto(uDergua) {
    if (!document.body) return;
    var s = document.getElementById('gbShirit'); if (s) s.remove();
    s = el('div'); s.id = 'gbShirit'; s.setAttribute('role', 'alert');
    var t = el('div'); t.appendChild(el('b', '', 'Diçka s\'shkoi mirë'));
    t.appendChild(el('span', '', uDergua ? 'Raporti u dërgua te ne. Do ta rregullojmë së shpejti.' : 'Raporti dërgohet vetë sapo të ketë internet. Do ta rregullojmë së shpejti.'));
    var b = el('button', '', 'Vazhdo'); b.type = 'button'; b.addEventListener('click', function () { s.remove(); });
    s.appendChild(t); s.appendChild(b); document.body.appendChild(s);
    setTimeout(function () { s.remove(); }, 15000);
  }

  // ---------- Administratori ----------
  var EMRAT = { android: 'Aplikacioni i telefonit', ora: 'Aplikacioni i orës', 'web-tel': 'stoku.site në telefon', 'web-pc': 'stoku.site në kompjuter' };
  var lista = [], lexuarSe = 0, dukeLexuar = null, degjuesit = [];
  function admin() { var EK = window.StokuEkipa, u = null; try { u = cloud() && cloud().perdoruesiAktual ? cloud().perdoruesiAktual() : null; } catch (e) { /* ok */ } return !!(u && u.uid && EK && EK.eshteUidAdmin && EK.eshteUidAdmin(u.uid)); }
  function tregoju() { degjuesit.forEach(function (f) { try { f(lista); } catch (e) { /* ok */ } }); }
  async function thirr(rruga, trupi) {
    var tk = await token(); if (!tk) return null;
    try { var r = await fetch(SERVERI + rruga, { method: trupi ? 'POST' : 'GET', headers: Object.assign({ Authorization: 'Bearer ' + tk }, trupi ? { 'Content-Type': 'application/json' } : {}), body: trupi ? JSON.stringify(trupi) : undefined }); var j = await r.json(); return r.ok && j && j.ok ? j : null; } catch (e) { return null; }
  }
  // Lexohet kur hyn administratori, kur hapen Cilësimet ose vjen njoftimi (jo më shpesh se çdo 30 s, përveç me `detyro`)
  function rifresko(detyro) {
    if (!ndezur()) return Promise.resolve(lista);
    if (!admin()) { if (lista.length) { lista = []; tregoju(); } lexuarSe = 0; return Promise.resolve(lista); }
    if (dukeLexuar) return dukeLexuar;
    if (!detyro && Date.now() - lexuarSe < 30000) return Promise.resolve(lista);
    dukeLexuar = thirr('/gabimet').then(function (j) {
      dukeLexuar = null;
      if (j && Array.isArray(j.gabimet) && admin()) { lexuarSe = Date.now(); lista = j.gabimet.filter(function (g) { return g && g.id; }); tregoju(); }
      return lista;
    });
    return dukeLexuar;
  }
  async function fshi(trupi) {
    var j = await thirr('/gabimet/fshi', trupi);
    if (!j) return false;
    lista = trupi.krejt && !j.mbeten ? [] : lista.filter(function (g) { return trupi.krejt ? true : g.id !== trupi.id; });
    tregoju(); if (j.mbeten) rifresko(true);
    return true;
  }
  function dataOra(ms) { var d = new Date(Number(ms) || 0), z = function (n) { return String(n).padStart(2, '0'); }; return z(d.getDate()) + '.' + z(d.getMonth() + 1) + '.' + d.getFullYear() + ' ' + z(d.getHours()) + ':' + z(d.getMinutes()); }
  function kush(g) { return (g.kush || []).map(function (k) { return k.emri || T('Pa llogari'); }).join(', '); }
  function fushat(g) {
    return [['Ku', T(EMRAT[g.ku] || g.ku)], ['Versioni', g.v || '?'], ['Pajisja', g.pajisja || '?'], ['Sistemi', g.sistemi || '?'], ['Sa herë', String(g.n || 1)], ['Kush', kush(g) || T('Pa llogari')], ['Hera e parë', dataOra(g.pare)], ['Hera e fundit', dataOra(g.fundit)]];
  }
  function perKopjim(g) { return fushat(g).map(function (f) { return T(f[0]) + ': ' + f[1]; }).join('\n') + '\n\n' + g.teksti; }
  async function kopjo(t) {
    try { await navigator.clipboard.writeText(t); return true; } catch (e) { /* mënyra e vjetër */ }
    var a = el('textarea'); a.value = t; a.style.position = 'fixed'; a.style.opacity = '0'; document.body.appendChild(a); a.select();
    var ok = false; try { ok = document.execCommand('copy'); } catch (e) { /* ok */ } a.remove(); return ok;
  }
  // Butoni që pyet para se të fshijë: prekja e parë e ndryshon tekstin, e dyta e bën
  function butoniMePyetje(teksti, pyetja, veprimi) {
    var b = el('button', '', teksti), ora; b.type = 'button';
    function kthe() { b.classList.remove('gb-po'); b.textContent = teksti; b.disabled = false; }
    b.addEventListener('click', async function () {
      if (!b.classList.contains('gb-po')) { b.classList.add('gb-po'); b.textContent = pyetja; ora = setTimeout(kthe, 5000); return; }
      clearTimeout(ora); b.disabled = true; b.textContent = 'Duke fshirë…';
      if (!await veprimi()) { b.disabled = false; b.textContent = 'S\'u fshi. Provo përsëri.'; ora = setTimeout(kthe, 4000); }
    });
    return b;
  }
  var hapur = {};
  function vizato(kont) {
    kont.textContent = '';
    if (!lista.length) { kont.appendChild(el('div', 'gb-bosh', 'Asnjë gabim.')); return; }
    lista.forEach(function (g) {
      var k = el('div', 'gb-karta'), ti = el('div', 'gb-titull', g.titulli || String(g.teksti || '').split('\n')[0]); ti.setAttribute('data-pa-perkthim', '');
      k.setAttribute('data-gabimi', g.id); k.appendChild(ti);
      var dl = el('dl', 'gb-fushat');
      fushat(g).forEach(function (f) { dl.appendChild(el('dt', '', f[0])); var dd = el('dd', '', f[1]); if (f[0] !== 'Pajisja') dd.setAttribute('data-pa-perkthim', ''); dl.appendChild(dd); });
      k.appendChild(dl);
      var pre = el('div', 'gb-krejt', g.teksti); pre.setAttribute('data-pa-perkthim', ''); pre.hidden = !hapur[g.id]; pre.tabIndex = 0; k.appendChild(pre);
      var bb = el('div', 'gb-butonat'), sh = el('button', '', hapur[g.id] ? 'Mbylle' : 'Shihe krejt'), ko = el('button', '', 'Kopjo');
      sh.type = ko.type = 'button';
      sh.addEventListener('click', function () { hapur[g.id] = !hapur[g.id]; pre.hidden = !hapur[g.id]; sh.textContent = hapur[g.id] ? 'Mbylle' : 'Shihe krejt'; });
      ko.addEventListener('click', async function () { ko.textContent = await kopjo(perKopjim(g)) ? 'U kopjua' : 'S\'u kopjua'; setTimeout(function () { ko.textContent = 'Kopjo'; }, 2000); });
      bb.appendChild(sh); bb.appendChild(ko);
      bb.appendChild(butoniMePyetje('U rregullua', 'Po, fshije', function () { return fshi({ id: g.id }); }));
      k.appendChild(bb); kont.appendChild(k);
    });
    if (lista.length > 1) { var f = el('div', 'gb-fund'); f.appendChild(butoniMePyetje('Fshiji të gjitha', 'Po, fshiji të gjitha', function () { return fshi({ krejt: true }); })); kont.appendChild(f); }
  }
  window.addEventListener('stoku-auth-ndryshoi', function () { setTimeout(function () { rifresko(true); }, 0); dergo(); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && admin() && Date.now() - lexuarSe > 600000) rifresko(); });
  // Njoftimi "Gabim i ri" hap "#gabimet": hiqet nga adresa që në fillim, aplikacioni e hap faqen kur është gati
  var ngaNjoftimi = location.hash === '#gabimet';
  if (ngaNjoftimi) { try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) { /* ok */ } }

  window.StokuGabimet = {
    raporto: raporto, dergo: dergo, rifresko: rifresko, vizato: vizato, lista: function () { return lista; },
    kurNdryshon: function (f) { degjuesit.push(f); f(lista); },
    statusi: function () { return lista.length === 1 ? '1 gabim' : lista.length + ' gabime'; },
    // Hap faqen Cilësimet → Gabimet nga njoftimi (pasi të lexohet lista dhe të jetë hapur porta)
    nisHapjen: function (hap) {
      function provo() {
        var po = function () { rifresko(true).then(function (l) { if (l.length) hap(); }); };
        if (window.StokuPorta && window.StokuPorta.eHapur()) window.addEventListener('stoku-porta-hapur', po, { once: true }); else po();
      }
      if (ngaNjoftimi) { ngaNjoftimi = false; if (admin()) provo(); else window.addEventListener('stoku-auth-ndryshoi', function () { setTimeout(provo, 0); }, { once: true }); }
      if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', function (ev) { if (ev.data && ev.data.lloji === 'hap-gabimet') provo(); });
    }
  };
})();
