// Physics for achievement bling worn by the garage bot. Pure maths, no DOM.
// All units are bot-crop units (the 223.5 x 280.5 box of hero-meta.json "bot"),
// y grows downwards, angles are degrees clockwise like CSS rotate().

export const BOT = {
  size: [223.5, 280.5], // meta.crop width and height
  origin: [112.06, 261.65], // feet: the body's transform origin
  bodyH: 147.14, // meta.base[1] - meta.seat[1]
  // eye boxes at rest (centre, half width, half height), used to keep chains off the face
  eyes: [[76.06, 182.44, 21.3, 31.7], [147.36, 181.64, 21.3, 31.7]],
};

// The bot's own jump uses B.y in body heights with gravity 8 / s^2, so match it.
export const GRAVITY = 8 * BOT.bodyH;
const STEP = 1 / 240;

const rad = d => d * Math.PI / 180;

// Where a point drawn on the resting body ends up under the bot's CSS transform
// translate(0, lift) rotate(lean) scale(sx, sy) around the feet.
export function bodyPoint(pose, [x, y]) {
  const [ox, oy] = BOT.origin;
  const dx = (x - ox) * pose.sx, dy = (y - oy) * pose.sy;
  const c = Math.cos(rad(pose.lean)), s = Math.sin(rad(pose.lean));
  return [ox + dx * c - dy * s, oy + dx * s + dy * c + pose.lift];
}

// Inverse of bodyPoint: a world point in resting-body coordinates.
export function restPoint(pose, [X, Y]) {
  const [ox, oy] = BOT.origin;
  const dx = X - ox, dy = Y - pose.lift - oy;
  const c = Math.cos(rad(pose.lean)), s = Math.sin(rad(pose.lean));
  return [ox + (dx * c + dy * s) / pose.sx, oy + (-dx * s + dy * c) / pose.sy];
}

export const REST_POSE = Object.freeze({ lift: 0, lean: 0, sx: 1, sy: 1 });

// A chain or earring: a Verlet rope pinned to body points. Heavier beads (pendants)
// swing slower and pull the chain into a V; links never stretch more than a few %.
// hug(x) -> y: optional surface in resting-body coordinates the rope can't rise above.
// A necklace drapes over the round chest under the face instead of cutting across it.
export function createRope({ anchors, length, nodes = 14, heavy = {}, damping = .9965, iterations = 24, hug = null }) {
  const pins = anchors.length;
  const segs = nodes - 1;
  const rest = length / segs;
  const p = [], q = [], w = [];
  for (let i = 0; i < nodes; i++) {
    w.push(heavy[i] ? 1 / heavy[i] : 1);
    p.push([0, 0]); q.push([0, 0]);
  }
  w[0] = 0;
  if (pins === 2) w[nodes - 1] = 0;
  const rope = { points: p, rest, nodes };

  function pin(pose) {
    const a = bodyPoint(pose, anchors[0]);
    p[0][0] = q[0][0] = a[0]; p[0][1] = q[0][1] = a[1];
    if (pins === 2) {
      const b = bodyPoint(pose, anchors[1]);
      p[nodes - 1][0] = q[nodes - 1][0] = b[0]; p[nodes - 1][1] = q[nodes - 1][1] = b[1];
    }
  }

  rope.step = (dt, pose) => {
    pin(pose);
    for (let i = 0; i < nodes; i++) {
      if (!w[i]) continue;
      const vx = (p[i][0] - q[i][0]) * damping, vy = (p[i][1] - q[i][1]) * damping;
      q[i][0] = p[i][0]; q[i][1] = p[i][1];
      p[i][0] += vx; p[i][1] += vy + GRAVITY * dt * dt;
    }
    for (let it = 0; it < iterations; it++) {
      for (let i = 0; i < segs; i++) {
        const a = p[i], b = p[i + 1], wa = w[i], wb = w[i + 1];
        if (!wa && !wb) continue;
        const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1e-6;
        const k = (d - rest) / d / (wa + wb);
        a[0] += dx * k * wa; a[1] += dy * k * wa;
        b[0] -= dx * k * wb; b[1] -= dy * k * wb;
      }
      if (hug) for (let i = 0; i < nodes; i++) {
        if (!w[i]) continue;
        const r = restPoint(pose, p[i]), floor = hug(r[0]);
        if (r[1] < floor) { const back = bodyPoint(pose, [r[0], floor]); p[i][0] = back[0]; p[i][1] = back[1]; }
      }
    }
  };

  rope.reset = pose => {
    pin(pose);
    const a = p[0], b = pins === 2 ? p[nodes - 1] : [a[0], a[1] + length];
    for (let i = 1; i < nodes - (pins === 2 ? 1 : 0); i++) {
      const t = i / segs;
      const sag = pins === 2 ? Math.sin(t * Math.PI) * length * .4 : 0;
      p[i][0] = q[i][0] = a[0] + (b[0] - a[0]) * t;
      p[i][1] = q[i][1] = a[1] + (b[1] - a[1]) * t + sag;
    }
    for (let i = 0; i < 1200; i++) rope.step(STEP, pose); // settle to the hanging shape
    for (let i = 0; i < nodes; i++) { q[i][0] = p[i][0]; q[i][1] = p[i][1]; }
  };

  // direction the bead at i hangs in, degrees from straight down (for pendants)
  rope.angle = i => {
    const a = p[Math.max(0, i - 1)], b = p[Math.min(nodes - 1, i + 1)];
    if (pins === 2) return Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
    const t = p[Math.max(0, i - 1)], s = p[i];
    return Math.atan2(t[0] - s[0], s[1] - t[1]) * -180 / Math.PI;
  };
  return rope;
}

// Fixed-step runner so the motion is the same at 30, 60 or 144 fps.
export function createWorld() {
  const bodies = [];
  let acc = 0, from = null;
  const lerp = (a, b, t) => ({ lift: a.lift + (b.lift - a.lift) * t, lean: a.lean + (b.lean - a.lean) * t, sx: a.sx + (b.sx - a.sx) * t, sy: a.sy + (b.sy - a.sy) * t });
  return {
    bodies,
    add(b, pose = from || REST_POSE) { b.reset(pose); bodies.push(b); return b; },
    clear() { bodies.length = 0; },
    // The pose only changes once per animation frame; slide it across the substeps
    // so a pinned rope end never seems to teleport (that would fling the chain).
    advance(dt, pose) {
      const start = from || pose;
      const total = acc + Math.min(.05, dt);
      let done = 0;
      acc = total;
      while (acc >= STEP) {
        done += STEP;
        const p = lerp(start, pose, Math.min(1, done / total));
        for (const b of bodies) b.step(STEP, p);
        acc -= STEP;
      }
      from = lerp(start, pose, Math.min(1, done / (total || 1)));
    },
  };
}

export const FIXED_STEP = STEP;
