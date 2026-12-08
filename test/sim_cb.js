// Callbreak AI vs AI: rules check + call calibration.  usage: node sim_cb.js [alpha]
const E = require('../www/engine.js'); const assert = require('assert');
if (process.argv[2]) E._setAlpha(parseFloat(process.argv[2]));
let games = 0, rounds = 0, made = 0, calls = 0, noColour = 0, recolour = 0, sumCall = 0, sumWon = 0, ranksOk = 0;
const hist = {};
for (let g = 0; g < 400; g++) {
  const S = E.newGame('callbreak'); assert.strictEqual(S.phase, 'deal'); let guard = 0;
  while (S.phase !== 'gameEnd') {
    if (++guard > 100000) throw new Error('loop');
    if (S.phase === 'handEnd') { E.nextHand(S); continue; }
    if (S.phase === 'bid' && S.bd.idx === 0) S.hands.forEach(h => assert.strictEqual(h.length, 5));
    if (S.phase === 'bid') { const o = E.bidOptions(S); if (o.length) assert.ok(o[0] >= 5 && o[o.length - 1] === 13); }
    if (S.phase === 'call') { assert.ok(S.hands.every(h => h.length === 13)); }
    if (S.phase === 'play' && S.tricksPlayed === 0 && S.trick.length === 0) { assert.strictEqual(S.turn, (S.dealer + 1) % 4); S.calls.forEach(c => assert.ok(c >= 2 && c <= 13)); }
    if (S.phase === 'play' && S.trick.length) {   // niyam ki independent jaanch
      const h = S.hands[S.turn], l = E.legal(S, S.turn), L = S.led, T = S.trump;
      let best = S.trick[0]; S.trick.forEach(t => { const c = t.card; if ((c.s === best.card.s && c.r > best.card.r) || (c.s === T && best.card.s !== T)) best = t; });
      const same = h.filter(c => c.s === L);
      l.forEach(c => assert.ok(h.some(x => x.s === c.s && x.r === c.r)));
      if (same.length) { assert.ok(l.every(c => c.s === L)); if (best.card.s === L && same.some(c => c.r > best.card.r)) assert.ok(l.every(c => c.r > best.card.r), 'bada patta zaroori'); }
      else if (h.some(c => c.s === T)) {
        const tr = h.filter(c => c.s === T), over = best.card.s === T ? tr.filter(c => c.r > best.card.r) : tr;
        if (over.length) assert.ok(l.every(c => c.s === T && (best.card.s !== T || c.r > best.card.r)), 'kaatna zaroori');
        else assert.strictEqual(l.length, h.length, 'bada hukum nahi to koi bhi');
      }
      else assert.strictEqual(l.length, h.length);
    }
    const ph = S.phase; E.step(S);
    if (ph === 'recolour') recolour++;
    if (ph === 'bid' && S.phase === 'deal2') noColour++;
    if (S.phase === 'handEnd' || S.phase === 'gameEnd') {
      rounds++; const r = S.result; assert.strictEqual(S.won.reduce((a, b) => a + b), 13);
      for (let p = 0; p < 4; p++) { calls++; sumCall += S.calls[p]; sumWon += S.won[p]; if (S.won[p] >= S.calls[p]) made++; }
      assert.deepStrictEqual(r.rank.slice().sort(), [0, 1, 2, 3]);
    }
  }
  games++; assert.ok(S.totals[S.winner] >= 310); assert.ok(S.totals.every(t => t <= S.totals[S.winner]));
  hist[S.result.rank.length] = 1;
}
console.log('games', games, 'rounds', rounds, 'avg rounds/game', (rounds / games).toFixed(1), '| call made %', (100 * made / calls).toFixed(0), '| avg call', (sumCall / calls).toFixed(2), 'avg won', (sumWon / calls).toFixed(2), '| no colour rounds', noColour, 'recolour', recolour);
console.log('ALL OK');
