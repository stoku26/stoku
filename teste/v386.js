// v386 (pronari: "veq kur jan dergu gabime me dal ky opsion te cilesimet e kur ska mu fsheh ... gabimet crash mu dergu automatikisht edhe me u njoftu
// perdoruesi ... nese ska internet, kur te lidhet ne internet masanej"): gabimet.js te telefoni dhe PC-ja.
const { chromium } = require('./pw.js');
const fs = require('fs');
let g = 0; const ok = (k, m, x) => { if (!k) g++; console.log((k ? 'OK    ' : 'GABIM ') + m + (x !== undefined ? '  → ' + JSON.stringify(x).slice(0, 500) : '')); };
const prit = async (fn, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn()) return true; await new Promise(r => setTimeout(r, 100)); } return false; };
const B = 'http://127.0.0.1:8765', RR = __dirname + '/../', PAMJE = process.env.PAMJE || '';
const MOCK = d => {
  window.__stokuProve = { adminUid: 'uA', gabimet: d.ndezur };
  const bosh = () => Object.assign(() => {}, { then: (f, k) => Promise.resolve({ ok: true }).then(f, k), catch: () => Promise.resolve({ ok: true }) });
  const kudo = o => new Proxy(o, { get: (t, k) => (k in t ? t[k] : k === 'then' ? undefined : bosh) });
  window.__stokuCloud = { authGati: true, perdoruesiAktual: () => ({ uid: d.uid, email: 'x@stoku-app.local' }), token: async () => 'tk-' + d.uid, dil: async () => {}, merr: async () => ({ ok: true, gjendja: null }), bashkoDheRuaj: async fn => ({ ok: true, gjendja: fn(null) }),
    degjo: () => () => {}, degjoFletet: () => () => {}, ekipa: kudo({ eshteAdminiIStokut: async () => false }), lejet: kudo({}), pajisjet: { kurShkeputet() {}, degjoListen: () => () => {}, rifresko() {}, shkeput: async () => ({ ok: true }) } };
  if (d.en) localStorage.setItem('stoku:gjuha', 'en');
  localStorage.setItem('stoku:pronari-uid', d.uid); localStorage.setItem('stoku:porta:hyrja', JSON.stringify({ uid: d.uid, emri: 'x' }));
  window.__kopjuar = ''; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async t => { window.__kopjuar = t; } } }); } catch (e) {}
};
const T0 = Date.now(), ID = c => c.repeat(32);
const LISTA = () => [
  { id: ID('a'), ku: 'android', v: '1.0.76', pajisja: 'samsung SM-S938B', sistemi: 'Android 16', titulli: 'java.lang.NullPointerException', teksti: 'thread main\njava.lang.NullPointerException\nat y6.k.a(SourceFile:12)\n' + 'at p7.a.b(SourceFile:99)\n'.repeat(30), n: 3, pare: T0 - 9e6, fundit: T0 - 6e4, kush: [{ emri: 'agim', koha: T0 }, { emri: '', koha: T0 }] },
  { id: ID('b'), ku: 'web-pc', v: '1.84.0', pajisja: 'Chrome në Windows', sistemi: 'Mozilla/5.0', titulli: 'TypeError: <img src=x onerror=alert(1)>', teksti: 'TypeError: x\nat a (https://stoku.site/app-pc.js?v=386:1:2)', n: 1, pare: T0, fundit: T0, kush: [{ emri: 'besa', koha: T0 }] }];
(async () => {
  const b = await chromium.launch(), err = [];
  async function hap(pc, o) {
    const S = { lista: o.lista || [], dergesa: [], jashte: 0, lexime: 0, st: 200 };
    const ctx = await b.newContext(Object.assign({ serviceWorkers: 'block' }, pc ? { viewport: { width: 1440, height: 900 } } : { viewport: { width: 390, height: 844 }, deviceScaleFactor: PAMJE ? 2 : 1, userAgent: 'Mozilla/5.0 (Linux; Android 14) Chrome/140 Mobile' }));
    await ctx.route(u => !u.href.startsWith(B), async r => {
      const u = r.request().url(), m = r.request().method(), h = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' };
      const J = (x, st) => r.fulfill({ status: st || 200, contentType: 'application/json', headers: h, body: JSON.stringify(x) });
      if (/workers\.dev\/gabim/.test(u)) {
        if (m === 'OPTIONS') return r.fulfill({ status: 204, headers: h });
        if (S.jashte) return r.abort();
        if (/\/gabimi$/.test(u)) { S.dergesa.push({ a: r.request().headers().authorization || '', t: JSON.parse(r.request().postData()) }); return J({ ok: S.st === 200 }, S.st); }
        if (/\/gabimet$/.test(u)) { S.lexime++; return r.request().headers().authorization === 'Bearer tk-uA' ? J({ ok: true, gabimet: S.lista }) : J({ ok: false }, 403); }
        if (/\/fshi$/.test(u)) { const t = JSON.parse(r.request().postData()); S.lista = t.krejt ? [] : S.lista.filter(x => x.id !== t.id); return J({ ok: true, mbeten: 0 }); }
      }
      return r.abort();
    });
    await ctx.addInitScript(MOCK, { uid: o.uid || 'u1', ndezur: o.ndezur !== false, en: !!o.en });
    const p = await ctx.newPage(); p.setDefaultTimeout(6000); if (!o.gabime) p.on('pageerror', e => err.push(e.message));
    await p.goto(B + (pc ? '/pc.html' : '/index.html') + (o.hash || '')); await p.waitForTimeout(700);
    await p.evaluate(() => window.dispatchEvent(new Event('stoku-auth-ndryshoi')));
    return { p, S, ctx };
  }
  // Një gabim i vërtetë nga kodi i Stoku-t: skedari vjen nga e njëjta adresë
  const gabo = (p, emri, premtim) => p.evaluate(([emri, premtim]) => { const e = new TypeError('Cannot read properties of undefined (reading \'' + emri + '\')'); e.stack = e.name + ': ' + e.message + '\n    at vizato (' + location.origin + '/app-tel.js?v=386:10:5)';
    if (premtim) Promise.reject(e); else window.dispatchEvent(new ErrorEvent('error', { error: e, message: e.message })); }, [emri, premtim]);
  const shiriti = p => p.evaluate(() => { const s = document.getElementById('gbShirit'); return s ? s.textContent : ''; });
  const pjesa = (emri, fn) => fn().catch(e => ok(false, emri + ': u ndal', String(e && e.stack).slice(0, 600)));
  await Promise.all([
    pjesa('dërgimi', async () => {
      const { p, S, ctx } = await hap(false, { gabime: true });
      await gabo(p, 'emri'); ok(await prit(async () => S.dergesa.length === 1 && /Raporti u dërgua te ne/.test(await shiriti(p))), '1. gabimi dërgohet vetë dhe përdoruesi njoftohet', await shiriti(p));
      const d = S.dergesa[0] || { t: { gabimet: [{}] } }, x = d.t.gabimet[0];
      ok(d.a === 'Bearer tk-u1' && x.ku === 'web-tel' && /^\d+\.\d+/.test(x.v) && x.pajisja === 'Chrome në Android' && /reading 'emri'/.test(x.teksti) && /app-tel\.js/.test(x.teksti), '1. raporti: vendi, versioni, pajisja, gjurma', x);
      if (PAMJE) await p.screenshot({ path: PAMJE + '/shiriti.png' });
      await p.click('#gbShirit button'); ok(await shiriti(p) === '', '1. "Vazhdo" e mbyll');
      await gabo(p, 'emri'); await p.waitForTimeout(500); ok(S.dergesa.length === 1, '1. i njëjti gabim s\'dërgohet dy herë në të njëjtën hapje');
      // zhurma: rrjeti, shtesat e shfletuesit, Firebase
      await p.evaluate(() => { const O = location.origin + '/x.js:1:1'; const mk = (E, m, s, c) => { const e = new E(m); e.stack = s; if (c) e.code = c; return e; };
        Promise.reject(mk(TypeError, 'Failed to fetch', 'at ' + O)); Promise.reject(mk(Error, 'x', 'at ' + O)); Promise.reject(mk(TypeError, 'y', 'at ' + O, 'unavailable')); Promise.reject('tekst'); Promise.reject(null);
        window.dispatchEvent(new ErrorEvent('error', { message: 'Script error.' })); window.dispatchEvent(new ErrorEvent('error', { error: mk(TypeError, 'z', 'at chrome-extension://abc/x.js:1:1\nat ' + O) })); });
      await p.waitForTimeout(600); ok(S.dergesa.length === 1, '2. rrjeti, shtesat dhe Firebase-i s\'raportohen', S.dergesa.length);
      // pa internet
      S.jashte = 1; await gabo(p, 'sasia', true); ok(await prit(async () => /dërgohet vetë sapo të ketë internet/.test(await shiriti(p))), '3. pa internet: raporti ruhet dhe kjo i thuhet', await shiriti(p));
      ok(await p.evaluate(() => JSON.parse(localStorage.getItem('stoku:gabimet:radha')).length) === 1, '3. ruhet në pajisje');
      S.jashte = 0; await p.evaluate(() => window.dispatchEvent(new Event('online')));
      ok(await prit(() => S.dergesa.length === 2) && await prit(() => p.evaluate(() => localStorage.getItem('stoku:gabimet:radha') === null)), '3. kur kthehet interneti dërgohet dhe radha zbrazet');
      S.jashte = 1; await gabo(p, 'data'); await p.waitForTimeout(500); S.jashte = 0; await p.reload();
      ok(await prit(() => S.dergesa.length === 3, 9000), '3. dërgohet edhe kur faqja hapet herën tjetër');
      S.st = 503; await gabo(p, 'k5'); await p.waitForTimeout(500); ok(await p.evaluate(() => !!localStorage.getItem('stoku:gabimet:radha')), '3. serveri i zënë: raporti s\'humbet');
      ok(await p.evaluate(() => document.getElementById('tabGabimet').hidden) && S.lexime === 0, '4. përdoruesi i zakonshëm s\'e sheh opsionin dhe s\'e pyet serverin');
      await ctx.close();
    }),
    pjesa('fikur', async () => { const { p, S, ctx } = await hap(true, { ndezur: false, gabime: true, uid: 'uA' }); await gabo(p, 'emri'); await p.waitForTimeout(500); ok(!S.dergesa.length && !S.lexime && await shiriti(p) === '', '5. jashtë stoku.site (provat) s\'dërgohet asgjë'); await ctx.close(); }),
    pjesa('PC gabim', async () => { const { p, S, ctx } = await hap(true, { gabime: true }); await gabo(p, 'emri'); ok(await prit(() => S.dergesa.length === 1) && S.dergesa[0].t.gabimet[0].ku === 'web-pc', '5. PC: raporti me "web-pc"'); await ctx.close(); }),
    pjesa('admin tel', async () => {
      const { p, S, ctx } = await hap(false, { uid: 'uA', lista: LISTA() });
      ok(await prit(() => p.evaluate(() => !document.getElementById('tabGabimet').hidden)), '6. tel: opsioni del kur ka gabime');
      await p.evaluate(() => document.getElementById('btnOpsione').click()); await p.waitForTimeout(400);
      ok(await p.textContent('#tabGabimetStatus') === '2 gabime', '6. tel: numri', await p.textContent('#tabGabimetStatus'));
      if (PAMJE) await p.screenshot({ path: PAMJE + '/tel-menu.png' });
      await p.click('#tabGabimet'); await p.waitForTimeout(300);
      const t = await p.innerText('#gabimetLista'); ok(/java\.lang\.NullPointerException/.test(t) && /1\.0\.76/.test(t) && /SM-S938B/.test(t) && /agim, Pa llogari/.test(t) && await p.$$eval('.gb-karta', x => x.length) === 2, '6. gabimi, versioni, telefoni, kush', t.slice(0, 300));
      ok(await p.evaluate(() => !document.querySelector('#gabimetLista img')), '6. teksti i raportit s\'lexohet si HTML');
      ok(await p.isHidden('.gb-krejt >> nth=0'), '6. gjurma e mbyllur në fillim'); await p.click('.gb-karta >> nth=0 >> text=Shihe krejt'); ok(await p.isVisible('.gb-krejt >> nth=0'), '6. "Shihe krejt" e hap gjurmën');
      const tej = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(tej <= 0, '6. asgjë s\'del jashtë ekranit', tej);
      if (PAMJE) await p.screenshot({ path: PAMJE + '/tel-faqja.png' });
      await p.click('.gb-karta >> nth=0 >> text=Kopjo'); await p.waitForTimeout(100); const k = await p.evaluate(() => window.__kopjuar); ok(/Versioni: 1\.0\.76/.test(k) && /Sa herë: 3/.test(k) && /SourceFile:99/.test(k), '6. "Kopjo" i merr krejt', k.slice(0, 160));
      await p.click('.gb-karta >> nth=0 >> text=U rregullua'); ok(S.lista.length === 2 && await p.isVisible('#gabimetLista >> text=Po, fshije'), '7. pyet para se të fshijë');
      await p.click('#gabimetLista >> text=Po, fshije'); ok(await prit(() => p.evaluate(() => document.querySelectorAll('.gb-karta').length === 1)) && S.lista.length === 1, '7. u fshi vetëm ai');
      await p.click('#gabimetLista >> text=U rregullua'); await p.click('#gabimetLista >> text=Po, fshije');
      ok(await prit(() => p.evaluate(() => document.getElementById('tabGabimet').hidden && document.getElementById('kategoriMenu').style.display !== 'none')), '7. pa gabime: opsioni fshihet dhe kthehet menyja');
      await ctx.close();
    }),
    pjesa('admin PC', async () => {
      const { p, S, ctx } = await hap(true, { uid: 'uA', lista: LISTA() });
      ok(await prit(() => p.evaluate(() => !document.getElementById('opsSkedaGabimet').hidden)), '8. PC: skeda del kur ka gabime');
      await p.evaluate(() => document.getElementById('btnOpsione').click()); await p.click('#opsSkedaGabimet'); await p.waitForTimeout(300);
      ok(await p.$$eval('.gb-karta', x => x.length) === 2 && await p.textContent('#opsGabimetNen') === '2 gabime', '8. PC: lista');
      if (PAMJE) await p.screenshot({ path: PAMJE + '/pc-faqja.png' });
      await p.click('#gabimetLista >> text=Fshiji të gjitha'); await p.click('#gabimetLista >> text=Po, fshiji të gjitha');
      ok(await prit(() => p.evaluate(() => document.getElementById('opsSkedaGabimet').hidden && document.querySelector('.opsione-faqe.aktiv').dataset.faqe === 'pamja')) && !S.lista.length, '8. PC: pas fshirjes skeda zhduket');
      await ctx.close();
    }),
    pjesa('njoftimi', async () => {
      for (const pc of [false, true]) { const { p, ctx } = await hap(pc, { uid: 'uA', lista: LISTA(), hash: '#gabimet' }); ok(await prit(() => p.evaluate(() => { const f = document.querySelector('.opsione-faqe.aktiv'); return !!f && f.dataset.faqe === 'gabimet' && document.getElementById('dlgOpsione').classList.contains('hapur'); })), '9. njoftimi e hap faqen "Gabimet" (' + (pc ? 'PC' : 'tel') + ')', await p.evaluate(() => location.href)); await ctx.close(); }
    }),
    pjesa('bosh + anglisht', async () => {
      const { p, S, ctx } = await hap(false, { uid: 'uA' }); await prit(() => S.lexime > 0); await p.waitForTimeout(300); ok(await p.evaluate(() => document.getElementById('tabGabimet').hidden), '10. administratori pa gabime: opsioni s\'shihet');
      await ctx.close();
      const e = await hap(false, { uid: 'uA', lista: LISTA(), en: true }); await prit(() => e.p.evaluate(() => !document.getElementById('tabGabimet').hidden)); await e.p.evaluate(() => { document.getElementById('btnOpsione').click(); document.getElementById('tabGabimet').click(); }); await e.p.waitForTimeout(500);
      const t = await e.p.innerText('#gabimetLista'); ok(/Version/.test(t) && /Chrome on Windows/.test(t) && /No account/.test(t) && !/Pajisja|Hera|Kopjo|rregullua|telefonit/.test(t), '10. anglisht', t.slice(0, 260)); await e.ctx.close();
    })
  ]);
  const sw = fs.readFileSync(RR + 'sw.js', 'utf8'); ok(/#gabimet\$\/\.test\(url\) \? \{ lloji: 'hap-gabimet' \}/.test(sw), '11. sw.js: prekja e njoftimit');
  ok(!err.length, 'pa gabime në faqe', err.slice(0, 4));
  await b.close(); console.log(g ? 'gabime ' + g : 'KREJT OK'); process.exit(g ? 1 : 0);
})();
