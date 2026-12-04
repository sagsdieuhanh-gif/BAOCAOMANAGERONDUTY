'use strict';
(function(root){
 const dayShift=(d,n)=>{const x=new Date(d+'T00:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};
 const fmt=d=>d.slice(8,10)+'/'+d.slice(5,7);
 const clock=n=>String(Math.floor(n/60)%24).padStart(2,'0')+':'+String(n%60).padStart(2,'0')+(n>=1440?' (+1)':'');
 const numeric=x=>Number.isInteger(x)&&x>=0;
 const count=(p,k)=>numeric(p?.[k])?p[k]:numeric(p?.totals?.[k])?p.totals[k]:null;
 function summarize(day,snapshots,issues,plans,services){
  const dates=Array.from({length:7},(_,i)=>dayShift(day,i-7)),list=[];
  for(const date of dates){
   const s=snapshots.filter(x=>x.service_date===date&&[1,2].includes(x.revision)).sort((a,b)=>b.revision-a.revision)[0],p=s?.payload;
   if(!p||!Array.isArray(p.flights)||!p.flights.length){list.push({date});continue;}
   const arrivals=count(p,'arrival_count'),departures=count(p,'departure_count');
   const windows=Array.from({length:60},(_,i)=>p.flights.filter(f=>services(f,i*30)).length);
   const max=Math.max(...windows),peak=max?windows.indexOf(max)*30:null;
   list.push({date,revision:s.revision,arrivals,departures,total:arrivals!=null&&departures!=null?arrivals+departures:null,peak,max,windows});
  }
  const issueDays=new Map(),confirmed=new Set(plans.filter(x=>x.unit==='KTS'&&x.status==='CONFIRMED'&&x.confirmed_at).map(x=>x.service_date));
  for(const x of issues){
   if(!dates.includes(x.service_date)||!confirmed.has(x.service_date)||!x.equipment_id||x.issue_status==='RETURNED')continue;
   const k=String(x.equipment_id).trim().toUpperCase();if(!k)continue;
   if(!issueDays.has(k))issueDays.set(k,new Set());issueDays.get(k).add(x.service_date);
  }
  return {dates,list,issueDays:[...issueDays].map(([id,ds])=>({id,dates:[...ds].sort()}))};
 }
 function insights(history,current,services){
  if(!history)return null;
  const rows=history.list.filter(x=>x.total!=null),n=rows.length,total=current.arrivals+current.departures;
  const average=n?rows.reduce((a,x)=>a+x.total,0)/n:null;
  const same=rows.find(x=>x.date===history.dates[0]);
  const num=x=>x.toLocaleString('vi-VN',{maximumFractionDigits:1});
  const delta=x=>x===0?'bằng':x>0?'cao hơn '+num(x)+' lượt so với':'thấp hơn '+num(-x)+' lượt so với';
  const production=n?'Lịch đã lưu '+n+'/7 ngày trước; bình quân '+num(average)+' lượt/ngày. Ngày này dự kiến '+total+' lượt, '+delta(total-average)+' bình quân'+(same?'; '+delta(total-same.total)+' cùng thứ tuần trước ('+fmt(same.date)+', '+same.total+' lượt)':'')+'.':'Chưa có lịch sử đủ số liệu sản lượng để so sánh.';
  const cur=Array.from({length:60},(_,i)=>(current.rows||[]).filter(f=>services(f,i*30)).length),max=Math.max(...cur),idx=cur.indexOf(max),past=history.list.filter(x=>Array.isArray(x.windows));
  const comparable=past.filter(x=>max>0&&x.windows[idx]>=max);
  const peak=max&&past.length?'Khung '+clock(idx*30)+'–'+clock(idx*30+30)+' dự kiến '+max+' hồ sơ phục vụ đồng thời; '+comparable.length+'/'+past.length+' ngày có lịch lưu đạt từ mức này trở lên tại cùng khung. '+(comparable.length>=2?'ĐH rà lại phân bổ nhân lực và GSE tại khung này theo lịch mới.':'ĐH kiểm tra riêng mức tải của ngày mới, không áp dụng máy móc lịch cũ.'):'Chưa đủ lịch có giờ phục vụ để đối chiếu cao điểm.';
  const today=new Set((current.equipmentIssues||[]).filter(x=>x.issue_status!=='RETURNED').map(x=>String(x.equipment_id||'').trim().toUpperCase()));
  const repeat=history.issueDays.filter(x=>x.dates.length>=2&&today.has(x.id));
  const gse=repeat.length?'Thiết bị hiện còn được báo hạn chế và đã xuất hiện nhiều ngày trong tuần: '+repeat.slice(0,5).map(x=>x.id+' ('+x.dates.length+' ngày)').join('; ')+'. PVSĐ xác nhận lại khả dụng và phương án thay thế trước cao điểm.':'Không xác định được thiết bị lặp lại đủ căn cứ từ nguồn ngày hiện tại và lịch sử đã xác nhận.';
  return {production,peak,gse,days:n,average,list:history.list.map(({windows,...x})=>x)};
 }
 async function load(db,day,services){
  const from=dayShift(day,-7),before=day;
  const [s,i,p]=await Promise.all([
   db.from('ops_forecast_snapshots').select('service_date,revision,payload').gte('service_date',from).lt('service_date',before),
   db.from('ops_gse_issues').select('service_date,equipment_id,issue_status').gte('service_date',from).lt('service_date',before),
   db.from('ops_unit_forecasts').select('service_date,unit,status,confirmed_at').eq('unit','KTS').gte('service_date',from).lt('service_date',before)
  ]);
  if(s.error||i.error||p.error)throw Error((s.error||i.error||p.error).message);
  return summarize(day,s.data||[],i.data||[],p.data||[],services);
 }
 function safeHours(hours){
  if(!hours||!Array.isArray(hours.slots))return null;
  const n=x=>Number.isInteger(x)&&x>=0&&x<=10000?x:0;
  return {slots:hours.slots.slice(0,24).map((r,i)=>({hour:i,ia:n(r?.ia),id:n(r?.id),da:n(r?.da),dd:n(r?.dd)})),
   peak:(Array.isArray(hours.peak)?hours.peak:[]).slice(0,24).map(x=>({label:String(x?.label||'').slice(0,40),total:n(x?.total)})),verified:n(hours.verified),
   unverified:Array.from({length:Array.isArray(hours.unverified)?Math.min(hours.unverified.length,10000):0},()=>null)};
 }
 function snapshot(data){
  const keys=['alerts','summary','comparison','keyPoints','topics','peakRows','coord','staffByShift','quickReports','recommendation','weekly'];
  const out={c:{date:data.c.date,revision:data.c.revision===2?2:1,author:data.c.author}};
  for(const key of keys)if(data[key]!==undefined)out[key]=data[key];
  const hours=safeHours(data.operational?.hours);if(hours)out.operational={hours};
  return JSON.parse(JSON.stringify(out));
 }
 async function save(db,data){
  const record=snapshot(data),raw=JSON.stringify(record);
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw)))).map(n=>n.toString(16).padStart(2,'0')).join('');
  const row={service_date:record.c.date,revision:record.c.revision,content_hash:hash,report_data:record};
  const {error}=await db.from('ops_report_history').upsert(row,{onConflict:'service_date,revision,content_hash',ignoreDuplicates:true});
  if(error)throw Error(error.message);
  const check=await db.from('ops_report_history').select('id').eq('service_date',row.service_date).eq('revision',row.revision).eq('content_hash',hash).maybeSingle();
  if(check.error||!check.data)throw Error(check.error?.message||'Chưa xác nhận lưu lịch sử');
  return check.data.id;
 }
 async function list(db,day){
  const {data,error}=await db.from('ops_report_history').select('id,service_date,revision,saved_at').gte('service_date',dayShift(day,-7)).lte('service_date',day).order('saved_at',{ascending:false}).limit(500);
  if(error)throw Error(error.message);
  const unique=new Map();for(const x of data||[]){const k=x.service_date+'|'+x.revision;if(!unique.has(k))unique.set(k,x);}
  return [...unique.values()].sort((a,b)=>b.service_date.localeCompare(a.service_date)||b.revision-a.revision);
 }
 async function read(db,id){
  const {data,error}=await db.from('ops_report_history').select('report_data').eq('id',id).maybeSingle();
  if(error||!data?.report_data)throw Error(error?.message||'Không tìm thấy bản lưu');
  return snapshot(data.report_data);
 }
 root.SagsReportHistoryV354={load,insights,summarize,snapshot,save,list,read,dayShift,safeHours};
})(typeof window!=='undefined'?window:globalThis);
