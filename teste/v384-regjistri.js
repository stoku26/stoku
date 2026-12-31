// v384 (kontrolli i sigurisë): regjistri i përbashkët i produkteve (kujtesa/*, për krejt llogaritë) dhe kujtesa e grupit, pa shfletues.
//  1. një anëtar i grupit të administratorit s'mund ta fusë një produkt (ose një fshirje) si "të kontrolluar" te regjistri përmes grupit;
//  2. dëgjuesi i "Produktet e reja" rinis vetë pas një gabimi; 3. te përdoruesit e tjerë kujtesa e grupit vjen si më parë.
const LS = global.localStorage = { m: {}, getItem(k) { return k in this.m ? this.m[k] : null; }, setItem(k, v) { this.m[k] = String(v); }, removeItem(k) { delete this.m[k]; } };
global.document = { addEventListener() {}, hidden: false, querySelectorAll: () => [] };
const EK = require('../ekipa.js'), AF = require('../afatet.js');
let g = 0; const ok = (k, m, x) => { if (!k) g++; console.log((k ? 'OK    ' : 'GABIM ') + m + (x !== undefined ? '  → ' + JSON.stringify(x).slice(0, 400) : '')); };
const prit = ms => new Promise(r => setTimeout(r, ms));
process.on('uncaughtException', e => { ok(false, 'pa gabime të papritura', String(e && e.stack)); process.exit(1); });

function krijo(uid, emri) {
  const D = { thirrje: [], cb: {}, gab: {}, nis: {}, uid, emri };
  const deg = n => (cb, x, gab) => { D.cb[n] = cb; D.gab[n] = typeof x === 'function' ? x : gab; D.nis[n] = (D.nis[n] || 0) + 1; return () => {}; };
  const ruaj = n => async te => { D.thirrje.push([n, te]); return { ok: true }; };
  const e = {
    nisPranine() {}, ndalPranine() {}, vendosGrupin() {}, dergoNjoftim() {}, shtoNgjarje() {}, eshteAdmin: async () => D.uid === EK.ADMIN_UID,
    degjoGrupin: deg('grupi'), degjoAnetaret: deg('anetaret'), degjoAfatetEEkipes: deg('afatet'), degjoMallinEGrupit: deg('malli'), degjoNgjarjet: deg('ngjarjet'), degjoNjoftimetEPalexuara: deg('njoftimet'),
    publikoAfatet: ruaj('afatet'), publikoMallin: ruaj('malli'), degjoKujtesen: deg('kujtesa'), degjoRegjistrin: deg('regjistri'), degjoPritjet: deg('pritjet'),
    ruajKujtesen: ruaj('kujtesa'), ruajRegjistrin: ruaj('regjistri'), ruajPritjen: ruaj('pritja')
  };
  D.K = EK.krijoKontrollues({ cloud: () => ({ ekipa: e }), uidIm: () => D.uid, emriIm: () => D.emri, afatetEMia: () => [], zbatoHeqjet() {}, njofto: null, ndryshoi() {}, stokuIm: () => ({ produktet: [], foldera: [] }) });
  return D;
}
const pas = Date.now() + 1e6;
// Kujtesa e grupit, siç mund ta shkruante një anëtar me mjete të veta: `s` = "e kontrolluar nga administratori"
const nga = () => ({ 777: { e: 'Emër i rremë', f: '', k: pas, s: 1, n: 'dikush' }, 778: { x: 1, s: 1, k: pas }, 779: { e: 'Kos i kolegut', f: '', k: 5, n: 'besa' }, 780: { e: 'Në pritje', f: '', k: 6, s: 1, r: 1, n: 'duli96' } });
const KJ = AF.kujtesa(), h = () => JSON.parse(LS.getItem(AF.KUJTESA_KEY) || '{}');
(async () => {
  // ---------- 1. Administratori ----------
  const A = krijo(EK.ADMIN_UID, 'duli96');
  KJ.vendosAutorin('duli96', true); // si app-tel.js / app-pc.js
  A.K.nisGjithmone(); A.cb.grupi({ gjendja: 'anetar', grupi: 'g9', roli: 'pronar', hyriSe: 1 }); await prit(50);
  A.cb.kujtesa(nga(), { ngaKopja: true }); // kopja e pajisjes
  A.cb.kujtesa(nga(), {}); A.cb.regjistri({ 778: { e: 'Djathë', f: '', k: 10, s: 1 } }, {});
  KJ.vendos('900', 'Ujë i kontrolluar', ''); // çfarë e ruan vetë administratori (Cilësimet → Stoku)
  await prit(3300);
  const k = h(), te = Object.assign({}, ...A.thirrje.filter(x => x[0] === 'regjistri').map(x => x[1]));
  ok(!k['777'] && k['778'] && k['778'].e === 'Djathë' && !k['778'].x, '1. emri dhe fshirja e rreme nga grupi s\'pranohen', [k['777'], k['778']]);
  ok(k['779'] && k['779'].e === 'Kos i kolegut' && k['780'] && k['780'].r === 1, '1. produktet e kolegëve dhe ato në pritje vijnë si më parë', [k['779'], k['780']]);
  ok(!te['777'] && !te['778'] && !te['779'] && !te['780'] && te['900'] && te['900'].s === 1, '1. te regjistri i përbashkët shkon vetëm çfarë e ruajti administratori', Object.keys(te));
  // ---------- 2. "Produktet e reja" pas një gabimi (pas 1 minute; këtu menjëherë) ----------
  const st0 = global.setTimeout, nP = A.nis.pritjet; let ms60 = 0;
  global.setTimeout = (f, ms, ...a) => { if (ms === 60000) { ms60++; ms = 5; } return st0(f, ms, ...a); };
  A.gab.pritjet(new Error('token')); global.setTimeout = st0; await prit(60);
  ok(nP === 1 && ms60 === 1 && A.nis.pritjet === 2, '2. dëgjuesi i pritjes rinis vetë', [nP, ms60, A.nis.pritjet]);
  A.cb.pritjet([{ id: 'u5', emri: 'dita', p: { 950: { e: 'Biskota', f: '', k: 7, s: 1 } } }]);
  ok(h()['950'] && !h()['950'].s && h()['950'].n === 'dita', '2. dhe produkti i ri del për kontroll (me emrin e autorit, pa `s`)', h()['950']);
  // ---------- 3. Përdorues tjetër ----------
  A.K.ndalGjithmone(); KJ.pastro(); KJ.vendosAutorin('arta', false);
  const B = krijo('u1', 'arta');
  B.K.nisGjithmone(); B.cb.grupi({ gjendja: 'anetar', grupi: 'g9', roli: 'anetar', hyriSe: 1 }); await prit(50); B.cb.kujtesa(nga(), {}); await prit(50);
  ok(h()['777'] && h()['777'].s === 1 && h()['778'].x === 1 && h()['779'].e === 'Kos i kolegut', '3. përdoruesit e tjerë: kujtesa e grupit si më parë', h()['777']);
  console.log(g ? '\n' + g + ' GABIME' : '\nKREJT OK'); process.exit(g ? 1 : 0);
})();
