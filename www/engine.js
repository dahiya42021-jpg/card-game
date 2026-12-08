/* Surri + Dusar game engine. Pure logic, no DOM. State S is plain JSON so it can be saved/resumed. */
(function (root) {
  'use strict';

  var SUITS = ['S', 'H', 'C', 'D'];
  var SYM = { S: '♠', H: '♥', D: '♦', C: '♣' };
  var SNAME = { S: 'Hukum', H: 'Paan', D: 'Eent', C: 'Chidi' };
  var RL = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };
  var NAMES = ['Guest 1', 'Guest 2', 'Guest 3', 'Guest 4'];
  var WIN_SCORE = 52;
  var RND = Math.random;

  function setRandom(f) { RND = f; }
  function rl(r) { return RL[r] || String(r); }
  function cid(c) { return c.s + c.r; }
  function team(s) { return s % 2; }
  function partner(s) { return (s + 2) % 4; }
  function nx(s) { return (s + 1) % 4; }

  function mkDeck() {
    var d = [];
    SUITS.forEach(function (s) { for (var r = 2; r <= 14; r++) d.push({ s: s, r: r }); });
    return d;
  }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(RND() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function sortHand(h) {
    h.sort(function (a, b) {
      var d = SUITS.indexOf(a.s) - SUITS.indexOf(b.s);
      return d !== 0 ? d : b.r - a.r;
    });
    return h;
  }

  /* Rule 1: Jack se dealer. Patte face up ek-ek karke, jise pehle koi bhi Jack mile wo dealer. */
  function split5(S) { return S.mode === 'dusar' || S.mode === 'cott'; }

  function newGame(mode) {
    var deck = shuffle(mkDeck());
    var seq = [], seat = 0;
    for (var i = 0; i < deck.length; i++) {
      seq.push({ seat: seat, card: deck[i] });
      if (deck[i].r === 11) break;
      seat = nx(seat);
    }
    var S = {
      v: 1, mode: (mode === 'dusar' || mode === 'callbreak' || mode === 'cott') ? mode : 'surri', phase: 'jack', scores: [0, 0], dealer: -1, handNo: 0,
      jack: { seq: seq, shown: 0 }, hands: [[], [], [], []],
      msg: 'Jack ke liye patte baant rahe hain...',
      trick: [], led: null, trump: null, bidder: -1, bid: 0, open: false,
      tricksWon: [0, 0], tricksPlayed: 0, bd: null, turn: 0, dealShown: 0,
      result: null, winner: -1, lastTrick: null, tw: -1,
      pile: [], streak: { seat: -1, n: 0 }, lastPickup: null, sweep: -1, rest: [[], [], [], []],
      totals: [0, 0, 0, 0], calls: [0, 0, 0, 0], won: [0, 0, 0, 0], cbc: null, cotts: [0, 0], cottBy: -1
    };
    if (S.mode === 'callbreak') { S.dealer = Math.floor(RND() * 4); startHand(S); }
    return S;
  }

  /* Rule 2: dealer ke right se 5-4-4 mein 13-13 patte. "Right" = agla seat. */
  function startHand(S) {
    var d = S.dealer;
    var deck = shuffle(mkDeck());
    var order = [nx(d), (d + 2) % 4, (d + 3) % 4, d];
    S.hands = [[], [], [], []];
    var p = 0;
    S.rest = [[], [], [], []];
    if (split5(S)) {
      // Dusar / Callbreak: pehle 5 patte, baaki 4 + 4 colour ke baad (S.rest mein rakhe hain)
      order.forEach(function (seat) { for (var k = 0; k < 5; k++) S.hands[seat].push(deck[p++]); });
      [4, 4].forEach(function (n) {
        order.forEach(function (seat) { for (var k = 0; k < n; k++) S.rest[seat].push(deck[p++]); });
      });
    } else {
      [5, 4, 4].forEach(function (n) {
        order.forEach(function (seat) {
          for (var k = 0; k < n; k++) S.hands[seat].push(deck[p++]);
        });
      });
    }
    S.handNo++;
    S.phase = 'deal'; S.dealShown = 0; S.trump = null; S.bidder = -1; S.bid = 0;
    S.open = false; S.tricksWon = [0, 0]; S.tricksPlayed = 0; S.trick = [];
    S.led = null; S.result = null; S.lastTrick = null; S.bd = null; S.tw = -1;
    S.pile = []; S.streak = { seat: -1, n: 0 }; S.lastPickup = null; S.sweep = -1;
    S.calls = [0, 0, 0, 0]; S.won = [0, 0, 0, 0]; S.cbc = null; S.cottBy = -1;
    S.msg = NAMES[d] + ' patte baant raha hai (5-4-4)';
  }

  /* Rule 4: boli. No.1 = dealer ke right, No.4 = dealer. Sab pass to No.1 ki default 8. */
  function beginBid(S) {
    var d = S.dealer;
    S.bd = { order: [nx(d), (d + 2) % 4, (d + 3) % 4, d], idx: 0, high: 0, hseat: -1, list: [] };
    S.phase = 'bid';
    S.turn = S.bd.order[0];
    S.msg = 'Boli shuru, pehle ' + NAMES[S.turn];
  }
  function bidOptions(S) {
    var b = S.bd, min = Math.max(S.mode === 'callbreak' ? 5 : 10, b.high + 1), o = [];
    for (var v = min; v <= 13; v++) o.push(v);
    return o;
  }
  function placeBid(S, seat, v) {
    var b = S.bd;
    b.list.push({ seat: seat, v: v });
    if (v > 0) { b.high = v; b.hseat = seat; }
    S.msg = v ? NAMES[seat] + ' ne ' + v + ' bola' : NAMES[seat] + ' ne pass kiya';
    b.idx++;
    if (b.idx >= 4 && S.mode === 'callbreak') {
      if (b.high === 0) {            // koi boli nahi: colour hukum hi
        S.bidder = -1; S.bid = 0; S.trump = 'S'; S.phase = 'deal2'; S.dealShown = 5; S.turn = S.dealer;
        S.msg = 'Kisi ne colour nahi diya, hukum';
      } else { S.bidder = b.hseat; S.bid = b.high; S.phase = 'colour'; S.turn = S.bidder; }
    } else if (b.idx >= 4) {
      if (b.high === 0) { S.bidder = b.order[0]; S.bid = 8; }
      else { S.bidder = b.hseat; S.bid = b.high; }
      S.phase = 'colour';
      S.turn = S.bidder;
    } else {
      S.turn = b.order[b.idx];
    }
  }

  /* Rule 3, 10: colour bid ke baad, sirf ek baar. Rule 7: bid >= 10 to colour ke baad saathi ke patte khulte hain. */
  function setColour(S, suit) {
    S.trump = suit;
    S.open = S.mode === 'surri' && S.bid >= 10;   // Dusar mein saathi ke patte kabhi nahi khulte
    S.trick = []; S.led = null;
    S.msg = NAMES[S.bidder] + ' ne colour ' + SNAME[suit] + ' diya';
    if (split5(S)) { S.phase = 'deal2'; S.dealShown = 5; S.turn = S.bidder; }
    else { S.phase = 'play'; S.turn = S.bidder; }   // Rule 8: colour dene wala pehla patta chalta hai
  }

  /* Bid >= 10 par bidder apne saathi ke patte bhi chalata hai. */
  function controller(S, seat) {
    return (S.open && seat === partner(S.bidder)) ? S.bidder : seat;
  }

  /* Rule 12: suit hai to follow karna zaroori (dabana nahi). Nahi hai to kuch bhi (kaat ya koi bhi). */
  function legal(S, seat) {
    if (S.mode === 'callbreak') return legalCB(S, seat);
    var h = S.hands[seat];
    if (!S.trick.length) return h.slice();
    var same = h.filter(function (c) { return c.s === S.led; });
    return same.length ? same : h.slice();
  }

  function playCard(S, seat, id) {
    var h = S.hands[seat], idx = -1;
    for (var i = 0; i < h.length; i++) if (cid(h[i]) === id) { idx = i; break; }
    if (idx < 0) return false;
    var card = h.splice(idx, 1)[0];
    S.trick.push({ seat: seat, card: card });
    if (S.trick.length === 1) S.led = card.s;
    if (S.trick.length === 4) {
      S.tw = trickWinner(S);
      S.phase = 'trickDone';
      S.msg = NAMES[S.tw] + ' ne haath jeeta';
    } else {
      S.turn = nx(seat);
    }
    return true;
  }

  /* Rule 13: kaat to colour ka bada, nahi to chali hui suit ka bada. Ikka sabse bada. */
  function beats(c, w, trump) {
    if (c.s === w.s) return c.r > w.r;
    return c.s === trump && w.s !== trump;
  }
  function trickWinner(S) {
    var best = S.trick[0];
    for (var i = 1; i < S.trick.length; i++) {
      if (beats(S.trick[i].card, best.card, S.trump)) best = S.trick[i];
    }
    return best.seat;
  }
  function currentBest(S) {
    var best = S.trick[0];
    for (var i = 1; i < S.trick.length; i++) {
      if (beats(S.trick[i].card, best.card, S.trump)) best = S.trick[i];
    }
    return best;
  }

  /* Dusar: haath table par jamte hain. Jo player lagatar 2 haath jeete wo poora dher utha leta hai
     (dher ke saare haath uski team ke). Aakhri haath ke baad bacha dher aakhri jeetne wale ka. Poore 13 = 52 point. */
  function resolveDusar(S) {
    var w = S.tw, t = team(w), bt = team(S.bidder);
    S.tricksPlayed++;
    S.lastTrick = S.trick; S.pile.push(S.trick);
    S.trick = []; S.led = null; S.turn = w; S.lastPickup = null;
    if (S.streak.seat === w) S.streak.n++; else S.streak = { seat: w, n: 1 };
    var fin = S.tricksPlayed >= 13;
    if (S.streak.n >= 2 || fin) {
      var n = S.pile.length;
      S.tricksWon[t] += n;
      S.lastPickup = { seat: w, n: n };
      if (S.tricksWon[t] >= 13) S.sweep = w;   // saare 13 haath ek team ke = seedha jeet
      S.pile = []; S.streak = { seat: -1, n: 0 };
    }
    if (fin) return endHand(S);
    if (S.sweep >= 0) return endHand(S);
    if (S.bid === 13 && S.lastPickup && team(S.lastPickup.seat) !== bt) return endHand(S);
    S.phase = 'play';
    S.msg = NAMES[w] + ' ki baari';
  }

  function resolveTrick(S) {
    if (S.mode === 'dusar' || S.mode === 'cott') return resolveDusar(S);
    if (S.mode === 'callbreak') return resolveCB(S);
    var w = S.tw;
    S.tricksWon[team(w)]++;
    S.tricksPlayed++;
    S.lastTrick = S.trick;
    S.trick = []; S.led = null; S.turn = w;
    var bt = team(S.bidder);
    // Rule 6: 13 bola aur ek bhi haath gaya to haar, seedha khatam.
    if (S.bid === 13 && team(w) !== bt) return endHand(S);
    if (S.tricksPlayed >= 13) return endHand(S);
    S.phase = 'play';
    S.msg = NAMES[w] + ' ki baari';
  }

  /* Rule 11: bani to +bid, nahi bani to -double. Doosri team ko ulta. Rule 6: 13 all-or-nothing. */
  function endHand(S) {
    if (S.mode === 'cott') return endHandCott(S);
    var bt = team(S.bidder);
    var got = S.tricksWon[bt];
    var made = got >= S.bid;
    var r = { bt: bt, bid: S.bid, got: got, made: made, delta: 0, gameOver: false, bidder: S.bidder, sweep: -1 };
    if (S.sweep >= 0) {
      var st = team(S.sweep);
      r.sweep = S.sweep; r.gameOver = true; S.winner = st;
      S.scores[st] = WIN_SCORE; S.scores[1 - st] = -WIN_SCORE;
    } else if (S.bid === 13) {
      r.gameOver = true;
      S.winner = made ? bt : 1 - bt;
    } else {
      r.delta = made ? S.bid : -2 * S.bid;
      S.scores[bt] += r.delta;
      S.scores[1 - bt] -= r.delta;
      if (S.scores[0] >= WIN_SCORE || S.scores[1] <= -WIN_SCORE) S.winner = 0;
      else if (S.scores[1] >= WIN_SCORE || S.scores[0] <= -WIN_SCORE) S.winner = 1;
      if (S.winner >= 0) r.gameOver = true;
    }
    r.nextDealer = nextDealer(S);
    S.result = r;
    S.phase = r.gameOver ? 'gameEnd' : 'handEnd';
  }

  /* Rule 5: dealer tab tak wahi jab tak uski team plus (+) mein na ho (0 par bhi wahi).
     Plus hote hi dealer minus team ka, pichle dealer ke right wala. */
  function nextDealer(S) {
    if (S.mode === 'cott') return (S.result && S.result.shift) ? nx(S.dealer) : S.dealer;
    if (S.mode === 'callbreak') return nx(S.dealer);
    return S.scores[team(S.dealer)] > 0 ? nx(S.dealer) : S.dealer;
  }
  function nextHand(S) {
    S.dealer = nextDealer(S);
    startHand(S);
  }


  /* ---------- COTT ----------
     5 patte: dealer ke right wala colour deta hai (min 7 haath uski team ko). 13 patte ke baad dealer ke right se
     sabse Cott/Pass poocha jata hai. Cott = saare 13 haath meri team ke. Cott bolne wala colour badal sakta hai. */
  function beginCott(S) {
    var d = S.dealer;
    S.cbc = { order: [nx(d), (d + 2) % 4, (d + 3) % 4, d], idx: 0, list: [] };
    S.phase = 'cott'; S.turn = S.cbc.order[0];
    S.msg = 'Cott? Pehle ' + NAMES[S.turn];
  }
  function startCottPlay(S) {
    S.phase = 'play'; S.turn = S.bidder; S.trick = []; S.led = null;
    S.msg = NAMES[S.turn] + ' ki baari';
  }
  function placeCott(S, seat, yes) {
    var c = S.cbc; c.list.push({ seat: seat, v: yes ? 1 : 0 });
    if (yes) {
      S.cottBy = seat; S.bidder = seat; S.bid = 13;
      S.msg = NAMES[seat] + ' ne COTT bola!';
      S.phase = 'recolour'; S.turn = seat;
      return;
    }
    c.idx++;
    if (c.idx >= 4) { S.msg = 'Kisi ne Cott nahi bola'; startCottPlay(S); }
    else { S.turn = c.order[c.idx]; S.msg = NAMES[seat] + ' ne pass kiya'; }
  }
  var COTT_T = 7.5;
  function aiCott(S, seat) {
    return predictTricks(S.hands[seat], S.trump) >= COTT_T;
  }
  function endHandCott(S) {
    var bt = team(S.bidder), called = S.bid === 13, got = S.tricksWon[bt];
    var r = { mode: 'cott', bt: bt, bidder: S.bidder, bid: S.bid, got: got, called: called, made: false,
              cottTeam: -1, failed: false, shift: false, gameOver: false, sweep: S.sweep };
    if (called) {
      r.made = S.sweep >= 0 && team(S.sweep) === bt;
      r.cottTeam = r.made ? bt : 1 - bt; r.failed = !r.made;
    } else {
      if (S.sweep >= 0) r.cottTeam = team(S.sweep);
      r.made = S.sweep >= 0 ? team(S.sweep) === bt : got >= 7;
      r.shift = !r.made;
    }
    if (r.cottTeam >= 0) {
      S.cotts[r.cottTeam]++;
      if (S.cotts[r.cottTeam] >= 3) { r.gameOver = true; S.winner = r.cottTeam; }
    }
    S.result = r;
    r.nextDealer = nextDealer(S);
    S.phase = r.gameOver ? 'gameEnd' : 'handEnd';
  }

  /* ---------- Callbreak ---------- */
  function callOptions() { var o = []; for (var v = 2; v <= 13; v++) o.push(v); return o; }
  function beginCall(S) {
    var d = S.dealer;
    S.cbc = { order: [nx(d), (d + 2) % 4, (d + 3) % 4, d], idx: 0, list: [] };
    S.phase = 'call'; S.turn = S.cbc.order[0];
    S.msg = 'Ab haath ki call, pehle ' + NAMES[S.turn];
  }
  function advanceCall(S) {
    var c = S.cbc; c.idx++;
    if (c.idx >= 4) {
      S.phase = 'play'; S.turn = nx(S.dealer); S.trick = []; S.led = null;
      S.msg = NAMES[S.turn] + ' ki baari';
    } else { S.phase = 'call'; S.turn = c.order[c.idx]; }
  }
  function placeCall(S, seat, n) {
    S.calls[seat] = n; S.cbc.list.push({ seat: seat, v: n });
    S.msg = NAMES[seat] + ' ne ' + n + ' haath bole';
    if (false) { S.phase = 'recolour'; S.turn = seat; }   // 10+ bolne wale ko colour badalne ka mauka
    else advanceCall(S);
  }
  function setRecolour(S, suit) {
    if (S.mode === 'cott') {
      if (suit) { S.trump = suit; S.msg = NAMES[S.turn] + ' ne colour ' + SNAME[suit] + ' kiya'; }
      return startCottPlay(S);
    }
    if (suit) { S.trump = suit; S.msg = NAMES[S.turn] + ' ne colour ' + SNAME[suit] + ' kiya'; }
    advanceCall(S);
  }
  /* Callbreak: suit follow, chali hui suit mein bada patta ho to wahi (dabana zaroori), suit nahi to kaato, kaat chuka ho to usse bada kaat. */
  function legalCB(S, seat) {
    var h = S.hands[seat];
    if (!S.trick.length) return h.slice();
    var L = S.led, T = S.trump, best = currentBest(S);
    var same = h.filter(function (c) { return c.s === L; });
    if (same.length) {
      if (best.card.s === L) {
        var hi = same.filter(function (c) { return c.r > best.card.r; });
        return hi.length ? hi : same;
      }
      return same;
    }
    var tr = h.filter(function (c) { return c.s === T; });
    if (tr.length) {
      if (best.card.s === T) {
        var ht = tr.filter(function (c) { return c.r > best.card.r; });
        return ht.length ? ht : h.slice();   // bada hukum nahi hai to koi bhi patta
      }
      return tr;
    }
    return h.slice();
  }
  function resolveCB(S) {
    var w = S.tw;
    S.won[w]++; S.tricksPlayed++;
    S.lastTrick = S.trick; S.trick = []; S.led = null; S.turn = w;
    if (S.tricksPlayed >= 13) return endHandCB(S);
    S.phase = 'play'; S.msg = NAMES[w] + ' ki baari';
  }
  /* Score (dasve hisse mein): call poori to call*10 + upar ka har haath 1, nahi to -call*10. 31 point par khel khatam. */
  function endHandCB(S) {
    var d = [0, 0, 0, 0];
    for (var p = 0; p < 4; p++) {
      var c = S.calls[p], w = S.won[p];
      d[p] = w >= c ? c * 10 + (w - c) : -c * 10;
      S.totals[p] += d[p];
    }
    var rank = [0, 1, 2, 3].sort(function (a, b) { return S.totals[b] - S.totals[a] || a - b; });
    var over = S.totals.some(function (t) { return t >= 310; });
    var r = { mode: 'callbreak', calls: S.calls.slice(), won: S.won.slice(), delta: d, totals: S.totals.slice(),
              rank: rank, gameOver: over, nextDealer: nx(S.dealer) };
    S.result = r;
    if (over) { S.winner = rank[0]; S.phase = 'gameEnd'; } else S.phase = 'handEnd';
  }
  /* AI: haath ka andaza (trump S.trump ke hisaab se) */
  function predictTricks(hand, trump) {
    var by = bySuit(hand), e = 0;
    SUITS.forEach(function (s) {
      var a = by[s], n = a.length, has = function (r) { return a.indexOf(r) >= 0; };
      if (s === trump) {
        e += Math.max(0, n - 3) * 0.8;
        if (has(14)) e += 0.9; if (has(13)) e += 0.7; if (has(12)) e += 0.45; if (has(11) && n >= 3) e += 0.25;
      } else {
        if (has(14)) e += 0.85;
        if (has(13) && n >= 2) e += 0.45;
        if (has(12) && n >= 3) e += 0.2;
        if (by[trump].length >= 3 && n <= 1) e += (2 - n) * 0.55;
      }
    });
    return e;
  }
  var CALL_ALPHA = 1.3;
  function aiCall(S, seat) {
    var p = predictTricks(S.hands[seat], S.trump) * CALL_ALPHA;
    return Math.max(2, Math.min(13, Math.floor(p)));
  }
  function aiRecolour(S, seat) {
    var h = S.hands[seat], by = bySuit(h), best = longestSuit(h);
    return (best !== S.trump && by[best].length > by[S.trump].length + 1) ? best : null;
  }
  function aiPlayCB(S, seat) {
    var cards = legal(S, seat);
    if (cards.length === 1) return cards[0];
    var need = S.calls[seat] - S.won[seat], tr = S.trump;
    if (!S.trick.length) {
      var nt = cards.filter(function (c) { return c.s !== tr; });
      if (need > 0) {
        var aces = nt.filter(function (c) { return c.r === 14; });
        if (aces.length) return aces[0];
        var ks = nt.filter(function (c) { return c.r === 13; });
        if (ks.length) return ks[0];
        return nt.length ? highest(nt) : highest(cards);
      }
      return nt.length ? lowest(nt) : lowest(cards);
    }
    var win = currentBest(S), last = S.trick.length === 3;
    var winners = cards.filter(function (c) { return beats(c, win.card, tr); });
    if (need > 0 && winners.length) return last ? lowest(winners) : highest(winners);
    var losers = cards.filter(function (c) { return !beats(c, win.card, tr); });
    if (losers.length) return lowest(losers);
    return lowest(cards);
  }

  /* ---------- AI ---------- */
  function bySuit(hand) {
    var by = { S: [], H: [], D: [], C: [] };
    hand.forEach(function (c) { by[c.s].push(c.r); });
    return by;
  }
  function sum(a) { return a.reduce(function (x, y) { return x + y; }, 0); }
  function longestSuit(hand) {
    var by = bySuit(hand), best = null;
    SUITS.forEach(function (s) {
      if (!best || by[s].length > by[best].length ||
          (by[s].length === by[best].length && sum(by[s]) > sum(by[best]))) best = s;
    });
    return best;
  }
  function estimate(hand) {
    var by = bySuit(hand), best = longestSuit(hand), e = 0;
    SUITS.forEach(function (s) {
      var a = by[s], n = a.length;
      var has = function (r) { return a.indexOf(r) >= 0; };
      if (s === best) {
        e += n * 0.55;
        if (has(14)) e += 0.5;
        if (has(13)) e += 0.35;
        if (has(12)) e += 0.2;
      } else {
        if (has(14)) e += 1;
        if (has(13) && n >= 2) e += 0.6;
        if (has(12) && n >= 3) e += 0.3;
        if (n <= 2) e += (3 - n) * 0.45;
      }
    });
    return e;
  }
  /* Dusar: boli sirf 5 patte dekhkar. Sabse lamba/bada suit + ikke. */
  function estimate5(hand) {
    var by = bySuit(hand), best = longestSuit(hand), e = 0;
    SUITS.forEach(function (s) {
      var a = by[s], n = a.length, has = function (r) { return a.indexOf(r) >= 0; };
      if (s === best) {
        e += n * 0.9;
        if (has(14)) e += 1.0; if (has(13)) e += 0.7; if (has(12)) e += 0.4; if (has(11)) e += 0.2;
      } else {
        if (has(14)) e += 0.8;
        if (has(13) && n >= 2) e += 0.3;
      }
    });
    return e;
  }
  var BID_T5 = { 10: 4.6, 11: 5.6, 12: 6.6, 13: 7.8 };
  var BID_T = { 10: 7.4, 11: 8.4, 12: 9.4, 13: 11.5 };
  function aiBid(S, seat) {
    if (S.mode === 'callbreak') {          // colour ke liye boli: 5 patte dekhkar
      var e5 = estimate5(S.hands[seat]), o = bidOptions(S);
      if (!o.length) return 0;
      return e5 >= 4.0 + 0.45 * (o[0] - 5) ? o[0] : 0;
    }
    var dus = S.mode === 'dusar', T = dus ? BID_T5 : BID_T;
    var est = dus ? estimate5(S.hands[seat]) : estimate(S.hands[seat]), v = 0;
    [10, 11, 12, 13].forEach(function (b) { if (est >= T[b]) v = b; });
    var opts = bidOptions(S);
    if (!v || opts.indexOf(v) < 0) {
      // sirf tab upar bolo jab apna estimate us bid ko support kare
      v = 0;
      opts.forEach(function (o) { if (est >= T[o]) v = o; });
    }
    return v;
  }
  function aiColour(S, seat) { return longestSuit(S.hands[seat]); }

  function lowest(cs) { return cs.slice().sort(function (a, b) { return a.r - b.r; })[0]; }
  function highest(cs) { return cs.slice().sort(function (a, b) { return b.r - a.r; })[0]; }

  function aiPlay(S, seat) {
    var cards = legal(S, seat);
    if (cards.length === 1) return cards[0];
    var tr = S.trump;
    if (!S.trick.length) {
      var nt = cards.filter(function (c) { return c.s !== tr; });
      var aces = nt.filter(function (c) { return c.r === 14; });
      if (aces.length) return aces[0];
      if (nt.length) return highest(nt);
      return highest(cards);
    }
    var win = currentBest(S);
    var partnerWins = team(win.seat) === team(seat);
    var last = S.trick.length === 3;
    var follow = cards.filter(function (c) { return c.s === S.led; });
    if (follow.length) {
      if (partnerWins) return lowest(follow);
      var beaters = follow.filter(function (c) { return beats(c, win.card, tr); });
      if (beaters.length) return last ? lowest(beaters) : highest(beaters);
      return lowest(follow);
    }
    var trumps = cards.filter(function (c) { return c.s === tr; });
    var nonTr = cards.filter(function (c) { return c.s !== tr; });
    if (partnerWins) return nonTr.length ? lowest(nonTr) : lowest(cards);
    if (trumps.length) {
      var bt = trumps.filter(function (c) { return beats(c, win.card, tr); });
      if (bt.length) return lowest(bt);
    }
    return nonTr.length ? lowest(nonTr) : lowest(cards);
  }

  /* ---------- driver ---------- */
  function needsHuman(S) {
    switch (S.phase) {
      case 'bid': return S.turn === 0 && bidOptions(S).length > 0;
      case 'colour': return S.bidder === 0;
      case 'call': case 'recolour': case 'cott': return S.turn === 0;
      case 'play': return controller(S, S.turn) === 0;
      case 'handEnd': case 'gameEnd': return true;
    }
    return false;
  }

  function delay(S) {
    switch (S.phase) {
      case 'jack': return S.jack.shown >= S.jack.seq.length ? 1700 : 420;
      case 'deal': return 800;
      case 'deal2': return 800;
      case 'bid': return 1000;
      case 'colour': return 1100;
      case 'call': return 950;
      case 'recolour': return 1100;
      case 'cott': return 950;
      case 'play': return 850;
      case 'trickDone': return 1300;
    }
    return 600;
  }

  /* Ek automatic step (AI ya animation). UI sirf tab bulata hai jab needsHuman false ho. */
  function step(S) {
    switch (S.phase) {
      case 'jack':
        var j = S.jack;
        if (j.shown < j.seq.length) {
          j.shown++;
          if (j.shown === j.seq.length) {
            S.dealer = j.seq[j.seq.length - 1].seat;
            S.msg = NAMES[S.dealer] + ' ko Jack mila, wahi dealer hai';
          }
        } else startHand(S);
        break;
      case 'deal':
        if (S.mode === 'callbreak') {      // normal Callbreak: 13 patte, hukum (Spade) hi colour
          S.dealShown = 13; S.trump = 'S'; S.bidder = -1; S.bid = 0;
          S.hands.forEach(sortHand); beginCall(S);
          break;
        }
        if (split5(S)) {
          S.dealShown = 5;
          S.hands.forEach(sortHand);
          if (S.mode === 'cott') {         // COTT: sirf dealer ke right wala colour deta hai, koi boli nahi
            S.bidder = nx(S.dealer); S.bid = 7; S.phase = 'colour'; S.turn = S.bidder;
            S.msg = NAMES[S.bidder] + ' colour dega';
          } else beginBid(S);
          break;
        }
        S.dealShown = S.dealShown === 0 ? 5 : S.dealShown === 5 ? 9 : 13;
        if (S.dealShown === 13) { S.hands.forEach(sortHand); beginBid(S); }
        else S.msg = NAMES[S.dealer] + ' patte baant raha hai (' + S.dealShown + ')';
        break;
      case 'deal2':
        S.dealShown += 4;
        for (var q = 0; q < 4; q++) { S.hands[q] = S.hands[q].concat(S.rest[q].splice(0, 4)); sortHand(S.hands[q]); }
        if (S.dealShown >= 13) {
          if (S.mode === 'callbreak') beginCall(S);
          else if (S.mode === 'cott') beginCott(S);
          else { S.phase = 'play'; S.turn = S.bidder; S.msg = NAMES[S.bidder] + ' ki baari'; }
        }
        else S.msg = NAMES[S.dealer] + ' baaki patte baant raha hai';
        break;
      case 'bid':
        placeBid(S, S.turn, bidOptions(S).length ? aiBid(S, S.turn) : 0);
        break;
      case 'colour':
        setColour(S, aiColour(S, S.bidder));
        break;
      case 'play':
        var seat = S.turn;
        playCard(S, seat, cid((S.mode === 'callbreak' ? aiPlayCB : aiPlay)(S, seat)));
        break;
      case 'call':
        placeCall(S, S.turn, aiCall(S, S.turn));
        break;
      case 'cott':
        placeCott(S, S.turn, aiCott(S, S.turn));
        break;
      case 'recolour':
        setRecolour(S, aiRecolour(S, S.turn));
        break;
      case 'trickDone':
        resolveTrick(S);
        break;
    }
  }

  root.Engine = {
    SUITS: SUITS, SYM: SYM, SNAME: SNAME, NAMES: NAMES, WIN_SCORE: WIN_SCORE,
    rl: rl, cid: cid, team: team, partner: partner, nx: nx,
    newGame: newGame, step: step, needsHuman: needsHuman, delay: delay,
    bidOptions: bidOptions, placeBid: placeBid, setColour: setColour,
    legal: legal, playCard: playCard, controller: controller,
    nextHand: nextHand, nextDealer: nextDealer, sortHand: sortHand,
    _setAlpha: function (a) { CALL_ALPHA = a; }, callOptions: callOptions, placeCall: placeCall, placeCott: placeCott, _setCottT: function (t) { COTT_T = t; }, setRecolour: setRecolour, estimate: estimate, estimate5: estimate5, setRandom: setRandom
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Engine;
})(typeof window !== 'undefined' ? window : globalThis);
