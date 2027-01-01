// Builds terrain off the main thread. The stand-ins let the game scripts load without a page.
const stub=()=>{const s={};const p=new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>0:k===Symbol.iterator?function*(){}:k==='then'?undefined:k==='length'?0:(k in s?s[k]:(s[k]=stub())),set:(t,k,v)=>(s[k]=v,true),apply:()=>stub(),construct:()=>stub()});return p};
self.window=self;
for(const n of ["setInterval","setTimeout","requestAnimationFrame","addEventListener"])self[n]=()=>0;
for(const n of ['THREE','document','screen','Image','indexedDB','AudioContext','matchMedia'])self[n]=stub();
self.localStorage={getItem:()=>null,setItem(){},removeItem(){}};
Object.assign(self,{devicePixelRatio:1,innerWidth:800,innerHeight:400});
importScripts('core.js','worldgen.js','blocks.js');
let made=-1;
onmessage=({data:d})=>{
  if(d.light){
    H=d.H;chunks.clear();lx=undefined;
    for(const [k,c] of d.near)chunks.set(k,c);
    const blocked=v=>d.blocked[v],sky=skyData(d.cx,d.cz,d.ceil,blocked);
    const lamp=d.lamps?lampData(d.cx,d.cz,blocked,v=>d.lit[v]):null;
    postMessage({sky,lamp},lamp?[sky.L.buffer,lamp.buffer]:[sky.L.buffer]);
    return;
  }
  ({SEA,H,tall,high,lush,variety,biomes,structures,ravines}=d.cfg);dim=d.cfg.dim||'overworld';
  if(made!==d.epoch){names.splice(0,names.length,...d.names);setSeed(d.cfg.seed);made=d.epoch}
  edits=d.edits;chests={};
  for(const k of d.looted)chests[k]=0;
  const c=makeChunk(d.cx,d.cz),loot={};
  for(const k in chests)if(chests[k])loot[k]=chests[k];
  postMessage({k:d.k,epoch:d.epoch,c,loot},[c.buffer]);
};
