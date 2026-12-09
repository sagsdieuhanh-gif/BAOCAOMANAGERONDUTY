'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('bao-cao-nhanh-ca-truc.html','utf8');
const workspace=fs.readFileSync('v300-workspace.js','utf8');
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
assert.equal(scripts.length,1,'Expected single self-contained app script');
new vm.Script(scripts[0][1],{filename:'bao-cao-nhanh-ca-truc.html'});
for(const id of ['companyLogo','date','shift','reporter','items','criteria','progress','save','json','pngQuick','chooseDisk','reconnectDisk','disconnectDisk','png','pngFull','xlsx','print','txt','import','backup','csv','historyView']){
  assert.equal([...html.matchAll(new RegExp('id="'+id+'"','g'))].length,1,'Missing/duplicate id '+id);
}
for(const tab of ['editor','forecast','preview','history'])assert.ok(html.includes('data-tab="'+tab+'"'));
assert.ok(html.includes('data:image/png;base64,'));
assert.ok(html.includes('class="disk-settings"'));
assert.ok(workspace.includes("data-v300-command=\"quick-shift-report\""));
assert.ok(workspace.includes("window.open('./bao-cao-nhanh-ca-truc.html','_blank','noopener,noreferrer')"));
assert.ok(workspace.includes("const shiftColumn="),'Detailed PVSĐ staffing must be preserved');
assert.ok(fs.readFileSync('.github/workflows/pages.yml','utf8').includes('cp index.html bao-cao-nhanh-ca-truc.html'));
console.log('Quick shift report: source, controls, logo, route, publish staging passed');

(async()=>{
 const part=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
 const write=new Function(part('async function writeExport(','async function persistExport(')+';return writeExport;')();
 const records=[];
 const fake={name:'BAO_CAO_NHANH_CA_TRUC',queryPermission:async()=> 'granted',getDirectoryHandle:async(folder,opt)=>{
   assert.equal(opt.create,true);records.push(folder);
   return {getFileHandle:async(name,opt)=>{assert.equal(opt.create,true);return {createWritable:async()=>({write:async data=>assert.equal(data,'test'),close:async()=>records.push(name)})}}};
 }};
 for(const [dir,name] of [['ANH_BAO_CAO','a.png'],['EXCEL','b.xlsx'],['PDF','c.pdf'],['JSON','d.json']])assert.equal(await write(fake,dir,name,'test'),fake.name+' / '+dir+' / '+name);
 assert.equal(records.length,8);
 await assert.rejects(write({...fake,queryPermission:async()=> 'denied'},'JSON','x.json','test'),/Cần cấp lại quyền/);
 const pdf=new Function(part('function pdfFromJpegs(','async function reportPDF(')+';return pdfFromJpegs;')();
 const output=await pdf([{width:1440,height:1000,data:Uint8Array.from([255,216,255,217])},{width:1440,height:800,data:Uint8Array.from([255,216,255,217])}]).arrayBuffer();
 const bytes=Buffer.from(output),str=bytes.toString('latin1');assert.ok(str.startsWith('%PDF-1.4'));assert.ok(str.includes('/Count 2'));
 const offset=Number(str.match(/startxref\n(\d+)\n%%EOF/)[1]);assert.equal(str.slice(offset,offset+4),'xref');
 assert.ok(html.includes('id="exportFiles"'));assert.ok(html.includes('id="pdfFile"'));assert.ok(html.includes('a.textContent=\'Tải lại\''));
 console.log('V32.3: folder write, denied permissions, PDF object structure and retry link verified');
})().catch(e=>{console.error(e);process.exitCode=1});
