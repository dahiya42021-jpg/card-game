// COTT AI vs AI: niyam jaanch + Cott ki ginti. argv[2] = AI Cott threshold (kam = zyada Cott)
const E = require('../www/engine.js');
const assert = require('assert');
const T = process.argv[2] ? parseFloat(process.argv[2]) : null;
if (T !== null) E._setCottT(T);
let games = 0, rounds = 0, calls = 0, callOk = 0, calledFail = 0, plainSweep = 0, shifts = 0, made7 = 0, nonCall = 0, dealerKept = 0;
for (let g = 0; g < 300; g++) {
  const S = E.newGame('cott');
  assert.strictEqual(S.mode, 'cott');
  let guard = 0, prevDealer = -1, prevCotts = [0, 0];
  while (S.phase !== 'gameEnd') {
    if (++guard > 600000) throw new Error('infinite loop');
    if (S.phase === 'handEnd') {
      const r = S.result; rounds++;
      assert.ok(r.cottTeam >= 0 || r.shift === !r.made);
      assert.strictEqual(r.nextDealer, r.shift ? E.nx(S.dealer) : S.dealer);
      if (r.called) { calls++; if (r.made) callOk++; else calledFail++; assert.strictEqual(r.cottTeam, r.made ? r.bt : 1 - r.bt); }
      else { nonCall++; if (r.shift) shifts++; else dealerKept++; if (r.made && r.got >= 7) made7++; if (r.sweep >= 0) plainSweep++; }
      assert.strictEqual(S.cotts[0] + S.cotts[1], prevCotts[0] + prevCotts[1] + (r.cottTeam >= 0 ? 1 : 0));
      prevCotts = S.cotts.slice();
      E.nextHand(S); continue;
    }
    if (S.phase === 'colour') {
      S.hands.forEach(h => assert.strictEqual(h.length, 5));
      assert.strictEqual(S.bidder, E.nx(S.dealer), 'colour sirf dealer ke right wala');
      assert.strictEqual(S.bid, 7);
      assert.ok(!S.bd);
    }
    if (S.phase === 'cott') {
      S.hands.forEach(h => assert.strictEqual(h.length, 13));
      assert.strictEqual(S.cbc.order[S.cbc.idx], S.turn);
      if (S.cbc.idx === 0) assert.strictEqual(S.turn, E.nx(S.dealer));
    }
    if (S.phase === 'play' && S.trick.length === 0 && S.tricksPlayed === 0) {
      S.hands.forEach(h => assert.strictEqual(h.length, 13));
      assert.strictEqual(S.turn, S.bidder);
      assert.ok(S.bid === 7 || S.bid === 13);
      if (S.bid === 13) assert.strictEqual(S.cottBy, S.bidder);
    }
    if (S.phase === 'play' && S.trick.length > 0) {
      const l = E.legal(S, S.turn), hasLed = S.hands[S.turn].some(c => c.s === S.led);
      if (hasLed) assert.ok(l.every(c => c.s === S.led)); else assert.strictEqual(l.length, S.hands[S.turn].length);
    }
    E.step(S);
  }
  games++; assert.ok(S.cotts[S.winner] === 3 && S.cotts[1 - S.winner] <= 2, 'pehle 3 Cott');
  assert.ok(S.result.gameOver);
}
console.log('games', games, 'rounds', rounds, 'avg/game', (rounds / games).toFixed(1), '| Cott calls', calls, 'ok', callOk, 'fail', calledFail, '| bina call 13 haath', plainSweep, '| dealer shifts', shifts, 'kept', dealerKept);
console.log('ALL OK');
