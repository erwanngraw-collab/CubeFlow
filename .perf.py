from pathlib import Path
p=Path('app.js')
s=p.read_text(encoding='utf8')
s=s.replace("  if (page === 'library') cards();\n  if (page === 'progress') progress();\n  if (page === 'saved') saved();","""  if (page === 'library') cards(c);
  if (page === 'progress') progress();
  if (page === 'saved') saved(c);""",1)
s=s.replace('  statsPanel = panel;', '  stopLoadingCards();\n  statsPanel = panel;')
s=s.replace('function filtered() {',"""// The search fields are immutable for the lifetime of each case.
const searchIndex = new WeakMap();
function searchText(c) {
  if (!searchIndex.has(c)) {
    searchIndex.set(c,[c.name,c.id,c.group,c.kind || '',...c.algs].map(norm).join('\\n'));
  }
  return searchIndex.get(c);
}
const caseNameOrder = new Intl.Collator('en', {numeric:true});
function filtered() {""")
s=s.replace("[c.name, c.id, c.group, c.kind || '', ...c.algs].some((v) => norm(v).includes(q))","searchText(c).includes(q)")
s=s.replace("""  if (order === 'Fewest moves')
    rows.sort((a, b) => Cube.tokens(alg(a)).length - Cube.tokens(alg(b)).length);
  if (order === 'Name') rows.sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));""","""  if (order === 'Fewest moves') {
    const lengths = new Map(rows.map(c=>[c,Cube.tokens(alg(c)).length]));
    rows.sort((a,b)=>lengths.get(a)-lengths.get(b));
  }
  if (order === 'Name') rows.sort((a,b)=>caseNameOrder.compare(a.name,b.name));""")
s=s.replace('function cards() {\n  pool = filtered();',"""function cards(changed) {
  pool = filtered();""")
s=s.replace('  renderCards(pool);\n}', '  renderCards(pool,changed);\n}',1)
s=s.replace('function library() {','function library() {\n  stopLoadingCards();')
s=s.replace("    button.querySelector('span').innerHTML = rows.length ? Cube.diagram(rows[0]) : '';","""    const preview=button.querySelector('span');
    if (preview.dataset.group !== group) {
      preview.dataset.group=group;
      preview.innerHTML=rows.length ? Cube.diagram(rows[0]) : '';
    }""")
i=s.index('function renderCards(rows) {')
j=s.index('    const r = record(c);',i)
s=s[:i]+"""// Keep the complete filtered pool for practice. Only mount the next batch of
// diagrams when the user approaches it, including during keyboard navigation.
let cardList;
function stopLoadingCards() {
  cardList?.observer?.disconnect();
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
"""+s[j:]
s=s.replace('Cube.diagram(c,r.index)','cardDiagram(c,r.index)').replace('Cube.diagram(c, r.index)','cardDiagram(c,r.index)')
i=s.index('  };\n  if (!rows.length)',s.index('function card(c)'))
j=s.index("  if (page === 'library' && hasShapes",i)
s=s[:i]+"""}
function renderCards(rows,changed) {
  const target = $('#cards');
  target.className = db.layout;
  const grouped = page==='library' && hasShapes(tab) && !group;
  const current = cardList?.target === target ? cardList : null;
  if (current && current.grouped === grouped && current.rows.length === rows.length &&
      rows.every((c,i)=>c===current.rows[i])) {
    if (changed) {
      const node=target.querySelector(`[data-id="${CSS.escape(changed.id)}"]`);
      if (node) node.outerHTML=card(changed);
    }
    return;
  }
  stopLoadingCards();
  if (!rows.length) {
    target.innerHTML = '<div class="empty">No matching cases. Try another search or set.</div>';
    return;
  }
  const list = cardList = {target,rows,grouped,shown:0};
"""+s[j:]
s=s.replace("  if (page === 'library' && hasShapes(tab) && !group) {","  if (grouped) {")
s=s.replace("""  } else target.innerHTML = rows.map(card).join('');
}
function saved() {
  pool = CASES.filter((c) => record(c).saved);""","""    list.shown=rows.length;
    return;
  }
  const batch = innerWidth < 760 ? 8 : 16;
  const initial = changed && current ? Math.max(batch,current.shown) : batch;
  list.shown = Math.min(initial,rows.length);
  target.innerHTML = rows.slice(0,list.shown).map(card).join('');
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
    more.insertAdjacentHTML('beforebegin',next.map(card).join(''));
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
  stopLoadingCards();""")
p.write_bytes(s.replace('\n','\r\n').encode())
