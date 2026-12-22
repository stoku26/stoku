// Pamjet e faqes së kompjuterit në çdo rezolucion (4K → laptop i vogël) + matjet e tejkalimit. Ndihmës, jo test:
//   DALJA=/tmp/r FAQET=ballina,afatet MADHESITE=3840x2160,1366x768 node teste/rezolucionet-pamje.js
const { chromium } = require('./pw.js');
const { krijoFirestore } = require('./fs-server.js');
const E_PLOTE = ['3840x2160', '3440x1440', '2560x1440', '1920x1080', '1600x900', '1440x900', '1366x768', '1280x720', '1024x768'];
const FAQET = { ballina: '#/ballina', malli: '#/malli', produktet: '#/te-gjitha', folderi: '#/f/pije', afatet: '#/afatet', pulti: '#/grupi', grafatet: '#/grupi/afatet', aktiviteti: '#/grupi/aktiviteti',
  kalendari: '#/grupi/kalendari', koleget: '#/grupi/koleget', statistika: '#/grupi/statistika' };
const DRITARET = { cilesimet: ['#/malli', async p => p.click('#btnOpsione')], afatiri: ['#/afatet', async p => p.click('#afBtnShto')] };
function dyqani(F, tani) {
  const dita = n => { const x = new Date(tani + n * 864e5); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  const emrat = ['Kos Vita 500g', 'Qumësht i freskët Vita 3.5% yndyrë 1L', 'Djathë i bardhë Sharri 400g', 'Bukë e zezë me fara luledielli 500g', 'Coca Cola 0.5L', 'Ujë Rugove 1.5L', 'Lëng portokalli Frutex 100% 1L', 'Miell Tip 500 1kg', 'Sallam Pik 400g', 'Jogurt frutash dredhëz 150g', 'Birra Peja 0.5L', 'Çokollatë Milka me lajthi 100g', 'Vaj luledielli 1L', 'Makarona Barilla Spaghetti nr. 5 500g'];
  const furn = ['Vita', 'Sharri', 'Frutex', 'Elkos Group', 'Bylmeti'], fo = ['pije', 'bulmet', 'ushqimore'];
  F.S.docs.set('grupet/ekipa', { emri: 'Viva Fresh Prishtinë', pronarUid: 'u1', pronarEmri: 'agim', krijuarSe: tani });
  ['u1:agim:pronar', 'u2:blerta:anetar', 'u3:drini:anetar', 'u4:besa:anetar'].forEach((x, k) => { const [u, e, r] = x.split(':');
    F.S.docs.set('grupet/ekipa/anetaret/' + u, { emri: e, roli: r, hyriSe: tani - 9e8 }); F.S.docs.set('perdoruesit/' + u, { perdoruesi: e, emri: e, kycurSe: tani, grupi: 'ekipa' });
    const afatet = Array.from({ length: 34 }, (_, i) => ({ id: u + 'a' + i, barkodi: '3890010' + (1000 + i), emri: emrat[(i + k * 3) % emrat.length], data: dita(i * 4 - 9 + k), sasia: (i * 7) % 23 + 1, furnizuesi: furn[i % 5], statusi: 'aktiv', ndryshuarSe: tani - i * 6e5, krijuarSe: tani - i * 36e5 }));
    F.S.docs.set('dyqane/' + u, { app: 'stoku', version: 3, foldera: [{ id: 'pije', emri: 'Pije' }, { id: 'bulmet', emri: 'Bulmet' }, { id: 'ushqimore', emri: 'Ushqimore' }, { id: 'higjiene', emri: 'Higjienë dhe pastrim' }],
      produktet: Array.from({ length: 90 }, (_, i) => ({ kategoriaId: fo[i % 3], barkodi: '3890010' + (1000 + i), emri: emrat[i % emrat.length] + (i > 13 ? ' ' + i : ''), sasia: (i * 7) % 60, prekurSe: tani - i * 9e5 })), afatet, fshira: {} });
    F.S.docs.set('grupet/ekipa/permbledhjet/' + u, {}); F.S.docs.delete('grupet/ekipa/permbledhjet/' + u); });
  for (let i = 0; i < 16; i++) F.S.docs.set('grupet/ekipa/feed/n' + i, { lloji: ['afate-te-reja', 'hequr', 'lajmeruar'][i % 3], uid: 'u' + (i % 4 + 1), emri: ['agim', 'blerta', 'drini', 'besa'][i % 4], koha: tani - i * 7e6, n: 1, produkti: emrat[i % 14], barkodi: '38', pronariUid: 'u1', pronariEmri: 'agim', furnizuesi: 'Vita', data: dita(-2), sasia: 3, ids: ['x'], artikujt: [{ id: 'x', emri: emrat[i % 14] }] });
}
async function hap(b, F, w, h, ops) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' });
  await ctx.route(u => !u.href.startsWith('http://127.0.0.1'), r => r.abort());
  if (ops) await ctx.addInitScript(o => { try { localStorage.setItem('stoku:pc:opsione:v1', JSON.stringify(o)); } catch (e) { /* ok */ } }, ops);
  await F.lidh(ctx, 'u1', 'agim@stoku-app.local', 'pc');
  const p = await ctx.newPage(); p.__gab = []; p.on('pageerror', e => p.__gab.push(e.message));
  await p.goto('http://127.0.0.1:8765/pc.html#/ballina'); await p.waitForTimeout(2500);
  return { ctx, p };
}
// Çka del jashtë: rrëshqitja anash e faqes, dhe elementet e dukshme jashtë ekranit ose që e tejkalojnë kutinë (teksti i prerë pa "…")
const mat = p => p.evaluate(() => {
  const r = { anash: 0, keq: [] }, m = document.getElementById('kryesore'), vw = innerWidth, vh = innerHeight;
  r.anash = Math.max(m.scrollWidth - m.clientWidth, document.documentElement.scrollWidth - vw);
  document.querySelectorAll('.trupi *, .mbulese.hapur *').forEach(e => {
    const b = e.getBoundingClientRect(); if (!b.width || !b.height || e.closest('svg')) return; const cs = getComputedStyle(e);
    if (cs.visibility === 'hidden' || cs.opacity === '0') return;
    if (b.right > vw + 1 || b.left < -1) r.keq.push('jashtë ' + (e.id || e.className) + ' ' + Math.round(b.right));
    else if (e.scrollWidth > e.clientWidth + 1 && cs.overflowX === 'hidden' && cs.textOverflow !== 'ellipsis' && e.childElementCount === 0) r.keq.push('prerë ' + (e.id || e.className) + ' "' + e.textContent.slice(0, 30) + '"');
    if (/BUTTON|H1|TH/.test(e.tagName) && e.scrollWidth > e.clientWidth + 2 && cs.textOverflow !== 'ellipsis' && cs.overflowX === 'visible') r.keq.push('del nga kutia ' + (e.id || e.className || e.tagName) + ' "' + e.textContent.trim().slice(0, 30) + '"');
  });
  r.keq = r.keq.slice(0, 8); return r;
});
module.exports = { E_PLOTE, FAQET, DRITARET, dyqani, hap, mat };
if (require.main === module) (async () => {
  const D = process.env.DALJA || '.', F = krijoFirestore({ rregullat: 'reja' }), tani = Date.now(); dyqani(F, tani);
  const lista = (process.env.FAQET || Object.keys(FAQET).concat(Object.keys(DRITARET)).join()).split(','), mad = (process.env.MADHESITE || E_PLOTE.join()).split(',');
  const b = await chromium.launch();
  for (const u of ['u2', 'u3']) { const c = await b.newContext({ viewport: { width: 1300, height: 800 }, serviceWorkers: 'block' }); await c.route(x => !x.href.startsWith('http://127.0.0.1'), r => r.abort()); await F.lidh(c, u, (u === 'u2' ? 'blerta' : 'drini') + '@stoku-app.local', 'pc'); const p = await c.newPage(); await p.goto('http://127.0.0.1:8765/pc.html'); await p.waitForTimeout(3500); }
  await Promise.all([0, 1, 2].map(async k => { for (let i = k; i < mad.length; i += 3) {
    const [w, h] = mad[i].split('x').map(Number), { ctx, p } = await hap(b, F, w, h, process.env.OPS ? JSON.parse(process.env.OPS) : null);
    for (const f of lista) {
      await p.evaluate(x => { location.hash = x; }, FAQET[f] || DRITARET[f][0]); await p.waitForTimeout(450);
      if (DRITARET[f]) { await DRITARET[f][1](p).catch(e => console.log('S\'u hap ' + f + ': ' + e.message.slice(0, 80))); await p.waitForTimeout(450); }
      const m = await mat(p); await p.screenshot({ path: D + '/' + f + '-' + mad[i] + '.png' });
      if (m.anash > 0 || m.keq.length) console.log(mad[i], f, 'anash=' + m.anash, m.keq.join(' | '));
      if (DRITARET[f]) { await p.keyboard.press('Escape'); await p.waitForTimeout(200); }
    }
    if (p.__gab.length) console.log(mad[i], 'GABIME JS', p.__gab.slice(0, 3)); await ctx.close();
  } }));
  await b.close(); console.log('FUND');
})().catch(e => { console.error(e); process.exit(1); });
