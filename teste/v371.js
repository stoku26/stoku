// v371 (pronari: "prej 4k e te posht optimizoje ... ne qdo rezolucion me ju pershtat krejta"): faqja e kompjuterit në çdo madhësi.
//  1. asnjë faqe s'rrëshqet anash dhe asgjë s'del jashtë ekranit; 2. ekranet e mëdha zmadhohen dhe mbushen; 3. menyja dhe dritaret mbeten
//  brenda ekranit në 4K, edhe me "E madhe"; 4. butoni "+" i sasisë duket në laptop; 5. fotoja/tërheqja përdorin zmadhimi().
const { chromium } = require('./pw.js'), { krijoFirestore } = require('./fs-server.js'), R = require('./rezolucionet-pamje.js');
let g = 0; const ok = (k, m, x) => { if (!k) g++; console.log((k ? 'OK    ' : 'GABIM ') + m + (x !== undefined ? '  → ' + JSON.stringify(x) : '')); };
const SHK = { '5120x2750': 2.5, '3840x2010': 1.9, '3440x1300': 1.25, '2560x1300': 1.15, '1920x940': 1, '1600x800': 1, '1440x800': 1, '1366x650': 1, '1280x620': 1, '1024x700': 1, '860x700': 1 };
(async () => {
  const F = krijoFirestore({ rregullat: 'reja' }); R.dyqani(F, Date.now());
  const b = await chromium.launch(), rad = Object.keys(SHK);
  await Promise.all([0, 1, 2].map(async k => { for (let i = k; i < rad.length; i += 3) {
    const M = rad[i], [w, h] = M.split('x').map(Number), { ctx, p } = await R.hap(b, F, w, h), keq = [];
    for (const f in R.FAQET) { await p.evaluate(x => { location.hash = x; }, R.FAQET[f]); await p.waitForTimeout(350); const m = await R.mat(p);
      if (m.anash > 0 || m.keq.length) keq.push([f, m]); }
    ok(!keq.length, '1. ' + M + ': krejt faqet brenda ekranit', keq.length ? keq : undefined);
    const s = await p.evaluate(() => { const a = document.querySelector('aside.anesore').getBoundingClientRect(), m = document.getElementById('kryesore').getBoundingClientRect(), x = [...document.querySelectorAll('#kryesore > section')].find(e => e.offsetWidth).getBoundingClientRect();
      return { shk: +(document.querySelector('aside.anesore').getBoundingClientRect().width / document.querySelector('aside.anesore').offsetWidth).toFixed(2), lart: Math.round(a.height), djathtas: Math.round(m.right), mbushja: x.width / m.width }; });
    ok(Math.abs(s.shk - SHK[M]) < 0.02 && Math.abs(s.lart - h) <= 1 && Math.abs(s.djathtas - w) <= 1 && s.mbushja > (w / h > 2.4 ? 0.7 : 0.85), '2. ' + M + ': shkalla ' + SHK[M] + ', faqja e mbush ekranin', s);
    await p.evaluate(() => { location.hash = '#/te-gjitha'; }); await p.waitForTimeout(400);
    const plus = await p.evaluate(() => { const td = document.querySelector('#kryesore tbody td.k-sasia'), bt = [...td.querySelectorAll('button')].pop(), a = td.getBoundingClientRect(), c = bt.getBoundingClientRect(); return { n: td.querySelectorAll('button').length, ok: c.right <= a.right + 1 && c.width > 10 }; });
    ok(plus.n === 2 && plus.ok, '4. ' + M + ': butoni "+" i sasisë duket i plotë', plus);
    // menyja e folderit: te kursori dhe brenda ekranit
    const fr = await p.evaluate(() => { const r = document.querySelector('#folderat .folder-rresht').getBoundingClientRect(); return [r.left + 40, r.top + 10]; });
    await p.mouse.click(fr[0], fr[1], { button: 'right' }); await p.waitForTimeout(150);
    const mn = await p.evaluate(() => { const r = document.getElementById('menu').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); });
    ok(Math.abs(mn[0] - fr[0]) < 3 && mn[2] <= w && mn[3] <= h && mn[1] >= 0, '3. ' + M + ': menyja hapet te kursori, brenda ekranit', mn);
    await p.keyboard.press('Escape'); await p.mouse.click(w - 5, h - 5);
    for (const e of [false, true]) { // Cilësimet, edhe me "E madhe"
      await p.evaluate(x => { const d = document.documentElement; if (x) d.setAttribute('data-madhesi', 'e_madhe'); else d.removeAttribute('data-madhesi'); }, e);
      await p.click('#btnOpsione'); await p.waitForTimeout(300);
      const r = await p.evaluate(() => { const q = document.querySelector('.mbulese.hapur .ops-dlg').getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom].map(Math.round); });
      ok(r[0] >= 0 && r[1] >= 0 && r[2] <= w && r[3] <= h, '3. ' + M + ': Cilësimet brenda ekranit' + (e ? ' ("E madhe")' : ''), r);
      await p.keyboard.press('Escape'); await p.waitForTimeout(150);
    }
    ok(!p.__gab.length, M + ': pa gabime JS', p.__gab.length ? p.__gab : undefined); await ctx.close();
  } }));
  // 5) fotoja e fletës: pika nën kursor mbetet nën kursor kur zmadhohet me rrotë (4K)
  const kodi = require('fs').readFileSync(__dirname + '/../app-pc.js', 'utf8');
  ok(/function pika\(ev\) \{[^\n]*zmadhimi\(kuti\)/.test(kodi) && /terheqje\.px\) \/ z/.test(kodi), '5. fotoja e fletës: koordinatat e mausit pjesëtohen me zmadhimin');
  await b.close(); console.log(g ? '\n' + g + ' GABIME' : '\nKREJT OK'); process.exit(g ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
