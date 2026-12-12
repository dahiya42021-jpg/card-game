/* Card Game online server: private rooms (code se), bot seats, wapas judna.
   Game ke saare rules www/engine.js mein hain (wahi jo phone mein chalta hai); server sirf rooms, chaal ki jaanch
   aur har player ko uska nazariya (view.js) bhejta hai. */
'use strict';
const http = require('http');
const { WebSocketServer } = require('ws');
const E = require('../www/engine.js');
const { view } = require('./view.js');

const PORT = process.env.PORT || 8080;
const GAMES = ['surri', 'dusar', 'callbreak', 'cott'];
const BOT_NAMES = ['Rohan', 'Priya', 'Amit', 'Neha', 'Karan', 'Simran', 'Vikas', 'Pooja'];
const ACT_WAIT = +process.env.ACT_WAIT || 45000;       // insaan ki baari par intezaar
const NEXT_WAIT = +process.env.NEXT_WAIT || 25000;     // round khatam ke baad apne aap aage
const STEP_SCALE = process.env.STEP_SCALE ? +process.env.STEP_SCALE : 0.9;
const MAX_ROOMS = 300;
const rooms = new Map();    // code -> room
const byCid = new Map();    // cid -> code

function mkCode() {
  const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  for (;;) {
    let c = ''; for (let i = 0; i < 4; i++) c += A[Math.floor(Math.random() * A.length)];
    if (!rooms.has(c)) return c;
  }
}
const clean = s => String(s || '').replace(/[^\p{L}\p{N} _.-]/gu, '').trim().slice(0, 10);
const send = (ws, o) => { if (ws && ws.readyState === 1) { try { ws.send(JSON.stringify(o)); } catch (e) {} } };
const emptySeat = () => ({ kind: 'empty', cid: null, name: '', ws: null });

function newRoom(game, host) {
  const room = { code: mkCode(), game, host, seats: [emptySeat(), emptySeat(), emptySeat(), emptySeat()],
    S: null, started: false, timer: null, last: Date.now(), noHumanSince: null };
  rooms.set(room.code, room); return room;
}
const humanSeats = room => room.seats.map((s, i) => s.kind === 'human' ? i : -1).filter(i => i >= 0);
const connected = (room, i) => room.seats[i].kind === 'human' && room.seats[i].ws && room.seats[i].ws.readyState === 1;
const anyConnected = room => [0, 1, 2, 3].some(i => connected(room, i));
const seatOf = (room, cid) => room.seats.findIndex(s => s.kind === 'human' && s.cid === cid);

function setNames(room) { room.seats.forEach((s, i) => { E.NAMES[i] = s.name || ('Guest ' + (i + 1)); }); }

function lobbyMsg(room, me) {
  return { t: 'lobby', code: room.code, game: room.game, mySeat: me, host: room.seats[me] && room.seats[me].cid === room.host,
    seats: room.seats.map((s, i) => ({ kind: s.kind, name: s.name, online: s.kind === 'human' ? !!connected(room, i) : true })) };
}
function stateMsg(room, me) {
  const rel = j => (j + me) % 4;
  return { t: 'state', code: room.code, game: room.game, mySeat: me, host: room.seats[me].cid === room.host,
    names: [0, 1, 2, 3].map(j => room.seats[rel(j)].name),
    online: [0, 1, 2, 3].map(j => room.seats[rel(j)].kind === 'bot' ? null : !!connected(room, rel(j))),
    view: view(room.S, me) };
}
function broadcast(room) {
  room.seats.forEach((s, i) => { if (connected(room, i)) send(s.ws, room.started ? stateMsg(room, i) : lobbyMsg(room, i)); });
}

/* Is waqt kis seat ke insaan ka intezaar hai (-1 = koi nahi, computer chalega) */
function actorOf(S) {
  switch (S.phase) {
    case 'bid': return E.bidOptions(S).length ? S.turn : -1;
    case 'colour': return S.bidder;
    case 'call': case 'recolour': case 'cott': return S.turn;
    case 'play': return E.controller(S, S.turn);
  }
  return -1;
}

function drive(room) {
  clearTimeout(room.timer); room.timer = null;
  const S = room.S; if (!room.started || !S) return;
  if (S.phase === 'gameEnd') return;
  if (!anyConnected(room)) return;          // koi nahi to ruk jao, wapas aane par chalega
  if (S.phase === 'handEnd') {
    room.timer = setTimeout(() => { setNames(room); E.nextHand(S); broadcast(room); drive(room); }, NEXT_WAIT);
    return;
  }
  const a = actorOf(S);
  const wait = (a >= 0 && connected(room, a)) ? ACT_WAIT : Math.round(E.delay(S) * STEP_SCALE);
  room.timer = setTimeout(() => {
    setNames(room); E.step(S); room.last = Date.now(); broadcast(room); drive(room);
  }, wait);
}

function act(room, seat, m) {
  const S = room.S; if (!room.started || !S) return;
  setNames(room);
  const v = m.v;
  switch (m.a) {
    case 'bid': { if (S.phase !== 'bid' || S.turn !== seat) return; const x = +v;
      if (x !== 0 && E.bidOptions(S).indexOf(x) < 0) return; E.placeBid(S, seat, x); break; }
    case 'colour': if (S.phase !== 'colour' || S.bidder !== seat || E.SUITS.indexOf(v) < 0) return; E.setColour(S, v); break;
    case 'play': { if (S.phase !== 'play' || E.controller(S, S.turn) !== seat) return;
      if (!E.legal(S, S.turn).some(c => E.cid(c) === v)) return; E.playCard(S, S.turn, v); break; }
    case 'call': if (S.phase !== 'call' || S.turn !== seat || E.callOptions().indexOf(+v) < 0) return; E.placeCall(S, seat, +v); break;
    case 'cott': if (S.phase !== 'cott' || S.turn !== seat) return; E.placeCott(S, seat, !!v); break;
    case 'recolour': if (S.phase !== 'recolour' || S.turn !== seat) return; E.setRecolour(S, E.SUITS.indexOf(v) >= 0 ? v : null); break;
    case 'next': if (S.phase !== 'handEnd') return; E.nextHand(S); break;
    default: return;
  }
  room.last = Date.now(); broadcast(room); drive(room);
}

function startGame(room) {
  const used = room.seats.filter(s => s.name).map(s => s.name);
  const pool = BOT_NAMES.filter(n => used.indexOf(n) < 0).sort(() => Math.random() - .5);
  room.seats.forEach(s => { if (s.kind === 'empty') { s.kind = 'bot'; s.name = pool.pop() || 'Bot'; s.ws = null; s.cid = null; } });
  setNames(room);
  room.S = E.newGame(room.game); room.started = true; room.last = Date.now();
  broadcast(room); drive(room);
}

function leaveRoom(ws, byChoice) {
  const cid = ws.cid, code = byCid.get(cid); if (!code) return;
  const room = rooms.get(code); byCid.delete(cid); if (!room) return;
  const i = seatOf(room, cid); if (i < 0) return;
  const s = room.seats[i];
  if (!room.started) { room.seats[i] = emptySeat(); }
  else { s.kind = 'bot'; s.cid = null; s.ws = null; s.name = BOT_NAMES[Math.floor(Math.random() * BOT_NAMES.length)]; }
  if (room.host === cid) { const h = room.seats.find(x => x.kind === 'human'); room.host = h ? h.cid : null; }
  if (!room.seats.some(x => x.kind === 'human')) { clearTimeout(room.timer); rooms.delete(code); return; }
  broadcast(room); drive(room);
}

function onMessage(ws, raw) {
  if (raw.length > 2000) return;
  let m; try { m = JSON.parse(raw); } catch (e) { return; }
  if (m.t === 'ping') return send(ws, { t: 'pong' });
  if (m.t === 'hello') {
    const cid = String(m.cid || '').slice(0, 40); if (!cid) return;
    ws.cid = cid; ws.name = clean(m.name) || 'Guest';
    const code = byCid.get(cid), room = code && rooms.get(code);
    if (room) {
      const i = seatOf(room, cid);
      if (i >= 0) {
        const s = room.seats[i]; if (s.ws && s.ws !== ws) { try { s.ws.close(); } catch (e) {} }
        s.ws = ws; room.noHumanSince = null;
        broadcast(room); drive(room); return;
      }
    }
    return send(ws, { t: 'hi' });
  }
  if (!ws.cid) return;
  const code = byCid.get(ws.cid), room = code && rooms.get(code);
  switch (m.t) {
    case 'create': {
      if (room) return send(ws, { t: 'err', msg: 'Pehle purana room chhodo' });
      if (GAMES.indexOf(m.game) < 0) return;
      if (rooms.size >= MAX_ROOMS) return send(ws, { t: 'err', msg: 'Server abhi bhara hua hai, thodi der baad try karo' });
      const r = newRoom(m.game, ws.cid); const name = clean(m.name) || ws.name;
      r.seats[0] = { kind: 'human', cid: ws.cid, name, ws }; byCid.set(ws.cid, r.code);
      return broadcast(r);
    }
    case 'join': {
      if (room) return send(ws, { t: 'err', msg: 'Pehle purana room chhodo' });
      const r = rooms.get(String(m.code || '').toUpperCase().trim());
      if (!r) return send(ws, { t: 'err', msg: 'Ye room code nahi mila' });
      if (r.started) return send(ws, { t: 'err', msg: 'Is room ka khel shuru ho chuka hai' });
      const i = r.seats.findIndex(s => s.kind === 'empty');
      if (i < 0) return send(ws, { t: 'err', msg: 'Room bhara hua hai' });
      r.seats[i] = { kind: 'human', cid: ws.cid, name: clean(m.name) || ws.name, ws }; byCid.set(ws.cid, r.code);
      return broadcast(r);
    }
    case 'sit': {
      if (!room || room.started) return; const me = seatOf(room, ws.cid), to = +m.seat;
      if (me < 0 || !(to >= 0 && to < 4) || room.seats[to].kind !== 'empty') return;
      room.seats[to] = room.seats[me]; room.seats[me] = emptySeat(); return broadcast(room);
    }
    case 'bot': {
      if (!room || room.started || room.host !== ws.cid) return; const to = +m.seat;
      if (!(to >= 0 && to < 4)) return; const s = room.seats[to];
      if (m.on && s.kind === 'empty') { const used = room.seats.map(x => x.name); const n = BOT_NAMES.find(x => used.indexOf(x) < 0) || 'Bot'; room.seats[to] = { kind: 'bot', cid: null, name: n, ws: null }; }
      else if (!m.on && s.kind === 'bot') room.seats[to] = emptySeat();
      return broadcast(room);
    }
    case 'start': if (room && !room.started && room.host === ws.cid) startGame(room); return;
    case 'again': {
      if (!room || !room.started || room.S.phase !== 'gameEnd') return;
      setNames(room); room.S = E.newGame(room.game); broadcast(room); drive(room); return;
    }
    case 'act': { if (!room) return; const i = seatOf(room, ws.cid); if (i >= 0) act(room, i, m); return; }
    case 'leave': leaveRoom(ws, true); return send(ws, { t: 'left' });
  }
}

const server = http.createServer((req, res) => { res.writeHead(200, { 'content-type': 'text/plain' }); res.end('Card Game server chal raha hai. Rooms: ' + rooms.size); });
const wss = new WebSocketServer({ server, maxPayload: 4096 });
wss.on('connection', ws => {
  ws.alive = true; ws.on('pong', () => { ws.alive = true; });
  ws.on('message', d => { try { onMessage(ws, d.toString()); } catch (e) { console.error('msg error', e); } });
  ws.on('close', () => {
    const code = ws.cid && byCid.get(ws.cid), room = code && rooms.get(code); if (!room) return;
    const i = seatOf(room, ws.cid); if (i < 0 || room.seats[i].ws !== ws) return;
    if (!room.started) { leaveRoom(ws); return; }
    room.seats[i].ws = null;
    if (!anyConnected(room)) room.noHumanSince = Date.now();
    broadcast(room); drive(room);
  });
});
setInterval(() => {
  wss.clients.forEach(ws => { if (!ws.alive) return ws.terminate(); ws.alive = false; try { ws.ping(); } catch (e) {} });
  const now = Date.now();
  rooms.forEach((r, code) => {
    const dead = (r.noHumanSince && now - r.noHumanSince > 10 * 60000) || now - r.last > 3 * 3600000;
    if (dead) { clearTimeout(r.timer); r.seats.forEach(s => { if (s.cid) byCid.delete(s.cid); }); rooms.delete(code); }
  });
}, 30000).unref();

if (require.main === module) server.listen(PORT, () => console.log('Card Game server port ' + PORT));
module.exports = { server, rooms };
