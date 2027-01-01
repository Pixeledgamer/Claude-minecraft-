function hits(x,y,z){
  for(let i=Math.floor(x-.3);i<=Math.floor(x+.3);i++)
  for(let j=Math.floor(y)-1;j<=Math.floor(y+1.7);j++)
  for(let k=Math.floor(z-.3);k<=Math.floor(z+.3);k++){const v=get(i,j,k);if(!solid(v))continue;
    if(walkThrough(v))continue;
    const q=SHAPE[v];if(!q&&j<Math.floor(y))continue;
    if(!q||boxes(v,i,j,k).map(b=>/fence|gate/.test(q.kind)?[b[0],0,b[2],b[3],1.5,b[5]]:b).some(b=>x-.3<i+b[3]&&x+.3>i+b[0]&&y<j+b[4]&&y+1.7>j+b[1]&&z-.3<k+b[5]&&z+.3>k+b[2]))return true;}
  return false;
}
const held={};
for(const n of ['f','k','l','r','j','br','dn']){
  const e=document.getElementById(n);
  e.onpointerdown=()=>held[n]=true;
  e.onpointerup=e.onpointercancel=e.onpointerleave=()=>held[n]=false;
}
document.getElementById('br').addEventListener('pointerdown',()=>strike());
let look=null;
const cv=ren.domElement;
cv.onpointerdown=e=>{if(e.pointerType==='mouse'){if(!locked())cv.requestPointerLock();return}if(!look)look={id:e.pointerId,x:e.clientX,y:e.clientY};cv.setPointerCapture(e.pointerId)};
cv.onpointermove=e=>{
  if(!look||e.pointerId!==look.id)return;
  p.yaw-=(e.clientX-look.x)*.006;
  p.pitch=Math.max(-1.5,Math.min(1.5,p.pitch-(e.clientY-look.y)*.006));
  look.x=e.clientX;look.y=e.clientY;
};
cv.onpointerup=cv.onpointercancel=e=>{if(look&&e.pointerId===look.id)look=null};

let inv={},chests={};
let current=null,saveFailed=false,db=null,ready=false;
const stored=new Map(),inDb=k=>db&&k.startsWith('w_');
const read=k=>{try{return JSON.parse(stored.get(k)??localStorage.getItem(k))}catch(e){return null}};
const put=(k,text)=>{const t=db.transaction('worlds','readwrite');t.objectStore('worlds').put(text,k);
  t.onabort=t.onerror=()=>saveFailed=true;return t};
const write=(k,v)=>{try{const text=JSON.stringify(v);
  if(inDb(k)){stored.set(k,text);put(k,text)}else localStorage.setItem(k,text);return true}catch(e){return false}};
const drop=k=>{stored.delete(k);localStorage.removeItem(k);if(db)db.transaction('worlds','readwrite').objectStore('worlds').delete(k)};
function loadSaves(){
  const done=()=>{if(ready)return;ready=true;if(!current&&$('menu').style.display!='none')menu(page)};
  try{
    const open=indexedDB.open('pixeledcraft',1);
    open.onupgradeneeded=()=>open.result.createObjectStore('worlds');
    open.onerror=done;
    open.onsuccess=()=>{db=open.result;
      const cursor=db.transaction('worlds').objectStore('worlds').openCursor();cursor.onerror=done;
      cursor.onsuccess=()=>{const c=cursor.result;if(c){stored.set(c.key,c.value);c.continue();return}
        // Move older saves across; each original is removed only after its copy is safely written
        for(const k of Object.keys(localStorage).filter(k=>k.startsWith('w_'))){
          const text=localStorage.getItem(k);stored.set(k,text);put(k,text).oncomplete=()=>localStorage.removeItem(k)}
        done();};
    };
  }catch(e){done()}
}
let dimStore={overworld:{edits:{},chests:{},flows:{},signs:{},waterlogged:{}},nether:{edits:{},chests:{},flows:{},signs:{},waterlogged:{}},end:{edits:{},chests:{},flows:{},signs:{},waterlogged:{}}};
const syncDimStore=()=>{dimStore[dim]={edits,chests,flows,signs,waterlogged}};
let saveTimer=null,saveDirty=false;
const save=()=>{if(saveTimer){clearTimeout(saveTimer);saveTimer=null}saveDirty=false;if(!current)return;syncDimStore();saveFailed=!write('w_'+current,{dim,dimStore,tall,high,lush,variety,seed,edits,flows,waterlogged,ravines,biomes,structures,xp,bed,inv,layout,chests,jobs,signs,worn,creative,hp,food,clock,wear,animals:mobs.filter(m=>!m.k.hostile).map(m=>({n:Object.keys(KINDS).find(n=>KINDS[n]==m.k),x:m.x,y:m.y,z:m.z,hp:m.hp,young:m.young>0?m.young:0,keep:m.keep})),pos:[p.x,p.y,p.z,p.yaw]})};
const saveSoon=()=>{if(!current)return;saveDirty=true;if(!saveTimer)saveTimer=setTimeout(save,450)};
const flushSave=()=>{if(saveDirty)save()};
try{addEventListener('pagehide',flushSave);document.addEventListener('visibilitychange',()=>{if(document.hidden)flushSave()})}catch(e){}
function aim(){
  const d=new THREE.Vector3(0,0,-1).applyEuler(cam.rotation);
  let prev=null,last=null;
  for(let t=0;t<6;t+=.02){
    const c=['x','y','z'].map(a=>Math.floor(cam.position[a]+d[a]*t));
    const v=get(...c),at=['x','y','z'].map((a,i)=>cam.position[a]+d[a]*t-c[i]);
    if(!last||last.join()!=c.join()){prev=last;last=c}
    if(solid(v)&&(!SHAPE[v]||boxes(v,...c).some(b=>at.every((n,i)=>n>=b[i]&&n<=b[i+3]))))return {c,prev};
  }
}
const have=i=>inv[i]||0;
const add=(i,n)=>{inv[i]=have(i)+n;if(inv[i]<=0)delete inv[i]};
const placeable=i=>([1,2,3,4,5,6,7,8,10,11,12,17,18,19,20].includes(i)||(i>=38&&!ITEM[i]&&!GEAR[i]));
