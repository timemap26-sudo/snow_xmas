// Small hand-drawn SVGs: icons, mittens and gesture pictures.
const s = (b, v = '0 0 48 48') => `<svg viewBox="${v}" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">${b}</svg>`;
export const I = {
  cam: s('<rect x="4" y="13" width="40" height="27" rx="8" fill="#fff"/><path d="M16 13l3-5h10l3 5" fill="#fff"/><circle cx="24" cy="26.500" r="9" fill="#c9323f"/><circle cx="24" cy="26.500" r="4.500" fill="#fff"/>'),
  finger: s('<path d="M19 26V10a4 4 0 018 0v11l9 2.500a5 5 0 013.500 5.500L38 38a6 6 0 01-6 5H23a7 7 0 01-5.500-2.700L10 30.500a3.600 3.600 0 015.500-4.600z" fill="#e98089" stroke="#8f1f2c" stroke-width="2.500"/><path d="M13 12a11 11 0 0110-9M33 12a11 11 0 00-3-6" stroke="#2c7f5a" stroke-width="3"/>'),
  home: s('<path d="M6 24L24 8l18 16" stroke="#c9323f" stroke-width="5"/><path d="M11 23v17h26V23L24 12z" fill="#e6b27a"/><rect x="20" y="28" width="8" height="12" rx="2" fill="#2c7f5a"/>'),
  music: s('<path d="M18 35V11l20-4v24" stroke="#4b2a2c" stroke-width="4"/><ellipse cx="13" cy="36" rx="6.500" ry="5" fill="#c9323f"/><ellipse cx="33" cy="32" rx="6.500" ry="5" fill="#2c7f5a"/>'),
  mute: s('<g opacity=".4"><path d="M18 35V11l20-4v24" stroke="#4b2a2c" stroke-width="4"/><ellipse cx="13" cy="36" rx="6.500" ry="5" fill="#4b2a2c"/><ellipse cx="33" cy="32" rx="6.500" ry="5" fill="#4b2a2c"/></g><path d="M8 8l32 32" stroke="#c9323f" stroke-width="5"/>'),
  p1: s('<circle cx="24" cy="16" r="9" fill="currentColor"/><path d="M8 43c0-10 7-16 16-16s16 6 16 16z" fill="currentColor"/>'),
  p2: s('<circle cx="16" cy="17" r="7.500" fill="currentColor"/><path d="M3 42c0-9 5-14 13-14s13 5 13 14z" fill="currentColor"/><circle cx="34" cy="17" r="7.500" fill="currentColor"/><path d="M32 42c0-6-1.500-10-4-13 1.600-.7 3.700-1 6-1 7 0 11 5 11 14z" fill="currentColor"/>'),
  star: y => `<svg viewBox="0 0 60 60" class="${y ? 'y' : ''}"><path d="M30 5l7.600 15.800 17.400 2.300-12.700 12 3.200 17.200L30 43.900 14.500 52.300l3.200-17.200L5 23.100l17.400-2.300z" fill="${y ? '#f4bd4f' : '#eadfc9'}" stroke="${y ? '#b77a1e' : '#d5c5a5'}" stroke-width="3" stroke-linejoin="round"/></svg>`,
  stamp: '<svg class="stamp" viewBox="0 0 60 60"><path d="M30 3l6 6 8-3 3 8 8 3-3 8 6 5-6 6 3 8-8 3-3 8-8-3-6 6-6-6-8 3-3-8-8-3 3-8-6-6 6-5-3-8 8-3 3-8 8 3z" fill="#f4bd4f" stroke="#fff" stroke-width="3"/><path d="M19 31l8 8 15-17" fill="none" stroke="#8f1f2c" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};
const cols = [['#d63a45', '#a3202f'], ['#35a06c', '#1f6f49']];
export function mitten(p) {
  const [a, b] = cols[p], cuff = `<rect x="22" y="70" width="52" height="19" rx="9.500" fill="#fffaf0" stroke="${b}" stroke-width="3"/>`, flake = (x, y) => `<g stroke="#fffaf0" stroke-width="3.400">${[0, 60, 120].map(d => `<path d="M${x} ${y - 10}V${y + 10}" transform="rotate(${d} ${x} ${y})"/>`).join('')}</g>`;
  return `<svg viewBox="0 0 96 96" class="open" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M26 74V32C26 14 38 5 49 5s22 9 22 27v10c3-5 9-9 14-6s4 9 1 14L71 74z" fill="${a}" stroke="${b}" stroke-width="3.500"/>${flake(48, 40)}${cuff}</svg><svg viewBox="0 0 96 96" class="fist" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M22 74V46c0-14 10-22 26-22s27 8 27 24-4 20-6 26z" fill="${a}" stroke="${b}" stroke-width="3.500"/><path d="M74 52c-8-7-20-6-26 0" stroke="${b}" stroke-width="4"/>${flake(40, 50)}${cuff}</svg>`;
}
// little person for gesture cards: arms given as [elbow, hand]
const man = (l, r, x = '', lean = 0) => s(`<g transform="rotate(${lean} 50 80)"><path d="M50 53v24M50 77l-9 17M50 77l9 17" stroke="#4b2a2c" stroke-width="8"/><path d="M50 50L${l.join('L')}M50 50L${r.join('L')}" stroke="#c9323f" stroke-width="8"/><path d="M42 52h16v24H42z" fill="#c9323f" stroke="#c9323f" stroke-width="6"/><circle cx="50" cy="32" r="13" fill="#f8d3b3" stroke="#4b2a2c" stroke-width="3"/><path d="M37 29c2-15 24-15 26 0z" fill="#2c7f5a" stroke="#1a5a3e" stroke-width="2"/><circle cx="50" cy="15" r="4.500" fill="#fff"/></g>${x}`, '0 0 100 100');
const arrow = 'stroke="#f4a93a" stroke-width="5"';
export const POSE = { up: man(['31 40', '29 17'], ['69 40', '71 17']), wing: man(['30 50', '11 48'], ['70 50', '89 48']), one: man(['36 64', '27 74'], ['68 40', '72 16']), heart: man(['27 34', '44 9'], ['73 34', '56 9'], '<path d="M50 11c-3-6-11-3-8 3 1.500 3 5 5 8 7 3-2 6.500-4 8-7 3-6-5-9-8-3z" fill="#ff7f8c"/>') };
const hand = (x, y, k = 1, fist) => `<svg x="${x}" y="${y}" width="${44 * k}" height="${44 * k}" viewBox="0 0 96 96">${mitten(0).split('</svg>')[fist ? 1 : 0].replace(/<svg[^>]*>/, '')}</svg>`;
export const G = {
  wave: s(`${hand(28, 28)}<path d="M20 70q-10-20 0-40M80 70q10-20 0-40" ${arrow}/><path d="M14 36l6-7 7 6M86 36l-6-7-7 6" ${arrow}/>`, '0 0 100 100'),
  grab: s(`${hand(8, 26, .95)}${hand(50, 30, .95, 1)}<path d="M44 20h14m-5-6l7 6-7 6" ${arrow}/>`, '0 0 100 100'),
  drop: s(`${hand(8, 30, .95, 1)}<path d="M54 50h18m-6-7l7 7-7 7" ${arrow}/><path d="M80 24l4 9 9 1-7 6 2 10-8-5-8 5 2-10-7-6 9-1z" fill="#f4bd4f"/>`, '0 0 100 100'),
  throw: s(`${hand(14, 42)}<circle cx="70" cy="28" r="13" fill="#fff" stroke="#a9b8e6" stroke-width="3"/><path d="M48 46l8-6M42 38l8-10" ${arrow}/>`, '0 0 100 100'),
  aim: s(`<circle cx="50" cy="48" r="28" stroke="#f4a93a" stroke-width="5" stroke-dasharray="9 8"/>${hand(28, 27)}`, '0 0 100 100'),
  block: s(`${hand(32, 38, 1.15)}<circle cx="28" cy="28" r="13" fill="#fff" stroke="#a9b8e6" stroke-width="3"/><path d="M46 14l3 9M14 47l8-4" ${arrow}/>`, '0 0 100 100'),
  up: s(`${hand(28, 40)}<path d="M50 33V12m-9 9l9-9 9 9" ${arrow}/>`, '0 0 100 100'),
  down: s(`${hand(28, 14)}<path d="M50 64v24m-9-9l9 9 9-9" ${arrow}/>`, '0 0 100 100'),
  lean: man(['34 62', '26 70'], ['66 62', '74 70'], `<path d="M10 40h14M10 40l7-7m-7 7l7 7M90 40H76M90 40l-7-7m7 7l-7 7" ${arrow}/>`, 14), jump: POSE.up, pose: POSE.wing,
  star: s('<path d="M50 14l10.500 22 24 3-17.500 16.700 4.500 24L50 68l-21.500 11.700 4.500-24L15.500 39l24-3z" fill="#f4bd4f" stroke="#b77a1e" stroke-width="4"/>', '0 0 100 100'),
};
