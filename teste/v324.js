// v324 / Android Hyrja 86 (pronari):
//  1. Logoja me skanim: u hoq te v375 (teste/v375.js)
//  2. Hyrja: "Malli dhe afatet, nën kontroll."; ngjyra fikse (pa temat) në web tel, PC, Android; PC e ndarë dysh (ideja 1)
const { chromium } = require('./pw.js');
const fs = require('fs');
let g = 0; const ok = (k, m, x) => { if (!k) g++; console.log((k ? 'OK    ' : 'GABIM ') + m + (x !== undefined ? '  → ' + JSON.stringify(x) : '')); };
const RR = __dirname + '/../', lx = f => fs.readFileSync(RR + f, 'utf8');
const K = 'vendas/app/src/main/java/site/stoku/vendas/';
const B = 'http://127.0.0.1:8765';
(async () => {
  // ===== 0. Kodi =====
  const pt = lx(K + 'ui/Porta.kt'), tm = lx(K + 'ui/Tema.kt');
  ok(/fun Porta\(\) = PortaTema \{/.test(pt) && /fun DukeULidhur\(\) = PortaTema \{/.test(pt) && /val NgjyratEPortes/.test(tm) && (pt.match(/Malli dhe afatet, nën kontroll\./g) || []).length === 2 && !/Regjistrimi i mallit/.test(pt),
    '2. Android: hyrja me ngjyra fikse dhe teksti i ri');
  ok(/stoku-v3(2[4-9]|[3-9]\d)/.test(lx('sw.js')), '0. versionet');

  const b = await chromium.launch();
  async function faqe(pc, tema, reduce) {
    const ctx = await b.newContext({ viewport: pc ? { width: 1440, height: 900 } : { width: 390, height: 844 }, userAgent: pc ? undefined : 'Mozilla/5.0 (Linux; Android 14) Chrome/140 Mobile', serviceWorkers: 'block', reducedMotion: reduce ? 'reduce' : 'no-preference' });
    await ctx.route(u => !u.href.startsWith(B), r => r.abort());
    await ctx.addInitScript(t => { try { localStorage.setItem('stoku:tema', t); } catch (e) {} }, tema);
    const p = await ctx.newPage(); p.__gab = []; p.on('pageerror', e => p.__gab.push(e.message));
    await p.goto(B + '/' + (pc ? 'pc.html' : 'index.html')); await p.waitForTimeout(2000);
    return p;
  }
  const tel = await faqe(false, 'light');
  ok(!tel.__gab.length, '1. telefoni: pa gabime JS', tel.__gab);
  // Hyrja: ngjyrat fikse edhe me temë të çelët
  const ng = await tel.evaluate(() => { const p = document.getElementById('porta'); return { bg: getComputedStyle(p).backgroundColor, btn: getComputedStyle(document.getElementById('pkDergo')).backgroundColor,
    nen: document.getElementById('pkNen').textContent, tema: document.documentElement.getAttribute('data-tema') }; });
  ok(ng.tema === 'light' && /^rgb\((0, 0, 0|11, 13, 16)\)$/.test(ng.bg) && ng.btn === 'rgb(91, 60, 245)' && ng.nen === 'Malli dhe afatet, nën kontroll.', '2. telefoni: hyrja e zezë me vjollcë edhe me temën e çelët', ng);
  // PC
  const pc = await faqe(true, 'light');
  const d = await pc.evaluate(() => { const p = document.getElementById('porta'), a = p.querySelector('.pk-ana'), dj = p.querySelector('.pk-djathtas');
    const ra = a.getBoundingClientRect(), rd = dj.getBoundingClientRect();
    return { pc: p.classList.contains('porta-pc'), h1: a.querySelector('h1').textContent, pika: a.querySelectorAll('.pk-pika').length, ana: ra.right <= rd.left + 1 && ra.width > 400,
      formaDjathtas: dj.contains(document.getElementById('pkForma')), logoAna: !!a.querySelector('svg.stk-logo'), bg: getComputedStyle(p).backgroundColor }; });
  ok(d.pc && d.h1 === 'Malli dhe afatet, nën kontroll.' && d.pika === 3 && d.ana && d.formaDjathtas && d.logoAna, '2. PC: e ndarë dysh (majtas logoja, teksti, 3 pika; djathtas forma)', d);
  await pc.setViewportSize({ width: 900, height: 800 }); await pc.waitForTimeout(200);
  ok(await pc.evaluate(() => !document.getElementById('porta').classList.contains('porta-pc') && getComputedStyle(document.querySelector('#porta .pk-ana')).display === 'none'), '2. PC e ngushtë: si telefoni');
  ok(!pc.__gab.length, '2. PC: pa gabime JS', pc.__gab);
  await b.close();
  console.log(g ? '\n' + g + ' GABIME' : '\nKREJT OK');
  process.exit(g ? 1 : 0);
})();
