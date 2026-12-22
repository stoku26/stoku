// v374 (pronari, foto: "E added duli96", "Chrome në Windows", "butonat disconnect so ngjyra mir", butonat te Ballina e PC-së):
//  A. krejt faqet me llogari ADMINISTRATORI (grup, markete, pajisje, përdorues) në anglisht: asnjë fjalë shqip (v355 hyn vetëm si vizitor);
//  B. kontrasti i çdo teksti dhe butoni në krejt temat e ngjyrave; C. Ballina e PC-së pa butonat, "Shkëput" i lexueshëm.
//  DALJA=/dosja → pamjet (TEMA=3 → tema e errët nr. 3); KREJT=1 → lista e plotë.
const pw = require('./pw.js'); pw.meBallina = true;
const { chromium } = pw, { krijoFirestore } = require('./fs-server.js'), R = require('./rezolucionet-pamje.js'), fs = require('fs');
const ADM = 'USfaW6Lbm3dbxEF95aKMKadIaok1', B = 'http://127.0.0.1:8765', D = process.env.DALJA;
let g = 0; const ok = (k, m, x) => { if (!k) g++; console.log((k ? 'OK    ' : 'GABIM ') + m + (x !== undefined ? '  → ' + JSON.stringify(x, null, process.env.KREJT ? 1 : 0) : '')); };
// Fjalët që dalin në tekstet shqip dhe s'dalin në asnjë përkthim anglisht
const en = JSON.parse(fs.readFileSync(__dirname + '/../perkthimi/en.json', 'utf8')), W = /[A-Za-zËÇëç]{2,}/g;
const EN = new Set(), SQ = new Set(); Object.values(en.fjalet).forEach(v => (v.match(W) || []).forEach(x => EN.add(x.toLowerCase())));
Object.keys(en.fjalet).forEach(v => (v.match(W) || []).forEach(x => { x = x.toLowerCase(); if (!EN.has(x)) SQ.add(x); }));
const EMRA = ['Viva Fresh Prishtinë', 'Higjienë dhe pastrim', 'Pije', 'Bulmet', 'Ushqimore', 'agim', 'blerta', 'drini', 'besa', 'duli96', 'Kosova', 'Shqip', 'Albi Market 34', 'ETC Gjilan', 'Telefoni i Dulit', 'Albi', 'ETC'];

async function hap(b, F, pc, gjuha) {
  const ctx = await b.newContext(pc ? { viewport: { width: 1600, height: 900 }, serviceWorkers: 'block' } : { userAgent: 'Mozilla/5.0 (Linux; Android 14) Chrome/140 Mobile', viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await ctx.route(u => !u.href.startsWith(B), r => r.abort());
  await F.lidh(ctx, ADM, 'duli96@stoku-app.local', pc ? 'pc' : 'tel');
  await ctx.addInitScript(o => { try { localStorage.setItem('stoku:gjuha', o.gjuha); localStorage.setItem('stoku:njoftimet:jo-tani', String(Date.now())); localStorage.setItem('stoku:pajisja:id', 'kjopajisjeprovuese01'); } catch (e) { /* ok */ } }, { gjuha });
  const p = await ctx.newPage(); p.__gab = []; p.on('pageerror', e => p.__gab.push(e.message)); p.on('dialog', d => d.dismiss().catch(() => {}));
  await p.goto(B + (pc ? '/pc.html#/ballina' : '/index.html')); await p.waitForTimeout(4000);
  if (!pc) await p.evaluate(() => document.querySelectorAll('.mbulese.hapur').forEach(x => { if (!x.classList.contains('faqe-e-plote')) x.classList.remove('hapur'); }));
  return { ctx, p };
}
const klik = async (p, s, ms) => { await p.evaluate(x => { const e = document.querySelector(x); if (e) e.click(); }, s); await p.waitForTimeout(ms || 350); };
// Hap çdo faqe me radhë dhe thirr pune(emri) në secilën
async function faqet(p, pc, pune) {
  if (pc) {
    for (const f of Object.keys(R.FAQET)) { await p.evaluate(h => { location.hash = h; }, R.FAQET[f]); await p.waitForTimeout(400); await pune(f); }
    await klik(p, '#btnOpsione');
    for (const f of await p.$$eval('#opsSkeda [data-faqe]', l => l.filter(e => e.offsetParent).map(e => e.dataset.faqe))) {
      await klik(p, '#opsSkeda [data-faqe="' + f + '"]', 250);
      const pj = await p.$$eval('#opsMesLista:not([hidden]) .ops-pj', l => l.map(e => e.getAttribute('data-pjesa')));
      for (const x of pj.length ? pj : ['']) { if (x) await klik(p, '[data-pjesa="' + x + '"]', 120); await pune('cilësimet/' + f + '/' + x);
        if (await p.evaluate(() => !((document.querySelector('.ops-djathtas') || {}).innerText || '').trim())) (p.__bosh = p.__bosh || []).push(f + '/' + x); }
    }
    await p.keyboard.press('Escape'); await p.waitForTimeout(150);
    return;
  }
  for (const t of ['#tabBallina', '#tabMalli', '#btnAfatet', '#btnEkipi']) { await klik(p, t, 500); await pune(t); }
  await klik(p, '#tabMalli'); await klik(p, '.folder-karta'); await pune('folderi');
  await klik(p, '#btnOpsione'); await pune('cilësimet');
  for (const k of await p.$$eval('.kategori-rresht[data-faqe]', l => l.map(e => e.id).filter(Boolean))) { await klik(p, '#btnOpsione', 200); await klik(p, '#' + k); await pune('cilësimet/' + k); }
}
const tekstet = p => p.evaluate(() => {
  const l = new Set(), duket = e => { for (; e && e.nodeType === 1; e = e.parentElement) { const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden' || e.hidden || e.hasAttribute('data-pa-perkthim')) return false; } return true; };
  const w = document.createTreeWalker(document.body, 5); let n;
  while ((n = w.nextNode())) {
    if (n.nodeType === 3) { const t = n.data.trim(), e = n.parentElement; if (t && e && !/^(SCRIPT|STYLE|TEXTAREA)$/.test(e.tagName) && duket(e)) l.add(t); }
    else ['placeholder', 'title', 'aria-label'].forEach(a => { const v = n.getAttribute(a); if (v && duket(n)) l.add(v); });
  }
  return [...l];
});
// Kontrasti (WCAG) i tekstit ndaj sfondit të vërtetë. Kufiri 3: poshtë tij teksti lexohet me vështirësi. Butonat e fikur s'numërohen.
const kontrasti = p => p.evaluate(() => {
  const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgb = s => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = '#000'; cv.fillStyle = s; cv.fillRect(0, 0, 1, 1); const d = cv.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const mbi = (a, b) => [0, 1, 2].map(i => a[i] * a[3] + b[i] * (1 - a[3])).concat(1), L = c => { const f = [0, 1, 2].map(i => { const x = c[i] / 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
  const keq = {};
  document.querySelectorAll('body *').forEach(e => {
    if (e.closest('svg,[disabled],[aria-disabled="true"],canvas') || !e.offsetParent) return;
    const t = [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.data.trim()).join(''); if (!/[A-Za-z0-9]/.test(t)) return;
    const r = e.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) return;
    const maja = document.elementFromPoint(Math.min(innerWidth - 1, r.left + r.width / 2), Math.min(innerHeight - 1, r.top + r.height / 2)); if (!maja || !(e.contains(maja) || maja.contains(e))) return;
    const st = []; let op = 1, foto = false;
    for (let x = e; x; x = x.parentElement) { const s = getComputedStyle(x); op *= +s.opacity; const b = rgb(s.backgroundColor); if (/gradient|url/.test(s.backgroundImage)) { const m = s.backgroundImage.match(/(rgba?|color)\([^)]*\)/); if (m && !/url/.test(s.backgroundImage)) st.push(rgb(m[0])); else foto = true; } st.push(b); if (b[3] === 1 || foto) break; }
    if (foto || op < .99) return;
    let bg = [255, 255, 255, 1]; st.reverse().forEach(c => { bg = mbi(c, bg); });
    const fg = mbi(rgb(getComputedStyle(e).color), bg), a = L(fg), b2 = L(bg), k = (Math.max(a, b2) + .05) / (Math.min(a, b2) + .05);
    if (k < 3) { const c = (e.id ? '#' + e.id : e.tagName.toLowerCase() + '.' + String(e.className).trim().split(/\s+/).join('.')); if (!keq[c] || keq[c][0] > k) keq[c] = [Math.round(k * 100) / 100, t.slice(0, 24)]; }
  });
  return keq;
});
(async () => {
  const F = krijoFirestore({ rregullat: 'reja' }), t = Date.now(); R.dyqani(F, t);
  F.S.docs.set('perdoruesit/' + ADM, { perdoruesi: 'duli96', emri: 'duli96', kycurSe: t, grupi: 'ekipa' });
  F.S.docs.set('dyqane/' + ADM, F.S.docs.get('dyqane/u1')); F.S.docs.set('grupet/ekipa/anetaret/' + ADM, { emri: 'duli96', roli: 'pronar', hyriSe: t });
  [['Chrome në Windows', 'pc', 108e5], ['Chrome në Android', 'tel', 108e4], ['Telefoni i Dulit', 'android', 4 * 864e5], ['Safari në iPhone', 'tel', 400 * 864e5], ['Shfletuesi në pajisje', 'tel', 864e5]].forEach((x, i) =>
    F.S.docs.set('perdoruesit/' + ADM + '/pajisjet/pajisjaprovuese' + i, { emri: x[0], lloji: x[1], krijuarSe: t - 9e9, paraSe: t - x[2], v: '1' }));
  [['p1', 'Albi Market 34', ADM, 'duli96', 42.661], ['p2', 'ETC Gjilan', 'u2', 'blerta', 42.46]].forEach(x => F.S.docs.set('pikat/' + x[0], { emri: x[1], lat: x[4], lng: 21.16, krijuarNga: x[2], krijuarNgaEmri: x[3], krijuarSe: t, ndryshuarSe: t }));
  F.S.docs.set('kujtesa_pritje/u2', { emri: 'blerta', p: { 111222333: { e: 'Kos Vita 500g', f: 'Vita', t } } });
  F.S.docs.get('dyqane/u1').produktet.forEach(x => { if (EMRA.indexOf(x.emri) < 0) EMRA.push(x.emri); }); F.S.docs.get('dyqane/u1').afatet.forEach(x => EMRA.push(x.emri, x.furnizuesi));
  const emra = [...new Set(EMRA)].filter(Boolean).sort((a, b) => b.length - a.length);
  const b = await chromium.launch(), gab = [];

  const A = async pc => {
    const { ctx, p } = await hap(b, F, pc, 'en'), keq = {}; let n = 0; const pr = new Set();
    await faqet(p, pc, async f => {
      if (D && process.env.TEMA) await p.evaluate(i => { document.documentElement.setAttribute('data-tema', 'dark'); document.documentElement.setAttribute('data-ngj-e', i); }, process.env.TEMA);
      if (D) await p.screenshot({ path: D + '/' + (pc ? 'pc' : 'tel') + '-' + f.replace(/[^a-z0-9]+/gi, '_') + '.png' });
      (await tekstet(p)).forEach(x => { pr.add(x); let s = x; emra.forEach(e => { s = s.split(e).join(' '); });
        if ((s.match(W) || []).some(w => SQ.has(w.toLowerCase())) || /[ëç]/i.test(s) && s.trim().length > 1 || /(^|[ ·])[EUI] [a-zë]/.test(s.replace(/\bI \w/g, ''))) keq[x.slice(0, 110)] = f; });
    });
    ok(pr.size > 150 && !Object.keys(keq).length, 'A. ' + (pc ? 'PC' : 'telefoni') + ' në anglisht si administrator: ' + pr.size + ' tekste, me shqip: ' + Object.keys(keq).length, Object.keys(keq).length ? keq : undefined);
    ok(!p.__bosh, 'A. ' + (pc ? 'PC: asnjë pjesë e Cilësimeve bosh' : 'telefoni'), p.__bosh);
    const pj = await p.$$eval('#llPajisjet .ll-paj__tk b', l => l.map(e => e.textContent));
    ok(pj.length === 6 && pj.includes('Chrome on Windows') && pj.includes('Telefoni i Dulit (app)') && pj.includes('Safari on iPhone'), 'A. ' + (pc ? 'PC' : 'telefoni') + ': pajisjet me emra anglisht; emri i vetë përdoruesit mbetet', pj);
    gab.push(...p.__gab); await ctx.close();
  };
  const C = async pc => {
    const { ctx, p } = await hap(b, F, pc, 'sq'), keq = {};
    const temat = []; for (let i = 1; i <= 10; i++) { temat.push(['dark', i]); temat.push(['light', i]); }
    await faqet(p, pc, async f => {
      for (const [tm, i] of temat) {
        await p.evaluate(([tm, i]) => { const r = document.documentElement; r.setAttribute('data-tema', tm); ['e', 'c'].forEach(x => r.removeAttribute('data-ngj-' + x)); if (i > 1) r.setAttribute('data-ngj-' + (tm === 'dark' ? 'e' : 'c'), String(i));
          if (!document.getElementById('__pa')) { const s = document.createElement('style'); s.id = '__pa'; s.textContent = '*{transition:none!important;animation:none!important}'; document.head.appendChild(s); } }, [tm, i]);
        const k = await kontrasti(p); Object.keys(k).forEach(c => { const e = (keq[c] = keq[c] || { k: 9, temat: [], f }); if (k[c][0] < e.k) { e.k = k[c][0]; e.t = k[c][1]; } if (!e.temat.includes(tm + i)) e.temat.push(tm + i); });
      }
    });
    const l = Object.keys(keq).sort((x, y) => keq[x].k - keq[y].k).map(c => c + ' ' + keq[c].k + ' "' + keq[c].t + '" ' + keq[c].f + ' [' + (keq[c].temat.length > 6 ? keq[c].temat.length + ' tema' : keq[c].temat.join()) + ']');
    ok(!l.length, 'B. ' + (pc ? 'PC' : 'telefoni') + ': teksti lexohet në krejt 20 temat', l.length ? l : undefined);
    gab.push(...p.__gab); await ctx.close();
  };
  await Promise.all([A(true), A(false), C(true), C(false), (async () => {
    const { ctx, p } = await hap(b, F, true, 'sq');
    const s = await p.evaluate(() => ({ butonat: document.querySelectorAll('#blPjeset .bl-btn, #blPjeset .bl-butonat').length, fjalia: document.querySelector('.bl-fjalia').textContent, numrat: document.querySelectorAll('.bl-hero-nr').length }));
    ok(!s.butonat && s.fjalia && s.numrat === 3, 'C. Ballina e PC-së pa butonat; fjalia dhe numrat mbeten', s);
    await p.evaluate(() => { location.hash = '#/afatet'; }); await p.waitForTimeout(400);
    ok(await p.evaluate(() => ['afBtnShto', 'afBtnFoto', 'afBtnImport', 'afBtnExcel'].every(i => document.getElementById(i).offsetParent)), 'C. të katër veprimet janë te Afatet');
    gab.push(...p.__gab); await ctx.close();
  })()]);
  ok(!gab.length, 'pa gabime JS', gab.length ? gab.slice(0, 4) : undefined);
  await b.close(); console.log(g ? '\n' + g + ' GABIME' : '\nKREJT OK'); process.exit(g ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
