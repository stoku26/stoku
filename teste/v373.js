// v373 (pronari: "Ato nuk duhet me pa perdoruesit tjer perveq meje si administrator qe duna mi kontrollu"): produktet dhe furnizuesit që
// presin kontrollin i sheh VETËM administratori: rreshtat te Cilësimet → Malli, faqet e tyre, statusi te menyja dhe kërkimi i Ballinës
// (telefoni), pjesët te Cilësimet → Malli (kompjuteri). Kolegu, vizitori dhe llogaria e re s'i shohin; te asnjëri s'humb asgjë.
const { chromium } = require('./pw.js');
const src = require('fs').readFileSync(__dirname + '/audit.js', 'utf8');
const MOCK = eval('(' + src.match(/const MOCK = (\(\) => \{[\s\S]*?\n\};)/)[1].slice(0, -1) + ')');
let g = 0; const ok = (k, m, x) => { if (!k) g++; console.log((k ? 'OK    ' : 'GABIM ') + m + (x !== undefined ? '  → ' + JSON.stringify(x) : '')); };
const t = Date.now(), ADM = 'mendurberisha', RI = /Biskota|Çokollatë|Devoli|Produktet e reja|Furnizuesit e rinj|kontrollin|për kontroll/;
const KUJ = { 'furnizuesi Laberion': { e: 'Laberion', f: '', k: 1, s: 1 }, '3900001': { e: 'Coca-Cola 1.25 L', f: 'Laberion', k: t - 9000, m: 1, s: 1, n: ADM },
  '5550005': { e: 'Biskota plazma', f: 'Devoli', k: t - 1000, n: 'agim' }, '5550006': { e: 'Çokollatë', f: 'Laberion', k: t - 900, n: 'pda34' } };
const err = [];
async function faqe(b, emri, pc) {
  const ctx = await b.newContext(pc ? { viewport: { width: 1366, height: 768 }, serviceWorkers: 'block' }
    : { userAgent: 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/140 Mobile Safari/537.36', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  await ctx.route(u => !u.href.startsWith('http://127.0.0.1'), r => r.abort());
  await ctx.addInitScript(MOCK);
  await ctx.addInitScript(([emri, KUJ, ADM]) => {
    window.__stokuCloud.perdoruesiAktual = () => ({ uid: 'u1', email: window.__emriTani || emri + '@stoku-app.local' }); if (emri === ADM) window.__stokuProve = { adminUid: 'u1' };
    if (sessionStorage.getItem('s')) return; sessionStorage.setItem('s', '1');
    localStorage.setItem('stoku:porta:hyrja', JSON.stringify({ uid: 'u1', emri })); localStorage.setItem('stoku:kujtesa:v1', JSON.stringify(KUJ)); localStorage.setItem('stoku:kujtesa:kontrolli-v238', '1');
  }, [emri, KUJ, ADM]);
  const p = await ctx.newPage(); p.on('pageerror', e => err.push(e.message)); p.on('dialog', d => d.accept());
  await p.goto('http://127.0.0.1:8765/' + (pc ? 'pc.html' : '')); await p.waitForTimeout(1500); return { p, ctx };
}
const duket = p => p.evaluate(() => { const d = document.getElementById('dlgOpsione'); return d.innerText.replace(/\s+/g, ' '); });
(async () => {
  const b = await chromium.launch();
  for (const emri of ['pda34', ADM]) {
    const admin = emri === ADM, T = admin ? 'administratori' : 'kolegu';
    // ---------- Telefoni ----------
    let { p, ctx } = await faqe(b, emri, false);
    await p.click('#btnOpsione'); await p.waitForTimeout(300);
    ok(/për kontroll/.test(await p.textContent('#tabListaStatus')) === admin, 'tel ' + T + ': statusi i "Malli" te menyja', await p.textContent('#tabListaStatus'));
    await p.click('#tabLista'); await p.waitForTimeout(300);
    ok(await p.isVisible('#stPritje') === admin && await p.isVisible('#stFurnPritje') === admin && await p.isVisible('#stProduktet') && await p.isVisible('#stFurnizuesit'), 'tel ' + T + ': rreshtat "të reja" ' + (admin ? 'dalin' : 's\'dalin'));
    if (!admin) {
      ok(!RI.test(await duket(p)), 'tel kolegu: asnjë emër në pritje te faqja', (await duket(p)).match(RI));
      for (const f of ['pritje', 'furnPritje']) { // edhe nëse rreshti preket me forcë (p.sh. faqe e mbetur e hapur): kthehet te Malli
        await p.evaluate(f => document.querySelector('#stokuHyrjet [data-nenfaqe="' + f + '"]').click(), f); await p.waitForTimeout(200);
        ok(await p.textContent('#opsioneTitulli') === 'Malli' && !RI.test(await duket(p)), 'tel kolegu: faqja "' + f + '" s\'hapet', await p.textContent('#opsioneTitulli'));
      }
      await p.click('#stProduktet'); await p.waitForTimeout(250);
      ok(/Coca-Cola/.test(await p.textContent('#kujtesaLista')) && !/Biskota|Çokollatë/.test(await p.evaluate(() => document.getElementById('dlgOpsione').textContent)), 'tel kolegu: te Produktet vetëm të kontrolluarat, as të fshehura në faqe');
      await p.click('#opsPrapa'); await p.waitForTimeout(150); await p.click('#stFurnizuesit'); await p.waitForTimeout(250);
      ok(/Laberion/.test(await p.textContent('#furnLista')) && !/Devoli/.test(await p.evaluate(() => document.getElementById('dlgOpsione').textContent)), 'tel kolegu: te Furnizuesit pa "Devoli"');
    } else {
      await p.click('#stPritje'); await p.waitForTimeout(250);
      ok(await p.textContent('#opsioneTitulli') === 'Produktet e reja' && /Biskota plazma/.test(await p.textContent('#kujPritjeLista')) && /Çokollatë/.test(await p.textContent('#kujPritjeLista')), 'tel administratori: "Produktet e reja" hapet me të dyja');
      // Llogari tjetër ndërsa faqja është e hapur: kthehet te Malli, asgjë në pritje s'mbetet në ekran
      await p.evaluate(() => { window.__stokuProve = { adminUid: 'tjeter' }; window.dispatchEvent(new Event('stoku-auth-ndryshoi')); }); await p.waitForTimeout(300);
      ok(await p.textContent('#opsioneTitulli') === 'Malli' && !(await p.isVisible('#stPritje')) && !/Biskota/.test(await p.textContent('#kujPritjeLista')), 'tel: kur llogaria s\'është më administratori, faqja mbyllet');
    }
    await ctx.close();
    // Kërkimi i Ballinës: "Produktet e reja" vetëm te administratori
    ({ p, ctx } = await faqe(b, emri, false));
    const rez = await p.evaluate(async () => {
      const k = document.getElementById('blKerko'); const d = [];
      for (const q of ['Produktet e reja', 'Furnizuesit e rinj', 'Furnizuesit']) { k.value = q; k.dispatchEvent(new Event('input')); await new Promise(r => setTimeout(r, 250)); d.push([...document.querySelectorAll('#blRezultatet .bl-rez b')].map(e => e.textContent)); }
      return d;
    });
    ok(rez[0].includes('Produktet e reja') === admin && rez[1].includes('Furnizuesit e rinj') === admin && rez[2].includes('Furnizuesit'), 'tel ' + T + ': kërkimi i Ballinës', rez);
    // Asgjë s'humb: kujtesa e pajisjes i ka ende (emri plotësohet kur skanohet)
    const k = await p.evaluate(() => JSON.parse(localStorage.getItem('stoku:kujtesa:v1')));
    ok(k['5550005'] && !k['5550005'].x && k['5550006'] && !k['5550006'].x && (await p.evaluate(() => window.StokuAfatet && !!document.getElementById('dlgOpsione'))), 'tel ' + T + ': produktet në pritje mbeten të ruajtura');
    await ctx.close();
    // ---------- Kompjuteri ----------
    ({ p, ctx } = await faqe(b, emri, true));
    await p.click('#btnOpsione'); await p.waitForTimeout(300); await p.click('#opsSkeda [data-faqe="stoku"]'); await p.waitForTimeout(300);
    const pj = await p.$$eval('#opsMesLista .ops-pj', l => l.map(e => e.getAttribute('data-pjesa')));
    ok(pj.includes('produktet-reja') === admin && pj.includes('furnizuesit-rinj') === admin && pj.includes('produktet') && pj.includes('furnizuesit'), 'PC ' + T + ': pjesët te Malli', pj);
    await require('./pw.js').opsKrejt(p); await p.waitForTimeout(150);
    const tx = await p.evaluate(() => document.getElementById('dlgOpsione').textContent);
    ok(/Biskota plazma/.test(tx) === admin && /Devoli/.test(tx) === admin && await p.isVisible('#opsKujPritjeSeksion') === admin && await p.isVisible('#opsFurnPritjeSeksion') === admin && /Coca-Cola/.test(tx), 'PC ' + T + ': emrat në pritje ' + (admin ? 'dalin' : 's\'dalin askund'));
    ok(/për kontroll/.test(await p.textContent('#opsStokuNen')) === admin, 'PC ' + T + ': statusi i kategorisë "Malli"', await p.textContent('#opsStokuNen'));
    await ctx.close();
  }
  ok(!err.length, 'pa gabime në faqe', err.length ? err : undefined);
  await b.close(); console.log(g ? '\n' + g + ' GABIME' : '\nKREJT OK'); process.exit(g ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
