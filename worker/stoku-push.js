/*
 * stoku-push — Cloudflare Worker që dërgon njoftimet "push" të Grupit (edhe kur Stoku është i mbyllur).
 *
 * Vendoset NJË HERË te Cloudflare (Workers → Create → emri "stoku-push"), me këto "Secrets" (Settings → Variables):
 *   VAPID_PUBLIC   = çelësi publik (i njëjti me PUSH_VAPID te ekipa.js)
 *   VAPID_PRIVATE  = çelësi privat (s'shkruhet kurrë në repo)
 *   VAPID_SUBJECT  = mailto:adresa-jote@... (kërkohet nga Google/Apple/Mozilla, për kontakt)
 *
 * Si punon:
 *   POST /kerkese { id, grupi }  + "Authorization: Bearer <tokeni i Firebase-it>"
 *     → kërkesa "Hiqe nga rafti" (ose "u krye") te kolegët e grupit (v147, v164):
 *     1. lexon ngjarjen grupet/{grupi}/feed/{id} ME TOKENIN E DËRGUESIT (Firestore REST) — rregullat e Firestore-it
 *        vendosin vetë a lejohet (anëtar i grupit); emri dhe teksti merren nga dokumenti, jo nga kërkesa;
 *     2. ngjarja duhet të jetë e dërguesit dhe e freskët (< 3 min) — s'mund të ridërgohen kërkesa të vjetra;
 *     3. lexon grupet/{grupi}/push (pajisjet e anëtarëve të grupit) dhe i dërgon secilës (përveç dërguesit) një njoftim
 *        të enkriptuar (Web Push, RFC 8291 + VAPID RFC 8292; FCM për aplikacionin Android). Pajisjet që s'ekzistojnë
 *        më (404/410) fshihen.
 *     Pa `grupi` (versioni i vjetër i aplikacionit, para v164): ekipa_feed / ekipa_push.
 *   POST /njoftim { id, per, grupi } → njoftimi personal perdoruesit/{per}/njoftimet/{id} te pajisjet e marrësit (v161):
 *     heqja e kolegut që pret miratimin, pranimi/refuzimi, ndryshimet e administratorit, njoftimi për krejt grupin.
 *
 * Fjalëkalimi i harruar (v163), pa hyrje (llogaritë s'kanë email të vërtetë, prandaj Firebase s'dërgon dot link):
 *   POST /email/gjendja|vendos|verifiko (me token), /email/hyr { email, fjalekalimi }, /email/admin (administratori)   (v177)
 *   POST /fjalekalimi/kerko    { emri | email, gjuha }      → kodi 6-shifror me email (Resend, RESEND_API_KEY), 30 min
 *   POST /fjalekalimi/verifiko { emri, kodi }               → a është kodi i saktë (5 prova për kod)
 *   POST /fjalekalimi/ndrysho  { emri, kodi, fjalekalimi }  → fjalëkalimi i ri (Firebase Auth); kodi fshihet
 *   Të drejtat vijnë nga FCM_SA (llogaria e shërbimit të Firebase-it); kodi ruhet vetëm si hash te rivendosjet/{emri}.
 *
 * Njoftimi ditor për afatet (v149) — në orën që zgjedh secili përdorues, edhe me Stoku të mbyllur:
 *   POST /orari (Bearer token, i verifikuar) { aktiv, ora: "08:00", tz, platforma, pajisja: { endpoint, p256dh, auth } }
 *     → ruan/heq orarin e kësaj pajisjeje; { afatet: [{ e, b, d }] } → afatet e përdoruesit (kopja e fundit).
 *   Cron Trigger (Settings → Trigger Events → Cron: "* * * * *" = çdo minutë) → scheduled(): kur te pajisja është ora e zgjedhur,
 *     dërgon një njoftim me afatet e skaduara (dhe ato që skadojnë këtë javë). Ruhet te i njëjti KV ("FOTO").
 *
 * Ora (v166): GET /ora/krejt (X-Stoku-Ora) → { dita, d7, d30, krejt: [{ i, e, b, d, s, f, mk }] } krejt afatet aktive, sipas datës.
 * Marketet (v167): afati mund ta ketë `mk` (emri i marketit, kur përdoruesi punon në disa markete): njoftimi ditor i ndan
 *   produktet sipas marketit, ora e merr fushën te /ora/sot dhe /ora/krejt.
 *
 * Gabimet (v179): POST /gabimi (aplikacionet e dërgojnë vetë gjurmën e një rrëzimi), GET /gabimet dhe POST /gabimet/fshi
 *   (vetëm administratori). Ruhen te Firestore gabimet/{id}, i njëjti gabim një herë me numër; fshihen kur rregullohen ose pas 90 ditësh.
 *
 * Fotot e profilit (v141) — ruhen te Cloudflare KV (binding "FOTO"), JO te Firebase:
 *   PUT    /foto        (Bearer token)  → ruan foton e vetë përdoruesit (JPEG/PNG/WebP, ≤ 150 KB)
 *   DELETE /foto        (Bearer token)  → heq foton e vet
 *   GET    /fotot?uid=a,b (Bearer token) → { uid: koha } VETËM për uid-të e kërkuara (v178; aplikacioni i njeh nga grupi, për t'i shfaqur me ?v=koha).
 *                                           Pa ?uid= (versionet e vjetra): fotoja jote dhe e anëtarëve të grupit tënd; administratori: krejt.
 *   GET    /foto/{uid}?v=koha           → vetë fotoja (publike, me cache të gjatë)
 *   Tokeni verifikohet me çelësat publikë të Google-it (nënshkrimi RS256), pa lexuar databazën e Firebase-it.
 *
 * Lista e fotove (v175): GET /fotot e rindërton 'indeksi' nga çelësat 'foto:*' (më së shumti një herë në orë) kur ka humbur një hyrje.
 * Fshirja e llogarisë (v174): POST /admin/fshi { uid } (vetëm administratori) heq edhe të dhënat e saj te KV (foto, orari, ora).
 *
 * Pa varësi të jashtme: vetëm WebCrypto e Cloudflare-it.
 */

const PROJEKTI = 'stoku-appi';
const FS = 'https://firestore.googleapis.com/v1/projects/' + PROJEKTI + '/databases/(default)/documents';
const ORIGJINAT = ['https://stoku.site', 'https://www.stoku.site', 'https://stoku26.github.io', 'http://127.0.0.1:8765', 'http://localhost:8765'];
const MESAZH_MAKS_MS = 3 * 60 * 1000;
const PUSH_MAKS = 36;
const VERSIONI_WORKER = 179; // rritet kur ndryshon kodi; aplikacioni e krahason për të thënë "ngjite kodin e ri"


const W = {
  async fetch(req, env, ctx) {
    const origin = req.headers.get('Origin') || '';
    const cors = {
      'Access-Control-Allow-Origin': ORIGJINAT.includes(origin) ? origin : ORIGJINAT[0],
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-Stoku-Ora',
      'Access-Control-Max-Age': '86400',
      'Vary': 'Origin'
    };
    const pergjigju = (o, status) => new Response(JSON.stringify(o), { status: status || 200, headers: Object.assign({ 'Content-Type': 'application/json' }, cors) });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    const rrugaF = new URL(req.url).pathname.replace(/\/+$/, '');
    // Një gabim i papritur (p.sh. KV-ja s'pranon më shkrime sot) kthehet si JSON me CORS: pa to shfletuesi sheh
    // vetëm "s'ka lidhje" dhe aplikacioni s'e di çka ndodhi
    const meKap = p => p.catch(e => {
      const m = String(e && e.message || e);
      console.error('stoku-push:', rrugaF, m);
      return pergjigju({ ok: false, arsye: /limit|quota/i.test(m) ? 'kv-limit' : 'serveri', mesazhi: m.slice(0, 200) }, 500);
    });
    if (rrugaF === '/foto' || rrugaF === '/fotot' || rrugaF.indexOf('/foto/') === 0) return meKap(trajtoFotot(req, env, rrugaF, cors, pergjigju));
    if (rrugaF === '/orari' && req.method === 'POST') return meKap(trajtoOrarin(req, env, pergjigju));
    if (rrugaF.indexOf('/ora/') === 0) return meKap(trajtoOren(req, env, rrugaF, pergjigju));
    if (rrugaF.indexOf('/fjalekalimi/') === 0) return meKap(trajtoFjalekalimin(req, env, rrugaF, pergjigju));
    if (rrugaF.indexOf('/email/') === 0) return meKap(trajtoEmailin(req, env, rrugaF, pergjigju)); // v177
    if (rrugaF === '/gabimi' || rrugaF === '/gabimet' || rrugaF === '/gabimet/fshi') return meKap(trajtoGabimet(req, env, rrugaF, pergjigju)); // v179
    if (rrugaF === '/admin/fshi') return meKap(trajtoFshirjenEAdminit(req, env, pergjigju)); // v174
    if (req.method !== 'POST') {
      // Kontrolli i shëndetit: a janë çelësat, KV-ja, versioni i kodit dhe kur punoi Cron-i së fundi (njoftimi ditor)
      const c = env.FOTO ? await lexoCronin(env) : {};
      let cronGabim = null, kv;
      if (env.FOTO) { try { cronGabim = await env.FOTO.get('orari-cron-gabim', 'json'); } catch (e) { /* ok */ } }
      // "?kv=1": provë a pranon KV-ja shkrime (limiti falas: 1000 shkrime në ditë). Më së shumti një herë në 10 min.
      if (env.FOTO && new URL(req.url).searchParams.get('kv') === '1') kv = await provoShkrimin(env);
      return pergjigju({ ok: true, sherbimi: 'stoku-push', versioni: VERSIONI_WORKER, celesat: !!(env.VAPID_PUBLIC && env.VAPID_PRIVATE), fcm: !!env.FCM_SA, fjalekalimi: !!env.FCM_SA, email: !!env.RESEND_API_KEY, fotot: !!env.FOTO, cron: c.koha || null, cronShprehja: c.shprehja || null, cronGabim, kv, tani: Date.now() });
    }
    if (!env.VAPID_PUBLIC || !env.VAPID_PRIVATE) return pergjigju({ ok: false, arsye: 'mungojne-celesat' }, 500);

    const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    const uid = uidNgaTokeni(token);
    if (!uid) return pergjigju({ ok: false, arsye: 'pa-hyrje' }, 401);
    const rruga = new URL(req.url).pathname.replace(/\/+$/, '');
    let trupi = {};
    try { trupi = await req.json(); } catch (e) { /* bosh */ }

    // v171 (web v303): ftesa në grup dhe kërkesa për t'u futur në grup si push (edhe me Stoku të mbyllur)
    if (rruga === '/grupi') return meKap(trajtoGrupin(env, token, uid, trupi, pergjigju));
    try {
      let ngarkesa, perKe;
      // v164: kërkesat janë brenda grupit (grupet/{g}/feed); pajisjet te grupet/{g}/push.
      // Pa `grupi` (versioni i vjetër i aplikacionit): koleksionet e vjetra ekipa_*.
      const grupi = /^[A-Za-z0-9_-]{2,64}$/.test(String(trupi.grupi || '')) ? String(trupi.grupi) : '';
      const rrugaE = k => grupi ? 'grupet/' + grupi + '/' + k : 'ekipa_' + k;
      if (rruga === '/kerkese') {
        // Kërkesë për heqje nga rafti (ose "u krye"): ngjarja te ekipa_feed, e lexuar me tokenin e dërguesit
        const id = String(trupi.id || '');
        if (!/^[A-Za-z0-9_-]{6,80}$/.test(id)) return pergjigju({ ok: false, arsye: 'id' }, 400);
        const k = await lexoDoc(rrugaE('feed') + '/' + id, token);
        if (!k) return pergjigju({ ok: false, arsye: 's-u-gjet' }, 404);
        if (k.uid !== uid) return pergjigju({ ok: false, arsye: 'jo-i-yti' }, 403);
        if (k.lloji !== 'kerkese-heqje' && k.lloji !== 'kerkese-kryer') return pergjigju({ ok: false, arsye: 'lloji' }, 400);
        if (!iFreskët(k)) return pergjigju({ ok: false, arsye: 'i-vjeter' }, 409);
        // Një produkt: "Kos Vita (3900…)"; disa (lista `produktet`): "3 produkte (Kos Vita, Ujë, Bukë)"
        const lista = (Array.isArray(k.produktet) && k.produktet.length ? k.produktet : [{ produkti: k.produkti, barkodi: k.barkodi }])
          .filter(x => x && (x.produkti || x.barkodi));
        const emri1 = x => { const p = String(x.produkti || '').trim(), b = String(x.barkodi || '').trim(); return p && b && p !== b ? p + ' (' + b + ')' : (p || b || 'produkt'); };
        const produkti = lista.length <= 1 ? emri1(lista[0] || {}) : lista.length + ' produkte (' +
          lista.slice(0, 3).map(x => x.produkti || x.barkodi).join(', ') + (lista.length > 3 ? ' e ' + (lista.length - 3) + (lista.length - 3 === 1 ? ' tjetër' : ' të tjera') : '') + ')';
        const kush = k.emri || 'Një koleg';
        let tekst;
        if (k.lloji === 'kerkese-heqje') {
          tekst = (k.perUid ? kush + ' të kërkon ta heqësh nga rafti: ' : kush + ' i kërkon grupit ta heqë nga rafti: ') + produkti + (k.shenim ? ' · ' + String(k.shenim) : '');
          perKe = a => a.uid !== uid && (!k.perUid || a.uid === k.perUid);
        } else {
          tekst = kush + ' e hoqi nga rafti: ' + produkti + ' (kërkesa jote)';
          perKe = a => a.uid !== uid && a.uid === k.kerkuesUid;
        }
        ngarkesa = { lloji: 'kerkese', nl: String(k.lloji || 'kerkese-heqje'), titulli: 'Stoku · Hiqe nga rafti', teksti: tekst.length > 180 ? tekst.slice(0, 177) + '…' : tekst, tag: 'ek-kerkese-' + id, koha: Number(k.koha) || Date.now(), pamja: 'njoftimet' };
      } else if (rruga === '/njoftim') {
        // v161: njoftimet personale të grupit (heqje në pritje të miratimit, pranim/refuzim, ndryshime nga administratori,
        // njoftimi për krejt grupin) te pajisjet e marrësit, edhe me Stoku të mbyllur. Njoftimi lexohet ME TOKENIN E
        // DËRGUESIT: rregulli i ri (perdoruesit/{uid}/njoftimet: `allow get` kur resource.data.uid == auth.uid) e lejon vetëm
        // atë që e shkroi; teksti ndërtohet këtu nga dokumenti, jo nga kërkesa.
        const id = String(trupi.id || ''), per = String(trupi.per || '');
        if (!/^[A-Za-z0-9_-]{6,80}$/.test(id) || !/^[A-Za-z0-9_-]{1,128}$/.test(per) || !grupi) return pergjigju({ ok: false, arsye: 'id' }, 400);
        let n;
        try { n = await lexoDoc('perdoruesit/' + per + '/njoftimet/' + id, token); }
        catch (e) { if (e.status === 403) return pergjigju({ ok: false, arsye: 'rregullat' }, 403); throw e; }
        if (!n) return pergjigju({ ok: false, arsye: 's-u-gjet' }, 404);
        if (n.uid !== uid || n.grupi !== grupi || per === uid) return pergjigju({ ok: false, arsye: 'jo-i-yti' }, 403);
        if (/^kerkese-/.test(String(n.lloji || ''))) return pergjigju({ ok: false, arsye: 'lloji' }, 400); // këto i dërgon /kerkese
        if (!iFreskët(n)) return pergjigju({ ok: false, arsye: 'i-vjeter' }, 409);
        const tekst = tekstiINjoftimit(n);
        if (!tekst) return pergjigju({ ok: false, arsye: 'bosh' }, 400);
        // v169: afati për një koleg: regjistrohet për kthimin te dërguesi pas 10 ditëve pa vendim (Cron, edhe me Stoku të mbyllur)
        if (n.lloji === 'afat-dergim' && env.FOTO) { try { await regjistroAfatinPerKolegun(env, id, per, uid, grupi, n); } catch (e) { console.error('stoku-push afat-kolegu:', String(e && e.message || e)); } }
        // tag-u i njëjtë me njoftimin që e nxjerr vetë aplikacioni ("ek-nj-" + id): s'del dy herë, njëri e zëvendëson tjetrin
        ngarkesa = { lloji: 'njoftim', nl: String(n.lloji || ''), titulli: 'Stoku · Grupi', teksti: tekst.length > 180 ? tekst.slice(0, 177) + '…' : tekst, tag: 'ek-nj-' + id, koha: Number(n.koha) || Date.now(), pamja: 'njoftimet' };
        perKe = a => a.uid === per;
      } else {
        return pergjigju({ ok: false, arsye: 'rruga' }, 404);
      }

      let teGjitha = await listoPajisjet(token, rrugaE('push'));
      // v164: vetëm pajisjet e anëtarëve të tanishëm të grupit. Një i hequr nga grupi s'merr më asgjë, edhe nëse
      // pajisja e tij ka mbetur e regjistruar (p.sh. pronari e hoqi ndërsa telefoni ishte pa internet); ajo fshihet.
      if (grupi) {
        const anetaret = await listoIdte(token, 'grupet/' + grupi + '/anetaret');
        const jashte = teGjitha.filter(a => !anetaret.has(a.uid));
        teGjitha = teGjitha.filter(a => anetaret.has(a.uid));
        await Promise.all(jashte.map(a => fshiDoc(rrugaE('push') + '/' + a.id, token)));
      }
      // Një pajisje (endpoint) merr vetëm një njoftim; dhe kurrë njoftimin që e dërgoi vetë
      // (p.sh. një regjistrim i vjetër i një llogarie tjetër në të njëjtin telefon)
      const teMiat = new Set(teGjitha.filter(a => a.uid === uid).map(a => a.endpoint));
      const pare = new Set();
      // Plani falas i Cloudflare lejon 50 kërkesa dalëse për thirrje (bashkë me leximet e Firestore-it): më së shumti
      // PUSH_MAKS pajisje, të regjistruarat së fundi së pari
      const pajisjet = teGjitha.filter(perKe).filter(a => {
        if (teMiat.has(a.endpoint)) return false;
        if (pare.has(a.endpoint)) return false;
        pare.add(a.endpoint); return true;
      }).sort((x, y) => (Number(y.koha) || 0) - (Number(x.koha) || 0)).slice(0, PUSH_MAKS);
      const vapid = await pergatitVapid(env);
      let derguar = 0, fshire = 0;
      const dergoKrejt = () => Promise.all(pajisjet.map(async a => {
        try {
          // prekja e njoftimit hap të njëjtin lloj dritareje: kompjuteri → pc.html, telefoni → index.html
          const ng = Object.assign({}, ngarkesa, { url: a.platforma === 'pc' ? './pc.html#/ekipa/njoftimet' : './index.html#ekipa-njoftimet' });
          const st = await dergoPush(a, ng, vapid);
          if (st >= 200 && st < 300) derguar++;
          else if (st === 404 || st === 410) { fshire++; await fshiDoc(rrugaE('push') + '/' + a.id, token); }
        } catch (e) { /* një pajisje e prishur s'i ndal të tjerat */ }
      }));
      await dergoKrejt();
      return pergjigju({ ok: true, pajisje: pajisjet.length, derguar, fshire });
    } catch (e) {
      return pergjigju({ ok: false, arsye: String(e && e.message || e) }, e && e.status === 403 ? 403 : 500);
    }
  },
  // Cron Trigger (çdo minutë): njoftimi ditor për afatet
  async scheduled(event, env, ctx) {
    if (!env.FOTO || !env.VAPID_PUBLIC || !env.VAPID_PRIVATE) return;
    const tani = event && event.scheduledTime ? Number(event.scheduledTime) : Date.now(), shprehja = (event && event.cron) || null;
    // Shenja që Cron-i u nis, SË PARI, që të shihet edhe nëse diçka më poshtë dështon (edhe te Logs i Cloudflare)
    console.log('stoku-push cron:', shprehja, new Date(tani).toISOString());
    await shenoCronin(env, tani, shprehja);
    try { await dergoNjoftimetDitore(env, tani, shprehja); }
    catch (e) { await shenoGabimin(env, tani, String(e && e.stack || e)); }
    try { await ktheAfatetEKolegeve(env, tani); } // v169
    catch (e) { await shenoGabimin(env, tani, 'afat-kolegu: ' + String(e && e.stack || e)); }
    if (env.FCM_SA && new Date(tani).toISOString().slice(11, 16) === '03:17') { try { await listoGabimet(await tokeniAdmin(env)); } catch (e) { console.error('gabimet:', String(e && e.message || e)); } } // v179: raportet e vjetra fshihen
  }
};
export default W;

// ---------------- Njoftimi ditor për afatet (Cloudflare KV + Cron) ----------------
// Çdo minutë e ditës (v152). Që njoftimi të vijë saktë në minutë, Cron-i duhet "* * * * *" (çdo minutë);
// me Cron më të rrallë vjen në ekzekutimin e parë pas orës së zgjedhur (brenda 60 min).
const ORA_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
// Shenja që Cron-i punon: { koha, shprehja }. Shkruhet vetëm kur ndryshon shprehja ose çdo 10 min (me Cron çdo
// minutë, 1440 shkrime në ditë do ta kalonin kufirin falas të KV-së).
async function lexoCronin(env) {
  try {
    const v = await env.FOTO.get('orari-cron');
    if (!v) return {};
    if (/^\d+$/.test(v)) return { koha: Number(v) };
    const o = JSON.parse(v); return { koha: Number(o.koha) || null, shprehja: o.shprehja || null };
  } catch (e) { return {}; }
}
const DATA_RE = /^\d{4}-\d{2}-\d{2}$/;
const AFATET_MAKS = 1500;
// Formatuesi për secilën zonë kohore krijohet një herë (Cron-i i kalon krejt pajisjet çdo minutë; CPU e kufizuar)
const formatuesit = new Map();
function formatuesi(tz) {
  if (formatuesit.has(tz)) return formatuesit.get(tz);
  let f = null;
  try { f = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }); } catch (e) { f = null; }
  if (f && formatuesit.size < 300) formatuesit.set(tz, f); // vetëm zonat e vlefshme (?tz= vjen nga jashtë)
  return f;
}
function tzIVlefshem(tz) { return typeof tz === 'string' && !!formatuesi(tz); }
// Data dhe minutat e ditës në zonën kohore të pajisjes
function kohaLokale(tani, tz) {
  const pj = {};
  formatuesi(tz).formatToParts(new Date(tani)).forEach(x => { pj[x.type] = x.value; });
  return { dita: pj.year + '-' + pj.month + '-' + pj.day, minuta: Number(pj.hour) * 60 + Number(pj.minute) };
}
// Teksti i njoftimit ditor; null kur s'ka çka të thuhet.
// v172 (web v304, pronari): produktet që skadojnë SOT + ato që KANË SKADUAR dhe s'janë hequr ende (çdo ditë, derisa të hiqen).
function njoftimiDitor(afatet, sot) {
  const te = (afatet || []).filter(a => a && DATA_RE.test(a.d || ''));
  const sotL = te.filter(a => a.d === sot), skL = te.filter(a => a.d < sot);
  if (!sotL.length && !skL.length) return null;
  const emri = a => a.e || a.b || 'produkt';
  // Teksti si më parë (v167) për ato që skadojnë sot; njësoj për të skaduarat
  const pjesa = (l, nje, shume, folja, hiq) => {
    if (l.some(a => a.mk)) { // v167: disa markete (merchandiserët): "3 produkte skadojnë sot. Albi Mall: Kos, Bukë · Viva: Jogurt."
      const gr = new Map();
      l.forEach(a => { const k = a.mk || 'Pa market'; if (!gr.has(k)) gr.set(k, []); gr.get(k).push(a); });
      const pj = [...gr.entries()].map(([m, x]) => m + ': ' + x.slice(0, 4).map(emri).join(', ') + (x.length > 4 ? ' +' + (x.length - 4) : ''));
      return (l.length === 1 ? nje + '. ' : l.length + ' produkte ' + shume + '. ') + pj.join(' · ') + '.' + (hiq ? ' Hiqi nga rafti.' : '');
    }
    return l.length === 1 ? emri(l[0]) + ' ' + folja + '. Hiqe nga rafti.'
      : l.length + ' produkte ' + shume + ': ' + l.slice(0, 5).map(emri).join(', ') + (l.length > 5 ? '…' : '') + '.' + (hiq ? ' Hiqi nga rafti.' : '');
  };
  const pj = [];
  if (sotL.length) pj.push(pjesa(sotL, 'Skadon sot', 'skadojnë sot', 'skadon sot', false));
  if (skL.length) pj.push(pjesa(skL, 'Ka skaduar', 'kanë skaduar', 'ka skaduar', true));
  const teksti = pj.join(' ');
  const titulli = sotL.length && skL.length ? 'Stoku · Skadon sot dhe të skaduara' : sotL.length ? 'Stoku · Skadon sot' : 'Stoku · Hiqi nga rafti';
  return { titulli, teksti: teksti.length > 220 ? teksti.slice(0, 217) + '…' : teksti, sot: sotL.length, skaduar: skL.length };
}
// ---------- Ora (Galaxy Watch / Wear OS) ----------
// Lidhja: ora krijon kodin 6-shifror + një sekret 64-hex (POST /ora/kodi, pa llogari); përdoruesi e shkruan kodin
// te telefoni (POST /ora/lidh, me llogari) dhe sekreti i orës lidhet me uid-in. Pastaj ora thërret me
// "X-Stoku-Ora: <sekret>": GET /ora/sot (lista e sotme), POST /ora/hiq {i, zhbej}. Heqjet e orës ruhen te
// 'ora-hequr:{uid}' dhe telefoni/PC i zbatojnë në afate (POST /ora/hequrat), pastaj i pastrojnë.
const KODI_RE = /^\d{6}$/, SEKRET_RE = /^[0-9a-f]{64}$/;
async function sha256Hex(t) { const h = new Uint8Array(await crypto.subtle.digest('SHA-256', tekst(t))); return Array.from(h).map(b => b.toString(16).padStart(2, '0')).join(''); }
async function afatetPaTeHequrat(env, uid) {
  const af = (await env.FOTO.get('orari-afatet:' + uid, 'json')) || [];
  const hq = (await env.FOTO.get('ora-hequr:' + uid, 'json')) || [];
  if (!hq.length) return af;
  const ids = new Set(hq.map(x => x.i));
  return af.filter(a => !a.i || !ids.has(a.i));
}
function tekstOres(x) { return typeof x === 'string' ? x.replace(/[\u0000-\u001f]/g, '').trim().slice(0, 60) : ''; }
function numerOres(x) { const n = parseInt(x, 10); return Number.isFinite(n) && n > 0 && n < 100000 ? n : 0; }
function oretELidhura(v) { try { const a = JSON.parse(v || '[]'); return Array.isArray(a) ? a.filter(x => typeof x === 'string') : []; } catch (e) { return []; } }
function shtoDite(iso, n) { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
async function trajtoOren(req, env, rruga, pergjigju) {
  if (!env.FOTO) return pergjigju({ ok: false, arsye: 'mungon-kv' }, 500);
  let t = {};
  if (req.method === 'POST') { try { t = await req.json(); } catch (e) { return pergjigju({ ok: false, arsye: 'json' }, 400); } }
  if (rruga === '/ora/kodi' && req.method === 'POST') {
    if (!KODI_RE.test(t.kodi || '') || !SEKRET_RE.test(t.sekret || '')) return pergjigju({ ok: false, arsye: 'forma' }, 400);
    const h = await sha256Hex(t.sekret), para = await env.FOTO.get('ora-kodi:' + t.kodi, 'json');
    if (para && para.h !== h) return pergjigju({ ok: false, arsye: 'zene' }, 409);
    // v178: çdo kod i ri është një shkrim te KV-ja (kufi ditor), pa llogari: kufi sipas adresës së internetit. Ora merr një kod të ri çdo 15 sekonda
    // (vetëm me ekranin ndezur), pra 4 në minutë; pyetjet "a u lidha?" (i njëjti kod) s'shkruajnë asgjë dhe s'kanë kufi.
    // Ora e lidhur s'e ruan më kodin: më parë pyetja e fundit, pas lidhjes, e rikrijonte dhe kodi i përdorur vlente edhe 15 minuta të tjera.
    const tok = await env.FOTO.get('ora-tok:' + h, 'json');
    if (!para && !tok && !await meKufiri(req, env, 'ora')) return pergjigju({ ok: false, arsye: 'shume-prova' }, 429);
    // v173: modeli i orës dhe versioni i aplikacionit (telefoni i tregon te "Ora e dorës")
    if (!para && !tok) await env.FOTO.put('ora-kodi:' + t.kodi, JSON.stringify({ h, koha: Date.now(), model: tekstOres(t.model), v: numerOres(t.v) }), { expirationTtl: 900 });
    return pergjigju({ ok: true, lidhur: !!tok, emri: tok ? tok.emri || '' : '' });
  }
  // v173 (pronari: "kur osht i lidht me oren ... me te tregu me qfar ore osht e lidh ... me mujt me shkput prej appit tel"):
  // /ora/oret = orët e lidhura të llogarisë; /ora/shkeput-tel {id} = shkëputja nga telefoni; /ora/emri {emri} = emri i ri i
  // llogarisë te orët ("kur dikush po e ndrrojke username ... me ta qit userin e ri"), pa e lidhur orën prapë.
  if (rruga === '/ora/oret' || rruga === '/ora/shkeput-tel' || rruga === '/ora/emri') {
    const uid = await verifikoTokenin((req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, ''));
    if (!uid) return pergjigju({ ok: false, arsye: 'pa-hyrje' }, 401);
    const ka = await env.FOTO.get('ora-ka:' + uid), hashet = ka && ka !== '1' ? oretELidhura(ka) : [];
    const oret = [];
    for (const h of hashet) { const tk = await env.FOTO.get('ora-tok:' + h, 'json'); if (tk && tk.uid === uid) oret.push({ h, tk }); }
    if (rruga === '/ora/oret') {
      return pergjigju({ ok: true, oret: oret.map(o => ({ id: o.h.slice(0, 16), model: o.tk.model || '', koha: o.tk.koha || 0, aktiv: o.tk.aktiv || o.tk.koha || 0, v: o.tk.v || 0, emri: o.tk.emri || '' })) });
    }
    if (rruga === '/ora/shkeput-tel') {
      const id = String(t.id || '');
      const o = id.length === 16 ? oret.find(x => x.h.slice(0, 16) === id) : null;
      if (!o) return pergjigju({ ok: false, arsye: 'pa-ore' }, 404);
      await env.FOTO.delete('ora-tok:' + o.h);
      const mbeten = hashet.filter(x => x !== o.h);
      if (mbeten.length) await env.FOTO.put('ora-ka:' + uid, JSON.stringify(mbeten)); else await env.FOTO.delete('ora-ka:' + uid);
      return pergjigju({ ok: true });
    }
    const emri = String(t.emri || '').slice(0, 60);
    if (!emri) return pergjigju({ ok: false, arsye: 'emri' }, 400);
    let n = 0;
    for (const o of oret) if (o.tk.emri !== emri) { o.tk.emri = emri; await env.FOTO.put('ora-tok:' + o.h, JSON.stringify(o.tk)); n++; }
    return pergjigju({ ok: true, n });
  }
  if (rruga === '/ora/lidh' || rruga === '/ora/hequrat') {
    const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    const uid = await verifikoTokenin(token);
    if (!uid) return pergjigju({ ok: false, arsye: 'pa-hyrje' }, 401);
    if (rruga === '/ora/lidh') {
      const kodi = String(t.kodi || '').replace(/\D/g, '');
      if (!KODI_RE.test(kodi)) return pergjigju({ ok: false, arsye: 'kodi' }, 400);
      // v178: kodi është 6 shifra: pa kufi, dikush do t'i provonte me radhë dhe do ta lidhte orën e një tjetri me llogarinë e vet
      if (!await meKufiri(req, env, 'lidh')) return pergjigju({ ok: false, arsye: 'shume-prova' }, 429);
      const k = await env.FOTO.get('ora-kodi:' + kodi, 'json');
      if (!k || Date.now() - k.koha > 900000) return pergjigju({ ok: false, arsye: 'kodi' }, 404);
      // rt = refresh token i llogarisë: me të ora vepron si përdoruesi (kërkesat te ekipa), sipas rregullave të Firestore
      const rt = typeof t.rt === 'string' && t.rt.length > 20 && t.rt.length < 2000 ? t.rt : '';
      await env.FOTO.put('ora-tok:' + k.h, JSON.stringify({ uid, emri: String(t.emri || '').slice(0, 60), rt, koha: Date.now(), aktiv: Date.now(), model: k.model || '', v: k.v || 0 }));
      // ora-ka: lista e orëve të lidhura (hash-et e sekreteve), që shkëputja e njërës të mos e fshijë për të tjerat
      await env.FOTO.put('ora-ka:' + uid, JSON.stringify(Array.from(new Set(oretELidhura(await env.FOTO.get('ora-ka:' + uid)).concat([k.h])))));
      await env.FOTO.delete('ora-kodi:' + kodi);
      return pergjigju({ ok: true });
    }
    // Heqjet nga ora: kthehen për t'u zbatuar; "pastro" i heq ato që u zbatuan
    const hq = (await env.FOTO.get('ora-hequr:' + uid, 'json')) || [];
    if (Array.isArray(t.pastro) && t.pastro.length) {
      const pastro = new Set(t.pastro.map(String)), mbet = hq.filter(x => !pastro.has(x.i));
      if (mbet.length !== hq.length) { if (mbet.length) await env.FOTO.put('ora-hequr:' + uid, JSON.stringify(mbet)); else await env.FOTO.delete('ora-hequr:' + uid); }
      return pergjigju({ ok: true, hequrat: mbet });
    }
    return pergjigju({ ok: true, hequrat: hq });
  }
  // Thirrjet e orës
  const sekret = String(req.headers.get('X-Stoku-Ora') || '');
  if (!SEKRET_RE.test(sekret)) return pergjigju({ ok: false, arsye: 'pa-lidhje' }, 401);
  const tok = await env.FOTO.get('ora-tok:' + await sha256Hex(sekret), 'json');
  if (!tok || !tok.uid) return pergjigju({ ok: false, arsye: 'pa-lidhje' }, 401);
  const uid = tok.uid;
  if (rruga === '/ora/sot' && req.method === 'GET') {
    const u = new URL(req.url), tz = u.searchParams.get('tz') || 'Europe/Belgrade';
    // v173: "hera e fundit aktive", versioni dhe modeli: shkruhen më së shumti një herë në orë (kufiri i shkrimeve të KV-së)
    const vO = numerOres(u.searchParams.get('v')), mO = tekstOres(u.searchParams.get('m'));
    if (Date.now() - (tok.aktiv || 0) > 3600000 || (vO && vO !== tok.v) || (mO && mO !== tok.model)) {
      tok.aktiv = Date.now(); if (vO) tok.v = vO; if (mO) tok.model = mO;
      try { await env.FOTO.put('ora-tok:' + await sha256Hex(sekret), JSON.stringify(tok)); } catch (e) { /* kufiri i KV-së: herën tjetër */ }
    }
    const sot = kohaLokale(Date.now(), tzIVlefshem(tz) ? tz : 'Europe/Belgrade').dita, javaFund = shtoDite(sot, 7);
    const af = await afatetPaTeHequrat(env, uid);
    const lista = af.filter(a => a.d === sot).sort((x, y) => (x.e || '').localeCompare(y.e || '')).slice(0, 60);
    const java = af.filter(a => a.d > sot && a.d <= javaFund).sort((x, y) => x.d < y.d ? -1 : x.d > y.d ? 1 : 0);
    const skaduaraL = af.filter(a => a.d < sot).sort((x, y) => x.d < y.d ? 1 : x.d > y.d ? -1 : 0);
    return pergjigju({ ok: true, dita: sot, emri: tok.emri || '', ekipa: !!tok.rt, sot: lista, java: java.slice(0, 60), javaN: java.length, skaduara: skaduaraL.length, skaduaraL: skaduaraL.slice(0, 60) });
  }
  // v166: krejt afatet aktive (ora: "8–30 ditë", "Mbi 30 ditë" dhe kërkimi sipas produktit, furnizuesit ose barkodit).
  // d7/d30: kufijtë (data e sotme + 7 / + 30 ditë), që ora t'i ndajë pa e llogaritur vetë datën.
  if (rruga === '/ora/krejt' && req.method === 'GET') {
    const u = new URL(req.url), tz = u.searchParams.get('tz') || 'Europe/Belgrade';
    const sot = kohaLokale(Date.now(), tzIVlefshem(tz) ? tz : 'Europe/Belgrade').dita;
    const af = (await afatetPaTeHequrat(env, uid)).slice().sort((x, y) => x.d < y.d ? -1 : x.d > y.d ? 1 : (x.e || '').localeCompare(y.e || ''));
    return pergjigju({ ok: true, dita: sot, d7: shtoDite(sot, 7), d30: shtoDite(sot, 30), krejt: af });
  }
  if (rruga === '/ora/hiq' && req.method === 'POST') {
    // "ids" (v162): "Hiqi krejt" në një kërkesë të vetme. Disa kërkesa njëra pas tjetrës në të njëjtin çelës KV dështonin.
    const ids = (Array.isArray(t.ids) ? t.ids : [t.i]).map(x => String(x || '').slice(0, 60)).filter(Boolean).slice(0, 200);
    if (!ids.length) return pergjigju({ ok: false, arsye: 'id' }, 400);
    const teReja = new Set(ids);
    let hq = (await env.FOTO.get('ora-hequr:' + uid, 'json')) || [];
    hq = hq.filter(x => !teReja.has(x.i));
    // v168: ora kur u shtyp heqja në orën e dorës (edhe pa internet: ora e ruan dhe e dërgon më vonë). "koha" për një, "kohet"
    // (njësoj si "ids") për disa. Pranohet vetëm kohë e kaluar deri 7 ditë; e ardhshme (ora e dorës përpara) ose e pavlefshme → tani.
    const tani = Date.now();
    const kohaE = (k) => { k = Number(k); return Number.isFinite(k) && k > 0 && k <= tani && tani - k <= 7 * 864e5 ? Math.floor(k) : tani; };
    const kohet = Array.isArray(t.kohet) ? t.kohet : [];
    if (!t.zhbej) ids.forEach((i, n) => hq.push({ i, koha: kohaE(Array.isArray(t.ids) ? kohet[n] : t.koha) }));
    // 2.1.2027: deri sa afate mban serveri. Më parë mbeteshin vetëm 200 të fundit: "Hiqi të gjitha" me më shumë, para se telefoni/PC-ja t'i
    // zbatonte, i humbte të parat pa gabim dhe ato ktheheshin në orë.
    hq = hq.slice(-AFATET_MAKS);
    if (hq.length) await env.FOTO.put('ora-hequr:' + uid, JSON.stringify(hq)); else await env.FOTO.delete('ora-hequr:' + uid);
    return pergjigju({ ok: true });
  }
  if (rruga === '/ora/shkeput' && req.method === 'POST') {
    const h = await sha256Hex(sekret);
    await env.FOTO.delete('ora-tok:' + h);
    // ora-ka hiqet kur s'mbetet asnjë orë e lidhur (vlera e vjetër "1" s'tregon sa ka: mbetet). Heqjet e pazbatuara
    // (ora-hequr) mbeten: telefoni/PC-ja i merr ende përmes /ora/hequrat.
    const ka = await env.FOTO.get('ora-ka:' + uid);
    if (ka && ka !== '1') {
      const mbeten = oretELidhura(ka).filter(x => x !== h);
      if (mbeten.length) await env.FOTO.put('ora-ka:' + uid, JSON.stringify(mbeten)); else await env.FOTO.delete('ora-ka:' + uid);
    }
    return pergjigju({ ok: true });
  }
  if (rruga === '/ora/koleget' || rruga === '/ora/kerkese') {
    const id = await idTokenPerOren(env, sekret, tok);
    if (!id) return pergjigju({ ok: false, arsye: 'rilidh' }, 403);
    // Grupi i përdoruesit (perdoruesit/{uid}.grupi, v164): '' = s'është në asnjë grup (s'ka kolegë);
    // pa fushën fare (aplikacioni ende i vjetër): ekipa e vjetër (ekipa_anetaret)
    let grupiOres = null;
    try { const pu = await lexoDoc('perdoruesit/' + uid, id.token); grupiOres = pu && typeof pu.grupi === 'string' ? pu.grupi : null; } catch (e) { /* ok */ }
    if (grupiOres === '') return pergjigju(rruga === '/ora/koleget' ? { ok: true, koleget: [] } : { ok: false, arsye: 'pa-grup' }, rruga === '/ora/koleget' ? 200 : 400);
    const anetaretRruga = grupiOres ? 'grupet/' + grupiOres + '/anetaret' : 'ekipa_anetaret';
    if (rruga === '/ora/koleget') {
      const lista = [];
      try {
        const r = await fetch(FS + '/' + anetaretRruga + '?pageSize=300', { headers: { Authorization: 'Bearer ' + id.token } });
        // s'është më anëtar (p.sh. pronari e hoqi nga grupi): s'ka kolegë
        if (r.status === 403 && grupiOres) return pergjigju({ ok: true, koleget: [] });
        if (!r.ok) return pergjigju({ ok: false, arsye: 'firestore-' + r.status }, 502);
        const j = await r.json();
        (j.documents || []).forEach(d => {
          const u = d.name.split('/').pop(), x = objektNga(d.fields || {});
          if (u !== uid) lista.push({ uid: u, emri: String(x.emri || u) });
        });
      } catch (e) { return pergjigju({ ok: false, arsye: 'rrjeti' }, 502); }
      lista.sort((a, b) => a.emri.localeCompare(b.emri));
      return pergjigju({ ok: true, koleget: lista });
    }
    // Kërkesë për heqje nga rafti: si te telefoni (ekipa.js kerkoHeqjen) + push te marrësit (/kerkese)
    const produktet = (Array.isArray(t.produktet) ? t.produktet : []).slice(0, 20)
      .map(x => ({ produkti: String((x && x.produkti) || '').slice(0, 120), barkodi: String((x && x.barkodi) || '').slice(0, 40) }))
      .filter(x => x.produkti || x.barkodi);
    if (!produktet.length) return pergjigju({ ok: false, arsye: 'bosh' }, 400);
    const perUid = /^[A-Za-z0-9_-]{1,128}$/.test(t.perUid || '') ? t.perUid : '';
    let marresit = [];
    try {
      const r = await fetch(FS + '/' + anetaretRruga + '?pageSize=300', { headers: { Authorization: 'Bearer ' + id.token } });
      const j = r.ok ? await r.json() : {};
      marresit = (j.documents || []).map(d => d.name.split('/').pop()).filter(u => u !== uid && (!perUid || u === perUid));
    } catch (e) { /* bosh */ }
    if (!marresit.length) return pergjigju({ ok: false, arsye: perUid ? 'anetari' : 'pa-kolege' }, 400);
    const koha = Date.now(), fid = idERe(), shenim = String(t.shenim || '').slice(0, 300);
    const baza = { lloji: 'kerkese-heqje', uid, emri: id.emri, koha, produkti: produktet[0].produkti, barkodi: produktet[0].barkodi, produktet, shenim };
    const ok1 = await shkruajDoc(grupiOres ? 'grupet/' + grupiOres + '/feed' : 'ekipa_feed', fid, Object.assign({}, baza, { perUid, perEmri: String(t.perEmri || '').slice(0, 60) }), id.token);
    if (!ok1) return pergjigju({ ok: false, arsye: 'firestore' }, 502);
    await Promise.all(marresit.map(u => shkruajDoc('perdoruesit/' + u + '/njoftimet', idERe(),
      Object.assign({}, baza, { kerkeseId: fid, perKrejt: !perUid, lexuar: false }, grupiOres ? { grupi: grupiOres } : {}), id.token)));
    // Push te pajisjet e marrësve, me të njëjtën rrugë si telefoni
    try {
      await W.fetch(new Request('https://stoku-push.local/kerkese', { method: 'POST', headers: { Authorization: 'Bearer ' + id.token, 'Content-Type': 'application/json', Origin: ORIGJINAT[0] }, body: JSON.stringify(grupiOres ? { id: fid, grupi: grupiOres } : { id: fid }) }), env, {});
    } catch (e) { /* njoftimi te zilja mbetet */ }
    return pergjigju({ ok: true, n: marresit.length });
  }
  return pergjigju({ ok: false, arsye: 'rruga' }, 404);
}
// ID token i Firebase për orën, nga refresh token-i që telefoni ia dha gjatë lidhjes
const FIREBASE_API_KEY = 'AIzaSyCttsCATjbQQ8LaspIb1BnFrsnzusKy6IY';
async function idTokenPerOren(env, sekret, tok) {
  if (!tok.rt) return null;
  try {
    const r = await fetch('https://securetoken.googleapis.com/v1/token?key=' + FIREBASE_API_KEY, {
      method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(tok.rt)
    });
    if (!r.ok) return null;
    const j = await r.json();
    if (!j.id_token || j.user_id !== tok.uid) return null;
    if (j.refresh_token && j.refresh_token !== tok.rt) {
      tok.rt = j.refresh_token;
      await env.FOTO.put('ora-tok:' + await sha256Hex(sekret), JSON.stringify(tok));
    }
    let email = '';
    try { email = JSON.parse(new TextDecoder().decode(b64uDekodo(j.id_token.split('.')[1]))).email || ''; } catch (e) { /* ok */ }
    return { token: j.id_token, emri: String(email).split('@')[0] || tok.emri || '' };
  } catch (e) { return null; }
}
function idERe() { const a = new Uint8Array(15); crypto.getRandomValues(a); return Array.from(a).map(b => 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'[b % 62]).join('').slice(0, 20); }
function vleraPer(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === 'string') return { stringValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(vleraPer) } };
  const fields = {}; for (const k in v) fields[k] = vleraPer(v[k]); return { mapValue: { fields } };
}
async function shkruajDoc(koleksioni, id, obj, token) {
  const fields = {}; for (const k in obj) fields[k] = vleraPer(obj[k]);
  try {
    const r = await fetch(FS + '/' + koleksioni + '?documentId=' + encodeURIComponent(id), { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify({ fields }) });
    return r.ok;
  } catch (e) { return false; }
}
async function hashEndpoint(endpoint) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', tekst(endpoint)));
  return Array.from(h.slice(0, 10)).map(b => b.toString(16).padStart(2, '0')).join('');
}
// v178: gabimi i leximit (p.sh. kufiri ditor i KV-së) hidhet. Më parë kthehej {} dhe shkrimi pas tij i fshinte oraret e krejt të tjerëve.
async function lexoIndeksinEOrareve(env) { return (await env.FOTO.get('orari-indeksi', 'json')) || {}; }
async function trajtoOrarin(req, env, pergjigju) {
  if (!env.FOTO) return pergjigju({ ok: false, arsye: 'mungon-kv' }, 500);
  const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  const uid = await verifikoTokenin(token);
  if (!uid) return pergjigju({ ok: false, arsye: 'pa-hyrje' }, 401);
  let t = {};
  try { t = await req.json(); } catch (e) { return pergjigju({ ok: false, arsye: 'json' }, 400); }
  // Afatet e përdoruesit (të përbashkëta për krejt pajisjet e tij)
  if (Array.isArray(t.afatet)) {
    // Nga kompjuteri: ruhen vetëm nëse përdoruesi e ka njoftimin ditor të ndezur në ndonjë pajisje (kursehen shkrimet)
    if (t.vetemMeOrar && !(await env.FOTO.get('ora-ka:' + uid)) && !Object.keys(await lexoIndeksinEOrareve(env)).some(k => k.indexOf('orari:' + uid + ':') === 0)) return pergjigju({ ok: true, paOrar: true });
    const af = t.afatet.slice(0, AFATET_MAKS).filter(a => a && DATA_RE.test(a.d || '')).map(a => {
      const x = { e: String(a.e || '').slice(0, 120), b: String(a.b || '').slice(0, 40), d: a.d };
      if (a.i) x.i = String(a.i).slice(0, 60);
      if (typeof a.s === 'number' && isFinite(a.s)) x.s = a.s;
      if (a.f) x.f = String(a.f).slice(0, 80); // v166: furnizuesi (kërkimi në orë)
      if (a.mk) x.mk = String(a.mk).slice(0, 60); // v167: emri i marketit (njoftimi ditor sipas marketeve, ora)
      return x;
    });
    await env.FOTO.put('orari-afatet:' + uid, JSON.stringify(af));
  }
  const pj = t.pajisja || {};
  if (t.aktiv === undefined && !t.statusi && !t.pastroPajisjen) return pergjigju({ ok: true });
  const fcm = typeof pj.fcm === 'string' && FCM_RE.test(pj.fcm) ? pj.fcm : ''; // aplikacioni Android (Firebase Cloud Messaging)
  if (fcm) pj.endpoint = 'fcm:' + fcm;
  else if (typeof pj.endpoint !== 'string' || !/^https:\/\//.test(pj.endpoint) || pj.endpoint.length > 1000) return pergjigju({ ok: false, arsye: 'pajisja' }, 400);
  const hashP = await hashEndpoint(pj.endpoint);
  const celesi = 'orari:' + uid + ':' + hashP;
  const ind = await lexoIndeksinEOrareve(env);
  // Një pajisje (adresë njoftimesh) i përket vetëm llogarisë që është hyrë aty. Oraret e llogarive të tjera për të
  // njëjtën pajisje (p.sh. dikush doli pa internet dhe orari i tij s'u hoq) fshihen: përndryshe pajisja merrte çdo
  // ditë njoftimin e një llogarie që s'është më aty.
  async function hiqTeTjeret() {
    const te = Object.keys(ind).filter(k => k !== celesi && k.indexOf('orari:') === 0 && k.slice(k.lastIndexOf(':') + 1) === hashP);
    for (const k of te) { await env.FOTO.delete(k); delete ind[k]; }
    return te.length;
  }
  if (t.pastroPajisjen) {
    let n = await hiqTeTjeret();
    // edheTimin: kjo llogari e ka njoftimin ditor të fikur në këtë pajisje, por fikja s'arriti te serveri (dalje pa internet)
    if (t.edheTimin && ind[celesi]) { await env.FOTO.delete(celesi); delete ind[celesi]; n++; }
    if (n) await env.FOTO.put('orari-indeksi', JSON.stringify(ind));
    return pergjigju({ ok: true, pastruar: n });
  }
  // Gjendja e orarit të kësaj pajisjeje (për Cilësimet → Njoftimet): a ekziston, kur u dërgua së fundi dhe si
  if (t.statusi) {
    const x = ind[celesi] || null, g = (x && ((await env.FOTO.get('orari-gjendja', 'json')) || {})[celesi]) || null; // v178: rezultatet e Cron-it
    const cron = (await lexoCronin(env)).koha || null;
    const af = await env.FOTO.get('orari-afatet:' + uid, 'json');
    return pergjigju({ ok: true, ekziston: !!x, ora: x && x.ora, dita: x && (g && g.ora === x.ora && g.dita ? g.dita : x.dita), rez: x && (g || x).rez, kohaRez: x && (g || x).kohaRez, cron, afatet: af ? af.length : null });
  }
  if (!t.aktiv) {
    await env.FOTO.delete(celesi);
    if (ind[celesi]) { delete ind[celesi]; await env.FOTO.put('orari-indeksi', JSON.stringify(ind)); }
    return pergjigju({ ok: true, aktiv: false });
  }
  if (!ORA_RE.test(t.ora || '')) return pergjigju({ ok: false, arsye: 'ora' }, 400);
  const tz = String(t.tz || 'Europe/Belgrade');
  if (!tzIVlefshem(tz)) return pergjigju({ ok: false, arsye: 'tz' }, 400);
  if (!fcm && (!/^[A-Za-z0-9_-]{20,200}$/.test(pj.p256dh || '') || !/^[A-Za-z0-9_-]{10,100}$/.test(pj.auth || ''))) return pergjigju({ ok: false, arsye: 'pajisja' }, 400);
  const teTjeret = await hiqTeTjeret(); // vetëm pasi kërkesa doli e vlefshme
  const rek = { uid, ora: t.ora, tz, platforma: t.platforma === 'pc' ? 'pc' : 'tel', pajisja: fcm ? { endpoint: pj.endpoint, fcm } : { endpoint: pj.endpoint, p256dh: pj.p256dh, auth: pj.auth } };
  await env.FOTO.put(celesi, JSON.stringify(rek));
  // E njëjta orë → s'ndryshon asgjë (s'ridërgohet sot). Orë e re: nëse është ende përpara sot, njoftimi vjen sot në
  // orën e re (edhe nëse sot është dërguar një herë në orën e vjetër); nëse ka kaluar, nga nesër.
  const para = ind[celesi];
  if (para && para.ora === t.ora && para.tz === tz) {
    // E njëjta orë: indeksi rishkruhet vetëm nëse u hoq ndonjë orar i vjetër (kursehen shkrimet e KV-së, 1000/ditë)
    if (teTjeret) await env.FOTO.put('orari-indeksi', JSON.stringify(ind));
    return pergjigju({ ok: true, aktiv: true, ora: t.ora });
  }
  const lok = kohaLokale(Date.now(), tz), [hh, mm] = t.ora.split(':').map(Number);
  const dita = lok.minuta >= hh * 60 + mm ? lok.dita : '';
  ind[celesi] = Object.assign({}, para || {}, { ora: t.ora, tz, dita });
  await env.FOTO.put('orari-indeksi', JSON.stringify(ind));
  return pergjigju({ ok: true, aktiv: true, ora: t.ora });
}
// v178: gjendja e dërgimeve ({ ora, tz, dita, rez, kohaRez, prova, provaDita } për çdo pajisje) ruhet veç, te 'orari-gjendja', dhe e shkruan VETËM
// Cron-i. Më parë rrinte brenda 'orari-indeksi': Cron-i e rishkruante krejt indeksin, dhe orari që dikush e vendoste në të njëjtin minutë humbte
// (një shkrim i ri te KV-ja duket në vendet e tjera deri 60 sekonda më vonë).
const DITOR_MAKS = 40; // pajisje për ekzekutim: plani falas lejon 50 kërkesa dalëse; të tjerat në minutën tjetër (dritarja është një orë)
async function dergoNjoftimetDitore(env, tani, shprehja) {
  const ind = await lexoIndeksinEOrareve(env);
  const hiqet = new Set(), radha = [];
  let gj = null, derguar = 0, vapid = null;
  for (const celesi of Object.keys(ind)) {
    const x = ind[celesi];
    if (!x || !ORA_RE.test(x.ora || '') || !tzIVlefshem(x.tz)) { hiqet.add(celesi); continue; }
    const lok = kohaLokale(tani, x.tz), [hh, mm] = x.ora.split(':').map(Number), synimi = hh * 60 + mm;
    // Brenda orës pas kohës së zgjedhur (Cron mund të vonohet pak) dhe vetëm një herë në ditë
    if (x.dita === lok.dita || lok.minuta < synimi || lok.minuta >= synimi + 60) continue;
    if (!gj) gj = (await env.FOTO.get('orari-gjendja', 'json')) || {};
    const g = gj[celesi] && gj[celesi].ora === x.ora && gj[celesi].tz === x.tz ? gj[celesi] : { ora: x.ora, tz: x.tz };
    if (g.dita === lok.dita || radha.length >= DITOR_MAKS) continue;
    // Gabim i përkohshëm (p.sh. 503 nga Google): provohet sërish në minutën tjetër, tri herë. Dita shënohet e kryer
    // vetëm kur njoftimi shkoi, kur s'kishte çka të thuhej, ose pas provës së tretë.
    g.prova = (g.provaDita === lok.dita ? Number(g.prova) || 0 : 0) + 1; g.provaDita = lok.dita; g.kohaRez = tani;
    gj[celesi] = g;
    radha.push({ celesi, g, dita: lok.dita, nePike: lok.minuta === synimi });
  }
  const ruajGjendjen = async () => {
    for (const k of Object.keys(gj)) if (!ind[k] || hiqet.has(k)) delete gj[k];
    await env.FOTO.put('orari-gjendja', JSON.stringify(gj));
  };
  // Prova shënohet PARA dërgimit. Kur KV-ja s'pranon shkrime (kufiri ditor), dërgohet vetëm në minutën e saktë: përndryshe i njëjti njoftim vinte
  // çdo minutë për një orë.
  let uRuajt = true;
  if (radha.length) { try { await ruajGjendjen(); } catch (e) { uRuajt = false; await shenoGabimin(env, tani, 'gjendja: ' + String(e && e.message || e)); } }
  const afatetPerUid = {};
  for (const { celesi, g, dita, nePike } of radha) {
    if (!uRuajt && !nePike) continue;
    const kryer = () => { g.dita = dita; delete g.prova; delete g.provaDita; };
    try {
      const rek = await env.FOTO.get(celesi, 'json');
      if (!rek) { if (g.prova >= 3) hiqet.add(celesi); continue; } // tri minuta radhazi pa të: s'ekziston më (jo vetëm KV-ja e vonuar)
      if (!(rek.uid in afatetPerUid)) afatetPerUid[rek.uid] = await afatetPaTeHequrat(env, rek.uid);
      const nj = njoftimiDitor(afatetPerUid[rek.uid], dita);
      if (!nj) { g.rez = 'asgje'; kryer(); continue; }
      if (!vapid) vapid = await pergatitVapid(env);
      const ng = { lloji: 'afatet', nl: 'ditor', titulli: nj.titulli, teksti: nj.teksti, tag: 'stoku-ditor', koha: tani,
        url: rek.platforma === 'pc' ? './pc.html#/afatet' : './index.html#afatet' };
      const st = await dergoPush(rek.pajisja, ng, vapid);
      g.rez = st >= 200 && st < 300 ? 'derguar' : 'gabim-' + st;
      if (st >= 200 && st < 300) { derguar++; kryer(); }
      else if (st === 404 || st === 410) { await env.FOTO.delete(celesi); hiqet.add(celesi); }
      else if (g.prova >= 3) kryer(); // tri prova: mjaft për sot
    } catch (e) {
      g.rez = 'gabim'; // një pajisje e prishur s'i ndal të tjerat
      if (g.prova >= 3) kryer();
    }
  }
  if (radha.length && uRuajt) await ruajGjendjen();
  if (hiqet.size) {
    const iRi = await lexoIndeksinEOrareve(env);
    hiqet.forEach(k => { delete iRi[k]; });
    await env.FOTO.put('orari-indeksi', JSON.stringify(iRi));
  }
  return derguar;
}
// Shenja që Cron-i punon (e sheh aplikacioni te Cilësimet → Njoftimet). Gabimi i shkrimit ruhet te 'orari-cron-gabim'.
async function shenoCronin(env, tani, shprehja) {
  try {
    const para = await lexoCronin(env);
    if (!para.koha || tani - para.koha >= 10 * 60000 || (shprehja || null) !== (para.shprehja || null))
      await env.FOTO.put('orari-cron', JSON.stringify({ koha: tani, shprehja: shprehja || null }));
  } catch (e) { await shenoGabimin(env, tani, 'shenja: ' + String(e && e.message || e)); }
}
// Gabimi i Cron-it: del te Logs i Cloudflare dhe te health ("cronGabim"). I njëjti gabim rishkruhet më së shumti
// një herë në 10 min, që të mos harxhohen shkrimet e KV-së kur Cron-i punon çdo minutë.
async function shenoGabimin(env, tani, mesazh) {
  mesazh = mesazh.slice(0, 300);
  console.error('stoku-push cron:', mesazh);
  try {
    const para = await env.FOTO.get('orari-cron-gabim', 'json');
    if (para && para.mesazh === mesazh && tani - para.koha < 10 * 60000) return;
    await env.FOTO.put('orari-cron-gabim', JSON.stringify({ koha: tani, mesazh }));
  } catch (x) { console.error('stoku-push cron: gabimi s\'u ruajt:', String(x && x.message || x)); }
}
async function provoShkrimin(env) {
  try {
    const para = await env.FOTO.get('kv-prove', 'json');
    if (para && Date.now() - para.koha < 10 * 60000) return { ok: para.ok, koha: para.koha, mesazh: para.mesazh || null };
    const o = { ok: true, koha: Date.now() };
    await env.FOTO.put('kv-prove', JSON.stringify(o));
    return o;
  } catch (e) { return { ok: false, koha: Date.now(), mesazh: String(e && e.message || e).slice(0, 200) }; }
}
export { njoftimiDitor, kohaLokale, dergoNjoftimetDitore, ktheAfatetEKolegeve, tekstiINjoftimit, llojiINjoftimit, llojiIFikur };

// ---------------- v169: "Afat për një koleg" (aplikacioni v297) ----------------
// Kolegu e pranon ose e refuzon afatin (njoftimi 'afat-dergim'). Pa vendim brenda 10 ditëve, Cron-i ia kthen dërguesit:
// njoftimi i kolegut shënohet 'skadoi' (s'pranohet më), dërguesi merr 'afat-kthyer' (id "k"+id, njësoj si refuzimi, që
// aplikacioni e fut afatin një herë të vetme) dhe push në pajisjet e tij. Të drejtat: FCM_SA (llogaria e shërbimit).
// KV: 'afat-kolegu' = { id: { per, uid, g, koha, afat } }: një lexim në minutë, shkrime vetëm kur ndryshon.
const AFAT_KOLEGU_MS = 10 * 86400000;
const AFAT_KOLEGU_MAKS = 2000;
async function lexoAfatetEKolegeve(env) { return (await env.FOTO.get('afat-kolegu', 'json')) || {}; } // gabimi hidhet (si te lexoIndeksinEOrareve)
function afatiIPastër(a) {
  a = a && typeof a === 'object' ? a : {};
  const o = { barkodi: String(a.barkodi || '').slice(0, 64), emri: String(a.emri || '').slice(0, 200) };
  if (DATA_RE.test(String(a.data || ''))) o.data = String(a.data);
  if (typeof a.sasia === 'number' && isFinite(a.sasia) && a.sasia >= 0) o.sasia = Math.floor(a.sasia);
  if (a.furnizuesi) o.furnizuesi = String(a.furnizuesi).slice(0, 200);
  return o;
}
async function regjistroAfatinPerKolegun(env, id, per, uid, grupi, n) {
  const ind = await lexoAfatetEKolegeve(env);
  if (ind[id]) return;
  const ids = Object.keys(ind);
  if (ids.length >= AFAT_KOLEGU_MAKS) return; // kufiri (s'duhet të arrihet): aplikacioni i dërguesit ka rezervën e vet
  ind[id] = { per, uid, g: grupi, koha: Number(n._krijuarSe) || Number(n.koha) || Date.now(), afat: afatiIPastër(n.afat) };
  await env.FOTO.put('afat-kolegu', JSON.stringify(ind));
}
// Ndryshon vetëm fushat e dhëna te një dokument që ekziston (updateMask)
async function perditesoFushat(rruga, obj, token) {
  const fields = {}; for (const k in obj) fields[k] = vleraPer(obj[k]);
  const q = Object.keys(obj).map(k => 'updateMask.fieldPaths=' + encodeURIComponent(k)).join('&') + '&currentDocument.exists=true';
  const r = await fetch(FS + '/' + rruga + '?' + q, { method: 'PATCH', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify({ fields }) });
  if (!r.ok) { const e = new Error('firestore-' + r.status); e.status = r.status; throw e; }
}
async function ktheAfatetEKolegeve(env, tani) {
  if (!env.FOTO || !env.FCM_SA) return 0;
  const ind = await lexoAfatetEKolegeve(env);
  const teSkaduara = Object.keys(ind).filter(id => ind[id] && tani - (Number(ind[id].koha) || 0) >= AFAT_KOLEGU_MS);
  if (!teSkaduara.length) return 0;
  const at = await tokeniAdmin(env);
  const kryer = []; // id-të e mbaruara
  let kthyer = 0;
  for (const id of teSkaduara.slice(0, 8)) { // kufiri i kërkesave dalëse për ekzekutim (plani falas)
    const x = ind[id];
    try {
      const rN = 'perdoruesit/' + x.per + '/njoftimet/' + id;
      const n = await lexoDoc(rN, at);
      let kthe;
      if (n) kthe = !n.vendim; // kolegu e pranoi/refuzoi: s'ka çka të bëhet (refuzimin e ktheu vetë aplikacioni i tij)
      else kthe = !(await lexoDoc('perdoruesit/' + x.uid + '/njoftimet/p' + id, at)); // u fshi: kthehet vetëm nëse s'u pranua
      if (kthe) {
        if (n) await perditesoFushat(rN, { vendim: 'skadoi', vendosurSe: tani, lexuar: true }, at);
        let emriK = '';
        try { const a = await lexoDoc('grupet/' + x.g + '/anetaret/' + x.per, at); emriK = a && a.emri ? String(a.emri).slice(0, 60) : ''; } catch (e) { /* ok */ }
        const nj = { lloji: 'afat-kthyer', arsye: 'skadoi', afat: x.afat || {}, dergimId: id, grupi: x.g, uid: x.per, emri: emriK, koha: tani, lexuar: false };
        // vetëm krijim: nëse kolegu e refuzoi ndërkohë (i njëjti id), s'dyfishohet
        if (await shkruajDoc('perdoruesit/' + x.uid + '/njoftimet', 'k' + id, nj, at)) {
          kthyer++;
          await dergoPushPerdoruesit(env, at, x.uid, x.g, { lloji: 'njoftim', nl: String(nj.lloji || 'afat-kthyer'), titulli: 'Stoku · Grupi', teksti: tekstiINjoftimit(nj), tag: 'ek-nj-k' + id, koha: tani, pamja: 'njoftimet' });
        }
      }
      kryer.push(id);
    } catch (e) {
      console.error('stoku-push afat-kolegu:', id, String(e && e.message || e));
      if (tani - (Number(x.koha) || 0) > AFAT_KOLEGU_MS + 3 * 86400000) kryer.push(id); // 3 ditë prova: mjaft
    }
  }
  if (kryer.length) { // v178: lexohet sërish, që një afat i dërguar ndërkohë të mos humbë
    const iRi = await lexoAfatetEKolegeve(env);
    kryer.forEach(id => { delete iRi[id]; });
    await env.FOTO.put('afat-kolegu', JSON.stringify(iRi));
  }
  return kthyer;
}
// v171 (web v303): /grupi { lloji: 'ftese' | 'kerkese', id }. Dokumenti lexohet ME TOKENIN E DËRGUESIT (rregullat: ftesën e
// lexon anëtari i grupit, kërkesën kërkuesi) dhe duhet të jetë i tiji e i freskët; teksti ndërtohet këtu. Pajisjet e marrësit
// (të ftuarit te grupi i tij, ose pronarëve të grupit) i gjen tokeni i administratorit (FCM_SA): dërguesi s'është në atë grup.
async function trajtoGrupin(env, token, uid, trupi, pergjigju) {
  if (!env.FCM_SA) return pergjigju({ ok: false, arsye: 'pa-fcm-sa' }, 500);
  const lloji = String(trupi.lloji || ''), id = String(trupi.id || '');
  if (!/^[A-Za-z0-9_-]{4,200}$/.test(id) || (lloji !== 'ftese' && lloji !== 'kerkese')) return pergjigju({ ok: false, arsye: 'id' }, 400);
  let d;
  try { d = await lexoDoc((lloji === 'ftese' ? 'ftesat/' : 'kerkesat_grupi/') + id, token); }
  catch (e) { if (e.status === 403) return pergjigju({ ok: false, arsye: 'rregullat' }, 403); throw e; }
  if (!d) return pergjigju({ ok: false, arsye: 's-u-gjet' }, 404);
  if (!iFreskët(d)) return pergjigju({ ok: false, arsye: 'i-vjeter' }, 409);
  const at = await tokeniAdmin(env);
  const emriG = String(d.grupiEmri || '').slice(0, 60) || 'pa emër';
  let n = 0;
  if (lloji === 'ftese') {
    if (d.ngaUid !== uid || typeof d.uid !== 'string' || !d.uid || d.uid === uid) return pergjigju({ ok: false, arsye: 'jo-i-yti' }, 403);
    let g = '';
    try { const p = await lexoDoc('perdoruesit/' + d.uid, at); g = p && /^[A-Za-z0-9_-]{2,64}$/.test(String(p.grupi || '')) ? String(p.grupi) : ''; } catch (e) { /* ok */ }
    if (!g) return pergjigju({ ok: true, derguar: 0, arsye: 'pa-grup' }); // pa grup: pajisjet s'janë të regjistruara askund
    await dergoPushPerdoruesit(env, at, d.uid, g, { lloji: 'njoftim', nl: 'ftese', titulli: 'Stoku · Ftesë në grup', tag: 'ek-ft-' + id, koha: Number(d.koha) || Date.now(), pamja: 'anetaret',
      teksti: (String(d.ngaEmri || '').slice(0, 40) || 'Dikush') + ' të fton në grupin "' + emriG + '". Hape Grupin për ta pranuar.' });
    n = 1;
  } else {
    if (d.uid !== uid || !/^[A-Za-z0-9_-]{2,64}$/.test(String(d.gid || ''))) return pergjigju({ ok: false, arsye: 'jo-i-yti' }, 403);
    let pronaret = [];
    try { pronaret = (await listoAnetaret(at, 'grupet/' + d.gid + '/anetaret')).filter(a => a.roli === 'pronar' && a.id !== uid).map(a => a.id).slice(0, 5); } catch (e) { /* ok */ }
    for (const p of pronaret) {
      await dergoPushPerdoruesit(env, at, p, d.gid, { lloji: 'njoftim', nl: 'kerkese-grupi', titulli: 'Stoku · Kërkesë për grupin', tag: 'ek-kr-' + id, koha: Number(d.koha) || Date.now(), pamja: 'anetaret',
        teksti: (String(d.emri || '').slice(0, 40) || 'Dikush') + ' kërkon të hyjë në grupin tënd. Hape Grupin për ta pranuar.' });
      n++;
    }
  }
  return pergjigju({ ok: true, derguar: n });
}
// Anëtarët e grupit me rolin: [{ id, roli }]
async function listoAnetaret(token, koleksioni) {
  const r = await fetch(FS + '/' + koleksioni + '?pageSize=300', { headers: { Authorization: 'Bearer ' + token } });
  if (!r.ok) { const e = new Error('firestore-' + r.status); e.status = r.status; throw e; }
  const j = await r.json();
  return (j.documents || []).map(x => ({ id: String(x.name || '').split('/').pop(), roli: x.fields && x.fields.roli && x.fields.roli.stringValue || '' }));
}
// Push te pajisjet e një përdoruesi të grupit (me tokenin e administratorit)
async function dergoPushPerdoruesit(env, at, uid, grupi, ngarkesa) {
  let pajisjet = [];
  try { pajisjet = (await listoPajisjet(at, 'grupet/' + grupi + '/push')).filter(a => a.uid === uid); } catch (e) { return; }
  const pare = new Set();
  pajisjet = pajisjet.filter(a => !pare.has(a.endpoint) && pare.add(a.endpoint)).slice(0, 10);
  const vapid = await pergatitVapid(env);
  await Promise.all(pajisjet.map(async a => {
    try {
      const faqja = ngarkesa.pamja === 'anetaret' ? 'anetaret' : 'njoftimet'; // v171: ftesat/kërkesat hapin Grupin
      const st = await dergoPush(a, Object.assign({}, ngarkesa, { url: ngarkesa.pamja === 'gabimet' ? (a.platforma === 'pc' ? './pc.html#gabimet' : './index.html#gabimet') : a.platforma === 'pc' ? './pc.html#/ekipa/' + faqja : './index.html#ekipa-' + faqja }), vapid);
      if (st === 404 || st === 410) await fshiDoc('grupet/' + grupi + '/push/' + a.id, at);
    } catch (e) { /* një pajisje e prishur s'i ndal të tjerat */ }
  }));
}

// ---------------- Fotot e profilit (Cloudflare KV) ----------------
const FOTO_MAKS = 150 * 1024;
const PROJEKTI_ISS = 'https://securetoken.google.com/' + PROJEKTI;
const JWK_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
let jwkCache = { celesat: null, skadon: 0 };
async function celesatEGoogle() {
  if (jwkCache.celesat && Date.now() < jwkCache.skadon) return jwkCache.celesat;
  const r = await fetch(JWK_URL);
  if (!r.ok) throw new Error('jwk-' + r.status);
  const j = await r.json();
  const m = /max-age=(\d+)/.exec(r.headers.get('Cache-Control') || '');
  jwkCache = { celesat: j.keys || [], skadon: Date.now() + (m ? Number(m[1]) * 1000 : 3600e3) };
  return jwkCache.celesat;
}
// Verifikon tokenin e Firebase Auth (RS256, iss/aud/exp) dhe kthen uid-in — ose null
export async function verifikoTokenin(token, celesat) {
  try {
    const p = String(token || '').split('.');
    if (p.length !== 3) return null;
    const krye = JSON.parse(new TextDecoder().decode(b64uDekodo(p[0])));
    const trup = JSON.parse(new TextDecoder().decode(b64uDekodo(p[1])));
    if (krye.alg !== 'RS256' || !krye.kid) return null;
    const tani = Math.floor(Date.now() / 1000);
    if (trup.iss !== PROJEKTI_ISS || trup.aud !== PROJEKTI || !trup.sub || typeof trup.sub !== 'string' || trup.sub.length > 128) return null;
    if (!(trup.exp > tani) || !(trup.iat <= tani + 300)) return null;
    const jwk = (celesat || await celesatEGoogle()).find(k => k.kid === krye.kid);
    if (!jwk) return null;
    const celesi = await crypto.subtle.importKey('jwk', { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: 'RS256', ext: true }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', celesi, b64uDekodo(p[2]), tekst(p[0] + '.' + p[1]));
    return ok ? trup.sub : null;
  } catch (e) { return null; }
}
function llojiIFotos(b) {
  if (b.length > 3 && b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF) return 'image/jpeg';
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4E && b[3] === 0x47) return 'image/png';
  if (b.length > 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return 'image/webp';
  return null;
}
// v175: dy ngarkime njëkohësisht (ose KV-ja që s'e ka parë ende shkrimin e fundit) mund ta humbin një hyrje te 'indeksi'.
// Lista e fotove rindërtohet nga vetë çelësat 'foto:*' (metadata.koha): më së shumti një herë në orë për isolate,
// që të mos harxhohen veprimet e listës (kufiri falas). Shkruhet vetëm kur ndryshon diçka.
let indeksiKontrolluarSe = 0;
async function riparoIndeksin(env, ind) {
  if (Date.now() - indeksiKontrolluarSe < 3600e3 || typeof env.FOTO.list !== 'function') return ind;
  indeksiKontrolluarSe = Date.now();
  try {
    const iRi = {};
    let cursor;
    for (let i = 0; i < 20; i++) {
      const r = await env.FOTO.list(cursor ? { prefix: 'foto:', cursor } : { prefix: 'foto:' });
      for (const k of r.keys || []) { const u = k.name.slice(5); iRi[u] = (k.metadata && Number(k.metadata.koha)) || ind[u] || 1; }
      if (r.list_complete || !r.cursor) { cursor = null; break; }
      cursor = r.cursor;
    }
    if (cursor) return ind; // shumë faqe: s'e prekim
    const njejte = Object.keys(iRi).length === Object.keys(ind).length && Object.keys(iRi).every(u => ind[u] === iRi[u]);
    if (!njejte) await env.FOTO.put('indeksi', JSON.stringify(iRi));
    return iRi;
  } catch (e) { return ind; }
}
async function lexoIndeksin(env) { return (await env.FOTO.get('indeksi', 'json')) || {}; } // gabimi hidhet (si te lexoIndeksinEOrareve)
// v178 (privatësia): lista e fotove kthehej e tëra, pra kushdo me llogari merrte uid-të dhe fotot e krejt përdoruesve. Tani: ato që i kërkon
// aplikacioni sipas uid-së (?uid=a,b: uid-i s'merret me mend dhe vetë fotoja është publike sipas saj); pa ?uid= (versionet e vjetra):
// vetja dhe anëtarët e grupit. Administratori i sheh krejt (faqja "Përdoruesit").
const FOTOT_MAKS_UID = 150;
async function fototQeShoh(req, token, uid, ind) {
  if (uid === ADMIN_UID) return ind;
  const lejuar = new Set([uid]), kerkuar = new URL(req.url).searchParams.get('uid');
  if (kerkuar !== null) kerkuar.split(',').slice(0, FOTOT_MAKS_UID).forEach(u => lejuar.add(u));
  else {
    const p = await lexoDoc('perdoruesit/' + uid, token), g = p && /^[A-Za-z0-9_-]{2,64}$/.test(String(p.grupi || '')) ? String(p.grupi) : '';
    if (g) { try { (await listoIdte(token, 'grupet/' + g + '/anetaret')).forEach(u => lejuar.add(u)); } catch (e) { if (e.status !== 403) throw e; /* s'është më anëtar */ } }
  }
  const o = {};
  lejuar.forEach(u => { if (Object.prototype.hasOwnProperty.call(ind, u)) o[u] = ind[u]; });
  return o;
}
async function trajtoFotot(req, env, rruga, cors, pergjigju) {
  if (!env.FOTO) return pergjigju({ ok: false, arsye: 'mungon-kv' }, 500);
  // Vetë fotoja: publike (uid-i s'merret me mend), me cache të gjatë kur ka ?v=
  if (req.method === 'GET' && rruga.indexOf('/foto/') === 0) {
    const uid = decodeURIComponent(rruga.slice(6));
    if (!/^[A-Za-z0-9_-]{1,128}$/.test(uid)) return new Response('', { status: 400, headers: cors });
    const r = await env.FOTO.getWithMetadata('foto:' + uid, 'arrayBuffer');
    if (!r || !r.value) return new Response('', { status: 404, headers: Object.assign({ 'Cache-Control': 'public, max-age=60' }, cors) });
    const meV = new URL(req.url).searchParams.has('v');
    return new Response(r.value, { headers: Object.assign({ 'Content-Type': (r.metadata && r.metadata.lloji) || 'image/jpeg', 'Cache-Control': meV ? 'public, max-age=31536000, immutable' : 'public, max-age=300' }, cors) });
  }
  const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  const uid = await verifikoTokenin(token);
  if (!uid) return pergjigju({ ok: false, arsye: 'pa-hyrje' }, 401);
  if (req.method === 'GET' && rruga === '/fotot') return pergjigju({ ok: true, fotot: await fototQeShoh(req, token, uid, await riparoIndeksin(env, await lexoIndeksin(env))) });
  if (rruga !== '/foto') return pergjigju({ ok: false, arsye: 'rruga' }, 404);
  if (req.method === 'PUT') {
    const b = new Uint8Array(await req.arrayBuffer());
    if (!b.length || b.length > FOTO_MAKS) return pergjigju({ ok: false, arsye: 'madhesia' }, 413);
    const lloji = llojiIFotos(b);
    if (!lloji) return pergjigju({ ok: false, arsye: 'jo-foto' }, 415);
    const koha = Date.now(), ind = await lexoIndeksin(env);
    await env.FOTO.put('foto:' + uid, b, { metadata: { koha, lloji } });
    ind[uid] = koha;
    await env.FOTO.put('indeksi', JSON.stringify(ind));
    return pergjigju({ ok: true, koha });
  }
  if (req.method === 'DELETE') {
    const ind = await lexoIndeksin(env); delete ind[uid];
    await env.FOTO.delete('foto:' + uid);
    await env.FOTO.put('indeksi', JSON.stringify(ind));
    return pergjigju({ ok: true });
  }
  return pergjigju({ ok: false, arsye: 'metoda' }, 405);
}

// ---------------- Firestore REST (me tokenin e përdoruesit: rregullat vlejnë si në aplikacion) ----------------
function uidNgaTokeni(t) {
  const p = t.split('.');
  if (p.length !== 3) return null;
  try { const o = JSON.parse(new TextDecoder().decode(b64uDekodo(p[1]))); return typeof o.user_id === 'string' ? o.user_id : (o.sub || null); } catch (e) { return null; }
}
function vleraNga(v) {
  if (!v) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('mapValue' in v) return objektNga(v.mapValue.fields || {});
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(vleraNga);
  if ('nullValue' in v) return null;
  return null;
}
function objektNga(fields) { const o = {}; for (const k in fields) o[k] = vleraNga(fields[k]); return o; }
// Teksti i një njoftimi personal të grupit (i njëjtë me tekstiNjoftimit te ekipa.js)
// 28.11.2026: çdo push ka edhe "nl" (lloji i njoftimit), që telefoni t'i shfaqë vetëm llojet e zgjedhura (Cilësimet → Njoftimet)
const FJALA_E_VEPRIMIT = { hiq: 'e hoqi nga rafti', kthe: 'e ktheu në raft', fshij: 'e fshiu' };
function dataShkurtNjoftimi(iso) { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || '')); return m ? m[3] + '.' + m[2] + '.' + m[1] : ''; }
// v169: afati për një koleg (nj.afat): "Kos Vita · 30.11.2026 · 6 copë" (si produktiIAfatitDerguar te ekipa.js)
function produktiIAfatitDerguar(n) {
  const a = n && n.afat && typeof n.afat === 'object' ? n.afat : {};
  let t = String(a.emri || a.barkodi || 'produkt').slice(0, 120);
  const d = dataShkurtNjoftimi(a.data);
  if (d) t += ' · ' + d;
  if (typeof a.sasia === 'number') t += ' · ' + a.sasia + ' copë';
  return t;
}
function tekstiINjoftimit(n) {
  const kush = String(n.emri || '').slice(0, 40), produkti = String(n.produkti || n.barkodi || 'produkt').slice(0, 120);
  if (n.lloji === 'afat-dergim') return (kush || 'Një koleg') + ' të dërgoi një afat: ' + produktiIAfatitDerguar(n);
  if (n.lloji === 'afat-pranuar') return (kush || 'Kolegu') + ' e pranoi afatin që i dërgove: ' + produktiIAfatitDerguar(n);
  if (n.lloji === 'afat-kthyer') return (kush || 'Kolegu') + (n.arsye === 'skadoi' ? ' s\'e pranoi brenda 10 ditëve afatin: ' : ' s\'e pranoi afatin: ') + produktiIAfatitDerguar(n) + '. E ke te lista jote.';
  if (n.lloji === 'hequr') { const d = dataShkurtNjoftimi(n.data); return (kush || 'Një koleg') + ' e hoqi nga rafti: ' + produkti + (d ? ' (skadoi më ' + d + ')' : ''); }
  if (n.lloji === 'heqje-pranuar') return (kush || 'Kolegu') + ' e pranoi heqjen nga rafti: ' + produkti;
  if (n.lloji === 'heqje-refuzuar') return (kush || 'Kolegu') + ' e refuzoi heqjen nga rafti: ' + produkti + ' (mbetet në raft)';
  if (n.lloji === 'lajmerim') return (kush || 'Administratori') + ': ' + String(n.tekst || '').slice(0, 300);
  if (n.lloji === 'admin-i-ri') return (kush || 'Admini') + ' u largua nga grupi dhe tani ti je admini i grupit.'; // v171
  if (n.lloji === 'admin-afat') return (kush || 'Administratori') + ' ' + (FJALA_E_VEPRIMIT[n.veprimi] || 'ndryshoi') + ': ' + produkti;
  return String(n.tekst || '').slice(0, 300);
}
async function lexoDoc(rruga, token) {
  const r = await fetch(FS + '/' + rruga, { headers: { Authorization: 'Bearer ' + token } });
  if (r.status === 404) return null;
  if (!r.ok) { const e = new Error('firestore-' + r.status); e.status = r.status; throw e; }
  const j = await r.json();
  const o = objektNga(j.fields || {});
  // Koha kur e krijoi serveri (jo ora e pajisjes, që mund të jetë gabim): për kontrollin e freskisë
  Object.defineProperty(o, '_krijuarSe', { value: Date.parse(j.createTime || '') || 0, enumerable: false });
  // Versioni i dokumentit (koha e ndryshimit të fundit), për shkrime me kusht (vendosDoc me `kushti`)
  Object.defineProperty(o, '_versioni', { value: j.updateTime || '', enumerable: false });
  return o;
}
// Mesazhi/njoftimi është i ri (< 3 min)? Sipas kohës së serverit kur u krijua; ora e pajisjes vetëm si rezervë.
// (Me orën e pajisjes, një kompjuter me orë 4+ min gabim s'u dërgonte kurrë njoftime kolegëve.)
function iFreskët(d) {
  const k = Number(d && d._krijuarSe) || Number(d && d.koha) || 0;
  return Math.abs(Date.now() - k) < MESAZH_MAKS_MS;
}
async function listoPajisjet(token, koleksioni) {
  const lista = [];
  let faqja = '';
  for (let i = 0; i < 5; i++) {
    const r = await fetch(FS + '/' + (koleksioni || 'ekipa_push') + '?pageSize=300' + (faqja ? '&pageToken=' + encodeURIComponent(faqja) : ''), { headers: { Authorization: 'Bearer ' + token } });
    if (!r.ok) { const e = new Error('firestore-' + r.status); e.status = r.status; throw e; }
    const j = await r.json();
    (j.documents || []).forEach(d => {
      const o = objektNga(d.fields || {});
      o.id = d.name.split('/').pop();
      if (o.endpoint && o.p256dh && o.auth && /^https:\/\//.test(o.endpoint)) lista.push(o);
      else if (typeof o.fcm === 'string' && FCM_RE.test(o.fcm)) { o.endpoint = 'fcm:' + o.fcm; lista.push(o); } // aplikacioni Android
    });
    if (!j.nextPageToken) break;
    faqja = j.nextPageToken;
  }
  return lista;
}
// Id-të e dokumenteve të një koleksioni (p.sh. anëtarët e grupit)
async function listoIdte(token, koleksioni) {
  const ids = new Set();
  let faqja = '';
  for (let i = 0; i < 5; i++) {
    const r = await fetch(FS + '/' + koleksioni + '?pageSize=300&mask.fieldPaths=roli' + (faqja ? '&pageToken=' + encodeURIComponent(faqja) : ''), { headers: { Authorization: 'Bearer ' + token } });
    if (!r.ok) { const e = new Error('firestore-' + r.status); e.status = r.status; throw e; }
    const j = await r.json();
    (j.documents || []).forEach(d => ids.add(d.name.split('/').pop()));
    if (!j.nextPageToken) break;
    faqja = j.nextPageToken;
  }
  return ids;
}
async function fshiDoc(rruga, token) {
  try { await fetch(FS + '/' + rruga, { method: 'DELETE', headers: { Authorization: 'Bearer ' + token } }); } catch (e) { /* ok */ }
}

// ---------------- v174 (web v344): fshirja e llogarisë nga administratori: edhe të dhënat te KV ----------------
// Pas fshirjes së llogarisë (Firestore, nga aplikacioni i administratorit) këtu hiqen: fotoja e profilit (publike sipas uid-së),
// njoftimi ditor i pajisjeve të saj (orari:{uid}:*), kopja e afateve (orari-afatet), orët e lidhura (ora-ka, ora-tok: ora s'e sheh
// më llogarinë), heqjet e orës në pritje dhe afatet për kolegët që presin kthimin. Administratori ose vetë llogaria (v176), token i verifikuar.
async function trajtoFshirjenEAdminit(req, env, pergjigju) {
  if (req.method !== 'POST') return pergjigju({ ok: false, arsye: 'metoda' }, 405);
  if (!env.FOTO) return pergjigju({ ok: false, arsye: 'mungon-kv' }, 500);
  // v176 (web v351, Google Play): edhe vetë llogaria i fshin të dhënat e veta (kur e fshin llogarinë nga Cilësimet); askush tjetër
  const kush = await verifikoTokenin((req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, ''));
  if (!kush) return pergjigju({ ok: false, arsye: 'leje' }, 403);
  let t = {};
  try { t = await req.json(); } catch (e) { return pergjigju({ ok: false, arsye: 'json' }, 400); }
  const u = String(t.uid || '');
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(u) || u === ADMIN_UID) return pergjigju({ ok: false, arsye: 'uid' }, 400);
  if (kush !== ADMIN_UID && kush !== u) return pergjigju({ ok: false, arsye: 'leje' }, 403);
  const n = { foto: 0, orare: 0, ore: 0, kolegu: 0 };
  // Fotoja
  if (await env.FOTO.get('foto:' + u, 'arrayBuffer')) { await env.FOTO.delete('foto:' + u); n.foto = 1; }
  const indF = await lexoIndeksin(env);
  if (u in indF) { delete indF[u]; await env.FOTO.put('indeksi', JSON.stringify(indF)); n.foto = 1; }
  // Njoftimi ditor
  const indO = await lexoIndeksinEOrareve(env);
  const oraret = Object.keys(indO).filter(k => k.indexOf('orari:' + u + ':') === 0);
  for (const k of oraret) { await env.FOTO.delete(k); delete indO[k]; n.orare++; }
  if (oraret.length) await env.FOTO.put('orari-indeksi', JSON.stringify(indO));
  await env.FOTO.delete('orari-afatet:' + u);
  // Ora e dorës
  const ka = await env.FOTO.get('ora-ka:' + u);
  for (const h of (ka && ka !== '1' ? oretELidhura(ka) : [])) {
    const tk = await env.FOTO.get('ora-tok:' + h, 'json');
    if (tk && tk.uid === u) { await env.FOTO.delete('ora-tok:' + h); n.ore++; }
  }
  await env.FOTO.delete('ora-ka:' + u);
  await env.FOTO.delete('ora-hequr:' + u);
  // Afatet për kolegët (v169) ku kjo llogari është dërguesi ose marrësi
  const indK = await lexoAfatetEKolegeve(env);
  const kk = Object.keys(indK).filter(id => indK[id] && (indK[id].uid === u || indK[id].per === u));
  for (const id of kk) { delete indK[id]; n.kolegu++; }
  if (kk.length) await env.FOTO.put('afat-kolegu', JSON.stringify(indK));
  // v179: emri i llogarisë te raportet e gabimeve
  if (env.FCM_SA) { try { n.gabime = await hiqNgaGabimet(await tokeniAdmin(env), u); } catch (e) { console.error('gabimet-fshi', String(e && e.message || e)); } }
  // v177: emaili i llogarisë (lirohet për një llogari tjetër)
  if (env.FCM_SA) { try { n.email = await fshiEmailin(await tokeniAdmin(env), u); } catch (e) { console.error('email-fshi', String(e && e.message || e)); } }
  return pergjigju(Object.assign({ ok: true }, n));
}

// ---------------- Raportet e gabimeve (v179) ----------------
// Pronari (31.12.2026): "gabimet crash mu dergu automatikisht ... me mdal te qaj opsioni komplet qka ke problemi". Ruhen te gabimet/{id}, vetëm nga
// serveri (pa rregull te Firestore: aplikacioni s'i lexon dot); i njëjti gabim = një dokument me numër. Administratori merr njoftim vetëm për gabim të ri.
//   POST /gabimi { gabimet: [{ ku, v, pajisja, sistemi, teksti, koha, n }] }  me token, me X-Stoku-Ora, ose pa llogari (rrëzimi para hyrjes)
//   GET  /gabimet                       vetëm administratori
//   POST /gabimet/fshi { id | krejt }   vetëm administratori ("U rregullua")
const GABIMET_KU = { android: 'aplikacioni i telefonit', ora: 'aplikacioni i orës', 'web-tel': 'stoku.site në telefon', 'web-pc': 'stoku.site në kompjuter' };
const GABIMET_MAKS = 200, GABIMET_DITE = 90, GABIMET_NJOFTIME_ORE = 5;
const rreshtIGjurmes = r => /^(at |Caused by: |Suppressed: |thread |\.\.\. \d+ more)/.test(r) || /@(https?|blob):\S+:\d+/.test(r) || /^[\w$.<>]*@\[native code\]$/.test(r);
// Mesazhi i një gabimi mund të përmbajë çka po lexonte aplikacioni (p.sh. JSON-in me emra produktesh): ç'është brenda thonjëzave, kllapave
// ose pas " of " hiqet para se të ruhet, bashkë me emailat, datat dhe numrat e gjatë (barkodet). Emrat e klasave dhe të metodave mbeten.
const TEKNIKE = /^([\w$.[\]]+ )?[a-z][\w$]*\.([\w$]+\.)*[\w$<>[\]]+(\([\w$.<>[\] ,]*\))?$/; // 'int java.lang.Integer.intValue()', 'java.lang.String a.b.c'
export function pastroMesazhin(m) {
  return String(m).replace(/"[^"]*"?/g, '"…"').replace(/“[^”]*”?/g, '"…"')
    .replace(/(reading|setting|property)?(^|[\s(:=])'([^']*)'/g, (x, d, p, t) => TEKNIKE.test(t) || (d && /^[\w$]{1,40}$/.test(t)) ? x : (d || '') + p + "'…'")
    .replace(/[{[].*$/, '…').replace(/( at character \d+ of ).*$/, '$1…')
    .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, '…@…').replace(/\d{4}-\d{2}-\d{2}|\d{1,2}[.\/]\d{1,2}[.\/]\d{2,4}/g, '…').replace(/\d{6,}/g, '…').slice(0, 300).trim();
}
export function pastroGabimin(t) {
  const dalja = [];
  let kaMesazh = false;
  for (const r0 of String(t || '').slice(0, 12000).split('\n')) {
    const r = r0.replace(/[\u0000-\u001f]/g, ' ').trim();
    if (!r) continue;
    if (/^(Caused by|Suppressed): /.test(r)) { const i = r.indexOf(': ') + 2; dalja.push(r.slice(0, i) + pastroMesazhin(r.slice(i))); }
    else if (rreshtIGjurmes(r)) dalja.push(r.replace(/\?(?!v=)[^\s:)]*/g, '').slice(0, 300));
    else if (!kaMesazh) { dalja.push(pastroMesazhin(r)); kaMesazh = true; } // rreshtat e tjerë = vazhdimi i mesazhit (përmbajtje): hiqen
    if (dalja.length >= 80) break;
  }
  return kaMesazh || dalja.length ? dalja.join('\n').slice(0, 7000) : '';
}
const titulliIGabimit = t => (String(t).split('\n').find(r => !/^(thread|at) /.test(r)) || 'Gabim').slice(0, 200);
// I njëjti gabim: vendi + mesazhi + 4 rreshtat e parë, pa numra (rreshti i kodit dhe ?v= ndryshojnë). Android: edhe versioni (emrat e klasave
// janë të shkurtuar dhe ndryshojnë me çdo version).
async function idEGabimit(g) {
  const rr = g.teksti.split('\n').filter(r => !/^thread /.test(r)).slice(0, 5).map(r => r.replace(/\?v=\d+/g, '').replace(/\d+/g, '#')).join('|');
  return (await sha256Hex(g.ku + '|' + (/^(android|ora)$/.test(g.ku) ? g.v : '') + '|' + rr)).slice(0, 32);
}
// Krejt raportet; ato pa asnjë rast prej 90 ditësh fshihen
async function listoGabimet(at) {
  const l = [], kufiri = Date.now() - GABIMET_DITE * 86400000; let fshire = 0;
  const r = await fetch(FS + '/gabimet?pageSize=300', { headers: { Authorization: 'Bearer ' + at } });
  if (!r.ok) { const e = new Error('firestore-' + r.status); e.status = r.status; throw e; }
  for (const d of (await r.json()).documents || []) {
    const o = objektNga(d.fields || {}); o.id = d.name.split('/').pop();
    if ((Number(o.fundit) || 0) < kufiri) { if (fshire++ < 20) await fshiDoc('gabimet/' + o.id, at); continue; }
    l.push(o);
  }
  return l.sort((a, b) => (Number(b.fundit) || 0) - (Number(a.fundit) || 0));
}
async function fshiGabimin(id, at) { // ndryshe nga fshiDoc: dështimi i thuhet administratorit
  const r = await fetch(FS + '/gabimet/' + id, { method: 'DELETE', headers: { Authorization: 'Bearer ' + at } });
  if (!r.ok && r.status !== 404) throw new Error('firestore-' + r.status);
}
const lexoKush = o => { try { const a = JSON.parse(o.kush || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
async function hiqNgaGabimet(at, uid) {
  let n = 0;
  for (const g of await listoGabimet(at)) {
    const k = lexoKush(g), m = k.filter(x => x.uid !== uid);
    if (m.length === k.length) continue;
    const id = g.id; delete g.id; g.kush = JSON.stringify(m);
    await vendosDoc('gabimet/' + id, g, at); n++;
  }
  return n;
}
async function trajtoGabimet(req, env, rruga, pergjigju) {
  if (!env.FCM_SA) return pergjigju({ ok: false, arsye: 'pa-fcm-sa' }, 500);
  const bileta = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (rruga !== '/gabimi') {
    if (await verifikoTokenin(bileta) !== ADMIN_UID) return pergjigju({ ok: false, arsye: 'leje' }, 403);
    const at = await tokeniAdmin(env);
    if (rruga === '/gabimet' && req.method === 'GET') return pergjigju({ ok: true, gabimet: (await listoGabimet(at)).map(g => Object.assign(g, { kush: lexoKush(g).map(k => ({ emri: k.emri, koha: k.koha })) })) });
    if (rruga !== '/gabimet/fshi' || req.method !== 'POST') return pergjigju({ ok: false, arsye: 'metoda' }, 405);
    let t = {};
    try { t = await req.json(); } catch (e) { /* bosh */ }
    if (t.krejt === true) { const l = await listoGabimet(at); for (let i = 0; i < Math.min(l.length, 40); i++) await fshiGabimin(l[i].id, at); return pergjigju({ ok: true, mbeten: Math.max(0, l.length - 40) }); }
    if (!/^[0-9a-f]{32}$/.test(String(t.id || ''))) return pergjigju({ ok: false, arsye: 'id' }, 400);
    await fshiGabimin(t.id, at);
    return pergjigju({ ok: true });
  }
  if (req.method !== 'POST') return pergjigju({ ok: false, arsye: 'metoda' }, 405);
  if (!await meKufiri(req, env, 'gabimi')) return pergjigju({ ok: false, arsye: 'shume-prova' }, 429);
  const trupi = await req.text();
  if (trupi.length > 80000) return pergjigju({ ok: false, arsye: 'madhesia' }, 413);
  let t = {};
  try { t = JSON.parse(trupi); } catch (e) { return pergjigju({ ok: false, arsye: 'json' }, 400); }
  // Kush: llogaria (token i verifikuar), ora e lidhur (sekreti i saj) ose askush
  let uid = bileta ? await verifikoTokenin(bileta) : null, emri = '';
  const sekret = req.headers.get('X-Stoku-Ora') || '';
  if (!uid && SEKRET_RE.test(sekret) && env.FOTO) { const tk = await env.FOTO.get('ora-tok:' + await sha256Hex(sekret), 'json'); if (tk && tk.uid) uid = tk.uid; }
  const at = await tokeniAdmin(env);
  if (uid) { try { const l = await llogariaSipasUid(at, uid); if (l) emri = l.emri; else uid = null; } catch (e) { /* pa emër */ } }
  const tani = Date.now(), shkurt = (x, n) => String(x === undefined || x === null ? '' : x).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
  let ruajtur = 0; const teRinj = [];
  for (const x of (Array.isArray(t && t.gabimet) ? t.gabimet : []).slice(0, 5)) {
    if (!x || !Object.prototype.hasOwnProperty.call(GABIMET_KU, x.ku)) continue;
    const g = { ku: x.ku, v: shkurt(x.v, 20), pajisja: shkurt(x.pajisja, 60), sistemi: shkurt(x.sistemi, 200), teksti: pastroGabimin(x.teksti) };
    if (!g.teksti) continue;
    const id = await idEGabimit(g), koha = Number(x.koha) > tani - 30 * 86400000 && Number(x.koha) <= tani ? Number(x.koha) : tani, here = Math.min(100, Math.max(1, Math.floor(Number(x.n)) || 1));
    for (let prova = 0; ; prova++) {
      const para = await lexoDoc('gabimet/' + id, at);
      if (!para) { const l = await listoGabimet(at); if (l.length >= GABIMET_MAKS) break; g.oraEFundit = l.filter(o => Number(o.pare) > tani - 3600000).length; }
      const kush = para ? lexoKush(para) : [], im = kush.find(k => (uid ? k.uid === uid : !k.uid));
      if (im) { im.koha = koha; if (emri) im.emri = emri; } else kush.unshift({ uid: uid || '', emri, koha });
      const doc = { ku: g.ku, v: g.v || (para && para.v) || '', pajisja: g.pajisja, sistemi: g.sistemi, teksti: g.teksti, titulli: titulliIGabimit(g.teksti), n: ((para && Number(para.n)) || 0) + here,
        pare: para ? Number(para.pare) || koha : koha, fundit: Math.max(koha, (para && Number(para.fundit)) || 0), kush: JSON.stringify(kush.slice(0, 20)) };
      try { await vendosDoc('gabimet/' + id, doc, at, para ? para._versioni : ''); }
      catch (e) { if (prova < 3 && (e.status === 400 || e.status === 409 || e.status === 412)) continue; throw e; } // dikush tjetër e raportoi njëkohësisht
      ruajtur++;
      if (!para && g.oraEFundit < GABIMET_NJOFTIME_ORE) teRinj.push({ id, ku: g.ku, v: g.v });
      break;
    }
  }
  // Njoftimi te telefoni dhe kompjuteri i administratorit (pajisjet regjistrohen te grupi i tij); dështimi s'e prish raportin
  if (teRinj.length) {
    try {
      const p = await lexoDoc('perdoruesit/' + ADMIN_UID, at), gr = p && /^[A-Za-z0-9_-]{2,64}$/.test(String(p.grupi || '')) ? String(p.grupi) : '';
      const r = teRinj[0];
      if (gr) await dergoPushPerdoruesit(env, at, ADMIN_UID, gr, { lloji: 'njoftim', nl: 'gabim', titulli: 'Stoku · Gabim', tag: 'gabim-' + r.id, koha: tani, pamja: 'gabimet',
        teksti: 'Gabim i ri te ' + GABIMET_KU[r.ku] + (r.v ? ', versioni ' + r.v : '') + '. Shihe te Cilësimet, Gabimet.' });
    } catch (e) { console.error('gabimi-push', String(e && e.message || e)); }
  }
  return pergjigju({ ok: true, ruajtur });
}

// ---------------- Emaili i llogarisë dhe fjalëkalimi i harruar (v177; v163 kodi i vinte administratorit, u hoq) ----------------
// Llogaria mbetet "emri@stoku-app.local" te Firebase Auth (emri i përdoruesit është identiteti dhe s'ndryshon). Emaili i vërtetë ruhet
// veç, vetëm nga serveri (pa rregull te Firestore = aplikacioni s'e lexon dot):
//   llogariaEmail/{uid}  { email, verifikuar, koha }
//   emailet/{sha256}     { uid, koha }   vetëm emaili i verifikuar: një email = një llogari
//   kodetEmail/{uid}     kodi i verifikimit (hash); rivendosjet/{emri} = kodi i fjalëkalimit (hash)
//   emailKufiri/{uid}    { dita, n, koha }  sa emaila u dërguan sot
const IDT = 'https://identitytoolkit.googleapis.com/v1/projects/' + PROJEKTI;
const DOMENI_I_EMAILIT = '@stoku-app.local';
// v302 (Worker 170): administratori njihet nga uid-ja e llogarisë (s'ndryshon kurrë), jo nga emri i përdoruesit
const ADMIN_UID = 'USfaW6Lbm3dbxEF95aKMKadIaok1';
const RIV_KOHA = 30 * 60000; // sa vlen kodi
const RIV_PROVA = 5;         // prova të gabuara për një kod
async function thirrAuth(at, veprimi, trupi) {
  return fetch(IDT + '/accounts:' + veprimi, { method: 'POST', headers: { Authorization: 'Bearer ' + at, 'Content-Type': 'application/json' }, body: JSON.stringify(trupi) });
}
async function llogariaSipasEmrit(at, emri) {
  const r = await thirrAuth(at, 'lookup', { email: [emri + DOMENI_I_EMAILIT] });
  if (!r.ok) { const e = new Error('auth-' + r.status); e.status = r.status; throw e; }
  const u = ((await r.json()).users || [])[0];
  return u && u.localId ? { uid: u.localId, ndalur: !!u.disabled } : null;
}
// Shkruan krejt dokumentin (e krijon nëse s'ekziston). Me `kushti` (updateTime nga lexoDoc): vetëm nëse askush s'e ka
// ndryshuar ndërkohë; përndryshe Firestore e refuzon (gabim me status 400/409/412).
async function vendosDoc(rruga, obj, token, kushti) {
  const fields = {}; for (const k in obj) fields[k] = vleraPer(obj[k]);
  const r = await fetch(FS + '/' + rruga + (kushti ? '?currentDocument.updateTime=' + encodeURIComponent(kushti) : ''), { method: 'PATCH', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify({ fields }) });
  if (!r.ok) { const e = new Error('firestore-' + r.status); e.status = r.status; throw e; }
  try { return (await r.json()).updateTime || ''; } catch (e) { return ''; }
}
// Këto llogari s'kanë email dhe s'u kërkohet kurrë (llogaria e provës për Google Play)
const PA_EMAIL = ['googletest'];
const EMAIL_NGA = 'Stoku <noreply@stoku.site>';
const EMAIL_PRITJA = 45000; // ndërmjet dy emailave për një llogari
const EMAIL_DITOR = 8;      // emaila në ditë për një llogari
const CELESI_WEB = 'AIzaSyCttsCATjbQQ8LaspIb1BnFrsnzusKy6IY'; // publik, i njëjti si te firebase-tel.js
const pastroEmailin = e => { const x = String(e || '').trim().toLowerCase(); return x.length <= 120 && /^[^\s@<>"',;:()[\]\\]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,24}$/.test(x) && !x.endsWith(DOMENI_I_EMAILIT) ? x : ''; };
const kodIRi = () => { const m = 4294000000, a = new Uint32Array(1); do crypto.getRandomValues(a); while (a[0] >= m); return String(a[0] % 1000000).padStart(6, '0'); };
// "agim@gmail.com" → "ag•••@gmail.com"
const maskoEmailin = e => { const p = String(e).split('@'); return p[0].slice(0, p[0].length > 3 ? 2 : 1) + '•••@' + p[1]; };
const celesiEmailit = e => sha256Hex('email:' + e);
async function llogariaSipasUid(at, uid) {
  const r = await thirrAuth(at, 'lookup', { localId: [uid] });
  if (!r.ok) throw new Error('auth-' + r.status);
  const u = ((await r.json()).users || [])[0];
  // v178: emri vetëm nga adresat e Stoku-t ("emri@stoku-app.local"). Regjistrimi te Firebase është i hapur edhe jashtë aplikacionit: një llogari me
  // email tjetër s'ka emër (emri hyn te rruga 'rivendosjet/{emri}', që shkruhet me të drejtat e serverit).
  const e = String((u && u.email) || ''), emri = e.endsWith(DOMENI_I_EMAILIT) ? e.slice(0, -DOMENI_I_EMAILIT.length) : '';
  return u && u.localId ? { uid: u.localId, emri: /^[a-z0-9_.-]{3,64}$/.test(emri) ? emri : '', ndalur: !!u.disabled } : null;
}
// Llogaritë me këtë email: e verifikuara (e vetmja), përndryshe ato që e kanë shkruar pa e verifikuar ende
async function llogariteMeEmail(at, email) {
  const v = await lexoDoc('emailet/' + await celesiEmailit(email), at);
  if (v && v.uid) return { verifikuar: true, uid: [v.uid] };
  const r = await fetch(FS + ':runQuery', { method: 'POST', headers: { Authorization: 'Bearer ' + at, 'Content-Type': 'application/json' },
    body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'llogariaEmail' }], where: { fieldFilter: { field: { fieldPath: 'email' }, op: 'EQUAL', value: { stringValue: email } } }, limit: 5 } }) });
  if (!r.ok) throw new Error('firestore-' + r.status);
  return { verifikuar: false, uid: (await r.json()).filter(x => x.document).map(x => x.document.name.split('/').pop()) };
}
async function fshiEmailin(at, uid) {
  const l = await lexoDoc('llogariaEmail/' + uid, at);
  if (l && l.email) {
    const c = 'emailet/' + await celesiEmailit(l.email), v = await lexoDoc(c, at);
    if (v && v.uid === uid) await fshiDoc(c, at);
  }
  for (const k of ['llogariaEmail/', 'kodetEmail/', 'emailKufiri/']) await fshiDoc(k + uid, at);
  return l ? 1 : 0;
}
// Kufiri i emailave për një llogari → null (lejohet, u numërua) ose { arsye, prit }
async function kufiriEmailave(at, uid) {
  const tani = Date.now(), dita = new Date(tani).toISOString().slice(0, 10), rr = 'emailKufiri/' + uid, k = await lexoDoc(rr, at);
  const n = k && k.dita === dita ? Number(k.n) || 0 : 0, prit = k ? Number(k.koha) + EMAIL_PRITJA - tani : 0;
  if (prit > 0) return { arsye: 'prit', prit: Math.ceil(prit / 1000) };
  if (n >= EMAIL_DITOR) return { arsye: 'shume-emaila' };
  try { await vendosDoc(rr, { dita, n: n + 1, koha: tani }, at, k ? k._versioni : ''); }
  catch (e) { if (e.status === 400 || e.status === 409 || e.status === 412) return { arsye: 'prit', prit: 5 }; throw e; }
  return null;
}
// Sa kërkesa lejohen nga një adresë interneti (binding "KUFIRI_IP", rate limit i Cloudflare-it); pa binding s'ka kufi
async function meKufiri(req, env, lloji) {
  if (!env.KUFIRI_IP) return true;
  try { return (await env.KUFIRI_IP.limit({ key: lloji + ':' + (req.headers.get('CF-Connecting-IP') || '?') })).success; } catch (e) { return true; }
}
const TEKSTET_E_EMAILIT = {
  sq: {
    fjalekalimi: { titulli: 'Fjalëkalimi i ri', tema: k => k + ' është kodi yt për fjalëkalimin e ri', teksti: e => 'Kemi marrë një kërkesë për ta ndryshuar fjalëkalimin e llogarisë "' + e + '". Shkruaje këtë kod te Stoku:',
      butoni: 'Ndrysho fjalëkalimin', fundi: 'Nëse s\'e ke kërkuar ti, mos bëj asgjë: fjalëkalimi yt mbetet i njëjti.' },
    verifiko: { titulli: 'Konfirmo emailin', tema: k => k + ' është kodi yt për ta konfirmuar emailin', teksti: e => 'Ky email u shtua te llogaria "' + e + '" në Stoku. Shkruaje këtë kod te Stoku për ta konfirmuar:',
      fundi: 'Nëse s\'e njeh këtë llogari, mos bëj asgjë: emaili yt s\'përdoret pa këtë kod.' },
    vlen: 'Kodi vlen 30 minuta.', kurre: 'Mos ia jep kodin askujt.', automatik: 'Ky email dërgohet automatikisht. Mos i kthe përgjigje.' },
  en: {
    fjalekalimi: { titulli: 'New password', tema: k => k + ' is your code for a new password', teksti: e => 'We received a request to change the password for the account "' + e + '". Enter this code in Stoku:',
      butoni: 'Change password', fundi: 'If you didn\'t request this, you can ignore this email: your password stays the same.' },
    verifiko: { titulli: 'Confirm your email', tema: k => k + ' is your code to confirm your email', teksti: e => 'This email was added to the account "' + e + '" in Stoku. Enter this code in Stoku to confirm it:',
      fundi: 'If you don\'t recognize this account, you can ignore this email: your address won\'t be used without this code.' },
    vlen: 'The code is valid for 30 minutes.', kurre: 'Never share this code with anyone.', automatik: 'This is an automated email. Please don\'t reply.' }
};
// Emaili: ngjyrat dhe logoja si te hyrja e Stoku-t; tabela + stile brenda (Gmail, Outlook, Apple Mail)
export function ndertoEmailin(lloji, gjuha, emri, kodi) {
  const L = TEKSTET_E_EMAILIT[gjuha === 'en' ? 'en' : 'sq'], T = L[lloji], en = gjuha === 'en';
  const h = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const lidhja = T.butoni ? 'https://stoku.site/#/rivendos/' + encodeURIComponent(emri) + '/' + kodi : '';
  const F = "font-family:Onest,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;";
  const html = '<!doctype html><html lang="' + (en ? 'en' : 'sq') + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>' + h(T.titulli) + '</title></head>' +
    '<body style="margin:0;padding:0;background:#f1f1f6;">' +
    '<div style="display:none;max-height:0;overflow:hidden;opacity:0;">' + h(T.tema(kodi)) + '. ' + h(L.vlen) + '</div>' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f1f6;"><tr><td align="center" style="padding:32px 14px;">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:20px;overflow:hidden;">' +
    '<tr><td align="center" bgcolor="#0b0d10" style="background:#0b0d10;padding:30px 24px 28px;' + F + 'font-size:38px;line-height:1;font-weight:800;letter-spacing:-1.6px;color:#ffffff;">stoku<span style="color:#4ade80;">.</span></td></tr>' +
    '<tr><td style="padding:32px 30px 0;' + F + 'color:#14161b;">' +
    '<h1 style="margin:0 0 12px;font-size:23px;line-height:1.25;font-weight:700;letter-spacing:-.4px;color:#14161b;">' + h(T.titulli) + '</h1>' +
    '<p style="margin:0 0 22px;font-size:15px;line-height:1.55;color:#4b4f58;">' + h(T.teksti(emri)) + '</p>' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" bgcolor="#f3f0ff" style="background:#f3f0ff;border-radius:14px;padding:22px 10px 22px 19px;font-family:\'JetBrains Mono\',Menlo,Consolas,monospace;font-size:36px;line-height:1;font-weight:700;letter-spacing:9px;color:#4a2fd6;">' + kodi + '</td></tr></table>' +
    '<p style="margin:14px 0 0;font-size:13.5px;line-height:1.5;color:#6b6f78;text-align:center;">' + h(L.vlen) + ' ' + h(L.kurre) + '</p>' +
    (lidhja ? '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:22px;"><tr><td align="center" bgcolor="#5b3cf5" style="background:#5b3cf5;border-radius:14px;"><a href="' + h(lidhja) + '" target="_blank" style="display:block;padding:16px 20px;' + F + 'font-size:16px;font-weight:700;color:#ffffff;text-decoration:none;">' + h(T.butoni) + '</a></td></tr></table>' : '') +
    '<p style="margin:24px 0 0;padding:18px 0 28px;border-top:1px solid #ececf1;font-size:13.5px;line-height:1.55;color:#6b6f78;">' + h(T.fundi) + '</p></td></tr></table>' +
    '<p style="margin:18px 0 0;' + F + 'font-size:12px;line-height:1.6;color:#6f737c;">' + h(L.automatik) + '<br><a href="https://stoku.site/' + (en ? 'privacy' : 'privatesia') + '.html" style="color:#6f737c;">stoku.site</a></p>' +
    '</td></tr></table></body></html>';
  const text = T.titulli + '\n\n' + T.teksti(emri) + '\n\n' + kodi + '\n\n' + L.vlen + ' ' + L.kurre + (lidhja ? '\n\n' + T.butoni + ': ' + lidhja : '') + '\n\n' + T.fundi + '\n\n' + L.automatik + '\nstoku.site\n';
  return { subject: T.tema(kodi), html, text };
}
// → true kur Resend e pranoi. Kodi s'del kurrë në log.
async function dergoEmailin(env, email, lloji, gjuha, emri, kodi) {
  if (!env.RESEND_API_KEY) return false;
  const e = ndertoEmailin(lloji, gjuha, emri, kodi);
  try {
    const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: EMAIL_NGA, to: [email], subject: e.subject, html: e.html, text: e.text }) });
    if (!r.ok) console.error('stoku-push: resend', r.status);
    return r.ok;
  } catch (x) { console.error('stoku-push: resend, pa lidhje'); return false; }
}
// Kontrolli i një kodi të ruajtur si hash te `rruga`: prova numërohet PARA krahasimit, me kusht (v165), që provat paralele të mos e kalojnë kufirin.
// → { r } kur kodi është i saktë, përndryshe { gabim: [trupi, statusi] }
async function kontrolloKodin(at, rruga, kodi) {
  if (!/^\d{6}$/.test(kodi)) return { gabim: [{ ok: false, arsye: 'kodi' }, 400] };
  const r = await lexoDoc(rruga, at);
  if (!r || !r.uid || !r.hash || Number(r.skadon) <= Date.now()) return { gabim: [{ ok: false, arsye: 'skadoi' }, 410] };
  const provat = Number(r.provat || 0);
  if (provat >= RIV_PROVA) return { gabim: [{ ok: false, arsye: 'shume-prova', skadon: Number(r.skadon) }, 429] };
  let versioni = '';
  try { versioni = await vendosDoc(rruga, Object.assign({}, r, { provat: provat + 1 }), at, r._versioni); }
  catch (e) { if (e.status === 400 || e.status === 409 || e.status === 412) return { gabim: [{ ok: false, arsye: 'zene' }, 429] }; throw e; }
  if (await sha256Hex(r.uid + ':' + kodi) !== r.hash) {
    const mbetur = RIV_PROVA - provat - 1;
    return { gabim: [{ ok: false, arsye: mbetur > 0 ? 'kodi' : 'shume-prova', mbetur, skadon: Number(r.skadon) }, mbetur > 0 ? 400 : 429] };
  }
  // Kodi i saktë s'e harxhon provën (verifikimi, pastaj ndryshimi); me kusht, që të mos fshijë prova të tjera të gabuara
  if (versioni) { try { await vendosDoc(rruga, Object.assign({}, r, { provat }), at, versioni); } catch (e) { /* ok */ } }
  return { r };
}
// Kod i ri me email. Provat e gabuara të kodit të mëparshëm (ende aktiv) mbahen: 5 prova në 30 minuta, sado kode të kërkohen.
// → null (u dërgua) ose { trupi, statusi }
async function dergoKodin(env, at, rruga, llog, email, lloji, gjuha) {
  const tani = Date.now(), ekz = await lexoDoc(rruga, at), aktiv = ekz && ekz.uid === llog.uid && Number(ekz.skadon) > tani;
  if (aktiv && Number(ekz.provat || 0) >= RIV_PROVA) return { gabim: [{ ok: false, arsye: 'shume-prova', skadon: Number(ekz.skadon) }, 429] };
  if (!env.RESEND_API_KEY) return { gabim: [{ ok: false, arsye: 'pa-sherbim' }, 503] };
  const k = await kufiriEmailave(at, llog.uid);
  if (k) return { gabim: [Object.assign({ ok: false }, k), 429] };
  const kodi = kodIRi(), skadon = tani + RIV_KOHA;
  if (!await dergoEmailin(env, email, lloji, gjuha, llog.emri, kodi)) return { gabim: [{ ok: false, arsye: 'dergimi' }, 502] };
  await vendosDoc(rruga, { uid: llog.uid, emri: llog.emri, email, hash: await sha256Hex(llog.uid + ':' + kodi), skadon, provat: aktiv ? Number(ekz.provat || 0) : 0, koha: tani }, at);
  return { skadon };
}
// Emaili u provua (kodi arriti aty): bëhet i verifikuar. → false kur ndërkohë e ka marrë një llogari tjetër
async function shenoTeVerifikuar(at, uid, email) {
  const c = 'emailet/' + await celesiEmailit(email), v = await lexoDoc(c, at);
  if (v && v.uid && v.uid !== uid) return false;
  if (!v) {
    const r = await fetch(FS + '/' + c + '?currentDocument.exists=false', { method: 'PATCH', headers: { Authorization: 'Bearer ' + at, 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: { uid: vleraPer(uid), koha: vleraPer(Date.now()) } }) });
    if (r.status === 400 || r.status === 409 || r.status === 412) return false;
    if (!r.ok) throw new Error('firestore-' + r.status);
  }
  const para = await lexoDoc('llogariaEmail/' + uid, at);
  await vendosDoc('llogariaEmail/' + uid, { email, verifikuar: true, koha: Date.now() }, at);
  if (para && para.email && para.email !== email) { // emaili i vjetër lirohet
    const cv = 'emailet/' + await celesiEmailit(para.email), vv = await lexoDoc(cv, at);
    if (vv && vv.uid === uid) await fshiDoc(cv, at);
  }
  return true;
}
async function trajtoEmailin(req, env, rruga, pergjigju) {
  if (req.method !== 'POST') return pergjigju({ ok: false, arsye: 'metoda' }, 405);
  if (!env.FCM_SA) return pergjigju({ ok: false, arsye: 'pa-sherbim' }, 503);
  let t = {};
  try { t = await req.json() || {}; } catch (e) { /* bosh */ }
  if (rruga === '/email/hyr') {
    // Hyrja me email: emri i përdoruesit kthehet VETËM me fjalëkalimin e saktë (përndryshe emaili s'tregon asgjë)
    if (!await meKufiri(req, env, 'hyr')) return pergjigju({ ok: false, arsye: 'shume-prova' }, 429);
    const email = pastroEmailin(t.email), fj = typeof t.fjalekalimi === 'string' ? t.fjalekalimi : '';
    if (!email || fj.length < 6 || fj.length > 100) return pergjigju({ ok: false, arsye: 'gabim' }, 401);
    const at = await tokeniAdmin(env);
    for (const uid of (await llogariteMeEmail(at, email)).uid) {
      const l = await llogariaSipasUid(at, uid);
      if (!l || l.ndalur || !l.emri) continue;
      const r = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=' + CELESI_WEB, { method: 'POST', headers: { 'Content-Type': 'application/json', Referer: 'https://stoku.site/' }, body: JSON.stringify({ email: l.emri + DOMENI_I_EMAILIT, password: fj, returnSecureToken: false }) });
      if (r.ok) return pergjigju({ ok: true, emri: l.emri });
      let m = ''; try { m = await r.text(); } catch (e) { /* ok */ }
      if (/TOO_MANY_ATTEMPTS/.test(m)) return pergjigju({ ok: false, arsye: 'shume-prova' }, 429);
      if (r.status >= 500) throw new Error('auth-hyr-' + r.status);
    }
    return pergjigju({ ok: false, arsye: 'gabim' }, 401);
  }
  const uid = await verifikoTokenin((req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, ''));
  if (!uid) return pergjigju({ ok: false, arsye: 'pa-hyrje' }, 401);
  const at = await tokeniAdmin(env);
  if (rruga === '/email/admin') {
    // Administratori ia shton emailin një llogarie që s'ka (p.sh. e ka harruar fjalëkalimin). Mbetet i paverifikuar derisa të arrijë kodi aty.
    if (uid !== ADMIN_UID) return pergjigju({ ok: false, arsye: 'leje' }, 403);
    const u = String(t.uid || '');
    if (!/^[A-Za-z0-9_-]{1,128}$/.test(u)) return pergjigju({ ok: false, arsye: 'uid' }, 400);
    const para = await lexoDoc('llogariaEmail/' + u, at);
    if (t.email === undefined) return pergjigju({ ok: true, email: para ? para.email : '', verifikuar: !!(para && para.verifikuar) });
    const email = pastroEmailin(t.email);
    if (!email) return pergjigju({ ok: false, arsye: 'email' }, 400);
    if (para && para.verifikuar) return pergjigju({ ok: false, arsye: 'ka-email' }, 409); // emailin e verifikuar e ndryshon vetëm vetë personi
    const l = await llogariaSipasUid(at, u);
    if (!l || !l.emri || PA_EMAIL.includes(l.emri)) return pergjigju({ ok: false, arsye: 's-ekziston' }, 404);
    if ((await llogariteMeEmail(at, email)).verifikuar) return pergjigju({ ok: false, arsye: 'zene' }, 409);
    await vendosDoc('llogariaEmail/' + u, { email, verifikuar: false, koha: Date.now() }, at);
    return pergjigju({ ok: true, email, verifikuar: false });
  }
  const llog = await llogariaSipasUid(at, uid);
  if (!llog || llog.ndalur || !llog.emri) return pergjigju({ ok: false, arsye: 'pa-hyrje' }, 401);
  const im = await lexoDoc('llogariaEmail/' + uid, at);
  if (rruga === '/email/gjendja') return pergjigju({ ok: true, email: im ? im.email : '', verifikuar: !!(im && im.verifikuar), duhet: !PA_EMAIL.includes(llog.emri) && !!env.RESEND_API_KEY });
  if (PA_EMAIL.includes(llog.emri)) return pergjigju({ ok: false, arsye: 'leje' }, 403);
  if (rruga === '/email/vendos') {
    const email = pastroEmailin(t.email);
    if (!email) return pergjigju({ ok: false, arsye: 'email' }, 400);
    if (im && im.verifikuar && im.email === email) return pergjigju({ ok: true, email, verifikuar: true });
    const kush = await llogariteMeEmail(at, email);
    if (kush.verifikuar && kush.uid[0] !== uid) return pergjigju({ ok: false, arsye: 'zene' }, 409);
    // Emaili i parë (ose i paverifikuar) ruhet menjëherë; ai i verifikuari ndërrohet vetëm pasi të konfirmohet i riu
    if (!im || (!im.verifikuar && im.email !== email)) await vendosDoc('llogariaEmail/' + uid, { email, verifikuar: false, koha: Date.now() }, at);
    const d = await dergoKodin(env, at, 'kodetEmail/' + uid, llog, email, 'verifiko', t.gjuha);
    return d.gabim ? pergjigju(Object.assign({ email }, d.gabim[0]), d.gabim[1]) : pergjigju({ ok: true, email, verifikuar: false, skadon: d.skadon });
  }
  if (rruga === '/email/verifiko') {
    const k = await kontrolloKodin(at, 'kodetEmail/' + uid, String(t.kodi || '').trim());
    if (k.gabim) return pergjigju(...k.gabim);
    if (!await shenoTeVerifikuar(at, uid, k.r.email)) return pergjigju({ ok: false, arsye: 'zene' }, 409);
    await fshiDoc('kodetEmail/' + uid, at);
    return pergjigju({ ok: true, email: k.r.email, verifikuar: true });
  }
  return pergjigju({ ok: false, arsye: 'rruga' }, 404);
}
// Fjalëkalimi i harruar: `emri` = emri i përdoruesit ose emaili. Kodi shkon VETËM te emaili i llogarisë; administratori s'merr asgjë.
async function trajtoFjalekalimin(req, env, rruga, pergjigju) {
  if (req.method !== 'POST') return pergjigju({ ok: false, arsye: 'metoda' }, 405);
  if (!env.FCM_SA) return pergjigju({ ok: false, arsye: 'pa-sherbim' }, 503);
  let t = {};
  try { t = await req.json() || {}; } catch (e) { /* bosh */ }
  const hyrja = String(t.emri || '').trim().toLowerCase(), meEmail = hyrja.includes('@');
  if (meEmail ? !pastroEmailin(hyrja) : !/^[a-z0-9_.-]{3,40}$/.test(hyrja)) return pergjigju({ ok: false, arsye: meEmail ? 'email' : 'emri' }, 400);
  if (rruga !== '/fjalekalimi/kerko' && rruga !== '/fjalekalimi/verifiko' && rruga !== '/fjalekalimi/ndrysho') return pergjigju({ ok: false, arsye: 'rruga' }, 404);
  if (!await meKufiri(req, env, 'fj')) return pergjigju({ ok: false, arsye: 'shume-emaila' }, 429);
  const kerko = rruga === '/fjalekalimi/kerko', at = await tokeniAdmin(env);
  let llog = null, email = '';
  if (meEmail) {
    const k = await llogariteMeEmail(at, hyrja);
    if (k.uid.length === 1) { llog = await llogariaSipasUid(at, k.uid[0]); email = hyrja; }
  } else {
    llog = await llogariaSipasEmrit(at, hyrja);
    if (llog) llog.emri = hyrja;
  }
  if (llog && (llog.ndalur || !llog.emri || await lexoDoc('ekipa_fshire/' + llog.uid, at))) llog = null;
  // Me email: e njëjta përgjigje edhe kur s'ka llogari me të (askush s'mëson kush është i regjistruar)
  if (!llog) return meEmail ? (kerko ? pergjigju({ ok: true, skadon: Date.now() + RIV_KOHA }) : pergjigju({ ok: false, arsye: 'kodi' }, 400)) : pergjigju({ ok: false, arsye: 's-ekziston' }, 404);
  const doc = 'rivendosjet/' + llog.emri;
  if (kerko) {
    if (!meEmail) {
      const l = PA_EMAIL.includes(llog.emri) ? null : await lexoDoc('llogariaEmail/' + llog.uid, at);
      email = l && l.email ? l.email : '';
      // `v: 2` = aplikacioni që e njeh emailin; i vjetri e kupton vetëm "pa-sherbim"
      if (!email) return pergjigju({ ok: false, arsye: Number(t.v) >= 2 ? 'pa-email' : 'pa-sherbim' }, 409);
    }
    const d = await dergoKodin(env, at, doc, llog, email, 'fjalekalimi', t.gjuha);
    if (d.gabim) return meEmail && /^(shume-emaila|prit)$/.test(d.gabim[0].arsye) ? pergjigju({ ok: true, skadon: Date.now() + RIV_KOHA }) : pergjigju(...d.gabim);
    return pergjigju(Object.assign({ ok: true, skadon: d.skadon }, meEmail ? {} : { email: maskoEmailin(email) }));
  }
  const k = await kontrolloKodin(at, doc, String(t.kodi || '').trim());
  if (k.gabim) return pergjigju(...k.gabim);
  const r = k.r;
  if (rruga === '/fjalekalimi/verifiko') return pergjigju({ ok: true, emri: llog.emri });
  const fj = typeof t.fjalekalimi === 'string' ? t.fjalekalimi : '';
  if (fj.length < 6 || fj.length > 100) return pergjigju({ ok: false, arsye: 'i-dobet' }, 400);
  const rr = await thirrAuth(at, 'update', { localId: r.uid, password: fj });
  if (!rr.ok) {
    let m = '';
    try { m = await rr.text(); } catch (e) { /* ok */ }
    if (/WEAK_PASSWORD/.test(m)) return pergjigju({ ok: false, arsye: 'i-dobet' }, 400);
    if (/USER_NOT_FOUND/.test(m)) { await fshiDoc(doc, at); return pergjigju({ ok: false, arsye: 's-ekziston' }, 404); }
    throw new Error('auth-update-' + rr.status + ' ' + m.slice(0, 120));
  }
  await fshiDoc(doc, at);
  // Kodi arriti te ky email: edhe emaili është i konfirmuar (nëse llogaria e ka ende këtë email)
  try { const l = await lexoDoc('llogariaEmail/' + r.uid, at); if (r.email && l && l.email === r.email && !l.verifikuar) await shenoTeVerifikuar(at, r.uid, r.email); } catch (e) { /* ok */ }
  return pergjigju({ ok: true, emri: llog.emri });
}

// ---------------- Web Push: VAPID (RFC 8292) + enkriptimi aes128gcm (RFC 8291) ----------------
function b64uDekodo(s) {
  s = String(s).replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  const b = atob(s), u = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  return u;
}
function b64uKodo(u) {
  u = new Uint8Array(u);
  let s = '';
  for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function bashko(...pjeset) {
  const n = pjeset.reduce((a, p) => a + p.length, 0), r = new Uint8Array(n);
  let o = 0;
  pjeset.forEach(p => { r.set(p, o); o += p.length; });
  return r;
}
const tekst = s => new TextEncoder().encode(s);

async function pergatitVapid(env) {
  const pub = b64uDekodo(env.VAPID_PUBLIC);
  const jwk = { kty: 'EC', crv: 'P-256', d: env.VAPID_PRIVATE, x: b64uKodo(pub.slice(1, 33)), y: b64uKodo(pub.slice(33, 65)), ext: true };
  const celesi = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  return { celesi, publik: env.VAPID_PUBLIC, subjekti: env.VAPID_SUBJECT || 'mailto:stoku@stoku.site', jwt: {}, env };
}
// ---------------- Aplikacioni Android: Firebase Cloud Messaging (HTTP v1) ----------------
// Sekreti FCM_SA = skedari JSON i "service account" (Firebase Console → Project settings → Service accounts →
// Generate new private key), i ngjitur i tëri te Cloudflare si sekret. Pa të, telefonat Android s'marrin push.
const FCM_RE = /^[A-Za-z0-9_:\-]{20,4096}$/;
let fcmCache = { token: null, skadon: 0 };
function pemNeBajte(pem) {
  const b = atob(String(pem).replace(/-----[^-]+-----/g, '').replace(/\s+/g, ''));
  const o = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); return o;
}
let fcmNePritje = null; // dy pajisje njëkohësisht → një kërkesë e vetme për tokenin
function tokeniFcm(env) {
  if (fcmCache.token && Date.now() < fcmCache.skadon) return Promise.resolve(fcmCache.token);
  if (!fcmNePritje) fcmNePritje = merrTokeninFcm(env).finally(() => { fcmNePritje = null; });
  return fcmNePritje;
}
async function merrTokeninGoogle(env, scope) {
  const sa = JSON.parse(env.FCM_SA);
  const tani = Math.floor(Date.now() / 1000);
  const krye = b64uKodo(tekst(JSON.stringify({ alg: 'RS256', typ: 'JWT' })));
  const trup = b64uKodo(tekst(JSON.stringify({ iss: sa.client_email, scope,
    aud: 'https://oauth2.googleapis.com/token', iat: tani, exp: tani + 3600 })));
  const celesi = await crypto.subtle.importKey('pkcs8', pemNeBajte(sa.private_key), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const nen = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', celesi, tekst(krye + '.' + trup));
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=' + encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer') + '&assertion=' + krye + '.' + trup + '.' + b64uKodo(nen) });
  if (!r.ok) throw new Error('google-oauth-' + r.status);
  const j = await r.json();
  return { token: j.access_token, skadon: Date.now() + Math.max(60, (j.expires_in || 3600) - 300) * 1000, projekti: sa.project_id || PROJEKTI };
}
async function merrTokeninFcm(env) {
  fcmCache = await merrTokeninGoogle(env, 'https://www.googleapis.com/auth/firebase.messaging');
  return fcmCache.token;
}
// Llogaria e shërbimit si administrator (Firebase Auth + Firestore pa rregullat e aplikacionit): vetëm për fjalëkalimin e harruar
let adminCache = { token: null, skadon: 0 }, adminNePritje = null;
function tokeniAdmin(env) {
  if (adminCache.token && Date.now() < adminCache.skadon) return Promise.resolve(adminCache.token);
  if (!adminNePritje) {
    adminNePritje = merrTokeninGoogle(env, 'https://www.googleapis.com/auth/cloud-platform')
      .then(c => { adminCache = c; return c.token; }).finally(() => { adminNePritje = null; });
  }
  return adminNePritje;
}
// Kthen statusin si Web Push: 2xx dërguar; 404/410 = pajisja s'ekziston më (fshihet)
async function dergoFcm(env, tokeni, ng) {
  if (!env || !env.FCM_SA) return 503;
  let at;
  try { at = await tokeniFcm(env); } catch (e) { return 503; }
  const data = {};
  for (const k of ['lloji', 'nl', 'titulli', 'teksti', 'tag', 'url', 'pamja']) if (ng[k] !== undefined && ng[k] !== null) data[k] = String(ng[k]);
  // Android: adresa relative ndaj stoku.site (si te telefoni)
  if (data.url && /pc\.html/.test(data.url)) data.url = data.pamja === 'njoftimet' ? './index.html#ekipa-njoftimet' : './index.html';
  const r = await fetch('https://fcm.googleapis.com/v1/projects/' + (fcmCache.projekti || PROJEKTI) + '/messages:send', {
    method: 'POST', headers: { Authorization: 'Bearer ' + at, 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: { token: tokeni, data, android: { priority: 'HIGH', ttl: '86400s' } } })
  });
  if (r.ok) return 200;
  let teksti = '';
  try { teksti = await r.text(); } catch (e) { /* ok */ }
  if (r.status === 404 || /UNREGISTERED|registration token is not a valid/i.test(teksti)) return 410;
  return r.status;
}
async function jwtVapid(vapid, aud) {
  const tani = Math.floor(Date.now() / 1000);
  const ruajtur = vapid.jwt[aud];
  if (ruajtur && ruajtur.skadon - tani > 600) return ruajtur.t;
  const krye = b64uKodo(tekst(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  // 1 orë: Apple (web.push.apple.com) i refuzon tokenat me afat të gjatë; Google/Mozilla e pranojnë po ashtu
  const skadon = tani + 3600;
  const trup = b64uKodo(tekst(JSON.stringify({ aud, exp: skadon, sub: vapid.subjekti })));
  const nenshkrimi = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, vapid.celesi, tekst(krye + '.' + trup));
  const t = krye + '.' + trup + '.' + b64uKodo(nenshkrimi);
  vapid.jwt[aud] = { t, skadon };
  return t;
}
async function hkdf(salt, ikm, info, gjatesia) {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, gjatesia * 8));
}
// Enkripton ngarkesën për një pajisje (aes128gcm). `prova` lejon salt/çelës të caktuar (vetëm për testet).
export async function enkripto(p256dh, authSekret, teDhenat, prova) {
  const uaPub = b64uDekodo(p256dh), auth = b64uDekodo(authSekret);
  const lokal = (prova && prova.lokal) || await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPub = new Uint8Array(await crypto.subtle.exportKey('raw', lokal.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', uaPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, lokal.privateKey, 256));
  const salt = (prova && prova.salt) || crypto.getRandomValues(new Uint8Array(16));
  const ikm = await hkdf(auth, ecdh, bashko(tekst('WebPush: info\0'), uaPub, asPub), 32);
  const cek = await hkdf(salt, ikm, tekst('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, tekst('Content-Encoding: nonce\0'), 12);
  const k = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const rekordi = bashko(teDhenat, new Uint8Array([2])); // 0x02 = rekordi i fundit
  const shifruar = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, k, rekordi));
  const rs = new Uint8Array([0, 0, 16, 0]); // 4096
  return bashko(salt, rs, new Uint8Array([asPub.length]), asPub, shifruar);
}
// v366 (pronari: "qdo lloj njoftimi ... me mujt ti me selektu se qka po do met njoftu e qka jo"): lloji i njoftimit (si
// Njoftimet.llojiINjoftimit te Android-i). Pajisja ruan te dokumenti i saj `fikur` (llojet që s'i do); këtu s'i dërgohen.
// "ditor" dhe "fjalekalimi" s'fiken kurrë.
function llojiINjoftimit(ng) {
  const nl = String(ng.nl || ''), tag = String(ng.tag || ''), ll = String(ng.lloji || '');
  if (nl === 'ditor' || ll === 'afatet' || tag === 'stoku-ditor') return 'ditor';
  if (nl === 'fjalekalimi' || ng.titulli === 'Stoku · Fjalëkalimi') return 'fjalekalimi';
  if (/^kerkese-/.test(nl) && nl !== 'kerkese-grupi') return 'kerkesa';
  if (nl === 'hequr' || nl === 'heqje-pranuar' || nl === 'heqje-refuzuar') return 'heqje';
  if (/^afat-/.test(nl)) return 'afate';
  if (nl === 'admin-afat' || nl === 'lajmerim') return 'admini';
  if (nl === 'ftese' || nl === 'kerkese-grupi' || nl === 'admin-i-ri') return 'grupi';
  if (ll === 'kerkese' || /^ek-kerkese-/.test(tag)) return 'kerkesa';
  if (/^ek-(ft|kr)-/.test(tag)) return 'grupi';
  return '';
}
function llojiIFikur(a, ngarkesa) {
  const k = llojiINjoftimit(ngarkesa || {});
  return !!k && k !== 'ditor' && k !== 'fjalekalimi' && Array.isArray(a && a.fikur) && a.fikur.indexOf(k) !== -1;
}
async function dergoPush(a, ngarkesa, vapid) {
  if (llojiIFikur(a, ngarkesa)) return 200; // pajisja e ka fikur këtë lloj: s'dërgohet (s'është gabim)
  if (a.fcm) return dergoFcm(vapid.env, a.fcm, ngarkesa);
  const url = new URL(a.endpoint);
  const jwt = await jwtVapid(vapid, url.origin);
  const trupi = await enkripto(a.p256dh, a.auth, tekst(JSON.stringify(ngarkesa)));
  const r = await fetch(a.endpoint, {
    method: 'POST',
    headers: {
      'Authorization': 'vapid t=' + jwt + ', k=' + vapid.publik,
      'Content-Encoding': 'aes128gcm',
      'Content-Type': 'application/octet-stream',
      'TTL': '86400',
      'Urgency': 'high'
    },
    body: trupi
  });
  return r.status;
}
