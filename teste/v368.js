// v368 (pronari, foto e hyrjes: "barkodi kur hyn para se mu bo logo stoku me shkronja qeshtu osht jo ncenter"): logoja te hyrja e
// telefonit zhvendoset që shkronjat të jenë në mes (v367); tani edhe barkodi i skanimit ka të njëjtën qendër (web + Android).
const { chromium } = require('./pw.js');
const fs = require('fs');
const PORTI = process.env.PORTI || '8765';
let g = 0; const ok = (k, m, x) => { if (!k) g++; console.log((k ? 'OK    ' : 'GABIM ') + m + (x !== undefined ? '  → ' + JSON.stringify(x) : '')); };
(async () => {
  const lx = f => fs.readFileSync(__dirname + '/../' + f, 'utf8');
  ok(/barkodiX = -5\.165f/.test(lx('vendas/app/src/main/java/site/stoku/vendas/ui/Logo.kt')) && /Offset\(x \+ barkodiX, 0f\)/.test(lx('vendas/app/src/main/java/site/stoku/vendas/ui/LogoSkanim.kt')),
    'Android: barkodi i hyrjes zhvendoset -5.165 (qendra e shkronjave)');
  const b = await chromium.launch();
  const ctx = await b.newContext({ userAgent: 'Mozilla/5.0 (Linux; Android 14) Chrome/140 Mobile', viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  const p = await ctx.newPage();
  await p.goto('http://127.0.0.1:' + PORTI + '/index.html');
  await p.waitForSelector('#porta .stk-logo .lg-bk');
  const m = await p.evaluate(() => { const q = e => { const r = e.getBoundingClientRect(); return (r.left + r.right) / 2; };
    return { barkodi: q(document.querySelector('#porta .lg-bk')), shkronjat: q(document.querySelector('#porta .stk-logo .lg-t:not(.lg-bk)')), mesi: innerWidth / 2 }; });
  ok(Math.abs(m.barkodi - m.mesi) <= 1 && Math.abs(m.shkronjat - m.mesi) <= 1, 'web: barkodi dhe shkronjat në mes të ekranit', m);
  await b.close();
  console.log(g ? 'GABIME: ' + g : 'KREJT OK'); process.exit(g ? 1 : 0);
})();
