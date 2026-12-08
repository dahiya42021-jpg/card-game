// AI vs AI simulation: rules ke invariants check karta hai.
const E = require('../www/engine.js');
const assert = require('assert');

let games = 0, hands = 0, bids = { 8: [0, 0], 10: [0, 0], 11: [0, 0], 12: [0, 0], 13: [0, 0] };
let dealerStay = 0, dealerMove = 0, win13 = 0, scoreWins = 0, loseScore = 0;
let openHands = 0;

for (let g = 0; g < 400; g++) {
  const S = E.newGame();
  let guard = 0;
  // Jack seq sahi hai?
  const last = S.jack.seq[S.jack.seq.length - 1];
  assert.strictEqual(last.card.r, 11, 'last dealt card Jack hona chahiye');
  assert.ok(S.jack.seq.slice(0, -1).every(x => x.card.r !== 11), 'Jack se pehle koi Jack nahi');

  while (S.phase !== 'gameEnd') {
    if (++guard > 200000) throw new Error('infinite loop');
    if (S.phase === 'handEnd') {
      const before = S.dealer, sc = S.scores.slice();
      const expect = sc[before % 2] > 0 ? (before + 1) % 4 : before;
      E.nextHand(S);
      assert.strictEqual(S.dealer, expect, 'dealer rule');
      expect > 0 || true;
      (S.dealer === before ? dealerStay++ : dealerMove++);
      continue;
    }
    if (S.phase === 'bid' && S.bd.idx === 0) {
      // 13-13 patte, sab alag, 52 total
      const all = S.hands.flat();
      assert.strictEqual(all.length, 52);
      assert.strictEqual(new Set(all.map(E.cid)).size, 52);
      S.hands.forEach(h => assert.strictEqual(h.length, 13));
    }
    if (S.phase === 'play' && S.trick.length === 0 && S.tricksPlayed === 0) {
      assert.strictEqual(S.turn, S.bidder, 'bidder pehla patta chalega');
      assert.strictEqual(S.open, S.bid >= 10);
      if (S.open) openHands++;
    }
    if (S.phase === 'play' && S.trick.length > 0) {
      // follow suit legal check
      const l = E.legal(S, S.turn);
      const hasLed = S.hands[S.turn].some(c => c.s === S.led);
      if (hasLed) assert.ok(l.every(c => c.s === S.led));
      else assert.strictEqual(l.length, S.hands[S.turn].length);
    }
    E.step(S);
    if (S.phase === 'handEnd' || S.phase === 'gameEnd') {
      hands++;
      const r = S.result;
      bids[r.bid][r.made ? 0 : 1]++;
      if (r.bid < 13) assert.strictEqual(S.scores[0] + S.scores[1], 0, 'zero-sum');
      if (r.bid === 13 && r.made) win13++;
    }
  }
  games++;
  assert.ok(S.winner === 0 || S.winner === 1);
}
console.log('games', games, 'hands', hands, 'avg hands/game', (hands / games).toFixed(1));
console.log('bid [made, failed]:', JSON.stringify(bids));
console.log('dealer stayed', dealerStay, 'moved', dealerMove, '| open hands', openHands, '| 13-bid wins', win13);
console.log('ALL OK');
