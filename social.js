'use strict';
/* Hardwood Kings: global leaderboard and global chat.
   GitHub Pages can't store anything, so this uses public Nostr relays: open servers that keep small signed messages.
   Each browser makes its own key, so a player can only ever change their own leaderboard entry.
   No account, no e-mail. Only what is shown on screen is sent: player name, look, level, ranks and stats.
   Moderation lives in admin.js. */
const SOC={relays:window.HK_RELAYS||['wss://relay.damus.io','wss://nos.lol','wss://relay.primal.net','wss://offchain.pub'],
 lbTag:'hardwood-kings-lb-v1',chatTag:'hardwood-kings-chat-v1',root:'8d1f0b6c3a5e47920c6f1e8a7b35d4c29e0f6a1b8c7d5e3f42a19b0c6d8e7f51',keep:3*86400};
const IDKEY='hardwoodkings_id',nowS=()=>Math.floor(Date.now()/1000);
let SK=null,PUB='';
function myId(){if(PUB)return PUB;try{SK=localStorage.getItem(IDKEY)}catch(e){}if(!/^[0-9a-f]{64}$/.test(SK||'')){SK=NK.newKey();try{localStorage.setItem(IDKEY,SK)}catch(e){}}PUB=NK.pub(SK);return PUB}

/* ---------- relay pool: connects when needed, drops when idle ---------- */
const Pool={ws:{},subs:{},acks:{},n:0,
 open(){for(const u of SOC.relays){const c=this.ws[u];if(c&&c.s.readyState<2)continue;if(c&&c.wait>Date.now())continue;const o={s:null,q:[],wait:0,fails:c?c.fails:0};this.ws[u]=o;let s;try{s=o.s=new WebSocket(u)}catch(e){o.s={readyState:3};continue}
   const to=setTimeout(()=>{if(s.readyState===0)s.close()},7000);
   s.onopen=()=>{clearTimeout(to);o.fails=0;for(const id in this.subs)s.send(JSON.stringify(['REQ',id,...this.subs[id].f]));o.q.forEach(m=>s.send(m));o.q=[];FLOWS()};
   s.onclose=()=>{clearTimeout(to);o.fails++;o.wait=Date.now()+Math.min(60000,1500*2**o.fails);for(const id in this.subs)this.eose(id,u);FLOWS()};
   s.onmessage=m=>{let d;try{d=JSON.parse(m.data)}catch(e){return}if(!Array.isArray(d))return;if(d[0]==='EVENT'&&this.subs[d[1]])this.subs[d[1]].on(d[2],u);else if(d[0]==='EOSE'||d[0]==='CLOSED')this.eose(d[1],u);else if(d[0]==='OK'){const a=this.acks[d[1]];if(a)a(!!d[2],u,String(d[3]||''))}}}},
 up(){return Object.values(this.ws).filter(o=>o.s.readyState===1).length},
 eose(id,u){const s=this.subs[id];if(!s||s.done.has(u))return;s.done.add(u);if(s.end)s.end(u,s.done.size>=SOC.relays.length)},
 sub(f,on,end){const id='hk'+(++this.n);this.subs[id]={f,on,end,done:new Set()};this.open();for(const u in this.ws)if(this.ws[u].s.readyState===1)this.ws[u].s.send(JSON.stringify(['REQ',id,...f]));return id},
 ask(u,f,on,end){const id='hk'+(++this.n);this.subs[id]={f,on,end:()=>{this.unsub(id);end()},done:new Set()};const o=this.ws[u];if(o&&o.s.readyState===1)o.s.send(JSON.stringify(['REQ',id,...f]));else end();return id},
 unsub(id){if(!this.subs[id])return;delete this.subs[id];for(const u in this.ws)if(this.ws[u].s.readyState===1)this.ws[u].s.send(JSON.stringify(['CLOSE',id]))},
 pub(ev){this.open();return new Promise(r=>{const m=JSON.stringify(['EVENT',ev]);let no=0,why='';const end=v=>{clearTimeout(to);delete this.acks[ev.id];r({ok:v,why})},to=setTimeout(()=>end(false),9000);this.acks[ev.id]=(ok,u,w)=>{if(ok)end(true);else{why=w;if(++no>=SOC.relays.length)end(false)}};for(const u in this.ws){const o=this.ws[u];if(o.s.readyState===1)o.s.send(m);else if(o.s.readyState===0)o.q.push(m)}})},
 tidy(){if(Object.keys(this.subs).length||Object.keys(this.acks).length)return;for(const u in this.ws)if(this.ws[u].s.readyState===1)this.ws[u].s.close(1000);this.ws={}}};
const FLOWS=()=>{if(page==='chat')renderChat();else if(page==='leader')paintSoc()};
// signatures are checked a few at a time so nothing stutters
const VQ=[];let vRun=false;function verify(ev,f){VQ.push([ev,f]);if(vRun)return;vRun=true;const go=()=>{const t=performance.now();while(VQ.length&&performance.now()-t<6){const [e,g]=VQ.shift();if(NK.ok(e))g(e)}if(VQ.length)setTimeout(go,4);else vRun=false};setTimeout(go,0)}

/* ---------- language filter ---------- */
const BADW=atob('ZnVja3xzaGl0fGJpdGNofGN1bnR8bmlnZ3xuaWdhfGZhZ2dvdHxmYWd8cmV0YXJkfHdob3JlfHNsdXR8ZGlja3xwdXNzeXxjb2NrfHBlbmlzfHZhZ2luYXxwb3JufHJhcGV8cmFwaXN0fHBlZG98aGl0bGVyfG5heml8a3lzfGtpbGx5b3Vyc2VsZnx0cmFubnl8Y2hpbmt8c3BpY3xraWtlfGNvb258YXNzaG9sZXxiYXN0YXJkfHNleHxib29ic3x0aXRzfGN1bXxudWRl').split('|');
const SHORT=new Set(['fag','kys','cum','tits','sex','coon','spic','kike','dick','cock','rape','pedo','nazi','nude','chink','niga']);
const norm=s=>s.toLowerCase().replace(/[@4]/g,'a').replace(/[1!|]/g,'i').replace(/3/g,'e').replace(/0/g,'o').replace(/[$5]/g,'s').replace(/7/g,'t').replace(/(.)\1{2,}/g,'$1$1');
function dirty(s){const n=norm(s),words=n.split(/[^a-z]+/),flat=n.replace(/[^a-z]/g,'');return BADW.some(b=>SHORT.has(b)?words.some(w=>w===b||w===b+'s'):flat.includes(b)||flat.includes(b.replace(/(.)(?=.)/,'$1$1')))}
function mask(s){return dirty(s)?s.split(/(\s+)/).map(w=>dirty(w)?'*'.repeat(Math.min(8,w.length)):w).join('').replace(/^(.*)$/,x=>dirty(x)?'***':x):s}
const PRIV=/(https?:|www\.|\b[\w-]+\.(com|net|org|gg|io|me|ru|xyz|link|tv|app)\b|\S+@\S+\.\S+|\+?\d[\d\s().-]{7,}\d)/i;
const safeName=n=>mask(String(n||'').replace(/[\u0000-\u001f<>​-‏‪-‮]/g,'').trim().slice(0,16))||'Player';

/* ================= LEADERBOARD ================= */
const BOARDS=[['r1','Ranked 1v1','RP'],['r2','Ranked 2v2','RP'],['l','Level',''],['w','Wins',''],['rw','Ranked wins',''],['w2','2v2 wins',''],['bs','Best streak',''],['pts','Points',''],['tpm','Threes',''],['greens','Greens',''],['dunks','Dunks',''],['ank','Ankles',''],['stl','Steals',''],['blk','Blocks',''],['reb','Rebounds',''],['ast','Assists',''],['pt','Season pass','tier'],['co','Collection','items'],['days','Days played','']];
const LB={m:new Map(),cur:'r1',t:0,busy:false,last:''};
function myEntry(){ensureProg();const C=S.car,b=myBuild(),e={v:1,n:safeName(b.name),g:S.st.g,l:S.lvl,x:S.xp,r1:S.rk[1].rp,r2:S.rk[2].rp,ps:S.pass.s,pt:passTier(),co:COS.filter(c=>S.owned[c[1]]).length,a:archetype(b.a),sk:b.skin,nu:b.num,eq:{}};for(const k of ['w','rw','w2','bs','pts','tpm','greens','dunks','ank','stl','blk','reb','ast','days'])e[k]=C[k];for(const k of ['hair','acc','eyes','face','jersey'])if(S.eq[k])e.eq[k]=S.eq[k];return e}
// an entry has to be possible: nobody scores 5,000 points in three games
function cleanEntry(o){if(!o||typeof o!=='object'||o.v!==1)return null;const e={n:safeName(o.n),a:String(o.a||'').slice(0,30),sk:Math.round(num(o.sk,0,SKINS.length-1,2)),nu:Math.round(num(o.nu,0,99,0)),eq:{}};for(const k of ['g','l','x','r1','r2','ps','pt','co','w','rw','w2','bs','pts','tpm','greens','dunks','ank','stl','blk','reb','ast','days'])e[k]=Math.floor(num(o[k],0,1e7,0));
 for(const k in (o.eq||{}))if(has(CI,String(o.eq[k]))&&CI[o.eq[k]].cat===k)e.eq[k]=o.eq[k];
 const g=e.g,L=e.l;if(!g||L<1||e.w>g||e.rw>e.w+3||e.w2>e.w||e.bs>e.w||e.pts>g*27||e.tpm>g*9||e.dunks>g*13||e.greens>g*45||e.ank>g*30||e.stl>g*30||e.blk>g*30||e.reb>g*60||e.ast>g*14||e.r1+e.r2>e.rw*60||500*(L-1)+75*L*(L-1)>g*700||e.pt>50||e.co>COS.length)return null;if(e.ps!==S.pass.s)e.pt=0;return e}
function lbIn(ev){if(!ev||ev.kind!==30078||typeof ev.content!=='string'||ev.content.length>3000||ev.created_at>nowS()+600)return;const o=LB.m.get(ev.pubkey);if(o&&o.t>=ev.created_at)return;verify(ev,e=>{let c=null;try{c=JSON.parse(e.content)}catch(_){}const p=LB.m.get(e.pubkey);if(p&&p.t>=e.created_at)return;LB.m.set(e.pubkey,{t:e.created_at,e:c&&c.off?null:cleanEntry(c)});{const v=LB.m.get(e.pubkey);if(!v.e&&c&&c.v===1&&!c.off)v.bad={n:safeName(c.n),l:Math.round(num(c.l,0,1e6,0)),g:Math.round(num(c.g,0,1e7,0))}}lbSoon()})}
let lbT=0;const lbSoon=()=>{if(lbT)return;lbT=setTimeout(()=>{lbT=0;if(page==='leader')renderLeader();try{localStorage.setItem('hk_lbcache',JSON.stringify([...LB.m].filter(x=>x[1].e).sort((a,b)=>b[1].t-a[1].t).slice(0,400)))}catch(e){}},350)};
function lbLoad(force){if(LB.busy||(!force&&Date.now()-LB.t<60000))return;LB.busy=true;LB.t=Date.now();if(!LB.m.size)try{for(const [k,v] of JSON.parse(localStorage.getItem('hk_lbcache')||'[]'))LB.m.set(k,{t:v.t-1,e:v.e})}catch(e){}
 const f=u=>({kinds:[30078],'#t':[SOC.lbTag],limit:500,...(u?{until:u}:{})}),cnt={},old={};const fin=()=>{LB.busy=false;paintSoc();if(page!=='leader')setTimeout(()=>Pool.tidy(),4000)};let left=SOC.relays.length;const done=u=>{if(--left<=0){Pool.unsub(id);fin()}};
 const take=(ev,u)=>{cnt[u]=(cnt[u]||0)+1;old[u]=Math.min(old[u]||1e12,ev.created_at);lbIn(ev)};
 const more=(u,pg)=>{if((cnt[u]||0)<450||pg>6){done(u);return}cnt[u]=0;Pool.ask(u,[f(old[u]-1)],ev=>take(ev,u),()=>more(u,pg+1))};
 const id=Pool.sub([f()],take,u=>more(u,1));setTimeout(()=>{if(LB.busy&&left>0){left=0;Pool.unsub(id);fin()}},9000)}
async function lbPublish(force){if(S.lbOff&&!force)return;if(!S.st.g)return;const body=S.lbOff?{v:1,off:1}:myEntry(),j=JSON.stringify(body);let last={};try{last=JSON.parse(localStorage.getItem('hk_lbsent')||'{}')}catch(e){}if(!force&&last.j===j&&Date.now()-last.t<864e5)return;
 const ev=NK.sign({kind:30078,created_at:Math.max(nowS(),Math.floor((last.t||0)/1000)+1),tags:[['d',SOC.lbTag],['t',SOC.lbTag]],content:j},(myId(),SK));LB.m.set(PUB,{t:ev.created_at,e:S.lbOff?null:cleanEntry(body)});lbSoon();const r=await Pool.pub(ev);if(r.ok)try{localStorage.setItem('hk_lbsent',JSON.stringify({j,t:Date.now()}))}catch(e){}if(page!=='leader'&&page!=='chat')setTimeout(()=>{if(page!=='leader'&&page!=='chat')Pool.tidy()},3000);return r.ok}
let lbPT=0;const lbLater=ms=>{clearTimeout(lbPT);lbPT=setTimeout(()=>{if(G&&G.net&&!G.ended){lbLater(20000);return}lbPublish()},ms)};
const lbVal=(e,k)=>k==='l'?e.l+e.x/1e6:e[k];
function renderLeader(){const k=LB.cur,B=BOARDS.find(b=>b[0]===k);myId();setHTML($('#lbC'),BOARDS.map(b=>`<button class="btn sm ${b[0]===k?'on':''}" data-bd="${b[0]}">${b[1]}</button>`).join(''));
 const L=[...LB.m].filter(([pk,v])=>v.e&&lbVal(v.e,k)>0&&!(window.ADM&&ADM.hidden(pk))).sort((a,b)=>lbVal(b[1].e,k)-lbVal(a[1].e,k)||a[1].t-b[1].t),mi=L.findIndex(x=>x[0]===PUB);LB.count=[...LB.m.values()].filter(v=>v.e).length;
 const row=([pk,{e}],i,pin)=>{const v=k==='l'?e.l:e[k];return`<div class="lr ${i<3?'top'+(i+1):''} ${pk===PUB?'me':''} ${pin?'pin':''}"><span class="ln">${i+1}</span><canvas data-av="${pk}"></canvas><div class="lw"><b>${esc(e.n)}</b><small>Level ${e.l}, ${esc(e.a)}</small></div>${k==='r1'||k==='r2'?crest(v):''}<div class="lv2"><b>${k==='r1'||k==='r2'?rankName(v):v.toLocaleString()}</b><small>${k==='r1'||k==='r2'?v.toLocaleString()+' RP':B[2]}</small></div></div>`};
 const h=L.slice(0,100).map((x,i)=>row(x,i)).join('')||`<p class="mut" style="padding:18px">${LB.busy?'Loading players…':Pool.up()?'Nobody is on this board yet. Play a game and be the first.':'Could not reach the leaderboard. Check your connection and refresh.'}</p>`;
 if(setHTML($('#lbL'),h+(mi>=100?row(L[mi],mi,1):'')))$$('#lbL canvas[data-av]').forEach(c=>{const v=LB.m.get(c.dataset.av);if(v&&v.e)face(c,{name:v.e.n,eq:v.e.eq,build:{skin:v.e.sk,num:v.e.nu}})});
 $('#lbMe').textContent=mi>=0?`You are #${mi+1} of ${L.length}`:window.ADM&&ADM.hidden(PUB)?'An admin took you off the leaderboard.':S.lbOff?'You are hidden. Turn it on in Settings.':S.st.g?'':'Finish a game to get on the board.';paintSoc()}
function paintSoc(){if(page==='leader')$('#lbS').textContent=LB.busy?'Updating…':LB.count?`${LB.count.toLocaleString()} players`:'';if(page==='chat'){const n=Pool.up();$('#chS').textContent=n?'Live':'Connecting…';$('#chS').classList.toggle('up',n>0);$('#chB').disabled=!n||!S.chatOK}}

/* ================= GLOBAL CHAT ================= */
const CH={t0:0,nq:[],m:new Map(),sub:null,last:0,times:[],prev:''};
const isMod=()=>!!window.ADM&&ADM.isMod();
function chIn(ev){if(!ev||ev.kind!==42||CH.m.has(ev.id)||typeof ev.content!=='string'||ev.content.length>400||ev.created_at>nowS()+120||!Array.isArray(ev.tags))return;verify(ev,e=>{if(CH.m.has(e.id))return;let h={};try{h=JSON.parse((e.tags.find(t=>t[0]==='hk')||[])[1]||'{}')}catch(_){}
  // flood control: more than 5 messages in 10 seconds from one player are dropped
  let n=0;for(const x of CH.m.values())if(x.pk===e.pubkey&&Math.abs(x.t-e.created_at)<10)n++;if(n>5)return;if(PRIV.test(e.content))return;
  const fresh1=e.created_at>CH.t0&&e.pubkey!==PUB;CH.m.set(e.id,{id:e.id,pk:e.pubkey,t:e.created_at,n:safeName(h.n),l:Math.round(num(h.l,1,9999,1)),r:Math.round(num(h.r,0,99999,0)),x:mask(e.content.replace(/[\u0000-\u001f​-‏‪-‮]/g,' ').trim().slice(0,160))});if(CH.m.size>200){const o=[...CH.m.values()].sort((a,b)=>a.t-b.t);o.slice(0,40).forEach(x=>CH.m.delete(x.id))}chSoon();if(fresh1)chAlert(CH.m.get(e.id))})}
let chT=0;const chSoon=()=>{if(!chT)chT=setTimeout(()=>{chT=0;if(page==='chat'&&SCR==='home')renderChat();chBadge()},80)};
/* ---------- chat notifications ----------
   While you are in the menus or the gym the chat keeps listening. A new message bumps the number on the chat tile
   and slides in as a card. Nothing pops up during a match, and muted players never notify you. */
const chShow=m=>m&&m.pk!==PUB&&!(S.mute||{})[m.pk]&&!(window.ADM&&(ADM.deleted(m.id)||ADM.silenced(m.pk)));
const chMine=m=>{const n=safeName(myBuild().name).toLowerCase();return n.length>1&&m.x.toLowerCase().includes('@'+n)};
const chUnread=()=>[...CH.m.values()].filter(m=>m.t>(S.chSeen||0)&&chShow(m));
function chBadge(){const d=$('#dChat');if(!d)return;const L=S.chN==='off'?[]:chUnread(),at=L.some(chMine),n=S.chN==='at'?L.filter(chMine).length:L.length;d.textContent=n?(at?'@':'')+(n>99?'99+':n):'';d.style.display=n?'block':'none';document.title=(n&&document.hidden?`(${n}) `:'')+'Hardwood Kings'}
function chRead(){let t=S.chSeen||0;for(const m of CH.m.values())t=Math.max(t,m.t);if(t>(S.chSeen||0)){S.chSeen=t;save()}CH.nq=[];chBadge();$('#ntf').classList.remove('on')}
function chAlert(m){if(!chShow(m)||S.chN==='off'||!S.chatOK||m.t<=(S.chSeen||0))return;const at=chMine(m);if(S.chN==='at'&&!at)return;if(page==='chat'&&SCR==='home'&&!document.hidden)return;
 if(document.hidden){if(S.chD&&window.Notification&&Notification.permission==='granted')try{const n=new Notification(at?m.n+' mentioned you':m.n+' in Global Chat',{body:m.x,tag:'hk-chat'});n.onclick=()=>{window.focus();chGo();n.close()}}catch(e){}return}
 if(SCR==='game'||$('.ovl.on'))return;CH.nq.push({m,at});clearTimeout(CH.nt);CH.nt=setTimeout(chPop,at?0:350)}
function chPop(){const q=CH.nq;if(!q.length||SCR==='game')return;const at=q.find(x=>x.at),x=at||q[q.length-1],n=q.length,e=$('#ntf');e.innerHTML=`${crest(x.m.r,'sm')}<span><b>${esc(x.m.n)}${at?' mentioned you':''}</b><i>${esc(x.m.x)}</i></span>${n>1?`<em>+${n-1}</em>`:''}`;e.classList.toggle('at',!!at);e.classList.add('on');
 if(S.chS!==false&&Date.now()-(CH.snd||0)>2500){CH.snd=Date.now();SFX.ping()}clearTimeout(CH.hide);CH.hide=setTimeout(()=>{e.classList.remove('on');CH.nq=[]},at?7000:4500)}
function chGo(){$('#ntf').classList.remove('on');CH.nq=[];if(SCR==='game')return;if(dr)closeDr();if(SCR==='gym'){$('#gyX').click();setTimeout(()=>go('chat'),700)}else if(SCR==='home')go('chat');else toast('Leave the lobby to open Global Chat.')}
$('#ntf').addEventListener('click',chGo);
function chListen(){if(!CH.sub){if(!CH.t0)CH.t0=nowS()-3;Pool.open();CH.sub=Pool.sub([{kinds:[42],'#t':[SOC.chatTag],since:nowS()-2*86400,limit:80}],chIn)}}
// keep listening in the menus, hang up during matches so nothing competes with the game
function chWatch(){const open=page==='chat'&&SCR==='home',want=open||S.chN!=='off'&&S.tut&&SCR!=='game'&&(!document.hidden||S.chD);if(want){if(!CH.sub)chListen();else Pool.open()}else if(CH.sub){Pool.unsub(CH.sub);CH.sub=null;setTimeout(()=>{if(page!=='leader'&&page!=='admin')Pool.tidy()},1500)}if(SCR==='game')$('#ntf').classList.remove('on')}
setTimeout(()=>{setInterval(chWatch,3000);chWatch();chBadge()},2500);document.addEventListener('visibilitychange',chBadge);
function chOpen(){myId();Pool.open();chListen();
 if(window.ADM&&page==='chat')ADM.fetch(true);clearInterval(CH.iv);CH.iv=setInterval(()=>{Pool.open();paintSoc()},3000);renderChat()}
function chClose(){clearInterval(CH.iv);if(window.ADM&&page!=='admin')ADM.stop();chRead();if(S.chN==='off'&&CH.sub){Pool.unsub(CH.sub);CH.sub=null}setTimeout(()=>{if(page!=='chat'&&page!=='leader'&&page!=='admin')Pool.tidy()},2000)}
function renderChat(){if(page!=='chat')return;const box=$('#chL'),low=box.scrollHeight-box.scrollTop-box.clientHeight<60,mu=S.mute||{},L=[...CH.m.values()].filter(m=>!mu[m.pk]&&!(window.ADM&&(ADM.deleted(m.id)||ADM.silenced(m.pk)))).sort((a,b)=>a.t-b.t||(a.id<b.id?-1:1)).slice(-100);
 const ago=t=>{const s=nowS()-t;return s<60?'now':s<3600?Math.floor(s/60)+'m':s<86400?Math.floor(s/3600)+'h':Math.floor(s/86400)+'d'};
 if(setHTML(box,L.map(m=>`<div class="cm ${m.pk===PUB?'me':''}">${crest(m.r,'sm')}<div><button class="cn" data-cu="${m.id}">${esc(m.n)}</button><small>Lv ${m.l} <span>#${m.pk.slice(0,4).toUpperCase()}</span> ${ago(m.t)}</small><p${m.pk!==PUB&&chMine(m)?' class="at"':''}>${esc(m.x)}</p></div></div>`).join('')||`<p class="mut" style="padding:14px">${Pool.up()?'No messages in the last two days. Say hi.':'Connecting to chat…'}</p>`)&&(low||!CH.seen)){box.scrollTop=1e9;CH.seen=L.length>0}
 chRead();$('#chG').style.display=S.chatOK?'none':'';$('#chF').style.display=S.chatOK?'':'none';paintSoc()}
async function chSend(t){t=t.replace(/\s+/g,' ').trim().slice(0,160);const er=$('#chE');er.textContent='';if(!t)return;const bl=window.ADM&&ADM.chatBlock();if(bl){er.textContent=bl;return}const T=Date.now();CH.times=CH.times.filter(x=>T-x<60000);
 if(PRIV.test(t)){er.textContent="Links, e-mails and phone numbers can't be posted.";return}if(dirty(t)){er.textContent='Keep it clean, please.';return}if(t===CH.prev&&T-CH.last<30000){er.textContent='You just said that.';return}if(T-CH.last<2500||CH.times.length>=10){er.textContent='Slow down a little.';return}
 CH.last=T;CH.times.push(T);CH.prev=t;$('#chI').value='';const b=myBuild(),ev=NK.sign({kind:42,created_at:nowS(),tags:[['e',SOC.root,'','root'],['t',SOC.chatTag],['expiration',String(nowS()+SOC.keep)],['hk',JSON.stringify({n:safeName(b.name),l:S.lvl,r:Math.max(S.rk[1].rp,S.rk[2].rp)})]],content:t},(myId(),SK));chIn(ev);$('#chL').scrollTop=1e9;CH.seen=false;const r=await Pool.pub(ev);if(!r.ok){CH.m.delete(ev.id);chSoon();er.textContent='That message did not go through. Try again.';if(!$('#chI').value)$('#chI').value=t}}
$('#chF').addEventListener('submit',e=>{e.preventDefault();chSend($('#chI').value)});
$('#chOk').addEventListener('click',()=>{S.chatOK=1;save();renderChat();$('#chI').focus()});
$('#chL').addEventListener('click',e=>{const b=e.target.closest('[data-cu]');if(!b)return;const m=CH.m.get(b.dataset.cu);if(!m||m.pk===PUB)return;const o=$('#chM');o.dataset.id=m.id;o.innerHTML=`<b>${esc(m.n)}</b><button class="btn sm" data-a="re">Reply</button><button class="btn sm" data-a="mute">Mute player</button>${isMod()?'<button class="btn sm" data-a="del">Delete for everyone</button><button class="btn sm" data-a="gag">Mute for everyone, 1 day</button>':''}<button class="btn sm" data-a="x">Close</button>`;o.classList.add('on')});
$('#chM').addEventListener('click',e=>{const a=e.target.dataset.a,m=CH.m.get($('#chM').dataset.id);if(!a)return;$('#chM').classList.remove('on');if(!m||a==='x')return;if(a==='re'&&S.chatOK){const i=$('#chI');i.value='@'+m.n+' '+i.value;i.focus()}if(a==='mute'){S.mute=S.mute||{};S.mute[m.pk]=m.n;save();toast(m.n+' muted. Undo it in Settings.')}if(a==='del'&&isMod())ADM.act('del',m);if(a==='gag'&&isMod())ADM.act('mute',m);renderChat()});
$('#home').addEventListener('click',e=>{const b=e.target.closest('[data-bd]');if(b){LB.cur=b.dataset.bd;renderLeader();$('#lbL').scrollTop=0}if(e.target.closest('#lbR')){lbLoad(true);paintSoc()}});
