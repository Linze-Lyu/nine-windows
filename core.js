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
    { intel: 3, showMs: 500, rushUp: 860, rushGap: 590, rivals: 8, mates: 2, feints: 2, up: 1040, gap: 800, mix: [], trios: 0, trioFrom: 0, run: 3, late: { up: 840, gap: 580 } },
    { intel: 4, showMs: 460, rushUp: 760, rushGap: 510, rivals: 9, mates: 5, feints: 4, up: 800, gap: 630, mix: [], trios: 2, trioFrom: 0.35, run: 2 },
    { intel: 5, showMs: 420, rushUp: 720, rushGap: 480, rivals: 13, mates: 7, feints: 7, up: 780, gap: 640, mix: ['mate', 'feint', 'mate', 'feint'], trios: 4, trioFrom: 0, run: 2 },
  ];
  // Two picks: one card after round 1 that lasts to the end, one after round 2 for the last round only.
  // Each pick offers one card of each type, matching the three ratings on the result screen.
  const CARDS = [
    [['xray', 'memory'], ['more', 'memory'], ['chain', 'reflex'], ['quick', 'reflex'], ['shield', 'control'], ['cover', 'control']],
    [['rewind', 'memory'], ['fever', 'memory'], ['turbo', 'reflex'], ['slow', 'reflex'], ['gamble', 'control'], ['comeback', 'control']],
  ].map((set) => set.map(([id, type]) => ({ id, type })));
  const PICK_MS = 10000;
  // The golden window: at most one a run, by chance. chance: per round, if none has shown yet.
  // What it gives is drawn when the round ends. Prizes from round 1 help in rounds 2 and 3, prizes from round 2 in round 3.
  const GATE = { chance: [0.35, 0.32, 0.28], up: 1100, prizes: [['two', 'all', 'max', 'auto'], ['all', 'max', 'auto'], ['bonus']], buffMs: 6000, autoCatches: 5, maxTo: 5, autoMs: 300 };
  // Round 4 opens only through a golden window in round 3: rivals and nothing else.
  const BONUS = { countMs: 3000, ms: 10000, gap: 380, up: 800, points: 150 };
  // Usual ratings, set from simulated players. Replace with real players' numbers once there are enough.
  const USUAL = { reflex: { mid: 50, spread: 17 }, memory: { mid: 75, spread: 16 }, control: { mid: 90, spread: 11 } };
  const POINTS = { tag: 100, speedMax: 100, rushFactor: 2, matePenalty: 150, streakStep: 5, maxMultiplier: 4,
    moreFactor: 3, chainStep: 3, quickMs: 500, quickBonus: 200, cover: 200, feverMs: 12000, turbo: 1.5, turboUp: 0.88, slow: 2, slowStep: 3, gamble: 2, gambleMates: 5, gambleRivals: -2, gambleGap: 560, gambleUp: 720 };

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
    // Rewind: once the last figure is gone, the remembered rivals come through again.
    let againAt = null;
    if (spec.again) {
      againAt = Math.round(Math.max.apply(null, events.map((e) => e.at + e.up)) + 150);
      t = againAt + 750;
      for (const win of intel) { put(t, win, 'rival', spec.rushUp, { rush: true, again: true }); t += spec.rushGap; }
    }
    if (spec.rivalUp) for (const e of events) if (e.kind === 'rival') e.up = Math.round(e.up * spec.rivalUp);
    events.sort((a, b) => a.at - b.at);
    const end = Math.max.apply(null, events.map((e) => e.at + e.up)) + 450;
    return { intel, showMs: spec.showMs, events, rushEnd: Math.round(rushEnd), againAt, end: Math.round(end) };
  }

  /* Round n (0 to 2) of a seeded run, with the cards picked so far. */
  function roundOf(seed, n, cards) {
    const has = (id) => (cards || []).includes(id), spec = Object.assign({}, ROUNDS[n]);
    if (has('more')) spec.intel++;
    if (has('rewind')) spec.again = true;
    if (has('gamble')) { spec.mates += POINTS.gambleMates; spec.rivals += POINTS.gambleRivals; spec.gap = POINTS.gambleGap; spec.up = POINTS.gambleUp; } // more to lose, in the same time
    if (has('turbo')) spec.rivalUp = POINTS.turboUp;
    return planRound(spec, rng(seed + n * 7919));
  }
  const plan = (seed, cards) => ROUNDS.map((_, n) => roundOf(seed, n, (cards || []).slice(0, n)));

  /* Which round of this run has the golden window: 0, 1, 2, or -1 for none. */
  function gateOf(seed) {
    const rand = rng(seed + 15485863);
    return GATE.chance.findIndex((c) => rand() < c);
  }
  const prizeOf = (seed, n) => GATE.prizes[n][Math.floor(rng(seed + 32452843 * (n + 1))() * GATE.prizes[n].length)];

  /* Put it into a planned round, in a gap after the double points: a free window, 3 figures at most, and away from the trios if possible. */
  function addGate(round, seed) {
    const rand = rng(seed + 49979687), up = GATE.up, last = (round.againAt === null ? round.end - 250 : round.againAt - 50) - up;
    const spots = (trios) => {
      const out = [];
      for (let at = round.rushEnd + 400; at < last; at += 40) {
        const near = round.events.filter((e) => e.at < at + up + 260 && e.at + e.up + 260 > at);
        const seen = near.filter((e) => e.at < at + up && e.at + e.up > at);
        if (!trios && seen.some((e) => e.trio)) continue;
        if ([at].concat(seen.map((e) => e.at)).some((t) => t >= at && seen.filter((e) => e.at <= t && e.at + e.up > t).length > 2)) continue;
        const free = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((w) => !near.some((e) => e.win === w));
        if (free.length) out.push([at, free]);
      }
      return out;
    };
    let list = spots(false); if (!list.length) list = spots(true);
    if (!list.length) return round;
    const [at, free] = list[Math.floor(rand() * list.length)];
    round.events.push({ at, win: free[Math.floor(rand() * free.length)], kind: 'gate', up, rush: false });
    round.events.sort((a, b) => a.at - b.at);
    return round;
  }

  function bonusRound(seed) {
    const rand = rng(seed + 67867967), until = Array(9).fill(0), events = [];
    for (let at = 100; at + BONUS.up <= BONUS.ms; at += BONUS.gap) {
      const free = until.map((u, w) => w).filter((w) => until[w] <= at), win = free[Math.floor(rand() * free.length)];
      until[win] = at + BONUS.up + 260;
      events.push({ at, win, kind: 'rival', up: BONUS.up, rush: false });
    }
    return { events, end: BONUS.ms };
  }

  /* Three cards to choose from, one of each type in a random order. stage: 0 after round 1, 1 after round 2.
     seen: ids to leave out, so somebody who plays again meets the other card of each type.
     count: 4 when the golden window gave two picks. */
  function offer(seed, stage, seen, count) {
    const rand = rng(seed + 104729 * (stage + 1));
    const three = shuffle(['memory', 'reflex', 'control'], rand).map((type) => {
      const both = CARDS[stage].filter((c) => c.type === type), fresh = both.filter((c) => !(seen || []).includes(c.id));
      const set = fresh.length ? fresh : both;
      return set[Math.floor(rand() * set.length)];
    });
    return count === 4 ? three.concat(shuffle(CARDS[stage].filter((c) => !three.includes(c)), rand)[0]) : three;
  }

  function newRun() {
    return { score: 0, streak: 0, best: 0, tags: 0, rivals: 0, rushTags: 0, rushRivals: 0, mateHits: 0, wasted: 0, times: [], cards: [], roundStart: 0, shield: false, slow: false, lost: 0, note: '', bonus: 0 };
  }
  /* Call as each round starts, with the cards picked so far. */
  function beginRound(run, n, cards) {
    run.cards = cards.slice(); run.roundStart = run.score; run.shield = run.cards.includes('shield');
  }

  const multiplier = (streak, cards) => Math.min(POINTS.maxMultiplier, 1 + Math.floor(streak / (cards && cards.includes('chain') ? POINTS.chainStep : POINTS.streakStep)));

  /* Apply one outcome. type: tag | escape | mate | empty | spared | let go | bonus. Returns the points gained or lost.
     run.note says when a card just did something the player should see. */
  function apply(run, type, info) {
    const e = info || {}, has = (id) => run.cards.includes(id);
    run.note = '';
    if (type === 'let go') return 0; // a teammate that had turned rival
    if (type === 'bonus') { run.bonus += BONUS.points; return BONUS.points; }
    if (type === 'spared') {
      const paid = has('cover') ? POINTS.cover : 0;
      run.score += paid;
      return paid;
    }
    if (type === 'tag') {
      if (run.lost) { run.streak = run.lost; run.lost = 0; run.note = 'comeback'; }
      const fast = Math.max(0, 1 - e.ms / e.up);
      const factor = (e.rush ? (has('more') ? POINTS.moreFactor : POINTS.rushFactor) : 1)
        * (has('turbo') ? POINTS.turbo : 1) * (has('gamble') ? POINTS.gamble : 1) * (e.fever ? 2 : 1) * (e.slow ? POINTS.slow : 1);
      const quick = has('quick') && e.ms <= POINTS.quickMs ? POINTS.quickBonus : 0;
      const gained = Math.round((POINTS.tag + POINTS.speedMax * fast) * (e.max ? GATE.maxTo : multiplier(run.streak, run.cards)) * factor / 10) * 10 + quick;
      run.score += gained;
      run.streak++;
      run.best = Math.max(run.best, run.streak);
      run.tags++; run.rivals++;
      if (e.rush) { run.rushTags++; run.rushRivals++; } else if (!e.auto) run.times.push(e.ms);
      if (has('slow') && run.streak % POINTS.slowStep === 0) run.slow = true;
      return gained;
    }
    if (type === 'escape') { run.rivals++; if (e.rush) run.rushRivals++; } else if (type === 'mate') run.mateHits++; else run.wasted++;
    if (run.shield) { run.shield = false; run.note = 'shield'; return 0; }
    if (has('comeback')) run.lost = Math.max(run.lost, run.streak);
    run.streak = 0;
    if (type !== 'mate') return 0;
    const lost = has('gamble') ? run.score - run.roundStart : Math.min(run.score, POINTS.matePenalty);
    run.score -= lost;
    return -lost;
  }

  /* Slow motion: how long rival i stays. Longer when one is due and there is room: its window stays free, never more than 3 figures, never past the end. */
  function stretch(run, events, i, end) {
    const e = events[i], up = e.up * POINTS.slow, until = e.at + up;
    if (!run.slow || until + 200 > end) return e.up;
    const near = events.filter((x) => x !== e && x.at < until + 260 && x.at + x.up > e.at);
    if (near.some((x) => x.win === e.win)) return e.up;
    const showing = (at) => near.filter((x) => x.at <= at && x.at + x.up > at).length;
    if ([e.at].concat(near.map((x) => x.at)).some((at) => at >= e.at && at < until && showing(at) > 2)) return e.up;
    run.slow = false;
    return (e.up = up);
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
    const role = run.tags < run.rivals / 4 || !run.tags ? 'rookie' : leads.sort((a, b) => b[1] - a[1])[0][0];
    return { score: run.score, bonus: run.bonus, ms, reflex, memory, control, best: run.best, tags: run.tags, rivals: run.rivals, mateHits: run.mateHits, role, leads: Object.fromEntries(leads) };
  }

  const cleanName = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3);

  function cleanScores(raw) {
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((r) => r && Number.isFinite(r.score) && r.score >= 0 && r.score < 1e6)
      .map((r) => ({ name: cleanName(r.name) || '???', score: Math.round(r.score), ms: Number.isFinite(r.ms) ? Math.round(r.ms) : null, at: Number.isFinite(r.at) ? r.at : 0,
        cards: (Array.isArray(r.cards) ? r.cards : []).filter((id) => CARDS.flat().some((c) => c.id === id)).slice(0, 3),
        bonus: Number.isFinite(r.bonus) && r.bonus > 0 && r.bonus < 1e5 ? Math.round(r.bonus) : 0, gate: GATE.prizes.flat().includes(r.gate) ? r.gate : '' }))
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

  return { ROUNDS, POINTS, CARDS, PICK_MS, GATE, BONUS, rng, gateOf, prizeOf, addGate, bonusRound, plan, roundOf, offer, newRun, beginRound, apply, stretch, multiplier, median, report, cleanName, cleanScores, addScore, rankOf, cleanLast, hasTarget, beats };
});
