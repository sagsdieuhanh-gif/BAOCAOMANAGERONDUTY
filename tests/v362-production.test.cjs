'use strict';
const assert=require('node:assert/strict');require('../v362-production.js');const api=globalThis.SagsProductionV362;
const p={arrival_count:1,departure_count:2,flights:[{arrival:'VJ1',departure:'VJ2',arrival_route:'HAN-CXR',departure_route:'CXR-ICN',aircraft_type:'A330',sta_min:300,std_min:480,arrival_raw_no:'VJ1',departure_raw_no:'##VJ2'},{departure:'9G3',departure_route:'CXR-SGN',aircraft_type:'A321',std_min:1500,departure_raw_no:'9G3',departure_pax:180}]};
const a=api.summarize(p);assert.deepEqual(a.totals,[1,1,0,1]);assert.equal(a.table.CHT[3],1);assert.equal(a.table.VJ[0],1);assert.equal(a.wideCounts[3],1);assert.equal(a.lastD.time,1500);assert.equal(a.paxAvg,180);assert.equal(api.dateshift('2026-12-10',-7),'2026-12-03');
const old=JSON.parse(JSON.stringify(p));delete old.flights[0].arrival_raw_no;assert.equal(api.summarize(old).table.VJ[0],null);
assert.throws(()=>api.summarize({...p,departure_count:3}),/không khớp/);
console.log('PASS production report per-leg route, charter, midnight, old unknown, exact dates and source reconciliation');

const seq=Array.from({length:11},(_,i)=>api.planningBooking(api.dateshift('2026-12-10',i)));assert.equal(new Set(seq).size,11);assert.ok(seq.every(x=>x>=75&&x<=85));assert.equal(api.planningBooking('2026-12-10'),seq[0]);assert.notEqual(api.planningBooking('2026-12-21'),seq[10]);assert.equal(api.bookingText(a,'2026-12-10'),'- Booking các chuyến bay QN đi trung bình 180 khách/chuyến, tương ứng load khách khoảng '+seq[0]+'% config.');assert.ok(api.bookingNote(a).includes('chưa xác nhận'));assert.ok(api.bookingText(a,'2026-12-10').includes('180 khách/chuyến'));assert.ok(!api.bookingText({...a,totals:[1,0,0,2]},'2026-12-10').includes('%'));assert.throws(()=>api.planningBooking('2026-02-31'));

assert.equal(api.movementText({d:39},{d:26},'2026-12-09'),'- Tổng số chuyến bay tăng 13 chuyến so với hôm nay 08/12.');assert.equal(api.movementText({d:26},{d:39},'2026-12-09'),'- Tổng số chuyến bay giảm 13 chuyến so với hôm nay 08/12.');assert.ok(api.bookingText({...a,paxAvg:null},'2026-12-10').includes('— khách/chuyến'));assert.ok(!api.bookingText(a,'2026-12-10').includes('giả định'));

assert.equal(api.message('2026-12-10'),'BÁO CÁO BAN TGĐ VÀ THỦ TRƯỞNG CÁC ĐƠN VỊ, ĐIỀU HÀNH XIN GỬI LỊCH BAY DỰ KIẾN NGÀY MAI 10/12/2026 TẠI CXR SO SÁNH VỚI LỊCH BAY HÔM NAY 09/12/2026:');assert.ok(api.message('2027-01-01').endsWith('31/12/2026:'));assert.ok(api.message('2028-03-01').endsWith('29/02/2028:'));assert.throws(()=>api.message('2026-02-31'));
