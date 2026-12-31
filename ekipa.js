/*
 * Grupi — pjesa e përbashkët e telefonit (index.html) dhe kompjuterit (pc.html) për tabin "Grupi".
 *
 * Çfarë ka brenda:
 *  1. krijoCloud(fs, db, auth, platforma) — leximet/shkrimet në Firestore për grupin (v164: GRUPET):
 *       grupet/{g}                     → { emri, pronarUid, pronarEmri, krijuarSe } — secili grup është një grup më vete;
 *                                        anëtarët e një grupi s'shohin asgjë nga grupet e tjera
 *       grupet/{g}/anetaret/{uid}      → anëtarët + prania (roli 'pronar'|'anetar', aktivSe, online, platforma; sasiaShpejte
 *                                        s'përdoret më që nga v240: leja +/- është te lejet.js, "stokuPlusMinus")
 *       grupet/{g}/afatet/{uid}        → përmbledhja e afateve të secilit (vetëm afatet, jo stoku) — kolegët
 *                                        lexojnë këtë, jo dyqanin e plotë (dyqane/{uid} mbetet vetëm i pronarit)
 *       grupet/{g}/feed, grupet/{g}/push → aktiviteti, pajisjet për njoftimet push
 *       ftesat/{g}_{emri}              → ftesa e pronarit të grupit për një emër përdoruesi; i ftuari e pranon (ose jo)
 *       perdoruesit/{uid}.grupi        → treguesi i grupit (qasjen e jep vetëm anëtarësia te grupet/{g}/anetaret)
 *       perdoruesit/{uid}/njoftimet    → njoftimet personale (me `grupi`: vetëm brenda të njëjtit grup)
 *     Grupi i vjetër (ekipa_anetaret, ekipa_feed…) kalon te grupi "ekipa": administratori e krijon dhe i
 *     kopjon historikun; anëtarët e pranuar më parë hyjnë vetë.
 *     Dyqani i secilit (dyqane/{uid}) mbetet i PRONARIT: askush tjetër s'shkruan aty. Kur një koleg e heq nga
 *     rafti një afat të skaduar të dikujt tjetër, i dërgon pronarit një njoftim; aplikacioni i pronarit e zbaton
 *     vetë (vetëm nëse afati ka skaduar vërtet dhe s'është ndryshuar pas heqjes).
 *     Aktiviteti dhe njoftimet kalojnë nga një radhë lokale (localStorage): pa internet s'humbin, dërgohen
 *     sapo të ketë lidhje — edhe nëse aplikacioni mbyllet ndërkohë.
 *     Anëtarësia: një llogari e re s'sheh askënd derisa të krijojë grupin e vet ose të pranojë një ftesë.
 *  2. Funksione të pastra (pa DOM, testohen me node): koha relative, prania, mbivendosja e heqjeve,
 *     kalendari, statistikat, teksti i aktivitetit.
 *  3. krijoKontrollues(o) — mban gjendjen e grupit (anëtarët, afatet e secilit, aktivitetin,
 *     njoftimet) dhe dëgjuesit; faqja (telefon/PC) vetëm e vizaton kur thirret o.ndryshoi(…).
 */
(function (root) {
  'use strict';

  var ONLINE_MS = 4 * 60 * 1000;   // pa shenjë jete më shumë se kaq → s'numërohet më "online"
  var RRAHJA_MS = 90 * 1000;       // sa shpesh aplikacioni i hapur thotë "jam këtu"
  // v302: administratori njihet nga uid-ja e llogarisë (e përhershme), jo nga emri i përdoruesit (që mund të ndryshohet).
  // Pasqyron eshteAdmin() te rregullat e Firestore-it dhe ADMIN_UID te Worker-at e Android-i (Lejet.kt).
  var ADMIN_UID = 'USfaW6Lbm3dbxEF95aKMKadIaok1';
  // v309: emrat e përdoruesve (si te regjistrimi): 3 deri 40 shkronja të vogla, numra, _ . -
  var EMRI_I_VLEFSHEM = /^[a-z0-9_.-]{3,40}$/;
  // v309: emrat e vjetër të njohur me siguri (para ruajtjes së emrave): i zë administratori për pronarin e tyre
  var EMRAT_E_VJETER = [{ emri: 'mendurberisha', uid: ADMIN_UID }];
  // Testet (teste/fs-server.js) mund ta caktojnë uid-në e administratorit të provës. Kjo ndikon vetëm pamjen në këtë
  // shfletues: lejet e vërteta i vendosin rregullat e Firestore-it, që e njohin vetëm ADMIN_UID.
  function eshteUidAdmin(u) {
    if (!u) return false;
    if (u === ADMIN_UID) return true;
    try { return !!(root.__stokuProve && root.__stokuProve.adminUid && root.__stokuProve.adminUid === u); } catch (e) { return false; }
  }
  var PERMBLEDHJA_HEQUR_DITE = 40; // të hequrat e kaq ditëve të fundit hyjnë te përmbledhja (statistikat e muajit)
  var PERMBLEDHJA_MAKS = 700 * 1024; // larg kufirit 1 MB të një dokumenti
  var RADHA_MAKS = 200;
  // Njoftimet push të Grupit (worker/stoku-push.js te Cloudflare). Çelësi publik VAPID: çifti i tij privat është
  // vetëm te Worker-i (VAPID_PRIVATE). Pa Worker-in (ose pa leje për njoftime) punohet si më parë.
  var PUSH_URL = 'https://stoku-push.mendurb.workers.dev';
  var PUSH_VAPID = 'BJ_OXYJsYC00MdMvM1z5WICalHw1CVDrDqNdIxi6zXLd7xIDXlxxCvi7qT9mA-o00zT5PRWGkI50UMMImh5DNyc';
  var KEY_PUSH = 'stoku:push:pajisja';      // { uid, id, endpoint, koha } — kjo pajisje është regjistruar
  var KEY_PUSH_SERVER = 'stoku:push:server'; // koha e përgjigjes së fundit të mirë nga Worker-i
  var KEY_PUSH_VERSIONI = 'stoku:push:versioni'; // versioni i Worker-it (161+: dërgon edhe njoftimet personale të grupit)
  var MUAJT = ['Janar', 'Shkurt', 'Mars', 'Prill', 'Maj', 'Qershor', 'Korrik', 'Gusht', 'Shtator', 'Tetor', 'Nëntor', 'Dhjetor'];
  var DITET_SHKURT = ['Hën', 'Mar', 'Mër', 'Enj', 'Pre', 'Sht', 'Die'];

  function MKM() { // marketet.js (emrat e marketeve te afatet)
    if (root.StokuMarketet) return root.StokuMarketet;
    if (typeof module !== 'undefined' && module.exports && typeof require === 'function') return require('./marketet.js');
    return null;
  }
  function AF() {
    if (root.StokuAfatet) return root.StokuAfatet;
    if (typeof module !== 'undefined' && module.exports && typeof require === 'function') return require('./afatet.js'); // testet me node
    return null;
  }
  function dy(n) { return (n < 10 ? '0' : '') + n; }
  // Kujtesa e produkteve e grupit: dokumenti sipas shifrës së fundit të barkodit (p0..p9), të tjerat te px
  function pjesaEKujteses(b) { var c = String(b).slice(-1); return /[0-9]/.test(c) ? 'p' + c : 'px'; }
  function isoDites(d) { return d.getFullYear() + '-' + dy(d.getMonth() + 1) + '-' + dy(d.getDate()); }
  function emriNgaEmail(email) { return String(email || '').replace(/@stoku-app\.local$/, ''); }

  // ======================================================================================
  // 0. Fotot e profilit: ruhen te Worker-i (Cloudflare KV), jo te Firebase. Indeksi { uid: koha } mbahet edhe
  //    te localStorage që fotot të dalin menjëherë (edhe pa internet, nga cache-i i shfletuesit).
  //    Çdo vend me avatar thërret Fotot.apliko(el, { uid, emri }): ka foto → sfond me foton, përndryshe shkronja.
  // ======================================================================================
  // ======================================================================================
  // 0a. v308: emri i tanishëm i një personi KUDO (ngjarjet, njoftimet, afatet, ftesat, kujtesa, pikat, lejet), sipas uid-së.
  //    Dokumentet e vjetra mbajnë emrin që kishte personi atëherë (p.sh. "mendurberisha" pas ndryshimit në "duli96").
  //    harta = { aktual: { uid: emri i tanishëm }, aliaset: { emri i vjetër (shkronja të vogla): [uid, ...] } }.
  //    - fushë me uid (uid/emri, pronariUid/pronariEmri…): emri i tanishëm i asaj uid-je, kur dihet;
  //    - fushë vetëm me emër (krijuarNga, hequrNga…): vetëm kur ai emër i ka përkitur NJË personi të vetëm (sipas dokumenteve
  //      me uid); po t'i ketë përkitur dy personave (emër i liruar dhe i marrë nga dikush tjetër), mbetet siç është.
  // ======================================================================================
  var CIFTET_E_EMRAVE = [['uid', 'emri'], ['pronariUid', 'pronariEmri'], ['kerkuesUid', 'kerkuesEmri'], ['anetariUid', 'anetariEmri'],
    ['perUid', 'perEmri'], ['ngaUid', 'ngaEmri'], ['nePritjeUid', 'nePritjeNga'], ['pronarUid', 'pronarEmri'], ['uid', 'perdoruesi']];
  var EMRAT_PA_UID = ['krijuarNga', 'hequrNga', 'ftuarNga', 'kontrolluarNga', 'nga'];
  function celesEmrit(e) { return String(e || '').trim().toLowerCase(); }
  // Çiftet (uid, emri) që gjenden në një dokument (për të mësuar emrat e vjetër)
  function ciftetEEmrave(o) {
    var l = [];
    if (!o || typeof o !== 'object') return l;
    CIFTET_E_EMRAVE.forEach(function (c) {
      if (typeof o[c[0]] === 'string' && o[c[0]] && typeof o[c[1]] === 'string' && o[c[1]].trim()) l.push({ uid: o[c[0]], emri: o[c[1]].trim() });
    });
    // pikat: krijuarNga = uid, krijuarNgaEmri = emri
    if (typeof o.krijuarNga === 'string' && o.krijuarNga && typeof o.krijuarNgaEmri === 'string' && o.krijuarNgaEmri.trim()) l.push({ uid: o.krijuarNga, emri: o.krijuarNgaEmri.trim() });
    return l;
  }
  function emriAktual(harta, uid, emri) {
    var h = harta || {}, ak = h.aktual || {};
    if (uid && typeof uid === 'string') return ak[uid] || emri;
    if (typeof emri !== 'string' || !emri.trim()) return emri;
    var u = (h.aliaset || {})[celesEmrit(emri)];
    return u && u.length === 1 && ak[u[0]] ? ak[u[0]] : emri;
  }
  // Kopje e dokumentit me emrat e tanishëm (dokumenti origjinal s'preket)
  function meEmratAktuale(o, harta) {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return o;
    var r = null;
    function vendos(k, v) { if (v !== o[k]) { if (!r) r = Object.assign({}, o); r[k] = v; } }
    CIFTET_E_EMRAVE.forEach(function (c) {
      if (typeof o[c[1]] === 'string' && o[c[1]] && typeof o[c[0]] === 'string' && o[c[0]]) vendos(c[1], emriAktual(harta, o[c[0]], o[c[1]]));
    });
    if (typeof o.krijuarNgaEmri === 'string' && typeof o.krijuarNga === 'string' && o.krijuarNga) vendos('krijuarNgaEmri', emriAktual(harta, o.krijuarNga, o.krijuarNgaEmri));
    EMRAT_PA_UID.forEach(function (k) {
      if (k === 'krijuarNga' && typeof o.krijuarNgaEmri === 'string') return; // te pikat është uid
      if (typeof o[k] === 'string' && o[k]) vendos(k, emriAktual(harta, null, o[k]));
      else if (k === 'nga' && Array.isArray(o.nga)) { var l = o.nga.map(function (x) { return emriAktual(harta, null, x); }); if (l.some(function (x, i) { return x !== o.nga[i]; })) vendos('nga', l); }
    });
    if (typeof o.nePritjeNga === 'string' && o.nePritjeNga && !o.nePritjeUid) vendos('nePritjeNga', emriAktual(harta, null, o.nePritjeNga));
    if (typeof o.kerkuesEmri === 'string' && o.kerkuesEmri && !o.kerkuesUid) vendos('kerkuesEmri', emriAktual(harta, null, o.kerkuesEmri));
    if (typeof o.pronarEmri === 'string' && o.pronarEmri && !o.pronarUid) vendos('pronarEmri', emriAktual(harta, null, o.pronarEmri)); // grupet publike
    return r || o;
  }
  // Ruajtja në këtë pajisje: emrat e tanishëm (nga anëtarët, llogaritë, vetja) dhe emrat e vjetër (nga dokumentet me uid)
  var KEY_EMRAT = 'stoku:emrat:v1';
  var Emrat = (function () {
    function lexo() { try { var x = JSON.parse(localStorage.getItem(KEY_EMRAT) || 'null'); return x && typeof x === 'object' ? x : {}; } catch (e) { return {}; } }
    var h = lexo();
    // v384: pa prototip. Me {} një përdorues me emrin "constructor" e rrëzonte faqen e Grupit te të gjithë kolegët (h.aliaset['constructor'] = funksion)
    h.aktual = Object.assign(Object.create(null), h.aktual && typeof h.aktual === 'object' ? h.aktual : {});
    h.aliaset = Object.assign(Object.create(null), h.aliaset && typeof h.aliaset === 'object' ? h.aliaset : {});
    var kohez = null, versioni = 0;
    function ruaj() {
      versioni++;
      clearTimeout(kohez);
      kohez = setTimeout(function () { try { localStorage.setItem(KEY_EMRAT, JSON.stringify(h)); } catch (e) { /* ok */ } }, 300);
    }
    function shtoAlias(uid, emri) {
      var k = celesEmrit(emri);
      if (!k || !uid) return false;
      var l = Array.isArray(h.aliaset[k]) ? h.aliaset[k] : [];
      if (l.indexOf(uid) !== -1) return false;
      h.aliaset[k] = l.concat([uid]).slice(-5);
      return true;
    }
    // lista = [{ uid, emri }] me emrat e TANISHËM
    function vendosAktuale(lista) {
      var ndr = false;
      (lista || []).forEach(function (a) {
        if (!a || typeof a.uid !== 'string' || !a.uid || typeof a.emri !== 'string' || !a.emri.trim() || a.emri === a.uid) return;
        var e = a.emri.trim();
        if (h.aktual[a.uid] !== e) { h.aktual[a.uid] = e; ndr = true; }
        if (shtoAlias(a.uid, e)) ndr = true;
      });
      if (ndr) ruaj();
      return ndr;
    }
    // Mëson çiftet (uid, emri) nga dokumentet (emra të vjetër ose të tanishëm)
    function meso(dokumentet) {
      var ndr = false;
      (dokumentet || []).forEach(function (o) { ciftetEEmrave(o).forEach(function (c) { if (shtoAlias(c.uid, c.emri)) ndr = true; }); });
      if (ndr) ruaj();
      return ndr;
    }
    return {
      vendosAktuale: vendosAktuale, meso: meso,
      emri: function (uid, emri) { return emriAktual(h, uid, emri); },
      perditeso: function (o) { return meEmratAktuale(o, h); },
      perditesoListen: function (l) { meso(l); return (l || []).map(function (o) { return meEmratAktuale(o, h); }); },
      harta: function () { return h; },
      versioni: function () { return versioni; }
    };
  })();

  var KEY_FOTOT = 'stoku:fotot:indeksi', KEY_FOTOT_EMRAT = 'stoku:fotot:emrat', KEY_FOTOT_UID = 'stoku:fotot:uid'; // v384: llogaria e kësaj kopjeje
  var FOTO_MASA = 256, FOTO_CILESIA = 0.82;
  var Fotot = (function () {
    // pa prototip (v384): një përdorues me emrin "constructor" s'përzihet me fushat e objektit
    function iRi(x) { return Object.assign(Object.create(null), x && typeof x === 'object' ? x : {}); }
    function lexo(k) { try { return iRi(JSON.parse(localStorage.getItem(k) || 'null')); } catch (e) { return iRi(); } }
    function shkruaj(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ok */ } }
    var indeksi = lexo(KEY_FOTOT), emrat = lexo(KEY_FOTOT_EMRAT);
    // v384 (privatësia, Worker 178): serverit i kërkohen vetëm fotot e personave që i njeh kjo pajisje (vetja, kolegët, kërkesat dhe ftesat),
    // jo lista e krejt përdoruesve. Kush del në ekran pa u kërkuar ende, shtohet te kërkesa e radhës (ngjarja 'stoku-fotot-panjohur').
    var FOTOT_MAKS_UID = 150, pyetur = null, neEkran = [], panjohurKohez = null;
    function uidetPerServer(vetja) {
      var pa = Object.create(null), l = [];
      [vetja].concat(neEkran, Object.keys(emrat).map(function (k) { return emrat[k]; }).reverse()).forEach(function (u) {
        if (typeof u === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(u) && !pa[u]) { pa[u] = true; l.push(u); }
      });
      return l.slice(0, FOTOT_MAKS_UID);
    }
    function kerkoTePanjohurat() {
      clearTimeout(panjohurKohez);
      panjohurKohez = setTimeout(function () { try { window.dispatchEvent(new Event('stoku-fotot-panjohur')); } catch (e) { /* node */ } }, 800);
    }
    // Përgjigjja e serverit: l = uid-të që u kërkuan; null = krejt (administratori). Përgjigjja e parë e zëvendëson krejt listën e pajisjes
    // (edhe atë globale të versioneve para v384), të tjerat ndryshojnë vetëm ata që u kërkuan: secili kërkohet një herë, pa rreth pa fund.
    function ngaServeri(l, ind) {
      var ri = iRi();
      if (l && pyetur && pyetur !== 'krejt') { ri = iRi(indeksi); l.forEach(function (u) { delete ri[u]; }); }
      Object.keys(ind && typeof ind === 'object' ? ind : {}).forEach(function (u) { ri[u] = ind[u]; });
      if (!l) { pyetur = 'krejt'; clearTimeout(panjohurKohez); }
      else {
        if (!pyetur || pyetur === 'krejt') pyetur = Object.create(null);
        l.forEach(function (u) { pyetur[u] = true; });
        if (neEkran.some(function (u) { return !pyetur[u]; })) kerkoTePanjohurat(); // dolën në ekran ndërsa kërkesa ishte në rrugë
      }
      vendosIndeksin(ri);
    }
    // Llogari tjetër në këtë pajisje: emrat dhe fotot e kolegëve të së parës s'mbeten. Hera e parë pas v383 (s'dihet e kujt është kopja):
    // mbahet, që fotot të mos zhduken pa internet; përgjigjja e parë e serverit e zëvendëson krejt
    var fototEKujt = null; try { fototEKujt = localStorage.getItem(KEY_FOTOT_UID); } catch (e) { /* ok */ }
    function perLlogarine(u) {
      var para = fototEKujt;
      if (!u || para === u) return;
      fototEKujt = u; try { localStorage.setItem(KEY_FOTOT_UID, u); } catch (e) { /* ok */ }
      if (para === null) return;
      pyetur = null; neEkran = []; clearTimeout(panjohurKohez);
      emrat = iRi(); shkruaj(KEY_FOTOT_EMRAT, emrat);
      vendosIndeksin(iRi());
    }
    function uPa(u) {
      if (!u || typeof u !== 'string' || pyetur === 'krejt' || (pyetur && pyetur[u]) || neEkran.indexOf(u) >= 0 || !/^[A-Za-z0-9_-]{1,128}$/.test(u)) return;
      neEkran.unshift(u); if (neEkran.length >= FOTOT_MAKS_UID) neEkran.pop(); // me veten: gjithmonë brenda kufirit
      if (pyetur) kerkoTePanjohurat(); // përndryshe hyn te kërkesa e parë
    }
    Emrat.meso(Object.keys(emrat).map(function (k) { return { uid: emrat[k], emri: k }; })); // v308: emrat e njohur më parë
    function celesEmri(e) { return String(e || '').trim().toLowerCase(); }
    function url(u) { return u && indeksi[u] ? PUSH_URL + '/foto/' + encodeURIComponent(u) + '?v=' + indeksi[u] : ''; }
    function uidPer(kush) {
      if (!kush) return '';
      if (typeof kush === 'string') return emrat[celesEmri(kush)] || '';
      return kush.uid || emrat[celesEmri(kush.emri)] || '';
    }
    function vendos(el) {
      var src = url(el.getAttribute('data-foto-uid') || emrat[celesEmri(el.getAttribute('data-foto-emri'))] || '');
      if (src) { el.style.backgroundImage = 'url("' + src + '")'; el.classList.add('me-foto'); }
      else if (el.classList.contains('me-foto')) { el.style.backgroundImage = ''; el.classList.remove('me-foto'); }
    }
    function apliko(el, kush) {
      if (!el) return el;
      var u = typeof kush === 'string' ? '' : (kush && kush.uid) || '';
      uPa(uidPer(kush));
      el.setAttribute('data-foto-uid', u);
      el.setAttribute('data-foto-emri', typeof kush === 'string' ? kush : (kush && kush.emri) || '');
      vendos(el);
      return el;
    }
    function riapliko() {
      if (typeof document === 'undefined') return;
      Array.prototype.forEach.call(document.querySelectorAll('[data-foto-emri]'), vendos);
    }
    function vendosIndeksin(ind) {
      ind = iRi(ind);
      if (JSON.stringify(ind) === JSON.stringify(indeksi)) return;
      indeksi = ind; shkruaj(KEY_FOTOT, indeksi); riapliko();
      try { window.dispatchEvent(new Event('stoku-fotot-ndryshuan')); } catch (e) { /* node */ }
    }
    function ndryshoNjeren(u, koha) {
      var ind = iRi(indeksi);
      if (koha) ind[u] = koha; else delete ind[u];
      vendosIndeksin(ind);
    }
    function vendosEmrat(lista) {
      Emrat.vendosAktuale(lista); // v308: listat me emrat e tanishëm (anëtarët, vetja)
      var ri = iRi(emrat), ndr = false;
      (lista || []).forEach(function (a) {
        if (!a || !a.uid || !a.emri) return;
        var k = celesEmri(a.emri);
        if (ri[k] !== a.uid) { ri[k] = a.uid; ndr = true; }
      });
      if (!ndr) return;
      emrat = ri; shkruaj(KEY_FOTOT_EMRAT, emrat); riapliko();
    }
    // Fotoja e zgjedhur → katror 256×256 (prerë në mes), JPEG. Kthen Blob.
    function pergatit(skedari) {
      return new Promise(function (ok, gabim) {
        if (!skedari || !/^image\//.test(skedari.type || 'image/')) { gabim(new Error('jo-foto')); return; }
        var img = new Image(), src = URL.createObjectURL(skedari);
        img.onload = function () {
          try {
            var w = img.naturalWidth, h = img.naturalHeight, m = Math.min(w, h);
            if (!m) throw new Error('jo-foto');
            var c = document.createElement('canvas'); c.width = c.height = FOTO_MASA;
            var x = c.getContext('2d');
            x.fillStyle = '#fff'; x.fillRect(0, 0, FOTO_MASA, FOTO_MASA);
            x.imageSmoothingQuality = 'high';
            x.drawImage(img, (w - m) / 2, (h - m) / 2, m, m, 0, 0, FOTO_MASA, FOTO_MASA);
            URL.revokeObjectURL(src);
            c.toBlob(function (b) { if (b) ok(b); else gabim(new Error('jo-foto')); }, 'image/jpeg', FOTO_CILESIA);
          } catch (e) { URL.revokeObjectURL(src); gabim(e); }
        };
        img.onerror = function () { URL.revokeObjectURL(src); gabim(new Error('jo-foto')); };
        img.src = src;
      });
    }
    return { apliko: apliko, riapliko: riapliko, url: url, uidPer: uidPer, kaFoto: function (kush) { return !!url(uidPer(kush)); },
      vendosIndeksin: vendosIndeksin, ndryshoNjeren: ndryshoNjeren, vendosEmrat: vendosEmrat, pergatit: pergatit,
      uidetPerServer: uidetPerServer, ngaServeri: ngaServeri, perLlogarine: perLlogarine };
  })();

  // ======================================================================================
  // 1. Cloud
  // ======================================================================================
  function krijoCloud(fs, db, auth, platforma) {
    function uid() { return auth.currentUser ? auth.currentUser.uid : null; }
    function emri() { return auth.currentUser ? emriNgaEmail(auth.currentUser.email) : ''; }
    function uidOk(u) { return typeof u === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(u); }
    // v302: ftesa në grup, e lidhur me llogarinë e të ftuarit (id {grupi}_{uid}); `perdoruesi` vetëm për t'u shfaqur
    function ftesa(uidP, emriP, emriGrupit) {
      return { gid: grupi, grupiEmri: String(emriGrupit || '').slice(0, 60), perdoruesi: emriP, uid: uidP, ngaUid: uid(), ngaEmri: emri(), koha: Date.now() };
    }
    function gabim(e) { return { ok: false, kodi: e && e.code, arsye: String((e && e.message) || e), leje: eshteLeje(e) }; }
    function eshteLeje(e) { return !!e && (e.code === 'permission-denied' || /permission/i.test(String(e.message || ''))); }
    function pastro(o) { var r = {}; Object.keys(o).forEach(function (k) { if (o[k] !== undefined) r[k] = o[k]; }); return r; }
    function listaNga(s) { var l = []; s.forEach(function (d) { l.push(Object.assign({}, d.data(), { id: d.id })); }); return l; }
    // v320 (pronari: "e fshin komplet ... mos le naj gjurm"): njoftimi i adminit për krejt grupin (lloji 'lajmerim') s'ekziston më;
    // ato të vjetrat te aktiviteti dhe te zilja s'dalin
    function paLajmerime(l) { return l.filter(function (x) { return x.lloji !== 'lajmerim'; }); }
    // ---------- v252: koleksion i përbashkët me kopje në pajisje (pikat, regjistri) ----------
    // Firebase numëron çdo dokument të lexuar: me kopjen, sa hapet Stoku lexohen vetëm dokumentet e ndryshuara pas
    // sinkronizimit të fundit të kësaj pajisjeje (`ndryshuarSe`, me 1 orë rezervë për orët e pasakta të telefonave), jo krejt
    // koleksioni. Lista del menjëherë nga kopja (edhe pa internet). Fshirjet: numri i dokumenteve te serveri
    // (getCountFromServer, 1 lexim për 1000) ndryshe nga kopja → lexim i plotë; i gjithë koleksioni lexohet edhe një herë në
    // 24 orë (edhe për ndryshimet nga një telefon me orë shumë të gabuar). cb(lista, { serveri }): serveri = lista e plotë.
    var KOPJA_PLOTE_MS = 24 * 3600 * 1000, KOPJA_MARGJINA_MS = 3600 * 1000;
    // `pronari` (opsional): kopja vlen vetëm për të (p.sh. grupi); kopja e një tjetri s'përdoret
    function lexoKopjen(k, pronari) {
      try {
        var x = JSON.parse(localStorage.getItem(k) || 'null');
        return x && x.v === 1 && x.docs && typeof x.docs === 'object' && (!pronari || x.pronari === pronari) ? x : null;
      } catch (e) { return null; }
    }
    function degjoMeKopje(ref, plotaQ, celesi, cb, cbGabim, pronari) {
      var kopja = lexoKopjen(celesi, pronari), ndal = null, mbyllur = false;
      function lista() { return Object.keys(kopja.docs).map(function (id) { return Object.assign({}, kopja.docs[id], { id: id }); }); }
      function ruaj() { try { localStorage.setItem(celesi, JSON.stringify(kopja)); } catch (e) { try { localStorage.removeItem(celesi); } catch (e2) { /* ok */ } } }
      function gabimi(e) { if (cbGabim) cbGabim(e); }
      function ndalTani() { if (ndal) { try { ndal(); } catch (e) { /* ok */ } } ndal = null; }
      function plote() {
        ndal = fs.onSnapshot(plotaQ, { includeMetadataChanges: true }, function (s) {
          var serveri = !(s.metadata && s.metadata.fromCache);
          if (!serveri && kopja) return; // memoria e Firebase-it (bosh në hapje): mbetet kopja e pajisjes
          if (serveri) { var docs = {}; s.forEach(function (d) { docs[d.id] = d.data(); }); kopja = { v: 1, docs: docs, plotaSe: Date.now(), sinkSe: Date.now(), pronari: pronari || null }; ruaj(); }
          cb(listaNga(s), { serveri: serveri });
        }, gabimi);
      }
      function sipasNdryshimeve() {
        var nga = (Number(kopja.sinkSe) || 0) - KOPJA_MARGJINA_MS, numri = null, pare = null, krahasuar = false;
        function vazhdo() {
          if (mbyllur || pare === null || numri === null) return;
          if (!krahasuar) {
            krahasuar = true;
            if (numri >= 0 && numri !== Object.keys(kopja.docs).length) { ndalTani(); plote(); return; } // u fshi diçka
          }
          cb(lista(), { serveri: numri >= 0 });
        }
        fs.getCountFromServer(ref).then(function (r) { numri = Number(r.data().count); vazhdo(); }, function () { numri = -1; vazhdo(); });
        ndal = fs.onSnapshot(fs.query(ref, fs.where('ndryshuarSe', '>', nga)), { includeMetadataChanges: true }, function (s) {
          if (s.metadata && s.metadata.fromCache) return;
          var tani = {};
          s.forEach(function (d) { tani[d.id] = true; kopja.docs[d.id] = d.data(); });
          if (pare) Object.keys(pare).forEach(function (id) { if (!tani[id]) delete kopja.docs[id]; }); // u fshi gjatë punës
          pare = tani;
          kopja.sinkSe = Date.now();
          ruaj();
          vazhdo();
        }, gabimi);
      }
      if (kopja) setTimeout(function () { if (!mbyllur) cb(lista(), { serveri: false, ngaKopja: true }); }, 0); // menjëherë, edhe pa internet
      if (kopja && fs.getCountFromServer && Date.now() - (Number(kopja.plotaSe) || 0) < KOPJA_PLOTE_MS) sipasNdryshimeve(); else plote();
      return function () { mbyllur = true; ndalTani(); };
    }
    function idERe() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6); }

    // ---------- Grupi aktual: krejt Grupi lexohet/shkruhet brenda grupet/{grupi} ----------
    var grupi = null;
    function vendosGrupin(g) { grupi = g || null; }
    function rrG(k) { return ['grupet', grupi, k]; }

    // ---------- Radha e dërgimit (aktiviteti, njoftimet) ----------
    // Çdo shkrim merr një id të caktuar dhe ruhet te localStorage derisa serveri ta pranojë. Pa internet, SDK-ja e
    // mban vetë sa kohë faqja është e hapur; nëse aplikacioni mbyllet para kësaj, dërgohet në hapjen tjetër.
    // Rregullat lejojnë vetëm krijimin, prandaj një dërgim i dytë i së njëjtës id refuzohet — s'ka dyfishime.
    var neRruge = {}; // id → premtimi i dërgimit në këtë sesion
    function celesiRadhes() { return 'stoku:ekipa:radha:' + uid(); }
    function lexoRadhen() {
      try { var l = JSON.parse(localStorage.getItem(celesiRadhes()) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; }
    }
    function ruajRadhen(l) { try { localStorage.setItem(celesiRadhes(), JSON.stringify(l.slice(-RADHA_MAKS))); } catch (e) { /* ok */ } }
    function hiqNgaRadha(id) { if (uid()) ruajRadhen(lexoRadhen().filter(function (x) { return x.id !== id; })); }
    function dergoOp(op) {
      if (neRruge[op.id]) return neRruge[op.id];
      var te = op.te;
      var p;
      try {
        var ref = fs.doc.apply(null, [db].concat(op.rruga, [op.id]));
        if (op.perditeso) { // vetëm përditësim (një dokument i fshirë ndërkohë s'rikrijohet: "not-found" e heq nga radha)
          var bp = fs.writeBatch(db); bp.update(ref, te); p = bp.commit();
        } else p = fs.setDoc(ref, te);
      }
      catch (e) { hiqNgaRadha(op.id); return Promise.resolve(gabim(e)); } // p.sh. rrugë e pavlefshme — s'riprovohet
      p = p.then(function () {
        hiqNgaRadha(op.id);
        // kolegët e marrin njoftimin edhe me aplikacion të mbyllur
        var g0 = op.rruga[0] === 'grupet' ? op.rruga[1] : '', lloji0 = op.rruga[0] === 'grupet' ? op.rruga[2] : op.rruga[0];
        if ((lloji0 === 'feed' || lloji0 === 'ekipa_feed') && /^kerkese-/.test(op.te.lloji)) njoftoPushKerkese(op.id, g0);
        // v195: njoftimi personal te një koleg (heqja që pret miratimin, pranimi/refuzimi, administratori, njoftimi për të gjithë grupin)
        if (op.rruga[0] === 'perdoruesit' && op.rruga[2] === 'njoftimet' && op.te.grupi && !/^kerkese-/.test(op.te.lloji || '')) njoftoPushNjoftim(op.id, op.rruga[1], op.te.grupi);
        return { ok: true, id: op.id };
      }, function (e) {
        // Vetëm gabimet e përkohshme (lidhja) riprovohen; "s'lejohet" (ose ekziston tashmë nga një dërgim i
        // mëparshëm) dhe të dhënat e pavlefshme hiqen nga radha — s'kanë kuptim të riprovohen.
        if (!/unavailable|deadline|resource-exhausted|aborted|internal|unknown|cancelled/.test(String(e && e.code))) { hiqNgaRadha(op.id); return gabim(e); }
        return { ok: true, id: op.id, neRadhe: true }; // mbetet në radhë: dërgohet kur të kthehet lidhja
      }).then(function (r) { delete neRruge[op.id]; return r; });
      neRruge[op.id] = p;
      return p;
    }
    // opt (opsionale): { id, perditeso } = përditësim i një dokumenti ekzistues (p.sh. njoftimi i vet "u krye"), jo krijim
    function shtoNeRadhe(rruga, te, opt) {
      opt = opt || {};
      var op = { id: opt.id || idERe(), rruga: rruga, te: pastro(te) };
      if (opt.perditeso) op.perditeso = true;
      var l = lexoRadhen(); l.push(op); ruajRadhen(l);
      return { id: op.id, premtimi: dergoOp(op) };
    }
    function dergoRadhen() { if (uid()) lexoRadhen().forEach(function (op) { dergoOp(op); }); }
    // Pret deri në `ms` përgjigjen e serverit; pa internet kthen { ok: true, neRadhe: true } (dërgohet më vonë)
    function pritPak(dergimi, ms) {
      return Promise.race([dergimi.premtimi, new Promise(function (r) { setTimeout(function () { r({ ok: true, id: dergimi.id, neRadhe: true }); }, ms || 4000); })]);
    }
    if (typeof window !== 'undefined') window.addEventListener('online', dergoRadhen);

    // ---------- Njoftimet push (edhe kur aplikacioni është krejt i mbyllur) ----------
    function lexoLS(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
    function shkruajLS(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ok */ } }
    function pushMbeshtetet() {
      return typeof navigator !== 'undefined' && 'serviceWorker' in navigator && typeof window !== 'undefined' &&
        'PushManager' in window && typeof Notification !== 'undefined';
    }
    // Adresa e njoftimeve të kësaj pajisjeje (Web Push): { endpoint, p256dh, auth }. krijo: abonohet nëse s'ka.
    // (Aplikacioni Stoku për Android regjistrohet vetë me FCM, { endpoint: 'fcm:…', fcm }; s'kalon nga ky kod.)
    async function pajisjaPush(krijo) {
      var reg = await navigator.serviceWorker.ready;
      var sub = await reg.pushManager.getSubscription();
      if (krijo && sub && sub.options && sub.options.applicationServerKey && b64uNgaBytes(sub.options.applicationServerKey) !== PUSH_VAPID) {
        try { await sub.unsubscribe(); } catch (e) { /* ok */ }
        sub = null;
      }
      if (!sub && krijo) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytesNgaB64u(PUSH_VAPID) });
      if (!sub) return null;
      var j = sub.toJSON();
      return { endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth };
    }
    function bytesNgaB64u(t) {
      t = t.replace(/-/g, '+').replace(/_/g, '/'); while (t.length % 4) t += '=';
      var b = atob(t), u = new Uint8Array(b.length);
      for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
      return u;
    }
    function b64uNgaBytes(buf) {
      var u = new Uint8Array(buf), t = '';
      for (var i = 0; i < u.length; i++) t += String.fromCharCode(u[i]);
      return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    }
    function hashTekst(t) { var h = 5381; for (var i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0; return h.toString(36); }
    async function thirrPush(rruga, trup) {
      if (!auth.currentUser || typeof fetch !== 'function') return { ok: false, arsye: 'pa-hyrje' };
      var token = await auth.currentUser.getIdToken();
      var r = await fetch(PUSH_URL + rruga, { method: 'POST', headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify(trup || {}) });
      var j = {}; try { j = await r.json(); } catch (e) { /* ok */ }
      if (r.ok && j.ok) shkruajLS(KEY_PUSH_SERVER, Date.now());
      return j;
    }
    // ---------- Fotot e profilit (te Worker-i) ----------
    var fototMarreSe = 0;
    async function thirrFotot(metoda, rruga, trup) {
      if (!auth.currentUser || typeof fetch !== 'function') return { ok: false, arsye: 'pa-hyrje' };
      var token = await auth.currentUser.getIdToken();
      var h = { 'Authorization': 'Bearer ' + token };
      if (trup) h['Content-Type'] = trup.type || 'image/jpeg';
      var r = await fetch(PUSH_URL + rruga, { method: metoda, headers: h, body: trup || undefined });
      var j = {}; try { j = await r.json(); } catch (e) { /* ok */ }
      if (!r.ok && !j.arsye) j.arsye = 'http-' + r.status;
      return j;
    }
    async function rifreskoFotot(detyrimisht) {
      if (!uid() || (!detyrimisht && Date.now() - fototMarreSe < 10 * 60000)) return false;
      fototMarreSe = Date.now();
      try {
        var u0 = uid(), krejt = eshteUidAdmin(u0), l = krejt ? null : Fotot.uidetPerServer(u0); // administratori i merr krejt (faqja "Përdoruesit")
        var j = await thirrFotot('GET', '/fotot' + (krejt ? '' : '?uid=' + l.join(',')));
        if (j && j.ok) { if (u0 === uid()) Fotot.ngaServeri(l, j.fotot); return true; }
      } catch (e) { /* pa internet / pa Worker */ }
      fototMarreSe = 0;
      return false;
    }
    async function ngarkoFoton(skedari) {
      if (!uid()) return { ok: false, arsye: 'pa-hyrje' };
      var b;
      try { b = await Fotot.pergatit(skedari); } catch (e) { return { ok: false, arsye: 'jo-foto' }; }
      try {
        var j = await thirrFotot('PUT', '/foto', b);
        if (j && j.ok) Fotot.ndryshoNjeren(uid(), j.koha);
        return j && j.ok ? { ok: true } : { ok: false, arsye: (j && j.arsye) || 'gabim' };
      } catch (e) { return { ok: false, arsye: 'rrjeti' }; }
    }
    async function hiqFoton() {
      if (!uid()) return { ok: false, arsye: 'pa-hyrje' };
      try {
        var j = await thirrFotot('DELETE', '/foto');
        if (j && j.ok) Fotot.ndryshoNjeren(uid(), 0);
        return j && j.ok ? { ok: true } : { ok: false, arsye: (j && j.arsye) || 'gabim' };
      } catch (e) { return { ok: false, arsye: 'rrjeti' }; }
    }
    function vetjaTeFotot() { if (uid()) { Fotot.perLlogarine(uid()); Fotot.vendosEmrat([{ uid: uid(), emri: emri() }]); } }
    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('stoku-auth-ndryshoi', function () { vetjaTeFotot(); rifreskoFotot(true); });
      window.addEventListener('stoku-fotot-panjohur', function () { rifreskoFotot(true); }); // v384
      document.addEventListener('visibilitychange', function () { if (!document.hidden) rifreskoFotot(false); });
    }

    function njoftoPushKerkese(id, g) { thirrPush('/kerkese', g ? { id: id, grupi: g } : { id: id }).catch(function () { /* pa internet / pa Worker */ }); }
    // v303: ftesa në grup / kërkesa për t'u futur në grup si push te marrësi (Worker 171, /grupi)
    function njoftoPushGrupi(lloji, id) { thirrPush('/grupi', { lloji: lloji, id: id }).catch(function () { /* pa internet / pa Worker */ }); }
    function njoftoPushNjoftim(id, per, g) { thirrPush('/njoftim', { id: id, per: per, grupi: g }).catch(function () { /* pa internet / pa Worker */ }); }
    // Worker-i u përgjigj mirë së fundi (7 ditë)? Vetëm atëherë i besohet push-it dhe s'dalin njoftime lokale të dyfishta.
    async function kontrolloServerin() {
      try {
        var r = await fetch(PUSH_URL, { method: 'GET' });
        var j = await r.json();
        if (r.ok && j && j.ok && j.celesat !== false) { shkruajLS(KEY_PUSH_SERVER, Date.now()); shkruajLS(KEY_PUSH_VERSIONI, Number(j.versioni) || 0); shenoCronin(j); return true; }
      } catch (e) { /* ok */ }
      return false;
    }
    // Worker-i 161+ i dërgon vetë edhe njoftimet personale të grupit: atëherë aplikacioni s'i nxjerr dy herë kur është në sfond
    function pushPerNjoftimet() { return pushAktiv() && (Number(lexoLS(KEY_PUSH_VERSIONI)) || 0) >= 161; }
    function pushAktiv() {
      var p = lexoLS(KEY_PUSH), s = lexoLS(KEY_PUSH_SERVER);
      return !!(p && p.uid === uid() && grupi && p.grupi === grupi && s && (Date.now() - s) < 7 * 86400000) &&
        typeof Notification !== 'undefined' && Notification.permission === 'granted';
    }
    // v231 (lejet.js): pa lejen "Grupi" kjo pajisje s'regjistrohet te grupi për njoftime, që Worker-i të mos i dërgojë
    // asnjë kërkesë a njoftim të grupit (edhe te aplikacioni Android). Njoftimi ditor i afateve s'preket (shkon me /orari).
    var pushGrupiLejohet = true;
    async function lejoPushinEGrupit(po) {
      po = po !== false;
      if (po === pushGrupiLejohet) return;
      pushGrupiLejohet = po;
      if (!po) { try { await meAfat(hiqPajisjenNgaGrupi(), 5000); } catch (e) { /* ok */ } }
      else if (uid() && pushMbeshtetet() && Notification.permission === 'granted') { try { await aktivizoPush(true); } catch (e) { /* ok */ } }
    }
    // Regjistron këtë pajisje për njoftime (vetëm me leje të dhënë). Shkruan te ekipa_push vetëm kur ndryshon diçka
    // ose çdo 7 ditë, që lista e Worker-it të mbetet e freskët.
    function llojetFikur() {
      var v = lexoLS('stoku:njoftimet:fikur');
      return Array.isArray(v) ? v.filter(function (x) { return typeof x === 'string' && /^[a-z]{1,20}$/.test(x); }).slice(0, 10) : [];
    }
    async function aktivizoPush(detyro) {
      if (!uid()) return { ok: false, arsye: 'pa-hyrje' };
      if (!pushMbeshtetet()) return { ok: false, arsye: 'pa-mbeshtetje' };
      if (Notification.permission !== 'granted') return { ok: false, arsye: 'pa-leje' };
      try {
        var j = await pajisjaPush(true);
        if (!j) return { ok: false, arsye: 'pa-token' };
        var id = uid() + '_' + hashTekst(j.endpoint);
        var ruajtur = lexoLS(KEY_PUSH);
        // Pajisja regjistrohet te grupi (grupet/{g}/push): Worker-i ua dërgon kërkesat dhe njoftimet vetëm anëtarëve të grupit
        if (grupi && pushGrupiLejohet && (detyro || !ruajtur || ruajtur.id !== id || ruajtur.endpoint !== j.endpoint || ruajtur.grupi !== grupi || (Date.now() - (ruajtur.koha || 0)) > 7 * 86400000)) {
          if (ruajtur && ruajtur.id && ruajtur.uid === uid() && ruajtur.grupi && (ruajtur.id !== id || ruajtur.grupi !== grupi)) {
            try { await fs.deleteDoc(fs.doc(db, 'grupet', ruajtur.grupi, 'push', ruajtur.id)); } catch (e) { /* ok — p.sh. s'je më në atë grup */ }
          }
          // v366: llojet e njoftimeve që kjo pajisje s'i do (Cilësimet → Njoftimet); Worker-i s'ia dërgon ato
          await fs.setDoc(fs.doc(db, 'grupet', grupi, 'push', id), Object.assign({ uid: uid(), emri: emri(), platforma: platforma, koha: Date.now(), fikur: llojetFikur() }, j));
          shkruajLS(KEY_PUSH, { uid: uid(), id: id, endpoint: j.endpoint, grupi: grupi, koha: Date.now() });
          if (!pushGrupiLejohet) await hiqPajisjenNgaGrupi(); // leja "Grupi" u hoq gjatë regjistrimit
        }
        // Orari ditor i kësaj pajisjeje ishte për një regjistrim tjetër (p.sh. çelës i ri): rinovohet me të riun
        var o = orariIm();
        if (o && o.aktiv && o.endpoint !== j.endpoint) vendosOrarin({ aktiv: true, ora: o.ora }).catch(function () { /* ok */ });
        var serveri = await kontrolloServerin();
        rinovoOrarinNesesMungon().catch(function () { /* ok */ });
        return { ok: true, serveri: serveri };
      } catch (e) { return gabim(e); }
    }
    // ---------- Njoftimi ditor për afatet (Worker-i e dërgon në orën e zgjedhur, me Cron) ----------
    var KEY_ORARI = 'stoku:orari', KEY_ORARI_AFATET = 'stoku:orari:afatet';
    function orariIm() { var o = lexoLS(KEY_ORARI); return o && o.uid === uid() ? o : null; }
    async function thirrOrarin(trup, rruga) {
      var token = await auth.currentUser.getIdToken();
      var r = await fetch(PUSH_URL + (rruga || '/orari'), { method: 'POST', headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify(trup) });
      var j = {}; try { j = await r.json(); } catch (e) { /* ok */ }
      if (!r.ok && !j.arsye) j.arsye = 'http-' + r.status;
      return j;
    }
    function zonaKohore() { return (AF() && AF().zona && AF().zona()) || 'Europe/Belgrade'; } // v282: gjithmonë ora e Kosovës
    async function vendosOrarin(o) {
      if (!uid() || typeof fetch !== 'function') return { ok: false, arsye: 'pa-hyrje' };
      try {
        var j = pushMbeshtetet() ? await pajisjaPush(false) : null;
        if (o.aktiv && !j) {
          var a = await aktivizoPush(true);
          if (!a || !a.ok) return { ok: false, arsye: (a && a.arsye) || 'pa-push' };
          j = await pajisjaPush(false);
        }
        var ishte = orariIm();
        if (!j) { shkruajLS(KEY_ORARI, null); return { ok: !o.aktiv, arsye: 'pa-push' }; }
        var r = await thirrOrarin({ aktiv: !!o.aktiv, ora: o.ora, tz: zonaKohore(), platforma: platforma, pajisja: j });
        if (!r || !r.ok) return { ok: false, arsye: (r && r.arsye) || 'gabim' };
        shkruajLS(KEY_ORARI, o.aktiv ? { uid: uid(), aktiv: true, ora: o.ora, endpoint: j.endpoint, koha: Date.now() } : null);
        if (o.aktiv && !(ishte && ishte.aktiv)) shkruajLS(KEY_ORARI_AFATET, null); // afatet dërgohen sërish menjëherë
        return { ok: true };
      } catch (e) { return { ok: false, arsye: 'rrjeti' }; }
    }
    // Cron-i i njoftimit ditor punon (kodi i ri + Cron që ka punuar në 45 min e fundit)? Vetëm atëherë njoftimet e
    // menjëhershme për afatet lihen mënjanë; përndryshe vijnë si më parë, që përdoruesi të mos mbetet pa asnjë njoftim.
    var KEY_CRON_OK = 'stoku:orari:cron-ok';
    function shenoCronin(j) {
      var ok = !!(j && j.versioni >= 151 && j.fotot && j.cron && Math.abs(Date.now() - j.cron) < 45 * 60000);
      shkruajLS(KEY_CRON_OK, ok ? Date.now() : null);
      return ok;
    }
    function orariPunon() {
      var o = orariIm(), k = lexoLS(KEY_CRON_OK);
      return !!(o && o.aktiv && k && Date.now() - k < 36 * 3600000);
    }
    // Gjendja për Cilësimet → Njoftimet: versioni i Worker-it, Cron-i dhe rezultati i fundit për këtë pajisje
    async function statusiIOrarit() {
      var dalja = { serveri: null, im: null };
      try { var r0 = await fetch(PUSH_URL, { method: 'GET' }); dalja.serveri = await r0.json(); shenoCronin(dalja.serveri); } catch (e) { return dalja; }
      var o = orariIm();
      if (!o || !o.aktiv || !uid() || !pushMbeshtetet()) return dalja;
      try {
        var j = await pajisjaPush(false);
        if (!j) return dalja;
        dalja.im = await thirrOrarin({ statusi: true, pajisja: j });
      } catch (e) { /* ok */ }
      return dalja;
    }
    // A pranon KV-ja e serverit shkrime (limiti falas 1000 në ditë)? Thirret vetëm kur Cron-i duket i ndalur.
    async function provoKV() {
      try { var r = await fetch(PUSH_URL + '/?kv=1', { method: 'GET' }); return (await r.json()).kv || null; } catch (e) { return null; }
    }
    // Serveri e fshin orarin kur Google/Apple e refuzojnë adresën e njoftimeve (p.sh. pas riinstalimit të aplikacionit).
    // Nëse telefoni e ka ende orarin të ndezur, regjistrohet sërish vetë (maks një herë në 3 orë).
    var KEY_ORARI_KONTROLL = 'stoku:orari:kontrolli';
    async function rinovoOrarinNesesMungon(detyro, stNjohur) {
      var o = orariIm();
      if (!o || !o.aktiv || !uid()) return false;
      var k = lexoLS(KEY_ORARI_KONTROLL);
      if (!detyro && k && Date.now() - k < 3 * 3600000) return false;
      shkruajLS(KEY_ORARI_KONTROLL, Date.now());
      var st = stNjohur || await statusiIOrarit();
      if (st.im && st.im.ok && !st.im.ekziston) {
        shkruajLS(KEY_ORARI_AFATET, null); // dërgohen sërish edhe afatet
        var r = await vendosOrarin({ aktiv: true, ora: o.ora });
        return !!(r && r.ok);
      }
      return false;
    }
    // Kopja e afateve te Worker-i (vetëm kur kjo pajisje ka orar dhe kur lista ndryshon, ose një herë në ditë)
    // ngaPC: kompjuteri s'ka orar vetë, por ia dërgon serverit afatet e reja që njoftimi ditor i telefonit të jetë i saktë
    // edhe kur produktet ndryshohen vetëm në kompjuter (serveri i ruan vetëm nëse ka orar në ndonjë pajisje).
    // Pa orar në këtë pajisje dërgohet me "vetemMeOrar": serveri e ruan vetëm kur përdoruesi ka orar në ndonjë pajisje
    // ose orë të lidhur (kështu lista e orës/njoftimit ditor mbetet e saktë nga çdo pajisje).
    async function dergoAfatetPerOrarin(afatet) {
      var o = orariIm();
      if (!uid()) return { ok: false, arsye: 'pa-hyrje' };
      var vetemMeOrar = !(o && o.aktiv);
      var l = (afatet || []).filter(function (a) { return a && a.statusi !== 'hequr' && /^\d{4}-\d{2}-\d{2}$/.test(a.data || ''); })
        .map(function (a) { var x = { i: String(a.id || '').slice(0, 60), e: String(a.emri || '').slice(0, 120), b: String(a.barkodi || '').slice(0, 40), d: a.data }; if (typeof a.sasia === 'number') x.s = a.sasia; if (a.furnizuesi) x.f = String(a.furnizuesi).slice(0, 80); if (a.mk) x.mk = String(a.mk).slice(0, 60); return x; }); // v238: f = furnizuesi (kërkimi në orë)
      var h = hashTekst(JSON.stringify(l)), ruajtur = lexoLS(KEY_ORARI_AFATET);
      // Serveri tha para pak që s'ka as orar as orë: s'pyetet sërish për 10 min
      if (vetemMeOrar && ruajtur && ruajtur.uid === uid() && ruajtur.paOrar && Date.now() - ruajtur.koha < 600000) return { ok: true, paOrar: true };
      if (ruajtur && ruajtur.uid === uid() && ruajtur.h === h && Date.now() - ruajtur.koha < 86400000) return { ok: true, pandryshuar: true };
      try {
        var r = await thirrOrarin(vetemMeOrar ? { afatet: l, vetemMeOrar: true } : { afatet: l });
        if (r && r.ok && r.paOrar) shkruajLS(KEY_ORARI_AFATET, { uid: uid(), paOrar: true, koha: Date.now() });
        else if (r && r.ok) shkruajLS(KEY_ORARI_AFATET, { uid: uid(), h: h, koha: Date.now() });
        return r;
      } catch (e) { return { ok: false, arsye: 'rrjeti' }; }
    }

    // ---------- Ora (Galaxy Watch): lidhja me kod dhe heqjet e bëra nga ora ----------
    async function lidhOren(kodi) {
      if (!uid()) return { ok: false, arsye: 'pa-hyrje' };
      try {
        // rt: që ora të mund t'i dërgojë kërkesa grupit në emrin tënd (sipas rregullave të Firestore)
        var r = await thirrOrarin({ kodi: String(kodi || '').replace(/\D/g, ''), emri: emri(), rt: auth.currentUser.refreshToken || '' }, '/ora/lidh');
        if (r && r.ok) shkruajLS(KEY_ORARI_AFATET, null); // lista e afateve i dërgohet menjëherë serverit
        return r;
      } catch (e) { return { ok: false, arsye: 'rrjeti' }; }
    }
    // v316 (Worker 173): orët e lidhura (modeli, kur u lidh, hera e fundit aktive, versioni), shkëputja nga telefoni dhe emri i ri.
    // Serveri i vjetër (pa këto rrugë) kthen arsye 'http-404' ose 'pa-rruge': faqja mbetet me kutinë e kodit si më parë.
    async function oretELidhura() {
      if (!uid()) return { ok: false, arsye: 'pa-hyrje' };
      try { var r = await thirrOrarin({}, '/ora/oret'); if (r && r.ok && r.oret) { var e = emri(); if (e && r.oret.some(function (o) { return o.emri !== e; })) thirrOrarin({ emri: e }, '/ora/emri').catch(function () {}); } return r; }
      catch (e) { return { ok: false, arsye: 'rrjeti' }; }
    }
    async function shkeputOrenNgaTel(id) {
      if (!uid()) return { ok: false, arsye: 'pa-hyrje' };
      try { return await thirrOrarin({ id: String(id || '') }, '/ora/shkeput-tel'); } catch (e) { return { ok: false, arsye: 'rrjeti' }; }
    }
    async function emriTeOret() {
      if (!uid() || !emri()) return { ok: false };
      try { return await thirrOrarin({ emri: emri() }, '/ora/emri'); } catch (e) { return { ok: false, arsye: 'rrjeti' }; }
    }
    var heqjetOraKoha = 0;
    async function merrHeqjetNgaOra(detyro) {
      if (!uid() || (!detyro && Date.now() - heqjetOraKoha < 120000)) return [];
      heqjetOraKoha = Date.now();
      try { var r = await thirrOrarin({}, '/ora/hequrat'); if (!r || !r.ok) heqjetOraKoha = 0; return (r && r.ok && r.hequrat) || []; }
      catch (e) { heqjetOraKoha = 0; return []; } // v373: pa internet provohet në hapjen e radhës, jo pas 2 minutash
    }
    async function pastroHeqjetNgaOra(ids) {
      if (!uid() || !ids || !ids.length) return;
      try { await thirrOrarin({ pastro: ids }, '/ora/hequrat'); } catch (e) { /* ok */ }
    }

    // Pret deri në `ms`; pa përgjigje (pa internet Firestore-i pret pa fund) vazhdon me `vleraPas`
    function meAfat(premtimi, ms, vleraPas) {
      return Promise.race([premtimi, new Promise(function (r) { setTimeout(function () { r(vleraPas); }, ms); })]);
    }
    // Në dalje nga llogaria: kjo pajisje s'merr më njoftimet e kësaj llogarie. S'e ndal daljen pa internet.
    var KEY_ORARI_PASTRO = 'stoku:orari:pastro';
    async function caktivizoPush() {
      var o = orariIm();
      if (o && o.aktiv) {
        var r = null;
        try { r = await meAfat(vendosOrarin({ aktiv: false }), 8000, null); } catch (e) { r = null; }
        // Serveri s'u arrit: njoftimi ditor i kësaj llogarie do të vinte ende këtu. Hiqet kur të hyjë dikush tjetër
        // (ose e njëjta llogari) në këtë pajisje: serveri e lidh pajisjen vetëm me llogarinë që e kërkon (pastroOrarinEJetim).
        if (!r || !r.ok) shkruajLS(KEY_ORARI_PASTRO, { koha: Date.now() });
      }
      shkruajLS(KEY_ORARI, null); shkruajLS(KEY_ORARI_AFATET, null);
      try { await meAfat(hiqPajisjenNgaGrupi(), 5000); } catch (e) { /* ok */ }
    }
    // Pas një daljeje pa internet: orari i llogarisë së mëparshme për këtë pajisje hiqet nga serveri
    async function pastroOrarinEJetim() {
      if (!lexoLS(KEY_ORARI_PASTRO) || !uid() || !pushMbeshtetet() || typeof fetch !== 'function') return;
      try {
        var j = await pajisjaPush(false);
        if (!j) { shkruajLS(KEY_ORARI_PASTRO, null); return; } // pa regjistrim njoftimesh s'vjen asgjë këtu
        var o = orariIm(); // pa orar këtu: edhe orari i vetë kësaj llogarie për këtë pajisje hiqet (fikja s'kishte arritur)
        var r = await thirrOrarin({ pastroPajisjen: true, edheTimin: !(o && o.aktiv), pajisja: j });
        if (r && r.ok && r.pastruar !== undefined) shkruajLS(KEY_ORARI_PASTRO, null); // (serveri i vjetër s'e njeh: provohet sërish)
      } catch (e) { /* provohet herën tjetër */ }
    }
    // Kjo pajisje s'merr më kërkesat dhe njoftimet e grupit (dalja nga llogaria ose largimi nga grupi)
    async function hiqPajisjenNgaGrupi() {
      var ruajtur = lexoLS(KEY_PUSH);
      shkruajLS(KEY_PUSH, null);
      if (ruajtur && ruajtur.id && uid() === ruajtur.uid) {
        try { await fs.deleteDoc(ruajtur.grupi ? fs.doc(db, 'grupet', ruajtur.grupi, 'push', ruajtur.id) : fs.doc(db, 'ekipa_push', ruajtur.id)); } catch (e) { /* ok */ }
      }
    }

    // ---------- Prania: "online tani" / "parë para 5 min" ----------
    var rrahjaKohez = null, praniaNisur = false;
    function rrahZemren(online) {
      if (!uid() || !grupi) return Promise.resolve(); // pa grup s'ka kush ta shohë praninë
      return fs.setDoc(fs.doc(db, 'grupet', grupi, 'anetaret', uid()), { emri: emri(), aktivSe: Date.now(), online: online !== false, platforma: platforma }, { merge: true })
        .catch(function () { /* pa internet (ose s'je më në grup) — provohet sërish */ });
    }
    function nisPranine() {
      clearInterval(rrahjaKohez);
      if (!uid()) return;
      praniaNisur = true;
      if (!document.hidden) rrahZemren(true);
      rrahjaKohez = setInterval(function () { if (!document.hidden) rrahZemren(true); }, RRAHJA_MS);
    }
    function ndalPranine() {
      clearInterval(rrahjaKohez); rrahjaKohez = null;
      if (praniaNisur && uid()) rrahZemren(false);
      praniaNisur = false;
    }
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', function () { if (praniaNisur && uid()) rrahZemren(!document.hidden); });
      window.addEventListener('pagehide', function () { if (praniaNisur && uid()) rrahZemren(false); });
    }

    // ---------- Grupi: hera e parë, largimi, pastrimi ----------
    // Grupi i vjetër (para grupeve) → grupi "ekipa": anëtari i pranuar më parë (ekipa_anetaret) hyn vetë aty.
    // Kthen grupin ('ekipa' ose '' = pa grup), 'pa-rregulla' (rregullat e grupeve s'janë vendosur) ose null (pa internet).
    var GRUPI_I_VJETER = 'ekipa';
    function anetaresiaERe(roli) { return { emri: emri(), roli: roli, hyriSe: Date.now(), aktivSe: Date.now(), online: true, platforma: platforma }; }
    function vendosTreguesin(g) { return fs.setDoc(fs.doc(db, 'perdoruesit', uid()), { grupi: g || '' }, { merge: true }); }
    // Dy thirrje njëherësh (p.sh. dëgjuesi i perdoruesit/{uid} ndizet dy herë në hyrje) ndajnë të njëjtin premtim:
    // përndryshe e dyta e shihte krijimin e të parës si "s'lejohet" dhe e kthente treguesin e grupit në ''.
    var provaEVjeter = null;
    function provoGrupinEVjeter() {
      var u0 = uid();
      if (provaEVjeter && provaEVjeter.uid === u0) return provaEVjeter.p;
      var p = provoGrupinEVjeterNjeHere().then(function (r) { if (provaEVjeter && provaEVjeter.p === p) provaEVjeter = null; return r; });
      provaEVjeter = { uid: u0, p: p };
      return p;
    }
    async function provoGrupinEVjeterNjeHere() {
      var u0 = uid();
      if (!u0) return null;
      var g = '';
      try {
        var s = await fs.getDoc(fs.doc(db, 'grupet', GRUPI_I_VJETER, 'anetaret', u0));
        if (s.exists()) g = GRUPI_I_VJETER;
      } catch (e) { return eshteLeje(e) ? 'pa-rregulla' : null; }
      if (!g) {
        var ishte = false;
        try { ishte = (await fs.getDoc(fs.doc(db, 'ekipa_anetaret', u0))).exists(); } catch (e) { /* s'ka grup të vjetër */ }
        if (ishte) {
          try { await fs.setDoc(fs.doc(db, 'grupet', GRUPI_I_VJETER, 'anetaret', u0), anetaresiaERe('anetar')); g = GRUPI_I_VJETER; }
          catch (e) {
            if (!eshteLeje(e)) return null;
            // "S'lejohet" sepse anëtarësia ekziston tashmë (e krijoi një pajisje tjetër ndërkohë)?
            try { if ((await fs.getDoc(fs.doc(db, 'grupet', GRUPI_I_VJETER, 'anetaret', u0))).exists()) g = GRUPI_I_VJETER; } catch (e2) { return null; }
          }
        }
      }
      if (!g) {
        // v243: para se të shkruhet "pa grup", pyetet serveri: fusha mund të mungonte vetëm te kopja e pjesshme e pajisjes
        // (p.sh. "u kyç" në hapje, ende pa u konfirmuar) dhe grupi i vërtetë s'duhet mbishkruar
        try {
          var pd = await fs.getDoc(fs.doc(db, 'perdoruesit', u0));
          var gx = pd.exists() ? (pd.data() || {}).grupi : undefined;
          if (typeof gx === 'string') return gx;
        } catch (e) { return null; }
        g = await gjejGrupinTim(null);
      }
      try { await vendosTreguesin(g); } catch (e) { return null; }
      return g;
    }
    // v243: grupi im që e humbi treguesin (gabimi deri në v242: në hapje treguesi bëhej '' te grupet e reja). Kandidatët:
    // grupi i fundit i kësaj pajisjeje, grupet që i kam krijuar unë (pronarUid; rregulla "allow list" e v243) dhe grupet
    // ku jam admin sipas listës publike; vlen vetëm ai ku anëtarësia ekziston.
    async function gjejGrupinTim(iFundit) {
      var u0 = uid(), kand = [];
      if (!u0) return '';
      if (iFundit && iFundit !== GRUPI_I_VJETER) kand.push(iFundit);
      function shto(sp) { sp.forEach(function (d) { if (kand.indexOf(d.id) === -1) kand.push(d.id); }); }
      try { shto(await fs.getDocs(fs.query(fs.collection(db, 'grupet'), fs.where('pronarUid', '==', u0)))); } catch (e) { /* rregullat para v243 */ }
      try { shto(await fs.getDocs(fs.query(fs.collection(db, 'grupet_publike'), fs.where('pronarEmri', '==', emri())))); } catch (e) { /* rregullat para v242 */ }
      for (var i = 0; i < kand.length && i < 10; i++) {
        try { if ((await fs.getDoc(fs.doc(db, 'grupet', kand[i], 'anetaret', u0))).exists()) return kand[i]; } catch (e) { /* ok */ }
      }
      return '';
    }
    // Fshin krejt dokumentet e një koleksioni (rruga si listë), me grupe nga 400
    async function pastroKol(rruga) {
      var n = 0;
      for (var i = 0; i < 50; i++) {
        var s = await fs.getDocs(fs.query(fs.collection.apply(null, [db].concat(rruga)), fs.limit(400)));
        if (s.empty) break;
        var b = fs.writeBatch(db);
        s.forEach(function (d) { b.delete(fs.doc.apply(null, [db].concat(rruga, [d.id]))); n++; });
        await b.commit();
      }
      return n;
    }
    async function fshijFtesatEGrupit(g) {
      try {
        var s = await fs.getDocs(fs.query(fs.collection(db, 'ftesat'), fs.where('gid', '==', g)));
        var ids = []; s.forEach(function (d) { ids.push(d.id); });
        for (var i = 0; i < ids.length; i++) { try { await fs.deleteDoc(fs.doc(db, 'ftesat', ids[i])); } catch (e) { /* ok */ } }
      } catch (e) { /* ok */ }
    }
    // v242: grupi te lista publike (kërkimi "Hyr në një grup"): vetëm pronari e shkruan; dështimi s'pengon asgjë
    function publikoGrupin(g, emriG) {
      var em = String(emriG || '').trim().replace(/\s+/g, ' ').slice(0, 60);
      if (!uid() || !g || em.length < 2) return Promise.resolve({ ok: false });
      return fs.setDoc(fs.doc(db, 'grupet_publike', g), { emri: em, pronarEmri: emri(), ndryshuarSe: Date.now() })
        .then(function () { return { ok: true }; }, function (e) { return gabim(e); });
    }
    async function fshijKerkesatEGrupit(g) {
      try {
        var s = await fs.getDocs(fs.query(fs.collection(db, 'kerkesat_grupi'), fs.where('gid', '==', g)));
        var ids = []; s.forEach(function (d) { ids.push(d.id); });
        for (var i = 0; i < ids.length; i++) { try { await fs.deleteDoc(fs.doc(db, 'kerkesat_grupi', ids[i])); } catch (e) { /* ok */ } }
      } catch (e) { /* ok */ }
    }
    // Pasi hyn në një grup (krijim, ftesë): kërkesat e mia për grupe të tjera fshihen
    async function fshijKerkesatEMia() {
      if (!uid()) return;
      try {
        var s = await fs.getDocs(fs.query(fs.collection(db, 'kerkesat_grupi'), fs.where('uid', '==', uid())));
        var ids = []; s.forEach(function (d) { ids.push(d.id); });
        for (var i = 0; i < ids.length; i++) { try { await fs.deleteDoc(fs.doc(db, 'kerkesat_grupi', ids[i])); } catch (e) { /* ok */ } }
      } catch (e) { /* p.sh. rregullat para v242 */ }
    }
    // Largimi nga grupi aktual. fshiGrupin: ishte anëtari i fundit → fshihet i gjithë grupi me historikun.
    // paTregues: kalim te një grup tjetër (treguesin e shkruan pranimi i ftesës).
    // trashegimtari (v246): uid i kolegut që bëhet admin, kur largohet admini i vetëm (para çdo gjëje tjetër: pa të s'largohet)
    var veprimeNeGrup = 0; // krijimi/pranimi/largimi në vazhdim: treguesin e grupit e shkruajnë ato vetë
    async function largohu(fshiGrupin, paTregues, trashegimtari) {
      if (!uid() || !grupi) return { ok: true };
      var g = grupi;
      veprimeNeGrup++;
      try {
        if (trashegimtari && !fshiGrupin) {
          var rt = await perditesoAnetarin(trashegimtari, { roli: 'pronar' });
          if (!rt.ok) return rt.arsye ? rt : { ok: false, arsye: 'trashegimtari' };
          // Njoftim te admini i ri (para largimit: rregullat e lejojnë vetëm brenda grupit)
          try { await pritPak(shtoNeRadhe(['perdoruesit', trashegimtari, 'njoftimet'], { lloji: 'admin-i-ri', grupi: g, uid: uid(), emri: emri(), koha: Date.now(), lexuar: false })); } catch (e) { /* ok */ }
        }
        await hiqPajisjenNgaGrupi();
        try { await fs.deleteDoc(fs.doc(db, 'grupet', g, 'afatet', uid())); } catch (e) { /* ok */ }
        try { await fs.deleteDoc(fs.doc(db, 'grupet', g, 'malli', uid())); } catch (e) { /* ok: v335 */ }
        if (fshiGrupin) {
          var kol = ['feed', 'afatet', 'malli', 'push']; // kujtesa e produkteve mbetet (v198): s'fshihet me grupin
          for (var i = 0; i < kol.length; i++) { try { await pastroKol(['grupet', g, kol[i]]); } catch (e) { /* ok */ } }
          await fshijFtesatEGrupit(g);
          await fshijKerkesatEGrupit(g);
          try { await fs.deleteDoc(fs.doc(db, 'grupet', g)); } catch (e) { /* ok */ }
          // Pas grupit: rregullat e lejojnë kur grupi s'ekziston më (edhe kur i fundit s'ishte pronar)
          try { await fs.deleteDoc(fs.doc(db, 'grupet_publike', g)); } catch (e) { /* ok */ }
        }
        // Grupi i vjetër: edhe ekipa_anetaret, në të njëjtin batch (pa të, rihyrja te "ekipa" do të lejohej pa ftesë)
        await fshijAnetaresine(g, uid());
        if (!paTregues) await vendosTreguesin('');
        grupi = null;
        return { ok: true };
      } catch (e) { return gabim(e); } finally { veprimeNeGrup--; }
    }
    // Heq anëtarësinë e u-së te grupi g. Te grupi i vjetër "ekipa" fshihet bashkë (një batch) edhe ekipa_anetaret/{u}:
    // nëse kjo e dyta humbiste (p.sh. faqja u mbyll para dërgimit), kolegu i hequr rihynte vetë pa ftesë (v216).
    // Ndryshim te anëtarësia e dikujt tjetër: me "update" (batch), që dështon kur anëtari s'është më në grup. setDoc me
    // merge do ta rikrijonte anëtarësinë e një kolegu që sapo doli/u hoq (administratori ka leje krijimi).
    async function perditesoAnetarin(u, te) {
      try {
        var b = fs.writeBatch(db);
        b.update(fs.doc(db, 'grupet', grupi, 'anetaret', u), te);
        await b.commit();
        return { ok: true };
      } catch (e) { return gabim(e); }
    }
    async function fshijAnetaresine(g, u) {
      var ref = fs.doc(db, 'grupet', g, 'anetaret', u);
      if (g !== GRUPI_I_VJETER) { await fs.deleteDoc(ref); return; }
      try {
        var b = fs.writeBatch(db);
        b.delete(ref);
        b.delete(fs.doc(db, 'ekipa_anetaret', u));
        await b.commit();
      } catch (e) {
        if (!eshteLeje(e)) throw e;
        await fs.deleteDoc(ref); // rregullat e vjetra s'e lejojnë ekipa_anetaret: të paktën anëtarësia hiqet
      }
    }
    async function kopjoKoleksionin(kolVjeter, kolRi, n, rendit) {
      var q = rendit ? fs.query(fs.collection(db, kolVjeter), fs.orderBy('koha', 'desc'), fs.limit(n)) : fs.query(fs.collection(db, kolVjeter), fs.limit(n));
      var s = await fs.getDocs(q);
      var l = []; s.forEach(function (d) { l.push({ id: d.id, te: d.data() }); });
      for (var i = 0; i < l.length; i += 400) {
        var b = fs.writeBatch(db);
        l.slice(i, i + 400).forEach(function (x) { b.set(fs.doc(db, 'grupet', GRUPI_I_VJETER, kolRi, x.id), x.te); });
        await b.commit();
      }
      return l.length;
    }

    return {
      nisPranine: nisPranine,
      ndalPranine: ndalPranine,
      rifreskoFotot: rifreskoFotot, ngarkoFoton: ngarkoFoton, hiqFoton: hiqFoton,
      dergoRadhen: dergoRadhen,

      // ---------- Grupi im ----------
      vendosGrupin: vendosGrupin,
      grupiAktual: function () { return grupi; },
      GRUPI_I_VJETER: GRUPI_I_VJETER,
      // cb({ gjendja, grupi, roli }):
      //   'anetar'      → anëtar i grupit `grupi` (roli 'pronar' | 'anetar')
      //   'pa-grup'     → s'është në asnjë grup (krijon një, ose pranon një ftesë); uHoq = grupi nga u hoq
      //   'pa-rregulla' → rregullat e grupeve të Firestore-it ende s'janë vendosur
      //   'gabim'       → p.sh. pa internet: mbetet gjendja e fundit e ditur
      degjoGrupin: function (cb, grupiIFundit) {
        if (!uid()) return function () {};
        var u0 = uid(), mbyllur = false, gNdjekur, ndalA = null, treguesi, rikthimiProvuar = false, rikthimiNeRruge = false;
        function ndalAnetaresine() { if (ndalA) { try { ndalA(); } catch (e) { /* ok */ } ndalA = null; } }
        function ndiq(g) {
          if (mbyllur || g === gNdjekur) return;
          gNdjekur = g; ndalAnetaresine();
          if (!g) { cb({ gjendja: 'pa-grup' }); return; }
          ndalA = fs.onSnapshot(fs.doc(db, 'grupet', g, 'anetaret', u0), function (s) {
            if (mbyllur) return;
            if (!s.exists()) {
              if (s.metadata && s.metadata.fromCache) return; // pa internet: ende s'dihet
              // Pronari të hoqi (ose grupi u fshi): treguesi pastrohet, që Worker-i dhe admini të mos të shohin ende në grup
              if (!veprimeNeGrup && treguesi === g) vendosTreguesin('').catch(function () { /* herën tjetër */ });
              cb({ gjendja: 'pa-grup', uHoq: g });
              return;
            }
            var x = s.data() || {};
            cb({ gjendja: 'anetar', grupi: g, roli: x.roli === 'pronar' ? 'pronar' : 'anetar', hyriSe: Number(x.hyriSe) || 0 });
          }, function (e) { if (!mbyllur) cb({ gjendja: eshteLeje(e) ? 'pa-rregulla' : 'gabim' }); });
        }
        // includeMetadataChanges: edhe kur serveri e konfirmon dokumentin pa ndryshuar të dhënat (llogari e re), që të vijë
        // gjendja "nga serveri" pas kopjes së pjesshme të pajisjes
        var ndalP = fs.onSnapshot(fs.doc(db, 'perdoruesit', u0), { includeMetadataChanges: true }, function (s) {
          if (mbyllur) return;
          var meta = s.metadata || {};
          if (!s.exists() && meta.fromCache) return;
          var x = s.exists() ? (s.data() || {}) : {};
          // v243 (GABIMI QË FSHINTE GRUPIN): në hapje aplikacioni shkruan "u kyç" (merge) te ky dokument; para përgjigjes së
          // serverit Firestore e tregon dokumentin e pjesshëm të pajisjes, PA fushën `grupi`. Kjo merrej si "llogari pa
          // tregues" dhe treguesi bëhej '' (grupi "fshihej" pas çdo rifreskimi). Tash pritet gjendja nga serveri.
          if (typeof x.grupi !== 'string' && meta.fromCache) return;
          treguesi = x.grupi;
          // v243: treguesi bosh, por mbase nga gabimi i vjetër: provohet një herë rikthimi te grupi ku jam ende anëtar
          if (x.grupi === '' && rikthimiNeRruge) return; // pa "pa grup" të përkohshëm derisa të mbarojë rikthimi
          if (x.grupi === '' && !rikthimiProvuar) {
            rikthimiProvuar = rikthimiNeRruge = true;
            gjejGrupinTim(grupiIFundit).then(function (g) {
              rikthimiNeRruge = false;
              if (mbyllur) return;
              if (g) { treguesi = g; vendosTreguesin(g).catch(function () { /* herën tjetër */ }); }
              ndiq(g || '');
            });
            return;
          }
          if (typeof x.grupi === 'string') { ndiq(x.grupi); return; }
          // Pa tregues ende (hera e parë me grupet): anëtari i grupit të vjetër kalon te grupi "ekipa"
          provoGrupinEVjeter().then(function (r) {
            if (mbyllur) return;
            if (r === 'pa-rregulla') { cb({ gjendja: 'pa-rregulla' }); return; }
            if (r === null) { cb({ gjendja: 'gabim' }); return; }
            ndiq(r);
          });
        }, function () { if (!mbyllur) cb({ gjendja: 'gabim' }); });
        return function () { mbyllur = true; ndalAnetaresine(); try { ndalP(); } catch (e) { /* ok */ } };
      },
      // Të dhënat e grupit (emri, pronari), në kohë reale
      degjoGrupinDoc: function (g, cb) {
        return fs.onSnapshot(fs.doc(db, 'grupet', g), function (s) { cb(s.exists() ? Object.assign({}, s.data(), { id: g }) : null); }, function () { cb(null); });
      },
      krijoGrupin: async function (emriGrupit) {
        var em = String(emriGrupit || '').trim().replace(/\s+/g, ' ').slice(0, 60);
        if (!uid()) return { ok: false, arsye: 'pa-hyrje' };
        if (em.length < 2) return { ok: false, arsye: 'emri' };
        var g = 'g' + idERe().slice(0, 22);
        veprimeNeGrup++;
        try {
          // Grupi dhe pronari bashkë (rregullat: pronari hyn vetë vetëm në çastin e krijimit të grupit)
          var b = fs.writeBatch(db);
          b.set(fs.doc(db, 'grupet', g), { emri: em, pronarUid: uid(), pronarEmri: emri(), krijuarSe: Date.now() });
          b.set(fs.doc(db, 'grupet', g, 'anetaret', uid()), anetaresiaERe('pronar'));
          await b.commit();
          await vendosTreguesin(g);
          grupi = g;
          publikoGrupin(g, em); // v242: del te kërkimi "Hyr në një grup"
          fshijKerkesatEMia();  // v242: kërkesat e mia për grupe të tjera s'vlejnë më
          return { ok: true, grupi: g };
        } catch (e) { return gabim(e); } finally { veprimeNeGrup--; }
      },
      riemertoGrupin: async function (emriGrupit) {
        var em = String(emriGrupit || '').trim().replace(/\s+/g, ' ').slice(0, 60);
        if (!grupi) return { ok: false, arsye: 'pa-grup' };
        if (em.length < 2) return { ok: false, arsye: 'emri' };
        try { await fs.setDoc(fs.doc(db, 'grupet', grupi), { emri: em }, { merge: true }); publikoGrupin(grupi, em); return { ok: true }; } catch (e) { return gabim(e); }
      },
      // ---------- v246: pikat e përbashkëta të marketeve (pikat/{id}) ----------
      // { emri, lat, lng, krijuarNga, krijuarNgaEmri, krijuarSe, ndryshuarSe, emriNgaAdmini }. I lexon kushdo me llogari
      // (merchandiseri e njeh vetë marketin ku arrin); i krijon merchandiseri; emrin e ndryshon administratori (emriNgaAdmini)
      // ose krijuesi derisa s'e ka ndryshuar administratori; i fshin administratori.
      // cb(lista, { serveri }): v250 serveri = true kur lista vjen nga serveri (jo nga kopja e pajisjes): vetëm atëherë
      // një pikë që mungon është vërtet e fshirë
      // v252: me kopje në pajisje (degjoMeKopje): vetëm pikat e ndryshuara lexohen sa hapet Stoku
      degjoPikat: function (cb, cbGabim) {
        if (!uid()) return function () {};
        var ref = fs.collection(db, 'pikat');
        return degjoMeKopje(ref, fs.query(ref, fs.limit(3000)), 'stoku:kopja:pikat', cb, cbGabim);
      },
      shtoPiken: async function (m) {
        if (!uid() || !m || typeof m.lat !== 'number' || typeof m.lng !== 'number') return { ok: false };
        var id = 'p' + idERe().slice(0, 20), tani = Date.now();
        try {
          await fs.setDoc(fs.doc(db, 'pikat', id), { emri: String(m.emri || '').trim().slice(0, 60) || 'Market', lat: m.lat, lng: m.lng,
            krijuarNga: uid(), krijuarNgaEmri: emri(), krijuarSe: tani, ndryshuarSe: tani });
          return { ok: true, id: id };
        } catch (e) { return gabim(e); }
      },
      ndryshoPiken: async function (id, te, ngaAdmini) {
        if (!uid() || !id || !te) return { ok: false };
        var d = { ndryshuarSe: Date.now() };
        if (typeof te.emri === 'string') d.emri = te.emri.trim().slice(0, 60) || 'Market';
        if (typeof te.lat === 'number' && typeof te.lng === 'number') { d.lat = te.lat; d.lng = te.lng; }
        if (ngaAdmini) d.emriNgaAdmini = true;
        try { await fs.setDoc(fs.doc(db, 'pikat', id), d, { merge: true }); return { ok: true }; } catch (e) { return gabim(e); }
      },
      fshiPiken: async function (id) {
        if (!uid() || !id) return { ok: false };
        try { await fs.deleteDoc(fs.doc(db, 'pikat', id)); return { ok: true }; } catch (e) { return gabim(e); }
      },
      // ---------- v242: kërkimi i grupeve dhe kërkesat për t'u futur ----------
      // Lista publike (grupet_publike/{g}: emri i grupit dhe admini) e mban pronari i grupit; e lexon kushdo me llogari.
      publikoGrupin: function (g, emriG) { return publikoGrupin(g, emriG); },
      listaEGrupeve: async function () {
        if (!uid()) return { ok: false, lista: [] };
        try {
          var s = await fs.getDocs(fs.query(fs.collection(db, 'grupet_publike'), fs.limit(2000)));
          return { ok: true, lista: listaNga(s).filter(function (x) { return typeof x.emri === 'string' && x.emri; }) };
        } catch (e) { var g = gabim(e); g.lista = []; return g; }
      },
      // Grupi s'ekziston më (lista publike ka mbetur pas tij): e heq kushdo (rregullat e lejojnë vetëm atëherë)
      hiqGrupinPublik: async function (g) {
        try { await fs.deleteDoc(fs.doc(db, 'grupet_publike', g)); return { ok: true }; } catch (e) { return gabim(e); }
      },
      // Kërkesa ime: kerkesat_grupi/{g}_{uid}. Pronari e pranon me një ftesë (ftesat), që e pranon vetë aplikacioni im.
      dergoKerkesen: async function (gr) {
        if (!uid() || !gr || !gr.id) return { ok: false };
        // v243: jam ende anëtar i atij grupi (treguesi humbi nga gabimi i vjetër): kthehem menjëherë, pa kërkesë
        try {
          if ((await fs.getDoc(fs.doc(db, 'grupet', gr.id, 'anetaret', uid()))).exists()) { await vendosTreguesin(gr.id); return { ok: true, rikthyer: true }; }
        } catch (e) { /* s'jam anëtar (ose s'lexohet): vazhdon kërkesa */ }
        try {
          await fs.setDoc(fs.doc(db, 'kerkesat_grupi', gr.id + '_' + uid()), { gid: gr.id, grupiEmri: String(gr.emri || '').slice(0, 60), uid: uid(), emri: emri(), koha: Date.now() });
          njoftoPushGrupi('kerkese', gr.id + '_' + uid()); // v303
          return { ok: true };
        } catch (e) { return gabim(e); }
      },
      anuloKerkesen: async function (gid) {
        if (!uid() || !gid) return { ok: false };
        try { await fs.deleteDoc(fs.doc(db, 'kerkesat_grupi', gid + '_' + uid())); return { ok: true }; } catch (e) { return gabim(e); }
      },
      degjoKerkesatEMia: function (cb, cbGabim) {
        if (!uid()) return function () {};
        return fs.onSnapshot(fs.query(fs.collection(db, 'kerkesat_grupi'), fs.where('uid', '==', uid())), function (s) { cb(listaNga(s)); }, function (e) { if (cbGabim) cbGabim(e); });
      },
      degjoKerkesatEGrupit: function (cb, cbGabim) {
        if (!grupi) return function () {};
        return fs.onSnapshot(fs.query(fs.collection(db, 'kerkesat_grupi'), fs.where('gid', '==', grupi)), function (s) { cb(listaNga(s)); }, function (e) { if (cbGabim) cbGabim(e); });
      },
      // Pronari: pranimi = ftesë për atë llogari (v302: sipas uid-së së kërkesës) + fshirja e kërkesës (një batch);
      // refuzimi = vetëm fshirja
      pranoKerkesen: async function (k, emriGrupit) {
        if (!uid() || !grupi || !k || k.gid !== grupi || !/^[a-z0-9_.-]{3,40}$/.test(String(k.emri || '')) || !uidOk(k.uid)) return { ok: false };
        try {
          var b = fs.writeBatch(db);
          b.set(fs.doc(db, 'ftesat', grupi + '_' + k.uid), ftesa(k.uid, k.emri, emriGrupit || k.grupiEmri));
          b.delete(fs.doc(db, 'kerkesat_grupi', k.id));
          await b.commit();
          njoftoPushGrupi('ftese', grupi + '_' + k.uid); // v303: "Admini të pranoi" edhe me Stoku të mbyllur
          return { ok: true };
        } catch (e) { return gabim(e); }
      },
      refuzoKerkesen: async function (k) {
        if (!k || !k.id) return { ok: false };
        try { await fs.deleteDoc(fs.doc(db, 'kerkesat_grupi', k.id)); return { ok: true }; } catch (e) { return gabim(e); }
      },
      fshijKerkesatEMia: function () { return fshijKerkesatEMia(); },
      // Ftesa për një emër përdoruesi (pronari). I ftuari e sheh te Grupi dhe e pranon ose e refuzon.
      // v302: emri kthehet në uid (emrat/{emri}) dhe ftesa i lidhet asaj llogarie: id {grupi}_{uid}. v303: VETËM sipas
      // uid-së; pa emrat/{emri} (llogari që s'ekziston ose s'e ka hapur ende versionin e ri) → arsye 'pa-llogari'.
      // Administratori e jep uid-në direkt (lista e llogarive).
      ftoNeGrup: async function (perdoruesi, emriGrupit, uidP) {
        var p = String(perdoruesi || '').trim().toLowerCase().replace(/@stoku-app\.local$/, '');
        if (!uid() || !grupi) return { ok: false, arsye: 'pa-grup' };
        if (!/^[a-z0-9_.-]{3,40}$/.test(p)) return { ok: false, arsye: 'emri' };
        if (p === emri() || uidP === uid()) return { ok: false, arsye: 'vetja' };
        var u = uidOk(uidP) ? uidP : null;
        if (!u && fs.getDoc) {
          try { var s = await fs.getDoc(fs.doc(db, 'emrat', p)); if (s.exists() && uidOk(s.data().uid)) u = s.data().uid; } catch (e) { return gabim(e); }
        }
        if (!u) return { ok: false, arsye: 'pa-llogari' };
        if (u === uid()) return { ok: false, arsye: 'vetja' };
        try {
          await fs.setDoc(fs.doc(db, 'ftesat', grupi + '_' + u), ftesa(u, p, emriGrupit));
          njoftoPushGrupi('ftese', grupi + '_' + u); // v303
          return { ok: true };
        } catch (e) { return gabim(e); }
      },
      anuloFtesen: async function (id) {
        try { await fs.deleteDoc(fs.doc(db, 'ftesat', id)); return { ok: true }; } catch (e) { return gabim(e); }
      },
      degjoFtesatEGrupit: function (cb, cbGabim) {
        if (!grupi) return function () {};
        return fs.onSnapshot(fs.query(fs.collection(db, 'ftesat'), fs.where('gid', '==', grupi)), function (s) { cb(listaNga(s)); }, function (e) { if (cbGabim) cbGabim(e); });
      },
      // v303: ftesat vetëm sipas uid-së sime (s'ka më ftesa sipas emrit)
      degjoFtesatEMia: function (cb, cbGabim) {
        if (!uid()) return function () {};
        return fs.onSnapshot(fs.query(fs.collection(db, 'ftesat'), fs.where('uid', '==', uid())), function (s) { cb(listaNga(s)); }, function (e) { if (cbGabim) cbGabim(e); });
      },
      // Pranimi i ftesës. Së pari hyrja te grupi i ri (ftesa fshihet bashkë me të): nëse ftesa s'vlen më,
      // mbetesh ku ishe. Vetëm pastaj largohesh nga grupi i mëparshëm (fshiGrupinEVjeter: ishe i fundit aty).
      pranoFtesen: async function (f, fshiGrupinEVjeter, trashegimtari) {
        if (!uid() || !f || !f.gid) return { ok: false };
        veprimeNeGrup++;
        try {
          var b = fs.writeBatch(db);
          b.set(fs.doc(db, 'grupet', f.gid, 'anetaret', uid()), anetaresiaERe('anetar'));
          b.delete(fs.doc(db, 'ftesat', f.id));
          try { await b.commit(); }
          catch (e) {
            if (!eshteLeje(e)) return gabim(e);
            // Ftesa u anulua ose grupi u fshi ndërkohë
            try { await fs.deleteDoc(fs.doc(db, 'ftesat', f.id)); } catch (e2) { /* ok */ }
            return { ok: false, arsye: 'ftesa-skadoi' };
          }
          if (grupi && grupi !== f.gid) await largohu(!!fshiGrupinEVjeter, true, trashegimtari);
          await vendosTreguesin(f.gid);
          grupi = f.gid;
          fshijKerkesatEMia(); // v242
          shtoNeRadhe(['grupet', f.gid, 'feed'], { lloji: 'anetar-i-ri', anetariUid: uid(), anetariEmri: emri(), ftuarNga: f.ngaEmri || '', uid: uid(), emri: emri(), koha: Date.now() });
          return { ok: true, grupi: f.gid };
        } catch (e) { return gabim(e); } finally { veprimeNeGrup--; }
      },
      refuzoFtesen: async function (f) {
        try { await fs.deleteDoc(fs.doc(db, 'ftesat', f.id)); return { ok: true }; } catch (e) { return gabim(e); }
      },
      largohuNgaGrupi: function (fshiGrupin, trashegimtari) { return largohu(!!fshiGrupin, false, trashegimtari); },
      // Pronari: heq një anëtar (anëtarësia, përmbledhja e afateve dhe pajisjet e tij në grup)
      hiqNgaGrupi: async function (u) {
        if (!grupi || !u || u === uid()) return { ok: false };
        try {
          await fshijAnetaresine(grupi, u);
          try { await fs.deleteDoc(fs.doc(db, 'grupet', grupi, 'afatet', u)); } catch (e) { /* ok */ }
          try { await fs.deleteDoc(fs.doc(db, 'grupet', grupi, 'malli', u)); } catch (e) { /* ok: v335 */ }
          try {
            var s = await fs.getDocs(fs.query(fs.collection(db, 'grupet', grupi, 'push'), fs.where('uid', '==', u)));
            var ids = []; s.forEach(function (d) { ids.push(d.id); });
            for (var i = 0; i < ids.length; i++) await fs.deleteDoc(fs.doc(db, 'grupet', grupi, 'push', ids[i]));
          } catch (e) { /* ok */ }
          return { ok: true };
        } catch (e) { return gabim(e); }
      },
      // Pronari: 'pronar' | 'anetar'
      ndryshoRolin: async function (u, roli) {
        if (!grupi) return { ok: false };
        return perditesoAnetarin(u, { roli: roli === 'pronar' ? 'pronar' : 'anetar' });
      },

      // Anëtarët e grupit me praninë, në kohë reale
      degjoAnetaret: function (cb, cbGabim) {
        if (!grupi) return function () {};
        return fs.onSnapshot(fs.collection(db, 'grupet', grupi, 'anetaret'), function (s) {
          var lista = listaNga(s).map(function (x) {
            return { uid: x.id, emri: String(x.emri || x.id), aktivSe: x.aktivSe || x.hyriSe || 0, online: x.online === true, platforma: x.platforma || '',
              kycurSe: x.hyriSe || 0, roli: x.roli === 'pronar' ? 'pronar' : 'anetar', pronar: x.roli === 'pronar',
              admin: eshteUidAdmin(x.id) };
          });
          Fotot.vendosEmrat(lista);
          cb(lista);
        }, function (e) { if (cbGabim) cbGabim(e); });
      },
      // A është kjo llogari administratori? (true/false; null = pa llogari). v302: sipas uid-së (s'ndryshon kurrë),
      // si rregullat e Firestore-it; emri i përdoruesit mund të ndryshohet pa i humbur lejet.
      eshteAdmin: async function () {
        if (!uid()) return null;
        return eshteUidAdmin(uid());
      },
      // v302: emrat/{emri} → { uid }: që pronari i grupit ta ftojë personin sipas uid-së (jo sipas emrit). E shkruan
      // secili për veten kur hyn; kur emri ndryshon, i vjetri fshihet. Kthen true kur shkrimi u bë (ose s'duhej).
      // v311: pamja (tema + ngjyrat) ruhet te llogaria: perdoruesit/{uid}.pamja = { tema, e, c, t } (rregullat e `perdoruesit` e lejojnë
      // pronarin të shkruajë çdo fushë përveç `emri`), që të jetë e njëjtë në çdo pajisje (web tel, PC, Android)
      degjoPamjen: function (cb) {
        var u = uid();
        return fs.onSnapshot(fs.doc(db, 'perdoruesit', u), { includeMetadataChanges: true }, function (s) {
          var m = s.metadata || {};
          if (m.hasPendingWrites) return; // jehona e ndryshimit tim
          if (!s.exists() && m.fromCache) return;
          var x = s.exists() ? (s.data() || {}) : {};
          cb(x.pamja && typeof x.pamja === 'object' ? x.pamja : null, !!m.fromCache);
        }, function () { /* pa rregulla ose pa rrjet: pamja mbetet lokale */ });
      },
      ruajPamjen: function (p) { return fs.setDoc(fs.doc(db, 'perdoruesit', uid()), { pamja: p }, { merge: true }); },
      regjistroEmrin: async function (iMeparshmi) {
        var u = uid(), em = emri();
        if (!u || !/^[a-z0-9_.-]{3,40}$/.test(em) || !fs.getDoc) return false;
        try {
          var s = await fs.getDoc(fs.doc(db, 'emrat', em));
          // v309: emri i zënë nga një llogari tjetër s'mbishkruhet (rregullat s'e lejojnë më)
          if (!s.exists()) await fs.setDoc(fs.doc(db, 'emrat', em), { uid: u, ndryshuarSe: Date.now() });
        } catch (e) { return false; }
        // v309 (pronari): emri i mëparshëm s'fshihet më: mbetet i kësaj llogarie (askush tjetër s'e merr; ajo mund të kthehet te ai)
        return true;
      },
      // Administratori: të gjitha llogaritë (për "Llogaritë e tjera": fshirja, ftesa)
      degjoKrejtLlogarite: function (cb, cbGabim) {
        return fs.onSnapshot(fs.collection(db, 'perdoruesit'), function (s) {
          cb(listaNga(s).map(function (x) {
            return { uid: x.id, emri: x.perdoruesi || x.emri || x.id, kycurSe: x.kycurSe || 0, aktivSe: x.aktivSe || 0,
              krijuarSe: typeof x.krijuarSe === 'number' ? x.krijuarSe : 0, // v230: kur u regjistrua (llogaritë e reja)
              grupi: typeof x.grupi === 'string' ? x.grupi : null, admin: eshteUidAdmin(x.id),
              merchandiser: x.merchandiser === true }; // v241: "Punoj si merchandiser" kur u hap llogaria
          }));
        }, function (e) { if (cbGabim) cbGabim(e); });
      },
      // Administratori: fshin llogarinë komplet. Së pari shënohet te ekipa_fshire/{uid} (rregullat ia mbyllin çdo
      // qasje menjëherë, dhe aplikacioni i tij e fshin llogarinë e Firebase-it sapo hapet), pastaj fshihen krejt të
      // dhënat: dyqani (me pjesët dhe fletët), anëtarësia në grup, afatet e grupit, njoftimet dhe profili.
      // v309: administratori i zë emrat e vjetër të llogarive (emrat/{emri} → uid), që askush tjetër të mos i marrë;
      // një emër i zënë tashmë s'preket. → emrat e kryer (të zënë tani ose më parë); ata që dështuan provohen herën tjetër
      zeEmrat: async function (lista) {
        if (!uid() || !eshteUidAdmin(uid())) return [];
        var kryer = [];
        for (var i = 0; i < (lista || []).length; i++) {
          var x = lista[i];
          if (!x || !x.uid || !EMRI_I_VLEFSHEM.test(String(x.emri || ''))) continue;
          try {
            var ref = fs.doc(db, 'emrat', x.emri);
            var s = await fs.getDoc(ref);
            if (!s.exists()) await fs.setDoc(ref, { uid: x.uid, ndryshuarSe: Date.now() });
            kryer.push(x.emri);
          } catch (e) { /* rregullat para v309 ose pa internet */ }
        }
        return kryer;
      },
      fshijLlogarine: async function (u, emriTjeter) {
        if (!uid() || !u || u === uid()) return { ok: false };
        var gU = null;
        try { var pu = await fs.getDoc(fs.doc(db, 'perdoruesit', u)); gU = pu.exists() ? pu.data().grupi : null; } catch (e) { /* ok */ }
        try { await fs.setDoc(fs.doc(db, 'ekipa_fshire', u), { emri: emriTjeter || '', fshireSe: Date.now(), fshireNga: emri() }); }
        catch (e) { return gabim(e); }
        var mbetur = 0;
        async function fshij(ref) { try { await fs.deleteDoc(ref); } catch (e) { mbetur++; } }
        async function fshijKoleksionin(rruga) {
          try {
            var s = await fs.getDocs(fs.collection.apply(null, [db].concat(rruga)));
            var l = []; s.forEach(function (d) { l.push(d.id); });
            for (var i = 0; i < l.length; i++) await fshij(fs.doc.apply(null, [db].concat(rruga, [l[i]])));
          } catch (e) { mbetur++; }
        }
        async function fshijPyetjen(q) {
          try { var s = await fs.getDocs(q); var l = []; s.forEach(function (d) { l.push(d.ref); }); for (var i = 0; i < l.length; i++) await fshij(l[i]); }
          catch (e) { mbetur++; }
        }
        if (gU) {
          await fshij(fs.doc(db, 'grupet', gU, 'anetaret', u)); await fshij(fs.doc(db, 'grupet', gU, 'afatet', u)); try { await fshij(fs.doc(db, 'grupet', gU, 'malli', u)); } catch (e) { /* ok: v335 */ }
          try {
            var sp = await fs.getDocs(fs.query(fs.collection(db, 'grupet', gU, 'push'), fs.where('uid', '==', u)));
            var pp = []; sp.forEach(function (d) { pp.push(d.id); });
            for (var j = 0; j < pp.length; j++) await fshij(fs.doc(db, 'grupet', gU, 'push', pp[j]));
          } catch (e) { /* ok */ }
          // Ishte pronari i vetëm: pronar bëhet anëtari më i vjetër (përndryshe askush s'mund të ftojë a të heqë)
          try {
            var mbet = listaNga(await fs.getDocs(fs.collection(db, 'grupet', gU, 'anetaret')));
            // v384: ishte i vetmi: grupi fshihet krejt (më parë mbetej përgjithmonë, pa asnjë anëtar, edhe te "Hyr në një grup")
            if (!mbet.length && gU !== 'ekipa' && gU !== grupi) {
              var nen = ['feed', 'kujtesa', 'push', 'afatet', 'malli'];
              for (var ni = 0; ni < nen.length; ni++) await fshijKoleksionin(['grupet', gU, nen[ni]]);
              await fshijPyetjen(fs.query(fs.collection(db, 'ftesat'), fs.where('gid', '==', gU)));
              await fshijPyetjen(fs.query(fs.collection(db, 'kerkesat_grupi'), fs.where('gid', '==', gU)));
              await fshij(fs.doc(db, 'grupet_publike', gU));
              await fshij(fs.doc(db, 'grupet', gU));
            }
            if (mbet.length && !mbet.some(function (x) { return x.roli === 'pronar'; })) {
              mbet.sort(function (x, y) { return (x.hyriSe || 0) - (y.hyriSe || 0); });
              await fs.setDoc(fs.doc(db, 'grupet', gU, 'anetaret', mbet[0].id), { roli: 'pronar' }, { merge: true });
            }
          } catch (e) { /* ok */ }
        }
        if (grupi && grupi !== gU) { try { await fs.deleteDoc(fs.doc(db, 'grupet', grupi, 'anetaret', u)); } catch (e) { /* ok */ } }
        try { await fs.deleteDoc(fs.doc(db, 'ekipa_anetaret', u)); } catch (e) { /* ok */ }
        try { await fs.deleteDoc(fs.doc(db, 'ekipa_afatet', u)); } catch (e) { /* ok */ }
        // Ftesat në pritje për këtë llogari (v302: sipas uid-së) dhe për këtë emër: emri lirohet, dhe një llogari e re me
        // të njëjtin emër s'duhet t'i gjejë
        var pyetjet = [fs.where('uid', '==', u)];
        if (emriTjeter) pyetjet.push(fs.where('perdoruesi', '==', emriTjeter));
        for (var q = 0; q < pyetjet.length; q++) {
          try {
            var sf = await fs.getDocs(fs.query(fs.collection(db, 'ftesat'), pyetjet[q]));
            var ff = []; sf.forEach(function (d) { ff.push(d.id); });
            for (var k = 0; k < ff.length; k++) await fshij(fs.doc(db, 'ftesat', ff[k]));
          } catch (e) { /* ok */ }
        }
        // v309: emrat e kësaj llogarie (i tanishmi dhe të vjetrit) lirohen: vetëm fshirja nga administratori i liron
        try {
          var se = await fs.getDocs(fs.query(fs.collection(db, 'emrat'), fs.where('uid', '==', u)));
          var ee = []; se.forEach(function (d) { ee.push(d.id); });
          for (var m = 0; m < ee.length; m++) await fshij(fs.doc(db, 'emrat', ee[m]));
        } catch (e) { /* rregullat para v309 */ }
        if (emriTjeter) {
          try { var se = await fs.getDoc(fs.doc(db, 'emrat', emriTjeter)); if (se.exists() && se.data().uid === u) await fshij(fs.doc(db, 'emrat', emriTjeter)); } catch (e) { /* ok */ }
        }
        try { // v384: edhe skedarët për PC-në (me copat e tyre)
          var skd = listaNga(await fs.getDocs(fs.collection(db, 'dyqane', u, 'skedaret')));
          for (var si = 0; si < skd.length; si++) { await fshijKoleksionin(['dyqane', u, 'skedaret', skd[si].id, 'pjeset']); await fshij(fs.doc(db, 'dyqane', u, 'skedaret', skd[si].id)); }
        } catch (e) { mbetur++; }
        await fshijKoleksionin(['dyqane', u, 'pjeset']);
        await fshijKoleksionin(['dyqane', u, 'fletet']);
        await fshij(fs.doc(db, 'dyqane', u));
        await fshijKoleksionin(['perdoruesit', u, 'njoftimet']);
        await fshijKoleksionin(['perdoruesit', u, 'pajisjet']); // v384: lista "Pajisjet e mia"
        await fshij(fs.doc(db, 'perdoruesit', u));
        // v230: lejet e llogarisë (pa rregullat v230 s'fshihen, por s'pengojnë: llogaria s'ekziston më)
        try { await fs.deleteDoc(fs.doc(db, 'lejet', u)); } catch (e) { /* ok */ }
        try { await fs.deleteDoc(fs.doc(db, 'kujtesa_pritje', u)); } catch (e) { /* ok: v242 */ }
        try { // v242: kërkesat e saj për grupe
          var sk = await fs.getDocs(fs.query(fs.collection(db, 'kerkesat_grupi'), fs.where('uid', '==', u)));
          var kk = []; sk.forEach(function (d) { kk.push(d.id); });
          for (var q = 0; q < kk.length; q++) await fshij(fs.doc(db, 'kerkesat_grupi', kk[q]));
        } catch (e) { /* ok */ }
        // v344 (Worker 174): edhe te serveri i njoftimeve: fotoja e profilit, njoftimi ditor, ora e lidhur (Worker-i i vjetër: s'ka këtë rrugë)
        try { await thirrPush('/admin/fshi', { uid: u }); } catch (e) { /* pa internet / Worker i vjetër */ }
        return { ok: true, mbetur: mbetur };
      },
      // v351 (Google Play, pronari 21.11.2026): përdoruesi e fshin VETË llogarinë e vet (Cilësimet → Llogaria → Fshi llogarinë).
      // Së pari shënimi ekipa_fshire/{uid} (fshireNga 'vete'): rregullat ia mbyllin menjëherë çdo shkrim (edhe pajisjeve të tjera, që
      // dalin vetë si te fshirja nga administratori), pastaj fshihen të dhënat e saj (rregullat v351 e lejojnë fshirjen e vetes edhe pas
      // shënimit). Grupi: kur je admini, admin bëhet anëtari më i vjetër; kur je i vetmi, grupi fshihet. Emrat e përdoruesit (emrat/)
      // mbeten të rezervuar (askush tjetër s'i merr; vetëm administratori i liron). Administratori s'mund ta fshijë veten.
      fshijLlogarineTime: async function () {
        var u = uid();
        if (!u || eshteUidAdmin(u)) return { ok: false, arsye: 'admin' };
        var gU = grupi;
        try { var pu = await fs.getDoc(fs.doc(db, 'perdoruesit', u)); if (pu.exists() && pu.data().grupi) gU = pu.data().grupi; } catch (e) { /* ok */ }
        try { await fs.setDoc(fs.doc(db, 'ekipa_fshire', u), { emri: emri(), fshireSe: Date.now(), fshireNga: 'vete' }); }
        catch (e) { return gabim(e); }
        var mbetur = 0;
        async function fshij(ref) { try { await fs.deleteDoc(ref); } catch (e) { mbetur++; } }
        async function fshijPyetjen(q) {
          try { var s = await fs.getDocs(q); var l = []; s.forEach(function (d) { l.push(d.ref); }); for (var i = 0; i < l.length; i++) await fshij(l[i]); }
          catch (e) { mbetur++; }
        }
        var grupet = [gU, grupi].filter(function (g, i, l) { return g && l.indexOf(g) === i; });
        for (var gi = 0; gi < grupet.length; gi++) {
          var g = grupet[gi];
          var anet = [];
          try { anet = listaNga(await fs.getDocs(fs.collection(db, 'grupet', g, 'anetaret'))); } catch (e) { continue; } // s'je më anëtar
          var une = anet.filter(function (x) { return x.id === u; })[0];
          if (!une) continue;
          var tjeret = anet.filter(function (x) { return x.id !== u; });
          await fshijPyetjen(fs.query(fs.collection(db, 'grupet', g, 'push'), fs.where('uid', '==', u)));
          await fshijPyetjen(fs.query(fs.collection(db, 'grupet', g, 'feed'), fs.where('uid', '==', u)));
          await fshij(fs.doc(db, 'grupet', g, 'afatet', u));
          await fshij(fs.doc(db, 'grupet', g, 'malli', u));
          if (une.roli === 'pronar' && !tjeret.length) {
            // I vetmi në grup: grupi fshihet krejt (aktiviteti, kujtesa, kërkesat, ftesat, kërkimi publik)
            var nen = ['feed', 'kujtesa', 'push', 'afatet', 'malli'];
            for (var ni = 0; ni < nen.length; ni++) await fshijPyetjen(fs.collection(db, 'grupet', g, nen[ni]));
            await fshijPyetjen(fs.query(fs.collection(db, 'ftesat'), fs.where('gid', '==', g)));
            await fshijPyetjen(fs.query(fs.collection(db, 'kerkesat_grupi'), fs.where('gid', '==', g)));
            await fshij(fs.doc(db, 'grupet_publike', g));
            await fshij(fs.doc(db, 'grupet', g));
          } else if (une.roli === 'pronar' && !tjeret.some(function (x) { return x.roli === 'pronar'; })) {
            tjeret.sort(function (x, y) { return (x.hyriSe || 0) - (y.hyriSe || 0); });
            try { await fs.setDoc(fs.doc(db, 'grupet', g, 'anetaret', tjeret[0].id), { roli: 'pronar' }, { merge: true }); } catch (e) { mbetur++; }
          }
          await fshij(fs.doc(db, 'grupet', g, 'anetaret', u));
        }
        try { await fs.deleteDoc(fs.doc(db, 'ekipa_anetaret', u)); } catch (e) { /* ok */ }
        try { await fs.deleteDoc(fs.doc(db, 'ekipa_afatet', u)); } catch (e) { /* ok */ }
        await fshijPyetjen(fs.query(fs.collection(db, 'ftesat'), fs.where('uid', '==', u)));
        await fshijPyetjen(fs.query(fs.collection(db, 'kerkesat_grupi'), fs.where('uid', '==', u)));
        try { // skedarët për PC-në (me copat e tyre)
          var sk = await fs.getDocs(fs.collection(db, 'dyqane', u, 'skedaret')); var skl = []; sk.forEach(function (d) { skl.push(d.id); });
          for (var si = 0; si < skl.length; si++) { await fshijPyetjen(fs.collection(db, 'dyqane', u, 'skedaret', skl[si], 'pjeset')); await fshij(fs.doc(db, 'dyqane', u, 'skedaret', skl[si])); }
        } catch (e) { /* ok */ }
        await fshijPyetjen(fs.collection(db, 'dyqane', u, 'pjeset'));
        await fshijPyetjen(fs.collection(db, 'dyqane', u, 'fletet'));
        await fshij(fs.doc(db, 'dyqane', u));
        await fshijPyetjen(fs.collection(db, 'perdoruesit', u, 'njoftimet'));
        await fshijPyetjen(fs.collection(db, 'perdoruesit', u, 'pajisjet'));
        await fshij(fs.doc(db, 'perdoruesit', u));
        try { await fs.deleteDoc(fs.doc(db, 'lejet', u)); } catch (e) { /* ok */ }
        try { await fs.deleteDoc(fs.doc(db, 'kujtesa_pritje', u)); } catch (e) { /* ok */ }
        // Worker 176: edhe te serveri i njoftimeve (fotoja e profilit, njoftimi ditor, ora e lidhur)
        try { await thirrPush('/admin/fshi', { uid: u }); } catch (e) { /* pa internet / Worker i vjetër */ }
        return { ok: true, mbetur: mbetur };
      },
      // Kjo llogari u fshi nga administratori? cb() thirret sapo shënimi ekziston (edhe kur je duke punuar)
      degjoFshirjen: function (cb) {
        if (!uid()) return function () {};
        return fs.onSnapshot(fs.doc(db, 'ekipa_fshire', uid()), function (s) { if (s.exists()) cb(s.data() || {}); },
          function () { /* rregullat e vjetra: ekipa_fshire s'lexohet — s'ka fshirje */ });
      },
      // Administratori, një herë: grupi i vjetër → grupi "ekipa" (anëtarët e pranuar, aktiviteti, përmbledhjet).
      // Shënohet te perdoruesit/{admin}.grupetMigruarSe, që të mos përsëritet (p.sh. pasi të jetë larguar qëllimisht).
      migroEkipenEVjeter: async function () {
        if (!uid()) return { ok: false };
        try {
          var une = await fs.getDoc(fs.doc(db, 'perdoruesit', uid()));
          if (une.exists() && une.data().grupetMigruarSe) return { ok: true, n: 0, bere: true };
          var g = GRUPI_I_VJETER, tani = Date.now();
          var ekz = await fs.getDoc(fs.doc(db, 'grupet', g));
          if (!ekz.exists()) await fs.setDoc(fs.doc(db, 'grupet', g), { emri: 'Ekipa', pronarUid: uid(), pronarEmri: emri(), krijuarSe: tani, migruarSe: tani });
          await fs.setDoc(fs.doc(db, 'grupet', g, 'anetaret', uid()), anetaresiaERe('pronar'));
          var an = await fs.getDocs(fs.collection(db, 'ekipa_anetaret'));
          var lista = []; an.forEach(function (d) { if (d.id !== uid()) lista.push({ uid: d.id, te: d.data() || {} }); });
          for (var i = 0; i < lista.length; i += 400) {
            var b = fs.writeBatch(db);
            lista.slice(i, i + 400).forEach(function (a) { b.set(fs.doc(db, 'grupet', g, 'anetaret', a.uid), { emri: a.te.emri || a.uid, roli: 'anetar', hyriSe: a.te.pranuarSe || tani }, { merge: true }); });
            await b.commit();
          }
          var nFeed = 0, nAfate = 0;
          try { nFeed = await kopjoKoleksionin('ekipa_feed', 'feed', 150, true); } catch (e) { /* ok */ }
          try { nAfate = await kopjoKoleksionin('ekipa_afatet', 'afatet', 400, false); } catch (e) { /* ok */ }
          await fs.setDoc(fs.doc(db, 'perdoruesit', uid()), { grupi: g, grupetMigruarSe: tani }, { merge: true });
          grupi = g;
          return { ok: true, n: lista.length, feed: nFeed, afate: nAfate };
        } catch (e) { return gabim(e); }
      },

      // Kërkesë që një koleg (ose i gjithë grupi) ta heqë nga rafti një produkt (edhe pa afat në Stoku).
      // Ngjarja te aktiviteti + njoftim te zilja e secilit marrës; Worker-i dërgon push (/kerkese).
      kerkoHeqjen: function (k, listaUid) {
        var produktet = listaEKerkeses(k);
        if (!produktet.length || !uid() || !grupi) return Promise.resolve({ ok: false, arsye: 'bosh' });
        var produkti = produktet[0].produkti, barkodi = produktet[0].barkodi; // për kërkesat e para (pa listë)
        var shenim = String(k.shenim || '').trim().slice(0, 300), koha = Date.now();
        var ng = shtoNeRadhe(rrG('feed'), { lloji: 'kerkese-heqje', uid: uid(), emri: emri(), koha: koha, produkti: produkti,
          barkodi: barkodi, produktet: produktet, shenim: shenim, perUid: k.perUid || '', perEmri: k.perEmri || '' });
        (listaUid || []).forEach(function (u) {
          if (u === uid()) return;
          shtoNeRadhe(['perdoruesit', u, 'njoftimet'], { lloji: 'kerkese-heqje', kerkeseId: ng.id, produkti: produkti, barkodi: barkodi,
            produktet: produktet, shenim: shenim, perKrejt: !k.perUid, grupi: grupi, uid: uid(), emri: emri(), koha: koha, lexuar: false });
        });
        return pritPak(ng);
      },
      // Marrësi e shënon të kryer: njoftimi i vet (kryer), ngjarje te aktiviteti dhe njoftim te ai që e kërkoi
      kryejKerkesen: async function (nj) {
        if (!uid() || !nj || !nj.id) return { ok: false };
        var koha = Date.now();
        // Pa internet Firestore-i s'kthen gabim, pret pa fund: shënimi kalon nga radha (pritet pak, pastaj vazhdohet;
        // dërgohet edhe nëse aplikacioni mbyllet para se të kthehet interneti)
        var r0 = await pritPak(shtoNeRadhe(['perdoruesit', uid(), 'njoftimet'], { kryer: true, kryerSe: koha, lexuar: true }, { id: nj.id, perditeso: true }));
        if (!r0.ok && !/not-found/.test(String(r0.kodi))) return r0; // njoftimi u fshi ndërkohë: vazhdohet
        if (!grupi) return { ok: true };
        var te = { kerkeseId: nj.kerkeseId || '', produkti: nj.produkti || '', barkodi: nj.barkodi || '', produktet: listaEKerkeses(nj) };
        if (nj.uid && nj.uid !== uid()) shtoNeRadhe(['perdoruesit', nj.uid, 'njoftimet'], Object.assign({ lloji: 'kerkese-kryer', grupi: grupi, uid: uid(), emri: emri(), koha: koha, lexuar: false }, te));
        return pritPak(shtoNeRadhe(rrG('feed'), Object.assign({ lloji: 'kerkese-kryer', uid: uid(), emri: emri(), koha: koha,
          kerkuesUid: nj.uid || '', kerkuesEmri: nj.emri || '' }, te)));
      },
      // v297: afat për një koleg: njoftim te zilja e tij (Prano / Refuzo). Push-in e dërgon Worker-i (/njoftim), i cili e
      // regjistron edhe për kthimin pas 10 ditëve.
      dergoAfatKolegut: function (perUid, afat) {
        if (!uid() || !grupi || !perUid || perUid === uid()) return Promise.resolve({ ok: false, arsye: 'bosh' });
        return pritPak(shtoNeRadhe(['perdoruesit', perUid, 'njoftimet'], { lloji: 'afat-dergim', afat: afatiPerKolegun(afat), grupi: grupi,
          uid: uid(), emri: emri(), koha: Date.now(), lexuar: false }));
      },
      // Kolegu vendos: njoftimi i vet (vendim) + njoftim te dërguesi. Refuzimi = 'afat-kthyer' (id e caktuar: nëse e ka
      // kthyer ndërkohë Worker-i, ky shkrim refuzohet nga rregullat dhe s'ka dyfishim).
      vendosPerAfatin: async function (nj, pranoj) {
        if (!uid() || !nj || !nj.id) return { ok: false };
        try { // vendimi i dhënë ndërkohë (pajisja tjetër, ose Worker-i pas 10 ditëve)
          var s = await Promise.race([fs.getDoc(fs.doc(db, 'perdoruesit', uid(), 'njoftimet', nj.id)), new Promise(function (r) { setTimeout(function () { r(null); }, 4000); })]);
          if (s && !s.exists()) return { ok: false, arsye: 'fshire' };
          var v0 = s && s.data().vendim;
          if (v0) return { ok: false, arsye: v0 };
        } catch (e) { /* pa internet: vazhdohet, kalon nga radha */ }
        var koha = Date.now();
        var r0 = await pritPak(shtoNeRadhe(['perdoruesit', uid(), 'njoftimet'], { vendim: pranoj ? 'pranuar' : 'refuzuar', vendosurSe: koha, lexuar: true }, { id: nj.id, perditeso: true }));
        if (!r0.ok) return r0;
        var g = grupi || nj.grupi;
        if (nj.uid && nj.uid !== uid() && g) {
          var te = { grupi: g, uid: uid(), emri: emri(), koha: koha, lexuar: false, dergimId: nj.id, afat: afatiPerKolegun(nj.afat) };
          if (pranoj) shtoNeRadhe(['perdoruesit', nj.uid, 'njoftimet'], Object.assign({ lloji: 'afat-pranuar' }, te), { id: idPranimit(nj.id) });
          else shtoNeRadhe(['perdoruesit', nj.uid, 'njoftimet'], Object.assign({ lloji: 'afat-kthyer', arsye: 'refuzoi' }, te), { id: idKthimit(nj.id) });
        }
        return { ok: true };
      },
      // Dërguesi: afati i kthyer u fut te afatet e mia (që pajisja tjetër të mos e fusë sërish)
      shenoAfatinTeKthyer: function (id) {
        if (!uid() || !id) return Promise.resolve({ ok: false });
        return pritPak(shtoNeRadhe(['perdoruesit', uid(), 'njoftimet'], { zbatuar: true }, { id: id, perditeso: true }));
      },
      // Dërguesi, rezervë kur Worker-i s'e ktheu: njoftimi te kolegu (rregullat ia lejojnë `get` atij që e shkroi) dhe
      // pranimi te zilja ime. { ok, njoftimi: obj|null, pranuar: bool }
      kontrolloDergimin: async function (perUid, id) {
        if (!uid() || !perUid || !id) return { ok: false };
        try {
          var s = null;
          // Rregullat: dërguesi e lexon njoftimin e vet; kur kolegu e ka fshirë, leximi refuzohet ("permission-denied")
          try { s = await fs.getDoc(fs.doc(db, 'perdoruesit', perUid, 'njoftimet', id)); }
          catch (e1) { if (!/permission-denied/.test(String(e1 && e1.code))) throw e1; }
          if (s && s.exists()) return { ok: true, njoftimi: s.data(), pranuar: false };
          var p = await fs.getDoc(fs.doc(db, 'perdoruesit', uid(), 'njoftimet', idPranimit(id)));
          return { ok: true, njoftimi: null, pranuar: p.exists() };
        } catch (e) { return gabim(e); }
      },
      // Pronari vendos për heqjen e një kolegu: njoftimi i vet (vendim), njoftim te kolegu dhe ngjarje te aktiviteti
      vendosPerHeqjen: async function (nj, pranoj) {
        if (!uid() || !nj || !nj.id) return { ok: false };
        var koha = Date.now(), lloji = pranoj ? 'heqje-pranuar' : 'heqje-refuzuar';
        var r0 = await pritPak(shtoNeRadhe(['perdoruesit', uid(), 'njoftimet'], { vendim: pranoj ? 'pranuar' : 'refuzuar', vendosurSe: koha, lexuar: true }, { id: nj.id, perditeso: true }));
        if (!r0.ok && !/not-found/.test(String(r0.kodi))) return r0; // njoftimi u fshi ndërkohë: vazhdohet
        if (!grupi) return { ok: true };
        var te = { afatId: nj.afatId || '', produkti: nj.produkti || '', barkodi: nj.barkodi || '', data: nj.data || '' };
        if (nj.uid && nj.uid !== uid()) shtoNeRadhe(['perdoruesit', nj.uid, 'njoftimet'], Object.assign({ lloji: lloji, grupi: grupi, uid: uid(), emri: emri(), koha: koha, lexuar: false }, te));
        return pritPak(shtoNeRadhe(rrG('feed'), Object.assign({ lloji: lloji, uid: uid(), emri: emri(), koha: koha, pronariUid: uid(),
          kerkuesUid: nj.uid || '', kerkuesEmri: nj.emri || '' }, te)));
      },
      // Fshin të gjithë aktivitetin e grupit ('feed')
      pastroKoleksionin: async function (k) {
        if (!grupi || k !== 'feed') return { ok: false, n: 0 };
        try { return { ok: true, n: await pastroKol(rrG(k)) }; } catch (e) { var g = gabim(e); g.n = 0; return g; }
      },
      // Përmbledhja e afateve të një kolegu, pasi administratori ia ndryshoi afatet
      publikoAfatetPer: async function (u, emriPronarit, afatet) {
        if (!grupi) return { ok: false };
        try { await fs.setDoc(fs.doc(db, 'grupet', grupi, 'afatet', u), { uid: u, emri: emriPronarit || '', afatet: afatet, ndryshuarSe: Date.now() }); return { ok: true }; } catch (e) { return gabim(e); }
      },

      // ---------- Përmbledhja e afateve (grupet/{g}/afatet/{uid}) ----------
      publikoAfatet: async function (afatet) {
        if (!uid()) return { ok: false, arsye: 'pa-hyrje' };
        if (!grupi) return { ok: false, arsye: 'pa-grup' };
        try {
          await fs.setDoc(fs.doc(db, 'grupet', grupi, 'afatet', uid()), { uid: uid(), emri: emri(), afatet: afatet, ndryshuarSe: Date.now() });
          return { ok: true };
        } catch (e) { return gabim(e); }
      },
      // ---------- v335: malli i secilit për kolegët (grupet/{g}/malli/{uid}: p = [[barkodi, emri, sasia, furnizuesi, folderi], ...]) ----------
      publikoMallin: async function (p) {
        if (!uid()) return { ok: false, arsye: 'pa-hyrje' };
        if (!grupi) return { ok: false, arsye: 'pa-grup' };
        try { await fs.setDoc(fs.doc(db, 'grupet', grupi, 'malli', uid()), { uid: uid(), emri: emri(), p: p, ndryshuarSe: Date.now() }); return { ok: true }; } catch (e) { return gabim(e); }
      },
      // { uid: { emri, p, ndryshuarSe } }, në kohë reale
      degjoMallinEGrupit: function (cb, cbGabim) {
        if (!grupi) return function () {};
        return fs.onSnapshot(fs.collection(db, 'grupet', grupi, 'malli'), function (s) {
          var m = {};
          s.forEach(function (d) { var x = d.data() || {}; m[d.id] = { emri: String(x.emri || ''), p: Array.isArray(x.p) ? x.p : [], ndryshuarSe: x.ndryshuarSe || 0 }; });
          cb(m);
        }, function (e) { if (cbGabim) cbGabim(e); });
      },
      // { uid: { emri, afatet, ndryshuarSe } }, në kohë reale
      degjoAfatetEEkipes: function (cb, cbGabim) {
        if (!grupi) return function () {};
        return fs.onSnapshot(fs.collection(db, 'grupet', grupi, 'afatet'), function (s) {
          var m = {};
          s.forEach(function (d) { var x = d.data() || {}; m[d.id] = { emri: String(x.emri || ''), afatet: afatetEPastra(x.afatet), ndryshuarSe: x.ndryshuarSe || 0 }; });
          cb(m);
        }, function (e) { if (cbGabim) cbGabim(e); });
      },

      // ---------- Aktiviteti ----------
      shtoNgjarje: function (ng) {
        if (!uid() || !grupi) return Promise.resolve({ ok: false, arsye: 'pa-grup' });
        return pritPak(shtoNeRadhe(rrG('feed'), Object.assign({}, ng, { uid: uid(), emri: emri(), koha: kohaENgjarjes(ng && ng.koha, Date.now()) })));
      },
      degjoNgjarjet: function (cb, n, cbGabim) {
        if (!grupi) return function () {};
        var q = fs.query(fs.collection(db, 'grupet', grupi, 'feed'), fs.orderBy('koha', 'desc'), fs.limit(n || 150));
        return fs.onSnapshot(q, function (s) { cb(paLajmerime(listaNga(s))); }, function (e) { if (cbGabim) cbGabim(e); });
      },

      // ---------- Njoftimet push ----------
      pushMbeshtetet: pushMbeshtetet,
      aktivizoPush: aktivizoPush,
      caktivizoPush: caktivizoPush, pastroOrarinEJetim: pastroOrarinEJetim, lejoPushinEGrupit: lejoPushinEGrupit,
      pushAktiv: pushAktiv, pushPerNjoftimet: pushPerNjoftimet,
      orariIm: orariIm, vendosOrarin: vendosOrarin, dergoAfatetPerOrarin: dergoAfatetPerOrarin, lidhOren: lidhOren, oretELidhura: oretELidhura, shkeputOrenNgaTel: shkeputOrenNgaTel, emriTeOret: emriTeOret, merrHeqjetNgaOra: merrHeqjetNgaOra, pastroHeqjetNgaOra: pastroHeqjetNgaOra, statusiIOrarit: statusiIOrarit, provoKV: provoKV, rinovoOrarinNesesMungon: rinovoOrarinNesesMungon, orariPunon: orariPunon, kontrolloServerin: kontrolloServerin, VERSIONI_WORKER: 178,

      // ---------- Kujtesa e produkteve e grupit (v197): grupet/{g}/kujtesa/{p0..p9, px} → { p: { barkodi: {e,f,k,a,m,x} } } ----------
      // E ndarë sipas shifrës së fundit të barkodit (çdo dokument ≤ 1 MB), që të nxërë dhjetëra mijëra produkte.
      // v252: me kopje në pajisje (degjoMeKopje, vetëm për këtë grup): vetëm pjesët e ndryshuara lexohen sa hapet Stoku
      degjoKujtesen: function (cb, cbGabim) {
        if (!grupi) return function () {};
        var ref = fs.collection(db, 'grupet', grupi, 'kujtesa');
        return degjoMeKopje(ref, ref, 'stoku:kopja:grupi', function (l, info) {
          var h = {};
          l.forEach(function (d) { var p = d.p; if (p && typeof p === 'object') Object.keys(p).forEach(function (b) { h[b] = p[b]; }); });
          cb(h, info);
        }, cbGabim, grupi);
      },
      // setDoc me merge: të gjitha fushat e hyrjes shkruhen (a/m/x 0 ose 1), që bashkimi të mos lërë mbetje të hyrjes së vjetër
      ruajKujtesen: async function (hyrjet) {
        if (!uid() || !grupi) return { ok: false, arsye: 'pa-grup' };
        var pjeset = {};
        Object.keys(hyrjet || {}).forEach(function (b) { var k = pjesaEKujteses(b); (pjeset[k] = pjeset[k] || {})[b] = hyrjet[b]; });
        try {
          var g = grupi;
          await Promise.all(Object.keys(pjeset).map(function (k) { return fs.setDoc(fs.doc(db, 'grupet', g, 'kujtesa', k), { p: pjeset[k], ndryshuarSe: Date.now() }, { merge: true }); }));
          return { ok: true };
        } catch (e) { return gabim(e); }
      },

      // ---------- v242: regjistri i përbashkët i Stoku-t (të gjitha llogaritë, edhe pa grup) ----------
      // kujtesa/{p0..p9, px}: produktet dhe furnizuesit e kontrolluar nga administratori; e lexon kushdo, e shkruan vetëm ai.
      // kujtesa_pritje/{uid}: çfarë mëson/shkruan secili (pa kontroll ende); e lexon vetëm ai dhe administratori.
      // v252: me kopje në pajisje (degjoMeKopje): vetëm pjesët e ndryshuara lexohen sa hapet Stoku
      degjoRegjistrin: function (cb, cbGabim) {
        if (!uid()) return function () {};
        var ref = fs.collection(db, 'kujtesa');
        return degjoMeKopje(ref, ref, 'stoku:kopja:regjistri', function (l, info) {
          var h = {};
          l.forEach(function (d) { var p = d.p; if (p && typeof p === 'object') Object.keys(p).forEach(function (b) { h[b] = p[b]; }); });
          cb(h, info);
        }, cbGabim);
      },
      ruajRegjistrin: async function (hyrjet) {
        if (!uid()) return { ok: false };
        var pjeset = {};
        Object.keys(hyrjet || {}).forEach(function (b) { var k = pjesaEKujteses(b); (pjeset[k] = pjeset[k] || {})[b] = hyrjet[b]; });
        try {
          await Promise.all(Object.keys(pjeset).map(function (k) { return fs.setDoc(fs.doc(db, 'kujtesa', k), { p: pjeset[k], ndryshuarSe: Date.now() }, { merge: true }); }));
          return { ok: true };
        } catch (e) { return gabim(e); }
      },
      // Pritja ime zëvendësohet krejt (pa merge): çfarë u kontrollua ose u fshi nga administratori del vetë prej saj
      ruajPritjen: async function (hyrjet) {
        if (!uid()) return { ok: false };
        try { await fs.setDoc(fs.doc(db, 'kujtesa_pritje', uid()), { p: hyrjet || {}, emri: emri(), ndryshuarSe: Date.now() }); return { ok: true }; } catch (e) { return gabim(e); }
      },
      // Administratori: pritja e të gjitha llogarive, në kohë reale: cb([{ id (uid), emri, p }])
      degjoPritjet: function (cb, cbGabim) {
        if (!uid()) return function () {};
        return fs.onSnapshot(fs.collection(db, 'kujtesa_pritje'), function (s) { cb(listaNga(s)); }, function (e) { if (cbGabim) cbGabim(e); });
      },

      // ---------- Njoftimet personale (vetëm brenda grupit: rregullat e kontrollojnë me fushën `grupi`) ----------
      dergoNjoftim: function (pronariUid, nj) {
        if (!uid()) return Promise.resolve({ ok: false, arsye: 'pa-hyrje' });
        if (!grupi) return Promise.resolve({ ok: false, arsye: 'pa-grup' });
        return pritPak(shtoNeRadhe(['perdoruesit', pronariUid, 'njoftimet'], Object.assign({}, nj, { grupi: grupi, uid: uid(), emri: emri(), koha: Date.now(), lexuar: false })));
      },
      degjoNjoftimetEPalexuara: function (cb, cbGabim) {
        if (!uid()) return function () {};
        var q = fs.query(fs.collection(db, 'perdoruesit', uid(), 'njoftimet'), fs.where('lexuar', '==', false));
        return fs.onSnapshot(q, function (s) { cb(paLajmerime(listaNga(s))); }, function (e) { if (cbGabim) cbGabim(e); });
      },
      merrNjoftimet: async function (n) {
        if (!uid()) return { ok: false, lista: [] };
        try {
          var s = await fs.getDocs(fs.query(fs.collection(db, 'perdoruesit', uid(), 'njoftimet'), fs.orderBy('koha', 'desc'), fs.limit(n || 40)));
          return { ok: true, lista: paLajmerime(listaNga(s)) };
        } catch (e) { var g = gabim(e); g.lista = []; return g; }
      },
      shenoTeLexuara: async function (ids) {
        if (!uid() || !ids || !ids.length) return { ok: true };
        try {
          var b = fs.writeBatch(db);
          ids.slice(0, 400).forEach(function (id) { b.update(fs.doc(db, 'perdoruesit', uid(), 'njoftimet', id), { lexuar: true }); });
          await b.commit();
          return { ok: true };
        } catch (e) {
          if (!/not-found/.test(String(e && e.code))) return gabim(e);
          // Një njoftim u fshi ndërkohë (p.sh. nga pajisja tjetër): të tjerët shënohen një nga një
          var gab = null;
          await Promise.all(ids.slice(0, 400).map(function (id) {
            var b1 = fs.writeBatch(db);
            b1.update(fs.doc(db, 'perdoruesit', uid(), 'njoftimet', id), { lexuar: true });
            return b1.commit().catch(function (e2) { if (!/not-found/.test(String(e2 && e2.code))) gab = e2; });
          }));
          return gab ? gabim(gab) : { ok: true };
        }
      },
      // v211: secili i fshin njoftimet e veta (rregullat e lejojnë fshirjen për pronarin e listës)
      fshijNjoftimet: async function (ids) {
        if (!uid() || !ids || !ids.length) return { ok: true };
        try {
          var b = fs.writeBatch(db);
          ids.slice(0, 400).forEach(function (id) { b.delete(fs.doc(db, 'perdoruesit', uid(), 'njoftimet', id)); });
          await b.commit();
          return { ok: true };
        } catch (e) { return gabim(e); }
      },

      // ---------- v211: furnizuesit e administratorit si sugjerim për të gjithë përdoruesit (edhe jashtë grupit) ----------
      // publike/furnizuesit → { lista: [emrat], ndryshuarSe }; e lexon kushdo i kyçur, e shkruan vetëm administratori
      lexoFurnizuesitPublike: async function () {
        if (!uid()) return { ok: false, lista: [] };
        try {
          var s = await fs.getDoc(fs.doc(db, 'publike', 'furnizuesit'));
          var l = s.exists() ? s.data().lista : [];
          return { ok: true, lista: Array.isArray(l) ? l.filter(function (x) { return typeof x === 'string'; }) : [] };
        } catch (e) { var g = gabim(e); g.lista = []; return g; }
      },
      ruajFurnizuesitPublike: async function (lista) {
        if (!uid()) return { ok: false };
        try { await fs.setDoc(fs.doc(db, 'publike', 'furnizuesit'), { lista: lista, ndryshuarSe: Date.now() }); return { ok: true }; } catch (e) { return gabim(e); }
      }
    };
  }

  // ======================================================================================
  // 2. Funksione të pastra
  // ======================================================================================
  // v288: ora e një ngjarjeje. Zakonisht "tani"; kur veprimi u bë më herët diku tjetër (heqja nga rafti në orën e dorës, që
  // telefoni/PC e merr më vonë) mbahet ora e vërtetë e veprimit: vetëm kohë e kaluar, jo më e vjetër se 30 ditë (përndryshe "tani").
  var NGJARJA_MAKS_VJETER = 30 * 86400000;
  function kohaENgjarjes(k, tani) {
    return typeof k === 'number' && isFinite(k) && k > 0 && k <= tani && tani - k <= NGJARJA_MAKS_VJETER ? Math.floor(k) : tani;
  }
  function eshteOnline(a, tani) {
    tani = tani || Date.now();
    return !!a && a.online === true && (tani - (a.aktivSe || 0)) < ONLINE_MS;
  }

  function kohaRelative(ts, tani) {
    if (!ts) return '';
    tani = tani || Date.now();
    var d = tani - ts;
    if (d < 60000) return 'tani';
    if (d < 3600000) return 'para ' + Math.floor(d / 60000) + ' min';
    var dt = AF().dataKs(ts), sot = AF().dataKs(tani); // v282: ora e Kosovës
    var ora = dy(dt.getHours()) + ':' + dy(dt.getMinutes());
    if (isoDites(dt) === isoDites(sot)) return 'sot ' + ora;
    var dje = AF().dataKs(tani); dje.setDate(dje.getDate() - 1);
    if (isoDites(dt) === isoDites(dje)) return 'dje ' + ora;
    return dy(dt.getDate()) + '.' + dy(dt.getMonth() + 1) + (dt.getFullYear() !== sot.getFullYear() ? '.' + dt.getFullYear() : '') + ' ' + ora;
  }

  // Titulli i grupit të ditës në listat me kohë (aktiviteti)
  function titulliDites(ts, tani) {
    tani = tani || Date.now();
    var dt = AF().dataKs(ts), sot = AF().dataKs(tani);
    if (isoDites(dt) === isoDites(sot)) return 'Sot';
    var dje = AF().dataKs(tani); dje.setDate(dje.getDate() - 1);
    if (isoDites(dt) === isoDites(dje)) return 'Dje';
    return dy(dt.getDate()) + '.' + dy(dt.getMonth() + 1) + '.' + dt.getFullYear();
  }

  function tekstiPranise(a, tani) {
    tani = tani || Date.now();
    if (eshteOnline(a, tani)) return 'Online tani';
    if (a && a.aktivSe) return 'Parë ' + kohaRelative(a.aktivSe, tani);
    return 'S\'është parë ende';
  }
  function tekstiPlatformes(p) { return p === 'pc' ? 'në kompjuter' : p === 'tel' ? 'në telefon' : ''; }
  // Prania si ikonë (jo tekst): online = ikona e pajisjes (telefon/kompjuter) me pikë të gjelbër;
  // offline = ikonë "jashtë linje" + koha kur u pa. Kthen { online, html, titulli } (html vetëm me ikona + kohë).
  var IK_TEL = '<rect x="6" y="2" width="12" height="20" rx="2.5"></rect><path d="M11 18h2"></path>';
  var IK_PC = '<rect x="2" y="3" width="20" height="14" rx="2"></rect><path d="M8 21h8M12 17v4"></path>';
  function svgIk(p, m) { return '<svg width="' + (m || 15) + '" height="' + (m || 15) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; }
  function praniaIkone(a, uneJam, platformaIme, tani) {
    tani = tani || Date.now();
    var online = !!uneJam || eshteOnline(a, tani);
    var pl = uneJam ? platformaIme : (a && a.platforma);
    var emriPl = pl === 'pc' ? 'në kompjuter' : pl === 'tel' ? 'në telefon' : '';
    if (online) {
      return { online: true, titulli: 'Online tani' + (emriPl ? ' ' + emriPl : ''),
        html: (pl ? svgIk(pl === 'pc' ? IK_PC : IK_TEL) : '') + '<span class="pk"></span>' };
    }
    var kur = a && a.aktivSe ? kohaRelative(a.aktivSe, tani) : '';
    return { online: false, titulli: 'Jashtë linje' + (kur ? ' · parë ' + kur : '') + (emriPl ? ' (' + emriPl + ')' : ''),
      html: svgIk(pl === 'pc' ? IK_PC : IK_TEL) + '<span class="pk"></span>' + (kur ? '<span class="kur">' + String(kur).replace(/[<>&"]/g, '') + '</span>' : '') };
  }

  // Heqjet nga rafti të bëra nga kolegët (nga aktiviteti) → afati tregohet "i hequr" te të gjithë,
  // edhe para se aplikacioni i pronarit ta ketë zbatuar në dyqanin e tij.
  // Heqjet nga rafti që një koleg i bëri në afatet e dikujt tjetër (ngjarja "hequr" me pronariUid) dhe vendimi i pronarit
  // ("heqje-pranuar" / "heqje-refuzuar"). Çelësi: pronariUid|afatId → { heqja, vendimi }.
  function eshteHeqjeKolegu(ng) { return ng && ng.lloji === 'hequr' && ng.pronariUid && ng.afatId && ng.pronariUid !== ng.uid; }
  function hartaEHeqjeve(ngjarjet) {
    var m = {};
    (ngjarjet || []).forEach(function (ng) {
      if (!ng || !ng.afatId) return;
      if (eshteHeqjeKolegu(ng)) {
        var k = ng.pronariUid + '|' + ng.afatId;
        m[k] = m[k] || {};
        if (!m[k].heqja || m[k].heqja.koha < ng.koha) m[k].heqja = ng;
      } else if (ng.lloji === 'heqje-pranuar' || ng.lloji === 'heqje-refuzuar') {
        var kv = (ng.pronariUid || ng.uid) + '|' + ng.afatId;
        m[kv] = m[kv] || {};
        if (!m[kv].vendimi || m[kv].vendimi.koha < ng.koha) m[kv].vendimi = ng;
      }
    });
    return m;
  }
  // v179: heqja e kolegut s'e heq më afatin; afati shfaqet "në pritje" derisa pronari ta pranojë (atëherë vjen i hequr
  // nga vetë pronari) ose ta refuzojë.
  function mbivendosHeqjen(afat, pronariUid, harta) {
    var h = harta && harta[pronariUid + '|' + afat.id];
    var ng = h && h.heqja;
    if (!ng || afat.statusi === 'hequr' || (afat.ndryshuarSe || 0) >= ng.koha) return afat;
    if (h.vendimi && h.vendimi.koha >= ng.koha) return afat;
    return Object.assign({}, afat, { nePritjeNga: ng.emri || 'Një koleg', nePritjeUid: ng.uid, nePritjeSe: ng.koha });
  }
  // A duhet ta zbatojë pronari heqjen që i dërgoi një koleg? Vetëm për afate të skaduara vërtet, dhe jo nëse
  // pronari e ka ndryshuar afatin pas heqjes (p.sh. e ktheu si aktiv).
  function duhetZbatuarHeqja(afat, nj) {
    if (!afat || !nj || afat.statusi === 'hequr') return false;
    if (AF().statusi(afat) !== 'skaduar') return false;
    return (afat.ndryshuarSe || 0) < (nj.koha || 0);
  }

  // Përmbledhja e afateve që u shfaqet kolegëve (ekipa_afatet/{uid}): vetëm fushat që duhen, afatet në raft +
  // të hequrat e 40 ditëve të fundit, brenda një madhësie të sigurt për një dokument (së pari ato në raft).
  // v241: + 'mk' (emri i marketit, kur kolegu punon në disa markete)
  var FUSHAT_E_PERMBLEDHJES = ['id', 'barkodi', 'emri', 'data', 'sasia', 'furnizuesi', 'statusi', 'hequrSe', 'hequrNga', 'lajmeruarSe', 'ndryshuarSe', 'mk'];
  // v384: afatet dhe malli i kolegëve vijnë nga pajisje të tjera (edhe versione të vjetra). Një hyrje e prishur (null, pa id, objekt në vend të
  // tekstit) hidhet ose kthehet në tekst: më parë mund ta ndalte krejt faqen e Grupit te të gjithë kolegët.
  var TEKSTET_E_AFATIT = ['barkodi', 'emri', 'data', 'furnizuesi', 'statusi', 'hequrNga', 'krijuarNga', 'shenim', 'mk', 'm'];
  function afatetEPastra(l) {
    return (Array.isArray(l) ? l : []).filter(function (a) { return a && typeof a === 'object' && !Array.isArray(a) && (typeof a.id === 'string' || typeof a.id === 'number') && a.id !== ''; }).map(function (a) {
      var keq = typeof a.id !== 'string' || TEKSTET_E_AFATIT.some(function (k) { return a[k] !== undefined && typeof a[k] !== 'string'; });
      if (!keq) return a;
      var x = Object.assign({}, a, { id: String(a.id) });
      TEKSTET_E_AFATIT.forEach(function (k) { if (x[k] !== undefined && typeof x[k] !== 'string') { if (typeof x[k] === 'number') x[k] = String(x[k]); else delete x[k]; } });
      return x;
    });
  }
  // Rreshti i mallit: "barkodi⇥emri⇥sasia⇥furnizuesi⇥folderi" (ose lista e vjetër [..]) → [b, e, sasia, f, folderi], gjithmonë tekste; i prishuri: null
  function rreshtiIMallit(r) {
    var x = typeof r === 'string' ? r.split('\t') : Array.isArray(r) ? r : null;
    if (!x) return null;
    var t = function (v) { return typeof v === 'string' ? v : typeof v === 'number' ? String(v) : ''; };
    return [t(x[0]), t(x[1]), Number(x[2]) || 0, t(x[3]), t(x[4])];
  }
  function permbledhjaEAfateve(afatet, tani) {
    tani = tani || Date.now();
    var kufiri = tani - PERMBLEDHJA_HEQUR_DITE * 86400000;
    var lista = (afatet || []).filter(function (a) {
      return a && a.id && (a.statusi !== 'hequr' || (a.hequrSe || 0) >= kufiri);
    }).map(function (a) {
      var r = {};
      FUSHAT_E_PERMBLEDHJES.forEach(function (k) { if (a[k] !== undefined && a[k] !== null && a[k] !== '') r[k] = a[k]; });
      return r;
    });
    lista.sort(function (x, y) {
      var hx = x.statusi === 'hequr', hy = y.statusi === 'hequr';
      if (hx !== hy) return hx ? 1 : -1;
      if (hx) return (y.hequrSe || 0) - (x.hequrSe || 0) || String(x.id).localeCompare(String(y.id));
      return String(x.data || '').localeCompare(String(y.data || '')) || String(x.id).localeCompare(String(y.id));
    });
    var madhesia = 0, rez = [];
    for (var i = 0; i < lista.length; i++) {
      madhesia += JSON.stringify(lista[i]).length * 1.2 + 40; // ~bajtet në Firestore (shkronjat ë/ç = 2 bajt)
      if (madhesia > PERMBLEDHJA_MAKS) break;
      rez.push(lista[i]);
    }
    return rez;
  }
  function nenshkrimi(x) {
    var s = JSON.stringify(x), h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(36) + ':' + s.length;
  }

  // Administratori ndryshon një afat të një kolegu direkt në dyqanin e tij: kthen gjendjen e re (ose null nëse s'u gjet).
  // veprimi: 'hiq' (shëno të hequr) | 'kthe' (ktheje në raft) | 'fshij'
  function ndryshoAfatinNeGjendje(gjendja, afatId, veprimi, emriAdminit, tani) {
    tani = tani || Date.now();
    var g = Object.assign({}, gjendja || {});
    var afatet = Array.isArray(g.afatet) ? g.afatet : [];
    if (!afatet.some(function (a) { return a && a.id === afatId; })) return null;
    if (veprimi === 'fshij') {
      g.afatet = afatet.filter(function (a) { return a.id !== afatId; });
      var f = Object.assign({ produktet: {}, foldera: {}, afatet: {} }, g.fshira || {});
      f.afatet = Object.assign({}, f.afatet || {});
      f.afatet[afatId] = tani;
      g.fshira = f;
    } else {
      g.afatet = afatet.map(function (a) {
        if (a.id !== afatId) return a;
        return veprimi === 'kthe'
          ? Object.assign({}, a, { statusi: 'aktiv', hequrSe: 0, hequrNga: '', ndryshuarSe: tani })
          : Object.assign({}, a, { statusi: 'hequr', hequrSe: tani, hequrNga: emriAdminit || '', ndryshuarSe: tani });
      });
    }
    return g;
  }
  var FJALA_E_VEPRIMIT = { hiq: 'e hoqi nga rafti', kthe: 'e ktheu në raft', fshij: 'e fshiu' };
  var FJALA_E_VEPRIMIT_TI = { hiq: 'e hoqe nga rafti', kthe: 'e ktheve në raft', fshij: 'e fshive' }; // v214: "Ti e fshive", jo "Ti e fshiu"

  // Fletët e Excel-it për stokun e një anëtari (xlsx.js buildWorkbook)
  function fletetEStokut(emriAnetarit, produktet, foldera) {
    var emriF = {};
    (foldera || []).forEach(function (f) { emriF[f.id] = f.emri; });
    var rreshtat = (produktet || []).slice().sort(function (a, b) {
      return String(emriF[a.kategoriaId] || '').localeCompare(String(emriF[b.kategoriaId] || ''), 'sq') || String(a.emri || '').localeCompare(String(b.emri || ''), 'sq');
    }).map(function (p) { return [p.barkodi, p.emri || '', emriF[p.kategoriaId] || 'Pa folder', p.sasia | 0, p.furnizuesi || '', p.prekurSe || '']; });
    return [{ name: String(emriAnetarit || 'Stoku').slice(0, 28), totalLabel: 'Gjithsej', totalColumns: [3], redZeroColumn: 3, rows: rreshtat, columns: [
      { title: 'Barkodi', width: 20, type: 'text' }, { title: 'Emri i produktit', width: 44, type: 'text' },
      { title: 'Folderi', width: 20, type: 'text' }, { title: 'Sasia', width: 10, type: 'number' },
      { title: 'Furnizuesi', width: 22, type: 'text' }, { title: 'Ndryshuar më', width: 18, type: 'date' }] }]; // v212: Furnizuesi
  }

  var RENDI_STATUSIT = { skaduar: 4, 'pa-date': 3, afer: 2, ok: 1, hequr: 0 };
  function statusiMeIKeq(lista) {
    var m = null;
    lista.forEach(function (a) { var s = AF().statusi(a); if (m === null || RENDI_STATUSIT[s] > RENDI_STATUSIT[m]) m = s; });
    return m;
  }

  // Kalendari i një muaji: çdo ditë me afatet që skadojnë atë ditë dhe ngjyrën (statusi më i keq i atyre ende në raft)
  function kalendari(afatet, viti, muaji, tani) {
    var sot = isoDites(AF().dataKs(tani || Date.now()));
    var sipasDites = Object.create(null); // v384: çelësat janë tekste nga afatet e kolegëve (jo {}: "constructor")
    (afatet || []).forEach(function (a) { if (a.data) (sipasDites[a.data] = sipasDites[a.data] || []).push(a); });
    var e1 = new Date(viti, muaji, 1);
    var zbrazet = (e1.getDay() + 6) % 7; // e hëna = kolona e parë
    var nDite = new Date(viti, muaji + 1, 0).getDate();
    var qelizat = [];
    var i;
    for (i = 0; i < zbrazet; i++) qelizat.push(null);
    for (var d = 1; d <= nDite; d++) {
      var iso = viti + '-' + dy(muaji + 1) + '-' + dy(d);
      var lista = sipasDites[iso] || [];
      var neRaft = lista.filter(function (a) { return AF().statusi(a) !== 'hequr'; });
      qelizat.push({
        iso: iso, dita: d, sot: iso === sot, afatet: lista, neRaft: neRaft.length,
        statusi: neRaft.length ? statusiMeIKeq(neRaft) : (lista.length ? 'hequr' : null)
      });
    }
    while (qelizat.length % 7) qelizat.push(null);
    var shuma = { skaduar: 0, afer: 0, ok: 0, hequr: 0 };
    qelizat.forEach(function (q) { if (q && q.statusi && shuma[q.statusi] !== undefined) shuma[q.statusi]++; });
    return { titulli: MUAJT[muaji] + ' ' + viti, viti: viti, muaji: muaji, qelizat: qelizat, ditet: DITET_SHKURT, ditetMeStatus: shuma };
  }

  // Statistikat e grupit. anetaret: [{ uid, emri, afatet }] (afatet tashmë me heqjet e mbivendosura)
  function statistikat(anetaret, tani) {
    tani = tani || Date.now();
    var A = AF();
    var dt = A.dataKs(tani);
    var fillimiMuajit = A.msNgaKs(dt.getFullYear(), dt.getMonth() + 1, 1);
    var para30 = tani - 30 * 86400000;
    var r = { aktive: 0, skaduara: 0, afer: 0, ok: 0, javes: 0, sot: 0, hequrMuajit: 0, hequrSot: 0, perAnetar: [], furnizuesit: [], heqesit: [] };
    var fur = Object.create(null), heq = Object.create(null); // v384: emra të shkruar nga njerëzit
    var sotIso = isoDites(dt);
    (anetaret || []).forEach(function (m) {
      var x = { uid: m.uid, emri: m.emri, aktive: 0, skaduara: 0, afer: 0, hequr30: 0 };
      (m.afatet || []).forEach(function (a) {
        var st = A.statusi(a);
        if (st === 'hequr') {
          var hs = a.hequrSe || 0;
          if (hs >= fillimiMuajit) r.hequrMuajit++;
          if (hs && isoDites(A.dataKs(hs)) === sotIso) r.hequrSot++;
          if (hs >= para30) {
            x.hequr30++;
            var kush = a.hequrNga || m.emri || '';
            if (kush) heq[kush] = (heq[kush] || 0) + 1;
          }
          return;
        }
        r.aktive++; x.aktive++;
        if (st === 'skaduar') { r.skaduara++; x.skaduara++; }
        else if (st === 'afer') { r.afer++; x.afer++; }
        else if (st === 'ok') r.ok++;
        var n = A.ditetDeri(a.data);
        if (n !== null && n >= 0 && n <= 7) r.javes++;
        if (n === 0) r.sot++;
        if ((st === 'skaduar' || st === 'afer') && a.furnizuesi) fur[a.furnizuesi] = (fur[a.furnizuesi] || 0) + 1;
      });
      r.perAnetar.push(x);
    });
    function rendit(h) { return Object.keys(h).map(function (k) { return { emri: k, n: h[k] }; }).sort(function (a, b) { return b.n - a.n || a.emri.localeCompare(b.emri, 'sq'); }).slice(0, 5); }
    r.furnizuesit = rendit(fur);
    r.heqesit = rendit(heq);
    r.perAnetar.sort(function (a, b) { return b.skaduara - a.skaduara || b.aktive - a.aktive || String(a.emri).localeCompare(String(b.emri), 'sq'); });
    return r;
  }

  // v283 (pronari): prekja e një ngjarjeje hap afatin/produktin e saj. Kthen { pronari, ids, kerko } ose null (ngjarje pa produkt):
  //  pronari = uid-i që e ka afatin; ids = afatet (një për heqjet, deri në 30 për "shtove N afate"); kerko = barkodi/emri kur s'ka id
  var NGJARJE_AFATI = { 'hequr': 1, 'heqje-pranuar': 1, 'heqje-refuzuar': 1, 'rikthyer': 1, 'admin-afat': 1, 'afate-te-reja': 1, 'kerkese-heqje': 1, 'kerkese-kryer': 1 };
  function objektiINgjarjes(ng) {
    if (!ng || !NGJARJE_AFATI[ng.lloji]) return null;
    var ids = Array.isArray(ng.ids) ? ng.ids.filter(function (x) { return typeof x === 'string' && x; }).slice(0, 30) : [];
    if (typeof ng.afatId === 'string' && ng.afatId) ids = [ng.afatId];
    var p0 = (ng.lloji === 'kerkese-heqje' || ng.lloji === 'kerkese-kryer') ? (listaEKerkeses(ng)[0] || {}) : ng;
    var kerko = String(p0.barkodi || p0.produkti || '').trim();
    var kerkese = ng.lloji === 'kerkese-heqje' || ng.lloji === 'kerkese-kryer'; // kërkesat: produkti kërkohet te i gjithë grupi
    var pronari = ng.lloji === 'afate-te-reja' ? ng.uid : kerkese ? '' : (ng.pronariUid || ng.uid || '');
    if (!ids.length && !kerko && ng.lloji !== 'afate-te-reja') return null;
    return { pronari: pronari || '', ids: ids, kerko: ids.length ? '' : kerko };
  }

  // Teksti i një ngjarjeje të aktivitetit: { kush, cfare, detaje, lloji }
  // v307: uid-ja e personit që del në avatar të ngjarjes (si te tekstiNgjarjes: te pranimi në grup, i riu). Fotoja kërkohet sipas
  // uid-së, jo sipas emrit të shkruar te ngjarja: pas ndryshimit të emrit të përdoruesit, ngjarjet e vjetra ruajnë emrin e vjetër.
  function uidIAvatarit(ng) {
    ng = ng || {};
    var a = ng.lloji === 'anetar-i-ri' && typeof ng.anetariUid === 'string' && ng.anetariUid && ng.anetariUid !== ng.uid ? ng.anetariUid : ng.uid;
    return typeof a === 'string' ? a : '';
  }
  // v370 (pronari): "Ti shtove Kos 500g", jo "Ti shtove 1 afat të ri". Emrat merren nga fotografia e ngjarjes (`artikujt`, v284):
  // deri në 3 emra, pastaj "e N të tjera"; i njëjti produkt me disa data: "Kos 500g (2 afate)". '' = ngjarje e vjetër pa emra.
  function produktetEShtuara(ng) {
    var l = artikujtENgjarjes(ng).map(function (x) { return x.emri || x.barkodi; });
    if (!l.length) return '';
    var n = Math.max(numerOse0(ng.n), l.length);
    var emrat = l.filter(function (x, i) { return l.indexOf(x) === i; }), paret = emrat.slice(0, 3);
    var mbetur = n - l.filter(function (x) { return paret.indexOf(x) >= 0; }).length;
    if (emrat.length === 1 && n > 1 && !mbetur) return emrat[0] + ' (' + n + ' afate)';
    return paret.join(', ') + (mbetur > 0 ? ' e ' + mbetur + (mbetur === 1 ? ' tjetër' : ' të tjera') : '');
  }
  function tekstiNgjarjes(ng, uidIm) {
    var kush = ng.uid === uidIm ? 'Ti' : (ng.emri || 'Dikush');
    var A = AF();
    var dataTx = ng.data && A ? A.formato(ng.data) : '';
    switch (ng.lloji) {
      case 'hequr':
        var iKujt = !ng.pronariUid || ng.pronariUid === ng.uid ? '' : (ng.pronariUid === uidIm ? 'produkt i yti' : 'i përket: ' + (ng.pronariEmri || 'kolegut'));
        return { lloji: 'hequr', kush: kush, cfare: (ng.uid === uidIm ? 'e hoqe' : 'e hoqi') + ' nga rafti: ' + (ng.produkti || ng.barkodi || 'produkt'),
          detaje: [iKujt, iKujt ? 'pret miratimin' : '', dataTx ? 'skadoi më ' + dataTx : '', ng.sasia ? ng.sasia + ' copë' : ''].filter(Boolean).join(' · ') };
      case 'heqje-pranuar':
        return { lloji: 'hequr', kush: kush, cfare: (ng.uid === uidIm ? 'e pranove' : 'e pranoi') + ' heqjen nga rafti: ' + (ng.produkti || ng.barkodi || 'produkt'),
          detaje: ng.kerkuesUid === uidIm ? 'e hoqe ti' : 'e hoqi ' + (ng.kerkuesEmri || 'një koleg') };
      case 'heqje-refuzuar':
        return { lloji: 'rikthyer', kush: kush, cfare: (ng.uid === uidIm ? 'e refuzove' : 'e refuzoi') + ' heqjen nga rafti: ' + (ng.produkti || ng.barkodi || 'produkt'),
          detaje: 'mbetet në raft · ' + (ng.kerkuesUid === uidIm ? 'e kishe hequr ti' : 'e kishte hequr ' + (ng.kerkuesEmri || 'një koleg')) };
      case 'lajmeruar':
        return { lloji: 'lajmeruar', kush: kush, cfare: (ng.uid === uidIm ? 'e lajmërove' : 'e lajmëroi') + ' furnizuesin' + (ng.furnizuesi ? ' ' + ng.furnizuesi : ''),
          detaje: ng.n ? ng.n + (ng.n === 1 ? ' produkt afër skadimit' : ' produkte afër skadimit') : '' };
      case 'afate-te-reja':
        return { lloji: 'afate-te-reja', kush: kush, cfare: (ng.uid === uidIm ? 'shtove ' : 'shtoi ') + (produktetEShtuara(ng) || (ng.n || 1) + ((ng.n || 1) === 1 ? ' afat të ri' : ' afate të reja')),
          detaje: ng.ngaFoto ? 'nga fleta e fotografuar' : '' };
      case 'rikthyer':
        return { lloji: 'rikthyer', kush: kush, cfare: (ng.uid === uidIm ? 'e ktheve' : 'e ktheu') + ' në raft: ' + (ng.produkti || ng.barkodi || 'produkt'), detaje: '' };
      case 'anetar-i-ri':
        // Pranimi nga administratori: ngjarja e shkruan ai, por i riu është anetari/anetariEmri
        if (ng.anetariUid && ng.anetariUid !== ng.uid) {
          var iRi = ng.anetariUid === uidIm;
          return { lloji: 'anetar-i-ri', kush: iRi ? 'Ti' : (ng.anetariEmri || 'Një koleg'), cfare: iRi ? 'u pranove në grup' : 'u bashkua me grupin',
            detaje: 'pranuar nga ' + (ng.uid === uidIm ? 'ti' : (ng.emri || 'administratori')), avatar: ng.anetariEmri || '' };
        }
        return { lloji: 'anetar-i-ri', kush: kush, cfare: ng.uid === uidIm ? 'u bashkove me grupin' : 'u bashkua me grupin', detaje: '' };
      case 'kerkese-heqje':
        return { lloji: 'lajmeruar', kush: kush, cfare: (ng.uid === uidIm ? 'kërkove' : 'kërkoi') + ' heqjen nga rafti: ' + produktiIKerkeses(ng),
          detaje: (ng.perUid ? 'për ' + (ng.perUid === uidIm ? 'ty' : (ng.perEmri || 'një koleg')) : 'për të gjithë grupin') + (ng.shenim ? ' · ' + ng.shenim : '') };
      case 'kerkese-kryer':
        return { lloji: 'hequr', kush: kush, cfare: (ng.uid === uidIm ? 'e hoqe' : 'e hoqi') + ' nga rafti: ' + produktiIKerkeses(ng),
          detaje: ng.kerkuesUid === uidIm ? 'me kërkesën tënde' : 'me kërkesë të ' + (ng.kerkuesEmri || 'një kolegu') };
      case 'admin-afat':
        return { lloji: 'admin-afat', kush: kush, cfare: (ng.uid === uidIm ? (FJALA_E_VEPRIMIT_TI[ng.veprimi] || 'ndryshove') : (FJALA_E_VEPRIMIT[ng.veprimi] || 'ndryshoi')) + ': ' + (ng.produkti || ng.barkodi || 'produkt'),
          detaje: ng.pronariUid === uidIm ? 'produkt i yti' : 'i përket: ' + (ng.pronariEmri || 'kolegut') };
      default:
        return { lloji: ng.lloji || '', kush: kush, cfare: ng.tekst || '', detaje: '' };
    }
  }

  // v315: afatet e mia (në raft) që i përkasin produkteve të një kërkese të kryer: i njëjti barkod (ose emri kur s'ka barkod)
  // dhe e njëjta datë kur kërkesa e ka; vetëm ato që s'janë ndryshuar pas kryerjes. Kthen id-të.
  function afatetEKerkesesKryer(afatet, k) {
    var prod = listaEKerkeses(k), ids = [];
    (afatet || []).forEach(function (a) {
      if (!a || !a.id || a.statusi === 'hequr' || (a.ndryshuarSe || 0) > (k.koha || 0)) return;
      var pr = prod.some(function (x) {
        var njejte = x.barkodi ? String(a.barkodi || '') === x.barkodi : (x.produkti && String(a.emri || '').trim().toLowerCase() === x.produkti.toLowerCase());
        return njejte && (!x.data || a.data === x.data);
      });
      if (pr) ids.push(a.id);
    });
    return ids;
  }
  // Produktet e një kërkese për heqje: lista `produktet` (v148), ose produkti/barkodi i vetëm (kërkesat e para)
  var KERKESA_MAKS = 30;
  function listaEKerkeses(k) {
    var l = (k && Array.isArray(k.produktet) && k.produktet.length) ? k.produktet : [{ produkti: k && k.produkti, barkodi: k && k.barkodi, data: k && k.data }];
    return l.filter(function (x) { return x && (x.produkti || x.barkodi); }).slice(0, KERKESA_MAKS).map(function (x) {
      return { produkti: String(x.produkti || '').trim().slice(0, 120), barkodi: String(x.barkodi || '').trim().slice(0, 40), data: typeof x.data === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x.data) ? x.data : '' };
    });
  }
  function emriIProduktit(x) { var p = x.produkti, b = x.barkodi; return p && b && p !== b ? p + ' (' + b + ')' : (p || b || 'produkt'); }
  // Një rresht për listën te njoftimet: "Kos Vita · 3900… · skadoi më 12.09.2026"
  function rreshtiIProduktit(x) {
    var A = AF();
    return [x.produkti || x.barkodi || 'produkt', x.produkti && x.barkodi ? x.barkodi : '', x.data && A ? 'skadoi më ' + A.formato(x.data) : ''].filter(Boolean).join(' · ');
  }
  function produktiIKerkeses(k) {
    var l = listaEKerkeses(k);
    if (l.length <= 1) return emriIProduktit(l[0] || {});
    var emrat = l.slice(0, 3).map(function (x) { return x.produkti || x.barkodi; });
    return l.length + ' produkte (' + emrat.join(', ') + (l.length > 3 ? ' e ' + (l.length - 3) + (l.length - 3 === 1 ? ' tjetër' : ' të tjera') : '') + ')';
  }

  // ---------- v284: detajet e një ngjarjeje (prekja te Aktiviteti hap një pamje VETËM PËR SHIKIM) ----------
  // Çdo anëtar i grupit e sheh saktësisht çfarë u shtua/hoq/kërkua. Afati merret nga lista e pronarit kur gjendet (gjendja e
  // tanishme); përndryshe nga fotografia që e mban vetë ngjarja (`artikujt`) ose nga fushat e saj. Binjaku: GrupiLogjika.kt.
  var ARTIKUJT_MAKS = 30;
  function numerOse0(x) { return typeof x === 'number' && isFinite(x) ? x : 0; }
  // Fotografia e një afati brenda ngjarjes (edhe pastrimi kur lexohet: të dhënat vijnë nga pajisje të tjera)
  function artikulliINgjarjes(a) {
    a = a || {};
    var r = { id: String(a.id || '').slice(0, 60), emri: String(a.emri || '').trim().slice(0, 120), barkodi: String(a.barkodi || '').trim().slice(0, 40),
      data: typeof a.data === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(a.data) ? a.data : '' };
    if (typeof a.sasia === 'number' && isFinite(a.sasia)) r.sasia = a.sasia;
    if (a.furnizuesi) r.furnizuesi = String(a.furnizuesi).trim().slice(0, 80);
    if (a.mk) r.mk = String(a.mk).trim().slice(0, 60);
    return r;
  }
  function artikujtENgjarjes(ng) {
    var l = ng && Array.isArray(ng.artikujt) ? ng.artikujt : [];
    return l.filter(function (x) { return x && typeof x === 'object' && !Array.isArray(x); }).map(artikulliINgjarjes)
      .filter(function (x) { return x.emri || x.barkodi; }).slice(0, ARTIKUJT_MAKS);
  }
  // Një artikull gati për pamje: fushat e pastra + st ('' = pa kuti ditësh), n (ditët deri te skadimi ose null), mesazh, shenim
  function artikullPerPamje(a, eshteAfat, uidIm, tani) {
    var A = AF();
    var r = artikulliINgjarjes(a);
    r.st = eshteAfat && a.statusi === 'hequr' ? 'hequr' : r.data ? A.statusi({ data: r.data }, tani) : (eshteAfat ? 'pa-date' : '');
    r.n = r.data ? A.ditetDeri(r.data, tani) : null;
    var m = '';
    if (r.st === 'hequr') {
      var hs = numerOse0(a.hequrSe);
      m = 'U hoq nga rafti' + (a.hequrNga ? ' nga ' + a.hequrNga : '') + (hs ? ' · ' + kohaRelative(hs, tani) : '') + '.';
    } else if (eshteAfat && a.nePritjeNga) {
      var ps = numerOse0(a.nePritjeSe);
      m = (a.nePritjeUid === uidIm ? 'E hoqe nga rafti' : 'E hoqi ' + a.nePritjeNga) + (ps ? ' ' + kohaRelative(ps, tani) : '') + '. ' +
        (a.pronariUid === uidIm ? 'Pret miratimin tënd.' : 'Pret miratimin e ' + (a.pronariEmri || 'kolegut') + '.');
    } else if (r.st === 'pa-date') m = 'Pa datë skadimi.';
    else if (r.st) {
      var n = r.n;
      m = n < 0 ? (n === -1 ? 'Skadoi dje.' : 'Ka skaduar para ' + A.ditetParaTekst(-n) + '.') : n === 0 ? 'Skadon SOT.' : n === 1 ? 'Skadon nesër.' : 'Skadon për ' + A.ditetTekst(n) + '.';
    }
    r.mesazh = m; r.shenim = '';
    return r;
  }
  // anetaret = anetaretMeAfate() (secili me `afatet`, `ngarkuar`). Kthen { lloji, kush, cfare, avatar, kur, rreshtat: [{ e, v }],
  // tekst, artikujt: [...], shenim }.
  function detajetENgjarjes(ng, uidIm, anetaret, tani) {
    ng = ng || {}; anetaret = anetaret || []; tani = tani || Date.now();
    var A = AF(), t = tekstiNgjarjes(ng, uidIm), ko = numerOse0(ng.koha);
    var d = { lloji: t.lloji, kush: t.kush, cfare: t.cfare, avatar: t.avatar || ng.emri || '', kur: ko ? titulliDites(ko, tani) + ' · ' + A.oraKs(ko) : '',
      rreshtat: [], tekst: '', artikujt: [], shenim: '' };
    function rr(e, v) { d.rreshtat.push({ e: e, v: v }); }
    function anetari(u) { for (var i = 0; i < anetaret.length; i++) if (u && anetaret[i].uid === u) return anetaret[i]; return null; }
    function afati(u, id) {
      var a = anetari(u), l = (a && a.afatet) || [];
      for (var i = 0; i < l.length; i++) if (id && l[i].id === id) return l[i];
      return null;
    }
    // "S'gjendet më": vetëm kur lista e pronarit është ngarkuar dhe ngjarja s'është e freskët (lista publikohet me pak vonesë)
    function mungon(u) { var a = anetari(u); return !!(a && a.ngarkuar && !a.paTeDhena) && tani - ko > 600000; }
    function ngaNgjarja(x, u) { var r = artikullPerPamje(x, false, uidIm, tani); if (mungon(u)) r.shenim = 'Nuk gjendet më në listë.'; return r; }
    function iKujt() { return ng.pronariUid === uidIm ? 'ty' : (ng.pronariEmri || 'kolegut'); }
    function njeAfat() {
      var pu = ng.pronariUid || ng.uid || '';
      var a = typeof ng.afatId === 'string' ? afati(pu, ng.afatId) : null;
      if (a) d.artikujt.push(artikullPerPamje(a, true, uidIm, tani));
      else if (ng.produkti || ng.barkodi) d.artikujt.push(ngaNgjarja({ id: typeof ng.afatId === 'string' ? ng.afatId : '', emri: ng.produkti === ng.barkodi ? '' : ng.produkti, barkodi: ng.barkodi, data: ng.data, sasia: ng.sasia }, pu));
    }
    function produktet() {
      listaEKerkeses(ng).forEach(function (x) { d.artikujt.push(artikullPerPamje({ emri: x.produkti === x.barkodi ? '' : x.produkti, barkodi: x.barkodi, data: x.data }, false, uidIm, tani)); });
    }
    switch (ng.lloji) {
      case 'afate-te-reja':
        var n = numerOse0(ng.n) || 1;
        var ids = Array.isArray(ng.ids) ? ng.ids.filter(function (x) { return typeof x === 'string' && x; }).slice(0, ARTIKUJT_MAKS) : [];
        var foto = artikujtENgjarjes(ng);
        if (ids.length) {
          ids.forEach(function (id) {
            var a = afati(ng.uid, id), f = null;
            foto.forEach(function (x) { if (!f && x.id === id) f = x; });
            if (a) d.artikujt.push(artikullPerPamje(a, true, uidIm, tani));
            else if (f) d.artikujt.push(ngaNgjarja(f, ng.uid));
          });
        } else if (foto.length) {
          foto.forEach(function (x) { d.artikujt.push(ngaNgjarja(x, ng.uid)); });
        } else if (ko) {
          // Ngjarjet e vjetra (pa `ids`): afatet e shtuara pak para ngjarjes (ajo dërgohet 20 s pas shtimit të fundit)
          var an = anetari(ng.uid);
          var kand = ((an && an.afatet) || []).map(function (a) { return { a: a, k: numerOse0(a.krijuarSe) || numerOse0(a.ndryshuarSe) }; })
            .filter(function (x) { return x.k && x.k <= ko + 5000; })
            .sort(function (x, y) { return y.k !== x.k ? y.k - x.k : (String(x.a.id || '') < String(y.a.id || '') ? -1 : String(x.a.id || '') > String(y.a.id || '') ? 1 : 0); });
          var para = ko;
          for (var i = 0; i < kand.length && d.artikujt.length < Math.min(n, ARTIKUJT_MAKS); i++) {
            if (para - kand[i].k > 30000) break;
            d.artikujt.push(artikullPerPamje(kand[i].a, true, uidIm, tani)); para = kand[i].k;
          }
          if (d.artikujt.length) d.shenim = 'Aktivitet i vjetër: afatet u gjetën sipas kohës kur u shtuan.';
        }
        if (ng.ngaFoto) rr('Mënyra', 'nga fleta e fotografuar');
        if (!d.artikujt.length) d.shenim = n === 1 ? 'Ky afat nuk gjendet më. Mund të jetë fshirë ose ndryshuar.' : 'Këto afate nuk gjenden më. Mund të jenë fshirë ose ndryshuar.';
        else if (d.artikujt.length < n) d.shenim = (d.shenim ? d.shenim + ' ' : '') + 'Shfaqen ' + d.artikujt.length + ' nga ' + n + ' afate.';
        break;
      case 'hequr':
        njeAfat();
        if (ng.pronariUid && ng.pronariUid !== ng.uid) rr('I përket', iKujt());
        break;
      case 'rikthyer':
        njeAfat();
        break;
      case 'heqje-pranuar': case 'heqje-refuzuar':
        njeAfat();
        rr('E hoqi', ng.kerkuesUid === uidIm ? 'ti' : (ng.kerkuesEmri || 'një koleg'));
        break;
      case 'admin-afat':
        njeAfat();
        rr('I përket', iKujt());
        break;
      case 'kerkese-heqje':
        produktet();
        rr('Për', ng.perUid ? (ng.perUid === uidIm ? 'ty' : (ng.perEmri || 'një koleg')) : 'të gjithë grupin');
        d.tekst = ng.shenim ? String(ng.shenim) : '';
        break;
      case 'kerkese-kryer':
        produktet();
        rr('E kërkoi', ng.kerkuesUid === uidIm ? 'ti' : (ng.kerkuesEmri || 'një koleg'));
        break;
      case 'anetar-i-ri':
        if (ng.anetariUid && ng.anetariUid !== ng.uid) rr('E pranoi', ng.uid === uidIm ? 'ti' : (ng.emri || 'administratori'));
        else if (ng.ftuarNga) rr('E ftoi', String(ng.ftuarNga));
        break;
      default:
        d.tekst = t.detaje;
    }
    return d;
  }

  // Zgjedhësi i produkteve te "Kërko heqje nga rafti" (tel + PC): vetëm të skaduarat (v290), kërkim
  // dhe shenja (disa njëherësh). burimet: { skaduara: [{ produkti, barkodi, data, nen }], produktet: [...] }
  function zgjedhesIKerkeses(rrenja, burimet, kurNdryshon) {
    // v290 (pronari): vetëm produktet e skaduara (pa tabin "Produktet e mia")
    var zgjedhur = {}, rendi = [], tabi = 'skaduara', kerkimi = '';
    function celes(x) { return (x.barkodi || '') + '|' + (x.produkti || '') + '|' + (x.data || ''); }
    function el(tag, kl, tk) { var e = document.createElement(tag); if (kl) e.className = kl; if (tk != null) e.textContent = tk; return e; }
    rrenja.textContent = '';
    var kerko = el('input', 'krk-kerko inp'); kerko.type = 'search'; kerko.placeholder = 'Kërko në listë…'; kerko.setAttribute('aria-label', 'Kërko në listë');
    kerko.autocomplete = 'off'; kerko.spellcheck = false;
    kerko.addEventListener('input', function () { kerkimi = kerko.value.trim().toLowerCase(); vizato(); });
    var lista = el('div', 'krk-lista'); lista.setAttribute('role', 'listbox'); lista.setAttribute('aria-multiselectable', 'true');
    rrenja.appendChild(kerko); rrenja.appendChild(lista);
    function vizato() {
      lista.textContent = '';
      var te = (burimet[tabi] || []).filter(function (x) {
        return !kerkimi || (String(x.produkti || '') + ' ' + String(x.barkodi || '')).toLowerCase().indexOf(kerkimi) !== -1;
      });
      if (!te.length) {
        lista.appendChild(el('div', 'krk-bosh', kerkimi ? 'Asgjë s\'përputhet me kërkimin.' : 'S\'ke produkte të skaduara në raft.'));
        return;
      }
      te.slice(0, 300).forEach(function (x) {
        var c = celes(x), on = !!zgjedhur[c];
        var b = el('button', 'krk-rresht' + (on ? ' zgjedhur' : '')); b.type = 'button';
        b.setAttribute('role', 'option'); b.setAttribute('aria-selected', on ? 'true' : 'false');
        var sh = el('span', 'krk-shenja'); sh.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"></path></svg>';
        var tk = el('span', 'krk-tk');
        tk.appendChild(el('b', null, x.produkti || x.barkodi || 'produkt'));
        var nen = [x.produkti && x.barkodi ? x.barkodi : '', x.nen || ''].filter(Boolean).join(' · ');
        if (nen) tk.appendChild(el('span', null, nen));
        b.appendChild(sh); b.appendChild(tk);
        b.addEventListener('click', function () {
          if (zgjedhur[c]) { delete zgjedhur[c]; rendi = rendi.filter(function (k) { return k !== c; }); }
          else { if (rendi.length >= KERKESA_MAKS) return; zgjedhur[c] = x; rendi.push(c); }
          vizato(); if (kurNdryshon) kurNdryshon(rendi.length);
        });
        lista.appendChild(b);
      });
    }
    vizato();
    return {
      zgjedhur: function () { return rendi.map(function (k) { return { produkti: zgjedhur[k].produkti || '', barkodi: zgjedhur[k].barkodi || '', data: zgjedhur[k].data || '' }; }); },
      numri: function () { return rendi.length; }
    };
  }
  // v297 (pronari): "Afat për një koleg". Dërguesi ia dërgon afatin e ri një kolegu (njoftimi 'afat-dergim', me afatin
  // brenda); kolegu e pranon (hyn te afatet e tij) ose e refuzon (i kthehet dërguesit, 'afat-kthyer'). Pa vendim brenda
  // 10 ditëve, Worker-i ia kthen dërguesit (Cron). Deri atëherë dërguesi s'sheh asgjë ("pa listë në pritje").
  var AFAT_KOLEGU_DITE = 10, AFAT_KOLEGU_MS = AFAT_KOLEGU_DITE * 86400000;
  // Vetëm fushat që i nevojiten kolegut (marketi është i dërguesit: s'dërgohet)
  function afatiPerKolegun(a) {
    a = (a && typeof a === 'object') ? a : {};
    var o = { barkodi: String(a.barkodi == null ? '' : a.barkodi).replace(/\s+/g, '').slice(0, 64), emri: String(a.emri == null ? '' : a.emri).trim().slice(0, 200) };
    if (/^\d{4}-\d{2}-\d{2}$/.test(String(a.data || ''))) o.data = String(a.data);
    if (typeof a.sasia === 'number' && isFinite(a.sasia) && a.sasia >= 0) o.sasia = Math.floor(a.sasia);
    var f = String(a.furnizuesi == null ? '' : a.furnizuesi).trim().slice(0, 200);
    if (f) o.furnizuesi = f;
    return o;
  }
  // 'pritet' | 'pranuar' | 'refuzuar' | 'skadoi' (10 ditë pa vendim; edhe kur Worker-i s'e ka shënuar ende)
  function gjendjaEAfatitKolegut(nj, tani) {
    if (!nj) return 'skadoi';
    if (nj.vendim === 'pranuar' || nj.vendim === 'refuzuar' || nj.vendim === 'skadoi') return nj.vendim;
    return tani - (Number(nj.koha) || 0) >= AFAT_KOLEGU_MS ? 'skadoi' : 'pritet';
  }
  // Id-të e caktuara (pa dyfishime kur e zbatojnë dy pajisje ose Worker-i dhe kolegu njëkohësisht)
  function idKthimit(dergimId) { return 'k' + dergimId; }     // njoftimi 'afat-kthyer' te dërguesi
  function idPranimit(dergimId) { return 'p' + dergimId; }    // njoftimi 'afat-pranuar' te dërguesi
  function idAfatitKthyer(dergimId) { return 'kd' + dergimId; } // afati që i kthehet dërguesit
  // v297: afati që një koleg ta dërgon (nj.afat): "Kos Vita · 30.11.2026 · 6 copë"
  function produktiIAfatitDerguar(nj) {
    var a = (nj && nj.afat && typeof nj.afat === 'object') ? nj.afat : {}, A = AF();
    var t = String(a.emri || a.barkodi || 'produkt');
    if (a.data) t += ' · ' + (A ? A.formato(a.data) : a.data);
    if (typeof a.sasia === 'number') t += ' · ' + a.sasia + ' copë';
    return t;
  }
  // Teksti i një njoftimi personal (zilja + njoftimi i sistemit)
  function tekstiNjoftimit(nj) {
    if (nj.lloji === 'afat-dergim') return (nj.emri || 'Një koleg') + ' të dërgoi një afat: ' + produktiIAfatitDerguar(nj);
    if (nj.lloji === 'afat-pranuar') return (nj.emri || 'Kolegu') + ' e pranoi afatin që i dërgove: ' + produktiIAfatitDerguar(nj);
    if (nj.lloji === 'afat-kthyer') return (nj.emri || 'Kolegu') + (nj.arsye === 'skadoi' ? ' s\'e pranoi brenda 10 ditëve afatin: ' : ' s\'e pranoi afatin: ') +
      produktiIAfatitDerguar(nj) + '. E ke te lista jote.';
    if (nj.lloji === 'kerkese-heqje') return (nj.emri || 'Një koleg') + (nj.perKrejt ? ' i kërkon grupit ta heqë nga rafti: ' : ' të kërkon ta heqësh nga rafti: ') +
      produktiIKerkeses(nj) + (nj.shenim ? ' · ' + nj.shenim : '');
    if (nj.lloji === 'kerkese-kryer') return (nj.emri || 'Një koleg') + ' e hoqi nga rafti: ' + produktiIKerkeses(nj) + ' (kërkesa jote)';
    if (nj.lloji === 'hequr') {
      var A = AF();
      return (nj.emri || 'Një koleg') + ' e hoqi nga rafti: ' + (nj.produkti || nj.barkodi || 'produkt') +
        (nj.data && A ? ' (skadoi më ' + A.formato(nj.data) + ')' : '');
    }
    if (nj.lloji === 'heqje-pranuar') return (nj.emri || 'Kolegu') + ' e pranoi heqjen nga rafti: ' + (nj.produkti || nj.barkodi || 'produkt');
    if (nj.lloji === 'heqje-refuzuar') return (nj.emri || 'Kolegu') + ' e refuzoi heqjen nga rafti: ' + (nj.produkti || nj.barkodi || 'produkt') + ' (mbetet në raft)';
    if (nj.lloji === 'admin-i-ri') return (nj.emri || 'Admini') + ' u largua nga grupi dhe tani ti je admini i grupit.';
    if (nj.lloji === 'admin-afat') return (nj.emri || 'Administratori') + ' ' + (FJALA_E_VEPRIMIT[nj.veprimi] || 'ndryshoi') + ': ' + (nj.produkti || nj.barkodi || 'produkt');
    return nj.tekst || '';
  }

  // ======================================================================================
  // 3. Kontrolluesi — gjendja + dëgjuesit; faqja vetëm vizaton
  // ======================================================================================
  // o = {
  //   cloud()        → window.__stokuCloud
  //   uidIm()        → uid i llogarisë aktuale (ose null)
  //   emriIm()       → emri i përdoruesit aktual
  //   afatetEMia()   → afatet lokale (të freskëta, pa pritur cloud-in)
  //   afatetMeEmra() → (sipas dëshirës, v284) të njëjtat afate me emrin e marketit `mk`, për detajet e aktivitetit
  //   zbatoHeqjet(lista) → pronari zbaton heqjet e kolegëve në dyqanin e vet
  //   njofto({ titulli, teksti, tag, pamja }) → njoftim i sistemit (nëse lejohet)
  //   ndryshoi(cfare) → rivizato
  // }
  var KEY_NJOFTUAR = 'stoku:ekipa:njoftuar';
  var KEY_ANETARESIA = 'stoku:ekipa:anetaresia';  // { uid, gjendja, admin } — e fundit e ditur (hapje e shpejtë / pa internet)
  var KEY_PUBLIKUAR = 'stoku:ekipa:publikuar';
  var KEY_PUBLIKUAR_MALLI = 'stoku:ekipa:publikuar-malli'; // v335: nënshkrimi i mallit të fundit të dërguar     // nënshkrimi i përmbledhjes së fundit të dërguar nga kjo pajisje

  function krijoKontrollues(o) {
    var gj = {
      anetaret: [], dyqanet: {}, ngarkuarSe: 0, dukeNgarkuar: false, gabimNgarkimi: '',
      ngjarjet: [], ngjarjetGati: false,
      njoftimetPalexuara: [], hapur: false,
      anetaresia: null,          // 'anetar' (i një grupi) | 'pa-grup' | 'pa-rregulla' (rregullat e grupeve mungojnë) | null (s'dihet ende)
      grupi: null,               // id e grupit (grupet/{grupi})
      grupiInfo: null,           // { id, emri, pronarUid, pronarEmri }
      roli: 'anetar',            // 'pronar' (fton, heq, menaxhon) | 'anetar'
      ftesatEMia: [],            // ftesat që më kanë ardhur: [{ id, gid, grupiEmri, ngaEmri, koha }]
      ftesatEGrupit: [],         // ftesat e dërguara nga grupi im, ende pa u pranuar
      kerkesatEMia: [],          // v242: kërkesat e mia për t'u futur në një grup: [{ id, gid, grupiEmri, koha }]
      kerkesatEGrupit: [],       // v242: kërkesat për grupin tim (i pranon/refuzon pronari): [{ id, gid, uid, emri, koha }]
      ftesatGati: false, kerkesatGati: false,
      krejtLlogarite: null,      // administratori: të gjitha llogaritë (për "Llogaritë e tjera")
      admin: false,
      permbledhjet: null,        // { uid: { emri, afatet, ndryshuarSe } } nga grupet/{g}/afatet
      permbledhjetGabim: false   // përmbledhjet s'lexohen → lexohen dyqanet (vetëm administratori mundet)
    };
    var d = {};
    var rifreskimKohez = {}, afateTeReja = { n: 0, ngaFoto: false, kohez: null, ids: [] };
    var publikimi = { kohez: null, nenshkrimi: null, bllokuarDeri: 0, afatet: null };
    var publikimiM = { kohez: null, nenshkrimi: null, bllokuarDeri: 0, p: null }; // v335: malli
    var migrimiNeRruge = false;

    function E() { var c = o.cloud && o.cloud(); return (c && c.ekipa) || null; }
    function ndal(k) { if (d[k]) { try { d[k](); } catch (e) { /* ok */ } d[k] = null; } }
    function lexo(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    function shkruaj(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ok */ } }
    function thirr(cfare) { try { o.ndryshoi(cfare); } catch (e) { if (root.console) console.error(e); } }

    // ---------- Njoftimet e sistemit: secila vetëm një herë ----------
    function uNjoftua(id) {
      var l = []; try { l = JSON.parse(lexo(KEY_NJOFTUAR) || '[]'); } catch (e) { l = []; }
      if (l.indexOf(id) !== -1) return true;
      l.push(id); if (l.length > 200) l = l.slice(-200);
      shkruaj(KEY_NJOFTUAR, JSON.stringify(l));
      return false;
    }

    // ---------- Grupi (anëtarësia) ----------
    function ruajAnetaresine() {
      var u = o.uidIm();
      if (u) shkruaj(KEY_ANETARESIA, JSON.stringify({ uid: u, gjendja: gj.anetaresia, admin: gj.admin, grupi: gj.grupi, roli: gj.roli, hyriSe: gj.hyriSe || 0, grupiEmri: gj.grupiInfo ? gj.grupiInfo.emri : '' }));
      if (u && gj.anetaresia === 'anetar' && gj.grupi) shkruaj(KEY_GRUPI_I_FUNDIT, JSON.stringify({ uid: u, g: gj.grupi }));
    }
    // v243: grupi i fundit në këtë pajisje (për rikthimin nëse treguesi humbi); fshihet vetëm kur largohesh ose të heqin
    var KEY_GRUPI_I_FUNDIT = 'stoku:grupi:ifundit';
    function grupiIFundit() {
      var x = null;
      try { x = JSON.parse(lexo(KEY_GRUPI_I_FUNDIT) || 'null'); } catch (e) { x = null; }
      return x && x.uid === o.uidIm() && typeof x.g === 'string' ? x.g : '';
    }
    function harroGrupinEFundit() { try { localStorage.removeItem(KEY_GRUPI_I_FUNDIT); } catch (e) { /* ok */ } }
    function ngarkoAnetaresine() {
      var x = null;
      try { x = JSON.parse(lexo(KEY_ANETARESIA) || 'null'); } catch (e) { x = null; }
      var imi = !!(x && x.uid === o.uidIm());
      // Vetëm gjendjet e grupeve (ruajtja e vjetër 'jo'/'anetar' pa grup s'vlen më)
      var ok = imi && ((x.gjendja === 'anetar' && x.grupi) || x.gjendja === 'pa-grup');
      gj.anetaresia = ok ? x.gjendja : null;
      gj.admin = imi ? !!x.admin : false;
      gj.grupi = ok && x.gjendja === 'anetar' ? x.grupi : null;
      gj.roli = ok && x.roli === 'pronar' ? 'pronar' : 'anetar';
      gj.hyriSe = gj.grupi ? Number(x.hyriSe) || 0 : 0;
      gj.grupiInfo = gj.grupi ? { id: gj.grupi, emri: x.grupiEmri || '' } : null;
      var e = E(); if (e && e.vendosGrupin) e.vendosGrupin(gj.grupi);
    }
    // 'ok' (anëtar i një grupi) | 'pa-grup' (krijon grupin e vet ose pranon një ftesë) | 'pa-rregulla' | 'duke-kontrolluar'
    function gjendjaEQasjes() {
      if (gj.anetaresia === 'anetar' && gj.grupi) return 'ok';
      if (gj.anetaresia === 'pa-grup' || gj.anetaresia === 'pa-rregulla') return gj.anetaresia;
      return 'duke-kontrolluar';
    }
    function eshtePronar() { return gjendjaEQasjes() === 'ok' && gj.roli === 'pronar'; }
    function pastroTeDhenatEGrupit() {
      gj.anetaret = []; gj.permbledhjet = null; gj.permbledhjetGabim = false; gj.ngjarjet = []; gj.ngjarjetGati = false;
      gj.dyqanet = {}; gj.ngarkuarSe = 0; gj.ftesatEGrupit = [];
      gj.malli = null; gj.malliGabim = false; // v384: malli i grupit të vjetër; gabimi i njërit grup s'e fik për tjetrin
    }
    // Grupi ndryshoi (u krijua, u pranua një ftesë, u hoq, u largua): krejt dëgjuesit rinisen me rrugët e grupit të ri
    function kurNdryshonQasja() {
      var e = E();
      if (e && e.vendosGrupin) e.vendosGrupin(gjendjaEQasjes() === 'ok' ? gj.grupi : null);
      var hapur = gj.hapur;
      mbyllDegjuesitEFaqes();
      pastroTeDhenatEGrupit();
      nisDegjuesitEGrupit();
      nisDegjuesitPersonale();
      if (gj.admin && gj.anetaresia === 'pa-grup') migroNeseDuhet();
      if (hapur) hap();
      else thirr('te-gjitha');
      riPublikoPerGrupin();
    }
    // Grupi ndryshoi (ose u futa sërish në të njëjtin): përmbledhja ime e afateve dhe malli i dërgohen edhe atij. v384: edhe malli (më parë
    // kolegët e rinj s'e gjenin te kërkimi derisa të ndryshonte diçka)
    function riPublikoPerGrupin() {
      publikimi.nenshkrimi = null; publikimiM.nenshkrimi = null; publikimi.bllokuarDeri = 0; publikimiM.bllokuarDeri = 0;
      if (gjendjaEQasjes() !== 'ok' || !gj.grupi) return;
      if (publikimi.afatet) { clearTimeout(publikimi.kohez); publikimi.kohez = setTimeout(publikoTani, 1500); }
      if (publikimiM.p) { clearTimeout(publikimiM.kohez); publikimiM.kohez = setTimeout(publikoMallinTani, 2500); }
    }
    // Grupi i ri vendoset menjëherë (pa pritur dëgjuesin e Firestore-it, që e konfirmon pak më vonë)
    function aplikoGrupin(g, roli, emriG) {
      var gjendja = g ? 'anetar' : 'pa-grup';
      var ndryshoi = g !== gj.grupi || gj.anetaresia !== gjendja;
      gj.anetaresia = gjendja; gj.grupi = g || null; gj.roli = roli === 'pronar' ? 'pronar' : 'anetar';
      if (ndryshoi) gj.hyriSe = 0; // e sjell dëgjuesi i anëtarësisë
      gj.grupiInfo = g ? { id: g, emri: emriG || (gj.grupiInfo && gj.grupiInfo.id === g ? gj.grupiInfo.emri : '') } : null;
      ruajAnetaresine();
      if (ndryshoi) kurNdryshonQasja(); else thirr('te-gjitha');
    }
    function nisDegjuesitEGrupit() {
      var e = E();
      ndal('grupiDoc');
      nisKerkesatEGrupit();
      if (!e || !e.degjoGrupinDoc || gjendjaEQasjes() !== 'ok') return;
      var g = gj.grupi;
      d.grupiDoc = e.degjoGrupinDoc(g, function (x) {
        if (g !== gj.grupi) return;
        gj.grupiInfo = x ? { id: g, emri: x.emri || '', pronarUid: x.pronarUid || '', pronarEmri: x.pronarEmri || '' }
          : { id: g, emri: g === 'ekipa' ? 'Ekipa' : ((gj.grupiInfo && gj.grupiInfo.emri) || '') };
        ruajAnetaresine();
        siguroGrupinPublik();
        thirr('grupi');
      });
    }
    // Ftesat që më vijnë (gjithmonë, sa kohë jam i kyçur): shenja te Grupi + njoftim një herë
    // v302: emrat/{emri} → uid (që të më ftojnë sipas uid-së). Një herë për çdo llogari/emër në këtë pajisje; kur emri
    // ndryshon, i mëparshmi fshihet.
    var KEY_EMRI_REGJISTRUAR = 'stoku:emri-regjistruar';
    function regjistroEmrin() {
      var e = E(), u = o.uidIm(), em = o.emriIm ? String(o.emriIm() || '') : '';
      if (!e || !e.regjistroEmrin || !u || !em) return;
      var para = null;
      try { para = JSON.parse(lexo(KEY_EMRI_REGJISTRUAR) || 'null'); } catch (x) { para = null; }
      if (para && para.uid === u && para.emri === em) return;
      e.regjistroEmrin(para && para.uid === u ? para.emri : null).then(function (ok) {
        if (ok && o.uidIm() === u) shkruaj(KEY_EMRI_REGJISTRUAR, JSON.stringify({ uid: u, emri: em }));
      });
    }
    // v311: pamja (tema + ngjyrat) e llogarisë. Cloud-i fiton kur ka vlerë (e njëjtë në çdo pajisje); nëse s'ka ende dhe kjo pajisje
    // ka zgjedhje të ndryshme nga parazgjedhja, ngarkohet ajo. Ndryshimi nga përdoruesi ruhet menjëherë (pamjaNdryshoi).
    // v314: pa "logo" (zgjedhja e 25 logove të v313 u hoq; fusha e vjetër te llogaria injorohet)
    function pamjaEPastert(p) {
      var t = p && (p.tema === 'light' || p.tema === 'dark') ? p.tema : 'auto';
      var e = parseInt(p && p.e, 10), c = parseInt(p && p.c, 10);
      return { tema: t, e: e >= 1 && e <= 10 ? e : 1, c: c >= 1 && c <= 10 ? c : 1 };
    }
    function pamjaNjejte(a, b) { return a.tema === b.tema && a.e === b.e && a.c === b.c }
    function nisPamjen() {
      var e = E();
      ndal('pamja');
      if (!e || !e.degjoPamjen || !o.uidIm() || !o.pamjaTani || !o.vendosPamjen) return;
      var u = o.uidIm();
      d.pamja = e.degjoPamjen(function (cloud, ngaCache) {
        if (o.uidIm() !== u) return;
        var lok = pamjaEPastert(o.pamjaTani());
        if (cloud) {
          var re = pamjaEPastert(cloud);
          if (!pamjaNjejte(re, lok)) o.vendosPamjen(re);
        } else if (!ngaCache && !pamjaNjejte(lok, { tema: 'auto', e: 1, c: 1 })) {
          e.ruajPamjen(Object.assign({}, lok, { t: Date.now() })).catch(function () { /* herën tjetër */ });
        }
      });
    }
    function nisFtesatEMia() {
      regjistroEmrin();
      var e = E();
      ndal('ftesatEMia');
      gj.ftesatEMia = [];
      if (!e || !e.degjoFtesatEMia || !o.uidIm()) return;
      d.ftesatEMia = e.degjoFtesatEMia(function (lista) {
        gj.ftesatEMia = lista.filter(function (f) { return f.gid && f.gid !== gj.grupi; }).sort(function (a, b) { return (b.koha || 0) - (a.koha || 0); });
        gj.ftesatEMia.forEach(function (f) {
          if ((Date.now() - (f.koha || 0)) > 7 * 86400000 || uNjoftua('ft:' + f.id + ':' + (f.koha || 0)) || !o.njofto) return;
          o.njofto({ titulli: 'Stoku · Ftesë në grup', tag: 'ek-ft-' + f.id, pamja: 'anetaret',
            teksti: (f.ngaEmri || 'Dikush') + ' të fton në grupin "' + (f.grupiEmri || 'pa emër') + '". Hape Grupin për ta pranuar.' });
        });
        gj.ftesatGati = true;
        thirr('ftesat');
        provoPranimetAuto();
        planifikoKontrollinEKerkesave();
      }, function () { gj.ftesatEMia = []; thirr('ftesat'); });
    }
    // ---------- v242: kërkesat për t'u futur në një grup ----------
    // Kërkesa ime → pronari e pranon me një ftesë → aplikacioni im e pranon vetë (vetëm kur jam pa grup dhe e kam kërkuar
    // vetë atë grup). Grupet e kërkuara mbahen në pajisje (KEY_KERKUAR), që pranimi të bëhet edhe kur hapet më vonë.
    var KEY_KERKUAR = 'stoku:grupi:kerkuar';
    var kohezKerkesave = null, pranimiAuto = false;
    function lexoKerkuarat() {
      var x = null;
      try { x = JSON.parse(lexo(KEY_KERKUAR) || 'null'); } catch (e) { x = null; }
      return x && x.uid === o.uidIm() && x.g && typeof x.g === 'object' ? x.g : {};
    }
    function ruajKerkuarat(g) { var u = o.uidIm(); if (u) shkruaj(KEY_KERKUAR, JSON.stringify({ uid: u, g: g })); }
    function harroKerkuar(gid) { var g = lexoKerkuarat(); if (gid in g) { delete g[gid]; ruajKerkuarat(g); } }
    function nisKerkesatEMia() {
      var e = E();
      ndal('kerkesatEMia');
      gj.kerkesatEMia = []; gj.kerkesatGati = false;
      if (!e || !e.degjoKerkesatEMia || !o.uidIm()) return;
      d.kerkesatEMia = e.degjoKerkesatEMia(function (lista) {
        gj.kerkesatEMia = lista.filter(function (k) { return k.gid && k.gid !== gj.grupi; }).sort(function (a, b) { return (b.koha || 0) - (a.koha || 0); });
        var g = lexoKerkuarat(), ndr = false;
        gj.kerkesatEMia.forEach(function (k) { if (!(k.gid in g)) { g[k.gid] = k.grupiEmri || ''; ndr = true; } }); // nga një pajisje tjetër
        if (ndr) ruajKerkuarat(g);
        gj.kerkesatGati = true;
        thirr('kerkesat');
        planifikoKontrollinEKerkesave();
      }, function () { gj.kerkesatEMia = []; thirr('kerkesat'); });
    }
    // Kërkesa ime s'është më në cloud: me ftesë = u pranua (pranohet vetë); pa ftesë = admini i grupit e refuzoi
    function planifikoKontrollinEKerkesave() {
      clearTimeout(kohezKerkesave);
      kohezKerkesave = setTimeout(function () {
        if (!gj.ftesatGati || !gj.kerkesatGati || pranimiAuto) return;
        var g = lexoKerkuarat(), ka = {}, ndr = false;
        gj.kerkesatEMia.forEach(function (k) { ka[k.gid] = true; });
        Object.keys(g).forEach(function (gid) {
          if (ka[gid] || gj.ftesatEMia.some(function (f) { return f.gid === gid; })) return;
          var emriG = g[gid];
          delete g[gid]; ndr = true;
          if (gid === gj.grupi || gjendjaEQasjes() !== 'pa-grup' || !o.njofto) return;
          o.njofto({ titulli: 'Stoku · Grupi', tag: 'ek-kr-' + gid, pamja: 'anetaret',
            teksti: 'Admini i grupit "' + (emriG || 'pa emër') + '" s\'e pranoi kërkesën tënde.' });
        });
        if (ndr) { ruajKerkuarat(g); thirr('kerkesat'); }
      }, 3000);
    }
    async function provoPranimetAuto() {
      if (pranimiAuto || gjendjaEQasjes() !== 'pa-grup') return;
      var g = lexoKerkuarat();
      var f = gj.ftesatEMia.filter(function (x) { return x.gid in g; })[0];
      if (!f) return;
      pranimiAuto = true;
      var r = await pranoFtesen(f);
      pranimiAuto = false;
      if (r && r.ok) {
        ruajKerkuarat({}); // tash je në grup: kërkesat e tjera s'vlejnë më (fshihen edhe nga cloud-i)
        if (o.njofto) o.njofto({ titulli: 'Stoku · Grupi', tag: 'ek-kr-ok-' + f.gid, pamja: 'anetaret', teksti: 'Admini të pranoi: tani je në grupin "' + (f.grupiEmri || '') + '".' });
        thirr('kerkesat');
      } else if (r && r.arsye === 'ftesa-skadoi') { harroKerkuar(f.gid); thirr('kerkesat'); }
    }
    // Kërkesat për grupin tim (kur jam në grup; i pranon/refuzon pronari): shenjë + njoftim një herë te pronari
    function nisKerkesatEGrupit() {
      var e = E();
      ndal('kerkesatEGrupit');
      gj.kerkesatEGrupit = [];
      if (!e || !e.degjoKerkesatEGrupit || gjendjaEQasjes() !== 'ok') return;
      var g0 = gj.grupi;
      d.kerkesatEGrupit = e.degjoKerkesatEGrupit(function (lista) {
        if (g0 !== gj.grupi) return;
        gj.kerkesatEGrupit = lista.filter(function (k) { return k.gid === g0 && k.uid; }).sort(function (a, b) { return (a.koha || 0) - (b.koha || 0); });
        if (eshtePronar()) gj.kerkesatEGrupit.forEach(function (k) {
          if ((Date.now() - (k.koha || 0)) > 7 * 86400000 || uNjoftua('kr:' + k.id + ':' + (k.koha || 0)) || !o.njofto) return;
          o.njofto({ titulli: 'Stoku · Kërkesë për grupin', tag: 'ek-kr-' + k.id, pamja: 'anetaret',
            teksti: (k.emri || 'Dikush') + ' kërkon të hyjë në grupin tënd. Hape Grupin për ta pranuar.' });
        });
        thirr('kerkesat');
      }, function () { ndal('kerkesatEGrupit'); gj.kerkesatEGrupit = []; thirr('kerkesat'); });
    }
    // Lista publike e grupeve (kërkimi): ruhet 15 s, që të mos lexohet me çdo shkronjë; kur s'gjendet asgjë lexohet sërish
    // (p.sh. grupi sapo u krijua në një pajisje tjetër). v243: pa dallim shkronjash, ë/ç, hapësirash e shenjash
    var grupetPublike = { lista: null, koha: 0, uid: null };
    function normalizoEmrin(t) {
      var x = String(t || '').toLocaleLowerCase('sq');
      try { x = x.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) { x = x.replace(/ë/g, 'e').replace(/ç/g, 'c'); } // ë, ç, š, ć → e, c, s, c
      return x.replace(/[^a-z0-9]+/g, ' ').trim();
    }
    function perputhet(emriG, q) {
      var n = normalizoEmrin(emriG);
      if (!n) return false;
      if (n.indexOf(q) !== -1 || n.replace(/ /g, '').indexOf(q.replace(/ /g, '')) !== -1) return true;
      return q.split(' ').every(function (f) { return f && n.indexOf(f) !== -1; });
    }
    async function lexoGrupetPublike(detyro) {
      var e = E();
      if (!detyro && grupetPublike.lista && grupetPublike.uid === o.uidIm() && Date.now() - grupetPublike.koha < 15000) return { ok: true };
      var r = await e.listaEGrupeve();
      if (r.ok) grupetPublike = { lista: r.lista, koha: Date.now(), uid: o.uidIm() };
      return r;
    }
    async function kerkoGrupet(teksti) {
      var e = E(), q = normalizoEmrin(teksti);
      if (!e || !e.listaEGrupeve || !o.uidIm()) return { ok: false, lista: [] };
      if (q.replace(/ /g, '').length < 2) return { ok: true, lista: [] };
      var r = await lexoGrupetPublike(false);
      if (!r.ok) return r;
      function gjej() {
        return grupetPublike.lista.filter(function (x) {
          return x.id !== gj.grupi && (perputhet(x.emri, q) || normalizoEmrin(x.pronarEmri) === q);
        }).sort(function (a, b) {
          var ia = normalizoEmrin(a.emri).indexOf(q), ib = normalizoEmrin(b.emri).indexOf(q);
          return (ia === 0 ? 0 : 1) - (ib === 0 ? 0 : 1) || String(a.emri).localeCompare(String(b.emri), 'sq');
        }).slice(0, 30);
      }
      var lista = gjej();
      if (!lista.length && Date.now() - grupetPublike.koha > 2000) {
        var r2 = await lexoGrupetPublike(true);
        if (r2.ok) lista = gjej();
      }
      return { ok: true, lista: Emrat.perditesoListen(lista) }; // v308: pronarEmri i tanishëm
    }
    async function dergoKerkesen(gr) {
      var e = E();
      if (!e || !e.dergoKerkesen || !gr || !gr.id) return { ok: false };
      if (gjendjaEQasjes() === 'ok' && gj.grupi === gr.id) return { ok: false, arsye: 'ne-grup' };
      // Grupi më ka ftuar tashmë: pranohet ftesa
      var f = gj.ftesatEMia.filter(function (x) { return x.gid === gr.id; })[0];
      if (f) return pranoFtesen(f).then(function (r) { if (r && r.ok) r.ngaFtesa = true; return r; });
      var g = lexoKerkuarat(); g[gr.id] = String(gr.emri || ''); ruajKerkuarat(g);
      var r = await e.dergoKerkesen(gr);
      if (!r.ok) {
        harroKerkuar(gr.id);
        // Grupi s'ekziston më (mbeti vetëm te lista publike): hiqet që të mos dalë më
        if (r.leje && e.hiqGrupinPublik) e.hiqGrupinPublik(gr.id).then(function (x) { if (x && x.ok) { r.skaGrup = true; grupetPublike.lista = null; } });
        return r;
      }
      if (r.rikthyer) { harroKerkuar(gr.id); return r; } // v243: isha ende anëtar: u ktheva vetë (dëgjuesi e hap grupin)
      if (!gj.kerkesatEMia.some(function (k) { return k.gid === gr.id; })) {
        gj.kerkesatEMia = [{ id: gr.id + '_' + o.uidIm(), gid: gr.id, grupiEmri: gr.emri || '', koha: Date.now() }].concat(gj.kerkesatEMia);
        thirr('kerkesat');
      }
      return r;
    }
    async function anuloKerkesen(k) {
      var e = E();
      if (!e || !e.anuloKerkesen || !k) return { ok: false };
      harroKerkuar(k.gid); // anuluar nga unë: s'është refuzim
      var r = await e.anuloKerkesen(k.gid);
      if (r.ok) { gj.kerkesatEMia = gj.kerkesatEMia.filter(function (x) { return x.gid !== k.gid; }); thirr('kerkesat'); }
      return r;
    }
    async function pranoKerkesen(k) {
      var e = E();
      if (!e || !e.pranoKerkesen || !eshtePronar() || !k) return { ok: false };
      var r = await e.pranoKerkesen(k, gj.grupiInfo ? gj.grupiInfo.emri : '');
      if (r.ok) { gj.kerkesatEGrupit = gj.kerkesatEGrupit.filter(function (x) { return x.id !== k.id; }); thirr('kerkesat'); }
      return r;
    }
    async function refuzoKerkesen(k) {
      var e = E();
      if (!e || !e.refuzoKerkesen || !eshtePronar() || !k) return { ok: false };
      var r = await e.refuzoKerkesen(k);
      if (r.ok) { gj.kerkesatEGrupit = gj.kerkesatEGrupit.filter(function (x) { return x.id !== k.id; }); thirr('kerkesat'); }
      return r;
    }
    // Pronari: grupi del te kërkimi (një herë për çdo emër në këtë pajisje; grupet e krijuara para v242)
    // v293: emër më vete (më parë `KEY_PUBLIKUAR`, i njëjtë me atë të përmbledhjes së afateve më poshtë: të dyja shkruanin në
    // 'stoku:grupi:publikuar' dhe njëra e fshinte shenjën e tjetrës, prandaj grupi dhe afatet dërgoheshin sërish pa nevojë)
    var KEY_GRUPI_PUBLIKUAR = 'stoku:grupi:publikuar';
    function siguroGrupinPublik() {
      var e = E(), info = gj.grupiInfo;
      if (!e || !e.publikoGrupin || !eshtePronar() || !info || !info.emri || info.id !== gj.grupi) return;
      var celes = o.uidIm() + '|' + gj.grupi + '|' + info.emri;
      if (lexo(KEY_GRUPI_PUBLIKUAR) === celes) return;
      e.publikoGrupin(gj.grupi, info.emri).then(function (r) { if (r && r.ok) shkruaj(KEY_GRUPI_PUBLIKUAR, celes); });
    }
    async function kontrolloAdminin() {
      var e = E();
      if (!e || !e.eshteAdmin) return;
      var a = await e.eshteAdmin();
      if (a === null || !o.uidIm()) return; // pa internet: mbetet e fundit e ditur
      if (a !== gj.admin) { gj.admin = a; ruajAnetaresine(); thirr('te-gjitha'); }
      if (a && gj.anetaresia === 'pa-grup') migroNeseDuhet();
      regjistriPasAdminit(); // v242: tash dihet kush shkruan te regjistri (administratori) e kush dërgon për kontroll
    }
    // Administratori, një herë: grupi i vjetër (para grupeve) bëhet grupi "ekipa", me historikun
    async function migroNeseDuhet() {
      var e = E();
      if (migrimiNeRruge || !e || !e.migroEkipenEVjeter || !gj.admin || gj.anetaresia !== 'pa-grup') return;
      migrimiNeRruge = true;
      var r = await e.migroEkipenEVjeter();
      migrimiNeRruge = false;
      if (r && r.ok && !r.bere && e.grupiAktual && e.grupiAktual()) aplikoGrupin(e.grupiAktual(), 'pronar', 'Ekipa');
    }

    // ---------- Veprimet e grupit ----------
    async function krijoGrupin(emriG) {
      var e = E();
      if (!e || !e.krijoGrupin) return { ok: false };
      if (gjendjaEQasjes() === 'ok') return { ok: false, arsye: 'ne-grup' };
      var r = await e.krijoGrupin(emriG);
      if (r.ok) aplikoGrupin(r.grupi, 'pronar', String(emriG || '').trim().replace(/\s+/g, ' ').slice(0, 60));
      return r;
    }
    // A mund të largohet nga grupi aktual? Pronari i vetëm (me anëtarë të tjerë) duhet ta bëjë dikë tjetër pronar më parë.
    function mundTeLargohet() {
      if (gjendjaEQasjes() !== 'ok') return { ok: true, iFundit: false };
      if (!gj.anetaret.length) return { ok: false, arsye: 'duke-ngarkuar' };
      var uIm = o.uidIm();
      var tjeret = gj.anetaret.filter(function (a) { return a.uid !== uIm; });
      // v246: admini i vetëm mund të largohet: adminin e merr kolegu që ka hyrë më herët në grup
      if (gj.roli === 'pronar' && tjeret.length && !tjeret.some(function (a) { return a.pronar; })) {
        var tr = tjeret.slice().sort(function (a, b) { return (a.kycurSe || 0) - (b.kycurSe || 0) || String(a.emri).localeCompare(String(b.emri)); })[0];
        return { ok: true, iFundit: false, trashegimtari: tr.uid, trashegimtariEmri: tr.emri };
      }
      return { ok: true, iFundit: !tjeret.length };
    }
    async function pranoFtesen(f) {
      var e = E();
      if (!e || !e.pranoFtesen || !f) return { ok: false };
      var neGrup = gjendjaEQasjes() === 'ok', m = mundTeLargohet();
      if (neGrup && !m.ok) return m;
      var r = await e.pranoFtesen(f, neGrup && m.iFundit, neGrup ? m.trashegimtari : null);
      if (r.ok || r.arsye === 'ftesa-skadoi') gj.ftesatEMia = gj.ftesatEMia.filter(function (x) { return x.id !== f.id; });
      if (r.ok) aplikoGrupin(f.gid, 'anetar', f.grupiEmri || '');
      else if (r.arsye === 'ftesa-skadoi') thirr('ftesat');
      return r;
    }
    async function refuzoFtesen(f) {
      var e = E();
      if (!e || !e.refuzoFtesen || !f) return { ok: false };
      var r = await e.refuzoFtesen(f);
      if (r.ok) { gj.ftesatEMia = gj.ftesatEMia.filter(function (x) { return x.id !== f.id; }); thirr('ftesat'); }
      return r;
    }
    async function largohuNgaGrupi() {
      var e = E();
      if (!e || !e.largohuNgaGrupi || gjendjaEQasjes() !== 'ok') return { ok: false };
      var m = mundTeLargohet();
      if (!m.ok) return m;
      var r = await e.largohuNgaGrupi(m.iFundit, m.trashegimtari);
      if (r.ok) { harroGrupinEFundit(); aplikoGrupin(null); }
      return r;
    }
    // Pronari: fton një emër përdoruesi
    // v302: me uidP (administratori, nga lista e llogarive) ftesa i lidhet direkt asaj llogarie
    async function ftoNeGrup(emriP, uidP) {
      var e = E();
      if (!e || !e.ftoNeGrup || !eshtePronar()) return { ok: false, arsye: 'jo-pronar' };
      var p = String(emriP || '').trim().toLowerCase();
      if (gj.anetaret.some(function (a) { return (uidP && a.uid === uidP) || String(a.emri || '').toLowerCase() === p; })) return { ok: false, arsye: 'anetar' };
      if (gj.ftesatEGrupit.some(function (f) { return (uidP && f.uid === uidP) || f.perdoruesi === p; })) return { ok: false, arsye: 'e-ftuar' };
      return e.ftoNeGrup(p, gj.grupiInfo ? gj.grupiInfo.emri : '', uidP);
    }
    async function anuloFtesen(f) {
      var e = E();
      if (!e || !e.anuloFtesen || !eshtePronar() || !f) return { ok: false };
      return e.anuloFtesen(f.id);
    }
    async function ndryshoRolin(a, roli) {
      var e = E();
      if (!e || !e.ndryshoRolin || !eshtePronar() || !a) return { ok: false };
      if (roli !== 'pronar' && !gj.anetaret.some(function (x) { return x.uid !== a.uid && x.pronar; })) return { ok: false, arsye: 'pronari-i-vetem' };
      return e.ndryshoRolin(a.uid, roli);
    }
    async function riemertoGrupin(emriG) {
      var e = E();
      if (!e || !e.riemertoGrupin || !eshtePronar()) return { ok: false };
      var r = await e.riemertoGrupin(emriG);
      if (r.ok && gj.grupiInfo) { gj.grupiInfo.emri = String(emriG).trim().replace(/\s+/g, ' ').slice(0, 60); ruajAnetaresine(); thirr('grupi'); }
      return r;
    }
    // Administratori: llogaritë jashtë grupit tim (për fshirje ose ftesë)
    function llogariteJashte() {
      if (!gj.admin || !gj.krejtLlogarite) return [];
      var uIm = o.uidIm(), neGrup = {};
      gj.anetaret.forEach(function (a) { neGrup[a.uid] = true; });
      return gj.krejtLlogarite.filter(function (a) { return !neGrup[a.uid] && a.uid !== uIm; })
        .sort(function (x, y) { return (y.kycurSe || y.aktivSe || 0) - (x.kycurSe || x.aktivSe || 0); });
    }
    // Pronari: heq një anëtar nga grupi (jo veten)
    async function hiqNgaEkipa(a) {
      var e = E();
      if (!e || !e.hiqNgaGrupi || !eshtePronar() || !a || a.uid === o.uidIm()) return { ok: false };
      var r = await e.hiqNgaGrupi(a.uid);
      if (r.ok) { gj.anetaret = gj.anetaret.filter(function (x) { return x.uid !== a.uid; }); thirr('anetaret'); }
      return r;
    }
    // Administratori: fshin llogarinë komplet (jo veten, jo një administrator tjetër)
    async function fshijLlogarine(a) {
      var e = E();
      if (!e || !e.fshijLlogarine || !gj.admin || !a || a.uid === o.uidIm() || a.admin) return { ok: false };
      var r = await e.fshijLlogarine(a.uid, a.emri);
      if (r.ok) {
        gj.anetaret = gj.anetaret.filter(function (x) { return x.uid !== a.uid; });
        if (gj.krejtLlogarite) gj.krejtLlogarite = gj.krejtLlogarite.filter(function (x) { return x.uid !== a.uid; });
        delete gj.dyqanet[a.uid];
        if (gj.permbledhjet) delete gj.permbledhjet[a.uid];
        thirr('anetaret');
      }
      return r;
    }
    // Kërkesë për heqje nga rafti (çdo anëtar): te një koleg (perUid) ose te i gjithë grupi
    function koleget() { var im = o.uidIm(); return anetaretEDukshem().filter(function (a) { return a.uid !== im; }); }
    async function kerkoHeqjen(k) {
      var e = E();
      if (!e || !e.kerkoHeqjen) return { ok: false };
      var lista = koleget(), per = null;
      if (k.perUid) { lista.forEach(function (a) { if (a.uid === k.perUid) per = a; }); if (!per) return { ok: false, arsye: 'anetari' }; }
      if (!lista.length) return { ok: false, arsye: 'pa-kolege' };
      return e.kerkoHeqjen({ produktet: k.produktet, shenim: k.shenim, perUid: per ? per.uid : '', perEmri: per ? per.emri : '' },
        per ? [per.uid] : lista.map(function (a) { return a.uid; }));
    }
    async function kryejKerkesen(nj) {
      var e = E();
      if (!e || !e.kryejKerkesen) return { ok: false };
      var r = await e.kryejKerkesen(nj);
      if (r && r.ok) { nj.kryer = true; gj.njoftimetPalexuara = gj.njoftimetPalexuara.filter(function (x) { return x.id !== nj.id; }); thirr('njoftimet'); }
      return r;
    }
    // Pronari i grupit: 'feed' (aktiviteti)
    async function pastro(k) {
      var e = E();
      if (!e || !eshtePronar() || !e.pastroKoleksionin) return { ok: false };
      return e.pastroKoleksionin(k);
    }
    // Administratori: stoku i plotë i një anëtari (vetëm lexim)
    async function merrStokun(uid) {
      var c = o.cloud && o.cloud();
      if (!c || !c.merrDyqaninEPerdoruesit || !gj.admin) return { ok: false };
      if (uid === o.uidIm() && o.stokuIm) return { ok: true, produktet: o.stokuIm().produktet, foldera: o.stokuIm().foldera };
      var r = await c.merrDyqaninEPerdoruesit(uid);
      if (!r || !r.ok) return { ok: false, kodi: r && r.kodi };
      return { ok: true, produktet: (r.gjendja && r.gjendja.produktet) || [], foldera: (r.gjendja && r.gjendja.foldera) || [] };
    }
    // Administratori: heq / kthen / fshin një afat të një kolegu direkt në dyqanin e tij; pronari njoftohet
    async function adminNdryshoAfatin(afat, veprimi) {
      var c = o.cloud && o.cloud(), e = E();
      if (!c || !c.ndryshoDyqaninEPerdoruesit || !e || !gj.admin || !afat || afat.pronariUid === o.uidIm()) return { ok: false };
      var uGjet = true;
      var r = await c.ndryshoDyqaninEPerdoruesit(afat.pronariUid, function (gjendja) {
        var g = ndryshoAfatinNeGjendje(gjendja, afat.id, veprimi, o.emriIm());
        if (!g) { uGjet = false; return gjendja; }
        return g;
      });
      if (!r || !r.ok) return r || { ok: false };
      if (!uGjet) return { ok: false, arsye: 'nuk-u-gjet' };
      // v384: me emrat e marketeve të tij (si përmbledhja që e dërgon vetë aplikacioni i tij); pa to grupi i humbte derisa ai ta hapte Stoku-n
      var M = MKM(), afT = (r.gjendja && r.gjendja.afatet) || [];
      var p = permbledhjaEAfateve(M ? M.meEmra(afT, M.pastro(r.gjendja && r.gjendja.marketet)) : afT);
      if (!gj.permbledhjet) gj.permbledhjet = {};
      gj.permbledhjet[afat.pronariUid] = { emri: afat.pronariEmri || '', afatet: p, ndryshuarSe: Date.now() };
      if (gj.dyqanet[afat.pronariUid]) gj.dyqanet[afat.pronariUid] = { afatet: afatetEPastra(r.gjendja && r.gjendja.afatet), merrurSe: Date.now() };
      thirr('dyqanet');
      if (e.publikoAfatetPer) e.publikoAfatetPer(afat.pronariUid, afat.pronariEmri || '', p);
      var te = { lloji: 'admin-afat', veprimi: veprimi, afatId: afat.id, produkti: afat.emri || afat.barkodi || '', barkodi: afat.barkodi || '', data: afat.data || '' };
      e.dergoNjoftim(afat.pronariUid, te);
      e.shtoNgjarje(Object.assign({ pronariUid: afat.pronariUid, pronariEmri: afat.pronariEmri || '' }, te));
      return { ok: true };
    }

    // ---------- Gjithmonë, sa kohë je i kyçur ----------
    function nisGjithmone() {
      var e = E();
      ndalGjithmone(true);
      if (!e || !o.uidIm()) return;
      ngarkoAnetaresine();
      lexoFurnizuesitPublike(true); // v211: sugjerimet e furnizuesit (edhe pa grup)
      e.nisPranine();
      if (e.dergoRadhen) e.dergoRadhen(); // aktiviteti/njoftimet që mbetën pa u dërguar herën e kaluar
      if (e.pastroOrarinEJetim) e.pastroOrarinEJetim();
      if (e.degjoGrupin) {
        var gFundit = gj.grupi || grupiIFundit(); // v243: për rikthimin, nëse treguesi te Firebase humbi
        d.anetaresia = e.degjoGrupin(function (r) {
          if (r.gjendja === 'gabim') return; // pa internet: mbetet gjendja e fundit e ditur
          if (r.uHoq) harroGrupinEFundit(); // të hoqi pronari (ose grupi u fshi): s'ka çfarë të rikthehet
          var gRi = r.gjendja === 'anetar' ? r.grupi : null;
          var roliRi = r.gjendja === 'anetar' && r.roli === 'pronar' ? 'pronar' : 'anetar';
          var ndryshoiGrupi = r.gjendja !== gj.anetaresia || gRi !== gj.grupi;
          // v384: të njëjtin grup e lashë (ose më hoqën) dhe u futa sërish, ndërsa Stoku ishte i mbyllur: dokumentet e mia te grupi u fshinë
          var hyriRi = gRi ? r.hyriSe || 0 : 0, uFutaSerish = !ndryshoiGrupi && !!gRi && hyriRi !== (gj.hyriSe || 0);
          gj.hyriSe = hyriRi;
          if (uFutaSerish) { ruajAnetaresine(); riPublikoPerGrupin(); }
          if (!ndryshoiGrupi && roliRi === gj.roli) return;
          gj.anetaresia = r.gjendja; gj.grupi = gRi; gj.roli = roliRi;
          if (ndryshoiGrupi) gj.grupiInfo = gRi ? { id: gRi, emri: '' } : null;
          ruajAnetaresine();
          if (ndryshoiGrupi) kurNdryshonQasja(); else { siguroGrupinPublik(); thirr('te-gjitha'); }
          provoPranimetAuto(); // v242: u pranua kërkesa ndërsa s'dihej ende a jam në grup
        }, gFundit);
        kontrolloAdminin();
      } else gj.anetaresia = 'pa-rregulla';
      nisDegjuesitEGrupit();
      nisFtesatEMia();
      nisPamjen(); // v311
      nisKerkesatEMia();
      nisDegjuesitPersonale();
      nisRegjistrin(); // v242: regjistri i përbashkët (edhe pa grup)
      // Administratori e fshiu këtë llogari → aplikacioni e mbyll dhe e fshin (o.llogariaUFshi)
      if (e.degjoFshirjen && o.llogariaUFshi) d.fshirja = e.degjoFshirjen(function (x) { ndal('fshirja'); try { o.llogariaUFshi(x); } catch (er) { /* ok */ } });
      if (gj.hapur) hap(); // Grupi ishte i hapur kur u hyr në llogari → lidhu tani
    }
    // ---------- Kujtesa e produkteve e përbashkët për grupin (v197) ----------
    // Kopja në pajisje plotëson menjëherë (edhe pa internet); grupi është burimi i përbashkët. Ndryshimet e bëra këtu
    // dërgohen te grupi 2 s më vonë (bashkë), ato të kolegëve vijnë në kohë reale.
    var KEY_KUJTESA_GRUPI = 'stoku:kujtesa:grupi';
    var kujtesaGj = { gati: false, pritje: {}, kohez: null, degjon: false, riprovimet: 0 };
    // v361 (pronari: "100% pas qdo ndryshimi me u rujt qdo sen ne cloud"): dërgimi që dështon provohet vetë sërish, me pritje
    // që rritet (15 s, 30 s, 1 min, ... deri 10 min). Më parë provohej vetëm me ndryshimin e radhës (mund të mbetej pa u dërguar).
    function pritjaERiprovimit(n) { return Math.min(600000, 15000 * Math.pow(2, Math.min(n, 6))); }
    function kujtesaPajisjes() { var A = AF(); return A && A.kujtesa ? A.kujtesa() : null; }
    function nisKujtesen() {
      var e = E(), K = kujtesaPajisjes();
      ndal('kujtesa'); kujtesaGj.gati = false; kujtesaGj.riprovimet = 0;
      if (!e || !K || !e.degjoKujtesen || !o.uidIm() || gjendjaEQasjes() !== 'ok' || !gj.grupi) return;
      if (!kujtesaGj.degjon) {
        kujtesaGj.degjon = true;
        K.degjo(function (barkodet) { barkodet.forEach(function (b) { kujtesaGj.pritje[b] = true; }); planifikoDergiminEKujteses(); });
      }
      // v198: kopja e pajisjes s'fshihet kurrë kur del nga grupi ose kalon në një tjetër (vlen si kujtesë)
      shkruaj(KEY_KUJTESA_GRUPI, gj.grupi);
      d.kujtesa = e.degjoKujtesen(function (remote, info) {
        if (info && info.ngaKopja) { if (K.bashko(paTeKontrolluarat(remote))) thirr('kujtesa'); return; } // v252: dërgimi pret serverin
        K.bashko(paTeKontrolluarat(remote));
        if (!kujtesaGj.gati) { // hera e parë: ajo që kjo pajisje di më mirë (p.sh. e mësuar para grupit) shkon te grupi
          kujtesaGj.gati = true;
          K.perDergim(remote).forEach(function (b) { kujtesaGj.pritje[b] = true; });
        }
        planifikoDergiminEKujteses();
        thirr('kujtesa');
      }, function () { /* p.sh. rregullat e reja s'janë vendosur ende: mbetet kujtesa e pajisjes */ });
    }
    // v384 (siguria): te pajisja e administratorit çfarë është "e kontrolluar" (s) vjen VETËM nga regjistri, që e shkruan vetëm ai. Kujtesën e
    // grupit e shkruan çdo anëtar: me një `s` të falsifikuar, një emër i gabuar (ose një fshirje) kalonte prej këtu te regjistri i përbashkët i
    // krejt llogarive pa u kontrolluar. Te të tjerët s'ndryshon gjë (ata s'shkruajnë dot te regjistri).
    function paTeKontrolluarat(remote) {
      if (!eshteUidAdmin(o.uidIm()) || !remote || typeof remote !== 'object') return remote;
      var h = Object.create(null);
      Object.keys(remote).forEach(function (b) { var x = remote[b]; if (!(x && typeof x === 'object' && x.s && (x.x || !x.r))) h[b] = x; });
      return h;
    }
    function planifikoDergiminEKujteses(ms) {
      if (!kujtesaGj.gati) return; // pritet gjendja e grupit, që të mos mbishkruhet diçka më e mirë atje
      if (kujtesaGj.dukeDerguar) { kujtesaGj.serish = true; return; }
      clearTimeout(kujtesaGj.kohez);
      kujtesaGj.kohez = setTimeout(async function () {
        var e = E(), K = kujtesaPajisjes(), bs = Object.keys(kujtesaGj.pritje), g0 = gj.grupi;
        if (!e || !K || !bs.length || !gj.grupi || !kujtesaGj.gati) return;
        kujtesaGj.pritje = {};
        kujtesaGj.dukeDerguar = true;
        var r;
        try { r = await e.ruajKujtesen(K.hyrjePerGrup(bs)); } catch (er) { r = { ok: false }; }
        kujtesaGj.dukeDerguar = false;
        if (gj.grupi !== g0) return;
        if (r && r.ok) { kujtesaGj.riprovimet = 0; if (kujtesaGj.serish || Object.keys(kujtesaGj.pritje).length) { kujtesaGj.serish = false; planifikoDergiminEKujteses(); } return; }
        bs.forEach(function (b) { kujtesaGj.pritje[b] = true; });
        kujtesaGj.serish = false;
        planifikoDergiminEKujteses(pritjaERiprovimit(kujtesaGj.riprovimet++)); // v361: provohet vetë sërish
      }, ms === undefined ? 2000 : ms);
    }
    // ---------- v242: regjistri i përbashkët i Stoku-t (produktet dhe furnizuesit, për të gjitha llogaritë) ----------
    // Kushdo me llogari e merr regjistrin (kujtesa/*: vetëm çfarë ka kontrolluar administratori) dhe e shton te kujtesa e
    // pajisjes: emri del kur skanon, listat te Cilësimet → Stoku. Çfarë mëson/shkruan dikush dhe s'është te regjistri shkon
    // te pritja e tij (kujtesa_pritje/{uid}); administratori i merr krejt pritjet si "në pritje" (pa `s`, me emrin e
    // autorit) dhe i kontrollon te Cilësimet → Stoku. Vetëm çfarë ruan/fshin administratori kalon te regjistri.
    var KEY_PRITJA = 'stoku:kujtesa:pritja', PRITJA_MAKS = 3000;
    var regj = { gati: false, remote: {}, degjon: false, ndryshuar: {}, kohez: null, adminiDihet: false, pritjet: null, riprovimet: 0, kohezLeximit: null };
    // v248: barkodi që administratori e ka vendosur te regjistri (i kontrolluar ose i fshirë prej tij): pritja e kolegëve
    // s'vlen më për të. Pa këtë, kur pajisja e administratorit s'e kishte më në kujtesë (p.sh. kujtesa plot, të dhënat e
    // pastruara), një koleg që e kishte skanuar dikur e kthente produktin e kontrolluar te "Produktet e reja".
    function vendosurNgaAdmini(b) { var r = regj.remote[b]; return !!(r && typeof r === 'object' && r.s); }
    function nisRegjistrin() {
      var e = E(), K = kujtesaPajisjes();
      ndal('regjistri'); ndal('pritjet');
      regj.gati = false; regj.remote = {}; regj.ndryshuar = {}; regj.adminiDihet = false; regj.pritjet = null; regj.gabim = false;
      regj.riprovimet = 0; clearTimeout(regj.kohezLeximit); regj.kohezLeximit = null; clearTimeout(regj.kohezPritjes);
      if (!e || !K || !e.degjoRegjistrin || !o.uidIm()) return;
      if (!regj.degjon) {
        regj.degjon = true;
        K.degjo(function (barkodet) { barkodet.forEach(function (b) { regj.ndryshuar[b] = true; }); planifikoRegjistrin(); });
      }
      degjoRegjistrinTani();
    }
    function degjoRegjistrinTani() {
      var e = E(), K = kujtesaPajisjes();
      ndal('regjistri');
      if (!e || !K || !e.degjoRegjistrin || !o.uidIm()) return;
      var u0 = o.uidIm();
      d.regjistri = e.degjoRegjistrin(function (remote, info) {
        // v252: kopja e pajisjes (para serverit) vetëm plotëson emrat; dërgimi pret listën nga serveri
        if (info && info.ngaKopja) { if (K.bashko(remote || {})) thirr('kujtesa'); return; }
        regj.remote = remote || {};
        var n = K.bashko(regj.remote);
        var iPari = !regj.gati;
        regj.gati = true;
        if (iPari && regj.pritjet) { var pr = regj.pritjet; regj.pritjet = null; zbatoPritjet(pr); } // erdhën para regjistrit
        if (iPari && gj.admin && regj.adminiDihet) K.perDergim(regj.remote).forEach(function (b) { regj.ndryshuar[b] = true; });
        regj.gabim = false;
        planifikoRegjistrin();
        if (n || iPari) thirr('kujtesa');
      }, function () { // p.sh. pa internet ose token i skaduar: mbetet kujtesa e pajisjes dhe e grupit
        regj.gabim = true;
        if (regj.pritjet) { var pr = regj.pritjet; regj.pritjet = null; zbatoPritjet(pr); }
        // v361: më parë dëgjimi mbetej i ndalur deri në rihapje dhe ruajtjet e administratorit s'dërgoheshin fare
        ndal('regjistri');
        clearTimeout(regj.kohezLeximit);
        regj.kohezLeximit = setTimeout(function () { if (o.uidIm() === u0 && !d.regjistri) degjoRegjistrinTani(); }, 60000);
        planifikoRegjistrin(); // administratori dërgon edhe pa regjistrin
      });
    }
    // Pasi dihet a jam administrator: ai dërgon çfarë di (të kontrolluarat) dhe dëgjon pritjet; të tjerët dërgojnë pritjen
    function regjistriPasAdminit() {
      var e = E(), K = kujtesaPajisjes();
      if (!e || !K || !o.uidIm() || regj.adminiDihet) return;
      regj.adminiDihet = true;
      if (gj.admin) {
        if (regj.gati) K.perDergim(regj.remote).forEach(function (b) { regj.ndryshuar[b] = true; });
        degjoPritjetTani();
      }
      planifikoRegjistrin();
    }
    function degjoPritjetTani() {
      var e = E(), u0 = o.uidIm();
      if (!e || !e.degjoPritjet || d.pritjet || !u0) return;
      d.pritjet = e.degjoPritjet(function (lista) {
        if (!regj.gati && !regj.gabim) { regj.pritjet = lista; return; } // v248: pritet regjistri (çfarë është kontrolluar tashmë)
        zbatoPritjet(lista);
      }, function () { // v384 (si në Android): provohet sërish pas 1 minute; më parë "Produktet e reja" s'vinin më deri në rihapjen e Stoku-t
        ndal('pritjet');
        clearTimeout(regj.kohezPritjes);
        regj.kohezPritjes = setTimeout(function () { if (o.uidIm() === u0 && gj.admin) degjoPritjetTani(); }, 60000);
      });
    }
    // v258: të dhënat shembull të provës si vizitor (mbushProven te porta.js) s'janë produkte të vërteta. Aplikacioni Android
    // (para vendas-v72) i dërgonte te pritja pas provës: administratori i fshin vetë (si me dorë, fshirja shkon te regjistri),
    // të tjerët s'i dërgojnë kurrë. Vetëm kur barkodi dhe emri (ose emri i furnizuesit) janë saktësisht si te prova.
    var PROVA_PRODUKTET = {
      '2000100000014': 'Bukë e bardhë 500g', '2000100000021': 'Oriz 1kg', '2000100000038': 'Makarona 500g', '2000100000045': 'Vaj luledielli 1L',
      '2000200000013': 'Ujë natyral 1.5L', '2000200000020': 'Lëng portokalli 1L', '2000200000037': 'Pije e gazuar 0.5L',
      '2000300000012': 'Sapun i lëngshëm 500ml', '2000300000029': 'Pastë dhëmbësh 75ml',
      '2000400000011': 'Qumësht 1L', '2000400000028': 'Kos 500g', '2000400000035': 'Djathë i bardhë 400g', '2000400000042': 'Jogurt frutash 150g'
    };
    var PROVA_FURNIZUESIT = ['Furnizuesi A', 'Furnizuesi B', 'Furnizuesi C'];
    var FURN_PARA_K = 'furnizuesi ';
    function eShembullIProves(k, x) {
      if (k.indexOf(FURN_PARA_K) === 0) return PROVA_FURNIZUESIT.indexOf((x && x.e) || k.slice(FURN_PARA_K.length)) !== -1;
      return Object.prototype.hasOwnProperty.call(PROVA_PRODUKTET, k) && PROVA_PRODUKTET[k] === (x && x.e);
    }
    function pastroProven() {
      var K = kujtesaPajisjes();
      if (!K || !gj.admin || !K.lista || !K.fshij) return;
      K.lista().forEach(function (p) { if (p.nePritje && eShembullIProves(p.barkodi, { e: p.emri })) K.fshij(p.barkodi); });
      if (K.furnizuesit && K.fshijFurnizuesin) K.furnizuesit().forEach(function (f) { if (f.nePritje && !f.fshire && PROVA_FURNIZUESIT.indexOf(f.emri) !== -1) K.fshijFurnizuesin(f.emri); });
    }
    // Administratori: pritja e të gjitha llogarive → "Produktet e reja" (pa `s`, me emrin e autorit)
    function zbatoPritjet(lista) {
      var K = kujtesaPajisjes(), uIm = o.uidIm(), h = Object.create(null);
      if (!K) return;
      lista.forEach(function (doc) {
        if (!doc || doc.id === uIm || !doc.p || typeof doc.p !== 'object') return;
        Object.keys(doc.p).forEach(function (b) {
          var x = doc.p[b];
          if (!x || typeof x !== 'object' || x.x) return; // fshirjet e të tjerëve s'vlejnë këtu
          if (vendosurNgaAdmini(b)) return; // v248: e kontrolluar (ose e fshirë) nga administratori: s'del sërish për kontroll
          // Çdo gjë nga pritja pret kontrollin: pa `s` (s'mund ta kalojë kontrollin vetë), me emrin e autorit
          var y = Object.assign({}, x); delete y.s;
          if (!y.n) y.n = String(doc.emri || '').slice(0, 40);
          if (!y.n) y.r = 1;
          if (!h[b] || (Number(y.k) || 0) > (Number(h[b].k) || 0)) h[b] = y;
        });
      });
      if (K.bashko(h)) thirr('kujtesa');
      pastroProven();
    }
    function hashiI(t) { var h = 5381; for (var i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0; return h.toString(36) + ':' + t.length; }
    // v361: administratori dërgon çfarë ka kontrolluar edhe kur regjistri s'është lexuar (p.sh. dëgjimi dështoi); të tjerët e presin
    function mundDergimin() { return regj.adminiDihet && (regj.gati || gj.admin); }
    function planifikoRegjistrin(ms) {
      if (!mundDergimin()) return;
      if (regj.dukeDerguar) { regj.serish = true; return; } // dërgimi që po punon s'ndërpritet; pas tij planifikohet sërish
      clearTimeout(regj.kohez);
      regj.kohez = setTimeout(async function () {
        var e = E(), K = kujtesaPajisjes(), u0 = o.uidIm();
        if (!e || !K || !u0 || !mundDergimin()) return;
        function pasDergimit(ok) {
          regj.dukeDerguar = false;
          if (o.uidIm() !== u0) return;
          if (ok) { regj.riprovimet = 0; if (regj.serish) { regj.serish = false; planifikoRegjistrin(); } return; }
          regj.serish = false;
          planifikoRegjistrin(pritjaERiprovimit(regj.riprovimet++)); // v361: provohet vetë sërish (15 s ... 10 min)
        }
        if (gj.admin) {
          // Administratori: te regjistri vetëm çfarë ka kontrolluar (ruajtur ose fshirë prej tij), jo ato në pritje
          var bs = Object.keys(regj.ndryshuar);
          regj.ndryshuar = {};
          if (!bs.length) return;
          var hy = K.hyrjePerGrup(bs), te = {};
          Object.keys(hy).forEach(function (b) { var x = hy[b]; if (x.s === 1 && (x.x === 1 || x.r !== 1)) te[b] = x; });
          if (!Object.keys(te).length) return;
          regj.dukeDerguar = true;
          var r;
          try { r = await e.ruajRegjistrin(te); } catch (er) { r = { ok: false }; }
          if (!r || !r.ok) {
            bs.forEach(function (b) { regj.ndryshuar[b] = true; });
            try { console.warn('Stoku: regjistri s\'u ruajt në cloud', r && (r.kodi || r.arsye)); } catch (er2) { /* ok */ }
          }
          pasDergimit(!!(r && r.ok));
          return;
        }
        regj.ndryshuar = {};
        if (!e.ruajPritjen || !regj.gati) return;
        // Të tjerët: çfarë di pajisja dhe s'është (ose është ndryshe) te regjistri → pritja ime, më të rejat të parat
        var hyr = K.hyrjePerGrup(K.perDergim(regj.remote)), lista = [];
        // v248: s'dërgohet për kontroll çfarë administratori e ka vendosur tashmë te regjistri
        Object.keys(hyr).forEach(function (b) { if (hyr[b].x !== 1 && !vendosurNgaAdmini(b) && !eShembullIProves(b, hyr[b])) lista.push(b); });
        lista.sort(function (a, b) { return (Number(hyr[b].k) || 0) - (Number(hyr[a].k) || 0); });
        var p = {};
        lista.slice(0, PRITJA_MAKS).forEach(function (b) { p[b] = hyr[b]; });
        var celes = o.uidIm() + '|' + hashiI(JSON.stringify(p, Object.keys(p).sort().concat(['e', 'f', 'k', 'a', 'm', 's', 'n', 'x', 'r'])));
        if (lexo(KEY_PRITJA) === celes) return; // asgjë e re për administratorin
        regj.dukeDerguar = true;
        var r2;
        try { r2 = await e.ruajPritjen(p); } catch (er) { r2 = { ok: false }; }
        if (r2 && r2.ok) shkruaj(KEY_PRITJA, celes);
        pasDergimit(!!(r2 && r2.ok));
      }, ms === undefined ? 2500 : ms);
    }
    // Njoftimet personale (zilja), vetëm kur ke qasje në grup
    function nisDegjuesitPersonale() {
      var e = E();
      ndal('njoftimet');
      nisKujtesen();
      if (!e || !o.uidIm() || gjendjaEQasjes() !== 'ok') {
        gj.njoftimetPalexuara = [];
        thirr('njoftimet');
        return;
      }
      d.njoftimet = e.degjoNjoftimetEPalexuara(function (lista) {
        lista.sort(function (a, b) { return (b.koha || 0) - (a.koha || 0); });
        gj.njoftimetPalexuara = Emrat.perditesoListen(lista); // v308
        lista.forEach(function (n) {
          if (uNjoftua('nj:' + n.id)) return;
          if ((Date.now() - (n.koha || 0)) >= 2 * 86400000 || !o.njofto) return;
          // Kërkesat (dhe, me Worker-in 161+, të gjitha njoftimet e grupit) vijnë edhe si push: kur push-i punon, njoftimi lokal
          // në sfond do të ishte i dyfishtë
          var ngaPush = (/^kerkese-/.test(n.lloji) && e.pushAktiv && e.pushAktiv()) || !!(e.pushPerNjoftimet && e.pushPerNjoftimet());
          o.njofto({ titulli: /^kerkese-/.test(n.lloji) ? 'Stoku · Hiqe nga rafti' : n.lloji === 'fjalekalimi' ? 'Stoku · Fjalëkalimi' : 'Stoku · Grupi', teksti: tekstiNjoftimit(n), tag: 'ek-nj-' + n.id, pamja: 'njoftimet', vetemNePerpara: ngaPush });
        });
        zbatoAfatetEKolegeve(lista);
        thirr('njoftimet');
      }, function () { /* p.sh. rregullat ende pa u vendosur — thjesht s'ka njoftime */ });
      if (e.aktivizoPush) e.aktivizoPush().then(function () { thirr('push'); }, function () { /* ok */ });
      setTimeout(kontrolloDergimet, 8000);
    }

    // ---------- v297: afati për një koleg ----------
    // Dërgimet e mia ende pa përgjigje: vetëm në këtë pajisje, të fshehura (s'dalin askund). Shërbejnë si rezervë kur
    // Worker-i s'e kthen afatin pas 10 ditëve.
    function celesiDergimeve() { return 'stoku:ekipa:afat-derguar:' + o.uidIm(); }
    function celesiKthimeve() { return 'stoku:ekipa:afat-kthyer:' + o.uidIm(); }
    function lexoListen(k) { try { var l = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(l) ? l : []; } catch (x) { return []; } }
    function ruajListen(k, l) { try { localStorage.setItem(k, JSON.stringify(l)); } catch (x) { /* ok */ } }
    function hiqDergimin(id) { if (o.uidIm()) ruajListen(celesiDergimeve(), lexoListen(celesiDergimeve()).filter(function (x) { return x && x.id !== id; })); }
    // Afati i kthyer hyn te afatet e mia një herë të vetme (id e caktuar: dy pajisje s'e dyfishojnë)
    function ktheAfatinTek(dergimId, afat) {
      if (!o.uidIm() || !dergimId) return false;
      var l = lexoListen(celesiKthimeve());
      if (l.indexOf(dergimId) >= 0) { hiqDergimin(dergimId); return false; }
      var shtuar = false;
      if (o.ktheAfatin) { try { shtuar = !!o.ktheAfatin(afatiPerKolegun(afat), idAfatitKthyer(dergimId)); } catch (x) { return false; } }
      l.push(dergimId); ruajListen(celesiKthimeve(), l.slice(-300));
      hiqDergimin(dergimId);
      return shtuar;
    }
    // Njoftimet e reja te zilja ime: kthimet (refuzim / 10 ditë) zbatohen vetë; pranimet e heqin dërgimin nga rezerva
    // v315 (pronari: "ja qova e heki prej rafti erdh njoftimi po produkti hala osht si ne raft nfaqe te afatet"): kur një koleg
    // e kryen kërkesën time për heqje ("kerkese-kryer": njoftimi te zilja ose ngjarja te aktiviteti me kerkuesUid = unë),
    // afatet e mia me të njëjtin barkod (dhe datë, kur dihet) shënohen të hequra me emrin e tij. Një herë për çdo kërkesë.
    function celesiKerkesaveKryer() { return 'stoku:ekipa:kerkese-kryer:' + o.uidIm(); }
    function zbatoKerkesatEKryera(lista) {
      if (!o.uidIm() || !o.zbatoKerkesenEKryer) return;
      var bere = lexoListen(celesiKerkesaveKryer()), ndryshoi = false;
      (lista || []).forEach(function (n) {
        if (!n || n.lloji !== 'kerkese-kryer' || !n.uid || n.uid === o.uidIm()) return;
        if (n.kerkuesUid !== undefined && n.kerkuesUid !== o.uidIm()) return; // ngjarje te aktiviteti për kërkesën e dikujt tjetër
        var c = n.kerkeseId || n.id;
        if (!c || bere.indexOf(c) !== -1) return;
        try { o.zbatoKerkesenEKryer({ produktet: listaEKerkeses(n), emri: n.emri || '', koha: n.koha || Date.now() }); } catch (x) { /* ok */ }
        bere.push(c); ndryshoi = true;
      });
      if (ndryshoi) ruajListen(celesiKerkesaveKryer(), bere.slice(-300));
    }
    function zbatoAfatetEKolegeve(lista) {
      var e = E();
      zbatoKerkesatEKryera(lista);
      (lista || []).forEach(function (n) {
        if (n.lloji === 'afat-kthyer' && n.dergimId && !n.zbatuar) {
          ktheAfatinTek(n.dergimId, n.afat);
          n.zbatuar = true;
          if (e && e.shenoAfatinTeKthyer) e.shenoAfatinTeKthyer(n.id);
        } else if (n.lloji === 'afat-pranuar' && n.dergimId) hiqDergimin(n.dergimId);
      });
    }
    async function dergoAfatKolegut(perUid, afat) {
      var e = E();
      if (!e || !e.dergoAfatKolegut || !o.uidIm()) return { ok: false, arsye: 'pa-lidhje' };
      var per = null;
      kolegetPerAfat().forEach(function (a) { if (a.uid === perUid) per = a; });
      if (!per) return { ok: false, arsye: 'anetari' };
      var r = await e.dergoAfatKolegut(per.uid, afat);
      if (r && r.ok && r.id) {
        var l = lexoListen(celesiDergimeve());
        l.push({ id: r.id, per: per.uid, perEmri: per.emri || '', koha: Date.now(), afat: afatiPerKolegun(afat) });
        ruajListen(celesiDergimeve(), l.slice(-200));
      }
      return r || { ok: false };
    }
    // Kolegu: Prano (afati hyn te afatet e mia, o.pranoAfatin) ose Refuzo (i kthehet dërguesit)
    async function vendosPerAfatin(nj, pranoj) {
      var e = E();
      if (!e || !e.vendosPerAfatin || !nj || nj.lloji !== 'afat-dergim') return { ok: false, arsye: 'pa-lidhje' };
      var gjE = gjendjaEAfatitKolegut(nj, Date.now());
      var largo = function () { gj.njoftimetPalexuara = gj.njoftimetPalexuara.filter(function (x) { return x.id !== nj.id; }); thirr('njoftimet'); };
      if (gjE !== 'pritet') { largo(); return { ok: false, arsye: gjE }; }
      var r = await e.vendosPerAfatin(nj, pranoj);
      if (!r || !r.ok) {
        if (r && /^(pranuar|refuzuar|skadoi)$/.test(r.arsye || '')) { nj.vendim = r.arsye; largo(); }
        return r || { ok: false };
      }
      var info = null;
      if (pranoj && o.pranoAfatin) { try { info = o.pranoAfatin(afatiPerKolegun(nj.afat), nj) || null; } catch (x) { /* ok */ } }
      nj.vendim = pranoj ? 'pranuar' : 'refuzuar';
      largo();
      return { ok: true, info: info };
    }
    // Rezerva e dërguesit: dërgimet më të vjetra se 10 ditë (+1 orë për Worker-in) kontrollohen te serveri
    var dergimetDukeKontrolluar = false;
    async function kontrolloDergimet() {
      var e = E();
      if (dergimetDukeKontrolluar || !e || !e.kontrolloDergimin || !o.uidIm() || gjendjaEQasjes() !== 'ok') return;
      var tani = Date.now();
      var teVjetra = lexoListen(celesiDergimeve()).filter(function (x) { return x && x.id && tani - (Number(x.koha) || 0) >= AFAT_KOLEGU_MS + 3600000; });
      if (!teVjetra.length) return;
      dergimetDukeKontrolluar = true;
      try {
        for (var i = 0; i < teVjetra.length && i < 20; i++) {
          var x = teVjetra[i], r = await e.kontrolloDergimin(x.per, x.id);
          if (!r || !r.ok) { if (tani - x.koha > 3 * AFAT_KOLEGU_MS) hiqDergimin(x.id); continue; } // p.sh. pa internet: provohet herën tjetër
          var gjE = r.njoftimi ? gjendjaEAfatitKolegut(r.njoftimi, tani) : (r.pranuar ? 'pranuar' : 'skadoi');
          if (gjE === 'pranuar' || gjE === 'pritet') { if (gjE === 'pranuar') hiqDergimin(x.id); continue; }
          if (ktheAfatinTek(x.id, x.afat) && o.njofto) {
            o.njofto({ titulli: 'Stoku · Grupi', teksti: tekstiNjoftimit({ lloji: 'afat-kthyer', arsye: gjE === 'refuzuar' ? 'refuzoi' : 'skadoi', emri: x.perEmri, afat: x.afat }),
              tag: 'ek-nj-k' + x.id, pamja: 'njoftimet' });
          }
        }
      } finally { dergimetDukeKontrolluar = false; }
    }
    function ndalGjithmone(vetemDegjuesit) {
      ndal('njoftimet'); ndal('anetaresia'); ndal('fshirja'); ndal('grupiDoc'); ndal('ftesatEMia'); ndal('kujtesa'); ndal('pamja'); // v311
      ndal('kerkesatEMia'); ndal('kerkesatEGrupit'); clearTimeout(kohezKerkesave); // v242
      ndal('regjistri'); ndal('pritjet'); clearTimeout(regj.kohez); regj.gati = false; regj.adminiDihet = false;
      kujtesaGj.gati = false; clearTimeout(kujtesaGj.kohez);
      if (!vetemDegjuesit) {
        var e = E(); if (e) e.ndalPranine();
        mbyll();
        clearTimeout(publikimi.kohez); clearTimeout(publikimiM.kohez); clearTimeout(afateTeReja.kohez);
        gj.njoftimetPalexuara = []; gj.dyqanet = {}; gj.ngarkuarSe = 0; gj.anetaret = [];
        gj.ngjarjet = []; gj.ngjarjetGati = false;
        gj.anetaresia = null; gj.admin = false; gj.permbledhjet = null; gj.permbledhjetGabim = false;
        gj.malli = null; gj.malliGabim = false; gj.hyriSe = 0;
        gj.grupi = null; gj.grupiInfo = null; gj.roli = 'anetar'; gj.ftesatEMia = []; gj.ftesatEGrupit = []; gj.krejtLlogarite = null;
        gj.kerkesatEMia = []; gj.kerkesatEGrupit = []; gj.ftesatGati = false; gj.kerkesatGati = false;
        if (e && e.vendosGrupin) e.vendosGrupin(null);
        publikimi = { kohez: null, nenshkrimi: null, bllokuarDeri: 0, afatet: null };
        // v384: edhe malli dhe afatet e reja në pritje: llogaria tjetër në të njëjtën pajisje s'i dërgon më si të vetat
        publikimiM = { kohez: null, nenshkrimi: null, bllokuarDeri: 0, p: null };
        afateTeReja = { n: 0, ngaFoto: false, kohez: null, ids: [] };
        thirr('te-gjitha');
      }
    }

    // Anëtarët e grupit (në kohë reale). v297: edhe nga "Afat i ri" (lista e kolegëve), jo vetëm te tabi Grupi; kolegët
    // ruhen edhe në pajisje, që butoni "Për një koleg" të dalë menjëherë.
    function celesiKolegeve() { return 'stoku:ekipa:koleget:' + o.uidIm(); }
    function nisAnetaret() {
      var e = E();
      if (d.anetaret || !e || !o.uidIm() || gjendjaEQasjes() !== 'ok') return;
      d.anetaret = e.degjoAnetaret(function (lista) {
        gj.anetaret = lista;
        // v308: një koleg ndryshoi emrin: ngjarjet dhe njoftimet e vjetra marrin emrin e ri
        if (Emrat.vendosAktuale(lista)) { gj.ngjarjet = gj.ngjarjet.map(Emrat.perditeso); gj.njoftimetPalexuara = gj.njoftimetPalexuara.map(Emrat.perditeso); }
        try { localStorage.setItem(celesiKolegeve(), JSON.stringify(lista.map(function (a) { return { uid: a.uid, emri: a.emri }; }).filter(function (a) { return a.uid !== o.uidIm(); }).slice(0, 300))); } catch (x) { /* ok */ }
        ngarkoMungesat();
        thirr('anetaret');
      }, function () { ndal('anetaret'); gj.gabimNgarkimi = 'rregullat'; thirr('anetaret'); }); // v384: ndal, që hapja tjetër e Grupit ta provojë sërish
    }
    // v297: kolegët për "Afat për një koleg": të freskët kur janë ngarkuar, përndryshe kopja e pajisjes
    function kolegetPerAfat() {
      if (gjendjaEQasjes() !== 'ok') return [];
      if (gj.anetaret.length) return koleget();
      try { var l = JSON.parse(localStorage.getItem(celesiKolegeve()) || '[]'); return Array.isArray(l) ? l.filter(function (a) { return a && a.uid && a.uid !== o.uidIm(); }) : []; } catch (x) { return []; }
    }

    // ---------- Kur hapet tabi Grupi ----------
    function hap() {
      var e = E();
      gj.hapur = true;
      if (!e || !o.uidIm()) { thirr('te-gjitha'); return; }
      if (gjendjaEQasjes() !== 'ok') { mbyllDegjuesitEFaqes(); thirr('te-gjitha'); return; } // pa grup / duke kontrolluar
      nisAnetaret();
      if (!d.ftesatEGrupit && e.degjoFtesatEGrupit) {
        d.ftesatEGrupit = e.degjoFtesatEGrupit(function (l) {
          gj.ftesatEGrupit = l.sort(function (a, b) { return (b.koha || 0) - (a.koha || 0); });
          thirr('anetaret');
        }, function () { ndal('ftesatEGrupit'); });
      }
      if (gj.admin && !d.krejtLlogarite && e.degjoKrejtLlogarite) {
        d.krejtLlogarite = e.degjoKrejtLlogarite(function (l) { Emrat.vendosAktuale(l); zeEmratEVjeter(l); gj.krejtLlogarite = l; thirr('anetaret'); }, function () { ndal('krejtLlogarite'); });
      }
      if (!d.permbledhjet && e.degjoAfatetEEkipes && !gj.permbledhjetGabim) {
        d.permbledhjet = e.degjoAfatetEEkipes(function (m) {
          gj.permbledhjet = m;
          ngarkoMungesat();
          thirr('dyqanet');
        }, function () {
          // Rregullat e vjetra: afatet e kolegëve lexohen nga dyqanet e tyre, si më parë
          gj.permbledhjetGabim = true; gj.permbledhjet = null; ndal('permbledhjet');
          ngarkoMungesat();
          thirr('dyqanet');
        });
      }
      if (!e.degjoAfatetEEkipes) gj.permbledhjetGabim = true;
      if (!d.malli && e.degjoMallinEGrupit && !gj.malliGabim) { // v335: malli i kolegëve (rregull i ri; pa të, s'del)
        d.malli = e.degjoMallinEGrupit(function (m) { gj.malli = m; thirr('malli'); }, function () { gj.malliGabim = true; gj.malli = null; ndal('malli'); });
      }
      ngarkoMungesat();
      if (!d.ngjarjet) {
        d.ngjarjet = e.degjoNgjarjet(function (lista) {
          var teRejaNgaTjeret = gj.ngjarjetGati ? lista.filter(function (ng) {
            return ng.uid !== o.uidIm() && !gj.ngjarjet.some(function (x) { return x.id === ng.id; });
          }) : [];
          gj.ngjarjet = Emrat.perditesoListen(lista); // v308: emrat e tanishëm sipas uid-së
          gj.ngjarjetGati = true;
          zbatoKerkesatEKryera(lista); // v315
          // Një koleg pa përmbledhje (version i vjetër) shtoi afate ose hoqi të vetat → rilexo dyqanin e tij
          teRejaNgaTjeret.forEach(function (ng) {
            if (ng.lloji === 'afate-te-reja' || ng.lloji === 'rikthyer' || (ng.lloji === 'hequr' && ng.pronariUid === ng.uid)) rifreskoDyqanin(ng.uid);
          });
          thirr('ngjarjet');
        }, 150, function () { ndal('ngjarjet'); gj.ngjarjetGati = true; thirr('ngjarjet'); });
      }
      thirr('te-gjitha');
    }
    function mbyllDegjuesitEFaqes() { ndal('malli'); ndal('anetaret'); ndal('ngjarjet'); ndal('permbledhjet'); ndal('ftesatEGrupit'); ndal('krejtLlogarite'); }
    function mbyll() {
      gj.hapur = false;
      mbyllDegjuesitEFaqes();
    }

    // ---------- Afatet e kolegëve ----------
    // Kryesisht nga përmbledhjet (ekipa_afatet, në kohë reale). Vetëm për kolegët pa përmbledhje ende (version i
    // vjetër i aplikacionit) ose me rregullat e vjetra, lexohet dyqani i tyre (nëse rregullat e lejojnë).
    function anetaretEDukshem() { return gjendjaEQasjes() === 'ok' ? gj.anetaret : []; }
    function kaPermbledhje(uid) { return !!(gj.permbledhjet && gj.permbledhjet[uid]); }
    async function ngarkoMungesat() {
      var c = o.cloud && o.cloud();
      if (!gj.hapur || !c || !c.merrDyqaninEPerdoruesit || gj.dukeNgarkuar) return;
      if (!gj.permbledhjetGabim && !gj.permbledhjet) return; // pritet përgjigjja e parë e përmbledhjeve
      var uidIm = o.uidIm(), tani = Date.now();
      var tjeret = anetaretEDukshem().filter(function (a) {
        if (a.uid === uidIm || kaPermbledhje(a.uid)) return false;
        var x = gj.dyqanet[a.uid];
        return !x || tani - x.merrurSe > 3 * 60 * 1000;
      });
      if (!tjeret.length) { if (!gj.ngarkuarSe && gj.anetaret.length) { gj.ngarkuarSe = tani; thirr('dyqanet'); } return; }
      gj.dukeNgarkuar = true; gj.gabimNgarkimi = '';
      thirr('dyqanet');
      var rez = await Promise.all(tjeret.map(function (a) { return c.merrDyqaninEPerdoruesit(a.uid); }));
      rez.forEach(function (r, i) {
        gj.dyqanet[tjeret[i].uid] = (r && r.ok)
          ? { afatet: afatetEPastra(r.gjendja && r.gjendja.afatet), merrurSe: Date.now() }
          : { afatet: [], merrurSe: Date.now(), gabim: true };
      });
      gj.ngarkuarSe = Date.now();
      gj.dukeNgarkuar = false;
      thirr('dyqanet');
    }
    function rifreskoDyqanin(uid) {
      if (kaPermbledhje(uid)) return; // përmbledhja vjen vetë, në kohë reale
      clearTimeout(rifreskimKohez[uid]);
      rifreskimKohez[uid] = setTimeout(async function () {
        var c = o.cloud && o.cloud();
        if (!c || !c.merrDyqaninEPerdoruesit || kaPermbledhje(uid)) return;
        var r = await c.merrDyqaninEPerdoruesit(uid);
        if (r && r.ok) { gj.dyqanet[uid] = { afatet: afatetEPastra(r.gjendja && r.gjendja.afatet), merrurSe: Date.now() }; thirr('dyqanet'); }
      }, 2500);
    }

    // Anëtarët me afatet e tyre (heqjet e kolegëve të mbivendosura); i imi nga të dhënat lokale
    function anetaretMeAfate() {
      var uidIm = o.uidIm();
      var harta = hartaEHeqjeve(gj.ngjarjet);
      var lista = anetaretEDukshem().slice();
      if (uidIm && !lista.some(function (a) { return a.uid === uidIm; })) lista.push({ uid: uidIm, emri: o.emriIm(), aktivSe: Date.now(), online: true, admin: gj.admin });
      return lista.map(function (a) {
        var une = a.uid === uidIm;
        var p = !une && gj.permbledhjet && gj.permbledhjet[a.uid];
        var dq = !une && !p && gj.dyqanet[a.uid];
        var burimi = une ? (o.afatetEMia() || []) : p ? p.afatet : (dq && !dq.gabim ? dq.afatet : []);
        return Object.assign({}, a, {
          uneJam: une,
          ngarkuar: une || !!p || !!dq,
          paTeDhena: !une && !p && !!(dq && dq.gabim), // s'ka përmbledhje dhe dyqani s'lexohet: s'e ka hapur ende versionin e ri
          afatet: burimi.map(function (af) {
            return Emrat.perditeso(Object.assign(mbivendosHeqjen(af, a.uid, harta), { pronariUid: a.uid, pronariEmri: a.emri })); // v308: hequrNga, krijuarNga…
          })
        });
      }).sort(function (x, y) {
        if (x.uneJam !== y.uneJam) return x.uneJam ? -1 : 1;
        var ox = eshteOnline(x), oy = eshteOnline(y);
        if (ox !== oy) return ox ? -1 : 1;
        return String(x.emri).localeCompare(String(y.emri), 'sq');
      });
    }

    // ---------- Përmbledhja e afateve të mia për kolegët (ekipa_afatet/{uid}) ----------
    // Faqja e thërret pas çdo sinkronizimi të suksesshëm; dërgohet vetëm kur ndryshon diçka që e shohin kolegët.
    function publikoAfatet(afatet) {
      if (!Array.isArray(afatet)) return;
      publikimi.afatet = afatet;
      clearTimeout(publikimi.kohez);
      publikimi.kohez = setTimeout(publikoTani, 1500);
    }
    async function publikoTani() {
      clearTimeout(publikimi.kohez); publikimi.kohez = null;
      var e = E();
      if (!e || !e.publikoAfatet || !o.uidIm() || !publikimi.afatet || Date.now() < publikimi.bllokuarDeri) return;
      var p = permbledhjaEAfateve(publikimi.afatet);
      // Me grupin brenda: pas kalimit në një grup tjetër përmbledhja dërgohet sërish (përndryshe kolegët e rinj s'e shihnin)
      var n = o.uidIm() + '|' + (gj.grupi || '') + '|' + (gj.hyriSe || 0) + '|' + (o.emriIm() || '') + '|' + nenshkrimi(p);
      if (n === publikimi.nenshkrimi || n === lexo(KEY_PUBLIKUAR)) { publikimi.nenshkrimi = n; return; }
      var r;
      try { r = await e.publikoAfatet(p); } catch (er) { r = { ok: false }; }
      if (r && r.ok) { publikimi.nenshkrimi = n; shkruaj(KEY_PUBLIKUAR, n); publikimi.riprovimet = 0; }
      else if (r && r.leje) publikimi.bllokuarDeri = Date.now() + 10 * 60 * 1000; // rregullat e vjetra: mos provo pas çdo ndryshimi
      else if (!publikimi.kohez) publikimi.kohez = setTimeout(publikoTani, pritjaERiprovimit(publikimi.riprovimet = (publikimi.riprovimet || 0) + 1)); // v361: provohet vetë sërish
    }

    // ---------- v335: malli im për kërkimin e kolegëve (grupet/{g}/malli/{uid}) ----------
    // produktet: [{ barkodi, emri, sasia, furnizuesi, kategoriaId }], foldera: [{ id, emri }]. Dërgohet vetëm kur ndryshon.
    function publikoMallin(produktet, foldera) {
      if (!Array.isArray(produktet)) return;
      var ef = {}; (foldera || []).forEach(function (f) { ef[f.id] = f.emri || ''; });
      // v339: çdo produkt një tekst "barkodi⇥emri⇥sasia⇥furnizuesi⇥folderi" (Firestore s'pranon listë brenda liste)
      var pa = function (t) { return String(t == null ? '' : t).replace(/[\t\r\n]+/g, ' '); };
      publikimiM.p = produktet.slice(0, 8000).map(function (x) {
        return [pa(x.barkodi), pa(x.emri).slice(0, 120), Number(x.sasia) || 0, pa(x.furnizuesi).slice(0, 60), pa(ef[x.kategoriaId]).slice(0, 60)].join('\t');
      }).sort();
      // v340: dokumenti i Firestore-it lejon deri 1 MiB; mbahet nën ~900 KB (përndryshe shkrimi dështon krejt)
      var bajte = 0, deri = publikimiM.p.length;
      for (var i = 0; i < publikimiM.p.length; i++) { bajte += unescape(encodeURIComponent(publikimiM.p[i])).length + 2; if (bajte > 900000) { deri = i; break; } }
      publikimiM.p = publikimiM.p.slice(0, deri);
      clearTimeout(publikimiM.kohez);
      publikimiM.kohez = setTimeout(publikoMallinTani, 2500);
    }
    async function publikoMallinTani() {
      clearTimeout(publikimiM.kohez); publikimiM.kohez = null;
      var e = E();
      if (!e || !e.publikoMallin || !o.uidIm() || !publikimiM.p || !gj.grupi || Date.now() < publikimiM.bllokuarDeri) return;
      var n = o.uidIm() + '|' + gj.grupi + '|' + (gj.hyriSe || 0) + '|' + (o.emriIm() || '') + '|' + nenshkrimi(publikimiM.p);
      if (n === publikimiM.nenshkrimi || n === lexo(KEY_PUBLIKUAR_MALLI)) { publikimiM.nenshkrimi = n; return; }
      var r;
      try { r = await e.publikoMallin(publikimiM.p); } catch (er) { r = { ok: false }; }
      if (r && r.ok) { publikimiM.nenshkrimi = n; shkruaj(KEY_PUBLIKUAR_MALLI, n); publikimiM.riprovimet = 0; }
      else if (r && r.leje) publikimiM.bllokuarDeri = Date.now() + 10 * 60 * 1000; // rregullat pa "malli" ende: mos provo pas çdo ndryshimi
      else if (!publikimiM.kohez) publikimiM.kohez = setTimeout(publikoMallinTani, pritjaERiprovimit(publikimiM.riprovimet = (publikimiM.riprovimet || 0) + 1)); // v361
    }
    // [{ uid, emri, p }] e kolegëve të grupit (pa mua), vetëm sa kohë dëgjuesit e grupit janë hapur
    var malliIZberthyer = new WeakMap();
    function malliIKolegeve() {
      var uIm = o.uidIm(), an = {};
      anetaretEDukshem().forEach(function (a) { an[a.uid] = a.emri; });
      var m = gj.malli || {};
      return Object.keys(m).filter(function (u) { return u !== uIm && an[u] !== undefined; }).map(function (u) {
        // v339: rreshti vjen si tekst me ⇥ (formati i vjetër [..] pranohet ende). v340: i zbërthyer ruhet derisa të vijë malli i ri
        // (kërkimi e thërret këtë për çdo shkronjë; pa kopjen zbërthehen mijëra rreshta çdo herë)
        var p = malliIZberthyer.get(m[u]);
        if (!p) {
          p = (m[u].p || []).map(rreshtiIMallit).filter(Boolean);
          malliIZberthyer.set(m[u], p);
        }
        return { uid: u, emri: an[u] || m[u].emri, p: p };
      });
    }

    // ---------- Heqja nga rafti ----------
    // afat: nga anetaretMeAfate() (ka pronariUid/pronariEmri). Për të miat, faqja thërret shenoHequr e vet.
    // Njoftimi + aktiviteti hyjnë në radhë menjëherë: pa internet dërgohen sapo të ketë lidhje (r.neRadhe).
    async function heqAfatinEKolegut(afat) {
      var e = E();
      if (!e) return { ok: false, arsye: 'pa-lidhje' };
      var ng = { lloji: 'hequr', pronariUid: afat.pronariUid, pronariEmri: afat.pronariEmri || '', afatId: afat.id,
        produkti: afat.emri || afat.barkodi || '', barkodi: afat.barkodi || '', data: afat.data || '', sasia: typeof afat.sasia === 'number' ? afat.sasia : undefined };
      var pNjoftimi = e.dergoNjoftim(afat.pronariUid, { lloji: 'hequr', afatId: afat.id, produkti: ng.produkti, barkodi: ng.barkodi, data: ng.data });
      e.shtoNgjarje(ng);
      // Shfaqet menjëherë si i hequr (pa pritur dëgjuesin e aktivitetit)
      var idLokale = 'lokal-' + Date.now();
      gj.ngjarjet = [Object.assign({ id: idLokale, uid: o.uidIm(), emri: o.emriIm(), koha: Date.now() }, ng)].concat(gj.ngjarjet);
      thirr('ngjarjet');
      var r = await pNjoftimi;
      if (!r || !r.ok) {
        gj.ngjarjet = gj.ngjarjet.filter(function (x) { return x.id !== idLokale; });
        thirr('ngjarjet');
      }
      return r || { ok: false };
    }

    // Pronari pranon ose refuzon heqjen e një kolegu. Kur e pranon, faqja e heq afatin te afatet e veta (o.zbatoHeqjet).
    async function vendosPerHeqjen(nj, pranoj) {
      var e = E();
      if (!e || !nj) return { ok: false, arsye: 'pa-lidhje' };
      var r = await e.vendosPerHeqjen(nj, pranoj);
      if (!r || !r.ok) return r || { ok: false };
      if (pranoj && o.zbatoHeqjet) { try { o.zbatoHeqjet([nj]); } catch (er) { /* ok */ } }
      nj.vendim = pranoj ? 'pranuar' : 'refuzuar';
      gj.njoftimetPalexuara = gj.njoftimetPalexuara.filter(function (x) { return x.id !== nj.id; });
      gj.ngjarjet = [{ id: 'lokal-v-' + Date.now(), lloji: pranoj ? 'heqje-pranuar' : 'heqje-refuzuar', uid: o.uidIm(), emri: o.emriIm(), koha: Date.now(),
        pronariUid: o.uidIm(), afatId: nj.afatId, produkti: nj.produkti || '', kerkuesUid: nj.uid || '', kerkuesEmri: nj.emri || '' }].concat(gj.ngjarjet);
      thirr('ngjarjet'); thirr('njoftimet');
      return r;
    }

    // ---------- Aktiviteti nga faqja (heqje e vetes, lajmërim, afate të reja) ----------
    // v284: afatet e mia me emrin e marketit (`mk`), kur faqja e jep `afatetMeEmra`
    function afatetEMiaMeEmra() { return (o.afatetMeEmra ? o.afatetMeEmra() : o.afatetEMia()) || []; }
    // v284: detajet e një ngjarjeje për pamjen "vetëm shiko" (afatet e mia me emrin e marketit)
    function detajetENgjarjesK(ng) {
      var mk = {};
      if (o.afatetMeEmra) afatetEMiaMeEmra().forEach(function (a) { if (a && a.id && a.mk) mk[a.id] = a.mk; });
      var an = anetaretMeAfate().map(function (a) {
        return a.uneJam ? Object.assign({}, a, { afatet: a.afatet.map(function (af) { return mk[af.id] ? Object.assign({}, af, { mk: mk[af.id] }) : af; }) }) : a;
      });
      return detajetENgjarjes(ng, o.uidIm(), an);
    }
    // v309: administratori: emrat e tanishëm të llogarive dhe emrat e vjetër të njohur (nga Aktiviteti, njoftimet, ftesat: një
    // emër që i ka përkitur vetëm një llogarie) zihen për pronarin e tyre, që askush tjetër të mos i marrë. Një herë për emër.
    var KEY_EMRAT_ZENE = 'stoku:emrat:zene', __zeniaKohez = null;
    function zeEmratEVjeter(llogarite) {
      var e = E();
      if (!e || !e.zeEmrat || !o.uidIm() || !eshteUidAdmin(o.uidIm())) return;
      clearTimeout(__zeniaKohez);
      __zeniaKohez = setTimeout(function () {
        var bere = Object.create(null);
        try { Object.assign(bere, JSON.parse(localStorage.getItem(KEY_EMRAT_ZENE) || '{}')); } catch (x) { /* ok */ }
        var h = Emrat.harta(), l = EMRAT_E_VJETER.slice();
        (llogarite || []).forEach(function (a) { if (a && a.uid && a.emri) l.push({ emri: String(a.emri).trim().toLowerCase(), uid: a.uid }); });
        Object.keys(h.aliaset || {}).forEach(function (k) { var u = h.aliaset[k]; if (u && u.length === 1) l.push({ emri: k, uid: u[0] }); });
        var pare = Object.create(null);
        l = l.filter(function (x) { if (!EMRI_I_VLEFSHEM.test(x.emri) || bere[x.emri] || pare[x.emri]) return false; pare[x.emri] = true; return true; });
        if (!l.length) return;
        e.zeEmrat(l).then(function (kryer) {
          (kryer || []).forEach(function (k) { bere[k] = true; });
          try { localStorage.setItem(KEY_EMRAT_ZENE, JSON.stringify(bere)); } catch (x) { /* ok */ }
        }).catch(function () { /* ok */ });
      }, 5000);
    }
    function ngjarje(ng) {
      var e = E();
      if (!e || !o.uidIm() || gjendjaEQasjes() !== 'ok') return;
      e.shtoNgjarje(ng);
    }
    // Afatet e reja mblidhen 20 s, që "shtoi 12 afate" të dalë një herë, jo 12 herë
    // v283: ids = afatet e shtuara (ruhen te ngjarja, deri në 30), që prekja te Aktiviteti t'i hapë direkt
    function afateTeRejaU(n, ngaFoto, ids) {
      if (!n || !E() || !o.uidIm()) return;
      afateTeReja.n += n;
      (ids || []).forEach(function (id) { if (typeof id === 'string' && id && afateTeReja.ids.length < 30 && afateTeReja.ids.indexOf(id) < 0) afateTeReja.ids.push(id); });
      afateTeReja.ngaFoto = afateTeReja.ngaFoto || !!ngaFoto;
      clearTimeout(afateTeReja.kohez);
      afateTeReja.kohez = setTimeout(dergoAfateTeReja, 20000);
    }
    function dergoAfateTeReja() {
      clearTimeout(afateTeReja.kohez); afateTeReja.kohez = null;
      if (!afateTeReja.n) return;
      var ng = { lloji: 'afate-te-reja', n: afateTeReja.n, ngaFoto: afateTeReja.ngaFoto };
      if (afateTeReja.ids.length) ng.ids = afateTeReja.ids.slice();
      if (afateTeReja.ids.length) { // v284: fotografia e afateve, që çdo anëtar ta shohë saktësisht çfarë u shtua
        var teMiat = afatetEMiaMeEmra(), art = [];
        afateTeReja.ids.forEach(function (id) { teMiat.forEach(function (a) { if (a && a.id === id && art.length < ARTIKUJT_MAKS) art.push(artikulliINgjarjes(a)); }); });
        if (art.length) ng.artikujt = art;
      }
      ngjarje(ng);
      afateTeReja.n = 0; afateTeReja.ngaFoto = false; afateTeReja.ids = [];
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('pagehide', dergoAfateTeReja);
      document.addEventListener('visibilitychange', function () { if (document.hidden) { dergoAfateTeReja(); if (publikimi.kohez) publikoTani(); } });
    }

    // ---------- Zilja ----------
    async function merrNjoftimet() {
      var e = E();
      if (!e) return [];
      var r = await e.merrNjoftimet(40);
      return Emrat.perditesoListen((r && r.lista) || []); // v308
    }
    // Kush e kreu një kërkesë për heqje: unë (njoftimi im ka kryer) ose një koleg (ngjarja "kerkese-kryer" te aktiviteti)
    function kryeresiIKerkeses(nj) {
      if (!nj) return null;
      if (nj.kryer) return { uneJam: true, emri: '' };
      var ng = nj.kerkeseId && gj.ngjarjet.filter(function (x) { return x.lloji === 'kerkese-kryer' && x.kerkeseId === nj.kerkeseId; })[0];
      return ng ? { uneJam: ng.uid === o.uidIm(), emri: ng.emri || 'Një koleg' } : null;
    }
    // Kërkesat për heqje që s'janë kryer ende mbeten "të palexuara" (shenja te zilja) derisa të shtypet "E hoqa"
    function ePritur(n) {
      return (n.lloji === 'kerkese-heqje' && !kryeresiIKerkeses(n)) || (n.lloji === 'hequr' && !n.vendim) ||
        (n.lloji === 'afat-dergim' && gjendjaEAfatitKolegut(n, Date.now()) === 'pritet'); // v297: deri sa ta pranosh ose refuzosh
    }
    // v211: fshirja e njoftimeve të mia
    async function fshijNjoftimet(ids) {
      var e = E();
      if (!e || !e.fshijNjoftimet || !ids || !ids.length) return { ok: false };
      // v297: afati i një kolegu që s'e ke pranuar ende s'humbet me fshirjen: i kthehet atij (si "Refuzo")
      var hId = {}; ids.forEach(function (id) { hId[id] = true; });
      var teHapura = gj.njoftimetPalexuara.filter(function (n) { return hId[n.id] && n.lloji === 'afat-dergim' && gjendjaEAfatitKolegut(n, Date.now()) === 'pritet'; });
      for (var i = 0; i < teHapura.length; i++) {
        var rv = await vendosPerAfatin(teHapura[i], false);
        if (!rv || (!rv.ok && !/^(pranuar|refuzuar|skadoi|fshire)$/.test(rv.arsye || ''))) return rv || { ok: false };
      }
      var r = await e.fshijNjoftimet(ids);
      if (r && r.ok) {
        var h = {}; ids.forEach(function (id) { h[id] = true; });
        gj.njoftimetPalexuara = gj.njoftimetPalexuara.filter(function (n) { return !h[n.id]; });
        thirr('njoftimet');
      }
      return r;
    }
    // v211: furnizuesit e administratorit (sugjerime për këdo). Ruhen në pajisje; lexohen sërish më së shumti çdo 30 min.
    var KEY_FURN_PUBLIKE = 'stoku:furnizuesit:publike', KEY_FURN_PUBLIKUAR = 'stoku:furnizuesit:publikuar', furnPublikeLexuarSe = 0;
    async function lexoFurnizuesitPublike(detyro) {
      var e = E();
      if (!e || !e.lexoFurnizuesitPublike || !o.uidIm()) return;
      if (!detyro && Date.now() - furnPublikeLexuarSe < 30 * 60000) return;
      furnPublikeLexuarSe = Date.now();
      var r = await e.lexoFurnizuesitPublike();
      if (r && r.ok) { try { localStorage.setItem(KEY_FURN_PUBLIKE, JSON.stringify(r.lista.slice(0, 3000))); } catch (x) { /* ok */ } }
    }
    // Vetëm administratori: lista e furnizuesve të tij të ruajtur; shkruhet vetëm kur ndryshon
    async function publikoFurnizuesit(lista) {
      var e = E();
      if (!e || !e.ruajFurnizuesitPublike || !o.uidIm() || !Array.isArray(lista)) return { ok: false };
      var l = lista.slice(0, 3000).sort(function (a, b) { return a.localeCompare(b, 'sq'); }), nen = JSON.stringify(l);
      var ishte = null;
      try { ishte = localStorage.getItem(KEY_FURN_PUBLIKUAR); } catch (x) { /* ok */ }
      if (ishte === nen) return { ok: true };
      var r = await e.ruajFurnizuesitPublike(l);
      if (r && r.ok) { try { localStorage.setItem(KEY_FURN_PUBLIKUAR, nen); localStorage.setItem(KEY_FURN_PUBLIKE, nen); } catch (x) { /* ok */ } }
      return r;
    }
    async function shenoNjoftimetTeLexuara() {
      var e = E();
      var ids = gj.njoftimetPalexuara.filter(function (n) { return !ePritur(n); }).map(function (n) { return n.id; });
      if (!e || !ids.length) return;
      gj.njoftimetPalexuara = gj.njoftimetPalexuara.filter(ePritur);
      thirr('njoftimet');
      await e.shenoTeLexuara(ids);
    }

    return {
      gj: gj,
      nisGjithmone: nisGjithmone, ndalGjithmone: ndalGjithmone,
      hap: hap, mbyll: mbyll, ngarkoDyqanet: ngarkoMungesat,
      anetaretMeAfate: anetaretMeAfate, detajetENgjarjes: detajetENgjarjesK,
      heqAfatinEKolegut: heqAfatinEKolegut, vendosPerHeqjen: vendosPerHeqjen,
      dergoAfatKolegut: dergoAfatKolegut, vendosPerAfatin: vendosPerAfatin, kontrolloDergimet: kontrolloDergimet, // v297
      kolegetPerAfat: kolegetPerAfat, ngarkoKoleget: nisAnetaret,
      ngjarje: ngjarje, afateTeReja: afateTeRejaU,
      publikoAfatet: publikoAfatet, publikoMallin: publikoMallin, malliIKolegeve: malliIKolegeve, // v335
      merrNjoftimet: merrNjoftimet, shenoNjoftimetTeLexuara: shenoNjoftimetTeLexuara, fshijNjoftimet: fshijNjoftimet,
      lexoFurnizuesitPublike: lexoFurnizuesitPublike, publikoFurnizuesit: publikoFurnizuesit,
      numriNjoftimeve: function () { return gj.njoftimetPalexuara.filter(function (n) { return !(n.lloji === 'kerkese-heqje' && kryeresiIKerkeses(n)); }).length; },
      kaLidhje: function () { return !!E() && !!o.uidIm(); },
      // A janë marrë anëtarët dhe afatet e tyre (për "I gjithë grupi")
      eGatshme: function () { return gj.anetaret.length > 0 && (!!gj.permbledhjet || gj.ngarkuarSe > 0) && !gj.dukeNgarkuar; },
      // Grupi
      gjendjaEQasjes: gjendjaEQasjes,
      eshteAdmin: function () { return !!gj.admin; },
      // v302: pas ndryshimit të emrit të përdoruesit: emrat/{emri} i ri (i vjetri fshihet) dhe ftesat sipas emrit të ri
      // v311: përdoruesi e ndryshoi pamjen (temën ose ngjyrat) → ruhet te llogaria
      pamjaNdryshoi: function () {
        var e = E();
        if (!e || !e.ruajPamjen || !o.uidIm() || !o.pamjaTani) return;
        e.ruajPamjen(Object.assign({}, pamjaEPastert(o.pamjaTani()), { t: Date.now() })).catch(function () { /* herën tjetër */ });
      },
      pasNdryshimitTeEmrit: function () { if (o.uidIm()) Emrat.vendosAktuale([{ uid: o.uidIm(), emri: o.emriIm() }]); nisFtesatEMia();
        var e = E(); if (e && e.emriTeOret) e.emriTeOret().catch(function () { /* ok */ }); }, // v308; v316: emri i ri edhe te ora
      eshtePronar: eshtePronar,
      grupiInfo: function () { return gjendjaEQasjes() === 'ok' ? Emrat.perditeso(gj.grupiInfo || { id: gj.grupi, emri: '' }) : null; },
      ftesatEMia: function () { return Emrat.perditesoListen(gj.ftesatEMia); },
      ftesatEGrupit: function () { return Emrat.perditesoListen(gj.ftesatEGrupit); },
      // Shenja te Grupi: ftesat e reja që më kanë ardhur; v242: + kërkesat për grupin tim (vetëm pronari)
      numriKerkesave: function () { return gj.ftesatEMia.length + (eshtePronar() ? gj.kerkesatEGrupit.length : 0); },
      kerkesatEMia: function () { return gj.kerkesatEMia; },
      kerkesatEGrupit: function () { return eshtePronar() ? Emrat.perditesoListen(gj.kerkesatEGrupit) : []; },
      kerkoGrupet: kerkoGrupet, dergoKerkesen: dergoKerkesen, anuloKerkesen: anuloKerkesen,
      pranoKerkesen: pranoKerkesen, refuzoKerkesen: refuzoKerkesen,
      krijoGrupin: krijoGrupin, pranoFtesen: pranoFtesen, refuzoFtesen: refuzoFtesen, largohuNgaGrupi: largohuNgaGrupi,
      mundTeLargohet: mundTeLargohet, ftoNeGrup: ftoNeGrup, anuloFtesen: anuloFtesen, ndryshoRolin: ndryshoRolin, riemertoGrupin: riemertoGrupin,
      llogariteJashte: llogariteJashte,
      hiqNgaEkipa: hiqNgaEkipa, fshijLlogarine: fshijLlogarine,
      fshijLlogarineTime: function () { var e = E(); return e && e.fshijLlogarineTime ? e.fshijLlogarineTime() : Promise.resolve({ ok: false }); },
      koleget: koleget, kerkoHeqjen: kerkoHeqjen, kryejKerkesen: kryejKerkesen, kryeresiIKerkeses: kryeresiIKerkeses,
      pastroAktivitetin: function () { return pastro('feed'); },
      merrStokun: merrStokun, adminNdryshoAfatin: adminNdryshoAfatin
    };
  }

  var api = {
    ONLINE_MS: ONLINE_MS, MUAJT: MUAJT, DITET_SHKURT: DITET_SHKURT,
    krijoCloud: krijoCloud, krijoKontrollues: krijoKontrollues,
    eshteOnline: eshteOnline, kohaRelative: kohaRelative, titulliDites: titulliDites,
    tekstiPranise: tekstiPranise, tekstiPlatformes: tekstiPlatformes, praniaIkone: praniaIkone,
    ADMIN_UID: ADMIN_UID, eshteUidAdmin: eshteUidAdmin, permbledhjaEAfateve: permbledhjaEAfateve, afatetEPastra: afatetEPastra, rreshtiIMallit: rreshtiIMallit, nenshkrimi: nenshkrimi,
    ndryshoAfatinNeGjendje: ndryshoAfatinNeGjendje, fletetEStokut: fletetEStokut,
    hartaEHeqjeve: hartaEHeqjeve, mbivendosHeqjen: mbivendosHeqjen, duhetZbatuarHeqja: duhetZbatuarHeqja,
    kalendari: kalendari, statistikat: statistikat, tekstiNgjarjes: tekstiNgjarjes, uidIAvatarit: uidIAvatarit, objektiINgjarjes: objektiINgjarjes, detajetENgjarjes: detajetENgjarjes, kohaENgjarjes: kohaENgjarjes, artikulliINgjarjes: artikulliINgjarjes, artikujtENgjarjes: artikujtENgjarjes, tekstiNjoftimit: tekstiNjoftimit,
    afatiPerKolegun: afatiPerKolegun, gjendjaEAfatitKolegut: gjendjaEAfatitKolegut, produktiIAfatitDerguar: produktiIAfatitDerguar, AFAT_KOLEGU_DITE: AFAT_KOLEGU_DITE, // v297
    isoDites: isoDites, Fotot: Fotot, Emrat: Emrat, emriAktual: emriAktual, meEmratAktuale: meEmratAktuale, ciftetEEmrave: ciftetEEmrave, listaEKerkeses: listaEKerkeses, afatetEKerkesesKryer: afatetEKerkesesKryer, rreshtiIProduktit: rreshtiIProduktit, zgjedhesIKerkeses: zgjedhesIKerkeses
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.StokuEkipa = api;
})(typeof self !== 'undefined' ? self : this);
