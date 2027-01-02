const cfopSteps = ['Cross','F2L','OLL','PLL'];
// Separate, versioned full-solve history. No algorithm-training records are read or changed.
(() => {
  'use strict';
  const key = 'cubeflow.solves.v1';
  const uid = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
  const fresh = () => ({cubes:[],active:'',current:'default', groups:[{id:'default', name:'Session 1', rows:[]}]});
  const clean = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let db={version:1,...Object.fromEntries(eventIds.map(id=>[id,fresh()]))}, last=null, dirty=false, locked=false;
  const get = size => db[size].groups.find(g=>g.id===db[size].current);
  const name = size => get(size).name;
  const rows = size => get(size).rows.map(r=>({...r}));
  let todayOnly=false;
  function visibleRows(size){
    const all=rows(size);
    if(!todayOnly)return all;
    const start=new Date();
    start.setHours(0,0,0,0);
    const end=new Date(start);
    end.setDate(end.getDate()+1);
    return all.filter(r=>r.date>=start.getTime()&&r.date<end.getTime());
  }
  function toggleToday(){
    todayOnly=!todayOnly;
    if(page==='history')history(timerEvent);
    toast(todayOnly?'Today only · Press T to show all solves':'All session solves');
  }
  function session(size,group=get(size),includeRound=false){
    const {id,name,kind='standard',target=0,pinned=false}=group;
    const count=group.rows.length;
    const end=count-count%5;
    const lastRound=includeRound&&kind==='sim'&&end ? Rounds.result(group.rows.slice(end-5,end),target) : null;
    return {size,id,name,kind,target,pinned,count,current:group===get(size),lastRound};
  }
  function findAttempt(size,id){
    for(const group of db[size]?.groups ?? []){
      const row=group.rows.find(r=>r.id===id);
      if(row)return {ms:row.ms,penalty:row.penalty};
    }
  }
  function text(value,max){
    if(typeof value!=='string'||value.length>max)throw Error('Invalid text field.');
    return value;
  }
  function row(input){
    const {ms,date,penalty}=input;
    if(!Number.isFinite(ms)||ms<0||ms>86400000||!Number.isFinite(date)||!Number.isFinite(new Date(date).getTime())||
        !(penalty===-1||(Number.isSafeInteger(penalty)&&penalty>=0&&penalty<=86400000)))
      throw Error('Invalid attempt time, date or penalty.');
    const {splits}=input;
    if (splits != null && (!Array.isArray(splits) || splits.length!==4 ||
        splits.some(x=>!Number.isSafeInteger(x)||x<0) || splits.reduce((a,b)=>a+b,0)!==ms))
      throw Error('Invalid CFOP splits.');
    return {id:text(input.id,100),moves:input.moves==null?undefined:text(input.moves,5000),cube:input.cube?text(input.cube,100):undefined,ms,date,penalty,splits:splits?.slice(),scramble:text(input.scramble,5000),source:text(input.source,80),comment:text(input.comment??'',4000)};
  }
  function decode(raw){
    const data=JSON.parse(raw);
    if(data?.version!==1)throw Error('Unsupported backup.');
    const out={version:1};
    for(const size of eventIds){
      const {current,groups}=data[size] ?? fresh(), seen=new Set();
      const unique=id=>{
        if(!id||seen.has(id)||!/^[a-zA-Z0-9_-]+$/.test(text(id,100)))throw Error('Duplicate or invalid ID.');
        seen.add(id);
        return id;
      };
      const {cubes=[],active=''}=data[size]??{};
      const collection=cubes.map(c=>{
        const name=text(c.name,60).trim();
        if(!name)throw Error('Missing cube name.');
        return {id:unique(c.id),name};
      });
      const ids=new Set(collection.map(c=>c.id));
      if(active!==''&&!ids.has(active))throw Error('Missing active cube.');
      out[size]={current,active,cubes:collection,groups:groups.map(g=>{
        const label=text(g.name,48).trim();
        if(!label)throw Error('Missing session name.');
        const kind=g.kind??'standard';
        if(!['standard','multi','play','sim'].includes(kind)||
          (kind==='multi'&&![3,'333oh'].includes(size))||
          (kind==='sim'&&(!Number.isInteger(g.target)||g.target<10||g.target>86400000)))throw Error('Invalid session settings.');
        return {id:unique(g.id),name:label,kind,target:kind==='sim'?g.target:0,pinned:g.pinned===true,rows:g.rows.map(r=>{
          unique(r.id);
          if(r.cube&&!ids.has(r.cube))throw Error('Missing cube.');
          return row(r);
        })};
      })};
      if(!out[size].groups.some(g=>g.id===current))throw Error('Missing session.');
    }
    return out;
  }
  try{last=localStorage.getItem(key);if(last!==null)db=decode(last)}
  catch{locked=last!==null;dirty=true}
  function warning(){
    let note=document.getElementById('sv-warning');
    if(!dirty){note?.remove();return}
    if(!note){
      note=document.createElement('div');
      note.id='sv-warning';note.setAttribute('role','alert');
      document.body.prepend(note);
    }
    note.textContent=locked?'Solve history could not be read. Export any new attempts before reloading.':'Solve changes are in memory only. Export a backup before leaving.';
  }
  function refresh(size){
    warning();
    const section=document.querySelector('#main > #sv-history');
    if(section)history(eventInfo(section.dataset.size).id,Number(section.dataset.offset));
    window.dispatchEvent(new CustomEvent('solveschange',{detail:{size,saved:!dirty}}));
  }
  if(last&&!locked)SolveArchive.write(last);
  function save(size,reason){
    try{
      if(locked||localStorage.getItem(key)!==last)throw Error('Another tab has changed the data.');
      const json=JSON.stringify(db);
      localStorage.setItem(key,json);
      if(reason)SolveArchive.write(last,reason);
      SolveArchive.write(json);
      last=json;dirty=false;
    }catch{dirty=true}
    refresh(size);
  }
  window.addEventListener('storage',e=>{
    if(e.key!==key||dirty||locked||!e.newValue)return;
    try{const next=decode(e.newValue);last=e.newValue;db=next;refresh(null)}catch{}
  });
  function add(size,input){
    const r=row({scramble:'',date:Date.now(),penalty:0,source:'Timer',...input,cube:db[size].active,id:uid()});
    get(size).rows.push(r);
    save(size);
    return {...r};
  }
  // WCA 9f: truncate singles before averaging. Trim at least one at either end.
  function score(r){
    if(r.penalty===-1)return Infinity;
    const ms=r.ms+(r.penalty||0);
    const unit=ms>=600000?1000:10;
    return Math.floor(ms/unit)*unit;
  }
  function duration(ms){
    if(ms==null)return '—';
    if(!Number.isFinite(ms))return 'DNF';
    const seconds=ms>=600000?Math.round(ms/1000):Math.round(ms/10)/100;
    const minutes=Math.floor(seconds/60);
    const rest=(seconds-minutes*60).toFixed(ms>=600000?0:2);
    return minutes?minutes+':'+rest.padStart(ms>=600000?2:5,'0'):rest;
  }
  const format=r=>r?duration(score(r))+(r.penalty>0?'+':''):'—';
  function trimmed(sorted,n){
    const trim=n>=5?Math.ceil(n/20):0;
    let sum=0;
    for(let i=trim;i<n-trim;i++)sum+=sorted[i];
    return sum/(n-2*trim);
  }
  function avg(list,n){
    if(!Number.isInteger(n)||n<1||list.length<n)return '—';
    return duration(trimmed(list.slice(-n).map(score).sort((a,b)=>a-b),n));
  }
  function best(times,n,onRecord){
    if(times.length<n)return '—';
    let result=Infinity;
    const sorted=[];
    for(let i=0;i<times.length;i++){
      if(i>=n)sorted.splice(sorted.indexOf(times[i-n]),1);
      let k=sorted.findIndex(v=>v>times[i]);
      sorted.splice(k<0?sorted.length:k,0,times[i]);
      if(i>=n-1){
        const value=trimmed(sorted,n);
        if(value<result){
          if(onRecord&&duration(value)!==duration(result))onRecord(i,duration(value));
          result=value;
        }
      }
    }
    return duration(result);
  }
  const css=document.createElement('style');
  css.textContent=`
  #sv-warning{text-align:center;background:#ffdb8a;color:#211a07;padding:12px}
  .sv{font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
  .sv .sv-flex{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
  .sv .sv-controls{display:flex;gap:9px;align-items:center;flex-wrap:wrap}
  .sv button{font-size:14px;min-height:36px}
  .sv .sv-btn{border-radius:9px;padding:9px 14px;background:#24272b;border:1px solid #393c42}
  .sv .sv-yes{background:var(--lime);color:#152008;border-color:var(--lime)}
  .sv .sv-yes:hover{background:#cdfd98}
  .sv .sv-danger,.sv .sv-dnf{color:#ff9994}
  .sv small,.sv p,.sv label{font-size:13px;line-height:1.55;color:#b3b7c1}
  .sv .sv-lime{color:var(--lime)}
  .sv .sv-sub{margin:12px 0 24px}
  .sv .sv-stats{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px;margin:22px 0}
  .sv .sv-stat,.sv .sv-panel{padding:20px;border-radius:15px;border:1px solid var(--line);background:var(--panel)}
  .sv .sv-stat strong{display:block;font-size:clamp(22px,2.3vw,31px);letter-spacing:-.04em;margin:8px 0}
  .sv .sv-data{width:100%;border-collapse:collapse;table-layout:fixed;font-size:14px;text-align:left}
  .sv .sv-data td,.sv .sv-data th{border-bottom:1px solid var(--line);padding:13px 5px}
  .sv .sv-data th{color:#a8aeb8;font-size:12px;font-weight:550}
  .sv .sv-data td:nth-child(2){font-size:13px}
  .sv .sv-data button{color:var(--lime);font-size:16px;text-decoration:underline;text-underline-offset:4px;text-decoration-color:#648448}
  .sv .sv-data .sv-preview{font:13px/1.6 ui-monospace,monospace;color:#c3c6ce}
  .sv .sv-panel{margin:18px 0}
  .sv .sv-empty{padding:30px 0;text-align:center}
  .sv .sv-pager{margin-top:12px}
  dialog.sv{background:var(--panel);border:1px solid #3d4146;max-height:90dvh;border-radius:18px;color:inherit;width:min(480px,94vw);padding:22px;margin:auto}
  dialog.sv h2{font-size:21px}
  dialog.sv .sv-x{font-size:24px;width:36px}
  dialog.sv p{margin:12px 0}
  dialog.sv label{display:block;margin:16px 0}
  dialog.sv input,dialog.sv select,dialog.sv textarea{display:block;color:inherit;background:#111315;border:1px solid #393c42;border-radius:8px;width:100%;padding:11px;font:16px Inter,system-ui,sans-serif;margin-top:6px}
  dialog.sv textarea{resize:vertical;line-height:1.4}
  dialog.sv code{font-size:15px;line-height:1.65}
  dialog.sv .sv-row{display:flex;gap:12px;align-items:flex-end}
  dialog.sv .sv-row label{flex:1;min-width:0}
  dialog.sv .sv-row button{margin-bottom:16px}
  dialog.sv .sv-error{color:#ff9994;font-size:14px;margin:10px 0}
  @media(max-width:900px){.sv .sv-stats{grid-template-columns:repeat(3,minmax(0,1fr))}.sv .sv-wide{display:none}}
  @media(max-width:560px){.sv .sv-stats{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.sv .sv-stat,.sv .sv-panel{padding:13px}.sv .sv-stat:first-child{grid-column:span 2}.sv .sv-stat:first-child strong{display:inline-block;margin:0 14px}.sv .sv-medium{display:none}.sv .sv-data{font-size:13px}.sv .sv-data td{padding:9px 2px}.sv .sv-btn{font-size:13px;padding:8px 10px}dialog.sv{padding:16px}}
  `;
  document.head.append(css);
  const button=(action,label,cls='')=>`<button type="button" class="sv-btn ${cls}" data-sv="${action}">${label}</button>`;
  const dateLabel=timestamp=>new Date(timestamp).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
  function dialog(title,content){
    const d=document.createElement('dialog');
    d.className='sv';
    d.setAttribute('aria-label',title);
    d.innerHTML=`<div class="sv-flex"><h2>${clean(title)}</h2><button type="button" class="sv-x" aria-label="Close">×</button></div>${content}<div role="alert" class="sv-error"></div>`;
    d.querySelector('.sv-x').onclick=()=>d.close();
    d.onclose=()=>d.remove();
    document.body.append(d);d.showModal();
    return d;
  }
  function edit(size,id){
    const g=get(size),target=g.rows.find(r=>r.id===id);
    if(!target)return;
    const stale=()=>get(size)!==g||!g.rows.includes(target);
    const raw=(target.ms/1000).toFixed(3);
    const penalties=[0,2000,-1];
    if(!penalties.includes(target.penalty))penalties.push(target.penalty);
    const d=dialog('Solve '+(g.rows.indexOf(target)+1)+' · '+format(target),`
      <p>${eventInfo(size).name} · ${clean(g.name)} · ${clean(target.source)}<br>${clean(new Date(target.date).toLocaleString())}</p>
      ${target.splits ? `<div class="cfop-detail">${cfopSteps.map((step,i)=>`<span>${step}<b>${(target.splits[i]/1000).toFixed(3)}</b></span>`).join('')}</div><small>Changing the raw time clears these splits.</small>` : ''}
      <code>${clean(target.scramble)||'No scramble recorded'}</code>
      <form><div class="sv-row"><label>Raw seconds<input name="seconds" value="${raw}" type="number" required min="0" max="86400" step=".001" inputmode="decimal"></label>
      <label>Penalty<select name="penalty">${penalties.map(p=>`<option value="${p}" ${p===target.penalty?'selected':''}>${p<0?'DNF':p?'+'+p/1000+' seconds':'None'}</option>`).join('')}</select></label></div>
      ${db[size].cubes.length?`<label>Cube<select name="cube"><option value="">Unassigned</option>${db[size].cubes.map(c=>`<option value="${c.id}" ${c.id===target.cube?'selected':''}>${clean(c.name)}</option>`).join('')}</select></label>`:''}
      <label>Comment<textarea rows="3" name="comment" maxlength="4000">${clean(target.comment)}</textarea></label>
      <div class="sv-flex">${button('delete','Delete','sv-danger')}<button class="sv-btn sv-yes">Save changes</button></div></form>`);
    d.querySelector('form').onsubmit=e=>{
      e.preventDefault();
      if(stale()){d.close();return}
      const f=e.currentTarget.elements;
      if(f.seconds.value!==raw){
        const ms=Math.round(f.seconds.valueAsNumber*1000);
        if(ms!==target.ms)delete target.splits;
        target.ms=ms;
      }
      target.penalty=Number(f.penalty.value);
      if(f.cube)target.cube=db[size].cubes.find(c=>c.id===f.cube.value)?.id;
      target.comment=f.comment.value;
      d.close();save(size);
    };
    d.querySelector('[data-sv=delete]').onclick=()=>{
      if(stale()){d.close();return}
      d.close();
      removeSolve(size,g,target);
    };
  }
  function deleteLatest(size){
    const last=visibleRows(size).at(-1);
    if(last)deleteById(size,last.id);
    else toast(todayOnly?'No solves today':'No solves in this session');
  }
  function deleteById(size,id){
    const g=get(size), target=g.rows.find(r=>r.id===id);
    if(target)removeSolve(size,g,target);
  }
  function swipedLeft(start,event){
    const distance=start.x-event.clientX;
    return distance>=65 && distance>2*Math.abs(start.y-event.clientY);
  }
  let swipe;
  document.addEventListener('pointerdown',e=>{
    if(e.pointerType!=='touch'||!e.isPrimary)return;
    const row=e.target.closest('[data-t="row"],.sv-data tbody tr');
    swipe=null;
    if(!row||document.body.classList.contains('timing'))return;
    const id=row.dataset.solve||row.querySelector('[data-sv=edit]')?.dataset.id;
    if(id)swipe={id,row,size:timerEvent,pointer:e.pointerId,x:e.clientX,y:e.clientY};
  });
  document.addEventListener('pointercancel',e=>{
    if(swipe?.pointer===e.pointerId)swipe=null;
  });
  document.addEventListener('pointerup',e=>{
    if(swipe?.pointer!==e.pointerId)return;
    const start=swipe;
    swipe=null;
    if(start.row.isConnected && swipedLeft(start,e) && !document.body.classList.contains('timing')){
      e.preventDefault();
      deleteById(start.size,start.id);
    }
  });
  function removeSolve(size,g,target){
      const id=target.id;
      const index=g.rows.indexOf(target);
      g.rows.splice(index,1);save(size);
      const restoreRound=Competition.removeRankedAttempts(size,[target]);
      const undo=dialog('Solve deleted',`<p>Removed ${format(target)} from ${clean(g.name)}.</p><div class="sv-flex">${button('done','Done')}${button('undo','Undo deletion','sv-yes')}</div>`);
      undo.addEventListener('close',()=>{
        if(!db[size].groups.some(group=>group.rows.some(r=>r.id===id))) Battle.undo(id);
      });
      undo.querySelector('[data-sv=done]').onclick=()=>undo.close();
      undo.querySelector('[data-sv=undo]').onclick=()=>{
        const dest=db[size].groups.find(a=>a.id===g.id);
        if(dest&&!dest.rows.some(r=>r.id===id)){
          dest.rows.splice(index,0,target);
          save(size);
          restoreRound?.();
        }
        undo.close();
      };
  }
  const placeholder = g => g.id==='default' && g.name==='Session 1' && !g.pinned &&
    !g.rows.length && (g.kind??'standard')==='standard';
  function entries(size){
    return [size,...eventIds.filter(n=>n!==size)].flatMap(n=>db[n].groups
      .filter(g=>!placeholder(g))
      .map(g=>session(n,g,true)));
  }
  function activate(entry){
    const {size,id}=entry;
    if(!db[size]?.groups.some(g=>g.id===id))return 'Session no longer available.';
    if(Competition.inProgress()&&(size!==timerEvent||get(size).id!==id))
      return 'Pause the competition before switching sessions.';
    if(size!==timerEvent)Battle.stop();
    db[size].current=id;
    timerEvent=size;
    try{localStorage.setItem('cubeflowEvent',size)}catch{}
    save(size);
    navigate(page==='competition'?'timer':page,page==='statistics'?statsPanel:'');
  }
  function sessions(size,startComp=false){
    if(Competition.inProgress()){
      toast('Pause the competition before managing sessions.');
      return;
    }
    SessionUI.open({size,startComp,entries:entries(size),select:activate,backup,
      remove({size:n,id,name,count}){
        const data=db[n], group=data.groups.find(g=>g.id===id);
        if(!group||group.name!==name||group.rows.length!==count)
          return 'Session changed. Reopen Sessions to review it.';
        data.groups=data.groups.filter(g=>g!==group&&!placeholder(g));
        if(!data.groups.length)data.groups=fresh().groups;
        if(!data.groups.some(g=>g.id===data.current))data.current=data.groups[0].id;
        Battle.removeAttempts(n,group.rows);
        Competition.removeRankedAttempts(n,group.rows);
        save(n,'session deletion');
        navigate(page,page==='statistics'?statsPanel:'');
      },
      save({size:n,id,name,kind,pinned,target}){
        const groups=db[n].groups;
        if(groups.some(g=>g.id!==id&&!placeholder(g)&&g.name.toLowerCase()===name.toLowerCase()))
          return 'That name is already in use for this event.';
        if(id){
          const g=groups.find(g=>g.id===id);
          if(!g)return 'Session no longer available.';
          Object.assign(g,{name,pinned,target});
          db[n].groups=groups.filter(other=>other===g||!placeholder(other));
          if(!get(n))db[n].current=id;
          save(n);
          if(page==='competition')Competition.show('sim');
          return;
        }
        const g={id:uid(),name,kind,pinned,target,rows:[]};
        db[n].groups=[...groups.filter(other=>!placeholder(other)),g];
        return activate({size:n,id:g.id});
      }
    });
  }
  function download(file,type,body){
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([body],{type}));a.download=file;
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
  }
  function backup(){download('cubeflow-solves.json','application/json',JSON.stringify(db,null,2))}
  function csv(size){
    const cell=v=>{
      const raw=String(v);
      const safe=typeof v==='string'&&/^\s*[=+@-]/.test(raw)?"'"+raw:raw;
      return '"'+safe.replace(/"/g,'""')+'"';
    };
    const data=visibleRows(size).map(r=>[eventInfo(size).name,name(size),new Date(r.date).toISOString(),r.ms,r.penalty===-1?'DNF':r.penalty,format(r),r.scramble,r.source,r.comment,...(r.splits || ['','','',''])]);
    data.unshift(['Event','Session','Date UTC','Raw ms','Penalty ms','Result','Scramble','Input','Comment',...cfopSteps.map(s=>s+' ms')]);
    download('cubeflow-'+eventInfo(size).short.replace('×','x')+'.csv','text/csv;charset=utf-8','\uFEFF'+data.map(a=>a.map(cell).join(',')).join('\r\n'));
  }
  function replaceHistory(next,size,reason){
    const json=JSON.stringify(next);
    if(localStorage.getItem(key)!==last)throw Error('Changed');
    localStorage.setItem(key,json);
    if(!locked)SolveArchive.write(JSON.stringify(db),reason);
    SolveArchive.write(json);
    last=json;db=next;dirty=locked=false;
    refresh(size);
  }
  function importSessions(sessions,size){
    if(Competition.inProgress())return 'Pause the competition before importing.';
    if(locked||dirty)return 'Resolve the storage warning before importing.';
    const next=structuredClone(db), known=new Map();
    const identity=r=>JSON.stringify([r.date,r.ms,r.scramble]);
    let added=0,duplicates=0;
    for(const s of sessions){
      const data=next[s.size];
      if(!known.has(s.size))known.set(s.size,new Set(data.groups.flatMap(g=>g.rows.map(identity))));
      const seen=known.get(s.size);
      const rows=[];
      for(const attempt of s.rows){
        const signature=identity(attempt);
        if(seen.has(signature)){duplicates++;continue}
        seen.add(signature);
        rows.push({...attempt,id:uid()});
      }
      if(!rows.length)continue;
      let name=s.name;
      for(let i=2;data.groups.some(g=>!placeholder(g)&&g.name.toLowerCase()===name.toLowerCase());i++){
        const suffix=' ('+i+')';
        name=s.name.slice(0,48-suffix.length)+suffix;
      }
      const id=uid();
      data.groups=data.groups.filter(g=>!placeholder(g));
      if(!data.groups.some(g=>g.id===data.current))data.current=id;
      data.groups.push({id,name,kind:'standard',rows});
      added+=rows.length;
    }
    if(!added)return 'All selected solves are already in CubeFlow.';
    try{replaceHistory(next,size,'csTimer import')}
    catch{return 'Could not save the import. Check browser storage and other open tabs.'}
    toast(added+' solves imported · '+duplicates+' duplicates skipped · Open Sessions to view');
  }
  function chooseCs(size,done){
    CsImport.choose(file=>CsImport.preview(file,row,items=>{
      const error=importSessions(items,size);
      if(!error)done?.();
      return error;
    }));
  }
  async function restore(file,size){
    if(!file)return;
    try{
      if(file.size>32*1024*1024)throw Error('Backup too large.');
      const next=decode(await file.text());
      const count=eventIds.flatMap(s=>next[s].groups).reduce((n,g)=>n+g.rows.length,0);
      const d=dialog('Restore solve history?',`<p>Replace all sessions and cube collections with the backup containing ${count} attempts? Algorithm training records stay unchanged.</p>
        <div class="sv-flex">${button('backup','Back up current')}${button('restore','Replace sessions','sv-danger')}</div>`);
      d.querySelector('[data-sv=backup]').onclick=backup;
      d.querySelector('[data-sv=restore]').onclick=()=>{
        try{
          replaceHistory(next,size,'restore');
          d.close();
        }catch{d.querySelector('[role=alert]').textContent='Could not save the backup. Current sessions are unchanged. Check storage and other tabs.'}
      };
    }catch{
      dialog('Cannot restore backup','<p>Choose a valid Cubeflow solve history JSON file. Your sessions are unchanged.</p>');
    }
  }
  function togglePenalty(size,id,amount){
    const item=get(size).rows.find(r=>r.id===id);
    if(!item||![-1,2000].includes(amount))return;
    item.penalty=item.penalty===amount?0:amount;
    save(size);
  }
  function graph(list){
    const recent=list.slice(-100);
    const finite=recent.map(score).filter(Number.isFinite);
    if(finite.length<2)return '';
    const lo=Math.min(...finite),hi=Math.max(...finite);
    const width=Math.max(300,Math.min(1050,window.innerWidth*.74));
    const dots=[];
    let path='',join=false;
    recent.forEach((r,i)=>{
      const x=10+(width-20)*i/(recent.length-1),y=r.penalty===-1?7:hi===lo?59:105-92*(score(r)-lo)/(hi-lo);
      if(r.penalty!==-1)path+=(join?'L':'M')+x+' '+y;
      join=r.penalty!==-1;
      dots.push(`<circle cx="${x}" cy="${y}" r="3.5" fill="${join?'var(--lime)':'#ff8585'}"><title>#${list.length-recent.length+i+1} · ${format(r)}</title></circle>`)
    });
    return `<section class="sv-panel"><div class="sv-flex"><h2>Solve times</h2><small>Last ${recent.length} attempts</small></div>
    <div class="solve-chart"><div><span>${duration(hi)}</span><span>${duration(lo)}</span></div>
    <svg role="img" aria-label="Recent solve times in chronological order" viewBox="0 0 ${width} 118" preserveAspectRatio="none"><path d="M0 13H${width}M0 59H${width}M0 105H${width}" stroke="#353940"/><path d="${path}" fill="none" stroke="#c8b4ffa0" stroke-width="2"/>${dots.join('')}</svg></div></section>`;
  }
  const targets=Object.fromEntries(eventIds.map(id=>[id,id===2?5:10]));
  let historySort='newest';
  const sortLabels={
    newest:'Date · Newest first', oldest:'Date · Oldest first',
    fastest:'Time · Fastest first', slowest:'Time · Slowest first'
  };
  function history(size,offset=0){
    const sim=get(size).kind==='sim';
    const count=sim?5:eventInfo(size).count;
    const list=visibleRows(size),n=list.length,times=list.map(score);
    const ok=times.filter(Number.isFinite),mean=ok.length?duration(ok.reduce((a,b)=>a+b,0)/ok.length):'—';
    const block=(label,value,sub)=>`<div class="sv-stat"><small>${label}</small><strong>${value}</strong><small>${sub}</small></div>`;
    const summary=block('Attempts',n,(n-ok.length)+' DNF')+block('Best single',ok.length?duration(ok.reduce((a,b)=>Math.min(a,b))):'—','Mean '+mean)+
      (sim?[]:[count,12,100]).map(k=>block('Current '+(k===3?'Mo':'Ao')+k,avg(list,k),'Best '+best(times,k))).join('');
    const pageSize=20;
    offset=Math.max(0,Math.min(offset,Math.floor((n-1)/pageSize)*pageSize));
    // Sort display positions only, keeping each rolling average with its original solve.
    const order=list.map((_,i)=>i).sort((a,b)=>{
      const recent=list[b].date-list[a].date || b-a;
      if(historySort==='newest')return recent;
      if(historySort==='oldest')return -recent;
      if(times[a]===times[b])return recent;
      if(times[a]===Infinity)return 1;
      if(times[b]===Infinity)return -1;
      return historySort==='fastest'?times[a]-times[b]:times[b]-times[a];
    });
    const body=order.slice(offset,offset+pageSize).map(i=>{
      const r=list[i],number=i+1;
      return `
      <tr><td>${number}</td><td>${clean(dateLabel(r.date))}</td>
      <td><button data-sv="edit" data-id="${r.id}" class="${r.penalty<0?'sv-dnf':''}" title="Edit solve ${number}">${format(r)}</button></td>
      <td class="sv-medium">${sim&&number%5 ? "—" : avg(list.slice(Math.max(0,number-count),number),count)}</td>
      <td class="sv-wide">${clean(r.source)}</td>
      <td class="sv-wide sv-preview">${clean(r.scramble)}${r.comment?'<br><small>'+clean(r.comment)+'</small>':''}</td></tr>`;
    }).join('');
    const host=document.getElementById('main')||document.querySelector('main');
    host.innerHTML=`<section id="sv-history" class="sv" data-size="${size}" data-offset="${offset}">
      <div class="sv-flex"><h1>Solve history${todayOnly?' · Today':''}</h1><div class="sv-controls"><button class="sv-btn" data-act="page:statistics">Statistics</button>${button('cstimer','Import from csTimer')}${button('sessions','Manage sessions','sv-yes')}</div></div>
      <div class="sv-sub"><strong class="sv-lime">${eventInfo(size).name}</strong> &nbsp; / &nbsp; ${clean(name(size))}</div>
      <div class="sv-stats" ${sim?'style="grid-template-columns:1fr 1fr"':''}>${summary}</div>
      ${todayOnly?'':Rounds.html(size)}
      <section class="sv-panel sv-flex sv-target" ${sim?'style="display:none"':''}>
        <label>Sub-<select aria-label="Target seconds">${[3,5,8,10,12,15,20,25,30,45,60,90,120].map(t=>`<option ${targets[size]===t?'selected':''}>${t}</option>`).join('')}</select> seconds</label>
        <output></output>
      </section>${graph(list)}
      <section class="sv-panel"><div class="sv-flex"><h2>Session solves</h2>
        ${n?`<div class="sv-controls"><label class="sv-sort">Sort by
          <select id="solve-sort">${Object.entries(sortLabels).map(([key,label])=>
            `<option value="${key}" ${key===historySort?'selected':''}>${label}</option>`).join('')}</select>
        </label>${button('csv','Export CSV')}</div>`:''}</div>
      ${n?`<p>Select a time to review the scramble, add a penalty or edit a comment.</p>
      <table class="sv-data"><thead><tr><th style="width:10%">#</th><th>Date</th><th>Time</th><th class="sv-medium">${sim?"Round Ao5":eventAverage(size)}</th><th class="sv-wide">Input</th><th class="sv-wide" style="width:35%">Scramble</th></tr></thead><tbody>${body}</tbody></table>
      <div class="sv-flex sv-pager"><small>${offset+1}–${Math.min(n,offset+pageSize)} of ${n}</small><div class="sv-controls">${offset?button('prev','Previous'):''}${offset+pageSize<n?button('next','Next'):''}</div></div>`:
      `<p class="sv-empty">${todayOnly?'No solves today. Press T to show all solves.':'No solves in this session yet. Finish a solve in the timer to see it here.'}</p>`}</section>
      <div class="sv-flex sv-sub"><p>Backups include solve sessions for all events.</p><div class="sv-controls">${button('backup','Back up JSON')}${button('import','Restore JSON')}${button('archive','Automatic backups')}
      <input type="file" hidden accept="application/json,.json" aria-label="Choose backup">
      <input type="file" hidden id="cs-file" accept=".txt,.json,.csv" aria-label="Choose csTimer export"></div></div>
      </section>`;
    const root=host.querySelector('#sv-history'),input=root.querySelector('input');
    const target=root.querySelector('.sv-target select');
    const sort=root.querySelector('#solve-sort');
    if(sort)sort.onchange=()=>{
      historySort=sort.value;
      history(size);
      document.getElementById('solve-sort').focus({preventScroll:true});
    };
    target.onchange=()=>{
      const limit=targets[size]=Number(target.value);
      let hits=0,streak=0,longest=0;
      for(const time of times){
        if(time<limit*1000){hits++;longest=Math.max(longest,++streak)}
        else streak=0;
      }
      root.querySelector('.sv-target output').textContent=n
        ? `${hits} of ${n} (${Math.round(100*hits/n)}%) · Current streak ${streak} · Best streak ${longest}`
        : 'Complete a solve to track streaks';
    };
    target.onchange();
    input.onchange=()=>{restore(input.files[0],size);input.value=''};
    const csFile=root.querySelector('#cs-file');
    csFile.onchange=()=>{CsImport.preview(csFile.files[0],row,items=>importSessions(items,size));csFile.value=''};
    root.onclick=e=>{
      const b=e.target.closest('[data-sv]');if(!b)return;
      switch(b.dataset.sv){
        case 'edit':edit(size,b.dataset.id);break;
        case 'sessions':sessions(size);break;
        case 'backup':backup();break;
        case 'import':input.click();break;
        case 'archive':SolveArchive.show(file=>restore(file,size),download);break;
        case 'cstimer':csFile.click();break;
        case 'csv':csv(size);break;
        case 'prev':history(size,offset-pageSize);break;
        case 'next':history(size,offset+pageSize);break;
      }
    };
    warning();
  }
  function collection(size){
    const {active,cubes,groups}=db[size];
    return {active,cubes:cubes.map(c=>({...c})),attempts:groups.flatMap(g=>g.rows.map(({ms,penalty,date,cube})=>({ms,penalty,date,cube,practice:g.kind==='play'})))};
  }
  function changeCube(size,action,id,label){
    const data=db[size],cube=data.cubes.find(c=>c.id===id);
    if(id&&!cube)return;
    if(action==='use')data.active=id;
    else if(action==='remove'&&cube){
      if(data.active===id)data.active='';
      data.cubes.splice(data.cubes.indexOf(cube),1);
      for(const g of data.groups)for(const r of g.rows)if(r.cube===id)delete r.cube;
    }else if(action==='save'){
      const name=label.trim();
      if(!name||name.length>60||data.cubes.some(c=>c!==cube&&c.name.toLowerCase()===name.toLowerCase()))return 'Enter a unique cube name.';
      if(cube)cube.name=name;
      else data.cubes.push({id:data.active=uid(),name});
    }
    save(size);
  }
  window.Solves={chooseCs,visibleRows,toggleToday,get todayOnly(){return todayOnly},session,entries,activate,collection,changeCube,clean,dialog,duration,best,score,deleteLatest,deleteById,swipedLeft,togglePenalty,rows,findAttempt,add,edit,sessions,name,history,format,avg};
})();
