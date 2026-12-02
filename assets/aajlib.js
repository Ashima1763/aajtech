function AAJLIB(){
const VERSION='1.1';
const BG='#FFFFFF',INK='#0A0A14',SAF='#FF8A1F',SAFT='rgba(255,138,31,0.16)',GREY='#5E5E6E',CARD='#F3F3F6',LINE='#E6E6EC';
const FF='"SF Pro Display", system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
const EF='"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
const F=(w,s)=>w+' '+s+'px '+FF;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const easeOut=t=>1-Math.pow(1-t,3);
const easeBack=t=>{const c1=1.70158,c3=c1+1;return 1+c3*Math.pow(t-1,3)+c1*Math.pow(t-1,2);};
function cv(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function rr(x,X,Y,w,h,r){x.beginPath();x.moveTo(X+r,Y);x.arcTo(X+w,Y,X+w,Y+h,r);x.arcTo(X+w,Y+h,X,Y+h,r);x.arcTo(X,Y+h,X,Y,r);x.arcTo(X,Y,X+w,Y,r);x.closePath();}
function spaced(x,t,X,Y,sp){let cx=X;for(const ch of t){x.fillText(ch,cx,Y);cx+=x.measureText(ch).width+sp;}return cx-X-sp;}
function spacedW(x,t,sp){let w=0;for(const ch of t)w+=x.measureText(ch).width+sp;return w-sp;}
function parse(s){const out=[];let hl=false;for(const part of String(s).split(/(\*)/)){if(part==='*'){hl=!hl;continue;}for(const w of part.split(/\s+/))if(w)out.push({w,hl});}return out;}
function layout(x,toks,maxW){const sp=x.measureText(' ').width;const lines=[];let cur=[],cw=0;for(const t of toks){const w=x.measureText(t.w).width;const add=cur.length?sp+w:w;if(cur.length&&cw+add>maxW){lines.push(cur);cur=[t];cw=w;}else{cur.push(t);cw+=add;}}if(cur.length)lines.push(cur);return lines;}
function fit(x,text,maxW,maxLines,big,small,weight){for(let s=big;s>=small;s-=2){x.font=F(weight||900,s);if(layout(x,parse(text),maxW).length<=maxLines)return s;}return small;}
function rich(x,text,X,Y,maxW,size,lh,o){o=o||{};x.textAlign='left';x.font=F(o.weight||900,size);const toks=parse(text);const lines=layout(x,toks,maxW);const sp=x.measureText(' ').width;let shown=0;const lim=o.maxTokens==null?1e9:o.maxTokens;let y=Y;
 for(const line of lines){const pos=[];let cx=0;for(const t of line){const w=x.measureText(t.w).width;pos.push({t,x:cx,w});cx+=w+sp;}const lw=cx-sp;const sx=o.align==='center'?X+(maxW-lw)/2:X;
  let i=0;while(i<pos.length){if(pos[i].t.hl&&shown+i<lim){let j=i;while(j+1<pos.length&&pos[j+1].t.hl&&shown+j+1<lim)j++;const x0=sx+pos[i].x-10,x1=sx+pos[j].x+pos[j].w+10;x.fillStyle=o.hlBg||SAF;rr(x,x0,y-size*0.86,x1-x0,size*1.1,Math.min(14,size*0.18));x.fill();i=j+1;}else i++;}
  for(let k=0;k<pos.length;k++){if(shown>=lim)break;const p=pos[k];x.fillStyle=p.t.hl?(o.hlColor||'#FFFFFF'):(o.color||INK);x.fillText(p.t.w,sx+p.x,y);shown++;}
  y+=lh;}
 return {y,lines:lines.length,tokens:toks.length};}
function wrap(x,text,X,Y,maxW,lh){x.textAlign='left';const lines=layout(x,parse(String(text).replace(/\*/g,'')),maxW);let y=Y;for(const l of lines){x.fillText(l.map(t=>t.w).join(' '),X,y);y+=lh;}return y;}
function logo(x,X,Y,s){s=s||1;x.textAlign='left';x.fillStyle=INK;x.font=F(900,60*s);x.fillText('aaj',X,Y);const w=x.measureText('aaj').width;x.fillStyle=SAF;x.beginPath();x.arc(X+w+11*s,Y-8*s,8*s,0,Math.PI*2);x.fill();x.fillStyle=INK;x.font=F(800,24*s);spaced(x,'TECH',X+w+30*s,Y-6*s,5*s);}
function logoStack(x,cx,Y,s){x.font=F(900,60*s);const w=x.measureText('aaj').width;const r=8*s,g=6*s;const tot=w+g+2*r;const sx=cx-tot/2;x.textAlign='left';x.fillStyle=INK;x.fillText('aaj',sx,Y);x.fillStyle=SAF;x.beginPath();x.arc(sx+w+g+r,Y-r,r,0,Math.PI*2);x.fill();x.fillStyle=INK;x.font=F(800,22*s);const tw=spacedW(x,'TECH',5*s);spaced(x,'TECH',cx-tw/2,Y+30*s,5*s);}
function pill(x,text,X,Y,o){o=o||{};const s=o.size||26;x.font=F(800,s);const w=spacedW(x,text,2)+s*1.8,h=s*1.9;const px=o.right?X-w:(o.center?X-w/2:X);x.fillStyle=o.bg||SAF;rr(x,px,Y,w,h,h/2);x.fill();x.fillStyle=o.fg||'#FFFFFF';x.textBaseline='middle';spaced(x,text,px+s*0.9,Y+h/2+1,2);x.textBaseline='alphabetic';return w;}
function base(w,h){const c=cv(w,h),x=c.getContext('2d');x.fillStyle=BG;x.fillRect(0,0,w,h);return [c,x];}
function header(x,n,N){logo(x,72,124,0.75);x.fillStyle=GREY;x.font=F(700,28);x.textAlign='right';x.fillText(n+'/'+N,1008,118);x.textAlign='left';x.fillStyle=LINE;x.fillRect(72,160,936,3);}
function footer(x,src){x.fillStyle=LINE;x.fillRect(72,1222,936,3);x.fillStyle=GREY;x.font=F(600,26);x.fillText(src?('Source: '+src):'',72,1284);x.textAlign='right';x.fillStyle=INK;x.font=F(800,28);x.fillText('@aaj__tech',1008,1284);x.textAlign='left';}
function tag(x,t,Y,col){x.fillStyle=col||SAF;x.font=F(800,30);spaced(x,String(t).toUpperCase(),72,Y,3);}
function emoji(x,e,X,Y,size){x.save();x.globalAlpha=1;x.fillStyle='#000';x.textAlign='center';x.font=size+'px '+EF;x.fillText(e,X,Y);x.restore();}
function visual(x,d,X,Y,W,H){x.save();rr(x,X,Y,W,H,48);x.clip();x.fillStyle=CARD;x.fillRect(X,Y,W,H);x.fillStyle=LINE;for(let gx=X+30;gx<X+W;gx+=46)for(let gy=Y+30;gy<Y+H;gy+=46){x.beginPath();x.arc(gx,gy,3,0,Math.PI*2);x.fill();}
 x.fillStyle=SAFT;x.beginPath();x.arc(X+W/2,Y+H/2,H*0.4,0,Math.PI*2);x.fill();x.strokeStyle=SAF;x.lineWidth=6;x.beginPath();x.arc(X+W/2,Y+H/2,H*0.46,-0.4,1.2);x.stroke();x.beginPath();x.arc(X+W/2,Y+H/2,H*0.46,2.7,3.9);x.stroke();
 emoji(x,d.emoji||'⚡',X+W/2,Y+H/2+H*0.2,Math.round(H*0.5));x.restore();}
function cover(d,N){const [c,x]=base(1080,1350);logo(x,72,128,1);pill(x,String(d.category||'TECH NEWS').toUpperCase(),1008,84,{right:true});
 visual(x,d,72,184,936,560);
 const s=fit(x,d.headline,936,3,90,58,900);let r=rich(x,d.headline,72,830,936,s,s*1.16);let y=r.y+6;
 if(d.sub){x.fillStyle=GREY;x.font=F(500,36);y=wrap(x,d.sub,72,y,936,46);}
 x.fillStyle=GREY;x.font=F(700,28);x.fillText(String(d.date||'').toUpperCase(),72,1284);x.textAlign='right';x.fillStyle=SAF;x.font=F(800,32);x.fillText('Swipe →',1008,1284);x.textAlign='left';
 x.fillStyle=SAF;x.fillRect(0,1336,1080,14);return c;}
function title(x,t,Y){const s=fit(x,t,936,3,72,50,900);return rich(x,t,72,Y,936,s,s*1.15).y;}
function centerIn(X0,T,end){const top=190,bot=1200;const h=end-top+30;const dy=Math.max(0,((bot-top)-h)/2);X0.drawImage(T,0,top,1080,h,0,top+dy,1080,h);}
function sPoints(d,sl,n,N){const [c,X0]=base(1080,1350);header(X0,n,N);const T=cv(1080,1350),x=T.getContext('2d');tag(x,sl.tag||'WHAT HAPPENED',250);let y=title(x,sl.title||'',330)+30;
 const pts=sl.points||[];let fs=46;for(;fs>=30;fs-=2){x.font=F(600,fs);let yy=y;for(const p of pts)yy+=Math.max(1,layout(x,parse(p),830).length)*fs*1.3+42;if(yy<1190)break;}
 pts.forEach((p,i)=>{x.fillStyle=SAF;x.beginPath();x.arc(104,y-fs*0.35,30,0,Math.PI*2);x.fill();x.fillStyle='#FFF';x.font=F(800,30);x.textAlign='center';x.fillText(String(i+1),104,y-fs*0.35+11);x.textAlign='left';x.fillStyle=INK;x.font=F(600,fs);y=wrap(x,p,160,y,848,fs*1.3)+42;});
 centerIn(X0,T,y-42);footer(X0,d.source);return c;}
function sStats(d,sl,n,N){const [c,X0]=base(1080,1350);header(X0,n,N);const T=cv(1080,1350),x=T.getContext('2d');tag(x,sl.tag||'BY THE NUMBERS',250);let y=title(x,sl.title||'',330)+20;const st=sl.stats||[];const h=Math.min(230,(1190-y)/Math.max(1,st.length)-22);
 for(const [big,small] of st){x.fillStyle=CARD;rr(x,72,y,936,h,28);x.fill();x.fillStyle=SAF;x.fillRect(72,y+24,8,h-48);let bs=84;x.font=F(900,bs);while(x.measureText(big).width>300&&bs>44){bs-=4;x.font=F(900,bs);}x.fillStyle=SAF;x.fillText(big,112,y+h/2+bs*0.36);x.fillStyle=INK;x.font=F(600,34);const ls=layout(x,parse(small),540).length;wrap(x,small,430,y+h/2-((ls-1)*44)/2+12,560,44);y+=h+22;}
 centerIn(X0,T,y-22);footer(X0,d.source);return c;}
function sQuote(d,sl,n,N){const [c,X0]=base(1080,1350);header(X0,n,N);const T=cv(1080,1350),x=T.getContext('2d');tag(x,sl.tag||'WHAT THEY SAID',250);let y=sl.title?title(x,sl.title,330)+30:300;
 x.font=F(700,46);const ql=layout(x,parse(sl.quote||''),800).length;const h=ql*60+200;x.fillStyle=CARD;rr(x,72,y,936,h,32);x.fill();x.fillStyle=SAF;x.font=F(900,180);x.fillText('“',100,y+150);x.fillStyle=INK;x.font=F(700,46);let qy=wrap(x,sl.quote||'',130,y+150,800,60);x.fillStyle=GREY;x.font=F(600,30);x.fillText('— '+(sl.by||''),130,qy+16);
 centerIn(X0,T,Math.max(y+h,qy+16));footer(X0,d.source);return c;}
function sText(d,sl,n,N){const [c,X0]=base(1080,1350);header(X0,n,N);const T=cv(1080,1350),x=T.getContext('2d');tag(x,sl.tag||'WHY IT MATTERS',250,sl.red?'#E5484D':SAF);let y=title(x,sl.title||'',330)+30;x.fillStyle=GREY;x.font=F(500,42);y=wrap(x,sl.body||'',72,y,936,60);centerIn(X0,T,y-60);footer(X0,d.source);return c;}
function sCta(d,n,N){const [c,x]=base(1080,1350);header(x,n,N);const q=d.question||'What do you think?';const s=fit(x,q,936,4,96,64,900);let y=rich(x,q,72,420,936,s,s*1.14).y+20;
 x.fillStyle=SAF;x.font=F(900,56);x.fillText('Comment below 👇',72,y+20);y+=110;x.fillStyle=INK;rr(x,72,y,640,112,56);x.fill();x.fillStyle='#FFF';x.font=F(800,44);x.textBaseline='middle';x.fillText('Follow @aaj__tech',118,y+58);x.textBaseline='alphabetic';
 x.fillStyle=GREY;x.font=F(600,34);x.fillText('🔖 Save this  ·  📤 Send it to a friend',72,y+200);x.fillText('Aaj ki tech news, every day ⚡',72,y+256);
 x.fillStyle=LINE;x.fillRect(72,1222,936,3);x.fillStyle=GREY;x.font=F(600,26);x.fillText('Sources: '+(d.sources||d.source||''),72,1284);return c;}
function carousel(d){const sl=d.slides||[];const N=sl.length+2;const out=[cover(d,N)];sl.forEach((s,i)=>{const n=i+2;const t=s.type;out.push(t==='stats'?sStats(d,s,n,N):t==='quote'?sQuote(d,s,n,N):t==='text'?sText(d,s,n,N):sPoints(d,s,n,N));});out.push(sCta(d,N,N));return out;}
function story(coverCanvas,o){o=o||{};const [c,x]=base(1080,1920);logoStack(x,540,190,1.4);pill(x,o.label||'NEW POST',540,280,{center:true,size:30});
 const W=840,H=1050,X=120,Y=400;x.save();x.shadowColor='rgba(10,10,20,0.18)';x.shadowBlur=50;x.shadowOffsetY=20;x.fillStyle='#FFF';rr(x,X,Y,W,H,36);x.fill();x.restore();x.save();rr(x,X,Y,W,H,36);x.clip();x.drawImage(coverCanvas,X,Y,W,H);x.restore();x.strokeStyle=LINE;x.lineWidth=3;rr(x,X,Y,W,H,36);x.stroke();
 x.textAlign='center';x.fillStyle=INK;x.font=F(900,56);x.fillText(o.line1||'Full story on our page 👆',540,1580);x.fillStyle=SAF;x.font=F(900,50);x.fillText('@aaj__tech',540,1660);x.fillStyle=GREY;x.font=F(600,34);x.fillText(o.line2||'Aaj ki tech news, every day ⚡',540,1730);x.textAlign='left';x.fillStyle=SAF;x.fillRect(0,1900,1080,20);return c;}
function music(ac,dest,t0,D){const m=ac.createGain();m.gain.setValueAtTime(0.0001,t0);m.gain.exponentialRampToValueAtTime(0.55,t0+0.8);m.gain.setValueAtTime(0.55,t0+D-2.2);m.gain.exponentialRampToValueAtTime(0.0001,t0+D);m.connect(dest);
 const beat=60/112;const nb=ac.createBuffer(1,ac.sampleRate*0.3,ac.sampleRate);const nd=nb.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
 const ch=[[220,261.63,329.63],[174.61,220,261.63],[261.63,329.63,392],[196,246.94,293.66]];
 function kick(t){const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(42,t+0.14);g.gain.setValueAtTime(0.9,t);g.gain.exponentialRampToValueAtTime(0.001,t+0.28);o.connect(g);g.connect(m);o.start(t);o.stop(t+0.3);}
 function noise(t,type,f,gain,dur){const s=ac.createBufferSource();s.buffer=nb;const fl=ac.createBiquadFilter();fl.type=type;fl.frequency.value=f;const g=ac.createGain();g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(0.001,t+dur);s.connect(fl);fl.connect(g);g.connect(m);s.start(t);s.stop(t+dur+0.02);}
 function bass(t,f){const o=ac.createOscillator(),fl=ac.createBiquadFilter(),g=ac.createGain();o.type='sawtooth';o.frequency.value=f;fl.type='lowpass';fl.frequency.value=420;g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(0.22,t+0.02);g.gain.exponentialRampToValueAtTime(0.001,t+beat*0.9);o.connect(fl);fl.connect(g);g.connect(m);o.start(t);o.stop(t+beat);}
 function pad(t,fs,dur){for(const f of fs){const o=ac.createOscillator(),g=ac.createGain();o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(0.045,t+0.4);g.gain.setValueAtTime(0.045,t+dur-0.3);g.gain.linearRampToValueAtTime(0.0001,t+dur);o.connect(g);g.connect(m);o.start(t);o.stop(t+dur+0.05);}}
 const bars=Math.ceil(D/(beat*4));for(let b=0;b<bars;b++){const tb=t0+b*beat*4;const c=ch[b%4];pad(tb,c,beat*4);for(let k=0;k<4;k++){const t=tb+k*beat;if(t>t0+D)break;if(b>0||k>1)kick(t);if(b>0&&(k===1||k===3))noise(t,'bandpass',1800,0.22,0.16);if(b>0){noise(t+beat/2,'highpass',7000,0.12,0.05);noise(t,'highpass',7000,0.06,0.04);}bass(t,c[0]/2);}}}
function reelFrame(x,d,t,D){const W=1080,H=1920;x.fillStyle=BG;x.fillRect(0,0,W,H);const items=d.items||[];const IN=3.5,OUT=4.5;const per=(D-IN-OUT)/Math.max(1,items.length);
 x.fillStyle=LINE;for(let gx=40;gx<W;gx+=60)for(let gy=40;gy<H;gy+=60){x.beginPath();x.arc(gx,gy,2.5,0,Math.PI*2);x.fill();}
 logo(x,72,150,1);pill(x,'TECH NEWS IN 60s',1008,104,{right:true,size:28});x.fillStyle=GREY;x.font=F(700,30);x.textAlign='right';x.fillText(String(d.date||'').toUpperCase(),1008,206);x.textAlign='left';
 if(t<IN){const a=easeOut(clamp(t/0.6,0,1));x.save();x.globalAlpha=a;x.translate(0,(1-a)*40);emoji(x,'⚡',540,700,260*easeBack(clamp(t/0.7,0,1)));x.fillStyle=INK;x.textAlign='center';x.font=F(900,120);x.fillText('Tech news',540,980);rich(x,'in *60 seconds*',0,1120,1080,120,130,{align:'center'});x.fillStyle=GREY;x.font=F(700,44);x.textAlign='center';x.fillText(items.length+(items.length===1?' story':' stories')+' you need to know · '+(d.date||''),540,1260);x.textAlign='left';x.restore();return;}
 if(t>=D-OUT){const lt=t-(D-OUT);const a=easeOut(clamp(lt/0.6,0,1));x.save();x.globalAlpha=a;x.fillStyle=BG;x.fillRect(0,250,W,H-250);logoStack(x,540,840,3.2*(0.9+0.1*a));x.textAlign='center';x.fillStyle=INK;x.font=F(900,64);x.fillText('Follow for daily tech news',540,1180);x.fillStyle=SAF;x.font=F(900,72);x.fillText('@aaj__tech',540,1290);x.fillStyle=GREY;x.font=F(600,30);x.fillText('Sources: '+(d.sources||''),540,1800);x.textAlign='left';x.restore();return;}
 const idx=Math.min(items.length-1,Math.floor((t-IN)/per));const lt=t-IN-idx*per;const it=items[idx];const a=easeOut(clamp(lt/0.35,0,1));x.save();x.globalAlpha=a;x.translate((1-a)*80,0);
 x.fillStyle=INK;x.font=F(900,56);x.fillText(String(idx+1).padStart(2,'0'),72,380);x.fillStyle=GREY;x.font=F(700,40);x.fillText('/ '+String(items.length).padStart(2,'0'),150,380);pill(x,String(it.cat||'TECH').toUpperCase(),1008,330,{right:true,size:28});
 x.fillStyle=SAFT;x.beginPath();x.arc(540,700,250,0,Math.PI*2);x.fill();x.strokeStyle=SAF;x.lineWidth=8;x.beginPath();x.arc(540,700,290,-0.5+lt*0.6,1.1+lt*0.6);x.stroke();emoji(x,it.emoji||'⚡',540,790,Math.round(260*easeBack(clamp(lt/0.55,0,1))));
 const s=fit(x,it.headline,936,4,84,58,900);const n=parse(it.headline).length;const shown=Math.ceil(n*clamp((lt-0.25)/1.1,0,1));const r=rich(x,it.headline,72,1150,936,s,s*1.16,{maxTokens:shown});
 const da=clamp((lt-1.5)/0.5,0,1);x.globalAlpha=a*da;x.fillStyle=GREY;x.font=F(600,42);wrap(x,it.detail||'',72,r.y+30,936,56);x.restore();
 x.fillStyle=LINE;rr(x,72,1780,936,16,8);x.fill();x.fillStyle=SAF;rr(x,72,1780,Math.max(16,936*clamp(lt/per,0,1)),16,8);x.fill();x.fillStyle=GREY;x.font=F(600,28);x.fillText('Follow @aaj__tech for daily tech news',72,1860);}
function reel(d,o){o=o||{};const D=o.duration||60;const c=cv(1080,1920),x=c.getContext('2d');reelFrame(x,d,0,D);const ac=new AudioContext();const dest=ac.createMediaStreamDestination();const t0=ac.currentTime+0.25;music(ac,dest,t0,D);
 const vs=c.captureStream(30);const ms=new MediaStream([...vs.getVideoTracks(),...dest.stream.getAudioTracks()]);const types=['video/mp4;codecs="avc1.42E01E,mp4a.40.2"','video/mp4;codecs=avc1','video/mp4'];const mime=types.find(t=>MediaRecorder.isTypeSupported(t));
 const rec=new MediaRecorder(ms,{mimeType:mime,videoBitsPerSecond:8000000,audioBitsPerSecond:128000});const chunks=[];rec.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data);};
 const sp=ac.createScriptProcessor(1024,1,1);const sink=ac.createGain();sink.gain.value=0;sp.connect(sink);sink.connect(ac.destination);let stopped=false;window.__aajReelProgress=0;
 return new Promise((res,rej)=>{rec.onstop=()=>{try{sp.disconnect();ac.close();}catch(e){}res(new Blob(chunks,{type:'video/mp4'}));};rec.onerror=e=>rej(e);
  sp.onaudioprocess=()=>{const t=ac.currentTime-t0;reelFrame(x,d,clamp(t,0,D-0.001),D);window.__aajReelProgress=clamp(t/D,0,1);if(t>=D+0.15&&!stopped){stopped=true;rec.stop();}};rec.start(1000);});}
async function toFiles(canvases,prefix){const out=[];for(let i=0;i<canvases.length;i++){const b=await new Promise(r=>canvases[i].toBlob(r,'image/jpeg',0.95));out.push(new File([b],prefix+'_'+(i+1)+'.jpg',{type:'image/jpeg',lastModified:Date.now()}));}return out;}
function inject(input,files){const dt=new DataTransfer();files.forEach(f=>dt.items.add(f));input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));return input.files.length;}
function dialogInput(){const dlg=document.querySelector('div[role=dialog]');const ins=[...(dlg||document).querySelectorAll('input[type=file]')];return ins.find(i=>i.multiple)||ins.pop();}
function storyInput(){return [...document.querySelectorAll('input[type=file]')].find(i=>(i.closest('div')?.innerText||'').includes('Your story'))||null;}
function preview(canvases,w){const old=document.getElementById('__aajov');if(old)old.remove();const ov=document.createElement('div');ov.id='__aajov';ov.style.cssText='position:fixed;inset:0;z-index:2147483647;background:#333;display:flex;flex-wrap:wrap;align-content:flex-start;gap:6px;padding:6px;overflow:auto';ov.onclick=()=>ov.remove();for(const c of canvases){const im=new Image();im.src=c.toDataURL('image/jpeg',0.8);im.style.cssText='width:'+(w||250)+'px;height:auto;flex:none';ov.appendChild(im);}document.body.appendChild(ov);return canvases.length;}
return {VERSION,carousel,cover,story,reel,reelFrame,toFiles,inject,dialogInput,storyInput,preview,cv};
}
