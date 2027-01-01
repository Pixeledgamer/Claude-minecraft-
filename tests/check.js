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
console.log('STATS',JSON.stringify(stats));
