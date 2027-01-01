const { P, MUAJT, FURN, KOL, AKT, ik, logo, sb, nav, barkod } = require('./baza.js');
const NGJ = { Vita: ['#cfe3ff', '#0b3a82'], Sharri: ['#ffe2b8', '#7a4300'], Elkos: ['#ffd3cc', '#8a1c0c'], Rugove: ['#c9f0ee', '#0a5550'], Frutex: ['#ffe9a6', '#6b4e00'], Pik: ['#f3d2e6', '#7c1d55'], Bylmeti: ['#ddd6ff', '#3b2a8f'], Peja: ['#d9e7c4', '#2f4d0e'], Milka: ['#e5d4f7', '#55249a'] };
const av = (f, m) => `<span class="av" style="width:${m}px;height:${m}px;background:${NGJ[f][0]};color:${NGJ[f][1]};font-size:${m * .42}px">${f[0]}</span>`;
const cip = `<svg width="44" height="33" viewBox="0 0 44 33" aria-hidden="true"><rect x=".8" y=".8" width="42.400" height="31.400" rx="6" fill="#f3d98b" stroke="#a98432" stroke-width="1.400"/><path d="M1 11h13v11H1M43 11H30v11h13M14 1v31M30 1v31M14 16.500h16" stroke="#a98432" stroke-width="1.400" fill="none"/></svg>`;
const val = `<svg width="20" height="24" viewBox="0 0 20 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" aria-hidden="true"><path d="M3 7.500a9 9 0 0 1 0 9M8 4.500a15 15 0 0 1 0 15M13 1.800a21 21 0 0 1 0 20.400"/></svg>`;
const karta = (k, b) => `<div class="kt ${k}">${b}</div>`;
const rafte = `<div class="st">${karta('k3', `<div class="kh"><b>Grupi</b><span>4 kolegë</span></div>`)}${karta('k2', `<div class="kh"><b>Malli</b><span>90 produkte</span></div>`)}${karta('k1', `<div class="kh">${logo(25)}${val}</div><div class="kc">${cip}<div class="kn"><strong>3</strong><span>të skaduara</span></div></div><div class="kf"><span>7 skadojnë së shpejti</span><span>I pari 04/01</span></div>`)}</div>`;
const ditt = d => d < 0 ? `${d}`.replace('-', '−') : d;
const rr = (p, big) => `<div class="t">${av(p.f, big ? 48 : 46)}<div class="tx"><b class="n1">${p.es}</b><small>${p.f}, ${p.s} copë</small></div><div class="td ${p.g}"><b>${p.d < 0 ? 'Skadoi' : p.d + ' ditë'}</b><small>${p.d < 0 ? (p.d === -1 ? 'dje' : 'para ' + -p.d + ' ditësh') : p.dd + ' ' + p.mm}</small></div></div>`;
const shirit = on => `<nav class="nv">${nav(on, (k, t) => ik(k, 23, 2) + `<em>${t}</em>` + (k === 'afatet' ? '<b class="nr">10</b>' : ''))}</nav>`;
const shtyllat = h => `<div class="sh" style="height:${h}px">${MUAJT.map(([m, n], i) => `<div><b>${n}</b><i style="height:${Math.max(4, n / 8 * (h - 54))}px" class="${i ? '' : 'p'}"></i><span>${m}</span></div>`).join('')}</div>`;

module.exports = {
  n: 2, emri: 'Banka', fjalia: 'Si aplikacionet e bankave: kartela njëra mbi tjetrën, afatet si pagesa.',
  fonte: [{ f: 'Schibsted Grotesk', src: '_fontsource-variable_schibsted-grotesk/package/files/schibsted-grotesk-latin-wght-normal.woff2', w: '400 900' }],
  css: `
:host{--bg:#fff;--ink:#14270b;--zb:#5d6b54;--lim:#9fe870;--pyll:#163300;--sag:#edf3e6;--vije:#e6ebe0;--kuq:#b3200f;--por:#8a5200;--k3:#cfdcc0;--k3t:#14270b;--nvb:#163300;--nvt:#c4d6b2}
:host([m=e]){--bg:#0e130b;--ink:#eef5e7;--zb:#9caa91;--sag:#1d2618;--vije:#222b1c;--kuq:#ff9483;--por:#ffc46b;--pyll:#254b08;--k3:#3a4632;--k3t:#eef5e7;--nvb:#202b19;--nvt:#aebba2}
.tel,.pc{font-family:'Schibsted Grotesk';background:var(--bg);color:var(--ink);--logo:var(--ink);--pika:#3fae1e;font-variant-numeric:lining-nums}
.kr{display:flex;align-items:center;gap:6px;padding:10px 14px 0 20px;height:58px}.kr h1{font-size:26px;font-weight:900;letter-spacing:-.03em;flex:1}.kr button{width:44px;height:44px;border-radius:50%;display:grid;place-items:center}
.st{position:relative}.kt{border-radius:22px;padding:16px 20px}.kh{display:flex;justify-content:space-between;align-items:center;font-size:18px;font-weight:800}.kh span{font-weight:600;font-size:16px}
.k1{background:var(--lim);color:#163300;--logo:#163300;--pika:#163300}.k2{background:var(--pyll);color:#d7f7c0}.k3{background:var(--k3);color:var(--k3t)}
.kc{display:flex;align-items:flex-end;justify-content:space-between}.kn{display:flex;align-items:baseline;gap:10px}.kn strong{font-weight:900;letter-spacing:-.05em;line-height:.8}.kn span{font-weight:800}.kf{display:flex;justify-content:space-between;font-weight:700}
.tel .st{height:336px;margin:10px 20px 0}.tel .kt{position:absolute;left:0;right:0}.tel .k3{top:0;height:120px}.tel .k2{top:56px;height:140px}.tel .k1{top:112px;height:224px;box-shadow:0 -6px 18px rgba(10,30,0,.18)}
.tel .kc{margin-top:28px}.tel .kn strong{font-size:96px}.tel .kn span{font-size:20px}.tel .kf{margin-top:26px;font-size:15px}
.tel h2{font-size:22px;font-weight:900;letter-spacing:-.02em}
.sq{position:absolute;left:0;right:0;bottom:0;padding:22px 20px 108px}
.t{display:flex;align-items:center;gap:13px;padding:10px 0}.av{border-radius:50%;display:grid;place-items:center;font-weight:800;flex:none}.tx{flex:1;min-width:0}.t b{font-size:16.500px;font-weight:700;display:block;letter-spacing:-.01em}.t small{font-size:14px;color:var(--zb);display:block;margin-top:1px}.td{text-align:right;white-space:nowrap}.td.sk b{color:var(--kuq)}.td.af b{color:var(--por)}
.nv{position:absolute;left:14px;right:14px;bottom:16px;height:70px;border-radius:35px;background:var(--nvb);color:var(--nvt);display:flex;padding:6px;isolation:auto}.ul{position:absolute;left:0;right:0;bottom:0;height:118px;background:linear-gradient(transparent,var(--bg) 45%);pointer-events:none}.nv button{flex:1;border-radius:29px;display:grid;justify-items:center;align-content:center;gap:3px;position:relative;font-weight:600}.nv em{font-style:normal;font-size:11.500px}.nv .on{background:var(--lim);color:#163300;font-weight:800}
.nr{position:absolute;top:5px;left:50%;margin-left:7px;background:#e23a22;color:#fff;font-size:11px;font-weight:800;min-width:18px;height:18px;border-radius:9px;display:grid;place-items:center;padding:0 5px}
/* Afatet */
.vp{display:grid;grid-template-columns:repeat(4,1fr);padding:10px 12px 0}.vp button{display:grid;justify-items:center;gap:8px;font-size:14px;font-weight:700}.vp i{width:60px;height:60px;border-radius:50%;background:var(--sag);display:grid;place-items:center}.vp button:first-child i{background:var(--lim);color:#163300}
.kk{margin:20px 20px 0;height:50px;border-radius:25px;background:var(--sag);display:flex;align-items:center;gap:10px;padding:0 6px 0 17px;color:var(--zb);font-size:14.500px}.kk span{flex:1}.kk button{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;color:var(--ink)}
.ls{position:absolute;inset:278px 0 0;padding:0 20px 110px}.ls h2{padding:10px 0 4px;display:flex;justify-content:space-between;align-items:baseline}.ls h2 span{font-size:15px;color:var(--zb);font-weight:700;letter-spacing:0}
.hq{margin:0 0 8px 59px;height:36px;border-radius:18px;background:var(--sag);font-size:14px;font-weight:700;padding:0 15px;display:flex;align-items:center;gap:7px}
/* PC */
.pc{display:grid;grid-template-columns:112px 1fr;background:var(--bg)}.rl{background:var(--nvb);color:var(--nvt);display:flex;flex-direction:column;align-items:center;gap:8px;padding:34px 0;--logo:#fff;--pika:var(--lim)}.rl nav{display:grid;gap:8px;margin-top:38px;width:100%;padding:0 10px}.rl button{height:72px;border-radius:20px;display:grid;justify-items:center;align-content:center;gap:5px;font-size:13px;font-weight:600;position:relative}.rl .on{background:var(--lim);color:#163300;font-weight:800}.rl .nr{top:8px;margin-left:8px}
.mb{padding:34px 48px 0;display:grid;grid-template-columns:428px 1fr 268px;grid-template-rows:auto 1fr;column-gap:52px}.hd{grid-column:1/4;display:flex;align-items:center;margin-bottom:26px}.hd h1{font-size:46px;font-weight:900;letter-spacing:-.04em;flex:1}.hd .kk{margin:0;width:290px}
.pc .st{height:auto}.pc .kt{border-radius:26px;padding:20px 24px}.pc .k3{height:96px}.pc .k2{height:110px;margin-top:-34px}.pc .k1{height:262px;margin-top:-46px;position:relative;box-shadow:0 -6px 20px rgba(10,30,0,.16)}.pc .kh{font-size:20px}.pc .kc{margin-top:34px}.pc .kn strong{font-size:124px}.pc .kn span{font-size:23px}.pc .kf{margin-top:32px;font-size:17px}
.pc h2{font-size:24px;font-weight:900;letter-spacing:-.025em}
.sh{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;margin-top:12px}.sh div{flex:1;display:grid;justify-items:center;gap:7px;font-size:15px;font-weight:600;color:var(--zb)}.sh b{color:var(--ink);font-weight:800}.sh i{width:100%;border-radius:10px;background:var(--sag)}:host([m=c]) .sh i{background:#d5e6c5}.sh i.p{background:var(--lim)!important}
.pc .t{padding:9.500px 0;border-bottom:1px solid var(--vije)}.pc .t:last-child{border:0}.pc .t b{font-size:18px}.pc .t small{font-size:15px}
.fu{padding:12px 0;font-size:17px;font-weight:700}.fu div{display:flex;justify-content:space-between;margin-bottom:8px}.fu i{display:block;height:10px;border-radius:5px;background:var(--sag)}.fu i i{background:var(--lim)}
.ak{font-size:16px;line-height:1.35;padding:6px 0;color:var(--zb);font-weight:500}.gp{display:flex;align-items:center;gap:12px;padding:9px 0;font-size:17px;font-weight:700}.gp span:last-child{margin-left:auto;font-weight:500;color:var(--zb);font-size:15px}
`,
  a: `<div class="tel">${sb()}<div class="kr"><h1>Mirëdita, agim</h1><button type="button" aria-label="Kërko">${ik('kerko', 23, 2.200)}</button><button type="button" aria-label="Përshtat">${ik('pershtat', 23, 2.200)}</button></div>${rafte}
<div class="sq rr"><h2>Skadojnë së pari</h2>${[P[0], P[1], P[2], P[3], P[4]].map(p => rr(p)).join('')}</div><i class="ul"></i>${shirit('ballina')}</div>`.replace('class="sq rr"', 'class="sq rr" style="top:458px"'),
  b: `<div class="tel">${sb()}<div class="kr"><h1 style="font-size:36px">Afatet</h1></div><div class="vp">${[['kamera', 'Fotografo'], ['shto', 'Shto'], ['importo', 'Importo'], ['eksporto', 'Eksporto']].map(([k, t]) => `<button type="button"><i>${ik(k, 25, 2.100)}</i>${t}</button>`).join('')}</div>
<div class="kk">${ik('kerko', 20, 2.200)}<span class="n1">Kërko emër, barkod ose furnizues</span><button type="button" aria-label="Filtro">${ik('filter', 22, 2.200)}</button></div>
<div class="ls rr"><h2>Kanë skaduar<span>3</span></h2>${P.slice(0, 2).map(p => rr(p) + `<button type="button" class="hq">${ik('ok', 17, 2.600)}U hoq nga rafti</button>`).join('')}<h2>Janar<span>7</span></h2>${P.slice(3, 9).map(p => rr(p)).join('')}</div><i class="ul"></i>${shirit('afatet')}</div>`,
  pc: `<div class="pc"><aside class="rl">${logo(23)}<nav>${nav('ballina', (k, t) => ik(k, 25, 2) + t + (k === 'afatet' ? '<b class="nr">10</b>' : ''))}</nav></aside>
<div class="mb"><div class="hd"><h1>Mirëdita, agim</h1><div class="kk">${ik('kerko', 20, 2.200)}<span>Kërko kudo</span></div></div>
<section>${rafte}<h2 style="margin-top:28px">Afatet në 6 muajt e ardhshëm</h2>${shtyllat(262)}</section>
<section><h2>Skadojnë së pari</h2>${P.slice(0, 10).map(p => rr(p, 1)).join('')}</section>
<section><h2>Furnizuesit</h2>${FURN.map(([f, n]) => `<div class="fu"><div>${f}<span>${n}</span></div><i><i style="width:${n / 3 * 100}%"></i></i></div>`).join('')}<h2 style="margin:30px 0 6px">Grupi</h2>${KOL.map(([k, t], i) => `<div class="gp"><span class="av" style="width:40px;height:40px;background:var(--sag);font-size:16px">${k[0]}</span>${k}<span>${t}</span></div>`).join('')}<h2 style="margin:26px 0 8px">Aktiviteti i fundit</h2>${AKT.slice(0, 2).map(t => `<p class="ak">${t}</p>`).join('')}</section></div></div>`
};
