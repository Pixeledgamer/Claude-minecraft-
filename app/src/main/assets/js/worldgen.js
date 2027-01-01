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
function makeChunk(cx,cz){
  const c=new Uint16Array(256*H),rand=rng(seed^Math.imul(cx,73856093)^Math.imul(cz,19349663));
  // Cache block IDs once per chunk for speed (zero linear scans inside tight voxel loops)
  const DS=N('Deepslate'),TUFF=N('Tuff'),BED=N('Bedrock');
  const SBASALT=N('Smooth Basalt'),CALCITE=N('Calcite'),AMETHYST=N('Block of Amethyst'),BUDDING=N('Budding Amethyst');
  const BUDS=[N('Small Amethyst Bud'),N('Medium Amethyst Bud'),N('Large Amethyst Bud'),N('Amethyst Cluster')];
  const MOSS=N('Moss Block'),CLAY=N('Clay'),DRIP=N('Dripstone Block'),SPIKE=N('Pointed Dripstone'),GRASS=N('Short Grass');
  const PACKED_ICE=N('Packed Ice'),RED_SAND=N('Red Sand'),ORANGE_TERRA=N('Orange Terracotta');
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
      if(l.b==='Mountains'||l.b==='Grove')hasMountain=true;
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
        v=y>SEA+23?19:3;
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

  // 7. Surface biome variety, flowers, trees and cacti
  if(variety)for(let j=0;j<16;j++)for(let i=0;i<16;i++){
    const idx2=i+j*16,b=bs[idx2],t=ts[idx2];
    if(b==='Frozen ocean'&&t<SEA)c[at(i,SEA,j)]=PACKED_ICE;
    if(b==='Flower forest'&&rand()<.18&&c[at(i,t,j)]===1)c[at(i,t+1,j)]=N(['Dandelion','Poppy','Allium','Cornflower'][rand()*4|0]);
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
      if(b==='Ice spikes'){for(let y=1;y<=tree[2]+(rand()*8|0);y++)c[at(i,t+y,j)]=PACKED_ICE;continue}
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

  // 8. Dungeons: a buried cobblestone room with a loot chest, in about one chunk in 14
  const r3=rng(seed^cx*9176^cz*5237);
  if(structures&&r3()<.07&&heightAt(8,8)>17){
    const y0=7+(r3()*(high?30:4)|0);
    for(let i=4;i<=11;i++)for(let j=4;j<=11;j++)for(let y=y0;y<=y0+4;y++){
      const shell=i===4||i===11||j===4||j===11||y===y0||y===y0+4;
      c[at(i,y,j)]=shell?(r3()<.4?MOSSY:COBBLE):0;
    }
    c[at(5,y0+1,5)]=11;c[at(10,y0+1,10)]=GLOWSTONE;
    const x=cx*16+5,z=cz*16+5,k=x+','+(y0+1)+','+z;
    if(!(k in chests)&&!(k in edits)){const loot=chests[k]={};
      for(const [n,max] of [['bread',4],['apple',3],['iron ingot',4],['gold ingot',3],['diamond',2],['coal',6],['copper ingot',5],['amethyst shard',4]]){
        const id=names.findIndex(m=>m.toLowerCase()===n);if(id>0&&r3()<.6)loot[id]=1+(r3()*max|0)}}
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
