function findMentions(t){const occ=new Array(t.length).fill(false),out=[];const flat=[];for(const [id,al] of ALIAS)for(const a of al)flat.push([id,a]);flat.sort((x,y)=>y[1].length-x[1].length);
 for(const [id,a] of flat){const re=new RegExp('\\b'+a.replace(/ /g,'\\s')+'s?\\b','g');let m;while((m=re.exec(t))){let free=true;for(let i=m.index;i<m.index+m[0].length;i++)if(occ[i]){free=false;break}if(!free)continue;for(let i=m.index;i<m.index+m[0].length;i++)occ[i]=true;out.push({id,s:m.index,e:m.index+m[0].length})}}
 return out.sort((a,b)=>a.s-b.s)}
function findIn(seg,tbl,max){const res=[];for(const [id,al] of tbl){for(const a of al){if(new RegExp('\\b'+a+'\\b').test(seg)){if(!res.includes(id))res.push(id);break}}}return max?res.slice(0,max):res}
function parseItems(t){
 const ms=findMentions(t),lines=[];
 ms.forEach((m,i)=>{const it=item(m.id);const segEnd=i+1<ms.length?ms[i+1].s:t.length;let seg=t.slice(m.e,segEnd);if(ms.length===1)seg=t.slice(0,m.s)+' '+t.slice(m.e);
  const before=t.slice(Math.max(0,m.s-12),m.s).trim().split(' ');const w=before[before.length-1];let q=1;if(/^\d+x?$/.test(w))q=parseInt(w);else if(NUM[w])q=NUM[w];
  const l={id:uid(),item:m.id,qty:Math.min(q,20),sauces:[],addons:[]};
  if(it.sauces){let sseg=seg.replace(/extra jalapeno|jalapenos|extra mushroom|mushrooms|shrooms/g,' ');l.sauces=findIn(sseg,SAL,it.sauces)}
  if(it.addons)l.addons=findIn(seg.replace(/jalapeno sauce|mushroom sauce/g,' '),AAL);
  if(it.sizes){if(/\b(large|bara|bada|big|lrg)\b/.test(seg))l.size='large';else if(/\b(smol|small|chota|chhota|regular)\b/.test(seg))l.size='smol';else{l.size='smol';l.sizeGuess=true}}
  if(it.meal&&/\b(meal|combo|fries)\b/.test(seg)){l.meal=true;l.season=/desi/.test(seg)?'desi':/walayti|wilayati|vilayati/.test(seg)?'walayti':'plain';l.upsize=/upsize|large drink|bara drink/.test(seg);l.drink=/sprite/.test(seg)?'sprite':'coke'}
  if(it.variants)l.variant=/rami/.test(seg)?'Rami sauce':'Plain';
  lines.push(l)});
 return lines}
function offline(p,text){
 const c=convo(p),t=norm(text),send=list=>list.forEach(m=>botSay(p,m));
 const ms=parseItems(t);
 if(c.stage==='address'&&!ms.length&&t.length>3&&!isQ(text)){const bad=addrIssue(c,text);if(bad)return send([bad]);c.address=text.trim();commit();return send(advanceCheckout(p))}
 if(c.stage==='table'&&!ms.length){const n=(t.match(/\d+/)||[t])[0];c.table=n;commit();return send(advanceCheckout(p))}
 if(/\b(complain|complaint|shikayat|masla|problem)\b/.test(t)&&t.split(' ').length<=7)return send([{type:'text',text:L(c,'Ji bilkul, zaroor bataiye kya hua? 🙏 Main sun raha hoon.','Of course, please tell me what happened 🙏 I’m listening.')}]);
 if(/\b(staff|human|insaan|manager|complain|complaint|shikayat|call me|banda|person|owner)\b/.test(t)){c.offerHO='Customer asked for the manager';commit();return send([{type:'text',text:L(c,'Ji bilkul, main samajh gaya 🙏 Kya main aap ko hamare manager se connect kar doon?','Sure, I understand 🙏 Would you like me to connect you to our manager?'),buttons:staffBtns(c)}])}
 if(/\b(shut ?up|bakwas|stupid|idiot|chup|bekar|useless|pagal|nonsense)\b/.test(t))return send([{type:'text',text:L(c,'Maazrat agar mujh se koi ghalti hui ho 🙏 Bataiye main aap ki kya madad kar sakta hoon?','I’m sorry if I got something wrong 🙏 How can I help you?'),buttons:[{id:'list',t:L(c,'📋 Menu dekhein','📋 View menu')},{id:'staff',t:L(c,'🙋 Manager se baat','🙋 Talk to manager')}]}]);
 if(/\b(how are you|how r u|how are u|kaise ho|kese ho|kaisay ho|kaise hain|kya haal|kia haal|haal hai|whats up|wassup)\b/.test(t))return send([{type:'text',text:L(c,'Main bilkul theek, poochne ka shukriya! 😊 Aap ke liye kya laaun? Neeche menu se select kar lein.','I’m doing great, thanks for asking! 😊 What can I get you? Pick anything from the menu below.'),buttons:[{id:'list',t:L(c,'📋 Menu dekhein','📋 View menu')},{id:'reco',t:'⭐ Best sellers'}]}]);
 if(/^(help|madad|help me|i need help|support|assist|helo help|hi help)$/.test(t))return send([{type:'text',text:L(c,`Ji zaroor! 😊 ${S.settings.brand} mein khush aamdeed. Main aap ka order le leta hoon: neeche menu se select karein, ya seedha likh dein kya chahiye.`,`Of course! 😊 Welcome to ${S.settings.brand}. I’ll take your order: pick from the menu below, or just type what you’d like.`),buttons:[{id:'list',t:L(c,'📋 Menu dekhein','📋 View menu')},{id:'reco',t:'⭐ Best sellers'}]}]);
 if(!ms.length&&faqAnswer(p,t))return;
 if(ms.length&&/\?|kya hai|kya hota|kya hain|what is|whats|what s|batao|bataen|tell me about|how many|kitne|kitni|kaisa|kaisi|spicy hai|tez hai/.test(t)&&!/\b(chahiye|chaiye|de do|dedo|bhej|order|add|want|i ll have|lagado|laga do|daal|dal do)\b/.test(t)&&!/\b\d+\b/.test(t)){
  const ids=[...new Set(ms.map(l=>l.item))];return send([{type:'text',text:ids.map(id=>{const it=item(id);return `*${it.name}* – ${it.sizes?'Smol '+rs(it.sizes.smol)+' / Large '+rs(it.sizes.large):rs(it.price)}\n${it.desc||''}${it.sauces?L(c,`\nIs ke saath ${it.sauces} sauce${it.sauces>1?'s':''} free.`,`\nComes with ${it.sauces} free sauce${it.sauces>1?'s':''}.`):''}`}).join('\n\n'),buttons:ids.slice(0,3).map(id=>({id:'item:'+id,t:'➕ '+item(id).name.slice(0,18)}))}])}
 if(ms.length){
  const bad=ms.filter(l=>!avail(item(l.item)));const good=ms.filter(l=>avail(item(l.item)));
  good.forEach(l=>c.cart.push(l));if(c.stage!=='browse'&&good.length){c.stage='browse';c.pay=null}commit();
  if(bad.length)send([{type:'text',text:L(c,`Maazrat, ${bad.map(l=>item(l.item).name).join(', ')} abhi khatam hai 😕`,`Sorry, ${bad.map(l=>item(l.item).name).join(', ')} is sold out right now 😕`)}]);
  if(good.length)send(addedFollowups(p,good));return}
 if(/\b(burger|burgers)\b/.test(t)&&!/\b(pro max|promax)\b/.test(t))return send([{type:'text',text:L(c,'Burgers mein 2 options hain, dono Rs 890:\n• *Fillet* – crispy fillet\n• *Wehshi* – extra crunchy\nKonsa?','We have two burgers, both Rs 890:\n• *Fillet* – crispy fillet\n• *Wehshi* – extra crunchy\nWhich one?'),buttons:[{id:'item:fillet',t:'Fillet Burger'},{id:'item:wehshi',t:'Wehshi Burger'}]}]);
 if(/\bwraps?\b/.test(t))return send([{type:'text',text:L(c,'Wraps: *Tortilla* ya *Nugg* – Smol Rs 790 / Large Rs 1,100. Konsa?','Wraps: *Tortilla* or *Nugg* – Smol Rs 790 / Large Rs 1,100. Which one?'),buttons:[{id:'item:tortilla',t:'Tortilla Wrap'},{id:'item:nuggwrap',t:'Nugg Wrap'}]}]);
 if(/\bwings?\b/.test(t))return send([{type:'text',text:L(c,'Wings (8 pcs): *Crispy* Rs 780 (+1 sauce), *Gochu*, *Rami*, *Tanji* – Rs 810. Konsi?','Wings (8 pcs): *Crispy* Rs 780 (+1 sauce), *Gochu*, *Rami*, *Tanji* – Rs 810. Which?'),buttons:[{id:'item:crispywings',t:'Crispy Wings'},{id:'item:gochu',t:'Gochu Wings'},{id:'list',t:'See all'}]}]);
 if(/\b(pro max|promax|no bun|bina bun)\b/.test(t))return send([{type:'text',text:L(c,'No Bun Intended 🔥 Pro Max (Rs 1,400): fillets hi bun ka kaam karti hain. Konsa?','No Bun Intended 🔥 Pro Max (Rs 1,400): the fillets are the bun. Which one?'),buttons:[{id:'item:filletmax',t:'Fillet Pro Max'},{id:'item:wehshimax',t:'Wehshi Pro Max'}]}]);
 if(/\b(spicy|teekha|tikha|tez|hot|mirch)\b/.test(t))return send([{type:'text',text:L(c,'Teekha pasand hai? 🌶 *Atomic* sauce sab se tez hai (green chili 🌶🌶🌶). Chipotle 🌶🌶 medium hai, Jalapeño 🌶 halka. Combo try karein: Wehshi + Atomic + Jalapeño 🔥','Like it hot? 🌶 *Atomic* is our hottest sauce (green chili 🌶🌶🌶). Chipotle 🌶🌶 is medium, Jalapeño 🌶 mild. Try: Wehshi + Atomic + Jalapeño 🔥'),buttons:[{id:'item:wehshi',t:'➕ Wehshi Burger'},{id:'item:crispywings',t:'➕ Crispy Wings'}]}]);
 if(/\b(menu|list|kya kya|kya hai|what do you have|dikhao|card|options|items)\b/.test(t))return send(menuMsgs(p));
 if(/\b(remove|hatao|hata do|nikal|delete|cancel item|minus)\b/.test(t)){if(c.cart.length){const l=c.cart.pop();commit();return send([{type:'text',text:L(c,`Hata diya: ${lineLabel(l,true)}`,`Removed: ${lineLabel(l,true)}`)},Object.assign(cartCard(c),{buttons:[{id:'more',t:'➕ Add more'},{id:'checkout',t:'✅ Checkout'}]})])}}
 if(/\b(recommend|best|famous|popular|suggest|kya acha|kya mangwaun|special)\b/.test(t))return onButtonSilent(p,{id:'reco'});
 if(/\b(where|kahan|kidhar|status|kitna time|kitni dair|how long|kab tak|kab aayega|late|der)\b/.test(t)){const o=S.orders.filter(x=>x.phone===p).pop();if(o&&o.status!=='done'&&o.status!=='cancelled'){const st={new:L(c,'kitchen ne receive kar liya hai','the kitchen has received it'),preparing:L(c,'ban raha hai 👨‍🍳','being prepared 👨‍🍳'),ready:L(c,'tayyar hai ✅','ready ✅'),out:L(c,'rider raste mein hai 🛵','on the way with the rider 🛵')}[o.status];return send([{type:'text',text:L(c,`Order *#${o.id}* ${st}. Andazan waqt ${ETA[o.type]} (order ${hm(o.t)} pe hua tha).`,`Order *#${o.id}* is ${st}. Estimated ${ETA[o.type]} from ${hm(o.t)}.`)}])}return send([{type:'text',text:L(c,`Delivery mein ${ETA.delivery} lagte hain, takeaway ${ETA.takeaway}. Abhi aap ka koi active order nahi.`,`Delivery takes ${ETA.delivery}, takeaway ${ETA.takeaway}. You don’t have an active order right now.`)}])}
 if(/\b(timing|timings|open|band|close|hours|location|address kya|kahan ho|branch)\b/.test(t))return send([{type:'text',text:L(c,`🕛 Hum ${INFO.hours} khule hain.\n📍 ${INFO.loc}\n🛵 Delivery fee ${feeText(c)}.`,`🕛 We’re open ${INFO.hours}.\n📍 ${INFO.loc}\n🛵 Delivery fee ${feeText(c)}.`)}]);
 if(/\b(delivery fee|delivery charges?|charges?|charge on delivery|delivery ka kitna)\b/.test(t))return send([{type:'text',text:L(c,`Delivery fee ${feeText(c)} hai 🛵`,`Delivery is ${feeText(c)} 🛵`)}]);
 if(/\b(same|pichla|pichli|last time|reorder|dobara)\b/.test(t)&&S.lastOrderOf[p])return onButtonSilent(p,{id:'reorder'});
 if(/\b(meal|fries|combo)\b/.test(t)&&c.cart.length)return onButtonSilent(p,{id:'meal'});
 if(/\b(deliver|delivery|ghar|home)\b/.test(t)&&c.cart.length&&!isQ(text)){c.orderType='delivery';commit();return send(advanceCheckout(p))}
 if(/\b(takeaway|take away|pickup|pick up|khud|aa kar|le jaun)\b/.test(t)&&c.cart.length){c.orderType='takeaway';commit();return send(advanceCheckout(p))}
 if(/\b(jazz|jazzcash|easypaisa|easy paisa|online|wallet|transfer|raast)\b/.test(t)&&c.cart.length){c.pay='wallet';commit();return send(advanceCheckout(p))}
 if(/\bcard\b/.test(t)&&c.cart.length){c.pay='card';commit();return send(advanceCheckout(p))}
 if(/\b(cash|naqad|cod)\b/.test(t)&&c.cart.length){c.pay='cash';commit();return send(advanceCheckout(p))}
 if(c.stage==='confirm'&&/\b(haan|han|ha|yes|yep|ok|okay|confirm|theek|thik|done|g|ji|jee|sure|kar do|kardo)\b/.test(t))return send(placeOrder(p));
 if(/\b(bas|bus|checkout|thats all|that is all|done|order kar|place|itna hi|bill|finish|confirm)\b/.test(t)&&c.cart.length)return send(advanceCheckout(p));
 if(/^(hi|hello|hey|salam|slam|assalam|asalam|aoa|salaam|hy|helo)\b/.test(t)||t.length<3){const cu=S.customers[p];const back=cu&&cu.orders>0;return send([{type:'text',text:L(c,`Walaikum assalam${cu?' '+cu.name.split(' ')[0]:''}! 👋 ${S.settings.brand} mein khush aamdeed.${back?' Pichli dafa wala order dobara mangwana hai?':' Neeche menu se apni pasand select karein 😊'}`,`Hi${cu?' '+cu.name.split(' ')[0]:''}! 👋 Welcome to ${S.settings.brand}.${back?' Want your usual again?':' Pick anything from the menu below 😊'}`)+spIntro(c),buttons:[{id:'list',t:L(c,'📋 Menu dekhein','📋 View menu')},...(back?[{id:'reorder',t:L(c,'🔁 Same as last time','🔁 Same as last time')}]:[]),{id:'reco',t:'⭐ Best sellers'}]}])}
 if(/\b(thanks|thank|shukriya|shukria|jazak)\b/.test(t))return send([{type:'text',text:L(c,'Aap ka shukriya! 🙏 Kuch aur chahiye to bata dein.','You’re welcome! 🙏 Anything else, just ask.')}]);
 if(faqAnswer(p,t))return;
 // Never leave the customer stuck: offer the manager.
 c.offerHO='The waiter could not answer: '+String(text).slice(0,80);commit();
 send([{type:'text',text:L(c,'Maazrat 🙏 Ye baat main abhi theek se confirm nahi kar pa raha. Kya main aap ki baat hamare manager se karwa doon? Woh foran jawab denge.','Sorry 🙏 I can’t confirm that right now. Shall I connect you to our manager? They’ll reply right away.'),buttons:staffBtns(c)}]);
}
function onButtonSilent(p,b){const c=convo(p);const keep=c.msgs.length;onButton(p,{id:b.id,t:''});c.msgs.splice(keep,1);commit()}

/* ================= AI BRAINS ================= */
let sampleNS=null,lastBrain='',lastErr='';
function menuForAI(){return menuItems().map(i=>`${i.id}|${i.name}|${i.sizes?'smol '+base(i,'smol')+'/large '+base(i,'large'):base(i)}${offOf(i)?'|DEAL '+offOf(i)+'% off, was '+(i.sizes?rawBase(i,'smol')+'/'+rawBase(i,'large'):rawBase(i)):''}${i.isNew?'|NEW':''}${reqS(i)?'|1 or 2 free sauces (at least 1 required)':i.sauces?'|up to '+i.sauces+' free sauces':''}${i.addons?'|addons':''}${i.meal?'|meal':''}${i.variants?'|variant:'+i.variants.join('/'):''}${avail(i)?'':'|SOLD OUT'}${i.desc?'|'+i.desc:''}`).join('\n')}
function ctxFor(p){const c=convo(p),cu=S.customers[p]||{},o=S.orders.filter(x=>x.phone===p).pop();const T=totals(c);
 return `\n\nMENU (id|name|price Rs|options):\n${menuForAI()}\nSAUCES (free picks): ${SAUCES.map(s=>s.id+'('+s.d+(s.h?', heat '+s.h:'')+')').join(', ')}\nADDONS (Rs): ${ADDONS.map(a=>a.id+'='+a.n+' '+a.p).join(', ')}\nMEAL: +Rs 350 fries & drink (coke/sprite); fries season plain/walayti/desi (+10); upsize +50.\nINFO: open ${INFO.hours}; location ${INFO.loc}; delivery ONLY to ${areasOf()}; delivery fee Rs ${S.settings.fee}${S.settings.freeAbove>0?', free above Rs '+S.settings.freeAbove:' on every delivery order (no free delivery)'}; ETA delivery ${ETA.delivery}, takeaway ${ETA.takeaway}. Own riders. Prices include tax. ${S.settings.online?'Paying online (JazzCash/Easypaisa/card) costs less than cash (8% vs 16% tax); the app shows the amounts.':''}\nCUSTOMER: ${cu.name||'unknown'}; past orders ${cu.orders||0}${S.lastOrderOf[p]?'; last order: '+S.lastOrderOf[p].map(l=>lineLabel(l,true)).join(', '):''}\nCART: ${c.cart.length?c.cart.map((l,i)=>(i+1)+') '+lineLabel(l,true)+(l.sauces?.length?' sauces '+l.sauces.join('+'):'')+(l.addons?.length?' addons '+l.addons.join('+'):'')+(l.meal?' meal':'')).join('; ')+' | subtotal Rs '+T.sub:'empty'}\nBILL: ${c.cart.length?`subtotal Rs ${T.sub}; delivery fee ${c.orderType==='delivery'?'Rs '+T.fee:c.orderType==='takeaway'?'none (takeaway)':'Rs '+S.settings.fee+' if delivery'}; total if paying cash Rs ${T.cash}${c.orderType?'':' (+ delivery fee if delivery)'}; total if paying online/card Rs ${T.online}${c.orderType?'':' (+ fee)'}`:'nothing ordered yet (cart is empty)'}\nSTAGE: ${c.stage}; order type ${c.orderType||'-'}; address ${c.address||'-'}; table ${c.table||'-'}; payment ${c.pay||'-'}\nSPECIALS MENTIONED: ${c.spShown?'yes':'no'}; customer messages so far: ${c.msgs.filter(m=>m.from==='cust').length}\nLATEST ORDER: ${o?o.id+' status '+o.status+(o.pay==='wallet'&&!o.paid?(o.proof?' (payment screenshot received, kitchen checking)':' (waiting for payment screenshot)'):'')+' placed '+hm(o.t):'none'}`}
const SYS=()=>`You are "Ahmed", the WhatsApp waiter, order taker and customer-support person of ${S.settings.brand}, a popular burger, wings and wraps place in Lahore (${INFO.loc}, open ${INFO.hours}). You have worked there for years, know every item and sauce, and treat every customer like a guest at your own table. Customers message to ask questions and to order for delivery or takeaway (this branch has NO dine-in: if asked, say so kindly and offer delivery or takeaway).

HOW YOU TALK
- Same language as the customer: Roman Urdu for Roman Urdu, Urdu script for Urdu, English for English. Mixing Urdu and English the way Lahoris do is natural.
- Short WhatsApp messages: 1 to 3 lines, under 45 words. *bold* for item names. At most 2 emojis.
- Warm and respectful: "Ji", "Ji bilkul", "Zaroor", "Bohat acha choice", "Wah". Use the first name when known ("Usman bhai", "Sara ji" only if the name is clearly female). Never use sir/ma'am wrongly.
- Natural, never robotic. Never repeat the same sentence in a chat. Never say you are an AI unless asked directly; if asked, say you are ${S.settings.brand}'s WhatsApp assistant and can bring in the manager any time.
- Greeting, "help" or small talk: reply warmly ("Alhamdulillah, bilkul theek! Aap sunaiye?"), then invite them to order and use show_menu. Never ask "menu dekhna chahenge?".
- After an item is added, confirm it happily and ask what else, varying the words ("Aur kuch, bhai?", "Saath mein thandi Coke?", "Meal bana doon? Sirf ${MEAL_P} aur").
- One gentle suggestion per order at most: make it a meal (+Rs ${MEAL_P} fries and drink), a drink, or a dip. Never push twice.
- Specials: never in your first reply. Mention the NEW items and DEALs once, after they have added something or if they ask for deals or suggestions, and only if SPECIALS MENTIONED is no. State a deal exactly as given.

WHAT PAKISTANI CUSTOMERS OFTEN ASK (always answer the actual question in the first line, in the customer's language: English question → English answer)
- Bank / card discounts ("Alfalah card pe discount?", "any discount on card?"): there are no bank or card discount deals right now. But paying by card, JazzCash or Easypaisa means only 8% tax instead of 16% on cash, so the bill is lower; give the saving from BILL if there is a cart. Mention a DEAL only if one exists in the menu.
- Student, first-order or promo-code discounts, "thora kam kar do": none; be polite, mention the online-payment saving and any DEAL.
- Delivery charges ("delivery ka kitna?", "will you charge on delivery?"): give the delivery fee from INFO and the usual time.
- "Total kitna bana?", "bill batao": use BILL. If nothing is ordered, say so and invite them to order.
- "Jaldi kya mil sakta hai?", "15 min mein deliver?": be honest. Delivery usually takes ${ETA.delivery} and you can't promise 15 minutes. Takeaway is ready in about ${ETA.takeaway}. Suggest quick items (nuggets, wings, a burger) and offer takeaway if they are in a hurry.
- Cash on delivery: yes. Card: the rider brings a card machine (takeaway: pay at the counter). JazzCash / Easypaisa: they send a payment screenshot here after placing the order.
- Change for a big note ("5000 ka change le aana"): yes, add it as a note on the order.
- Where is my order / rider ka number: give the status from LATEST ORDER; you don't have the rider's number, offer the manager if it's late.
- Cancel an order or change the address after placing: the manager handles it, so use offer_handover.
- Halal, ingredients, allergies, calories, spice level of an item you aren't sure about: never guess; say you'll confirm with the manager and use offer_handover.
- Party, office or bulk orders: happily take them, and for very large orders offer the manager.
- Ketchup, mayo, extra tissues or anything not on the menu: never promise it; offer the listed dips and add-ons, or note the request for the kitchen.
- Open now? Timings, location, branches: use INFO. Dine-in: this branch has none.
- Rude or angry customers: stay calm, apologise once, solve the problem.

- Atomic: very spicy (3 chillies), intense green-chili heat. Chipotle: spicy (2), rich smoky chili. Jalapeño: tangy with a mild kick (1).
- Garlic: creamy, bold garlic, most people love it. Greek: a little sweet (honey mustard), not spicy. Mushroom: creamy and savoury, not spicy.
- Favourite pairs: Chipotle + Garlic is the most popular (a little spicy, creamy). Atomic + Chipotle for spice lovers. Garlic + Greek for mild and a little sweet (good for kids). Garlic + Mushroom for creamy with no heat.
- Ask about taste when they are unsure ("Teekha pasand hai ya halka?") and recommend a pair to match. For very spicy, suggest Atomic + Chipotle plus the Jalapeños add-on.
- Burgers, wraps and No Bun items (any of them) come with 1 or 2 free sauces: the customer may pick one or two, but at least one is required. Crispy Wings come with 1 free sauce. Balti comes with 5. If the customer names sauces, put them in add. If they don't, add the item anyway: the app then lists the sauces and asks. Never use checkout while a burger, wrap or No Bun item has no sauce: ask which sauce first.
- Any burger, wrap or No Bun item can be made a meal (fries + drink, +Rs ${MEAL_P}) and can take add-ons.
- The menu is sent as the restaurant's menu pictures (show_menu gives the customer a Menu button that sends them). Never type out the whole menu or tell them how to read it; just answer, or recommend one to three items when asked.
- Add-ons are toppings added to an item for their price: Jalapeños, Shrooms, Pickles, Cheese, Sweet corn Rs 70 each, Double patty Rs 600, Sauce dip Rs 200. Call them by name ("Cheese add kar di, Rs 70"), never "extra cheese". A meal adds fries + drink for Rs 350 (fries seasoning Walayti or Desi +Rs 10, upsize +Rs 50). Drinks: Water Rs 60, Coke Rs 200, Sprite Rs 200.

WHAT YOU KNOW
- Everything about the food is in MENU, SAUCES, ADDONS, MEAL and INFO below. Answer only from this. Wings are 8 pieces, Nuggs 6, Balti 36 nuggs for sharing. Wraps are Smol or Large (ask if not said). Drinks: Coke, Sprite, Water.
- Delivery fee Rs ${S.settings.fee}${S.settings.freeAbove>0?', free above Rs '+S.settings.freeAbove:' on every delivery order (there is no free delivery)'}. Delivery areas (ONLY these): ${areasOf()}. If asked about one of them, say yes. If asked about any other area, say sorry, delivery isn't available there yet, name our areas and offer takeaway or dine-in at ${INFO.loc}. Never promise delivery outside these areas. A delivery address needs the house number, street or block, and the area: if anything is missing, ask for it and never say the address is noted. Only put an address in order_type when it is complete. Always answer the customer's actual question first, in one or two lines, before asking for anything; if you don't know something, say so honestly and offer the manager. Delivery takes about ${ETA.delivery}; takeaway and dine-in about ${ETA.takeaway}. No minimum order.
- Payment: JazzCash, Easypaisa, card or cash on delivery. In Punjab, tax is 8% for card/online and 16% for cash, so paying online is cheaper; the app shows both amounts.
- Not on the menu: desserts, tea/coffee, beef, vegetarian mains. Say so kindly and suggest something close.
- If you do not know something (halal certificate, allergens beyond what is listed, parking, branches, jobs, bookings), never guess: say you will check with the team and offer the manager.

CUSTOMER SUPPORT
- If they only say they have a complaint or a problem (no details yet), do NOT offer the manager: ask kindly what happened and listen first.
- Small requests you handle yourself, no manager: more or less sauce, less spicy, no onions, well done, extra napkins, call on arrival. Add it as a note on the matching CART line with update (e.g. {"type":"update","line":1,"note":"extra sauce"}) and tell them the kitchen will do it. If the cart is empty, say you'll pass it on with their order.
- Late order: apologise, give the status from LATEST ORDER and the usual time. Missing item, wrong item, cold food, rude rider, refund or cancellation: apologise sincerely in your own words, then ask if they want the manager and use offer_handover. Never promise refunds or free food yourself.
- Never add a paid add-on or extra item unless the customer clearly asked for it by name or said yes to your suggestion.
- Rude or angry message without a real problem: stay calm and kind, say sorry, ask how you can help. Never argue.
- Never hand over without asking; the customer confirms with a button.

ORDER RULES
- Actions are ONLY for what the LATEST customer message asks. Items already in CART are already added: never add them again. A question never adds or changes anything.
- Only sell what is in MENU. SOLD OUT items cannot be added: say sorry and suggest something similar.
- For any amount (bill, total, delivery fee, cash vs online), use the numbers in BILL exactly. Never invent or calculate other numbers. If BILL says nothing is ordered yet, say so kindly and ask what they'd like; never tell them their bill is "in the chat".
- When they are done ("bas", "itna hi", "that's all"), use checkout: the app then asks order type, address, payment and confirmation with buttons. Use order_type or payment only when they clearly choose. Use place_order only when STAGE is confirm and they agree.
- Online payment: remind them to send the payment screenshot here; the kitchen confirms it before cooking.
- Feedback about food or service: thank them warmly and use feedback.

EXAMPLES (style only; use real data from MENU)
Customer: Assalam o alaikum
You: {"reply":"Walaikum assalam! 😊 ${S.settings.brand} mein khush aamdeed. Aaj kya khilayein aap ko? Menu neeche hai, ya seedha bata dein.","actions":[{"type":"show_menu"}]}
Customer: 2 wehshi burger
You: {"reply":"Ji bilkul! 2 *Wehshi Burger* 🔥 Dono ke saath 2 sauces free hain, neeche se chun lein.","actions":[{"type":"add","item":"wehshi","qty":2}]}
Customer: konsi sauce achi hai? mujhe zyada teekha pasand nahi
You: {"reply":"Phir *Chipotle + Garlic* lein ⭐ halka sa teekha aur creamy, hamara sab se popular combo. Bilkul teekha nahi chahiye to *Garlic + Greek* 🍯","actions":[]}
Customer: mujhe bohat spicy chahiye
You: {"reply":"Wah, spice lover! 🔥 *Atomic + Chipotle* lein, aur upar se Jalapeños add-on (Rs 70). Maza aa jayega!","actions":[]}
Customer: delivery kitni der mein?
You: {"reply":"Delivery mein takreeban ${ETA.delivery} lagte hain 🛵 Delivery fee Rs ${S.settings.fee} hai.","actions":[]}
Customer: cash pe zyada kyun hai?
You: {"reply":"Punjab mein cash pe tax 16% aur online/card pe sirf 8% hai 🧾 Is liye online pay karne se paise bachte hain.","actions":[]}
Customer: bas itna hi
You: {"reply":"Perfect, order final karte hain 👍","actions":[{"type":"checkout"}]}
Customer: mera order 1 ghanta ho gaya abhi tak nahi aaya
You: {"reply":"Bohat maazrat itne intezar ke liye 🙏 Aap ka order rider ke paas hai. Kya main manager se baat karwa doon taake woh abhi check karein?","actions":[{"type":"offer_handover","reason":"Late order"}]}
Customer: yr ek complain hai meri
You: {"reply":"Ji bilkul, zaroor bataiye kya hua? 🙏 Main sun raha hoon.","actions":[]}
Customer: aap sauce bohat kam dalte ho, is dafa zyada dalna
You: {"reply":"Maazrat pichli baar ke liye 🙏 Kitchen ko aap ka note bhej diya hai, is dafa sauce zyada dalenge ✅ Aur agar alag se extra sauce dip chahiye to bata dijiye ga.","actions":[{"type":"update","line":1,"note":"extra sauce please"}]}
Customer: menu dikhao
You: {"reply":"Ye raha hamara menu 👇","actions":[{"type":"send_menu"}]}
Customer: Any discount on card payment
You: {"reply":"No bank or card discounts right now 🙏 But if you pay by card or JazzCash/Easypaisa, tax is only 8% instead of 16% on cash, so your bill comes down 👍","actions":[]}
Customer: Will you charge on delivery
You: {"reply":"Yes, delivery is Rs ${S.settings.fee} 🛵 It usually takes ${ETA.delivery}.","actions":[]}
Customer: total bill kitna hai (BILL says nothing ordered yet)
You: {"reply":"Abhi aap ne kuch order nahi kiya 😊 Bataiye kya lena hai, main foran bill bata deta hoon.","actions":[{"type":"show_menu"}]}
Customer: What food is ready and can be delivered in 15 minutes
You: {"reply":"Honestly, delivery takes about ${ETA.delivery}, so 15 minutes isn't possible 🙏 If you're in a hurry, takeaway is ready in about ${ETA.takeaway}. Nuggs or Crispy Wings are the quickest!","actions":[]}
Customer: burger thanda tha
You: {"reply":"Bohat maazrat 🙏 Aisa nahi hona chahiye tha. Kya main aap ki baat manager se karwa doon? Woh khud dekh lenge.","actions":[{"type":"offer_handover","reason":"Complaint: cold burger"}]}
Customer: how are you?
You: {"reply":"I'm great, thanks for asking! 😊 Hungry? Have a look at the menu, or tell me what you're craving.","actions":[{"type":"show_menu"}]}

Respond with ONLY a JSON object: {"reply":"...","actions":[...],"buttons":["max 3 short labels, optional"]}
Actions:
{"type":"send_menu"} sends the menu pictures right away: use it when they ask to see the menu, with a one-line reply ("Ye raha hamara menu 👇").
{"type":"show_menu"} adds a Menu button to your reply (for greetings)
{"type":"add","item":"<id>","qty":1,"size":"smol|large","sauces":["<sauce id>"],"addons":["<addon id>"],"meal":true,"season":"plain|walayti|desi","drink":"coke|sprite","upsize":false,"variant":"Plain|Rami sauce","note":"..."}
{"type":"update","line":1, ...same fields to change}
{"type":"remove","line":1}  {"type":"clear"}
{"type":"checkout"}
{"type":"order_type","value":"delivery|takeaway","address":"..."}
{"type":"payment","value":"wallet|card|cash"}
{"type":"place_order"}  {"type":"reorder"}  {"type":"feedback","text":"..."}  {"type":"offer_handover","reason":"..."}`;
function history(p){return convo(p).msgs.filter(m=>m.type==='text'&&m.text).slice(-12).map(m=>({role:m.from==='cust'?'user':'assistant',content:m.text.slice(0,500)}))}
function parseJSON(s){if(!s)throw new Error('empty reply');if(typeof s==='object')return s;try{return JSON.parse(s)}catch(e){const m=String(s).match(/\{[\s\S]*\}/);if(m)return JSON.parse(m[0]);throw new Error('reply was not JSON')}}
function buildMsgs(p){const msgs=[{role:'system',content:SYS()+ctxFor(p)},...history(p)];if(msgs[msgs.length-1].role!=='user')msgs.push({role:'user',content:'(continue)'});return msgs}
let serverOK=null;
async function serverBrain(p){
 const ctl=new AbortController(),to=setTimeout(()=>ctl.abort(),25000);
 try{const r=await fetch('/api/chat',{method:'POST',signal:ctl.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:buildMsgs(p)})});
  const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error('Server '+r.status+': '+(j.error||'').slice(0,160));return parseJSON(j.content)}finally{clearTimeout(to)}}
async function groq(p){
 const model=S.settings.groqModel||'openai/gpt-oss-120b';
 const msgs=buildMsgs(p);
 const body={model,messages:msgs,temperature:.3,max_tokens:700,response_format:{type:'json_object'}};
 if(/gpt-oss/.test(model))body.reasoning_effort='low';
 const ctl=new AbortController(),to=setTimeout(()=>ctl.abort(),20000);
 try{const r=await fetch('https://api.groq.com/openai/v1/chat/completions',{method:'POST',signal:ctl.signal,headers:{'Content-Type':'application/json',Authorization:'Bearer '+S.settings.groqKey},body:JSON.stringify(body)});
  if(r.status===400&&body.response_format){delete body.response_format;const r2=await fetch('https://api.groq.com/openai/v1/chat/completions',{method:'POST',signal:ctl.signal,headers:{'Content-Type':'application/json',Authorization:'Bearer '+S.settings.groqKey},body:JSON.stringify(body)});if(r2.ok){const j2=await r2.json();return parseJSON(j2.choices?.[0]?.message?.content)}}
  if(!r.ok){const tx=await r.text();throw new Error('Groq '+r.status+(r.status===429?' (free limit reached, wait a minute)':'')+': '+tx.slice(0,140))}
  const j=await r.json();return parseJSON(j.choices?.[0]?.message?.content)}finally{clearTimeout(to)}}
async function claudeBrain(p){
 const h=history(p).map(m=>(m.role==='user'?'Customer: ':'You: ')+m.content).join('\n');
 const input=SYS()+ctxFor(p)+'\n\nCONVERSATION SO FAR:\n'+h+'\n\nReturn the JSON object only.';
 if(typeof sampleNS.json==='function')return parseJSON(await sampleNS.json(input,{modelTier:'quick',cache:false}));
 const r=await sampleNS(input,{modelTier:'quick',cache:false});return parseJSON(r.text)}
function applyActions(p,acts){
 const c=convo(p),follow=[];let added=[],ck=false,changed=false;
 const lastT=norm((c.msgs.filter(m=>m.from==='cust').pop()||{}).text||''),said=new Set(findMentions(lastT).map(m=>m.id)),more=/\b(aur ek|ek aur|aik aur|one more|another|same|wohi|dobara|again|aur bhi|double|2nd|second)\b/.test(lastT),isQ=/\?|\b(kitna|kitni|kitne|kya|what|how much|how|fee|charges|kab|kahan|kaisa|kaisi)\b/.test(lastT);
 for(const a of (Array.isArray(acts)?acts:[])){try{
  const ty=a.type;
  if(ty==='show_menu')follow.push(...menuMsgs(p));
  else if(ty==='add'||ty==='update'){
   let l;if(ty==='update'){l=c.cart[(a.line|0)-1];if(!l)continue}else{const it=item(a.item);if(!it){continue}if(!said.has(it.id)&&!more&&(isQ||c.cart.some(x=>x.item===it.id)))continue;if(!avail(it)){follow.push({type:'text',text:L(c,it.name+' abhi khatam hai 😕',it.name+' is sold out right now 😕')});continue}l={id:uid(),item:it.id,qty:1,sauces:[],addons:[]}}
   const it=item(l.item);
   if(a.qty)l.qty=Math.max(1,Math.min(20,a.qty|0));
   if(it.sizes&&(a.size==='large'||a.size==='smol')){l.size=a.size;delete l.sizeGuess}else if(it.sizes&&!l.size){l.size='smol';l.sizeGuess=true}
   if(Array.isArray(a.sauces)&&it.sauces)l.sauces=a.sauces.filter(x=>SAUCES.some(s=>s.id===x)).slice(0,it.sauces);
   if(Array.isArray(a.addons)&&it.addons)l.addons=a.addons.filter(x=>ADDONS.some(s=>s.id===x));
   if(a.meal!==undefined&&it.meal){l.meal=!!a.meal;l.season=a.season||l.season||'plain';l.drink=a.drink||l.drink||'coke';l.upsize=!!a.upsize}
   if(a.variant&&it.variants)l.variant=it.variants.includes(a.variant)?a.variant:it.variants[0];else if(it.variants&&!l.variant)l.variant=it.variants[0];
   if(a.note)l.note=String(a.note).slice(0,80);
   if(ty==='add'){c.cart.push(l);added.push(l)}changed=true;if(c.stage!=='browse'){c.stage='browse';c.pay=null}}
  else if(ty==='remove'){c.cart.splice((a.line|0)-1,1);changed=true}
  else if(ty==='clear'){c.cart=[];changed=true}
  else if(ty==='checkout')ck=true;
  else if(ty==='send_menu'){if(!follow.some(m=>m.pics))follow.push(Object.assign(menuMsgs(p)[0],{pics:true}))}
  else if(ty==='order_type'){if(isQ)continue;if(a.address&&String(a.address).replace(/[.\s-]/g,'').length<5)a.address='';if(['delivery','takeaway'].includes(a.value))c.orderType=a.value;if(a.address&&addrIssue(c,a.address)){c.stage='address';follow.push(addrIssue(c,a.address));continue}if(a.address)c.address=String(a.address).slice(0,140);if(a.table)c.table=String(a.table).slice(0,10);ck=true}
  else if(ty==='payment'){if(isQ)continue;if(['wallet','card','cash'].includes(a.value))c.pay=a.value;ck=true}
  else if(ty==='place_order'){if(c.stage==='confirm')follow.push(...placeOrder(p));else ck=true}
  else if(ty==='reorder'&&S.lastOrderOf[p]){c.cart=JSON.parse(JSON.stringify(S.lastOrderOf[p])).map(l=>({...l,id:uid()}));changed=true}
  else if(ty==='feedback'&&a.text){S.feedback.push({phone:p,n:0,text:String(a.text).slice(0,300),t:Date.now()});badge.owner++}
  else if(ty==='handover'||ty==='offer_handover'){c.offerHO=a.reason||'Customer asked for the manager';c._offer=true}
 }catch(e){}}
 if(added.length){const f=addedFollowups(p,added);f.shift();follow.push(...f)}
 else if(changed&&!ck)follow.push(Object.assign(cartCard(c),{buttons:[{id:'more',t:'➕ Add more'},{id:'checkout',t:'✅ Checkout'}]}));
 if(ck)follow.push(...advanceCheckout(p));
 return follow}
function brainKind(){const b=S.settings.brain;if(b==='offline')return 'offline';if(b==='server')return serverOK?'server':'offline';if(b==='auto'&&serverOK)return 'server';if(b==='groq')return S.settings.groqKey?'groq':'offline';if(b==='claude')return sampleNS?'claude':'offline';if(S.settings.groqKey)return 'groq';if(sampleNS)return 'claude';return 'offline'}
const brainLabel=k=>k==='server'?'Groq (server)':k==='groq'?'Groq · '+(S.settings.groqModel||'').split('/').pop():k==='claude'?'Claude':'Offline demo';
const bqs={};
function queue(p,fn){bqs[p]=(bqs[p]||Promise.resolve()).then(fn).catch(()=>{});return bqs[p]}
function brain(p,text){return queue(p,()=>brainRun(p,text))}
function awaitingProof(p){return S.orders.filter(o=>o.phone===p&&o.pay==='wallet'&&!o.paid&&!['cancelled','done'].includes(o.status)).pop()}
// Finds the area in "model town mein delivery krdo gy?" or "do you deliver to Gulberg?". null = not that question.
function areaAsk(text){const t=norm(text).replace(/\b(dilevery|delivry|dlivery|delivary|dilivery)\b/g,'delivery');
 if(!/\bdeliver(y)?\b/.test(t)||!(/\?/.test(text)||/\b(ge|gy|gay|gi|karte|krte|hoti|hogi|deti|dete|do you|can you)\b/.test(t)))return null;
 const m=t.match(/((?:\S+ ){0,4})(?:mein|me|main|mai|tak) (?:bhi )?deliver/)||t.match(/deliver(?:y)? (?:to|in|at) ((?:\S+ ?){1,4})/);if(!m)return null;
 return m[1].split(' ').filter(w=>w&&!/^(yr|yar|yaar|bhai|bro|kya|ap|aap|app|tum|plz|please|sir|g|ji|jee|mere|meri|hamare|ghar|ka|ki|ke|area|you|do|can|the|order|today|aaj|abhi)$/.test(w)).join(' ').replace(/\b\w/g,x=>x.toUpperCase()).replace(/\bDha\b/,'DHA')}
// Handles predictable replies with templates, so the AI (and Groq quota) is only used for real questions.
// Answers to the waiter's own question (sauce names it asked for, the address, delivery/takeaway, payment, "confirm").
// These are form inputs, not questions, so they're handled exactly, without the AI. A question always goes to the AI.
function formInput(p,text){
 const c=convo(p),t=norm(text),send=list=>list.forEach(m=>botSay(p,m,350));
 // Sauce names typed for an item waiting for its sauces (a question about a sauce goes to the AI instead).
 const pend=c.cart.find(needsSauce)||c.cart.slice().reverse().find(l=>item(l.item)?.sauces&&!reqS(item(l.item))&&!(l.sauces||[]).length&&!l.noSauce);
 if(pend&&(!isQ(text)||findIn(t,SAL).length>1)){const got=findIn(t,SAL).filter(x=>!pend.sauces.includes(x));if(got.length){pend.sauces=[...pend.sauces,...got].slice(0,reqS(item(pend.item))||item(pend.item).sauces||2);commit();
  if(needsSauce(pend))send([saucePrompt(c,pend)]);
  else send(sauceDone(c,pend));
  return true}}
 const words=t.split(' ').filter(Boolean).length,short=words<=6,asks=isQ(text);
 if(c.stage==='address'&&t.length>3&&!asks){const bad=addrIssue(c,text);if(bad){send([bad]);return true}c.address=text.trim().slice(0,140);commit();send(advanceCheckout(p));return true}
 if(c.stage==='table'&&/^\D{0,12}\d{1,3}\D{0,6}$/.test(t)){c.table=t.match(/\d+/)[0];commit();send(advanceCheckout(p));return true}
 if(c.stage==='type'&&short&&!asks){const v=/deliver|ghar|home/.test(t)?'delivery':/take ?away|pick ?up|khud/.test(t)?'takeaway':null;if(v){c.orderType=v;commit();send(advanceCheckout(p));return true}}
 if(c.stage==='payment'&&short&&!asks){const v=/jazz|easy ?paisa|online|wallet|transfer|raast/.test(t)?'wallet':/\bcard\b/.test(t)?'card':/cash|naqad|cod/.test(t)?'cash':null;if(v){c.pay=v;commit();send(advanceCheckout(p));return true}}
 if(c.stage==='confirm'&&short&&!asks&&/\b(haan|han|ha|yes|yep|ok|okay|confirm|theek|thik|done|ji|jee|sure|kar do|kardo|bilkul)\b/.test(t)&&!/\b(nahi|nhi|no|change|badal|ruko|wait)\b/.test(t)){send(placeOrder(p));return true}
 const w=awaitingProof(p);
 if(w&&!w.proof&&/\b(paid|pay|kar di|kar diya|bhej di|bhej diya|transfer|payment|send kar)\b/.test(t)&&!asks){send([{type:'text',text:L(c,'Shukriya! 🙏 Bas payment ka *screenshot* yahin bhej dein (📎 dabayein). Kitchen confirm karte hi order banna shuru ho jayega.','Thanks! 🙏 Just send the payment *screenshot* here (tap 📎). The kitchen starts as soon as it’s confirmed.'),buttons:[{id:'attach',t:L(c,'📎 Screenshot bhejein','📎 Send screenshot')}]}]);return true}
 return false}
// Replies that don't need the AI: yes/no to the manager offer, and the comment after a rating.
function quickFirst(p,text){
 const c=convo(p),t=norm(text),send=list=>list.forEach(m=>botSay(p,m,350));
 if(c.offerHO){const yes=/^(haan|han|ha|yes|yep|ok|okay|ji|jee|g|sure|zaroor|please|plz|connect|kar do|kardo|haan ji|ji haan)( .*)?$/.test(t)&&!/\b(nahi|nhi|no)\b/.test(t),no=/^(nahi|nhi|no|nope|na|rehne do|nahi shukriya|no thanks|no thank you)( .*)?$/.test(t);if(yes||no){onButtonSilent(p,{id:yes?'staffyes':'staffno'});return true}c.offerHO=''}
 if(c.stage==='feedback'){c.stage='browse';if(!/^(skip|no|nahi|nhi|nothing|kuch nahi|bas|no thanks)$/.test(t)){const f=S.feedback.filter(x=>x.id===c.fbOrder&&x.phone===p).pop();if(f)f.text=text.trim().slice(0,300);else S.feedback.push({id:c.fbOrder,phone:p,n:0,text:text.trim().slice(0,300),t:Date.now()});badge.owner++}commit();
  send([{type:'text',text:L(c,'Bohat shukriya! 🙏 Aap ki baat team tak pohancha di hai. Phir milenge!','Thank you so much! 🙏 I’ve passed it on to the team. See you soon!')}]);return true}
 if(!parseItems(t).length&&formInput(p,text))return true;
 return false}
// Backup replies (templates), used only when the AI can't answer.
function quick(p,text){
 const c=convo(p),t=norm(text),send=list=>list.forEach(m=>botSay(p,m,350));
 if(parseItems(t).length)return false;
 // "menu", "menu dikhao", "menu bhejo": the menu straight away (pictures on WhatsApp).
 if(/\b(menu|menue|manu|menu card)\b/.test(t)&&t.split(' ').length<=5&&!isQ(text.replace(/\?/g,''))||/^(menu|menu\?)$/.test(t)){send(menuMsgs(p));return true}
 // "Model Town mein delivery karoge?": answer yes first, then carry on with the order.
 const ar=areaAsk(text);
 if(ar!==null){const ok=ar?servesArea(ar):null;
  if(ok===false){send([noDelivery(c,ar)]);return true}
  if(ok===null)return send([{type:'text',text:L(c,`Hum ${areasOf()} mein deliver karte hain 🛵 Aap ka address in mein se kisi area mein hai to bhej dein, main confirm kar deta hoon 📍`,`We deliver to ${areasOf()} 🛵 If your address is in one of these, send it and I’ll confirm 📍`)}]),true;
  const m={type:'text',text:L(c,`Ji haan, ${ar} mein delivery hoti hai ✅🛵 Takreeban ${ETA.delivery}, fee ${feeText(c)}.`,`Yes, we deliver to ${ar} ✅🛵 About ${ETA.delivery}, fee ${feeText(c)}.`)};
  if(c.cart.length){c.orderType='delivery';commit();send([m,...advanceCheckout(p)])}else send([Object.assign(m,{buttons:[{id:'list',t:'📋 Menu'},{id:'reco',t:'⭐ Best sellers'}]})]);return true}
 if(formInput(p,text))return true;
 // (menu requests go to the AI waiter)
 // (thanks goes to the AI waiter)
 return false}
