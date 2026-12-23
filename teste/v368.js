// v368 (pronari, foto e hyrjes: "barkodi kur hyn para se mu bo logo stoku me shkronja qeshtu osht jo ncenter"): logoja te hyrja e
// telefonit zhvendoset që shkronjat të jenë në mes (v367); barkodi i skanimit u hoq te v375.
const { chromium } = require('./pw.js');
const fs = require('fs');
const PORTI = process.env.PORTI || '8765';
let g = 0; const ok = (k, m, x) => { if (!k) g++; console.log((k ? 'OK    ' : 'GABIM ') + m + (x !== undefined ? '  → ' + JSON.stringify(x) : '')); };
(async () => {
  const lx = f => fs.readFileSync(__dirname + '/../' + f, 'utf8');
  const b = await chromium.launch();
  const ctx = await b.newContext({ userAgent: 'Mozilla/5.0 (Linux; Android 14) Chrome/140 Mobile', viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  const p = await ctx.newPage();
  await p.goto('http://127.0.0.1:' + PORTI + '/index.html');
  await p.waitForSelector('#porta .stk-logo .lg-t');
  const m = await p.evaluate(() => { const q = e => { const r = e.getBoundingClientRect(); return (r.left + r.right) / 2; };
    return { shkronjat: q(document.querySelector('#porta .stk-logo .lg-t')), mesi: innerWidth / 2 }; });
  ok(Math.abs(m.shkronjat - m.mesi) <= 1, 'web: shkronjat në mes të ekranit', m);
  // Shiriti sipër (theme-color) i zi sa është hapur hyrja; sfondi i hyrjes i zi; pas hyrjes (vizitor) rikthehet ngjyra e temës
  const ng = await p.evaluate(() => ({ meta: document.getElementById('metaTema').getAttribute('content'), bg: getComputedStyle(document.getElementById('porta')).backgroundColor }));
  ok(ng.meta === '#000000' && ng.bg === 'rgb(0, 0, 0)', 'web: hyrja e zezë dhe shiriti sipër i zi (si te Android-i)', ng);
  await p.click('#pkVizitor'); await p.waitForTimeout(2500);
  const pas = await p.evaluate(() => ({ meta: document.getElementById('metaTema').getAttribute('content'), porta: getComputedStyle(document.getElementById('porta')).display }));
  ok(pas.porta === 'none' && pas.meta !== '#000000' && /^#/.test(pas.meta), 'web: pas hyrjes shiriti merr sërish ngjyrën e temës', pas);
  await b.close();
  console.log(g ? 'GABIME: ' + g : 'KREJT OK'); process.exit(g ? 1 : 0);
})();
