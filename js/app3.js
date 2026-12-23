async function brainRun(p,text){
 const c=convo(p);detectLang(c,text);await chain;
 // The AI answers first. Only two replies skip it: yes/no to "shall I call the manager?" and the comment after a rating.
 if(quickFirst(p,text))return;
 // Each customer gets up to AI_LIMIT AI replies a day; after that the manager takes the chat.
 const dk=dayKey(Date.now());if(!c.ai||c.ai.d!==dk)c.ai={d:dk,n:0};
 if(AI_LIMIT&&c.ai.n>=AI_LIMIT){c.paused=true;c.offerHO='';c.handover='Reached '+AI_LIMIT+' AI messages today';badge.owner++;commit();botSay(p,{type:'text',text:L(c,'Aap ki behtar madad ke liye ab hamare manager isi chat mein aap se baat karenge 🙋 Bas thora intezar.','To help you better, our manager will continue this chat with you 🙋 Just a moment.')});await chain;return}
 c.ai.n++;
 const order=[];if(serverOK!==false)order.push('server');if(S.settings.groqKey)order.push('groq');if(!order.length&&sampleNS)order.push('claude');
 let tries=0;
 for(const kind of order){if(tries++)await new Promise(r=>later(r,1500));
  setTyping(p,true);
  try{const out=kind==='server'?await serverBrain(p):kind==='groq'?await groq(p):await claudeBrain(p);setTyping(p,false);
   lastBrain=brainLabel(kind);lastErr='';renderBrain();
   let follow=applyActions(p,out.actions||[]);commit();
   let reply=String(out.reply||'').trim();
   let extra=follow.some(m=>m.buttons)?[]:(Array.isArray(out.buttons)?out.buttons.slice(0,3).map(x=>({id:'say',t:String(x).slice(0,24)})):[]);
   if(c._sb){delete c._sb;reply=L(c,'Ji zaroor! Bas ek cheez reh gayi 👇','Sure! Just one thing first 👇')}
   const mm=follow.find(m=>m.menu&&!m.pics);
   if(mm&&reply){follow=follow.filter(m=>m!==mm);extra=mm.buttons;if(mm.sp&&![...specials().nw,...specials().dl].some(i=>reply.toLowerCase().includes(i.name.toLowerCase())))reply+='\n\n'+mm.sp}
   if(c._offer){delete c._offer;if(reply&&/\?/.test(reply))extra=staffBtns(c);else follow.push(offerMsg(c))}
   if(reply&&!c.spShown&&[...specials().nw,...specials().dl].some(i=>reply.toLowerCase().includes(i.name.toLowerCase())))c.spShown=true;
   if(reply)botSay(p,{type:'text',text:reply.slice(0,900),buttons:extra.length?extra:undefined},250);
   follow.forEach(m=>botSay(p,m,380));
   if(!reply&&!follow.length)offline(p,text);
   await chain;return}
  catch(e){setTyping(p,false);lastErr=(kind==='server'?'Server: ':kind==='groq'?'Groq: ':'Claude: ')+String(e.message||e).slice(0,200)}}
 console.warn('Orda AI did not answer, backup brain replied:',lastErr);lastBrain='Backup brain';renderBrain();
 if(!quick(p,text))offline(p,text);await chain}

/* ================= MENU IMAGE (canvas) ================= */
let menuURL='',menuKey='';
function drawMenu(){
 const k=JSON.stringify([S.settings.brand,S.items.map(i=>[i.name,i.price,i.sizes,i.avail,i.isNew,i.off])]);if(k===menuKey&&menuURL)return menuURL;
 const cv=$('#cv'),g=cv.getContext('2d'),W=1080,H=1560,Y='#F5B521',C='#1d1d1b';
 g.fillStyle='#fffdf7';g.fillRect(0,0,W,H);
 g.fillStyle=C;g.fillRect(0,0,W,250);g.fillStyle=Y;g.font='96px Anton, Impact, sans-serif';g.textAlign='center';g.fillText(S.settings.brand.toUpperCase(),W/2,140);
 g.font='600 30px Inter, sans-serif';g.fillStyle='#e9e6dc';g.fillText('WRAPS · BURGERS · WINGS · NUGGETS  —  ORDER ON WHATSAPP',W/2,200);
 const col=(x,y,cats)=>{for(const cid of cats){const its=menuItems().filter(i=>i.cat===cid);if(!its.length)continue;g.textAlign='left';g.fillStyle=Y;g.fillRect(x,y-44,10,52);g.fillStyle=C;g.font='56px Anton, Impact, sans-serif';g.fillText(CATS.find(c=>c.id===cid).n.toUpperCase(),x+24,y);y+=22;
  for(const it of its){y+=44;g.font='600 31px Inter, sans-serif';g.fillStyle=avail(it)?C:'#a8a59c';g.textAlign='left';g.fillText(it.name+(avail(it)?'':'  (sold out)'),x,y);if(it.isNew&&avail(it)){const w=g.measureText(it.name).width;g.fillStyle=Y;g.fillRect(x+w+10,y-25,64,30);g.fillStyle=C;g.font='800 19px Inter, sans-serif';g.fillText('NEW',x+w+20,y-3)}g.textAlign='right';g.font='700 29px Inter, sans-serif';g.fillStyle=!avail(it)?'#a8a59c':offOf(it)?'#b3261e':C;g.fillText((offOf(it)?offOf(it)+'% OFF  ':'')+(it.sizes?base(it,'smol')+' / '+base(it,'large'):String(base(it))),x+470,y);
   if(it.desc){y+=28;g.textAlign='left';g.font='24px Inter, sans-serif';g.fillStyle='#6a6862';g.fillText(it.desc.length>40?it.desc.slice(0,39)+'…':it.desc,x,y)}}
  y+=60}return y};
 const y1=col(60,350,['wraps','burgers','nobun','meals']),y2=col(560,350,['wings','nuggets','drinks']);
 let y=Math.max(y1,y2)-10;g.fillStyle=Y;g.fillRect(0,y,W,H-y);g.fillStyle=C;g.textAlign='center';
 g.font='54px Anton, Impact, sans-serif';g.fillText('MAKE IT SAUCY: ANY 2 SAUCES FREE',W/2,y+80);
 g.font='600 28px Inter, sans-serif';g.fillText(SAUCES.map(s=>s.n+(s.h?' '+'✱'.repeat(s.h):'')).join('  ·  '),W/2,y+132);
 g.font='600 21px Inter, sans-serif';g.fillText('Add-ons: '+ADDONS.filter(a=>a.p===70).map(a=>a.n).join(', ')+' Rs 70 · Double patty Rs 600 · Dip Rs 200',W/2,y+190);
 g.fillText('Make it a meal: fries + drink Rs 350 · Walayti / Desi seasoning +10 · Upsize +50',W/2,y+236);
 g.font='700 23px Inter, sans-serif';g.fillText('Smol / Large · prices in Rs, inclusive of tax · ✱ = heat · concept demo by Orda',W/2,y+296);
 menuURL=cv.toDataURL('image/jpeg',.86);menuKey=k;return menuURL}

/* ================= SHEETS (list + flow + cart) ================= */
const sheet=$('#sheet'),sh=$('#sh');
function closeSheet(){sheet.classList.remove('on')}
sheet.addEventListener('click',e=>{if(e.target===sheet)closeSheet()});
function openList(){
 sh.innerHTML=`<div class="shh"><b>Menu</b><button type="button" data-x aria-label="Close">✕</button></div><div class="shb">${CATS.map(cat=>{const its=menuItems().filter(i=>i.cat===cat.id);return its.length?`<div class="sec">${esc(cat.n)}</div>`+its.map(i=>`<div class="opt${avail(i)?'':' dis'}" data-item="${esc(i.id)}" role="button" tabindex="0"><span class="nm">${esc(i.name)}<small>${esc(i.desc||'')}${avail(i)?'':' · sold out'}</small></span><span class="pr">${i.isNew?'✨ NEW · ':''}${offOf(i)?offOf(i)+'% off · ':''}${i.sizes?rs(base(i,'smol'))+'+':rs(base(i))}</span></div>`).join(''):''}).join('')}</div>`;
 sheet.classList.add('on')}
let F=null;
function openFlow(itemId,lineId){
 const c=convo(S.active);let l=lineId?c.cart.find(x=>x.id===lineId):null;const it=item(l?l.item:itemId);if(!it||(!l&&!avail(it)))return;
 F={edit:!!l,lineId,l:l?JSON.parse(JSON.stringify(l)):{id:uid(),item:it.id,qty:1,size:it.sizes?'smol':undefined,sauces:[],addons:[],meal:false,season:'plain',drink:'coke',upsize:false,variant:it.variants?it.variants[0]:undefined,note:''}};
 if(!F.l.season)F.l.season='plain';if(!F.l.drink)F.l.drink='coke';delete F.l.sizeGuess;renderFlow();sheet.classList.add('on')}
function renderFlow(){
 const l=F.l,it=item(l.item),n=it.sauces||0;
 sh.innerHTML=`<div class="shh"><b>${esc(it.name)}</b><button type="button" data-x aria-label="Close">✕</button></div><div class="shb">
 <div class="hint" style="color:#667781;margin-top:6px">${esc(it.desc||'')}</div>
 ${it.sizes?`<div class="sec">Size</div>`+['smol','large'].map(s=>`<label class="opt"><input type="radio" name="sz" value="${s}" ${l.size===s?'checked':''}><span class="nm">${s==='smol'?'Smol':'Large'}</span><span class="pr">${rs(it.sizes[s])}</span></label>`).join(''):''}
 ${it.variants?`<div class="sec">Style</div>`+it.variants.map(v=>`<label class="opt"><input type="radio" name="vr" value="${esc(v)}" ${l.variant===v?'checked':''}><span class="nm">${esc(v)}</span></label>`).join(''):''}
 ${n?`<div class="sec">${reqS(it)?'Choose 1 or 2 sauces · required (free)':'Sauces · pick up to '+n+' (free)'}</div>`+SAUCES.map(s=>{const on=l.sauces.includes(s.id),dis=!on&&l.sauces.length>=n;return`<label class="opt${dis?' dis':''}"><input type="checkbox" name="sc" value="${s.id}" ${on?'checked':''} ${dis?'disabled':''}><span class="nm">${esc(s.n)} ${'🌶'.repeat(s.h)}<small>${esc(s.d)}</small></span></label>`}).join(''):''}
 ${it.addons?`<div class="sec">Add-ons</div>`+ADDONS.map(a=>`<label class="opt"><input type="checkbox" name="ad" value="${a.id}" ${l.addons.includes(a.id)?'checked':''}><span class="nm">${esc(a.n)}</span><span class="pr">+${rs(a.p)}</span></label>`).join(''):''}
 ${it.meal?`<div class="sec">Make it a meal</div><label class="opt"><input type="checkbox" name="ml" ${l.meal?'checked':''}><span class="nm">Fries + drink</span><span class="pr">+${rs(MEAL_P)}</span></label>${l.meal?SEASON.map(s=>`<label class="opt"><input type="radio" name="se" value="${s.id}" ${l.season===s.id?'checked':''}><span class="nm">${esc(s.n)}</span><span class="pr">${s.p?'+'+rs(s.p):''}</span></label>`).join('')+['coke','sprite'].map(d=>`<label class="opt"><input type="radio" name="dr" value="${d}" ${l.drink===d?'checked':''}><span class="nm">${d==='coke'?'Coke':'Sprite'}</span></label>`).join('')+`<label class="opt"><input type="checkbox" name="up" ${l.upsize?'checked':''}><span class="nm">Upsize fries &amp; drink</span><span class="pr">+${rs(UP_P)}</span></label>`:''}`:''}
 <div class="sec">Quantity</div><div class="qty"><button type="button" data-q="-1" aria-label="Less">−</button><b>${l.qty}</b><button type="button" data-q="1" aria-label="More">+</button></div>
 <input class="note" name="nt" maxlength="80" placeholder="Note for the kitchen (optional)" value="${esc(l.note||'')}">
 </div><div class="shf">${reqS(it)&&!l.sauces.length?`<button type="button" disabled>Choose at least 1 sauce</button>`:`<button type="button" data-addflow>${F.edit?'Update':'Add to order'} · ${rs(linePrice(l))}</button>`}</div>`}
sh.addEventListener('change',e=>{if(!F)return;const t=e.target,l=F.l,it=item(l.item);
 if(t.name==='sz')l.size=t.value;if(t.name==='vr')l.variant=t.value;
 if(t.name==='sc'){if(t.checked&&!l.sauces.includes(t.value)&&l.sauces.length<(it.sauces||0))l.sauces.push(t.value);if(!t.checked)l.sauces=l.sauces.filter(x=>x!==t.value)}
 if(t.name==='ad'){if(t.checked)l.addons.push(t.value);else l.addons=l.addons.filter(x=>x!==t.value)}
 if(t.name==='ml')l.meal=t.checked;if(t.name==='se')l.season=t.value;if(t.name==='dr')l.drink=t.value;if(t.name==='up')l.upsize=t.checked;
 const sc=sh.querySelector('.shb').scrollTop;renderFlow();sh.querySelector('.shb').scrollTop=sc});
sh.addEventListener('input',e=>{if(F&&e.target.name==='nt')F.l.note=e.target.value});
sh.addEventListener('click',e=>{const t=e.target.closest('button,[data-item]');if(!t)return;
 if(t.hasAttribute('data-x')){closeSheet();F=null;return}
 if(t.dataset.item){const it=item(t.dataset.item);if(avail(it))openFlow(it.id);return}
 if(t.dataset.q){F.l.qty=Math.max(1,Math.min(20,F.l.qty+(+t.dataset.q)));const sc=sh.querySelector('.shb').scrollTop;renderFlow();sh.querySelector('.shb').scrollTop=sc;return}
 if(t.hasAttribute('data-addflow')){const p=S.active,c=convo(p),l=F.l;if(needsSauce(l))return;if(!l.note)delete l.note;
  if(F.edit){const i=c.cart.findIndex(x=>x.id===F.lineId);if(i>=0)c.cart[i]=l}else c.cart.push(l);
  if(c.stage!=='browse'){c.stage='browse';c.pay=null}
  const lab=lineLabel(l);push(p,{from:'cust',type:'text',text:'🛒 '+lab.s+(lab.d?'\n'+lab.d:'')});const wasEdit=F.edit;F=null;closeSheet();commit();
  if(c.paused)return;
  if(wasEdit)botSay(p,Object.assign(cartCard(c,L(c,'✏️ Update ho gaya','✏️ Updated')),{buttons:[{id:'more',t:'➕ Add more'},{id:'checkout',t:'✅ Checkout'}]}));
  else addedFollowups(p,[l]).forEach(m=>botSay(p,m,380));return}
 if(t.dataset.rm){const c=convo(S.active);c.cart=c.cart.filter(x=>x.id!==t.dataset.rm);commit();openCart();return}
 if(t.dataset.ed){openFlow(null,t.dataset.ed);return}
 if(t.hasAttribute('data-cartdone')){closeSheet();const p=S.active;botSay(p,Object.assign(cartCard(convo(p)),{buttons:[{id:'more',t:'➕ Add more'},{id:'checkout',t:'✅ Checkout'}]}));return}});
sh.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset.item)e.target.click()});
function openCart(){const c=convo(S.active);
 sh.innerHTML=`<div class="shh"><b>Edit your order</b><button type="button" data-x aria-label="Close">✕</button></div><div class="shb">${c.cart.length?c.cart.map(l=>{const lb=lineLabel(l);return`<div class="opt" style="cursor:default"><span class="nm">${esc(lb.s)}<small>${esc(lb.d)}</small></span><button type="button" class="btn ghost" style="min-height:36px;padding:5px 10px;color:#111" data-ed="${l.id}">Edit</button><button type="button" class="btn ghost" style="min-height:36px;padding:5px 10px;color:#c0392b" data-rm="${l.id}">Remove</button></div>`}).join(''):'<p class="hint">Cart is empty.</p>'}</div><div class="shf"><button type="button" data-cartdone>Done</button></div>`;sheet.classList.add('on')}

/* ================= RENDER: CHAT ================= */
let view=SCREEN!=='all'?SCREEN:matchMedia('(max-width:999px)').matches?'chat':'kitchen';
const badge={chat:0,kitchen:0,owner:0};
const HINTS=[['Assalam o alaikum','Salam'],['Menu dikhao','Menu dikhao'],['2 wehshi burger, garlic aur atomic sauce, cheese add kar dein','2 Wehshi + sauces'],['Balti kya hai?','Balti kya hai?'],['Large nugg wrap meal desi fries ke saath','Large wrap meal'],['Spicy kya hai?','Spicy kya hai?'],['Bas itna hi, delivery chahiye','Checkout + delivery'],['Mera order kahan hai?','Order kahan hai?'],['Can I get 2 crispy wings? Which sauce is best?','English order'],['Staff se baat karni hai','Talk to staff']];
function renderHints(){$('#hints').innerHTML=HINTS.map(h=>`<button type="button" data-h="${esc(h[0])}">${esc(h[1])}</button>`).join('');$('#hints').classList.toggle('off',!S.settings.hints);$('#hintTog').checked=!!S.settings.hints}
function renderCustSel(){$('#custSel').innerHTML=Object.values(S.customers).filter(c=>c.phone.length===12&&(c.returning!==undefined||S.convos[c.phone]||c.custom)).map(c=>`<option value="${c.phone}" ${c.phone===S.active?'selected':''}>Chatting as: ${esc(c.name)} (+${c.phone.slice(0,2)} ${c.phone.slice(2,5)} ${c.phone.slice(5)})${c.orders?' · returning':' · new'}</option>`).join('')+'<option value="__new">+ New customer…</option>'}
function bubble(m,p){
 const cls=m.from==='cust'?'out':'in',meta=`<span class="meta">${hm(m.t)}${m.from==='cust'?' <span class="tck">✓✓</span>':''}</span>`;
 let inner='';
 if(m.from==='staff')inner+=`<span class="who">${esc(m.who||'Staff')}</span>`;
 if(m.type==='image')inner+=`<img src="${m.img==='menu'?drawMenu():(okImg(m.img||'')?m.img:'')}" alt="${m.img==='menu'?'Menu picture':'Photo'}" data-zoom>`+waFmt(m.text||'');
 else if(m.type==='cart'){const T=m.T;inner=`<div class="cart"><h4>${esc(m.title)}</h4>${m.lines.map(x=>`<div class="li"><span>${esc(x.s)}${x.d?`<small>${esc(x.d)}</small>`:''}</span><span>${rs(x.p)}</span></div>`).join('')}<div class="tot"><span>Subtotal</span><span>${rs(T.sub)}</span></div>${T.fee?`<div class="tot"><span>Delivery</span><span>${rs(T.fee)}</span></div>`:''}${m.showPay&&S.settings.online&&T.save>0?`<div class="tot big"><span>Pay online</span><span>${rs(T.online)}</span></div><div class="tot"><span>Pay cash</span><span>${rs(T.cash)}</span></div><div class="save">Online payment saves ${rs(T.save)}</div>`:`<div class="tot big"><span>Total</span><span>${rs(T.cash)}</span></div>`}</div>`}
 else inner+=waFmt(m.text);
 const used=m.used;
 return `<div class="row ${cls}"><div class="bub${m.type==='cart'?' cart':''}">${inner}${meta}</div>${m.buttons&&m.buttons.length?`<div class="btns">${m.buttons.map((b,i)=>`<button type="button" data-mid="${m.id}" data-bi="${i}" ${used?'disabled':''}>${esc(b.t)}</button>`).join('')}</div>`:''}</div>`}
function renderChat(){
 const p=S.active,c=convo(p),box=$('#msgs'),near=box.scrollHeight-box.scrollTop-box.clientHeight<120;
 $('#waName').textContent=S.settings.brand;
 box.innerHTML=`<div class="day">TODAY</div><div class="enc">Concept demo by Orda (Inphint) for ${esc(S.settings.brand)}. Not an official ordering channel: no real orders or payments happen here.</div>`+c.msgs.map(m=>bubble(m,p)).join('')+`<div class="row in typing" id="typ"><div class="bub"><i></i><i></i><i></i></div></div>`;
 $('#pausedBar').classList.toggle('on',!!c.paused);renderTyping();
 if(near||c.msgs.length<3)box.scrollTop=box.scrollHeight}
function renderTyping(){const on=typingFor===S.active;const e=$('#typ');if(e)e.classList.toggle('on',on);$('#waSub').textContent=on?'typing…':'online';if(on){const b=$('#msgs');b.scrollTop=b.scrollHeight}}
const initials=s=>s.split(/\s|&/).filter(Boolean).map(w=>w[0]).join('').slice(0,3).toUpperCase()||'B';
$('#msgs').addEventListener('click',e=>{const z=e.target.closest('[data-zoom]');if(z){$('#lbImg').src=z.src;$('#lb').classList.add('on');return}
 const b=e.target.closest('button[data-mid]');if(!b)return;const c=convo(S.active),m=c.msgs.find(x=>x.id===b.dataset.mid);if(!m||m.used)return;const btn=m.buttons[+b.dataset.bi];
 if(btn.id==='attach'){$('#fileIn').click();return}
 if(!['list','more','item','edit'].includes(btn.id.split(':')[0]))m.used=true;
 if(btn.id==='say'){m.used=true;push(S.active,{from:'cust',type:'text',text:btn.t});commit();if(!c.paused)brain(S.active,btn.t);return}
 onButton(S.active,btn)});
$('#lbX').addEventListener('click',()=>$('#lb').classList.remove('on'));
$('#sendForm').addEventListener('submit',e=>{e.preventDefault();const v=$('#msgIn').value.trim();if(!v)return;$('#msgIn').value='';say(v)});
function say(v){unlockAudio();const p=S.active,c=convo(p);push(p,{from:'cust',type:'text',text:v});commit();if(c.paused){badge.owner++;renderBadges();return}brain(p,v)}
$('#hints').addEventListener('click',e=>{const b=e.target.closest('[data-h]');if(b)say(b.dataset.h)});
$('#hintTog').addEventListener('change',e=>{S.settings.hints=e.target.checked;commit()});
$('#plusBtn').addEventListener('click',openList);
$('#clipBtn').addEventListener('click',()=>$('#fileIn').click());
$('#fileIn').addEventListener('change',e=>{const f=e.target.files&&e.target.files[0];e.target.value='';if(!f||!/^image\//.test(f.type))return;
 const url=URL.createObjectURL(f),im=new Image();im.onload=()=>{const sc=Math.min(1,720/Math.max(im.width,im.height)),cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(im.width*sc));cv.height=Math.max(1,Math.round(im.height*sc));cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);URL.revokeObjectURL(url);gotPhoto(S.active,cv.toDataURL('image/jpeg',.72))};im.onerror=()=>toast('Could not read that image');im.src=url});
function gotPhoto(p,data){const c=convo(p);push(p,{from:'cust',type:'image',img:data,text:''});commit();if(c.paused){badge.owner++;renderBadges();return}
 const o=awaitingProof(p);
 if(o){o.proof=data;o.claimed=true;badge.kitchen++;newOrderAlert();commit();toast('Payment screenshot sent to the kitchen for #'+o.id);botSay(p,{type:'text',text:L(c,`Screenshot mil gaya ✅ Kitchen payment check kar rahi hai. Confirm hote hi order *#${o.id}* banna shuru ho jayega.`,`Got the screenshot ✅ The kitchen is checking the payment. Order *#${o.id}* starts as soon as it’s confirmed.`)});return}
 botSay(p,{type:'text',text:L(c,'Picture mil gayi 👍 Agar ye payment ka screenshot hai to pehle order place kar lein, phir yahin bhej dein.','Got the picture 👍 If it’s a payment screenshot, please place your order first, then send it here.')})}
$('#custSel').addEventListener('change',e=>{if(e.target.value==='__new'){const n=['Bilal Ahmed','Hira Malik','Usman Butt','Amna Iqbal'][Object.keys(S.customers).length%4];const ph='9232'+String(Math.floor(1e7+Math.random()*9e7));S.customers[ph]={name:n,phone:ph,orders:0,spent:0,last:null,custom:true};S.active=ph}else S.active=e.target.value;commit()});

/* ================= RENDER: KITCHEN ================= */
let soundOn=true,actx=null;const AI_LIMIT=0; // AI replies per customer per day before the manager takes over. 0 = no limit (testing).
// With the limit off, chats that were paused only because of it go back to the AI waiter.
if(!AI_LIMIT&&Object.values(S.convos).some(c=>c.paused&&/AI messages today/.test(c.handover||'')))Object.values(S.convos).forEach(c=>{if(c.paused&&/AI messages today/.test(c.handover||'')){c.paused=false;c.handover=''}}),save();
function unlockAudio(){try{if(!actx)actx=new (window.AudioContext||window.webkitAudioContext)();if(actx.state==='suspended')actx.resume()}catch(e){}}
document.addEventListener('pointerdown',unlockAudio,{once:true});
function beep(){if(!soundOn||!actx)return;try{[0,.18,.36].forEach((d,i)=>{const o=actx.createOscillator(),g=actx.createGain();o.frequency.value=i===2?1175:880;o.type='sine';g.gain.setValueAtTime(.0001,actx.currentTime+d);g.gain.exponentialRampToValueAtTime(.25,actx.currentTime+d+.02);g.gain.exponentialRampToValueAtTime(.0001,actx.currentTime+d+.16);o.connect(g).connect(actx.destination);o.start(actx.currentTime+d);o.stop(actx.currentTime+d+.18)})}catch(e){}}
function newOrderAlert(){if(SCREEN==='all'||SCREEN==='kitchen')beep()}
const typeChip=o=>o.type==='delivery'?'<span class="chip del">DELIVERY</span>':o.type==='takeaway'?'<span class="chip tak">TAKEAWAY</span>':`<span class="chip din">DINE-IN · T${esc(o.table)}</span>`;
const payChip=o=>o.paid?'<span class="chip paid">PAID'+(o.pay==='wallet'?' ONLINE':'')+'</span>':o.pay==='cash'?'<span class="chip cod">CASH'+(o.type==='delivery'?' ON DELIVERY':'')+'</span>':o.pay==='card'?'<span class="chip cod">CARD'+(o.type==='delivery'?' ON DELIVERY':'')+'</span>':'<span class="chip ver">'+(o.proof?'CHECK PAYMENT':'WAITING FOR SCREENSHOT')+'</span>';
function ticket(o){const age=Math.floor((Date.now()-o.t)/6e4),late=o.status!=='ready'&&o.status!=='out'&&age>=15;
 const needPay=o.pay==='wallet'&&!o.paid;
 const act=o.status==='new'&&needPay?(o.proof?`<button class="go" data-k="payok" data-id="${o.id}">✓ Payment received, start</button><button class="no" data-k="payno" data-id="${o.id}">Not received</button>`:`<button disabled>Waiting for screenshot</button><button class="no" data-k="cancel" data-id="${o.id}">Reject</button>`):o.status==='new'?`<button class="go" data-k="accept" data-id="${o.id}">Accept &amp; start</button><button class="no" data-k="cancel" data-id="${o.id}">Reject</button>`:o.status==='preparing'?`<button class="go" data-k="ready" data-id="${o.id}">Ready</button>`:o.status==='ready'?(o.type==='delivery'?`<button class="go" data-k="out" data-id="${o.id}">Rider left</button>`:`<button class="go" data-k="done" data-id="${o.id}">${o.type==='dinein'?'Served':'Collected'}</button>`):`<button class="go" data-k="done" data-id="${o.id}">Delivered</button>`;
 return `<div class="tk ${o.status==='new'?'new':''} ${late?'late':''}"><div class="th"><b>#${esc(o.id)}</b><span>${esc(o.name.split(' ')[0])}</span><span class="tm">${hm(o.t)} · ${age} min</span></div><div class="ty">${typeChip(o)}${payChip(o)}${o.status==='out'?'<span class="chip">RIDER OUT</span>':''}</div><ul>${o.lines.map(l=>{const lb=lineLabel(l);return`<li><b>${esc(lb.s)}</b>${lb.d?`<small>${esc(lb.d)}</small>`:''}</li>`}).join('')}</ul>${o.pay==='wallet'&&o.proof&&!o.paid?`<button class="proof" data-proof="${o.id}"><img src="${okImg(o.proof)?o.proof:''}" alt="Payment screenshot"><span>Payment screenshot · ${rs(o.total)}<br>Tap to view, then check JazzCash / Easypaisa</span></button>`:''}<div class="acts">${act}</div></div>`}
function renderKitchen(){
 const live=S.orders.filter(o=>['new','preparing','ready','out'].includes(o.status));
 const put=(id,arr,cnt)=>{$(id).innerHTML=arr.length?arr.map(ticket).join(''):'<div class="empty">No orders here</div>';$(cnt).textContent=arr.length};
 put('#kNew',live.filter(o=>o.status==='new'),'#cN');put('#kPrep',live.filter(o=>o.status==='preparing'),'#cP');put('#kReady',live.filter(o=>o.status==='ready'||o.status==='out'),'#cR');
 const done=S.orders.filter(o=>o.status==='done'&&dayKey(o.t)===dayKey(Date.now())).length;$('#kDone').textContent=done+' completed today';
 $('#soldout').innerHTML=menuItems().filter(i=>i.cat!=='drinks').map(i=>`<button type="button" class="${avail(i)?'':'x'}" data-so="${i.id}">${esc(i.name)}</button>`).join('')}
$('#pKitchen').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;unlockAudio();
 if(b.id==='soldBtn'){$('#soldout').classList.toggle('on');b.classList.toggle('on');return}
 if(b.id==='sndBtn'){soundOn=!soundOn;b.textContent=soundOn?'Sound on':'Sound off';b.classList.toggle('on',soundOn);if(soundOn)beep();return}
 if(b.dataset.so){const it=item(b.dataset.so);it.avail=avail(it)?false:true;menuKey='';commit();toast(it.name+(avail(it)?' is back on the menu':' marked out of stock. The bot will stop selling it'));return}
 if(b.dataset.proof){const o=S.orders.find(x=>x.id===b.dataset.proof);if(o&&o.proof){$('#md').innerHTML=`<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px"><h2 style="margin:0;flex:1">Payment screenshot · #${esc(o.id)}</h2><button class="btn ghost" data-close aria-label="Close">✕</button></div><img src="${o.proof}" alt="Payment screenshot" style="width:100%;max-height:70vh;object-fit:contain;border-radius:8px"><p>Expected <b>${rs(o.total)}</b> with reference <b>${esc(o.id)}</b>.</p>`;$('#modal').classList.add('on')}return}
 if(b.dataset.k)setStatus(b.dataset.id,b.dataset.k)});
function setStatus(id,k){const o=S.orders.find(x=>x.id===id);if(!o)return;const c=convo(o.phone);const msgs=[];
 if(k==='payok'){o.paid=true;o.status='preparing';msgs.push({type:'text',text:L(c,`✅ Payment mil gayi (${rs(o.total)}), shukriya!\n👨‍🍳 Order *#${o.id}* banna shuru ho gaya. Andazan *${ETA[o.type]}*.`,`✅ Payment received (${rs(o.total)}), thank you!\n👨‍🍳 Order *#${o.id}* is being prepared. About *${ETA[o.type]}*.`)})}
 if(k==='payno'){o.proof=null;o.claimed=false;msgs.push({type:'text',text:L(c,`Maazrat 🙏 Order *#${o.id}* ki payment abhi hamare account mein nazar nahi aayi. Dobara check karke screenshot bhej dein.`,`Sorry 🙏 We can’t see the payment for order *#${o.id}* in our account yet. Please check and send the screenshot again.`),buttons:[{id:'attach',t:'📎 Send screenshot'}]})}
 if(k==='accept'){o.status='preparing';msgs.push({type:'text',text:L(c,`👨‍🍳 Order *#${o.id}* confirm! Kitchen ne banana shuru kar diya. Andazan *${ETA[o.type]}*.`,`👨‍🍳 Order *#${o.id}* accepted! The kitchen has started. About *${ETA[o.type]}*.`)})}
 if(k==='ready'){o.status='ready';msgs.push({type:'text',text:o.type==='delivery'?L(c,'📦 Aap ka order pack ho gaya, rider ko de rahe hain.','📦 Your order is packed and going to the rider.'):o.type==='takeaway'?L(c,`✅ Order *#${o.id}* tayyar hai! Counter se pick kar lein.`,`✅ Order *#${o.id}* is ready! Pick it up at the counter.`):L(c,`✅ Aap ka order table ${o.table} pe aa raha hai 🍽`,`✅ Your order is on its way to table ${o.table} 🍽`)})}
 if(k==='out'){o.status='out';msgs.push({type:'text',text:o.paid||o.pay!=='cash'?L(c,'🛵 Rider nikal gaya! 20–25 min mein pohanch jayega.','🛵 The rider is on the way! About 20–25 min.'):L(c,`🛵 Rider nikal gaya! *${rs(o.total)}* cash tayyar rakhein.`,`🛵 The rider is on the way! Please keep *${rs(o.total)}* cash ready.`)})}
 if(k==='done'){o.status='done';if(o.pay!=='wallet')o.paid=true;msgs.push({type:'text',text:L(c,`Umeed hai khana pasand aaya! 😋 Order *#${o.id}* ko rate karein:`,`Hope you enjoyed it! 😋 How was order *#${o.id}*?`),buttons:[{id:`rate:5:${o.id}`,t:'⭐⭐⭐⭐⭐ Great'},{id:`rate:3:${o.id}`,t:'⭐⭐⭐ Okay'},{id:`rate:1:${o.id}`,t:'⭐ Not good'}]})}
 if(k==='cancel'){o.status='cancelled';msgs.push({type:'text',text:L(c,`Maazrat 🙏 Order *#${o.id}* abhi nahi ban sakta (item khatam). Staff aap se rabta karega.`,`Sorry 🙏 We can’t prepare order *#${o.id}* right now (an item ran out). Our staff will contact you.`)})}
 o.ev.push({s:k==='payok'?'paid, preparing':k==='payno'?'payment not found':o.status,t:Date.now()});commit();msgs.forEach(m=>{botSay(o.phone,m,300);if(o.phone===S.active&&view!=='chat')badge.chat++})}
setInterval(()=>{$('#kClock').textContent=new Date().toLocaleTimeString([], {hour:'numeric',minute:'2-digit'});if(view==='kitchen')renderKitchen()},30000);

/* ================= RENDER: OWNER ================= */
