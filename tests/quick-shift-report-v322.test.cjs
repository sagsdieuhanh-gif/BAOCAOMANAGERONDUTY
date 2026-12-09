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
