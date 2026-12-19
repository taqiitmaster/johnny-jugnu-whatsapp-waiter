// Shown on the Manager and Owner screens when the AI waiter failed recently (the reason helps fix it).
const aiWarn=()=>S.aiIssue&&Date.now()-S.aiIssue.t<6*3600e3?`<div role="alert" style="background:#fde2df;color:#8a1f14;padding:10px 14px;border-radius:10px;margin:0 0 10px;font-size:14px">⚠️ <b>The AI waiter didn’t answer at ${hm(S.aiIssue.t)}</b>, so the backup brain replied. Reason: ${esc(S.aiIssue.err)}</div>`:'';
let otab='overview',ofilter='all',oper='today',ochat=null,confirmReset=false;
function weekStart(t){const d=new Date(t||Date.now());d.setHours(0,0,0,0);d.setDate(d.getDate()-((d.getDay()+6)%7));return d.getTime()}
const dayLabel=t=>{const d=new Date(t),td=new Date();return d.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'short'})+(dayKey(d)===dayKey(td)?' · Today':'')};
function allOrders(){const live=S.orders.filter(o=>o.status!=='cancelled').map(o=>({t:o.t,total:o.total,type:o.type,online:isDigital(o.pay),items:o.lines.map(l=>[l.item,l.qty]),cust:{name:o.name,phone:o.phone},rating:o.rating||0,live:true}));return HIST.concat(live)}
function sum(a){return a.reduce((x,o)=>x+o.total,0)}
function renderOwner(){
 const b=$('#oBody');document.querySelectorAll('#oTabs button').forEach(x=>x.setAttribute('aria-selected',x.dataset.o===otab));
 const pend=S.orders.filter(o=>o.pay==='wallet'&&!o.paid&&o.status!=='cancelled');const hand=Object.entries(S.convos).filter(([p,c])=>c.paused);
 $('#bChats').textContent=hand.length;$('#bChats').classList.toggle('on',hand.length>0);
 if(otab==='overview'){
  const A=allOrders(),now=new Date(),today=dayKey(now),T=A.filter(o=>dayKey(o.t)===today);
  const wk=A.filter(o=>o.t>Date.now()-7*864e5),m0=new Date(now.getFullYear(),now.getMonth(),1).getTime(),m1=new Date(now.getFullYear(),now.getMonth()-1,1).getTime(),y0=new Date(now.getFullYear(),0,1).getTime();
  const tm=A.filter(o=>o.t>=m0),lm=A.filter(o=>o.t>=m1&&o.t<m0),ty=A.filter(o=>o.t>=y0),W=A.filter(o=>o.t>=weekStart());
  const cnt={},rev={};for(const o of wk)for(const [id,q] of o.items){const it=item(id)||BASE_ITEMS.find(i=>i.id===id);if(!it||it.cat==='drinks')continue;cnt[id]=(cnt[id]||0)+q}
  const best=Object.entries(cnt).sort((a,b)=>b[1]-a[1]).slice(0,7),mx=best[0]?best[0][1]:1;
  const hrs=Array(24).fill(0),last28=A.filter(o=>o.t>Date.now()-28*864e5);for(const o of last28)hrs[new Date(o.t).getHours()]++;
  const order=[12,13,14,15,16,17,18,19,20,21,22,23,0,1],hm2=Math.max(...order.map(h=>hrs[h])),pk=order.reduce((a,h)=>hrs[h]>hrs[a]?h:a,12);
  const wd=Array(7).fill(0);for(const o of last28)wd[new Date(o.t).getDay()]++;const wdn=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],wmx=Math.max(...wd);
  const months=[];for(let i=4;i>=0;i--){const s=new Date(now.getFullYear(),now.getMonth()-i,1).getTime(),e=new Date(now.getFullYear(),now.getMonth()-i+1,1).getTime();months.push([new Date(s).toLocaleString('en',{month:'short'}),sum(A.filter(o=>o.t>=s&&o.t<e))])}const mmx=Math.max(...months.map(x=>x[1]));
  const onl=T.length?Math.round(T.filter(o=>o.online).length/T.length*100):0;const hl=h=>h===0?'12a':h<12?h+'a':h===12?'12p':(h-12)+'p';
  const rated=A.filter(o=>o.rating&&o.t>Date.now()-30*864e5),avg=rated.length?(rated.reduce((a,o)=>a+o.rating,0)/rated.length).toFixed(1):'–';
  const bestName=best[0]?(item(best[0][0])||{}).name:'–';
  b.innerHTML=`${aiWarn()}<h1 class="ttl">${esc(bestName)} is this week’s best seller</h1><p class="sub">Peak time is ${hl(pk)}–${hl((pk+1)%24)}. Live demo orders add to the sample history below.</p>
  ${pend.length?`<div class="alert"><b>${pend.length} online payment${pend.length>1?'s':''} waiting for the kitchen to check.</b> <button class="btn y" style="min-height:34px;padding:5px 10px;margin-left:6px" data-go="orders">Open</button></div>`:''}
  <div class="kpis"><div class="kpi hero"><span>Today</span><b>${rs(sum(T))}</b><small>${T.length} orders</small></div><div class="kpi"><span>This week</span><b>${rs(sum(W))}</b><small>${W.length} orders · since Monday</small></div><div class="kpi"><span>This month</span><b>${rs(sum(tm))}</b><small>${tm.length} orders</small></div><div class="kpi"><span>This year</span><b>${rs(sum(ty))}</b><small>${ty.length} orders</small></div></div>
  <div class="strip"><div class="kpi"><span>Average bill</span><b>${rs(T.length?sum(T)/T.length:0)}</b><small>today</small></div><div class="kpi"><span>Paid online</span><b>${onl}%</b><small>of today’s orders</small></div><div class="kpi"><span>Rating</span><b>${avg} ★</b><small>${rated.length} ratings, 30 days</small></div></div>
  <div class="grid2"><div class="box"><h3>Best sellers <small>· last 7 days, units</small></h3>${best.map(([id,q])=>`<div class="bar"><span>${esc((item(id)||{}).name||id)}</span><span class="tr"><i style="width:${q/mx*100}%"></i></span><span class="v">${q}</span></div>`).join('')}</div>
  <div class="box"><h3>Busiest hours <small>· orders, last 28 days</small></h3><div class="cols">${order.map(h=>`<div title="${hrs[h]} orders"><i class="${h===pk?'pk':''}" style="height:${hrs[h]/hm2*100}%"></i><span>${hl(h)}</span></div>`).join('')}</div></div></div>
  <div class="grid2"><div class="box"><h3>Busiest days <small>· last 28 days</small></h3>${wd.map((n,i)=>`<div class="bar"><span>${wdn[i]}</span><span class="tr"><i style="width:${n/wmx*100}%"></i></span><span class="v">${n}</span></div>`).join('')}</div>
  <div class="box"><h3>Sales by month</h3>${months.map(([n,v])=>`<div class="bar"><span>${n}</span><span class="tr"><i style="width:${v/mmx*100}%"></i></span><span class="v">${rs(v)}</span></div>`).join('')}</div></div>
  <div class="box" style="margin:14px 0"><h3>Latest customer feedback <small>· the manager follows up on these</small></h3>${S.feedback.length?S.feedback.slice(-4).reverse().map(f=>`<div class="fb">${f.n?`<b>${'★'.repeat(f.n)}</b> `:'💬 '}${esc((S.customers[f.phone]||{}).name||'Customer')}${f.id?' · #'+esc(f.id):''} · ${hm(f.t)}${f.text?`<br>${esc(f.text)}`:''}</div>`).join(''):'<p class="hint">No feedback yet. After delivery the waiter asks for a rating and a comment.</p>'}</div>
  <p class="hint">Sample history: about 5 months of made-up orders so the reports have something to show. Orders you place in the demo are real data on top.</p>`}
 if(otab==='orders'){
  const t0=new Date();t0.setHours(0,0,0,0);
  const from=oper==='today'?t0.getTime():oper==='week'?weekStart():new Date(t0.getFullYear(),t0.getMonth(),1).getTime();
  const match=o=>ofilter==='all'||(ofilter==='verify'?o.pay==='wallet'&&!o.paid&&o.status!=='cancelled':ofilter==='active'?['new','preparing','ready','out'].includes(o.status):o.status==='done');
  let rows=S.orders.filter(o=>o.t>=from&&match(o)).map(o=>({t:o.t,o,total:o.status==='cancelled'?0:o.total}));
  if(ofilter==='all'||ofilter==='done')rows=rows.concat(HIST.filter(h=>h.t>=from).map(h=>({t:h.t,h,total:h.total})));
  rows.sort((x,y)=>y.t-x.t);
  const days=[];for(const r of rows){const k=dayKey(r.t);if(!days.length||days[days.length-1].k!==k)days.push({k,t:r.t,rows:[]});days[days.length-1].rows.push(r)}
  const cnt=rows.filter(r=>r.total>0).length,sales=sum(rows);
  const row=r=>{if(r.o){const o=r.o;return`<tr class="click" data-o="${o.id}"><td><b>#${esc(o.id)}</b><br><span class="hint">${hm(o.t)}</span></td><td>${esc(o.name)}</td><td>${esc(o.lines.map(l=>lineLabel(l,true)).join(', '))}</td><td>${esc(o.type)}</td><td>${esc(payName(o.pay))}${o.pay==='wallet'?(o.paid?' ✓':o.proof?' · <b>check</b>':' · pending'):''}</td><td class="n">${rs(o.total)}</td><td><span class="st ${o.status}">${o.status==='out'?'on the way':o.status}</span></td></tr>`}
   const h=r.h;return`<tr><td><span class="hint">${hm(h.t)}</span></td><td>${esc(h.cust.name)}</td><td>${esc(h.items.map(([id,q])=>(q>1?q+'× ':'')+((item(id)||{}).name||id)).join(', '))}</td><td>${esc(h.type)}</td><td>${h.online?'Online':'Cash'}</td><td class="n">${rs(h.total)}</td><td><span class="st done">done</span></td></tr>`};
  const per={today:'Today',week:'This week',month:'This month'}[oper];
  b.innerHTML=`<h1 class="ttl">Orders</h1><p class="sub">Every order, newest first, grouped by day. Tap a live order for details.</p>
  <div class="fbar">${[['today','Today'],['week','This week'],['month','This month']].map(([k,n])=>`<button class="${oper===k?'on':''}" data-per="${k}">${n}</button>`).join('')}</div>
  <div class="fbar sm">${[['all','All'],['active','In progress'],['verify','Payments to check ('+pend.length+')'],['done','Completed']].map(([k,n])=>`<button class="${ofilter===k?'on':''}" data-f="${k}">${n}</button>`).join('')}</div>
  <p class="osum"><b>${per}:</b> ${cnt} orders · <b>${rs(sales)}</b></p>
  ${days.length?days.map((d,i)=>`<details class="day"${i===0||oper==='today'?' open':''}><summary><b>${dayLabel(d.t)}</b><span>${d.rows.filter(r=>r.total>0).length} orders · ${rs(sum(d.rows))}</span></summary><div class="dt"><table class="stack"><thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Type</th><th>Payment</th><th class="n">Total</th><th>Status</th></tr></thead><tbody>${d.rows.map(row).join('')}</tbody></table></div></details>`).join(''):`<div class="box"><p class="hint">No orders here yet.</p></div>`}`}
 if(otab==='chats'){
  const list=Object.entries(S.convos).filter(([p,c])=>c.msgs.length).sort((a,b)=>((b[1].paused?1:0)-(a[1].paused?1:0))||((b[1].msgs.at(-1)?.t||0)-(a[1].msgs.at(-1)?.t||0)));
  if(!ochat&&list[0])ochat=list[0][0];const c=ochat&&S.convos[ochat];
  b.innerHTML=`${aiWarn()}<h1 class="ttl">Live chats</h1><p class="sub">Every WhatsApp conversation in one place. When a customer asks for the manager, the chat moves to the top. Take over to reply yourself; the AI waiter pauses for that customer until you hand it back. Chats are cleared every Monday at 12 am.</p>
  ${list.length?`<div class="chats"><div class="cl">${list.map(([p,cv])=>`<button class="${p===ochat?'on':''}" data-chat="${p}"><b>${esc((S.customers[p]||{}).name||p)} ${cv.paused?'<span class="pill" style="background:#fde2df;color:#8a1f14">needs manager</span>':''}</b><small>${esc(cv.msgs.at(-1)?.text||'🛒 cart')}</small></button>`).join('')}</div>
  <div class="box"><div style="display:flex;gap:8px;align-items:center;margin-bottom:10px;flex-wrap:wrap"><b style="flex:1">${esc((S.customers[ochat]||{}).name||'')}</b>${c.paused?`<span class="pill">${esc(c.handover||'Taken over')}</span><button class="btn g" data-bot="on">Hand back to AI waiter</button>`:`<button class="btn y" data-bot="off">Take over chat</button>`}<button class="btn" data-delchat="${esc(ochat)}" style="background:#fde2df;color:#8a1f14" title="Delete this chat">🗑 Delete chat</button></div>
  <div class="tr2" id="tr2">${c.msgs.map(m=>`<div class="m ${m.from==='cust'?'c':m.from==='staff'?'s':'b'}"><small>${m.from==='cust'?'Customer':m.from==='staff'?'You (manager)':'AI waiter'} · ${hm(m.t)}</small>${m.waErr?`<em style="display:block;color:#b42318;font-size:12px;font-style:normal">⚠️ Not delivered on WhatsApp: ${esc(m.waErr)}</em>`:''}${m.type==='image'&&okImg(m.img||'')?`<img src="${m.img}" alt="Photo from customer" style="display:block;max-width:180px;border-radius:8px;margin:4px 0">`:''}${waFmt(m.type==='cart'?m.title+': '+m.lines.map(x=>x.s).join(', ')+' · '+rs(m.T.cash):m.type==='image'?(m.text||''):m.text||'')}</div>`).join('')}</div>
  <form class="rep" id="repF"><input id="repIn" placeholder="${c.paused?'Reply as manager…':'Take over to reply'}" ${c.paused?'':'disabled'} aria-label="Staff reply"><button class="btn" ${c.paused?'':'disabled'}>Send</button></form></div></div>`:`<div class="box"><p class="hint">No chats yet.</p></div>`}`;
  const tr=$('#tr2');if(tr)tr.scrollTop=tr.scrollHeight}
 if(otab==='feedback'){
  const F=S.feedback.slice().reverse(),rated=F.filter(f=>f.n),avg=rated.length?(rated.reduce((a,f)=>a+f.n,0)/rated.length).toFixed(1):'–',low=rated.filter(f=>f.n<=2).length;
  b.innerHTML=`<h1 class="ttl">Customer feedback</h1><p class="sub">Ratings and comments customers send on WhatsApp after their order. 1–2 star ratings are marked so you can follow up.</p>
  <div class="strip"><div class="kpi"><span>Average rating</span><b>${avg} ★</b><small>${rated.length} ratings</small></div><div class="kpi"><span>Comments</span><b>${F.filter(f=>f.text).length}</b><small>written by customers</small></div><div class="kpi"><span>Needs attention</span><b>${low}</b><small>1–2 star ratings</small></div></div>
  <div class="box">${F.length?F.map(f=>`<div class="fb${f.n&&f.n<=2?' low':''}">${f.n?`<b>${'★'.repeat(f.n)}${'☆'.repeat(5-f.n)}</b> `:'💬 '}${esc((S.customers[f.phone]||{}).name||'Customer')}${f.id?' · order #'+esc(f.id):''} · ${new Date(f.t).toLocaleDateString('en-GB',{day:'numeric',month:'short'})} ${hm(f.t)}${f.text?`<br>“${esc(f.text)}”`:''}${f.n&&f.n<=2?`<br><button class="btn y" style="min-height:32px;padding:4px 10px;margin-top:6px" data-fbchat="${esc(f.phone)}">Open chat</button>`:''}</div>`).join(''):'<p class="hint">No feedback yet. After each delivered order, the waiter asks the customer for a rating and a comment.</p>'}</div>`}
 if(otab==='customers'){
  const map={};for(const o of allOrders()){const k=o.cust.phone;if(!map[k])map[k]={name:o.cust.name,phone:k,n:0,s:0,last:0};map[k].n++;map[k].s+=o.total;map[k].last=Math.max(map[k].last,o.t)}
  const rows=Object.values(map).sort((a,b)=>b.s-a.s).slice(0,40);const lapsed=Object.values(map).filter(x=>x.last<Date.now()-21*864e5).length;
  b.innerHTML=`<h1 class="ttl">${Object.keys(map).length} customers, ${lapsed} haven’t ordered in 3 weeks</h1><p class="sub">Every customer who orders on WhatsApp is saved automatically. Top 40 by spend.</p><div class="box" style="padding:4px 8px"><table class="stack"><thead><tr><th>Name</th><th>Phone</th><th class="n">Orders</th><th class="n">Spent</th><th>Last order</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.name)}</td><td>+${esc(r.phone.slice(0,2))} ${esc(r.phone.slice(2,5))} ••• ${esc(r.phone.slice(-3))}</td><td class="n">${r.n}</td><td class="n">${rs(r.s)}</td><td>${new Date(r.last).toLocaleDateString('en-GB',{day:'numeric',month:'short'})}${r.last<Date.now()-21*864e5?' <span class="pill">lapsed</span>':''}</td></tr>`).join('')}</tbody></table></div><p class="hint">Sample customers, plus anyone who orders in the demo.</p>`}
 if(otab==='menu'){
  b.innerHTML=`<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><h1 class="ttl" style="flex:1">Menu, new items &amp; deals</h1><button class="btn y" data-additem>＋ Add new item</button></div><p class="sub">Edit names and prices, switch items off, tick <b>New</b>, or set a <b>% off</b> deal. Changes go live on WhatsApp straight away: the waiter uses the new prices, hides sold-out items, and mentions new items and deals to customers.</p><div class="box" style="padding:4px 8px;overflow-x:auto"><table><thead><tr><th>Item</th><th class="n">Price (Rs)</th><th>New</th><th>% off</th><th>On menu</th><th><span class="sr">Delete</span></th></tr></thead><tbody>${menuItems().map(i=>`<tr><td><input class="mi" data-nm="${i.id}" value="${esc(i.name)}" aria-label="Name"><div class="hint">${esc(CATS.find(c=>c.id===i.cat).n)}${offOf(i)?' · now '+(i.sizes?rs(base(i,'smol'))+' / '+rs(base(i,'large')):rs(base(i))):''}</div></td><td class="n">${i.sizes?`<input class="mi p" data-pr="${i.id}:smol" inputmode="numeric" value="${i.sizes.smol}" aria-label="Smol price"> <input class="mi p" data-pr="${i.id}:large" inputmode="numeric" value="${i.sizes.large}" aria-label="Large price">`:`<input class="mi p" data-pr="${i.id}" inputmode="numeric" value="${i.price}" aria-label="Price">`}</td><td><label class="tg"><input type="checkbox" data-new="${i.id}" ${i.isNew?'checked':''} aria-label="New item"></label></td><td><input class="mi p" style="width:56px" data-off="${i.id}" inputmode="numeric" value="${offOf(i)||''}" placeholder="0" aria-label="Discount percent"></td><td><label class="tg"><input type="checkbox" data-av="${i.id}" ${avail(i)?'checked':''}> ${avail(i)?'Available':'Sold out'}</label></td><td><button class="btn ghost" style="min-height:34px;padding:4px 10px" data-delitem="${i.id}" aria-label="Delete ${esc(i.name)}" title="Delete from menu">🗑</button></td></tr>`).join('')}</tbody></table></div>
  <div class="box" style="margin-top:14px"><h3>Delivery</h3><div class="fm"><label>Delivery fee (Rs)<input data-s="fee" inputmode="numeric" value="${S.settings.fee}"></label><label>Free delivery above (Rs)<input data-s="freeAbove" inputmode="numeric" value="${S.settings.freeAbove}"></label><label style="grid-column:1/-1">Areas we deliver to (comma separated)<textarea data-s="areas" rows="2">${esc(areasOf())}</textarea></label></div></div>`}
 if(otab==='settings'){const s=S.settings;
  b.innerHTML=`<h1 class="ttl">Settings</h1><p class="sub">Brand, delivery, payments and the bot’s brain.</p>
  <div class="box" style="margin-bottom:14px"><h3>AI waiter</h3><p style="font-size:15px;margin:6px 0 10px">${serverOK?'✅ <b>Connected</b> to Groq. The waiter is using real AI.':serverOK===false?'⚠️ <b>Not connected.</b> The built-in offline brain is answering customers.':'Checking connection…'}</p>
  <div class="fm"><label>Who answers customers<select data-s="brain"><option value="auto" ${s.brain!=='offline'?'selected':''}>AI waiter (Groq), offline brain as backup</option><option value="offline" ${s.brain==='offline'?'selected':''}>Offline demo brain only (no AI)</option></select></label></div>
  <p class="hint">The Groq key is never typed here. It is saved on the server, in Vercel → your project → Settings → Environment Variables, as <b>GROQ_API_KEY</b>. If the AI is slow or hits its free limit, the offline brain answers so the demo never stops.</p></div>
  <div class="box" style="margin-bottom:14px"><h3>Cafe</h3><div class="fm"><label>Brand name<input data-s="brand" value="${esc(s.brand)}"></label><label>Delivery fee (Rs)<input data-s="fee" inputmode="numeric" value="${s.fee}"></label><label>Free delivery above (Rs)<input data-s="freeAbove" inputmode="numeric" value="${s.freeAbove}"></label>
  <label class="tg full"><input type="checkbox" data-s="online" ${s.online?'checked':''}> Show online-payment saving (menu prices include 16% tax; online pays 8%, Punjab rule)</label></div></div>
  <div class="box"><h3>Demo</h3><p class="hint">Clears live orders and chats and restores the sample menu. Sample history stays.</p>${confirmReset?`<button class="btn red" data-reset="yes">Yes, reset everything</button> <button class="btn ghost" data-reset="no">Cancel</button>`:`<button class="btn ghost" data-reset="ask">Reset demo</button>`}</div>`}
}
$('#oTabs').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;otab=b.dataset.o;renderOwner()});
$('#oBody').addEventListener('click',e=>{const b=e.target.closest('button,tr[data-o]');if(!b)return;
 if(b.dataset.go){otab=b.dataset.go;if(otab==='orders')ofilter='verify';renderOwner();return}
 if(b.dataset.f){ofilter=b.dataset.f;renderOwner();return}
 if(b.dataset.per){oper=b.dataset.per;renderOwner();return}
 if(b.dataset.fbchat){ochat=b.dataset.fbchat;otab='chats';renderOwner();return}
 if(b.hasAttribute('data-additem')){openAddItem();return}
 if(b.dataset.delitem){const it=item(b.dataset.delitem);if(!it||!confirm('Delete “'+it.name+'” from the menu? Customers will no longer be able to order it.'))return;it.deleted=true;for(const c of Object.values(S.convos))c.cart=(c.cart||[]).filter(l=>l.item!==it.id);menuKey='';commit();renderOwner();toast(it.name+' deleted from the menu');return}
 if(b.dataset.o){openOrder(b.dataset.o);return}
 if(b.dataset.chat){ochat=b.dataset.chat;renderOwner();return}
 if(b.dataset.delchat){const p=b.dataset.delchat;if(!confirm('Delete the chat with '+((S.customers[p]||{}).name||p)+'? This removes it from Orda (not from the customer’s phone).'))return;delete S.convos[p];ochat=null;commit();renderOwner();toast('Chat deleted');return}
 if(b.dataset.bot){const c=S.convos[ochat];c.paused=b.dataset.bot==='off';if(!c.paused){c.handover='';c.ai={d:dayKey(Date.now()),n:0};botSay(ochat,{type:'text',text:L(c,'Main wapas aa gaya hoon 🤖 Kuch aur chahiye?','I’m back 🤖 Anything else I can get you?')})}else c.handover='Taken over by staff';commit();return}
 if(b.hasAttribute('data-test')){testGroq();return}
 if(b.dataset.reset){if(b.dataset.reset==='ask')confirmReset=true;else if(b.dataset.reset==='no')confirmReset=false;else{const k=S.settings.groqKey,br=S.settings.brain,gm=S.settings.groqModel;S=defState();S.settings.groqKey=k;S.settings.brain=br;S.settings.groqModel=gm;confirmReset=false;menuKey='';commit();toast('Demo reset');return}renderOwner()}});
$('#oBody').addEventListener('submit',e=>{e.preventDefault();const v=$('#repIn').value.trim();if(!v||!ochat)return;push(ochat,{from:'staff',who:'Manager',type:'text',text:v});if(ochat===S.active&&view!=='chat')badge.chat++;commit();renderOwner();const ri=$('#repIn');if(ri)ri.focus()});
$('#oBody').addEventListener('change',e=>{const t=e.target;
 if(t.dataset.s){const k=t.dataset.s;S.settings[k]=t.type==='checkbox'?t.checked:(k==='fee'||k==='freeAbove')?Math.max(0,parseInt(t.value)||0):t.value;if(k==='brand')menuKey='';commit();renderBrain();return}
 if(t.dataset.nm){const it=item(t.dataset.nm);it.name=t.value.trim()||it.name;menuKey='';commit();return}
 if(t.dataset.pr){const [id,sz]=t.dataset.pr.split(':'),it=item(id),v=Math.max(0,parseInt(t.value)||0);if(sz)it.sizes[sz]=v;else it.price=v;menuKey='';commit();return}
 if(t.dataset.av){item(t.dataset.av).avail=t.checked;menuKey='';commit()}
 if(t.dataset.new){item(t.dataset.new).isNew=t.checked;menuKey='';commit()}
 if(t.dataset.off){item(t.dataset.off).off=Math.max(0,Math.min(60,parseInt(t.value)||0));menuKey='';commit()}});
async function testGroq(){const o=$('#testOut');if(!S.settings.groqKey){o.textContent='Add your Groq key first.';return}o.textContent='Testing…';try{const r=await fetch('https://api.groq.com/openai/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+S.settings.groqKey},body:JSON.stringify({model:S.settings.groqModel,messages:[{role:'user',content:'Reply with the word OK'}],max_tokens:20})});o.textContent=r.ok?'✓ Groq works. The bot will use it.':'Groq answered '+r.status+'. Check the key or model.'}catch(e){o.textContent='Could not reach Groq from here. Inside claude.ai this is expected: open the downloaded file in Chrome to use Groq.'}}
function openOrder(id){const o=S.orders.find(x=>x.id===id);if(!o)return;
 $('#md').innerHTML=`<div style="display:flex;align-items:center;gap:8px"><h2 style="margin:0;flex:1">Order #${esc(o.id)}</h2><span class="st ${o.status}">${o.status}</span><button class="btn ghost" data-close aria-label="Close">✕</button></div>
 <p class="hint">${esc(o.name)} · +${esc(o.phone)} · ${new Date(o.t).toLocaleString()}</p>
 <table><tbody>${o.lines.map(l=>{const lb=lineLabel(l);return`<tr><td>${esc(lb.s)}<div class="hint">${esc(lb.d)}</div></td><td class="n">${rs(linePrice(l))}</td></tr>`}).join('')}${o.fee?`<tr><td>Delivery</td><td class="n">${rs(o.fee)}</td></tr>`:''}<tr><td><b>Total (${esc(payName(o.pay))})</b></td><td class="n"><b>${rs(o.total)}</b></td></tr></tbody></table>
 <p>${o.type==='delivery'?'🛵 '+esc(o.address):o.type==='dinein'?'🍽 Table '+esc(o.table):'🥡 Takeaway'}</p>
 <p class="hint">${o.ev.map(e=>esc(e.s)+' '+hm(e.t)).join(' → ')}</p>
 ${o.proof&&okImg(o.proof)?`<p><b>Payment screenshot</b></p><img src="${o.proof}" alt="Payment screenshot" style="width:100%;max-width:320px;border-radius:8px">`:''}${o.pay==='wallet'&&!o.paid?`<div class="alert">${o.proof?'Screenshot received. Check your JazzCash/Easypaisa app for '+rs(o.total)+' with reference '+esc(o.id)+'.':'Waiting for the customer’s payment screenshot.'}</div><button class="btn g" data-verify="${o.id}">Mark payment received</button>`:''}${o.rating?`<p>Rating: ${'★'.repeat(o.rating)}</p>`:''}`;$('#modal').classList.add('on')}
$('#modal').addEventListener('click',e=>{if(e.target.id==='modal'||e.target.closest('[data-close]')){$('#modal').classList.remove('on');return}const v=e.target.closest('[data-verify]');if(v){const o=S.orders.find(x=>x.id===v.dataset.verify);o.paid=true;if(o.status==='new'){o.status='preparing';o.ev.push({s:'paid, preparing',t:Date.now()})}commit();botSay(o.phone,{type:'text',text:L(convo(o.phone),`✅ Payment mil gayi (${rs(o.total)}). Shukriya!`,`✅ Payment received (${rs(o.total)}). Thank you!`)});openOrder(o.id)}});

/* ================= VIEW SWITCHING ================= */
function setView(v){const mob=matchMedia('(max-width:999px)').matches;if(SCREEN==='manager'){v='owner';if(!['chats','feedback'].includes(otab))otab='chats'}else if(SCREEN!=='all')v=SCREEN;else if(!mob&&v==='chat')v='kitchen';view=v;badge[v]=0;
 $('#pChat').classList.toggle('show',v==='chat');$('#pKitchen').classList.toggle('show',v==='kitchen');$('#pOwner').classList.toggle('show',v==='owner');
 document.querySelectorAll('[data-v]').forEach(b=>b.setAttribute('aria-selected',b.dataset.v===view));renderAll();if(v==='owner')renderOwner()}
document.querySelectorAll('[data-v]').forEach(b=>b.addEventListener('click',()=>setView(b.dataset.v)));
$('#brainBadge').addEventListener('click',()=>{if(SCREEN==='all'){otab='settings';setView('owner')}else if(SCREEN==='owner'){otab='settings';renderOwner()}else toast(serverOK?'The AI waiter is connected (Groq).':'AI not connected: the offline demo brain is answering. Add GROQ_API_KEY in Vercel.')});
function renderBadges(){const set=(id,n)=>{const e=$(id);if(!e)return;e.textContent=n;e.classList.toggle('on',n>0)};set('#bK',badge.kitchen);set('#bO',badge.owner);set('#mC',badge.chat);set('#mK',badge.kitchen);set('#mO',badge.owner)}
window.ordaReset=function(){if(!confirm('Reset the demo? This clears live orders, chats and feedback, and restores the sample menu.'))return;S=defState();menuKey='';commit();try{history.replaceState(null,'',location.pathname)}catch(e){}toast('Demo reset')};
function openAddItem(){
 $('#md').innerHTML=`<div style="display:flex;align-items:center;gap:8px;margin-bottom:12px"><h2 style="margin:0;flex:1">Add new item</h2><button class="btn ghost" data-close aria-label="Close">✕</button></div>
 <div class="fm" id="niForm"><label>Item name<input id="niName" maxlength="40" placeholder="e.g. Smoky BBQ Burger"></label>
 <label>Category<select id="niCat">${CATS.map(c=>`<option value="${c.id}" ${c.id==='burgers'?'selected':''}>${esc(c.n)}</option>`).join('')}</select></label>
 <label id="niP1">Price (Rs)<input id="niPrice" inputmode="numeric" placeholder="e.g. 950"></label>
 <label id="niP2" hidden>Smol price (Rs)<input id="niSmol" inputmode="numeric"></label><label id="niP3" hidden>Large price (Rs)<input id="niLarge" inputmode="numeric"></label>
 <label>Description (optional)<input id="niDesc" maxlength="120" placeholder="What’s in it, how spicy"></label>
 <label class="tg"><input type="checkbox" id="niNew" checked> Mark as New (the waiter will mention it)</label></div>
 <p class="hint" id="niRule"></p><p id="niErr" role="alert" style="color:#b3261e;min-height:18px;margin:4px 0"></p>
 <button class="btn y" data-saveitem style="width:100%">Add to menu</button>`;
 niRule();$('#modal').classList.add('on');setTimeout(()=>$('#niName').focus(),50)}
function niRule(){const cat=$('#niCat').value,w=cat==='wraps';$('#niP1').hidden=w;$('#niP2').hidden=!w;$('#niP3').hidden=!w;
 $('#niRule').textContent={burgers:'Comes with 2 free sauces (customer must pick 2), add-ons and the meal option.',wraps:'Two sizes. Comes with 2 free sauces (customer must pick 2) and add-ons.',nobun:'Comes with 2 free sauces (customer must pick 2) and add-ons.',wings:'Comes with 1 free sauce.'}[cat]||'No sauces.'}
document.addEventListener('change',e=>{if(e.target.id==='niCat')niRule()});
document.addEventListener('click',e=>{if(!e.target.closest('[data-saveitem]'))return;
 const name=$('#niName').value.trim(),cat=$('#niCat').value,err=$('#niErr'),num=v=>parseInt(String(v).replace(/[^0-9]/g,''))||0;
 if(name.length<2){err.textContent='Enter the item name.';return}
 if(menuItems().some(i=>i.name.toLowerCase()===name.toLowerCase())){err.textContent='This item is already on the menu.';return}
 const it={id:'',cat,name,desc:$('#niDesc').value.trim(),custom:true,isNew:$('#niNew').checked};
 if(cat==='wraps'){const a=num($('#niSmol').value),b=num($('#niLarge').value);if(!a||!b){err.textContent='Enter both prices.';return}it.sizes={smol:a,large:b}}else{const p=num($('#niPrice').value);if(!p){err.textContent='Enter the price.';return}it.price=p}
 const tpl=S.items.find(i=>i.cat===cat&&!i.custom)||{};if(reqS(it))it.sauces=2;else if(cat==='wings')it.sauces=1;if(tpl.addons)it.addons=true;if(tpl.meal)it.meal=true;
 let base=name.toLowerCase().replace(/[^a-z0-9]+/g,'').slice(0,18)||'item',id=base,n=2;while(S.items.some(i=>i.id===id))id=base+(n++);it.id=id;
 S.items.push(it);syncAlias();menuKey='';commit();$('#modal').classList.remove('on');renderOwner();toast(name+' added to the menu')});
// Chats start fresh every Monday at 12 am, so stored data stays small.
function weeklyReset(){const ws=weekStart();if(!S.chatWeek){S.chatWeek=ws;commit();return}
 if(S.chatWeek<ws){S.convos={};S.chatWeek=ws;S.feedback=S.feedback.filter(f=>f.t>Date.now()-90*864e5);commit();renderAll()}}
{const ms=$('#mgrSnd');if(ms)ms.addEventListener('click',()=>{unlockAudio();soundOn=!soundOn;ms.textContent=soundOn?'🔔 Sound on':'🔕 Sound off';ms.classList.toggle('on',soundOn);if(soundOn)beep()})}
function renderBrain(){$('#brainBadge').innerHTML='Brain: <b>'+esc(lastBrain||brainLabel(brainKind()))+'</b>'}
const SCREEN_NAME={chat:'Customer WhatsApp',kitchen:'Kitchen screen',owner:'Owner panel',manager:'Manager · Live chats'};
if(SCREEN==='owner'&&['chats','settings','feedback','customers'].includes(otab))otab='overview';
function renderAll(){$('#brandName').textContent=SCREEN_NAME[SCREEN]||('AI waiter · '+S.settings.brand);renderCustSel();renderHints();renderChat();if(view==='kitchen'||(SCREEN==='all'&&!matchMedia('(max-width:999px)').matches))renderKitchen();if(view==='owner'){const a=document.activeElement;if(!(a&&a.closest&&a.closest('#oBody')&&/INPUT|SELECT/.test(a.tagName)))renderOwner()}if(view!=='chat'&&view!==undefined)badge[view]=0;renderBadges();renderBrain()}
addEventListener('resize',()=>{if(SCREEN==='all'&&!matchMedia('(max-width:999px)').matches&&view==='chat')setView('kitchen')});

/* ================= START ================= */
$('#kClock').textContent=new Date().toLocaleTimeString([], {hour:'numeric',minute:'2-digit'});
setView(view);
if(!convo(S.active).msgs.length){}
(document.fonts&&document.fonts.load?Promise.all([document.fonts.load('60px Anton'),document.fonts.load('600 30px Inter')]):Promise.resolve()).then(()=>{menuKey='';renderChat()}).catch(()=>{});
if(/^https?:$/.test(location.protocol)&&!/claude\.ai$|claudeusercontent/.test(location.hostname)){fetch('/api/chat').then(r=>r.ok?r.json():null).then(j=>{serverOK=!!(j&&j.configured);renderBrain()}).catch(()=>{serverOK=false;renderBrain()})}else serverOK=false;
if(window.claude&&typeof claude.use==='function'){
 claude.use('sample').then(ns=>{sampleNS=ns;renderBrain()}).catch(()=>{});
 claude.use('room').then(r=>{if(!r)return;room=r;try{r.on('state',d=>receive(d))}catch(e){}}).catch(()=>{});
}

syncAlias();weeklyReset();setInterval(weeklyReset,6e5);
