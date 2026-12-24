// Several phones, one tower: the phone that created the room runs the physics and sends snapshots; the others draw them and send their taps.
if (typeof module !== 'undefined') { globalThis.F = require('../camion/fisica.js'); globalThis.Tower = require('./torre.js'); }
const Red = (() => {
  const SHAPES = Object.keys(F.SHAPES), KINDS = Object.keys(F.KINDS), r = v => Math.round(v * 1e3) / 1e3;
  const one = p => [p.look, SHAPES.indexOf(p.shape), KINDS.indexOf(p.kind), r(p.x), r(p.y), r(p.a), r(p.rest)];
  const pack = s => ({ f: s.floor, u: r(s.up), h: r(s.hookH), q: r(s.phase), c: r(Math.min(s.calm, 1)), m: r(s.score), o: +s.over, k: s.hook && one(s.hook), d: s.falling ? s.falling.look : -1, p: s.w.pieces.map(one) });
  function make(q) { const p = F.makePiece(SHAPES[q[1]], KINDS[q[2]]); p.look = q[0]; [p.x, p.y, p.a, p.rest] = q.slice(3); p.to = q.slice(3, 6); return p; }

  function apply(s, m, dt = .1) {
    const w = s.w, was = s.hook ? [...w.pieces, s.hook] : w.pieces, landed = s.falling;
    if (m.f !== s.floor) {
      if (m.f === s.floor + 1) {
        s.floors.push({ y: -Tower.SURF - s.up, half: s.k.half });
        for (const p of w.pieces) { [p.x, p.y, p.a] = p.to; s.frozen.push(Object.assign(p, { y: p.y - s.up, state: 'fixed' })); }
      }
      w.pieces = []; s.floor = m.f; s.k = Tower.spec(m.f); s.events.push({ t: 'piso' });
    }
    const lost = w.pieces.filter(p => !m.p.some(q => q[0] === p.look));
    w.pieces = m.p.map(q => {
      const p = was.find(o => o.look === q[0]) || make(q);
      if (p.state !== 'on') { p.state = 'on'; p.vx = p.w = 0; p.vy = 2; } else { p.vx = (q[3] - p.to[0]) / dt; p.vy = (q[4] - p.to[1]) / dt; p.w = (q[5] - p.to[2]) / dt; }
      p.to = q.slice(3, 6); F.refresh(p); return p;
    });
    Object.assign(s, { up: m.u, hookH: m.h, calm: m.c, score: m.m, over: !!m.o, falling: w.pieces.find(p => p.look === m.d) || null });
    if (s.over) s.hearts = 0;
    for (const p of lost) { s.gone.push(Object.assign(p, { y: p.y - s.up, state: 'lost' })); s.events.push({ t: 'cae', p }); }
    if (landed && !s.falling && w.pieces.includes(landed)) s.events.push({ t: 'golpe', p: landed, f: 5 });
    // the crane swings by itself here, so it is smooth; the host's clock only corrects it
    if (!m.k) s.hook = null;
    else if (!s.hook || s.hook.look !== m.k[0]) { s.hook = make(m.k); s.hook.state = 'hook'; s.phase = m.q; s.held = 0; }
    else if (!s.held) s.phase += (m.q - s.phase) * (Math.abs(m.q - s.phase) > .6 ? 1 : .05);
  }
  function glide(s, dt) {
    const k = 1 - Math.exp(-dt * 16);
    for (const p of s.w.pieces) { p.x += (p.to[0] - p.x) * k; p.y += (p.to[1] - p.y) * k; p.a += (p.to[2] - p.a) * k; F.refresh(p); }
    if (s.held) s.held = Math.max(0, s.held - dt); else s.phase += s.k.speed * dt;
    if (s.hook) { s.hook.x = (s.k.half + 1) * Math.sin(s.phase); s.hook.y = -Tower.SURF - s.hookH; }
  }
  return { pack, apply, glide };
})();
if (typeof module !== 'undefined') module.exports = Red;
