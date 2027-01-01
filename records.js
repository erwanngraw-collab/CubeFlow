window.TimerRecords = (() => {
  // Compare the official displayed times, so a rounding tie never triggers a PB.
  function seconds(value) {
    if (value === 'DNF' || value === '—') return Infinity;
    return value.split(':').reduce((sum, part) => sum * 60 + Number(part), 0);
  }

  function forecast(rows, target) {
    const four = rows.slice(-4);
    const next = (ms, penalty = 0) => Solves.avg([...four, {ms, penalty}], 5);
    const fast = next(0), slow = next(0, -1);
    const range = fast === slow ? fast : fast + ' – ' + slow;
    function needed(limit) {
      if (seconds(fast) >= limit) return 'out of reach';
      if (seconds(slow) < limit) return 'guaranteed';
      if (seconds(next(86400000)) < limit) return 'any finish';
      // Search scored times through the same rounding and trimming used in history.
      let lo = 0, hi = 86400000;
      while (hi - lo > 1) {
        const mid = Math.floor((lo + hi) / 2);
        if (seconds(next(mid)) < limit) lo = mid;
        else hi = mid;
      }
      return '≤ ' + Solves.format({ms:lo, penalty:0});
    }
    const pb = seconds(Solves.best(rows.map(Solves.score), 5));
    const bonus = Number.isFinite(pb) && seconds(fast) < pb ? ' · PB ' + needed(pb) : '';
    return {range, result:needed(target) + bonus};
  }

  function update() {
    const output = document.querySelector('#nextAo5');
    if (!output) return;
    const rows = Solves.rows(timerEvent);
    output.hidden = eventInfo(timerEvent).count !== 5 || rows.length < 4;
    if (output.hidden) return;
    const input = output.querySelector('input');
    if (!input.validity.valid) return;
    const {range, result} = forecast(rows, input.valueAsNumber);
    output.querySelector('div').textContent = 'Next Ao5  ' + range;
    output.querySelector('output').textContent = result;
  }

  function mount() {
    const totals = document.querySelector('#totals');
    if (!totals || document.querySelector('#nextAo5')) return;
    totals.insertAdjacentHTML('afterend', `<div id="nextAo5" hidden>
      <div></div><label>Sub-<input type="number" required min="0.01" max="86400" step="0.01" value="10" aria-label="Ao5 target in seconds"></label>
      <output></output></div>`);
    const input = document.querySelector('#nextAo5 input');
    const key = 'cubeflow.nextAo5.' + timerEvent;
    try { input.value = localStorage.getItem(key) || 10; } catch {}
    if (!input.validity.valid) input.value = 10;
    input.oninput = () => {
      if (input.validity.valid) update();
      else document.querySelector('#nextAo5 output').textContent = 'Enter target seconds';
    };
    input.onchange = () => {
      if (!input.validity.valid) input.value = 10;
      try { localStorage.setItem(key, input.value); } catch {}
      update();
    };
    input.onkeydown = e => { if (e.key === 'Enter') input.blur(); };
  }

  function finish(event, attempt) {
    const app = document.querySelector('#timerApp');
    const rows = Solves.rows(event);
    if (!app || rows.at(-1)?.id !== attempt.id) return;
    const prior = rows.slice(0, -1).map(Solves.score);
    const records = [];
    for (const n of [1, eventInfo(event).count, 12, 100]) {
      if (rows.length < n) continue;
      const value = Solves.avg(rows, n);
      if (seconds(value) < seconds(Solves.best(prior, n))) {
        const label = n === 1 ? 'Single' : n === 3 ? 'Mo3' : 'Ao' + n;
        records.push(label + ' ' + value);
      }
    }
    if (!records.length) return;
    const badge = document.createElement('div');
    badge.id = 'sessionPB';
    badge.setAttribute('role', 'status');
    app.append(badge);
    badge.textContent = '✦ Session PB · ' + records.join(' · ');
    setTimeout(() => badge.remove(), 3400);
  }

  window.addEventListener('solveschange', () => document.querySelector('#sessionPB')?.remove());
  return {mount, update, finish};
})();
