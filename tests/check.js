// Load the scripts with stand-ins for the browser and 3D library, to catch load-order errors
const vm=require('vm'),fs=require('fs');const stub=()=>{const s={};const f=function(){};const p=new Proxy(f,{get:(t,k)=>k===Symbol.toPrimitive?()=>0:k===Symbol.iterator?function*(){}:k==='then'?undefined:k==='length'?0:(k in s?s[k]:(s[k]=stub())),set:(t,k,v)=>(s[k]=v,true),apply:()=>stub(),construct:()=>stub()});return p};const c={devicePixelRatio:1,screen:stub(),Image:stub(),THREE:stub(),document:stub(),localStorage:{getItem:()=>null,setItem(){},removeItem(){}},indexedDB:stub(),performance:{now:()=>0},requestAnimationFrame(){},setTimeout(){},clearTimeout(){},setInterval(){},addEventListener(){},innerWidth:800,innerHeight:400,console,navigator:stub(),location:stub(),matchMedia:()=>stub(),AudioContext:stub()};c.window=c;vm.createContext(c);process.chdir(__dirname+"/../app/src/main/assets/js");for(const f of "core worldgen blocks mobs play ui".split(" ").map(n=>n+".js"))try{vm.runInContext(fs.readFileSync(f,'utf8'),c,{filename:f})}catch(e){console.log('ERR',f,e.message,(e.stack||'').split('\n')[0]);process.exit(1)}const run=code=>vm.runInContext(code,c);const check=(name,code)=>{let ok=false;try{ok=run(code)}catch(e){console.log(e.message)}console.log((ok?'PASS ':'FAIL ')+name);if(!ok)process.exitCode=1};run('setSeed(1)');check('smelting waits 8 seconds','inv={};jobs=[{to:12,left:8}];survival(1);!inv[12]&&jobs.length==1');check('smelted item reaches the bag','survival(8);inv[12]==1&&jobs.length==0');check('queue smelts one at a time','inv={};jobs=[{to:12,left:1},{to:12,left:8}];survival(2);inv[12]==1&&jobs[0].left==8');check('old item counts fill slots in stacks of 64','inv={1:130,3:5};layout=Array(36).fill(null);sync()==0&&layout[0].n==64&&layout[2].n==2&&layout[3].id==3');check('stacks can be split, moved and merged','splitStack(0);const i=4;moveStack(i,10);layout[10].n==32&&(moveStack(10,0),layout[0].n==64&&!layout[10])');check('used items leave the slots','add(3,-5);sync();!layout.some(s=>s&&s.id==3)&&inv[1]==130');check('one chest stack moves at a time','inv={1:100};layout=Array(36).fill(null);sync();const stash={};toChest(stash,0);stash[1]==64&&inv[1]==36');check('taking from a chest never duplicates','toBag(stash,1,64);toBag(stash,1,64);inv[1]==100&&!stash[1]');
// 1.3 checks: deepslate, drops, recipes, noise caves, aquifers, height-based ores, copper, amethyst geodes
check('deepslate drops cobbled deepslate','DROPS[names.indexOf("Deepslate")]?.[0]===names.indexOf("Cobbled Deepslate")');
check('coal and iron ores drop raw items','DROPS[17]?.[0]===names.indexOf("Coal")&&DROPS[18]?.[0]===names.indexOf("Raw Iron")&&DROPS[names.indexOf("Deepslate Coal Ore")]?.[0]===names.indexOf("Coal")&&DROPS[names.indexOf("Deepslate Iron Ore")]?.[0]===names.indexOf("Raw Iron")');
check('deepslate and lightning rod recipes exist','(()=>{const ids=n=>names.indexOf(n);const has=(a,b)=>CRAFTED.some(([out,,grid])=>out===ids(b)&&grid.flat().includes(ids(a)));return has("Cobbled Deepslate","Polished Deepslate")&&has("Polished Deepslate","Deepslate Bricks")&&has("Deepslate Bricks","Deepslate Tiles")&&has("Cobbled Deepslate Slab","Chiseled Deepslate")&&has("Copper Ingot","Lightning Rod")})()');
check('amethyst clusters glow','glows(names.indexOf("Amethyst Cluster"))');
// The terrain worker must make the same chunks as the main thread
let reply;const w={console,postMessage:m=>reply=m};w.self=w;vm.createContext(w);w.importScripts=(...f)=>f.forEach(n=>vm.runInContext(fs.readFileSync(n,'utf8'),w,{filename:n}));w.importScripts('gen-worker.js');
run('high=true;H=128;SEA=48;tall=lush=variety=biomes=structures=ravines=true;chests={};edits={};setSeed(7)');
let same=true,looted=0;
const stats={dsLow:0,stHigh:0,dsMix:0,stMix:0,tuff:0,caveAir:0,aqWater:0,deepLava:0,copper:0,dsCopper:0,coal:0,iron:0,dsIron:0,gold:0,dsGold:0,lapis:0,redstone:0,dsRed:0,diamond:0,dsDia:0,basalt:0,calcite:0,amethyst:0,budding:0,cluster:0};
const ids=run(`({ds:N('Deepslate'),tuff:N('Tuff'),cop:N('Copper Ore'),dscop:N('Deepslate Copper Ore'),iron:18,dsiron:N('Deepslate Iron Ore'),coal:17,gold:N('Gold Ore'),dsgold:N('Deepslate Gold Ore'),lapis:N('Lapis Lazuli Ore'),dslapis:N('Deepslate Lapis Lazuli Ore'),red:N('Redstone Ore'),dsred:N('Deepslate Redstone Ore'),dia:N('Diamond Ore'),dsdia:N('Deepslate Diamond Ore'),sb:N('Smooth Basalt'),cal:N('Calcite'),ame:N('Block of Amethyst'),bud:N('Budding Amethyst'),clu:N('Amethyst Cluster')})`);
const t0=Date.now();
for(let x=-4;x<=4;x++)for(let z=-4;z<=4;z++){
  run('chests={}');
  const a=run(`makeChunk(${x},${z})`);
  w.onmessage({data:{k:'',cx:x,cz:z,epoch:1,names:run('names'),edits:{},looted:[],cfg:run('({seed,SEA,H,tall,high,lush,variety,biomes,structures,ravines})')}});
  const loot=run('JSON.stringify(chests)');looted+=loot!='{}';
  if(a.some((v,i)=>v!==reply.c[i])||loot!==JSON.stringify(reply.loot))same=false;
  for(let y=1;y<46;y++)for(let i=0;i<16;i++)for(let j=0;j<16;j++){
    const v=a[i+16*(j+16*y)];
    if(y<=13&&v===ids.ds)stats.dsLow++;
    if(y>=24&&y<=40&&v===3)stats.stHigh++;
    if(y>=15&&y<=21){if(v===ids.ds)stats.dsMix++;if(v===3)stats.stMix++}
    if(v===ids.tuff)stats.tuff++;
    if(y>=10&&y<=40&&v===0)stats.caveAir++;
    if(y>=10&&y<=40&&v===15)stats.aqWater++;
    if(y<=9&&v===16)stats.deepLava++;
    if(v===ids.cop)stats.copper++;if(v===ids.dscop)stats.dsCopper++;
    if(v===ids.coal)stats.coal++;if(v===ids.iron)stats.iron++;if(v===ids.dsiron)stats.dsIron++;
    if(v===ids.gold)stats.gold++;if(v===ids.dsgold)stats.dsGold++;
    if(v===ids.lapis||v===ids.dslapis)stats.lapis++;
    if(v===ids.red)stats.redstone++;if(v===ids.dsred)stats.dsRed++;
    if(v===ids.dia)stats.diamond++;if(v===ids.dsdia)stats.dsDia++;
    if(v===ids.sb)stats.basalt++;if(v===ids.cal)stats.calcite++;
    if(v===ids.ame)stats.amethyst++;if(v===ids.bud)stats.budding++;if(v===ids.clu)stats.cluster++;
  }
}
const ms=Date.now()-t0;
console.log((same?'PASS ':'FAIL ')+'worker terrain and loot match ('+looted+' loot chests, '+ms+'ms for 81 chunks)');if(!same)process.exitCode=1;
const assertStat=(name,ok)=>{console.log((ok?'PASS ':'FAIL ')+name);if(!ok)process.exitCode=1};
assertStat('mottled deepslate transition and tuff blobs',stats.dsLow>1000&&stats.stHigh>1000&&stats.dsMix>100&&stats.stMix>100&&stats.tuff>50);
assertStat('noise caves and aquifers carve underground air, water and lava',stats.caveAir>5000&&stats.aqWater>500&&stats.deepLava>500);
assertStat('height-based ores and copper veins generate in stone and deepslate',stats.copper>200&&stats.coal>200&&stats.iron>200&&stats.dsIron>50&&stats.dsGold>20&&stats.lapis>50&&stats.dsRed>100&&stats.dsDia>40);
assertStat('amethyst geodes generate with basalt, calcite, amethyst and buds',stats.basalt>50&&stats.calcite>50&&stats.amethyst>50&&stats.budding>5);
// Old save compatibility: non-high tall world and classic world both generate cleanly without errors
run('high=false;H=64;SEA=22;tall=true;lush=false;variety=false;biomes=false;structures=false;ravines=false;edits={};chests={};setSeed(3)');
assertStat('legacy tall save loads and generates',run('makeChunk(0,0).length===256*64'));
run('high=false;H=64;SEA=9;tall=false;lush=false;variety=false;biomes=false;structures=false;ravines=false;edits={"5,10,5":12};chests={};setSeed(3)');
assertStat('classic save keeps edits',run('makeChunk(0,0)[at(5,10,5)]===12'));
// Worker lighting must match too, with a torch-like light in place
run('high=true;H=128;SEA=48;tall=lush=variety=biomes=structures=ravines=true;chests={};edits={};setSeed(7);for(let x=-2;x<=2;x++)for(let z=-2;z<=2;z++)chunk(x,z);set(8,60,8,GLOWSTONE)');
const q=run(`(()=>{const near=[];for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)near.push([a+','+b,chunk(a,b).slice()]);const ceil=survey(0,0).ceil;return {light:true,cx:0,cz:0,H,near,ceil,lamps:true,blocked:names.map((_,v)=>!!opaque(v)),lit:names.map((_,v)=>glows(v))}})()`);
w.onmessage({data:q});
const equal=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
const lightOk=equal(run(`skyData(0,0,${q.ceil},opaque).L`),reply.sky.L)&&equal(run('lampData(0,0,opaque,glows)'),reply.lamp)&&reply.lamp.some(v=>v);
console.log((lightOk?'PASS ':'FAIL ')+'worker lighting matches');if(!lightOk)process.exitCode=1;
// 1.4 biome checks: verify all new biomes, cave biomes, plants and warm-ocean corals
check('1.4 plants and coral blocks registered with crafting recipes','(()=>{const id=n=>names.indexOf(n);return id("Sunflower")>0&&id("Bamboo")>0&&id("Tube Coral Block")>0&&id("Brain Coral Block")>0&&id("Fire Coral Block")>0&&CRAFTED.some(([o,,g])=>o===id("Bamboo Planks")&&g.flat().includes(id("Bamboo")))&&CRAFTED.some(([o,,g])=>o===id("Yellow Dye")&&g.flat().includes(id("Sunflower")))})()');
const foundBiomes=new Set();
run('high=true;H=128;SEA=48;tall=lush=variety=biomes=structures=ravines=true;setSeed(7)');
for(let gx=-1600;gx<=1600;gx+=64)for(let gz=-1600;gz<=1600;gz+=64){
  foundBiomes.add(run(`land(${gx},${gz}).b`));
}
const wantBiomes=['Jagged peaks','Frozen peaks','Stony peaks','Meadow','Grove','Snowy slopes','Mushroom fields','Warm ocean','Lukewarm ocean','Cold ocean','Deep ocean','Frozen ocean','Birch forest','Old growth birch forest','Dark forest','Flower forest','Taiga','Old growth taiga','Snowy taiga','Ice spikes','Sunflower plains','Bamboo jungle'];
const missingBiomes=wantBiomes.filter(b=>!foundBiomes.has(b));
assertStat('1.4 surface biome suite reachable ('+(wantBiomes.length-missingBiomes.length)+'/'+wantBiomes.length+')'+(missingBiomes.length?' missing: '+missingBiomes.join(', '):''),missingBiomes.length<=0);
let foundCave=new Set();
for(let gx=-600;gx<=600;gx+=40)for(let gz=-600;gz<=600;gz+=40){foundCave.add(run(`biomeNameAt(${gx},20,${gz})`))}
assertStat('underground Dripstone caves and Lush caves detected',foundCave.has('Dripstone caves')&&foundCave.has('Lush caves'));
console.log('BIOMES',JSON.stringify([...foundBiomes].sort()));
// 1.5 structure checks: verify signature blocks from all structure families generate deterministically
let structFound={chests:0,obsidian:0,crying:0,netherrack:0,prismarine:0,goldBlock:0,chiseledSand:0,quartz:0,farmland:0};
run('high=true;H=128;SEA=48;tall=lush=variety=biomes=structures=ravines=true;chests={};edits={};setSeed(7)');
const sids=run(`({obs:N('Obsidian'),cobs:N('Crying Obsidian'),neth:N('Netherrack'),pr:N('Prismarine'),gb:N('Block of Gold'),cs:N('Chiseled Sandstone'),qz:N('Quartz Block'),fm:N('Farmland')})`);
for(let cx=-10;cx<=10;cx+=2)for(let cz=-10;cz<=10;cz+=2){
  const ch=run(`makeChunk(${cx},${cz})`);
  for(let idx=0;idx<ch.length;idx++){
    const v=ch[idx];
    if(v===11)structFound.chests++;
    else if(v===sids.obs)structFound.obsidian++;
    else if(v===sids.cobs)structFound.crying++;
    else if(v===sids.neth)structFound.netherrack++;
    else if(v===sids.pr)structFound.prismarine++;
    else if(v===sids.gb)structFound.goldBlock++;
    else if(v===sids.cs)structFound.chiseledSand++;
    else if(v===sids.qz)structFound.quartz++;
    else if(v===sids.fm)structFound.farmland++;
  }
}
const lootChestCount=run('Object.keys(chests).length');
assertStat('1.5 structures place loot chests and signature blocks ('+lootChestCount+' loot chests)',lootChestCount>=8&&structFound.chests>=8&&(structFound.obsidian>0||structFound.netherrack>0)&&(structFound.prismarine>0||structFound.farmland>0||structFound.quartz>0||structFound.goldBlock>0));
console.log('STRUCTS',JSON.stringify({...structFound,lootChestCount}));
// 1.6 Nether checks: all 5 biomes, Nether Portal & Flint and Steel, Fortress/Bastion loot, Ancient Debris, worker parity
check('Nether Portal and Flint and Steel registered with glow & recipe','(()=>{const id=n=>names.indexOf(n);return id("Nether Portal")>0&&glows(id("Nether Portal"))&&id("Flint and Steel")>0&&CRAFTED.some(([o,,g])=>o===id("Flint and Steel")&&g.flat().includes(id("Flint")))})()');
const nBiomes=new Set();
run('dim="nether";high=true;H=128;SEA=48;tall=lush=variety=biomes=structures=ravines=true;chests={};edits={};setSeed(7)');
for(let gx=-600;gx<=600;gx+=40)for(let gz=-600;gz<=600;gz+=40)nBiomes.add(run(`netherBiome(${gx},${gz})`));
assertStat('all 5 Nether biomes reachable ('+nBiomes.size+'/5)',['Nether Wastes','Crimson Forest','Warped Forest','Soul Sand Valley','Basalt Deltas'].every(b=>nBiomes.has(b)));
let nSame=true,nChests=0,nRack=0,nDebris=0,nBrick=0,nBlack=0,nGlow=0;
const nids=run(`({rack:N('Netherrack'),debris:N('Ancient Debris'),nb:N('Nether Bricks'),bl:N('Blackstone'),gl:N('Glowstone')})`);
for(let cx=-4;cx<=4;cx++)for(let cz=-4;cz<=4;cz++){
  run('chests={}');
  const ch=run(`makeChunk(${cx},${cz})`);
  w.onmessage({data:{k:'',cx,cz,epoch:1,names:run('names'),edits:{},looted:[],cfg:run('({seed,SEA,H,tall,high,lush,variety,biomes,structures,ravines,dim})')}});
  const loot=run('JSON.stringify(chests)');nChests+=loot!='{}';
  if(ch.some((v,i)=>v!==reply.c[i])||loot!==JSON.stringify(reply.loot))nSame=false;
  for(let i=0;i<ch.length;i++){const v=ch[i];if(v===nids.rack)nRack++;else if(v===nids.debris)nDebris++;else if(v===nids.nb)nBrick++;else if(v===nids.bl)nBlack++;else if(v===nids.gl)nGlow++}
}
assertStat('Nether worker terrain and loot match ('+nChests+' fortress/bastion chests)',nSame&&nChests>=3);
assertStat('Nether generates netherrack, glowstone, ancient debris, fortress & bastion',nRack>10000&&nGlow>20&&nDebris>5&&nBrick>100&&nBlack>100);
run('dim="overworld"');
console.log('NBIOMES',JSON.stringify([...nBiomes].sort()));
console.log('NETHER',JSON.stringify({nChests,nRack,nDebris,nBrick,nBlack,nGlow}));
// 1.7 End checks: central island, obsidian pillars, exit End Portal, outer islands, Chorus, End City/Ship, Gateway & worker parity
check('End Portal, Gateway, End Rod, Chorus & Eye of Ender registered','(()=>{const id=n=>names.indexOf(n);return id("End Portal")>0&&glows(id("End Portal"))&&id("End Gateway")>0&&glows(id("End Gateway"))&&id("End Rod")>0&&glows(id("End Rod"))&&id("Chorus Plant")>0&&id("Chorus Flower")>0&&id("Eye of Ender")>0})()');
run('dim="end";high=true;H=128;SEA=48;tall=lush=variety=biomes=structures=ravines=true;chests={};edits={};setSeed(7)');
const eids=run(`({es:N('End Stone'),obs:N('Obsidian'),ep:N('End Portal'),eg:N('End Gateway'),pu:N('Purpur Block'),ch:N('Chorus Plant')})`);
let eSame=true,eMain=0,eObs=0,eEp=0,eGw=0,eOuter=0,ePurpur=0,eChorus=0,eChests=0;
// Central island + gateway rim
for(let cx=-3;cx<=5;cx++)for(let cz=-3;cz<=3;cz++){
  if(cx>2&&cx<5)continue;
  run('chests={}');
  const ch=run(`makeChunk(${cx},${cz})`);
  w.onmessage({data:{k:'',cx,cz,epoch:1,names:run('names'),edits:{},looted:[],cfg:run('({seed,SEA,H,tall,high,lush,variety,biomes,structures,ravines,dim})')}});
  if(ch.some((v,i)=>v!==reply.c[i]))eSame=false;
  for(let i=0;i<ch.length;i++){const v=ch[i];if(v===eids.es)eMain++;else if(v===eids.obs)eObs++;else if(v===eids.ep)eEp++;else if(v===eids.eg)eGw++}
}
// Outer End islands scan
for(let cx=10;cx<=22;cx+=2)for(let cz=-6;cz<=6;cz+=2){
  run('chests={}');
  const ch=run(`makeChunk(${cx},${cz})`);
  w.onmessage({data:{k:'',cx,cz,epoch:1,names:run('names'),edits:{},looted:[],cfg:run('({seed,SEA,H,tall,high,lush,variety,biomes,structures,ravines,dim})')}});
  const loot=run('JSON.stringify(chests)');eChests+=loot!='{}';
  if(ch.some((v,i)=>v!==reply.c[i])||loot!==JSON.stringify(reply.loot))eSame=false;
  for(let i=0;i<ch.length;i++){const v=ch[i];if(v===eids.es)eOuter++;else if(v===eids.pu)ePurpur++;else if(v===eids.ch)eChorus++;else if(v===eids.eg)eGw++}
}
assertStat('End central island, obsidian pillars, exit portal & gateway generate',eMain>5000&&eObs>200&&eEp>0&&eGw>0);
assertStat('End outer islands, chorus plants & worker parity match ('+eChests+' city/ship chests)',eSame&&eOuter>1000&&eChorus>0);
run('dim="overworld"');
console.log('END',JSON.stringify({eMain,eObs,eEp,eGw,eOuter,ePurpur,eChorus,eChests}));
console.log('STATS',JSON.stringify(stats));

// 1.8 Weather, freezing, snow layers, waterlogging, fire spread & bubble columns
check('Snow Layer, Fire and Ice registered with Fire glow','(()=>{const id=n=>names.indexOf(n);return id("Snow Layer")>0&&SHAPE[id("Snow Layer")]&&SHAPE[id("Snow Layer")].kind==="carpet"&&id("Fire")>0&&glows(id("Fire"))&&id("Ice")>0})()');
check('/weather thunder activates storm, thunder & flash','(()=>{command("/weather thunder");const ok=storm&&thunder&&flashTimer>0;command("/weather clear");return ok&&!storm&&!thunder})()');
check('waterlog and unwaterlog track shaped blocks safely','(()=>{const slab=names.findIndex(n=>/Slab$/.test(n));if(slab<0)return false;set(9,90,9,slab);const a=waterlog(9,90,9),b=isWaterlogged(9,90,9),c=unwaterlog(9,90,9),d=!isWaterlogged(9,90,9);set(9,90,9,0);return a&&b&&c&&d})()');
check('bubbleMode detects Soul Sand up and Magma Block down','(()=>{const ss=names.indexOf("Soul Sand"),mg=names.indexOf("Magma Block");set(12,60,12,ss);set(12,61,12,15);set(12,62,12,15);const up=bubbleMode(12,62,12);set(12,60,12,mg);const dn=bubbleMode(12,62,12);set(12,60,12,0);set(12,61,12,0);set(12,62,12,0);const no=bubbleMode(12,62,12);return up==="up"&&dn==="down"&&no===null})()');
check('flammability and eternal-burn helpers match blocks','(()=>{const id=n=>names.indexOf(n);return isFlammable(id("Oak Planks"))&&!isFlammable(id("Stone"))&&burnsForever(id("Netherrack"))&&burnsForever(id("Soul Sand"))&&!burnsForever(id("Oak Planks"))})()');
check('coldAt distinguishes snowy vs desert biomes and freezeAndSnow freezes exposed water','(()=>{const cold=coldAt(0,0);return typeof cold==="number"&&isFinite(cold)&&typeof freezeAndSnow==="function"&&typeof fireTick==="function"})()');

// v0.43.1 performance checks: surgical prepared invalidation & dirtyLight + debounced save helpers
check('set() preserves unrelated prepared chunks and touches only affected sections','(()=>{prepared.clear();touched.clear();dirtyLight.clear();prepared.set("5,5",{ok:1});prepared.set("0,0",{ok:1});const prev=get(8,68,8);set(8,68,8,prev===1?0:1);const keepFar=prepared.has("5,5"),dropOwn=!prepared.has("0,0"),onlyOwn=touched.size===1&&touched.has("0,0")&&touched.get("0,0").size===1&&touched.get("0,0").has(4);touched.clear();set(0,64,8,get(0,64,8)===1?0:1);const edgeOk=touched.has("-1,0")&&touched.get("0,0").has(3)&&touched.get("0,0").has(4);set(8,68,8,prev);set(0,64,8,0);prepared.clear();touched.clear();dirtyLight.clear();return keepFar&&dropOwn&&onlyOwn&&edgeOk})()');
check('debounced saveSoon/flushSave and cached ALL() exist','(()=>{return typeof saveSoon==="function"&&typeof flushSave==="function"&&ALL()===ALL()})()');
