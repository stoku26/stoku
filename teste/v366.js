// v366 (pronari, 28.11.2026, foto nga stoku.site në telefon): "ndryshimet qe i kemi bo te appi per playstore si ke bo ne stoku.site"
//  1. Ballina pa "Hape"/"Krejt"; prekja e numrit/muajit hap Afatet me atë filtër
//  2. Cilësimet → Gjuha më vete (jo te Pamja); "Kërko gjithçka" gjen edhe cilësimet (p.sh. "tema", "PDA")
//  3. Cilësimet → Njoftimet → "Llojet e njoftimeve" (7 lloje; ditor e fjalëkalimi s'fiken); zgjedhja te localStorage → ekipa.js "fikur"
const pw = require('./pw.js'); pw.meBallina = true;
const { chromium } = pw;
const fs = require('fs');
const PORTI = process.env.PORTI || '8765';
const RR = __dirname + '/../';
let g = 0; const ok = (k, m, x) => { if (!k) g++; console.log((k ? 'OK    ' : 'GABIM ') + m + (x !== undefined ? '  → ' + JSON.stringify(x) : '')); };
const lx = f => fs.readFileSync(RR + f, 'utf8');
const t = Date.now(), d = n => ((x) => { x = new Date(x); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); })(new Date(t + n * 864e5));
const AFT = [
  { id: 'a1', emri: 'Qumësht Vita 1L', barkodi: '3890001', data: d(-1), sasia: 3, furnizuesi: 'Vita', statusi: 'aktiv', krijuarSe: t, ndryshuarSe: t },
  { id: 'a2', emri: 'Jogurt Abi', barkodi: '3890002', data: d(3), sasia: 5, furnizuesi: 'Abi', statusi: 'aktiv', krijuarSe: t, ndryshuarSe: t },
  { id: 'a3', emri: 'Lëng Frutti', barkodi: '3890003', data: d(60), sasia: 2, furnizuesi: 'Frutti', statusi: 'aktiv', krijuarSe: t, ndryshuarSe: t }
];
(async () => {
  const ek = lx('ekipa.js'), w = lx('worker/stoku-push.js');
  ok(/fikur: llojetFikur\(\)/.test(ek) && /stoku:njoftimet:fikur/.test(ek), '3. ekipa.js: pajisja e push-it me "fikur"');
  ok(/function llojiIFikur/.test(w) && /if \(llojiIFikur\(a, ngarkesa\)\) return 200/.test(w), '3. Worker-i s\'ia dërgon llojet e fikura');
  const b = await chromium.launch();
  const ctx = await b.newContext({ userAgent: 'Mozilla/5.0 (Linux; Android 14) Chrome/140 Mobile', viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await ctx.addInitScript(([a]) => {
    window.__stokuCloud = { authGati: true, perdoruesiAktual: () => ({ uid: 'u1', email: 'agim@stoku-app.local' }), token: async () => 't',
      merr: async () => ({ ok: true, gjendja: null }), bashkoDheRuaj: async fn => ({ ok: true, gjendja: fn(null) }), degjo: () => () => {}, degjoFletet: () => () => {}, dil: async () => {} };
    localStorage.setItem('stoku:pronari-uid', 'u1'); localStorage.setItem('stoku:porta:hyrja', JSON.stringify({ uid: 'u1', emri: 'agim' }));
    localStorage.setItem('stoku:njoftimet:jo-tani', String(Date.now()));
    if (!sessionStorage.getItem('mbushur')) { sessionStorage.setItem('mbushur', '1'); localStorage.setItem('stoku:afatet:v1', JSON.stringify(a)); }
  }, [AFT]);
  const p = await ctx.newPage(); const gab = []; p.on('pageerror', e => gab.push(e.message));
  await p.goto('http://127.0.0.1:' + PORTI + '/index.html'); await p.waitForTimeout(3000);
  // 1. Ballina
  const tx = await p.evaluate(() => document.getElementById('blPjeset').innerText);
  ok(!/\bHape\b|\bKrejt\b/.test(tx), '1. Ballina pa "Hape"/"Krejt"', tx.slice(0, 120));
  const filtri = () => p.evaluate(() => ({ af: document.getElementById('dlgAfatet').classList.contains('hapur'), f: (document.querySelector('[data-f].aktiv') || {}).getAttribute ? document.querySelector('[data-f].aktiv').getAttribute('data-f') : null,
    rr: [...document.querySelectorAll('#afatetLista .sb-row__name, #afatetLista [data-id]')].length }));
  await p.evaluate(() => [...document.querySelectorAll('#blPjeset [data-pjesa="afatet"] .bl-num-prek')][0].click()); await p.waitForTimeout(500);
  let f = await filtri();
  ok(f.af && f.f === 'skaduar', '1. "Të skaduara" hap Afatet me filtrin e skaduarave', f);
  await p.click('#tabBallina'); await p.waitForTimeout(400);
  await p.evaluate(() => [...document.querySelectorAll('#blPjeset [data-pjesa="afatet"] .bl-num-prek')][1].click()); await p.waitForTimeout(500);
  f = await filtri();
  ok(f.af && f.f === 'afer', '1. "Skadojnë së shpejti" → filtri "afer"', f);
  await p.click('#tabBallina'); await p.waitForTimeout(400);
  await p.evaluate(() => document.querySelector('#blPjeset [data-pjesa="afatet"]').click()); await p.waitForTimeout(500);
  f = await filtri();
  ok(f.af && f.f === 'aktive', '1. karta "Afatet" → të gjitha (jo filtri i mbetur)', f);
  // 2. Gjuha + kërkimi
  await p.click('#tabBallina'); await p.waitForTimeout(400);
  ok(await p.evaluate(() => document.getElementById('blKerko').placeholder === 'Kërko gjithçka'), '2. "Kërko gjithçka"');
  const kerko = async q => { await p.fill('#blKerko', q); await p.waitForTimeout(250); return p.evaluate(() => [...document.querySelectorAll('#blRezultatet .bl-grupi')].map(x => x.getAttribute('data-grupi') + ':' + [...x.querySelectorAll('.bl-rez b')].map(b => b.textContent).join('|'))); };
  ok((await kerko('tema')).some(x => /^Cilësimet:Tema/.test(x)), '2. "tema" gjen cilësimin', await kerko('tema'));
  ok((await kerko('pda')).some(x => /^Cilësimet:PDA/.test(x)), '2. "pda" gjen cilësimin', await kerko('pda'));
  ok((await kerko('gjuh')).some(x => /^Cilësimet:Gjuha/.test(x)), '2. "gjuh" gjen Gjuhën', await kerko('gjuh'));
  await p.fill('#blKerko', '');
  const gjuha = await p.evaluate(() => ({ rresht: !!document.getElementById('tabGjuha'), neFaqe: !!document.querySelector('.opsione-faqe[data-faqe="gjuha"] #segGjuha'), nePamje: !!document.querySelector('.opsione-faqe[data-faqe="pamja"] #segGjuha') }));
  ok(gjuha.rresht && gjuha.neFaqe && !gjuha.nePamje, '2. Gjuha rresht më vete, jo te Pamja', gjuha);
  // 3. Llojet e njoftimeve
  await p.evaluate(() => document.getElementById('btnOpsione').click()); await p.waitForTimeout(400);
  await p.evaluate(() => document.getElementById('tabNjoftimet').click()); await p.waitForTimeout(400);
  const ll = await p.evaluate(() => [...document.querySelectorAll('#njLlojet input[type=checkbox]')].map(i => i.id.replace('njLl_', '') + (i.checked ? '+' : '-') + (i.disabled ? 'D' : '')));
  ok(ll.join() === 'ditor+D,kerkesa+,heqje+,afate+,admini+,grupi+', '3. 6 llojet (v377: pa kodin e fjalëkalimit); ditor s\'fiket', ll);
  await p.evaluate(() => document.getElementById('njLl_heqje').click()); await p.waitForTimeout(200);
  ok(await p.evaluate(() => localStorage.getItem('stoku:njoftimet:fikur')) === '["heqje"]', '3. fikja ruhet ("heqje")', await p.evaluate(() => localStorage.getItem('stoku:njoftimet:fikur')));
  await p.screenshot({ path: __dirname + '/v366-njoftimet.png' });
  ok(!gab.length, 'pa gabime JS', gab);
  await b.close();
  const v = +/stoku-v(\d+)/.exec(lx('sw.js'))[1];
  ok(v >= 366 && +/v: (\d+)/.exec(lx('versioni.js'))[1] === v && /\{ v: 366, versioni: '1\.77\.0'/.test(lx('teRejat.js')), '4. versioni 366', v);
  console.log(g ? 'GABIME: ' + g : 'KREJT OK');
  process.exit(g ? 1 : 0);
})();
