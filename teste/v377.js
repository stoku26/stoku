// v377 (pronari: "komplet e migrojm ne email"): emaili i llogarisë te webi (telefoni + PC): regjistrimi me email → kodi, dritarja "Shto
// emailin" për llogaritë pa email ("Më vonë" 24 orë), hyrja me email, rreshti te Cilësimet, googletest pa pyetje, butoni i administratorit.
const { chromium } = require('./pw.js'), { krijoFirestore } = require('./fs-server.js'), fs = require('fs');
const PORTI = process.env.PORTI || '8765', B = 'http://127.0.0.1:' + PORTI, D = process.env.DALJA;
let g = 0; const ok = (k, m, x) => { if (!k) g++; console.log((k ? 'OK    ' : 'GABIM ') + m + (x !== undefined ? '  → ' + JSON.stringify(x) : '')); };
const lx = f => fs.readFileSync(__dirname + '/../' + f, 'utf8'), ADM = 'USfaW6Lbm3dbxEF95aKMKadIaok1';
// Worker-i i rremë: /email/*
function serveri(st) {
  return async route => {
    const q = route.request(), h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (q.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: h });
    const rr = new URL(q.url()).pathname, b = JSON.parse(q.postData() || '{}'); st.k.push([rr, b]);
    const p = (s, j) => route.fulfill({ status: s, headers: Object.assign({ 'content-type': 'application/json' }, h), body: JSON.stringify(j) });
    if (rr === '/email/gjendja') return p(200, { ok: true, email: st.email || '', verifikuar: !!st.ver, duhet: st.duhet !== false });
    if (rr === '/email/hyr') return b.fjalekalimi === 'sekret1' && b.email === 'agim@gmail.com' ? p(200, { ok: true, emri: 'agim' }) : p(401, { ok: false, arsye: 'gabim' });
    if (rr === '/email/vendos') { if (b.email === 'zene@x.com') return p(409, { ok: false, arsye: 'zene' }); st.email = b.email; return p(200, { ok: true, email: b.email, verifikuar: false }); }
    if (rr === '/email/verifiko') { if (b.kodi !== '123456') return p(400, { ok: false, arsye: 'kodi', mbetur: 4 }); st.ver = true; return p(200, { ok: true, email: st.email, verifikuar: true }); }
    if (rr === '/email/admin') return b.email === undefined ? p(200, { ok: true, email: '', verifikuar: false }) : p(200, { ok: true, email: b.email });
    return p(404, { ok: false, arsye: 'rruga' });
  };
}
const PORTA = () => { // Firebase i rremë për hyrjen dhe regjistrimin
  window.__h = [];
  const u = () => { const x = sessionStorage.getItem('mu'); return x ? { uid: x, email: x.slice(2) + '@stoku-app.local' } : null; };
  const hyr = e => { sessionStorage.setItem('mu', 'u_' + e); setTimeout(() => window.dispatchEvent(new Event('stoku-auth-ndryshoi')), 30); return { ok: true, emri: e }; };
  window.__stokuCloud = { authGati: true, perdoruesiAktual: u, token: async () => 't', merr: async () => ({ ok: true, gjendja: null }), bashkoDheRuaj: async f => ({ ok: true, gjendja: f(null) }), degjo: () => () => {}, degjoFletet: () => () => {}, dil: async () => {},
    hyr: async (e, f) => { if (e.includes('@')) { const r = await window.StokuEmaili.hyr(e, f); if (!r.ok) return r; e = r.emri; } window.__h.push(e); return hyr(e); }, regjistrohu: async e => { window.__h.push('+' + e); return hyr(e); } };
};
(async () => {
  for (const f of ['tel', 'pc']) ok(/StokuEmaili\.hyr\(/.test(lx('firebase-' + f + '.js')) && /emri: (u|emriPerdoruesit) \}/.test(lx('firebase-' + f + '.js')), '0. firebase-' + f + '.js: hyrja me email');
  ok(!/administratorit i vjen|ta dha administratori/i.test(lx('porta.js')) && !/njoftoAdminin/.test(lx('worker/stoku-push.js')) && /PA_EMAIL = \['googletest'\]/.test(lx('worker/stoku-push.js')), '0. kodi te administratori u hoq; googletest i përjashtuar');
  const b = await chromium.launch();
  const kont = async (pc, st, uid, emri, F, nis) => {
    const c = await b.newContext({ viewport: pc ? { width: 1440, height: 900 } : { width: 390, height: 844 }, deviceScaleFactor: D ? 2 : 1, userAgent: pc ? undefined : 'Mozilla/5.0 (Linux; Android 14) Chrome/140 Mobile', serviceWorkers: 'block' });
    await c.route(u => !u.href.startsWith(B), r => r.abort()); await c.route('https://stoku-push.mendurb.workers.dev/email/**', serveri(st));
    if (F) await F.lidh(c, uid, emri + '@stoku-app.local', pc ? 'pc' : 'tel'); else await c.addInitScript(PORTA);
    if (nis) await c.addInitScript(nis);
    const p = await c.newPage(); p.__gab = []; p.on('pageerror', e => p.__gab.push(e.message)); await p.goto(B + (pc ? '/pc.html' : '/index.html')); return [p, c];
  };
  const T = (p, s) => p.evaluate(s => (document.querySelector(s) || {}).textContent, s), hapur = p => p.evaluate(() => document.getElementById('emDlg').classList.contains('hapur'));
  const foto = async (p, n) => { if (D) { await p.waitForTimeout(300); await p.screenshot({ path: D + '/' + n + '.png' }); } };
  await Promise.all([false, true].map(async pc => {
    const em = pc ? 'PC: ' : 'tel: ', n = pc ? 'pc-' : 'tel-';
    // 1. Krijo llogari: emaili i detyrueshëm, pastaj kodi
    { const st = { k: [] }, [p, c] = await kont(pc, st); await p.waitForTimeout(900);
      ok(!await p.isVisible('#pkEmail') && await p.getAttribute('#pkEmri', 'placeholder') === 'Emri i përdoruesit ose emaili', em + '1. "Hyr": emri ose emaili');
      await foto(p, n + '1-hyr'); await p.click('#pkTabKrijo'); await p.fill('#pkEmri', 'besa'); await p.fill('#pkFjalekalimi', 'sekret1'); await p.fill('#pkPerserit', 'sekret1'); await p.evaluate(() => { document.getElementById('pkKushtet').checked = true; });
      await p.click('#pkDergo'); ok(await T(p, '#pkGabim') === 'Shkruaj emailin.', em + '1b. pa email s\'krijohet');
      await p.fill('#pkEmail', 'besa@'); await p.click('#pkDergo'); ok(/s'është i saktë/.test(await T(p, '#pkGabim')), em + '1c. email i pavlefshëm');
      await p.fill('#pkEmail', 'Besa@Gmail.com'); await foto(p, n + '2-krijo'); await p.click('#pkDergo'); await p.waitForFunction(() => document.getElementById('emDlg').classList.contains('hapur')); await p.waitForTimeout(400);
      ok(st.k.some(x => x[0] === '/email/vendos' && x[1].email === 'besa@gmail.com' && x[1].gjuha === 'sq') && await p.isVisible('#emKodi') && /besa@gmail.com/.test(await T(p, '#emTeksti')), em + '1d. pas regjistrimit: kodi me email', await T(p, '#emTeksti'));
      await foto(p, n + '3-kodi'); await p.fill('#emKodi', '000000'); await p.click('#emDergo'); await p.waitForTimeout(300); ok(/4 prova/.test(await T(p, '#emGabim')), em + '1e. kod i gabuar');
      await p.fill('#emKodi', '123456'); await p.click('#emDergo'); await p.waitForTimeout(400); ok(!await hapur(p) && await p.evaluate(() => !localStorage.getItem('stoku:email:i-ri')), em + '1f. i konfirmuar, dritarja mbyllet');
      ok(!p.__gab.length, em + '1. pa gabime JS', p.__gab); await c.close(); }
    // 2. Hyrja me email
    { const st = { k: [], email: 'agim@gmail.com', ver: true }, [p, c] = await kont(pc, st); await p.waitForTimeout(900);
      await p.fill('#pkEmri', 'agim@gmail.com'); await p.fill('#pkFjalekalimi', 'gabim12'); await p.click('#pkDergo'); await p.waitForTimeout(400); ok(/gabim/.test(await T(p, '#pkGabim')), em + '2. me email, fjalëkalim i gabuar', await T(p, '#pkGabim'));
      await p.fill('#pkFjalekalimi', 'sekret1'); await p.click('#pkDergo'); await p.waitForTimeout(1500);
      ok((await p.evaluate(() => localStorage.getItem('stoku:porta:emri'))) === 'agim' && !await p.isVisible('#porta'), em + '2b. me email hyn te llogaria "agim"'); await c.close(); }
    // 3. Llogari ekzistuese pa email: dritarja, "Më vonë", rreshti te Cilësimet
    { const F = krijoFirestore({ rregullat: 'reja' }), st = { k: [] }; F.S.docs.set('perdoruesit/' + ADM, { perdoruesi: 'duli96', emri: 'duli96', kycurSe: Date.now() }); F.S.docs.set('perdoruesit/uB', { perdoruesi: 'blerta', kycurSe: Date.now() });
      const [p, c] = await kont(pc, st, ADM, 'duli96', F, () => { try { localStorage.setItem('stoku:njoftimet:jo-tani', String(Date.now())); } catch (e) {} });
      await p.waitForFunction(() => document.getElementById('emDlg').classList.contains('hapur'), null, { timeout: 15000 }); ok(await T(p, '#emTitulli') === 'Shto emailin', em + '3. llogaria pa email: pyetet'); await foto(p, n + '4-shto');
      const pikat = () => p.evaluate(() => [...document.querySelectorAll('.em-pike')].filter(e => getComputedStyle(e).display !== 'none' && !e.closest('[data-emaili]')).length);
      ok(await pikat() === (pc ? 2 : 3), em + '3a. pikat e kuqe: Cilësimet dhe Llogaria', await pikat());
      await p.click('#emMbyll'); await p.reload(); await p.waitForTimeout(4500); ok(await pikat() > 0, em + '3b2. pika mbetet pas "Më vonë" dhe pas rifreskimit');
      ok(!await hapur(p), em + '3b. "Më vonë": s\'pyet sërish brenda 24 orëve');
      await p.click('#btnOpsione'); await p.waitForTimeout(300); await foto(p, n + '4b-pika'); await p.click(pc ? '#opsSkeda [data-faqe="llogaria"]' : '#opsProfil'); await p.waitForTimeout(400);
      const r = '[data-emaili]'; ok(await p.isVisible(r) && /Pa email/.test(await T(p, r)), em + '3c. rreshti te Llogaria', await T(p, r)); await foto(p, n + '5-llogaria');
      await p.click(r + ' button'); await p.fill('#emEmail', 'zene@x.com'); await p.click('#emDergo'); await p.waitForTimeout(300); ok(/llogari tjetër/.test(await T(p, '#emGabim')), em + '3d. emaili i zënë');
      await p.fill('#emEmail', 'duli@x.com'); await p.click('#emDergo'); await p.waitForTimeout(300); await p.fill('#emKodi', '123456'); await p.click('#emDergo'); await p.waitForTimeout(400);
      ok(!await hapur(p) && /duli@x.com/.test(await T(p, r)) && /I konfirmuar/.test(await T(p, r)), em + '3e. rreshti: i konfirmuar', await T(p, r));
      ok(await pikat() === 0 && await p.evaluate(() => ![...document.querySelectorAll('[data-emaili] .em-pike')].length), em + '3e2. pas konfirmimit pikat zhduken');
      if (pc) { await p.click('#opsSkeda [data-faqe="perdoruesit"]'); await p.waitForTimeout(500); await p.click('.pd-rresht[data-uid="uB"]').catch(() => {}); await p.click('#pdEmaili'); await p.waitForTimeout(300);
        ok(await T(p, '#emTitulli') === 'Emaili i llogarisë', '3f. administratori: "Emaili"'); await foto(p, 'pc-6-admin'); await p.fill('#emEmail', 'b@x.com'); await p.click('#emDergo'); await p.waitForTimeout(300); ok(st.k.some(x => x[0] === '/email/admin' && x[1].uid === 'uB' && x[1].email === 'b@x.com') && !await hapur(p), '3g. u ruajt'); }
      ok(!p.__gab.length, em + '3. pa gabime JS', p.__gab); await c.close(); }
    // 4. googletest: asgjë
    { const F = krijoFirestore({ rregullat: 'reja' }), st = { k: [], duhet: false }; F.S.docs.set('perdoruesit/uG', { perdoruesi: 'googletest', kycurSe: Date.now() });
      const [p, c] = await kont(pc, st, 'uG', 'googletest', F, () => { try { localStorage.setItem('stoku:njoftimet:jo-tani', String(Date.now())); } catch (e) {} }); await p.waitForTimeout(6000);
      ok(st.k.some(x => x[0] === '/email/gjendja') && !await hapur(p) && await p.evaluate(() => document.querySelector('[data-emaili]').hidden && !document.documentElement.classList.contains('em-pa')), em + '4. googletest: pa dritare dhe pa rresht'); await c.close(); }
  }));
  await b.close(); console.log(g ? '\n' + g + ' GABIME' : '\nKREJT OK'); process.exit(g ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
