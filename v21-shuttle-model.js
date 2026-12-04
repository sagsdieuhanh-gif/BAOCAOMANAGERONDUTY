/* v2.1 Shuttle direction, schedule defaults, and cross-midnight normalization */
(function(root){
 const defaults=[
  {direction:'NHA_CXR',departure_min:420,label:'07:00'},
  {direction:'NHA_CXR',departure_min:1050,label:'17:30'},
  {direction:'NHA_CXR',departure_min:1170,label:'19:30'},
  {direction:'CXR_NHA',departure_min:990,label:'16:30'},
  {direction:'CXR_NHA',departure_min:1110,label:'18:30'},
  {direction:'CXR_NHA',departure_min:1560,label:'02:00'},
  {direction:'CXR_NHA',departure_min:1935,label:'08:15'}
 ];
 const directionLabel={NHA_CXR:'NHA → CXR · XE ĐI LÀM',CXR_NHA:'CXR → NHA · XE VỀ'};
 function clock(min){
  if(!Number.isInteger(min)||min<0||min>=2880)return '—';
  const wall=String(Math.floor(min/60)%24).padStart(2,'0')+':'+String(min%60).padStart(2,'0');
  // Official route times are presented as HH:MM only. Preserve their stored
  // 24h offset for the service day and backend; do not leak (+1) into UI.
  if(defaults.some(x=>x.departure_min===min))return wall;
  return wall+(min>=1440?' (+1)':'');
 }
 function parseClock(value,dayAfter=false){
  const m=String(value??'').match(/^(\d{2}):(\d{2})$/);
  if(!m)return null;
  const hour=Number(m[1]),minute=Number(m[2]);
  if(hour>23||minute>59)return null;
  return hour*60+minute+(dayAfter?1440:0);
 }
 function suggestVehicles(rawCount){
  const people=Number(rawCount);
  if(!Number.isSafeInteger(people)||people<0||people>5000) return null;
  if(people===0)return {people,seats:0,spare:0,count:0,n29:0,n45:0,
    units:[],short:'KHÔNG CẦN XE',label:'KHÔNG CẦN XE',details:'0 người'};
  let best=null;
  for(let n45=0;n45<=Math.ceil(people/45);n45++){
   for(let n29=0;n29<=Math.ceil(people/29);n29++){
    const count=n45+n29,seats=45*n45+29*n29,spare=seats-people;
    if(!count||spare<0)continue;
    // Use the fewest coaches, avoid combinations with 2+ small coaches
    // when one 45C+29C can cover the same headcount, then minimize spare
    // capacity. 50 people => 45C+29C, not 2x29C or 2x45C.
    const excessiveSmall=n29>1?1:0,priorSmall=best?.n29>1?1:0;
    if(!best||count<best.count||
       count===best.count&&excessiveSmall<priorSmall||
       count===best.count&&excessiveSmall===priorSmall&&spare<best.spare||
       count===best.count&&excessiveSmall===priorSmall&&spare===best.spare&&n45>best.n45){
      best={people,count,seats,spare,n29,n45};
    }
   }
  }
  const units=[...(best.n45?[{seats:45,quantity:best.n45}]:[]),
    ...(best.n29?[{seats:29,quantity:best.n29}]:[])];
  const combo=units.map(x=>(x.quantity>1?x.quantity+'×':'')+x.seats+'C').join(' + ');
  return {...best,units,short:combo,
    label:best.count===1?(best.n29?'29 CHỖ':'45 CHỖ'):best.count+' XE: '+combo,
    details:best.seats+' ghế · dư '+best.spare+' ghế'};
 }
 function isDefault(direction,minute){return defaults.some(x=>x.direction===direction&&x.departure_min===minute)}
 // Sort by actual chronological departure within the service date + following day.
 // CXR_NHA: 16:30 → 18:30 → 02:00 (next day) → 08:15 (next day).
 // 08:30 is NOT a scheduled departure; 08:15 belongs to the following day.
 // Store the existing 1560 / 1935 minute keys unchanged.
 function compareSlots(a,b){
  const directions={NHA_CXR:0,CXR_NHA:1};
  const dir=(directions[a.direction]??2)-(directions[b.direction]??2);
  if(dir)return dir;
  const time=Number(a.departure_min)-Number(b.departure_min);
  if(time)return time;
  return Number(a.line_no||0)-Number(b.line_no||0);
 }
 function order(records){return [...records].sort(compareSlots);}
 function isNextDay(min){return Number(min)>=1440;}
 function dayLabel(min){return isNextDay(min)?'NGÀY HÔM SAU':'TRONG NGÀY';}
 // Derived rule: do not write or overwrite historical user confirmations.
 function qaItDefaults(date,records=[],additional=[]){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date||''))return [...records];
  const dt=new Date(date+'T00:00:00Z');
  if(!Number.isFinite(dt.getTime())||dt.toISOString().slice(0,10)!==date)return [...records];
  const quantity=dt.getUTCDay()===0?1:4,out=[...records],slots=new Map();
  const key=(direction,minute,line)=>direction+'|'+minute+'|'+line;
  for(const x of [...defaults,...records,...additional]){
   const direction=x.direction,minute=Number(x.departure_min),line=Number(x.line_no||0);
   if(!['NHA_CXR','CXR_NHA'].includes(direction)||!Number.isInteger(minute)||minute<0||minute>2879||!Number.isInteger(line)||line<0||line>12||(direction==='CXR_NHA'&&minute===510))continue;
   slots.set(key(direction,minute,line),{direction,departure_min:minute,line_no:line});
   if(line>0)slots.set(key(direction,minute,0),{direction,departure_min:minute,line_no:0});
  }
  const stored=new Set(out.filter(x=>x.unit==='QA_IT').map(x=>key(x.direction,Number(x.departure_min),Number(x.line_no||0))));
  for(const x of slots.values()){
   if(stored.has(key(x.direction,x.departure_min,x.line_no)))continue;
   const regular=x.line_no===0&&((x.direction==='NHA_CXR'&&x.departure_min===420)||(x.direction==='CXR_NHA'&&x.departure_min===990));
   out.push({...x,service_date:date,unit:'QA_IT',quantity:regular?quantity:0,is_custom:x.line_no>0||!isDefault(x.direction,x.departure_min),rule_default:true});
  }
  return out;
 }
 root.SagsShuttleModel={qaItDefaults,defaults,directionLabel,clock,parseClock,isDefault,isNextDay,dayLabel,compareSlots,order,suggestVehicles};
})(typeof window!=='undefined'?window:globalThis);
