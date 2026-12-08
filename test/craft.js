// bidder = Tum (seat 0), bid >= 10, Priya ki baari wali state banao
const E = require('../www/engine.js');
for (let g = 0; g < 5000; g++) {
  const S = E.newGame(); let n = 0;
  while (n++ < 4000) {
    if (S.phase === 'handEnd' || S.phase === 'gameEnd') break;
    if (S.phase === 'play' && S.bidder === 0 && S.open && S.turn === 2 && S.tricksPlayed >= 2 && S.trick.length === 0) {
      console.log(JSON.stringify(S)); process.exit(0);
    }
    E.step(S);
  }
}
console.error('nahi mila'); process.exit(1);
