"use strict";
function trajectory(speed, angle, height, gravity) {
  const radians = angle * Math.PI / 180;
  const vx = angle === 90 ? 0 : speed * Math.cos(radians);
  const vy = speed * Math.sin(radians);
  const duration = (vy + Math.sqrt(vy ** 2 + 2 * gravity * height)) / gravity;
  return {
    duration, distance: vx * duration, peak: height + vy ** 2 / (2 * gravity),
    apex: vy / gravity, height, vx, vy,
    x: t => vx * t,
    y: t => Math.max(0, height + vy * t - gravity * t ** 2 / 2)
  };
}

const test = trajectory(20, 30, 15, 10);
console.assert(Math.abs(test.duration - 3) < 1e-10 && Math.abs(test.peak - 20) < 1e-10 &&
  Math.abs(test.distance - 30 * Math.sqrt(3)) < 1e-10 && test.y(3) < 1e-10, "Raised launch");
console.assert(trajectory(10, 90, 0, 10).distance === 0 && trajectory(10, 0, 0, 10).duration === 0, "Boundary angles");


const projectileQuestions = [
  {
    prompt: "At the highest point of a projectile’s path, which quantity is zero? Assume a 45° launch and no air resistance.",
    options: ["Horizontal velocity", "Vertical velocity", "Acceleration"],
    answer: 1,
    why: "The vertical velocity is zero for an instant as the projectile changes direction. Horizontal velocity stays constant, and gravity still accelerates the projectile downward."
  },
  {
    prompt: "A ball leaves the ground at 20 m/s and 30°. What is its initial vertical velocity?",
    options: ["10 m/s", "17.32 m/s", "20 m/s"],
    answer: 0,
    why: "The angle is measured from the horizontal. The vertical component is 20 sin 30° = 20 × 0.5 = 10 m/s upward."
  },
  {
    prompt: "A ball rolls horizontally off a 5 m ledge at 12 m/s. How far from the base does it land? Use g = 10 m/s² and ignore drag.",
    options: ["6 m", "10 m", "12 m"],
    answer: 2,
    why: "The initial vertical velocity is zero. From 5 = ½ × 10 × t², the fall takes 1 s. In that time the ball travels 12 m/s × 1 s = 12 m horizontally."
  },
  {
    prompt: "Two projectiles launch from level ground at the same speed, one at 30° and one at 60°. Without drag, which travels farther horizontally?",
    options: ["The 30° launch", "They travel the same distance", "The 60° launch"],
    answer: 1,
    why: "For equal launch and landing heights, R = v² sin(2θ) / g. Since sin 60° = sin 120°, both have the same range. The 60° launch stays in the air longer."
  }
];

// The precision graph reuses the equations and question bank without the 3D runtime.
if (typeof registerLab === "function") {
  const rad = deg => deg*Math.PI/180;
  const line = (a,b,r,color,part) => ({type:"rod",a,b,r,color,part});
  const dot = (p,r,color,part) => ({type:"sphere",p,r,color,part});
  function arrow(shapes,p,direction,size,color,part) {
    const tip = p.map((v,i)=>v+size*direction[i]);
    shapes.push(line(p,tip,.022,color,part));
    for(let j=0;j<7;j++) shapes.push(dot(tip.map((v,i)=>v-j*.02*direction[i]),.014+j*.01,color,part));
  }
  registerLab("orbit",{
    intro:"Fly a satellite around Earth. Change its altitude and tilt the orbital plane, then compare speed, period and acceleration.",
    challenge:"Compare an orbit at 400 km with one at 10,000 km. Which takes longer? Change only the inclination and see which measurements stay fixed.",
    theory:"For a circular orbit, gravity provides the inward acceleration. Use r = R + h, measured from Earth’s center. With μ = GM, speed v = √(μ/r), period T = 2πr/v and acceleration a = μ/r². Tilting the plane preserves all three magnitudes in this spherical model.",
    assumptions:"Circular two-body motion with negligible satellite mass. Earth is a stationary sphere with mean radius 6,371.0084 km and μ = 398,600.435507 km³/s². No atmosphere, Earth rotation, oblateness or other bodies. Satellite, arrows and coastlines are illustrative. The satellite can pass behind Earth. Rotate the view to see it. The orbital radius is to scale. Playback runs at 600×.",
    sources:[["OpenStax · Satellite orbits and energy","https://openstax.org/books/university-physics-volume-1/pages/13-4-satellite-orbits-and-energy"],["NASA/JPL · Gravitational parameters","https://ssd.jpl.nasa.gov/astro_par.html"],["NASA/JPL · Planetary radii","https://ssd.jpl.nasa.gov/planets/phys_par.html"]],
    questions:[
      {prompt:"At 400 km above Earth, which radius belongs in the circular speed formula?",options:["400 km","About 6,771 km","About 6,371 km"],answer:1,why:"Add the altitude to Earth’s mean radius. Gravity depends on distance from the center."},
      {prompt:"What happens to circular speed if the orbital radius doubles?",options:["It doubles","It halves","It becomes 1/√2 of its original value"],answer:2,why:"Since v = √(μ/r), doubling r divides the speed by √2."},
      {prompt:"At constant orbital speed, where does the acceleration point?",options:["Toward Earth’s center","Along the velocity","Nowhere because speed is constant"],answer:0,why:"The direction of velocity changes continuously. Gravity supplies the inward acceleration v²/r."}
    ],
    controls:[
      {key:"altitude",label:"Altitude",type:"range",min:200,max:36000,step:100,value:5200,unit:" km"},
      {key:"inclination",label:"Inclination",type:"range",min:0,max:180,step:1,value:28,unit:"°"},
      {key:"vectors",label:"Show direction arrows",type:"checkbox",value:true}
    ],
    view:[.34,.36],rate:600, loop:true,
    build(s,fraction=0){
      const R=6371.0084,mu=398600.435507,r=R+s.altitude,v=Math.sqrt(mu/r),period=2*Math.PI*r/v;
      const i=rad(s.inclination), theta=2*Math.PI*fraction-.68;
      const point=(t,k=2.16)=>[k*Math.cos(t),k*Math.sin(i)*Math.sin(t),-k*Math.cos(i)*Math.sin(t)];
      const p=point(theta), parts={
        earth:{name:"Earth",color:"#3a98eb",description:"Gravity points toward the center. The equator is the middle latitude line. The pole is the reference axis for orbital inclination."},
        satellite:{name:"Satellite",color:"#ffad3f",description:"At every point the satellite falls freely toward Earth, while its tangential velocity carries it around the planet."},
        path:{name:"Orbit",color:"#63d9ef",description:"A circle can appear elliptical from an angle. Rotate the view to look straight down on its plane."}
      };
      const shapes=[{...dot([0,0,0],2.16*R/r,"#2479db","earth"),globe:true}];
      for(let j=0;j<144;j++) shapes.push(line(point(j*Math.PI/72),point((j+1)*Math.PI/72),.012,"#88daff","path"));
      shapes.push(dot(p,.134,"#ffac36","satellite"));
      for(const sign of [-1,1]) {
        const wing=t=>p.map((a,j)=>a+sign*t*point(theta+Math.PI/2,1)[j]);
        shapes.push(line(p,wing(.34),.022,"#e0f4ff","satellite"),line(wing(.18),wing(.39),.069,"#90afff","satellite"));
      }
      if(s.vectors){
        parts.velocity={name:"Velocity",color:"#71edb3",description:"The green arrow is tangent to the circle and perpendicular to the radius. Its direction changes even though speed is constant."};
        parts.gravity={name:"Acceleration",color:"#ff976c",description:"The orange arrow points inward. Its length is schematic. The acceleration readout converts km/s² to m/s²."};
        arrow(shapes,p,point(theta+Math.PI/2,1),.85,"#71edb3","velocity");
        arrow(shapes,p,point(theta,-1),.69,"#ff976c","gravity");
      }
      return {parts,shapes,live:`Radius ${r.toFixed(1)} km  ·  Elapsed ${(fraction*100).toFixed(1)}% of one orbit  ·  Time compressed 600×`,duration:period,stats:[["Orbital speed",v.toFixed(3)+" km/s"],["Period",(period/60).toFixed(1)+" min"],["Acceleration",(1000*mu/r**2).toFixed(3)+" m/s²"]]};
    }
  });

  registerLab("projectile",{
    intro:"Launch a ball above a level surface. Rotate the flight plane, change the launch conditions and follow the ball through its arc.",
    challenge:"Set height to zero. Compare 30° and 60° launches at the same speed. Now raise the starting height. Does the symmetry survive?",
    theory:"With elevation θ, the horizontal speed is v cos θ. Height is y = h + v sin θ · t − gt²/2. Use the nonnegative landing root T = (v sin θ + √((v sin θ)² + 2gh))/g. Range is v cos θ · T and peak height is h + (v sin θ)²/(2g). Heading rotates the horizontal direction without changing these results.",
    assumptions:"Point projectile with constant vertical gravity, flat ground and no drag or spin. Equal world units on all axes, viewed in orthographic projection. The grid rescales with flight size. Markers and the direction arrow are illustrative. The linked 2D graph has its own launch settings.",
    sources:[["OpenStax · Projectile motion","https://openstax.org/books/university-physics-volume-1/pages/4-3-projectile-motion"],["OpenStax College Physics · Components and trajectories","https://openstax.org/books/college-physics/pages/3-4-projectile-motion"],["Idema · Mechanics and Relativity §6.1","https://phys.libretexts.org/Bookshelves/University_Physics/Mechanics_and_Relativity_(Idema)/06:_General_Planar_Motion/6.01:_Projectile_Motion"]],
    questions:projectileQuestions,
    controls:[
      {key:"speed",label:"Initial speed",type:"range",min:1,max:50,step:.5,value:25,unit:" m/s"},
      {key:"angle",label:"Elevation",type:"range",min:0,max:90,step:1,value:55,unit:"°"},
      {key:"height",label:"Initial height",type:"range",min:0,max:30,step:.5,value:0,unit:" m"},
      {key:"g",label:"Gravity",type:"range",min:1,max:25,step:.01,value:9.81,unit:" m/s²"},
      {key:"heading",label:"Heading",type:"range",min:-180,max:180,step:1,value:0,unit:"°"},
      {key:"components",label:"Displacement components",type:"checkbox",value:true}
    ],
    view:[-.24,.27,1.08],rate:1,
    build(s,fraction=0){
      const f=trajectory(s.speed,s.angle,s.height,s.g),t=f.duration*fraction;
      const size=Math.max(f.distance,f.peak,.001), k=4.22/size,angle=rad(s.heading);
      const top=f.peak*k/2;
      const point=u=>[(f.x(u)-f.distance/2)*k*Math.cos(angle),f.y(u)*k-top,-(f.x(u)-f.distance/2)*k*Math.sin(angle)];
      const parts={
        ball:{name:"Projectile",color:"#f56328",description:"The ball’s velocity is tangent to its path. At the peak its vertical velocity is zero. Gravity still acts downward."},
        path:{name:"Trajectory",color:"#e76b2d",description:"The dots are equally spaced in time. Horizontal motion is uniform. Vertical velocity changes by −g each second."},
        target:{name:"Landing point",color:"#156f64",description:"The green marker shows the first return to ground level at or after launch. Horizontal range is measured along the chosen heading."}
      };
      const shapes=[];
      for(let j=-5;j<=5;j++){
        const u=j*.5;
        shapes.push(line([-2.5,-top,u],[2.5,-top,u],.006,"#a4beba"),line([u,-top,-2.5],[u,-top,2.5],.006,"#a4beba"));
      }
      for(let j=1;j<48;j++){
        const u=f.duration*j/48;
        shapes.push(dot(point(u),.027,"#e76b2d","path"));
      }
      const p=point(t), vy=f.vy-s.g*t, speed=Math.hypot(f.vx,vy);
      if(s.components){
        const origin=point(0), corner=[p[0],origin[1],p[2]];
        parts.displacement={name:"Displacement",color:"#9050ba",description:"Purple joins the launch point to the current position. Blue is horizontal displacement along the heading. Green is the change in height, which can be negative."};
        shapes.push(line(origin,corner,.021,"#176aca","displacement"), line(corner,p,.021,"#0b8a68","displacement"),line(origin,p,.017,"#9050ba","displacement"));
      }
      shapes.push(dot(point(f.duration),.099,"#156f64","target"));
      if(speed>1e-8 && fraction<1 && f.duration) arrow(shapes,p,[f.vx*Math.cos(angle)/speed,vy/speed,-f.vx*Math.sin(angle)/speed],.56,"#df5d26","ball");
      shapes.push(dot(p,.146,"#ff6726","ball"));
      const fmt=n=>n>1e-9 && n<.01?n.toPrecision(2):n.toFixed(2);
      const live = `1. Resolve velocity · Horizontal ${fmt(f.vx)} m/s, vertical ${vy.toFixed(2)} m/s\n2. Locate the ball · Along heading ${fmt(f.x(t))} m, height ${fmt(f.y(t))} m\n3. Compare with launch · Δy = ${(f.y(t)-f.height).toFixed(2)} m, displacement magnitude ${fmt(Math.hypot(f.x(t),f.y(t)-f.height))} m`;
      return {parts,shapes,live,duration:f.duration, stats:[["Horizontal range",fmt(f.distance)+" m"],["Peak height",fmt(f.peak)+" m"],["Flight time",fmt(f.duration)+" s"]]};
    }
  });
}
