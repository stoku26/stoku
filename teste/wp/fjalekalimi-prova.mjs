// v177 (web v377): emaili i llogarisë (/email/*) dhe fjalëkalimi i harruar me email (/fjalekalimi/*): kodi vetëm te emaili i llogarisë,
// administratori s'merr asgjë, googletest i përjashtuar, hyrja me email, një email = një llogari, 5 prova, kufiri i emailave.
import worker, { ndertoEmailin } from './worker.mjs';
import crypto from 'node:crypto';
let g = 0;
const ok = (k, m, x) => { if (!k) g++; console.log((k ? 'OK  ' : 'GABIM ') + m + (x !== undefined ? '  → ' + JSON.stringify(x) : '')); };
const b64u = b => Buffer.from(b).toString('base64url'), ADMIN = 'USfaW6Lbm3dbxEF95aKMKadIaok1';
const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const jwk = Object.assign(publicKey.export({ format: 'jwk' }), { kid: 'k1', alg: 'RS256' });
const SA = JSON.stringify({ client_email: 'sa@x', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }), project_id: 'stoku-appi' });
const bileta = u => { const n = Math.floor(Date.now() / 1000), h = b64u(JSON.stringify({ alg: 'RS256', kid: 'k1' })), p = b64u(JSON.stringify({ iss: 'https://securetoken.google.com/stoku-appi', aud: 'stoku-appi', sub: u, iat: n - 10, exp: n + 3600 })); return h + '.' + p + '.' + b64u(crypto.sign('RSA-SHA256', Buffer.from(h + '.' + p), privateKey)); };
const kv = { async get() { return null; }, async put() {}, async delete() {} };
const env = { VAPID_PUBLIC: 'x', VAPID_PRIVATE: 'y', FCM_SA: SA, FOTO: kv, RESEND_API_KEY: 're_prove' };
const LL = { uA: ['agim', 'sekret1'], uB: ['blerta', 'sekret2'], uG: ['googletest', 'google1'], uN: ['ndalur', 'sekret3'], uF: ['fshire', 'sekret4'], [ADMIN]: ['duli96', 'admin11'] };
const db = new Map(), ver = new Map(); let verN = 0, emailat = [], push = 0, resendi = 200;
const I = n => ({ integerValue: String(n) });
db.set('ekipa_fshire/uF', {});
const FSB = 'https://firestore.googleapis.com/v1/projects/stoku-appi/databases/(default)/documents';
const J = (o, s) => new Response(JSON.stringify(o), { status: s || 200 });
globalThis.fetch = async (url, opt = {}) => {
  url = String(url); const m = opt.method || 'GET', b = typeof opt.body === 'string' && opt.body[0] === '{' ? JSON.parse(opt.body) : null;
  if (url.includes('securetoken@system')) return J({ keys: [jwk] });
  if (url === 'https://oauth2.googleapis.com/token') return J({ access_token: 'AT', expires_in: 3600 });
  if (url === 'https://api.resend.com/emails') { if (opt.headers.Authorization !== 'Bearer re_prove') return J({}, 401); if (resendi === 200) emailat.push(b); return J({ id: 'e' }, resendi); }
  if (url.includes(':signInWithPassword')) { const u = Object.values(LL).find(x => x[0] + '@stoku-app.local' === b.email); return u && u[1] === b.password ? J({ localId: 'x' }) : J({ error: { message: 'INVALID_LOGIN_CREDENTIALS' } }, 400); }
  if (url.includes('/accounts:')) {
    if (url.endsWith(':lookup')) { const uid = b.localId ? b.localId[0] : Object.keys(LL).find(k => LL[k][0] + '@stoku-app.local' === b.email[0]); return J(LL[uid] ? { users: [{ localId: uid, email: LL[uid][0] + '@stoku-app.local', disabled: uid === 'uN' }] } : {}); }
    if (b.password === 'dobet1') return J({ error: { message: 'WEAK_PASSWORD' } }, 400);
    LL[b.localId][1] = b.password; return J({});
  }
  if (url === FSB + ':runQuery') { const e = b.structuredQuery.where.fieldFilter.value.stringValue; return J([...db].filter(([k, v]) => k.startsWith('llogariaEmail/') && v.email.stringValue === e).map(([k, v]) => ({ document: { name: 'x/' + k, fields: v } })).concat([{ readTime: 't' }])); }
  if (url.startsWith(FSB)) {
    const U = new URL(url), rr = decodeURIComponent(url.slice(FSB.length + 1).split('?')[0]); await new Promise(z => setTimeout(z, 1));
    if (m === 'GET') return db.has(rr) ? J({ fields: db.get(rr), updateTime: ver.get(rr) || 't0' }) : J({}, 404);
    if (m === 'DELETE') { db.delete(rr); return J({}); }
    const k = U.searchParams.get('currentDocument.updateTime');
    if ((k !== null && (ver.get(rr) || 't0') !== k) || (U.searchParams.get('currentDocument.exists') === 'false' && db.has(rr))) return J({}, 400);
    db.set(rr, b.fields); ver.set(rr, 't' + (++verN)); return J({ updateTime: ver.get(rr) });
  }
  if (/fcm\.googleapis|push\.test/.test(url)) { push++; return J({}); }
  return J({}, 500);
};
const thirr = async (rruga, trup, uid, e = env, metoda = 'POST') => {
  const h = { Origin: 'https://stoku.site', 'Content-Type': 'application/json' }; if (uid) h.Authorization = 'Bearer ' + bileta(uid);
  const r = await worker.fetch(new Request('https://w.test' + rruga, { method: metoda, headers: h, body: metoda === 'POST' ? JSON.stringify(trup) : undefined }), e, {});
  return [r.status, await r.json().catch(() => null)];
};
const kodi = () => (emailat[emailat.length - 1].text.match(/\n(\d{6})\n/) || [])[1];
const lire = uid => db.delete('emailKufiri/' + uid); // sikur të kishte kaluar koha
const gabim = k => k === '000000' ? '111111' : '000000';
let st, j;
// 0
[st, j] = await thirr('/', null, null, env, 'GET'); ok(j.versioni >= 177 && j.email === true, '0. versioni 177+, email: true');
[st, j] = await thirr('/email/gjendja', {}); ok(st === 401, '0b. pa hyrje → 401');
// 1. gjendja
[st, j] = await thirr('/email/gjendja', {}, 'uA'); ok(j.ok && j.email === '' && !j.verifikuar && j.duhet === true, '1. pa email: duhet', j);
[st, j] = await thirr('/email/gjendja', {}, 'uG'); ok(j.ok && j.duhet === false, '1b. googletest: s\'i kërkohet', j);
[st, j] = await thirr('/email/vendos', { email: 'g@x.com' }, 'uG'); ok(st === 403 && !emailat.length, '1c. googletest s\'vendos email', j);
// 2. shtimi dhe verifikimi
for (const e of ['', 'abc', 'a@b', 'a b@x.com', 'agim@stoku-app.local', '<a>@x.com']) { [st, j] = await thirr('/email/vendos', { email: e }, 'uA'); ok(st === 400 && j.arsye === 'email', '2. email i pavlefshëm: ' + JSON.stringify(e)); }
[st, j] = await thirr('/email/vendos', { email: ' Agim@Gmail.com ', gjuha: 'sq' }, 'uA');
ok(j.ok && j.email === 'agim@gmail.com' && emailat.length === 1 && emailat[0].to[0] === 'agim@gmail.com' && emailat[0].from === 'Stoku <noreply@stoku.site>' && /Konfirmo emailin/.test(emailat[0].html) && emailat[0].subject.startsWith(kodi()), '2b. kodi me email, shqip', [j, emailat[0].subject]);
ok(!JSON.stringify([...db]).includes(kodi()), '2c. kodi ruhet vetëm si hash');
[st, j] = await thirr('/email/vendos', { email: 'agim@gmail.com' }, 'uA'); ok(st === 429 && j.arsye === 'prit' && j.prit > 0, '2d. menjëherë sërish: prit', j);
[st, j] = await thirr('/email/verifiko', { kodi: gabim(kodi()) }, 'uA'); ok(st === 400 && j.mbetur === 4, '2e. kod i gabuar', j);
// hyrja me email para verifikimit
[st, j] = await thirr('/email/hyr', { email: 'AGIM@gmail.com', fjalekalimi: 'sekret1' }); ok(j.ok && j.emri === 'agim', '3. hyrja me email (ende i paverifikuar)', j);
[st, j] = await thirr('/email/hyr', { email: 'agim@gmail.com', fjalekalimi: 'gabim12' }); const g1 = JSON.stringify([st, j]);
[st, j] = await thirr('/email/hyr', { email: 'nukka@gmail.com', fjalekalimi: 'gabim12' }); ok(st === 401 && g1 === JSON.stringify([st, j]) && !/agim/.test(g1), '3b. fjalëkalim i gabuar = email që s\'ekziston (pa treguar emrin)', j);
[st, j] = await thirr('/email/verifiko', { kodi: kodi() }, 'uA'); ok(j.ok && j.verifikuar, '4. verifikimi', j);
[st, j] = await thirr('/email/gjendja', {}, 'uA'); ok(j.verifikuar === true && j.email === 'agim@gmail.com', '4b. gjendja: i verifikuar', j);
[st, j] = await thirr('/email/vendos', { email: 'agim@gmail.com' }, 'uB'); ok(st === 409 && j.arsye === 'zene', '4c. një email = një llogari', j);
[st, j] = await thirr('/email/verifiko', { kodi: '123456' }, 'uA'); ok(st === 410, '4d. kodi s\'vlen dy herë', j);
// 5. ndërrimi: i vjetri vlen derisa të konfirmohet i riu
lire('uA'); [st, j] = await thirr('/email/vendos', { email: 'agim2@gmail.com', gjuha: 'en' }, 'uA'); const kN = kodi();
ok(j.ok && /Confirm your email/.test(emailat[emailat.length - 1].html), '5. emaili në anglisht');
[st, j] = await thirr('/email/gjendja', {}, 'uA'); ok(j.email === 'agim@gmail.com' && j.verifikuar, '5b. i vjetri mbetet', j);
await thirr('/email/verifiko', { kodi: kN }, 'uA'); [st, j] = await thirr('/email/gjendja', {}, 'uA'); ok(j.email === 'agim2@gmail.com' && [...db.keys()].filter(k => k.startsWith('emailet/')).length === 1, '5c. i riu u konfirmua, i vjetri u lirua', j);
// 6. fjalëkalimi i harruar
const kerko = (emri, x) => thirr('/fjalekalimi/kerko', Object.assign({ emri, v: 2 }, x));
[st, j] = await kerko('a b'); ok(st === 400 && j.arsye === 'emri', '6. emër i pavlefshëm');
for (const e of ['nukka', 'fshire', 'ndalur']) { [st, j] = await kerko(e); ok(st === 404 && j.arsye === 's-ekziston', '6b. s\'ekziston: ' + e); }
let n = emailat.length;
[st, j] = await kerko('blerta'); ok(st === 409 && j.arsye === 'pa-email', '6c. llogari pa email', j);
[st, j] = await thirr('/fjalekalimi/kerko', { emri: 'blerta' }); ok(j.arsye === 'pa-sherbim', '6d. aplikacioni i vjetër: mesazh që e kupton', j);
[st, j] = await kerko('googletest'); ok(j.arsye === 'pa-email' && emailat.length === n, '6e. googletest: asnjë email', j);
[st, j] = await kerko('nukka@gmail.com'); ok(j.ok && !j.email && emailat.length === n, '6f. email i panjohur: përgjigje e njëjtë, pa email', j);
lire('uA'); [st, j] = await kerko(' Agim ', { gjuha: 'sq' });
let e = emailat[emailat.length - 1], k = kodi();
ok(j.ok && j.email === 'ag•••@gmail.com' && e.to[0] === 'agim2@gmail.com' && /Fjalëkalimi i ri/.test(e.html) && e.html.includes('https://stoku.site/#/rivendos/agim/' + k), '6g. kodi me email, shqip, me buton', [j, e.subject]);
ok(![...db.keys()].some(x => x.includes('njoftimet')) && push === 0, '6h. administratori s\'merr as njoftim as push');
[st, j] = await thirr('/fjalekalimi/verifiko', { emri: 'agim', kodi: k }); ok(j.ok && j.emri === 'agim', '6i. kodi i saktë', j);
[st, j] = await thirr('/fjalekalimi/ndrysho', { emri: 'agim', kodi: k, fjalekalimi: '123' }); ok(j.arsye === 'i-dobet', '6j. i shkurtër');
[st, j] = await thirr('/fjalekalimi/ndrysho', { emri: 'agim', kodi: k, fjalekalimi: 'dobet1' }); ok(j.arsye === 'i-dobet', '6k. Firebase: i dobët');
[st, j] = await thirr('/fjalekalimi/ndrysho', { emri: 'agim', kodi: k, fjalekalimi: 'iRi12345' }); ok(j.ok && LL.uA[1] === 'iRi12345' && !db.has('rivendosjet/agim'), '6l. fjalëkalimi u ndryshua, kodi u fshi', j);
[st, j] = await thirr('/fjalekalimi/ndrysho', { emri: 'agim', kodi: k, fjalekalimi: 'tjeter12' }); ok(st === 410 && LL.uA[1] === 'iRi12345', '6m. i njëjti kod s\'vlen dy herë');
lire('uA'); [st, j] = await kerko('agim2@gmail.com', { gjuha: 'en' }); e = emailat[emailat.length - 1]; k = kodi();
ok(j.ok && !j.email && /New password/.test(e.html) && /is your code for a new password/.test(e.subject), '7. me email, anglisht', [j, e.subject]);
[st, j] = await thirr('/fjalekalimi/ndrysho', { emri: 'agim2@gmail.com', kodi: k, fjalekalimi: 'eTreta99' }); ok(j.ok && j.emri === 'agim' && LL.uA[1] === 'eTreta99', '7b. ndryshimi me email kthen emrin për hyrje', j);
// 8. provat: 5 gjithsej, edhe me kod të ri dhe njëkohësisht
lire('uA'); await kerko('agim'); k = kodi();
for (let i = 0; i < 3; i++) await thirr('/fjalekalimi/verifiko', { emri: 'agim', kodi: gabim(k) });
lire('uA'); [st, j] = await kerko('agim'); k = kodi(); ok(j.ok && db.get('rivendosjet/agim').provat.integerValue === '3', '8. kodi i ri i mban provat e gabuara');
const pr = await Promise.all(Array.from({ length: 40 }, () => thirr('/fjalekalimi/verifiko', { emri: 'agim', kodi: gabim(k) })));
ok(pr.filter(x => x[1].mbetur !== undefined).length <= 2, '8b. prova paralele: s\'e kalojnë kufirin');
while (Number(db.get('rivendosjet/agim').provat.integerValue) < 5) await thirr('/fjalekalimi/verifiko', { emri: 'agim', kodi: gabim(k) });
[st, j] = await thirr('/fjalekalimi/verifiko', { emri: 'agim', kodi: k }); ok(st === 429, '8c. pas 5 provave as i sakti s\'vlen', j);
lire('uA'); [st, j] = await kerko('agim'); ok(st === 429 && j.arsye === 'shume-prova' && j.skadon, '8d. kod i ri vetëm pasi të skadojë', j);
db.delete('rivendosjet/agim');
// 9. kufiri ditor, Resend i rënë
db.set('emailKufiri/uA', { dita: { stringValue: new Date().toISOString().slice(0, 10) }, n: I(8), koha: I(0) });
[st, j] = await kerko('agim'); ok(st === 429 && j.arsye === 'shume-emaila', '9. kufiri ditor', j);
lire('uA'); resendi = 500; [st, j] = await kerko('agim'); ok(st === 502 && j.arsye === 'dergimi' && !db.has('rivendosjet/agim'), '9b. Resend s\'punon: mesazh, pa kod të mbetur', j); resendi = 200;
[st, j] = await thirr('/fjalekalimi/kerko', { emri: 'agim', v: 2 }, null, Object.assign({}, env, { KUFIRI_IP: { async limit() { return { success: false }; } } })); ok(st === 429, '9c. kufiri sipas adresës së internetit');
// 10. administratori e shton emailin për dikë; ai e konfirmon vetë me resetim
[st, j] = await thirr('/email/admin', { uid: 'uB', email: 'b@x.com' }, 'uA'); ok(st === 403, '10. vetëm administratori');
[st, j] = await thirr('/email/admin', { uid: 'uB', email: 'Blerta@x.com' }, ADMIN); ok(j.ok && !j.verifikuar, '10b. administratori e shton', j);
[st, j] = await thirr('/email/admin', { uid: 'uA', email: 'tjeter@x.com' }, ADMIN); ok(st === 409 && j.arsye === 'ka-email', '10c. emailin e verifikuar s\'e ndërron dot', j);
[st, j] = await kerko('blerta'); await thirr('/fjalekalimi/ndrysho', { emri: 'blerta', kodi: kodi(), fjalekalimi: 'blerta99' }); [st, j] = await thirr('/email/gjendja', {}, 'uB'); ok(LL.uB[1] === 'blerta99' && j.verifikuar, '10d. resetimi e konfirmon emailin', j);
// 10e. SIGURIA (pronari: "mos me i shku kodi njejt krejtve"): 600 llogari kërkojnë kodin; secila merr të vetin, i njërit s'vlen për tjetrin
{
  for (let i = 0; i < 600; i++) { LL['p' + i] = ['prove' + i, 'fjalekalim' + i]; db.set('llogariaEmail/p' + i, { email: { stringValue: 'p' + i + '@x.com' }, verifikuar: { booleanValue: true } }); db.set('rivendosjet/tjera' + i, {}); db.delete('rivendosjet/tjera' + i); }
  const para = emailat.length; await Promise.all(Array.from({ length: 600 }, (_, i) => kerko('prove' + i)));
  const te = emailat.slice(para), kod = new Map(te.map(x => [x.to[0], x.text.match(/\n(\d{6})\n/)[1]])), v = [...kod.values()], num = {}; v.forEach(x => { num[x] = (num[x] || 0) + 1; });
  ok(te.length === 600 && kod.size === 600 && new Set(v).size >= 595 && Math.max(...Object.values(num)) <= 2, '10e. 600 llogari: kode të ndryshme (dy njësoj vetëm rastësisht)', { teNdryshme: new Set(v).size });
  const shif = Array(10).fill(0); v.join('').split('').forEach(x => shif[x]++); ok(Math.min(...shif) > 270 && Math.max(...shif) < 450, '10f. shifrat e shpërndara njëtrajtësisht', shif);
  ok(te.every(x => x.to.length === 1 && x.text.includes('"prove' + x.to[0].slice(1).split('@')[0] + '"') && !x.cc && !x.bcc), '10g. çdo email shkon vetëm te pronari i llogarisë');
  let hyri = 0; for (let i = 0; i < 100; i++) { const tj = kod.get('p' + ((i + 1) % 600) + '@x.com'); if (tj === kod.get('p' + i + '@x.com')) continue; const [, r1] = await thirr('/fjalekalimi/ndrysho', { emri: 'prove' + i, kodi: tj, fjalekalimi: 'hakeri99' }); if (r1.ok) hyri++; }
  ok(hyri === 0 && !Object.values(LL).some(x => x[1] === 'hakeri99'), '10h. kodi i njërit s\'ia ndryshon fjalëkalimin tjetrit (100 prova)');
  const k1 = kod.get('p200@x.com'); lire('p200'); await kerko('prove200'); const k2 = kodi(); [st, j] = await thirr('/fjalekalimi/verifiko', { emri: 'prove200', kodi: k1 });
  ok(k1 !== k2 && !j.ok, '10i. çdo kërkesë jep kod të ri; i vjetri s\'vlen më', [k1 !== k2, j.arsye]);
  const d2 = db.get('rivendosjet/prove200'); d2.skadon = I(Date.now() - 1); [st, j] = await thirr('/fjalekalimi/ndrysho', { emri: 'prove200', kodi: k2, fjalekalimi: 'hakeri99' }); ok(st === 410, '10j. pas 30 minutash kodi s\'vlen');
}
// 11. fshirja e llogarisë
[st, j] = await thirr('/admin/fshi', { uid: 'uA' }, 'uA'); ok(j.ok && j.email === 1 && ![...db.keys()].some(x => /uA/.test(x)) && ![...db].some(([a, v]) => a.startsWith('emailet/') && v.uid.stringValue === 'uA'), '11. fshirja e llogarisë heq edhe emailin', j);
// 12. pamja e emailit
const em = ndertoEmailin('fjalekalimi', 'en', 'a<b', '123456'); ok(em.html.includes('a&lt;b') && !em.html.includes('a<b') && !/—/.test(em.html + ndertoEmailin('verifiko', 'sq', 'x', '1').html), '12. emri i pastruar, pa vizë të gjatë');
console.log(g ? '\n✖ ' + g + ' GABIME' : '\n✔ Krejt në rregull'); process.exit(g ? 1 : 0);
