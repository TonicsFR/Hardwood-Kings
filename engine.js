'use strict';
/* Hardwood Kings: match simulation, AI and rendering. One official ruleset for every mode. */
/* ================= COMMENTARY ================= */
const LINES={
 make3:['{n} from downtown!','Splash! {n} lets it fly and buries it.','Bang! Three more for {n}.','Way back, and it drops! {n} from deep.','{n} with the dagger from beyond the arc.'],
 make2:['{n} gets it to go.','Smooth pull-up from {n}.','{n} rises and knocks it down.','Bucket. {n} keeps the scoreboard moving.','Mid-range money from {n}.'],
 layup:['{n} slices to the rim and lays it in.','Easy two for {n} at the cup.','{n} finishes through traffic!','Nice touch off the glass from {n}.'],
 dunk:['OH! {n} throws it DOWN!','Hammer time! {n} with the jam!','{n} rises up and rocks the rim!','The building is shaking after that {n} slam!'],
 green:['Perfect release by {n}. Never a doubt.','{n} timed that one to the millisecond.'],
 ankles:['{o} is on the floor! {n} broke the ankles!','WHOA! {n} sends {o} to the hardwood!','That is disrespectful! {n} just cooked {o}!'],
 block:['Rejected! {n} says not in here!','{n} with the emphatic swat!','Get that outta here! {n} protects the rim!','{n} pins it! What a block!'],
 steal:['{n} picks {o}\'s pocket!','Quick hands by {n}! Turnover.','{n} reads it and takes it away.','Stripped! {n} with the steal.'],
 airball:['Airball! The crowd lets {n} hear it.','That one didn\'t even draw iron. Rough look for {n}.'],
 clock:['Shot clock violation! Great defense.','Time runs out on {n}. Turnover.'],
 gamepoint:['Game point for {n}! One more bucket.','{n} is one score away from closing this out.'],
 run:['{n} is heating up, that\'s {k} straight scores!','{n} on a run! {k} in a row and {o} needs an answer.'],
 win:['And that\'s the ballgame! {n} wins it {s}.','{n} closes it out, {s}! What a performance.','Final: {s}. {n} takes this one!'],
 intro:['Welcome in, everybody! {n} against {o} tonight, first to {to}, win by 2.','Big matchup on the court: {n} versus {o}. Let\'s get it going!','The crowd is buzzing. {n} and {o}, first to {to}. Here we go!'],
 foul:['Whistle! Foul on {o}.','{o} got too much of {n} there. Foul.','The ref has seen enough. That\'s on {o}.'],
 charge:['Offensive foul! {o} planted and took the charge from {n}.','{o} draws the charge! Smart defense.'],
 and1:['AND ONE! {n} scores through the contact!','Bucket and the foul! {n} heads to the line.'],
 ft:['{n} steps to the line.','{n} at the stripe. Nice and easy.'],
 fire:['{n} is ON FIRE!','Three straight for {n}. Somebody cool this off!']};
const quiet=()=>!G||G.mode==='gym'||G.mode==='tut';
function say(type,n,o,x){if(quiet())return;const L=LINES[type];if(!L)return;
 const t=pick(L).replace(/\{n\}/g,n||'').replace(/\{o\}/g,o||'').replace(/\{k\}/g,x&&x.k||'').replace(/\{s\}/g,x&&x.s||'').replace(/\{to\}/g,G.to);
 emit('sy',t);showSay(t)}
function showSay(t,late){if(S.comm==='off')return;if(!late&&G&&G.intro>.1){const g=G;setTimeout(()=>{if(G===g)showSay(t,1)},G.intro*1000);return}const el=$('#booth');$('#boothTxt').textContent=t;el.classList.remove('on');void el.offsetWidth;el.classList.add('on');clearTimeout(say.h);say.h=setTimeout(()=>el.classList.remove('on'),3400);
 if(S.comm==='voice'&&S.sfx&&window.speechSynthesis){try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.rate=1.1;u.pitch=.95;u.volume=clamp(S.vol*(S.volV??1),0,1);speechSynthesis.speak(u)}catch(e){}}}
function highlight(type){if(quiet()||G.net||S.replays===false)return;G.hl={type,t:G.time}}
/* ================= REPLAY ================= */
const RBUF=[];
function snapG(){const B=G.ball;return{tm:G.time,P:G.p.map(p=>[p.x,p.y,p.z,p.vx,p.vy,p.state,p.t,p.meter,p.spd,p.anim,p.dribble,p.xside,p.fx,p.reachT,p.mvType,p.onFire,p.dk||0]),B:[B.x,B.y,B.z,B.vx,B.vy,B.state,B.netT,B.owner?B.owner.idx:-1]}}
function applyG(sn){G.p.forEach((p,i)=>{[p.x,p.y,p.z,p.vx,p.vy,p.state,p.t,p.meter,p.spd,p.anim,p.dribble,p.xside,p.fx,p.reachT,p.mvType,p.onFire,p.dk]=sn.P[i]});
 const B=G.ball,b=sn.B;[B.x,B.y,B.z,B.vx,B.vy,B.state,B.netT]=b;B.owner=b[7]>=0?G.p[b[7]]:null}
function recordFrame(){if(quiet()||G.net||S.replays===false||G.replay||G.intro>0)return;RBUF.push(snapG());while(RBUF.length&&RBUF[0].tm<G.time-8)RBUF.shift()}
function maybeReplay(){const h=G.hl;if(!h||G.time-h.t>7)return;G.hl=null;G.replayAt=G.time+.85;G.replayType=h.type;G.replayCenter=h.t}
function startReplay(){const c=G.replayCenter,fr=RBUF.filter(f=>f.tm>=c-1.9&&f.tm<=Math.min(G.time,c+1.5));G.replayAt=null;if(fr.length<12)return;
 G.replay={frames:fr,rt:fr[0].tm,end:fr[fr.length-1].tm,live:snapG(),liveSh:G.ball.sh,type:G.replayType,i:0};G.ball.trail.length=0;SFX.whoosh()}
function replayTick(dt){const R=G.replay;R.rt+=dt*.55;while(R.i<R.frames.length-1&&R.frames[R.i+1].tm<=R.rt)R.i++;applyG(R.frames[R.i]);
 if(R.rt>=R.end||R.skip){applyG(R.live);G.ball.sh=R.liveSh;G.replay=null}}

/* ================= GAME ================= */
let G=null;
const keys={};
const SCHEMES={
 get solo(){const k=S.keys;return{u:['KeyW','ArrowUp'],d:['KeyS','ArrowDown'],l:['KeyA','ArrowLeft'],r:['KeyD','ArrowRight'],sp:[k.sp,'ShiftRight'],sh:[k.sh,'Space'],mv:[k.mv],ps:[k.ps,'KeyE'],pad:0}},
 p1:{u:['KeyW'],d:['KeyS'],l:['KeyA'],r:['KeyD'],sp:['ShiftLeft'],sh:['KeyF','Space'],mv:['KeyG'],ps:[],pad:0},
 p2:{u:['ArrowUp'],d:['ArrowDown'],l:['ArrowLeft'],r:['ArrowRight'],sp:['ShiftRight','Slash','Numpad0'],sh:['Period','Numpad1','Enter'],mv:['Comma','Numpad2'],ps:[],pad:1}};
/* ---------- events: everything the sim shows or plays also goes to online players ---------- */
let muteEv=0;
function emit(...a){if(G&&G.net==='host'&&!muteEv)G.evq.push(a)}
const sfx=(n,v)=>{if(!SFX[n])return;SFX[n](v);emit('s',n,v)};
const shk=v=>{if(S.shake!==false)G.shake=v*(S.shake==='low'?.4:1);buzz(v);emit('sh',v)};
// phone and controller rumble on big plays
function buzz(v){if(!S.vib||!G||G.solo&&G.p[0].ai)return;try{if(bodyC.contains('touch')&&navigator.vibrate)navigator.vibrate(Math.round(30+v*90));else if(lastDev==='pad')for(const g of navigator.getGamepads())if(g&&g.vibrationActuator)g.vibrationActuator.playEffect('dual-rumble',{duration:90+v*250,strongMagnitude:Math.min(1,v*1.6),weakMagnitude:.5})}catch(e){}}
const anyK=a=>a.some(k=>keys[k]);

const mkAI=diff=>({diff,t:0,mt:0,rt:0,plan:'drive',sx:25,sy:20,gx:25,gy:20,rel:.78,cp:false,cj:false,cd:0,bite:0,sb:2,sCD:0,fakeNext:false,pt:1,st:0});
function mkPlayer(side,build,eq,name,ai,diff,extra){
 const a=matchA(build.a);const p={side,b:build,a,name,eq,cos:cosFrom(eq),skin:SKINS[build.skin]||SKINS[2],num:build.num,hFt:build.h/12,
  reach:build.h/12*1.33+build.ws/12,badges:badgesOf(a),x:25,y:30,z:0,vz:0,vx:0,vy:0,fx:1,fy:-1,st:100,state:'run',t:0,meter:0,
  inp:{mx:0,my:0,sp:false,sh:false,mv:false,ps:false,shP:false,shR:false,mvP:false,psP:false,psh:false,pmv:false,pps:false},moveCD:0,stealCD:0,lag:0,rec:0,stepT:0,combo:0,comboT:0,
  anim:0,spd:0,ghost:0,reachT:0,dribble:0,xside:1,noGrab:0,callT:0,passT:0,fouls:0,fireN:0,onFire:false,
  bchips:[],bcd:{},wasSprint:false,
  stats:{pts:0,fga:0,fgm:0,tpa:0,tpm:0,greens:0,stl:0,blk:0,ank:0,paint:0,dunks:0,fouls:0,ftm:0,fta:0,chg:0,tov:0,ast:0,reb:0,shots:[]},
  ai:ai?mkAI(diff):null,human:!ai};
 Object.assign(p,extra||{});return p}

/* cfg: {mode, size, to, court, me, net, seats:[{side,build,eq,name,ai,diff,scheme,tag,id}], firstOff, chapter} */
// teams never wear colours you could mix up
const kitRGB=id=>{const h=String(CI[id].d.a||'#888888').replace('#','');return[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)||0)},kitClash=(a,b)=>{if(a===b)return true;const x=kitRGB(a),y=kitRGB(b);return Math.hypot(x[0]-y[0],x[1]-y[1],x[2]-y[2])<110};
function startMatch(cfg){const jers=[];{const f=cfg.size===5;if(!f){HX=25;HY=5.25;HD=1}if(FULL!==f){FULL=f;resize()}}
 const P=cfg.seats.map((s,i)=>{const eq={...s.eq},mate=cfg.seats.find((q,k)=>k<i&&q.side===s.side);
  if(!CI[eq.jersey])eq.jersey='j_red';if(mate)eq.jersey=jers[s.side];else{if(s.side===1&&jers[0]&&kitClash(eq.jersey,jers[0]))eq.jersey=kitClash('j_white',jers[0])?'j_black':'j_white';jers[s.side]=eq.jersey}
  const p=mkPlayer(s.side,s.build,eq,s.name,s.ai,s.diff,{scheme:s.scheme,ring:TEAMC[s.side],tag:s.tag||s.name,id:s.id,idx:i});p.netp=s.netp||null;return p});
 const solo=cfg.mode==='gym'||cfg.mode==='tut';
 G={me:0,size:1,to:TO,net:null,...cfg,p:P,ball:{state:'held',owner:null,x:25,y:30,z:3,vx:0,vy:0,vz:0,sh:null,trail:[],netT:0,pb:0},
  phase:'check',t:0,off:0,mustClear:null,clock:14,score:[0,0],pops:[],parts:[],shake:0,flash:0,fb:null,over:false,paused:false,time:0,clockMax:14,teamF:[0,0],ft:null,pendingFT:null,deflect:null,cam:{x:0,y:0,z:1,ax:.5,init:false},flashes:[],excite:0,intro:0,introMax:3.2,replay:null,replayAt:null,hl:null,gp:{},run:null,prRet:0,solo,evq:[],chk:[0,0],marker:null,asT:0};
 if(FULL)G.clockMax=G.clock=24;
 if(solo){G.clockMax=99;G.clock=99;P[1].parked=true;P[1].noGrab=1e9}
 buildCourt(cfg.court);assignMarks(true);
 setupCheck(cfg.firstOff||0);
 {const bo=$('#booth');if(bo)bo.classList.remove('on');clearTimeout(say.h);try{window.speechSynthesis&&speechSynthesis.cancel()}catch(e){}}
 RBUF.length=0;if(!solo){G.intro=S.introS===false&&!cfg.net?.01:G.introMax;G.excite=.6;SFX.cheer(.1)}
 hudInit();if(!solo&&G.net!=='client'){const g=G;setTimeout(()=>{if(G===g)say('intro',teamName(0),teamName(1))},350)}}
const teamP=s=>G.p.filter(p=>p.side===s);
const teamName=s=>{const t=teamP(s);return t.length>2?`Team ${t[0].name}`:t.map(p=>p.name).join(' & ')};
const viewer=()=>G.p[G.me]||null;

function setupCheck(side){const A=teamP(side),D=teamP(1-side),o=A[G.chk[side]++%A.length],d=(D.includes(o.mk)&&o.mk)||D[0];setOff(side);G.pT=0;G.mustClear=null;G.clock=G.clockMax;G.phase='check';G.t=G.solo?.15:1.1;G.deflect=null;G.ft=null;G.assist=null;G.lastO=o;
 for(const p of G.p){p.state='run';p.z=0;p.vz=0;p.vx=p.vy=0;p.lag=0;p.rec=0;p.stepT=0;p.meter=0;p.t=0;p.callT=0;if(!p.parked)p.noGrab=0;if(p.ai){p.ai.sb=1+Math.round(p.ai.diff*2);p.ai.bite=0;p.ai.cp=false;p.ai.sCD=.8;p.ai.pt=1;p.ai.st=0}}
 if(!G.solo||!G.kept){o.x=25+rnd(-1,1);o.y=FULL?43:33.5}d.x=25;d.y=FULL?35:27;o.fx=1;G.kept=true;
 if(A.length>2){const SP=[[38,6.5],[43.5,21],[6.5,21],[4.5,6]],L=A.filter(p=>p!==o).sort((a,b)=>b.hFt-a.hFt),R=D.filter(p=>p!==d).sort((a,b)=>b.hFt-a.hFt),fl=Math.random()<.5;o.mk=d;d.mk=o;
  L.forEach((m,i)=>{const q=R[i],x=fl?50-SP[i][0]:SP[i][0],y=SP[i][1];m.x=x;m.y=y;m.ai&&(m.ai.sx=x,m.ai.sy=y,m.ai.st=rnd(2,4));if(q){q.x=x+(25-x)*.28;q.y=y+(5.25-y)*.28;m.mk=q;q.mk=m}})}
 else if(A.length>1){const m=A.find(p=>p!==o),dm=D.find(p=>p!==d),r=Math.random()<.5;m.x=r?43:7;m.y=21;dm.x=r?38.5:11.5;dm.y=17.5;o.mk=d;d.mk=o;m.mk=dm;dm.mk=m}
 for(const p of G.p)if(p.parked){p.x=48;p.y=45.5}
 if(FULL)for(const p of G.p){[p.x,p.y]=spot(p.x,p.y);p.fx=p.side===side?HD:-HD;if(p.ai)[p.ai.sx,p.ai.sy]=spot(p.ai.sx,p.ai.sy)}
 G.ball.state='held';G.ball.owner=o;G.ball.sh=null;G.ball.pass=null;G.ball.trail.length=0}
// possession decides which hoop is live. In full court team 1 attacks to the right, team 2 to the left
function setOff(s){const ch=G.off!==s;G.off=s;if(ch)G.mr=0;if(FULL){HD=s===0?1:-1;HX=HD>0?FL-5.25:5.25;HY=25;if(ch)for(const p of G.p)if(p.ai){p.ai.st=0;p.ai.t=0;p.ai.rt=0}}}
const TEAMC=['#4cc9ff','#ff7a1a'];
const foes=p=>G.p.filter(q=>q.side!==p.side);
const matesOf=p=>G.p.length>2?G.p.filter(q=>q.side===p.side&&q!==p):[];
// the teammate that matters right now. 2v2: the other one. 5v5: whoever has the ball, or the one you would pass to
function mateOf(p){if(G.p.length===2)return null;const L=matesOf(p);if(L.length===1)return L[0];const o=G.ball.owner;if(o&&o!==p&&o.side===p.side)return o;return passTo(p,L)}
// pass target in 5v5: the way you point the stick, or the most open teammate
function passTo(p,L){const I=p.inp,m=Math.hypot(I.mx,I.my),aim=!p.ai&&m>.3;let b=null,bv=-1e9;for(const q of L){if(q.state==='stumble')continue;const d=dist(p,q)||1;let v;
  if(aim)v=((q.x-p.x)*I.mx+(q.y-p.y)*I.my)/d/m*10-d*.08;else{let near=99;for(const f of foes(p))near=Math.min(near,dist(f,q));v=Math.min(near,10)*(.7+q.a.three*.004)-d*.12-Math.max(0,hoopD(q)-24)*.5+(q.callT>0?8:0)+(hoopD(q)<8?1.5:0)+(laneClear(p,q)?3:0);if(FULL)v-=Math.max(0,d-36)*.4}
  if(p.ptg===q)v+=.6;if(v>bv){bv=v;b=q}}return p.ptg=b||L[0]}
// who guards whom: the pairing with the least ground to cover, with some stickiness so defenders don't flip-flop
function assignMarks(force){if(G.p.length===2){G.p[0].mk=G.p[1];G.p[1].mk=G.p[0];return}if(G.p.length>4){marks5();return}
 for(const s of [0,1]){const [a,b]=teamP(s),[c,d]=teamP(1-s);const sz=(p,q)=>dist(p,q)+Math.abs(p.hFt-q.hFt)*5,c1=sz(a,c)+sz(b,d),c2=sz(a,d)+sz(b,c),cur=a.mk===c?1:a.mk===d?2:0;
  const k=force||!cur?(c1<=c2?1:2):cur===1?(c2<c1-5?2:1):(c1<c2-5?1:2);a.mk=k===1?c:d;b.mk=k===1?d:c}}
function marks5(){for(const s of [0,1]){const A=teamP(s),B=teamP(1-s),n=A.length,co=A.map(a=>B.map(b=>dist(a,b)+Math.abs(a.hFt-b.hFt)*5-(a.mk===b?6:0)));let best=1e9,bp=null;const go=(i,us,c,p)=>{if(c>=best)return;if(i===n){best=c;bp=p.slice();return}for(let j=0;j<n;j++)if(!(us>>j&1)){p[i]=j;go(i+1,us|1<<j,c+co[i][j],p)}};go(0,0,0,[]);if(bp)A.forEach((a,i)=>a.mk=B[bp[i]])}}
// nearest opponent
const other=p=>{if(G.p.length===2)return G.p[1-p.idx];let b=null,bd=1e9;for(const q of G.p){if(q.side===p.side)continue;const d=dist(p,q);if(d<bd){bd=d;b=q}}return b};
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const hoopD=p=>Math.hypot(p.x-HX,p.y-HY);
// full court, after a basket or a turnover: nobody resets. The nearest good handle takes it out under the hoop and everyone runs
function inbound(side){const x0=HX,y0=HY;let o=null,bv=1e9;for(const p of teamP(side)){const v=Math.hypot(p.x-x0,p.y-y0)-p.a.handle*.2;if(v<bv){bv=v;o=p}}
 for(const p of G.p){p.state='run';p.z=0;p.vz=0;p.lag=0;p.rec=0;p.stepT=0;p.meter=0;p.t=0;p.callT=0;p.noGrab=0;if(p.ai){p.ai.sb=1+Math.round(p.ai.diff*2);p.ai.bite=0;p.ai.cp=false;p.ai.sCD=1.5;p.ai.pt=1}}
 o.x=clamp(x0+(x0>47?2.5:-2.5),2,92);o.y=y0+(o.y<y0?-5:5);setOff(side);G.pT=0;G.mustClear=null;G.clock=G.clockMax;G.phase='check';G.t=.35;G.deflect=null;G.ft=null;G.assist=null;G.lastO=o;G.lastShot=null;marks5();o.fx=HD;
 const B=G.ball;B.state='held';B.owner=o;B.sh=null;B.pass=null;B.trail.length=0}
const isThree=(x,y)=>{[x,y]=hc(x,y);return half3(x,y)};
const half3=(x,y)=>y<14?Math.abs(x-25)>=22:Math.hypot(x-25,y-5.25)>=23.75;

// every balance knob that matters, tuned with simulated games so no build or side of the ball dominates
const BAL={reach:6,first:.0085,body:.56,def:1.03,wait:1.75,sag:.1,earn:.29,heavy:.42,open:.13,green:.75,jump:.4,pin:.26,blkWait:.6,shake:.2,steal:.075,sel:.115,ankle:.012,ankleUp:1.21,front:.3,react:.25,ankleCD:14,stam:2,glue:2.5,rebR:.2};
// how open the ball is to a defender's reach: ball on the defender's side, mid-dribble = exposed
function exposure(d,h){const B=G.ball;if(B.owner!==h)return 0;const bx=B.x-h.x,by=B.y-h.y,tx=d.x-h.x,ty=d.y-h.y,tl=Math.hypot(tx,ty)||1,bl=Math.hypot(bx,by)||1;
 const side=(bx*tx+by*ty)/(tl*bl),ph=Math.abs(Math.sin(h.dribble)),mid=1-Math.min(1,Math.abs(ph-.45)/.55);return clamp(.5+side*.38+(mid-.5)*.34,0,1)}
// light help staying in front of the ball-handler: the same for every human player
function defAssist(p){const B=G.ball,q=B.owner,lvl='low';if(!q||q.side===p.side||p.parked)return;if(matesOf(p).some(m=>dist(m,q)<dist(p,q)))return;if(G.phase!=='live'||p.state!=='run'||p.lag>0)return;const dq=dist(p,q);if(dq>11)return;
 const hd=hoopD(q)||.01,gd=3,gx=q.x+(HX-q.x)/hd*gd,gy=q.y+(HY-q.y)/hd*gd,dx=gx-p.x,dy=gy-p.y,dl=Math.hypot(dx,dy);if(dl<.3)return;
 const I=p.inp,inMag=Math.hypot(I.mx,I.my),s=lvl==='high'?(inMag<.1?.85:.35):(inMag<.1?.5:.16),m=Math.min(1,dl/2);
 I.mx=I.mx*(1-s)+dx/dl*m*s;I.my=I.my*(1-s)+dy/dl*m*s}
const TOUCH={mx:0,my:0,sh:false,mv:false,ps:false,sp:false,stickSp:false};
let INLOCK=false; // true while a menu or text box has the keyboard
function readHuman(p){const s=SCHEMES[p.scheme]||SCHEMES.solo,I=p.inp;if(INLOCK){I.mx=I.my=0;I.sp=I.sh=I.mv=I.ps=false;return}
 let mx=(anyK(s.r)?1:0)-(anyK(s.l)?1:0),my=(anyK(s.d)?1:0)-(anyK(s.u)?1:0);
 if(p.scheme!=='p2'&&(TOUCH.mx||TOUCH.my)){mx=TOUCH.mx;my=TOUCH.my}
 let sp=anyK(s.sp),sh=anyK(s.sh),mv=anyK(s.mv),ps=anyK(s.ps);
 try{const pads=navigator.getGamepads?navigator.getGamepads():[];const gp=pads&&pads[s.pad];if(gp&&gp.connected){const ax=gp.axes[0]||0,ay=gp.axes[1]||0;if(Math.hypot(ax,ay)>S.dz){mx=ax;my=ay}
  const b=i=>!!(gp.buttons[i]&&gp.buttons[i].pressed);if(b(14))mx=-1;if(b(15))mx=1;if(b(12))my=-1;if(b(13))my=1;
  if(b(0)||b(1)||b(2))lastDev='pad';sh=sh||b(0);mv=mv||b(2);ps=ps||b(1);sp=sp||b(7)||b(5)}}catch(e){}
 if(p.scheme!=='p2'){sh=sh||TOUCH.sh;mv=mv||TOUCH.mv;ps=ps||TOUCH.ps;sp=sp||TOUCH.sp||(S.edge!==false&&TOUCH.stickSp);if(S.spT){if(sp&&!p.spR)p.spOn=!p.spOn;p.spR=sp;if(!mx&&!my)p.spOn=false;sp=!!p.spOn}}
 const m=Math.hypot(mx,my);if(m>1){mx/=m;my/=m}I.mx=mx;I.my=my;I.sp=sp;I.sh=sh;I.mv=mv;I.ps=ps}
let lastDev='kb';
// inputs from an online player. Presses arrive as counters, so a lost packet can never swallow a tap
function readNet(p){const I=p.inp,N=p.netp.inp;if(!N){I.mx=I.my=0;I.sp=I.sh=I.mv=I.ps=false;return}
 const c=p.seen||(p.seen={sh:N.cs,mv:N.cm,ps:N.cp});I.mx=N.mx;I.my=N.my;I.sp=N.sp;I.sh=N.sh;I.mv=false;I.ps=false;
 if(N.cs!==c.sh){c.sh=N.cs;I.sh=true;I.psh=false}
 if(N.cm!==c.mv){c.mv=N.cm;I.mv=true;I.pmv=false}
 if(N.cp!==c.ps){c.ps=N.cp;I.ps=true;I.pps=false}
 // the shooter's own screen decides the release point, so lag never costs you a green
 if(p.state==='shoot'&&!I.sh&&N.rs===c.sh&&Math.abs(N.rel-p.meter)<.9)p.netRel=clamp(N.rel,0,1.15);else p.netRel=null}

/* How defense works on a jump shot:
   - wide open (contest under 13%): full green band, and a good miss-timed shot can still drop
   - contested: the band is cut in half at once, keeps shrinking with the contest, and only a green goes in
   - heavy (42% and up), or a defender glued to you the whole way: no band. The shot cannot go in, whatever your rating
   Space counts when you rise. A late closeout can shrink the band but never erase a look you earned, and how much
   it shrinks depends on the defender's perimeter defense */
const lockF=c=>c>=BAL.heavy?0:c<=BAL.open?1:.5-(c-BAL.open)/(BAL.heavy-BAL.open)*.38;
function shotWindow(p){const a=p.a,d=hoopD(p)||.01,three=isThree(p.x,p.y),attr=three?a.three:a.mid,hx=(HX-p.x)/d,hy=(HY-p.y)/d;
 let cont=0,bq=null,bdd=0,bf=0,glue=false;
 for(const q of G.p){if(q.side===p.side)continue;const dd=dist(p,q)||.01,front=hx*(q.x-p.x)/dd+hy*(q.y-p.y)/dd,frontF=clamp((front+.3)/1.3,0,1);
  const near=clamp((BAL.reach-dd)/(BAL.reach-2),0,1)*(.25+.75*frontF);let c=near*BAL.body;if(q.z>.35&&dd<6)c+=BAL.jump*clamp((6-dd)/3,0,1)*(.4+.6*frontF);if(q.lag>0)c*=.6;c*=.9+q.a.perD*.0012+(q.badges.clamps?.02:0);if(q.state==='stumble'||q.parked)c=0;else if(dd<BAL.glue&&frontF>.7&&!(q.lag>0))glue=true;
  if(!bq||c>cont||(c===cont&&dd<bdd)){cont=Math.max(c,cont);bq=q;bdd=dd;bf=frontF}}
 if(p.stepT>0)cont*=.62;cont*=BAL.def;if(p.state!=='shoot'){p.tight=glue;p.c0=cont;p.cg=bq&&bq.lag>.02?.35:1}else if(p.c0!==undefined){cont=Math.min(cont,p.c0+(bq?(BAL.sag+(bq.a.perD-50)*.0011+(bq.z>.35?.07:0))*(bq.ai?.85+bq.ai.diff*.2:1)*p.cg:0));if(p.c0<BAL.earn)cont=Math.min(cont,BAL.heavy-.02);
  // somebody standing in your face when you let go is a contest, however open you were when you went up
  if(bq&&bq.state!=='stumble'&&!bq.parked)cont=Math.max(cont,BAL.front*clamp(.2+bq.a.speed*.0093,.62,1.02)*clamp((4.2-bdd)/1.4,0,1)*clamp((bf-.2)/.35,0,1)*(1-clamp((p.hFt-bq.hFt)*.45,0,.45))*(bq.lag>.02?.5:1)*(p.stepT>0?.8:1))}// glued to you when you went up, and still there
 const locked=cont>=BAL.heavy||glue&&p.tight&&p.stepT<=0;const lc=cont;if(p.badges.deadeye)cont*=.88;cont=clamp(cont,0,1);
 const op=locked?0:lockF(cont);// 1 = wide open, 0 = locked up
 let w=(.006+attr*.00072)*BAL.green*op;if(p.state!=='shoot')p.rush=G.time-(p.spinT||-9)<.75;if(p.rush)w*=.5;// straight out of a spin you're off balance
 if(!three&&p.badges.midmaestro)w*=1.15;if(p.st<25)w*=.8;if(p.onFire)w*=1.18;
 const maxR=p.badges.limitless?31:27.5;if(d>maxR)w*=Math.max(.05,1-(d-maxR)/5);if(three)w*=.87;if(G.easy)w*=G.easy;
 return{w,op,cont,lc,attr,three,d,maxR,dd:bdd,frontF:bf,q:bq}}

const BCOL={deadeye:'#ffd23f',limitless:'#ffd23f',midmaestro:'#ffd23f',acrobat:'#ff7a1a',posterizer:'#ff7a1a',ankle:'#4cc9ff',blur:'#4cc9ff',clamps:'#3ee07a',pickpocket:'#3ee07a',guardian:'#c06bff',glass:'#c06bff'};
function badge(p,id,cd){if(!p.badges[id]||G.solo||(G.net!=='client'&&(p.bcd[id]||0)>0))return;p.bcd[id]=cd||1.4;emit('bd',p.idx,id);if(S.bchip===false)return;const b=BADGES.find(x=>x[0]===id);
 for(let i=p.bchips.length-1;i>=0;i--)if(p.bchips[i].id===id)p.bchips.splice(i,1);
 p.bchips.unshift({id,name:b[1],t:0,life:1.7,rise:10,col:BCOL[id]});p.bchips.length=1;tone(1180,.07,'triangle',.03)}
function pop(txt,x,y,col,size,life,scr){if(scr)G.pops=G.pops.filter(o=>!o.scr);G.pops.push({txt,x,y,c:col||'#fff',s:size||26,t:0,life:life||1.1,scr:!!scr,pr:scr?99:size||26,dy:0})}
const popHoop=(t,c,s,l)=>{emit('ph',t,c,s,l);pop(t,PX(HX),PY(HX,HY,RIM+3),c,s,l);G.pops[G.pops.length-1].pr=20};
const popScr=(t,c)=>{emit('pc',t,c);pop(t,W/2,H*.3,c,34,1.3,true)};
const burstHoop=(...a)=>{emit('bh',...a);burst(PX(HX),PY(HX,HY,RIM),...a)};
const winFX=()=>{emit('wf');burst(W/2,H*.4,60,['#ffd23f','#ff7a1a','#fff','#4cc9ff'],420,300,5,1.6)};
// each player gets one callout at a time. A bigger one takes over, a smaller one waits its turn and is dropped
function popAt(p,txt,col,size){emit('pa',p.idx,txt,col,size);const o=G.pops.find(o=>o.pi===p.idx);if(o&&o.pr>(size||26)&&o.t<.9)return;G.pops=G.pops.filter(x=>x!==o);pop(txt,PX(p.x),PY(p.x,p.y,p.z+p.hFt+2.2),col,size);G.pops[G.pops.length-1].pi=p.idx}
function feedback(p,txt,col){emit('fb',p.idx,txt,col);if(S.fbk===false&&/ · /.test(txt))return;if(p.idx===G.me&&!(G.mode==='gym'&&p.ai)||G.mode==='local')G.fb={txt,c:col,t:1.2,side:p.side}}
function burst(x,y,n,cols,spd,grav,size,life){if(S.fx==='off')return;if(S.fx==='less')n=Math.ceil(n*.4);if(lowQ())n=Math.min(n,8);for(let i=0;i<n&&G.parts.length<400;i++){const a=Math.random()*Math.PI*2,v=rnd(.3,1)*spd;G.parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-spd*.3,g:grav,c:pick(cols),s:rnd(.6,1.2)*size,t:0,life:life*rnd(.7,1.2)})}}

// quick players who can handle it take off from further out. A big man has to get there first
const takeoff=p=>Math.min(9.5,4.9+(p.a.speed+p.a.handle)*.0265);
function startShot(p){
 if(p.state==='move'){p.state='run'}
 if(p.state!=='run'||p.z>0)return;
 if(G.mustClear===p.side){feedback(p,'TAKE IT BACK FIRST','#ffd23f');return}
 shotWindow(p);const d=hoopD(p),toH=[(HX-p.x)/d,(HY-p.y)/d],sp=Math.hypot(p.vx,p.vy),dot=sp>.1?(p.vx*toH[0]+p.vy*toH[1])/sp:0;
 if(d<4.6||(d<takeoff(p)&&dot>.55&&sp>9)){startFinish(p,d);return}
 p.state='shoot';p.meter=0;p.t=0;p.shot={pts:isThree(p.x,p.y)?3:2,d};p.vx*=.25;p.vy*=.25;
 if(p.shot.pts===3)badge(p,d>27.5&&p.badges.limitless?'limitless':'deadeye');else badge(p,'midmaestro');
 if(p.ai){if(p.ai.fakeNext){p.ai.rel=.07;p.ai.fakeNext=false}else p.ai.rel=.78+gauss()*(.085*(1-p.ai.diff)+.036)}}
function pumpFake(p){const q=other(p);p.state='fake';p.t=.22;p.meter=0;feedback(p,'PUMP FAKE','#ffffff');
 if(q.ai&&!p.parked&&q.ai.cp&&q.ai.cj&&q.state==='run'&&q.z===0&&dist(p,q)<5.5&&Math.random()<.8-q.ai.diff*.45){q.state='jump';q.vz=10.5+q.a.block*.03;q.ai.cj=false}
 if(q.z>.2||q.state==='jump'){popAt(q,'BIT ON THE FAKE','#4cc9ff',24)}}
function coolOff(p){p.fireN=0;if(p.onFire){p.onFire=false;popAt(p,'FIRE OUT','#9aa3ad',22)}}
/* ---------- DUNKS ----------
   The higher the dunk rating, the more of these a player has. With a defender close he keeps it simple. Every dunk is
   worth the same and goes in at the same rate: the fancy ones hang a little longer, so they are easier to chase down. */
const DUNKS=[null,['SLAM!',62,.62,0],['ONE-HAND JAM!',66,.62,0],['TOMAHAWK!',74,.66,.3],['REVERSE!',80,.7,.4],['WINDMILL!',86,.74,.6],['360!',90,.76,.7],['BETWEEN THE LEGS!',95,.8,.9]];
function pickDunk(p){const r=p.a.dunk,near=foes(p).some(q=>!q.parked&&q.state!=='stumble'&&dist(p,q)<4.2),top=near?3:7,L=[];for(let i=1;i<=top;i++)if(r>=DUNKS[i][1])for(let k=0;k<(i>3?4:i>2?3:1);k++)L.push(i);
 const fresh=L.filter(i=>i!==p.lastDk);return p.lastDk=pick(fresh.length?fresh:L.length?L:[1])}
function startFinish(p,d){
 {const q=other(p),dq=dist(p,q),inFront=hoopD(q)<hoopD(p)-.3;
  if(foulsOn()&&inFront&&dq<2.4&&q.state==='run'&&q.z===0&&Math.hypot(q.vx,q.vy)<3){const cc=clamp(.16+(q.b.wt-p.b.wt)/600+(q.a.perD-60)*.003-(p.a.layup+p.a.dunk-120)*.0012,.04,.32);if(Math.random()<cc){charge(p,q);return}}}
 const dunk=p.a.dunk>=62&&d>2&&(p.inp.sp||p.a.dunk>=82)&&p.st>8;
 p.state='finish';p.ft=dunk?'dunk':'layup';p.t=0;p.dk=dunk?pickDunk(p):0;p.dur=dunk?DUNKS[p.dk][2]:.55;if(dunk&&Math.abs(HX-p.x)>1.5)p.fx=HX>p.x?1:-1;p.rel=false;p.sx=p.x;p.sy=p.y;
 const side=hc(p.x,p.y)[0]<25?-1:1;[p.tx,p.ty]=spot(dunk?25+side*.4:25+side*1.6,5.25+(dunk?1.3:1.8));p.peak=dunk?2.6+p.a.dunk*.012+DUNKS[p.dk][3]:1.6+p.a.layup*.006;
 if(dunk)p.st-=8/BAL.stam}
// shot charts are always kept as half court spots
const hcs=(x,y)=>{const c=hc(x,y);return{x:c[0],y:c[1]}};
function resolveFinish(p){if(p.ft==='dunk')badge(p,'posterizer');
 const q=other(p),dd=dist(p,q),dunk=p.ft==='dunk',attr=dunk?p.a.dunk:p.a.layup;
 const qFront=hoopD(q)<hoopD(p)+1.5;
 p.stats.fga++;
 let fouled=false;if(foulsOn()&&q.state!=='stumble'&&dd<2.6){const mv=Math.hypot(q.vx,q.vy);let fc=q.z>.3?(qFront?.12:.36):mv>6?.3:.04;fc-=q.a.perD*.0015;if(Math.random()<fc){fouled=true;callFoul(q,p,'shoot')}}
 if(!fouled&&q.z>.8&&dd<4.6&&qFront&&q.state!=='stumble'){let bc=BAL.def*q.a.block*.007*(1-dd/5.2)*(dunk?(p.badges.posterizer?.35:.75):1)*(1-attr*.003)*(q.badges.guardian?1.3:1)*(q.hFt>p.hFt?1.15:.9);
  if(Math.random()<bc){blocked(p,q);return}}
 let cont=(dd<5&&q.state!=='stumble'&&!q.parked)?(5-dd)/5*(.46+q.a.block/290+(q.z>.5?.25:0))*(qFront?1:.4):0;cont*=BAL.def;if(p.badges.acrobat&&!dunk)cont*=.4;
 let prob=dunk?.73+attr*.002-cont*.5:.33+attr*.0066-cont*.4;if(fouled)prob*=.8;if(p.onFire)prob+=.05;
 if(dunk)badge(p,'posterizer');else if(cont>.05)badge(p,'acrobat');
 const make=Math.random()<prob;p.stats.shots.push({...hcs(p.sx,p.sy),m:make,t:2});if(!make)coolOff(p);
 if(dunk&&make){if(fouled)G.pendingFT={shooter:p,n:1,kind:'and1'};p.stats.fgm++;p.stats.dunks++;p.stats.paint+=2;const B=G.ball;B.state='net';B.owner=null;B.x=HX;B.y=HY;B.z=RIM+.3;B.t=0;B.netT=1;
  shk(.5);sfx('dunk');popAt(p,p.dk>2?DUNKS[p.dk][0]:pick(['SLAM!','POSTERIZED!','BOOM!']),'#ff7a1a',p.dk===7?27:40);highlight('dunk');burstHoop(26,['#fff','#ffd23f','#ff7a1a'],260,500,4,.8);scored(p,2,'dunk');return}
 launchShot(p,make,false,2,true,false,fouled)}
function blocked(p,q){const B=G.ball;B.pass=null;B.sh=null;p.noGrab=BAL.blkWait;p.lag=.35;
 const keep=Math.random()<BAL.pin+(q.a.block-60)*.003;
 if(keep){giveBall(q);q.state='land'}
 else{q.noGrab=.22;B.owner=null;B.state='loose';B.x=q.x+(p.x-q.x)*.4;B.y=q.y+(p.y-q.y)*.4;B.z=q.z+q.hFt+1;
  // sideways and back past the blocker, never straight to the shooter's hands
  const a=Math.atan2(q.y-p.y,q.x-p.x)+(Math.random()<.5?-1:1)*rnd(.8,1.9),v=rnd(9,15);B.vx=Math.cos(a)*v;B.vy=Math.sin(a)*v;if(!FULL&&B.y<9&&B.vy<0)B.vy*=-.8;B.vz=rnd(1,5)}
 q.stats.blk++;badge(q,'guardian');p.stats.shots.push({...hcs(p.x,p.y),m:false,t:p.shot&&p.state==='shoot'?p.shot.pts:2});coolOff(p);if(!keep||p.state!=='land')p.state='land';highlight('block');say('block',q.name,p.name);shk(.35);sfx('block');popAt(q,pick(['BLOCKED!','GET THAT OUTTA HERE!','REJECTED!']),'#ff4d4d',34);G.lastShot=p.side;G.clock=Math.max(G.clock,5)}
function releaseShot(p){
 const sw=shotWindow(p),q=sw.q,m=p.meter,err=m-.78,ae=Math.abs(err);p.state='land';p.vz=0;
 p.stats.fga++;if(p.shot.pts===3)p.stats.tpa++;
 if(q.z>.9&&sw.dd<4&&sw.frontF>.35&&q.state!=='stumble'){const bc=clamp(BAL.def*q.a.block*.0055*(1-sw.dd/4.5)*(.7+q.z*.15)*(q.hFt+q.b.ws/12>p.hFt+.3?1.2:.8)*(q.badges.guardian?1.3:1),0,.5);if(Math.random()<bc){blocked(p,q);return}}
 let fouled=false;if(foulsOn()&&q.state!=='stumble'){const fc=q.z>.5&&sw.dd<2.7?clamp((2.7-sw.dd)/2.7*.5+(sw.frontF<.5?.18:0)-q.a.perD*.0025,0,.45):sw.dd<1.5?.08:0;if(Math.random()<fc){fouled=true;callFoul(q,p,'shoot')}}
 const green=sw.w>0&&ae<=sw.w;let make=green,lab,col;
 // a green always goes in. Anything else is a rimshot: better timing and a more open look help, a locked up one almost never falls
 if(green){lab='EXCELLENT';col='#3ee07a'}else{const qq=clamp(1-(ae-sw.w)/.22,0,1),base=sw.three?.1+sw.attr*.0024:.18+sw.attr*.0034;let pr=sw.cont<BAL.open?base*(.25+.75*qq):0;if(sw.d>sw.maxR)pr*=.35;if(fouled)pr*=.75;if(p.onFire)pr*=1.1;make=Math.random()<pr;
  lab=sw.op<=0?'NO WINDOW':err<0?(ae>.12?'VERY EARLY':'SLIGHTLY EARLY'):(ae>.12?'VERY LATE':'SLIGHTLY LATE');col=sw.op<=0||ae>.12?'#ff4d4d':'#ffd23f'}
 const ctxt=sw.op<=0?'Heavily Contested':sw.lc>.24?'Contested':sw.cont>=BAL.open?'Lightly Contested':'Wide Open';
 feedback(p,lab+' · '+ctxt,col);
 if(green){p.stats.greens++;greenFX(p)}
 if(sw.cont>.3)badge(q,'clamps');
 p.stats.shots.push({...hcs(p.x,p.y),m:make,t:p.shot.pts});if(!make)coolOff(p);
 launchShot(p,make,green,p.shot.pts,false,!fouled&&!make&&!green&&ae>.2&&sw.d>14&&Math.random()<.5,fouled)}
function celebFX(p){emit('cf',p.idx);const fx=p.celebFx,X=PX(p.x),Y=PY(p.x,p.y,p.hFt+1);
 if(fx==='money')for(let i=0;i<26&&G.parts.length<400;i++)G.parts.push({x:X+rnd(-80,80),y:Y-rnd(40,140),vx:rnd(-20,20),vy:rnd(20,70),g:110,c:pick(['#3ee07a','#2e9e5a']),s:rnd(4,6),t:0,life:1.4,sq:1});
 else if(fx==='confetti'||fx==='fireworks')burst(X,Y-30,fx==='fireworks'?50:36,['#ff4d4d','#ffd23f','#4cc9ff','#b35cff','#3ee07a'],fx==='fireworks'?380:280,320,3.5,1.1);
 else if(fx==='hearts')burst(X,Y,20,['#ff4fa3','#ff9ec7'],150,-60,4,1);
 else if(fx==='ice')burst(X,Y,22,['#bfe9ff','#ffffff'],180,120,3,.9);
 else if(fx==='splash')burst(X,Y,24,['#4cc9ff','#ffffff'],240,420,3,.8)}
function greenFX(p){sfx('green');emit('gf',p.idx);muteEv++;greenFX0(p);muteEv--}
function greenFX0(p){const X=PX(p.x),Y=PY(p.x,p.y,p.z+p.hFt+1),g=p.cos.green.g;
 if(g==='col'){const cc=p.cos.green.c;burst(X,Y-15,42,cc,330,260,4,1.1);popAt(p,'GREEN!',cc[0],36)}
 else if(g==='fireworks'){burst(X,Y-30,40,['#ff4d4d','#ffd23f','#4cc9ff','#b35cff','#3ee07a'],340,260,4,1.1);popAt(p,'GREEN!','#3ee07a',34)}
 else if(g==='lightning'){G.flash=.35;G.bolt={x:X,y:Y,t:.3};burst(X,Y,20,['#bfe9ff','#ffffff'],260,200,3,.6);popAt(p,'ELECTRIC!','#7fd6ff',36)}
 else if(g==='money'){for(let i=0;i<30&&G.parts.length<400;i++)G.parts.push({x:X+rnd(-120,120),y:Y-rnd(60,200),vx:rnd(-20,20),vy:rnd(20,80),g:120,c:pick(['#ffd23f','#3ee07a']),s:rnd(4,7),t:0,life:1.4,sq:1});popAt(p,'MAKE IT RAIN','#ffd23f',34)}
 else if(g==='confetti'){burst(X,Y-20,45,['#ff4d4d','#ffd23f','#4cc9ff','#b35cff','#3ee07a','#ff6bd6'],360,420,3.5,1.2);popAt(p,'GREEN!','#3ee07a',34)}
 else if(g==='hearts'){burst(X,Y,26,['#ff4fa3','#ff9ec7','#ff2a4a'],200,-60,4,1);popAt(p,'LOVELY!','#ff6bd6',34)}
 else if(g==='snow'){for(let i=0;i<40&&G.parts.length<400;i++)G.parts.push({x:X+rnd(-160,160),y:Y-rnd(40,220),vx:rnd(-15,15),vy:rnd(30,70),g:20,c:'#ffffff',s:rnd(2,4),t:0,life:1.6});popAt(p,'ICE COLD','#bfe9ff',34)}
 else if(g==='flames'){burst(X,Y,36,['#ff7a1a','#ffb020','#ff4d1a','#ffd23f'],240,-200,4,.9);popAt(p,'HEATER!','#ff7a1a',36)}
 else if(g==='splash'){burst(X,Y,32,['#4cc9ff','#bfe9ff','#ffffff'],300,500,3.5,.9);popAt(p,'SPLASH!','#4cc9ff',36)}
 else{burst(X,Y,22,['#3ee07a','#b6ffcf'],220,300,3,.7);popAt(p,'GREEN!','#3ee07a',32)}}
function launchShot(p,make,green,pts,finish,airball,fouled){const B=G.ball;B.owner=null;B.state='air';
 const sx=p.x,sy=p.y,sz=p.z+p.hFt+(finish?1.6:1.1),d=Math.hypot(sx-HX,sy-HY);let tx,ty,tz=RIM;
 if(make){tx=HX+rnd(-.1,.1);ty=HY+rnd(-.08,.12)}else if(airball){const k=(d-2.5)/d;tx=sx+(HX-sx)*k;ty=sy+(HY-sy)*k;tz=RIM-1.2}
 else{const ang=Math.atan2(sy-HY,sx-HX)+rnd(-1.4,1.4)+(Math.random()<.5?Math.PI:0)*.35,r=rnd(.78,1.05);tx=HX+Math.cos(ang)*r;ty=HY+Math.sin(ang)*r}
 B.sh={sx,sy,sz,tx,ty,tz,T:finish?.38:.62+d*.021,t:0,apex:finish?1.4:2.6+d*.16,make,green,pts,shooter:p,airball,finish,fouled};B.x=sx;B.y=sy;B.z=sz;G.lastShot=p.side;G.prRet=B.sh.T+1.2}
// 21 wins, but only with a lead of 2. At 20-20 it goes on until somebody is 2 ahead
const wins=(a,b)=>a>=G.to&&a-b>=2;
// mercy rule: score 9 points without the other side touching the ball, and it's their ball. The count starts over whenever possession changes
const MERCY=9;
function afterScore(side){if(FULL)return 1-side;if((G.mr||0)<MERCY)return side;popScr('MERCY RULE. BALL SWITCHES','#ffd23f');return 1-side}
function deuce(){if(!G.deuce&&Math.min(...G.score)>=G.to-1){G.deuce=true;popScr('WIN BY 2','#ffd23f')}}
function scored(p,pts,kind){const q0=other(p);
 if(G.solo){G.score[p.side]+=pts;p.stats.pts+=pts;if(kind!=='dunk'){p.stats.fgm++;if(pts===3)p.stats.tpm++}popHoop('+'+pts,pts===3?'#ffd23f':'#fff',38,1);sfx('cheer',.06);G.prRet=.9;if(G.onScore)G.onScore(p,pts,kind);return}
 p.fireN++;if(p.fireN>=3&&!p.onFire){p.onFire=true;popAt(p,'ON FIRE!','#ff7a1a',40);setTimeout(()=>say('fire',p.name),900)}
 for(const q of foes(p)){if(q.onFire)popAt(q,'FIRE OUT','#9aa3ad',22);q.onFire=false;q.fireN=0}
 {const as=G.assist;if(as&&as.to===p&&G.time-as.t<4.5){as.p.stats.ast++;popAt(as.p,'ASSIST','#4cc9ff',26)}G.assist=null}
 const ns=G.score[p.side]+pts;if(G.run&&G.run.side===p.side)G.run.n++;else G.run={side:p.side,n:1};
 if(!wins(ns,G.score[1-p.side])){if(G.pendingFT&&G.pendingFT.kind==='and1')say('and1',p.name,q0.name);else if(kind==='dunk')say('dunk',p.name,q0.name);else if(G.run.n>=3&&Math.random()<.5)say('run',p.name,q0.name,{k:G.run.n});else if(G.lastGreen&&Math.random()<.4)say('green',p.name);else say(kind==='finish'?'layup':pts===3?'make3':'make2',p.name,q0.name);
  if(wins(ns+3,G.score[1-p.side])&&!G.gp[p.side]){G.gp[p.side]=1;setTimeout(()=>{if(G&&!G.replay)say('gamepoint',p.name)},2600)}}
 G.lastGreen=false;
 {const ce=p.cos.celeb;if(ce&&ce.pose&&(pts===3||kind==='dunk'||wins(ns,G.score[1-p.side])||(G.pendingFT&&G.pendingFT.kind==='and1'))){p.celebT=1.3;p.celebPose=ce.pose;p.celebFx=ce.fx;setTimeout(()=>{if(G&&!G.replay){popAt(p,ce.k.toUpperCase(),'#ffd23f',26);celebFX(p)}},250)}}
 G.score[p.side]+=pts;p.stats.pts+=pts;if(kind!=='dunk'){p.stats.fgm++;if(pts===3)p.stats.tpm++;if(kind==='finish')p.stats.paint+=pts}
 popHoop('+'+pts,pts===3?'#ffd23f':'#fff',42,1.2);sfx('cheer',pts===3?.16:.1);
 G.phase='score';G.t=FULL?.8:1.5;G.mr=(G.mr||0)+pts;G.nextOff=wins(G.score[p.side],G.score[1-p.side])||G.pendingFT?p.side:afterScore(p.side);maybeReplay();
 if(!wins(G.score[p.side],G.score[1-p.side]))deuce();else{G.pendingFT=null;G.phase='over';G.t=2.4;G.winner=p.side;sfx('cheer',.25);{const a=G.score[p.side],b=G.score[1-p.side];say('win',teamName(p.side),teamName(1-p.side),{s:a+'-'+b})}highlight('winner');maybeReplay();winFX()}}
function giveBall(p){const B=G.ball;B.state='held';B.owner=p;B.sh=null;B.pass=null;G.lastO=p;B.trail.length=0;
 if(p.side!==G.off){setOff(p.side);G.pT=0;G.mustClear=FULL||G.solo&&!G.needClear?null:p.side;G.assist=null;G.clock=G.clockMax}}
const foulsOn=()=>!G.solo;
function stealAttempt(p){const B=G.ball,q=B.owner;p.stealCD=.7;p.reachT=.25;
 if(!q||q.side===p.side)return;const d=dist(p,q);
 if(d>4||q.state==='shoot'||q.state==='finish'||q.state==='fake'){p.lag=.3;if(p.human&&d>4)feedback(p,'TOO FAR','#ff4d4d');return}
 const ex=exposure(p,q),hd=hoopD(q)||.01,behind=((p.x-q.x)*(HX-q.x)+(p.y-q.y)*(HY-q.y))/hd/(d||1)<-.25;
 let ch=(BAL.steal+(p.a.steal-q.a.handle)*.0016+(p.badges.pickpocket?.02:0))*(ex>.6?2.4:ex>.4?1:.45);
 if(q.state==='move')ch*=.35;if(d>3)ch*=.65;if(q.lag>0)ch*=1.3;if(behind)ch*=1.15;ch=clamp(ch*BAL.def,.01,.41);if(G.mode==='tut')ch=ex>.45?.75:.2;
 badge(p,'pickpocket',2.5);
 if(Math.random()<ch){G.lastShot=null;
  if(Math.random()<.55){giveBall(p);p.stats.stl++;q.stats.tov++;q.lag=.45;p.lag=0;popAt(p,'PICKED!','#4cc9ff',32);sfx('cheer',.1);say('steal',p.name,q.name);coolOff(q)}
  else{const ang=Math.atan2(p.y-q.y,p.x-q.x)+rnd(-.6,.6),v=rnd(7,11);B.owner=null;B.state='loose';B.x=q.x+(B.x-q.x)*.6;B.y=q.y+(B.y-q.y)*.6;B.z=1.2;B.vx=Math.cos(ang)*v;B.vy=Math.sin(ang)*v;B.vz=rnd(2,4);
   q.noGrab=.7;q.lag=.5;G.deflect=p;G.defFrom=q;popAt(p,'TIPPED!','#4cc9ff',28)}}
 else{const fc=foulsOn()?(behind?.24:.05)+(1-ex)*.05:0;if(Math.random()<fc){callFoul(p,q,'reach');deadBall(q.side,q)}else{p.lag=.5;if(p.human)feedback(p,ex<.4?'REACH: BALL PROTECTED':'REACH','#ff4d4d')}}}
const FOULTXT={shoot:'SHOOTING FOUL',reach:'REACH-IN FOUL',block:'BLOCKING FOUL'};
function callFoul(d,o,type){d.fouls++;d.stats.fouls++;G.teamF[d.side]++;sfx('whistle');popScr(FOULTXT[type]||'FOUL','#ffd23f');say('foul',o.name,d.name)}
// non-shooting foul: offense keeps it, but from the 5th foul on the fouled player gets a bonus free throw
function deadBall(nextSide,fouledPlayer){G.phase='score';G.t=1.1;G.nextOff=nextSide;G.ball.owner=fouledPlayer||G.ball.owner;
 if(fouledPlayer&&G.teamF[1-fouledPlayer.side]>=5)G.pendingFT={shooter:fouledPlayer,n:1,kind:'bonus'};maybeReplay()}
function charge(p,q){q.stats.chg++;p.stats.tov++;sfx('whistle');popScr('OFFENSIVE FOUL','#ffd23f');popAt(q,'CHARGE!','#4cc9ff',36);shk(.3);say('charge',p.name,q.name);highlight('charge');
 p.state='run';p.vx=p.vy=0;deadBall(q.side,null)}
/* ---------- FREE THROWS ---------- */
function startFT(f){const p=f.shooter,q=other(p);G.phase='ft';G.ft={...f,i:0,ready:false,wait:1};G.mustClear=null;G.clock=G.clockMax;
 for(const x of G.p){x.state='run';x.z=0;x.vz=0;x.vx=x.vy=0;x.lag=0;x.meter=0;x.spd=0}
 p.x=25;p.y=19.6;p.fx=FULL?HD:1;{let k=0;for(const x of G.p)if(x!==p){if(k<6){x.x=k%2?16.3:33.7;x.y=15-(k>>1)*4}else{x.x=k%2?14:36;x.y=k>7?32:29}x.fx=k%2?1:-1;k++}if(FULL)for(const x of G.p)[x.x,x.y]=spot(x.x,x.y)}const B=G.ball;B.state='held';B.owner=p;B.sh=null;B.trail.length=0;say('ft',p.name)}
const ftWindow=p=>(.038+p.a.mid*.0005)*(p.onFire?1.2:1);
function ftTick(dt){const f=G.ft,p=f.shooter,B=G.ball,I=p.inp;
 if(!f.ready){f.wait-=dt;if(f.wait<=0&&B.state!=='air'&&B.state!=='net'){f.ready=true;B.state='held';B.owner=p;[p.x,p.y]=spot(25,19.6);p.state='run';p.z=0}return}
 if(p.state==='run'&&B.owner===p&&I.shP){p.state='shoot';p.meter=0;p.shot={pts:1,d:hoopD(p),ft:true};if(p.ai)p.ai.rel=.78+gauss()*(.09*(1-p.ai.diff)+.012)}
 if(p.state==='shoot'){if(I.sh&&!I.shR)p.meter+=dt/.6;p.z=.6*Math.sin(Math.min(1,p.meter/.8)*Math.PI/2);if(p.netp&&p.netRel!=null){p.meter=p.netRel;p.netRel=null}if(I.shR||!I.sh||p.meter>=(p.netp?1.7:1.15))releaseFT(p)}
 else if(p.state==='land'){p.vz-=34*dt;p.z+=p.vz*dt;if(p.z<=0){p.z=0;p.vz=0;p.state='run'}}}
function releaseFT(p){const w=ftWindow(p),err=p.meter-.78,ae=Math.abs(err);p.state='land';p.vz=0;p.stats.fta++;
 const green=ae<=w;let make=green;if(!green){const qq=clamp(1-(ae-w)/.2,0,1);make=Math.random()<(.3+p.a.mid*.0045)*qq}
 feedback(p,green?'EXCELLENT':err<0?(ae>.12?'VERY EARLY':'SLIGHTLY EARLY'):(ae>.12?'VERY LATE':'SLIGHTLY LATE'),green?'#3ee07a':ae>.12?'#ff4d4d':'#ffd23f');
 if(green)greenFX(p);launchShot(p,make,green,1,false,false,false);G.ball.sh.ft=true;G.ft.ready=false;G.ft.wait=1.5}
function ftResult(s){const B=G.ball,p=s.shooter,f=G.ft;
 if(s.make){B.state='net';B.t=0;B.netT=1;sfx('swish');G.score[p.side]+=1;G.mr=(G.mr||0)+1;p.stats.pts+=1;p.stats.ftm++;popHoop('+1','#fff',36,1);sfx('cheer',.07)}
 else{B.state='loose';[B.vx,B.vy]=dirAt(rnd(-4,4),rnd(3,7));B.vz=rnd(4,7);B.z=RIM+.2;sfx('rim')}
 if(s.make)deuce();
 if(wins(G.score[p.side],G.score[1-p.side])){G.ft=null;G.phase='over';G.t=2.4;G.winner=p.side;sfx('cheer',.25);say('win',teamName(p.side),teamName(1-p.side),{s:G.score[p.side]+'-'+G.score[1-p.side]});winFX();return}
 f.i++;if(f.i>=f.n){const keep=f.kind==='bonus'||!FULL&&(f.kind==='and1'||s.make),nx=!keep?1-p.side:FULL?p.side:afterScore(p.side);G.ft=null;G.phase='score';G.t=1;G.nextOff=nx}}
/* ---------- PASSING (2v2) ---------- */
function passBall(p){const m=p.fastTo&&G.p.includes(p.fastTo)?p.fastTo:mateOf(p),B=G.ball;p.fastTo=null;if(!m||B.owner!==p||m.state==='stumble')return;if(p.state==='move')p.state='run';
 p.fx=m.x<p.x?-1:1;p.passT=.28;p.noGrab=.3;B.owner=null;B.state='pass';B.sh=null;B.z=p.z+4.6;B.pass={from:p,to:m,t:0,tried:[]};G.lastShot=null;sfx('pass');G.assist={p,to:m,t:G.time}}
function callBall(p){const m=mateOf(p);if(!m||G.ball.owner!==m||p.callT>.6)return;p.callT=1.6;popAt(p,'BALL!','#ffffff',24);if(m.human)feedback(m,p.name+' WANTS THE BALL','#ffffff')}
function laneClear(p,m){const dx=m.x-p.x,dy=m.y-p.y,l=Math.hypot(dx,dy)||1;for(const q of foes(p)){const t=((q.x-p.x)*dx+(q.y-p.y)*dy)/l;if(t<1.5||t>l-.5)continue;if(Math.abs((q.x-p.x)*dy-(q.y-p.y)*dx)/l<2.4)return false}return true}
function passTick(dt,live){const B=G.ball,s=B.pass,m=s.to;s.t+=dt;const tx=m.x,ty=m.y,dx=tx-B.x,dy=ty-B.y,d=Math.hypot(dx,dy)||.01,v=46;
 B.vx=dx/d*v;B.vy=dy/d*v;const st=Math.min(d,v*dt);B.x+=dx/d*st;B.y+=dy/d*st;B.z+=(m.z+4.3-B.z)*Math.min(1,dt*8);
 if(!live)return;
 if(s.t>.05)for(const q of foes(s.from)){if(q.parked||q.state==='stumble'||s.tried.includes(q))continue;if(Math.hypot(q.x-B.x,q.y-B.y)<2.1&&B.z<q.z+q.reach){s.tried.push(q);
  if(Math.random()<clamp(.2+(q.a.steal-55)*.005+(q.badges.pickpocket?.08:0)+(q.reachT>0?.25:0),.06,.65)){q.stats.stl++;s.from.stats.tov++;badge(q,'pickpocket',2.5);giveBall(q);popAt(q,'PICKED OFF!','#4cc9ff',32);sfx('cheer',.1);say('steal',q.name,s.from.name);coolOff(s.from);return}}}
 if(d<1.5){giveBall(m);m.dribble=0;return}
 if(s.t>2){B.state='loose';B.vz=0;B.pass=null}}
function dribbleMove(p){if(p.moveCD>0||p.st<6/BAL.stam||p.state!=='run')return;const I=p.inp,d=hoopD(p),hx=(HX-p.x)/d,hy=(HY-p.y)/d;
 const spd=(13+p.a.speed*.07)*Math.min(1,.6+p.a.handle*.0045);let mx=I.mx,my=I.my,m=Math.hypot(mx,my);if(m>0){mx/=m;my/=m}
 let type='cross';if(I.sp&&m>0)type='spin';else if(m>0&&mx*hx+my*hy<-.45)type='step';
 if(p.comboT>0)p.combo++;else p.combo=0;p.comboT=1.3;p.st=Math.max(0,p.st-((type==='spin'?11:9)+Math.min(p.combo,5)*3)/BAL.stam);p.moveCD=.42+Math.min(p.combo,4)*.07;
 let vx,vy,dur;
 if(type==='cross'){let lat=-hy*mx+hx*my;if(Math.abs(lat)<.3){p.xside*=-1;lat=p.xside}else lat=Math.sign(lat);vx=-hy*lat*spd*1.55+hx*2.5;vy=hx*lat*spd*1.55+hy*2.5;dur=.28;p.fx=vx<0?-1:1}
 else if(type==='spin'){vx=mx*spd*1.45;vy=my*spd*1.45;dur=.4;p.ghost=.38;p.spinT=G.time+.4}
 else{vx=-hx*15;vy=-hy*15;dur=.26;p.stepT=.85}
 p.state='move';p.mvType=type;p.t=dur;p.mvx=vx;p.mvy=vy;
 const q=other(p),dq=dist(p,q);
 if(dq<5.5&&q.state==='run'&&q.z===0&&(q.shookCD||0)<=G.time&&Math.random()<clamp(BAL.shake+(p.a.handle-q.a.perD)*.0035,.05,.34)){q.shookCD=G.time+2.2;q.lag=Math.max(q.lag,.46);popAt(q,'SHOOK','#cfd3da',18);badge(p,'ankle',4)}
 if(q.ai&&dq<7)q.ai.bite=clamp(.1+(p.a.handle-q.a.perD)*.003+(type==='spin'?.05:type==='step'?.04:0),.05,.5)*(1.3-q.ai.diff)+(Math.random()<clamp(.16+(p.a.handle-q.a.perD)*.004+(1-q.ai.diff)*.22-(q.ai.read||0),.05,.45)&&dq<7?(q.lag=Math.max(q.lag,.4),rnd(.1,.24)):0);
 if(dq<6&&q.state==='run'&&q.z===0){// ankle breakers are a highlight, not a strategy: you only fall when you're caught leaning the wrong way, and never twice in a row
  const ml=Math.hypot(vx,vy)||1,qs=Math.hypot(q.vx,q.vy),qd=qs>.1?(q.vx*vx+q.vy*vy)/(qs*ml):0,wrong=qs>5&&qd<-.25;
  let ch=BAL.ankle+clamp(p.a.handle-q.a.perD,-40,60)*.0005+(p.badges.ankle?.008:0);ch*=wrong?2.4:.35;if((q.ankCD||0)>G.time||p.combo>2)ch=0;ch=clamp(ch*BAL.ankleUp,0,.11*BAL.ankleUp);
  if(Math.random()<ch){q.state='stumble';q.t=.85;q.ankCD=G.time+BAL.ankleCD;say('ankles',p.name,q.name);highlight('ankles');q.vx=q.vy=0;p.stats.ank++;shk(.4);sfx('ankle');popAt(q,pick(['ANKLES!','TIMBER!','COOKED!','BROKE HIM!']),'#ffd23f',40);if(p.human)feedback(p,'ANKLE BREAKER','#ffd23f')}}}

/* ---------- AI ---------- */
function steer(I,p,tx,ty,slow){const dx=tx-p.x,dy=ty-p.y,d=Math.hypot(dx,dy);if(d<.35){I.mx=I.my=0;return d}const m=Math.min(1,d/(slow||1.2));I.mx=dx/d*m;I.my=dy/d*m;return d}
function aiThink(p,dt){const ai=p.ai,I=p.inp,q=other(p),D=ai.diff,B=G.ball;I.mv=I.ps=false;if(ai.script){ai.script(p,I,dt);return}
 if(p.parked){I.mx=I.my=0;I.sh=I.sp=false;return}
 if(p.state==='shoot'){I.sh=p.meter+.015<ai.rel;I.sp=false;I.mx=I.my=0;return}
 I.sh=false;
 if(G.phase==='ft'){I.mx=I.my=0;I.sp=false;if(G.ft&&G.ft.shooter===p&&G.ft.ready&&p.state==='run'&&Math.random()<dt*2.5)I.sh=true;return}
 if(G.phase!=='live'){I.mx=I.my=0;I.sp=false;return}
 ai.t-=dt;ai.mt-=dt;ai.rt-=dt;ai.pt-=dt;ai.st-=dt;const o=B.owner||(B.state==='pass'?B.pass.to:null);if(o)ai.rd=null;
 if(o===p&&B.owner===p){if((G.pT||0)<.05)ai.hold0=BAL.wait+rnd(.05,1.5);// nobody shoots in the first 1.75 s. They size you up first, for a different beat every time
  if((G.pT||0)<(ai.hold0||BAL.wait)&&G.mustClear!==p.side&&hoopD(p)>17&&hoopD(p)<34)sizeUp(p,q,ai,I,dt);else aiOff(p,q,ai,I,D);if((G.pT||0)<(G.clock<3?BAL.wait:ai.hold0||BAL.wait))I.sh=false}
 else if(o===p){I.mx=I.my=0;I.sp=false}else if(o&&o.side===p.side)aiSupport(p,o,ai,I);else if(o)aiGuard(p,o,ai,I,D,dt);else aiReb(p,q,ai,I,D,dt)}
const SPOTS=[[3.2,6],[46.8,6],[5.5,21],[44.5,21],[25,30.5],[14,27.5],[36,27.5]];
// top of the key, working side to side, now and then a move to see what the defender gives up
function sizeUp(p,q,ai,I,dt){const d=hoopD(p)||.01,hx=(HX-p.x)/d,hy=(HY-p.y)/d;ai.su=(ai.su||0)-dt;if(ai.su<=0){ai.su=rnd(.45,1);ai.sd=Math.random()<.5?1:-1}
 const k=d>26?.5:d<22?-.5:0;I.mx=-hy*ai.sd*.55+hx*k;I.my=hx*ai.sd*.55+hy*k;I.sp=false;if(dist(p,q)<5&&p.moveCD<=0&&p.st>40&&Math.random()<dt*.7)I.mv=true}
function aiSupport(p,o,ai,I){ // off the ball: hold a spot away from the ball, and cut when the defender falls asleep
 if(ai.st<=0){const mk=p.mk,asleep=mk&&dist(p,mk)>6.5;if(G.mustClear!==p.side&&hoopD(p)>12&&Math.random()<(G.size>2?(asleep?.3:.07):asleep?.5:.16)&&!matesOf(p).some(m=>m!==o&&m.ai&&m.ai.st>0&&Math.hypot(m.ai.sx-HX,m.ai.sy-HY)<5)){ai.st=1.3;[ai.sx,ai.sy]=spot(25+(hc(p.x,p.y)[0]<25?-3:3),8.25)}
  else{ai.st=rnd(2,3.6);let b=-1e9;for(const s0 of SPOTS){const s=spot(s0[0],s0[1]),v=Math.min(24,Math.hypot(s[0]-o.x,s[1]-o.y))-Math.hypot(s[0]-p.x,s[1]-p.y)*.45+rnd(0,5)-(G.size>2?matesOf(p).filter(m=>Math.hypot((m.ai&&m!==o?m.ai.sx:m.x)-s[0],(m.ai&&m!==o?m.ai.sy:m.y)-s[1])<8).length*22:0);if(v>b){b=v;ai.sx=s[0];ai.sy=s[1]}}}}
 const r=steer(I,p,ai.sx,ai.sy,1);I.sp=r>6&&p.st>30}
function aiGuard(p,o,ai,I,D,dt){const m=p.mk||o;if(m===o||G.p.length===2){aiDef(p,o,ai,I,D,dt);return}
 const mate=G.size>2?G.p.find(x=>x.side===p.side&&x.mk===o):mateOf(p);if(mate&&hoopD(o)<13&&dist(mate,o)>5.5&&dist(p,o)<14&&(G.size<3||!matesOf(p).some(x=>x!==mate&&dist(x,o)<dist(p,o)))){aiDef(p,o,ai,I,D,dt);return} // help on an open drive
 if(ai.rt<=0){ai.rt=Math.max(.1,.28-D*.16);const hd=hoopD(m)||.01,gd=hd>36?5.5+(hd-36)*.5:hd>20?5.5:4;let x=m.x+(HX-m.x)/hd*gd,y=m.y+(HY-m.y)/hd*gd;ai.gx=x+(o.x-x)*.16;ai.gy=y+(o.y-y)*.16}
 ai.cp=false;const r=steer(I,p,ai.gx,ai.gy,1);I.sp=r>4&&p.st>15}
function aiOff(p,q,ai,I,D){const a=p.a,d=hoopD(p),dd=dist(p,q);
 if(G.mustClear===p.side){const cm=mateOf(p);if(cm&&ai.pt<=0&&hoopD(cm)>24.2&&laneClear(p,cm)&&Math.random()<(cm.callT>0?.2:.05)){I.ps=true;ai.pt=1;return}let ang=Math.atan2(p.y-HY,p.x-HX);ang=clamp(ang,.45,Math.PI-.45);steer(I,p,HX+Math.cos(ang)*26.5,HY+Math.sin(ang)*26.5,.5);I.sp=dd<7&&p.st>30;return}
 // bringing it up the floor: push the pace, hit a teammate who is ahead of the defense
 if(FULL&&d>32){let m=null;if(ai.pt<=0)for(const x of matesOf(p)){const hd=hoopD(x);if(hd<d-12&&dist(x,p)<44&&x.state==='run'&&laneClear(p,x)&&foes(x).every(f=>dist(f,x)>6)&&(!m||hd<hoopD(m)))m=x}
  if(m&&Math.random()<.05){p.ptg=m;p.fastTo=m;I.ps=true;ai.pt=1.2;return}
  const t=spot(25+(hc(p.x,p.y)[0]-25)*.5,27);let tx=t[0],ty=t[1];if(dd<5&&hoopD(q)<d)ty+=p.y>q.y?9:-9;steer(I,p,tx,clamp(ty,4,46),1);I.sp=p.st>35&&G.p.filter(x=>x.side!==p.side&&hoopD(x)<d).length<5;return}
 if(ai.t<=0){ai.t=rnd(.9,2);const fin=((a.layup*.7+a.dunk*.3)**3)*1.25,th=(a.three**3)*1.1,md=(a.mid**3)*.85,tot=fin+th+md;let r=Math.random()*tot;
  if(r<fin){ai.plan='drive';ai.t=rnd(2.6,4.2)}else if(r<fin+th){ai.plan='spot';const ang=rnd(.15,Math.PI-.15);[ai.sx,ai.sy]=ang<.4||ang>Math.PI-.4?spot(ang<1?47.5:2.5,4):spot(25+Math.cos(ang)*25,5.25+Math.sin(ang)*25);}
  else{ai.plan='spot';const ang=rnd(.3,Math.PI-.3),r2=rnd(12,17);[ai.sx,ai.sy]=spot(25+Math.cos(ang)*r2,5.25+Math.sin(ang)*r2)}}
 const sw=shotWindow(p);const open=q.state==='stumble'||q.lag>0||q.z>.5||sw.cont<BAL.sel+(1-D)*.02+Math.max(0,5-G.clock)*.02;
 const shoot=()=>{I.sh=true};
 {const m=mateOf(p);if(m&&ai.pt<=0&&p.state==='run'&&m.state==='run'&&laneClear(p,m)){const ms=shotWindow(m),md=hoopD(m),open=ms.cont<.14;let pr=.004;
   if(m.callT>0)pr=.16;else if(open&&md<9)pr=.08;else if(open&&md<26&&sw.cont>.25)pr=.05+D*.06;if(G.clock<4&&sw.cont>.3&&open)pr+=.06;
   if(Math.random()<pr){I.ps=true;ai.pt=rnd(1,1.8);return}}}
 if(q.z>.6&&d>6&&d<sw.maxR&&dd<6&&p.state==='run'){shoot();return}
 if(dd<4.2&&d>8&&d<sw.maxR&&q.state==='run'&&sw.frontF>.5&&Math.random()<.001+D*.004){ai.fakeNext=true;shoot();return}
 if(ai.plan==='drive'&&d<Math.min(8.8,takeoff(p)-.15)&&d>=5&&p.spd>10&&(p.vx*(HX-p.x)+p.vy*(HY-p.y))/d/p.spd>.6&&Math.random()<.3+D*.2){I.sp=true;shoot();return}
 if(d<5){if(dd>2.6||Math.random()<.04+D*.04){I.sp=a.dunk>62;shoot();return}}
 if(G.clock<2.2&&G.clock>0){shoot();return}
 const good=(sw.three?a.three>=60:a.mid>=56)&&(ai.plan!=='drive'||G.clock<5||sw.cont<.1);
 if(d>7&&d<sw.maxR&&good&&open&&Math.random()<.03+D*.06){shoot();return}
 if(p.stepT>0&&p.stepT<.6&&d>7&&d<sw.maxR&&good&&sw.cont<BAL.sel+.08&&Math.random()<.25){shoot();return}
 if(dd<5.5&&ai.mt<=0&&p.st>15){ai.mt=rnd(.45,1.3)/(.6+D*.6);if(Math.random()<(ai.plan==='drive'?.5:.35)+a.handle/250){const r=Math.random(),hx=(HX-p.x)/d,hy=(HY-p.y)/d;
  if(r<.3&&good&&d>12){I.mx=-hx;I.my=-hy;I.sp=false}else if(r<.6&&a.speed>60){I.mx=hx*.6+(-hy)*.8*(Math.random()<.5?1:-1);I.my=hy*.6+hx*.8;I.sp=true}else{const s=Math.random()<.5?1:-1;I.mx=-hy*s;I.my=hx*s;I.sp=false}
  I.mv=true;return}}
 let tx=ai.sx,ty=ai.sy;if(ai.plan==='drive'){[tx,ty]=spot(25,7.25);const hx=(HX-p.x)/d,hy=(HY-p.y)/d;if(dd<4&&hoopD(q)<d){const s=(q.x-p.x)*(-hy)+(q.y-p.y)*hx>0?-1:1;tx=p.x+hx*3+(-hy)*s*4;ty=p.y+hy*3+hx*s*4}}
 const r=steer(I,p,tx,ty,1);I.sp=ai.plan==='drive'&&p.st>25&&r>3;
 if(ai.plan==='spot'&&r<1.5){if(good&&(open||G.clock<3.5)&&Math.random()<.02+D*.03)shoot();else if(!open)ai.t=Math.min(ai.t,.35)}}
function aiDef(p,q,ai,I,D,dt){
 {const n=q.stats.tpm-(ai.n3||0),k=q.stats.paint-(ai.np||0);if(n||k){ai.n3=q.stats.tpm;ai.np=q.stats.paint;ai.up=clamp((ai.up||0)+n*.4-k*.25,-.4,1.3);ai.read=clamp((ai.read||0)+n*.05-k*.02,0,.2)}}
 if(ai.passive){const hd=hoopD(q)||.01;steer(I,p,q.x+(HX-q.x)/hd*4,q.y+(HY-q.y)/hd*4,1);I.sp=false;return}
 if(ai.bite>0){ai.bite-=dt;steer(I,p,ai.gx,ai.gy,1);I.sp=false;return}
 // a person needs a beat to see the shot go up, so the space you made is still there when you rise
 if(q.state==='shoot'){if(!ai.cl){ai.cl=true;ai.cw=BAL.react-D*.12+rnd(0,.08)}}else{ai.cl=false;ai.cw=0}
 if(ai.cw>0)ai.cw-=dt;else if(ai.rt<=0){ai.rt=Math.max(.12,.44-D*.27)+rnd(0,.1);const hd=hoopD(q)||.01;let gd=5.4-D*1.75-(ai.up||0);if(hd>28)gd+=(hd-28)*.6;if(q.state==='shoot'||q.state==='finish')gd=1.8;
  // leaving for open space: he runs to where you are going, and once you have burned him from there he gets there sooner
  const out=-(q.vx*(HX-q.x)+q.vy*(HY-q.y))/hd,flee=q.spd>15&&(q.state!=='move'||q.mvType==='spin'),ld=flee&&out>3&&hd>9?.13+D*.17+(ai.read||0)*.9:0;if(ld)gd=Math.max(2.2,gd-1);
  ai.gx=q.x+(HX-q.x)/hd*gd+q.vx*ld;ai.gy=q.y+(HY-q.y)/hd*gd+q.vy*ld}
 const dg=steer(I,p,ai.gx,ai.gy,1);I.sp=dg>(q.spd>15&&(q.state!=='move'||q.mvType==='spin')?1.8:4)&&!(ai.cw>0);
 const busy=q.state==='shoot'||q.state==='finish';
 if(busy&&!ai.cp){ai.cp=true;const dq=dist(p,q);ai.cd=.12+rnd(.03,.2)*(1.3-D)+(q.state==='finish'?.04:0);ai.cj=dq<(q.state==='finish'?6:5.2)&&Math.random()<.1+D*.5}
 if(ai.cp&&ai.cj&&busy){ai.cd-=dt;if(ai.cd<=0&&p.state==='run'){I.sh=true;ai.cj=false}}
 if(!busy)ai.cp=false;
 ai.sCD-=dt;
 if(!busy&&ai.sb>0&&ai.sCD<=0&&p.stealCD<=0&&dist(p,q)<3.6&&exposure(p,q)>.6&&Math.random()<dt*(.8+D*1.2)){I.mv=true;ai.sb--;ai.sCD=1.4+rnd(0,1.2)}}
// reads a miss the way a person does: guesses a spot while the shot is up, needs a beat to see the bounce, then chases what it last saw
function aiReb(p,q,ai,I,D,dt){const B=G.ball;I.sp=false;if(p.noGrab>0){I.mx=I.my=0;return}
 const ms=matesOf(p);if(ms.length&&B.state==='loose'){const db=dist(p,B),n=ms.filter(m=>dist(m,B)<db-(ms.length>1?0:3)).length;if(n>=(ms.length>1?(G.off!==p.side?3:2):1)){const h=ai.hold||(ai.hold=[p.x,p.y]);if(ms.length>1)steer(I,p,G.off===p.side?h[0]:HX+(h[0]-HX)*.6,G.off===p.side?h[1]:HY+(h[1]-HY)*.6,1);else steer(I,p,G.off===p.side?p.x<HX?6:44:HX+(p.x-HX)*.3,G.off===p.side?20:12,1);return}}
 const own=G.off!==p.side;// the defense expects the board, the shooter's side is a step late
 if(B.state==='air'){if(ai.rs!==B.sh){ai.rs=B.sh;ai.rd=null;ai.hold=[p.x,p.y];ai.rw=B.sh&&B.sh.shooter===p?.3:own?.05:.15;const k=rnd(.38,.62);ai.rx=HX+(p.x-HX)*k+rnd(-2.5,2.5);ai.ry=FULL?HY+(p.y-HY)*k+rnd(-2.5,2.5):HY+Math.max(1,(p.y-HY)*k+rnd(-2.5,2.5))}
  ai.rw-=dt;if(ai.rw>0)return;const d=steer(I,p,ai.rx,ai.ry,1);I.sp=d>5&&own;return}
 // off the rim: keep going to the spot you guessed until you have read the bounce, then run it down
 if(!ai.rd)ai.rd={t:BAL.rebR+(own?0:.1)-D*.08+rnd(0,.14),u:0,x:ai.rs===B.sh||ai.rx?ai.rx:B.x,y:ai.rx?ai.ry:B.y,j:Math.random()<.3+D*.4};const r=ai.rd;r.t-=dt;
 if(r.t<=0){r.u-=dt;if(r.u<=0){r.u=.2-D*.09;const e=(.9-D*.5)*(B.z>3?1.3:.2),l=B.z>3?0:.12;r.x=B.x+B.vx*l+rnd(-e,e);r.y=B.y+B.vy*l+rnd(-e,e)}}
 const d=steer(I,p,r.x,r.y,.4);I.sp=d>1.6;
 if(r.j&&Math.hypot(B.x-p.x,B.y-p.y)<3&&B.z>p.reach-.5&&B.z<p.reach+3.2&&B.vz<3&&p.state==='run'&&Math.random()<.15+D*.2)I.sh=true}

/* ---------- UPDATE ---------- */
function update(dt){if(!G||G.paused||G.replay||G.wait)return;if(G.intro>0){G.intro-=dt;G.excite=Math.max(G.excite,.35);return}if(G.replayAt&&G.time>=G.replayAt){startReplay();if(G.replay)return}G.time+=dt;
 const B=G.ball;
 G.asT-=dt;if(G.asT<=0){G.asT=.4;assignMarks()}
 for(const p of G.p){if(p.ai)aiThink(p,dt);else if(p.netp)readNet(p);else{readHuman(p);if(p.human&&!G.solo)defAssist(p)}const I=p.inp;I.psP=I.ps&&!I.pps;I.pps=I.ps;I.shP=I.sh&&!I.psh;I.shR=!I.sh&&I.psh;I.mvP=I.mv&&!I.pmv;I.psh=I.sh;I.pmv=I.mv}
 if(G.phase==='check'){G.t-=dt;if(G.t<=0){G.phase='live';if(!G.solo)sfx('whistle')}}
 else if(G.phase==='score'||G.phase==='over'){G.t-=dt;if(G.t<=0){if(G.phase==='over'){G.phase='done';FLOW.matchOver();return}if(G.pendingFT){const f=G.pendingFT;G.pendingFT=null;startFT(f)}else if(FULL&&G.nextOff!==G.off)inbound(G.nextOff);else setupCheck(G.nextOff)}}
 else if(G.phase==='ft'){ftTick(dt)}
 const live=G.phase==='live';
 if(live)G.pT=(G.pT||0)+dt;
 if(live&&B.state!=='air'&&!G.solo){G.clock-=dt;if(G.clock<=0){G.clock=0;sfx('whistle');popScr('SHOT CLOCK','#ff4d4d');say('clock',G.lastO.name);G.lastO.stats.tov++;G.phase='score';G.t=1.1;G.nextOff=1-G.off;maybeReplay()}}
 if(G.solo&&!G.noRet&&live&&B.owner!==G.p[0]&&B.state!=='air'){G.prRet-=dt;if(G.prRet<=0){giveBall(G.p[0]);G.mustClear=null}}
 for(const p of G.p)updPlayer(p,dt,live);
 // collisions
 for(let i=0;i<G.p.length;i++)for(let j=i+1;j<G.p.length;j++){const a=G.p[i],b=G.p[j];if(a.parked||b.parked||a.ghost>0||b.ghost>0||a.state==='stumble'||b.state==='stumble')continue;const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),R=a.side===b.side?1.5:1.9;if(d<R&&d>.001){const o=Math.min(R-d,24*dt),wa=b.b.wt/(a.b.wt+b.b.wt);a.x-=dx/d*o*wa;a.y-=dy/d*o*wa;b.x+=dx/d*o*(1-wa);b.y+=dy/d*o*(1-wa);clampP(a);clampP(b)}}
 updBall(dt,live);
 fxTick(dt);if(G.tick)G.tick(dt);
 if(G.mustClear!==null&&B.owner&&B.owner.side===G.mustClear&&isThree(B.owner.x,B.owner.y)&&hoopD(B.owner)>23.9){G.mustClear=null;if(B.owner.human)feedback(B.owner,'CLEARED','#3ee07a')}}
function fxTick(dt){
 for(const p of G.p){for(const k in p.bcd)p.bcd[k]-=dt;for(let i=p.bchips.length-1;i>=0;i--){p.bchips[i].t+=dt;if(p.bchips[i].t>p.bchips[i].life)p.bchips.splice(i,1)}}
 for(let i=G.pops.length-1;i>=0;i--){const o=G.pops[i];o.t+=dt;if(o.t>o.life)G.pops.splice(i,1)}
 for(let i=G.parts.length-1;i>=0;i--){const o=G.parts[i];o.t+=dt;o.vy+=o.g*dt;o.x+=o.vx*dt;o.y+=o.vy*dt;if(o.t>o.life)G.parts.splice(i,1)}
 for(const p of G.p)if(p.celebT>0)p.celebT-=dt;
 for(const p of G.p)if(p.onFire&&!lowQ()&&S.fx!=='off'&&Math.random()<dt*28&&G.parts.length<400)G.parts.push({x:PX(p.x)+rnd(-.6,.6)*sc,y:PY(p.x,p.y,p.z+rnd(.2,p.hFt*.9)),vx:rnd(-12,12),vy:rnd(-70,-40),g:-30,c:pick(['#ff7a1a','#ffb020','#ff4d1a','#ffd23f']),s:rnd(2,4),t:0,life:rnd(.35,.6)});
 G.excite=Math.max(0,G.excite-dt*.4);
 G.shake=Math.max(0,G.shake-dt*1.5);G.flash=Math.max(0,G.flash-dt*2);if(G.bolt){G.bolt.t-=dt;if(G.bolt.t<=0)G.bolt=null}
 if(G.fb){G.fb.t-=dt;if(G.fb.t<=0)G.fb=null}}
function updPlayer(p,dt,live){const I=p.inp,B=G.ball,hasB=B.owner===p,q=other(p);
 p.moveCD-=dt;p.stealCD-=dt;p.lag-=dt;p.stepT-=dt;p.comboT-=dt;p.ghost-=dt;p.reachT-=dt;p.callT-=dt;p.passT-=dt;p.rec-=dt;if(!p.parked)p.noGrab-=dt;
 if(!live){p.vx*=.8;p.vy*=.8;p.spd=0;if(p.z>0){p.vz-=34*dt;p.z=Math.max(0,p.z+p.vz*dt)}return}
 if(p.state==='stumble'){p.t-=dt;p.vx*=.85;p.vy*=.85;if(p.t<=0){p.state='run';p.lag=.45;p.rec=1.3}return}
 if(p.state==='shoot'){if(I.sh&&!I.shR)p.meter+=dt/.55*(G.slow||1);p.z=1.5*Math.sin(Math.min(1,p.meter/.8)*Math.PI/2);p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.9;p.vy*=.9;clampP(p);
  if(p.netp&&p.netRel!=null){p.meter=p.netRel;p.netRel=null}if(I.shR||p.meter>=(p.netp?1.7:1.15)||!I.sh){if(p.meter<.2&&hasB)pumpFake(p);else releaseShot(p)}return}
 if(p.state==='fake'){p.t-=dt;p.z=Math.max(0,p.z-dt*8);p.vx*=.8;p.vy*=.8;if(hasB&&I.shP&&p.t<.16){p.state='run';p.z=0;startShot(p);return}if(p.t<=0){p.state='run';p.z=0}return}
 if(p.state==='finish'){p.t+=dt;const k=clamp(p.t/p.dur,0,1);p.x=p.sx+(p.tx-p.sx)*Math.min(1,k*1.3);p.y=p.sy+(p.ty-p.sy)*Math.min(1,k*1.3);p.z=p.peak*Math.sin(Math.PI*k);
  if(!p.rel&&k>=.62){p.rel=true;resolveFinish(p)}if(k>=1){p.state='run';p.z=0;p.lag=.12}return}
 if(p.state==='land'||p.state==='jump'){p.vz-=34*dt;p.z+=p.vz*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.96;p.vy*=.96;if(p.z<=0){p.z=0;p.vz=0;p.state='run';p.lag=.12}clampP(p);return}
 if(p.state==='move'){p.t-=dt;p.x+=p.mvx*dt;p.y+=p.mvy*dt;p.vx=p.mvx;p.vy=p.mvy;p.anim+=dt*18;p.spd=Math.hypot(p.mvx,p.mvy);if(hasB&&I.shP){startShot(p);return}if(hasB&&I.psP){passBall(p);return}if(p.t<=0){p.state='run';p.vx*=.6;p.vy*=.6}clampP(p);return}
 // run
 const ov=[p.vx,p.vy];runMove(p,I,dt,hasB,q);if(!lowQ()&&p.spd>11&&(ov[0]*p.vx+ov[1]*p.vy)/(p.spd*(Math.hypot(p.vx,p.vy)||1))<.86&&Math.random()<.25)SFX.squeak();
 p.spd=Math.hypot(p.vx,p.vy);p.anim+=dt*p.spd*.9;if(Math.abs(I.mx)>.2)p.fx=Math.sign(I.mx);
 if(!hasB&&B.owner&&B.owner.side!==p.side)p.fx=B.owner.x<p.x?-1:1;
 if(hasB){if(I.shP)startShot(p);else if(I.psP)passBall(p);else if(I.mvP)dribbleMove(p)}
 else if(B.owner&&B.owner.side===p.side&&(I.psP||I.mvP))callBall(p);
 else{if(I.shP&&p.z===0){p.state='jump';p.vz=10.5+p.a.block*.03+(p.a.reb*.01);p.st-=4/BAL.stam}else if(I.mvP&&p.stealCD<=0)stealAttempt(p)}}
// pure movement step: the host runs it, and online players run it too to predict their own hooper
function runMove(p,I,dt,hasB,q){let spd=12.5+p.a.speed*.075;const sprinting=I.sp&&p.st>2&&Math.hypot(I.mx,I.my)>.2;
 if(sprinting&&!p.wasSprint&&p.spd>8&&!p.ghostly)badge(p,'blur',20);p.wasSprint=sprinting;
 if(sprinting){spd*=p.badges.blur?1.4:1.32;p.st-=(FULL?11:20)/BAL.stam*dt}else p.st=Math.min(100,p.st+13*dt);if(p.st<0)p.st=0;
 if(hasB){spd*=.87+p.a.handle*.0012;const dh=hoopD(p)||.01;if((I.mx*(HX-p.x)+I.my*(HY-p.y))/dh>.55)spd*=1+Math.max(0,(p.a.layup+p.a.dunk)/2-60)*BAL.first*(p.hFt>6.75?0:1)}if(p.st<20)spd*=.86;if(p.lag>0)spd*=.45;else if(p.rec>0)spd*=1-.45*Math.min(1,p.rec/.85);if(p.onFire)spd*=1.03;
 let tvx=I.mx*spd,tvy=I.my*spd;
 if(hasB){const dq=dist(p,q);if(dq<2.3&&q.state==='run'&&q.z===0&&q.lag<=0){const dx=(q.x-p.x)/dq,dy=(q.y-p.y)/dq,m=Math.hypot(tvx,tvy);if(m>.1&&(tvx*dx+tvy*dy)/m>.55){const f=clamp(.75+(p.b.wt-q.b.wt)/900+(p.a.handle-q.a.perD)*.0025,.45,.92);tvx*=f;tvy*=f}}}
 const k=Math.min(1,dt*11);p.vx+=(tvx-p.vx)*k;p.vy+=(tvy-p.vy)*k;p.x+=p.vx*dt;p.y+=p.vy*dt;clampP(p);}
function clampP(p){p.x=clamp(p.x,.8,FULL?93.2:49.2);p.y=clamp(p.y,1,FULL?49:46.5)}
function updBall(dt,live){const B=G.ball;
 if(B.state==='held'&&B.owner){const p=B.owner;p.dribble+=dt*(7+p.spd*.35);
  if(p.state==='shoot'||p.state==='fake'){B.x=p.x+.1;B.y=p.y;B.z=p.z+p.hFt+.9}
  else if(p.state==='finish')holdBall(p,B)
  else{const ph=Math.abs(Math.sin(p.dribble));B.x=p.x+(p.fx<0?-.85:.85);B.y=p.y+.35;B.z=.4+ph*2.3;if(ph<.12&&!B.pb){sfx('bounce');B.pb=1}if(ph>.3)B.pb=0}
  B.trail.length=0;return}
 if(B.state==='pass'){passTick(dt,live);return}
 if(B.state==='air'){const s=B.sh;s.t+=dt;
  if(live&&!s.ft&&!s.green&&!s.finish&&!s.fouled&&!s.blockChecked&&s.t<s.T*.35)for(const q of foes(s.shooter)){if(q.z>.6&&q.state!=='stumble'){const hd=Math.hypot(B.x-q.x,B.y-q.y),top=q.z+q.reach+.6;if(hd<1.15+q.b.ws/20&&B.z<top+.6&&B.z>top-2){s.blockChecked=true;if(Math.random()<clamp(.1+q.a.block*.0045+(q.badges.guardian?.08:0),0,.6)){const p=s.shooter;p.stats.shots.pop();blocked(p,q);return}}}}const u=clamp(s.t/s.T,0,1);B.x=s.sx+(s.tx-s.sx)*u;B.y=s.sy+(s.ty-s.sy)*u;B.z=s.sz+(s.tz-s.sz)*u+4*s.apex*u*(1-u);
  if(!lowQ()){B.trail.push([B.x,B.y,B.z]);if(B.trail.length>14)B.trail.shift()}
  if(u>=1){if(s.ft){ftResult(s);return}
   if(s.fouled&&s.make)G.pendingFT={shooter:s.shooter,n:1,kind:'and1'};
   if(s.fouled&&!s.make){B.state='loose';[B.vx,B.vy]=dirAt(rnd(-3,3),rnd(2,5));B.vz=rnd(3,6);B.z=RIM+.2;sfx('rim');G.pendingFT={shooter:s.shooter,n:s.pts,kind:'shoot'};G.phase='score';G.t=1;G.nextOff=1-s.shooter.side;return}
   if(s.make){G.lastGreen=s.green;B.state='net';B.t=0;B.netT=1;sfx('swish');if(s.green&&!lowQ())burstHoop(16,['#3ee07a','#fff'],160,300,3,.6);scored(s.shooter,s.pts,s.finish?'finish':'shot')}
   else if(s.airball){B.state='loose';B.vx=(s.tx-s.sx)/s.T*.6;B.vy=(s.ty-s.sy)/s.T*.6;B.vz=-2;popAt(s.shooter,'AIRBALL','#ff4d4d',28);say('airball',s.shooter.name)}
   else{B.state='loose';const bh=hc(B.x,B.y),ang=Math.atan2(bh[1]-5.25,bh[0]-25)+rnd(-.7,.7),v=(rnd(4,8)+Math.hypot(s.sx-HX,s.sy-HY)*.2)*(s.pts===3&&Math.random()<.35?1.35:1);[B.vx,B.vy]=dirAt(Math.cos(ang)*v,Math.abs(Math.sin(ang)*v)+rnd(1,4));B.vz=rnd(5,10);B.z=RIM+.2;sfx('rim');G.clock=Math.max(G.clock,FULL?14:10)}}
  return}
 if(B.state==='net'){B.t+=dt;B.x=HX;B.y=HY;B.z=RIM-B.t*10;if(B.z<=7.4){B.state='loose';B.vx=rnd(-1,1);B.vy=rnd(1,3);B.vz=0}B.netT=Math.max(0,B.netT-dt*2);return}
 if(B.state==='loose'){B.vz-=32*dt;B.x+=B.vx*dt;B.y+=B.vy*dt;B.z+=B.vz*dt;
  if(B.z<=.45){B.z=.45;if(B.vz<-2){B.vz=-B.vz*.62;sfx('bounce')}else B.vz=0;B.vx*=.86;B.vy*=.86}
  if(B.z<=.46)B.vx*=1-1.2*dt,B.vy*=1-1.2*dt;
  if(B.x<.4){B.x=.4;B.vx=Math.abs(B.vx)*.6}const XR=FULL?93.6:49.6,YR=FULL?49.6:46.6;if(B.x>XR){B.x=XR;B.vx=-Math.abs(B.vx)*.6}if(B.y<.4){B.y=.4;B.vy=Math.abs(B.vy)*.6}if(B.y>YR){B.y=YR;B.vy=-Math.abs(B.vy)*.6}
  if(FULL){if(B.z>9&&B.z<12.6&&B.y>22&&B.y<28){if(B.x<4&&B.vx<0||B.x>90&&B.vx>0)B.vx*=-.6}}else if(B.y<4.4&&B.vy<0&&B.z>9&&B.z<12.6&&B.x>22&&B.x<28){B.vy=-B.vy*.6}
  if(B.trail.length){B.trail.shift()}
  if(!live)return;
  let best=null,bs=0;for(const p of G.p){if(p.parked||p.noGrab>0||p.state==='stumble'||p.state==='shoot'||p.state==='finish')continue;const hd=Math.hypot(B.x-p.x,B.y-p.y),R=1.97+p.b.ws/120+(p.badges.glass?.12:0),top=8.5+(p.reach-8.5)*.08;
   if(hd<R&&B.z<top+Math.min(p.z,1.4)+.6){const sc2=(R-hd)*(.79+p.a.reb/300)*Math.random();if(sc2>bs){bs=sc2;best=p}}}
  if(best){const wasOff=G.off===best.side;if(G.deflect){const df=G.deflect;G.deflect=null;if(best.side===df.side&&!wasOff){df.stats.stl++;(G.defFrom||other(df)).stats.tov++;popAt(best,'STEAL!','#4cc9ff',30);sfx('cheer',.1);say('steal',df.name,(G.defFrom||other(df)).name);coolOff(G.defFrom||other(df))}}if(G.lastShot!=null){badge(best,'glass');best.stats.reb++}giveBall(best);if(best.ai)best.rec=.7;if(G.lastShot!=null&&best.human)feedback(best,wasOff?'OFFENSIVE BOARD':'REBOUND','#fff');G.lastShot=null}}}

/* ---------- RENDER ---------- */
let fpsAcc=0,fpsN=0,fpsShow=0;
function render(dt){dt=dt||0;cx.setTransform(1,0,0,1,0,0);
 if(!G){cx.fillStyle='#0a0c10';cx.fillRect(0,0,cv.width,cv.height);return}
 buildCourt(G.court);const C=COURTS[G.court]||COURTS.wood,B=G.ball,ppf=sc;
 const shx=G.shake>0?rnd(-1,1)*G.shake*14:0,shy=G.shake>0?rnd(-1,1)*G.shake*14:0;
 // broadcast camera: subtle follow, push-in for intro and replays
 const cam=G.cam,P0=G.p[0],P1=G.p[1];let tz=1,fx=W/2,fy=H*.55;
 let ta=.5;const V=viewer();
 if(FULL){const bx=B.owner?B.owner.x:B.x,zm=S.cam2d===false?1:(S.camz||1.12);tz=G.replay?1.4:zm;fx=PX(G.intro>0?47:bx+(HX-bx)*.14);fy=G.replay?PY(0,B.owner?B.owner.y:B.y,4):PY(0,23,3)}
 else if(G.replay){const ax=(P0.x+P1.x)/2,ay=(P0.y+P1.y)/2;tz=1.6;fx=PX(ax);fy=PY(ax,ay,3)}
 else if(G.focus){const f=G.focus,q=V||P0;tz=f.z;ta=f.ax;fx=PX(q.x);fy=PY(q.x,q.y,f.h??3.2)}
 else if(G.intro>0){tz=1+.3*(G.intro/G.introMax);fx=PX(25);fy=PY(25,14,5)}
 else if(S.cam2d!==false&&!G.solo){const bx=B.owner?B.owner.x:B.x,by=B.owner?B.owner.y:B.y;const zm=S.camz||1.12;tz=zm;const fl=.55+Math.max(0,zm-1.12);fx=PX(25+(bx-25)*fl);fy=PY(25,18+(by-18)*(fl-.05),2)}
 if(!cam.init){cam.init=true;cam.z=tz;cam.x=fx;cam.y=fy;cam.ax=ta}
 const k=Math.min(1,dt*(G.replay?5:3));cam.z+=(tz-cam.z)*k;cam.x+=(fx-cam.x)*k;cam.y+=(fy-cam.y)*k;cam.ax+=(ta-cam.ax)*k;
 const z=cam.z;let tx=W*cam.ax-cam.x*z,ty=H*.55-cam.y*z;if(z>=1){tx=clamp(tx,W-LW*z,0);ty=clamp(ty,H-H*z,0);if(!G.replay&&!G.focus)ty=Math.max(ty,Math.min(0,(H<520?60:74)-(FULL?PY(0,3,8):PY(25,4,13.4))*z))}else{tx=(W-W*z)/2;ty=(H-H*z)/2}
 cx.setTransform(DPR*z,0,0,DPR*z,DPR*(tx+shx),DPR*(ty+shy));cx.drawImage(courtC,0,0,LW,H);courtMarks();G.view=[z,tx,ty];
 // camera flashes in the crowd
 if(C.crowd&&!lowQ()&&S.cflash!==false){if(Math.random()<dt*(1.2+G.excite*30))G.flashes.push({x:rnd(0,LW),y:rnd(4,Math.max(10,PY(25,-3,0)-6)),t:.09});
  for(let i=G.flashes.length-1;i>=0;i--){const f=G.flashes[i];f.t-=dt;if(f.t<=0){G.flashes.splice(i,1);continue}cx.fillStyle='rgba(255,255,255,.18)';cx.beginPath();cx.arc(f.x,f.y,9,0,7);cx.fill();cx.fillStyle='#fff';cx.beginPath();cx.arc(f.x,f.y,2.6,0,7);cx.fill()}}
 const pose=p=>{if(p.celebT>0&&G.phase!=='live')return p.celebPose;if(p.state==='shoot'||p.state==='fake')return'shoot';if(p.state==='finish'||p.state==='jump')return'up';if(p.reachT>0||p.passT>0)return'reach';if(p.callT>0)return'up';if(B.owner&&B.owner.side!==p.side&&dist(p,B.owner)<7)return'def';return'idle'};
 const props=p=>{const cel=p.celebT>0&&G.phase!=='live';return{hFt:p.hFt,cos:p.cos,skin:p.skin,num:p.num,angry:p.angry,z:p.z,fx:p.fx,anim:p.anim,spd:p.spd,state:p.state,t:p.t,mvType:p.mvType,dk:p.state==='finish'?p.dk||0:0,dq:p.state==='finish'&&p.dk?dunkQ(p):0,arms:p.state==='finish'&&[2,3,5,7].includes(p.dk)&&B.owner===p?'dunk1':pose(p),shimmy:cel&&(p.celebFx==='shimmy'||p.celebFx==='robot'),bow:cel&&p.celebFx==='bow'}};
 // glossy floor reflections
 if(C.gloss&&!lowQ()&&S.refl!==false&&G.p.length<5){cx.save();cx.globalAlpha=.13;for(const p of G.p){if(p.parked)continue;const X=PX(p.x),Yg=PY(p.x,p.y,0);cx.save();cx.translate(0,2*Yg);cx.scale(1,-1);drawPlayer(cx,X,Yg,ppf,{...props(p),noShadow:true});cx.restore()}
  cx.globalAlpha=.16;drawBall(cx,PX(B.x),PY(B.x,B.y,-B.z),Math.max(5,sc*.5),ballSkin());cx.restore()}
 for(const p of G.p)if(p.onFire&&!p.parked){const X=PX(p.x),Y=PY(p.x,p.y,0),g=cx.createRadialGradient(X,Y,2,X,Y,sc*2.2);g.addColorStop(0,'rgba(255,122,26,.45)');g.addColorStop(1,'rgba(255,122,26,0)');cx.fillStyle=g;cx.beginPath();cx.ellipse(X,Y,sc*2.2,sc*.9,0,0,7);cx.fill()}
 const L=[];for(const p of G.p)if(!p.parked)L.push({y:p.y,k:'p',o:p});if(FULL)L.push({y:25,k:'h',d:1},{y:25,k:'h',d:-1});else L.push({y:HY,k:'h'});if(G.extras)for(const x of G.extras)L.push({y:x.y,k:'x',o:x});
 const by=B.owner?B.owner.y+.05:B.y+(B.z>RIM-.2?.6:-.3);L.push({y:by,k:'b'});L.sort((a,b)=>a.y-b.y);
 const hand=B.owner?[PX(B.x),PY(B.x,B.y,B.z+.45)]:null;
 for(const d of L){if(d.k==='h')d.d?hoopSide(d.d):drawHoop();else if(d.k==='b')drawBallW();else if(d.k==='x')drawExtra(d.o);else{const p=d.o,hasB=B.owner===p;
  drawPlayer(cx,PX(p.x),PY(p.x,p.y,0),ppf,{...props(p),hand:hasB&&p.state!=='shoot'&&(p.state!=='finish'||[2,3,5,7].includes(p.dk))&&p.state!=='fake'?hand:null,ring:G.mode==='gym'?null:p.ring,me:p.idx===G.me})}}
 if(G.replay){cx.setTransform(DPR,0,0,DPR,0,0);drawReplayBadge();return}
 // steal cue
 if(G.phase==='live')for(const p of G.p){const q=B.owner;if((p.idx===G.me||G.mode==='local')&&!p.parked&&q&&q.side!==p.side&&dist(p,q)<3.8&&p.stealCD<=0&&exposure(p,q)>.62){cx.strokeStyle='rgba(76,201,255,.95)';cx.lineWidth=2;cx.beginPath();cx.arc(PX(B.x),PY(B.x,B.y,B.z),sc*.75+Math.sin(G.time*20)*1.5,0,7);cx.stroke()}}
 if(!(G.intro>0)&&!G.focus&&!G.noTags&&S.tags!=='off')drawTags();
 for(const p of G.p)if(p.state==='shoot'&&(p.idx===G.me||G.mode==='local')&&p.human)drawMeter(p);
 for(const o of G.parts){const a=1-o.t/o.life;cx.globalAlpha=clamp(a,0,1);cx.fillStyle=o.c;if(o.sq)cx.fillRect(o.x,o.y,o.s*1.6,o.s);else{cx.beginPath();cx.arc(o.x,o.y,o.s,0,7);cx.fill()}}cx.globalAlpha=1;
 if(G.bolt&&S.flashes!==false){cx.strokeStyle='#e6f7ff';cx.lineWidth=3;cx.shadowColor='#7fd6ff';cx.shadowBlur=16;cx.beginPath();let x=G.bolt.x+rnd(-40,40),y=0;cx.moveTo(x,y);while(y<G.bolt.y){y+=rnd(20,45);x+=rnd(-25,25);cx.lineTo(x,Math.min(y,G.bolt.y))}cx.lineTo(G.bolt.x,G.bolt.y);cx.stroke();cx.shadowBlur=0}
 cx.textAlign='center';cx.textBaseline='middle';
 const drawPop=o=>{const k=o.t/o.life,s=o.s*(k<.15?.6+k/.15*.4:1);cx.globalAlpha=k>.7?1-(k-.7)/.3:1;cx.font=`${Math.round(s)}px Anton,Impact,sans-serif`;cx.lineWidth=5;cx.strokeStyle='rgba(0,0,0,.75)';const y=o.y-k*40+o.dy;cx.strokeText(o.txt,o.x,y);cx.fillStyle=o.c;cx.fillText(o.txt,o.x,y);cx.globalAlpha=1};
 layPops();for(const o of G.pops)if(!o.scr)drawPop(o);
 cx.setTransform(DPR,0,0,DPR,0,0);
 for(const o of G.pops)if(o.scr)drawPop(o);
 {const ms=V?V.side:-1;
  if(G.phase==='check'&&!(G.intro>0)&&!G.solo)bigText(G.mode==='local'||ms<0?'CHECK BALL':G.off===ms?'YOUR BALL':'DEFEND',H*.36,46,G.mode!=='local'&&ms>=0?(G.off===ms?'#fff':'#ff9b55'):'#fff');
  if(FULL&&G.phase==='check'&&!(G.intro>0)&&ms>=0&&G.t>.36)bigText('YOU SCORE ON THE '+(ms===0?'RIGHT':'LEFT'),H*.36+38,20,'#ffd23f');
  if(G.phase==='ft'&&G.ft){bigText('FREE THROW '+Math.min(G.ft.n,G.ft.i+1)+' OF '+G.ft.n,H*.2,34,'#ffd23f');if((G.ft.shooter.idx===G.me||G.mode==='local')&&G.ft.ready&&G.ft.shooter.state==='run'){cx.font="600 18px 'Barlow Condensed',sans-serif";cx.fillStyle='#fff';cx.fillText('Hold shoot, release on the green',W/2,H*.2+32)}}
  if(G.phase==='over'||G.phase==='done'){const w=teamP(G.winner)[0],won=G.winner===ms;bigText(G.mode==='local'?(w.tag+' WINS'):ms<0?teamName(G.winner)+' WIN':won?'GAME!':'DEFEAT',H*.38,72,won||G.mode==='local'||ms<0?'#ffd23f':'#ff4d4d')}
  if(G.fb){cx.globalAlpha=clamp(G.fb.t/.3,0,1);cx.font="700 22px 'Barlow Condensed',sans-serif";cx.lineWidth=4;cx.strokeStyle='rgba(0,0,0,.8)';const x=G.mode==='local'?(G.fb.side?W*.75:W*.25):W/2;const fy2=H-(INSET.bot||0)-(G.solo?30:bodyC.contains('touch')?30:92);cx.strokeText(G.fb.txt,x,fy2);cx.fillStyle=G.fb.c;cx.fillText(G.fb.txt,x,fy2);cx.globalAlpha=1}}
 if(G.flash>0&&S.flashes!==false){cx.fillStyle=`rgba(220,240,255,${G.flash*.5})`;cx.fillRect(0,0,W,H)}}
function drawReplayBadge(){const bh=H*.07;cx.fillStyle='rgba(0,0,0,.5)';cx.fillRect(0,0,W,bh);cx.fillRect(0,H-bh,W,bh);
 const x=18,y=bh+16;cx.fillStyle='rgba(8,10,14,.85)';cx.beginPath();cx.roundRect(x,y,148,40,8);cx.fill();
 cx.fillStyle=(performance.now()/400|0)%2?'#ff2a2a':'#7a1010';cx.beginPath();cx.arc(x+20,y+20,7,0,7);cx.fill();
 cx.fillStyle='#fff';cx.font='400 24px Anton,Impact,sans-serif';cx.textAlign='left';cx.textBaseline='middle';cx.fillText('REPLAY',x+36,y+21);
 cx.font="600 14px 'Barlow Condensed',sans-serif";cx.fillStyle='#cfd3da';cx.textAlign='center';cx.fillText('Press any key or tap to skip',W/2,H-bh/2)}
// in 5v5 a yellow arrow marks who gets the ball if you pass right now
function passMark(){const me=viewer();return G.p.length>4&&me&&me.human&&G.ball.owner===me&&G.phase==='live'&&S.ptg!==false?passTo(me,matesOf(me)):null}
// two callouts on screen at most, and never on top of each other or of the big text
function layPops(){if(!G.pops.length)return;const m=cx.getTransform(),k=m.a/DPR,on=[],box=[];if(G.phase==='check'&&!G.solo)box.push([W/2,H*.36,360,62]);if(G.phase==='ft')box.push([W/2,H*.2+12,360,80]);
 for(const o of [...G.pops].sort((a,b)=>b.pr-a.pr||a.t-b.t)){if(on.length>1)continue;const z=o.scr?1:k,y0=o.y-o.t/o.life*40,w=o.txt.length*o.s*.5*z,h=o.s*1.25*z,X=o.scr?o.x:(m.a*o.x+m.e)/DPR,Y=y=>o.scr?y:(m.d*y+m.f)/DPR;
  const hit=y=>box.find(b=>Math.abs(b[0]-X)<(b[2]+w)/2&&Math.abs(b[1]-y)<(b[3]+h)/2);let y=Y(y0+o.dy),b,n=0,dn=false;while((b=hit(y))&&n++<6){let ny=dn?b[1]+(b[3]+h)/2+3:b[1]-(b[3]+h)/2-3;if(!dn&&ny<h/2+78){dn=true;ny=b[1]+(b[3]+h)/2+3}y=ny}
  o.dy+=(y-Y(y0+o.dy))/z;box.push([X,y,w,h]);on.push(o)}
 if(on.length<G.pops.length)G.pops=G.pops.filter(o=>on.includes(o))}
function drawTags(){const c=cx,F="700 13px 'Barlow Condensed',sans-serif";c.font=F;c.textAlign='center';c.textBaseline='middle';
 const five=G.p.length>4,ptg=passMark(),T=G.p.filter(p=>!p.parked&&p.tag&&(S.tags!=='me'||p.idx===G.me)&&(!five||sc>11||p.idx===G.me||p===G.ball.owner||p===ptg)&&!(G.mode==='gym'&&p.idx===0)).map(p=>{const tg=p.idx===G.me&&G.mode!=='local'?'YOU':p.tag.slice(0,14);return{p,tg,x:PX(p.x),y:PY(p.x,p.y,p.z+p.hFt+.55)-14,w:c.measureText(tg).width+16}});
 for(let it=0;it<3;it++)for(let i=0;i<T.length;i++)for(let j=i+1;j<T.length;j++){const a=T[i],b=T[j],need=(a.w+b.w)/2+6,dx=b.x-a.x;if(Math.abs(a.y-b.y)<24&&Math.abs(dx)<need){const s=(need-Math.abs(dx))/2,g=dx>=0?1:-1;a.x-=s*g;b.x+=s*g}}
 for(const t of T){const p=t.p,me=p.idx===G.me;c.font=F;c.strokeStyle=p.ring;c.lineWidth=1.5;c.globalAlpha=.8;c.beginPath();c.moveTo(t.x,t.y+9);c.lineTo(PX(p.x),PY(p.x,p.y,p.z+p.hFt+.3));c.stroke();c.globalAlpha=1;
  const x0=t.x-t.w/2,y0=t.y-9;c.fillStyle=me?p.ring:'rgba(8,10,14,.88)';c.beginPath();c.roundRect(x0,y0,t.w,18,9);c.fill();c.stroke();c.fillStyle=me?'#08121a':p.ring;c.fillText(t.tg,t.x,t.y+1);
  if(p===ptg){const y=t.y-14-Math.sin(performance.now()/160)*2;c.fillStyle='#ffd23f';c.beginPath();c.moveTo(t.x,y+5);c.lineTo(t.x-7,y-5);c.lineTo(t.x+7,y-5);c.fill()}
  // stamina sits under the name tag
  if(S.stam!==false&&(!five||me)){c.fillStyle='rgba(0,0,0,.7)';c.fillRect(x0+4,y0+20,t.w-8,4);c.fillStyle=p.st<25?'#ff4d4d':'#3ee07a';c.fillRect(x0+4,y0+20,(t.w-8)*clamp(p.st/100,0,1),4)}
  let yy=t.y-24;if(p.state!=='shoot'&&!G.pops.some(o=>o.pi===p.idx))for(const ch of p.bchips){const k=ch.t/ch.life,al=k<.12?k/.12:k>.75?1-(k-.75)/.25:1;c.globalAlpha=clamp(al,0,1);
   c.font="700 14px 'Barlow Condensed',sans-serif";const w=c.measureText(ch.name).width+34,bx=t.x-w/2,by=yy-ch.rise*k-10;
   c.fillStyle='rgba(20,15,4,.92)';c.beginPath();c.roundRect(bx,by,w,22,11);c.fill();c.strokeStyle=ch.col;c.lineWidth=1.5;c.stroke();
   hexIcon(c,bx+13,by+11,7,ch.col);c.fillStyle=ch.col;c.textAlign='left';c.fillText(ch.name,bx+25,by+12);c.textAlign='center';yy-=26}
  c.globalAlpha=1}}
// things painted on the floor: the arc you have to clear to, and tutorial targets
function courtMarks(){const V=viewer(),c=cx,T=performance.now()/1000,pl=.5+.5*Math.sin(T*6);
 if(G.mustClear!==null&&(G.phase==='live')&&(G.mode==='local'||(V&&V.side===G.mustClear))){c.save();c.setTransform(c.getTransform().multiply(new DOMMatrix([sc,0,0,sc*K,ox,oy])));
  c.strokeStyle=`rgba(255,210,63,${.5+.5*pl})`;c.lineWidth=.55;const a0=Math.acos(22/23.75);c.beginPath();c.moveTo(47,0);c.lineTo(47,HY+23.75*Math.sin(a0));c.arc(HX,HY,23.75,a0,Math.PI-a0);c.lineTo(3,0);c.stroke();
  c.fillStyle='#ffd23f';for(const ang of [.5,1.04,1.57,2.1,2.64]){const r=25.4+pl*1.1,x=HX+Math.cos(ang)*r,y=HY+Math.sin(ang)*r;c.save();c.translate(x,y);c.rotate(ang);c.beginPath();c.moveTo(1.1,0);c.lineTo(-.3,-1);c.lineTo(-.3,1);c.fill();c.restore()}c.restore()}
 const m=G.marker;if(m){const X=PX(m.x),Y=PY(m.x,m.y,0),r=sc*(m.r||2)*(1+.08*pl);c.save();c.globalAlpha=.35+.25*pl;c.fillStyle='#ffd23f';c.beginPath();c.ellipse(X,Y,r,r*K,0,0,7);c.fill();c.globalAlpha=1;c.strokeStyle='#ffd23f';c.lineWidth=3;c.beginPath();c.ellipse(X,Y,r,r*K,0,0,7);c.stroke();
  const y=Y-sc*(3+pl*.7);c.fillStyle='#ffd23f';c.beginPath();c.moveTo(X,y+sc*1.1);c.lineTo(X-sc*.8,y);c.lineTo(X+sc*.8,y);c.fill();c.restore()}}
function hexIcon(c,x,y,r,col){c.fillStyle=col;c.beginPath();for(let i=0;i<6;i++){const a=Math.PI/6+i*Math.PI/3;c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}c.closePath();c.fill();c.fillStyle='rgba(0,0,0,.55)';c.beginPath();c.arc(x,y,r*.38,0,7);c.fill()}
function bigText(t,y,s,c){cx.font=`${s}px Anton,Impact,sans-serif`;cx.lineWidth=7;cx.strokeStyle='rgba(0,0,0,.8)';cx.strokeText(t,W/2,y);cx.fillStyle=c;cx.fillText(t,W/2,y)}
// a hoop from the side, for the full court. The edge of the glass is the colour of the team shooting at it
function hoopSide(d){const c=cx,s=sc,hx=d>0?FL-5.25:5.25,bx=hx+d*1.3,px=bx+d*5,sk=y=>(y-25)*.17*s*d,P=(x,y,z)=>[PX(x)+sk(y),PY(x,y,z)],tm=d>0?0:1;
 c.strokeStyle='#23262e';c.lineCap='round';c.lineWidth=s*.5;c.beginPath();c.moveTo(PX(px),PY(px,25,0));c.lineTo(PX(px),PY(px,25,9.6));c.lineTo(PX(bx),PY(bx,25,11));c.stroke();c.lineCap='butt';
 const quad=(y0,y1,z0,z1)=>{c.beginPath();for(const [y,z] of [[y0,z0],[y1,z0],[y1,z1],[y0,z1]])c.lineTo(...P(bx,y,z));c.closePath()};
 quad(22,28,9,12.5);c.fillStyle='rgba(220,235,255,.34)';c.fill();c.strokeStyle=TEAMC[tm];c.lineWidth=Math.max(2.5,s*.17);c.stroke();quad(24,26,10,11.5);c.strokeStyle='#fff';c.lineWidth=1.6;c.stroke();
 const B=G.ball,nt=Math.abs(B.x-hx)<6?B.netT||0:0,rx=.78*s,ry=.78*s*K,X=PX(hx),Y=PY(hx,25,RIM),ny=PY(hx,25,RIM-1.7)+nt*6;
 c.strokeStyle='rgba(255,255,255,.8)';c.lineWidth=1;c.beginPath();for(let i=0;i<10;i++){const a=i/10*Math.PI*2;c.moveTo(X+Math.cos(a)*rx,Y+Math.sin(a)*ry);c.lineTo(X+Math.cos(a)*rx*.55*(1-nt*.2),ny+Math.sin(a)*ry*.5)}c.stroke();c.beginPath();c.ellipse(X,(Y+ny)/2,rx*.78,ry*.75,0,0,7);c.stroke();
 c.strokeStyle='#ff5a1f';c.lineWidth=Math.max(2.5,s*.15);c.beginPath();c.ellipse(X,Y,rx,ry,0,0,7);c.stroke();c.beginPath();c.moveTo(X+d*rx,Y);c.lineTo(PX(bx),PY(bx,25,RIM));c.stroke();
 const V=viewer();if(V&&V.side===tm&&G.off===tm&&!G.replay&&G.mode!=='local'){const y=PY(bx,25,13.6)-Math.abs(Math.sin(performance.now()/260))*s*.5;c.fillStyle='#ffd23f';c.beginPath();c.moveTo(X,y);c.lineTo(X-s*.55,y-s*.75);c.lineTo(X+s*.55,y-s*.75);c.fill()}}
function drawHoop(){const c=cx,s=sc;
 // stanchion
 c.fillStyle='#222';c.fillRect(PX(25)-s*.25,PY(25,-1.5,0)-s*KZ*10,s*.5,s*KZ*10);
 // backboard
 const bx0=PX(22),bx1=PX(28),byT=PY(25,4,12.5),byB=PY(25,4,9);c.fillStyle='rgba(220,235,255,.28)';c.fillRect(bx0,byT,bx1-bx0,byB-byT);c.strokeStyle='#fff';c.lineWidth=2;c.strokeRect(bx0,byT,bx1-bx0,byB-byT);
 const sx0=PX(24),sx1=PX(26),syT=PY(25,4,11.5),syB=PY(25,4,10);c.strokeRect(sx0,syT,sx1-sx0,syB-syT);
 // net
 const B=G.ball,nt=B.netT||0,rx=.78*s,ry=.78*s*K,cxr=PX(HX),cyr=PY(HX,HY,RIM),ny=PY(HX,HY,RIM-1.7)+nt*6;
 c.strokeStyle='rgba(255,255,255,.75)';c.lineWidth=1;c.beginPath();
 for(let i=0;i<10;i++){const a=i/10*Math.PI*2;const x1=cxr+Math.cos(a)*rx,y1=cyr+Math.sin(a)*ry,x2=cxr+Math.cos(a)*rx*.55*(1-nt*.2),y2=ny+Math.sin(a)*ry*.5;c.moveTo(x1,y1);c.lineTo(x2,y2)}
 c.stroke();c.beginPath();c.ellipse(cxr,(cyr+ny)/2,rx*.78,ry*.75,0,0,7);c.stroke();
 // rim
 c.strokeStyle='#ff5a1f';c.lineWidth=Math.max(2,s*.12);c.beginPath();c.ellipse(cxr,cyr,rx,ry,0,0,7);c.stroke();
 c.beginPath();c.moveTo(cxr,cyr-ry);c.lineTo(cxr,PY(HX,4,RIM));c.stroke()}
function drawBallW(){const B=G.ball,c=cx,r=Math.max(5,sc*.5);
 const tro=G.p&&B.sh&&B.sh.shooter?B.sh.shooter.cos.trail:{},tr=tro.t;
 if(tr&&S.trails!==false&&B.trail.length>1){for(let i=0;i<B.trail.length;i++){const t=B.trail[i],k=i/B.trail.length,X=PX(t[0]),Y=PY(t[0],t[1],t[2]);
  let col;if(tr==='col')col=tro.c+Math.round(k*215).toString(16).padStart(2,'0');else if(tr==='fire')col=`hsla(${20+k*30},100%,${50+k*10}%,${k*.8})`;else if(tr==='ice')col=`hsla(195,100%,${70+k*15}%,${k*.7})`;else if(tr==='rainbow')col=`hsla(${(i*30+G.time*300)%360},100%,60%,${k*.8})`;else if(tr==='hearts')col=`rgba(255,90,170,${k*.85})`;else if(tr==='confetti')col=`hsla(${(i*67)%360},95%,60%,${k})`;else if(tr==='bolt')col=`rgba(190,235,255,${k})`;else if(tr==='smoke')col=`rgba(160,160,170,${k*.5})`;else if(tr==='gold')col=`rgba(255,210,60,${k*.9})`;else if(tr==='bubbles')col=`rgba(170,230,255,${k*.6})`;else if(tr==='money')col=`rgba(62,224,122,${k*.9})`;else col=`rgba(255,255,255,${k*.8})`;
  c.fillStyle=col;c.beginPath();c.arc(X+(tr==='star'?rnd(-4,4):0),Y+(tr==='star'?rnd(-4,4):0),r*(tr==='star'?.3:.4+k*.6),0,7);c.fill()}}
 c.globalAlpha=.3;c.fillStyle='#000';c.beginPath();c.ellipse(PX(B.x),PY(B.x,B.y,0),r*.9,r*.35,0,0,7);c.fill();c.globalAlpha=1;
 drawBall(c,PX(B.x),PY(B.x,B.y,B.z),r,ballSkin())}
function ballSkin(){const B=G.ball,o=B.owner||(B.sh&&B.sh.shooter)||G.p[0];return o.cos.ball}
function drawMeter(p){const sw=G.phase==='ft'?{w:ftWindow(p),cont:0}:shotWindow(p),q=other(p),ms=S.mtS||1,lf=S.mtP==='left'||S.mtP!=='right'&&q.x>p.x,w=12*ms,X=PX(p.x)+(lf?-sc*1.5-w:sc*1.5),Y=PY(p.x,p.y,p.z+p.hFt+.5),h=Math.max(70,sc*4)*ms,c=cx;
 const top=Y-h/2,f=m=>top+h*(1-m/1.15);
 c.fillStyle='rgba(0,0,0,.65)';c.beginPath();c.roundRect(X-3,top-3,w+6,h+6,6);c.fill();
 c.fillStyle='#262a33';c.fillRect(X,top,w,h);
 c.fillStyle=S.cb?'#4cc9ff':'#3ee07a';const g0=f(.78+sw.w),g1=f(.78-sw.w);if(sw.w>0)c.fillRect(X-2,g0,w+4,Math.max(2,g1-g0));
 const mv=clamp(p.meter,0,1.15);const col=sw.w>0&&Math.abs(p.meter-.78)<=sw.w?(S.cb?'#4cc9ff':'#3ee07a'):p.meter<.78?'#ffd23f':'#ff4d4d';c.fillStyle=col;c.fillRect(X+3,f(mv),w-6,top+h-f(mv));
 c.fillStyle='#fff';c.fillRect(X-4,f(mv)-1.5,w+8,3);
 if(G.phase!=='ft'){const lb=sw.op<=0?'NO WINDOW':sw.lc>.24?'CONTESTED':sw.cont>=BAL.open?'LIGHT':'WIDE OPEN';c.font="700 12px 'Barlow Condensed',sans-serif";c.textAlign='center';c.textBaseline='middle';c.lineWidth=3;c.strokeStyle='rgba(0,0,0,.8)';c.strokeText(lb,X+w/2,top+h+14);c.fillStyle=sw.lc>.24?'#ff6b6b':sw.cont>=BAL.open?'#ffd23f':'#3ee07a';c.fillText(lb,X+w/2,top+h+14)}}

// lobby friends standing on your court
function drawExtra(x){const X=PX(x.x),Y=PY(x.x,x.y,0);drawPlayer(cx,X,Y,sc,{hFt:x.hFt,cos:x.cos,skin:x.skin,num:x.num,z:0,fx:x.fx,anim:x.anim,spd:x.spd,state:'run',arms:x.ready?'up':'idle',ring:x.ring});
 const y=PY(x.x,x.y,x.hFt+.6)-12,lab=(s,yy,bg,fg)=>{cx.font="700 14px 'Barlow Condensed',sans-serif";cx.textAlign='center';cx.textBaseline='middle';const w=cx.measureText(s).width+16;cx.fillStyle=bg;cx.beginPath();cx.roundRect(X-w/2,yy-10,w,20,10);cx.fill();cx.fillStyle=fg;cx.fillText(s,X,yy+1)};
 lab(x.name,y,'rgba(8,10,14,.88)',x.ring||'#cfd3da');if(x.say&&performance.now()<x.sayT)lab(x.say,y-25,'#f6efe4','#111')}
