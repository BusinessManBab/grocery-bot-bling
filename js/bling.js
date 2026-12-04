// Achievement bling: what the most notable achievements let a bot wear, and the
// truck skins they unlock. Art is plain SVG in bot-crop units (see bling-physics.js);
// motion comes from bling-physics.js, so it hangs, swings and floats on a jump.
import { BOT, createHat, createRope, createWorld, REST_POSE } from './bling-physics.js';
import { COLORS, SHELL, truckArt, cleanLook } from './looks.js';

// slot: head replaces the basket; neck and ears stack (one each).
export const BLING = [
  { id: 'dynasty_crown', slot: 'head', achievement: 'ten_wins', name: 'Dynasty Crown', blurb: 'Grocery Dynasty: win 6 ranked lobbies.' },
  { id: 'galaxy_tiara', slot: 'head', achievement: 'galaxy', name: 'Galaxy Tiara', blurb: 'Grocery Galaxy: 21,000 points in one ranked game.' },
  { id: 'hat_trick_chain', slot: 'neck', achievement: 'hat_trick', name: 'Hat-Trick Cuban Chain', blurb: 'Hat-Trick Hauler: 3 ranked wins in a row.' },
  { id: 'unstoppable_chain', slot: 'neck', achievement: 'unstoppable', name: 'Unstoppable Rope Chain', blurb: 'Unstoppable Conveyor: 8 ticks in a row with a delivery.' },
  { id: 'flawless_pearls', slot: 'neck', achievement: 'clean_sheet', name: 'Flawless Pearls', blurb: 'Clean Sheet: 10+ deliveries, nothing missed or rejected.' },
  { id: 'lightning_earrings', slot: 'ears', achievement: 'light_speed', name: 'Lightning Earrings', blurb: 'Speed of Light Delivery: first order inside 7 minutes.' },
  { id: 'banana_hoops', slot: 'ears', achievement: 'photo_finish', name: 'By-a-Banana Hoops', blurb: 'Photo Finish: win by 1–250 points.' },
];

export const TRUCK_SKINS = [
  { id: 'gold', achievement: 'twenty_grand', name: '24-Karat Hauler', blurb: 'Twenty Grand Groceries: over 20,000 points in a game.' },
  { id: 'midnight', achievement: 'midnight_marathon', name: 'Midnight Marathon', blurb: '42 orders after 20:00 in one game.' },
  { id: 'norway', achievement: 'seven_town_sweep', name: 'Pride of Norway', blurb: 'Seven-Town Sweep: 12,000 points in every ranked town.' },
  { id: 'galaxy', achievement: 'galaxy', name: 'Grocery Galaxy', blurb: '21,000 points in one ranked game.' },
  { id: 'flames', achievement: 'ten_k_km', name: 'Road Warrior Flames', blurb: 'Drive 5,000 km in total.' },
  { id: 'capital', achievement: 'oslo_overdrive', name: 'Capital Courier', blurb: 'Karl Johan Overdrive: over 20,000 points in Oslo.' },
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

// ---------- geometry of each wearable ----------
const SHOULDERS = [[48, 119], [176, 119]];
const EARS = [[17, 158], [207, 158]];
const NECK = {
  hat_trick_chain: { length: 140, heavy: 6 },
  unstoppable_chain: { length: 141, heavy: 4 },
  flawless_pearls: { length: 139, heavy: 3 },
};
const EAR = { lightning_earrings: { length: 14, heavy: 2 }, banana_hoops: { length: 10, heavy: 2.5 } };
const NODES = 19, MID = 9;

// ---------- art ----------
let uid = 0;
const f = n => n.toFixed(2);

function defs(id) {
  return `<defs>
<linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".35" stop-color="#f6c945"/><stop offset=".7" stop-color="#d79a12"/><stop offset="1" stop-color="#9c6a05"/></linearGradient>
<linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#d7dce3"/><stop offset="1" stop-color="#8d96a3"/></linearGradient>
<radialGradient id="${id}p" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#f3ece2"/><stop offset="1" stop-color="#c9bfb2"/></radialGradient>
<filter id="${id}d" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="1.6" stdDeviation="1.4" flood-color="#2a0008" flood-opacity=".35"/></filter>
</defs>`;
}

const HAT_ART = {
  dynasty_crown: id => `<path d="M-38 0V-13L-42 -41L-25 -23L-12 -49L0 -27L12 -49L25 -23L42 -41L38 -13V0Z" fill="url(#${id}g)" stroke="#8a5a00" stroke-width="1.6" stroke-linejoin="round"/>
<rect x="-39" y="-13" width="78" height="13" rx="3" fill="url(#${id}g)" stroke="#8a5a00" stroke-width="1.4"/>
${[[-42, -41], [-12, -49], [12, -49], [42, -41]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.6" fill="#fff6cc" stroke="#8a5a00" stroke-width="1.1"/>`).join('')}
<ellipse cx="0" cy="-6.5" rx="5.5" ry="4.6" fill="#c8102e" stroke="#7a0012" stroke-width="1"/><ellipse cx="-1.6" cy="-8" rx="1.6" ry="1.1" fill="#fff" opacity=".8"/>
<circle cx="-23" cy="-6.5" r="3.4" fill="#3b77b8" stroke="#1d3f66"/><circle cx="23" cy="-6.5" r="3.4" fill="#3b77b8" stroke="#1d3f66"/>
<path d="M-30 -30L-28 -16M-6 -34L-5 -18" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".55"/>`,
  galaxy_tiara: id => `<path d="M-44 3Q0 -11 44 3" fill="none" stroke="url(#${id}s)" stroke-width="5" stroke-linecap="round"/>
<path d="M-36 -1Q-30 -16 -20 -7Q-12 -26 0 -21Q12 -26 20 -7Q30 -16 36 -1" fill="none" stroke="url(#${id}s)" stroke-width="2.6" stroke-linejoin="round"/>
<path d="M0 -50L4.4 -38.5L16.6 -38L7 -30.4L10.3 -18.6L0 -25.4L-10.3 -18.6L-7 -30.4L-16.6 -38L-4.4 -38.5Z" fill="url(#${id}s)" stroke="#6f7680" stroke-width="1.2" stroke-linejoin="round"/>
<circle cx="0" cy="-31.5" r="4.6" fill="#e05fa4" stroke="#8c1d5c"/><circle cx="-1.3" cy="-33" r="1.3" fill="#fff"/>
${[[-24, -14, 2.6], [24, -14, 2.6], [-36, -6, 2], [36, -6, 2], [-12, -19, 1.9], [12, -19, 1.9]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#bfe7ff" stroke="#5d7a91" stroke-width=".8"/>`).join('')}
<path d="M-27 -32l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6zM27 -32l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6z" fill="#fff" opacity=".9"/>`,
};

function smooth(pts) {
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
    d += `Q${f(pts[i][0])} ${f(pts[i][1])} ${f(mx)} ${f(my)}`;
  }
  const z = pts[pts.length - 1];
  return d + `L${f(z[0])} ${f(z[1])}`;
}

function resample(pts, gap) {
  const out = [pts[0]];
  let carry = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
    const d = Math.hypot(bx - ax, by - ay);
    let t = gap - carry;
    while (t <= d) { out.push([ax + (bx - ax) * t / d, ay + (by - ay) * t / d]); t += gap; }
    carry = d - (t - gap);
  }
  return out;
}

const PENDANT = {
  // trophy cup, hangs from its loop at (0,0)
  hat_trick_chain: id => `<circle r="3" fill="none" stroke="#8a5a00" stroke-width="1.6"/><path d="M-9 3H9V8Q9 15 2.5 16.5V19H6V22H-6V19H-2.5V16.5Q-9 15 -9 8Z" fill="url(#${id}g)" stroke="#8a5a00" stroke-width="1.1" stroke-linejoin="round"/><path d="M-9 5Q-13.5 5 -12.5 9.5T-7 13M9 5Q13.5 5 12.5 9.5T7 13" fill="none" stroke="#8a5a00" stroke-width="1.3"/><text y="12.4" text-anchor="middle" font-size="6.5" font-weight="900" font-family="Mulish,Arial,sans-serif" fill="#8a5a00">3</text>`,
  // flame tag
  unstoppable_chain: id => `<circle r="2.6" fill="none" stroke="#6f7680" stroke-width="1.5"/><rect x="-8" y="2.5" width="16" height="21" rx="4" fill="url(#${id}s)" stroke="#6f7680" stroke-width="1.1"/><path d="M0 7Q5 11.5 4.2 15.5Q3.6 20 0 20.5Q-3.6 20 -4.2 15.5Q-4.4 12.5 -1.6 10.5Q-1.2 13 .6 13.4Q1.6 10.5 0 7Z" fill="#e8772e"/><path d="M0 14Q2 16 1.4 18Q.7 19.3 0 19.3Q-1.6 19 -1.4 17.2Q-1.2 15.6 0 14Z" fill="#f1c232"/>`,
  // a single diamond drop
  flawless_pearls: id => `<circle cy="3.6" r="3.6" fill="url(#${id}p)" stroke="#b5aa9b" stroke-width=".6"/><path d="M0 8L6 13.5L0 22L-6 13.5Z" fill="#dff4ff" stroke="#6aa6c8" stroke-width="1"/><path d="M-6 13.5H6M0 8V22M-3 10.8L0 13.5L3 10.8" stroke="#6aa6c8" stroke-width=".6" fill="none"/>`,
  lightning_earrings: id => `<circle r="2.2" fill="url(#${id}g)" stroke="#8a5a00" stroke-width=".8"/><path d="M1.5 1.5L-4.5 11H0L-2.5 19.5L5 8.5H.6L3.5 1.5Z" fill="#f1c232" stroke="#9c6a05" stroke-width="1" stroke-linejoin="round"/>`,
  banana_hoops: id => `<circle cy="7.5" r="7.5" fill="none" stroke="url(#${id}g)" stroke-width="2.4"/><path d="M-3.5 14Q-1 20.5 6 18.5Q2.5 17.8 1 15Q-.2 13 -.8 12.3Z" fill="#f1c232" stroke="#9c6a05" stroke-width=".8" stroke-linejoin="round"/>`,
};

function chainPath(id, kind, pts) {
  const d = smooth(pts);
  if (kind === 'hat_trick_chain') return `<path d="${d}" fill="none" stroke="#8a5a00" stroke-width="7.4" stroke-linecap="round"/><path d="${d}" fill="none" stroke="url(#${id}g)" stroke-width="5.4" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#8a5a00" stroke-width="5.4" stroke-dasharray=".9 3.6" opacity=".6"/><path d="${d}" fill="none" stroke="#fff6cc" stroke-width="1.6" stroke-dasharray="2.2 2.3" opacity=".85"/>`;
  if (kind === 'unstoppable_chain') return `<path d="${d}" fill="none" stroke="#5d646e" stroke-width="5" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#e3e7ec" stroke-width="3.4" stroke-dasharray="2.6 1.4" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#ffffff" stroke-width="1" stroke-dasharray="1.2 2.8"/>`;
  return resample(pts, 6.6).map(([x, y]) => `<circle cx="${f(x)}" cy="${f(y)}" r="3.3" fill="url(#${id}p)" stroke="#b5aa9b" stroke-width=".5"/>`).join('');
}

// ---------- rig: physics + SVG for one bot ----------
export function createBlingRig(ids) {
  const outfit = cleanOutfit(ids);
  const world = createWorld();
  const parts = [];
  for (const id of outfit) {
    const { slot } = BY_ID[id];
    if (slot === 'head') parts.push({ id, slot, body: world.add(createHat()) });
    if (slot === 'neck') {
      const n = NECK[id];
      parts.push({ id, slot, body: world.add(createRope({ anchors: SHOULDERS, length: n.length, nodes: NODES, heavy: { [MID]: n.heavy } })) });
    }
    if (slot === 'ears') {
      const e = EAR[id];
      for (const anchor of EARS) parts.push({ id, slot, body: world.add(createRope({ anchors: [anchor], length: e.length, nodes: 4, heavy: { 3: e.heavy }, damping: .985 })) });
    }
  }
  const id = `bl${uid++}`;
  return {
    outfit,
    parts,
    world,
    wearsHat: parts.some(p => p.slot === 'head'),
    step(dt, pose) { world.advance(dt, pose); },
    // markup inside an <svg viewBox="0 0 223.5 280.5">
    markup() {
      let s = defs(id) + `<g filter="url(#${id}d)">`;
      for (const p of parts) {
        if (p.slot === 'head') s += `<g transform="translate(${f(p.body.x)} ${f(p.body.y)}) rotate(${f(p.body.a)})">${HAT_ART[p.id](id)}</g>`;
        else if (p.slot === 'neck') {
          const pts = p.body.points, m = pts[MID];
          s += chainPath(id, p.id, pts) + `<g transform="translate(${f(m[0])} ${f(m[1])}) rotate(${f(swing(pts))})">${PENDANT[p.id](id)}</g>`;
        } else {
          const pts = p.body.points, a = pts[0], z = pts[pts.length - 1];
          s += `<path d="${smooth(pts)}" fill="none" stroke="#9c6a05" stroke-width="1"/><circle cx="${f(a[0])}" cy="${f(a[1])}" r="2.2" fill="url(#${id}g)"/><g transform="translate(${f(z[0])} ${f(z[1])}) rotate(${f(hang(pts))})">${PENDANT[p.id](id)}</g>`;
        }
      }
      return s + '</g>';
    },
  };
}

// pendant on a two-pinned chain turns with the chain's local slope
function swing(pts) {
  const a = pts[MID - 1], b = pts[MID + 1];
  return Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
}
// a drop hangs along its last link
function hang(pts) {
  const a = pts[pts.length - 2], b = pts[pts.length - 1];
  return -Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI;
}

// Attach to a createGarageBot() handle: draws over the bot and follows its jumps.
export function wearBling(bot, ids, { reduced = false } = {}) {
  const NS = 'http://www.w3.org/2000/svg';
  const layer = document.createElementNS(NS, 'svg');
  layer.setAttribute('class', 'gbot-bling');
  layer.setAttribute('viewBox', `0 0 ${bot.size[0]} ${bot.size[1]}`);
  layer.setAttribute('aria-hidden', 'true');
  layer.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none';
  bot.el.append(layer);
  let rig = null;
  const draw = () => { layer.innerHTML = rig.markup(); };
  const set = next => {
    rig = createBlingRig(next);
    bot.setBasket(!rig.wearsHat);
    draw();
  };
  set(ids);
  const off = bot.onFrame((dt, pose) => { if (!reduced) rig.step(dt, pose); draw(); });
  return { set, get outfit() { return rig.outfit; }, remove() { off(); layer.remove(); bot.setBasket(true); } };
}

// ---------- truck skins (SVG trucks: profile, lineup, previews) ----------
const SKINS = {
  gold: id => ({
    paint: `<linearGradient id="${id}pa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe680"/><stop offset=".45" stop-color="#e7b120"/><stop offset="1" stop-color="#a87408"/></linearGradient>`,
    box: `<linearGradient id="${id}bx" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff7d6"/><stop offset=".5" stop-color="#f2d67a"/><stop offset="1" stop-color="#d9ac3a"/></linearGradient>`,
    art: `<path d="M-62 -40L-40 4M-48 -46L-22 6M-30 -48L-4 4" stroke="#fff" stroke-width="5" opacity=".35"/><g transform="translate(-29 -16)"><path d="M-10 -10H10V-4Q10 5 2.5 7V11H6V14H-6V11H-2.5V7Q-10 5 -10 -4Z" fill="#a87408"/><path d="M-10 -8Q-15 -8 -14 -3T-8 2M10 -8Q15 -8 14 -3T8 2" fill="none" stroke="#a87408" stroke-width="2"/></g>`,
  }),
  midnight: id => ({
    paint: `<linearGradient id="${id}pa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a4f8f"/><stop offset="1" stop-color="#141b38"/></linearGradient>`,
    box: `<linearGradient id="${id}bx" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1330"/><stop offset=".7" stop-color="#25306a"/><stop offset="1" stop-color="#5b3f86"/></linearGradient>`,
    art: `<circle cx="-14" cy="-32" r="10" fill="#fff3c4"/><circle cx="-9" cy="-35" r="9" fill="#141b38"/>` + [[-62, -40], [-50, -22], [-38, -44], [-30, -14], [-56, -4], [-4, -10], [2, -40], [-22, 0]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 1.2 : 1.9}" fill="#fff"/>`).join('') + `<text x="-29" y="12" text-anchor="middle" font-size="9" font-weight="900" font-family="Mulish,Arial,sans-serif" fill="#f1c232">42 AFTER 20:00</text>`,
  }),
  norway: id => ({
    paint: `<linearGradient id="${id}pa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2233f"/><stop offset="1" stop-color="#a50c24"/></linearGradient>`,
    box: `<linearGradient id="${id}bx" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d81e36"/><stop offset="1" stop-color="#ba1028"/></linearGradient>`,
    art: `<path d="M-72 -22H14M-44 -52V20" stroke="#fff" stroke-width="15"/><path d="M-72 -22H14M-44 -52V20" stroke="#00205b" stroke-width="7.5"/>`,
  }),
  galaxy: id => ({
    paint: `<linearGradient id="${id}pa" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7a4a93"/><stop offset="1" stop-color="#2b1d5c"/></linearGradient>`,
    box: `<radialGradient id="${id}bx" cx=".35" cy=".4" r=".8"><stop offset="0" stop-color="#e05fa4"/><stop offset=".35" stop-color="#6a3fa0"/><stop offset=".75" stop-color="#22245c"/><stop offset="1" stop-color="#0d1030"/></radialGradient>`,
    art: `<ellipse cx="-22" cy="-18" rx="17" ry="5" fill="none" stroke="#f1c232" stroke-width="2" transform="rotate(-18 -22 -18)"/><circle cx="-22" cy="-18" r="9" fill="#3b77b8"/><path d="M-31 -16.5Q-22 -14 -13 -21" stroke="#f1c232" stroke-width="2" fill="none"/>` + [[-60, -42], [-54, 4], [-2, -36], [6, -4], [-40, -40], [-46, -6]].map(([x, y]) => `<path d="M${x} ${y - 3}l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z" fill="#fff"/>`).join(''),
  }),
  flames: id => ({
    paint: `<linearGradient id="${id}pa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a423d"/><stop offset="1" stop-color="#171412"/></linearGradient>`,
    box: `<linearGradient id="${id}bx" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3330"/><stop offset="1" stop-color="#171412"/></linearGradient>`,
    art: `<path d="M14 20V-8Q2 -14 -10 -4Q-14 -16 -28 -12Q-26 -22 -40 -26Q-36 -14 -48 -10Q-50 -20 -62 -22Q-56 -8 -72 -2V20Z" fill="#e8772e"/><path d="M14 20V2Q4 -2 -6 6Q-10 -2 -22 0Q-22 -8 -34 -10Q-32 -2 -44 2Q-46 -6 -56 -6Q-52 4 -72 10V20Z" fill="#f1c232"/>`,
  }),
  capital: id => ({
    paint: `<linearGradient id="${id}pa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4f8fd6"/><stop offset="1" stop-color="#1f4f8c"/></linearGradient>`,
    box: `<linearGradient id="${id}bx" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6f2ee"/><stop offset="1" stop-color="#dfe8f3"/></linearGradient>`,
    art: `<rect x="-72" y="2" width="86" height="18" fill="#1f4f8c"/><rect x="-72" y="-2" width="86" height="3" fill="#f1c232"/><g transform="translate(-29 -24)"><path d="M-14 6V-2L-16 -14L-8 -6L0 -16L8 -6L16 -14L14 -2V6Z" fill="#f1c232" stroke="#9c6a05" stroke-width="1.2" stroke-linejoin="round"/></g><text x="-29" y="15" text-anchor="middle" font-size="8.5" font-weight="900" font-family="Mulish,Arial,sans-serif" fill="#fff">OSLO</text>`,
  }),
};
const SHELL_PATH = 'M-72 20V-45Q-72 -52 -65 -52H7Q14 -52 14 -45V20Z';

export function truckSkinArt(raw, skin) {
  const look = cleanLook(raw);
  const base = truckArt(look);
  if (!SKINS[skin]) return base;
  const id = `sk${uid++}`;
  const s = SKINS[skin](id);
  const paint = COLORS[look.color];
  const art = base.replaceAll(`fill="${paint}"`, `fill="url(#${id}pa)"`).replaceAll(`fill="${SHELL}"`, `fill="url(#${id}bx)"`);
  const boxy = look.carriage === 'box' || look.carriage === 'cooler';
  return `<defs>${s.paint}${s.box}<clipPath id="${id}c"><path d="${SHELL_PATH}"/></clipPath></defs>` + art.replace(/(<path d="M18 [^"]*" fill="url\(#[a-z0-9]+pa\)"\/>)/, boxy ? `<g clip-path="url(#${id}c)">${s.art}</g>$1` : '$1');
}

export function truckSkinSvg(look, skin, className = 'look-truck') {
  return `<svg xmlns="http://www.w3.org/2000/svg" class="${className}" viewBox="-88 -72 170 122" aria-hidden="true" focusable="false">${truckSkinArt(look, skin)}</svg>`;
}

export { BOT, REST_POSE };
