// v383 (pronari, ideja 1 "Vetëm zbehen", njësoj si Android-i): pa asnjë transform. v379 (pronari, 29.12.2026: "Bone nr7", "ku shkrun afatet mundohu me lon"): te Afatet, kur lista ngjitet, butonat e mëdhenj zhduken në vend dhe
// të vegjlit dalin pranë titullit (ideja 7 "Kthehen si letra"); "Afatet" mbetet i shkruar, filtrat ngjiten sipër. Android: KokaEAfatetTest.
const { chromium } = require('./pw.js');
const PORTI = process.env.PORTI || '8765', D = process.env.DALJA;
let g = 0; const ok = (k, m, x) => { if (!k) g++; console.log((k ? 'OK    ' : 'GABIM ') + m + (x !== undefined ? '  → ' + JSON.stringify(x) : '')); };
const t = Date.now(), d = n => { const x = new Date(t + n * 864e5); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
const afate = n => Array.from({ length: n }, (_, i) => ({ id: 'a' + i, emri: 'Produkti ' + i, barkodi: '38900' + (1000 + i), data: d(i < 3 ? -1 : i * 3), sasia: 3, furnizuesi: i % 2 ? 'Vita' : 'Abi', statusi: 'aktiv', krijuarSe: t, ndryshuarSe: t }));
(async () => {
  const b = await chromium.launch();
  const hap = async (n, w, o = {}) => {
    const c = await b.newContext(Object.assign({ userAgent: 'Mozilla/5.0 (Linux; Android 14) Chrome/140 Mobile', viewport: { width: w, height: 800 }, serviceWorkers: 'block', deviceScaleFactor: D ? 2 : 1 }, o.ctx));
    await c.route(u => !u.href.startsWith('http://127.0.0.1:' + PORTI), r => r.abort()); // pa Firebase-in e vërtetë
    await c.addInitScript(([a, o]) => {
      window.__stokuCloud = { authGati: true, perdoruesiAktual: () => ({ uid: 'u1', email: 'agim@stoku-app.local' }), token: async () => 't',
        merr: async () => ({ ok: true, gjendja: null }), bashkoDheRuaj: async fn => ({ ok: true, gjendja: fn(null) }), degjo: () => () => {}, degjoFletet: () => () => {}, dil: async () => {} };
      localStorage.setItem('stoku:pronari-uid', 'u1'); localStorage.setItem('stoku:porta:hyrja', JSON.stringify({ uid: 'u1', emri: 'agim' }));
      localStorage.setItem('stoku:njoftimet:jo-tani', String(Date.now())); localStorage.setItem('stoku:afatet:v1', JSON.stringify(a));
      if (o.en) localStorage.setItem('stoku:gjuha', 'en');
    }, [afate(n), { en: o.en }]);
    const p = await c.newPage(); p.__g = []; p.on('pageerror', e => p.__g.push(e.message));
    await p.goto('http://127.0.0.1:' + PORTI + '/index.html'); await p.waitForTimeout(2500);
    await p.evaluate(() => document.getElementById('btnAfatet').click()); await p.waitForTimeout(500); return p;
  };
  const gj = p => p.evaluate(() => {
    const $ = i => document.getElementById(i), r = e => { const x = e.getBoundingClientRect(); return [Math.round(x.left), Math.round(x.top), Math.round(x.right), Math.round(x.bottom)]; };
    const duket = e => { const s = getComputedStyle(e); return s.visibility !== 'hidden' && +s.opacity > .98 && e.getClientRects().length > 0; };
    const v = [...document.querySelectorAll('#afVogel button')];
    return { y: $('afTrup').scrollTop, vogel: $('dlgAfatet').classList.contains('vogel'), v: v.filter(duket).map(e => e.dataset.si), vr: v.filter(duket).map(r), gjer: innerWidth,
      medha: duket($('afShto')) && duket(document.querySelector('.sb-action-primary-kuti')), kerko: duket($('afKerko').parentNode), titulli: duket($('afTitulli')) && r($('afTitulli')), teksti: $('afTitulli').textContent,
      filtrat: r($('afKerko').parentNode), pt: parseFloat(getComputedStyle($('afTitulli')).fontSize), trupi: r($('afTrup'))[1], tr: [...document.querySelectorAll('.af-ik')].map(e => +(+getComputedStyle(e).opacity).toFixed(2)) };
  });
  const shko = async (p, y, w = 900) => { await p.evaluate(y => { document.getElementById('afTrup').scrollTop = y; }, y); await p.waitForTimeout(w); };
  const foto = async (p, n) => { if (D) await p.screenshot({ path: D + '/' + n + '.png' }); };
  await Promise.all([
    (async () => {
      const p = await hap(30, 390); let x = await gj(p); const t0 = x.titulli;
      ok(x.medha && x.kerko && !x.v.length && !x.vogel, '1. në fillim: butonat e mëdhenj, pa të vegjlit', x); await foto(p, 'w0');
      await shko(p, 65, 300); x = await gj(p); ok(x.tr.length >= 3 && x.tr[0] > .1 && x.tr[0] < .9 && !x.v.length, '2. ndërsa ngjitet: të mëdhenjtë zbehen në vend, të vegjlit ende jo', x.tr);
      ok(await p.evaluate(() => document.querySelectorAll('.af-ik').length === 3 && [...document.querySelectorAll('.af-ik, #afVogel button')].every(e => getComputedStyle(e).transform === 'none')), '15. asnjë përkulje, si te Android-i'); await foto(p, 'w1');
      await shko(p, 170, 170); await foto(p, 'w2'); await p.waitForTimeout(900); x = await gj(p);
      ok(x.v.join() === 'afImporto,afExcel,afShto,afFotografo' && !x.medha && x.kerko && x.pt === 24, '3. të vegjlit dolën (pa lupë), të mëdhenjtë jo, titulli 24', [x.v, x.pt]); await foto(p, 'w3');
      ok(x.titulli && x.teksti === 'Afatet' && x.titulli[0] === t0[0] && x.titulli[2] < x.vr[0][0], '4. "Afatet" mbetet i shkruar, në vend', x.titulli);
      ok(x.vr.every(r => r[2] <= x.gjer && r[2] - r[0] >= 34), '5. të vegjlit brenda ekranit', x.vr);
      await shko(p, 900); x = await gj(p); ok(x.filtrat[1] >= x.trupi && x.filtrat[1] - x.trupi < 10, '6. kërkimi me filtrin ngjitet sipër', [x.filtrat, x.trupi]); await foto(p, 'w4');
      const an = await p.evaluate(() => { const r = document.querySelector('.af-ngjit').getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), document.getElementById('afTrup').scrollWidth <= document.getElementById('afTrup').clientWidth]; });
      ok(an[0] <= 0 && an[1] >= 390 && an[2], '6b. sfondi i filtrave deri në skaj (kartat s\'dalin anash), pa rrëshqitje anash', an);
      await p.click('#afFiltro'); await p.waitForTimeout(400); await p.click('#afFiltrat [data-f="ok"]'); await p.waitForTimeout(300); await foto(p, 'w5a');
      const n1 = await p.evaluate(() => [document.getElementById('affTrego').textContent, document.querySelector('#afFiltrat .aktiv .n').textContent, document.querySelectorAll('#afMuajt button').length]);
      ok(n1[0] === 'Trego ' + n1[1] + ' afate' && n1[2] > 2, '6c. dritarja: gjendja, muajt, "Trego N afate"', n1);
      await p.click('#affTrego'); await p.waitForTimeout(700); x = await gj(p);
      const pare = await p.evaluate(() => { const k = document.querySelector('#afLista .af-karta').getBoundingClientRect(), f = document.getElementById('afNgjit').getBoundingClientRect(); return Math.round(k.top - f.bottom); });
      ok(x.vogel && pare >= 0 && pare < 80, '7. filtri i ri: lista nga i pari, koka mbetet e vogël', pare); await foto(p, 'w5');
      await p.click('#afVogel [data-si="afExcel"]'); ok(await p.evaluate(() => document.getElementById('dlgAfEksporto').classList.contains('hapur')), '8. Eksporto i vogël hap dritaren'); await p.click('#aeAnulo');
      await p.click('#afVogel [data-si="afImporto"]'); ok(await p.evaluate(() => document.getElementById('dlgAfImport').classList.contains('hapur')), '8. Importo i vogël hap dritaren');
      await p.evaluate(() => document.getElementById('dlgAfImport').classList.remove('hapur'));
      const [fc] = await Promise.all([p.waitForEvent('filechooser', { timeout: 3000 }).catch(() => null), p.click('#afVogel [data-si="afFotografo"]')]); ok(!!fc, '8. kamera e vogël hap foton');
      await p.fill('#afKerko', 'Produkti 29'); await p.waitForTimeout(500); x = await gj(p); await foto(p, 'w5b');
      const k1 = await p.evaluate(() => [document.querySelectorAll('#afLista .af-karta').length, document.activeElement.id]);
      ok(x.vogel && x.v.length === 4 && k1[0] === 1 && k1[1] === 'afKerko' && x.filtrat[1] - x.trupi < 10, '9. kërkimi me 1 rezultat: koka mbetet e vogël, fusha në vend', [k1, x.filtrat]);
      await p.fill('#afKerko', ''); await p.evaluate(() => document.activeElement.blur());
      await p.click('#afZgjedhurit button'); await p.waitForTimeout(300);
      ok(await p.evaluate(() => document.getElementById('afZgjedhurit').hidden && !document.getElementById('afFiltro').classList.contains('aktiv')), '9b. × e heq filtrin');
      await p.click('#afFiltro'); await p.click('#afMuajt button:nth-child(3)'); await p.click('#afFiltrat [data-f="hequr"]'); await p.waitForTimeout(200);
      const z = await p.evaluate(() => [document.querySelectorAll('#afZgjedhurit button').length, document.getElementById('affTrego').textContent]); await foto(p, 'w5c');
      ok(z[0] === 2 && z[1] === 'Trego 0 afate', '9c. dy filtra njëherësh', z);
      await p.goBack().catch(() => 0); await p.waitForTimeout(400);
      ok(await p.evaluate(() => !document.getElementById('dlgAfFiltro').classList.contains('hapur') && document.getElementById('dlgAfatet').classList.contains('hapur')), '9d. "mbrapa" mbyll vetëm dritaren e filtrit');
      while (await p.locator('#afZgjedhurit button').count()) await p.locator('#afZgjedhurit button').first().click();
      await shko(p, 500);
      await p.evaluate(() => { document.getElementById('dlgAfatet').classList.add('zgjedhje'); }); await p.waitForTimeout(400); x = await gj(p); ok(!x.v.length, '10. gjatë zgjedhjes: pa të vegjlit');
      await p.evaluate(() => { document.getElementById('dlgAfatet').classList.remove('zgjedhje'); }); await shko(p, 0); x = await gj(p); ok(x.medha && x.kerko && !x.tr.length, '11. sipër kthehet krejt si ishte');
      ok(!p.__g.length, 'pa gabime', p.__g);
    })(),
    (async () => { const p = await hap(2, 390); await shko(p, 9999); const x = await gj(p); ok(x.kerko && !x.v.length && !x.tr.length, '12. lista e shkurtër: asgjë s\'zhduket', [x.y, x.tr]); })(),
    (async () => { const p = await hap(30, 320, { en: 1, ctx: { colorScheme: 'dark' } }); await shko(p, 700); const x = await gj(p); await foto(p, 'w6');
      ok(x.teksti === 'Expiry dates' && x.v.length === 4 && x.titulli[2] <= x.vr[0][0] && x.vr.every(r => r[2] <= 320), '13. anglisht në 320 px: hyjnë krejt', [x.titulli, x.vr]); })(),
    (async () => { const p = await hap(30, 390, { ctx: { reducedMotion: 'reduce' } }); await shko(p, 400); const x = await gj(p); ok(x.v.length === 4, '14. "pa lëvizje": dalin'); })()
  ]);
  await b.close(); console.log(g ? '\n' + g + ' GABIME' : '\nKREJT OK'); process.exit(g ? 1 : 0);
})();
