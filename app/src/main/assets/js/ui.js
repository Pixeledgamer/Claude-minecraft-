// 36 slots over the item counts: the first 9 are the hotbar. Old saves fill them automatically.
let layout=Array(36).fill(null),hot=0,moving=null;
const stackMax=i=>GEAR[i]||/Bucket$|Bed$|Rod$|^Bow$/.test(names[i])?1:64;
function sync(){
  const left={...inv};
  for(let i=0;i<36;i++){const s=layout[i];if(!s)continue;const n=Math.min(s.n,left[s.id]||0,stackMax(s.id));
    if(n>0){s.n=n;left[s.id]-=n}else layout[i]=null}
  let extra=0;
  for(const key in left){const id=+key,max=stackMax(id);let n=left[key];
    for(const s of layout)if(n>0&&s&&s.id==id){const m=Math.min(n,max-s.n);s.n+=m;n-=m}
    for(let i=0;i<36&&n>0;i++)if(!layout[i]){layout[i]={id,n:Math.min(n,max)};n-=layout[i].n}
    extra+=n}
  return extra;
}
function moveStack(from,to){
  const a=layout[from],b=layout[to];if(!a||from==to)return;
  if(b&&b.id==a.id){const m=Math.min(a.n,stackMax(a.id)-b.n);b.n+=m;a.n-=m;if(!a.n)layout[from]=null}
  else{layout[to]=a;layout[from]=b}
}
function splitStack(from){
  const a=layout[from],to=layout.indexOf(null);if(!a||a.n<2||to<0)return;
  const n=Math.ceil(a.n/2);a.n-=n;layout[to]={id:a.id,n};
}
// An inventory slot: block picture (or short name) with a count
function slot(id,n,fn){
  const e=document.createElement('button');e.className='slot';e.title=names[id]||'';e.onclick=fn;
  if(id){
    e.append(icon(id));
    if(n){const b=document.createElement('b');b.textContent=n;e.append(b)}
  }
  return e;
}
let allItemsCache=null,creativeInvReady=false;
function label(){
  if(creative&&!creativeInvReady){creativeInvReady=true;for(const i of ALL())inv[i]=999}
  const bar=$('bar');
  if(!creative){
    sync();
    if(!have(pick))pick=layout[hot]?.id||layout.slice(0,9).find(Boolean)?.id||0;
    if(layout[hot]?.id!=pick){const i=layout.findIndex((s,i)=>i<9&&s&&s.id==pick);if(i>=0)hot=i}
    bar.textContent='';
    for(let i=0;i<9;i++){
      const it=layout[i],e=slot(it?.id,it?.n,()=>{hot=i;pick=it?.id||0;label()});
      if(i==hot)e.className='slot on';
      bar.append(e);
    }
    return;
  }
  if(!have(pick))pick=+Object.keys(inv).find(i=>placeable(+i)||isTool(+i)||ITEM[+i])||0;
  const all=Object.keys(inv).map(Number).filter(i=>placeable(i)||isTool(i)||ITEM[i]),from=Math.max(0,all.indexOf(pick)-8);
  bar.textContent='';
  for(let i=0;i<9;i++){
    const id=all[from+i],e=slot(id,id&&have(id),()=>{if(id){pick=id;label()}});
    if(id&&id==pick)e.className='slot on';
    bar.append(e);
  }
}
// Ten hearts and ten food icons; each one stands for 2 points
let drawn='';
function drawBars(){
  const key=Math.ceil(hp)+','+food;if(key===drawn)return;drawn=key;
  const g=$('bars').getContext('2d');g.clearRect(0,0,168,9);
  const icon=(rows,x,v,col)=>rows.forEach((row,j)=>[...row].forEach((c,i)=>{if(c=='1'){g.fillStyle=i<v*3.5?col:'#333';g.fillRect(x+i,j+1,1,1)}}));
  for(let n=0;n<10;n++){
    const part=t=>Math.max(0,Math.min(2,t-n*2));
    icon(['0110110','1111111','1111111','0111110','0011100','0001000'],n*8,part(Math.ceil(hp)),'#e22');
    icon(['0001110','0011111','0011111','0111110','1100000','1100000'],90+n*8,part(food),'#c8823c');
  }
}
const changed=()=>{label();saveSoon()};
function breakExtra(x,y,z,v){
  delete signs[[x,y,z].join()];
  if(SHAPE[v]&&SHAPE[v].kind=='door')set(x,y+(SHAPE[v].top?-1:1),z,0);
  else if(walkThrough(get(x,y+1,z)))set(x,y+1,z,0);
}
// Doors and trapdoors open and shut; a bed skips the night
function use(v,[x,y,z]){
  const q=SHAPE[v];if(!q)return false;
  if(q.kind=='bed'){bed=[x,y,z];save();if(night){clock=20;hp=20;save()}return true}
  if(q.kind=='sign'||q.kind=='hanging'){writeSign([x,y,z].join());return true}
  if(q.kind=='shelf'){chest([x,y,z].join());return true}
  if(q.kind!='door'&&q.kind!='trap'&&q.kind!='gate')return false;
  const flip=(Y,w)=>set(x,Y,z,w+(SHAPE[w].open?-4:4));
  flip(y,v);if(q.kind=='door'){const Y=y+(q.top?-1:1);flip(Y,get(x,Y,z))}
  buildAll();save();return true;
}
function writeSign(k){
  panel('Sign');const e=document.createElement('input');e.maxLength=60;e.value=signs[k]||'';e.style.cssText='width:100%;height:44px;user-select:text';$('m').append(e);
  button('Save text',()=>{signs[k]=e.value;$('m').style.display='none';save()});
}
const riding=()=>{const q=SHAPE[pick];return q&&q.kind=='boat'&&have(pick)?q:null};
// Feeding two grown animals of a kind gives a baby
const FOOD={pig:'Apple',cow:'Wheat',sheep:'Wheat',chicken:'Wheat Seeds'};
function tend(){
  if(!have(pick))return false;
  const d=new THREE.Vector3(0,0,-1).applyEuler(cam.rotation),block=aim();
  for(let t=0;t<4;t+=.1){
    const v=cam.position.clone().addScaledVector(d,t);
    if(block&&solid(get(Math.floor(v.x),Math.floor(v.y),Math.floor(v.z))))return false;
    const m=mobs.find(m=>Math.abs(v.x-m.x)<.5&&Math.abs(v.z-m.z)<.5&&v.y>m.y&&v.y<m.y+1.8);
    if(!m)continue;
    const kind=Object.keys(KINDS).find(n=>KINDS[n]==m.k),food=FOOD[kind];
    if(!food||names[pick]!=food||m.young>0||m.rest>0||m.love>0)return false;
    m.love=30;m.keep=true;if(!creative)add(pick,-1);sfx('xp');tell('The '+kind+' is ready to breed');changed();return true;
  }
  return false;
}
function spawnAnimal(k,state){
  const mesh=new THREE.Group(),parts=[];
  for(const [w,h,d,x,y,z,c] of k.boxes){const q=box(w,h,d,c);q.position.set(x,y,z);mesh.add(q);parts.push(q)}
  mesh.position.set(state.x,state.y,state.z);scene.add(mesh);
  mobs.push({k,vy:0,hp:k.hp,cool:1,turn:0,dir:0,flee:0,walk:0,shake:0,parts,mesh,...state});
}
function breed(dt){
  for(const m of mobs){m.love-=dt;m.rest-=dt;m.young-=dt}
  for(const a of mobs){
    if(!(a.love>0))continue;
    const b=mobs.find(b=>b!=a&&b.k==a.k&&b.love>0&&Math.hypot(a.x-b.x,a.z-b.z)<8);
    if(!b)continue;
    a.love=b.love=0;a.rest=b.rest=60;xp+=3;sfx('xp');
    a.keep=b.keep=true;spawnAnimal(a.k,{x:a.x,y:a.y,z:a.z,young:90,keep:true});
    break;
  }
}
// Fishing: cast at water, wait for the dip, then use the rod again
let bob=null;
const stopFishing=()=>{if(bob){scene.remove(bob.mesh);bob=null}};
function cast(){
  if(bob){if(bob.wait<0){add(N('Raw Fish'),1);xp+=2;sfx('xp');tell('Caught a fish');changed()}stopFishing();return}
  const d=new THREE.Vector3(0,0,-1).applyEuler(cam.rotation);
  for(let t=.5;t<10;t+=.2){
    const v=cam.position.clone().addScaledVector(d,t),c=get(Math.floor(v.x),Math.floor(v.y),Math.floor(v.z));
    if(c==15){const mesh=box(.18,.18,.18,0xe03030);mesh.position.set(v.x,Math.floor(v.y)+1.02,v.z);scene.add(mesh);
      bob={mesh,y:mesh.position.y,wait:3+Math.random()*8};return}
    if(c)break;
  }
  tell('Aim at water to cast');
}
function fishing(dt){
  if(!bob)return;const was=bob.wait;bob.wait-=dt;
  if(was>=0&&bob.wait<0){sfx('hit');tell('A bite! Use the rod now')}
  bob.mesh.position.y=bob.y-(bob.wait<0?.2:0);
  if(bob.wait<-1.5)bob.wait=3+Math.random()*8;
  if(names[pick]!='Fishing Rod'||Math.hypot(bob.mesh.position.x-p.x,bob.mesh.position.z-p.z)>14)stopFishing();
}
// Tools wear out with use
let wear={};
function wearTool(){
  if(creative||!GEAR[pick]||!have(pick))return;
  const n=names[pick],max=/^Gold/.test(n)?32:/^Wood/.test(n)?59:/^Stone/.test(n)?131:/^Iron|^Copper/.test(n)?250:/^Diamond/.test(n)?1561:2031;
  wear[pick]=(wear[pick]||0)+1;
  if(max-wear[pick]==10)tell(n+' is about to break');
  if(wear[pick]>=max){wear[pick]=0;add(pick,-1);sfx('break');tell(n+' broke');changed()}
}
// Buckets pick up a liquid source and pour it out again
function bucket(){
  const name=names[pick];
  if(name=='Bucket'){
    const d=new THREE.Vector3(0,0,-1).applyEuler(cam.rotation);
    for(let t=0;t<5;t+=.1){
      const v=cam.position.clone().addScaledVector(d,t),x=Math.floor(v.x),y=Math.floor(v.y),z=Math.floor(v.z),c=get(x,y,z);
      if(isWaterlogged(x,y,z)){unwaterlog(x,y,z);if(!creative)add(pick,-1);add(N('Water Bucket'),1);sfx('place');buildAll();changed();return}
      if((c==15||c==16)&&!flows[x+','+y+','+z]){set(x,y,z,0);if(!creative)add(pick,-1);add(N(c==15?'Water Bucket':'Lava Bucket'),1);sfx('place');buildAll();changed();return}
      if(c&&c!=15&&c!=16)return;
    }
    return;
  }
  const h=aim();if(!h)return;
  if(name=='Water Bucket'&&canWaterlog(get(...h.c))&&!isWaterlogged(...h.c)){
    waterlog(...h.c);if(!creative){add(pick,-1);add(N('Bucket'),1)}sfx('place');buildAll();changed();return;
  }
  if(!h.prev||get(...h.prev))return;
  set(...h.prev,name=='Water Bucket'?15:16);if(!creative){add(pick,-1);add(N('Bucket'),1)}sfx('place');buildAll();changed();
}
// Bows fire arrows that drop with distance
const shots=[];let lastShot=0;
function fireBow(){
  const ammo=N('Arrow');if(performance.now()-lastShot<700)return;
  if(!creative&&!have(ammo))return tell('No arrows');lastShot=performance.now();
  const d=new THREE.Vector3(0,0,-1).applyEuler(cam.rotation),mesh=box(.07,.07,.6,0x8a6234);
  mesh.position.copy(cam.position).addScaledVector(d,.6);mesh.lookAt(mesh.position.clone().add(d));scene.add(mesh);
  shots.push({mesh,v:d.multiplyScalar(28),life:4});if(!creative)add(ammo,-1);sfx('place');changed();
}
// Arrows and drowning
let breath=15,drownTime=0;
const bubbles=document.createElement('div');bubbles.style.cssText='position:fixed;bottom:104px;left:0;right:0;text-align:center;color:#8cf;font-size:18px;text-shadow:1px 1px #000;pointer-events:none';$('menu').before(bubbles);
let prickTime=0;
const nearCactus=()=>[-.35,.35].some(dx=>[-.35,.35].some(dz=>[-.1,.9,1.7].some(dy=>get(Math.floor(p.x+dx),Math.floor(p.y+dy),Math.floor(p.z+dz))==20)));
function survival(dt){
  // One item smelts at a time and goes to your bag when done
  if(jobs.length&&(jobs[0].left-=dt)<=0){const {to}=jobs.shift();add(to,1);tell(names[to]+' is ready');changed()}
  prickTime-=dt;
  if(prickTime<=0&&nearCactus()){prickTime=.6;hurt(1)}
  for(let i=shots.length-1;i>=0;i--){const a=shots[i];a.v.y-=12*dt;a.life-=dt;
    let done=a.life<0;
    for(let n=0;n<4&&!done;n++){
      const q=a.mesh.position.addScaledVector(a.v,dt/4);
      const j=mobs.findIndex(m=>Math.hypot(q.x-m.x,q.z-m.z)<.6&&q.y>m.y&&q.y<m.y+1.8);
      if(j>=0){const m=mobs[j];m.hp-=4;m.flee=3;m.shake=.35;sfx('hit');done=true;
        if(m.hp<=0){xp+=5;if(m.k.meat&&!(m.young>0))add(26,m.k.meat);removeMob(j);changed()}}
      else done=solid(get(Math.floor(q.x),Math.floor(q.y),Math.floor(q.z)));
    }
    if(done){scene.remove(a.mesh);shots.splice(i,1)}}
  const under=get(Math.floor(p.x),Math.floor(p.y+1.6),Math.floor(p.z))==15;
  breath=under&&!creative?breath-dt:15;
  if(breath<=0&&(drownTime+=dt)>1){drownTime=0;hurt(2)}
  bubbles.textContent=breath<15?'●'.repeat(Math.max(0,Math.ceil(breath/1.5))):'';
}
function place(){
  if(names[pick]=='Bow'&&have(pick))return fireBow();
  if(/Bucket$/.test(names[pick])&&have(pick))return bucket();
  if(names[pick]=='Fishing Rod'&&have(pick))return cast();
  if(tend())return;
  const item=have(pick)&&ITEM[pick];
  if(item&&item.type=='Bundle')return chest('bundle'+pick);
  if(item&&item.type=='Dye'){
    const h=aim();if(!h)return;const v=get(...h.c),to=dyed(v,item.colour);
    if(to){set(...h.c,to);if(!creative)add(pick,-1);buildAll();changed()}
    return;
  }
  if(riding()&&riding().chest)return chest('boat'+pick);
  const h=aim();if(!h)return;
  const v=get(...h.c);
  if(names[v]==='Nether Portal'){travelDimension(dim==='nether'?'overworld':'nether');return}
  if(names[v]==='End Portal'){travelDimension(dim==='end'?'overworld':'end');return}
  if(names[v]==='End Gateway'){warpEndGateway();return}
  if(names[pick]==='Eye of Ender'&&have(pick)&&/End Stone|Dark Prismarine|Obsidian/.test(names[v])){
    const ep=N('End Portal'),[ex,ey,ez]=h.c;
    if(ep>0){set(ex,ey+1,ez,ep);sfx('xp');buildAll();changed();tell('End portal opened — walk in or tap to enter The End');return}
  }
  if(names[pick]==='Flint and Steel'&&have(pick)){
    if(names[v]==='Obsidian'){
      const pBlock=N('Nether Portal'),[ox,oy,oz]=h.c;
      if(pBlock>0){
        const px=h.prev?h.prev[0]:ox,py=h.prev?h.prev[1]:oy+1,pz=h.prev?h.prev[2]:oz;
        set(px,py,pz,pBlock);if(get(px,py+1,pz)===0)set(px,py+1,pz,pBlock);
        sfx('xp');buildAll();changed();tell('Nether portal lit — walk in or tap to travel');return;
      }
    }else if(h.prev&&get(...h.prev)===0&&N('Fire')>0){
      set(...h.prev,N('Fire'));sfx('place');buildAll();changed();return;
    }
  }
  if(use(v,h.c))return;
  if(names[pick]=='Wheat Seeds'&&have(pick)){const [x,y,z]=h.c;if(names[v]=='Farmland'&&!get(x,y+1,z)){set(x,y+1,z,CROP[0]);if(!creative)add(pick,-1);buildAll();changed()}return}
  // Hoes till the ground, shovels lay paths
  const till=tier('hoe')&&[1,2,names.indexOf('Coarse Dirt'),names.indexOf('Rooted Dirt')].includes(v)?(/Coarse|Rooted/.test(names[v])?2:names.indexOf('Farmland')):tier('shovel')&&v==1?names.indexOf('Dirt Path'):0;
  if(till){set(...h.c,till);buildAll();changed();return}
  if(v==8)return bag(true);
  if(v==10)return furnace();
  if(v==11)return chest(h.c.join());
  if(!h.prev||!have(pick)||!placeable(pick))return;
  const old=get(...h.prev);
  const k=SHAPE[pick]&&SHAPE[pick].kind,turned=['stairs','door','trap','gate','sign','hanging','shelf','banner'].includes(k),put=turned?pick+((Math.round(p.yaw/(Math.PI/2))%4)+4)%4:pick,[X,Y,Z]=h.prev;
  if((k=='door'&&get(X,Y+1,Z))||(['plant','torch','plate','button','sign','banner','candle'].includes(k)&&!full(get(X,Y-1,Z)))||(k=='hanging'&&!full(get(X,Y+1,Z)))||k=='boat')return;
  set(...h.prev,put);
  if(get(...h.prev)!=put)return;
  if(hits(p.x,p.y,p.z))return set(...h.prev,old);
  if(k=='door'){set(X,Y+1,Z,put+8);if(hits(p.x,p.y,p.z)){set(X,Y+1,Z,0);return set(X,Y,Z,old)}}
  add(pick,-1);sfx('place');buildAll();changed();
}
// Hold Break to mine. Better pickaxes are faster on stone.
let mining=null;
// Cracks that spread over the block being mined, in four stages
const cracks=(()=>{const r=rng(11),out=[],px=[];
  for(let s=0;s<8;s++){
    for(let n=0;n<3;n++){let x=8,y=8;for(let i=0;i<2+s;i++){px.push([x,y]);x+=(r()*3|0)-1;y+=(r()*3|0)-1}}
    const c=document.createElement('canvas');c.width=c.height=16;const g=c.getContext('2d');g.fillStyle='#000c';
    for(const [x,y] of px)g.fillRect(x,y,1,1);
    const t=new THREE.CanvasTexture(c);t.magFilter=t.minFilter=THREE.NearestFilter;out.push(t);
  }
  return out;
})();
const crack=new THREE.Mesh(new THREE.BoxGeometry(1.01,1.01,1.01),new THREE.MeshBasicMaterial({map:cracks[0],transparent:true,depthWrite:false}));
crack.visible=false;scene.add(crack);
// Small pieces that fly out when a block breaks
const bits=[];
function burst(x,y,z,v){
  for(let i=0;i<24;i++){const d=.06+Math.random()*.12,mesh=box(Math.round(d*50)/50,.1,.1,(v>=38?(EXTRA[v-38]?EXTRA[v-38][1]:0x5fae3f):cols[v].getHex()));scene.add(mesh);
    bits.push({mesh,x:x+Math.random(),y:y+Math.random(),z:z+Math.random(),vx:Math.random()*3-1.5,vy:Math.random()*4,vz:Math.random()*3-1.5,life:.6})}
}
function moveBits(dt){
  for(let i=bits.length-1;i>=0;i--){const b=bits[i];b.vy-=14*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.mesh.position.set(b.x,b.y,b.z);b.mesh.rotation.x+=dt*9;b.mesh.rotation.z+=dt*6;
    if((b.life-=dt)<0){scene.remove(b.mesh);bits.splice(i,1)}}
}
// Swing legs while walking, squash slimes, and shake a creature that was hit
function animate(m,dt,step){
  if(step)m.walk+=dt*m.k.speed*(m.flee>0?11:6);
  const swing=step?Math.sin(m.walk)*.6:0;
  m.parts.forEach((q,i)=>{const [w,h,d,x,y,z]=m.k.boxes[i];
    if(w<=.2&&h>w&&y<=h/2+.02){const a=(x<0)===(z<=0)?swing:-swing;q.rotation.x=a;q.position.set(x,h-Math.cos(a)*h/2,z-Math.sin(a)*h/2)}});
  m.shake=Math.max(0,m.shake-dt);
  const big=1+m.shake*.5,squash=m.k.hop?Math.max(-.2,Math.min(.2,m.vy*.04)):0;
  m.mesh.scale.set(big-squash/2,big+squash,big-squash/2);if(m.young>0)m.mesh.scale.multiplyScalar(.55);
  m.mesh.rotation.z=Math.sin(m.shake*40)*m.shake;
}
function mine(dt){
  const h=held.br&&aim();
  if(!h){crack.visible=false;mining=null;$('x').textContent='+';return}
  const [x,y,z]=h.c,v=get(x,y,z),k=h.c.join();
  if(y<1)return;
  if(!mining||mining.k!==k)mining={k,t:0};
  const b=T(v),timber=/Log|Planks|Wood|Stem|Hyphae|Bamboo|Door|Fence|Sign|Shelf/.test(names[v]),rock=[3,10,17,18].includes(b)||/Ore$|Debris|Obsidian|Block of|Netherrack|Magma|Deepslate|Tuff|Calcite|Basalt|Dripstone|Amethyst/.test(names[v]),woody=[4,7,8,11].includes(b)||timber,soil=[1,2,6,19].includes(b);
  const need=rock?[4,1.2,.6,.35,.22,.15][tier('pick')]:woody?[1.2,.6,.4,.25,.18,.12][tier('axe')]:soil||/Dirt|Gravel|Sand$|Podzol|Mycelium|Mud$|Soul|Farmland/.test(names[v])?[.5,.25,.18,.12,.09,.06][tier('shovel')]:.4;
  mining.t+=dt*(creative?50:1);$('x').textContent='+';
  if(creative&&mining.t<need)mining.t=need;
  crack.visible=true;crack.position.set(x+.5,y+.5,z+.5);crack.material.map=cracks[Math.min(7,mining.t/need*8|0)];crack.scale.setScalar(1+Math.abs(Math.sin(mining.t*18))*.025);
  if(mining.t<need)return;
  if(!creative&&/Bedrock|Reinforced/.test(names[v])){mining=null;return}
  const wasWL=isWaterlogged(x,y,z);if(wasWL)unwaterlog(x,y,z);
  if(creative){set(x,y,z,wasWL?15:0);burst(x,y,z,T(v));crack.visible=false;mining=null;held.br=false;buildAll();saveSoon();return}
  sfx('break');if(!creative&&/Ore$|Debris/.test(names[v])){xp+=3;sfx('xp')}
  if(v==11||(SHAPE[v]&&/shelf|shulker/.test(SHAPE[v].kind))){for(const [i,n] of Object.entries(chests[k]||{}))add(i,n);delete chests[k]}
  breakExtra(x,y,z,v);set(x,y,z,wasWL?15:0);crack.visible=false;burst(x,y,z,T(v));
  if(!rock||POWER[tier('pick')]>=required(v)){const d=DROPS[v];d?add(...d):add(SHAPE[v]?v-SHAPE[v].off:v,1)}
  if(v==CROP[3])add(N('Wheat Seeds'),2);
  if(names[v]=='Short Grass'&&Math.random()<.5)add(N('Wheat Seeds'),1);
  if(/Suspicious/.test(names[v])){const loot=['Diamond','Emerald','Gold Nugget','Coal','Flint','Amethyst Shard'];add(names.indexOf(loot[Math.random()*loot.length|0]),1)}
  if(names[v]=='Gravel'&&Math.random()<.2)add(names.indexOf('Flint'),1);
  if(v==5&&Math.random()<.2)add(23,1);
  wearTool();mining=null;buildAll();changed();
}

// [result, amount, pattern rows]; 0 is an empty cell
const RECIPES=[
 [7,4,[[4]]],[9,4,[[7],[7]]],[8,1,[[7,7],[7,7]]],
 [13,1,[[7,7,7],[0,9,0],[0,9,0]]],[14,1,[[3,3,3],[0,9,0],[0,9,0]]],[22,1,[[21,21,21],[0,9,0],[0,9,0]]],
 [24,1,[[3],[3],[9]]],[10,1,[[3,3,3],[3,0,3],[3,3,3]]],[11,1,[[7,7,7],[7,0,7],[7,7,7]]],
 [25,1,[[21,0,21],[21,21,21],[21,21,21]]],
 [27,1,[[7],[7],[9]]],[28,1,[[21],[21],[9]]],
 ...[[29,7],[30,3],[31,21]].map(([id,m])=>[id,1,[[m,m],[m,9],[0,9]]]),
 ...[[32,7],[33,3],[34,21]].map(([id,m])=>[id,1,[[m],[9],[9]]]),
 [35,1,[[21,21,21],[21,0,21]]],[36,1,[[21,21,21],[21,0,21],[21,0,21]]],[37,1,[[21,0,21],[21,0,21]]]];
// Gear: id -> [kind, tier]. Tier 1 wood, 2 stone, 3 iron
const GEAR={13:['pick',1],14:['pick',2],22:['pick',3],27:['sword',1],24:['sword',2],28:['sword',3],29:['axe',1],30:['axe',2],31:['axe',3],
  32:['shovel',1],33:['shovel',2],34:['shovel',3],35:['head',3],25:['chest',3],36:['legs',3],37:['feet',3]};
const DEFENCE={35:2,25:6,36:5,37:2},SLOTS=['head','chest','legs','feet'];
let jobs=[],signs={},worn={},creative=false,flying=false;
const ALL=()=>allItemsCache||(allItemsCache=names.map((n,i)=>i).filter(i=>(placeable(i)&&!(SHAPE[i]&&SHAPE[i].off))||isTool(i)||DEFENCE[i]||ITEM[i]));
const isTool=i=>GEAR[i]&&!DEFENCE[i];
const tier=kind=>GEAR[pick]&&GEAR[pick][0]===kind&&have(pick)?GEAR[pick][1]:0;
const defence=()=>Object.values(worn).reduce((a,i)=>a+DEFENCE[i],0);
const SHAPES={sword:[[11,2,3,3],[9,4,3,3],[7,6,3,3],[4,7,2,6],[5,11,4,2]],pick:[[4,2,8,2],[11,4,2,4],[2,4,3,2]],axe:[[8,2,5,6],[6,3,2,3]],
  shovel:[[10,1,5,5]],hoe:[[7,2,7,2],[7,4,2,3]],head:[[3,4,10,3],[3,7,2,4],[11,7,2,4]],chest:[[2,3,4,4],[10,3,4,4],[4,5,8,9]],legs:[[4,2,8,4],[4,6,3,9],[9,6,3,9]],feet:[[3,7,3,6],[10,7,3,6]]};
// Diamond and gold gear. Tier 4 is diamond, 5 is gold
const POWER=[0,1,2,3,4,1];
for(const [metal,mat,tr,armour] of [['Diamond','Diamond',4,[3,8,6,3]],['Gold','Gold Ingot',5,[2,5,3,1]]]){
  const m=names.indexOf(mat),S=9;
  const add=(part,kind,rows)=>{const id=names.length;names.push(metal+' '+part);GEAR[id]=[kind,tr];RECIPES.push([id,1,rows]);return id};
  add('Sword','sword',[[m],[m],[S]]);add('Pickaxe','pick',[[m,m,m],[0,S,0],[0,S,0]]);add('Axe','axe',[[m,m],[m,S],[0,S]]);
  add('Shovel','shovel',[[m],[S],[S]]);add('Hoe','hoe',[[m,m],[0,S],[0,S]]);
  ['Helmet','Chestplate','Leggings','Boots'].forEach((part,i)=>DEFENCE[add(part,SLOTS[i],[[[m,m,m],[m,0,m]],[[m,0,m],[m,m,m],[m,m,m]],[[m,m,m],[m,0,m],[m,0,m]],[[m,0,m],[m,0,m]]][i])]=armour[i]);
}
// Pickaxe level a block needs before it drops anything
const required=v=>/Obsidian|Debris/.test(names[v])?4:/(Diamond|Emerald|Gold|Redstone) Ore$/.test(names[v])?3:v==18||/(Iron|Lapis Lazuli|Copper) Ore$/.test(names[v])?2:1;
// Farming, and blocks that spread or grow
const CROP=[];
{ const g=atlas.getContext('2d');let t=496;
  for(let k=0;k<4;k++,t++){CROP.push(names.length);SHAPE[names.length]={base:names.length,kind:'plant',off:0,face:0};TILE[names.length]=t;names.push(k<3?'Young Wheat '+(k+1):'Ripe Wheat');
    for(let x=1;x<16;x+=3){const h=4+k*3+x%3;g.fillStyle=k<3?'#5fae3f':'#d9b13b';g.fillRect((t&15)*16+x,(t>>4)*16+16-h,2,h);if(k==3){g.fillStyle='#f0d264';g.fillRect((t&15)*16+x-1,(t>>4)*16+16-h,4,4)}}}
  for(const [n,type,c] of [['Wheat Seeds','Dust',0x7aa83c],['Wheat','Lump',0xd9b13b],['Bread','Ingot',0xb9813f]]){ITEM[names.length]={type,colour:n,c};names.push(n)}
  CROP.forEach((id,k)=>DROPS[id]=[N(k<3?'Wheat Seeds':'Wheat'),1]);
  const id=names.length;names.push('Wood Hoe');GEAR[id]=['hoe',1];
  CRAFTED.push([id,1,[[7,7],[0,9],[0,9]]],[N('Bread'),1,[[N('Wheat'),N('Wheat'),N('Wheat')]]],[N('Red Dye'),4,[[N('Nether Wart Block')]]],[N('Cyan Dye'),4,[[N('Warped Wart Block')]]],[N('Green Dye'),4,[[N('Moss Block')]]],[N('Mud'),2,[[N('Muddy Mangrove Roots')]]]);
}
setInterval(()=>{
  let changedAny=false;const put=(x,y,z,v)=>{set(x,y,z,v);changedAny=true};
  for(const [k,v] of Object.entries(edits)){
    const n=names[v],i=CROP.indexOf(v),[x,y,z]=k.split(',').map(Number);
    if(i>=0){if(i<3&&Math.random()<.5)put(x,y,z,CROP[i+1]);continue}
    if(!/Moss Block$|Mycelium|Podzol|Nylium/.test(n)||Math.random()>.1)continue;
    const nx=x+(Math.random()*3|0)-1,nz=z+(Math.random()*3|0)-1,to=get(nx,y,nz),food=/Nylium/.test(n)?[N('Netherrack')]:/Moss/.test(n)?[2,3]:n=='Mycelium'?[2]:[];
    if(food.includes(to)&&!get(nx,y+1,nz))put(nx,y,nz,v);
    const crop=/Mycelium|Podzol/.test(n)?'Brown Mushroom':n=='Crimson Nylium'?'Red Mushroom':n=='Warped Nylium'?'Brown Mushroom':'';
    if(crop&&!get(x,y+1,z)&&Math.random()<.3)put(x,y+1,z,N(crop));
  }
  if(changedAny){buildAll();save()}
},15000);
// Underwater: blue fog, drifting bubbles and a limited breath
let air=15;
for(let i=0;i<14;i++){const b=document.createElement('i');b.style.cssText='left:'+(i*37%100)+'%;animation-delay:-'+(i*.53%5)+'s';$('sea').append(b)}
function dive(dt){
  const under=get(Math.floor(cam.position.x),Math.floor(cam.position.y),Math.floor(cam.position.z))==15;
  $('sea').style.display=under?'block':'none';
  const inOtherDim=typeof dim!=='undefined'&&dim!=='overworld';
  if(under){scene.fog.near=1;scene.fog.far=18;scene.fog.color.setHex(0x14508a);scene.background=scene.fog.color}
  else if(!inOtherDim){scene.fog.near=1000;scene.fog.far=2000}
  const fx=Math.floor(p.x),fy=Math.floor(p.y+.5),fz=Math.floor(p.z);
  const bMode=bubbleMode(fx,fy,fz);
  if(bMode==='up'){p.vy=Math.min(7.5,p.vy+24*dt);breath=15;air=15}
  else if(bMode==='down'){p.vy=Math.max(-6.5,p.vy-18*dt);breath=15;air=15}
  breath=under&&!bMode&&!creative?breath-dt:15;
  air=under&&!bMode&&!creative?air-dt:15;
  $('air').textContent=bMode==='up'?'▲ Bubbles':bMode==='down'?'▼ Whirlpool':(air<15?'Air '+'●'.repeat(Math.max(0,Math.ceil(air/1.5))):'');
  if(air<=0){hurt(2);air=1}
  // Stepping inside a Nether Portal, End Portal, End Gateway, or Fire
  const feet=get(fx,fy,fz);
  if(names[feet]==='Fire'&&!creative){if((fireHurt+=dt)>.7){fireHurt=0;hurt(1)}}else fireHurt=0;
  if(names[feet]==='Nether Portal'||names[feet]==='End Portal'||names[feet]==='End Gateway'){
    if((portalCd=(portalCd||0)+dt)>1.1){
      portalCd=0;
      if(names[feet]==='Nether Portal')travelDimension(dim==='nether'?'overworld':'nether');
      else if(names[feet]==='End Portal')travelDimension(dim==='end'?'overworld':'end');
      else warpEndGateway();
    }
  }else portalCd=0;
}
function warpEndGateway(){
  if(dim!=='end'||performance.now()<portalLock)return;
  portalLock=performance.now()+2000;
  const out=Math.hypot(p.x,p.z)<110;
  const tx=out?196:8,tz=out?0:8;
  const ty=Math.max(high?58:30,surface(tx,tz));
  if(out){const obs=N('Obsidian');if(obs>0)for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)set(tx+dx,ty-1,tz+dz,obs)}
  p.x=tx+.5;p.y=ty;p.z=tz+.5;p.vy=0;buildAll();save();
  tell(out?'Warped to Outer End Islands':'Returned to Central End Island');
}
let portalCd=0,portalLock=0,fireHurt=0;
function buildArrivalPortal(x,y,z){
  const obs=N('Obsidian'),pt=N('Nether Portal');
  if(obs<=0||pt<=0)return;
  // Safe platform beneath the portal so the player never drops into lava or void
  for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)set(x+dx,y-1,z+dz,obs);
  for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)for(let dy=0;dy<=3;dy++)set(x+dx,y+dy,z+dz,0);
  for(let dx=-1;dx<=2;dx++){set(x+dx,y-1,z,obs);set(x+dx,y+3,z,obs)}
  for(let dy=0;dy<=2;dy++){set(x-1,y+dy,z,obs);set(x+2,y+dy,z,obs)}
  set(x,y,z,pt);set(x+1,y,z,pt);set(x,y+1,z,pt);set(x+1,y+1,z,pt);set(x,y+2,z,pt);set(x+1,y+2,z,pt);
}
function travelDimension(target){
  if(target===dim||performance.now()<portalLock)return;
  portalLock=performance.now()+2500;
  syncDimStore();
  clearMobs();Object.keys(meshes).forEach(unload);job=null;queue.clear();touched.clear();dirtyLight.clear();prepared.clear();creativeInvReady=false;
  const prevDim=dim;
  const nx=target==='end'?28:(target==='nether'?Math.floor(p.x/8):(prevDim==='nether'?Math.floor(p.x*8):24));
  const nz=target==='end'?0:(target==='nether'?Math.floor(p.z/8):(prevDim==='nether'?Math.floor(p.z*8):24));
  dim=target;
  const st=dimStore[dim]||(dimStore[dim]={edits:{},chests:{},flows:{},signs:{},waterlogged:{}});
  edits=st.edits||{};chests=st.chests||{};flows=st.flows||{};signs=st.signs||{};waterlogged=st.waterlogged||{};
  wake.clear();Object.keys(flows).forEach(k=>wake.add(k));
  epoch++;chunks.clear();lx=undefined;
  const ty=target==='end'?(high?62:33):target==='nether'?Math.min(H-22,high?34:20):Math.max(SEA+2,surface(nx,nz));
  if(target==='end'){
    const obs=N('Obsidian');if(obs>0)for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++){set(nx+dx,ty-1,nz+dz,obs);for(let dy=0;dy<=2;dy++)set(nx+dx,ty+dy,nz+dz,0)}
  }else if(!Object.keys(edits).length)buildArrivalPortal(nx,ty,nz);
  p.x=nx+.5;p.y=ty;p.z=nz+1.5;p.vy=0;
  buildAll();showHp();save();
  tell(target==='end'?'Entered The End':target==='nether'?'Entered the Nether ('+netherBiome(nx,nz)+')':'Returned to the Overworld');
}
// Iron door, and a proper picture for the top and bottom of every door
{ const id=names.length;for(let off=0;off<16;off++){names.push('Iron Door');SHAPE[id+off]={base:21,kind:'door',off,face:off&3,open:off>>2&1,top:off>>3}}
  CRAFTED.push([id,3,[[21,21],[21,21],[21,21]]]);
  const g=atlas.getContext('2d'),made={};let t=512;
  for(let v=0;v<names.length;v++){
    const q=SHAPE[v];if(!q||q.kind!='door')continue;
    let pair=made[q.base];
    if(!pair){pair=made[q.base]=[t++,t++];const from=q.base==21?null:T(q.base);
      pair.forEach((d,half)=>{const X=(d&15)*16,Y=(d>>4)*16,box=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(X+x,Y+y,w,h)};
        if(from===null)box('#d4d8dc',0,0,16,16);else g.drawImage(atlas,(from&15)*16,(from>>4)*16,16,16,X,Y,16,16);
        box('#0006',0,0,2,16);box('#0006',14,0,2,16);box('#0006',2,half?14:0,12,2);
        if(!half)for(const [x,y] of [[3,3],[9,3],[3,9],[9,9]])g.clearRect(X+x,Y+y,4,4);
        else{box('#0004',3,2,10,4);box('#0004',3,8,10,4);box('#333',11,0,2,2)}});
    }
    TILE[v]=pair[q.top?0:1];
  }
}
// New items go last so that ids in saved worlds do not change
{const rod=names.length;names.push('Fishing Rod');
  CRAFTED.push([rod,1,[[0,0,9],[0,9,9],[9,0,9]]]);
  ITEM[names.length]={type:'Ingot',colour:'Raw Fish',c:0x7fa7b8};names.push('Raw Fish')}
for(const [n,c] of [['Bucket',0xc8c8c8],['Water Bucket',0x3f76e4],['Lava Bucket',0xff7a1a],['Bow',0x8a6234],['Arrow',0xdddddd]]){ITEM[names.length]={type:'Ingot',colour:n,c};names.push(n)}
CRAFTED.push([N('Bucket'),1,[[21,0,21],[0,21,0]]],[N('Bow'),1,[[0,9,9],[9,0,9],[0,9,9]]],[N('Arrow'),4,[[N('Flint')],[9]]]);
// 1.4 biome plants and warm-ocean coral blocks (appended last so saved world IDs never shift)
{ const g=atlas.getContext('2d');let t=560;
  const dot=(ti,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect((ti&15)*16+x,(ti>>4)*16+y,w,h)};
  const addPlant=(name,draw)=>{const ti=t++,id=names.length;draw(ti);names.push(name);SHAPE[id]={base:id,kind:'plant',off:0,face:0};TILE[id]=ti;return id};
  const addBlock=(name,hex,pat)=>{const ti=t++,id=names.length,r=rng(ti*613),v=parseInt(hex,16);
    for(let x=0;x<16;x++)for(let y=0;y<16;y++){
      let f=.86+r()*.26;
      if(pat==='brain'&&(x%4===0||y%4===0))f*=.7;
      if(pat==='tube'&&((x+y)%5<2))f*=1.16;
      if(pat==='fire'&&r()<.22)f*=1.25;
      g.fillStyle='rgb('+[v>>16,v>>8&255,v&255].map(k=>Math.min(255,k*f|0))+')';
      g.fillRect((ti&15)*16+x,(ti>>4)*16+y,1,1);
    }
    names.push(name);TILE[id]=ti;return id};
  const sun=addPlant('Sunflower',ti=>{
    dot(ti,7,7,2,9,'#3c7d2d');dot(ti,5,11,2,2,'#4d9838');dot(ti,9,10,2,2,'#4d9838');
    dot(ti,4,2,8,7,'#f8c527');dot(ti,6,4,4,3,'#6b3f16');dot(ti,5,1,6,1,'#ffe066');dot(ti,3,4,1,3,'#ffe066');dot(ti,12,4,1,3,'#ffe066');
  });
  const bam=addPlant('Bamboo',ti=>{
    dot(ti,6,0,4,16,'#5c9e32');dot(ti,6,4,4,1,'#3e7020');dot(ti,6,10,4,1,'#3e7020');
    dot(ti,10,2,3,2,'#74b843');dot(ti,3,7,3,2,'#74b843');dot(ti,10,12,2,2,'#74b843');
  });
  const bp=N('Bamboo Planks'),bb=N('Block of Bamboo');
  if(bp>0)CRAFTED.push([bp,2,[[bam,bam],[bam,bam]]]);
  if(bb>0)CRAFTED.push([bb,1,[[bam,bam,bam],[bam,bam,bam],[bam,bam,bam]]]);
  if(N('Yellow Dye')>0)CRAFTED.push([N('Yellow Dye'),2,[[sun]]]);
  addBlock('Tube Coral Block','3158cf','tube');
  addBlock('Brain Coral Block','cf5b99','brain');
  addBlock('Fire Coral Block','b32b2f','fire');
  addBlock('Horn Coral Block','d8c53f','tube');
  addBlock('Bubble Coral Block','a838a3','brain');
  // 1.6 Nether portal block (glowing walk-through purple swirl) and Flint and Steel
  const pId=addPlant('Nether Portal',ti=>{
    const r=rng(901);
    for(let x=0;x<16;x++)for(let y=0;y<16;y++){
      const swirl=Math.sin(x*.7+y*.45)+Math.cos(y*.6-x*.3);
      g.fillStyle=swirl>.4?'#d58cff':swirl>-.3?'#9438db':'#59198a';
      if(r()<.88)g.fillRect((ti&15)*16+x,(ti>>4)*16+y,1,1);
    }
  });
  const fsId=names.length;ITEM[fsId]={type:'Ingot',colour:'Flint and Steel',c:0x9ea5b0};names.push('Flint and Steel');
  if(N('Flint')>0)CRAFTED.push([fsId,1,[[21,N('Flint')]]]);
  // 1.7 End dimension blocks and Eye of Ender (appended last so saved world IDs never shift)
  const addStar=(name,accent)=>{const ti=t++,id=names.length,r=rng(ti*317);
    for(let x=0;x<16;x++)for(let y=0;y<16;y++){g.fillStyle=r()<.16?accent:r()<.45?'#17112b':'#090612';g.fillRect((ti&15)*16+x,(ti>>4)*16+y,1,1)}
    names.push(name);SHAPE[id]={base:id,kind:'plant',off:0,face:0};TILE[id]=ti;return id};
  addStar('End Portal','#39d4c4');
  addStar('End Gateway','#a77be0');
  addPlant('Chorus Plant',ti=>{dot(ti,5,0,6,16,'#7c4a8a');dot(ti,6,2,2,4,'#9e6cb0');dot(ti,8,9,2,4,'#5a2f66')});
  addPlant('Chorus Flower',ti=>{dot(ti,3,3,10,10,'#9e6cb0');dot(ti,5,5,6,6,'#f0e2f7');dot(ti,7,7,2,2,'#5a2f66')});
  addPlant('End Rod',ti=>{dot(ti,7,2,2,13,'#f5f2ea');dot(ti,6,13,4,3,'#9e6cb0')});
  const eyeId=names.length;ITEM[eyeId]={type:'Gem',colour:'Eye of Ender',c:0x27b59a};names.push('Eye of Ender');
  if(N('Amethyst Shard')>0&&N('Emerald')>0)CRAFTED.push([eyeId,1,[[N('Amethyst Shard'),N('Emerald')]]]);
  // 1.8 Weather, freezing & fire blocks (appended last so saved world IDs never shift)
  const snowLayerId=names.length;names.push('Snow Layer');SHAPE[snowLayerId]={base:19,kind:'carpet',off:0,face:0};TILE[snowLayerId]=19;
  addPlant('Fire',ti=>{
    const r=rng(943);
    for(let x=0;x<16;x++)for(let y=0;y<16;y++){
      const dist=Math.abs(x-7.5)+y*.22;
      if(y>3&&dist<7.5+(r()-.5)*2.2){
        g.fillStyle=y>11?'#fff08a':y>7?'#ffa524':'#e34b19';
        g.fillRect((ti&15)*16+x,(ti>>4)*16+y,1,1);
      }
    }
  });
  addBlock('Ice','9ec4f7','tube');
  void pId;
}

function gearIcon(g,id){
  const [kind,t]=GEAR[id];
  if(isTool(id)){g.fillStyle='#6b4a28';for(let i=0;i<9;i++)g.fillRect(2+i,13-i,2,2)}
  g.fillStyle=['#c08a4a','#70747c','#eef2f6','#5ee6dc','#f5cf3a'][t-1];for(const r of SHAPES[kind])g.fillRect(...r);
}
RECIPES.push(...CRAFTED);
// Flowers make dye
for(const [flower,colour] of [['Poppy','Red'],['Dandelion','Yellow'],['Cornflower','Blue'],['Blue Orchid','Light Blue'],['Allium','Magenta'],['Oxeye Daisy','Light Gray'],['White Tulip','White'],['Orange Tulip','Orange'],['Pink Tulip','Pink']])
  RECIPES.push([names.indexOf(colour+' Dye'),1,[[names.indexOf(flower)]]]);
let grid=[],size=2,sel=0;
// Cut away empty rows and columns so a pattern can sit anywhere in the grid
function shape(){
  const at=grid.map((v,i)=>v?[i/size|0,i%size]:null).filter(Boolean);
  if(!at.length)return '';
  const r=at.map(c=>c[0]),c=at.map(c=>c[1]),out=[];
  for(let y=Math.min(...r);y<=Math.max(...r);y++)out.push(grid.slice(y*size+Math.min(...c),y*size+Math.max(...c)+1).map(v=>v||0));
  return JSON.stringify(out);
}
const match=()=>{const k=shape();return RECIPES.find(r=>JSON.stringify(r[2])===k)};
const used=i=>grid.filter(v=>v==i).length;
const enough=()=>grid.every(v=>!v||have(v)>=used(v));
function craft(){
  const r=match();if(!r||!enough())return;
  for(const v of grid)if(v)add(v,-1);
  add(r[0],r[1]);if(!enough())grid=[];
  changed();drawCraft();
}
// Fill the grid from the recipe book
function fill(r){
  if(r[2].length>size||r[2][0].length>size)return;
  grid=[];r[2].forEach((row,y)=>row.forEach((v,x)=>grid[y*size+x]=v));
  if(!enough())grid=[];
  drawCraft();
}
function button(text,fn,off){
  const e=document.createElement('button');e.textContent=text;e.onclick=fn;
  if(off)e.style.opacity=.4;
  $('m').append(e);
}
function panel(title){
  for(const k in held)held[k]=false;
  $('m').textContent=title;$('m').style.display='block';
  button('Close',()=>{$('m').style.display='none';flushSave()});
}
function drawCraft(){
  const top=$('m').scrollTop;
  panel(size==3?'Workbench (3x3)':'Bag (2x2). Use a workbench for bigger recipes.');
  const g=document.createElement('div');g.style.cssText='display:grid;gap:4px;width:'+size*68+'px;margin:8px auto;grid-template-columns:repeat('+size+',1fr)';
  for(let i=0;i<size*size;i++){
    const e=slot(grid[i],0,()=>{if(grid[i])grid[i]=0;else if(sel&&have(sel)>used(sel))grid[i]=sel;drawCraft()});
    e.style.cssText='width:64px;height:56px';
    g.append(e);
  }
  $('m').append(g);
  label2('Armor (tap to take off). Defence: '+defence());
  const rack=document.createElement('div');rack.className='slots';
  for(const k of SLOTS){const id=worn[k],e=slot(id,0,()=>{if(id){add(id,1);delete worn[k];changed();drawCraft()}});if(!id)e.textContent=k;rack.append(e)}
  $('m').append(rack);
  if(DEFENCE[sel]&&have(sel))button('Wear '+names[sel],()=>{const k=GEAR[sel][0];if(worn[k])add(worn[k],1);worn[k]=sel;add(sel,-1);sel=0;grid=[];changed();drawCraft()});
  const r=match(),ok=r&&enough();
  button(r?'Craft '+names[r[0]]+' x'+r[1]:'No matching pattern',craft,!ok);
  button('Clear grid',()=>{grid=[];drawCraft()});
  label2('Tap an item, then tap grid squares. Tap a filled square to empty it.');
  const extra=sync();
  label2('Inventory: tap a stack, then another slot to move it. Bottom row is the hotbar.'+(extra?' '+extra+' more items are stored safely until slots free up.':''));
  const list=document.createElement('div');list.style.cssText='display:grid;grid-template-columns:repeat(9,minmax(0,1fr));gap:2px;margin:8px auto;max-width:420px';
  // Rows 2-4 first, hotbar last
  for(let n=0;n<36;n++){const i=(n+9)%36,it=layout[i];
    const e=slot(it?.id,it?.n,()=>{
      if(moving!==null&&moving!=i){moveStack(moving,i);moving=null;sel=0;changed()}
      else{moving=it&&moving===null?i:null;sel=moving===null?0:it.id}
      drawCraft()});
    e.style.cssText='width:100%;height:40px'+(i<9?';margin-top:6px':'');
    if(moving===i)e.className='slot on';
    list.append(e)}
  $('m').append(list);
  if(moving!==null)button('Split stack in half',()=>{splitStack(moving);moving=null;sel=0;changed();drawCraft()});
  if(sel)label2('Selected: '+names[sel]);
  label2('Recipe book (tap to fill the grid)');
  for(const r of RECIPES){
    const fits=r[2].length<=size&&r[2][0].length<=size;
    button(names[r[0]]+': '+r[2].map(row=>row.map(v=>v?names[v]:'–').join(' | ')).join(' / ')+(fits?'':' (workbench)'),()=>fill(r),!fits);
  }
  $('m').scrollTop=top;
}
function label2(t){const e=document.createElement('p');e.textContent=t;$('m').append(e)}
function bag(table){
  if(creative&&table!==true){
    panel('All blocks and tools: tap to hold (armor: tap to wear)');
    const list=document.createElement('div');list.className='slots';
    for(const id of ALL())list.append(slot(id,0,()=>{if(DEFENCE[id])worn[GEAR[id][0]]=id;else pick=id;$('m').style.display='none';label()}));
    $('m').append(list);return;
  }size=table===true?3:2;grid=[];sel=0;moving=null;drawCraft()}
function furnace(){
  panel('Furnace: 1 coal, coal ore, or planks per item, 8 seconds each. Waiting: '+jobs.length);
  const coalId=names.indexOf('Coal'),fuel=coalId>0&&have(coalId)?coalId:have(17)?17:7;
  const list=[
    ['Smelt sand into glass',6,12],
    ['Smelt iron ore into an ingot',18,21],
    ['Smelt Deepslate Iron Ore into Iron ingot',names.indexOf('Deepslate Iron Ore'),21],
    ...[['Raw Iron','Iron ingot'],['Raw Gold','Gold Ingot'],['Raw Copper','Copper Ingot'],
        ['Copper Ore','Copper Ingot'],['Deepslate Copper Ore','Copper Ingot'],
        ['Gold Ore','Gold Ingot'],['Deepslate Gold Ore','Gold Ingot'],
        ['Cobbled Deepslate','Deepslate'],
        ['Deepslate Bricks','Cracked Deepslate Bricks'],
        ['Deepslate Tiles','Cracked Deepslate Tiles'],
        ['Ancient Debris','Netherite Scrap']].map(([a,b])=>['Smelt '+a+' into '+b,names.indexOf(a),names.indexOf(b)])
  ].filter(([,f,t])=>f>0&&t>0);
  for(const [text,from,to] of list){
    const ok=have(from)&&have(fuel);
    button(text,()=>{if(ok){add(from,-1);add(fuel,-1);jobs.push({to,left:8});changed();furnace()}},!ok);
  }
}
// Chests keep item counts; each stack-sized pile is shown as one slot and moves on its own
const piles=map=>Object.entries(map).flatMap(([id,n])=>{const max=stackMax(+id),out=[];for(;n>0;n-=max)out.push({id:+id,n:Math.min(n,max)});return out});
function toBag(c,id,n){n=Math.min(n,c[id]||0);add(id,n);c[id]-=n;if(c[id]<=0)delete c[id]}
function toChest(c,i){const it=layout[i];if(!it)return;c[it.id]=(c[it.id]||0)+it.n;add(it.id,-it.n);layout[i]=null}
function chest(k){
  const c=chests[k]||(chests[k]={});
  const top=$('m').scrollTop;
  panel('Chest: tap a stack to move it');
  const row=()=>{const e=document.createElement('div');e.className='slots';$('m').append(e);return e};
  const box=row();
  for(const it of piles(c))box.append(slot(it.id,it.n,()=>{toBag(c,it.id,it.n);changed();chest(k)}));
  label2('Your items');
  const mine=row();
  if(creative)for(const i of ALL())mine.append(slot(i,inv[i]||999,()=>{c[i]=(c[i]||0)+64;chest(k);saveSoon()}));
  else{sync();layout.forEach((it,i)=>{if(it)mine.append(slot(it.id,it.n,()=>{toChest(c,i);changed();chest(k)}))})}
  $('m').scrollTop=top;
}

let handKey='',swing=0;
// 3D models for inventory icons and the held item, built from the game's own textures
const packItems={};
const flatMat=new THREE.MeshBasicMaterial({vertexColors:true}),blockMat=new THREE.MeshBasicMaterial({map:tex,vertexColors:true,alphaTest:.5,side:THREE.DoubleSide});
const view=new THREE.WebGLRenderer({canvas:$('hand'),alpha:true,antialias:true});view.setSize(256,256,false);
const studio=new THREE.Scene(),lens=new THREE.OrthographicCamera(-.85,.85,.85,-.85,.1,10);lens.position.z=3;
// The four items that only had names before
const PICTURES={9:[['#8a6234',[[3,12,2,2],[5,10,2,2],[7,8,2,2],[9,6,2,2],[11,4,2,2]]]],21:[['#d8dde2',[[4,6,10,3],[2,9,10,3]]],['#9aa3ad',[[2,11,10,1]]]],
  23:[['#d8322c',[[3,5,10,8],[4,13,8,1]]],['#5a3a1e',[[7,2,2,3]]]],26:[['#c9505a',[[3,4,9,8],[5,12,7,2]]],['#f0d9d0',[[5,6,3,3]]]]};
function geo(pos,col,uv){
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  if(uv)g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.center();return g;
}
// Turn a 16x16 picture into a slab of little cubes, one pixel thick
function extrude(c){
  const d=c.getContext('2d').getImageData(0,0,16,16).data,on=(x,y)=>x>=0&&x<16&&y>=0&&y<16&&d[(x+16*y)*4+3]>127,pos=[],col=[];
  for(let x=0;x<16;x++)for(let y=0;y<16;y++){if(!on(x,y))continue;const o=(x+16*y)*4;
    for(const [n,light,q] of FACES){if(!n[2]&&on(x+n[0],y-n[1]))continue;
      for(const i of [0,1,2,0,2,3]){pos.push((x+q[i][0])/16,(15-y+q[i][1])/16,q[i][2]*1.5/16);col.push(d[o]/255*light,d[o+1]/255*light,d[o+2]/255*light)}}}
  return new THREE.Mesh(geo(pos,col),flatMat);
}
function model(id){
  const kind=SHAPE[id]&&SHAPE[id].kind,flat=GEAR[id]||ITEM[id]||PICTURES[id]||kind=='plant'||kind=='torch'||!id;
  if(id&&flat){
    const c=document.createElement('canvas');c.width=c.height=16;const g=c.getContext('2d');
    if(packItems[id])g.drawImage(packItems[id],0,0);
    else if(GEAR[id])gearIcon(g,id);else if(ITEM[id])itemIcon(g,id);
    else if(PICTURES[id])for(const [colour,rects] of PICTURES[id]){g.fillStyle=colour;for(const r of rects)g.fillRect(...r)}
    else{const t=T(id);g.drawImage(atlas,(t&15)*16,(t>>4)*16,16,16,0,0,16,16)}
    const m=extrude(c);m.userData.flat=true;return m;
  }
  const pos=[],col=[],uv=[];
  const list=!id?[[.35,0,.35,.65,1,.65]]:SHAPE[id]?boxes(id,0,H+5,0):[[0,0,0,1,1,1]];
  for(const b of list)for(const [d,light,q] of FACES){
    const t=id==1&&!d[1]?23:id==1&&d[1]<0?2:id==4&&d[1]?24:T(id);
    for(const i of [0,1,2,0,2,3]){
      const c=[0,1,2].map(a=>q[i][a]?b[a+3]:b[a]);pos.push(...c);
      if(id){col.push(light,light,light);uv.push(((t&15)+.02+(d[0]?c[2]:c[0])*.96)/16,(63-(t>>4)+.02+(d[1]?c[2]:c[1])*.96)/64)}
      else col.push(.85*light,.63*light,.48*light);
    }
  }
  return new THREE.Mesh(geo(pos,col,id?uv:null),id?blockMat:flatMat);
}
function shoot(m){studio.add(m);view.render(studio,lens);studio.remove(m)}
const iconCache={};let iconScratch=null,iconQueue=[],iconQueued=new Set(),iconPending=new Map(),iconPump=false;
function renderIconUrl(id){
  if(!iconScratch){iconScratch=document.createElement('canvas');iconScratch.width=iconScratch.height=48}
  const m=model(id);m.rotation.set(m.userData.flat?0:.52,m.userData.flat?0:Math.PI/4,0);shoot(m);m.geometry.dispose();
  const g=iconScratch.getContext('2d');g.clearRect(0,0,48,48);g.drawImage($('hand'),0,0,48,48);
  const url=iconScratch.toDataURL();iconCache[id]=url;return url;
}
function flushIcons(){
  iconPump=false;
  const start=performance.now();
  while(iconQueue.length&&performance.now()-start<4){
    const id=iconQueue.shift();iconQueued.delete(id);
    const url=iconCache[id]||renderIconUrl(id);
    const list=iconPending.get(id);
    if(list){for(const el of list){el.src=url;el.style.visibility='visible'}iconPending.delete(id)}
  }
  if(iconQueue.length){iconPump=true;requestAnimationFrame(flushIcons)}
  else handKey=null;
}
function icon(id){
  const img=document.createElement('img');img.width=img.height=32;img.decoding='async';img.alt='';
  const url=iconCache[id];
  if(url){img.src=url;return img}
  img.style.visibility='hidden';
  let list=iconPending.get(id);if(!list)iconPending.set(id,list=[]);list.push(img);
  if(!iconQueued.has(id)){iconQueued.add(id);iconQueue.push(id)}
  if(!iconPump){iconPump=true;requestAnimationFrame(flushIcons)}
  return img;
}
let held3d=null;
function drawHand(dt){
  const id=have(pick)?pick:0;
  if(String(id)!==handKey){
    handKey=String(id);if(held3d)held3d.geometry.dispose();
    held3d=model(id);
    if(!id)held3d.rotation.set(.5,.4,.7);else if(held3d.userData.flat)held3d.rotation.set(0,-.6,0);else held3d.rotation.set(.35,.75,0);
    shoot(held3d);
  }
  swing=held.br||swing%Math.PI>.1?swing+dt*12:0;
  $('hand').style.transform='rotate('+(-Math.sin(swing%Math.PI)*55)+'deg)';
}
const usePlace=()=>{swing=.2;place()};
$('pl').onclick=usePlace;
let hull,sprint=false,sneak=false;
const toggles=()=>{$('spr').style.background=sprint?'#4a8f3c':'';$('cr').style.background=sneak?'#4a8f3c':''};
$('spr').onclick=()=>{sprint=!sprint;sneak=false;toggles()};
$('cr').onclick=()=>{sneak=!sneak;sprint=false;toggles()};
$('fly').onclick=()=>{flying=!flying;p.vy=0};
const KEYS={KeyW:'f',KeyS:'k',KeyA:'l',KeyD:'r',Space:'j',ShiftLeft:'dn',KeyR:'run'};
document.addEventListener('keydown',e=>{
  if(!current||e.target.tagName==='INPUT')return;
  if(KEYS[e.code]){held[KEYS[e.code]]=true;e.preventDefault()}
  else if(e.code==='KeyE'){if($('m').style.display==='block'){$('m').style.display='none';flushSave()}else{document.exitPointerLock();bag()}}
  else if(e.code==='Escape'&&$('m').style.display==='block'){$('m').style.display='none';flushSave()}
  else if(e.code==='KeyF'&&creative){flying=!flying;p.vy=0}
  else if(e.code==='KeyM'){flushSave();document.exitPointerLock();menu()}
  else if(/^Digit[1-9]$/.test(e.code)){const b=$('bar').children[+e.code[5]-1];if(b)b.click()}
});
document.addEventListener('keyup',e=>{if(KEYS[e.code])held[KEYS[e.code]]=false});
const locked=()=>document.pointerLockElement===cv;
document.addEventListener('mousemove',e=>{if(!locked())return;p.yaw-=e.movementX*.0025;p.pitch=Math.max(-1.5,Math.min(1.5,p.pitch-e.movementY*.0025))});
document.addEventListener('mousedown',e=>{if(!locked())return;if(e.button===0){held.br=true;strike()}if(e.button===2)usePlace()});
document.addEventListener('mouseup',e=>{if(e.button===0&&locked())held.br=false});
document.addEventListener('contextmenu',e=>e.preventDefault());
$('bag').onclick=bag;
$('eat').onclick=()=>{const meals={26:8,[N('Bread')]:5,23:4,[N('Raw Fish')]:3},f=meals[pick]&&have(pick)?pick:[26,N('Bread'),N('Raw Fish'),23].find(have);if(f&&food<20){add(f,-1);food=Math.min(20,food+meals[f]);changed()}};

let worlds=read('worlds')||[];
// Carry over the world from the previous version
if(!worlds.length){const old=read('world2');
  if(old&&write('w_1',{...old,...read('items')}))write('worlds',worlds=[{id:'1',name:'My World'}])}
function openWorld(id){
  if(!ready)return;
  const d=read('w_'+id)||{};
  clearMobs();Object.keys(meshes).forEach(unload);job=null;queue.clear();touched.clear();dirtyLight.clear();prepared.clear();creativeInvReady=false;
  dim=(d.dim==='nether'||d.dim==='end')?d.dim:'overworld';
  dimStore=d.dimStore||{overworld:{edits:d.edits||{},chests:d.chests||{},flows:d.flows||{},signs:d.signs||{},waterlogged:d.waterlogged||{}},nether:{edits:{},chests:{},flows:{},signs:{},waterlogged:{}},end:{edits:{},chests:{},flows:{},signs:{},waterlogged:{}}};
  if(!dimStore.end)dimStore.end={edits:{},chests:{},flows:{},signs:{},waterlogged:{}};
  const act=dimStore[dim]||(dimStore[dim]={edits:{},chests:{},flows:{},signs:{},waterlogged:{}});
  inv=d.inv||{};worn=d.worn||{};signs=act.signs||d.signs||{};jobs=d.jobs||[];layout=d.layout||Array(36).fill(null);hot=0;moving=null;creative=!!d.creative;flying=false;pick=1;$('fly').style.display=$('dn').style.display=creative?'block':'none';chests=act.chests||d.chests||{};hp=d.hp||20;food=d.food??20;clock=d.clock||20;
  tall=d.seed===undefined||!!d.tall;SEA=tall?22:9;
  // Worlds made from v0.25 are 128 blocks tall; older worlds keep their own height and terrain
  high=d.seed===undefined||!!d.high;lush=d.seed===undefined||!!d.lush;variety=d.seed===undefined||!!d.variety;H=high?128:64;if(high)SEA=48;
  ALL_SECTIONS.length=0;for(let n=0;n<H>>4;n++)ALL_SECTIONS.push(n);
  flows=act.flows||d.flows||{};waterlogged=act.waterlogged||d.waterlogged||{};wake.clear();Object.keys(flows).forEach(k=>wake.add(k));
  ravines=d.seed===undefined||!!d.ravines;biomes=d.seed===undefined||!!d.biomes;structures=d.seed===undefined||!!d.structures;xp=d.xp||0;wear=d.wear||{};breath=15;bed=d.bed||null;
  if(d.seed!==undefined){edits=act.edits||d.edits||{};setSeed(d.seed)}else{dim='overworld';dimStore={overworld:{edits:{},chests:{},flows:{},signs:{},waterlogged:{}},nether:{edits:{},chests:{},flows:{},signs:{},waterlogged:{}},end:{edits:{},chests:{},flows:{},signs:{},waterlogged:{}}};waterlogged={};generate()}
  if(d.pos){[p.x,p.y,p.z,p.yaw]=d.pos;p.vy=0}else spawn();
  for(const a of d.animals||[])if(KINDS[a.n])spawnAnimal(KINDS[a.n],a);
  current=id;$('menu').style.display=$('m').style.display='none';label();buildAll();save();
}
function createWorld(name,mode){
  if(!ready)return;
  const id=String(Date.now());
  worlds.push({id,name:name.trim()||'World '+(worlds.length+1)});
  write('worlds',worlds);if(mode)write('w_'+id,{creative:true});openWorld(id);
}
function menu(to){
  save();lastWorld=current||lastWorld;current=null;for(const k in held)held[k]=false;
  page=typeof to=='string'?to:'main';
  const outer=$('menu');outer.textContent='';outer.style.display='block';outer.style.padding='16px';outer.scrollTop=0;
  const box=document.createElement('div');box.style.cssText='max-width:420px;margin:0 auto';outer.append(box);
  const add=(tag,text,fn,into=box)=>{const e=document.createElement(tag);e.textContent=text;e.onclick=fn;
    e.style.cssText='position:static;display:block;width:100%;height:auto;min-height:44px;margin:6px 0;font-size:16px';into.append(e);
    const icon=(tag=='button'||tag=='h2')&&MENU_ART.find(([r])=>r.test(text));
    if(icon){if(/^(Rename|Delete)$/.test(text))face(e,icon[1],text,22);else e.insertAdjacentHTML('afterbegin',art(icon[1],tag=='h2'?30:22)+' ')}
    return e};
  const go=(text,where)=>add('button',text,()=>menu(where));
  const row=()=>{const r=document.createElement('div');r.style.cssText='display:flex;gap:8px';box.append(r);return r};
  const onOff=v=>v?'ON':'OFF';
  add('h2',page=='main'?'Pixeledcraft v0.43.1':page[0].toUpperCase()+page.slice(1));
  if(saveFailed)add('p','Storage is full: the last save failed. Delete a world.');
  if(page=='main'){
    const last=worlds.find(w=>w.id===lastWorld);
    if(last)add('button','Continue: '+last.name,()=>openWorld(last.id));
    const grid=document.createElement('div');grid.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:0 10px';box.append(grid);
    for(const [text,name] of [['Worlds','world'],['Graphics','graphics'],['Sounds','sound'],['Gameplay','sword'],['Controls','keys']]){
      const e=add('button','',()=>menu(text.toLowerCase()),grid);e.innerHTML=art(name,48)+'<br>'+text;e.style.padding='12px 0';
      if(name=='world')e.style.gridColumn='span 2'}
    return;
  }
  if(page=='worlds'){
    if(!ready){add('p','Loading saves…');go('Back','main');return}
    go('+ New world','create');
    if(!worlds.length)add('p','No saved worlds yet.');
    for(const w of worlds){
      const r=row(),mode=read('w_'+w.id)?.creative?'Creative':'Survival';
      add('button',w.name+' ('+mode+')',()=>openWorld(w.id),r).style.flex='3';
      add('button','Rename',()=>{
        const e=document.createElement('input');e.value=w.name;e.maxLength=24;e.style.cssText='flex:3;user-select:text';
        r.textContent='';r.append(e);add('button','Save',()=>{w.name=e.value.trim()||w.name;write('worlds',worlds);menu('worlds')},r).style.flex='1';e.focus();
      },r).style.flex='1';
      let armed=false;
      const del=add('button','Delete',()=>{
        if(!armed){armed=true;del.textContent='Sure?';return}
        worlds=worlds.filter(o=>o!==w);write('worlds',worlds);drop('w_'+w.id);saveFailed=false;menu('worlds');
      },r);del.style.flex='1';
    }
  }else if(page=='create'){
    const input=add('input','');input.placeholder='New world name';input.maxLength=24;input.style.userSelect='text';
    add('button','Create survival world',()=>createWorld(input.value||''));
    add('button','Create creative world',()=>createWorld(input.value||'',true));
    go('Back','worlds');return;
  }else if(page=='graphics'){
    add('button','Resolution: '+['Auto','Low','Medium','High'][quality],()=>{quality=(quality+1)%4;keep('quality',quality);applyQuality();menu(page)});
    add('button','Shaders: '+onOff(fancy),()=>{fancy=!fancy;U.uFx.value=fancy?1:0;keep('shaders',fancy?'on':'off');menu(page)});
    add('button','Sun shadows: '+onOff(shadows),()=>{shadows=!shadows;keep('shadows',shadows?'on':'off');menu(page)});
    add('button','FPS counter: '+onOff(showFps),()=>{showFps=!showFps;keep('fps',showFps?'on':'off');menu(page)});
    add('button','Load texture pack (.zip)',pickPack);
    add('button','Remove texture pack',()=>{localStorage.removeItem('pack');location.reload()});
  }else if(page=='sounds'){
    for(const name in volume){
      const label=add('p',name+' volume: '+volume[name]+'%'),e=add('input','');
      e.type='range';e.min=0;e.max=100;e.step=5;e.value=volume[name];
      e.oninput=()=>{volume[name]=+e.value;label.textContent=name+' volume: '+e.value+'%';keep('volume',JSON.stringify(volume))};
    }
    add('button','Test sound',()=>sfx('xp'));
  }else if(page=='gameplay'){
    add('button','Difficulty: '+LEVELS[difficulty],()=>{difficulty=(difficulty+1)%4;keep('difficulty',difficulty);menu(page)});
  }else{
    for(const line of ['WASD: move','Space: jump or fly up','Shift: crouch or fly down','R: sprint','Left click: break or attack','Right click: place or use','E: inventory','1-9: hotbar','F: fly (creative)','T or /: commands','F3: debug screen','M: menu'])add('p',line).style.cssText='margin:4px 0';
  }
  go('Back','main');
}
const applyQuality=()=>{const d=devicePixelRatio||1;ren.setPixelRatio([Math.min(1.5,d),.75,1,Math.min(2,d)][quality]);ren.setSize(innerWidth,innerHeight)};
addEventListener('keydown',e=>{if(e.key=='Escape'&&!current&&page!='main')menu(page=='create'?'worlds':'main')});
$('nw').onclick=()=>{flushSave();menu()};
// Texture packs: reads a Java Edition resource pack zip that the player picks
const ALIAS={grass:'grass_block_side',soil:'dirt',wood:'oak_log',leaves:'oak_leaves',planks:'oak_planks',workbench:'crafting_table_front',furnace:'furnace_front',water:'water_still',lava:'lava_still',cactus:'cactus_side',block_of_lapis_lazuli:'lapis_block',lapis_lazuli_ore:'lapis_ore',deepslate_lapis_lazuli_ore:'deepslate_lapis_ore',block_of_quartz:'quartz_block_side',quartz_block:'quartz_block_side',basalt:'basalt_side',magma_block:'magma',podzol:'podzol_side',mycelium:'mycelium_side',dirt_path:'dirt_path_top',ancient_debris:'ancient_debris_side',young_wheat_1:'wheat_stage1',young_wheat_2:'wheat_stage3',young_wheat_3:'wheat_stage5',ripe_wheat:'wheat_stage7',raw_meat:'porkchop',redstone_dust:'redstone',nether_quartz:'quartz'};
const texName=n=>{let k=n.toLowerCase().replace(/ /g,'_').replace('waxed_','');k=ALIAS[k]||k.replace(/^block_of_(.*)/,'$1_block');
  return k.replace(/^wood_(?=pickaxe|sword|axe|shovel|hoe)/,'wooden_').replace(/^gold_(?=pickaxe|sword|axe|shovel|hoe|helmet|chestplate|leggings|boots)/,'golden_')};
// Calls use(file, draw) once for every texture the game knows about
function eachTexture(use){
  names.forEach((n,id)=>{
    if(!n||!id)return;const q=SHAPE[id],kind=q&&q.kind,key=texName(n);
    if(GEAR[id]||ITEM[id]||PICTURES[id])return use('item/'+key,{item:id});
    if(kind=='door')return use('block/'+key+(q.top?'_top':'_bottom'),{tile:TILE[id],clear:true});
    if(kind&&kind!='plant'&&kind!='torch')return;
    const clearIt=!!kind||/Glass/.test(n);
    if(id==1){use('block/grass_block_top',{tile:1});use('block/grass_block_side',{tile:23});return}
    if(id==4)use('block/oak_log_top',{tile:24});
    use('block/'+key,{tile:T(id),clear:clearIt});
    // Blocks whose top, bottom or sides differ from the main picture
    if(!kind&&id!=4){const base=key.replace(/_(front|side|top)$/,'');
      use('block/'+base+'_top',{face:[id,'top']});use('block/'+base+'_bottom',{face:[id,'bottom']});
      if(/_front$/.test(key))use('block/'+base+'_side',{face:[id,'side']});}
  });
}
PICTURES[N('Fishing Rod')]=[['#8a6234',[[3,12,2,2],[5,10,2,2],[7,8,2,2],[9,6,2,2],[11,4,2,2]]],['#dddddd',[[13,5,1,8]]]];
const FACE={};let spare=1023;
function applyPack(files){
  eachTexture((file,to)=>{
    if(!files[file])return;const img=new Image();
    img.onload=()=>{
      const c=document.createElement('canvas');c.width=c.height=16;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
      const draw=()=>g.drawImage(img,0,0,img.width,img.width,0,0,16,16);draw();
      const tint=/grass_block_top|short_grass|fern|sugar_cane/.test(file)?'#91bd59':/spruce_leaves/.test(file)?'#619961':/birch_leaves/.test(file)?'#80a755':/(oak|jungle|acacia|mangrove)_leaves/.test(file)&&!/pale/.test(file)?'#77ab2f':/water/.test(file)?'#3f76e4':'';
      if(tint){g.globalCompositeOperation='multiply';g.fillStyle=tint;g.fillRect(0,0,16,16);g.globalCompositeOperation='destination-in';draw()}
      if(to.face){const [id,k]=to.face,F=FACE[id]||(FACE[id]={}),n=F[k]??spare--;F[k]=n;
        atlas.getContext('2d').drawImage(c,(n&15)*16,(n>>4)*16);
        if(k=='top'&&/_log_top|_stem_top|pillar_top/.test(file))F.bottom=n;if(current)buildAll()}
      else if(to.item)packItems[to.item]=c;
      else{const a=atlas.getContext('2d'),x=(to.tile&15)*16,y=(to.tile>>4)*16;if(to.clear)a.clearRect(x,y,16,16);a.drawImage(c,x,y)}
      tex.needsUpdate=true;for(const k in iconCache)delete iconCache[k];iconQueue.length=0;iconQueued.clear();iconPending.clear();handKey=null;
    };
    img.src=files[file];
  });
}
async function readPack(file){
  const buf=await file.arrayBuffer(),d=new DataView(buf),u16=o=>d.getUint16(o,true),u32=o=>d.getUint32(o,true);
  let end=buf.byteLength-22;while(end>=0&&u32(end)!=0x06054b50)end--;
  if(end<0)throw new Error('Not a zip file');
  const wanted=new Set();eachTexture(f=>wanted.add(f));
  const out={};let o=u32(end+16);
  for(let i=u16(end+10);i>0;i--){
    const method=u16(o+10),size=u32(o+20),len=u16(o+28),at=u32(o+42),path=new TextDecoder().decode(new Uint8Array(buf,o+46,len));
    o+=46+len+u16(o+30)+u16(o+32);
    const m=path.match(/assets\/minecraft\/textures\/(block|item)s?\/([a-z0-9_]+)\.png$/);
    if(!m||!wanted.has(m[1]+'/'+m[2]))continue;
    let data=new Blob([new Uint8Array(buf,at+30+u16(at+26)+u16(at+28),size)]);
    if(method==8)data=await new Response(data.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob();
    const bmp=await createImageBitmap(new Blob([data],{type:'image/png'})),c=document.createElement('canvas');c.width=c.height=16;
    const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(bmp,0,0,bmp.width,bmp.width,0,0,16,16);
    out[m[1]+'/'+m[2]]=c.toDataURL();
  }
  return out;
}
function pickPack(){
  const i=document.createElement('input');i.type='file';i.accept='.zip,application/zip';
  i.onchange=async()=>{
    try{
      const files=await readPack(i.files[0]),n=Object.keys(files).length;
      if(!n)return alert('No matching textures found in that zip');
      applyPack(files);
      try{localStorage.setItem('pack',JSON.stringify(files))}catch(e){alert('Loaded, but too big to remember after closing')}
      alert('Loaded '+n+' textures');
    }catch(e){alert('Could not load the pack: '+e.message)}
  };
  i.click();
}
try{const saved=JSON.parse(localStorage.getItem('pack'));if(saved)applyPack(saved)}catch(e){}
$('menu').style.background='linear-gradient(#0009,#0009),url('+(()=>{const c=document.createElement('canvas');c.width=c.height=64;
  const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(atlas,32,0,16,16,0,0,64,64);return c.toDataURL()})()+')';
setInterval(save,5000);
document.addEventListener('visibilitychange',save);
menu();
let last=performance.now();
// F3 debug screen and FPS counter
let debugOn=false,frames=0,since=performance.now(),fps=0,worst=0,slow=0,prevFrame=since,light=0,lightAt=0,borders,hitbox=false,boxes3=[],lines;
const hud=side=>{const e=document.createElement('pre');e.style.cssText='position:fixed;top:82px;'+side+':6px;margin:0;padding:4px 6px;background:#0008;color:#fff;font:12px/1.35 monospace;pointer-events:none;z-index:1;display:none';document.body.append(e);return e};
const dbgL=hud('left'),dbgR=hud('right'),fpsBox=hud('left');fpsBox.style.top='62px';
const gpu=(()=>{const g=ren.getContext(),x=g.getExtension('WEBGL_debug_renderer_info');return String(g.getParameter(x?x.UNMASKED_RENDERER_WEBGL:g.RENDERER)).slice(0,40)})();
function toggleDebug(){debugOn=!debugOn}
function debug(now){
  frames++;slow=Math.max(slow,now-prevFrame);prevFrame=now;
  const tick=now-since>=500;
  if(tick){fps=Math.round(frames*1000/(now-since));worst=slow;frames=slow=0;since=now}
  const on=!!current&&$('menu').style.display=='none';
  dbgL.style.display=dbgR.style.display=on&&debugOn?'block':'none';
  fpsBox.style.display=on&&showFps&&!debugOn?'block':'none';
  $('hp').style.display=on&&debugOn?'none':'';
  if(borders)borders.visible=on;
  if(lines){for(const l of lines)scene.remove(l);lines=null}
  if(on&&hitbox){lines=mobs.map(m=>{const b=new THREE.BoxHelper(m.mesh,0xffffff);scene.add(b);return b})}
  if(borders){borders.position.set((Math.floor(p.x)>>4)*16,0,(Math.floor(p.z)>>4)*16)}
  if(!on||!tick)return;
  const max=Math.min(1.5,devicePixelRatio||1),ratio=ren.getPixelRatio();
  const next=quality?ratio:fps<40?Math.max(.6,ratio-.2):fps>55?Math.min(max,ratio+.1):ratio;
  if(next!=ratio){ren.setPixelRatio(next);ren.setSize(innerWidth,innerHeight)}
  fpsBox.textContent=fps+' FPS';
  if(!debugOn)return;
  const x=Math.floor(p.x),y=Math.floor(p.y),z=Math.floor(p.z);
  if(now-lightAt>1000){lightAt=now;light=Math.round(lampLight(x>>4,z>>4)(x,Math.min(H-1,y+1),z)*14)}
  const deg=((-p.yaw*180/Math.PI+180)%360+360)%360-180;
  const dir=Math.abs(deg)<45?'south (+Z)':Math.abs(deg)>135?'north (-Z)':deg>0?'west (-X)':'east (+X)';
  const t=clock%240/240,hour=(6+t*24)%24,mem=performance.memory;
  dbgL.textContent=['Pixeledcraft v0.43.1 ('+(creative?'creative':'survival')+')',
    fps+' FPS, worst frame '+worst.toFixed(0)+' ms',
    'XYZ: '+[p.x,p.y,p.z].map(v=>v.toFixed(2)).join(' / '),
    'Block: '+x+' '+y+' '+z,
    'Chunk: '+(x>>4)+' '+(z>>4)+' ['+(x&15)+' '+(z&15)+']',
    'Facing: '+dir+' ('+deg.toFixed(1)+' / '+(-p.pitch*180/Math.PI).toFixed(1)+')',
    'Biome: '+(biomes?(typeof biomeNameAt==='function'?biomeNameAt(x,y,z):land(x,z).b):'classic'),
    'Block light: '+light+', sky: '+(openSky(x,y+1,z)?'open':'covered'),
    'Day '+(Math.floor(clock/240)+1)+', about '+String(Math.floor(hour)).padStart(2,'0')+':'+String(Math.floor(hour%1*60)).padStart(2,'0')+(storm?', raining/snowing':''),
    'Seed: '+seed,
    'Mobs: '+mobs.length,
    'F3+G borders, F3+B hitboxes, F3+A reload'].join('\n');
  const h=aim(),i=ren.info.render;
  dbgR.textContent=[innerWidth+'x'+innerHeight+' @'+ren.getPixelRatio(),gpu,
    mem?'Memory: '+(mem.usedJSHeapSize/1048576).toFixed(0)+' MB':'Memory: n/a',
    'Draw calls: '+i.calls,'Triangles: '+i.triangles,
    'Chunks: '+Object.keys(meshes).filter(k=>!/[wg]/.test(k)).length+' drawn, '+chunks.size+' in memory',
    h?'Target: '+(names[get(...h.c)]||get(...h.c))+'\n'+h.c.join(' '):'Target: none'].join('\n');
}
function chunkBorders(){
  if(borders){scene.remove(borders);borders=null;return}
  const v=[];for(let a=0;a<=16;a+=4)for(const [x,z] of [[a,0],[a,16],[0,a],[16,a]])v.push(x,0,z,x,H,z);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));
  borders=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0xffff00}));scene.add(borders);
}
// Captured first, so F3 combinations do not also move the player
let f3Down=false,f3Used=false;
addEventListener('keydown',e=>{
  if(e.code=='F3'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat){f3Down=true;f3Used=false}return}
  if(!f3Down||!['KeyG','KeyB','KeyA'].includes(e.code))return;
  e.preventDefault();e.stopImmediatePropagation();f3Used=true;
  if(e.repeat||!current)return;
  if(e.code=='KeyG')chunkBorders();else if(e.code=='KeyB')hitbox=!hitbox;else{Object.keys(meshes).forEach(unload);buildAll()}
},true);
addEventListener('keyup',e=>{if(e.code=='F3'){e.preventDefault();f3Down=false;if(!f3Used)toggleDebug()}},true);
addEventListener('blur',()=>f3Down=false);
const f3Button=document.createElement('button');f3Button.textContent='F3';f3Button.style.cssText='left:84px;top:12px;width:48px';
f3Button.onclick=toggleDebug;$('menu').before(f3Button);

// Commands: press T or / (or the / button)
const cmd=document.createElement('input');cmd.placeholder='/help';cmd.style.cssText='position:fixed;left:6px;right:6px;bottom:110px;z-index:4;display:none;height:36px;background:#000c;color:#fff;border:2px solid #aaa;font:14px monospace;user-select:text';
const say=document.createElement('div');say.style.cssText='position:fixed;left:8px;bottom:150px;z-index:4;background:#000a;color:#fff;padding:4px 8px;display:none;pointer-events:none';
let sayTimer;const tell=t=>{say.textContent=t;say.style.display='block';clearTimeout(sayTimer);sayTimer=setTimeout(()=>say.style.display='none',6000)};
function command(text){
  const [name,...a]=text.trim().replace(/^\//,'').split(/\s+/);
  if(name=='time')clock=a[0]=='night'?170:20;
  else if(name=='weather'){storm=a[0]=='rain'||a[0]=='thunder';thunder=a[0]=='thunder';flashTimer=thunder?.25:0;stormTime=200}
  else if(name=='tp'&&a.length==3&&a.every(v=>v!==''&&isFinite(v))){[p.x,p.y,p.z]=a.map(Number);p.vy=0}
  else if(name=='gamemode'){creative=a[0]=='creative';flying=false;$('fly').style.display=$('dn').style.display=creative?'block':'none'}
  else if(name=='give'){const n=+a[a.length-1]>0?Math.min(999,Math.floor(+a.pop())):1,id=names.findIndex(m=>m.toLowerCase()==a.join(' ').toLowerCase());
    if(id<1)return tell('No item called '+a.join(' '));add(id,n)}
  else if(name=='seed')return tell('Seed: '+seed);
  else if(name=='xp'&&+a[0]>0)xp+=Math.floor(+a[0]);
  else if(name=='nether')return travelDimension('nether');
  else if(name=='end')return travelDimension('end');
  else if(name=='overworld')return travelDimension('overworld');
  else return tell('/time day|night, /weather clear|rain|thunder, /tp x y z, /gamemode creative|survival, /give item [count], /seed, /xp n, /nether, /end, /overworld');
  label();showHp();save();tell('Done');
}
const openCmd=t=>{if(!current)return;for(const k in held)held[k]=false;document.exitPointerLock?.();cmd.style.display='block';cmd.value=t;cmd.focus()};
addEventListener('keydown',e=>{
  if(cmd.style.display=='block'){e.stopImmediatePropagation();
    if(e.key=='Enter'){command(cmd.value);cmd.style.display='none';cmd.blur()}else if(e.key=='Escape'){cmd.style.display='none';cmd.blur()}}
  else if(current&&(e.key=='t'||e.key=='/')&&e.target.tagName!='INPUT'){e.preventDefault();e.stopImmediatePropagation();openCmd('/')}
},true);
const cmdButton=document.createElement('button');cmdButton.textContent='/';cmdButton.style.cssText='left:140px;top:12px;width:48px';
cmdButton.onclick=()=>cmd.style.display=='block'?(command(cmd.value),cmd.style.display='none'):openCmd('/');
$('menu').before(cmdButton,cmd,say);

applyQuality();loadSaves();
for(const [id,name,label] of [['nw','menu','Menu'],['eat','food','Eat'],['fly','fly','Fly'],['dn','down','Down'],['spr','run','Sprint'],['cr','sneak','Crouch'],['j','jump','Jump'],['br','pick','Break'],['pl','block','Place or use'],['bag','bag','Inventory']])face(id,name,label);
$('eat').style.width='62px';face(f3Button,'debug','Debug screen',24);face(cmdButton,'chat','Commands',24);
function loop(now){
  debug(now);
  const dt=Math.min(.05,(now-last)/1000);last=now;
  if(!current){requestAnimationFrame(loop);return}
  const paused=$('m').style.display=='block';
  if(paused){if(!loop.wasPaused){loop.wasPaused=true;ren.render(scene,cam)}requestAnimationFrame(loop);return}
  loop.wasPaused=false;
  const f=(held.f?1:0)-(held.k?1:0),s=(held.r?1:0)-(held.l?1:0),feet=get(Math.floor(p.x),Math.floor(p.y+.2),Math.floor(p.z)),swim=liquid(feet),crouch=!flying&&(sneak||held.dn),run=!crouch&&(sprint||held.run)&&f>0&&food>6,afloat=riding()&&(swim||liquid(get(Math.floor(p.x),Math.floor(p.y-.3),Math.floor(p.z)))),under=names[get(Math.floor(p.x),Math.floor(p.y-.1),Math.floor(p.z))]||'',sp=(afloat?8:swim?2.5:crouch?1.6:run?7:4.5)*(/Soul Sand|^Mud$/.test(under)?.5:under=='Soul Soil'?.8:under=='Dirt Path'?1.25:/Ice$/.test(under)?1.4:1)*dt;
  if(under=='Magma Block'&&p.ground&&!crouch)hurt(2*dt);
  if(run&&!creative)hunger+=dt*2;
  const fov=run?83:75;if(Math.abs(cam.fov-fov)>.1){cam.fov+=(fov-cam.fov)*Math.min(1,dt*10);cam.updateProjectionMatrix()}
  // Crouching keeps you from walking off a ledge
  const safe=(x,z)=>!crouch||!p.ground||hits(x,p.y-.1,z);
  if(feet==16)hurt(8*dt);
  const dx=(-Math.sin(p.yaw)*f+Math.cos(p.yaw)*s)*sp,dz=(-Math.cos(p.yaw)*f-Math.sin(p.yaw)*s)*sp;
  if(!hits(p.x+dx,p.y,p.z)&&safe(p.x+dx,p.z))p.x+=dx;
  else if(p.ground&&!crouch&&!hits(p.x+dx,p.y+.55,p.z)){p.y+=.55;p.x+=dx}
  if(!hits(p.x,p.y,p.z+dz)&&safe(p.x,p.z+dz))p.z+=dz;
  else if(p.ground&&!crouch&&!hits(p.x,p.y+.55,p.z+dz)){p.y+=.55;p.z+=dz}
  if(held.j&&p.ground)p.vy=8;
  if(flying)p.vy=((held.j?1:0)-(held.dn?1:0))*7+24*dt;
  p.vy-=(swim?8:24)*dt;
  if(afloat){p.vy=swim?3:0}
  if(!hull){hull=new THREE.Mesh(new THREE.BoxGeometry(1.1,.35,1.6),new THREE.MeshBasicMaterial({color:0x8a6234}));scene.add(hull)}
  hull.visible=!!afloat;hull.position.set(p.x,p.y+.15,p.z);hull.rotation.y=p.yaw;
  if(swim){p.vy=Math.max(p.vy,-2);if(held.j)p.vy=4}p.ground=false;
  if(!hits(p.x,p.y+p.vy*dt,p.z))p.y+=p.vy*dt;else{p.ground=p.vy<0;if(p.vy<-13)hurt(Math.floor(-p.vy-12));p.vy=0}
  cam.position.set(p.x,p.y+(crouch?1.3:1.6),p.z);cam.rotation.set(p.pitch,p.yaw,0);dive(dt);
  world_tick(dt);mine(dt);
  stream();
  moveBits(dt);
  drawHand(dt);
  ren.render(scene,cam);requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
