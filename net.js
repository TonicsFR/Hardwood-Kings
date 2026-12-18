'use strict';
/* Hardwood Kings: online layer.
   GitHub Pages only serves files, so players talk to each other directly over WebRTC (peerjs.min.js).
   The free PeerJS cloud service is used for one thing only: introducing two browsers to each other.

   - Every player has one "main" peer. All lobby and match traffic runs main to main.
   - A lobby code or a matchmaking slot is a second, well-known peer id ("beacon") that answers
     "who is hosting here?" and hands back the host's main id.
   To use your own PeerServer, set NETCFG.peer to {host:'...',port:443,path:'/',secure:true}. */
const NETCFG={prefix:'hwkings-v5-',ver:16,slots:5,grace:12,fill:10,peer:window.HK_PEER||{}};
const CODECH='ABCDEFGHJKMNPQRSTUVWXYZ23456789',CODELEN=5;
const rid=n=>{const a=crypto.getRandomValues(new Uint32Array(n));let s='';for(const v of a)s+=CODECH[v%CODECH.length];return s};
const now=()=>performance.now()/1000,sleep=ms=>new Promise(r=>setTimeout(r,ms));
const peerOpts=()=>({debug:0,...NETCFG.peer});
class NetErr extends Error{constructor(c){super(c);this.code=c}}
const NETMSG={bad:'Lobby codes are 5 letters and numbers.',gone:'No lobby with that code. It may have closed, or there is a typo.',full:'That lobby is full.',playing:'That lobby is in a match right now. Try again when it ends.',
 version:'You and the host have different versions of the game. Both of you should refresh the page.',timeout:'Could not reach the other player. Their connection or a firewall may be blocking it. Try again, or switch networks.',offline:'Could not reach the online service. Check your internet connection and try again.',
 kicked:'The lobby leader removed you.',closed:'The lobby leader closed the lobby.',lost:'Connection to the lobby was lost.',moved:'That match filled up.',self:"That's your own lobby."};
const netMsg=c=>NETMSG[c]||NETMSG.timeout;

/* one connection to another player: a reliable channel for events, a lossy fast one for positions and inputs */
class Link{
 constructor(conn){this.c=conn;this.pid=conn.peer;this.last=now();this.rtt=0;this.dead=false;this.onmsg=null;this.onclose=null;this.q=[];
  conn.on('data',d=>this.rx(d));conn.on('close',()=>this.die());conn.on('error',()=>{});
  try{this.f=conn.peerConnection.createDataChannel('fast',{negotiated:true,id:77,ordered:false,maxRetransmits:0});this.f.binaryType='arraybuffer';this.f.onmessage=e=>{if(typeof e.data!=='string'){this.last=now();if(!this.dead&&this.onbin)this.onbin(e.data);return}try{this.rx(JSON.parse(e.data))}catch(_){}}}catch(e){this.f=null}
  this.iv=setInterval(()=>{if(now()-this.last>6){this.die();return}this.send({t:'pi',n:now()})},1000)}
 rx(d){if(this.dead||!d||typeof d!=='object')return;this.last=now();if(d.t==='pi'){this.send({t:'po',n:d.n});return}if(d.t==='b'){if(this.onbin&&Array.isArray(d.d))this.onbin(Uint8Array.from(d.d).buffer);return}if(d.t==='po'){const r=now()-d.n;this.rtt=this.rtt?this.rtt*.7+r*.3:r;return}
  if(this.onmsg)this.onmsg(d,this);else this.q.push(d)}
 listen(f){this.onmsg=f;const q=this.q;this.q=[];q.forEach(d=>f(d,this))}
 send(o){if(this.dead)return;try{this.c.send(o)}catch(e){}}
 fast(o){if(this.dead)return;if(this.f&&this.f.readyState==='open'){if(this.f.bufferedAmount<65536)try{this.f.send(JSON.stringify(o))}catch(e){}}else this.send(o)}
 // binary frames for positions and inputs. If the link is backed up, skip this one: a newer one is coming anyway
 bin(b){if(this.dead)return;if(this.f&&this.f.readyState==='open'){if(this.f.bufferedAmount<4096)try{this.f.send(b)}catch(e){}}else this.send({t:'b',d:Array.from(new Uint8Array(b))})}
 die(){if(this.dead)return;this.dead=true;clearInterval(this.iv);try{this.c.close()}catch(e){}if(this.onclose)this.onclose(this)}
 close(){this.onclose=null;this.die()}
}

const Net={main:null,_up:null,waits:{},hosted:{},room:null,match:null, // room = private lobby, match = matchmade room
 get id(){return this.main&&this.main.id},
 up(){if(this._up)return this._up;return this._up=new Promise((res,rej)=>{let ok=false;const p=new Peer(NETCFG.prefix+'u-'+rid(14),peerOpts());
   const fail=c=>{if(ok)return;clearTimeout(to);this._up=null;try{p.destroy()}catch(e){}rej(new NetErr(c))},to=setTimeout(()=>fail('offline'),12000);
   p.on('open',()=>{if(ok)return;ok=true;clearTimeout(to);this.main=p;res(p)});
   p.on('connection',c=>this.incoming(c));
   p.on('error',e=>{if(e.type==='peer-unavailable'){const id=String(e.message).split(' ').pop();(this.waits[id]||[]).forEach(f=>f());delete this.waits[id]}else fail('offline')});
   p.on('disconnected',()=>keepAlive(p));p.on('close',()=>{if(this.main===p){this.main=null;this._up=null}})})},
 async connect(id,ms=10000){const p=await this.up();if(p.disconnected){try{p.reconnect()}catch(e){}for(let i=0;i<20&&p.disconnected;i++)await sleep(150);if(p.disconnected)throw new NetErr('offline')}
  return new Promise((res,rej)=>{let c;try{c=p.connect(id,{reliable:true,serialization:'json'})}catch(e){rej(new NetErr('offline'));return}if(!c){rej(new NetErr('offline'));return}
   let done=false;const end=(code)=>{if(done)return;done=true;clearTimeout(to);if(code){try{c.close()}catch(e){}rej(new NetErr(code))}},to=setTimeout(()=>end('timeout'),ms);
   (this.waits[id]=this.waits[id]||[]).push(()=>end('gone'));c.on('open',()=>{if(done)return;const l=new Link(c);end();res(l)});c.on('error',()=>end('timeout'))})},
 incoming(c){c.on('open',()=>{const l=new Link(c),to=setTimeout(()=>l.close(),8000);l.listen(d=>{if(d.t!=='hello')return;clearTimeout(to);l.onmsg=null;const r=this.hosted[d.rid];if(!r){l.send({t:'no',why:'moved'});setTimeout(()=>l.close(),800);return}r.accept(l,d)})})},
 async ask(id,q,ms=7000){const l=await this.connect(id,ms);return new Promise((res,rej)=>{const to=setTimeout(()=>{l.close();rej(new NetErr('timeout'))},5000);l.onclose=()=>{clearTimeout(to);rej(new NetErr('timeout'))};l.listen(d=>{clearTimeout(to);l.close();res(d)});l.send({t:'ask',v:NETCFG.ver,...q})})},
 async enter(host,roomId,tok){const l=await this.connect(host);return new Promise((res,rej)=>{const bad=c=>{clearTimeout(to);l.close();rej(new NetErr(c))},to=setTimeout(()=>bad('timeout'),8000);l.onclose=()=>bad('timeout');
  l.listen(d=>{if(d.t==='no'){bad(d.why);return}if(d.t!=='welcome')return;clearTimeout(to);l.onclose=null;const r=new Room({rid:roomId,client:true});r.hostId=host;r.attach(l);r.pub=cleanPub(d.pub);r.you=this.id;res(r)});
  l.send({t:'hello',v:NETCFG.ver,rid:roomId,tok,prof:myProfile()})})},
 /* ---- private lobbies ---- */
 async createLobby(){await this.up();let r=null;for(let i=0;i<6;i++){const code=rid(CODELEN);r=new Room({rid:'L'+rid(10),kind:'lobby',mode:'p',size:1,cap:10,code});
   try{r.beacon=await openBeacon(NETCFG.prefix+'L-'+code,q=>q.v!==NETCFG.ver?{t:'no',why:'version'}:r.pub.state!=='lobby'?{t:'no',why:'playing'}:r.members.length>=r.cap?{t:'no',why:'full'}:{t:'go',host:this.id,rid:r.rid});break}
   catch(e){r.close();r=null;if(e.code!=='taken')throw e}}
  if(!r)throw new NetErr('offline');this.room=r;return r},
 async joinLobby(code){code=String(code||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(code.length!==CODELEN)throw new NetErr('bad');if(this.room&&this.room.pub.code===code)throw new NetErr('self');await this.up();
  const a=await this.ask(NETCFG.prefix+'L-'+code,{});if(a.t!=='go')throw new NetErr(a.why);const r=await this.enter(String(a.host),String(a.rid));this.room=r;return r}
};
function keepAlive(p){if(p.destroyed||p._ka)return;p._ka=true;let n=0;const tick=()=>{if(p.destroyed||!p.disconnected){p._ka=false;return}try{p.reconnect()}catch(e){}setTimeout(tick,Math.min(8000,1200*++n))};setTimeout(tick,600)}
function openBeacon(id,answer){return new Promise((res,rej)=>{let ok=false;const p=new Peer(id,peerOpts()),to=setTimeout(()=>{if(!ok){p.destroy();rej(new NetErr('offline'))}},10000);
 p.on('open',()=>{if(ok)return;ok=true;clearTimeout(to);res({id,close(){p.destroy()}})});
 p.on('connection',c=>{c.on('data',q=>{if(!q||q.t==='pi'){return}if(q.t==='ask'){let a;try{a=answer(q)}catch(e){a={t:'no',why:'moved'}}c.send(a);setTimeout(()=>{try{c.close()}catch(e){}},2500)}})});
 p.on('error',e=>{if(ok)return;clearTimeout(to);p.destroy();rej(new NetErr(e.type==='unavailable-id'?'taken':'offline'))});
 p.on('disconnected',()=>{if(ok)keepAlive(p)})})}

/* nothing that arrives from another player is trusted as-is */
const num=(v,a,b,d)=>{v=+v;return Number.isFinite(v)?clamp(v,a,b):d};
const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
function cleanProf(p){p=p&&typeof p==='object'?p:{};const b=p.build&&typeof p.build==='object'?p.build:{},a={},ba=b.a||{};ATTRS.forEach(([k])=>a[k]=Math.round(num(ba[k],MINA,99,MINA)));
 const name=String(b.name||'Player').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,16)||'Player';
 const build={name,num:Math.round(num(b.num,0,99,0)),skin:Math.round(num(b.skin,0,SKINS.length-1,2)),h:Math.round(num(b.h,69,87,78)),ws:Math.round(num(b.ws,-2,8,2)),wt:Math.round(num(b.wt,165,290,200)),a};fixBuild(build);
 const eq={},pe=p.eq||{};for(const [c] of CATS){const id=String(pe[c]||'');if(has(CI,id)&&CI[id].cat===c)eq[c]=id}
 return{name,build,eq:{jersey:'j_red',...eq},r1:Math.round(num(p.r1,0,99999,0)),r2:Math.round(num(p.r2,0,99999,0)),lvl:Math.round(num(p.lvl,1,9999,1))}}
function cleanPub(p){p=p&&typeof p==='object'?p:{};const pick1=(v,l)=>l.includes(v)?v:l[0];
 return{kind:pick1(p.kind,['lobby','match']),mode:pick1(p.mode,['p','q','r']),size:p.size===5?5:p.size===2?2:1,cap:num(p.cap,2,10,4),code:String(p.code||'').slice(0,8),host:String(p.host||''),state:pick1(p.state,['lobby','found','game']),count:num(p.count,0,9,0),court:has(CI,String(p.court))?String(p.court):'c_wood',
  mm:p.mm&&typeof p.mm==='object'?{kind:p.mm.kind==='r'?'r':'q',size:p.mm.size===5?5:2}:null,m:(Array.isArray(p.m)?p.m:[]).slice(0,10).map(m=>({pid:String(m.pid),prof:cleanProf(m.prof),team:m.team===0||m.team===1?m.team:-1,ready:!!m.ready,ok:!!m.ok,ping:num(m.ping,0,9999,0)}))}}

/* A room is a lobby or a match. The host owns the truth, everyone else mirrors `pub`. */
class Room{
 constructor(o){this.rid=o.rid;this.host=!o.client;this.hosting=this.host;this.closed=false;this.resv={};
  if(this.host){this.cap=o.cap;this.you=Net.id;this.members=[{pid:Net.id,prof:myProfile(),team:0,ready:true,ok:true,link:null,tok:o.tok}];this.pub={kind:o.kind,mode:o.mode,size:o.size,cap:o.cap,code:o.code||'',host:Net.id,state:'lobby',count:0,court:S.eq.court||'c_wood',mm:null,m:[]};this.fill=[];Net.hosted[this.rid]=this;this.iv=setInterval(()=>this.beat(),1000);this.sync(true)}}
 get me(){return this.pub.m.find(m=>m.pid===this.you)}
 sync(quiet){if(!this.host||this.closed)return;this.pub.m=this.members.map(m=>({pid:m.pid,prof:m.prof,team:m.team,ready:m.ready,ok:m.ok,ping:m.link?Math.round(m.link.rtt*1000):0}));for(const f of this.fill)this.pub.m.push({pid:f.pid,prof:f.prof,team:f.team,ready:true,ok:true,ping:0});this.cast({t:'room',pub:this.pub});if(!quiet)FLOW.onRoom(this)}
 cast(o){for(const m of this.members||[])if(m.link)m.link.send(o)}
 castBin(b){for(const m of this.members||[])if(m.link)m.link.bin(b)}
 beat(){const t=now();let ch=false;for(const k in this.resv)if(t>this.resv[k].exp){const r=this.resv[k];delete this.resv[k];if(r.own){this.close();MM.again();return}if(this.pub.state!=='game'&&this.members.filter(m=>m.tok===k).length<r.full){this.members.filter(m=>m.tok===k&&m.link).forEach(m=>this.remove(m,'moved'))}ch=true}
  if(this.pub.state==='lobby'&&this.pub.kind==='lobby'&&(this.beatN=(this.beatN||0)+1)%5===0)ch=true;else if(this.pub.state==='lobby')for(const m of this.members){const v=m.link?Math.round(m.link.rtt*1000):0;if(Math.abs(v-(m.shown||0))>15){m.shown=v;ch=true}}if(ch)this.sync()}
 seatsTaken(){return this.members.length+Object.values(this.resv).reduce((a,r)=>a+r.n,0)}
 reserve(tok,n){this.resv[tok]={n,full:n,exp:now()+12}}
 accept(l,d){const no=w=>{l.send({t:'no',why:w});setTimeout(()=>l.close(),800)};if(d.v!==NETCFG.ver)return no('version');
  const old=this.members.find(m=>m.pid===l.pid);
  if(old&&old.pid!==this.you){if(old.link&&old.link!==l)old.link.close();old.ok=true;this.hook(old,l);l.send({t:'welcome',pub:this.pub});FLOW.onBack(this,old);this.sync();return}
  const R=d.tok&&this.resv[d.tok];if(R){if(--R.n<=0)R.n=0;R.got=(R.got||0)+1;if(R.got>=R.full)delete this.resv[d.tok]}
  else if(this.pub.kind==='match')return no('moved');else if(this.pub.state!=='lobby')return no('playing');else if(this.members.length>=this.cap)return no('full');
  const m={pid:l.pid,prof:cleanProf(d.prof),team:-1,ready:false,ok:true,link:null,tok:d.tok};this.members.push(m);this.seat(m);this.hook(m,l);l.send({t:'welcome',pub:this.pub});this.sync();FLOW.onJoin(this,m)}
 hook(m,l){m.link=l;l.onbin=b=>NG.input(m,b);l.onclose=()=>{if(m.link===l)this.lost(m)};l.listen(d=>this.fromMember(m,d))}
 fromMember(m,d){switch(d.t){
   case'bye':this.remove(m);break;
   case'ready':if(this.pub.state==='lobby'){m.ready=!!d.v;this.sync()}break;
   case'prof':m.prof=cleanProf(d.prof);if(this.pub.state!=='game')this.sync();break;
   case'emo':this.cast({t:'emo',pid:m.pid,k:num(d.k,0,5,0)|0});FLOW.onEmote(this,m.pid,num(d.k,0,5,0)|0)}}
 lost(m){m.link=null;m.ok=false;if(this.pub.state==='game'){FLOW.onLost(this,m);this.sync()}else this.remove(m)}
 remove(m,why){const i=this.members.indexOf(m);if(i<0)return;this.members.splice(i,1);const l=m.link;m.link=null;m.gone=true;if(l){l.onclose=null;if(why)l.send({t:'kick',why});setTimeout(()=>l.close(),600)}
  if(this.pub.state==='game')FLOW.onQuit(this,m);FLOW.onLeft(this,m,why);this.sync()}
 /* leader controls */
 seat(m){const n=t=>this.members.filter(x=>x!==m&&x.team===t).length,s=this.pub.size;m.team=n(1)<s&&n(1)<=n(0)?1:n(0)<s?0:n(1)<s?1:-1}
 setSize(n){if(this.pub.size===n)return;this.pub.size=n;for(const t of [0,1]){const l=this.members.filter(m=>m.team===t);l.slice(n).forEach(m=>m.team=-1)}if(n>1)this.members.filter(m=>m.team<0).forEach(m=>this.seat(m));this.sync()}
 setTeam(pid,t){const m=this.members.find(x=>x.pid===pid);if(!m||m.team===t)return;if(t>=0){const l=this.members.filter(x=>x.team===t);if(l.length>=this.pub.size)l[l.length-1].team=m.team}m.team=t;this.sync()}
 kick(pid){const m=this.members.find(x=>x.pid===pid);if(m&&pid!==this.you)this.remove(m,'kicked')}
 /* client side */
 attach(l){this.link=l;l.onbin=b=>NG.snap(this,b);this.lostAt=0;l.onclose=()=>{if(this.link===l&&!this.closed)this.retry()};l.listen(d=>this.fromHost(d))}
 fromHost(d){switch(d.t){case'room':this.pub=cleanPub(d.pub);FLOW.onRoom(this);break;case'kick':this.end(String(d.why));break;case'closed':this.end('closed');break;
   case'start':FLOW.onStart(this,d.cfg);break;case'ev':NG.events(this,d.e);break;case'end':FLOW.onEnd(this,d.res);break;case'mmgo':MM.follow(this,d);break;case'mmstop':if(Net.match&&Net.match.pub.state!=='game')Net.match.close();break;case'emo':FLOW.onEmote(this,String(d.pid),num(d.k,0,5,0)|0);break}}
 async retry(){this.link=null;this.lostAt=now();FLOW.onDrop(this);let why='lost';
  while(!this.closed&&now()-this.lostAt<NETCFG.grace){try{const l=await Net.connect(this.hostId,5000);if(this.closed){l.close();return}
     const ok=await new Promise(r=>{const to=setTimeout(()=>r('timeout'),4000);l.listen(d=>{if(d.t==='welcome'){clearTimeout(to);this.pub=cleanPub(d.pub);r(true)}else if(d.t==='no'){clearTimeout(to);r(d.why)}});l.send({t:'hello',v:NETCFG.ver,rid:this.rid,prof:myProfile()})});
     if(ok===true){this.attach(l);FLOW.onBack(this,null);return}l.close();if(ok!=='timeout'){why='hostgone';break}}
    catch(e){why=e.code==='gone'?'hostgone':e.code==='offline'?'offline':'lost';if(e.code==='gone'&&now()-this.lostAt>5)break;await sleep(900)}}
  if(!this.closed)this.end(why)}
 ready(v){if(this.host)return;this.link&&this.link.send({t:'ready',v})}
 emote(k){if(this.host){this.cast({t:'emo',pid:this.you,k});FLOW.onEmote(this,this.you,k)}else this.link&&this.link.send({t:'emo',k})}
 refresh(){if(this.closed)return;if(this.host){this.members[0].prof=myProfile();this.pub.court=S.eq.court||'c_wood';this.sync()}else this.link&&this.link.send({t:'prof',prof:myProfile()})}
 end(why){if(this.closed)return;this.shut();FLOW.onRoomEnd(this,why)}
 shut(){this.closed=true;clearInterval(this.iv);if(this.beacon){this.beacon.close();this.beacon=null}delete Net.hosted[this.rid];if(Net.room===this)Net.room=null;if(Net.match===this)Net.match=null}
 close(){if(this.closed)return;if(this.host){this.cast({t:'closed'});const ls=this.members.map(m=>m.link).filter(Boolean);ls.forEach(l=>{l.onclose=null});setTimeout(()=>ls.forEach(l=>l.close()),700)}
  else if(this.link){const l=this.link;l.onclose=null;l.send({t:'bye'});setTimeout(()=>l.close(),600)}this.shut()}
}

/* ================= MATCHMAKING =================
   Each queue (quickplay/ranked, 1v1/2v2) has a few numbered beacons. You try to claim the first one.
   If it is free you are hosting and wait there. If it is taken, somebody is already waiting: ask to join.
   Ranked prefers similar ratings and widens quickly. After NETCFG.fill seconds the open spots are filled
   by the game, so a queue never leaves anyone standing around. */
const MM={on:false,kind:'q',size:1,t0:0,gen:0,party:null,
 get need(){return this.size*2},get wait(){return this.on?now()-this.t0:0},
 rating(){return this.size>1?S.rk[2].rp:S.rk[1].rp},
 slot(i){return NETCFG.prefix+'M-'+this.kind+this.size+'-'+i},
 start(kind,size,party){this.stop();this.on=true;this.kind=kind;this.size=size;this.party=party||null;this.t0=now();if(party){party.pub.mm={kind,size};party.sync()}this.run(++this.gen)},
 done(){this.gen++;this.on=false;if(this.party){this.party.pub.mm=null;if(!this.party.closed)this.party.sync();this.party=null}},
 stop(){this.gen++;this.on=false;const m=Net.match;if(m&&m.pub.state!=='game')m.close();if(this.party){this.party.cast({t:'mmstop'});this.party.pub.mm=null;if(!this.party.closed)this.party.sync()}this.party=null},
 again(){if(this.on)this.run(++this.gen)},
 n(){return this.party?this.party.members.length:1},
 async run(g){const live=()=>this.on&&g===this.gen;
  while(live()){
   try{await Net.up();let r=null;
    for(let i=0;i<NETCFG.slots&&!r;i++){r=await this.open(i,live);if(!live()){if(r)r.close();return}if(r)r.slot=i;else if(await this.askSlot(i,live))return;if(!live())return}
    if(!r){await sleep(1200);continue}
    // hosting: keep trying to merge into an earlier slot while I'm the only one here
    const alone=()=>live()&&Net.match===r&&r.pub.state==='lobby'&&r.members.length<=this.n()&&!Object.keys(r.resv).length;
    while(live()&&Net.match===r){await sleep(1800+Math.random()*1200);if(r.slot>0&&alone())for(let i=0;i<r.slot;i++)if(await this.askSlot(i,alone,r))return}
    return}
   catch(e){if(!live())return;FLOW.mmNote('');await sleep(1500)}}},
 async askSlot(i,live,mine){const tok=rid(10);let a;try{a=await Net.ask(this.slot(i),{n:this.n(),r:this.rating(),w:Math.round(this.wait),tok},5500)}catch(e){if(e.code==='offline')throw e;return false}
  if(!live()||a.t!=='go')return false;
  try{if(this.party)this.party.cast({t:'mmgo',host:a.host,rid:a.rid,tok});const r=await Net.enter(String(a.host),String(a.rid),tok);if(!live()){r.close();return false}if(mine)mine.close();Net.match=r;FLOW.onRoom(r);return true}catch(e){if(e.code==='offline')throw e;return false}},
 async open(i,live){const size=this.size,kind=this.kind,tok=this.tok=rid(10),r=new Room({rid:'M'+rid(12),kind:'match',mode:kind,size,cap:size*2,tok});r.pub.court=kind==='r'?'c_wood':r.pub.court;
  try{r.beacon=await openBeacon(this.slot(i),q=>{const n=clamp(Math.round(+q.n)||1,1,5);if(q.v!==NETCFG.ver)return{t:'no',why:'version'};if(r.closed||r.pub.state!=='lobby'||n>size||r.seatsTaken()+n>r.cap)return{t:'no',why:'full'};
    if(kind==='r'&&Math.abs(num(q.r,0,99999,0)-this.rating())>200+90*Math.max(num(q.w,0,999,0),this.wait))return{t:'no',why:'rating'};r.reserve(String(q.tok).slice(0,12),n);return{t:'go',host:Net.id,rid:r.rid}})}
  catch(e){r.close();if(e.code==='taken')return null;throw e}
  if(!live()){r.close();return null}
  Net.match=r;if(this.n()>1){r.resv[tok]={n:this.n()-1,full:this.n()-1,exp:now()+12,own:true};this.party.cast({t:'mmgo',host:Net.id,rid:r.rid,tok})}FLOW.onRoom(r);return r},
 // a friend in my lobby follows the leader into the match room
 async follow(lobby,d){if(lobby!==Net.room)return;try{if(Net.match)Net.match.close();const r=await Net.enter(String(d.host),String(d.rid),String(d.tok));Net.match=r;FLOW.onRoom(r)}catch(e){}}
};
// keep parties together, then balance solo players by rating
function makeTeams(r){const s=r.pub.size,g={},all=[...r.members,...r.fill];all.forEach((m,i)=>{const k=m.tok||'s'+i;(g[k]=g[k]||[]).push(m)});
 if(s===1){all.forEach((m,i)=>m.team=i%2);return}const rt=m=>m.prof.r2,gs=Object.values(g),duo=gs.filter(x=>x.length===2),solo=gs.filter(x=>x.length!==2).flat().sort((a,b)=>rt(b)-rt(a));
 if(s>2){const t=[[],[]],gsz=Object.values(g).sort((a,b)=>b.length-a.length||rt(b[0])-rt(a[0])),sum=i=>t[i].reduce((a,m)=>a+rt(m),0),put=(m,i)=>{m.team=i;t[i].push(m)};
  for(const x of gsz){const room=[0,1].filter(i=>s-t[i].length>=x.length);if(x.length>1&&room.length){const i=room.length<2?room[0]:t[0].length<=t[1].length?0:1;x.forEach(m=>put(m,i))}else for(const m of x){const r0=[0,1].filter(i=>t[i].length<s);put(m,r0.length<2?r0[0]:t[0].length!==t[1].length?(t[0].length<t[1].length?0:1):sum(0)<=sum(1)?0:1)}}return}
 if(duo.length){duo.forEach((d,i)=>d.forEach(m=>m.team=i%2));solo.forEach(m=>m.team=1)}else solo.forEach((m,i)=>m.team=i===0||i===3?0:1)}
