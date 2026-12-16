// FIELDNOTES renderer: one scene definition paints both plates.
// Panel A is the base drawing; panel B is the same drawing with nine
// coordinate-anchored modifications applied, so the pair can never drift.

export const VIEW_W = 640;
export const VIEW_H = 480;

function esc(text) {
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;');
}

// Deterministic scatter (stars, flowers, grass) so both plates match exactly.
export function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

const PAINTERS = {
  sun: (o) => `<g><circle r="${o.s}" fill="${o.c}"/><circle r="${o.s * 0.72}" fill="${o.c2 || '#ffe9a8'}"/>${rays(o.s * 1.45, o.c)}</g>`,
  moon: (o) => `<path d="M ${o.s * 0.7} ${-o.s} A ${o.s} ${o.s} 0 1 0 ${o.s * 0.7} ${o.s} A ${o.s * 0.78} ${o.s * 0.78} 0 1 1 ${o.s * 0.7} ${-o.s} Z" fill="${o.c}"/>`,
  cloud: (o) => `<g fill="${o.c}"><ellipse cx="${-o.s * 0.55}" cy="${o.s * 0.18}" rx="${o.s * 0.62}" ry="${o.s * 0.4}"/><ellipse cx="0" cy="${-o.s * 0.12}" rx="${o.s * 0.72}" ry="${o.s * 0.52}"/><ellipse cx="${o.s * 0.58}" cy="${o.s * 0.2}" rx="${o.s * 0.58}" ry="${o.s * 0.38}"/><rect x="${-o.s}" y="${o.s * 0.12}" width="${o.s * 2}" height="${o.s * 0.42}" rx="${o.s * 0.2}"/></g>`,
  bird: (o) => `<path d="M ${-o.s} 0 Q ${-o.s * 0.45} ${-o.s * 0.75} 0 0 Q ${o.s * 0.45} ${-o.s * 0.75} ${o.s} 0" fill="none" stroke="${o.c}" stroke-width="${Math.max(3, o.s * 0.22)}" stroke-linecap="round"/>`,
  star: (o) => `<path d="${starPath(o.s)}" fill="${o.c}"/>`,
  kite: (o) => `<g><path d="M0 ${-o.s} L ${o.s * 0.72} 0 L0 ${o.s * 1.15} L ${-o.s * 0.72} 0 Z" fill="${o.c}"/><path d="M0 ${-o.s} L ${o.s * 0.72} 0 L0 0 Z" fill="${o.c2 || '#fff3d6'}"/><path d="M0 ${o.s * 1.15} q ${o.s * 0.5} ${o.s * 0.7} ${-o.s * 0.15} ${o.s * 1.5}" fill="none" stroke="${o.c2 || '#fff3d6'}" stroke-width="3"/></g>`,
  balloon: (o) => `<g><ellipse cy="${-o.s * 0.35}" rx="${o.s * 0.78}" ry="${o.s}" fill="${o.c}"/><path d="M ${-o.s * 0.78} ${-o.s * 0.35} Q 0 ${o.s * 0.1} ${o.s * 0.78} ${-o.s * 0.35}" fill="${o.c2 || '#fff3d6'}" opacity=".85"/><rect x="${-o.s * 0.3}" y="${o.s * 0.95}" width="${o.s * 0.6}" height="${o.s * 0.5}" rx="3" fill="#8a5a33"/><path d="M ${-o.s * 0.4} ${o.s * 0.55} L ${-o.s * 0.28} ${o.s * 0.95} M ${o.s * 0.4} ${o.s * 0.55} L ${o.s * 0.28} ${o.s * 0.95}" stroke="#5c4a2f" stroke-width="2.5"/></g>`,
  flag: (o) => `<g><rect x="-2.5" y="${-o.s}" width="5" height="${o.s * 2.1}" fill="#6b4a2a"/><path d="M2 ${-o.s} h ${o.s * 1.5} l ${-o.s * 0.42} ${o.s * 0.42} l ${o.s * 0.42} ${o.s * 0.42} h ${-o.s * 1.5} Z" fill="${o.c}"/></g>`,
  pine: (o) => `<g><rect x="${-o.s * 0.12}" y="${o.s * 0.55}" width="${o.s * 0.24}" height="${o.s * 0.6}" fill="#6b4a2a"/><path d="M0 ${-o.s * 1.25} L ${o.s * 0.62} ${-o.s * 0.15} H ${-o.s * 0.62} Z" fill="${o.c}"/><path d="M0 ${-o.s * 0.72} L ${o.s * 0.8} ${o.s * 0.42} H ${-o.s * 0.8} Z" fill="${o.c}"/><path d="M0 ${-o.s * 0.2} L ${o.s * 0.95} ${o.s * 0.78} H ${-o.s * 0.95} Z" fill="${o.c2 || o.c}"/></g>`,
  tree: (o) => `<g><path d="M ${-o.s * 0.14} ${o.s} q ${o.s * 0.1} ${-o.s * 0.9} ${-o.s * 0.3} ${-o.s * 1.25} l ${o.s * 0.28} ${-o.s * 0.12} q ${o.s * 0.3} ${o.s * 0.4} ${o.s * 0.34} ${o.s * 0.75} q ${o.s * 0.22} ${o.s * 0.55} ${o.s * 0.16} ${o.s * 0.62} Z" fill="#6b4a2a"/><circle cx="${-o.s * 0.55}" cy="${-o.s * 0.72}" r="${o.s * 0.58}" fill="${o.c}"/><circle cx="${o.s * 0.5}" cy="${-o.s * 0.8}" r="${o.s * 0.62}" fill="${o.c}"/><circle cy="${-o.s * 1.18}" r="${o.s * 0.68}" fill="${o.c2 || o.c}"/></g>`,
  flower: (o) => `<g><path d="M0 ${o.s} q ${o.s * 0.18} ${-o.s * 0.8} 0 ${-o.s * 1.35}" fill="none" stroke="#3d7a4e" stroke-width="${Math.max(2.5, o.s * 0.16)}"/>${petals(o.s * 0.52, o.c, -o.s * 1.45)}<circle cy="${-o.s * 1.45}" r="${o.s * 0.3}" fill="${o.c2 || '#ffd94d'}"/></g>`,
  grass: (o) => `<path d="M ${-o.s * 0.7} ${o.s * 0.5} q ${o.s * 0.1} ${-o.s} ${-o.s * 0.35} ${-o.s * 1.35} M0 ${o.s * 0.5} q ${o.s * 0.05} ${-o.s * 1.15} ${o.s * 0.3} ${-o.s * 1.5} M ${o.s * 0.7} ${o.s * 0.5} q ${-o.s * 0.08} ${-o.s * 0.95} ${o.s * 0.42} ${-o.s * 1.25}" fill="none" stroke="${o.c}" stroke-width="${Math.max(2.5, o.s * 0.2)}" stroke-linecap="round"/>`,
  hive: (o) => `<g>${[0, 1, 2].map((i) => `<rect x="${-o.s * 0.85}" y="${-o.s + i * o.s * 0.62}" width="${o.s * 1.7}" height="${o.s * 0.56}" rx="${o.s * 0.14}" fill="${i % 2 ? (o.c2 || o.c) : o.c}" stroke="rgba(90,55,20,.45)" stroke-width="2"/>`).join('')}<path d="M ${-o.s} ${-o.s} L0 ${-o.s * 1.5} L ${o.s} ${-o.s} Z" fill="#8a5a33"/><circle cy="${o.s * 0.55}" r="${o.s * 0.17}" fill="#4a2f16"/></g>`,
  bee: (o) => `<g><ellipse rx="${o.s}" ry="${o.s * 0.72}" fill="${o.c}"/><path d="M ${-o.s * 0.32} ${-o.s * 0.68} v ${o.s * 1.36} M ${o.s * 0.28} ${-o.s * 0.7} v ${o.s * 1.4}" stroke="#3a2a12" stroke-width="${o.s * 0.3}"/><ellipse cx="${-o.s * 0.1}" cy="${-o.s * 0.85}" rx="${o.s * 0.55}" ry="${o.s * 0.32}" fill="rgba(255,255,255,.85)" transform="rotate(-24)"/></g>`,
  butterfly: (o) => `<g fill="${o.c}"><ellipse cx="${-o.s * 0.62}" cy="${-o.s * 0.3}" rx="${o.s * 0.62}" ry="${o.s * 0.45}" transform="rotate(-28 ${-o.s * 0.62} ${-o.s * 0.3})"/><ellipse cx="${o.s * 0.62}" cy="${-o.s * 0.3}" rx="${o.s * 0.62}" ry="${o.s * 0.45}" transform="rotate(28 ${o.s * 0.62} ${-o.s * 0.3})"/><ellipse cx="${-o.s * 0.5}" cy="${o.s * 0.42}" rx="${o.s * 0.5}" ry="${o.s * 0.36}" fill="${o.c2 || o.c}"/><ellipse cx="${o.s * 0.5}" cy="${o.s * 0.42}" rx="${o.s * 0.5}" ry="${o.s * 0.36}" fill="${o.c2 || o.c}"/><rect x="${-o.s * 0.1}" y="${-o.s * 0.7}" width="${o.s * 0.2}" height="${o.s * 1.4}" rx="${o.s * 0.1}" fill="#3a2a3f"/></g>`,
  house: (o) => `<g><rect x="${-o.s}" y="${-o.s * 0.25}" width="${o.s * 2}" height="${o.s * 1.35}" fill="${o.c}"/><path d="M ${-o.s * 1.18} ${-o.s * 0.22} L0 ${-o.s * 1.15} L ${o.s * 1.18} ${-o.s * 0.22} Z" fill="${o.c2 || '#a8542f'}"/><rect x="${-o.s * 0.24}" y="${o.s * 0.32}" width="${o.s * 0.48}" height="${o.s * 0.78}" rx="${o.s * 0.2}" fill="#5c3a20"/><rect x="${-o.s * 0.78}" y="${o.s * 0.05}" width="${o.s * 0.42}" height="${o.s * 0.42}" fill="#ffe9a8" stroke="#5c3a20" stroke-width="2.5"/><rect x="${o.s * 0.4}" y="${o.s * 0.05}" width="${o.s * 0.42}" height="${o.s * 0.42}" fill="#ffe9a8" stroke="#5c3a20" stroke-width="2.5"/></g>`,
  lamp: (o) => `<g><rect x="-3" y="${-o.s * 0.4}" width="6" height="${o.s * 1.6}" fill="#33414f"/><circle cy="${-o.s * 0.72}" r="${o.s * 0.52}" fill="${o.c}"/><circle cy="${-o.s * 0.72}" r="${o.s * 0.3}" fill="${o.c2 || '#fff3c4'}"/><path d="M ${-o.s * 0.62} ${-o.s * 1.05} h ${o.s * 1.24} l ${-o.s * 0.3} ${-o.s * 0.42} h ${-o.s * 0.64} Z" fill="#33414f"/></g>`,
  lantern: (o) => `<g><path d="M0 ${-o.s * 1.5} v ${o.s * 0.42}" stroke="#4a3a28" stroke-width="3"/><ellipse cy="0" rx="${o.s * 0.72}" ry="${o.s}" fill="${o.c}"/><path d="M ${-o.s * 0.72} 0 h ${o.s * 1.44} M ${-o.s * 0.58} ${-o.s * 0.55} h ${o.s * 1.16} M ${-o.s * 0.58} ${o.s * 0.55} h ${o.s * 1.16}" stroke="rgba(90,40,20,.5)" stroke-width="2.5" fill="none"/><circle r="${o.s * 0.3}" fill="${o.c2 || '#ffe9a8'}"/></g>`,
  sign: (o) => `<g><rect x="-3.5" y="${-o.s * 0.2}" width="7" height="${o.s * 1.35}" fill="#6b4a2a"/><rect x="${-o.s * 1.25}" y="${-o.s}" width="${o.s * 2.5}" height="${o.s * 0.92}" rx="${o.s * 0.16}" fill="${o.c}" stroke="#5c3a20" stroke-width="3"/><text y="${-o.s * 0.34}" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-size="${o.s * 0.62}" fill="${o.c2 || '#fff7e0'}">${esc(o.t || '')}</text></g>`,
  boat: (o) => `<g><path d="M ${-o.s * 1.3} ${o.s * 0.35} h ${o.s * 2.6} l ${-o.s * 0.45} ${o.s * 0.62} h ${-o.s * 1.7} Z" fill="${o.c}"/><rect x="-2.5" y="${-o.s * 1.35}" width="5" height="${o.s * 1.75}" fill="#6b4a2a"/><path d="M4 ${-o.s * 1.32} L4 ${o.s * 0.3} L ${o.s * 1.05} ${o.s * 0.3} Z" fill="${o.c2 || '#fff7e0'}"/><path d="M-4 ${-o.s * 1.1} L-4 ${o.s * 0.3} L ${-o.s * 0.85} ${o.s * 0.3} Z" fill="${o.c2 || '#fff7e0'}" opacity=".8"/></g>`,
  umbrella: (o) => `<g><path d="M ${-o.s * 1.35} 0 A ${o.s * 1.35} ${o.s * 1.05} 0 0 1 ${o.s * 1.35} 0 q ${-o.s * 0.45} ${-o.s * 0.34} ${-o.s * 0.9} 0 q ${-o.s * 0.45} ${-o.s * 0.34} ${-o.s * 0.9} 0 q ${-o.s * 0.45} ${-o.s * 0.34} ${-o.s * 0.9} 0 Z" fill="${o.c}"/><path d="M0 ${-o.s * 1.02} L ${-o.s * 0.48} ${-o.s * 0.1} h ${o.s * 0.96} Z" fill="${o.c2 || '#fff7e0'}" opacity=".9"/><path d="M0 0 v ${o.s * 1.25} q 0 ${o.s * 0.34} ${o.s * 0.34} ${o.s * 0.3}" fill="none" stroke="#5c3a20" stroke-width="4" stroke-linecap="round"/></g>`,
  shell: (o) => `<g><path d="M0 ${o.s * 0.75} L ${-o.s} ${-o.s * 0.45} A ${o.s * 1.12} ${o.s * 1.12} 0 0 1 ${o.s} ${-o.s * 0.45} Z" fill="${o.c}"/><path d="M0 ${o.s * 0.75} L ${-o.s * 0.55} ${-o.s * 0.72} M0 ${o.s * 0.75} V ${-o.s * 0.92} M0 ${o.s * 0.75} L ${o.s * 0.55} ${-o.s * 0.72}" stroke="${o.c2 || 'rgba(120,60,40,.55)'}" stroke-width="3" fill="none"/></g>`,
  fish: (o) => `<g><path d="M ${-o.s * 1.15} 0 Q ${-o.s * 0.25} ${-o.s * 0.85} ${o.s * 0.62} 0 Q ${-o.s * 0.25} ${o.s * 0.85} ${-o.s * 1.15} 0 Z" fill="${o.c}"/><path d="M ${o.s * 0.55} 0 L ${o.s * 1.25} ${-o.s * 0.62} V ${o.s * 0.62} Z" fill="${o.c2 || o.c}"/><circle cx="${-o.s * 0.68}" cy="${-o.s * 0.14}" r="${o.s * 0.13}" fill="#20303a"/></g>`,
  cactus: (o) => `<g fill="${o.c}"><rect x="${-o.s * 0.34}" y="${-o.s * 1.3}" width="${o.s * 0.68}" height="${o.s * 2.3}" rx="${o.s * 0.34}"/><rect x="${-o.s * 1.05}" y="${-o.s * 0.72}" width="${o.s * 0.5}" height="${o.s * 0.95}" rx="${o.s * 0.25}"/><rect x="${-o.s * 1.05}" y="${-o.s * 0.05}" width="${o.s * 0.85}" height="${o.s * 0.46}" rx="${o.s * 0.23}"/><rect x="${o.s * 0.58}" y="${-o.s * 0.95}" width="${o.s * 0.5}" height="${o.s * 1.05}" rx="${o.s * 0.25}"/><rect x="${o.s * 0.22}" y="${-o.s * 0.18}" width="${o.s * 0.85}" height="${o.s * 0.46}" rx="${o.s * 0.23}"/></g><circle cy="${-o.s * 1.42}" r="${o.s * 0.3}" fill="${o.c2 || '#ff8fab'}"/>`,
  telescope: (o) => `<g><path d="M ${-o.s * 0.25} ${o.s * 1.15} L0 ${o.s * 0.1} L ${o.s * 0.55} ${o.s * 1.15} M0 ${o.s * 0.1} V ${o.s * 1.15}" stroke="#33414f" stroke-width="5" fill="none" stroke-linecap="round"/><g transform="rotate(-32)"><rect x="${-o.s * 1.05}" y="${-o.s * 0.34}" width="${o.s * 2.1}" height="${o.s * 0.68}" rx="${o.s * 0.3}" fill="${o.c}"/><rect x="${o.s * 0.78}" y="${-o.s * 0.44}" width="${o.s * 0.42}" height="${o.s * 0.88}" rx="${o.s * 0.16}" fill="${o.c2 || '#e9b44c'}"/></g></g>`,
  dome: (o) => `<g><rect x="${-o.s * 1.25}" y="${o.s * 0.25}" width="${o.s * 2.5}" height="${o.s * 0.95}" fill="${o.c2 || '#e8ddc8'}"/><path d="M ${-o.s * 1.25} ${o.s * 0.28} A ${o.s * 1.25} ${o.s * 1.25} 0 0 1 ${o.s * 1.25} ${o.s * 0.28} Z" fill="${o.c}"/><path d="M0 ${-o.s * 0.97} V ${o.s * 0.28} M ${-o.s * 0.72} ${-o.s * 0.62} q ${o.s * 0.72} ${o.s * 0.4} ${o.s * 1.44} 0" stroke="rgba(30,40,60,.35)" stroke-width="3" fill="none"/><rect x="${-o.s * 0.22}" y="${o.s * 0.58}" width="${o.s * 0.44}" height="${o.s * 0.62}" rx="${o.s * 0.2}" fill="#33414f"/><circle cx="${-o.s * 0.78}" cy="${o.s * 0.72}" r="${o.s * 0.17}" fill="#ffe9a8"/><circle cx="${o.s * 0.78}" cy="${o.s * 0.72}" r="${o.s * 0.17}" fill="#ffe9a8"/></g>`,
  mushroom: (o) => `<g><path d="M ${-o.s * 0.34} ${o.s * 0.95} q ${o.s * 0.08} ${-o.s * 0.85} ${o.s * 0.34} ${-o.s * 0.95} q ${o.s * 0.26} ${o.s * 0.1} ${o.s * 0.34} ${o.s * 0.95} Z" fill="#f3e5cf"/><path d="M ${-o.s * 1.15} ${-o.s * 0.05} A ${o.s * 1.15} ${o.s * 0.95} 0 0 1 ${o.s * 1.15} ${-o.s * 0.05} q ${-o.s * 1.15} ${o.s * 0.42} ${-o.s * 2.3} 0 Z" fill="${o.c}"/><circle cx="${-o.s * 0.48}" cy="${-o.s * 0.5}" r="${o.s * 0.2}" fill="${o.c2 || '#fff7e0'}"/><circle cx="${o.s * 0.42}" cy="${-o.s * 0.68}" r="${o.s * 0.26}" fill="${o.c2 || '#fff7e0'}"/><circle cx="${o.s * 0.05}" cy="${-o.s * 0.28}" r="${o.s * 0.15}" fill="${o.c2 || '#fff7e0'}"/></g>`,
  crystal: (o) => `<g><path d="M0 ${-o.s * 1.35} L ${o.s * 0.62} ${-o.s * 0.25} L ${o.s * 0.42} ${o.s} H ${-o.s * 0.42} L ${-o.s * 0.62} ${-o.s * 0.25} Z" fill="${o.c}"/><path d="M0 ${-o.s * 1.35} L ${o.s * 0.62} ${-o.s * 0.25} L0 ${o.s * 0.05} L ${-o.s * 0.62} ${-o.s * 0.25} Z" fill="${o.c2 || '#ffffff'}" opacity=".55"/><path d="M0 ${o.s * 0.05} V ${o.s}" stroke="rgba(30,40,80,.35)" stroke-width="3"/></g>`,
  crate: (o) => `<g><rect x="${-o.s}" y="${-o.s * 0.8}" width="${o.s * 2}" height="${o.s * 1.6}" rx="${o.s * 0.1}" fill="${o.c}" stroke="rgba(70,45,20,.55)" stroke-width="3"/><path d="M ${-o.s} ${-o.s * 0.8} L ${o.s} ${o.s * 0.8} M ${o.s} ${-o.s * 0.8} L ${-o.s} ${o.s * 0.8}" stroke="rgba(70,45,20,.5)" stroke-width="4"/></g>`,
  bottle: (o) => `<g><path d="M ${-o.s * 0.2} ${-o.s * 1.3} h ${o.s * 0.4} v ${o.s * 0.55} q ${o.s * 0.52} ${o.s * 0.32} ${o.s * 0.52} ${o.s * 0.95} v ${o.s * 0.85} q 0 ${o.s * 0.3} ${-o.s * 0.3} ${o.s * 0.3} h ${-o.s * 0.84} q ${-o.s * 0.3} 0 ${-o.s * 0.3} ${-o.s * 0.3} v ${-o.s * 0.85} q 0 ${-o.s * 0.63} ${o.s * 0.52} ${-o.s * 0.95} Z" fill="${o.c}"/><ellipse cy="${o.s * 0.45}" rx="${o.s * 0.34}" ry="${o.s * 0.55}" fill="${o.c2 || '#ffe9a8'}" opacity=".9"/></g>`,
  pot: (o) => `<g><path d="M ${-o.s * 0.85} ${-o.s * 0.55} h ${o.s * 1.7} l ${-o.s * 0.28} ${o.s * 1.5} q ${-o.s * 0.06} ${o.s * 0.3} ${-o.s * 0.4} ${o.s * 0.3} h ${-o.s * 0.34} q ${-o.s * 0.34} 0 ${-o.s * 0.4} ${-o.s * 0.3} Z" fill="${o.c}"/><rect x="${-o.s * 0.95}" y="${-o.s * 0.85}" width="${o.s * 1.9}" height="${o.s * 0.36}" rx="${o.s * 0.14}" fill="${o.c2 || o.c}"/><path d="M ${-o.s * 0.6} ${o.s * 0.05} q ${o.s * 0.6} ${o.s * 0.4} ${o.s * 1.2} 0" stroke="rgba(80,40,20,.5)" stroke-width="3.5" fill="none"/></g>`,
  tent: (o) => `<g><path d="M0 ${-o.s * 1.15} L ${o.s * 1.35} ${o.s * 0.95} H ${-o.s * 1.35} Z" fill="${o.c}"/><path d="M0 ${-o.s * 1.15} L ${o.s * 0.52} ${o.s * 0.95} H ${-o.s * 0.52} Z" fill="${o.c2 || '#33414f'}"/><path d="M0 ${-o.s * 1.15} v ${-o.s * 0.42}" stroke="#5c3a20" stroke-width="4"/></g>`,
  rocket: (o) => `<g><path d="M0 ${-o.s * 1.55} q ${o.s * 0.72} ${o.s * 0.85} ${o.s * 0.62} ${o.s * 1.9} h ${-o.s * 1.24} q ${-o.s * 0.1} ${-o.s * 1.05} ${o.s * 0.62} ${-o.s * 1.9} Z" fill="${o.c}"/><circle cy="${-o.s * 0.55}" r="${o.s * 0.34}" fill="#bfe3f2" stroke="${o.c2 || '#c96f3b'}" stroke-width="4"/><path d="M ${-o.s * 0.58} ${o.s * 0.1} q ${-o.s * 0.62} ${o.s * 0.55} ${-o.s * 0.55} ${o.s * 1.15} l ${o.s * 0.55} ${-o.s * 0.3} Z" fill="${o.c2 || '#c96f3b'}"/><path d="M ${o.s * 0.58} ${o.s * 0.1} q ${o.s * 0.62} ${o.s * 0.55} ${o.s * 0.55} ${o.s * 1.15} l ${-o.s * 0.55} ${-o.s * 0.3} Z" fill="${o.c2 || '#c96f3b'}"/><path d="M ${-o.s * 0.3} ${o.s * 0.95} q ${o.s * 0.3} ${o.s * 0.85} ${o.s * 0.6} 0 q ${-o.s * 0.3} ${o.s * 0.28} ${-o.s * 0.6} 0" fill="#ffb84d"/></g>`,
  planet: (o) => `<g><circle r="${o.s}" fill="${o.c}"/><path d="M ${-o.s} ${-o.s * 0.25} q ${o.s} ${o.s * 0.55} ${o.s * 2} 0 M ${-o.s * 0.92} ${o.s * 0.42} q ${o.s * 0.92} ${o.s * 0.48} ${o.s * 1.84} 0" stroke="${o.c2 || 'rgba(255,255,255,.6)'}" stroke-width="${o.s * 0.22}" fill="none"/><ellipse rx="${o.s * 1.65}" ry="${o.s * 0.42}" fill="none" stroke="${o.c2 || '#e9b44c'}" stroke-width="${o.s * 0.2}" transform="rotate(-14)"/></g>`,
  satellite: (o) => `<g><rect x="${-o.s * 0.42}" y="${-o.s * 0.42}" width="${o.s * 0.84}" height="${o.s * 0.84}" rx="${o.s * 0.14}" fill="${o.c}"/><g fill="${o.c2 || '#3a6ea8'}"><rect x="${-o.s * 1.7}" y="${-o.s * 0.34}" width="${o.s * 1.15}" height="${o.s * 0.68}" rx="4"/><rect x="${o.s * 0.55}" y="${-o.s * 0.34}" width="${o.s * 1.15}" height="${o.s * 0.68}" rx="4"/></g><path d="M ${-o.s * 1.7} 0 h ${o.s * 3.4}" stroke="rgba(255,255,255,.55)" stroke-width="3"/><circle r="${o.s * 0.2}" fill="#ffe9a8"/></g>`,
  penguin: (o) => `<g><ellipse cy="0" rx="${o.s * 0.72}" ry="${o.s}" fill="${o.c}"/><ellipse cy="${o.s * 0.28}" rx="${o.s * 0.46}" ry="${o.s * 0.62}" fill="#ffffff"/><circle cx="${-o.s * 0.24}" cy="${-o.s * 0.55}" r="${o.s * 0.1}" fill="#20303a"/><circle cx="${o.s * 0.24}" cy="${-o.s * 0.55}" r="${o.s * 0.1}" fill="#20303a"/><path d="M ${-o.s * 0.18} ${-o.s * 0.36} h ${o.s * 0.36} l ${-o.s * 0.18} ${o.s * 0.24} Z" fill="#f2994a"/><path d="M ${-o.s * 0.45} ${o.s * 1.02} h ${o.s * 0.4} M ${o.s * 0.08} ${o.s * 1.02} h ${o.s * 0.4}" stroke="#f2994a" stroke-width="${o.s * 0.16}" stroke-linecap="round"/></g>`,
  stall: (o) => `<g><rect x="${-o.s * 1.15}" y="${o.s * 0.05}" width="${o.s * 2.3}" height="${o.s * 1.05}" fill="${o.c2 || '#8a5a33'}"/><path d="M ${-o.s * 1.4} ${o.s * 0.08} L ${-o.s * 1.05} ${-o.s * 0.95} h ${o.s * 2.1} L ${o.s * 1.4} ${o.s * 0.08} q ${-o.s * 0.47} ${-o.s * 0.36} ${-o.s * 0.93} 0 q ${-o.s * 0.47} ${-o.s * 0.36} ${-o.s * 0.94} 0 q ${-o.s * 0.46} ${-o.s * 0.36} ${-o.s * 0.93} 0 Z" fill="${o.c}"/><path d="M ${-o.s * 0.55} ${-o.s * 0.95} L ${-o.s * 0.48} ${-o.s * 0.12} h ${o.s * 0.96} L ${o.s * 0.55} ${-o.s * 0.95} Z" fill="#fff7e0" opacity=".9"/></g>`,
  rock: (o) => `<path d="M ${-o.s} ${o.s * 0.6} L ${-o.s * 0.62} ${-o.s * 0.35} L ${-o.s * 0.05} ${-o.s * 0.72} L ${o.s * 0.68} ${-o.s * 0.3} L ${o.s} ${o.s * 0.6} Z" fill="${o.c}"/><path d="M ${-o.s * 0.05} ${-o.s * 0.72} L ${o.s * 0.18} ${o.s * 0.6} H ${-o.s * 0.4} Z" fill="${o.c2 || 'rgba(255,255,255,.35)'}"/>`,
  gear: (o) => `<g fill="${o.c}">${gearTeeth(o.s)}<circle r="${o.s * 0.78}"/><circle r="${o.s * 0.34}" fill="${o.c2 || '#2b2118'}"/></g>`,
  book: (o) => `<g><rect x="${-o.s * 0.72}" y="${-o.s}" width="${o.s * 1.44}" height="${o.s * 2}" rx="${o.s * 0.14}" fill="${o.c}"/><rect x="${-o.s * 0.72}" y="${-o.s}" width="${o.s * 0.3}" height="${o.s * 2}" fill="rgba(0,0,0,.25)"/><rect x="${-o.s * 0.18}" y="${-o.s * 0.55}" width="${o.s * 0.68}" height="${o.s * 0.5}" fill="${o.c2 || '#fff7e0'}"/></g>`,
  gem: (o) => `<g><path d="M ${-o.s * 0.55} ${-o.s * 0.75} h ${o.s * 1.1} l ${o.s * 0.5} ${o.s * 0.62} L0 ${o.s * 1.05} L ${-o.s * 1.05} ${-o.s * 0.13} Z" fill="${o.c}"/><path d="M ${-o.s * 1.05} ${-o.s * 0.13} h ${o.s * 2.1} M ${-o.s * 0.55} ${-o.s * 0.75} L0 ${-o.s * 0.13} L ${o.s * 0.55} ${-o.s * 0.75} M0 ${-o.s * 0.13} V ${o.s * 1.05}" stroke="rgba(255,255,255,.75)" stroke-width="3" fill="none"/></g>`,
  wave: (o) => `<path d="M ${-o.s * 1.3} 0 q ${o.s * 0.65} ${-o.s * 0.85} ${o.s * 1.3} 0 q ${o.s * 0.65} ${o.s * 0.85} ${o.s * 1.3} 0" fill="none" stroke="${o.c}" stroke-width="${Math.max(3, o.s * 0.24)}" stroke-linecap="round"/>`,
  chimney: (o) => `<g><rect x="${-o.s * 0.42}" y="${-o.s * 0.4}" width="${o.s * 0.84}" height="${o.s * 1.55}" fill="${o.c}"/><rect x="${-o.s * 0.58}" y="${-o.s * 0.72}" width="${o.s * 1.16}" height="${o.s * 0.36}" rx="4" fill="${o.c2 || '#5c3a20'}"/><circle cx="${o.s * 0.25}" cy="${-o.s * 1.15}" r="${o.s * 0.34}" fill="rgba(240,240,240,.85)"/><circle cx="${o.s * 0.62}" cy="${-o.s * 1.55}" r="${o.s * 0.46}" fill="rgba(240,240,240,.7)"/></g>`,
};

function rays(r, color) {
  let out = '';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    out += `<line x1="${Math.cos(a) * r * 0.78}" y1="${Math.sin(a) * r * 0.78}" x2="${Math.cos(a) * r}" y2="${Math.sin(a) * r}" stroke="${color}" stroke-width="5" stroke-linecap="round"/>`;
  }
  return out;
}
function starPath(s) {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? s * 0.45 : s;
    const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
    d += `${i ? 'L' : 'M'}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)} `;
  }
  return d + 'Z';
}
function petals(r, color, cy) {
  let out = '';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    out += `<circle cx="${(Math.cos(a) * r).toFixed(1)}" cy="${(cy + Math.sin(a) * r).toFixed(1)}" r="${r * 0.72}" fill="${color}"/>`;
  }
  return out;
}
function gearTeeth(s) {
  let out = '';
  for (let i = 0; i < 8; i++) {
    out += `<rect x="${-s * 0.18}" y="${-s * 1.12}" width="${s * 0.36}" height="${s * 0.5}" rx="${s * 0.1}" transform="rotate(${i * 45})"/>`;
  }
  return out;
}

export function paintElement(el) {
  const painter = PAINTERS[el.kind];
  if (!painter) return '';
  const flip = el.flip ? -1 : 1;
  return `<g transform="translate(${el.x} ${el.y}) scale(${flip} 1)">${painter(el)}</g>`;
}

// Backdrops: sky gradient, distant silhouettes and ground per expedition.
// Identical on both plates; every difference lives in the element layer.
const BACKDROPS = {
  apiary: (p) => `
    <path d="M0 330 L90 292 L190 330 L300 286 L420 330 L520 296 L640 330 V480 H0 Z" fill="${p.far}"/>
    <path d="M0 372 H640 V480 H0 Z" fill="${p.ground}"/>
    <path d="M0 372 H640" stroke="${p.line}" stroke-width="6"/>
    ${planks(372, p.line)}`,
  boardwalk: (p) => `
    <path d="M0 268 Q160 244 320 268 T640 268 V372 H0 Z" fill="${p.far}"/>
    <path d="M0 300 Q120 284 240 300 T480 300 T720 300" fill="none" stroke="rgba(255,255,255,.5)" stroke-width="5"/>
    <path d="M0 336 Q120 320 240 336 T480 336 T720 336" fill="none" stroke="rgba(255,255,255,.4)" stroke-width="5"/>
    <path d="M0 372 H640 V480 H0 Z" fill="${p.ground}"/>
    ${planks(372, p.line)}`,
  observatory: (p) => `
    <path d="M0 318 Q170 252 340 306 T640 292 V480 H0 Z" fill="${p.far}"/>
    <path d="M0 386 Q200 330 420 378 T640 366 V480 H0 Z" fill="${p.ground}"/>
    <path d="M30 430 Q200 398 380 424 T630 414" fill="none" stroke="${p.line}" stroke-width="5" opacity=".55"/>`,
  canopy: (p) => `
    <path d="M0 480 V210 Q70 150 120 226 Q170 140 250 214 Q330 132 410 210 Q490 138 560 218 Q610 162 640 214 V480 Z" fill="${p.far}"/>
    <path d="M0 408 Q320 372 640 408 V480 H0 Z" fill="${p.ground}"/>
    <path d="M60 480 q14 -120 -8 -210 M580 480 q-16 -130 6 -222" stroke="#4a3520" stroke-width="26" fill="none" stroke-linecap="round"/>`,
  foundry: (p) => `
    <path d="M0 330 L70 330 L70 250 L150 250 L150 330 L250 330 L250 214 L340 214 L340 330 L450 330 L450 262 L540 262 L540 330 L640 330 V480 H0 Z" fill="${p.far}"/>
    <path d="M0 392 H640 V480 H0 Z" fill="${p.ground}"/>
    <path d="M0 392 H640" stroke="${p.line}" stroke-width="6"/>
    ${planks(392, p.line)}`,
  ice: (p) => `
    <path d="M0 320 L110 238 L210 320 L330 222 L450 320 L545 252 L640 320 V480 H0 Z" fill="${p.far}"/>
    <path d="M110 238 L142 268 L110 282 L80 266 Z M330 222 L366 256 L330 272 L296 254 Z" fill="#ffffff" opacity=".9"/>
    <path d="M0 384 Q320 352 640 384 V480 H0 Z" fill="${p.ground}"/>
    <path d="M0 130 Q160 70 320 118 T640 96" fill="none" stroke="rgba(120,255,190,.55)" stroke-width="17" stroke-linecap="round"/>
    <path d="M0 162 Q180 104 340 148 T640 128" fill="none" stroke="rgba(150,180,255,.45)" stroke-width="12" stroke-linecap="round"/>`,
  bazaar: (p) => `
    <path d="M0 480 V120 Q320 6 640 120 V480 H548 V196 Q320 104 92 196 V480 Z" fill="${p.far}"/>
    <path d="M0 404 H640 V480 H0 Z" fill="${p.ground}"/>
    <path d="M0 404 H640" stroke="${p.line}" stroke-width="6"/>
    ${planks(404, p.line)}`,
  orbit: (p) => `
    <path d="M0 402 Q320 356 640 402 V480 H0 Z" fill="${p.ground}"/>
    <ellipse cx="320" cy="452" rx="250" ry="26" fill="rgba(255,255,255,.14)"/>
    <circle cx="118" cy="428" r="17" fill="rgba(0,0,0,.22)"/><circle cx="512" cy="440" r="23" fill="rgba(0,0,0,.22)"/>
    <circle cx="404" cy="420" r="11" fill="rgba(0,0,0,.2)"/>`,
};

function planks(y, color) {
  let out = '';
  for (let x = 32; x < VIEW_W; x += 64) {
    out += `<line x1="${x}" y1="${y}" x2="${x - 18}" y2="480" stroke="${color}" stroke-width="3" opacity=".5"/>`;
  }
  return out;
}

function scatterLayer(scene) {
  if (!scene.scatter) return '';
  const rand = seededRandom(scene.scatter.seed);
  let out = '';
  for (const spec of scene.scatter.specs) {
    for (let i = 0; i < spec.count; i++) {
      const x = spec.x0 + rand() * (spec.x1 - spec.x0);
      const y = spec.y0 + rand() * (spec.y1 - spec.y0);
      const s = spec.s0 + rand() * (spec.s1 - spec.s0);
      const c = spec.colors[Math.floor(rand() * spec.colors.length)];
      out += paintElement({ kind: spec.kind, x: Math.round(x), y: Math.round(y), s: Math.round(s), c });
    }
  }
  return out;
}

// Apply one difference modification to a cloned element list (panel B).
export function applyDifferences(scene) {
  const elements = scene.elements.map((el) => ({ ...el }));
  const byId = new Map(elements.map((el) => [el.id, el]));
  for (const diff of scene.differences) {
    if (diff.type === 'add') {
      elements.push({ ...diff.add });
      continue;
    }
    const target = byId.get(diff.target);
    if (!target) continue;
    if (diff.type === 'remove') target.hidden = true;
    if (diff.type === 'recolor') { target.c = diff.to; if (diff.to2) target.c2 = diff.to2; }
    if (diff.type === 'move') { target.x += diff.dx; target.y += diff.dy; }
    if (diff.type === 'resize') target.s = Math.round(target.s * diff.factor);
    if (diff.type === 'flip') target.flip = !target.flip;
    if (diff.type === 'relabel') target.t = diff.to;
  }
  return elements;
}

export function renderPlate(scene, variant, uid) {
  const p = scene.palette;
  const elements = variant === 'B' ? applyDifferences(scene) : scene.elements;
  const body = elements.filter((el) => !el.hidden).map(paintElement).join('');
  return `<svg viewBox="0 0 ${VIEW_W} ${VIEW_H}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(scene.name)} plate ${variant}">
    <defs><linearGradient id="sky-${uid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${p.skyTop}"/><stop offset="1" stop-color="${p.skyBottom}"/>
    </linearGradient></defs>
    <rect width="${VIEW_W}" height="${VIEW_H}" fill="url(#sky-${uid})"/>
    ${scatterLayer(scene)}
    ${BACKDROPS[scene.backdrop](p)}
    ${body}
  </svg>`;
}

// Marker, hint and reticle overlays drawn in plate coordinates.
export function overlaySvg(scene, foundIds, hintId, reticle) {
  let out = '';
  scene.differences.forEach((diff, index) => {
    if (!foundIds.has(diff.id)) return;
    out += `<circle class="marker-halo" cx="${diff.x}" cy="${diff.y}" r="${diff.r}"/>
      <circle class="marker-ring" cx="${diff.x}" cy="${diff.y}" r="${diff.r}"/>
      <circle class="marker-badge" cx="${diff.x + diff.r * 0.78}" cy="${diff.y - diff.r * 0.78}" r="13"/>
      <text class="marker-num" x="${diff.x + diff.r * 0.78}" y="${diff.y - diff.r * 0.78 + 6}" text-anchor="middle" font-size="16">${index + 1}</text>`;
  });
  if (hintId) {
    const diff = scene.differences.find((d) => d.id === hintId);
    if (diff) {
      // The hint circles a neighbourhood, never the exact spot.
      out += `<circle class="hint-ring" cx="${diff.x + 26}" cy="${diff.y - 20}" r="${diff.r + 44}"/>`;
    }
  }
  if (reticle) {
    out += `<circle class="reticle" cx="${reticle.x}" cy="${reticle.y}" r="26"/>
      <circle class="reticle-dot" cx="${reticle.x}" cy="${reticle.y}" r="3.5"/>`;
  }
  return `<svg viewBox="0 0 ${VIEW_W} ${VIEW_H}" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;pointer-events:none">${out}</svg>`;
}
