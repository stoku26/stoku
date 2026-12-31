// v384 (kontrolli i plotë, web tel + PC):
//  A. furnizuesi / folderi / barkodi me emrin "constructor", "toString", "__proto__" s'e rrëzon faqen dhe s'numërohet gabim
//  B. importet: barkodi me "::" ose hapësirë dhe sasia me më shumë se 6 shifra s'hyjnë te malli (Excel në PC, fletët me foto në të dyja)
//  C. fshirja e folderit ndërsa një pajisje tjetër shton produkte: s'mbeten produkte pa folder; zhvendosja te një folder i fshirë
//  D. Përdoruesit (administratori): pas gabimit provohet sërish; afatet e B-së hapen edhe kur ato të A-së ende s'kanë ardhur
//  E. PDF: shkronjat që s'i ka helvetica (č, ć, đ, ş, cirilikja)
//  F. "Konfirmo dhe vazhdo" pa internet: "S'ka lidhje me internetin", jo "Fjalëkalimi s'është i saktë"; lista e pajisjeve pas gabimit
//  G. llogaria ndërrohet ndërsa pritet leximi i sinkronizimit: të dhënat e së parës s'shkruhen te dyqani i së dytës
const { chromium } = require('./pw.js');
const fs = require('fs');
let g = 0; const ok = (k, m, x) => { if (!k) g++; console.log((k ? 'OK    ' : 'GABIM ') + m + (x !== undefined ? '  → ' + JSON.stringify(x).slice(0, 500) : '')); };
const prit = async (fn, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn()) return true; await new Promise(r => setTimeout(r, 100)); } return false; };
const RR = __dirname + '/../', lx = f => fs.readFileSync(RR + f, 'utf8');
const NM = __dirname + '/npm/node_modules', B = 'http://127.0.0.1:8765';
const CDN = { 'jspdf.umd.min.js': NM + '/jspdf/dist/jspdf.umd.min.js', 'JsBarcode.all.min.js': NM + '/jsbarcode/dist/JsBarcode.all.min.js' };
const FOTO = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const dita = n => { const x = new Date(Date.now() + n * 864e5); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };

const MOCK = d => {
  window.__stokuProve = { adminUid: 'uA' };
  const W = window.__W = { llog: [], lej: [], paj: [], dyq: {}, riaut: { ok: false, kodi: 'auth/network-request-failed' } };
  const bosh = () => Object.assign(() => {}, { then: (f, k) => Promise.resolve({ ok: true }).then(f, k), catch: () => Promise.resolve({ ok: true }) }); // vlen edhe si premtim, edhe si "ndal"
  const kudo = o => new Proxy(o, { get: (t, k) => (k in t ? t[k] : k === 'then' ? undefined : bosh) });
  window.__stokuCloud = {
    authGati: true, perdoruesiAktual: () => ({ uid: 'uA', email: 'admini@stoku-app.local' }), token: async () => 't', dil: async () => {},
    merr: async () => ({ ok: true, gjendja: null }), bashkoDheRuaj: async fn => ({ ok: true, gjendja: fn(null) }),
    degjo: cb => { W.degjo = cb; return () => {}; }, degjoFletet: cb => { W.fletet = cb; return () => {}; }, fshijFleten: async () => ({ ok: true }),
    ekipa: kudo({ emriTeOret: async () => { W.emriTeOret = (W.emriTeOret || 0) + 1; }, degjoKrejtLlogarite: (cb, gab) => { W.llog.push({ cb, gab }); return () => {}; }, eshteAdminiIStokut: async () => false }),
    lejet: kudo({ degjoKrejt: (cb, gab) => { W.lej.push({ cb, gab }); return () => {}; } }),
    pajisjet: { kurShkeputet() {}, degjoListen: (cb, gab) => { W.paj.push({ cb, gab }); return () => {}; }, rifresko() {}, shkeput: async () => ({ ok: true }) },
    merrDyqaninEPerdoruesit: uid => new Promise(z => { W.dyq[uid] = z; }),
    riautentifikohu: async () => W.riaut, ndryshoFjalekalimin: async () => ({ ok: false, kodi: 'auth/requires-recent-login' }), 
    ndryshoEmrin: async e => { W.emra = (W.emra || []).concat(e); return W.riaut.ok ? { ok: true } : { ok: false, kodi: 'auth/requires-recent-login' }; }
  };
  if (sessionStorage.getItem('s')) return; sessionStorage.setItem('s', '1');
  localStorage.setItem('stoku:pronari-uid', 'uA'); localStorage.setItem('stoku:porta:hyrja', JSON.stringify({ uid: 'uA', emri: 'admini' })); localStorage.setItem('stoku:te-rejat:pare', '9999');
  localStorage.setItem('stoku:foldera:v1', JSON.stringify(d.foldera)); localStorage.setItem('stoku:produktet:v2', JSON.stringify(d.produktet)); localStorage.setItem('stoku:afatet:v1', JSON.stringify(d.afatet));
};
const tani = Date.now();
const EMRAT = ['constructor', 'toString', '__proto__', 'valueOf'];
const TE = {
  foldera: [{ id: 'f1', emri: 'Pije' }, { id: 'f2', emri: 'constructor' }, { id: 'f3', emri: 'Bosh' }],
  produktet: { 'f1::3890000000011': { barkodi: '3890000000011', emri: 'Čokolada Đakovica', sasia: 5, kategoriaId: 'f1', prekurSe: tani, furnizuesi: 'constructor' },
    'f2::constructor': { barkodi: 'constructor', emri: 'Кефир', sasia: 2, kategoriaId: 'f2', prekurSe: tani, furnizuesi: '__proto__' } },
  afatet: EMRAT.map((f, i) => ({ id: 'a' + i, barkodi: '389000000001' + i, emri: 'Kos ' + i, data: dita(i - 1), statusi: 'aktiv', furnizuesi: f, sasia: 1, krijuarSe: tani, ndryshuarSe: tani }))
};
const KEQ = [null, 5, 'x', { id: 7, emri: 5, data: { a: 1 }, furnizuesi: ['x'] }, { id: 'z1', emri: 'Djathë', barkodi: '1', data: dita(5), statusi: 'aktiv' }];

(async () => {
  // ---------- E. shkronjat e PDF-së (pa shfletues) + kodi ----------
  const EX = await (async () => { global.window = global; require('../eksportet.js'); return global.StokuEksportet; })();
  ok(EX.pdfTekst('Čokolada Đakovica') === 'Cokolada Dakovica' && EX.pdfTekst('Şeker İçim ğı') === 'Seker Içim gi' && EX.pdfTekst('Кефир ЖИТО Њиве') === 'Kefir ŽITO Njive', 'E. shkronjat jashtë helvetica-s kthehen në më të afërtën');
  ok(EX.pdfTekst('Çaj ë Š ž ü € … “x” 5–6') === 'Çaj ë Š ž ü € … “x” 5–6' && EX.pdfTekst('e\u0308') === 'ë' && EX.pdfTekst('Kafe ☕') === 'Kafe ' && EX.pdfTekst('⅓') === '1/3', 'E. shkronjat që i ka mbeten si janë');
  for (const f of ['app-tel.js', 'app-pc.js', 'eksportet.js']) {
    const s = lx(f), krejt = (s.match(/new (?:window\.jspdf\.jsPDF|JsPdfKlasa)\(/g) || []).length, me = (s.match(/pergatitPdf\(new (?:window\.jspdf\.jsPDF|JsPdfKlasa)\(/g) || []).length;
    ok(krejt > 0 && krejt === me, 'E. ' + f + ': çdo PDF kalon te pergatitPdf', { krejt, me });
  }
  const AF = require('../afatet.js');
  ok(AF.gabimiIBarkodit('3890000000011') === null && /"::"/.test(AF.gabimiIBarkodit('38::9')) && /hapësira/.test(AF.gabimiIBarkodit('38 9')) && /gjatë/.test(AF.gabimiIBarkodit('1'.repeat(65))) && /Shkruaj/.test(AF.gabimiIBarkodit('')), 'B. kontrolli i barkodit');
  // G. ruajtja.js mbi një "Firestore" të rremë, ku llogaria ndërrohet gjatë leximit
  {
    const RJ = require('../ruajtja.js');
    const provo = async (paraLeximit, uidPas) => {
      let uid = 'A'; const shkruar = [], docs = { 'dyqane/A': { app: 'stoku', version: 3, pjeset: 0, foldera: [], fshira: {} }, 'dyqane/B': { app: 'stoku', version: 3, pjeset: 0, foldera: [], fshira: {} } };
      const doc = (_, ...r) => r.join('/'), snap = k => ({ exists: () => !!docs[k], data: () => docs[k] });
      const RU = RJ.krijo({ doc, getDoc: async k => snap(k), collection: doc, onSnapshot: () => () => {},
        runTransaction: async (_, f) => { const mbaj = []; const r = await f({ get: async k => { const s = snap(k); await null; if (paraLeximit) uid = uidPas; return s; }, set: (k, v) => mbaj.push([k, v]) }); shkruar.push(...mbaj); return r; } }, {}, () => uid);
      const r = await RU.bashkoDheRuaj(() => ({ app: 'stoku', version: 3, foldera: [{ id: 'f1', emri: 'Sekret i A-së' }], produktet: [], afatet: [], marketet: [], fshira: {}, rendiKoha: 0 }));
      return { ok: r.ok, ku: shkruar.map(x => x[0]) };
    };
    const zak = await provo(false), nd = await provo(true, 'B'), dol = await provo(true, null);
    ok(zak.ok && zak.ku.length > 0 && zak.ku.every(k => k.startsWith('dyqane/A')), 'G. sinkronizimi i zakonshëm shkruan te dyqani i vet', zak);
    ok(!nd.ok && !nd.ku.length && !dol.ok && !dol.ku.length, 'G. llogaria u ndërrua ose doli gjatë leximit: s\'shkruhet asgjë', { nd, dol });
  }
  // A. kujtesa dhe furnizuesit me emra të tillë
  let m = null; global.localStorage = { m: {}, getItem(k) { return k in this.m ? this.m[k] : null; }, setItem(k, v) { this.m[k] = String(v); }, removeItem(k) { delete this.m[k]; } };
  try {
    const l = AF.furnizuesitELista ? AF.furnizuesitELista(TE.afatet) : null;
    const MK = require('../marketet.js');
    const mk = EMRAT.map(e => ({ id: e, emri: e }));
    m = { l, mk: MK.pastro(mk.concat(mk)).length, gr: MK.grupo(TE.afatet.map((a, i) => Object.assign({}, a, { m: EMRAT[i] })), mk).length, nr: EX.nrFurnizuesve(TE.afatet) };
  } catch (e) { m = String(e.stack); }
  ok(m && m.mk === 4 && m.gr === 4 && m.nr === 4, 'A. marketet, grupet dhe numri i furnizuesve me emrat "constructor"…', m);

  const b = await chromium.launch(); const err = [];
  async function hap(pc) {
    const ctx = await b.newContext(pc ? { viewport: { width: 1440, height: 900 }, serviceWorkers: 'block', acceptDownloads: true }
      : { viewport: { width: 390, height: 844 }, userAgent: 'Mozilla/5.0 (Linux; Android 14) Chrome/140 Mobile', serviceWorkers: 'block', acceptDownloads: true });
    await ctx.route(u => !u.href.startsWith(B), r => {
      const u = r.request().url(), e = Object.keys(CDN).find(k => u.endsWith(k));
      if (e) return r.fulfill({ status: 200, contentType: 'text/javascript', headers: { 'Access-Control-Allow-Origin': '*' }, body: fs.readFileSync(CDN[e]) });
      if (/stoku-afatet/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ rreshtat: [{ barkodi: '38::9', emri: 'Ujë', sasia: '3' }, { barkodi: '5449000000996', emri: 'Lëng', sasia: '4', furnizuesi: 'constructor' }] }) });
      return r.abort();
    });
    await ctx.addInitScript(MOCK, TE);
    const p = await ctx.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => err.push((pc ? 'pc: ' : 'tel: ') + e.message)); p.on('dialog', d => d.accept());
    await p.goto(B + (pc ? '/pc.html' : '/index.html')); await p.waitForTimeout(800);
    await p.evaluate(() => window.dispatchEvent(new Event('stoku-auth-ndryshoi'))); // si onAuthStateChanged; Përdoruesit nisin pas 2.5 s
    ok(await prit(() => p.evaluate(() => window.__W.llog.length === 1 && window.__W.lej.length === 1 && window.__W.paj.length >= 1)), (pc ? 'PC' : 'tel') + ': faqja u hap me llogarinë e administratorit');
    return p;
  }
  const lex = (p, k) => p.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), k);
  const toasti = p => p.evaluate(() => (document.getElementById('toastTekst') || document.getElementById('toast')).textContent);
  const cloud = shto => p => p.evaluate(shto => { // gjendja nga një pajisje tjetër: krejt çka ka kjo + një produkt i ri
    const f = JSON.parse(localStorage.getItem('stoku:foldera:v1')), pr = JSON.parse(localStorage.getItem('stoku:produktet:v2')), a = JSON.parse(localStorage.getItem('stoku:afatet:v1'));
    window.__W.degjo({ foldera: f, produktet: Object.values(pr).concat(shto), afatet: a, fshira: {} });
  }, shto);
  const LLOG = [{ uid: 'uA', emri: 'admini', admin: true }, { uid: 'u1', emri: 'arta' }, { uid: 'u2', emri: 'besa' }];
  const LEJ = { u1: { lejet: {}, kontrolluarSe: 1 }, u2: { lejet: {}, kontrolluarSe: 1 } };

  const pjesa = (emri, fn) => fn().catch(e => ok(false, emri + ': u ndal', String(e && e.stack).slice(0, 600)));
  // ================= TELEFONI =================
  const tel = pjesa('tel', async () => {
    const p = await hap(false);
    // A. Afatet: "Afër" i grupuar sipas furnizuesit; fotot
    await p.evaluate(() => document.getElementById('btnAfatet').click()); await p.waitForTimeout(500);
    await p.evaluate(() => document.querySelector('#afFiltrat button[data-f="afer"]').click()); await p.waitForTimeout(400);
    const krye = await p.$$eval('#afLista .af-grup-krye', x => x.map(y => y.textContent));
    ok(krye.length >= 2 && krye.every(t => EMRAT.some(e => t.includes(e))), 'A. tel: afatet sipas furnizuesit me këta emra', krye);
    await p.evaluate(() => document.getElementById('dlgAfatet').classList.remove('hapur'));
    // A. Kërko gjithçka
    const kr = await p.evaluate(() => { const i = document.getElementById('kerkoGlobal'); if (!i) return null; i.value = 'constr'; i.dispatchEvent(new Event('input', { bubbles: true })); return true; });
    await p.waitForTimeout(500);
    ok(kr, 'A. tel: kërkimi "constr" s\'e rrëzon faqen');
    await p.evaluate(() => { const i = document.getElementById('kerkoGlobal'); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); });

    // B. importi i stokut nga fotoja: barkodi me "::"
    await p.setInputFiles('#impFotoGaleria', { name: 'f.png', mimeType: 'image/png', buffer: FOTO });
    await prit(() => p.evaluate(() => document.querySelectorAll('#impRreshtat .lx-rresht').length === 2));
    const para = Object.keys(await lex(p, 'stoku:produktet:v2')).length;
    await p.click('#impRuaj'); await p.waitForTimeout(400);
    ok(/"::"/.test(await toasti(p)) && await p.evaluate(() => document.getElementById('dlgImportStok').classList.contains('hapur')) && Object.keys(await lex(p, 'stoku:produktet:v2')).length === para, 'B. tel: barkodi "38::9" s\'importohet', await toasti(p));
    await p.fill('#impRreshtat .lx-rresht input[aria-label="Barkodi"]', '3890000000099'); await p.waitForTimeout(200);
    await p.click('#impRuaj'); await p.waitForTimeout(600);
    ok(Object.keys(await lex(p, 'stoku:produktet:v2')).length === para + 2, 'B. tel: me barkodin e saktë importohet', Object.keys(await lex(p, 'stoku:produktet:v2')));

    // C. fshirja e folderit ndërsa vjen një produkt i ri nga një pajisje tjetër
    await p.evaluate(() => document.querySelectorAll('.mbulese.hapur').forEach(x => x.classList.remove('hapur')));
    await p.click('.folder-karta[data-id="f1"] .folder-fshij'); await p.waitForTimeout(300);
    await cloud([{ barkodi: '777', emri: 'I ri', sasia: 1, kategoriaId: 'f1', prekurSe: Date.now() }])(p); await p.waitForTimeout(900);
    const erdhi = Object.keys(await lex(p, 'stoku:produktet:v2')).includes('f1::777');
    await p.click('#konfPo'); await p.waitForTimeout(700);
    const mbet = Object.keys(await lex(p, 'stoku:produktet:v2')).filter(k => k.startsWith('f1::'));
    ok(erdhi && !mbet.length && !(await lex(p, 'stoku:foldera:v1')).some(f => f.id === 'f1'), 'C. tel: produkti që erdhi gjatë pyetjes fshihet bashkë me folderin', { erdhi, mbet });

    // D. Përdoruesit: gabimi, pastaj provohet sërish kur hapet faqja
    await p.evaluate(() => { window.__W.llog.slice(-1)[0].gab(new Error('x')); window.__W.lej.slice(-1)[0].cb({}); });
    await p.click('#btnOpsione'); await p.waitForTimeout(400);
    const nPara = await p.evaluate(() => window.__W.llog.length);
    await p.click('#tabPerdoruesit'); await p.waitForTimeout(400);
    const nPas = await p.evaluate(() => window.__W.llog.length);
    ok(nPas === nPara + 1 && /s'u lexuan/.test(await p.textContent('#pdLista')), 'D. tel: pas gabimit, hapja e faqes i kërkon sërish llogaritë', { nPara, nPas });
    await p.evaluate(([l, j]) => { window.__W.llog.slice(-1)[0].cb(l); window.__W.lej.slice(-1)[0].cb(j); }, [LLOG, LEJ]); await p.waitForTimeout(300);
    ok(/arta/.test(await p.textContent('#pdLista')) && /besa/.test(await p.textContent('#pdLista')), 'D. tel: lista del pa rifreskuar faqen');
    const hapAfatet = async emri => {
      await p.click('#pdLista button[aria-label="Lejet e ' + emri + '"]'); await p.waitForTimeout(300);
      await p.evaluate(() => { const x = [...document.querySelectorAll('#pdDetaje button')].find(y => /Shiko afatet|Afatet/.test(y.textContent)); x.click(); }); await p.waitForTimeout(300);
    };
    await hapAfatet('arta');
    await p.click('#opsPrapa'); await p.waitForTimeout(250); await p.click('#opsPrapa'); await p.waitForTimeout(250);
    await hapAfatet('besa');
    ok(await p.evaluate(() => !!window.__W.dyq.u2), 'D. tel: afatet e "besa" kërkohen edhe kur ato të "arta" s\'kanë ardhur ende');
    await p.evaluate(k => window.__W.dyq.u1({ ok: true, gjendja: { afatet: k, marketet: [] } }), KEQ); await p.waitForTimeout(250);
    ok(/Duke i marrë afatet e besa/.test(await p.textContent('#pdAfatet')), 'D. tel: përgjigjja e "arta" s\'del te "besa"', (await p.textContent('#pdAfatet')).slice(0, 80));
    await p.evaluate(k => window.__W.dyq.u2({ ok: true, gjendja: { afatet: k, marketet: 'x' } }), KEQ); await p.waitForTimeout(300);
    ok(/Djathë/.test(await p.textContent('#pdAfatet')), 'D. tel: afatet e "besa" dalin, rreshtat e prishur s\'e rrëzojnë', (await p.textContent('#pdAfatet')).slice(0, 120));

    // F. Llogaria: pa internet; pajisjet
    await p.click('#opsPrapa'); await p.waitForTimeout(200); await p.click('#opsPrapa'); await p.waitForTimeout(200); await p.click('#opsPrapa'); await p.waitForTimeout(200);
    await p.click('#tabLlogaria'); await p.waitForTimeout(400);
    await p.evaluate(() => window.__W.paj.slice(-1)[0].gab(new Error('x'))); await p.waitForTimeout(200);
    ok(/Pajisjet s'u lexuan/.test(await p.textContent('#llPajisjet')), 'F. tel: lista e pajisjeve pas gabimit', await p.textContent('#llPajisjet'));
    await p.evaluate(() => { document.getElementById('cloudFjalekalimiRi').value = 'fjala123'; document.getElementById('cloudNdryshoFjalekalimin').click(); }); await p.waitForTimeout(300);
    const provo = async kodi => { await p.evaluate(k => { window.__W.riaut = { ok: false, kodi: k }; document.getElementById('cloudFjalekalimiAktual').value = 'vjetra1'; document.getElementById('btnRiautentifiko').click(); }, kodi); await p.waitForTimeout(250); return p.textContent('#cloudNdryshoGabimHint'); };
    const t1 = await provo('auth/network-request-failed'), t2 = await provo('auth/too-many-requests'), t3 = await provo('auth/wrong-password');
    ok(/S'ka lidhje me internetin/.test(t1) && /Shumë përpjekje/.test(t2) && /s'është i saktë/.test(t3), 'F. tel: mesazhi sipas gabimit', { t1, t2, t3 });
    const emri = await p.evaluate(async () => { const W = window.__W, e = id => document.getElementById(id), prit = ms => new Promise(z => setTimeout(z, ms));
      W.riaut = { ok: false, kodi: 'x' }; W.emriTeOret = 0; e('cloudEmriRi').value = 'emri_ri1'; e('cloudNdryshoEmrin').click(); await prit(250); const para = W.emriTeOret;
      W.riaut = { ok: true }; e('cloudFjalekalimiAktual').value = 'vjetra1'; e('btnRiautentifiko').click(); await prit(350); return { para, pas: W.emriTeOret, emra: W.emra, fusha: e('cloudEmriRi').value }; });
    ok(emri.para === 0 && emri.pas === 1 && emri.emra.join() === 'emri_ri1,emri_ri1' && emri.fusha === '', 'F. tel: emri i ri shkon te ora edhe kur u kërkua fjalëkalimi', emri);
    await p.context().close();
  });

  // ================= PC =================
  const pc = pjesa('PC', async () => {
    const p = await hap(true);
    const shko = async h => { await p.evaluate(h => { location.hash = h; }, h); await p.waitForTimeout(600); };
    // A. Afatet sipas furnizuesit
    await shko('#/afatet');
    await p.evaluate(() => { const c = document.getElementById('afGrupo'); if (!c.checked) c.click(); }); await p.waitForTimeout(400);
    const rr = await p.$$eval('#afTrup tr.af-grup', x => x.map(y => y.textContent));
    ok(rr.length === 4, 'A. PC: afatet të grupuara sipas furnizuesit', rr);
    // B. Excel/CSV: barkodi me "::", sasia si barkod, folderi "constructor" / "toString"
    await shko('#/permbledhja');
    await p.keyboard.press('Control+i'); await p.waitForTimeout(400);
    const csv = 'Barkodi;Emri;Sasia;Folderi\n38::9;Keq;1;Pije\n5449000000996;Lëng;3890000000011;Pije\nconstructor;Mirë;3;constructor\n5449000000997;Mirë 2;4;toString\n5449000000998;Mirë 3;5;tostring\n';
    await p.setInputFiles('#imSkedari', { name: 'lista.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) }); await p.waitForTimeout(700);
    const tab = await p.$$eval('#imParapamje tbody tr', x => x.map(y => y.lastChild.textContent));
    ok(tab[0] === 'barkod i pavlefshëm' && tab[1] === 'sasi e pavlefshme' && /ekziston: 2 → /.test(tab[2]) && tab[3] === 'i ri' && tab[4] === 'i ri', 'B. PC: importi nga Excel', tab);
    ok(/Me gabim \(kalohen\): 2/.test(await p.textContent('#imPermbledhje')) && /toString/.test(await p.textContent('#imPermbledhje')), 'B. PC: 2 rreshta kalohen, folderi i ri "toString"', await p.textContent('#imPermbledhje'));
    await p.click('#imBtn'); await p.waitForTimeout(900);
    const fold = await lex(p, 'stoku:foldera:v1'), pr = await lex(p, 'stoku:produktet:v2'), ts = fold.filter(f => /tostring/i.test(f.emri));
    ok(ts.length === 1 && typeof ts[0].id === 'string' && !!pr[ts[0].id + '::5449000000997'] && !!pr[ts[0].id + '::5449000000998'] && !Object.keys(pr).some(k => /38::9|5449000000996/.test(k)), 'B. PC: folderi "toString" krijohet një herë, me produktet brenda', { ts, k: Object.keys(pr) });
    // B. fleta nga telefoni
    await p.evaluate(() => window.__W.fletet([{ id: 'fl1', lloji: 'stok', krijuarSe: Date.now(), nga: 'admini', foto: '', rreshtat: [{ barkodi: '38::9', emri: 'Ujë', sasia: 3, furnizuesi: '' }] }])); await p.waitForTimeout(400);
    await p.click('#toastBtn'); await p.waitForTimeout(500);
    const para = Object.keys(await lex(p, 'stoku:produktet:v2')).length;
    await p.click('#lxRuaj'); await p.waitForTimeout(400);
    ok(/"::"/.test(await toasti(p)) && Object.keys(await lex(p, 'stoku:produktet:v2')).length === para && await p.evaluate(() => document.getElementById('dlgLexim').classList.contains('hapur')), 'B. PC: fleta me barkodin "38::9" s\'ruhet', await toasti(p));
    await p.evaluate(() => { document.getElementById('dlgLexim').classList.remove('hapur'); }); await p.waitForTimeout(200);

    // E. PDF raporti me shkronja jashtë helvetica-s
    await shko('#/permbledhja');
    const shk = p.waitForEvent('download', { timeout: 15000 }).catch(() => null);
    const u = await p.evaluate(() => {
      const k = [...document.querySelectorAll('button, a')].find(x => /Eksporto/.test(x.textContent) && x.offsetParent); if (k) k.click(); return !!k;
    });
    await p.waitForTimeout(500);
    const kaPdf = await p.evaluate(() => { const r = document.querySelector('input[value="pdf-lista"], [data-formati="pdf-lista"], [data-f="pdf-lista"]'); if (!r) return false; r.click(); return true; });
    await p.waitForTimeout(200);
    await p.evaluate(() => { const x = [...document.querySelectorAll('.mbulese.hapur button')].find(y => /^(Eksporto|Shkarko)/.test(y.textContent.trim())); if (x) x.click(); });
    const sk = await shk;
    const pdf = sk ? fs.readFileSync(await sk.path()).toString('latin1') : '';
    ok(/\(Cokolada Dakovica\) Tj/.test(pdf) && /\(Kefir\) Tj/.test(pdf), 'E. PC: raporti PDF e shkruan "Cokolada Dakovica" dhe "Kefir"', { u, kaPdf, emri: sk && sk.suggestedFilename(), gjatesia: pdf.length });
    await p.evaluate(() => document.querySelectorAll('.mbulese.hapur').forEach(x => x.classList.remove('hapur')));

    // C. fshirja e folderit gjatë sinkronizimit + zhvendosja te një folder i fshirë
    await shko('#/folder/f1');
    const menu = async tx => { await p.evaluate(() => { const k = document.querySelector('#folderat [data-id="f1"], #folderat a[href*="f1"], #folderat button[data-f="f1"]') || [...document.querySelectorAll('#folderat *')].find(x => x.textContent.trim().startsWith('Pije')); k.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: 60, clientY: 300 })); }); await p.waitForTimeout(250);
      return p.evaluate(tx => { const x = [...document.querySelectorAll('#menu button')].find(y => y.textContent === tx); if (!x) return false; x.click(); return true; }, tx); };
    const kaM = await menu('Fshi folderin…'); await p.waitForTimeout(300);
    await cloud([{ barkodi: '777', emri: 'I ri', sasia: 1, kategoriaId: 'f1', prekurSe: Date.now() }])(p); await p.waitForTimeout(900);
    const erdhi = Object.keys(await lex(p, 'stoku:produktet:v2')).includes('f1::777');
    await prit(() => p.evaluate(() => !document.getElementById('kfPo').disabled), 5000); await p.click('#kfPo'); await p.waitForTimeout(800);
    const mbet = Object.keys(await lex(p, 'stoku:produktet:v2')).filter(k => k.startsWith('f1::'));
    ok(kaM && erdhi && !mbet.length, 'C. PC: produkti që erdhi gjatë pyetjes fshihet bashkë me folderin', { kaM, erdhi, mbet });

    // D. Përdoruesit
    await p.evaluate(() => { window.__W.llog.slice(-1)[0].gab(new Error('x')); window.__W.lej.slice(-1)[0].cb({}); });
    const nPara = await p.evaluate(() => window.__W.llog.length);
    await p.evaluate(() => { const x = document.getElementById('sbOpsionet') || document.getElementById('btnOpsionet') || [...document.querySelectorAll('button, a')].find(y => /Cilësimet/.test(y.textContent) && y.offsetParent); x.click(); }); await p.waitForTimeout(500);
    await p.click('#opsSkedaPerdoruesit'); await p.waitForTimeout(400);
    const nPas = await p.evaluate(() => window.__W.llog.length);
    ok(nPas === nPara + 1, 'D. PC: pas gabimit, hapja e faqes i kërkon sërish llogaritë', { nPara, nPas });
    await p.evaluate(([l, j]) => { window.__W.llog.slice(-1)[0].cb(l); window.__W.lej.slice(-1)[0].cb(j); }, [LLOG, LEJ]); await p.waitForTimeout(300);
    ok(/arta/.test(await p.textContent('#pdLista')), 'D. PC: lista del pa rifreskuar faqen');
    await p.click('#pdAfatetBtn'); await p.waitForTimeout(300);
    await p.evaluate(k => { const u = Object.keys(window.__W.dyq)[0]; window.__W.dyq[u]({ ok: true, gjendja: { afatet: k, marketet: 'x' } }); }, KEQ); await p.waitForTimeout(300);
    ok(/Djathë/.test(await p.textContent('#pdafLista')), 'D. PC: rreshtat e prishur s\'e rrëzojnë dritaren', (await p.textContent('#pdafLista')).slice(0, 100));
    await p.evaluate(() => document.getElementById('dlgPdAfatet').classList.remove('hapur'));

    // F. Llogaria
    await p.evaluate(() => document.querySelector('#opsSkeda button[data-faqe="llogaria"]').click()); await p.waitForTimeout(400);
    await p.evaluate(() => window.__W.paj.slice(-1)[0].gab(new Error('x'))); await p.waitForTimeout(200);
    ok(/Pajisjet s'u lexuan/.test(await p.textContent('#llPajisjet')), 'F. PC: lista e pajisjeve pas gabimit');
    await p.fill('#opsFjalekalimiRi', 'fjala123'); await p.click('#opsNdryshoFjalekalimin'); await p.waitForTimeout(300);
    const provo = async kodi => { await p.evaluate(k => { window.__W.riaut = { ok: false, kodi: k }; document.getElementById('opsFjalekalimiAktual').value = 'vjetra1'; document.getElementById('opsKonfirmoRiaut').click(); }, kodi); await p.waitForTimeout(250); return p.textContent('#opsLlGabim'); };
    const t1 = await provo('auth/network-request-failed'), t2 = await provo('auth/too-many-requests'), t3 = await provo('auth/wrong-password');
    ok(/S'ka lidhje me internetin/.test(t1) && /Shumë përpjekje/.test(t2) && /s'është i saktë/.test(t3), 'F. PC: mesazhi sipas gabimit', { t1, t2, t3 });
    const emri = await p.evaluate(async () => { const W = window.__W, e = id => document.getElementById(id), prit = ms => new Promise(z => setTimeout(z, ms));
      W.riaut = { ok: false, kodi: 'x' }; W.emriTeOret = 0; e('opsEmriRi').value = 'emri_ri2'; e('opsNdryshoEmrin').click(); await prit(250); const para = W.emriTeOret;
      W.riaut = { ok: true }; e('opsFjalekalimiAktual').value = 'vjetra1'; e('opsKonfirmoRiaut').click(); await prit(350); return { para, pas: W.emriTeOret, emra: W.emra, fusha: e('opsEmriRi').value }; });
    ok(emri.para === 0 && emri.pas === 1 && emri.emra.join() === 'emri_ri2,emri_ri2' && emri.fusha === '', 'F. PC: emri i ri shkon te ora edhe kur u kërkua fjalëkalimi', emri);
    await p.context().close();
  });
  await Promise.all([tel, pc]);
  ok(!err.length, 'pa gabime në faqe', err);
  await b.close();
  console.log(g ? 'gabime ' + g : 'KREJT OK'); process.exit(g ? 1 : 0);
})().catch(e => { console.log('GABIM ' + (e && e.stack)); process.exit(1); });
