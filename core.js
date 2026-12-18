'use strict';
/* Hardwood Kings: data, saves, audio, court and player drawing */
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const clamp=(v,a,b)=>v<a?a:v>b?b:v, rnd=(a,b)=>a+Math.random()*(b-a), pick=a=>a[Math.random()*a.length|0];
const gauss=()=>(Math.random()+Math.random()+Math.random()-1.5)*2;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// the hoop being attacked right now. On the half court it never moves, in full court 5v5 it flips with possession
let HX=25,HY=5.25,FULL=false,HD=1;const RIM=10,FL=94;
// plays, spots and lines are written once for the half court. spot() places them at the active hoop, hc() goes back
const spot=(x,y)=>!FULL?[x,y]:HD>0?[FL-y,x]:[y,x],hc=(x,y)=>!FULL?[x,y]:HD>0?[y,FL-x]:[y,x],dirAt=(vx,vy)=>!FULL?[vx,vy]:HD>0?[-vy,vx]:[vy,vx];

/* ================= DATA ================= */
const ATTRS=[['three','3PT Shot','SHOOTING'],['mid','Mid-Range','SHOOTING'],['layup','Layup','FINISHING'],['dunk','Dunk','FINISHING'],['handle','Ball Handle','PLAYMAKING'],['speed','Speed','PLAYMAKING'],['perD','Perimeter D','DEFENSE'],['steal','Steal','DEFENSE'],['block','Block','DEFENSE'],['reb','Rebound','DEFENSE']];
const MINA=25, TOTAL=700;
const SKINS=['#ffdbac','#f1c27d','#e0ac69','#c68642','#8d5524','#5c3a1e'];
const BADGES=[
 ['deadeye','Deadeye','three',85,'Contests shrink your green window less'],
 ['limitless','Limitless Range','three',93,'Deep range out to 31 ft'],
 ['midmaestro','Mid Maestro','mid',88,'Bigger green window on mid-range shots'],
 ['acrobat','Acrobat','layup',85,'Layups ignore most of the contest'],
 ['posterizer','Posterizer','dunk',85,'Dunks are much harder to block'],
 ['ankle','Ankle Breaker','handle',85,'Better chance to break ankles'],
 ['blur','Blur','speed',88,'Faster sprint'],
 ['clamps','Clamps','perD',85,'Your contests count for more'],
 ['pickpocket','Pickpocket','steal',85,'Better steal chance'],
 ['guardian','Rim Guardian','block',85,'Bigger block chance'],
 ['glass','Glass Cleaner','reb',85,'Longer rebound reach']];
const PRESETS={
 sharp:{w:{three:10,mid:8,handle:6,speed:5,layup:3,perD:3,steal:3,dunk:1,block:1,reb:1},h:75,ws:1,wt:185},
 slash:{w:{layup:9,dunk:9,speed:7,handle:6,mid:3,three:2,perD:3,steal:2,block:2,reb:3},h:78,ws:3,wt:205},
 play:{w:{handle:10,speed:8,mid:6,three:6,layup:5,steal:4,perD:3,dunk:2,block:1,reb:1},h:74,ws:2,wt:180},
 lock:{w:{perD:10,steal:9,speed:6,block:5,reb:4,three:4,layup:3,handle:3,mid:2,dunk:2},h:79,ws:6,wt:215},
 big:{w:{block:10,reb:10,dunk:8,layup:5,perD:4,mid:3,steal:2,three:1,handle:1,speed:2},h:84,ws:5,wt:255},
 bal:{w:{three:6,mid:6,layup:6,dunk:4,handle:5,speed:5,perD:6,steal:5,block:4,reb:4},h:78,ws:3,wt:205}};
const TO=21;   // official rule: every match is first to 21
const TIERS=[['Rookie',0,'#8c8c8c'],['Bronze',100,'#cd7f32'],['Silver',250,'#c0c7d0'],['Gold',450,'#ffcc33'],['Platinum',700,'#4fd1c5'],['Diamond',1000,'#6cb8ff'],['Elite',1350,'#c06bff'],['Legend',1750,'#ff5a3c']];
const RAR={common:'#9aa3ad',rare:'#3d8bff',epic:'#b35cff',legendary:'#ff8a1f'};
const CATS=[['jersey','Jerseys'],['shoes','Shoes'],['hair','Hair'],['acc','Headwear'],['eyes','Eyewear'],['face','Face'],['neck','Chains'],['sleeve','Sleeves'],['wrist','Arm gear'],['legs','Leg gear'],['tat','Tattoos'],['ball','Ball skins'],['celeb','Celebrations'],['trail','Ball trails'],['green','Green effects'],['court','Courts'],['title','Titles']];
// [cat,id,name,price,rarity,data,req]
const COS=[
 ['jersey','j_red','Crimson Home',0,'common',{a:'#c8262e',b:'#ffffff',s:'#b01f27'}],
 ['jersey','j_blue','Royal Away',0,'common',{a:'#1f4fd1',b:'#f5c518',s:'#1a43b3'}],
 ['jersey','j_white','Classic White',0,'common',{a:'#f2f2f2',b:'#1a1a1a',s:'#e6e6e6'}],
 ['jersey','j_black','Blackout',800,'rare',{a:'#18181b',b:'#ff7a1a',s:'#111114'}],
 ['jersey','j_teal','Tidewater',800,'rare',{a:'#0f8b8d',b:'#ffd166',s:'#0b6466'}],
 ['jersey','j_purple','Twilight',1200,'rare',{a:'#5b2a86',b:'#f7b801',s:'#3c1a5b'}],
 ['jersey','j_story','Pine St. Throwback',-1,'rare',{a:'#2e6b3a',b:'#f3e9d2',s:'#24542e'},['story',1]],
 ['jersey','j_gold','Gold Rush',3000,'epic',{a:'#d4a017',b:'#1a1a1a',s:'#b8860b'}],
 ['jersey','j_neon','Neon Nights',3500,'epic',{a:'#121212',b:'#39ff14',s:'#121212',glow:'#39ff14'}],
 ['jersey','j_molten','Molten Core',8000,'legendary',{a:'#2a0a00',b:'#ff5a00',s:'#2a0a00',glow:'#ff5a00'}],
 ['shoes','s_white','Clean Whites',0,'common',{c:'#f4f4f4',so:'#cfcfcf'}],
 ['shoes','s_black','Triple Black',0,'common',{c:'#1a1a1a',so:'#333'}],
 ['shoes','s_red','Fire Reds',600,'rare',{c:'#d62828',so:'#ffffff'}],
 ['shoes','s_volt','Volt',900,'rare',{c:'#c6ff00',so:'#222'}],
 ['shoes','s_story','Combine Runners',-1,'rare',{c:'#ff7a1a',so:'#111'},['story',5]],
 ['shoes','s_ice','Icy Soles',1500,'epic',{c:'#e8f6ff',so:'#7fd6ff'}],
 ['shoes','s_galaxy','Nebula',2500,'epic',{c:'#3b1f6b',so:'#ff6bd6'}],
 ['shoes','s_gold','Gilded',4000,'legendary',{c:'#ffcc33',so:'#fff6cc',glow:'#ffcc33'}],
 ['hair','h_bald','Clean Shave',0,'common',{s:'bald'}],
 ['hair','h_buzz','Buzz Cut',0,'common',{s:'buzz',c:'#1b1b1b'}],
 ['hair','h_short','Short Cut',0,'common',{s:'short',c:'#1b1b1b'}],
 ['hair','h_afro','Big Fro',500,'rare',{s:'afro',c:'#141414'}],
 ['hair','h_mohawk','Mohawk',700,'rare',{s:'mohawk',c:'#1b1b1b'}],
 ['hair','h_braids','Cornrows',700,'rare',{s:'braids',c:'#141414'}],
 ['hair','h_long','Man Bun',800,'rare',{s:'long',c:'#3a2414'}],
 ['hair','h_flat','Flat Top',900,'rare',{s:'flat',c:'#141414'}],
 ['hair','h_plat','Platinum Buzz',1800,'epic',{s:'buzz',c:'#f3f0e0'}],
 ['hair','h_fluffy','Fluffy Curls',900,'rare',{s:'fluffy',c:'#7a4a26'}],
 ['hair','h_fluffyb','Blonde Fluffy Curls',1600,'epic',{s:'fluffy',c:'#d9ae5a'}],
 ['hair','h_fluffyk','Black Fluffy Curls',900,'rare',{s:'fluffy',c:'#1b1714'}],
 ['hair','h_blue','Blue Fro',2200,'epic',{s:'afro',c:'#2f6bff'}],
 ['hair','h_fire','Fire Hawk',3000,'epic',{s:'mohawk',c:'#ff5a1f'}],
 ['acc','a_none','None',0,'common',{}],
 ['acc','a_hbw','White Headband',0,'common',{c:'#ffffff'}],
 ['acc','a_hbk','Black Headband',300,'common',{c:'#111111'}],
 ['acc','a_hbr','Red Headband',400,'rare',{c:'#e02424'}],
 ['acc','a_gog','Sport Goggles',1200,'epic',{gog:1}],
 ['acc','a_hbg','Gold Headband',2000,'epic',{c:'#ffcc33'}],
 ['acc','a_crown','The Crown',6000,'legendary',{crown:1}],
 ['sleeve','sl_none','None',0,'common',{}],
 ['sleeve','sl_black','Black Sleeve',300,'common',{c:'#111111'}],
 ['sleeve','sl_white','White Sleeve',300,'common',{c:'#f4f4f4'}],
 ['sleeve','sl_both','Double Black',600,'rare',{c:'#111111',both:1}],
 ['sleeve','sl_team','Team Sleeves',900,'rare',{c:'team',both:1}],
 ['sleeve','sl_neon','Neon Sleeves',1500,'epic',{c:'#39ff14',both:1}],
 ['trail','t_none','None',0,'common',{}],
 ['trail','t_fire','Fireball',2000,'epic',{t:'fire'}],
 ['trail','t_ice','Frostbite',2000,'epic',{t:'ice'}],
 ['trail','t_rainbow','Prism',3500,'epic',{t:'rainbow'}],
 ['trail','t_star','Stardust',5000,'legendary',{t:'star'}],
 ['green','g_classic','Classic Green',0,'common',{g:'classic'}],
 ['green','g_fw','Fireworks',1500,'rare',{g:'fireworks'}],
 ['green','g_bolt','Lightning',2500,'epic',{g:'lightning'}],
 ['green','g_cash','Make It Rain',5000,'legendary',{g:'money'}],
 ['court','c_wood','Classic Hardwood',0,'common',{c:'wood'}],
 ['court','c_park','Pine St. Park',0,'common',{c:'park'}],
 ['court','c_beach','Boardwalk',1500,'rare',{c:'beach'}],
 ['court','c_roof','Rooftop',2000,'epic',{c:'roof'}],
 ['court','c_neon','Neon Grid',2500,'epic',{c:'neon'}],
 ['court','c_arena','Grand Arena',-1,'legendary',{c:'arena'},['story',7]],
 ['title','ti_rookie','Rookie',0,'common',{}],
 ['title','ti_hooper','Certified Hooper',500,'common',{}],
 ['title','ti_bucket','Bucket Getter',1000,'rare',{}],
 ['title','ti_lock','Lockdown',1000,'rare',{}],
 ['title','ti_splash','Splash Artist',1500,'rare',{}],
 ['title','ti_ankle','Ankle Collector',-1,'epic',{},['ankles',10]],
 ['title','ti_gold','Gold Grinder',-1,'rare',{},['rp',450]],
 ['title','ti_dia','Diamond Hands',-1,'epic',{},['rp',1000]],
 ['title','ti_legend','Living Legend',-1,'legendary',{},['rp',1750]],
 ['title','ti_story','The Chosen One',-1,'legendary',{},['story',7]]];
/* ---------- generated catalog: hundreds of extra cosmetics ---------- */
(()=>{const add=(cat,id,name,price,rar,d,req)=>COS.push(req?[cat,id,name,price,rar,d,req]:[cat,id,name,price,rar,d]);
 const CL=[['Crimson','#c8262e'],['Royal','#1f4fd1'],['Snow','#f2f2f2'],['Onyx','#17171a'],['Ember','#ff6a13'],['Gold','#e0a82e'],['Forest','#1f6f3a'],['Teal','#0f8b8d'],['Violet','#6a2fa0'],['Rose','#e85d9a'],['Sky','#4cb3ff'],['Lime','#9be31a'],['Maroon','#6b1420'],['Navy','#13254f'],['Silver','#a9b1bb'],['Sand','#d8c49a'],['Coral','#ff7f6b'],['Mint','#7de3b8']];
 const PR={common:[300,600],rare:[800,1500],epic:[2000,3600],legendary:[6000,10000]};
 let k=0;const cost=r=>{const [a,b]=PR[r];k++;return Math.round((a+(b-a)*((k*37)%11)/10)/50)*50};
 const shade=(h,f)=>{const n=parseInt(h.slice(1),16);let r=n>>16,g=(n>>8)&255,b=n&255;r=Math.min(255,Math.round(r*f));g=Math.min(255,Math.round(g*f));b=Math.min(255,Math.round(b*f));return'#'+((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1)};
 // --- jerseys: colorways ---
 const ED=['Home','Away','Alt','City','Classic','Retro'];
 CL.forEach(([n,c],i)=>{const t=CL[(i*5+2)%18];if(t[1]===c)return;add('jersey','jg'+i,`${n} ${ED[i%6]}`,cost(i%3?'common':'rare'),i%3?'common':'rare',{a:c,b:t[1],s:shade(c,.85)})});
 CL.slice(0,12).forEach(([n,c],i)=>{const t=i%2?'#f2f2f2':'#141414';add('jersey','jw'+i,`${n} ${i%2?'Clean':'Shadow'}`,cost('common'),'common',{a:c,b:t,s:c})});
 // --- jerseys: patterns ---
 const PATS=[['stripes','Pinstripe','rare'],['camo','Camo','epic'],['tiedye','Tie-Dye','epic'],['checker','Checker','epic'],['flames','Flame','epic'],['gradient','Fade','rare'],['galaxy','Galaxy','legendary'],['split','Split','rare']];
 PATS.forEach(([pat,pn,r],pi)=>{for(let j=0;j<3;j++){const a=CL[(pi*3+j*5)%18],b=CL[(pi*3+j*5+7)%18];add('jersey',`jp_${pat}${j}`,`${a[0]} ${pn}`,cost(r),r,{a:a[1],b:'#f2f2f2',s:shade(a[1],.8),pat,c2:b[1]})}});
 add('jersey','jx_diamond','Diamond Cut',9500,'legendary',{a:'#bfe9ff',b:'#ffffff',s:'#8fc7e8',pat:'checker',c2:'#e6f7ff',glow:'#bfe9ff'});
 add('jersey','jx_lava','Lava Flow',9000,'legendary',{a:'#1a0500',b:'#ffb020',s:'#1a0500',pat:'flames',c2:'#ff4d00',glow:'#ff4d00'});
 // --- shoes ---
 CL.forEach(([n,c],i)=>add('shoes','sg'+i,`${n} Lows`,cost('common'),'common',{c,so:i%2?'#f4f4f4':'#222'}));
 CL.slice(0,14).forEach(([n,c],i)=>add('shoes','sh'+i,`${n} Highs`,cost('rare'),'rare',{c,so:'#f4f4f4',hi:1,acc:CL[(i+6)%18][1]}));
 [['Volt Glow','#c6ff00'],['Ice Glow','#7fd6ff'],['Pink Glow','#ff6bd6'],['Inferno','#ff5a00'],['Toxic','#39ff14'],['Ultraviolet','#a35cff']].forEach(([n,c],i)=>add('shoes','sx'+i,n,cost('epic'),'epic',{c:'#141414',so:c,glow:c,hi:i%2}));
 add('shoes','sx_chrome','Chrome Plated',7500,'legendary',{c:'#d9dde3',so:'#ffffff',glow:'#ffffff',hi:1});
 add('shoes','sx_cosmic','Cosmic Highs',8500,'legendary',{c:'#2a1260',so:'#ff6bd6',glow:'#7fd6ff',hi:1,acc:'#ffd23f'});
 // --- hair: every style in every color ---
 const HS=[['buzz','Buzz'],['short','Short Cut'],['afro','Fro'],['mohawk','Mohawk'],['braids','Cornrows'],['long','Man Bun'],['flat','Flat Top'],['twists','Twists'],['locs','Locs'],['curls','Curls'],['frosted','Frosted Tips']];
 const HC=[['Black','#141414','common'],['Dark Brown','#3a2414','common'],['Brown','#6b4423','common'],['Blonde','#e8c46a','rare'],['Platinum','#f3f0e0','rare'],['Ginger','#b33a1a','rare'],['Electric Blue','#2f6bff','epic'],['Bubblegum','#ff6bb5','epic'],['Slime','#2fbf5a','epic'],['Grape','#7a3cff','epic']];
 HS.forEach(([st,sn])=>HC.forEach(([cn,c,r],ci)=>{if(COS.some(x=>x[0]==='hair'&&x[5].s===st&&x[5].c===c))return;const rr=(['afro','locs','twists','curls','frosted'].includes(st)&&r==='common')?'rare':r;add('hair',`hg_${st}_${ci}`,`${cn} ${sn}`,cost(rr),rr,{s:st,c,c2:st==='frosted'?'#f3e7b0':null})}));
 // --- headwear ---
 CL.forEach(([n,c],i)=>{if(i<4)return;add('acc','ahb'+i,`${n} Headband`,cost('common'),'common',{c})});
 CL.slice(0,10).forEach(([n,c],i)=>add('acc','anh'+i,`${n} Ninja Band`,cost('rare'),'rare',{k:'nh',c}));
 CL.slice(0,12).forEach(([n,c],i)=>add('acc','adr'+i,`${n} Durag`,cost(i<4?'rare':'epic'),i<4?'rare':'epic',{k:'dr',c}));
 CL.slice(0,8).forEach(([n,c],i)=>add('acc','abn'+i,`${n} Beanie`,cost('rare'),'rare',{k:'bn',c,c2:CL[(i+9)%18][1]}));
 CL.slice(4,12).forEach(([n,c],i)=>add('acc','abd'+i,`${n} Bandana`,cost('rare'),'rare',{k:'bd',c}));
 [['halo','Halo','epic'],['horns','Devil Horns','epic'],['cat','Cat Ears','epic'],['party','Party Hat','rare'],['viking','Viking Helm','legendary'],['prop','Propeller Cap','epic'],['flower','Flower Crown','rare'],['antenna','Alien Antennae','epic'],['chef','Chef Hat','rare'],['tiara','Sparkle Tiara','legendary']].forEach(([kk,n,r])=>add('acc','ax_'+kk,n,cost(r),r,{k:kk,c:'#ffcc33'}));
 // --- eyewear ---
 add('eyes','ey_none','None',0,'common',{});
 [['Classic','#141414'],['Hot Pink','#ff4fa3'],['Neon','#39ff14'],['Gold Rim','#ffcc33'],['Sky','#4cb3ff'],['Clear','#d9dde3']].forEach(([n,c],i)=>add('eyes','eyg'+i,`${n} Googly Eyes`,cost('epic'),'epic',{k:'googly',c}));
 add('eyes','eyg_mega','Mega Googly Eyes',8000,'legendary',{k:'googly',c:'#ff7a1a',big:1});
 [['Midnight','#111','#111'],['Gold Mirror','#ffcc33','#ffd86b'],['Red Tint','#222','#c8262e'],['Blue Mirror','#222','#3d8bff'],['White Frame','#f2f2f2','#222'],['Rose','#e85d9a','#5a1630']].forEach(([n,f,l],i)=>add('eyes','eys'+i,`${n} Shades`,cost('rare'),'rare',{k:'shades',c:f,l}));
 [['Wire','#a9b1bb'],['Gold','#e0a82e'],['Tortoise','#7a4a26'],['Black','#141414']].forEach(([n,c],i)=>add('eyes','eyr'+i,`${n} Round Specs`,cost('common'),'common',{k:'round',c}));
 [['Clear','#bfe9ff'],['Amber','#ffb020'],['Smoke','#555'],['Ice','#7fd6ff'],['Toxic','#39ff14']].forEach(([n,c],i)=>add('eyes','eyp'+i,`${n} Sport Goggles`,cost('rare'),'rare',{k:'sport',c}));
 [['Sunset','#ff7a1a','#ff2bd6'],['Ocean','#33f0ff','#1f4fd1'],['Toxic','#c6ff00','#2fbf5a'],['Chrome','#ffffff','#a9b1bb']].forEach(([n,a,b],i)=>add('eyes','eyv'+i,`${n} Visor`,cost('epic'),'epic',{k:'visor',c:a,c2:b}));
 [['Red','#ff2a4a'],['Pink','#ff6bd6'],['Gold','#ffcc33']].forEach(([n,c],i)=>add('eyes','eyh'+i,`${n} Heart Glasses`,cost('epic'),'epic',{k:'heart',c}));
 [['Gold','#ffcc33'],['Silver','#d9dde3'],['Pink','#ff6bd6']].forEach(([n,c],i)=>add('eyes','eyt'+i,`${n} Star Glasses`,cost('epic'),'epic',{k:'star',c}));
 add('eyes','ey_pixel','Pixel Shades',7000,'legendary',{k:'pixel',c:'#000'});
 add('eyes','ey_mono','Gold Monocle',3200,'epic',{k:'mono',c:'#e0a82e'});
 add('eyes','ey_3d','Retro 3D Glasses',1200,'rare',{k:'3d',c:'#f2f2f2'});
 add('eyes','ey_laser','Laser Eyes',9500,'legendary',{k:'laser',c:'#ff2a2a'});
 add('eyes','ey_laserb','Blue Laser Eyes',9500,'legendary',{k:'laser',c:'#33c3ff'});
 // --- face ---
 add('face','fc_none','None',0,'common',{});
 const BC=[['Black','#141414'],['Brown','#3a2414'],['Blonde','#c9a24a'],['Gray','#9a9a9a'],['Ginger','#9c3318']];
 [['stubble','Stubble','common'],['goatee','Goatee','common'],['stache','Mustache','common'],['chin','Chin Strap','rare'],['full','Full Beard','rare'],['big','Big Beard','epic']].forEach(([kk,n,r])=>BC.forEach(([cn,c],i)=>add('face',`fb_${kk}${i}`,`${cn} ${n}`,cost(r),r,{k:kk,c})));
 CL.slice(0,8).forEach(([n,c],i)=>add('face','fmg'+i,`${n} Mouthguard`,cost('rare'),'rare',{k:'mg',c}));
 add('face','fc_eb','Eye Black',400,'common',{k:'eb'});add('face','fc_eb2','Eye Black Stripes',600,'common',{k:'eb',two:1});
 [['Crimson & White','#c8262e','#f2f2f2'],['Royal & Gold','#1f4fd1','#ffcc33'],['Neon','#39ff14','#ff2bd6'],['Ember','#ff6a13','#141414']].forEach(([n,a,b],i)=>add('face','fp'+i,`${n} Face Paint`,cost('epic'),'epic',{k:'paint',c:a,c2:b}));
 add('face','fc_nose','Nose Strip',300,'common',{k:'nose'});add('face','fc_band','Cheek Bandage',350,'common',{k:'band'});
 // --- chains ---
 add('neck','nk_none','None',0,'common',{});
 [['Gold Chain','#ffcc33',0,'rare'],['Silver Chain','#d9dde3',0,'rare'],['Rose Gold Chain','#f2a98f',0,'rare'],['Gold Star Pendant','#ffcc33','star','epic'],['Silver HK Pendant','#d9dde3','hk','epic'],['Gold Crown Pendant','#ffcc33','crown','epic'],['Iced Out Chain','#e6f7ff','ice','legendary'],['Iced HK Pendant','#e6f7ff','hk','legendary']].forEach(([n,c,pd,r],i)=>add('neck','nk'+i,n,cost(r),r,{k:'chain',c,p:pd,ice:pd==='ice'||r==='legendary'}));
 [['Red Beads','#e02424'],['Turquoise Beads','#33d1c4'],['Wood Beads','#8a5a33']].forEach(([n,c],i)=>add('neck','nkb'+i,n,cost('common'),'common',{k:'beads',c}));
 add('neck','nk_towel','Shoulder Towel',500,'common',{k:'towel',c:'#f2f2f2'});
 // --- arm gear ---
 add('wrist','wr_none','None',0,'common',{});
 CL.slice(0,10).forEach(([n,c],i)=>add('wrist','wr1_'+i,`${n} Wristband`,cost('common'),'common',{k:'wb',c}));
 CL.slice(0,8).forEach(([n,c],i)=>add('wrist','wr2_'+i,`${n} Double Wristbands`,cost('rare'),'rare',{k:'wb',c,both:1}));
 CL.slice(2,8).forEach(([n,c],i)=>add('wrist','wre'+i,`${n} Elbow Sleeve`,cost('rare'),'rare',{k:'elbow',c}));
 add('wrist','wr_tape','Finger Tape',300,'common',{k:'tape',c:'#f4f4f4'});add('wrist','wr_tape2','Black Finger Tape',350,'common',{k:'tape',c:'#222'});
 add('wrist','wr_rb','Rubber Bands',500,'rare',{k:'bands'});add('wrist','wr_gw','Gold Wristband',3000,'epic',{k:'wb',c:'#ffcc33',both:1,glow:'#ffcc33'});
 // --- leg gear ---
 add('legs','lg_none','None',0,'common',{});
 CL.slice(0,8).forEach(([n,c],i)=>add('legs','ls1_'+i,`${n} Leg Sleeve`,cost('common'),'common',{k:'sleeve',c}));
 CL.slice(0,8).forEach(([n,c],i)=>add('legs','ls2_'+i,`${n} Leg Sleeves (Both)`,cost('rare'),'rare',{k:'sleeve',c,both:1}));
 CL.slice(0,8).forEach(([n,c],i)=>add('legs','lt_'+i,`${n} Tights`,cost('rare'),'rare',{k:'tights',c}));
 [['Black Knee Pad','#141414',0],['White Knee Pad','#f2f2f2',0],['Black Knee Pads (Both)','#141414',1],['White Knee Pads (Both)','#f2f2f2',1]].forEach(([n,c,b],i)=>add('legs','lk'+i,n,cost('common'),'common',{k:'knee',c,both:b}));
 CL.slice(0,8).forEach(([n,c],i)=>add('legs','lsk'+i,`${n} High Socks`,cost('common'),'common',{k:'socks',c}));
 // --- tattoos ---
 add('tat','tt_none','None',0,'common',{});
 [['Tribal (Left Arm)','tribal',0],['Tribal (Both Arms)','tribal',1],['Script (Left Arm)','script',0],['Script (Both Arms)','script',1],['Stars (Both Arms)','stars',1],['Flames (Both Arms)','flames',1],['Full Sleeve (Left)','full',0],['Full Sleeves','full',1],['Rose (Left Arm)','rose',0]].forEach(([n,st,b],i)=>add('tat','tt'+i,n,cost(b?'epic':'rare'),b?'epic':'rare',{k:st,both:b}));
 // --- ball skins ---
 add('ball','bl_classic','Classic',0,'common',{a:'#ffb067',b:'#d2570f',s:'rgba(40,15,0,.75)'});
 [['Street Brown','#c58a5a','#7a4a26','rgba(20,10,0,.7)','common'],['Midnight','#4a4a55','#111','#ff7a1a','rare'],['Royal','#6fa0ff','#1f4fd1','#fff','rare'],['Crimson','#ff6b6b','#b01f27','#141414','rare'],['Pink Lemonade','#ffc0e0','#ff4fa3','#fff','rare'],['Mint','#c8ffe8','#3fc08a','#0b3d1f','rare'],
  ['Black & Gold','#3a3a3a','#0b0b0b','#ffcc33','epic'],['Gold','#fff1a8','#d4a017','#7a5a00','epic'],['Chrome','#ffffff','#8f99a6','#3a4250','epic'],['Neon','#d8ff5a','#39b000','#0b2a00','epic'],['Ice','#ffffff','#7fd6ff','#2b6b8f','epic']].forEach(([n,a,b,sm,r],i)=>add('ball','bl'+i,n,cost(r),r,{a,b,s:sm}));
 [['Retro Tri-Color','tri','epic'],['Rainbow','rainbow','legendary'],['Galaxy','galaxy','legendary'],['Lava','lava','legendary'],['Beach Ball','beach','epic'],['Pixel','pixel','legendary']].forEach(([n,kk,r],i)=>add('ball','blx_'+kk,n,cost(r),r,{k:kk,a:'#ffb067',b:'#d2570f',s:'rgba(40,15,0,.75)'}));
 // --- celebrations ---
 add('celeb','cb_none','None',0,'common',{});
 [['Flex','def','rare',null],['Shimmy','idle','rare','shimmy'],['Raise the Roof','up','rare',null],['Too Easy','up','common',null],['Ice Cold','idle','epic','ice'],['Point to the Sky','shoot','common',null],['Take a Bow','idle','rare','bow'],['Big Shot','up','epic','confetti'],['Arms Wide','def','common',null],['Calm Down','def','rare',null],['Make It Rain','up','legendary','money'],['Splash Zone','up','epic','splash'],['Shush','shoot','rare',null],['Heart Hands','up','epic','hearts'],['Salute','shoot','common',null],['Air Guitar','reach','epic','shimmy'],['The Robot','def','epic','robot'],['Fireworks Pop','up','legendary','fireworks']].forEach(([n,pose,r,fx],i)=>add('celeb','cb'+i,n,cost(r),r,{k:n,pose,fx}));
 // --- extra trails + green effects ---
 [['Hearts','hearts','epic'],['Confetti','confetti','epic'],['Bolt','bolt','epic'],['Smoke','smoke','rare'],['Golden','gold','legendary'],['Bubbles','bubbles','rare'],['Money Trail','money','legendary']].forEach(([n,t,r])=>add('trail','tx_'+t,n,cost(r),r,{t}));
 [['Confetti Blast','confetti','rare'],['Heart Burst','hearts','epic'],['Snowstorm','snow','epic'],['Inferno','flames','epic'],['Splash','splash','rare']].forEach(([n,g,r])=>add('green','gx_'+g,n,cost(r),r,{g}));
 // --- extra titles ---
 ['Ankle Taker','Glass Eater','Pull-Up Merchant','Lockdown Artist','Mr. Clutch','Bucket Machine','Gym Rat','Night Shift','Paint Patroller','Iso King','Swish Master','Dime Dropper','Rim Wrecker','Silent Assassin','Cold Blooded','Microwave','Hoop Scholar','Street Legend','Bag Holder','Court General'].forEach((n,i)=>add('title','tix'+i,n,cost(i%4===0?'epic':i%2?'rare':'common'),i%4===0?'epic':i%2?'rare':'common',{}));
})();
const CI={};COS.forEach(c=>CI[c[1]]={cat:c[0],id:c[1],name:c[2],price:c[3],rar:c[4],d:c[5],req:c[6]});
const reqTxt=r=>r[0]==='pass'?`${SETS[r[1]].n} season pass, tier ${r[2]}`:r[0]==='lvl'?`Reach level ${r[1]}`:r[0]==='mile'?`Finish the ${MILE.find(m=>m[0]===r[1])[1]} milestone`:r[0]==='story'?`Finish story chapter ${r[1]}`:r[0]==='rp'?`Reach ${r[1]} RP in ranked`:`Break ${r[1]} ankles`;
const reqMet=r=>r[0]==='pass'||r[0]==='mile'?false:r[0]==='lvl'?S.lvl>=r[1]:r[0]==='story'?S.story.done>=r[1]:r[0]==='rp'?Math.max(S.rk[1].best,S.rk[2].best,S.oldBest||0)>=r[1]:S.st.ankles>=r[1];

// Coach Elvanus: 5'3", furious, usually right
const COACH_E={name:'Coach Elvanus',h:63,num:'',skin:0,angry:1,cos:{jersey:{a:'#b3202a',b:'#ffffff',s:'#1b1e26'},shoes:{c:'#f4f4f4',so:'#cfcfcf'},hair:{s:'balding',c:'#8d8d8d'},face:{k:'stache',c:'#7c7c7c'},neck:{k:'whistle',c:'#ffffff'},sleeve:{c:'#b3202a',both:1},legs:{k:'tights',c:'#1b1e26'}}};
const CE='Coach Elvanus';
Object.defineProperty(PRESETS,'kooper',{enumerable:false,value:{w:{handle:10,three:10,speed:9,mid:8,steal:7,perD:7,layup:8,dunk:0,block:0,reb:3},h:69,ws:3,wt:165}});
const STORY=[
 {t:'Pine Street Pickup',court:'park',to:TO,diff:.08,opp:{name:'Big Marcus',soft:14,pre:'big',h:82,num:44,skin:4,cos:{jersey:'j_white',hair:'h_bald',shoes:'s_black'}},
  bonus:['threes',2,'Hit 2 threes'],coins:400,
  intro:[[CE,'You\'re LATE! I don\'t care that I never gave you a time! I\'m Coach Elvanus, and yes, I\'m down here. Look DOWN when I yell at you!'],['Big Marcus','Fresh face on my court? Go ahead, ball\'s yours. Won\'t matter.'],[CE,'He\'s big and he\'s slow! Drag him out to the arc and shoot over him! Why are you still standing here? MOVE!']],
  win:'You won? Fine. Your footwork made me want to eat my whistle. Same time tomorrow!'},
 {t:'Northside Tryouts',court:'wood',to:TO,diff:.3,opp:{name:'Dre Kingsley',pre:'sharp',h:75,num:3,skin:2,cos:{jersey:'j_blue',hair:'h_short',acc:'a_hbw'}},
  bonus:['steals',2,'Get 2 steals'],coins:500,
  intro:[[CE,'One spot left on varsity! ONE! And this Kingsley kid already ordered the jacket! That makes me SICK!'],['Dre Kingsley','I\'ve been starting since freshman year. You\'re a walk-on.'],[CE,'He can shoot! So get a HAND in his FACE! I\'m five foot three and I contest better than you!']],
  win:'You made varsity! Don\'t smile at me! Smiling is for seniors!'},
 {t:'AAU Summer Circuit',court:'beach',to:TO,diff:.42,opp:{name:'Tower Okafor',pre:'big',h:85,num:21,skin:5,cos:{jersey:'j_teal',hair:'h_flat',sleeve:'sl_both'}},
  bonus:['threes',3,'Hit 3 threes'],coins:600,
  intro:[[CE,'There\'s SAND in my shoes, there are SCOUTS on the railing, and I have had four coffees! Do NOT embarrass me!'],['Tower Okafor','Bring it in the paint. I collect shots.'],[CE,'You heard him! So STAY OUT of the paint! Make that skyscraper chase you!']],
  win:'A scout asked for your name! I spelled it for him! LOUDLY!'},
 {t:'Showcase Night',court:'neon',to:TO,diff:.55,opp:{name:'Leo Vance',pre:'sharp',h:77,num:30,skin:1,cos:{jersey:'j_purple',hair:'h_long',shoes:'s_volt'}},
  bonus:['oppMax',12,'Hold him to 12 or fewer'],coins:700,
  intro:[[CE,'Everybody came to see Leo Vance! They made him a BANNER! Do you know what they made me? They made me SIT in the BACK!'],['Leo Vance','Blink and I\'m already up three.'],[CE,'Crowd him! Breathe his air! If he gets one open look, you\'re running stairs until you\'re MY age!']],
  win:'A million views by morning! And I\'m in the background yelling in every single one of them! Good!'},
 {t:'The Combine',court:'wood',to:TO,diff:.58,opp:{name:'Jalen Cross',pre:'lock',h:79,num:9,skin:3,cos:{jersey:'j_black',hair:'h_braids',acc:'a_hbk'}},
  bonus:['greens',3,'Release 3 greens'],coins:800,
  intro:[[CE,'They measured my vertical on the way in! We are NOT going to talk about it! EVER!'],['Jalen Cross','I guard the best player in every gym I walk into. Today that\'s supposedly you.'],[CE,'He\'s all arms! Step back, make space, let it go on GREEN! Not yellow! I have seen enough YELLOW for one lifetime!']],
  win:'Ten spots up the board! I\'m not crying! Somebody is cutting onions in this gym and I will FIND them!'},
 {t:'Rooftop Legend',court:'roof',to:TO,diff:.7,opp:{name:'Ghost',pre:'slash',h:76,num:0,skin:4,cos:{jersey:'j_neon',hair:'h_mohawk',shoes:'s_galaxy',sleeve:'sl_neon'}},
  bonus:['ankles',1,'Break his ankles once'],coins:900,
  intro:[[CE,'Eleven flights of stairs! With THESE legs! Nobody has beaten Ghost up here in six years, and I did not climb all that to watch you LOSE!'],['Ghost','Your handles are cute. Let\'s see them when I\'m on you.'],[CE,'He leans! I saw him lean! Wait until he leans, THEN cross him! And stay away from the EDGE!']],
  win:'Rooftop\'s yours! Now somebody CARRY ME down those stairs!'},
 {t:'Draft Eve',court:'arena',to:TO,diff:.86,opp:{name:'King Kooper',pre:'kooper',h:69,num:1,skin:0,cos:{jersey:'j_gold',hair:'h_fluffy',shoes:'s_gold',acc:'a_crown'}},
  bonus:['threes',4,'Hit 4 threes'],coins:1500,
  intro:[[CE,'This is it. King Kooper. Five foot nine, number one, hair like a thundercloud, and he wears a CROWN! To a BASKETBALL GAME! And nobody can stop him!'],['King Kooper','Best player alive, and I\'m still the shortest guy in the photo. Bow now or bow later. Your call.'],[CE,'He shoots from anywhere and he never stops moving! Stay LOW, stay CLOSE, jump at EVERYTHING! And kid... I\'m proud of you. TELL ANYONE AND YOU\'RE CUT!']],
  win:'YOU BEAT THE KING! Tomorrow they call your name first! Now give me that crown! It FITS me!'}];

const DIFFS=[['Rookie',.15],['Pro',.35],['All-Star',.55],['Superstar',.75],['Legend',.93]];
const TAGA=['Swish','Dime','Glass','Clutch','Ankle','Buckets','Lob','Splash','Handles','Fade','Rim','Hoop','Cash','Brick','Drip','Jumper','Paint','Vert','Euro','Lefty'];
const TAGB=['God','King','Lord','Szn','Merchant','Wizard','Demon','Kid','Theory','Factory','Machine','Bandit','Reaper','Saint','Sauce','Boss','Hound','Ghost'];

/* ================= SAVE ================= */
const SKEY='hardwoodkings_v1';
function blankBuild(i){const a={};ATTRS.forEach(([k])=>a[k]=MINA);return{name:'Player '+(i+1),num:[3,23,8][i]??7,skin:2,h:78,ws:2,wt:200,a}}
// preset spreads, used for rivals and for the loaner player in the tutorial
function starterBuild(pre,name){const b=blankBuild(0);b.name=name||'Rookie';applyPreset(b,pre);return b}
const DEFKEYS={sh:'KeyJ',mv:'KeyK',ps:'KeyL',sp:'ShiftLeft'};
const rec0=()=>({rp:0,w:0,l:0,streak:0,best:0});
function fresh(){return{v:3,coins:2500,xp:0,lvl:1,builds:[null,null,null],name:'',first:false,active:0,
 owned:Object.fromEntries(COS.filter(c=>c[3]===0).map(c=>[c[1],1])),
 eq:{jersey:'j_red',shoes:'s_white',hair:'h_short',acc:'a_none',sleeve:'sl_none',trail:'t_none',green:'g_classic',court:'c_wood',title:'ti_rookie'},
 rk:{1:rec0(),2:rec0()},qk:{1:{w:0,l:0},2:{w:0,l:0},5:{w:0,l:0}},cpu:{w:0,l:0,skill:.16},oldBest:0,story:{done:0,bonus:{}},st:{g:0,w:0,pts:0,greens:0,ankles:0,ast:0},
 tut:false,tips:{},pend:null,lastMode:{kind:'q',size:1},daily:'',dch:null,
 sfx:true,vol:.8,comm:'text',replays:true,cam2d:true,shake:true,cb:false,dz:.25,tsize:1,keys:{...DEFKEYS},q:'high',fps:false,
 volF:1,volC:1,volU:1,volV:1,spT:false,edge:true,vib:true,lefty:false,topa:.85,camz:1.12,res:'auto',cap30:false,fx:'full',trails:true,cflash:true,refl:true,introS:true,
 tags:'all',stam:true,bchip:true,fbk:true,ptg:true,mtS:1,mtP:'auto',coach:true,hints:true,hudS:1,flashes:true,calm:false,tcol:'std',ping:true,emo:true,chN:'all',chS:true,chD:false,chSeen:0}}
let S;
const BKEY=SKEY+'_backup';
function load(){let raw=null;try{raw=localStorage.getItem(SKEY);S=JSON.parse(raw)}catch(e){S=null}
 // one spare copy per day. If the save is ever damaged, the spare is used instead of starting over
 try{const ok=o=>o&&o.v>=1&&o.v<=3&&o.st&&o.owned;if(ok(S)){const d=new Date().toDateString();if(localStorage.getItem(BKEY+'_day')!==d){localStorage.setItem(BKEY,raw);localStorage.setItem(BKEY+'_day',d)}}else{const b=JSON.parse(localStorage.getItem(BKEY));if(ok(b))S=b}}catch(e){}
 if(S&&S.v===1){S.builds=[null,null,null];S.active=0;S.v=2}
 if(S&&S.v===2){ // old saves: cosmetics, builds, story and stats carry over. Old RP was won against CPU, so it only counts toward unlocks
  S.oldBest=(S.rk&&S.rk.best)||0;S.rk={1:rec0(),2:rec0()};for(const k of ['dassist','fouls','stealCue','intro'])delete S[k];S.cpu={w:0,l:0,skill:clamp(.15+(S.st&&S.st.w||0)*.03,.15,.7)};S.v=3}
 if(!S||S.v!==3)S=fresh();
 const f=fresh();for(const k in f)if(S[k]===undefined)S[k]=f[k];
 S.st.ast=S.st.ast||0;if(!S.qk[5])S.qk[5]={w:0,l:0}}
function save(){try{localStorage.setItem(SKEY,JSON.stringify(S))}catch(e){}}

/* ================= BUILD MATH ================= */
function caps(b){const hN=(b.h-69)/18,w=b.ws,wt=(b.wt-165)/125;
 const c={three:99-hN*22-Math.max(0,w)*1.3,mid:99-hN*14-Math.max(0,w)*.8,layup:99-Math.abs(hN-.4)*16,dunk:58+hN*40+w*1.2,handle:99-hN*26,
  speed:99-hN*18-wt*16,perD:94+w*1.1-Math.abs(hN-.45)*22,steal:91+w*1.3-hN*12,block:48+hN*42+w*2.2,reb:52+hN*32+w*1.6+wt*12};
 for(const k in c)c[k]=Math.round(clamp(c[k],40,99));return c}
const sumA=a=>ATTRS.reduce((s,[k])=>s+(a[k]||0),0);
function fixBuild(b){const c=caps(b);ATTRS.forEach(([k])=>{b.a[k]=clamp(b.a[k]||MINA,MINA,c[k])});
 while(sumA(b.a)>TOTAL){let mk=null;ATTRS.forEach(([k])=>{if(b.a[k]>MINA&&(!mk||b.a[k]>b.a[mk]))mk=k});if(!mk)break;b.a[mk]--}}
function applyPreset(b,pre){const P=typeof pre==='string'?PRESETS[pre]:pre;if(!P){ATTRS.forEach(([k])=>b.a[k]=MINA);return}
 if(b._keepPhys!==true){b.h=P.h;b.ws=P.ws;b.wt=P.wt}
 const c=caps(b);ATTRS.forEach(([k])=>b.a[k]=MINA);let left=TOTAL-MINA*ATTRS.length;
 while(left>0){let best=null,bs=-1;for(const [k] of ATTRS){if(b.a[k]>=c[k])continue;const s=P.w[k]/(b.a[k]-18);if(s>bs){bs=s;best=k}}if(!best)break;b.a[best]++;left--}}
function ovr(a){return Math.round(40+59*clamp((sumA(a)-MINA*ATTRS.length)/(TOTAL-MINA*ATTRS.length),0,1))}
// all-around bonus: no rating under 55 is worth +7 to everything once the match starts
const allRound=a=>ATTRS.every(([k])=>a[k]>=55),matchA=a=>{const o={...a};if(allRound(a))for(const [k] of ATTRS)o[k]=Math.min(99,o[k]+7);return o};
const ready=b=>!!b&&sumA(b.a)>=TOTAL;
const ARCH={S:{S:'Pure Sniper',F:'Three-Level Scorer',P:'Pull-Up Artist',L:'3-and-D Wing',G:'Stretch Big'},
 F:{S:'Inside-Out Scorer',F:'Rim Wrecker',P:'Downhill Driver',L:'Two-Way Slasher',G:'Rim Runner'},
 P:{S:'Shot-Creating Maestro',F:'Paint Attacker',P:'Floor General',L:'Two-Way Floor General',G:'Point Forward'},
 L:{S:'Lockdown Marksman',F:'Hustle Slasher',P:'Ball Hawk',L:'Perimeter Pest',G:'Do-It-All Stopper'},
 G:{S:'Floor-Spacing Anchor',F:'Paint Beast',P:'Playmaking Big',L:'Defensive Anchor',G:'Glass Collector'}};
const GRP_COL={S:'#ffd23f',F:'#ff7a1a',P:'#4cc9ff',L:'#3ee07a',G:'#c06bff'};
function archGroups(a){return Object.entries({S:(a.three+a.mid)/2,F:(a.layup+a.dunk)/2,P:(a.handle+a.speed)/2,L:(a.perD+a.steal)/2,G:(a.block+a.reb)/2}).sort((x,y)=>y[1]-x[1])}
function archetype(a){const g=archGroups(a);if(g[0][1]-g[4][1]<6)return'All-Around Hooper';if(g[0][1]-g[1][1]>14)return ARCH[g[0][0]][g[0][0]];return ARCH[g[0][0]][g[1][0]]}
const archCol=a=>{const g=archGroups(a);return g[0][1]-g[4][1]<6?'#f6efe4':GRP_COL[g[0][0]]};
const posOf=h=>h<75?'Point Guard':h<78?'Shooting Guard':h<81?'Small Forward':h<83?'Power Forward':'Center';
// guard, wing or big: height decides, and a body that sits on the line goes by how it plays
function roleOf(b){const a=b.a,v=b.h+clamp(((a.block+a.reb)-(a.handle+a.three))*.03,-3,3);return v<77?'g':v<81?'w':'b'}
const htxt=h=>`${Math.floor(h/12)}'${h%12}"`;
function badgesOf(a){const o={};BADGES.forEach(([id,,k,t])=>{if(a[k]>=t)o[id]=1});return o}

/* ================= AUDIO ================= */
let AC=null,NB=null,MGN=null,BUS={},BK='fx';
function volSet(){if(!MGN)return;MGN.gain.value=S.vol;for(const k in BUS)BUS[k].gain.value=S[{fx:'volF',crowd:'volC',ui:'volU'}[k]]??1}
function au(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)();MGN=AC.createGain();MGN.connect(AC.destination);for(const k of ['fx','crowd','ui']){BUS[k]=AC.createGain();BUS[k].connect(MGN)}volSet();NB=AC.createBuffer(1,AC.sampleRate*1.5,AC.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}catch(e){AC=null}}
 if(AC&&AC.state==='suspended')AC.resume().catch(()=>{});return AC}
function tone(f,d,type,v,slide,delay){if(!S.sfx||!AC)return;try{const t=AC.currentTime+(delay||0),o=AC.createOscillator(),g=AC.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,f+slide),t+d);g.gain.setValueAtTime(v||.1,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g).connect(BUS[BK]||MGN);o.start(t);o.stop(t+d+.02)}catch(e){}}
function noise(d,v,fq,type){if(!S.sfx||!AC)return;try{const t=AC.currentTime,s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=NB;f.type=type||'bandpass';f.frequency.value=fq;g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(v,t+Math.min(.15,d*.3));g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(f).connect(g).connect(BUS[BK]||MGN);s.start(t);s.stop(t+d+.05)}catch(e){}}
const SFX={
 bounce:()=>tone(95,.07,'sine',.16,-45),
 rim:()=>{tone(540,.28,'triangle',.1);tone(820,.18,'square',.02)},
 swish:()=>noise(.3,.22,5000,'highpass'),
 cheer:(v)=>{noise(1.6,v||.12,900);if(G)G.excite=Math.min(1,Math.max(G.excite||0,(v||.12)*5.5))},
 green:()=>{tone(880,.12,'sine',.12);tone(1320,.3,'sine',.12,0,.08)},
 whistle:()=>tone(2300,.35,'square',.04),
 ankle:()=>{tone(220,.35,'sawtooth',.08,-140);noise(1.8,.18,800)},
 dunk:()=>{tone(70,.35,'sine',.35,-30);noise(.2,.25,300,'lowpass');noise(1.8,.2,900)},
 block:()=>{tone(150,.15,'square',.1,-60);noise(1.2,.15,900)},
 squeak:()=>tone(1500+Math.random()*700,.06,'triangle',.018,500),
 pass:()=>{tone(300,.08,'sine',.07,160);noise(.08,.05,1800)},
 whoosh:()=>noise(.45,.14,700),
 tick:()=>tone(880,.06,'square',.035),
 go:()=>{tone(523,.12,'square',.05);tone(784,.22,'square',.05,0,.1)},
 click:()=>tone(620,.05,'square',.03),
 buy:()=>{tone(660,.08,'square',.05);tone(990,.15,'square',.05,0,.07)},
 ping:()=>{tone(784,.1,'triangle',.07);tone(1175,.2,'triangle',.07,0,.09)}};
for(const k in SFX){const f=SFX[k],b={cheer:'crowd',click:'ui',buy:'ui',go:'ui',ping:'ui'}[k]||'fx';SFX[k]=v=>{BK=b;try{f(v)}finally{BK='fx'}}}

/* ================= RENDER SETUP ================= */
// drops effects by itself when a device can't keep up, so a slow laptop or phone never drags an online match down
let autoLow=false;const lowQ=()=>autoLow||S.q==='low';
const cv=$('#cv'),cx=cv.getContext('2d');
let W=0,H=0,LW=0,DPR=1,sc=20,ox=0,oy=0;const K=.6,KZ=.95;
const INSET={bot:0,top:1};
let courtC=document.createElement('canvas'),courtKey='';
function resize(){DPR=lowQ()||S.res==='fast'?1:Math.min(window.devicePixelRatio||1,S.res==='sharp'?2:1.5);W=innerWidth;H=innerHeight;cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);
 const top=(H<520?60:74)*(INSET.top??1),bot=INSET.bot||(H<520?6:14);courtKey='';if(FULL){sc=Math.min(W/50,(H-top-bot)/(50*K+9*KZ));LW=Math.max(W,104*sc)+(document.body.classList.contains('touch')&&W>H?Math.min(360,W*.42):0);/* room to scroll out from under the thumbs */ox=(LW-FL*sc)/2;oy=top+(H-top-bot-(50*K+9*KZ)*sc)/2+8.2*sc*KZ;return}
 LW=W;sc=Math.min(W/56,(H-top-bot)/(43*K+12.8*KZ));ox=(W-50*sc)/2;
 const used=(43*K+12.8*KZ)*sc;oy=top+(H-top-bot-used)/2-4*sc*K+12.8*sc*KZ;courtKey=''}
const PX=(x,y,z)=>ox+x*sc, PY=(x,y,z)=>oy+y*sc*K-(z||0)*sc*KZ;
function srand(seed){let s=seed;return()=>(s=(s*16807)%2147483647)/2147483647}
const COURTS={
 wood:{gloss:1,floor:'#c98a4b',plank:'rgba(90,45,10,.13)',apron:'#7a4422',paint:'#a0381f',line:'#fff7ea',bg:['#0e0f14','#1d1f27'],crowd:1,logo:'#7a2a14'},
 arena:{gloss:1,floor:'#b5773f',plank:'rgba(70,35,10,.15)',apron:'#1b1d3a',paint:'#1b1d3a',line:'#ffd23f',bg:['#05060c','#141832'],crowd:1,logo:'#ffd23f'},
 park:{floor:'#3c4047',plank:null,apron:'#2a2c31',paint:'#1f6f4a',line:'#f2f2f2',bg:['#0b1020','#1a2340'],fence:1,logo:'#2e7d55'},
 beach:{floor:'#2f8fbf',plank:null,apron:'#e9cf9b',paint:'#f26b38',line:'#ffffff',bg:['#ffb46b','#7fc8ff'],sea:1,logo:'#f26b38'},
 roof:{floor:'#5c5f66',plank:null,apron:'#3a3c41',paint:'#c43c3c',line:'#f4f4f4',bg:['#2a1840','#ff7b54'],city:1,logo:'#c43c3c'},
 neon:{gloss:1,floor:'#0d0b1e',plank:null,grid:'rgba(80,80,255,.25)',apron:'#07060f',paint:'#1e0f3a',line:'#ff2bd6',bg:['#030208','#0d0620'],crowd:1,glow:1,logo:'#33f0ff'}};
function buildCourt(name){const W=LW,key=name+FULL+W+'x'+H+DPR;if(courtKey===key)return;courtKey=key;const C=COURTS[name]||COURTS.wood;
 courtC.width=Math.round(W*DPR);courtC.height=cv.height;const c=courtC.getContext('2d');c.setTransform(DPR,0,0,DPR,0,0);
 const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,C.bg[0]);g.addColorStop(1,C.bg[1]);c.fillStyle=g;c.fillRect(0,0,W,H);
 const R=srand(7);
 if(C.crowd){const cols=['#2b2f3a','#3a2f2a','#30283a','#22303a','#4a3a2a','#3a3a3a','#552222','#223355'];for(let y=6;y<H;y+=11)for(let x=4;x<W;x+=11){c.fillStyle=cols[R()*cols.length|0];c.globalAlpha=.55+R()*.45;c.beginPath();c.arc(x+R()*4,y+R()*3,3.6+R()*1.4,0,7);c.fill()}c.globalAlpha=1;
  const tg=c.createLinearGradient(0,0,0,H);tg.addColorStop(0,'rgba(0,0,0,.65)');tg.addColorStop(.5,'rgba(0,0,0,.1)');tg.addColorStop(1,'rgba(0,0,0,.5)');c.fillStyle=tg;c.fillRect(0,0,W,H)}
 if(C.city){for(let i=0;i<40;i++){const bw=20+R()*60,bh=40+R()*H*.35,bx=R()*W;c.fillStyle=`rgba(20,10,35,${.6+R()*.4})`;c.fillRect(bx,H*.55-bh,bw,bh+H);c.fillStyle='rgba(255,210,120,.5)';for(let wy=H*.55-bh+6;wy<H*.55;wy+=9)for(let wx=bx+4;wx<bx+bw-4;wx+=8)if(R()<.3)c.fillRect(wx,wy,3,4)}}
 if(C.sea){c.fillStyle='#2b77b8';c.fillRect(0,H*.28,W,H);for(let i=0;i<60;i++){c.strokeStyle='rgba(255,255,255,.3)';c.beginPath();const y=H*.3+R()*H*.25,x=R()*W;c.moveTo(x,y);c.lineTo(x+20+R()*30,y);c.stroke()}c.fillStyle='#e9cf9b';c.fillRect(0,H*.45,W,H)}
 if(C.fence){c.strokeStyle='rgba(180,190,210,.18)';c.lineWidth=1;for(let x=-H;x<W;x+=16){c.beginPath();c.moveTo(x,0);c.lineTo(x+H,H);c.stroke();c.beginPath();c.moveTo(x+H,0);c.lineTo(x,H);c.stroke()}
  for(const lx of [W*.15,W*.85]){const lg=c.createRadialGradient(lx,30,5,lx,30,260);lg.addColorStop(0,'rgba(255,240,200,.35)');lg.addColorStop(1,'rgba(255,240,200,0)');c.fillStyle=lg;c.fillRect(0,0,W,H)}}
 c.setTransform(DPR*sc,0,0,DPR*sc*K,DPR*ox,DPR*oy);
 if(FULL)fullCourt(c,C);else{
 c.fillStyle=C.apron;c.fillRect(-8,-6,66,60);
 c.fillStyle=C.floor;c.fillRect(-2,-2,54,52);
 if(C.plank){c.fillStyle=C.plank;for(let x=-2;x<52;x+=1.2){if(((x*7)|0)%3===0)c.fillRect(x,-2,.6,52)}c.strokeStyle='rgba(60,30,5,.12)';c.lineWidth=.05;for(let x=-2;x<52;x+=.6){c.beginPath();c.moveTo(x,-2);c.lineTo(x,50);c.stroke()}}
 if(C.grid){c.strokeStyle=C.grid;c.lineWidth=.08;for(let x=-2;x<=52;x+=2){c.beginPath();c.moveTo(x,-2);c.lineTo(x,50);c.stroke()}for(let y=-2;y<=50;y+=2){c.beginPath();c.moveTo(-2,y);c.lineTo(52,y);c.stroke()}}
 c.fillStyle=C.paint;c.fillRect(17,0,16,19);
 c.beginPath();c.arc(25,47,6,Math.PI,Math.PI*2);c.fillStyle=C.logo;c.globalAlpha=.55;c.fill();c.globalAlpha=1;
 if(C.glow){c.shadowColor=C.line;c.shadowBlur=12}
 c.strokeStyle=C.line;c.lineWidth=.2;c.lineJoin='round';
 c.strokeRect(0,0,50,47);c.strokeRect(17,0,16,19);
 c.beginPath();c.arc(25,19,6,0,Math.PI*2);c.stroke();
 c.beginPath();c.arc(HX,HY,4,0,Math.PI);c.stroke();
 const a0=Math.acos(22/23.75);c.beginPath();c.moveTo(47,0);c.lineTo(47,HY+23.75*Math.sin(a0));c.arc(HX,HY,23.75,a0,Math.PI-a0);c.lineTo(3,0);c.stroke();
 c.beginPath();c.moveTo(0,47);c.lineTo(50,47);c.stroke();c.beginPath();c.arc(25,47,6,Math.PI,Math.PI*2);c.stroke();
 c.shadowBlur=0;
 c.save();c.translate(25,44.2);c.scale(1,1/K*.62);c.fillStyle=C.line;c.globalAlpha=.85;c.font='700 2.4px Anton,Impact,sans-serif';c.textAlign='center';c.fillText('HK',0,0);c.restore()}
 c.setTransform(DPR,0,0,DPR,0,0);{const lx=PX(FULL?47:25),ly=PY(25,FULL?25:18,0),lg=c.createRadialGradient(lx,ly,sc*3,lx,ly,sc*(FULL?66:42));lg.addColorStop(0,'rgba(255,240,210,.1)');lg.addColorStop(.55,'rgba(0,0,0,0)');lg.addColorStop(1,'rgba(0,0,0,.32)');c.fillStyle=lg;c.fillRect(0,0,W,H)}
 c.setTransform(1,0,0,1,0,0)}

// the whole floor, seen from the side: a hoop at each end
function fullCourt(c,C){c.fillStyle=C.apron;c.fillRect(-9,-5,112,62);c.fillStyle=C.floor;c.fillRect(-2,-2,98,54);
 if(C.plank){c.fillStyle=C.plank;for(let y=-2;y<52;y+=1.2)if(((y*7)|0)%3===0)c.fillRect(-2,y,98,.6);c.strokeStyle='rgba(60,30,5,.12)';c.lineWidth=.05;for(let y=-2;y<52;y+=.6){c.beginPath();c.moveTo(-2,y);c.lineTo(96,y);c.stroke()}}
 if(C.grid){c.strokeStyle=C.grid;c.lineWidth=.08;for(let x=-2;x<=96;x+=2){c.beginPath();c.moveTo(x,-2);c.lineTo(x,52);c.stroke()}for(let y=-2;y<=52;y+=2){c.beginPath();c.moveTo(-2,y);c.lineTo(96,y);c.stroke()}}
 c.fillStyle=C.paint;c.fillRect(0,17,19,16);c.fillRect(75,17,19,16);c.beginPath();c.arc(47,25,6,0,7);c.fillStyle=C.logo;c.globalAlpha=.55;c.fill();c.globalAlpha=1;
 if(C.glow){c.shadowColor=C.line;c.shadowBlur=12}c.strokeStyle=C.line;c.lineWidth=.2;c.lineJoin='round';c.strokeRect(0,0,94,50);c.beginPath();c.moveTo(47,0);c.lineTo(47,50);c.stroke();c.beginPath();c.arc(47,25,6,0,7);c.stroke();
 const A=Math.asin(22/23.75),e=5.25+23.75*Math.cos(A);for(const m of [0,1]){c.save();if(m){c.translate(94,0);c.scale(-1,1)}c.strokeRect(0,17,19,16);c.beginPath();c.arc(19,25,6,0,7);c.stroke();c.beginPath();c.arc(5.25,25,4,-Math.PI/2,Math.PI/2);c.stroke();
  c.beginPath();c.moveTo(0,3);c.lineTo(e,3);c.arc(5.25,25,23.75,-A,A);c.lineTo(0,47);c.stroke();c.restore()}
 c.shadowBlur=0;c.save();c.translate(47,25.9);c.scale(1,1/K*.62);c.fillStyle=C.line;c.globalAlpha=.85;c.font='700 3.4px Anton,Impact,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('HK',0,0);c.restore()}

/* ================= PLAYER DRAW ================= */
function drawPlayer(c,X,Y,ppf,P){
 const u=ppf*KZ,h=P.hFt*u,cos=P.cos,J=cos.jersey,z=P.z||0,by=Y-z*u,face=P.fx<0?-1:1;
 if(!P.noShadow){c.save();c.globalAlpha=.35*clamp(1-z*.12,.3,1);c.fillStyle='#000';c.beginPath();c.ellipse(X,Y,ppf*.95,ppf*.36,0,0,7);c.fill();c.restore()}
 if(P.ring){c.save();c.strokeStyle=P.ring;c.lineWidth=P.me?4:2;c.globalAlpha=P.me?1:.75;if(P.me){c.fillStyle=P.ring+'44';c.beginPath();c.ellipse(X,Y,ppf*1.15,ppf*.45,0,0,7);c.fill()}c.beginPath();c.ellipse(X,Y,ppf*1.15,ppf*.45,0,0,7);c.stroke();c.restore()}
 const TT=performance.now()/1000;
 c.save();c.translate(X,by);if(P.shimmy)c.translate(Math.sin(TT*28)*ppf*.12,0);if(P.bow)c.rotate(.35*face);
 if(P.state==='stumble'){const k=clamp(P.t/1.1,0,1);c.rotate(-face*(1-Math.abs(k*2-1))*.9)}
 if(P.state==='move'&&P.mvType==='spin'){c.scale(Math.cos(P.t*20),1)}
 const DK=P.dk||0,dq=P.dq||0;if(DK===6&&dq<1){const q=Math.cos(dq*Math.PI*2);c.scale(Math.abs(q)<.14?.14:q,1)}if(DK===4){const q=Math.cos(Math.min(1,dq*1.5)*Math.PI);c.scale(Math.abs(q)<.14?.14:q,1)}
 const lw=ppf*.3,hipY=-h*.47,shY=-h*.79,run=Math.sin(P.anim||0)*clamp((P.spd||0)/9,0,1);
 const sh=cos.shoes;
 // legs
 c.lineCap='round';c.strokeStyle=P.skin;c.lineWidth=lw;
 const lf=[-.24*ppf+run*.35*ppf,-run*.15*h*.1],rf=[.24*ppf-run*.35*ppf,run*.15*h*.1];
 if(DK){const u=Math.sin(Math.min(1,dq*1.1)*Math.PI*.5),f=face;// legs tuck on the way up, and open wide for the between the legs
  if(DK===7){const w=Math.sin(Math.min(1,dq)*Math.PI);lf[0]-=f*w*ppf*.55;lf[1]-=h*.05*w;rf[0]+=f*w*ppf*1.05;rf[1]-=h*.3*w}else{rf[0]+=f*u*ppf*.35;rf[1]-=h*.13*u;lf[0]-=f*u*ppf*.25;lf[1]-=h*.04*u}}
 const crouch=(P.arms==='def'?h*.06:0);
 c.beginPath();c.moveTo(-.2*ppf,hipY+crouch);c.lineTo(lf[0],lf[1]-ppf*.1);c.moveTo(.2*ppf,hipY+crouch);c.lineTo(rf[0],rf[1]-ppf*.1);c.strokeStyle='rgba(20,8,0,.5)';c.lineWidth=lw*1.32;c.stroke();c.strokeStyle=P.skin;c.lineWidth=lw;c.stroke();
 {const LG=cos.legs||{};if(LG.k){const seg=(a,b,t0,t1,col,w)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(a[0]+(b[0]-a[0])*t0,a[1]+(b[1]-a[1])*t0);c.lineTo(a[0]+(b[0]-a[0])*t1,a[1]+(b[1]-a[1])*t1);c.stroke()};
  const legsP=[[[-.2*ppf,hipY+crouch],[lf[0],lf[1]-ppf*.1]],[[.2*ppf,hipY+crouch],[rf[0],rf[1]-ppf*.1]]];
  legsP.forEach(([a,b],i)=>{const on=LG.both||i===1;if(LG.k==='sleeve'&&on)seg(a,b,.48,.92,LG.c,lw*1.06);if(LG.k==='tights')seg(a,b,.12,.9,LG.c,lw*1.06);if(LG.k==='knee'&&on)seg(a,b,.44,.6,LG.c,lw*1.25);if(LG.k==='socks')seg(a,b,.68,.93,LG.c,lw*1.05)})}}
 if(sh.glow){c.shadowColor=sh.glow;c.shadowBlur=8}
 for(const f of [lf,rf]){c.fillStyle=sh.so;c.beginPath();c.ellipse(f[0],f[1]-ppf*.02,ppf*.27,ppf*.12,0,0,7);c.fill();c.fillStyle=sh.c;c.beginPath();c.ellipse(f[0],f[1]-ppf*.1,ppf*.25,ppf*.13,0,0,7);c.fill();if(sh.hi){c.fillRect(f[0]-ppf*.13,f[1]-ppf*.34,ppf*.26,ppf*.24)}if(sh.acc){c.fillStyle=sh.acc;c.fillRect(f[0]-ppf*.16,f[1]-ppf*.12,ppf*.32,ppf*.05)}}
 c.shadowBlur=0;
 // shorts
 c.fillStyle=J.s;c.beginPath();c.roundRect(-ppf*.46,hipY-h*.06+crouch,ppf*.92,h*.2,ppf*.08);c.fill();
 c.fillStyle=J.b;c.fillRect(-ppf*.46,hipY-h*.06+crouch,ppf*.09,h*.2);c.fillRect(ppf*.37,hipY-h*.06+crouch,ppf*.09,h*.2);
 // torso
 if(J.glow){c.shadowColor=J.glow;c.shadowBlur=10}
 c.fillStyle=J.a;c.beginPath();c.moveTo(-ppf*.5,shY+crouch);c.lineTo(ppf*.5,shY+crouch);c.lineTo(ppf*.42,hipY+crouch);c.lineTo(-ppf*.42,hipY+crouch);c.closePath();c.fill();c.shadowBlur=0;{const gr=c.createLinearGradient(-ppf*.5,0,ppf*.5,0);gr.addColorStop(0,'rgba(255,255,255,.16)');gr.addColorStop(.45,'rgba(255,255,255,0)');gr.addColorStop(1,'rgba(0,0,0,.22)');c.fillStyle=gr;c.fill()}
 if(J.pat){c.save();c.beginPath();c.moveTo(-ppf*.5,shY+crouch);c.lineTo(ppf*.5,shY+crouch);c.lineTo(ppf*.42,hipY+crouch);c.lineTo(-ppf*.42,hipY+crouch);c.closePath();c.clip();const x0=-ppf*.5,x1=ppf*.5,y0=shY+crouch,y1=hipY+crouch,ww=x1-x0,hh=y1-y0;c.fillStyle=J.c2;c.strokeStyle=J.c2;
  if(J.pat==='stripes'){c.lineWidth=Math.max(1,ppf*.04);for(let x=x0;x<x1;x+=ppf*.16){c.beginPath();c.moveTo(x,y0);c.lineTo(x,y1);c.stroke()}}
  else if(J.pat==='camo'){for(let i=0;i<9;i++){c.globalAlpha=.75;c.beginPath();c.ellipse(x0+((i*37)%10)/10*ww,y0+((i*53)%10)/10*hh,ppf*.16,ppf*.1,i,0,7);c.fill()}}
  else if(J.pat==='tiedye'){for(let r=4;r>0;r--){c.globalAlpha=.35;c.fillStyle=r%2?J.c2:'#ffffff';c.beginPath();c.arc(0,(y0+y1)/2,ppf*.16*r,0,7);c.fill()}}
  else if(J.pat==='checker'){const q=ppf*.18;c.globalAlpha=.6;for(let y=y0;y<y1;y+=q)for(let x=x0;x<x1;x+=q)if(((Math.round((x-x0)/q)+Math.round((y-y0)/q))&1))c.fillRect(x,y,q,q)}
  else if(J.pat==='flames'){c.globalAlpha=.85;c.beginPath();c.moveTo(x0,y1);for(let i=0;i<=6;i++){const x=x0+ww*i/6;c.lineTo(x,y1-hh*(.35+.3*((i*7)%3)/2))}c.lineTo(x1,y1);c.closePath();c.fill()}
  else if(J.pat==='gradient'){const g2=c.createLinearGradient(0,y0,0,y1);g2.addColorStop(0,'rgba(0,0,0,0)');g2.addColorStop(1,J.c2);c.fillStyle=g2;c.fillRect(x0,y0,ww,hh)}
  else if(J.pat==='galaxy'){c.fillStyle='#120a2a';c.globalAlpha=.7;c.fillRect(x0,y0,ww,hh);c.globalAlpha=1;c.fillStyle='#fff';for(let i=0;i<10;i++)c.fillRect(x0+((i*41)%10)/10*ww,y0+((i*67)%10)/10*hh,1.5,1.5);c.fillStyle=J.c2;c.globalAlpha=.35;c.beginPath();c.ellipse(0,(y0+y1)/2,ppf*.35,ppf*.12,.5,0,7);c.fill()}
  else if(J.pat==='split'){c.fillRect(0,y0,ww/2,hh)}
  c.restore()}
 c.strokeStyle=J.b;c.lineWidth=ppf*.07;c.beginPath();c.arc(0,shY+crouch,ppf*.2,0,Math.PI);c.stroke();
 c.fillStyle=J.b;c.font=`700 ${Math.max(7,h*.15)}px 'Barlow Condensed',sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText(String(P.num??''),0,(shY+hipY)/2+crouch);
 {const NK=cos.neck||{};const ny=shY+crouch;if(NK.k==='chain'){c.strokeStyle=NK.c;c.lineWidth=Math.max(1.2,ppf*.06);if(NK.ice){c.shadowColor='#bfe9ff';c.shadowBlur=6}c.beginPath();c.arc(0,ny,ppf*.26,.15*Math.PI,.85*Math.PI);c.stroke();c.shadowBlur=0;
   if(NK.p){const py=ny+ppf*.3;c.fillStyle=NK.c;if(NK.p==='star'){c.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?ppf*.05:ppf*.11;c.lineTo(Math.cos(a)*r,py+Math.sin(a)*r)}c.fill()}else if(NK.p==='crown'){c.fillRect(-ppf*.08,py-ppf*.03,ppf*.16,ppf*.07)}else{c.font=`700 ${Math.max(6,ppf*.18)}px Anton,sans-serif`;c.fillText('HK',0,py)}}
   if(NK.ice){c.fillStyle='#fff';for(let i=0;i<3;i++){const a=(.2+i*.3+TT*.3%1*.0)*Math.PI;if(Math.sin(TT*6+i*2)>.6)c.fillRect(Math.cos(a)*ppf*.26-1,ny+Math.sin(a)*ppf*.26-1,2.5,2.5)}}}
  else if(NK.k==='beads'){c.fillStyle=NK.c;for(let i=0;i<9;i++){const a=(.15+i*.0875)*Math.PI;c.beginPath();c.arc(Math.cos(a)*ppf*.25,ny+Math.sin(a)*ppf*.25,Math.max(1,ppf*.035),0,7);c.fill()}}
  else if(NK.k==='whistle'){c.strokeStyle='#f4f4f4';c.lineWidth=Math.max(1,ppf*.05);c.beginPath();c.moveTo(-ppf*.22,ny);c.lineTo(0,ny+ppf*.42);c.lineTo(ppf*.22,ny);c.stroke();c.fillStyle='#ffd23f';c.beginPath();c.arc(0,ny+ppf*.5,ppf*.12,0,7);c.fill();c.fillRect(0,ny+ppf*.38,ppf*.2,ppf*.1)}
  else if(NK.k==='towel'){c.fillStyle=NK.c;c.beginPath();c.roundRect(-ppf*.5,ny-ppf*.06,ppf*.22,h*.16,ppf*.05);c.fill()}}
 // arms
 const sl=cos.sleeve,slc=sl&&sl.c?(sl.c==='team'?J.b:sl.c):null;
 const L=[-ppf*.48,shY+h*.05+crouch],R=[ppf*.48,shY+h*.05+crouch];
 let lh,rh;
 const arms=P.arms||'idle';
 if(arms==='shoot'){lh=[-ppf*.15,shY-h*.3];rh=[ppf*.1,shY-h*.36]}
 else if(arms==='up'){lh=[-ppf*.45,shY-h*.36];rh=[ppf*.45,shY-h*.36]}
 else if(arms==='def'){lh=[-ppf*1.05,shY+h*.02];rh=[ppf*1.05,shY+h*.02]}
 else if(arms==='dunk1'){lh=[-ppf*1.0,shY+h*.1];rh=[ppf*1.0,shY+h*.1]}
 else if(arms==='reach'){lh=[-ppf*.6,shY+h*.3];rh=[face*ppf*1.3,shY+h*.14]}
 else{lh=[-ppf*.6,shY+h*.33-run*h*.04];rh=[ppf*.6,shY+h*.33+run*h*.04]}
 if(P.hand){if(face>0)rh=[P.hand[0]-X,P.hand[1]-by];else lh=[P.hand[0]-X,P.hand[1]-by]}
 const TA=cos.tat||{},WR=cos.wrist||{};const lerp2=(s,e,t)=>[s[0]+(e[0]-s[0])*t,s[1]+(e[1]-s[1])*t];
 const arm=(s,e,isL)=>{c.strokeStyle='rgba(20,8,0,.45)';c.lineWidth=lw*1.08;c.beginPath();c.moveTo(s[0],s[1]);c.lineTo(e[0],e[1]);c.stroke();c.strokeStyle=P.skin;c.lineWidth=lw*.8;c.beginPath();c.moveTo(s[0],s[1]);c.lineTo(e[0],e[1]);c.stroke();
  if(TA.k&&(TA.both||isL)){const a=lerp2(s,e,.12),b=lerp2(s,e,TA.k==='full'?.8:.62);c.save();c.strokeStyle=TA.k==='flames'?'rgba(180,40,0,.6)':TA.k==='rose'?'rgba(150,20,40,.6)':'rgba(20,20,45,.55)';
   if(TA.k==='full'){c.lineWidth=lw*.7;c.setLineDash([lw*.25,lw*.15])}else if(TA.k==='script'){c.lineWidth=lw*.22;c.setLineDash([lw*.5,lw*.2])}else if(TA.k==='stars'){c.lineWidth=lw*.35;c.setLineDash([lw*.12,lw*.4])}else{c.lineWidth=lw*.45;c.setLineDash([lw*.35,lw*.2])}
   c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke();c.restore()}
  if(slc&&(sl.both||isL)){c.strokeStyle=slc;c.lineWidth=lw*.86;c.beginPath();c.moveTo(s[0],s[1]);c.lineTo(s[0]+(e[0]-s[0])*.85,s[1]+(e[1]-s[1])*.85);c.stroke()}
  if(WR.k){const on=WR.both||!isL;const seg=(t0,t1,col,w)=>{const a=lerp2(s,e,t0),b=lerp2(s,e,t1);c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke()};
   if(WR.glow){c.shadowColor=WR.glow;c.shadowBlur=6}
   if(WR.k==='wb'&&on)seg(.8,.92,WR.c,lw*.98);if(WR.k==='elbow'&&!isL)seg(.4,.58,WR.c,lw*.95);if(WR.k==='tape'&&!isL)seg(.93,1,WR.c,lw*.7);
   if(WR.k==='bands'){['#e02424','#3d8bff','#3ee07a','#ffd23f'].forEach((col,i)=>seg(.8+i*.03,.815+i*.03,col,lw*.9))}c.shadowBlur=0}};
 arm(L,lh,true);arm(R,rh,false);
 // head
 const hr=h*.075,hy=shY-h*.1+crouch;
 c.fillStyle=P.skin;c.fillRect(-hr*.35,hy,hr*.7,h*.07);
 const hair=cos.hair||{s:'bald'},hc=hair.c||'#111';
 if(hair.s==='afro'){c.fillStyle=hc;c.beginPath();c.arc(0,hy-hr*.25,hr*1.45,0,7);c.fill()}
 if(hair.s==='fluffy'){c.fillStyle=hc;for(let i=0;i<15;i++){const a=Math.PI*(.86+i*.0914),R=hr*(1.12+(i%2)*.16);c.beginPath();c.arc(Math.cos(a)*R,hy-hr*.22+Math.sin(a)*R,hr*(.5+(i%3)*.05),0,7);c.fill()}c.beginPath();c.arc(0,hy-hr*.45,hr*1.2,0,7);c.fill()}
 if(hair.s==='long'){c.fillStyle=hc;c.beginPath();c.arc(0,hy-hr*1.15,hr*.5,0,7);c.fill()}
 if(hair.s==='locs'){c.strokeStyle=hc;c.lineWidth=Math.max(1.5,hr*.22);c.lineCap='round';for(const dx of [-1,-.7,-.4,.4,.7,1]){c.beginPath();c.moveTo(dx*hr*.85,hy-hr*.55);c.quadraticCurveTo(dx*hr*1.2,hy+hr*.4,dx*hr*1.05+Math.sin(TT*3+dx*4)*hr*.08,hy+hr*1.5);c.stroke()}}
 if(hair.s==='curls'){c.fillStyle=hc;for(let i=0;i<9;i++){const a=Math.PI*(1.05+i*.1);c.beginPath();c.arc(Math.cos(a)*hr*.95,hy+Math.sin(a)*hr*.95,hr*.32,0,7);c.fill()}}
 c.fillStyle=P.skin;c.beginPath();c.arc(0,hy,hr,0,7);c.fill();c.fillStyle='rgba(255,255,255,.13)';c.beginPath();c.arc(-hr*.3,hy-hr*.25,hr*.55,0,7);c.fill();c.fillStyle='rgba(0,0,0,.12)';c.beginPath();c.arc(hr*.35,hy+hr*.2,hr*.6,0,7);c.fill();
 c.fillStyle=hc;
 if(hair.s==='buzz'||hair.s==='braids'||hair.s==='long'){c.beginPath();c.arc(0,hy,hr*1.02,Math.PI*1.05,Math.PI*1.95);c.fill();c.fillRect(-hr*.98,hy-hr*.35,hr*1.96,hr*.3)}
 if(hair.s==='fluffy'){for(let i=0;i<7;i++){c.beginPath();c.arc((i-3)*hr*.33,hy-hr*(.78-Math.abs(i-3)*.07)+(i%2)*hr*.1,hr*.31,0,7);c.fill()}c.strokeStyle='rgba(255,255,255,.2)';c.lineWidth=Math.max(.7,hr*.07);for(let i=0;i<11;i++){const a=Math.PI*(1.02+i*.096),R=hr*(1.2+(i%2)*.2);c.beginPath();c.arc(Math.cos(a)*R,hy-hr*.3+Math.sin(a)*R,hr*.24,a,a+3.6);c.stroke()}}
 if(hair.s==='balding'){for(const sx of [-1,1]){c.beginPath();c.ellipse(sx*hr*.92,hy-hr*.12,hr*.24,hr*.42,0,0,7);c.fill()}}
 if(hair.s==='short'){c.beginPath();c.arc(0,hy-hr*.05,hr*1.1,Math.PI*.95,Math.PI*2.05);c.fill()}
 if(hair.s==='braids'){c.strokeStyle='rgba(255,255,255,.15)';c.lineWidth=1;for(let i=-1;i<=1;i++){c.beginPath();c.moveTo(i*hr*.45,hy-hr);c.lineTo(i*hr*.5,hy-hr*.2);c.stroke()}}
 if(hair.s==='mohawk'){c.beginPath();c.roundRect(-hr*.22,hy-hr*1.75,hr*.44,hr*1.3,hr*.2);c.fill()}
 if(hair.s==='flat'){c.fillRect(-hr*1.02,hy-hr*1.95,hr*2.04,hr*1.45)}
 if(hair.s==='twists'||hair.s==='frosted'){c.beginPath();c.arc(0,hy,hr*1.03,Math.PI*1.02,Math.PI*1.98);c.fill();c.fillStyle=hair.s==='frosted'?(hair.c2||'#f3e7b0'):hc;for(let i=-3;i<=3;i++){c.beginPath();c.arc(i*hr*.28,hy-hr*(1-Math.abs(i)*.06)-hr*.1,hr*(hair.s==='frosted'?.2:.24),0,7);c.fill()}c.fillStyle=hc}
 if(hair.s==='locs'){c.beginPath();c.arc(0,hy,hr*1.05,Math.PI*1.02,Math.PI*1.98);c.fill()}
 if(P.look&&!P.angry){const ey=hy-hr*.02;c.fillStyle='#fff';for(const sx of [-1,1]){c.beginPath();c.ellipse(sx*hr*.36+hr*.05,ey,hr*.17,hr*.15,0,0,7);c.fill()}c.fillStyle='#1a1a1a';for(const sx of [-1,1]){c.beginPath();c.arc(sx*hr*.36+hr*.1,ey+hr*.02,hr*.085,0,7);c.fill()}c.strokeStyle='rgba(40,20,10,.85)';c.lineCap='round';c.lineWidth=Math.max(1,hr*.09);c.beginPath();c.moveTo(-hr*.54,ey-hr*.25);c.lineTo(-hr*.18,ey-hr*.28);c.moveTo(hr*.22,ey-hr*.34);c.lineTo(hr*.6,ey-hr*.28);c.stroke();c.beginPath();c.moveTo(-hr*.2,hy+hr*.55);c.quadraticCurveTo(hr*.14,hy+hr*.7,hr*.38,hy+hr*.44);c.stroke()}
 if(P.angry){const ey=hy-hr*.05;c.fillStyle='rgba(225,40,30,.3)';c.beginPath();c.arc(0,hy,hr,0,7);c.fill();c.fillStyle='#fff';for(const sx of [-1,1]){c.beginPath();c.ellipse(sx*hr*.38,ey,hr*.22,hr*.17,0,0,7);c.fill()}c.fillStyle='#111';for(const sx of [-1,1]){c.beginPath();c.arc(sx*hr*.33+face*hr*.05,ey+hr*.02,hr*.09,0,7);c.fill()}c.strokeStyle='#4a4a4a';c.lineCap='round';c.lineWidth=Math.max(1.2,hr*.17);for(const sx of [-1,1]){c.beginPath();c.moveTo(sx*hr*.68,ey-hr*.42);c.lineTo(sx*hr*.14,ey-hr*.14);c.stroke()}const yl=Math.abs(Math.sin(TT*9));c.fillStyle='#4a0d0d';c.beginPath();c.ellipse(0,hy+hr*.62,hr*.26,hr*(.09+yl*.17),0,0,7);c.fill()}
 const ac=cos.acc||{};
 // face items (under eyewear/hats)
 {const FC=cos.face||{},ey=hy-hr*.05;
  if(['stubble','goatee','stache','chin','full','big'].includes(FC.k)){c.fillStyle=FC.c;c.strokeStyle=FC.c;
   if(FC.k==='stubble'){c.globalAlpha=.35;c.beginPath();c.arc(0,hy,hr*.98,Math.PI*.12,Math.PI*.88);c.lineTo(0,hy+hr*.25);c.fill();c.globalAlpha=1}
   if(FC.k==='full'||FC.k==='big'){c.beginPath();c.arc(0,hy,hr*1.02,Math.PI*.05,Math.PI*.95);c.lineTo(-hr*.5,hy+hr*.25);c.quadraticCurveTo(0,hy+hr*(FC.k==='big'?.9:.45),hr*.5,hy+hr*.25);c.closePath();c.fill();if(FC.k==='big'){c.beginPath();c.ellipse(0,hy+hr*1.05,hr*.55,hr*.5,0,0,7);c.fill()}}
   if(FC.k==='chin'){c.lineWidth=Math.max(1.2,hr*.16);c.beginPath();c.arc(0,hy,hr*.93,Math.PI*.1,Math.PI*.9);c.stroke()}
   if(FC.k==='goatee'){c.beginPath();c.ellipse(0,hy+hr*.78,hr*.22,hr*.22,0,0,7);c.fill()}
   if(FC.k==='stache'||FC.k==='goatee'||FC.k==='full'){c.beginPath();c.ellipse(0,hy+hr*.36,hr*.32,hr*.09,0,0,7);c.fill()}}
  if(FC.k==='mg'){c.fillStyle=FC.c;c.beginPath();c.roundRect(face*hr*.12-hr*.18,hy+hr*.42,hr*.36,hr*.28,hr*.08);c.fill()}
  if(FC.k==='eb'){c.fillStyle='#111';c.fillRect(-hr*.62,ey+hr*.28,hr*.42,hr*.14);c.fillRect(hr*.2,ey+hr*.28,hr*.42,hr*.14);if(FC.two){c.fillRect(-hr*.62,ey+hr*.5,hr*.42,hr*.1);c.fillRect(hr*.2,ey+hr*.5,hr*.42,hr*.1)}}
  if(FC.k==='paint'){c.fillStyle=FC.c;c.fillRect(-hr*.75,ey+hr*.25,hr*.5,hr*.13);c.fillRect(hr*.25,ey+hr*.25,hr*.5,hr*.13);c.fillStyle=FC.c2;c.fillRect(-hr*.75,ey+hr*.42,hr*.5,hr*.11);c.fillRect(hr*.25,ey+hr*.42,hr*.5,hr*.11)}
  if(FC.k==='nose'){c.fillStyle='#f4f4f4';c.fillRect(-hr*.22,ey+hr*.22,hr*.44,hr*.12)}
  if(FC.k==='band'){c.fillStyle='#f0d9b5';c.save();c.translate(hr*.5,ey+hr*.35);c.rotate(.6);c.fillRect(-hr*.2,-hr*.06,hr*.4,hr*.12);c.rotate(-1.2);c.fillRect(-hr*.2,-hr*.06,hr*.4,hr*.12);c.restore()}}
 if(ac.c&&!ac.k){c.fillStyle=ac.c;c.fillRect(-hr*1.05,hy-hr*.55,hr*2.1,hr*.36)}
 if(ac.k==='nh'){c.fillStyle=ac.c;c.fillRect(-hr*1.05,hy-hr*.55,hr*2.1,hr*.36);c.strokeStyle=ac.c;c.lineWidth=Math.max(1.5,hr*.18);const bx=-face*hr*1.0;for(const o of [0,1]){c.beginPath();c.moveTo(bx,hy-hr*.4);c.quadraticCurveTo(bx-face*hr*.8,hy-hr*.2+o*hr*.3+Math.sin(TT*9+o)*hr*.2,bx-face*hr*1.6,hy+o*hr*.5+Math.sin(TT*7+o*2)*hr*.25);c.stroke()}}
 if(ac.k==='dr'){c.fillStyle=ac.c;c.beginPath();c.arc(0,hy-hr*.05,hr*1.08,Math.PI*1.0,Math.PI*2.0);c.fill();c.fillRect(-hr*1.08,hy-hr*.12,hr*2.16,hr*.2);c.fillStyle='rgba(255,255,255,.25)';c.beginPath();c.ellipse(-hr*.35,hy-hr*.7,hr*.35,hr*.15,-.4,0,7);c.fill();
  c.fillStyle=ac.c;c.beginPath();c.moveTo(-face*hr*.7,hy);c.quadraticCurveTo(-face*hr*1.3,hy+hr*1.2+Math.sin(TT*6)*hr*.15,-face*hr*1.0,hy+hr*2);c.lineTo(-face*hr*.6,hy+hr*1.8);c.quadraticCurveTo(-face*hr*.9,hy+hr,-face*hr*.3,hy);c.fill()}
 if(ac.k==='bn'){c.fillStyle=ac.c;c.beginPath();c.arc(0,hy-hr*.15,hr*1.08,Math.PI,Math.PI*2);c.fill();c.fillStyle=ac.c2||'#fff';c.fillRect(-hr*1.1,hy-hr*.3,hr*2.2,hr*.32);c.beginPath();c.arc(0,hy-hr*1.3,hr*.3,0,7);c.fill()}
 if(ac.k==='bd'){c.fillStyle=ac.c;c.fillRect(-hr*1.05,hy-hr*.6,hr*2.1,hr*.4);c.beginPath();c.moveTo(-face*hr*1.0,hy-hr*.45);c.lineTo(-face*hr*1.55,hy-hr*.75);c.lineTo(-face*hr*1.5,hy-hr*.1);c.closePath();c.fill()}
 if(ac.k==='halo'){c.strokeStyle='#ffe066';c.lineWidth=Math.max(2,hr*.18);c.shadowColor='#ffe066';c.shadowBlur=12;c.beginPath();c.ellipse(0,hy-hr*1.55+Math.sin(TT*3)*hr*.08,hr*.85,hr*.25,0,0,7);c.stroke();c.shadowBlur=0}
 if(ac.k==='horns'){c.fillStyle='#d61f1f';for(const sx of [-1,1]){c.beginPath();c.moveTo(sx*hr*.55,hy-hr*.75);c.quadraticCurveTo(sx*hr*.95,hy-hr*1.3,sx*hr*.75,hy-hr*1.7);c.lineTo(sx*hr*.3,hy-hr*.9);c.fill()}}
 if(ac.k==='cat'){for(const sx of [-1,1]){c.fillStyle='#2b2b2b';c.beginPath();c.moveTo(sx*hr*.2,hy-hr*.9);c.lineTo(sx*hr*.65,hy-hr*1.65);c.lineTo(sx*hr*.95,hy-hr*.6);c.fill();c.fillStyle='#ff9ec7';c.beginPath();c.moveTo(sx*hr*.38,hy-hr*.92);c.lineTo(sx*hr*.65,hy-hr*1.4);c.lineTo(sx*hr*.8,hy-hr*.75);c.fill()}}
 if(ac.k==='party'){const g3=c.createLinearGradient(0,hy-hr*2.4,0,hy-hr*.8);g3.addColorStop(0,'#ff2bd6');g3.addColorStop(.5,'#ffd23f');g3.addColorStop(1,'#33c3ff');c.fillStyle=g3;c.beginPath();c.moveTo(-hr*.6,hy-hr*.8);c.lineTo(hr*.1,hy-hr*2.4);c.lineTo(hr*.7,hy-hr*.8);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(hr*.1,hy-hr*2.45,hr*.2,0,7);c.fill()}
 if(ac.k==='viking'){c.fillStyle='#9aa3ad';c.beginPath();c.arc(0,hy-hr*.2,hr*1.1,Math.PI,Math.PI*2);c.fill();c.fillStyle='#6b6f78';c.fillRect(-hr*1.12,hy-hr*.3,hr*2.24,hr*.25);c.fillStyle='#f4ecd8';for(const sx of [-1,1]){c.beginPath();c.moveTo(sx*hr*.9,hy-hr*.5);c.quadraticCurveTo(sx*hr*1.8,hy-hr*1.0,sx*hr*1.5,hy-hr*2.0);c.lineTo(sx*hr*1.0,hy-hr*.9);c.fill()}}
 if(ac.k==='prop'){c.fillStyle='#e02424';c.beginPath();c.arc(0,hy-hr*.2,hr*1.08,Math.PI,Math.PI*1.5);c.lineTo(0,hy-hr*.2);c.fill();c.fillStyle='#1f4fd1';c.beginPath();c.arc(0,hy-hr*.2,hr*1.08,Math.PI*1.5,Math.PI*2);c.lineTo(0,hy-hr*.2);c.fill();c.fillStyle='#ffd23f';c.fillRect(-hr*.05,hy-hr*1.6,hr*.1,hr*.35);const pw=Math.cos(TT*25)*hr*.9;c.fillRect(-Math.abs(pw),hy-hr*1.7,Math.abs(pw)*2,hr*.12)}
 if(ac.k==='flower'){['#ff6bb5','#ffd23f','#ffffff','#ff7f6b','#b35cff'].forEach((col,i)=>{const a=Math.PI*(1.1+i*.2);c.fillStyle=col;c.beginPath();c.arc(Math.cos(a)*hr*.95,hy+Math.sin(a)*hr*.95,hr*.22,0,7);c.fill()})}
 if(ac.k==='antenna'){c.strokeStyle='#39ff14';c.lineWidth=Math.max(1,hr*.08);for(const sx of [-1,1]){const tx=sx*hr*.7+Math.sin(TT*5+sx)*hr*.1;c.beginPath();c.moveTo(sx*hr*.35,hy-hr*.85);c.lineTo(tx,hy-hr*1.9);c.stroke();c.fillStyle='#39ff14';c.beginPath();c.arc(tx,hy-hr*1.95,hr*.18,0,7);c.fill()}}
 if(ac.k==='chef'){c.fillStyle='#fff';c.fillRect(-hr*.8,hy-hr*1.4,hr*1.6,hr*.7);for(const ox of [-.5,0,.5]){c.beginPath();c.arc(ox*hr,hy-hr*1.55,hr*.5,0,7);c.fill()}}
 if(ac.k==='tiara'){c.fillStyle='#e6f7ff';c.shadowColor='#bfe9ff';c.shadowBlur=8;c.beginPath();c.moveTo(-hr*.7,hy-hr*.85);c.lineTo(-hr*.35,hy-hr*1.2);c.lineTo(0,hy-hr*1.45);c.lineTo(hr*.35,hy-hr*1.2);c.lineTo(hr*.7,hy-hr*.85);c.closePath();c.fill();c.shadowBlur=0;c.fillStyle='#ff6bd6';c.beginPath();c.arc(0,hy-hr*1.2,hr*.12,0,7);c.fill()}
 // eyewear
 {const EY=cos.eyes||{},ey=hy-hr*.05,ex=hr*.38,fo=face*hr*.08;
  if(EY.k==='googly'){const r=hr*(EY.big?.46:.33);for(const sx of [-1,1]){const cx2=sx*ex+fo;c.fillStyle='#fff';c.strokeStyle=EY.c;c.lineWidth=Math.max(1.2,hr*.08);c.beginPath();c.arc(cx2,ey,r,0,7);c.fill();c.stroke();
    const a=TT*(7+sx)+(P.anim||0)*1.7+sx,j=r*.42*(.6+.4*Math.abs(Math.sin(TT*3+sx)));c.fillStyle='#111';c.beginPath();c.arc(cx2+Math.cos(a)*j,ey+Math.abs(Math.sin(a))*j,r*.45,0,7);c.fill()}
   c.strokeStyle=EY.c;c.beginPath();c.moveTo(-ex+r+fo,ey);c.lineTo(ex-r+fo,ey);c.stroke()}
  if(EY.k==='shades'){c.fillStyle=EY.l;c.strokeStyle=EY.c;c.lineWidth=Math.max(1,hr*.08);for(const sx of [-1,1]){c.beginPath();c.roundRect(sx*ex+fo-hr*.3,ey-hr*.17,hr*.6,hr*.36,hr*.12);c.fill();c.stroke()}c.beginPath();c.moveTo(-hr*.08+fo,ey);c.lineTo(hr*.08+fo,ey);c.stroke();c.fillStyle='rgba(255,255,255,.45)';c.fillRect(-ex+fo-hr*.18,ey-hr*.1,hr*.16,hr*.05)}
  if(EY.k==='round'){c.strokeStyle=EY.c;c.lineWidth=Math.max(1,hr*.07);for(const sx of [-1,1]){c.beginPath();c.arc(sx*ex+fo,ey,hr*.26,0,7);c.stroke()}c.beginPath();c.moveTo(-ex+hr*.26+fo,ey);c.lineTo(ex-hr*.26+fo,ey);c.stroke()}
  if(EY.k==='sport'){c.fillStyle='#222';c.fillRect(-hr*1.05,ey-hr*.12,hr*2.1,hr*.18);c.globalAlpha=.75;c.fillStyle=EY.c;c.beginPath();c.roundRect(-hr*.8+fo,ey-hr*.2,hr*1.6,hr*.4,hr*.18);c.fill();c.globalAlpha=1}
  if(EY.k==='visor'){const g4=c.createLinearGradient(-hr,0,hr,0);g4.addColorStop(0,EY.c);g4.addColorStop(1,EY.c2);c.fillStyle=g4;c.beginPath();c.roundRect(-hr*.95+fo,ey-hr*.2,hr*1.9,hr*.34,hr*.15);c.fill();c.fillStyle='rgba(255,255,255,.5)';c.fillRect(-hr*.6+fo,ey-hr*.14,hr*.5,hr*.05)}
  if(EY.k==='heart'){c.fillStyle=EY.c;for(const sx of [-1,1]){const hx=sx*ex+fo,hy2=ey-hr*.05,u=hr*.17;c.beginPath();c.moveTo(hx,hy2+u*1.6);c.bezierCurveTo(hx-u*2.2,hy2+u*.2,hx-u*1.1,hy2-u*1.4,hx,hy2-u*.3);c.bezierCurveTo(hx+u*1.1,hy2-u*1.4,hx+u*2.2,hy2+u*.2,hx,hy2+u*1.6);c.fill()}}
  if(EY.k==='star'){c.fillStyle=EY.c;for(const sx of [-1,1]){c.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?hr*.14:hr*.33;c.lineTo(sx*ex+fo+Math.cos(a)*r,ey+Math.sin(a)*r)}c.fill()}}
  if(EY.k==='pixel'){const u=hr*.14;c.fillStyle='#000';c.fillRect(-hr*.95+fo,ey-u,hr*1.9,u);for(const sx of [-1,1]){const bx=sx*ex+fo-u*2;c.fillRect(bx,ey,u*4,u);c.fillRect(bx+u,ey+u,u*2,u)}c.fillStyle='#fff';c.fillRect(-ex+fo-u,ey,u*.8,u*.8);c.fillRect(ex+fo-u,ey,u*.8,u*.8)}
  if(EY.k==='mono'){c.strokeStyle=EY.c;c.lineWidth=Math.max(1,hr*.08);c.beginPath();c.arc(ex+fo,ey,hr*.27,0,7);c.stroke();c.fillStyle='rgba(200,230,255,.35)';c.fill();c.beginPath();c.moveTo(ex+fo+hr*.2,ey+hr*.2);c.quadraticCurveTo(ex+hr*.6,ey+hr*.9,ex+hr*.2,hy+hr*1.3);c.stroke()}
  if(EY.k==='3d'){c.fillStyle='#f2f2f2';c.fillRect(-hr*.95+fo,ey-hr*.22,hr*1.9,hr*.4);c.fillStyle='#ff2a4a';c.fillRect(-ex+fo-hr*.22,ey-hr*.15,hr*.44,hr*.26);c.fillStyle='#33d6ff';c.fillRect(ex+fo-hr*.22,ey-hr*.15,hr*.44,hr*.26)}
  if(EY.k==='laser'){c.fillStyle=EY.c;c.shadowColor=EY.c;c.shadowBlur=10;for(const sx of [-1,1]){c.beginPath();c.arc(sx*ex+fo,ey,hr*.15,0,7);c.fill()}if(Math.sin(TT*4)>.2){c.strokeStyle=EY.c;c.lineWidth=Math.max(1.5,hr*.12);c.globalAlpha=.8;for(const sx of [-1,1]){c.beginPath();c.moveTo(sx*ex+fo,ey);c.lineTo(sx*ex+face*hr*6,ey+hr*2.2);c.stroke()}c.globalAlpha=1}c.shadowBlur=0}}
 if(ac.gog){c.fillStyle='#222';c.fillRect(-hr*1.05,hy-hr*.2,hr*2.1,hr*.3);c.fillStyle='#7fd6ff';c.beginPath();c.arc(-hr*.42,hy-hr*.05,hr*.3,0,7);c.arc(hr*.42,hy-hr*.05,hr*.3,0,7);c.fill()}
 if(ac.crown){c.fillStyle='#ffcc33';c.shadowColor='#ffcc33';c.shadowBlur=8;c.beginPath();const cy=hy-hr*(hair.s==='fluffy'?1.55:.8);c.moveTo(-hr*.9,cy);c.lineTo(-hr*.9,cy-hr*.9);c.lineTo(-hr*.45,cy-hr*.45);c.lineTo(0,cy-hr*1.1);c.lineTo(hr*.45,cy-hr*.45);c.lineTo(hr*.9,cy-hr*.9);c.lineTo(hr*.9,cy);c.closePath();c.fill();c.shadowBlur=0}
 c.restore();
}
function drawBall(c,X,Y,r,sk){sk=sk||{};const k=sk.k,T=performance.now()/1000;let a=sk.a||'#ffb067',b=sk.b||'#d2570f',sm=sk.s||'rgba(40,15,0,.75)';
 if(k==='rainbow'){const h=(T*120)%360;a=`hsl(${h},100%,70%)`;b=`hsl(${(h+60)%360},90%,45%)`;sm='rgba(255,255,255,.8)'}
 if(k==='lava'){a='#ffcf4a';b='#3a0a00';sm='#ff5a00'}if(k==='galaxy'){a='#7a5cff';b='#0b0620';sm='#ff6bd6'}
 const g=c.createRadialGradient(X-r*.35,Y-r*.35,r*.1,X,Y,r);g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=g;c.beginPath();c.arc(X,Y,r,0,7);c.fill();
 if(k==='tri'||k==='beach'){const cols=k==='tri'?['#e02424','#f2f2f2','#1f4fd1']:['#ff4d4d','#ffd23f','#33c3ff','#3ee07a','#f2f2f2','#ff7a1a'];c.save();c.beginPath();c.arc(X,Y,r,0,7);c.clip();const n=cols.length;for(let i=0;i<n;i++){c.fillStyle=cols[i];c.beginPath();c.moveTo(X,Y);c.arc(X,Y,r,T*1.5+i/n*Math.PI*2,T*1.5+(i+1)/n*Math.PI*2);c.fill()}c.restore();sm='rgba(0,0,0,.25)'}
 if(k==='galaxy'){c.fillStyle='#fff';for(let i=0;i<6;i++){const aa=i*2.1+T*.5;c.fillRect(X+Math.cos(aa)*r*.6-1,Y+Math.sin(aa*1.3)*r*.6-1,2,2)}}
 if(k==='pixel'){c.save();c.beginPath();c.arc(X,Y,r,0,7);c.clip();const u=Math.max(2,r/3);for(let y=Y-r;y<Y+r;y+=u)for(let x=X-r;x<X+r;x+=u){c.fillStyle=((x+y)/u|0)%2?'#ff8a3d':'#d2570f';c.fillRect(x,y,u,u)}c.restore()}
 c.strokeStyle=sm;c.lineWidth=Math.max(1,r*.12);c.beginPath();c.moveTo(X-r,Y);c.lineTo(X+r,Y);c.moveTo(X,Y-r);c.lineTo(X,Y+r);c.stroke();c.beginPath();c.arc(X-r*1.25,Y,r*.95,-.8,.8);c.stroke();c.beginPath();c.arc(X+r*1.25,Y,r*.95,Math.PI-.8,Math.PI+.8);c.stroke()}

/* ================= COSMETICS HELPERS ================= */
function cosFrom(eq){const g=(cat,def)=>CI[eq[cat]]?.d||CI[def].d;return{jersey:g('jersey','j_red'),shoes:g('shoes','s_white'),hair:g('hair','h_short'),acc:g('acc','a_none'),sleeve:g('sleeve','sl_none'),trail:g('trail','t_none'),green:g('green','g_classic'),eyes:g('eyes','ey_none'),face:g('face','fc_none'),neck:g('neck','nk_none'),wrist:g('wrist','wr_none'),legs:g('legs','lg_none'),tat:g('tat','tt_none'),ball:g('ball','bl_classic'),celeb:g('celeb','cb_none')}}
const OPTIONAL={eyes:'ey_none',face:'fc_none',neck:'nk_none',wrist:'wr_none',legs:'lg_none',tat:'tt_none',celeb:'cb_none',acc:'a_none',sleeve:'sl_none'};
function randomCos(tier){const out={};for(const [cat] of CATS){if(cat==='court'||cat==='title')continue;if(OPTIONAL[cat]&&Math.random()<.55){out[cat]=OPTIONAL[cat];continue}const pool=COS.filter(c=>c[0]===cat&&c[3]>=0);
 const wts=pool.map(c=>({common:6,rare:3+tier*.4,epic:1+tier*.5,legendary:.2+tier*.35}[c[4]]));let r=Math.random()*wts.reduce((a,b)=>a+b,0),i=0;while(r>wts[i]){r-=wts[i];i++}out[cat]=pool[Math.min(i,pool.length-1)][1]}return out}
