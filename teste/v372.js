// v372 (pronari zgjodhi idenë 8): Cilësimet e PC-së = faqe e plotë me tri kolona, pa dritaren e vogël me scroll.
//  1. mbulon ekranin në çdo madhësi, asgjë jashtë; 2. lista e mesit: zgjedhja, vlerat, shigjetat; 3. parapamja ndjek dendësinë dhe temën;
//  4. përdoruesit: i pari i zgjedhur vetë, klikimi ndërron detajet, lista mbetet; 5. "Kthehu", Esc dhe "Mbrapa" i mbyllin.
const { chromium } = require('./pw.js'), { krijoFirestore } = require('./fs-server.js'), R = require('./rezolucionet-pamje.js');
let g = 0; const ok = (k, m, x) => { if (!k) g++; console.log((k ? 'OK    ' : 'GABIM ') + m + (x !== undefined ? '  → ' + JSON.stringify(x) : '')); };
const ADM = 'USfaW6Lbm3dbxEF95aKMKadIaok1';
(async () => {
  const F = krijoFirestore({ rregullat: 'reja' }), t = Date.now(); R.dyqani(F, t);
  F.S.docs.set('perdoruesit/' + ADM, { perdoruesi: 'duli96', emri: 'duli96', kycurSe: t, grupi: 'ekipa' });
  F.S.docs.set('dyqane/' + ADM, F.S.docs.get('dyqane/u1')); F.S.docs.set('grupet/ekipa/anetaret/' + ADM, { emri: 'duli96', roli: 'anetar', hyriSe: t });
  ['u1', 'u2', 'u3'].forEach(u => F.S.docs.set('lejet/' + u, { lejet: {}, kontrolluarSe: t, kontrolluarNga: 'duli96', emri: u })); // u4 (besa) pa u kontrolluar
  const b = await chromium.launch();
  const hapur = p => p.evaluate(() => document.getElementById('dlgOpsione').classList.contains('hapur'));
  await Promise.all(['3840x2010', '1920x940', '1366x650', '1200x800', '860x700'].map(async M => {
    const [w, h] = M.split('x').map(Number), ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' });
    await ctx.route(u => !u.href.startsWith('http://127.0.0.1'), r => r.abort()); await F.lidh(ctx, ADM, 'duli96@stoku-app.local', 'pc');
    const p = await ctx.newPage(); p.__gab = []; p.on('pageerror', e => p.__gab.push(e.message));
    await p.goto('http://127.0.0.1:8765/pc.html#/afatet'); await p.waitForTimeout(5000);
    await p.click('#btnOpsione'); await p.waitForTimeout(300);
    const r = await p.evaluate(() => { const q = document.querySelector('.ops-dlg').getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom].map(Math.round); });
    ok(r[0] === 0 && r[1] === 0 && Math.abs(r[2] - w) <= 1 && Math.abs(r[3] - h) <= 1, '1. ' + M + ': krejt ekrani', r);
    const keq = [];
    for (const f of ['pamja', 'stoku', 'llogaria', 'shkurtoret', 'perdoruesit', 'harta']) {
      await p.click('#opsSkeda [data-faqe="' + f + '"]'); await p.waitForTimeout(200);
      for (const x of await p.$$eval('#opsMesLista:not([hidden]) .ops-pj', l => l.map(e => e.getAttribute('data-pjesa'))).then(l => l.length ? l : [''])) {
        if (x) { await p.click('[data-pjesa="' + x + '"]'); await p.waitForTimeout(80); }
        const m = await R.mat(p), dj = await p.evaluate(() => { const e = document.querySelector('.ops-djathtas'); return e.scrollWidth - e.clientWidth; });
        if (m.anash > 0 || dj > 0 || m.keq.length) keq.push([f, x, dj, m.keq]);
      }
    }
    ok(!keq.length, '1. ' + M + ': krejt pjesët brenda ekranit', keq.length ? keq : undefined);
    if (M === '1920x940') {
      await p.keyboard.press('Escape'); await p.click('#btnOpsione'); // hapje e re: pjesët nisin nga e para
      await p.click('#opsSkeda [data-faqe="pamja"]');
      const duken = () => p.evaluate(() => [...document.querySelectorAll('.opsione-faqe.aktiv [data-p]')].filter(e => e.offsetParent).map(e => e.getAttribute('data-p')).filter((x, i, l) => l.indexOf(x) === i).join());
      ok(await duken() === 'tema', '2. Pamja hapet te tema dhe ngjyrat', await duken());
      const pl = () => p.evaluate(() => document.querySelector('.op-r').getBoundingClientRect().height);
      await p.click('[data-pjesa="dendesia"]'); const l1 = await pl(); await p.click('#opsDendesia [data-v="kompakte"]'); await p.waitForTimeout(350); const l2 = await pl();
      ok(await duken() === 'dendesia' && l2 < l1 - 8 && /Kompakte/.test(await p.textContent('[data-pjesa="dendesia"]')), '3. dendësia: parapamja dhe vlera te lista ndryshojnë menjëherë', [l1, l2]);
      await p.focus('[data-pjesa="dendesia"]'); await p.keyboard.press('ArrowUp');
      ok(await duken() === 'tema' && await p.evaluate(() => document.activeElement.getAttribute('data-pjesa')) === 'tema', '2. shigjeta lart: te tema, fokusi e ndjek');
      await p.click('#opsTema [data-v="dark"]'); await p.waitForTimeout(150);
      ok(/E errët/.test(await p.textContent('[data-pjesa="tema"]')) && await p.evaluate(() => getComputedStyle(document.querySelector('.op-an')).backgroundColor === getComputedStyle(document.querySelector('aside.anesore')).backgroundColor), '3. tema: parapamja me ngjyrat e vërteta');
      await p.click('#opsSkeda [data-faqe="perdoruesit"]'); await p.waitForTimeout(300);
      ok(await p.textContent('#pdTitulli') === 'besa' && await p.textContent('.pd-rresht.aktiv .pd-emri') === 'besa', '4. zgjidhet vetë ai pa u kontrolluar', await p.textContent('#pdTitulli'));
      await p.click('.pd-rresht[data-uid="u2"]'); await p.waitForTimeout(200);
      ok(await p.textContent('#pdTitulli') === 'blerta' && await p.isVisible('.pd-rresht[data-uid="u1"]'), '4. klikimi ndërron detajet, lista mbetet');
      await p.click('.ops-mbyll'); await p.waitForTimeout(150); ok(!await hapur(p) && /#\/afatet$/.test(p.url()), '5. "Kthehu te Stoku" kthen te faqja e njëjtë', p.url());
      await p.click('#btnOpsione'); await p.keyboard.press('Escape'); await p.waitForTimeout(150); ok(!await hapur(p), '5. Esc');
      await p.click('#btnOpsione'); await p.waitForTimeout(150); await p.goBack(); await p.waitForTimeout(300); ok(!await hapur(p) && /#\/afatet$/.test(p.url()), '5. "Mbrapa" e shfletuesit mbyll Cilësimet, faqja mbetet', p.url());
    }
    ok(!p.__gab.length, M + ': pa gabime JS', p.__gab.length ? p.__gab : undefined); await ctx.close();
  }));
  await b.close(); console.log(g ? '\n' + g + ' GABIME' : '\nKREJT OK'); process.exit(g ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
