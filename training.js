const Training = (() => {
  const modes = [
    ['cross','Cross trainer','trainer2'],
    ['pairs','F2L trainer','layers'],
    ['recognize','Recognition challenge','timer'],
    ['advanced','Advanced algorithms','book'],

  ];
  const cube=threeBundle.cube, cases=threeBundle.cases;
  const {clean}=Solves;
  const bySet=set=>cases.filter(c=>c.set===set);
  const pick=list=>list[Math.floor(Math.random()*list.length)];
  const optionsFor=list=>list.map((value,i)=>`<option value="${i}">${clean(value)}</option>`).join('');
  const button=(id,label,primary=false)=>`<button id="tr-${id}" class="${primary?'primary':'secondary'}">${label}</button>`;
  const field=(id,title,list)=>`<label>${title}<select id="tr-${id}">${optionsFor(list)}</select></label>`;
  const tr=id=>document.getElementById('tr-'+id);

  const cross=s=>s.D[4]==='D'&&[1,3,5,7].every(i=>s.D[i]==='D')&&[...'FRBL'].every(f=>s[f][7]===s[f][4]);
  const pairs=s=>s.D.every(v=>v===s.D[4])&&[...'FRBL'].every(f=>s[f].slice(3).every(v=>v===s[f][4]));
  function parse(seq){
    const turns=cube.tokens(seq);
    if(turns.length>500)throw Error('Use up to 500 moves per sequence.');
    return turns;
  }

  // Use the actual starting stickers, even when the entered solution is incomplete.
  function player(setup,alg=''){
    const turns=parse(alg), initial=cube.position(setup);
    const host=tr('stage');
    host.innerHTML=`<div id="tr-cube"></div><div class="tr-row">
      ${button('turn','Rotate view')}${button('prev','←')}${button('play','Play',true)}${button('next','→')}</div>
      <input id="tr-step" type="range" aria-label="Move position" value="0" min="0" max="${turns.length}">
      <div class="tr-row"><output id="tr-position"></output>
      <select id="tr-speed" aria-label="Playback speed"><option value="1100">0.5×</option><option selected value="550">1×</option><option value="275">2×</option></select></div>
      <div id="tr-net" aria-label="Unfolded cube"></div>`;
    const el=tr('cube'), slider=tr('step'), play=tr('play');
    let step=0,angle=0,frame=0;
    const palette=['#ffda38','#ff922e','#20c68c','#f8fbff','#f74f45','#4593ff'];

    function draw(t=0){
      const svg=cube.frame(alg,step,angle,t,initial);
      el.innerHTML=svg;
    }
    function render(){
      draw();
      slider.value=step;
      tr('prev').disabled=step===0;
      tr('next').disabled=step===turns.length;
      play.disabled=slider.disabled=!turns.length;
      tr('position').textContent=turns.length?`${step} / ${turns.length} · ${turns[step]?'Next '+turns[step]:'Complete'}`:'Starting position';
      const state=cube.state(setup+' '+turns.slice(0,step).join(' '));
      tr('net').innerHTML=[...'ULFRBD'].map(f=>`<div style="grid-area:${f}">${state[f].map(c=>`<i style="background:${palette['URFDLB'.indexOf(c)]}"></i>`).join('')}</div>`).join('');
    }
    function stop(){
      cancelAnimationFrame(frame);
      frame=0;
      play.textContent='Play';
    }
    function seek(i){stop();step=Math.max(0,Math.min(turns.length,i));render()}
    tr('prev').onclick=()=>seek(step-1);
    tr('prev').ariaLabel='Previous move';
    tr('next').onclick=()=>seek(step+1);
    tr('next').ariaLabel='Next move';
    tr('turn').onclick=()=>{angle=(angle+1)%4;seek(step)};
    slider.oninput=()=>seek(+slider.value);
    play.onclick=()=>{
      if(frame)return seek(step);
      if(step===turns.length)seek(0);
      let start=performance.now();
      play.textContent='Pause';
      function tick(now){
        if(!el.isConnected)return;
        const t=(now-start)/Number(tr('speed').value);
        if(t>=1){
          step++;render();start=now;
          if(step===turns.length)return stop();
        }else draw(Math.max(0,t));
        frame=requestAnimationFrame(tick);
      }
      frame=requestAnimationFrame(tick);
    };
    render();
  }

  function drill(isCross){
    const pool=bySet('F2L');
    const groups=['All groups',...new Set(pool.map(c=>c.group))];
    tr('body').innerHTML=`
      ${isCross?field('level','Setup length',['3 moves','5 moves','7 moves']):field('group','Pair type',groups)+field('case','Case',[])}
      <p>${isCross?'Make a white cross on the bottom. Match each edge to its side center.':'Insert the front-right pair while preserving the cross and the other three pairs.'}</p>
      <small>Start solved · Yellow up · Green front</small>
      <div class="tr-alg" id="tr-setup"></div>
      <label>Your moves<textarea id="tr-input" rows="2" placeholder="R U R′" maxlength="1500"></textarea></label>
      <div class="tr-row">${button('check','Check moves',true)}${button('reveal','Show solution')}</div>
      <output role="status" id="tr-feedback"></output>
      <div class="tr-row">${button('new','Next setup')}<small id="tr-score"></small></div>`;
    let setup,answer,correct=0,total=0,graded=false,completed=false;
    function next(){
      graded=completed=false;
      if(isCross){
        const path=[];
        for(let i=0;i<3+2*Number(tr('level').value);i++){
          const face=pick([...(i?'RFLBDU':'RFLBD')].filter(f=>f!==path.at(-1)?.[0]));
          path.push(face+pick(['',"'","2"]));
        }
        setup=path.join(' ');
        if(cross(cube.state(setup)))return next();
        answer=cube.inverse(setup);
      }else{
        answer=pool[+tr('case').value].algs[0];
        setup=cube.inverse(answer);
      }
      tr('setup').textContent=setup;
      tr('input').value=tr('feedback').textContent='';
      player(setup);
    }
    function randomCase(){
      const list=[...tr('case').options];
      tr('case').value=pick(list.length>1?list.filter(o=>!o.selected):list).value;
      next();
    }
    function filter(){
      const group=groups[+tr('group').value];
      tr('case').innerHTML=pool.map((c,i)=>group===groups[0]||group===c.group?`<option value="${i}">${clean(c.name)} · ${clean(c.group)}</option>`:'').join('');
      randomCase();
    }
    function check(reveal){
      const moves=reveal?answer:tr('input').value;
      try{
        const count=parse(moves).length;
        if(!count)throw Error('Enter your moves to check the result.');
        const valid=(isCross?cross:pairs)(cube.state(setup+' '+moves));
        if(!completed && valid && !reveal){
          Progression.record(isCross?'cross':'pairs');
          completed=true;
        }
        if(!graded){
          total++;if(!reveal&&valid)correct++;
          tr('score').textContent=correct+' / '+total+' first try';
          graded=true;
        }
        player(setup,moves);
        tr('feedback').textContent=reveal?'Example solution · '+answer:valid?'Solved in '+count+' moves.':'Keep trying. Step through your moves to see where the pieces end up.';
      }catch(e){tr('feedback').textContent=e.message}
    }
    tr('new').onclick=isCross?next:randomCase;
    tr('check').onclick=()=>check(false);
    tr('reveal').onclick=()=>check(true);
    if(isCross){tr('level').onchange=next;next()}
    else{tr('case').onchange=next;tr('group').onchange=filter;filter()}
  }

  function quiz(){
    tr('stage').innerHTML='<div id="tr-pattern">'+cube.diagram(pick(bySet('OLL')))+'</div>';
    tr('body').innerHTML=field('set','Case set',['OLL','PLL','F2L'])+
      '<p>Identify ten cases. Each response counts once. Review the answer before moving on.</p><div id="tr-quiz">'+button('begin','Start challenge',true)+'</div>';
    tr('set').onchange=()=>{
      tr('pattern').innerHTML=cube.diagram(pick(bySet(tr('set').selectedOptions[0].text)));
    };
    tr('begin').onclick=()=>{
      tr('set').disabled=true;
      const pool=bySet(tr('set').selectedOptions[0].text),deck=shuffle(pool).slice(0,10);
      let points=0,elapsed=0;
      function question(i){
        const c=deck[i];
        tr('pattern').innerHTML=cube.diagram(c);
        const choices=shuffle([c,...shuffle(pool.filter(x=>x!==c)).slice(0,3)]);
        tr('quiz').innerHTML=`<h2>Case ${i+1} / 10 · ${points} correct</h2><div class="tr-answers">${choices.map(x=>`<button class="secondary">${clean(x.name)}</button>`).join('')}</div><div id="tr-answer" role="status"></div>`;
        const start=performance.now();
        tr('quiz').querySelectorAll('button').forEach((b,j)=>b.onclick=()=>{
          const time=performance.now()-start;
          elapsed+=time;
          const right=choices[j]===c;
          Progression.record(right?'recognized':'missed');
          if(right){
            points++;
            tr('quiz').querySelector('h2').textContent=`Case ${i+1} / 10 · ${points} correct`;
          }
          tr('quiz').querySelectorAll('button').forEach((btn,k)=>{
            btn.disabled=true;
            if(choices[k]===c)btn.classList.add('tr-right');
          });
          tr('answer').innerHTML=`<p>${right?'Correct':'Answer · '+clean(c.name)} · ${(time/1000).toFixed(2)} s</p><div class="tr-alg">${clean(c.algs[0])}</div>`+
            (i===9?`<h2>${points} / 10 · ${(elapsed/10000).toFixed(2)} s average</h2>`:'')+button('continue',i===9?'New challenge':'Next case',true);
          tr('continue').onclick=()=>i===9?quiz():question(i+1);
        });
      }
      question(0);
    };
  }

  function advanced(){
    const corners=bySet('OLL').filter(c=>c.group==='Edges oriented');
    const libraries=[
      ['Winter Variation','Insert a connected pair, then orient the last layer. These are two-step solutions.',()=>{
        const seen=new Set(),list=[['Orientation skip',"R U' R'"]];
        for(const c of corners)for(const turn of ['','U','U2',"U'"]){
          const alg=["R U' R'",turn,c.algs[0]].filter(Boolean).join(' ');
          const s=cube.state(cube.inverse(alg));
          const pattern=Object.values(s).flat().map(x=>x==='U'?1:0).join('');
          if(seen.has(pattern))continue;
          seen.add(pattern);
          list.push([c.name+' · '+(turn||'No adjustment'),alg]);
        }
        return list;
      }],
      ['ZBLL practice','Last-layer cases with oriented edges. Practice these two-step solutions using corner orientation followed by PLL.',()=>
        corners.flatMap(c=>bySet('PLL').map(p=>[c.name+' / '+p.name,c.algs[0]+' '+p.algs[0]]))],
      ['Back-slot F2L','Practice each pair from the back left or back right. The rotations bring the selected slot to the front.',()=>
        bySet('F2L').flatMap(c=>[['Back left','y2'],['Back right','y']].map(([slot,turn])=>[slot+' · '+c.name,[turn,c.algs[0],cube.inverse(turn)].join(' ')]))],
    ];
    tr('body').innerHTML=field('library','Library',libraries.map(l=>l[0]))+
      '<p id="tr-about"></p><label>Filter cases<input id="tr-filter" type="search" placeholder="Case name"></label>'+
      field('entry','Case',[])+'<div id="tr-details"></div>';
    let entries;
    function select(){
      const entry=entries[tr('entry').value];
      if(!entry){tr('stage').replaceChildren();tr('details').textContent='No matching cases.';return}
      const alg=entry[1],setup=cube.inverse(alg);
      tr('details').innerHTML=`<small>Setup · Yellow up · Green front</small><div class="tr-alg">${clean(setup)}</div>
        <details><summary>Solution · ${parse(alg).length} moves</summary><div class="tr-alg">${clean(alg)}</div></details>
        <div class="tr-row">${button('copy','Copy solution')}${button('random','Random case',true)}</div>`;
      tr('copy').onclick=()=>copy(alg);
      tr('random').onclick=()=>{tr('entry').value=pick([...tr('entry').options]).value;select()};
      player(setup,alg);
    }
    function filter(){
      const q=tr('filter').value.toLowerCase().trim();
      tr('entry').innerHTML=entries.map(([name],i)=>name.toLowerCase().includes(q)?`<option value="${i}">${clean(name)}</option>`:'').join('');
      select();
    }
    function load(){
      const [,about,build]=libraries[tr('library').value];
      entries=build();
      tr('about').textContent=entries.length+' cases · '+about;
      tr('filter').value='';
      filter();
    }
    tr('filter').oninput=filter;
    tr('library').onchange=load;
    tr('entry').onchange=select;
    load();
  }

  function show(mode){
    const [,title]=modes.find(([id])=>id===mode);
    main.innerHTML=`<section id="training"><small>TRAINING &nbsp; / &nbsp; 3×3</small><h1>${title}</h1>
      <div class="tr-layout"><section id="tr-stage"></section><section id="tr-body"></section></div></section>`;
    ({cross:()=>drill(true),pairs:()=>drill(false),recognize:quiz,advanced})[mode]();
  }
  return {show,modes};
})();
