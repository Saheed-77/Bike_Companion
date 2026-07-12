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
let S=load();
function load(){
  try{const d=JSON.parse(localStorage.getItem(KEY));if(d)return migrate(d);}catch(e){}
  return {settings:{bikeName:'Classic 350',tankL:13,reserveL:2.5,petrolPrice:105,currency:'₹',odoDigits:5,theme:'classic',homeLayout:'cluster'},
    fuel:[],trips:[],service:[],docs:[],reminders:JSON.parse(JSON.stringify(DEFAULT_REMINDERS))};
}
function migrate(d){
  d.settings=d.settings||{};d.settings.theme=d.settings.theme||'classic';
  d.settings.homeLayout=d.settings.homeLayout||'cluster';
  d.fuel=d.fuel||[];d.trips=d.trips||[];d.service=d.service||[];d.docs=d.docs||[];
  d.reminders=d.reminders&&d.reminders.length?d.reminders:JSON.parse(JSON.stringify(DEFAULT_REMINDERS));
  return d;
}
function save(){S.updatedAt=new Date().toISOString();localStorage.setItem(KEY,JSON.stringify(S));}
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);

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
 gauge:'<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>'
};
const ic=(n,s=20)=>`<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;
const cur=()=>S.settings.currency||'₹';
const money=n=>cur()+Number(n||0).toLocaleString('en-IN',{maximumFractionDigits:0});
const money2=n=>cur()+Number(n||0).toLocaleString('en-IN',{maximumFractionDigits:2});
const fmtD=d=>d?new Date(d).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}):'—';
const dT=s=>{const p=String(s).split('-');return p.length===3?new Date(+p[0],+p[1]-1,+p[2]).getTime():new Date(s).getTime();};
const today=()=>new Date().toISOString().slice(0,10);
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('show'),2200);}
function odoDiff(a,b){ // distance from odo a -> b handling rollover
  let d=b-a;
  if(d<0)d+=Math.pow(10,S.settings.odoDigits||5);
  return d;
}
function currentOdo(){
  let m=0;
  S.fuel.forEach(f=>m=Math.max(m,f.odo||0));
  S.trips.forEach(t=>m=Math.max(m,t.endOdo||0,t.startOdo||0));
  S.service.forEach(s=>m=Math.max(m,s.odo||0));
  return m;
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
    if(l)l.href='themes/'+name+'.css';
    setTimeout(()=>{try{
      const m=document.querySelector('meta[name="theme-color"]');
      if(m&&typeof getComputedStyle!=='undefined')m.content=getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()||'#0b0e12';
    }catch(e){}},150);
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
  const f=[...S.fuel].sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:((a.odo||1e15)-(b.odo||1e15)));
  let anchor=null,added=0;
  for(const e of f){
    if(entryKind(e)==='reserve'&&e.odo){anchor=e;added=e.litres||0;}
    else if(anchor&&entryKind(e)==='fill'){added+=e.litres||0;}
  }
  if(!anchor||added<=0)return null;
  const avg=avgMileage();
  if(!avg)return null;
  const km=odoDiff(anchor.odo,currentOdo());
  const rem=added-km/avg;
  return {fraction:Math.max(0,Math.min(1,rem/added)),remainingL:Math.max(0,rem),km};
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
function fuelSegments(){
  const f=[...S.fuel].sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:((a.odo||1e15)-(b.odo||1e15)));
  const segs=[];
  let anchor=null,L=0,cost=0,fills=0;
  for(const e of f){
    if(entryKind(e)==='fill'){
      if(anchor){L+=e.litres||0;cost+=(e.litres||0)*(e.pricePerL||0);fills++;}
      continue;
    }
    if(anchor&&e.odo&&!e.fresh){
      const dist=odoDiff(anchor.odo,e.odo);
      if(dist>0&&L>0)segs.push({from:anchor,to:e,dist,litres:L,fills,kmpl:dist/L,costPerKm:cost/dist});
    }
    anchor=e;
    L=e.litres||0;cost=(e.litres||0)*(e.pricePerL||0);fills=0;
  }
  return segs;
}
function segSel(btn){[...btn.parentNode.children].forEach(b=>b.classList.toggle('active',b===btn));}
function avgMileage(n=5){
  const segs=fuelSegments().slice(-n);
  if(!segs.length)return null;
  const d=segs.reduce((a,s)=>a+s.dist,0),l=segs.reduce((a,s)=>a+s.litres,0);
  return d/l;
}

/* ============ Reminders engine ============ */
function reminderStatus(){
  const now=new Date(),odo=currentOdo(),out=[];
  S.reminders.forEach(r=>{
    const done=S.service.filter(s=>s.type===r.type).sort((a,b)=>b.odo-a.odo||(b.date<a.date?-1:1))[0];
    let kmLeft=null,daysLeft=null;
    if(r.everyKm>0){
      const base=done?done.odo:0;
      kmLeft=(base+r.everyKm)-odo;
    }
    if(r.everyMonths>0&&done&&done.date){
      const due=new Date(done.date);due.setMonth(due.getMonth()+r.everyMonths);
      daysLeft=Math.ceil((due-now)/864e5);
    }
    let st='ok';
    if((kmLeft!==null&&kmLeft<=0)||(daysLeft!==null&&daysLeft<=0))st='overdue';
    else if((kmLeft!==null&&kmLeft<=300)||(daysLeft!==null&&daysLeft<=14))st='soon';
    out.push({r,done,kmLeft,daysLeft,st});
  });
  S.docs.forEach(d=>{
    if(!d.expiry)return;
    const daysLeft=Math.ceil((new Date(d.expiry)-now)/864e5);
    const st=daysLeft<=0?'overdue':daysLeft<=30?'soon':'ok';
    out.push({doc:d,daysLeft,st});
  });
  return out;
}

/* ============ Views ============ */
let CURRENT_TAB='home';
function switchTab(tab){
  CURRENT_TAB=tab;
  const fab=document.getElementById('fab');
  if(fab)fab.style.display=tab==='home'?'grid':'none'; // quick fuel log lives on Home
  const navTab=tab==='service'?'more':tab; // service lives under More now
  document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.tab===navTab));
  document.querySelectorAll('main section').forEach(s=>s.classList.toggle('active',s.id==='view-'+tab));
  render(tab);
  window.scrollTo(0,0);
}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>switchTab(b.dataset.tab));

function render(tab){
  $('#bikeName').textContent=S.settings.bikeName||'Bullet';
  const odo=currentOdo();
  $('#odoChip').textContent=odo?odo.toLocaleString('en-IN'):'—';
  if(tab==='home')renderHome();
  if(tab==='fuel')renderFuel();
  if(tab==='trips')renderTrips();
  if(tab==='stats')renderStats();
  if(tab==='service')renderService();
  if(tab==='more')renderMore();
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
  let svc=0,doc=0,worst='warn';
  alerts.forEach(a=>{if(a.doc)doc++;else svc++;if(a.st==='overdue')worst='bad';});
  const parts=[];
  if(svc)parts.push(`<span style="color:var(--${worst})" title="maintenance due">${ic('wrench',22)}</span>`);
  if(doc)parts.push(`<span style="color:var(--bad)" title="document expiring">${ic('file',22)}</span>`);
  parts.push(`<span class="badge ${worst==='bad'?'bad':'warn'}">${alerts.length} alert${alerts.length>1?'s':''}</span>`);
  return parts.join('');
}
function renderHome(){
  const segs=fuelSegments();
  const last=segs[segs.length-1];
  const avg=avgMileage();
  const odo=currentOdo();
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
      <button class="telltales" onclick="switchTab('more')" aria-label="${alerts.length?alerts.length+' alerts, tap for details':'all OK'}">
        ${alerts.length?ttIcons(alerts):'<span class="tt-n" title="All good — nothing due">N</span>'}
      </button>
      <div class="cluster-chips">
        <span class="chip">${last?money2(last.costPerKm)+' /km':'—'}</span>
        <span class="chip">${est?'~'+est.remainingL.toFixed(1)+' L in tank (est.)':'fuel est. — needs data'}</span>
      </div>
    </div>`;
  }else{
    h+=`<div class="grid2">
      <div class="stat"><div class="v">${last?last.kmpl.toFixed(1):'—'}<small> km/L</small></div><div class="l">Last mileage</div></div>
      <div class="stat"><div class="v">${avg?avg.toFixed(1):'—'}<small> km/L</small></div><div class="l">Average (last 5 fills)</div></div>
      <div class="stat"><div class="v">${odo?odo.toLocaleString('en-IN'):'—'}<small> km</small></div><div class="l">Odometer</div></div>
      <div class="stat"><div class="v">${last?money2(last.costPerKm):'—'}<small>${last?' /km':''}</small></div><div class="l">Running cost</div></div>
    </div>`;
  }
  if(alerts.length){
    h+=`<h2>${ic('alert',16)} Attention needed</h2>`;
    alerts.forEach(x=>{
      if(x.doc){
        h+=`<div class="card"><div class="row1"><span class="title">${esc(x.doc.name)}</span>
        <span class="badge ${x.st==='overdue'?'bad':'warn'}">${x.daysLeft<=0?'EXPIRED':x.daysLeft+' days left'}</span></div>
        <div class="sub">Expires ${fmtD(x.doc.expiry)}</div></div>`;
      }else{
        const bits=[];
        if(x.kmLeft!==null)bits.push(x.kmLeft<=0?Math.abs(Math.round(x.kmLeft)).toLocaleString('en-IN')+' km overdue':'in '+Math.round(x.kmLeft).toLocaleString('en-IN')+' km');
        if(x.daysLeft!==null)bits.push(x.daysLeft<=0?Math.abs(x.daysLeft)+' days overdue':'in '+x.daysLeft+' days');
        h+=`<div class="card"><div class="row1"><span class="title">${esc(x.r.type)}</span>
        <span class="badge ${x.st==='overdue'?'bad':'warn'}">${x.st==='overdue'?'OVERDUE':'DUE SOON'}</span></div>
        <div class="sub">${bits.join(' · ')}${x.done?' · last done at '+x.done.odo.toLocaleString('en-IN')+' km':' · never logged'}</div></div>`;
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
  const W=560,H=190,P=32;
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
  const list=[...S.fuel].sort((a,b)=>(a.date<b.date?1:-1)||((b.odo||0)-(a.odo||0)));
  let h=`<button class="btn" onclick="fuelForm()">${ic('fuel')} Log reserve / fill-up</button>
  <div class="hint" style="margin-bottom:14px">How it works: the moment the bike hits <b>reserve</b>, log the odometer (that's the anchor). Log every <b>fill-up</b> whenever it happens — right away, later that day, or after riding in reserve. Mileage = distance between two reserve points ÷ all petrol added in between.</div>`;
  if(!list.length)h+=`<div class="empty">${ic('fuel',30)}No entries yet.<br>Tap the button above the next time you hit reserve or fill petrol.</div>`;
  list.forEach(f=>{
    const seg=segByToId[f.id];
    const isFill=entryKind(f)==='fill';
    const title=isFill
      ?`${f.litres} L${f.odo?' · '+f.odo.toLocaleString('en-IN')+' km':''}`
      :`${f.odo.toLocaleString('en-IN')} km${f.litres?' · '+f.litres+' L':''}`;
    const odd=seg&&(seg.kmpl>60||seg.kmpl<15);
    const badge=isFill?`<span class="badge warn">fill-up</span>`
      :seg?`<span class="badge ${odd?'warn':'good'}">${seg.kmpl.toFixed(1)} km/L</span>`
      :f.fresh?`<span class="badge plain">fresh start</span>`
      :`<span class="badge plain">reserve · awaiting next</span>`;
    h+=`<div class="card">
      <div class="row1"><span class="title">${title}</span>${badge}</div>
      <div class="sub">${fmtD(f.date)}${f.litres?' · '+money2(f.pricePerL)+'/L · '+money(f.litres*f.pricePerL):''}${f.station?' · '+esc(f.station):''}
      ${seg?`<br>Ran ${seg.dist.toLocaleString('en-IN')} km on ${seg.litres.toFixed(1)} L${seg.fills?` across ${seg.fills+((seg.from.litres||0)>0?1:0)} fill${seg.fills>1?'s':''}`:''} · ${money2(seg.costPerKm)}/km`:''}
      ${odd?`<br><b>This looks off — missed logging a fill? Edit this entry and tick "Fresh start" to exclude it.</b>`:''}${f.notes?'<br>'+esc(f.notes):''}</div>
      <div class="mini-actions"><button onclick="fuelForm('${f.id}')">Edit</button><button onclick="delItem('fuel','${f.id}')">Delete</button></div>
    </div>`;
  });
  $('#view-fuel').innerHTML=h;
}
function fuelForm(id){
  const f=id?S.fuel.find(x=>x.id===id):null;
  const lastOdo=currentOdo();
  const isRes=f?entryKind(f)==='reserve':true;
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
    <label>Odometer (km)</label><input type="number" inputmode="numeric" id="f_odo" value="${f&&f.odo?f.odo:''}" placeholder="${lastOdo?'last known: '+lastOdo:'e.g. 24350'}">
    <div class="frow"><div><label>Litres filled</label><input type="number" step="0.01" inputmode="decimal" id="f_litres" value="${f&&f.litres?f.litres:''}" placeholder="e.g. 10"></div>
    <div><label>Price per litre (${cur()})</label><input type="number" step="0.01" inputmode="decimal" id="f_price" value="${f&&f.pricePerL?f.pricePerL:S.settings.petrolPrice||''}"></div></div>
    <label>Petrol pump (optional)</label><input id="f_station" value="${f?esc(f.station||''):''}" placeholder="e.g. IOCL Main Road">
    <label>Notes (optional)</label><input id="f_notes" value="${f?esc(f.notes||''):''}">
  `,()=>{
    const odo=+$('#f_odo').value||0,litres=+$('#f_litres').value||0,price=+$('#f_price').value||0;
    const kind=$('#f_seg button.active').dataset.v;
    if(kind==='reserve'&&!odo){toast('Note the odometer when you hit reserve');return false;}
    if(kind==='fill'&&!litres){toast('Litres are required for a fill-up');return false;}
    const rec={id:f?f.id:uid(),kind,date:$('#f_date').value||today(),odo,litres,pricePerL:price,
      fresh:kind==='reserve'&&$('#f_fresh').checked,
      station:$('#f_station').value.trim(),notes:$('#f_notes').value.trim(),updatedAt:new Date().toISOString()};
    if(f){delete f.atReserve;Object.assign(f,rec);}else S.fuel.push(rec);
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
  const list=[...S.trips].sort((a,b)=>(a.startDate<b.startDate?1:-1));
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
function tripDist(t){return t.endOdo&&t.startOdo?odoDiff(t.startOdo,t.endOdo):0;}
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
  const t0=t.startOdo,t1=t.startOdo+d;
  let litres=0,cost=0,covered=0,used=0;
  for(const g of fuelSegments()){
    const g0=g.from.odo,g1=g.from.odo+g.dist;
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
    <div class="frow"><div><label>Start odometer</label><input type="number" inputmode="numeric" id="t_so" value="${t?t.startOdo:(currentOdo()||'')}"></div>
    <div><label>End odometer</label><input type="number" inputmode="numeric" id="t_eo" value="${t?(t.endOdo||''):''}" placeholder="fill after return"></div></div>
    <label>Fuel cost override (${cur()}, optional)</label><input type="number" inputmode="numeric" id="t_fc" value="${t&&t.fuelCost?t.fuelCost:''}">
    <div class="hint">Leave empty (recommended) — the app calculates the fuel the trip actually <b>burned</b> from your reserve-to-reserve mileage. Note: petrol you pay for during a tour isn't the same as petrol the tour consumed (a full tank on the last day is mostly for the weeks after).</div>
    <div class="frow"><div><label>Food (${cur()})</label><input type="number" inputmode="numeric" id="t_food" value="${t&&t.food?t.food:''}"></div>
    <div><label>Toll/parking (${cur()})</label><input type="number" inputmode="numeric" id="t_toll" value="${t&&t.toll?t.toll:''}"></div></div>
    <div class="frow"><div><label>Stay (${cur()})</label><input type="number" inputmode="numeric" id="t_stay" value="${t&&t.stay?t.stay:''}"></div>
    <div><label>Misc (${cur()})</label><input type="number" inputmode="numeric" id="t_misc" value="${t&&t.misc?t.misc:''}"></div></div>
    <label>Notes (optional)</label><textarea id="t_notes" rows="2">${t?esc(t.notes||''):''}</textarea>
  `,()=>{
    const name=$('#t_name').value.trim();
    if(!name){toast('Give the trip a name');return false;}
    const rec={id:t?t.id:uid(),name,place:$('#t_place').value.trim(),
      startDate:$('#t_sd').value||today(),endDate:$('#t_ed').value,
      startOdo:+$('#t_so').value||0,endOdo:+$('#t_eo').value||0,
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
  S.fuel.forEach(f=>{if(f.odo&&f.date)pts.push({date:f.date,odo:f.odo})});
  S.trips.forEach(t=>{if(t.startOdo&&t.startDate)pts.push({date:t.startDate,odo:t.startOdo});if(t.endOdo)pts.push({date:t.endDate||t.startDate,odo:t.endOdo});});
  S.service.forEach(s=>{if(s.odo&&s.date)pts.push({date:s.date,odo:s.odo})});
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
  const first=new Date(tl[0].t),now=new Date();
  const months=[];
  let y=first.getFullYear(),m=first.getMonth(),guard=0;
  while((y<now.getFullYear()||(y===now.getFullYear()&&m<=now.getMonth()))&&guard++<240){
    const start=new Date(y,m,1).getTime(),end=new Date(y,m+1,1).getTime();
    const dist=Math.max(0,Math.round(odoAt(tl,end)-odoAt(tl,start)));
    let litres=0,fcost=0,scost=0,tspend=0;
    S.fuel.forEach(f=>{const t=dT(f.date);if(t>=start&&t<end){litres+=f.litres||0;fcost+=(f.litres||0)*(f.pricePerL||0);}});
    S.service.forEach(s=>{const t=dT(s.date);if(t>=start&&t<end)scost+=s.cost||0;});
    S.trips.forEach(tr=>{const t=dT(tr.startDate);if(t>=start&&t<end)tspend+=tripCost(tr).total;});
    months.push({y,m,dist,litres,fuelCost:Math.round(fcost),svcCost:scost,tripSpend:tspend,kmpl:litres>0?dist/litres:null});
    m++;if(m>11){m=0;y++;}
  }
  return months;
}
const monLabel=(y,m)=>new Date(y,m,1).toLocaleDateString('en-IN',{month:'short',year:'2-digit'});
function statsBarChart(ms){
  const pts=ms.slice(-12);
  if(pts.length<2)return '';
  const W=560,H=170,P=28;
  const vals=pts.map(x=>x.fuelCost+x.svcCost);
  const max=Math.max(...vals,1);
  const bw=(W-2*P)/pts.length;
  const bars=pts.map((x,i)=>{
    const v=vals[i],bh=Math.max(v>0?3:0,(H-2*P-16)*v/max);
    const bx=P+i*bw+bw*0.18,by=H-P-bh;
    return `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${(bw*0.64).toFixed(1)}" height="${bh.toFixed(1)}" rx="3" style="fill:var(--accent)" opacity="${(0.45+0.55*v/max).toFixed(2)}"/>
    <text x="${(P+i*bw+bw/2).toFixed(1)}" y="${H-P+13}" text-anchor="middle" font-size="9" style="fill:var(--faint)">${monLabel(x.y,x.m).split(' ')[0]}</text>
    ${v?`<text x="${(P+i*bw+bw/2).toFixed(1)}" y="${(by-4).toFixed(1)}" text-anchor="middle" font-size="9" style="fill:var(--muted)">${v>=1000?(v/1000).toFixed(1)+'k':v}</text>`:''}`;
  }).join('');
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto" role="img" aria-label="Monthly spend (fuel + service) bar chart">${bars}</svg>`;
}
function priceTrendChart(){
  const fills=[...S.fuel].filter(f=>f.litres>0&&f.pricePerL>0).sort((a,b)=>a.date<b.date?-1:1).slice(-15);
  if(fills.length<2)return '';
  const W=560,H=150,P=30;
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
  if(tourKmpl&&overall){
    h+=`<h2>Touring vs overall</h2><div class="grid2">
      <div class="stat"><div class="v">${tourKmpl.toFixed(1)}<small> km/L</small></div><div class="l">On tour trips (${tKm.toLocaleString('en-IN')} km)</div></div>
      <div class="stat"><div class="v">${overall.toFixed(1)}<small> km/L</small></div><div class="l">Overall average</div></div>
    </div>`;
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
  const list=[...S.service].sort((a,b)=>(a.date<b.date?1:-1)||(b.odo-a.odo));
  let h=`<button class="btn" onclick="serviceForm()">${ic('wrench')} Log service / part change</button>`;
  if(list.length){
    const spend=list.reduce((a,s)=>a+(s.cost||0),0);
    h+=`<div class="grid2" style="margin-bottom:14px">
      <div class="stat"><div class="v">${list.length}</div><div class="l">Records</div></div>
      <div class="stat"><div class="v">${money(spend)}</div><div class="l">Total maintenance spend</div></div></div>`;
  }else h+=`<div class="empty">${ic('wrench',30)}No service records yet.<br>Log engine oil changes, tire changes and services here — reminders are calculated from these.</div>`;
  list.forEach(s=>{
    h+=`<div class="card">
      <div class="row1"><span class="title">${esc(s.type)}</span><span class="badge plain">${s.odo?s.odo.toLocaleString('en-IN')+' km':''}</span></div>
      <div class="sub">${fmtD(s.date)}${s.cost?' · '+money(s.cost):''}${s.shop?' · '+esc(s.shop):''}${s.notes?'<br>'+esc(s.notes):''}</div>
      <div class="mini-actions"><button onclick="serviceForm('${s.id}')">Edit</button><button onclick="delItem('service','${s.id}')">Delete</button></div>
    </div>`;
  });
  $('#view-service').innerHTML=h;
}
function serviceForm(id){
  const s=id?S.service.find(x=>x.id===id):null;
  const opts=SERVICE_TYPES.map(t=>`<option ${s&&s.type===t?'selected':''}>${t}</option>`).join('');
  openSheet(s?'Edit record':'Log service / part change',`
    <label>What was done</label><select id="s_type">${opts}</select>
    <div class="frow"><div><label>Date</label><input type="date" id="s_date" value="${s?s.date:today()}"></div>
    <div><label>Odometer (km)</label><input type="number" inputmode="numeric" id="s_odo" value="${s?s.odo:''}" placeholder="${currentOdo()||''}"></div></div>
    <div class="frow"><div><label>Cost (${cur()})</label><input type="number" inputmode="numeric" id="s_cost" value="${s&&s.cost?s.cost:''}"></div>
    <div><label>Workshop (optional)</label><input id="s_shop" value="${s?esc(s.shop||''):''}"></div></div>
    <label>Notes — brand, grade, part details (optional)</label><input id="s_notes" value="${s?esc(s.notes||''):''}" placeholder="e.g. Motul 15W50, MRF Nylogrip">
  `,()=>{
    const odo=+$('#s_odo').value;
    if(!odo){toast('Odometer reading is required');return false;}
    const rec={id:s?s.id:uid(),type:$('#s_type').value,date:$('#s_date').value||today(),odo,
      cost:+$('#s_cost').value||0,shop:$('#s_shop').value.trim(),notes:$('#s_notes').value.trim(),updatedAt:new Date().toISOString()};
    if(s)Object.assign(s,rec);else S.service.push(rec);
    save();renderAll();toast('Service record saved');
  });
}

/* ============ More: themes, reminders, docs, settings, backup ============ */
function renderMore(){
  let h=`<h2>Appearance</h2><div class="theme-pick">${THEMES.map(t=>`
    <button class="${(S.settings.theme||'classic')===t.id?'cur':''}" onclick="applyTheme('${t.id}')">
      <span class="theme-dots">${t.dots.map(d=>`<i style="background:${d}"></i>`).join('')}</span>${t.name}
    </button>`).join('')}</div>
  <div class="hint" style="margin-top:8px">More themes can be added as simple CSS files in the <b>themes/</b> folder — no code changes needed.</div>
  <h2>Home layout</h2><div class="theme-pick">${LAYOUTS.map(l=>`
    <button class="${(S.settings.homeLayout||'cluster')===l.id?'cur':''}" onclick="setLayout('${l.id}')">
      <span style="color:var(--accent)">${ic(l.icon,20)}</span>${l.name}
    </button>`).join('')}</div>
  <div class="hint" style="margin-top:8px">Changes the structure of the Home dashboard — independent of the color theme.</div>
  <h2>Maintenance</h2>
  <button class="btn ghost" onclick="switchTab('service')">${ic('wrench')} Service history & records</button>
  <h2>Maintenance reminders</h2><div class="hint" style="margin-bottom:10px">Reminders are due X km / Y months after the last logged service of that type.</div>`;
  reminderStatus().filter(x=>x.r).forEach(x=>{
    const b=x.st==='overdue'?'bad':x.st==='soon'?'warn':'good';
    const txt=x.st==='overdue'?'OVERDUE':x.st==='soon'?'DUE SOON':'OK';
    const bits=[];
    if(x.r.everyKm>0)bits.push('every '+x.r.everyKm.toLocaleString('en-IN')+' km');
    if(x.r.everyMonths>0)bits.push('every '+x.r.everyMonths+' mo');
    h+=`<div class="card"><div class="row1"><span class="title">${esc(x.r.type)}</span><span class="badge ${b}">${txt}</span></div>
      <div class="sub">${bits.join(' · ')||'no rule set'}${x.done?' · last: '+x.done.odo.toLocaleString('en-IN')+' km ('+fmtD(x.done.date)+')':' · never logged'}
      ${x.kmLeft!==null?'<br>'+(x.kmLeft>0?Math.round(x.kmLeft).toLocaleString('en-IN')+' km remaining':Math.abs(Math.round(x.kmLeft)).toLocaleString('en-IN')+' km overdue'):''}</div>
      <div class="mini-actions"><button onclick="reminderForm('${x.r.id}')">Edit rule</button></div></div>`;
  });
  h+=`<button class="btn ghost small" onclick="reminderForm()" style="margin-bottom:8px">${ic('plus',16)} Add custom reminder</button>`;
  h+=`<h2>Documents (expiry alerts)</h2>`;
  if(!S.docs.length)h+=`<div class="hint" style="margin-bottom:10px">Track insurance, PUC (pollution cert), RC etc. You'll get an alert 30 days before expiry.</div>`;
  S.docs.forEach(d=>{
    const days=d.expiry?Math.ceil((new Date(d.expiry)-new Date())/864e5):null;
    const b=days===null?'plain':days<=0?'bad':days<=30?'warn':'good';
    h+=`<div class="card"><div class="row1"><span class="title">${esc(d.name)}</span>
      <span class="badge ${b}">${days===null?'—':days<=0?'EXPIRED':days+' days'}</span></div>
      <div class="sub">Expires ${fmtD(d.expiry)}${d.notes?' · '+esc(d.notes):''}</div>
      <div class="mini-actions"><button onclick="docForm('${d.id}')">Edit</button><button onclick="delItem('docs','${d.id}')">Delete</button></div></div>`;
  });
  h+=`<button class="btn ghost small" onclick="docForm()" style="margin-bottom:8px">${ic('plus',16)} Add document</button>`;
  h+=`<h2>Settings</h2><div class="card">
    <label>Bike name</label><input id="set_name" value="${esc(S.settings.bikeName)}">
    <div class="frow"><div><label>Tank capacity (L)</label><input type="number" step="0.1" id="set_tank" value="${S.settings.tankL}"></div>
    <div><label>Reserve capacity (L)</label><input type="number" step="0.1" id="set_res" value="${S.settings.reserveL}"></div></div>
    <div class="frow"><div><label>Petrol price (${cur()}/L)</label><input type="number" step="0.01" id="set_price" value="${S.settings.petrolPrice}"></div>
    <div><label>Odometer digits</label><select id="set_digits"><option value="5" ${S.settings.odoDigits==5?'selected':''}>5 (rolls at 99,999)</option><option value="6" ${S.settings.odoDigits==6?'selected':''}>6</option></select></div></div>
    <label>Currency symbol</label><input id="set_cur" value="${esc(S.settings.currency)}">
    <button class="btn small" style="margin-top:14px" onclick="saveSettings()">Save settings</button>
  </div>`;
  h+=`<h2>Backup & data</h2><div class="card">
    <div class="hint" style="margin:0 0 12px">Your data lives only on this device. Export a backup regularly — you can restore it on any other device (this is also how you move data to a future cloud backend).</div>
    <div class="mini-actions" style="margin:0">
      <button onclick="exportJSON()">Export backup (JSON)</button>
      <button onclick="exportCSV()">Export CSV</button>
      <button onclick="$('#importFile').click()">Restore backup</button>
    </div>
    <input type="file" id="importFile" accept=".json" style="display:none" onchange="importJSON(this)">
    <button class="btn danger small" style="margin-top:12px" onclick="wipeAll()">Erase all data</button>
  </div>`;
  $('#view-more').innerHTML=h;
}
function saveSettings(){
  S.settings.bikeName=$('#set_name').value.trim()||'Bullet';
  S.settings.tankL=+$('#set_tank').value||0;
  S.settings.reserveL=+$('#set_res').value||0;
  S.settings.petrolPrice=+$('#set_price').value||0;
  S.settings.odoDigits=+$('#set_digits').value||5;
  S.settings.currency=$('#set_cur').value||'₹';
  save();renderAll();toast('Settings saved');
}
function reminderForm(id){
  const r=id?S.reminders.find(x=>x.id===id):null;
  openSheet(r?'Edit reminder rule':'Add reminder',`
    <label>Name / maintenance type</label><input id="r_type" value="${r?esc(r.type):''}" placeholder="e.g. Fork oil" ${r&&SERVICE_TYPES.includes(r.type)?'readonly':''}>
    <div class="frow"><div><label>Every X km (0 = off)</label><input type="number" inputmode="numeric" id="r_km" value="${r?r.everyKm:''}"></div>
    <div><label>Every Y months (0 = off)</label><input type="number" inputmode="numeric" id="r_mo" value="${r?r.everyMonths:''}"></div></div>
    ${r&&!SERVICE_TYPES.includes(r.type)?`<button class="btn danger small" style="margin-top:14px" onclick="delReminder('${r.id}')">Delete this reminder</button>`:''}
  `,()=>{
    const type=$('#r_type').value.trim();
    if(!type){toast('Name is required');return false;}
    const rec={id:r?r.id:uid(),type,everyKm:+$('#r_km').value||0,everyMonths:+$('#r_mo').value||0};
    if(r)Object.assign(r,rec);else S.reminders.push(rec);
    save();renderAll();toast('Reminder saved');
  });
}
function delReminder(id){S.reminders=S.reminders.filter(r=>r.id!==id);save();closeSheet();renderAll();toast('Reminder deleted');}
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
  a.download=name;a.click();URL.revokeObjectURL(a.href);
}
function exportJSON(){download('bullet-backup-'+today()+'.json',JSON.stringify(S,null,2),'application/json');toast('Backup downloaded');}
function exportCSV(){
  const rows=[['Category','Date','Odometer','Type/Name','Litres','Price/L','Cost','Notes']];
  S.fuel.forEach(f=>rows.push([entryKind(f)==='fill'?'Fuel: fill-up':'Fuel: reserve point',f.date,f.odo||'',f.station||'',f.litres||'',f.pricePerL||'',((f.litres||0)*(f.pricePerL||0)).toFixed(0),f.notes||'']));
  S.service.forEach(s=>rows.push(['Service',s.date,s.odo,s.type,'','',s.cost||0,s.notes||'']));
  S.trips.forEach(t=>{const c=tripCost(t);rows.push(['Trip',t.startDate,t.startOdo+(t.endOdo?('->'+t.endOdo):''),t.name,'','',c.total,t.notes||''])});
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
  if(confirm('Erase ALL data? Export a backup first if unsure.')){localStorage.removeItem(KEY);S=load();renderAll();toast('All data erased');}
}
function delItem(coll,id){
  if(!confirm('Delete this entry?'))return;
  S[coll]=S[coll].filter(x=>x.id!==id);save();renderAll();toast('Deleted');
}

/* ============ Sheet (modal) ============ */
let sheetSave=null;
function openSheet(title,body,onSave){
  sheetSave=onSave;
  $('#sheet').innerHTML=`<h3>${title}</h3>${body}
    <button class="btn" style="margin-top:20px" onclick="trySave()">Save</button>
    <button class="btn ghost small" onclick="closeSheet()">Cancel</button>`;
  $('#sheetWrap').classList.add('open');
}
function trySave(){if(sheetSave&&sheetSave()===false)return;closeSheet();}
function closeSheet(){$('#sheetWrap').classList.remove('open');$('#sheet').innerHTML='';sheetSave=null;}

/* ============ Init ============ */
applyTheme(S.settings.theme||'classic',true);
if('serviceWorker' in navigator&&location.protocol.startsWith('http')){navigator.serviceWorker.register('sw.js').catch(()=>{});}
render('home');
