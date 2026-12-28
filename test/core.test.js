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

test('a full run stays between 60 and 90 seconds', () => {
  for (let s = 0; s < 500; s++) {
    const ms = C.plan(s).reduce((t, r) => t + 1750 + r.intel.length * r.showMs + r.end, 0);
    assert.ok(ms > 60000 && ms < 90000, String(ms));
  }
});

test('faster tags are worth more; rush tags are worth double', () => {
  const g = (info) => C.apply(C.newRun(), 'tag', info);
  assert.ok(g({ ms: 200, up: 1000 }) > g({ ms: 800, up: 1000 }));
  assert.equal(g({ ms: 500, up: 1000, rush: true }), 2 * g({ ms: 500, up: 1000 }));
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

test('in a mixed queue no title is rare and none takes over', () => {
  const n = { caller: 0, anchor: 0, entry: 0 }, rand = C.rng(5), players = 1500;
  for (let s = 0; s < players; s++)
    n[playAs(s, { ms: 380 + rand() * 300, memory: 0.5 + rand() * 0.5, slips: rand() * 0.16 }).role]++;
  for (const k of Object.keys(n)) assert.ok(n[k] > players * 0.2 && n[k] < players * 0.5, JSON.stringify(n));
});

test('the four rounds build up the way they were designed', () => {
  const [a, b, c, d] = C.ROUNDS;
  assert.equal(C.ROUNDS.length, 4);
  assert.ok(a.late.gap < a.gap && a.late.up < a.up);
  assert.ok(b.feints > a.feints && b.mates > a.mates && b.intel + b.rivals > a.intel + a.rivals);
  assert.ok(c.feints > b.feints && c.mates > b.mates);
  assert.ok(d.rivals > c.rivals && d.mates >= c.mates && d.feints >= c.feints);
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

test('three at once builds up 0, 1, 3, 4 across the rounds', () => {
  assert.deepEqual(C.ROUNDS.map((r) => r.trios), [0, 1, 3, 4]);
});

test('from halfway through round 2, all three kinds open at the same moment', () => {
  for (let s = 0; s < 1000; s++) C.plan(s).forEach((r, n) => {
    const trios = {};
    r.events.filter((e) => e.trio).forEach((e) => { (trios[e.at] = trios[e.at] || []).push(e); });
    assert.equal(Object.keys(trios).length, C.ROUNDS[n].trios);
    for (const at of Object.keys(trios)) {
      assert.deepEqual(trios[at].map((e) => e.kind).sort(), ['feint', 'mate', 'rival']);
      assert.equal(new Set(trios[at].map((e) => e.win)).size, 3);
      if (n === 1) assert.ok(at > r.end * 0.45, 'too early at seed ' + s);
    }
  });
});

test('no stretch belongs to one kind alone', () => {
  for (let s = 0; s < 1000; s++) C.plan(s).forEach((r, n) => {
    let run = 0, last = '';
    for (const e of r.events) {
      if (e.trio) { run = 0; last = ''; continue; } // all three kinds at once is the opposite of a dull stretch
      run = e.kind === last ? run + 1 : 1; last = e.kind;
      assert.ok(run <= C.ROUNDS[n].run + 1, 'round ' + (n + 1) + ' seed ' + s);
    }
  });
});

test('rounds show 3, 3, 4 and 5 windows; rounds 1 and 2 keep the double points free of others', () => {
  assert.deepEqual(C.ROUNDS.map((r) => r.intel), [3, 3, 4, 5]);
  for (let s = 0; s < 1000; s++) C.plan(s).forEach((r, n) => {
    const during = r.events.filter((e) => e.at < r.rushEnd);
    assert.equal(during.filter((e) => e.rush).length, r.intel.length);
    assert.equal(during.length - r.intel.length, C.ROUNDS[n].mix.length);
    if (n < 2) assert.ok(during.every((e) => e.rush));
  });
});

test('nobody but the rival ever uses a remembered window during the rush', () => {
  for (let s = 0; s < 500; s++) for (const r of C.plan(s))
    for (const e of r.events) if (e.mix) assert.ok(!r.intel.includes(e.win) && e.kind !== 'rival');
});
