"use strict";
// Letters stay readable on a phone. They disappear only when a shape is too small to hold them.
function labelSize(radius,text) {
  const size = Math.min(20,radius*.9,radius*2/text.length);
  return size > 4.5 && Math.max(9,size);
}
// Orthographic camera. Rotate world coordinates first, then sort along the viewing axis.
function renderModel(canvas, shapes, camera, selected, solo, preview = false) {
  const ctx = canvas.getContext("2d");
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return [];
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (canvas.width !== Math.round(w*dpr) || canvas.height !== Math.round(h*dpr)) {
    canvas.width = Math.round(w*dpr);
    canvas.height = Math.round(h*dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0,0,w,h);
  const {yaw,pitch,zoom,dx,dy} = camera;
  const k = Math.min(w,h) * zoom / 5.6;
  const a = Math.cos(yaw), b = Math.sin(yaw), c = Math.cos(pitch), d = Math.sin(pitch);
  const project = ([x,y,z]) => [w/2 + dx + k*(a*x+b*z), h/2 + dy - k*(c*y-d*(a*z-b*x)), d*y+c*(a*z-b*x)];
  const queue = [], hits = [];
  for (const item of shapes) {
    if (solo && item.part !== selected) continue;
    if (item.type === "rod") {
      const p = project(item.a), q = project(item.b);
      queue.push({item,p,q,depth:(p[2]+q[2])/2});
    } else if (item.type === "face") {
      const points = item.points.map(project);
      queue.push({item,points,depth:points.reduce((sum,v)=>sum+v[2],0)/points.length});
    } else {
      const p = project(item.p);
      queue.push({item,p,depth:p[2]});
    }
  }
  for (const q of queue) if (q.item.ground) q.depth = -1e6; // drawn first, in the order given
  queue.sort((u,v) => u.depth-v.depth);
  ctx.lineJoin = ctx.lineCap = "round";
  for (const {item,p,q,points} of queue) {
    const active = selected && item.part === selected;
    // Small details such as spikes would vanish under one outline each.
    const outline = active && !solo && item.outline !== false;
    const color = item.color;
    ctx.globalAlpha = (item.alpha ?? 1) * (selected && !active ? .84 : 1);
    const path = new Path2D();
    let stroke = 0;
    if (points) {
      for (const v of points) path.lineTo(v[0],v[1]);
      path.closePath();
      ctx.fillStyle = color;
      ctx.fill(path);
      ctx.lineWidth = 1;
      ctx.strokeStyle = "#24373e24";
      ctx.stroke(path);
    } else if (item.cone) {
      const r = item.r*k, len = Math.hypot(q[0]-p[0],q[1]-p[1]) || 1;
      const u = r*(q[1]-p[1])/len, v = r*(p[0]-q[0])/len;
      path.arc(p[0],p[1],r,0,Math.PI*2);
      path.moveTo(p[0]+u,p[1]+v); path.lineTo(q[0],q[1]); path.lineTo(p[0]-u,p[1]-v);
      const shade = ctx.createLinearGradient(p[0]-u,p[1]-v,p[0]+u,p[1]+v);
      shade.addColorStop(0,"#13254a77"); shade.addColorStop(.5,"#ffffff3a"); shade.addColorStop(1,"#14223b77");
      for (const fill of [color,shade]) { ctx.fillStyle = fill; ctx.fill(path); }
    } else if (q) {
      const r = Math.max(.65,item.r*k);
      const len = Math.hypot(q[0]-p[0],q[1]-p[1]) || 1;
      const u = r*(q[1]-p[1])/len, v = r*(p[0]-q[0])/len;
      path.moveTo(p[0],p[1]); path.lineTo(q[0],q[1]);
      stroke = 2*r;
      if (outline) {
        ctx.lineWidth = stroke + 5;
        ctx.strokeStyle = "#ffffffe6";
        ctx.stroke(path);
        ctx.lineWidth = stroke + 2.5;
        ctx.strokeStyle = "#172d4e";
        ctx.stroke(path);
      }
      ctx.lineWidth = stroke;
      ctx.strokeStyle = color;
      ctx.stroke(path);
      if (r>1.8) {
        const shade = ctx.createLinearGradient(p[0]-u,p[1]-v,p[0]+u,p[1]+v);
        shade.addColorStop(0,"#13254a66"); shade.addColorStop(.6,"#ffffff4a"); shade.addColorStop(1,"#14223b44");
        ctx.strokeStyle = shade;
        ctx.stroke(path);
      }
    } else {
      let rx = k*item.r, ry = rx, tilt = 0;
      if (item.radii) {
        // Project the ellipsoid's squared radii into the two camera axes.
        const [X,Y,Z] = item.radii.map(v=>v*v);
        const xx=a*a*X+b*b*Z, yy=b*b*d*d*X+c*c*Y+a*a*d*d*Z, xy=a*b*d*(Z-X);
        const delta = Math.hypot(xx-yy,2*xy);
        rx = k*Math.sqrt((xx+yy+delta)/2);
        ry = k*Math.sqrt(Math.max(0,(xx+yy-delta)/2));
        tilt = Math.atan2(2*xy,xx-yy)/2;
      }
      path.ellipse(p[0],p[1],rx,ry,tilt,0,Math.PI*2);
      ctx.save();
      ctx.translate(p[0],p[1]); ctx.rotate(tilt); ctx.scale(rx,ry);
      ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);
      ctx.fillStyle=color; ctx.fill();
      if (item.globe) drawEarth(ctx,project,k*item.r,w/2+dx,h/2+dy,item.r);
      const shade = ctx.createRadialGradient(-.36,-.46,.01,-.13,-.15,1.15);
      shade.addColorStop(0,"#ffffffb8");shade.addColorStop(.23,"#ffffff43");
      shade.addColorStop(.49,"#ffffff00");shade.addColorStop(.89,"#0a14384f");shade.addColorStop(1,"#0c194b80");
      ctx.fillStyle=shade; ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.fill();
      ctx.restore();
      const size = !preview && item.label && labelSize(rx,item.label);
      if (size) {
        ctx.globalAlpha = selected && !active ? .84 : 1; // a clear shape can carry a readable name
        ctx.fillStyle = "#142534";
        ctx.strokeStyle="#ffffffd8";ctx.lineWidth=2.6;
        ctx.font = "600 "+size+"px system-ui";
        ctx.textAlign="center";ctx.textBaseline="middle";
        ctx.strokeText(item.label,p[0],p[1]);ctx.fillText(item.label,p[0],p[1]);
      }
    }
    if (outline && !stroke) {
      ctx.strokeStyle="#ffffffed";ctx.lineWidth=3;ctx.stroke(path);
      ctx.strokeStyle="#172d4e";ctx.lineWidth=1.4;ctx.stroke(path);
    }
    if (!preview && item.part && item.pick !== false) {
      if (q) hits.push({path,stroke,id:item.part,kind:"rod",ax:p[0],ay:p[1],bx:q[0],by:q[1]});
      else if (points) hits.push({path,stroke,id:item.part,kind:"face"});
      else {
        let rx = k*item.r, ry = rx;
        if (item.radii) {
          const [X,Y,Z] = item.radii.map(v=>v*v);
          const xx=a*a*X+b*b*Z, yy=b*b*d*d*X+c*c*Y+a*a*d*d*Z, xy=a*b*d*(Z-X);
          const delta = Math.hypot(xx-yy,2*xy);
          rx = k*Math.sqrt((xx+yy+delta)/2);
          ry = k*Math.sqrt(Math.max(0,(xx+yy-delta)/2));
        }
        hits.push({path,stroke,id:item.part,kind:"oval",cx:p[0],cy:p[1],rx,ry});
      }
    }
  }
  ctx.globalAlpha=1;
  ctx.setTransform(1,0,0,1,0,0);
  return hits;
}

// Crisp 2D label overlay for WebGL2 scenes, skipping labels occluded by closer opaque spheres.
function renderLabels(canvas, shapes, camera, selected, solo) {
  const ctx = canvas.getContext("2d");
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (canvas.width !== Math.round(w*dpr) || canvas.height !== Math.round(h*dpr)) {
    canvas.width = Math.round(w*dpr);
    canvas.height = Math.round(h*dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0,0,w,h);
  const {yaw,pitch,zoom,dx,dy} = camera;
  const k = Math.min(w,h) * zoom / 5.6;
  const a = Math.cos(yaw), b = Math.sin(yaw), c = Math.cos(pitch), d = Math.sin(pitch);
  const project = ([x,y,z]) => [w/2 + dx + k*(a*x+b*z), h/2 + dy - k*(c*y-d*(a*z-b*x)), d*y+c*(a*z-b*x)];
  const labels = [], blockers = [];
  for (const item of shapes) {
    if (solo && item.part !== selected) continue;
    if (item.type !== "sphere" && item.type !== "ellipsoid") continue;
    const p = project(item.p);
    let rx = k*item.r, ry = rx;
    if (item.radii) {
      const [X,Y,Z] = item.radii.map(v=>v*v);
      const xx=a*a*X+b*b*Z, yy=b*b*d*d*X+c*c*Y+a*a*d*d*Z, xy=a*b*d*(Z-X);
      const delta = Math.hypot(xx-yy,2*xy);
      rx = k*Math.sqrt((xx+yy+delta)/2);
      ry = k*Math.sqrt(Math.max(0,(xx+yy-delta)/2));
    }
    // Anything under 4 pixels, such as a dot in an electron cloud, is too small to hide a letter.
    if ((item.alpha ?? 1) >= .99 && rx > 4) blockers.push({cx:p[0],cy:p[1],r:Math.min(rx,ry),z:p[2],item});
    const size = item.label && labelSize(rx,item.label);
    if (size) labels.push({item,p,size});
  }
  labels.sort((u,v) => u.p[2]-v.p[2]);
  ctx.lineJoin = ctx.lineCap = "round";
  for (const {item,p,size} of labels) {
    const blocked = blockers.some(b => b.item !== item && b.z > p[2] + .02 && Math.hypot(p[0]-b.cx,p[1]-b.cy) < b.r * .88);
    if (blocked) continue;
    const active = selected && item.part === selected;
    ctx.globalAlpha = selected && !active ? .82 : 1;
    ctx.fillStyle = "#142534";
    ctx.strokeStyle = "#ffffffe8";
    ctx.lineWidth = 3;
    ctx.font = "600 "+size+"px system-ui";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.strokeText(item.label,p[0],p[1]);
    ctx.fillText(item.label,p[0],p[1]);
  }
  ctx.globalAlpha = 1;
  ctx.setTransform(1,0,0,1,0,0);
}

// Hand-sketched coastlines supply orientation only. Orbit calculations use a spherical Earth.
const continents = [
  [[-16,35],[1,37],[11,33],[33,31],[43,12],[52,11],[42,-2],[39,-16],[31,-34],[19,-35],[12,-15],[9,4],[-7,5],[-17,16]],
  [[-10,36],[-9,44],[4,49],[13,55],[6,61],[23,71],[42,67],[63,70],[95,76],[146,70],[171,65],[141,44],[125,38],[120,21],[105,9],[99,20],[80,7],[68,24],[55,26],[49,15],[42,14],[32,34],[17,40],[14,46]],
  [[-164,65],[-134,57],[-122,47],[-117,29],[-99,18],[-80,9],[-85,21],[-81,27],[-71,43],[-56,53],[-65,63],[-103,72],[-133,70]],
  [[-80,10],[-64,11],[-49,1],[-35,-7],[-43,-23],[-55,-36],[-67,-55],[-75,-28],[-81,-6]],
  [[113,-22],[131,-12],[139,-17],[145,-12],[153,-28],[145,-38],[128,-33],[114,-35]],
  [[-54,60],[-22,72],[-23,81],[-57,82],[-71,75]],[[46,-13],[50,-16],[46,-26],[43,-22]]
];
function drawEarth(ctx,project,k,cx,cy,r) {
  const point = ([lon,lat]) => {
    const x=(lon-20)*Math.PI/180, y=lat*Math.PI/180;
    const p=project([r*Math.cos(y)*Math.sin(x),r*Math.sin(y),r*Math.cos(y)*Math.cos(x)]);
    return [(p[0]-cx)/k,(p[1]-cy)/k,p[2]];
  };
  ctx.save();ctx.clip();
  for (const poly of continents) {
    const pts=poly.map(point);
    if (pts.every(v=>v[2]<0)) continue;
    ctx.beginPath();
    for (const [x,y,z] of pts) {
      const t=z<0 ? Math.max(.01,Math.hypot(x,y)) : 1;
      ctx.lineTo(x/t,y/t);
    }
    ctx.closePath();ctx.fillStyle="#63c9ac";ctx.fill();
  }
  ctx.beginPath();ctx.lineWidth=.006;
  for (let n=-180;n<=180;n+=30) for (const meridian of [true,false]) {
    if (!meridian && (Math.abs(n)>60 || n===0)) continue;
    let pen=false;
    for(let t=-180;t<=180;t+=6) {
      if (meridian && Math.abs(t)>90) continue;
      const [x,y,z]=point(meridian?[n,t]:[t,n]);
      if(z>=0) { if(pen) ctx.lineTo(x,y); else ctx.moveTo(x,y); }
      pen=z>=0;
    }
  }
  ctx.strokeStyle="#e5fffe59";ctx.stroke();
  ctx.beginPath();ctx.lineWidth=.013;
  let pen=false;
  for(let t=-180;t<=180;t+=6) {
    const [x,y,z]=point([t,0]);
    if(z>=0) { if(pen) ctx.lineTo(x,y); else ctx.moveTo(x,y); }
    pen=z>=0;
  }
  ctx.strokeStyle="#ffffffc8";ctx.stroke();ctx.restore();
}

function modelViewer(canvas, pick) {
  const camera={};
  let shapes=[], hits=[], selected, solo, initial, pan=false;
  // Recenter isolated parts without changing the original world coordinates.
  function focus(items) {
    const points=items.flatMap(s=>s.points || (s.p?[s.p]:[s.a,s.b]));
    if(!points.length) return items;
    const center=[0,1,2].map(i=>{
      const axis=points.map(p=>p[i]);
      return (Math.min(...axis)+Math.max(...axis))/2;
    });
    const radius=Math.max(.1,...items.map(s=>{
      const pts=s.points || (s.p?[s.p]:[s.a,s.b]);
      return Math.max(...pts.map(p=>Math.hypot(...p.map((v,i)=>v-center[i]))))+(s.r||Math.max(...(s.radii||[0])));
    }));
    const factor=Math.min(8,1.82/radius);
    const shift=p=>p.map((v,i)=>(v-center[i])*factor);
    return items.map(s=>({...s,p:s.p&&shift(s.p),a:s.a&&shift(s.a),b:s.b&&shift(s.b),
      points:s.points?.map(shift),r:s.r!==undefined?s.r*factor:undefined,radii:s.radii?.map(v=>v*factor)}));
  }
  let renderOverride, activeLayer;
  function draw() {
    activeLayer=renderOverride?.(camera,shapes,selected,solo);
    hits=activeLayer?[]:renderModel(canvas,shapes,camera,selected,solo);
  }
  function reset() {
    Object.assign(camera,{yaw:initial[0],pitch:initial[1],zoom:initial[2]||1,dx:0,dy:0});
    draw();
  }
  function zoom(factor) { camera.zoom=Math.max(.4,Math.min(4,camera.zoom*factor));draw(); }
  function move(dx,dy,translate) {
    if (translate) { camera.dx+=dx; camera.dy+=dy; }
    else {
      camera.yaw+=dx*.012;
      camera.pitch=Math.max(-Math.PI/2,Math.min(Math.PI/2,camera.pitch+dy*.012));
    }
    draw();
  }
  function pointToSegment(px,py,ax,ay,bx,by) {
    const abx=bx-ax, aby=by-ay, len2=abx*abx+aby*aby;
    if (!len2) return Math.hypot(px-ax,py-ay);
    const t=Math.max(0,Math.min(1,((px-ax)*abx+(py-ay)*aby)/len2));
    return Math.hypot(px-(ax+t*abx),py-(ay+t*aby));
  }
  const pointers = new Map();
  let dragged=false, pinched=false, start;
  const gap = () => {
    const [a,b]=pointers.values();
    return Math.hypot(a[0]-b[0],a[1]-b[1]);
  };
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);
    start=[e.clientX,e.clientY];
    pointers.set(e.pointerId,start);
    if(pointers.size>=2) { dragged=true; pinched=true; }
    else if(pointers.size===1) { dragged=false; pinched=false; }
  };
  canvas.onpointermove=e=>{
    const last=pointers.get(e.pointerId);
    if(!last) return;
    const next=[e.clientX,e.clientY];
    if(pointers.size===2) {
      const before=gap();pointers.set(e.pointerId,next);
      if(before) zoom(gap()/before);
    } else if(pinched) {
      pointers.set(e.pointerId,next);
    } else if(dragged || Math.hypot(next[0]-start[0],next[1]-start[1])>4) {
      dragged=true; pointers.set(e.pointerId,next);
      move(next[0]-last[0],next[1]-last[1],pan||e.shiftKey);
    }
  };
  canvas.onpointercancel=e=>{
    pointers.delete(e.pointerId);
    if(pointers.size===0) { dragged=false; pinched=false; }
  };
  canvas.onpointerup=e=>{
    pointers.delete(e.pointerId);
    const suppress=dragged||pinched;
    if(pointers.size===0) { dragged=false; pinched=false; }
    if(suppress) return;
    const rect=canvas.getBoundingClientRect(), x=e.clientX-rect.left,y=e.clientY-rect.top;
    const coarse=e.pointerType==="touch"||e.pointerType==="pen";
    if(activeLayer) {
      const hit=activeLayer.pick(x,y,coarse);
      if(hit) pick(hit.id,hit.group);
      return;
    }
    const ctx=canvas.getContext("2d");
    for(let i=hits.length-1;i>=0;i--) {
      const {path,stroke,id}=hits[i];
      ctx.lineWidth=Math.max(stroke,coarse?20:12);
      if(stroke ? ctx.isPointInStroke(path,x,y) : ctx.isPointInPath(path,x,y)) { pick(id);return; }
    }
    const maxDist=coarse?26:14;
    let best=null, bestDist=maxDist;
    for(let i=hits.length-1;i>=0;i--) {
      const h=hits[i];
      let dist=Infinity;
      if(h.kind==="oval") dist=Math.max(0,Math.hypot(x-h.cx,y-h.cy)-Math.max(h.rx,h.ry));
      else if(h.kind==="rod") dist=Math.max(0,pointToSegment(x,y,h.ax,h.ay,h.bx,h.by)-h.stroke/2);
      if(dist<bestDist) { bestDist=dist; best=h.id; }
    }
    if(best) pick(best);
  };
  canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0015));};
  canvas.onkeydown=e=>{
    const step={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,-12],ArrowDown:[0,12]}[e.key];
    if(step) move(...step,e.shiftKey);
    else if(e.key==="Home") reset();
    else if(["+","=","-"].includes(e.key)) zoom(e.key==="-"?.8:1.25);
    else return;
    e.preventDefault();
  };
  new ResizeObserver(()=>{if(initial)draw();}).observe(canvas);
  return {setRenderer(fn){renderOverride=fn;draw();},redraw:draw,setView(view){initial=view;reset();},reset,zoom,pan(value){pan=value;},
    show(items,id,isolate){shapes=isolate?focus(items.filter(s=>s.part===id)):items;selected=id;solo=isolate;draw();}};
}
