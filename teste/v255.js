// v255: aplikacioni i vjetër i telefonit (tel/, WebView me window.StokuAndroid) u fshi; mbetet vetëm aplikacioni Stoku (vendas/).
//  A) skedarët: s'ka më android.js / android.json / tel-apk.yml / kodin e tel/; mbeten vetëm çelësat e nënshkrimit;
//  B) telefoni (Chrome Android): "Shkarko nga Google Play" (v370) hap Google Play; edhe me një window.StokuAndroid të rremë
//     asnjë kod s'e thërret urën e vjetër dhe butoni s'bëhet "Kontrollo për përditësim";
//  C) iPhone / kompjuteri: butoni s'del;
//  D) android.html (lidhjet e vjetra): butoni te Google Play (v370: pa APK).
const { chromium } = require('./pw.js');
const fs = require('fs'), path = require('path');
const RR = path.join(__dirname, '..');
const PORTI = process.env.PORTI || '8765';
const B = 'http://127.0.0.1:' + PORTI;
let g = 0; const ok = (k, m, x) => { if (!k) g++; console.log((k ? 'OK    ' : 'GABIM ') + m + (x !== undefined ? '  → ' + JSON.stringify(x) : '')); };

const MOCK = ([ura]) => {
  window.__stokuCloud = { authGati: true, perdoruesiAktual: () => ({ uid: 'u1', email: 'agim@stoku-app.local' }), token: async () => 't',
    merr: async () => ({ ok: true, gjendja: null }), bashkoDheRuaj: async fn => ({ ok: true, gjendja: fn(null) }),
    degjo: () => () => {}, degjoFletet: () => () => {}, dil: async () => {} };
  localStorage.setItem('stoku:pronari-uid', 'u1'); localStorage.setItem('stoku:porta:hyrja', JSON.stringify({ uid: 'u1', emri: 'agim' }));
  localStorage.setItem('stoku:te-rejat:pare', '999'); localStorage.setItem('stoku:njoftimet:jo-tani', String(Date.now()));
  window.__ura = [];
  if (ura) window.StokuAndroid = new Proxy({}, { get: (o, k) => { window.__ura.push(String(k)); return () => ''; } });
  window.__hapur = [];
  window.open = u => { window.__hapur.push(String(u)); return null; };
};

async function faqe(b, ua, ura, url) {
  const ctx = await b.newContext({ userAgent: ua, viewport: { width: 390, height: 844 }, serviceWorkers: 'block', hasTouch: /Mobile/.test(ua) });
  await ctx.route(u => !u.href.startsWith(B), r => r.abort());
  await ctx.addInitScript(MOCK, [ura]);
  const p = await ctx.newPage(); p.__gab = [];
  p.on('pageerror', e => p.__gab.push(e.message));
  await p.goto(B + (url || '/index.html')); await p.waitForTimeout(2000);
  return { p, ctx };
}

(async () => {
  // ---------- A) skedarët ----------
  for (const f of ['android.js', 'android.json', '.github/workflows/tel-apk.yml', 'tel/app', 'tel/build.gradle.kts', 'tel/settings.gradle.kts', 'teste/android-test.js'])
    ok(!fs.existsSync(path.join(RR, f)), 'A: s\'ekziston ' + f);
  for (const f of ['tel/stoku-tel.jks', 'tel/celesi-i-ri.p12.enc', 'tel/celesi.lineage'])
    ok(fs.existsSync(path.join(RR, f)), 'A: çelësi i nënshkrimit mbetet: ' + f);
  ok(fs.readdirSync(path.join(RR, 'tel')).sort().join() === 'README.md,celesi-i-ri.p12.enc,celesi.lineage,stoku-tel.jks', 'A: te tel/ vetëm çelësat dhe README', fs.readdirSync(path.join(RR, 'tel')));
  const gradle = fs.readFileSync(path.join(RR, 'vendas/app/build.gradle.kts'), 'utf8');
  ok(/storeFile = file\("\.\.\/\.\.\/tel\/stoku-tel\.jks"\)/.test(gradle), 'A: aplikacioni Stoku nënshkruhet ende me tel/stoku-tel.jks');
  for (const f of ['index.html', 'pc.html', 'sw.js', 'app-tel.js', 'app-pc.js', 'ekipa.js', 'fillimi-tel.js', 'firebase-tel.js', 'porta.js']) {
    const t = fs.readFileSync(path.join(RR, f), 'utf8');
    ok(!/StokuAndroid|android\.js|android\.json|tokenFcm/.test(t), 'A: ' + f + ' pa urën e aplikacionit të vjetër');
  }
  const sw = fs.readFileSync(path.join(RR, 'sw.js'), 'utf8');
  ok(+((/var CACHE = 'stoku-v(\d+)'/.exec(sw) || [])[1] || 0) >= 255, 'A: sw.js CACHE v255 ose më i ri');

  const b = await chromium.launch();
  const ANDROID = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/140 Mobile Safari/537.36';
  // ---------- B) Chrome Android, edhe me urë të rreme ----------
  for (const ura of [false, true]) {
    const { p, ctx } = await faqe(b, ANDROID, ura);
    const em = ura ? 'B (me StokuAndroid të rremë)' : 'B';
    const btn = await p.evaluate(() => ({ hidden: document.getElementById('njAndroidBtn').hidden, tekst: document.getElementById('njAndroidBtn').getAttribute('aria-label') }));
    ok(!btn.hidden && btn.tekst === 'Shkarko nga Google Play', em + ': butoni "Shkarko nga Google Play"', btn);
    await p.click('#btnOpsione'); await p.waitForTimeout(400);
    const v = await p.evaluate(() => { const r = document.getElementById('njAndroidBtn'), f = document.querySelector('.ops-fundi'), i = r.querySelector('img'); return { pas: f.nextElementSibling === r, nat: i.naturalWidth, h: i.offsetHeight * 168 / 250, vers: f.textContent.trim(), web: 'Stoku ' + window.StokuVersioni.emri, hap: r.getBoundingClientRect().top - f.getBoundingClientRect().bottom }; });
    ok(v.pas && v.nat === 646 && v.h >= 28 && v.vers === v.web && v.hap >= 0 && v.hap < 6, em + ': versioni i web-it, poshtë tij butoni zyrtar >= 28 px (v382)', v);
    await p.click('#njAndroidBtn'); await p.waitForTimeout(200);
    ok((await p.evaluate(() => window.__hapur)).join() === 'https://play.google.com/store/apps/details?id=app.stoku.android', em + ': hap Google Play (v370)', await p.evaluate(() => window.__hapur));
    // Njoftimet (Web Push) s'kalojnë më nga ura
    await p.evaluate(async () => { try { const e = window.__stokuCloud && window.__stokuCloud.ekipa; if (e && e.aktivizoPush) await e.aktivizoPush(true); } catch (x) { /* ok */ } });
    ok((await p.evaluate(() => window.__ura)).length === 0, em + ': asnjë thirrje e urës së vjetër', await p.evaluate(() => window.__ura));
    ok(!p.__gab.length, em + ': pa gabime JavaScript', p.__gab);
    await ctx.close();
  }
  // ---------- C) iPhone / kompjuteri ----------
  {
    const { p, ctx } = await faqe(b, 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1', false);
    ok(await p.evaluate(() => { const r = document.getElementById('njAndroidBtn'); return r.hidden && getComputedStyle(r).display === 'none'; }), 'C: iPhone: butoni s\'del');
    await ctx.close();
  }
  // ---------- D) android.html ----------
  {
    const ctx = await b.newContext({ userAgent: ANDROID, viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    await ctx.route(u => !u.href.startsWith(B), r => r.abort());
    const p = await ctx.newPage(); const gab = []; p.on('pageerror', e => gab.push(e.message));
    await p.goto(B + '/android.html'); await p.waitForTimeout(1200);
    const d = await p.evaluate(() => ({ href: document.getElementById('shkarko').href, tekst: document.body.textContent }));
    ok(d.href === 'https://play.google.com/store/apps/details?id=app.stoku.android', 'D: lidhja te Google Play (v370: pa APK)', d.href);
    ok(!/panjohura/.test(d.tekst), 'D: pa udhëzimet e APK-së');
    ok(/çinstaloje/.test(d.tekst), 'D: këshilla për ta çinstaluar aplikacionin e vjetër');
    ok(!gab.length, 'D: pa gabime JavaScript', gab);
    await ctx.close();
  }
  await b.close();
  console.log(g ? '\n✖ ' + g + ' GABIME' : '\n✔ Krejt në rregull');
  process.exit(g ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
