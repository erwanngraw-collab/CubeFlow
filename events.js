// Keep the original numeric session keys for 2×2 and 3×3.
const timerEvents = [
  [3, '3×3 Cube', 3, 20], [2, '2×2 Cube', 2, 8],
  [4, '4×4 Cube', 4, 70], [5, '5×5 Cube', 5, 120],
  [6, '6×6 Cube', 6, 210], [7, '7×7 Cube', 7, 300],
  ['333oh', '3×3 One-Handed', 3, 35, '3×3 OH'],
  ['clock', 'Clock', 0, 15], ['minx', 'Megaminx', 0, 100],
  ['pyram', 'Pyraminx', 0, 10], ['skewb', 'Skewb', 0, 10],
  ['sq1', 'Square-1', 0, 25],
  ['fto', 'FTO (Face-Turning Octahedron)', 0, 60, 'FTO'],
  ['333bf', '3×3 Blindfolded', 3, 90, '3BLD'],
  ['444bf', '4×4 Blindfolded', 4, 240, '4BLD'],
  ['555bf', '5×5 Blindfolded', 5, 300, '5BLD'],
].map(([id, name, size, pace, short = name.replace(' Cube', '')]) => ({
  id, name, size, pace, short, blind: String(id).endsWith('bf'),
  count: [6, 7, '444bf', '555bf'].includes(id) ? 3 : 5,
}));
const eventIds = timerEvents.map(e => e.id);
const eventInfo = id => timerEvents.find(e => String(e.id) === String(id));
const eventAverage = id => eventInfo(id).count === 3 ? 'Mo3' : 'Ao5';
const eventNotes = {
  clock: 'Start with pins down. Follow the dial turns, flip on y2, then set the listed pins.',
  minx: 'Keep the top layer fixed for R and D turns. ++ and -- are two steps in opposite directions.',
  pyram: 'Uppercase letters turn layers. Lowercase letters turn only the tips.',
  skewb: 'Each letter turns a corner by 120°. A prime reverses the turn.',
  fto: 'Turn the named face 120° clockwise as viewed head-on. A prime reverses the turn. BL and BR mean back left and back right.',
  sq1: 'Each pair turns the top and bottom in 30° steps. A slash turns the right half by 180°.',
};

async function eventScramble(id) {
  const {size, blind} = eventInfo(id);
  const type = size ? String(size).repeat(3) : ({minx:'megaminx', pyram:'pyraminx'})[id] || id;
  let seq = size === 2 || size === 3 ? await newScramble(size)
    : new scrambow.Scrambow().setType(type).get()[0].scramble_string.trim();
  if (blind) {
    // Six possible top faces, then four possible front faces.
    const pick = options => options[Math.floor(Math.random() * options.length)];
    seq = [seq, pick(['', 'x', "x'", 'x2', 'z', "z'"]), pick(['', 'y', "y'", 'y2'])].filter(Boolean).join(' ');
  }
  return seq;
}

// Sticker positions and outward normals use +x right, +y up, +z front.
function cubeNetState(seq, n) {
  const m = n - 1;
  const layout = {
    U: (x,y) => [x,m,y], D: (x,y) => [x,0,m-y],
    F: (x,y) => [x,m-y,m], B: (x,y) => [m-x,m-y,0],
    R: (x,y) => [m,m-y,m-x], L: (x,y) => [0,m-y,x],
  };
  const faces = 'RUFLDB';
  const stickers = [], result = {}, slots = new Map();
  for (const [face, pos] of Object.entries(layout)) {
    result[face] = [];
    for (let i=0; i<n*n; i++) {
      const p = pos(i%n, Math.floor(i/n));
      const normal = [0,0,0];
      normal[faces.indexOf(face)%3] = faces.indexOf(face)<3 ? 1 : -1;
      slots.set(p+'|'+normal, [face,i]);
      stickers.push({p, normal, face});
    }
  }
  for (const move of seq.match(/\S+/g) || []) {
    const slice = 'MES'.includes(move[0]);
    const faceMove = slice ? ({M:'L',E:'D',S:'F'})[move[0]]+move.slice(1) : move;
    const [,width,letter,wide,suffix] = /^(\d?)([RLUDFBxyz])(w?)(['2]?)$/.exec(faceMove);
    const rotation = 'xyz'.indexOf(letter);
    const axis = rotation >= 0 ? rotation : faces.indexOf(letter)%3;
    const positive = faces.indexOf(letter)<3;
    const depth = rotation >= 0 ? n : wide ? Number(width)||2 : 1;
    const a=(axis+1)%3, b=(axis+2)%3;
    const turns = suffix==='2' ? 2 : positive === (suffix!=="'") ? 1 : 3;
    for (const {p,normal} of stickers) {
      if (slice ? p[axis]!==1 : (positive ? m-p[axis] : p[axis]) >= depth) continue;
      for (let k=0;k<turns;k++) {
        [p[a],p[b]] = [p[b],m-p[a]];
        [normal[a],normal[b]] = [normal[b],-normal[a]];
      }
    }
  }
  for (const {p,normal,face} of stickers) {
    const [side,index] = slots.get(p+'|'+normal);
    result[side][index] = face;
  }
  return result;
}
