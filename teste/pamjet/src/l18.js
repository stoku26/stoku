const { P, MUAJT, KOL, ik, logo, sb, nav } = require('./baza.js');
// Sa më urgjent, aq më e trashë dhe më e madhe shkronja
const pesha = d => Math.round(Math.max(260, 900 - Math.max(0, d + 1) * 20)), masa = (d, a, b) => (d < 0 ? a : Math.max(b, a - 2 - d * (a - b) / 24)).toFixed(1);
const dd = p => p.d < 0 ? '−' + -p.d : p.d;
const rr = (p, a = 27, b = 20, dt = 0) => `<div class="r ${p.g}" style="font-size:${masa(p.d, a, b)}px;font-variation-settings:'wght' ${pesha(p.d)},'wdth' ${p.d < 0 ? 84 : 84 - Math.min(9, p.d / 3)}"><div class="x"><span class="n1">${p.es}</span><small>${p.f}, ${p.s} copë${dt ? ', ' + p.dt : ''}</small></div><b>${dd(p)}</b></div>`;
const shk = on => `<nav class="nv">${nav(on, (k, t) => `${t}` + (k === 'afatet' ? '<sup>10</sup>' : ''))}</nav>`;
const w = (g, d, t, k = '') => `<span class="${k}" style="font-variation-settings:'wght' ${g},'wdth' ${d}">${t}</span>`;

module.exports = {
  n: 18, emri: 'Vetëm shkronja', fjalia: 'Pa kuti, pa vija, pa ikona: sa më urgjent, aq më e madhe dhe më e zezë shkronja.',
  fonte: [{ f: 'Mona Sans', src: '_fontsource-variable_mona-sans/package/files/mona-sans-latin-standard-normal.woff2', w: '200 900', s: '75% 125%' }],
  css: `
:host{--bg:#ffc4d3;--ink:#4b0716;--zb:#7c2d41;--sk:#d3001f}
:host([m=e]){--bg:#2c0610;--ink:#ffc4d3;--zb:#d08a9c;--sk:#ff6154}
.tel,.pc{font-variant-numeric:lining-nums;font-family:'Mona Sans';font-weight:500;background:var(--bg);color:var(--ink);--logo:var(--ink);--pika:var(--sk)}
.kr{display:flex;align-items:center;justify-content:space-between;padding:4px 10px 0 20px;height:56px}.kr button{height:44px;padding:0 10px;font-size:17px;font-weight:600}
.he{line-height:.84;letter-spacing:-.045em}.he span{display:block;white-space:nowrap}.he .k{color:var(--sk)}.he i{font-style:normal;letter-spacing:-.07em}
.tel .he{padding:12px 20px 0 17px}
.li{position:absolute;left:0;right:0;bottom:0;padding:0 20px 84px}.r{display:flex;align-items:flex-start;gap:12px;line-height:1.08;letter-spacing:-.025em;padding:5px 0 4.500px}.x{flex:1;min-width:0}.x span{display:block;padding-bottom:.08em}.x small{display:block;font-size:15.500px;letter-spacing:0;color:var(--zb);font-variation-settings:'wght' 500,'wdth' 92;line-height:1.3}.r b{font-weight:inherit;min-width:48px;text-align:right}.r.sk>b,.r.sk .x span{color:var(--sk)}
.tel .nv{position:absolute;left:0;right:0;bottom:0;height:76px;background:var(--bg);display:flex;justify-content:space-between;padding:0 14px 14px}.nv button{position:relative;letter-spacing:-.02em;font-variation-settings:'wght' 480,'wdth' 78;white-space:nowrap}.tel .nv button{font-size:18px;padding:0 6px;min-height:48px}.nv .on{font-variation-settings:'wght' 900,'wdth' 84}.nv sup{font-size:.68em;font-variation-settings:'wght' 800,'wdth' 84;color:var(--sk);line-height:0;vertical-align:.52em;margin-left:1px}
/* Afatet */
.b .r{padding:7px 0 8px}.b h1{font-size:166px;letter-spacing:-.045em;line-height:.8;padding:12px 0 0 12px;font-variation-settings:'wght' 900,'wdth' 76;white-space:nowrap}.ve{padding:20px 20px 0;letter-spacing:-.03em}.ve button{white-space:nowrap}.ve .k{display:block;font-size:64px;line-height:1;color:var(--sk);font-variation-settings:'wght' 800,'wdth' 78;padding:4px 0 10px;letter-spacing:-.045em}.tre{display:flex;justify-content:space-between;font-size:26px}.tre button{height:46px;font-variation-settings:'wght' 620,'wdth' 80}
.kk{display:flex;justify-content:space-between;align-items:center;font-size:18px;color:var(--zb);height:48px;margin:0 20px;letter-spacing:-.015em}.kk button{color:var(--ink);height:48px;font-variation-settings:'wght' 750,'wdth' 84}
.hq{display:block;height:44px;font-size:20px;letter-spacing:-.02em;text-decoration:underline;text-decoration-thickness:2.500px;text-underline-offset:4px;font-variation-settings:'wght' 700,'wdth' 84;margin-top:-4px}
/* PC */
.pc .kr{padding:34px 50px 0 56px;height:auto}.pc .nv{display:flex;gap:30px;font-size:25px}.pc .nv button{height:48px;padding:0;font-size:25px;font-weight:500}.pc .kk{margin:0;font-size:22px;width:150px;justify-content:flex-end;height:48px}
.pc .he{position:absolute;left:46px;top:112px;width:870px}.mu{position:absolute;left:56px;bottom:36px;width:810px;letter-spacing:-.035em}.mu p{font-size:20px;letter-spacing:-.015em;color:var(--zb);margin-bottom:5px}.mu div{display:flex;justify-content:space-between;align-items:baseline;line-height:.9}
.pl{position:absolute;right:56px;top:122px;width:420px}.pl .r{padding:5px 0 7px}.pl .x small{font-size:17px}.pl .r b{min-width:70px}
`,
  a: `<div class="tel">${sb()}<div class="kr">${logo(28)}<button type="button">Përshtat</button></div>
<div class="he">${w(900, 75, '<i>3</i> kanë', 'k')}${w(900, 75, 'skaduar', 'k')}${w(640, 78, '7 së shpejti')}${w(300, 86, '24 në rregull')}</div>
<div class="li rr" style="top:466px">${P.slice(0, 7).map(p => rr(p)).join('')}</div>${shk('ballina')}</div><style>.tel .he span:nth-child(1){font-size:146px}.tel .he span:nth-child(2){font-size:116px;margin-top:-8px}.tel .he span:nth-child(3){font-size:60px;margin-top:13px}.tel .he span:nth-child(4){font-size:44px;margin-top:9px}</style>`,
  b: `<div class="tel b">${sb()}<h1>Afatet</h1><div class="ve"><button type="button" class="k">Fotografo fletën</button><div class="tre"><button type="button">Shto</button><button type="button">Importo</button><button type="button">Eksporto</button></div></div>
<div class="kk"><span>Kërko emër ose barkod</span><button type="button">Filtro</button></div>
<div class="li rr" style="top:388px">${P.slice(0, 8).map(p => rr(p, 27, 20, 1) + (p.d < 0 ? '<button type="button" class="hq">U hoq nga rafti</button>' : '')).join('')}</div>${shk('afatet')}</div>`,
  pc: `<div class="pc"><div class="kr">${logo(42)}${shk('ballina')}<div class="kk">Kërko kudo</div></div>
<div class="he">${w(900, 78, '<i>3</i> kanë', 'k')}${w(900, 78, 'skaduar', 'k')}${w(640, 80, '7 së shpejti')}${w(300, 88, '24 në rregull')}</div>
<div class="mu"><p>Afatet në 6 muajt e ardhshëm</p><div>${MUAJT.map(([m, n]) => `<span style="font-size:${30 + n * 2.6}px;font-variation-settings:'wght' ${260 + n * 78},'wdth' 80">${m} ${n}</span>`).join('')}</div></div>
<div class="pl">${P.slice(0, 10).map(p => rr(p, 41, 24)).join('')}</div></div><style>.pc .he span:nth-child(1){font-size:322px}.pc .he span:nth-child(2){font-size:258px;margin-top:-14px}.pc .he span:nth-child(3){font-size:96px;margin-top:20px}.pc .he span:nth-child(4){font-size:64px;margin-top:10px}</style>`
};
