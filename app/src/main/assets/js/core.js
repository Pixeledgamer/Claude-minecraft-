const $=i=>document.getElementById(i);
let difficulty=2,xp=0,bed=null,structures=true,audio,lastSound=0;try{difficulty=+(localStorage.getItem('difficulty')??2)}catch(e){}
let page='main',lastWorld=null,quality=0,volume={Master:75,Blocks:100,Creatures:100,Experience:100};
try{quality=+(localStorage.getItem('quality')||0);Object.assign(volume,JSON.parse(localStorage.getItem('volume')||'{}'))}catch(e){}
const keep=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
// Original 8x8 pixel icons, drawn in code
const ART={world:'..bbbb../.bggbbb./bgggbbgb/bbggbggb/bbbgbbgb/bbbbggbb/.bbbggb./..bbbb..',
 graphics:'wwwwwwww/wbbbbbbw/wbybbbbw/wbbbbgbw/wggbgggw/wwwwwwww/...ww.../.wwwwww.',
 sound:'...w..../..ww..w./wwww...w/wwww.w.w/wwww.w.w/wwww...w/..ww..w./...w....',
 sword:'......ww/.....www/....www./b..www../.bwww.../..bw..../.bbbb.../bb..b...',
 keys:'...ww.../...ww.../......../ww.ww.ww/ww.ww.ww/......../wwwwwwww/wwwwwwww',
 plus:'...gg.../...gg.../...gg.../gggggggg/gggggggg/...gg.../...gg.../...gg...',
 play:'.g....../.ggg..../.ggggg../.ggggggg/.ggggggg/.ggggg../.ggg..../.g......',
 pencil:'......rr/.....yrr/....yyy./...yyy../..yyy.../.yyy..../wyy...../ww......',
 trash:'...ww.../.wwwwww./......../.rrrrrr./.rwrrwr./.rwrrwr./.rwrrwr./.rrrrrr.',
 back:'...w..../..ww..../.wwwwwww/wwwwwwww/.wwwwwww/..ww..../...w..../........',
 menu:'wwwwwwww/wwwwwwww/......../wwwwwwww/wwwwwwww/......../wwwwwwww/wwwwwwww',
 debug:'.w....w./..gggg../w.gggg.w/.wggggw./..gggg../wwggggww/..gggg../.w....w.',
 chat:'wwwwwwww/w......w/w.gg.g.w/w......w/w.ggg..w/wwwwwwww/..ww..../..w.....',
 bag:'..bbbb../..b..b../.bbbbbb./bbbbbbbb/bbbyybbb/bbbbbbbb/bbbbbbbb/.bbbbbb.',
 food:'....g.../...g..../.rr.rr../rwrrrrr./rrrrrrr./rrrrrrr./.rrrrr../..r.r...',
 pick:'.wwwww../w....bw./....b.ww/...b...w/..b....w/.b....../b......./........',
 block:'gggggggg/gggggggg/gbggbgbg/bbbbbbbb/bbbybbbb/bbbbbbbb/bybbbbyb/bbbbbbbb',
 jump:'...ww.../..wwww../.ww..ww./ww....ww/...ww.../..wwww../.ww..ww./ww....ww',
 down:'...ww.../...ww.../...ww.../...ww.../wwwwwwww/.wwwwww./..wwww../...ww...',
 fly:'w......./www...../wwwww.../wwwwwww./.wwwwwww/..wwww../...ww.../........',
 run:'....yy../...yy.../..yy..../.yyyyyy./....yy../...yy.../..yy..../.yy.....',
 sneak:'......../......../ww....ww/.ww..ww./..wwww../...ww.../......../wwwwwwww',
 shield:'wwwwwwww/wbbbbbbw/wbbwwbbw/wbwwwwbw/wbbwwbbw/.wbbbbw./..wbbw../...ww...',
 sun:'...y..../.y.y.y../..yyy.../yyyyyyy./..yyy.../.y.y.y../...y..../........',
 moon:'..www.../.ww...../ww....../ww....../ww....../.ww...w./..wwww../........'};
const INK={w:'#fff',g:'#6c4',b:'#a96c3c',y:'#fc3',r:'#e44'},artCache={};
function art(name,size=20){
  if(!artCache[name]){const c=document.createElement('canvas');c.width=c.height=8;const g=c.getContext('2d');
    ART[name].split('/').forEach((row,y)=>[...row].forEach((k,x)=>{if(INK[k]){g.fillStyle=INK[k];g.fillRect(x,y,1,1)}}));artCache[name]=c.toDataURL()}
  return '<img alt="" src="'+artCache[name]+'" style="width:'+size+'px;height:'+size+'px;image-rendering:pixelated;vertical-align:middle;pointer-events:none">';
}
const face=(id,name,label,size=30)=>{const e=typeof id=='string'?$(id):id;e.innerHTML=art(name,size);e.title=label;e.setAttribute('aria-label',label)};
const MENU_ART=[[/^Worlds/,'world'],[/^Graphics/,'graphics'],[/^Sounds|^Test/,'sound'],[/^Gameplay|^Difficulty|^Create survival/,'sword'],[/^Controls/,'keys'],
  [/New world|^Create creative/,'plus'],[/^Continue|\((Survival|Creative)\)$/,'play'],[/^Rename/,'pencil'],[/^Delete/,'trash'],[/^Back/,'back'],
  [/^Resolution|^Shaders|^FPS/,'graphics'],[/^Sun/,'sun'],[/texture pack/,'block']];
const LEVELS=['Peaceful','Easy','Normal','Hard'],level=()=>Math.floor(Math.sqrt(xp/5));
// Short synthesised effects, so no sound files are needed
function sfx(kind){
  const group={break:'Blocks',place:'Blocks',hit:'Creatures',hurt:'Creatures',xp:'Experience',thunder:'Master'}[kind]||'Blocks',loud=volume.Master*(group==='Master'?100:volume[group])/10000;
  if(!loud)return;
  try{const now=performance.now();if(now-lastSound<120)return;lastSound=now;
    audio=audio||new AudioContext();audio.resume();
    const [from,to,type,len]={break:[180,60,'square',.12],place:[240,140,'triangle',.08],hurt:[320,90,'sawtooth',.2],xp:[700,1400,'sine',.15],hit:[150,80,'square',.08],thunder:[110,28,'sawtooth',.75]}[kind]||[180,80,'square',.1];
    const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.type=type;
    o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+len);
    g.gain.setValueAtTime(.12*loud,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+len);
  }catch(e){}
}
let showFps=false;try{showFps=localStorage.getItem('fps')==='on'}catch(e){}
let SEA=9,tall=false;let H=64,high=false,lush=false,variety=false;const names=['','Grass','Soil','Stone','Wood','Leaves','Sand','Planks','Workbench','Stick','Furnace','Chest','Glass','Wood pickaxe','Stone pickaxe','Water','Lava','Coal ore','Iron ore','Snow','Cactus','Iron ingot','Iron pickaxe','Apple','Stone sword','Iron chestplate','Raw meat','Wood sword','Iron sword','Wood axe','Stone axe','Iron axe','Wood shovel','Stone shovel','Iron shovel','Iron helmet','Iron leggings','Iron boots'],
cols=[0,0x6cbf4b,0x8a5a3b,0x8d929c,0xa9743f,0x2f8a57,0xe5d08a,0xd2a866,0xb5622f,0,0x55565e,0xc98f2b,0xcdeff5,0,0,0x3b7bd6,0xff6a1a,0x44464d,0xc9a08a,0xf2f6fa,0x2e7d45,0,0].map(c=>new THREE.Color(c));
let pick=1,seed,edits={},hill,warm,cave,depth;
const chunks=new Map();
