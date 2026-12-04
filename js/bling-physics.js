// Physics for achievement bling worn by the garage bot. Pure maths, no DOM.
// All units are bot-crop units (the 223.5 x 280.5 box of hero-meta.json "bot"),
// y grows downwards, angles are degrees clockwise like CSS rotate().

export const BOT = {
  origin: [112.06, 261.65], // feet: the body's transform origin
  head: [112, 119], // the rim round the top opening, where the basket (or a hat) sits
  domeRadius: 192, // fitted to the body sprite's silhouette near the top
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

// A hat (crown, tiara) is a loose rigid body resting on the dome. It is never glued:
// the head pushes it up on take-off, and when the head's squash-and-stretch slows
// down faster than gravity the hat keeps going and floats for a moment, then lands,
// bounces a little, rocks and slides back to the top of the dome.
// stretch: share of the head's squash-and-stretch speed a loose (unglued) hat picks up;
// it always gets the whole jump speed of the body.
export function createHat({ restitution = .28, friction = 7, drag = .35, spin = .5, stretch = .5 } = {}) {
  const h = { x: BOT.head[0], y: BOT.head[1], vx: 0, vy: 0, a: 0, va: 0, contact: true, gap: 0 };
  let prev = null, prevLift = 0;
  h.step = (dt, pose) => {
    const s = bodyPoint(pose, BOT.head);
    const vs = prev ? [(s[0] - prev[0]) / dt, (s[1] - prev[1]) / dt] : [0, 0];
    const liftV = prev ? (pose.lift - prevLift) / dt : 0;
    prev = s; prevLift = pose.lift;
    const c = Math.cos(rad(pose.lean)), sn = Math.sin(rad(pose.lean));
    const R = BOT.domeRadius * pose.sx * pose.sx / pose.sy; // the dome flattens when squashed

    h.vy += GRAVITY * dt;
    const k = Math.exp(-drag * dt);
    h.vx *= k; h.vy *= k;
    h.x += h.vx * dt; h.y += h.vy * dt;

    // into head space: u along the head, v down into it
    const dx = h.x - s[0], dy = h.y - s[1];
    let u = dx * c + dy * sn, v = -dx * sn + dy * c;
    const rvx = h.vx - vs[0], rvy = h.vy - vs[1];
    let ru = rvx * c + rvy * sn, rv = -rvx * sn + rvy * c;
    const surface = u * u / (2 * R);
    h.gap = surface - v;
    const touching = v >= surface - .05;
    if (touching) {
      v = surface;
      if (rv > 0) {
        const impact = rv;
        rv = impact > 40 ? -impact * restitution : 0;
        h.va += impact * spin * Math.max(-1, Math.min(1, u / 30)); // landing off-centre rocks it
      }
      // The rim hugs the dome like a socket: it pulls the hat back over the crown of
      // the head (a hat balanced on a bare hill would just slide off).
      ru -= 420 * u * dt;
      ru *= Math.exp(-friction * dt);
      const slope = Math.atan(u / R) * 180 / Math.PI;
      h.va += (420 * (pose.lean + slope - h.a) - 26 * h.va) * dt;
    } else {
      h.va *= Math.exp(-.6 * dt);
    }
    h.contact = touching;
    h.gap = touching ? 0 : surface - v; // what you see: never inside the head
    h.a += h.va * dt;
    h.x = s[0] + u * c - v * sn; h.y = s[1] + u * sn + v * c;
    const hu = vs[0] * c + vs[1] * sn, hv = -vs[0] * sn + vs[1] * c; // head velocity, head space
    let wv = hv + rv;
    if (touching && hv < 0) {
      // pushed up: keep the body's jump speed, only part of the stretch's extra kick
      const jump = liftV * c;
      wv = Math.max(hv, Math.min(jump, jump + (hv - jump) * stretch)) + Math.min(0, rv);
    }
    const wu = hu + ru;
    h.vx = wu * c - wv * sn; h.vy = wu * sn + wv * c;
  };
  h.reset = pose => {
    prev = null;
    [h.x, h.y] = bodyPoint(pose, BOT.head);
    h.vx = h.vy = h.va = 0; h.a = pose.lean;
  };
  return h;
}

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
    // so the head never seems to teleport (that would fling the hat).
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
