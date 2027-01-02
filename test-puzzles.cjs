// Run with node test-puzzles.cjs from the project directory.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const scripts = ['events.js','puzzle-geometry.js','pyraminx.js','l4e.js','extra-puzzles.js'];
const puzzles = vm.runInNewContext(scripts.map(f=>fs.readFileSync(f,'utf8')).join('\n')+'\nextraPuzzles');

function validSlices(sequence) {
  // The two units of every corner share a number.
  const rows = [0,1].map(layer=>Array.from({length:12},(_,i)=>
    12*layer+i-(i%3===layer+1 ? 1 : 0)));
  for(const move of sequence){
    if(move === '/'){
      for(const row of rows){
        assert.notEqual(row[0],row[11],'Cut through a corner');
        assert.notEqual(row[5],row[6],'Cut through a corner');
      }
      for(let i=0;i<6;i++) [rows[0][6+i],rows[1][i]]=[rows[1][i],rows[0][6+i]];
    }else{
      move.slice(1,-1).split(',').forEach((n,j)=>{
        rows[j]=rows[j].map((_,i,r)=>r[(i-Number(n)+12)%12]);
      });
    }
  }
}
const ids=new Set();
for(const [id,puzzle] of Object.entries(puzzles)){
  const {cube,cases}=puzzle;
  for(const c of cases){
    assert(!ids.has(c.id));
    ids.add(c.id);
    c.algs.forEach((alg,index)=>{
      const moves=cube.tokens(alg), setup=cube.inverse(alg);
      assert.deepEqual(cube.tokens(cube.inverse(setup)),moves);
      if(id==='sq1') validSlices([...cube.tokens(setup),...moves]);
      assert.doesNotMatch(cube.diagram(c,index),/NaN|undefined/);
      if(id==='4'||id==='5') {
        const n=Number(id);
        const diagram=cube.diagram(c,index);
        assert.equal(diagram.match(/<rect /g).length,1+n*n+4*n);
        assert.equal(cube.view(alg,0).match(/<rect /g).length,6*n*n);
      }
      if(c.id==='minx-Orientation-5') assert.equal(cube.diagram(c,index),cube.diagram(c,0));
      for(let i=0;i<=moves.length;i++){
        assert.doesNotMatch(cube.view(alg,i),/NaN|undefined/);
      }
      assert.equal(cube.view(alg,moves.length),cube.view('',0));
      assert.notEqual(cube.view(alg,0),cube.view('',0));
    });
  }
  console.log(puzzle.slug,cases.length,'cases passed');
}
function visibleStickers(svg) {
  return Array.from(svg.matchAll(/points="([^"]+)" fill="(#[a-f0-9]+)"/g),([_,points,color])=>{
    const coords=points.split(' ').map(Number);
    return [coords[0]+coords[2]+coords[4],coords[1]+coords[3]+coords[5]].map(Math.round).join(',')+color;
  }).sort();
}
const pyr=puzzles.pyram.cube;
for(const turn of ['U','R','L','B',"U'","R'","L'","B'"]) {
  for(let angle=0;angle<pyr.views;angle++) {
    const alg=turn+" L U' R B'";
    const end=visibleStickers(pyr.frame(alg,0,angle,1));
    assert.equal(end.length,18);
    assert.deepEqual(end,visibleStickers(pyr.view(alg,1,angle)),turn+' angle '+angle);
  }
}
console.log('Pyraminx turns passed in every view');
const html = fs.readFileSync('index.html','utf8');
const source = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const model = vm.runInNewContext(source.filter(s=>s.includes('3×3 sticker permutations')||s.includes('Factual sequences cross-checked')).join('\n')+';window',{window:{}});
const extra = vm.runInNewContext(fs.readFileSync('extended-three.js','utf8')+';extendedThreeCases')({cube:model.Cube,cases:model.CASES});
const cube=model.Cube;
const cross=s=>[1,3,5,7].every(i=>s.D[i]==='D')&&[...'FRBL'].every(f=>s[f][7]===f);
const slots=s=>['FR','BR','BL','FL'].filter((slot,i)=>{
  const [a,b]=['FR','RB','BL','LF'][i];
  return [5,8].some(k=>s[a][k]!==a)||[3,6].some(k=>s[b][k]!==b);
});
const faces='FRBL';
const zbllKeys=new Set(),wvKeys=new Set();
for(const c of extra) {
  assert(!ids.has(c.id));
  ids.add(c.id);
  const setup=cube.inverse(c.algs[0]);
  const state=cube.state(setup);
  assert(cross(state),c.id);
  const open=slots(state);
  if(c.set==='Advanced F2L'){
    assert.equal(open.length,2);
    assert(open.includes(c.name.slice(-2)),c.id);
  }else if(c.set==='WV'){
    assert.deepEqual(open,['FR']);
    // Joined front-right pair at UFR/UR, with the other three top edges oriented.
    assert.equal([state.U[8],state.F[2],state.R[0],state.U[5],state.R[1]].join(''),'FDRFR',c.id);
    assert([1,3,7].every(i=>state.U[i]==='U'),c.id);
    const orientations=['','U','U2',"U'"].map(turn=>Object.values(cube.state(setup+' '+turn)).flat().map(x=>Number(x==='U')).join(''));
    wvKeys.add(orientations.sort()[0]);
  }else{
    assert.equal(open.length,0);
    assert([1,3,5,7].every(i=>state.U[i]==='U'),c.id);
    assert(!state.U.every(v=>v==='U'));
    const keys=[];
    for (const y of ['','y','y2',"y'"]) for(const u of ['','U','U2',"U'"]){
      const oriented=cube.state([setup,y,u].join(' '));
      const centers=Object.fromEntries(Object.entries(oriented).map(([f,a])=>[a[4],f]));
      keys.push(Object.values(oriented).flat().map(v=>centers[v]).join(''));
    }
    zbllKeys.add(keys.sort()[0]);
  }
  for(const alg of c.algs){
    const result=cube.state(setup+' '+alg);
    assert(cross(result)&&slots(result).length===0,c.id);
    if(c.set!=='Advanced F2L')assert(result.U.every(v=>v==='U'),c.id);
    if(c.set==='ZBLL')assert([...faces].every(f=>new Set(result[f].slice(0,3)).size===1),c.id);
  }
  assert.doesNotMatch(cube.diagram(c),/NaN|undefined/);
}
assert.equal(wvKeys.size,27);
assert.equal(zbllKeys.size,472);
assert.equal(extra.filter(c=>c.set==='Advanced F2L').length,136);
assert.equal(new Set(extra.map(c=>c.set+' '+c.name)).size,extra.length);
console.log('Advanced F2L, WV and ZBLL passed',extra.reduce((n,c)=>n+c.algs.length,0),'solutions');
const geometry=vm.runInNewContext(fs.readFileSync('puzzle-geometry.js','utf8')+';puzzleGeometry.pyram');
const l4e=puzzles.pyram.cases.filter(c=>c.set==='L4E');
assert.equal(l4e.length,95);
assert.equal(new Set(l4e.map(c=>pyr.diagram(c))).size,95);
for (const c of l4e) {
  let state=geometry.colors;
  for(const move of pyr.tokens(pyr.inverse(c.algs[0]))) {
    for(let i=0;i<move.length;i++) state=geometry.moves[move[0]].map(j=>state[j]);
  }
  const fixed=[14,26,17,32,1,3,6,10,12,15,19,21,24,28,30,33];
  assert(fixed.every(i=>state[i]===geometry.colors[i]),c.id);
  const stickers=visibleStickers(pyr.diagram(c));
  assert.equal(stickers.length,36);
}
console.log('95 distinct L4E diagrams');
