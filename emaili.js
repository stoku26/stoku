/* v377 (pronari: "komplet e migrojm ne email"): emaili i llogarisë. Emri i përdoruesit mbetet identiteti (Firebase: emri@stoku-app.local);
 * emaili i vërtetë ruhet vetëm te serveri (stoku-push, /email/*), konfirmohet me kod 6-shifror dhe shërben për hyrje dhe për
 * fjalëkalimin e harruar. Këtu: thirrjet, dritarja "Shto emailin" / "Konfirmo emailin" dhe rreshti "Emaili" te Cilësimet → Llogaria
 * ([data-emaili]). Llogarisë "googletest" serveri s'ia kërkon (duhet: false). */
(function () {
  'use strict';
  var SERVERI = 'https://stoku-push.mendurb.workers.dev';
  var KEY_VONE = 'stoku:email:me-vone';  // { uid, t }: "Më vonë" → pyetet sërish pas 24 orësh
  var KEY_IRI = 'stoku:email:i-ri';      // emaili i shkruar te "Krijo llogari", derisa t'i dërgohet serverit
  var gj = null, gjUid = '', dukeLexuar = null, uPyet = '';
  function lexo(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function shkruaj(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* ok */ } }
  function cloud() { return window.__stokuCloud; }
  function perdoruesi() { var c = cloud(); return c && c.perdoruesiAktual ? c.perdoruesiAktual() : null; }
  function gjuha() { return window.StokuGjuha && window.StokuGjuha.gjuha ? window.StokuGjuha.gjuha() : 'sq'; }
  function iVlefshem(e) { return /^[^\s@<>"',;:()[\]\\]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,24}$/i.test(e) && e.length <= 120 && !/@stoku-app\.local$/i.test(e); }
  async function thirr(rruga, trupi, meToken) {
    var h = { 'Content-Type': 'application/json' };
    if (meToken) {
      var tk = null;
      try { tk = cloud() && cloud().token ? await cloud().token() : null; } catch (e) { /* ok */ }
      if (!tk) return { ok: false, arsye: 'pa-hyrje' };
      h.Authorization = 'Bearer ' + tk;
    }
    var r, j = null;
    try { r = await fetch(SERVERI + rruga, { method: 'POST', headers: h, body: JSON.stringify(trupi || {}) }); } catch (e) { return { ok: false, arsye: 'rrjeti' }; }
    try { j = await r.json(); } catch (e) { /* bosh */ }
    return j && typeof j === 'object' ? j : { ok: false, arsye: 'serveri' };
  }
  function teksti(j) {
    switch (j.arsye) {
      case 'email': return 'Emaili s\'është i saktë. Shembull: emri@gmail.com';
      case 'zene': return 'Ky email përdoret nga një llogari tjetër.';
      case 'kodi': return 'Kodi s\'është i saktë.' + (j.mbetur ? ' Të ' + (j.mbetur === 1 ? 'ka mbetur 1 provë.' : 'kanë mbetur ' + j.mbetur + ' prova.') : '');
      case 'skadoi': return 'Kodi ka skaduar (vlen 30 minuta). Kërko kod të ri.';
      case 'shume-prova': return 'Shumë prova të gabuara. Provo përsëri pas 30 minutash.';
      case 'prit': return 'Prit ' + (j.prit || 45) + ' sekonda para se të kërkosh kod tjetër.';
      case 'shume-emaila': return 'U dërguan shumë kode sot. Provo përsëri nesër.';
      case 'dergimi': return 'Emaili s\'u dërgua. Provo përsëri pas pak.';
      case 'rrjeti': return 'S\'ka lidhje me serverin. Kontrollo internetin dhe provo përsëri.';
      case 'ka-email': return 'Kjo llogari e ka emailin e vet të konfirmuar. Atë e ndryshon vetëm vetë personi.';
      default: return 'Diçka shkoi keq te serveri. Provo përsëri pas pak.';
    }
  }
  // Hyrja me email → { ok, emri } ose { ok: false, kodi } (kodet si të Firebase-it, për të njëjtat mesazhe)
  async function hyr(email, fjalekalimi) {
    var j = await thirr('/email/hyr', { email: String(email).trim(), fjalekalimi: fjalekalimi });
    if (j.ok && j.emri) return { ok: true, emri: j.emri };
    return { ok: false, kodi: { gabim: 'auth/invalid-credential', 'shume-prova': 'auth/too-many-requests', rrjeti: 'auth/network-request-failed' }[j.arsye] || 'auth/internal-error' };
  }

  // ---------- Dritarja ----------
  var stili = document.createElement('style');
  stili.textContent = [
    '#emDlg { position: fixed; top: 0; right: 0; bottom: 0; left: 0; z-index: 9000; display: none; align-items: center; justify-content: center; padding: 18px; background: rgba(8,9,12,.62); }',
    '#emDlg.hapur { display: flex; }',
    '#emDlg .em-k { box-sizing: border-box; width: 100%; max-width: 420px; max-height: 100%; overflow-y: auto; padding: 26px 24px 20px; border-radius: 22px; background: var(--sb-surface, #fff); color: var(--sb-ink, #14161b); box-shadow: 0 30px 90px rgba(0,0,0,.4); font-family: inherit; }',
    '#emDlg .em-ik { display: flex; align-items: center; justify-content: center; width: 52px; height: 52px; margin: 0 auto 14px; border-radius: 16px; background: var(--sb-accent-tint, #eef); color: var(--sb-accent-text, #1f5fc4); }',
    '#emDlg h2 { margin: 0 0 8px; font-size: 20px; line-height: 1.25; font-weight: 700; letter-spacing: -.02em; text-align: center; }',
    '#emDlg p { margin: 0 0 18px; font-size: 14px; line-height: 1.5; text-align: center; color: var(--sb-ink-3, #5b5e66); overflow-wrap: anywhere; }',
    '#emDlg input { box-sizing: border-box; width: 100%; height: 52px; margin: 0; padding: 0 16px; border: 0; border-radius: 14px; background: var(--sb-surface-2, #f3f2ef); color: var(--sb-ink, #14161b); font: inherit; font-size: 16px; box-shadow: inset 0 0 0 1px var(--sb-line, #ddd); }',
    '#emDlg input:focus { outline: none; box-shadow: inset 0 0 0 2px var(--sb-accent, #1f5fc4); }',
    '#emDlg input.em-kodi { font-size: 24px; letter-spacing: .35em; text-align: center; font-variant-numeric: tabular-nums; }',
    '#emDlg .em-gabim { min-height: 18px; margin: 8px 2px; font-size: 13px; line-height: 1.4; font-weight: 600; color: var(--sb-exp, #c0392b); }',
    '#emDlg .em-btn { display: block; width: 100%; height: 50px; border: 0; border-radius: 14px; background: var(--primar, #1f5fc4); color: #fff; font: inherit; font-size: 15.5px; font-weight: 700; cursor: pointer; }',
    '#emDlg .em-btn:disabled { opacity: .6; cursor: default; }',
    '#emDlg .em-lidhjet { display: flex; flex-wrap: wrap; justify-content: center; gap: 4px 18px; margin-top: 10px; }',
    '#emDlg .em-l { min-height: 40px; padding: 0 6px; border: 0; background: none; color: var(--sb-accent-text, #1f5fc4); font: inherit; font-size: 14px; font-weight: 600; cursor: pointer; }',
    '#emDlg [hidden] { display: none; }',
    '#emDlg p span:last-child { display: block; } #emDlg p span:first-child { display: inline; }',
    '[data-emaili] .em-rr .btn { width: auto; white-space: nowrap; }',
    // Pika e kuqe (pronari: "mos me ju hek pika e kuqe deri sa ta verifikojn"): Cilësimet → Llogaria → rreshti i emailit
    '.em-pike { display: none; position: absolute; z-index: 2; box-sizing: content-box; width: 10px; height: 10px; border-radius: 50%; background: #e5342b; pointer-events: none; }',
    'html.em-pa .em-pike { display: block; }',
    '.em-me-pike { position: relative; } .em-me-pike > .em-pike { right: 38px; top: 50%; margin-top: -5px; }',
    '#tabet .em-me-pike > .em-pike { right: 6px; top: -1px; margin: 0; box-shadow: 0 0 0 2px var(--sb-surface, #fff); }',
    '.sbp .em-me-pike > .em-pike { right: 12px; }',
    '#opsProfil.em-me-pike > .em-pike { right: auto; left: 58px; top: 15px; margin: 0; box-shadow: 0 0 0 2px var(--sb-surface, #fff); }',
    '[data-emaili] .em-t b .em-pike { position: static; display: inline-block; margin-left: 7px; vertical-align: 1px; }',
    '[data-emaili] .em-rr { display: flex; align-items: center; flex-wrap: wrap; gap: 10px 12px; }',
    '[data-emaili] .em-t { flex: 1 1 170px; min-width: 0; }',
    '[data-emaili] .em-t b { display: block; font-size: 15px; font-weight: 700; color: var(--sb-ink); }',
    '[data-emaili] .em-t span { display: block; margin-top: 2px; font-size: 13px; line-height: 1.4; color: var(--sb-muted); overflow-wrap: anywhere; }',
    '[data-emaili] .em-t span.po { color: var(--sb-ok); } [data-emaili] .em-t span.jo { color: var(--sb-near); font-weight: 600; }'
  ].join('\n');
  document.head.appendChild(stili);
  var dlg = document.createElement('div');
  dlg.id = 'emDlg'; dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true'); dlg.setAttribute('aria-labelledby', 'emTitulli');
  dlg.innerHTML = '<form class="em-k" novalidate><div class="em-ik" aria-hidden="true"><svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"></rect><path d="M3.5 7.5 12 13l8.5-5.5"></path></svg></div>' +
    '<h2 id="emTitulli"></h2><p id="emTeksti"></p>' +
    '<input id="emEmail" type="email" inputmode="email" autocomplete="email" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="120" enterkeyhint="send" placeholder="Emaili yt" aria-label="Emaili">' +
    '<input id="emKodi" class="em-kodi" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" enterkeyhint="done" placeholder="••••••" aria-label="Kodi 6-shifror">' +
    '<div class="em-gabim" id="emGabim" role="alert"></div><button class="em-btn" id="emDergo" type="submit"></button>' +
    '<div class="em-lidhjet"><button class="em-l" id="emSerish" type="button">Dërgo kod të ri</button><button class="em-l" id="emTjeter" type="button">Ndrysho emailin</button><button class="em-l" id="emMbyll" type="button"></button></div></form>';
  document.body.appendChild(dlg);
  function $(id) { return document.getElementById(id); }
  var d = { hapi: 'email', email: '', vete: false, duke: false, admin: null };
  function hapi(h, gabimi) {
    d.hapi = h;
    var e = h === 'email', k = h === 'kodi';
    $('emEmail').hidden = !e; $('emKodi').hidden = !k; $('emDergo').hidden = false;
    $('emSerish').hidden = $('emTjeter').hidden = !k;
    $('emTitulli').textContent = d.admin ? 'Emaili i llogarisë' : k ? 'Konfirmo emailin' : gj && gj.verifikuar ? 'Ndrysho emailin' : 'Shto emailin';
    var t = $('emTeksti'); t.textContent = '';
    if (d.admin) t.textContent = 'Shkruaj emailin e këtij personi. Me të e ndryshon fjalëkalimin vetë, nga "Ke harruar fjalëkalimin?".';
    else if (k) {
      t.appendChild(document.createElement('span')).textContent = 'E dërguam një kod 6-shifror te';
      t.appendChild(document.createTextNode(' '));
      var b = t.appendChild(document.createElement('b')); b.setAttribute('data-pa-perkthim', ''); b.textContent = d.email;
      t.appendChild(document.createTextNode(' '));
      t.appendChild(document.createElement('span')).textContent = 'Shiko edhe te Spam.';
    } else t.textContent = 'Me email hyn në llogari dhe e kthen fjalëkalimin nëse e harron. Emri i përdoruesit mbetet i njëjti.';
    $('emDergo').textContent = d.admin ? 'Ruaj' : k ? 'Konfirmo' : 'Dërgo kodin';
    $('emMbyll').textContent = d.vete ? 'Më vonë' : 'Mbyll';
    $('emEmail').placeholder = d.admin ? 'Emaili' : 'Emaili yt';
    $('emGabim').textContent = gabimi || '';
    setTimeout(function () { if (dlg.classList.contains('hapur')) (k ? $('emKodi') : $('emEmail')).focus(); }, 60);
  }
  function zene(po) { d.duke = po; $('emDergo').disabled = $('emSerish').disabled = po; }
  function hap(o) {
    o = o || {};
    d.vete = !!o.vete; d.admin = o.admin || null; d.email = o.email || '';
    $('emEmail').value = d.email; $('emKodi').value = '';
    dlg.classList.add('hapur');
    hapi(o.hapi || 'email', o.gabim);
  }
  function mbyll() {
    if (d.vete) { var u = perdoruesi(); if (u) shkruaj(KEY_VONE, JSON.stringify({ uid: u.uid, t: Date.now() })); }
    dlg.classList.remove('hapur');
  }
  function lajmero(t) { if (window.StokuEmaili.toast) window.StokuEmaili.toast(t); }
  function vendosGjendjen(j) { gj = { email: j.email || '', verifikuar: !!j.verifikuar, duhet: j.duhet === undefined ? (gj ? gj.duhet : true) : !!j.duhet }; vizato(); }
  async function dergoKodin() {
    zene(true);
    var j = await thirr('/email/vendos', { email: d.email, gjuha: gjuha() }, true);
    zene(false);
    if (j.ok && j.verifikuar) { vendosGjendjen(j); dlg.classList.remove('hapur'); lajmero('Emaili është i konfirmuar.'); return; }
    if (j.ok || j.arsye === 'prit' || j.arsye === 'shume-prova') {
      if (!(gj && gj.verifikuar)) vendosGjendjen({ email: j.email || d.email, verifikuar: false });
      hapi('kodi', j.ok ? '' : teksti(j));
      return;
    }
    hapi('email', teksti(j));
  }
  dlg.querySelector('form').addEventListener('submit', async function (ev) {
    ev.preventDefault();
    if (d.duke) return;
    $('emGabim').textContent = '';
    if (d.hapi === 'email') {
      var e = $('emEmail').value.trim().toLowerCase();
      if (!iVlefshem(e)) { $('emGabim').textContent = e ? teksti({ arsye: 'email' }) : 'Shkruaj emailin.'; $('emEmail').focus(); return; }
      d.email = e;
      if (d.admin) {
        zene(true);
        var r = await thirr('/email/admin', { uid: d.admin, email: e }, true);
        zene(false);
        if (!r.ok) { $('emGabim').textContent = teksti(r); return; }
        dlg.classList.remove('hapur'); lajmero('Emaili u ruajt.');
        return;
      }
      dergoKodin();
      return;
    }
    var k = $('emKodi').value.trim();
    if (!/^\d{6}$/.test(k)) { $('emGabim').textContent = 'Shkruaj kodin 6-shifror.'; $('emKodi').focus(); return; }
    zene(true);
    var j = await thirr('/email/verifiko', { kodi: k }, true);
    zene(false);
    if (!j.ok) { $('emGabim').textContent = teksti(j); $('emKodi').select(); return; }
    vendosGjendjen(j);
    dlg.classList.remove('hapur'); shkruaj(KEY_VONE, null);
    lajmero('Emaili u konfirmua. Tani mund të hysh edhe me email.');
  });
  $('emKodi').addEventListener('input', function () { var v = this.value.replace(/\D/g, '').slice(0, 6); if (v !== this.value) this.value = v; });
  $('emSerish').addEventListener('click', function () { if (!d.duke) dergoKodin(); });
  $('emTjeter').addEventListener('click', function () { if (!d.duke) hapi('email'); });
  $('emMbyll').addEventListener('click', mbyll);
  // Tastet s'duhet t'i marrë faqja poshtë (shkurtoret e kompjuterit)
  window.addEventListener('keydown', function (ev) {
    if (!dlg.classList.contains('hapur')) return;
    if (ev.key === 'Escape') { ev.preventDefault(); ev.stopImmediatePropagation(); mbyll(); return; }
    if (!dlg.contains(ev.target)) { ev.stopImmediatePropagation(); if (ev.key === 'Tab') { ev.preventDefault(); $('emDergo').focus(); } }
  }, true);
  dlg.addEventListener('keydown', function (ev) { ev.stopPropagation(); });

  // ---------- Rreshti te Cilësimet → Llogaria ----------
  function pikat() {
    var pa = !!(perdoruesi() && gj && gj.duhet && !gj.verifikuar);
    if (!document.querySelector('.em-me-pike')) ['#tabet #btnOpsione .tab-ikona', '#opsProfil', '#tabLlogaria', '.anesore-fund #btnOpsione', '#opsSkeda [data-faqe="llogaria"]'].forEach(function (s) {
      var e = document.querySelector(s); if (!e) return;
      e.classList.add('em-me-pike');
      var p = e.appendChild(document.createElement('span')); p.className = 'em-pike'; p.setAttribute('aria-hidden', 'true');
    });
    document.documentElement.classList.toggle('em-pa', pa);
  }
  function vizato() {
    pikat();
    Array.prototype.forEach.call(document.querySelectorAll('[data-emaili]'), function (c) {
      var u = perdoruesi();
      c.hidden = !u || !gj || !gj.duhet;
      c.textContent = '';
      if (c.hidden) return;
      var rr = c.appendChild(document.createElement('div')); rr.className = 'em-rr';
      var t = rr.appendChild(document.createElement('div')); t.className = 'em-t';
      var bt = t.appendChild(document.createElement('b')); bt.textContent = 'Emaili';
      if (!gj.verifikuar) bt.appendChild(document.createElement('span')).className = 'em-pike';
      if (gj.email) { var a = t.appendChild(document.createElement('span')); a.setAttribute('data-pa-perkthim', ''); a.textContent = gj.email; }
      var s = t.appendChild(document.createElement('span'));
      s.className = gj.verifikuar ? 'po' : 'jo';
      s.textContent = gj.verifikuar ? 'I konfirmuar' : gj.email ? 'Ende pa u konfirmuar' : 'Pa email: nëse e harron fjalëkalimin, s\'mund ta kthesh';
      var b = rr.appendChild(document.createElement('button')); b.type = 'button';
      b.className = document.documentElement.classList.contains('sbp') ? 'btn dyte' : 'btn ops-btn-dyte';
      b.textContent = gj.verifikuar ? 'Ndrysho' : gj.email ? 'Konfirmo' : 'Shto emailin';
      b.addEventListener('click', function () {
        if (gj.email && !gj.verifikuar) { hap({ email: gj.email }); dergoKodin(); } else hap({});
      });
    });
  }
  function portaHapur() { return document.documentElement.classList.contains('porta-hapur'); }
  // Gjendja nga serveri; pastaj, kur emaili mungon ose s'është konfirmuar, dritarja (një herë në 24 orë, "Më vonë")
  async function kontrollo() {
    var u = perdoruesi();
    if (!u) { gj = null; gjUid = ''; vizato(); dlg.classList.remove('hapur'); return; }
    if (portaHapur() || dukeLexuar === u.uid || (gjUid === u.uid && gj)) return;
    dukeLexuar = u.uid;
    var iRi = lexo(KEY_IRI), j;
    if (iRi) {
      shkruaj(KEY_IRI, null);
      // v384: "emri|emaili", vetëm për llogarinë që e hapi (një llogari tjetër në të njëjtën pajisje s'e merr)
      var pj = iRi.split('|');
      if (pj.length === 2) iRi = pj[0] === String(u.email || '').split('@')[0].toLowerCase() ? pj[1] : '';
      if (iVlefshem(iRi)) {
        d.email = iRi; d.vete = true; d.admin = null; uPyet = u.uid;
        gj = { email: iRi, verifikuar: false, duhet: true }; gjUid = u.uid; dukeLexuar = null;
        hap({ vete: true, email: iRi, hapi: 'kodi' });
        dergoKodin();
        return;
      }
    }
    j = await thirr('/email/gjendja', {}, true);
    dukeLexuar = null;
    var tani = perdoruesi();
    if (!j.ok || j.duhet === undefined || !tani || tani.uid !== u.uid) return; // pa internet ose serveri i vjetër: asgjë
    gjUid = u.uid; vendosGjendjen(j);
    if (gj.verifikuar || !gj.duhet || uPyet === u.uid) return;
    var v = null; try { v = JSON.parse(lexo(KEY_VONE) || 'null'); } catch (e) { /* ok */ }
    if (v && v.uid === u.uid && Date.now() - v.t < 24 * 3600000) return;
    uPyet = u.uid;
    setTimeout(function () { var x = perdoruesi(); if (x && x.uid === u.uid && gj && !gj.verifikuar && !portaHapur() && !dlg.classList.contains('hapur')) hap({ vete: true, email: gj.email }); }, 2500);
  }
  window.addEventListener('stoku-auth-ndryshoi', function () { setTimeout(kontrollo, 300); });
  window.addEventListener('stoku-porta-hapur', function () { setTimeout(kontrollo, 300); });
  window.addEventListener('online', function () { setTimeout(kontrollo, 1500); });
  window.StokuEmaili = {
    hyr: hyr, iVlefshem: iVlefshem, thirr: thirr, teksti: teksti, vizato: vizato,
    pasRegjistrimit: function (email, emri) { shkruaj(KEY_IRI, String(emri || '').trim().toLowerCase() + '|' + String(email).trim().toLowerCase()); },
    hapAdmin: async function (uid) {
      var j = await thirr('/email/admin', { uid: uid }, true);
      if (!j.ok) { lajmero(teksti(j)); return; }
      hap({ admin: uid, email: j.email, gabim: j.verifikuar ? teksti({ arsye: 'ka-email' }) : '' });
    }
  };
})();
