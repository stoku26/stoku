// Prova e faqes së zgjedhjes: telefon 412×780 dhe kompjuter 1440×810
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), F = 'file://' + __dirname + '/20-pamje.html', g = [];
  const sh = (p, e) => p.screenshot({ path: __dirname + '/g/' + e + '.png' });
  const lid = (p, e) => { p.on('pageerror', x => g.push(e + ' ' + x.message)); p.on('console', c => { if (c.type() === 'error') g.push(e + ' ' + c.text()); }); };
  await Promise.all([(async () => {
    const c = await b.newContext({ viewport: { width: 412, height: 780 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); const p = await c.newPage(); lid(p, 'tel');
    await p.goto(F); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300); await sh(p, 't1');
    console.log('tel gjerësia', await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth, document.documentElement.scrollHeight].join()));
    await p.tap('.kp[data-n="3"]'); await p.waitForTimeout(300); await sh(p, 't2');
    await p.tap('[data-ek="b"]'); await p.waitForTimeout(150); await sh(p, 't3'); await p.tap('[data-ek="pc"]'); await p.waitForTimeout(150); await sh(p, 't4');
    await p.tap('.ku'); await p.waitForTimeout(150); await sh(p, 't5'); await p.tap('#mm'); await p.tap('[data-ek="a"]'); await p.tap('#pl'); await p.tap('#tj'); await p.waitForTimeout(300); await p.tap('#pl'); await p.tap('.dk [data-nd="e"]'); await p.waitForTimeout(150); await sh(p, 't6');
    await p.tap('.ku', { position: { x: 120, y: 200 } }); await p.waitForTimeout(200); await sh(p, 't7');
    await p.goBack(); await p.waitForTimeout(150); console.log('kthimi i parë mbyll madhësinë', await p.evaluate(() => document.getElementById('md').hidden && !document.getElementById('dt').hidden));
    await p.goBack(); await p.waitForTimeout(150); console.log('kthimi i dytë mbyll pamjen', await p.evaluate(() => document.getElementById('dt').hidden)); await sh(p, 't8');
    await p.evaluate(() => scrollTo(0, 99999)); await p.waitForTimeout(150); await sh(p, 't9');
    await p.tap('.kp[data-n="20"]'); await p.waitForTimeout(150); await p.tap('#kt'); await p.waitForTimeout(250); console.log('Krejt mbyll', await p.evaluate(() => document.getElementById('dt').hidden), 'url', p.url().slice(-14)); await c.close();
  })(), (async () => {
    const c = await b.newContext({ viewport: { width: 1440, height: 810 }, deviceScaleFactor: 1 }); const p = await c.newPage(); lid(p, 'pc');
    await p.goto(F); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300); await sh(p, 'p1');
    console.log('pc gjerësia', await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth].join()));
    await p.click('.kp[data-n="16"]'); await p.waitForTimeout(300); await sh(p, 'p2'); await p.click('#pl'); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(300); await p.click('.dk [data-nd="e"]'); await p.waitForTimeout(150); await sh(p, 'p3');
    await p.click('.ku:nth-child(3)'); await p.waitForTimeout(200); await sh(p, 'p4'); await p.keyboard.press('Escape'); await p.click('#nr button:nth-child(11)'); await p.waitForTimeout(300); await sh(p, 'p5'); await p.keyboard.press('Escape'); await p.waitForTimeout(300); await sh(p, 'p6'); await c.close();
  })()]);
  await b.close(); console.log(g.length ? 'GABIME ' + g.join('\n') : 'pa gabime');
})();
