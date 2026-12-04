'use strict';
(function(root){
 const tracks=[
  {
    "title": "Jingle Bells · Cheerful Band",
    "artist": "Kevin MacLeod",
    "license": "CC BY 4.0",
    "page": "https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100889",
    "file": "jingle-bells-band.mp3",
    "url": "https://raw.githubusercontent.com/mayerwin/christmas-soundboard/60e242e735d37b87806a71c74446b5374c1c23bf/src/sounds/music/jingle-bells-cheerful-band.mp3"
  },
  {
    "title": "Jingle Bells · Electro Swing",
    "artist": "WSOS",
    "license": "CC0",
    "page": "https://wsos.app/music/jingle-bells-electro-swing",
    "file": "jingle-bells-electro-swing.m4a",
    "url": "https://wsos.app/media/music/jingle-bells-electro-swing.m4a"
  },
  {
    "title": "Deck the Halls B",
    "artist": "Kevin MacLeod",
    "license": "CC BY 4.0",
    "page": "https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100368",
    "file": "deck-the-halls.mp3",
    "url": "https://raw.githubusercontent.com/mayerwin/christmas-soundboard/60e242e735d37b87806a71c74446b5374c1c23bf/src/sounds/music/deck-the-halls-peppy.mp3"
  },
  {
    "title": "We Wish You a Merry Christmas",
    "artist": "Kevin MacLeod",
    "license": "CC BY 4.0",
    "page": "https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100369",
    "file": "we-wish-you.mp3",
    "url": "https://raw.githubusercontent.com/mayerwin/christmas-soundboard/60e242e735d37b87806a71c74446b5374c1c23bf/src/sounds/music/we-wish-you-a-merry-christmas-orchestral.mp3"
  }
];
 // V3.52: mastered audio files only, no oscillator-generated music.
 let audio=null,active=false,muted=false,playing=false,pending=false,track=0,epoch=0,remote=false,failed=0,notice='';
 try{muted=localStorage.getItem('sags.shuttle.music')==='off';}catch{}
 function label(){
  if(typeof document==='undefined')return;
  const b=document.getElementById('v349MusicToggle'),s=document.getElementById('v352Track'),a=document.getElementById('v352Credit'),cur=tracks[track];
  if(b){b.textContent=playing||pending?'♫ TẮT NHẠC':'♫ BẬT NHẠC';b.setAttribute('aria-pressed',String(playing));}
  if(s)s.textContent=notice||(pending?'Đang tải · ':'')+cur.title;
  if(a){a.href=cur.page;a.textContent=cur.artist+' · '+cur.license;}
 }
 function stop(){epoch++;pending=false;playing=false;if(audio){audio.pause();audio.onplaying=null;audio.onended=null;audio.onerror=null;}label();}
 function setup(){
  if(!audio){audio=new root.Audio();audio.preload='none';audio.volume=1;}
 }
 async function start(){
  if(!active||muted||playing||pending||document.hidden||!root.Audio)return;
  const run=++epoch;setup();pending=true;notice='';label();
  const current=tracks[track],src=remote?current.url:'./assets/holiday/music/'+current.file;
  audio.onplaying=()=>{if(run!==epoch)return;pending=false;playing=true;failed=0;label();};
  audio.onended=()=>{if(run===epoch)next(false);};
  audio.onerror=()=>{if(run===epoch)failure(run);};
  try{
   if(audio.getAttribute('src')!==src){audio.src=src;audio.load();}
   await audio.play();
   if(run===epoch){pending=false;playing=!audio.paused;label();}
  }catch(err){
   if(run!==epoch)return;
   pending=false;playing=false;
   if(err?.name==='NotAllowedError'||err?.name==='AbortError'){notice='Chạm BẬT NHẠC để phát';label();return;}
   failure(run);
  }
 }
 function failure(run){
  if(run!==epoch)return;
  stop();
  if(!active||muted)return;
  if(!remote){remote=true;start();return;}
  failed++;if(failed>=tracks.length){notice='Chưa tải được nhạc · bấm ĐỔI BÀI để thử lại';label();return;}
  track=(track+1)%tracks.length;remote=false;start();
 }
 function next(byUser=true){
  stop();track=(track+1)%tracks.length;remote=false;notice='';if(byUser){failed=0;muted=false;try{localStorage.setItem('sags.shuttle.music','on');}catch{}}
  label();start();
 }
 function unlock(e){
  if(!e.target?.closest?.('#v349ShuttleGreeting button')&&failed<tracks.length)start();
 }
 function enter(node){
  if(!node)return;
  if(!active){stop();track=0;remote=false;failed=0;notice='';if(audio){try{audio.currentTime=0;}catch{}}}
  active=true;
  if(!node.querySelector('#v349ShuttleGreeting')){
   const box=document.createElement('div');box.id='v349ShuttleGreeting';
   box.innerHTML='<div><strong><span class="v349-spark">✦</span> MERRY CHRISTMAS &amp; HAPPY NEW YEAR 2027</strong><small id="v352Track"></small><a id="v352Credit" target="_blank" rel="noopener noreferrer"></a></div><div class="v352-music-actions"><button type="button" id="v349MusicToggle" aria-pressed="false">♫ BẬT NHẠC</button><button type="button" id="v352NextTrack">⏭ ĐỔI BÀI</button></div>';
   node.prepend(box);
   box.querySelector('#v349MusicToggle').onclick=()=>{
    if(playing||pending){muted=true;stop();notice='Đã tắt nhạc';label();}
    else{muted=false;failed=0;start();}
    try{localStorage.setItem('sags.shuttle.music',muted?'off':'on');}catch{}
   };
   box.querySelector('#v352NextTrack').onclick=()=>next(true);
  }
  document.addEventListener('pointerdown',unlock);document.addEventListener('keydown',unlock);label();start();
 }
 function leave(){active=false;document.removeEventListener('pointerdown',unlock);document.removeEventListener('keydown',unlock);stop();}
 if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else if(active)start();});
 // GIF89a, self-contained: full data frame, then decorative header-only frames.
 // Keep fixed 9-bit LZW codes by resetting before the dictionary width increases.
 function lzw(pixels){
  const bytes=[];let bits=0,acc=0,next=258,dict=new Map();
  const put=code=>{acc|=code<<bits;bits+=9;while(bits>=8){bytes.push(acc&255);acc>>>=8;bits-=8;}};
  put(256);
  if(pixels.length){let prefix=pixels[0];
   for(let i=1;i<pixels.length;i++){
    const value=pixels[i],key=prefix*256+value,code=dict.get(key);
    if(code!==undefined){prefix=code;continue;}
    put(prefix);
    if(next<510){dict.set(key,next++);}else{put(256);dict=new Map();next=258;}
    prefix=value;
   }
   put(prefix);
  }
  put(257);if(bits)bytes.push(acc&255);return Uint8Array.from(bytes);
 }
 // Preserve precise brand colours and sample additional tones from the actual artwork.
 const brand=['F5F3EE','FFFFFF','103E35','10352F','182D2A','52665F','C3A16B','E9D8B5','D6DFD9','E8F1EB','FBF2E3','965C24','A33B40','FFF7E3','D6B77B','8F7950','000000'];
 const brandColors=brand.map(x=>[0,2,4].map(i=>parseInt(x.slice(i,i+2),16)));
 function paletteFor(rgba){
  const hist=new Uint32Array(32768);
  for(let i=0;i<rgba.length;i+=4){const k=(rgba[i]>>3)*1024+(rgba[i+1]>>3)*32+(rgba[i+2]>>3);hist[k]++;}
  const bins=[];for(let i=0;i<hist.length;i++)if(hist[i])bins.push(i);
  bins.sort((a,b)=>hist[b]-hist[a]);
  const colors=brandColors.map(x=>[...x]);
  for(let i=0;i<32;i++){const v=Math.round(i*255/31);colors.push([v,v,v]);}
  for(const k of bins){if(colors.length>=256)break;colors.push([Math.min(255,(k>>10)*8+4),Math.min(255,((k>>5)&31)*8+4),Math.min(255,(k&31)*8+4)]);}
  while(colors.length<256)colors.push([0,0,0]);return Uint8Array.from(colors.flat());
 }
 const palette=paletteFor(new Uint8Array());
 function indices(rgba,pal=palette){
  const p=new Uint8Array(rgba.length/4),cache=new Int16Array(32768).fill(-1),exact=new Map();
  for(let i=0;i<pal.length;i+=3)exact.set((pal[i]<<16)|(pal[i+1]<<8)|pal[i+2],i/3);
  for(let i=0,j=0;i<rgba.length;i+=4,j++){
   const r=rgba[i],g=rgba[i+1],b=rgba[i+2],rgb=(r<<16)|(g<<8)|b,hit=exact.get(rgb);
   if(hit!==undefined){p[j]=hit;continue;}
   const k=(r>>3)*1024+(g>>3)*32+(b>>3);let best=cache[k];
   if(best<0){
    let distance=Infinity;
    const rr=Math.min(255,(r>>3)*8+4),gg=Math.min(255,(g>>3)*8+4),bb=Math.min(255,(b>>3)*8+4);
    for(let n=0;n<pal.length;n+=3){const d=(rr-pal[n])**2+(gg-pal[n+1])**2+(bb-pal[n+2])**2;if(d<distance){distance=d;best=n/3;}}
    cache[k]=best;
   }
   p[j]=best;
  }return p;
 }
 function encoder(width,height,pal=palette){
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>65535||height>65535)throw Error('Kích thước GIF không hợp lệ.');
  const chunks=[],b=(...v)=>chunks.push(Uint8Array.from(v)),word=n=>[n&255,(n>>8)&255];
  b(71,73,70,56,57,97,...word(width),...word(height),247,0,0);chunks.push(pal);
  b(33,255,11,78,69,84,83,67,65,80,69,50,46,48,3,1,0,0,0);
  return {frame(pixels,w,h,x=0,y=0,delay=15){
   if(w*h!==pixels.length||x<0||y<0||x+w>width||y+h>height)throw Error('Khung GIF không hợp lệ.');
   b(33,249,4,4,...word(delay),0,0,44,...word(x),...word(y),...word(w),...word(h),0,8);
   const packed=lzw(pixels);for(let i=0;i<packed.length;i+=255){const part=packed.subarray(i,i+255);b(part.length);chunks.push(part);}b(0);
  },finish(){b(59);return new Blob(chunks,{type:'image/gif'});}};
 }
 async function makeGif(source,progress=()=>{}){
  const w=source.width,h=source.height;if(w*h>16000000)throw Error('Bảng quá dài để tạo GIF. Hãy xuất PDF.');
  const full=source.getContext('2d'),rgba=full.getImageData(0,0,w,h).data,pal=paletteFor(rgba),out=encoder(w,h,pal);
  out.frame(indices(rgba,pal),w,h,0,0,12);
  // Animate only the reserved fir ornament. No report text or number is repainted.
  const x=782,y=30,ww=184,hh=134,strip=document.createElement('canvas');strip.width=ww;strip.height=hh;
  const c=strip.getContext('2d',{willReadFrequently:true}),frames=32;
  for(let f=0;f<frames;f++){
   c.drawImage(source,x,y,ww,hh,0,0,ww,hh);
   for(let j=0;j<12;j++){
    const px=8+(j*47)%168,py=7+(j*29+f*3.75)%120;
    c.globalAlpha=.22+.55*(.5+.5*Math.sin((j*1.7+f/frames*Math.PI*2)));
    c.fillStyle='#FFF7E3';c.beginPath();c.arc(px,py,1+j%2,0,Math.PI*2);c.fill();
   }
   for(const [j,px,py] of [[0,92,13],[1,56,82],[2,127,102],[3,48,113]]){
    const a=.18+.82*(.5+.5*Math.cos(f/frames*Math.PI*2+j*1.6)),len=3+5*a;
    c.globalAlpha=a;c.strokeStyle='#E9D8B5';c.lineWidth=1.2;c.beginPath();c.moveTo(px-len,py);c.lineTo(px+len,py);c.moveTo(px,py-len);c.lineTo(px,py+len);c.stroke();
   }
   c.globalAlpha=1;out.frame(indices(c.getImageData(0,0,ww,hh).data,pal),ww,hh,x,y,12);
   progress(Math.round((f+1)/frames*100));await new Promise(resolve=>setTimeout(resolve,0));
  }
  return out.finish();
 }
 root.SagsShuttleFestiveV349={enter,leave,makeGif,_test:{lzw,indices,encoder,paletteFor,tracks}};
})(typeof window!=='undefined'?window:globalThis);
