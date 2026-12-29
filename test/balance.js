/* Card balance: simulated players of every level play the same seeds with each card. Run: node test/balance.js
   These are made-up players. They catch a card that is far too strong or weak; real players still have the last word. */
const C = require('../core.js');

/* One run on the clock, close to how game.js plays it. */
function play(seed, who, all, prize) { // prize: { n, id } from a golden door in round n
  const run = C.newRun(), rand = C.rng(seed * 31 + 7);
  const bell = () => (rand() + rand() + rand() + rand() - 2) / 0.58; // roughly normal, spread 1
  for (let n = 0; n < 3; n++) {
    const cards = all.slice(0, n === 2 ? 9 : n && prize && prize.id === 'two' ? 2 : n), buff = prize && n > prize.n ? prize.id : '';
    let auto = buff === 'auto' ? C.GATE.autoCatches : 0;
    C.beginRound(run, n, cards);
    const has = (id) => run.cards.includes(id), r = C.roundOf(seed, n, cards);
    let caught = 0, feverEnd = -1;
    r.events.forEach((e, i) => {
      const on = !e.rush && e.at > r.rushEnd && e.at < r.rushEnd + C.GATE.buffMs, max = on && buff === 'max';
      const slip = rand(), ms0 = who.ms * Math.max(0.6, 1 + 0.2 * bell()), recall = rand();
      if (e.kind === 'feint') { if (slip < who.slip) C.apply(run, 'empty'); return; }
      if (e.kind === 'mate' && on && buff === 'all') { if (ms0 < e.up) C.apply(run, 'tag', { ms: ms0, up: e.up }); return; }
      if (e.kind === 'mate') { C.apply(run, slip < who.slip ? 'mate' : 'spared'); return; }
      const usual = e.up, up = e.rush ? usual : C.stretch(run, r.events, i, r.end);
      if (auto && !e.rush) { auto--; C.apply(run, 'tag', { ms: C.GATE.autoMs, up, auto: true, slow: up > usual, fever: e.at < feverEnd }); return; }
      let ms = ms0, ok = true;
      if (e.rush) { // more windows are harder to hold in mind; a glow puts anyone back on the right window
        const p = Math.pow(who.memory, r.intel.length / 4), knew = recall < p;
        ms = ms0 * (knew ? 0.8 : 1.35);
        if (has('xray')) ms = ms0 * 0.7;
        ok = knew || has('xray') || recall < p + (1 - p) * 0.35;
      }
      if (!ok || ms >= up) { C.apply(run, 'escape', e); return; }
      C.apply(run, 'tag', { ms, up, rush: e.rush, max, slow: up > usual, fever: e.at + ms < feverEnd });
      if (e.rush && !e.again && ++caught === r.intel.length && has('fever')) feverEnd = e.at + ms + C.POINTS.feverMs;
    });
  }
  return C.report(run);
}
/* level 0 to 1: from a slow, careless first-timer to a sharp regular */
const player = (level) => ({ ms: 660 - 250 * level, memory: Math.min(1, 0.6 + 0.38 * level), slip: Math.max(0, 0.16 - 0.14 * level) });
const mean = (cards, levels, runs) => { let t = 0; for (const l of levels) for (let s = 0; s < runs; s++) t += play(s, player(l), cards).score; return t / runs / levels.length; };
module.exports = { play, player, mean };

if (require.main === module) {
  const ids = C.CARDS.map((set) => set.map((c) => c.id)), all = [0.1, 0.35, 0.6, 0.85, 1.15], runs = 500;
  const pct = (a, b) => ((a / b - 1) * 100).toFixed(1).padStart(6) + '%';
  console.log('no cards', all.map((l) => Math.round(mean([], [l], runs))).join('  '));
  ids.forEach((set, stage) => {
    console.log('\npick ' + (stage + 1) + '     average   new  ...  sharp');
    for (const id of set) { const cards = stage ? ['xx', id] : [id];
      console.log(id.padEnd(9), pct(mean(cards, all, runs), mean([], all, runs)), all.map((l) => pct(mean(cards, [l], runs), mean([], [l], runs))).join(' ')); }
  });
  const pairs = ids[0].flatMap((a) => ids[1].map((b) => [a + ' + ' + b, mean([a, b], all, 200)])).sort((x, y) => y[1] - x[1]);
  console.log('\npairs, best to worst'); pairs.forEach(([k, v]) => console.log(k.padEnd(20), Math.round(v)));
}
