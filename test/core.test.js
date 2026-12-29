const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../core.js');

test('every seed has the same mix, so scores are comparable', () => {
  const mix = (seed) => JSON.stringify(C.plan(seed).map((r) => {
    const n = {};
    r.events.forEach((e) => { const k = e.kind + (e.rush ? '-rush' : ''); n[k] = (n[k] || 0) + 1; });
    return Object.keys(n).sort().map((k) => k + n[k]);
  }));
  const first = mix(1);
  for (let s = 2; s < 500; s++) assert.equal(mix(s), first);
});

test('same seed gives the same run; other seeds differ', () => {
  assert.deepEqual(C.plan(42), C.plan(42));
  assert.notDeepEqual(C.plan(42), C.plan(43));
});

test('no window ever holds two figures at once, and every window is valid', () => {
  for (let s = 0; s < 3000; s++) for (const r of C.plan(s)) {
    const until = Array(9).fill(-1);
    for (const e of r.events) {
      assert.ok(Number.isInteger(e.win) && e.win >= 0 && e.win < 9, 'seed ' + s);
      assert.ok(e.at >= until[e.win], 'overlap at seed ' + s);
      until[e.win] = e.at + e.up;
      assert.ok(e.at + e.up < r.end);
    }
  }
});

test('the rush repeats the remembered windows in order', () => {
  for (let s = 0; s < 200; s++) for (const r of C.plan(s))
    assert.deepEqual(r.events.filter((e) => e.rush).map((e) => e.win), r.intel);
});

test('faster tags are worth more; rush tags are worth double', () => {
  const g = (info) => C.apply(C.newRun(), 'tag', info);
  assert.ok(g({ ms: 200, up: 1000 }) > g({ ms: 800, up: 1000 }));
  assert.equal(g({ ms: 500, up: 1000, rush: true }), 2 * g({ ms: 500, up: 1000 }));
});

test('score never goes below zero', () => {
  const run = C.newRun();
  C.apply(run, 'mate', {});
  assert.equal(run.score, 0);
});

test('mashing every window scores worse than playing', () => {
  const total = (masher) => {
    let sum = 0;
    for (let s = 0; s < 60; s++) {
      const run = C.newRun();
      for (const r of C.plan(s)) for (const e of r.events) {
        if (masher) for (let i = 0; i < 4; i++) C.apply(run, 'empty', {});
        if (e.kind === 'rival') C.apply(run, 'tag', { ms: 450, up: e.up, rush: e.rush });
        else if (e.kind === 'mate' && masher) C.apply(run, 'mate', {});
      }
      sum += run.score;
    }
    return sum;
  };
  assert.ok(total(true) < total(false) * 0.5);
});

test('report handles an empty run', () => {
  const r = C.report(C.newRun());
  assert.equal(r.role, 'rookie'); assert.equal(r.ms, null);
  for (const k of ['reflex', 'memory', 'control']) assert.equal(r[k], 0);
});

test('damaged leaderboard data is cleaned, not trusted', () => {
  assert.deepEqual(C.cleanScores('nope'), []);
  const list = C.cleanScores([null, { score: 'x' }, { score: -5 }, { score: 50, name: '<b>hi' }, { score: 90, name: 'ab1' }]);
  assert.deepEqual(list.map((r) => r.name), ['AB1', 'BHI']);
  assert.equal(C.rankOf(list, 60), 2);
  assert.equal(C.addScore(list, { score: 70, name: 'zed', at: 1 })[1].name, 'ZED');
});

test('damaged last-player data is cleaned, not trusted', () => {
  for (const bad of [undefined, null, 'nope', '500', {}, { score: 500 }, [500], NaN, Infinity, -5, 1e6, true])
    assert.equal(C.cleanLast(bad), null, String(bad));
  assert.equal(C.cleanLast(0), 0);
  assert.equal(C.cleanLast(33630), 33630);
  assert.equal(C.cleanLast(120.4), 120);
});

test('the home line shows only a last score above 0', () => {
  assert.equal(C.hasTarget(null), false);
  assert.equal(C.hasTarget(0), false);
  assert.equal(C.hasTarget('nope'), false);
  assert.equal(C.hasTarget(10), true);
});

test('only a higher score beats the score from before the run', () => {
  assert.equal(C.beats(500, 400), true);
  assert.equal(C.beats(400, 400), false, 'a tie is not a win');
  assert.equal(C.beats(300, 400), false);
  assert.equal(C.beats(500, null), false, 'nobody to beat');
  assert.equal(C.beats(500, 'junk'), false);
  assert.equal(C.beats(10, 0), true);
});

/* Plays one seeded run. ms: usual tap time. memory: share of remembered windows caught. slips: chance of a wrong tap per figure. */
function playAs(seed, who) {
  const run = C.newRun(), rand = C.rng(seed * 7919 + 13);
  for (const r of C.plan(seed)) for (const e of r.events) {
    if (rand() < who.slips) C.apply(run, 'empty', {});
    if (e.kind === 'mate') { if (rand() < who.slips) C.apply(run, 'mate', {}); continue; }
    if (e.kind !== 'rival') continue;
    const ms = who.ms * (0.8 + rand() * 0.4);
    const caught = e.rush ? rand() < who.memory : ms < e.up;
    C.apply(run, caught ? 'tag' : 'escape', { ms, up: e.up, rush: e.rush });
  }
  return C.report(run);
}

test('each title goes to the player who earned it', () => {
  const most = (who) => {
    const n = {};
    for (let s = 0; s < 200; s++) { const k = playAs(s, who).role; n[k] = (n[k] || 0) + 1; }
    return Object.keys(n).sort((a, b) => n[b] - n[a])[0];
  };
  assert.equal(most({ ms: 620, memory: 0.98, slips: 0.12 }), 'caller');
  assert.equal(most({ ms: 620, memory: 0.6, slips: 0.0 }), 'anchor');
  assert.equal(most({ ms: 400, memory: 0.6, slips: 0.12 }), 'entry');
});

// The queue is a guess: none to about five wrong taps a run. Real players' results should replace it.
test('in a mixed queue no title is rare and none takes over', () => {
  const n = { caller: 0, anchor: 0, entry: 0 }, rand = C.rng(5), players = 1500;
  for (let s = 0; s < players; s++)
    n[playAs(s, { ms: 380 + rand() * 300, memory: 0.5 + rand() * 0.5, slips: rand() * 0.06 }).role]++;
  for (const k of Object.keys(n)) assert.ok(n[k] > players * 0.2 && n[k] < players * 0.5, JSON.stringify(n));
});

test('round 1 speeds up halfway', () => {
  let early = 0, late = 0;
  for (let s = 0; s < 200; s++) {
    const free = C.plan(s)[0].events.filter((e) => !e.rush && !e.mix), half = Math.floor(free.length / 2);
    early += (free[half - 1].at - free[0].at) / (half - 1); late += (free[free.length - 1].at - free[half + 1].at) / (free.length - half - 2);
  }
  assert.ok(late < early * 0.85, late + ' vs ' + early);
});

test('the board never gets too crowded to read', () => {
  for (let s = 0; s < 1000; s++) for (const r of C.plan(s)) for (const e of r.events)
    assert.ok(r.events.filter((x) => x.at <= e.at && x.at + x.up > e.at).length <= 3, 'seed ' + s);
});

test('from round 2 on, all three kinds open at the same moment', () => {
  for (let s = 0; s < 1000; s++) C.plan(s).forEach((r, n) => {
    const trios = {};
    r.events.filter((e) => e.trio).forEach((e) => { (trios[e.at] = trios[e.at] || []).push(e); });
    assert.equal(Object.keys(trios).length, C.ROUNDS[n].trios);
    for (const at of Object.keys(trios)) {
      assert.deepEqual(trios[at].map((e) => e.kind).sort(), ['feint', 'mate', 'rival']);
      assert.equal(new Set(trios[at].map((e) => e.win)).size, 3);
      if (n === 1) assert.ok(at > r.end * 0.3, 'too early at seed ' + s);
    }
  });
});

test('no stretch belongs to one kind alone', () => {
  for (let s = 0; s < 1000; s++) C.plan(s).forEach((r, n) => {
    let run = 0, last = '';
    for (const e of r.events) {
      if (e.trio || e.rush) { run = 0; last = ''; continue; } // all three kinds at once is the opposite of a dull stretch
      run = e.kind === last ? run + 1 : 1; last = e.kind;
      assert.ok(run <= C.ROUNDS[n].run + 1, 'round ' + (n + 1) + ' seed ' + s);
    }
  });
});

test('nobody but the rival ever uses a remembered window during the rush', () => {
  for (let s = 0; s < 500; s++) for (const r of C.plan(s))
    for (const e of r.events) if (e.mix) assert.ok(!r.intel.includes(e.win) && e.kind !== 'rival');
});

test('streak lifts the multiplier to a cap; any mistake clears it', () => {
  const run = C.newRun();
  for (let i = 0; i < 40; i++) C.apply(run, 'tag', { ms: 400, up: 1000 });
  assert.equal(C.multiplier(run.streak), C.POINTS.maxMultiplier);
  for (const bad of ['escape', 'mate', 'empty']) {
    run.streak = 9; C.apply(run, bad, {});
    assert.equal(run.streak, 0);
  }
});

/* Three rounds */
const length = (r) => 1750 + r.intel.length * r.showMs + r.end;

test('three rounds build up: 3, 4, 5 windows and 0, 2, 4 trios', () => {
  assert.deepEqual(C.ROUNDS.map((r) => r.intel), [3, 4, 5]);
  assert.deepEqual(C.ROUNDS.map((r) => r.trios), [0, 2, 4]);
  const [a, b, c] = C.ROUNDS;
  assert.ok(a.late.gap < a.gap && a.late.up < a.up);
  assert.ok(b.rivals > a.rivals && c.rivals > b.rivals && c.mates > b.mates && b.mates > a.mates);
});

test('round 1 lasts 15 seconds', () => {
  let sum = 0;
  for (let s = 0; s < 500; s++) { const ms = length(C.plan(s)[0]); sum += ms; assert.ok(Math.abs(ms - 15000) < 1300, String(ms)); }
  assert.ok(Math.abs(sum / 500 - 15000) < 200, String(sum / 500));
});

test('a run with every card pair and two full picks stays under 90 seconds', () => {
  for (const a of C.CARDS[0]) for (const b of C.CARDS[1]) for (let s = 0; s < 20; s++) {
    const ms = C.plan(s, [a.id, b.id]).reduce((t, r) => t + length(r), 0) + 2 * (C.PICK_MS + 1000);
    assert.ok(ms > 60000 && ms < 90000, String(ms));
  }
});

test('teammates and false openings stay out of the double points until round 3', () => {
  for (let s = 0; s < 1000; s++) C.plan(s).forEach((r, n) => {
    const during = r.events.filter((e) => e.at < r.rushEnd);
    assert.equal(during.length - r.intel.length, C.ROUNDS[n].mix.length);
    if (n < 2) assert.ok(during.every((e) => e.rush));
  });
});

/* Cards */
const withCards = (...cards) => { const run = C.newRun(); C.beginRound(run, 2, cards); return run; };
const hit = (run, info) => C.apply(run, 'tag', Object.assign({ ms: 400, up: 1000 }, info));

test('each pick offers one card of each type, the same for the same seed', () => {
  const seen = new Set(), middle = new Set();
  for (let s = 0; s < 400; s++) for (const stage of [0, 1]) {
    const o = C.offer(s, stage);
    assert.deepEqual(o, C.offer(s, stage));
    assert.deepEqual(o.map((c) => c.type).sort(), ['control', 'memory', 'reflex']);
    o.forEach((c) => { assert.ok(C.CARDS[stage].includes(c)); seen.add(c.id); });
    middle.add(o[1].type);
  }
  assert.equal(seen.size, 12);
  assert.equal(middle.size, 3, 'the card picked on time-out should vary');
});

test('a pick lasts 10 seconds', () => assert.equal(C.PICK_MS, 10000));

test('cards only change rounds after they were picked', () => {
  const plain = C.plan(7), cards = C.plan(7, ['more', 'turbo']);
  assert.deepEqual(cards[0], plain[0]);
  assert.equal(cards[1].intel.length, 5);
  assert.equal(cards[1].events[0].up, plain[1].events[0].up);
  assert.equal(cards[2].intel.length, 6);
});

test('whatever is picked, no window is used twice and at most 3 figures show', () => {
  for (const a of C.CARDS[0]) for (const b of C.CARDS[1]) for (let s = 0; s < 60; s++) for (const r of C.plan(s, [a.id, b.id])) {
    const until = Array(9).fill(-1);
    for (const e of r.events) {
      assert.ok(e.at >= until[e.win], a.id + b.id + s); until[e.win] = e.at + e.up;
      assert.ok(e.at + e.up < r.end);
      assert.ok(r.events.filter((x) => x.at <= e.at && x.at + x.up > e.at).length <= 3);
    }
  }
});

test('more: remembered rivals are worth triple', () => {
  assert.equal(hit(withCards('more'), { rush: true }), 3 * hit(withCards()));
});

test('chain: the multiplier rises every 3', () => {
  assert.deepEqual([2, 3, 6, 9, 30].map((n) => C.multiplier(n, ['chain'])), [1, 2, 3, 4, 4]);
});

test('quick: only a tap within 0.5 s earns the bonus', () => {
  const extra = (ms) => hit(withCards('quick'), { ms }) - hit(withCards(), { ms });
  assert.equal(extra(500), C.POINTS.quickBonus);
  assert.equal(extra(501), 0);
});

test('shield: the first mistake of a round costs nothing, the second does', () => {
  for (const bad of ['escape', 'mate', 'empty']) {
    const run = withCards('shield'); run.score = 1000; run.streak = 9;
    assert.equal(C.apply(run, bad, {}), 0);
    assert.deepEqual([run.score, run.streak, run.note], [1000, 9, 'shield']);
    C.apply(run, 'mate', {});
    assert.deepEqual([run.score, run.streak], [850, 0]);
    C.beginRound(run, 2, ['shield']); run.streak = 5; C.apply(run, bad, {});
    assert.equal(run.streak, 5, 'back again next round');
  }
});

test('cover: a spared teammate pays, and never touches the streak', () => {
  const run = withCards('cover'); run.streak = 4;
  assert.equal(C.apply(run, 'spared', {}), C.POINTS.cover);
  assert.deepEqual([run.score, run.streak], [C.POINTS.cover, 4]);
  const plain = withCards(); plain.streak = 4;
  assert.equal(C.apply(plain, 'spared', {}), 0);
  assert.equal(plain.streak, 4);
});

test('xray: changes no points and no windows', () => {
  assert.deepEqual(C.plan(3, ['xray']), C.plan(3));
  assert.equal(hit(withCards('xray')), hit(withCards()));
});

test('rewind: the remembered rivals come back in order after everything else', () => {
  for (let s = 0; s < 100; s++) {
    const r = C.plan(s, ['shield', 'rewind'])[2], again = r.events.filter((e) => e.again);
    assert.deepEqual(again.map((e) => e.win), r.intel);
    assert.ok(again.every((e) => e.rush && e.kind === 'rival'));
    assert.ok(r.events.filter((e) => !e.again).every((e) => e.at + e.up < again[0].at));
    assert.equal(r.againAt < again[0].at, true);
  }
});

test('fever: points double only while it lasts', () => {
  assert.equal(hit(withCards('fever'), { fever: true }), 2 * hit(withCards('fever')));
});

test('turbo: rivals leave sooner and are worth 1.5 times', () => {
  const a = C.plan(5)[2].events, b = C.plan(5, ['shield', 'turbo'])[2].events;
  a.forEach((e, i) => { if (e.kind === 'rival') assert.ok(b[i].up < e.up); else assert.equal(b[i].up, e.up); });
  assert.equal(hit(withCards('turbo')), 1.5 * hit(withCards()));
});

test('slow: every 3 in a row readies one long stay, used once', () => {
  const run = withCards('slow');
  for (let i = 0; i < 2; i++) hit(run);
  assert.equal(run.slow, false); hit(run); assert.equal(run.slow, true);
  assert.equal(C.stretch(run, [{ at: 0, win: 0, kind: 'rival', up: 700 }], 0, 5000), 1400);
  assert.equal(run.slow, false);
});

test('slow: a long stay never overlaps the same window, a crowd or the end', () => {
  const ready = () => Object.assign(withCards('slow'), { slow: true }), e = { at: 0, win: 0, kind: 'rival', up: 700 };
  assert.equal(C.stretch(ready(), [e, { at: 1000, win: 0, up: 700 }], 0, 5000), 700);
  assert.equal(C.stretch(ready(), [e, 1, 2, 3].map((x, i) => i ? { at: 1200, win: i, up: 700 } : x), 0, 5000), 700);
  assert.equal(C.stretch(ready(), [e], 0, 1300), 700);
  const kept = ready(); C.stretch(kept, [e], 0, 1300);
  assert.equal(kept.slow, true, 'kept for the next rival with room');
});

test('slow: the rival that stays longer is worth double', () => {
  assert.equal(hit(withCards('slow'), { slow: true }), 2 * hit(withCards('slow')));
});

test('slow: there is nearly always room soon', () => {
  let tries = 0, room = 0;
  for (let s = 0; s < 200; s++) { const r = C.plan(s, ['shield', 'slow'])[2];
    r.events.forEach((e, i) => { if (e.kind === 'rival' && !e.rush) { tries++; const up = e.up; if (C.stretch(Object.assign(withCards('slow'), { slow: true }), r.events, i, r.end) > up) room++; e.up = up; } }); }
  assert.ok(room / tries > 0.4, String(room / tries));
});

test('gamble: double points, but a teammate wipes this round only', () => {
  const run = C.newRun(); run.score = 5000; C.beginRound(run, 2, ['cover', 'gamble']);
  const got = hit(run); assert.equal(got, 2 * hit(withCards()));
  assert.equal(C.apply(run, 'mate', {}), -got);
  assert.equal(run.score, 5000);
});

test('gamble with shield survives the first teammate', () => {
  const run = withCards('shield', 'gamble'); const got = hit(run);
  C.apply(run, 'mate', {}); assert.equal(run.score, got);
  C.apply(run, 'mate', {}); assert.equal(run.score, 0);
});

test('comeback: the next catch restores a lost streak', () => {
  const run = withCards('comeback'); run.streak = 12;
  C.apply(run, 'escape', {}); C.apply(run, 'empty', {});
  assert.equal(run.streak, 0);
  assert.equal(hit(run), 3 * hit(withCards()));
  assert.deepEqual([run.streak, run.note], [13, 'comeback']);
});

test('saved scores keep valid cards only', () => {
  const [a, b] = C.cleanScores([{ name: 'A', score: 2, cards: ['shield', 'gamble', 'x'] }, { name: 'B', score: 1, cards: 'junk' }]);
  assert.deepEqual(a.cards, ['shield', 'gamble']); assert.deepEqual(b.cards, []);
});

test('play again: the second run offers exactly the cards the first one did not', () => {
  for (let s = 0; s < 300; s++) {
    const first = [0, 1].flatMap((k) => C.offer(s, k)).map((c) => c.id);
    const second = [0, 1].flatMap((k) => C.offer(s + 5000, k, first));
    assert.equal(new Set(first.concat(second.map((c) => c.id))).size, 12);
    for (const part of [second.slice(0, 3), second.slice(3)]) assert.deepEqual(part.map((c) => c.type).sort(), ['control', 'memory', 'reflex']);
  }
});

test('gamble: five more teammates and two fewer rivals in the last round, nothing else changes', () => {
  const count = (r, kind) => r.events.filter((e) => e.kind === kind).length;
  for (let s = 0; s < 300; s++) {
    const plain = C.plan(s, ['shield', 'slow']), risky = C.plan(s, ['shield', 'gamble']);
    assert.deepEqual([count(plain[2], 'mate'), count(risky[2], 'mate')], [7, 12]);
    assert.deepEqual([count(plain[2], 'rival'), count(risky[2], 'rival')], [18, 16]);
    assert.equal(count(risky[2], 'feint'), count(plain[2], 'feint'));
    assert.deepEqual(risky[1], plain[1]);
  }
});

test('gamble: the busier last round still takes the usual time', () => {
  let usual = 0, risky = 0;
  for (let s = 0; s < 500; s++) { usual += length(C.plan(s)[2]); risky += length(C.plan(s, ['shield', 'gamble'])[2]); }
  assert.ok(Math.abs(risky - usual) / 500 < 200, String((risky - usual) / 500));
});

test('gamble: squeezed in, but never more than 3 figures at once', () => {
  for (const a of C.CARDS[0]) for (let s = 0; s < 1500; s++) { const ev = C.plan(s, [a.id, 'gamble'])[2].events;
    for (const e of ev) assert.ok(ev.filter((x) => x.at <= e.at && x.at + x.up > e.at).length <= 3, 'seed ' + s); }
});

/* Golden window */
const odds = (n) => { let k = 0; for (let s = 0; s < 40000; s++) if (C.gateOf(s) === n) k++; return k / 40000; };

test('golden window: at most one a run, a chance and never a promise', () => {
  const near = (a, b) => assert.ok(Math.abs(a - b) < 0.012, a + ' vs ' + b);
  near(odds(0), 0.35); near(odds(1), 0.65 * 0.32); near(odds(2), 0.65 * 0.68 * 0.28); near(odds(-1), 0.65 * 0.68 * 0.72);
});

test('golden window: always finds a readable spot and moves nothing else', () => {
  for (const cards of [[], ['more', 'rewind'], ['shield', 'gamble'], ['xray', 'turbo']]) for (let s = 0; s < 700; s++) for (const n of [0, 1, 2]) {
    const plain = C.plan(s, cards)[n], r = C.addGate(C.plan(s, cards)[n], s), g = r.events.filter((e) => e.kind === 'gate');
    assert.equal(g.length, 1, 'seed ' + s + ' round ' + n);
    assert.deepEqual(r.events.filter((e) => e.kind !== 'gate'), plain.events);
    const e = g[0], end = e.at + e.up;
    assert.ok(e.at > r.rushEnd && end < r.end - 200 && (r.againAt === null || end < r.againAt));
    for (const x of plain.events) assert.ok(x.win !== e.win || x.at >= end || x.at + x.up <= e.at);
    for (const x of r.events) assert.ok(r.events.filter((y) => y.at <= x.at && y.at + y.up > x.at).length <= 3);
    assert.ok(r.events.every((x, i) => !i || x.at >= r.events[i - 1].at));
  }
});

test('golden window: the prize is drawn at random; two cards only after round 1, round 4 only after round 3', () => {
  const pool = (n) => { const k = {}; for (let s = 0; s < 8000; s++) { const b = C.prizeOf(s, n); k[b] = (k[b] || 0) + 1; } return k; };
  assert.deepEqual(Object.keys(pool(0)).sort(), ['all', 'auto', 'max', 'two']);
  assert.deepEqual(Object.keys(pool(1)).sort(), ['all', 'auto', 'max']);
  assert.deepEqual(Object.keys(pool(2)), ['bonus']);
  for (const n of [0, 1]) for (const v of Object.values(pool(n))) assert.ok(Math.abs(v / 8000 - 1 / (n ? 3 : 4)) < 0.03);
});

test('golden window: two cards means four different ones to choose from', () => {
  for (let s = 0; s < 300; s++) {
    const o = C.offer(s, 0, null, 4);
    assert.equal(new Set(o.map((c) => c.id)).size, 4);
    assert.equal(new Set(o.map((c) => c.type)).size, 3);
  }
});

test('three cards can work together', () => {
  const run = C.newRun(); C.beginRound(run, 2, ['chain', 'more', 'gamble']);
  assert.equal(C.roundOf(1, 2, ['chain', 'more', 'gamble']).intel.length, 6);
  assert.equal(hit(run, { rush: true }), 6 * hit(withCards()));
  assert.equal(C.multiplier(3, run.cards), 2);
});

test('max: the multiplier is x5 whatever the streak, one above the usual cap', () => {
  assert.equal(hit(withCards(), { max: true }), 5 * hit(withCards()));
});

test('auto: a catch made for you counts, but not as your reflex', () => {
  const run = withCards(); hit(run, { auto: true });
  assert.deepEqual([run.tags, run.streak, run.times.length], [1, 1, 0]);
});

test('all: a teammate turned rival pays as one, and letting it go costs nothing', () => {
  const run = withCards(); run.streak = 7;
  assert.equal(C.apply(run, 'let go', {}), 0);
  assert.deepEqual([run.streak, run.rivals], [7, 0]);
});

test('round 4: ten seconds of rivals only, at most 3 at once', () => {
  for (let s = 0; s < 500; s++) {
    const r = C.bonusRound(s), until = Array(9).fill(-1);
    assert.equal(r.end, 10000); assert.ok(r.events.length >= 22 && r.events.length <= 28, String(r.events.length));
    for (const e of r.events) {
      assert.equal(e.kind, 'rival'); assert.ok(e.at >= until[e.win]); until[e.win] = e.at + e.up; assert.ok(until[e.win] <= r.end);
      assert.ok(r.events.filter((x) => x.at <= e.at && x.at + x.up > e.at).length <= 3);
    }
  }
});

test('round 4: a fixed 150 each, kept apart from the score, the streak and the ratings', () => {
  const run = withCards('gamble', 'chain'); hit(run); const before = C.report(run);
  assert.equal(C.apply(run, 'bonus', {}), 150); assert.equal(C.apply(run, 'bonus', {}), 150);
  const after = C.report(run);
  assert.equal(after.bonus, 300);
  assert.deepEqual(Object.assign({}, after, { bonus: 0 }), before);
});

test('ranking goes by the first three rounds; the round 4 points are only shown', () => {
  const list = C.cleanScores([{ name: 'LUC', score: 30000, bonus: 3750, gate: 'bonus' }, { name: 'PRO', score: 31000 }, { name: 'BAD', score: 5, bonus: 'x', gate: '<b>' }]);
  assert.deepEqual(list.map((r) => [r.name, r.bonus, r.gate]), [['PRO', 0, ''], ['LUC', 3750, 'bonus'], ['BAD', 0, '']]);
});

test('three cards are kept with a score', () => assert.equal(C.cleanScores([{ score: 1, cards: ['chain', 'more', 'gamble', 'slow'] }])[0].cards.length, 3));

test('a title takes more than a lucky tap: under a quarter of the rivals is still a rookie', () => {
  const role = (caught, seen) => {
    const run = C.newRun();
    for (let i = 0; i < seen; i++) C.apply(run, i < caught ? 'tag' : 'escape', { ms: 340, up: 800 });
    return C.report(run).role;
  };
  assert.equal(role(1, 42), 'rookie'); assert.equal(role(10, 42), 'rookie');
  assert.notEqual(role(11, 42), 'rookie');
});

test('titles: a perfect memory beats a couple of wrong taps, and staying nearly clean still earns Anchor', () => {
  const role = (remembered, wrong, ms) => {
    const run = C.newRun();
    for (let i = 0; i < 12; i++) C.apply(run, i < remembered ? 'tag' : 'escape', { ms, up: 800, rush: true });
    for (let i = 0; i < 30; i++) C.apply(run, 'tag', { ms, up: 800 });
    for (let i = 0; i < wrong; i++) C.apply(run, 'empty', {});
    return C.report(run).role;
  };
  assert.equal(role(12, 0, 520), 'caller');
  assert.equal(role(12, 2, 520), 'caller');
  assert.equal(role(9, 0, 520), 'anchor');
  assert.equal(role(9, 2, 400), 'entry');
});
