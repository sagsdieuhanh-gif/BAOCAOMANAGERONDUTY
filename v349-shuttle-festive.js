'use strict';
(function(root){
 // Public-domain melodies: Jingle Bells and Auld Lang Syne, synthesized locally.
 const songs=[[[64,1],[64,1],[64,2],[64,1],[64,1],[64,2],[64,1],[67,1],[60,1.5],[62,.5],[64,4],[65,1],[65,1],[65,1.5],[65,.5],[65,1],[64,1],[64,1],[64,.5],[64,.5],[62,1],[62,1],[64,1],[62,2],[67,2],[64,1],[64,1],[64,2],[64,1],[64,1],[64,2],[64,1],[67,1],[60,1.5],[62,.5],[64,4]],[[60,1],[65,1.5],[65,.5],[65,1],[69,1],[67,1.5],[65,.5],[67,1],[69,1],[65,1.5],[65,.5],[69,1],[72,1],[74,3],[74,1],[72,1.5],[69,.5],[69,1],[65,1],[67,1.5],[65,.5],[67,1],[69,1],[65,1.5],[62,.5],[62,1],[60,1],[65,3]]];
 let audio,gain,timer,active=false,playing=false,muted=false,epoch=0,track=0;
 try{muted=localStorage.getItem('sags.shuttle.music')==='off';}catch{}
 function label(){const b=document.getElementById('v349MusicToggle');if(b){b.textContent=playing?'♫ TẮT NHẠC':'♫ BẬT NHẠC';b.setAttribute('aria-pressed',String(playing));}}
 function stop(){epoch++;playing=false;clearTimeout(timer);if(gain&&audio){try{gain.gain.setValueAtTime(0,audio.currentTime);gain.disconnect();}catch{}}gain=null;label();}
 // V3.50: original dance arrangement of public-domain holiday melodies.
 // 138 BPM, four-on-the-floor kick, clap, sleigh bells, syncopated bass,
 // bright layered brass/pluck, rising fills and a full chorus from beat one.
 const BPM=138,beat=60/BPM;
 let noiseBuffer=null;
 const hz=n=>440*2**((n-69)/12);
 function envelope(at,length,peak,attack=.008,release=.07){
  const env=audio.createGain(),p=env.gain,end=at+length;
  p.setValueAtTime(.0001,at);
  p.linearRampToValueAtTime(peak,at+Math.min(attack,length*.25));
  p.exponentialRampToValueAtTime(Math.max(.0002,peak*.35),Math.max(at+length*.35,end-release));
  p.exponentialRampToValueAtTime(.0001,end);
  env.connect(gain);return env;
 }
 function tone(note,at,length,level,type='triangle',cut=2400,detune=0){
  const o=audio.createOscillator(),filter=audio.createBiquadFilter(),env=envelope(at,length,level,.012,.09);
  o.type=type;o.frequency.value=hz(note);o.detune.value=detune;
  filter.type='lowpass';filter.frequency.setValueAtTime(cut,at);
  filter.frequency.exponentialRampToValueAtTime(Math.max(150,cut*.42),at+length);
  filter.Q.value=.65;o.connect(filter);filter.connect(env);
  o.start(at);o.stop(at+length+.015);
  o.onended=()=>{o.disconnect();filter.disconnect();env.disconnect();};
 }
 function noise(at,length,level,cut,type='highpass'){
  if(!noiseBuffer){noiseBuffer=audio.createBuffer(1,Math.ceil(audio.sampleRate*.45),audio.sampleRate);const z=noiseBuffer.getChannelData(0);for(let i=0;i<z.length;i++)z[i]=Math.random()*2-1;}
  const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),env=envelope(at,length,level,.004,.05);
  src.buffer=noiseBuffer;filter.type=type;filter.frequency.value=cut;filter.Q.value=.65;
  src.connect(filter);filter.connect(env);src.start(at);src.stop(at+length);
  src.onended=()=>{src.disconnect();filter.disconnect();env.disconnect();};
 }
 function kick(at,accent=1){
  const o=audio.createOscillator(),env=envelope(at,.22,.48*accent,.004,.13);
  o.type='sine';o.frequency.setValueAtTime(145,at);o.frequency.exponentialRampToValueAtTime(43,at+.12);
  o.connect(env);o.start(at);o.stop(at+.235);o.onended=()=>{o.disconnect();env.disconnect();};
 }
 function bell(note,at,level=.038){
  tone(note,at,.18,level,'sine',6800);tone(note+12,at,.09,level*.44,'sine',9400);
 }
 function play(run){
  if(!active||muted||run!==epoch||!gain)return;
  const i=track++%2,melody=songs[i],at=audio.currentTime+.08;
  const duration=melody.reduce((n,x)=>n+x[1],0),bars=Math.ceil(duration/4),length=bars*4;
  // Familiar festive harmony, voiced above the bass.
  const chords=i?[[53,57,60],[53,57,60],[60,64,67],[53,57,60],[58,62,65],[53,57,60],[60,64,67],[53,57,60]]:
    [[48,52,55],[48,52,55],[48,52,55],[43,47,50],[53,57,60],[48,52,55],[43,47,50],[48,52,55]];
  const transpose=0;
  for(let n=0;n<length;n++){
   const time=at+n*beat,bar=Math.floor(n/4),chord=chords[bar%chords.length],root=chord[0]-12;
   kick(time,n%4===0?1:.83);
   if(n%2===1){noise(time,.14,.20,1350,'bandpass');noise(time+.017,.10,.09,3500);}
   noise(time+beat*.5,.095,.095,7100);
   noise(time+beat*.75,.035,.034,8500);
   bell(91,time+beat*.5,.025);
   // Offbeat bass makes the groove move without masking the tune.
   tone(root,time+beat*.13,beat*.29,.15,'triangle',950);
   tone(root+(n%4===3?12:0),time+beat*.55,beat*.36,.17,'sawtooth',650);
   for(const note of chord){
    tone(note+12,time+beat*.5,beat*.28,.045,'triangle',3700);
    if(bar>=Math.floor(bars/2))tone(note+12,time+beat*.75,beat*.19,.028,'sawtooth',2800);
   }
   if(n%16===15){for(let k=0;k<4;k++)noise(time+k*beat/4,.065,.065+k*.018,1600+k*850,'bandpass');}
   if(n%16===0){noise(time,.27,.12,6200);bell(84,time,.075);bell(91,time+.04,.045);}
  }
  let pos=0;
  for(const [pitch,d] of melody){
   const t=at+pos*beat,len=Math.max(.065,d*beat*.91);
   // Brass-like lead, octave sparkle and short echo: not the old sine beep.
   tone(pitch+transpose,t,len,.15,'triangle',4800);
   tone(pitch+transpose,t,len,.085,'sawtooth',2300,-7);
   tone(pitch+12,t,Math.min(len,.17),.043,'sine',7500,5);
   if(pos>=length/2)tone(pitch+12,t,len,.048,'triangle',5500,5);
   if(d>=1)tone(pitch,t+beat*.36,Math.min(.18,len*.55),.018,'triangle',1900);
   pos+=d;
  }
  timer=setTimeout(()=>play(run),Math.max(100,(at+length*beat-audio.currentTime-.04)*1000));
 }
 async function start(){
  if(!active||muted||playing||document.hidden)return;
  const Audio=root.AudioContext||root.webkitAudioContext;if(!Audio)return;
  const run=++epoch;
  try{
   if(!audio)audio=new Audio();if(audio.state!=='running')await audio.resume();
   if(run!==epoch||!active||muted||document.hidden||audio.state!=='running')return;
   gain=audio.createGain();gain.gain.value=.68;const limiter=audio.createDynamicsCompressor();limiter.threshold.value=-17;limiter.knee.value=16;limiter.ratio.value=5;limiter.attack.value=.003;limiter.release.value=.13;gain.connect(limiter);limiter.connect(audio.destination);playing=true;label();play(run);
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
