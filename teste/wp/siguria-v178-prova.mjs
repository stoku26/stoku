// v178 (web v384, kontrolli i plotë i sigurisë): fotot vetëm të personave të njohur, kodet e orës me kufi, emri i llogarisë vetëm nga domeni i
// Stoku-t, orari i vendosur gjatë dërgimit s'humbet, gabimi i KV-së s'e fshin indeksin e as s'e përsërit njoftimin çdo minutë.
import worker, { dergoNjoftimetDitore } from './worker.mjs';
import crypto from 'node:crypto';
let g = 0;
const ok = (k, m, x) => { if (!k) g++; console.log((k ? 'OK  ' : 'GABIM ') + m + (x !== undefined ? '  → ' + JSON.stringify(x) : '')); };
const b64u = b => Buffer.from(b).toString('base64url'), ADMIN = 'USfaW6Lbm3dbxEF95aKMKadIaok1';
const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const jwk = Object.assign(publicKey.export({ format: 'jwk' }), { kid: 'k1', alg: 'RS256' });
const SA = JSON.stringify({ client_email: 'sa@x', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }), project_id: 'stoku-appi' });
const bileta = u => { const n = Math.floor(Date.now() / 1000), h = b64u(JSON.stringify({ alg: 'RS256', kid: 'k1' })), p = b64u(JSON.stringify({ iss: 'https://securetoken.google.com/stoku-appi', aud: 'stoku-appi', sub: u, user_id: u, iat: n - 10, exp: n + 3600 })); return h + '.' + p + '.' + b64u(crypto.sign('RSA-SHA256', Buffer.from(h + '.' + p), privateKey)); };
const v = crypto.createECDH('prime256v1'); v.generateKeys();
const ua = crypto.createECDH('prime256v1'); ua.generateKeys();
const kv = new Map(); let hedhGet = null, hedhPut = null, shkrime = [];
const FOTO = { async get(k, t) { if (hedhGet && hedhGet(k)) throw new Error('KV get() limit exceeded for the day'); const x = kv.get(k); if (x == null) return null; return t === 'json' ? JSON.parse(x) : x; },
  async put(k, x) { if (hedhPut && hedhPut(k)) throw new Error('KV put() limit exceeded for the day'); shkrime.push(k); kv.set(k, x); }, async delete(k) { kv.delete(k); } };
const env = { VAPID_PUBLIC: b64u(v.getPublicKey()), VAPID_PRIVATE: b64u(v.getPrivateKey()), VAPID_SUBJECT: 'mailto:t@stoku.site', FCM_SA: SA, FOTO, RESEND_API_KEY: 're' };
// Firestore: uA + uB te grupi g1; uC pa grup; uD i hequr nga grupi (403); uE: Firestore s'përgjigjet
const FSB = 'https://firestore.googleapis.com/v1/projects/stoku-appi/databases/(default)/documents';
const J = (o, s) => new Response(JSON.stringify(o), { status: s || 200 }), T = s => ({ stringValue: s });
const LL = { uA: 'agim@stoku-app.local', uHuaj: 'hajdut@gmail.com', uRruge: 'a/../../lejet/ub@stoku-app.local', uPrapa: 'agim@stoku-app.local.example.com', uAsh: 'x@stoku-app.local' };
let fs = [], pergjigjjaPush = 201, push = [], gjatePush = null;
globalThis.fetch = async (url, opt = {}) => {
  url = String(url); const m = opt.method || 'GET';
  if (url.includes('securetoken@system')) return J({ keys: [jwk] });
  if (url === 'https://oauth2.googleapis.com/token') return J({ access_token: 'AT', expires_in: 3600 });
  if (url.startsWith('https://push.test')) { push.push(url); if (gjatePush) await gjatePush(url); return new Response('', { status: pergjigjjaPush }); }
  if (url.endsWith('accounts:lookup')) { const u = JSON.parse(opt.body).localId[0]; return J(LL[u] ? { users: [{ localId: u, email: LL[u] }] } : {}); }
  if (url.startsWith(FSB)) {
    const rr = decodeURIComponent(url.slice(FSB.length + 1).split('?')[0]); fs.push(m + ' ' + rr);
    if (rr === 'perdoruesit/uE') return J({}, 503);
    if (rr === 'perdoruesit/uA' || rr === 'perdoruesit/uB') return J({ fields: { grupi: T('g1') } });
    if (rr === 'perdoruesit/uC') return J({ fields: { grupi: T('') } });
    if (rr === 'perdoruesit/uD') return J({ fields: { grupi: T('g2') } });
    if (rr === 'grupet/g1/anetaret') return J({ documents: ['uA', 'uB'].map(u => ({ name: 'x/' + u, fields: {} })) });
    if (rr === 'grupet/g2/anetaret') return J({}, 403);
    return J({}, 404);
  }
  return J({}, 500);
};
const thirr = async (metoda, rruga, uid, trup, e = env) => { const h = { Origin: 'https://stoku.site', 'CF-Connecting-IP': '1.2.3.4' }; if (uid) h.Authorization = 'Bearer ' + bileta(uid);
  const r = await worker.fetch(new Request('https://w.test' + rruga, { method: metoda, headers: h, body: trup ? JSON.stringify(trup) : undefined }), e, {}); return [r.status, await r.json().catch(() => null)]; };
let st, j;
// 1. Fotot
kv.set('indeksi', JSON.stringify({ uA: 1, uB: 2, uC: 3, uD: 4, uE: 5, uTjeter: 6 }));
const fotot = async (uid, q = '') => { const [s, x] = await thirr('GET', '/fotot' + q, uid); return s === 200 ? Object.keys(x.fotot).sort().join() : 'x' + s; };
ok(await fotot('uA') === 'uA,uB', '1. versioni i vjetër (pa ?uid=): vetja dhe anëtarët e grupit', await fotot('uA'));
ok(await fotot('uC') === 'uC', '1. pa grup: vetëm fotoja e vet', await fotot('uC'));
ok(await fotot('uD') === 'uD', '1. i hequr nga grupi (403): vetëm fotoja e vet', await fotot('uD'));
ok(await fotot('uE') === 'x500', '1. Firestore s\'përgjigjet: gabim (aplikacioni e mban listën e vjetër), jo listë bosh', await fotot('uE'));
fs = []; ok(await fotot('uC', '?uid=uB,uX,,__proto__,constructor') === 'uB,uC' && !fs.length, '1. ?uid=: vetëm të kërkuarat që kanë foto, pa e pyetur Firestore-in', [await fotot('uC', '?uid=uB,uX,__proto__'), fs.length]);
ok(await fotot('uC', '?uid=') === 'uC', '1. ?uid= bosh: vetëm e vetja');
ok(await fotot(ADMIN) === 'uA,uB,uC,uD,uE,uTjeter', '1. administratori: krejt', await fotot(ADMIN));
ok(await fotot(null) === 'x401', '1. pa hyrje: 401');
// 2. Emri i llogarisë vetëm nga "@stoku-app.local"
[st, j] = await thirr('POST', '/email/gjendja', 'uA', {}); ok(st === 200 && j.ok, '2. llogaria e zakonshme punon', st);
for (const u of ['uHuaj', 'uRruge', 'uPrapa', 'uAsh']) { fs = []; [st, j] = await thirr('POST', '/email/vendos', u, { email: 'x@example.com' }); ok(st === 401 && j.arsye === 'pa-hyrje' && !fs.some(x => /^(PATCH|DELETE)/.test(x)), '2. ' + LL[u] + ': refuzohet, asnjë shkrim', [st, fs]); }
// 3. Kodet e orës
const lejuar = new Map(); const eK = Object.assign({}, env, { KUFIRI_IP: { async limit({ key }) { const n = (lejuar.get(key) || 0) + 1; lejuar.set(key, n); return { success: n <= 20 }; } } });
const sek = i => crypto.createHash('sha256').update('s' + i).digest('hex');
shkrime = []; let po = 0, jo = 0;
for (let i = 0; i < 60; i++) { [st, j] = await thirr('POST', '/ora/kodi', null, { kodi: String(100000 + i), sekret: sek(i) }, eK); if (st === 200) po++; else if (st === 429) jo++; }
ok(po === 20 && jo === 40 && shkrime.length === 20, '3. kode të reja: 20 në minutë për adresë, pastaj asnjë shkrim te KV-ja', [po, jo, shkrime.length]);
po = 0; for (let i = 0; i < 30; i++) { [st] = await thirr('POST', '/ora/kodi', null, { kodi: '100001', sekret: sek(1) }, eK); if (st === 200) po++; }
ok(po === 30 && shkrime.length === 20, '3. pyetjet "a u lidha?" me kodin e vet s\'kanë kufi dhe s\'shkruajnë', [po, shkrime.length]);
let st200 = 0; for (let i = 0; i < 40; i++) { [st] = await thirr('POST', '/ora/lidh', 'uC', { kodi: String(200000 + i) }, eK); if (st === 429) st200++; }
ok(st200 === 20, '3. provat e kodeve me radhë te /ora/lidh: 20 në minutë', st200);
lejuar.clear();
[st, j] = await thirr('POST', '/ora/lidh', 'uA', { kodi: '100001', emri: 'agim' }, eK); ok(st === 200, '3. lidhja me kodin e saktë', st);
shkrime = []; [st, j] = await thirr('POST', '/ora/kodi', null, { kodi: '100001', sekret: sek(1) }, eK);
ok(st === 200 && j.lidhur === true && !shkrime.length && !kv.has('ora-kodi:100001'), '3. ora e lidhur e sheh lidhjen dhe kodi i përdorur s\'rikrijohet', [j, shkrime]);
// 4. Njoftimi ditor
const ora = (h, m, dita = 1) => Date.UTC(2026, 9, dita, h - 2, m); // ora e Kosovës (tetor: UTC+2)
const paj = n => ({ endpoint: 'https://push.test/' + n, p256dh: b64u(ua.getPublicKey()), auth: b64u(crypto.randomBytes(16)) });
const vendos = async (uid, n, o) => { const nowR = Date.now; Date.now = () => ora(6, 0); try { return await thirr('POST', '/orari', uid, { aktiv: true, ora: o, tz: 'Europe/Belgrade', pajisja: paj(n), afatet: [{ e: 'Kos', d: '2026-10-01' }] }); } finally { Date.now = nowR; } };
const zbraz = () => { for (const k of [...kv.keys()]) if (/^orari/.test(k)) kv.delete(k); push = []; };
zbraz(); await vendos('uA', 'A', '08:00');
gjatePush = async () => { gjatePush = null; await vendos('uB', 'B', '09:15'); await vendos('uC', 'C', '08:01'); };
await dergoNjoftimetDitore(env, ora(8, 0), null);
let ind = JSON.parse(kv.get('orari-indeksi'));
ok(push.length === 1 && Object.keys(ind).length === 3, '4. orari i vendosur ndërsa Cron-i po dërgon s\'humbet', Object.keys(ind).length);
await dergoNjoftimetDitore(env, ora(8, 1), null); ok(push.length === 2 && push[1].endsWith('/C'), '4. dhe vjen në orën e vet', push);
await dergoNjoftimetDitore(env, ora(8, 2), null); ok(push.length === 2, '4. pa përsëritje', push.length);
// 5. leximi i KV-së dështon: indeksi s'mbishkruhet me një hyrje të vetme
const para5 = kv.get('orari-indeksi');
hedhGet = k => k === 'orari-indeksi'; [st, j] = await vendos('uD', 'D', '10:00'); hedhGet = null;
ok(st === 500 && kv.get('orari-indeksi') === para5, '5. KV-ja s\'lexohet: gabim, oraret e të tjerëve mbeten', [st, j && j.arsye]);
kv.set('indeksi', JSON.stringify({ uA: 1, uB: 2 })); hedhGet = k => k === 'indeksi';
{ const r = await worker.fetch(new Request('https://w.test/foto', { method: 'PUT', headers: { Authorization: 'Bearer ' + bileta('uC') }, body: new Uint8Array([0xFF, 0xD8, 0xFF, 1, 2, 3]) }), env, {}); hedhGet = null;
  ok(r.status === 500 && kv.get('indeksi') === JSON.stringify({ uA: 1, uB: 2 }) && !kv.has('foto:uC'), '5. njësoj te fotot', r.status); }
// 6. KV-ja s'pranon shkrime: njoftimi vjen një herë, jo çdo minutë për një orë
zbraz(); await vendos('uA', 'A', '08:00');
const ce = console.error; console.error = () => {};
hedhPut = () => true; for (let m = 0; m < 10; m++) await dergoNjoftimetDitore(env, ora(8, m), null); hedhPut = null; console.error = ce;
ok(push.length === 1, '6. KV-ja plot: një njoftim, jo dhjetë', push.length);
// 7. 45 pajisje në të njëjtën orë: 40 në minutën e parë, të tjerat në të dytën (kufiri i kërkesave dalëse)
zbraz(); for (let i = 0; i < 45; i++) await vendos('u' + i, 'P' + i, '08:00');
await dergoNjoftimetDitore(env, ora(8, 0), null); const n1 = push.length; await dergoNjoftimetDitore(env, ora(8, 1), null); const n2 = push.length; await dergoNjoftimetDitore(env, ora(8, 2), null);
ok(n1 === 40 && n2 === 45 && push.length === 45 && new Set(push).size === 45, '7. 45 pajisje: 40 + 5, secila një herë', [n1, n2, push.length]);
// 8. gjendja e pajisjes te Cilësimet dhe pastrimi i pajisjes që s'ekziston më
[st, j] = await thirr('POST', '/orari', 'u3', { statusi: true, pajisja: paj('P3') }); ok(j.ekziston && j.rez === 'derguar' && j.dita === '2026-10-01', '8. statusi: u dërgua sot', j);
pergjigjjaPush = 410; await dergoNjoftimetDitore(env, ora(8, 0, 2), null); pergjigjjaPush = 201;
ok(Object.keys(JSON.parse(kv.get('orari-indeksi'))).length === 5 && Object.keys(JSON.parse(kv.get('orari-gjendja'))).length === 5, '8. pajisjet e vdekura (410) hiqen nga indeksi dhe gjendja', [Object.keys(JSON.parse(kv.get('orari-indeksi'))).length, Object.keys(JSON.parse(kv.get('orari-gjendja'))).length]);
console.log(g ? '\n' + g + ' GABIME' : '\nKREJT OK');
process.exit(g ? 1 : 0);
