const SCREEN=document.documentElement.dataset.screen||'all';
/* ================= DATA ================= */
const CATS=[{id:'wraps',n:'Wraps'},{id:'burgers',n:'Burgers'},{id:'nobun',n:'No Bun Intended'},{id:'wings',n:'Wings'},{id:'nuggets',n:'Nuggets'},{id:'meals',n:'Meals'},{id:'drinks',n:'Drinks'}];
const BASE_ITEMS=[
 {id:'tortilla',cat:'wraps',name:'Tortilla Wrap',sizes:{smol:790,large:1100},sauces:2,addons:1,meal:1,desc:'Crispy chicken and veg in a tortilla (contains gluten)'},
 {id:'nuggwrap',cat:'wraps',name:'Nugg Wrap',sizes:{smol:790,large:1100},sauces:2,addons:1,meal:1,desc:'Nuggs rolled in a tortilla (contains gluten)'},
 {id:'fillet',cat:'burgers',name:'Fillet Burger',price:890,sauces:2,addons:1,meal:1,desc:'Crispy chicken fillet, cheese, lettuce'},
 {id:'wehshi',cat:'burgers',name:'Wehshi Burger',price:890,sauces:2,addons:1,meal:1,desc:'Extra-crunchy fillet, cheese, lettuce'},
 {id:'wehshimax',cat:'nobun',name:'Wehshi Pro Max',price:1400,sauces:2,addons:1,meal:1,desc:'No bun: crunchy fillets hold it all together'},
 {id:'filletmax',cat:'nobun',name:'Fillet Pro Max',price:1400,sauces:2,addons:1,meal:1,desc:'No bun: fillets instead of buns, cheese, pickles'},
 {id:'crispywings',cat:'wings',name:'Crispy Wings',price:780,sauces:1,desc:'8 pieces + 1 sauce (contains gluten)'},
 {id:'gochu',cat:'wings',name:'Gochu Wings',price:810,desc:'8 pieces, Gochu glaze (contains gluten)'},
 {id:'ramiwings',cat:'wings',name:'Rami Wings',price:810,desc:'8 pieces, Rami glaze (contains gluten)'},
 {id:'tanji',cat:'wings',name:'Tanji Wings',price:810,isNew:true,desc:'8 pieces, Tanji coat (contains gluten, egg, dairy)'},
 {id:'raminuggs',cat:'nuggets',name:'Rami Nuggs',price:660,desc:'6 pieces with Rami glaze (gluten, egg)'},
 {id:'nuggs',cat:'nuggets',name:'Nuggs',price:660,desc:'6 pieces (contains gluten, egg)'},
 {id:'balti',cat:'nuggets',name:'Balti',price:2700,off:10,sauces:5,desc:'36 nuggs + 5 sauces, for sharing'},
 {id:'nuggmeal',cat:'meals',name:'Nugg Meal',price:730,variants:['Plain','Rami sauce'],desc:'Nuggs, fries and a drink'},
 {id:'water',cat:'drinks',name:'Water',price:60},
 {id:'coke',cat:'drinks',name:'Coke',price:200},
 {id:'sprite',cat:'drinks',name:'Sprite',price:200}];
const SAUCE_UR={jalapeno:'halki teekhi, fresh jalapeño',chipotle:'spicy, smoky chili',atomic:'sab se teekhi, hari mirch wali',garlic:'creamy, garlic ka zabardast taste',greek:'thori meethi, honey mustard',mushroom:'creamy aur savoury'};
const SAUCES=[{id:'jalapeno',n:'Jalapeño',h:1,d:'tangy with a mild chili kick'},{id:'chipotle',n:'Chipotle',h:2,d:'spicy, rich smoky chili'},{id:'atomic',n:'Atomic',h:3,d:'very spicy, intense green-chili heat'},{id:'garlic',n:'Garlic',h:0,d:'creamy with a bold garlic punch, most people love it'},{id:'greek',n:'Greek',h:0,d:'a little sweet, honey mustard'},{id:'mushroom',n:'Mushroom',h:0,d:'creamy and savoury'}];
// Customers' favourite sauce pairs, used for one-tap suggestions and by the waiter.
const COMBOS=[{s:['chipotle','garlic'],t:'⭐ Chipotle + Garlic',why:'most popular, a little spicy'},{s:['atomic','chipotle'],t:'🔥 Atomic + Chipotle',why:'for spice lovers'},{s:['garlic','greek'],t:'🍯 Garlic + Greek',why:'mild and a little sweet'},{s:['garlic','mushroom'],t:'🧄 Garlic + Mushroom',why:'creamy, no heat'}];
const PARTNER={atomic:'chipotle',chipotle:'garlic',garlic:'chipotle',greek:'garlic',mushroom:'garlic',jalapeno:'garlic'};
const ADDONS=[{id:'jal',n:'Jalapeños',p:70},{id:'shrooms',n:'Shrooms',p:70},{id:'pickles',n:'Pickles',p:70},{id:'cheese',n:'Cheese',p:70},{id:'corn',n:'Sweet corn',p:70},{id:'patty',n:'Double patty',p:600},{id:'dip',n:'Sauce dip',p:200}];
const SEASON=[{id:'plain',n:'Plain fries',p:0},{id:'walayti',n:'Walayti seasoning',p:10},{id:'desi',n:'Desi seasoning',p:10}];
const MEAL_P=350,UP_P=50;
const KEY='ordaJJ.v4';
const ME=Math.random().toString(36).slice(2);
const INFO={hours:'12 pm – 2 am daily',loc:'DHA Phase 6, Lahore'};
// Areas the riders go to. The owner can change this list in Menu → Delivery.
const AREAS='Johar Town, Gulberg, Liberty, DHA (all phases), Bahria Town, Valencia, Fazaia';
const OTHER_AREAS='model town|iqbal town|garden town|faisal town|township|wapda town|cantt|cavalry|askari|shadman|samanabad|ichra|mozang|anarkali|raiwind|gulshan ravi|sabzazar|shahdara|mughalpura|harbanspura|baghbanpura|krishan nagar|thokar|lake city|eden|paragon|state life|canal view|punjab society|pia society|nfc|revenue society|tariq garden|walled city|old lahore|ferozepur road|multan road';
const areasOf=()=>S.settings.areas||AREAS;
// Do we deliver to this address? true, false, or null when we can't tell from the text.
function servesArea(text){const t=' '+norm(text).replace(/\b(defence|defense)\b/g,'dha').replace(/valentia|velencia/g,'valencia').replace(/phasaya|fazaya|fizaia/g,'fazaia')+' ';
 if(areasOf().split(',').map(a=>norm(a.replace(/\(.*?\)/g,'')).split(' ')[0]).filter(Boolean).some(k=>t.includes(' '+k+' ')))return true;
 return new RegExp(' ('+OTHER_AREAS+') ').test(t)?false:null}
// A question rather than an answer? Questions always go to the AI waiter, never to a template.
const isQ=raw=>(raw=String(raw||'').replace(/https?:\/\/\S+/g,''),/\?/.test(raw))||/\b(kya|kia|kitna|kitni|kitne|what|how|kab|kahan|kidhar|kaise|kese|kaisa|kaisi|kesa|which|kon|kaun|konsa|kaunsa|why|kyun|kyon|can you|do you|does|is it|are you|hoti|hogi|milega|milegi|mil jaye)\b/.test(norm(raw));
// What's wrong with a delivery address, or null if it's fine.
function addrIssue(c,text){const s=servesArea(text),pin=/maps\.google\.com\/\?q=/.test(text);
 if(s===false)return noDelivery(c,'');
 if(pin)return null;
 if(!s)return{type:'text',text:L(c,`Ye kaunsa area hai? 🙏 Hum ${areasOf()} mein deliver karte hain. Poora address likh dein: *ghar no., street/block aur area* 🏠`,`Which area is this? 🙏 We deliver to ${areasOf()}. Please send the full address: *house no., street/block and area* 🏠`)};
 if(!/\d/.test(text))return{type:'text',text:L(c,`Ji zaroor, wahan delivery hoti hai ✅ Ab poora address likh dein: *ghar no., street/block* aur area 🏠 Ya location share kar dein 📍`,`Sure, we deliver there ✅ Now please send the full address: *house no., street/block* and area 🏠 Or share your location 📍`)};
 return null}
function noDelivery(c,area){return{type:'text',text:L(c,`Maazrat 🙏 ${area?area+' mein':'Is area mein'} abhi delivery nahi hoti. Hum ${areasOf()} mein deliver karte hain.\nAap takeaway kar sakte hain (${INFO.loc}), ya kisi aur address pe mangwa lein 📍`,`Sorry 🙏 we don’t deliver to ${area||'that area'} yet. We deliver to ${areasOf()}.\nYou can pick it up (${INFO.loc}), or send another address 📍`),buttons:[{id:'type:takeaway',t:'🥡 Takeaway'}]}}
// Burgers, wraps and No Bun items must have exactly 2 sauces.
const reqS=it=>it&&['burgers','wraps','nobun'].includes(it.cat)?2:0;
// Burgers, wraps and No Bun: at least 1 sauce is required (up to 2 free). The order can't go ahead without it.
const needsSauce=l=>{const it=item(l.item);return reqS(it)&&!(l.sauces||[]).length};
const sauceNames=l=>(l.sauces||[]).map(x=>(SAUCES.find(y=>y.id===x)||{}).n).filter(Boolean).join(' + ');
// Sauces are chosen by typing their names (no buttons): every sauce listed, the popular ones marked.
function sauceLines(c,skip){return SAUCES.filter(s=>!(skip||[]).includes(s.id)).map(s=>'• *'+s.n+'*'+(s.h?' '+'🌶'.repeat(s.h):'')+' – '+(L(c,SAUCE_UR[s.id],s.d))+(['chipotle','atomic','garlic'].includes(s.id)?L(c,' ⭐ Popular',' ⭐ Popular'):'')).join('\n')}
function saucePrompt(c,l,head){const it=item(l.item),have=l.sauces||[],max=reqS(it)||it.sauces||1;
 if(have.length)return{type:'text',text:L(c,`${it.name}: *${sauceNames(l)}* ✅\nAb doosri sauce ka naam likh dein 👇\n${sauceLines(c,have)}`,`${it.name}: *${sauceNames(l)}* ✅\nNow type your second sauce 👇\n${sauceLines(c,have)}`)};
 return{type:'text',text:(head?head+'\n':'')+L(c,(reqS(it)?L(c,`${it.name} ke saath *1 ya 2 sauces free* hain. Konsi chahiye? 👇\n${sauceLines(c)}\n\nNaam likh dein, jaise: *Chipotle aur Garlic*`,`Your ${it.name} comes with *1 or 2 free sauces*. Which ones? 👇\n${sauceLines(c)}\n\nJust type the names, e.g. *Chipotle and Garlic*`):L(c,`${it.name} ke saath *${max} sauce${max>1?'s':''} free* ${max>1?'hain':'hai'}. Konsi chahiye? 👇\n${sauceLines(c)}`,`Your ${it.name} comes with *${max} free sauce${max>1?'s':''}*. Which? 👇\n${sauceLines(c)}`)))}}
// After the sauces: one message with the cart and the next steps.
function cartMsg(c,head){const m=cartCard(c),btns=[{id:'more',t:L(c,'➕ Aur add karein','➕ Add more')},{id:'checkout',t:'✅ Checkout'}];
 if(head)m.title=head+'\n\n'+m.title;
 if(!c.upsold&&c.cart.some(l=>item(l.item)?.meal&&!l.meal)){c.upsold=true;btns.unshift({id:'meal',t:L(c,'🍟 Meal bana dein','🍟 Make it a meal')})}
 return Object.assign(m,{buttons:btns})}
function sauceDone(c,l){const nx=c.cart.find(needsSauce);const head=L(c,`Zabardast choice 👌 ${item(l.item).name}: *${sauceNames(l)}*`,`Great choice 👌 ${item(l.item).name}: *${sauceNames(l)}*`);return nx?[saucePrompt(c,nx,head)]:[cartMsg(c,head)]}

/* ================= HELPERS ================= */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rs=n=>'Rs '+Math.round(n).toLocaleString('en-US');
const uid=()=>Math.random().toString(36).slice(2,9);
const hm=t=>new Date(t).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'});
const dayKey=t=>{const d=new Date(t);return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
// "Rs 200" or "Rs 200 (Rs 3,000 se upar free)" when the owner has set free delivery.
const feeText=c=>rs(S.settings.fee)+(S.settings.freeAbove>0?L(c,` (${rs(S.settings.freeAbove)} se upar free)`,` (free above ${rs(S.settings.freeAbove)})`):'');
const okImg=s=>/^data:image\/|^\/api\/img\?id=\w+$|^\/img\/menu-\d\.jpg$/.test(s||'');
const waFmt=s=>esc(s).replace(/\*([^*\n]+)\*/g,'<b>$1</b>').replace(/(^|\s)_([^_\n]+)_/g,'$1<i>$2</i>');
// Browsers slow normal timers in a background tab to once a minute. This one runs in a worker, so replies stay instant.
const later=(()=>{try{const w=new Worker(URL.createObjectURL(new Blob(['onmessage=e=>setTimeout(()=>postMessage(e.data[0]),e.data[1])']))),f={};let n=0;w.onmessage=e=>{const g=f[e.data];delete f[e.data];if(g)g()};return(g,ms)=>{f[++n]=g;w.postMessage([n,ms|0])}}catch(e){return setTimeout}})();
const norm=s=>String(s||'').toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9\u0600-\u06ff\s]/g,' ').replace(/\s+/g,' ').trim().replace(/\b(dilevery|delivry|dlivery|delivary|dilivery|delevery|deliveri|dilvery|delvery|dilevry)\b/g,'delivery').replace(/\b(prise|pryce)\b/g,'price').replace(/\b(charjes|chargez)\b/g,'charges');
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>e.classList.remove('on'),2600)}

/* ================= STATE ================= */
let S;
function defState(){
 return {v:Date.now(),settings:{brand:'Johnny & Jugnu',areas:AREAS,fee:200,freeAbove:0,online:true,brain:'auto',groqKey:'',groqModel:'openai/gpt-oss-120b',hints:true},
  items:JSON.parse(JSON.stringify(BASE_ITEMS)),
  customers:{'923001234567':{name:'Ali Raza',phone:'923001234567',orders:4,spent:9640,last:Date.now()-6*864e5,returning:true},
             '923331112223':{name:'Sara Khan',phone:'923331112223',orders:0,spent:0,last:null,returning:false}},
  convos:{},orders:[],seq:1041,active:'923001234567',feedback:[],lastOrderOf:{'923001234567':[{id:'x1',item:'wehshi',qty:1,sauces:['garlic','atomic'],addons:['cheese'],meal:true,season:'desi',upsize:false,drink:'coke'},{id:'x2',item:'crispywings',qty:1,sauces:['chipotle'],addons:[]}]}};
}
function load(){try{const r=localStorage.getItem(KEY);if(r){const s=JSON.parse(r);if(s&&s.items&&s.settings)return s}}catch(e){}return defState()}
S=load();
function save(){S.v=Date.now();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
let bc=null;try{bc=new BroadcastChannel('ordaJJ')}catch(e){}
let room=null;
function shareState(){const s=JSON.parse(JSON.stringify(S));s.settings.groqKey='';const pkt={from:ME,v:S.v,s};try{bc&&bc.postMessage(pkt)}catch(e){}try{room&&room.emit('state',pkt)}catch(e){}}
function receive(pkt){if(!pkt||pkt.from===ME||!pkt.s||pkt.v<=S.v||(pkt.from!=='server'&&syncToken()))return;const key=S.settings.groqKey,active=S.active,before=S.orders.length,pb=Object.values(S.convos).filter(x=>x.paused).length,fb0=S.feedback.length;S=pkt.s;S.settings.groqKey=key;if(S.convos[active]||S.customers[active])S.active=active;try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}if(S.orders.length>before)newOrderAlert();if(SCREEN==='manager'&&(Object.values(S.convos).filter(x=>x.paused).length>pb||S.feedback.slice(fb0).some(f=>f.n&&f.n<=2)))beep();syncAlias();renderAll()}
if(bc)bc.onmessage=e=>receive(e.data);
function commit(){save();renderAll();shareState();syncPush()}

/* ================= SERVER SYNC =================
   Every signed-in screen shares one state through /api/state: orders reach the Kitchen on any device,
   and the WhatsApp waiter (which runs on the server) sees menu and settings changes straight away. */
const sync={v:0,base:null,busy:0};
const syncToken=()=>{if(SCREEN==='server')return '';for(const r of ['manager','owner','kitchen']){try{const t=localStorage.getItem('orda.session.'+r);if(t)return t}catch(e){}}return ''};
const syncCall=body=>fetch('/api/state',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:syncToken(),...body})}).then(r=>r.json());
function syncIn(r){if(!r||!r.ok||!r.s||r.v<sync.v||sync.busy)return;sync.v=r.v;sync.base=JSON.parse(JSON.stringify(r.s));receive({from:'server',v:S.v+1,s:r.s})}
async function syncPush(){if(!sync.base||!syncToken())return;const ops=OrdaSync.diff(sync.base,S);if(!ops.length)return;const prev=sync.base;sync.base=JSON.parse(JSON.stringify(S));sync.busy++;let r=null;try{r=await syncCall({action:'push',ops})}catch(e){}sync.busy--;if(r&&r.ok)syncIn(r);else{sync.base=prev;sync.v=0}}
async function syncPull(){try{if(syncToken()&&!sync.busy){const r=await syncCall({action:'pull',v:sync.v});if(r.empty){const s=JSON.parse(JSON.stringify(S));s.settings.groqKey='';syncIn(await syncCall({action:'seed',s}))}else syncIn(r)}}catch(e){}later(syncPull,!syncToken()?500:document.hidden?20000:3000)}
if(SCREEN!=='server')later(syncPull,200);

/* sample history: generated, never stored */
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const NAMES=['Hamza','Ayesha','Bilal','Fatima','Usman','Zainab','Hassan','Maryam','Ahmed','Hira','Saad','Mahnoor','Fahad','Amna','Danish','Iqra','Omer','Sana','Talha','Rabia','Shahzaib','Noor','Junaid','Laiba','Haris','Areeba','Waleed','Kinza','Faizan','Mehak','Taimoor','Alina','Asad','Anum','Zohaib','Komal','Shayan','Eman','Rayyan','Hafsa'];
const LAST=['Khan','Ahmed','Malik','Butt','Sheikh','Chaudhry','Qureshi','Raza','Javed','Iqbal'];
let HIST=[];
function genHist(){
 const r=rng(20261209),out=[],now=Date.now(),t0=new Date();t0.setHours(0,0,0,0);
 const pop=[['wehshi',22],['fillet',18],['tortilla',14],['crispywings',12],['wehshimax',8],['nuggwrap',9],['gochu',7],['nuggs',6],['filletmax',5],['ramiwings',6],['nuggmeal',6],['raminuggs',5],['balti',2],['tanji',3]];
 const tot=pop.reduce((a,p)=>a+p[1],0);const pick=()=>{let x=r()*tot;for(const p of pop){if((x-=p[1])<0)return p[0]}return 'wehshi'};
 const hrs=[[12,4],[13,6],[14,5],[15,3],[16,2],[17,3],[18,5],[19,8],[20,10],[21,10],[22,8],[23,5],[0,3],[1,1]];const ht=hrs.reduce((a,h)=>a+h[1],0);
 const hour=()=>{let x=r()*ht;for(const h of hrs){if((x-=h[1])<0)return h[0]}return 20};
 const cust=Array.from({length:60},(_,i)=>({name:NAMES[i%40]+' '+LAST[(i*7)%10],phone:'9230'+String(10000000+Math.floor(r()*89999999))}));
 for(let d=150;d>=0;d--){
  const day=new Date(t0.getTime()-d*864e5),wd=day.getDay();
  let n=12+Math.floor(r()*9)+(wd===5||wd===6||wd===0?9:0)+Math.floor((150-d)/25);
  for(let k=0;k<n;k++){
   const h=hour(),t=day.getTime()+(h<6?24+h:h)*36e5+Math.floor(r()*60)*6e4;if(t>now)continue;
   const items=[];const m=1+(r()<.45?1:0)+(r()<.15?1:0);let total=0;
   for(let j=0;j<m;j++){const id=pick(),it=BASE_ITEMS.find(i=>i.id===id),q=r()<.2?2:1;let p=it.sizes?(r()<.5?it.sizes.smol:it.sizes.large):it.price;if(it.meal&&r()<.4)p+=MEAL_P;if(r()<.3)p+=70;total+=p*q;items.push([id,q])}
   if(r()<.35){items.push(['coke',1]);total+=200}
   const typ=r()<.6?'delivery':'takeaway';if(typ==='delivery'&&total<3000)total+=150;
   const online=r()<.48,c=cust[Math.floor(r()*cust.length)];
   out.push({t,total:online?Math.round(total/1.16*1.08):total,type:typ,online,items,cust:c,rating:r()<.3?(r()<.82?5:r()<.6?4:2):0});
  }}
 return out.sort((a,b)=>a.t-b.t);
}
HIST=genHist();

/* ================= PRICING ================= */
const item=id=>S.items.find(i=>i.id===id);
const avail=it=>it&&!it.deleted&&it.avail!==false;
const menuItems=()=>S.items.filter(i=>!i.deleted);
const offOf=it=>Math.max(0,Math.min(60,(it&&it.off)|0));
function rawBase(it,size){return it.sizes?(it.sizes[size]||it.sizes.smol):it.price}
function base(it,size){const r=rawBase(it,size),o=offOf(it);return o?Math.round(r*(1-o/100)):r}
function specials(){const nw=S.items.filter(i=>i.isNew&&avail(i)),dl=S.items.filter(i=>offOf(i)&&avail(i));return{nw,dl,any:nw.length+dl.length>0}}
function specialsLine(c){const sp=specials();if(!sp.any)return '';const a=[];sp.nw.forEach(i=>a.push(L(c,`✨ Naya: *${i.name}*`,`✨ New: *${i.name}*`)));sp.dl.forEach(i=>a.push(`🔥 *${i.name}* ${offOf(i)}% off (${rs(rawBase(i,'smol'))} → ${rs(base(i,'smol'))})`));return a.join('\n')}
function spIntro(c){if(!specials().any||c.spShown)return '';c.spShown=true;return '\n\n'+L(c,'Aaj ke liye khaas:','Today’s specials:')+'\n'+specialsLine(c)}
function linePrice(l){const it=item(l.item);if(!it)return 0;let p=base(it,l.size);for(const a of l.addons||[]){const x=ADDONS.find(y=>y.id===a);if(x)p+=x.p}if(l.meal)p+=MEAL_P+(SEASON.find(s=>s.id===l.season)?.p||0)+(l.upsize?UP_P:0);return p*(l.qty||1)}
function lineLabel(l,short){const it=item(l.item);if(!it)return '';let s=(l.qty>1?l.qty+'× ':'')+it.name+(it.sizes?' ('+(l.size==='large'?'Large':'Smol')+')':'')+(l.variant?' · '+l.variant:'');const d=[];if(l.sauces?.length)d.push(l.sauces.map(x=>SAUCES.find(y=>y.id===x)?.n).join(' + ')+' sauce');if(l.addons?.length)d.push('+ '+l.addons.map(x=>ADDONS.find(y=>y.id===x)?.n).join(', '));if(l.meal)d.push('Meal: '+(SEASON.find(s=>s.id===l.season)?.n||'Plain fries')+', '+(l.drink==='sprite'?'Sprite':'Coke')+(l.upsize?', upsized':''));if(l.note)d.push('Note: '+l.note);return short?s:{s,d:d.join(' · ')}}
const isDigital=p=>p==='wallet'||p==='card'||p==='bank';
function totals(c){const sub=c.cart.reduce((a,l)=>a+linePrice(l),0);const fee=c.orderType==='delivery'&&sub>0&&!(S.settings.freeAbove>0&&sub>=S.settings.freeAbove)?S.settings.fee:0;const cash=sub+fee;const online=S.settings.online?Math.round(cash/1.16*1.08):cash;return{sub,fee,cash,online,save:cash-online}}

/* ================= CONVERSATIONS ================= */
function convo(p){if(!S.convos[p])S.convos[p]={msgs:[],cart:[],stage:'browse',orderType:null,address:'',table:'',pay:null,paused:false,lang:'ur',upsold:false,lastOrder:null,unread:0};return S.convos[p]}
function push(p,m){const c=convo(p);m.id=uid();m.t=Date.now();c.msgs.push(m);if(c.msgs.length>160)c.msgs.splice(0,c.msgs.length-160);if(m.from!=='cust'&&view!=='chat'&&p===S.active)badge.chat++;return m}
const L=(c,ur,en)=>c.lang==='en'?en:ur;
let typingFor=null,chain=Promise.resolve();
function setTyping(p,on){typingFor=on?p:null;renderTyping()}
function botSay(p,m,delay=520){chain=chain.then(()=>new Promise(res=>{setTyping(p,true);later(()=>{setTyping(p,false);push(p,Object.assign({from:'bot',type:'text'},m));commit();res()},delay)}));return chain}
function detectLang(c,text){if(/[\u0600-\u06ff]/.test(text)){c.lang='ur';return}const t=norm(text);if(/\b(hai|hain|kya|chahiye|chaiye|mujhe|aur|karo|kardo|krdo|kar do|dikhao|bhai|yaar|wala|wali|kitna|kitne|nahi|nhi|haan|bas|acha|theek|thik|bhejo|dena|de do|mein|ka|ki|ke|hy|h|maine|mera|meri|diya|kr|kar|gaya|gya|hoga|shukriya)\b/.test(t))c.lang='ur';else if(t.split(' ').length>=3&&/\b(the|please|i|want|can|could|my|with|and|is|what|how|you|get|have|need|would|like)\b/.test(t))c.lang='en'}

/* ---------- canned message builders ---------- */
function cartCard(c,title){const T=totals(c);return{type:'cart',title:title||L(c,'🛒 Aapka order','🛒 Your order'),lines:c.cart.map(l=>({...lineLabel(l),p:linePrice(l)})),T,showPay:false}}
function menuMsgs(p){const c=convo(p);return[{type:'text',menu:true,sp:'',text:L(c,'Hamara menu neeche list mein hai 👇 Har burger aur wrap ke saath *1–2 sauces free*. List se select karein, ya seedha likh dein (jaise "2 wehshi burger garlic sauce").','Our menu is in the list below 👇 Every burger and wrap comes with *1–2 free sauces*. Pick from the list, or just type your order (e.g. "2 wehshi burgers with garlic sauce").'),buttons:[{id:'list',t:L(c,'📋 Menu dekhein','📋 View menu')},{id:'reco',t:'⭐ Best sellers'}]}]}
function bestSellers(n=3){const cnt={};for(const o of HIST.slice(-600))for(const [id,q] of o.items)if(item(id)&&item(id).cat!=='drinks')cnt[id]=(cnt[id]||0)+q;return Object.entries(cnt).sort((a,b)=>b[1]-a[1]).map(x=>x[0]).filter(id=>avail(item(id))).slice(0,n)}
function addedFollowups(p,lines){
 const c=convo(p),out=[];const txt=L(c,'Ji bilkul, add kar diya ✅','Sure, added ✅')+'\n'+lines.map(l=>'• '+lineLabel(l,true)+((l.sauces||[]).length?' – '+l.sauces.map(x=>SAUCES.find(y=>y.id===x).n).join(' + '):'')).join('\n');
 out.push({type:'text',text:txt});
 const needS=lines.find(needsSauce)||lines.find(l=>item(l.item).sauces&&!reqS(item(l.item))&&!(l.sauces||[]).length&&!l.noSauce);
 const needSize=lines.find(l=>item(l.item).sizes&&l.sizeGuess);
 if(needS&&reqS(item(needS.item))){out.push(saucePrompt(c,needS));return out}
 else if(needS){const n=item(needS.item).sauces;out.push({type:'text',text:L(c,`${item(needS.item).name} ke saath konsi ${n>1?n+' sauces':'sauce'}? (free hai)\nJalapeño 🌶 · Chipotle 🌶🌶 · Atomic 🌶🌶🌶 · Garlic · Greek (honey mustard) · Mushroom`,`Which ${n>1?n+' sauces':'sauce'} with the ${item(needS.item).name}? (free)\nJalapeño 🌶 · Chipotle 🌶🌶 · Atomic 🌶🌶🌶 · Garlic · Greek (honey mustard) · Mushroom`),buttons:[{id:'edit:'+needS.id,t:L(c,'🥫 Sauce select karein','🥫 Choose sauce')},{id:'nosauce:'+needS.id,t:L(c,'Bina sauce','No sauce')}]})}
 if(needSize)out.push({type:'text',text:L(c,`${item(needSize.item).name} *Smol* rakha hai (${rs(item(needSize.item).sizes.smol)}). Large chahiye?`,`I’ve put the ${item(needSize.item).name} as *Smol* (${rs(item(needSize.item).sizes.smol)}). Want it large?`),buttons:[{id:'large:'+needSize.id,t:L(c,'Make it Large (+Rs 310)','Make it Large (+Rs 310)')}]});
 const mealable=c.cart.filter(l=>item(l.item)?.meal&&!l.meal);
 const btn=[{id:'more',t:L(c,'➕ Add more','➕ Add more')},{id:'checkout',t:L(c,'✅ Checkout','✅ Checkout')}];
 if(mealable.length&&!c.upsold){c.upsold=true;btn.unshift({id:'meal',t:L(c,'🍟 Make it a meal +350','🍟 Make it a meal +350')})}
 out.push(Object.assign(cartCard(c),{buttons:btn}));
 return out;
}
function advanceCheckout(p){
 const c=convo(p),out=[];
 if(!c.cart.length){out.push({type:'text',text:L(c,'Abhi cart khaali hai 🙂 Kya order karenge?','Your cart is empty 🙂 What would you like?'),buttons:[{id:'list',t:L(c,'📋 Menu dekhein','📋 View menu')}]});return out}
 const ns=c.cart.find(needsSauce);if(ns){c.stage='browse';c._sb=true;out.push(saucePrompt(c,ns));return out}
 if(!c.orderType){c.stage='type';out.push({type:'text',text:L(c,'Order kaise chahiye?','How would you like your order?'),buttons:[{id:'type:delivery',t:'🛵 Delivery'},{id:'type:takeaway',t:'🥡 Takeaway'}]});return out}
 if(c.orderType==='delivery'&&!c.address){c.stage='address';out.push({type:'text',text:L(c,'Delivery address bhej dein (area aur ghar no.), ya location share kar dein 📍',' Please send your delivery address (area + house no.), or share your location 📍').trim(),buttons:[{id:'loc',t:'📍 Share location'}]});return out}
 if(c.orderType==='dinein'&&!c.table){c.stage='table';out.push({type:'text',text:L(c,'Aap konsi table pe hain? Table number bata dein.','Which table are you at? Send the table number.')});return out}
 if(!c.pay){c.stage='payment';const T=totals(c);const card=cartCard(c,L(c,'🧾 Order summary','🧾 Order summary'));card.showPay=true;out.push(card);
  out.push({type:'text',text:S.settings.online&&T.save>0?L(c,`Payment kaise karenge?\n💳 Online (JazzCash / Easypaisa / card): *${rs(T.online)}*\n💵 Cash: *${rs(T.cash)}*\nOnline pay karein aur *${rs(T.save)} bachayein* (8% tax instead of 16%).`,`How would you like to pay?\n💳 Online (JazzCash / Easypaisa / card): *${rs(T.online)}*\n💵 Cash: *${rs(T.cash)}*\nPay online and *save ${rs(T.save)}* (8% tax instead of 16%).`):L(c,'Payment kaise karenge?','How would you like to pay?'),buttons:[{id:'pay:wallet',t:'📲 JazzCash / Easypaisa'},{id:'pay:card',t:'💳 Card'},{id:'pay:cash',t:'💵 Cash'}]});return out}
 c.stage='confirm';const T=totals(c),amt=isDigital(c.pay)?T.online:T.cash;
 const where=c.orderType==='delivery'?'🛵 '+c.address:c.orderType==='dinein'?'🍽 Table '+c.table:'🥡 Takeaway';
 out.push({type:'text',text:L(c,`Confirm kar dein 👇\n${c.cart.map(l=>'• '+lineLabel(l,true)).join('\n')}\n${where}\nPayment: ${payName(c.pay)} · *${rs(amt)}*`,`Please confirm 👇\n${c.cart.map(l=>'• '+lineLabel(l,true)).join('\n')}\n${where}\nPayment: ${payName(c.pay)} · *${rs(amt)}*`),buttons:[{id:'confirm',t:L(c,'✅ Confirm order','✅ Confirm order')},{id:'editcart',t:L(c,'✏️ Change something','✏️ Change something')}]});
 return out;
}
const payName=p=>({wallet:'JazzCash / Easypaisa',card:'Card',cash:'Cash',bank:'Bank transfer'})[p]||'—';
const ETA={delivery:'35–45 min',takeaway:'15–20 min',dinein:'15–20 min'};
function placeOrder(p){
 const c=convo(p),out=[];if(!c.cart.length||!c.orderType||!c.pay)return advanceCheckout(p);
 const T=totals(c),id='BD'+(S.seq++),cu=S.customers[p]||(S.customers[p]={name:'Customer',phone:p,orders:0,spent:0,last:null});
 const o={id,phone:p,name:cu.name,lines:JSON.parse(JSON.stringify(c.cart)),type:c.orderType,address:c.address,table:c.table,pay:c.pay,total:isDigital(c.pay)?T.online:T.cash,fee:T.fee,sub:T.sub,paid:false,claimed:false,status:'new',t:Date.now(),ev:[{s:'new',t:Date.now()}]};
 S.orders.push(o);S.lastOrderOf[p]=JSON.parse(JSON.stringify(c.cart));cu.orders++;cu.spent+=o.total;cu.last=Date.now();
 c.lastOrder=id;c.cart=[];c.stage='placed';c.orderType=null;c.address='';c.table='';c.pay=null;c.upsold=false;
 badge.kitchen++;badge.owner++;newOrderAlert();toast('New order #'+id+' sent to the kitchen');
 out.push({type:'text',text:L(c,`🎉 Order *#${id}* place ho gaya!\nKitchen ko bhej diya hai. Andazan waqt: *${ETA[o.type]}*.\nMain yahin updates deta rahunga.`,`🎉 Order *#${id}* is placed!\nIt’s gone to the kitchen. Estimated time: *${ETA[o.type]}*.\nI’ll keep you posted right here.`)});
 if(o.pay==='wallet')out.push({type:'text',text:L(c,`📲 *${rs(o.total)}* is account pe bhej dein:\nJazzCash / Easypaisa: 0300-0000000 (demo number)\nReference: *${id}*\nPhir payment ka *screenshot* yahin bhej dein 📸 Kitchen confirm karte hi order banna shuru ho jayega.`,`📲 Please send *${rs(o.total)}* to:\nJazzCash / Easypaisa: 0300-0000000 (demo number)\nReference: *${id}*\nThen send the payment *screenshot* here 📸 The kitchen starts as soon as it’s confirmed.`),buttons:[{id:'attach',t:L(c,'📎 Screenshot bhejein','📎 Send screenshot')}]});
 if(o.pay==='card')out.push({type:'text',text:L(c,o.type==='delivery'?'💳 Rider card machine le kar aayega.':'💳 Counter pe card se pay kar dein.',o.type==='delivery'?'💳 The rider will bring a card machine.':'💳 You can pay by card at the counter.')});
 return out;
}

/* ================= BUTTONS ================= */
function onButton(p,b){
 const c=convo(p);const [k,arg]=b.id.split(/:(.*)/s);
 push(p,{from:'cust',type:'text',text:b.t});commit();
 if(c.paused)return;
 const send=list=>list.forEach(m=>botSay(p,m,380));
 if(k==='menu')return send(menuMsgs(p));
 if(k==='list'||k==='more')return openList();
 if(k==='reco'){const ids=bestSellers(3);return send([{type:'text',text:L(c,'⭐ Sab se zyada bikne wale:\n','⭐ Our best sellers:\n')+ids.map((id,i)=>`${i+1}. *${item(id).name}* – ${rs(base(item(id),'smol'))}\n   ${item(id).desc}`).join('\n'),buttons:ids.map(id=>({id:'item:'+id,t:'➕ '+item(id).name.slice(0,18)}))}])}
 if(k==='item')return openFlow(arg);
 if(k==='edit')return openFlow(null,arg);
 if(k==='large'){const l=c.cart.find(x=>x.id===arg);if(l){l.size='large';delete l.sizeGuess}commit();return send([cartCard(c)])}
 if(k==='nosauce'){const l=c.cart.find(x=>x.id===arg);if(l)l.noSauce=true;commit();return send([{type:'text',text:L(c,'Theek hai, bina sauce 👍','No sauce, got it 👍')}])}
 if(k==='meal'){c.cart.forEach(l=>{if(item(l.item)?.meal&&!l.meal){l.meal=true;l.season='plain';l.drink='coke'}});commit();return send([{type:'text',text:L(c,'🍟 Meal bana diya: plain fries + Coke. Desi/Walayti seasoning (+10) ya Sprite chahiye to bata dein.','🍟 Made it a meal: plain fries + Coke. Tell me if you want Desi/Walayti seasoning (+10) or Sprite.')},Object.assign(cartCard(c),{buttons:[{id:'more',t:'➕ Add more'},{id:'checkout',t:'✅ Checkout'}]})])}
 if(k==='checkout')return send(advanceCheckout(p));
 if(k==='type'){c.orderType=arg;commit();return send(advanceCheckout(p))}
 if(k==='loc'){c.address='📍 Pinned location: Street 12, DHA Phase 5, Lahore';commit();return send(advanceCheckout(p))}
 if(k==='pay'){c.pay=arg;commit();return send(advanceCheckout(p))}
 if(k==='confirm'){if(c.stage!=='confirm')return send(advanceCheckout(p));return send(placeOrder(p))}
 if(k==='editcart'){c.stage='browse';c.pay=null;commit();openCart();return}
 if(k==='paid'){return send([{type:'text',text:L(c,'Shukriya! 🙏 Payment ka *screenshot* yahin bhej dein (📎).','Thanks! 🙏 Please send the payment *screenshot* here (📎).'),buttons:[{id:'attach',t:'📎 Send screenshot'}]}])}
 if(k==='rate'){const [n,id]=arg.split(':');S.feedback.push({id,phone:p,n:+n,t:Date.now()});const o=S.orders.find(x=>x.id===id);if(o)o.rating=+n;if(+n<=2)badge.owner++;c.stage='feedback';c.fbOrder=id;commit();return send([{type:'text',text:+n>=4?L(c,'Wah, bohat shukriya! ⭐ Koi cheez jo hum aur behtar kar sakte hain? Likh dein, ya "skip".','Thank you so much! ⭐ Anything we could do even better? Type it, or "skip".'):L(c,'Maazrat chahte hain 🙏 Kya masla hua? Bata dein, manager khud dekhega.','We’re really sorry 🙏 What went wrong? Tell us and the manager will look into it personally.')}])}
 if(k==='reorder'){const last=S.lastOrderOf[p];if(last){c.cart=JSON.parse(JSON.stringify(last)).map(l=>({...l,id:uid()}));commit();return send([Object.assign(cartCard(c,L(c,'🔁 Pichla order','🔁 Same as last time')),{buttons:[{id:'more',t:'➕ Add more'},{id:'checkout',t:'✅ Checkout'}]})])}}
 if(k==='combo'){const [lid,ss]=String(arg||'').split('|');const l=c.cart.find(x=>x.id===lid);if(!l)return;l.sauces=[...new Set([...(l.sauces||[]),...ss.split('+').filter(x=>SAUCES.some(y=>y.id===x))])].slice(0,reqS(item(l.item))||2);commit();return send(needsSauce(l)?[saucePrompt(c,l)]:sauceDone(c,l))}
 if(k==='staff'||k==='staffyes'){const r=c.offerHO||'Customer asked for the manager';c.offerHO='';return handover(p,r)}
 if(k==='staffno'){c.offerHO='';commit();return send([{type:'text',text:L(c,'Ji theek hai 😊 Main yahin hoon. Bataiye aap ke liye kya laaun?','No problem 😊 I’m right here. What can I get you?'),buttons:[{id:'list',t:L(c,'📋 Menu dekhein','📋 View menu')}]}])}
 if(k==='say')return brain(p,b.t);
}
function handover(p,reason){const c=convo(p);c.paused=true;c.offerHO='';c.handover=reason;badge.owner++;commit();botSay(p,{type:'text',text:L(c,'Ji zaroor 🙏 Hamare manager abhi isi chat mein aap se baat karenge. Bas ek minute.','Of course 🙏 Our manager will reply to you right here in a minute.')})}
function offerMsg(c){return{type:'text',text:L(c,'Kya main aap ko hamare manager se connect kar doon? 🙋','Would you like me to connect you to our manager? 🙋'),buttons:staffBtns(c)}}
function staffBtns(c){return[{id:'staffyes',t:L(c,'Haan, connect karein','Yes, connect me')},{id:'staffno',t:L(c,'Nahi, shukriya','No, thanks')}]}

/* ================= OFFLINE BRAIN ================= */
const ALIAS=[['filletmax',['fillet pro max','fillet promax','filet pro max','fillet no bun','fillet bina bun']],['wehshimax',['wehshi pro max','wehshi promax','wahshi pro max','wehshi no bun','wehshi bina bun']],['nuggmeal',['nugg meal','nugget meal','nuggets meal','nug meal']],['nuggwrap',['nugg wrap','nugget wrap','nuggets wrap','nug wrap']],['tortilla',['tortilla wrap','tortila wrap','tortilla','tortila']],['fillet',['fillet burger','filet burger','fillet','filet','fillay']],['wehshi',['wehshi burger','wahshi burger','wehshi','wahshi','vehshi','wehshy','wehshii']],['crispywings',['crispy wings','crispy wing']],['gochu',['gochu wings','gochu']],['raminuggs',['rami nuggs','rami nuggets','rami nugget','rami nugs']],['ramiwings',['rami wings','rami wing','rami']],['tanji',['tanji wings','tanji']],['balti',['balti','bucket']],['nuggs',['nuggs','nuggets','nugget','nugs']],['coke',['coke','cola','coca cola']],['sprite',['sprite','7up']],['water',['water','pani','paani']]];
const SAL=[['greek',['greek','greak','grek','honey mustard']],['jalapeno',['jalapeno sauce','jalapeno','jalapeo','jalepeno','jalapino','halapeno','jalapenu']],['chipotle',['chipotle','chipotlay','chiptole','chipotel','chipottle','shipotle','chipotly']],['atomic',['atomic','atomik','atomc']],['garlic',['garlic','garlik','garlick','lehsan','lahsan']],['mushroom',['mushroom sauce','mushroom','mashroom','mushrom','mushroon']]];
const AAL=[['patty',['double patty','extra patty','2 patty']],['cheese',['extra cheese','cheese','cheez']],['pickles',['pickles','pickle','achar']],['corn',['sweet corn','corn','makai']],['shrooms',['extra mushroom','shrooms','mushrooms']],['jal',['extra jalapeno','jalapenos']],['dip',['sauce dip','extra dip','dip']]];
const NUM={ek:1,aik:1,one:1,a:1,an:1,do:2,two:2,teen:3,three:3,char:4,chaar:4,four:4,panch:5,paanch:5,five:5,che:6,chay:6,six:6};

// New menu items added by the owner need a name the chat can recognise.
function syncAlias(){for(const i of S.items)if(i.custom&&!ALIAS.some(a=>a[0]===i.id))ALIAS.push([i.id,[norm(i.name)]])}
