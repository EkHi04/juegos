// Simulation only (no drawing), so it also runs in Node for the tests. y points down; 1 unit is about one box.
const F = (() => {
  const CS = .9, G = 22, DT = 1 / 120, ITER = 12;
  const BED = { left: -2.9, right: 2.95, h: 1.55, rear: -2.1, front: 4.25, r: .6 };

  const SHAPES = {
    uno: ['#'], dos: ['##'], tres: ['###'], cuatro: ['####'], esquina: ['#.', '##'], cubo: ['##', '##'],
    ele: ['#..', '###'], jota: ['..#', '###'], te: ['.#.', '###'], ese: ['.##', '##.'], pe: ['##', '##', '#.'], u: ['#.#', '###'],
  };
  const KINDS = {
    madera: { den: 1, mu: .55, pay: 1 },
    pesada: { den: 2.6, mu: .6, pay: 1.6 },
    fragil: { den: .8, mu: .55, pay: 2, hit: 5.5 },
    hielo: { den: 1, mu: .16, pay: 1.8 },
  };

  const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  // ---------- pieces ----------
  let nextId = 1;
  function makePiece(shape, kind) {
    const rows = SHAPES[shape], cells = [];
    rows.forEach((r, y) => [...r].forEach((c, x) => c === '#' && cells.push([x, y])));
    const cx = cells.reduce((s, c) => s + c[0], 0) / cells.length, cy = cells.reduce((s, c) => s + c[1], 0) / cells.length;
    const rects = [];
    rows.forEach((r, y) => {
      for (const m of r.matchAll(/#+/g)) {
        const up = rects.find(q => q.x === m.index && q.w === m[0].length && q.y + q.h === y);
        if (up) up.h++; else rects.push({ x: m.index, y, w: m[0].length, h: 1 });
      }
    });
    const K = KINDS[kind], mass = cells.length * K.den;
    const inertia = cells.reduce((s, c) => s + K.den * CS * CS * (1 / 6 + (c[0] - cx) ** 2 + (c[1] - cy) ** 2), 0);
    return {
      id: nextId++, shape, kind, n: cells.length, x: 0, y: 0, a: 0, vx: 0, vy: 0, w: 0, im: 1 / mass, ii: 1 / inertia, mu: K.mu, hit: 0,
      cells: cells.map(c => [(c[0] - cx) * CS, (c[1] - cy) * CS]),
      parts: rects.map(q => ({ ox: (q.x + q.w / 2 - .5 - cx) * CS, oy: (q.y + q.h / 2 - .5 - cy) * CS, hw: q.w * CS / 2 - .01, hh: q.h * CS / 2 - .01 })),
      state: 'tray', polys: null,
    };
  }

  function refresh(b) {
    const c = Math.cos(b.a), s = Math.sin(b.a);
    b.polys = b.parts.map(p => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(k => {
      const x = p.ox + k[0] * p.hw, y = p.oy + k[1] * p.hh;
      return [b.x + x * c - y * s, b.y + x * s + y * c];
    }));
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const q of b.polys) for (const v of q) { x0 = Math.min(x0, v[0]); x1 = Math.max(x1, v[0]); y0 = Math.min(y0, v[1]); y1 = Math.max(y1, v[1]); }
    b.box = [x0, y0, x1, y1];
  }

  // ---------- collision: convex quads, separating axis plus clipping ----------
  const edge = (P, i) => { const a = P[i], b = P[(i + 1) & 3], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  function bestAxis(A, B) {
    let sep = -1e9, at = 0;
    for (let i = 0; i < 4; i++) {
      const e = edge(A, i), nx = e[1], ny = -e[0];
      let m = 1e9;
      for (const v of B) m = Math.min(m, (v[0] - A[i][0]) * nx + (v[1] - A[i][1]) * ny);
      if (m > sep) { sep = m; at = i; }
    }
    return [sep, at];
  }
  function collide(A, B) {
    const p = bestAxis(A, B); if (p[0] > 0) return [];
    const q = bestAxis(B, A); if (q[0] > 0) return [];
    const flip = q[0] > p[0] + .005, R = flip ? B : A, I = flip ? A : B, i = flip ? q[1] : p[1];
    const t = edge(R, i), nx = t[1], ny = -t[0];
    let j = 0, low = 1e9;
    for (let k = 0; k < 4; k++) { const e = edge(I, k), d = e[1] * nx - e[0] * ny; if (d < low) { low = d; j = k; } }
    let a = I[j], b = I[(j + 1) & 3];
    const T = v => v[0] * t[0] + v[1] * t[1], lo = T(R[i]), hi = T(R[(i + 1) & 3]);
    const cut = (u, v) => { const tu = T(u), tv = T(v), lim = clamp(tu, lo, hi); if (lim === tu || tu === tv) return u; const f = clamp((lim - tu) / (tv - tu), 0, 1); return [u[0] + (v[0] - u[0]) * f, u[1] + (v[1] - u[1]) * f]; };
    const a2 = cut(a, b), b2 = cut(b, a), out = [];
    [a2, b2].forEach((v, k) => {
      const s = (v[0] - R[i][0]) * nx + (v[1] - R[i][1]) * ny;
      if (s <= 0) out.push({ x: v[0], y: v[1], sep: s, nx: flip ? -nx : nx, ny: flip ? -ny : ny, f: (flip ? 64 : 0) + i * 16 + j * 4 + k });
    });
    return out;
  }
  const near = (a, b) => a.box[0] < b.box[2] && b.box[0] < a.box[2] && a.box[1] < b.box[3] && b.box[1] < a.box[3];
  const touch = (a, b) => near(a, b) && a.polys.some(P => b.polys.some(Q => bestAxis(P, Q)[0] < -.012 && bestAxis(Q, P)[0] < -.012));

  // ---------- road ----------
  function makeRoad(level) {
    const r = rng(level * 7919 + 13), hard = Math.min(level, 30), len = 95 + Math.min(level, 20) * 7, feats = [];
    const amp = .32 + hard * .024;
    for (let x = 17; x < len - 12;) {
      const k = r();
      if (k < .4) { const w = 1.6 + r() * 1.6; feats.push({ x, w, h: amp * (.7 + r() * .6), t: 0 }); x += w + 5 + r() * 5; }
      else if (k < .62) { const w = 1.6 + r() * 1.2; feats.push({ x, w, h: -amp * (.6 + r() * .5), t: 0 }); x += w + 5 + r() * 5; }
      else if (k < .86) { const w = 13 + r() * 8; feats.push({ x, w, h: (r() < .7 ? 1 : -1) * (1 + r() * 1.1 + hard * .02), t: 0 }); x += w + 3 + r() * 3; }
      else if (level > 2) { feats.push({ x, w: 7, h: .1 + hard * .004, t: 1 }); x += 13; }
    }
    return { len, feats };
  }
  function ground(road, x) {
    let h = 0;
    for (const f of road.feats) if (x > f.x && x < f.x + f.w) {
      const u = (x - f.x) / f.w, win = Math.sin(Math.PI * u) ** 2;
      h += f.h * (f.t ? win * Math.sin((x - f.x) * 4.5) : win);
    }
    return -h;
  }

  // ---------- load of each level ----------
  function makeLoad(level) {
    const r = rng(level * 104729 + 7), easy = ['dos', 'cubo', 'uno', 'tres', 'esquina'], mid = ['ele', 'jota', 'te', 'cuatro', 'ese'], hard = ['pe', 'u'];
    const pool = level < 2 ? ['dos', 'cubo', 'tres'] : level < 4 ? easy : level < 8 ? [...easy, ...mid] : [...easy, ...mid, ...hard];
    const n = Math.min(3 + Math.floor(level * .3), 7), out = [];
    for (let i = 0; i < n; i++) {
      const k = r(), kind = level >= 3 && k < .16 ? 'pesada' : level >= 5 && k < .32 ? 'fragil' : level >= 7 && k < .44 ? 'hielo' : 'madera';
      out.push(makePiece(pool[Math.floor(r() * pool.length)], kind));
    }
    return out;
  }

  // ---------- world ----------
  function makeWorld(level, up = {}) {
    up = { bordes: 0, muelles: 0, agarre: 0, motor: 0, ...up };
    const gate = .3 + .2 * up.bordes;
    const w = {
      level, up, gate, road: makeRoad(level), pieces: makeLoad(level), t: 0, events: [], cache: new Map(), done: false,
      vmax: 12 + up.motor * .8, acc: 4.6 + up.motor * .5,
      truck: {
        x: 0, y: -BED.h, a: 0, vx: 0, vy: 0, w: 0, im: 0, ii: 0, mu: .62 + up.agarre * .12, v: 0, sy: 0, sa: 0, ty: null, ta: 0,
        parts: [
          { ox: (BED.left + BED.right) / 2, oy: .2, hw: (BED.right - BED.left) / 2 + .2, hh: .2 },
          { ox: BED.left - .1, oy: -gate / 2, hw: .1, hh: gate / 2 },
          { ox: BED.right + 1.15, oy: -.75, hw: 1.15, hh: 1.65 },
        ],
      },
    };
    w.par = w.road.len / 8.5;
    refresh(w.truck);
    return w;
  }
  const local = (T, x, y) => { const c = Math.cos(T.a), s = Math.sin(T.a), dx = x - T.x, dy = y - T.y; return [dx * c + dy * s, -dx * s + dy * c]; };
  const loaded = w => w.pieces.filter(p => p.state === 'on');

  // Where a piece held at (x, angle) lands on the parked truck; null if it misses the bed. Sets the piece there.
  function land(w, p, x, a) {
    p.a = a; p.x = x; p.y = -20; refresh(p);
    const hw0 = p.x - p.box[0], hw1 = p.box[2] - p.x, wide = hw0 + hw1;
    if (x + hw1 < BED.left - .3 || x - hw0 > BED.right + .3) return null;
    const step = CS / 2, l0 = BED.left + .03;
    let left = l0 + Math.round((x - hw0 - l0) / step) * step;
    left = clamp(left, l0, Math.max(l0, BED.right - .03 - wide));
    p.x = left + hw0;
    const solid = [w.truck, ...loaded(w).filter(o => o !== p)];
    const free = y => { p.y = y; refresh(p); return !solid.some(o => touch(p, o)); };
    let y = -BED.h - 9;
    if (!free(y)) return null;
    while (y < 0 && free(y + .1)) y += .1;
    let lo = 0, hi = .1;
    for (let i = 0; i < 5; i++) { const m = (lo + hi) / 2; if (free(y + m)) lo = m; else hi = m; }
    free(y + lo);
    p.vx = p.vy = p.w = 0;
    return p;
  }

  function moveTruck(w, gas) {
    const T = w.truck, road = w.road;
    T.v = clamp(T.v + (gas ? w.acc : -5.2) * DT, 0, w.vmax);
    const nx = T.x + T.v * DT;
    // a round wheel rides on the highest nearby point
    const wheel = x => { let m = 1e9; for (const o of [-.45, -.22, 0, .22, .45]) m = Math.min(m, ground(road, x + o) - Math.sqrt(BED.r ** 2 - o * o) + BED.r); return m; };
    const yr = wheel(nx + BED.rear), yf = wheel(nx + BED.front), span = BED.front - BED.rear;
    const ta = Math.atan2(yf - yr, span), ty = yr - BED.rear / span * (yf - yr) - BED.h;
    if (T.ty === null) { T.ty = ty; T.ta = ta; }
    const k = 190 - w.up.muelles * 24, c = 2 * Math.sqrt(k) * .62;
    const tvy = (ty - T.ty) / DT * .5, tva = (ta - T.ta) / DT * .5;
    T.sy += (k * (ty - T.y) - c * (T.sy - tvy)) * DT; T.sa += (k * (ta - T.a) - c * (T.sa - tva)) * DT;
    T.ty = ty; T.ta = ta;
    const ny = clamp(T.y + T.sy * DT, ty - .42, ty + .42), na = clamp(T.a + T.sa * DT, ta - .14, ta + .14);
    T.vx = T.v; T.vy = (ny - T.y) / DT; T.w = (na - T.a) / DT;
    T.wr = yr; T.wf = yf;
  }

  function step(w, gas) {
    const T = w.truck, act = w.pieces.filter(p => p.state === 'on' || p.state === 'lost');
    w.t += DT;
    moveTruck(w, gas);
    refresh(T);
    const cs = [];
    const add = (a, b, c, key, mu) => {
      const old = w.cache.get(key), ra = [c.x - a.x, c.y - a.y], rb = [c.x - b.x, c.y - b.y];
      const mass = (nx, ny) => 1 / (a.im + b.im + a.ii * (ra[0] * ny - ra[1] * nx) ** 2 + b.ii * (rb[0] * ny - rb[1] * nx) ** 2);
      const k = { a, b, ra, rb, nx: c.nx, ny: c.ny, key, mu, mn: mass(c.nx, c.ny), mt: mass(-c.ny, c.nx), bias: Math.min(3, .2 / DT * Math.max(0, -c.sep - .01)), jn: old ? old[0] : 0, jt: old ? old[1] : 0 };
      cs.push(k);
    };
    for (const p of act) { p.vy += G * DT; p.w *= .999; p.hit = 0; refresh(p); }
    const still = { x: 0, y: 0, vx: 0, vy: 0, w: 0, im: 0, ii: 0 };
    for (let i = 0; i < act.length; i++) {
      const p = act[i];
      const others = p.state === 'on' ? [T] : [];
      for (let j = i + 1; j < act.length; j++) others.push(act[j]);
      for (const o of others) if (near(p, o)) p.polys.forEach((P, u) => o.polys.forEach((Q, v) => {
        for (const c of collide(P, Q)) add(p, o, c, `${p.id},${o.id || 0},${u},${v},${c.f}`, Math.sqrt(p.mu * o.mu));
      }));
      if (p.box[3] > -4) p.polys.forEach((P, u) => P.forEach((v, k) => {
        const g = ground(w.road, v[0]);
        if (v[1] > g) {
          const s = (ground(w.road, v[0] + .05) - ground(w.road, v[0] - .05)) / .1, l = Math.hypot(1, s);
          add(p, still, { x: v[0], y: v[1], sep: (g - v[1]) / l, nx: -s / l, ny: 1 / l }, `${p.id},g,${u},${k}`, .7);
        }
      }));
    }
    const push = (c, ix, iy) => {
      const { a, b, ra, rb } = c;
      a.vx -= ix * a.im; a.vy -= iy * a.im; a.w -= a.ii * (ra[0] * iy - ra[1] * ix);
      b.vx += ix * b.im; b.vy += iy * b.im; b.w += b.ii * (rb[0] * iy - rb[1] * ix);
    };
    const rel = c => [c.b.vx - c.b.w * c.rb[1] - c.a.vx + c.a.w * c.ra[1], c.b.vy + c.b.w * c.rb[0] - c.a.vy - c.a.w * c.ra[0]];
    for (const c of cs) push(c, c.nx * c.jn - c.ny * c.jt, c.ny * c.jn + c.nx * c.jt);
    for (let it = 0; it < ITER; it++) for (const c of cs) {
      let v = rel(c);
      const jt = clamp(c.jt - c.mt * (-v[0] * c.ny + v[1] * c.nx), -c.mu * c.jn, c.mu * c.jn), dt = jt - c.jt;
      c.jt = jt; push(c, -c.ny * dt, c.nx * dt);
      v = rel(c);
      const jn = Math.max(0, c.jn + c.mn * (c.bias - v[0] * c.nx - v[1] * c.ny)), dn = jn - c.jn;
      c.jn = jn; push(c, c.nx * dn, c.ny * dn);
    }
    w.cache = new Map(cs.map(c => [c.key, [c.jn, c.jt]]));
    for (const c of cs) { c.a.hit = Math.max(c.a.hit || 0, c.jn * c.a.im); c.b.hit = Math.max(c.b.hit || 0, c.jn * c.b.im); }
    for (const b of [T, ...act]) { b.x += b.vx * DT; b.y += b.vy * DT; b.a += b.w * DT; }
    for (const p of act) {
      if (p.hit > 1.6) w.events.push({ t: 'golpe', p, f: p.hit });
      const max = KINDS[p.kind].hit;
      if (max && p.hit > max && p.state !== 'roto') { p.state = 'roto'; w.events.push({ t: 'roto', p }); continue; }
      if (p.state === 'on') {
        const l = local(T, p.x, p.y);
        if (l[1] > .35 || l[0] < BED.left - .45 || l[0] > BED.right + 2.5) { p.state = 'lost'; w.events.push({ t: 'cae', p }); }
      }
    }
    if (T.x >= w.road.len) w.done = true;
  }

  function result(w) {
    const got = loaded(w), all = w.pieces.length, rate = got.length / all;
    const stars = rate === 1 ? 3 : rate >= .7 ? 2 : rate >= .5 ? 1 : 0;
    const base = Math.round(got.reduce((s, p) => s + p.n * KINDS[p.kind].pay, 0) * (6 + w.level * .4));
    const tip = stars ? Math.round(base * clamp((w.par * 1.35 - w.drive) / w.par, 0, .5)) : 0;
    return { got: got.length, all, stars, base, tip, money: base + tip };
  }

  return { CS, DT, BED, SHAPES, KINDS, makeWorld, makePiece, refresh, land, step, ground, local, loaded, result, clamp, touch };
})();
if (typeof module !== 'undefined') module.exports = F;
