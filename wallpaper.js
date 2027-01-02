/* Timer backgrounds stay in the browser. Keep animated files intact as Blobs. */
(() => {
  'use strict';
  const css=document.createElement('style');
  css.textContent=`
    .cf-wall{display:grid;gap:9px;margin:18px 0;font-size:14px;color:#cdd0d7}
    .cf-wall .cw-controls,.cf-wall .cw-light{display:flex;align-items:center;gap:10px}
    .cf-wall .cw-preview{display:grid;place-items:center;background:#121417;width:86px;aspect-ratio:1.7;border:1px solid #393c40;border-radius:9px;flex:none;color:#f6f7f8;font-weight:650;font-size:19px;letter-spacing:-.6px;font-variant-numeric:tabular-nums;text-shadow:0 1px 5px #000}
    .cf-wall .cw-actions{display:flex;gap:4px 12px;align-items:center;flex-wrap:wrap}
    .cf-wall button{font-size:13px;min-height:32px}
    .cf-wall .cw-choose{background:#292c30;color:#f2f4f6;border:1px solid #41454a;padding:5px 11px;border-radius:8px}
    .cf-wall .cw-choose:hover{border-color:var(--lime)}
    .cf-wall .cw-remove{color:#ffa99e}
    .cf-wall .cw-light{font-size:13px;color:#c5c9d0}
    .cf-wall .cw-light input{min-width:32px;flex:1;width:100%;height:24px;margin:0;accent-color:var(--lime)}
    .cf-wall output{min-width:40px;text-align:right;font-variant-numeric:tabular-nums}
    .cf-wall small{font-size:12px;line-height:1.35;color:#a8acb4}
    .cf-wall .cw-error{color:#ffaca2}
    .cf-wall [hidden]{display:none}
    #wallpaper{pointer-events:none;position:absolute;inset:0;border-radius:inherit}
  `;
  document.head.append(css);
  let saved={file:null,dim:60,url:''}, current, temporary=false;
  function storage(change) {
    return new Promise((resolve,reject)=>{
      const request=indexedDB.open('cubeflow-wallpaper',1);
      request.onupgradeneeded=()=>request.result.createObjectStore('settings');
      request.onerror=()=>reject(request.error);
      request.onblocked=()=>reject(new Error('Database blocked'));
      request.onsuccess=()=>{
        const db=request.result;
        try {
          const tx=db.transaction('settings',change?'readwrite':'readonly');
          const store=tx.objectStore('settings');
          const result=!change ? store.get('timer') :
            change.file?store.put({file:change.file,dim:change.dim},'timer'):store.delete('timer');
          tx.oncomplete=()=>resolve(result.result);
          tx.onabort=()=>reject(tx.error);
        } catch(e) {reject(e);}
        finally {db.close();}
      };
    });
  }
  const ready=storage().then(value=>{
    if(value?.file instanceof Blob) saved={file:value.file,dim:Number.isFinite(value.dim)?value.dim:60,url:URL.createObjectURL(value.file)};
  }).catch(()=>{temporary=true;});
  function paint(element,item) {
    if(!element)return;
    const shade='rgba(6,8,10,'+item.dim/100+')';
    element.style.background=item.url?'linear-gradient('+shade+','+shade+'),url("'+item.url+'") center / cover no-repeat':'';
  }
  async function apply(element) {
    await ready;
    paint(element,saved);
  }
  function release(item) {
    if(item?.url && item.url!==saved.url) URL.revokeObjectURL(item.url);
  }
  function mount(element) {
    if(!element)return;
    release(current);
    const d=current={...saved,dirty:false};
    element.innerHTML=`<div class="cf-wall">
      <span>Timer background</span>
      <div class="cw-controls">
        <div class="cw-preview" aria-label="Timer preview">12.34</div>
        <div class="cw-actions">
          <input type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" aria-label="Choose timer background" hidden>
          <button class="cw-choose" type="button">Choose image</button>
          <button class="cw-remove" type="button" hidden>Remove</button>
        </div>
      </div>
      <div class="cw-light" hidden>Dim<input type="range" min="0" max="95" step="1" aria-label="Dim background"><output></output></div>
      <small role="status"></small>
      <button type="button" class="cw-dismiss" hidden>Keep previous choice</button>
    </div>`;
    const wall=element.querySelector('.cf-wall');
    const get=s=>wall.querySelector(s);
    const file=get('[type=file]'), slider=get('[type=range]'), picker=get('.cw-choose'), remove=get('.cw-remove'), message=get('small');
    const dismiss=get('.cw-dismiss');
    dismiss.onclick=()=>{d.error='';render();};
    function render() {
      if(current!==d)return;
      paint(get('.cw-preview'),d);
      picker.textContent=d.url?'Replace':'Choose image';
      picker.disabled=!!d.busy;
      remove.hidden=!d.url;
      remove.disabled=!!d.busy;
      get('.cw-light').hidden=!d.url;
      slider.value=d.dim;
      get('output').textContent=d.dim+'%';
      message.classList.toggle('cw-error',!!d.error);
      dismiss.hidden=!d.error;
      message.textContent=d.error || (d.busy?'Checking image…':temporary?'Storage unavailable. Changes last for this visit.':'Photos or animated GIFs · Stored only in this browser');
    }
    ready.then(()=>{if(!d.dirty){Object.assign(d,saved);render();}});
    d.report=text=>{d.error=text;render();message.scrollIntoView({block:'nearest'});};
    picker.onclick=()=>file.click();
    file.onchange=()=>{
      const selected=file.files[0];
      if(!selected)return;
      file.value='';
      d.error='';d.busy=true;render();
      d.pending=(async()=>{
        await ready;
        const url=URL.createObjectURL(selected);
        try {
          if(!/^image\/(jpeg|png|webp|gif|avif)$/i.test(selected.type))throw Error();
          const img=new Image();
          img.src=url;
          await img.decode();
          if(!img.naturalWidth || current!==d)throw Error();
          release(d);
          Object.assign(d,{url,file:selected,dirty:true});
        } catch {
          URL.revokeObjectURL(url);
          d.error='Choose a valid JPEG, PNG, WebP, AVIF or GIF file.';
        } finally {d.busy=false;render();}
      })();
    };
    slider.oninput=()=>{d.dim=Number(slider.value);d.dirty=true;d.error='';render();};
    remove.onclick=()=>{
      release(d);Object.assign(d,{url:'',file:null,dim:60,dirty:true,error:''});render();
    };
    const dialog=element.closest('dialog');
    dialog?.addEventListener('close',function cleanup(){
      if(dialog.open && d===current)return;
      dialog.removeEventListener('close',cleanup);
      if(d===current){release(d);current=null;}
    });
  }
  async function save() {
    const d=current;
    if(!d)return true;
    await ready;
    await d.pending;
    if(d!==current)return false;
    if(d.error){d.report(d.error);return false;}
    if(!d.dirty)return true;
    const next={file:d.file,dim:d.dim,url:d.url};
    if(!temporary){
      try {await storage(next);}
      catch {
        d.report('Could not store the background. Try a smaller file or free browser storage.');
        d.error='';
        return false;
      }
    }
    const before=saved;
    saved=next;
    release(before);
    d.dirty=false;
    paint(document.getElementById('wallpaper'),saved);
    return true;
  }
  window.Wallpaper={mount,save,apply};
})();
