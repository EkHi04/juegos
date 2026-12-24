(async () => {
await Portal.init();
const $ = id => document.getElementById(id), cv = $('c'), g = cv.getContext('2d'), TAU = Math.PI * 2, INK = '#1e2a3c', B = Bomba;
const ES = /^(es|ca|gl|eu)\b/i.test(Portal.locale), touch = matchMedia('(pointer:coarse)').matches;
const T = ES ? {
  name: 'La bomba', play: '¡Jugar!', online: 'Jugar en línea', friends: 'Con amigos', hats: 'Sombreros', back: 'Volver', exit: 'Salir', mute: 'Sonido', coins: 'Monedas', you: 'TÚ', p2: 'J2', level: n => `Nivel ${n}`, left: n => `Quedan ${n}`,
  move: touch ? 'Arrastra el dedo para correr' : 'Corre con las flechas o WASD', dash: touch ? 'Un toque rápido: ¡acelerón!' : 'Espacio: ¡acelerón!', got: '¡Tienes la bomba! ¡Pásala!', go: '¡Corre!', fell: '¡Al vacío!', boom: '¡BUM!', saved: '¡Por los pelos!', wins: n => `¡Gana ${n}!`, win: '¡Has ganado!', tie: 'Nadie gana', duo1: 'J1: flechas e Intro · J2: WASD y Espacio', duo2: 'Cada uno, en su mitad de la pantalla',
  place: n => `Has quedado ${n}.º`, pass: 'Queda entre los 3 primeros para pasar de nivel', next: 'Siguiente nivel', again: 'Otra vez', twice: 'Doblar', twiceA: 'Ver un anuncio y doblar las monedas',
  same: touch ? 'Dos en este móvil' : 'Dos en este ordenador', create: 'Crear una sala', join: 'Entrar', code: 'Código', yourName: 'Tu nombre', rules: 'La sala se llena con robots hasta que lleguen tus amigos.', room: 'Código de la sala', help: 'Tus amigos abren este juego, pulsan «Con amigos» y escriben el código. Entran aunque ya estéis jugando.', invite: 'Invitar', ok: '¡A jugar!', linking: 'Conectando…', waiting: 'Esperando al que lleva la partida…', guest: 'Caja', bot: 'Bot', none: 'No hay ninguna sala con ese código', full: 'La sala está llena', other: 'No se ha podido conectar. Prueba otra vez', wear: 'Puesto', put: 'Poner', free: 'Gratis',
} : {
  name: 'Scaredy Bomb', play: 'Play!', online: 'Play online', friends: 'With friends', hats: 'Hats', back: 'Back', exit: 'Leave', mute: 'Sound', coins: 'Coins', you: 'YOU', p2: 'P2', level: n => `Level ${n}`, left: n => `${n} left`,
  move: touch ? 'Drag your finger to run' : 'Run with the arrows or WASD', dash: touch ? 'Quick tap: dash!' : 'Space: dash!', got: 'You have the bomb! Pass it!', go: 'Run!', fell: 'Into the void!', boom: 'BOOM!', saved: 'That was close!', wins: n => `${n} wins!`, win: 'You win!', tie: 'Nobody wins', duo1: 'P1: arrows and Enter · P2: WASD and Space', duo2: 'Each one on their half of the screen',
  place: n => `You came ${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`, pass: 'Finish in the top 3 to reach the next level', next: 'Next level', again: 'Try again', twice: 'Double', twiceA: 'Watch an ad and double your coins',
  same: touch ? 'Two on this phone' : 'Two on this computer', create: 'Create a room', join: 'Join', code: 'Code', yourName: 'Your name', rules: 'Robots fill the room until your friends arrive.', room: 'Room code', help: 'Your friends open this game, tap “With friends” and type the code. They can join while you play.', invite: 'Invite', ok: 'Let us play!', linking: 'Connecting…', waiting: 'Waiting for the player who runs the match…', guest: 'Box', bot: 'Bot', none: 'No room has that code', full: 'The room is full', other: 'Could not connect. Try again', wear: 'On', put: 'Wear', free: 'Free',
};
const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const COIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="#ffc83d" stroke="#1e2a3c" stroke-width="2.4"/><path d="M12 7.500v9" stroke="#a86a00" stroke-width="3" stroke-linecap="round"/></svg>';
const PRICE = [0, 60, 150, 300, 500, 800, 1200, 2000], PAINT = ['#ffb14e', '#6fd0ff', '#ff8fb8', '#9be36b', '#c39bff', '#ff7a5c', '#4fd6bd', '#ffe066'], NAMES = ['Paco', 'Lola', 'Max', 'Tina', 'Bruno', 'Nora', 'Leo', 'Greta', 'Hugo', 'Kika'];
const PAY = [50, 30, 20, 10, 8, 6, 5, 5], clamp = (v, a, b) => Math.max(a, Math.min(b, v)), any = l => l[Math.floor(Math.random() * l.length)], clean = v => String(v || '').replace(/\s+/g, ' ').trim().slice(0, 12);

// ---------- saved progress ----------
const KEY = 'bomba-1', S = { level: 1, coins: 0, hat: 0, own: [0], games: 0, me: '', mute: false };
try { Object.assign(S, JSON.parse(Portal.store.getItem(KEY))); } catch {}
const save = () => { try { Portal.store.setItem(KEY, JSON.stringify(S)); } catch {} };

// ---------- sound ----------
const quiet = () => S.mute || Portal.muted || Portal.busy;
const SOUNDS = ['madera1', 'madera2', 'madera3', 'caida', 'rotura', 'boton', 'compra', 'gana', 'pierde'];
const raw = SOUNDS.map(n => fetch(`sonido/${n}.mp3`).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null)), buf = {};
let ac, music, noise;
function wake() {
  if (ac) { if (ac.state !== 'running' && !document.hidden) ac.resume(); return; }
  try {
    ac = new AudioContext();
    SOUNDS.forEach((n, i) => raw[i].then(b => b && ac.decodeAudioData(b)).then(b => { if (b) buf[n] = b; }).catch(e => console.warn('sound', n, e)));
    music = new Audio('sonido/musica.mp3'); music.loop = true; music.playbackRate = 1.12;
    const v = ac.createGain(); v.gain.value = .2; ac.createMediaElementSource(music).connect(v).connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch { ac = null; }
}
function play(n, vol = .5, rate = 1) { if (!ac || !buf[n] || quiet()) return; const o = ac.createBufferSource(), v = ac.createGain(); o.buffer = buf[n]; o.playbackRate.value = rate; v.gain.value = vol; o.connect(v).connect(ac.destination); o.start(); }
function tone(from, to, secs, vol, type = 'triangle', late = 0) {
  if (!ac || quiet()) return;
  const t = ac.currentTime + late, o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + secs);
  v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + secs); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + secs);
}
function boomSound() {
  if (!ac || quiet()) return; tone(130, 36, .45, .7, 'sine');
  const t = ac.currentTime, n = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain(); n.buffer = noise; f.type = 'lowpass'; f.frequency.setValueAtTime(2400, t); f.frequency.exponentialRampToValueAtTime(160, t + .4); v.gain.setValueAtTime(.7, t); v.gain.exponentialRampToValueAtTime(.001, t + .5); n.connect(f).connect(v).connect(ac.destination); n.start(); n.stop(t + .5);
}

// ---------- the match: mode is demo, solo, duo or net ----------
const M = window.bridge && window.bridge.multiplayer, inRoom = () => !!M && !!M.roomId;
let mode = 'demo', s = null, prev = null, clock = 0, last = 0, bits = [], words = [], falls = [], shake = 0, flash = 0, banner = null, view = null, slow = 0, beepAt = 0, ending = 0, lev = 1;
const pads = [{ x: 0, y: 0, tap: 0 }, { x: 0, y: 0, tap: 0 }];
const mine = () => mode === 'net' ? [M.playerId] : mode === 'duo' ? ['yo', 'dos'] : mode === 'solo' ? ['yo'] : [];
const meP = () => s && s.ps.find(p => p.id === mine()[0]);
const robot = (i, skill, slow = 1) => B.player({ slow, id: 'bot' + i, name: `${T.bot} ${NAMES[(i + S.games) % NAMES.length]}`, skin: Math.random() < .5 ? 0 : 1 + Math.floor(Math.random() * 7), skill });
const human = (id, name, skin) => B.player({ id, name, skin, bot: false });
function begin(m) {
  mode = m; const n = lev = S.level; let ps = [], map = Math.floor(Math.random() * 6);
  if (m === 'solo') { ps = [human('yo', T.you, S.hat)]; map = n - 1; const q = B.level(n); for (let i = 1; i < q.count; i++) ps.push(robot(i, q.skill, q.slow)); }
  else { if (m === 'duo') ps = [human('yo', ES ? 'J1' : 'P1', S.hat), human('dos', T.p2, S.hat ? 0 : 2)]; while (ps.length < 6) ps.push(robot(ps.length, m === 'demo' ? .8 : .35)); }
  s = B.start(ps, map); fresh(); $('home').hidden = m !== 'demo'; $('exit').hidden = m === 'demo'; $('code').hidden = m !== 'net' || !friendly; Portal.play(m !== 'demo');
  if (m === 'solo') Portal.level('started', n);
}
function fresh() { prev = null; view = null; bits = []; words = []; falls = []; banner = null; ending = 0; beepAt = 0; for (const p of pads) p.x = p.y = 0; if (mode !== 'demo' && S.games < 3) { say(T.move, 0, 66, 25, '#fff', 3.4, true); say(T.dash, 0, 38, 21, '#ffc83d', 3.4, true); } if (mode === 'duo') say(touch ? T.duo2 : T.duo1, 0, 96, 21, '#fff', 3.4, true); }
function control() {
  const ids = mine(), away = $('box').open;
  ids.forEach((id, i) => { const p = s.ps.find(q => q.id === id), c = pads[i]; if (!p) return; if (mode === 'net' && !M.isHost) { if (p.out || away) { c.tap = 0; return; } } else p.bot = mode === 'net' && away; if (p.bot) { c.tap = 0; return; } p.ix = c.x; p.iy = c.y; if (c.tap) { if (s.ph === 'juega' && B.dash(p)) { taps++; tone(300, 900, .16, .1, 'sawtooth'); } c.tap = 0; } });
}
function advance(dt) {
  control(); const guest = mode === 'net' && !M.isHost;
  if (mode === 'net') { talk(); if (!guest) listenTo(); }
  for (let n = Math.max(1, Math.round(dt * 60)), i = 0; i < n; i++) guest ? B.glide(s, dt / n) : B.step(s, dt / n);
  watch();
  if (s.ph === 'fin' && s.t <= 0 && !guest && mode !== 'solo') { if (mode === 'net') seats(true); B.round(s, Math.floor(Math.random() * 6)); }
  const p = meP(); if (mode === 'solo' && !ending && (p.out || s.ph === 'fin')) ending = clock + 1.5; if (mode === 'solo' && ending && clock > ending && !$('box').open) result();
}

// Sound, sparks and words come from comparing with the frame before, so they are the same on every phone
function watch() {
  const now = { n: s.n, ph: s.ph, out: s.ps.map(p => p.out), held: s.b.map(b => s.ps[b.h].id), g: s.g.map(v => v ? 1 : 0), ids: s.ps.map(p => p.id) }, was = prev; prev = now;
  if (!was || was.n !== now.n) { if (was) { fresh(); prev = now; } banner = { t: mode === 'solo' ? T.level(lev) : '', at: clock, for: 1 }; return; }
  const me = mine();
  if (was.ph === 'cuenta' && now.ph === 'juega') { banner = { t: T.go, at: clock, for: 1 }; tone(660, 990, .25, .2, 'square'); }
  s.g.forEach((v, i) => { if (was.g[i] && !v && falls.length < 60) falls.push({ i: i % B.N - B.MID, j: Math.floor(i / B.N) - B.MID, t: 0 }); if (!v || v <= 1) return; });
  s.ps.forEach((p, i) => {
    if (was.out[i] || !p.out || was.ids[i] !== p.id) return; const own = me.includes(p.id);
    if (p.out === 1) { boomSound(); shake = 1; flash = .7; slow = .35; say(T.boom, p.x, p.y, 46, '#ffc83d', 1.1); chips(p.x, p.y, 46, 9, ['#e5383b', '#ffc83d', '#ff7a3d', INK, PAINT[i % 8]]); }
    else { tone(900, 120, .7, .14, 'sine'); say(T.fell, p.x, p.y, 25, '#fff', 1); falls.push({ p, k: i, x: p.x, y: p.y, t: 0 }); }
    if (own) play('pierde', .4);
  });
  s.b.forEach(b => { const p = s.ps[b.h]; if (was.held.includes(p.id)) return; const own = me.includes(p.id), from = was.held.find(id => !now.held.includes(id) && s.ps.some(q => q.id === id && !q.out)); play('madera' + (1 + Math.floor(Math.random() * 3)), .5, 1.2); chips(p.x, p.y, 10, 5, ['#fff', '#ffc83d']); if (own) { say(T.got, p.x, p.y - .4, 25, '#ff8f7a', 1.2); tone(220, 440, .2, .2, 'square'); } else if (me.includes(from) && b.fuse < 2.2) say(T.saved, p.x, p.y - .4, 25, '#8fe07c', 1.1); });
  if (was.ph !== 'fin' && now.ph === 'fin') {
    const w = B.living(s)[0], own = w && me.includes(w.id), p = meP(); banner = { t: !w ? T.tie : own && mode !== 'duo' ? T.win : T.wins(w.name), at: clock, for: 4.2, list: mode === 'net' || mode === 'duo' }; if (w) chips(w.x, w.y, 60, 9, PAINT); play('gana', mode === 'demo' ? 0 : .45);
    if (own) Portal.party();
    if (mode === 'net') { S.games++; if (p && p.rank) S.coins += PAY[p.rank - 1] || 5; save(); if (++rounds % 3 === 0 && Portal.due()) Portal.ad('midgame'); }
  }
}
function result() { // alone against robots
  const p = meP(), n = p.rank || 1, won = n <= 3, pay = PAY[n - 1] || 5; let twice = false;
  Portal.play(false); if (won) { Portal.level('completed', S.level); S.level++; } S.games++; S.coins += pay; save(); play(won ? 'gana' : 'pierde', n === 1 ? 0 : .3);
  const show = () => { const kids = [], w = el('span', { className: 'big', id: 'won' }); w.innerHTML = COIN; w.append('+' + pay * (twice ? 2 : 1)); const line = el('div', { className: 'row' }, w); if (!twice && Portal.canReward()) { const b = btn(T.twice, async () => { b.disabled = true; if (await Portal.ad('rewarded')) { twice = true; S.coins += pay; save(); play('compra'); } show(); }); b.setAttribute('aria-label', T.twiceA); line.append(b); }
    kids.push(line, btn(won ? T.next : T.again, async () => { close(); if (Portal.due()) await Portal.ad('midgame'); begin('solo'); }, 'go')); if (M && M.isSupported) kids.push(btn(T.online, () => enter('quick'), 'on')); kids.push(el('div', { className: 'row' }, btn(T.friends, friends), btn(T.hats, shop))); open(T.place(n), won ? '' : T.pass, kids, () => { close(); begin('solo'); }); };
  back = show; show();
}

// ---------- several phones: whoever hosts the room runs the match, and robots keep the seats of those who are missing ----------
let friendly = false, taps = 0, told = 0, said = '', inputs = {}, heard = 0, rounds = 0, busy = false, again = null;
const label = p => clean(p.properties && p.properties.name) || T.guest, hatOf = p => clamp(Math.floor(+(p.properties && p.properties.hat)) || 0, 0, 7);
function seats(between) { // host only
  if (!s) return; const here = M.players;
  s.ps.forEach((p, i) => { if (!p.id.startsWith('bot') && !here.some(q => q.id === p.id)) { const r = robot(i, .45); Object.assign(p, { id: r.id + '-' + s.n, name: r.name, skin: r.skin, skill: .45, bot: true, crowns: 0 }); } });
  for (const q of here) {
    let p = s.ps.find(o => o.id === q.id); if (p) { p.name = label(q); p.skin = hatOf(q); continue; }
    p = s.ps.filter(o => o.id.startsWith('bot')).sort((a, b) => !!a.out - !!b.out)[0]; if (!p && between && s.ps.length < 8) s.ps.push(p = B.player({}));
    if (p) { Object.assign(p, { id: q.id, name: label(q), skin: hatOf(q), crowns: 0, bot: q.id !== M.playerId, skill: .5 }); }
  }
}
function listenTo() { for (const p of s.ps) { if (p.id === M.playerId || p.id.startsWith('bot')) continue; const q = inputs[p.id]; p.bot = !q || q.away || clock - q.at > 2.5; if (p.bot) continue; p.ix = q.x; p.iy = q.y; if (q.d !== q.done) { if (s.ph === 'juega') B.dash(p); q.done = q.d; } } }
function talk() { const c = pads[0], v = { x: Math.round(c.x * 50) / 50, y: Math.round(c.y * 50) / 50, d: taps, a: +$('box').open }, k = JSON.stringify(v); if (clock > told + (k === said ? .6 : .06)) { told = clock; said = k; M.send('i', v); } }
function listen() {
  const on = (e, f) => M.on(window.bridge.EVENT_NAME['MULTIPLAYER_' + e], f), sit = () => { if (inRoom() && M.isHost && mode === 'net') seats(); };
  on('MESSAGE_RECEIVED', ({ type, data, from }) => { if (type !== 'i' || !data || ![data.x, data.y, data.d].every(Number.isFinite)) return; const q = inputs[from] ||= { done: data.d }; Object.assign(q, { x: clamp(data.x, -1, 1), y: clamp(data.y, -1, 1), d: data.d, away: !!data.a, at: clock }); });
  on('PLAYER_JOINED', p => { sit(); if (mode === 'net') play('boton', .4); }); on('PLAYER_UPDATED', sit); on('PLAYER_LEFT', p => { delete inputs[p.id]; sit(); });
  on('HOST_CHANGED', () => { if (mode === 'net' && inRoom() && M.isHost) { if (!s) hostGame(); seats(); } });
  on('ROOM_LEFT', () => { if (mode === 'net') { home(); if (!again && !busy) { friends(); say2(T.other); } } });
}
function hostGame() { const ps = []; while (ps.length < 6) ps.push(robot(ps.length, .45)); s = B.start(ps, Math.floor(Math.random() * 6)); seats(); fresh(); }
async function enter(kind, code) {
  if (busy) return; busy = true; wake(); if (!$('box').open) open(T.linking, '', []); else say2(T.linking);
  const name = kind === 'quick' ? `${T.guest} ${10 + Math.floor(Math.random() * 90)}` : clean(S.me) || T.guest; // strangers never see what somebody typed
  const opt = { playerProperties: { name, hat: S.hat }, syncState: { getState: () => mode === 'net' && s && M.isHost ? B.pack(s) : {}, applyState: got, updatesPerSecond: 10 } };
  try {
    if (inRoom()) await M.leaveRoom(); mode = 'net'; s = null; inputs = {}; heard = clock; rounds = 0; friendly = kind !== 'quick';
    await (kind === 'quick' ? M.joinOrCreateRoom({ maxPlayers: 8, filter: { v: 1, mode: 'bomba' }, ...opt }) : code ? M.joinRoom(code, opt) : M.createRoom({ maxPlayers: 8, isVisible: false, ...opt }));
    if (M.isHost && !s) hostGame(); $('home').hidden = true; $('exit').hidden = false; $('code').hidden = !friendly; $('code').textContent = `${T.code}: ${M.roomId}`; Portal.play(true); close(); if (kind === 'new') showCode();
  } catch (e) { console.warn('room', e); begin('demo'); friends(); say2({ MULTIPLAYER_ROOM_NOT_FOUND: T.none, MULTIPLAYER_ROOM_FULL: T.full }[e && e.code] || T.other); }
  busy = false;
}
function got(m) { if (mode !== 'net' || inRoom() && M.isHost || !B.good(m)) return; const first = !s; s = B.apply(s, m, M.playerId); heard = clock; if (first) fresh(); }
async function home() { const was = mode; begin('demo'); if (was === 'net' && inRoom()) M.leaveRoom(); if (was !== 'demo' && Portal.due() && !document.hidden) await Portal.ad('midgame'); }
document.addEventListener('visibilitychange', () => {
  if (ac) document.hidden ? (music.pause(), ac.suspend()) : ac.resume();
  if (document.hidden) { save(); if (mode === 'net' && inRoom() && M.isHost && M.players.length > 1) { again = { code: M.roomId, friendly }; M.leaveRoom(); } } // the others keep playing with a new host, and we come back
  else if (again) { const a = again; again = null; enter('join', a.code).then(() => { if (mode === 'net' && !a.friendly) { friendly = false; $('code').hidden = true; } }); }
});

// ---------- dialogs ----------
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const btn = (text, onclick, cls = '') => el('button', { type: 'button', textContent: text, className: cls, onclick: () => { wake(); play('boton', .4); onclick(); } });
let back = null, onBack = null;
function open(title, msg, kids, leave = close) { onBack = leave; const b = $('box'); b.replaceChildren(el('h2', { textContent: title }), el('p', { textContent: msg, role: 'status' }), el('div', { className: 'col' }, ...kids)); if (!b.open) b.showModal(); }
const close = () => { back = null; if ($('box').open) $('box').close(); }, say2 = t => { const p = $('box').querySelector('p'); if (p) p.textContent = t; }, goBack = () => back ? back() : close();
$('box').addEventListener('cancel', e => { e.preventDefault(); if (!busy && onBack) onBack(); });
function friends() {
  const me = el('input', { maxLength: 12, autocomplete: 'off', placeholder: T.yourName, value: S.me }), code = el('input', { maxLength: 8, autocomplete: 'off', spellcheck: false, className: 'up', placeholder: T.code, value: M && M.launchRoomId || '' }), keep = () => { S.me = clean(me.value); save(); };
  me.setAttribute('aria-label', T.yourName); code.setAttribute('aria-label', T.code); code.setAttribute('autocapitalize', 'characters');
  const kids = [btn(T.same, () => { close(); begin('duo'); }, 'go')];
  if (M && M.isSupported) kids.push(me, btn(T.create, () => { keep(); enter('new'); }, 'on'), el('form', { className: 'row', onsubmit: e => { e.preventDefault(); keep(); const c = code.value.trim().toUpperCase(); if (c) enter('join', c); } }, code, el('button', { textContent: T.join, className: 'on' })));
  kids.push(btn(T.back, goBack)); open(T.friends, M && M.isSupported ? T.rules : '', kids, goBack);
}
function showCode() { const kids = [el('div', { className: 'bigcode', textContent: M.roomId })]; if (M.isInviteSupported) kids.push(btn(T.invite, () => M.inviteToRoom({ text: T.name }).catch(e => console.warn('invite', e)), 'on')); kids.push(btn(T.ok, close, 'go')); open(T.room, T.help, kids); }
function shop() {
  const grid = el('div', { id: 'hats' });
  PRICE.forEach((cost, i) => {
    const own = S.own.includes(i), b = btn('', () => { if (!own) { S.coins -= cost; S.own.push(i); play('compra'); } S.hat = i; save(); shop(); }, S.hat === i ? 'mine' : ''), c = el('canvas', { width: 124, height: 132 }), x = c.getContext('2d'), t = el('span'); if (own) t.textContent = S.hat === i ? T.wear : T.put; else { t.innerHTML = COIN; t.append(String(cost)); }
    x.translate(62, 124); figure(x, 78, PAINT[0], i, { f: 0, look: [0, 0] }); b.append(c, t); b.disabled = !own && S.coins < cost; grid.append(b);
  });
  const w = el('span', { className: 'big' }); w.innerHTML = COIN; w.append(String(S.coins)); open(T.hats, '', [el('div', { className: 'row' }, w), grid, btn(T.back, goBack)], goBack);
}

// ---------- drawing ----------
let W = 0, H = 0, D = 1;
function resize() { D = Math.min(devicePixelRatio || 1, 2); W = innerWidth || 1; H = innerHeight || 1; cv.width = W * D; cv.height = H * D; g.setTransform(D, 0, 0, D, 0, 0); view = null; }
addEventListener('resize', resize);
const hash = n => { const x = Math.sin(n * 127.1) * 43758.5; return x - Math.floor(x); };
function hat(x, k, i, h) { // sits on the top edge, at -h
  x.fillStyle = '#e5383b'; x.beginPath();
  if (i === 1) { x.arc(0, -h, k * .3, Math.PI, 0); x.closePath(); x.fill(); x.stroke(); x.beginPath(); x.roundRect(k * .05, -h - k * .07, k * .46, k * .1, k * .05); x.fill(); x.stroke(); }
  if (i === 2) { x.fillStyle = '#c39bff'; x.moveTo(-k * .24, -h); x.lineTo(0, -h - k * .55); x.lineTo(k * .24, -h); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#ffc83d'; x.beginPath(); x.arc(0, -h - k * .56, k * .09, 0, TAU); x.fill(); x.stroke(); }
  if (i === 3) for (const e of [-1, 1]) { x.beginPath(); x.moveTo(e * k * .12, -h); x.quadraticCurveTo(e * k * .2, -h - k * .3, e * k * .42, -h - k * .36); x.quadraticCurveTo(e * k * .42, -h - k * .12, e * k * .36, -h); x.closePath(); x.fill(); x.stroke(); }
  if (i === 4) { x.fillStyle = '#fff'; x.arc(-k * .2, -h - k * .28, k * .16, 0, TAU); x.arc(k * .2, -h - k * .28, k * .16, 0, TAU); x.arc(0, -h - k * .36, k * .19, 0, TAU); x.stroke(); x.fill(); x.beginPath(); x.rect(-k * .25, -h - k * .22, k * .5, k * .22); x.fill(); x.stroke(); }
  if (i === 5) { x.fillStyle = '#46566d'; x.rect(-k * .25, -h - k * .42, k * .5, k * .42); x.fill(); x.stroke(); x.fillStyle = '#e5383b'; x.fillRect(-k * .23, -h - k * .15, k * .46, k * .1); x.fillStyle = '#46566d'; x.beginPath(); x.roundRect(-k * .42, -h - k * .05, k * .84, k * .1, k * .05); x.fill(); x.stroke(); }
  if (i === 6) { x.strokeStyle = INK; x.lineWidth = k * .15; x.ellipse(0, -h - k * .24, k * .28, k * .09, 0, 0, TAU); x.stroke(); x.strokeStyle = '#ffe066'; x.lineWidth = k * .07; x.stroke(); }
  if (i === 7) { x.fillStyle = '#ffc83d'; x.moveTo(-k * .32, -h); x.lineTo(-k * .38, -h - k * .36); x.lineTo(-k * .17, -h - k * .18); x.lineTo(0, -h - k * .44); x.lineTo(k * .17, -h - k * .18); x.lineTo(k * .38, -h - k * .36); x.lineTo(k * .32, -h); x.closePath(); x.fill(); x.stroke(); }
}
function figure(x, k, color, skin, o) { // k is the size of the box, the origin is the middle of its base
  const w = k * .94, h = k * .9, bad = o.f > .6, sad = o.f > .25; x.save(); x.lineWidth = Math.max(2, k * .07); x.strokeStyle = INK; x.lineJoin = x.lineCap = 'round';
  x.fillStyle = color; x.beginPath(); x.roundRect(-w / 2, -h, w, h, k * .16); x.fill(); x.fillStyle = '#00000018'; x.fillRect(-w / 2, -h * .2, w, h * .1); x.fillStyle = '#ffffff55'; x.beginPath(); x.roundRect(-w * .42, -h * .94, w * .84, h * .1, k * .05); x.fill(); x.beginPath(); x.roundRect(-w / 2, -h, w, h, k * .16); x.stroke();
  const cy = -h * .56, [lx, ly] = o.look;
  for (const e of [-1, 1]) {
    if (o.joy) { x.lineWidth = k * .07; x.beginPath(); x.arc(e * k * .2, cy + k * .03, k * .1, Math.PI + .3, -.3); x.stroke(); continue; }
    x.fillStyle = '#fff'; x.beginPath(); x.ellipse(e * k * .2 + lx * k * .05, cy, k * .145, k * (sad ? .19 : .16) * (o.blink ? .15 : 1), 0, 0, TAU); x.fill(); x.fillStyle = INK; x.beginPath(); x.ellipse(e * k * .2 + lx * k * .11, cy + ly * k * .06, k * (bad ? .05 : .08), k * (bad ? .05 : .09) * (o.blink ? .15 : 1), 0, 0, TAU); x.fill();
    if (sad) { x.lineWidth = k * .06; x.beginPath(); x.moveTo(e * k * .33, cy - k * .2); x.lineTo(e * k * .12, cy - k * .27); x.stroke(); }
  }
  x.lineWidth = k * .07; x.beginPath(); const my = cy + k * .3; if (bad) { x.fillStyle = INK; x.ellipse(lx * k * .05, my, k * .13, k * .12, 0, 0, TAU); x.fill(); } else x.arc(lx * k * .05, my - k * .07, k * .12, .3, Math.PI - .3), x.stroke();
  x.lineWidth = Math.max(2, k * .06); hat(x, k, skin, h); x.restore();
}
function bombShape(x, y, k, fuse) {
  const hot = fuse < 3 && Math.sin(clock * (fuse < 1.3 ? 45 : 24)) > 0, z = k * (.3 + (fuse < 3 ? Math.abs(Math.sin(clock * (fuse < 1.3 ? 22 : 12))) * .07 : 0)); g.lineWidth = Math.max(2, k * .06); g.strokeStyle = INK; g.lineCap = 'round';
  g.fillStyle = hot ? '#e5383b' : '#2c3a50'; g.beginPath(); g.arc(x, y, z, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#ffffff70'; g.beginPath(); g.arc(x - z * .35, y - z * .35, z * .22, 0, TAU); g.fill();
  g.strokeStyle = '#a5723c'; g.beginPath(); g.moveTo(x + z * .5, y - z * .8); g.quadraticCurveTo(x + z * .8, y - z * 1.5, x + z * 1.3, y - z * 1.35); g.stroke(); const q = .16 + hash(Math.floor(clock * 20)) * .12; g.fillStyle = '#ff7a3d'; g.beginPath(); g.arc(x + z * 1.35, y - z * 1.4, k * q, 0, TAU); g.fill(); g.fillStyle = '#ffe95c'; g.beginPath(); g.arc(x + z * 1.35, y - z * 1.4, k * q * .55, 0, TAU); g.fill();
}
function text(t, x, y, size, col, max = W - 16) { if (size < 1) return; const font = z => { g.font = `400 ${z}px "Lilita One",Nunito,sans-serif`; }; font(size); const w = g.measureText(t).width * 1.06; if (w > max) font(size *= max / w); g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = size * .24; g.strokeStyle = INK; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); }
const THEME = [['#4fb8ea', '#c9f1fa', '#8fe07c', '#79cf68', '#a5723c'], ['#ff9f6e', '#ffe3b0', '#ffd98a', '#f7c668', '#b5713a'], ['#6f7fe0', '#ffc9d6', '#f3f0ff', '#dcd6fb', '#7d73c4'], ['#2b2a6b', '#9a63a8', '#7fd6e8', '#63c2d8', '#35608f'], ['#2f9e8f', '#c8f5d8', '#ffc4a3', '#f7ab84', '#a85a48'], ['#e0568a', '#ffd6a8', '#fff3c9', '#f8e2a0', '#b9853f']];
const KY = .84;
function look() { // the picture closes in as the floor gets smaller
  let x0 = 9, x1 = -9, y0 = 9, y1 = -9; s.g.forEach((v, i) => { if (v) { const x = i % B.N - B.MID, y = Math.floor(i / B.N) - B.MID; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }); const ex = Math.max(1.5, (x1 - x0) / 2 + .5), ey = Math.max(1.5, (y1 - y0) / 2 + .5); const top = H < 480 ? 50 : 64;
  const k = Math.min(W / (ex * 2 + .8), (H - top - 24) / ((ey * 2 + 1.4) * KY), 92), to = { k, x: W / 2 - (x0 + x1) / 2 * k, y: top + (H - top) / 2 - ((y0 + y1) / 2 - .3) * k * KY }; if (!view) view = to; else for (const q in to) view[q] += (to[q] - view[q]) * .04; return view;
}
function draw() {
  const c = THEME[s ? s.map : 0], sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, c[0]); sky.addColorStop(1, c[1]); g.fillStyle = sky; g.fillRect(0, 0, W, H);
  g.fillStyle = '#ffffff70'; for (let j = 0; j < 9; j++) { const r = 18 + hash(j + 5) * 30, x = ((hash(j) * 1.4 * W + clock * (6 + hash(j + 3) * 12)) % (W * 1.4)) - W * .2, y = H * (.1 + hash(j + 9) * .9); g.beginPath(); g.arc(x, y, r, 0, TAU); g.arc(x + r, y + r * .25, r * .75, 0, TAU); g.arc(x - r, y + r * .3, r * .65, 0, TAU); g.fill(); }
  if (!s) { text(mode === 'net' && !busy ? T.waiting : '', W / 2, H / 2, 24, '#fff'); return; }
  const v = look(), k = v.k, X = x => v.x + x * k, Y = y => v.y + y * k * KY; g.save(); if (shake > .01) g.translate((Math.random() - .5) * shake * 22, (Math.random() - .5) * shake * 22);
  const slab = (x, y, col, depth, z = 1) => { const a = k * z, b = k * KY * z; g.fillStyle = c[4]; g.beginPath(); g.roundRect(x - a / 2, y - b / 2 + depth * .3, a, b + depth * .7, k * .12); g.fill(); g.fillStyle = col; g.beginPath(); g.roundRect(x - a / 2 + 1, y - b / 2 + 1, a - 2, b - 2, k * .12); g.fill(); };
  for (const f of falls) if (!f.p) { g.globalAlpha = clamp(1 - f.t, 0, 1); slab(X(f.i), Y(f.j) + f.t * f.t * k * 5, c[2], k * .35, 1 - f.t * .4); } g.globalAlpha = 1;
  for (const f of falls) if (f.p) { g.save(); g.globalAlpha = clamp(1.4 - f.t * 1.3, 0, 1); g.translate(X(f.x), Y(f.y) + f.t * f.t * k * 5 + k * .3); g.rotate(f.t * 5); g.scale(1 - f.t * .5, 1 - f.t * .5); figure(g, k * .86, PAINT[f.k % 8], f.p.skin, { f: 1, look: [0, 1] }); g.restore(); }
  for (let j = 0; j < B.N; j++) for (let i = 0; i < B.N; i++) { const q = s.g[j * B.N + i]; if (!q) continue; const r = q > 1 ? Math.sin(clock * 50 + i * 3 + j) * k * .035 : 0; slab(X(i - B.MID) + r, Y(j - B.MID) - r * .5, q > 1 ? (Math.sin(clock * 16) > 0 ? '#ff8f7a' : '#ffc4b0') : (i + j) % 2 ? c[2] : c[3], k * .45); }
  // boxes, from back to front
  const own = mine(), held = s.b.map(b => s.ps[b.h]);
  for (const p of s.ps.map((p, i) => [p, i]).filter(q => !q[0].out).sort((a, b) => a[0].y - b[0].y)) {
    const [q, i] = p, b = s.b.find(b => s.ps[b.h] === q), x = X(q.x), y = Y(q.y) + k * .3, sp = Math.hypot(q.vx, q.vy), hop = sp > .6 ? Math.abs(Math.sin(clock * 15 + i)) : 0, me = own.indexOf(q.id);
    let f = b ? 1 : 0, lx = q.vx / 4, ly = q.vy / 4; for (const o of held) if (o !== q) { const d = Math.hypot(o.x - q.x, o.y - q.y); f = Math.max(f, clamp(1.35 - d / 2.6, 0, 1)); if (d < 3.5) { lx = (o.x - q.x) / d; ly = (o.y - q.y) / d; } }
    g.fillStyle = '#1e2a3c40'; g.beginPath(); g.ellipse(x, y, k * .4, k * .17, 0, 0, TAU); g.fill();
    if (b) { g.strokeStyle = `rgba(229,56,59,${.55 + Math.sin(clock * 14) * .4})`; g.lineWidth = k * .09; g.beginPath(); g.ellipse(x, y - k * .05, k * .6, k * .42, 0, 0, TAU); g.stroke(); }
    if (me >= 0) { g.strokeStyle = '#fff'; g.lineWidth = k * .07; g.beginPath(); g.ellipse(x, y - k * .03, k * .52, k * .3, 0, 0, TAU * (1 - q.cool / B.COOL)); g.stroke(); }
    g.save(); g.translate(x, y - hop * k * .13); g.rotate(clamp(q.vx * .035, -.25, .25)); if (q.dash > 0) g.scale(1.18, .84); else g.scale(1 + (1 - hop) * .03, 1 - (1 - hop) * .03); if (f > .6) g.translate(Math.sin(clock * 60 + i) * k * .02, 0);
    figure(g, k * .86, PAINT[i % 8], q.skin, { f, look: [clamp(lx, -1, 1), clamp(ly, -1, 1)], joy: s.ph === 'fin', blink: f < .3 && hash(i + Math.floor(clock * 1.4)) > .92 }); g.restore();
    const high = y - k * (q.skin ? 1.25 : .95) - (b ? k * .75 : 0);
    if (b) { b.vx = b.who === q.id ? b.vx * .75 : clamp((b.lx ?? x) - x, -k * 3, k * 3); b.vy = b.who === q.id ? b.vy * .75 : clamp((b.ly ?? y) - y, -k * 3, k * 3); b.who = q.id; b.lx = x; b.ly = y; bombShape(x + b.vx, y - k * (q.skin ? 1.42 : 1.16) - hop * k * .2 + b.vy, k, b.fuse); }
    if (mode !== 'demo') { const z = clamp(k * .28, 11, 20); if (me >= 0) { text(mode === 'duo' ? q.name : T.you, x, high - 3, z * 1.1, me ? '#8fe07c' : '#ffc83d', 200); } else if (mode === 'net' && !q.id.startsWith('bot')) text(q.name, x, high, z, '#fff', k * 2.2); }
  }
  for (const q of bits) { g.globalAlpha = clamp(q.life * 2, 0, 1); g.fillStyle = q.c; g.save(); g.translate(X(q.x), Y(q.y) - q.z * k); g.rotate(q.a); g.fillRect(-q.r * k, -q.r * k, q.r * 2 * k, q.r * 2 * k); g.restore(); } g.globalAlpha = 1; g.restore();
  if (flash > .01) { g.fillStyle = `rgba(255,240,200,${flash})`; g.fillRect(0, 0, W, H); }
  for (const w of words) { const z = w.size * Math.min(1, w.age * 9 + .3, (w.life - w.age) * 7 + .05); text(w.t, w.mid ? W / 2 : clamp(X(w.x), W * .25, W * .75), w.mid ? H - w.y - (H > W ? H * .12 : $('code').hidden ? 0 : 46) : Y(w.y) - k - w.age * 34, z, w.c); }
  for (const p of pads) if (p.ptr != null) { g.globalAlpha = .45; g.fillStyle = '#fff'; g.beginPath(); g.arc(p.ox, p.oy, 46, 0, TAU); g.fill(); g.globalAlpha = .9; g.fillStyle = INK; g.beginPath(); g.arc(p.ox + p.x * 40, p.oy + p.y * 40, 21, 0, TAU); g.fill(); g.globalAlpha = 1; }
  if (s.ph === 'cuenta' && mode !== 'demo') { const z = Math.min(130, H * .25); text(String(Math.max(1, Math.ceil(s.t))), W / 2, H / 2 + z * .3, z * (1 - (1 - s.t % 1) * .3), '#fff'); }
  if (banner && banner.t && mode !== 'demo') { const a = clock - banner.at, q = clamp(a * 6, 0, 1) * clamp((banner.for - a) * 5, 0, 1), z = Math.min(62, H * .13); if (a < banner.for) { text(banner.t, W / 2, H * .24, z * q, '#fff'); if (banner.list) [...s.ps].filter(p => p.crowns).sort((a, b) => b.crowns - a.crowns).slice(0, 4).forEach((p, i) => { const y = H * .24 + z * .5 + (i + .6) * z * .62; text(`${p.name}   × ${p.crowns}`, W / 2 + z * .3, y, z * .45 * q, i ? '#fff' : '#ffc83d'); g.save(); g.translate(W / 2 - Math.min(150, W * .36), y); g.lineWidth = 2; g.strokeStyle = INK; hat(g, z * .5 * q, 7, 0); g.restore(); }); } }
  if (mode === 'net' && clock - heard > 4 && !M.isHost) text(T.waiting, W / 2, H * .85, 22, '#fff');
}
const chips = (x, y, n, sp, cols) => { for (let i = 0; i < n && bits.length < 240; i++) { const a = Math.random() * TAU, v = Math.random() * sp; bits.push({ x, y, z: .4, a, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 1 + Math.random() * sp * .6, r: .03 + Math.random() * .07, c: any(cols), life: .5 + Math.random() * .6 }); } };
const say = (t, x, y, size, c, life = .9, mid = false) => { if (mode !== 'demo' && words.length < 12) words.push({ t, x, y, size, c, life, mid, age: 0 }); };

// ---------- fingers and keys ----------
const RADIUS = 42, half = e => mode !== 'duo' ? 0 : W > H ? (e.clientX > W / 2 ? 1 : 0) : (e.clientY < H / 2 ? 1 : 0);
cv.addEventListener('pointerdown', e => { wake(); if (mode === 'demo') return; const p = pads[half(e)]; if (p.ptr != null) { p.tap = 1; return; } Object.assign(p, { ptr: e.pointerId, ox: e.clientX, oy: e.clientY, sx: e.clientX, sy: e.clientY, at: performance.now(), far: 0 }); try { cv.setPointerCapture(e.pointerId); } catch {} });
cv.addEventListener('pointermove', e => { const p = pads.find(p => p.ptr === e.pointerId); if (!p) return; let x = e.clientX - p.ox, y = e.clientY - p.oy; const d = Math.hypot(x, y); p.far = Math.max(p.far, Math.hypot(e.clientX - p.sx, e.clientY - p.sy)); if (d > RADIUS) { p.ox += x / d * (d - RADIUS); p.oy += y / d * (d - RADIUS); x *= RADIUS / d; y *= RADIUS / d; } const run = Math.hypot(x, y) > 7 ? Math.min(1, Math.hypot(x, y) / 24) / Math.hypot(x, y) : 0; p.x = x * run; p.y = y * run; });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { const p = pads.find(p => p.ptr === e.pointerId); if (!p) return; p.ptr = null; p.x = p.y = 0; if (n === 'pointerup' && p.far < 12 && performance.now() - p.at < 260) p.tap = 1; });
const down = new Set(), ARROWS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'], WASD = ['KeyA', 'KeyD', 'KeyW', 'KeyS'];
function keys() { const dir = l => [down.has(l[1]) - down.has(l[0]), down.has(l[3]) - down.has(l[2])], a = dir(ARROWS), b = dir(WASD); if (mode === 'duo') { [pads[0].x, pads[0].y] = a; [pads[1].x, pads[1].y] = b; } else { pads[0].x = clamp(a[0] + b[0], -1, 1); pads[0].y = clamp(a[1] + b[1], -1, 1); } }
addEventListener('keydown', e => { if ($('box').open || mode === 'demo') return; if (['Space', 'Enter', ...ARROWS].includes(e.code)) e.preventDefault(); if (e.repeat) return; wake(); if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ShiftLeft') pads[mode === 'duo' && e.code !== 'Enter' ? 1 : 0].tap = 1; else if (ARROWS.includes(e.code) || WASD.includes(e.code)) { down.add(e.code); keys(); } });
addEventListener('keyup', e => { if (down.delete(e.code)) keys(); }); addEventListener('blur', () => { if (down.size) { down.clear(); keys(); } });
cv.addEventListener('contextmenu', e => e.preventDefault());

// ---------- loop ----------
const set = (e, t) => { if (e.textContent !== t) e.textContent = t; };
function tick(now) {
  requestAnimationFrame(tick); const real = clamp((now - last) / 1000 || 0, 0, .25), dt = Math.min(real, .05); last = now;
  const stop = mode !== 'net' && (Portal.paused || Portal.busy || document.hidden) || mode === 'solo' && $('box').open;
  if (!stop && mode === 'net') clock += real; else if (!stop) clock += dt;
  if (!stop) {
    slow = Math.max(0, slow - dt); if (s) advance(mode === 'net' ? real : dt * (slow ? .45 : 1));
    shake *= Math.exp(-dt * 7); flash *= Math.exp(-dt * 8);
    for (const b of bits) { b.life -= dt; b.vz -= 12 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.a += dt * 6; } bits = bits.filter(b => b.life > 0);
    for (const w of words) w.age += dt; words = words.filter(w => w.age < w.life); for (const f of falls) f.t += dt; falls = falls.filter(f => f.t < 1.1);
    if (s && s.b.length && mode !== 'demo' && clock > beepAt) { const own = mine(), b = s.b.find(b => own.includes(s.ps[b.h].id)), fuse = (b || s.b.reduce((a, c) => a.fuse < c.fuse ? a : c)).fuse; beepAt = clock + clamp(fuse * .09, .09, .8); tone(b ? 1100 : 760, b ? 1100 : 760, .05, b ? .16 : .05, 'square'); }
  }
  if (music && music.paused !== quiet()) quiet() ? music.pause() : music.play().catch(() => {});
  if ($('coins').dataset.n !== String(S.coins)) { $('coins').dataset.n = S.coins; $('coins').innerHTML = COIN; $('coins').append(String(S.coins)); }
  set($('info'), s && mode !== 'demo' ? (mode === 'solo' ? T.level(lev) + ' · ' : '') + T.left(B.living(s).length) : ''); draw();
}
document.documentElement.lang = ES ? 'es' : 'en'; document.title = T.name; cv.setAttribute('aria-label', T.name); set($('name'), T.name); set($('play'), T.play); set($('online'), T.online); set($('friends'), T.friends); set($('shop'), T.hats); $('coins').setAttribute('aria-label', T.coins);
const paintMute = () => { $('mute').innerHTML = svg('<path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/>' + (S.mute ? '<path d="M17 9l5 6M22 9l-5 6"/>' : '<path d="M17 8.500a5 5 0 0 1 0 7M19.500 6a9 9 0 0 1 0 12"/>')); }; paintMute(); $('mute').setAttribute('aria-label', T.mute);
$('exit').innerHTML = svg('<path d="M14 5l-7 7 7 7"/>'); $('exit').setAttribute('aria-label', T.exit);
const press = (id, f) => { $(id).onclick = () => { wake(); play('boton', .4); $(id).blur(); f(); }; };
press('mute', () => { S.mute = !S.mute; save(); paintMute(); }); press('exit', home); press('play', () => begin('solo')); press('online', () => enter('quick')); press('friends', friends); press('shop', shop); press('code', showCode);
addEventListener('pagehide', save);
if (M && M.isSupported) { $('online').hidden = false; listen(); }
resize(); begin('demo'); if (M && M.isSupported && M.launchRoomId) friends(); Portal.loaded(); requestAnimationFrame(tick);
})();
