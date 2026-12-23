// v375 (pronari zgjodhi idenë 9; ideja 8 e v372 u hoq): Cilësimet e PC-së = dritare pothuaj sa ekrani, kartat krah për krah.
//  1. pothuaj sa ekrani, asgjë anash jashtë; 2. Pamja: kartat krah për krah, ngjyrat në një rresht; 3. zgjedhjet zbatohen menjëherë;
//  4. përdoruesit: i pari i zgjedhur vetë, klikimi ndërron detajet, lista mbetet; 5. X, Esc, klikimi jashtë dhe "Mbrapa" e mbyllin.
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
    ok(r[0] >= 8 && r[1] >= 8 && Math.abs(r[0] + r[2] - w) <= 2 && Math.abs(r[1] + r[3] - h) <= 2 && (r[2] - r[0]) / w > .75 && (r[3] - r[1]) / h > .85, '1. ' + M + ': dritare në mes, pothuaj sa ekrani', r);
    const keq = [];
    for (const f of ['pamja', 'stoku', 'llogaria', 'shkurtoret', 'perdoruesit', 'harta']) {
      await p.click('#opsSkeda [data-faqe="' + f + '"]'); await p.waitForTimeout(200);
      const m = await R.mat(p), dj = await p.evaluate(() => { const e = document.querySelector('.ops-djathtas'); return e.scrollWidth - e.clientWidth; });
      if (m.anash > 0 || dj > 0 || m.keq.length) keq.push([f, dj, m.keq]);
    }
    ok(!keq.length, '1. ' + M + ': krejt faqet brenda dritares', keq.length ? keq : undefined);
    if (M === '1920x940') {
      await p.click('#opsSkeda [data-faqe="pamja"]'); await p.click('#opsTema [data-v="dark"]'); await p.waitForTimeout(150);
      const v = await p.evaluate(() => { const q = s => document.querySelector(s).closest('.ops-karta').getBoundingClientRect(), t = q('#opsTema'), d = q('#opsDendesia'), a = q('#opsMadhesia'), g = q('#opsGjuha');
        const rr = [...document.querySelectorAll('#opsNgjyrat .tm-karta')].map(e => e.getBoundingClientRect()), e = document.querySelector('.ops-djathtas');
        return { krah: t.top === d.top && a.top === g.top && d.left > t.right && g.left > a.right && a.top > t.bottom, ngj: rr.length, rresht: rr.every(x => x.top === rr[0].top && Math.round(x.width) === Math.round(x.height)), poshte: e.scrollHeight - e.clientHeight, mes: document.getElementById('opsMes').hidden }; });
      ok(v.krah && v.ngj === 10 && v.rresht && v.poshte <= 0 && v.mes, '2. Pamja: tema | dendësia, shkronjat | gjuha, 10 ngjyra në një rresht, pa rrëshqitje', v);
      await p.click('#opsDendesia [data-v="kompakte"]'); await p.click('#opsTema [data-v="dark"]'); await p.waitForTimeout(150); await p.click('#opsNgjyrat .tm-karta[data-n="3"]'); await p.waitForTimeout(150);
      ok(await p.evaluate(() => document.documentElement.getAttribute('data-tema') === 'dark' && document.querySelector('#opsNgjyrat .tm-karta[data-n="3"]').getAttribute('aria-pressed') === 'true' && document.querySelector('#opsDendesia [data-v="kompakte"]').classList.contains('aktiv')), '3. tema, ngjyra dhe dendësia zbatohen menjëherë');
      await p.click('#opsSkeda [data-faqe="stoku"]'); await p.waitForTimeout(200);
      ok(await p.evaluate(() => { const a = document.getElementById('opsFurnSeksion').getBoundingClientRect(), b = document.getElementById('opsKujSeksion').getBoundingClientRect(); return a.top === b.top && b.left > a.right; }), '2. Malli: Furnizuesit | Produktet krah për krah');
      await p.click('#opsSkeda [data-faqe="perdoruesit"]'); await p.waitForTimeout(300);
      ok(await p.textContent('#pdTitulli') === 'besa' && await p.textContent('.pd-rresht.aktiv .pd-emri') === 'besa', '4. zgjidhet vetë ai pa u kontrolluar', await p.textContent('#pdTitulli'));
      await p.focus('.pd-rresht.aktiv'); await p.keyboard.press('ArrowDown'); await p.waitForTimeout(150);
      ok(await p.evaluate(() => document.activeElement.matches('.pd-rresht.aktiv') && document.querySelector('.pd-rresht.aktiv .pd-emri').textContent !== 'besa'), '4. shigjeta poshtë: përdoruesi tjetër, fokusi e ndjek');
      await p.click('.pd-rresht[data-uid="u2"]'); await p.waitForTimeout(200);
      ok(await p.textContent('#pdTitulli') === 'blerta' && await p.isVisible('.pd-rresht[data-uid="u1"]'), '4. klikimi ndërron detajet, lista mbetet');
      await p.click('.ops-mbyll'); await p.waitForTimeout(150); ok(!await hapur(p) && /#\/afatet$/.test(p.url()), '5. X-i kthen te faqja e njëjtë', p.url());
      await p.click('#btnOpsione'); await p.keyboard.press('Escape'); await p.waitForTimeout(150); ok(!await hapur(p), '5. Esc');
      await p.click('#btnOpsione'); await p.waitForTimeout(150); await p.mouse.click(8, 8); await p.waitForTimeout(150); ok(!await hapur(p), '5. klikimi jashtë dritares');
      await p.click('#btnOpsione'); await p.waitForTimeout(150); await p.goBack(); await p.waitForTimeout(300); ok(!await hapur(p) && /#\/afatet$/.test(p.url()), '5. "Mbrapa" e shfletuesit mbyll Cilësimet, faqja mbetet', p.url());
    }
    ok(!p.__gab.length, M + ': pa gabime JS', p.__gab.length ? p.__gab : undefined); await ctx.close();
  }));
  await b.close(); console.log(g ? '\n' + g + ' GABIME' : '\nKREJT OK'); process.exit(g ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
