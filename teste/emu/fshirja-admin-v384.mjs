// v384: administratori i Stoku-t e fshin një llogari (ekipa.js fshijLlogarine) kundër emulatorit të vërtetë me rregullat nga SHENIME.md
// (bash teste/emu/nis.sh): s'mbetet asnjë gjurmë (skedarët për PC-në me copat, "Pajisjet e mia", grupi ku ishte i vetmi), kolegët s'preken.
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, getDoc, getDocs, setDoc, addDoc, deleteDoc, collection, query, where, orderBy, limit, onSnapshot, writeBatch } from 'firebase/firestore';
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url);
globalThis.localStorage = { _m: {}, getItem(k) { return k in this._m ? this._m[k] : null; }, setItem(k, v) { this._m[k] = String(v); }, removeItem(k) { delete this._m[k]; } };
const EK = req('../../ekipa.js');
const { rregullat } = req('./rregullat.js');
const env = await initializeTestEnvironment({ projectId: 'stoku-fa384-' + Date.now(), firestore: { host: '127.0.0.1', port: 8089, rules: rregullat() } });
const fetchV = globalThis.fetch, thirrjet = [];
globalThis.fetch = async (u, o) => { if (!String(u).includes('workers.dev') && !String(u).includes('stoku')) return fetchV(u, o); thirrjet.push([u, o && o.body]); return { ok: true, status: 200, json: async () => ({ ok: true }) }; };
const FS = { doc, getDoc, getDocs, setDoc, addDoc, deleteDoc, collection, query, where, orderBy, limit, onSnapshot, writeBatch };
let gab = 0; const ok = (k, m, x) => { if (!k) gab++; console.log((k ? 'OK    ' : 'GABIM ') + m + (x !== undefined ? '  → ' + JSON.stringify(x) : '')); };
const ADM = EK.ADMIN_UID;
const dbU = (u, em) => env.authenticatedContext(u, { email: em + '@stoku-app.local' }).firestore();
const cloud = (u, em) => EK.krijoCloud(FS, dbU(u, em), { currentUser: { uid: u, email: em + '@stoku-app.local', getIdToken: async () => 't' } }, 'pc');
const ka = async p => { let r; await env.withSecurityRulesDisabled(async c => { const s = await getDoc(doc(c.firestore(), p)); r = s.exists() ? s.data() : null; }); return r; };
await env.withSecurityRulesDisabled(async c => {
  const d = c.firestore(), s = (p, v) => setDoc(doc(d, p), v);
  await s('perdoruesit/' + ADM, { perdoruesi: 'duli96' });
  // g1: u1 admin i grupit, u2 anëtar
  await s('grupet/g1', { emri: 'Market 1', pronarUid: 'u1', pronarEmri: 'arta', krijuarSe: 1 }); await s('grupet_publike/g1', { emri: 'Market 1', pronarEmri: 'arta', ndryshuarSe: 1 });
  await s('grupet/g1/anetaret/u1', { emri: 'arta', roli: 'pronar', hyriSe: 1 }); await s('grupet/g1/anetaret/u2', { emri: 'besa', roli: 'anetar', hyriSe: 2 });
  await s('perdoruesit/u1', { perdoruesi: 'arta', grupi: 'g1' }); await s('emrat/arta', { uid: 'u1', ndryshuarSe: 1 });
  await s('perdoruesit/u2', { perdoruesi: 'besa', grupi: 'g1' }); await s('emrat/besa', { uid: 'u2', ndryshuarSe: 1 });
  // u4: i vetmi te g4, me krejt llojet e të dhënave
  await s('grupet/g4', { emri: 'Vetëm', pronarUid: 'u4', pronarEmri: 'dita', krijuarSe: 1 }); await s('grupet_publike/g4', { emri: 'Vetëm', pronarEmri: 'dita', ndryshuarSe: 1 });
  await s('grupet/g4/anetaret/u4', { emri: 'dita', roli: 'pronar', hyriSe: 1 });
  await s('grupet/g4/feed/e1', { uid: 'u4', emri: 'dita' }); await s('grupet/g4/kujtesa/p0', { p: {} }); await s('grupet/g4/push/u4_a', { uid: 'u4' });
  await s('grupet/g4/afatet/u4', { l: [] }); await s('grupet/g4/malli/u4', { uid: 'u4', p: [] });
  await s('ftesat/g4_u9', { gid: 'g4', uid: 'u9', perdoruesi: 'zana' }); await s('kerkesat_grupi/g4_u8', { gid: 'g4', uid: 'u8', emri: 'tana' });
  await s('ftesat/g1_u4', { gid: 'g1', uid: 'u4', perdoruesi: 'dita' }); await s('kerkesat_grupi/g1_u4', { gid: 'g1', uid: 'u4', emri: 'dita' });
  await s('perdoruesit/u4', { perdoruesi: 'dita', grupi: 'g4' }); await s('perdoruesit/u4/njoftimet/n1', { uid: 'u1' }); await s('perdoruesit/u4/pajisjet/d1', { emri: 'Telefoni' }); await s('perdoruesit/u4/pajisjet/d2', { emri: 'Kompjuteri' });
  await s('dyqane/u4', { v: 1 }); await s('dyqane/u4/pjeset/p0', { x: 1 }); await s('dyqane/u4/fletet/f1', { x: 1 });
  await s('dyqane/u4/skedaret/s1', { emri: 'a.xlsx' }); await s('dyqane/u4/skedaret/s1/pjeset/0', { i: 0 }); await s('dyqane/u4/skedaret/s1/pjeset/1', { i: 1 }); await s('dyqane/u4/skedaret/s2', { emri: 'b.pdf' });
  await s('emrat/dita', { uid: 'u4', ndryshuarSe: 1 }); await s('emrat/dita.vjeter', { uid: 'u4', ndryshuarSe: 1 });
  await s('lejet/u4', { lejet: {} }); await s('kujtesa_pritje/u4', { p: {}, emri: 'dita' });
});
const A = cloud(ADM, 'duli96');
// 1. I vetmi në grup: krejt gjurmët fshihen, edhe grupi
const r = await A.fshijLlogarine('u4', 'dita');
const mbet = [];
for (const p of ['grupet/g4', 'grupet_publike/g4', 'grupet/g4/anetaret/u4', 'grupet/g4/feed/e1', 'grupet/g4/kujtesa/p0', 'grupet/g4/push/u4_a', 'grupet/g4/afatet/u4', 'grupet/g4/malli/u4', 'ftesat/g4_u9', 'kerkesat_grupi/g4_u8',
  'ftesat/g1_u4', 'kerkesat_grupi/g1_u4', 'perdoruesit/u4', 'perdoruesit/u4/njoftimet/n1', 'perdoruesit/u4/pajisjet/d1', 'perdoruesit/u4/pajisjet/d2', 'dyqane/u4', 'dyqane/u4/pjeset/p0', 'dyqane/u4/fletet/f1',
  'dyqane/u4/skedaret/s1', 'dyqane/u4/skedaret/s1/pjeset/0', 'dyqane/u4/skedaret/s1/pjeset/1', 'dyqane/u4/skedaret/s2', 'emrat/dita', 'emrat/dita.vjeter', 'lejet/u4', 'kujtesa_pritje/u4']) if (await ka(p)) mbet.push(p);
ok(r.ok && r.mbetur === 0, '1. fshirja ok, asnjë fshirje e refuzuar nga rregullat', r);
ok(!mbet.length, '1. s\'mbeti asnjë gjurmë (edhe skedarët me copat, pajisjet, grupi ku ishte i vetmi)', mbet);
ok(!!(await ka('ekipa_fshire/u4')), '1. shënimi ekipa_fshire mbetet (ia mbyll qasjen)');
ok(!!(await ka('grupet/g1')) && !!(await ka('grupet/g1/anetaret/u1')) && !!(await ka('perdoruesit/u2')), '1. grupet dhe llogaritë e tjera s\'preken');
ok(thirrjet.some(x => /\/admin\/fshi$/.test(x[0]) && JSON.parse(x[1]).uid === 'u4'), '1. Worker: /admin/fshi');
// 2. Admini i grupit me një koleg: grupi mbetet, admin bëhet kolegu
const r2 = await A.fshijLlogarine('u1', 'arta');
ok(r2.ok && r2.mbetur === 0 && !!(await ka('grupet/g1')) && !!(await ka('grupet_publike/g1')) && (await ka('grupet/g1/anetaret/u2')).roli === 'pronar' && !(await ka('grupet/g1/anetaret/u1')), '2. grupi me kolegë mbetet, kolegu bëhet admin', r2);
// 3. Jo-administratori s'mundet
const r3 = await cloud('u2', 'besa').fshijLlogarine('u1', 'arta');
ok(!r3.ok, '3. një llogari e zakonshme s\'fshin dot llogari të tjera', r3);
await env.cleanup();
console.log(gab ? '\n' + gab + ' GABIME' : '\nKREJT OK');
process.exit(gab ? 1 : 0);
