'use strict';
(function(root){
 // Public-domain melodies: Jingle Bells and Auld Lang Syne, synthesized locally.
 const songs=[[[64,1],[64,1],[64,2],[64,1],[64,1],[64,2],[64,1],[67,1],[60,1.5],[62,.5],[64,4],[65,1],[65,1],[65,1.5],[65,.5],[65,1],[64,1],[64,1],[64,.5],[64,.5],[62,1],[62,1],[64,1],[62,2],[67,2],[64,1],[64,1],[64,2],[64,1],[64,1],[64,2],[64,1],[67,1],[60,1.5],[62,.5],[64,4]],[[60,1],[65,1.5],[65,.5],[65,1],[69,1],[67,1.5],[65,.5],[67,1],[69,1],[65,1.5],[65,.5],[69,1],[72,1],[74,3],[74,1],[72,1.5],[69,.5],[69,1],[65,1],[67,1.5],[65,.5],[67,1],[69,1],[65,1.5],[62,.5],[62,1],[60,1],[65,3]]];
 let audio,gain,timer,active=false,playing=false,muted=false,epoch=0,track=0;
 try{muted=localStorage.getItem('sags.shuttle.music')==='off';}catch{}
 function label(){const b=document.getElementById('v349MusicToggle');if(b){b.textContent=playing?'♫ TẮT NHẠC':'♫ BẬT NHẠC';b.setAttribute('aria-pressed',String(playing));}}
 function stop(){epoch++;playing=false;clearTimeout(timer);if(gain&&audio){try{gain.gain.setValueAtTime(0,audio.currentTime);gain.disconnect();}catch{}}gain=null;label();}
 function play(run){
  if(!active||muted||run!==epoch||!gain)return;
  const i=track++%2,beat=i?.46:.34;let at=audio.currentTime+.05;
  for(const [pitch,d] of songs[i]){
   const osc=audio.createOscillator(),env=audio.createGain(),len=d*beat;
   osc.type='sine';osc.frequency.value=440*2**((pitch-69)/12);
   env.gain.setValueAtTime(0,at);env.gain.linearRampToValueAtTime(.14,at+.02);env.gain.exponentialRampToValueAtTime(.001,at+len*.88);
   osc.connect(env);env.connect(gain);osc.start(at);osc.stop(at+len);at+=len;
  }
  timer=setTimeout(()=>play(run),Math.max(100,(at-audio.currentTime+.8)*1000));
 }
 async function start(){
  if(!active||muted||playing||document.hidden)return;
  const Audio=root.AudioContext||root.webkitAudioContext;if(!Audio)return;
  const run=++epoch;
  try{
   if(!audio)audio=new Audio();if(audio.state!=='running')await audio.resume();
   if(run!==epoch||!active||muted||document.hidden||audio.state!=='running')return;
   gain=audio.createGain();gain.gain.value=.23;gain.connect(audio.destination);playing=true;label();play(run);
  }catch{}
 }
 function unlock(e){if(!e.target?.closest?.('#v349MusicToggle'))start();}
 function enter(node){
  if(!node)return;active=true;
  if(!node.querySelector('#v349ShuttleGreeting')){
   const box=document.createElement('div');box.id='v349ShuttleGreeting';
   box.innerHTML='<div><strong><span class="v349-spark">✦</span> MERRY CHRISTMAS &amp; HAPPY NEW YEAR 2027</strong><small>Chúc các đơn vị một mùa lễ an lành, khai thác an toàn!</small></div><button type="button" id="v349MusicToggle" aria-pressed="false">♫ BẬT NHẠC</button>';
   node.prepend(box);box.querySelector('button').onclick=()=>{if(playing){muted=true;stop();}else{muted=false;start();}try{localStorage.setItem('sags.shuttle.music',muted?'off':'on');}catch{}};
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
 const colors=[];for(let r=0;r<6;r++)for(let g=0;g<6;g++)for(let b=0;b<6;b++)colors.push(r*51,g*51,b*51);
 for(let i=0;i<40;i++){const v=Math.round(i*255/39);colors.push(v,v,v);}
 const palette=Uint8Array.from(colors);
 function indices(rgba){const p=new Uint8Array(rgba.length/4);for(let i=0,j=0;i<rgba.length;i+=4,j++){
  const r=rgba[i],g=rgba[i+1],b=rgba[i+2],a=Math.round(r/51)*51,c=Math.round(g/51)*51,d=Math.round(b/51)*51;
  const avg=(r+g+b)/3,k=Math.round(avg*39/255),grey=Math.round(k*255/39);
  p[j]=(r-grey)**2+(g-grey)**2+(b-grey)**2<(r-a)**2+(g-c)**2+(b-d)**2?216+k:(a/51)*36+(c/51)*6+d/51;
 }return p;}
 function encoder(width,height){
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>65535||height>65535)throw Error('Kích thước GIF không hợp lệ.');
  const chunks=[],b=(...v)=>chunks.push(Uint8Array.from(v)),word=n=>[n&255,(n>>8)&255];
  b(71,73,70,56,57,97,...word(width),...word(height),247,0,0);chunks.push(palette);
  b(33,255,11,78,69,84,83,67,65,80,69,50,46,48,3,1,0,0,0);
  return {frame(pixels,w,h,x=0,y=0,delay=15){
   if(w*h!==pixels.length||x<0||y<0||x+w>width||y+h>height)throw Error('Khung GIF không hợp lệ.');
   b(33,249,4,4,...word(delay),0,0,44,...word(x),...word(y),...word(w),...word(h),0,8);
   const packed=lzw(pixels);for(let i=0;i<packed.length;i+=255){const part=packed.subarray(i,i+255);b(part.length);chunks.push(part);}b(0);
  },finish(){b(59);return new Blob(chunks,{type:'image/gif'});}};
 }
 async function makeGif(source,progress=()=>{}){
  const w=source.width,h=source.height;if(w*h>16000000)throw Error('Bảng quá dài để tạo GIF. Hãy xuất PDF.');
  const out=encoder(w,h),full=source.getContext('2d');
  out.frame(indices(full.getImageData(0,0,w,h).data),w,h,0,0,15);
  const strip=document.createElement('canvas');strip.width=w;strip.height=Math.min(122,h);
  const c=strip.getContext('2d',{willReadFrequently:true});
  for(let f=0;f<18;f++){
   c.drawImage(source,0,0,w,strip.height,0,0,w,strip.height);
   // Decorative border only; header text, date and all data remain untouched.
   for(let j=0;j<30;j++){
    const x=20+j*(w-40)/29,y=9;
    c.globalAlpha=.4+.6*(.5+.5*Math.cos((j-f)*.9));c.fillStyle=j%3===0?'#e8b654':j%3===1?'#fef9ea':'#80e4bd';
    c.beginPath();c.arc(x,y,2.5+j%2,0,Math.PI*2);c.fill();
   }
   for(let j=0;j<30;j++){
    const x=j%2===0?18+(j*13)%9:w-18-(j*13)%9,y=20+(j*37+f*6)%88;
    c.globalAlpha=.5+.4*Math.sin((j+f)*.8)**2;c.fillStyle='#ffffff';
    c.beginPath();c.arc(x,y,1+j%3,0,Math.PI*2);c.fill();
   }
   c.globalAlpha=1;out.frame(indices(c.getImageData(0,0,w,strip.height).data),w,strip.height,0,0,15);
   progress(Math.round((f+1)/18*100));await new Promise(resolve=>setTimeout(resolve,0));
  }
  return out.finish();
 }
 root.SagsShuttleFestiveV349={enter,leave,makeGif,_test:{lzw,indices,encoder}};
})(typeof window!=='undefined'?window:globalThis);
