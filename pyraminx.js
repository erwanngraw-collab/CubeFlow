// Tetrahedron centered at the origin, with the four turn axes through its tips.
function pyraminxModel() {
  const h = Math.SQRT2 / 4, w = Math.sqrt(3) / 2;
  const tips = {U:[0,3*h,0], L:[-w,-h,.5], R:[w,-h,.5], B:[0,-h,-1]};
  const dot = (a,b) => a.reduce((sum,x,i)=>sum+x*b[i],0);
  const cross = ([a,b,c],[x,y,z]) => [b*z-c*y,c*x-a*z,a*y-b*x];
  const unit = a => a.map(x=>x/Math.hypot(...a));
  const combine = (a,b,f=1) => a.map((x,i)=>x+b[i]*f);
  const views = ['UR','UB','UL','LR','BR','BL'].map(pair=>{
    const [a,b]=[...pair].map(k=>tips[k]);
    const eye=unit(combine(a,b)), up=unit(combine(a,b,-1));
    return {eye,up,right:cross(up,eye)};
  });
  // The nine stickers on each face follow the move tables in puzzle-geometry.js.
  const triangles = ['ULR','RLB','LUB','URB'].flatMap(face=>{
    const [a,b,c]=[...face].map(k=>tips[k]);
    const point=(i,j)=>a.map((x,k)=>((3-i-j)*x+i*b[k]+j*c[k])/3);
    const p=point(1,0),q=point(0,1),r=point(2,0),s=point(1,1),t=point(0,2);
    const u=point(2,1),v=point(1,2);
    return [[p,r,s],[p,s,q],[a,p,q],[r,u,s],[b,u,r],[s,u,v],[s,v,t],[c,t,v],[q,s,t]]
      .map(points=>({points,normal:unit(combine(combine(a,b),c))}));
  });
  function turn(axis,radians) {
    const n=unit(tips[axis]), cos=Math.cos(radians),sin=Math.sin(radians);
    return p=>{
      const tangent=cross(n,p),k=dot(n,p)*(1-cos);
      return p.map((x,i)=>x*cos+tangent[i]*sin+n[i]*k);
    };
  }
  const colors={'#44ee00':'#143cff','#2266ff':'#17f336','#f4f400':'#ff3434','#ff0000':'#ffef12'};
  function render(paint,angle,move,progress) {
    const {eye,up,right}=views[angle];
    const axis=move?.[0],moving=axis && puzzleGeometry.pyram.moves[axis];
    const rotate=axis && turn(axis,(move.endsWith("'")?1:-1)*2*Math.PI*progress/3);
    const project=p=>[(dot(p,right)*81).toFixed(2),(-dot(p,up)*100).toFixed(2)];
    const faces=[];
    function add(points,normal,color) {
      if(dot(normal,eye)<=1e-6) return;
      faces.push({depth:points.reduce((s,p)=>s+dot(p,eye),0),points,color});
    }
    triangles.forEach(({points,normal},i)=>{
      const active=moving && moving[i]!==i;
      add(active?points.map(rotate):points,active?rotate(normal):normal,colors[paint[i]]);
    });
    if (axis && progress < 1) {
      const a=tips[axis];
      const cut=Object.values(tips).filter(b=>b!==a).map(b=>b.map((x,i)=>(a[i]+2*x)/3));
      add(cut,a,'#121722');
      add(cut.map(rotate),a.map(x=>-x),'#121722');
    }
    const polygons=faces.sort((a,b)=>a.depth-b.depth).map(({points,color})=>
      `<polygon points="${points.flatMap(project).join(' ')}" fill="${color}"/>`).join('');
    return `<svg data-cube-art="" viewBox="-75 -92 150 184" stroke="#05070b" stroke-width="2.3" stroke-linejoin="round" aria-hidden="true">${polygons}</svg>`;
  }
  function paired(paint) {
    const panel=(angle,x)=>`<g transform="translate(${x} 0)">${render(paint,angle).replace('<svg ', '<svg width="150" height="184" ')}</g>`;
    return `<svg data-cube-art="" class="l4e-pair" viewBox="0 0 310 184" aria-label="Pyraminx from opposite edges">${panel(0,0)}${panel(5,160)}</svg>`;
  }
  return {render,paired,views:views.length};
}


