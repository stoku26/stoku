// node foto.js 1,2,3 [c,e] : pamjet e ideve (telefon A+B 2x, PC 1x), dhe matja e teksteve që dalin jashtë
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const N = (process.argv[2] || '1').split(',').map(Number), M = (process.argv[3] || 'c,e').split(','); fs.mkdirSync(__dirname + '/f', { recursive: true });
  const b = await chromium.launch();
  await Promise.all(N.flatMap(n => M.map(async m => {
    const p = await b.newPage({ viewport: { width: 2340, height: 940 }, deviceScaleFactor: 1 }); const g = []; p.on('pageerror', e => g.push(e.message)); p.on('console', c => { if (c.type() === 'error') g.push(c.text()); });
    await p.goto('file://' + __dirname + '/prove.html?n=' + n + '&m=' + m); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(250);
    const keq = await p.evaluate(() => { const r = []; for (const k of ['a', 'b', 'pc']) { const h = document.getElementById(k), s = h.shadowRoot, R = h.getBoundingClientRect();
      s.querySelectorAll('*').forEach(e => { if (e.closest('svg') && e.tagName !== 'svg') return; if (e.closest('[data-lejo]')) return; const c = e.getBoundingClientRect(); if (!c.width || !c.height) return; const t = [...e.childNodes].some(x => x.nodeType === 3 && x.textContent.trim());
        if (t) { const g = document.createRange(); g.selectNodeContents(e); for (const q of g.getClientRects()) if (q.right > R.right + 1 || q.left < R.left - 1) { r.push(k + ' jashtë: ' + e.textContent.trim().slice(0, 40)); break; } if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'visible') r.push(k + ' prerë: ' + e.textContent.trim().slice(0, 40)); } }); } return [...new Set(r)].slice(0, 12); });
    for (const k of ['a', 'b', 'pc']) await (await p.$('#' + k)).screenshot({ path: __dirname + `/f/${String(n).padStart(2, '0')}${m}-${k}.png` });
    if (g.length || keq.length) console.log(n + m, g.join(' | '), keq.join(' | ')); await p.close();
  })));
  await b.close();
  require('child_process').execFileSync('python3', [__dirname + '/bashko.py', N.join(','), M.join(',')]);
})();
