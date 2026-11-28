// v367 (pronari, 28.11.2026: dizajni "Stoku hyrja me ikona", ideja 4, logoja madhësia 2, "krejta ... i balancon djatht majt"):
//  hyrja te telefoni (index.html) në krejt ekranin pa kutinë; mozaiku i ikonave (zig-zag, lëviz poshtë-djathtas); "Krijo llogari"
//  / "Kam llogari" + "Hyr si vizitor" krah për krah; logoja 269 px e qendërzuar sipas shkronjave; PC (pc.html) mbetet si ishte.
const { chromium } = require('./pw.js');
const PORTI = process.env.PORTI || '8765';
let g = 0; const ok = (k, m, x) => { if (!k) g++; console.log((k ? 'OK    ' : 'GABIM ') + m + (x !== undefined ? '  → ' + JSON.stringify(x) : '')); };
const UA = 'Mozilla/5.0 (Linux; Android 14) Chrome/140 Mobile';
(async () => {
  const b = await chromium.launch();
  const kuti = (p, s) => p.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return r.width ? [Math.round(r.left), Math.round(r.right), Math.round(r.top), Math.round(r.bottom)] : null; }, s);
  for (const madhesia of ['', 'normale']) {
    const ctx = await b.newContext({ userAgent: UA, viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    if (madhesia) await ctx.addInitScript(() => { localStorage.setItem('stoku:madhesia:v296', '1'); localStorage.setItem('stoku:opsione:v1', JSON.stringify({ madhesia: 'normale' })); });
    const p = await ctx.newPage(); const gab = []; p.on('pageerror', e => gab.push(e.message));
    await p.goto('http://127.0.0.1:' + PORTI + '/index.html');
    await p.waitForSelector('#pkForma:not(.pk-fsheh)', { timeout: 20000 });
    await p.waitForTimeout(300);
    const em = '[' + (madhesia || 'Normale, zoom .9') + '] ';
    ok(await p.evaluate(() => document.getElementById('porta').classList.contains('porta-tel')), em + 'porta e telefonit (porta-tel)');
    const st = await p.evaluate(() => { const c = getComputedStyle(document.querySelector('#porta .pk')); return [c.boxShadow, c.backgroundColor, c.borderRadius]; });
    ok(st[0] === 'none' && /rgba\(0, 0, 0, 0\)|transparent/.test(st[1]), em + 'pa kutinë (pa hije, pa sfond)', st);
    const mz = await p.evaluate(() => { const r = document.querySelector('#porta .pk-mozaiku-r'); if (!r) return null;
      const s = r.querySelector('svg').getBoundingClientRect(), rr = r.children;
      return { n: r.querySelectorAll('svg').length, anim: getComputedStyle(r).animationName, w: Math.round(s.width),
        zz: Math.round(rr[1].firstElementChild.getBoundingClientRect().left - rr[0].firstElementChild.getBoundingClientRect().left) }; });
    ok(mz && mz.n >= 300 && mz.anim === 'pkRreshqet' && mz.w === 56, em + 'mozaiku i ikonave lëviz (pkRreshqet), qeliza 56', mz);
    ok(mz && mz.zz === -28, em + 'zig-zag: rreshti i dytë gjysmë qelize majtas', mz && mz.zz);
    const logo = await kuti(p, '#porta .pk-logo .stk-logo');
    // shkronjat zënë 90.87 nga 100.52 të gjerësisë: qendra e shkronjave = majtas + 0.452 × gjerësia
    const qs = logo && (logo[0] + (logo[1] - logo[0]) * 90.87 / 100.52 / 2);
    ok(logo && Math.abs(logo[1] - logo[0] - 269) <= 1 && Math.abs(qs - 195) <= 1.5, em + 'logoja 269 px, shkronjat në mes (195)', [logo, qs]);
    const fushat = await Promise.all(['#pkEmri', '#pkFjalekalimi', '#pkDergo', '.pk-rr-mbaj'].map(s => kuti(p, s)));
    ok(fushat.every(f => f && f[0] === 24 && f[1] === 366), em + 'fushat, rreshti "Më mbaj mend" dhe "Hyr": 24 px nga të dy anët', fushat);
    ok(Math.abs(fushat[0][3] - fushat[0][2] - 54) <= 1 && Math.abs(fushat[2][3] - fushat[2][2] - 54) <= 1, em + 'fushat dhe "Hyr" 54 px', fushat);
    const kr = await kuti(p, '#pkTabKrijo'), vz = await kuti(p, '#pkVizitor');
    ok(kr && vz && kr[0] === 24 && vz[1] === 366 && Math.abs((kr[1] - kr[0]) - (vz[1] - vz[0])) <= 1 && kr[2] === vz[2], em + '"Krijo llogari" dhe "Hyr si vizitor" krah për krah, gjerësi të njëjtë', [kr, vz]);
    ok(await p.textContent('#pkMbajLbl') === 'Më mbaj mend' && !(await kuti(p, '#pkTabHyr')) && !(await kuti(p, '.pk-tabet')), em + '"Më mbaj mend"; pa tabet sipër');
    const fund = await kuti(p, '.pk-fund');
    ok(fund && fund[3] <= 844 && fund[3] >= 800, em + '"Privatësia · Kushtet" poshtë në ekran', fund);
    ok(await p.evaluate(() => { const e = document.getElementById('porta'); return e.scrollHeight <= e.clientHeight + 1; }), em + 'pa rrëshqitje në 390×844');
    await p.click('#pkTabKrijo'); await p.waitForTimeout(150);
    ok(await kuti(p, '#pkKrijoTitull') && await kuti(p, '#pkTabHyr') && !(await kuti(p, '#pkTabKrijo')) && await p.textContent('#pkDergo') === 'Krijo llogarinë'
      && await kuti(p, '#pkPerseritLbl') && await kuti(p, '#pkKushtetLbl'), em + '"Krijo llogari": titulli, "Kam llogari", fushat e reja');
    await p.click('#pkTabHyr'); await p.waitForTimeout(150);
    ok(await kuti(p, '#pkTabKrijo') && !(await kuti(p, '#pkKrijoTitull')) && await p.textContent('#pkDergo') === 'Hyr', em + '"Kam llogari" kthen te "Hyr"');
    ok(gab.length === 0, em + 'pa gabime JS', gab);
    await ctx.close();
  }
  // PC: pa ndryshim (tabet sipër, pa mozaik)
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' });
  const p = await ctx.newPage(); await p.goto('http://127.0.0.1:' + PORTI + '/pc.html');
  await p.waitForSelector('#pkForma:not(.pk-fsheh)', { timeout: 20000 });
  ok(await p.evaluate(() => !document.getElementById('porta').classList.contains('porta-tel') && !document.querySelector('.pk-mozaiku')
    && !!document.querySelector('.pk-tabet #pkTabKrijo') && getComputedStyle(document.querySelector('.pk-tabet')).display === 'flex'), 'PC: si më parë (tabet sipër, pa mozaik)');
  await b.close();
  console.log(g ? 'GABIME: ' + g : 'KREJT OK'); process.exit(g ? 1 : 0);
})();
