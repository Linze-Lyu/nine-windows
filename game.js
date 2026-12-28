/* Nine Windows: screen, input, sound and booth behaviour. Rules live in core.js. */
(function () {
  const C = self.NineCore, $ = (id) => document.getElementById(id), body = document.body;

  // Rival: sharp corners and horns. Teammate: round, cloud hair, headset. Shape tells them apart without colour.
  const ART = {
    rival: '<svg viewBox="0 0 100 94" aria-hidden="true"><path d="M8 94 18 72h64l10 22z" fill="#a81d14"/><path d="M12 4 32 26h36L88 4l-4 44-14 28H30L16 48z" fill="#f0392b"/><path d="M24 40l21 8-3 9-15-4zM76 40l-21 8 3 9 15-4z" fill="#fff"/><path d="M36 68l7-5 7 5 7-5 7 5" fill="none" stroke="#fff" stroke-width="4"/></svg>',
    mate: '<svg viewBox="0 0 100 94" aria-hidden="true"><path d="M12 94c0-18 14-24 38-24s38 6 38 24z" fill="#1f5fe0"/><circle cx="50" cy="50" r="27" fill="#ffd9b8"/><path d="M20 40a13 13 0 0 1 9-21 18 18 0 0 1 34-6 15 15 0 0 1 17 27c-9 3-16-4-30-4s-21 8-30 4z" fill="#fff"/><path d="M21 52a29 29 0 0 0 0 1v7M79 45v15" stroke="#58bdf2" stroke-width="9" stroke-linecap="round"/><circle cx="40" cy="52" r="3.6" fill="#0c2c57"/><circle cx="60" cy="52" r="3.6" fill="#0c2c57"/><path d="M40 62q10 8 20 0" fill="none" stroke="#0c2c57" stroke-width="4" stroke-linecap="round"/></svg>',
  };
  document.querySelectorAll('[data-pic]').forEach((e) => { e.innerHTML = ART[e.dataset.pic]; });

  /* Storage: this computer only. Private windows may refuse it, so memory is the fallback. */
  const KEY = 'nine-windows-v1', mem = {};
  const load = (k) => { try { return JSON.parse(localStorage.getItem(KEY + k)); } catch (e) { return mem[k]; } };
  const store = (k, v) => { mem[k] = v; try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch (e) { /* kept in memory */ } };
  let scores = C.cleanScores(load('scores-4r'));
  // The last finished run's total, for the next player to chase. Saved or not, it counts; a run left early does not.
  let lastScore = C.cleanLast(load('last-score'));
  const cfg = Object.assign({ lang: 'en', sound: true, event: '' }, load('cfg'));
  if (!self.NineText[cfg.lang]) cfg.lang = 'en';
  let T = self.NineText[cfg.lang];

  /* Sound: made in the browser, no files. */
  let audio = null;
  function tone(freq, len, type, vol, slide) {
    if (!cfg.sound || !audio) return;
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len);
  }
  const wake = () => { try { audio = audio || new AudioContext(); audio.resume(); } catch (e) { audio = null; } };
  const SFX = {
    show: (i) => tone(330 * Math.pow(1.122, i * 2), .2, 'triangle', .25),
    tag: (m) => tone(520 + m * 130, .13, 'square', .09, 1100 + m * 200),
    bad: () => tone(170, .3, 'sawtooth', .14, 70),
    empty: () => tone(140, .07, 'square', .06),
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
  function show(i, kind, n) {
    const w = wins[i];
    w.classList.remove('hit', 'bad', 'feint');
    w.querySelector('.who').innerHTML = ART[kind] || '';
    w.querySelector('.n').textContent = n || '';
    void w.offsetWidth;
    w.classList.add('open');
  }
  const hide = (i) => wins[i].classList.remove('open', 'feint');
  const closeAll = () => wins.forEach((w) => { w.className = 'win'; });
  function pop(i, text, neg) {
    const p = document.createElement('span');
    p.className = 'pop' + (neg ? ' neg' : ''); p.textContent = text;
    wins[i].append(p); setTimeout(() => p.remove(), 600);
  }

  /* One clock drives a run. It stops while the tab is hidden, so nobody loses points to a pop-up. */
  let G = null, last = 0, view = 'home';
  // again: started with Play again, so the same person is playing. before: the last score as it was before this run.
  function start(seed, again) {
    wake(); clearTimeout(idle.t); closeAll();
    G = { plan: C.plan(seed === undefined ? (Math.random() * 2 ** 32) >>> 0 : seed), run: C.newRun(), round: -1, phase: 'intro', t: 0, live: [], next: 0, shown: -1, again: !!again, before: lastScore };
    setView('play'); hud(); nextRound();
    last = performance.now();
  }
  function nextRound() {
    G.round++;
    if (G.round >= G.plan.length) return finish();
    Object.assign(G, { phase: 'intro', t: 0, live: [], next: 0, shown: -1 });
    closeAll(); sign(T.round(G.round + 1)); SFX.round();
    [...$('dots').children].forEach((d, i) => d.classList.toggle('on', i <= G.round));
    $('time').style.transform = 'scaleX(0)';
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
    if (G.phase === 'intro') {
      if (G.t > 1000) { G.phase = 'watch'; G.t = 0; sign(T.watch, 'long'); }
    } else if (G.phase === 'watch') {
      const step = Math.min(R.intel.length, Math.floor((G.t - 250) / R.showMs));
      if (step !== G.shown) {
        if (G.shown >= 0) hide(R.intel[G.shown]);
        if (step < R.intel.length && step >= 0) { show(R.intel[step], 'rival', step + 1); SFX.show(step); }
        G.shown = step;
      }
      if (step >= R.intel.length && G.t > 250 + R.intel.length * R.showMs + 500) { closeAll(); G.phase = 'hold'; G.t = 0; G.double = true; G.caught = 0; G.holdSign = 0; $('sign').style.setProperty('--n', R.intel.length); meter(T.double); }
    } else if (G.phase === 'hold') {
      // Wait for the last double-points rival to leave too: it can show up a frame late.
      if (G.double && G.t >= Math.max(R.rushEnd, G.holdSign) && !G.live.some((e) => e.rush)) { G.double = false; sign(T.hold); }
      while (G.next < R.events.length && R.events[G.next].at <= G.t) {
        const e = Object.assign({ seen: now }, R.events[G.next++]);
        if (e.kind === 'feint') wins[e.win].classList.add('feint'); else show(e.win, e.kind);
        G.live.push(e);
      }
      G.live = G.live.filter((e) => {
        if (now - e.seen < e.up) return true;
        hide(e.win);
        if (e.kind === 'rival') { C.apply(G.run, 'escape', e); hud(); }
        return false;
      });
      $('time').style.transform = 'scaleX(' + Math.max(0, 1 - G.t / R.end) + ')';
      if (G.t >= R.end) nextRound();
    }
  }

  function press(i, stamp) {
    if (!G || G.phase !== 'hold') return;
    // Pointer time stamps share performance.now()'s clock and are taken before our code runs, so taps are timed fairly.
    const now = performance.now(), at = stamp > 0 && stamp <= now ? stamp : now;
    const k = G.live.findIndex((e) => e.win === i && e.kind !== 'feint');
    if (k < 0) {
      if (wins[i].classList.contains('hit') || wins[i].classList.contains('bad')) return; // second tap of a double tap
      C.apply(G.run, 'empty'); SFX.empty(); hud(); return;
    }
    const e = G.live.splice(k, 1)[0];
    if (e.kind === 'mate') {
      const p = C.apply(G.run, 'mate', e);
      wins[i].classList.add('bad'); pop(i, p || '0', true); SFX.bad();
    } else {
      const m = C.multiplier(G.run.streak);
      const p = C.apply(G.run, 'tag', { ms: Math.max(0, at - e.seen), up: e.up, rush: e.rush });
      if (e.rush) {
        const n = G.plan[G.round].intel.length;
        if (++G.caught === n) G.holdSign = G.t + 700; // leave the full bar up long enough to be seen
        meter(G.caught === n ? T.full : T.double, G.caught / n);
      }
      wins[i].classList.add('hit'); pop(i, (e.rush ? '×2\n' : '') + '+' + p); SFX.tag(m);
    }
    hud();
    setTimeout(() => { if (!G || !G.live.some((x) => x.win === i)) wins[i].className = 'win'; }, 200);
  }

  /* The double-points sign is a bar: every remembered rival caught fills an equal share. */
  const meter = (s, share) => {
    sign(s, 'double' + (share === 1 ? ' full' : ''));
    $('sign').dataset.text = s; $('sign').style.setProperty('--fill', (share || 0) * 100 + '%');
  };
  const sign = (s, look) => { $('sign').textContent = s; $('sign').className = 'sign ' + (look || ''); };
  function hud() {
    const m = C.multiplier(G.run.streak);
    $('score').textContent = G.run.score; $('streak').textContent = G.run.streak;
    $('mult').textContent = '×' + m; $('mult').classList.toggle('hot', m > 1);
  }

  function finish() {
    G.phase = 'done'; G.report = C.report(G.run); G.saved = null;
    G.beat = C.beats(G.report.score, G.before) ? (G.again ? 'beatMine' : 'beatLast') : '';
    lastScore = G.report.score; store('last-score', lastScore); drawLast();
    closeAll(); sign(T.over); SFX.end();
    $('name').value = ''; $('saveRow').hidden = false; $('save').disabled = false;
    setView('result'); drawResult(); idle(25);
  }
  function drawResult() {
    const r = G.report, role = T.roles[r.role];
    $('role').textContent = role[0]; $('roleNote').textContent = role[1];
    $('final').textContent = r.score;
    $('beat').hidden = !G.beat; $('beat').textContent = G.beat ? T[G.beat] : '';
    $('rank').textContent = T.rank(G.saved ? scores.findIndex((s) => s.at === G.saved) + 1 : C.rankOf(scores, r.score));
    $('meters').innerHTML = [['reflex', T.ms(r.ms)], ['memory', T.mem], ['control', T.ctl]].map(([k, note]) =>
      '<div><dt>' + T[k] + '</dt><i style="--v:' + r[k] + '%"></i><dd>' + r[k] + '</dd><small>' + note + '</small></div>').join('');
    $('save').textContent = G.saved ? T.saved : T.save;
  }
  function save() {
    if (!G || !G.report || G.saved) return;
    const at = Date.now();
    scores = C.addScore(load('scores-4r'), { name: $('name').value || 'AAA', score: G.report.score, ms: G.report.ms, at });
    store('scores-4r', scores); G.saved = at; $('save').disabled = true;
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
  function home() { G = null; clearTimeout(idle.t); closeAll(); sign(T.ready); setView('home'); $('time').style.transform = 'scaleX(0)'; }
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
    if (view === 'result') { sign(T.over); drawResult(); }
    drawBoard(); drawLast();
  }

  $('play').onclick = () => start();
  $('again').onclick = () => start(undefined, true);
  $('next').onclick = home;
  $('resultForm').onsubmit = (e) => { e.preventDefault(); save(); };
  $('name').oninput = (e) => { const c = C.cleanName(e.target.value); if (c !== e.target.value) e.target.value = c; };
  $('lang').onclick = () => { cfg.lang = cfg.lang === 'zh' ? 'en' : 'zh'; store('cfg', cfg); words(); };
  $('sound').onclick = () => { cfg.sound = !cfg.sound; store('cfg', cfg); words(); };
  $('settings').onclick = () => { $('clear').dataset.sure = ''; $('clear').textContent = T.clear; $('panel').showModal(); };
  $('event').oninput = (e) => { cfg.event = e.target.value.trim(); store('cfg', cfg); drawBoard(); };
  $('openBoard').onclick = () => $('panel').close();
  $('clear').onclick = (e) => {
    if (e.target.dataset.sure) { scores = []; store('scores-4r', scores); lastScore = null; store('last-score', null); drawBoard(); drawLast(); e.target.dataset.sure = ''; e.target.textContent = T.cleared; }
    else { e.target.dataset.sure = 1; e.target.textContent = T.clearSure; }
  };
  ['pointerdown', 'keydown'].forEach((t) => addEventListener(t, () => { if (view === 'result' && !(G && G.saved)) idle(25); }));

  // Number pad matches the building (7 is top left). The number row reads left to right, top to bottom.
  addEventListener('keydown', (e) => {
    if (e.repeat || $('panel').open) return;
    if (view === 'play') {
      const pad = /^Numpad([1-9])$/.exec(e.code), row = /^Digit([1-9])$/.exec(e.code);
      if (pad) { const n = pad[1] - 1; press((2 - Math.floor(n / 3)) * 3 + n % 3, e.timeStamp); e.preventDefault(); }
      else if (row) press(row[1] - 1, e.timeStamp);
      else if (e.code === 'Escape') home();
    } else if (view === 'home' && (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') && e.target === body) { e.preventDefault(); start(); }
    else if (view === 'board' && e.code === 'Escape') location.hash = '';
  });
  addEventListener('contextmenu', (e) => { if (e.target.closest('.tower')) e.preventDefault(); });

  // A scoreboard in another window of the same browser follows this one.
  const refresh = () => { scores = C.cleanScores(load('scores-4r')); lastScore = C.cleanLast(load('last-score')); const c = load('cfg'); if (c) cfg.event = c.event || ''; drawBoard(); drawLast(); };
  addEventListener('storage', refresh);
  setInterval(() => { if (view === 'board') refresh(); }, 2000);

  const route = () => { if (location.hash === '#board') { G = null; clearTimeout(idle.t); setView('board'); } else if (view === 'board') home(); };
  addEventListener('hashchange', route);
  words(); sign(T.ready); route();
  requestAnimationFrame((t) => { last = t; frame(t); });
  self.NineDebug = { start, state: () => ({ view, phase: G && G.phase, live: G ? G.live.map((e) => ({ win: e.win, kind: e.kind, rush: e.rush })) : [], run: G && G.run }) };
})();
