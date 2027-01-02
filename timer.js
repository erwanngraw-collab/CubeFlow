function inspectionPenalty(elapsed) {
  return elapsed >= 17000 ? -1 : elapsed >= 15000 ? 2000 : 0;
}
const Timer = (() => {
  const cardKey = 'cubeflow.timer.cards.v1';
  let closedCards;
  let active = false,
    stage = 'idle',
    scramble = '',
    ticket = 0,
    frame = 0,
    hold = 0,
    held = null,
    began = 0,
    inspected = 0,
    penalty = 0,
    blockUntil = 0,
    previous = 0,
    audio,
    device = false,
    armed = false,
    lastWire = 0,
    warning = 0,
    wake;
  const sessionKey = () => timerEvent + '/' + Solves.session(timerEvent).id;
  const simulation = () => !Competition.inProgress() && Solves.session(timerEvent).kind === 'sim';
  const multiphase = () => !Competition.inProgress() && Solves.session(timerEvent).kind === 'multi' && [3,'333oh'].includes(timerEvent);
  const cache = {};
  const trails = new Map();
  function trail() {
    const key = sessionKey();
    if (!trails.has(key)) {
      const items = Solves.rows(timerEvent).slice(-50).map(row => row.scramble).filter(Boolean);
      trails.set(key, { items, index: items.length - 1 });
    }
    return trails.get(key);
  }
  function browse(step) {
    if (Competition.inProgress()) return;
    const list = trail();
    const next = list.index + step;
    if (next < 0) return;
    if (next >= list.items.length) return fresh();
    ticket++;
    list.index = next;
    showScramble(list.items[next]);
  }
  const busy = () => stage !== 'idle';
  const wire = () => !multiphase() && db.timerInput === 'wired';
  const canSplit = () => !wire() && [3,'333oh'].includes(timerEvent);
  const splitting = () => canSplit() && (multiphase() || db.cfop);
  let splits = [];
  function showSplits(parts = []) {
    const strip = $('#cfop');
    strip.hidden = !splitting();
    if (strip.hidden) return;
    strip.innerHTML = cfopSteps.map((name,i) =>
      `<span class="${stage === 'running' && i === parts.length ? 'current' : ''}">${name}<b>${parts[i] == null || (db.blind && busy()) ? '—' : format(parts[i])}</b></span>`
    ).join('');
  }
  const shown = () => active && document.getElementById('readout');
  const now = (e) =>
    e.timeStamp > 0 && Math.abs(performance.now() - e.timeStamp) < 60000
      ? e.timeStamp
      : performance.now();
  const control = (key, label, extra = '') =>
    `<button title="${label}" aria-label="${label}" data-t="${key}" class="square">${icon(extra || key)}</button>`;
  const precision = () => (wire() ? 3 : db.places || 2);
  function format(ms, d = precision()) {
    const t = Math.max(0, Math.floor(ms)),
      sec = Math.floor(t / 1000);
    return (
      (sec >= 60 ? Math.floor(sec / 60) + ':' : '') +
      String(sec % 60).padStart(sec >= 60 ? 2 : 1, '0') +
      '.' +
      String(t % 1000)
        .padStart(3, '0')
        .slice(0, d)
    );
  }
  function read(v) {
    const el = $('#readout');
    if (!el) return;
    if (el.textContent !== v) {
      const dot = v.indexOf('.');
      if (dot < 0) el.textContent = v;
      else {
        if (!el.lastElementChild) {
          el.replaceChildren(document.createTextNode(''), document.createElement('span'));
        }
        el.firstChild.nodeValue = v.slice(0, dot);
        el.lastElementChild.textContent = v.slice(dot);
      }
      TimerLook.read(v);
    }
    el.dataset.width = v.length > 7 ? 'long' : v.length > 5 ? 'medium' : 'normal';
  }
  function hint(v) {
    if (!shown()) return;
    const h = $('#timerHint');
    h.textContent = v;
    if (v.includes('space')) h.innerHTML = v.replace('space', '<kbd>Space</kbd>');
  }
  const inspectionPreference = () => db.inspect ?? (page === 'competition'
    ? statsPanel === 'sim'
    : Competition.inspection() || simulation());
  const useInspection = () => !eventInfo(timerEvent).blind && inspectionPreference();
  function message() {
    if (!scramble) return 'Preparing scramble…';
    if (wire())
      return !device
        ? 'Connect your Stackmat below'
        : !armed
          ? 'Reset Stackmat to zero'
          : useInspection()
            ? 'Tap to inspect'
            : 'Start on the Stackmat';
    const mobile = matchMedia('(pointer:coarse)').matches;
    return useInspection()
      ? mobile
        ? 'Tap to inspect'
        : 'Press space to inspect'
      : (db.hold === 0 ? (mobile ? 'Tap' : 'Press space') : mobile ? 'Hold here' : 'Hold space') +
          (splitting() ? ' to start CFOP splits' : ' to start');
  }
  function normalizeScramble(input) {
    const seq=input.trim().replace(/[’′]/g,"'").replace(/\s+/g,' ');
    if(!seq||seq.length>5000)return '';
    const n=eventInfo(timerEvent).size;
    if(!n){
      const moves={
        fto:/^(?:BL|BR|[UDFBLR])'?$/,pyram:/^[RLUBrlub]'?$/,skewb:/^[RLUB]'?$/,
        minx:/^(?:[RD](?:\+\+|--)|U'?)$/,clock:/^(?:y2|UR|UL|DR|DL|(?:UR|UL|DR|DL|[URDL]|ALL)[0-6][+-])$/
      };
      if(timerEvent==='sq1')return /^(?:\s*(?:\/|\(\s*-?[0-6]\s*,\s*-?[0-6]\s*\)))+$/.test(seq)?seq:'';
      return seq.split(' ').every(m=>moves[timerEvent]?.test(m))?seq:'';
    }
    const tokens=seq.replace(/([rufldb])/g,letter=>letter.toUpperCase()+'w').replace(/2'/g,'2').split(' ');
    for(const move of tokens){
      const match=/^(?:([2-7]?)([RLUDFB])(w?)|[xyz]|[MES])['2]?$/.exec(move);
      if(!match||(/[MES]/.test(move)&&n!==3)|| (match[1]&&!match[3]) || (match[3]&&Number(match[1]||2)>n))return '';
    }
    return tokens.join(' ');
  }
  function net(seq) {
    const n = eventInfo(timerEvent).size;
    if (!n) return `<p class="event-note">${eventNotes[timerEvent]}</p>`;
    const normalized=normalizeScramble(seq);
    if(!normalized)return '<p class="event-note">No preview for this notation.</p>';
    const faces = cubeNetState(normalized,n),
      colors = { U: '#f5f5f5', R: '#ff534c', L: '#ff992e', F: '#34cc82', B: '#498fff', D: '#ffda38' };
    let cells = '';
    for (const [face, x, y] of [
      ['U', 1, 0],
      ['L', 0, 1],
      ['F', 1, 1],
      ['R', 2, 1],
      ['B', 3, 1],
      ['D', 1, 2],
    ]) {
      faces[face].forEach(
        (c, i) =>
          (cells += `<rect x="${(x * (n + 0.16) + (i % n)) * 10}" y="${(y * (n + 0.16) + Math.floor(i / n)) * 10}" width="9" height="9" rx="1.3" fill="${colors[c]}"/>`),
      );
    }
    return `<svg role="img" aria-label="Scramble, white up, green front" viewBox="0 0 ${(4 * n + 0.48) * 10} ${(3 * n + 0.32) * 10}">${cells}</svg>`;
  }
  function showScramble(value) {
    scramble = value;
    if (!Competition.inProgress()) cache[sessionKey()] = value;
    $('#notation').textContent = value;
    animate($('#notation'));
    animate($('#net'));
    $('#net').innerHTML = net(value);
    BotCube.prepare(value);
    $('[data-t="previous"]').disabled = Competition.inProgress() || trail().index < 1;
    $('[data-t="skip"]').disabled = Competition.inProgress();
    hint(message());
  }
  async function fresh() {
    BotCube.clear();
    const id = ++ticket;
    const list = Competition.inProgress() ? null : trail();
    $('[data-t="previous"]').disabled = true;
    $('[data-t="skip"]').disabled = true;
    if (list) cache[sessionKey()] = '';
    scramble = '';
    $('#notation').textContent = 'Preparing scramble…';
    $('#net').replaceChildren();
    hint(message());
    try {
      const seq = await eventScramble(timerEvent);
      if (id === ticket && shown()) {
        if (list) {
          list.items.splice(list.index + 1, Infinity, seq);
          if (list.items.length > 100) list.items.shift();
          list.index = list.items.length - 1;
        }
        showScramble(seq);
      }
    } catch {
      if (id === ticket && shown()) {
        $('#notation').textContent = 'Scramble unavailable';
        $('[data-t="skip"]').disabled = Competition.inProgress();
        hint('Use the next button to retry');
      }
    }
  }
  function mount() {
    active = true;
    const info = eventInfo(timerEvent);
    stage = 'idle';
    inspected = penalty = 0;
    previous = 0;
    blockUntil = 0;
    device = false;
    armed = false;
    if (!closedCards) {
      closedCards = { ...db.closedCards };
      try {
        const saved = localStorage.getItem(cardKey);
        if (saved) closedCards = { ...JSON.parse(saved) };
        else if (db.closedCards) localStorage.setItem(cardKey, JSON.stringify(closedCards));
      } catch { /* Keep preferences in memory when storage is unavailable. */ }
    }
    function card(id, glyph, title, actions) {
      const closed = closedCards[id] ?? (id !== 'totals' && matchMedia('(max-width: 760px)').matches);
      return `<section><div class="time-head">
        <button class="card-toggle" aria-controls="${id}" aria-expanded="${!closed}">${icon(glyph)}${title}${icon('down')}</button>
        ${actions}</div><div id="${id}" ${closed ? 'hidden' : ''}></div></section>`;
    }
    const tools = fold(
      'tools',
      icon('filter') + 'Tools',
      `<button data-t="inspect" ${info.blind ? 'disabled' : ''} aria-pressed="${!!useInspection()}">${icon('timer')} Inspection <i></i></button>
      ${canSplit() ? `<button data-t="cfop" ${multiphase() ? 'disabled' : ''} aria-pressed="${!!splitting()}">${icon('layers')}CFOP splits <i></i></button>` : ''}
      <button data-t="custom" ${Competition.inProgress()?'disabled':''}>${icon('shuffle')}Custom scramble</button>
      <button data-t="manual">${icon('enter')}Manual entry</button><button data-act="settings">${icon('settings')}Timer settings</button>`,
      'up',
    );
    main.innerHTML = `<section id="timerApp" class="${info.size >= 4 || timerEvent === 'minx' ? 'long-sequence' : ''}">
      <div id="atmo"></div><div id="wallpaper"></div>
      <div class="time-stage">
        <section class="scramble-block">
          <div class="scramble-top">${control('previous', 'Previous scramble', 'left')} Scramble ${control('skip', 'Next scramble', 'right')}<span></span>${control('copy', 'Copy scramble')}</div>
          <div id="notation"></div>
          <div id="sessionRound" role="status"></div>
        </section>
        <div class="clock-area">
          <div id="touchZone" tabindex="0" role="button" aria-label="Hold and release to start the timer. Press again to stop.">
            <div id="readout"></div><div id="focusStats"></div><div id="timerHint"></div>
            <div id="cfop" hidden></div>
          </div>
          <div class="timer-results" id="lastActions"></div>
          <div class="timer-results" id="quickSolve" role="group" aria-label="Last solve"></div>
          <button data-t="cancel-inspection">Cancel inspection</button>
        </div>
        <div class="time-tools">
          <button data-t="sessions">${icon('layers')}<span id="sessionName"></span>${icon('down')}</button>
          ${tools}
          ${control('expand', 'Fullscreen')}
        </div>
        <aside id="focusFive" aria-label="Session solves"></aside>
      </div>
      ${wire() ? '<div id="wirebar"><button class="primary" data-t="wire">Connect Stackmat</button><span role="status" id="wirestate">Wired audio · reset the timer after connecting</span></div>' : ''}
      <div class="time-cards">
        ${card('latest', 'history', 'Recent solves', '<button data-act="page:history" class="link">View all ' + icon('right') + '</button>')}
        ${card('totals', 'stats', 'Statistics', '<span id="total"></span><button data-act="page:statistics" class="link" aria-label="Open statistics">' + icon('right') + '</button>')}
        ${card('net', 'cube', info.size ? 'Scramble preview' : info.name + ' notation', control('view', 'Enlarge scramble', 'expand'))}
      </div></section>`;
    for (const toggle of document.querySelectorAll('.time-cards .card-toggle')) {
      toggle.onclick = (event) => {
        const id = toggle.getAttribute('aria-controls');
        const content = document.getElementById(id);
        content.hidden = !content.hidden;
        toggle.setAttribute('aria-expanded', String(!content.hidden));
        if (event.detail > 0) toggle.blur();
        closedCards[id] = content.hidden;
        try { localStorage.setItem(cardKey, JSON.stringify(closedCards)); }
        catch { toast('Dashboard preferences will last for this visit only.'); }
      };
    }
    window.Atmosphere?.mount($('#atmo'));
    Wallpaper.apply($('#wallpaper'));
    const zone = $('#touchZone');
    let swipe;
    zone.onpointerdown = (e) => {
      if (e.foldDismissed) return;
      if (e.button !== 0 || !e.isPrimary) return;
      e.preventDefault();
      swipe = e.pointerType === 'touch' && !busy() && !Competition.inProgress()
        ? { x: e.clientX, y: e.clientY, id: zone.dataset.solve } : null;
      zone.setPointerCapture(e.pointerId);
      press(e, e.pointerId);
    };
    zone.onpointerup = (e) => {
      if (!e.isPrimary) return;
      if (swipe?.id && Solves.swipedLeft(swipe, e) && stage !== 'running') {
        cancel();
        Solves.deleteById(timerEvent, swipe.id);
      } else release(e, e.pointerId);
      swipe = null;
    };
    zone.onpointercancel = (e) => {
      if (e.isPrimary) swipe = null;
      if (held === e.pointerId) cancel();
    };
    zone.oncontextmenu = (e) => e.preventDefault();
    $('#timerApp').onclick = click;
    TimerLook.mount();
    if (!simulation()) TimerRecords.mount();
    update();
    if (!Competition.inProgress() && cache[sessionKey()]) showScramble(cache[sessionKey()]);
    else fresh();
  }
  function roundStats(list) {
    const completed = Math.floor(list.length / 5);
    const end = completed * 5;
    const last = completed ? Solves.avg(list.slice(end-5, end), 5) : '—';
    const target = Solves.duration(Solves.session(timerEvent).target);
    return { completed, attempt:list.length%5+1, last, target };
  }
  function fullscreenStats(list) {
    const sim = simulation();
    const scores = list.map(Solves.score);
    const finishes = scores.filter(Number.isFinite);
    const mean = finishes.length ? Solves.duration(finishes.reduce((a,b)=>a+b,0)/finishes.length) : '—';
    const change = scores.at(-1) - scores.at(-2);
    const delta = !Number.isFinite(change) ? '' : change === 0 ? '= 0.00' :
      (change < 0 ? '−' : '+') + Solves.duration(Math.abs(change));
    $('#focusStats').innerHTML =
      (delta ? `<strong class="${change < 0 ? 'faster' : change > 0 ? 'slower' : ''}" aria-label="Change from previous solve">${delta}</strong>` : '') +
      (sim ? '' : `<div>Ao5 <b>${Solves.avg(list,5)}</b> <i></i> Ao12 <b>${Solves.avg(list,12)}</b></div>`);
    const panel = $('#focusFive');
    panel.innerHTML = `<div class="focus-summary"><b>${Solves.todayOnly ? 'Today · ' : ''}${finishes.length} / ${list.length} solved</b>Mean ${mean}</div>
      <div class="focus-columns"><span>#</span><span>Time</span><span>Ao5</span><span>${sim ? 'Round' : 'Ao12'}</span></div>
      <div class="focus-list">${list.length ? '' : 'No solves yet'}</div>`;
    const rows = panel.querySelector('.focus-list');
    let end = list.length;
    function appendRows() {
      const start = Math.max(0, end - 40);
      let html = '';
      for (; end > start; end--) {
        const r = list[end-1];
        const windowRows = list.slice(Math.max(0,end-12),end);
        html += `<button data-t="row" data-solve="${r.id}" data-index="${list.length-end}">
          <small>${end}</small><b>${Solves.format(r)}</b><span>${sim && end%5 ? '—' : Solves.avg(windowRows,5)}</span><span>${sim ? Math.ceil(end/5) : Solves.avg(windowRows,12)}</span></button>`;
      }
      rows.insertAdjacentHTML('beforeend', html);
    }
    appendRows();
    rows.onscroll = () => {
      if (end && rows.scrollTop + rows.clientHeight >= rows.scrollHeight - 60) appendRows();
    };
  }
  function update() {
    if (!shown()) return;
    const count = eventInfo(timerEvent).count;
    const list = Solves.visibleRows(timerEvent),
      last = list.at(-1);
    $('#sessionName').textContent = (Solves.todayOnly ? 'Today · ' : '') + Solves.name(timerEvent);
    $('#total').textContent = list.length + ' solve' + (list.length === 1 ? '' : 's');
    $('#latest').innerHTML = list.length
      ? list
          .slice(-5)
          .reverse()
          .map(
            (r, i) =>
              `<button data-t="row" data-solve="${r.id}" data-index="${i}"><small>#${list.length - i}</small><b>${Solves.format(r)}</b><span>${new Date(r.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>${icon('right')}</button>`,
          )
          .join('')
      : `<div class="no-times">${icon('timer')}<strong>No solves yet</strong><span>Start the timer to log your first solve.</span></div>`;
    if (document.body.classList.contains('focus-timer')) fullscreenStats(list);
    const best = list.reduce(
      (a, x) => (x.penalty < 0 ? a : !a || x.ms + x.penalty < a.ms + a.penalty ? x : a),
      null,
    );
    const round = simulation() ? roundStats(Solves.rows(timerEvent)) : null;
    $('#sessionRound').innerHTML = round ? `
      <strong>Round ${round.completed+1} · ${round.attempt}/5</strong>
      <span>Target <b>${round.target}</b></span>
      <span>Last Ao5 <b>${round.last}</b></span>` : '';
    const metrics = round ? [['Last Ao5',round.last],['Target',round.target],['Rounds',round.completed]] :
      [count, 12, 100].map((n) => [n === 3 ? 'Mo3' : 'Ao' + n, Solves.avg(list, n)]);
    $('#totals').innerHTML = [
      ['Best', best ? Solves.format(best) : '—'],
      ...metrics,
    ]
      .map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`)
      .join('');
    $('#touchZone').dataset.solve = last?.id || '';
    const disabled = last ? '' : 'disabled';
    $('#quickSolve').innerHTML = `
      <button data-t="plus" ${disabled} aria-pressed="${last?.penalty === 2000}">+2</button>
      <button data-t="dnf" ${disabled} aria-pressed="${last?.penalty === -1}">DNF</button>
      <button data-t="delete" ${disabled}>Delete</button>`;
    $('#lastActions').innerHTML = last
      ? fold(
          'solve',
          'Last solve · ' + Solves.format(last),
          `<button data-t="edit">${icon('history')}Solve details</button><button data-t="plus" aria-pressed="${last.penalty === 2000}">+2 seconds</button><button data-t="dnf" aria-pressed="${last.penalty === -1}">DNF</button>`,
          'up',
        )
      : '';
    if (!busy()) {
      read(
        !last
          ? format(0)
          : last.penalty < 0
            ? 'DNF'
            : format(last.ms + last.penalty) + (last.penalty ? '+' : ''),
      );
      hint(message());
      showSplits(last?.splits);
    }
    TimerRecords.update();
  }
  function animate(el) {
    if (el && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      el.animate(
        [
          { opacity: 0.55, transform: 'translateY(5px) scale(.985)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 220, easing: 'cubic-bezier(.2,.8,.25,1)' },
      );
  }
  function fullscreen(on, native = true) {
    closeFolds();
    document.body.classList.toggle('focus-timer', on);
    if (on) fullscreenStats(Solves.visibleRows(timerEvent));
    document.querySelector('header').inert = on || busy();
    const expand = $('[data-t="expand"]');
    if (expand) {
      expand.innerHTML = icon(on ? 'shrink' : 'expand');
      expand.title = on ? 'Exit fullscreen' : 'Fullscreen';
      expand.setAttribute('aria-label', expand.title);
    }
    if (!native) return;
    if (on && document.fullscreenEnabled && !document.fullscreenElement)
      document.documentElement.requestFullscreen().catch(() => {});
    if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }
  document.addEventListener('fullscreenchange', () => {
    // F already cleared focus mode. Only a browser-driven exit can be Escape.
    if (!active || document.fullscreenElement || !document.body.classList.contains('focus-timer')) return;
    // Browsers can consume Escape before the page gets a keydown.
    if (inspected && stage !== 'running') cancelInspection();
    fullscreen(false, false);
  });
  function phase(value) {
    stage = value;
    $('#timerApp').dataset.phase = value;
    document.body.classList.toggle('timing', value !== 'idle');
    document.querySelector('header').inert = busy() || document.body.classList.contains('focus-timer');
    $('#focusFive').inert = busy();
    if (busy()) closeFolds();
  }
  function stopFrames() {
    TimerAudio.stop();
    cancelAnimationFrame(frame);
    clearTimeout(hold);
    held = null;
    if (wake) {
      wake.release().catch(() => {});
      wake = null;
    }
  }
  function cancelInspection() {
    cancel();
    toast('Inspection cancelled · Same scramble');
  }
  function cancel() {
    stopFrames();
    BotCube.reset();
    if (!shown()) return;
    phase('idle');
    penalty = inspected = 0;
    armed = false;
    update();
  }
  function leave() {
    BotCube.clear();
    if (document.body.classList.contains('focus-timer')) fullscreen(false);
    active = false;
    ticket++;
    stopFrames();
    stage = 'idle';
    held = null;
    device = false;
    armed = false;
    document.body.classList.remove('timing', 'focus-timer');
    document.querySelector('header').inert = false;
  }
  function tone(hz, delay = 0) {
    if (!audio || db.signals === false) return;
    const oscillator = audio.createOscillator(),
      gain = audio.createGain();
    oscillator.frequency.value = hz;
    gain.gain.value = 0.14;
    oscillator.connect(gain);
    gain.connect(audio.destination);
    oscillator.start(audio.currentTime + delay);
    oscillator.stop(audio.currentTime + delay + 0.16);
  }
  function inspect(t) {
    if (db.signals !== false && window.AudioContext) {
      try {
        audio ||= new AudioContext();
        audio.resume().catch(() => {});
      } catch {}
    }
    inspected = t;
    warning = 0;
    phase('inspection');
    hint((wire() ? 'Start on the Stackmat' : 'Hold, then release to start') + ' · Esc to cancel');
    const tick = () => {
      const elapsed = performance.now() - inspected;
      if (elapsed >= 12000 && warning < 2) {
        warning = 2;
        if (!TimerAudio.warn(12)) {
          tone(980);
          tone(980, 0.23);
        }
      } else if (elapsed >= 8000 && !warning) {
        warning = 1;
        if (!TimerAudio.warn(8)) tone(680);
      }
      read(
        elapsed >= 17000
          ? 'DNF'
          : elapsed >= 15000
            ? '+2'
            : String(Math.floor(elapsed / 1000)),
      );
      if (elapsed >= 17000) {
        finish(0, -1, 'Inspection');
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    tick();
  }
  function startRun(t) {
    cancelAnimationFrame(frame);
    clearTimeout(hold);
    const elapsed = inspected ? t - inspected : 0;
    penalty = inspectionPenalty(elapsed);
    if (penalty === -1) {
      finish(0, -1, 'Inspection');
      return;
    }
    began = t;
    splits = [];
    phase('running');
    BotCube.run(began,wire());
    TimerAudio.stop();
    TimerAudio.start();
    showSplits();
    hint(splitting() ? 'Tap or press space after each step' : penalty ? '+2 inspection penalty' : '');
    if (!wire()) {
      const tick = () => {
        read(db.blind ? '•••' : format(performance.now() - began));
        Competition.race(performance.now() - began, db.blind);
        frame = requestAnimationFrame(tick);
      };
      tick();
    }
  }
  function finish(ms, extra, source) {
    const plannedTime = BotCube.time();
    const parts = stage === 'running' && splitting() && splits.length === 3
      ? [...splits, Math.floor(ms) - splits.reduce((sum,n) => sum+n,0)] : undefined;
    stopFrames();
    blockUntil = performance.now() + 500;
    inspected = 0;
    armed = false;
    penalty = 0;
    const used = scramble;
    phase('idle');
    if (!Competition.inProgress()) cache[sessionKey()] = '';
    const attempt = Solves.add(timerEvent, {
      ms: Math.max(0, Math.floor(ms)),
      scramble: used,
      date: Date.now(),
      penalty: extra,
      source,
      splits: parts,
    });
    if (!simulation()) TimerRecords.finish(timerEvent, attempt);
    update();
    Battle.finish(timerEvent, attempt, plannedTime);
    animate($('#readout'));
    animate($('#latest button'));
    animate($('#focusFive button'));
    if (Competition.finish(timerEvent, attempt, plannedTime)) return;
    fresh();
  }
  function press(e, id) {
    if (
      !shown() ||
      held !== null ||
      !scramble ||
      performance.now() < blockUntil ||
      document.querySelector('dialog[open]')
    )
      return;
    if (stage === 'running') {
      if (wire()) return;
      const elapsed = Math.max(0, Math.floor(now(e) - began));
      if (splitting() && splits.length < 3) {
        splits.push(elapsed - splits.reduce((sum,n) => sum+n,0));
        showSplits(splits);
        hint(splits.length === 3 ? 'Tap or press space to finish' : 'Tap or press space after ' + cfopSteps[splits.length]);
        return;
      }
      finish(elapsed, penalty, typeof id === 'string' ? 'Keyboard' : 'Touch');
      return;
    }
    if (wire() && (!device || !armed || !useInspection() || busy())) return;
    TimerAudio.unlock();
    held = id;
    if (useInspection() && stage === 'idle') {
      inspect(now(e));
      return;
    }
    if (navigator.wakeLock)
      navigator.wakeLock
        .request('screen')
        .then((lock) => {
          if (busy()) wake = lock;
          else lock.release();
        })
        .catch(() => {});
    previous = now(e);
    phase('holding');
    hint('Keep holding…');
    const ready = () => {
      phase('ready');
      hint('Ready · release to start');
    };
    if (db.hold === 0) ready();
    else hold = setTimeout(ready, db.hold ?? 300);
  }
  function release(e, id) {
    if (!shown() || held !== id) return;
    held = null;
    clearTimeout(hold);
    if (stage === 'inspection') return;
    if ((stage === 'ready' || stage === 'holding') && now(e) - previous >= (db.hold ?? 300))
      startRun(now(e));
    else if (inspected) {
      phase('inspection');
      hint('Hold, then release to start · Esc to cancel');
    } else cancel();
  }
  function pauseDevice() {
    if (!device || !shown()) return;
    device = false;
    armed = false;
    stackmat.close();
    $('#wirestate').textContent = 'Disconnected';
    $('[data-t="wire"]').textContent = 'Connect Stackmat';
    cancel();
  }
  function connect() {
    TimerAudio.unlock();
    if (device) {
      pauseDevice();
      return;
    }
    device = true;
    armed = false;
    lastWire = 0;
    stackmat.connect(
      db.audioInput,
      (statusText, on) => {
        if (!shown()) return;
        device = on;
        $('#wirestate').textContent = statusText;
        $('[data-t="wire"]').textContent = on ? 'Disconnect' : 'Connect Stackmat';
        if (!on) cancel();
        hint(message());
      },
      ({ head, ms }) => {
        if (!shown() || !device || !scramble || document.querySelector('dialog[open]')) return;
        if (!ms) {
          if (stage === 'running') cancel();
          armed = true;
          lastWire = 0;
          $('#wirestate').textContent = 'Connected · receiving timer data';
          if (stage === 'idle') hint(head === 'A' ? 'Ready · lift hands' : message());
          return;
        }
        if (!armed) return;
        if (stage !== 'running') {
          if (useInspection() && stage !== 'inspection') {
            armed = false;
            hint('Reset and begin inspection first');
            return;
          }
          startRun(performance.now());
          if (stage !== 'running') return;
        }
        read(db.blind ? '•••' : format(ms));
        Competition.race(ms, db.blind);
        BotCube.sync(ms);
        if (head === 'S' || (ms === lastWire && head !== ' ')) finish(ms, penalty, 'Stackmat');
        lastWire = ms;
      },
    );
  }

  function customScramble(){
    if(Competition.inProgress())return;
    const info=eventInfo(timerEvent);
    dialog('Custom scramble',`<form id="customForm">
      <label>${info.name}<textarea id="customMoves" autofocus required maxlength="5000" rows="4" spellcheck="false" placeholder="Paste or enter moves"></textarea></label>
      <p>${info.size?'Separate moves with spaces. Use a prime for counterclockwise turns.':eventNotes[timerEvent]}</p>
      <div id="customPreview" aria-live="polite"></div>
      <button class="primary">Use scramble</button></form>`);
    const input=$('#customMoves'),preview=$('#customPreview');
    input.oninput=()=>{
      input.setCustomValidity('');
      const moves=normalizeScramble(input.value);
      preview.innerHTML=moves&&info.size?net(moves):'';
    };
    $('#customForm').onsubmit=e=>{
      e.preventDefault();
      const moves=normalizeScramble(input.value);
      if(!moves){
        input.setCustomValidity('Check the moves and spacing for '+info.short+'.');
        input.reportValidity();
        return;
      }
      ticket++;
      const list=trail();
      list.items.splice(list.index+1,Infinity,moves);
      if(list.items.length>100)list.items.shift();
      list.index=list.items.length-1;
      modal.close();
      showScramble(moves);
    };
  }
  function manual() {
    dialog(
      'Enter solve time',
      `<form id="manualForm"><label>Seconds or minutes and seconds<input id="manualValue" autofocus placeholder="12.34 or 1:02.345" required autocomplete="off"></label><label>Penalty<select id="manualPenalty"><option value="0">None</option><option value="2000">+2</option><option value="-1">DNF</option></select></label><button class="primary">Save solve</button></form>`,
    );
    $('#manualForm').onsubmit = (e) => {
      e.preventDefault();
      const input = $('#manualValue'),
        m = input.value.trim().match(/^(?:(\d{1,3}):)?(\d{1,5})(?:[.,](\d{1,3}))?$/);
      const ms =
        m && (Number(m[1] || 0) * 60 + Number(m[2])) * 1000 + Number((m[3] || '').padEnd(3, '0'));
      if (!ms || ms > 86400000 || (m[1] && Number(m[2]) >= 60)) {
        input.setCustomValidity('Enter a positive time, for example 12.345');
        input.reportValidity();
        return;
      }
      modal.close();
      finish(ms, Number($('#manualPenalty').value), 'Manual');
    };
    $('#manualValue').oninput = (e) => e.target.setCustomValidity('');
  }
  function click(e) {
    const button = e.target.closest('[data-t]');
    if (button?.dataset.t === 'cancel-inspection' && stage === 'inspection') return cancelInspection();
    if (!button || busy()) return;
    const k = button.dataset.t;
    button.blur();
    if (k === 'custom') return customScramble();
    if (k === 'sessions') Solves.sessions(timerEvent);
    if (k === 'expand') fullscreen(!document.body.classList.contains('focus-timer'));
    if (k === 'wire') connect();
    if (k === 'cfop' && canSplit()) {
      db.cfop = !db.cfop;
      persist();
      button.setAttribute('aria-pressed', String(db.cfop));
      update();
    }
    if (k === 'inspect') {
      db.inspect = !inspectionPreference();
      persist();
      button.setAttribute('aria-pressed', String(useInspection()));
      hint(message());
    }
    if (k === 'previous') browse(-1);
    if (k === 'skip') browse(1);
    if (k === 'delete') Solves.deleteLatest(timerEvent);
    if (k === 'plus' || k === 'dnf') {
      const r = Solves.visibleRows(timerEvent).at(-1);
      if (r) Solves.togglePenalty(timerEvent, r.id, k === 'plus' ? 2000 : -1);
    }
    if (k === 'edit' || k === 'row') {
      const row = Solves.visibleRows(timerEvent).at(-1 - Number(button.dataset.index || 0));
      if (row) Solves.edit(timerEvent, row.id);
    }
    if (!scramble) return;
    if (k === 'copy') copy(scramble);
    if (k === 'manual') manual();
    if (k === 'view')
      dialog(
        'Scramble preview',
        `<div class="net-large">${net(scramble)}</div>${eventInfo(timerEvent).size ? '<p>White on top · green in front</p>' : ''}<p>${Solves.clean(scramble)}</p>`,
      );
  }
  document.addEventListener('keydown', (e) => {
    if (e.isComposing || e.target.isContentEditable || e.target.closest('input,textarea,select:not(#solve-sort)')) return;
    if ((active || page === 'history') && !busy() && e.key.toLowerCase() === 't' &&
        !e.ctrlKey && !e.metaKey && !e.altKey &&
        !document.querySelector('dialog[open], [data-fold][aria-expanded=true]')) {
      e.preventDefault();
      if (!e.repeat) {
        Solves.toggleToday();
        if (active) update();
      }
      return;
    }
    if ((active || page === 'history') && !busy() && (e.ctrlKey || e.metaKey) &&
        !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'z' &&
        !document.querySelector('dialog[open], [data-fold][aria-expanded=true]') &&
        !e.target.isContentEditable && !e.target.closest('input,textarea,select')) {
      e.preventDefault();
      if (!e.repeat) Solves.deleteLatest(timerEvent);
      return;
    }
    if (!active || document.querySelector('dialog[open]')) return;
    // AltGr can arrive as Ctrl+Alt on Windows.
    const alt = e.key === 'Alt' || e.key === 'AltGraph' || e.code === 'AltLeft' || e.code === 'AltRight';
    if (e.metaKey || ((e.ctrlKey || e.altKey) && !alt)) return;
    if (e.key === 'Escape') {
      if (e.repeat) return;
      if (inspected && stage !== 'running') {
        e.preventDefault();
        cancelInspection();
      } else if (busy()) cancel();
      else if (document.body.classList.contains('focus-timer')) fullscreen(false);
      return;
    }
    if (document.querySelector('[data-fold][aria-expanded=true]')) return;
    if (!e.shiftKey && !e.target.closest('select')) {
      if (e.key === 'Backspace') {
        e.preventDefault();
        if (!e.repeat && stage === 'running')
          finish(wire() ? lastWire : now(e) - began, -1, wire() ? 'Stackmat' : 'Keyboard');
        return;
      }
      const action = timerKeys.get(e.key.toLowerCase());
      if (action && (!busy() || action === 'expand')) {
        e.preventDefault();
        if (e.repeat) return;
        if (action === 'expand') fullscreen(!document.body.classList.contains('focus-timer'));
        else document.querySelector(`#timerApp [data-t="${action}"]`)?.click();
        return;
      }
    }
    if (stage === 'running' && (alt || /^[aghjk;',.cvbnm]$/i.test(e.key))) {
      e.preventDefault();
      if (!e.repeat) press(e, e.code);
      return;
    }
    if (e.code !== 'Space' || e.target.matches('button,a')) return;
    e.preventDefault();
    if (!e.repeat) press(e, 'Space');
  });
  document.addEventListener('keyup', (e) => {
    if (active && e.code === 'Space') release(e, 'Space');
  });
  window.addEventListener('blur', () => {
    if (active && ['holding', 'ready'].includes(stage)) cancel();
  });
  document.addEventListener('visibilitychange', () => {
    if (active && document.hidden && busy()) {
      cancel();
      toast('Attempt cancelled when the timer was hidden.');
    }
  });
  window.addEventListener('solveschange', update);
  return { mount, leave, pauseDevice, inspectionPreference };
})();
