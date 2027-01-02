const Competition = (() => {
  const modes = [
    ['sim','Competition simulator','timer'],
    ['ranked','Ranked bot battles','progress'],
    ['relay','Relay mode','layers'],
    ['ghost','Ghost racing','stats'],
  ];
  const bots = [
    {name:'Orbit', pace:60, variation:.04, detail:'Keeps a steady rhythm.'},
    {name:'Nova', pace:45, variation:.04, detail:'Gets faster across each five-round set.'},
    {name:'Bolt', pace:30, variation:.12, detail:'Varies by up to 12% each round.'},
    {name:'Blaze', pace:15, variation:.06, detail:'Stays close to 15 seconds.'},
    {name:'Yiheng Wang', pace:4, variation:.05, detail:'Final challenge. Simulated times between 3.80 and 4.20 seconds.'},
  ];
  const portrait=i=>`<span aria-hidden="true" class="rival-face face-${i}"></span>`;
  function lineup(profile,locked=false){
    return `<div class="rival-grid" role="group" aria-label="Choose a simulated opponent">
      ${bots.map((bot,i)=>`<button type="button" data-profile="${i}" data-pace="${bot.pace}"
        aria-pressed="${i===profile}" ${locked?'disabled':''}>
        <small>${i===4?'Final boss':'Level '+(i+1)}</small>
        ${portrait(i)}<strong>${bot.name}</strong><b>${bot.pace}s</b>
      </button>`).join('')}</div>`;
  }
  function botTime(i,pace,round,random=Math.random()){
    const variation=bots[i].variation;
    const factor=1+(random*2-1)*variation+(i===1?.04*(2-round%5):0);
    return Math.round(100*pace*factor)*10;
  }
  const {score,duration,avg,format}=Solves;
  const records=new Map();
  let active, relayOrigin;
  function pause(){
    if(active?.mode==='relay')timerEvent=relayOrigin;
    active=null;
  }
  const title=mode=>modes.find(([id])=>id===mode)[1];
  const inspection=()=>active?.mode==='sim';
  const key=r=>'cubeflow.competition.v1.'+r.mode+'.'+r.size;
  function save(r){
    records.set(key(r),r);
    try{localStorage.setItem(key(r),JSON.stringify(r))}
    catch{toast('Competition results are available for this visit only.')}
  }
  function load(mode){
    const size=mode==='relay'?3:timerEvent;
    let old=records.get(key({mode,size}));
    if(!old){
      try{old=JSON.parse(localStorage.getItem(key({mode,size})))}catch{}
    }
    // Older relays always ran 2×2, 3×3, 4×4 in that order.
    const legs=mode==='relay' ? old?.legs??[2,3,4] : undefined;
    const valid=Array.isArray(legs)&&legs.length>=2&&legs.every(id=>eventIds.includes(id));
    const n=mode==='relay'?(valid?legs.length:3):({ghost:1,ranked:5})[mode]||eventInfo(size).count;
    const r={mode,size,n,rows:[],rating:1000,profile:0};
    if(mode==='relay')r.legs=valid?legs:[2,3,4];
    if(old?.size===size&&old.mode===mode&&old.n===n&&Array.isArray(old.rows)&&old.rows.length<=n&&
       (mode!=='relay'||(valid&&old.rows.every((row,i)=>row.size===legs[i])))){
      if(mode==='relay')old.legs=legs;
      // History may have been edited before this competition was opened.
      const kept=[];
      for(const row of old.rows){
        const attempt=Solves.findAttempt(row.size,row.id);
        if(mode==='ranked'&&!attempt)continue;
        if(attempt){
          row.ms=attempt.ms;
          row.penalty=attempt.penalty;
        }
        kept.push(row);
      }
      if(kept.length!==old.rows.length){old.rows=kept;save(old)}
      records.set(key(r),old);
      return old;
    }
    return r;
  }
  const delta=row=>Math.sign(row.bot-score(row))*16;
  const rating=r=>r.rating+r.rows.reduce((sum,row)=>sum+delta(row),0);
  const tier=value=>value<900?'Bronze':value<1100?'Silver':value<1300?'Gold':'Platinum';
  const pace=r=>bots[r.profile].pace;
  function summary(r){
    const {rows,mode}=r;
    if(mode==='ranked'){
      const value=rating(r);
      return `<b>${tier(value)} · ${value}</b><p>${rows.filter(row=>delta(row)>0).length} wins · ${rows.filter(row=>delta(row)<0).length} losses · ${value-r.rating>=0?'+':''}${value-r.rating} points</p>`;
    }
    if(!rows.length)return '';
    if(mode==='ghost'){
      const gap=score(rows[0])-r.target;
      return '<b>'+(gap===Infinity?'DNF':gap===0?'Tie':duration(Math.abs(gap))+(gap<0?' ahead':' behind'))+'</b>';
    }
    return '';
  }
  function relayPanel(host,r){
    const {legs,rows}=r, done=rows.length===legs.length;
    const total=duration(rows.reduce((sum,row)=>sum+score(row),0));
    host.innerHTML=`<div class="sim-head"><h1>Relay</h1>
      <button class="comp-back" data-act="free-practice">${icon('timer')} Free practice</button></div>
      <section class="relay-panel">
        <div class="sim-eyebrow">${icon('layers')} ${legs.length} legs · ${done?'Complete':rows.length?'Paused':'Setup'}</div>
        <h2>${rows.length?(done?'Total time':'Time so far')+' · '+total:'Choose your puzzles'}</h2>
        <p>${rows.length?'Times include penalties. A DNF makes the relay total DNF.':'Set the order below. The timer switches puzzles after each solve. You can repeat a puzzle.'}</p>
        <ol id="relay-legs"></ol>
        <div class="sim-actions">
          <button id="relay-edit" class="secondary">${rows.length?'Edit lineup':'+ Add puzzle'}</button>
          <button id="comp-start" class="primary">${icon('play')}${done?'Run again':rows.length?'Resume relay':'Start relay'}</button>
        </div>
      </section>`;
    const list=host.querySelector('#relay-legs');
    function draw(){
      host.querySelector('.sim-eyebrow').lastChild.textContent=' '+legs.length+' legs · '+(done?'Complete':rows.length?'Paused':'Setup');
      list.innerHTML=legs.map((id,i)=>`
        <li class="${rows.length&&i===rows.length?'relay-next':''}">
          <span class="relay-num">${i+1}</span>
          ${rows.length?`<strong>${eventInfo(id).short}</strong>
            <span class="relay-result">${rows[i]?format(rows[i]):i===rows.length?'Next':'—'}</span>`:`
            <select data-leg="${i}" aria-label="Puzzle for leg ${i+1}">${timerEvents.map(e=>
              `<option value="${e.id}" ${e.id===id?'selected':''}>${e.short}</option>`).join('')}</select>
            <button data-move="-1" aria-label="Move leg ${i+1} up" ${i===0?'disabled':''}>↑</button>
            <button data-move="1" aria-label="Move leg ${i+1} down" ${i===legs.length-1?'disabled':''}>↓</button>
            <button data-move="0" aria-label="Remove leg ${i+1}" ${legs.length===2?'disabled':''}>${icon('close')}</button>`}
        </li>`).join('');
    }
    draw();
    list.onchange=e=>{
      const input=e.target;
      legs[input.dataset.leg]=eventInfo(input.value).id;
      save(r);
    };
    function refresh(index){
      r.n=legs.length;
      save(r);
      draw();
      list.querySelectorAll('select')[index].focus();
    }
    list.onclick=e=>{
      const b=e.target.closest('[data-move]');
      if(!b||b.disabled)return;
      const i=Number(b.closest('li').querySelector('select').dataset.leg);
      const dest=i+Number(b.dataset.move);
      if(i===dest)legs.splice(i,1);
      else [legs[i],legs[dest]]=[legs[dest],legs[i]];
      refresh(Math.min(dest,legs.length-1));
    };
    host.querySelector('#relay-edit').onclick=()=>{
      if(!rows.length){
        legs.push(timerEvent);
        refresh(legs.length-1);
        return;
      }
      const edit=()=>{r.rows=[];save(r);show('relay')};
      if(done)return edit();
      const dialog=Solves.dialog('Edit this relay?',`<p>This ends the paused run. Completed solves stay in History.</p>
        <button class="primary">Edit lineup</button>`);
      dialog.querySelector('.primary').onclick=()=>{dialog.close();edit()};
    };
  }
  function show(mode){
    const r=load(mode), {size,n,rows}=r, info=eventInfo(size);
    const done=rows.length===n, pending=rows.length>0&&!done;
    const ghosts=mode==='ghost'?Solves.rows(size).filter(row=>Number.isFinite(score(row))):[];
    const description={
      ranked:'Five rounds · +16 per win · −16 per loss · Ties score zero',
      ghost:'Race your fastest or most recent finish from the current session. The race bar tracks your time against the ghost.',
    };
    const host=$('#battle-page');
    if(mode==='sim'){
      const sims=Solves.entries(size).filter(g=>g.kind==='sim').sort((a,b)=>Number(b.pinned)-Number(a.pinned));
      const attempts=Array.from({length:n},(_,i)=>`
        <li class="${rows[i]?'recorded':i===rows.length?'up-next':''}">
          <small>#${i+1}</small><strong>${rows[i]?format(rows[i]):i===rows.length?'Next':'—'}</strong>
        </li>`).join('');
      host.innerHTML=`<div class="sim-head"><h1>Comp Sim</h1>
        <button class="comp-back" data-act="free-practice">${icon('timer')} Free practice</button></div>
        <section class="sim-quick">
          <div class="sim-eyebrow">${icon('cube')} ${info.short} · Quick round</div>
          <h2>${done?'Round complete':pending?'Attempt '+(rows.length+1)+' of '+n:n===5?'Average of 5':'Mean of 3'}</h2>
          <p>${info.blind || !Timer.inspectionPreference() ? 'No inspection' : '15s inspection · +2 at 15s · DNF at 17s'}</p>
          <ol style="--attempts:${n}" aria-label="Round attempts">${attempts}</ol>
          <div class="sim-actions"><button id="comp-start" class="primary">${icon('play')}${pending?'Resume round':done?'Next round':'Start round'}</button>
          <span>${done?eventAverage(size)+' <strong>'+avg(rows,n)+'</strong>':rows.length+' of '+n+' completed'}</span></div>
        </section>
        <div class="sim-head sim-sub"><h2>Target sessions</h2>
        <button class="secondary" id="new-sim">+ New session</button></div>
        <div class="sim-sessions">${sims.length?sims.map((g,i)=>`
          <button data-sim="${i}">
            <span class="sim-name"><small>${eventInfo(g.size).short}${g.pinned?' · Pinned':''}</small><strong>${Solves.clean(g.name)}</strong></span>
            <span><small>Target</small><strong>≤ ${duration(g.target)}</strong></span>
            <span class="${g.lastRound?.hit?'met':''}"><small>Last Ao5</small><strong>${g.lastRound?.average??'—'}</strong></span>
            <span><small>Round ${Math.floor(g.count/5)+1} · ${g.count%5}/5</small>
              <span class="sim-track" aria-hidden="true">${Array.from({length:5},(_,j)=>`<i class="${j<g.count%5?'filled':''}"></i>`).join('')}</span></span>
            ${icon('right')}</button>`).join(''):`
            <div class="sim-empty">${icon('layers')}<div><strong>Set a target average</strong>
            <p>Create a session to track five-solve rounds and see how often you hit your goal.</p></div></div>`}</div>`;
      host.querySelector('#new-sim').onclick=()=>Solves.sessions(size,true);
      host.querySelectorAll('[data-sim]').forEach(b=>b.onclick=()=>Solves.activate(sims[b.dataset.sim]));
    }
    if(mode==='relay')relayPanel(host,r);
    else if(mode!=='sim')host.innerHTML=`
      <div class="sim-head"><h1>${title(mode)}</h1><span class="sim-eyebrow">${icon('cube')} ${info.name}</span></div>
      <section><h2>${done?'Set complete':pending?'In progress':mode==='ranked'?'Choose your opponent':'Ready to compete'}</h2><p>${description[mode]}</p>
      ${mode==='ranked'?`${lineup(r.profile,pending)}<p id="bot-note" aria-live="polite"></p>`:''}
      ${mode==='ghost'?(ghosts.length?`<div class="battle-bots"><button data-target="${ghosts.reduce((min,row)=>Math.min(min,score(row)),Infinity)}" aria-pressed="true">Session PB<b>${Solves.best(ghosts.map(score),1)}</b></button><button data-target="${score(ghosts.at(-1))}" aria-pressed="false">Latest finish<b>${format(ghosts.at(-1))}</b></button></div>`:'<p>Finish a timed solve in this session to unlock a ghost.</p>'):''}
      ${mode==='ghost'&&!ghosts.length?'':`<button id="comp-start" class="primary">${icon('play')}${pending?'Resume · '+(rows.length+1)+' / '+n:done?'Start next '+(mode==='ranked'?'set':'run'):'Start'}</button>`}
      <button class="comp-back" data-act="free-practice">Free practice</button></section>
      <section><h2>${rows.length} / ${n} ${n===1?'attempt':'attempts'}</h2>
      ${summary(r)}
      ${rows.length?`<table><thead><tr><th>Event</th><th>You</th>${mode==='ranked'?'<th>'+bots[r.profile].name+'</th><th>Points</th>':mode==='ghost'?'<th>Ghost</th>':''}</tr></thead><tbody>
        ${rows.map(row=>`<tr><td>${eventInfo(row.size).short}</td><td>${format(row)}</td>${mode==='ranked'?`<td>${duration(row.bot)}</td><td>${delta(row)}</td>`:mode==='ghost'?'<td>'+duration(r.target)+'</td>':''}</tr>`).join('')}</tbody></table>`:''}
      <p>Results are saved locally. Each attempt also appears in Solve history.</p></section>`;
    let profile=r.profile;
    function choose(attr,button){
      host.querySelectorAll('[data-'+attr+']').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    }
    if(mode==='ranked'){
      const note=()=>$('#bot-note').textContent=bots[profile].name+' · '+bots[profile].detail;
      note();
      host.querySelectorAll('[data-profile]').forEach(b=>b.onclick=()=>{profile=+b.dataset.profile;choose('profile',b);note()});
    }
    host.querySelectorAll('[data-target]').forEach(b=>b.onclick=()=>choose('target',b));
    const start=$('#comp-start');
    function begin(){
      if(done){
        if(mode==='ranked')r.rating=rating(r);
        r.rows=[];
      }
      r.profile=profile;
      if(mode==='ghost')r.target=Number(host.querySelector('[data-target][aria-pressed=true]').dataset.target);
      Battle.stop();
      active=r;
      save(r);
      if(mode==='relay'){
        relayOrigin=timerEvent;
        timerEvent=r.legs[r.rows.length];
      }
      navigate('timer');
    }
    if(start)start.onclick=begin;
  }
  function badge(){
    if(!active)return;
    $('#battle-badge')?.remove();
    const {mode,n,rows,target,profile}=active;
    const text=mode==='ghost'?'Ghost · '+duration(target):mode==='ranked'?portrait(profile)+bots[profile].name+' · '+bots[profile].pace+'s':title(mode);
    const last=rows.at(-1);
    const result=mode==='ranked'&&last?` · ${['Loss','Tie','Win'][1+Math.sign(delta(last))]} vs ${duration(last.bot)}`:'';
    $('.time-stage').insertAdjacentHTML('afterbegin',`<button id="battle-badge" data-act="competition:${mode}">${text} · ${rows.length+1}/${n} · ${eventInfo(timerEvent).short}${result} · Pause</button>`);
    for(const b of document.querySelectorAll('[data-t="manual"],[data-t="skip"]'))b.disabled=true;
    if(mode==='ghost')$('#touchZone').insertAdjacentHTML('beforeend','<progress id="ghost-race" aria-label="Ghost pace" max="1"></progress>');
  }
  function race(elapsed,blind){
    if(active?.mode!=='ghost'||blind)return;
    const meter=$('#ghost-race');
    meter.value=Math.min(1,elapsed/Math.max(1,active.target));
    meter.classList.toggle('behind',meter.value===1);
  }
  function opponent(){
    return active?.mode==='ranked' ? {profile:active.profile,pace:pace(active),round:active.rows.length} : null;
  }
  function finish(size,attempt,plannedTime){
    if(!active||attempt.source==='Manual')return false;
    const r=active,{id,ms,penalty}=attempt;
    const row={size,id,ms,penalty};
    if(r.mode==='ranked')row.bot=plannedTime ?? botTime(r.profile,pace(r),r.rows.length);
    r.rows.push(row);
    save(r);
    if(r.rows.length===r.n){
      navigate('competition',r.mode);
      return true;
    }
    if(r.mode==='relay'){
      timerEvent=r.legs[r.rows.length];
      navigate('timer');
      return true;
    }
    badge();
    return false;
  }
  // Keep the original round order and opponent times if deletion is undone.
  function removeRankedAttempts(size,attempts){
    const r=records.get(key({mode:'ranked',size}));
    if(!r?.rows.length)return;
    const ids=new Set(attempts.map(row=>row.id));
    const previous=r.rows;
    const remaining=previous.filter(row=>!ids.has(row.id));
    if(remaining.length===previous.length)return;
    const replace=rows=>{
      r.rows=rows;
      save(r);
      if(active===r)badge();
    };
    replace(remaining);
    return ()=>replace(previous);
  }
  window.addEventListener('solveschange',({detail:{size}})=>{
    if(!size)return;
    const rows=new Map(Solves.rows(size).map(row=>[row.id,row]));
    for(const r of records.values()){
      for(const row of r.rows){
        const edit=rows.get(row.id);
        if(edit&&(row.ms!==edit.ms||row.penalty!==edit.penalty)){
          row.ms=edit.ms;
          row.penalty=edit.penalty;
          save(r);
          if(active===r&&r.mode==='ranked')badge();
        }
      }
    }
  });
  return {modes,bots,botTime,lineup,portrait,opponent,show,badge,inspection,race,finish,pause,removeRankedAttempts,inProgress:()=>!!active};
})();

