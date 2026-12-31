// v384 (kontrolli i plotë): grupi në web (ekipa.js), pa shfletues.
//  1. hyrjet e prishura nga pajisjet e kolegëve s'e ndalin faqen; 2. malli i grupit të vjetër s'mbetet pas daljes; 3. pas kalimit në një grup
//  dërgohet edhe malli; 4. i futur sërish në të njëjtin grup (Stoku i mbyllur): dërgohen prapë; 5. llogaria tjetër në të njëjtën pajisje s'dërgon
//  mallin e së parës; 6. gabimi i dëgjuesit s'e bllokon; 7. heqja nga administratori i ruan emrat e marketeve; 8. fotot: vetëm uid-të e njohura.
const EK = require('../ekipa.js');
let g = 0; const ok = (k, m, x) => { if (!k) g++; console.log((k ? 'OK    ' : 'GABIM ') + m + (x !== undefined ? '  → ' + JSON.stringify(x).slice(0, 400) : '')); };
const prit = ms => new Promise(r => setTimeout(r, ms));
global.localStorage = { m: {}, getItem(k) { return k in this.m ? this.m[k] : null; }, setItem(k, v) { this.m[k] = String(v); }, removeItem(k) { delete this.m[k]; } };
global.document = { addEventListener() {}, hidden: false, querySelectorAll: () => [] };
process.on('uncaughtException', e => { ok(false, 'pa gabime të papritura', String(e && e.stack)); process.exit(1); });

function krijo(uid, emri) {
  const D = { thirrje: [], cb: {}, gab: {}, ndalur: {}, uid, emri, afatetEMia: [], ndryshoAdmin: null };
  const deg = (n, cb, gab) => { D.cb[n] = cb; D.gab[n] = gab; D.nis = D.nis || {}; D.nis[n] = (D.nis[n] || 0) + 1; return () => { D.ndalur[n] = (D.ndalur[n] || 0) + 1; }; };
  const e = {
    nisPranine() {}, ndalPranine() {}, vendosGrupin(x) { D.grupi = x; },
    degjoGrupin: cb => deg('grupi', cb), degjoAnetaret: (cb, gab) => deg('anetaret', cb, gab), degjoAfatetEEkipes: (cb, gab) => deg('afatet', cb, gab),
    degjoMallinEGrupit: (cb, gab) => deg('malli', cb, gab), degjoNgjarjet: (cb, n, gab) => deg('ngjarjet', cb, gab), degjoNjoftimetEPalexuara: cb => deg('njoftimet', cb),
    publikoAfatet: async p => { D.thirrje.push(['afatet', D.grupi, p]); return { ok: true }; }, publikoMallin: async p => { D.thirrje.push(['malli', D.grupi, p]); return { ok: true }; },
    publikoAfatetPer: (u, em, p) => { D.thirrje.push(['afatetPer', u, p]); }, dergoNjoftim: () => {}, shtoNgjarje: () => {},
    eshteAdminiIStokut: async () => false
  };
  D.e = e;
  D.cloud = { ekipa: e, ndryshoDyqaninEPerdoruesit: async (u, fn) => ({ ok: true, gjendja: fn(D.ndryshoAdmin) }) };
  D.K = EK.krijoKontrollues({ cloud: () => D.cloud, uidIm: () => D.uid, emriIm: () => D.emri, afatetEMia: () => D.afatetEMia, zbatoHeqjet() {}, njofto: null, ndryshoi() {}, stokuIm: () => ({ produktet: [], foldera: [] }) });
  return D;
}
(async () => {
  // ---------- 1. Hyrjet e prishura ----------
  const keq = [null, 5, 'x', [], {}, { id: '' }, { id: 7, emri: 5, barkodi: 389, data: { a: 1 }, furnizuesi: null }, { id: 'a1', emri: 'Kos', data: '2027-01-01' }];
  const pa = EK.afatetEPastra(keq);
  ok(pa.length === 2 && pa[0].id === '7' && pa[0].emri === '5' && pa[0].barkodi === '389' && pa[0].data === undefined && pa[0].furnizuesi === undefined, '1. afatet e prishura hidhen ose kthehen në tekst', pa);
  ok(pa[1] === keq[7], '1. afati i mirë mbetet i njëjti objekt (pa kopje)');
  ok(EK.afatetEPastra(undefined).length === 0 && EK.afatetEPastra({}).length === 0, '1. as listë: bosh');
  ok(JSON.stringify(EK.rreshtiIMallit('389\tKos\t12\tVita\tQumësht')) === '["389","Kos",12,"Vita","Qumësht"]', '1. rreshti i mallit (tekst)');
  ok(JSON.stringify(EK.rreshtiIMallit(['389', 'Kos', '3'])) === '["389","Kos",3,"",""]' && JSON.stringify(EK.rreshtiIMallit([389, { a: 1 }, 'x', null])) === '["389","",0,"",""]', '1. rreshti i mallit (lista e vjetër / e prishur)');
  ok(EK.rreshtiIMallit(null) === null && EK.rreshtiIMallit(5) === null && EK.rreshtiIMallit({}) === null, '1. rreshti i prishur: hidhet');
  ok(JSON.stringify(EK.listaEKerkeses({ produktet: [{ produkti: 'Kos', barkodi: 5, data: { x: 1 } }, null, 7, { produkti: 'B', data: '2026-12-01' }] })) === '[{"produkti":"Kos","barkodi":"5","data":""},{"produkti":"B","barkodi":"","data":"2026-12-01"}]', '1. kërkesa me produkte të prishura');
  ok(typeof EK.rreshtiIProduktit({ produkti: 'Kos', barkodi: '1', data: '2026-12-01' }) === 'string', '1. rreshti i kërkesës');

  // një përdorues i quajtur "constructor", një furnizues dhe një datë me të njëjtin tekst: faqja s'rrëzohet
  let hodhi = null;
  try { EK.Emrat.vendosAktuale([{ uid: 'uC', emri: 'constructor' }, { uid: 'uP', emri: '__proto__' }]); EK.Emrat.meso([{ uid: 'uC', emri: 'constructor' }]); } catch (e) { hodhi = String(e); }
  ok(!hodhi && EK.Emrat.emri('uC', 'x') === 'constructor' && EK.Emrat.emri(null, 'valueof') === 'valueof', '1. një koleg me emrin "constructor" s\'e rrëzon Grupin', hodhi);
  const af = [{ id: '1', furnizuesi: 'constructor', data: '2026-01-01' }, { id: '2', furnizuesi: 'constructor', data: '2026-01-02' }, { id: '3', furnizuesi: 'toString', data: 'constructor' }, { id: '4', statusi: 'hequr', hequrNga: 'constructor', hequrSe: Date.now() }];
  let st = null, kal = null; try { st = EK.statistikat([{ uid: 'u', emri: 'u', afatet: af }]); kal = EK.kalendari(af, 2026, 0); } catch (e) { hodhi = String(e); }
  ok(!hodhi && st.furnizuesit[0].emri === 'constructor' && st.furnizuesit[0].n === 2 && st.heqesit[0].n === 1 && kal.qelizat.length % 7 === 0, '1. statistikat dhe kalendari me tekste të tilla', hodhi || st.furnizuesit);

  // ---------- Grupi g1: malli dhe afatet ----------
  const D = krijo('u1', 'arta');
  D.K.nisGjithmone();
  D.cb.grupi({ gjendja: 'anetar', grupi: 'g1', roli: 'anetar', hyriSe: 100 });
  D.K.hap();
  D.cb.anetaret([{ uid: 'u1', emri: 'arta' }, { uid: 'u2', emri: 'besa' }]);
  D.cb.afatet({ u2: { emri: 'besa', afatet: EK.afatetEPastra(keq), ndryshuarSe: 1 } });
  D.cb.malli({ u2: { emri: 'besa', p: ['389\tKos\t12\tVita\tQumësht', null, 5, ['390', 'Djathë', 2, 'Vita', '']], ndryshuarSe: 1 } });
  const mk = D.K.malliIKolegeve();
  ok(mk.length === 1 && mk[0].p.length === 2 && mk[0].p[1][1] === 'Djathë', '1. malli i kolegëve pa rreshtat e prishur', mk);
  D.K.publikoAfatet([{ id: 'a', emri: 'Kos', data: '2027-01-01', m: 'm1' }]);
  D.K.publikoMallin([{ barkodi: '1', emri: 'Ujë', sasia: 2, kategoriaId: 'f' }], [{ id: 'f', emri: 'Pije' }]);
  await prit(2900);
  ok(D.thirrje.map(x => x[0] + ':' + x[1]).join() === 'afatet:g1,malli:g1', '2. u dërguan te g1', D.thirrje.map(x => x[0] + ':' + x[1]));
  // ---------- 2+3. Kalimi te g2 ----------
  D.thirrje.length = 0;
  D.cb.malli = null;
  D.cb.grupi({ gjendja: 'anetar', grupi: 'g2', roli: 'anetar', hyriSe: 200 });
  D.cb.anetaret([{ uid: 'u1', emri: 'arta' }, { uid: 'u2', emri: 'besa' }]);
  ok(D.K.malliIKolegeve().length === 0, '2. malli i grupit të vjetër s\'mbetet te grupi i ri');
  await prit(2900);
  ok(D.thirrje.map(x => x[0] + ':' + x[1]).sort().join() === 'afatet:g2,malli:g2', '3. grupi i ri i merr edhe afatet edhe mallin', D.thirrje.map(x => x[0] + ':' + x[1]));
  // ---------- 2b. Gabimi i mallit te një grup s'e fik për tjetrin ----------
  D.gab.malli(new Error('x')); const nisM = D.nis.malli;
  D.cb.grupi({ gjendja: 'anetar', grupi: 'g3', roli: 'anetar', hyriSe: 300 });
  ok(D.nis.malli === nisM + 1, '2b. pas gabimit te një grup, malli provohet te grupi tjetër');
  await prit(2900);
  // ---------- 6. Dëgjuesit pas gabimit ----------
  const nA = D.nis.anetaret, nN = D.nis.ngjarjet;
  D.gab.anetaret(new Error('x')); D.gab.ngjarjet(new Error('x')); D.K.hap();
  ok(D.nis.anetaret === nA + 1 && D.nis.ngjarjet === nN + 1, '6. pas një gabimi, hapja e Grupit i provon sërish anëtarët dhe aktivitetin');
  // ---------- 4. I njëjti grup sërish (hyriSe tjetër) ----------
  D.thirrje.length = 0;
  D.cb.grupi({ gjendja: 'anetar', grupi: 'g3', roli: 'anetar', hyriSe: 300 }); await prit(1700);
  ok(!D.thirrje.length, '4. e njëjta anëtarësi: asnjë dërgim i ri');
  ok(JSON.parse(localStorage.getItem('stoku:ekipa:anetaresia')).hyriSe === 300, '4. koha e hyrjes ruhet në pajisje');
  const D2 = krijo('u1', 'arta'); // Stoku u hap sërish; ndërkohë u largua dhe u kthye te g3 nga një pajisje tjetër
  D2.K.nisGjithmone(); D2.K.publikoAfatet([{ id: 'a', emri: 'Kos', data: '2027-01-01', m: 'm1' }]); D2.K.publikoMallin([{ barkodi: '1', emri: 'Ujë', sasia: 2, kategoriaId: 'f' }], [{ id: 'f', emri: 'Pije' }]);
  D2.cb.grupi({ gjendja: 'anetar', grupi: 'g3', roli: 'anetar', hyriSe: 999 });
  await prit(2900);
  ok(D2.thirrje.map(x => x[0] + ':' + x[1]).sort().join() === 'afatet:g3,malli:g3', '4. i futur sërish në të njëjtin grup: dërgohen prapë', D2.thirrje.map(x => x[0]));
  const D3 = krijo('u1', 'arta');
  D3.K.nisGjithmone(); D3.K.publikoAfatet([{ id: 'a', emri: 'Kos', data: '2027-01-01', m: 'm1' }]); D3.K.publikoMallin([{ barkodi: '1', emri: 'Ujë', sasia: 2, kategoriaId: 'f' }], [{ id: 'f', emri: 'Pije' }]);
  D3.cb.grupi({ gjendja: 'anetar', grupi: 'g3', roli: 'anetar', hyriSe: 999 });
  await prit(2900);
  ok(!D3.thirrje.length, '4. hapja tjetër pa ndryshime: asgjë s\'dërgohet kot', D3.thirrje.length);
  // ---------- 5. Llogari tjetër në të njëjtën pajisje ----------
  D3.thirrje.length = 0;
  D3.K.publikoMallin([{ barkodi: '9', emri: 'Sekreti i Artës', sasia: 1 }], []); D3.K.publikoAfatet([{ id: 'z', emri: 'Sekreti i Artës', data: '2027-02-02' }]);
  D3.K.ndalGjithmone(); D3.uid = 'u7'; D3.emri = 'zana';
  D3.K.nisGjithmone(); D3.cb.grupi({ gjendja: 'anetar', grupi: 'g7', roli: 'anetar', hyriSe: 5 });
  await prit(2900);
  ok(!D3.thirrje.length, '5. pas daljes, malli dhe afatet e llogarisë së parë s\'dërgohen në emër të së dytës', D3.thirrje);
  // ---------- 7. Administratori e heq një afat të një kolegu: emri i marketit mbetet ----------
  D3.K.gj.admin = true;
  D3.ndryshoAdmin = { afatet: [{ id: 'k1', emri: 'Kos', data: '2020-01-01', m: 'm1' }, { id: 'k2', emri: 'Djathë', data: '2027-01-01', m: 'm1' }], marketet: [{ id: 'm1', emri: 'Marketi A' }, null], produktet: [], foldera: [] };
  const r = await D3.K.adminNdryshoAfatin({ id: 'k1', pronariUid: 'u8', pronariEmri: 'vesa', emri: 'Kos' }, 'hequr');
  const pub = D3.thirrje.filter(x => x[0] === 'afatetPer')[0];
  ok(r.ok && pub && pub[2].length === 2 && pub[2].every(x => x.mk === 'Marketi A'), '7. përmbledhja e publikuar i ka emrat e marketeve', pub && pub[2]);
  // ---------- 8. Fotot: kërkohen vetëm uid-të që i njeh pajisja ----------
  const F = EK.Fotot, LS = global.localStorage;
  let nPanjohur = 0; global.window = { dispatchEvent: e => { if (e.type === 'stoku-fotot-panjohur') nPanjohur++; } }; global.Event = class { constructor(t) { this.type = t; } };
  const el = { getAttribute() { return null; }, setAttribute() {}, removeAttribute() {}, classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } }, style: {}, querySelector() { return null; }, appendChild() {}, textContent: '' };
  // kopja e versioneve para v384: lista globale e krejt përdoruesve
  F.vendosIndeksin({ iHuaj1: 1, iHuaj2: 2, k1: 5 });
  F.perLlogarine('une');
  ok(F.kaFoto({ uid: 'k1' }) && LS.getItem('stoku:fotot:uid') === 'une', '8. hera e parë pas v383: fotot s\'zhduken para përgjigjes së serverit (p.sh. pa internet)');
  F.vendosEmrat([{ uid: 'une', emri: 'vetja' }, { uid: 'k1', emri: 'arta' }, { uid: 'k2', emri: 'besa' }]);
  const l1 = F.uidetPerServer('une');
  ok(l1[0] === 'une' && l1.length === 3 && l1.includes('k1') && l1.includes('k2'), '8. vetja + kolegët e njohur', l1);
  F.ngaServeri(l1, { k1: 11 });
  ok(F.kaFoto({ uid: 'k1' }) && !F.kaFoto({ uid: 'k2' }), '8. përgjigjja e parë');
  ok(!F.kaFoto({ uid: 'iHuaj1' }) && LS.getItem('stoku:fotot:indeksi') === '{"k1":11}', '8. dhe lista e vjetër e krejt përdoruesve hiqet nga pajisja', LS.getItem('stoku:fotot:indeksi'));
  F.apliko(el, { uid: 'k1', emri: 'arta' }); F.apliko(el, 'besa'); await prit(900);
  ok(nPanjohur === 0, '8. një person tashmë i kërkuar s\'nis kërkesë të re', nPanjohur);
  F.apliko(el, { uid: 'iRi5', emri: 'dita' }); F.apliko(el, { uid: 'iRi6', emri: 'era' }); await prit(950);
  ok(nPanjohur === 1 && F.uidetPerServer('une').includes('iRi5') && F.uidetPerServer('une').includes('iRi6'), '8. dy persona të rinj në ekran: një kërkesë e vetme me të dy', [nPanjohur, F.uidetPerServer('une')]);
  F.ngaServeri(['une', 'iRi5', 'iRi6'], { iRi5: 7 });
  ok(F.kaFoto({ uid: 'iRi5' }) && F.kaFoto({ uid: 'k1' }), '8. përgjigjet e tjera s\'i heqin ata që s\'u kërkuan');
  F.ngaServeri(['k1'], {}); ok(!F.kaFoto({ uid: 'k1' }), '8. kush e hoqi foton: del pa foto');
  // një grup shumë i madh: secili kërkohet një herë, pa rreth pa fund
  nPanjohur = 0; let kerkesa = 0; const krejt = Array.from({ length: 400 }, (_, i) => 'm' + i), kerkuar = new Set();
  const vizato = () => krejt.forEach(u => F.apliko(el, { uid: u, emri: 'p' + u }));
  vizato();
  while (kerkesa < 12) { await prit(850); if (!nPanjohur) break; nPanjohur = 0; kerkesa++; const l = F.uidetPerServer('une'); l.forEach(u => kerkuar.add(u)); if (l.length > 150) { ok(false, '8. mbi kufirin'); break; } F.ngaServeri(l, {}); vizato(); }
  ok(kerkesa <= 6 && krejt.every(u => kerkuar.has(u)), '8. 400 persona në ekran: secili u kërkua, kërkesat mbarojnë vetë', [kerkesa, kerkuar.size]);
  ok(!F.uidetPerServer('a,b&x=1').some(u => /[^A-Za-z0-9_-]/.test(u)), '8. vetëm uid të vlefshme në adresë');
  F.vendosEmrat([{ uid: 'uc', emri: 'constructor' }]); ok(F.uidPer('constructor') === 'uc' && F.uidPer('toString') === '' && F.uidPer('valueof') === '', '8. emri "constructor" s\'përzihet me objektin');
  F.apliko(el, { uid: 'dikush', emri: 'x' }); F.ngaServeri(null, { a: 1, b: 2 }); nPanjohur = 0; F.apliko(el, { uid: 'krejtIRi', emri: 'x' }); await prit(900);
  ok(nPanjohur === 0 && F.kaFoto({ uid: 'a' }), '8. administratori i ka marrë krejt: asnjë kërkesë shtesë', nPanjohur);
  F.perLlogarine('tjetri');
  ok(F.uidetPerServer('tjetri').join() === 'tjetri' && !F.kaFoto({ uid: 'a' }) && LS.getItem('stoku:fotot:emrat') === '{}', '8. llogari tjetër në të njëjtën pajisje: emrat dhe fotot e së parës hiqen');
  console.log(g ? '\n' + g + ' GABIME' : '\nKREJT OK'); process.exit(g ? 1 : 0);
})();
