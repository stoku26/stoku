// node ndertimi.js [--final]  → prove.html (shkronjat nga disku) ose 20-pamje.html (krejt brenda një skedari)
const fs = require('fs'), path = require('path'), cp = require('child_process'), crypto = require('crypto');
const FINAL = process.argv.includes('--final'), SRC = __dirname + '/src/', PK = __dirname + '/fonte/pk/';
const B = require('./src/baza.js');
const L = fs.readdirSync(SRC).filter(f => /^l\d\d\.js$/.test(f)).sort().map(f => require(SRC + f));
const BAZA = '*{box-sizing:border-box;margin:0;padding:0}:host{display:block;-webkit-text-size-adjust:none}button{font:inherit;color:inherit;background:none;border:0;text-align:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}svg{display:block;flex:none}.tel{width:390px;height:844px;position:relative;overflow:hidden;font-variant-numeric:lining-nums tabular-nums;-webkit-font-smoothing:antialiased}.pc{width:1440px;height:900px;position:relative;overflow:hidden;font-variant-numeric:lining-nums tabular-nums;-webkit-font-smoothing:antialiased}.rr{overflow-y:auto;overflow-x:hidden;scrollbar-width:none}.rr::-webkit-scrollbar{display:none}.n1{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}button:focus-visible{outline:2px solid currentColor;outline-offset:2px}' + B.SB;
const krejtTeksti = L.map(l => l.emri + l.fjalia + l.a + l.b + l.pc + l.css).join('') + fs.readFileSync(SRC + 'faqja.html', 'utf8') + fs.readFileSync(SRC + 'galeria.html', 'utf8');
const shk = [...new Set(krejtTeksti + 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZëËçÇ0123456789.,:;!?()[]/+-−–"“”\'’·…•%&#@*=<>×→←↑↓ ')].join('');
const fonte = {}; L.forEach(l => (l.fonte || []).forEach(f => { fonte[f.f + (f.w || '')] = f; }));
fonte._ = { f: 'Onest', file: path.join(__dirname, '../../fonts/onest.woff2'), w: '400 800' };
let css = '', gjith = 0;
for (const k in fonte) {
  const f = fonte[k], src = f.file || PK + f.src; let url = 'file://' + src;
  if (FINAL) {
    const t = fs.readFileSync(src), c = __dirname + '/fonte/' + crypto.createHash('sha1').update(t).update(shk + JSON.stringify(f.ax || {})).digest('hex').slice(0, 16) + '.woff2';
    if (!fs.existsSync(c)) { let inp = src; if (f.ax) { inp = c + '.ttf'; cp.execFileSync(__dirname + '/venv/bin/fonttools', ['varLib.instancer', src, ...Object.entries(f.ax).map(([a, b]) => a + '=' + b), '-o', inp, '-q']); }
      fs.writeFileSync(c + '.txt', shk); cp.execFileSync(__dirname + '/venv/bin/pyftsubset', [inp, '--text-file=' + c + '.txt', '--flavor=woff2', '--output-file=' + c, '--layout-features=kern,liga,calt,lnum,tnum,ccmp,locl,mark,mkmk,zero,ss01,case']); }
    const b = fs.readFileSync(c); gjith += b.length; url = 'data:font/woff2;base64,' + b.toString('base64');
  }
  css += `@font-face{font-family:'${f.f}';src:url(${url}) format('woff2');font-weight:${f.w || 400};${f.s ? 'font-stretch:' + f.s + ';' : ''}font-display:block}`;
}
const te = L.map(l => ({ n: l.n, emri: l.emri, fjalia: l.fjalia, css: BAZA + l.css, a: l.a, b: l.b, pc: l.pc }));
let rrjeti = ''; if (FINAL) te.forEach(t => { const m = x => 'data:image/webp;base64,' + fs.readFileSync(__dirname + '/mini/' + String(t.n).padStart(2, '0') + x + '.webp').toString('base64'); t.mini = { e: m('e') }; rrjeti += `<button type="button" class="kp" data-n="${t.n}"><img alt="" width="390" height="844" decoding="async" src="${m('c')}"><span><b>${t.n}</b>${t.emri}</span><i><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2.300" stroke-linejoin="round" aria-hidden="true"><path d="M12 20.300S3.200 15.400 3.200 9.200A4.700 4.700 0 0 1 12 6.900a4.700 4.700 0 0 1 8.800 2.300c0 6.200-8.800 11.100-8.800 11.100z"/></svg></i></button>`; });
const json = JSON.stringify(te).replace(/<\//g, '<\\/').replace(/<!--/g, '<\\!--');
const out = fs.readFileSync(SRC + (FINAL ? 'galeria.html' : 'faqja.html'), 'utf8').replace('/*FONTET*/', () => css).replace('/*PAMJET*/null', () => json).replace('<!--RRJETI-->', () => rrjeti);
fs.writeFileSync(__dirname + (FINAL ? '/20-pamje.html' : '/prove.html'), out);
console.log(te.length + ' pamje, ' + (out.length / 1024).toFixed(0) + ' KB' + (FINAL ? ', shkronjat ' + (gjith / 1024).toFixed(0) + ' KB' : ''));
