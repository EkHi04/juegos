// Rules of the bomb game, without any drawing: scared boxes on a platform over the void, somebody has the bomb and passes it by touching.
// The host (or the only phone) runs step(); the other phones get pack() ten times a second and guess what happens in between with glide().
const Bomba = (() => {
  const N = 13, MID = 6, R = .4, REACH = .92, SPEED = 3.5, FAST = 1.13, DASH = 7, DASHT = .2, COOL = 2.6, START = 3, END = 4.5, SHAKE = 1.5;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), num = v => Number.isFinite(v) ? v : 0;
  const MAPS = [ // x and y from the middle, in tiles
    (x, y) => Math.hypot(x, y) < 4.7,
    (x, y) => Math.abs(x) <= 4 && Math.abs(y) <= 4,
    (x, y) => Math.hypot(x, y) < 5.2 && Math.hypot(x, y) > 1.3,
    (x, y) => Math.min(Math.abs(x), Math.abs(y)) <= 1 && Math.max(Math.abs(x), Math.abs(y)) <= 5 || Math.hypot(x, y) < 3.3,
    (x, y) => Math.abs(x) <= 5 && Math.abs(y) <= 4 && !(Math.abs(Math.abs(x) - 2) < 1 && Math.abs(y) === 2),
    (x, y) => Math.abs(x) + Math.abs(y) <= 6 && Math.max(Math.abs(x), Math.abs(y)) <= 5,
  ];
  const player = o => ({ id: '', name: '', skin: 0, bot: true, skill: .5, crowns: 0, x: 0, y: 0, vx: 0, vy: 0, ix: 0, iy: 0, dash: 0, cool: 0, stun: 0, out: 0, rank: 0, think: 0, ...o });
  const at = (s, x, y) => { const i = Math.round(x) + MID, j = Math.round(y) + MID; return i < 0 || j < 0 || i >= N || j >= N ? 0 : s.g[j * N + i]; };
  const firm = (s, x, y) => at(s, x - .2, y - .2) || at(s, x + .2, y - .2) || at(s, x - .2, y + .2) || at(s, x + .2, y + .2); // a bit of help at the edges
  const living = s => s.ps.filter(p => !p.out), carries = (s, p) => s.b.find(b => s.ps[b.h] === p);

  // g: 0 hole, 1 floor, more than 1 is floor that shakes and falls when it comes down to 1
  function start(ps, map = 0, rand = Math.random) { return round({ ps, map, rand, n: 0 }); }
  function round(s, map = s.map) {
    Object.assign(s, { map: map % MAPS.length, n: s.n + 1, ph: 'cuenta', t: START, wait: .1, b: [], g: [], blasts: 0 });
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) s.g.push(MAPS[s.map](i - MID, j - MID) ? 1 : 0);
    const turn = s.rand() * 7;
    s.ps.forEach((p, i) => { const a = turn + i / s.ps.length * Math.PI * 2; Object.assign(p, { x: Math.cos(a) * 3, y: Math.sin(a) * 3, vx: 0, vy: 0, ix: 0, iy: 0, dash: 0, cool: 0, stun: 0, out: 0, rank: 0, think: s.rand() * .2 }); for (let r = 3; !at(s, p.x, p.y) && r > 1; r -= .25) { p.x = Math.cos(a) * r; p.y = Math.sin(a) * r; } });
    return s;
  }
  // would the rest of the floor still be in one piece?
  function spare(s, k) {
    const solid = i => i !== k && s.g[i] === 1, total = s.g.reduce((m, v, i) => m + solid(i), 0), first = s.g.findIndex((v, i) => solid(i)); if (first < 0) return false;
    const seen = new Set([first]), todo = [first];
    while (todo.length) { const i = todo.pop(), x = i % N; for (const q of [x ? i - 1 : -1, x < N - 1 ? i + 1 : -1, i - N, i + N]) if (q >= 0 && q < N * N && solid(q) && !seen.has(q)) { seen.add(q); todo.push(q); } }
    return seen.size === total;
  }
  function crumble(s, cx, cy) { // the floor around the blast, and then the outside, but never less than what the ones left need
    const left = living(s).length, min = 12 + left * 6, order = s.g.map((v, i) => [i, i % N - MID, Math.floor(i / N) - MID]).filter(q => s.g[q[0]] === 1);
    const drop = (list, max) => { for (const [i] of list) { if (max <= 0 || s.g.filter(v => v === 1).length <= min) return; if (spare(s, i)) { s.g[i] = 1 + SHAKE * (.6 + s.rand() * .4); max--; } } };
    drop(order.filter(q => Math.hypot(q[1] - cx, q[2] - cy) < 1.2), 4);
    drop(order.map(q => [q[0], Math.hypot(q[1], q[2]) + s.rand() * 1.5]).sort((a, b) => b[1] - a[1]), 7);
  }
  function give(s) {
    const free = living(s).filter(p => !carries(s, p)); if (!free.length) return;
    const p = free[Math.floor(s.rand() * free.length)], fuse = Math.max(5.5, 10.5 - s.blasts * .7) * (.85 + s.rand() * .3); s.b.push({ h: s.ps.indexOf(p), fuse, lock: .5 });
  }
  function out(s, p, how) { p.rank = living(s).length; p.out = how; p.vx = p.vy = 0; s.b = s.b.filter(b => s.ps[b.h] !== p); s.wait = 1.1; }
  function boom(s, p) {
    out(s, p, 1); s.blasts++;
    for (const q of living(s)) { const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1; if (d < 2) { q.vx += dx / d * (2.6 - d) * 3.5; q.vy += dy / d * (2.6 - d) * 3.5; q.stun = .15; } }
    crumble(s, p.x, p.y);
  }
  function move(s, p, dt) {
    const k = p.stun > 0 ? 4 : 13, v = SPEED * (carries(s, p) ? FAST : 1) * (p.slow || 1), run = p.stun > 0 ? 0 : 1, l = Math.max(1, Math.hypot(p.ix, p.iy));
    p.stun = Math.max(0, p.stun - dt); p.cool = Math.max(0, p.cool - dt);
    if (p.dash > 0) p.dash -= dt; else { const e = 1 - Math.exp(-k * dt); p.vx += (p.ix / l * v * run - p.vx) * e; p.vy += (p.iy / l * v * run - p.vy) * e; }
    if (!(p.dash > 0) && !p.stun && firm(s, p.x, p.y)) { // running never throws anybody off: only a dash, a blast, a shove or the floor going away
      if (!firm(s, p.x + p.vx * dt, p.y)) p.vx = 0;
      if (!firm(s, p.x + p.vx * dt, p.y + p.vy * dt)) p.vy = 0;
    }
    p.x = clamp(p.x + p.vx * dt, -8, 8); p.y = clamp(p.y + p.vy * dt, -8, 8);
  }
  function dash(p) {
    let l = Math.hypot(p.ix, p.iy), x = p.ix, y = p.iy; if (l < .2) { x = p.vx; y = p.vy; l = Math.hypot(x, y); }
    if (p.out || p.cool > 0 || p.stun > 0 || l < .2) return false;
    p.vx = x / l * DASH; p.vy = y / l * DASH; p.dash = DASHT; p.cool = COOL; return true;
  }
  function push(s) { const l = living(s); for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) { const a = l[i], b = l[j], dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy) || .01, o = R * 2 - d; if (o > 0) { const x = dx / d * o / 2, y = dy / d * o / 2; a.x += x; a.y += y; b.x -= x; b.y -= y; } } }

  function step(s, dt) {
    s.t -= dt;
    if (s.ph === 'cuenta') { if (s.t <= 0) { s.ph = 'juega'; s.t = 0; } return; }
    if (s.ph === 'fin') { for (const p of living(s)) { p.ix = p.iy = 0; move(s, p, dt); } return; }
    for (const p of living(s)) { if (p.bot) brain(s, p, dt); move(s, p, dt); }
    push(s);
    s.g.forEach((v, i) => { if (v > 1) { v -= dt; s.g[i] = v <= 1 ? 0 : v; } });
    for (const p of living(s)) if (!firm(s, p.x, p.y) && living(s).length > 1) out(s, p, 2);
    for (const b of [...s.b]) {
      const p = s.ps[b.h]; if (!s.b.includes(b)) continue; b.fuse -= dt; b.lock = Math.max(0, b.lock - dt);
      if (b.fuse <= 0) { if (living(s).length > 1) boom(s, p); continue; }
      if (b.lock) continue;
      const q = living(s).filter(q => q !== p && !carries(s, q)).map(q => [Math.hypot(q.x - p.x, q.y - p.y), q]).sort((a, b) => a[0] - b[0])[0];
      if (q && q[0] < REACH) { b.h = s.ps.indexOf(q[1]); b.lock = .8; b.fuse = Math.max(b.fuse, 1.1); q[1].stun = .4; q[1].dash = 0; const d = q[0] || 1; p.vx = (p.x - q[1].x) / d * 5; p.vy = (p.y - q[1].y) / d * 5; } // never explodes at the very moment you get it
    }
    const l = living(s);
    if (l.length <= 1) { s.ph = 'fin'; s.t = END; s.b = []; if (l[0]) { l[0].rank = 1; l[0].crowns++; } return; }
    if ((s.wait -= dt) <= 0 && s.b.length < (l.length > 5 ? 2 : 1)) { give(s); s.wait = 1; }
  }

  // ---------- robots ----------
  const level = n => ({ count: Math.min(8, 4 + Math.floor((n - 1) / 4)), skill: Math.min(.9, .03 + n * .03), slow: Math.min(1, .78 + n * .014) });
  function brain(s, p, dt) {
    if ((p.think -= dt) > 0) return; p.think = .1 + (1 - p.skill) * .22 * s.rand();
    const mine = carries(s, p), foes = living(s).filter(q => q !== p), bad = foes.filter(q => carries(s, q)), noise = 1.6 * (1 - p.skill);
    const prey = mine && foes.filter(q => !carries(s, q)).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    let best = -1e9, bx = 0, by = 0;
    for (let i = 0; i < 17; i++) {
      const a = i / 16 * Math.PI * 2, r = i < 16 ? 1 : 0, dx = Math.cos(a) * r, dy = Math.sin(a) * r; let v = s.rand() * noise;
      for (const [d, cost] of [[.3, 60], [.7, 30], [1.2, 6], [1.8, 1.5]]) { const g = at(s, p.x + dx * d, p.y + dy * d); if (g !== 1) v -= g ? cost * .5 : cost; }
      const x = p.x + dx, y = p.y + dy;
      if (prey) v -= Math.hypot(x - prey.x - prey.vx * .25, y - prey.y - prey.vy * .25) * 3;
      else {
        for (const q of bad) { const d = Math.hypot(x - q.x, y - q.y); if (d < 4.5) v -= (4.5 - d) * (4.5 - d) * .7; }
        for (const q of foes) if (Math.hypot(x - q.x, y - q.y) < 1.1) v -= .6;
        v -= Math.hypot(x, y) * .25; if (!r && !bad.some(q => Math.hypot(p.x - q.x, p.y - q.y) < 3)) v += .8;
      }
      if (v > best) { best = v; bx = dx; by = dy; }
    }
    p.ix = bx; p.iy = by;
    if (p.cool || s.rand() > p.skill * .5 || !bx && !by || at(s, p.x + bx * 1.2, p.y + by * 1.2) !== 1 || at(s, p.x + bx * 1.9, p.y + by * 1.9) !== 1) return;
    if (prey && Math.hypot(prey.x - p.x, prey.y - p.y) < 2.2 || !mine && bad.some(q => Math.hypot(q.x - p.x, q.y - p.y) < 1.7)) dash(p);
  }

  // ---------- several phones ----------
  const r2 = v => Math.round(v * 100) / 100, PH = ['cuenta', 'juega', 'fin'];
  const pack = s => ({ n: s.n, m: s.map, h: PH.indexOf(s.ph), t: r2(s.t), c: s.blasts, w: r2(s.wait), g: s.g.map(v => v > 1 ? 2 : v).join(''), b: s.b.map(b => [b.h, r2(b.fuse), r2(b.lock)]), p: s.ps.map(p => [p.id, p.name, p.skin, +p.bot, r2(p.skill), p.crowns, p.out, p.rank, r2(p.x), r2(p.y), r2(p.vx), r2(p.vy), r2(p.ix), r2(p.iy), r2(p.dash), r2(p.cool), r2(p.stun)]) });
  const good = m => !!m && typeof m.g === 'string' && m.g.length === N * N && PH[m.h] && Array.isArray(m.b) && m.b.length < 4 && Array.isArray(m.p) && m.p.length > 1 && m.p.length < 9 && m.p.every(q => Array.isArray(q) && q.length === 17) && m.b.every(b => Array.isArray(b) && m.p[b[0]]);
  function apply(s, m, me) { // s is null the first time
    const old = s; s = s || { rand: Math.random, ps: [], g: [] };
    const fresh = !old || s.n !== m.n;
    s.ps = m.p.map((q, i) => {
      const p = s.ps[i] || player({}), was = [p.x, p.y, p.vx, p.vy, p.ix, p.iy, p.dash, p.cool], mineNow = q[0] === me && me && !q[3];
      [p.id, p.name, p.skin, p.bot, p.skill, p.crowns, p.out, p.rank, p.x, p.y, p.vx, p.vy, p.ix, p.iy, p.dash, p.cool, p.stun] = q.map((v, k) => k < 2 ? String(v).slice(0, 40) : num(v));
      p.name = p.name.slice(0, 12); p.bot = !!p.bot;
      const far = Math.hypot(p.x - was[0], p.y - was[1]);
      if (!fresh && !p.out && far < 1.6) { const k = mineNow ? .18 : .4; p.x = was[0] + (p.x - was[0]) * k; p.y = was[1] + (p.y - was[1]) * k; if (mineNow) { if (!p.stun) [p.vx, p.vy] = [was[2], was[3]]; [p.ix, p.iy] = [was[4], was[5]]; p.dash = p.stun ? 0 : was[6]; p.cool = Math.max(was[7], p.cool - .2); } }
      return p;
    });
    s.g = [...m.g].map((c, i) => c === '2' ? (s.g[i] > 1 ? s.g[i] : 1 + SHAKE * .8) : +c || 0);
    return Object.assign(s, { n: num(m.n), map: num(m.m), ph: PH[m.h], t: num(m.t), blasts: num(m.c), wait: num(m.w), b: m.b.map(b => ({ h: b[0], fuse: num(b[1]), lock: num(b[2]) })) });
  }
  function glide(s, dt) { // on a phone that is not the host: only movement, the rest comes in the next packet
    s.t -= dt; for (const b of s.b) b.fuse = Math.max(.05, b.fuse - dt);
    if (s.ph !== 'cuenta') { for (const p of living(s)) move(s, p, dt); push(s); }
    s.g.forEach((v, i) => { if (v > 1) s.g[i] = Math.max(1.01, v - dt); });
  }
  return { N, MID, R, MAPS, COOL, SHAKE, level, player, start, round, step, dash, living, carries, at, firm, pack, good, apply, glide };
})();
if (typeof module !== 'undefined') module.exports = Bomba;
