// Achievement bling: what the most notable achievements let a bot wear, and the
// truck trims they unlock. Art is SVG in bot-crop units (see bling-physics.js),
// drawn in the garage bot's own look: chunky, rounded, glossy, no outlines, lit
// from the top left. Motion comes from bling-physics.js.
import { BOT, createHat, createRope, createWorld, REST_POSE } from './bling-physics.js';
import { HEADS, truckArt, cleanLook } from './looks.js';

// slot: head replaces the basket; neck and ears hold one item each.
export const BLING = [
  { id: 'dynasty_crown', slot: 'head', achievement: 'ten_wins', name: 'Dynasty Crown', blurb: 'Grocery Dynasty: win 6 ranked lobbies.' },
  { id: 'galaxy_tiara', slot: 'head', achievement: 'galaxy', name: 'Galaxy Tiara', blurb: 'Grocery Galaxy: 21,000 points in one ranked game.' },
  { id: 'hat_trick_chain', slot: 'neck', achievement: 'hat_trick', name: 'Hat-Trick Cuban Chain', blurb: 'Hat-Trick Hauler: 3 ranked wins in a row.' },
  { id: 'unstoppable_chain', slot: 'neck', achievement: 'unstoppable', name: 'Iced-Out Unstoppable Chain', blurb: 'Unstoppable Conveyor: 8 ticks in a row with a delivery.' },
  { id: 'flawless_pearls', slot: 'neck', achievement: 'clean_sheet', name: 'Flawless Pearls', blurb: 'Clean Sheet: 10+ deliveries, nothing missed or rejected.' },
  { id: 'lightning_earrings', slot: 'ears', achievement: 'light_speed', name: 'Lightning Earrings', blurb: 'Speed of Light Delivery: first order inside 7 minutes.' },
  { id: 'banana_hoops', slot: 'ears', achievement: 'photo_finish', name: 'By-a-Banana Hoops', blurb: 'Photo Finish: win by 1–250 points.' },
];

// Truck trims stay small: the truck keeps its own look, only the wheels (plus at most
// one tiny touch) change. A crown or tiara the bot wears also rides on the cab roof.
export const TRUCK_SKINS = [
  { id: 'gold', achievement: 'twenty_grand', name: '24-Karat Rims', blurb: 'Twenty Grand Groceries: over 20,000 points in a game.' },
  { id: 'midnight', achievement: 'midnight_marathon', name: 'Midnight Glow Rims', blurb: 'Midnight Marathon: 42 orders after 20:00 in one game.' },
  { id: 'norway', achievement: 'seven_town_sweep', name: 'Pride of Norway Hubcaps', blurb: 'Seven-Town Sweep: 12,000 points in every ranked town.' },
  { id: 'galaxy', achievement: 'galaxy', name: 'Star Rims', blurb: 'Grocery Galaxy: 21,000 points in one ranked game.' },
  { id: 'flames', achievement: 'ten_k_km', name: 'Road Warrior Spinners', blurb: 'Five Thousand Kilometre Club: drive 5,000 km.' },
  { id: 'capital', achievement: 'oslo_overdrive', name: 'Capital Chrome', blurb: 'Karl Johan Overdrive: over 20,000 points in Oslo.' },
];

const BY_ID = Object.fromEntries(BLING.map(b => [b.id, b]));

// Only claimed achievements unlock bling; one item per slot.
export function unlockedBling(claimedIds) {
  const have = new Set(claimedIds);
  return { bling: BLING.filter(b => have.has(b.achievement)).map(b => b.id), skins: TRUCK_SKINS.filter(s => have.has(s.achievement)).map(s => s.id) };
}

export function cleanOutfit(ids) {
  const out = {};
  for (const id of ids || []) { const b = BY_ID[id]; if (b && !out[b.slot]) out[b.slot] = id; }
  return Object.values(out);
}

// ---------- geometry ----------
// Necklaces go round the bot's neck: from behind the body at the sides, over the round
// chest under the face, the pendant hanging low on the belly like a rapper's chain.
export const NECK_ANCHORS = [[19, 196], [205, 196]];
const smoothstep = t => t * t * (3 - 2 * t);
export const chest = x => 196 + 28 * smoothstep(Math.max(0, Math.min(1, (93 - Math.abs(x - 112)) / 40)));
export const NECK = {
  hat_trick_chain: { length: 205, heavy: 5, gap: 7.2 },
  unstoppable_chain: { length: 204.5, heavy: 4, gap: 6.4 },
  flawless_pearls: { length: 204, heavy: 3, gap: 9 },
};
const EARS = [[17, 158], [207, 158]];
const EAR = { lightning_earrings: { length: 14, heavy: 2 }, banana_hoops: { length: 10, heavy: 2.5 } };
export const NODES = 25, MID = 12;
// pendants are drawn at this scale; the tallest (the medallion) then hangs about 30 units
export const PENDANT_SCALE = .72, PENDANT_DROP = 2 + 38 * PENDANT_SCALE;

// ---------- shared paint ----------
let uid = 0;
const f = n => (Math.round(n * 100) / 100).toString();
const NS = 'http://www.w3.org/2000/svg';

function paints(id) {
  const stops = list => list.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('');
  const lin = (name, list, x2 = 0, y2 = 1) => `<linearGradient id="${id}${name}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops(list)}</linearGradient>`;
  const rad = (name, list, cx = .36, cy = .3, r = .8) => `<radialGradient id="${id}${name}" cx="${cx}" cy="${cy}" r="${r}">${stops(list)}</radialGradient>`;
  return `<defs>
${lin('gold', [[0, '#fff3c2'], [.16, '#ffd860'], [.55, '#efa51d'], [.86, '#bd7608'], [1, '#8e5405']])}
${lin('goldLip', [[0, '#fffbe6'], [.5, '#ffe07a'], [1, '#e39d18']])}
${lin('shade', [[0, '#ffffff', .42], [.28, '#ffffff', 0], [.72, '#5a2a00', 0], [1, '#5a2a00', .34]], 1, 0)}
${rad('goldBall', [[0, '#fffbe6'], [.35, '#ffd252'], [.8, '#d98d10'], [1, '#9a5d05']])}
${rad('ruby', [[0, '#ffb3bf'], [.3, '#ff3b5b'], [.75, '#c8102e'], [1, '#6d0012']], .35, .25, .9)}
${rad('pink', [[0, '#ffe0ef'], [.35, '#f27ab6'], [1, '#9c2466']], .35, .25, .9)}
${rad('sapphire', [[0, '#d6ecff'], [.35, '#5aa2ea'], [1, '#1d4f8c']], .35, .25, .9)}
${lin('silver', [[0, '#ffffff'], [.3, '#f3f5f8'], [.7, '#c9cfd8'], [1, '#8f98a6']])}
${rad('silverBall', [[0, '#ffffff'], [.45, '#e6eaf0'], [1, '#8f98a6']])}
${rad('pearl', [[0, '#ffffff'], [.5, '#f6f0e8'], [.85, '#d9cbbb'], [1, '#b8a794']], .34, .28, .85)}
${rad('ice', [[0, '#ffffff'], [.5, '#e4f6ff'], [1, '#86b7d6']])}
${lin('flame', [[0, '#ffe27a'], [.45, '#ff9b2e'], [1, '#d9431b']])}
<filter id="${id}soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.4"/></filter>
<filter id="${id}glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.1"/></filter>
<filter id="${id}drop" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="2" stdDeviation="1.6" flood-color="#2a0008" flood-opacity=".38"/></filter>
${links(id)}
</defs>`;
}

// one chain link of each kind, centred, pointing along +x
const links = id => `
<g id="${id}cuban"><rect x="-5.4" y="-4.6" width="10.8" height="9.2" rx="4.4" fill="url(#${id}gold)"/><rect x="-2.5" y="-1.3" width="5" height="2.6" rx="1.3" fill="#8e5405" opacity=".75"/><rect x="-3.8" y="-3.6" width="6" height="1.6" rx=".8" fill="#fffbe6" opacity=".8"/></g>
<g id="${id}cubanSide"><rect x="-5" y="-2.6" width="10" height="5.2" rx="2.6" fill="url(#${id}gold)"/><rect x="-3.4" y="-1.9" width="5" height="1.1" rx=".55" fill="#fffbe6" opacity=".7"/></g>
<g id="${id}rope"><rect x="-4.4" y="-3.6" width="8.8" height="7.2" rx="3.4" fill="url(#${id}silver)"/><rect x="-2.2" y="-1.1" width="4.4" height="2.2" rx="1.1" fill="#6d7684" opacity=".65"/><circle cx="-1.7" cy="-2" r="1.1" fill="#fff"/></g>
<g id="${id}ropeIce"><rect x="-4.4" y="-3.6" width="8.8" height="7.2" rx="3.4" fill="url(#${id}ice)"/><path d="M0 -3.2l.8 2.4 2.4.8-2.4.8-.8 2.4-.8-2.4-2.4-.8 2.4-.8z" fill="#fff"/></g>
<g id="${id}pearl"><circle r="4.5" fill="url(#${id}pearl)"/><ellipse cx="-1.5" cy="-1.8" rx="1.5" ry="1" fill="#fff" opacity=".9"/></g>`;

// ---------- hats ----------
// Local frame: (0,0) is the middle of the rim the basket normally sits in, up is -y.
// Sized like the basket (about 120 wide) so it reads as part of the bot, not a sticker.
const prong = (x, h, w) => `M${x - w} -30Q${x - w * .45} ${-30 - h * .5} ${x} ${-30 - h}Q${x + w * .45} ${-30 - h * .5} ${x + w} -30Z`;
const PRONGS = [[-43, 24, 14], [-21.5, 33, 12.5], [0, 42, 13.5], [21.5, 33, 12.5], [43, 24, 14]];
const BAND = 'M-58 -30Q-58 -35 -53 -35H53Q58 -35 58 -30L56 -4Q55.5 1 50.5 1H-50.5Q-55.5 1 -56 -4Z';

export const HAT_ART = {
  // gold crown: soft rounded prongs with ball tips, a chunky band and pill-shaped gems
  // that echo the slots in the basket it replaces
  dynasty_crown: id => {
    const prongs = PRONGS.map(([x, h, w]) => prong(x, h, w)).join('');
    return `
<path d="${prongs}" fill="url(#${id}gold)"/><path d="${prongs}" fill="url(#${id}shade)"/>
${PRONGS.map(([x, h]) => `<circle cx="${x}" cy="${-30 - h}" r="6.6" fill="url(#${id}goldBall)"/><ellipse cx="${x - 2}" cy="${-32.5 - h}" rx="2.2" ry="1.5" fill="#fff" opacity=".85"/>`).join('')}
<path d="${BAND}" fill="url(#${id}gold)"/><path d="${BAND}" fill="url(#${id}shade)"/>
<rect x="-60" y="-40" width="120" height="10" rx="5" fill="url(#${id}goldLip)"/>
${[[-31, 10, 19], [0, 13, 23], [31, 10, 19]].map(([x, w, h]) => `<rect x="${x - w / 2 - 1.6}" y="${-17.5 - h / 2 - 1.6}" width="${w + 3.2}" height="${h + 3.2}" rx="${w / 2 + 1.6}" fill="#9a5d05" opacity=".55"/><rect x="${x - w / 2}" y="${-17.5 - h / 2}" width="${w}" height="${h}" rx="${w / 2}" fill="url(#${id}${x ? 'sapphire' : 'ruby'})"/><ellipse cx="${x - w * .18}" cy="${-17.5 - h * .26}" rx="${f(w * .17)}" ry="${f(h * .13)}" fill="#fff" opacity=".85"/>`).join('')}
<path d="M-50 -27Q-30 -30.5 -10 -29" stroke="#fff" stroke-width="3.2" stroke-linecap="round" fill="none" opacity=".55" filter="url(#${id}glow)"/>`;
  },
  // silver tiara: a chunky arch like the basket handle, side arches, a soft rounded star
  galaxy_tiara: id => `
<path d="M-26 -9Q-26 -50 0 -50Q26 -50 26 -9" fill="none" stroke="#8f98a6" stroke-width="11" stroke-linecap="round" transform="translate(0 1.2)" opacity=".5"/>
<path d="M-26 -9Q-26 -50 0 -50Q26 -50 26 -9" fill="none" stroke="url(#${id}silver)" stroke-width="10" stroke-linecap="round"/>
<path d="M-21 -20Q-20 -44 -2 -45" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".8"/>
${[-1, 1].map(s => `<path d="M${s * 27} -9Q${s * 27} -31 ${s * 40} -31Q${s * 53} -31 ${s * 53} -9" fill="none" stroke="url(#${id}silver)" stroke-width="7.5" stroke-linecap="round"/><circle cx="${s * 40}" cy="-36.5" r="4.8" fill="url(#${id}pearl)"/><circle cx="${s * 40}" cy="-17" r="5.2" fill="url(#${id}sapphire)"/><circle cx="${s * 40 - 1.6}" cy="-18.8" r="1.4" fill="#fff"/>`).join('')}
<rect x="-58" y="-12" width="116" height="12" rx="6" fill="url(#${id}silver)"/>
<rect x="-52" y="-10" width="70" height="2.6" rx="1.3" fill="#fff" opacity=".85"/>
${[-44, -30, -15, 15, 30, 44].map(x => `<circle cx="${x}" cy="-5.6" r="2.3" fill="url(#${id}ice)"/>`).join('')}
<rect x="-8" y="-42" width="16" height="27" rx="8" fill="url(#${id}pink)"/><ellipse cx="-3" cy="-36" rx="2.6" ry="3.8" fill="#fff" opacity=".8"/>
<path d="M0 -71L4.6 -61.4L15 -60.2L7.2 -53.2L9.4 -43L0 -48.2L-9.4 -43L-7.2 -53.2L-15 -60.2L-4.6 -61.4Z" fill="url(#${id}silverBall)" stroke="url(#${id}silverBall)" stroke-width="4" stroke-linejoin="round"/>
<circle cx="0" cy="-55" r="4.2" fill="url(#${id}pink)"/><circle cx="-1.3" cy="-56.4" r="1.2" fill="#fff"/>`,
};

// ---------- pendants: (0,0) is where they hang from, +y down ----------
const PENDANT = {
  // chunky gold medallion: ring of rubies round an embossed trophy with a "3"
  hat_trick_chain: id => `<rect x="-4.5" y="-3" width="9" height="11" rx="4.5" fill="url(#${id}gold)"/>
<circle cy="22" r="16" fill="url(#${id}goldBall)"/><circle cy="22" r="16" fill="url(#${id}shade)"/>
<circle cy="22" r="11.2" fill="url(#${id}gold)"/>
${Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2; return `<circle cx="${f(Math.sin(a) * 13.6)}" cy="${f(22 - Math.cos(a) * 13.6)}" r="1.7" fill="url(#${id}ruby)"/>`; }).join('')}
<path d="M-6 14.5H6V18.5Q6 23.5 1.8 24.6V27H4.6V29.6H-4.6V27H-1.8V24.6Q-6 23.5 -6 18.5Z" fill="#a86605" opacity=".85"/>
<text y="21.6" text-anchor="middle" font-size="6.4" font-weight="900" font-family="Mulish,Arial,sans-serif" fill="#ffe99a">3</text>
<ellipse cx="-6" cy="13" rx="4" ry="2.4" fill="#fff" opacity=".7" filter="url(#${id}glow)"/>`,
  // iced shield with a glossy flame
  unstoppable_chain: id => `<rect x="-4" y="-3" width="8" height="10" rx="4" fill="url(#${id}silver)"/>
<path d="M-14 7H14Q16 7 16 9.5V19Q16 30 0 36Q-16 30 -16 19V9.5Q-16 7 -14 7Z" fill="url(#${id}silver)"/>
${[[-11, 11], [-5, 11], [1, 11], [7, 11], [12, 12], [-13, 17], [13, 18], [-12, 23], [12, 24], [-8, 29], [8, 29], [0, 32.5]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.6" fill="url(#${id}ice)"/>`).join('')}
<path d="M0 12Q8 17.5 7 24Q6 30 0 30.6Q-6 30 -7 24Q-7.2 19.4 -2.6 16.4Q-2 20 1 20.6Q2.6 16 0 12Z" fill="url(#${id}flame)"/>
<path d="M0 21.4Q3 24 2.2 27Q1.2 28.8 0 28.8Q-2.4 28.4 -2.2 25.8Q-1.8 23.4 0 21.4Z" fill="#fff3c4"/>
<ellipse cx="-7" cy="11" rx="4" ry="2" fill="#fff" opacity=".8" filter="url(#${id}glow)"/>`,
  // big pearl and a glossy teardrop diamond
  flawless_pearls: id => `<circle cy="5.4" r="5.4" fill="url(#${id}pearl)"/><ellipse cx="-1.8" cy="3.6" rx="1.7" ry="1.1" fill="#fff"/>
<path d="M0 11.5Q9 21 9 26.5Q9 34 0 34Q-9 34 -9 26.5Q-9 21 0 11.5Z" fill="url(#${id}ice)"/>
<path d="M-4.5 22Q-3 18 0 15" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none"/>`,
  lightning_earrings: id => `<circle r="2.6" fill="url(#${id}goldBall)"/><path d="M1.8 1.5L-5 12H.2L-2.8 21.5L5.8 9.2H.8L4.1 1.5Z" fill="url(#${id}gold)" stroke="url(#${id}gold)" stroke-width="1.6" stroke-linejoin="round"/><path d="M1 3.5L-2.4 9" stroke="#fff" stroke-width="1.2" stroke-linecap="round" opacity=".8"/>`,
  banana_hoops: id => `<circle cy="8" r="7.6" fill="none" stroke="url(#${id}gold)" stroke-width="3.2"/><path d="M-4 6A5.2 5.2 0 0 1 2 2.6" stroke="#fff" stroke-width="1.1" fill="none" stroke-linecap="round" opacity=".8"/><path d="M-3.4 14.5Q-1 21.5 6.5 19.4Q2.8 18.6 1.2 15.6Q0 13.6 -.6 12.8Z" fill="#f1c232"/><path d="M-1.6 15.4Q0 18.4 3.4 19" stroke="#fff6c9" stroke-width="1" fill="none" stroke-linecap="round"/>`,
};

// ---------- the rig: physics + live SVG for one bot ----------
// Points every `gap` units along a polyline, with the direction there in degrees.
export function resample(pts, gap) {
  const out = [];
  let carry = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
    const d = Math.hypot(bx - ax, by - ay);
    if (!d) continue;
    const ang = Math.atan2(by - ay, bx - ax) * 180 / Math.PI;
    let t = carry;
    while (t <= d) { out.push([ax + (bx - ax) * t / d, ay + (by - ay) * t / d, ang]); t += gap; }
    carry = t - d;
  }
  return out;
}

export function createBlingRig(ids) {
  const outfit = cleanOutfit(ids);
  const world = createWorld();
  const parts = [];
  for (const id of outfit) {
    const { slot } = BY_ID[id];
    if (slot === 'head') parts.push({ id, slot, body: world.add(createHat()) });
    if (slot === 'neck') {
      const n = NECK[id];
      parts.push({ id, slot, body: world.add(createRope({ anchors: NECK_ANCHORS, length: n.length, nodes: NODES, heavy: { [MID]: n.heavy }, hug: chest })) });
    }
    if (slot === 'ears') {
      const e = EAR[id];
      for (const anchor of EARS) parts.push({ id, slot, body: world.add(createRope({ anchors: [anchor], length: e.length, nodes: 4, heavy: { 3: e.heavy }, damping: .985 })) });
    }
  }
  const id = `bl${uid++}`;
  let nodes = null;

  // Build the SVG once, then only move things each frame.
  function mount(svg) {
    let s = paints(id);
    parts.forEach((p, i) => {
      if (p.slot === 'head') s += `<ellipse data-k="${i}s" cx="${BOT.head[0]}" cy="${BOT.head[1] - 1}" rx="60" ry="6.5" fill="#2a0008" filter="url(#${id}soft)"/><g data-k="${i}">${HAT_ART[p.id](id)}</g>`;
      else if (p.slot === 'neck') {
        const link = { hat_trick_chain: 'cuban', unstoppable_chain: 'rope', flawless_pearls: 'pearl' }[p.id];
        const count = Math.ceil(NECK[p.id].length * 1.12 / NECK[p.id].gap) + 2;
        s += `<g data-k="${i}" filter="url(#${id}drop)">` + Array.from({ length: count }, (_, j) => {
          const kind = link === 'cuban' ? (j % 2 ? 'cubanSide' : 'cuban') : link === 'rope' ? (j % 3 === 1 ? 'ropeIce' : 'rope') : 'pearl';
          return `<use href="#${id}${kind}"/>`;
        }).join('') + `<g>${PENDANT[p.id](id)}</g></g>`;
      } else s += `<g data-k="${i}" filter="url(#${id}drop)"><path fill="none" stroke="url(#${id}gold)" stroke-width="1.4" stroke-linecap="round"/><g>${PENDANT[p.id](id)}</g></g>`;
    });
    svg.innerHTML = s;
    nodes = parts.map((p, i) => {
      const g = svg.querySelector(`[data-k="${i}"]`);
      return { g, shadow: svg.querySelector(`[data-k="${i}s"]`), uses: [...g.children].filter(c => c.tagName === 'use'), tail: g.lastElementChild, path: [...g.children].find(c => c.tagName === 'path') };
    });
    update();
  }

  function update() {
    if (!nodes) return;
    parts.forEach((p, i) => {
      const n = nodes[i];
      if (p.slot === 'head') {
        n.g.setAttribute('transform', `translate(${f(p.body.x)} ${f(p.body.y)}) rotate(${f(p.body.a)})`);
        n.shadow.setAttribute('opacity', f(.34 * Math.max(0, 1 - p.body.gap / 30))); // fades as the hat lifts off
      } else if (p.slot === 'neck') {
        const pts = p.body.points, chain = resample(pts, NECK[p.id].gap);
        const total = chain.length;
        n.uses.forEach((u, j) => {
          const l = chain[j];
          if (!l) { u.setAttribute('display', 'none'); return; }
          // links near the sides curve away round the body: smaller and darker
          const k = Math.min(1, Math.min(j, total - 1 - j) / 4);
          u.removeAttribute('display');
          u.setAttribute('transform', `translate(${f(l[0])} ${f(l[1])}) rotate(${f(l[2])}) scale(${f(.72 + .28 * k)})`);
          u.setAttribute('opacity', f(.45 + .55 * k));
        });
        const m = pts[MID], a = pts[MID - 1], b = pts[MID + 1];
        n.tail.setAttribute('transform', `translate(${f(m[0])} ${f(m[1] + 2)}) rotate(${f(Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI)}) scale(${PENDANT_SCALE})`);
      } else {
        const pts = p.body.points, a = pts[pts.length - 2], z = pts[pts.length - 1];
        n.path.setAttribute('d', `M${pts.map(q => `${f(q[0])} ${f(q[1])}`).join('L')}`);
        n.tail.setAttribute('transform', `translate(${f(z[0])} ${f(z[1])}) rotate(${f(-Math.atan2(z[0] - a[0], z[1] - a[1]) * 180 / Math.PI)})`);
      }
    });
  }

  return {
    outfit,
    parts,
    world,
    hat: parts.find(p => p.slot === 'head')?.id || null,
    wearsHat: parts.some(p => p.slot === 'head'),
    step(dt, pose) { world.advance(dt, pose); },
    mount,
    update,
  };
}

// Attach to a createGarageBot() handle: draws over the bot and follows its jumps.
export function wearBling(bot, ids, { reduced = false } = {}) {
  const layer = document.createElementNS(NS, 'svg');
  layer.setAttribute('class', 'gbot-bling');
  layer.setAttribute('viewBox', `0 0 ${bot.size[0]} ${bot.size[1]}`);
  layer.setAttribute('aria-hidden', 'true');
  layer.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none';
  bot.el.append(layer);
  let rig = null;
  const set = next => {
    rig = createBlingRig(next);
    bot.setBasket(!rig.wearsHat);
    rig.mount(layer);
  };
  set(ids);
  const off = bot.onFrame((dt, pose) => { if (!reduced && dt) rig.step(dt, pose); rig.update(); });
  return { set, get outfit() { return rig.outfit; }, get hat() { return rig.hat; }, remove() { off(); layer.remove(); bot.setBasket(true); } };
}

// ---------- truck trims ----------
// Only the hubs change (plus one small touch at most); the truck itself stays as it is.
const HUB = /<circle cx="(-?\d+)" cy="29" r="3.6" fill="#cfc7c1"\/>/g;
const spokes = (cx, n, r, colour, width) => `<path d="${Array.from({ length: n }, (_, i) => {
  const a = i / n * Math.PI * 2 - Math.PI / 2;
  return `M${cx} 29L${f(cx + Math.cos(a) * r)} ${f(29 + Math.sin(a) * r)}`;
}).join('')}" stroke="${colour}" stroke-width="${width}" stroke-linecap="round"/>`;

const TRIMS = {
  gold: { hub: (cx, id) => `<circle cx="${cx}" cy="29" r="6.4" fill="url(#${id}goldBall)"/>${spokes(cx, 5, 5, '#b97508', 1.4)}<circle cx="${cx}" cy="29" r="2" fill="#fff3c2"/>` },
  midnight: {
    hub: (cx, id) => `<circle cx="${cx}" cy="29" r="6.2" fill="#232a4a"/><circle cx="${cx}" cy="29" r="5.2" fill="none" stroke="#7fdcff" stroke-width="1.4" filter="url(#${id}glow)"/><circle cx="${cx}" cy="29" r="1.8" fill="#7fdcff"/>`,
    under: id => `<ellipse cx="-4" cy="37.5" rx="66" ry="3.2" fill="#7fdcff" opacity=".35" filter="url(#${id}soft)"/>`,
  },
  norway: { hub: cx => `<circle cx="${cx}" cy="29" r="6.2" fill="#ba0c2f"/><path d="M${cx - 6} 29H${cx + 6}M${cx - 1.6} 23V35" stroke="#fff" stroke-width="2.6"/><path d="M${cx - 6} 29H${cx + 6}M${cx - 1.6} 23V35" stroke="#00205b" stroke-width="1.2"/><circle cx="${cx}" cy="29" r="6.2" fill="none" stroke="#e8e2dc" stroke-width="1"/>` },
  galaxy: { hub: (cx, id) => `<circle cx="${cx}" cy="29" r="6.2" fill="#3d2a6b"/><path d="M${cx} 24.4l1.3 3 3.2.3-2.4 2.1.7 3.2-2.8-1.7-2.8 1.7.7-3.2-2.4-2.1 3.2-.3z" fill="url(#${id}goldBall)"/>` },
  flames: { hub: (cx, id) => `<circle cx="${cx}" cy="29" r="6.3" fill="url(#${id}silverBall)"/>${spokes(cx, 3, 5.6, '#8f98a6', 2.2)}<path d="M${cx} 26.2Q${cx + 2.4} 28 ${cx + 1.8} 30.2Q${cx + 1.2} 31.8 ${cx} 31.8Q${cx - 1.6} 31.6 ${cx - 1.8} 30.2Q${cx - 1.8} 28.8 ${cx - .6} 28Q${cx - .2} 29.2 ${cx + .4} 29.2Q${cx + .8} 27.6 ${cx} 26.2Z" fill="url(#${id}flame)"/>` },
  capital: { hub: (cx, id) => `<circle cx="${cx}" cy="29" r="6.3" fill="url(#${id}silverBall)"/><circle cx="${cx}" cy="29" r="4.2" fill="none" stroke="#3b77b8" stroke-width="1.4"/><circle cx="${cx}" cy="29" r="1.7" fill="#f1c232"/>` },
};

// skin: a TRUCK_SKINS id or null; hat: the bot's worn hat (a crown or tiara rides on the roof)
export function truckSkinArt(raw, skin = null, hat = null) {
  const look = cleanLook(raw);
  let art = truckArt(look);
  const id = `sk${uid++}`;
  const trim = TRIMS[skin];
  if (trim) art = (trim.under?.(id) || '') + art.replace(HUB, (_, cx) => trim.hub(Number(cx), id));
  if (HAT_ART[hat]) {
    const head = HEADS[look.head];
    const x = look.visor === 'lights' ? head.roof - 16 : head.roof; // roof lights keep their spot
    art += `<g transform="translate(${x} ${head.top + .5}) scale(.27)"><ellipse cy="-1" rx="56" ry="6" fill="#171412" opacity=".22"/>${HAT_ART[hat](id)}</g>`;
  }
  return (trim || HAT_ART[hat] ? paints(id) : '') + art;
}

export function truckSkinSvg(look, skin, hat = null, className = 'look-truck') {
  return `<svg xmlns="http://www.w3.org/2000/svg" class="${className}" viewBox="-88 -72 170 122" aria-hidden="true" focusable="false">${truckSkinArt(look, skin, hat)}</svg>`;
}

export { BOT, REST_POSE };
