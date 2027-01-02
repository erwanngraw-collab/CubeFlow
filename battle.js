const Battle = (() => {
  const key = 'cubeflow.battle.v1';
  const matches = {};
  for (const size of eventIds) {
    matches[size] = { pace: 60, profile: 0, rounds: [] };
    try {
      const saved = JSON.parse(localStorage.getItem(key + size));
      if (Number.isFinite(saved?.pace) && Array.isArray(saved.rounds) &&
          saved.rounds.every(r => Number.isFinite(r.ms) && Number.isFinite(r.bot) && Number.isFinite(r.penalty)))
        matches[size] = saved;
    } catch {}
  }
  let active;
  function save(size) {
    try { localStorage.setItem(key + size, JSON.stringify(matches[size])); }
    catch { toast('Battle results are available for this visit only.'); }
  }
  const result = r => ['Win', 'Tie', 'Loss'][1 + Math.sign(Solves.score(r) - r.bot)];
  const time = ms => Solves.format({ ms, penalty: 0 });
  function totals(rounds) {
    const counts = { Win: 0, Tie: 0, Loss: 0 };
    for (const round of rounds) counts[result(round)]++;
    return counts;
  }
  function mount() {
    const page = $('#battle-page');
    const { pace, rounds } = matches[timerEvent];
    const counts = totals(rounds);
    const playing = active === timerEvent;
    let profile = matches[timerEvent].profile ?? 1;
    page.innerHTML = `
      <div class="sim-head"><h1>Casual battle</h1><span class="sim-eyebrow">${icon('cube')} ${eventInfo(timerEvent).name}</span></div>
      <form id="battle-setup">
        <h2>Choose your opponent</h2>
        <p>One timed solve per round · Unlimited rounds · No rating changes</p>
        ${Competition.lineup(profile)}
        <label>Simulated pace (seconds)<input id="battle-pace" type="number" required min="1" max="540" step="0.01" value="${pace}"></label>
        <p>Adjust the pace or use the preset. A DNF loses the round. Manual entries are skipped.</p>
        <button class="primary">${icon('play')} Start battle</button>
        ${playing ? '<button type="button" data-act="page:timer">Resume</button><button type="button" id="battle-stop">End battle</button>' : ''}
      </form>
      <section>
        <h2>${playing || rounds.length ? (playing ? 'Current' : 'Last')+' battle · '+Competition.bots[profile].name+' · '+pace+'s' : 'Scoreboard'}</h2>
        <div class="battle-scores">${[['Wins',counts.Win],['Losses',counts.Loss],['Ties',counts.Tie],
          ['Win rate',rounds.length ? Math.round(100 * counts.Win / rounds.length) + '%' : '—']]
          .map(([label,n]) => `<div>${label}<b>${n}</b></div>`).join('')}</div>
        ${rounds.length ? `<table><thead><tr><th>Round</th><th>You</th><th>Bot</th><th>Result</th></tr></thead>
          <tbody>${rounds.slice(-10).reverse().map((r,i) =>
            `<tr><td>${rounds.length-i}</td><td>${Solves.format(r)}</td><td>${time(r.bot)}</td><td>${result(r)}</td></tr>`).join('')}</tbody></table>`
          : '<p>Complete a round to see your results.</p>'}
      </section>`;
    const input = $('#battle-pace');
    const choices = page.querySelectorAll('[data-pace]');
    const highlight = () => choices.forEach((button,i) =>
      button.setAttribute('aria-pressed', i === profile));
    choices.forEach((button,i) => button.onclick = () => {
      input.value = button.dataset.pace;
      profile = i;
      highlight();
    });
    highlight();
    if (playing) $('#battle-stop').onclick = () => { active = null; mount(); };
    $('#battle-setup').onsubmit = e => {
      e.preventDefault();
      if (rounds.length && !confirm('Start a fresh battle? This replaces the previous battle results. Your solve history stays intact.')) return;
      active = timerEvent;
      matches[timerEvent] = { pace: input.valueAsNumber, profile, rounds: [] };
      save(timerEvent);
      navigate('timer');
    };
  }
  function timer() {
    if (!active || active !== timerEvent || !$('#timerApp')) return;
    let badge = $('#battle-badge');
    if (!badge) {
      badge = document.createElement('button');
      badge.id = 'battle-badge';
      badge.dataset.act = 'page:battle';
      badge.setAttribute('aria-live', 'polite');
      $('.time-stage').prepend(badge);
    }
    const { pace, rounds } = matches[timerEvent];
    const last = rounds.at(-1);
    const { Win, Loss } = totals(rounds);
    const profile = matches[timerEvent].profile ?? 1;
    badge.innerHTML = Competition.portrait(profile);
    badge.append(Competition.bots[profile].name + (last ? ` · ${time(last.bot)} · ${result(last)} · You ${Win} – ${Loss} Bot` : ` · ${pace}s pace`));
  }
  function opponent(){
    if(active !== timerEvent) return null;
    const {profile=1,pace,rounds}=matches[active];
    return {profile,pace,round:rounds.length};
  }
  function finish(size, attempt, plannedTime) {
    if (active !== size || attempt.source === 'Manual') return;
    const { pace, rounds } = matches[size];
    const { id, ms, penalty } = attempt;
    const bot = plannedTime ?? Competition.botTime(matches[size].profile ?? 1, pace, rounds.length);
    rounds.push({ id, ms, penalty, bot });
    save(size);
    timer();
  }
  function undo(id) {
    for (const size of eventIds) {
      const { rounds } = matches[size];
      const i = rounds.findIndex(r => r.id === id);
      if (i < 0) continue;
      rounds.splice(i, 1);
      save(size);
      timer();
    }
  }
  window.addEventListener('solveschange', ({ detail: { size } }) => {
    const rounds = matches[size]?.rounds;
    if (!rounds?.length) return;
    const rows = new Map(Solves.rows(size).map(r => [r.id, r]));
    let changed = false;
    for (const r of rounds) {
      const row = rows.get(r.id);
      if (row && (row.penalty !== r.penalty || row.ms !== r.ms)) {
        r.ms = row.ms;
        r.penalty = row.penalty;
        changed = true;
      }
    }
    if (changed) { save(size); timer(); }
  });
  function removeAttempts(size,rows) {
    const match=matches[size];
    if (!match.rounds.length) return;
    const ids=new Set(rows.map(r=>r.id));
    const remaining=match.rounds.filter(r=>!ids.has(r.id));
    if (remaining.length===match.rounds.length) return;
    match.rounds=remaining;
    save(size);
  }
  return { mount, timer, opponent, finish, undo, removeAttempts, stop:()=>{active=null} };
})();
