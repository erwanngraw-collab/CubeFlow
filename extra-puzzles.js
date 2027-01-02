// Local practice cases. Each row is [name, group, solution in standard notation].
// Additional references: HCubist 5x5 L2E, Andy Klise Square-1, Speedsolving Wiki
// Pyraminx, SpeedCubeArena Megaminx EP. Skewb centre swaps found by move search.
const extraPuzzles = (() => {
  const flip = "U' R' U R' F R F'";
  const edges = [
    ['Right slice','Pairing',"Rw' " + flip + " Rw"],
    ['Left slice','Pairing',"Lw " + flip + " Lw'"],
    ['Double swap','Pairing','Rw2 F2 U2 Rw2 U2 F2 Rw2'],
    ['Crossed wings','Pairing',"Rw U R U' Rw2 U' R U Rw2 U R U' Rw'"],
  ];
  const groups = {
    4: {
      Parity: [
        ['OLL parity','Edge flip',"2R2 B2 U2 2L U2 2R' U2 2R U2 F2 2R F2 2L' B2 2R2"],
        ['PLL parity','Edge swap','Rw2 R2 U2 Rw2 R2 Uw2 Rw2 R2 Uw2'],
      ],
      L2E: edges,
    },
    5: {
      L2E: [...edges,
        ['Middle slice','Pairing',"x' 3Rw Rw' " + flip + " 3Rw' Rw x"],
        ['Wing parity','Edge flip',"2R2 B2 U2 2L U2 2R' U2 2R U2 F2 2R F2 2L' B2 2R2"],
      ],
      Centers: [
        ['Right insert','Commutator',"Rw U Rw' U'"],
        ['Left insert','Commutator',"Lw' U' Lw U"],
        ['Inner insert','Commutator',"3Rw Rw' U Rw 3Rw' U'"],
      ],
    },
    sq1: {
      Orientation: [
        ['CO 1','Corner orientation','(1,0)/(3,0)/(-1,0)'],
        ['2–2','Corner orientation','(1,0)/(-1,0)'],
        ['EO 1','Edges','(1,0)/(3,0)/(3,0)/(-1,0)'],
        ['EO 2','Edges','(0,-1)/(1,1)/(-1,0)'],
        ['EO 3','Edges','(1,0)/(3,3)/(-1,0)'],
      ],
      Permutation: [
        ['CP 1','Corners','/(3,-3)/(3,0)/(-3,0)/(0,3)/(-3,0)/'],
        ['CP 2','Corners','/(3,-3)/(-3,0)/(0,3)/(0,-3)/(0,3)/'],
        ['CP 3','Corners','/(3,-3)/(0,3)/(-3,0)/(3,0)/(-3,0)/'],
        ['EP 1','Edges','(1,0)/(0,3)/(-1,-1)/(1,-2)/(-1,0)'],
        ['EP 2','Edges','(3,0)/(1,0)/(0,-3)/(-1,0)/(-3,0)/(1,0)/(0,3)/(-1,0)'],
        ['Parity','Edges','/(-3,0)/(0,3)/(0,-3)/(0,3)/(2,0)/(0,2)/(-2,0)/(4,0)/(0,-2)/(0,2)/(-1,4)/(0,-3)/(0,3)'],
      ],
      Shape: [
        ['Slice return','Cube shape','(0,2)/(-1,0)'],
        ['Two slices','Cube shape','(0,2)/(0,-3)/(-1,0)'],
        ['Equator flip','Middle layer','/(6,0)/(6,0)/(6,0)'],
      ],
    },
    minx: {
      Orientation: [
        ['Front trigger','Edges',"F R U R' U' F'"],
        ['Reverse trigger','Edges',"F U R U' R' F'"],
        ['Sune','Corners',"R U R' U R U2' R'"],
        ['Anti-Sune','Corners',"R U2 R' U' R U' R'"],
        ['CO 1','Corner orientation',"R U R' U R U R' U2' R U' R'", "L' U' L U' L' U' L U2 L' U L"],
      ],
      EP: [
        ['EP 1','Edge permutation',"R2 U2' R2' U' R2 U2' R2'"],
        ['EP 2','Edge permutation',"R2 U2 R2' U R2 U2 R2'"],
        ['EP 3','Edge permutation',"R U R' F' R U R' U' R' F R2 U' R'"],
        ['EP 4','Edge permutation',"R U R' U R' U' R2 U' R' U R' U R U2'"],
        ['EP 5','Edge permutation',"L R U2 L' U R' L U' R U2 L' U2 R'"],
      ],
    },
    pyram: {
      L4E: l4eCases,
      L3E: [
        ['Two flips','Last layer',"R' L R L' U L' U' L"],
        ['Clockwise','Last layer',"R' U' R U' R' U' R"],
        ['Counterclockwise','Last layer',"R' U R U R' U R"],
        ['Clockwise flip','Last layer',"L U R U' R' L'"],
        ['Reverse flip','Last layer',"R' U' L' U L R"],
      ],
      Inserts: [
        ['Front right','Last edge',"U' R' U R"],
        ['Front left','Last edge',"R L R' L'"],
        ['Right front','Last edge',"U B U B' U"],
        ['Left front','Last edge',"R' U' R U"],
        ['Down front','Last edge',"L R L' R'"],
        ['Front down','Last edge',"L' B' L' B L'"],
        ['Down right','Last edge',"L R L' R B' R B"],
      ],
    },
    skewb: {
      Triggers: [
        ['Sledgehammer','Basic',"R' L R L'"],
        ['Hedgeslammer','Basic',"L R' L' R"],
        ['Double sledge','Repeat',"R' L R L' R' L R L'"],
        ['Double hedge','Repeat',"L R' L' R L R' L' R"],
        ['Triple sledge','Repeat',"R' L R L' R' L R L' R' L R L'"],
      ],
      Centers: [
        ['FR + UL','Two swaps',"R L' B' R' L' B L U"],
        ['FR + BL','Two swaps',"R L B' U L' B' R B'"],
        ['FR + UD','Two swaps',"R L B L R' U' B' U'"],
        ['FR + DL','Two swaps',"R B L' U L' B' R U'"],
        ['FR + DB','Two swaps',"R L R' L' R' B' L B"],
        ['F–R–L','Three-cycle',"R B' L' U R U' R' B"],
      ],
    },
  };
  const slugs = {4:'4x4',5:'5x5',sq1:'SQ1',minx:'Megaminx',pyram:'Pyraminx',skewb:'Skewb'};
  const tips = {
    4:'Rw and Uw turn two layers. 2R and 2L turn only the second layer from that face.',
    5:'Wide turns move two layers. 3Rw moves three. 2R and 2L turn only the second layer from that face.',
    sq1:'Start solved with the slice slightly right of center. The upper diagram is the top view and the lower diagram is the bottom view. Pairs give top and bottom turns in 30° units. Slash turns the right half 180°.',
    minx:'U is the top pentagon, F the front and R its right neighbor. Each turn is 72°. A 2 means two steps and a prime reverses direction.',
    pyram:'Hold one tip up. U, L, R and B turn the upper, left, right and back layers by 120°, including the tip.',
    skewb:'Use WCA notation. R turns around the lower back right corner, L the lower front left, B the lower back left and U the upper back left. Each turn is 120°.',
  };
  function model(id) {
    const tokens = alg => alg.match(/\([^)]*\)|\/|[^\s/()]+/g) || [];
    function inverse(alg) {
      return tokens(alg).reverse().map(m => {
        if (m === '/') return m;
        if (m.startsWith('(')) return '(' + m.slice(1,-1).split(',').map(n => -Number(n)).join(',') + ')';
        if (id !== 'minx' && m.endsWith('2')) return m;
        return m.endsWith("'") ? m.slice(0,-1) : m + "'";
      }).join(' ');
    }
    const tetrahedron = id === 'pyram' ? pyraminxModel() : null;
    function view(alg,step,angle=0,caseSet,progress=0) {
      const moves = tokens(inverse(tokens(alg).slice(step).join(' ')));
      if (id === 'sq1') return square(moves,caseSet);
      if (id === '4' || id === '5') return net(moves,Number(id),!!caseSet);
      const {points,colors,moves:turns} = puzzleGeometry[id];
      let paint = colors;
      for (const m of moves) {
        const n = m.includes('2') ? 2 : 1;
        const count = m.endsWith("'") ? (id==='minx'?5:3)-n : n;
        for(let i=0;i<count;i++) paint=turns[m[0]].map(j=>paint[j]);
      }
      if (caseSet === 'L4E') return tetrahedron.paired(paint);
      if (tetrahedron) return tetrahedron.render(paint,angle,progress ? tokens(alg)[step] : null,progress);
      if (id === 'minx' && caseSet) return pentagon(paint,caseSet === 'Orientation');
      if (id === 'skewb') return skewbDiagram(paint,caseSet === 'Triggers');
      const box = '10 55 780 390';
      return svg(box,points.map((p,i)=>polygon(p,paint[i])).join(''),3);
    }
    const cube={tokens,inverse,view,diagram:(c,i=0)=>view(c.algs[i],0,0,c.set)};
    if (tetrahedron) {
      cube.views = tetrahedron.views;
      cube.frame = (alg,step,angle,t) => view(alg,step,angle,null,t);
    }
    return cube;
  }
  function svg(box,content,width) {
    return `<svg data-cube-art="" viewBox="${box}" stroke="#09121f" stroke-linejoin="round" stroke-width="${width}" aria-hidden="true">${content}</svg>`;
  }
  function polygon(points,color) {
    return `<polygon points="${points.join(' ')}" fill="${color}"/>`;
  }
  // Unfold the side faces around U. Each row maps the four corners
  // clockwise from the face's upper left, followed by its center.
  function skewbDiagram(paint,orientationOnly) {
    const faces = [
      ['L',0,0,58,[14,10,12,11,13]],
      ['F',100,58,58,[0,2,1,4,3]],
      ['U',200,0,0,[21,24,20,22,23]],
      ['R',200,116,-58,[27,26,29,25,28]],
      ['B',300,58,-58,[16,19,15,17,18]],
    ];
    const colors = {'#ffffff':'#ffef00','#f4f400':'#f8f9fa','#44ee00':'#ef3046',
      '#ff0000':'#00bb5b','#2266ff':'#ff8500','#ff8000':'#0864ce'};
    let content='';
    for(const [name,x,y,dy,slots] of faces) {
      const corners = name==='U' ? [[200,0],[300,58],[200,116],[100,58]]
        : [[x,y],[x+100,y+dy],[x+100,y+dy+116],[x,y+116]];
      const mid = corners.map(([a,b],i)=>{
        const [c,d]=corners[(i+1)%4];
        return [(a+c)/2,(b+d)/2];
      });
      const color = i=>{
        const sticker=paint[slots[i]];
        const upper=name==='U'||i<2||i===4;
        return orientationOnly && upper && sticker!=='#ffffff' ? '#d7dbde' : colors[sticker];
      };
      corners.forEach((pt,i)=>{
        content+=polygon([...pt,...mid[i],...mid[(i+3)%4]],color(i));
      });
      content+=polygon(mid.flat(),color(4));
      const cx=(corners[0][0]+corners[2][0])/2, cy=(corners[0][1]+corners[2][1])/2;
      const ink=['#0864ce','#ef3046'].includes(color(4))?'white':'#263541';
      content+=`<text x="${cx}" y="${cy}" text-anchor="middle" dy=".35em" fill="${ink}" stroke="none" font-size="22" font-weight="550" font-family="Inter,sans-serif">${name}</text>`;
    }
    return svg('-3 -3 406 238',`<g class="skewb-faces" stroke="#465462">${content}</g>`,1.9);
  }
  // Adjacent sticker indices follow the five clockwise edges of the U face.
  function pentagon(paint,orientation) {
    const sides=[[46,49,44],[62,58,57],[13,16,11],[24,27,22],[35,38,33]];
    const color=i=>paint[i]==='#ffffff'?'#ffe332':orientation?'#777e89':paint[i];
    const vertices=[212,64,284,116,256,199,168,199,141,116,212,64];
    let content=puzzleGeometry.minx.points.slice(0,11).map((p,i)=>polygon(p,color(i))).join('');
    sides.forEach((indices,i)=>{
      const [x,y,a,b]=vertices.slice(i*2,i*2+4);
      const point=(t,scale)=>[212+(x+(a-x)*t-212)*scale,139+(y+(b-y)*t-139)*scale];
      const cuts=[0,.39,.61,1];
      indices.forEach((index,j)=>{
        const l=cuts[j],r=cuts[j+1];
        content+=polygon([...point(l,1),...point(r,1),...point(r,1.26),...point(l,1.26)],color(index));
      });
    });
    return svg('115 38 194 187',content,3);
  }
  // Top-down recognition view. Back and right are read in reverse
  // because each side's stickers are indexed looking at that face.
  function topFace(faces,n) {
    const palette = {U:'#ffff00',D:'#fff',F:'#009b16',B:'#1739e6',L:'#ff8500',R:'#f10b0b'};
    const sticker = (x,y,w,h,face,r=0) =>
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${palette[face]}"/>`;
    let content = `<rect width="${n}" height="${n}" fill="black"/>`;
    faces.U.forEach((color,i)=>{
      content += sticker(i%n,Math.floor(i/n),1,1,color,.19);
    });
    for (let i=0;i<n;i++) {
      content += sticker(i,-.55,1,.55,faces.B[n-1-i])
        + sticker(i,n,1,.55,faces.F[i])
        + sticker(-.55,i,.55,1,faces.L[i])
        + sticker(n,i,.55,1,faces.R[n-1-i]);
    }
    return svg(`-.6 -.6 ${n+1.2} ${n+1.2}`,`<g stroke="black">${content}</g>`,.085);
  }
  function net(moves,n,compact) {
    // Express isolated inner slices as a wide turn with the outer face undone.
    const expanded = moves.flatMap(move=>{
      const slice = /^2([RL])([2']?)$/.exec(move);
      if (!slice) return move;
      const [,face,suffix] = slice;
      return [face+'w'+suffix,face+(suffix==='2'?'2':suffix?'':"'")];
    });
    const faces = cubeNetState(expanded.join(' '),n);
    if (compact) return topFace(faces,n);
    const colors = {U:'#ffe146',L:'#ff893d',F:'#38cd90',R:'#ff5165',B:'#438bff',D:'#fff'};
    const coords = {U:[1,0],L:[0,1],F:[1,1],R:[2,1],B:[3,1],D:[1,2]};
    let content = '';
    for(const [face,[x,y]] of Object.entries(coords)) {
      faces[face].forEach((color,i)=>{
        content += `<rect x="${x*n+i%n}" y="${y*n+Math.floor(i/n)}" width="1" height="1" rx=".12" fill="${colors[color]}"/>`;
      });
    }
    return svg(`-.1 -.1 ${4*n+.2} ${3*n+.2}`,content,.075);
  }
  // Each wedge occupies one 30-degree slot, each corner two adjacent slots.
  function square(moves,caseSet) {
    const layers = [Array.from({length:12},(_,i)=>i),Array.from({length:12},(_,i)=>12+i)];
    let flipped = false;
    for(const m of moves) {
      if(m==='/') {
        for(let i=0;i<6;i++) [layers[0][i+6],layers[1][i]]=[layers[1][i],layers[0][i+6]];
        flipped=!flipped;
      } else {
        m.slice(1,-1).split(',').forEach((v,j)=>{
          const row=layers[j];
          layers[j]=row.map((_,i)=>row[(i-v+12)%12]);
        });
      }
    }
    const sides=['#4288f7','#ff5260','#29c78e','#ff893a'];
    let content='';
    layers.forEach((row,j)=>{
      const x=72;
      content+=`<g transform="translate(0 ${j*150}) rotate(${j?15:-15} 72 72)">`;
      for(let i=0;i<12;i++) {
        const index=row[i], top=index<12;
        const cornerStart= index%3===(top?0:1);
        if(index%3===(top?1:2)) continue;
        const size=cornerStart?2:1;
        const point=(slot,r)=>{
          const angle=(slot*30+(j?-105:-75))*Math.PI/180;
          return [x+r*Math.cos(angle),72+r*Math.sin(angle)];
        };
        const rim=Array.from({length:size+1},(_,k)=>point(i+k,k===1&&size===2?65:48));
        content+=polygon([x,72,...rim.flat()],top?'#fff':caseSet==='Orientation'?'#22252b':'#ffdc35');
        for(let k=0;k<size;k++){
          const side=top?Math.floor((index+k+2)/3)%4:(10-Math.floor((index+k+1)/3))%4;
          const inner=rim.slice(k,k+2).map(([a,b])=>[x+(a-x)*.78,72+(b-72)*.78]);
          content+=polygon([...rim[k],...rim[k+1],...inner[1],...inner[0]],sides[side]);
        }
      }
      content+=`</g><path d="M72 ${j*150+9}v126" stroke="#ff394e" stroke-width="2.6"/>`;
    });
    content+=`<rect x="35" y="143" width="37" height="8" fill="#29c78e"/><rect x="72" y="143" width="37" height="8" fill="${flipped?'#4288f7':'#29c78e'}"/>`;
    return svg('0 0 144 294',content,1.6);
  }
  return Object.fromEntries(Object.entries(groups).map(([id,sets]) => [id,{
    key:'cubeflow.alg.'+id, cube:model(id), tip:tips[id], slug:slugs[id],
    labels:Object.fromEntries(Object.keys(sets).map(set=>[set,set])),
    cases:Object.entries(sets).flatMap(([set,rows])=>rows.map(([name,group,...algs],i)=>({
      id:id+'-'+set+'-'+(i+1), set,name,group,algs,
    }))),
  }]));
})();

