// v384 (kontrolli i plotë i sigurisë): lejet s'i fshin dot vetë llogaria e kufizuar, emri i llogarisë vetëm nga domeni i Stoku-t, administratori i
// sheh skedarët dhe pajisjet e dikujt vetëm kur ajo llogari po fshihet. Kundër emulatorit të vërtetë (bash teste/emu/nis.sh).
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc, getDocs, deleteDoc, collection, writeBatch } from 'firebase/firestore';
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url);
const { rregullat } = req('./rregullat.js');
const ADM = 'USfaW6Lbm3dbxEF95aKMKadIaok1';
const env = await initializeTestEnvironment({ projectId: 'stoku-s384-' + Date.now(), firestore: { host: '127.0.0.1', port: 8089, rules: rregullat() } });
let gab = 0; const ok = (k, m) => { if (!k) gab++; console.log((k ? 'OK    ' : 'GABIM ') + m); };
const db = (u, em) => env.authenticatedContext(u, { email: em }).firestore();
const B = db('u2', 'besa@stoku-app.local'), A = db(ADM, 'duli96@stoku-app.local'), C = db('u3', 'cima@stoku-app.local');
const leje = p => p.then(() => true, () => false);
await env.withSecurityRulesDisabled(async c => {
  const f = c.firestore(), s = (p, v) => setDoc(doc(f, p), v);
  await s('lejet/u2', { lejet: { afatetAI: false }, emri: 'besa' });
  await s('grupet/g1', { emri: 'Grupi', pronarUid: 'u1', pronarEmri: 'drini', krijuarSe: 1 });
  await s('grupet/g1/anetaret/u1', { emri: 'drini', roli: 'pronar' });
  await s('dyqane/u2/skedaret/s1', { emri: 'a.xlsx' }); await s('dyqane/u2/skedaret/s1/pjeset/0', { i: 0 });
  await s('perdoruesit/u2/pajisjet/d1', { emri: 'Telefoni', lloji: 'tel' });
});
// 1. Lejet
ok(!(await leje(deleteDoc(doc(B, 'lejet/u2')))), '1. llogaria me leje të kufizuara s\'e fshin dot vetë dokumentin e lejeve');
ok(!(await leje(setDoc(doc(B, 'lejet/u2'), { lejet: {} }))), '1. as s\'e ndryshon dot');
ok(!(await leje(deleteDoc(doc(C, 'lejet/u2')))), '1. as një llogari tjetër');
// 2. Emri i llogarisë vetëm nga "@stoku-app.local"
for (const [em, m] of [['duli96@x.com', 'domen tjetër'], ['duli96@stoku-app.local.x.com', 'domen që nis njësoj'], ['duli96@xstoku-app.local', 'domen që mbaron njësoj'], ['duli96@stoku-appxlocal', 'pika si çdo shenjë']]) {
  const H = db('u9', em), t = Date.now();
  ok(!(await leje(setDoc(doc(H, 'emrat/duli96'), { uid: 'u9', ndryshuarSe: t }))), '2. ' + m + ': s\'e zë dot emrin "duli96"');
  ok(!(await leje(setDoc(doc(H, 'kerkesat_grupi/g1_u9'), { gid: 'g1', grupiEmri: 'Grupi', uid: 'u9', emri: 'duli96', koha: t }))), '2. ' + m + ': s\'kërkon dot hyrje në grup si "duli96"');
  ok(!(await leje(setDoc(doc(H, 'perdoruesit/u9'), { perdoruesi: 'duli96', kycurSe: t }))), '2. ' + m + ': profili s\'del dot si "duli96"');
  const b = writeBatch(H); b.set(doc(H, 'grupet/gx'), { emri: 'Stoku', pronarUid: 'u9', pronarEmri: 'duli96', krijuarSe: t }); b.set(doc(H, 'grupet/gx/anetaret/u9'), { emri: 'duli96', roli: 'pronar', hyriSe: t });
  ok(!(await leje(b.commit())), '2. ' + m + ': s\'hap dot grup si "duli96"');
}
{
  const E = db('u5', 'era.k-1@stoku-app.local'), t = Date.now(); // llogari e zakonshme (pikë, vizë, numër)
  ok(await leje(setDoc(doc(E, 'emrat/era.k-1'), { uid: 'u5', ndryshuarSe: t })), '2. llogaria e zakonshme e zë emrin e vet');
  ok(await leje(setDoc(doc(E, 'perdoruesit/u5'), { perdoruesi: 'era.k-1', kycurSe: t })), '2. dhe profilin e vet');
  ok(await leje(setDoc(doc(E, 'kerkesat_grupi/g1_u5'), { gid: 'g1', grupiEmri: 'Grupi', uid: 'u5', emri: 'era.k-1', koha: t })), '2. dhe kërkon hyrje në grup');
  const b = writeBatch(E); b.set(doc(E, 'grupet/g5'), { emri: 'I imi', pronarUid: 'u5', pronarEmri: 'era.k-1', krijuarSe: t }); b.set(doc(E, 'grupet/g5/anetaret/u5'), { emri: 'era.k-1', roli: 'pronar', hyriSe: t });
  ok(await leje(b.commit()), '2. dhe e hap grupin e vet');
}
// 3. Skedarët dhe pajisjet: administratori vetëm kur llogaria po fshihet
const L = [['skedarët', 'dyqane/u2/skedaret', 's1'], ['copat', 'dyqane/u2/skedaret/s1/pjeset', '0'], ['pajisjet', 'perdoruesit/u2/pajisjet', 'd1']];
for (const [m, k, i] of L) ok(!(await leje(getDocs(collection(A, k)))) && !(await leje(getDoc(doc(A, k, i)))) && !(await leje(deleteDoc(doc(A, k, i)))), '3. administratori s\'i sheh dhe s\'i fshin ' + m + ' e një llogarie që ekziston');
await setDoc(doc(A, 'ekipa_fshire/u2'), { emri: 'besa', fshireSe: Date.now(), fshireNga: 'duli96' });
for (const [m, k] of L) ok(!(await leje(getDocs(collection(C, k)))), '3. një llogari tjetër s\'i sheh ' + m + ' as pas fshirjes');
for (const [m, k, i] of L.slice().sort((x, y) => (x[0] === 'copat' ? -1 : y[0] === 'copat' ? 1 : 0))) ok((await leje(getDocs(collection(A, k)))) && (await leje(deleteDoc(doc(A, k, i)))), '3. pas shënimit "e fshirë" administratori i fshin ' + m);
// 1b. Kur llogaria po fshihet, lejet i fshin edhe vetë
ok(await leje(deleteDoc(doc(B, 'lejet/u2'))), '1b. llogaria që po fshihet i heq edhe lejet e veta');
await env.cleanup();
console.log(gab ? 'GABIME: ' + gab : 'KREJT OK');
process.exit(gab ? 1 : 0);
