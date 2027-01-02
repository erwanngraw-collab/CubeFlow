// Search for short sequences of beginner algorithms, never the scramble's inverse.
// The cross and each successive layer are preserved between insertions.
const beginnerPlan = (() => {
  // Facelet indices in cubeNetState's row-major order. Corner cycles have
  // consistent handedness, so a single sticker identifies a piece and its twist.
  const pieces = [
    'U5R1','U7F1','U3L1','U1B1','D5R7','D1F7','D3L7','D7B7',
    'F5R3','F3L5','B5L3','B3R5',
    'U8R0F2','U6F0L2','U0L0B2','U2B0R2',
    'D2F8R6','D0L8F6','D6B8L6','D8R8B6',
  ].map(s => s.match(/../g));
  const slots = pieces.flat();
  const centers = 'UDFBRL';
  const orientation = net => [...centers].map(f => net[f][4]).join('');
  let rotations;
  function align(seq) {
    if (!/[xyzwMES]/.test(seq)) return '';
    const colors = orientation(cubeNetState(seq,3));
    if (!rotations) {
      rotations = new Map();
      // Choose an up face, then turn the cube to face front.
      for (const x of ['', 'x', "x'", 'x2', 'z', "z'"]) {
        for (const y of ['', 'y', "y'", 'y2']) {
          const move = (x+' '+y).trim();
          const before = orientation(cubeNetState(move ? inverse(move) : '',3));
          rotations.set(before, move);
        }
      }
    }
    return rotations.get(colors);
  }
  const home = new Map();
  for (const piece of pieces) {
    piece.forEach((slot, i) => {
      const order = piece.slice(i).concat(piece.slice(0,i));
      home.set(order.map(s => s[0]).join(''), slots.indexOf(slot));
    });
  }
  function positions(seq) {
    const net = cubeNetState(seq, 3);
    const state = new Uint8Array(48);
    let dest = 0;
    for (const piece of pieces) {
      const colors = piece.map(([face,i]) => net[face][i]).join('');
      for (let i = 0; i < piece.length; i++)
        state[home.get(colors.slice(i) + colors.slice(0,i))] = dest++;
    }
    return state;
  }

  // Translate familiar white-down algorithms to the timer's white-up view.
  const flip = {U:'D',D:'U',F:'B',B:'F',R:'R',L:'L'};
  const flipped = alg => alg.replace(/[UDFBRL]/g, f => flip[f]);
  const inverse = alg => alg.split(' ').reverse().map(m =>
    m.endsWith('2') ? m : m.endsWith("'") ? m[0] : m+"'").join(' ');
  const sides = 'FRBL';
  const around = alg => [...sides].map((_, i) =>
    alg.replace(/[FRBL]/g, f => sides[(sides.indexOf(f)+i)%4]));
  const turns = ['U',"U'",'U2'];
  const cache = new Map();
  function operation(alg) {
    if (!cache.has(alg)) {
      const moves = flipped(alg);
      cache.set(alg, {moves, perm:positions(moves)});
    }
    return cache.get(alg);
  }

  // Collapse adjacent turns of one face where two insertions meet.
  function simplify(moves) {
    const out = [];
    const count = m => m.endsWith("'") ? 3 : m.endsWith('2') ? 2 : 1;
    for (const m of moves.split(' ')) {
      if (out.at(-1)?.[0] !== m[0]) out.push(m);
      else {
        const n = (count(m)+count(out.pop()))%4;
        if (n) out.push(m[0]+['','','2',"'"][n]);
      }
    }
    return out.join(' ');
  }

  // Breadth-first search on only the pieces relevant to this step.
  function path(start, algorithms, solved) {
    if (solved(start)) return [];
    const ops = algorithms.map(operation);
    const queue = [{state:start}];
    const seen = new Set([start.join()]);
    for (let i = 0; i < queue.length; i++) {
      const node = queue[i];
      for (const op of ops) {
        const state = node.state.map(s => op.perm[s]);
        if (solved(state)) {
          const result = [op];
          for (let n = node; n.op; n = n.parent) result.push(n.op);
          return result.reverse();
        }
        const key = state.join();
        if (!seen.has(key)) {
          seen.add(key);
          queue.push({state, op, parent:node});
        }
      }
    }
    throw Error('Unreachable cube stage');
  }

  return function beginnerPlan(seq) {
    const correction = align(seq);
    const plan = correction ? [{label:'Orient cube',moves:correction}] : [];
    let state = positions(seq+' '+correction), turned = false;
    const stage = (label, ops) => {
      if (!ops.length) return;
      for (const op of ops) state = state.map(s => op.perm[s]);
      const alg = ops.map(op => op.moves).join(' ');
      const moves = turned ? flipped(alg) : alg;
      if (plan.at(-1)?.label === label) plan.at(-1).moves += ' '+moves;
      else plan.push({label, moves});
    };
    const solve = (label, slots, algorithms, test = (s,k) => s === k) => {
      const matches = p => p.every((s,i) => test(s,slots[i]));
      stage(label, path(slots.map(s => state[s]), algorithms, matches));
    };
    const insert = (label, targets, algorithms) => {
      const fixed = [];
      for (const slot of targets) {
        fixed.push(slot);
        solve(label, fixed, algorithms);
      }
    };
    insert('White cross', [0,2,4,6], [...'FRBLUD'].flatMap(f => [f,f+"'",f+'2']));
    insert('White corners', [24,27,30,33], [
      ...turns, ...around("R U R'"), ...around("R U' R'"),
      ...around("L' U L"), ...around("L' U' L"),
    ]);
    if (!state.every((s,i) => s === i)) {
      plan.push({label:'Turn cube over',moves:'x2'});
      turned = true;
    }
    insert('Middle layer', [16,18,20,22], [
      ...turns, ...around("U R U' R' U' F' U F"), ...around("U' L' U L U F U' F'"),
    ]);
    const edges = [8,10,12,14], corners = [36,39,42,45];
    solve('Yellow cross', edges, [...turns, "F R U R' U' F'"], s => s%2 === 0);
    const sune = "R U R' U R U2 R'";
    solve('Yellow edges', edges, [...turns, sune, inverse(sune)]);
    solve('Position corners', corners, around("U R U' L' U R' U' L"),
      (s,k) => Math.floor(s/3) === Math.floor(k/3));
    // Twist the corner at UFR, then bring the next one into that same slot.
    // The temporarily disturbed lower layers recover after all four corners.
    if (corners.some(k => state[k] !== k)) {
      const twist = operation("R' D' R D R' D' R D");
      for (let i = 0; i < 4; i++) {
        for (let n = 0; n < 2 && !corners.some(k => state[k] === 45); n++)
          stage('Twist corners', [twist]);
        stage('Twist corners', [operation('U')]);
      }
    }
    if (!state.every((s,i) => s === i)) throw Error('Incomplete beginner solve');
    return plan.map(({label,moves}) => ({label,moves:simplify(moves)})).filter(p => p.moves);
  };
})();
