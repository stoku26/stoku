// v387 / Android Hyrja 145 (pronari, 2.1.2027: "s'skadon shum lew po tingllon bone nuk skadon" ... "Po boni kudo qe osht qashtu boni nuk skadon"):
//  1. asnjë "s'skadon", "s'skadojnë", "s'ka skaduar" te tekstet e web-it, telefonit, orës dhe Worker-it (shqip), as te fjalori
//  2. tekstet e reja dalin në faqe (PC dhe telefoni) dhe përkthehen në anglisht
const { chromium } = require('./pw.js');
const { krijoFirestore } = require('./fs-server.js');
const fs = require('fs'), path = require('path');
let g = 0; const ok = (k, m, x) => { if (!k) g++; console.log((k ? 'OK    ' : 'GABIM ') + m + (x !== undefined ? '  → ' + JSON.stringify(x).slice(0, 400) : '')); };
const RR = path.resolve(process.env.STOKU_DIR || path.join(__dirname, '..')), B = 'http://127.0.0.1:8765';
// ===== 1. Tekstet =====
const VJETER = /s\\?['’‘](?:skad|ka(?:n[ëe])? skaduar|do t[ëe] skad)/i;
const skedaret = (d, mb) => fs.readdirSync(d, { withFileTypes: true }).flatMap(f => f.isDirectory() ? (/^(build|\.gradle|node_modules)$/.test(f.name) ? [] : skedaret(d + '/' + f.name, mb)) : mb.test(f.name) ? [d + '/' + f.name] : []);
const krejt = fs.readdirSync(RR).filter(f => /\.(js|html|webmanifest|json)$/.test(f)).map(f => RR + '/' + f)
  .concat(skedaret(RR + '/worker', /\.js$/), skedaret(RR + '/perkthimi', /\.json$/), skedaret(RR + '/vendas', /\.(kt|xml|json)$/), skedaret(RR + '/ora', /\.(kt|xml|json|txt)$/));
const mbetur = krejt.filter(f => VJETER.test(fs.readFileSync(f, 'utf8'))).map(f => path.relative(RR, f));
ok(krejt.length > 150 && !mbetur.length, '1. asnjë "s\'skadon" në ' + krejt.length + ' skedarë', mbetur);
const EN = JSON.parse(fs.readFileSync(RR + '/perkthimi/en.json', 'utf8')).fjalet;
const T = { ballina: 'Asnjë produkt nuk skadon sot as nesër', java: 'Asgjë për të bërë: asnjë produkt i skaduar dhe asgjë nuk skadon këtë javë.', dita: 'Asnjë produkt nuk skadon këtë ditë.',
  serveri: '✓ Serveri punon. Sot nuk skadon dhe nuk ka skaduar asnjë produkt, prandaj nuk erdhi njoftim.' };
const AN = { ballina: 'No products expire today or tomorrow', java: 'Nothing to do: no expired products and nothing expires this week.', dita: 'No products expire on this day.', serveri: '✓ The server works. No product expires or has expired today, so no notification came.' };
for (const k of Object.keys(T)) ok(EN[T[k]] === AN[k], '1. anglishtja: ' + k, EN[T[k]]);
const kt = fs.readFileSync(RR + '/vendas/app/src/main/java/site/stoku/vendas/ui/NjoftimetUI.kt', 'utf8'), tel = fs.readFileSync(RR + '/app-tel.js', 'utf8');
ok(kt.includes(T.serveri) && tel.includes(T.serveri), '1. telefoni: i njëjti tekst te web-i dhe te Android');
// ===== 2. Faqja =====
(async () => {
  const b = await chromium.launch(), tani = Date.now();
  async function hap(pc, gj) {
    const F = krijoFirestore({ rregullat: 'reja' });
    for (const [u, em] of [['u1', 'arta'], ['u2', 'besa']]) F.S.docs.set('perdoruesit/' + u, { perdoruesi: em, kycurSe: tani - 6e4, grupi: 'g1' });
    F.S.docs.set('grupet/g1', { emri: 'Albi Market 34', pronarUid: 'u1', pronarEmri: 'arta', krijuarSe: tani });
    F.S.docs.set('grupet/g1/anetaret/u1', { emri: 'arta', roli: 'pronar', hyriSe: tani });
    F.S.docs.set('grupet/g1/anetaret/u2', { emri: 'besa', roli: 'anetar', hyriSe: tani });
    F.S.docs.set('dyqane/u1', { app: 'stoku', version: 3, foldera: [], produktet: [], fshira: {}, afatet: [] });
    const ctx = await b.newContext(Object.assign({ serviceWorkers: 'block', deviceScaleFactor: process.env.PAMJE ? 2 : 1 }, pc ? { viewport: { width: 1440, height: 900 } }
      : { userAgent: 'Mozilla/5.0 (Linux; Android 14) Chrome/140 Mobile', viewport: { width: 390, height: 844 } }));
    await ctx.route(u => !u.href.startsWith(B), r => r.abort());
    await F.lidh(ctx, 'u1', 'arta@stoku-app.local', pc ? 'pc' : 'tel');
    await ctx.addInitScript(x => { try { localStorage.setItem('stoku:gjuha', x); localStorage.setItem('stoku:njoftimet:jo-tani', String(Date.now())); } catch (e) { /* ok */ } }, gj);
    const p = await ctx.newPage(); p.__gab = []; p.on('pageerror', e => p.__gab.push(e.message));
    await p.goto(B + (pc ? '/pc.html' : '/index.html')); await p.waitForTimeout(2500);
    await p.evaluate(() => document.querySelectorAll('.mbulese.hapur').forEach(x => { if (!x.classList.contains('faqe-e-plote')) x.classList.remove('hapur'); }));
    return p;
  }
  const duket = async (p, t) => { for (let i = 0; i < 50; i++) { if (await p.evaluate(x => document.body.innerText.includes(x), t)) return true; await p.waitForTimeout(100); } return false; };
  const fotoja = async (p, n) => { if (process.env.PAMJE) await p.screenshot({ path: process.env.PAMJE + '/' + n + '.png' }); };
  await Promise.all(['sq', 'en'].map(async gj => {
    const X = gj === 'en' ? AN : T;
    const pc = await hap(true, gj); await pc.evaluate(() => { location.hash = '#/ballina'; });
    ok(await duket(pc, X.ballina), '2. PC ' + gj + ': Ballina', X.ballina); await fotoja(pc, 'pc-ballina-' + gj);
    await pc.evaluate(() => { location.hash = '#/grupi'; }); ok(await duket(pc, X.java), '2. PC ' + gj + ': Grupi, Përmbledhja', X.java); await fotoja(pc, 'pc-grupi-' + gj);
    await pc.evaluate(() => { location.hash = '#/grupi/kalendari'; }); await pc.waitForTimeout(700); await pc.click('#ekKalMuaji .ek-kal-dite');
    ok(await duket(pc, X.dita), '2. PC ' + gj + ': Kalendari, dita pa produkte', X.dita); await fotoja(pc, 'pc-kalendari-' + gj);
    ok(!pc.__gab.length, '2. PC ' + gj + ': pa gabime JS', pc.__gab);
    const t = await hap(false, gj);
    await t.click('#btnOpsione'); await t.waitForTimeout(400); await t.click('#tabNjoftimet'); await t.waitForTimeout(600);
    const h = await t.evaluate(() => [...document.querySelectorAll('#dlgOpsione .hint, .hint')].map(e => e.textContent).find(x => /skadojnë atë ditë|expire on that day|expire that day/.test(x)) || '');
    ok(gj === 'en' ? /^Required\./.test(h) && !/[ëç]/.test(h) : /Nëse nuk skadon asnjë, nuk vjen njoftim\.$/.test(h), '2. telefoni ' + gj + ': Njoftimi ditor', h.slice(-130)); await fotoja(t, 'tel-njoftimet-' + gj);
    ok(!t.__gab.length, '2. telefoni ' + gj + ': pa gabime JS', t.__gab);
  }));
  await b.close(); console.log(g ? '\n' + g + ' GABIME' : '\nKREJT OK'); process.exit(g ? 1 : 0);
})();
