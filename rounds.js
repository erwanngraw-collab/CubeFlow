// Each block of five attempts is one competition round, including any DNFs.
window.Rounds = (() => {
  function result(rows, target) {
    const average = Solves.avg(rows, 5);
    if (rows.length < 5) return {average, ms: null, hit: false};
    const sorted = rows.slice(-5).map(Solves.score).sort((a, b) => a - b);
    const mean = (sorted[1] + sorted[2] + sorted[3]) / 3;
    // Compare the published result, with the same precision as Solves.duration.
    const unit = mean >= 600000 ? 1000 : 10;
    const ms = Math.round(mean / unit) * unit;
    return {average, ms, hit: Number.isFinite(ms) && ms <= target};
  }

  function renderRound(rows, number, outcome) {
    const complete = rows.length === 5;
    const hit = outcome.hit;
    const status = !complete ? rows.length + ' / 5 attempts' :
      hit ? 'Target met' : outcome.ms === Infinity ? 'DNF' : 'Over target';
    const times = Array.from({length:5}, (_, i) =>
      `<span class="${rows[i] ? '' : 'cr-pending'}">${Solves.format(rows[i])}</span>`).join('');
    return `<div class="cr-round">
      <b>Round ${number}</b>
      <div class="cr-times" aria-label="Attempts">${times}</div>
      <span class="cr-state ${hit ? 'cr-hit' : ''}">${status}</span>
      <b class="cr-score">${complete ? outcome.average : '—'}</b>
    </div>`;
  }

  function html(size) {
    const session = Solves.session(size);
    if (session.kind !== 'sim') return '';
    const rows = Solves.rows(size);
    const completed = Math.floor(rows.length / 5);
    let hits = 0, best = null;
    const rounds = [];
    for (let i = Math.ceil(rows.length / 5) - 1; i >= 0; i--) {
      const group = rows.slice(i * 5, i * 5 + 5);
      const outcome = result(group, session.target);
      if (outcome.hit) hits++;
      if (outcome.ms != null && (!best || outcome.ms < best.ms)) best = outcome;
      rounds.push(renderRound(group, i + 1, outcome));
    }
    return `<section class="sv-panel cr-panel" aria-label="Comp Sim rounds">
      <div class="sv-flex"><h2>Comp Sim rounds</h2>
        <b class="cr-target">Target ≤ ${Solves.duration(session.target)}</b>
      </div>
      <div class="cr-summary">
        <span>Rounds completed <b>${completed}</b></span>
        <span>Target met <b>${hits} / ${completed}</b></span>
        <span>Best Ao5 <b>${best?.average ?? '—'}</b></span>
      </div>
      ${rounds.length ? rounds.slice(0,3).join('') :
        '<p>Complete five attempts to get your first round average. The fastest and slowest times are dropped.</p>'}
      ${rounds.length > 3 ? `<details><summary>Earlier rounds (${rounds.length - 3})</summary>
        <div class="cr-archive">${rounds.slice(3).join('')}</div></details>` : ''}
    </section>`;
  }
  return {html, result};
})();
