// The solver, renderer and scoreboard use one scramble and one finish time per round.
const BotCube = (() => {
  let race, frame, hidden = false, angle = 0;
  try { hidden = localStorage.getItem('cubeflow.hideOpponent') === '1'; } catch {}
  function clear() {
    cancelAnimationFrame(frame);
    race?.panel.remove();
    race = null;
  }
  function plan(seq, beginner) {
    const cube = threeBundle.cube;
    const stages = beginner ? beginnerPlan(seq) : advancedPlan(seq);
    // The algorithm viewer uses yellow up. Match the timer's white-up scramble net.
    const colors = {U:'D',D:'U',L:'R',R:'L',F:'F',B:'B'};
    let state = cube.position(seq).map(face => colors[face]);
    const initial = state, steps = [];
    let total = 0;
    for (const {label,moves} of stages) {
      const turns = cube.tokens(moves);
      turns.forEach((move,i) => {
        const pause = i ? 0 : beginner ? 1.8 : .65;
        const weight = move.includes('2') ? 1.45 : 1;
        steps.push({state,label,move,start:total+pause,end:total+pause+weight});
        total += pause+weight;
        state = cube.apply([move], state);
      });
    }
    if (!state.every((color,i)=>color===state[i-i%9])) throw Error('Unsolved final position');
    return {steps,initial,final:state,total};
  }
  function prepare(scramble) {
    clear();
    const rival = Competition.opponent() || Battle.opponent();
    if (!rival || eventInfo(timerEvent).size !== 3) return;
    const {profile,pace,round} = rival;
    const seq = scramble.replace(/3([URFDLB])w(['2]?)/g,(_,f,suffix)=>{
      const axis = 'xyz'['RUFLDB'.indexOf(f)%3];
      return axis + (suffix==='2' ? '2' : 'LDB'.includes(f) !== (suffix==="'") ? "'" : '');
    }).replace(/2([URFDLB])w/g,'$1w');
    let solution;
    try { solution = plan(seq,profile<2); }
    catch (error) {
      console.warn('No verified bot solution for this scramble',error);
      return;
    }
    const panel = document.createElement('aside');
    panel.className = 'bot-window';
    panel.setAttribute('aria-label','Opponent cube');
    panel.innerHTML = `<button class="bot-open" aria-label="Show opponent cube">${icon('cube')} Show cube</button>
      <div class="bot-view">
        <div class="bot-top">${Competition.portrait(profile)}
          <div><strong>${Competition.bots[profile].name}</strong><small>${profile<2?'Beginner':'CFOP'} · ${pace}s</small></div>
          <button class="bot-close" aria-label="Close opponent cube" title="Hide cube">${icon('close')}</button>
        </div>
        <button class="bot-model" aria-label="Rotate cube view" title="Rotate view"></button>
        <div class="bot-status"><span></span><b></b></div>
        <progress aria-label="Bot solve progress" max="1" value="0"></progress>
      </div>`;
    $('#touchZone').after(panel);
    const get = selector=>panel.querySelector(selector);
    race = {...solution,panel,model:get('.bot-model'),stage:get('.bot-status span'),
      count:get('.bot-status b'),meter:get('progress'),duration:Competition.botTime(profile,pace,round)};
    function toggle(value) {
      hidden=value;
      panel.classList.toggle('collapsed',hidden);
      try { localStorage.setItem('cubeflow.hideOpponent',hidden?'1':'0'); } catch {}
      $('#touchZone').focus({preventScroll:true});
      if (hidden) cancelAnimationFrame(frame);
      else tick();
    }
    get('.bot-close').onclick=()=>toggle(true);
    get('.bot-open').onclick=()=>toggle(false);
    race.model.onclick=()=>{
      angle=(angle+1)%4;
      race.model.blur();
      tick();
    };
    panel.classList.toggle('collapsed',hidden);
    reset();
  }
  function reset() {
    if (!race) return;
    race.start=null;
    race.index=0;
    tick();
  }
  function run(start,wired) {
    if (!race) return;
    race.start=start;
    race.wired=wired;
    race.elapsed=0;
    tick();
  }
  function sync(ms) {
    if (race?.wired) { race.elapsed=ms; tick(); }
  }
  function tick() {
    cancelAnimationFrame(frame);
    if (!race || hidden) return;
    const r=race, cube=threeBundle.cube;
    const ready=r.start===null;
    const elapsed=ready?0:r.wired?r.elapsed:performance.now()-r.start;
    const progress=Math.max(0,Math.min(1,elapsed/r.duration));
    const t=progress*r.total;
    while (r.index<r.steps.length && t>=r.steps[r.index].end) r.index++;
    const step=r.steps[r.index];
    r.meter.value=progress;
    if (ready || !step) {
      r.model.innerHTML=cube.view('',0,angle,ready?r.initial:r.final);
      r.stage.textContent=ready?'Ready':'Solved';
      r.count.textContent=ready?r.steps.length+' moves':Solves.duration(r.duration);
      return;
    }
    const u=Math.max(0,(t-step.start)/(step.end-step.start));
    r.model.innerHTML=cube.frame(step.move,0,angle,u*u*(3-2*u),step.state);
    r.stage.textContent=step.label;
    r.count.textContent=(r.index+1)+' / '+r.steps.length;
    if (!r.wired) frame=requestAnimationFrame(tick);
  }
  return {prepare,clear,run,reset,sync,time:()=>race?.duration};
})();
