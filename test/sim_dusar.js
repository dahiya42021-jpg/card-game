// Dusar AI vs AI: rules invariants + bid statistics.
const E = require('../www/engine.js');
const assert = require('assert');
let games = 0, hands = 0, sweeps = 0, pickups = 0, bidsMade = {}, bidsAll = {}, noBid = 0, earlyEnd = 0, maxPile = 0;
const est = {};
for (let g = 0; g < 600; g++) {
  const S = E.newGame('dusar');
  assert.strictEqual(S.mode, 'dusar');
  let guard = 0;
  while (S.phase !== 'gameEnd') {
    if (++guard > 400000) throw new Error('infinite loop');
    if (S.phase === 'handEnd') { E.nextHand(S); continue; }
    if (S.phase === 'bid' && S.bd.idx === 0) {
      S.hands.forEach(h => assert.strictEqual(h.length, 5, '5 patte pehle'));
      S.rest.forEach(h => assert.strictEqual(h.length, 8));
      const all = S.hands.flat().concat(S.rest.flat());
      assert.strictEqual(new Set(all.map(E.cid)).size, 52);
    }
    if (S.phase === 'colour') S.hands.forEach(h => assert.strictEqual(h.length, 5));
    if (S.phase === 'play' && S.trick.length === 0 && S.tricksPlayed === 0) {
      S.hands.forEach(h => assert.strictEqual(h.length, 13));
      assert.strictEqual(S.open, false, 'saathi ke patte nahi khulte');
      assert.strictEqual(S.turn, S.bidder);
    }
    if (S.phase === 'play' && S.trick.length > 0) {
      const l = E.legal(S, S.turn), hasLed = S.hands[S.turn].some(c => c.s === S.led);
      if (hasLed) assert.ok(l.every(c => c.s === S.led)); else assert.strictEqual(l.length, S.hands[S.turn].length);
    }
    const before = S.tricksWon[0] + S.tricksWon[1], phaseBefore = S.phase;
    const e5 = S.phase === 'bid' && S.bd.idx === 0 ? null : null;
    E.step(S);
    if (phaseBefore === 'trickDone') {
      const d = S.tricksWon[0] + S.tricksWon[1] - before;
      if (d > 0) { pickups++; maxPile = Math.max(maxPile, d); assert.ok(d >= 1); }
      // pile + picked == tricksPlayed
      if (S.phase === 'play') assert.strictEqual(S.pile.length + S.tricksWon[0] + S.tricksWon[1], S.tricksPlayed);
      if (S.phase === 'play') assert.ok(S.streak.n <= 1, 'streak 2 par dher uth jata hai');
    }
    if (S.phase === 'handEnd' || S.phase === 'gameEnd') {
      hands++;
      const r = S.result, tot = S.tricksWon[0] + S.tricksWon[1];
      if (S.tricksPlayed >= 13) assert.strictEqual(tot, 13, 'saare 13 haath kisi ke');
      else earlyEnd++;
      if (r.sweep >= 0) { sweeps++; assert.strictEqual(S.winner, r.sweep % 2); assert.strictEqual(S.tricksWon[r.sweep % 2], 13); assert.strictEqual(S.scores[S.winner], 52); }
      else if (r.bid < 13) assert.strictEqual(S.scores[0] + S.scores[1], 0, 'zero-sum');
      bidsAll[r.bid] = (bidsAll[r.bid] || 0) + 1; if (r.made) bidsMade[r.bid] = (bidsMade[r.bid] || 0) + 1;
    }
  }
  games++; assert.ok(S.winner === 0 || S.winner === 1);
}
console.log('games', games, 'hands', hands, 'avg/game', (hands / games).toFixed(1), 'pickups', pickups, 'max pile', maxPile, 'sweeps', sweeps, 'early', earlyEnd);
console.log('bids made/all', JSON.stringify(bidsMade), JSON.stringify(bidsAll));
console.log('ALL OK');
