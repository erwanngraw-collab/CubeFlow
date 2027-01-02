/* Local recovery copies are kept outside the live localStorage record. */
const SolveArchive = (() => {
  let connection, warned=false;
  function open(){
    return connection ||= new Promise((resolve,reject)=>{
      const request=indexedDB.open('cubeflow.solveBackups',1);
      request.onupgradeneeded=()=>request.result.createObjectStore('copies',{keyPath:'key'});
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
  }
  async function write(json,reason){
    if(!json)return;
    try{
      const db=await open(), now=new Date();
      const key=reason?'prior':'day-'+[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
      await new Promise((resolve,reject)=>{
        const tx=db.transaction('copies','readwrite'), store=tx.objectStore('copies');
        tx.oncomplete=resolve;
        tx.onabort=()=>reject(tx.error);
        store.put({key,date:now.getTime(),reason,json});
        const keys=store.getAllKeys();
        keys.onsuccess=()=>keys.result.filter(k=>k.startsWith('day-')).slice(0,-7).forEach(k=>store.delete(k));
      });
    }catch{
      if(!warned)toast('Automatic backup unavailable. Download a JSON backup in History.');
      warned=true;
    }
  }
  async function show(restore,download){
    const d=Solves.dialog('Automatic backups','<p>Loading recovery copies…</p>');
    try{
      const db=await open();
      const copies=await new Promise((resolve,reject)=>{
        const req=db.transaction('copies').objectStore('copies').getAll();
        req.onsuccess=()=>resolve(req.result);
        req.onerror=()=>reject(req.error);
      });
      copies.sort((a,b)=>b.date-a.date);
      d.querySelector('p').textContent='Keeps the latest save on each of seven active days and one copy before a major change. Clearing browser data can erase these copies. Download a copy for separate storage.';
      d.insertAdjacentHTML('beforeend',copies.map((c,i)=>`
        <div class="archive-row"><span>${c.reason?'Before '+Solves.clean(c.reason):'Daily backup'}<small>${new Date(c.date).toLocaleString()}</small></span>
        <button class="sv-btn" data-download="${i}">Download</button>
        <button class="sv-btn sv-yes" data-recover="${i}">Restore</button></div>`).join('')||'<p>No recovery copies yet.</p>');
      d.querySelectorAll('[data-download]').forEach(b=>b.onclick=()=>{
        const copy=copies[b.dataset.download];
        download('cubeflow-'+copy.date+'.json','application/json',copy.json);
      });
      d.querySelectorAll('[data-recover]').forEach(b=>b.onclick=()=>{
        d.close();
        restore(new Blob([copies[b.dataset.recover].json]));
      });
    }catch{d.querySelector('p').textContent='Automatic backups are unavailable in this browser. Use Back up JSON in History.'}
  }
  return {write,show};
})();

const CsImport = (() => {
  const types=new Map(Object.entries({
    '222so':2,'222o':2,'222':2,'333':3,'333o':3,'444wca':4,'444':4,'555wca':5,'555':5,
    '666wca':6,'666':6,'777wca':7,'777':7,'333oh':'333oh','333ni':'333bf','444bld':'444bf',
    '555bld':'555bf',clkwca:'clock',mgmp:'minx',pyrso:'pyram',skbso:'skewb',sqrs:'sq1',ftoso:'fto',fto:'fto'
  }));
  const parse=v=>typeof v==='string'?JSON.parse(v):v;
  async function preview(file,validate,commit){
    if(!file)return;
    try{
      if(file.size>32*1024*1024)throw Error();
      const data=JSON.parse((await file.text()).replace(/^\uFEFF/,''));
      const props=parse(data.properties||{}), meta=parse(props.sessionData||{});
      const sessions=[];
      let skipped=0;
      for(const key of Object.keys(data).filter(k=>/^session\d+$/.test(k))){
        const id=key.slice(7), info=meta[id]||{}, rows=[];
        const attempts=parse(data[key]);
        if(!Array.isArray(attempts))throw Error();
        for(const entry of attempts){
          try{
            const [[penalty,ms],scramble,comment,stamp]=entry;
            if(!Number.isFinite(stamp)||stamp<=0)throw Error();
            rows.push(validate({id:'pending',ms,penalty,date:stamp*1000,scramble:scramble??'',comment:comment??'',source:'csTimer'}));
          }catch{skipped++}
        }
        if(!rows.length)continue;
        const type=info.opt?.scrType??info.scr;
        sessions.push({name:String(info.name||'csTimer '+id).trim().slice(0,48)||'csTimer '+id,
          size:types.get(type),rows});
      }
      if(!sessions.length)throw Error();
      const d=Solves.dialog('Import from csTimer',`<p>Check the puzzle for each session. Existing sessions stay intact. Matching solves are skipped.</p>
        ${skipped?`<p>${skipped} invalid attempts will be skipped.</p>`:''}
        <form>${sessions.map((s,i)=>`<label class="archive-row"><span>${Solves.clean(s.name)}<small>${s.rows.length} solves</small></span>
          <select required data-session="${i}"><option value="">Choose puzzle</option><option value="skip">Skip session</option>
          ${timerEvents.map(e=>`<option value="${e.id}" ${s.size===e.id?'selected':''}>${e.short}</option>`).join('')}</select></label>`).join('')}
          <button class="primary" type="submit">Import sessions</button></form>`);
      d.querySelector('form').onsubmit=e=>{
        e.preventDefault();
        const selected=[];
        for(const field of d.querySelectorAll('select')){
          if(field.value==='skip')continue;
          selected.push({...sessions[field.dataset.session],size:eventInfo(field.value).id});
        }
        const error=selected.length?commit(selected):'Choose at least one session.';
        if(error)d.querySelector('[role=alert]').textContent=error;
        else d.close();
      };
    }catch{
      Solves.dialog('Cannot import csTimer','<p>Choose a full csTimer export (.txt or .json) containing dated solves. Your sessions are unchanged.</p>');
    }
  }
  return {preview};
})();
