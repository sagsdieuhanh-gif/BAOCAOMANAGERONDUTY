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
 root.SagsShuttleFestiveV349={enter,leave,makeGif,_test:{lzw,indices,encoder,paletteFor}};
})(typeof window!=='undefined'?window:globalThis);
