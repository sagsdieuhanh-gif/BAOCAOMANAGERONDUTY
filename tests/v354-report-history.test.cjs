'use strict';
const assert=require('node:assert/strict');require('../v354-report-history.js');const h=globalThis.SagsReportHistoryV354;
const p=(a,d)=>({arrival_count:a,departure_count:d,flights:[{sta_min:60,std_min:90}]});
const s=[{service_date:'2026-11-28',revision:1,payload:p(20,20)},{service_date:'2026-11-28',revision:2,payload:p(22,22)},{service_date:'2026-12-04',revision:1,payload:p(30,30)},{service_date:'2026-12-05',revision:1,payload:p(100,100)}];
const service=(f,n)=>f.sta_min<n+30&&f.std_min>n;
const hist=h.summarize('2026-12-05',s,[{service_date:'2026-11-28',equipment_id:'A',issue_status:'REPAIR'},{service_date:'2026-12-04',equipment_id:'A',issue_status:'REPAIR'}],[{service_date:'2026-11-28',unit:'KTS',status:'CONFIRMED',confirmed_at:'ok'},{service_date:'2026-12-04',unit:'KTS',status:'CONFIRMED',confirmed_at:'ok'}],service);
assert.equal(hist.list.length,7);assert.equal(hist.list[0].total,44);assert.equal(hist.list[1].total,undefined);assert.equal(hist.list[6].total,60);
const x=h.insights(hist,{arrivals:30,departures:30,rows:[{sta_min:60,std_min:90}],equipmentIssues:[{equipment_id:'A',issue_status:'REPAIR'}]},service);
assert.equal(x.days,2);assert.equal(x.average,52);assert.ok(x.production.includes('2/7'));assert.ok(x.gse.includes('A (2 ngày)'));assert.ok(x.peak.includes('2/2'));
const snap=h.snapshot({c:{date:'2026-12-05',revision:1,author:'ĐH',rows:[1]},weekly:x,topics:[]});assert.equal(snap.c.rows,undefined);assert.equal(snap.weekly.average,52);
console.log('PASS seven previous dates only, L2 precedence, missing not zero, recurrence and archive data');

const bad=h.safeHours({slots:[{hour:'<img>',ia:'<img>',id:3,da:4,dd:5}],verified:'<script>',peak:[],unverified:[]});assert.deepEqual(bad.slots[0],{hour:0,ia:0,id:3,da:4,dd:5});assert.equal(bad.verified,0);
