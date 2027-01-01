const Competition = (() => {
  const modes = [
    ['sim','Competition simulator','timer'],
    ['ranked','Ranked bot battles','progress'],
    ['daily','Daily scramble','shuffle'],
    ['weekly','Weekly competition','history'],
    ['relay','Relay mode','layers'],
    ['ghost','Ghost racing','stats'],
  ];
  const bots = [
    {name:'Orbit', style:'Steady', detail:'Stays within 4% of pace.'},
    {name:'Nova', style:'Closer', detail:'Speeds up through each five-round set.'},
    {name:'Bolt', style:'Wildcard', detail:'Swings up to 24% either way.'},
  ];
  function botTime(i,pace,round,random=Math.random()){
    const variation=[.04,.09,.24][i];
    const factor=1+(random*2-1)*variation+(i===1?.04*(2-round%5):0);
    return Math.round(100*pace*factor)*10;
  }
  const {score,duration,avg,format}=Solves;
  const records=new Map();
  let active, relayOrigin, releaseDaily;
  function pause(){
    releaseDaily?.();
    releaseDaily=undefined;
    if(active?.mode==='relay')timerEvent=relayOrigin;
    active=null;
  }
  const title=mode=>modes.find(([id])=>id===mode)[1];
  const legs=[2,3,4];
  const fixed=()=>active?.sequences?.[active.rows.length];
  const inspection=()=>['sim','weekly'].includes(active?.mode);
  const key=r=>'cubeflow.competition.v1.'+r.mode+'.'+r.size;
  const day=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  function period(mode){
    const d=new Date();
    if(mode==='weekly')d.setDate(d.getDate()-(d.getDay()+6)%7);
    return ['weekly','daily'].includes(mode)?day(d):'';
  }
  function sequence(r,i){
    const info=eventInfo(r.size);
    const type=info.size?String(info.size).repeat(3):r.size;
    const generator=new scrambow.Scrambow().setType(type).setSeed([r.mode,r.size,r.period,i].join('/'));
    return generator.get()[0].scramble_string.trim();
  }
  function save(r){
    records.set(key(r),r);
    try{localStorage.setItem(key(r),JSON.stringify(r))}
    catch{toast('Competition results are available for this visit only.')}
  }
  function load(mode){
    const size=mode==='relay'?3:timerEvent;
    const n=({daily:1,ghost:1,relay:3,ranked:5})[mode]||eventInfo(size).count;
    const r={mode,size,n,period:period(mode),rows:[],rating:1000,profile:0};
    let old=records.get(key(r));
    try{
      if(!old || mode==='daily'){
        const stored=JSON.parse(localStorage.getItem(key(r)));
        if(stored?.period===r.period)old=stored;
      }
    }catch{}
    if(old?.period===r.period&&old.size===size&&old.mode===mode&&old.n===n&&Array.isArray(old.rows)){
      // History may have been edited before this competition was opened.
      for(const row of old.rows){
        const attempt=Solves.findAttempt(row.size,row.id);
        if(attempt){
          row.ms=attempt.ms;
          row.penalty=attempt.penalty;
        }
      }
      records.set(key(r),old);
      return old;
    }
    if(r.period)r.sequences=Array.from({length:n},(_,i)=>sequence(r,i));
    return r;
  }
  const delta=row=>Math.sign(row.bot-score(row))*16;
  const rating=r=>r.rating+r.rows.reduce((sum,row)=>sum+delta(row),0);
  const tier=value=>value<900?'Bronze':value<1100?'Silver':value<1300?'Gold':'Platinum';
  const pace=r=>eventInfo(r.size).pace*2**((1000-r.rating)/600);
  function standings(r){
    const results=bots.map((bot,i)=>{
      const rounds=r.rows.map((row,j)=>({
        ms:botTime(i,eventInfo(r.size).pace*[1.4,1,.75][i],j,((Date.parse(r.period)/86400000*13+i*31+j*47)%101)/100),
        penalty:0
      }));
      return [bot.name,avg(rounds,r.n)];
    });
    results.push(['You',avg(r.rows,r.n)]);
    const seconds=s=>s==='DNF'?Infinity:s.split(':').reduce((v,x)=>v*60+Number(x),0);
    results.sort((a,b)=>seconds(a[1])-seconds(b[1]));
    return '<h2>Local standings</h2>'+results.map(([name,value],i)=>
      `<p>${i+1}. ${name} · ${value}</p>`).join('');
  }
  function summary(r){
    const {rows,mode,n}=r;
    if(mode==='ranked'){
      const value=rating(r);
      return `<b>${tier(value)} · ${value}</b><p>${rows.filter(row=>delta(row)>0).length} wins · ${rows.filter(row=>delta(row)<0).length} losses · ${value-r.rating>=0?'+':''}${value-r.rating} points</p>`;
    }
    if(mode==='relay')return '<b>Total · '+duration(rows.reduce((sum,row)=>sum+score(row),0))+'</b>';
    if(!rows.length)return '';
    if(mode==='ghost'){
      const gap=score(rows[0])-r.target;
      return '<b>'+(gap===Infinity?'DNF':gap===0?'Tie':duration(Math.abs(gap))+(gap<0?' ahead':' behind'))+'</b>';
    }
    if(mode==='daily')return '<b>'+format(rows[0])+'</b>';
    return `<b>${eventAverage(r.size)} · ${avg(rows,n)}</b>`+(rows.length===n&&mode==='weekly'?standings(r):'');
  }
  function show(mode){
    const r=load(mode), {size,n,rows}=r, info=eventInfo(size);
    const done=rows.length===n, pending=rows.length>0&&!done;
    const ghosts=mode==='ghost'?Solves.rows(size).filter(row=>Number.isFinite(score(row))):[];
    const description={
      sim:`Complete ${n} attempts for an ${eventAverage(size)} result. ${info.blind?'No inspection for blindfolded events.':'Inspection is on. +2 at 15 seconds, DNF at 17.'}`,
      ranked:'Five rounds against a bot. Win 16 points per victory, lose 16 per defeat. Higher ratings bring faster opponents in the next set.',
      daily:'One attempt on your device per event each day. The scramble changes at local midnight.',
      weekly:`One ${eventAverage(size)} per event each week against three simulated opponents. A new set starts Monday, local time.`,
      relay:'Time three legs in order. The timer switches puzzles automatically. Only solving time and penalties count. A DNF ends your chance of a valid total.',
      ghost:'Race your fastest or most recent finish from the current session. The race bar tracks your time against the ghost.',
    };
    const host=$('#battle-page');
    if(mode==='sim'){
      const sims=Solves.entries(size).filter(g=>g.kind==='sim').sort((a,b)=>Number(b.pinned)-Number(a.pinned));
      host.innerHTML=`<div class="sim-head"><div><h1>Comp Sim</h1>
        <p>Five attempts per round. Set a target and track each average separately.</p></div>
        <button class="primary" id="new-sim">+ New Comp Sim</button></div>
        ${sims.length?`<h2 class="sim-title">Your sessions</h2><div class="sim-sessions">${sims.map((g,i)=>
          `<button data-sim="${i}"><span><b>${Solves.clean(g.name)}</b>
          <small>${eventInfo(g.size).short} · Target ≤ ${duration(g.target)} · ${Math.floor(g.count/5)} rounds complete</small></span>
          <strong>Attempt ${g.count%5+1}/5 ${icon('right')}</strong></button>`).join('')}</div>`:''}
        <details class="sim-quick" ${pending||done?'open':''}><summary>Quick simulation · ${info.short}${pending?' · In progress':''}</summary></details>`;
      host.querySelector('#new-sim').onclick=()=>Solves.sessions(size,true);
      host.querySelectorAll('[data-sim]').forEach(b=>b.onclick=()=>Solves.activate(sims[b.dataset.sim]));
    }
    const content=mode==='sim'?host.querySelector('.sim-quick'):host;
    if(content===host)host.replaceChildren();
    content.insertAdjacentHTML('beforeend',`
      ${mode==='sim'?'':`<h1>${title(mode)}</h1>`}
      <p>${mode==='relay'?'2×2 → 3×3 → 4×4':info.name}${r.period?' · '+(mode==='weekly'?'Week of ':'')+r.period:''}</p>
      <section><h2>${done?'Complete':pending?'In progress':'Ready to compete'}</h2><p>${description[mode]}</p>
      ${mode==='ranked'?`<div class="battle-bots">${bots.map((bot,i)=>`<button data-profile="${i}" aria-pressed="${i===r.profile}" ${pending?'disabled':''}>${bot.name}<b>${bot.style}</b></button>`).join('')}</div>
        <p id="bot-note"></p>`:''}
      ${mode==='ghost'?(ghosts.length?`<div class="battle-bots"><button data-target="${ghosts.reduce((min,row)=>Math.min(min,score(row)),Infinity)}" aria-pressed="true">Session PB<b>${Solves.best(ghosts.map(score),1)}</b></button><button data-target="${score(ghosts.at(-1))}" aria-pressed="false">Latest finish<b>${format(ghosts.at(-1))}</b></button></div>`:'<p>Finish a timed solve in this session to unlock a ghost.</p>'):''}
      ${mode==='daily'?`<p class="comp-seq">${Solves.clean(r.sequences[0])}</p>`:''}
      ${done&&r.period||mode==='ghost'&&!ghosts.length?'':`<button id="comp-start" class="primary">${icon('play')}${pending?'Resume · '+(rows.length+1)+' / '+n:done?'Start next '+(mode==='ranked'?'set':'run'):'Start'}</button>`}
      <button class="comp-back" data-act="page:timer">Free practice</button></section>
      <section><h2>${rows.length} / ${n} ${mode==='relay'?'legs':n===1?'attempt':'attempts'}</h2>
      ${summary(r)}
      ${rows.length?`<table><thead><tr><th>Event</th><th>You</th>${mode==='ranked'?'<th>'+bots[r.profile].name+'</th><th>Points</th>':mode==='ghost'?'<th>Ghost</th>':''}</tr></thead><tbody>
        ${rows.map(row=>`<tr><td>${eventInfo(row.size).short}</td><td>${format(row)}</td>${mode==='ranked'?`<td>${duration(row.bot)}</td><td>${delta(row)}</td>`:mode==='ghost'?'<td>'+duration(r.target)+'</td>':''}</tr>`).join('')}</tbody></table>`:''}
      <p>Results are saved locally. Each attempt also appears in Solve history.</p></section>`);
    let profile=r.profile;
    function choose(attr,button){
      host.querySelectorAll('[data-'+attr+']').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    }
    if(mode==='ranked'){
      const note=()=>$('#bot-note').textContent=bots[profile].detail+' Base pace '+duration(pace(done?{size,rating:rating(r)}:r)*1000)+'.';
      note();
      host.querySelectorAll('[data-profile]').forEach(b=>b.onclick=()=>{profile=+b.dataset.profile;choose('profile',b);note()});
    }
    host.querySelectorAll('[data-target]').forEach(b=>b.onclick=()=>choose('target',b));
    const start=$('#comp-start');
    function begin(){
      if(r.period!==period(mode))return show(mode);
      if(mode==='daily' && load(mode).rows.length)return show(mode);
      if(done){
        if(mode==='ranked')r.rating=rating(r);
        r.rows=[];
      }
      r.profile=profile;
      if(mode==='ghost')r.target=Number(host.querySelector('[data-target][aria-pressed=true]').dataset.target);
      Battle.stop();
      active=r;
      if(mode!=='daily')save(r);
      if(mode==='relay'){
        relayOrigin=timerEvent;
        timerEvent=legs[r.rows.length];
      }
      navigate('timer');
    }
    if(start)start.onclick=()=>{
      if(mode!=='daily'||!navigator.locks)return begin();
      // Hold the event lock through the history write. Closing the tab releases it too.
      navigator.locks.request(key(r),{ifAvailable:true},lock=>{
        if(!start.isConnected)return;
        if(!lock)return toast('Daily scramble is open in another tab.');
        begin();
        if(active===r)return new Promise(resolve=>{releaseDaily=resolve});
      });
    };
  }
  function badge(){
    if(!active)return;
    const {mode,n,rows,target,profile}=active;
    const text=mode==='ghost'?'Ghost · '+duration(target):mode==='ranked'?bots[profile].name:title(mode);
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
  function canRecord(){
    if(active?.mode!=='daily')return true;
    if(active.period===period('daily')&&!load('daily').rows.length)return true;
    navigate('competition','daily');
    toast('This daily scramble has expired or was already completed.');
    return false;
  }
  function finish(size,attempt){
    if(!active||attempt.source==='Manual')return false;
    const r=active,{id,ms,penalty}=attempt;
    const row={size,id,ms,penalty};
    if(r.mode==='ranked')row.bot=botTime(r.profile,pace(r),r.rows.length);
    r.rows.push(row);
    save(r);
    if(r.rows.length===r.n){
      navigate('competition',r.mode);
      return true;
    }
    if(r.mode==='relay'){
      timerEvent=legs[r.rows.length];
      navigate('timer');
      return true;
    }
    $('#battle-badge').remove();
    badge();
    return false;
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
        }
      }
    }
  });
  return {modes,bots,botTime,show,badge,fixed,inspection,race,canRecord,finish,pause,inProgress:()=>!!active};
})();

