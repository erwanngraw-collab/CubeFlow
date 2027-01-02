window.SessionUI = (() => {
  const types = {
    standard: ['Standard', 'timer', 'Track solves and rolling averages for one event.'],
    multi: ['Multiphase', 'layers', 'Time Cross, F2L, OLL and PLL separately on 3×3 or 3×3 One-Handed.'],
    play: ['Playground', 'shuffle', 'Practice without counting these solves toward progress.'],
    sim: ['Comp Sim', 'trainer2', 'Set a target for each round. Every five solves form a separate average in History and Stats.'],
  };
  function face(id) {
    const {size,blind}=eventInfo(id);
    if(!size){
      const glyph={
        clock:'M12 3a9 9 0 1 1-.1 0M12 7v5l4 2',
        pyram:'M12 2L1 21h22ZM6.5 11.5h11L12 21Z',
        minx:'M12 2L2 9l4 12h12l4-12ZM12 2v10L2 9m10 3 10-3m-10 3-6 9m6-9 6 9',
        skewb:'M2 2h20v20H2ZM12 2l10 10-10 10L2 12Z',
        fto:'M12 1L22 8V16L12 23L2 16V8ZM2 8H22L12 23ZM2 16H22L12 1Z',
        sq1:'M2 2h20v20H2ZM2 2l20 20M22 2 2 22M9 2l6 20M2 15l20-6'
      };
      return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="${glyph[id]}"/></svg>`;
    }
    return `<svg aria-hidden="true" viewBox="0 0 ${size*10} ${size*10}" fill="currentColor">${Array.from({length:size*size},(_,i)=>
      `<rect x="${i%size*10+1}" y="${Math.floor(i/size)*10+1}" width="8.6" height="8.6" rx="1.5"/>`).join('')}
      ${blind?'<rect x="0" y="30%" width="100%" height="40%" rx="4" fill="#171627" stroke="currentColor"/>':''}
      ${id==='333oh'?'<path d="M0 0h30v30Z" fill="#151427" opacity=".72"/>':''}</svg>`;
  }
  function open({size,entries,select,save,remove,backup,startComp}){
    const d=document.createElement('dialog');
    d.className='session-sheet';
    d.setAttribute('aria-labelledby','ss-title');
    d.onclose=()=>d.remove();
    document.body.append(d);
    const q=s=>d.querySelector(s);
    const clean=Solves.clean;
    function view(title,body,back){
      d.innerHTML=`<div class="ss-head">
        ${back?`<button type="button" aria-label="Back" class="ss-back">${icon('left')}</button>`:''}
        <h2 id="ss-title" tabindex="-1">${title}</h2>
        <button class="ss-close" type="button" aria-label="Close">${icon('close')}</button>
      </div>${body}<div role="alert"></div>`;
      q('.ss-close').onclick=()=>d.close();
      if(back)q('.ss-back').onclick=back;
      d.scrollTop=0;
      q('#ss-title').focus({preventScroll:true});
    }
    function complete(error){
      if(!error)return d.close();
      q('[role=alert]').textContent=error;
      q('[role=alert]').scrollIntoView({block:'nearest'});
    }
    function list(){
      function cards(pinned){
        const html=entries.map((g,index)=>{
          if(!!g.pinned!==pinned)return '';
          const info=eventInfo(g.size), active=g.current&&g.size===size;
          return `<div class="ss-card">
            <button type="button" data-open="${index}" aria-current="${active}">
              ${face(g.size)}
              <span><b>${clean(g.name)}</b>
              <small>${info.short} · ${types[g.kind][0]} · ${g.count} solve${g.count===1?'':'s'}</small>
              ${g.kind==='sim'?`<small>Target ${Solves.duration(g.target)}</small>`:''}</span>
              ${active?icon('check'):''}
            </button>
            <button type="button" data-edit="${index}" aria-label="Edit ${clean(g.name)}" title="Edit session">•••</button>
          </div>`;
        }).join('');
        return html?`<h3>${pinned?'Pinned sessions':'Sessions'}</h3>${html}`:'';
      }
      view('Sessions',`<div class="ss-actions"><button type="button" id="ss-export" title="Export solve history as JSON">
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2"><path d="M4 15v6h16v-6M12 3v13m-5-5 5 5 5-5"/></svg>Export</button>
        <button type="button" id="ss-cstimer">Import from csTimer</button>
        <button type="button" class="ss-primary" id="ss-new">+ New session</button></div>
        ${entries.length?cards(true)+cards(false):'<p>Create a session or record a solve to get started.</p>'}`);
      q('#ss-export').onclick=()=>backup();
      q('#ss-cstimer').onclick=()=>Solves.chooseCs(size,()=>{
        d.close();
        Solves.sessions(size);
      });
      q('#ss-new').onclick=picker;
      d.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>complete(select(entries[b.dataset.open])));
      d.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{
        const g=entries[b.dataset.edit];
        form(g.kind,g);
      });
    }
    function picker(){
      const option=k=>`<button type="button" data-kind="${k}">${icon(types[k][1])}<span>${types[k][0]}${k==='standard'?' session':''}</span>${icon('right')}</button>`;
      view('Add new session',`<h3>Practice sessions</h3><div class="ss-kinds">${option('standard')}${option('multi')}${option('play')}</div>
        <h3>Competition</h3><div class="ss-kinds">${option('sim')}</div>`,list);
      d.querySelectorAll('[data-kind]').forEach(b=>b.onclick=()=>form(b.dataset.kind));
    }
    function form(kind,entry){
      const choices=timerEvents.filter(e=>kind!=='multi'||[3,'333oh'].includes(e.id));
      let chosen=entry?.size??(choices.some(e=>e.id===size)?size:choices[0].id);
      const sim=kind==='sim';
      view(`${entry?'Edit':'New'} ${types[kind][0]} session`,`
        <form>
          <div class="ss-hero">
            <div id="ss-symbol"></div>
            <input name="name" maxlength="48" aria-label="Session name" placeholder="Session name" value="${clean(entry?.name||'')}" required autocomplete="off">
            <p>${types[kind][2]}</p>
          </div>
          ${sim?`<label class="ss-line">Target in seconds<input name="target" type="number" inputmode="decimal" min="0.01" max="86400" step="0.01" placeholder="0.00" required value="${entry?(entry.target/1000).toFixed(2):''}"></label>`:''}
          <div class="ss-events">
            <div class="ss-line">Session event <strong id="ss-event"></strong></div>
            ${entry?'':`<div class="ss-grid">${choices.map(e=>`<button type="button" data-event-id="${e.id}" aria-label="${e.name}" title="${e.name}">${face(e.id)}</button>`).join('')}</div>`}
          </div>
          <label class="ss-line">Pin session<input type="checkbox" name="pinned" role="switch" ${entry?.pinned?'checked':''}></label>
          <button class="ss-primary" type="submit">${entry?'Save changes':'Create session'}</button>
        </form>${entry?'<button type="button" class="ss-delete">Delete session</button>':''}`,entry?list:picker);
      if(entry)q('.ss-delete').onclick=()=>{
        view('Delete session?',`
          <p class="ss-warning">Permanently delete <strong>${clean(entry.name)}</strong> (${eventInfo(entry.size).short}) and its ${entry.count} solve${entry.count===1?'':'s'}? This cannot be undone.</p>
          <div class="ss-actions"><button type="button" id="ss-cancel">Cancel</button>
          <button type="button" class="ss-delete">Delete session</button></div>`);
        q('#ss-cancel').onclick=()=>form(kind,entry);
        q('.ss-delete').onclick=()=>complete(remove(entry));
      };
      function choose(id){
        chosen=eventInfo(id).id;
        q('#ss-symbol').innerHTML=face(chosen);
        q('#ss-event').textContent=eventInfo(chosen).name;
        d.querySelectorAll('[data-event-id]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.eventId===String(chosen))));
      }
      choose(chosen);
      d.querySelectorAll('[data-event-id]').forEach(b=>b.onclick=()=>choose(b.dataset.eventId));
      const f=q('form'),fields=f.elements;
      const validate=()=>q('[type=submit]').disabled=!fields.namedItem('name').value.trim()||!f.checkValidity();
      f.oninput=validate;
      validate();
      f.onsubmit=e=>{
        e.preventDefault();
        complete(save({size:chosen,...(entry?{id:entry.id}:{}),kind,name:fields.namedItem('name').value.trim(),
          pinned:fields.pinned.checked,target:sim?Math.round(fields.target.valueAsNumber*1000):0}));
      };
    }
    if(startComp)form('sim');else list();
    d.showModal();
  }
  return {open};
})();
