"use strict";
// One depth-tested pass for the orbital lab. Camera space and scale match viewer.js.
function orbitalRenderer(surface, maps) {
  const gl = surface.getContext("webgl2", {alpha:false, antialias:true, depth:true});
  if (!gl) return null;
  const program = gl.createProgram();
  function compile(type, body) {
    const shader=gl.createShader(type);
    gl.shaderSource(shader,"#version 300 es\nprecision highp float;\n"+body);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  compile(gl.VERTEX_SHADER,`
    layout(location=0) in vec3 point;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec2 texcoord;
    layout(location=3) in float material;
    layout(location=4) in float groupId;
    uniform mat3 view, basis;
    uniform vec3 origin;
    uniform vec4 frame;
    uniform float size, explode;
    out vec3 n, local;
    out vec2 uv;
    flat out int mat, group;
    void main() {
      mat=int(material); group=int(groupId);
      uv=texcoord; local=point;
      if(mat==0) { gl_Position=vec4(point.xy,0.999,1.); return; }
      if(group==2) local.y+=sign(point.y)*explode*.24;
      if(group==3) local.z+=explode*.32;
      n=view*basis*normal;
      vec3 p=view*(origin + size*basis*local);
      gl_Position=vec4(p.xy*frame.xy+frame.zw,-p.z*.12,1.);
    }`);
  compile(gl.FRAGMENT_SHADER,`
    in vec3 n, local;
    in vec2 uv;
    flat in int mat, group;
    uniform mat3 view;
    uniform int part, selected, inspect;
    uniform bool picking, equator;
    uniform sampler2D dayMap, nightMap;
    out vec4 color;
    float hash(vec2 p){
      vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    void main(){
      if(picking) {
        color=vec4(float(part)/255.,float(group)/255.,0.,1.);return;
      }
      if(mat==0){
        vec2 p=gl_FragCoord.xy/14.;
        vec2 cell=floor(p);
        float v=hash(cell);
        vec2 center=vec2(hash(cell+13.),hash(cell+91.))*.8+.1;
        float star=smoothstep(.86,.995,v)*exp(-length(fract(p)-center)*32.);
        color=vec4(mix(vec3(.011,.021,.052),vec3(.036,.079,.144),uv.y)+vec3(.72,.84,1.)*star,1.);
        return;
      }
      vec3 N=normalize(n), L=view*normalize(vec3(-.82,.38,.48)), V=vec3(0,0,1);
      float sun=dot(N,L), facing=max(N.z,0.), edge=1.-facing;
      float light=max(sun,0.);
      vec3 H=normalize(L+V);
      float spec=max(dot(N,H),0.);
      if(mat==1){
        vec3 land=texture(dayMap,uv).rgb;
        vec3 cities=texture(nightMap,uv).rgb;
        float water=smoothstep(.07,.29,land.b-land.r);
        float daylight=smoothstep(-.11,.14,sun);
        vec3 day=mix(land,land*vec3(.48,.72,.98),water);
        day*=.33+.84*sqrt(light);
        day+=vec3(.96,.87,.71)*water*pow(spec,110.)*.56;
        vec3 night=vec3(.009,.023,.05)+land*.065+vec3(1.,.69,.34)*pow(cities.r,1.6)*1.72;
        vec3 earth=mix(night,day,daylight);
        earth+=vec3(.11,.34,.62)*pow(edge,2.2)*(.28+.72*daylight);
        earth+=vec3(.33,.58,.72)*pow(edge,10.)*(.35+.65*daylight);
        float line=abs(local.y)/max(fwidth(local.y),.00005);
        if(equator) earth=mix(earth,vec3(.65,.95,1.),(1.-smoothstep(.5,1.75,line))*.8);
        color=vec4(earth,1.);return;
      }
      if(mat==2) {
        // Back surface of a slightly larger sphere. The planet masks its center.
        float strength=smoothstep(0.,.35,abs(N.z))*(.18+.82*smoothstep(-.4,.4,sun));
        color=vec4(vec3(.12,.47,.99)*strength*.63,1.);return;
      }
      if(mat==3 || mat==4 || mat==5) {
        vec3 ink=mat==3?vec3(.34,.81,1.):mat==4?vec3(.26,1.,.67):vec3(1.,.48,.19);
        color=vec4(mix(ink,vec3(1.),part==selected?.35:0.),1.);return;
      }
      // Diwata-2 teaching illustration. Material cues and layout are schematic.
      vec3 base=vec3(.76,.82,.86);
      float metal=.48;
      if(mat==7) {
        float foil=hash(floor(uv*48.));
        base=vec3(.98,.61,.15)*(.75+.46*foil);
        metal=.7;
      }
      if(mat==8) {
        vec2 lines=abs(fract(uv*vec2(5.,8.))-.5);
        vec2 aa=max(fwidth(uv*vec2(5.,8.)),vec2(.01));
        vec2 gridXY=smoothstep(.45-aa*.32,.49+aa*.3,lines);
        float grid=max(gridXY.x,gridXY.y)*.73;
        base=mix(vec3(.045,.17,.50)+vec3(.04,.06,.10)*hash(floor(uv*vec2(5.,8.))),vec3(.66,.78,.88),grid);
        metal=.85;
      }
      if(mat==9) base=vec3(.10,.14,.21);
      if(mat==10) base=vec3(.13,.46,.64);
      vec3 lit=base*(.43+.64*light+.17*max(0.,dot(N,normalize(vec3(.7,.1,.6)))));
      lit+=vec3(.97,.93,.83)*metal*pow(spec,48.)+vec3(.16,.24,.34)*pow(edge,3.);
      if(inspect!=0 && group!=inspect) lit*=.44;
      if(group==inspect && inspect!=0) lit+=vec3(.16,.13,.02);
      if(selected==2) lit+=vec3(.25,.17,.05)*edge;
      color=vec4(lit,1.);
    }`);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const u={};
  for(const key of "view basis origin frame size explode part selected inspect picking equator dayMap nightMap".split(" "))u[key]=gl.getUniformLocation(program,key);
  maps.forEach((image,j)=>{
    gl.activeTexture(gl.TEXTURE0+j);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.uniform1i(j?u.nightMap:u.dayMap,j);
  });
  // Static triangle meshes live in a single buffer. Only transforms change on playback.
  const data=[], tau=2*Math.PI, I=[1,0,0,0,1,0,0,0,1], zero=[0,0,0];
  let group=0;
  function mesh(build){
    const start=data.length/10;build();
    return [start,data.length/10-start];
  }
  function patch(m,n,mat,fn){
    const at=(i,j)=>{const [p,normal]=fn(i/m,j/n);data.push(...p,...normal,i/m,j/n,mat,group);};
    for(let j=0;j<n;j++)for(let i=0;i<m;i++){
      at(i,j);at(i+1,j);at(i,j+1);at(i,j+1);at(i+1,j);at(i+1,j+1);
    }
  }
  const sky=mesh(()=>patch(1,1,0,(x,y)=>[[x*2-1,y*2-1,0],zero]));
  const sphere=mesh(()=>patch(144,72,1,(x,y)=>{
    const t=(x-.5)*tau-2.1, lat=(.5-y)*Math.PI;
    const p=[Math.cos(lat)*Math.sin(t),Math.sin(lat),Math.cos(lat)*Math.cos(t)];
    return [p,p];
  }));
  const rim=mesh(()=>patch(96,48,2,(x,y)=>{
    const v=(y-.5)*Math.PI;
    const p=[Math.cos(v)*Math.cos(x*tau),Math.sin(v),Math.cos(v)*Math.sin(x*tau)];
    return [p,p];
  }));
  const ring=mesh(()=>patch(240,8,3,(x,y)=>{
    const a=x*tau,b=y*tau,r=1+.0045*Math.cos(b);
    return [[r*Math.cos(a),r*Math.sin(a),.0045*Math.sin(b)],zero];
  }));
  function cylinder(z0,z1,r0,r1,mat,x=0,y=0){
    patch(32,1,mat,(v,t)=>{
      const a=v*tau, r=r0+(r1-r0)*t;
      return [[x+r*Math.cos(a),y+r*Math.sin(a),z0+(z1-z0)*t],[Math.cos(a)*(z1-z0),Math.sin(a)*(z1-z0),r0-r1]];
    });
  }
  const arrow=mat=>mesh(()=>{
    cylinder(0,.81,.021,.021,mat);cylinder(.81,1,.082,0,mat);cylinder(.81,.81,0,.082,mat);
  });
  const velocity=arrow(4), gravity=arrow(5);
  function box(x,y,z,w,h,d,mat) {
    const size=[w,h,d];
    for(let axis=0;axis<3;axis++)for(const side of [-1,1]){
      patch(1,1,mat,(a,b)=>{
        const i=(axis+1)%3,j=(axis+2)%3,p=[x,y,z],normal=[0,0,0];
        p[axis]+=side*size[axis]/2;normal[axis]=side;
        p[i]+=(a-.5)*size[i];p[j]+=(b-.5)*size[j];
        return [p,normal];
      });
    }
  }
  const ship=mesh(()=>{
    group=1;
    box(0,0,0,.20,.225,.19,7);
    for(const s of [-1,1]){
      box(0,0,.098*s,.222,.244,.015,6);
      box(.102*s,0,0,.012,.172,.136,9);
      for(let j=-3;j<=3;j++)box(.109*s,j*.021,0,.005,.008,.13,6);
      box(0,.18*s,0,.036,.128,.032,6);
      box(0,.13*s,0,.067,.035,.06,9);
      box(s*.082,.10,0,.012,.012,.25,6);
    }
    box(0,0,-.109,.20,.217,.006,8);
    group=2;
    for(const sign of [-1,1]){
      const y=sign*.282;
      box(0,y,0,.228,.236,.017,6);
      for(const face of [-1,1])box(0,y,face*.0095,.212,.218,.003,8);
      box(0,y,0,.007,.23,.023,6);
      box(0,sign*.168,0,.118,.013,.025,9);
    }
    // Symbolic optical payload, local +z points toward Earth during flight.
    group=3;
    for(const [x,y,r] of [[-.031,0,.064],[.068,.048,.027],[.068,-.043,.022]]){
      const z=.117+r*.8;
      cylinder(.103,z,r,r,9,x,y);
      cylinder(z,z,r,.84*r,6,x,y);
      cylinder(z,z+.002,.84*r,.73*r,9,x,y);
      cylinder(z+.002,z+.002,.73*r,0,10,x,y);
    }
  });
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
  let offset=0;
  for(const [idx,count] of [3,3,2,1,1].entries()){
    gl.enableVertexAttribArray(idx);gl.vertexAttribPointer(idx,count,gl.FLOAT,false,40,offset);offset+=count*4;
  }
  const parts=["","earth","satellite","path","velocity","gravity"];
  const scaled=(v,k)=>v.map(x=>x*k);
  function drawMesh(mesh,id,basis=I,origin=zero,size=1){
    gl.uniform1i(u.part,id);
    gl.uniformMatrix3fv(u.basis,false,basis);
    gl.uniform3fv(u.origin,origin);
    gl.uniform1f(u.size,size);
    gl.drawArrays(gl.TRIANGLES,...mesh);
  }
  // Show the bus, optics and arrays at an oblique angle in the inspection view.
  const pose=[.8,0,-.6, -.36,.8,-.48, .48,.6,.64];
  let last;
  function paint(picking){
    const {camera,orbit,selected,solo,detail,split}=last;
    const {yaw,pitch,zoom,dx,dy}=camera;
    const a=Math.cos(yaw),b=Math.sin(yaw),c=Math.cos(pitch),d=Math.sin(pitch);
    const w=surface.clientWidth,h=surface.clientHeight;
    const k=Math.min(w,h)*zoom/5.6, pixel=Math.min(2,devicePixelRatio,Math.sqrt(2100000/(w*h)));
    if(surface.width!==Math.round(w*pixel)||surface.height!==Math.round(h*pixel)){
      surface.width=Math.round(w*pixel);surface.height=Math.round(h*pixel);
    }
    gl.viewport(0,0,surface.width,surface.height);
    gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,1);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix3fv(u.view,false,[a,b*d,-b*c,0,c,d,b,-a*d,a*c]);
    gl.uniform4f(u.frame,2*k/w,2*k/h,2*dx/w,-2*dy/h);
    gl.uniform1i(u.picking,picking);
    gl.uniform1i(u.selected,parts.indexOf(selected));
    gl.uniform1i(u.equator,orbit.equator);
    gl.uniform1i(u.inspect,detail);
    gl.uniform1f(u.explode,split);
    if(!picking) drawMesh(sky,0);
    const {p,radial,tangent,normal,radius,earth,vectors}=orbit;
    const visible=id=>!solo||selected===id;
    if(visible("path")){
      drawMesh(ring,3,[1,0,0,0,normal[2],-normal[1],...normal],zero,solo?1.78:radius);
    }
    if(visible("earth")){
      const scale=solo?1.82:earth;
      drawMesh(sphere,1,I,zero,scale);
      if(!picking){
        gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);
        gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);
        drawMesh(rim,1,I,zero,scale*1.06);
        gl.disable(gl.CULL_FACE);gl.depthMask(true);gl.disable(gl.BLEND);
      }
    }
    if(visible("satellite")) drawMesh(ship,2,solo?pose:[...scaled(tangent,-1),...normal,...scaled(radial,-1)],solo?zero:p,solo?3.18:Math.min(1,(radius-earth)/.18));
    if(vectors && visible("velocity")) drawMesh(velocity,4,[...normal,...radial,...tangent],solo?scaled(tangent,-1.35):p,solo?2.7:.85);
    if(vectors && visible("gravity")) drawMesh(gravity,5,[...normal,...tangent,...scaled(radial,-1)],solo?scaled(radial,1.35):p,solo?2.7:.69);
  }
  // Part IDs need their own exact buffer. Antialiasing in the visible one blends 3 with 0 into 1 or 2.
  const idBuffer=gl.createFramebuffer();
  const idLayers=[[gl.COLOR_ATTACHMENT0,gl.RGBA8],[gl.DEPTH_ATTACHMENT,gl.DEPTH_COMPONENT24]].map(row=>[...row,gl.createRenderbuffer()]);
  function pick(x,y,touch){
    // Same depth test as the visible pass. Read only a small neighborhood on release.
    const ratio=surface.width/surface.clientWidth, r=Math.ceil((touch?14:6)*ratio);
    const px=Math.round(x*ratio),py=surface.height-1-Math.round(y*ratio);
    const l=Math.max(0,px-r),b=Math.max(0,py-r);
    const w=Math.min(surface.width-l,px+r+1-l),h=Math.min(surface.height-b,py+r+1-b);
    const pixels=new Uint8Array(w*h*4);
    gl.bindFramebuffer(gl.FRAMEBUFFER,idBuffer);
    for(const [slot,format,layer] of idLayers){
      gl.bindRenderbuffer(gl.RENDERBUFFER,layer);
      gl.renderbufferStorage(gl.RENDERBUFFER,format,surface.width,surface.height);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER,slot,gl.RENDERBUFFER,layer);
    }
    gl.enable(gl.SCISSOR_TEST);gl.scissor(l,b,w,h);gl.disable(gl.DITHER);
    paint(true);gl.readPixels(l,b,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    gl.enable(gl.DITHER);gl.disable(gl.SCISSOR_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    let nearest=r+1,result;
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const index=4*(j*w+i),id=pixels[index],dist=Math.hypot(l+i-px,b+j-py);
      if(parts[id] && dist<nearest){nearest=dist;result={id:parts[id],group:pixels[index+1]};}
    }
    return result;
  }
  return {draw(state){if(gl.isContextLost())return false;last=state;paint(false);return true;},pick};
}
