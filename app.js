{
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DN=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const DEFAULT={
 targets:{kcal:2100,protein:120,carbs:300,fat:50,water:3500,steps:8000,cardio:40,burn:2450,azm:30,hourly:9},
 vegDays:[2],vegRule:'Strictly vegetarian: no chicken, fish, prawns or eggs.',
 client:'Male, 31, 165 cm, 65 kg, ~30% body fat (coach estimate). Goal: lose fat, keep muscle.',
 meals:[
  {key:'bf',label:'Breakfast',time:'09:00',kcal:675,protein:35,plan:'Oats 70 g + skim milk 250 ml + whey 1 scoop + pumpkin/chia seeds 15 g + pomegranate 70 g + blueberries 50 g. (Alt: 3 slices whole-wheat bread + 5 egg whites + 1 egg + almonds 10 g + seeds 15 g + pomegranate 50 g + apple 150 g.)',veg:'Oats 70 g + skim milk 250 ml + whey 1 scoop + pumpkin/chia seeds 15 g + pomegranate 70 g + blueberries 50 g. No eggs today.'},
  {key:'lunch',label:'Lunch',time:'13:30',kcal:650,protein:35,plan:'White rice 200 g cooked (or quinoa 200 g / chapati 120 g) + chicken breast 130 g raw + vegetables 200 g + curd 120 g + olive oil 15 ml.',veg:'Rice 200 g cooked + high-protein paneer 100 g or soya chunks 35 g dry + vegetables 200 g + curd 120 g (or Greek yogurt) + oil 15 ml.'},
  {key:'pre',label:'Pre-workout',time:'17:30',kcal:300,protein:11,plan:'Watermelon 150 g + EITHER whole-wheat bread 2 slices OR sweet potato 200 g, + peanut butter 16 g. Pick one carb, not both.',veg:''},
  {key:'dinner',label:'Dinner',time:'21:00',kcal:585,protein:35,plan:'White rice 200 g cooked (or chapati 120 g) + chicken breast 120 g raw + vegetables 200 g + olive oil 15 ml.',veg:'Rice 200 g cooked or chapati 120 g + paneer 100 g or soya chunks 35 g dry + vegetables 200 g + oil 15 ml.'}
 ],
 cardioNote:'Post-workout cardio: 40 min treadmill · incline 6 · speed 3.6 mph (≈5.8 km/h) or 4.5. Steps 8k every day, rest day included.',
 workouts:{
  '1':{name:'Push',items:[['Incline Chest Press','4 × 12–15 · Smith'],['Cable Cross Over','4 × 12–15 · Low to high'],['Flat Dumbbell Press','× 8–12'],['Side Laterals','3 × 15'],['Tricep Push Downs','3 × 12'],['Dumbbell SkullCrusher','3 × 12']]},
  '2':{name:'Pull',items:[['T-Bar Rowing','4 × 12 · Wide grip'],['Lat Pulldowns','3 sets'],['Pullover','4 sets'],['Shrugs','3 sets'],['Reverse Pec Deck Flys','3 × 12'],['EZ-Bar Curls','3 × 12']]},
  '3':{name:'Leg day',items:[['Leg Extensions','4 sets'],['Stretches','Before squats · Warm-up / mobility'],['Squats','4 × 12–15'],['Hip Thrust','4 × 12'],['RDL','3 sets'],['Hamstring Curls','4 sets'],['Calf Raises','—']]},
  '4':{name:'Active rest',items:[['Treadmill Walk','1 hour · Elliptical cycles can be switched in between'],['Cable Crunches','3 × 20'],['Wood Choppers','3 × 20'],['Leg Raises','3 × 15']]},
  '5':{name:'Upper',items:[['Lateral Raises','3 × failure'],['Cable Cross Over','3 × 12'],['Single Arm Lat Pull Down','3 × failure'],['Seated Rowing','3 sets'],['Tricep PushDowns / Bicep Curls (DB)','Superset · 3 × 12']]},
  '6':{name:'Lower',items:[['Leg Curls','3 × 12'],['Squats','4 × 12 / failure'],['Extensions','3 × 15'],['Walking Lunges','3 × 12'],['Adduction','3 × 12'],['Calf Raises','—']]},
  '0':{name:'Rest',items:[['Rest Day','Full rest']]}
 },
 workoutsVersion:2,
 updated:''
};
let plan=structuredClone(DEFAULT), date=ymd(new Date()), day=blank(), loaded=true, pending=null;
const LS={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){toast('Phone storage is full — delete old photos or back up');return false}}};
let chgFiles=[];
let cfg=LS.get('fit-cfg',{prov:'gemini',model:'',key:''});
const local={}; // asset id -> object URL / blob
function ymd(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function dt(s){const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)}
function blank(){return {date,meals:{},water:0,steps:0,cardio:0,photos:{},sets:{},review:'',fit:{},log:[]}}
const nowT=()=>new Date().toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'});
function logEv(type,detail){(day.log=day.log||[]).push({t:new Date().toISOString(),time:nowT(),type,detail:String(detail)})}
function isVeg(d=date){return plan.vegDays.includes(dt(d).getDay())}
function toast(t){const e=$('#toast');e.textContent=t;e.style.display='block';clearTimeout(e._t);e._t=setTimeout(()=>e.style.display='none',3200)}
function totals(){let k=0,p=0,c=0,f=0;for(const m of Object.values(day.meals)){k+=+m.kcal||0;p+=+m.protein||0;c+=+m.carbs||0;f+=+m.fat||0}return{k,p,c,f}}
function wk(){return plan.workouts[String(dt(date).getDay())]||{name:'Rest',items:[]}}
function isTraining(){const w=wk();return w.items.length&&!/rest/i.test(w.name)}

/* ---------- storage: Google Drive (phone keeps only a tiny cache of the open day) ---------- */
const within=(p,ms,msg)=>Promise.race([p,new Promise((_,rej)=>setTimeout(()=>rej(new Error(msg)),ms))]);
const drive=()=>cfg.drive&&cfg.drive.url&&cfg.drive.token?cfg.drive:null;
async function api(action,data={},tries=3){
  const D=drive();if(!D)throw new Error('Google Drive is not connected');let last;
  for(let i=0;i<tries;i++){try{const ac=new AbortController(),tt=setTimeout(()=>ac.abort(),45000);const r=await fetch(D.url,{method:'POST',body:JSON.stringify(Object.assign({token:D.token,action},data)),signal:ac.signal});const t=await r.text();clearTimeout(tt);let o;try{o=JSON.parse(t)}catch(e){throw new Error('Drive connector did not answer properly — check the connection code')}
      if(!o.ok)throw new Error(o.error||'Drive error');return o}catch(e){last=e;if(/connection code|Wrong|Unknown/.test(e.message))break;await new Promise(r=>setTimeout(r,1200*(i+1)))}}
  throw last;
}
let syncTimer=null,syncing=false,dirty=false;
function syncLabel(t,cls){const s=$('#sync');s.textContent=t;s.dataset.s=cls||''}
function labels(){const w=wk();return{weekday:DN[dt(date).getDay()],workout:w.name,exercises:w.items,meals:Object.fromEntries(plan.meals.map(m=>[m.key,m.label])),fitLabels:FIT.map(x=>[x[0],x[1],x[2]])}}
function save(){
  day.date=date;day.ts=Date.now();
  const clean=JSON.parse(JSON.stringify(day));for(const m of Object.values(clean.meals||{})){delete m.busy;if(m.status==='checking'||m.status==='uploading'){m.status='';m.statusMsg=''}}
  // cache only the day that is open; never photos
  try{for(const k of Object.keys(localStorage))if(k.startsWith('fit-day-')&&k!=='fit-day-'+date&&drive())localStorage.removeItem(k)}catch(e){}
  LS.set('fit-day-'+date,clean);render();
  if(!drive()){syncLabel('Saved on this phone — connect Google Drive in Plan tab','warn');return}
  dirty=true;syncLabel('Saving to Drive…','busy');clearTimeout(syncTimer);syncTimer=setTimeout(pushDay,1200);
}
async function pushDay(){
  if(syncing){clearTimeout(syncTimer);syncTimer=setTimeout(pushDay,1500);return}
  if(!dirty||!drive())return;syncing=true;dirty=false;
  try{await flushPending();
    const snap=JSON.parse(JSON.stringify(day));for(const m of Object.values(snap.meals||{})){delete m.busy;if(m.status==='checking'||m.status==='uploading'){m.status='';m.statusMsg=''}}const newLog=(snap.log||[]).filter(e=>!e.s).map(e=>Object.assign({},e));for(const e of snap.log||[])e.s=1;
    await api('saveDay',{date:snap.date,day:snap,newLog,labels:labels()});
    const sent=new Set(newLog.map(e=>e.t+e.type));for(const e of day.log||[])if(sent.has(e.t+e.type))e.s=1;
    LS.set('fit-day-'+date,day);syncLabel('✓ Saved to Drive '+nowT(),'ok');
  }catch(e){dirty=true;syncLabel('⚠ Not on Drive yet — retrying ('+(e.message||e)+')','warn');clearTimeout(syncTimer);syncTimer=setTimeout(pushDay,30000)}
  syncing=false;if(dirty){clearTimeout(syncTimer);syncTimer=setTimeout(pushDay,1200)}
}
function unstick(){for(const m of Object.values(day.meals||{}))if(m.busy||m.status==='checking'||m.status==='uploading'){delete m.busy;m.status='error';m.statusMsg='✕ That check was interrupted — tap '+(m.kcal?'Re-check':'Estimate')+' to run it again.'}const F=day.fit;if(F&&F.status==='checking'){F.status='error';F.statusMsg='✕ Interrupted — add the screenshots again.'}}
async function loadDay(){
  const cached=LS.get('fit-day-'+date,null);day=Object.assign(blank(),cached||{});render();
  if(drive()){syncLabel('Loading from Drive…','busy');
    try{const o=await api('getDay',{date});
      if(o.day&&(!cached||(o.day.ts||0)>=(cached.ts||0)))day=Object.assign(blank(),o.day);
      else if(cached){dirty=true;pushDay()}
      LS.set('fit-day-'+date,day);syncLabel('✓ Synced with Drive','ok');
    }catch(e){syncLabel('⚠ Offline — showing saved copy','warn')}
  }else syncLabel('Saved on this phone — connect Google Drive in Plan tab','warn');
  unstick();render();for(const id of allPhotoIds()){await warm(id);render()}
}
async function loadPlan(){
  let p=LS.get('fit-plan',null);
  if(drive()){try{const o=await api('getPlan');if(o.plan){p=o.plan;LS.set('fit-plan',p)}else if(p)api('savePlan',{plan:p,note:'Initial plan'}).catch(()=>{})}catch(e){}}
  if(p&&p.meals&&p.workouts){plan=Object.assign(structuredClone(DEFAULT),p);plan.targets=Object.assign({},DEFAULT.targets,p.targets||{})}
  if(p&&(p.workoutsVersion||1)<2){plan.workouts=structuredClone(DEFAULT.workouts);plan.cardioNote=DEFAULT.cardioNote;plan.workoutsVersion=2;LS.set('fit-plan',plan);
    if(drive())api('savePlan',{plan,note:"Workouts set exactly as trainer's PDF (Mon Push, Tue Pull, Wed Leg, Thu Active rest, Fri Upper, Sat Lower, Sun Rest)"}).catch(()=>{})}
}
function allPhotoIds(){return [...Object.values(day.meals).map(m=>m.photo),...Object.values(day.photos),...((day.fit||{}).photos||[])].filter(Boolean)}
/* IndexedDB holds a photo ONLY until it reaches Drive (offline queue), then it is deleted */
const idb=new Promise((res,rej)=>{const r=indexedDB.open('fitlog',1);r.onupgradeneeded=()=>r.result.createObjectStore('photos');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
async function idbPut(id,blob){const rec={type:blob.type||'image/jpeg',buf:await blob.arrayBuffer()};const d=await idb;return new Promise((res,rej)=>{const t=d.transaction('photos','readwrite');t.objectStore('photos').put(rec,id);t.oncomplete=res;t.onerror=()=>rej(t.error)})}
async function idbGet(id){const d=await idb;return new Promise((res,rej)=>{const q=d.transaction('photos').objectStore('photos').get(id);q.onsuccess=async()=>{const v=q.result;if(!v)return res(null);try{res(v.buf?new Blob([v.buf],{type:v.type}):new Blob([await v.arrayBuffer()],{type:v.type||'image/jpeg'}))}catch(e){res(null)}};q.onerror=()=>rej(q.error)})}
async function idbDel(id){const d=await idb;return new Promise(res=>{const t=d.transaction('photos','readwrite');t.objectStore('photos').delete(id);t.oncomplete=res;t.onerror=res})}
async function idbKeys(){const d=await idb;return new Promise(res=>{const q=d.transaction('photos').objectStore('photos').getAllKeys();q.onsuccess=()=>res(q.result||[]);q.onerror=()=>res([])})}
async function warm(id){if(!id||local[id])return;try{let b=null;
  if(String(id).startsWith('p-'))b=await idbGet(id);
  else if(drive()){const o=await api('getPhoto',{id},2);const bin=atob(o.b64),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);b=new Blob([u],{type:o.mime||'image/jpeg'})}
  if(b)local[id]={blob:b,url:URL.createObjectURL(b)}}catch(e){}}
function swapId(d,oldId,newId){let hit=false;for(const m of Object.values(d.meals||{}))if(m.photo===oldId){m.photo=newId;hit=true}
  for(const k in d.photos||{})if(d.photos[k]===oldId){d.photos[k]=newId;hit=true}
  if(d.fit&&d.fit.photos)d.fit.photos=d.fit.photos.map(x=>{if(x===oldId){hit=true;return newId}return x});return hit}
async function flushPending(){ // upload queued photos of the open day
  if(!drive())return;for(const id of allPhotoIds().filter(x=>String(x).startsWith('p-'))){const b=await idbGet(id).catch(()=>null)||(local[id]&&local[id].blob);if(!b)continue;
    const k=kindOfTmp(id);const o=await api('savePhoto',{kind:PHOTO_KIND(k),date,name:photoName(k),mime:b.type||'image/jpeg',b64:await b64(b)});if(local[id])local[o.id]={blob:new Blob([await local[id].blob.arrayBuffer()],{type:'image/jpeg'}),url:local[id].url};swapId(day,id,o.id);await idbDel(id)}}
/* ---------- images ---------- */
function pick(){return new Promise(res=>{const f=$('#file');f.value='';f.onchange=()=>res(f.files[0]||null);f.click()})}
async function shrink(file,max=1280){
  const url=URL.createObjectURL(file);const img=new Image();img.src=url;await within(img.decode(),15000,'Could not open the photo');
  const s=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));const c=document.createElement('canvas');
  c.width=Math.round(img.naturalWidth*s);c.height=Math.round(img.naturalHeight*s);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);
  return await new Promise(r=>c.toBlob(r,'image/jpeg',.82));
}
const PHOTO_KIND=k=>k==='fitbit'?'fitbit':(k==='treadmill'||k==='steps'?'activity':'meal');
const PHOTO_LABEL=k=>({bf:'Breakfast',lunch:'Lunch',pre:'Pre-workout',dinner:'Dinner',treadmill:'Treadmill',steps:'Steps',fitbit:'Fitbit'}[k]||(plan.meals.find(m=>m.key===k)||{}).label||k);
const photoName=(k,d=new Date())=>PHOTO_LABEL(k)+' '+String(d.getHours()).padStart(2,'0')+'.'+String(d.getMinutes()).padStart(2,'0')+'.'+String(d.getSeconds()).padStart(2,'0')+'.jpg';
function kindOfTmp(id){const m=String(id).match(/^p-\d{4}-\d{2}-\d{2}-(.+)-\d+$/);return m?m[1]:'meal'}
async function store(blob,name){const tmp='p-'+date+'-'+(name||'photo')+'-'+Date.now();local[tmp]={blob,url:URL.createObjectURL(blob)};
  if(drive()){try{syncLabel('Uploading photo to Drive…','busy');const o=await api('savePhoto',{kind:PHOTO_KIND(name),date,name:photoName(name),mime:blob.type||'image/jpeg',b64:await b64(blob)});local[o.id]=local[tmp];return o.id}catch(e){toast('Drive upload failed — will retry')}}
  try{await idbPut(tmp,blob)}catch(e){}return tmp}
function src(id){return id&&local[id]?local[id].url:''}
async function readable(b){try{await within(b.slice(0,16).arrayBuffer(),3000,'t');return true}catch(e){return false}}
async function blobOf(id){await warm(id);
  if(local[id]&&!(await readable(local[id].blob))){delete local[id];await warm(id)}
  if(!local[id]||!(await readable(local[id].blob)))throw new Error(String(id).startsWith('p-')?'This photo is no longer on the phone. Tap the photo and add it again.':'Could not load the photo from Drive — check your internet and try again.');
  return local[id].blob}

/* ---------- Claude ---------- */
function json(t){const a=t.indexOf('{'),b=t.lastIndexOf('}');if(a<0||b<a)throw new Error('No answer');return JSON.parse(t.slice(a,b+1))}
const b64=async b=>{const u=new Uint8Array(await b.arrayBuffer());let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)};
async function fresh(b){if(b.type==='application/pdf')return b;try{return await shrink(b,1280)}catch(e){return b}}
async function post(url,opts){let last;for(let i=0;i<3;i++){try{const ac=new AbortController(),tt=setTimeout(()=>ac.abort(),60000);const r=await fetch(url,Object.assign({},opts,{signal:ac.signal}));clearTimeout(tt);return r}catch(e){last=e;await new Promise(r=>setTimeout(r,1500*(i+1)))}}throw new Error("Couldn't reach the AI service after 3 tries. Check your internet, and turn off any VPN or ad-blocker, then tap Re-check.")}
async function ask(prompt,images=[]){
  if(!cfg.key)throw new Error('Add your AI key in the Plan tab first');
  images=await Promise.all(images.map(fresh));
  const imgs=await Promise.all(images.map(async b=>({d:await b64(b),t:b.type==='application/pdf'?'application/pdf':(b.type&&b.type.startsWith('image/')?b.type:'image/jpeg')})));
  const claude=async(key,model)=>{
    const r=await post('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'content-type':'application/json','x-api-key':key,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},
      body:JSON.stringify({model,max_tokens:8000,messages:[{role:'user',content:[...imgs.map(x=>x.t==='application/pdf'?{type:'document',source:{type:'base64',media_type:'application/pdf',data:x.d}}:{type:'image',source:{type:'base64',media_type:x.t,data:x.d}}),{type:'text',text:prompt}]}]})});
    const j=await r.json();if(!r.ok)throw new Error(/credit|balance|billing/i.test((j.error&&j.error.message)||'')?'Claude account has no credit — top up at platform.claude.com.':(j.error&&j.error.message||('HTTP '+r.status)));return (j.content||[]).map(c=>c.text||'').join('');
  };
  if(cfg.prov==='anthropic')return claude(cfg.key,cfg.model||'claude-haiku-5-5');
  try{return await gemini()}catch(e){
    if(cfg.backupKey&&!/not valid/i.test(e.message||'')){if(typeof setBusyMsg==='function'&&setBusyMsg)setBusyMsg('Gemini busy — using Claude backup…');lastProvider='Claude (backup)';return claude(cfg.backupKey,'claude-haiku-5-5')}
    throw e}
  async function gemini(){
  const models=[...new Set([cfg.model||'gemini-flash-latest','gemini-3.5-flash','gemini-3.1-flash-lite','gemini-2.5-flash'])];
  if(cfg.backupKey)models.splice(2);const tries=cfg.backupKey?1:2;
  const body=JSON.stringify({contents:[{parts:[...imgs.map(x=>({inline_data:{mime_type:x.t,data:x.d}})),{text:prompt}]}]});
  let lastErr='';
  for(const model of models){
    for(let attempt=0;attempt<tries;attempt++){
      const r=await post('https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(model)+':generateContent',{method:'POST',headers:{'content-type':'application/json','x-goog-api-key':cfg.key},body});
      let j={};try{j=await r.json()}catch(e){}
      if(r.ok){const t=((j.candidates||[])[0]?.content?.parts||[]).map(p=>p.text||'').join('');if(t)return t;lastErr='Empty answer';break}
      lastErr=(j.error&&j.error.message)||('HTTP '+r.status);
      if(r.status===400||r.status===401||r.status===403)throw new Error(/API key/i.test(lastErr)?'Your AI key is not valid — check it in the Plan tab.':lastErr);
      if(r.status===404)break; // model not available → next model
      if(r.status===429||r.status>=500){if(typeof setBusyMsg==='function')setBusyMsg(`AI busy — retrying${attempt?' with another model':''}…`);await new Promise(s=>setTimeout(s,2500*(attempt+1)));continue}
      break;
    }
  }
  throw new Error(/demand|overload|unavailable|quota|exhausted|rate/i.test(lastErr)?"Google's AI is very busy right now. Wait a minute, then tap Re-check.":lastErr);
  }
}
let setBusyMsg=null,lastProvider='';
async function estimate(m){
  const rec=day.meals[m.key];if(!rec||!rec.photo)return;
  const re=!!rec.kcal,before=re?`${rec.kcal} kcal / ${rec.protein} g P`:'';setBusyMsg=t=>{rec.statusMsg=t;render()};lastProvider='';
  rec.status='checking';rec.statusMsg=re?'Re-checking with your correction…':'Reading your plate…';rec.busy=true;render();
  const veg=isVeg();const target=veg&&m.veg?m.veg:m.plan;
  const prompt=`You are a strict, precise sports-nutrition coach checking a client's meal photo against their plan.
Client: ${plan.client}
Daily plan: ~${plan.targets.kcal} kcal, protein ${plan.targets.protein} g.
Day: ${DN[dt(date).getDay()]}${veg?' — '+plan.vegRule:''}
Meal: ${m.label}. Planned: ${target} Target ≈ ${m.kcal} kcal, ${m.protein} g protein.
Client's corrections (apply ALL of them, they override the photo): ${(rec.notes||[]).length?JSON.stringify(rec.notes):'none'}
Identify each food, estimate grams from plate size (Indian steel thali ≈ 28 cm, katori ≈ 150 ml) and visible oil/ghee, and calculate calories and macros. Trust the client's note over the photo where they conflict. If the photo is not food, say so.
Be blunt. Flag anything off-plan: wrong portion, extra items, missing protein, both carb options eaten, non-veg on a veg day, too much oil.
Reply with ONLY this JSON:
{"items":[{"name":"","grams":0,"kcal":0,"protein":0}],"kcal":0,"protein":0,"carbs":0,"fat":0,"confidence":"low|medium|high","onPlan":true,"verdict":"one short blunt sentence","fix":"one specific correction for this meal or the rest of today"}`;
  try{rec.statusMsg=(re?'Re-checking':'Checking')+': loading photo…';render();const b=await within(blobOf(rec.photo),50000,'Loading the photo took too long — check internet and tap '+(re?'Re-check':'Estimate')+' again.');
    rec.statusMsg=(re?'Re-checking with your correction':'Reading your plate')+'… (AI, 5–20 s)';render();
    const j=json(await within(ask(prompt,[b]),120000,'The AI took too long — tap '+(re?'Re-check':'Estimate')+' again.'));
    (rec.history=rec.history||[]);if(re)rec.history.push({at:rec.updatedAt||'',kcal:rec.kcal,protein:rec.protein,note:rec.prevNote||''});
    Object.assign(rec,{kcal:Math.round(+j.kcal||0),protein:Math.round(+j.protein||0),carbs:Math.round(+j.carbs||0),fat:Math.round(+j.fat||0),items:(j.items||[]).slice(0,12).map(i=>({name:String(i.name||''),grams:Math.round(+i.grams||0)})),onPlan:!!j.onPlan,verdict:String(j.verdict||''),fix:String(j.fix||''),conf:String(j.confidence||'')});
    rec.updatedAt=new Date().toISOString();const usedNote=rec.lastNote||'';rec.lastNote='';rec.note='';rec.status='done';
    rec.statusMsg=(lastProvider?'['+lastProvider+'] ':'')+(re?`✓ Updated at ${nowT()}: ${before} → ${rec.kcal} kcal / ${rec.protein} g P`:`✓ Estimated at ${nowT()}`);lastProvider='';
    logEv(re?'meal_recheck':'meal_estimate',`${m.label}: ${rec.kcal} kcal, ${rec.protein} g P, ${rec.carbs} g C, ${rec.fat} g F${usedNote?' | correction: '+usedNote:''} | items: ${(rec.items||[]).map(i=>i.name+(i.grams?' '+i.grams+'g':'')).join(', ')}`);
    toast(re?'Updated: '+rec.kcal+' kcal':'Estimated: '+rec.kcal+' kcal');
  }catch(e){const msg=/object can not be found|NotFound|NotReadable/i.test(String(e.message||e))?'Could not read the photo. Close and reopen the app, or tap the photo to add it again.':(e.message||e);rec.status='error';rec.statusMsg='✕ '+msg;logEv('error',m.label+': '+(e.message||e))}
  delete rec.busy;setBusyMsg=null;save();
}

/* ---------- Fitbit / Google Health screenshots ---------- */
const FIT=[ // key, label, unit, group
 ['calories_burned','Energy burned','kcal','Activity'],['active_calories','Active calories','kcal','Activity'],['steps','Steps','','Activity'],['distance_km','Distance','km','Activity'],
 ['active_zone_minutes','Active Zone Minutes','min','Activity'],['azm_fat_burn_min','Fat-burn zone','min','Heart'],['azm_cardio_min','Cardio zone','min','Heart'],['azm_peak_min','Peak zone','min','Heart'],
 ['hourly_active_hours','Hourly activity','h','Activity'],['hourly_goal_hours','Hourly goal','h','Activity'],['exercise_minutes','Exercise','min','Activity'],['floors','Floors','','Activity'],['sedentary_minutes','Sedentary','min','Activity'],
 ['resting_heart_rate','Resting HR','bpm','Heart'],['avg_heart_rate','Avg HR','bpm','Heart'],['max_heart_rate','Max HR','bpm','Heart'],['min_heart_rate','Min HR','bpm','Heart'],['hrv_ms','HRV','ms','Heart'],
 ['cardio_fitness_vo2max','Cardio fitness (VO₂ max)','','Heart'],['cardio_load','Cardio load','','Heart'],['target_cardio_load','Target cardio load','','Heart'],
 ['sleep_score','Sleep score','/100','Sleep'],['sleep_hours','Time asleep','h','Sleep'],['time_in_bed_hours','Time in bed','h','Sleep'],['sleep_deep_min','Deep sleep','min','Sleep'],['sleep_light_min','Light sleep','min','Sleep'],['sleep_rem_min','REM sleep','min','Sleep'],['sleep_awake_min','Awake','min','Sleep'],['restoration_pct','Restoration','%','Sleep'],
 ['spo2_pct','SpO₂','%','Health'],['breathing_rate','Breathing rate','/min','Health'],['skin_temp_variation_c','Skin temp variation','°C','Health'],['readiness_score','Readiness','/100','Health'],['stress_score','Stress score','/100','Health'],['weight_kg','Weight','kg','Health'],['body_fat_pct','Body fat','%','Health'],['water_ml','Water (logged in Fitbit)','ml','Health']
];
const FITMAP={calories_burned:'burned',active_calories:'activeKcal',steps:'steps',distance_km:'distance',active_zone_minutes:'azm',hourly_active_hours:'hourly',hourly_goal_hours:'hourlyGoal',resting_heart_rate:'rhr',sleep_hours:'sleep',sleep_score:'sleepScore',exercise_minutes:'exercise'};
async function readFit(files){
  if(!files.length)return;day.fit=day.fit||{};const F=day.fit;F.status='checking';F.statusMsg=`Reading ${files.length} screenshot${files.length>1?'s':''}… this takes 10–30 seconds`;render();
  try{const ids=[];for(const f of files){ids.push(await store(await shrink(f,1600),'fitbit'))}F.photos=(F.photos||[]).concat(ids);
    const keys=FIT.map(x=>`"${x[0]}":null`).join(',');
    const j=json(await ask(`These are screenshots from the Google Health / Fitbit app for ONE day (${date}). Extract EVERY number visible, across all screenshots. Never guess — use null if not shown.
Reply with ONLY JSON:
{"metrics":{${keys}},
"other":[{"name":"any other metric shown","value":"","unit":""}],
"workouts":[{"type":"","start":"","duration_min":null,"calories":null,"avg_hr":null,"max_hr":null,"distance_km":null,"azm":null}],
"hr_zones_note":"time per HR zone if shown, one line","notes":"anything else useful, one line"}
Rules: calories_burned = total calories for the day. Convert miles to km (×1.609), lb to kg (×0.4536). sleep_hours in decimal hours (7h 20m = 7.33). Minutes as numbers. Put metrics not in the list (e.g. HR zone thresholds, sleep consistency, bedtime, wake time, cardio fitness range, trends) in "other".`,await Promise.all(ids.map(blobOf))));
    const m=j.metrics||{};F.metrics=F.metrics||{};const got=[];
    for(const [k] of FIT){const v=m[k];if(v!==null&&v!==undefined&&v!==''&&!isNaN(+v)){F.metrics[k]=+v;got.push(k);if(FITMAP[k])F[FITMAP[k]]=+v}}
    F.other=F.other||{};for(const o of (j.other||[]))if(o&&o.name&&o.value!==''&&o.value!=null){F.other[String(o.name).slice(0,60)]={v:String(o.value).slice(0,40),u:String(o.unit||'').slice(0,12)};got.push(o.name)}
    const ws=(j.workouts||[]).filter(w=>w&&(w.type||w.duration_min));if(ws.length)F.workouts=ws.slice(0,10).map(w=>({type:String(w.type||'Workout'),start:String(w.start||''),duration_min:+w.duration_min||null,calories:+w.calories||null,avg_hr:+w.avg_hr||null,max_hr:+w.max_hr||null,distance_km:+w.distance_km||null,azm:+w.azm||null}));
    if(j.hr_zones_note)F.zonesNote=String(j.hr_zones_note);if(j.notes)F.notes=String(j.notes);
    if(F.steps)day.steps=Math.round(F.steps);
    F.updatedAt=new Date().toISOString();F.status='done';F.statusMsg=`✓ Read at ${nowT()}: ${got.length} values${ws.length?', '+ws.length+' workout(s)':''}`;
    logEv('fitbit',`Imported ${files.length} screenshot(s): `+Object.entries(F.metrics).map(([k,v])=>k+'='+v).join(', ')+(ws.length?' | workouts: '+F.workouts.map(w=>w.type+' '+(w.duration_min||'?')+'min').join(', '):''));toast(`Fitbit: ${got.length} values saved`);
  }catch(e){F.status='error';F.statusMsg='✕ '+(e.message||e)+' — tap the button to try again.';logEv('error','Fitbit: '+(e.message||e))}
  save();
}
function renderFit(){
  const F=day.fit||{},M=F.metrics||{},t=plan.targets,el=$('#fitStats');if(!el)return;
  const goal={calories_burned:t.burn,steps:t.steps,active_zone_minutes:t.azm,hourly_active_hours:t.hourly,sleep_hours:7,sleep_score:75};
  const groups={};for(const [k,l,u,g] of FIT)if(M[k]!=null)(groups[g]=groups[g]||[]).push([l,M[k],u,goal[k],k]);
  let h=Object.entries(groups).map(([g,rows])=>`<div class="fg"><div class="fgt">${g}</div><div class="fgrid">${rows.map(r=>`<div class="fs ${r[3]?(r[1]>=r[3]?'ok':'lo'):''}"><div class="mut small">${esc(r[0])}</div><b>${esc(Number(r[1]).toLocaleString())}</b> <span class="small mut">${esc(r[2])}${r[3]?' · goal '+Number(r[3]).toLocaleString():''}</span></div>`).join('')}</div></div>`).join('');
  const O=Object.entries(F.other||{});if(O.length)h+=`<div class="fg"><div class="fgt">Other</div><div class="fgrid">${O.map(([n,o])=>`<div class="fs"><div class="mut small">${esc(n)}</div><b>${esc(o.v)}</b> <span class="small mut">${esc(o.u)}</span></div>`).join('')}</div></div>`;
  if((F.workouts||[]).length)h+=`<div class="fg"><div class="fgt">Workouts</div>${F.workouts.map(w=>`<div class="small" style="padding:4px 0">${esc(w.type)}${w.start?' · '+esc(w.start):''} · ${w.duration_min||'?'} min${w.calories?' · '+w.calories+' kcal':''}${w.avg_hr?' · avg '+w.avg_hr+' bpm':''}${w.azm?' · '+w.azm+' AZM':''}</div>`).join('')}</div>`;
  if(F.zonesNote)h+=`<div class="small mut" style="margin-top:6px">${esc(F.zonesNote)}</div>`;
  el.innerHTML=h||'<p class="mut small" style="margin:0">Nothing yet. Add screenshots of Today, Heart rate, Sleep, Activity and Exercise screens — all at once.</p>';
  const s=$('#fitStatus');s.className='st '+(F.status||'');s.innerHTML=F.statusMsg?(F.status==='checking'?'<span class="spin"></span>':'')+esc(F.statusMsg):'';
  $('#fitBtn').disabled=F.status==='checking';$('#fitBtn').textContent=F.status==='checking'?'Reading…':(F.updatedAt?'Add more / newer screenshots':'Add Google Health screenshots');
}
function chartsHtml(rows){
  const days=rows.slice(-14);if(days.length<1)return'';
  const ser=[['Eaten vs burned (kcal)',[['Eaten',d=>Object.values(d.meals||{}).reduce((a,m)=>a+(+m.kcal||0),0),'var(--acc)'],['Burned',d=>(d.fit||{}).burned||null,'var(--deep2)']]],
    ['Steps',[['Steps',d=>d.steps||null,'var(--acc)']]],['Sleep (h)',[['Asleep',d=>(d.fit||{}).sleep||null,'var(--deep2)']]],['Sleep score',[['Score',d=>((d.fit||{}).metrics||{}).sleep_score??null,'var(--deep2)']]],
    ['Resting heart rate (bpm)',[['RHR',d=>((d.fit||{}).metrics||{}).resting_heart_rate??null,'var(--acc)']]],['Active Zone Minutes',[['AZM',d=>((d.fit||{}).metrics||{}).active_zone_minutes??null,'var(--acc)']]],
    ['Protein (g)',[['Protein',d=>Object.values(d.meals||{}).reduce((a,m)=>a+(+m.protein||0),0)||null,'var(--deep2)']]],['Water (L)',[['Water',d=>d.water?d.water/1000:null,'var(--deep2)']]]];
  const W=320,H=110,P=24;
  return ser.map(([title,lines])=>{const vals=lines.flatMap(l=>days.map(l[1])).filter(v=>v!=null&&!isNaN(v));if(!vals.length)return'';
    const mn=Math.min(...vals),mx=Math.max(...vals),rg=(mx-mn)||1,X=i=>P+i*(W-P*2)/Math.max(1,days.length-1),Y=v=>H-18-(v-mn)/rg*(H-36);
    const paths=lines.map(l=>{const pts=days.map((d,i)=>[i,l[1](d)]).filter(p=>p[1]!=null&&!isNaN(p[1]));return`<polyline fill="none" stroke="${l[2]}" stroke-width="2.5" points="${pts.map(p=>X(p[0]).toFixed(1)+','+Y(p[1]).toFixed(1)).join(' ')}"/>${pts.map(p=>`<circle cx="${X(p[0]).toFixed(1)}" cy="${Y(p[1]).toFixed(1)}" r="3" fill="${l[2]}"/>`).join('')}`}).join('');
    const last=lines.map(l=>{const v=[...days].reverse().map(l[1]).find(v=>v!=null);return`<span style="color:${l[2]}">${esc(l[0])} ${v!=null?Number(v).toLocaleString(undefined,{maximumFractionDigits:1}):'—'}</span>`}).join(' · ');
    return`<div class="card chart"><div class="row" style="justify-content:space-between"><b>${esc(title)}</b><span class="small">${last}</span></div><svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(title)} trend">${paths}<text x="${P}" y="${H-3}" font-size="10" fill="currentColor" opacity=".6">${esc(days[0].date.slice(5))}</text><text x="${W-P}" y="${H-3}" font-size="10" text-anchor="end" fill="currentColor" opacity=".6">${esc(days[days.length-1].date.slice(5))}</text><text x="2" y="12" font-size="10" fill="currentColor" opacity=".6">${Number(mx).toLocaleString(undefined,{maximumFractionDigits:1})}</text><text x="2" y="${H-20}" font-size="10" fill="currentColor" opacity=".6">${Number(mn).toLocaleString(undefined,{maximumFractionDigits:1})}</text></svg></div>`}).join('');
}

/* ---------- export ---------- */
const csvCell=v=>{v=v==null?'':String(v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
const csv=rows=>rows.map(r=>r.map(csvCell).join(',')).join('\n');
async function allDays(){let ds=[];if(drive()){ds=(await api('listDays')).days||[]}
  const local=Object.keys(localStorage).filter(k=>k.startsWith('fit-day-')).map(k=>LS.get(k,null)).filter(x=>x&&x.date);
  for(const l of local){const i=ds.findIndex(d=>d.date===l.date);if(i<0)ds.push(l);else if((l.ts||0)>(ds[i].ts||0))ds[i]=l}
  return ds.sort((a,b)=>a.date.localeCompare(b.date))}
async function tables(){
  const days=await allDays(),FB=[['date','group','metric','value','unit','imported_at']],FW=[['date','type','start','duration_min','calories','avg_hr','max_hr','distance_km','azm']],S=[['date','weekday','workout','veg_day','kcal_eaten','protein_g','carbs_g','fat_g','kcal_burned','deficit','water_ml','steps','distance_km','active_zone_min','hourly_active_h','resting_hr','sleep_h','sleep_score','cardio_min','exercises_done','exercises_planned','meals_logged','collage_made','last_saved']],M=[['date','meal','logged_at','updated_at','kcal','protein_g','carbs_g','fat_g','on_plan','verdict','fix','correction_note','items','photo_file','previous_estimates']],W=[['date','workout','exercise','planned','done','done_at','weights_reps']],L=[['timestamp','date','time','type','detail']];
  for(const d of days){const dd=dt(d.date),w=plan.workouts[String(dd.getDay())]||{name:'Rest',items:[]},F=d.fit||{};let k=0,p=0,c=0,f=0,n=0;
    for(const [key,m] of Object.entries(d.meals||{})){k+=+m.kcal||0;p+=+m.protein||0;c+=+m.carbs||0;f+=+m.fat||0;if(m.photo)n++;
      const lab=(plan.meals.find(x=>x.key===key)||{label:key}).label;
      M.push([d.date,lab,m.at||'',m.updatedAt||'',m.kcal||0,m.protein||0,m.carbs||0,m.fat||0,m.onPlan===undefined?'':(m.onPlan?'yes':'no'),m.verdict||'',m.fix||'',m.note||'',(m.items||[]).map(i=>i.name+(i.grams?' '+i.grams+'g':'')).join('; '),m.photo?`photos/${d.date}_${key}.jpg`:'',(m.history||[]).map(h=>h.kcal+'kcal/'+h.protein+'gP').join('; ')])}
    const done=Object.values(d.sets||{}).filter(s=>s&&s.done).length;
    w.items.forEach((x,i)=>{const s=(d.sets||{})[i]||{};W.push([d.date,w.name,x[0],x[1],s.done?'yes':'no',s.doneAt||'',s.log||''])});
    S.push([d.date,DN[dd.getDay()],w.name,plan.vegDays.includes(dd.getDay())?'yes':'no',k,p,c,f,F.burned||'',F.burned?F.burned-k:'',d.water||0,d.steps||0,F.distance||'',F.azm??'',F.hourly??'',F.rhr||'',F.sleep||'',(F.metrics||{}).sleep_score??'',d.cardio||0,done,w.items.length,n,d.collage?'yes':'no',d.ts?new Date(d.ts).toISOString():'']);
    for(const [k,l,u,g] of FIT){const v=(F.metrics||{})[k];if(v!=null)FB.push([d.date,g,l,v,u,F.updatedAt||''])}
    for(const [n,o] of Object.entries(F.other||{}))FB.push([d.date,'Other',n,o.v,o.u,F.updatedAt||'']);
    for(const w of F.workouts||[])FW.push([d.date,w.type,w.start,w.duration_min,w.calories,w.avg_hr,w.max_hr,w.distance_km,w.azm]);
    for(const e of d.log||[])L.push([e.t,d.date,e.time,e.type,e.detail]);
  }
  for(const e of LS.get('fit-planlog',[]))L.push([e.t,'','','plan_change',e.changes]);
  return {days,S,M,W,L,FB,FW};
}
function dl(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove()}
async function exportCsv(){const {S}=await tables();dl(new Blob([csv(S)],{type:'text/csv'}),`fitness-daily-summary-${ymd(new Date())}.csv`);toast('Daily summary exported')}
async function exportAll(b){
  b.disabled=true;const t0=b.textContent;b.textContent='Preparing…';
  try{if(!window.JSZip)await new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';s.onload=res;s.onerror=()=>rej(new Error('Could not load the zip tool — check internet'));document.head.appendChild(s)});
    b.textContent='Collecting from Drive…';const {days,S,M,W,L,FB,FW}=await tables(),z=new JSZip();z.file('fitbit_metrics.csv',csv(FB));z.file('fitbit_workouts.csv',csv(FW));
    z.file('daily_summary.csv',csv(S));z.file('meals.csv',csv(M));z.file('workouts.csv',csv(W));z.file('activity_log.csv',csv(L));
    z.file('all_data.json',JSON.stringify({exported:new Date().toISOString(),plan,planChanges:LS.get('fit-planlog',[]),days},null,1));
    let n=0;if(drive())z.file('PHOTOS.txt','All photos are in your Google Drive: Fitness Log / photos');else for(const d of days){for(const [key,m] of Object.entries(d.meals||{}))if(m.photo){await warm(m.photo);if(local[m.photo]){z.file(`photos/${d.date}_${key}.jpg`,local[m.photo].blob);n++}}
      for(const [key,id] of Object.entries(d.photos||{})){await warm(id);if(local[id]){z.file(`photos/${d.date}_${key}.jpg`,local[id].blob);n++}}
}
    if(!drive())for(const d of days)for(const [i,id] of ((d.fit||{}).photos||[]).entries()){await warm(id);if(local[id]){z.file(`photos/${d.date}_fitbit_${i+1}.jpg`,local[id].blob);n++}}
    b.textContent='Zipping…';const blob=await z.generateAsync({type:'blob'});const name=`fitness-log-export-${ymd(new Date())}.zip`;
    const file=new File([blob],name,{type:'application/zip'});
    if(navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],title:name})}catch(e){}}else dl(blob,name);
    toast(`Exported ${days.length} days, ${n} photos`);
  }catch(e){toast('Export failed: '+(e.message||e))}
  b.disabled=false;b.textContent=t0;
}

/* ---------- render ---------- */
function bar(label,val,tgt,unit,cap){const pct=Math.min(100,tgt?val/tgt*100:0);return`<div class="bar${cap&&val>tgt*1.05?' over':''}"><div class="t"><span>${label}</span><span><b>${val.toLocaleString()}</b> / ${tgt.toLocaleString()} ${unit}</span></div><div class="tr"><div class="f" style="width:${pct}%"></div></div></div>`}
function coach(){
  const out=[],now=new Date(),isToday=date===ymd(now),h=now.getHours()+now.getMinutes()/60,t=plan.targets,T=totals();
  if(isToday){
    for(const m of plan.meals){const[hh,mm]=m.time.split(':').map(Number);const r=day.meals[m.key];if(!(r&&r.photo)&&h>hh+mm/60+1)out.push(`${m.label} was due at ${m.time}. Photo it and log it now.`)}
    const exp=Math.round(t.water*Math.min(1,Math.max(0,(h-7)/15))/250)*250;
    if(day.water<exp-250)out.push(`Water: ${(exp-day.water)} ml behind schedule. Drink 500 ml now.`);
    if(h>=18&&day.steps<t.steps*.75)out.push(`Steps at ${day.steps.toLocaleString()}. Walk ${Math.ceil((t.steps-day.steps)/110)} minutes before bed.`);
    if(isTraining()&&h>=21){const done=Object.values(day.sets).filter(s=>s&&s.done).length;if(done<wk().items.length)out.push(`${wk().name}: ${done}/${wk().items.length} exercises ticked. Finish or log what you did.`);if(day.cardio<t.cardio)out.push(`Cardio ${day.cardio}/${t.cardio} min. Not done yet.`)}
    if(h>=23&&!day.collage)out.push('Collage is due at 11:30 PM. Make it and send it to your trainer.');
    const F=day.fit||{};
    if(h>=20&&!F.burned)out.push('No Fitbit data yet. Add your Google Health screenshot.');
    if(F.burned&&h>=20&&F.burned<t.burn-100)out.push(`Burned ${F.burned} of ${t.burn} kcal. Walk ${Math.ceil((t.burn-F.burned)/5)} more minutes.`);
    if(F.sleep&&F.sleep<6)out.push(`Only ${F.sleep} h sleep. Train as planned but skip to-failure sets, and be in bed by 11:45 PM tonight.`);
    if(F.azm!=null&&h>=20&&F.azm<t.azm)out.push(`Active Zone Minutes ${F.azm}/${t.azm}. Brisk walk 15 minutes.`);
  }
  {const F=day.fit||{},allIn=plan.meals.every(m=>(day.meals[m.key]||{}).kcal);if(F.burned&&T.k&&allIn&&F.burned-T.k>900)out.push(`Deficit is ${F.burned-T.k} kcal — too big. Eat your planned meals; don't skip.`)}
  if(T.k>t.kcal*1.05)out.push(`You're ${T.k-t.kcal} kcal over target. No snacks for the rest of today.`);
  const left=plan.meals.filter(m=>!(day.meals[m.key]&&day.meals[m.key].kcal)).reduce((a,m)=>a+m.protein,0);
  if(T.k&&T.p+left<t.protein-10)out.push(`Protein is heading for ~${T.p+left} g. Add paneer, soya, Greek yogurt or whey to reach ${t.protein} g.`);
  for(const m of plan.meals){const r=day.meals[m.key];if(r&&r.kcal&&r.onPlan===false&&r.fix)out.push(`${m.label}: ${r.fix}`)}
  if(!out.length)out.push(T.k?'On track so far. Keep it that way.':'Nothing logged yet. Start with a photo of your next meal.');
  return out.slice(0,6);
}
function render(){
  const d=dt(date),veg=isVeg(),w=wk(),t=plan.targets,T=totals();
  $('#title').textContent=date===ymd(new Date())?'Today':d.toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'short'});
  $('#sub').textContent=`${DN[d.getDay()]} · ${w.name}${veg?' · Vegetarian day':''}`;
  const F=day.fit||{},burn=+F.burned||0;
  $('#bars').innerHTML=`<div class="net">${burn?`Eaten <b>${T.k.toLocaleString()}</b> · Burned <b>${burn.toLocaleString()}</b> · ${burn-T.k>=0?'Deficit':'Surplus'} <b>${Math.abs(burn-T.k).toLocaleString()}</b> kcal`:`Eaten <b>${T.k.toLocaleString()}</b> kcal · add your Google Health screenshot for burned`}</div>`+
    bar('Calories eaten',T.k,t.kcal,'kcal',1)+bar('Calories burned',burn,t.burn,'kcal')+bar('Protein',T.p,t.protein,'g')+bar('Water',day.water,t.water,'ml')+bar('Steps',day.steps,t.steps,'')+bar('Cardio',day.cardio,t.cardio,'min');
  renderFit();
  $('#coach').innerHTML=coach().map(x=>`<li>${esc(x)}</li>`).join('');
  const typed={};document.querySelectorAll('.meal').forEach(c=>{const i=c.querySelector('[data-act=note]');if(i&&i.value)typed[c.dataset.k]=i.value});
  $('#meals').innerHTML=plan.meals.map(m=>{const r=day.meals[m.key]||{},p=veg&&m.veg?m.veg:m.plan;
    return`<div class="card meal" data-k="${esc(m.key)}"><button class="ph" data-act="photo" aria-label="Add ${esc(m.label)} photo">${r.photo&&src(r.photo)?`<img src="${esc(src(r.photo))}" alt="">`:(r.status==='uploading'?'Saving photo…':'Tap to add photo')}</button>
    <div><h3><span>${esc(m.label)}</span><span class="mut small">${esc(m.time)} · ~${m.kcal} kcal</span></h3>${r.at?`<div class="mut small">Logged ${esc(r.at)}${r.updatedAt?' · updated '+esc(new Date(r.updatedAt).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'})):''}</div>`:''}<div class="plan">${esc(p)}</div>
    ${r.statusMsg?`<div class="st ${esc(r.status||'')}" role="status">${r.status==='checking'||r.status==='uploading'?'<span class="spin"></span>':''}${esc(r.statusMsg)}</div>`:''}
    ${r.kcal?`<div class="est"><span><b>${r.kcal}</b> kcal</span><span><b>${r.protein}</b> g P</span><span>${r.carbs} g C</span><span>${r.fat} g F</span>${r.conf?`<span class="mut small">${esc(r.conf)} confidence</span>`:''}</div>
      ${r.items&&r.items.length?`<div class="mut small">${esc(r.items.map(i=>i.name+(i.grams?' '+i.grams+' g':'')).join(' · '))}</div>`:''}
      <div class="vd ${r.onPlan?'good':'bad'}">${esc(r.verdict)}</div>${r.fix?`<div class="fix">${esc(r.fix)}</div>`:''}`:''}
    ${(r.notes||[]).length?`<div class="small mut" style="margin-top:6px">Corrections: ${esc(r.notes.join(' · '))} <button data-act="clrnotes" style="min-height:28px;padding:0 8px;font-size:12px">Clear</button></div>`:''}
    ${r.photo?`<div class="row" style="margin-top:8px"><input data-act="note" value="" placeholder="Correct it: e.g. 1 scoop whey, paneer 120 g"><button data-act="est" ${r.busy?'disabled':''}>${r.busy?'Checking…':(r.kcal?'Re-check':'Estimate')}</button></div>
      <details class="small" style="margin-top:6px"><summary class="mut">Enter numbers yourself</summary><div class="row" style="margin-top:6px"><input data-act="k" type="number" inputmode="numeric" value="${r.kcal||''}" placeholder="kcal"><input data-act="p" type="number" inputmode="numeric" value="${r.protein||''}" placeholder="protein g"></div></details>`:''}
    </div></div>`}).join('');
  for(const k in typed){const i=document.querySelector(`.meal[data-k="${k}"] [data-act=note]`);if(i&&!(day.meals[k]||{}).busy)i.value=typed[k]}
  $('#waterBig').textContent=(day.water/1000).toFixed(2)+' L';$('#waterT').textContent=`Target ${(t.water/1000).toFixed(1)} L`;
  $('#stepsBig').textContent=day.steps.toLocaleString();$('#stepsT').textContent=`Target ${t.steps.toLocaleString()}`;
  $('#cardioBig').textContent=day.cardio+' min';$('#cardioT').textContent=plan.cardioNote;
  for(const k of['steps','treadmill']){const i=$('#img-'+k),id=day.photos[k];if(id&&src(id)){i.src=src(id);i.hidden=false}else i.hidden=true}
  if(document.activeElement!==$('#stepsIn'))$('#stepsIn').value=day.steps||'';
  if(document.activeElement!==$('#cardioIn'))$('#cardioIn').value=day.cardio||'';
  $('#review').textContent=day.review||'';
  // workout
  $('#wTitle').textContent=`${DN[d.getDay()]} — ${w.name}`;
  $('#wNote').textContent=isTraining()?plan.cardioNote:(/active/i.test(w.name)?'Active rest: the 1-hour walk is your cardio today. Steps 8k.':'Full rest day. Still hit 8k steps and your water.');
  if(!$('#exList').contains(document.activeElement))$('#exList').innerHTML=w.items.map((x,i)=>{const s=day.sets[i]||{};return`<div class="ex${s.done?' done':''}"><input type="checkbox" data-i="${i}" ${s.done?'checked':''} aria-label="Done: ${esc(x[0])}"><div><div class="n">${esc(x[0])}</div><div class="mut small">${esc(x[1])}</div><input type="text" data-log="${i}" value="${esc(s.log||'')}" placeholder="Weight × reps, e.g. 40 kg × 12, 12, 10"></div></div>`}).join('');
}
async function migrate(){
  if(!drive())return;const out=$('#driveOut');let nd=0,np=0;
  try{const keys=Object.keys(localStorage).filter(k=>k.startsWith('fit-day-'));
    for(const k of keys){const d=LS.get(k,null);if(!d||!d.date)continue;
      const ids=[...Object.values(d.meals||{}).map(m=>m.photo),...Object.values(d.photos||{}),...((d.fit||{}).photos||[])].filter(x=>x&&String(x).startsWith('p-'));
      for(const id of ids){const b=await idbGet(id).catch(()=>null);if(!b)continue;out.textContent=`Uploading photos… ${++np}`;const k=kindOfTmp(id);const o=await api('savePhoto',{kind:PHOTO_KIND(k),date:d.date,name:photoName(k),mime:b.type||'image/jpeg',b64:await b64(b)});swapId(d,id,o.id);if(d.date===date)swapId(day,id,o.id);local[o.id]={blob:new Blob([await b.arrayBuffer()],{type:'image/jpeg'}),url:URL.createObjectURL(b)};await idbDel(id)}
      const w=plan.workouts[String(dt(d.date).getDay())]||{name:'Rest',items:[]};
      const nl=(d.log||[]).filter(e=>!e.s).map(e=>Object.assign({},e));for(const e of d.log||[])e.s=1;
      await api('saveDay',{date:d.date,day:d,newLog:nl,labels:{weekday:DN[dt(d.date).getDay()],workout:w.name,exercises:w.items,meals:Object.fromEntries(plan.meals.map(m=>[m.key,m.label])),fitLabels:FIT.map(x=>[x[0],x[1],x[2]])}});
      const sentK=new Set((d.log||[]).map(e=>e.t+e.type));for(const e of d.log||[])e.s=1;if(d.date===date)for(const e of day.log||[])if(sentK.has(e.t+e.type))e.s=1;nd++;
      if(d.date===date)LS.set(k,d);else localStorage.removeItem(k)}
    for(const id of await idbKeys()){if(!allPhotoIds().includes(id))await idbDel(id)}
    try{await api('organize')}catch(e){}
    out.textContent=`✓ Moved ${nd} day(s) and ${np} photo(s) to Drive. Phone storage cleared.`;
  }catch(e){out.textContent='✕ Move stopped: '+(e.message||e)+' — tap "Move phone data to Drive" to continue.'}
}
function renderDrive(){const D=cfg.drive||{};$('#driveState').innerHTML=D.url?`Connected. ${D.folder?`<a href="${esc(D.folder)}" target="_blank" rel="noopener">Open Drive folder</a> · `:''}${D.sheet?`<a href="${esc(D.sheet)}" target="_blank" rel="noopener">Open Google Sheet</a>`:''}`:'Not connected — data stays on this phone.'}
function renderPlan(){
  const t=plan.targets,L={kcal:'Calories (kcal)',protein:'Protein (g)',carbs:'Carbs (g)',fat:'Fat (g)',water:'Water (ml)',steps:'Steps',cardio:'Cardio (min)'};
  $('#targets').innerHTML=Object.keys(L).map(k=>`<div><label for="t-${k}">${L[k]}</label><input id="t-${k}" type="number" inputmode="numeric" value="${t[k]}"></div>`).join('');
  $('#planMeals').innerHTML=plan.meals.map((m,i)=>`<div class="card pl"><h3>${esc(m.label)} · ${esc(m.time)} · ~${m.kcal} kcal · ${m.protein} g P</h3><textarea data-pm="${i}" aria-label="${esc(m.label)} plan">${esc(m.plan)}</textarea>${m.veg?`<div class="mut small" style="margin:8px 0 4px">Vegetarian-day version</div><textarea data-pv="${i}" aria-label="${esc(m.label)} veg plan">${esc(m.veg)}</textarea>`:''}</div>`).join('');
  $('#planStamp').textContent=plan.updated?'Plan last changed '+plan.updated:'';
  renderDrive();$('#s-prov').value=cfg.prov||'gemini';$('#s-model').value=cfg.model||'';$('#s-key').value=cfg.key||'';$('#s-bkey').value=cfg.backupKey||'';
}
async function savePlanDoc(note){plan.updated=new Date().toLocaleString('en-IN');LS.set('fit-plan',plan);if(drive()){try{await api('savePlan',{plan,note:note||'Plan edited'});toast('Plan saved to Drive')}catch(e){toast('Plan saved here; Drive failed: '+(e.message||e))}}else toast('Plan saved');renderPlan();render()}

/* ---------- history ---------- */
async function history(){
  const body=$('#histBody');
  try{$('#histBody').innerHTML='<tr><td>Loading from Drive…</td></tr>';const rows=(await allDays()).reverse().slice(0,14);$('#charts').innerHTML=chartsHtml([...rows].reverse());
    const t=plan.targets;
    body.innerHTML=rows.length?rows.map(r=>{let k=0,p=0;for(const m of Object.values(r.meals||{})){k+=+m.kcal||0;p+=+m.protein||0}
      const w=plan.workouts[String(dt(r.date).getDay())]||{items:[]},done=Object.values(r.sets||{}).filter(x=>x&&x.done).length;
      const c=(ok)=>ok?'good':'bad';
      return`<tr data-d="${esc(r.date)}"><td>${esc(dt(r.date).toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short'}))}</td><td class="${c(k&&k<=t.kcal*1.05)}">${k}</td><td class="${c(p>=t.protein-5)}">${p} g</td><td class="${c((r.water||0)>=t.water)}">${((r.water||0)/1000).toFixed(1)} L</td><td class="${c((r.steps||0)>=t.steps)}">${(r.steps||0).toLocaleString()}</td><td class="${c(!w.items.length||(r.cardio||0)>=t.cardio)}">${r.cardio||0} min</td><td class="${c(!w.items.length||done>=w.items.length)}">${w.items.length?done+'/'+w.items.length:'Rest'}</td></tr>`}).join(''):'<tr><td>No days logged yet.</td></tr>';
  }catch(e){body.innerHTML='<tr><td>Could not load history.</td></tr>'}
}

/* ---------- collage ---------- */
async function collage(){
  const cv=$('#cv'),W=1080,H=1500,x=cv.getContext('2d');cv.width=W;cv.height=H;
  const deep='#0e3b3c';x.fillStyle='#ffffff';x.fillRect(0,0,W,H);
  x.fillStyle=deep;x.fillRect(0,0,W,150);x.fillStyle='#fff';x.font='800 50px Archivo, sans-serif';
  const d=dt(date);x.fillText(d.toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'short',year:'numeric'}),40,72);
  x.font='500 30px Archivo, sans-serif';x.fillStyle='#b9d3d0';x.fillText(`Sai Krishna · ${wk().name}${isVeg()?' · Veg day':''}`,40,120);
  const cells=[...plan.meals.map(m=>({id:(day.meals[m.key]||{}).photo,label:m.label.toUpperCase(),sub:(day.meals[m.key]||{}).kcal?`${day.meals[m.key].kcal} kcal · ${day.meals[m.key].protein} g P`:''})),{id:day.photos.treadmill,label:'TREADMILL',sub:day.cardio?day.cardio+' min':''},{id:day.photos.steps,label:'STEPS',sub:day.steps?day.steps.toLocaleString():''}];
  const cols=2,gap=20,pad=30,cw=(W-pad*2-gap)/2,rows=Math.ceil(cells.length/cols),ch=(H-150-190-pad-gap*(rows-1))/rows,ih=ch-64;
  for(let i=0;i<cells.length;i++){const c=cells[i],cx=pad+(i%cols)*(cw+gap),cy=150+pad+Math.floor(i/cols)*(ch+gap);
    x.fillStyle='#f1f1ed';x.fillRect(cx,cy,cw,ch);
    if(c.id){try{const b=await createImageBitmap(await blobOf(c.id));const s=Math.max(cw/b.width,ih/b.height),sw=cw/s,sh=ih/s;x.drawImage(b,(b.width-sw)/2,(b.height-sh)/2,sw,sh,cx,cy,cw,ih)}catch(e){}}
    else{x.fillStyle='#9a9a94';x.font='500 26px Archivo, sans-serif';x.fillText('No photo',cx+cw/2-58,cy+ih/2)}
    x.fillStyle='#141414';x.font='800 28px Archivo, sans-serif';x.fillText(c.label,cx+16,cy+ih+42);
    if(c.sub){x.font='500 24px Archivo, sans-serif';x.fillStyle='#5b5f66';const tw=x.measureText(c.sub).width;x.fillText(c.sub,cx+cw-16-tw,cy+ih+42)}
  }
  const T=totals(),t=plan.targets,fy=H-190;x.fillStyle=deep;x.fillRect(0,fy,W,190);x.fillStyle='#fff';
  const FF=day.fit||{};const stats=[['Eaten',`${T.k} kcal`],['Burned',FF.burned?`${FF.burned} kcal`:'—'],['Deficit',FF.burned?`${FF.burned-T.k} kcal`:'—'],['Protein',`${T.p} g`],['Water',`${(day.water/1000).toFixed(1)} L`],['Steps',`${day.steps.toLocaleString()}`],['Cardio',`${day.cardio} min`],['Workout',wk().items.length?`${Object.values(day.sets).filter(s=>s&&s.done).length}/${wk().items.length} done`:'Rest']];
  stats.forEach((s,i)=>{const sx=36+(i%4)*256,sy=fy+62+Math.floor(i/4)*78;x.font='500 21px Archivo, sans-serif';x.fillStyle='#b9d3d0';x.fillText(s[0],sx,sy-26);x.font='800 27px Archivo, sans-serif';x.fillStyle='#fff';x.fillText(s[1],sx,sy+8)});
  const blob=await new Promise(r=>cv.toBlob(r,'image/jpeg',.9));pending=blob;
  const img=$('#collageImg');img.src=URL.createObjectURL(blob);img.hidden=false;$('#collageActs').hidden=false;
  day.collage=true;logEv('collage','Collage made');save();img.scrollIntoView({behavior:'smooth',block:'center'});
}

/* ---------- events ---------- */
document.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;
  const card=b.closest('.meal');
  if(card){const m=plan.meals.find(x=>x.key===card.dataset.k);const a=b.dataset.act;
    if(a==='photo'){if((day.meals[m.key]||{}).busy)return;const f=await pick();if(!f)return;const r0=day.meals[m.key]=Object.assign(day.meals[m.key]||{},{status:'uploading',statusMsg:'Saving photo…'});render();
      try{const bl=await shrink(f);const id=await store(bl,m.key);const replaced=!!r0.photo;Object.assign(r0,{photo:id,at:r0.at||nowT(),photoAt:new Date().toISOString()});if(replaced){r0.kcal=0}
        logEv('meal_photo',`${m.label}: photo ${replaced?'replaced':'added'} (${id})`);save();estimate(m)}
      catch(err){r0.status='error';r0.statusMsg='✕ Could not save photo: '+(err.message||err);save()}}
    if(a==='est'){const r=day.meals[m.key];if(r.busy)return;const inp=card.querySelector('[data-act=note]'),v=inp.value.trim();inp.value='';if(v){(r.notes=r.notes||[]).push(v);logEv('meal_note',m.label+' correction: '+v)}r.note='';r.lastNote=v;save();estimate(m)}
    if(a==='clrnotes'){const r=day.meals[m.key];r.notes=[];logEv('meal_note','Corrections cleared for '+m.label);save();toast('Corrections cleared — tap Re-check')}
    return}
  if(b.dataset.w){const d=+b.dataset.w;day.water=Math.max(0,day.water+d);logEv('water',`${d>0?'+':''}${d} ml → ${day.water} ml`);save();toast(`Water ${(day.water/1000).toFixed(2)} L of ${(plan.targets.water/1000).toFixed(1)} L`);return}
  if(b.dataset.up){const f=await pick();if(!f)return;const t0=b.textContent;b.textContent='Saving…';b.disabled=true;try{const id=await store(await shrink(f),b.dataset.up);day.photos[b.dataset.up]=id;logEv('photo',b.dataset.up+' photo added ('+id+')');save();toast('Photo saved')}catch(err){toast('Could not save photo')}b.textContent=t0;b.disabled=false;return}
  if(b.id==='fitBtn'){const f=$('#fitFile');f.value='';f.onchange=()=>readFit([...f.files]);f.click();return}
  if(b.id==='exportZip'){exportAll(b);return}
  if(b.id==='exportCsv'){exportCsv();return}
  if(b.id==='prev'||b.id==='next'){const d=dt(date);d.setDate(d.getDate()+(b.id==='prev'?-1:1));date=ymd(d);$('#collageImg').hidden=true;$('#collageActs').hidden=true;loadDay();return}
  if(b.id==='todayBtn'){date=ymd(new Date());loadDay();return}
  if(b.id==='mkCollage'){b.disabled=true;try{await collage()}finally{b.disabled=false}return}
  if(b.id==='saveCollage'){if(!pending)return;const a=document.createElement('a');a.href=URL.createObjectURL(pending);a.download=`checkin-${date}.jpg`;document.body.appendChild(a);a.click();a.remove();return}
  if(b.id==='shareCollage'){if(!pending)return;const f=new File([pending],`checkin-${date}.jpg`,{type:'image/jpeg'});
    if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:'Daily check-in '+date})}catch(err){}}else toast('Sharing not supported here — press and hold the image to save it');return}
  if(b.id==='driveSave'){const v=$('#d-code').value.trim();const m=v.match(/^(https:\/\/script\.google\.com\/macros\/s\/[^\s#?]+\/exec)[#?|\s]+(?:k=)?([A-Za-z0-9_-]{16,})$/);
    if(!m){$('#driveOut').textContent='That code doesn\'t look right. Paste the whole connection code.';return}
    cfg.drive={url:m[1],token:m[2]};LS.set('fit-cfg',cfg);$('#driveOut').textContent='Connecting…';
    try{const o=await api('ping');cfg.drive.folder=o.folder;cfg.drive.sheet=o.sheet;LS.set('fit-cfg',cfg);renderDrive();$('#driveOut').textContent='✓ Connected. Moving data already on this phone to Drive…';await migrate();await loadPlan();await loadDay();renderPlan()}
    catch(e){$('#driveOut').textContent='✕ '+(e.message||e)}return}
  if(b.id==='driveMove'){$('#driveOut').textContent='Moving…';await migrate();return}
  if(b.id==='saveKey'){cfg=Object.assign(cfg,{prov:$('#s-prov').value,model:$('#s-model').value.trim(),key:$('#s-key').value.trim(),backupKey:$('#s-bkey').value.trim()});LS.set('fit-cfg',cfg);$('#keyOut').textContent='Saved.';return}
  if(b.id==='testKey'){cfg=Object.assign(cfg,{prov:$('#s-prov').value,model:$('#s-model').value.trim(),key:$('#s-key').value.trim(),backupKey:$('#s-bkey').value.trim()});LS.set('fit-cfg',cfg);$('#keyOut').textContent='Testing…';
    let out='';try{const t=await ask('Reply with exactly: OK');out=/ok/i.test(t)?'✓ Main AI working.':'Main AI replied oddly: '+t.slice(0,60)}catch(err){out='✕ Main AI: '+(err.message||err)}
    if(cfg.backupKey&&cfg.prov!=='anthropic'){$('#keyOut').textContent=out+' Testing Claude backup…';try{const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'content-type':'application/json','x-api-key':cfg.backupKey,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},body:JSON.stringify({model:'claude-haiku-5-5',max_tokens:10,messages:[{role:'user',content:'Reply with exactly: OK'}]})});const jj=await r.json();out+=r.ok?' ✓ Claude backup working.':' ✕ Claude backup: '+((jj.error&&jj.error.message)||r.status)}catch(err){out+=' ✕ Claude backup: '+(err.message||err)}}
    $('#keyOut').textContent=out;return}
  if(b.id==='exportBtn'){const data={plan:LS.get('fit-plan',null),days:Object.keys(localStorage).filter(k=>k.startsWith('fit-day-')).map(k=>LS.get(k,null))};const t=JSON.stringify(data);$('#backupBox').value=t;
    try{await navigator.clipboard.writeText(t);toast('Backup copied — paste it in your notes or email it to yourself')}catch(err){toast('Backup is in the box — select and copy it')}return}
  if(b.id==='importBtn'){try{const d=JSON.parse($('#backupBox').value);if(d.plan)LS.set('fit-plan',d.plan);let n=0;for(const x of d.days||[])if(x&&x.date){LS.set('fit-day-'+x.date,x);n++}await loadPlan();await loadDay();renderPlan();toast('Restored '+n+' days')}catch(err){toast('That backup text is not valid')}return}
  if(b.id==='icsBtn'){downloadIcs();return}
  if(b.id==='reviewBtn'){b.disabled=true;$('#review').textContent='Reviewing your day…';
    const sum={day:DN[dt(date).getDay()],veg:isVeg(),workout:wk().name,exercisesDone:Object.values(day.sets).filter(s=>s&&s.done).length,exercisesPlanned:wk().items.length,logs:wk().items.map((x,i)=>x[0]+': '+((day.sets[i]||{}).log||'-')),meals:plan.meals.map(m=>{const r=day.meals[m.key]||{};return{meal:m.label,target:m.kcal+' kcal/'+m.protein+' g P',logged:!!r.photo,kcal:r.kcal||0,protein:r.protein||0,items:(r.items||[]).map(i=>i.name).join(', '),verdict:r.verdict||''}}),water_ml:day.water,steps:day.steps,cardio_min:day.cardio,targets:plan.targets};
    try{$('#review').textContent='Reviewing your day…';const t=await ask(`You are a strict fitness coach doing the end-of-day review for your client. Client: ${plan.client}\nToday's data: ${JSON.stringify(sum)}\nWrite 4–6 short lines, plain text, no markdown: a one-line score out of 10, what they missed (with numbers), and exactly what to do differently tomorrow. Be direct, no praise unless earned.`);day.review=t.trim();logEv('review','Coach review generated');save();toast('Review ready')}catch(err){$('#review').textContent='Review failed: '+(err.message||err)}
    b.disabled=false;return}
  if(b.id==='savePlan'){for(const k in plan.targets){const v=+$('#t-'+k).value;if(v>0)plan.targets[k]=v}
    $$('[data-pm]').forEach(t=>plan.meals[+t.dataset.pm].plan=t.value.trim());$$('[data-pv]').forEach(t=>plan.meals[+t.dataset.pv].veg=t.value.trim());await savePlanDoc();return}
  if(b.id==='chgAttach'){const f=$('#chgFile');f.value='';f.onchange=async()=>{const fs=[...f.files];chgFiles=[];for(const x of fs){chgFiles.push(x.type==='application/pdf'?x:await shrink(x,1800))}$('#chgFiles').textContent=fs.length?fs.length+' file(s) attached: '+fs.map(x=>x.name).join(', '):''};f.click();return}
  if(b.id==='chgBtn'){const txt=$('#chg').value.trim();if(!txt&&!chgFiles.length){toast('Attach the trainer\'s file or type the change');return}b.disabled=true;$('#chgOut').textContent='Reading and rewriting your plan…';
    try{const j=json(await ask(`You maintain a client's fitness plan as JSON. The trainer has sent an update${chgFiles.length?' (attached photos/PDF — read every page carefully, including tables, portions in grams, sets × reps, cardio and step targets)':''}.
Current plan JSON: ${JSON.stringify(plan)}
Client's note: ${txt?JSON.stringify(txt):'none'}
Rules:
- Keep the exact same JSON structure and keys. workouts are keyed by JS weekday ("0"=Sunday … "6"=Saturday); each item is [exercise, "sets × reps · notes"]; name is the session name.
- meals: keep key/label/time/kcal/protein/plan/veg. If the trainer adds or removes a meal, add or remove it (key: short lowercase id). Put exact portions in plan; write a vegetarian version in veg (vegDays rule: ${plan.vegRule}) unless the meal is already vegetarian.
- targets: kcal, protein, carbs, fat, water (ml), steps, cardio (minutes per training day). Update any the trainer states; recompute kcal/protein per meal from the portions.
- cardioNote: the cardio instruction in one line.
- If the update is a full new plan, replace everything it covers. If it is partial, change only what it changes.
- Keep client, vegDays and vegRule unless the trainer changes them.
Reply with ONLY JSON: {"summary":["each change in one short line, with old → new values"],"plan":{...full updated plan...}}`,chgFiles));
      if(!j.plan||!j.plan.meals||!j.plan.workouts||!j.plan.targets)throw new Error('Plan came back incomplete — try again');
      $('#chgApply')._new=j.plan;$('#chgOut').textContent='Changes found:\n• '+(j.summary||['(no summary)']).join('\n• ');$('#chgActs').hidden=false;
    }catch(err){$('#chgOut').textContent='Could not update: '+(err.message||err)}b.disabled=false;return}
  if(b.id==='chgApply'){plan=Object.assign(structuredClone(DEFAULT),b._new);for(const k in plan.workouts)plan.workouts[k].items=(plan.workouts[k].items||[]).map(x=>Array.isArray(x)?x:[String(x.name||x),String(x.sets||'')]);{const pl=LS.get('fit-planlog',[]);pl.push({t:new Date().toISOString(),changes:$('#chgOut').textContent});LS.set('fit-planlog',pl)}logEv('plan_change',$('#chgOut').textContent.replace(/\n/g,' '));await savePlanDoc($('#chgOut').textContent);$('#chgActs').hidden=true;$('#chgOut').textContent='New plan saved. Today, Workout and the coach now use it.';$('#chg').value='';chgFiles=[];$('#chgFiles').textContent='';return}
  if(b.id==='chgCancel'){$('#chgActs').hidden=true;$('#chgOut').textContent='';return}
});
document.addEventListener('input',e=>{const el=e.target;if(el.dataset&&el.dataset.act==='note'){const c=el.closest('.meal'),r=c&&day.meals[c.dataset.k];if(r&&r.status==='error'){r.status='';r.statusMsg='';const st=c.querySelector('.st');if(st)st.remove()}}});
document.addEventListener('change',e=>{
  const el=e.target;
  if(el.id==='stepsIn'){day.steps=Math.max(0,parseInt(el.value)||0);logEv('steps','Steps set to '+day.steps);save();toast('Steps saved')}
  if(el.id==='cardioIn'){day.cardio=Math.max(0,parseInt(el.value)||0);logEv('cardio','Cardio set to '+day.cardio+' min');save();toast('Cardio saved')}
  if(el.dataset.i!==undefined){const i=el.dataset.i;day.sets[i]=Object.assign(day.sets[i]||{},{done:el.checked,doneAt:el.checked?new Date().toISOString():''});el.closest('.ex').classList.toggle('done',el.checked);logEv('exercise',`${(wk().items[i]||['?'])[0]}: ${el.checked?'done':'unticked'}`);save()}
  if(el.dataset.log!==undefined){const i=el.dataset.log;day.sets[i]=Object.assign(day.sets[i]||{},{log:el.value.trim()});logEv('exercise_log',`${(wk().items[i]||['?'])[0]}: ${el.value.trim()}`);save();toast('Saved')}
  const card=el.closest&&el.closest('.meal');
  if(card&&(el.dataset.act==='k'||el.dataset.act==='p')){const r=day.meals[card.dataset.k];if(el.dataset.act==='k')r.kcal=+el.value||0;else r.protein=+el.value||0;r.verdict=r.verdict||'Entered by hand';r.updatedAt=new Date().toISOString();r.status='done';r.statusMsg='✓ Saved your numbers at '+nowT();logEv('meal_manual',`${card.dataset.k}: ${r.kcal} kcal, ${r.protein} g P (entered by hand)`);save()}
});
function route(){const v=(location.hash||'#today').slice(1);const ok=['today','workout','plan','history'].includes(v)?v:'today';
  $$('section.view').forEach(s=>s.classList.toggle('on',s.id==='v-'+ok));$$('nav.tabs a').forEach(a=>a.classList.toggle('on',a.dataset.v===ok));
  if(ok==='plan')renderPlan();if(ok==='history')history();window.scrollTo(0,0)}
addEventListener('hashchange',route);
$('#histBody').addEventListener('click',e=>{const tr=e.target.closest('tr[data-d]');if(!tr)return;date=tr.dataset.d;location.hash='#today';loadDay()});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){render();if(dirty)pushDay()}else if(dirty){pushDay()}});
setInterval(render,5*60*1000);

route();render();
function downloadIcs(){
  const pad=n=>String(n).padStart(2,'0'),d=new Date(),ds=d.getFullYear()+pad(d.getMonth()+1)+pad(d.getDate());
  const wt=['0900','1030','1200','1330','1500','1630','1800','1930','2100'],per=Math.round(plan.targets.water/wt.length/50)*50;
  const ev=[...wt.map((h,i)=>[`💧 Drink ${per} ml water (${((i+1)*per/1000).toFixed(1)} L by now) — tap +250 in the app`,h+'00']),['Steps check — Fitbit screenshot in the app','200000'],['Send trainer collage','233000'],...plan.meals.map(m=>[m.label+' — photo before eating',m.time.replace(':','')+'00'])];
  const body=ev.map((e,i)=>`BEGIN:VEVENT\r\nUID:fitlog-${i}-${ds}@fitness-log\r\nDTSTAMP:${ds}T000000Z\r\nDTSTART;TZID=Asia/Kolkata:${ds}T${e[1]}\r\nDURATION:PT5M\r\nRRULE:FREQ=DAILY\r\nSUMMARY:${e[0]}\r\nTRANSP:TRANSPARENT\r\nBEGIN:VALARM\r\nACTION:DISPLAY\r\nDESCRIPTION:${e[0]}\r\nTRIGGER:PT0M\r\nEND:VALARM\r\nEND:VEVENT`).join('\r\n');
  const ics=`BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Fitness log//EN\r\n${body}\r\nEND:VCALENDAR\r\n`;
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([ics],{type:'text/calendar'}));a.download='fitness-reminders.ics';document.body.appendChild(a);a.click();a.remove();
}
if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>r.update()).catch(()=>{}));
const APPV='v12';{const s=$('#sync');if(s)s.title=APPV;const f=document.createElement('p');f.className='mut small';f.style.cssText='text-align:center;margin:24px 0 8px';f.textContent='App version '+APPV;document.querySelector('main').appendChild(f)}
if(navigator.serviceWorker)navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!window.__rl){window.__rl=1;location.reload()}});
(async()=>{await loadPlan();await loadDay();renderPlan();if(!cfg.key)$('#sync').textContent='Set your AI key in the Plan tab';})();
}
