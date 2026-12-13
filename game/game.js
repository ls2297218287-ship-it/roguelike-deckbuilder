'use strict';
/* Ember Sigil — an original roguelike deckbuilder. Offline, no dependencies. */

/* ---------------- seeded RNG ---------------- */
function mulberry32(seed){let a=seed>>>0;return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function hashSeed(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}

/* ---------------- card pool ----------------
   fx fields: dmg, hits, block, draw, energy, burn, weak, vuln, str, heal, exhaust */
const CARDS={
  strike:   {name:'Strike',        type:'attack',cost:1,rarity:'common',  icon:'⚔',fx:{dmg:6}},
  defend:   {name:'Defend',        type:'skill', cost:1,rarity:'common',  icon:'🛡',fx:{block:5}},
  emberjab: {name:'Ember Jab',     type:'attack',cost:1,rarity:'common',  icon:'🔥',fx:{dmg:4,burn:2}},
  heavy:    {name:'Heavy Blow',    type:'attack',cost:2,rarity:'common',  icon:'🪓',fx:{dmg:15}},
  quick:    {name:'Quick Slash',   type:'attack',cost:0,rarity:'common',  icon:'🗡',fx:{dmg:4,draw:1}},
  twin:     {name:'Twin Fangs',    type:'attack',cost:1,rarity:'common',  icon:'🐍',fx:{dmg:4,hits:2}},
  bulwark:  {name:'Bulwark',       type:'skill', cost:2,rarity:'common',  icon:'🧱',fx:{block:13}},
  shrug:    {name:'Shrug It Off',  type:'skill', cost:1,rarity:'common',  icon:'💨',fx:{block:6,draw:1}},
  kindle:   {name:'Kindle',        type:'skill', cost:1,rarity:'common',  icon:'🕯',fx:{burn:4}},
  trip:     {name:'Trip Wire',     type:'skill', cost:1,rarity:'common',  icon:'🪤',fx:{weak:2,vuln:1}},
  cleave:   {name:'Cleave',        type:'attack',cost:1,rarity:'uncommon',icon:'🌪',fx:{dmg:7,aoe:true}},
  ignite:   {name:'Ignite',        type:'attack',cost:1,rarity:'uncommon',icon:'☄',fx:{dmg:5,burn:4}},
  surge:    {name:'Adrenal Surge', type:'skill', cost:0,rarity:'uncommon',icon:'⚡',fx:{energy:1,draw:1,exhaust:true}},
  focus:    {name:'Battle Focus',  type:'power', cost:1,rarity:'uncommon',icon:'🎯',fx:{str:2}},
  ironwall: {name:'Iron Wall',     type:'skill', cost:1,rarity:'uncommon',icon:'🏰',fx:{block:8,str:1}},
  siphon:   {name:'Soul Siphon',   type:'attack',cost:1,rarity:'uncommon',icon:'🦇',fx:{dmg:7,heal:3}},
  shatter:  {name:'Shatter Guard', type:'attack',cost:1,rarity:'uncommon',icon:'💥',fx:{dmg:9,vuln:2}},
  whirl:    {name:'Whirlwind',     type:'attack',cost:2,rarity:'uncommon',icon:'🌀',fx:{dmg:6,hits:2,aoe:true}},
  secondwind:{name:'Second Wind',  type:'skill', cost:1,rarity:'uncommon',icon:'🍃',fx:{heal:7,exhaust:true}},
  barrage:  {name:'Ember Barrage', type:'attack',cost:2,rarity:'rare',    icon:'🌋',fx:{dmg:5,hits:3,burn:1}},
  colossus: {name:'Colossus Form', type:'power', cost:2,rarity:'rare',    icon:'🗿',fx:{str:4}},
  aegis:    {name:'Aegis of Dawn', type:'skill', cost:2,rarity:'rare',    icon:'🌅',fx:{block:16,draw:2}},
  execution:{name:'Execution',     type:'attack',cost:2,rarity:'rare',    icon:'☠',fx:{dmg:22}},
  phoenix:  {name:'Phoenix Heart', type:'power', cost:1,rarity:'rare',    icon:'🐦‍🔥',fx:{heal:10,str:1,exhaust:true}},
  foresight:{name:'Foresight',     type:'skill', cost:0,rarity:'rare',    icon:'🔮',fx:{draw:3,exhaust:true}},
};
const STARTER_DECK=['strike','strike','strike','strike','defend','defend','defend','defend','emberjab','twin'];

const ENEMIES={
  slime:  {name:'Cinder Slime', icon:'🫠',hp:[30,38],hue:['#ff9a4d','#c23b5e'],moves:[['attack',6],['attack',8],['buff',2]]},
  imp:    {name:'Ash Imp',      icon:'👺',hp:[26,33],hue:['#e5486c','#6e1e4e'],moves:[['attack',5],['debuff',1],['attack',7]]},
  cultist:{name:'Sigil Cultist',icon:'🧙',hp:[34,42],hue:['#8b6fe8','#3c2470'],moves:[['buff',2],['attack',7],['attack',9]]},
  golem:  {name:'Rubble Golem', icon:'🗿',hp:[42,52],hue:['#7d8aa5','#39445e'],moves:[['attack',9],['block',10],['attack',11]]},
  wraith: {name:'Pale Wraith',  icon:'👻',hp:[36,44],hue:['#a8dcff','#3e6f9e'],moves:[['attack',8],['debuff',1],['attack',10]]},
  knight: {name:'Hollow Knight',icon:'♞', hp:[48,58],hue:['#39c2a5','#14534a'],moves:[['attack',10],['block',12],['attack',13]]},
  brute:  {name:'Ember Brute',  icon:'👹',hp:[64,76],hue:['#ff7a3c','#8f2b2b'],moves:[['attack',12],['buff',2],['attack',15]],elite:true},
  oracle: {name:'Doom Oracle',  icon:'🔮',hp:[56,68],hue:['#c06fe8','#4b1e70'],moves:[['debuff',1],['attack',11],['buff',3],['attack',14]],elite:true},
  boss:   {name:'The Sigil Tyrant',icon:'👑',hp:[128,142],hue:['#f2b84b','#a8324e'],moves:[['attack',13],['debuff',1],['attack',17],['buff',3],['attack',20]],boss:true},
};

const RELICS={
  lantern:{name:'Ember Lantern',icon:'🏮',desc:'Draw +1 card on the first turn of each battle.'},
  heart:  {name:'Stone Heart',  icon:'🫀',desc:'+14 Max HP (and heal 14).'},
  fang:   {name:'War Fang',     icon:'🦷',desc:'Start each battle with +1 Strength.'},
  vial:   {name:'Blood Vial',   icon:'🧪',desc:'Heal 6 HP after each battle.'},
  purse:  {name:'Gilded Purse', icon:'👛',desc:'Gain +12 extra gold from battles.'},
  battery:{name:'Sigil Battery',icon:'🔋',desc:'Gain +1 Energy on the first turn of each battle.'},
  aegisr: {name:'Aegis Charm',  icon:'🧿',desc:'Start each battle with 8 Block.'},
  crown:  {name:'Tyrant Crown', icon:'👑',desc:'+2 Strength at the start of each battle.'},
};

function cardText(id,up){
  const c=CARDS[id],f=c.fx,b=up?1:0,parts=[];
  const dmg=f.dmg?(f.dmg+b*3):0;
  if(f.dmg)parts.push('Deal <b>'+dmg+'</b> damage'+(f.hits>1?' <b>'+f.hits+'</b> times':'')+(f.aoe?' to <b>ALL</b> enemies':'')+'.');
  if(f.block)parts.push('Gain <b>'+(f.block+b*3)+'</b> Block.');
  if(f.burn)parts.push('Apply <b>'+(f.burn+b*2)+' Burn</b>.');
  if(f.weak)parts.push('Apply <b>'+f.weak+' Weak</b>.');
  if(f.vuln)parts.push('Apply <b>'+f.vuln+' Vulnerable</b>.');
  if(f.str)parts.push('Gain <b>'+f.str+' Strength</b>.');
  if(f.draw)parts.push('Draw <b>'+f.draw+'</b> card'+(f.draw>1?'s':'')+'.');
  if(f.energy)parts.push('Gain <b>'+f.energy+' Energy</b>.');
  if(f.heal)parts.push('Heal <b>'+(f.heal+b*3)+' HP</b>.');
  if(f.exhaust)parts.push('<i>Exhaust.</i>');
  return parts.join(' ');
}

/* ---------------- pure simulation (used by main.ts self-check) ---------------- */
function simulateRun(seed,policy){
  const rng=mulberry32(seed);
  let hp=72,maxHp=72,deck=STARTER_DECK.slice(),wins=0;
  const pool=Object.keys(CARDS).filter(id=>!STARTER_DECK.includes(id));
  for(let floor=1;floor<=10;floor++){
    const isBoss=floor===10,isElite=floor===5;
    const ids=isBoss?['boss']:isElite?['brute']:['slime','imp','cultist','golem','wraith','knight'];
    let foes=[ids[Math.floor(rng()*ids.length)]];
    if(!isBoss&&!isElite&&floor>3&&rng()<0.35)foes.push(ids[Math.floor(rng()*ids.length)]);
    let enemies=foes.map(id=>{const e=ENEMIES[id];return{id,hp:Math.round(e.hp[0]+rng()*(e.hp[1]-e.hp[0]))*(1+floor*0.02),burn:0,weak:0,vuln:0,str:0,block:0,mi:0};});
    let draw=deck.slice(),hand=[],discard=[],str=0,turn=0;
    const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}};
    shuffle(draw);
    while(enemies.some(e=>e.hp>0)&&hp>0&&turn<60){
      turn++;let energy=3,block=0;
      for(let i=0;i<5;i++){if(!draw.length){draw=discard;discard=[];shuffle(draw);}if(draw.length)hand.push(draw.pop());}
      let guard=0;
      while(guard++<30){
        const playable=hand.map((id,i)=>({id,i})).filter(x=>CARDS[x.id].cost<=energy);
        if(!playable.length)break;
        const pick=policy==='greedy'?playable.sort((a,b)=>(CARDS[b.id].fx.dmg||0)-(CARDS[a.id].fx.dmg||0))[0]:playable[Math.floor(rng()*playable.length)];
        const c=CARDS[pick.id],f=c.fx;energy-=c.cost;hand.splice(pick.i,1);
        const targets=f.aoe?enemies.filter(e=>e.hp>0):[enemies.filter(e=>e.hp>0).sort((a,b)=>a.hp-b.hp)[0]];
        for(const t of targets){if(!t)continue;
          if(f.dmg)for(let h=0;h<(f.hits||1);h++){let d=f.dmg+str;if(t.vuln>0)d=Math.floor(d*1.5);const ab=Math.min(t.block,d);t.block-=ab;t.hp-=d-ab;}
          if(f.burn)t.burn+=f.burn;if(f.weak)t.weak+=f.weak;if(f.vuln)t.vuln+=f.vuln;}
        if(f.block)block+=f.block;if(f.str)str+=f.str;if(f.energy)energy+=f.energy;
        if(f.heal)hp=Math.min(maxHp,hp+f.heal);
        if(f.draw)for(let i=0;i<f.draw;i++){if(!draw.length){draw=discard;discard=[];shuffle(draw);}if(draw.length)hand.push(draw.pop());}
        if(!f.exhaust)discard.push(pick.id);
        if(!enemies.some(e=>e.hp>0))break;
      }
      discard.push(...hand);hand=[];
      for(const e of enemies){if(e.hp<=0)continue;
        if(e.burn>0){e.hp-=e.burn;e.burn=Math.max(0,e.burn-1);if(e.hp<=0)continue;}
        const mv=ENEMIES[e.id].moves[e.mi++%ENEMIES[e.id].moves.length];
        if(mv[0]==='attack'){let d=mv[1]+e.str;if(e.weak>0)d=Math.floor(d*0.75);const ab=Math.min(block,d);block-=ab;hp-=d-ab;}
        else if(mv[0]==='block')e.block+=mv[1];
        else if(mv[0]==='buff')e.str+=mv[1];
        if(e.weak>0)e.weak--;if(e.vuln>0)e.vuln--;
      }
    }
    if(hp<=0)return{result:'dead',floor,wins};
    wins++;
    hp=Math.min(maxHp,hp+6);
    if(floor<10){deck.push(pool[Math.floor(rng()*pool.length)]);if(floor===5||floor===9)hp=Math.min(maxHp,hp+22);}
  }
  return{result:'victory',floor:10,wins};
}

const EMBER={CARDS,ENEMIES,RELICS,STARTER_DECK,cardText,simulateRun,mulberry32,hashSeed};
if(typeof globalThis!=='undefined')globalThis.EMBER=EMBER;

/* ---------------- browser game ---------------- */
if(typeof document!=='undefined'){
const $=s=>document.querySelector(s);
const params=new URLSearchParams(location.search);
const seedParam=params.get('seed')||String(Math.floor(Math.random()*1e9));
const demoState=params.get('state')||'start';
let rng=mulberry32(hashSeed(seedParam));
const ri=(a,b)=>a+Math.floor(rng()*(b-a+1));
const pick=a=>a[Math.floor(rng()*a.length)];
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};

let G=null;         // run state
let B=null;         // battle state
let screen='title'; // title|map|battle|reward|rest|shop|event|end
let muted=false, audioCtx=null, timerInt=null, runStart=0, elapsedBefore=0;
let pendingReward=null, shopStock=null, eventState=null, selectedTarget=0;

function beep(freq,dur,type,vol){
  if(muted)return;
  try{
    audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();
    const o=audioCtx.createOscillator(),g=audioCtx.createGain();
    o.type=type||'sine';o.frequency.value=freq;
    g.gain.setValueAtTime(vol||0.06,audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001,audioCtx.currentTime+(dur||0.12));
    o.connect(g).connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+(dur||0.12));
  }catch(e){/* audio optional */}
}
const sfx={play:()=>beep(520,.09,'triangle'),hit:()=>beep(160,.14,'sawtooth',.05),
  block:()=>beep(300,.1,'square',.04),gold:()=>{beep(880,.08);setTimeout(()=>beep(1320,.12),70);},
  win:()=>[523,659,784,1046].forEach((f,i)=>setTimeout(()=>beep(f,.22,'triangle'),i*130)),
  lose:()=>[392,330,262,196].forEach((f,i)=>setTimeout(()=>beep(f,.26,'triangle'),i*160))};

function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.remove('hidden');
  clearTimeout(t._h);t._h=setTimeout(()=>t.classList.add('hidden'),2400);}

function fmtTime(ms){const s=ms/1000,m=Math.floor(s/60);return m+':'+(s-m*60).toFixed(1).padStart(4,'0');}
function startTimer(){runStart=Date.now();clearInterval(timerInt);
  timerInt=setInterval(()=>{$('#hud-time').textContent=fmtTime(elapsedBefore+Date.now()-runStart);},100);}
function stopTimer(){elapsedBefore+=Date.now()-runStart;clearInterval(timerInt);
  $('#hud-time').textContent=fmtTime(elapsedBefore);}

function newRun(){
  rng=mulberry32(hashSeed(seedParam+':'+Date.now()%100000));
  G={hp:72,maxHp:72,gold:99,floor:0,deck:STARTER_DECK.map(id=>({id,up:false})),
     relics:[],score:0,kills:0,cardsPlayed:0,turns:0,map:genMap()};
  B=null;elapsedBefore=0;startTimer();updateHud();
}
function genMap(){
  const map=[];
  for(let f=1;f<=10;f++){
    if(f===10){map.push([{type:'boss'}]);continue;}
    if(f===9){map.push([{type:'rest'},{type:'shop'}]);continue;}
    if(f===5){map.push([{type:'elite'},{type:'rest'}]);continue;}
    const opts=[{type:'battle'}];
    const r=rng();
    opts.push({type:r<0.45?'battle':r<0.65?'event':r<0.82?'shop':'rest'});
    if(f>=3&&rng()<0.4)opts.push({type:pick(['battle','event','elite'])});
    map.push(opts);
  }
  return map;
}
function updateHud(){
  if(!G)return;
  $('#hud-hp').textContent=Math.max(0,G.hp)+'/'+G.maxHp;
  $('#hud-gold').textContent=G.gold;
  $('#hud-floor').textContent=(G.floor||'–')+'/10';
  $('#hud-deck').textContent=G.deck.length;
  $('#hud-relics').textContent=G.relics.length;
  $('#hud-score').textContent=G.score;
}
function cardEl(inst,opts){
  opts=opts||{};const c=CARDS[inst.id];
  const d=document.createElement('div');
  d.className='card '+c.type+' rarity-'+c.rarity+(opts.small?' small':'')+(opts.cls?' '+opts.cls:'');
  d.innerHTML='<div class="cost">'+c.cost+'</div><div class="gem">◆</div>'+
    '<div class="cname">'+c.name+(inst.up?' <span class="up">+</span>':'')+'</div>'+
    '<div class="art"><span class="art-icon">'+c.icon+'</span></div>'+
    '<div class="ctype">'+c.type.toUpperCase()+'</div>'+
    '<div class="ctext">'+cardText(inst.id,inst.up)+'</div>'+
    '<div class="rarity '+c.rarity+'">'+c.rarity.toUpperCase()+'</div>'+
    (opts.key?'<div class="key">'+opts.key+'</div>':'');
  if(opts.onClick)d.addEventListener('click',opts.onClick);
  return d;
}
function randomCardId(rareBoost){
  const r=rng(),rarity=r<(rareBoost?0.16:0.07)?'rare':r<0.42?'uncommon':'common';
  const pool=Object.keys(CARDS).filter(id=>CARDS[id].rarity===rarity&&!STARTER_DECK.includes(id));
  return pick(pool.length?pool:Object.keys(CARDS));
}
function gainRelic(id){
  if(!id||G.relics.includes(id))return;
  G.relics.push(id);
  if(id==='heart'){G.maxHp+=14;G.hp+=14;}
  toast('Relic gained: '+RELICS[id].icon+' '+RELICS[id].name);sfx.gold();updateHud();
}
function randomRelic(){const pool=Object.keys(RELICS).filter(id=>!G.relics.includes(id));return pool.length?pick(pool):null;}

/* ---------- screens ---------- */
function render(){
  updateHud();
  const st=$('#stage');st.innerHTML='';
  ({title:renderTitle,map:renderMap,battle:renderBattle,reward:renderReward,
    rest:renderRest,shop:renderShop,event:renderEvent,end:renderEnd}[screen]||renderTitle)(st);
}
function renderTitle(st){
  const wrap=document.createElement('div');wrap.className='center-col';
  wrap.innerHTML='<h1 class="title">EMBER SIGIL</h1>'+
    '<div class="subtitle">A roguelike deckbuilder. Climb <b>10 floors</b> of the burning reliquary: '+
    'fight with a growing deck, draft <b>1 of 3</b> cards after every battle, collect relics, '+
    'and dethrone the Sigil Tyrant. Death is permanent — every run is different.</div>';
  const fan=document.createElement('div');fan.className='fan';
  ['barrage','aegis','colossus','execution'].forEach(id=>fan.appendChild(cardEl({id,up:false})));
  wrap.appendChild(fan);
  const btn=document.createElement('button');btn.className='big-btn';btn.textContent='▶  BEGIN THE CLIMB';
  btn.addEventListener('click',()=>{newRun();screen='map';sfx.play();render();});
  wrap.appendChild(btn);
  const seed=document.createElement('div');seed.className='screen-sub';
  seed.textContent='Seed: '+seedParam+'  ·  Best score: '+(localStorage.getItem('ember-best')||0);
  wrap.appendChild(seed);st.appendChild(wrap);
}
const NODE_INFO={
  battle:{icon:'⚔',name:'Battle',desc:'Fight the reliquary guardians. Win gold and draft a card.'},
  elite:{icon:'👹',name:'Elite',desc:'A brutal foe. Victory grants a relic and a rarer draft.'},
  rest:{icon:'🏕',name:'Rest Site',desc:'Heal 30% of Max HP, or upgrade a card forever.'},
  shop:{icon:'🛒',name:'Merchant',desc:'Spend gold on cards, a relic, healing, or card removal.'},
  event:{icon:'❓',name:'Strange Event',desc:'Something glitters in the dark. Risk and reward.'},
  boss:{icon:'👑',name:'THE SIGIL TYRANT',desc:'The final floor. End the tyranny — or join the ashes.'},
};
function renderMap(st){
  const next=G.floor+1;
  const wrap=document.createElement('div');wrap.className='center-col';
  wrap.innerHTML='<h2 class="screen">FLOOR '+next+' OF 10</h2>'+
    '<div class="screen-sub">Choose your path upward, Ashwalker.</div>';
  const track=document.createElement('div');track.className='map-track';
  for(let f=1;f<=10;f++){
    if(f>1){const l=document.createElement('div');l.className='map-line';track.appendChild(l);}
    const d=document.createElement('div');
    d.className='map-dot'+(f<=G.floor?' done':f===next?' now':'');
    d.textContent=f<=G.floor?'✓':f===10?'👑':f;track.appendChild(d);
  }
  wrap.appendChild(track);
  if(G.relics.length){
    const rr=document.createElement('div');rr.className='relic-row';
    G.relics.forEach(id=>{const c=document.createElement('span');c.className='relic-chip';
      c.textContent=RELICS[id].icon+' '+RELICS[id].name;c.title=RELICS[id].desc;rr.appendChild(c);});
    wrap.appendChild(rr);
  }
  const row=document.createElement('div');row.className='row';
  G.map[next-1].forEach(node=>{
    const info=NODE_INFO[node.type];
    const el=document.createElement('button');
    el.className='node-choice '+node.type;
    el.innerHTML='<div class="nicon">'+info.icon+'</div><div class="nname">'+info.name+
      '</div><div class="ndesc">'+info.desc+'</div>';
    el.addEventListener('click',()=>enterNode(node.type));
    row.appendChild(el);
  });
  wrap.appendChild(row);st.appendChild(wrap);
}
function enterNode(type){
  G.floor++;sfx.play();
  if(type==='battle'||type==='elite'||type==='boss')startBattle(type);
  else if(type==='rest'){screen='rest';render();}
  else if(type==='shop'){genShop();screen='shop';render();}
  else if(type==='event'){genEvent();screen='event';render();}
  updateHud();
}

/* ---------- battle ---------- */
function spawnEnemies(kind){
  let ids;
  if(kind==='boss')ids=['boss'];
  else if(kind==='elite')ids=[pick(['brute','oracle'])];
  else{
    const pool=G.floor<=2?['slime','imp','cultist']:['slime','imp','cultist','golem','wraith','knight'];
    ids=[pick(pool)];
    if(G.floor>=4&&rng()<0.4)ids.push(pick(pool));
  }
  return ids.map(id=>{
    const e=ENEMIES[id];
    const hp=Math.round(ri(e.hp[0],e.hp[1])*(1+G.floor*0.02));
    return{id,name:e.name,icon:e.icon,hue:e.hue,hp,maxHp:hp,block:0,burn:0,weak:0,vuln:0,str:0,
           mi:ri(0,e.moves.length-1),intent:null};
  });
}
function rollIntent(e){
  const mv=ENEMIES[e.id].moves[e.mi%ENEMIES[e.id].moves.length];e.mi++;
  e.intent={kind:mv[0],val:mv[1]};
}
function intentText(e){
  if(e.hp<=0)return'💀 Slain';
  const i=e.intent;if(!i)return'…';
  if(i.kind==='attack'){let d=i.val+e.str;if(e.weak>0)d=Math.floor(d*0.75);return'⚔ Attack '+d;}
  if(i.kind==='block')return'🛡 Block '+i.val;
  if(i.kind==='buff')return'⬆ Strength +'+i.val;
  return'🌀 Debuff';
}
function startBattle(kind){
  B={kind,enemies:spawnEnemies(kind),draw:shuffle(G.deck.map(c=>({id:c.id,up:c.up}))),
     hand:[],discard:[],exhaust:[],energy:3,block:0,str:0,weak:0,vuln:0,turn:0,log:[],over:false,busy:false};
  if(G.relics.includes('fang'))B.str+=1;
  if(G.relics.includes('crown'))B.str+=2;
  if(G.relics.includes('aegisr'))B.block+=8;
  B.enemies.forEach(rollIntent);
  selectedTarget=0;screen='battle';
  blog('⚔ <b>'+B.enemies.map(e=>e.name).join(' & ')+'</b> blocks the way!');
  startPlayerTurn(true);render();
}
function blog(msg){B.log.unshift(msg);B.log=B.log.slice(0,9);}
function drawCards(n){
  for(let i=0;i<n;i++){
    if(!B.draw.length){B.draw=shuffle(B.discard);B.discard=[];}
    if(B.draw.length&&B.hand.length<10)B.hand.push(B.draw.pop());
  }
}
function startPlayerTurn(first){
  B.turn++;G.turns++;B.block=first?B.block:0;
  B.energy=3+(first&&G.relics.includes('battery')?1:0);
  drawCards(5+(first&&G.relics.includes('lantern')?1:0));
  if(B.weak>0)B.weak--;if(B.vuln>0)B.vuln--;
}
function aliveEnemies(){return B.enemies.filter(e=>e.hp>0);}
function damageEnemy(e,amount){
  let d=amount;if(e.vuln>0)d=Math.floor(d*1.5);
  const ab=Math.min(e.block,d);e.block-=ab;e.hp-=d-ab;
  if(e.hp<=0&&!e.counted){e.counted=true;G.kills++;G.score+=ENEMIES[e.id].boss?500:ENEMIES[e.id].elite?150:50;}
  return d-ab;
}
function floatNum(text,xPct,yPct,cls){
  const st=$('#stage');if(!st)return;
  const d=document.createElement('div');d.className='float-num'+(cls?' '+cls:'');
  d.textContent=text;d.style.left=xPct+'%';d.style.top=yPct+'%';
  st.appendChild(d);setTimeout(()=>d.remove(),1100);
}
function hitFeedback(){
  const app=$('#app');app.classList.remove('shake');void app.offsetWidth;app.classList.add('shake');
  document.querySelectorAll('.enemy:not(.dead)').forEach(el=>{
    el.classList.remove('hit');void el.offsetWidth;el.classList.add('hit');});
}
function playCard(idx){
  if(screen!=='battle'||!B||B.over||B.busy)return;
  const inst=B.hand[idx];if(!inst)return;
  const c=CARDS[inst.id];
  if(c.cost>B.energy){toast('Not enough Energy!');return;}
  B.energy-=c.cost;B.hand.splice(idx,1);G.cardsPlayed++;
  const f=c.fx,up=inst.up?1:0;
  let targets=f.aoe?aliveEnemies():[aliveEnemies()[Math.min(selectedTarget,aliveEnemies().length-1)]];
  if(f.dmg)sfx.hit();else if(f.block)sfx.block();else sfx.play();
  for(const t of targets){if(!t)continue;
    if(f.dmg)for(let h=0;h<(f.hits||1);h++){const dealt=damageEnemy(t,f.dmg+up*3+B.str);
      blog(c.icon+' <b>'+c.name+'</b> hits '+t.name+' for <b>'+dealt+'</b>.');
      floatNum('-'+dealt,44+targets.indexOf(t)*14,26);}
    if(f.burn){t.burn+=f.burn+up*2;blog('🔥 '+t.name+' gains <b>'+(f.burn+up*2)+' Burn</b>.');}
    if(f.weak)t.weak+=f.weak;
    if(f.vuln)t.vuln+=f.vuln;
  }
  if(f.dmg)hitFeedback();
  if(f.block){floatNum('🛡 +'+(f.block+up*3),46,58,'good');B.block+=f.block+up*3;blog('🛡 You gain <b>'+(f.block+up*3)+' Block</b>.');}
  if(f.str){B.str+=f.str;blog('💪 Strength +'+f.str+' (now '+B.str+').');}
  if(f.energy)B.energy+=f.energy;
  if(f.heal){G.hp=Math.min(G.maxHp,G.hp+f.heal+up*3);blog('💚 You heal <b>'+(f.heal+up*3)+' HP</b>.');}
  if(f.draw)drawCards(f.draw);
  (f.exhaust?B.exhaust:B.discard).push(inst);
  G.score+=2;updateHud();
  if(!aliveEnemies().length)return winBattle();
  render();
}
function endTurn(){
  if(screen!=='battle'||!B||B.over||B.busy)return;
  B.busy=true;B.discard.push(...B.hand);B.hand=[];render();
  let delay=350;
  aliveEnemies().forEach(e=>{
    setTimeout(()=>{
      if(e.burn>0){e.hp-=e.burn;blog('🔥 Burn sears '+e.name+' for <b>'+e.burn+'</b>.');
        e.burn=Math.max(0,e.burn-1);
        if(e.hp<=0&&!e.counted){e.counted=true;G.kills++;G.score+=50;}}
      if(e.hp>0){
        const i=e.intent;
        if(i.kind==='attack'){let d=i.val+e.str;if(e.weak>0)d=Math.floor(d*0.75);
          if(B.vuln>0)d=Math.floor(d*1.5);
          const ab=Math.min(B.block,d);B.block-=ab;G.hp-=d-ab;sfx.hit();
          if(d-ab>0){floatNum('-'+(d-ab),47,60,'hurt');hitFeedback();}
          blog('⚔ '+e.name+' hits you for <b>'+(d-ab)+'</b>'+(ab?' ('+ab+' blocked)':'')+'.');}
        else if(i.kind==='block'){e.block+=i.val;blog('🛡 '+e.name+' gains '+i.val+' Block.');}
        else if(i.kind==='buff'){e.str+=i.val;blog('⬆ '+e.name+' gains '+i.val+' Strength.');}
        else{B.weak+=1;B.vuln+=1;blog('🌀 '+e.name+' weakens and exposes you!');}
        if(e.weak>0)e.weak--;if(e.vuln>0)e.vuln--;
        rollIntent(e);
      }
      updateHud();render();
    },delay);delay+=550;
  });
  setTimeout(()=>{
    B.busy=false;
    if(G.hp<=0)return loseRun();
    if(!aliveEnemies().length)return winBattle();
    startPlayerTurn(false);render();
  },delay+150);
}
function winBattle(){
  B.over=true;
  const gold=B.kind==='boss'?0:B.kind==='elite'?ri(35,50):ri(15,28);
  const bonus=G.relics.includes('purse')&&gold?12:0;
  G.gold+=gold+bonus;G.score+=B.kind==='boss'?0:25;
  if(G.relics.includes('vial'))G.hp=Math.min(G.maxHp,G.hp+6);
  sfx.win();updateHud();
  if(B.kind==='boss'){G.score+=Math.max(0,G.hp)*5;return endRun(true);}
  pendingReward={gold:gold+bonus,cards:[randomCardId(B.kind==='elite'),randomCardId(B.kind==='elite'),randomCardId(B.kind==='elite')],
                 relic:B.kind==='elite'?randomRelic():null};
  screen='reward';render();
}
function loseRun(){sfx.lose();endRun(false);}
function endRun(won){
  screen='end';stopTimer();
  const best=+(localStorage.getItem('ember-best')||0);
  if(G.score>best)localStorage.setItem('ember-best',G.score);
  render();
}
function statusChips(e){
  let h='';
  if(e.block>0)h+='<span class="chip block">🛡 '+e.block+'</span>';
  if(e.burn>0)h+='<span class="chip burn">🔥 Burn '+e.burn+'</span>';
  if(e.weak>0)h+='<span class="chip weak">Weak '+e.weak+'</span>';
  if(e.vuln>0)h+='<span class="chip vuln">Vulnerable '+e.vuln+'</span>';
  if(e.str>0)h+='<span class="chip str">💪 Str '+e.str+'</span>';
  return h;
}
function renderBattle(st){
  const wrap=document.createElement('div');wrap.className='battle';
  const log=document.createElement('div');log.className='log';
  log.innerHTML='<b>— Turn '+B.turn+' —</b><br>'+B.log.join('<br>');
  wrap.appendChild(log);
  const foes=document.createElement('div');foes.className='enemies';
  B.enemies.forEach((e,i)=>{
    const el=document.createElement('div');
    el.className='enemy'+(e.hp<=0?' dead':' targetable');
    el.innerHTML='<div class="aura"><div class="sprite" style="background:radial-gradient(circle at 35% 28%,'+e.hue[0]+','+e.hue[1]+')"><span class="s-icon">'+e.icon+'</span></div></div>'+
      '<div class="ename">'+e.name+'</div>'+
      '<div><span class="intent">'+intentText(e)+'</span></div>'+
      '<div class="hpbar"><div class="fill" style="width:'+Math.max(0,e.hp/e.maxHp*100)+'%"></div>'+
      '<div class="hptext">♥ '+Math.max(0,e.hp)+' / '+e.maxHp+'</div></div>'+
      '<div class="status-row">'+statusChips(e)+'</div>';
    el.title='Click to target';
    el.addEventListener('click',()=>{selectedTarget=aliveEnemies().indexOf(e);if(selectedTarget<0)selectedTarget=0;render();});
    foes.appendChild(el);
  });
  wrap.appendChild(foes);
  const bar=document.createElement('div');bar.className='player-bar';
  bar.innerHTML='<div class="pile-info">Draw pile <b>'+B.draw.length+'</b><br>Discard <b>'+B.discard.length+'</b> · Exhaust <b>'+B.exhaust.length+'</b></div>'+
    '<div class="energy-orb"><div class="e-num">'+B.energy+'</div><div class="e-lab">ENERGY</div></div>'+
    '<div class="player-info"><div class="pname">🧙 ASHWALKER</div>'+
    '<div class="hpbar"><div class="fill" style="width:'+Math.max(0,G.hp/G.maxHp*100)+'%"></div>'+
    '<div class="hptext">♥ '+Math.max(0,G.hp)+' / '+G.maxHp+'</div></div>'+
    '<div class="status-row">'+statusChips({block:B.block,str:B.str,weak:B.weak,vuln:B.vuln,burn:0})+'</div></div>';
  const endBtn=document.createElement('button');endBtn.id='btn-endturn';
  endBtn.textContent='END TURN ▸';endBtn.disabled=B.busy;
  endBtn.addEventListener('click',endTurn);
  bar.appendChild(endBtn);
  const pile2=document.createElement('div');pile2.className='pile-info';
  pile2.innerHTML='Turn <b>'+B.turn+'</b><br>Target: <b>'+(aliveEnemies()[selectedTarget]?aliveEnemies()[selectedTarget].name:'—')+'</b>';
  bar.appendChild(pile2);
  wrap.appendChild(bar);
  const hand=document.createElement('div');hand.className='hand';
  B.hand.forEach((inst,i)=>{
    const playable=CARDS[inst.id].cost<=B.energy&&!B.busy;
    const mid=(B.hand.length-1)/2,off=i-mid;
    const el=cardEl(inst,{cls:playable?'playable':'unplayable',key:i+1,
      onClick:()=>playCard(i)});
    el.style.setProperty('--rot',(off*3.2)+'deg');
    el.style.setProperty('--lift',(Math.abs(off)*Math.abs(off)*3.4)+'px');
    el.style.setProperty('--i',i);
    hand.appendChild(el);
  });
  if(!B.hand.length)hand.innerHTML='<div class="screen-sub">No cards in hand — end your turn.</div>';
  wrap.appendChild(hand);st.appendChild(wrap);
}

/* ---------- reward ---------- */
function renderReward(st){
  const wrap=document.createElement('div');wrap.className='center-col';
  wrap.innerHTML='<h2 class="screen">🏆 VICTORY!</h2>'+
    '<div class="screen-sub">Spoils: <b style="color:var(--gold)">◉ +'+pendingReward.gold+' gold</b>'+
    (pendingReward.relic?' &nbsp;·&nbsp; Relic: <b>'+RELICS[pendingReward.relic].icon+' '+RELICS[pendingReward.relic].name+'</b>':'')+
    '<br>Draft <b>1 of 3</b> cards into your deck — or skip to keep it lean.</div>';
  const row=document.createElement('div');row.className='reward-cards';
  pendingReward.cards.forEach(id=>{
    row.appendChild(cardEl({id,up:false},{onClick:()=>{
      G.deck.push({id,up:false});toast('Added '+CARDS[id].name+' to your deck');
      finishReward();}}));
  });
  wrap.appendChild(row);
  const skip=document.createElement('button');skip.className='skip-btn';skip.textContent='Skip card';
  skip.addEventListener('click',finishReward);wrap.appendChild(skip);
  st.appendChild(wrap);
}
function finishReward(){
  if(pendingReward&&pendingReward.relic)gainRelic(pendingReward.relic);
  pendingReward=null;sfx.gold();screen='map';render();
}

/* ---------- rest ---------- */
function renderRest(st){
  const wrap=document.createElement('div');wrap.className='center-col';
  const healAmt=Math.floor(G.maxHp*0.3);
  wrap.innerHTML='<h2 class="screen">🏕 REST SITE</h2><div class="screen-sub">The embers are warm here. Choose one:</div>';
  const row=document.createElement('div');row.className='row';
  const heal=document.createElement('button');heal.className='node-choice';
  heal.innerHTML='<div class="nicon">💤</div><div class="nname">Rest</div><div class="ndesc">Heal <b>'+healAmt+' HP</b> (30% of Max).</div>';
  heal.addEventListener('click',()=>{G.hp=Math.min(G.maxHp,G.hp+healAmt);sfx.gold();screen='map';render();});
  const smith=document.createElement('button');smith.className='node-choice';
  smith.innerHTML='<div class="nicon">🔨</div><div class="nname">Upgrade</div><div class="ndesc">Permanently upgrade one card in your deck.</div>';
  smith.addEventListener('click',()=>showDeckPicker('Choose a card to upgrade',inst=>!inst.up,inst=>{
    inst.up=true;toast('Upgraded '+CARDS[inst.id].name+' +');sfx.gold();screen='map';render();}));
  row.appendChild(heal);row.appendChild(smith);wrap.appendChild(row);st.appendChild(wrap);
}

/* ---------- shop ---------- */
function genShop(){
  shopStock={cards:[0,1,2].map(()=>({id:randomCardId(false),price:ri(45,85),sold:false})),
             relic:randomRelic(),relicPrice:150,relicSold:false,removed:false,healed:false};
}
function renderShop(st){
  const wrap=document.createElement('div');wrap.className='center-col';
  wrap.innerHTML='<h2 class="screen">🛒 THE MERCHANT</h2>'+
    '<div class="screen-sub">“Gold for glory, Ashwalker.” &nbsp; You have <b style="color:var(--gold)">◉ '+G.gold+'</b></div>';
  const row=document.createElement('div');row.className='row';
  shopStock.cards.forEach(item=>{
    const cell=document.createElement('div');cell.className='shop-item'+(item.sold?' sold':'');
    cell.appendChild(cardEl({id:item.id,up:false},{small:true,onClick:()=>{
      if(G.gold<item.price)return toast('Not enough gold!');
      G.gold-=item.price;item.sold=true;G.deck.push({id:item.id,up:false});
      toast('Bought '+CARDS[item.id].name);sfx.gold();render();}}));
    const p=document.createElement('div');p.className='price';p.textContent=item.sold?'SOLD':'◉ '+item.price;
    cell.appendChild(p);row.appendChild(cell);
  });
  if(shopStock.relic){
    const cell=document.createElement('div');cell.className='shop-item'+(shopStock.relicSold?' sold':'');
    const r=RELICS[shopStock.relic];
    const el=document.createElement('button');el.className='node-choice';el.style.width='190px';
    el.innerHTML='<div class="nicon">'+r.icon+'</div><div class="nname" style="font-size:18px">'+r.name+'</div><div class="ndesc">'+r.desc+'</div>';
    el.addEventListener('click',()=>{
      if(G.gold<shopStock.relicPrice)return toast('Not enough gold!');
      G.gold-=shopStock.relicPrice;shopStock.relicSold=true;gainRelic(shopStock.relic);render();});
    cell.appendChild(el);
    const p=document.createElement('div');p.className='price';
    p.textContent=shopStock.relicSold?'SOLD':'◉ '+shopStock.relicPrice;
    cell.appendChild(p);row.appendChild(cell);
  }
  wrap.appendChild(row);
  const row2=document.createElement('div');row2.className='row';
  const heal=document.createElement('button');heal.className='skip-btn';
  heal.textContent=shopStock.healed?'Healed ✓':'💚 Heal 20 HP — ◉ 50';
  heal.disabled=shopStock.healed;
  heal.addEventListener('click',()=>{if(G.gold<50)return toast('Not enough gold!');
    G.gold-=50;shopStock.healed=true;G.hp=Math.min(G.maxHp,G.hp+20);sfx.gold();render();});
  const remove=document.createElement('button');remove.className='skip-btn';
  remove.textContent=shopStock.removed?'Card removed ✓':'🗑 Remove a card — ◉ 75';
  remove.disabled=shopStock.removed;
  remove.addEventListener('click',()=>{if(G.gold<75)return toast('Not enough gold!');
    showDeckPicker('Choose a card to remove forever',()=>true,inst=>{
      G.gold-=75;shopStock.removed=true;G.deck.splice(G.deck.indexOf(inst),1);
      toast('Removed '+CARDS[inst.id].name);render();});});
  const leave=document.createElement('button');leave.className='big-btn';
  leave.style.padding='12px 34px';leave.style.fontSize='18px';leave.textContent='Leave ▸';
  leave.addEventListener('click',()=>{screen='map';render();});
  row2.appendChild(heal);row2.appendChild(remove);row2.appendChild(leave);
  wrap.appendChild(row2);st.appendChild(wrap);
}

/* ---------- event ---------- */
const EVENTS=[
  {title:'The Gilded Shrine',icon:'⛩',text:'A shrine of molten gold hums with old power. An offering bowl waits.',
   choices:[
     {label:'<b>Offer 40 gold</b> — gain a random relic.',ok:()=>G.gold>=40,apply:()=>{G.gold-=40;gainRelic(randomRelic());}},
     {label:'<b>Pray</b> — heal 12 HP.',apply:()=>{G.hp=Math.min(G.maxHp,G.hp+12);}},
     {label:'<b>Smash it</b> — gain 70 gold, lose 8 HP.',apply:()=>{G.gold+=70;G.hp-=8;}}]},
  {title:'The Wandering Smith',icon:'⚒',text:'A soot-covered smith sharpens a blade that is not there. “One card, made finer. Free.”',
   choices:[
     {label:'<b>Upgrade</b> a random card in your deck.',apply:()=>{const c=pick(G.deck.filter(x=>!x.up));if(c){c.up=true;toast('Upgraded '+CARDS[c.id].name+' +');}}},
     {label:'<b>Ask for coin</b> — gain 45 gold.',apply:()=>{G.gold+=45;}}]},
  {title:'Ember Spring',icon:'♨',text:'Water the color of dawn bubbles between black stones.',
   choices:[
     {label:'<b>Drink deeply</b> — heal to full, but gain a Weak start next battle… (heal 30 HP).',apply:()=>{G.hp=Math.min(G.maxHp,G.hp+30);}},
     {label:'<b>Bottle it</b> — gain a Phoenix Heart card.',apply:()=>{G.deck.push({id:'phoenix',up:false});toast('Added Phoenix Heart');}},
     {label:'<b>Leave</b> — nothing happens.',apply:()=>{}}]},
  {title:'The Gambler Ghost',icon:'🎲',text:'“Double or nothing, Ashwalker?” Spectral dice clatter on stone.',
   choices:[
     {label:'<b>Bet 50 gold</b> — 55% chance to win 110 gold.',ok:()=>G.gold>=50,apply:()=>{G.gold-=50;if(rng()<0.55){G.gold+=110;toast('You win 110 gold!');}else toast('The ghost cackles. You lose.');}},
     {label:'<b>Walk away</b>.',apply:()=>{}}]},
];
function genEvent(){eventState=pick(EVENTS);}
function renderEvent(st){
  const ev=eventState,wrap=document.createElement('div');wrap.className='center-col';
  wrap.innerHTML='<div style="font-size:74px">'+ev.icon+'</div><h2 class="screen">'+ev.title+'</h2>'+
    '<div class="subtitle">'+ev.text+'</div>';
  ev.choices.forEach(ch=>{
    const b=document.createElement('button');b.className='choice-btn';b.innerHTML=ch.label;
    if(ch.ok&&!ch.ok()){b.disabled=true;b.style.opacity=.45;}
    b.addEventListener('click',()=>{ch.apply();sfx.gold();updateHud();
      if(G.hp<=0)return loseRun();screen='map';render();});
    wrap.appendChild(b);
  });
  st.appendChild(wrap);
}

/* ---------- end ---------- */
function renderEnd(st){
  const won=G.floor>=10&&G.hp>0;
  const wrap=document.createElement('div');wrap.className='center-col';
  const stars=won?(G.hp>G.maxHp*0.6?'★★★':G.hp>G.maxHp*0.3?'★★☆':'★☆☆'):'';
  wrap.innerHTML='<div style="font-size:84px">'+(won?'👑':'💀')+'</div>'+
    '<h1 class="title" style="font-size:58px">'+(won?'TYRANT SLAIN':'YOU DIED')+'</h1>'+
    (stars?'<div class="stars">'+stars+'</div>':'')+
    '<div class="subtitle">'+(won?'The reliquary cools. Your deck becomes legend, Ashwalker.':
      'The embers claim another deck on floor '+G.floor+'. The reliquary reshuffles…')+'</div>'+
    '<div class="end-stats">'+
    '<span>Score<b>'+G.score+'</b></span><span>Floor<b>'+G.floor+'/10</b></span>'+
    '<span>Kills<b>'+G.kills+'</b></span><span>Cards played<b>'+G.cardsPlayed+'</b></span>'+
    '<span>Deck size<b>'+G.deck.length+'</b></span><span>Time<b>'+fmtTime(elapsedBefore)+'</b></span></div>';
  const btn=document.createElement('button');btn.className='big-btn';btn.textContent='↻  NEW RUN';
  btn.addEventListener('click',()=>{newRun();screen='map';render();});
  wrap.appendChild(btn);st.appendChild(wrap);
}

/* ---------- deck overlay ---------- */
function showDeckPicker(title,filter,onPick){
  const ov=$('#overlay');ov.classList.remove('hidden');ov.innerHTML='';
  const panel=document.createElement('div');panel.className='panel';panel.style.maxWidth='1240px';
  panel.innerHTML='<h2 class="screen" style="text-align:center;font-size:28px">'+title+'</h2>';
  const grid=document.createElement('div');grid.className='deck-grid';
  G.deck.forEach(inst=>{
    const ok=filter(inst);
    grid.appendChild(cardEl(inst,{small:true,cls:ok?'playable':'unplayable',
      onClick:ok?()=>{ov.classList.add('hidden');onPick(inst);}:null}));
  });
  panel.appendChild(grid);
  const close=document.createElement('button');close.className='skip-btn';close.textContent='Close';
  close.style.display='block';close.style.margin='14px auto 0';
  close.addEventListener('click',()=>ov.classList.add('hidden'));
  panel.appendChild(close);ov.appendChild(panel);
}

/* ---------- input ---------- */
document.addEventListener('keydown',e=>{
  const k=e.key.toLowerCase();
  if(k>='1'&&k<='9')playCard(+k-1);
  else if(k==='e'||k===' '){e.preventDefault();endTurn();}
  else if(k==='m')toggleMute();
  else if(k==='d'&&G)showDeckPicker('Your deck ('+G.deck.length+' cards)',()=>false,()=>{});
  else if(k==='r'){newRun();screen='map';render();}
  else if(k==='escape')$('#overlay').classList.add('hidden');
});
function toggleMute(){muted=!muted;$('#btn-mute').textContent=muted?'✕':'♪';}
$('#btn-mute').addEventListener('click',toggleMute);
$('#btn-deck').addEventListener('click',()=>{if(G)showDeckPicker('Your deck ('+G.deck.length+' cards)',()=>false,()=>{});});
$('#btn-restart').addEventListener('click',()=>{newRun();screen='map';render();});

/* ---------- demo states for screenshots ---------- */
function demoSetup(state){
  newRun();
  if(state==='start'){screen='title';render();return;}
  G.floor=4;G.gold=164;G.score=420;G.kills=7;G.cardsPlayed=38;
  G.deck.push({id:'ignite',up:true},{id:'cleave',up:false},{id:'focus',up:false},{id:'siphon',up:false});
  G.relics=['lantern','fang'];
  if(state==='battle'){
    G.floor=5;startBattle('elite');
    B.enemies[0].hp=Math.round(B.enemies[0].maxHp*0.62);B.enemies[0].burn=3;B.enemies[0].vuln=2;
    B.hand=[{id:'barrage',up:false},{id:'strike',up:true},{id:'defend',up:false},{id:'ignite',up:true},{id:'surge',up:false}];
    B.energy=3;B.block=6;B.str=2;B.turn=3;
    blog('🔥 Ember Brute gains <b>3 Burn</b>.');blog('⚔ <b>Ignite +</b> hits Ember Brute for <b>12</b>.');
    screen='battle';render();return;
  }
  if(state==='reward'){
    pendingReward={gold:42,cards:['barrage','aegis','whirl'],relic:'vial'};
    screen='reward';render();return;
  }
  if(state==='victory'){
    G.floor=10;G.hp=41;G.score=1480;G.kills=16;G.cardsPlayed=97;G.deck.push({id:'execution',up:true});
    elapsedBefore=754000;stopTimer();screen='end';render();return;
  }
  screen='map';render();
}
(function embers(){
  const cv=document.getElementById('embers');if(!cv)return;
  const ctx=cv.getContext('2d');let W,H,parts=[];
  function resize(){W=cv.width=innerWidth;H=cv.height=innerHeight;}
  resize();addEventListener('resize',resize);
  for(let i=0;i<70;i++)parts.push({x:Math.random(),y:Math.random(),r:.8+Math.random()*2.4,
    vy:.0006+Math.random()*.0016,vx:(Math.random()-.5)*.0004,ph:Math.random()*6.28,
    hue:Math.random()<.75?'255,150,70':'190,160,255'});
  (function tick(t){
    ctx.clearRect(0,0,W,H);
    for(const p of parts){
      p.y-=p.vy;p.x+=p.vx+Math.sin(t/1400+p.ph)*.00025;
      if(p.y<-.02){p.y=1.02;p.x=Math.random();}
      const a=.25+.55*Math.abs(Math.sin(t/900+p.ph));
      ctx.beginPath();ctx.arc(p.x*W,p.y*H,p.r,0,6.29);
      ctx.fillStyle='rgba('+p.hue+','+a+')';
      ctx.shadowColor='rgba('+p.hue+',.9)';ctx.shadowBlur=9;ctx.fill();ctx.shadowBlur=0;
    }
    requestAnimationFrame(tick);
  })(0);
})();
demoSetup(demoState);
}
