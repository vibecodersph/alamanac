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
    prompt: "A mango is tossed from ground level at 20 m/s and 30°. What is its initial vertical velocity?",
    options: ["10 m/s", "17.32 m/s", "20 m/s"],
    answer: 0,
    why: "The angle is measured from the horizontal. The vertical component is 20 sin 30° = 20 × 0.5 = 10 m/s upward."
  },
  {
    prompt: "In a simulation, a mango leaves a 5 m platform horizontally at 12 m/s. How far from the base does it land? Use g = 10 m/s² and ignore drag.",
    options: ["6 m", "10 m", "12 m"],
    answer: 2,
    why: "The initial vertical velocity is zero. From 5 = ½ × 10 × t², the fall takes 1 s. In that time the mango travels 12 m/s × 1 s = 12 m horizontally."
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
  const cone = (a,b,r,color,part) => ({...line(a,b,r,color,part),cone:true,outline:false});
  function arrow(shapes,p,direction,size,color,part) {
    const on = d => p.map((v,i)=>v+d*direction[i]);
    shapes.push(line(p,on(size-.16),.022,color,part),cone(on(size-.17),on(size+.02),.074,color,part));
  }
  registerLab("orbit",{
    intro:"Explore a circular orbit with an enlarged model inspired by Diwata-2, a Philippine Earth observation satellite. This is a simulation, not live tracking.",
    example:{label:"Try Diwata-2 · ≈600 km, 97.9°",values:{altitude:600,inclination:97.9}},
    challenge:"Try the Diwata-2 classroom example. Why is the orbit retrograde? Compare the period at 600 km and 35,800 km. Then vary only inclination. Which measurements stay fixed?",
    theory:"For a circular orbit, gravity provides the inward acceleration. Use r = R + h, measured from Earth’s center. With μ = GM, speed v = √(μ/r), period T = 2πr/v and acceleration a = μ/r². Tilting the plane preserves all three magnitudes in this spherical model.",
    assumptions:"Diwata-2 was built by UP Diliman and DOST-ASTI researchers with Tohoku and Hokkaido universities. The classroom preset pairs STAMINA4Space’s approximate 600 km with 97.9° reported at 590–600 km in the orbital shift study (p. 2). This ideal circle omits the precession needed for Sun synchronism. Component layout, pointing and separation are illustrative. Circular two-body motion with negligible satellite mass. Earth is a stationary sphere with mean radius 6,371.0084 km and μ = 398,600.435507 km³/s². No atmosphere, Earth rotation, oblateness or other bodies. The satellite is enlarged and the arrows show direction only. The Earth maps are historical illustrations. Sunlight, city lights, and the atmospheric rim are visual cues, with no modeled eclipses or real-time conditions. The satellite can pass behind Earth. Rotate the view to see it. The orbital radius is to scale. Playback runs at 600×.",
    sources:[["STAMINA4Space · Diwata-2 mission and 600 km orbit","https://stamina4space.philsa.gov.ph/diwata-2/index.html"],["PhilSA · Orbital shift study, p. 2 (97.9°)","https://philsa.gov.ph/wp-content/uploads/2022/02/Research-Paper-Conference-Proceeding_Assessing_the_Effects_of_Orbital_Shift_on_Diwata-2_Microsatellite_Operation_through_Simulations.pdf#page=2"],["PhilSA · Solar paddle deployment","https://philsa.gov.ph/news/7-years-in-space-diwata-2-deploys-its-solar-array-panels/"],["OpenStax · Satellite orbits and energy","https://openstax.org/books/university-physics-volume-1/pages/13-4-satellite-orbits-and-energy"],["NASA/JPL · Gravitational parameters","https://ssd.jpl.nasa.gov/astro_par.html"],["NASA/JPL · Planetary radii","https://ssd.jpl.nasa.gov/planets/phys_par.html"],["Earth imagery · NASA SVS / Greg Shirah","https://svs.gsfc.nasa.gov/3615/"],["Night lights · NASA SVS / Craig Mayhew and Robert Simmon","https://svs.gsfc.nasa.gov/2916/"]],
    questions:[
      {prompt:"At 400 km above Earth, which radius belongs in the circular speed formula?",options:["400 km","About 6,771 km","About 6,371 km"],answer:1,why:"Add the altitude to Earth’s mean radius. Gravity depends on distance from the center."},
      {prompt:"What happens to circular speed if the orbital radius doubles?",options:["It doubles","It halves","It becomes 1/√2 of its original value"],answer:2,why:"Since v = √(μ/r), doubling r divides the speed by √2."},
      {prompt:"At constant orbital speed, where does the acceleration point?",options:["Toward Earth’s center","Along the velocity","Nowhere because speed is constant"],answer:0,why:"The direction of velocity changes continuously. Gravity supplies the inward acceleration v²/r."}
    ],
    controls:[
      {key:"altitude",label:"Altitude",type:"range",min:200,max:36000,step:100,value:5200,unit:" km"},
      {key:"inclination",label:"Inclination",type:"range",min:0,max:180,step:.1,value:28,unit:"°"},
      {key:"vectors",label:"Show direction arrows",type:"checkbox",value:true}
    ],
    view:[-.09,.24,1.08],rate:600, loop:true,
    build(s,fraction=0){
      const R=6371.0084,mu=398600.435507,r=R+s.altitude,v=Math.sqrt(mu/r),period=2*Math.PI*r/v;
      const i=rad(s.inclination), theta=2*Math.PI*fraction-.68;
      const point=(t,k=2.16)=>[k*Math.cos(t),k*Math.sin(i)*Math.sin(t),-k*Math.cos(i)*Math.sin(t)];
      const normal=[0,Math.cos(i),Math.sin(i)];
      const p=point(theta), parts={
        earth:{name:"Earth",color:"#3a98eb",description:"Gravity points toward the center. The equator marks 0° latitude. The angle between the equatorial plane and the orbital plane defines inclination, with the direction of travel distinguishing prograde from retrograde."},
        satellite:{name:"Satellite",color:"#ffad3f",description:"At every point the satellite falls freely toward Earth, while its tangential velocity carries it around the planet. This illustration places the solar paddles perpendicular to the orbit plane. Diwata-2’s real attitude varies."},
        path:{name:"Orbit",color:"#63d9ef",description:"A circle can appear elliptical from an angle. Rotate the view to look straight down on its plane."}
      };
      const shapes=[{...dot([0,0,0],2.16*R/r,"#2479db","earth"),globe:true}];
      for(let j=0;j<144;j++) shapes.push(line(point(j*Math.PI/72),point((j+1)*Math.PI/72),.012,"#88daff","path"));
      shapes.push(dot(p,.134,"#ffac36","satellite"));
      for(const sign of [-1,1]) {
        const wing=t=>p.map((a,j)=>a+sign*t*normal[j]);
        shapes.push(line(p,wing(.34),.022,"#e0f4ff","satellite"),line(wing(.18),wing(.39),.069,"#90afff","satellite"));
      }
      if(s.vectors){
        parts.velocity={name:"Velocity",color:"#71edb3",description:"The green arrow is tangent to the circle and perpendicular to the radius. Its direction changes even though speed is constant."};
        parts.gravity={name:"Acceleration",color:"#ff976c",description:"The orange arrow points inward. Its length is schematic. The acceleration readout converts km/s² to m/s²."};
        arrow(shapes,p,point(theta+Math.PI/2,1),.85,"#71edb3","velocity");
        arrow(shapes,p,point(theta,-1),.69,"#ff976c","gravity");
      }
      const periodMin=period/60;
      const periodText=periodMin>=120?`${periodMin.toFixed(0)} min (${(period/3600).toFixed(2)} h)`:`${periodMin.toFixed(1)} min`;
      // Both renderers consume the same state, in an Earth-centered inertial frame.
      const orbit={p,radial:point(theta,1),tangent:point(theta+Math.PI/2,1),normal,
        radius:Math.hypot(...p),earth:shapes[0].r,vectors:s.vectors};
      return {parts,shapes,orbit,live:`Radius ${r.toFixed(1)} km  ·  Elapsed ${(fraction*100).toFixed(1)}% of one orbit  ·  Time compressed 600×`,duration:period,stats:[["Orbital speed",v.toFixed(3)+" km/s"],["Period",periodText],["Acceleration",(1000*mu/r**2).toFixed(3)+" m/s²"]]};
    }
  });

  registerLab("projectile",{
    intro:"Follow a mango through the air. Rotate the flight plane and compare horizontal motion with vertical free fall.",
    example:{label:"Try a horizontal mango toss",values:{speed:4,angle:0,height:1.5,g:9.81}},
    challenge:"Imagine a mango at a Philippine fruit stall. In the simulation it leaves a height of 1.5 m horizontally at 4 m/s. Predict its flight time using t = √(2h/g). Double the speed. What changes? Then switch to the heavier durian. What stays the same?",
    theory:"With elevation θ, the horizontal speed is v cos θ. Height is y = h + v sin θ · t − gt²/2. Use the nonnegative landing root T = (v sin θ + √((v sin θ)² + 2gh))/g. Range is v cos θ · T and peak height is h + (v sin θ)²/(2g). Heading rotates the horizontal direction without changing these results.",
    assumptions:"Point projectile with constant vertical gravity, flat ground and no drag or spin. Equal world units on all axes, viewed in orthographic projection. The grid rescales with flight size. Markers and the direction arrow are illustrative. The grass is decoration and shows no scale. Light shines straight down, so each shadow marks a horizontal position. Fruit masses are example values. In real air, drag would affect each fruit differently. The linked 2D graph opens with the same fruit, speed, elevation, height and gravity, without the heading.",
    sources:[["OpenStax · Projectile motion","https://openstax.org/books/university-physics-volume-1/pages/4-3-projectile-motion"],["OpenStax College Physics · Components and trajectories","https://openstax.org/books/college-physics/pages/3-4-projectile-motion"],["Idema · Mechanics and Relativity §6.1","https://phys.libretexts.org/Bookshelves/University_Physics/Mechanics_and_Relativity_(Idema)/06:_General_Planar_Motion/6.01:_Projectile_Motion"]],
    questions:projectileQuestions,
    controls:[
      {key:"speed",label:"Initial speed",type:"range",min:1,max:50,step:.5,value:25,unit:" m/s"},
      {key:"angle",label:"Elevation",type:"range",min:0,max:90,step:1,value:55,unit:"°"},
      {key:"height",label:"Initial height",type:"range",min:0,max:30,step:.5,value:0,unit:" m"},
      {key:"g",label:"Gravity",type:"range",min:1,max:25,step:.01,value:9.81,unit:" m/s²"},
      {key:"fruit",label:"Fruit",type:"select",options:[["mango","Mango, 0.3 kg"],["durian","Durian, 2 kg"]],value:"mango",keepTime:true},
      {key:"heading",label:"Heading",type:"range",min:-180,max:180,step:1,value:0,unit:"°",keepTime:true},
      {key:"components",label:"Displacement components",type:"checkbox",value:true,keepTime:true}
    ],
    view:[-.24,.36,1.08],rate:1,groundPhoto:"grass.webp",
    build(s,fraction=0){
      const f=trajectory(s.speed,s.angle,s.height,s.g),t=f.duration*fraction;
      const size=Math.max(f.distance,f.peak,.001), k=4.22/size,angle=rad(s.heading);
      const top=f.peak*k/2;
      const durian=s.fruit==="durian", name=durian?"Durian":"Mango", mass=durian?2:.3;
      const point=u=>[(f.x(u)-f.distance/2)*k*Math.cos(angle),f.y(u)*k-top,-(f.x(u)-f.distance/2)*k*Math.sin(angle)];
      const parts={
        ball:{name,color:durian?"#6f7d33":"#c68109",description:`The ${name.toLowerCase()} represents a point mass. Its velocity is tangent to its path. At the peak its vertical velocity is zero. Gravity still acts downward. With a mass of ${mass} kg, its weight is mg = ${(mass*s.g).toFixed(1)} N. The mass cancels in a = mg/m, so both fruits follow the same path.`},
        path:{name:"Trajectory",color:"#e76b2d",description:"The dots are equally spaced in time. Horizontal motion is uniform, so their shadows on the ground are evenly spaced. Vertical velocity changes by −g each second."},
        target:{name:"Landing point",color:"#156f64",description:"The green marker shows the first return to ground level at or after launch. Horizontal range is measured along the chosen heading."}
      };
      const shapes=[{type:"face",points:[[-2.5,-top,-2.5],[2.5,-top,-2.5],[2.5,-top,2.5],[-2.5,-top,2.5]],color:"#9db873",ground:true}];
      // No line runs under the default path, so its shadows stay visible.
      for(let j=0;j<10;j++){
        const u=(j-4.5)/1.8;
        for(const ends of [[[-2.5,-top,u],[2.5,-top,u]],[[u,-top,-2.5],[u,-top,2.5]]]) shapes.push({...line(...ends,.006,"#eef4da"),ground:true});
      }
      for(let j=1;j<48;j++){
        const u=f.duration*j/48;
        shapes.push(dot(point(u),.027,"#e76b2d","path"));
      }
      const p=point(t), vy=f.vy-s.g*t, speed=Math.hypot(f.vx,vy);
      if(s.components){
        const origin=point(0), corner=[p[0],origin[1],p[2]];
        parts.displacement={name:"Displacement",color:"#9050ba",description:"Purple joins the launch point to the current position. Blue is horizontal displacement along the heading. Green is the change in height, which can be negative."+(fraction===0?" Press Play or drag the time slider to see the displacement triangle grow.":"")};
        shapes.push(line(origin,corner,.021,"#176aca","displacement"), line(corner,p,.021,"#0b8a68","displacement"),line(origin,p,.017,"#9050ba","displacement"));
      }
      shapes.push(dot(point(f.duration),.099,"#156f64","target"));
      if(speed>1e-8 && fraction<1 && f.duration) arrow(shapes,p,[f.vx*Math.cos(angle)/speed,vy/speed,-f.vx*Math.sin(angle)/speed],.56,"#df5d26","ball");
      if(durian){
        const husk=[.15,.185,.15];
        shapes.push({...dot(p,.15,"#73823a","ball"),radii:husk},line([p[0],p[1]+.2,p[2]],[p[0],p[1]+.28,p[2]],.02,"#805327","ball"));
        // Golden-angle steps spread the thorns evenly.
        for(let j=0;j<90;j++){
          const up=1-(2*j+1)/90, flat=Math.sqrt(1-up*up), out=[flat*Math.cos(2.4*j),up,flat*Math.sin(2.4*j)];
          const on=size=>p.map((v,i)=>v+size*husk[i]*out[i]);
          shapes.push(cone(on(.92),on(1.27),.03,"#9aa850","ball"));
        }
      }else{
        shapes.push({...dot(p,.146,"#ffbd19","ball"),radii:[.122,.176,.112]});
        const stem=[p[0]+.02,p[1]+.158,p[2]];
        shapes.push(line(stem,[p[0]+.075,p[1]+.215,p[2]],.014,"#805327","ball"),
          {type:"ellipsoid",p:[p[0]-.052,p[1]+.183,p[2]],radii:[.095,.035,.04],color:"#428846",part:"ball"});
      }
      const fmt=n=>n>1e-9 && n<.01?n.toPrecision(2):n.toFixed(2);
      const impactNote=fraction===1 && f.duration?" (just before impact)":"";
      const live = `1. Resolve velocity · Horizontal ${fmt(f.vx)} m/s, vertical ${vy.toFixed(2)} m/s${impactNote}\n2. Locate the ${name.toLowerCase()} · Along heading ${fmt(f.x(t))} m, height ${fmt(f.y(t))} m\n3. Compare with launch · Δy = ${(f.y(t)-f.height).toFixed(2)} m, displacement magnitude ${fmt(Math.hypot(f.x(t),f.y(t)-f.height))} m`;
      return {parts,shapes,live,duration:f.duration, stats:[["Horizontal range",fmt(f.distance)+" m"],["Peak height",fmt(f.peak)+" m"],["Flight time",fmt(f.duration)+" s"]]};
    }
  });
}
