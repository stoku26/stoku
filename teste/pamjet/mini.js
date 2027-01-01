// node mini.js : miniatura e Ballinës për çdo pamje (e çelët, e errët), WebP 420 px
const { chromium } = require('playwright'), fs = require('fs'), cp = require('child_process');
(async () => {
  fs.mkdirSync(__dirname + '/mini', { recursive: true }); const b = await chromium.launch();
  const pn = []; for (const n of (process.argv[2] ? process.argv[2].split(',').map(Number) : Array.from({ length: 20 }, (_, i) => i + 1))) for (const m of ['c', 'e']) pn.push([n, m]);
  while (pn.length) await Promise.all(pn.splice(0, 8).map(async ([n, m]) => { const p = await b.newPage({ viewport: { width: 2340, height: 940 }, deviceScaleFactor: 2 }); await p.goto('file://' + __dirname + '/prove.html?n=' + n + '&m=' + m); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(250); await (await p.$('#a')).screenshot({ path: __dirname + `/mini/${String(n).padStart(2, '0')}${m}.png` }); await p.close(); }));
  await b.close();
  cp.execFileSync('python3', ['-c', `
import glob,os
from PIL import Image
t=0
for p in sorted(glob.glob('${__dirname}/mini/*.png')):
    i=Image.open(p).convert('RGB').resize((420,909),Image.LANCZOS); o=p[:-3]+'webp'; i.save(o,'WEBP',quality=74,method=6); t+=os.path.getsize(o); os.remove(p)
print('miniaturat', t//1024, 'KB')
`], { stdio: 'inherit' });
})();
