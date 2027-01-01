// The same seed always gives the same land, so only your changes need saving
function rng(a){return ()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t^=t+Math.imul(t^t>>>7,61|t);return ((t^t>>>14)>>>0)/4294967296}}
const at=(x,y,z)=>(x&15)+16*((z&15)+16*y);
function chunk(cx,cz){
  const k=cx+','+cz;let c=chunks.get(k);
  if(!c){chunks.set(k,c=makeChunk(cx,cz))}
  return c;
}
let lx,lz,last16,epoch=0,rev=0;
const get=(x,y,z)=>{
  if(y<0)return 3;if(y>=H)return 0;
  const cx=x>>4,cz=z>>4;
  if(cx!==lx||cz!==lz){last16=chunk(cx,cz);lx=cx;lz=cz}
  return last16[at(x,y,z)];
};
let flows={},ravines=true;const wake=new Set();
const touched=new Map();
const AROUND=[[0,0,0],[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
const set=(x,y,z,v)=>{if(y>0&&y<H){rev++;chunk(x>>4,z>>4)[at(x,y,z)]=v;edits[x+','+y+','+z]=v;delete flows[x+','+y+','+z];
  prepared.clear();
  for(const [a,,c] of AROUND){const k=((x+a)>>4)+','+((z+c)>>4);let t=touched.get(k);if(!t)touched.set(k,t=new Set());
    for(const s of [(y-1)>>4,y>>4,(y+1)>>4])if(s>=0&&s<H>>4)t.add(s)}
  for(const [a,b,c] of AROUND)wake.add((x+a)+','+(y+b)+','+(z+c))}};
const liquid=v=>v==15||v==16, solid=v=>v&&!liquid(v);
// 2D Perlin noise: a random gradient at each grid corner, smoothly blended
function perlin(rand){
  const perm=Array.from({length:256},(_,i)=>i);
  for(let i=255;i>0;i--){const j=rand()*(i+1)|0;[perm[i],perm[j]]=[perm[j],perm[i]]}
  const fade=t=>t*t*t*(t*(t*6-15)+10),mix=(a,b,t)=>a+(b-a)*t;
  const grad=(X,Y,x,y)=>{const a=perm[(perm[X&255]+Y)&255]*Math.PI/128;return Math.cos(a)*x+Math.sin(a)*y};
  return (x,y)=>{
    const X=Math.floor(x),Y=Math.floor(y),fx=x-X,fy=y-Y,u=fade(fx);
    return mix(mix(grad(X,Y,fx,fy),grad(X+1,Y,fx-1,fy),u),mix(grad(X,Y+1,fx,fy-1),grad(X+1,Y+1,fx-1,fy-1),u),fade(fy));
  };
}
// Several layers of noise: big shapes first, then finer detail
const fbm=(n,x,z)=>n(x,z)+.5*n(x*2,z*2)+.25*n(x*4,z*4);
function setSeed(n){
  seed=n;epoch++;chunks.clear();lx=undefined;
  const r=rng(n);hill=perlin(r);warm=perlin(r);cave=perlin(r);depth=perlin(r);
}
const generate=()=>{edits={};setSeed(Math.random()*1e9|0)};
let biomes=true;
// Newer worlds: temperature, moisture and "continent" noise choose the biome and shape the land
function land(x,z){
  let t=Math.floor(SEA+3+Math.max(0,warm(x/70+9.3,z/70+4.7)-.05)*(high?130:70)+11*fbm(hill,x/24,z/24));
  const temp=warm(x/90,z/90),wet=depth(x/110+40,z/110-17),sea=hill(x/160+71,z/160+33);
  const ocean=Math.min(1,Math.max(0,(-.18-sea)*7)),river=Math.min(1,Math.max(0,(.04-Math.abs(cave(x/130-50,z/130+90)))/.025));
  let b=temp<-.15?(wet>0?'Taiga':'Snowy plains'):temp>.18?(wet>.12?'Jungle':wet<-.15?'Badlands':'Desert'):
    temp>.07&&wet<0?'Savanna':wet>.18?'Swamp':wet>0?'Forest':'Plains';
  if(b=='Swamp'&&t<SEA+7)t=SEA+(hill(x/7,z/7)>.08?-1:1);
  t=Math.round(t+(SEA-10-t)*ocean);
  if(river&&t>SEA-3)t=Math.round(t+(SEA-3-t)*river);
  if(t<=SEA&&ocean>.3)b='Ocean';else if(t<SEA&&river)b='River';else if(t<=SEA+1&&ocean>0)b='Beach';
  if(high&&t>SEA+22)b='Mountains';
  if(variety){
    const kind=warm(x/75-51,z/75+23);
    if(sea<-.36){b='Mushroom fields';t=SEA+2+Math.floor(3*depth(x/20,z/20))}
    else if(b=='Ocean')b=temp>.1?'Warm ocean':temp<-.1?'Frozen ocean':'Ocean';
    else if(b=='Forest')b=kind>.14?'Birch forest':kind<-.14?'Dark forest':wet<.06?'Flower forest':'Forest';
    else if(b=='Plains'&&t>SEA+9)b='Meadow';
    else if(b=='Snowy plains')b=t>SEA+9?'Grove':kind>.2?'Ice spikes':b;
    else if(b=='Taiga'&&kind>.18)b='Old growth taiga';
  }
  return {b,t:Math.max(4,Math.min(H-10,t))};
}
const SURFACE={'Mushroom fields':'Mycelium','Warm ocean':6,'Frozen ocean':'Gravel','Birch forest':1,'Dark forest':1,'Flower forest':1,Meadow:1,Grove:19,'Ice spikes':19,'Old growth taiga':'Podzol',Mountains:3,Taiga:1,'Snowy plains':19,Jungle:1,Badlands:'Red Sand',Desert:6,Savanna:1,Swamp:1,Forest:1,Plains:1,Ocean:'Gravel',River:6,Beach:6};
// Trees per chunk: [attempts, log, shortest trunk]
const TREES={'Birch forest':[9,'Birch Log',5],'Dark forest':[18,'Dark Oak Log',4],'Flower forest':[5,4,4],Meadow:[1,'Birch Log',4],Grove:[7,'Spruce Log',5],'Old growth taiga':[10,'Spruce Log',8],'Mushroom fields':[3,'Red Wool',3],'Ice spikes':[3,'Packed Ice',3],Taiga:[8,'Spruce Log',5],'Snowy plains':[1,'Spruce Log',4],Jungle:[14,'Jungle Log',6],Savanna:[2,'Acacia Log',4],Swamp:[3,4,3],Forest:[9,4,4],Plains:[1,4,4]};
const N=n=>names.indexOf(n);
const blockId=v=>typeof v=='string'?N(v):v;
// Stone turns to deepslate low down in tall worlds
const deep=(block,y)=>high&&block==3&&y<18?N('Deepslate'):block;
function makeChunk(cx,cz){
  const c=new Uint16Array(256*H),rand=rng(seed^Math.imul(cx,73856093)^Math.imul(cz,19349663));
  // Temperature noise picks snow, forest or desert
  const biome=(x,z)=>{if(biomes)return blockId(SURFACE[land(x,z).b]);const t=warm(x/40,z/40);return t<-.15?19:t>.15?6:1};
  const height=(x,z)=>biomes?land(x,z).t:Math.max(4,Math.min(H-8,Math.floor((tall?25+Math.max(0,warm(x/70+9.3,z/70+4.7)-.05)*70:12)+11*fbm(hill,x/24,z/24))));
  for(let i=0;i<16;i++)for(let j=0;j<16;j++){
    const x=cx*16+i,z=cz*16+j,t=height(x,z),m=biome(x,z);
    for(let y=0;y<=Math.max(t,SEA);y++){
      const r=rand();
      c[at(i,y,j)]=y>t?15:y<t-3?(r<.012?18:r<.037?17:tall?deep(ORE(r,high?Math.floor(y*22/SEA):y),y):3):t<=SEA?6:tall&&t>SEA+20?(y>SEA+23?19:3):y<t?(m==3?3:m==6?6:biomes&&m==N('Red Sand')?N('Orange Terracotta'):2):m;
    }
    // Tall worlds also have open caverns deep down, with lava pools on the floor
    if(tall)for(let y=3;y<=(high?SEA+12:18)&&y<t-4;y++)
      if(cave(x/22+y/9,z/22-y/7)>(high&&y>24?.36:.28)||(high&&Math.abs(cave(x/26+y/13,z/26))<.06&&Math.abs(depth(x/26,z/26+y/9))<.07))c[at(i,y,j)]=y<=(high?9:4)?16:0;
    // Caves: winding tunnels under the surface, lava at the bottom
    if(Math.abs(cave(x/14,z/14))<.05){
      const mid=Math.floor(6+6*depth(x/20,z/20));
      for(let y=Math.max(2,mid-1);y<=mid+1&&y<t-1;y++)c[at(i,y,j)]=y<=2?16:0;
    }
  }
  // Ravines: long, narrow, deep cuts with lava at the bottom
  if(ravines)for(let i=0;i<16;i++)for(let j=0;j<16;j++){
    const x=cx*16+i,z=cz*16+j,t=height(x,z);
    if(t>SEA+1&&Math.abs(cave(x/55+31,z/55+17))<.018&&depth(x/70-8,z/70)>.1)for(let y=high?Math.max(8,t-34):5,floor=y;y<=t;y++)c[at(i,y,j)]=y==floor?16:0;
  }
  // Lush caves, dripstone caves and flooded pockets (aquifers)
  if(lush){
    const r4=rng(seed^cx*7411^cz*3301),moss=N('Moss Block'),clay=N('Clay'),stone=N('Dripstone Block'),spike=N('Pointed Dripstone'),grass=N('Short Grass');
    for(let i=0;i<16;i++)for(let j=0;j<16;j++){
      const x=cx*16+i,z=cz*16+j,t=height(x,z),region=depth(x/90+7,z/90),water=Math.floor(8+Math.max(0,cave(x/120-40,z/120+12)-.08)*80);
      for(let y=10;y<t-5;y++){
        if(c[at(i,y,j)])continue;
        if(y<=water){c[at(i,y,j)]=15;continue}
        const under=c[at(i,y-1,j)],over=c[at(i,y+1,j)],floor=under&&!liquid(under)&&opaque(under),roof=over&&opaque(over),r=r4();
        if(region>.16){
          if(floor){c[at(i,y-1,j)]=r<.12?clay:moss;if(r>.75)c[at(i,y,j)]=r>.97?SHROOM:grass}
          if(roof)c[at(i,y+1,j)]=moss;
        }else if(region<-.16){
          if(floor){c[at(i,y-1,j)]=stone;if(r<.14)c[at(i,y,j)]=spike}
          if(roof){c[at(i,y+1,j)]=stone;if(r>.86)c[at(i,y,j)]=spike}
        }
      }
    }
  }
  if(variety)for(let i=0;i<16;i++)for(let j=0;j<16;j++){
    const {b,t}=land(cx*16+i,cz*16+j);
    if(b=='Frozen ocean'&&t<SEA)c[at(i,SEA,j)]=N('Packed Ice');
    if(b=='Flower forest'&&rand()<.18&&c[at(i,t,j)]==1)c[at(i,t+1,j)]=N(['Dandelion','Poppy','Allium','Cornflower'][rand()*4|0]);
  }
  const r2=rng(seed^cx*311^cz*911);
  for(let n=0;n<14;n++){
    const i=r2()*16|0,j=r2()*16|0,x=cx*16+i,z=cz*16+j,t=height(x,z);
    if(t>SEA&&biome(x,z)==1&&c[at(i,t,j)]==1)c[at(i,t+1,j)]=PLANTS[n<9?0:4+(r2()*10|0)];
  }
  // Trees and cacti stay inside their own chunk
  if(biomes){
    const kind=land(cx*16+8,cz*16+8).b,[tries]=TREES[kind]||[kind=='Desert'||kind=='Badlands'?3:0];
    for(let n=0;n<tries;n++){
      const i=2+rand()*12|0,j=2+rand()*12|0,{b,t}=land(cx*16+i,cz*16+j),tree=TREES[b];
      if(t<=SEA||!c[at(i,t,j)])continue;
      if(b=='Desert'||b=='Badlands'){for(let y=1;y<=2;y++)c[at(i,t+y,j)]=20;continue}
      if(!tree)continue;
      if(b=='Ice spikes'){for(let y=1;y<=tree[2]+(rand()*8|0);y++)c[at(i,t+y,j)]=N('Packed Ice');continue}
      if(b=='Mushroom fields'){const top=t+tree[2]+(rand()*3|0),cap=N(rand()<.5?'Red Wool':'Brown Wool');
        for(let y=t+1;y<top;y++)c[at(i,y,j)]=N('White Wool');
        for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)if(Math.abs(dx)+Math.abs(dz)<4)c[at(i+dx,top,j+dz)]=cap;continue}
      const top=t+tree[2]+(rand()*2|0),spruce=tree[1]=='Spruce Log';
      for(let y=spruce?t+2:top-1;y<=top+1;y++){
        const r=spruce?(y>top?0:(top-y)%2?2:1):b=='Savanna'?(y==top?2:y>top?1:0):y<top?2:1;
        for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++)if((!r||Math.abs(dx)+Math.abs(dz)<r*2)&&!c[at(i+dx,y,j+dz)])c[at(i+dx,y,j+dz)]=5;
      }
      for(let y=t+1;y<=top;y++)c[at(i,y,j)]=blockId(tree[1]);
    }
  }else for(let n=0;n<6;n++){
    const i=2+rand()*12|0,j=2+rand()*12|0,x=cx*16+i,z=cz*16+j,t=height(x,z),m=biome(x,z);
    if(t<=SEA||!c[at(i,t,j)])continue;
    if(m==6){for(let y=1;y<=3;y++)c[at(i,t+y,j)]=20;continue}
    for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)for(let dy=3;dy<=5;dy++)
      if(Math.abs(dx)+Math.abs(dz)+dy<8)c[at(i+dx,t+dy,j+dz)]=m==19&&dy==5?19:5;
    for(let y=1;y<=4;y++)c[at(i,t+y,j)]=4;
  }
  // Dungeons: a buried cobblestone room with a loot chest, in about one chunk in 14
  const r3=rng(seed^cx*9176^cz*5237);
  if(structures&&r3()<.07&&height(cx*16+8,cz*16+8)>17){
    const y0=7+(r3()*(high?30:4)|0);
    for(let i=4;i<=11;i++)for(let j=4;j<=11;j++)for(let y=y0;y<=y0+4;y++){
      const shell=i==4||i==11||j==4||j==11||y==y0||y==y0+4;
      c[at(i,y,j)]=shell?N(r3()<.4?'Mossy Cobblestone':'Cobblestone'):0;
    }
    c[at(5,y0+1,5)]=11;c[at(10,y0+1,10)]=GLOWSTONE;
    const x=cx*16+5,z=cz*16+5,k=x+','+(y0+1)+','+z;
    if(!(k in chests)&&!(k in edits)){const loot=chests[k]={};
      for(const [n,max] of [['bread',4],['apple',3],['iron ingot',4],['gold ingot',3],['diamond',2],['coal',6]]){
        const id=names.findIndex(m=>m.toLowerCase()==n);if(id>0&&r3()<.6)loot[id]=1+(r3()*max|0)}}
  }
  for(const [k,v] of Object.entries(edits)){
    const [x,y,z]=k.split(',').map(Number);
    if(x>>4==cx&&z>>4==cz)c[at(x,y,z)]=v;
  }
  return c;
}

const scene=new THREE.Scene();scene.background=new THREE.Color(0x8fc7f2);scene.fog=new THREE.Fog(0x14508a,1000,2000);

const cam=new THREE.PerspectiveCamera(75,innerWidth/innerHeight,.05,100);cam.rotation.order='YXZ';
const ren=new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance'});ren.setPixelRatio(Math.min(2,devicePixelRatio||1));ren.setSize(innerWidth,innerHeight);
document.body.prepend(ren.domElement);
onresize=()=>{cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();ren.setSize(innerWidth,innerHeight)};

