/* ============ Storage ============ */
const KEY='bulletlog_v1';
const DEFAULT_REMINDERS=[
  {id:'r1',type:'Engine oil',everyKm:3000,everyMonths:6},
  {id:'r2',type:'General service',everyKm:3000,everyMonths:6},
  {id:'r3',type:'Air filter',everyKm:6000,everyMonths:12},
  {id:'r4',type:'Spark plug',everyKm:10000,everyMonths:0},
  {id:'r5',type:'Tire - Rear',everyKm:15000,everyMonths:0},
  {id:'r6',type:'Tire - Front',everyKm:20000,everyMonths:0},
  {id:'r7',type:'Brake check',everyKm:5000,everyMonths:6},
  {id:'r8',type:'Chain / drive',everyKm:8000,everyMonths:0}
];
const SERVICE_TYPES=['Engine oil','General service','Air filter','Spark plug','Tire - Rear','Tire - Front','Brake check','Chain / drive','Battery','Clutch','Electrical','Other'];
const DEFAULT_SETTINGS={bikeName:'Classic 350',tankL:13,reserveL:2.5,petrolPrice:105,currency:'₹',odoDigits:5,theme:'classic',homeLayout:'cluster'};
function load(){
  try{const d=JSON.parse(localStorage.getItem(KEY));if(d)return migrate(d);}catch(e){}
  return {settings:{...DEFAULT_SETTINGS},
    fuel:[],trips:[],service:[],docs:[],reminders:JSON.parse(JSON.stringify(DEFAULT_REMINDERS))};
}
/* Normalise stored / restored data: fill missing settings, coerce numbers, keep only
   YYYY-MM-DD dates, and make sure ids are safe to embed in onclick handlers. */
const NUM_FIELDS={fuel:['odo','litres','pricePerL'],trips:['startOdo','endOdo','fuelCost','food','toll','stay','misc'],
  service:['odo','cost','newOdo'],docs:[],reminders:['everyKm','everyMonths']};
const DATE_FIELDS={fuel:['date'],trips:['startDate','endDate'],service:['date'],docs:['expiry'],reminders:[]};
function migrate(d){
  const st=d.settings&&typeof d.settings==='object'?d.settings:{};
  d.settings={...DEFAULT_SETTINGS,...st};
  ['tankL','reserveL','petrolPrice','odoDigits'].forEach(k=>{d.settings[k]=+d.settings[k]||DEFAULT_SETTINGS[k];});
  ['bikeName','currency','theme','homeLayout'].forEach(k=>{d.settings[k]=String(d.settings[k]??DEFAULT_SETTINGS[k]);});
  d.reminders=Array.isArray(d.reminders)&&d.reminders.length?d.reminders:JSON.parse(JSON.stringify(DEFAULT_REMINDERS));
  Object.keys(NUM_FIELDS).forEach(coll=>{
    d[coll]=(Array.isArray(d[coll])?d[coll]:[]).filter(x=>x&&typeof x==='object');
    d[coll].forEach(x=>{
      if(!/^[\w-]+$/.test(String(x.id??'')))x.id=uid();
      NUM_FIELDS[coll].forEach(k=>{if(x[k]!=null)x[k]=+x[k]||0;});
      DATE_FIELDS[coll].forEach(k=>{if(x[k]!=null&&!/^\d{4}-\d{2}-\d{2}$/.test(x[k]))x[k]='';});
    });
  });
  return d;
}
function save(){S.updatedAt=new Date().toISOString();localStorage.setItem(KEY,JSON.stringify(S));}
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
let S=load(); // after the consts above — migrate() needs uid and the field maps

/* ============ Helpers ============ */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* SVG icon set (Lucide-style, stroke 2) */
const IC={
 fuel:'<line x1="3" y1="22" x2="15" y2="22"/><line x1="4" y1="9" x2="14" y2="9"/><path d="M14 22V4a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v18"/><path d="M14 13h2a2 2 0 0 1 2 2v2a2 2 0 0 0 2 2h0a2 2 0 0 0 2-2V9.83a2 2 0 0 0-.59-1.42L18 5"/>',
 map:'<polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/>',
 wrench:'<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
 alert:'<path d="m21.73 18-8-14a2 2 0 0 0-3.46 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
 plus:'<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
 chart:'<line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/>',
 download:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
 file:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>',
 gauge:'<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
 back:'<polyline points="15 18 9 12 15 6"/>',
 chevron:'<polyline points="9 18 15 12 9 6"/>',
 bell:'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
 palette:'<circle cx="13.5" cy="6.5" r="1.5"/><circle cx="17.5" cy="10.5" r="1.5"/><circle cx="8.5" cy="7.5" r="1.5"/><circle cx="6.5" cy="12.5" r="1.5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.93 0 1.65-.75 1.65-1.69 0-.44-.18-.84-.44-1.13-.29-.29-.44-.65-.44-1.13a1.64 1.64 0 0 1 1.67-1.67h2c3.05 0 5.56-2.5 5.56-5.55C21.97 6.01 17.46 2 12 2z"/>',
 sliders:'<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',
 database:'<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/><path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3"/>'
};
const ic=(n,s=20)=>`<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;
const cur=()=>esc(S.settings.currency||'₹');
const money=n=>cur()+Number(n||0).toLocaleString('en-IN',{maximumFractionDigits:0});
const money2=n=>cur()+Number(n||0).toLocaleString('en-IN',{maximumFractionDigits:2});
// YYYY-MM-DD strings are parsed as LOCAL dates (new Date('2026-10-02') would be UTC midnight)
const dT=s=>{const p=String(s).split('-');return p.length===3?new Date(+p[0],+p[1]-1,+p[2]).getTime():new Date(s).getTime();};
const fmtD=d=>d?new Date(dT(d)).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}):'—';
const pad2=n=>String(n).padStart(2,'0');
const today=()=>{const d=new Date();return d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate());};
// whole calendar days from today to a YYYY-MM-DD date (0 = today, negative = past)
const daysUntil=s=>{const n=new Date();return Math.round((dT(s)-new Date(n.getFullYear(),n.getMonth(),n.getDate()).getTime())/864e5);};
const plural=(n,w)=>n+' '+w+(n===1?'':'s');
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('show'),2200);}
function odoDiff(a,b){ // distance from odo a -> b handling rollover
  let d=b-a;
  if(d<0)d+=Math.pow(10,S.settings.odoDigits||5);
  return d;
}
/* ============ Odometer / cluster changes ============
   Records store readings exactly as shown on the bike ("raw"). When a new cluster is fitted
   that restarts from 0, a service record of METER_TYPE with meterReset=true marks it:
   odo = old meter's final reading, newOdo = new meter's starting reading.
   All maths (mileage, reminders, trips, stats) runs on continuous "true" km:
     true = raw + Σ (odo − newOdo) of every reset the reading comes after.
   A reading dated after a reset is on the new meter, before it on the old one; on the
   reset day itself, whichever starting point the reading is closer to. Because this is
   derived from dates, adding/editing/deleting a reset fixes all readings automatically. */
const METER_TYPE='Odometer / cluster change';
SERVICE_TYPES.push(METER_TYPE);
let _resets=null,_resetsKey=null,_resetsRef=null;
function meterResets(){
  const key=(S.updatedAt||'')+'|'+S.service.length;
  if(_resets&&_resetsRef===S.service&&_resetsKey===key)return _resets;
  _resetsRef=S.service;_resetsKey=key;
  _resets=S.service.filter(s=>s.type===METER_TYPE&&s.meterReset&&s.date&&s.odo>(s.newOdo||0))
    .map(s=>({date:s.date,odo:s.odo,newOdo:s.newOdo||0,id:s.id}))
    .sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);
  return _resets;
}
function trueOdo(raw,date){
  if(!raw)return raw||0;
  let off=0;
  for(const c of meterResets()){
    if(date>c.date||(date===c.date&&Math.abs(raw-c.newOdo)<Math.abs(raw-c.odo)))off+=c.odo-c.newOdo;
  }
  return raw+off;
}
// latest reading by date (highest on the same day) — survives rollover and meter changes
function latestReading(excludeId){
  let best=null;
  const consider=(date,raw,id)=>{
    if(!raw||(excludeId&&id===excludeId))return;
    const t=trueOdo(raw,date||'');
    if(!best||date>best.date||(date===best.date&&t>best.odo))best={date:date||'',odo:t,raw};
  };
  S.fuel.forEach(f=>consider(f.date,f.odo,f.id));
  S.trips.forEach(t=>{consider(t.startDate,t.startOdo,t.id);consider(t.endDate||t.startDate,t.endOdo,t.id);});
  S.service.forEach(s=>consider(s.date,s.odo,s.id));
  return best;
}
function currentOdo(){const b=latestReading();return b?b.odo:0;}        // continuous km (for maths)
function currentMeterOdo(){const b=latestReading();return b?b.raw:0;}   // what the bike's meter shows
/* Warn before saving a reading that drops below the last one without a logged meter change
   (that's what produced garbage mileage). A genuine 99,999 → 0 rollover is allowed. */
function checkOdoDrop(raw,date,ignoreId){
  if(!raw)return true;
  const last=latestReading(ignoreId);
  if(!last||last.date>date)return true; // back-dated entry — not comparable to "latest"
  const t=trueOdo(raw,date),M=Math.pow(10,S.settings.odoDigits||5);
  if(t>=last.odo-50)return true;
  if(last.raw>M*0.9&&raw<M*0.1)return true; // rollover
  return confirm(`This reading (${raw.toLocaleString('en-IN')} km) is lower than the last one (${last.raw.toLocaleString('en-IN')} km).\n\nIf you changed the odometer / instrument cluster, cancel and log an "${METER_TYPE}" in Service first.\n\nSave anyway?`);
}

/* ============ Themes ============ */
const THEMES=[
  {id:'classic',name:'Classic Dark',dots:['#0b0e12','#f5a623','#3ddc97']},
  {id:'cluster',name:'RE Cluster',dots:['#141416','#e9e9ee','#ff6a00']}
];
function applyTheme(name,init){
  if(!THEMES.some(t=>t.id===name))name='classic';
  S.settings.theme=name;
  try{
    const l=document.getElementById('themeCss');
    // sync the browser chrome color once the theme stylesheet has actually loaded
    const syncMeta=()=>{try{
      const m=document.querySelector('meta[name="theme-color"]');
      if(m)m.content=getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()||'#0b0e12';
    }catch(e){}};
    if(l){
      const href='themes/'+name+'.css';
      l.onload=syncMeta; // fires if the sheet is still loading (incl. the pre-paint swap in index.html)
      if(l.getAttribute('href')!==href)l.setAttribute('href',href);
      else syncMeta(); // already loaded → onload won't fire again; a stale read is corrected by onload
    }
  }catch(e){}
  if(!init){save();renderAll();toast('Theme: '+(THEMES.find(t=>t.id===name)||{}).name);}
}
const LAYOUTS=[
  {id:'cluster',name:'Instrument cluster',icon:'gauge'},
  {id:'cards',name:'Simple cards',icon:'chart'}
];
function setLayout(id){
  if(!LAYOUTS.some(l=>l.id===id))id='cluster';
  S.settings.homeLayout=id;save();renderAll();
  toast('Layout: '+(LAYOUTS.find(l=>l.id===id)||{}).name);
}
/* Virtual fuel estimate: at the last reserve marker the tank was at reserve level.
   Fuel above reserve now ≈ (litres added since that marker) − (km ridden since ÷ avg mileage). */
function fuelEstimate(){
  const f=fuelSorted();
  let anchor=null,added=0;
  for(const e of f){
    if(entryKind(e)==='reserve'&&e.odo){anchor=e;added=e.litres||0;}
    else if(anchor&&entryKind(e)==='fill'){added+=e.litres||0;}
  }
  if(!anchor||added<=0)return null;
  const avg=avgMileage();
  if(!avg)return null;
  const km=odoDiff(fOdo(anchor),currentOdo());
  const rem=added-km/avg;
  const cap=(S.settings.tankL||0)-(S.settings.reserveL||0); // usable litres above reserve
  return {fraction:Math.max(0,Math.min(1,rem/(cap>0?cap:added))),remainingL:Math.max(0,rem),km};
}

/* ============ Fuel model ============ */
/* Reserve-to-reserve mileage.
   Two kinds of entries:
   - "reserve" marker: the moment the bike hits reserve (odometer required; litres optional
     if you also filled right then). These are the anchors.
   - "fill": petrol added at any time (litres required; odometer optional). You may fill later
     in the day, or even after riding some km in reserve — it doesn't matter.
   The tank is at the same reserve level at every reserve marker, so fuel consumed between two
   markers = ALL fuel added between them (incl. litres logged on the first marker itself).
   mileage = distance between markers / that total.
   A marker with fresh=true starts a new chain: no segment is computed across a logging gap. */
function entryKind(e){return e.kind||(e.atReserve===false?'fill':'reserve');}
const fOdo=e=>trueOdo(e.odo,e.date); // fuel entry's continuous km
// chronological; same-day entries by odometer, entries without one (fills) last
function fuelSorted(){return [...S.fuel].sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:((a.odo?fOdo(a):1e15)-(b.odo?fOdo(b):1e15)));}
function fuelSegments(){
  const f=fuelSorted();
  const segs=[];
  let anchor=null,L=0,cost=0,fills=0;
  for(const e of f){
    if(entryKind(e)==='fill'){
      if(anchor){L+=e.litres||0;cost+=(e.litres||0)*(e.pricePerL||0);fills++;}
      continue;
    }
    if(anchor&&e.odo&&!e.fresh){
      const fromOdo=fOdo(anchor),dist=odoDiff(fromOdo,fOdo(e));
      if(dist>0&&L>0)segs.push({from:anchor,to:e,fromOdo,dist,litres:L,fills,kmpl:dist/L,costPerKm:cost/dist});
    }
    anchor=e;
    L=e.litres||0;cost=(e.litres||0)*(e.pricePerL||0);fills=0;
  }
  return segs;
}
/* Full-tank (tank-to-tank) test — the most accurate method, used occasionally.
   Fill to the brim (full:true fill), ride, fill to the brim again. Fuel consumed = every litre
   added after the first full fill up to and including the next one (partial top-ups in between
   count too). mileage = distance between the two full fills / that total.
   Each full fill closes the previous test and opens the next; fresh=true starts over. */
const isFull=e=>e.full&&entryKind(e)==='fill';
function fullTankTests(){
  const done=[];
  let anchor=null,L=0,cost=0;
  for(const e of fuelSorted()){
    if(isFull(e)&&e.odo){
      if(anchor&&!e.fresh){
        L+=e.litres||0;cost+=(e.litres||0)*(e.pricePerL||0);
        const dist=odoDiff(fOdo(anchor),fOdo(e));
        if(dist>0&&L>0)done.push({from:anchor,to:e,dist,litres:L,kmpl:dist/L,costPerKm:cost/dist});
      }
      anchor=e;L=0;cost=0;
      continue;
    }
    if(anchor){L+=e.litres||0;cost+=(e.litres||0)*(e.pricePerL||0);}
  }
  return {done,running:anchor};
}
const oddKmpl=k=>k>60||k<15; // implausible for a Bullet — usually a missed fill
function segSel(btn){[...btn.parentNode.children].forEach(b=>b.classList.toggle('active',b===btn));}
function avgMileage(n=5){
  const segs=fuelSegments().slice(-n);
  if(!segs.length)return null;
  const d=segs.reduce((a,s)=>a+s.dist,0),l=segs.reduce((a,s)=>a+s.litres,0);
  return d/l;
}

/* ============ Reminders engine ============ */
const docStatus=days=>days<0?'overdue':days<=30?'soon':'ok';
const docBadge=days=>days<0?'EXPIRED':days===0?'Expires today':plural(days,'day')+' left';
/* A rule counts from the last logged service of that type. If that service was never
   logged, it counts from the first odometer reading / date in the app (start of tracking). */
function reminderStatus(){
  const now=new Date(),odo=currentOdo(),out=[];
  const tl=odoTimeline(),first=tl.length?tl[0]:null; // first reading (continuous km)
  S.reminders.forEach(r=>{
    const done=S.service.filter(s=>s.type===r.type)
      .sort((a,b)=>a.date===b.date?trueOdo(b.odo,b.date)-trueOdo(a.odo,a.date):(a.date<b.date?1:-1))[0];
    const baseOdo=done?trueOdo(done.odo,done.date):first?first.odo:null;
    const baseTime=done&&done.date?dT(done.date):first?first.t:null;
    let kmLeft=null,daysLeft=null;
    if(r.everyKm>0&&baseOdo!=null&&odo){
      let ran=odoDiff(baseOdo,odo);
      if(ran>Math.pow(10,S.settings.odoDigits||5)/2)ran=0; // reading slightly out of order, not a rollover
      kmLeft=r.everyKm-ran;
    }
    if(r.everyMonths>0&&baseTime!=null){
      const due=new Date(baseTime);due.setMonth(due.getMonth()+r.everyMonths);
      daysLeft=Math.ceil((due-now)/864e5);
    }
    let st='ok';
    if((kmLeft!==null&&kmLeft<=0)||(daysLeft!==null&&daysLeft<=0))st='overdue';
    else if((kmLeft!==null&&kmLeft<=300)||(daysLeft!==null&&daysLeft<=14))st='soon';
    out.push({r,done,kmLeft,daysLeft,st});
  });
  S.docs.forEach(d=>{
    if(!d.expiry)return;
    const daysLeft=daysUntil(d.expiry);
    out.push({doc:d,daysLeft,st:docStatus(daysLeft)});
  });
  return out;
}

/* ============ Views ============ */
let CURRENT_TAB='home';
// pages opened from the More menu (nav keeps "More" highlighted while on them)
const SUBPAGES={service:'Service history',reminders:'Maintenance reminders',docs:'Documents',fulltank:'Full-tank mileage',
  appearance:'Appearance',settings:'Bike settings',backup:'Backup & data'};
function switchTab(tab){
  CURRENT_TAB=tab;
  const fab=document.getElementById('fab');
  if(fab)fab.style.display=tab==='home'?'grid':'none'; // quick fuel log lives on Home
  const navTab=SUBPAGES[tab]?'more':tab;
  document.querySelectorAll('nav button').forEach(b=>{
    const on=b.dataset.tab===navTab;
    b.classList.toggle('active',on);
    if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
  });
  document.querySelectorAll('main section').forEach(s=>s.classList.toggle('active',s.id==='view-'+tab));
  render(tab);
  window.scrollTo(0,0);
}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>switchTab(b.dataset.tab));
/* Sub-pages get a history entry so the phone's Back gesture returns to the menu
   instead of closing the app. */
let SUB_FROM='more'; // tab a sub-page was opened from (More menu, or Home via the telltales)
function openSub(tab){
  SUB_FROM=SUBPAGES[CURRENT_TAB]?SUB_FROM:CURRENT_TAB;
  history.pushState({sub:tab},'');switchTab(tab);
}
function backToMore(){if(history.state&&history.state.sub)history.back();else switchTab(SUB_FROM);}
window.addEventListener('popstate',()=>{
  if($('#sheetWrap').classList.contains('open'))closeSheet();
  if(SUBPAGES[CURRENT_TAB])switchTab(SUB_FROM);
});
const subHeader=tab=>`<button class="back-link" onclick="backToMore()">${ic('back',18)} ${SUB_FROM==='home'?'Home':'More'}</button><h2 class="page-title">${SUBPAGES[tab]}</h2>`;

const RENDERERS={home:renderHome,fuel:renderFuel,trips:renderTrips,stats:renderStats,more:renderMore,
  service:renderService,reminders:renderReminders,docs:renderDocs,fulltank:renderFullTank,appearance:renderAppearance,settings:renderSettings,backup:renderBackup};
function render(tab){
  $('#bikeName').textContent=S.settings.bikeName||'Bullet';
  const odo=currentMeterOdo(); // what the bike's meter shows
  $('#odoChip').textContent=odo?odo.toLocaleString('en-IN'):'—';
  (RENDERERS[tab]||renderHome)();
}
function renderAll(){render(CURRENT_TAB);} // always re-render the tab actually on screen

/* ============ Home (instrument cluster) ============ */
function gaugeSVG(val){
  const MAX=60,W=280,H=190,cx=140,cy=152,R=110;
  const ang=v=>(-210+240*Math.min(Math.max(v,0),MAX)/MAX)*Math.PI/180;
  const pt=(r,a)=>({x:cx+r*Math.cos(a),y:cy+r*Math.sin(a)});
  const arc=(r,a0,a1)=>{const p0=pt(r,a0),p1=pt(r,a1);const large=(a1-a0)>Math.PI?1:0;
    return `M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} A ${r} ${r} 0 ${large} 1 ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;};
  let ticks='';
  for(let v=0;v<=MAX;v+=5){
    const a=ang(v),major=v%10===0;
    const p0=pt(R-(major?14:8),a),p1=pt(R,a);
    ticks+=`<line x1="${p0.x.toFixed(1)}" y1="${p0.y.toFixed(1)}" x2="${p1.x.toFixed(1)}" y2="${p1.y.toFixed(1)}" style="stroke:var(--gauge-tick)" stroke-width="${major?2.5:1.5}" stroke-linecap="round"/>`;
    if(major){const pl=pt(R-27,a);ticks+=`<text x="${pl.x.toFixed(1)}" y="${(pl.y+3.5).toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="600" style="fill:var(--gauge-tick)">${v}</text>`;}
  }
  const hasVal=val!=null&&isFinite(val);
  const aV=ang(hasVal?val:0);
  const nP=pt(R-34,aV);
  const name=esc((S.settings.bikeName||'Bullet').toUpperCase());
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:300px;height:auto" role="img" aria-label="Mileage gauge${hasVal?': '+val.toFixed(1)+' kilometres per litre on last fill':': no data yet'}">
    <path d="${arc(R+9,ang(0),ang(MAX))}" fill="none" style="stroke:var(--dial-ring)" stroke-width="2"/>
    <path d="${arc(R,ang(0),ang(MAX))}" fill="none" style="stroke:var(--gauge-track)" stroke-width="3" stroke-linecap="round"/>
    ${hasVal?`<path d="${arc(R,ang(0),aV)}" fill="none" style="stroke:var(--accent)" stroke-width="3.5" stroke-linecap="round"/>`:''}
    ${ticks}
    ${hasVal?`<line x1="${cx}" y1="${cy}" x2="${nP.x.toFixed(1)}" y2="${nP.y.toFixed(1)}" style="stroke:var(--gauge-needle)" stroke-width="3.5" stroke-linecap="round"/>`:''}
    <circle cx="${cx}" cy="${cy}" r="8" style="fill:var(--gauge-needle)"/>
    <circle cx="${cx}" cy="${cy}" r="3.5" style="fill:var(--surface)"/>
    <text x="${cx}" y="${cy-42}" text-anchor="middle" font-size="32" font-weight="700" style="fill:var(--text);font-family:var(--font-display)">${hasVal?val.toFixed(1):'—'}</text>
    <text x="${cx}" y="${cy-26}" text-anchor="middle" font-size="9.5" font-weight="600" letter-spacing="1.5" style="fill:var(--muted)">KM/L · LAST FILL</text>
    <text x="${cx}" y="${(cy+28)}" text-anchor="middle" font-size="10" font-weight="700" letter-spacing="2.5" style="fill:var(--muted)">${name}</text>
  </svg>`;
}
function ttIcons(alerts){
  let svc=0,doc=0,svcWorst='warn',docWorst='warn';
  alerts.forEach(a=>{
    if(a.doc){doc++;if(a.st==='overdue')docWorst='bad';}
    else{svc++;if(a.st==='overdue')svcWorst='bad';}
  });
  const worst=svcWorst==='bad'&&svc||docWorst==='bad'&&doc?'bad':'warn';
  const parts=[];
  if(svc)parts.push(`<span style="color:var(--${svcWorst})" title="maintenance due">${ic('wrench',22)}</span>`);
  if(doc)parts.push(`<span style="color:var(--${docWorst})" title="document expiring">${ic('file',22)}</span>`);
  parts.push(`<span class="badge ${worst}">${plural(alerts.length,'alert')}</span>`);
  return parts.join('');
}
function renderHome(){
  const segs=fuelSegments();
  const last=segs[segs.length-1];
  const avg=avgMileage();
  const odo=currentMeterOdo(),total=currentOdo(),changed=meterResets().length>0;
  const alerts=reminderStatus().filter(x=>x.st!=='ok');
  const ms=monthlyStats();
  const cm=ms.length?ms[ms.length-1]:null;
  const fuelSpend=S.fuel.reduce((a,f)=>a+((f.litres||0)*(f.pricePerL||0)),0);
  const svcSpend=S.service.reduce((a,s)=>a+(s.cost||0),0);
  const layout=S.settings.homeLayout||'cluster';
  let h='';
  if(layout==='cluster'){
    const est=fuelEstimate();
    const blocks=Array.from({length:8},(_,i)=>`<i class="${est&&i<Math.round(est.fraction*8)?'on':''}"></i>`).join('');
    h+=`<div class="cluster-card">
      ${gaugeSVG(last?last.kmpl:null)}
      <div class="lcd">
        <div class="lcd-bar" title="${est?'~'+est.remainingL.toFixed(1)+' L above reserve (estimate)':'fuel estimate appears after your first reserve + fill'}">${blocks}</div>
        <div class="lcd-row"><span>ODO</span><span>ECO ${avg?avg.toFixed(1):'—'}</span></div>
        <div class="lcd-odo">${odo?odo.toLocaleString('en-IN'):'—'}<small>km</small></div>
      </div>
      <button class="telltales" onclick="openSub('reminders')" aria-label="${alerts.length?alerts.length+' alerts, tap for details':'all OK'}">
        ${alerts.length?ttIcons(alerts):'<span class="tt-n" title="All good — nothing due">N</span>'}
      </button>
      <div class="cluster-chips">
        <span class="chip">${last?money2(last.costPerKm)+' /km':'—'}</span>
        <span class="chip">${est?'~'+est.remainingL.toFixed(1)+' L in tank (est.)':'fuel est. — needs data'}</span>
        ${changed?`<span class="chip" title="Total distance across all odometers">Total ${total.toLocaleString('en-IN')} km</span>`:''}
      </div>
    </div>`;
  }else{
    h+=`<div class="grid2">
      <div class="stat"><div class="v">${last?last.kmpl.toFixed(1):'—'}<small> km/L</small></div><div class="l">Last mileage</div></div>
      <div class="stat"><div class="v">${avg?avg.toFixed(1):'—'}<small> km/L</small></div><div class="l">Average (last 5 fills)</div></div>
      <div class="stat"><div class="v">${odo?odo.toLocaleString('en-IN'):'—'}<small> km</small></div><div class="l">Odometer${changed?' · total '+total.toLocaleString('en-IN')+' km':''}</div></div>
      <div class="stat"><div class="v">${last?money2(last.costPerKm):'—'}<small>${last?' /km':''}</small></div><div class="l">Running cost</div></div>
    </div>`;
  }
  if(alerts.length){
    h+=`<h2>${ic('alert',16)} Attention needed</h2>`;
    alerts.forEach(x=>{
      if(x.doc){
        h+=`<div class="card"><div class="row1"><span class="title">${esc(x.doc.name)}</span>
        <span class="badge ${x.st==='overdue'?'bad':'warn'}">${docBadge(x.daysLeft)}</span></div>
        <div class="sub">Expires ${fmtD(x.doc.expiry)}</div></div>`;
      }else{
        const bits=[];
        if(x.kmLeft!==null)bits.push(x.kmLeft<=0?Math.abs(Math.round(x.kmLeft)).toLocaleString('en-IN')+' km overdue':'in '+Math.round(x.kmLeft).toLocaleString('en-IN')+' km');
        if(x.daysLeft!==null)bits.push(x.daysLeft<=0?plural(Math.abs(x.daysLeft),'day')+' overdue':'in '+plural(x.daysLeft,'day'));
        h+=`<div class="card"><div class="row1"><span class="title">${esc(x.r.type)}</span>
        <span class="badge ${x.st==='overdue'?'bad':'warn'}">${x.st==='overdue'?'OVERDUE':'DUE SOON'}</span></div>
        <div class="sub">${bits.join(' · ')}${x.done?' · last done at '+x.done.odo.toLocaleString('en-IN')+' km':' · not logged yet, counted since tracking began'}</div></div>`;
      }
    });
  }
  h+=`<h2>This month</h2><div class="grid2">
    <div class="stat"><div class="v">${cm?cm.dist.toLocaleString('en-IN'):0}<small> km</small></div><div class="l">Distance</div></div>
    <div class="stat"><div class="v">${money(cm?cm.fuelCost:0)}</div><div class="l">Fuel${cm&&cm.litres?' · '+cm.litres.toFixed(1)+' L':''}</div></div>
    <div class="stat"><div class="v">${money(cm?cm.svcCost:0)}</div><div class="l">Service</div></div>
    <div class="stat"><div class="v">${money(fuelSpend+svcSpend)}</div><div class="l">All-time spend</div></div>
  </div>`;
  h+=`<h2>Mileage trend</h2><div class="chart-card">${mileageChart(segs)}</div>`;
  h+=`<h2>Quick add</h2>
      <button class="btn" onclick="fuelForm()">${ic('fuel')} Log reserve / fill-up</button>
      <button class="btn ghost" onclick="tripForm()">${ic('map')} Log a trip</button>
      <button class="btn ghost" onclick="serviceForm()">${ic('wrench')} Log service / part change</button>`;
  $('#view-home').innerHTML=h;
}

function mileageChart(segs){
  const pts=segs.slice(-12);
  if(pts.length<2)return `<div class="empty" style="border:none">Log at least 2 reserve fill-ups to see your mileage trend.</div>`;
  const W=360,H=180,P=24; // ~phone width, so SVG text renders near its nominal size
  const vals=pts.map(p=>p.kmpl);
  const min=Math.min(...vals)*0.92,max=Math.max(...vals)*1.06;
  const x=i=>P+ i*(W-2*P)/(pts.length-1);
  const y=v=>H-P-(v-min)*(H-2*P)/(max-min||1);
  const path=pts.map((p,i)=>(i?'L':'M')+x(i).toFixed(1)+' '+y(p.kmpl).toFixed(1)).join(' ');
  const area=path+` L ${x(pts.length-1).toFixed(1)} ${H-P} L ${x(0).toFixed(1)} ${H-P} Z`;
  let grid='';
  for(let g=1;g<=3;g++){const gy=(P+(H-2*P)*g/4).toFixed(1);grid+=`<line x1="${P}" x2="${W-P}" y1="${gy}" y2="${gy}" style="stroke:var(--line-soft)" stroke-width="1"/>`;}
  const dots=pts.map((p,i)=>`<circle cx="${x(i).toFixed(1)}" cy="${y(p.kmpl).toFixed(1)}" r="3.5" style="fill:var(--accent);stroke:var(--surface)" stroke-width="1.5"/>
    <text x="${x(i).toFixed(1)}" y="${(y(p.kmpl)-10).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="600" style="fill:var(--muted)">${p.kmpl.toFixed(1)}</text>`).join('');
  const lastVal=pts[pts.length-1].kmpl.toFixed(1);
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto" role="img" aria-label="Mileage trend over last ${pts.length} fill-ups, latest ${lastVal} kilometres per litre">
    <defs><linearGradient id="mg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style="stop-color:var(--accent)" stop-opacity=".25"/><stop offset="1" style="stop-color:var(--accent)" stop-opacity="0"/>
    </linearGradient></defs>
    ${grid}
    <path d="${area}" fill="url(#mg)"/>
    <path d="${path}" fill="none" style="stroke:var(--accent)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>${dots}
    <text x="${P}" y="${H-8}" font-size="10" style="fill:var(--faint)">${fmtD(pts[0].to.date)}</text>
    <text x="${W-P}" y="${H-8}" font-size="10" style="fill:var(--faint)" text-anchor="end">${fmtD(pts[pts.length-1].to.date)}</text>
  </svg>`;
}

/* ============ Fuel ============ */
function renderFuel(){
  const segs=fuelSegments();
  const segByToId={};segs.forEach(s=>segByToId[s.to.id]=s);
  const fullByToId={};fullTankTests().done.forEach(t=>fullByToId[t.to.id]=t);
  const list=[...S.fuel].sort((a,b)=>a.date===b.date?(b.odo||0)-(a.odo||0):(a.date<b.date?1:-1));
  let h=`<button class="btn" onclick="fuelForm()">${ic('fuel')} Log reserve / fill-up</button>
  <div class="hint" style="margin-bottom:14px">How it works: the moment the bike hits <b>reserve</b>, log the odometer (that's the anchor). Log every <b>fill-up</b> whenever it happens — right away, later that day, or after riding in reserve. Mileage = distance between two reserve points ÷ all petrol added in between.
  <br>Filled the tank to full twice? <a href="#" class="link" onclick="openSub('fulltank');return false">Try the full-tank test</a> — the most accurate method.</div>`;
  if(!list.length)h+=`<div class="empty">${ic('fuel',30)}No entries yet.<br>Tap the button above the next time you hit reserve or fill petrol.</div>`;
  list.forEach(f=>{
    const seg=segByToId[f.id];
    const isFill=entryKind(f)==='fill';
    const title=isFill
      ?`${f.litres} L${f.odo?' · '+f.odo.toLocaleString('en-IN')+' km':''}`
      :`${(f.odo||0).toLocaleString('en-IN')} km${f.litres?' · '+f.litres+' L':''}`;
    const odd=seg&&oddKmpl(seg.kmpl);
    const ft=fullByToId[f.id];
    const badge=isFull(f)?`<span class="badge ${ft?(oddKmpl(ft.kmpl)?'warn':'good'):'plain'}">full tank${ft?' · '+ft.kmpl.toFixed(1)+' km/L':''}</span>`
      :isFill?`<span class="badge warn">fill-up</span>`
      :seg?`<span class="badge ${odd?'warn':'good'}">${seg.kmpl.toFixed(1)} km/L</span>`
      :f.fresh?`<span class="badge plain">fresh start</span>`
      :`<span class="badge plain">reserve · awaiting next</span>`;
    h+=`<div class="card">
      <div class="row1"><span class="title">${title}</span>${badge}</div>
      <div class="sub">${fmtD(f.date)}${f.litres&&f.pricePerL?' · '+money2(f.pricePerL)+'/L · '+money(f.litres*f.pricePerL):''}${f.station?' · '+esc(f.station):''}
      ${seg?`<br>Ran ${seg.dist.toLocaleString('en-IN')} km on ${seg.litres.toFixed(1)} L${seg.fills?` across ${plural(seg.fills+((seg.from.litres||0)>0?1:0),'fill')}`:''} · ${money2(seg.costPerKm)}/km`:''}
      ${odd?`<br><b>This looks off — missed logging a fill? Edit this entry and tick "Fresh start" to exclude it.</b>`:''}${f.notes?'<br>'+esc(f.notes):''}</div>
      <div class="mini-actions"><button onclick="${isFull(f)?'fullTankForm':'fuelForm'}('${f.id}')">Edit</button><button onclick="delItem('fuel','${f.id}')">Delete</button></div>
    </div>`;
  });
  $('#view-fuel').innerHTML=h;
}
// default price: what you paid last time, else the price from Settings
function lastPrice(){
  const p=[...S.fuel].filter(x=>x.pricePerL>0&&x.litres>0).sort((a,b)=>a.date===b.date?0:a.date<b.date?1:-1)[0];
  return p?p.pricePerL:S.settings.petrolPrice||'';
}
function fuelForm(id){
  const f=id?S.fuel.find(x=>x.id===id):null;
  const lastOdo=currentMeterOdo();
  const isRes=f?entryKind(f)==='reserve':true;
  const defPrice=f&&f.pricePerL?f.pricePerL:lastPrice();
  openSheet(f?'Edit fuel entry':'Log fuel entry',`
    <label>What happened?</label>
    <div class="seg" id="f_seg">
      <button type="button" class="${isRes?'active':''}" data-v="reserve" onclick="segSel(this);fuelHint()">Hit reserve</button>
      <button type="button" class="${isRes?'':'active'}" data-v="fill" onclick="segSel(this);fuelHint()">Filled petrol</button>
    </div>
    <div class="hint" id="f_hint" style="margin:-4px 0 4px"></div>
    <div id="f_freshwrap" style="display:none;margin:12px 0 0">
      <label style="display:flex;align-items:flex-start;gap:10px;margin:0;font-size:13.5px;color:var(--text);line-height:1.5">
        <input type="checkbox" id="f_fresh" ${f&&f.fresh?'checked':''} style="width:20px;height:20px;min-height:0;margin-top:1px;accent-color:var(--accent)">
        <span>Fresh start — I missed logging some fills before this. Begin a new tracking chain from this reserve point (no mileage will be calculated across the gap).</span>
      </label>
    </div>
    <label>Date</label><input type="date" id="f_date" value="${f?f.date:today()}">
    <label>Odometer (km)</label><input type="number" min="0" inputmode="numeric" id="f_odo" value="${f&&f.odo?f.odo:''}" placeholder="${lastOdo?'last known: '+lastOdo:'e.g. 24350'}">
    <div class="frow"><div><label>Litres filled</label><input type="number" min="0" step="0.01" inputmode="decimal" id="f_litres" value="${f&&f.litres?f.litres:''}" placeholder="e.g. 10"></div>
    <div><label>Price per litre (${cur()})</label><input type="number" min="0" step="0.01" inputmode="decimal" id="f_price" value="${defPrice}"></div></div>
    <label>Petrol pump (optional)</label><input id="f_station" value="${f?esc(f.station||''):''}" placeholder="e.g. IOCL Main Road">
    <label>Notes (optional)</label><input id="f_notes" value="${f?esc(f.notes||''):''}">
  `,()=>{
    const odo=+$('#f_odo').value||0,litres=+$('#f_litres').value||0,price=+$('#f_price').value||0;
    const kind=$('#f_seg button.active').dataset.v;
    if(odo<0||litres<0||price<0){toast('Values can’t be negative');return false;}
    if(kind==='reserve'&&!odo){toast('Note the odometer when you hit reserve');return false;}
    if(kind==='fill'&&!litres){toast('Litres are required for a fill-up');return false;}
    if(!checkOdoDrop(odo,$('#f_date').value||today(),f&&f.id))return false;
    const rec={id:f?f.id:uid(),kind,date:$('#f_date').value||today(),odo,litres,pricePerL:price,
      fresh:kind==='reserve'&&$('#f_fresh').checked,
      station:$('#f_station').value.trim(),notes:$('#f_notes').value.trim(),updatedAt:new Date().toISOString()};
    if(f){delete f.atReserve;if(kind==='reserve')delete f.full;Object.assign(f,rec);}else S.fuel.push(rec);
    save();renderAll();toast(kind==='reserve'?'Reserve point saved':'Fill-up saved');
  });
  fuelHint();
}
function fuelHint(){
  const k=$('#f_seg button.active').dataset.v;
  $('#f_hint').textContent=k==='reserve'
    ?'Note the odometer the moment it hits reserve. Filling right now too? Add litres in the same entry — otherwise log the fill separately when you do.'
    :'Log every fill — same day or later, even after riding in reserve. It counts toward the last reserve point automatically. Odometer optional but helps.';
  $('#f_freshwrap').style.display=k==='reserve'?'block':'none';
}

/* ============ Trips ============ */
function renderTrips(){
  const list=[...S.trips].sort((a,b)=>a.startDate===b.startDate?(b.startOdo||0)-(a.startOdo||0):(a.startDate<b.startDate?1:-1));
  let h=`<button class="btn" onclick="tripForm()">${ic('map')} Add trip</button>`;
  if(list.length){
    const tot=list.reduce((a,t)=>a+tripDist(t),0);
    const cost=list.reduce((a,t)=>a+tripCost(t).total,0);
    h+=`<div class="grid2" style="margin-bottom:14px">
      <div class="stat"><div class="v">${tot.toLocaleString('en-IN')}<small> km</small></div><div class="l">Total trip distance</div></div>
      <div class="stat"><div class="v">${money(cost)}</div><div class="l">Total trip spend</div></div></div>`;
  }else h+=`<div class="empty">${ic('map',30)}No trips yet.<br>Log your next ride to a tourist spot — start & end odometer, and expenses.</div>`;
  list.forEach(t=>{
    const d=tripDist(t),c=tripCost(t),tf=c.tf;
    h+=`<div class="card">
      <div class="row1"><span class="title">${esc(t.name)}</span>
      ${tf&&tf.kmpl?`<span class="badge ${tf.exact?'good':'warn'}">${tf.kmpl.toFixed(1)} km/L${tf.exact?'':' est.'}</span>`:`<span class="badge plain">${d?d.toLocaleString('en-IN')+' km':'ongoing'}</span>`}</div>
      <div class="sub">${fmtD(t.startDate)}${t.endDate&&t.endDate!==t.startDate?' → '+fmtD(t.endDate):''}${t.place?' · '+esc(t.place):''}${d?' · '+d.toLocaleString('en-IN')+' km':''}
      ${tf?`<br>Fuel burned ${tf.litres.toFixed(1)} L · ${money(c.fuel)}${c.manual?' (your override)':tf.exact?(tf.used>1?` · across ${tf.used} reserve segments`:''):' (est. — final after next reserve)'}`:''}
      <br>Expenses ${money(c.other)} · <b>Total ${money(c.total)}</b>${d?' · '+money2(c.total/d)+'/km':''}
      ${t.notes?'<br>'+esc(t.notes):''}</div>
      <div class="mini-actions"><button onclick="tripForm('${t.id}')">Edit</button><button onclick="delItem('trips','${t.id}')">Delete</button></div>
    </div>`;
  });
  $('#view-trips').innerHTML=h;
}
const tripStart=t=>trueOdo(t.startOdo,t.startDate);
const tripEnd=t=>trueOdo(t.endOdo,t.endDate||t.startDate);
function tripDist(t){return t.endOdo&&t.startOdo?odoDiff(tripStart(t),tripEnd(t)):0;}
/* Trip fuel & mileage via overlap-weighted fuel segments:
   for each reserve-to-reserve segment overlapping the trip's odometer range,
   fuel used = overlapping km / that segment's km/L (cost via that segment's cost/km).
   Any part of the trip not covered by a completed segment yet is estimated with the
   average mileage and marked as estimate — it becomes exact once the next reserve is logged. */
function ovl(a0,a1,b0,b1){return Math.max(0,Math.min(a1,b1)-Math.max(a0,b0));}
function tripFuel(t){
  const d=tripDist(t);
  if(!d)return null;
  const M=Math.pow(10,S.settings.odoDigits||5);
  const t0=tripStart(t),t1=t0+d;
  let litres=0,cost=0,covered=0,used=0;
  for(const g of fuelSegments()){
    const g0=g.fromOdo,g1=g.fromOdo+g.dist;
    const o=Math.max(ovl(t0,t1,g0,g1),ovl(t0,t1,g0+M,g1+M),ovl(t0,t1,g0-M,g1-M));
    if(o>0){litres+=o/g.kmpl;cost+=o*g.costPerKm;covered+=o;used++;}
  }
  const rest=d-covered;
  const exact=rest<=0.5;
  if(!exact){
    const avg=avgMileage();
    if(avg){litres+=rest/avg;cost+=(rest/avg)*(S.settings.petrolPrice||0);}
    else if(covered<=0)return null;
  }
  return {litres,cost,exact,used,kmpl:litres>0?d/litres:null};
}
function tripCost(t){
  const tf=tripFuel(t);
  const fuel=t.fuelCost>0?t.fuelCost:(tf?tf.cost:0);
  const other=(t.food||0)+(t.toll||0)+(t.stay||0)+(t.misc||0);
  return {fuel:Math.round(fuel),other,total:Math.round(fuel)+other,tf,manual:t.fuelCost>0};
}
function tripForm(id){
  const t=id?S.trips.find(x=>x.id===id):null;
  openSheet(t?'Edit trip':'Add trip',`
    <label>Trip name</label><input id="t_name" value="${t?esc(t.name):''}" placeholder="e.g. Ooty weekend ride">
    <label>Place / route (optional)</label><input id="t_place" value="${t?esc(t.place||''):''}" placeholder="e.g. Home → Ooty → Home">
    <div class="frow"><div><label>Start date</label><input type="date" id="t_sd" value="${t?t.startDate:today()}"></div>
    <div><label>End date</label><input type="date" id="t_ed" value="${t?(t.endDate||''):''}"></div></div>
    <div class="frow"><div><label>Start odometer</label><input type="number" min="0" inputmode="numeric" id="t_so" value="${t?t.startOdo:(currentMeterOdo()||'')}"></div>
    <div><label>End odometer</label><input type="number" min="0" inputmode="numeric" id="t_eo" value="${t?(t.endOdo||''):''}" placeholder="fill after return"></div></div>
    <label>Fuel cost override (${cur()}, optional)</label><input type="number" min="0" inputmode="numeric" id="t_fc" value="${t&&t.fuelCost?t.fuelCost:''}">
    <div class="hint">Leave empty (recommended) — the app calculates the fuel the trip actually <b>burned</b> from your reserve-to-reserve mileage. Note: petrol you pay for during a tour isn't the same as petrol the tour consumed (a full tank on the last day is mostly for the weeks after).</div>
    <div class="frow"><div><label>Food (${cur()})</label><input type="number" min="0" inputmode="numeric" id="t_food" value="${t&&t.food?t.food:''}"></div>
    <div><label>Toll/parking (${cur()})</label><input type="number" min="0" inputmode="numeric" id="t_toll" value="${t&&t.toll?t.toll:''}"></div></div>
    <div class="frow"><div><label>Stay (${cur()})</label><input type="number" min="0" inputmode="numeric" id="t_stay" value="${t&&t.stay?t.stay:''}"></div>
    <div><label>Misc (${cur()})</label><input type="number" min="0" inputmode="numeric" id="t_misc" value="${t&&t.misc?t.misc:''}"></div></div>
    <label>Notes (optional)</label><textarea id="t_notes" rows="2">${t?esc(t.notes||''):''}</textarea>
  `,()=>{
    const name=$('#t_name').value.trim();
    if(!name){toast('Give the trip a name');return false;}
    const startDate=$('#t_sd').value||today(),endDate=$('#t_ed').value;
    const startOdo=+$('#t_so').value||0,endOdo=+$('#t_eo').value||0;
    if(endDate&&endDate<startDate){toast('End date is before the start date');return false;}
    if(startOdo<0||endOdo<0){toast('Odometer can’t be negative');return false;}
    // compare continuous km, so a trip spanning an odometer/cluster change is fine;
    // end below start is otherwise only valid as a rollover (99,9xx → 0xxx), not a typo
    const tS=trueOdo(startOdo,startDate),tE=trueOdo(endOdo,endDate||startDate);
    if(startOdo&&endOdo&&tE<tS&&tS-tE<Math.pow(10,S.settings.odoDigits||5)/2){
      toast('End odometer is lower than start');return false;}
    if(!checkOdoDrop(endOdo||startOdo,endOdo?(endDate||startDate):startDate,t&&t.id))return false;
    const rec={id:t?t.id:uid(),name,place:$('#t_place').value.trim(),
      startDate,endDate,startOdo,endOdo,
      fuelCost:+$('#t_fc').value||0,food:+$('#t_food').value||0,toll:+$('#t_toll').value||0,
      stay:+$('#t_stay').value||0,misc:+$('#t_misc').value||0,
      notes:$('#t_notes').value.trim(),updatedAt:new Date().toISOString()};
    if(t)Object.assign(t,rec);else S.trips.push(rec);
    save();renderAll();toast('Trip saved');
  });
}

/* ============ Stats (monthly analysis) ============ */
function odoTimeline(){
  const pts=[];
  S.fuel.forEach(f=>{if(f.odo&&f.date)pts.push({date:f.date,odo:fOdo(f)})});
  S.trips.forEach(t=>{if(t.startOdo&&t.startDate)pts.push({date:t.startDate,odo:tripStart(t)});if(t.endOdo)pts.push({date:t.endDate||t.startDate,odo:tripEnd(t)});});
  S.service.forEach(s=>{if(s.odo&&s.date)pts.push({date:s.date,odo:trueOdo(s.odo,s.date)})});
  pts.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:a.odo-b.odo);
  const M=Math.pow(10,S.settings.odoDigits||5);
  let cum=0,prev=null;const out=[];
  for(const p of pts){
    let o=p.odo+cum;
    if(prev!==null&&o<prev){if(prev-o>M/2){cum+=M;o=p.odo+cum;}else o=prev;}
    out.push({t:dT(p.date),odo:o});
    prev=o;
  }
  return out;
}
function odoAt(tl,time){
  if(!tl.length)return 0;
  if(time<=tl[0].t)return tl[0].odo;
  if(time>=tl[tl.length-1].t)return tl[tl.length-1].odo;
  for(let i=1;i<tl.length;i++){
    if(time<=tl[i].t){
      const a=tl[i-1],b=tl[i];
      return b.t===a.t?b.odo:a.odo+(b.odo-a.odo)*(time-a.t)/(b.t-a.t);
    }
  }
  return tl[tl.length-1].odo;
}
function monthlyStats(){
  const tl=odoTimeline();
  if(!tl.length)return [];
  const now=new Date();
  // at most 240 months, always ending at the current month
  const first=new Date(Math.max(tl[0].t,new Date(now.getFullYear(),now.getMonth()-239,1).getTime()));
  const tripSpend=S.trips.map(tr=>({t:dT(tr.startDate),total:tripCost(tr).total})); // once per trip, not per month
  const months=[];
  let y=first.getFullYear(),m=first.getMonth();
  while(y<now.getFullYear()||(y===now.getFullYear()&&m<=now.getMonth())){
    const start=new Date(y,m,1).getTime(),end=new Date(y,m+1,1).getTime();
    const dist=Math.max(0,Math.round(odoAt(tl,end)-odoAt(tl,start)));
    let litres=0,fcost=0,scost=0,tspend=0;
    S.fuel.forEach(f=>{const t=dT(f.date);if(t>=start&&t<end){litres+=f.litres||0;fcost+=(f.litres||0)*(f.pricePerL||0);}});
    S.service.forEach(s=>{const t=dT(s.date);if(t>=start&&t<end)scost+=s.cost||0;});
    tripSpend.forEach(tr=>{if(tr.t>=start&&tr.t<end)tspend+=tr.total;});
    months.push({y,m,dist,litres,fuelCost:Math.round(fcost),svcCost:scost,tripSpend:tspend,kmpl:litres>0?dist/litres:null});
    m++;if(m>11){m=0;y++;}
  }
  return months;
}
const monLabel=(y,m)=>new Date(y,m,1).toLocaleDateString('en-IN',{month:'short',year:'2-digit'});
function statsBarChart(ms){
  const pts=ms.slice(-12);
  if(pts.length<2)return '';
  const W=360,H=170,PX=8,PT=18,PB=22; // side, top (value labels), bottom (month labels)
  const vals=pts.map(x=>Math.round(x.fuelCost+x.svcCost));
  const max=Math.max(...vals,1);
  const bw=(W-2*PX)/pts.length;
  const bars=pts.map((x,i)=>{
    const v=vals[i],bh=Math.max(v>0?3:0,(H-PT-PB)*v/max);
    const bx=PX+i*bw+bw*0.18,by=H-PB-bh,cx=(PX+i*bw+bw/2).toFixed(1);
    return `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${(bw*0.64).toFixed(1)}" height="${bh.toFixed(1)}" rx="3" style="fill:var(--accent)" opacity="${(0.45+0.55*v/max).toFixed(2)}"/>
    <text x="${cx}" y="${H-PB+15}" text-anchor="middle" font-size="10" style="fill:var(--faint)">${monLabel(x.y,x.m).split(' ')[0]}</text>
    ${v?`<text x="${cx}" y="${(by-4).toFixed(1)}" text-anchor="middle" font-size="10" style="fill:var(--muted)">${v>=1000?(v/1000).toFixed(1)+'k':v}</text>`:''}`;
  }).join('');
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto" role="img" aria-label="Monthly spend (fuel + service) bar chart">${bars}</svg>`;
}
function priceTrendChart(){
  const fills=[...S.fuel].filter(f=>f.litres>0&&f.pricePerL>0).sort((a,b)=>a.date===b.date?0:a.date<b.date?-1:1).slice(-15);
  if(fills.length<2)return '';
  const W=360,H=150,P=22;
  const vals=fills.map(f=>f.pricePerL);
  const min=Math.min(...vals)*0.99,max=Math.max(...vals)*1.01;
  const x=i=>P+i*(W-2*P)/(fills.length-1);
  const y=v=>H-P-(v-min)*(H-2*P)/(max-min||1);
  const path=fills.map((f,i)=>(i?'L':'M')+x(i).toFixed(1)+' '+y(f.pricePerL).toFixed(1)).join(' ');
  const dots=fills.map((f,i)=>`<circle cx="${x(i).toFixed(1)}" cy="${y(f.pricePerL).toFixed(1)}" r="3" style="fill:var(--good);stroke:var(--surface)" stroke-width="1.5"/>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto" role="img" aria-label="Petrol price per litre trend">
    <path d="${path}" fill="none" style="stroke:var(--good)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>${dots}
    <text x="${P}" y="${H-8}" font-size="10" style="fill:var(--faint)">${fmtD(fills[0].date)} · ${money2(vals[0])}</text>
    <text x="${W-P}" y="${H-8}" font-size="10" style="fill:var(--faint)" text-anchor="end">${fmtD(fills[fills.length-1].date)} · ${money2(vals[vals.length-1])}</text>
  </svg>`;
}
function renderStats(){
  const ms=monthlyStats();
  if(!ms.length){
    $('#view-stats').innerHTML=`<div class="empty">${ic('chart',30)}No data yet.<br>Log fuel, trips and services — your monthly analysis will build itself.</div>`;
    return;
  }
  let h=`<h2>Monthly spend (fuel + service)</h2><div class="chart-card">${statsBarChart(ms)||'<div class="empty" style="border:none">Need at least 2 months of data.</div>'}</div>`;
  let tKm=0,tL=0;
  S.trips.forEach(t=>{const tf=tripFuel(t);if(tf&&tf.exact&&tf.litres>0){tKm+=tripDist(t);tL+=tf.litres;}});
  const tourKmpl=tL>0?tKm/tL:null;
  const overall=avgMileage(1e9);
  const ftDone=fullTankTests().done.filter(t=>!oddKmpl(t.kmpl)),ftLast=ftDone[ftDone.length-1];
  const tiles=[];
  if(tourKmpl)tiles.push([tourKmpl,`On tour trips (${tKm.toLocaleString('en-IN')} km)`]);
  if(overall&&(tourKmpl||ftLast))tiles.push([overall,'Overall average (reserve to reserve)']);
  if(ftLast)tiles.push([ftLast.kmpl,`Full-tank test · most accurate (${fmtD(ftLast.to.date)})`]);
  if(tiles.length>1||ftLast){
    h+=`<h2>${tourKmpl?'Touring vs overall':'Mileage by method'}</h2><div class="grid2">${tiles.map(([v,l])=>
      `<div class="stat"><div class="v">${v.toFixed(1)}<small> km/L</small></div><div class="l">${l}</div></div>`).join('')}</div>`;
  }
  const yr=new Date().getFullYear();
  const yms=ms.filter(x=>x.y===yr);
  if(yms.length){
    const yd=yms.reduce((a,x)=>a+x.dist,0),yl=yms.reduce((a,x)=>a+x.litres,0),
      yf=yms.reduce((a,x)=>a+x.fuelCost,0),ys=yms.reduce((a,x)=>a+x.svcCost,0);
    h+=`<h2>${yr} so far</h2><div class="grid2">
      <div class="stat"><div class="v">${yd.toLocaleString('en-IN')}<small> km</small></div><div class="l">Distance</div></div>
      <div class="stat"><div class="v">${yl.toFixed(0)}<small> L</small></div><div class="l">Petrol${yl>0?' · '+(yd/yl).toFixed(1)+' km/L':''}</div></div>
      <div class="stat"><div class="v">${money(yf)}</div><div class="l">Fuel cost</div></div>
      <div class="stat"><div class="v">${money(ys)}</div><div class="l">Service cost</div></div>
    </div>`;
  }
  h+=`<h2>Month by month</h2>`;
  [...ms].reverse().slice(0,12).forEach(x=>{
    const total=x.fuelCost+x.svcCost;
    h+=`<div class="card">
      <div class="row1"><span class="title">${monLabel(x.y,x.m)}</span>
      ${x.kmpl?`<span class="badge good">${x.kmpl.toFixed(1)} km/L</span>`:`<span class="badge plain">—</span>`}</div>
      <div class="sub">${x.dist.toLocaleString('en-IN')} km · ${x.litres.toFixed(1)} L · fuel ${money(x.fuelCost)} · service ${money(x.svcCost)}
      <br><b>Total ${money(total)}</b>${x.dist?' · '+money2(total/x.dist)+'/km':''}${x.tripSpend?' · trips '+money(x.tripSpend):''}</div>
    </div>`;
  });
  const pt=priceTrendChart();
  if(pt)h+=`<h2>Petrol price trend</h2><div class="chart-card">${pt}</div>`;
  h+=`<button class="btn ghost" style="margin-top:16px" onclick="exportMonthlyCSV()">${ic('download')} Export monthly report (CSV)</button>`;
  $('#view-stats').innerHTML=h;
}
function exportMonthlyCSV(){
  const ms=monthlyStats();
  const rows=[['Month','Distance (km)','Petrol (L)','Mileage (km/L)','Fuel cost','Service cost','Trip spend','Total','Cost/km']];
  ms.forEach(x=>{
    const total=x.fuelCost+x.svcCost;
    rows.push([monLabel(x.y,x.m),x.dist,x.litres.toFixed(2),x.kmpl?x.kmpl.toFixed(2):'',x.fuelCost,x.svcCost,x.tripSpend,total,x.dist?(total/x.dist).toFixed(2):'']);
  });
  const csv=rows.map(r=>r.map(c=>'"'+String(c).replace(/"/g,'""')+'"').join(',')).join('\n');
  download('bullet-monthly-report-'+today()+'.csv',csv,'text/csv');toast('Monthly report downloaded');
}

/* ============ Service ============ */
function renderService(){
  const list=[...S.service].sort((a,b)=>a.date===b.date?trueOdo(b.odo,b.date)-trueOdo(a.odo,a.date):(a.date<b.date?1:-1));
  let h=`${subHeader('service')}
  <button class="btn" onclick="serviceForm()">${ic('wrench')} Log service / part change</button>
  <button class="btn ghost" onclick="serviceForm(null,METER_TYPE)">${ic('gauge')} Odometer / cluster changed</button>`;
  if(list.length){
    const spend=list.reduce((a,s)=>a+(s.cost||0),0);
    h+=`<div class="grid2" style="margin-bottom:14px">
      <div class="stat"><div class="v">${list.length}</div><div class="l">Records</div></div>
      <div class="stat"><div class="v">${money(spend)}</div><div class="l">Total maintenance spend</div></div></div>`;
  }else h+=`<div class="empty">${ic('wrench',30)}No service records yet.<br>Log engine oil changes, tire changes and services here — reminders are calculated from these.</div>`;
  list.forEach(s=>{
    const isMeter=s.type===METER_TYPE,km=n=>(n||0).toLocaleString('en-IN');
    const badge=isMeter
      ?(s.meterReset?`<span class="badge warn">${km(s.odo)} → ${km(s.newOdo)} km</span>`:`<span class="badge plain">${km(s.odo)} km · continues</span>`)
      :`<span class="badge plain">${s.odo?km(s.odo)+' km':''}</span>`;
    const meterNote=isMeter?(s.meterReset
      ?'<br>New meter fitted · readings after this date are on the new meter (total km carries on)'
      :'<br>New meter continues the old reading'):'';
    h+=`<div class="card">
      <div class="row1"><span class="title">${esc(s.type)}</span>${badge}</div>
      <div class="sub">${fmtD(s.date)}${s.cost?' · '+money(s.cost):''}${s.shop?' · '+esc(s.shop):''}${meterNote}${s.notes?'<br>'+esc(s.notes):''}</div>
      <div class="mini-actions"><button onclick="serviceForm('${s.id}')">Edit</button><button onclick="delItem('service','${s.id}')">Delete</button></div>
    </div>`;
  });
  $('#view-service').innerHTML=h;
}
function serviceForm(id,presetType){
  const s=id?S.service.find(x=>x.id===id):null;
  const type=s?s.type:presetType||SERVICE_TYPES[0];
  const reset=s?!!s.meterReset:true; // a new meter change defaults to "starts from 0"
  // built-in types + custom reminder types (so they can be satisfied) + this record's own type
  const types=[...new Set([...SERVICE_TYPES,...S.reminders.map(r=>r.type),type])];
  const opts=types.map(t=>`<option value="${esc(t)}" ${t===type?'selected':''}>${esc(t)}</option>`).join('');
  openSheet(s?'Edit record':type===METER_TYPE?'Odometer / cluster change':'Log service / part change',`
    <label>What was done</label><select id="s_type" onchange="serviceTypeChanged()">${opts}</select>
    <div id="s_meter" style="display:none">
      <label>New meter reading</label>
      <div class="seg" id="s_seg">
        <button type="button" class="${reset?'active':''}" data-v="reset" onclick="segSel(this);serviceTypeChanged()">Starts from 0</button>
        <button type="button" class="${reset?'':'active'}" data-v="continue" onclick="segSel(this);serviceTypeChanged()">Continues old reading</button>
      </div>
      <div class="hint" id="s_meterHint" style="margin:-4px 0 0"></div>
    </div>
    <div class="frow"><div><label>Date</label><input type="date" id="s_date" value="${s?s.date:today()}"></div>
    <div><label id="s_odoLbl">Odometer (km)</label><input type="number" min="0" inputmode="numeric" id="s_odo" value="${s?s.odo:''}" placeholder="${currentMeterOdo()||''}"></div></div>
    <div id="s_newWrap" style="display:none"><label>New meter starting reading (km)</label><input type="number" min="0" inputmode="numeric" id="s_new" value="${s&&s.meterReset&&s.newOdo?s.newOdo:0}"></div>
    <div class="frow"><div><label>Cost (${cur()})</label><input type="number" min="0" inputmode="numeric" id="s_cost" value="${s&&s.cost?s.cost:''}"></div>
    <div><label>Workshop (optional)</label><input id="s_shop" value="${s?esc(s.shop||''):''}"></div></div>
    <label>Notes — brand, grade, part details (optional)</label><input id="s_notes" value="${s?esc(s.notes||''):''}" placeholder="e.g. Motul 15W50, MRF Nylogrip">
  `,()=>{
    const odo=+$('#s_odo').value,date=$('#s_date').value||today(),t=$('#s_type').value;
    const isMeter=t===METER_TYPE,isReset=isMeter&&$('#s_seg button.active').dataset.v==='reset',newOdo=+$('#s_new').value||0;
    if(!odo){toast(isMeter?'Enter the old meter’s final reading':'Odometer reading is required');return false;}
    if(odo<0||newOdo<0||+$('#s_cost').value<0){toast('Values can’t be negative');return false;}
    if(isReset){
      if(newOdo>=odo){toast('New meter must start below the old reading — otherwise pick “Continues”');return false;}
      if(S.service.some(x=>x.type===METER_TYPE&&x.meterReset&&x.date===date&&(!s||x.id!==s.id))){
        toast('There’s already an odometer change on this date');return false;}
    }
    if(!isMeter&&!checkOdoDrop(odo,date,s&&s.id))return false;
    const rec={id:s?s.id:uid(),type:t,date,odo,
      cost:+$('#s_cost').value||0,shop:$('#s_shop').value.trim(),notes:$('#s_notes').value.trim(),updatedAt:new Date().toISOString()};
    if(isMeter){rec.meterReset=isReset;rec.newOdo=isReset?newOdo:odo;}
    const target=s?Object.assign(s,rec):(S.service.push(rec),rec);
    if(!isMeter){delete target.meterReset;delete target.newOdo;}
    save();renderAll();toast(isMeter?'Odometer change saved':'Service record saved');
  });
  serviceTypeChanged();
}
// show/hide the meter-change fields in the service form
function serviceTypeChanged(){
  const isMeter=$('#s_type').value===METER_TYPE;
  const reset=isMeter&&$('#s_seg button.active').dataset.v==='reset';
  $('#s_meter').style.display=isMeter?'block':'none';
  $('#s_newWrap').style.display=reset?'block':'none';
  $('#s_odoLbl').textContent=isMeter?'Old meter final reading (km)':'Odometer (km)';
  $('#s_meterHint').textContent=reset
    ?'Use this when the new cluster starts from 0. Readings dated after this change are counted on the new meter, so mileage, reminders, trips and stats carry on correctly. Readings you already logged from the new meter are fixed automatically.'
    :'Use this when the new meter was set to the old reading — nothing restarts, this just records the change.';
}

/* ============ More: menu + sub-pages ============ */
function menuRow(tab,icon,sub,badge){
  return `<button class="menu-row" onclick="openSub('${tab}')">
    <span class="menu-ic">${ic(icon,20)}</span>
    <span class="menu-txt"><b>${SUBPAGES[tab]}</b><small>${sub}</small></span>
    ${badge||''}<span class="menu-chev">${ic('chevron',18)}</span>
  </button>`;
}
// badge summarising the worst items in a list of reminderStatus() entries
function statusBadge(items,okText){
  const over=items.filter(x=>x.st==='overdue').length,soon=items.filter(x=>x.st==='soon').length;
  if(over)return `<span class="badge bad">${over} overdue</span>`;
  if(soon)return `<span class="badge warn">${soon} due soon</span>`;
  return okText?`<span class="badge good">${okText}</span>`:'';
}
function renderMore(){
  const st=reminderStatus(),rem=st.filter(x=>x.r),docs=st.filter(x=>x.doc);
  const lastSvc=[...S.service].sort((a,b)=>a.date===b.date?(b.odo||0)-(a.odo||0):(a.date<b.date?1:-1))[0];
  const theme=(THEMES.find(t=>t.id===S.settings.theme)||THEMES[0]).name;
  const layout=(LAYOUTS.find(l=>l.id===S.settings.homeLayout)||LAYOUTS[0]).name;
  const svcSub=lastSvc?`${plural(S.service.length,'record')} · last: ${esc(lastSvc.type)}, ${fmtD(lastSvc.date)}`:'No records yet';
  const docSub=S.docs.length?`${S.docs.length} tracked`:'Insurance, PUC, RC…';
  const docBadgeHtml=docs.some(x=>x.st==='overdue')?`<span class="badge bad">Expired</span>`
    :docs.some(x=>x.daysLeft===0)?`<span class="badge warn">Expires today</span>`
    :statusBadge(docs,'');
  const ft=fullTankTests(),ftLast=ft.done.filter(t=>!oddKmpl(t.kmpl)).pop();
  const ftSub=ftLast?`Last test ${ftLast.kmpl.toFixed(1)} km/L`+(ft.running&&ft.running!==ftLast.to?` · test running`:'')
    :ft.running?`Test running since ${fmtD(ft.running.date)}`:'Most accurate · fill to full twice';
  const setSub=`${esc(S.settings.bikeName)} · ${money2(S.settings.petrolPrice)}/L · ${S.settings.tankL} L tank`;
  $('#view-more').innerHTML=`<h2>Bike</h2><div class="menu">
      ${menuRow('service','wrench',svcSub)}
      ${menuRow('reminders','bell',plural(rem.length,'rule'),statusBadge(rem,'All OK'))}
      ${menuRow('docs','file',docSub,docBadgeHtml)}
      ${menuRow('fulltank','fuel',ftSub)}
    </div>
    <h2>App</h2><div class="menu">
      ${menuRow('appearance','palette',`${theme} · ${layout}`)}
      ${menuRow('settings','sliders',setSub)}
      ${menuRow('backup','database','Export, restore or erase')}
    </div>`;
}
function renderReminders(){
  let h=`${subHeader('reminders')}<div class="hint" style="margin:0 0 12px">Reminders are due X km / Y months after the last logged service of that type.</div>`;
  reminderStatus().filter(x=>x.r).forEach(x=>{
    const b=x.st==='overdue'?'bad':x.st==='soon'?'warn':'good';
    const txt=x.st==='overdue'?'OVERDUE':x.st==='soon'?'DUE SOON':'OK';
    const bits=[];
    if(x.r.everyKm>0)bits.push('every '+x.r.everyKm.toLocaleString('en-IN')+' km');
    if(x.r.everyMonths>0)bits.push('every '+x.r.everyMonths+' mo');
    const left=[];
    if(x.kmLeft!==null)left.push(x.kmLeft>0?Math.round(x.kmLeft).toLocaleString('en-IN')+' km remaining':Math.abs(Math.round(x.kmLeft)).toLocaleString('en-IN')+' km overdue');
    if(x.daysLeft!==null)left.push(x.daysLeft>0?plural(x.daysLeft,'day')+' remaining':plural(Math.abs(x.daysLeft),'day')+' overdue');
    h+=`<div class="card"><div class="row1"><span class="title">${esc(x.r.type)}</span><span class="badge ${b}">${txt}</span></div>
      <div class="sub">${bits.join(' · ')||'no rule set'}${x.done?' · last: '+x.done.odo.toLocaleString('en-IN')+' km ('+fmtD(x.done.date)+')':' · not logged yet (counted since tracking began)'}
      ${left.length?'<br>'+left.join(' · '):''}</div>
      <div class="mini-actions"><button onclick="reminderForm('${x.r.id}')">Edit rule</button></div></div>`;
  });
  h+=`<button class="btn ghost small" onclick="reminderForm()">${ic('plus',16)} Add custom reminder</button>`;
  $('#view-reminders').innerHTML=h;
}
function renderDocs(){
  let h=subHeader('docs');
  if(!S.docs.length)h+=`<div class="empty" style="margin-bottom:12px">${ic('file',30)}No documents yet.<br>Track insurance, PUC (pollution cert), RC etc. You'll get an alert 30 days before expiry.</div>`;
  S.docs.forEach(d=>{
    const days=d.expiry?daysUntil(d.expiry):null;
    const b=days===null?'plain':{overdue:'bad',soon:'warn',ok:'good'}[docStatus(days)];
    h+=`<div class="card"><div class="row1"><span class="title">${esc(d.name)}</span>
      <span class="badge ${b}">${days===null?'—':docBadge(days)}</span></div>
      <div class="sub">Expires ${fmtD(d.expiry)}${d.notes?' · '+esc(d.notes):''}</div>
      <div class="mini-actions"><button onclick="docForm('${d.id}')">Edit</button><button onclick="delItem('docs','${d.id}')">Delete</button></div></div>`;
  });
  h+=`<button class="btn ghost small" onclick="docForm()">${ic('plus',16)} Add document</button>`;
  $('#view-docs').innerHTML=h;
}
function renderFullTank(){
  const {done,running}=fullTankTests(),km=n=>Math.round(n).toLocaleString('en-IN');
  let h=`${subHeader('fulltank')}
  <div class="hint" style="margin:0 0 14px">The most accurate way to measure mileage. <b>Fill the tank to the brim</b> (bike upright on the main stand, same pump if you can) and log it here. Ride as usual — log any top-ups in between as normal fills. Next time you fill to the brim, log it here too.
  Mileage = km between the two full fills ÷ petrol needed to fill it back up (plus any top-ups in between).</div>
  <button class="btn" onclick="fullTankForm()">${ic('fuel')} Log full-tank fill</button>`;
  const good=done.filter(t=>!oddKmpl(t.kmpl)); // flagged results (likely a missed fill) stay out of the summary
  if(good.length){
    const last=good[good.length-1],d=good.reduce((a,t)=>a+t.dist,0),l=good.reduce((a,t)=>a+t.litres,0);
    h+=`<div class="grid2" style="margin-bottom:14px">
      <div class="stat"><div class="v">${last.kmpl.toFixed(1)}<small> km/L</small></div><div class="l">Last test</div></div>
      <div class="stat"><div class="v">${(d/l).toFixed(1)}<small> km/L</small></div><div class="l">Average of ${plural(good.length,'test')}</div></div></div>`;
  }
  if(running){
    const so=odoDiff(fOdo(running),currentOdo());
    h+=`<div class="card"><div class="row1"><span class="title">Test in progress</span><span class="badge warn">${km(so)} km so far</span></div>
      <div class="sub">Tank filled to the brim on ${fmtD(running.date)} at ${km(running.odo)} km
      <br>Fill to the brim again and log it here to get your result.</div></div>`;
  }else if(!done.length){
    h+=`<div class="empty">${ic('fuel',30)}No full-tank tests yet.<br>Next time you fill the tank completely, log it with the button above to start one.</div>`;
  }
  if(done.length)h+=`<h2>Results</h2>`;
  [...done].reverse().forEach(t=>{
    const odd=oddKmpl(t.kmpl);
    h+=`<div class="card"><div class="row1"><span class="title">${fmtD(t.from.date)} → ${fmtD(t.to.date)}</span>
      <span class="badge ${odd?'warn':'good'}">${t.kmpl.toFixed(1)} km/L</span></div>
      <div class="sub">Ran ${km(t.dist)} km on ${t.litres.toFixed(2)} L · ${money2(t.costPerKm)}/km
      <br>${km(t.from.odo)} → ${km(t.to.odo)} km
      ${odd?`<br><b>This looks off — missed logging a fill in between? Edit the later fill and tick "Fresh start" to exclude it.</b>`:''}</div></div>`;
  });
  $('#view-fulltank').innerHTML=h;
}
function fullTankForm(id){
  const f=id?S.fuel.find(x=>x.id===id):null;
  // the full fill this one would complete (latest full fill before it)
  const prev=fuelSorted().filter(e=>isFull(e)&&e.odo&&(!f||e.id!==f.id)&&(!f||e.date<f.date||(e.date===f.date&&fOdo(e)<fOdo(f)))).pop();
  const lastOdo=currentMeterOdo();
  openSheet(f?'Edit full-tank fill':'Full-tank fill',`
    <div class="hint" style="margin:0 0 4px">${prev
      ?`Enter the litres it took to fill the tank <b>back to the brim</b> — this completes the test started on <b>${fmtD(prev.date)}</b> at ${prev.odo.toLocaleString('en-IN')} km.`
      :`This starts a test. Fill to the brim, enter the odometer and litres, then fill to the brim again some time later.`}</div>
    ${prev?`<div style="margin:12px 0 0">
      <label style="display:flex;align-items:flex-start;gap:10px;margin:0;font-size:13.5px;color:var(--text);line-height:1.5">
        <input type="checkbox" id="ft_fresh" ${f&&f.fresh?'checked':''} style="width:20px;height:20px;min-height:0;margin-top:1px;accent-color:var(--accent)">
        <span>Fresh start — I missed logging some fills since the last full tank. Start a new test from here instead.</span>
      </label></div>`:''}
    <div class="frow"><div><label>Date</label><input type="date" id="ft_date" value="${f?f.date:today()}"></div>
    <div><label>Odometer (km)</label><input type="number" min="0" inputmode="numeric" id="ft_odo" value="${f&&f.odo?f.odo:''}" placeholder="${lastOdo?'last known: '+lastOdo:'e.g. 24350'}"></div></div>
    <div class="frow"><div><label>Litres to fill it full</label><input type="number" min="0" step="0.01" inputmode="decimal" id="ft_litres" value="${f&&f.litres?f.litres:''}" placeholder="e.g. 9.85"></div>
    <div><label>Price per litre (${cur()})</label><input type="number" min="0" step="0.01" inputmode="decimal" id="ft_price" value="${f&&f.pricePerL?f.pricePerL:lastPrice()}"></div></div>
    <label>Petrol pump (optional)</label><input id="ft_station" value="${f?esc(f.station||''):''}" placeholder="e.g. IOCL Main Road">
    <label>Notes (optional)</label><input id="ft_notes" value="${f?esc(f.notes||''):''}">
  `,()=>{
    const odo=+$('#ft_odo').value||0,litres=+$('#ft_litres').value||0,price=+$('#ft_price').value||0,date=$('#ft_date').value||today();
    if(odo<0||litres<0||price<0){toast('Values can’t be negative');return false;}
    if(!odo){toast('Odometer is required for a full-tank test');return false;}
    if(!litres){toast('Enter the litres it took to fill the tank');return false;}
    if(!checkOdoDrop(odo,date,f&&f.id))return false;
    const rec={id:f?f.id:uid(),kind:'fill',full:true,date,odo,litres,pricePerL:price,
      fresh:!!($('#ft_fresh')&&$('#ft_fresh').checked),
      station:$('#ft_station').value.trim(),notes:$('#ft_notes').value.trim(),updatedAt:new Date().toISOString()};
    if(f)Object.assign(f,rec);else S.fuel.push(rec);
    save();renderAll();
    const t=fullTankTests().done.find(x=>x.to.id===rec.id);
    toast(t?`Full-tank mileage: ${t.kmpl.toFixed(1)} km/L`:'Test started — fill to the brim again later');
  });
}
function renderAppearance(){
  $('#view-appearance').innerHTML=`${subHeader('appearance')}
  <h2>Color theme</h2><div class="theme-pick">${THEMES.map(t=>`
    <button class="${(S.settings.theme||'classic')===t.id?'cur':''}" onclick="applyTheme('${t.id}')">
      <span class="theme-dots">${t.dots.map(d=>`<i style="background:${d}"></i>`).join('')}</span>${t.name}
    </button>`).join('')}</div>
  <div class="hint" style="margin-top:8px">More themes can be added as simple CSS files in the <b>themes/</b> folder — no code changes needed.</div>
  <h2>Home layout</h2><div class="theme-pick">${LAYOUTS.map(l=>`
    <button class="${(S.settings.homeLayout||'cluster')===l.id?'cur':''}" onclick="setLayout('${l.id}')">
      <span style="color:var(--accent)">${ic(l.icon,20)}</span>${l.name}
    </button>`).join('')}</div>
  <div class="hint" style="margin-top:8px">Changes the structure of the Home dashboard — independent of the color theme.</div>`;
}
function renderSettings(){
  $('#view-settings').innerHTML=`${subHeader('settings')}<div class="card">
    <label style="margin-top:0">Bike name</label><input id="set_name" value="${esc(S.settings.bikeName)}">
    <div class="frow"><div><label>Tank capacity (L)</label><input type="number" min="0" step="0.1" inputmode="decimal" id="set_tank" value="${S.settings.tankL}"></div>
    <div><label>Reserve capacity (L)</label><input type="number" min="0" step="0.1" inputmode="decimal" id="set_res" value="${S.settings.reserveL}"></div></div>
    <div class="frow"><div><label>Petrol price (${cur()}/L)</label><input type="number" min="0" step="0.01" inputmode="decimal" id="set_price" value="${S.settings.petrolPrice}"></div>
    <div><label>Odometer digits</label><select id="set_digits"><option value="5" ${S.settings.odoDigits==5?'selected':''}>5 (rolls at 99,999)</option><option value="6" ${S.settings.odoDigits==6?'selected':''}>6</option></select></div></div>
    <label>Currency symbol</label><input id="set_cur" value="${esc(S.settings.currency)}">
    <button class="btn small" style="margin-top:16px" onclick="saveSettings()">Save settings</button>
  </div>`;
}
function renderBackup(){
  $('#view-backup').innerHTML=`${subHeader('backup')}
  <div class="hint" style="margin:0 0 14px">Your data lives only on this device. Export a backup regularly — you can restore it on any other device (this is also how you move data to a future cloud backend).</div>
  <button class="btn ghost" onclick="exportJSON()">${ic('download')} Export backup (JSON)</button>
  <button class="btn ghost" onclick="exportCSV()">${ic('download')} Export CSV (for Excel)</button>
  <button class="btn ghost" onclick="$('#importFile').click()">${ic('database')} Restore from backup</button>
  <input type="file" id="importFile" accept=".json" style="display:none" onchange="importJSON(this)">
  <h2>Danger zone</h2>
  <button class="btn danger small" onclick="wipeAll()">Erase all data</button>`;
}
function saveSettings(){
  const tankL=+$('#set_tank').value||0,reserveL=+$('#set_res').value||0,price=+$('#set_price').value||0;
  if(tankL<0||reserveL<0||price<0){toast('Values can’t be negative');return;}
  if(tankL&&reserveL>=tankL){toast('Reserve must be less than tank capacity');return;}
  S.settings.bikeName=$('#set_name').value.trim()||'Bullet';
  S.settings.tankL=tankL;
  S.settings.reserveL=reserveL;
  S.settings.petrolPrice=price;
  S.settings.odoDigits=+$('#set_digits').value||5;
  S.settings.currency=$('#set_cur').value||'₹';
  save();renderAll();toast('Settings saved');
}
function reminderForm(id){
  const r=id?S.reminders.find(x=>x.id===id):null;
  const builtIn=r&&DEFAULT_REMINDERS.some(d=>d.id===r.id); // preset rules: rename/delete locked
  openSheet(r?'Edit reminder rule':'Add reminder',`
    <label>Name / maintenance type</label><input id="r_type" value="${r?esc(r.type):''}" placeholder="e.g. Fork oil" ${builtIn?'readonly':''}>
    ${r&&!builtIn?'<div class="hint">Log a service with this same name to reset the reminder.</div>':''}
    <div class="frow"><div><label>Every X km (0 = off)</label><input type="number" min="0" inputmode="numeric" id="r_km" value="${r?r.everyKm:''}"></div>
    <div><label>Every Y months (0 = off)</label><input type="number" min="0" inputmode="numeric" id="r_mo" value="${r?r.everyMonths:''}"></div></div>
    ${r&&!builtIn?`<button class="btn danger small" style="margin-top:14px" onclick="delReminder('${r.id}')">Delete this reminder</button>`:''}
  `,()=>{
    const type=$('#r_type').value.trim();
    if(!type){toast('Name is required');return false;}
    const rec={id:r?r.id:uid(),type,everyKm:+$('#r_km').value||0,everyMonths:+$('#r_mo').value||0};
    if(r)Object.assign(r,rec);else S.reminders.push(rec);
    save();renderAll();toast('Reminder saved');
  });
}
function delReminder(id){
  if(!confirm('Delete this reminder?'))return;
  S.reminders=S.reminders.filter(r=>r.id!==id);save();closeSheet();renderAll();toast('Reminder deleted');
}
function docForm(id){
  const d=id?S.docs.find(x=>x.id===id):null;
  openSheet(d?'Edit document':'Add document',`
    <label>Document</label><input id="d_name" value="${d?esc(d.name):''}" placeholder="e.g. Insurance / PUC / RC">
    <label>Expiry date</label><input type="date" id="d_exp" value="${d?(d.expiry||''):''}">
    <label>Notes (policy no. etc, optional)</label><input id="d_notes" value="${d?esc(d.notes||''):''}">
  `,()=>{
    const name=$('#d_name').value.trim();
    if(!name){toast('Name is required');return false;}
    const rec={id:d?d.id:uid(),name,expiry:$('#d_exp').value,notes:$('#d_notes').value.trim(),updatedAt:new Date().toISOString()};
    if(d)Object.assign(d,rec);else S.docs.push(rec);
    save();renderAll();toast('Document saved');
  });
}

/* ============ Backup ============ */
function download(name,text,mime){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([text],{type:mime}));
  a.download=name;a.style.display='none';
  document.body.appendChild(a);a.click();
  // revoking synchronously cancels the download in Firefox/Safari
  setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1000);
}
function exportJSON(){download('bullet-backup-'+today()+'.json',JSON.stringify(S,null,2),'application/json');toast('Backup downloaded');}
function exportCSV(){
  // "Odometer" = reading on the bike's meter; "Total km" = continuous km across odometer/cluster changes
  const rows=[['Category','Date','Odometer','Total km','Type/Name','Litres','Price/L','Cost','Notes']];
  S.fuel.forEach(f=>rows.push([isFull(f)?'Fuel: full-tank fill':entryKind(f)==='fill'?'Fuel: fill-up':'Fuel: reserve point',f.date,f.odo||'',f.odo?fOdo(f):'',f.station||'',f.litres||'',f.pricePerL||'',((f.litres||0)*(f.pricePerL||0)).toFixed(0),f.notes||'']));
  S.service.forEach(s=>rows.push(['Service',s.date,s.odo,trueOdo(s.odo,s.date),
    s.type+(s.type===METER_TYPE?(s.meterReset?` (new meter from ${s.newOdo||0})`:' (continues)'):''),'','',s.cost||0,s.notes||'']));
  S.trips.forEach(t=>{const c=tripCost(t);rows.push(['Trip',t.startDate,t.startOdo+(t.endOdo?('->'+t.endOdo):''),
    tripStart(t)+(t.endOdo?('->'+tripEnd(t)):''),t.name,'','',c.total,t.notes||''])});
  const csv=rows.map(r=>r.map(c=>'"'+String(c).replace(/"/g,'""')+'"').join(',')).join('\n');
  download('bullet-log-'+today()+'.csv',csv,'text/csv');toast('CSV downloaded');
}
function importJSON(inp){
  const file=inp.files[0];if(!file)return;
  const rd=new FileReader();
  rd.onload=()=>{
    try{
      const d=JSON.parse(rd.result);
      if(!d.settings||!Array.isArray(d.fuel))throw 0;
      S=migrate(d);save();applyTheme(S.settings.theme,true);renderAll();toast('Backup restored');
    }catch(e){toast('Invalid backup file');}
  };
  rd.readAsText(file);inp.value='';
}
function wipeAll(){
  if(confirm('Erase ALL data? Export a backup first if unsure.')){localStorage.removeItem(KEY);S=load();applyTheme(S.settings.theme,true);renderAll();toast('All data erased');}
}
function delItem(coll,id){
  if(!confirm('Delete this entry?'))return;
  S[coll]=S[coll].filter(x=>x.id!==id);save();renderAll();toast('Deleted');
}

/* ============ Sheet (modal) ============ */
let sheetSave=null,sheetReturnFocus=null;
function openSheet(title,body,onSave){
  sheetSave=onSave;
  sheetReturnFocus=document.activeElement;
  const sh=$('#sheet');
  sh.innerHTML=`<h3 id="sheetTitle">${title}</h3>${body}
    <button class="btn" style="margin-top:20px" onclick="trySave()">Save</button>
    <button class="btn ghost small" onclick="closeSheet()">Cancel</button>`;
  sh.scrollTop=0;
  $('#sheetWrap').classList.add('open');
  document.body.classList.add('sheet-open'); // stop the page behind from scrolling
  // focus the dialog itself (not the first input) so phones don't pop the keyboard on open
  try{sh.focus({preventScroll:true});}catch(e){}
}
function trySave(){if(sheetSave&&sheetSave()===false)return;closeSheet();}
function closeSheet(){
  $('#sheetWrap').classList.remove('open');$('#sheet').innerHTML='';sheetSave=null;
  document.body.classList.remove('sheet-open');
  if(sheetReturnFocus&&document.contains(sheetReturnFocus))try{sheetReturnFocus.focus({preventScroll:true});}catch(e){}
  sheetReturnFocus=null;
}
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&$('#sheetWrap').classList.contains('open'))closeSheet();
});

/* ============ Init ============ */
applyTheme(S.settings.theme||'classic',true);
if('serviceWorker' in navigator&&location.protocol.startsWith('http')){navigator.serviceWorker.register('sw.js').catch(()=>{});}
render('home');
