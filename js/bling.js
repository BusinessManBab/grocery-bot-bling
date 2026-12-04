// Achievement bling: what the most notable achievements let a bot wear. Art is SVG
// in bot-crop units (see bling-physics.js), drawn in the garage bot's own look:
// chunky, rounded, glossy, no outlines, lit from the top left. A crown or tiara takes
// the basket's place and moves exactly like it; chains and earrings use bling-physics.js.
import { BOT, createRope, createWorld, REST_POSE } from './bling-physics.js';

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

const BY_ID = Object.fromEntries(BLING.map(b => [b.id, b]));

// Only claimed achievements unlock bling; one item per slot.
export function unlockedBling(claimedIds) {
  const have = new Set(claimedIds);
  return BLING.filter(b => have.has(b.achievement)).map(b => b.id);
}

export function cleanOutfit(ids) {
  const out = {};
  for (const id of ids || []) { const b = BY_ID[id]; if (b && !out[b.slot]) out[b.slot] = id; }
  return Object.values(out);
}

// ---------- geometry ----------
// Necklaces go round the bot's neck: from behind the body low on the sides, over the
// round belly well under the face, the pendant dangling near the bottom like a
// rapper's chain. chest(x) is the belly bulge the chain drapes over.
export const NECK_ANCHORS = [[14, 212], [210, 212]];
const smoothstep = t => t * t * (3 - 2 * t);
export const chest = x => 212 + 24 * smoothstep(Math.max(0, Math.min(1, (94 - Math.abs(x - 112)) / 40)));
export const NECK = {
  hat_trick_chain: { length: 211, heavy: 5, gap: 7.2 },
  unstoppable_chain: { length: 211, heavy: 4, gap: 6.4 },
  flawless_pearls: { length: 210.5, heavy: 3, gap: 10.5 },
};
// the body's front edge reaches y 276 in the sprite; pendants stop short of it
export const BODY_BOTTOM = 274;
const EARS = [[17, 158], [207, 158]];
const EAR = { lightning_earrings: { length: 14, heavy: 2 }, banana_hoops: { length: 10, heavy: 2.5 } };
export const NODES = 25, MID = 12;
// pendants are drawn at this scale; the tallest (the medallion) then hangs about 26 units
export const PENDANT_SCALE = .62, PENDANT_DROP = 2 + 38 * PENDANT_SCALE;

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
// Drawn straight in bot-crop units over the basket's own footprint (rim 38-184 at
// y 52-68, tub tapering to 57-165 at y 120, handle up to y 5), so they are the
// basket's size, sit where it sits and borrow its shapes: the thick rounded rim,
// the tapered tub and its pill-shaped slots, the big round handle.
const TUB = 'M41 68H183L167.5 115.5Q166 120 161 120H63Q58 120 56.5 115.5Z';
const PRONGS = [[48, 26, 17], [80, 37, 15.5], [112, 48, 17], [144, 37, 15.5], [176, 26, 17]];
const prong = (x, h, w) => `M${x - w} 56Q${x - w * .42} ${56 - h * .5} ${x} ${56 - h}Q${x + w * .42} ${56 - h * .5} ${x + w} 56Z`;
const SLOTS = [[78, 11, 28], [112, 13, 31], [146, 11, 28]];

export const HAT_ART = {
  // gold crown: the basket's tub and rim in gold, rubies and sapphires where the
  // slots are, five soft prongs with ball tips where the handle would be
  dynasty_crown: id => {
    const prongs = PRONGS.map(([x, h, w]) => prong(x, h, w)).join('');
    return `
<path d="${prongs}" fill="url(#${id}gold)"/><path d="${prongs}" fill="url(#${id}shade)"/>
${PRONGS.map(([x, h]) => `<circle cx="${x}" cy="${56 - h}" r="8.5" fill="url(#${id}goldBall)"/><ellipse cx="${x - 2.6}" cy="${52.6 - h}" rx="2.8" ry="1.9" fill="#fff" opacity=".85"/>`).join('')}
<path d="${TUB}" fill="url(#${id}gold)"/><path d="${TUB}" fill="url(#${id}shade)"/>
${SLOTS.map(([x, w, h]) => `<rect x="${x - w / 2 - 2}" y="${94 - h / 2 - 2}" width="${w + 4}" height="${h + 4}" rx="${w / 2 + 2}" fill="#9a5d05" opacity=".5"/><rect x="${x - w / 2}" y="${94 - h / 2}" width="${w}" height="${h}" rx="${w / 2}" fill="url(#${id}${x === 112 ? 'ruby' : 'sapphire'})"/><ellipse cx="${f(x - w * .2)}" cy="${f(94 - h * .27)}" rx="${f(w * .18)}" ry="${f(h * .12)}" fill="#fff" opacity=".85"/>`).join('')}
<rect x="36" y="51" width="152" height="18" rx="9" fill="url(#${id}goldLip)"/><rect x="36" y="51" width="152" height="18" rx="9" fill="url(#${id}shade)"/>
<path d="M46 56.5Q80 54 118 55" stroke="#fff" stroke-width="3.6" stroke-linecap="round" fill="none" opacity=".7" filter="url(#${id}glow)"/>
<path d="M50 76L60 110" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".35" filter="url(#${id}glow)"/>`;
  },
  // silver tiara: a band on the rim and the basket's big round handle as the arch,
  // with an inner arch, a pink pill gem and a soft star on top
  galaxy_tiara: id => `
<path d="M66 104V60A46 46 0 0 1 158 60V104" fill="none" stroke="#8f98a6" stroke-width="17" stroke-linecap="round" transform="translate(0 1.6)" opacity=".45"/>
<path d="M66 104V60A46 46 0 0 1 158 60V104" fill="none" stroke="url(#${id}silver)" stroke-width="16" stroke-linecap="round"/>
<path d="M69 70Q70 26 108 18" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round" opacity=".85"/>
<path d="M86 104V78A26 26 0 0 1 138 78V104" fill="none" stroke="url(#${id}silver)" stroke-width="8" stroke-linecap="round"/>
<rect x="102" y="70" width="20" height="34" rx="10" fill="url(#${id}pink)"/><ellipse cx="108" cy="78" rx="3.2" ry="5" fill="#fff" opacity=".8"/>
${[66, 158].map(x => `<circle cx="${x}" cy="66" r="7" fill="url(#${id}sapphire)"/><circle cx="${x - 2}" cy="63.6" r="1.9" fill="#fff"/>`).join('')}
<rect x="44" y="100" width="136" height="20" rx="10" fill="url(#${id}silver)"/>
<rect x="52" y="103" width="84" height="3.6" rx="1.8" fill="#fff" opacity=".9"/>
${[58, 75, 92, 132, 149, 166].map(x => `<circle cx="${x}" cy="112" r="3.4" fill="url(#${id}ice)"/>`).join('')}
<circle cx="112" cy="112" r="5" fill="url(#${id}pink)"/>
<path d="M112 -6L118.6 7.4L133.4 9.2L122.4 19L125.6 33.6L112 26.2L98.4 33.6L101.6 19L90.6 9.2L105.4 7.4Z" fill="url(#${id}silverBall)" stroke="url(#${id}silverBall)" stroke-width="5" stroke-linejoin="round"/>
<circle cx="112" cy="16" r="5.6" fill="url(#${id}pink)"/><circle cx="110.2" cy="14" r="1.7" fill="#fff"/>`,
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
  const hat = outfit.find(id => BY_ID[id].slot === 'head') || null;
  for (const id of outfit) {
    const { slot } = BY_ID[id];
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
      if (p.slot === 'neck') {
        const link = { hat_trick_chain: 'cuban', unstoppable_chain: 'rope', flawless_pearls: 'pearl' }[p.id];
        const count = Math.ceil(NECK[p.id].length * 1.12 / NECK[p.id].gap) + 2;
        // pearls are strung on a fine gold chain that shows between them
        const string = link === 'pearl' ? `<path fill="none" stroke="#9a5d05" stroke-width="2.6" stroke-linecap="round"/><path fill="none" stroke="url(#${id}goldLip)" stroke-width="1.6" stroke-dasharray="1.6 1.2" stroke-linecap="round"/>` : '';
        s += `<g data-k="${i}" filter="url(#${id}drop)">${string}` + Array.from({ length: count }, (_, j) => {
          const kind = link === 'cuban' ? (j % 2 ? 'cubanSide' : 'cuban') : link === 'rope' ? (j % 3 === 1 ? 'ropeIce' : 'rope') : 'pearl';
          return `<use href="#${id}${kind}"/>`;
        }).join('') + `<g>${PENDANT[p.id](id)}</g></g>`;
      } else s += `<g data-k="${i}" filter="url(#${id}drop)"><path fill="none" stroke="url(#${id}gold)" stroke-width="1.4" stroke-linecap="round"/><g>${PENDANT[p.id](id)}</g></g>`;
    });
    svg.innerHTML = s;
    nodes = parts.map((p, i) => {
      const g = svg.querySelector(`[data-k="${i}"]`);
      return { g, uses: [...g.children].filter(c => c.tagName === 'use'), tail: g.lastElementChild, paths: [...g.children].filter(c => c.tagName === 'path') };
    });
    update();
  }

  function update() {
    if (!nodes) return;
    parts.forEach((p, i) => {
      const n = nodes[i];
      if (p.slot === 'neck') {
        const pts = p.body.points, chain = resample(pts, NECK[p.id].gap);
        const d = `M${pts.map(q => `${f(q[0])} ${f(q[1])}`).join('L')}`;
        for (const path of n.paths) path.setAttribute('d', d);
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
        n.paths[0].setAttribute('d', `M${pts.map(q => `${f(q[0])} ${f(q[1])}`).join('L')}`);
        n.tail.setAttribute('transform', `translate(${f(z[0])} ${f(z[1])}) rotate(${f(-Math.atan2(z[0] - a[0], z[1] - a[1]) * 180 / Math.PI)})`);
      }
    });
  }

  return {
    outfit,
    parts,
    world,
    hat,
    // the crown or tiara as its own full-size SVG, for the bot's basket slot
    hatSvg() {
      if (!hat) return '';
      return `<svg xmlns="${NS}" class="gbot-hat" viewBox="0 0 ${BOT.size[0]} ${BOT.size[1]}" aria-hidden="true" style="position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none">${paints(`${id}h`)}${HAT_ART[hat](`${id}h`)}</svg>`;
    },
    step(dt, pose) { world.advance(dt, pose); },
    mount,
    update,
  };
}

// Attach to a createGarageBot() handle: a crown or tiara replaces the basket and moves
// exactly like it; chains and earrings draw over the bot and follow its jumps.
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
    const holder = document.createElement('div');
    holder.innerHTML = rig.hatSvg();
    bot.setHat(holder.firstElementChild);
    rig.mount(layer);
  };
  set(ids);
  const off = bot.onFrame((dt, pose) => { if (!reduced && dt) rig.step(dt, pose); rig.update(); });
  return { set, get outfit() { return rig.outfit; }, get hat() { return rig.hat; }, remove() { off(); layer.remove(); bot.setHat(null); } };
}

export { BOT, REST_POSE };
