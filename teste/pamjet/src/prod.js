// 12 produktet si vizatime (vektor). prod(k, h) jep svg me lartësi h; secili qëndron mbi vijën e poshtme të viewBox-it.
// v = vija (kontur) për pamjet me vija të trasha: stroke rreth formës kryesore
const V = {
  kos: [78, 74, c => `
    <path d="M8 20h62l-5 48a6 6 0 0 1-6 5H19a6 6 0 0 1-6-5z" fill="#f7fafc"/>
    <path d="M56 20h14l-5 48a6 6 0 0 1-6 5h-8z" fill="#d5dfe8"/>
    <path d="M9.800 34h58.400l-2.700 26H12.500z" fill="#1f7fd1"/><path d="M58 34h10.200l-2.700 26H56z" fill="#1766ad"/>
    <text x="38" y="53" text-anchor="middle" font-family="Gabarito,Onest" font-weight="800" font-size="17" fill="#fff">KOS</text>
    <rect x="3" y="9" width="72" height="12" rx="4" fill="#1f7fd1"/><rect x="3" y="9" width="72" height="4.500" rx="2.200" fill="#5cabea"/><path d="M10 9c8-5 50-5 58 0z" fill="#e9f0f6"/>`],
  qumesht: [56, 124, c => `
    <path d="M4 36h34v85a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="#f9fbfd"/><path d="M38 36h14v85a3 3 0 0 1-3 3H38z" fill="#cfdbe6"/>
    <path d="M4 36 13 14h30l9 22z" fill="#eaf1f7"/><path d="M38 36l-5-22h10l9 22z" fill="#bccbd9"/><path d="M12 4h32v11H12z" fill="#f9fbfd"/><path d="M34 4h10v11H34z" fill="#cfdbe6"/>
    <path d="M4 66c12-9 22 9 34 0v55a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="#2f8f4e"/><path d="M38 66c5-4 9-5 14-4v59a3 3 0 0 1-3 3H38z" fill="#236f3c"/>
    <circle cx="21" cy="20" r="5.500" fill="#2f8f4e"/><circle cx="21" cy="19" r="4" fill="#55b876"/>
    <text x="21" y="55" text-anchor="middle" font-family="Gabarito,Onest" font-weight="800" font-size="7.300" fill="#236f3c">QUMËSHT</text>
    <path d="M21 82c-5 7-7 10-7 14a7 7 0 0 0 14 0c0-4-2-7-7-14z" fill="#fff"/>`],
  djathe: [98, 62, c => `
    <path d="M3 34 62 5c17 1 30 12 33 29z" fill="#fff3c4"/><path d="M3 34h92v22a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5z" fill="#ffdf82"/><path d="M3 34h92v5H3z" fill="#ffe9a8"/>
    <ellipse cx="24" cy="49" rx="8" ry="6" fill="#eebc4a"/><ellipse cx="53" cy="45" rx="5" ry="3.800" fill="#eebc4a"/><ellipse cx="76" cy="51" rx="9" ry="6.500" fill="#eebc4a"/><ellipse cx="62" cy="20" rx="7" ry="3.600" fill="#f2cf77"/><ellipse cx="41" cy="26" rx="4" ry="2" fill="#f2cf77"/>`],
  buke: [112, 62, c => `
    <path d="M8 60C0 54 0 20 20 12 40 4 74 4 92 12c20 8 20 42 12 48-3 2-93 2-96 0z" fill="#8a5630"/><path d="M8 60c-3-2-5-9-5-17 12 6 94 6 106 0 0 8-2 15-5 17-3 2-93 2-96 0z" fill="#6e4222"/>
    <path d="M24 15c-3 8-4 15-2 22M46 9c-4 10-4 18-2 27M69 9c-3 10-3 18-1 27M90 14c-2 8-2 15 0 22" stroke="#c98f57" stroke-width="6.500" stroke-linecap="round" fill="none"/>
    <g fill="#f3dcae"><ellipse cx="34" cy="20" rx="2.600" ry="1.500" transform="rotate(30 34 20)"/><ellipse cx="57" cy="16" rx="2.600" ry="1.500"/><ellipse cx="80" cy="22" rx="2.600" ry="1.500" transform="rotate(-30 80 22)"/><ellipse cx="57" cy="32" rx="2.600" ry="1.500" transform="rotate(40 57 32)"/><ellipse cx="35" cy="38" rx="2.600" ry="1.500"/><ellipse cx="82" cy="39" rx="2.600" ry="1.500"/></g>`],
  pije: [40, 136, c => `
    <path d="M14 12h12v12c0 8 11 12 11 26v78a7 7 0 0 1-7 7H10a7 7 0 0 1-7-7V50c0-14 11-18 11-26z" fill="#4a1d12"/><path d="M29 30c4 5 8 9 8 20v78a7 7 0 0 1-7 7h-4c3 0 4-3 4-7V50c0-9-1-14-1-20z" fill="#2f110a"/>
    <path d="M3 62h34v36H3z" fill="#e01f26"/><path d="M30 62h7v36h-7z" fill="#b01219"/><path d="M3 84c10-12 20 6 34-8v6c-14 13-23-4-34 8z" fill="#fff"/>
    <rect x="11.500" y="2" width="17" height="11" rx="2.500" fill="#e01f26"/><path d="M11.500 5h17v2.500h-17z" fill="#ff6a5e"/><path d="M8 44c1-6 5-9 7-13" stroke="#8d4a36" stroke-width="3" stroke-linecap="round" fill="none"/>`],
  uje: [46, 148, c => `
    <path d="M17 12h12v12c0 9 14 12 14 28v88a7 7 0 0 1-7 7H10a7 7 0 0 1-7-7V52c0-16 14-19 14-28z" fill="#a9dcf7"/><path d="M33 30c5 5 10 10 10 22v88a7 7 0 0 1-7 7h-4c3 0 4-3 4-7V52c0-10-3-16-3-22z" fill="#7cc1e8"/>
    <path d="M3 112h40M3 122h40M3 132h40" stroke="#7cc1e8" stroke-width="2.500"/><path d="M3 64h40v36H3z" fill="#0f62b8"/><path d="M36 64h7v36h-7z" fill="#0b4c90"/><path d="m8 93 9-16 6 9 4-5 9 12z" fill="#fff"/><circle cx="31" cy="73" r="3" fill="#ffd34d"/>
    <rect x="14.500" y="2" width="17" height="11" rx="2.500" fill="#0f62b8"/><path d="M14.500 5h17v2.500h-17z" fill="#5aa1e8"/><path d="M8 52c1-7 6-11 9-15" stroke="#e4f5fe" stroke-width="3.500" stroke-linecap="round" fill="none"/>`],
  leng: [54, 118, c => `
    <path d="M3 14h36v101a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z" fill="#ff9a1f"/><path d="M39 14h12v101a3 3 0 0 1-3 3h-9z" fill="#dd7405"/><path d="M3 14 9 5h36l6 9z" fill="#ffc166"/><path d="M39 14 36 5h9l6 9z" fill="#e88d22"/>
    <rect x="16" y="0" width="13" height="8" rx="2" fill="#2e9e4f"/><circle cx="21" cy="76" r="16" fill="#fff6df"/><circle cx="21" cy="76" r="13.500" fill="#ffb02e"/><path d="M21 62.500v27M7.500 76h27M11.500 66.500l19 19M30.500 66.500l-19 19" stroke="#fff6df" stroke-width="1.800"/><circle cx="21" cy="76" r="2.400" fill="#fff6df"/>
    <path d="M27 60c2-7 8-8 11-7 0 5-4 9-11 7z" fill="#2e9e4f"/><text x="21" y="41" text-anchor="middle" font-family="Gabarito,Onest" font-weight="800" font-size="13.500" fill="#fff">LËNG</text>`],
  miell: [68, 102, c => `
    <path d="M6 16h56c-2 26-2 54 2 82a3 3 0 0 1-3 4H7a3 3 0 0 1-3-4c4-28 4-56 2-82z" fill="#f4e7cf"/><path d="M50 16h12c-2 26-2 54 2 82a3 3 0 0 1-3 4H50c3-26 3-58 0-86z" fill="#dcc8a2"/>
    <path d="M6 4h56v12H6z" fill="#e6d4b1"/><path d="M6 9h56" stroke="#c7ad7c" stroke-width="1.600" stroke-dasharray="4 3"/>
    <path d="M5.500 42h57v34H5z" fill="#c9381f"/><path d="M51 42h11.500l.500 34H51z" fill="#a52b15"/><text x="28" y="65" text-anchor="middle" font-family="Gabarito,Onest" font-weight="800" font-size="14.500" fill="#fff">MIELL</text>
    <path d="M28 38V22M28 27c-4 0-6-2-6-5 4 0 6 2 6 5zm0 0c4 0 6-2 6-5-4 0-6 2-6 5zm0 7c-4 0-6-2-6-5 4 0 6 2 6 5zm0 0c4 0 6-2 6-5-4 0-6 2-6 5z" stroke="#b98a35" stroke-width="1.800" fill="#e3b04c" stroke-linejoin="round"/>`],
  sallam: [116, 46, c => `
    <path d="M20 6h62c11 0 17 8 17 17s-6 17-17 17H20C9 40 4 32 4 23S9 6 20 6z" fill="#b5342f"/><path d="M4 23c0 9 5 17 16 17h62c11 0 17-8 17-17 0 5-6 8-17 8H20C9 31 4 28 4 23z" fill="#8c201f"/>
    <path d="M38 6h30v34H38z" fill="#fff2dc"/><path d="M38 31h30v9H38z" fill="#e7d2ad"/><path d="M43 15h20M43 21h14" stroke="#b5342f" stroke-width="3" stroke-linecap="round"/>
    <circle cx="95" cy="23" r="17" fill="#8c201f"/><circle cx="95" cy="23" r="14.500" fill="#e0675d"/><g fill="#ffe3d6"><circle cx="89" cy="17" r="2.600"/><circle cx="99" cy="15" r="2"/><circle cx="102" cy="25" r="2.800"/><circle cx="92" cy="30" r="2.400"/><circle cx="95" cy="22" r="1.700"/><circle cx="86" cy="25" r="1.600"/></g><path d="M4 23 0 18v10z" fill="#d9b27a"/>`],
  jogurt: [52, 62, c => `
    <path d="M6 14h40l-5 44a4 4 0 0 1-4 4H15a4 4 0 0 1-4-4z" fill="#ff8fab"/><path d="M36 14h10l-5 44a4 4 0 0 1-4 4h-5z" fill="#e66486"/><path d="M8 30h36l-2.600 20H10.600z" fill="#fff"/><path d="M37 30h7l-2.600 20H35z" fill="#f2d9e0"/>
    <path d="M25 34c6-3 10 1 9 5s-5 8-9 9c-4-1-8-5-9-9s3-8 9-5z" fill="#e3264a"/><path d="M19 34c3-3 9-3 12 0-3 2-9 2-12 0z" fill="#3aa457"/><g fill="#ffd9a0"><circle cx="21" cy="40" r=".9"/><circle cx="25" cy="43" r=".9"/><circle cx="29" cy="40" r=".9"/></g>
    <path d="M3 10h46l-2 5H5z" fill="#cfd8e0"/><path d="M3 10c4-5 42-5 46 0z" fill="#eef2f6"/><path d="m47 10 5-4-1 6z" fill="#cfd8e0"/>`],
  birre: [38, 130, c => `
    <path d="M14 8h10v28c0 9 11 12 11 26v61a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6V62c0-14 11-17 11-26z" fill="#2f6b34"/><path d="M26 42c5 5 9 10 9 20v61a6 6 0 0 1-6 6h-4c3 0 4-2 4-6V62c0-9-3-15-3-20z" fill="#1f4d25"/>
    <path d="M3 70h32v36H3z" fill="#f6e7b5"/><path d="M28 70h7v36h-7z" fill="#d9c481"/><path d="M19 75a11 11 0 1 1 0 26 11 11 0 1 1 0-26z" fill="#c8962a"/><path d="m19 79 2.700 5.600 6.100.8-4.500 4.200 1.100 6.100-5.400-3-5.400 3 1.100-6.100-4.500-4.200 6.100-.8z" fill="#fff8df"/>
    <path d="M14 24h10v10H14z" fill="#f6e7b5"/><path d="M12 2h14l1.500 7h-17z" fill="#c8962a"/><path d="M8 62c1-7 5-10 8-14" stroke="#6fa873" stroke-width="3" stroke-linecap="round" fill="none"/>`],
  cokollate: [108, 50, c => `
    <path d="M34 4h66a5 5 0 0 1 5 5v36a5 5 0 0 1-5 5H34z" fill="#6b3a1e"/><path d="M50 4v46M67 4v46M84 4v46M34 27h71" stroke="#4a2410" stroke-width="2.600"/><path d="M34 4h66a5 5 0 0 1 5 5v3H34z" fill="#8b5130"/>
    <path d="M3 6a4 4 0 0 1 4-4h49l-5 7 6 7-6 8 6 8-6 8 5 8-1 2H7a4 4 0 0 1-4-4z" fill="#7a4fc4"/><path d="M3 38h50l2 8 1 2-1 2H7a4 4 0 0 1-4-4z" fill="#5d37a3"/><path d="m56 2 6 7-5 7 6 8-6 8 6 8-6 10h-1l-5-8 6-8-6-8 6-8-6-7 5-7z" fill="#dfe4ea"/>
    <path d="M12 20c6-7 10 6 16-1s9 4 15-2" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/>`]
};
const prod = (k, h, t = '') => { const [w, H, f] = V[k]; return `<svg class="prod" width="${(w * h / H).toFixed(1)}" height="${h}" viewBox="0 0 ${w} ${H}" aria-hidden="true" ${t}>${f()}</svg>`; };
// Në shkallë reale (px për njësi)
const prodS = (k, s, t = '') => prod(k, V[k][1] * s, t);
module.exports = { prod, prodS, V };
