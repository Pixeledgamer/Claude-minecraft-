function hurt(n,hit){
  if(creative)return;
  if(hit)n*=[0,.5,1,1.5][difficulty];if(!n)return;sfx('hurt');
  if(hit)n*=1-.04*defence();
  hp-=n;regen=0;
  if(hp<=0){xp=0;hp=food=20;clock=20;const kept=mobs.filter(m=>m.keep);for(const m of kept)mobs.splice(mobs.indexOf(m),1);clearMobs();
    for(const m of kept){scene.add(m.mesh);mobs.push(m)}spawn();
    panel('You died. Your items are safe, but your experience is lost.')}
}
function clearMobs(){stopFishing();for(const a of shots.splice(0))scene.remove(a.mesh);for(const a of arrows.splice(0))scene.remove(a.mesh);for(const m of mobs)scene.remove(m.mesh);mobs.length=0}
// Each box is [width,height,depth, x,y,z, colour]; y is height above the feet, the face is at -z
const legs=(c,x,z,h)=>[[-x,-z],[x,-z],[-x,z],[x,z]].map(([a,b])=>[.16,h,.16,a,h/2,b,c]);
const eyes=(c,y,z,x=.1)=>[[.07,.07,.02,-x,y,z,c],[.07,.07,.02,x,y,z,c]];
const person=(skin,shirt,pants)=>[[.2,.7,.2,-.13,.35,0,pants],[.2,.7,.2,.13,.35,0,pants],[.5,.6,.26,0,1,0,shirt],[.44,.4,.4,0,1.5,0,skin],
  [.12,.12,.5,-.33,1.2,-.2,skin],[.12,.12,.5,.33,1.2,-.2,skin],...eyes(0x111111,1.55,-.21)];
const KINDS={
  pig:{hp:4,speed:1,meat:2,boxes:[...legs(0xd98a94,.2,.3,.3),[.6,.45,.85,0,.52,0,0xf0a0aa],[.45,.42,.3,0,.72,-.52,0xf0a0aa],[.22,.14,.08,0,.65,-.7,0xd07080],...eyes(0x111111,.8,-.68,.14)]},
  cow:{hp:6,speed:.9,meat:3,boxes:[...legs(0x4a3020,.24,.36,.55),[.7,.6,1.05,0,.85,0,0x6b4630],[.5,.3,.4,0,1,.1,0xeeeeee],[.45,.45,.35,0,1.15,-.65,0x6b4630],...eyes(0x111111,1.25,-.83,.14)]},
  sheep:{hp:4,speed:.9,meat:2,boxes:[...legs(0xc9b29a,.2,.3,.4),[.75,.65,.95,0,.72,0,0xf4f4ee],[.36,.36,.3,0,1,-.55,0xc9b29a],...eyes(0x111111,1.05,-.71)]},
  chicken:{hp:2,speed:1.1,meat:1,boxes:[[.06,.25,.06,-.09,.12,0,0xe8a020],[.06,.25,.06,.09,.12,0,0xe8a020],[.32,.3,.4,0,.4,0,0xffffff],[.22,.28,.2,0,.68,-.2,0xffffff],[.12,.07,.14,0,.66,-.36,0xe8a020],...eyes(0x111111,.74,-.31,.06)]},
  zombie:{hostile:true,hp:5,speed:1.5,dmg:3,boxes:person(0x6a9a5a,0x6b4a7a,0x3a3a4a)},
  skeleton:{hostile:true,hp:4,speed:1.4,dmg:2,range:12,boxes:person(0xd8d8cc,0xa8a89c,0x8a8a80)},
  spider:{hostile:true,hp:4,speed:2.8,dmg:2,boxes:[...legs(0x201818,.5,.3,.3),[.7,.35,.7,0,.42,.15,0x35282a],[.45,.3,.35,0,.42,-.35,0x201818],...eyes(0xff2020,.48,-.54)]},
  slime:{hostile:true,hp:3,speed:1.4,dmg:2,hop:6,boxes:[[.8,.7,.8,0,.35,0,0x5fd068],...eyes(0x114411,.45,-.41,.18)]},
  shade:{hostile:true,hp:3,speed:1.8,dmg:3,boxes:[[.6,1.7,.6,0,.85,0,0x5b2a6e],...eyes(0xffe45c,1.4,-.31,.14)]}};
const add3=(n,...b)=>KINDS[n].boxes.push(...b);
add3('pig',[.12,.12,.05,-.16,.97,-.55,0xd07080],[.12,.12,.05,.16,.97,-.55,0xd07080],[.05,.05,.02,-.05,.65,-.75,0x5a2030],[.05,.05,.02,.05,.65,-.75,0x5a2030],[.08,.08,.14,0,.65,.48,0xd07080]);
add3('cow',[.08,.16,.08,-.24,1.44,-.65,0xe8e0c8],[.08,.16,.08,.24,1.44,-.65,0xe8e0c8],[.3,.18,.1,0,1.02,-.85,0xd8a898],[.3,.14,.3,0,.5,.25,0xe8a0a0],[.07,.55,.07,0,.85,.57,0x4a3020]);
add3('sheep',[.42,.16,.34,0,1.22,-.52,0xf4f4ee],[.14,.08,.08,-.24,1.04,-.55,0xc9b29a],[.14,.08,.08,.24,1.04,-.55,0xc9b29a],[.16,.16,.1,0,.82,.52,0xf4f4ee]);
add3('chicken',[.06,.1,.14,0,.87,-.2,0xd82020],[.06,.1,.05,0,.57,-.33,0xd82020],[.05,.2,.3,-.19,.42,0,0xe6e6e6],[.05,.2,.3,.19,.42,0,0xe6e6e6],[.2,.2,.08,0,.55,.23,0xffffff]);
add3('zombie',[.16,.05,.02,0,1.4,-.21,0x23351f]);
add3('skeleton',[.4,.05,.02,0,1.15,-.14,0x44443c],[.4,.05,.02,0,1,-.14,0x44443c],[.4,.05,.02,0,.85,-.14,0x44443c],[.2,.05,.02,0,1.38,-.21,0x333330]);
add3('spider',[.05,.12,.05,-.09,.3,-.55,0xd8d0c0],[.05,.12,.05,.09,.3,-.55,0xd8d0c0]);
const geos={},mats={},arrows=[];
// A 16x16 skin per colour: speckled fur with soft shading towards the bottom
function skin(c){
  const cv=document.createElement('canvas');cv.width=cv.height=16;const g=cv.getContext('2d'),r=rng(c||1);
  for(let x=0;x<16;x++)for(let y=0;y<16;y++){
    const f=(.82+r()*.3)*(1.08-y*.012)*(r()<.08?.78:1);
    g.fillStyle='rgb('+[c>>16,c>>8&255,c&255].map(n=>Math.min(255,n*f|0))+')';g.fillRect(x,y,1,1);
  }
  const t=new THREE.CanvasTexture(cv);t.magFilter=t.minFilter=THREE.NearestFilter;return t;
}
function box(w,h,d,c){
  const g=geos[[w,h,d]]||(geos[[w,h,d]]=new THREE.BoxGeometry(w,h,d));
  return new THREE.Mesh(g,mats[c]||(mats[c]=new THREE.MeshBasicMaterial({map:skin(c)})));
}
function addMob(hostile){
  const x=p.x+Math.random()*40-20,z=p.z+Math.random()*40-20,y=surface(Math.floor(x),Math.floor(z));
  if(Math.hypot(x-p.x,z-p.z)<10||y>=H-1||liquid(get(Math.floor(x),y-1,Math.floor(z)))||hits(x,y,z))return;
  const names=Object.keys(KINDS).filter(n=>!!KINDS[n].hostile===hostile),k=KINDS[names[Math.random()*names.length|0]],mesh=new THREE.Group(),parts=[];
  for(const [w,h,d,bx,by,bz,c] of k.boxes){const b=box(w,h,d,c);b.position.set(bx,by,bz);mesh.add(b);parts.push(b)}
  scene.add(mesh);mobs.push({k,x,y,z,vy:0,hp:k.hp,cool:1,turn:0,dir:0,flee:0,walk:0,shake:0,parts,mesh});
}
const removeMob=i=>{scene.remove(mobs[i].mesh);mobs.splice(i,1)};
// Tapping Break while looking at a Shade hits it
function strike(){
  const d=new THREE.Vector3(0,0,-1).applyEuler(cam.rotation),block=aim();
  for(let t=0;t<4;t+=.1){
    const v=cam.position.clone().addScaledVector(d,t);
    if(block&&solid(get(Math.floor(v.x),Math.floor(v.y),Math.floor(v.z))))return;
    const i=mobs.findIndex(m=>Math.abs(v.x-m.x)<.4&&Math.abs(v.z-m.z)<.4&&v.y>m.y&&v.y<m.y+1.8);
    if(i>=0){const m=mobs[i];m.x-=Math.sin(p.yaw)*.6*!hits(m.x-Math.sin(p.yaw)*.6,m.y,m.z);m.hp-=1+POWER[tier('sword')]+(tier('axe')?1:0);wearTool();m.flee=4;m.shake=.35;sfx('hit');if(m.vy==0)m.vy=5;if(m.hp<=0){xp+=5;sfx('xp');if(m.k.meat&&!(m.young>0)){add(26,m.k.meat);changed()}removeMob(i)}return}
  }
}
const disc=c=>{const m=new THREE.Mesh(new THREE.BoxGeometry(3,3,3),new THREE.MeshBasicMaterial({color:c,depthWrite:false,depthTest:false}));m.renderOrder=-1;scene.add(m);return m};
let sunDisc,moonDisc;const dusk=new THREE.Color(0xf08a4b);
const sky=new THREE.Color(),dayCol=new THREE.Color(0x8fc7f2),nightCol=new THREE.Color(0x0b1026);
// One full day lasts 4 minutes
// Liquids: water runs 7 blocks and lava 3; cut off from the source, they drain away
let flowTime=0,flowStep=0;
function flow(dt){
  if((flowTime+=dt)<.25)return;flowTime=0;flowStep++;
  const now=[...wake].slice(0,300),dirty=new Set();
  const put=(x,y,z,v,level)=>{set(x,y,z,v);if(level)flows[x+','+y+','+z]=level;
    for(const [a,,c] of AROUND)dirty.add(((x+a)>>4)+','+((z+c)>>4))};
  for(const k of now){
    wake.delete(k);const [x,y,z]=k.split(',').map(Number),v=get(x,y,z);
    if(!liquid(v))continue;
    if(v==16&&flowStep%4){wake.add(k);continue}
    const level=flows[k]||0;
    if(v==16&&AROUND.some(([a,b,c])=>b>=0&&get(x+a,y+b,z+c)==15)){put(x,y,z,N(level?'Cobblestone':'Obsidian'));continue}
    if(level){
      const fed=get(x,y+1,z)==v?1:Math.min(99,...AROUND.filter(([a,b,c])=>!b&&(a||c)&&get(x+a,y,z+c)==v).map(([a,,c])=>(flows[(x+a)+','+y+','+(z+c)]||0)+1));
      if(fed>(v==15?7:3)){put(x,y,z,0);continue}
      if(fed!=level){put(x,y,z,v,fed);continue}
    }
    const open=(a,b,c)=>{const n=get(a,b,c);return !n||(SHAPE[n]&&SHAPE[n].kind=='plant')};
    if(y>1&&open(x,y-1,z)){put(x,y-1,z,v,1);continue}
    if(get(x,y-1,z)==v&&flows[x+','+(y-1)+','+z])continue;
    if(level<(v==15?7:3))for(const [a,b,c] of AROUND)if(!b&&(a||c)&&open(x+a,y,z+c))put(x+a,y,z+c,v,level+1);
  }
  for(const [k,only] of touched)for(const n of only)queue.add(k+','+n);for(const dk of dirtyLight)queue.add(dk);touched.clear();dirtyLight.clear();
}
// Rain, thunderstorms, freezing water and snow layers in cold places; disabled outside Overworld
let hudTime=0,storm=false,thunder=false,stormTime=120,flashTimer=0,freezeTimer=0,thunderTimer=12,fireTimer=0,drops;
function coldAt(x,z){
  const here=biomes&&land(x,z).b;
  if(here&&/Desert|Badlands|Savanna|Jungle|Warm ocean/.test(here))return 1;
  if(here&&/Snowy|Frozen|Grove|Ice spikes/.test(here))return -.35;
  return here?warm(x/90,z/90):warm(x/40,z/40);
}
function freezeAndSnow(cx,cz){
  const ice=N('Ice'),layer=N('Snow Layer');
  const x=cx+(Math.random()*24|0)-12,z=cz+(Math.random()*24|0)-12;
  if(coldAt(x,z)>=-.15)return false;
  const y=surface(x,z);
  if(y<=1||y>=H-2||!openSky(x,y+1,z))return false;
  const top=get(x,y-1,z);
  if(top===15&&ice>0){set(x,y-1,z,ice);buildAll();return true}
  if(layer>0&&full(top)&&get(x,y,z)===0&&top!==ice&&names[top]!=='Packed Ice'&&names[top]!=='Blue Ice'){set(x,y,z,layer);buildAll();return true}
  return false;
}
function fireTick(dt){
  if((fireTimer+=dt)<2)return;fireTimer=0;
  const fireId=N('Fire');if(fireId<=0)return;
  const keys=Object.keys(edits).filter(k=>edits[k]===fireId).slice(0,24);
  let dirty=false;
  for(const k of keys){
    const [x,y,z]=k.split(',').map(Number);
    // Rain or touching water extinguishes fire
    if(AROUND.some(([a,b,c])=>get(x+a,y+b,z+c)===15)||((typeof dim==='undefined'||dim==='overworld')&&storm&&coldAt(x,z)>=-.15&&openSky(x,y+1,z))){
      set(x,y,z,0);dirty=true;continue;
    }
    const below=get(x,y-1,z);
    // Slowly spread to nearby flammable blocks
    if(Math.random()<.28){
      const [dx,dy,dz]=AROUND[1+(Math.random()*6|0)];
      const nx=x+dx,ny=y+dy,nz=z+dz;
      if(isFlammable(get(nx,ny,nz))){
        set(nx,ny,nz,fireId);dirty=true;
      }
    }
    // Burn out unless on Netherrack/Soul Sand/Soul Soil
    if(!burnsForever(below)&&Math.random()<.12){
      if(isFlammable(below))set(x,y-1,z,0);
      set(x,y,z,0);dirty=true;
    }
  }
  if(dirty)buildAll();
}
function weather(dt){
  const inOther=typeof dim!=='undefined'&&dim!=='overworld';
  if((stormTime-=dt)<0){storm=!storm;thunder=storm&&Math.random()<.45;stormTime=storm?60+Math.random()*60:180+Math.random()*240}
  if(!drops){const a=new Float32Array(1800).map((_,i)=>Math.random()*(i%3==1?16:24)-(i%3==1?4:12));
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(a,3));
    drops=new THREE.Points(g,new THREE.PointsMaterial({size:.08,transparent:true,opacity:.8}));drops.frustumCulled=false;scene.add(drops)}
  if(inOther){drops.visible=false;flashTimer=0;return}
  const t=coldAt(p.x,p.z),snow=t<-.15;
  // Lightning flash & thunderclap during thunderstorms
  if(storm&&thunder&&t<=.15){
    if((thunderTimer-=dt)<0){
      thunderTimer=10+Math.random()*16;flashTimer=.22;sfx('thunder');
      // Occasional strike lights a fire on open wood/grass (unless prevented by a Lightning Rod nearby)
      const sx=Math.floor(p.x)+(Math.random()*24|0)-12,sz=Math.floor(p.z)+(Math.random()*24|0)-12,sy=surface(sx,sz),fireId=N('Fire');
      if(fireId>0&&sy>1&&sy<H-2&&openSky(sx,sy,sz)&&!AROUND.some(([a,b,c])=>/Lightning Rod/.test(names[get(sx+a,sy+b,sz+c)]||''))&&isFlammable(get(sx,sy-1,sz))){
        set(sx,sy,sz,fireId);buildAll();
      }
    }
  }
  if(flashTimer>0)flashTimer=Math.max(0,flashTimer-dt);
  // Gradual freezing of water into Ice and Snow Layer accumulation during cold snowstorms
  if(storm&&snow&&(freezeTimer+=dt)>3.5){freezeTimer=0;freezeAndSnow(Math.floor(p.x),Math.floor(p.z))}
  drops.visible=storm&&t<=.15&&openSky(Math.floor(p.x),Math.floor(p.y+2),Math.floor(p.z));
  if(!drops.visible)return;
  drops.material.color.set(snow?0xffffff:(thunder?0x9cb8f0:0x7fa8e0));drops.position.set(p.x,p.y,p.z);
  const a=drops.geometry.attributes.position;
  for(let i=1;i<1800;i+=3){a.array[i]-=dt*(snow?2:thunder?18:14);if(a.array[i]<-4)a.array[i]+=16}
  a.needsUpdate=true;
}
function world_tick(dt){
  if(!difficulty){for(let i=mobs.length-1;i>=0;i--)if(mobs[i].k.hostile)removeMob(i);food=20}
  if((hudTime+=dt)>1){hudTime=0;showHp()}
  redrawNext();survival(dt);flow(dt);weather(dt);fireTick(dt);breed(dt);fishing(dt);
  clock+=dt;
  const inNether=typeof dim!=='undefined'&&dim==='nether',inEnd=typeof dim!=='undefined'&&dim==='end';
  const light=inNether?.72:inEnd?.78:Math.max(.25,Math.min(1,.5+.8*Math.sin(clock/240*Math.PI*2)));
  night=(inNether||inEnd)?false:light<.45;
  if(inNether){
    const nb=typeof netherBiome==='function'?netherBiome(Math.floor(p.x),Math.floor(p.z)):'Nether Wastes';
    const nCol={'Nether Wastes':0x3a120d,'Crimson Forest':0x4c0f12,'Warped Forest':0x143538,'Soul Sand Valley':0x1a2b36,'Basalt Deltas':0x3a363c}[nb]||0x3a120d;
    sky.setHex(nCol);
    scene.fog.color.setHex(nCol);scene.fog.near=6;scene.fog.far=48;
  }else if(inEnd){
    sky.setHex(0x0b0714);
    scene.fog.color.setHex(0x0b0714);scene.fog.near=10;scene.fog.far=72;
  }else{
    sky.copy(nightCol).lerp(dayCol,(light-.25)/.75);
    const glow=Math.max(0,1-Math.abs(light-.55)/.3);
    if(fancy)sky.lerp(dusk,glow*.6);
    U.uDusk.value=glow;
  }
  U.uTime.value=(U.uTime.value+dt)%600;
  if(!sunDisc){sunDisc=disc(0xfff2a8);moonDisc=disc(0xdde4ff)}
  sunDisc.visible=!inNether&&!inEnd&&fancy&&!night;moonDisc.visible=!inNether&&!inEnd&&fancy&&night;
  if(flashTimer>0)sky.setHex(0xdfe8ff);
  for(const o of [sunDisc,moonDisc])o.position.set(cam.position.x+SUN[0]*45,cam.position.y+SUN[1]*45,cam.position.z+SUN[2]*45);scene.background=sky;
  mat.color.setScalar(light);wet.color.setScalar(light);pane.color.setScalar(light);for(const c in mats)mats[c].color.setScalar(Math.max(.4,light));
  const count=h=>mobs.filter(m=>!!m.k.hostile===h).length;
  if(!night){for(let i=mobs.length-1;i>=0;i--)if(mobs[i].k.hostile)removeMob(i)}
  else if(!creative&&count(true)<5&&Math.random()<dt*.5)addMob(true);
  if(count(false)<6&&Math.random()<dt)addMob(false);
  for(let i=arrows.length-1;i>=0;i--){const a=arrows[i];a.x+=a.vx*dt;a.y+=a.vy*dt;a.z+=a.vz*dt;a.life-=dt;a.mesh.position.set(a.x,a.y,a.z);
    const hit=Math.hypot(a.x-p.x,a.z-p.z)<.4&&a.y>p.y&&a.y<p.y+1.8;if(hit)hurt(2,true);
    if((hit||a.life<0||solid(get(Math.floor(a.x),Math.floor(a.y),Math.floor(a.z))))&&arrows[i]===a){scene.remove(a.mesh);arrows.splice(i,1)}}
  for(let i=mobs.length-1;i>=0;i--)if(!mobs[i].keep&&Math.hypot(mobs[i].x-p.x,mobs[i].z-p.z)>35){scene.remove(mobs[i].mesh);mobs.splice(i,1)}
  for(const m of mobs){
    const far=Math.hypot(m.x-p.x,m.z-p.z)>35;m.mesh.visible=!far;if(far)continue;
    const k=m.k,px=p.x-m.x,pz=p.z-m.z,d=Math.hypot(px,pz)||1;let dx=px/d,dz=pz/d,step=k.speed*dt,blocked=false;
    m.flee-=dt;
    if(m.flee>0){dx=-dx;dz=-dz;step*=2.2}
    else if(!k.hostile){
      m.turn-=dt;
      if(m.turn<0){m.turn=2+Math.random()*4;m.dir=Math.random()<.5?null:Math.random()*7}
      if(m.dir===null)step=0;else{dx=Math.sin(m.dir);dz=Math.cos(m.dir)}
    }else if(d<=(k.range?6:.8))step=0;
    if(step){
      const nx=m.x+dx*step,nz=m.z+dz*step;
      if(!hits(nx,m.y,m.z))m.x=nx;else blocked=true;
      if(!hits(m.x,m.y,nz))m.z=nz;else blocked=true;
    }
    if(k.hop&&step&&m.vy==0)m.vy=k.hop;
    if(blocked&&m.vy==0)m.vy=8;
    m.vy-=24*dt;
    if(!hits(m.x,m.y+m.vy*dt,m.z))m.y+=m.vy*dt;else m.vy=0;
    m.cool-=dt;
    m.mesh.position.set(m.x,m.y,m.z);m.mesh.rotation.y=Math.atan2(-dx,-dz);
    animate(m,dt,step);
    if(m.flee>0){}else if(k.range&&d<k.range&&m.cool<=0){
      const mesh=box(.06,.06,.5,0x6a4a2a),t=d/9,ay=m.y+1.3;mesh.rotation.y=m.mesh.rotation.y;scene.add(mesh);
      arrows.push({mesh,x:m.x,y:ay,z:m.z,vx:px/t,vy:(p.y+1-ay)/t,vz:pz/t,life:2});m.cool=2.5;
    }else if(k.hostile&&!k.range&&d<1.1&&Math.abs(p.y-m.y)<1.5&&m.cool<=0){hurt(k.dmg,true);m.cool=1.2}
  }
  regen+=dt;hunger+=dt;if(hunger>15){hunger=0;if(food>0)food--;else if(hp>1)hurt(1)}
  if(regen>4&&hp<20&&food>6){hp=Math.min(20,hp+1);regen=0}
  showHp();
}
