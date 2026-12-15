{
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DN=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const DEFAULT={
 targets:{kcal:2100,protein:120,carbs:300,fat:50,water:3500,steps:8000,cardio:40},
 vegDays:[2],vegRule:'Strictly vegetarian: no chicken, fish, prawns or eggs.',
 client:'Male, 31, 165 cm, 65 kg, ~30% body fat (coach estimate). Goal: lose fat, keep muscle.',
 meals:[
  {key:'bf',label:'Breakfast',time:'09:00',kcal:675,protein:35,plan:'Oats 70 g + skim milk 250 ml + whey 1 scoop + pumpkin/chia seeds 15 g + pomegranate 70 g + blueberries 50 g. (Alt: 3 slices whole-wheat bread + 5 egg whites + 1 egg + almonds 10 g + seeds 15 g + pomegranate 50 g + apple 150 g.)',veg:'Oats 70 g + skim milk 250 ml + whey 1 scoop + pumpkin/chia seeds 15 g + pomegranate 70 g + blueberries 50 g. No eggs today.'},
  {key:'lunch',label:'Lunch',time:'13:30',kcal:650,protein:35,plan:'White rice 200 g cooked (or quinoa 200 g / chapati 120 g) + chicken breast 130 g raw + vegetables 200 g + curd 120 g + olive oil 15 ml.',veg:'Rice 200 g cooked + high-protein paneer 100 g or soya chunks 35 g dry + vegetables 200 g + curd 120 g (or Greek yogurt) + oil 15 ml.'},
  {key:'pre',label:'Pre-workout',time:'17:30',kcal:300,protein:11,plan:'Watermelon 150 g + EITHER whole-wheat bread 2 slices OR sweet potato 200 g, + peanut butter 16 g. Pick one carb, not both.',veg:''},
  {key:'dinner',label:'Dinner',time:'21:00',kcal:585,protein:35,plan:'White rice 200 g cooked (or chapati 120 g) + chicken breast 120 g raw + vegetables 200 g + olive oil 15 ml.',veg:'Rice 200 g cooked or chapati 120 g + paneer 100 g or soya chunks 35 g dry + vegetables 200 g + oil 15 ml.'}
 ],
 cardioNote:'After every training session: 40 min treadmill, incline 6, 6.0 km/h.',
 workouts:{
  '1':{name:'Leg day',items:[['Stretches / mobility','Before squats'],['Leg extensions','4 × 12–15'],['Squats','4 × 12'],['Hip thrust','3 × 12'],['RDL','3 × 12'],['Hamstring curls','3 × 12'],['Calf raises','4 × 15']]},
  '2':{name:'Pull',items:[['T-bar rowing','4 × 12'],['Lat pulldowns','4 × 12 · wide grip'],['Pullover','3 × 12'],['Shrugs','3 × 15'],['Reverse pec deck flys','3 × 15'],['EZ-bar curls','3 × 12']]},
  '3':{name:'Push',items:[['Incline chest press','4 × 12–15 · Smith'],['Cable crossover','4 × 12–15 · low to high'],['Flat dumbbell press','3 × 8–12'],['Side laterals','3 × 15'],['Tricep pushdowns','3 × 12'],['Dumbbell skull crusher','3 × 12']]},
  '4':{name:'Upper',items:[['Lateral raises','3 × 15'],['Cable crossover','3 × 12'],['Single-arm lat pulldown','3 × 12'],['Seated rowing','3 × 12'],['Tricep pushdowns + DB bicep curls','Superset · 3 × 12']]},
  '5':{name:'Lower',items:[['Leg curls','3 × 12'],['Squats','4 × 12 / failure'],['Leg extensions','3 × 15'],['Walking lunges','3 × 12'],['Adduction','3 × 12'],['Calf raises','3 × 15']]},
  '6':{name:'Active rest',items:[['Treadmill walk (elliptical OK)','1 hour'],['Cable crunches','3 × 20'],['Wood choppers','3 × 20'],['Leg raises','3 × 15']]},
  '0':{name:'Rest',items:[]}
 },
 updated:''
};
let plan=structuredClone(DEFAULT), date=ymd(new Date()), day=blank(), loaded=true, pending=null;
const LS={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){toast('Phone storage is full — delete old photos or back up');return false}}};
let chgFiles=[];
let cfg=LS.get('fit-cfg',{prov:'gemini',model:'',key:''});
const local={}; // asset id -> object URL / blob
function ymd(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function dt(s){const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)}
function blank(){return {date,meals:{},water:0,steps:0,cardio:0,photos:{},sets:{},review:''}}
function isVeg(d=date){return plan.vegDays.includes(dt(d).getDay())}
function toast(t){const e=$('#toast');e.textContent=t;e.style.display='block';clearTimeout(e._t);e._t=setTimeout(()=>e.style.display='none',3200)}
function totals(){let k=0,p=0,c=0,f=0;for(const m of Object.values(day.meals)){k+=+m.kcal||0;p+=+m.protein||0;c+=+m.carbs||0;f+=+m.fat||0}return{k,p,c,f}}
function wk(){return plan.workouts[String(dt(date).getDay())]||{name:'Rest',items:[]}}
function isTraining(){const w=wk();return w.items.length&&!/rest/i.test(w.name)}

/* ---------- storage (on this phone) ---------- */
function save(){LS.set('fit-day-'+date,Object.assign({},day,{date,ts:Date.now()}));$('#sync').textContent='Saved on this phone';render()}
async function loadDay(){day=Object.assign(blank(),LS.get('fit-day-'+date,{}));render();for(const id of allPhotoIds())await warm(id);render()}
async function loadPlan(){const p=LS.get('fit-plan',null);if(p&&p.meals&&p.workouts)plan=Object.assign(structuredClone(DEFAULT),p)}
function allPhotoIds(){return [...Object.values(day.meals).map(m=>m.photo),...Object.values(day.photos)].filter(Boolean)}
/* photos in IndexedDB */
const idb=new Promise((res,rej)=>{const r=indexedDB.open('fitlog',1);r.onupgradeneeded=()=>r.result.createObjectStore('photos');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
async function idbPut(id,blob){const rec={type:blob.type||'image/jpeg',buf:await blob.arrayBuffer()};const d=await idb;return new Promise((res,rej)=>{const t=d.transaction('photos','readwrite');t.objectStore('photos').put(rec,id);t.oncomplete=res;t.onerror=()=>rej(t.error)})}
async function idbGet(id){const d=await idb;return new Promise((res,rej)=>{const q=d.transaction('photos').objectStore('photos').get(id);q.onsuccess=()=>{const v=q.result;res(!v?null:(v.buf?new Blob([v.buf],{type:v.type}):v))};q.onerror=()=>rej(q.error)})}
async function warm(id){if(local[id])return;try{const b=await idbGet(id);if(b)local[id]={blob:b,url:URL.createObjectURL(b)}}catch(e){}}
/* ---------- images ---------- */
function pick(){return new Promise(res=>{const f=$('#file');f.value='';f.onchange=()=>res(f.files[0]||null);f.click()})}
async function shrink(file,max=1280){
  const url=URL.createObjectURL(file);const img=new Image();img.src=url;await img.decode();
  const s=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));const c=document.createElement('canvas');
  c.width=Math.round(img.naturalWidth*s);c.height=Math.round(img.naturalHeight*s);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);
  return await new Promise(r=>c.toBlob(r,'image/jpeg',.82));
}
async function store(blob){const id='p-'+date+'-'+Date.now();local[id]={blob,url:URL.createObjectURL(blob)};try{await idbPut(id,blob)}catch(e){toast('Could not store photo on phone')}return id}
function src(id){return id&&local[id]?local[id].url:''}
async function blobOf(id){await warm(id);if(!local[id])throw new Error('Photo not found on this phone');return local[id].blob}

/* ---------- Claude ---------- */
function json(t){const a=t.indexOf('{'),b=t.lastIndexOf('}');if(a<0||b<a)throw new Error('No answer');return JSON.parse(t.slice(a,b+1))}
const b64=async b=>{const u=new Uint8Array(await b.arrayBuffer());let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)};
async function fresh(b){if(b.type==='application/pdf')return b;try{return await shrink(b,1280)}catch(e){return b}}
async function post(url,opts){let last;for(let i=0;i<3;i++){try{return await fetch(url,opts)}catch(e){last=e;await new Promise(r=>setTimeout(r,1500*(i+1)))}}throw new Error("Couldn't reach the AI service after 3 tries. Check your internet, and turn off any VPN or ad-blocker, then tap Re-check.")}
async function ask(prompt,images=[]){
  if(!cfg.key)throw new Error('Add your AI key in the Plan tab first');
  images=await Promise.all(images.map(fresh));
  const imgs=await Promise.all(images.map(async b=>({d:await b64(b),t:b.type==='application/pdf'?'application/pdf':(b.type&&b.type.startsWith('image/')?b.type:'image/jpeg')})));
  if(cfg.prov==='anthropic'){
    const r=await post('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'content-type':'application/json','x-api-key':cfg.key,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},
      body:JSON.stringify({model:cfg.model||'claude-haiku-5-5',max_tokens:8000,messages:[{role:'user',content:[...imgs.map(x=>x.t==='application/pdf'?{type:'document',source:{type:'base64',media_type:'application/pdf',data:x.d}}:{type:'image',source:{type:'base64',media_type:x.t,data:x.d}}),{type:'text',text:prompt}]}]})});
    const j=await r.json();if(!r.ok)throw new Error(j.error&&j.error.message||('HTTP '+r.status));return (j.content||[]).map(c=>c.text||'').join('');
  }
  const model=cfg.model||'gemini-flash-latest';
  const r=await post('https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(model)+':generateContent',{method:'POST',headers:{'content-type':'application/json','x-goog-api-key':cfg.key},
    body:JSON.stringify({contents:[{parts:[...imgs.map(x=>({inline_data:{mime_type:x.t,data:x.d}})),{text:prompt}]}]})});
  const j=await r.json();if(!r.ok)throw new Error(j.error&&j.error.message||('HTTP '+r.status));
  return ((j.candidates||[])[0]?.content?.parts||[]).map(p=>p.text||'').join('');
}
async function estimate(m){
  const rec=day.meals[m.key];if(!rec||!rec.photo)return;
  rec.busy=true;render();
  const veg=isVeg();const target=veg&&m.veg?m.veg:m.plan;
  const prompt=`You are a strict, precise sports-nutrition coach checking a client's meal photo against their plan.
Client: ${plan.client}
Daily plan: ~${plan.targets.kcal} kcal, protein ${plan.targets.protein} g.
Day: ${DN[dt(date).getDay()]}${veg?' — '+plan.vegRule:''}
Meal: ${m.label}. Planned: ${target} Target ≈ ${m.kcal} kcal, ${m.protein} g protein.
Client's note: ${rec.note?JSON.stringify(rec.note):'none'}
Identify each food, estimate grams from plate size (Indian steel thali ≈ 28 cm, katori ≈ 150 ml) and visible oil/ghee, and calculate calories and macros. Trust the client's note over the photo where they conflict. If the photo is not food, say so.
Be blunt. Flag anything off-plan: wrong portion, extra items, missing protein, both carb options eaten, non-veg on a veg day, too much oil.
Reply with ONLY this JSON:
{"items":[{"name":"","grams":0,"kcal":0,"protein":0}],"kcal":0,"protein":0,"carbs":0,"fat":0,"confidence":"low|medium|high","onPlan":true,"verdict":"one short blunt sentence","fix":"one specific correction for this meal or the rest of today"}`;
  try{const b=await blobOf(rec.photo);const j=json(await ask(prompt,[b]));
    Object.assign(rec,{kcal:Math.round(+j.kcal||0),protein:Math.round(+j.protein||0),carbs:Math.round(+j.carbs||0),fat:Math.round(+j.fat||0),items:(j.items||[]).slice(0,12).map(i=>({name:String(i.name||''),grams:Math.round(+i.grams||0)})),onPlan:!!j.onPlan,verdict:String(j.verdict||''),fix:String(j.fix||''),conf:String(j.confidence||'')});
  }catch(e){toast('Estimate failed: '+(e.message||e))}
  delete rec.busy;save();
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
  }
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
  $('#bars').innerHTML=bar('Calories',T.k,t.kcal,'kcal',1)+bar('Protein',T.p,t.protein,'g')+bar('Water',day.water,t.water,'ml')+bar('Steps',day.steps,t.steps,'')+bar('Cardio',day.cardio,t.cardio,'min');
  $('#coach').innerHTML=coach().map(x=>`<li>${esc(x)}</li>`).join('');
  $('#meals').innerHTML=plan.meals.map(m=>{const r=day.meals[m.key]||{},p=veg&&m.veg?m.veg:m.plan;
    return`<div class="card meal" data-k="${esc(m.key)}"><button class="ph" data-act="photo" aria-label="Add ${esc(m.label)} photo">${r.photo&&src(r.photo)?`<img src="${esc(src(r.photo))}" alt="">`:'Tap to add photo'}</button>
    <div><h3><span>${esc(m.label)}</span><span class="mut small">${esc(m.time)} · ~${m.kcal} kcal</span></h3><div class="plan">${esc(p)}</div>
    ${r.busy?'<div class="vd">Checking your plate…</div>':''}
    ${r.kcal?`<div class="est"><span><b>${r.kcal}</b> kcal</span><span><b>${r.protein}</b> g P</span><span>${r.carbs} g C</span><span>${r.fat} g F</span>${r.conf?`<span class="mut small">${esc(r.conf)} confidence</span>`:''}</div>
      ${r.items&&r.items.length?`<div class="mut small">${esc(r.items.map(i=>i.name+(i.grams?' '+i.grams+' g':'')).join(' · '))}</div>`:''}
      <div class="vd ${r.onPlan?'good':'bad'}">${esc(r.verdict)}</div>${r.fix?`<div class="fix">${esc(r.fix)}</div>`:''}`:''}
    ${r.photo?`<div class="row" style="margin-top:8px"><input data-act="note" value="${esc(r.note||'')}" placeholder="Correct it: e.g. paneer 120 g, 1 tsp oil"><button data-act="est">${r.kcal?'Re-check':'Estimate'}</button></div>
      <details class="small" style="margin-top:6px"><summary class="mut">Enter numbers yourself</summary><div class="row" style="margin-top:6px"><input data-act="k" type="number" inputmode="numeric" value="${r.kcal||''}" placeholder="kcal"><input data-act="p" type="number" inputmode="numeric" value="${r.protein||''}" placeholder="protein g"></div></details>`:''}
    </div></div>`}).join('');
  $('#waterBig').textContent=(day.water/1000).toFixed(2)+' L';$('#waterT').textContent=`Target ${(t.water/1000).toFixed(1)} L`;
  $('#stepsBig').textContent=day.steps.toLocaleString();$('#stepsT').textContent=`Target ${t.steps.toLocaleString()}`;
  $('#cardioBig').textContent=day.cardio+' min';$('#cardioT').textContent=plan.cardioNote;
  for(const k of['steps','treadmill']){const i=$('#img-'+k),id=day.photos[k];if(id&&src(id)){i.src=src(id);i.hidden=false}else i.hidden=true}
  if(document.activeElement!==$('#stepsIn'))$('#stepsIn').value=day.steps||'';
  if(document.activeElement!==$('#cardioIn'))$('#cardioIn').value=day.cardio||'';
  $('#review').textContent=day.review||'';
  // workout
  $('#wTitle').textContent=`${DN[d.getDay()]} — ${w.name}`;
  $('#wNote').textContent=w.items.length?(isTraining()?plan.cardioNote:''):'Full rest day. Still hit your steps and water.';
  if(!$('#exList').contains(document.activeElement))$('#exList').innerHTML=w.items.map((x,i)=>{const s=day.sets[i]||{};return`<div class="ex${s.done?' done':''}"><input type="checkbox" data-i="${i}" ${s.done?'checked':''} aria-label="Done: ${esc(x[0])}"><div><div class="n">${esc(x[0])}</div><div class="mut small">${esc(x[1])}</div><input type="text" data-log="${i}" value="${esc(s.log||'')}" placeholder="Weight × reps, e.g. 40 kg × 12, 12, 10"></div></div>`}).join('');
}
function renderPlan(){
  const t=plan.targets,L={kcal:'Calories (kcal)',protein:'Protein (g)',carbs:'Carbs (g)',fat:'Fat (g)',water:'Water (ml)',steps:'Steps',cardio:'Cardio (min)'};
  $('#targets').innerHTML=Object.keys(L).map(k=>`<div><label for="t-${k}">${L[k]}</label><input id="t-${k}" type="number" inputmode="numeric" value="${t[k]}"></div>`).join('');
  $('#planMeals').innerHTML=plan.meals.map((m,i)=>`<div class="card pl"><h3>${esc(m.label)} · ${esc(m.time)} · ~${m.kcal} kcal · ${m.protein} g P</h3><textarea data-pm="${i}" aria-label="${esc(m.label)} plan">${esc(m.plan)}</textarea>${m.veg?`<div class="mut small" style="margin:8px 0 4px">Vegetarian-day version</div><textarea data-pv="${i}" aria-label="${esc(m.label)} veg plan">${esc(m.veg)}</textarea>`:''}</div>`).join('');
  $('#planStamp').textContent=plan.updated?'Plan last changed '+plan.updated:'';
  $('#s-prov').value=cfg.prov||'gemini';$('#s-model').value=cfg.model||'';$('#s-key').value=cfg.key||'';
}
async function savePlanDoc(){plan.updated=new Date().toLocaleString('en-IN');if(LS.set('fit-plan',plan))toast('Plan saved');renderPlan();render()}

/* ---------- history ---------- */
async function history(){
  const body=$('#histBody');
  try{const rows=Object.keys(localStorage).filter(k=>k.startsWith('fit-day-')).map(k=>LS.get(k,null)).filter(x=>x&&x.date).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,14);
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
  const stats=[['Calories',`${T.k} / ${t.kcal}`],['Protein',`${T.p} / ${t.protein} g`],['Water',`${(day.water/1000).toFixed(1)} / ${(t.water/1000).toFixed(1)} L`],['Steps',`${day.steps.toLocaleString()}`],['Cardio',`${day.cardio} min`],['Workout',wk().items.length?`${Object.values(day.sets).filter(s=>s&&s.done).length}/${wk().items.length} done`:'Rest']];
  stats.forEach((s,i)=>{const sx=40+(i%3)*340,sy=fy+62+Math.floor(i/3)*78;x.font='500 22px Archivo, sans-serif';x.fillStyle='#b9d3d0';x.fillText(s[0],sx,sy-26);x.font='800 32px Archivo, sans-serif';x.fillStyle='#fff';x.fillText(s[1],sx,sy+8)});
  const blob=await new Promise(r=>cv.toBlob(r,'image/jpeg',.9));pending=blob;
  const img=$('#collageImg');img.src=URL.createObjectURL(blob);img.hidden=false;$('#collageActs').hidden=false;
  day.collage=true;save();img.scrollIntoView({behavior:'smooth',block:'center'});
}

/* ---------- events ---------- */
document.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;
  const card=b.closest('.meal');
  if(card){const m=plan.meals.find(x=>x.key===card.dataset.k);const a=b.dataset.act;
    if(a==='photo'){const f=await pick();if(!f)return;b.textContent='Uploading…';const bl=await shrink(f);const id=await store(bl);day.meals[m.key]=Object.assign(day.meals[m.key]||{},{photo:id,at:new Date().toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'})});save();estimate(m)}
    if(a==='est'){const r=day.meals[m.key];r.note=card.querySelector('[data-act=note]').value.trim();estimate(m)}
    return}
  if(b.dataset.w){day.water=Math.max(0,day.water+ +b.dataset.w);save();return}
  if(b.dataset.up){const f=await pick();if(!f)return;const id=await store(await shrink(f));day.photos[b.dataset.up]=id;save();return}
  if(b.id==='prev'||b.id==='next'){const d=dt(date);d.setDate(d.getDate()+(b.id==='prev'?-1:1));date=ymd(d);$('#collageImg').hidden=true;$('#collageActs').hidden=true;loadDay();return}
  if(b.id==='todayBtn'){date=ymd(new Date());loadDay();return}
  if(b.id==='mkCollage'){b.disabled=true;try{await collage()}finally{b.disabled=false}return}
  if(b.id==='saveCollage'){if(!pending)return;const a=document.createElement('a');a.href=URL.createObjectURL(pending);a.download=`checkin-${date}.jpg`;document.body.appendChild(a);a.click();a.remove();return}
  if(b.id==='shareCollage'){if(!pending)return;const f=new File([pending],`checkin-${date}.jpg`,{type:'image/jpeg'});
    if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:'Daily check-in '+date})}catch(err){}}else toast('Sharing not supported here — press and hold the image to save it');return}
  if(b.id==='saveKey'){cfg={prov:$('#s-prov').value,model:$('#s-model').value.trim(),key:$('#s-key').value.trim()};LS.set('fit-cfg',cfg);$('#keyOut').textContent='Saved.';return}
  if(b.id==='testKey'){cfg={prov:$('#s-prov').value,model:$('#s-model').value.trim(),key:$('#s-key').value.trim()};LS.set('fit-cfg',cfg);$('#keyOut').textContent='Testing…';
    try{const t=await ask('Reply with exactly: OK');$('#keyOut').textContent=/ok/i.test(t)?'Working. Photo estimates are on.':'Got a reply, but an odd one: '+t.slice(0,80)}catch(err){$('#keyOut').textContent='Not working: '+(err.message||err)}return}
  if(b.id==='exportBtn'){const data={plan:LS.get('fit-plan',null),days:Object.keys(localStorage).filter(k=>k.startsWith('fit-day-')).map(k=>LS.get(k,null))};const t=JSON.stringify(data);$('#backupBox').value=t;
    try{await navigator.clipboard.writeText(t);toast('Backup copied — paste it in your notes or email it to yourself')}catch(err){toast('Backup is in the box — select and copy it')}return}
  if(b.id==='importBtn'){try{const d=JSON.parse($('#backupBox').value);if(d.plan)LS.set('fit-plan',d.plan);let n=0;for(const x of d.days||[])if(x&&x.date){LS.set('fit-day-'+x.date,x);n++}await loadPlan();await loadDay();renderPlan();toast('Restored '+n+' days')}catch(err){toast('That backup text is not valid')}return}
  if(b.id==='icsBtn'){downloadIcs();return}
  if(b.id==='reviewBtn'){b.disabled=true;$('#review').textContent='Reviewing your day…';
    const sum={day:DN[dt(date).getDay()],veg:isVeg(),workout:wk().name,exercisesDone:Object.values(day.sets).filter(s=>s&&s.done).length,exercisesPlanned:wk().items.length,logs:wk().items.map((x,i)=>x[0]+': '+((day.sets[i]||{}).log||'-')),meals:plan.meals.map(m=>{const r=day.meals[m.key]||{};return{meal:m.label,target:m.kcal+' kcal/'+m.protein+' g P',logged:!!r.photo,kcal:r.kcal||0,protein:r.protein||0,items:(r.items||[]).map(i=>i.name).join(', '),verdict:r.verdict||''}}),water_ml:day.water,steps:day.steps,cardio_min:day.cardio,targets:plan.targets};
    try{const t=await ask(`You are a strict fitness coach doing the end-of-day review for your client. Client: ${plan.client}\nToday's data: ${JSON.stringify(sum)}\nWrite 4–6 short lines, plain text, no markdown: a one-line score out of 10, what they missed (with numbers), and exactly what to do differently tomorrow. Be direct, no praise unless earned.`);day.review=t.trim();save()}catch(err){$('#review').textContent='Review failed: '+(err.message||err)}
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
  if(b.id==='chgApply'){plan=Object.assign(structuredClone(DEFAULT),b._new);for(const k in plan.workouts)plan.workouts[k].items=(plan.workouts[k].items||[]).map(x=>Array.isArray(x)?x:[String(x.name||x),String(x.sets||'')]);await savePlanDoc();$('#chgActs').hidden=true;$('#chgOut').textContent='New plan saved. Today, Workout and the coach now use it.';$('#chg').value='';chgFiles=[];$('#chgFiles').textContent='';return}
  if(b.id==='chgCancel'){$('#chgActs').hidden=true;$('#chgOut').textContent='';return}
});
document.addEventListener('change',e=>{
  const el=e.target;
  if(el.id==='stepsIn'){day.steps=Math.max(0,parseInt(el.value)||0);save()}
  if(el.id==='cardioIn'){day.cardio=Math.max(0,parseInt(el.value)||0);save()}
  if(el.dataset.i!==undefined){const i=el.dataset.i;day.sets[i]=Object.assign(day.sets[i]||{},{done:el.checked});el.closest('.ex').classList.toggle('done',el.checked);save()}
  if(el.dataset.log!==undefined){const i=el.dataset.log;day.sets[i]=Object.assign(day.sets[i]||{},{log:el.value.trim()});save()}
  const card=el.closest&&el.closest('.meal');
  if(card&&(el.dataset.act==='k'||el.dataset.act==='p')){const r=day.meals[card.dataset.k];if(el.dataset.act==='k')r.kcal=+el.value||0;else r.protein=+el.value||0;r.verdict=r.verdict||'Entered by hand';save()}
});
function route(){const v=(location.hash||'#today').slice(1);const ok=['today','workout','plan','history'].includes(v)?v:'today';
  $$('section.view').forEach(s=>s.classList.toggle('on',s.id==='v-'+ok));$$('nav.tabs a').forEach(a=>a.classList.toggle('on',a.dataset.v===ok));
  if(ok==='plan')renderPlan();if(ok==='history')history();window.scrollTo(0,0)}
addEventListener('hashchange',route);
$('#histBody').addEventListener('click',e=>{const tr=e.target.closest('tr[data-d]');if(!tr)return;date=tr.dataset.d;location.hash='#today';loadDay()});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){render()}});
setInterval(render,5*60*1000);

route();render();
function downloadIcs(){
  const pad=n=>String(n).padStart(2,'0'),d=new Date(),ds=d.getFullYear()+pad(d.getMonth()+1)+pad(d.getDate());
  const ev=[['Water + steps check','110000'],['Water + steps check','150000'],['Water + steps check','190000'],['Send trainer collage','233000'],...plan.meals.map(m=>[m.label+' — photo before eating',m.time.replace(':','')+'00'])];
  const body=ev.map((e,i)=>`BEGIN:VEVENT\r\nUID:fitlog-${i}-${ds}@fitness-log\r\nDTSTAMP:${ds}T000000Z\r\nDTSTART;TZID=Asia/Kolkata:${ds}T${e[1]}\r\nDURATION:PT5M\r\nRRULE:FREQ=DAILY\r\nSUMMARY:${e[0]}\r\nTRANSP:TRANSPARENT\r\nBEGIN:VALARM\r\nACTION:DISPLAY\r\nDESCRIPTION:${e[0]}\r\nTRIGGER:PT0M\r\nEND:VALARM\r\nEND:VEVENT`).join('\r\n');
  const ics=`BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Fitness log//EN\r\n${body}\r\nEND:VCALENDAR\r\n`;
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([ics],{type:'text/calendar'}));a.download='fitness-reminders.ics';document.body.appendChild(a);a.click();a.remove();
}
if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
(async()=>{await loadPlan();await loadDay();renderPlan();if(!cfg.key)$('#sync').textContent='Set your AI key in the Plan tab';})();
}
