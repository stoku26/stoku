const { P, MUAJT, ip, ik, logo, sb, nav } = require('./baza.js');
const SH = ['KOS VITA', 'QUMËSHT VITA', 'DJATHË SHARRI', 'BUKË E ZEZË', 'COCA COLA', 'UJË RUGOVE', 'LËNG FRUTEX', 'MIELL TIP 500', 'SALLAM PIK', 'JOGURT', 'BIRRA PEJA', 'ÇOKOLLATË'];
P.forEach((p, i) => { p.fl = SH[i]; });
// Pllakat që rrotullohen: çdo shkronjë një pllakë
const fl = (t, n, k = '', dj) => { t = String(t); t = dj ? t.padStart(n) : t.padEnd(n); return `<span class="fl ${k}">${[...t].map(c => `<i>${c === ' ' ? '' : c}</i>`).join('')}</span>`; };
const gj = p => p.d < 0 ? 'SKADOI' : p.d + ' DITË';
const shk = on => `<nav class="nv">${nav(on, (k, t) => `<span>${ip(k, 25)}</span><em>${t}</em>` + (k === 'afatet' ? '<b class="nr">10</b>' : ''))}</nav>`;
const nr = (n, t, k) => `<div class="nm">${fl(n, 2, 'xl ' + k)}<span>${t}</span></div>`;

module.exports = {
  n: 5, emri: 'Aeroporti', fjalia: 'Tabela e nisjeve në aeroport: produktet radhiten si fluturimet, me pllaka që rrotullohen.',
  fonte: [{ f: 'Archivo Narrow', src: '_fontsource-variable_archivo-narrow/package/files/archivo-narrow-latin-wght-normal.woff2', w: '400 700' }],
  css: `
:host{--bg:#dfe3e7;--tb:#c9ced4;--p1:#ffffff;--p2:#eef0f2;--vi:rgba(0,0,0,.20);--ink:#16181b;--zb:#4c545c;--ve:#ffc400;--skb:#cf2318;--skt:#fff;--afb:#ffd23d;--aft:#16181b;--okb:#1c8a4b;--okt:#fff;--hj:0 1px 1px rgba(0,0,0,.28)}
:host([m=e]){--bg:#0b0c0e;--tb:#131518;--p1:#2a2d32;--p2:#1f2226;--vi:rgba(0,0,0,.75);--ink:#f4f1e6;--zb:#a2a8ae;--skb:#2a2d32;--skt:#ff5b48;--afb:#2a2d32;--aft:#ffc91f;--okb:#2a2d32;--okt:#57d68b;--hj:0 1px 1px rgba(0,0,0,.8)}
.tel,.pc{font-family:'Archivo Narrow';background:var(--bg);color:var(--ink)}
.sh{background:var(--ve);color:#15140f;--logo:#15140f;--pika:#15140f;position:relative}.kr{height:66px;display:flex;align-items:center;justify-content:space-between;padding:4px 14px 8px 20px}.kr button{width:44px;height:44px;border-radius:5px;background:#15140f;color:var(--ve);display:grid;place-items:center}
.fl{display:inline-flex;gap:1px}.fl i{position:relative;font-style:normal;display:grid;place-items:center;background:linear-gradient(var(--p1) 50%,var(--p2) 50%);border-radius:2px;box-shadow:var(--hj);width:var(--w);height:var(--h);font-size:var(--s);font-weight:600;line-height:1;overflow:hidden}.fl i::after{content:'';position:absolute;left:0;right:0;top:calc(50% - .5px);height:1px;background:var(--vi)}
.fl.sk i{background:var(--skb);color:var(--skt)}.fl.af i{background:var(--afb);color:var(--aft)}.fl.ok i{background:var(--okb);color:var(--okt)}:host([m=e]) .fl.sk i,:host([m=e]) .fl.af i,:host([m=e]) .fl.ok i{background:linear-gradient(var(--p1) 50%,var(--p2) 50%)}
.fl.xl{--w:46px;--h:84px;--s:76px;gap:3px}.fl.xl i{border-radius:5px;font-weight:700}.fl.xl i::after{height:2px;top:calc(50% - 1px)}
.nmr{display:flex;justify-content:space-between;padding:20px 18px 16px}.nm{display:grid;justify-items:center;gap:9px;font-size:16px;font-weight:600}
.tb{background:var(--tb);margin:0 10px;border-radius:6px;padding:12px 11px 13px}.tb h2{font-size:18px;font-weight:700;margin-bottom:9px}
.rs{display:flex;justify-content:space-between;--w:12.300px;--h:30px;--s:20px;padding:3.500px 0}
.nv{position:absolute;left:0;right:0;bottom:0;height:88px;background:var(--ve);color:#15140f;display:flex;padding:8px 8px 0}.nv button{flex:1;position:relative;display:grid;justify-items:center;align-content:start;gap:4px}.nv span{width:52px;height:38px;border-radius:5px;display:grid;place-items:center}.nv em{font-style:normal;font-size:14px;font-weight:600}.nv .on span{background:#15140f;color:var(--ve)}.nv .on em{font-weight:700}
.nr{position:absolute;top:-2px;left:50%;margin-left:12px;min-width:20px;height:20px;border-radius:4px;background:#cf2318;color:#fff;font-size:13px;font-weight:700;display:grid;place-items:center;padding:0 4px}
/* Afatet */
.b .kr h1{font-size:42px;font-weight:700;letter-spacing:-.01em}.ve{display:grid;grid-template-columns:1fr 52px 52px 52px;gap:8px;padding:0 16px 16px}.ve button{height:52px;border-radius:5px;background:#15140f;color:var(--ve);display:grid;place-items:center}.ve .k{display:flex;align-items:center;justify-content:center;gap:10px;font-size:19px;font-weight:700}
.kk{margin:12px 16px;height:48px;border-radius:5px;background:var(--p1);color:var(--zb);display:flex;align-items:center;gap:9px;padding:0 3px 0 14px;font-size:17px;box-shadow:var(--hj)}.kk span{flex:1}.kk button{width:42px;height:42px;display:grid;place-items:center;color:var(--ink)}
.ls{position:absolute;inset:250px 0 0;padding:0 10px 100px}.ls section{background:var(--tb);border-radius:6px;padding:11px 11px 12px;margin-bottom:6px}
.l1{display:flex;justify-content:space-between;--w:16.600px;--h:36px;--s:25px}.l1 .st{--w:14px;--s:21px}.l2{display:flex;justify-content:space-between;align-items:center;font-size:16px;font-weight:500;color:var(--zb);margin-top:9px;min-height:20px}.l2 b{color:var(--ink);font-weight:600}.l2 button{height:38px;border-radius:5px;background:var(--ve);color:#15140f;font-size:16px;font-weight:700;padding:0 13px;display:flex;align-items:center;gap:7px}
/* PC */
.pc .sh{display:flex;align-items:center;height:104px;padding:0 52px}.pc .sh nav{display:flex;gap:10px;margin:0 auto}.pc .sh nav button{display:flex;align-items:center;gap:12px;height:60px;border-radius:6px;padding:0 18px 0 8px;font-size:23px;font-weight:700}.pc .sh nav button>span{width:44px;height:44px;border-radius:5px;background:#15140f;color:var(--ve);display:grid;place-items:center}.pc .sh nav .on{background:#15140f;color:var(--ve)}.pc .sh nav .on>span{background:var(--ve);color:#15140f}.pc .nr{position:static;margin:0;font-size:17px;height:27px;min-width:31px}
.ora{--w:25px;--h:44px;--s:34px}.ora i{background:#15140f!important;color:var(--ve)}
.pt{background:var(--tb);margin:20px 52px 0;border-radius:8px;padding:18px 26px 22px}.hh,.rp{display:grid;grid-template-columns:238px 382px 220px 84px 246px;justify-content:space-between}.hh{font-size:19px;font-weight:600;color:var(--zb);padding-bottom:10px}.rp{--w:22.800px;--h:40px;--s:29px;padding:4.500px 0}
.pos{display:flex;justify-content:space-between;align-items:center;padding:18px 52px 0}.pos .nmr{padding:0;gap:44px}.pos .nm{grid-auto-flow:column;align-items:center;gap:16px;font-size:22px;text-align:left}.pos .nm>span:last-child{width:80px;line-height:1.1}.pos .fl.xl{--w:50px;--h:88px;--s:80px}
.mj{display:grid;justify-items:center;gap:8px}.mj b{font-size:19px;font-weight:600}.mj div{display:flex;gap:16px}.mj div>span{display:grid;justify-items:center;gap:7px;font-size:17px;font-weight:600;color:var(--zb)}.mj .fl{--w:42px;--h:54px;--s:42px;color:var(--ink)}
`,
  a: `<div class="tel"><header class="sh">${sb()}<div class="kr">${logo(28)}<button type="button" aria-label="Përshtat">${ik('pershtat', 23, 2.200)}</button></div></header>
<div class="nmr">${nr('03', 'Të skaduara', 'sk')}${nr('07', 'Së shpejti', 'af')}${nr('24', 'Në rregull', 'ok')}</div>
<div class="tb"><h2>Skadojnë së pari</h2>${P.slice(0, 11).map(p => `<div class="rs">${fl(p.dt.slice(0, 5), 5)}${fl(p.fl, 13)}${fl(gj(p), 7, p.g, 1)}</div>`).join('')}</div>${shk('ballina')}</div>`,
  b: `<div class="tel b"><header class="sh">${sb()}<div class="kr"><h1>Afatet</h1></div><div class="ve"><button type="button" class="k">${ik('kamera', 23, 2.200)}Fotografo fletën</button><button type="button" aria-label="Shto">${ik('shto', 24, 2.500)}</button><button type="button" aria-label="Importo">${ik('importo', 23, 2.200)}</button><button type="button" aria-label="Eksporto">${ik('eksporto', 23, 2.200)}</button></div></header>
<div class="kk">${ik('kerko', 20, 2.200)}<span class="n1">Kërko emër, barkod ose furnizues</span><button type="button" aria-label="Filtro">${ik('filter', 22, 2.200)}</button></div>
<div class="ls rr">${P.slice(0, 8).map(p => `<section><div class="l1">${fl(p.fl, 13)}${fl(gj(p), 7, 'st ' + p.g, 1)}</div><div class="l2"><span>${p.f}, <b>${p.s} copë</b>, ${p.dt}</span>${p.d < 0 ? `<button type="button">${ik('ok', 17, 2.800)}U hoq nga rafti</button>` : ''}</div></section>`).join('')}</div>${shk('afatet')}</div>`,
  pc: `<div class="pc"><header class="sh">${logo(36)}<nav>${nav('ballina', (k, t) => `<span>${ip(k, 28)}</span>${t}` + (k === 'afatet' ? '<b class="nr">10</b>' : ''))}</nav><div class="ora">${fl('12:42', 5)}</div></header>
<div class="pt"><div class="hh"><span>Data</span><span>Produkti</span><span>Furnizuesi</span><span>Copë</span><span>Skadon</span></div>${P.slice(0, 11).map(p => `<div class="rp">${fl(p.dt, 10)}${fl(p.fl, 16)}${fl(p.f.toUpperCase(), 9)}${fl(p.s, 3, '', 1)}${fl(p.d < 0 ? (p.d === -1 ? 'DJE' : 'SKADOI') : p.d + ' DITË', 10, p.g, 1)}</div>`).join('')}</div>
<div class="pos"><div class="nmr">${nr('03', 'Të skaduara', 'sk')}${nr('07', 'Skadojnë së shpejti', 'af')}${nr('24', 'Në rregull', 'ok')}</div><div class="mj"><b>Afatet në 6 muajt e ardhshëm</b><div>${MUAJT.map(([m, n]) => `<span>${fl(n, 1)}${m}</span>`).join('')}</div></div></div></div>`
};
