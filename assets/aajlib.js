function AAJLIB(){
const VERSION='2.1';
const BG='#07070C',WHITE='#FFFFFF',SAF='#FF8A1F',SOFT='#C9C9D6',GREY='#8A8A9A',CARD='#14141C',LINE='rgba(255,255,255,0.14)',BLUE='#3B5BFF';
const FF='"SF Pro Display", "Inter", system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
const EF='"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
const F=(w,s)=>w+' '+s+'px '+FF;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const easeOut=t=>1-Math.pow(1-t,3);
const easeBack=t=>{const c1=1.70158,c3=c1+1;return 1+c3*Math.pow(t-1,3)+c1*Math.pow(t-1,2);};
function cv(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function rr(x,X,Y,w,h,r){x.beginPath();x.moveTo(X+r,Y);x.arcTo(X+w,Y,X+w,Y+h,r);x.arcTo(X+w,Y+h,X,Y+h,r);x.arcTo(X,Y+h,X,Y,r);x.arcTo(X,Y,X+w,Y,r);x.closePath();}
function spaced(x,t,X,Y,sp){let cx=X;for(const ch of t){x.fillText(ch,cx,Y);cx+=x.measureText(ch).width+sp;}return cx-X-sp;}
function spacedW(x,t,sp){let w=0;for(const ch of t)w+=x.measureText(ch).width+sp;return w-sp;}
function rng(seed){let s=seed>>>0||1;return ()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
function hash(str){let h=2166136261;for(const c of String(str))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
function parse(s){const out=[];let hl=false;for(const part of String(s).split(/(\*)/)){if(part==='*'){hl=!hl;continue;}for(const w of part.split(/\s+/))if(w)out.push({w,hl});}return out;}
function layout(x,toks,maxW){const sp=x.measureText(' ').width;const lines=[];let cur=[],cw=0;for(const t of toks){const w=x.measureText(t.w).width;const add=cur.length?sp+w:w;if(cur.length&&cw+add>maxW){lines.push(cur);cur=[t];cw=w;}else{cur.push(t);cw+=add;}}if(cur.length)lines.push(cur);return lines;}
const UP=s=>String(s||'').toUpperCase();
function fit(x,text,maxW,maxLines,big,small,weight){for(let s=big;s>=small;s-=2){x.font=F(weight||900,s);if(layout(x,parse(text),maxW).length<=maxLines)return s;}return small;}
function rich(x,text,X,Y,maxW,size,lh,o){o=o||{};x.textAlign='left';x.font=F(o.weight||900,size);const toks=parse(text);const lines=layout(x,toks,maxW);const sp=x.measureText(' ').width;let shown=0;const lim=o.maxTokens==null?1e9:o.maxTokens;let y=Y;
 for(const line of lines){const pos=[];let cx=0;for(const t of line){const w=x.measureText(t.w).width;pos.push({t,x:cx,w});cx+=w+sp;}const lw=cx-sp;const sx=o.align==='center'?X+(maxW-lw)/2:X;
  for(const p of pos){if(shown>=lim)break;x.fillStyle=p.t.hl?(o.hlColor||SAF):(o.color||WHITE);x.fillText(p.t.w,sx+p.x,y);shown++;}
  y+=lh;}
 return {y,lines:lines.length,tokens:toks.length};}
function wrap(x,text,X,Y,maxW,lh,align){x.textAlign='left';const lines=layout(x,parse(String(text).replace(/\*/g,'')),maxW);let y=Y;for(const l of lines){const s=l.map(t=>t.w).join(' ');const w=x.measureText(s).width;x.fillText(s,align==='center'?X+(maxW-w)/2:X,y);y+=lh;}return y;}
function logo(x,X,Y,s,o){o=o||{};s=s||1;x.textAlign='left';x.font=F(900,60*s);const w=x.measureText('aaj').width;x.font=F(800,24*s);const tw=spacedW(x,'TECH',5*s);const total=w+30*s+tw;const sx=o.center?X-total/2:X;
 x.fillStyle=o.color||WHITE;x.font=F(900,60*s);x.fillText('aaj',sx,Y);x.fillStyle=SAF;x.beginPath();x.arc(sx+w+11*s,Y-8*s,8*s,0,Math.PI*2);x.fill();x.fillStyle=o.color||WHITE;x.font=F(800,24*s);spaced(x,'TECH',sx+w+30*s,Y-6*s,5*s);return total;}
function logoStack(x,cx,Y,s){x.font=F(900,60*s);const w=x.measureText('aaj').width;const r=8*s,g=6*s;const tot=w+g+2*r;const sx=cx-tot/2;x.textAlign='left';x.fillStyle=WHITE;x.fillText('aaj',sx,Y);x.fillStyle=SAF;x.beginPath();x.arc(sx+w+g+r,Y-r,r,0,Math.PI*2);x.fill();x.fillStyle=WHITE;x.font=F(800,22*s);const tw=spacedW(x,'TECH',5*s);spaced(x,'TECH',cx-tw/2,Y+30*s,5*s);}
function pill(x,text,X,Y,o){o=o||{};const s=o.size||26;x.font=F(800,s);const w=spacedW(x,text,2)+s*1.8,h=s*1.9;const px=o.right?X-w:(o.center?X-w/2:X);x.fillStyle=o.bg||SAF;rr(x,px,Y,w,h,h/2);x.fill();x.fillStyle=o.fg||'#07070C';x.textBaseline='middle';x.textAlign='left';spaced(x,text,px+s*0.9,Y+h/2+1,2);x.textBaseline='alphabetic';return w;}
function emoji(x,e,X,Y,size,glow){x.save();x.textAlign='center';x.font=size+'px '+EF;if(glow){x.shadowColor=SAF;x.shadowBlur=size*0.35;x.fillStyle='#000';x.fillText(e,X,Y);}x.shadowBlur=0;x.fillStyle='#000';x.fillText(e,X,Y);x.restore();}
function glow(x,X,Y,r,col,a){const g=x.createRadialGradient(X,Y,0,X,Y,r);g.addColorStop(0,col.replace('A',a));g.addColorStop(1,col.replace('A',0));x.fillStyle=g;x.fillRect(X-r,Y-r,r*2,r*2);}
function art(x,W,H,seed,o){o=o||{};const R=rng(seed);const t=o.t||0;x.fillStyle=BG;x.fillRect(0,0,W,H);
 glow(x,W*(0.25+0.05*Math.sin(t*0.4)),H*0.28,W*0.75,'rgba(255,138,31,A)',0.42);
 glow(x,W*(0.85-0.05*Math.cos(t*0.3)),H*0.12,W*0.6,'rgba(59,91,255,A)',0.38);
 glow(x,W*0.6,H*0.55,W*0.5,'rgba(140,60,255,A)',0.18);
 const hz=o.horizon||H*0.62;x.save();x.strokeStyle='rgba(255,138,31,0.22)';x.lineWidth=2;for(let i=-12;i<=12;i++){x.beginPath();x.moveTo(W/2+i*20,hz);x.lineTo(W/2+i*W*0.22,H);x.stroke();}
 for(let k=0;k<9;k++){const p=Math.pow(k/9,2);const yy=hz+(H-hz)*p+((t*30)%((H-hz)/9))*p;x.globalAlpha=0.25*(1-k/12);x.beginPath();x.moveTo(0,yy);x.lineTo(W,yy);x.stroke();}x.restore();
 for(let i=0;i<140;i++){const px=R()*W,py=(R()*H+t*12*(0.3+R()))%H,ps=R()*2.4+0.4;x.globalAlpha=0.15+R()*0.55;x.fillStyle=R()<0.25?SAF:WHITE;x.beginPath();x.arc(px,py,ps,0,Math.PI*2);x.fill();}x.globalAlpha=1;
 if(o.emoji){const cx=o.cx||W/2,cy=o.cy||H*0.34,sz=o.size||Math.round(W*0.34);x.save();x.strokeStyle='rgba(255,138,31,0.55)';x.lineWidth=5;x.beginPath();x.arc(cx,cy,sz*0.86,-0.6+t*0.5,1.0+t*0.5);x.stroke();x.beginPath();x.arc(cx,cy,sz*0.86,2.5+t*0.5,3.6+t*0.5);x.stroke();x.strokeStyle='rgba(255,255,255,0.12)';x.lineWidth=2;x.beginPath();x.arc(cx,cy,sz*1.05,0,Math.PI*2);x.stroke();x.restore();
  glow(x,cx,cy,sz*0.9,'rgba(255,138,31,A)',0.35);emoji(x,o.emoji,cx,cy+sz*0.36,sz,true);}
 if(o.fadeFrom!=null){const g=x.createLinearGradient(0,o.fadeFrom,0,o.fadeTo);g.addColorStop(0,'rgba(7,7,12,0)');g.addColorStop(1,'rgba(7,7,12,1)');x.fillStyle=g;x.fillRect(0,o.fadeFrom,W,o.fadeTo-o.fadeFrom);x.fillStyle=BG;x.fillRect(0,o.fadeTo,W,H-o.fadeTo);}}
function divider(x,Y,W){x.save();const lw=logo(x,W/2,Y+12,0.62,{center:true});x.strokeStyle='rgba(255,255,255,0.85)';x.lineWidth=2;x.beginPath();x.moveTo(60,Y);x.lineTo(W/2-lw/2-22,Y);x.moveTo(W/2+lw/2+22,Y);x.lineTo(W-60,Y);x.stroke();x.restore();}
function cover(d,N){const W=1080,H=1350,c=cv(W,H),x=c.getContext('2d');const seed=hash(d.headline);
 art(x,W,H,seed,{emoji:d.emoji||'⚡',cy:390,size:330,horizon:560,fadeFrom:600,fadeTo:860});
 pill(x,UP(d.category||'Tech News'),60,56,{size:26});x.fillStyle='rgba(255,255,255,0.75)';x.font=F(700,26);x.textAlign='right';x.fillText(UP(d.date||''),W-60,90);x.textAlign='left';
 divider(x,880,W);
 const head=UP(d.headline);const s=fit(x,head,960,5,78,50,900);x.font=F(900,s);const n=layout(x,parse(head),960).length;const lh=s*1.08;const top=900,bot=1235;const y0=top+(bot-top-n*lh)/2+s*0.86;
 rich(x,head,60,y0,960,s,lh,{align:'center'});
 x.fillStyle=WHITE;x.font=F(800,30);x.textAlign='left';spaced(x,'SWIPE FOR MORE',W/2-spacedW(x,'SWIPE FOR MORE',3)/2,1300,3);return c;}
function header(x,n,N){logo(x,60,110,0.7);x.fillStyle=GREY;x.font=F(700,28);x.textAlign='right';x.fillText(n+'/'+N,1020,104);x.textAlign='left';x.fillStyle=LINE;x.fillRect(60,150,960,2);}
function footer(x,src){x.fillStyle=LINE;x.fillRect(60,1222,960,2);x.fillStyle=GREY;x.font=F(600,26);x.textAlign='left';x.fillText(src?('SOURCE: '+UP(src)):'',60,1284);x.textAlign='right';x.fillStyle=WHITE;x.font=F(800,28);x.fillText('@aaj__tech',1020,1284);x.textAlign='left';}
function tag(x,t,Y,col){x.fillStyle=col||SAF;x.font=F(900,30);x.textAlign='left';spaced(x,UP(t),60,Y,4);}
function base(seed){const c=cv(1080,1350),x=c.getContext('2d');x.fillStyle=BG;x.fillRect(0,0,1080,1350);glow(x,980,120,700,'rgba(255,138,31,A)',0.16);glow(x,80,1300,600,'rgba(59,91,255,A)',0.14);const R=rng(seed);for(let i=0;i<60;i++){x.globalAlpha=0.08+R()*0.25;x.fillStyle=WHITE;x.beginPath();x.arc(R()*1080,R()*1350,R()*2+0.4,0,Math.PI*2);x.fill();}x.globalAlpha=1;return [c,x];}
function centerIn(X0,T,end){const top=170,bot=1200;const h=end-top+30;const dy=Math.max(0,((bot-top)-h)/2);X0.drawImage(T,0,top,1080,h,0,top+dy,1080,h);}
function layer(){const T=cv(1080,1350);return [T,T.getContext('2d')];}
function title(x,t,Y){const tt=UP(t);const s=fit(x,tt,960,3,68,46,900);return rich(x,tt,60,Y,960,s,s*1.1).y;}
function sPoints(d,sl,n,N){const [c,X0]=base(n*7);header(X0,n,N);const [T,x]=layer();tag(x,sl.tag||'What happened',250);let y=title(x,sl.title||'',330)+34;
 const pts=sl.points||[];let fs=46;for(;fs>=30;fs-=2){x.font=F(600,fs);let yy=y;for(const p of pts)yy+=Math.max(1,layout(x,parse(p),830).length)*fs*1.3+42;if(yy<1190)break;}
 pts.forEach((p,i)=>{x.fillStyle=SAF;x.beginPath();x.arc(92,y-fs*0.35,30,0,Math.PI*2);x.fill();x.fillStyle=BG;x.font=F(900,30);x.textAlign='center';x.fillText(String(i+1),92,y-fs*0.35+11);x.textAlign='left';x.fillStyle=WHITE;x.font=F(600,fs);y=wrap(x,p,150,y,870,fs*1.3)+42;});
 centerIn(X0,T,y-42);footer(X0,d.source);return c;}
function sStats(d,sl,n,N){const [c,X0]=base(n*11);header(X0,n,N);const [T,x]=layer();tag(x,sl.tag||'By the numbers',250);let y=title(x,sl.title||'',330)+24;const st=sl.stats||[];const h=Math.min(230,(1190-y)/Math.max(1,st.length)-22);
 for(const [big,small] of st){x.fillStyle=CARD;rr(x,60,y,960,h,28);x.fill();x.strokeStyle=LINE;x.lineWidth=2;x.stroke();x.fillStyle=SAF;x.fillRect(60,y+24,8,h-48);let bs=88;x.font=F(900,bs);while(x.measureText(big).width>310&&bs>44){bs-=4;x.font=F(900,bs);}x.fillStyle=SAF;x.fillText(big,104,y+h/2+bs*0.36);x.fillStyle=WHITE;x.font=F(600,34);const ls=layout(x,parse(small),540).length;wrap(x,small,430,y+h/2-((ls-1)*44)/2+12,560,44);y+=h+22;}
 centerIn(X0,T,y-22);footer(X0,d.source);return c;}
function sQuote(d,sl,n,N){const [c,X0]=base(n*13);header(X0,n,N);const [T,x]=layer();tag(x,sl.tag||'What they said',250);let y=sl.title?title(x,sl.title,330)+30:300;
 x.font=F(700,48);const ql=layout(x,parse(sl.quote||''),820).length;const h=ql*64+210;x.fillStyle=CARD;rr(x,60,y,960,h,32);x.fill();x.strokeStyle=LINE;x.lineWidth=2;x.stroke();x.fillStyle=SAF;x.font=F(900,190);x.fillText('“',90,y+160);x.fillStyle=WHITE;x.font=F(700,48);let qy=wrap(x,sl.quote||'',120,y+160,820,64);x.fillStyle=GREY;x.font=F(700,30);x.fillText('— '+UP(sl.by||''),120,qy+18);
 centerIn(X0,T,Math.max(y+h,qy+18));footer(X0,d.source);return c;}
function sText(d,sl,n,N){const [c,X0]=base(n*17);header(X0,n,N);const [T,x]=layer();tag(x,sl.tag||'Why it matters',250,sl.red?'#FF5A4E':SAF);let y=title(x,sl.title||'',330)+30;x.fillStyle=SOFT;x.font=F(500,44);y=wrap(x,sl.body||'',60,y,960,62);centerIn(X0,T,y-62);footer(X0,d.source);return c;}
function sCta(d,n,N){const [c,x]=base(n*19);header(x,n,N);const q=UP(d.question||'What do you think?');const s=fit(x,q,960,4,96,62,900);let y=rich(x,q,60,430,960,s,s*1.1).y+30;
 x.fillStyle=SAF;x.font=F(900,54);x.textAlign='left';x.fillText('COMMENT BELOW 👇',60,y+10);y+=100;x.fillStyle=SAF;rr(x,60,y,660,112,56);x.fill();x.fillStyle=BG;x.font=F(900,44);x.textBaseline='middle';x.fillText('FOLLOW @AAJ__TECH',104,y+58);x.textBaseline='alphabetic';
 x.fillStyle=SOFT;x.font=F(600,34);x.fillText('🔖 Save this  ·  📤 Send it to a friend',60,y+200);x.fillText('Aaj ki tech news, every day ⚡',60,y+256);
 x.fillStyle=LINE;x.fillRect(60,1222,960,2);x.fillStyle=GREY;x.font=F(600,26);x.fillText('SOURCES: '+UP(d.sources||d.source||''),60,1284);return c;}
function carousel(d){const sl=d.slides||[];const N=sl.length+2;const out=[cover(d,N)];sl.forEach((s,i)=>{const n=i+2;const t=s.type;out.push(t==='stats'?sStats(d,s,n,N):t==='quote'?sQuote(d,s,n,N):t==='text'?sText(d,s,n,N):sPoints(d,s,n,N));});out.push(sCta(d,N,N));return out;}
function story(coverCanvas,o){o=o||{};const W=1080,H=1920,c=cv(W,H),x=c.getContext('2d');art(x,W,H,hash(o.label||'story'),{horizon:1500});logoStack(x,540,200,1.4);pill(x,UP(o.label||'NEW POST'),540,290,{center:true,size:30});
 const CW=840,CH=1050,X=120,Y=410;x.save();x.shadowColor='rgba(255,138,31,0.45)';x.shadowBlur=70;x.fillStyle=BG;rr(x,X,Y,CW,CH,36);x.fill();x.restore();x.save();rr(x,X,Y,CW,CH,36);x.clip();x.drawImage(coverCanvas,X,Y,CW,CH);x.restore();x.strokeStyle='rgba(255,255,255,0.25)';x.lineWidth=3;rr(x,X,Y,CW,CH,36);x.stroke();
 x.textAlign='center';x.fillStyle=WHITE;x.font=F(900,54);x.fillText(UP(o.line1||'Full story on our page 👆'),540,1590);x.fillStyle=SAF;x.font=F(900,52);x.fillText('@aaj__tech',540,1672);x.fillStyle=SOFT;x.font=F(600,34);x.fillText(o.line2||'Aaj ki tech news, every day ⚡',540,1740);x.textAlign='left';return c;}
function music(ac,dest,t0,D){const m=ac.createGain();m.gain.setValueAtTime(0.0001,t0);m.gain.exponentialRampToValueAtTime(0.6,t0+0.6);m.gain.setValueAtTime(0.6,t0+D-2);m.gain.exponentialRampToValueAtTime(0.0001,t0+D);const comp=ac.createDynamicsCompressor();m.connect(comp);comp.connect(dest);
 const beat=60/118;const nb=ac.createBuffer(1,ac.sampleRate*0.4,ac.sampleRate);const nd=nb.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
 const ch=[[220,261.63,329.63,392],[174.61,220,261.63,329.63],[261.63,329.63,392,493.88],[196,246.94,293.66,349.23]];
 const kick=t=>{const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(160,t);o.frequency.exponentialRampToValueAtTime(40,t+0.15);g.gain.setValueAtTime(1,t);g.gain.exponentialRampToValueAtTime(0.001,t+0.32);o.connect(g);g.connect(m);o.start(t);o.stop(t+0.34);};
 const noise=(t,type,f,gain,dur)=>{const s=ac.createBufferSource();s.buffer=nb;const fl=ac.createBiquadFilter();fl.type=type;fl.frequency.value=f;const g=ac.createGain();g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(0.001,t+dur);s.connect(fl);fl.connect(g);g.connect(m);s.start(t);s.stop(t+dur+0.02);};
 const bass=(t,f,len)=>{const o=ac.createOscillator(),fl=ac.createBiquadFilter(),g=ac.createGain();o.type='sawtooth';o.frequency.value=f;fl.type='lowpass';fl.frequency.setValueAtTime(900,t);fl.frequency.exponentialRampToValueAtTime(200,t+len);g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(0.26,t+0.015);g.gain.exponentialRampToValueAtTime(0.001,t+len);o.connect(fl);fl.connect(g);g.connect(m);o.start(t);o.stop(t+len+0.02);};
 const pad=(t,fs,dur)=>{for(const f of fs){for(const det of[-6,6]){const o=ac.createOscillator(),g=ac.createGain(),fl=ac.createBiquadFilter();o.type='sawtooth';o.frequency.value=f;o.detune.value=det;fl.type='lowpass';fl.frequency.value=1400;g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(0.022,t+0.5);g.gain.setValueAtTime(0.022,t+dur-0.4);g.gain.linearRampToValueAtTime(0.0001,t+dur);o.connect(fl);fl.connect(g);g.connect(m);o.start(t);o.stop(t+dur+0.05);}}};
 const pluck=(t,f)=>{const o=ac.createOscillator(),g=ac.createGain();o.type='triangle';o.frequency.value=f*2;g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(0.09,t+0.01);g.gain.exponentialRampToValueAtTime(0.001,t+0.25);o.connect(g);g.connect(m);o.start(t);o.stop(t+0.3);};
 const bars=Math.ceil(D/(beat*4));for(let b=0;b<bars;b++){const tb=t0+b*beat*4;const c=ch[b%4];pad(tb,c,beat*4);for(let k=0;k<4;k++){const t=tb+k*beat;if(t>t0+D)break;if(b>0||k>1)kick(t);if(b>0&&(k===1||k===3))noise(t,'bandpass',1900,0.28,0.18);if(b>0){noise(t+beat/2,'highpass',7500,0.13,0.05);noise(t+beat/4,'highpass',8000,0.05,0.03);noise(t+3*beat/4,'highpass',8000,0.05,0.03);}bass(t,c[0]/2,beat*0.45);bass(t+beat/2,c[0]/2,beat*0.4);pluck(t+beat/2,c[(k+b)%4]);}}}
function reelFrame(x,d,t,D){const W=1080,H=1920;const items=d.items||[];const IN=3.5,OUT=4.5;const per=(D-IN-OUT)/Math.max(1,items.length);
 art(x,W,H,hash(d.date||'reel'),{t,horizon:1500});
 logo(x,60,150,1);pill(x,'TECH NEWS IN 60s',1020,104,{right:true,size:28});x.fillStyle='rgba(255,255,255,0.7)';x.font=F(700,30);x.textAlign='right';x.fillText(UP(d.date||''),1020,206);x.textAlign='left';
 if(t<IN){const a=easeOut(clamp(t/0.6,0,1));x.save();x.globalAlpha=a;x.translate(0,(1-a)*40);glow(x,540,700,420,'rgba(255,138,31,A)',0.4);emoji(x,'⚡',540,790,Math.round(280*easeBack(clamp(t/0.7,0,1))),true);rich(x,'TECH NEWS',0,1060,1080,140,150,{align:'center'});rich(x,'IN *60 SECONDS*',0,1210,1080,120,130,{align:'center'});x.fillStyle=SOFT;x.font=F(700,44);x.textAlign='center';x.fillText(items.length+(items.length===1?' STORY':' STORIES')+' YOU NEED TO KNOW · '+UP(d.date||''),540,1340);x.textAlign='left';x.restore();return;}
 if(t>=D-OUT){const lt=t-(D-OUT);const a=easeOut(clamp(lt/0.6,0,1));x.save();x.globalAlpha=a;x.fillStyle='rgba(7,7,12,0.85)';x.fillRect(0,250,W,H-250);glow(x,540,820,500,'rgba(255,138,31,A)',0.35);logoStack(x,540,860,3.2*(0.9+0.1*a));x.textAlign='center';x.fillStyle=WHITE;x.font=F(900,66);x.fillText('FOLLOW FOR DAILY TECH NEWS',540,1190);x.fillStyle=SAF;x.font=F(900,76);x.fillText('@aaj__tech',540,1300);x.fillStyle=GREY;x.font=F(600,30);x.fillText('SOURCES: '+UP(d.sources||''),540,1800);x.textAlign='left';x.restore();return;}
 const idx=Math.min(items.length-1,Math.floor((t-IN)/per));const lt=t-IN-idx*per;const it=items[idx];const a=easeOut(clamp(lt/0.35,0,1));x.save();x.globalAlpha=a;x.translate((1-a)*80,0);
 x.fillStyle=WHITE;x.font=F(900,60);x.textAlign='left';x.fillText(String(idx+1).padStart(2,'0'),60,380);x.fillStyle=GREY;x.font=F(700,40);x.fillText('/ '+String(items.length).padStart(2,'0'),148,380);pill(x,UP(it.cat||'Tech'),1020,330,{right:true,size:28});
 const sz=Math.round(270*easeBack(clamp(lt/0.55,0,1)));glow(x,540,720,360,'rgba(255,138,31,A)',0.38);x.strokeStyle='rgba(255,138,31,0.6)';x.lineWidth=8;x.beginPath();x.arc(540,720,300,-0.5+lt*0.7,1.1+lt*0.7);x.stroke();x.beginPath();x.arc(540,720,300,2.6+lt*0.7,3.7+lt*0.7);x.stroke();emoji(x,it.emoji||'⚡',540,720+sz*0.36,sz,true);
 const head=UP(it.headline);const s=fit(x,head,960,4,86,58,900);const n=parse(head).length;const shown=Math.ceil(n*clamp((lt-0.25)/1.1,0,1));const r=rich(x,head,60,1180,960,s,s*1.1,{align:'center',maxTokens:shown});
 const da=clamp((lt-1.5)/0.5,0,1);x.globalAlpha=a*da;x.fillStyle=SOFT;x.font=F(600,44);wrap(x,it.detail||'',60,r.y+34,960,58,'center');x.restore();
 x.fillStyle='rgba(255,255,255,0.15)';rr(x,60,1780,960,14,7);x.fill();x.fillStyle=SAF;rr(x,60,1780,Math.max(14,960*clamp(lt/per,0,1)),14,7);x.fill();x.fillStyle=GREY;x.font=F(700,28);x.textAlign='center';x.fillText('FOLLOW @AAJ__TECH FOR DAILY TECH NEWS',540,1860);x.textAlign='left';}
function slideBg(s){if(s.__bg)return s.__bg;const W=1080,H=1920,b=cv(W,H),x=b.getContext('2d');x.fillStyle=BG;x.fillRect(0,0,W,H);x.filter='blur(40px) brightness(0.45)';x.drawImage(s,(W-W*1.8)/2,0,W*1.8,H);x.filter='none';s.__bg=b;return b;}
function slideshowFrame(x,slides,t,D){const W=1080,H=1920;const n=slides.length;const per=D/n;const i=Math.min(n-1,Math.floor(t/per));const lt=t-i*per;const s=slides[i];const z=1+0.04*(lt/per);const sw=W*z,sh=W*1.25*z;x.drawImage(slideBg(s),0,0);x.drawImage(s,(W-sw)/2,(H-sh)/2,sw,sh);const fa=i===0?1:clamp(lt/0.3,0,1);if(fa<1){x.fillStyle='rgba(7,7,12,'+(1-fa)+')';x.fillRect(0,0,W,H);}}
function record(c,draw,D,musicOn){const ac=new AudioContext();const dest=ac.createMediaStreamDestination();const t0=ac.currentTime+0.25;if(musicOn!==false)music(ac,dest,t0,D);
 const vs=c.captureStream(30);const ms=new MediaStream([...vs.getVideoTracks(),...dest.stream.getAudioTracks()]);const types=['video/mp4;codecs="avc1.42E01E,mp4a.40.2"','video/mp4;codecs=avc1','video/mp4'];const mime=types.find(t=>MediaRecorder.isTypeSupported(t));
 const rec=new MediaRecorder(ms,{mimeType:mime,videoBitsPerSecond:8000000,audioBitsPerSecond:128000});const chunks=[];rec.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data);};
 const sp=ac.createScriptProcessor(1024,1,1);const sink=ac.createGain();sink.gain.value=0;sp.connect(sink);sink.connect(ac.destination);let stopped=false;window.__aajReelProgress=0;
 return new Promise((res,rej)=>{rec.onstop=()=>{try{sp.disconnect();ac.close();}catch(e){}res(new Blob(chunks,{type:'video/mp4'}));};rec.onerror=e=>rej(e);
  sp.onaudioprocess=()=>{const t=ac.currentTime-t0;draw(clamp(t,0,D-0.001));window.__aajReelProgress=clamp(t/D,0,1);if(t>=D+0.15&&!stopped){stopped=true;rec.stop();}};rec.start(1000);});}
function reel(d,o){o=o||{};const D=o.duration||60;const c=cv(1080,1920),x=c.getContext('2d');reelFrame(x,d,0,D);return record(c,t=>reelFrame(x,d,t,D),D);}
function slideshow(canvases,o){o=o||{};canvases.forEach(slideBg);const D=o.duration||Math.min(60,Math.max(12,canvases.length*4.5));const c=cv(1080,1920),x=c.getContext('2d');slideshowFrame(x,canvases,0,D);return record(c,t=>slideshowFrame(x,canvases,t,D),D);}
async function toFiles(canvases,prefix){const out=[];for(let i=0;i<canvases.length;i++){const b=await new Promise(r=>canvases[i].toBlob(r,'image/jpeg',0.95));out.push(new File([b],prefix+'_'+(i+1)+'.jpg',{type:'image/jpeg',lastModified:Date.now()}));}return out;}
function inject(input,files){const dt=new DataTransfer();files.forEach(f=>dt.items.add(f));input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));return input.files.length;}
function dialogInput(){const dlg=document.querySelector('div[role=dialog]');const ins=[...(dlg||document).querySelectorAll('input[type=file]')];return ins.find(i=>i.multiple)||ins.pop();}
function storyInput(){return [...document.querySelectorAll('input[type=file]')].find(i=>(i.closest('div')?.innerText||'').includes('Your story'))||null;}
function preview(canvases,w){const old=document.getElementById('__aajov');if(old)old.remove();const ov=document.createElement('div');ov.id='__aajov';ov.style.cssText='position:fixed;inset:0;z-index:2147483647;background:#333;display:flex;flex-wrap:wrap;align-content:flex-start;gap:6px;padding:6px;overflow:auto';ov.onclick=()=>ov.remove();for(const c of canvases){const im=new Image();im.src=c.toDataURL('image/jpeg',0.8);im.style.cssText='width:'+(w||250)+'px;height:auto;flex:none';ov.appendChild(im);}document.body.appendChild(ov);return canvases.length;}
return {VERSION,carousel,cover,story,reel,reelFrame,slideshow,slideshowFrame,toFiles,inject,dialogInput,storyInput,preview,cv};
}
