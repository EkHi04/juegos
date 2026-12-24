(async () => {
await Portal.init();
const $ = id => document.getElementById(id), cv = $('c'), g = cv.getContext('2d'), TAU = Math.PI * 2, INK = '#1e2a3c';
const ES = /^(es|ca|gl|eu)\b/i.test(Portal.locale);
const T = ES ? {
  name: 'Torre de cajas miedosas', tap: 'Toca para soltar la caja', line: '¡Llega a la línea de meta!', floor: n => `¡Piso ${n} terminado!`, over: '¡Se ha caído!', rec: '¡Récord!', best: m => `Tu récord: ${m} m`, floors: n => n === 1 ? '1 piso terminado' : `${n} pisos terminados`,
  friends: 'Jugar con amigos', rules: 'Cada uno suelta una caja. ¡Al que se le caiga, pierde!', one: 'En este móvil, por turnos', many: 'Cada uno con su móvil', solo: 'Jugar solo', back: 'Volver', who: '¿Quién juega?', player: n => `Jugador ${n}`, plus: 'Añadir jugador', start: '¡Empezar!', yourName: 'Tu nombre', create: 'Crear una sala', code: 'Código', join: 'Entrar',
  room: 'Código de la sala', roomHelp: 'Tus amigos abren este juego, pulsan el botón de los amigos y escriben el código.', any: 'Cuando estéis todos, que uno le dé a ¡Empezar!', alone: 'Falta al menos un amigo', invite: 'Invitar', leave: 'Salir de la sala', linking: 'Conectando…', turn: n => `Le toca a ${n}`, mine: '¡Te toca!', loses: n => `¡Pierde ${n}!`, lose: '¡Has perdido!', high: m => `Habéis llegado a ${m} m`, rematch: 'Revancha', gone: 'El que llevaba la partida se ha ido', few: 'Os habéis quedado sin rivales', still: n => `Esperando a ${n}…`,
  errors: { MULTIPLAYER_ROOM_NOT_FOUND: 'No hay ninguna sala con ese código', MULTIPLAYER_ROOM_FULL: 'La sala está llena', other: 'No se ha podido conectar. Prueba otra vez' },
  again: 'Otra vez', go: 'Seguir la torre', goA: 'Ver un anuncio y seguir la torre', noAd: 'Ahora no hay anuncios', mute: 'Sonido', lives: n => `Vidas: ${n}`, num: 'es',
} : {
  name: 'Scaredy Tower', tap: 'Tap to drop the box', line: 'Reach the finish line!', floor: n => `Floor ${n} done!`, over: 'It fell over!', rec: 'New record!', best: m => `Your best: ${m} m`, floors: n => n === 1 ? '1 floor finished' : `${n} floors finished`,
  friends: 'Play with friends', rules: 'Everyone drops one box. Whoever makes it fall loses!', one: 'On this phone, taking turns', many: 'Everyone on their own phone', solo: 'Play alone', back: 'Back', who: 'Who is playing?', player: n => `Player ${n}`, plus: 'Add a player', start: 'Start!', yourName: 'Your name', create: 'Create a room', code: 'Code', join: 'Join',
  room: 'Room code', roomHelp: 'Your friends open this game, tap the friends button and type the code.', any: 'When everyone is here, one of you taps Start', alone: 'You need at least one friend', invite: 'Invite', leave: 'Leave the room', linking: 'Connecting…', turn: n => `${n}'s turn`, mine: 'Your turn!', loses: n => `${n} loses!`, lose: 'You lose!', high: m => `You all reached ${m} m`, rematch: 'Rematch', gone: 'The player running the match left', few: 'Everyone else left', still: n => `Waiting for ${n}…`,
  errors: { MULTIPLAYER_ROOM_NOT_FOUND: 'No room has that code', MULTIPLAYER_ROOM_FULL: 'The room is full', other: 'Could not connect. Try again' },
  again: 'Play again', go: 'Keep building', goA: 'Watch an ad and keep building', noAd: 'No ad available right now', mute: 'Sound', lives: n => `Lives: ${n}`, num: 'en',
};
const metres = m => m.toLocaleString(T.num, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

// ---------- saved progress ----------
const KEY = 'torre-1', S = { best: 0, games: 0, mute: false };
try { Object.assign(S, JSON.parse(Portal.store.getItem(KEY))); } catch {}
const save = () => { try { Portal.store.setItem(KEY, JSON.stringify(S)); } catch {} };

// ---------- sound ----------
const quiet = () => S.mute || Portal.muted || Portal.busy;
const NAMES = ['madera1', 'madera2', 'madera3', 'metal', 'vidrio', 'caida', 'girar', 'boton', 'compra', 'gana', 'pierde'];
const raw = NAMES.map(n => fetch(`sonido/${n}.mp3`).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null)), buf = {};
let ac, music;
function wake() {
  if (ac) { if (ac.state !== 'running' && !document.hidden) ac.resume(); return; }
  try {
    ac = new AudioContext();
    NAMES.forEach((n, i) => raw[i].then(b => b && ac.decodeAudioData(b)).then(b => { if (b) buf[n] = b; }).catch(e => console.warn('sound', n, e)));
    music = new Audio('sonido/musica.mp3'); music.loop = true;
    const v = ac.createGain(); v.gain.value = .22; ac.createMediaElementSource(music).connect(v).connect(ac.destination);
  } catch { ac = null; }
}
function play(n, vol = .5, rate = 1) {
  if (!ac || !buf[n] || quiet()) return;
  const o = ac.createBufferSource(), v = ac.createGain(); o.buffer = buf[n]; o.playbackRate.value = rate; v.gain.value = vol; o.connect(v).connect(ac.destination); o.start();
}
const knock = (p, vol) => play(p.kind === 'pesada' ? 'metal' : p.kind === 'hielo' ? 'vidrio' : 'madera' + (1 + Math.floor(Math.random() * 3)), vol, .9 + Math.random() * .2);
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? (music.pause(), ac.suspend()) : ac.resume(); });

// ---------- game ----------
let s, W = 0, H = 0, acc = 0, last = 0, clock = 0, bits = [], thumpAt = 0, endAt = 0, shown = false, revived = false, banner = 0, first = !S.games, drops = 0, party = null;
const cam = { x: 0, y: -4, s: 40 };
function begin() {
  s = Tower.start(); if (party) s.hearts = s.max = 1; bits = []; endAt = 0; shown = revived = false; drops = 0; banner = 0;
  aim(1); hud(); Portal.play(true); Portal.level('started', 1);
}
function resize() { const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); }
function aim(k) {
  let z, y;
  if (s.over) { const tall = s.up + Tower.height(s) + 7; z = Math.min(W / 9, H / Math.max(tall, 12)); y = H * .42 / z * -1 + 1.6; } // the whole tower
  else { z = Math.min(W / 8, H / 11.5, 90); y = Math.min(-H * .28 / z, -Tower.SURF - s.up - s.hookH + H * .5 / z - Math.max(3, 125 / z)); } // the ground stays near the bottom until the tower grows
  cam.s += (z - cam.s) * k; cam.y += (y - cam.y) * k;
}
function drop() {
  wake();
  if (Portal.paused || Portal.busy || document.querySelector('dialog[open]')) return;
  if (party && party.net && party.people[party.turn].id !== M.playerId) return;
  if (guest()) { if (s.hook && !s.held && !s.over) { s.held = 1.5; M.send('drop', { n: s.hook.look, x: s.hook.x }, { to: party.host }); play('girar', .4); drops++; } return; }
  if (Tower.drop(s)) { play('girar', .4); drops++; if (party) party.last = party.turn; }
}
cv.addEventListener('pointerdown', e => { if (!e.button) drop(); });
cv.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => { if (!document.querySelector('dialog[open]') && [' ', 'Enter', 'ArrowDown'].includes(e.key) && !e.repeat && !(e.target.closest && e.target.closest('button'))) { drop(); e.preventDefault(); } });
addEventListener('resize', resize);
$('mute').onclick = () => { S.mute = !S.mute; save(); wake(); hud(); $('mute').blur(); };

let was = '';
function hud() {
  const now = [Math.max(0, s.hearts), metres(s.score), S.mute, party && [party.turn, party.net && Math.ceil(party.left), s.over]].join();
  if (now === was) return; was = now;
  $('high').textContent = metres(s.score) + ' m';
  $('lives').hidden = !!party; $('turn').hidden = !party || s.over;
  if (party) { const p = party.people[party.turn], mine = party.net && p.id === M.playerId; $('turn').textContent = (mine ? T.mine : T.turn(p.name)) + (party.net && party.left < 6 ? ' ' + Math.ceil(party.left) : ''); $('turn').classList.toggle('mine', !!mine); }
  $('lives').setAttribute('aria-label', T.lives(Math.max(0, s.hearts)));
  $('lives').innerHTML = [1, 2, 3].map(i => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C5 15.500 2 12 2 8a5.300 5.300 0 0 1 10-2.500A5.300 5.300 0 0 1 22 8c0 4-3 7.500-10 13z" fill="${i <= s.hearts ? '#e5383b' : '#1e2a3c33'}" stroke="${INK}" stroke-width="2.200" stroke-linejoin="round"/></svg>`).join('');
  $('mute').innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/>${S.mute ? '<path d="M17 9l5 6m0-6l-5 6"/>' : '<path d="M17 8.5a5 5 0 0 1 0 7M19.5 6a9 9 0 0 1 0 12"/>'}</svg>`;
  $('mute').setAttribute('aria-pressed', S.mute);
}
function tip() {
  const t = s.over ? '' : guest() && clock - party.heard > 3 ? T.still(name(party.host)) : clock < banner ? T.floor(s.floor) : first && !drops ? (party && party.net && party.people[party.turn].id !== M.playerId ? '' : T.tap) : first && s.floor === 0 && drops < 4 && drops > 1 ? T.line : '';
  $('tip').hidden = !t; if (t && $('tip').textContent !== t) $('tip').textContent = t;
}
function finish() {
  shown = true; Portal.play(false); Portal.level('failed', s.floor + 1);
  if (party) {
    const p = party.people[party.last]; S.games++; first = false; save();
    $('title').textContent = party.net && p.id === M.playerId ? T.lose : T.loses(p.name); $('score').textContent = metres(s.score) + ' m'; $('msg').textContent = T.high(metres(s.score));
    $('more').hidden = true; $('again').textContent = T.rematch; $('again').hidden = false; $('quit').hidden = false;
    if (party.net) { party.done = true; seats(); }
    $('party').close(); $('end').showModal(); play('pierde', .5); return;
  }
  $('again').textContent = T.again; $('again').hidden = false; $('quit').hidden = true;
  const rec = s.score > S.best + .05; S.best = Math.max(S.best, s.score); S.games++; first = false; save();
  if (rec) Portal.party();
  $('title').textContent = rec ? T.rec : T.over; $('score').textContent = metres(s.score) + ' m';
  $('msg').textContent = T.floors(s.floor) + (rec ? '' : ' · ' + T.best(metres(S.best)));
  $('more').hidden = revived || !Portal.canReward();
  $('end').showModal(); ($('more').hidden ? $('again') : $('more')).focus();
  play(rec ? 'gana' : 'pierde', .5);
}
$('end').addEventListener('cancel', e => e.preventDefault());
$('again').onclick = async () => {
  play('boton', .3); $('end').close();
  if (party && party.net) return M.players.length > 1 ? startNet() : show('room');
  if (party) party = match(party.people, false, party.last);
  if (S.games > 2 && Portal.due()) { $('wait').hidden = false; await Portal.ad('midgame'); $('wait').hidden = true; }
  begin();
};
$('more').onclick = async () => {
  const all = [$('more'), $('again')]; all.forEach(b => { b.disabled = true; });
  const ok = await Portal.ad('rewarded');
  all.forEach(b => { b.disabled = false; });
  if (!ok) { $('more').hidden = true; $('msg').textContent = T.noAd; $('again').focus(); return; }
  revived = true; shown = false; endAt = 0; Tower.revive(s); $('end').close(); Portal.play(true); Portal.level('started', s.floor + 1); play('compra', .5);
};

// ---------- friends: party = the match being played, on one phone or in a Playgama room ----------
const M = window.bridge && window.bridge.multiplayer, LIMIT = 12, clean = v => String(v || '').trim().slice(0, 12);
// whoever starts a match runs it. Not Playgama's own host: when that one leaves, its server may never confirm the next
const boss = () => !!party && party.host === M.playerId, guest = () => !!party && party.net && !boss(), online = () => !!M && !!M.roomId;
const name = id => { const i = M.players.findIndex(p => p.id === id); return i < 0 ? '?' : clean(M.players[i].properties.name) || T.player(i + 1); };
const match = (people, net, first = 0, host = null) => ({ people, net, turn: first, last: first, box: -1, left: LIMIT, heard: clock, sent: 0, done: false, host });
const next = () => { for (let i = 1; i <= party.people.length; i++) { const k = (party.turn + i) % party.people.length; if (!party.people[k].out) return k; } return party.turn; };
let view = '', busy = false;
function show(v, msg) {
  view = v; $('end').close();
  for (const k of ['menu', 'one', 'net', 'room']) $('v' + k).hidden = k !== v;
  $('ptitle').textContent = v === 'one' ? T.who : v === 'room' ? T.room : v === 'net' ? T.many : T.friends;
  $('pmsg').textContent = msg || (v === 'menu' ? T.rules : v === 'room' ? T.roomHelp : '');
  $('many').hidden = !M || !M.isSupported; $('solo').hidden = !party; $('back').hidden = v === 'room' && (!party || party.done);
  if (v === 'one' && !$('names').children.length) for (let i = 0; i < Math.max(2, (S.names || []).length); i++) row();
  if (v === 'room') { seats(); if (msg) $('pmsg').textContent = msg; }
  if (!$('party').open) $('party').showModal();
}
function row() {
  const n = $('names').children.length, q = document.createElement('input'); if (n > 7) return;
  q.maxLength = 12; q.autocomplete = 'off'; q.placeholder = T.player(n + 1); q.setAttribute('aria-label', T.player(n + 1)); q.value = (S.names || [])[n] || '';
  $('names').append(q); $('plus').hidden = n > 6;
}
function seats() { // who is in the room, in the lobby and after a match
  if (!online()) return;
  const enough = M.players.length > 1, playing = party && !party.done;
  $('roomcode').textContent = M.roomId; $('people').replaceChildren(...M.players.map(p => Object.assign(document.createElement('li'), { textContent: name(p.id) })));
  $('gonet').hidden = playing || !enough; $('invite').hidden = !M.isInviteSupported;
  if (view === 'room' && !playing && enough) $('pmsg').textContent = T.any;
  if (party && party.done && !enough) $('msg').textContent = T.few;
}
function enter(p) { party = p; $('party').close(); $('end').close(); begin(); }
function alone() { party = null; begin(); }
function startNet() {
  const people = M.players.map(p => ({ id: p.id, name: name(p.id) })), first = Math.max(0, people.findIndex(p => party && p.id === party.people[party.last].id));
  enter(match(people, true, first, M.playerId)); M.send('go', { people, first });
}
async function link(what) {
  if (busy) return; busy = true; S.me = clean($('me').value); save(); $('pmsg').textContent = T.linking;
  const me = { playerProperties: { name: S.me }, syncState: { updatesPerSecond: 5 } }; // we don't sync with it, but at the default 1 a room and a new host take seconds to be ready
  try { await (what ? M.joinRoom(what, me) : M.createRoom({ maxPlayers: 8, isVisible: false, ...me })); alone(); show('room'); }
  catch (e) { console.warn('room', e); $('pmsg').textContent = T.errors[e && e.code] || T.errors.other; }
  busy = false;
}
function turns(dt) { // only where the physics runs
  if (Portal.paused || Portal.busy) return;
  if (s.hook && s.hook.look !== party.box) { if (party.box >= 0) party.turn = next(); party.box = s.hook.look; party.left = LIMIT; }
  if (!party.net || party.done) return;
  if (s.hook && (party.left -= dt) <= 0) { party.last = party.turn; Tower.drop(s); }
  if ((party.sent += dt) >= .1) { party.sent = 0; M.send('st', { ...Red.pack(s), t: party.turn, l: party.last, z: Math.max(0, party.left) }); }
}
if (M) {
  const on = (e, f) => M.on(window.bridge.EVENT_NAME['MULTIPLAYER_' + e], f);
  on('MESSAGE_RECEIVED', ({ type, data, from }) => {
    if (type === 'drop' && boss() && party && party.net && s.hook && data.n === s.hook.look && party.people[party.turn].id === from && Number.isFinite(data.x)) {
      s.hook.x = F.clamp(data.x, -s.k.half - 1, s.k.half + 1); party.last = party.turn; if (Tower.drop(s)) play('girar', .4);
    }
    if (type === 'hi' && boss() && party && party.net) M.send('go', { people: party.people, first: party.turn }, { to: from }); // lost the connection, or came in late and watches this match
    // two started at once: everyone keeps the one with the lower id
    if (type === 'go' && !(party && party.net && !party.done && !s.over && party.host < from)) enter(match(data.people.map(p => ({ id: p.id, name: clean(p.name), out: !!p.out })), true, data.first, from));
    if (type === 'st') {
      if (!party || !party.net) { if (clock > asked) { asked = clock + 2; M.send('hi', {}, { to: from }); } return; }
      if (party.done || from !== party.host) return;
      party.heard = clock; party.turn = data.t; party.last = data.l; party.left = data.z; Red.apply(s, data);
    }
  });
  on('PLAYER_JOINED', seats); on('PLAYER_UPDATED', seats);
  on('PLAYER_LEFT', p => {
    if (party && party.net && !party.done) {
      const q = party.people.find(o => o.id === p.id); if (q) q.out = true;
      if (party.people.filter(o => !o.out).length < 2) { alone(); return show('room', T.few); }
      if (p.id === party.host) { alone(); return show('room', T.gone); }
      if (boss() && q === party.people[party.turn] && s.hook) { party.turn = next(); party.left = LIMIT; }
    }
    seats();
  });
  on('ROOM_LEFT', why => { if (party && party.net) alone(); if (why !== 'left') show('menu', T.errors.other); });
}
let asked = 0;
$('party').addEventListener('cancel', e => { if ($('back').hidden) e.preventDefault(); });
$('friends').onclick = () => { wake(); $('friends').blur(); show(online() ? 'room' : 'menu'); };
$('one').onclick = () => show('one');
$('many').onclick = () => { $('me').value = S.me || ''; show('net'); };
$('solo').onclick = () => { $('party').close(); alone(); };
$('plus').onclick = () => { row(); $('names').lastChild.focus(); };
$('vone').onsubmit = e => {
  e.preventDefault(); wake(); S.names = [...$('names').children].map(q => clean(q.value)); save();
  enter(match(S.names.map((n, i) => ({ name: n || T.player(i + 1) })), false));
};
$('create').onclick = () => { wake(); link(''); };
$('fjoin').onsubmit = e => { e.preventDefault(); wake(); const c = $('code').value.trim().toUpperCase(); if (c) link(c); };
$('gonet').onclick = startNet;
$('invite').onclick = () => M.inviteToRoom({ text: T.friends }).catch(e => console.warn('invite', e));
$('leave').onclick = () => { M.leaveRoom(); alone(); show('menu'); };
$('back').onclick = () => view === 'menu' || view === 'room' ? $('party').close() : show('menu');
$('quit').onclick = () => { $('end').close(); if (online()) M.leaveRoom(); alone(); };

// ---------- drawing ----------
const SKY = [[0, '#5cc5ea', '#d3f3f4'], [16, '#4f9fe0', '#ffe9c4'], [34, '#ef7f7a', '#ffd79a'], [55, '#3d3f8f', '#c06a9c'], [80, '#0e1238', '#2b2a6b'], [1e9, '#0e1238', '#2b2a6b']];
const PAINT = ['#ff9d3c', '#ffd047', '#ff7a6b', '#7ccf6a', '#c98af0'];
const X = x => (x - cam.x) * cam.s + W / 2, Y = y => (y - cam.y) * cam.s + H / 2;
const hash = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
const mix = (a, b, k) => { const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), u = p(a), v = p(b); return `rgb(${u.map((q, i) => Math.round(q + (v[i] - q) * k))})`; };

function piece(p, x, y, fear) { // same boxes as in the truck game
  g.save(); g.translate(x, y); g.rotate(p.a); g.scale(cam.s, cam.s); g.lineJoin = 'round';
  const all = e => { g.beginPath(); for (const q of p.parts) g.roundRect(q.ox - q.hw - e, q.oy - q.hh - e, 2 * (q.hw + e), 2 * (q.hh + e), .1); };
  g.strokeStyle = INK; g.lineWidth = .11; all(-.05); g.stroke(); all(-.045); g.fillStyle = p.kind === 'pesada' ? '#7486a0' : p.kind === 'hielo' ? '#b5ecff' : PAINT[p.look % PAINT.length]; g.fill();
  // cover the outline where two parts of one box meet, or it looks like two boxes
  for (const a of p.cells) for (const b of p.cells) if (Math.abs(b[0] - a[0]) < .1 && Math.abs(b[1] - a[1] - F.CS) < .1) g.fillRect(a[0] - .395, a[1] + .3, .79, .3);
  for (const [cx, cy] of p.cells) {
    const h = F.CS / 2;
    if (p.kind === 'madera') { g.fillStyle = '#00000014'; g.fillRect(cx - h + .06, cy - .16, F.CS - .12, .05); g.fillRect(cx - h + .06, cy + .14, F.CS - .12, .05); }
    if (p.kind === 'pesada') { g.fillStyle = '#4a5a72'; for (const k of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.beginPath(); g.arc(cx + k[0] * .29, cy + k[1] * .29, .05, 0, TAU); g.fill(); } }
    if (p.kind === 'hielo') { g.strokeStyle = '#ffffffcc'; g.lineWidth = .07; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx - .27, cy - .06); g.lineTo(cx - .06, cy - .27); g.stroke(); }
  }
  const c = p.cells.reduce((m, q) => Math.hypot(...q) < Math.hypot(...m) ? q : m);
  g.translate(c[0], c[1]); g.rotate(-Math.round(p.a / (Math.PI / 2)) * Math.PI / 2);
  const blink = !fear && hash(p.id + Math.floor(clock * 1.3)) > .9 ? .15 : 1, down = p.state === 'hook' ? .04 : 0;
  if (fear) g.translate(Math.sin(clock * 55 + p.id) * .015, 0);
  for (const e of [-.17, .17]) {
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(e, -.07, .12, (fear ? .16 : .13) * blink, 0, 0, TAU); g.fill();
    g.fillStyle = INK; g.beginPath(); g.ellipse(e, -.06 + down, .06, (fear ? .05 : .07) * blink, 0, 0, TAU); g.fill();
  }
  g.strokeStyle = INK; g.lineWidth = .055; g.lineCap = 'round'; g.beginPath();
  if (fear) { g.ellipse(0, .19, .09, .11, 0, 0, TAU); g.fillStyle = INK; g.fill(); }
  else if (p.state === 'hook') { g.moveTo(-.1, .18); g.quadraticCurveTo(-.05, .13, 0, .18); g.quadraticCurveTo(.05, .23, .1, .18); g.stroke(); }
  else { g.arc(0, .1, .1, .25, Math.PI - .25); g.stroke(); }
  g.restore();
}
function slab(y, half) {
  const k = cam.s, x = X(-half), w = 2 * half * k; g.lineWidth = .11 * k; g.strokeStyle = INK; g.lineJoin = 'round';
  g.fillStyle = '#ffc83d'; g.beginPath(); g.roundRect(x + .05 * k, Y(y) + .05 * k, w - .1 * k, (Tower.THICK - .1) * k, .06 * k); g.fill(); g.stroke();
  g.save(); g.clip(); g.fillStyle = INK; for (let i = 0; i < w / k + 1; i += .8) { g.beginPath(); g.moveTo(x + i * k, Y(y + .4)); g.lineTo(x + (i + .3) * k, Y(y + .4)); g.lineTo(x + (i + .5) * k, Y(y)); g.lineTo(x + (i + .2) * k, Y(y)); g.fill(); } g.restore();
}
function background() {
  const m = Math.max(0, -cam.y), i = SKY.findIndex(q => q[0] > m), a = SKY[i - 1], b = SKY[i], k = (m - a[0]) / (b[0] - a[0]);
  const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, mix(a[1], b[1], k)); sky.addColorStop(1, mix(a[2], b[2], k)); g.fillStyle = sky; g.fillRect(0, 0, W, H);
  const night = F.clamp((m - 42) / 25, 0, 1);
  if (night) { g.globalAlpha = night; g.fillStyle = '#fff'; for (let j = 0; j < 70; j++) { const r = 1 + hash(j + 7) * 1.6; g.fillRect(hash(j) * W, ((hash(j + 90) * H * 1.2 + m * 2) % (H * 1.2)), r, r); } g.globalAlpha = 1; }
  g.fillStyle = night > .5 ? '#f3efff' : '#fff3b0'; g.beginPath(); g.arc(W * .8, H * .27, Math.min(W, H) * .08, 0, TAU); g.fill();
  if (night > .5) { g.fillStyle = '#d8d2ee'; for (const c of [[-.03, -.02, .016], [.02, .025, .022], [.03, -.03, .01]]) { g.beginPath(); g.arc(W * .8 + c[0] * Math.min(W, H), H * .27 + c[1] * Math.min(W, H), c[2] * Math.min(W, H), 0, TAU); g.fill(); } }
  // clouds hang at fixed heights, so they go past as the tower grows
  g.fillStyle = night > .5 ? '#ffffff26' : '#ffffffc0';
  const lo = -cam.y * .6 - H / cam.s, hi = -cam.y * .6 + H / cam.s;
  for (let j = Math.max(1, Math.floor(lo / 2.4)); j < hi / 2.4; j++) { const y = H * .5 + (-j * 2.4 - cam.y * .6) * cam.s, x = ((hash(j) * 1.4 * W + clock * (4 + hash(j + 3) * 6)) % (W * 1.4)) - W * .2, r = cam.s * (.35 + hash(j + 5) * .4); g.beginPath(); g.arc(x, y, r, 0, TAU); g.arc(x + r, y + r * .25, r * .75, 0, TAU); g.arc(x - r, y + r * .3, r * .65, 0, TAU); g.fill(); }
  const base = Y(0);
  for (const [col, par, amp, up] of [['#79c7b8', .5, 1.1, 2.6], ['#4faf8b', .8, .7, 1.1]]) {
    const y = H / 2 + (0 - cam.y) * cam.s * par + (1 - par) * H * .4; if (y - up * cam.s * 2 > H) continue;
    g.fillStyle = col; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 12; x += 12) { const q = (x - W / 2) / cam.s; g.lineTo(x, y - (up + Math.sin(q * .5 + par * 9) * amp + Math.sin(q * 1.1) * amp * .4) * cam.s); } g.lineTo(W + 12, H); g.fill();
  }
  if (base < H + 50) { const k2 = cam.s; g.fillStyle = '#c98b4e'; g.fillRect(0, base, W, H); g.fillStyle = '#7cc35a'; g.fillRect(0, base, W, k2 * .35); g.fillStyle = INK; g.fillRect(0, base, W, k2 * .08);
    g.lineWidth = .11 * k2; g.strokeStyle = INK; g.fillStyle = '#46566d'; for (const x of [-1.3, 1.3]) { g.beginPath(); g.rect(X(x - .2), Y(-Tower.SURF + .35), .4 * k2, (Tower.SURF - .35) * k2); g.fill(); g.stroke(); } }
}
function draw() {
  background();
  const k = cam.s, seen = y => Y(y) > -4 * k && Y(y) < H + 4 * k, sway = s.over || s.w.pieces.some(p => p !== s.falling && (Math.abs(p.w) > .35 || Math.hypot(p.vx, p.vy) > .8));
  for (const f of s.floors) if (seen(f.y)) slab(f.y, f.half);
  for (const p of s.frozen) if (seen(p.y)) piece(p, X(p.x), Y(p.y), false);
  slab(-Tower.SURF - s.up, s.k.half);
  if (!s.over) { // finish line of this floor
    const y = Y(-Tower.SURF - s.up - s.k.goal), hit = s.calm > .1 && Tower.height(s) >= s.k.goal;
    g.strokeStyle = hit ? '#7ccf6a' : '#ffffffd9'; g.lineWidth = .09 * k; g.setLineDash([.35 * k, .22 * k]); g.beginPath(); g.moveTo(X(-3.7), y); g.lineTo(X(3.7), y); g.stroke(); g.setLineDash([]);
    g.strokeStyle = INK; g.lineWidth = .09 * k; g.lineCap = 'round'; g.beginPath(); g.moveTo(X(-3.6), y + .25 * k); g.lineTo(X(-3.6), y - .75 * k); g.stroke();
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { g.fillStyle = (r + c) % 2 ? INK : '#fff'; g.fillRect(X(-3.56) + c * .18 * k, y - .74 * k + r * .16 * k, .19 * k, .17 * k); }
  }
  for (const p of s.w.pieces) piece(p, X(p.x), Y(p.y - s.up), p === s.falling || sway || p.scare > clock || Math.abs(p.a - p.rest) > .3);
  for (const p of s.gone) piece(p, X(p.x), Y(p.y), true);
  if (s.hook) { // the crane
    const p = s.hook, ext = F.clamp(p.box ? 0 : p.parts.reduce((m, q) => Math.max(m, Math.abs(p.rest ? q.ox : q.oy) + (p.rest ? q.hw : q.hh)), 0), .4, 2), y = p.y - s.up, x = X(p.x), t = Y(y - ext);
    g.strokeStyle = INK; g.lineWidth = .1 * k; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, t - .35 * k); g.stroke();
    piece(p, x, Y(y), false);
    g.fillStyle = '#ffc83d'; g.lineWidth = .09 * k; g.beginPath(); g.roundRect(x - .32 * k, t - .5 * k, .64 * k, .34 * k, .08 * k); g.fill(); g.stroke();
    g.lineWidth = .13 * k; g.lineCap = 'round'; g.beginPath(); for (const d of [-1, 1]) { g.moveTo(x + d * .24 * k, t - .18 * k); g.lineTo(x + d * .3 * k, t + .1 * k); } g.stroke();
  }
  for (const b of bits) { g.globalAlpha = F.clamp(b.life * 2, 0, 1); g.fillStyle = b.c; g.save(); g.translate(X(b.x), Y(b.y)); g.rotate(b.a); g.fillRect(-b.r * k, -b.r * k, b.r * 2 * k, b.r * 2 * k); g.restore(); } g.globalAlpha = 1;
}

// ---------- loop ----------
function burst(x, y, n, sp, cols) { for (let i = 0; i < n; i++) bits.push({ x, y, a: Math.random() * 6, vx: (Math.random() - .5) * sp, vy: -Math.random() * sp, r: .05 + Math.random() * .08, c: cols[i % cols.length], life: .6 + Math.random() * .7 }); }
function events() {
  for (const e of s.events) {
    if (e.t === 'golpe' && e.f > 2) { e.p.scare = clock + .4; if (clock > thumpAt) { thumpAt = clock + .07; knock(e.p, F.clamp(e.f * .09, .08, .55)); } }
    if (e.t === 'cae') { play('caida', .5); if (s.over && !endAt) endAt = clock + 2; }
    if (e.t === 'piso') { banner = clock + 1.6; play('compra', .55); const y = -Tower.SURF - s.up; burst(-s.k.half, y, 16, 9, PAINT); burst(s.k.half, y, 16, 9, PAINT); Portal.level('completed', s.floor); Portal.level('started', s.floor + 1); }
  }
  s.events.length = 0;
}
function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; clock += dt;
  if (!Portal.paused && !Portal.busy) acc += dt;
  if (guest()) { acc = 0; Red.glide(s, dt); if (s.events.length) events(); }
  while (acc >= F.DT) { acc -= F.DT; Tower.step(s); if (s.events.length) events(); }
  if (party && !guest()) turns(dt);
  for (const p of s.gone) { p.vy += 22 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.w * dt; if (p.y > -.4) { p.y = -.4; p.vy *= -.25; p.vx *= .8; p.w *= .6; } }
  s.gone = s.gone.slice(-12);
  if (s.over && !shown && clock > endAt) finish();
  for (const b of bits) { b.life -= dt; b.vy += 20 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += dt * 6; } bits = bits.filter(b => b.life > 0);
  if (music && music.paused !== quiet()) quiet() ? music.pause() : music.play().catch(() => {});
  aim(1 - Math.exp(-dt * (s.over ? 2.5 : 6))); hud(); tip(); draw();
}
document.documentElement.lang = ES ? 'es' : 'en'; document.title = T.name; cv.setAttribute('aria-label', T.name);
$('again').textContent = T.again; $('moret').textContent = T.go; $('more').setAttribute('aria-label', T.goA); $('mute').setAttribute('aria-label', T.mute);
$('friends').setAttribute('aria-label', T.friends); for (const [id, t] of [['one', T.one], ['many', T.many], ['solo', T.solo], ['back', T.back], ['plus', T.plus], ['goone', T.start], ['create', T.create], ['join', T.join], ['gonet', T.start], ['invite', T.invite], ['leave', T.leave], ['quit', T.solo]]) $(id).textContent = t;
for (const [id, t] of [['me', T.yourName], ['code', T.code]]) { $(id).placeholder = t; $(id).setAttribute('aria-label', t); }
resize(); begin(); Portal.loaded(); requestAnimationFrame(tick);
if (M && M.isSupported && M.launchRoomId) { $('me').value = S.me || ''; $('code').value = M.launchRoomId; show('net'); } // came through an invitation
})();
