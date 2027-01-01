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
let flows={},waterlogged={},ravines=true;const wake=new Set();
const canWaterlog=v=>!!(SHAPE[v]&&/slab|stairs|fence|gate|trap|pane|plate|button|sign|hanging|candle|shelf/.test(SHAPE[v].kind));
const isWaterlogged=(x,y,z)=>!!waterlogged[x+','+y+','+z];
const waterlog=(x,y,z)=>{if(!canWaterlog(get(x,y,z)))return false;waterlogged[x+','+y+','+z]=1;for(const [a,b,c] of AROUND)wake.add((x+a)+','+(y+b)+','+(z+c));return true};
const unwaterlog=(x,y,z)=>{const k=x+','+y+','+z;if(!waterlogged[k])return false;delete waterlogged[k];return true};
// Returns 'up' above Soul Sand, 'down' above Magma Block, or null
function bubbleMode(x,y,z){
  if(get(x,y,z)!==15)return null;
  for(let dy=1;dy<=24&&y-dy>=0;dy++){
    const v=get(x,y-dy,z);
    if(v===15)continue;
    const n=names[v]||'';
    if(n==='Soul Sand')return 'up';
    if(n==='Magma Block')return 'down';
    return null;
  }
  return null;
}
const isFlammable=v=>/Planks|Log|Leaves|Wool|Carpet|Fence|Door|Bamboo|Shelf|Bookshelf/.test(names[v]||'');
const burnsForever=v=>/Netherrack|Soul Sand|Soul Soil/.test(names[v]||'');
const touched=new Map(),dirtyLight=new Set();
const AROUND=[[0,0,0],[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
const markTouched=(cx,cz,s)=>{if(s<0||s>=(H>>4))return;const k=cx+','+cz;let t=touched.get(k);if(!t)touched.set(k,t=new Set());t.add(s)};
const set=(x,y,z,v)=>{if(y<=0||y>=H)return;
  const cx=x>>4,cz=z>>4,lx=x&15,ly=y&15,lz=z&15,sec=y>>4,ek=x+','+y+','+z;
  const ch=chunk(cx,cz),idx=at(x,y,z),old=ch[idx];
  if(old===v&&!flows[ek])return;
  rev++;ch[idx]=v;edits[ek]=v;delete flows[ek];
  const glowCh=typeof glows==='function'&&(glows(old)!==glows(v));
  const opaqCh=typeof opaque!=='function'||opaque(old)!==opaque(v);
  if(glowCh||opaqCh){
    prepared.delete(cx+','+cz);
    if(glowCh){
      for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
        const nk=(cx+a)+','+(cz+b);prepared.delete(nk);
        for(let s=Math.max(0,sec-1);s<=Math.min((H>>4)-1,sec+1);s++)dirtyLight.add(nk+','+s);
      }
    }else{
      for(let s=0;s<sec;s++)dirtyLight.add(cx+','+cz+','+s);
      if(lx<4)prepared.delete((cx-1)+','+cz);
      if(lx>11)prepared.delete((cx+1)+','+cz);
      if(lz<4)prepared.delete(cx+','+(cz-1));
      if(lz>11)prepared.delete(cx+','+(cz+1));
    }
  }
  markTouched(cx,cz,sec);
  if(ly===0)markTouched(cx,cz,sec-1);
  if(ly===15)markTouched(cx,cz,sec+1);
  if(lx===0)markTouched(cx-1,cz,sec);
  if(lx===15)markTouched(cx+1,cz,sec);
  if(lz===0)markTouched(cx,cz-1,sec);
  if(lz===15)markTouched(cx,cz+1,sec);
  for(const [a,b,c] of AROUND)wake.add((x+a)+','+(y+b)+','+(z+c));
};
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
// Fast 3D gradient noise for cheese/spaghetti/noodle caves, aquifers, tuff blobs and geodes
const G3=[[1,1,0],[-1,1,0],[1,-1,0],[-1,-1,0],[1,0,1],[-1,0,1],[1,0,-1],[-1,0,-1],[0,1,1],[0,-1,1],[0,1,-1],[0,-1,-1]];
function noise3(rand){
  const p=new Uint8Array(512);
  for(let i=0;i<256;i++)p[i]=i;
  for(let i=255;i>0;i--){const j=rand()*(i+1)|0,t=p[i];p[i]=p[j];p[j]=t}
  for(let i=0;i<256;i++)p[i+256]=p[i];
  const d=(h,x,y,z)=>{const g=G3[h%12];return g[0]*x+g[1]*y+g[2]*z};
  return (x,y,z)=>{
    const X=Math.floor(x)&255,Y=Math.floor(y)&255,Z=Math.floor(z)&255;
    x-=Math.floor(x);y-=Math.floor(y);z-=Math.floor(z);
    const u=x*x*x*(x*(x*6-15)+10),v=y*y*y*(y*(y*6-15)+10),w=z*z*z*(z*(z*6-15)+10);
    const A=p[X]+Y,AA=p[A]+Z,AB=p[A+1]+Z,B=p[X+1]+Y,BA=p[B]+Z,BB=p[B+1]+Z;
    const x1=d(p[AA],x,y,z)+(d(p[BA],x-1,y,z)-d(p[AA],x,y,z))*u;
    const x2=d(p[AB],x,y-1,z)+(d(p[BB],x-1,y-1,z)-d(p[AB],x,y-1,z))*u;
    const x3=d(p[AA+1],x,y,z-1)+(d(p[BA+1],x-1,y,z-1)-d(p[AA+1],x,y,z-1))*u;
    const x4=d(p[AB+1],x,y-1,z-1)+(d(p[BB+1],x-1,y-1,z-1)-d(p[AB+1],x,y-1,z-1))*u;
    const y1=x1+(x2-x1)*v,y2=x3+(x4-x3)*v;
    return y1+(y2-y1)*w;
  };
}
// Deterministic 3D integer hash returning [0, 1)
function hash3(x,y,z,s){
  let h=Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^Math.imul(z|0,2147483647)^Math.imul(s|0,1274126177);
  h=Math.imul(h^h>>>13,1274126177);
  return ((h^h>>>16)>>>0)/4294967296;
}
// Several layers of noise: big shapes first, then finer detail
const fbm=(n,x,z)=>n(x,z)+.5*n(x*2,z*2)+.25*n(x*4,z*4);
let cheeseN,spagA,spagB,noodleA,noodleB,aqN,aqLvl,rockN;
function setSeed(n){
  seed=n;epoch++;chunks.clear();lx=undefined;
  const r=rng(n);
  hill=perlin(r);warm=perlin(r);cave=perlin(r);depth=perlin(r);
  cheeseN=noise3(r);spagA=noise3(r);spagB=noise3(r);noodleA=noise3(r);noodleB=noise3(r);
  aqN=noise3(r);aqLvl=perlin(r);rockN=noise3(r);
}
const generate=()=>{edits={};setSeed(Math.random()*1e9|0)};
let biomes=true,dim='overworld';
// Newer worlds: temperature, moisture and "continent" noise choose the biome and shape the land
function land(x,z){
  let t=Math.floor(SEA+3+Math.max(0,warm(x/70+9.3,z/70+4.7)-.05)*(high?130:70)+11*fbm(hill,x/24,z/24));
  const temp=warm(x/90,z/90),wet=depth(x/110+40,z/110-17),sea=hill(x/160+71,z/160+33);
  const ocean=Math.min(1,Math.max(0,(-.18-sea)*7)),river=Math.min(1,Math.max(0,(.04-Math.abs(cave(x/130-50,z/130+90)))/.025));
  let b=temp<-.15?(wet>0?'Taiga':'Snowy plains'):temp>.18?(wet>.12?'Jungle':wet<-.15?'Badlands':'Desert'):
    temp>.07&&wet<0?'Savanna':wet>.18?'Swamp':wet>0?'Forest':'Plains';
  if(b=='Swamp'&&t<SEA+7)t=SEA+(hill(x/7,z/7)>.08?-1:1);
  // Deep ocean basins dip farther below sea level
  const deepOcean=ocean>.68&&sea<-.29;
  t=Math.round(t+((deepOcean?SEA-16:SEA-10)-t)*ocean);
  if(river&&t>SEA-3)t=Math.round(t+(SEA-3-t)*river);
  if(t<=SEA&&ocean>.3)b='Ocean';else if(t<SEA&&river)b='River';else if(t<=SEA+1&&ocean>0)b='Beach';
  if(high&&t>SEA+22)b=variety?(temp<-.14?'Frozen peaks':temp>.08?'Stony peaks':'Jagged peaks'):'Mountains';
  if(variety){
    const kind=warm(x/75-51,z/75+23);
    if(sea<-.36){b='Mushroom fields';t=SEA+2+Math.floor(3*depth(x/20,z/20))}
    else if(b=='Ocean'){
      b=deepOcean?'Deep ocean':temp>.16?'Warm ocean':temp>.04?'Lukewarm ocean':temp<-.16?'Frozen ocean':temp<-.05?'Cold ocean':'Ocean';
    }else if(b=='Forest'){
      b=kind>.22?'Old growth birch forest':kind>.08?'Birch forest':kind<-.14?'Dark forest':wet<.07?'Flower forest':'Forest';
    }else if(b=='Plains'){
      if(t>SEA+9)b='Meadow';
      else if(kind>.18)b='Sunflower plains';
    }else if(b=='Snowy plains'){
      if(t>SEA+14)b='Snowy slopes';
      else if(t>SEA+8)b='Grove';
      else if(kind>.2)b='Ice spikes';
    }else if(b=='Taiga'){
      b=temp<-.22?'Snowy taiga':kind>.16?'Old growth taiga':'Taiga';
    }else if(b=='Jungle'&&kind>.12){
      b='Bamboo jungle';
    }
  }
  return {b,t:Math.max(4,Math.min(H-10,t))};
}
// All 5 authentic Nether biomes driven by deterministic noise
function netherBiome(x,z){
  const t=warm(x/85+17.2,z/85-9.4),w=depth(x/85-12.6,z/85+21.8);
  if(t>.2)return w>.05?'Crimson Forest':'Basalt Deltas';
  if(t<-.18)return w>.05?'Warped Forest':'Soul Sand Valley';
  if(w<-.24)return 'Soul Sand Valley';
  return 'Nether Wastes';
}
// End biome lookup based on distance from the central island
function endBiome(x,z){
  const d=Math.hypot(x,z);
  if(d<96)return 'The End';
  if(d<140)return 'Small End Islands';
  return warm(x/90,z/90)>.05?'End Highlands':'End Barrens';
}
// Biome lookup including Nether, End, and underground Lush/Dripstone caves
function biomeNameAt(x,y,z){
  if(dim==='nether')return netherBiome(x,z);
  if(dim==='end')return endBiome(x,z);
  const l=land(x,z);
  if(lush&&y<l.t-6){
    const region=depth(x/90+7,z/90);
    if(region>.16)return 'Lush caves';
    if(region<-.16)return 'Dripstone caves';
  }
  return l.b;
}
const SURFACE={
  'Mushroom fields':'Mycelium',
  'Warm ocean':6,'Lukewarm ocean':6,'Cold ocean':'Gravel','Deep ocean':'Gravel','Frozen ocean':'Gravel',
  'Old growth birch forest':1,'Birch forest':1,'Dark forest':1,'Flower forest':1,
  'Sunflower plains':1,Meadow:1,Grove:19,'Snowy slopes':19,'Ice spikes':19,
  'Jagged peaks':19,'Frozen peaks':19,'Stony peaks':3,
  'Old growth taiga':'Podzol','Snowy taiga':19,Taiga:1,
  'Bamboo jungle':1,Jungle:1,
  Mountains:3,'Snowy plains':19,Badlands:'Red Sand',Desert:6,Savanna:1,Swamp:1,Forest:1,Plains:1,Ocean:'Gravel',River:6,Beach:6
};
// Trees per chunk: [attempts, log, shortest trunk]
const TREES={
  'Old growth birch forest':[10,'Birch Log',8],'Birch forest':[9,'Birch Log',5],'Dark forest':[18,'Dark Oak Log',4],
  'Flower forest':[5,4,4],Meadow:[1,'Birch Log',4],Grove:[7,'Spruce Log',5],'Snowy slopes':[1,'Spruce Log',4],
  'Old growth taiga':[10,'Spruce Log',8],'Snowy taiga':[8,'Spruce Log',5],Taiga:[8,'Spruce Log',5],
  'Mushroom fields':[4,'Red Wool',3],'Ice spikes':[3,'Packed Ice',3],
  'Snowy plains':[1,'Spruce Log',4],'Bamboo jungle':[9,'Jungle Log',6],Jungle:[14,'Jungle Log',6],
  Savanna:[2,'Acacia Log',4],Swamp:[3,4,3],Forest:[9,4,4],Plains:[1,4,4]
};
const N=n=>names.indexOf(n);
const blockId=v=>typeof v=='string'?N(v):v;
// Deepslate layer bounds (pure deepslate <= lo, mottled transition lo..hi, stone >= hi)
function deepBounds(){return high?[14,22]:[5,9]}
// Deterministic stone->deepslate transition for a world voxel
function isDeep(x,y,z){
  if(!tall)return false;
  const [lo,hi]=deepBounds();
  if(y<=lo)return true;
  if(y>=hi)return false;
  return hash3(x,y,z,seed^0x5a3c9e1)<(hi-y)/(hi-lo);
}
// Stone turns to deepslate low down in tall worlds (optional x,z enable the mottled transition)
const deep=(block,y,x,z)=>tall&&block==3&&(x===undefined?y<=(high?18:6):isDeep(x,y,z))?N('Deepslate'):block;
// Triangular height sampler skewed around peak between lo and hi
function triY(rand,lo,peak,hi){
  const u=rand();
  const fc=(peak-lo)/(hi-lo);
  return Math.max(1,Math.min(H-2,Math.floor(u<fc?lo+Math.sqrt(u*(hi-lo)*(peak-lo)):hi-Math.sqrt((1-u)*(hi-lo)*(hi-peak)))));
}
// Place a compact organic ore vein (~size blocks) inside stone or deepslate/tuff
function placeVein(c,cx,cz,rand,x0,y0,z0,size,stoneOre,deepOre,stoneId,deepId,tuffId,airSkip){
  if(stoneOre<=0&&deepOre<=0)return;
  let vx=x0-cx*16,vy=y0,vz=z0-cz*16;
  for(let s=0;s<size;s++){
    const i=Math.round(vx),y=Math.round(vy),j=Math.round(vz);
    if(i>=0&&i<16&&j>=0&&j<16&&y>=1&&y<H-1){
      const idx=at(i,y,j),cur=c[idx];
      if(cur===stoneId||cur===deepId||cur===tuffId){
        let skip=false;
        if(airSkip&&rand()<airSkip){
          skip=(i>0&&c[at(i-1,y,j)]===0)||(i<15&&c[at(i+1,y,j)]===0)||
            (j>0&&c[at(i,y,j-1)]===0)||(j<15&&c[at(i,y,j+1)]===0)||
            (y>0&&c[at(i,y-1,j)]===0)||(y<H-1&&c[at(i,y+1,j)]===0);
        }
        if(!skip){
          const inDeep=cur===deepId||cur===tuffId;
          const ore=inDeep?(deepOre>0?deepOre:stoneOre):(stoneOre>0?stoneOre:deepOre);
          if(ore>0)c[idx]=ore;
        }
      }
    }
    // Step to an adjacent voxel for a natural clustered blob
    const dir=rand()*6|0;
    if(dir===0)vx++;else if(dir===1)vx--;else if(dir===2)vz++;else if(dir===3)vz--;else if(dir===4)vy++;else vy--;
  }
}
// Deterministic amethyst geode specs across chunk boundaries (checked across 3x3 neighbor chunks)
function geodesNear(cx,cz){
  const list=[];
  const chance=high?.055:.035;
  for(let ax=cx-1;ax<=cx+1;ax++)for(let az=cz-1;az<=cz+1;az++){
    const gr=rng(seed^Math.imul(ax,48611)^Math.imul(az,97423)^0x6e0de);
    if(gr()>=chance)continue;
    const gx=ax*16+4+(gr()*8|0),gz=az*16+4+(gr()*8|0);
    const maxY=Math.max(12,SEA-(high?9:5)),minY=high?9:6;
    const gy=minY+Math.floor(gr()*Math.max(1,maxY-minY));
    const rad=(high?4.7:3.8)+gr()*(high?1.9:1.1);
    const crackAng=gr()*Math.PI*2;
    const hasCrack=gr()<.65;
    list.push({gx,gy,gz,rad,crackX:Math.cos(crackAng),crackZ:Math.sin(crackAng),hasCrack,s:gr()*1e9|0});
  }
  return list;
}
// Full Nether dimension generator: 5 biomes, lava sea, bedrock roof/floor, glowstone, ancient debris, Nether Fortress & Bastion Remnant
function makeNetherChunk(cx,cz){
  const c=new Uint16Array(256*H),rand=rng(seed^Math.imul(cx,83492791)^Math.imul(cz,19349663)^0x4e7e);
  const RACK=N('Netherrack'),BED=N('Bedrock'),SOUL=N('Soul Sand'),SOIL=N('Soul Soil');
  const BAS=N('Basalt'),PBAS=N('Polished Basalt'),SBAS=N('Smooth Basalt'),BLACK=N('Blackstone'),PBLACK=N('Polished Blackstone Bricks');
  const CN=N('Crimson Nylium'),WN=N('Warped Nylium'),CSTEM=N('Crimson Stem'),WSTEM=N('Warped Stem');
  const NWART=N('Nether Wart Block'),WWART=N('Warped Wart Block'),SHROOM_ID=N('Shroomlight');
  const NQ=N('Nether Quartz Ore'),NG=N('Nether Gold Ore'),DEBRIS=N('Ancient Debris'),MAG=N('Magma Block'),GRAV=N('Gravel');
  const NBRICK=N('Nether Bricks'),RNBRICK=N('Red Nether Bricks'),GOLD_BLK=N('Block of Gold'),OBS=N('Obsidian'),COBS=N('Crying Obsidian');
  const lavaSea=high?22:12,roofMin=H-14;
  const put=(i,y,j,v)=>{if(v>=0&&i>=0&&i<16&&j>=0&&j<16&&y>=0&&y<H)c[at(i,y,j)]=v};
  const fill=(i0,y0,j0,i1,y1,j1,v)=>{for(let y=y0;y<=y1;y++)for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)put(i,y,j,v)};
  const box=(i0,y0,j0,i1,y1,j1,v)=>{for(let y=y0;y<=y1;y++)for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){if(i===i0||i===i1||j===j0||j===j1||y===y0||y===y1)put(i,y,j,v)}};
  const bMap=new Array(256);
  for(let j=0;j<16;j++)for(let i=0;i<16;i++){
    const x=cx*16+i,z=cz*16+j,b=netherBiome(x,z);
    bMap[i+j*16]=b;
    for(let y=0;y<H;y++){
      if(y===0||y===H-1||((y<=2||y>=H-3)&&hash3(x,y,z,seed^0xbed9)<(y<=2?(3-y)/3:(y-(H-4))/3))){
        put(i,y,j,BED>0?BED:RACK);continue;
      }
      // 3D cavern density shaped so floor shelves sit above lava and a thick roof seals the top
      const shelf=Math.max(0,(lavaSea+4-y)/(lavaSea+4))*.45;
      const ceil=Math.max(0,(y-roofMin)/12)*.55;
      const n=cheeseN(x/28,y/18,z/28)+.4*spagA(x/16,y/14,z/16)-shelf-ceil;
      const isSolid=y>H-5||y<4||n<.12;
      if(isSolid){
        let v=RACK>0?RACK:3;
        if(b==='Basalt Deltas'&&y<H-10)v=SBAS>0&&rockN(x/10,y/10,z/10)>.2?SBAS:(BAS>0?BAS:v);
        else if(b==='Soul Sand Valley'&&y<lavaSea+10)v=SOIL>0?SOIL:SOUL;
        else if(y>3&&y<lavaSea+12&&hash3(x,y,z,seed^0x9e7)<.018){
          v=(y<=20&&DEBRIS>0&&rand()<.18)?DEBRIS:(rand()<.55&&NQ>0?NQ:(NG>0?NG:v));
        }
        put(i,y,j,v);
      }else if(y<=lavaSea){
        put(i,y,j,16);
      }
    }
  }
  // Biome surface dressing, giant fungi, basalt columns, fossil ribs & hanging glowstone clusters
  const rD=rng(seed^Math.imul(cx,668265263)^Math.imul(cz,374761393)^0x7e7);
  for(let j=0;j<16;j++)for(let i=0;i<16;i++){
    const b=bMap[i+j*16],x=cx*16+i,z=cz*16+j;
    for(let y=lavaSea;y<H-8;y++){
      const cur=c[at(i,y,j)],above=c[at(i,y+1,j)];
      if(cur!==0&&cur!==16&&above===0){
        if(b==='Crimson Forest'&&CN>0&&cur===RACK)put(i,y,j,CN);
        else if(b==='Warped Forest'&&WN>0&&cur===RACK)put(i,y,j,WN);
        else if(b==='Soul Sand Valley'&&SOUL>0)put(i,y,j,rD()<.65?SOUL:SOIL);
        else if(b==='Basalt Deltas'){
          if(MAG>0&&y<=lavaSea+2&&rD()<.28)put(i,y,j,MAG);
          else if(BAS>0)put(i,y,j,rD()<.25&&PBAS>0?PBAS:BAS);
        }else if(b==='Nether Wastes'){
          if(y<=lavaSea+2&&rD()<.18)put(i,y,j,rD()<.55?SOUL:GRAV);
        }
      }
      // Hanging glowstone clusters on Nether ceilings
      if(cur===0&&y>lavaSea+10&&c[at(i,y+1,j)]===RACK&&rD()<.012&&GLOWSTONE>0){
        put(i,y,j,GLOWSTONE);
        if(rD()<.65)put(i,y-1,j,GLOWSTONE);
        if(rD()<.35&&i<15)put(i+1,y,j,GLOWSTONE);
      }
    }
    // Tall basalt delta pillars
    if(b==='Basalt Deltas'&&rD()<.05&&BAS>0){
      const py=lavaSea+1,ph=4+(rD()*8|0);
      for(let y=py;y<Math.min(H-8,py+ph);y++)if(c[at(i,y,j)]===0||c[at(i,y,j)]===16)put(i,y,j,rD()<.25&&PBAS>0?PBAS:BAS);
    }
  }
  // Giant Crimson / Warped fungi
  for(let n=0;n<6;n++){
    const i=2+(rD()*12|0),j=2+(rD()*12|0),b=bMap[i+j*16];
    if(b!=='Crimson Forest'&&b!=='Warped Forest')continue;
    let fy=-1;for(let y=lavaSea+1;y<H-18;y++)if((c[at(i,y,j)]===CN||c[at(i,y,j)]===WN)&&c[at(i,y+1,j)]===0){fy=y;break}
    if(fy<0)continue;
    const stem=b==='Crimson Forest'?CSTEM:WSTEM,cap=b==='Crimson Forest'?NWART:WWART,ht=5+(rD()*4|0);
    if(stem>0&&cap>0){
      for(let y=fy+1;y<=fy+ht;y++)put(i,y,j,stem);
      for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)for(let dy=ht-1;dy<=ht+1;dy++){
        if(Math.abs(dx)+Math.abs(dz)<(dy===ht+1?2:4))put(i+dx,fy+dy,j+dz,(rD()<.12&&SHROOM_ID>0)?SHROOM_ID:cap);
      }
    }
  }
  // Nether Fortress & Bastion Remnant structures with loot chests
  if(structures){
    const rS=rng(seed^Math.imul(cx,31337)^Math.imul(cz,73856093)^0xf077);
    const lootId=(name)=>{const q=name.toLowerCase();return names.findIndex(m=>m.toLowerCase()===q)};
    const putChest=(i,y,j,table)=>{
      put(i,y,j,11);
      const x=cx*16+i,z=cz*16+j,k=x+','+y+','+z;
      if(!(k in chests)&&!(k in edits)){
        const loot=chests[k]={};
        for(const [n,max,ch=.7] of table){const id=lootId(n);if(id>0&&rS()<ch)loot[id]=1+(rS()*max|0)}
      }
    };
    const roll=rS();
    if(roll<.055&&NBRICK>0){
      // Nether Fortress: elevated Nether Brick bridge, parapet tower, glowstone braziers & loot chest
      const by=Math.min(H-20,lavaSea+10);
      for(const [px,pz] of [[2,2],[13,2],[2,13],[13,13]])for(let y=lavaSea-4;y<=by+5;y++)put(px,y,pz,NBRICK);
      fill(1,by,5,14,by,10,NBRICK);fill(1,by+1,5,14,by+4,10,0);
      for(let i=1;i<=14;i++){put(i,by+1,5,NBRICK);put(i,by+1,10,NBRICK)}
      fill(4,by,4,11,by+6,11,0);box(4,by,4,11,by+6,11,RNBRICK>0?RNBRICK:NBRICK);
      fill(5,by+1,5,10,by+5,10,0);
      put(4,by+1,7,0);put(4,by+2,7,0);put(11,by+1,7,0);put(11,by+2,7,0);
      put(5,by+1,5,GLOWSTONE);put(10,by+1,10,GLOWSTONE);
      if(NWART>0){put(6,by+1,9,NWART);put(7,by+1,9,NWART)}
      putChest(8,by+1,8,[['diamond',3,.65],['gold ingot',6,.85],['netherite scrap',2,.45],['nether quartz',8,.8],['obsidian',4,.65],['iron ingot',5,.75]]);
    }else if(roll>=.055&&roll<.1&&BLACK>0){
      // Bastion Remnant: stepped Blackstone citadel with golden treasure room
      const by=Math.min(H-22,lavaSea+8);
      for(const [px,pz] of [[2,2],[13,2],[2,13],[13,13]])for(let y=Math.max(4,by-8);y<=by;y++)put(px,y,pz,BLACK);
      fill(2,by,2,13,by,13,PBLACK>0?PBLACK:BLACK);
      box(2,by+1,2,13,by+7,13,BLACK);
      fill(3,by+1,3,12,by+6,12,0);
      box(5,by+1,5,10,by+4,10,PBLACK>0?PBLACK:BLACK);
      fill(6,by+1,6,9,by+3,9,0);
      put(7,by+1,5,0);put(8,by+1,5,0);put(7,by+2,5,0);put(8,by+2,5,0);
      if(GOLD_BLK>0){put(7,by+1,8,GOLD_BLK);put(8,by+1,8,GOLD_BLK)}
      if(COBS>0){put(3,by+3,3,COBS);put(12,by+3,12,COBS)}
      put(7,by+3,7,GLOWSTONE);
      putChest(7,by+1,9,[['netherite scrap',2,.6],['gold ingot',8,.9],['diamond',3,.65],['crying obsidian',4,.7],['obsidian',5,.7],['flint',4,.6]]);
    }else if(bMap[8+8*16]==='Soul Sand Valley'&&roll>=.1&&roll<.15){
      // Soul Sand Valley Nether Fossil arch
      const bone=N('Quartz Block');
      if(bone>0){
        const fy=Math.max(lavaSea+3,Math.min(H-20,lavaSea+6));
        for(let i=4;i<=11;i++)put(i,fy,8,bone);
        for(const rx of [5,8,10]){for(let y=1;y<=3;y++){put(rx,fy+y,6,bone);put(rx,fy+y,10,bone)}for(let z=6;z<=10;z++)put(rx,fy+4,z,bone)}
      }
    }
  }
  // Apply saved Nether edits last
  for(const [k,v] of Object.entries(edits)){
    const [x,y,z]=k.split(',').map(Number);
    if(x>>4===cx&&z>>4===cz)c[at(x,y,z)]=v;
  }
  return c;
}
// Full End dimension generator: central island with obsidian pillars & exit portal, outer floating islands, chorus plants, End Cities, End Ships & End Gateways
function makeEndChunk(cx,cz){
  const c=new Uint16Array(256*H),rand=rng(seed^Math.imul(cx,49999)^Math.imul(cz,97423)^0x3ad);
  const END=N('End Stone'),END_BRICK=N('End Stone Bricks'),PURPUR=N('Purpur Block'),PILLAR=N('Purpur Pillar');
  const OBS=N('Obsidian'),BED=N('Bedrock'),EP=N('End Portal'),EG=N('End Gateway');
  const CHORUS=N('Chorus Plant'),CFLOWER=N('Chorus Flower'),ROD=N('End Rod'),GOLD_BLK=N('Block of Gold'),GLASS_M=N('Magenta Stained Glass');
  const midY=high?56:28;
  const put=(i,y,j,v)=>{if(v>=0&&i>=0&&i<16&&j>=0&&j<16&&y>=0&&y<H)c[at(i,y,j)]=v};
  const fill=(i0,y0,j0,i1,y1,j1,v)=>{for(let y=y0;y<=y1;y++)for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)put(i,y,j,v)};
  const box=(i0,y0,j0,i1,y1,j1,v)=>{for(let y=y0;y<=y1;y++)for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){if(i===i0||i===i1||j===j0||j===j1||y===y0||y===y1)put(i,y,j,v)}};
  const surf=new Int16Array(256);surf.fill(-1);

  for(let j=0;j<16;j++)for(let i=0;i<16;i++){
    const x=cx*16+i,z=cz*16+j,d=Math.hypot(x,z);
    if(d<88){
      // Main central island: smooth floating disk with tapered rocky underside
      const edge=1-(d/88)*(d/88);
      const top=midY+Math.floor(edge*5+fbm(hill,x/26,z/26)*3);
      const bot=midY-Math.floor(edge*(high?28:14)+Math.abs(fbm(depth,x/20,z/20))*4);
      for(let y=Math.max(4,bot);y<=Math.min(H-4,top);y++)put(i,y,j,END);
      surf[i+j*16]=top;
    }else if(d>=136){
      // Outer End islands sculpted with 3D noise and layered tops
      const mask=fbm(warm,x/85+13.7,z/85-21.3);
      if(mask>.08){
        const h=Math.min(1,Math.max(0,(mask-.08)*3.2));
        const top=midY+Math.floor(h*10+hill(x/22,z/22)*3);
        const bot=midY-Math.floor(h*(high?16:9)+Math.abs(rockN(x/18,0,z/18))*5);
        for(let y=Math.max(4,bot);y<=Math.min(H-4,top);y++)put(i,y,j,END);
        surf[i+j*16]=top;
      }
    }
  }

  // Central island Obsidian pillars ring (8 towers) & exit portal fountain at (0,0)
  if(cx>=-5&&cx<=5&&cz>=-5&&cz<=5){
    for(let p=0;p<8;p++){
      const ang=p*Math.PI/4,px=Math.round(Math.cos(ang)*36),pz=Math.round(Math.sin(ang)*36);
      if(Math.abs(px-cx*16-8)<=10&&Math.abs(pz-cz*16-8)<=10){
        const ph=16+(p%4)*5;
        for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++){
          if(dx*dx+dz*dz>5)continue;
          const lx=px+dx-cx*16,lz=pz+dz-cz*16;
          if(lx<0||lx>15||lz<0||lz>15)continue;
          for(let y=midY;y<=Math.min(H-4,midY+ph);y++)put(lx,y,lz,OBS);
        }
        const tx=px-cx*16,tz=pz-cz*16;
        if(tx>=0&&tx<16&&tz>=0&&tz<16&&GLOWSTONE>0){
          put(tx,Math.min(H-3,midY+ph+1),tz,BED>0?BED:OBS);
          put(tx,Math.min(H-2,midY+ph+2),tz,GLOWSTONE);
        }
      }
    }
    // Exit portal fountain at world origin (0, midY+5, 0)
    if(cx===0&&cz===0){
      const py=midY+5;
      for(let dx=0;dx<=4;dx++)for(let dz=0;dz<=4;dz++){
        const edge=dx===0||dx===4||dz===0||dz===4;
        put(dx,py,dz,edge?(BED>0?BED:OBS):(EP>0?EP:OBS));
      }
      for(let y=py+1;y<=py+3;y++)put(2,y,2,BED>0?BED:OBS);
      if(ROD>0)put(2,py+4,2,ROD);
    }
  }

  // End Gateway perched along the outer rim of the main island (chunk 5,0) & periodically on outer islands
  if((cx===5&&cz===0&&EG>0)||(Math.hypot(cx*16+8,cz*16+8)>160&&hash3(cx,0,cz,seed^0x9a7e)<.045&&EG>0)){
    const gy=Math.min(H-10,midY+14);
    put(8,gy-2,8,BED);put(8,gy+2,8,BED);
    put(7,gy-1,8,BED);put(9,gy-1,8,BED);put(7,gy+1,8,BED);put(9,gy+1,8,BED);
    put(8,gy,8,EG);
  }

  // Outer End islands: Chorus plants, End Cities & floating End Ships with treasure chests
  const cDist=Math.hypot(cx*16+8,cz*16+8),ct=surf[8+8*16];
  if(cDist>=136&&ct>0){
    // Chorus stalks on End Highlands
    if(CHORUS>0){
      const rC=rng(seed^Math.imul(cx,14891)^Math.imul(cz,7321));
      for(let n=0;n<6;n++){
        const i=2+(rC()*12|0),j=2+(rC()*12|0),y0=surf[i+j*16];
        if(y0<0||c[at(i,y0,j)]!==END)continue;
        const h=2+(rC()*5|0);
        for(let y=1;y<=h&&y0+y<H-3;y++)put(i,y0+y,j,y===h&&CFLOWER>0?CFLOWER:CHORUS);
      }
    }
    // End City + optional floating End Ship with high-tier loot chests
    if(structures&&PURPUR>0){
      const rS=rng(seed^Math.imul(cx,99991)^Math.imul(cz,65537)^0xe4d);
      const lootId=(name)=>{const q=name.toLowerCase();return names.findIndex(m=>m.toLowerCase()===q)};
      const putChest=(i,y,j,table)=>{
        put(i,y,j,11);
        const x=cx*16+i,z=cz*16+j,k=x+','+y+','+z;
        if(!(k in chests)&&!(k in edits)){
          const loot=chests[k]={};
          for(const [n,max,ch=.75] of table){const id=lootId(n);if(id>0&&rS()<ch)loot[id]=1+(rS()*max|0)}
        }
      };
      const roll=rS();
      if(roll<.09){
        // End City spire: purpur & end stone bricks tower with End Rods, magenta windows & loot chest
        const y0=ct;
        box(4,y0,4,11,y0+10,11,PURPUR);fill(5,y0+1,5,10,y0+9,10,0);
        for(const [px,pz] of [[4,4],[11,4],[4,11],[11,11]])for(let y=y0;y<=y0+12;y++)put(px,y,pz,PILLAR>0?PILLAR:PURPUR);
        fill(3,y0+11,3,12,y0+11,12,END_BRICK>0?END_BRICK:PURPUR);
        fill(4,y0+12,4,11,y0+15,11,PURPUR);fill(5,y0+12,5,10,y0+14,10,0);
        fill(3,y0+16,3,12,y0+16,12,PURPUR);
        put(7,y0+1,4,0);put(8,y0+1,4,0);put(7,y0+2,4,0);put(8,y0+2,4,0);
        if(GLASS_M>0){put(7,y0+6,4,GLASS_M);put(8,y0+6,4,GLASS_M);put(7,y0+13,4,GLASS_M);put(8,y0+13,4,GLASS_M)}
        if(ROD>0){put(3,y0+12,3,ROD);put(12,y0+12,3,ROD);put(3,y0+12,12,ROD);put(12,y0+12,12,ROD)}
        put(7,y0+12,7,GLOWSTONE);
        putChest(8,y0+12,9,[['diamond',4,.8],['emerald',5,.8],['netherite scrap',2,.55],['gold ingot',6,.85],['amethyst shard',6,.75],['iron ingot',6,.8]]);
        // ~50% of End Cities also spawn a floating End Ship hovering overhead!
        if(rS()<.55){
          const sy=Math.min(H-14,y0+22);
          fill(3,sy,5,12,sy,10,PURPUR);
          box(3,sy+1,5,12,sy+3,10,END_BRICK>0?END_BRICK:PURPUR);
          fill(4,sy+1,6,11,sy+3,9,0);
          for(let y=sy+1;y<=sy+6;y++)put(7,y,7,PILLAR>0?PILLAR:PURPUR);
          if(ROD>0){put(2,sy+2,7,ROD);put(13,sy+2,7,ROD);put(7,sy+7,7,ROD)}
          if(GOLD_BLK>0)put(4,sy+1,7,GOLD_BLK);
          put(7,sy+1,8,GLOWSTONE);
          putChest(10,sy+1,8,[['diamond',5,.9],['netherite scrap',3,.7],['emerald',6,.85],['gold ingot',8,.9],['obsidian',4,.65]]);
        }
      }
    }
  }

  for(const [k,v] of Object.entries(edits)){
    const [x,y,z]=k.split(',').map(Number);
    if(x>>4===cx&&z>>4===cz)c[at(x,y,z)]=v;
  }
  return c;
}
function makeChunk(cx,cz){
  if(dim==='nether')return makeNetherChunk(cx,cz);
  if(dim==='end')return makeEndChunk(cx,cz);
  const c=new Uint16Array(256*H),rand=rng(seed^Math.imul(cx,73856093)^Math.imul(cz,19349663));
  // Cache block IDs once per chunk for speed (zero linear scans inside tight voxel loops)
  const DS=N('Deepslate'),TUFF=N('Tuff'),BED=N('Bedrock');
  const SBASALT=N('Smooth Basalt'),CALCITE=N('Calcite'),AMETHYST=N('Block of Amethyst'),BUDDING=N('Budding Amethyst');
  const BUDS=[N('Small Amethyst Bud'),N('Medium Amethyst Bud'),N('Large Amethyst Bud'),N('Amethyst Cluster')];
  const MOSS=N('Moss Block'),CLAY=N('Clay'),DRIP=N('Dripstone Block'),SPIKE=N('Pointed Dripstone'),GRASS=N('Short Grass');
  const PACKED_ICE=N('Packed Ice'),BLUE_ICE_TOP=N('Blue Ice'),GRAVEL_TOP=N('Gravel'),RED_SAND=N('Red Sand'),ORANGE_TERRA=N('Orange Terracotta');
  const RED_WOOL=N('Red Wool'),BROWN_WOOL=N('Brown Wool'),WHITE_WOOL=N('White Wool');
  const MOSSY=N('Mossy Cobblestone'),COBBLE=N('Cobblestone');
  const COAL=17,DS_COAL=N('Deepslate Coal Ore'),IRON=18,DS_IRON=N('Deepslate Iron Ore');
  const COPPER=N('Copper Ore'),DS_COPPER=N('Deepslate Copper Ore');
  const GOLD=N('Gold Ore'),DS_GOLD=N('Deepslate Gold Ore');
  const REDSTONE=N('Redstone Ore'),DS_REDSTONE=N('Deepslate Redstone Ore');
  const LAPIS=N('Lapis Lazuli Ore'),DS_LAPIS=N('Deepslate Lapis Lazuli Ore');
  const DIAMOND=N('Diamond Ore'),DS_DIAMOND=N('Deepslate Diamond Ore');
  const EMERALD=N('Emerald Ore'),DS_EMERALD=N('Deepslate Emerald Ore');
  const [deepLo,deepHi]=deepBounds();
  const lavaY=high?9:4;

  // Precompute surface height, biome name and top block ID once per column
  const ts=new Int16Array(256),bs=new Array(256),ms=new Uint16Array(256);
  const surfCache={};
  const surfId=name=>surfCache[name]??(surfCache[name]=blockId(SURFACE[name]));
  let hasMountain=false,hasBadlands=false,hasDripRegion=false;
  for(let j=0;j<16;j++)for(let i=0;i<16;i++){
    const idx2=i+j*16,x=cx*16+i,z=cz*16+j;
    if(biomes){
      const l=land(x,z);
      ts[idx2]=l.t;bs[idx2]=l.b;ms[idx2]=surfId(l.b);
      if(l.b==='Mountains'||l.b==='Grove'||l.b==='Jagged peaks'||l.b==='Frozen peaks'||l.b==='Stony peaks'||l.b==='Snowy slopes')hasMountain=true;
      else if(l.b==='Badlands')hasBadlands=true;
    }else{
      const temp=warm(x/40,z/40);
      ts[idx2]=Math.max(4,Math.min(H-8,Math.floor((tall?25+Math.max(0,warm(x/70+9.3,z/70+4.7)-.05)*70:12)+11*fbm(hill,x/24,z/24))));
      bs[idx2]='';ms[idx2]=temp<-.15?19:temp>.15?6:1;
    }
  }
  const heightAt=(i,j)=>ts[i+j*16];
  const biomeAt=(i,j)=>ms[i+j*16];

  // 1. Base terrain fill with bedrock floor, mottled deepslate layer and tuff blobs
  for(let j=0;j<16;j++)for(let i=0;i<16;i++){
    const idx2=i+j*16,x=cx*16+i,z=cz*16+j,t=ts[idx2],m=ms[idx2],top=Math.max(t,SEA);
    const isOceanOrRiver=t<=SEA;
    const isMtnSnow=tall&&t>SEA+20;
    const isRedSand=biomes&&m===RED_SAND;
    for(let y=0;y<=top;y++){
      let v;
      if(y===0||(tall&&y<=(high?3:1)&&hash3(x,y,z,seed^0xbed)<(high?(4-y)/4:.45))){
        v=BED>0?BED:3;
      }else if(y>t){
        v=15;
      }else if(y<t-3){
        if(tall&&DS>0){
          const d=y<=deepLo||((y<deepHi)&&hash3(x,y,z,seed^0x5a3c9e1)<(deepHi-y)/(deepHi-deepLo));
          if(d){
            v=(TUFF>0&&rockN(x/14,y/10,z/14)>.34)?TUFF:DS;
          }else v=3;
        }else{
          const r=rand();
          v=r<.012?18:r<.037?17:3;
        }
      }else if(isOceanOrRiver){
        v=6;
      }else if(isMtnSnow){
        const bn=bs[idx2];
        if(bn==='Stony peaks')v=(CALCITE>0&&Math.abs((y+Math.floor(rockN(x/16,y/8,z/16)*3))%9)<2)?CALCITE:(hill(x/10,z/10)>.28&&GRAVEL_TOP>0?GRAVEL_TOP:3);
        else if(bn==='Frozen peaks')v=y>SEA+24?(hash3(x>>1,y>>1,z>>1,seed^0x1ce)<.28&&BLUE_ICE_TOP>0?BLUE_ICE_TOP:PACKED_ICE>0?PACKED_ICE:19):19;
        else if(bn==='Jagged peaks')v=y>SEA+26&&hill(x/8,z/8)>-.1?19:3;
        else v=y>SEA+23?19:3;
      }else if(y<t){
        v=m===3?3:m===6?6:isRedSand?ORANGE_TERRA:2;
      }else{
        v=m;
      }
      c[at(i,y,j)]=v;
    }
  }

  // 2. 1.18-style 3D Noise Caves (cheese caverns, spaghetti tunnels, noodle passages)
  if(tall){
    const caveTopPad=4;
    for(let j=0;j<16;j++)for(let i=0;i<16;i++){
      const idx2=i+j*16,x=cx*16+i,z=cz*16+j,t=ts[idx2];
      const maxCaveY=t<=SEA?t-4:t-2;
      const underWater=t<=SEA;
      for(let y=2;y<=maxCaveY;y++){
        const idx=at(i,y,j);
        if(c[idx]===BED||c[idx]===15)continue;
        let carve=false;
        // Cheese caves: large underground chambers, tapering gently near floor & surface
        const floorFade=y<lavaY+4?(lavaY+4-y)*.05:0;
        const surfFade=y>t-10?(y-(t-10))*(underWater?.05:.022):0;
        const cheeseVal=cheeseN(x/26,y/14,z/26);
        if(cheeseVal>.27+floorFade+surfFade)carve=true;
        // Spaghetti caves: winding mid-width cylindrical tunnels connecting chambers
        if(!carve){
          const s1=spagA(x/22,y/16,z/22),s2=spagB(x/22+11.3,y/16-7.1,z/22+5.7);
          const sRad=y<t-caveTopPad?.0072:.0048;
          if(s1*s1+s2*s2<sRad)carve=true;
        }
        // Noodle caves: narrow twisty passages for exploration
        if(!carve&&y<t-5){
          const n1=noodleA(x/12,y/10,z/12),n2=noodleB(x/12-9.7,y/10+4.3,z/12-6.2);
          if(n1*n1+n2*n2<.0038)carve=true;
        }
        if(carve)c[idx]=0;
      }
    }
  }else{
    // Legacy winding tunnels for classic non-tall worlds
    for(let j=0;j<16;j++)for(let i=0;i<16;i++){
      const x=cx*16+i,z=cz*16+j,t=ts[i+j*16];
      if(Math.abs(cave(x/14,z/14))<.05){
        const mid=Math.floor(6+6*depth(x/20,z/20));
        for(let y=Math.max(2,mid-1);y<=mid+1&&y<t-1;y++)c[at(i,y,j)]=y<=2?16:0;
      }
    }
  }

  // 3. Ravines: long, narrow, deep cuts with lava at the bottom
  if(ravines)for(let j=0;j<16;j++)for(let i=0;i<16;i++){
    const x=cx*16+i,z=cz*16+j,t=ts[i+j*16];
    if(t>SEA+1&&Math.abs(cave(x/55+31,z/55+17))<.018&&depth(x/70-8,z/70)>.1){
      for(let y=Math.max(2,high?Math.max(8,t-34):5),floor=y;y<=t;y++)c[at(i,y,j)]=y===floor?16:0;
    }
  }

  // 4. 1.18-style Aquifers (local underground water & lava pockets with dry barrier walls) + Lush/Dripstone caves
  if(tall){
    const r4=rng(seed^cx*7411^cz*3301);
    for(let j=0;j<16;j++)for(let i=0;i<16;i++){
      const x=cx*16+i,z=cz*16+j,t=ts[i+j*16];
      // Aquifer region noise picks a local water level; barrier check separates neighboring pockets
      const aqReg=aqLvl(x/68+19.4,z/68-13.2);
      const regionFlood=aqReg>.06;
      const barrier=Math.abs(aqReg-.06)<.028;
      // Quantized discrete water levels create stepped underground lakes
      const rawLevel=SEA-6-Math.floor((aqReg+.2)*(high?32:14));
      const waterLevel=regionFlood&&!barrier?Math.max(lavaY+2,Math.min(SEA-3,Math.round(rawLevel/4)*4)):0;
      const biomeRegion=lush?depth(x/90+7,z/90):0;
      if(biomeRegion<-.16)hasDripRegion=true;
      for(let y=2;y<t-3;y++){
        const idx=at(i,y,j);
        if(c[idx]!==0)continue;
        // Deep lava aquifers (everywhere below lavaY, plus rare local lava pockets slightly above)
        if(y<=lavaY){c[idx]=16;continue}
        if(y<=lavaY+5&&aqN(x/22,y/10,z/22)>.44){c[idx]=16;continue}
        // Local water aquifers in flooded cave regions
        if(waterLevel>0&&y<=waterLevel&&aqN(x/34+8,y/16,z/34-5)>-.15){c[idx]=15;continue}
        // Lush & dripstone cave decorations on dry surfaces above aquifer water level
        if(lush&&y>=6&&y<t-5){
          const under=c[at(i,y-1,j)],over=c[at(i,y+1,j)];
          const floor=under&&!liquid(under)&&opaque(under),roof=over&&opaque(over),r=r4();
          if(biomeRegion>.16){
            if(floor){c[at(i,y-1,j)]=r<.12?CLAY:MOSS;if(r>.75)c[idx]=r>.97?SHROOM:GRASS}
            if(roof)c[at(i,y+1,j)]=MOSS;
          }else if(biomeRegion<-.16){
            if(floor){c[at(i,y-1,j)]=DRIP;if(r<.14)c[idx]=SPIKE}
            if(roof){c[at(i,y+1,j)]=DRIP;if(r>.86)c[idx]=SPIKE}
          }
        }
      }
    }
  }else if(lush){
    const r4=rng(seed^cx*7411^cz*3301);
    for(let j=0;j<16;j++)for(let i=0;i<16;i++){
      const x=cx*16+i,z=cz*16+j,t=ts[i+j*16],region=depth(x/90+7,z/90);
      for(let y=6;y<t-5;y++){
        if(c[at(i,y,j)])continue;
        const under=c[at(i,y-1,j)],over=c[at(i,y+1,j)],floor=under&&!liquid(under)&&opaque(under),roof=over&&opaque(over),r=r4();
        if(region>.16){
          if(floor){c[at(i,y-1,j)]=r<.12?CLAY:MOSS;if(r>.75)c[at(i,y,j)]=r>.97?SHROOM:GRASS}
          if(roof)c[at(i,y+1,j)]=MOSS;
        }else if(region<-.16){
          if(floor){c[at(i,y-1,j)]=DRIP;if(r<.14)c[at(i,y,j)]=SPIKE}
          if(roof){c[at(i,y+1,j)]=DRIP;if(r>.86)c[at(i,y,j)]=SPIKE}
        }
      }
    }
  }

  // 5. Amethyst geodes (3-layer hollow spheres spanning chunk borders seamlessly)
  if(tall&&SBASALT>0&&CALCITE>0&&AMETHYST>0&&BUDDING>0){
    const geodes=geodesNear(cx,cz);
    for(const g of geodes){
      const R=g.rad,Rmax=R+1.6;
      const ix0=Math.max(cx*16,Math.floor(g.gx-Rmax)),ix1=Math.min(cx*16+15,Math.ceil(g.gx+Rmax));
      const iz0=Math.max(cz*16,Math.floor(g.gz-Rmax)),iz1=Math.min(cz*16+15,Math.ceil(g.gz+Rmax));
      const iy0=Math.max(2,Math.floor(g.gy-Rmax)),iy1=Math.min(H-4,Math.ceil(g.gy+Rmax));
      if(ix0>ix1||iz0>iz1||iy0>iy1)continue;
      const shell=[];
      for(let x=ix0;x<=ix1;x++)for(let z=iz0;z<=iz1;z++){
        const i=x-cx*16,j=z-cz*16,surf=ts[i+j*16];
        for(let y=iy0;y<=Math.min(iy1,surf-4);y++){
          const dx=x-g.gx,dy=y-g.gy,dz=z-g.gz;
          // Gentle noise warp gives geodes an organic lumpy silhouette
          const warp=rockN(x/4.2,y/4.2,z/4.2)*.55;
          const dist=Math.sqrt(dx*dx+dy*dy+dz*dz)+warp;
          const idx=at(i,y,j);
          if(c[idx]===BED||c[idx]===15)continue;
          // Optional small crack opening on one side
          if(g.hasCrack){
            const proj=dx*g.crackX+dz*g.crackZ;
            const perp=Math.abs(-dx*g.crackZ+dz*g.crackX);
            if(proj>0&&perp<1.3&&Math.abs(dy)<1.6&&dist>=R-2.2&&dist<=R+.8){c[idx]=0;continue}
          }
          if(dist<=R-2.15){
            c[idx]=0;
          }else if(dist<=R-1.1){
            const isBud=hash3(x,y,z,g.s)<.16;
            c[idx]=isBud?BUDDING:AMETHYST;
            if(isBud)shell.push([i,y,j,x,z]);
          }else if(dist<=R-.15){
            c[idx]=CALCITE;
          }else if(dist<=R+.85){
            c[idx]=SBASALT;
          }
        }
      }
      // Sprout crystals on exposed top faces of budding amethyst inside the hollow core
      for(const [i,y,j,x,z] of shell){
        if(y+1<H-2&&c[at(i,y+1,j)]===0){
          const stage=Math.min(3,Math.floor(hash3(x,y+1,z,g.s^0x1234)*4));
          if(BUDS[stage]>0)c[at(i,y+1,j)]=BUDS[stage];
        }
      }
    }
  }

  // 6. Height-based multi-block ore veins & copper (1.18 triangular depth distributions)
  if(tall){
    const rO=rng(seed^Math.imul(cx,1597334677)^Math.imul(cz,3812015801)^0x0e5);
    const scale=high?1:SEA/48;
    const putOre=(count,lo,peak,hi,size,stoneOre,deepOre,airSkip=0)=>{
      const yLo=Math.max(1,Math.floor(lo)),yHi=Math.max(yLo+1,Math.min(H-4,Math.floor(hi)));
      const yPk=Math.max(yLo,Math.min(yHi,Math.floor(peak)));
      for(let n=0;n<count;n++){
        const ox=cx*16+(rO()*16|0),oz=cz*16+(rO()*16|0),oy=triY(rO,yLo,yPk,yHi);
        placeVein(c,cx,cz,rO,ox,oy,oz,size,stoneOre,deepOre,3,DS,TUFF,airSkip);
      }
    };
    // Coal: upper & mid stone, peaking high (rare in deepslate transition)
    putOre(high?18:11,Math.max(deepLo+2,SEA*.22),SEA*.92,H-6,14,COAL,DS_COAL);
    // Copper: mid-to-upper band, boosted in dripstone cave regions (1.18 feature)
    const copperTries=(high?16:10)+(hasDripRegion?(high?10:6):0);
    putOre(copperTries,SEA*.16,SEA*.72,SEA*1.45,hasDripRegion?13:10,COPPER,DS_COPPER);
    // Iron: dual peaks — upper mountain peak + mid-lower stone/upper deepslate
    putOre(high?15:10,2,SEA*.46,SEA*1.12,9,IRON,DS_IRON);
    putOre(high?8:4,SEA*.92,H-18,H-6,8,IRON,DS_IRON);
    // Gold: deep-to-mid peak + extra upper gold in Badlands
    putOre(high?7:4,2,Math.max(4,SEA*.28),SEA*.72,8,GOLD,DS_GOLD,.25);
    if(hasBadlands)putOre(high?10:5,SEA*.5,SEA*1.05,H-8,7,GOLD,DS_GOLD);
    // Lapis Lazuli: lower stone / upper deepslate triangular peak
    putOre(high?5:3,2,Math.max(4,SEA*.34),SEA*.76,7,LAPIS,DS_LAPIS);
    // Redstone: deep layer, more common near bedrock
    putOre(high?8:5,2,Math.max(3,Math.floor(4*scale)+2),deepHi+5,8,REDSTONE,DS_REDSTONE);
    // Diamond: deep deepslate, steadily increasing toward bedrock, reduced air exposure
    putOre(high?6:4,2,2,deepHi+2,6,DIAMOND,DS_DIAMOND,.55);
    // Emerald: high elevations in Mountains and Grove biomes
    if(hasMountain)putOre(high?12:6,Math.max(SEA*.85,deepHi+4),H-18,H-6,3,EMERALD,DS_EMERALD);
  }

  // 7. Surface biome variety: peaks, meadow, sunflower plains, bamboo jungle, coral reefs, icebergs, boulders
  const SUNFLOWER=N('Sunflower'),BAMBOO=N('Bamboo'),PODZOL=N('Podzol'),COARSE=N('Coarse Dirt'),BLUE_ICE=N('Blue Ice'),GRAVEL=N('Gravel'),MAGMA=N('Magma Block'),PRISM=N('Prismarine');
  const CORALS=['Tube Coral Block','Brain Coral Block','Fire Coral Block','Horn Coral Block','Bubble Coral Block'].map(N).filter(id=>id>0);
  const ALL_FLOWERS=['Dandelion','Poppy','Blue Orchid','Allium','Cornflower','Red Tulip','Orange Tulip','White Tulip','Pink Tulip','Oxeye Daisy'].map(N).filter(id=>id>0);
  const MEADOW_FLOWERS=['Dandelion','Cornflower','Oxeye Daisy','Poppy','Allium'].map(N).filter(id=>id>0);
  const BROWN_SHROOM=N('Brown Mushroom'),RED_SHROOM=N('Red Mushroom'),MYCELIUM=N('Mycelium');
  if(variety){
    const rV=rng(seed^Math.imul(cx,8123)^Math.imul(cz,4999)^0x14b);
    for(let j=0;j<16;j++)for(let i=0;i<16;i++){
      const idx2=i+j*16,b=bs[idx2],t=ts[idx2],x=cx*16+i,z=cz*16+j;
      if(b==='Frozen ocean'&&t<SEA){
        c[at(i,SEA,j)]=PACKED_ICE;
        // Occasional small icebergs rising above frozen oceans
        if(hill(x/14+3,z/14-5)>.46){
          const hBerg=2+Math.floor((hill(x/14+3,z/14-5)-.46)*22);
          for(let y=SEA+1;y<=Math.min(H-3,SEA+hBerg);y++)c[at(i,y,j)]=(y===SEA+1&&BLUE_ICE>0&&rV()<.5)?BLUE_ICE:PACKED_ICE;
        }
      }
      if(b==='Warm ocean'&&t<SEA-1&&CORALS.length&&rV()<.16){
        // Coral reef mounds and prismarine accents along warm ocean seabeds
        const hC=1+(rV()<.35?1:0),coral=rV()<.12&&PRISM>0?PRISM:CORALS[rV()*CORALS.length|0];
        for(let y=t+1;y<=Math.min(SEA-1,t+hC);y++)c[at(i,y,j)]=coral;
      }
      if(b==='Deep ocean'&&t<SEA-8&&MAGMA>0&&rV()<.018&&c[at(i,t,j)]===GRAVEL){
        c[at(i,t,j)]=MAGMA;
      }
      if(b==='Flower forest'&&ALL_FLOWERS.length&&rV()<.22&&c[at(i,t,j)]===1){
        c[at(i,t+1,j)]=ALL_FLOWERS[rV()*ALL_FLOWERS.length|0];
      }
      if(b==='Meadow'&&MEADOW_FLOWERS.length&&rV()<.26&&c[at(i,t,j)]===1){
        c[at(i,t+1,j)]=MEADOW_FLOWERS[rV()*MEADOW_FLOWERS.length|0];
      }
      if(b==='Sunflower plains'&&rV()<.18&&c[at(i,t,j)]===1){
        c[at(i,t+1,j)]=SUNFLOWER>0?SUNFLOWER:(N('Dandelion')>0?N('Dandelion'):PLANTS[0]);
      }
      if(b==='Bamboo jungle'&&t>SEA){
        if(PODZOL>0&&rV()<.42&&c[at(i,t,j)]===1)c[at(i,t,j)]=PODZOL;
        if(BAMBOO>0&&rV()<.24&&(c[at(i,t,j)]===1||c[at(i,t,j)]===PODZOL)){
          const hB=3+(rV()*7|0);
          for(let y=1;y<=hB&&t+y<H-2;y++)c[at(i,t+y,j)]=BAMBOO;
        }
      }
      if(b==='Old growth taiga'&&COARSE>0&&rV()<.32&&c[at(i,t,j)]===PODZOL){
        c[at(i,t,j)]=COARSE;
      }
      if(b==='Mushroom fields'&&rV()<.12&&c[at(i,t,j)]===MYCELIUM){
        const sh=rV()<.5?RED_SHROOM:BROWN_SHROOM;
        if(sh>0)c[at(i,t+1,j)]=sh;
      }
    }
    // Occasional mossy cobblestone boulders in Old growth taiga
    if(bs[8+8*16]==='Old growth taiga'&&MOSSY>0&&rV()<.55){
      const bx=3+(rV()*10|0),bz=3+(rV()*10|0),bt=ts[bx+bz*16];
      if(bt>SEA)for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)for(let dy=0;dy<=1;dy++){
        if(Math.abs(dx)+Math.abs(dz)+dy<=2&&bt+dy<H-2)c[at(bx+dx,bt+dy,bz+dz)]=MOSSY;
      }
    }
  }
  const r2=rng(seed^cx*311^cz*911);
  for(let n=0;n<14;n++){
    const i=r2()*16|0,j=r2()*16|0,t=heightAt(i,j);
    if(t>SEA&&biomeAt(i,j)===1&&c[at(i,t,j)]===1)c[at(i,t+1,j)]=PLANTS[n<9?0:4+(r2()*10|0)];
  }
  // Trees and cacti stay inside their own chunk
  if(biomes){
    const kind=bs[8+8*16],[tries]=TREES[kind]||[kind==='Desert'||kind==='Badlands'?3:0];
    for(let n=0;n<tries;n++){
      const i=2+rand()*12|0,j=2+rand()*12|0,idx2=i+j*16,b=bs[idx2],t=ts[idx2],tree=TREES[b];
      if(t<=SEA||!c[at(i,t,j)])continue;
      if(b==='Desert'||b==='Badlands'){for(let y=1;y<=2;y++)c[at(i,t+y,j)]=20;continue}
      if(!tree)continue;
      if(b==='Ice spikes'){const tip=tree[2]+(rand()*9|0),ice=rand()<.2&&BLUE_ICE>0?BLUE_ICE:PACKED_ICE;for(let y=1;y<=tip;y++)c[at(i,t+y,j)]=ice;continue}
      if(b==='Mushroom fields'){
        const top=t+tree[2]+(rand()*3|0),cap=rand()<.5?RED_WOOL:BROWN_WOOL;
        for(let y=t+1;y<top;y++)c[at(i,y,j)]=WHITE_WOOL;
        for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)if(Math.abs(dx)+Math.abs(dz)<4)c[at(i+dx,top,j+dz)]=cap;
        continue;
      }
      const top=t+tree[2]+(rand()*2|0),spruce=tree[1]==='Spruce Log';
      for(let y=spruce?t+2:top-1;y<=top+1;y++){
        const r=spruce?(y>top?0:(top-y)%2?2:1):b==='Savanna'?(y===top?2:y>top?1:0):y<top?2:1;
        for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++)if((!r||Math.abs(dx)+Math.abs(dz)<r*2)&&!c[at(i+dx,y,j+dz)])c[at(i+dx,y,j+dz)]=5;
      }
      const logId=blockId(tree[1]);
      for(let y=t+1;y<=top;y++)c[at(i,y,j)]=logId;
    }
  }else for(let n=0;n<6;n++){
    const i=2+rand()*12|0,j=2+rand()*12|0,t=heightAt(i,j),m=biomeAt(i,j);
    if(t<=SEA||!c[at(i,t,j)])continue;
    if(m===6){for(let y=1;y<=3;y++)c[at(i,t+y,j)]=20;continue}
    for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)for(let dy=3;dy<=5;dy++)
      if(Math.abs(dx)+Math.abs(dz)+dy<8)c[at(i+dx,t+dy,j+dz)]=m===19&&dy===5?19:5;
    for(let y=1;y<=4;y++)c[at(i,t+y,j)]=4;
  }

  // 8. Structures: all 16 overworld structure types (biome-gated, deterministic, chunk-bounded for zero tears)
  if(structures){
    const r3=rng(seed^Math.imul(cx,9176)^Math.imul(cz,5237));
    const put=(i,y,j,v)=>{if(v>=0&&i>=0&&i<16&&j>=0&&j<16&&y>0&&y<H-1)c[at(i,y,j)]=v};
    const fill=(i0,y0,j0,i1,y1,j1,v)=>{for(let y=y0;y<=y1;y++)for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)put(i,y,j,v)};
    const box=(i0,y0,j0,i1,y1,j1,v)=>{for(let y=y0;y<=y1;y++)for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){if(i===i0||i===i1||j===j0||j===j1||y===y0||y===y1)put(i,y,j,v)}};
    const pad=(i0,j0,i1,j1,yFloor,v)=>{for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){for(let y=Math.max(1,yFloor-8);y<yFloor;y++){if(!solid(c[at(i,y,j)]))put(i,y,j,v)}}};
    const lootId=(name)=>{const q=name.toLowerCase();return names.findIndex(m=>m.toLowerCase()===q)};
    const putChest=(i,y,j,table)=>{
      if(i<0||i>15||j<0||j>15||y<=0||y>=H-1)return;
      put(i,y,j,11);
      const x=cx*16+i,z=cz*16+j,k=x+','+y+','+z;
      if(!(k in chests)&&!(k in edits)){
        const loot=chests[k]={};
        for(const [n,max,chance=.65] of table){
          const id=lootId(n);if(id>0&&r3()<chance)loot[id]=1+(r3()*max|0);
        }
      }
    };
    const centerB=bs[8+8*16],centerT=ts[8+8*16];
    const S_COBBLE=COBBLE,S_MOSSY=MOSSY,S_BRICK=N('Stone Bricks'),S_MBRICK=N('Mossy Stone Bricks'),S_CBRICK=N('Cracked Stone Bricks');
    const S_SAND=N('Sandstone'),S_SSAND=N('Smooth Sandstone'),S_CSAND=N('Cut Sandstone'),S_CHSAND=N('Chiseled Sandstone');
    const S_ORANGE=N('Orange Terracotta'),S_BLUE=N('Blue Terracotta'),S_GOLD=N('Block of Gold'),S_PRISM=N('Prismarine');
    const S_PBRICK=N('Prismarine Bricks'),S_DPRISM=N('Dark Prismarine'),S_OBS=N('Obsidian'),S_COBS=N('Crying Obsidian');
    const S_NETHER=N('Netherrack'),S_MAGMA=N('Magma Block'),S_QUARTZ=N('Quartz Block'),S_SNOW=19,S_PACK=PACKED_ICE;
    const S_OAK=N('Oak Planks'),S_OLOG=N('Oak Log'),S_SPR=N('Spruce Planks'),S_SLOG=N('Spruce Log');
    const S_DARK=N('Dark Oak Planks'),S_DLOG=N('Dark Oak Log'),S_ACACIA=N('Acacia Planks'),S_ALOG=N('Acacia Log');
    const S_GLASS=12,S_TORCH=N('Torch'),S_REDW=RED_WOOL,S_WHITEW=WHITE_WOOL,S_PATH=N('Dirt Path');
    const S_FARM=N('Farmland'),S_WHEAT=N('Ripe Wheat'),S_BENCH=8,S_FURN=10,S_BED=N('Red Bed');
    const LOOT_COMMON=[['bread',4,.7],['apple',3,.65],['iron ingot',4,.65],['gold ingot',3,.55],['coal',6,.7],['copper ingot',5,.6]];
    const LOOT_RICH=[['diamond',3,.6],['emerald',4,.65],['gold ingot',6,.8],['iron ingot',6,.8],['amethyst shard',5,.65],['lapis lazuli',6,.7]];
    const LOOT_PORTAL=[['gold ingot',5,.8],['flint',4,.7],['obsidian',3,.5],['netherite scrap',1,.2],['iron ingot',4,.65]];
    const isOcean=/ocean/i.test(centerB);
    const isVillageBiome=/^(Plains|Meadow|Sunflower plains|Taiga|Snowy taiga|Snowy plains|Desert|Savanna)$/.test(centerB);

    // Deterministic underground dungeon (preserved ~7% rate for test & exploration parity)
    let placed=false;
    if(r3()<.07&&centerT>17){
      const y0=7+(r3()*(high?30:4)|0);
      for(let i=4;i<=11;i++)for(let j=4;j<=11;j++)for(let y=y0;y<=y0+4;y++){
        const shell=i===4||i===11||j===4||j===11||y===y0||y===y0+4;
        put(i,y,j,shell?(r3()<.4?S_MOSSY:S_COBBLE):0);
      }
      put(10,y0+1,10,GLOWSTONE);
      putChest(5,y0+1,5,[...LOOT_COMMON,['diamond',2,.55],['amethyst shard',4,.55]]);
      placed=true;
    }

    // Surface / biome-themed structures (rolled on an independent seed stream so dungeons stay intact)
    const rS=rng(seed^Math.imul(cx,27644437)^Math.imul(cz,1073676287)^0x15f);
    const roll=rS();

    if(!placed&&centerB==='Desert'&&centerT>SEA+1&&roll<.06){
      // Desert Pyramid: stepped sandstone temple + buried gold/emerald treasure chamber
      const y0=centerT;
      pad(2,2,13,13,y0,S_SAND);
      // Hidden treasure chamber below the floor
      fill(5,Math.max(2,y0-6),5,10,y0-1,10,0);
      box(4,Math.max(1,y0-7),4,11,y0,11,S_CSAND);
      put(7,Math.max(2,y0-6),7,S_BLUE);put(8,Math.max(2,y0-6),8,S_GOLD);
      putChest(5,Math.max(2,y0-6),5,LOOT_RICH);
      putChest(10,Math.max(2,y0-6),10,LOOT_RICH);
      // Stepped sandstone pyramid body
      for(let s=0;s<4;s++)fill(2+s,y0+s,2+s,13-s,y0+s,13-s,s%2?S_CSAND:S_SAND);
      fill(4,y0+1,4,11,y0+3,11,0);
      // Decorative orange terracotta bands & front doorway
      put(7,y0+1,2,0);put(8,y0+1,2,0);put(7,y0+2,2,0);put(8,y0+2,2,0);
      put(6,y0+1,2,S_ORANGE);put(9,y0+1,2,S_ORANGE);put(7,y0+3,2,S_CHSAND);put(8,y0+3,2,S_CHSAND);
      put(7,y0,7,S_BLUE);put(8,y0,8,S_ORANGE);
      // Twin corner pylons
      for(const px of [2,12]){fill(px,y0,2,px+1,y0+4,3,S_SSAND);put(px,y0+2,2,S_ORANGE);put(px+1,y0+2,2,S_ORANGE)}
      placed=true;
    }else if(!placed&&(centerB==='Jungle'||centerB==='Bamboo jungle')&&centerT>SEA+1&&roll<.065){
      // Jungle Temple: mossy cobblestone pyramid with dark interior & treasure chest
      const y0=centerT;
      pad(3,3,12,12,y0,S_COBBLE);
      for(let y=0;y<3;y++)fill(3,y0+y,3,12,y0+y,12,rS()<.45?S_MOSSY:S_COBBLE);
      fill(4,y0+1,4,11,y0+3,11,0);
      for(let i=3;i<=12;i++)for(let j=3;j<=12;j++){put(i,y0,j,rS()<.4?S_MOSSY:S_COBBLE);put(i,y0+3,j,rS()<.35?S_MOSSY:S_COBBLE)}
      fill(5,y0+4,5,10,y0+5,10,S_MOSSY);fill(6,y0+4,6,9,y0+4,9,0);
      put(7,y0+1,3,0);put(8,y0+1,3,0);put(7,y0+2,3,0);put(8,y0+2,3,0);
      if(S_TORCH>0){put(6,y0+2,5,S_TORCH);put(9,y0+2,5,S_TORCH)}
      put(7,y0+1,10,S_GOLD);
      putChest(8,y0+1,10,LOOT_RICH);
      placed=true;
    }else if(!placed&&/^(Snowy plains|Snowy taiga|Snowy slopes|Grove)$/.test(centerB)&&centerT>SEA+1&&roll<.065){
      // Igloo: snow dome with packed-ice window, interior & secret basement (50% chance)
      const y0=centerT;
      pad(4,4,11,11,y0,S_SNOW);
      for(let dx=-3;dx<=3;dx++)for(let dz=-3;dz<=3;dz++)for(let dy=0;dy<=3;dy++){
        const d=dx*dx+dz*dz+dy*dy*1.4;
        if(d>=5&&d<=10.5)put(8+dx,y0+dy,8+dz,S_SNOW);
        else if(d<5&&dy>0)put(8+dx,y0+dy,8+dz,0);
      }
      fill(7,y0+1,4,9,y0+2,5,0);
      put(7,y0+2,4,S_SNOW);put(9,y0+2,4,S_SNOW);put(8,y0+3,4,S_SNOW);
      put(5,y0+2,8,S_PACK);put(11,y0+2,8,S_PACK);
      put(7,y0+1,9,S_FURN);put(9,y0+1,9,S_BENCH);if(S_BED>0)put(10,y0+1,8,S_BED);
      if(S_TORCH>0)put(8,y0+2,9,S_TORCH);
      if(rS()<.5&&y0>12){
        const by=y0-6;
        fill(6,by,6,10,by+3,10,0);box(5,by-1,5,11,by+4,11,S_BRICK);
        for(let y=by+1;y<=y0;y++)put(8,y,8,0);
        putChest(6,by+1,9,[['bread',3,.8],['apple',4,.8],['gold ingot',3,.65],['emerald',2,.5],['coal',5,.7]]);
      }else{
        putChest(6,y0+1,8,LOOT_COMMON);
      }
      placed=true;
    }else if(!placed&&centerB==='Swamp'&&centerT>=SEA-1&&roll<.09){
      // Witch Hut: elevated spruce stilts over swamp water
      const y0=Math.max(SEA+2,centerT+2);
      for(const [sx,sz] of [[5,5],[10,5],[5,10],[10,10]]){for(let y=Math.max(2,centerT-4);y<=y0+3;y++)put(sx,y,sz,S_SLOG)}
      fill(5,y0,5,10,y0,10,S_SPR);
      box(5,y0+1,5,10,y0+3,10,S_SPR);
      fill(6,y0+1,6,9,y0+2,9,0);
      fill(4,y0+4,4,11,y0+4,11,S_SPR);
      put(7,y0+1,5,0);put(8,y0+1,5,0);put(7,y0+2,5,0);put(8,y0+2,5,0);
      put(5,y0+2,7,S_GLASS);put(10,y0+2,7,S_GLASS);
      put(6,y0+1,9,S_BENCH);if(S_TORCH>0)put(9,y0+2,6,S_TORCH);
      putChest(9,y0+1,9,[['emerald',3,.65],['redstone dust',5,.7],['amethyst shard',3,.55],['apple',2,.7]]);
      placed=true;
    }else if(!placed&&centerB==='Dark forest'&&centerT>SEA+1&&roll<.045){
      // Woodland Mansion: two-story dark oak & cobblestone manor with red carpet & treasure chest
      const y0=centerT;
      pad(2,2,13,13,y0,S_COBBLE);
      fill(2,y0,2,13,y0,13,S_COBBLE);
      box(2,y0+1,2,13,y0+7,13,S_DARK);
      fill(3,y0+1,3,12,y0+6,12,0);
      fill(3,y0+4,3,12,y0+4,12,S_DARK);
      // Corner dark oak timber pillars
      for(const [px,pz] of [[2,2],[13,2],[2,13],[13,13]])for(let y=y0;y<=y0+8;y++)put(px,y,pz,S_DLOG);
      // Pitched roof
      for(let s=0;s<3;s++)fill(2+s,y0+8+s,2,13-s,y0+8+s,13,S_DARK);
      // Entrance doorway, windows & foyer carpet
      put(7,y0+1,2,0);put(8,y0+1,2,0);put(7,y0+2,2,0);put(8,y0+2,2,0);
      for(let j=3;j<=11;j++)put(7,y0,j,S_REDW);
      for(const wx of [4,11]){put(wx,y0+2,2,S_GLASS);put(wx,y0+5,2,S_GLASS);put(wx,y0+2,13,S_GLASS);put(wx,y0+5,13,S_GLASS)}
      if(S_TORCH>0){put(4,y0+2,4,S_TORCH);put(11,y0+2,4,S_TORCH);put(7,y0+6,7,S_TORCH)}
      put(4,y0+5,11,S_BENCH);put(5,y0+5,11,S_FURN);
      putChest(10,y0+5,11,LOOT_RICH);
      placed=true;
    }else if(!placed&&isOcean&&centerT<SEA-5&&roll<.045){
      // Ocean Monument: submerged prismarine pyramid with glowing corner lanterns & gold core
      const y0=Math.max(6,centerT);
      pad(2,2,13,13,y0,S_PRISM);
      for(let s=0;s<5;s++)fill(2+s,y0+s,2+s,13-s,y0+s,13-s,s===0?S_DPRISM:s%2?S_PBRICK:S_PRISM);
      fill(5,y0+1,5,10,y0+2,10,0);
      fill(7,y0+1,2,8,y0+2,5,0);
      // Glowing lanterns at corners & treasure core
      put(2,y0+1,2,GLOWSTONE);put(13,y0+1,2,GLOWSTONE);put(2,y0+1,13,GLOWSTONE);put(13,y0+1,13,GLOWSTONE);
      put(7,y0+5,7,GLOWSTONE);put(8,y0+5,8,GLOWSTONE);
      put(7,y0+1,8,S_GOLD);put(8,y0+1,8,S_GOLD);
      putChest(7,y0+1,9,[['gold ingot',6,.9],['prismarine',5,.8],['diamond',2,.6],['emerald',3,.7],['lapis lazuli',6,.75]]);
      placed=true;
    }else if(!placed&&isOcean&&centerT<SEA-2&&roll>=.045&&roll<.09){
      // Shipwreck: sunken oak/spruce hull with broken mast, wool sail & captain's chest
      const y0=Math.max(4,centerT);
      pad(4,2,11,13,y0,S_OAK);
      fill(5,y0,3,10,y0,12,S_OAK);
      for(let j=3;j<=12;j++){put(5,y0+1,j,S_OLOG);put(10,y0+1,j,S_OLOG)}
      fill(6,y0+1,4,9,y0+1,11,15);
      for(let i=6;i<=9;i++){put(i,y0+1,3,S_OAK);put(i,y0+1,12,S_OAK);put(i,y0+2,11,S_SPR)}
      for(let y=y0+1;y<=Math.min(SEA-1,y0+7);y++)put(7,y,7,S_OLOG);
      for(let i=5;i<=10;i++)put(i,Math.min(SEA-1,y0+5),7,S_WHITEW);
      putChest(8,y0+1,10,[['iron ingot',5,.8],['gold ingot',4,.7],['emerald',3,.6],['copper ingot',5,.75],['coal',6,.7]]);
      placed=true;
    }else if(!placed&&isOcean&&centerT<SEA-1&&roll>=.09&&roll<.135){
      // Ocean Ruin: mossy stone brick archway & gravel mound with sunken chest
      const y0=centerT;
      pad(4,4,11,11,y0,S_MBRICK);
      box(4,y0,4,11,y0+3,11,rS()<.5?S_MBRICK:S_BRICK);
      fill(5,y0+1,5,10,y0+3,10,15);
      put(7,y0+1,4,15);put(8,y0+1,4,15);put(7,y0+2,4,15);put(8,y0+2,4,15);
      put(6,y0+1,6,GLOWSTONE);
      putChest(8,y0+1,8,[['emerald',3,.7],['gold ingot',3,.65],['copper ingot',4,.8],['coal',5,.7],['flint',3,.6]]);
      placed=true;
    }else if(!placed&&centerB==='Beach'&&centerT>=SEA-1&&roll<.11){
      // Buried Treasure: chest tucked beneath beach sand with rich loot
      const by=Math.max(3,centerT-2);
      putChest(8,by,8,[['diamond',3,.8],['emerald',5,.85],['gold ingot',6,.9],['iron ingot',6,.9],['amethyst shard',4,.7]]);
      placed=true;
    }else if(!placed&&isVillageBiome&&centerT>SEA+1&&roll<.06){
      // Village: biome-themed cottage, dirt path, wheat plot, bed, workbench & loot chest
      const y0=centerT;
      const wall=centerB==='Desert'?S_SAND:centerB==='Savanna'?S_ACACIA:/Taiga|Snowy/.test(centerB)?S_SPR:S_OAK;
      const trim=centerB==='Desert'?S_CSAND:centerB==='Savanna'?S_ALOG:/Taiga|Snowy/.test(centerB)?S_SLOG:S_OLOG;
      pad(2,2,13,13,y0,S_COBBLE);
      // House (x 3..9, z 3..9)
      fill(3,y0,3,9,y0,9,S_COBBLE);
      box(3,y0+1,3,9,y0+4,9,wall);
      fill(4,y0+1,4,8,y0+3,8,0);
      for(const [px,pz] of [[3,3],[9,3],[3,9],[9,9]])for(let y=y0+1;y<=y0+4;y++)put(px,y,pz,trim);
      fill(2,y0+5,2,10,y0+5,10,trim);
      fill(3,y0+6,3,9,y0+6,9,wall);
      put(6,y0+1,3,0);put(6,y0+2,3,0);put(4,y0+2,3,S_GLASS);put(8,y0+2,3,S_GLASS);
      put(3,y0+2,6,S_GLASS);put(9,y0+2,6,S_GLASS);
      put(4,y0+1,8,S_BENCH);put(5,y0+1,8,S_FURN);if(S_BED>0)put(8,y0+1,8,S_BED);
      if(S_TORCH>0){put(5,y0+2,3,S_TORCH);put(6,y0+3,6,S_TORCH)}
      putChest(7,y0+1,8,LOOT_COMMON);
      // Dirt path & small wheat farm (x 11..13, z 4..11)
      for(let i=4;i<=11;i++)put(i,y0,11,S_PATH);
      for(let j=5;j<=9;j++){put(11,y0,j,S_FARM);put(12,y0,j,15);put(13,y0,j,S_FARM);if(S_WHEAT>0){put(11,y0+1,j,S_WHEAT);put(13,y0+1,j,S_WHEAT)}}
      placed=true;
    }else if(!placed&&/^(Plains|Savanna|Taiga|Meadow|Sunflower plains)$/.test(centerB)&&centerT>SEA+1&&roll>=.06&&roll<.09){
      // Pillager Outpost: tall dark oak & cobblestone watchtower with lookout balcony & chest
      const y0=centerT;
      pad(4,4,11,11,y0,S_COBBLE);
      fill(5,y0,5,10,y0+2,10,S_COBBLE);fill(6,y0+1,6,9,y0+2,9,0);
      box(5,y0+3,5,10,y0+9,10,S_DARK);fill(6,y0+3,6,9,y0+8,9,0);
      fill(5,y0+6,5,10,y0+6,10,S_DARK);fill(7,y0+6,7,8,y0+6,8,0);
      for(const [px,pz] of [[5,5],[10,5],[5,10],[10,10]])for(let y=y0;y<=y0+11;y++)put(px,y,pz,S_DLOG);
      fill(4,y0+10,4,11,y0+10,11,S_DARK);fill(5,y0+11,5,10,y0+11,10,S_DARK);
      put(7,y0+1,5,0);put(8,y0+1,5,0);put(7,y0+2,5,0);put(8,y0+2,5,0);
      if(S_TORCH>0){put(4,y0+11,4,S_TORCH);put(11,y0+11,4,S_TORCH);put(4,y0+11,11,S_TORCH);put(11,y0+11,11,S_TORCH)}
      putChest(7,y0+7,9,[['iron ingot',5,.8],['emerald',3,.65],['arrow',12,.8],['bread',4,.7],['copper ingot',4,.65]]);
      placed=true;
    }else if(!placed&&centerT>SEA+1&&roll>=.09&&roll<.125){
      // Ruined Portal: broken obsidian/crying-obsidian arch, netherrack & gold block
      const y0=centerT;
      pad(5,5,10,10,y0,S_BRICK);
      for(let j=5;j<=10;j++)for(let i=5;i<=10;i++){if(rS()<.45)put(i,y0,j,rS()<.25?S_MAGMA:S_NETHER)}
      for(let i=6;i<=9;i++)put(i,y0+1,7,rS()<.25?S_COBS:S_OBS);
      for(let y=y0+2;y<=y0+5;y++)put(6,y,7,rS()<.3?S_COBS:S_OBS);
      for(let y=y0+2;y<=y0+4;y++)put(9,y,7,rS()<.35?S_COBS:S_OBS);
      put(7,y0+5,7,S_OBS);put(8,y0+5,7,S_GOLD);
      putChest(8,y0+1,9,LOOT_PORTAL);
      placed=true;
    }

    // Independent underground structures: Mineshafts, Strongholds & Fossils
    const rU=rng(seed^Math.imul(cx,19349663)^Math.imul(cz,83492791)^0x9a1);
    const uRoll=rU();
    if(centerT>22&&uRoll<.04){
      // Abandoned Mineshaft: timber-framed cross corridor with planks, torches & loot chest
      const my=Math.max(10,Math.min(SEA-10,16+(rU()*14|0)));
      fill(1,my,7,14,my+2,9,0);fill(1,my-1,7,14,my-1,9,S_OAK);
      fill(7,my,1,9,my+2,14,0);fill(7,my-1,1,9,my-1,14,S_OAK);
      for(const x of [3,7,11]){
        put(x,my,7,S_OLOG);put(x,my+1,7,S_OLOG);put(x,my,9,S_OLOG);put(x,my+1,9,S_OLOG);
        for(let j=7;j<=9;j++)put(x,my+2,j,S_OAK);
      }
      if(S_TORCH>0){put(4,my+1,8,S_TORCH);put(12,my+1,8,S_TORCH)}
      putChest(8,my,12,[['coal',8,.85],['iron ingot',5,.75],['gold ingot',3,.6],['copper ingot',6,.75],['bread',4,.7],['redstone dust',6,.65]]);
    }else if(centerT>26&&uRoll>=.04&&uRoll<.052){
      // Stronghold: deep stone-brick sanctuary with central end-style portal frame & loot chest
      const sy=Math.max(6,Math.min(20,8+(rU()*8|0)));
      fill(2,sy,2,13,sy+5,13,0);
      box(1,sy-1,1,14,sy+6,14,rU()<.35?S_MBRICK:rU()<.5?S_CBRICK:S_BRICK);
      // Central glowing portal ring
      for(let d=6;d<=9;d++){put(d,sy+1,6,S_DPRISM);put(d,sy+1,9,S_DPRISM);put(6,sy+1,d,S_DPRISM);put(9,sy+1,d,S_DPRISM)}
      fill(7,sy,7,8,sy,8,S_OBS);fill(7,sy+1,7,8,sy+1,8,GLOWSTONE);
      put(3,sy+1,3,GLOWSTONE);put(12,sy+1,12,GLOWSTONE);
      putChest(3,sy+1,12,LOOT_RICH);
    }else if(/^(Desert|Swamp|Badlands)$/.test(centerB)&&centerT>18&&uRoll>=.052&&uRoll<.09){
      // Underground Fossil: ancient ribcage & spine built from pale calcite/quartz blocks
      const fy=Math.max(10,centerT-12);
      const bone=S_QUARTZ>0?S_QUARTZ:CALCITE;
      for(let i=4;i<=11;i++)put(i,fy,8,bone);
      for(const rx of [4,6,8,10]){
        for(let y=1;y<=3;y++){put(rx,fy+y,6,bone);put(rx,fy+y,10,bone)}
        for(let z=6;z<=10;z++)put(rx,fy+4,z,bone);
      }
    }
  }

  // 9. Apply saved player edits last so they always override generated terrain
  for(const [k,v] of Object.entries(edits)){
    const [x,y,z]=k.split(',').map(Number);
    if(x>>4===cx&&z>>4===cz)c[at(x,y,z)]=v;
  }
  return c;
}

const scene=new THREE.Scene();scene.background=new THREE.Color(0x8fc7f2);scene.fog=new THREE.Fog(0x14508a,1000,2000);

const cam=new THREE.PerspectiveCamera(75,innerWidth/innerHeight,.05,100);cam.rotation.order='YXZ';
const ren=new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance'});ren.setPixelRatio(Math.min(2,devicePixelRatio||1));ren.setSize(innerWidth,innerHeight);
document.body.prepend(ren.domElement);
onresize=()=>{cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();ren.setSize(innerWidth,innerHeight)};
