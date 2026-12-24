// Rules of the tower (no drawing). Boxes, collisions and gravity come from ../camion/fisica.js: the "truck" there, parked on a flat road, is our platform.
// Each floor is its own small world; heights on screen are the world's plus `up`, the height of the finished floors below.
if (typeof module !== 'undefined') globalThis.F = require('../camion/fisica.js');
const Tower = (() => {
  const SURF = F.BED.h, THICK = .4, HOOK = 3, HEARTS = 3;
  const spec = n => ({ goal: 3.2 + Math.min(n, 9) * .3, half: Math.max(1.4, 2.6 - n * .13), speed: 1.05 + Math.min(n, 12) * .11 });
  const EASY = ['dos', 'cubo', 'tres', 'uno'], MID = [...EASY, 'esquina', 'cubo', 'te', 'ele', 'jota'], HARD = [...MID, 'cuatro', 'pe', 'u', 'ese'];

  function newFloor(s) {
    const w = F.makeWorld(1), k = spec(s.floor);
    w.road = { len: 1e9, feats: [] }; w.pieces = [];
    w.truck.parts = [{ ox: 0, oy: THICK / 2, hw: k.half, hh: THICK / 2 }]; w.truck.mu = .9; F.refresh(w.truck);
    Object.assign(s, { w, k, falling: null, wait: 0, calm: 0 });
  }
  function start(rand = Math.random) {
    const s = { rand, floor: 0, up: 0, hearts: HEARTS, max: HEARTS, score: 0, count: 0, phase: 0, hookH: HOOK, hook: null, frozen: [], floors: [], gone: [], events: [], over: false };
    newFloor(s);
    return s;
  }
  function hang(s) {
    const pool = s.floor < 1 ? EASY : s.floor < 3 ? MID : HARD, r = s.rand();
    const kind = s.floor > 0 && r < .14 ? 'pesada' : s.floor > 2 && r < .26 ? 'hielo' : 'madera';
    const p = F.makePiece(pool[Math.floor(s.rand() * pool.length)], kind);
    const tall = p.parts.reduce((m, q) => Math.max(m, Math.abs(q.oy) + q.hh), 0) > p.parts.reduce((m, q) => Math.max(m, Math.abs(q.ox) + q.hw), 0) + .1;
    // lying flat at first; standing up more often the higher the tower
    p.a = p.rest = (s.rand() < .08 * Math.min(s.floor, 7) ? 1 : 0) * Math.PI / 2 + (tall ? Math.PI / 2 : 0); p.state = 'hook'; p.look = s.count++; s.hook = p;
  }
  function drop(s) {
    const p = s.hook; if (!p || s.over) return false;
    p.state = 'on'; p.vx = p.w = 0; p.vy = 2; F.refresh(p);
    s.w.pieces.push(p); s.falling = p; s.hook = null;
    return true;
  }
  const height = s => s.w.pieces.reduce((m, p) => p === s.falling ? m : Math.max(m, -SURF - p.box[1]), 0);

  function step(s) {
    const w = s.w;
    if (!s.over && !s.hook && !s.falling && (s.wait -= F.DT) <= 0) hang(s);
    F.step(w, false);
    for (const p of w.pieces) if (p !== s.falling) { p.vx *= .994; p.w *= .985; } // a touch of glue, so a good tower does not creep apart by itself
    for (const e of w.events) {
      if (e.t === 'cae') {
        w.pieces.splice(w.pieces.indexOf(e.p), 1);
        s.gone.push(Object.assign(e.p, { y: e.p.y - s.up, state: 'lost' }));
        if (e.p === s.falling) { s.falling = null; s.wait = .4; }
        if (!s.over) { s.hearts--; if (s.hearts <= 0) { s.over = true; s.hook = null; } }
      }
      s.events.push(e);
    }
    w.events.length = 0;
    if (s.falling && s.falling.hit > 0) { s.falling = null; s.wait = .35; }
    const top = height(s), still = !s.falling && w.pieces.every(p => Math.hypot(p.vx, p.vy) < .3 && Math.abs(p.w) < .3);
    s.calm = still ? s.calm + F.DT : 0;
    if (s.calm > .25 && !s.over) s.score = Math.max(s.score, s.up + top);
    if (s.calm > .5 && top >= s.k.goal && !s.over) { // the floor is finished: it is fixed for good and a new platform goes on top
      s.floors.push({ y: -SURF - s.up, half: s.k.half });
      for (const p of w.pieces) s.frozen.push(Object.assign(p, { y: p.y - s.up, state: 'fixed' }));
      s.up += top + THICK; s.hookH -= top + THICK; s.floor++; s.hearts = Math.min(s.max, s.hearts + 1);
      newFloor(s); s.events.push({ t: 'piso' });
    }
    s.hookH += (HOOK + height(s) - s.hookH) * (1 - Math.exp(-F.DT * 4));
    s.phase += s.k.speed * F.DT;
    if (s.hook) { s.hook.x = (s.k.half + 1) * Math.sin(s.phase); s.hook.y = -SURF - s.hookH; }
  }
  function revive(s) { s.over = false; s.hearts = 2; newFloor(s); s.wait = .3; }
  return { SURF, THICK, HEARTS, start, step, drop, height, revive, spec };
})();
if (typeof module !== 'undefined') module.exports = Tower;
