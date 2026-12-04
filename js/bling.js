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
export const NECK_ANCHORS = [[13, 227], [211, 227]];
const smoothstep = t => t * t * (3 - 2 * t);
export const chest = x => 227 + 22 * smoothstep(Math.max(0, Math.min(1, (95 - Math.abs(x - 112)) / 40)));
export const NECK = {
  hat_trick_chain: { length: 211, heavy: 5, gap: 8 },
  unstoppable_chain: { length: 211, heavy: 4, gap: 7 },
  flawless_pearls: { length: 211, heavy: 3, gap: 11 },
};
// the body's front edge reaches y 276 in the sprite and the floor is just below:
// a pendant may dangle right down to it, not through it
export const BODY_BOTTOM = 284;
const EARS = [[17, 158], [207, 158]];
const EAR = { lightning_earrings: { length: 16, heavy: 2 }, banana_hoops: { length: 12, heavy: 2.5 } };
export const EAR_SCALE = 1.45;
export const NODES = 25, MID = 12;
// pendants are drawn at this scale; the tallest (the medallion) then hangs about 23 units
export const PENDANT_SCALE = .55, PENDANT_DROP = 2 + 38 * PENDANT_SCALE;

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
${lin('goldCyl', [[0, '#7a4604'], [.1, '#c27d0c'], [.26, '#ffe9a0'], [.36, '#ffd04e'], [.62, '#e9a01c'], [.86, '#a9690a'], [1, '#6e3e03']], 1, 0)}
${lin('cone', [[0, '#9a5d05'], [.3, '#fff0b0'], [.45, '#ffd04e'], [.8, '#c27d0c'], [1, '#7a4604']], 1, 0)}
${lin('goldDark', [[0, '#e0a12a'], [1, '#7a4604']])}
${rad('goldBallDark', [[0, '#f6d27a'], [.5, '#c98a12'], [1, '#6e3e03']])}
${rad('inside', [[0, '#2e1902'], [.7, '#4f2c04'], [1, '#8a5106']], .5, .35, .7)}
${lin('ao', [[0, '#3a1e00', 0], [.55, '#3a1e00', 0], [1, '#3a1e00', .38]])}
${lin('bevel', [[0, '#fff6cf'], [.45, '#f2b52c'], [1, '#7a4604']], 1, 1)}
${lin('recess', [[0, '#8e5405'], [.55, '#e3a020'], [1, '#ffe59a']], 1, 1)}
${lin('silverBevel', [[0, '#ffffff'], [.5, '#cfd5de'], [1, '#6d7684']], 1, 1)}
${lin('silverRecess', [[0, '#7d8694'], [.6, '#d6dbe3'], [1, '#ffffff']], 1, 1)}
${lin('banana', [[0, '#fff4b0'], [.45, '#f6cd3c'], [1, '#c48610']])}
${lin('flame', [[0, '#ffe27a'], [.45, '#ff9b2e'], [1, '#d9431b']])}
<filter id="${id}soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.4"/></filter>
<filter id="${id}glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.1"/></filter>
<filter id="${id}drop" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="2" stdDeviation="1.6" flood-color="#2a0008" flood-opacity=".38"/></filter>
${links(id)}
</defs>`;
}

// one chain link of each kind, centred, pointing along +x. Each has a darker copy
// under it for thickness and a hole whose lower inner edge catches the light.
const links = id => `
<g id="${id}cuban"><rect x="-6.2" y="-4.2" width="12.4" height="9.8" rx="4.9" fill="#6e3e03"/><rect x="-6.2" y="-5.4" width="12.4" height="9.8" rx="4.9" fill="url(#${id}gold)"/><rect x="-3.2" y="-2.1" width="6.4" height="3.2" rx="1.6" fill="#3d2203"/><path d="M-2.4 .9H2.4" stroke="#ffe07a" stroke-width=".9" stroke-linecap="round"/><path d="M-4.4 -4H1.6" stroke="#fff" stroke-width="1.3" stroke-linecap="round" opacity=".9"/></g>
<g id="${id}cubanSide"><rect x="-5.8" y="-2.3" width="11.6" height="6" rx="3" fill="#6e3e03"/><rect x="-5.8" y="-3.4" width="11.6" height="6" rx="3" fill="url(#${id}gold)"/><path d="M-3.8 -2.2H2.4" stroke="#fff" stroke-width="1.1" stroke-linecap="round" opacity=".85"/><path d="M-3.4 1.6H3.4" stroke="#8e5405" stroke-width=".8" stroke-linecap="round" opacity=".7"/></g>
<g id="${id}rope"><rect x="-5" y="-3.4" width="10" height="8" rx="3.8" fill="#5f6874"/><rect x="-5" y="-4.4" width="10" height="8" rx="3.8" fill="url(#${id}silver)"/><rect x="-2.4" y="-1.6" width="4.8" height="2.5" rx="1.25" fill="#4a525d"/><path d="M-2 .6H2" stroke="#fff" stroke-width=".8" stroke-linecap="round"/><path d="M-3.4 -3.2H1" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/></g>
<g id="${id}ropeIce"><rect x="-5" y="-3.4" width="10" height="8" rx="3.8" fill="#5f8aa6"/><rect x="-5" y="-4.4" width="10" height="8" rx="3.8" fill="url(#${id}ice)"/><path d="M-2.6 -.4L0 -3L2.6 -.4L0 2.2Z" fill="#fff" opacity=".9"/><path d="M0 -3V2.2M-2.6 -.4H2.6" stroke="#9fd2ee" stroke-width=".5"/></g>
<g id="${id}pearl"><ellipse cx=".6" cy="1.2" rx="5" ry="4.6" fill="#8d7b68" opacity=".45"/><circle r="5" fill="url(#${id}pearl)"/><circle r="4.6" fill="none" stroke="#f3d6e6" stroke-width=".7" opacity=".6"/><ellipse cx="-1.7" cy="-2" rx="1.7" ry="1.1" fill="#fff"/><path d="M-2.6 2.8Q0 4.2 2.6 2.8" stroke="#fff" stroke-width=".7" fill="none" opacity=".55"/></g>`;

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
    const back = [[64, 22], [96, 28], [128, 28], [160, 22]];
    const front = PRONGS.map(([x, h, w]) => prong(x, h, w)).join('');
    const ring = (cx, cy, rx, ry) => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`;
    // gems follow the round band: narrower and further in towards the sides
    const gems = [[60, 5, 22], [82, 9.5, 27], [112, 13.5, 31], [142, 9.5, 27], [164, 5, 22]];
    return `
${back.map(([x, h]) => `<path d="M${x - 11} 52Q${x - 4.5} ${52 - h * .5} ${x} ${52 - h}Q${x + 4.5} ${52 - h * .5} ${x + 11} 52Z" fill="url(#${id}goldDark)"/><circle cx="${x}" cy="${52 - h}" r="6" fill="url(#${id}goldBallDark)"/>`).join('')}
<path d="${ring(112, 57, 72, 8.5)}" fill="url(#${id}inside)"/>
<path d="${front}" fill="url(#${id}cone)"/>
${PRONGS.map(([x, h, w]) => `<path d="M${x - w * .55} 58Q${x - w * .3} ${56 - h * .45} ${x - 1.4} ${60 - h}" stroke="#fff" stroke-width="2.2" stroke-linecap="round" fill="none" opacity=".55"/>`).join('')}
${PRONGS.map(([x, h]) => `<circle cx="${x + 1.2}" cy="${57.6 - h}" r="8.5" fill="#6e3e03" opacity=".6"/><circle cx="${x}" cy="${56 - h}" r="8.5" fill="url(#${id}goldBall)"/><ellipse cx="${x - 2.8}" cy="${52.4 - h}" rx="2.9" ry="2" fill="#fff"/>`).join('')}
<path d="${TUB}" fill="url(#${id}goldCyl)"/><path d="${TUB}" fill="url(#${id}ao)"/>
<path d="M60 116Q112 122 164 116" stroke="#ffd87a" stroke-width="1.6" fill="none" opacity=".7"/>
${gems.map(([x, w, h], i) => `<rect x="${x - w / 2 - 2.2}" y="${94 - h / 2 - 2.2}" width="${w + 4.4}" height="${h + 4.4}" rx="${w / 2 + 2.2}" fill="url(#${id}bevel)"/><rect x="${x - w / 2}" y="${94 - h / 2}" width="${w}" height="${h}" rx="${w / 2}" fill="url(#${id}${i === 2 ? 'ruby' : 'sapphire'})"/><rect x="${f(x - w * .3)}" y="${f(94 - h * .34)}" width="${f(w * .6)}" height="${f(h * .5)}" rx="${f(w * .3)}" fill="#fff" opacity=".22"/><path d="M${f(x - w / 2 + .8)} ${94}L${x} ${f(94 + h / 2 - 1)}L${f(x + w / 2 - .8)} ${94}" stroke="#000" stroke-width=".6" fill="none" opacity=".25"/><ellipse cx="${f(x - w * .2)}" cy="${f(94 - h * .3)}" rx="${f(w * .16)}" ry="${f(h * .1)}" fill="#fff"/>`).join('')}
<path d="${ring(112, 57, 78, 11)}${ring(112, 57, 70.5, 8)}" fill="url(#${id}goldLip)" fill-rule="evenodd"/>
<path d="M34 57a78 11 0 0 0 156 0v9a78 11 0 0 1 -156 0Z" fill="url(#${id}goldCyl)"/>
<path d="M38 60a74 10 0 0 0 148 0" stroke="#fff6cf" stroke-width="1.8" fill="none" opacity=".8"/>
<path d="M44 52a70 6 0 0 1 60 -5" stroke="#fff" stroke-width="2.4" stroke-linecap="round" fill="none" opacity=".8" filter="url(#${id}glow)"/>
<path d="M63 74L71 112" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".4" filter="url(#${id}glow)"/>`;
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
  // chunky gold coin: you see its edge, a bevelled rim, a recessed face with an
  // embossed trophy and "3", and a ring of ruby beads
  hat_trick_chain: id => `<rect x="-5" y="-4" width="10" height="13" rx="5" fill="none" stroke="#6e3e03" stroke-width="3.6" transform="translate(.6 .8)"/><rect x="-5" y="-4" width="10" height="13" rx="5" fill="none" stroke="url(#${id}bevel)" stroke-width="3.4"/>
<circle cx="2" cy="25" r="16" fill="#5a3204"/><circle cx="1" cy="23.6" r="16" fill="#a86605"/>
<circle cy="22" r="16" fill="url(#${id}goldBall)"/>
<circle cy="22" r="13.8" fill="none" stroke="url(#${id}bevel)" stroke-width="3.6"/>
<circle cy="22" r="11.6" fill="url(#${id}recess)"/>
${Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2, x = Math.sin(a) * 13.8, y = 22 - Math.cos(a) * 13.8; return `<circle cx="${f(x + .4)}" cy="${f(y + .5)}" r="2" fill="#4a0010" opacity=".6"/><circle cx="${f(x)}" cy="${f(y)}" r="2" fill="url(#${id}ruby)"/><circle cx="${f(x - .6)}" cy="${f(y - .7)}" r=".6" fill="#fff"/>`; }).join('')}
<path d="M-6 14.5H6V18.5Q6 23.5 1.8 24.6V27H4.6V29.6H-4.6V27H-1.8V24.6Q-6 23.5 -6 18.5Z" fill="#6e3e03" transform="translate(.8 1)"/>
<path d="M-6 14.5H6V18.5Q6 23.5 1.8 24.6V27H4.6V29.6H-4.6V27H-1.8V24.6Q-6 23.5 -6 18.5Z" fill="url(#${id}goldBall)"/>
<text x=".5" y="22.2" text-anchor="middle" font-size="6.4" font-weight="900" font-family="Mulish,Arial,sans-serif" fill="#6e3e03">3</text>
<text y="21.6" text-anchor="middle" font-size="6.4" font-weight="900" font-family="Mulish,Arial,sans-serif" fill="#fff2b0">3</text>
<path d="M-9 10.5l1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1z" fill="#fff"/>`,
  // thick iced shield: edge, bevel, recessed face, a raised glossy flame
  unstoppable_chain: id => `<rect x="-4.5" y="-3" width="9" height="11" rx="4.5" fill="none" stroke="url(#${id}silverBevel)" stroke-width="3"/>
<path d="M-14 7H14Q16 7 16 9.5V19Q16 30 0 36Q-16 30 -16 19V9.5Q-16 7 -14 7Z" fill="#4a525d" transform="translate(1.6 2.4)"/>
<path d="M-14 7H14Q16 7 16 9.5V19Q16 30 0 36Q-16 30 -16 19V9.5Q-16 7 -14 7Z" fill="url(#${id}silverBevel)"/>
<path d="M-10.5 10.5H10.5Q12 10.5 12 12.4V19Q12 27 0 31.6Q-12 27 -12 19V12.4Q-12 10.5 -10.5 10.5Z" fill="url(#${id}silverRecess)"/>
${[[-13, 9], [-6, 8.6], [0, 8.6], [6, 8.6], [13, 9], [-14, 15], [14, 15], [-13.6, 21], [13.6, 21], [-10, 28], [10, 28], [0, 34]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.5" fill="url(#${id}ice)"/><circle cx="${x - .4}" cy="${y - .5}" r=".5" fill="#fff"/>`).join('')}
<path d="M0 12Q8 17.5 7 24Q6 30 0 30.6Q-6 30 -7 24Q-7.2 19.4 -2.6 16.4Q-2 20 1 20.6Q2.6 16 0 12Z" fill="#8a2a0c" transform="translate(1 1.2)"/>
<path d="M0 12Q8 17.5 7 24Q6 30 0 30.6Q-6 30 -7 24Q-7.2 19.4 -2.6 16.4Q-2 20 1 20.6Q2.6 16 0 12Z" fill="url(#${id}flame)"/>
<path d="M0 21.4Q3 24 2.2 27Q1.2 28.8 0 28.8Q-2.4 28.4 -2.2 25.8Q-1.8 23.4 0 21.4Z" fill="#fff3c4"/>
<path d="M-4.6 22Q-4.4 18.6 -1.8 16.8" stroke="#fff" stroke-width="1.2" stroke-linecap="round" fill="none" opacity=".8"/>`,
  // big pearl and a faceted diamond drop
  flawless_pearls: id => `<circle cx=".8" cy="6.4" r="6" fill="#8d7b68" opacity=".45"/><circle cy="5.4" r="6" fill="url(#${id}pearl)"/><ellipse cx="-2" cy="3.4" rx="1.9" ry="1.2" fill="#fff"/>
<path d="M0 12L9.5 22L0 36L-9.5 22Z" fill="#5d8fae" transform="translate(1.2 1.4)" opacity=".6"/>
<path d="M0 12L9.5 22L0 36L-9.5 22Z" fill="#cfefff"/>
<path d="M0 12L-9.5 22H-3.2Z" fill="#ffffff"/><path d="M0 12L-3.2 22H3.2Z" fill="#e8f8ff"/><path d="M0 12L3.2 22H9.5Z" fill="#a9d8f2"/>
<path d="M-9.5 22L0 36L-3.2 22Z" fill="#bfe6fb"/><path d="M-3.2 22L0 36L3.2 22Z" fill="#8fc8e8"/><path d="M3.2 22L0 36L9.5 22Z" fill="#6aaed6"/>
<path d="M-6 21.4l.8-2.2" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>`,
  lightning_earrings: id => `<circle cx=".5" cy=".6" r="3.2" fill="#6e3e03" opacity=".6"/><circle r="3.2" fill="url(#${id}goldBall)"/><circle cx="-1" cy="-1.1" r=".9" fill="#fff"/>
<path d="M1.8 2.5L-5 13H.2L-2.8 22.5L5.8 10.2H.8L4.1 2.5Z" fill="#6e3e03" stroke="#6e3e03" stroke-width="1.6" stroke-linejoin="round" transform="translate(1.4 1.2)"/>
<path d="M1.8 2.5L-5 13H.2L-2.8 22.5L5.8 10.2H.8L4.1 2.5Z" fill="url(#${id}cone)" stroke="url(#${id}cone)" stroke-width="1.6" stroke-linejoin="round"/>
<path d="M1.6 3.8L-3.4 11.6M-1.2 17.6L-2 20.6" stroke="#fff" stroke-width="1.1" stroke-linecap="round" opacity=".9"/>`,
  banana_hoops: id => `<circle cx=".7" cy="9" r="8" fill="none" stroke="#6e3e03" stroke-width="4" opacity=".7"/>
<circle cy="8" r="8" fill="none" stroke="url(#${id}goldCyl)" stroke-width="3.6"/>
<path d="M-5.6 3.4A8 8 0 0 1 1.4 .2" stroke="#fff" stroke-width="1.2" fill="none" stroke-linecap="round"/>
<path d="M6.6 11A8 8 0 0 1 1 15.9" stroke="#7a4604" stroke-width="1" fill="none" stroke-linecap="round" opacity=".7"/>
<path d="M-3.4 14.5Q-1 21.5 6.5 19.4Q2.8 18.6 1.2 15.6Q0 13.6 -.6 12.8Z" fill="#9a6a08" transform="translate(.7 .8)"/>
<path d="M-3.4 14.5Q-1 21.5 6.5 19.4Q2.8 18.6 1.2 15.6Q0 13.6 -.6 12.8Z" fill="url(#${id}banana)"/>
<path d="M-1.8 15.4Q0 18.4 3.4 19" stroke="#fffbe0" stroke-width="1" fill="none" stroke-linecap="round"/><circle cx="6.4" cy="19.3" r=".9" fill="#5a3a12"/>`,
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
        const shadow = `<path fill="none" stroke="#2a0008" stroke-opacity=".3" stroke-width="9" stroke-linecap="round" transform="translate(1.5 4.5)" filter="url(#${id}soft)"/>`;
        s += `<g data-k="${i}">${shadow}${string}` + Array.from({ length: count }, (_, j) => {
          const kind = link === 'cuban' ? (j % 2 ? 'cubanSide' : 'cuban') : link === 'rope' ? (j % 3 === 1 ? 'ropeIce' : 'rope') : 'pearl';
          return `<use href="#${id}${kind}"/>`;
        }).join('') + `<g filter="url(#${id}drop)">${PENDANT[p.id](id)}</g></g>`;
      } else s += `<g data-k="${i}" filter="url(#${id}drop)"><path fill="none" stroke="#6e3e03" stroke-width="2.2" stroke-linecap="round"/><path fill="none" stroke="url(#${id}goldLip)" stroke-width="1.3" stroke-linecap="round"/><g>${PENDANT[p.id](id)}</g></g>`;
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
        const d = `M${pts.map(q => `${f(q[0])} ${f(q[1])}`).join('L')}`;
        for (const path of n.paths) path.setAttribute('d', d);
        n.tail.setAttribute('transform', `translate(${f(z[0])} ${f(z[1])}) rotate(${f(-Math.atan2(z[0] - a[0], z[1] - a[1]) * 180 / Math.PI)}) scale(${EAR_SCALE})`);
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
