'use strict';
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright-core');
const cmd=process.env.CHROME_BIN||['/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium','/opt/google/chrome/chrome'].find(x=>fs.existsSync(x));
const html=fs.readFileSync('bao-cao-nhanh-ca-truc.html');
const server=http.createServer((req,res)=>{if(req.url!=='/bao-cao-nhanh-ca-truc.html'){res.writeHead(404);res.end();return}res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(html)});
(async()=>{await new Promise(ok=>server.listen(0,'127.0.0.1',ok));let browser;
try{browser=await chromium.launch({executablePath:cmd,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
 const ctx=await browser.newContext({viewport,acceptDownloads:true,locale:'vi-VN',timezoneId:'Asia/Ho_Chi_Minh'});
 const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));
 await p.goto('http://127.0.0.1:'+server.address().port+'/bao-cao-nhanh-ca-truc.html');
 assert.ok((await p.locator('header').innerText()).includes('V1.0'));
 await p.evaluate(()=>{let r=blank();r.date='2026-12-09';r.reporter='QA - DỮ LIỆU MÔ PHỎNG';r.items.forEach((x,i)=>x.status=ITEMS[i][2][0]);r.criteria.forEach(x=>x.result='Phù hợp');load(r)});
 for(const full of [false,true]){
 const target=full?'#pngFull':'#pngQuick';
 if(full)await p.locator('nav [data-tab="preview"]').click();
 await p.locator(target).click();
 await p.locator('#imageReady').waitFor({state:'visible'});
 await p.waitForFunction(full=>!exportBusy&&document.getElementById('imagePreview').naturalWidth===1440&&document.getElementById('imageDownload').download.includes(full?'_DAY_DU_':'_NHANH_'),full);
 const download=await Promise.all([p.waitForEvent('download',{timeout:15000}),p.locator('#imageDownload').click()]).then(x=>x[0]);
 const name=download.suggestedFilename();assert.ok(name.endsWith('.png'));assert.ok(name.includes(full?'_DAY_DU_':'_NHANH_'));
 const bytes=fs.readFileSync(await download.path());assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.ok(bytes.length>1000);
 await p.waitForFunction(()=>!exportBusy);
 }
 assert.deepEqual(errors,[]);
 await ctx.close();
 }
 console.log('V1.0 actual Chromium PNG download and preview: desktop and mobile PASS');
}finally{if(browser)await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
