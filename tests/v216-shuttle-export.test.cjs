'use strict';
const assert=require('node:assert/strict');
(async()=>{
 await import('../v21-shuttle-model.js');
 await import('../v21-shuttle-export.js');
 await import('../v349-shuttle-festive.js');
 const encoder=globalThis.SagsShuttleFestiveV349._test.encoder;
 globalThis.SagsShuttleFestiveV349.makeGif=async()=>{const gif=encoder(2,2);gif.frame(new Uint8Array(4),2,2);gif.frame(new Uint8Array(4).fill(5),2,2);return gif.finish();};
 const messages=[], clicks=[], statuses={status:{textContent:''},preview:{innerHTML:'',replaceChildren(){}},day:{value:'2026-10-30'}};
 globalThis.unit='DH';globalThis.me={id:'test'};globalThis.alert=m=>messages.push(m);
 globalThis.Image=class{
   constructor(){this.naturalWidth=240;this.naturalHeight=158;}
   set src(v){this._src=v;if(this.onload)this.onload();}
   get src(){return this._src;}
 };
 const ctx={};
 for(const m of ['beginPath','moveTo','lineTo','quadraticCurveTo','closePath','fill','stroke','fillRect','strokeRect','drawImage','save','restore','translate','arc','bezierCurveTo','setLineDash','fillText','rect','clip'])ctx[m]=()=>{};
 ctx.createLinearGradient=()=>({addColorStop(){}});
 let created=0;
 globalThis.document={
   getElementById:id=>id==='day'?statuses.day:id==='v21ShuttleExportStatus'?statuses.status:id==='v21ShuttlePreview'?statuses.preview:null,
   querySelectorAll:()=>[],
   createElement:tag=>{
     if(tag==='canvas'){created++;return {width:0,height:0,getContext:()=>ctx,toBlob:(fn,type)=>fn(new Blob([Buffer.from([0x89,0x50,0x4e,0x47])],{type}))};}
     if(tag==='a')return {href:'',download:'',click(){clicks.push(this.download)},remove(){}};
     if(tag==='img')return {src:'',className:'',alt:''};
     return {appendChild(){},className:'',textContent:''};
   },
   body:{appendChild(){}}
 };
 let sent=0,botReady=true;globalThis.confirm=()=>true;
 globalThis.sb={
   functions:{invoke:async(name,{body})=>{assert.equal(name,'sags-shuttle-zalo');if(body.action==='status')return {data:{ok:true,ready:botReady,group_name:botReady?'NHÓM XE GIAO CA':null},error:null};assert.equal(body.get('action'),'send');assert.equal(body.get('service_date'),'2026-10-30');assert.equal(body.get('confirm_group'),'NHÓM XE GIAO CA');assert.equal(body.get('file').type,'image/gif');sent++;return {data:{ok:true,message_id:'mock'},error:null};}},
   from:table=>({
     select:()=>({eq:async()=>({data:table==='ops_shift_transport_v2'?[]:[],error:null})})
   })
 };
 const realSetTimeout=globalThis.setTimeout;
 globalThis.setTimeout=fn=>{fn();return 0};
 try{
   await globalThis.SagsShuttleExport.exportFile('gif');
   assert.deepEqual(messages,[],'GIF export must succeed');
   assert.ok(clicks.some(x=>x.endsWith('.gif')),'GIF must trigger download');
   assert.ok(statuses.status.textContent.includes('Đã tạo GIF'),'GIF status must acknowledge creation');
   await globalThis.SagsShuttleExport.exportFile('zalo');assert.equal(sent,1);assert.ok(statuses.status.textContent.includes('ĐÃ GỬI ZALO'));assert.equal(clicks.length,1,'Zalo sends without a local download');
   globalThis.confirm=()=>false;await globalThis.SagsShuttleExport.exportFile('zalo');assert.equal(sent,1,'Cancelled confirmation must not send');
   botReady=false;await globalThis.SagsShuttleExport.exportFile('zalo');assert.equal(sent,1);assert.equal(clicks.length,2,'Unconfigured bot must fall back to original GIF download');assert.ok(statuses.status.textContent.includes('Mở Zalo Web hoặc Zalo PC'));
   globalThis.SagsOfficeExportV29={exportCanvasPdf:()=>({bytes:2600,pages:1})};
   await globalThis.SagsShuttleExport.exportFile('pdf');
   assert.deepEqual(messages,[],'PDF must use in-app exporter without CDN');
   assert.ok(statuses.status.textContent.includes('Đã tạo PDF'),'PDF must acknowledge creation');
   assert.ok(created>=2,'Both exports must build the transport chart');
 }finally{globalThis.setTimeout=realSetTimeout;}
 console.log('PASS shuttle animated GIF Blob download and PDF handoff without premature rejection');
})().catch(e=>{console.error(e);process.exitCode=1;});