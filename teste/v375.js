// v375 / Android Hyrja 135 (pronari: "logoja e stokut qe po ndryshohet prej barkodit ne logo mos e le ... fshije bone veq stoku me shkru"):
// logoja vetëm "stoku." (shkronjat + pika), pa barkod dhe pa asnjë lëvizje: hyrja, koka, PC, Android.
const { chromium } = require('./pw.js');
const fs = require('fs');
const F = require('./fs-server.js').krijoFirestore({ rregullat: 'reja' });
const PORTI = process.env.PORTI || '8765', B = 'http://127.0.0.1:' + PORTI;
let g = 0; const ok = (k, m, x) => { if (!k) g++; console.log((k ? 'OK    ' : 'GABIM ') + m + (x !== undefined ? '  → ' + JSON.stringify(x) : '')); };
const RR = __dirname + '/../', lx = f => fs.readFileSync(RR + f, 'utf8'), K = 'vendas/app/src/main/java/site/stoku/vendas/';
(async () => {
  ok(!/stkSk|BARKODI|clipPath/.test(lx('logot.js')) && !/lg-bk|skanuar'/.test(lx('porta.js')) && !/__skanim/.test(lx('app-pc.js')), '0. web: kodi i skanimit u hoq');
  ok(!fs.existsSync(RR + K + 'ui/LogoSkanim.kt') && !/SkanimiILogos|LogoMeSkanim/.test(['ui/Logo.kt', 'ui/Porta.kt', 'MainActivity.kt'].map(f => lx(K + f)).join('')), '0. Android: LogoSkanim.kt u hoq');
  const b = await chromium.launch();
  // Çdo logo e dukshme: vetëm dy shtigje (shkronjat, pika), pa animacion brenda
  const mat = p => p.evaluate(() => [...document.querySelectorAll('svg.stk-logo')].map(s => ({ p: s.querySelectorAll('path').length, tj: s.querySelectorAll('g,rect,clipPath,defs').length,
    sk: /skanim|koka/.test(s.getAttribute('class')), an: s.getAnimations({ subtree: true }).length, w: Math.round(s.getBoundingClientRect().width) })));
  await Promise.all([[false, false], [false, true], [true, false], [true, true]].map(async ([pc, hyre]) => {
    const em = (pc ? 'PC' : 'telefoni') + (hyre ? ' (i hyrë)' : ' (hyrja)');
    const ctx = await b.newContext({ viewport: pc ? { width: 1440, height: 900 } : { width: 390, height: 844 }, userAgent: pc ? undefined : 'Mozilla/5.0 (Linux; Android 14) Chrome/140 Mobile', serviceWorkers: 'block' });
    await ctx.route(u => !u.href.startsWith(B), r => r.abort());
    if (hyre) { F.S.docs.set('perdoruesit/uA', { perdoruesi: 'duli96', kycurSe: Date.now() }); await F.lidh(ctx, 'uA', 'duli96@stoku-app.local', pc ? 'pc' : 'tel'); }
    await ctx.addInitScript(() => { try { sessionStorage.setItem('stoku:logo:skanuar', '1'); localStorage.setItem('stoku:njoftimet:jo-tani', String(Date.now())); } catch (e) {} });
    const p = await ctx.newPage(), gab = []; p.on('pageerror', e => gab.push(e.message));
    await p.goto(B + (pc ? '/pc.html' : '/index.html'));
    await p.waitForFunction(h => [...document.querySelectorAll(h ? 'svg.stk-logo' : '#porta svg.stk-logo')].some(s => (!h || !s.closest('#porta')) && s.getBoundingClientRect().width > 0), hyre, { timeout: 15000 });
    const mire = l => l.length && l.some(x => x.w > 100) && l.every(x => x.p === 2 && !x.tj && !x.sk && !x.an);
    const a = await mat(p); await p.waitForTimeout(1500); const c = await mat(p);
    ok(mire(a) && mire(c), em + ': vetëm "stoku.", pa barkod dhe pa lëvizje (menjëherë dhe pas 1.5 s)', c);
    ok(await p.evaluate(() => sessionStorage.getItem('stoku:logo:skanuar') === null), em + ': shënimi i vjetër u pastrua');
    if (process.env.DALJA) await p.screenshot({ path: process.env.DALJA + '/logo-' + (pc ? 'pc' : 'tel') + (hyre ? '-brenda' : '-hyrja') + '.png' });
    ok(!gab.length, em + ': pa gabime JS', gab);
    await ctx.close();
  }));
  await b.close();
  console.log(g ? '\nGABIME: ' + g : '\nKREJT OK'); process.exit(g ? 1 : 0);
})();
