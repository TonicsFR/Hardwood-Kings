'use strict';
/* Hardwood Kings: screens, flow, onboarding and progression */
const bodyC=document.body.classList;
let SCR='home',dr=null,lockTry=null;
const curB=()=>S.builds[S.active];
const hasBuild=()=>S.builds.some(ready);
// finished active build, else any finished one, else whatever is being built (or a loaner for the warm-up)
const myBuild=()=>{const b=curB();return b&&ready(b)?b:S.builds.find(ready)||b||starterBuild('bal',S.name||'Rookie')};
let pendCode=null;
function needBuild(){if(hasBuild())return true;openDr('player');toast(curB()?`Finish your build first: ${TOTAL-sumA(curB().a)} points left to spend.`:'Create your build first.',4000);return false}
function myProfile(){const b=JSON.parse(JSON.stringify(myBuild()));return{name:b.name,build:b,eq:{...S.eq},r1:S.rk[1].rp,r2:S.rk[2].rp,lvl:S.lvl}}
const tierOf=rp=>{let i=0;TIERS.forEach((t,k)=>{if(rp>=t[1])i=k});return i};
const coins=()=>$$('[data-coins]').forEach(e=>e.textContent=S.coins.toLocaleString());
function toast(t,ms){const e=$('#toast');e.textContent=t;e.style.display='block';clearTimeout(toast.h);toast.h=setTimeout(()=>e.style.display='none',ms||3200)}
function setHTML(el,h){if(el._h!==h){el._h=h;el.innerHTML=h;return true}return false}
let wiping=false;
function wipe(fn){if(S.calm||matchMedia('(prefers-reduced-motion:reduce)').matches||document.hidden){fn();return}const w=$('#wipe');w.classList.remove('go');void w.offsetWidth;w.classList.add('go');SFX.whoosh();wiping=true;setTimeout(()=>{wiping=false;fn()},480);clearTimeout(wipe.h);wipe.h=setTimeout(()=>w.classList.remove('go'),1150)}

/* ---------- keys and labels ---------- */
const keyName=c=>({ShiftLeft:'Shift',ShiftRight:'R-Shift',Space:'Space',ControlLeft:'Ctrl',AltLeft:'Alt',Tab:'Tab',Semicolon:';',Comma:',',Period:'.',Slash:'/',Quote:"'"}[c]||c.replace(/^Key|^Digit/,'').replace(/^Numpad/,'Num '));
const dev=()=>bodyC.contains('touch')?'touch':lastDev;
function K_(a){const d=dev();if(d==='touch')return{sh:'SHOOT',mv:'MOVE',ps:'PASS',sp:'SPRINT',go:'the stick'}[a];if(d==='pad')return{sh:'A',mv:'X',ps:'B',sp:'RT',go:'Left stick'}[a];return a==='go'?'W A S D':keyName(S.keys[a])}
const kb=a=>a==='go'&&dev()==='kb'?'<kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd>':`<kbd>${esc(K_(a))}</kbd>`;

/* ---------- screens ---------- */
let page='main';
function go(p){const was=page;page=p;if(was==='chat'&&p!=='chat')chClose();if(window.ADM){if(p==='admin')setTimeout(ADM.open,0);else if(was==='admin')ADM.close()}if(p==='chat')setTimeout(chOpen,0);if(p==='leader'){lbLoad();if(S.st.g)lbLater(800)}if(p==='ranked'||p==='quick'||p==='friends')Net.up().catch(()=>{});$$('.mp').forEach(e=>e.classList.toggle('on',e.dataset.page===p));$('#home').scrollTop=0;$('#joinE').textContent='';renderHome()}
function show(s){SCR=s;document.body.dataset.s=s;bodyC.remove('ended');INLOCK=false;layout();gymAuto();if(s==='home')renderHome();if(s==='gym')renderGym();coins()}
function layout(){let b=0;if(SCR==='lobby')b=innerHeight<520?10:innerWidth<=900?150:92;else if(SCR!=='home'&&!bodyC.contains('touch'))b=innerHeight<520?30:56;
 INSET.bot=b;INSET.top=bodyC.contains('tut')&&SCR==='game'?(innerHeight<520?1.6:2):1;document.documentElement.style.setProperty('--hu',S.tsize);document.documentElement.style.setProperty('--ts',S.tsize);document.documentElement.style.setProperty('--to',S.topa);document.documentElement.style.setProperty('--hs',S.hudS);bodyC.toggle('lefty',!!S.lefty);bodyC.toggle('nohint',S.hints===false);bodyC.toggle('calm',!!S.calm);{const t=S.tcol==='alt'?['#3d8bff','#ffd23f']:['#4cc9ff','#ff7a1a'];if(TEAMC[0]!==t[0]){TEAMC.splice(0,2,...t);document.documentElement.style.setProperty('--t0',t[0]);document.documentElement.style.setProperty('--t1',t[1]);if(G)for(const p of G.p)p.ring=t[p.side]}}resize()}
addEventListener('resize',layout);
/* your gym runs behind the menu and the lobby, and is the practice gym when you step into it */
function startGym(keep){const b=myBuild(),old=keep&&G&&G.mode==='gym'?G.p[0]:null;
 startMatch({mode:'gym',court:(CI[S.eq.court]||CI.c_wood).d.c,seats:[{side:0,build:b,eq:{...S.eq},name:b.name,scheme:'solo'},{side:1,build:b,eq:{...S.eq},name:'Defender',ai:true,diff:.5}]});
 if(old){G.p[0].x=old.x;G.p[0].y=old.y;}lobbyExtras();gymAuto()}
// behind the menu your hooper shoots around by himself
function gymAuto(){if(!G||G.mode!=='gym')return;const p=G.p[0],auto=SCR==='home'||(SCR==='lobby'&&bodyC.contains('touch'));if(auto&&!p.ai)p.ai=mkAI(.8);if(!auto&&p.ai)p.ai=null}
/* practice gym */
let gyDef=false;
function enterGym(){wipe(()=>{startGym();const p=G.p[0];p.x=25;p.y=24;gyDef=false;show('gym')})}
function setGymDef(on){gyDef=on;const d=G.p[1];d.parked=!on;d.noGrab=1e9;d.tag=on?'Defender':'';d.b=starterBuild('bal','Defender');d.a={...d.b.a};d.ai.sb=0;d.x=on?25:48;d.y=on?14:45.5;if(!on)d.state='run';renderGym()}
function renderGym(){setHTML($('#gyD'),`<button class="btn sm ${gyDef?'':'on'}" data-gd="0">No defender</button><button class="btn sm ${gyDef?'on':''}" data-gd="1">Defender</button>`)}
function gymHud(){if(SCR!=='gym'||!G)return;if(G.p[1].ai)G.p[1].ai.sb=0;const s=G.p[0].stats;setHTML($('#gyS'),`Shots <b>${s.fgm}/${s.fga}</b> Threes <b>${s.tpm}/${s.tpa}</b> Greens <b>${s.greens}</b>`)}
$('#gym').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.gd)setGymDef(b.dataset.gd==='1');if(b.id==='gyR'){const s=G.p[0].stats;s.fgm=s.fga=s.tpm=s.tpa=s.greens=0}if(b.id==='gyX')wipe(()=>{startGym();show('home')})});
$('#goGym').addEventListener('click',enterGym);
function dressGym(b,eq){if(!G||G.mode!=='gym')return;const p=G.p[0];p.b=b;p.a=matchA(b.a);p.badges=badgesOf(b.a);p.eq=eq;p.cos=cosFrom(eq);p.skin=SKINS[b.skin]||SKINS[2];p.num=b.num;p.hFt=b.h/12;p.reach=b.h/12*1.33+b.ws/12;p.name=b.name;G.court=(CI[eq.court]||CI.c_wood).d.c}
function goHome(){if(G&&G.mode==='gym')show('home');else wipe(()=>{startGym();show('home')});checkRoomScreen()}
function checkRoomScreen(){if(Net.room&&!Net.room.closed&&(SCR==='home')&&!dr){show('lobby');renderLobby()}}

const rkInfo=n=>{const r=S.rk[n],i=tierOf(r.rp),t=TIERS[i],x=TIERS[i+1];return{r,i,t,x,pct:x?(r.rp-t[1])/(x[1]-t[1])*100:100}};
let rkSize=1;
function renderHome(){const b=myBuild(),own=curB()||hasBuild();$('#mName').textContent=own?b.name+' #'+b.num:S.name||'Rookie';$('#mArch').textContent=own?`${CI[S.eq.title].name}, ${htxt(b.h)} ${archetype(b.a)}${ready(b)?'':' (unfinished)'}`:'No build yet. Open MyBuilder.';$('#mLvl').textContent='Level '+S.lvl;$('#mXp').style.width=S.xp/xpNeed()*100+'%';$('#nStory').textContent=S.story.done+'/7';
 {const q=$('#qr5');if(q)q.textContent=`Your record: ${S.qk[5].w}–${S.qk[5].l}`}
 for(const n of [1,2]){const k=rkInfo(n);setHTML($('#mr'+n),`${crest(k.r.rp)}<div><small>Ranked ${n}v${n}</small><b style="color:${k.t[2]}">${rankName(k.r.rp)}</b><div class="bar"><i style="width:${k.pct}%"></i></div></div><span class="cond">${k.r.rp} RP</span>`);$('#qr'+n).textContent=`Your record: ${S.qk[n].w}–${S.qk[n].l}`}
 setHTML($('#tRk'),[1,2].map(n=>{const k=rkInfo(n);return`<span>${crest(k.r.rp,'sm')} ${n}v${n} ${rankName(k.r.rp)}</span>`}).join(''));renderDaily();progDots();if(page==='ranked')renderRanked();if(page==='pass')renderPass();if(page==='career')renderCareer();if(page==='leader')renderLeader()}
function renderRanked(){const k=rkInfo(rkSize),r=k.r,g=r.w+r.l;setHTML($('#rkSeg'),[1,2].map(n=>`<button class="btn ${n===rkSize?'on':''}" data-rs="${n}">${n}v${n}</button>`).join(''));
 setHTML($('#rkE'),crest(r.rp,'big'));$('#rkL').textContent=`Your ${rkSize}v${rkSize} rank`;$('#rkT').textContent=rankName(r.rp);$('#rkT').style.color=k.t[2];$('#rkB').style.width=k.pct+'%';$('#rkN').textContent=r.rp+' RP'+(k.x?`, ${k.x[1]-r.rp} to ${k.x[0]}`:', top rank')+nextRk(r.rp);
 setHTML($('#rkS'),[['Record',`${r.w}–${r.l}`],['Win rate',g?Math.round(r.w/g*100)+'%':'–'],['Win streak',r.streak],['Best',r.best+' RP']].map(([a,b])=>`<div><b>${b}</b>${a}</div>`).join(''));
 setHTML($('#rkLad'),TIERS.map((t,i)=>`<div class="${i<=k.i?'got':''} ${i===k.i?'cur':''}">${crestT(i,i===7?-1:i===k.i?divOf(r.rp):2)}${t[0]}<br>${t[1]}</div>`).join(''));paintRkGo()}
function nextRk(rp){const b=Math.max(rp,S.rk[1].best,S.rk[2].best,S.oldBest||0),n=RKIT.find(x=>x[0]>b);return n?`. Next reward at ${n[0]} RP: ${n[3]}`:''}
function paintRkGo(){const on=MM.on&&MM.kind==='r';$('#rkGo').textContent=on?'Searching…':`Find ${rkSize}v${rkSize} match`;$('#rkGo').disabled=MM.on}
$('#home').addEventListener('click',e=>{const t=e.target,g=t.closest('[data-go]'),m=t.closest('[data-rk]'),r=t.closest('[data-rs]'),q=t.closest('[data-q]');if(g)go(g.dataset.go);if(m){rkSize=+m.dataset.rk;go('ranked')}if(r){rkSize=+r.dataset.rs;renderRanked()}if(q)queueUp(q.dataset.q[0],+q.dataset.q[1]);if(t.closest('#rkGo'))queueUp('r',rkSize);if(t.closest('#couch')&&needBuild()){if(MM.on){toast('Cancel your search first.');return}wipe(launchCouch)}});
document.addEventListener('click',e=>{au();const b=e.target.closest('button');if(b){if(e.detail>0)b.blur();SFX.click()}const d=e.target.closest('[data-dr]');if(d)openDr(d.dataset.dr)});

/* ---------- drawer ---------- */
const DRT={player:'MyBuilder',locker:'Locker Room',story:'The Climb',settings:'Settings'};
function openDr(id){dr=id;$('#drT').textContent=DRT[id];$$('[data-pane]').forEach(p=>p.classList.toggle('on',p.dataset.pane===id));$('.db').scrollTop=0;bodyC.add('dr-open');$('#drawer').setAttribute('aria-hidden','false');coins();
 if(id==='player'){bSel=S.active;renderBuilder()}if(id==='locker'){lockTry=null;renderLocker()}if(id==='story')renderStory();if(id==='settings')renderSettings();INLOCK=true;focusCam();$('#drX').focus({preventScroll:true})}
function focusCam(){if(!G||G.mode!=='gym')return;if((dr==='player'||dr==='locker')){const nar=innerWidth<=900&&innerHeight>=520;G.focus=nar?{z:1.7,ax:.5,h:7}:{z:innerWidth>1100?2.5:2,ax:Math.max(.18,(innerWidth-640)/2/innerWidth),h:3.2}}else G.focus=null;if(G.focus&&G.p[0].ai)G.p[0].ai=null}
function closeDr(){if(!dr)return;INLOCK=false;bindWait=null;const was=dr;dr=null;bodyC.remove('dr-open');$('#drawer').setAttribute('aria-hidden','true');lockTry=null;if(G&&G.mode==='gym'){G.focus=null;dressGym(myBuild(),{...S.eq})}
gymAuto();if(was==='player'){if(!hasBuild()&&curB())toast(`Spend the last ${TOTAL-sumA(curB().a)} points to finish ${curB().name}. Then you can play.`,4500);else if(hasBuild()&&!ready(curB()))toast(`${curB()?curB().name:'That build'} isn't finished, so you'll play as ${myBuild().name} for now.`,4500);
  else if(hasBuild()&&!S.first){S.first=true;save();toast('Build complete. Jump into Quickplay for your first game.',5000);if(SCR==='home')go('quick')}
  if(pendCode&&hasBuild()){const c=pendCode;pendCode=null;go('friends');$('#joinC').value=c;joinCode(c)}}
 if(Net.room)Net.room.refresh();if(SCR==='home'){renderHome();checkRoomScreen()}}
$('#drX').addEventListener('click',closeDr);

/* ---------- progression ---------- */
const xpNeed=()=>500+S.lvl*150;
const DPOOL=[['win','Win a game',1,300],['owin','Win in Quickplay or Ranked',1,400],['greens','Hit 5 green releases',5,250],['ankles','Break an ankle',1,250],['threes','Make 6 threes',6,250],['steals','Get 3 steals',3,250],['blocks','Block 2 shots',2,250],['dunks','Throw down 3 dunks',3,250],['pts','Score 40 points',40,250],['fts','Make 4 free throws',4,200],['reb','Grab 8 rebounds',8,250],['ast','Drop 3 assists in 2v2',3,300]];
function dailyList(){const today=new Date().toDateString();if(!S.dch||S.dch.date!==today||S.dch.v!==3){let h=0;for(const c of today)h=(h*31+c.charCodeAt(0))>>>0;const pool=DPOOL.slice(),list=[];
  for(let i=0;i<3;i++){h=(h*1103515245+12345)>>>0;const d=pool.splice(h%pool.length,1)[0];list.push({id:d[0],txt:d[1],goal:d[2],coins:d[3],prog:0,done:false})}S.dch={v:3,date:today,list};save()}return S.dch.list}
function dailyProgress(st,win,online){const add={win:win?1:0,owin:win&&online?1:0,greens:st.greens,ankles:st.ank,threes:st.tpm,steals:st.stl,blocks:st.blk,dunks:st.dunks,pts:st.pts,fts:st.ftm,reb:st.reb,ast:st.ast},out=[];
 for(const d of dailyList()){if(d.done)continue;d.prog=Math.min(d.goal,d.prog+(add[d.id]||0));if(d.prog>=d.goal){d.done=true;S.coins+=d.coins;passXP(150);out.push(`Daily done: ${d.txt} +${d.coins}`)}}return out}
function renderDaily(){setHTML($('#mDaily'),dailyList().map(d=>`<div class="dc ${d.done?'done':''}"><span>${esc(d.txt)}${d.goal>1&&!d.done?` (${d.prog}/${d.goal})`:''}</span><b>${d.done?'Done':'+'+d.coins}</b></div>`).join(''))}

/* ---------- build editor ---------- */
/* --- BUILDER --- */
let bSel=0;
function slotsHtml(){return S.builds.map((x,i)=>x?`<button class="btn sm slot ${i===bSel?'on':''}" data-slot="${i}">${esc(x.name)}${i===S.active?' ★':''}<br><small>${ovr(x.a)} OVR${ready(x)?'':' · unfinished'}</small></button>`:`<button class="btn sm slot ${i===bSel?'on':''}" data-slot="${i}">+ Empty slot<br><small>Create build</small></button>`).join('')}
function renderBuilder(){const b=S.builds[bSel];$('#bSlots').innerHTML=slotsHtml();
 $('#bEmpty').style.display=b?'none':'block';$('#bEditor').style.display=b?'block':'none';
 $('#bActive').style.display=b?'':'none';$('#bDel').dataset.arm='';$('#bDel').textContent='Delete build';
 if(!b)return;fixBuild(b);
 $('#bName').value=b.name;$('#bNum').value=b.num;$('#bH').value=b.h;$('#bW').value=b.ws;$('#bWt').value=b.wt;
 $('#bSkin').innerHTML=SKINS.map((s,i)=>`<button aria-label="Skin tone ${i+1}" data-skin="${i}" class="${i===b.skin?'on':''}" style="background:${s}"></button>`).join('');
 $('#bActive').textContent=bSel===S.active?'Active build ★':'Set as active build';$('#bActive').disabled=bSel===S.active;
 updBuildInfo()}
$('#bCreate').addEventListener('click',()=>{S.builds[bSel]=blankBuild(bSel);if(S.name&&bSel===0)S.builds[0].name=S.name;if(!S.builds[S.active])S.active=bSel;save();renderBuilder()});
$('#bReset').addEventListener('click',()=>{const b=S.builds[bSel];if(!b)return;ATTRS.forEach(([k])=>b.a[k]=MINA);updBuildInfo()});
$('#bDel').addEventListener('click',e=>{const t=e.currentTarget;if(t.dataset.arm!=='1'){t.dataset.arm='1';t.textContent='Click again to delete';return}
 S.builds[bSel]=null;if(S.active===bSel){const i=S.builds.findIndex(x=>x);S.active=i<0?0:i}save();renderBuilder()});
function updBuildInfo(){const b=S.builds[bSel],c=caps(b);
 $('#bHv').textContent=htxt(b.h);$('#bWv').textContent=htxt(b.h+b.ws)+' ('+(b.ws>=0?'+':'')+b.ws+'")';$('#bWtv').textContent=b.wt+' lbs';
 $('#bOvr').textContent=ovr(b.a);const left=TOTAL-sumA(b.a);$('#bOvrL').textContent=left?'overall, spend all points to play with it':'overall, ready to play';$('#bProg').style.width=((sumA(b.a)-250)/450*100)+'%';$('#bArch').textContent=archetype(b.a);$('#bArch').style.color=archCol(b.a);$('#bPos').textContent=htxt(b.h)+' '+posOf(b.h);$('#bPts').textContent=left;
 let g='',html='';ATTRS.forEach(([k,n,grp])=>{if(grp!==g){g=grp;html+=`<div class="grp">${grp}</div>`}
  html+=`<div class="arow" data-row="${k}"><span>${n}</span><div class="bar"><i style="width:${b.a[k]}%"></i><s style="left:${c[k]}%"></s></div><span class="v">${b.a[k]}</span><span class="pm"><button class="btn" data-a="${k}" data-d="-1" aria-label="Lower ${n}">−</button><button class="btn" data-a="${k}" data-d="1" aria-label="Raise ${n}">+</button></span></div>`});
 const box=$('#bAttrs');if(box.dataset.for===String(bSel)+'|'+ATTRS.map(([k])=>c[k]).join()&&box.children.length){ATTRS.forEach(([k])=>{const r=box.querySelector(`[data-row="${k}"]`);r.querySelector('.bar i').style.width=b.a[k]+'%';r.querySelector('.v').textContent=b.a[k];
  r.querySelector('[data-d="1"]').disabled=b.a[k]>=c[k]||left<=0;r.querySelector('[data-d="-1"]').disabled=b.a[k]<=MINA})}
 else{box.innerHTML=html;box.dataset.for=String(bSel)+'|'+ATTRS.map(([k])=>c[k]).join();ATTRS.forEach(([k])=>{const r=box.querySelector(`[data-row="${k}"]`);r.querySelector('[data-d="1"]').disabled=b.a[k]>=c[k]||left<=0;r.querySelector('[data-d="-1"]').disabled=b.a[k]<=MINA})}
 const bg=badgesOf(b.a);$('#bBadges').innerHTML=BADGES.map(([id,n,k,t,d])=>`<span class="bdg ${bg[id]?'':'off'}" title="${esc(d)} (needs ${t} ${ATTRS.find(x=>x[0]===k)[1]})">${n}</span>`).join('');
 const sl=document.querySelector(`[data-slot="${bSel}"] small`);if(sl)sl.textContent=ovr(b.a)+' OVR'+(left?' · unfinished':'');dressGym(b,{...S.eq});save()}
$('#bSlots').addEventListener('click',e=>{const s=e.target.closest('[data-slot]');if(s){bSel=+s.dataset.slot;renderBuilder()}});
function stepAttr(k,d,n){const b=S.builds[bSel];if(!b)return false;const c=caps(b);let ch=false;
 for(let i=0;i<n;i++){if(d>0&&b.a[k]<c[k]&&sumA(b.a)<TOTAL){b.a[k]++;ch=true}else if(d<0&&b.a[k]>MINA){b.a[k]--;ch=true}}
 if(ch){tone(d>0?520+b.a[k]*4:420,.03,'square',.02);updBuildInfo()}return ch}
let holdT=null,holdBtn=null;
function stopHold(){clearTimeout(holdT);holdT=null;if(holdBtn)holdBtn.classList.remove('dn');holdBtn=null}
$('#bAttrs').addEventListener('pointerdown',e=>{const t=e.target.closest('[data-a]');if(!t||t.disabled||e.button>0)return;e.preventDefault();au();
 const k=t.dataset.a,d=+t.dataset.d,n=e.shiftKey?5:1;holdBtn=t;t.classList.add('dn');try{t.setPointerCapture(e.pointerId)}catch(_){}
 if(!stepAttr(k,d,n)){stopHold();return}
 let delay=110,count=0;const tick=()=>{count++;const big=count>25?3:count>12?2:1;if(!stepAttr(k,d,n*big)){stopHold();return}delay=Math.max(28,delay*.9);holdT=setTimeout(tick,delay)};
 holdT=setTimeout(tick,340)});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])$('#bAttrs').addEventListener(ev,stopHold);
addEventListener('pointerup',stopHold);addEventListener('blur',stopHold);
$('#bAttrs').addEventListener('contextmenu',e=>{if(e.target.closest('[data-a]'))e.preventDefault()});
$('#bAttrs').addEventListener('click',e=>{const t=e.target.closest('[data-a]');if(!t||e.detail>0)return;stepAttr(t.dataset.a,+t.dataset.d,e.shiftKey?5:1)});
$('#bName').addEventListener('input',e=>{S.builds[bSel].name=e.target.value.slice(0,16)||'Hooper';const s=document.querySelector(`[data-slot="${bSel}"]`);save();if(s)s.firstChild.textContent=S.builds[bSel].name+(bSel===S.active?' ★':'')});
$('#bNum').addEventListener('input',e=>{S.builds[bSel].num=clamp(parseInt(e.target.value)||0,0,99);save()});
for(const [id,key] of [['bH','h'],['bW','ws'],['bWt','wt']])$('#'+id).addEventListener('input',e=>{const b=S.builds[bSel];b[key]=+e.target.value;fixBuild(b);updBuildInfo()});
$('#bSkin').addEventListener('click',e=>{const s=e.target.closest('[data-skin]');if(s){S.builds[bSel].skin=+s.dataset.skin;renderBuilder()}});
$('#bActive').addEventListener('click',()=>{S.active=bSel;save();renderBuilder();toast('Active build: '+curB().name)});
// drag anywhere on a bar to set that attribute
let barK=null;const barSet=e=>{const r=document.querySelector(`[data-row="${barK}"] .bar`).getBoundingClientRect(),b=S.builds[bSel];if(!b)return;const v=Math.round(clamp((e.clientX-r.left)/r.width*100,MINA,99)),d=v-b.a[barK];if(d)stepAttr(barK,Math.sign(d),Math.abs(d))};
$('#bAttrs').addEventListener('pointerdown',e=>{const t=e.target.closest('.bar');if(!t)return;barK=t.closest('[data-row]').dataset.row;try{t.setPointerCapture(e.pointerId)}catch(_){}barSet(e)});
$('#bAttrs').addEventListener('pointermove',e=>{if(barK)barSet(e)});for(const v of ['pointerup','pointercancel'])addEventListener(v,()=>barK=null);

/* ---------- locker ---------- */
/* --- LOCKER --- */
let lCat='jersey';
function itemIcon(it){const d=it.d;switch(it.cat){
 case'jersey':return`background:linear-gradient(90deg,${d.a} 0 42%,${d.b} 42% 58%,${d.a} 58%)`;
 case'shoes':return`background:linear-gradient(180deg,#1a1d24 0 45%,${d.c} 45% 80%,${d.so} 80%)`;
 case'hair':return`background:radial-gradient(circle at 50% 70%,#c68642 0 30%,${d.c||'#c68642'} 31% 48%,#1a1d24 49%)`;
 case'acc':return d.crown?'background:linear-gradient(180deg,#1a1d24 0 30%,#ffcc33 30% 70%,#1a1d24 70%)':d.gog?'background:radial-gradient(circle at 35% 50%,#7fd6ff 0 14%,transparent 15%),radial-gradient(circle at 65% 50%,#7fd6ff 0 14%,transparent 15%),#222':`background:linear-gradient(180deg,#1a1d24 0 40%,${d.c||'#1a1d24'} 40% 60%,#1a1d24 60%)`;
 case'sleeve':return`background:linear-gradient(90deg,#1a1d24 0 30%,${d.c==='team'?'#ff7a1a':d.c||'#1a1d24'} 30% 45%,#1a1d24 45% 55%,${d.both?(d.c==='team'?'#ff7a1a':d.c):'#1a1d24'} 55% 70%,#1a1d24 70%)`;
 case'trail':return{fire:'background:linear-gradient(90deg,transparent,#ff3d00,#ffd23f)',ice:'background:linear-gradient(90deg,transparent,#7fd6ff,#fff)',rainbow:'background:linear-gradient(90deg,#f00,#fa0,#ff0,#0f0,#0af,#a0f)',star:'background:radial-gradient(circle,#fff 0 2px,transparent 3px) 0 0/14px 14px,#0b0d20'}[d.t]||(d.c?`background:linear-gradient(90deg,transparent,${d.c},#fff)`:'background:#1a1d24');
 case'green':return{classic:'background:radial-gradient(circle,#3ee07a,#0b3d1f)',fireworks:'background:radial-gradient(circle at 30% 40%,#ff4d4d 0 8%,transparent 9%),radial-gradient(circle at 70% 60%,#4cc9ff 0 8%,transparent 9%),radial-gradient(circle at 50% 30%,#ffd23f 0 8%,transparent 9%),#140b20',lightning:'background:linear-gradient(115deg,#0b1020 45%,#e6f7ff 46% 50%,#0b1020 51%)',money:'background:repeating-linear-gradient(45deg,#2e7d32 0 8px,#ffd23f 8px 12px)'}[d.g]||(d.c?`background:radial-gradient(circle,${d.c[1]},${d.c[0]} 45%,#12151c 75%)`:'background:radial-gradient(circle,#3ee07a,#12151c)');
 case'court':{const C=COURTS[d.c];return`background:linear-gradient(180deg,${C.bg[1]} 0 30%,${C.floor} 30% 70%,${C.paint} 70%)`}
 default:return'background:linear-gradient(135deg,#232733,#12151c)'}}
const TH_HEAD=new Set(['hair','acc','eyes','face']),TH_BODY=new Set(['jersey','neck','wrist','tat','sleeve']),TH_ALL=new Set([...TH_HEAD,...TH_BODY,'legs','shoes','ball']);
function drawThumb(cv2,it){const d=Math.min(window.devicePixelRatio||1,2),w=cv2.clientWidth||150,h=58;cv2.width=w*d;cv2.height=h*d;const x=cv2.getContext('2d');x.setTransform(d,0,0,d,0,0);
 const bg=x.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#232836');bg.addColorStop(1,'#12151c');x.fillStyle=bg;x.fillRect(0,0,w,h);
 if(it.cat==='ball'){drawBall(x,w/2,h/2,20,it.d);return}
 const b=myBuild(),eq={...S.eq,acc:'a_none',eyes:'ey_none',face:'fc_none',neck:'nk_none',wrist:'wr_none',legs:'lg_none',tat:'tt_none',sleeve:'sl_none',...(it.cat==='hair'?{}:{hair:'h_short'}),[it.cat]:it.id},cos=cosFrom(eq),hFt=6.5,P={hFt,cos,skin:SKINS[b.skin]||SKINS[2],num:b.num,z:0,fx:1,anim:0,spd:0,state:'run',arms:'idle',noShadow:true};
 let hh,Y;if(TH_HEAD.has(it.cat)){hh=230;Y=36+.89*hh}else if(it.cat==='legs'){hh=120;Y=h-4}else if(it.cat==='shoes'){hh=300;Y=h-10}else if(it.cat==='neck'){hh=210;Y=14+.79*hh}else{hh=150;Y=8+.79*hh}
 x.save();x.beginPath();x.rect(0,0,w,h);x.clip();drawPlayer(x,w/2,Y,hh/(hFt*KZ),P);x.restore()}
function lockFiltered(){const q=($('#lSearch').value||'').trim().toLowerCase(),rf=$('#lRarF').value,of=$('#lOwnF').value;
 return COS.filter(c=>c[0]===lCat).map(c=>CI[c[1]]).filter(it=>(!q||it.name.toLowerCase().includes(q))&&(!rf||it.rar===rf)&&(!of||(of==='own'?!!S.owned[it.id]:!S.owned[it.id])))}
function renderLocker(){
 $('#lTabs').innerHTML=CATS.map(([k,n])=>`<button class="btn sm ${k===lCat?'on':''}" data-cat="${k}">${n}</button>`).join('');
 $('#lBox').textContent=S.boxes?`Open Mystery Box (${S.boxes} free)`:'Mystery Box: 1,200';const items=lockFiltered(),all=COS.filter(c=>c[0]===lCat),own=all.filter(c=>S.owned[c[1]]).length;
 $('#lCount').textContent=`${own} of ${all.length} owned in this category · ${COS.filter(c=>S.owned[c[1]]).length} of ${COS.length} owned overall`;
 $('#lItems').innerHTML=items.map(it=>{const own=S.owned[it.id],eq=S.eq[it.cat]===it.id;let st=eq?'EQUIPPED':own?'OWNED':it.price<0?'LOCKED':it.price.toLocaleString();
  return`<button class="item ${eq?'eq':''} ${lockTry===it.id?'sel':''}" data-it="${it.id}" style="border-color:${RAR[it.rar]}55">${TH_ALL.has(it.cat)?`<canvas class="ic" data-th="${it.id}"></canvas>`:`<div class="ic" style="${itemIcon(it)}">${it.cat==='title'||it.cat==='celeb'?`<div style="display:grid;place-items:center;height:100%;font:400 15px Anton;color:${RAR[it.rar]};text-align:center;padding:0 6px">${esc(it.cat==='celeb'&&it.id==='cb_none'?'None':it.name)}</div>`:''}</div>`}<b>${esc(it.name)}</b><small style="color:${RAR[it.rar]}">${it.rar}</small><span class="st">${st}</span></button>`}).join('');
 if(!items.length)$('#lItems').innerHTML='<p class="mut">No items match these filters.</p>';
 $$('#lItems canvas[data-th]').forEach(cv2=>drawThumb(cv2,CI[cv2.dataset.th]));
 lockDetail();if(dr==='locker')dressGym(myBuild(),{...S.eq,...(lockTry?{[CI[lockTry].cat]:lockTry}:{})});$$('[data-coins]').forEach(e=>e.textContent=S.coins.toLocaleString())}
function lockDetail(){const it=lockTry&&CI[lockTry],btn=$('#lAct');
 if(!it){$('#lName').textContent='Select an item';$('#lRar').innerHTML='&nbsp;';$('#lDesc').textContent='Click an item to try it on. Your hooper in the gym puts it on.';btn.textContent='—';btn.disabled=true;return}
 $('#lName').textContent=it.name;$('#lRar').innerHTML=`<span style="color:${RAR[it.rar]}">${it.rar.toUpperCase()}</span> · ${CATS.find(c=>c[0]===it.cat)[1]}`;
 const own=S.owned[it.id],eq=S.eq[it.cat]===it.id;
const DESC={eyes:'Eyewear shows on your face in games and replays.',face:'Facial hair, mouthguards, eye black and face paint.',neck:'Worn over your jersey.',wrist:'Wristbands, elbow sleeves and tape.',legs:'Leg sleeves, tights, knee pads and socks.',tat:'Ink on your arms. Arm sleeves cover it.',ball:'The ball takes the skin of whoever has it.',celeb:'Plays after your threes, dunks, and-ones and the game-winner.'};
 $('#lDesc').textContent=DESC[it.cat]||(it.cat==='court'?'Your home gym, and the court for lobbies you lead.':it.cat==='green'?'Plays when you hit a green release.':it.cat==='trail'?'Follows the ball on your jump shots.':it.cat==='title'?'Shows under your name in your gym.':'');
 if(eq){btn.textContent='Equipped';btn.disabled=true}else if(own){btn.textContent='Equip';btn.disabled=false}
 else if(it.price<0){btn.textContent=reqTxt(it.req);btn.disabled=true}
 else{btn.textContent=`Buy for ${it.price.toLocaleString()}`;btn.disabled=S.coins<it.price}}
$('#lSearch').addEventListener('input',()=>renderLocker());$('#lRarF').addEventListener('change',()=>renderLocker());$('#lOwnF').addEventListener('change',()=>renderLocker());
$('#lRand').addEventListener('click',()=>{for(const [cat] of CATS){if(cat==='court'||cat==='title')continue;const own=COS.filter(c=>c[0]===cat&&S.owned[c[1]]);if(!own.length)continue;S.eq[cat]=(OPTIONAL[cat]&&Math.random()<.35)?OPTIONAL[cat]:pick(own)[1]}save();SFX.buy();lockTry=null;renderLocker();toast('New fit equipped')});
$('#lBox').addEventListener('click',()=>{const cost=1200;const free=S.boxes>0;if(!free&&S.coins<cost){toast('Mystery Box costs 1,200 coins');return}
 const pool=COS.filter(c=>c[3]>0&&!S.owned[c[1]]);if(!pool.length){toast('You own everything in the shop!');return}
 const r=Math.random(),rar=r<.03?'legendary':r<.15?'epic':r<.45?'rare':'common';let sub=pool.filter(c=>c[4]===rar);if(!sub.length)sub=pool;const it=CI[pick(sub)[1]];
 if(free)S.boxes--;else S.coins-=cost;S.owned[it.id]=1;save();SFX.green();lCat=it.cat;lockTry=it.id;$('#lSearch').value='';$('#lRarF').value='';$('#lOwnF').value='';renderLocker();reveal([{item:it}])});
$('#lTabs').addEventListener('click',e=>{const t=e.target.closest('[data-cat]');if(t){lCat=t.dataset.cat;lockTry=null;renderLocker()}});
$('#lItems').addEventListener('click',e=>{const t=e.target.closest('[data-it]');if(!t)return;lockTry=t.dataset.it;
 if(S.owned[lockTry]&&S.eq[CI[lockTry].cat]!==lockTry){S.eq[CI[lockTry].cat]=lockTry;save()}renderLocker()});
$('#lAct').addEventListener('click',()=>{const it=CI[lockTry];if(!it)return;if(S.owned[it.id]){S.eq[it.cat]=it.id}else if(it.price>=0&&S.coins>=it.price){S.coins-=it.price;S.owned[it.id]=1;S.eq[it.cat]=it.id;SFX.buy();toast('Unlocked '+it.name)}save();renderLocker()});

/* ---------- The Climb ---------- */
let stCh=0,dlgQ=[],dlgDone=null;
function renderStory(){$('#stList').innerHTML=STORY.map((c,i)=>{const done=i<S.story.done,lock=i>S.story.done,bon=S.story.bonus[i],it=COS.find(x=>x[6]&&x[6][0]==='story'&&x[6][1]===i+1);
 return`<div class="chap ${done?'done':''} ${lock?'lock':''}"><div class="n">${i+1}</div><div><h3>${esc(c.t)}</h3><div class="cond mut">vs ${esc(c.opp.name)}</div><div class="cond" style="font-size:15px">Bonus: ${esc(c.bonus[2])}${bon?' <span style="color:var(--good)">done</span>':''}<br>Reward: ${c.coins} coins${it?' and '+esc(it[2]):''}</div></div><button class="btn ${lock?'':'pri'}" data-ch="${i}" ${lock?'disabled':''}>${done?'Replay':lock?'Locked':'Play'}</button></div>`}).join('')}
$('#stList').addEventListener('click',e=>{const b=e.target.closest('[data-ch]');if(b)playStory(+b.dataset.ch)});
function playStory(i){if(!needBuild())return;if(MM.on){toast('Cancel your search first.');return}if(Net.room){toast('Leave the lobby first.');return}stCh=i;closeDr();showDialog(STORY[i].intro,()=>wipe(()=>launchStory(i)))}
function showDialog(lines,done){dlgQ=lines.slice();dlgDone=done;INLOCK=true;$('#dialog').classList.add('on');nextLine()}
function nextLine(){if(!dlgQ.length){$('#dialog').classList.remove('on');INLOCK=false;const f=dlgDone;dlgDone=null;if(f)f();return}const [w,t]=dlgQ.shift();$('#dWho').textContent=w;$('#dTxt').textContent=t;dlgFace(w);if(w===CE)SFX.whistle()}
// close-up of whoever is talking
function dlgFace(w){const c=$('#dPic'),o=w===CE?COACH_E:(STORY.find(s=>s.opp.name===w)||{}).opp;c.style.display=o?'':'none';cancelAnimationFrame(dlgFace.r);if(!o)return;const cos=w===CE?{...cosFrom({}),...o.cos}:cosFrom(o.cos),d=2,W2=132;c.width=c.height=W2*d;const x=c.getContext('2d');
 const draw=()=>{if(!$('#dialog').classList.contains('on'))return;x.setTransform(d,0,0,d,0,0);const g=x.createLinearGradient(0,0,0,W2);g.addColorStop(0,w===CE?'#5a1218':'#2a3040');g.addColorStop(1,'#12151c');x.fillStyle=g;x.fillRect(0,0,W2,W2);const hh=390,sh=w===CE?Math.sin(performance.now()/28)*1.3:0;drawPlayer(x,W2/2+sh,82+.89*hh,hh/(6.5*KZ),{hFt:6.5,cos,skin:SKINS[o.skin],num:o.num,angry:o.angry,look:1,z:0,fx:1,anim:0,spd:0,state:'run',arms:'idle',noShadow:true});dlgFace.r=requestAnimationFrame(draw)};draw()}
$('#dialog').addEventListener('click',nextLine);

/* ---------- settings: personal preferences only. Rules are the same for everyone. ---------- */
let bindWait=null,setTab='play';
const SETTABS=[['play','Game'],['audio','Audio'],['ctrl','Controls'],['gfx','Graphics'],['hud','On screen'],['acc','Accessibility'],['net','Online'],['save','Save']];
const OO=[[true,'On'],[false,'Off']];
function renderSettings(){const now=k=>S[k],sg=(k,o)=>`<div class="seg" data-set="${k}">${o.map(([v,l])=>`<button class="btn sm ${now(k)===v?'on':''}" data-v='${JSON.stringify(v)}'>${l}</button>`).join('')}</div>`,yn=k=>sg(k,OO),r=(l,c)=>`<div class="so"><span>${l}</span>${c}</div>`,
 rg=(k,l)=>r(l,`<input type="range" data-rg="${k}" min="0" max="1" step="0.05" value="${S[k]}" aria-label="${l}">`),sec=(t,h)=>`<div class="sg"><h3>${t}</h3>${h}</div>`,P={
 play:()=>sec('Matches',r('Match intros (offline)',yn('introS'))+r('Instant replays (offline)',yn('replays'))+r('Coach tips during games',yn('coach'))+r('Commentary',sg('comm',[['off','Off'],['text','Text'],['voice','Voice']]))+'<button class="btn sm" id="sTut">Replay the tutorial</button>')
  +sec('Official rules','<p class="note">Every match is first to 21, win by 2, with 2s and 3s and a 14-second shot clock. Make it, take it: score and your side keeps the ball. Mercy rule: score 9 points without the other side touching the ball, and it goes to them. After a steal or a defensive rebound, take the ball back past the arc before you shoot. 5v5 is full court with a 24-second clock: each team has its own hoop, there is no clearing, and the other team gets the ball after a score. A green release always goes in. Any contest shrinks the green band and makes it green or nothing: only a wide open shot can drop without a green. A heavy contest leaves no band, so the shot cannot go in, whatever the rating. From the fifth team foul on, reach-ins give a bonus free throw. Nobody can change these, in any mode. Quickplay and Ranked look for players for 10 seconds, then the game fills any open spots itself.</p>')
  +sec('Codes','<form id="rdF" class="row"><input type="text" id="rdC" maxlength="30" placeholder="Enter a code" autocomplete="off" aria-label="Code" style="flex:1;min-width:140px"><button class="btn pri">Redeem</button></form>'),
 audio:()=>sec('Audio',r('Sound',yn('sfx'))+rg('vol','Master volume')+rg('volF','Ball and court')+rg('volC','Crowd')+rg('volU','Menus and alerts')+rg('volV','Voice commentary')),
 ctrl:()=>sec('Keys',[['sh','Shoot / contest'],['mv','Dribble move / steal'],['ps','Pass / call for ball'],['sp','Sprint']].map(([k,l])=>r(l,`<button class="btn sm" data-bind="${k}">${esc(keyName(S.keys[k]))}</button>`)).join('')+r('Sprint button',sg('spT',[[false,'Hold'],[true,'Tap on / off']]))+'<p class="note">Move with WASD or the arrow keys. Space always shoots and E always passes. Gamepad: A shoots, X does moves and steals, B passes, RT sprints.</p><button class="btn sm" id="sKeys">Reset keys</button>')
  +sec('Gamepad and touch',r('Gamepad stick sensitivity',sg('dz',[[.4,'Low'],[.25,'Normal'],[.12,'High']]))+r('Rumble and vibration',yn('vib'))+r('Touch layout',sg('lefty',[[false,'Right-handed'],[true,'Left-handed']]))+r('Touch button strength',sg('topa',[[.5,'Faint'],[.85,'Normal'],[1,'Solid']]))+r('Push the stick to the edge to sprint',yn('edge'))),
 gfx:()=>sec('Performance',r('Quality',sg('q',[['high','High'],['low','Low']]))+r('Sharpness',sg('res',[['auto','Auto'],['sharp','Sharp'],['fast','Fast']]))+r('Battery saver (30 FPS)',yn('cap30'))+r('Frame counter',yn('fps')))
  +sec('Camera',r('Follow camera',yn('cam2d'))+r('Camera zoom',sg('camz',[[1.02,'Wide'],[1.12,'Normal'],[1.3,'Close']])))
  +sec('Effects',r('Particles',sg('fx',[['full','Full'],['less','Less'],['off','Off']]))+r('Ball trails',yn('trails'))+r('Floor reflections',yn('refl'))+r('Crowd camera flashes',yn('cflash'))),
 hud:()=>sec('Players',r('Name tags',sg('tags',[['all','Everyone'],['me','Only me'],['off','Off']]))+r('Stamina bars',yn('stam'))+r('Badge pop-ups',yn('bchip'))+r('Pass target arrow (5v5)',yn('ptg')))
  +sec('Shot meter',r('Size',sg('mtS',[[.8,'Small'],[1,'Normal'],[1.35,'Large']]))+r('Side',sg('mtP',[['auto','Auto'],['left','Left'],['right','Right']]))+r('Release and contest text',yn('fbk')))
  +sec('Text',r('Button hints',yn('hints'))+r('Scoreboard size',sg('hudS',[[.85,'Small'],[1,'Normal'],[1.15,'Large']]))),
 acc:()=>sec('Accessibility',r('Shot meter colour',sg('cb',[[false,'Green'],[true,'Blue']]))+r('Team colours',sg('tcol',[['std','Cyan / orange'],['alt','Blue / yellow']]))+r('Screen shake',sg('shake',[[true,'On'],['low','Light'],[false,'Off']]))+r('Bright flashes',yn('flashes'))+r('Reduce menu motion',yn('calm'))+r('Prompts and touch buttons',sg('tsize',[[1,'Normal'],[1.2,'Large'],[1.35,'Huge']]))),
 net:()=>sec('Global chat alerts',r('Notify me about',sg('chN',[['all','All messages'],['at','Mentions'],['off','Nothing']]))+r('Alert sound',yn('chS'))+r('Browser alerts when the tab is hidden',yn('chD'))+'<p class="note">Type @ and a player name in chat to mention someone. Alerts never pop up during a match.</p>')
  +sec('Online',r('Show me on the leaderboard',`<div class="seg"><button class="btn sm ${S.lbOff?'':'on'}" data-lo="0">On</button><button class="btn sm ${S.lbOff?'on':''}" data-lo="1">Off</button></div>`)+r('Quick messages from others in lobbies',yn('emo'))+r('Show my ping in matches',yn('ping'))+Object.keys(S.mute||{}).map(k=>r('Muted: '+esc(S.mute[k]),`<button class="btn sm" data-um="${esc(k)}">Unmute</button>`)).join('')+`<p class="note">The leaderboard shows your player name, look, level, ranks and stats to everyone, stored on public servers. Your Player ID: <b style="user-select:all;-webkit-user-select:all;overflow-wrap:anywhere">${myId()}</b></p>`),
 save:()=>sec('Save data','<p class="note">Your progress, coins and ranks are saved in this browser.</p>')
  +sec('Start over','<button class="btn sm" id="sDef">Reset settings only</button> <button class="btn sm" id="sReset">Reset all progress</button>')};
 $('#setP').innerHTML=`<div class="stabs">${SETTABS.map(([k,l])=>`<button class="btn sm ${k===setTab?'on':''}" data-st="${k}">${l}</button>`).join('')}</div>`+P[setTab]()}
const SETKEYS=['sfx','vol','comm','replays','cam2d','shake','cb','dz','tsize','keys','q','fps','volF','volC','volU','volV','spT','edge','vib','lefty','topa','camz','res','cap30','fx','trails','cflash','refl','introS','tags','stam','bchip','fbk','ptg','mtS','mtP','coach','hints','hudS','flashes','calm','tcol','ping','emo','chN','chS','chD'];
const applySet=()=>{volSet();layout();courtKey='';renderSettings();renderHome();chBadge();if(S.hints!==undefined&&G)hudInit()};
$('#setP').addEventListener('click',e=>{const t=e.target,g=t.closest('[data-set]'),b=t.closest('button');if(!b)return;
 if(b.dataset.st){setTab=b.dataset.st;bindWait=null;renderSettings()}
 else if(b.dataset.lo){S.lbOff=b.dataset.lo==='1';save();lbPublish(true);renderSettings()}
 else if(b.dataset.um){delete S.mute[b.dataset.um];save();renderSettings()}
 else if(g){const k=g.dataset.set,v=JSON.parse(b.dataset.v);if(k==='chD'&&v){if(!window.Notification){toast("This browser can't show alerts.");return}Notification.requestPermission().then(p=>{S.chD=p==='granted';save();renderSettings();if(!S.chD)toast('Your browser is blocking alerts for this site.')});return}S[k]=v;save();applySet()}
 else if(b.dataset.bind){bindWait=b.dataset.bind;b.textContent='Press a key';b.classList.add('wait')}
 else if(b.id==='sKeys'){S.keys={...DEFKEYS};save();renderSettings();renderHome()}
 else if(b.id==='sDef'){const f=fresh();for(const k of SETKEYS)S[k]=f[k];save();applySet();toast('Settings are back to normal. Your progress is untouched.')}
 else if(b.id==='sTut'){if(Net.room||MM.on){toast('Leave the lobby or queue first.');return}closeDr();wipe(startTut)}
 else if(b.id==='sReset'){if(b.dataset.arm!=='1'){b.dataset.arm='1';b.textContent='Click again to erase everything';return}if(Net.room)Net.room.close();MM.stop();S=fresh();save();location.reload()}});
$('#setP').addEventListener('input',e=>{const k=e.target.dataset.rg;if(k){S[k]=+e.target.value;volSet();save()}});

/* ---------- hud ---------- */
let HC={};
function hudInit(){HC={};if(quiet())return;for(const i of [0,1]){const t=teamP(i),one=t.length===1;$('#hN'+i).innerHTML=(t.length>2?`<div>${esc(teamName(i))}</div>`:t.map(p=>`<div>${esc(p.name)}</div>`).join(''))+`<small data-fl></small>`;
  $('#iP'+i).innerHTML=t.map(p=>`<b>${esc(p.name)}</b><small>${esc(archetype(p.a))}, ${htxt(p.b.h)}</small>`).join('')}
 $('#iMode').textContent=modeName(G);$('#iSkip').style.display=G.net?'none':'';bodyC.toggle('solo1',!(G.size>1));bodyC.toggle('five',G.size>2)}
const modeName=c=>({q:'Quickplay',r:'Ranked',p:'Private match',story:'The Climb',local:'Same keyboard'}[c.mode]||'')+(c.mode==='story'?': '+STORY[c.chapter].t:' '+`${c.size||1}v${c.size||1}`);
const put=(k,v,f)=>{if(HC[k]!==v){const o=HC[k];HC[k]=v;f(v,o)}};
function hud(){if(!G||SCR!=='game'||G.mode==='tut')return;
 for(const i of [0,1]){put('p'+i,G.score[i],(v,o)=>{const e=$('#hP'+i);e.textContent=v;if(o!==undefined){e.classList.remove('bump');void e.offsetWidth;e.classList.add('bump')}});
  const t=teamP(i),fire=t.some(p=>p.onFire);put('f'+i,`Fouls ${t.reduce((a,p)=>a+p.fouls,0)}${fire?', on fire':''}`,v=>{$('#hN'+i+' [data-fl]').textContent=v;$('#tm'+i).classList.toggle('fire',fire)})}
 put('to',Math.min(...G.score)>=G.to-1,v=>{const e=$('#hTo');e.textContent=v?'WIN BY 2':'TO 21, WIN BY 2';e.style.color=v?'var(--acc2)':''});
 put('ck',Math.ceil(G.clock),v=>{const e=$('#hClk');e.textContent=v;e.classList.toggle('lo',v<=4);if(v<=4&&v>0&&G.phase==='live'&&HC.ck!==undefined)SFX.tick()});
 put('in',G.intro>0,v=>$('#intro').classList.toggle('on',v));
 put('wt',G.wait?`Waiting for ${G.wait.name} to reconnect (${Math.ceil(G.wait.t)}s)`:G.room&&!G.room.host&&G.room.lostAt?'Connection lost. Reconnecting…':'',v=>{$('#wait').classList.toggle('on',!!v);$('#waitTxt').textContent=v});
 const R=G.room;put('ni',S.ping!==false&&G.net==='client'&&R&&R.link?`${Math.round(R.link.rtt*1000)} ms`:'',v=>$('#netinfo').textContent=v)}
/* what each button does right now */
function actions(){const p=viewer();if(!p||(SCR!=='game'&&SCR!=='gym')||bodyC.contains('ended')){return}const B=G.ball,o=B.owner,two=G.size>1,A=[];const add=(k,l,hot,off)=>A.push([k,l,!!hot,!!off]);
 if(G.phase==='ft'){if(G.ft&&G.ft.shooter===p)add('sh','Free throw',G.ft.ready)}
 else if(o===p){const d=hoopD(p),need=G.mustClear===p.side,sw=p.state==='run'?shotWindow(p):null;if(need)add('go','Take it past the arc',true);add('sh',need?'Shoot (clear it first)':d<4.6?'Finish at the rim':'Shoot',!need&&sw&&sw.cont<.12&&d<26&&d>8,need);add('mv','Dribble move');if(two)add('ps','Pass',need&&mateOf(p)&&hoopD(mateOf(p))>24)}
 else if(o&&o.side===p.side){add('ps','Call for the ball',G.phase==='live'&&shotWindow(p).cont<.1);add('go','Get open')}
 else if(o){const n=dist(p,o);add('sh','Contest',o.state==='shoot'&&n<7);add('mv','Steal',n<3.8&&p.stealCD<=0&&exposure(p,o)>.62)}
 else{add('go','Get the ball',B.state==='loose');add('sh','Jump')}
 if(G.phase!=='ft')add('sp','Sprint',false,p.st<5);
 setHTML($('#acts'),A.map(([k,l,h,f])=>`<span class="act ${h?'hot':''} ${f?'off':''}">${kb(k)}${l}</span>`).join(''));
 if(dev()==='touch'){const h=k=>A.some(a=>a[0]===k&&a[2]),off=o===p||(o&&o.side===p.side);$('#tSh').textContent=off||G.phase==='ft'?'SHOOT':'BLOCK';$('#tMv').textContent=off?'MOVE':'STEAL';$('#tPs').textContent=o&&o!==p&&o.side===p.side?'CALL':'PASS';for(const [i,k] of [['tSh','sh'],['tMv','mv'],['tPs','ps']])$('#'+i).classList.toggle('hot',h(k))}}

/* ---------- coach: teaches each thing the first few times it actually happens ---------- */
const COACH=[
 ['ft',p=>G.phase==='ft'&&G.ft&&G.ft.shooter===p&&G.ft.ready,()=>`Free throw. Hold ${kb('sh')} and release in the green band.`],
 ['clear',p=>G.mustClear===p.side&&G.ball.owner===p,()=>'Your ball. Take it past the glowing arc before you can shoot.'],
 ['clock',p=>G.ball.owner===p&&G.clock<4.5&&G.mustClear!==p.side,()=>'The shot clock is almost out. Get a shot up now.'],
 ['contest',p=>{const o=G.ball.owner;return o&&o.side!==p.side&&o.state==='shoot'&&dist(p,o)<8},()=>`He's shooting. Press ${kb('sh')} close to him to contest it.`],
 ['steal',p=>{const o=G.ball.owner;return o&&o.side!==p.side&&dist(p,o)<3.8&&p.stealCD<=0&&exposure(p,o)>.62},()=>`Blue ring means the ball is exposed. Press ${kb('mv')} to steal.`],
 ['pass',p=>G.size>1&&G.ball.owner===p&&p.state==='run'&&shotWindow(p).cont>.3&&shotWindow(mateOf(p)).cont<.15,()=>G.size>2?`${esc(mateOf(viewer()).name)} is open. Point at a teammate and press ${kb('ps')} to pass.`:`Your teammate is open. Press ${kb('ps')} to pass.`],
 ['call',p=>G.size>1&&G.ball.owner&&G.ball.owner===mateOf(p)&&shotWindow(p).cont<.1&&hoopD(p)<26,()=>`You're open. Press ${kb('ps')} to call for the ball.`],
 ['open',p=>{if(G.ball.owner!==p||G.mustClear===p.side||p.state!=='run')return false;const s=shotWindow(p);return s.cont<.12&&s.d>8&&s.d<26},()=>`You're open. Hold ${kb('sh')} and let go in the green band.`],
 ['rim',p=>G.ball.owner===p&&G.mustClear!==p.side&&hoopD(p)<11&&hoopD(p)>4&&hoopD(other(p))>hoopD(p)-1,()=>`Clear path. Run at the rim and tap ${kb('sh')} to finish.`],
 ['shake',p=>G.ball.owner===p&&p.state==='run'&&dist(p,other(p))<4.6&&G.mustClear!==p.side,()=>`Tight defense. Move sideways and press ${kb('mv')} to cross him over.`],
 ['reb',p=>G.ball.state==='loose'&&!G.ball.owner,()=>'Loose ball. Read the bounce and go get it.'],
 ['stay',p=>{const o=G.ball.owner;return o&&o.side!==p.side&&hoopD(o)<hoopD(p)&&dist(p,o)<14},()=>'Get back between him and the hoop.'],
 ['def',p=>{const o=G.ball.owner;return o&&o.side!==p.side&&G.phase==='live'&&dist(p,o)<9},()=>'Defense: stay in front of him. The closer you are, the smaller his green band.']];
let coT=0,coGap=1;
function coach(dt){const el=$('#coach'),p=viewer();if(S.coach===false){if(coT>0){coT=0;el.classList.remove('on');bodyC.remove('tip')}return}if(coT>0){coT-=dt;if(coT<=0||(G&&G.ended)){coT=0;el.classList.remove('on');bodyC.remove('tip');coGap=1.6}return}coGap-=dt;if(coGap>0||!p||SCR!=='game'||G.mode==='tut'||G.mode==='local'||G.intro>0||G.paused||G.replay||G.wait||(G.phase!=='live'&&G.phase!=='ft'))return;
 const max=S.st.g<4?3:1;for(const [id,c,t] of COACH){if((S.tips[id]||0)>=max)continue;if(c(p)){S.tips[id]=(S.tips[id]||0)+1;save();setHTML(el,t());el.classList.add('on');bodyC.add('tip');coT=3.2;return}}}

/* ---------- tutorial ---------- */
let TU=null;
const TUT=[
 {t:'Get moving',b:()=>`Use ${kb('go')} to run to the yellow marker.`,in(){G.marker={x:15,y:26,r:2.2};at(0,25,33)},ok:p=>near(p)},
 {t:'Now sprint',b:()=>`Hold ${kb('sp')} while you move. Sprinting drains the stamina bar under your name.`,in(){G.marker={x:37,y:17,r:2.2};TU.sp=0},ok(p,dt){if(p.inp.sp&&p.spd>10)TU.sp+=dt;return near(p)&&TU.sp>.25}},
 {t:'Shoot on green',b:()=>`Hold ${kb('sh')} and let go when the bar reaches the ${S.cb?'blue':'green'} band. Make one shot.`,in(){G.marker=null;at(0,25,19);G.slow=.42;G.easy=2.6;TU.fg=me0().stats.fgm;TU.fa=me0().stats.fga},ok:p=>p.stats.greens>TU.g||p.stats.fgm>TU.fg||(p.stats.fga>=TU.fa+3&&G.ball.state!=='air')},
 {t:'From downtown',b:()=>`That was in slow motion. Now step behind the arc to the marker and take a three. It doesn't have to go in.`,in(){G.slow=.8;G.easy=2;G.marker={x:25,y:31,r:2};TU.tp=me0().stats.tpa},ok(p){if(near(p))G.marker=null;return p.stats.tpa>TU.tp&&G.ball.state!=='air'}},
 {t:'Attack the rim',b:()=>`Run at the hoop and tap ${kb('sh')} when you reach the marker.`,in(){G.slow=1;G.easy=1.4;at(0,25,24);G.marker={x:25,y:8.5,r:3.2};TU.fin=false},ok:p=>{if(p.state==='finish')TU.fin=true;return TU.fin&&p.state!=='finish'}},
 {t:'Shake your defender',b:()=>`Press ${kb('mv')} while you move. Sideways is a crossover, sprinting is a spin, backing up is a stepback. Do any move.`,in(){G.marker=null;dummy('guard');at(0,25,30);at(1,25,25);TU.mv=0;TU.was=false},ok(p){const m=p.state==='move';if(m&&!TU.was)TU.mv++;TU.was=m;return TU.mv>=1&&!m}},
 {t:'Play defense',b:()=>`Stay near him. When he goes up to shoot, press ${kb('sh')} to jump and contest it.`,in(){dummy('shoot');at(1,25,24);at(0,25,19);give(1);G.noRet=true;TU.sh=0},ok(p){const d=G.p[1];if(d.state==='shoot')TU.sh=1.2;TU.sh-=.016;return TU.sh>0&&p.z>.12&&dist(p,d)<10}},
 {t:'Pick his pocket',b:()=>`Get close to him and press ${kb('mv')} to steal the ball. In real games, wait for the blue ring around the ball.`,in(){dummy('drib');at(1,25,24);at(0,25,18);give(1);G.noRet=true;G.needClear=true},ok:p=>G.ball.owner===p},
 {t:'Take it back',b:()=>`After a steal or a defensive rebound, carry the ball past the glowing arc. Only then can you shoot.`,in(){dummy('idle');if(G.ball.owner!==me0())give(0);G.mustClear=0;if(hoopD(me0())>21)at(0,25,18)},ok:()=>G.mustClear===null}];
const me0=()=>G.p[0],near=p=>G.marker&&Math.hypot(p.x-G.marker.x,p.y-G.marker.y)<G.marker.r;
const at=(i,x,y)=>{const p=G.p[i];p.x=x;p.y=y;p.vx=p.vy=0;p.state='run';p.z=0};
const give=i=>{const B=G.ball;B.state='held';B.owner=G.p[i];B.sh=null;G.off=i;G.mustClear=null;G.lastShot=null;TU.back=0};
function dummy(k){const d=G.p[1];d.parked=k==='idle';d.noGrab=1e9;if(k==='idle'){d.x=48;d.y=45.5;return}TU.t=0;d.ai.script=(p,I,dt)=>{if(!TU)return;const q=G.p[0],B=G.ball;I.mv=I.ps=I.sp=false;I.mx=I.my=0;TU.t+=dt;
  if(k==='guard'){I.sh=false;const h=hoopD(q)||1;steer(I,p,q.x+(HX-q.x)/h*4,q.y+(HY-q.y)/h*4,2);I.mx*=.6;I.my*=.6}
  else if(k==='shoot'){G.slow=p.state==='shoot'?.45:1;if(p.state==='shoot'){I.sh=p.meter<.7;TU.t=0}else I.sh=B.owner===p&&TU.t>1.5&&dist(p,q)<12}
  else{I.sh=false;I.mx=Math.sin(TU.t*1.3)*.25}
  if(B.owner!==p&&k!=='guard'&&B.state!=='air'&&!(k==='drib'&&B.owner===q)){TU.back+=dt;if(TU.back>1.5){give(1);TU.t=0}}}}
function startTut(){bodyC.remove('ended');const b=myBuild();startMatch({mode:'tut',court:(CI[S.eq.court]||CI.c_wood).d.c,seats:[{side:0,build:b,eq:{...S.eq},name:b.name,scheme:'solo'},{side:1,build:starterBuild('lock',CE),eq:{},name:CE,ai:true,diff:.3}]});
 {const d=G.p[1];d.cos={...d.cos,...COACH_E.cos};d.skin=SKINS[0];d.num='';d.angry=1;d.hFt=COACH_E.h/12}
 TU={i:-1,g:0,t:0,back:0,wait:0};G.tick=tutTick;bodyC.add('tut');bodyC.add('solo1');show('game');tutNext()}
function tutNext(){TU.i++;TU.g=me0().stats.greens;G.noRet=G.needClear=false;TU.on=0;$('#tutNext').classList.remove('on');if(TU.i>=TUT.length){tutEnd(true);return}const s=TUT[TU.i];if(TU.i&&G.ball.owner!==me0()&&TU.i<6){giveBall(me0());G.mustClear=null}s.in();TU.dev='';tutText()}
function tutText(){const s=TUT[TU.i];TU.dev=dev();$('#tutN').textContent=`Warm-up, ${TU.i+1} of ${TUT.length}`;$('#tutT').textContent=s.t;$('#tutB').innerHTML=s.b();$('#tut').classList.remove('ok')}
function tutTick(dt){if(!TU)return;if(TU.wait>0){TU.wait-=dt;if(TU.wait<=0)tutNext();return}if(TU.dev!==dev())tutText();TU.on+=dt;if(TU.on>14)$('#tutNext').classList.add('on');if(TUT[TU.i].ok(me0(),dt)){TU.wait=.9;SFX.go();$('#tut').classList.add('ok');$('#tutT').textContent=pick(['FINALLY!','YES! AGAIN!','LOOK AT THAT!','NOT TERRIBLE!'])}}
function tutEnd(done){TU=null;G.tick=null;bodyC.remove('tut');const first=!S.tut;S.tut=true;if(done&&first)S.coins+=500;save();
 if(first&&!hasBuild()){showDialog([[CE,done?"That was ALMOST basketball! Here's 500 coins, buy some better shoes! And give me back that player, he's a LOANER! Go build your own!":"Skipping warm-ups?! In MY gym?! Unbelievable! Fine! Go build your own player!"],[CE,"Pick a size, then spend all 700 points! ALL of them! Shooting, finishing, handles, defense! And don't you dare come back with a build that can't guard anybody!"]],()=>wipe(()=>{startGym();show('home');go('main');if(!S.builds[0]){S.builds[0]=blankBuild(0);S.builds[0].name=S.name||'Rookie';S.active=0;save()}openDr('player')}))}else goHome()}
$('#tutSkip').addEventListener('click',()=>tutEnd(false));$('#tutNext').addEventListener('click',()=>{if(TU&&!(TU.wait>0))tutNext()});

/* ---------- starting matches ---------- */
function begin(cfg){coT=0;coGap=2;$('#coach').classList.remove('on');bodyC.remove('tip');$$('.ovl.on').forEach(o=>o.classList.remove('on'));if(dr){dr=null;bodyC.remove('dr-open')}startMatch(cfg);bodyC.remove('tut');show('game');for(const k in keys)keys[k]=false}
const cpuName=()=>pick(TAGA)+' '+pick(TAGB);
function cpuSeat(side,diff){const pre=pick(Object.keys(PRESETS)),b=starterBuild(pre,cpuName().slice(0,16));b.num=Math.random()*99|0;b.skin=Math.random()*SKINS.length|0;return{side,build:b,eq:randomCos(2),name:b.name,ai:true,diff,cpu:true}}
const meSeat=()=>{const p=myProfile();return{side:0,build:p.build,eq:p.eq,name:p.name,scheme:'solo'}};
const markCpu=()=>G.p.forEach((p,i)=>{p.cpu=!!G.seats[i].cpu});
function launchStory(i){const c=STORY[i],o=c.opp,P=PRESETS[o.pre],b={name:o.name,num:o.num,skin:o.skin,h:o.h,ws:P.ws,wt:P.wt,a:{},_keepPhys:true};applyPreset(b,o.pre);delete b._keepPhys;if(o.soft)for(const [k] of ATTRS)b.a[k]=Math.max(MINA,b.a[k]-o.soft);
 begin({mode:'story',size:1,court:c.court,chapter:i,seats:[meSeat(),{side:1,build:b,eq:{jersey:'j_white',shoes:'s_white',hair:'h_short',...o.cos},name:o.name,ai:true,diff:c.diff}]})}
function launchCouch(){const bs=S.builds.filter(ready),a=myBuild(),b=bs.find(x=>x!==a)||starterBuild('slash','Player 2');
 begin({mode:'local',size:1,court:(CI[S.eq.court]||CI.c_wood).d.c,firstOff:Math.random()<.5?0:1,seats:[{side:0,build:a,eq:{...S.eq},name:a.name,scheme:'p1',tag:'P1'},{side:1,build:b,eq:{...S.eq,jersey:'j_blue',shoes:'s_black',hair:'h_afro'},name:b.name,scheme:'p2',tag:'P2'}]});
 setHTML($('#acts'),`<span class="act">P1: <kbd>WASD</kbd> <kbd>L-Shift</kbd> sprint <kbd>F</kbd> shoot <kbd>G</kbd> move</span><span class="act">P2: <kbd>Arrows</kbd> <kbd>R-Shift</kbd> sprint <kbd>.</kbd> shoot <kbd>,</kbd> move</span>`)}

/* ---------- queue ---------- */
let mmNote='';
function queueUp(kind,size,party){if(!needBuild()||window.ADM&&ADM.gate())return;if(MM.on&&!party)return;if(typeof Peer==='undefined'||!window.RTCPeerConnection){toast('This browser does not support online play.');return}mmNote='';MM.start(kind,size,party);S.lastMode={kind,size};save();paintQueue()}
function paintQueue(){const on=MM.on&&!MM.party;bodyC.toggle('q',on&&(SCR==='home'||SCR==='gym'));if(page==='ranked'&&SCR==='home')paintRkGo();if(!MM.on)return;const t=MM.wait|0,ts=`${t/60|0}:${String(t%60).padStart(2,'0')}`,r=Net.match,n=r?r.pub.m.length:1,nm=(MM.kind==='r'?'Ranked ':'Quickplay ')+`${MM.size}v${MM.size}`;
 const sub=n>1?`${n} of ${MM.need} players here`:'Finding players…';
 setHTML($('#qTitle'),`${nm} <span class="mut">${ts}</span>`);setHTML($('#qSub'),esc(sub));setHTML($('#qDots'),Array.from({length:MM.need},(_,i)=>`<i class="${i<n?'on':''}"></i>`).join(''))}
setInterval(()=>{paintQueue();fillCheck()},250);setInterval(()=>gymHud(),120);
// 10 seconds without a full match: fill the open spots. Anyone real who already joined stays in the game.
const tag=()=>(pick(TAGA)+pick(TAGB)+(Math.random()<.6?(Math.random()*99|0):'')).slice(0,16);
// the kinds of players you run into at each position
const ROLE={g:[['sharp',75],['play',74],['play',73],['sharp',76],['slash',76],['lock',76],['bal',76]],w:[['slash',78],['lock',79],['bal',78],['sharp',78],['slash',80]],
 b:[['big',84],['big',83],[{w:{dunk:9,layup:8,reb:8,block:8,perD:5,three:4,mid:4,speed:5,handle:2,steal:2},ws:4,wt:240},83],[{w:{dunk:9,layup:9,reb:8,block:7,speed:4,handle:3,perD:4,mid:3,steal:2,three:1},ws:3,wt:245},82],[{w:{block:10,reb:10,dunk:8,layup:6,perD:5,mid:4,steal:2,speed:3,handle:1,three:1},ws:6,wt:255},85]]},ROLEH={g:[69,77],w:[77,81],b:[81,87]};
// h: height of the player this one is matched with, so nobody gives up a foot
function roleBuild(role,h){let b;for(let i=0;i<12;i++){const [pre,ph]=pick(ROLE[role]),P=typeof pre==='string'?PRESETS[pre]:pre,[lo,hi]=ROLEH[role];b={name:tag(),num:Math.random()*99|0,skin:Math.random()*SKINS.length|0,h:clamp(Math.round((h?(ph+h)/2:ph)+rnd(-1.4,1.4)),lo,hi),ws:clamp(P.ws+Math.round(rnd(-1,2)),-2,8),wt:P.wt,a:{},_keepPhys:true};applyPreset(b,pre);delete b._keepPhys;if(roleOf(b)===role)break}return b}
// A and B: the two teams as {build, f: the filled spot or undefined}. Every filled spot mirrors somebody across from it
function mirrorFill(A,B){const T=[A,B].map(t=>({real:t.filter(x=>!x.f).map(x=>({r:roleOf(x.build),h:x.build.h})),open:t.filter(x=>x.f).map(x=>x.f)})),set=(f,r,h)=>{const n=f.prof.name,b=roleBuild(r,h);b.name=n;f.prof.build=b;return b};
 // real players who already have their match across the court are done
 const left=[0,1].map(i=>{const o=T[1-i].real.map(x=>x.r);return T[i].real.filter(x=>{const k=o.indexOf(x.r);if(k<0)return true;o.splice(k,1);return false})});
 for(const i of [0,1])for(const x of left[i]){const f=T[1-i].open.shift();if(f)set(f,x.r,x.h)}
 // the rest of both teams: the same lineup on each side
 const n=A.length,have=A.map(x=>roleOf(x.f?x.f.prof.build:x.build)).slice(0,A.length-T[0].open.length);let want=n>2?['g','g','w','w','b']:['g','w','b'];for(const r of have){const k=want.indexOf(r);if(k>=0)want.splice(k,1)}want.sort(()=>Math.random()-.5);
 while(T[0].open.length||T[1].open.length){const r=want.shift()||pick(['g','w','b']),a=T[0].open.shift(),b=T[1].open.shift(),h=a?set(a,r).h:0;if(b)set(b,r,h)}}
function fillSeat(kind,size,rp){const b=roleBuild(pick(['g','w','b']));
 const r=Math.max(0,rp+Math.round(rnd(-50,50))),diff=kind==='r'?clamp(.27+tierOf(r)*.09+Math.min(.15,S.rk[size>1?2:1].streak*.025)+rnd(-.04,.04),.2,.93):clamp(S.cpu.skill+rnd(-.03,.05),.12,.92);return{pid:'f'+rid(10),prof:{name:b.name,build:b,eq:randomCos(tierOf(r)),r1:r,r2:r,lvl:1+tierOf(r)*3+(Math.random()*4|0)},diff}}
function fillCheck(){if(!MM.on||MM.wait<NETCFG.fill||G&&G.net)return;const r=Net.match,kind=MM.kind,size=MM.size;
 if(r&&r.host){if(r.pub.state!=='lobby'||r.closed)return;const busy=Object.values(r.resv).some(x=>x.n>0)&&MM.wait<NETCFG.fill+5;if(busy)return;const rp=Math.round(r.members.reduce((a,m)=>a+(size>1?m.prof.r2:m.prof.r1),0)/r.members.length);r.resv={};if(r.beacon){r.beacon.close();r.beacon=null}
  r.fill=Array.from({length:r.cap-r.members.length},()=>fillSeat(kind,size,rp));FLOW.lock(r);return}
 if(r&&MM.wait<NETCFG.fill+8)return;if(MM.party){if(MM.wait>25){MM.stop();toast('Could not reach the matchmaking service. Try again in a moment.')}return}
 // the matchmaking service can't be reached at all: play anyway
 MM.stop();paintQueue();playFill(kind,size)}
function playFill(kind,size){const rp=size>1?S.rk[2].rp:S.rk[1].rp,f=Array.from({length:size*2-1},()=>fillSeat(kind,size,rp)),st=(x,side)=>({side,build:x.prof.build,eq:x.prof.eq,name:x.prof.name,ai:true,diff:x.diff,cpu:true,rp:x.prof.r1,id:x.pid}),me=meSeat();mirrorFill([{build:me.build},...f.slice(0,size-1).map(x=>({f:x}))],f.slice(size-1).map(x=>({f:x})));if(kind==='r'){S.pend={size};save()}
 wipe(()=>{begin({mode:kind,size,court:'wood',firstOff:Math.random()<.5?0:1,seats:[me,...f.map((x,i)=>st(x,i<size-1?0:1))]});G.p.forEach((p,i)=>p.rp=G.seats[i].rp||rp);markCpu()})}
const cancelQ=()=>{MM.stop();paintQueue();renderHome()};
$('#qX').addEventListener('click',cancelQ);

/* ---------- lobby ---------- */
const EMO=['Good game','Nice shot','Run it back?','Ready up!','My bad',"Let's go!"];
$('#lbEmo').innerHTML=EMO.map((t,i)=>`<button class="btn sm" data-emo="${i}">${t}</button>`).join('');
$('#lbEmo').addEventListener('click',e=>{const b=e.target.closest('[data-emo]');if(b&&Net.room&&now()-(EMO.t||0)>.7){EMO.t=now();Net.room.emote(+b.dataset.emo)}});
async function mkLobby(){if(!needBuild()||window.ADM&&ADM.gate())return;const b=$('#mkLobby');if(b.disabled)return;b.disabled=true;b.textContent='Creating…';$('#joinE').textContent='';try{await Net.createLobby();MM.stop();enterLobby()}catch(e){$('#joinE').textContent=netMsg(e.code)}b.disabled=false;b.textContent='Create lobby'}
$('#mkLobby').addEventListener('click',mkLobby);
async function joinCode(c){if(!hasBuild()){pendCode=c;needBuild();return}if(window.ADM&&ADM.gate())return;const b=$('#joinB'),er=$('#joinE');if(b.disabled)return;b.disabled=true;b.textContent='Joining…';er.textContent='';try{await Net.joinLobby(c);MM.stop();$('#joinC').value='';enterLobby()}catch(e){er.textContent=netMsg(e.code)}b.disabled=false;b.textContent='Join'}
$('#joinF').addEventListener('submit',e=>{e.preventDefault();document.activeElement.blur();joinCode($('#joinC').value)});
function enterLobby(){if(dr)closeDr();if(!G||G.mode!=='gym')wipe(()=>{startGym();show('lobby');renderLobby()});else{show('lobby');renderLobby()}SFX.go()}
function lobbyExtras(){if(!G||G.mode!=='gym')return;const r=Net.room;if(!r){G.extras=null;return}const old=G.extras||[],n=[0,0,0];
 G.extras=r.pub.m.filter(m=>m.pid!==r.you).map(m=>{const t=m.team,k=n[t<0?2:t]++,tx=t===0?9+(k%3)*5:t===1?41-(k%3)*5:15+k*4,ty=t<0?41:33-k*6,o=old.find(x=>x.pid===m.pid),b=m.prof.build;return{x:o?o.x:t===0?-1:51,y:o?o.y:ty,anim:0,spd:0,fx:t===1?-1:1,say:o&&o.say,sayT:o&&o.sayT,pid:m.pid,tx,ty,hFt:b.h/12,cos:cosFrom(m.prof.eq),skin:SKINS[b.skin],num:b.num,name:m.prof.name,ready:false,ring:t<0?'#9aa3ad':TEAMC[t]}})}
function moveExtras(dt){if(!G||!G.extras)return;for(const x of G.extras){const dx=x.tx-x.x,dy=x.ty-x.y,d=Math.hypot(dx,dy);if(d>.2){const s=Math.min(d,14*dt);x.x+=dx/d*s;x.y+=dy/d*s;x.spd=12;x.anim+=dt*12;if(Math.abs(dx)>.3)x.fx=Math.sign(dx)}else{x.spd=0;x.fx=x.tx<HX?1:-1}}}
const face=(c,prof)=>{const k=prof.name+JSON.stringify(prof.eq)+prof.build.skin;if(c._k===k)return;c._k=k;const d=2,w=60;c.width=c.height=w*d;const x=c.getContext('2d');x.setTransform(d,0,0,d,0,0);x.fillStyle='#232836';x.fillRect(0,0,w,w);const hFt=6.5,hh=215;drawPlayer(x,w/2,38+.89*hh,hh/(hFt*KZ),{hFt,cos:cosFrom(prof.eq),skin:SKINS[prof.build.skin],num:prof.build.num,z:0,fx:1,anim:0,spd:0,state:'run',arms:'idle',noShadow:true})};
function renderLobby(){const r=Net.room;if(!r||SCR!=='lobby')return;const P=r.pub,lead=r.host,T=[0,1].map(t=>P.m.filter(m=>m.team===t)),bench=P.m.filter(m=>m.team<0),name=m=>esc(m.prof.name);$('#lbCode').textContent=P.code;
 const row=(m,t)=>{const st=!m.ok?['bad','Reconnecting…']:m.pid===P.host?['ok','Lobby leader']:m.ready?['ok','Ready']:['no','Not ready'],full=T[1-t].length>=P.size;
  return`<div class="pl"><canvas data-face="${esc(m.pid)}"></canvas><b>${name(m)}${m.pid===r.you?' (you)':''}</b><small><span class="st ${st[0]}">${st[1]}</span>${m.pid!==P.host&&m.ping?`, ${m.ping} ms`:''}<br>Level ${m.prof.lvl}, ${esc(archetype(m.prof.build.a))}</small>${lead?`<div class="ac"><button class="btn sm" data-mv="${t?0:1}" data-pid="${esc(m.pid)}">${full?'Swap to':'Move to'} Team ${t?1:2}</button>${m.pid!==r.you?`<button class="btn sm" data-kick="${esc(m.pid)}">Kick</button>`:''}</div>`:''}</div>`};
 let ch=false;for(const t of [0,1])ch=setHTML($('#lbT'+t),T[t].map(m=>row(m,t)).join('')+Array.from({length:P.size-T[t].length},()=>`<div class="empty">Open spot<br>Share the code to fill it</div>`).join(''))||ch;
 setHTML($('#lbBench'),bench.map(m=>`<div class="bn"><b>${name(m)}${m.pid===r.you?' (you)':''}</b> watching${lead?` <button class="btn sm" data-mv="0" data-pid="${esc(m.pid)}">Team 1</button><button class="btn sm" data-mv="1" data-pid="${esc(m.pid)}">Team 2</button>${m.pid!==r.you?`<button class="btn sm" data-kick="${esc(m.pid)}">Kick</button>`:''}`:''}</div>`).join(''));
 $$('[data-face]').forEach(c=>{const m=P.m.find(x=>x.pid===c.dataset.face);if(m)face(c,m.prof)});
 setHTML($('#lbSize'),lead?[1,2,5].map(n=>`<button class="btn ${P.size===n?'on':''}" data-size="${n}">${n}v${n}</button>`).join(''):`<span class="btn on">${P.size}v${P.size}</span>`);
 const seated=T[0].length+T[1].length,need=P.size*2,empty=need-seated,nr=P.m.filter(m=>m.team>=0&&m.pid!==P.host&&!m.ready),go=$('#lbGo'),mm=P.mm;let note='',dis=false,lab='Start match';
 if(mm)note=`Searching for a ${mm.kind==='r'?'ranked':'quickplay'} ${P.mm.size||2}v${P.mm.size||2} as a team…`;
 else if(lead){if(P.m.length<2){note='Waiting for friends. Send them the code.';dis=true}else if(!T[0].length||!T[1].length&&P.size===1){note='Put a player on each team.';dis=true}else if(nr.length){note=`Waiting for ${nr.map(m=>m.prof.name).join(' and ')} to ready up.`;dis=true}else if(empty){if(P.size>1){lab='Start now';note='Open spots get filled.'}else dis=true}else note='Everyone is ready.'}
 else{const me=r.me;lab=me&&me.ready?'Not ready':'Ready up';note=me&&me.team<0?'You are watching this one.':me&&me.ready?'Waiting for the leader to start.':'Ready up when you are set.';dis=!me||me.team<0}
 $('#lbNote').textContent=note;go.textContent=lab;go.disabled=dis;go.style.display=mm?'none':'';
 const all=lead&&P.m.length>1&&P.m.every(m=>m.ready&&m.ok),duo=all&&P.m.length===2,sq=all&&P.m.length<=5;setHTML($('#lbMM'),mm?(lead?'<button class="btn" data-mm="x">Stop search</button>':''):(duo?'<button class="btn" data-mm="q">Quickplay 2v2 as a team</button><button class="btn" data-mm="r">Ranked 2v2 as a team</button>':'')+(sq?'<button class="btn" data-mm="f">Quickplay 5v5 as a team</button>':''));
 lobbyExtras()}
$('#lobby').addEventListener('click',e=>{const r=Net.room,b=e.target.closest('button');if(!r||!b)return;const d=b.dataset;
 if(b.id==='lbCopy')copy(r.pub.code,'Code copied');else if(b.id==='lbLink')copy(location.href.split(/[?#]/)[0]+'?lobby='+r.pub.code,'Invite link copied');
 else if(b.id==='lbLeave'){if(MM.on)MM.stop();r.close();show('home');lobbyExtras()}
 else if(b.id==='lbGo'){if(r.host)hostStart(r);else r.ready(!r.me.ready)}
 else if(r.host&&!r.pub.mm){if(d.size)r.setSize(+d.size);else if(d.mv)r.setTeam(d.pid,+d.mv);else if(d.kick)r.kick(d.kick)}
 if(r.host&&d.mm){if(d.mm==='x')MM.stop();else queueUp(d.mm==='f'?'q':d.mm,d.mm==='f'?5:2,r);renderLobby()}});
function copy(t,ok){const alt=()=>{const a=document.createElement('textarea');a.value=t;document.body.append(a);a.select();let y=false;try{y=document.execCommand('copy')}catch(e){}a.remove();toast(y?ok:t,y?2000:8000)};navigator.clipboard?navigator.clipboard.writeText(t).then(()=>toast(ok,2000),alt):alt()}

/* ---------- online match flow ---------- */
function hostStart(r){const T=[0,1].map(t=>r.members.filter(m=>m.team===t)),seats=[];
 for(const t of [0,1]){T[t].slice(0,r.pub.size).forEach(m=>seats.push({side:t,pid:m.pid,prof:m.prof}));const F=r.fill.filter(f=>f.team===t);F.forEach(f=>seats.push({side:t,cpu:true,pid:f.pid,prof:f.prof}));for(let i=T[t].length+F.length;i<r.pub.size;i++){const c=cpuSeat(t,.55);seats.push({side:t,cpu:true,prof:{name:c.name,build:c.build,eq:c.eq,r1:0,r2:0}})}}
 const cfg={mode:r.pub.mode,size:r.pub.size,court:r.pub.court,firstOff:Math.random()<.5?0:1,seats};r.pub.state='game';if(r.beacon&&r.pub.kind==='match'){r.beacon.close();r.beacon=null}r.sync(true);r.cast({t:'start',cfg});launchNet(r,cfg)}
function launchNet(r,c){const size=c.size===5?5:c.size===2?2:1,seats=(Array.isArray(c.seats)?c.seats:[]).slice(0,size*2).map(s=>({side:s.side===1?1:0,pid:String(s.pid||''),cpu:!!s.cpu,prof:cleanProf(s.prof)}));if(seats.length!==size*2)return;const you=r.you,me=seats.findIndex(s=>s.pid===you&&!s.cpu),mode=['p','q','r'].includes(c.mode)?c.mode:'p';
 MM.done();$('#found').classList.remove('on');r.lostAt=0;if(mode==='r'&&me>=0){S.pend={size};save()}
 const go=()=>{if(r.closed)return;NG.reset();begin({mode,size,net:r.host?'host':'client',room:r,me,firstOff:c.firstOff===1?1:0,court:(has(CI,String(c.court))&&CI[c.court].cat==='court'?CI[c.court]:CI.c_wood).d.c,
   seats:seats.map(s=>{const m=r.host&&!s.cpu&&s.pid!==you?r.members.find(x=>x.pid===s.pid):null;if(m)m.inp=null;return{side:s.side,build:s.prof.build,eq:s.prof.eq,name:s.prof.name,id:s.pid,cpu:s.cpu,ai:r.host&&(s.cpu||(s.pid!==you&&!m)),diff:(r.fill&&r.fill.find(f=>f.pid===s.pid)||{diff:.55}).diff,scheme:'solo',netp:m,rp:size>1?s.prof.r2:s.prof.r1}})});
  G.p.forEach((p,i)=>{p.cpu=G.seats[i].cpu;p.human=!p.cpu;p.rp=G.seats[i].rp});G.left=[];G.hostT=0;hudInit();
  if(r.host)for(const m of r.members)if(!m.ok)FLOW.onLost(r,m)};
 r.launching=true;wipe(()=>{r.launching=false;go()})}
const slim=s=>({...s,shots:s.shots.slice(-70).map(h=>({x:r2(h.x),y:r2(h.y),m:h.m?1:0,t:h.t}))});
function hostFinish(why,pid){if(!G||G.net!=='host'||G.sent)return;G.sent=true;const r=G.room,q=G.p.find(p=>p.id===pid);if(why==='quit'&&pid===r.you)G.left.push(pid);const res={why,nc:!q&&G.winner!==0&&G.winner!==1,pid:pid||'',quitSide:q?q.side:-1,winner:q?1-q.side:G.winner,score:G.score.slice(),left:G.left.slice(),stats:G.p.map(p=>slim(p.stats))};G.phase='done';G.winner=res.winner;
 r.cast({t:'end',res});FLOW.finish(r,res);
 if(r.pub.kind==='lobby'){r.pub.state='lobby';r.members.forEach(m=>{m.ready=m.pid===r.you});r.members.filter(m=>!m.ok).forEach(m=>r.remove(m));r.sync()}else setTimeout(()=>r.close(),1500)}
let foundT=null;
const FLOW={
 mmNote(t){mmNote=t},
 onRoom(r){if(r===Net.room){if(SCR==='lobby')renderLobby();else if(G&&G.mode==='gym')lobbyExtras()}if(r===Net.match){paintQueue();if(r.pub.state==='found')this.found(r)}},
 onJoin(r,m){SFX.go();if(r===Net.room)toast(m.prof.name+' joined');if(r===Net.match&&r.pub.state==='lobby'&&r.members.length===r.cap&&!Object.keys(r.resv).length)this.lock(r)},
 // match is full: lock teams, count down, tip off
 lock(r){makeTeams(r);if(r.fill.length){const t=[0,1].map(k=>[...r.members.filter(m=>m.team===k).map(m=>({build:m.prof.build})),...r.fill.filter(f=>f.team===k).map(f=>({f}))]);mirrorFill(t[0],t[1])}r.pub.state='found';let n=4;const tick=()=>{if(r.closed||r.pub.state!=='found')return;if(r.members.length+r.fill.length<r.cap){if(MM.on&&MM.wait>=NETCFG.fill){r.fill=[];r.pub.state='lobby';r.sync();fillCheck();return}r.pub.state='lobby';r.sync();return}if(n<=0){hostStart(r);return}r.pub.count=n--;r.sync();setTimeout(tick,1000)};tick()},
 found(r){const P=r.pub,o=$('#found');if(P.count===4||!o.classList.contains('on')){SFX.green();if(dr)closeDr()}$('#fT').textContent='Match found';const c=(m)=>{const rp=P.size>1?m.prof.r2:m.prof.r1,t=TIERS[tierOf(rp)];return`<div class="vp ${m.team?'r':''}"><canvas data-fc="${esc(m.pid)}"></canvas><div style="flex:1"><b>${esc(m.prof.name)}</b><small>Level ${m.prof.lvl}, ${esc(archetype(m.prof.build.a))}${P.mode==='r'?`<br><span style="color:${t[2]}">${rankName(rp)}</span>`:''}</small></div>${P.mode==='r'?crest(rp):''}</div>`};
  if(setHTML($('#fA'),P.m.filter(m=>m.team===0).map(c).join(''))|setHTML($('#fB'),P.m.filter(m=>m.team===1).map(c).join('')))$$('[data-fc]').forEach(v=>{const m=P.m.find(x=>x.pid===v.dataset.fc);if(m)face(v,m.prof)});
  $('#fC').textContent=`Tip-off in ${P.count}`;SFX.tick();if(!P.m.length)return;o.classList.add('on');clearTimeout(foundT);foundT=setTimeout(()=>{if(!(G&&G.net)){o.classList.remove('on');}},2600)},
 onStart(r,cfg){if(cfg&&typeof cfg==='object')launchNet(r,cfg)},
 onLost(r,m){if(!G||G.room!==r||G.net!=='host'||G.sent)return;const p=G.p.find(x=>x.id===m.pid);if(!p)return;popScr(m.prof.name+' LOST CONNECTION','#ff9b55');if(G.size===1)G.wait={pid:m.pid,name:m.prof.name,t:NETCFG.grace+3};else{p.netp=null;p.ai=mkAI(.5)}},
 onBack(r,m){if(m===null){if(SCR==='lobby')renderLobby();return}m.inp=null;if(G&&G.room===r&&G.net==='host'){const p=G.p.find(x=>x.id===m.pid);if(G.wait&&G.wait.pid===m.pid)G.wait=null;if(p&&!G.left.includes(m.pid)){p.ai=null;p.netp=m;p.seen=null;popScr(m.prof.name+' IS BACK','#3ee07a')}}},
 onQuit(r,m){if(!G||G.room!==r||G.net!=='host'||G.sent)return;const p=G.p.find(x=>x.id===m.pid);if(!p)return;G.left.push(m.pid);if(G.size===1)hostFinish('quit',m.pid);else{p.netp=null;p.ai=mkAI(.5);p.cpu=true;popScr(m.prof.name+' LEFT','#ff9b55');if(!G.p.some(x=>x.side===p.side&&!x.cpu))hostFinish('quit',m.pid)}},
 onLeft(r,m,why){if(r===Net.room){if(!why&&!(G&&G.net))toast(m.prof.name+' left');if(MM.party===r){MM.stop();toast('Search stopped: '+m.prof.name+' left')}}if(r===Net.match&&r.pub.state==='found'){r.pub.state='lobby';$('#found').classList.remove('on');toast('A player dropped. Back to searching.')}},
 forfeit(pid){if(G&&G.net==='host'){G.left.push(pid);hostFinish('lost',pid)}},
 onDrop(r){if(SCR==='lobby')$('#lbNote').textContent='Connection lost. Reconnecting…'},
 onEmote(r,pid,k){if(r!==Net.room)return;const t=EMO[k];if(!t)return;if(S.emo===false&&pid!==r.you)return;const x=G&&G.extras&&G.extras.find(e=>e.pid===pid);if(x){x.say=t;x.sayT=performance.now()+2600}else if(pid===r.you&&G.mode==='gym')popAt(G.p[0],t,'#f6efe4',24);SFX.tick()},
 onEnd(r,res){if(!G||G.room!==r||G.ended||!res||!Array.isArray(res.stats)||res.stats.length!==G.p.length)return;const z=mkPlayer(0,blankBuild(0),{},'x').stats;G.p.forEach((p,i)=>{const s=res.stats[i]||{};for(const k in z)if(k!=='shots')p.stats[k]=num(s[k],0,999,0);p.stats.shots=(Array.isArray(s.shots)?s.shots:[]).slice(0,70).map(h=>({x:num(h.x,0,50,25),y:num(h.y,0,47,20),m:!!h.m,t:h.t}))});
  G.score=[num(res.score&&res.score[0],0,99,0),num(res.score&&res.score[1],0,99,0)];this.finish(r,{...res,winner:res.winner===1?1:0,left:Array.isArray(res.left)?res.left.map(String):[]});if(r.pub.kind==='match')setTimeout(()=>r.close(),400)},
 finish(r,res){if(G.ended)return;if(res.why==='quit'&&res.pid===r.you)res={...res,why:'selfquit'};G.ended=true;G.phase='done';G.winner=res.winner;const delay=res.why?300:1500;const g=G;setTimeout(()=>{if(G===g)endScreen(res)},delay)},
 matchOver(){if(G.net==='host')hostFinish('');else if(!G.net)endScreen({winner:G.winner,why:''})},
 onRoomEnd(r,why){if(G&&G.room===r&&!G.ended){ // host vanished mid-match
   const me=viewer(),hp=G.p.find(p=>p.id===r.hostId),res={why:'host',winner:me?me.side:0,quitSide:hp?hp.side:-1,left:[r.hostId]};if(why==='offline')Object.assign(res,{why:'self',winner:me?1-me.side:0});else if(why==='lost'||(me&&hp&&hp.side===me.side&&G.size>1))res.nc=true;else if(hp)res.winner=1-hp.side;this.finish(r,res);return}
  if(why==='moved')return;
  if(r.pub.kind==='match'){if(MM.on&&!MM.party){$('#found').classList.remove('on');MM.again()}else $('#found').classList.remove('on');return}
  if(Net.match&&Net.match.pub.state!=='game')Net.match.close();if(SCR==='lobby'){show('home');lobbyExtras()}toast(why==='hostgone'?NETMSG.closed:netMsg(why),4500)}
};

/* ---------- results ---------- */
function endScreen(res){const g=G,mode=g.mode,online=!!g.net||mode==='q'||mode==='r',size=g.size,me=viewer(),op=me&&g.p.filter(p=>p.side!==me.side),won=me&&res.winner===me.side&&!res.nc,rew=[];G.ended=true;G.hl=null;bodyC.add('ended');$('#pause').classList.remove('on');$('#intro').classList.remove('on');
 const selfQuit=res.why==='selfquit'||res.why==='self';let c=0,xp=0,after=null,why='',rank='',rkUp=false,prog='';
 if(mode==='local'||!me){}else{const s=me.stats,pay=!selfQuit&&!(res.nc&&!s.pts);if(pay){c=120+(won?220:0)+s.pts*4+s.greens*10+s.ast*10;xp=90+(won?110:0)+s.pts*3+s.ast*6;if(online){c=Math.round(c*1.3);xp=Math.round(xp*1.3)}}
  S.st.g++;if(won)S.st.w++;S.st.pts+=s.pts;S.st.greens+=s.greens;S.st.ankles+=s.ank;S.st.ast+=s.ast;
  if(mode==='q'&&!selfQuit&&op.every(p=>p.cpu)){const m=Math.abs(g.score[0]-g.score[1]);S.cpu[won?'w':'l']++;S.cpu.skill=clamp(S.cpu.skill+(won?(m>9?.07:m>4?.045:.025):(m>9?-.07:m>4?-.045:-.02)),.12,.92)}
  if(mode==='q'&&!res.nc)S.qk[size][won?'w':'l']++;
  if(mode==='r'){const R=S.rk[size],mateLeft=size===2&&!won&&!selfQuit&&g.p.some(p=>p!==me&&p.side===me.side&&(res.left||[]).includes(p.id));S.pend=null;
   if(res.nc)why='No contest. Your rating is unchanged.';else if(mateLeft){R.l++;why='Your teammate left, so this loss costs no RP.'}
   else{const avg=op.reduce((a,p)=>a+(p.rp||0),0)/op.length,gap=avg-R.rp,before=tierOf(R.rp);let d;if(won){R.streak++;R.w++;d=Math.round(22+Math.min(R.streak-1,5)*3+clamp(gap/40,-8,12))}else{R.streak=0;R.l++;d=-Math.round(15-clamp(gap/50,-6,9)+(selfQuit?8:0));if(!selfQuit&&window.ADM&&ADM.shield()){d=0;why='Event on: this loss costs no RP.'}}
    const old=R.rp;R.rp=Math.max(0,R.rp+d);R.best=Math.max(R.best,R.rp);const t=tierOf(R.rp),T=TIERS[t],N=TIERS[t+1];rew.push([`${R.rp-old>=0?'+':''}${R.rp-old} RP`,won]);const dv=tierOf(old)*3+divOf(old),dn=t*3+divOf(R.rp);rkUp=R.rp>old&&dn>dv;if(t>before)rew.push([`Promoted to ${T[0]}!`,true]);else if(rkUp)rew.push([`Up to ${rankName(R.rp)}`,true]);if(t<before)rew.push([`Down to ${T[0]}`,false]);if(R.streak>1)rew.push([`${R.streak} wins in a row`,true]);
    rank=`<div class="rkrow">${crest(R.rp)}<div><div class="row"><span>${size}v${size}: <span style="color:${T[2]}">${rankName(R.rp)}</span></span><span>${R.rp} RP${N?`, ${N[1]-R.rp} to ${N[0]}`:''}</span></div><div class="bar"><i style="width:${N?(R.rp-T[1])/(N[1]-T[1])*100:100}%"></i></div></div></div>`}}
  if(mode==='story'&&!selfQuit){const ch=g.chapter,C=STORY[ch];if(won){if(S.story.done<=ch){S.story.done=ch+1;c+=C.coins;rew.push([`Chapter clear +${C.coins}`,true])}const [k,n,t]=C.bonus,ok=k==='threes'?s.tpm>=n:k==='steals'?s.stl>=n:k==='oppMax'?g.score[1]<=n:k==='greens'?s.greens>=n:k==='ankles'?s.ank>=n:k==='dunks'?s.dunks>=n:false;
    if(ok&&!S.story.bonus[ch]){S.story.bonus[ch]=1;c+=300;rew.push(['Bonus +300',true])}else if(!ok)rew.push(['Bonus missed: '+t,false]);after=[[CE,C.win]]}}
  if(pay)dailyProgress(s,won,online).forEach(t=>rew.push([t,true]));{const mx=window.ADM?ADM.mult('c'):1;c*=mx;S.coins+=c;if(c)rew.unshift([`+${c} coins${mx>1?` (x${mx} event)`:''}`,true])}if(xp){S.xp+=xp;rew.push([`+${xp} XP`,true]);while(S.xp>=xpNeed()){S.xp-=xpNeed();S.lvl++;S.coins+=400;const bx=S.lvl%5===0;if(bx)S.boxes++;rew.push([`Level ${S.lvl}! +400 coins${bx?' and a Mystery Box':''}`,true])}}
  lbLater(3500);if(pay){const a=passTier();progMatch(s,won,g,xp).forEach(x=>rew.push([x,true]));const b=passTier();if(b>a)rew.push([`Season pass tier ${b}`,true]);prog=`<div>Level ${S.lvl}<div class="bar"><i style="width:${S.xp/xpNeed()*100}%"></i></div></div><div>Season pass tier ${b}<div class="bar"><i style="width:${b>=PTIERS?100:S.pass.xp%PCOST/PCOST*100}%"></i></div></div>`}
  COS.forEach(x=>{if(x[6]&&!S.owned[x[1]]&&reqMet(x[6])){S.owned[x[1]]=1;rew.push(['Unlocked: '+x[2],true])}});save()}
 const gone=g.p.find(p=>p.id===res.pid);if(!why)why=res.why==='quit'?`${gone?gone.name:'A player'} left the match.`:res.why==='lost'?`${gone?gone.name:'A player'} lost connection and did not return.`:res.why==='host'?(res.nc?'The match lost its connection. No result recorded.':'The other side left the match.'):res.why==='self'?'Your connection dropped.':res.why==='selfquit'?'You left the match.':'';
 $('#rMode').textContent=modeName(g);const tt=$('#rTitle');tt.textContent=res.nc?'No contest':mode==='local'||!me?(mode==='local'?teamP(res.winner)[0].tag:'Team '+(res.winner+1))+' wins':won?'Victory':'Defeat';tt.style.color=won||!me||mode==='local'?'var(--acc2)':res.nc?'var(--ink)':'var(--bad)';$('#rScore').textContent=g.score.join(' – ');$('#rWhy').textContent=why;$('#rRank').innerHTML=rank;$('#rRank').classList.toggle('up',rkUp);$('#rProg').innerHTML=prog;
 $('#rStats').innerHTML=g.p.map(p=>{const s=p.stats;return`<tr class="s${p.side}"><td>${esc(p.name)}</td><td>${s.pts}</td><td>${s.fgm}/${s.fga}</td><td>${s.tpm}/${s.tpa}</td><td>${s.greens}</td><td>${s.ast}</td><td>${s.reb}</td><td>${s.stl}</td><td>${s.blk}</td><td>${s.ank}</td></tr>`}).join('');drawChart(g);
 $('#rRew').innerHTML=rew.map(([t,k],i)=>`<span class="${k?'g':''}" style="animation-delay:${.1+i*.09}s">${esc(t)}</span>`).join('');
 const lob=Net.room&&!Net.room.closed;$('#rAgain').textContent=lob?'Back to lobby':mode==='q'||mode==='r'?'Find another match':mode==='story'?(won&&g.chapter<6?'Next chapter':'Play it again'):mode==='p'?'Home':'Rematch';$('#rMenu').style.display=mode==='p'&&!lob?'none':'';$('#rMenu').textContent=lob?'Leave lobby':'Home';G.res={won,mode,size};
 const open=()=>{$('#results').classList.add('on');$('#rAgain').focus({preventScroll:true})};clearTimeout(endScreen.h);if(lob)endScreen.h=setTimeout(()=>{if($('#results').classList.contains('on'))$('#rAgain').click()},25000);
 if(won&&me)SFX.cheer(.2);if(after)showDialog(after,open);else open()}
$('#rAgain').addEventListener('click',()=>{const R=G.res||{mode:'p',size:1},ch=G.chapter;$('#results').classList.remove('on');clearTimeout(endScreen.h);
 if(Net.room&&!Net.room.closed){wipe(()=>{startGym();show('lobby');renderLobby()})}
 else if(R.mode==='q'||R.mode==='r')wipe(()=>{startGym();if(R.mode==='r')rkSize=R.size;show('home');go(R.mode==='r'?'ranked':'quick');queueUp(R.mode,R.size)});else if(R.mode==='p')goHome();else if(R.mode==='story')playStory(R.won&&ch<6?ch+1:ch);else if(R.mode==='local')wipe(launchCouch);else goHome()});
$('#rMenu').addEventListener('click',()=>{$('#results').classList.remove('on');clearTimeout(endScreen.h);if(Net.room){if(MM.on)MM.stop();Net.room.close()}else if(G.res&&G.res.mode==='r'){rkSize=G.res.size;go('ranked')}goHome()});

/* ---------- match menu ---------- */
function setPause(on){if(!G||SCR!=='game'||G.ended||G.mode==='tut'||G.phase==='over'||G.phase==='done')return;const net=!!G.net;if(!net)G.paused=on;INLOCK=on;$('#pause').classList.toggle('on',on);if(!on)return;
 $('#pTitle').textContent=net?'Match menu':'Paused';$('#pauseNote').textContent=net?'Online matches keep running while this is open.'+(G.mode==='r'?' Leaving a ranked match counts as a loss.':''):'';$('#pSfx').textContent='Sound: '+(S.sfx?'on':'off');const lob=Net.room&&G.room===Net.room;$('#pQuit').textContent=!net?'Quit match':lob?(G.room.host?'End match for everyone':'Leave match and lobby'):'Leave match';
 $('#pKeys').innerHTML=G.mode==='local'?'':`<span>${kb('go')}</span><span>Move</span><span>${kb('sh')}</span><span>Shoot, finish, contest</span><span>${kb('mv')}</span><span>Dribble move, steal</span>${G.size>1?`<span>${kb('ps')}</span><span>Pass, call for the ball</span>`:''}<span>${kb('sp')}</span><span>Sprint</span>`;$('#pResume').focus()}
$('#pbtn').addEventListener('click',()=>setPause(true));$('#pResume').addEventListener('click',()=>setPause(false));
$('#pSfx').addEventListener('click',()=>{S.sfx=!S.sfx;save();$('#pSfx').textContent='Sound: '+(S.sfx?'on':'off')});
$('#pQuit').addEventListener('click',()=>{if(G.replay){applyG(G.replay.live);G.replay=null}setPause(false);$('#pause').classList.remove('on');INLOCK=false;if(!G.net){goHome();return}
 const r=G.room,me=viewer();if(r.host)hostFinish('quit',me?r.you:'');
 else{G.ended=true;G.phase='done';r.close();if(me)endScreen({why:'selfquit',winner:1-me.side,left:[]});else goHome()}});
function drawChart(g){const c=$('#rChart'),x=c.getContext('2d'),S2=10;x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,500,360);x.fillStyle='#c98a4b';x.fillRect(0,0,500,360);
 x.setTransform(S2,0,0,S2,0,0);x.fillStyle='#a0381f';x.fillRect(17,0,16,19);x.strokeStyle='rgba(255,255,255,.85)';x.lineWidth=.22;x.strokeRect(0,0,50,47);x.strokeRect(17,0,16,19);
 x.beginPath();x.arc(25,19,6,0,Math.PI*2);x.stroke();const a0=Math.acos(22/23.75);x.beginPath();x.moveTo(47,0);x.lineTo(47,5.25+23.75*Math.sin(a0));x.arc(25,5.25,23.75,a0,Math.PI-a0);x.lineTo(3,0);x.stroke();
 x.strokeStyle='#ff5a1f';x.lineWidth=.25;x.beginPath();x.arc(25,5.25,.75,0,7);x.stroke();
 const cols=g.p.map(p=>p.ring),leg=[];
 g.p.forEach((p,i)=>{if(p.parked)return;let m=0,a=0;for(const sh of p.stats.shots){a++;if(sh.m)m++;x.lineWidth=.32;if(sh.m){x.fillStyle=cols[i];x.beginPath();x.arc(sh.x,Math.min(sh.y,35.5),.75,0,7);x.fill();x.strokeStyle='rgba(0,0,0,.5)';x.stroke()}else{x.strokeStyle=cols[i];const X=sh.x,Y=Math.min(sh.y,35.5);x.beginPath();x.moveTo(X-.6,Y-.6);x.lineTo(X+.6,Y+.6);x.moveTo(X+.6,Y-.6);x.lineTo(X-.6,Y+.6);x.stroke()}}
  leg.push(`<span><i style="background:${cols[i]}"></i>${esc(p.name)} ${m}/${a}</span>`)});
 x.setTransform(1,0,0,1,0,0);$('#rLegend').innerHTML=leg.join('')+'<span>● made · ✕ missed</span>'}

/* ---------- input ---------- */
const GAMEKEYS=new Set(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Slash','Period','Comma','Quote','Tab']);
const ovlOn=()=>!!$('.ovl.on');
addEventListener('keydown',e=>{
 if(bindWait){e.preventDefault();if(e.code!=='Escape'){const k=e.code,bad=['KeyW','KeyA','KeyS','KeyD','Space','KeyE','Enter','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];if(bad.includes(k)){toast(keyName(k)+' is already used.');return}const o=Object.keys(S.keys).find(x=>S.keys[x]===k);if(o)S.keys[o]=S.keys[bindWait];S.keys[bindWait]=k;save()}bindWait=null;renderSettings();renderHome();return}
 const tag=e.target.tagName;if(tag==='INPUT'||tag==='SELECT'||tag==='TEXTAREA'){if(e.code==='Escape')e.target.blur();return}
 if($('#dialog').classList.contains('on')){if((e.code==='Space'||e.code==='Enter')){e.preventDefault();if(!e.repeat)nextLine()}return}
 if(e.code==='Escape'||(e.code==='KeyP'&&SCR==='game')){if($('#reveal').classList.contains('on'))$('#reveal').classList.remove('on');else if(dr)closeDr();else if(SCR==='gym')$('#gyX').click();else if(SCR==='home'&&page!=='main')go('main');else if(SCR==='game'&&(!ovlOn()||$('#pause').classList.contains('on')))setPause(!$('#pause').classList.contains('on'));e.preventDefault();return}
 if(ovlOn()||dr||SCR==='home')return;
 if(G&&G.replay&&!e.repeat){G.replay.skip=true;e.preventDefault();return}
 if(G&&G.intro>0&&!G.net&&!e.repeat&&SCR==='game'&&G.intro<G.introMax-.4){G.intro=.01;e.preventDefault();return}
 const a=document.activeElement;if(a&&a.tagName==='BUTTON'&&a.matches(':focus-visible')&&(e.code==='Space'||e.code==='Enter')&&SCR!=='game')return;if(e.code==='Tab'&&SCR!=='game')return;
 if(e.ctrlKey||e.metaKey||e.altKey)return;if(GAMEKEYS.has(e.code))e.preventDefault();if(a&&a.tagName==='BUTTON')a.blur();keys[e.code]=true;if(lastDev!=='kb'||bodyC.contains('touch')){lastDev='kb';if(bodyC.contains('touch')){bodyC.remove('touch');layout();gymAuto()}}au()});
// a tap shorter than a frame still counts: hold it down for a moment
const downAt={};addEventListener('keydown',e=>{if(!e.repeat){downAt[e.code]=performance.now();if(keys[e.code])again(e.code)}},true);
// a second tap before the first one was let go counts as its own press
function again(c){for(const p of G?G.p:[]){const s=SCHEMES[p.scheme],I=p.inp;if(!s||p.ai)continue;if(s.mv.includes(c))I.pmv=false;if(s.sh.includes(c)&&p.state!=='shoot')I.psh=false;if(s.ps.includes(c))I.pps=false}}
addEventListener('keyup',e=>{const c=e.code,t=downAt[c],w=45-(performance.now()-t);if(w>0)setTimeout(()=>{if(downAt[c]===t)keys[c]=false},w);else keys[c]=false});
$('#cv').addEventListener('pointerdown',skip);$('#touch').addEventListener('pointerdown',skip);
function skip(){if(!G)return;if(G.replay)G.replay.skip=true;else if(G.intro>0&&!G.net&&G.intro<G.introMax-.4)G.intro=.01}
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;TOUCH.sh=TOUCH.mv=TOUCH.sp=TOUCH.ps=false;TOUCH.mx=TOUCH.my=0;if(SCR==='game'&&G&&!G.paused&&!G.net)setPause(true)});
{const st=$('#stick'),kn=$('#knob');let pid=null;
 const setT=e=>{const r=st.getBoundingClientRect(),R=r.width/2;let dx=e.clientX-r.left-R,dy=e.clientY-r.top-R;const d=Math.hypot(dx,dy);if(d>R){dx*=R/d;dy*=R/d}kn.style.transform=`translate(${dx}px,${dy}px)`;const m=d<10?0:Math.min(1,d/(R*.8)),l=Math.hypot(dx,dy)||1;TOUCH.mx=dx/l*m;TOUCH.my=dy/l*m;TOUCH.stickSp=d>R*.95;st.classList.toggle('sprint',TOUCH.stickSp)};
 const end=()=>{pid=null;TOUCH.mx=TOUCH.my=0;TOUCH.stickSp=false;kn.style.transform='';st.classList.remove('sprint')};
 st.addEventListener('pointerdown',e=>{e.preventDefault();pid=e.pointerId;try{st.setPointerCapture(pid)}catch(_){}au();setT(e)});st.addEventListener('pointermove',e=>{if(e.pointerId===pid)setT(e)});st.addEventListener('pointerup',end);st.addEventListener('pointercancel',end);
 for(const b of $$('#tbtns button')){const k=b.dataset.t,on=e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch(_){}TOUCH[k]=true;b._t=performance.now();b.classList.add('dn');au()},off=()=>{const t=b._t;b.classList.remove('dn');setTimeout(()=>{if(b._t===t)TOUCH[k]=false},Math.max(0,45-(performance.now()-t)))};b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('contextmenu',e=>e.preventDefault())}
 const mark=()=>{if(!bodyC.contains('touch')){bodyC.add('touch');layout();gymAuto()}};if(matchMedia('(pointer:coarse)').matches)bodyC.add('touch');addEventListener('touchstart',mark,{passive:true})}

/* ---------- loop ---------- */
let lastT=performance.now(),fA=0,fN=0,warned=0;
function step(dt){if(!G)return;if(G.net==='client'){NG.clientTick(dt);return}if(G.paused)return;if(G.replay)replayTick(dt);else{const n=dt>.02?Math.ceil(dt/.02):1;for(let i=0;i<n;i++)update(dt/n);recordFrame()}if(G.net==='host')NG.hostTick(dt)}
function frame(t){requestAnimationFrame(frame);if(S.cap30&&t-lastT<30)return;const dt=clamp((t-lastT)/1000,0,.05);lastT=t;
 try{step(dt);moveExtras(dt);render(G&&G.paused?0:dt);hud();actions();coach(G&&G.paused?0:dt)}catch(err){if(!warned++)console.error(err)}
 perfWatch(t);
 fA+=dt;fN++;if(fA>.5){const e=$('#fps');e.style.display=S.fps?'block':'none';e.textContent=Math.round(fN/fA)+' FPS';fA=fN=0}}
let pfT=0,pfN=0,pfBad=0;function perfWatch(t){if(document.hidden||autoLow||S.cap30||S.q==='low'||SCR!=='game'){pfT=t;pfN=0;return}pfN++;if(t-pfT<1500)return;const f=pfN/(t-pfT)*1000;pfT=t;pfN=0;pfBad=f<42?pfBad+1:0;if(pfBad>=2){autoLow=true;resize()}}
// browsers freeze drawing in background tabs; a worker keeps the match running if the host switches tabs
try{const w=new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)'],{type:'text/javascript'})));w.onmessage=()=>{if(!document.hidden||!G||G.net!=='host')return;const t=performance.now(),dt=Math.min((t-lastT)/1000,.25);if(dt<.02)return;lastT=t;try{step(dt)}catch(e){}}}catch(e){}
addEventListener('pagehide',()=>{for(const r of [Net.match,Net.room])if(r&&!r.closed){if(r.host&&G&&G.room===r&&!G.ended)hostFinish('quit',r.you);r.close()}});

/* ---------- first visit ---------- */
$('#wGo').addEventListener('click',()=>{S.name=$('#wName').value.trim().slice(0,16)||'Rookie';save();$('#welcome').classList.remove('on');wipe(startTut)});

/* ---------- start ---------- */
load();ensureProg();COS.forEach(c=>{if(c[6]&&!S.owned[c[1]]&&reqMet(c[6]))S.owned[c[1]]=1;if(c[3]===0)S.owned[c[1]]=1});
if(S.st.g>0&&!S.tut)S.tut=true;
if(S.pend){const R=S.rk[S.pend.size];R.l++;R.streak=0;R.rp=Math.max(0,R.rp-23);S.pend=null;setTimeout(()=>toast('You left a ranked match last time, so it counted as a loss.',5000),900)}
{const d=new Date().toDateString();if(S.daily!==d){if(S.daily){S.coins+=500;setTimeout(()=>toast('Daily login bonus: +500 coins'),600)}S.daily=d}}save();
if(!S.builds[S.active]){const i=S.builds.findIndex(x=>x);S.active=i<0?0:i}
setInterval(()=>{const a=S.pass.s,b=S.wk.w;ensureProg();if(a!==S.pass.s||b!==S.wk.w){save();if(SCR==='home')renderHome()}},60000);
document.body.dataset.s='home';layout();startGym();show('home');requestAnimationFrame(frame);
if(document.fonts)document.fonts.ready.then(()=>{courtKey=''});
if(S.st.g)lbLater(6000+Math.random()*9000);
{const c=new URLSearchParams(location.search).get('lobby');if(c)history.replaceState(null,'',location.pathname);
 if(!S.tut&&!c){$('#welcome').classList.add('on')}
 else if(c){go('friends');$('#joinC').value=c.slice(0,7);joinCode(c)}}
