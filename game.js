/* Nine Windows: screen, input, sound and booth behaviour. Rules live in core.js. */
(function () {
  const C = self.NineCore, $ = (id) => document.getElementById(id), body = document.body;

  // Rival: red, sharp corners. Teammate: blue, round, white hair, headset. Shape tells them apart without colour.
  // Three looks each, chosen at random, and a second face that answers a tap.
  const art = (body) => '<svg viewBox="0 0 100 94" aria-hidden="true">' + body + '</svg>';
  const SUIT = '<path d="M8 94 18 72h64l10 22z" fill="#a81d14"/>', TORSO = '<path d="M12 94c0-18 14-24 38-24s38 6 38 24z" fill="#1f5fe0"/><circle cx="50" cy="50" r="27" fill="#ffd9b8"/>', EARS = '<path d="M21 52v8M79 45v15" stroke="#58bdf2" stroke-width="9" stroke-linecap="round"/>';
  const LOOKS = {
    rival: [
      SUIT + '<path d="M12 4 32 26h36L88 4l-4 44-14 28H30L16 48z" fill="#f0392b"/>',
      SUIT + '<path d="M50 6 88 40 76 76H24L12 40z" fill="#a81d14"/><path d="M50 22 78 44 70 76H30L22 44z" fill="#f0392b"/>',
      SUIT + '<path d="M50 0 58 20 76 8 74 28 92 30 80 44 72 76H28L20 44 8 30 26 28 24 8 42 20z" fill="#f0392b"/>',
    ],
    mate: [
      TORSO + '<path d="M20 40a13 13 0 0 1 9-21 18 18 0 0 1 34-6 15 15 0 0 1 17 27c-9 3-16-4-30-4s-21 8-30 4z" fill="#fff"/>' + EARS,
      '<circle cx="50" cy="12" r="12" fill="#fff"/>' + TORSO + '<path d="M22 46c0-20 12-28 28-28s28 8 28 28c-8-2-12-8-16-12-10 6-28 6-40 12z" fill="#fff"/>' + EARS,
      TORSO + '<path d="M22 40c0-16 12-24 28-24s28 8 28 24z" fill="#fff"/><path d="M50 32h42v9H50z" fill="#cfe8fb"/>' + EARS,
    ],
  };
  const FACES = {
    rival: ['<path d="M24 40l21 8-3 9-15-4zM76 40l-21 8 3 9 15-4z" fill="#fff"/><path d="M36 68l7-5 7 5 7-5 7 5" fill="none" stroke="#fff" stroke-width="4"/>',
      '<path d="M27 40l14 14M41 40l-14 14M59 40l14 14M73 40l-14 14" stroke="#fff" stroke-width="6" stroke-linecap="round"/><ellipse cx="50" cy="67" rx="8" ry="6" fill="#fff"/>'],
    mate: ['<circle cx="40" cy="52" r="3.6" fill="#0c2c57"/><circle cx="60" cy="52" r="3.6" fill="#0c2c57"/><path d="M40 62q10 8 20 0" fill="none" stroke="#0c2c57" stroke-width="4" stroke-linecap="round"/>',
      '<circle cx="39" cy="50" r="7" fill="#fff"/><circle cx="61" cy="50" r="7" fill="#fff"/><circle cx="39" cy="50" r="2.6" fill="#0c2c57"/><circle cx="61" cy="50" r="2.6" fill="#0c2c57"/><ellipse cx="50" cy="66" rx="5" ry="7" fill="#0c2c57"/><path d="M76 30q7 9 0 13q-7-4 0-13" fill="#58bdf2"/>'],
  };
  const figure = (kind, look, hit) => art(LOOKS[kind][look] + FACES[kind][hit ? 1 : 0]);
  const ART = { rival: figure('rival', 0), mate: figure('mate', 0) };
  // Cards: one picture each, drawn in currentColor so it works on every card colour.
  const svg = (body) => '<svg viewBox="0 0 100 100" aria-hidden="true" fill="currentColor">' + body + '</svg>';
  const big = (s) => svg('<text x="50" y="69" text-anchor="middle" font-family="Bungee,Arial Black,sans-serif" font-size="' + (s.length > 3 ? 36 : 54) + '">' + s + '</text>');
  const line = (d, w) => '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + (w || 10) + '" stroke-linecap="round" stroke-linejoin="round"/>';
  const ICON = {
    xray: svg(line('M6 50Q50 4 94 50Q50 96 6 50Z', 9) + '<circle cx="50" cy="50" r="17"/>'),
    more: big('×3'),
    chain: svg('<path d="M8 90V66h22v24zM39 90V44h22v46zM70 90V22h22v68z"/>'),
    quick: svg('<path d="M60 4 16 56h28L36 96l48-56H54z"/>'),
    shield: svg('<path d="M50 4 90 18v30c0 24-16 40-40 48C26 88 10 72 10 48V18z"/>'),
    cover: svg('<path d="M12 96c0-20 14-30 38-30s38 10 38 30z"/><circle cx="50" cy="38" r="24"/>' + line('M20 44V36a30 30 0 0 1 60 0v8', 8) + '<path d="M12 36h14v22H12zM74 36h14v22H74z"/>'),
    rewind: svg('<path d="M50 16v68L6 50zM94 16v68L50 50z"/>'),
    fever: svg('<path d="M50 4l13 29 32 4-24 21 7 32-28-17-28 17 7-32L5 37l32-4z"/>'),
    turbo: big('×1.5'),
    slow: svg('<path d="M18 4h64v12c0 18-14 24-22 34 8 10 22 16 22 34v12H18V84c0-18 14-24 22-34-8-10-22-16-22-34z"/>'),
    gamble: big('×2'),
    comeback: svg(line('M28 34H62a22 22 0 0 1 0 46H30', 13) + '<path d="M36 8v52L6 34z"/>'),
  };
  const SPARK = '50% 0,60% 40%,100% 50%,60% 60%,50% 100%,40% 60%,0 50%,40% 40%';
  Object.assign(ICON, {
    two: svg('<path d="M8 26h38v56H8zM54 26h38v56H54z"/><path d="M20 54l6 7 10-14M66 54l6 7 10-14" fill="none" stroke="#ffd02e" stroke-width="6"/>'),
    all: ART.rival, max: big('×5'), auto: svg('<path d="M44 2h12v18H44zM44 80h12v18H44zM2 44h18v12H2zM80 44h18v12H80z"/><circle cx="50" cy="50" r="27" fill="none" stroke="currentColor" stroke-width="9"/><circle cx="50" cy="50" r="9"/>'),
    bonus: big('4'), gold: svg('<path d="M50 4 61 39 96 50 61 61 50 96 39 61 4 50 39 39z"/>'),
  });
  // The golden window: shutters open on light, with three sparks.
  ART.gold = '<span class="glow-in">' + [[22, 20, 20], [62, 34, 14], [36, 62, 16]].map(([x, y, s]) => '<i style="left:' + x + '%;top:' + y + '%;width:' + s + '%;height:' + s + '%;clip-path:polygon(' + SPARK + ')"></i>').join('') + '</span>';
  const TYPE = Object.fromEntries(C.CARDS.flat().map((c) => [c.id, c.type]));
  const chip = (id) => { const e = document.createElement('i'); e.className = 'chip ' + TYPE[id]; e.innerHTML = ICON[id]; e.title = T.cards[id][0]; return e; };

  document.querySelectorAll('[data-pic]').forEach((e) => { e.innerHTML = ART[e.dataset.pic]; });

  /* Storage: this computer only. Private windows may refuse it, so memory is the fallback. */
  const KEY = 'nine-windows-v1', mem = {};
  const load = (k) => { try { return JSON.parse(localStorage.getItem(KEY + k)); } catch (e) { return mem[k]; } };
  const store = (k, v) => { mem[k] = v; try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch (e) { /* kept in memory */ } };
  let scores = C.cleanScores(load('scores-cards'));
  // The last finished run's total, for the next player to chase. Saved or not, it counts; a run left early does not.
  let lastScore = C.cleanLast(load('last-cards'));
  const cfg = Object.assign({ lang: 'en', sound: true, event: '' }, load('cfg'));
  if (!self.NineText[cfg.lang]) cfg.lang = 'en';
  let T = self.NineText[cfg.lang];

  /* Sound: made in the browser, no files. */
  let audio = null, out = null, hiss = null;
  function tone(freq, len, type, vol, slide, wait = 0) {
    if (!cfg.sound || !audio) return;
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + wait;
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g).connect(out); o.start(t); o.stop(t + len);
  }
  // A slap: white noise through a filter, fading out fast.
  function noise(len, vol, freq, q, type) {
    if (!cfg.sound || !audio) return;
    const s = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain(), t = audio.currentTime;
    s.buffer = hiss; f.type = type || 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueCurveAtTime([1, .67, .42, .24, .125, .05, .016, .002, 0].map((x) => x * vol), t, len);
    s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + len);
  }
  function wake() {
    try {
      if (!audio) {
        audio = new AudioContext();
        out = audio.createDynamicsCompressor(); out.threshold.value = -8; out.ratio.value = 12; out.attack.value = .002; out.release.value = .08; out.connect(audio.destination); // fast taps overlap: keep them from crackling
        hiss = audio.createBuffer(1, audio.sampleRate * .25, audio.sampleRate);
        const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      audio.resume();
    } catch (e) { audio = null; }
  }
  const CLIMB = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]; // the catch note goes up with every catch in a row
  const SFX = {
    show: (i) => tone(330 * Math.pow(1.122, i * 2), .2, 'triangle', .25),
    tag: (k) => { noise(.09, 1.1, 1900, .7); noise(.04, .5, 5200, .8); tone(190, .11, 'sine', .6, 70); tone(440 * Math.pow(2, CLIMB[Math.max(0, Math.min(k, 10))] / 12), .14, 'triangle', .22, 0, .015); },
    bad: () => { noise(.2, .9, 260, .8, 'lowpass'); tone(130, .3, 'sine', .6, 45); tone(311, .22, 'triangle', .14, 196, .06); },
    empty: () => noise(.05, .35, 700, 1),
    pick: () => { tone(587, .12, 'triangle', .25); setTimeout(() => tone(880, .25, 'triangle', .25), 90); },
    gold: () => [784, 988, 1175].forEach((f, i) => setTimeout(() => tone(f, .14, 'triangle', .22), i * 60)),
    won: () => [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => tone(f, .22, 'square', .08), i * 70)),
    load: (n) => tone(262 * Math.pow(1.095, n), .16, 'triangle', .2),
    slam: (n) => { tone(150 + n * 25, .28, 'square', .16, 45); tone(90, .3, 'sine', .4, 40); },
    tick: () => tone(880, .05, 'square', .05),
    round: () => tone(392, .35, 'triangle', .25, 784),
    end: () => [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, .35, 'triangle', .22), i * 110)),
  };

  /* Windows */
  const grid = $('grid');
  const wins = Array.from({ length: 9 }, (_, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'win'; b.tabIndex = -1;
    b.innerHTML = '<span class="n"></span><span class="who"></span>';
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); press(i, e.timeStamp); });
    grid.append(b);
    return b;
  });
  const shown = [], shut = [], tapped = []; // per window: the figure in it, the timer that closes it, when it was last hit
  function show(i, kind, n) {
    const w = wins[i], look = Math.floor(Math.random() * 3); // only looks: never the seeded generator
    clearTimeout(shut[i]); shown[i] = LOOKS[kind] ? { kind, look } : null;
    w.classList.remove('hit', 'bad', 'feint', 'glow', 'slow', 'gate');
    w.querySelector('.who').innerHTML = shown[i] ? figure(kind, look) : ART[kind] || '';
    w.querySelector('.n').textContent = n || '';
    void w.offsetWidth;
    w.classList.add('open');
  }
  const hide = (i) => wins[i].classList.remove('open', 'feint', 'slow', 'gate');
  const closeAll = () => wins.forEach((w, i) => { clearTimeout(shut[i]); w.className = 'win'; });
  // A tap that counted: the figure keeps its look and changes its face.
  function react(i, mark) {
    const f = shown[i]; wins[i].classList.add(mark); tapped[i] = performance.now();
    if (f) wins[i].querySelector('.who').innerHTML = figure(f.kind, f.look, true);
  }
  function pop(i, text, neg) {
    const p = document.createElement('span');
    p.className = 'pop' + (neg ? ' neg' : ''); p.textContent = text;
    wins[i].append(p); const room = wins[i].clientWidth * .84 / p.offsetWidth; if (room < 1) p.style.fontSize = parseFloat(getComputedStyle(p).fontSize) * room + 'px'; // long words must fit the window
    setTimeout(() => p.remove(), 600);
  }

  /* One clock drives a run. It stops while the tab is hidden, so nobody loses points to a pop-up. */
  let G = null, last = 0, view = 'home';
  // again: started with Play again, so the same person is playing. before: the last score as it was before this run.
  // trial: { round, cards } jumps straight to one round with those cards, for trying things out. It leaves the scoreboard alone.
  function start(seed, again, trial) {
    wake(); clearTimeout(idle.t); closeAll();
    // Play again shows the cards the last run did not. The run after that is random again, or the same two sets would just take turns.
    const seen = again && G && !G.seen ? G.offered : null;
    G = { seen, offered: [], trial, seed: seed === undefined ? (Math.random() * 2 ** 32) >>> 0 : seed, plan: [], cards: [], run: C.newRun(), round: -1, phase: 'intro', t: 0, live: [], next: 0, shown: -1, again: !!again, before: lastScore };
    // gate: the round with a golden window this run, -1 for none. won: the round whose golden window was tapped. prize: what it gave.
    Object.assign(G, { gate: C.gateOf(G.seed), won: -1, prize: '' });
    if (trial) { G.round = (trial.round || 0) - 1; G.cards = (trial.cards || []).slice(); if (trial.gate !== undefined) G.gate = trial.gate; }
    setView('play'); hud(); nextRound();
    last = performance.now();
  }
  function nextRound() {
    G.round++;
    if (G.round >= C.ROUNDS.length) return finish();
    G.plan[G.round] = C.roundOf(G.seed, G.round, G.cards);
    if (G.gate === G.round) C.addGate(G.plan[G.round], G.seed);
    const mine = G.won >= 0 && G.won < G.round ? G.prize : '';
    G.buff = { id: C.GATE.prizes[1].includes(mine) ? mine : '', until: 0, left: mine === 'auto' ? C.GATE.autoCatches : 0 }; C.beginRound(G.run, G.round, G.cards);
    Object.assign(G, { phase: 'intro', t: 0, live: [], next: 0, shown: -1, fever: 0, again2: false }); $('cards').hidden = true; hud();
    closeAll(); sign(T.round(G.round + 1)); SFX.round();
    [...$('dots').children].forEach((d, i) => d.classList.toggle('on', i <= G.round));
    $('time').style.transform = 'scaleX(0)';
  }
  /* After a round whose golden window was tapped: the prizes spin and one stays. */
  const REVEAL = { spin: 1300, all: 3000, bonus: 2000 };
  function openReveal() {
    G.prize = (G.trial && G.trial.prize) || C.prizeOf(G.seed, G.round);
    Object.assign(G, { phase: 'reveal', t: 0, live: [], face: '' });
    closeAll(); sign(T.goldOpen); $('reveal').hidden = false; $('time').style.transform = 'scaleX(0)'; spin();
  }
  function spin() {
    const pool = C.GATE.prizes[G.round], done = G.t >= REVEAL.spin || pool.length === 1;
    const id = done ? G.prize : pool[Math.floor(G.t / 110) % pool.length], face = id + done;
    if (face === G.face) return;
    G.face = face; if (done) SFX.won(); else SFX.tick();
    $('reveal').classList.toggle('done', done);
    $('reveal').innerHTML = '<span>' + ICON[id] + '</span><b></b><small></small>';
    $('reveal').querySelector('b').textContent = T.prizes[id][0];
    $('reveal').querySelector('small').textContent = done ? T.prizes[id][1] : '';
    if (done) hud();
  }
  const afterRound = () => {
    $('reveal').hidden = true;
    if (G.round < C.ROUNDS.length - 1) openPick(); else if (G.prize === 'bonus') openBonus(); else nextRound();
  };
  /* Round 4: three, two, one in the middle windows while the building fills up with gold, slowly and then fast,
     full as the one lands. Then ten seconds of rivals. Fixed points, kept apart from the score. */
  function openBonus() {
    Object.assign(G, { phase: 'count', t: 0, live: [], next: 0, face: 0, step: -1, bonus: C.bonusRound(G.seed) });
    closeAll(); sign('0%'); $('tower').style.setProperty('--load', '0%'); body.classList.add('loading'); $('count').className = 'count'; $('count').replaceChildren(); $('count').hidden = false; $('bonus').hidden = false; hud();
  }
  function count() {
    const beat = C.BONUS.countMs / 3, n = Math.floor(G.t / beat), share = Math.min(1, Math.pow(G.t / (beat * 2), 2.4));
    for (; G.face <= n; G.face++) {
      const b = document.createElement('b'); b.textContent = 3 - G.face; $('count').append(b);
      show(3 + G.face, ''); SFX.slam(G.face);
    }
    if (share < 1) {
      $('tower').style.setProperty('--load', share * 100 + '%'); $('sign').textContent = Math.floor(share * 100) + '%';
      const step = Math.floor(share * 10); if (step !== G.step) { G.step = step; SFX.load(step); }
    } else if (!body.classList.contains('gold')) { body.classList.remove('loading'); body.classList.add('gold'); sign(T.tapAll); }
  }

  /* Between rounds: three tall cards open where the windows were. The middle one is taken when time runs out. */
  function openPick() {
    Object.assign(G, { phase: 'pick', t: 0, live: [], need: G.round === 0 && G.prize === 'two' ? 2 : 1, chosen: [], offer: C.offer(G.seed, G.round, G.seen, G.round === 0 && G.prize === 'two' ? 4 : 3) }); G.offered.push(...G.offer.map((c) => c.id));
    closeAll(); sign(G.need === 2 ? T.pickTwo : T.pick); SFX.round(); drawCards(); $('cards').classList.toggle('four', G.offer.length === 4); $('cards').hidden = false;
  }
  function drawCards() {
    $('cards').replaceChildren(...G.offer.map((c, i) => {
      const b = document.createElement('button'), [name, does] = T.cards[c.id];
      b.type = 'button'; b.className = 'card ' + c.type; b.innerHTML = '<span class="art">' + ICON[c.id] + '</span><b></b><small></small>';
      b.querySelector('b').textContent = name; b.querySelector('small').textContent = does;
      if (G.chosen.includes(i)) b.classList.add('taken');
      b.onpointerdown = (e) => { e.preventDefault(); choose(i); }; b.onclick = (e) => { if (!e.detail) choose(i); }; // detail 0: keyboard or screen reader. A pointer has chosen on press.
      return b;
    }));
  }
  function choose(i, timeUp) {
    // Someone still tapping from the last round must not take a card by accident.
    if (!G || G.phase !== 'pick' || (!timeUp && G.t < 600) || G.chosen.includes(i)) return;
    G.chosen.push(i); G.cards.push(G.offer[i].id); SFX.pick(); hud();
    $('cards').children[i].classList.add('taken');
    if (G.chosen.length < G.need) { sign(T.pickOne); return; }
    G.phase = 'picked'; G.t = 0;
    [...$('cards').children].forEach((b, k) => { b.classList.remove('next'); if (!G.chosen.includes(k)) b.classList.add('shut'); });
    sign(G.chosen.map((k) => T.cards[G.offer[k].id][0]).join(' + ')); $('time').style.transform = 'scaleX(0)';
  }
  function frame(now) {
    requestAnimationFrame(frame);
    const real = now - last; last = now;
    if (!G || G.phase === 'done') return;
    // The round clock skips time while hidden and caps long frames. Figures age by the real clock,
    // so push their start forward by the skipped time, or they would all time out at once.
    const dt = document.hidden ? 0 : Math.min(real, 100);
    G.live.forEach((e) => { e.seen += real - dt; });
    if (document.hidden) return;
    G.t += dt;
    const R = G.plan[G.round];
    if (G.phase === 'pick') {
      $('time').style.transform = 'scaleX(' + Math.max(0, 1 - G.t / C.PICK_MS) + ')';
      const auto = [1, 0].filter((k) => !G.chosen.includes(k)).slice(0, G.need - G.chosen.length); // taken when time runs out
      if (G.t >= C.PICK_MS) auto.forEach((k) => choose(k, true));
      else if (G.t > C.PICK_MS - 3000) [...$('cards').children].forEach((b, k) => b.classList.toggle('next', auto.includes(k)));
    } else if (G.phase === 'reveal') {
      if (G.t >= (G.prize === 'bonus' ? REVEAL.bonus : REVEAL.all)) afterRound(); else spin();
    } else if (G.phase === 'count') {
      if (G.t < C.BONUS.countMs) count();
      else { closeAll(); $('count').classList.add('blast'); setTimeout(() => { $('count').hidden = true; }, 350); sign(T.bonus); G.phase = 'bonus'; G.t = 0; SFX.won(); }
    } else if (G.phase === 'bonus') {
      const b = G.bonus.events;
      while (G.next < b.length && b[G.next].at <= G.t) { const e = Object.assign({ seen: now }, b[G.next++]); show(e.win, 'rival'); G.live.push(e); }
      G.live = G.live.filter((e) => { if (now - e.seen < e.up) return true; hide(e.win); return false; });
      $('time').style.transform = 'scaleX(' + Math.max(0, 1 - G.t / G.bonus.end) + ')';
      if (G.t >= G.bonus.end) finish();
    } else if (G.phase === 'picked') {
      if (G.t > 800) nextRound();
    } else if (G.phase === 'intro') {
      if (G.t > 1000) { G.phase = 'watch'; G.t = 0; sign(T.watch, 'long'); }
    } else if (G.phase === 'watch') {
      const step = Math.min(R.intel.length, Math.floor((G.t - 250) / R.showMs));
      if (step !== G.shown) {
        if (G.shown >= 0) hide(R.intel[G.shown]);
        if (step < R.intel.length && step >= 0) { show(R.intel[step], 'rival', step + 1); SFX.show(step); }
        G.shown = step;
      }
      if (step >= R.intel.length && G.t > 250 + R.intel.length * R.showMs + 500) { closeAll(); G.phase = 'hold'; G.t = 0; G.double = true; G.rushEnd = R.rushEnd; G.caught = 0; G.holdSign = 0; $('sign').style.setProperty('--n', R.intel.length); meter(rushWord()); }
    } else if (G.phase === 'hold') {
      // Wait for the last double-points rival to leave too: it can show up a frame late.
      if (G.double && G.t >= Math.max(G.rushEnd, G.holdSign) && !G.live.some((e) => e.rush)) {
        G.double = false; G.now = '';
        if (G.buff.id && !G.again2) { G.buff.until = G.t + C.GATE.buffMs; G.buff.on = true; SFX.won(); }
      }
      if (!G.double) status();
      if (R.againAt !== null && !G.again2 && G.t >= R.againAt) { G.again2 = G.double = true; G.rushEnd = R.end - 450; G.caught = G.holdSign = 0; meter(T.rewind); }
      if (G.run.cards.includes('xray')) R.events.forEach((e, i) => { if (e.rush && i >= G.next && e.at - 260 <= G.t) wins[e.win].classList.add('glow'); });
      while (G.next < R.events.length && R.events[G.next].at <= G.t) {
        const p = R.events[G.next], usual = p.up;
        if (p.kind === 'rival' && !p.rush) C.stretch(G.run, R.events, G.next, R.end);
        G.next++;
        const e = Object.assign({ seen: now, slow: p.up > usual }, p);
        if (e.kind === 'mate' && G.buff.on && G.buff.id === 'all') Object.assign(e, { kind: 'rival', turned: true });
        if (e.kind === 'rival' && !e.rush && G.buff.on && G.buff.left > 0) { e.auto = true; G.buff.left--; }
        if (e.kind === 'gate') { show(e.win, 'gold'); wins[e.win].classList.add('gate'); SFX.gold(); }
        else if (e.kind === 'feint') { clearTimeout(shut[e.win]); wins[e.win].classList.remove('open', 'hit', 'bad', 'slow'); wins[e.win].classList.add('feint'); } else show(e.win, e.kind);
        if (e.slow) wins[e.win].classList.add('slow');
        G.live.push(e);
      }
      for (const e of G.live.filter((x) => x.auto && now - x.seen >= C.GATE.autoMs)) { G.live.splice(G.live.indexOf(e), 1); caught(e.win, e, C.GATE.autoMs); hud(); settle(e.win, REACT); }
      G.live = G.live.filter((e) => {
        if (now - e.seen < e.up) return true;
        hide(e.win);
        if (e.turned) C.apply(G.run, 'let go');
        else if (e.kind === 'rival') { C.apply(G.run, 'escape', e); if (G.run.note) pop(e.win, T.notes[G.run.note]); hud(); }
        else if (e.kind === 'mate') { const paid = C.apply(G.run, 'spared', e); if (paid) { pop(e.win, '+' + paid); hud(); } }
        return false;
      });
      $('time').style.transform = 'scaleX(' + Math.max(0, 1 - G.t / R.end) + ')';
      if (G.t >= R.end) { if (G.won === G.round) openReveal(); else afterRound(); }
    }
  }

  /* The sign outside the double points: a running prize first, then a card's double time, then the plain order. */
  function status() {
    const b = G.buff, timed = b.id !== 'auto';
    if (b.on && (timed ? G.t >= b.until : !b.left)) b.on = false;
    const [key, text, share, n] = b.on ? ['buff', T.prizes[b.id][0], timed ? (b.until - G.t) / C.GATE.buffMs : b.left / C.GATE.autoCatches, timed ? 1 : C.GATE.autoCatches]
      : G.t < G.fever ? ['fever', T.fever, (G.fever - G.t) / C.POINTS.feverMs, 1] : ['', T.hold, 0, 0];
    if (key !== G.now || !key && $('sign').textContent !== text) { G.now = key; if (key) { $('sign').style.setProperty('--n', n); meter(text, share); } else sign(text); }
    if (key) $('sign').style.setProperty('--fill', share * 100 + '%');
  }
  function press(i, stamp) {
    if (G && G.phase === 'bonus') {
      const k = G.live.findIndex((e) => e.win === i);
      if (k < 0) return;
      G.live.splice(k, 1); pop(i, '+' + C.apply(G.run, 'bonus')); react(i, 'hit'); SFX.tag(G.run.bonus / C.BONUS.points - 1); hud(); settle(i, REACT);
      return;
    }
    if (!G || G.phase !== 'hold') return;
    // Pointer time stamps share performance.now()'s clock and are taken before our code runs, so taps are timed fairly.
    const now = performance.now(), at = stamp > 0 && stamp <= now ? stamp : now;
    const k = G.live.findIndex((e) => e.win === i && e.kind !== 'feint');
    if (k < 0) {
      if (now - tapped[i] < 200) return; // second tap of a double tap
      C.apply(G.run, 'empty'); SFX.empty(); if (G.run.note) pop(i, T.notes[G.run.note]); hud(); return;
    }
    const e = G.live.splice(k, 1)[0];
    if (e.kind === 'gate') { G.won = G.round; hide(i); wins[i].classList.add('hit'); tapped[i] = now; pop(i, T.gold); SFX.won(); hud(); settle(i); return; }
    if (e.kind === 'mate') {
      const p = C.apply(G.run, 'mate', e);
      if (G.run.note) { pop(i, T.notes[G.run.note]); SFX.empty(); } else { react(i, 'bad'); pop(i, p || '0', true); SFX.bad(); }
    } else caught(i, e, Math.max(0, at - e.seen));
    hud(); settle(i, wins[i].matches('.hit,.bad') ? REACT : 200);
  }
  const REACT = 340; // ms a window stays open after a hit, long enough to read the face. Scoring does not wait for it.
  function settle(i, ms = 200) { clearTimeout(shut[i]); shut[i] = setTimeout(() => { if (!G || !G.live.some((x) => x.win === i)) wins[i].className = 'win'; }, ms); }
  function caught(i, e, ms) {
      const max = !e.rush && G.buff.on && G.buff.id === 'max', m = C.multiplier(G.run.streak, G.cards), fever = !e.rush && G.t < G.fever;
      const p = C.apply(G.run, 'tag', { ms, up: e.up, rush: e.rush, slow: e.slow, fever, max, auto: e.auto });
      const times = e.rush ? (G.run.cards.includes('more') ? C.POINTS.moreFactor : C.POINTS.rushFactor) : (fever ? 2 : 1) * (e.slow ? C.POINTS.slow : 1);
      if (e.rush) {
        const n = G.plan[G.round].intel.length;
        if (++G.caught === n) {
          G.holdSign = G.t + 700; // leave the full bar up long enough to be seen
          if (G.run.cards.includes('fever')) G.fever = G.holdSign + C.POINTS.feverMs;
        }
        meter(G.caught === n ? T.full : G.again2 ? T.rewind : rushWord(), G.caught / n);
      }
      react(i, 'hit'); pop(i, (G.run.note ? T.notes[G.run.note] + '\n' : times > 1 ? '×' + times + '\n' : '') + '+' + p); SFX.tag(G.run.streak - 1);
  }

  /* The double-points sign is a bar: every remembered rival caught fills an equal share. */
  const meter = (s, share) => {
    sign(s, 'double' + (share === 1 ? ' full' : ''));
    $('sign').dataset.text = s; $('sign').style.setProperty('--fill', (share || 0) * 100 + '%');
  };
  const rushWord = () => (G.run.cards.includes('more') ? T.triple : T.double);
  const sign = (s, look) => { $('sign').textContent = s; $('sign').className = 'sign ' + (look || ''); };
  function hud() {
    const m = C.multiplier(G.run.streak, G.cards);
    $('score').textContent = G.run.score; $('streak').textContent = G.run.streak;
    const top = G.phase === 'hold' && G.buff.on && G.buff.id === 'max' ? C.GATE.maxTo : m;
    $('mult').textContent = '×' + top; $('mult').classList.toggle('hot', top > 1); $('bonus').textContent = '+' + G.run.bonus.toLocaleString('en-US');
    const held = G.cards.length + (G.won >= 0 ? 1 : 0) + G.prize; if (G.held !== held) { G.held = held; $('picked').replaceChildren(...build()); }
    const s = G.cards.indexOf('shield'); if (s >= 0) $('picked').children[s].classList.toggle('used', G.phase === 'hold' && !G.run.shield);
  }

  // The cards of this run, then the golden window with what it gave.
  const label = (icon, text) => { const li = document.createElement('li'); li.append(icon, text); return li; };
  const goldChip = (id) => { const e = document.createElement('i'); e.className = 'chip golden'; e.innerHTML = ICON.gold; e.title = id ? T.prizes[id][0] : T.gold; return e; };
  const build = () => G.cards.map((id) => label(chip(id), T.cards[id][0])).concat(G.won >= 0 ? [label(goldChip(G.prize), G.prize ? T.prizes[G.prize][0] : T.gold)] : []);

  function finish() {
    G.phase = 'done'; G.report = C.report(G.run); G.saved = null;
    G.beat = C.beats(G.report.score, G.before) ? (G.again ? 'beatMine' : 'beatLast') : '';
    if (G.trial) G.beat = ''; else lastScore = G.report.score; store('last-cards', lastScore); drawLast();
    closeAll(); leaveBonus(); sign(T.yours); SFX.end();
    $('name').value = ''; $('saveRow').hidden = !!(G.trial && !G.trial.keep); $('save').disabled = false;
    setView('result'); drawResult(); idle(25);
  }
  const leaveBonus = () => { body.classList.remove('gold', 'loading'); $('count').hidden = $('bonus').hidden = $('reveal').hidden = true; };
  function drawResult() {
    const r = G.report, role = T.roles[r.role];
    $('role').textContent = role[0]; $('roleNote').textContent = role[1];
    $('idcard').className = 'idcard only-result ' + r.role;
    $('emblem').innerHTML = { caller: ICON.xray, entry: ICON.quick, anchor: ICON.shield, rookie: ART.rival }[r.role];
    $('final').textContent = r.score; $('build').replaceChildren(...build());
    $('extra').hidden = $('extraNote').hidden = !r.bonus; $('extra').textContent = '+' + r.bonus; $('extraNote').textContent = T.extra;
    $('beat').hidden = !G.beat; $('beat').textContent = G.beat ? T[G.beat] : '';
    $('rank').textContent = T.rank(G.saved && scores.findIndex((s) => s.at === G.saved) + 1 || C.rankOf(scores, r.score)); // a full list may have dropped a low score
    $('meters').innerHTML = [['memory'], ['reflex', T.ms(r.ms)], ['control']].map(([k, note]) =>
      '<div><dt>' + T[k] + '</dt><i style="--v:' + r[k] + '%"></i><dd>' + r[k] + '</dd>' + (note ? '<small>' + note + '</small>' : '') + '</div>').join('');
    $('save').textContent = G.saved ? T.saved : T.save;
  }
  function save() {
    if (!G || !G.report || G.saved || (G.trial && !G.trial.keep)) return;
    const at = Date.now();
    scores = C.addScore(load('scores-cards'), { name: $('name').value || 'AAA', score: G.report.score, ms: G.report.ms, at, cards: G.cards, bonus: G.report.bonus, gate: G.prize });
    store('scores-cards', scores); G.saved = at; $('save').disabled = true;
    drawResult(); drawBoard(); idle(12);
  }

  /* Result screens clear themselves for the next person in the queue. Any touch keeps them open longer. */
  function idle(sec) {
    clearTimeout(idle.t); idle.left = sec;
    (function tick() {
      if (view !== 'result') return;
      $('reset').textContent = idle.left <= 10 ? T.reset(idle.left) : '';
      if (idle.left-- <= 0) return home();
      idle.t = setTimeout(tick, 1000);
    })();
  }
  function home() { G = null; clearTimeout(idle.t); closeAll(); leaveBonus(); $('cards').hidden = true; sign(T.ready); setView('home'); $('time').style.transform = 'scaleX(0)'; }
  function drawLast() {
    $('last').hidden = !C.hasTarget(lastScore);
    $('last').textContent = C.hasTarget(lastScore) ? T.last(lastScore.toLocaleString('en-US')) : '';
  }
  function setView(v) { view = v; body.dataset.view = v; drawBoard(); }

  function drawBoard() {
    const big = view === 'board', list = $('list');
    list.textContent = '';
    scores.slice(0, big ? 10 : 8).forEach((s, i) => {
      const li = document.createElement('li');
      [['span', i + 1], ['b', s.name], ['span', s.score.toLocaleString('en-US')]].forEach(([tag, v]) => { const e = document.createElement(tag); e.textContent = v; li.append(e); });
      const used = document.createElement('em'); used.append(...s.cards.map(chip)); if (s.gate) used.append(goldChip(s.gate)); li.children[1].after(used);
      if (s.bonus) { const plus = document.createElement('strong'); plus.textContent = '+' + s.bonus.toLocaleString('en-US'); li.lastChild.append(' ', plus); }
      if (G && G.saved && s.at === G.saved) li.className = 'me';
      list.append(li);
    });
    $('none').hidden = scores.length > 0;
    $('boardTitle').textContent = cfg.event || T.board;
  }

  /* While nobody plays, the tower plays by itself so people walking past can see what it is. */
  setInterval(() => {
    if (view !== 'home' || document.hidden || $('panel').open) return;
    const i = Math.floor(Math.random() * 9);
    show(i, Math.random() < .7 ? 'rival' : 'mate');
    setTimeout(() => { if (view === 'home') hide(i); }, 1100);
  }, 1500);

  function words() {
    T = self.NineText[cfg.lang]; document.documentElement.lang = cfg.lang === 'zh' ? 'zh-CN' : 'en';
    document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = T[e.dataset.t]; });
    wins.forEach((w, i) => w.setAttribute('aria-label', T.win(i + 1)));
    $('lang').textContent = cfg.lang === 'zh' ? 'English' : '中文';
    $('sound').textContent = cfg.sound ? T.soundOn : T.soundOff; $('sound').setAttribute('aria-pressed', cfg.sound);
    $('clear').textContent = T.clear; $('event').value = cfg.event;
    if (view === 'home') sign(T.ready);
    if (G && G.phase === 'pick') drawCards();
    if (view === 'result') { sign(T.yours); drawResult(); }
    drawBoard(); drawLast();
  }

  $('play').onclick = () => start();
  $('again').onclick = () => start(undefined, true, G && G.trial);
  $('next').onclick = home;
  $('resultForm').onsubmit = (e) => { e.preventDefault(); save(); };
  $('name').oninput = (e) => { const c = C.cleanName(e.target.value); if (c !== e.target.value) e.target.value = c; };
  $('lang').onclick = () => { cfg.lang = cfg.lang === 'zh' ? 'en' : 'zh'; store('cfg', cfg); words(); };
  $('sound').onclick = () => { cfg.sound = !cfg.sound; store('cfg', cfg); words(); };
  $('settings').onclick = () => { $('clear').dataset.sure = ''; $('clear').textContent = T.clear; $('panel').showModal(); };
  $('event').oninput = (e) => { cfg.event = e.target.value.trim(); store('cfg', cfg); drawBoard(); };
  $('openBoard').onclick = () => $('panel').close();
  $('clear').onclick = (e) => {
    if (e.target.dataset.sure) { scores = []; store('scores-cards', scores); lastScore = null; store('last-cards', null); drawBoard(); drawLast(); e.target.dataset.sure = ''; e.target.textContent = T.cleared; }
    else { e.target.dataset.sure = 1; e.target.textContent = T.clearSure; }
  };
  ['pointerdown', 'keydown'].forEach((t) => addEventListener(t, () => { if (view === 'result' && !(G && G.saved)) idle(25); }));

  // Number pad matches the building (7 is top left). The number row reads left to right, top to bottom.
  addEventListener('keydown', (e) => {
    if (e.repeat || $('panel').open) return;
    if (view === 'play') {
      const pad = /^Numpad([1-9])$/.exec(e.code), row = /^Digit([1-9])$/.exec(e.code);
      if (G && G.phase === 'pick') { const four = G.offer.length === 4, k = pad && !four ? (pad[1] - 1) % 3 : pad || row ? +(pad || row)[1] - 1 : -1; if (k >= 0 && k < G.offer.length) { choose(k); e.preventDefault(); } else if (e.code === 'Escape') home(); }
      else if (pad) { const n = pad[1] - 1; press((2 - Math.floor(n / 3)) * 3 + n % 3, e.timeStamp); e.preventDefault(); }
      else if (row) press(row[1] - 1, e.timeStamp);
      else if (e.code === 'Escape') home();
    } else if (view === 'home' && (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') && e.target === body) { e.preventDefault(); start(); }
    else if (view === 'board' && e.code === 'Escape') location.hash = '';
  });
  addEventListener('contextmenu', (e) => { if (e.target.closest('.tower')) e.preventDefault(); });

  // A scoreboard in another window of the same browser follows this one.
  const refresh = () => { scores = C.cleanScores(load('scores-cards')); lastScore = C.cleanLast(load('last-cards')); const c = load('cfg'); if (c) cfg.event = c.event || ''; drawBoard(); drawLast(); };
  addEventListener('storage', refresh);
  setInterval(() => { if (view === 'board') refresh(); }, 2000);

  const route = () => { if (location.hash === '#board') { G = null; clearTimeout(idle.t); setView('board'); } else if (view === 'board') home(); };
  addEventListener('hashchange', route);
  words(); sign(T.ready); route();
  requestAnimationFrame((t) => { last = t; frame(t); });
  self.NineDebug = { start, state: () => ({ view, phase: G && G.phase, live: G ? G.live.map((e) => ({ win: e.win, kind: e.kind, rush: e.rush })) : [], run: G && G.run, cards: G ? G.cards : [], gate: G && G.gate, won: G && G.won, prize: G && G.prize, buff: G && G.buff && G.buff.on ? G.buff.id : '', offer: G && G.phase === 'pick' ? G.offer.map((c) => c.id) : [] }) };
})();
