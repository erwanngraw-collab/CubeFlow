window.Statistics = (() => {
  const panels = [
    ['museum','PB museum','bookmark'],
    ['consistency','Consistency score','trainer2'],
    ['cubes','Cube collection','cube'],
    ['distribution','Time distribution','progress'],
    ['averages','Extended averages','list'],
    ['recap','Monthly recap','history'],
  ];
  const {score, duration, clean, best, avg} = Solves;
  const mean = times => times.reduce((a,b)=>a+b,0)/times.length;
  const count = n => n===1?'1 attempt':n+' attempts';
  const metric = (title,value) => `<div><small>${title}</small><strong>${value}</strong></div>`;
  const label = n => n===1?'Single':n===3?'Mo3':'Ao'+n;
  const date = ms => new Date(ms).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'});

  function consistency(times){
    if(times.length<2)return '<p>Finish two solves to measure consistency.</p>';
    const m=mean(times);
    const sd=Math.sqrt(mean(times.map(t=>(t-m)**2)));
    const points=m?Math.max(0,Math.round(100*(1-sd/m))):100;
    return `<strong class="st-score">${points}<small> / 100</small></strong>
      <meter min="0" max="100" value="${points}" aria-label="Consistency"></meter>
      <div class="st-metrics">${metric('Mean',duration(m))}${metric('Std. deviation',duration(sd))}</div>
      <p>100 minus the standard deviation as a percentage of the mean, with a minimum of 0. DNFs excluded.</p>`;
  }

  function histogram(times,bins){
    if(!times.length)return '<p>Finish a solve to see your distribution.</p>';
    const min=times.reduce((a,b)=>Math.min(a,b)), max=times.reduce((a,b)=>Math.max(a,b));
    const width=Math.max(10,Math.ceil((max-min+10)/(bins*10))*10);
    const counts=Array(Math.floor((max-min)/width)+1).fill(0);
    for(const t of times)counts[Math.floor((t-min)/width)]++;
    const peak=Math.max(...counts);
    return counts.map((n,i)=>{
      const start=min+i*width,end=Math.min(max,start+width-10);
      return `<div class="st-bin"><span>${duration(start)}${end>start?' – '+duration(end):''}</span>
        <div><i style="width:${100*n/peak}%"></i></div><b>${n}</b></div>`;
    }).join('');
  }

  function recap(rows,month){
    const subset=rows.filter(r=>monthKey(r.date)===month);
    const times=subset.map(score).filter(Number.isFinite);
    const days=new Set(subset.map(r=>new Date(r.date).getDate()));
    return `<div class="st-metrics">${metric('Attempts',subset.length)}${metric('Active days',days.size)}
      ${metric('Best single',best(times,1))}${metric('Mean',times.length?duration(mean(times)):'—')}
      ${metric('DNF',subset.length-times.length)}</div>`;
  }
  function monthKey(ms){
    const d=new Date(ms);
    return d.getFullYear()*12+d.getMonth();
  }

  function show(size,state={}){
    const rows=Solves.rows(size),times=rows.map(score),ok=times.filter(Number.isFinite);
    const sim=Solves.session(size).kind==='sim';
    const {active,cubes,attempts}=Solves.collection(size);
    const months=new Map([Date.now(),...attempts.map(r=>r.date)].map(ms=>[monthKey(ms),ms]));
    const records=[];
    const averages=[1,3,5,12,25,50,100,200,500,1000].map(n=>{
      const pb=best(times,n,(i,value)=>records.push({i,n,value}));
      return `<tr><th>${label(n)}</th><td>${avg(rows,n)}</td><td class="sv-lime">${pb}</td></tr>`;
    }).join('');
    records.reverse().sort((a,b)=>b.i-a.i);
    const cubeRows=new Map(cubes.map(c=>[c.id,[]]));
    for(const r of attempts)cubeRows.get(r.cube)?.push(score(r));
    main.innerHTML=`<section class="sv" id="statistics">
      <div class="sv-flex"><h1>Statistics</h1><div class="sv-controls">
        <button class="sv-btn" data-act="page:history">Solve history</button>
        <button class="sv-btn sv-yes" id="st-session">Manage sessions</button></div></div>
      <div class="sv-sub"><b class="sv-lime">${eventInfo(size).name}</b> &nbsp; / &nbsp; ${clean(Solves.name(size))} · ${count(rows.length)}</div>
      ${sim && (!state.panel || ['averages','museum'].includes(state.panel)) ? Rounds.html(size) : ''}
      <div class="st-grid">
        <section class="sv-panel" data-panel="consistency"><h2>Consistency score</h2>${consistency(ok)}</section>
        <section class="sv-panel" data-panel="distribution"><div class="sv-flex"><h2>Time distribution</h2>
          <select aria-label="Maximum time bins" id="st-bins">${[5,8,12].map(n=>`<option value="${n}">Up to ${n} bins</option>`).join('')}</select></div>
          <p>${ok.length===1?'1 finish':ok.length+' finishes'} · ${times.length-ok.length} DNF</p><div id="st-chart"></div></section>
        <section class="sv-panel" data-panel="averages"><h2>${sim?'Rolling practice averages':'Extended averages'}</h2>
          ${sim?'<p>These windows can span rounds. Only the separate rounds above count toward your target.</p>':''}
          <table><thead><tr><th>Window</th><th>Current</th><th>Best</th></tr></thead><tbody>${averages}</tbody></table></section>
        <section class="sv-panel" data-panel="museum"><div class="sv-flex"><h2>PB museum</h2>
          <select id="st-filter" aria-label="Record type"><option value="0">All records</option>
          ${[...new Set(records.map(r=>r.n))].sort((a,b)=>a-b).map(n=>`<option value="${n}">${label(n)}</option>`).join('')}</select></div>
          <p>${sim?'Singles and rolling practice records':'Session records'}, newest first · Select a record to review the final solve.</p><div id="st-records"></div></section>
      </div>
      <section class="sv-panel" data-panel="recap"><div class="sv-flex"><h2>Monthly recap</h2>
        <select id="st-month" aria-label="Recap month">${[...months].sort(([a],[b])=>b-a).map(([key,ms])=>
          `<option value="${key}">${new Date(ms).toLocaleDateString(undefined,{month:'long',year:'numeric'})}</option>`).join('')}</select></div>
        <p>${eventInfo(size).name} · All sessions</p><div id="st-recap"></div></section>
      <section class="sv-panel" data-panel="cubes"><div class="sv-flex"><h2>Cube collection</h2>
        <button class="sv-btn sv-yes" data-cube="add">+ Add cube</button></div>
        <p>${eventInfo(size).name} · All sessions · New solves use the active cube. Assign earlier solves in History.</p>
        ${cubes.map(c=>{
          const t=cubeRows.get(c.id);
          return `<div class="sv-flex st-cube" data-id="${c.id}"><div><b>${clean(c.name)}</b>
            <p>${count(t.length)} · Best ${best(t,1)}</p></div><div class="sv-controls">
            <button class="sv-btn ${active===c.id?'sv-lime':''}" data-cube="use">${active===c.id?'Active · Unset':'Use cube'}</button>
            <button class="sv-btn" data-cube="rename">Rename</button><button class="sv-btn sv-danger" data-cube="remove">Remove</button></div></div>`;
        }).join('')}</section></section>`;
    const root=main.querySelector('#statistics');
    if(state.panel){
      for(const card of root.querySelectorAll('[data-panel]'))card.hidden=card.dataset.panel!==state.panel;
      root.querySelector('.st-grid').style.display='block';
    }
    function select(id,initial,render){
      const el=root.querySelector('#st-'+id);
      el.value=state[id]??initial;
      if(el.selectedIndex<0)el.selectedIndex=0;
      el.onchange=()=>render(state[id]=Number(el.value));
      el.onchange();
    }
    select('bins',8,n=>root.querySelector('#st-chart').innerHTML=histogram(ok,n));
    select('month',monthKey(Date.now()),key=>root.querySelector('#st-recap').innerHTML=recap(attempts,key));
    select('filter',0,n=>{
      const list=records.filter(r=>!n||r.n===n);
      const panel=root.querySelector('#st-records');
      let limit=30;
      function render(){
        panel.innerHTML=list.length?list.slice(0,limit).map(r=>
          `<button data-index="${r.i}"><b>${label(r.n)}</b><small>${date(rows[r.i].date)} · #${r.i+1}</small><strong>${r.value}</strong></button>`).join(''):
          '<p>Your first finish will open the museum.</p>';
        if(list.length>limit){
          panel.insertAdjacentHTML('beforeend','<button class="sv-btn">Show older records</button>');
          panel.lastChild.onclick=()=>{limit+=30;render()};
        }
      }
      render();
    });
    root.querySelector('#st-session').onclick=()=>Solves.sessions(size);
    root.onclick=e=>{
      const button=e.target.closest('button');
      if(!button)return;
      if(button.dataset.index!=null)Solves.edit(size,rows[button.dataset.index].id);
      const action=button.dataset.cube;
      if(!action)return;
      const id=button.closest('[data-id]')?.dataset.id||'';
      if(action==='use')return Solves.changeCube(size,'use',active===id?'':id);
      const name=clean(cubes.find(c=>c.id===id)?.name);
      const remove=action==='remove';
      const d=Solves.dialog(remove?'Remove cube':id?'Rename cube':'Add cube',`<form>
        ${remove?`<p>Remove ${name} from your collection? Its solves will stay in History without a cube assigned.</p>`:
          `<label>Model or nickname<input required maxlength="60" value="${name}" placeholder="e.g. Tornado V3"></label>`}
        <button class="sv-btn ${remove?'sv-danger':'sv-yes'}">${remove?'Remove':id?'Save':'Add and use'}</button></form>`);
      d.querySelector('form').onsubmit=event=>{
        event.preventDefault();
        const error=Solves.changeCube(size,remove?'remove':'save',id,d.querySelector('input')?.value);
        if(error)d.querySelector('[role=alert]').textContent=error;
        else d.close();
      };
    };
    root.refresh=()=>show(size,state);
  }
  window.addEventListener('solveschange',()=>document.querySelector('#statistics')?.refresh());
  return {show,panels};
})();
