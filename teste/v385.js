// v385 (Android Hyrja 143): rrëzimi i 1.0.76 te "Afat i ri" (pronari, foto): viti 100..999 me 4 shifra ("31-12-0202") pranohej si datë, por
// ditetDeri kthente null. Asnjë datë e pranuar s'guxon të jetë pa ditë; arsyeja del te fusha.
const fs = require('fs'), path = require('path');
const RR = process.env.STOKU_DIR || path.resolve(__dirname, '..');
const A = require(RR + '/afatet.js');
const { chromium } = require('./pw.js');
let g = 0; const ok = (k, m, x) => { if (!k) g++; console.log((k ? 'OK    ' : 'GABIM ') + m + (x !== undefined ? '  → ' + JSON.stringify(x) : '')); };
const VITI = 'Viti shkruhet me 2 shifra (26) ose me 4 (2026).';
const keq = [];
for (let v = 0; v <= 9999; v++) { const y = String(v).padStart(4, '0');
  for (const t of ['31-12-' + y, y + '-01-15', '05/' + y, '5 maj ' + y, 'maj ' + y, '0102' + y]) { const i = A.lexoDaten(t); if (i !== null && A.ditetDeri(i) === null) keq.push(t); } }
ok(!keq.length, '1. çdo datë e pranuar i ka ditët (viti 0..9999, 6 formate)', keq.slice(0, 5));
for (const [t, e] of [['31-12-0202', VITI], ['15.03.0999', VITI], ['31-12-2026', ''], ['31-12-26', ''], ['31-12-0026', '']]) ok(A.gabimiIDates(t) === e, '2. arsyeja: ' + t, A.gabimiIDates(t));
const ae = fs.readFileSync(RR + '/vendas/app/src/main/java/site/stoku/vendas/ui/AfatetEkrani.kt', 'utf8');
ok(!/ditetDeri\([^)]*\)!!/.test(ae), '3. Android: pa "!!" te ditët');
(async () => {
  const b = await chromium.launch();
  for (const [emri, html, id] of [['tel', 'index.html', 'afatData'], ['pc', 'pc.html', 'afdData']]) {
    const p = await b.newPage(); await p.goto('about:blank');
    await p.addScriptTag({ path: RR + '/afatet.js' });
    ok(await p.evaluate(() => { const A = window.StokuAfatet || window.Afatet || window.AF; return !A || A.lexoDatenEFushes('31-12-0202') === null; }), '4. shfletuesi (' + emri + '): 31-12-0202 s\'pranohet');
    ok(fs.readFileSync(RR + '/' + html, 'utf8').includes('id="' + id + '"'), '4. fusha #' + id);
    await p.close();
  }
  await b.close(); console.log(g ? 'gabime ' + g : 'KREJT OK'); process.exit(g ? 1 : 0);
})();
