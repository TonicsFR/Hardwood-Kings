'use strict';
/* Hardwood Kings: keeps an online match in sync.
   The host runs the real simulation and sends 30 snapshots a second. Everyone else plays them back ~70 ms
   in the past, except their own hooper and shot meter, which are predicted so controls feel instant. */
const ST=['run','shoot','land','jump','finish','move','fake','stumble'],MVT=['cross','spin','step'],BST=['held','air','net','loose','pass'],PH=['check','live','score','ft','over','done'];
const r2=v=>Math.round(v*100)/100;
/* Snapshots travel as small binary frames (about 70 bytes per player) instead of text */
const PF=26,WRAP=Math.PI*32,HZ=40;
const i16=(v,s)=>{v=Math.round(v*s);return v>32767?32767:v<-32767?-32767:v||0};
const PS=[100,100,100,100,100,1,100,1000,100,1,100,100,1,1,100,100,100,100,100,100,100,1,0,1,1,100]; // scale per player field, 0 = input ack (32 bit)
const NG={acc:0,
 /* ---------- host ---------- */
 input(m,b){if(!(b instanceof ArrayBuffer)||b.byteLength!==19)return;const d=new DataView(b),s=d.getUint32(0);if(m.inp&&s<=m.inp.seq)return;const f=d.getUint8(8);m.inp={seq:s,mx:clamp(d.getInt16(4)/1000,-1,1),my:clamp(d.getInt16(6)/1000,-1,1),sp:!!(f&1),sh:!!(f&2),cs:d.getUint16(9),cm:d.getUint16(11),cp:d.getUint16(13),rel:d.getInt16(15)/1000,rs:d.getUint16(17)};
  const l=Math.hypot(m.inp.mx,m.inp.my);if(l>1){m.inp.mx/=l;m.inp.my/=l}},
 pack(){const B=G.ball,n=G.p.length,b=new ArrayBuffer(5+(10+4+2+9)*2+n*(PF*2+2)),d=new DataView(b);let o=0;d.setUint8(0,n);d.setUint32(1,Math.round(G.hostT*1000));o=5;const w=(v,s=1)=>{d.setInt16(o,i16(v,s));o+=2};
  for(const [v,s] of [[PH.indexOf(G.phase)],[G.t,100],[G.off],[G.mustClear??-1],[G.clock,100],[G.score[0]],[G.score[1]],[G.intro,100],[G.winner??-1],[G.excite,100]])w(v,s);
  const F=G.ft;for(const v of F?[F.shooter.idx,F.i,F.n,F.ready?1:0]:[-1,0,0,0])w(v);w(G.wait?G.p.findIndex(p=>p.id===G.wait.pid):-1);w(G.wait?Math.ceil(G.wait.t):0);
  w(B.x,100);w(B.y,100);w(B.z,100);w(B.vx,100);w(B.vy,100);w(BST.indexOf(B.state));w(B.owner?B.owner.idx:-1);w(B.netT,100);w(B.sh?B.sh.shooter.idx:-1);
  for(const p of G.p){const mv=p.state==='move',a=[p.x,p.y,p.z,mv?p.mvx:p.vx,mv?p.mvy:p.vy,ST.indexOf(p.state),p.t,p.meter,p.dribble%WRAP,p.fx,p.anim%WRAP,p.spd,p.onFire?1:0,p.st,p.lag,p.stepT,p.ghost,p.reachT,p.passT,p.callT,p.celebT||0,p.fouls,p.netp&&p.netp.inp?p.netp.inp.seq:0,p.state==='finish'?p.dk||0:Math.max(0,MVT.indexOf(p.mvType)),p.ai?1:0,p.stealCD];
   for(let k=0;k<PF;k++)if(PS[k])w(a[k],PS[k]);else{d.setUint32(o,a[k]);o+=4}}
  return b},
 unpack(b){if(!(b instanceof ArrayBuffer)||b.byteLength<60)return null;const d=new DataView(b),n=d.getUint8(0);if(n!==2&&n!==4&&n!==10||b.byteLength!==5+50+n*(PF*2+2))return null;let o=5;const r=(s=1)=>{const v=d.getInt16(o)/s;o+=2;return v},k=d.getUint32(1)/1000,
   g=[1,100,1,1,100,1,1,100,1,100].map(s=>r(s)),f=[r(),r(),r(),r()],w=[r(),r()],bl=[100,100,100,100,100,1,1,100,1].map(s=>r(s)),p=[];
  for(let i=0;i<n;i++){const a=[];for(let q=0;q<PF;q++)if(PS[q])a.push(r(PS[q]));else{a.push(d.getUint32(o));o+=4}p.push(a)}return{k,g,f:f[0]<0?0:f,w:w[0]<0?0:w,b:bl,p}},
 hostTick(dt){G.hostT=(G.hostT||0)+dt;
  if(G.wait){G.wait.t-=dt;if(G.wait.t<=0){const w=G.wait;G.wait=null;FLOW.forfeit(w.pid)}}
  this.acc+=dt;const hz=G.p.length>4?30:HZ;if(this.acc<1/hz)return;this.acc=Math.min(this.acc-1/hz,1/hz);const R=G.room;if(!R)return;if(R.members.length>1)R.castBin(this.pack());if(G.evq.length){R.cast({t:'ev',e:G.evq});G.evq=[]}},
 /* ---------- client ---------- */
 reset(){this.sn=[];this.off=null;this.jit=.02;this.dly=.06;this.seq=this.seq||0;this.hist=[];this.cs=this.cs||0;this.cm=this.cm||0;this.cp=this.cp||0;this.rel=0;this.rs=-1;this.pred=null;this.err=[0,0];this.sup=false;this.sendT=0;this.lastSeen=null},
 snap(room,b){if(!G||G.net!=='client'||G.room!==room)return;const d=this.unpack(b);if(!d||d.p.length!==G.p.length)return;if(this.sn.length&&d.k<=this.sn[this.sn.length-1].k)return;
  // playback delay follows the real jitter of this connection: ~40 ms on a good line, more on bad wifi
  const o=now()-d.k;this.off=this.off===null||o<this.off?o:this.off+(o-this.off)*.004;const late=o-this.off;this.jit=late>this.jit?this.jit+(late-this.jit)*.35:this.jit+(late-this.jit)*.012;this.sn.push(d);if(this.sn.length>60)this.sn.shift()},
 events(room,E){if(!G||G.net!=='client'||G.room!==room||!Array.isArray(E))return;const g=G;for(const e of E.slice(0,80)){if(!Array.isArray(e))continue;const run=()=>{if(G===g)try{this.ev(e)}catch(_){}};e[0]==='fb'?run():setTimeout(run,this.dly*1000)}},
 ev([k,...a]){const P=G.p[a[0]];switch(k){case's':if(has(SFX,a[0]))SFX[a[0]](a[1]);break;case'pa':if(P)popAt(P,String(a[1]),a[2],a[3]);break;case'ph':popHoop(...a);break;case'pc':popScr(String(a[0]),a[1]);break;case'bh':burstHoop(...a);break;case'wf':winFX();break;
  case'fb':if(P)feedback(P,String(a[1]),a[2]);break;case'gf':if(P)greenFX0(P);break;case'cf':if(P)celebFX(P);break;case'bd':if(P)badge(P,a[1]);break;case'sy':showSay(String(a[0]));break;case'sh':{const v=clamp(+a[0]||0,0,.6);if(S.shake!==false)G.shake=v*(S.shake==='low'?.4:1);buzz(v)}}},
 target(sn,me){const a=sn.p[me.idx],st=ST[a[5]],live=sn.g[0]===1;if(st==='run'&&live&&!this.pred){const q={x:a[0],y:a[1],vx:a[3],vy:a[4],st:a[13],lag:a[14],onFire:!!a[12],a:me.a,b:me.b,badges:me.badges,spd:0,ghostly:true},bo=sn.b[6],has1=bo===me.idx,o=other(me);
   for(const h of this.hist)if(h.s>a[22]){q.lag-=h.dt;runMove(q,h,h.dt,has1,o)}return[q.x,q.y,Math.hypot(q.vx,q.vy),q.st]}
  const age=live?clamp(now()-this.off-sn.k,0,.12):0;return[clamp(a[0]+a[3]*age,.8,FULL?93.2:49.2),clamp(a[1]+a[4]*age,1,FULL?49:46.5),a[11],a[13]]},
 clientTick(dt){const L=this.sn[this.sn.length-1],me=viewer();if(me)this.clientInput(dt,me,L);if(!L)return;
  const g=L.g,wasPh=G.phase;G.phase=PH[g[0]]||'live';G.t=g[1];setOff(g[2]);G.mustClear=g[3]<0?null:g[3];G.clock=g[4];G.score[0]=g[5];G.score[1]=g[6];G.intro=g[7];G.winner=g[8];G.excite=Math.max(G.excite,g[9]*.9);G.wait=L.w&&G.p[L.w[0]]?{name:G.p[L.w[0]].name,t:L.w[1]}:null;
  G.ft=L.f&&G.p[L.f[0]]?{shooter:G.p[L.f[0]],i:L.f[1],n:L.f[2],ready:!!L.f[3]}:null;G.time+=dt;
  // pick the two snapshots around the playback time
  this.dly+=(clamp(1/HZ+this.jit*1.25+.008,.04,.17)-this.dly)*Math.min(1,dt*1.5);const T=now()-this.off-this.dly,N=this.sn;let i=N.length-1;while(i>0&&N[i].k>T)i--;const A=N[i],B2=N[i+1]||null,u=B2?clamp((T-A.k)/(B2.k-A.k||1),0,1):0,ex=B2?0:clamp(T-A.k,0,.1);
  const lp=(a,b,k)=>b&&Math.abs(b[k]-a[k])<6?a[k]+(b[k]-a[k])*u:a[k];
  for(const p of G.p){const mine=p===me,a=mine?L.p[p.idx]:A.p[p.idx],b=mine||!B2?null:B2.p[p.idx];p.z=lp(a,b,2);p.vx=a[3];p.vy=a[4];if(!mine){p.x=lp(a,b,0)+(a[5]===0?a[3]*ex:0);p.y=lp(a,b,1)+(a[5]===0?a[4]*ex:0);p.anim=b&&b[10]>a[10]?a[10]+(b[10]-a[10])*u:a[10];p.spd=a[11];p.st=a[13]}
   p.state=ST[a[5]]||'run';p.t=a[6];p.meter=lp(a,b,7);p.dribble=b&&b[8]>=a[8]?a[8]+(b[8]-a[8])*u:a[8];p.fx=a[9]<0?-1:1;p.onFire=!!a[12];p.lag=a[14];p.stepT=a[15];p.ghost=a[16];p.reachT=a[17];p.passT=a[18];p.callT=a[19];p.celebT=a[20];p.fouls=a[21];p.state==='finish'?p.dk=DUNKS[a[23]]?a[23]:0:p.mvType=MVT[a[23]]||'cross';p.sub=!!a[24]&&p.human;p.stealCD=a[25];
   const ce=p.cos.celeb;p.celebPose=ce&&ce.pose;p.celebFx=ce&&ce.fx}
  if(me){const tg=this.target(L,me);if(this.lastSeen!==L){if(this.lastSeen){const o=this.target(this.lastSeen,me);this.err[0]+=o[0]-tg[0];this.err[1]+=o[1]-tg[1];if(Math.hypot(...this.err)>5)this.err=[0,0]}this.lastSeen=L;const ack=L.p[me.idx][22];while(this.hist.length&&this.hist[0].s<=ack-12)this.hist.shift()}
   const f=Math.exp(-dt*11);this.err[0]*=f;this.err[1]*=f;me.x=tg[0]+this.err[0];me.y=tg[1]+this.err[1];me.spd=tg[2];me.st=tg[3];me.anim+=dt*me.spd*.9;
   if(me.state==='run'&&L.b[6]===me.idx&&Math.abs(me.inp.mx)>.2)me.fx=Math.sign(me.inp.mx);
   const pr=this.pred;if(pr){const s=ST[L.p[me.idx][5]];if(s==='shoot')pr.seen=true;if(s==='finish'||s==='fake'||(pr.seen&&s!=='shoot')||(!pr.seen&&pr.age>.5)||L.b[6]!==me.idx&&pr.seen)this.pred=null;else{me.state='shoot';me.meter=pr.m;me.z=(pr.ft?.6:1.5)*Math.sin(Math.min(1,pr.m/.8)*Math.PI/2)}}}
  // ball
  const B=G.ball,a=A.b,b=B2&&B2.b,tele=b&&Math.hypot(b[0]-a[0],b[1]-a[1])>7;B.state=BST[a[5]]||'loose';B.owner=G.p[a[6]]||null;B.netT=a[7];B.sh=G.p[a[8]]?{shooter:G.p[a[8]]}:null;B.vx=a[3];B.vy=a[4];
  for(const [k,ix] of [['x',0],['y',1],['z',2]])B[k]=b&&!tele?a[ix]+(b[ix]-a[ix])*u:a[ix]+(ix<2&&B.state!=='held'?a[ix+3]*ex:0);
  if(B.owner&&B.owner===me)holdBall(me,B);
  if(B.state==='air'){if(!lowQ()){B.trail.push([B.x,B.y,B.z]);if(B.trail.length>14)B.trail.shift()}}else if(B.state==='held')B.trail.length=0;else if(B.trail.length)B.trail.shift();
  if(wasPh!==G.phase&&G.phase==='check')B.trail.length=0;fxTick(dt)},
 clientInput(dt,me,L){readHuman(me);defAssist(me);const I=me.inp;I.shP=I.sh&&!I.psh;I.shR=!I.sh&&I.psh;const mvP=I.mv&&!I.pmv,psP=I.ps&&!I.pps;I.psh=I.sh;I.pmv=I.mv;I.pps=I.ps;
  if(I.shP){this.cs++;this.sup=false;if(L&&!this.pred&&L.b[6]===me.idx){const ph=PH[L.g[0]],st=ST[L.p[me.idx][5]],ft=ph==='ft'&&G.ft&&G.ft.ready&&G.ft.shooter===me;
     if(ft||(ph==='live'&&(st==='run'||st==='move')&&G.mustClear!==me.side)){const d=hoopD(me)||.01,sp=Math.hypot(me.vx,me.vy),dot=sp>.1?(me.vx*(HX-me.x)+me.vy*(HY-me.y))/d/sp:0;if(ft||!(d<4.6||(d<takeoff(me)&&dot>.55&&sp>9)))this.pred={m:0,age:0,ft,held:true,seen:false}}}}
  if(mvP)this.cm++;if(psP)this.cp++;const pr=this.pred;
  if(pr){pr.age+=dt;if(pr.held){pr.m+=dt/(pr.ft?.6:.55);if(I.shR||!I.sh||pr.m>=1.15){pr.held=false;pr.m=Math.min(pr.m,1.15);this.rel=pr.m;this.rs=this.cs;if(I.sh)this.sup=true}}}
  else if(I.shR){this.rel=me.meter;this.rs=this.cs}
  const still=!!pr;this.hist.push({s:++this.seq,dt,mx:still?0:I.mx,my:still?0:I.my,sp:I.sp});if(this.hist.length>120)this.hist.shift();
  this.sendT+=dt;if(this.sendT<1/65&&!I.shP&&!I.shR&&!mvP&&!psP)return;this.sendT=0;const R=G.room;if(R&&R.link)R.link.bin(this.packIn(I))},
 packIn(I){const b=new ArrayBuffer(19),d=new DataView(b);d.setUint32(0,this.seq);d.setInt16(4,i16(I.mx,1000));d.setInt16(6,i16(I.my,1000));d.setUint8(8,(I.sp?1:0)|(I.sh&&!this.sup?2:0));d.setUint16(9,this.cs&65535);d.setUint16(11,this.cm&65535);d.setUint16(13,this.cp&65535);d.setInt16(15,i16(this.rel,1000));d.setUint16(17,this.rs&65535);return b}
};
// 0 at take-off, 1 when the ball goes through
const dunkQ=p=>clamp(p.t/((DUNKS[p.dk]||DUNKS[1])[2]*.62),0,1);
function holdBall(p,B){if(p.state==='shoot'||p.state==='fake'){B.x=p.x+.1;B.y=p.y;B.z=p.z+p.hFt+.9}else if(p.state==='finish'){B.x=p.x+(HX-p.x)*.15;B.y=p.y-.3;B.z=p.z+p.hFt*.95+.6;
  if(p.dk>1){const q=dunkQ(p),f=p.fx<0?-1:1,s=Math.sin(q*Math.PI),top=p.hFt*.95+.9,sh=p.hFt*.78;let x=0,z=top;switch(p.dk){
   case 2:x=f*(.75-.2*q);z=top+.5*q;break;                                         // one hand, arm cocked high
   case 3:x=-f*1.15*s+f*.35*q;z=top+.4-1.5*s;break;                                // tomahawk: down behind the head, then over the top
   case 4:x=-f*.5*q;z=top+.5*s;break;                                              // reverse: over the back of the head
   case 5:{const a=q*Math.PI*2;x=-f*Math.sin(a)*2.5;z=sh+Math.cos(a)*(top-sh+.5);break} // windmill: one full circle of the arm
   case 6:z=top+.5;break;                                                          // 360: both hands high while the body turns
   case 7:x=q<.5?f*(1.5-3.4*q):f*(-.2-2.2*Math.sin((q-.5)*2*Math.PI)*.75);z=q<.5?sh-(sh-p.hFt*.3)*Math.sin(q*Math.PI):p.hFt*.3+(top+.4-p.hFt*.3)*(1-Math.cos((q-.5)*2*Math.PI))/2} // under the leg, out the back, up and in
   B.x=p.x+x;B.y=p.y+(p.dk===4?-.35:.2);B.z=p.z+z}}else{B.x=p.x+(p.fx<0?-.85:.85);B.y=p.y+.35;B.z=.4+Math.abs(Math.sin(p.dribble))*2.3}}
