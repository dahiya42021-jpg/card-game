// Dusar: aisi state banata hai jisme aakhri haath ke baad hum (team 0) jeet jayein. Output: argv[2] ya /tmp/claude-0/win.json
const E = require('../www/engine.js'); const fs = require('fs');
const want = process.argv[3] || 'win';   // win | lose
for (let g = 0; g < 400; g++) {
  const S = E.newGame('dusar'); let guard = 0;
  while (S.phase !== 'gameEnd' && ++guard < 100000) {
    if (S.phase === 'handEnd') { E.nextHand(S); continue; }
    if (S.phase === 'trickDone' && S.tricksPlayed === 12) {
      const snap = JSON.stringify(S), T = JSON.parse(snap); E.step(T);
      if (T.phase === 'gameEnd' && (want === 'win' ? T.winner === 0 : T.winner === 1)) { fs.writeFileSync(process.argv[2] || '/tmp/claude-0/win.json', snap); console.log('ok', want, 'game', g, 'sweep', T.result.sweep, 'hath', T.tricksWon); process.exit(0); }
    }
    E.step(S);
  }
}
console.log('nahi mila');
