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
    '555bld':'555bf',clkwca:'clock',mgmp:'minx',pyrso:'pyram',skbso:'skewb',sqrs:'sq1',ftoso:'fto',fto:'fto',
    '333bf':'333bf','444bf':'444bf','555bf':'555bf',clock:'clock',pyrm:'pyram',skb:'skewb',sq1:'sq1'
  }));
  const parse=v=>typeof v==='string'?JSON.parse(v):v;
  // csTimer quotes fields containing a semicolon or a newline and doubles embedded quotes.
  function csvRows(text){
    const rows=[];
    let fields=[],field='',quoted=false;
    for(let i=0;i<=text.length;i++){
      const c=text[i];
      if(quoted){
        if(c==='"'&&text[i+1]==='"'){field+='"';i++}
        else if(c==='"')quoted=false;
        else if(c===undefined)throw Error('Unclosed CSV field');
        else field+=c;
      }else if(c==='"'&&!field)quoted=true;
      else if(c===';'||c==='\n'||c==='\r'||c===undefined){
        fields.push(field);field='';
        if(c!==';'){
          if(fields.some(Boolean))rows.push(fields);
          fields=[];
          if(c==='\r'&&text[i+1]==='\n')i++;
        }
      }else field+=c;
    }
    return rows;
  }
  function csvAttempt([,result,comment,scramble,date]){
    const value=result.trim();
    const dnf=/^DNF\((.+)\)$/i.exec(value);
    const penalty=dnf?-1:value.endsWith('+')?2000:0;
    const time=(dnf?dnf[1]:value.replace(/\+$/,'')).replace(',','.');
    if(!/^(?:\d+:){0,2}\d+(?:\.\d{1,3})?$/.test(time))throw Error();
    const parts=time.split(':').map(Number);
    if(parts.slice(1).some(n=>n>=60))throw Error();
    const ms=Math.round(parts.reduce((sum,n)=>sum*60+n,0)*1000)-Math.max(0,penalty);
    const stamp=Date.parse(date.trim().replace(/^(\d{4}-\d\d-\d\d) /,'$1T'))/1000;
    return [[penalty,ms],scramble,comment,stamp];
  }
  function readExport(text,name){
    if(!/^No\.;Time;Comment;Scramble;Date(?:;|\r|\n|$)/i.test(text))return JSON.parse(text);
    const [, ...records]=csvRows(text);
    const session1=records.map(fields=>{
      try{return csvAttempt(fields)}catch{return null}
    });
    return {properties:{sessionData:{1:{name:name.replace(/\.csv$/i,'')}}},session1};
  }
  function choose(onFile){
    const d=Solves.dialog('Import from csTimer',`
      <p>In csTimer, open Export and save your data to a file. Choose the full export for all sessions, or a CSV for one session.</p>
      <p>Files stay on this device. Review sessions and puzzles before saving.</p>
      <input type="file" accept=".txt,.json,.csv" hidden aria-label="Choose csTimer export">
      <button class="primary">Choose file</button> <small>TXT, JSON or CSV · up to 32 MB</small>`);
    const file=d.querySelector('input');
    d.querySelector('.primary').onclick=()=>file.click();
    file.onchange=()=>{if(file.files[0]){d.close();onFile(file.files[0])}};
  }
  async function preview(file,validate,commit){
    if(!file)return;
    try{
      if(file.size>32*1024*1024)return Solves.dialog('File too large','<p>Choose a file up to 32 MB. You can export individual sessions as CSV.</p>');
      const data=readExport((await file.text()).trim(),file.name);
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
            rows.push(validate({id:'pending',ms,penalty,date:Math.round(stamp*1000),scramble:scramble??'',comment:comment??'',source:'csTimer'}));
          }catch{skipped++}
        }
        if(!rows.length)continue;
        const type=info.opt?.scrType??info.scr;
        sessions.push({name:String(info.name||'csTimer '+id).trim().slice(0,48)||'csTimer '+id,
          size:types.get(type),rows});
      }
      if(!sessions.length)throw Error();
      const d=Solves.dialog('Import from csTimer',`<p>Check the session names and puzzles. CubeFlow creates new sessions and skips matching solves.</p>
        ${skipped?`<p>${skipped} invalid attempt${skipped===1?'':'s'} will be skipped.</p>`:''}
        <form class="cs-preview">${sessions.map((s,i)=>`<div class="archive-row">
          <span><input maxlength="48" aria-label="Session ${i+1} name" value="${Solves.clean(s.name)}">
          <small>${s.rows.length} solve${s.rows.length===1?'':'s'} · +2 × ${s.rows.filter(r=>r.penalty===2000).length} · DNF × ${s.rows.filter(r=>r.penalty===-1).length}</small></span>
          <select aria-label="Session ${i+1} puzzle" required data-session="${i}"><option value="">Choose puzzle</option><option value="skip">Skip session</option>
          ${timerEvents.map(e=>`<option value="${e.id}" ${s.size===e.id?'selected':''}>${e.short}</option>`).join('')}</select></div>`).join('')}
          <div class="cs-footer"><small role="status"></small><button class="primary" type="submit">Import sessions</button></div></form>`);
      function update(){
        let count=0,total=0,unknown=0;
        for(const field of d.querySelectorAll('select')){
          const skip=field.value==='skip';
          field.parentElement.querySelector('input').disabled=skip;
          if(skip)continue;
          if(!field.value)unknown++;
          count++;
          total+=sessions[field.dataset.session].rows.length;
        }
        d.querySelector('[role=status]').textContent=unknown?'Choose a puzzle or skip each unassigned session.':count+' selected · '+total+(total===1?' solve':' solves');
        d.querySelector('[type=submit]').disabled=!count;
        d.querySelector('[role=alert]').textContent='';
      }
      d.querySelector('form').onchange=update;
      update();
      d.querySelector('form').onsubmit=e=>{
        e.preventDefault();
        const selected=[];
        for(const field of d.querySelectorAll('select')){
          if(field.value==='skip')continue;
          const s=sessions[field.dataset.session];
          const name=field.parentElement.querySelector('input').value.trim()||s.name;
          selected.push({...s,name,size:eventInfo(field.value).id});
        }
        const error=selected.length?commit(selected):'Choose at least one session.';
        if(error)d.querySelector('[role=alert]').textContent=error;
        else d.close();
      };
    }catch{
      Solves.dialog('Cannot import csTimer','<p>Choose a full csTimer export (.txt or .json) or a csTimer session CSV containing dated solves. Your sessions are unchanged.</p>');
    }
  }
  return {choose,preview};
})();
