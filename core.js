/* Nine Windows: rules only. No DOM, no clock, no storage, so every rule can be tested in Node. */
(function (root, make) {
  const api = make();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.NineCore = api;
})(typeof self === 'undefined' ? this : self, function () {
  // Every run uses this same mix. Only the windows and their order change, so scores stay comparable.
  // up: how long a figure stays. gap: usual time between figures. late: the quicker pace from halfway through a round.
  // mix: teammates and false openings that turn up among the remembered rivals. Rounds 1 and 2 have none, so the idea is learned first.
  // trios: a rival, a teammate and a false opening at the same moment. trioFrom: how far into the round they may start.
  // run: the most figures of one kind allowed in a row.
  const ROUNDS = [
    { intel: 3, showMs: 520, rushUp: 860, rushGap: 600, rivals: 9, mates: 2, feints: 2, up: 1050, gap: 820, mix: [], trios: 0, trioFrom: 0, run: 3, late: { up: 840, gap: 590 } },
    { intel: 3, showMs: 480, rushUp: 790, rushGap: 540, rivals: 10, mates: 3, feints: 3, up: 870, gap: 650, mix: [], trios: 1, trioFrom: 0.5, run: 3 },
    { intel: 4, showMs: 440, rushUp: 715, rushGap: 480, rivals: 9, mates: 6, feints: 6, up: 800, gap: 670, mix: ['mate', 'feint', 'mate', 'feint'], trios: 3, trioFrom: 0, run: 2 },
    { intel: 5, showMs: 420, rushUp: 720, rushGap: 480, rivals: 13, mates: 7, feints: 7, up: 780, gap: 640, mix: ['mate', 'feint', 'mate', 'feint'], trios: 4, trioFrom: 0, run: 2 },
  ];
  // Usual ratings, set from simulated players. Replace with real players' numbers once there are enough.
  const USUAL = { reflex: { mid: 50, spread: 17 }, memory: { mid: 75, spread: 16 }, control: { mid: 78, spread: 11 } };
  const POINTS = { tag: 100, speedMax: 100, rushFactor: 2, matePenalty: 150, streakStep: 5, maxMultiplier: 4 };

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffle(list, rand) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /* The order of the free phase. Starts on a rival, or on a teammate when only rivals came before it. Never repeats one kind for long, never puts two trios together. */
  function order(spec, rand) {
    const used = (kind) => spec.mix.filter((k) => k === kind).length + spec.trios;
    const stock = { rival: spec.rivals - spec.trios, mate: spec.mates - used('mate'), feint: spec.feints - used('feint'), trio: spec.trios };
    const size = stock.rival + stock.mate + stock.feint + stock.trio;
    for (;;) {
      const left = Object.assign({}, stock), first = spec.mix.length ? 'rival' : 'mate', list = [first];
      left[first]--;
      while (list.length < size) {
        const tail = list.slice(-spec.run), last = list[list.length - 1];
        const open = Object.keys(left).filter((k) => left[k] > 0 && (k === 'trio'
          ? last !== 'trio' && list.length >= size * spec.trioFrom
          : tail.length < spec.run || tail.some((x) => x !== k)));
        const total = open.reduce((n, k) => n + left[k], 0);
        if (!total) break;
        let pick = rand() * total, k = 0;
        while (k < open.length - 1 && pick >= left[open[k]]) pick -= left[open[k++]];
        list.push(open[k]); left[open[k]]--;
      }
      if (list.length === size) return list; // otherwise it painted itself into a corner: deal again
    }
  }

  /* One round: the windows to remember, then a timed list of peeks. Times are ms from the start of the hold. */
  function planRound(spec, rand) {
    const deck = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8], rand);
    const intel = deck.slice(0, spec.intel), others = deck.slice(spec.intel);
    const events = [], busyUntil = Array(9).fill(0), feintUp = 360;
    const put = (at, win, kind, up, extra) => {
      events.push(Object.assign({ at: Math.round(at), win, kind, up, rush: false }, extra));
      busyUntil[win] = at + up + 260;
    };
    const anyFree = (at) => {
      const free = [];
      for (let w = 0; w < 9; w++) if (busyUntil[w] <= at) free.push(w);
      return free[Math.floor(rand() * free.length)];
    };

    // The remembered rivals come first and in order. Others slip in between them, never in a remembered window.
    let t = 500;
    intel.forEach((win, i) => {
      put(t, win, 'rival', spec.rushUp, { rush: true });
      const kind = spec.mix[i];
      if (kind) put(t + spec.rushGap / 2, others[i % others.length], kind, kind === 'feint' ? feintUp : spec.rushUp, { mix: true });
      t += spec.rushGap;
    });
    const rushEnd = Math.max.apply(null, events.map((e) => e.at + e.up)); // double points are over
    t += 500;

    const list = order(spec, rand);
    list.forEach((kind, i) => {
      const pace = spec.late && i >= list.length / 2 ? spec.late : spec;
      const wait = pace.gap * (0.85 + rand() * 0.3);
      if (kind === 'trio') {
        t += pace.gap * 0.5; // let the last figure clear, so three at once stays readable
        for (const k of shuffle(['rival', 'mate', 'feint'], rand)) put(t, anyFree(t), k, k === 'feint' ? feintUp : pace.up, { trio: true });
        t += wait * 2;
      } else {
        put(t, anyFree(t), kind, kind === 'feint' ? feintUp : pace.up);
        t += wait;
      }
    });
    events.sort((a, b) => a.at - b.at);
    const end = Math.max.apply(null, events.map((e) => e.at + e.up)) + 450;
    return { intel, showMs: spec.showMs, events, rushEnd: Math.round(rushEnd), end: Math.round(end) };
  }

  function plan(seed) {
    const rand = rng(seed);
    return ROUNDS.map((spec) => planRound(spec, rand));
  }

  function newRun() {
    return { score: 0, streak: 0, best: 0, tags: 0, rivals: 0, rushTags: 0, rushRivals: 0, mateHits: 0, wasted: 0, times: [] };
  }

  const multiplier = (streak) => Math.min(POINTS.maxMultiplier, 1 + Math.floor(streak / POINTS.streakStep));

  /* Apply one outcome. type: tag | escape | mate | empty. Returns the points gained or lost. */
  function apply(run, type, info) {
    const e = info || {};
    if (type === 'tag') {
      const quick = Math.max(0, 1 - e.ms / e.up);
      const m = multiplier(run.streak);
      const gained = Math.round((POINTS.tag + POINTS.speedMax * quick) * m * (e.rush ? POINTS.rushFactor : 1) / 10) * 10;
      run.score += gained;
      run.streak++;
      run.best = Math.max(run.best, run.streak);
      run.tags++; run.rivals++;
      if (e.rush) { run.rushTags++; run.rushRivals++; } else run.times.push(e.ms);
      return gained;
    }
    run.streak = 0;
    if (type === 'escape') { run.rivals++; if (e.rush) run.rushRivals++; return 0; }
    if (type === 'mate') {
      const lost = Math.min(run.score, POINTS.matePenalty);
      run.score -= lost; run.mateHits++;
      return -lost;
    }
    run.wasted++;
    return 0;
  }

  function median(list) {
    if (!list.length) return null;
    const a = list.slice().sort((x, y) => x - y), m = a.length >> 1;
    return Math.round(a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2);
  }

  const clamp = (n) => Math.max(0, Math.min(100, Math.round(n)));

  /* Three 0-100 ratings. They describe this run of this game, nothing more. */
  function report(run) {
    const ms = median(run.times);
    const wrong = run.mateHits + run.wasted;
    const reflex = ms === null ? 0 : clamp(100 - (ms - 280) / 5);
    const memory = clamp(run.rushRivals ? (run.rushTags / run.rushRivals) * 100 : 0);
    const control = run.tags ? clamp((run.tags / (run.tags + wrong * 2)) * 100) : 0;
    // Each rating is compared with a usual one, because catching every remembered window is
    // far more common than a perfect reflex. The biggest lead over usual names the title.
    const lead = (k, value) => (value - USUAL[k].mid) / USUAL[k].spread;
    const leads = [['anchor', lead('control', control)], ['entry', lead('reflex', reflex)], ['caller', lead('memory', memory)]];
    const role = !run.tags ? 'rookie' : leads.sort((a, b) => b[1] - a[1])[0][0];
    return { score: run.score, ms, reflex, memory, control, best: run.best, tags: run.tags, rivals: run.rivals, mateHits: run.mateHits, role };
  }

  const cleanName = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3);

  function cleanScores(raw) {
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((r) => r && Number.isFinite(r.score) && r.score >= 0 && r.score < 1e6)
      .map((r) => ({ name: cleanName(r.name) || '???', score: Math.round(r.score), ms: Number.isFinite(r.ms) ? Math.round(r.ms) : null, at: Number.isFinite(r.at) ? r.at : 0 }))
      .sort((a, b) => b.score - a.score || a.at - b.at)
      .slice(0, 100);
  }

  const addScore = (list, row) => cleanScores(cleanScores(list).concat([row]));
  const rankOf = (list, score) => cleanScores(list).filter((r) => r.score >= score).length + 1;

  /* The last player's score, as read back from storage: a whole number from 0 up, or null when missing or damaged. */
  const cleanLast = (raw) => (typeof raw === 'number' && Number.isFinite(raw) && raw >= 0 && raw < 1e6 ? Math.round(raw) : null);
  // The home screen names a score to chase only when there is one above 0.
  const hasTarget = (raw) => cleanLast(raw) > 0;
  // Beaten means strictly higher than the score from before this run. A tie is not a win, and with no score there is nobody to beat.
  const beats = (score, before) => { const b = cleanLast(before); return b !== null && score > b; };

  return { ROUNDS, POINTS, rng, plan, newRun, apply, multiplier, median, report, cleanName, cleanScores, addScore, rankOf, cleanLast, hasTarget, beats };
});
