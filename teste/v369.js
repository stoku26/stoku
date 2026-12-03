// v369 (pronari, 03.12.2026, foto e dritares së njoftimeve në anglisht): "of grupit" (fjalë shqip), pa "for the" pas "lets you know about:",
// dhe produktet e skaduara sipër, ato që skadojnë sot poshtë (web telefoni + Android).
const { chromium } = require('./pw.js');
const fs = require('fs');
const PORTI = process.env.PORTI || '8765';
let g = 0; const ok = (k, m, x) => { if (!k) g++; console.log((k ? 'OK    ' : 'GABIM ') + m + (x !== undefined ? '  → ' + JSON.stringify(x) : '')); };
(async () => {
  const lx = f => fs.readFileSync(__dirname + '/../' + f, 'utf8');
  const kt = lx('vendas/app/src/main/java/site/stoku/vendas/ui/NjoftimetUI.kt');
  ok(kt.indexOf('"kanë skaduar"') < kt.indexOf('"skadojnë sot"'), 'Android: "kanë skaduar" para "skadojnë sot"');
  const en = JSON.parse(lx('vendas/app/src/main/assets/en.json'));
  ok(en.fjalet['grupit'] === 'group' && en.fjalet['për produktet që '] === 'the products that ' && en.fjalet['për kërkesat dhe njoftimet e '] === 'the requests and notifications of the '
    && !(en.injoro || []).includes('grupit'), 'Android: fjalori (grupit → group, pa "for the")');
  const b = await chromium.launch();
  for (const gj of ['sq', 'en']) {
    const ctx = await b.newContext({ userAgent: 'Mozilla/5.0 (Linux; Android 14) Chrome/140 Mobile', viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    await ctx.addInitScript(g => localStorage.setItem('stoku:gjuha', g), gj);
    const p = await ctx.newPage();
    await p.goto('http://127.0.0.1:' + PORTI + '/index.html');
    await p.waitForTimeout(1500);
    const r = await p.evaluate(() => [...document.querySelectorAll('#dlgNjoftimet .nj-lista li')].map(li => li.textContent.replace(/\s+/g, ' ').trim()));
    if (gj === 'sq') ok(r[0] === 'për produktet që kanë skaduar' && r[1] === 'për produktet që skadojnë sot' && r[2] === 'për kërkesat dhe njoftimet e grupit', 'web shqip: renditja e re', r);
    else ok(r[0] === 'the products that have expired' && r[1] === 'the products that expire today' && r[2] === 'the requests and notifications of the group', 'web anglisht: pa "for the", pa "grupit"', r);
    await ctx.close();
  }
  await b.close();
  console.log(g ? 'GABIME: ' + g : 'KREJT OK'); process.exit(g ? 1 : 0);
})();
