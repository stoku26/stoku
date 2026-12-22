// v370 (pronari): te Grupi → Aktiviteti "Ti shtove 1 afat të ri" → "Ti shtove <emri i produktit>" (tel, PC; Androidi me fiksturat).
//  1. teksti (ekipa.js); 2. telefoni: Ballina, Grupi, Aktiviteti, detajet; 3. PC: Aktiviteti; 4. shtimi i vërtetë del menjëherë me emër.
const { chromium } = require('./pw.js');
const { krijoFirestore } = require('./fs-server.js');
const EK = require('../ekipa.js');
let g = 0; const ok = (k, m, x) => { if (!k) g++; console.log((k ? 'OK    ' : 'GABIM ') + m + (x !== undefined ? '  → ' + JSON.stringify(x) : '')); };
(async () => {
  const tani = Date.now();
  // 1) teksti
  const tx = (n, emrat, uid) => EK.tekstiNgjarjes({ lloji: 'afate-te-reja', uid: 'u1', emri: 'agim', n, artikujt: emrat.map((e, i) => ({ id: 'x' + i, emri: e, barkodi: e ? '' : '383001' })) }, uid || 'u1').cfare;
  [[tx(1, ['Kos 500g']), 'shtove Kos 500g'], [tx(1, ['Kos 500g'], 'u2'), 'shtoi Kos 500g'], [tx(1, ['']), 'shtove 383001'], [tx(2, ['Kos', 'Ujë']), 'shtove Kos, Ujë'],
    [tx(2, ['Kos', 'Kos']), 'shtove Kos (2 afate)'], [tx(4, ['A', 'B', 'C', 'D']), 'shtove A, B, C e 1 tjetër'], [tx(40, ['A', 'B']), 'shtove A, B e 38 të tjera'],
    [tx(1, []), 'shtove 1 afat të ri'], [tx(3, []), 'shtove 3 afate të reja']].forEach(([r, p]) => ok(r === p, '1. ' + p, r === p ? undefined : r));

  const F = krijoFirestore({ rregullat: 'reja' });
  F.S.docs.set('grupet/ekipa', { emri: 'Ekipa', pronarUid: 'u2', pronarEmri: 'blerta', krijuarSe: tani });
  ['u1:agim:anetar', 'u2:blerta:pronar'].forEach(x => { const [u, e, r] = x.split(':'); F.S.docs.set('grupet/ekipa/anetaret/' + u, { emri: e, roli: r, hyriSe: tani });
    F.S.docs.set('perdoruesit/' + u, { perdoruesi: e, kycurSe: tani, grupi: 'ekipa' }); });
  F.S.docs.set('dyqane/u1', { app: 'stoku', version: 3, foldera: [], produktet: [], afatet: [], fshira: {} });
  F.S.docs.set('grupet/ekipa/feed/n1', { lloji: 'afate-te-reja', uid: 'u1', emri: 'agim', koha: tani - 1e5, n: 1, ids: ['a1'], artikujt: [{ id: 'a1', emri: 'Qumësht Vita 1L', barkodi: '38', data: '2027-01-10' }] });
  F.S.docs.set('grupet/ekipa/feed/n2', { lloji: 'afate-te-reja', uid: 'u2', emri: 'blerta', koha: tani - 2e5, n: 2, ids: ['b1', 'b2'], artikujt: [{ id: 'b1', emri: 'Lëng molle' }, { id: 'b2', emri: 'Ujë' }] });
  const b = await chromium.launch();
  async function faqe(uid, email, pc) {
    const ctx = await b.newContext(pc ? { viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' }
      : { userAgent: 'Mozilla/5.0 (Linux; Android 13) Chrome/140 Mobile', viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    await ctx.route(u => !u.href.startsWith('http://127.0.0.1'), r => r.abort());
    await F.lidh(ctx, uid, email, pc ? 'pc' : 'tel');
    const p = await ctx.newPage(); p.__gab = [];
    p.on('pageerror', e => p.__gab.push(e.message));
    await p.goto('http://127.0.0.1:8765/' + (pc ? 'pc.html#/ekipa' : 'index.html'));
    await p.waitForTimeout(2500);
    return p;
  }
  const rreshtat = (p, s) => p.evaluate(s => Array.from(document.querySelectorAll(s)).map(r => r.textContent.replace(/\s+/g, ' ')), s);
  const kaKrejt = l => l.some(x => x.includes('Ti shtove Qumësht Vita 1L')) && l.some(x => x.includes('blerta shtoi Lëng molle, Ujë')) && !l.some(x => /afat të ri|afate të reja/.test(x));
  // 2) telefoni
  const tel = await faqe('u1', 'agim@stoku-app.local', false);
  await tel.click('#btnEkipi'); await tel.waitForTimeout(1500);
  const pult = await rreshtat(tel, '#ekipiTrup .ek-ngjarje'); ok(kaKrejt(pult), '2. tel: "Aktiviteti i fundit" me emrat', pult);
  await tel.click('#ekMenu button[data-n="aktiviteti"]'); await tel.waitForTimeout(900);
  const akt = await rreshtat(tel, '#ekipiTrup .ek-ngjarje'); ok(kaKrejt(akt), '2. tel: Aktiviteti me emrat', akt);
  if (process.env.PAMJE) await tel.screenshot({ path: process.env.PAMJE + '/v370-tel.png' });
  await tel.click('#ekipiTrup .ek-ngjarje:has-text("Qumësht")'); await tel.waitForTimeout(500);
  const dt = await tel.evaluate(() => document.getElementById('ekDtTrup').innerText.replace(/\s+/g, ' ')); ok(/Ti shtove Qumësht Vita 1L/.test(dt), '2. tel: edhe te detajet', dt);
  // 4) shtimi i vërtetë
  await tel.goto('http://127.0.0.1:8765/index.html'); await tel.waitForTimeout(2000);
  await tel.click('#btnAfatet'); await tel.waitForTimeout(600);
  await tel.click('#afShto'); await tel.waitForTimeout(400);
  await tel.fill('#afatEmri', 'Bukë Misri'); await tel.fill('#afatData', '31-12-27'); await tel.click('#afatRuaj'); await tel.waitForTimeout(500);
  await tel.evaluate(() => window.dispatchEvent(new Event('pagehide'))); await tel.waitForTimeout(1500);
  ok(!tel.__gab.length, '2. tel pa gabime JS', tel.__gab);
  // 3) PC
  const pc = await faqe('u1', 'agim@stoku-app.local', true);
  await pc.evaluate(() => { location.hash = '#/grupi/aktiviteti'; }); await pc.waitForTimeout(1500);
  const pl = await rreshtat(pc, '#ekAktLista .ek-ngjarje'); ok(kaKrejt(pl), '3. PC: Aktiviteti me emrat', pl);
  ok(pl.some(x => x.includes('Ti shtove Bukë Misri')), '4. shtimi i vërtetë del me emrin e produktit');
  if (process.env.PAMJE) await pc.screenshot({ path: process.env.PAMJE + '/v370-pc.png' });
  ok(!pc.__gab.length, '3. PC pa gabime JS', pc.__gab);
  // 5) pa APK (pronari: "Fshije total apk"): asgjë në kod s'ndërton, s'shkarkon e s'instalon APK
  const fs = require('fs'), RR = __dirname + '/../', lx = f => fs.readFileSync(RR + f, 'utf8');
  ['vendas-apk.yml', 'ora-apk.yml'].forEach(f => { const w = lx('.github/workflows/' + f).replace(/^\s*#.*$/gm, '').replace(/\.github\/apk\//g, '');
    ok(!/\.apk|assemble|[gG]ithub(Debug|Release)/.test(w) && /bundlePlayRelease/.test(w), '5. ' + f + ': vetëm AAB'); });
  ['vendas', 'ora'].forEach(d => ok(!fs.existsSync(RR + d + '/app/src/github') && !/create\("github"\)/.test(lx(d + '/app/build.gradle.kts')) && /applicationId = "app\.stoku\.android"/.test(lx(d + '/app/build.gradle.kts')), '5. ' + d + ': pa versionin APK'));
  ok(!/api\.github\.com\/repos|releases/.test(lx('android.html') + lx('app-tel.js')) && !fs.existsSync(RR + 'faqja-android.js'), '5. web: pa shkarkim nga GitHub');
  await b.close();
  console.log(g ? '\n' + g + ' GABIME' : '\nKREJT OK');
  process.exit(g ? 1 : 0);
})();
