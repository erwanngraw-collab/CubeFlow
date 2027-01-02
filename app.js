'use strict';
const $ = (s) => document.querySelector(s),
  main = $('#main'),
  modal = $('#modal');
const paths = {
  shrink: 'M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3',
  refresh: 'M3 5v5h5m-5 0a9 9 0 0 1 16-4m2 13v-5h-5m5 0a9 9 0 0 1-16 4',
  book: 'M12 6C9 4 6 4 2 4v15q6-1 10 1 4-2 10-1V4c-4 0-7 0-10 2v14',

  timer: 'M10 2h4M12 2v3M18 7l2-2M12 14l3-4M3.8 13.5a8.2 8.2 0 1 0 16.4 0 8.2 8.2 0 1 0-16.4 0',
  history: 'M3 4v5h5M3 9a9 9 0 1 1 1 8M12 7v6l3 2',
  shuffle: 'M3 6h3c4 0 8 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3',
  expand: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  enter: 'M3 5h18v14H3zM6 9h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M6 12h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M8 15h8',
  stats: 'M3 18l7-7 4 4 7-9m-6 0h6v6',
  layers: 'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  trainer2: 'M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0M8 12a4 4 0 1 0 8 0 4 4 0 0 0-8 0',
  skip: 'M5 5l10 7-10 7zM19 5v14',

  library: 'M4 4v16M9 4v16M14 5l6 14',
  trainer: 'M9 2h6M12 6v-4m6 6 2-2m-8 8 3-4M4 14a8 8 0 1 0 16 0 8 8 0 1 0-16 0',
  progress: 'M4 19V12M10 19V5M16 19V9M22 19V3',
  bookmark: 'M6 3h12a1 1 0 0 1 1 1v17l-7-5-7 5V4a1 1 0 0 1 1-1z',
  settings:
    'M9 4l1-2h4l1 2 2 1 2-.2 2 3.5-1 2v3.5l1 2-2 3.4-2-.2-2 1-1 2h-4l-1-2-2-1-2 .2-2-3.4 1-2v-3.5l-1-2 2-3.5L7 5zM8.6 12a3.4 3.4 0 1 0 6.8 0 3.4 3.4 0 1 0-6.8 0',
  search: 'M17 17l4 4M3 10.5a7.5 7.5 0 1 0 15 0 7.5 7.5 0 1 0-15 0',
  filter: 'M3 7h4m4 0h10M3 17h10m4 0h4M7 5h4v4H7zM13 15h4v4h-4z',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  list: 'M3 5h2m4 0h12M3 12h2m4 0h12M3 19h2m4 0h12',
  play: 'M6 4v16l14-8z',
  pause: 'M8 5v14M16 5v14',
  close: 'M5 5l14 14M5 19 19 5',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  check: 'M4 12l5 5L20 6',
  copy: 'M9 9h12v12H9zM15 6V3H3v12h3',
  rotate: 'M3 4v6h6M3 10a9 9 0 1 1 1 7',
  cube: 'M12 2 2.5 7v10l9.5 5 9.5-5V7zM2.5 7l9.5 5 9.5-5M12 12v10M7 4.6l9.5 5.1v9.8M17 4.6 7.5 9.7v9.8M2.5 12l9.5 5 9.5-5',
  finder: 'M8 3H3v5M16 3h5v5M8 21H3v-5m13 5h5v-5M8 8h8v8H8z',
  help: 'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M9 9a3 3 0 1 1 5 2.3Q12 12 12 14M12 17h.1',
  down: 'M6 9l6 6 6-6',
};
function icon(k) {
  return (
    '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="' +
    (k === 'play' ? 'currentColor' : 'none') +
    '" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="' +
    paths[k] +
    '"/></svg>'
  );
}
const btn = (key, title, action, cls = '') =>
  `<button class="square ${cls}" data-act="${action}" title="${title}" aria-label="${title}">${icon(key)}</button>`;
const algorithmEvents = [3,2,4,5,'sq1','minx','pyram','skewb'].map(eventInfo);
const sections = {
  ...extraPuzzles,
  3: {
    ...threeBundle,
    cases: [...threeBundle.cases,...extendedThreeCases()],
    key: 'cubeflow1',
    labels: {
      F2L: 'First two layers',
      OLL: 'Orientation of the last layer',
      PLL: 'Permutation of the last layer',
      'Advanced F2L': 'Trapped pairs in all four slots',
      WV: 'Winter Variation',
      ZBLL: 'Oriented-edge last layer',
    },
  },
  2: {
    ...twoBundle,
    key: 'cubeflow2x2',
    labels: {
      OLL: 'Orient the top face',
      PBL: 'Permute both layers',
      CLL: 'Solve above a finished layer',
      'EG-1': 'Adjacent swap on bottom',
      'EG-2': 'Diagonal swap on bottom',
    },
  },
};
let puzzle,
  sets,
  labels,
  db,
  warn = false;
function loadSection(size) {
  puzzle = size;
  document.body.classList.toggle('extended-puzzle', !!sections[size].tip);
  const config = sections[size];
  window.CASES = config.cases;
  window.Cube = config.cube;
  sets = Object.keys(config.labels).filter((x) => CASES.some((c) => c.set === x));
  labels = sets.map((x) => config.labels[x]);
  if (!config.db) {
    config.db = { records: {}, history: [], layout: 'grid', set: 'OLL' };
    try {
      Object.assign(config.db, JSON.parse(localStorage.getItem(config.key) || '{}'));
    } catch {
      warn = true;
    }
  }
  db = config.db;
  if (!sets.includes(db.set)) db.set = sets[0];
  document.body.classList.toggle('hide', !!db.hide);
  document.body.classList.toggle('pocket', size === 2);
}
let initial = 3;
try {
  const stored = localStorage.getItem('cubeflowPuzzle');
  initial = algorithmEvents.find(e => String(e.id) === stored)?.id ?? 3;
} catch {}
let timerEvent = initial === 2 ? 2 : 3;
try {
  timerEvent = eventInfo(localStorage.getItem('cubeflowEvent'))?.id ?? timerEvent;
} catch {}
loadSection(initial);
let tab = db.set,
  query = '',
  group = '',
  trapped = '',
  status = '',
  order = '',
  savedOnly = false,
  page = 'library',
  pool = [],
  session = null,
  toastTimer;
function toast(s) {
  const t = $('#toast');
  t.textContent = s;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}
function persist() {
  try {
    localStorage.setItem(sections[puzzle].key, JSON.stringify(db));
  } catch {
    warn = true;
  }
  if (warn) toast('Storage unavailable. Changes last for this visit.');
}
const record = (c) => ({ status: 'New', saved: false, index: 0, ...db.records[c.id] });
function update(c, v) {
  db.records[c.id] = { ...record(c), ...v };
  persist();
  if (Object.keys(v).length === 1 && 'notes' in v) return;
  if (page === 'library') cards(c);
  if (page === 'progress') progress();
  if (page === 'saved') saved(c);
}
const byId = (id) => CASES.find((c) => c.id === id),
  alg = (c) => c.algs[record(c).index],
  count = (set) => CASES.filter((c) => c.set === set).length;
async function copy(s) {
  try {
    await navigator.clipboard.writeText(s);
  } catch {
    const e = document.createElement('textarea');
    e.value = s;
    (document.querySelector('dialog[open]') || document.body).append(e);
    e.select();
    const ok = document.execCommand('copy');
    e.remove();
    if (!ok) {
      prompt('Copy algorithm', s);
      return false;
    }
  }
  toast('Copied to clipboard');
}
function detail(c) {
  showDetail(c, {
    get: () => record(c),
    set: (v) => update(c, v),
    copy,
    icon,
    practice: () => start([c]),
  });
}
function clear() {
  query = group = trapped = status = order = '';
  savedOnly = false;
}
function puzzleIcon(id) {
  // Use a face-on Megaminx and the Skewb's diagonal cuts at menu scale.
  if (id === 'minx') return sections[id].cube.diagram({set:'EP',algs:['']});
  if (id !== 'skewb' && typeof id !== 'number') return sections[id].cube.view('',0);
  const faces = [['#ffdf43','matrix(.6 .34 -.6 .34 20 1.6)'],['#47d681','matrix(.6 .34 0 .68 2 11.8)'],['#ff9038','matrix(.6 -.34 0 .68 20 22)']];
  const stickers = id === 'skewb'
    ? '<rect width="30" height="30"/><path d="M15 0 30 15 15 30 0 15Z" stroke-width="1.7"/>'
    : Array.from({length:id*id}, (_,i) =>
      `<rect x="${i%id*30/id}" y="${Math.floor(i/id)*30/id}" width="${30/id}" height="${30/id}" rx=".65"/>`).join('');
  return `<svg data-cube-art viewBox="0 0 40 44" aria-hidden="true">${faces.map(([color,transform])=>
    `<g transform="${transform}" fill="${color}" stroke="#101522" stroke-width="1.1">${stickers}</g>`).join('')}</svg>`;
}
let statsPanel = '';
function navigate(p, panel = '') {
  if (p !== 'timer') Competition.pause();
  stopLoadingCards();
  statsPanel = panel;
  Timer.leave();
  stackmat.close();
  session = null;
  page = p;
  modal.close();
  clear();
  window.scrollTo(0, 0);
  const navItem = (x, k, label) =>
    `<button data-act="page:${x}" class="${p === x && !statsPanel ? 'active' : ''}">${icon(k)}<span>${label}</span></button>`;
  const learningPage = ['library','saved','progress'].includes(p);
  document.body.dataset.page = p;
  $('#nav').innerHTML =
    navItem('timer', 'timer', 'Timer') +
    `<button data-act="page:library" aria-label="Algorithms" class="${learningPage ? 'active' : ''}">${icon('book')}<span>Algorithms</span><span class="short-label">Algs</span></button>` +
    fold(
      'training',
      icon('layers') + '<span>Training</span>',
      Training.modes.map(([id,title,glyph]) =>
        `<button data-act="training:${id}" class="${p==='training' && panel===id?'active':''}">${icon(glyph)}<span>${title}</span></button>`
      ).join('') + navItem('trainer','trainer2','Custom practice'),
      ['training','trainer'].includes(p) ? 'current' : '',
    ) +
    navItem('history', 'history', 'History') +
    fold(
      'statistics',
      icon('stats') + '<span>Stats</span>',
      navItem('statistics', 'stats', 'Overview') + navItem('history', 'history', 'History') +
        Statistics.panels.map(([id, title, glyph]) =>
          `<button data-act="statistics:${id}" class="${statsPanel === id ? 'active' : ''}">${icon(glyph)}<span>${title}</span></button>`
        ).join(''),
      p === 'statistics' ? 'current' : '',
    ) +
    fold(
      'more',
      '<span>More</span>',
      '<strong>Progress</strong>' +
      navItem('badges','bookmark','Achievement badges') +
      navItem('quests','check','Daily quests') +
      navItem('streaks','history','Practice streaks') +
      navItem('goals','trainer2','2027 Goals') +
      '<strong>Compete</strong>' +
      navItem('battle', 'shuffle', 'Casual battle') +
        Competition.modes.map(([id,title,glyph]) =>
          `<button data-act="competition:${id}" class="${panel === id ? 'active' : ''}">${icon(glyph)}<span>${title}</span></button>`
        ).join('') +
      `<button data-act="help">${icon('help')}${p === 'timer' ? 'Timer guide' : 'Notation guide'}</button>`,
      ['badges','quests','streaks','goals','battle','competition'].includes(p) ? 'current align-right' : 'align-right',
    );
  const timed = ['timer','history','statistics','battle','competition'].includes(p);
  const selected = timed ? timerEvent : puzzle;
  const choices = timed ? timerEvents : algorithmEvents;
  $('#tools').innerHTML =
    fold(
      'puzzle',
      icon('cube') + eventInfo(selected).short,
      choices.map(({id,name}) =>
        `<button data-act="${timed ? 'event' : 'puzzle'}:${id}" aria-pressed="${selected === id}" title="${name}" aria-label="${name}">${timed ? '' : puzzleIcon(id)}${id==='fto'?'FTO':name}</button>`
      ).join(''),
      'align-right',
    ) + btn('settings', 'Settings', 'settings');
  if (p === 'training') {
    $('#tools').innerHTML = btn('settings', 'Settings', 'settings');
    Training.show(panel);
  }
  if (p === 'timer') {
    Timer.mount();
    Battle.timer();
    Competition.badge();
  }
  if (p === 'goals') {
    main.innerHTML = '<section id="goals-page"></section>';
    window.renderGoals();
  }
  if (['badges','quests','streaks'].includes(p)) {
    $('#tools').innerHTML = btn('settings','Settings','settings');
    Progression.show(p);
  }
  if (p === 'battle') {
    main.innerHTML = '<section id="battle-page"></section>';
    Battle.mount();
  }
  if (p === 'competition') {
    main.innerHTML = '<section id="battle-page" class="competition"></section>';
    Competition.show(panel);
  }
  if (p === 'history') Solves.history(timerEvent);
  if (p === 'statistics') Statistics.show(timerEvent, {panel});
  $('#tools').insertAdjacentHTML('afterbegin', btn('search', 'Search CubeFlow', 'site-search'));
  document.title =
    `Cubeflow · ${p==='training'?'3×3':eventInfo(selected).short} · ` +
    (p === 'library' ? 'Algorithm Library' : p[0].toUpperCase() + p.slice(1));
  if (p === 'library') library();
  if (p === 'trainer') configure();
  if (p === 'progress') progress();
  if (p === 'saved') saved();
}
const shapes = ['U', 'H', 'Pi', 'Sune', 'Anti-Sune', 'T', 'L', 'Oriented'];
const hasShapes = (set) => puzzle === 2 && ['CLL', 'EG-1', 'EG-2'].includes(set);
// Sets without named families use small batches in the library's original order.
function libraryGroups() {
  const rows = CASES.filter(c => c.set === tab);
  const groups = new Map();
  const single = rows.every(c => c.group === rows[0].group);
  if (hasShapes(tab)) for (const name of shapes) groups.set(name, []);
  rows.forEach((c, i) => {
    const first = i - i % 6;
    const name = !single ? c.group : rows.length <= 8 ? c.name :
      `Cases ${first + 1}–${Math.min(first + 6, rows.length)}`;
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(c);
  });
  return groups;
}
let caseGroups;
function shapeBar() {
  caseGroups = libraryGroups();
  const rows = [...caseGroups.values()].flat();
  const tiles = [['',rows], ...caseGroups].map(([name, cases]) => {
    const first = cases[0];
    const diagram = !name ? icon('grid') : hasShapes(tab)
      ? Cube.diagram({...first, set:'OLL'}) : cardDiagram(first,record(first).index);
    const label = puzzle === 3 && tab === 'OLL' && name === 'Edges oriented' ? 'OCLL' : name;
    return `<button data-act="shape:${name}" aria-pressed="${group === name}">
      <span aria-hidden="true">${diagram}</span><b>${label || 'All'}</b><small></small></button>`;
  });
  return `<div class="subset-title">Filter by group <span>Learned / total</span></div>
    <div class="shapes case-groups" role="group" aria-label="Case subsets">${tiles.join('')}</div>`;
}
function learningHeader(action = '') {
  const links = [['library', 'Library'], ['saved', 'Saved'], ['progress', 'Learning progress']];
  const config = sections[puzzle];
  return `<div class="alg-heading"><h1>Algorithms</h1>${action}</div>
    <div class="alg-pages" role="group" aria-label="Algorithm sections">${links.map(([id,name]) =>
    `<button data-act="page:${id}" aria-pressed="${page === id}">${name}</button>`).join('')}</div>
    ${config.tip ? `<div class="puzzle-info"><details><summary>${eventInfo(puzzle).short} notation</summary><p>${config.tip}</p></details></div>` : ''}`;
}
const trappedKinds = ['Both Pieces Trapped', 'Trapped Corner', 'Trapped Edge'];
function trappedFilters() {
  if (tab !== 'Advanced F2L') return '';
  return `<div class="trapped-filters" role="group" aria-label="Trapped pieces">
    ${trappedKinds.map(kind => `<button data-act="trapped:${kind}">
      <span aria-hidden="true"></span><b>${kind}</b><small></small>
    </button>`).join('')}
  </div>`;
}
function updateTrappedFilters() {
  document.querySelectorAll('.trapped-filters button').forEach((button,i) => {
    const kind = trappedKinds[i];
    const rows = CASES.filter(c => c.set === tab && c.kind === kind && (!group || c.group === group));
    const learned = rows.filter(c => record(c).status === 'Learned').length;
    button.setAttribute('aria-pressed', trapped === kind);
    button.setAttribute('aria-label', `${kind}, ${learned} of ${rows.length} learned`);
    button.querySelector('small').textContent = learned + ' / ' + rows.length;
    const preview=button.querySelector('span');
    if (preview.dataset.group !== group) {
      preview.dataset.group=group;
      preview.innerHTML=rows.length ? cardDiagram(rows[0],0) : '';
    }
  });
}
function library() {
  stopLoadingCards();
  const hints = {
    L4E: 'Last four edges · Keep the two rear bottom edges solved. The two views show opposite sides. Filter by the position of the missing front edge. Mirrors and different holds are listed separately.',
    'Advanced F2L': 'Choose a slot and a trapped piece. Select the same piece filter again to clear it.',
    WV: 'Winter Variation · Insert the final pair and orient the last layer in one algorithm.',
    ZBLL: 'Solve the last layer in one algorithm with the edges oriented. The 21 PLL cases are in the PLL tab.',
  };
  main.innerHTML = learningHeader(`<button class="primary" data-act="train" id="train">${icon('play')} Practice ${tab}</button>`) +
    `<div class="alg-sets ${puzzle===3 ? 'three-sets' : ''}" role="group" aria-label="Algorithm sets">${sets.map((x,i) =>
      `<button title="${labels[i]}" data-act="tab:${x}" aria-pressed="${tab === x}">
        ${icon('grid')}<b>${x}</b><small></small><progress max="${count(x)}" aria-label="${x} learned"></progress>
      </button>`).join('')}</div>
    ${hints[tab] ? `<p class="set-hint">${hints[tab]}</p>` : ''}
    ${trappedFilters()}
    <div class="alg-tools">
      <label class="search">${icon('search')}<input type="search" placeholder="Search cases or moves" aria-label="Search cases or moves" id="search"><kbd>/</kbd></label>
      <button id="filter" data-act="filter">${icon('filter')} Filters</button>
      ${puzzle === 2 || (puzzle === 3 && ['OLL','PLL'].includes(tab)) ? '<button data-act="finder">' + icon('finder') + ' Case finder</button>' : ''}
      <div class="view">${btn('grid', 'Grid view', 'grid') + btn('list', 'List view', 'list')}</div>
    </div>
    <div class="alg-quick" role="group" aria-label="Learning status">
      ${['','Learning','Learned','Due for review'].map(x => `<button data-act="quick:${x}">${x || 'All'}</button>`).join('')}
    </div>
    <div id="context"></div>${shapeBar()}<div id="cards"></div>`;
  $('#search').value = query;
  $('#search').oninput = (e) => {
    query = e.target.value;
    cards(null,true);
  };
  cards();
}
const compactMoves = (s) =>
  s
    .replace(/[’‘′]/g, "'")
    .replace(/([URFDLB])w/g, (_, face) => face.toLowerCase())
    .replace(/[\s()·-]/g, '');
const norm = s => compactMoves(s.toLowerCase());
// The search fields are immutable for the lifetime of each case.
const searchIndex = new WeakMap();
function searchText(c) {
  if (!searchIndex.has(c)) {
    searchIndex.set(c,{
      labels:[c.name,c.id,c.group,c.kind || '',c.group === 'Edges oriented' ? 'OCLL' : ''].map(norm).join('\n'),
      moves:c.algs.map(compactMoves).join('\n'),
    });
  }
  return searchIndex.get(c);
}
const caseNameOrder = new Intl.Collator('en', {numeric:true});
function filtered() {
  const selectedCases = new Set(caseGroups.get(group));
  const q = norm(query);
  const moves = compactMoves(query);
  const due = status === 'Due for review' ? new Set(dueCases(db.mode || 'Execution')) : null;
  let rows = CASES.filter(
    (c) =>
      c.set === tab &&
      (!group || selectedCases.has(c)) &&
      (!trapped || trapped === c.kind) &&
      (due ? due.has(c) : !status || status === record(c).status) &&
      (!savedOnly || record(c).saved) &&
      (!q || searchText(c).labels.includes(q) || searchText(c).moves.includes(moves)),
  );
  if (order === 'Fewest moves') {
    const lengths = new Map(rows.map(c=>[c,Cube.tokens(alg(c)).length]));
    rows.sort((a,b)=>lengths.get(a)-lengths.get(b));
  }
  if (order === 'Name') rows.sort((a,b)=>caseNameOrder.compare(a.name,b.name));
  return rows;
}
function updateLibraryControls(n) {
  const learnedBySet = new Map();
  for (const c of CASES) {
    if (db.records[c.id]?.status === 'Learned')
      learnedBySet.set(c.set,(learnedBySet.get(c.set)||0)+1);
  }
  document.querySelectorAll('.alg-sets button').forEach((button,i) => {
    const learned = learnedBySet.get(sets[i]) || 0;
    const meter = button.querySelector('progress');
    meter.value = learned;
    button.querySelector('small').textContent = learned + ' / ' + meter.max;
    button.setAttribute('aria-label', sets[i] + ', ' + learned + ' of ' + meter.max + ' learned');
  });
  for (const button of document.querySelectorAll('.alg-quick [data-act^="quick:"]'))
    button.setAttribute('aria-pressed', button.dataset.act === 'quick:' + status);
  document
    .querySelectorAll('.shapes button')
    .forEach(b => {
      const name = b.dataset.act.slice(6);
      const rows = name ? caseGroups.get(name) : [...caseGroups.values()].flat();
      const learned = rows.filter(c => db.records[c.id]?.status === 'Learned').length;
      b.setAttribute('aria-pressed', name === group);
      b.querySelector('small').textContent = learned + '/' + rows.length;
      b.title = (name || 'All') + ' · ' + learned + ' of ' + rows.length + ' learned';
    });
  updateTrappedFilters();
  $('#filter').classList.toggle('on', !!n);
  $('#filter').innerHTML = icon('filter') + ' Filters' + (n ? ' (' + n + ')' : '');
  document
    .querySelectorAll('.view button')
    .forEach((b) => b.classList.toggle('active', b.dataset.act === db.layout));
}
function cards(changed,searchOnly=false) {
  pool = filtered();
  const n = [group,trapped,status,order,savedOnly].filter(Boolean).length;
  if (!searchOnly) updateLibraryControls(n);
  $('#train').disabled = !pool.length;
  $('#train').innerHTML =
    icon('play') +
    ' Practice ' +
    (hasShapes(tab) && group && !query && n === 1
      ? group
      : n || query
        ? pool.length + (pool.length === 1 ? ' case' : ' cases')
        : tab === 'Advanced F2L' ? 'F2L' : tab);
  $('#context').innerHTML = n || query
    ? `<div aria-live="polite">${pool.length} results <button class="link" data-act="clear">Clear all</button></div>`
    : '';
  renderCards(pool,changed);
}
function puzzleCard(c,r) {
  const setup=Cube.inverse(alg(c));
  const alternatives=c.algs.length>1 ? `<details class="case-alternatives">
    <summary>More algorithms (${c.algs.length-1})</summary>
    ${c.algs.map((a,i)=>i===r.index?'':`<button data-act="variant:${i}"><span>${a}</span>Use</button>`).join('')}
  </details>` : '';
  return `<article class="card puzzle-case" data-id="${c.id}">
    <div class="case-row"><button class="case-art" data-act="detail" aria-label="View ${c.name}">${cardDiagram(c,r.index)}</button>
      <div class="case-text"><button class="title" data-act="detail">${c.name}</button>
        <small>${eventInfo(puzzle).short} · ${c.group}</small>
        <button class="case-setup" data-act="setupCopy" title="Copy setup"><b>Setup ${icon('copy')}</b>${setup}</button>
      </div>
      <div class="cardtop">${btn('bookmark', r.saved ? 'Remove bookmark' : 'Save '+c.name,'bookmark',r.saved?'marked':'')}</div>
    </div>
    <div class="notation"><button data-act="detail" aria-label="Play algorithm for ${c.name}">${icon('play')}<span>${alg(c)}</span></button>${btn('copy','Copy algorithm','copy')}</div>
    ${alternatives}
    <div class="base"><button data-act="status" title="Change learning status" class="state ${r.status}"><b></b>${r.status}${icon('down')}</button>
      <button class="link" data-act="single">${icon('play')} Practice</button></div>
  </article>`;
}
// Keep the complete filtered pool for practice. Only mount the next batch of
// diagrams when the user approaches it, including during keyboard navigation.
let cardList;
function stopLoadingCards() {
  cardList?.observer?.disconnect();
  cardList?.art?.disconnect();
  cardList = null;
}
const diagramCache = new WeakMap();
function cardDiagram(c,index) {
  const cached=diagramCache.get(c);
  if (cached?.index===index) return cached.svg;
  const svg=Cube.diagram(c,index);
  diagramCache.set(c,{index,svg});
  return svg;
}
function card(c) {
    const r = record(c);
    if (sections[puzzle].tip) return puzzleCard(c,r);
    return `<article class="card" data-id="${c.id}" data-variant="${r.index}"><div class="cardtop"><button class="title" data-act="detail">${c.name}</button><span class="tag">${c.kind || c.group}</span>${c.set === 'EG-1' ? '<small class="hold">' + bottomCue(c, alg(c)) + '</small>' : ''}${btn('bookmark', r.saved ? 'Remove bookmark' : 'Save ' + c.name, 'bookmark', r.saved ? 'marked' : '')}</div>
 <div class="diagram">${cardList?.art ? '' : cardDiagram(c,r.index)}</div>
 <div class="notation"><span>${alg(c)}</span>${btn('copy', 'Copy algorithm', 'copy')}</div>
 <div class="base"><button data-act="status" title="Change learning status" class="state ${r.status}"><b></b>${r.status}${icon('down')}</button>${btn('play', 'Practice ' + c.name, 'single')}</div></article>`;
}
function renderCards(rows,changed) {
  const target = $('#cards');
  if (target.className !== db.layout) target.className = db.layout;
  const grouped = page==='library' && hasShapes(tab) && !group;
  const current = cardList?.target === target ? cardList : null;
  if (current && current.grouped === grouped && current.rows.length === rows.length &&
      rows.every((c,i)=>c===current.rows[i])) {
    if (changed) {
      const node=target.querySelector(`[data-id="${CSS.escape(changed.id)}"]`);
      if (node) {
        current.art?.unobserve(node);
        node.insertAdjacentHTML('afterend',card(changed));
        const replacement=node.nextElementSibling;
        const oldArt=node.querySelector('.diagram svg');
        if (oldArt && node.dataset.variant===replacement.dataset.variant)
          replacement.querySelector('.diagram').append(oldArt);
        node.remove();
        current.art?.observe(replacement);
      }
    }
    return;
  }
  stopLoadingCards();
  if (!rows.length) {
    target.innerHTML = '<div class="empty">No matching cases. Try another search or set.</div>';
    return;
  }
  const list = cardList = {target,rows,grouped,shown:0};
  // Keep square space for cube diagrams, but only attach nearby SVG trees.
  if (!sections[puzzle].tip && 'IntersectionObserver' in window) {
    const casesById=new Map(rows.map(c=>[c.id,c]));
    list.art=new IntersectionObserver(entries=>{
      if (list!==cardList) return;
      for (const {target:node,isIntersecting} of entries) {
        if (!node.isConnected) continue;
        const slot=node.querySelector('.diagram');
        if (!isIntersecting) {
          if (slot.firstChild) slot.replaceChildren();
        } else if (!slot.firstChild) {
          const c=casesById.get(node.dataset.id);
          slot.innerHTML=cardDiagram(c,record(c).index);
        }
      }
    },{rootMargin:'300px 0px'});
  }
  function observeCards(first) {
    if (!list.art) return;
    for (let node=first;node;node=node.nextElementSibling)
      if (node.matches('article')) list.art.observe(node);
  }
  if (grouped) {
    target.innerHTML = shapes
      .map((shape) => {
        const subset = rows.filter((c) => c.group === shape);
        if (!subset.length) return '';
        return (
          `<div class="shape-heading"><h2>${shape} <small>${subset.length}</small></h2><button class="link" data-act="drillShape:${shape}">${icon('play')} Practice ${shape}</button></div>` +
          subset.map(card).join('')
        );
      })
      .join('');
    list.shown=rows.length;
    observeCards(target.firstElementChild);
    return;
  }
  const batch = innerWidth < 760 ? 8 : 16;
  const initial = changed && current ? Math.max(batch,current.shown) : batch;
  list.shown = Math.min(initial,rows.length);
  target.innerHTML = rows.slice(0,list.shown).map(card).join('');
  observeCards(target.firstElementChild);
  if (list.shown === rows.length) return;

  const more = document.createElement('button');
  more.className = 'load-cases secondary';
  more.type = 'button';
  target.append(more);
  function watch() {
    more.textContent = `Show more · ${list.shown} of ${rows.length}`;
    list.observer?.observe(more);
  }
  function appendBatch() {
    if (cardList !== list || !target.isConnected) return;
    list.observer?.unobserve(more);
    const next = rows.slice(list.shown,list.shown+batch);
    const previous=more.previousElementSibling;
    more.insertAdjacentHTML('beforebegin',next.map(card).join(''));
    observeCards(previous.nextElementSibling);
    list.shown += next.length;
    if (list.shown === rows.length) {
      list.observer?.disconnect();
      more.remove();
    } else watch();
  }
  more.onclick = appendBatch;
  if ('IntersectionObserver' in window) {
    list.observer = new IntersectionObserver(entries=>{
      if (entries.some(entry=>entry.isIntersecting)) appendBatch();
    },{rootMargin:'600px 0px'});
  }
  watch();
}
function saved(changed) {
  pool = CASES.filter((c) => record(c).saved);
  if (changed && pool.length && $('#cards')) {
    renderCards(pool,changed);
    return;
  }
  stopLoadingCards();
  main.innerHTML = learningHeader(pool.length ? `<button class="primary" data-act="train">${icon('play')} Practice saved</button>` : '') + '<div id="cards"></div>';
  if (pool.length) renderCards(pool);
  else
    $('#cards').innerHTML =
      '<section class="box empty">Bookmark a case in the library to practice it here.<br><button class="primary" data-act="page:library">Browse library</button></section>';
}
function dialog(title, html) {
  modal.innerHTML =
    '<div class="heading"><h2>' + title + '</h2>' + btn('close', 'Close', 'close') + '</div>' + html;
  modal.showModal();
}
const options = (arr, chosen) =>
  arr.map((x) => `<option ${chosen === x ? 'selected' : ''}>${x}</option>`).join('');
function filter() {
  dialog(
    'Filter ' + tab,
    `<label>Case group<select id="group"><option value="">All groups</option>${options([...caseGroups.keys()], group)}</select></label>
 ${tab === 'Advanced F2L' ? `<label>Trapped pieces<select id="trapped"><option value="">All types</option>${options(trappedKinds, trapped)}</select></label>` : ''}
 <label>Status<select id="status"><option value="">All statuses</option>${options(['New', 'Learning', 'Learned', 'Due for review'], status)}</select></label>
 <label>Sort by<select id="order"><option value="">Case order</option>${options(['Fewest moves', 'Name'], order)}</select></label>
 <label><input type="checkbox" id="only" ${savedOnly ? 'checked' : ''}> Saved only</label>
 <div class="heading"><button data-act="clear">Reset</button><button class="primary" data-act="apply">Apply filters</button></div>`,
  );
}
let chosen;
async function action(a, el) {
  const [key, value] = a.split(':'),
    c = byId(el.closest('[data-id]')?.dataset.id);
  switch (key) {
    case 'site-search':
      siteSearch();
      break;
    case 'free-practice':
      Battle.stop();
      Competition.pause();
      navigate('timer');
      break;
    case 'training':
    case 'competition':
    case 'statistics':
      navigate(key, value);
      break;
    case 'page':
      navigate(value);
      break;
    case 'event': {
      const next = eventInfo(value);
      if (!next || next.id === timerEvent) break;
      Competition.pause();
      timerEvent = next.id;
      try { localStorage.setItem('cubeflowEvent',timerEvent); } catch {}
      navigate(page, statsPanel);
      break;
    }
    case 'puzzle':
      if (value !== String(puzzle) && algorithmEvents.some(e => String(e.id) === value)) {
        loadSection(eventInfo(value).id);
        tab = db.set;
        try {
          localStorage.setItem('cubeflowPuzzle', value);
        } catch {}
        navigate(page);
      }
      break;
    case 'quick':
      status = value || '';
      cards();
      break;
    case 'trapped':
      trapped = trapped === value ? '' : value;
      cards();
      break;
    case 'shape':
      group = group === a.slice(6) ? '' : a.slice(6);
      cards();
      break;
    case 'drillShape':
      start(pool.filter((c) => c.group === value));
      break;
    case 'tab':
      db.set = tab = value;
      clear();
      persist();
      library();
      break;
    case 'grid':
    case 'list':
      db.layout = key;
      persist();
      cards();
      break;
    case 'clear':
      clear();
      modal.close();
      library();
      break;
    case 'filter':
      filter();
      break;
    case 'apply':
      group = $('#group').value;
      trapped = $('#trapped')?.value || '';
      order = $('#order').value;
      status = $('#status').value;
      savedOnly = $('#only').checked;
      modal.close();
      cards();
      break;
    case 'finder':
      if (puzzle === 2) openPocketFinder(tab, detail);
      else (tab === 'OLL' ? openFinder : openPLL)(detail);
      break;
    case 'detail':
      detail(c);
      break;
    case 'variant':
      update(c,{index:Number(value)});
      break;
    case 'setupCopy':
      copy(Cube.inverse(alg(c)));
      break;
    case 'copy':
      copy(alg(c));
      break;
    case 'bookmark':
      update(c, { saved: !record(c).saved });
      break;
    case 'status':
      chosen = c;
      dialog(
        c.name,
        ['New', 'Learning', 'Learned']
          .map(
            (s) =>
              `<button class="secondary" data-act="set:${s}">${record(c).status === s ? icon('check') : ''}${s}</button>`,
          )
          .join(' '),
      );
      break;
    case 'set':
      update(chosen, { status: value });
      modal.close();
      break;
    case 'train':
      start(pool);
      break;
    case 'single':
      start([c]);
      break;
    case 'close':
      modal.close();
      break;
    case 'help':
      if (page === 'timer') {
        dialog(
          'Timer guide',
          `<p>Ctrl+Z deletes the latest solve in the current session. You can undo the deletion in the dialog.</p><p>Choose an event from the top right. For cube scrambles, start with white up and green in front. Blindfolded events skip inspection.</p><p>Hold Space or press the timer until it says Ready. Release to start. Press Space, C, V, B, N or M to stop. Escape cancels the attempt. Press T in the timer or History to show only today’s solves. Press T again to show all solves.</p><p>Open Tools for manual entry, inspection or settings. Expand the timer to keep the latest five solves in view.</p><p>With inspection enabled, tap once to begin inspecting. Hold and release to solve. Warnings sound at 8 and 12 seconds. Starting at 15 seconds adds two seconds, and at 17 seconds the attempt is DNF.</p><p>Tap a time to adjust penalties, add a comment or delete it. History shows sessions and backups. Algorithm drills stay separate.</p>`,
        );
        break;
      }
      if (sections[puzzle].tip) {
        dialog(eventInfo(puzzle).short + ' notation', '<p>' + sections[puzzle].tip + '</p>');
        break;
      }
      dialog(
        'Notation guide',
        `<p><strong>R L U D F B</strong> correspond to right, left, up, down, front and back. Turn clockwise as you look directly at that face.</p><p><strong>R′</strong> turns counterclockwise. <strong>R2</strong> turns twice. ${puzzle === 2 ? 'On a 2×2, a wide turn moves the whole cube.</p><p>' : 'Lowercase letters turn two layers together.</p><p><strong>M E S</strong> turn the middle slices in the directions of L, D and F.'} <strong>x y z</strong> rotate the whole cube like R, U and F.</p><p>Hold yellow on top and green in front for setups. Open a card to play the moves.</p>${puzzle === 2 ? '<p><strong>Ortega</strong> starts with a face. Use OLL to orient the opposite face, then PBL to finish both layers. For <strong>CLL</strong>, solve the entire bottom layer first. For <strong>EG-1</strong>, use the bottom bar position marked on each case. <strong>EG-2</strong> starts with no matching bottom pair.</p>' : ''}<a class="link" href="https://cubingapp.com/algorithms/" target="_blank" rel="noopener">Move reference · CubingApp ↗</a>`,
      );
      break;
    case 'export':
      downloadProgress();
      break;
    case 'settings':
      if (page === 'timer') Timer.pauseDevice();
      dialog(
        'Settings',
        `${shortcutHTML()}${devLogHTML()}<button type="button" id="cs-settings">Import from csTimer</button><div class="t-options"><div id="wall-settings"></div><label>Timer input<select id="timerInput"><option value="keyboard">Keyboard / touch</option><option value="wired">Stackmat G4 / G5 · wired audio</option></select></label><div id="sm-test" hidden></div><div class="opt-row"><div class="hold-field"><label for="delay">Hold to start</label><div class="hold-stepper">
<button type="button" id="hold-less" aria-label="Decrease hold time">−</button>
<select id="delay">${Array.from({length:61},(_,i)=>i*50).map(n=>`<option value="${n}" ${n===(db.hold??300)?'selected':''}>${n ? (n/1000).toFixed(2)+' s' : 'Instant'}</option>`).join('')}</select>
<button type="button" id="hold-more" aria-label="Increase hold time">+</button></div></div><label>Precision<select id="places"><option value="2">0.00</option><option value="3" ${db.places === 3 ? 'selected' : ''}>0.000</option></select></label></div>
<label><input type="checkbox" id="inspect" ${Timer.inspectionPreference() ? 'checked' : ''}> 15-second inspection (except blindfolded)</label><label><input type="checkbox" id="signals" ${db.signals !== false ? 'checked' : ''}> Inspection sounds at 8 and 12 seconds</label><div id="timer-audio"></div><label><input type="checkbox" id="blind" ${db.blind ? 'checked' : ''}> Hide time while solving</label>
<label><input type="checkbox" id="cfop-mode" ${db.cfop ? 'checked' : ''}> CFOP splits · 3×3 and One-Handed</label>
<p>Keyboard or touch only. Press Space or tap after Cross, F2L, OLL and PLL. The fourth press stops the timer.</p>
</div><div class="l-options"><h2>Algorithm settings</h2><label>Library view<select id="layout">${options(['grid', 'list'], db.layout)}</select></label><label>Default practice mode<select id="mode">${options(['Execution', 'Recognition'], db.mode)}</select></label><label><input type="checkbox" id="moves" ${db.hide ? 'checked' : ''}> Hide moves on cards</label><p>Your ${eventInfo(puzzle).short} progress and preferences are stored separately in this browser.</p></div><div class="save-line"><button data-act="prefs" class="primary">Save settings</button> <button class="link" style="margin:12px" data-act="export">Export learning data</button></div>`,
      );
      $('#cs-settings').onclick=()=>Solves.chooseCs(timerEvent);
      Wallpaper.mount($('#wall-settings'));
      Atmosphere.settings($('#wall-settings'));
      TimerAudio.settings($('#timer-audio'));
      TimerLook.settings($('#wall-settings'));
      const delay = $('#delay');
      const adjustHold = (step) => {
        delay.selectedIndex = Math.min(delay.length - 1, Math.max(0, delay.selectedIndex + step));
        $('#hold-less').disabled = delay.selectedIndex === 0;
        $('#hold-more').disabled = delay.selectedIndex === delay.length - 1;
      };
      $('#hold-less').onclick = () => adjustHold(-1);
      $('#hold-more').onclick = () => adjustHold(1);
      delay.onchange = () => adjustHold(0);
      adjustHold(0);
      const selector = $('#timerInput'),
        test = $('#sm-test');
      selector.value = db.timerInput || 'keyboard';
      selector.onchange = () => {
        test.hidden = selector.value !== 'wired';
        if (session) {
          test.textContent =
            'Timer changes apply to the next session. End this session to test the signal.';
          return;
        }
        stackmat.close();
        if (!test.hidden) stackmat.panel(test, db.audioInput);
      };
      selector.onchange();
      modal.addEventListener(
        'close',
        () => {
          if (!session) stackmat.close();
        },
        { once: true },
      );
      break;
    case 'prefs':
      el.disabled = true;
      try {
        if ((await Wallpaper.save()) === false || !el.isConnected || !modal.open) return;
      } finally {
        el.disabled = false;
      }
      Atmosphere.save();
      TimerAudio.save();
      TimerLook.save();
      db.cfop = $('#cfop-mode').checked;
      db.hold = Number($('#delay').value);
      db.inspect = $('#inspect').checked;
      db.signals = $('#signals').checked;
      db.blind = $('#blind').checked;
      db.places = Number($('#places').value);
      db.timerInput = $('#timerInput').value;
      if ($('#sm-test select')) db.audioInput = $('#sm-test select').value;
      db.layout = $('#layout').value;
      db.mode = $('#mode').value;
      db.hide = $('#moves').checked;
      document.body.classList.toggle('hide', db.hide);
      persist();
      modal.close();
      if (page === 'timer') navigate('timer');
      if (page === 'competition' && statsPanel === 'sim') Competition.show('sim');
      if (page === 'library') cards();
      if (page === 'saved') saved();
      if (page === 'trainer' && !session) configure();
      break;
    default:
      practiceAction(key, value);
  }
}
let logoClicks = 0;
document.addEventListener('click', (e) => {
  if (!e.target.closest('.brand')) logoClicks = 0;
  const b = e.target.closest('[data-act]');
  if (b) return action(b.dataset.act, b);
  if (e.target.closest('.case-alternatives')) return;
  const card = e.target.closest('.card[data-id]');
  if (card && !getSelection().toString()) detail(byId(card.dataset.id));
});
$('.brand').onclick = (e) => {
  e.preventDefault();
  logoClicks++;
  if (logoClicks === 1) navigate('timer');
  if (logoClicks === 5) {
    logoClicks = 0;
    dialog('CubeFlow OGs', '<p class="eyebrow">Here from the start</p><ul><li><strong>Cobzz</strong></li></ul>');
  }
};
modal.onclick = (e) => {
  if (e.target === modal && !modal.matches(':hover')) modal.close();
};
document.body.classList.toggle('hide', !!db.hide);
navigate('timer');
function downloadProgress() {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' }),
  );
  const a = document.createElement('a');
  a.href = url;
  a.download = puzzle === 3 ? 'cubeflow-progress.json' : 'cubeflow-' + (sections[puzzle].slug || '2x2') + '-progress.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
function dueCases(mode) {
  const schedule = new Map(),
    intervals = [1, 3, 7, 14, 30];
  for (const h of db.history) {
    if (h.mode !== mode) continue;
    const prior = schedule.get(h.id) || { level: 0, due: 0 };
    if (h.ok && prior.due > h.date) continue;
    schedule.set(
      h.id,
      h.ok
        ? { level: Math.min(prior.level + 1, 4), due: h.date + intervals[prior.level] * 86400000 }
        : { level: 0, due: 0 },
    );
  }
  return CASES.filter((c) => schedule.get(c.id)?.due <= Date.now());
}
function configure() {
  main.innerHTML = `<div class="heading"><h1>Trainer</h1></div>
 <section class="box form"><h2>Build a session</h2><div class="columns">
 <label>Case set<select id="chooseSet">${options([...sets, 'Saved', 'Learning', 'Due for review'], tab)}</select></label>
 <label>Practice mode<select id="chooseMode">${options(['Execution', 'Recognition'], db.mode)}</select></label>
 <label hidden id="shapeLabel">Subset<select id="chooseShape"><option value="">All subsets</option>${options(shapes, '')}</select></label>
 <label id="freqLabel">Frequency<select id="frequency"><option>Balanced</option><option>Realistic ${puzzle === 2 ? 'OLL' : 'PLL'}</option></select></label></div>
 <p id="explain"></p><div class="heading"><b id="quantity"></b><div class="row"><button class="link" data-act="all">Select all</button><button class="link" data-act="none">Clear</button></div></div>
 <div id="pick"></div><div class="launch"><button class="primary" id="begin" data-act="begin">${icon('play')} Start practice</button></div></section>`;
  function selectSet() {
    const set = $('#chooseSet').value,
      pll = !sections[puzzle].tip && set === (puzzle === 2 ? 'OLL' : 'PLL');
    const grouped = hasShapes(set);
    $('#shapeLabel').hidden = !grouped;
    $('#freqLabel').hidden = grouped;
    $('#frequency').disabled = !pll;
    if (!pll) $('#frequency').selectedIndex = 0;
    const cases =
      set === 'Due for review'
        ? dueCases($('#chooseMode').value)
        : CASES.filter((c) =>
            set === 'Saved'
              ? record(c).saved
              : set === 'Learning'
                ? record(c).status === 'Learning'
                : c.set === set &&
                  (!grouped || !$('#chooseShape').value || c.group === $('#chooseShape').value),
          );
    $('#pick').innerHTML =
      cases
        .map(
          (c) => `<label><input type="checkbox" checked value="${c.id}"><span>${c.name}</span></label>`,
        )
        .join('') ||
      (set === 'Due for review'
        ? '<p>No reviews due for this mode. Practice a set to schedule reviews.</p>'
        : '<p>Choose another set or update your cases in the library.</p>');
    quantity();
  }
  function explain() {
    $('#explain').textContent =
      ($('#chooseSet').value === 'Due for review'
        ? 'Misses return immediately. Correct reviews return in 1, 3, 7, 14 and 30 days. '
        : '') +
      ($('#chooseMode').value === 'Execution'
        ? 'Set up a physical cube, then time your solution.'
        : 'Identify the case from its diagram. No physical cube required.') +
      ($('#frequency').selectedIndex
        ? ` Cases follow ${puzzle === 2 ? 'OLL' : 'PLL'} probabilities within your selection.`
        : ' Each selected case appears once per round.');
  }
  $('#chooseShape').onchange = selectSet;
  $('#chooseSet').onchange = () => {
    $('#chooseShape').value = '';
    selectSet();
    explain();
  };
  $('#chooseMode').onchange = () => {
    if ($('#chooseSet').value === 'Due for review') selectSet();
    explain();
  };
  $('#frequency').onchange = explain;
  $('#pick').onchange = quantity;
  selectSet();
  explain();
}
function quantity() {
  const n = document.querySelectorAll('#pick input:checked').length;
  $('#quantity').textContent = n + ' selected';
  $('#begin').disabled = !n;
}
function shuffle(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function start(rows, mode = db.mode || 'Execution', real = false) {
  if (!rows?.length) return;
  navigate('trainer');
  session = {
    rows,
    mode,
    real,
    wired: mode === 'Execution' && db.timerInput === 'wired',
    stack: [],
    score: 0,
    total: 0,
  };
  nextCase();
}
function nextCase() {
  const s = session;
  if (!s.stack.length) {
    if (s.real) {
      const weighted = s.rows.flatMap((c) =>
        Array(
          puzzle === 2
            ? orientationCount(c)
            : ['PLL-H', 'PLL-Na', 'PLL-Nb'].includes(c.id)
              ? 1
              : ['PLL-E', 'PLL-Z'].includes(c.id)
                ? 2
                : 4,
        ).fill(c),
      );
      s.stack = [weighted[Math.floor(Math.random() * weighted.length)]];
    } else s.stack = shuffle(s.rows);
  }
  s.c = s.stack.pop();
  const existingPanel = $('#sm-live');
  s.device = null;
  s.phase = 'ready';
  s.time = 0;
  const c = s.c,
    rec = s.mode === 'Recognition';
  main.innerHTML = `<section class="drill"><div class="heading"><h2>${s.mode} · ${c.set}</h2><button class="secondary" data-act="end">End session</button></div>
 <div class="box"><div class="score">${s.score} correct · ${s.total} attempts</div><div class="bigcube">${Cube.diagram(c, record(c).index)}</div><div id="exercise"></div></div></section>`;
  if (rec) {
    const subset = s.rows.filter(x=>x.set===c.set && x!==c);
    const peers = subset.length>=3 ? subset : CASES.filter((x) => x.set === c.set && x !== c);
    const focused = hasShapes(c.set) && s.rows.every((x) => x.set === c.set && x.group === c.group);
    const choices = shuffle([
      c,
      ...shuffle(focused ? peers.filter((x) => x.group === c.group) : peers).slice(0, 3),
    ]);
    $('#exercise').innerHTML =
      '<h2>Which case is this?</h2><div class="choices">' +
      choices
        .map((x) => `<button class="secondary" data-act="answer:${x.id}">${x.name}</button>`)
        .join('') +
      '</div>';
    s.begin = performance.now();
  } else {
    $('#exercise').innerHTML =
      `<h2>${c.name}</h2>${c.set === 'EG-1' ? '<p>' + bottomCue(c, alg(c)) + '</p>' : ''}<p>${sections[puzzle].tip ? 'Start solved. ' + sections[puzzle].tip : 'Start solved with yellow up and green in front.'}<br>Apply this setup before starting the timer.</p><div class="sequence">${Cube.inverse(alg(c))} ${btn('copy', 'Copy setup', 'setup')}</div>
 <details><summary>Show solution</summary><p>${alg(c)}</p></details>
 <div class="clock">${s.wired ? '0.000' : '0.00'}</div>${s.wired ? '' : '<button class="primary" data-act="clock">Start timer</button><p>Space to start or stop</p>'}`;
    if (s.wired) {
      const live = existingPanel || document.createElement('div');
      live.id = 'sm-live';
      $('#exercise').after(live);
      if (existingPanel) s.resetSignal();
      else s.resetSignal = stackmat.panel(live, db.audioInput, s);
    }
  }
}
function clock() {
  const s = session;
  if (!s || s.wired || s.mode !== 'Execution') return;
  if (s.phase === 'ready') {
    s.begin = performance.now();
    s.phase = 'running';
    $('#exercise').innerHTML =
      '<div class="clock">0.00</div><button data-act="clock" class="primary">Stop timer</button><p>Press space or tap to stop</p>';
    const tick = () => {
      if (session !== s || s.phase !== 'running') return;
      $('.clock').textContent = ((performance.now() - s.begin) / 1000).toFixed(2);
      requestAnimationFrame(tick);
    };
    tick();
  } else if (s.phase === 'running') {
    s.time = performance.now() - s.begin;
    showGrade(s);
  }
}
function showGrade(s) {
  s.phase = 'grade';
  $('#exercise').innerHTML =
    `<div class="clock">${s.wired ? stackmat.time(s.time) : (s.time / 1000).toFixed(2)}</div><p>Did you solve the case?</p><div class="row"><button class="secondary" data-act="grade:no">Missed</button><button class="primary" data-act="grade:yes">Solved</button></div><button class="link" data-act="discard">Discard attempt</button>`;
}
function grade(ok) {
  const s = session,
    c = s.c;
  if (s.phase === 'done') return;
  s.phase = 'done';
  s.total++;
  if (ok) s.score++;
  db.history.push({
    id: c.id,
    time: s.time,
    ...(s.device ? { device: s.device } : {}),
    ok,
    mode: s.mode,
    date: Date.now(),
  });
  if (record(c).status === 'New') update(c, { status: 'Learning' });
  else persist();
  $('.score').textContent = s.score + ' correct · ' + s.total + ' attempts';
  $('#exercise').innerHTML =
    `<h2 class="${ok ? 'good' : 'bad'}">${ok ? 'Correct' : 'Missed'} · ${s.wired ? stackmat.time(s.time) : (s.time / 1000).toFixed(2)}s</h2><p>${c.name} · ${c.group}</p><div class="sequence">${alg(c)}</div><div class="row"><button class="secondary" data-act="review">Review case</button><button class="primary" data-act="next">Next case ${icon('right')}</button></div>`;
}
function practiceAction(key, v) {
  switch (key) {
    case 'none':
    case 'all':
      document.querySelectorAll('#pick input').forEach((box) => (box.checked = key === 'all'));
      quantity();
      break;
    case 'begin':
      start(
        Array.from(document.querySelectorAll('#pick input:checked'), (box) => byId(box.value)),
        $('#chooseMode').value,
        $('#frequency').selectedIndex === 1,
      );
      break;
    case 'end': {
      stackmat.close();
      const s = session;
      session = null;
      main.innerHTML = `<section class="box empty"><h2>Session complete</h2><p>${s.score} correct from ${s.total} attempts</p><div class="row"><button class="secondary" data-act="page:trainer">New session</button><button class="primary" data-act="page:progress">View progress</button></div></section>`;
      break;
    }
    case 'answer':
      session.time = performance.now() - session.begin;
      grade(session.c.id === v);
      break;
    case 'clock':
      clock();
      break;
    case 'grade':
      grade(v === 'yes');
      break;
    case 'next':
    case 'discard':
      nextCase();
      break;
    case 'setup':
      copy(Cube.inverse(alg(session.c)));
      break;
    case 'review':
      detail(session.c);
      break;
  }
}
document.addEventListener('keydown', (e) => {
  if (
    document.querySelector('dialog[open]') ||
    e.target.matches('input,textarea,select,summary') ||
    e.ctrlKey ||
    e.altKey ||
    e.metaKey
  )
    return;
  if (e.key === '/' && page === 'library') {
    e.preventDefault();
    $('#search').focus();
  }
  if (e.code === 'Space' && session && !e.target.closest('button')) {
    e.preventDefault();
    if (!e.repeat) {
      if (session.phase === 'done') nextCase();
      else clock();
    }
  }
});
