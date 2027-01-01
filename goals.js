(() => {
  const key = 'cubeflow.goals.2027';
  let goals = [
    {type:'single', size:3, target:15},
    {type:'ao5', size:3, target:10}
  ];
  let warning = '';
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(saved)) goals = saved;
  } catch { warning = 'Saved goals could not be read.'; }

  // Compare official rounded results, including +2 and DNF, just as in history.
  function best(size, n) {
    if (Solves.session(size).kind === 'play') return {seconds: Infinity, display: '—'};
    const rows = Solves.rows(size).filter(r => new Date(r.date).getFullYear() === 2027);
    let seconds = Infinity, display = '—';
    for (let end = n; end <= rows.length; end++) {
      const result = Solves.avg(rows.slice(end - n, end), n);
      const time = result.split(':').reduce((total, part) => total * 60 + Number(part), 0);
      if (time < seconds) { seconds = time; display = result; }
    }
    return {seconds, display};
  }

  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(goals));
      warning = '';
    } catch { warning = 'Changes are only saved for this visit. Check browser storage.'; }
    update();
  }

  function update() {
    const page = document.querySelector('#goals-page');
    if (!page) return;
    const list = page.querySelector('ul');
    if (!list) return;
    const results = {};
    let complete = 0;
    list.replaceChildren();
    goals.forEach((goal, i) => {
      const item = document.createElement('li');
      item.innerHTML = '<label><input type="checkbox"><span><strong></strong><small></small></span></label><button type="button">Remove</button>';
      const check = item.querySelector('input');
      let title = goal.text;
      let detail = 'Custom goal';
      if (goal.type === 'custom') {
        check.checked = goal.done;
        check.onchange = () => {
          goal.done = check.checked;
          save();
          list.children[i].querySelector('input').focus();
        };
      } else {
        const {size, type, target} = goal;
        const single = type === 'single';
        const pb = results[size + type] ??= best(size, single ? 1 : 5);
        title = size + '×' + size + ' · Sub-' + target + (single ? ' single' : ' Ao5');
        detail = Solves.name(size) + ' · Best ' + pb.display;
        check.disabled = true;
        check.checked = pb.seconds < target;
      }
      if (check.checked) complete++;
      item.querySelector('strong').textContent = title;
      item.querySelector('small').textContent = detail;
      const remove = item.querySelector('button');
      remove.setAttribute('aria-label', 'Remove ' + title);
      remove.onclick = () => { goals.splice(i, 1); save(); };
      list.append(item);
    });
    page.querySelector('output').textContent = goals.length ? complete + ' of ' + goals.length + ' complete' : 'Add your first goal';
    const bar = page.querySelector('progress');
    bar.max = goals.length || 1;
    bar.value = complete;
    page.querySelector('[role=alert]').textContent = warning;
  }

  window.renderGoals = () => {
    const page = document.querySelector('#goals-page');
    page.innerHTML = `
      <h1>2027 Goals</h1>
      <p>Time goals update automatically using 2027 solves in each puzzle’s active session. Check off custom goals yourself.</p>
      <form>
        <select aria-label="Goal type"><option value="single">Sub-time single</option><option value="ao5">Sub-time Ao5</option><option value="custom">Custom goal</option></select>
        <select aria-label="Puzzle"><option value="3">3×3</option><option value="2">2×2</option></select>
        <input type="number" min="0.01" step="0.01" placeholder="Seconds" aria-label="Target in seconds" required>
        <input type="text" maxlength="120" pattern=".*\\S.*" placeholder="Learn full PLL" aria-label="Custom goal" required disabled hidden>
        <button class="primary">Add goal</button>
      </form>
      <div role="alert"></div>
      <output></output>
      <progress aria-label="Goals completed"></progress>
      <ul></ul>`;
    const form = page.querySelector('form');
    const [type, puzzle, target, custom] = form.elements;
    type.onchange = () => {
      const manual = type.value === 'custom';
      puzzle.hidden = target.hidden = target.disabled = manual;
      custom.hidden = custom.disabled = !manual;
    };
    form.onsubmit = e => {
      e.preventDefault();
      goals.push(type.value === 'custom'
        ? {type:'custom', text:custom.value.trim(), done:false}
        : {type:type.value, size:Number(puzzle.value), target:target.valueAsNumber});
      custom.value = target.value = '';
      save();
    };
    update();
  };
  window.addEventListener('solveschange', update);
})();
