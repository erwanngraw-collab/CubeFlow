const Progression = (() => {
  const key='cubeflow.practice.v1';
  const dayMs=86400000;
  // Calendar days keep adjacent local dates consecutive across daylight saving changes.
  function day(time=Date.now()){
    const d=new Date(time);
    return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/dayMs;
  }
  const label=(id,options)=>new Date(id*dayMs).toLocaleDateString(undefined,{...options,timeZone:'UTC'});
  const empty=()=>({cross:0,pairs:0,recognized:0,missed:0,solves:0,custom:0});
  let drills={},unsaved=false;
  function read(){
    if(unsaved)return;
    try{
      const data=JSON.parse(localStorage.getItem(key)||'{}');
      if(data&&typeof data==='object'&&!Array.isArray(data))drills=data;
    }catch{unsaved=true}
  }
  function record(kind){
    read();
    const entry=drills[day()]??={};
    entry[kind]=(Number(entry[kind])||0)+1;
    try{
      if(!unsaved)localStorage.setItem(key,JSON.stringify(drills));
    }catch{unsaved=true}
    if(unsaved)toast('Drill progress is available for this visit only.');
  }
  function quests(id){
    const pair=id%2===0;
    const n=[3,5,8,5,3,10,5][id%7];
    return [
      ['solves',n,'Finish '+n+' solves','page:timer','timer'],
      [pair?'pairs':'cross',2,pair?'Solve two F2L pairs':'Solve two crosses',pair?'training:pairs':'training:cross',pair?'layers':'trainer2'],
      ['recognized',3,'Identify three cases correctly','training:recognize','finder'],
    ];
  }
  function activity(){
    read();
    const today=day(),days=new Map(),totals=empty(),events=new Set();
    function add(id,kind,n=1){
      if(!Number.isInteger(id)||id>today||!Number.isSafeInteger(n)||n<1)return;
      if(!days.has(id))days.set(id,empty());
      days.get(id)[kind]+=n;
      totals[kind]+=n;
    }
    for(const size of eventIds){
      for(const row of Solves.collection(size).attempts){
        if(row.practice||row.penalty<0||day(row.date)>today)continue;
        add(day(row.date),'solves');
        events.add(size);
      }
    }
    for(const config of Object.values(sections)){
      try{
        const history=(config.db??JSON.parse(localStorage.getItem(config.key)))?.history;
        if(Array.isArray(history))for(const attempt of history){
          if(Number.isFinite(attempt?.date))add(day(attempt.date),'custom');
        }
      }catch{}
    }
    for(const [id,entry] of Object.entries(drills)){
      for(const kind of ['cross','pairs','recognized','missed'])add(+id,kind,entry?.[kind]??0);
    }
    let longest=0,current=0,previous,perfect=0;
    for(const id of [...days.keys()].sort((a,b)=>a-b)){
      current=id===previous+1?current+1:1;
      longest=Math.max(longest,current);
      previous=id;
      if(quests(id).every(([kind,n])=>days.get(id)[kind]>=n))perfect++;
    }
    if(!days.has(today)&&!days.has(today-1))current=0;
    return {today,days,totals,current,longest,perfect,events:events.size};
  }
  const titles={badges:'Achievement badges',quests:'Daily quests',streaks:'Practice streaks'};
  const bar=(value,n,name)=>`<progress aria-label="${name}" value="${Math.min(value,n)}" max="${n}"></progress>`;
  const count=n=>n+' day'+(n===1?'':'s');
  function badges({totals:t,longest,perfect,events}){
    const list=[
      ['First finish','Finish a solve',t.solves,1,'timer'],
      ['Century','Finish 100 solves',t.solves,100,'stats'],
      ['Four figures','Finish 1,000 solves',t.solves,1000,'progress'],
      ['All-rounder','Finish three different events',events,3,'cube'],
      ['Cross specialist','Solve 10 crosses',t.cross,10,'trainer2'],
      ['Pair builder','Solve 25 F2L pairs',t.pairs,25,'layers'],
      ['Sharp eye','Identify 20 cases correctly',t.recognized,20,'finder'],
      ['Case study','Grade 10 custom practice attempts',t.custom,10,'book'],
      ['Full day','Complete all quests in a day',perfect,1,'check'],
      ['Hat trick','Practice three days in a row',longest,3,'history'],
      ['Full week','Practice seven days in a row',longest,7,'history'],
      ['Dedicated','Practice 30 days in a row',longest,30,'history'],
    ];
    return `<p>${list.filter(([, ,v,n])=>v>=n).length} of ${list.length} earned across all events and sessions</p>
      <div class="pr-grid">${list.map(([name,desc,v,n,glyph])=>`<article class="${v>=n?'earned':''}">
        <div class="pr-row"><span class="pr-icon">${icon(glyph)}</span><small>${v>=n?'Earned ✓':v+' / '+n}</small></div>
        <h2>${name}</h2><p>${desc}</p>${bar(v,n,name)}</article>`).join('')}</div>`;
  }
  function daily({today,days}){
    const data=days.get(today)||empty(),list=quests(today);
    const done=list.filter(([kind,n])=>data[kind]>=n).length;
    return `<p>${label(today,{weekday:'long',month:'long',day:'numeric'})} · ${done} of 3 complete · Resets at local midnight</p>
      ${list.map(([kind,n,name,action,glyph])=>`<article class="pr-row ${data[kind]>=n?'earned':''}">
        <span class="pr-icon">${icon(glyph)}</span><div class="pr-task"><h2>${name}</h2>
        ${bar(data[kind],n,name)}<small>${Math.min(data[kind],n)} / ${n}</small></div>
        ${data[kind]>=n?'<strong>Done ✓</strong>':`<button class="primary" data-act="${action}">${data[kind]?'Continue':'Start'} ${icon('right')}</button>`}
      </article>`).join('')}
      <p>Each setup counts once. Use Check moves to finish a cross or pair. DNFs are excluded.</p>`;
  }
  function streaks({today,days,current,longest}){
    const stats=[['Current streak',current],['Longest streak',longest],['Practice days',days.size]];
    const start=today-27;
    return `<p>Finish a solve, grade a custom practice attempt, solve a cross or pair, or answer a recognition question to count the day.</p>
      <div class="pr-grid">${stats.map(([name,n])=>`<article><small>${name}</small><b>${count(n)}</b></article>`).join('')}</div>
      <article><div class="pr-row"><h2>Last 28 days</h2><small>${days.has(today)?'Practiced today ✓':'No practice today'}</small></div>
      <div class="pr-days">${Array.from({length:7},(_,i)=>`<small>${label(start+i,{weekday:'short'})}</small>`).join('')}
      ${Array.from({length:28},(_,i)=>{
        const id=start+i;
        return `<button data-day="${id}" aria-label="${label(id,{month:'long',day:'numeric'})}, ${days.has(id)?'practiced':'inactive'}" class="${days.has(id)?'earned':''}">${label(id,{day:'numeric'})}</button>`;
      }).join('')}</div><output aria-live="polite"></output></article>`;
  }
  let midnight;
  function show(view){
    const data=activity();
    main.innerHTML=`<section id="progression" data-view="${view}"><h1>${titles[view]}</h1>
      ${({badges,quests:daily,streaks})[view](data)}
      ${unsaved?'<p role="alert">Drill progress is available for this visit only.</p>':''}</section>`;
    const root=$('#progression');
    if(view==='streaks'){
      const buttons=root.querySelectorAll('[data-day]');
      buttons.forEach(b=>b.onclick=()=>{
        const id=+b.dataset.day,d=data.days.get(id)||empty();
        buttons.forEach(x=>x.setAttribute('aria-pressed',String(b===x)));
        root.querySelector('output').textContent=label(id,{month:'short',day:'numeric'})+
          ' · Solves '+d.solves+' · Crosses '+d.cross+' · Pairs '+d.pairs+' · Recognition '+(d.recognized+d.missed)+' · Custom practice '+d.custom;
      });
      buttons[27].click();
    }
    clearTimeout(midnight);
    midnight=setTimeout(()=>{if(root.isConnected)show(view)},new Date().setHours(24,0,0,0)-Date.now()+100);
  }
  function refresh(){
    const view=document.querySelector('#progression')?.dataset.view;
    if(view)show(view);
  }
  window.addEventListener('solveschange',refresh);
  window.addEventListener('storage',e=>{if([key,'cubeflow1','cubeflow2x2'].includes(e.key))refresh()});
  return {show,record};
})();
