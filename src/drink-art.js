// Illustrated glass used while the café has no product photos.
// Swap for a real cut-out photo by adding "img" to a featured item in menu.json.

const GLASS = 'M38 20 L162 20 L150 282 Q149 292 139 292 L61 292 Q51 292 50 282 Z';
const ICE = [[60, 44, -8], [102, 36, 6], [128, 58, -4], [78, 74, 10]];

function iceCubes() {
  return ICE.map(([x, y, r]) =>
    `<rect x="${x}" y="${y}" width="30" height="28" rx="6" transform="rotate(${r} ${x + 15} ${y + 14})"
      fill="rgba(255,255,255,.42)" stroke="rgba(255,255,255,.8)" stroke-width="1.5"/>`).join('');
}

function liquid([top, middle, bottom]) {
  return `<linearGradient id="lp-liquid" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${top}"/><stop offset=".42" stop-color="${top}"/>
      <stop offset=".58" stop-color="${middle}"/><stop offset="1" stop-color="${bottom}"/>
    </linearGradient>`;
}

export function drinkSVG(layers, label) {
  return `<svg viewBox="0 0 200 300" role="img" aria-label="${label}">
    <defs>${liquid(layers)}<clipPath id="lp-glass-clip"><path d="${GLASS}"/></clipPath>
      <linearGradient id="lp-shine" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/>
      <stop offset=".3" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
    <g clip-path="url(#lp-glass-clip)"><rect x="0" y="34" width="200" height="270" fill="url(#lp-liquid)"/>${iceCubes()}
      <rect x="0" y="0" width="200" height="300" fill="url(#lp-shine)"/></g>
    <path d="${GLASS}" fill="none" stroke="rgba(255,255,255,.95)" stroke-width="3"/>
    <path d="${GLASS}" fill="none" stroke="rgba(31,29,24,.18)" stroke-width="1"/>
  </svg>`;
}
