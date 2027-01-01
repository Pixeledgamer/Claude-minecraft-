const FACES=[
 [[1,0,0],.8,[[1,0,0],[1,1,0],[1,1,1],[1,0,1]]],
 [[-1,0,0],.8,[[0,0,1],[0,1,1],[0,1,0],[0,0,0]]],
 [[0,1,0],1,[[0,1,0],[0,1,1],[1,1,1],[1,1,0]]],
 [[0,-1,0],.5,[[0,0,0],[1,0,0],[1,0,1],[0,0,1]]],
 [[0,0,1],.65,[[1,0,1],[1,1,1],[0,1,1],[0,0,1]]],
 [[0,0,-1],.65,[[0,0,0],[0,1,0],[1,1,0],[1,0,0]]]];
// Original 16x16 textures, painted in code. Tile number = block id; 23 is grass side, 24 log end
const atlas=document.createElement('canvas');atlas.width=256;atlas.height=1024;
(function(){
  const g=atlas.getContext('2d'),r=rng(7);
  const dot=(t,x,y,c,f=1)=>{g.fillStyle='rgb('+[c>>16,c>>8&255,c&255].map(n=>Math.min(255,n*f|0))+')';g.fillRect((t&15)*16+x,(t>>4)*16+y,1,1)};
  const base=[0,0x6cbf4b,0x8a5a3b,0x8d929c,0x80582f,0x2f8a57,0xe5d08a,0xb9874a,0xb9874a,0,0x74767e,0xa9743f,0xcdeff5,0,0,0x3b7bd6,0xff6a1a,0x8d929c,0x8d929c,0xf2f6fa,0x2e7d45,0,0,0x8a5a3b,0xc09a63];
  base.forEach((c,t)=>{
    if(!c)return;
    for(let x=0;x<16;x++)for(let y=0;y<16;y++){
      let col=c,f=.85+r()*.3;
      if(t==23&&y<3+(x*7%3))col=0x6cbf4b;
      if(t==4)f*=x%4?1:.65;
      if(t==24)f*=Math.max(Math.abs(x-7.5),Math.abs(y-7.5))%3<1?.65:1;
      if((t==7||t==8||t==11)&&(y%4==3||(x+(y>>2)*5)%16==0))f*=.6;
      if((t==10||t==3)&&r()<.12)f*=.75;
      if(t==5&&r()<.2)f*=.55;
      if(t==15||t==16)f=(x+y*3)%8<2?1.2:.95;
      if(t==20&&x%5==2)f*=.6;
      dot(t,x,y,col,f);
    }
    for(let n=0;n<7&&(t==17||t==18);n++){const x=r()*14|0,y=r()*14|0;for(let i=0;i<4;i++)dot(t,x+i%2,y+(i>>1),t==17?0x25252a:0xd9a27c)}
    for(let i=4;i<12;i++){
      if(t==8){dot(t,i,4,0x5a3a20);dot(t,4,i,0x5a3a20)}
      if(t==10)for(let y=9;y<13;y++)dot(t,i,y,0x222222);
      if(t==11)for(let y=6;y<9;y++)if(i>6&&i<9)dot(t,i,y,0xd8d8d8);
    }
    if(t==12)g.clearRect((t&15)*16,(t>>4)*16,16,16);
    if(t==12)for(let i=0;i<16;i++){dot(t,i,15,0xffffff);dot(t,15,i,0xffffff);dot(t,i,0,0xffffff);dot(t,0,i,0xffffff);if(i>2&&i<7)dot(t,i,9-i,0xffffff)}
  });
})();
// Ids 38 and up: [name, colour, pattern]
const EXTRA=[];
{ const dyes={White:0xe9ecec,'Light Gray':0x8e8e86,Gray:0x3e4447,Black:0x1b1c20,Brown:0x724728,Red:0xa12722,Orange:0xf07613,Yellow:0xf8c527,
    Lime:0x70b919,Green:0x546d1b,Cyan:0x158991,'Light Blue':0x3aafd9,Blue:0x35399d,Purple:0x792aac,Magenta:0xbd44b3,Pink:0xed8dac};
  const mix=(a,b)=>[16,8,0].reduce((o,k)=>o|(((a>>k&255)+(b>>k&255)>>1)<<k),0);
  for(const [n,c] of Object.entries(dyes))EXTRA.push([n+' Wool',c,'wool'],[n+' Terracotta',mix(c,0x985e43),'flat'],[n+' Glazed Terracotta',c,'glazed'],
    [n+' Concrete',c,'flat'],[n+' Concrete Powder',c,'grain'],[n+' Stained Glass',c,'glass']);
  const woods={Oak:0xa9844f,Spruce:0x735231,Birch:0xc8b77a,Jungle:0xa97553,Acacia:0xad5d32,'Dark Oak':0x432b14,Mangrove:0x773936,Cherry:0xe2b3ad,'Pale Oak':0xe4d9d8,Crimson:0x693447,Warped:0x2b6963,Bamboo:0xc3ad50};
  for(const [n,c] of Object.entries(woods))EXTRA.push([n+' Log',mix(c,0x33271a),'bark'],[n+' Planks',c,'plank']);
  const stones={Granite:[0x9a6c59,'grain'],Diorite:[0xbfbfbf,'grain'],Andesite:[0x86868a,'grain'],Deepslate:[0x515155,'bark'],Tuff:[0x6c6d66,'grain'],
    'Stone Bricks':[0x7b7b7b,'brick'],Bricks:[0x966153,'brick'],'Mud Bricks':[0x89674f,'brick'],Sandstone:[0xd8ca9b,'flat'],'Red Sandstone':[0xb5621f,'flat'],
    Prismarine:[0x639c97,'wool'],Netherrack:[0x723232,'grain'],'Nether Bricks':[0x2c161a,'brick'],Basalt:[0x50505a,'bark'],Blackstone:[0x2a242a,'grain'],
    'End Stone':[0xdbde9e,'grain'],'Quartz Block':[0xece6df,'flat'],Obsidian:[0x150f23,'wool'],Calcite:[0xdfe0dc,'flat'],Clay:[0xa1a6b3,'flat']};
  for(const [n,[c,k]] of Object.entries(stones))EXTRA.push([n,c,k]);
  const g=atlas.getContext('2d'),r=rng(23);
  EXTRA.forEach(([,c,kind],n)=>{const t=38+n;
    for(let x=0;x<16;x++)for(let y=0;y<16;y++){
      let f=.96+r()*.08;
      if(kind=='wool')f=.88+r()*.16+((x+y)%4<2?.06:0);
      if(kind=='grain')f=.8+r()*.4;
      if(kind=='glazed'){const a=Math.abs(x-7.5),b=Math.abs(y-7.5);f=(a+b|0)%5<2?1.35:Math.max(a,b)>6?.65:1}
      if(kind=='glass')f=x%15==0||y%15==0?1.4:x==y&&x<7?1.5:1;
      if(kind=='bark')f*=x%4?1:.65;
      if(kind=='plank'&&(y%4==3||(x+(y>>2)*5)%16==0))f*=.6;
      if(kind=='brick'&&(y%4==3||(x+(y>>2&1)*4)%8==0))f*=.65;
      const see=kind=='glass'&&x>0&&x<15&&y>0&&y<15?.55:1;
      g.fillStyle='rgba('+[c>>16,c>>8&255,c&255].map(v=>Math.min(255,v*f|0))+','+see+')';g.fillRect((t&15)*16+x,(t>>4)*16+y,1,1);
    }
  });
}
names.push(...EXTRA.map(e=>e[0]));
// Give Deepslate a layered horizontal slate texture instead of vertical bark stripes
{ const g=atlas.getContext('2d'),ds=names.indexOf('Deepslate'),dr=rng(771);
  if(ds>=38){const tx=(ds&15)*16,ty=(ds>>4)*16;
    for(let y=0;y<16;y++){const band=(y%4===0||y%7===0)?.8:.96+(dr()-.5)*.08;
      for(let x=0;x<16;x++){const f=band+(dr()-.5)*.14-(x%6===y%3?.08:0);
        g.fillStyle='rgb('+[0x4c,0x4e,0x56].map(v=>Math.max(0,Math.min(255,v*f|0)))+')';
        g.fillRect(tx+x,ty+y,1,1);}}}}
// Shaped blocks reuse their parent's texture. Stairs take four ids, one per direction
const SHAPE={};
function shaped(base,kind,suffix,name){
  const id=names.length;
  for(let face=0;face<(kind=='stairs'?4:1);face++){SHAPE[names.length]={base,kind,face,off:face};names.push((name||names[base].replace(/ Planks$/,'').replace(/Bricks$/,'Brick').replace(' Block',''))+suffix)}
  return id;
}
// Blocks you can see through: they must not hide the faces behind them
const clearMemo={},clear=v=>clearMemo[v]??(clearMemo[v]=/Glass( Pane)?$/.test(names[v]||'')),opaque=v=>full(v)&&!clear(v);
const T=v=>TILE[v]??(SHAPE[v]?(TILE[SHAPE[v].base]??SHAPE[v].base):v), CRAFTED=[];
{ const last=38+EXTRA.length;
  for(const b of [3,7]){CRAFTED.push([shaped(b,'slab',' Slab'),6,[[b,b,b]]]);CRAFTED.push([shaped(b,'stairs',' Stairs'),4,[[b,0,0],[b,b,0],[b,b,b]]])}
  for(let b=38;b<last;b++){const n=names[b],k=EXTRA[b-38][2];
    if(/Planks$/.test(n)||(!/Wool|Terracotta|Concrete|Glass|Log/.test(n)&&k)){shaped(b,'slab',' Slab');shaped(b,'stairs',' Stairs')}
    if(/Wool$/.test(n))shaped(b,'carpet',' Carpet',n.replace(' Wool',''));
    if(/Stained Glass$/.test(n))shaped(b,'pane',' Pane');
  }
}
// Newer blocks are added after the old ids, so existing worlds stay valid
const PLANTS=[];
{ const g=atlas.getContext('2d');let tile=178;
  const dot=(t,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect((t&15)*16+x,(t>>4)*16+y,w,h)};
  const add=(name,base,kind,count,info=()=>({}))=>{const id=names.length;for(let off=0;off<count;off++){names.push(name);SHAPE[id+off]={base,kind,off,face:off&3,...info(off)}}return id};
  for(let b=38;b<38+EXTRA.length;b++){const n=names[b];
    if(/Planks$/.test(n)){const w=n.replace(' Planks','');
      const door=add(w+' Door',b,'door',16,o=>({open:o>>2&1,top:o>>3}));
      const trap=add(w+' Trapdoor',b,'trap',8,o=>({open:o>>2&1}));
      CRAFTED.push([door,3,[[7,7],[7,7],[7,7]]],[trap,2,[[7,7,7],[7,7,7]]]);
    }
    if(/Wool$/.test(n))add(n.replace(' Wool',' Bed'),b,'bed',1);
  }
  const t=tile++;dot(t,7,7,2,9,'#6b4a28');dot(t,7,5,2,2,'#f90');dot(t,7,4,2,1,'#ff8');
  CRAFTED.push([add('Torch',t,'torch',1),4,[[17],[9]]]);
  const flower=(name,colour,kind)=>{const t=tile++;
    if(kind=='grass')for(let x=1;x<16;x+=2){const h=5+(x*7%8);dot(t,x,16-h,1,h,colour)}
    else if(kind=='mush'){dot(t,7,11,2,5,'#ddc');dot(t,4,8,8,3,colour);dot(t,6,6,4,2,colour)}
    else{dot(t,7,7,2,9,'#3a7d2a');dot(t,4,11,3,2,'#3a7d2a');dot(t,5,3,6,5,colour);dot(t,6,2,4,7,colour);dot(t,7,4,2,2,'#fd3')}
    PLANTS.push(add(name,t,'plant',1));
  };
  flower('Short Grass','#5fae3f','grass');flower('Fern','#3f8f45','grass');flower('Dead Bush','#8a6a35','grass');flower('Sugar Cane','#9ed06a','grass');
  for(const [n,c] of [['Dandelion','#fd2'],['Poppy','#d22'],['Blue Orchid','#3bd'],['Allium','#b6d'],['Cornflower','#46d'],['Red Tulip','#e33'],['Orange Tulip','#f82'],['White Tulip','#eee'],['Pink Tulip','#f9b'],['Oxeye Daisy','#ffd']])flower(n,c);
  flower('Brown Mushroom','#96714d','mush');flower('Red Mushroom','#c22','mush');
}
const walkThrough=v=>SHAPE[v]&&(['plant','torch','plate','button','sign','hanging','boat','banner','candle'].includes(SHAPE[v].kind)||(SHAPE[v].kind=='gate'&&SHAPE[v].open));
// A thin panel against one side: 0 is the side nearest a player facing north
const side=(f,h)=>[[0,0,.8125,1,h,1],[.8125,0,0,1,h,1],[0,0,0,1,h,.1875],[0,0,0,.1875,h,1]][f&3];
// The rest of the wood set. TILE gives a full block another tile's picture
const TILE={};
{ const g=atlas.getContext('2d');let tile=195;
  const add=(name,base,kind,count=1,info=()=>({}))=>{const id=names.length;for(let off=0;off<count;off++){names.push(name);SHAPE[id+off]={base,kind,off,face:off&3,...info(off)}}return id};
  const cube=(name,t)=>{TILE[names.length]=t;names.push(name)};
  const paint=c=>{const t=tile++;for(let x=0;x<16;x++)for(let y=0;y<16;y++){const f=x%5?1:.85;
    g.fillStyle='rgb('+[c>>16,c>>8&255,c&255].map(v=>v*f|0)+')';g.fillRect((t&15)*16+x,(t>>4)*16+y,1,1)}return t};
  const woods=EXTRA.map((e,i)=>[e,38+i]).filter(([e])=>/ Planks$/.test(e[0]));
  for(const [[n,c],plank] of woods){
    const w=n.replace(' Planks',''),log=plank-1,nether=w=='Crimson'||w=='Warped',bamboo=w=='Bamboo';
    names[log]=bamboo?'Block of Bamboo':w+(nether?' Stem':' Log');
    const bare=paint(c);
    if(bamboo)cube('Block of Stripped Bamboo',bare);
    else{cube(w+(nether?' Hyphae':' Wood'),log);cube('Stripped '+w+(nether?' Stem':' Log'),bare);cube('Stripped '+w+(nether?' Hyphae':' Wood'),bare)}
    add(w+' Fence',plank,'fence');
    add(w+' Fence Gate',plank,'gate',8,o=>({open:o>>2&1}));
    add(w+' Pressure Plate',plank,'plate');
    add(w+' Button',plank,'button');
    add(w+' Sign',plank,'sign',4);
    add(w+' Hanging Sign',plank,'hanging',4);
    add(w+' Shelf',plank,'shelf',4);
    if(!nether){const b=bamboo?' Raft':' Boat';add(w+b,plank,'boat');add(w+b+' with Chest',plank,'boat',1,()=>({chest:1}))}
  }
  const m=paint(0xc3ad50);for(let i=0;i<16;i++){g.fillStyle='#8a7830';const x=(m&15)*16,y=(m>>4)*16;g.fillRect(x+i,y+7,1,1);g.fillRect(x+(i<8?3:11),y+i,1,1)}
  const id=names.length;cube('Bamboo Mosaic',m);
  add('Bamboo Mosaic Slab',m,'slab');add('Bamboo Mosaic Stairs',m,'stairs',4);
}
// The remaining colour items. ITEM entries are held, not placed
const ITEM={},COLOURS=[];
{ const add=(name,base,kind,count=1)=>{const id=names.length;for(let off=0;off<count;off++){names.push(name);SHAPE[id+off]={base,kind,off,face:off&3}}return id};
  EXTRA.forEach(([n,c],i)=>{if(!/ Wool$/.test(n))return;const colour=n.replace(' Wool',''),wool=38+i;COLOURS.push([colour,c]);
    add(colour+' Banner',wool,'banner',4);add(colour+' Candle',wool,'candle');add(colour+' Shulker Box',wool+1,'shulker');
    for(const type of ['Dye','Bundle','Harness']){ITEM[names.length]={type,colour,c};names.push(colour+' '+type)}
  });
}
const DYEABLE=['Wool','Carpet','Terracotta','Glazed Terracotta','Concrete','Concrete Powder','Stained Glass','Stained Glass Pane','Bed','Banner','Candle','Shulker Box'];
// The block this one turns into when dyed, or 0 if dye has no effect on it
function dyed(v,colour){
  const old=COLOURS.map(c=>c[0]).filter(c=>names[v].startsWith(c+' ')).sort((a,b)=>b.length-a.length)[0];
  if(!old||old==colour)return 0;
  const rest=names[v].slice(old.length+1);if(!DYEABLE.includes(rest))return 0;
  return names.indexOf(colour+' '+rest)+(SHAPE[v]?SHAPE[v].off:0);
}
function itemIcon(g,id){
  const {type,c}=ITEM[id];g.fillStyle='#'+c.toString(16).padStart(6,'0');
  const R={Lump:[[5,6,6,6],[4,8,8,3],[7,5,3,1]],Ingot:[[4,6,10,3],[2,9,10,3]],Nugget:[[6,7,4,3],[5,9,3,2]],Gem:[[6,3,4,2],[4,5,8,4],[5,9,6,2],[7,11,2,2]],Dust:[[3,10,10,3],[5,8,5,2],[11,6,2,2],[4,6,2,1]],Dye:[[5,7,6,6],[6,5,4,2],[7,13,2,1]],Bundle:[[4,7,8,7],[6,5,4,2],[5,3,2,2],[9,3,2,2]],Harness:[[2,5,12,3],[3,8,2,6],[11,8,2,6],[5,11,6,2]]};
  for(const r of R[type])g.fillRect(...r);
}
const full=v=>solid(v)&&!SHAPE[v];
// The boxes that make up a shaped block, inside a 1x1x1 cell
function boxes(v,x,y,z){
  const {kind,face,open}=SHAPE[v];
  if(kind=='fence'){const a=.375,b=.625,join=(i,k)=>{const n=get(x+i,y,z+k);return full(n)||(SHAPE[n]&&/fence|gate/.test(SHAPE[n].kind))};
    return [[a,0,a,b,1,b],join(-1,0)&&[0,.4,.44,a,.9,.56],join(1,0)&&[b,.4,.44,1,.9,.56],join(0,-1)&&[.44,.4,0,.56,.9,a],join(0,1)&&[.44,.4,b,.56,.9,1]].filter(Boolean)}
  if(kind=='gate'){const ns=face%2==0;
    if(!open)return [ns?[0,.3,.44,1,.95,.56]:[.44,.3,0,.56,.95,1]];
    return ns?[[0,.3,0,.12,.95,.5],[.88,.3,0,1,.95,.5]]:[[0,.3,0,.5,.95,.12],[0,.3,.88,.5,.95,1]]}
  if(kind=='banner'){const ns=face%2==0;return [[.46,0,.46,.54,1,.54],ns?[.15,.1,.4,.85,1,.46]:[.4,.1,.15,.46,1,.85]]}
  if(kind=='candle')return [[.4,0,.4,.6,.4,.6],[.48,.4,.48,.52,.52,.52]];
  if(kind=='shulker')return [[0,0,0,1,.55,1],[.04,.55,.04,.96,1,.96]];
  if(kind=='plate')return [[.07,0,.07,.93,.07,.93]];
  if(kind=='button')return [[.3,0,.37,.7,.12,.63]];
  if(kind=='sign'||kind=='hanging'){const ns=face%2==0,y0=kind=='sign'?.45:.2,board=ns?[0,y0,.44,1,y0+.5,.56]:[.44,y0,0,.56,y0+.5,1];
    return kind=='sign'?[board,[.44,0,.44,.56,.45,.56]]:[board,[.47,.7,.47,.53,1,.53]]}
  if(kind=='shelf')return [[[0,0,.65,1,1,1],[.65,0,0,1,1,1],[0,0,0,1,1,.35],[0,0,0,.35,1,1]][face]];
  if(kind=='boat')return [[0,0,0,1,.4,1]];
  if(kind=='door')return [side(face+open,1)];
  if(kind=='trap')return [open?side(face,1):[0,0,0,1,.1875,1]];
  if(kind=='bed')return [[0,0,0,1,.5,1],[.15,.5,.1,.85,.62,.4]];
  if(kind=='torch')return [[.4375,0,.4375,.5625,.65,.5625]];
  if(kind=='plant')return [[.2,0,.2,.8,.75,.8]];
  if(kind=='slab')return [[0,0,0,1,.5,1]];
  if(kind=='carpet')return [[0,0,0,1,.0625,1]];
  if(kind=='stairs')return [[0,0,0,1,.5,1],[[0,.5,0,1,1,.5],[0,.5,0,.5,1,1],[0,.5,.5,1,1,1],[.5,.5,0,1,1,1]][face]];
  // Panes reach out to whatever is beside them
  const a=.4375,b=.5625,join=(i,k)=>solid(get(x+i,y,z+k));
  let w=join(-1,0),e=join(1,0),n=join(0,-1),so=join(0,1);
  if(!(w||e||n||so))w=e=n=so=true;
  return [[a,0,a,b,1,b],w&&[0,0,a,a,1,b],e&&[b,0,a,1,1,b],n&&[a,0,0,b,1,a],so&&[a,0,b,b,1,1]].filter(Boolean);
}
const tex=new THREE.CanvasTexture(atlas);tex.magFilter=tex.minFilter=THREE.NearestFilter;tex.generateMipmaps=false;
const mat=new THREE.MeshBasicMaterial({map:tex,vertexColors:true,alphaTest:.5}),wet=new THREE.MeshBasicMaterial({map:tex,vertexColors:true,transparent:true,opacity:.65}),meshes={};
// Shader effects: moving water with glints, richer colour and a warm sunset tint
// Stone and masonry batch. Their textures use the lower half of the atlas
{ const g=atlas.getContext('2d');let t=256;
  for(const [n,c,pat,sh] of [['Cobblestone', '80838a', 'c', '1'], ['Mossy Cobblestone', '6f8560', 'c', '1'], ['Smooth Stone', '9aa0a8', 's', '1'], ['Mossy Stone Bricks', '768a6c', 'b', '1'], ['Cracked Stone Bricks', '7b7e85', 'b', '0'], ['Chiseled Stone Bricks', '8b8f97', 'h', '0'], ['Polished Granite', 'a8745f', 's', '1'], ['Polished Diorite', 'd0d0d2', 's', '1'], ['Polished Andesite', '868a8c', 's', '1'], ['Cobbled Deepslate', '50525a', 'c', '1'], ['Polished Deepslate', '484a52', 's', '1'], ['Deepslate Bricks', '45474e', 'b', '1'], ['Deepslate Tiles', '3a3c42', 't', '1'], ['Dark Prismarine', '33594d', 't', '1'], ['Polished Blackstone Bricks', '37323a', 'b', '1'], ['Cracked Deepslate Bricks', '404249', 'b', '0'], ['Cracked Deepslate Tiles', '36383e', 't', '0'], ['Chiseled Deepslate', '42444b', 'h', '0'], ['Chiseled Sandstone', 'd6c686', 'h', '0'], ['Cut Sandstone', 'dccd92', 't', '1'], ['Smooth Sandstone', 'e0d297', 's', '1'], ['Chiseled Red Sandstone', 'b45f27', 'h', '0'], ['Cut Red Sandstone', 'bc652d', 't', '1'], ['Smooth Red Sandstone', 'bf682e', 's', '1'], ['Prismarine Bricks', '63a797', 'b', '1'], ['Red Nether Bricks', '57171a', 'b', '1'], ['Cracked Nether Bricks', '33181c', 'b', '0'], ['Chiseled Nether Bricks', '391a1f', 'h', '0'], ['Polished Tuff', '72756d', 's', '1'], ['Tuff Bricks', '6a6d64', 'b', '1'], ['Chiseled Tuff', '65685f', 'h', '0'], ['End Stone Bricks', 'dde0a4', 'b', '1'], ['Polished Blackstone', '3c3741', 's', '1'], ['Chiseled Polished Blackstone', '39343e', 'h', '0'], ['Cracked Polished Blackstone Bricks', '322d37', 'b', '0'], ['Smooth Basalt', '55565c', 'c', '0'], ['Polished Basalt', '66676d', 's', '0'], ['Quartz Bricks', 'e8e3da', 'b', '0'], ['Smooth Quartz', 'ece8e0', 's', '1'], ['Chiseled Quartz Block', 'e4dfd5', 'h', '0'], ['Quartz Pillar', 'e6e1d8', 't', '0'], ['Purpur Block', 'a97ba9', 't', '1'], ['Purpur Pillar', 'ae82ae', 'b', '0'], ['Packed Mud', '8e6a50', 'c', '0'], ['Crying Obsidian', '2c1252', 'c', '0'], ['Dripstone Block', '86705c', 'c', '0']]){
    const rand=rng(t*977),v=parseInt(c,16);
    for(let x=0;x<16;x++)for(let y=0;y<16;y++){
      let f=.92+rand()*.16;
      if(pat=='c'&&rand()<.25)f*=.78;
      if(pat=='b'&&(y%8==7||x==(y<8?15:7)))f*=.65;
      if(pat=='t'&&(x%8==7||y%8==7))f*=.65;
      if(pat=='s'&&(x%15==0||y%15==0))f*=.82;
      if(pat=='h'&&Math.max(Math.abs(x-7.5),Math.abs(y-7.5))%3<1)f*=.7;
      g.fillStyle='rgb('+[v>>16,v>>8&255,v&255].map(k=>Math.min(255,k*f)|0)+')';g.fillRect((t&15)*16+x,(t>>4)*16+y,1,1);
    }
    const id=names.length;TILE[id]=t++;names.push(n);
    if(sh=='1'){const stem=n.replace('Bricks','Brick').replace('Tiles','Tile').replace(' Block','');
      CRAFTED.push([shaped(id,'slab',' Slab',stem),6,[[id,id,id]]],[shaped(id,'stairs',' Stairs',stem),4,[[id,0,0],[id,id,0],[id,id,id]]]);if(!/^(Smooth|Cut|Purpur)/.test(n))CRAFTED.push([shaped(id,'fence',' Wall',stem),6,[[id,id,id],[id,id,id]]]);}
    if(n=='Stone Bricks')CRAFTED.push([id,4,[[3,3],[3,3]]]);
  }
}
for(const n of ['Andesite', 'Blackstone', 'Bricks', 'Mud Bricks', 'Nether Bricks']){const b=names.indexOf(n);if(b>0)CRAFTED.push([shaped(b,'fence',' Wall',n.replace('Bricks','Brick')),6,[[b,b,b],[b,b,b]]])}
// Copper: four ages, each plain and waxed
{ const g=atlas.getContext('2d');let t=352;
  const add=(name,base,kind,count,info=()=>({}))=>{const id=names.length;for(let off=0;off<count;off++){names.push(name);SHAPE[id+off]={base,kind,off,face:off&3,...info(off)}}return id};
  const ages=[['',0xc06b4d],['Exposed ',0xa47e68],['Weathered ',0x6d9a6f],['Oxidized ',0x52a386]];
  const tiles=ages.map(([,v],age)=>['plain','cut','chiseled','grate','bulb'].map(pat=>{
    const rand=rng(t*977);
    for(let x=0;x<16;x++)for(let y=0;y<16;y++){
      let f=.92+rand()*.16,r=Math.max(Math.abs(x-7.5),Math.abs(y-7.5));
      if(pat=='plain'&&(x%15==0||y%15==0))f*=.8;
      if(pat=='cut'&&(x%8==7||y%8==7))f*=.65;
      if(pat=='chiseled'&&r%3<1)f*=.65;
      if(pat=='grate'&&x%4>1&&y%4>1)f*=.35;
      if(pat=='bulb'&&r<4)f*=1.45;
      g.fillStyle='rgb('+[v>>16,v>>8&255,v&255].map(k=>Math.min(255,k*f)|0)+')';g.fillRect((t&15)*16+x,(t>>4)*16+y,1,1);
    }
    return t++;
  }));
  for(const wax of ['','Waxed '])ages.forEach(([age],n)=>{
    const p=wax+age,cube=(name,k)=>{const id=names.length;TILE[id]=tiles[n][k];names.push(name);return id};
    const block=cube(p?p+'Copper':'Block of Copper',0),cut=cube(p+'Cut Copper',1);
    cube(p+'Chiseled Copper',2);cube(p+'Copper Grate',3);cube(p+'Copper Bulb',4);
    CRAFTED.push([cut,4,[[block,block],[block,block]]],
      [shaped(cut,'slab',' Slab',p+'Cut Copper'),6,[[cut,cut,cut]]],
      [shaped(cut,'stairs',' Stairs',p+'Cut Copper'),4,[[cut,0,0],[cut,cut,0],[cut,cut,cut]]],
      [add(p+'Copper Door',block,'door',16,o=>({open:o>>2&1,top:o>>3})),3,[[block,block],[block,block],[block,block]]],
      [add(p+'Copper Trapdoor',block,'trap',8,o=>({open:o>>2&1})),2,[[block,block,block],[block,block,block]]]);
  });
}
// Copper, part two: ore, bars, lanterns, chains, lightning rods and chests
let COPPER_ORE=0;
{ const g=atlas.getContext('2d');let t=384;
  const paint=(col,test,seed=t)=>{const rand=rng(seed*977);
    for(let x=0;x<16;x++)for(let y=0;y<16;y++){const f=.92+rand()*.16,v=test(x,y,col);if(v===0)continue;
      g.fillStyle='rgb('+[v>>16,v>>8&255,v&255].map(k=>Math.min(255,k*f)|0)+')';g.fillRect((t&15)*16+x,(t>>4)*16+y,1,1)}
    return t++};
  const cube=(name,tile)=>{const id=names.length;TILE[id]=tile;names.push(name);return id};
  const speck=base=>(x,y)=>((x>>1)*7+(y>>1)*5)%11<2?0xd97b52:base;
  COPPER_ORE=cube('Copper Ore',paint(0,speck(0x8d929c)));
  cube('Deepslate Copper Ore',paint(0,speck(0x4a4c54)));
  cube('Block of Raw Copper',paint(0,speck(0x9c5a44)));
  const ages=[['',0xc06b4d],['Exposed ',0xa47e68],['Weathered ',0x6d9a6f],['Oxidized ',0x52a386]];
  const tiles=ages.map(([,col])=>[
    paint(col,(x,y,c)=>x%5==1||x%5==2||y<2||y>13?c:0),
    paint(col,(x,y,c)=>x>4&&x<11&&y>6?(x>6&&x<9&&y>8&&y<14?0xffd873:c):(x>6&&x<9&&y>3?c:0)),
    paint(col,(x,y,c)=>(x==7||x==8)&&y%5<4?c:0),
    paint(col,(x,y,c)=>(x==7||x==8)||(y<4&&x>4&&x<11)?c:0),
    paint(col,(x,y,c)=>x%15==0||y%15==0||y==6?0x4a3228:(x>6&&x<9&&y>4&&y<10?0xdddddd:c))]);
  for(const wax of ['','Waxed '])ages.forEach(([age],n)=>{
    const p=wax+age;
    ['Bars','Lantern','Chain','Lightning Rod'].forEach((part,k)=>{
      const id=names.length;names.push(p+(k==3?'':'Copper ')+part);
      SHAPE[id]={base:id,kind:['pane','torch','plant','plant'][k],off:0,face:0};TILE[id]=tiles[n][k];
    });
    cube(p+'Copper Chest',tiles[n][4]);
  });
}
// Terrain and ores. Ores appear by depth in tall worlds
let GLOWSTONE=-1,ORE=()=>3;
{ const g=atlas.getContext('2d');let t=416;
  for(const [n,base,fleck] of [['Gold Ore', '8d929c', 'f5cf3a'], ['Deepslate Gold Ore', '4a4c54', 'f5cf3a'], ['Redstone Ore', '8d929c', 'd62b20'], ['Deepslate Redstone Ore', '4a4c54', 'd62b20'], ['Lapis Lazuli Ore', '8d929c', '2a55c4'], ['Deepslate Lapis Lazuli Ore', '4a4c54', '2a55c4'], ['Diamond Ore', '8d929c', '5ee6dc'], ['Deepslate Diamond Ore', '4a4c54', '5ee6dc'], ['Emerald Ore', '8d929c', '27c45a'], ['Deepslate Emerald Ore', '4a4c54', '27c45a'], ['Deepslate Coal Ore', '4a4c54', '1d1d20'], ['Deepslate Iron Ore', '4a4c54', 'd8a98a'], ['Nether Gold Ore', '6f3435', 'f5cf3a'], ['Nether Quartz Ore', '6f3435', 'ece6df'], ['Ancient Debris', '5a4038', '8a6a5c'], ['Block of Coal', '222226', ''], ['Block of Iron', 'dfe2e4', ''], ['Block of Gold', 'f5cf3a', ''], ['Block of Redstone', 'b11f16', ''], ['Block of Lapis Lazuli', '2a4fb0', ''], ['Block of Diamond', '6fe3da', ''], ['Block of Emerald', '2fbd60', ''], ['Block of Raw Iron', 'b39078', ''], ['Block of Raw Gold', 'd9a72e', ''], ['Block of Amethyst', '8a63c4', ''], ['Block of Netherite', '433d41', ''], ['Coarse Dirt', '75503a', ''], ['Rooted Dirt', '8d6a50', ''], ['Podzol', '6a4a26', ''], ['Mycelium', '7a6a72', ''], ['Mud', '3f3b3e', ''], ['Gravel', '857f7c', ''], ['Moss Block', '5c7a2d', ''], ['Soul Sand', '4e3a2f', ''], ['Soul Soil', '453328', ''], ['Packed Ice', '8db4f0', ''], ['Blue Ice', '6fa2f5', ''], ['Magma Block', '8e3a16', ''], ['Glowstone', 'e8b85a', ''], ['Red Sand', 'bd6a2a', '']]){
    if(names.includes(n))continue;
    const rand=rng(t*977),b=parseInt(base,16),o=parseInt(fleck||base,16);
    for(let x=0;x<16;x++)for(let y=0;y<16;y++){
      const v=fleck&&((x>>1)*7+(y>>1)*5)%11<2?o:b,f=(fleck||n.startsWith('Block of')?.92:.82)+rand()*(fleck?.16:.3)-(n.startsWith('Block of')&&(x%15==0||y%15==0)?.2:0);
      g.fillStyle='rgb('+[v>>16,v>>8&255,v&255].map(k=>Math.min(255,k*f)|0)+')';g.fillRect((t&15)*16+x,(t>>4)*16+y,1,1);
    }
    TILE[names.length]=t++;names.push(n);
  }
  GLOWSTONE=names.indexOf('Glowstone');
  const id=n=>names.indexOf(n);
  // rarity band, highest and lowest level
  const bands=[[.052,COPPER_ORE,0,64],[.057,'Gold',0,20],[.064,'Redstone',0,14],[.068,'Lapis Lazuli',0,20],[.071,'Diamond',0,10],[.073,'Emerald',30,64]]
    .map(([top,n,lo,hi])=>[top,typeof n=='number'?[n,id('Deepslate Copper Ore')]:[id(n+' Ore'),id('Deepslate '+n+' Ore')],lo,hi]);
  let from=.037;for(const b of bands){b.push(from);from=b[0]}
  ORE=(r,y)=>{const b=bands.find(([top,,lo,hi,start])=>r>=start&&r<top&&y>=lo&&y<hi);return b?b[1][y<8?1:0]:3};
}
// Terrain extras, materials, and what ores drop
const DROPS={};
{ const g=atlas.getContext('2d');let t=464;
  const tile=(c,test)=>{const rand=rng(t*977),v=parseInt(c,16);
    for(let x=0;x<16;x++)for(let y=0;y<16;y++){if(!test(x,y))continue;const f=.82+rand()*.3;
      g.fillStyle='rgb('+[v>>16,v>>8&255,v&255].map(k=>Math.min(255,k*f)|0)+')';g.fillRect((t&15)*16+x,(t>>4)*16+y,1,1)}
    return t++};
  for(const [n,c] of [['Nether Wart Block', '7a1214'], ['Warped Wart Block', '17747a'], ['Shroomlight', 'f09a45'], ['Crimson Nylium', '8a1f25'], ['Warped Nylium', '2b7268'], ['Dirt Path', '9c8248'], ['Farmland', '5f3f27'], ['Bedrock', '4c4c4c'], ['Budding Amethyst', '7a52b4']]){if(names.includes(n))continue;TILE[names.length]=tile(c,()=>true);names.push(n)}
  ['Small Amethyst Bud', 'Medium Amethyst Bud', 'Large Amethyst Bud', 'Amethyst Cluster', 'Pointed Dripstone'].forEach((n,k)=>{if(names.includes(n))return;const id=names.length,drip=n=='Pointed Dripstone';names.push(n);
    SHAPE[id]={base:id,kind:'plant',off:0,face:0};
    TILE[id]=tile(drip?'86705c':'a77be0',drip?(x,y)=>Math.abs(x-7.5)<(16-y)/4:(x,y)=>y>12-k*3&&x%5>1&&y>12-k*3+Math.abs(x%5-3)*2)});
  for(const [n,type,c] of [['Coal', 'Lump', '2b2b2e'], ['Charcoal', 'Lump', '4a3a30'], ['Raw Iron', 'Lump', 'd8a98a'], ['Raw Gold', 'Lump', 'f0b93c'], ['Raw Copper', 'Lump', 'd97b52'], ['Gold Ingot', 'Ingot', 'f5cf3a'], ['Copper Ingot', 'Ingot', 'c06b4d'], ['Netherite Ingot', 'Ingot', '4a4346'], ['Iron Nugget', 'Nugget', 'dfe2e4'], ['Gold Nugget', 'Nugget', 'f5cf3a'], ['Copper Nugget', 'Nugget', 'c06b4d'], ['Diamond', 'Gem', '5ee6dc'], ['Emerald', 'Gem', '27c45a'], ['Lapis Lazuli', 'Gem', '2a55c4'], ['Nether Quartz', 'Gem', 'ece6df'], ['Amethyst Shard', 'Gem', 'a77be0'], ['Redstone Dust', 'Dust', 'd62b20'], ['Netherite Scrap', 'Lump', '6a4e44'], ['Flint', 'Lump', '3c3c40']]){if(names.includes(n))continue;ITEM[names.length]={type,colour:n,c:parseInt(c,16)};names.push(n)}
  const id=n=>names.indexOf(n),drop=(ore,item,count=1)=>{for(const n of [ore+' Ore','Deepslate '+ore+' Ore'])if(id(n)>0)DROPS[id(n)]=[id(item),count]};
  drop('Coal','Coal');drop('Iron','Raw Iron');drop('Copper','Raw Copper',3);drop('Gold','Raw Gold');drop('Diamond','Diamond');drop('Emerald','Emerald');drop('Lapis Lazuli','Lapis Lazuli',6);drop('Redstone','Redstone Dust',4);
  if(id('Deepslate')>0&&id('Cobbled Deepslate')>0)DROPS[id('Deepslate')]=[id('Cobbled Deepslate'),1];
  if(id('Coal')>0)DROPS[17]=[id('Coal'),1];
  if(id('Raw Iron')>0)DROPS[18]=[id('Raw Iron'),1];
  // Deepslate variant progression and copper lightning rod crafting recipes
  for(const [from,to,qty] of [['Cobbled Deepslate','Polished Deepslate',4],['Polished Deepslate','Deepslate Bricks',4],['Deepslate Bricks','Deepslate Tiles',4]]){
    const a=id(from),b=id(to);if(a>0&&b>0)CRAFTED.push([b,qty,[[a,a],[a,a]]]);
  }
  if(id('Cobbled Deepslate Slab')>0&&id('Chiseled Deepslate')>0)CRAFTED.push([id('Chiseled Deepslate'),1,[[id('Cobbled Deepslate Slab')],[id('Cobbled Deepslate Slab')]]]);
  if(id('Copper Ingot')>0&&id('Lightning Rod')>0)CRAFTED.push([id('Lightning Rod'),1,[[id('Copper Ingot')],[id('Copper Ingot')],[id('Copper Ingot')]]]);
  DROPS[id('Nether Quartz Ore')]=[id('Nether Quartz'),1];DROPS[id('Nether Gold Ore')]=[id('Gold Nugget'),4];
  // nine small make one big, and back again
  for(const [small,big] of [['Coal','Block of Coal'],['Raw Iron','Block of Raw Iron'],['Raw Gold','Block of Raw Gold'],['Raw Copper','Block of Raw Copper'],['Iron ingot','Block of Iron'],['Gold Ingot','Block of Gold'],['Copper Ingot','Block of Copper'],['Diamond','Block of Diamond'],['Emerald','Block of Emerald'],['Lapis Lazuli','Block of Lapis Lazuli'],['Redstone Dust','Block of Redstone'],['Netherite Ingot','Block of Netherite'],['Iron Nugget','Iron ingot'],['Gold Nugget','Gold Ingot'],['Copper Nugget','Copper Ingot']]){
    const a=id(small),b=id(big);if(a<0||b<0)continue;
    CRAFTED.push([b,1,[[a,a,a],[a,a,a],[a,a,a]]],[a,9,[[b]]]);
  }
  CRAFTED.push([id('Torch'),4,[[id('Coal')],[9]]]);
}
{ const g=atlas.getContext('2d');let t=488;
  for(const [n,c] of [['Suspicious Sand', 'cdb775'], ['Suspicious Gravel', '6f6a68'], ['Muddy Mangrove Roots', '4a3d30'], ['Reinforced Deepslate', '33383a'], ['Pale Moss Block', 'a9b0a2']]){const rand=rng(t*977),v=parseInt(c,16);
    for(let x=0;x<16;x++)for(let y=0;y<16;y++){const f=.75+rand()*.4;g.fillStyle='rgb('+[v>>16,v>>8&255,v&255].map(k=>Math.min(255,k*f)|0)+')';g.fillRect((t&15)*16+x,(t>>4)*16+y,1,1)}
    TILE[names.length]=t++;names.push(n)}
}
const SHROOM=names.indexOf('Shroomlight');DROPS[names.indexOf('Amethyst Cluster')]=[names.indexOf('Amethyst Shard'),4];
// Budding amethyst slowly grows a crystal on top of itself
setInterval(()=>{
  const stages=['Small Amethyst Bud','Medium Amethyst Bud','Large Amethyst Bud','Amethyst Cluster'].map(n=>names.indexOf(n));
  let grew=false;
  for(const [k,v] of Object.entries(edits)){
    if(names[v]!='Budding Amethyst'||Math.random()>.25)continue;
    const [x,y,z]=k.split(',').map(Number),top=get(x,y+1,z),i=stages.indexOf(top);
    if(!top||(i>=0&&i<3)){set(x,y+1,z,stages[i+1]);grew=true}
  }
  if(grew){buildAll();save()}
},20000);
let fancy=true;try{fancy=localStorage.getItem('shaders')!=='off'}catch(e){}
const U={uTime:{value:0},uFx:{value:fancy?1:0},uDusk:{value:0}};
function shade(material,wave){
  material.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,U,{uWave:{value:wave}});
    const head='varying vec3 vTile;varying float vLamp;uniform float uTime;uniform float uFx;uniform float uWave;uniform float uDusk;varying vec3 vPos;\n';
    sh.vertexShader='attribute float lamp;attribute vec3 tile;\n'+head+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vPos=position;vLamp=lamp;vTile=tile;
      transformed.y+=uFx*uWave*(sin(position.x*1.7+uTime*2.0)*0.04+cos(position.z*1.3+uTime*1.6)*0.04-0.08);`);
    sh.fragmentShader=head+sh.fragmentShader.replace('#include <map_fragment>',`
      vec2 auv=vTile.z>0.5?vTile.xy+(0.02+fract(vUv)*0.96)/vec2(16.0,64.0):vUv;
      diffuseColor*=mapTexelToLinear(texture2D(map,auv));`).replace('#include <dithering_fragment>',`#include <dithering_fragment>
      gl_FragColor.rgb=max(gl_FragColor.rgb,texture2D(map,auv).rgb*vLamp*vec3(1.0,0.85,0.6));
      vec3 c=gl_FragColor.rgb;
      float grey=dot(c,vec3(0.299,0.587,0.114));
      vec3 g=mix(vec3(grey),c,1.25);
      g=(g-0.5)*1.08+0.5;
      g*=mix(vec3(1.0),vec3(1.18,0.92,0.74),uDusk);
      g+=uWave*pow(max(0.0,sin(vPos.x*3.1+uTime*1.7)*sin(vPos.z*2.7-uTime*1.3)),8.0)*0.35;
      gl_FragColor.rgb=mix(c,clamp(g,0.0,1.0),uFx);`);
  };
}
const pane=new THREE.MeshBasicMaterial({map:tex,vertexColors:true,transparent:true,alphaTest:.05,depthWrite:false});
wet.side=THREE.DoubleSide;shade(mat,0);shade(wet,1);shade(pane,0);
// Ray traced sunlight: walk a ray from block to block towards the sun until it hits something
const SUN=[.48,.8,.36];
let shadows=true;try{shadows=localStorage.getItem('shadows')!=='off'}catch(e){}
function sunlit(x,y,z,ceil=H){
  let X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z);
  const dx=1/SUN[0],dy=1/SUN[1],dz=1/SUN[2];
  let tx=(X+1-x)*dx,ty=(Y+1-y)*dy,tz=(Z+1-z)*dz;
  while(Y<ceil){
    if(opaque(get(X,Y,Z)))return false;
    if(tx<ty&&tx<tz){X++;tx+=dx}else if(ty<tz){Y++;ty+=dy}else{Z++;tz+=dz}
  }
  return true;
}
const openSky=(x,y,z)=>{for(;y<H;y++)if(opaque(get(x,y,z)))return false;return true};
// Block light: spread outwards from torches and lava, losing one level per block
const AMETHYST_CLUSTER=names.indexOf('Amethyst Cluster');
const glows=v=>v==16||v==GLOWSTONE||v==SHROOM||v==AMETHYST_CLUSTER||names[v]=='Nether Portal'||names[v]=='End Portal'||names[v]=='End Gateway'||names[v]=='End Rod'||!!(SHAPE[v]&&SHAPE[v].kind=='torch');
const lampLight=(cx,cz)=>lampRead(cx,cz,lampData(cx,cz,opaque,glows));
function lampData(cx,cz,blocked,lit){
  const R=14,W=16+2*R,L=new Uint8Array(W*W*H),q=[],ox=cx*16-R,oz=cz*16-R;
  const idx=(i,y,j)=>i+W*(j+W*y);
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
    const c=chunk(cx+a,cz+b);
    for(let n=0;n<c.length;n++){
      if(!lit(c[n]))continue;
      const i=(a*16+(n&15))+R,j=(b*16+(n>>4&15))+R,y=n>>8;
      if(i>=0&&i<W&&j>=0&&j<W){L[idx(i,y,j)]=14;q.push([i,y,j])}
    }
  }
  for(let h=0;h<q.length;h++){
    const [i,y,j]=q[h],l=L[idx(i,y,j)]-1;if(l<1)continue;
    for(const [d] of FACES){
      const a=i+d[0],b=y+d[1],c=j+d[2];
      if(a<0||a>=W||c<0||c>=W||b<0||b>=H||L[idx(a,b,c)]>=l||blocked(get(ox+a,b,oz+c)))continue;
      L[idx(a,b,c)]=l;q.push([a,b,c]);
    }
  }
  return L;
}
function lampRead(cx,cz,L){
  const R=14,W=16+2*R,ox=cx*16-R,oz=cz*16-R;
  return (x,y,z)=>y<0||y>=H?0:L[x-ox+W*(z-oz+W*y)]/14;
}
const topOf=c=>{let n=c.length-1;while(n>0&&!c[n])n--;return n>>8};
// Sky light: full under open sky, one level weaker for each step into cover
const BRIGHT=Array.from({length:15},(_,l)=>.07+.93*Math.pow(l/14,1.7));
const skyLight=(cx,cz,ceil)=>skyRead(cx,cz,skyData(cx,cz,ceil,opaque));
function skyData(cx,cz,ceil,blocked){
  const R=12,W=16+2*R,h=Math.min(H,ceil+2),A=W*W,L=new Uint8Array(A*h),wall=new Uint8Array(A*h),q=[],ox=cx*16-R,oz=cz*16-R;
  for(let i=0;i<W;i++)for(let j=0;j<W;j++){
    const c=chunk((ox+i)>>4,(oz+j)>>4),base=((ox+i)&15)+16*((oz+j)&15);let open=true;
    for(let y=h-1;y>=0;y--){const n=i+W*j+A*y,v=c[base+256*y];
      if(v&&blocked(v)){wall[n]=1;open=false}else if(open)L[n]=14}
  }
  // Only lit cells beside a dark one need to spread
  const STEPS=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
  for(let n=0;n<L.length;n++){if(L[n]!=14)continue;const i=n%W,j=(n/W|0)%W;
    if((i>0&&!L[n-1]&&!wall[n-1])||(i<W-1&&!L[n+1]&&!wall[n+1])||(j>0&&!L[n-W]&&!wall[n-W])||(j<W-1&&!L[n+W]&&!wall[n+W]))q.push(n)}
  for(let k=0;k<q.length;k++){
    const n=q[k],l=L[n]-1;if(l<1)continue;
    const i=n%W,j=(n/W|0)%W,y=n/A|0;
    for(const [a,b,c] of STEPS){
      const x=i+a,yy=y+b,z=j+c;if(x<0||x>=W||z<0||z>=W||yy<0||yy>=h)continue;
      const m=x+W*z+A*yy;if(wall[m]||L[m]>=l)continue;L[m]=l;q.push(m);
    }
  }
  return {L,h};
}
function skyRead(cx,cz,{L,h}){
  const R=12,W=16+2*R,A=W*W,ox=cx*16-R,oz=cz*16-R;
  return (x,y,z)=>y>=h?1:y<0?BRIGHT[0]:BRIGHT[L[x-ox+W*(z-oz)+A*y]];
}
function survey(cx,cz){
  const c=chunk(cx,cz),top=topOf(c);let mask=0,ceil=top;
  for(let n=0;n<(top+1)*256;n++){const v=c[n];if(v)mask|=1<<(v==15?1:clear(v)?2:0)}
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)ceil=Math.max(ceil,topOf(chunk(cx+a,cz+b)));
  return {top,mask,ceil};
}
const context=(s,sky,lamp)=>({top:s.top,mask:s.mask,ceil:Math.min(H,s.ceil+12),sky,lamp:lamp||(()=>0)});
function prepare(cx,cz){
  const s=survey(cx,cz);
  return context(s,skyLight(cx,cz,s.ceil),s.mask&5?lampLight(cx,cz):null);
}
const remember=(k,ctx)=>{prepared.set(k,ctx);if(prepared.size>12)prepared.delete(prepared.keys().next().value)};
const SECTIONS=H>>4,ALL_SECTIONS=[...Array(SECTIONS).keys()];
function build(cx,cz,water,ctx,only=ALL_SECTIONS){
  const k=cx+','+cz+['','w','g'][water|0];
  let group=meshes[k];if(!group){group=meshes[k]=new THREE.Group();scene.add(group)}
  for(const s of only){
  const old=group.children.find(m=>m.userData.s==s);if(old){group.remove(old);old.geometry.dispose()}
  const lampAt=ctx.lamp,lamp=[],tiles=[],flat=new Map();
  const rays=new Map();
  const pos=[],col=[],uv=[];
  for(let x=cx*16;x<cx*16+16;x++)for(let z=cz*16;z<cz*16+16;z++)for(let y=s*16;y<Math.min(s*16+16,ctx.top+1)&&ctx.mask&(1<<(water|0));y++){
    const v=get(x,y,z);if(!v||(v==15?1:clear(v)?2:0)!==(water|0))continue;
    if(SHAPE[v]){
      const t=T(v),dim=Math.max(ctx.sky(x,y,z),ctx.sky(x,y+1,z)),kind=SHAPE[v].kind;
      const vert=(cx1,cy,cz1,u,w)=>{tiles.push(0,0,0);lamp.push(lampAt(x,y,z));pos.push(x+cx1,y+cy,z+cz1);col.push(dim,dim,dim);uv.push(((t&15)+.02+u*.96)/16,(63-(t>>4)+.02+w*.96)/64)};
      if(kind=='plant'||kind=='torch'){
        // Two crossed cards, each drawn from both sides
        for(const [a,b] of [[0,1],[1,0]])for(const order of [[0,1,2,0,2,3],[0,2,1,0,3,2]])for(const i of order){
          const u=i==1||i==2?1:0,w=i>1?1:0;vert(u?b:a,w,u,u,w)}
        continue;
      }
      for(const b of boxes(v,x,y,z))for(const [d,light,q] of FACES)for(const i of [0,1,2,0,2,3]){
        const c=[0,1,2].map(a=>q[i][a]?b[a+3]:b[a]),m=light*dim;
        tiles.push(0,0,0);pos.push(x+c[0],y+c[1],z+c[2]);col.push(m,m,m);lamp.push(lampAt(x,y,z));
        uv.push(((t&15)+.02+(d[0]?c[2]:c[0])*.96)/16,(63-(t>>4)+.02+(d[1]?c[2]:c[1])*.96)/64);
      }
      continue;
    }
    
    for(let face=0;face<6;face++){
      const [d,light,q]=FACES[face];
      const n=get(x+d[0],y+d[1],z+d[2]);if(opaque(n)||n==v)continue;
      const ao=q.map(c=>{
        const [a,b]=[0,1,2].filter(k=>!d[k]),n0=[x+d[0],y+d[1],z+d[2]];
        const occ=(u,w)=>{const n=[...n0];n[a]+=u*(c[a]*2-1);n[b]+=w*(c[b]*2-1);return opaque(get(...n))?1:0};
        const s1=occ(1,0),s2=occ(0,1);return [.5,.68,.84,1][s1&&s2?0:3-s1-s2-occ(1,1)];
      });
      const F=FACE[v],own=F&&(d[1]>0?F.top:d[1]<0?F.bottom??F.top:d[2]>0?undefined:F.side);
      const tile=own??(v==1&&!d[1]?23:v==1&&d[1]<0?2:v==4&&d[1]?24:(TILE[v]??v));
      const shadeAt=[],glow=[];
      for(let i=0;i<4;i++){
        let f=1;
        if(shadows){
          // Start just outside the face, pulled slightly in from the corner; shared corners are traced once
          const px=x+(d[0]?(d[0]>0?1.01:-.01):.05+q[i][0]*.9),py=y+(d[1]?(d[1]>0?1.01:-.01):.05+q[i][1]*.9),pz=z+(d[2]?(d[2]>0?1.01:-.01):.05+q[i][2]*.9),key=px+','+py+','+pz;
          f=rays.get(key);
          if(f===undefined){
            const facing=d[0]*SUN[0]+d[1]*SUN[1]+d[2]*SUN[2]>0;
            f=facing&&sunlit(px,py,pz,ctx.ceil)?1:.68;rays.set(key,f);
          }
        }
        shadeAt.push(light*ao[i]*f*ctx.sky(x+d[0],y+d[1],z+d[2]));glow.push(lampAt(x+d[0],y+d[1],z+d[2])*ao[i]);
      }
      // Evenly lit faces of solid blocks are saved up and merged below
      if(!water&&shadeAt.every(m=>m==shadeAt[0])&&glow.every(m=>m==glow[0])){
        const axis=d[0]?0:d[1]?1:2,a=axis==0?2:0,b=axis==1?2:1,at3=[x-cx*16,y,z-cz*16];
        const key=face+'|'+at3[axis]+'|'+tile+'|'+shadeAt[0]+'|'+glow[0];
        let g=flat.get(key);if(!g)flat.set(key,g={face,axis,a,b,slice:at3[axis],tile,m:shadeAt[0],l:glow[0],cells:new Set()});
        g.cells.add(at3[b]*1000+at3[a]);continue;
      }
      // Split the square along the other diagonal when that blends better
      for(const i of ao[0]+ao[2]<ao[1]+ao[3]?[1,2,3,1,3,0]:[0,1,2,0,2,3]){
        pos.push(x+q[i][0],y+q[i][1],z+q[i][2]);lamp.push(glow[i]);col.push(shadeAt[i],shadeAt[i],shadeAt[i]);tiles.push(0,0,0);
        const [cx0,cy,cz0]=q[i],u=d[0]>0?1-cz0:d[0]<0?cz0:d[2]<0?1-cx0:cx0,w=d[1]?cz0:cy;
        uv.push(((tile&15)+.02+u*.96)/16,(63-(tile>>4)+.02+w*.96)/64);
      }
    }
  }
  // Greedy meshing: grow each face into the widest, then tallest, rectangle of identical neighbours
  for(const {face,axis,a,b,slice,tile,m,l,cells} of flat.values()){
    const [d,,q]=FACES[face],ox=[cx*16,0,cz*16];
    for(const key of [...cells].sort((x,y)=>x-y)){
      if(!cells.has(key))continue;
      let w=1,h=1;while(cells.has(key+w)&&key%1000+w<1000)w++;
      grow:for(;;h++){for(let i=0;i<w;i++)if(!cells.has(key+h*1000+i))break grow}
      for(let j=0;j<h;j++)for(let i=0;i<w;i++)cells.delete(key+j*1000+i);
      const size=[1,1,1],base=[0,0,0];size[a]=w;size[b]=h;base[a]=key%1000;base[b]=key/1000|0;base[axis]=slice;
      for(const i of [0,1,2,0,2,3]){
        const c=q[i];pos.push(ox[0]+base[0]+c[0]*size[0],base[1]+c[1]*size[1],ox[2]+base[2]+c[2]*size[2]);
        const u=d[0]>0?1-c[2]:d[0]<0?c[2]:d[2]<0?1-c[0]:c[0],v2=d[1]?c[2]:c[1];
        uv.push(u*size[d[0]?2:0],v2*size[d[1]?2:1]);
        tiles.push((tile&15)/16,(63-(tile>>4))/64,1);col.push(m,m,m);lamp.push(l);
      }
    }
  }
  if(!pos.length)continue;
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setAttribute('tile',new THREE.Float32BufferAttribute(tiles,3));
  g.setAttribute('lamp',new THREE.Float32BufferAttribute(lamp,1));
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  const mesh=new THREE.Mesh(g,[mat,wet,pane][water|0]);mesh.userData.s=s;group.add(mesh);
  }
}
// The preparation is reused until a block changes
const prepared=new Map();
const draw=(x,z,only)=>{const k=x+','+z;let ctx=prepared.get(k);
  if(!ctx){ctx=prepare(x,z);remember(k,ctx)}
  build(x,z,0,ctx,only);build(x,z,true,ctx,only);build(x,z,2,ctx,only)};
// After a block changes, redraw its chunk at once; queue the others (light and shadows) for later frames
const queue=new Set();
const buildAll=()=>{
  const cx=Math.floor(p.x)>>4,cz=Math.floor(p.z)>>4;
  for(const [k,only] of touched){const [x,z]=k.split(',').map(Number);if(meshes[k])draw(x,z,[...only])}
  touched.clear();
  if(!meshes[cx+','+cz])draw(cx,cz);
  for(let x=-1;x<=1;x++)for(let z=-1;z<=1;z++)for(const n of ALL_SECTIONS)queue.add((cx+x)+','+(cz+z)+','+n);
};
// Redraw queued sections for a few milliseconds each frame
function redrawNext(){
  const start=performance.now();
  for(const k of queue){queue.delete(k);const [x,z,n]=k.split(',').map(Number);
    if(meshes[x+','+z])draw(x,z,[n]);
    if(performance.now()-start>5)return}
}
function unload(k){scene.remove(meshes[k]);for(const m of meshes[k].children)m.geometry.dispose();delete meshes[k];prepared.delete(k)}
// Load one missing chunk per frame, nearest first, and drop far ones
const NEAR=[];for(let x=-2;x<=2;x++)for(let z=-2;z<=2;z++)NEAR.push([x,z]);
NEAR.sort((a,b)=>a[0]*a[0]+a[1]*a[1]-b[0]*b[0]-b[1]*b[1]);
function stream(){
  const cx=Math.floor(p.x)>>4,cz=Math.floor(p.z)>>4;
  for(const k in meshes){const [x,z]=k.replace(/[wg]/,'').split(',').map(Number);if(Math.abs(x-cx)>3||Math.abs(z-cz)>3)unload(k)}
  if(!job){const n=NEAR.find(([x,z])=>!meshes[(cx+x)+','+(cz+z)]);if(!n)return;job=loadJob(cx+n[0],cz+n[1])}
  // Cheap steps run together; stop once a few milliseconds have gone
  const start=performance.now();
  do{const r=job.next();if(r.done){job=null;break}if(r.value=="wait")break}while(performance.now()-start<5);
}
let job=null;
// Terrain comes from a worker. If it cannot start or stops answering, build here as before.
let gen=null;const waiting=new Map();
let lighting=null;
const stopWorker=()=>{if(gen)gen.terminate();gen=null;lighting=null;waiting.clear()};
function askLight(cx,cz){
  const s=survey(cx,cz),near=[];
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)near.push([(cx+a)+','+(cz+b),chunk(cx+a,cz+b)]);
  lighting={cx,cz,s,epoch,rev,at:performance.now()};
  gen.postMessage({light:true,cx,cz,H,near,ceil:s.ceil,lamps:!!(s.mask&5),
    blocked:names.map((_,v)=>!!opaque(v)),lit:names.map((_,v)=>glows(v))});
}
function lit(d){
  const a=lighting;lighting=null;
  if(!a||a.epoch!==epoch||a.rev!==rev)return;
  remember(a.cx+','+a.cz,context(a.s,skyRead(a.cx,a.cz,d.sky),d.lamp&&lampRead(a.cx,a.cz,d.lamp)));
}
try{
  gen=new Worker('js/gen-worker.js');
  gen.onerror=stopWorker;
  gen.onmessage=({data:d})=>{
    if(d.sky)return lit(d);
    if(d.epoch!==epoch)return;
    waiting.delete(d.k);
    if(chunks.has(d.k))return;
    chunks.set(d.k,d.c);
    for(const k in d.loot)if(!(k in chests)&&!(k in edits))chests[k]=d.loot[k];
  };
}catch(e){gen=null}
function want(cx,cz){
  const k=cx+','+cz;
  if(chunks.has(k))return true;
  if(!gen){chunk(cx,cz);return true}
  const w=waiting.get(k);
  if(!w||w.epoch!==epoch){
    const own={};
    for(const e in edits){const [x,,z]=e.split(',');if(x>>4==cx&&z>>4==cz)own[e]=edits[e]}
    waiting.set(k,{epoch,at:performance.now()});
    gen.postMessage({k,cx,cz,epoch,names,edits:own,looted:Object.keys(chests),cfg:{seed,SEA,H,tall,high,lush,variety,biomes,structures,ravines,dim}});
  }else if(performance.now()-w.at>4000)stopWorker();
  return false;
}
function* loadJob(cx,cz){
  for(let ready=false;!ready;){
    ready=true;
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)if(!want(cx+a,cz+b))ready=false;
    if(!ready)yield 'wait';
  }
  // Light the new chunk in the worker. If blocks keep changing meanwhile, draw() lights it here.
  for(let tries=0;gen&&!prepared.has(cx+','+cz)&&tries<3;tries++){
    askLight(cx,cz);
    while(gen&&lighting){if(performance.now()-lighting.at>4000)stopWorker();else yield 'wait'}
  }
  for(const n of ALL_SECTIONS){draw(cx,cz,[n]);yield}
}

const p={x:24,y:H,z:24,vy:0,yaw:0,pitch:-.3,ground:false};
const spawn=()=>{
  if(bed&&SHAPE[get(...bed)]?.kind=='bed'){p.x=bed[0]+.5;p.y=bed[1]+1;p.z=bed[2]+.5;p.vy=0;return}
  let x=24;if(biomes)while(x<4000&&land(x,24).t<=SEA)x+=16;p.x=x+.5;p.z=24.5;p.y=surface(x,24);p.vy=0};
const surface=(x,z)=>{let y=H;while(y>0&&!get(x,y-1,z))y--;return y};
let food=20,hunger=0,hp=20,clock=20,regen=0,night=false;const mobs=[];
const showHp=()=>{drawBars();$('hp').innerHTML=art('food')+' '+(have(N('Bread'))+have(23)+have(26)+have(N('Raw Fish')))+' &nbsp;'+art('shield')+' '+defence()+' &nbsp;'+art(night?'moon':'sun')+' &nbsp;Lv '+level()+(biomes?' &nbsp;'+art('world')+' '+(typeof biomeNameAt==='function'?biomeNameAt(Math.floor(p.x),Math.floor(p.y),Math.floor(p.z)):land(Math.floor(p.x),Math.floor(p.z)).b):'')};
