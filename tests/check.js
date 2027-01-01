// Load the scripts with stand-ins for the browser and 3D library, to catch load-order errors
const vm=require('vm'),fs=require('fs');
const stub=()=>{const s={};const f=function(){};const p=new Proxy(f,{get:(t,k)=>k===Symbol.toPrimitive?()=>0:k===Symbol.iterator?function*(){}:k==='then'?undefined:k==='length'?0:(k in s?s[k]:(s[k]=stub())),set:(t,k,v)=>(s[k]=v,true),apply:()=>stub(),construct:()=>stub()});return p};
const c={devicePixelRatio:1,screen:stub(),Image:stub(),THREE:stub(),document:stub(),localStorage:{getItem:()=>null,setItem(){},removeItem(){}},indexedDB:stub(),performance:{now:()=>0},requestAnimationFrame(){},setTimeout(){},clearTimeout(){},setInterval(){},addEventListener(){},innerWidth:800,innerHeight:400,console,navigator:stub(),location:stub(),matchMedia:()=>stub(),AudioContext:stub()};
c.window=c;vm.createContext(c);
process.chdir(__dirname+"/../app/src/main/assets/js");
for(const f of "core worldgen blocks mobs play ui".split(" ").map(n=>n+".js"))try{vm.runInContext(fs.readFileSync(f,'utf8'),c,{filename:f})}catch(e){console.log('ERR',f,e.message,(e.stack||'').split('\n')[0]);process.exit(1)}

const run=code=>vm.runInContext(code,c);
const check=(name,code)=>{let ok=false;try{ok=run(code)}catch(e){console.log(e.message)}console.log((ok?'PASS ':'FAIL ')+name);if(!ok)process.exitCode=1};
run('setSeed(1)');
check('smelting waits 8 seconds','inv={};jobs=[{to:12,left:8}];survival(1);!inv[12]&&jobs.length==1');
check('smelted item reaches the bag','survival(8);inv[12]==1&&jobs.length==0');
check('queue smelts one at a time','inv={};jobs=[{to:12,left:1},{to:12,left:8}];survival(2);inv[12]==1&&jobs[0].left==8');
check('old item counts fill slots in stacks of 64','inv={1:130,3:5};layout=Array(36).fill(null);sync()==0&&layout[0].n==64&&layout[2].n==2&&layout[3].id==3');
check('stacks can be split, moved and merged','splitStack(0);const i=4;moveStack(i,10);layout[10].n==32&&(moveStack(10,0),layout[0].n==64&&!layout[10])');
check('used items leave the slots','add(3,-5);sync();!layout.some(s=>s&&s.id==3)&&inv[1]==130');
check('one chest stack moves at a time','inv={1:100};layout=Array(36).fill(null);sync();const stash={};toChest(stash,0);stash[1]==64&&inv[1]==36');
check('taking from a chest never duplicates','toBag(stash,1,64);toBag(stash,1,64);inv[1]==100&&!stash[1]');

// The terrain worker must make the same chunks as the main thread
const path=require('path');let reply;
const w={console,postMessage:m=>reply=m};w.self=w;vm.createContext(w);
w.importScripts=(...f)=>f.forEach(n=>vm.runInContext(fs.readFileSync(n,'utf8'),w,{filename:n}));
w.importScripts('gen-worker.js');
run('high=true;H=128;SEA=48;tall=lush=variety=biomes=structures=ravines=true;chests={};edits={};setSeed(7)');
let same=true,looted=0;
for(let x=-4;x<=4;x++)for(let z=-4;z<=4;z++){
  run('chests={}');
  const a=run(`makeChunk(${x},${z})`);
  w.onmessage({data:{k:'',cx:x,cz:z,epoch:1,names:run('names'),edits:{},looted:[],cfg:run('({seed,SEA,H,tall,high,lush,variety,biomes,structures,ravines})')}});
  const loot=run('JSON.stringify(chests)');looted+=loot!='{}';
  if(a.some((v,i)=>v!==reply.c[i])||loot!==JSON.stringify(reply.loot))same=false;
}
console.log((same?'PASS ':'FAIL ')+'worker terrain and loot match ('+looted+' loot chests)');if(!same)process.exitCode=1;

// Worker lighting must match too, with a torch-like light in place
run('chests={};edits={};setSeed(7);for(let x=-2;x<=2;x++)for(let z=-2;z<=2;z++)chunk(x,z);set(8,60,8,GLOWSTONE)');
const q=run(`(()=>{const near=[];for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)near.push([a+','+b,chunk(a,b).slice()]);const ceil=survey(0,0).ceil;return {light:true,cx:0,cz:0,H,near,ceil,lamps:true,blocked:names.map((_,v)=>!!opaque(v)),lit:names.map((_,v)=>glows(v))}})()`);
w.onmessage({data:q});
const equal=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
const lightOk=equal(run(`skyData(0,0,${q.ceil},opaque).L`),reply.sky.L)&&equal(run('lampData(0,0,opaque,glows)'),reply.lamp)&&reply.lamp.some(v=>v);
console.log((lightOk?'PASS ':'FAIL ')+'worker lighting matches');if(!lightOk)process.exitCode=1;
