// CFOP planner for a 3×3. Track the destination of each original sticker so
// one sticker identifies both the position and the twist of its whole piece.
const advancedPlan = (() => {
  const {cube, cases} = threeBundle;
  const faces = 'URFDLB';
  const identity = Array.from({length:54}, (_,i)=>i);
  const variants = f => [f, f+'2', f+"'"];
  const turns = [...faces].flatMap(variants);
  const upper = ['', ...variants('U')];
  const permutation = seq => cube.apply(cube.tokens(cube.inverse(seq)), identity);
  const project = (state, move) => state.map(i=>move[i]);
  const pairs = [[27,21],[29,23],[33,50],[35,48]];
  const pairPlans = new Map();
  const oll = new Map(), pll = new Map();
  let cross;

  // Factor any slice, wide turn, or rotation out into outer face turns and a
  // new viewing direction. Keep the rendered cube in its original frame.
  function outer(seq) {
    const extra = {r:'L', l:'R', u:'D', d:'U', f:'B', b:'F', M:"R L'", E:"U D'", S:"F' B"};
    let frame = identity;
    const out = [];
    for (const t of cube.tokens(seq)) {
      const face = t[0];
      const n = t.includes('2') ? 2 : t.includes("'") ? 3 : 1;
      const substitute = extra[face] || (faces.includes(face) ? face : '');
      for (const part of cube.tokens(substitute)) {
        const f = faces[Math.floor(frame[9*faces.indexOf(part[0])+4]/9)];
        let amount = part.length===1 ? n : 4-n;
        if (out.at(-1)?.[0]===f) {
          const last = out.pop();
          amount = (amount+variants(f).indexOf(last)+1)%4;
        }
        if (amount) out.push(variants(f)[amount-1]);
      }
      if (!faces.includes(face)) frame = cube.apply([t],frame);
    }
    return out.join(' ');
  }

  // Reverse breadth-first search over the four D edges. A 24-value index
  // covers each of the 12 slots in either orientation. Build once per page.
  function crossPlan(state) {
    const edges = identity.filter(i=>i%9%2);
    const code = i=>edges.indexOf(i);
    const pack = (a,b,c,d)=>((a*24+b)*24+c)*24+d;
    const encode = s=>pack(code(s[28]),code(s[30]),code(s[32]),code(s[34]));
    const goal = encode(identity);
    if (!cross) {
      const queue = new Uint32Array(24**4);
      const table = new Uint8Array(queue.length);
      const maps = turns.map(t=>{
        const map = permutation(cube.inverse(t));
        return edges.map(i=>code(map[i]));
      });
      queue[0]=goal;
      table[goal]=255;
      let end=1;
      for (let head=0;head<end;head++) {
        const k=queue[head];
        const a=k/13824|0, b=(k/576|0)%24, c=(k/24|0)%24, d=k%24;
        for (let i=0;i<maps.length;i++) {
          const m=maps[i];
          const next=pack(m[a],m[b],m[c],m[d]);
          if (table[next]) continue;
          table[next]=i+1;
          queue[end++]=next;
        }
      }
      cross = table;
    }
    const path=[];
    for (let k=encode(state);k!==goal;k=encode(state)) {
      if (!cross[k]) throw Error('Invalid cross position');
      const turn=turns[cross[k]-1];
      path.push(turn);
      state=project(state,permutation(turn));
    }
    return path.join(' ');
  }

  // Each insertion trigger preserves the cross. Search backwards for the
  // shortest combination that pairs the target corner and edge while
  // leaving all previously completed slots intact.
  const triggers = [...variants('U')];
  for (const f of 'RFLB') for (const opener of [f,f+"'"]) {
    for (const u of variants('U')) triggers.push([opener,u,cube.inverse(opener)].join(' '));
  }
  const macros=triggers.map(seq=>{
    const map=permutation(cube.inverse(seq));
    const disturbed=pairs.reduce((mask,[c,e],i)=>mask | ((map[c]!==c || map[e]!==e) << i),0);
    return {seq,map,disturbed,cost:seq.split(' ').length};
  });
  function pairPlan(state,i,locked) {
    const [c,e]=pairs[i];
    const key=16*i+locked;
    if (!pairPlans.has(key)) {
      const available=macros.filter(m=>!(m.disturbed & locked));
      const paths=new Map();
      const buckets=[[[c,e,'']]];
      for (let d=0;d<buckets.length;d++) {
        for (const [a,b,path] of buckets[d] || []) {
          const id=a*54+b;
          if (paths.has(id)) continue;
          paths.set(id,path.trim());
          for (const {seq,map,cost} of available) {
            const x=map[a], y=map[b];
            if (paths.has(x*54+y)) continue;
            (buckets[d+cost]??=[]).push([x,y,seq+' '+path]);
          }
        }
      }
      pairPlans.set(key,paths);
    }
    const path=pairPlans.get(key).get(state[c]*54+state[e]);
    return path==null ? undefined : outer(path);
  }

  // Match the actual last layer against the inverse of CubeFlow's own
  // algorithms, allowing upper-face adjustments before and after PLL.
  const orientation = s=>s.slice(0,9).sort((a,b)=>a-b).join(',');
  const arrangement = s=>s.slice(0,9).join(',');
  function indexLastLayer() {
    const auf=Object.fromEntries(upper.map(move=>[move,cube.apply(cube.tokens(move),identity)]));
    for (const set of ['OLL','PLL']) {
      const table=set==='OLL'?oll:pll;
      const algs=['',...cases.filter(c=>c.set===set).flatMap(c=>c.algs)];
      for (const alg of algs) {
        const normalized=outer(alg);
        const inverse=cube.apply(cube.tokens(normalized),identity);
        if ([28,30,32,34,...pairs.flat()].some(i=>inverse[i]!==i)) continue;
        for (const pre of upper) for (const post of set==='OLL'?['']:upper) {
          const p=project(project(auf[post],inverse),auf[pre]);
          const key=(set==='OLL'?orientation:arrangement)(p);
          const moves=outer([pre,normalized,post].join(' '));
          if (!table.has(key) || moves.length<table.get(key).length) table.set(key,moves);
        }
      }
    }
  }

  return function advancedPlan(seq) {
    let state = permutation(seq);
    const centers=faces.split('').map((_,i)=>state[9*i+4]);
    // Rebase sticker identities onto the current centers after wide turns.
    if (centers.some((v,i)=>v!==i*9+4)) {
      const rotations=['','x',"x'",'x2','z',"z'"].flatMap(t=>['','y',"y'",'y2'].map(u=>t+' '+u));
      const frame=rotations.map(permutation).find(p=>centers.every((v,i)=>p[9*i+4]===v));
      state=project(frame.map((_,i)=>frame.indexOf(i)),state);
    }
    const plan=[];
    const add=(label,moves)=>{
      if (moves==null) throw Error('Missing '+label+' case');
      if (!moves) return;
      plan.push({label,moves});
      state=project(state,permutation(moves));
    };
    add('Cross',crossPlan(state));
    let locked=0;
    for (let n=1;n<=4;n++) {
      let selected, best;
      for (let i=0;i<4;i++) if (!(locked & 1<<i)) {
        const path=pairPlan(state,i,locked);
        if (path!=null && (best==null || path.length<best.length)) {
          selected=i;
          best=path;
        }
      }
      add('F2L '+n+'/4',best);
      locked|=1<<selected;
    }
    if (!oll.size) indexLastLayer();
    add('OLL',oll.get(orientation(state)));
    add('PLL',pll.get(arrangement(state)));
    if (state.some((v,i)=>v!==i)) throw Error('Incomplete CFOP solution');
    return plan;
  };
})();
