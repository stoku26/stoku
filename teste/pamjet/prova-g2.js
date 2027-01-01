// Ekran i vogël, rrëshqitja me gisht, korniza e mbyllur (sandbox), pa skripta, të gjitha 20 pamjet hapen pa gabim
const { chromium } = require('playwright'), fs = require('fs');
(async () => {
  const b = await chromium.launch(), F = 'file://' + __dirname + '/20-pamje.html', g = [];
  const lid = (p, e) => { p.on('pageerror', x => g.push(e + ' ' + x.message)); p.on('console', c => { if (c.type() === 'error') g.push(e + ' ' + c.text()); }); };
  await Promise.all([(async () => {
    const c = await b.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true }), p = await c.newPage(); lid(p, 'i vogël'); await p.goto(F); await p.evaluate(() => document.fonts.ready);
    await p.tap('.kp[data-n="18"]'); await p.waitForTimeout(250); await p.screenshot({ path: __dirname + '/g/v1.png' });
    const cd = await c.newCDPSession(p); const rr = async (x1, x2, y) => { await cd.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x1, y }] }); for (let i = 1; i <= 6; i++) await cd.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x1 + (x2 - x1) * i / 6, y }] }); await cd.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(250); };
    const em = () => p.evaluate(() => document.getElementById('dte').textContent + ' ' + document.getElementById('md').hidden); await rr(280, 80, 300); console.log('majtas →', await em()); await rr(80, 280, 300); await rr(80, 280, 300); console.log('djathtas x2 →', await em());
    const keq = []; for (let n = 1; n <= 20; n++) { const r = await p.evaluate(() => { const w = innerWidth, d = document.getElementById('dt'), h = document.querySelector('h2'); return [d.scrollWidth > w, h.scrollWidth > h.clientWidth, document.getElementById('dte').textContent]; }); if (r[0] || r[1]) keq.push(r.join()); await p.tap('#tj'); await p.waitForTimeout(240); } console.log('dalje anash', keq.join(' | ') || 'asnjë'); await c.close();
  })(), (async () => {
    const c = await b.newContext({ viewport: { width: 412, height: 780 }, isMobile: true, hasTouch: true }), p = await c.newPage(); lid(p, 'sandbox');
    fs.writeFileSync(__dirname + '/g/k.html', '<body style="margin:0"><iframe sandbox="allow-scripts" style="border:0;width:412px;height:780px" src="../20-pamje.html"></iframe>'); await p.goto('file://' + __dirname + '/g/k.html'); await p.waitForTimeout(900); const f = p.frames()[1];
    await f.tap('.kp[data-n="2"]'); await p.waitForTimeout(250); await f.tap('#pl'); await f.tap('.ku', { position: { x: 100, y: 150 } }); await p.waitForTimeout(200); await f.tap('#mm'); await f.tap('#kt'); await p.waitForTimeout(300); console.log('sandbox: mbyllet', await f.evaluate(() => document.getElementById('dt').hidden), await f.evaluate(() => document.getElementById('pqt').textContent)); await f.tap('#pqk'); await p.waitForTimeout(200); console.log('kopjo:', await f.evaluate(() => document.getElementById('pqk').textContent + ' / ' + document.getElementById('pqt').textContent)); await p.screenshot({ path: __dirname + '/g/v2.png' }); await c.close();
  })(), (async () => {
    const c = await b.newContext({ viewport: { width: 412, height: 780 }, javaScriptEnabled: false }), p = await c.newPage(); await p.goto(F); await p.waitForTimeout(400); await p.screenshot({ path: __dirname + '/g/v3.png' }); await c.close();
  })(), (async () => {
    const c = await b.newContext({ viewport: { width: 1920, height: 1000 } }), p = await c.newPage(); lid(p, '1920'); await p.goto(F); await p.evaluate(() => document.fonts.ready); await p.click('.kp[data-n="3"]'); await p.waitForTimeout(300); await p.screenshot({ path: __dirname + '/g/v4.png' }); await p.setViewportSize({ width: 760, height: 900 }); await p.waitForTimeout(300); await p.screenshot({ path: __dirname + '/g/v5.png' }); await c.close();
  })()]);
  await b.close(); console.log(g.length ? 'GABIME ' + g.join('\n') : 'pa gabime');
})();
