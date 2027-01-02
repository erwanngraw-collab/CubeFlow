$('#site-loading').remove();
const banner = $('#storage-banner');
try { banner.hidden = !!localStorage.getItem('cfStorageNotice'); }
catch { banner.hidden = false; }
banner.querySelector('button').onclick = () => {
  banner.hidden = true;
  try { localStorage.setItem('cfStorageNotice','1'); } catch {}
};

const backTop = $('#back-top');
const reading = $('#reading-progress');
function updateScroll() {
  const height = document.documentElement.scrollHeight - innerHeight;
  reading.style.transform = 'scaleX(' + (height > 0 ? Math.min(1, Math.max(0, scrollY / height)) : 0) + ')';
  backTop.hidden = scrollY < 320;
}
window.addEventListener('scroll', updateScroll, {passive:true});
window.addEventListener('resize', updateScroll);
new ResizeObserver(updateScroll).observe(document.body);
backTop.onclick = () => {
  main.focus({preventScroll:true});
  window.scrollTo({top:0, behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
};
$('.skip-main').onclick = e => {
  e.preventDefault();
  main.focus();
  main.scrollIntoView();
};

function siteSearch() {
  const links = [
    ['Timer','page:timer'], ['Algorithms','page:library'], ['Settings','settings'],
    ['History','page:history'], ['Statistics','page:statistics'], ['Saved algorithms','page:saved'],
    ['Learning progress','page:progress'], ['Custom practice','page:trainer'],
    ['Achievement badges','page:badges'], ['Daily quests','page:quests'],
    ['Practice streaks','page:streaks'], ['2027 Goals','page:goals'], ['Casual battle','page:battle'],
    ...[['training',Training.modes],['competition',Competition.modes],['statistics',Statistics.panels]]
      .flatMap(([key,items]) => items.map(([id,label]) => [label,key+':'+id]))
  ];
  dialog('Search CubeFlow', `<input id="site-query" type="search" aria-label="Search CubeFlow" placeholder="Pages, puzzles, cases or moves" autocomplete="off">
    <div id="site-results" aria-live="polite"></div>`);
  const input = $('#site-query'), list = $('#site-results');
  function render() {
    const q = norm(input.value).replaceAll('×','x');
    const moves = compactMoves(input.value);
    const results = [];
    for (const [title,key] of links) {
      if (norm(title).includes(q)) results.push([title,'Page',() => action(key, input)]);
    }
    if (q) for (const {id,short} of algorithmEvents) {
      const {cases,labels} = sections[id];
      function open(set,c) {
        loadSection(id);
        try { localStorage.setItem('cubeflowPuzzle', id); } catch {}
        db.set = tab = set;
        persist();
        navigate('library');
        if (c) detail(c);
      }
      const prefix = norm(short).replaceAll('×','x');
      for (const [set,label] of Object.entries(labels)) {
        if ((prefix+norm(set+' '+label)).includes(q))
          results.push([set,short+' · '+label,() => open(set)]);
      }
      for (const c of cases) {
        const text = searchText(c);
        if (text.labels.includes(q) || (prefix+norm(c.name)).includes(q) ||
            (moves && text.moves.includes(moves)))
          results.push([c.name,short+' · '+c.set+' · '+c.group,() => open(c.set,c)]);
      }
    }
    list.replaceChildren();
    list.scrollTop = 0;
    if (!results.length) list.textContent = 'No matches. Try another name or move sequence.';
    let shown = 0;
    function append() {
      for (const [title,context,go] of results.slice(shown,shown+30)) {
        const row = document.createElement('button');
        const caption = document.createElement('small');
        caption.textContent = context;
        row.append(title,caption);
        row.onclick = () => { modal.close(); go(); };
        list.append(row);
        shown++;
      }
      if (shown < results.length) {
        const more = document.createElement('button');
        more.textContent = 'Show more results';
        more.onclick = () => { more.remove(); append(); };
        list.append(more);
      }
    }
    append();
  }
  input.oninput = render;
  input.onkeydown = e => {
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault();
      list.querySelector('button')?.click();
    }
  };
  render();
  input.focus();
}
