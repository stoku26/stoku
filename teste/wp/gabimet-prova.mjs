// v179 (web v386): raportet e gabimeve. Pronari: "gabimet crash mu dergu automatikisht ... e mu me mdal te qaj opsioni komplet qka ke problemi".
import worker, { pastroGabimin, pastroMesazhin } from './worker.mjs';
import crypto from 'node:crypto';
let g = 0;
const ok = (k, m, x) => { if (!k) g++; console.log((k ? 'OK  ' : 'GABIM ') + m + (x !== undefined ? '  → ' + JSON.stringify(x) : '')); };
const b64u = b => Buffer.from(b).toString('base64url'), ADMIN = 'USfaW6Lbm3dbxEF95aKMKadIaok1', DITA = 86400000;
const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const jwk = Object.assign(publicKey.export({ format: 'jwk' }), { kid: 'k1', alg: 'RS256' });
const SA = JSON.stringify({ client_email: 'sa@x', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }), project_id: 'stoku-appi' });
const bileta = u => { const n = Math.floor(Date.now() / 1000), h = b64u(JSON.stringify({ alg: 'RS256', kid: 'k1' })), p = b64u(JSON.stringify({ iss: 'https://securetoken.google.com/stoku-appi', aud: 'stoku-appi', sub: u, user_id: u, iat: n - 10, exp: n + 3600 })); return h + '.' + p + '.' + crypto.sign('sha256', Buffer.from(h + '.' + p), privateKey).toString('base64url'); };
const v = crypto.createECDH('prime256v1'); v.generateKeys(); const ua = crypto.createECDH('prime256v1'); ua.generateKeys();
const kv = new Map(), SEK = 'a'.repeat(64);
kv.set('ora-tok:' + crypto.createHash('sha256').update(SEK).digest('hex'), JSON.stringify({ uid: 'uA' }));
const FOTO = { async get(k, t) { const x = kv.get(k); return x == null ? null : t === 'json' ? JSON.parse(x) : x; }, async put(k, x) { kv.set(k, x); }, async delete(k) { kv.delete(k); } };
const env = { VAPID_PUBLIC: b64u(v.getPublicKey()), VAPID_PRIVATE: b64u(v.getPrivateKey()), VAPID_SUBJECT: 'mailto:t@stoku.site', FCM_SA: SA, FOTO };
const FSB = 'https://firestore.googleapis.com/v1/projects/stoku-appi/databases/(default)/documents';
const J = (o, s) => new Response(JSON.stringify(o), { status: s || 200 }), T = s => ({ stringValue: s });
const LL = { uA: 'agim@stoku-app.local', uB: 'besa@stoku-app.local' };
const db = new Map(); let nr = 0, push = [], konflikt = 0, fshiGabim = 0;
globalThis.fetch = async (url, opt = {}) => {
  url = String(url); const m = opt.method || 'GET';
  if (url.includes('securetoken@system')) return J({ keys: [jwk] });
  if (url === 'https://oauth2.googleapis.com/token') return J({ access_token: 'AT', expires_in: 3600 });
  if (url.includes('fcm.googleapis.com')) { push.push(JSON.parse(opt.body).message); return J({}); }
  if (url.endsWith('accounts:lookup')) { const u = JSON.parse(opt.body).localId[0]; return J(LL[u] ? { users: [{ localId: u, email: LL[u] }] } : {}); }
  if (url.startsWith(FSB)) {
    const uu = new URL(url), rr = decodeURIComponent(url.slice(FSB.length + 1).split('?')[0]);
    if (rr === 'perdoruesit/' + ADMIN) return J({ fields: { grupi: T('g1') } });
    if (rr === 'grupet/g1/push') return J({ documents: [{ name: 'x/p1', fields: { uid: T(ADMIN), fcm: T('t'.repeat(40)), platforma: T('android'), fikur: { arrayValue: { values: ['grupi', 'admini', 'kerkesa'].map(T) } } } }, { name: 'x/p2', fields: { uid: T('uA'), fcm: T('q'.repeat(40)) } }] });
    if (rr === 'gabimet') return J({ documents: [...db].map(([k, d]) => ({ name: 'x/gabimet/' + k, fields: d.fields, updateTime: d.u })) });
    if (rr.startsWith('gabimet/')) {
      const id = rr.slice(8);
      if (m === 'DELETE') { if (fshiGabim) return J({}, 503); db.delete(id); return J({}); }
      if (m === 'PATCH') { const k = uu.searchParams.get('currentDocument.updateTime'); if (konflikt > 0 && k) { konflikt--; return J({}, 400); } if (k && (!db.has(id) || db.get(id).u !== k)) return J({}, 400); db.set(id, { fields: JSON.parse(opt.body).fields, u: 't' + (++nr) }); return J({ updateTime: 't' + nr }); }
      return db.has(id) ? J({ fields: db.get(id).fields, updateTime: db.get(id).u }) : J({}, 404);
    }
    return J({}, 404);
  }
  return J({}, 500);
};
const thirr = async (metoda, rruga, uid, trup, me = {}, e = env) => { const h = Object.assign({ Origin: 'https://stoku.site', 'CF-Connecting-IP': '1.2.3.4' }, me); if (uid) h.Authorization = 'Bearer ' + bileta(uid);
  const r = await worker.fetch(new Request('https://w.test' + rruga, { method: metoda, headers: h, body: trup === undefined ? undefined : typeof trup === 'string' ? trup : JSON.stringify(trup) }), e, {}); return [r.status, await r.json().catch(() => null)]; };
const lista = async () => (await thirr('GET', '/gabimet', ADMIN))[1].gabimet;
let st, j, l;
const NPE = 'thread main\njava.lang.NullPointerException: Attempt to invoke virtual method \'int java.lang.Integer.intValue()\' on a null object reference\nat y6.k.a(SourceFile:12)\nat p7.a.b(SourceFile:99)\nCaused by: org.json.JSONException: Unterminated string at character 5 of {"e":"Kos Vita","d":"2026-12-31"}\nat site.stoku.vendas.X.y(SourceFile:1)';
const A = o => Object.assign({ ku: 'android', v: '1.0.86', pajisja: 'samsung SM-S928B', sistemi: 'Android 16', teksti: NPE, koha: Date.now() - 5000 }, o);
// 1. Raporti
[st, j] = await thirr('POST', '/gabimi', 'uA', { gabimet: [A()] }); ok(st === 200 && j.ruajtur === 1, '1. raporti ruhet', j);
l = await lista(); ok(l.length === 1 && l[0].n === 1 && l[0].kush[0].emri === 'agim' && !('uid' in l[0].kush[0]) && l[0].v === '1.0.86' && l[0].pajisja === 'samsung SM-S928B' && /^java\.lang\.NullPointerException/.test(l[0].titulli), '1. administratori sheh gabimin, versionin, telefonin dhe kush e kishte', l[0]);
ok(/intValue\(\)/.test(l[0].teksti) && /SourceFile:99/.test(l[0].teksti) && !/Kos Vita|2026/.test(l[0].teksti), '1. gjurma e plotë, pa emra produktesh dhe data', l[0].teksti);
ok(push.length === 1 && push[0].data.url === './index.html#gabimet' && push[0].data.nl === 'gabim' && /aplikacioni i telefonit, versioni 1\.0\.86/.test(push[0].data.teksti), '1. njoftim te telefoni i administratorit (edhe me llojet e tjera të fikura)', push[0] && push[0].data);
// 2. I njëjti gabim prapë: numërohet, pa njoftim
await thirr('POST', '/gabimi', 'uB', { gabimet: [A({ n: 3, teksti: NPE.replace(':12)', ':14)') })] }); await thirr('POST', '/gabimi', null, { gabimet: [A()] });
l = await lista(); ok(l.length === 1 && l[0].n === 5 && l[0].kush.length === 3 && push.length === 1, '2. i njëjti gabim: një rresht me numër, pa njoftim të ri', [l[0].n, l[0].kush.map(k => k.emri), push.length]);
konflikt = 2; [st, j] = await thirr('POST', '/gabimi', 'uA', { gabimet: [A()] }); l = await lista(); ok(st === 200 && l[0].n === 6 && l[0].kush.length === 3, '2. dy raporte njëkohësisht: provohet sërish', l[0].n);
// 3. Versioni tjetër, ora, webi
await thirr('POST', '/gabimi', 'uA', { gabimet: [A({ v: '1.0.87' })] });
await thirr('POST', '/gabimi', null, { gabimet: [A({ ku: 'ora', v: '1.0.66' })] }, { 'X-Stoku-Ora': SEK });
const WG = n => 'TypeError: Cannot read properties of undefined (reading \'emri\')\nat vizato (https://stoku.site/app-tel.js?v=' + n + ':' + n + ':12)\nat https://stoku.site/app-tel.js?v=' + n + ':9:1';
await thirr('POST', '/gabimi', 'uB', { gabimet: [A({ ku: 'web-tel', v: '1.83.5', teksti: WG(386) }), A({ ku: 'web-tel', v: '1.83.6', teksti: WG(387) })] });
l = await lista(); const o = l.find(x => x.ku === 'ora'), w = l.filter(x => x.ku === 'web-tel');
ok(l.length === 4 && o.kush[0].emri === 'agim' && w.length === 1 && w[0].n === 2 && w[0].v === '1.83.6' && /reading 'emri'/.test(w[0].titulli) && /app-tel\.js\?v=387:387:12/.test(w[0].teksti), '3. ora (me sekretin e saj), versioni i ri i Android-it më vete, webi bashkohet edhe mes versioneve', [l.length, w[0]]);
// 4. Refuzimet
for (const [m, r, u] of [['GET', '/gabimet', 'uA'], ['GET', '/gabimet', null], ['POST', '/gabimet/fshi', 'uA']]) { [st] = await thirr(m, r, u, m === 'POST' ? { krejt: true } : undefined); ok(st === 403, '4. ' + m + ' ' + r + ' ' + (u || 'pa hyrje') + ': 403', st); }
const para = db.size;
for (const t of ['x{', { gabimet: 'x' }, { gabimet: [null, 1, { ku: 'tjeter', teksti: 'x' }, { ku: '__proto__', teksti: 'x' }, { ku: 'android', teksti: '' }] }, null]) { [st, j] = await thirr('POST', '/gabimi', 'uA', t === null ? 'null' : t); ok(st < 500 && db.size === para, '4. trup i keq: asgjë s\'ruhet', [st, j]); }
[st] = await thirr('POST', '/gabimi', 'uA', { gabimet: [A({ teksti: 'x'.repeat(90000) })] }); ok(st === 413, '4. shumë i madh: 413', st);
[st] = await thirr('POST', '/gabimi', null, { gabimet: [A()] }, {}, Object.assign({}, env, { KUFIRI_IP: { limit: async () => ({ success: false }) } })); ok(st === 429, '4. kufiri sipas adresës: 429', st);
// 5. Më së shumti 5 njoftime në orë; më së shumti 200 raporte
for (let i = 0; i < 8; i++) await thirr('POST', '/gabimi', null, { gabimet: [A({ teksti: 'java.lang.Error' + 'abcdefgh'[i] + '\nat a.b(SourceFile:1)' })] });
ok(push.length === 5, '5. më së shumti 5 njoftime në orë', push.length);
for (let i = db.size; i < 200; i++) db.set(String(i).padStart(32, '0'), { fields: { ku: T('android'), fundit: { integerValue: String(Date.now()) } }, u: 'x' });
await thirr('POST', '/gabimi', null, { gabimet: [A({ teksti: 'java.lang.Fundit\nat z.z(SourceFile:1)' })] }); ok(db.size === 200, '5. s\'mbushet pa fund', db.size);
[st, j] = await thirr('POST', '/gabimi', 'uA', { gabimet: [A()] }); ok(j.ruajtur === 1, '5. gabimi i njohur numërohet edhe kur lista është plot', j);
for (const k of [...db.keys()]) if (/^0{20}/.test(k)) db.delete(k);
// 6. Të vjetrat fshihen pas 90 ditësh (lista dhe Cron)
db.set('f'.repeat(32), { fields: { ku: T('ora'), fundit: { integerValue: String(Date.now() - 91 * DITA) } }, u: 'x' });
await worker.scheduled({ scheduledTime: Date.parse(new Date().toISOString().slice(0, 10) + 'T03:17:00Z') }, env, {}); ok(!db.has('f'.repeat(32)), '6. Cron-i i fshin raportet mbi 90 ditë');
// 7. Llogaria e fshirë: emri i saj hiqet nga raportet
[st, j] = await thirr('POST', '/admin/fshi', 'uA', { uid: 'uA' }); ok(st === 200 && j.gabime >= 2 && !JSON.stringify([...db]).includes('agim'), '7. fshirja e llogarisë e heq emrin nga raportet', j);
// 8. "U rregullua"
l = await lista(); fshiGabim = 1; [st] = await thirr('POST', '/gabimet/fshi', ADMIN, { id: l[0].id }); ok(st === 500, '8. fshirja që dështoi s\'thotë "ok"', st); fshiGabim = 0;
[st] = await thirr('POST', '/gabimet/fshi', ADMIN, { id: l[0].id }); ok(st === 200 && (await lista()).length === l.length - 1, '8. një raport');
[st] = await thirr('POST', '/gabimet/fshi', ADMIN, { id: '../perdoruesit/uA' }); ok(st === 400, '8. id e keqe: 400', st);
[st] = await thirr('POST', '/gabimet/fshi', ADMIN, { krejt: true }); ok(st === 200 && (await lista()).length === 0, '8. krejt');
// 9. Pastrimi
for (const [a, b] of [['For input string: "Kos Vita 500g"', 'For input string: "…"'], ['Text \'2026-13-45\' could not be parsed at index 5', 'Text \'…\' could not be parsed at index 5'], ['Unexpected token \'K\', "Kos Vita" is not valid JSON', 'Unexpected token \'…\', "…" is not valid JSON'],
  ['s\'u gjet agim@gmail.com 3900123456789', 's\'u gjet …@… …'], ['Attempt to read from field \'java.lang.String a.b.c\' on a null object reference', 0], ['Index 5 out of bounds for length 3', 0], ['Can\'t find variable: afatet', 0]]) ok(pastroMesazhin(a) === (b || a), '9. ' + a, pastroMesazhin(a));
ok(!/Qumësht|Vita/.test(pastroGabimin('Error: x\nQumësht 1L\nKos Vita\nvizato@https://stoku.site/app-pc.js?v=1:2:3')) && /vizato@https/.test(pastroGabimin('Error: x\nvizato@https://stoku.site/app-pc.js?v=1:2:3')), '9. rreshtat e mesazhit me përmbajtje hiqen, gjurma e Safari/Firefox mbetet');
[, j] = await thirr('GET', '/', null); ok(j.versioni === 179, '10. versioni 179', j.versioni);
console.log(g ? 'GABIME: ' + g : 'KREJT OK');
