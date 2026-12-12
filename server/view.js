/* Har player ko sirf apna nazariya: seat `me` ko seat 0 bana kar ghumaya hua state, doosron ke patte chhupe hue.
   Isse client ka poora UI bina badle chalta hai (client hamesha apne ko seat 0 samajhta hai). */
'use strict';
function rs(x, me) { return (x === null || x === undefined || x < 0) ? x : (x - me + 4) % 4; }
function rt(t, me) { return (t === null || t === undefined || t < 0) ? t : (t + me) % 2; }
function arr4(a, me) { var o = []; for (var i = 0; i < 4; i++) o[rs(i, me)] = a[i]; return o; }
function arr2(a, me) { var o = []; for (var t = 0; t < 2; t++) o[rt(t, me)] = a[t]; return o; }
function trk(tr, me) { return tr.map(function (e) { return { seat: rs(e.seat, me), card: e.card }; }); }
function seatList(l, me) { return l.map(function (x) { var y = JSON.parse(JSON.stringify(x)); y.seat = rs(x.seat, me); return y; }); }

function view(S, me) {
  var V = JSON.parse(JSON.stringify(S));
  var open = S.open && S.bidder >= 0 ? (S.bidder + 2) % 4 : -1;
  var hands = [];
  for (var i = 0; i < 4; i++) {
    hands[rs(i, me)] = (i === me || i === open) ? S.hands[i] : S.hands[i].map(function () { return { s: 'X', r: 0 }; });
  }
  V.hands = hands; V.rest = [[], [], [], []];
  V.scores = arr2(S.scores, me); V.tricksWon = arr2(S.tricksWon, me); V.cotts = arr2(S.cotts, me);
  V.dealer = rs(S.dealer, me); V.bidder = rs(S.bidder, me); V.turn = rs(S.turn, me);
  V.tw = rs(S.tw, me); V.sweep = rs(S.sweep, me); V.cottBy = rs(S.cottBy, me);
  V.jack = { shown: S.jack.shown, seq: S.jack.seq.map(function (e) { return { seat: rs(e.seat, me), card: e.card }; }) };
  V.trick = trk(S.trick, me);
  V.lastTrick = S.lastTrick ? trk(S.lastTrick, me) : null;
  V.pile = S.pile.map(function (t) { return trk(t, me); });
  V.streak = { seat: rs(S.streak.seat, me), n: S.streak.n };
  V.lastPickup = S.lastPickup ? { seat: rs(S.lastPickup.seat, me), n: S.lastPickup.n } : null;
  V.totals = arr4(S.totals, me); V.calls = arr4(S.calls, me); V.won = arr4(S.won, me);
  if (S.bd) V.bd = { order: S.bd.order.map(function (x) { return rs(x, me); }), idx: S.bd.idx, high: S.bd.high, hseat: rs(S.bd.hseat, me), list: seatList(S.bd.list, me) };
  if (S.cbc) V.cbc = { order: S.cbc.order.map(function (x) { return rs(x, me); }), idx: S.cbc.idx, list: seatList(S.cbc.list, me) };
  if (S.result) {
    var r = S.result, R = JSON.parse(JSON.stringify(r));
    if (r.mode === 'callbreak') {
      R.calls = arr4(r.calls, me); R.won = arr4(r.won, me); R.delta = arr4(r.delta, me); R.totals = arr4(r.totals, me);
      R.rank = r.rank.map(function (x) { return rs(x, me); });
    } else {
      R.bt = rt(r.bt, me); R.bidder = rs(r.bidder, me); R.sweep = rs(r.sweep, me);
      if (r.cottTeam !== undefined) R.cottTeam = rt(r.cottTeam, me);
    }
    R.nextDealer = rs(r.nextDealer, me);
    V.result = R;
  }
  V.winner = S.mode === 'callbreak' ? rs(S.winner, me) : rt(S.winner, me);
  return V;
}
module.exports = { view: view, rs: rs, rt: rt };
