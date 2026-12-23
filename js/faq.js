/* Orda backup brain: answers to common customer questions, used only when both Gemini and Groq are unavailable.
   Each entry: [pattern, Roman Urdu answer, English answer, buttons or action].
   {tokens} are filled from the live settings and menu, so the answers stay correct when the owner changes them. */
const FAQ_BTN = {
  menu: { id: 'list', t: '📋 Menu' },
  reco: { id: 'reco', t: '⭐ Best sellers' },
  staff: { id: 'staff', t: '🙋 Manager' },
  checkout: { id: 'checkout', t: '✅ Checkout' },
};
const FAQ = [
  // ---- complaints and problems (checked first: these matter most) ----
  [/\b(nahi mila|nahin mila|nhi mila|not received|didn t receive|never arrived|missing|kam tha|kam aya|kum tha)\b/, 'Bohat maazrat 🙏 Ye bilkul nahi hona chahiye tha. Main abhi manager ko bata raha hoon, woh khud check karenge.', 'I’m really sorry 🙏 That shouldn’t have happened. I’m letting the manager know right away so they can sort it out.', 'offer'],
  [/\b(thanda|thandi|cold|baasi|basi|stale|kacha|kachi|raw|undercooked|jala|burnt|bad taste|bura taste|achi nahi thi|acha nahi tha|pasand nahi aaya)\b/, 'Bohat maazrat 🙏 Aap ka experience acha nahi raha, ye hamare liye bohat important hai. Kya main manager se baat karwa doon? Woh khud dekhenge.', 'I’m really sorry 🙏 That’s not the experience we want for you. Shall I connect you to the manager? They’ll look into it personally.', 'offer'],
  [/\b(wrong order|ghalat order|galat order|ghalat item|galat item|wrong item|kuch aur aa gaya|kuch or aa gaya)\b/, 'Maazrat 🙏 Ghalat item aana bilkul theek nahi. Main manager ko abhi inform kar raha hoon taake woh foran theek karein.', 'Sorry 🙏 Getting the wrong item isn’t okay. I’m informing the manager now so they can fix it fast.', 'offer'],
  [/\b(rider|delivery boy|delivery wala).*(rude|batameez|badtameez|bad behaviour|misbehave|ganda)\b/, 'Bohat afsos hai 🙏 Ye hamare standard ke khilaf hai. Main ye baat manager tak pohanchata hoon.', 'I’m very sorry 🙏 That’s not how our team should behave. I’m passing this to the manager.', 'offer'],
  [/\b(refund|paise wapas|paisay wapas|money back|wapas karo)\b/, 'Refund ka faisla manager karte hain 🙏 Main aap ki baat un tak pohancha deta hoon, woh isi chat mein reply karenge.', 'Refunds are handled by the manager 🙏 I’ll pass this on and they’ll reply in this chat.', 'offer'],
  [/\b(bohat der|bahut der|itni der|very late|too late|so late|abhi tak nahi|still not|kab aaye ga|kab aayega|kab ayega)\b/, 'Intezar ke liye maazrat 🙏 Main aap ka order check karta hoon.', 'Sorry for the wait 🙏 Let me check your order.', 'status'],

  [/\b(slow|sust|late reply|der se reply|reply.{0,12}(der|late|slow)|jaldi reply|jaldi karo|jaldi kro)\b/, 'Maazrat 🙏 thori der ho gayi. Ab main foran reply kar raha hoon, bataiye kya karna hai?', 'Sorry for the delay 🙏 I’m right here now, what can I do for you?', ['menu', 'checkout']],

  // ---- order status and changes ----
  [/\b(order kahan|order kidhar|where is my order|track|status|order ka kya bana|kitna time aur|kitni dair aur)\b/, 'Main check karta hoon 👇', 'Let me check 👇', 'status'],
  [/\b(cancel|cancel karna|cancel kar do|cancel kardo|nahi chahiye ab|order khatam)\b/, 'Order cancel karne ke liye main manager ko bata deta hoon 🙏 Agar kitchen ne abhi shuru nahi kiya to foran ho jayega.', 'I’ll ask the manager to cancel it 🙏 If the kitchen hasn’t started yet, it’s quick.', 'offer'],
  [/\b(address change|address badal|address ghalat|wrong address|naya address|location change)\b/, 'Ji zaroor, address update karne ke liye manager ko bata deta hoon taake rider ko sahi jagah ka pata ho 📍', 'Sure, I’ll ask the manager to update the address so the rider goes to the right place 📍', 'offer'],
  [/\b(order change|order badal|change my order|add karna hai order mein|aur add karna|item add karna|baad mein add)\b/, 'Agar order abhi confirm nahi hua to seedha naam likh dein, main add kar deta hoon. Confirm ho chuka hai to manager se change karwa deta hoon 🙏', 'If you haven’t confirmed yet, just type the item and I’ll add it. If it’s already placed, I’ll ask the manager to change it 🙏', ['menu', 'staff']],
  [/\b(remove|hata do|hatado|nikal do|nikaal do|delete item|nahi chahiye ye)\b/, 'Ji, cart mein item ke saath ✏️ dabayein, wahan se hata sakte hain. Ya bata dein konsa hatana hai.', 'Sure, tap ✏️ on the item in your cart to remove it, or tell me which one.', 'cart'],
  [/\b(pre ?order|advance order|baad mein deliver|schedule|kal ke liye|raat ke liye order|time pe chahiye)\b/, 'Kisi khaas time ke liye order ho sakta hai 👍 Main manager ko bata deta hoon, woh time confirm kar denge.', 'We can do orders for a set time 👍 I’ll ask the manager to confirm the time.', 'offer'],
  [/\b(bulk|party order|office order|bara order|bada order|50 burger|20 burger|catering|event)\b/, 'Wah, party order! 🎉 Bare orders ke liye manager khud aap se baat karenge taake sab time pe aur perfect ho.', 'A party order, great! 🎉 For big orders the manager will talk to you directly so everything is perfect and on time.', 'offer'],
  [/\b(same order|pichla order|pichli dafa|last order|last time wala|wohi order|repeat)\b/, 'Ji zaroor! Pichla order dobara laga deta hoon 👇', 'Sure! Here’s your last order again 👇', 'reorder'],
  [/\b(how to order|order kaise|kaise order|order kese|order kaisay)\b/, 'Bohat aasaan hai 😊 Menu se item select karein ya seedha likh dein (jaise "2 wehshi burger garlic chipotle"). Phir Checkout dabayein.', 'It’s easy 😊 Pick from the menu or just type it (e.g. "2 wehshi burgers garlic chipotle"), then tap Checkout.', ['menu']],

  // ---- sauces and taste ----
  [/\b(sab se spicy|sabse spicy|most spicy|spiciest|sab se teekha|sabse teekha|sab se tez|zyada teekha|bohat teekha|extra spicy|very spicy)\b/, 'Sab se teekha *Atomic* hai 🌶🌶🌶 Spice lovers ka favourite combo: *Atomic + Chipotle* 🔥 Aur tez chahiye to Jalapeños add-on (Rs 70) bhi daal lein.', 'Our hottest is *Atomic* 🌶🌶🌶 Spice lovers’ favourite combo: *Atomic + Chipotle* 🔥 Want it even hotter? Add Jalapeños (Rs 70).', ['menu']],
  [/\b(not spicy|no spicy|spicy nahi|teekha nahi|kam teekha|kam spicy|mild|halka|without spice|bina mirch|dont like spicy|don t like spicy)\b|\b(teekha|tikha|spicy|mirch)\b.*\b(pasand nahi|nahi pasand|nahi chahiye|nahi khata|nahi khati|nahi khaata)\b/, 'Bilkul! Bina teekhe ke liye *Garlic* (creamy), *Greek* (thora meetha, honey mustard) ya *Mushroom* (creamy) lein. *Garlic + Greek* bohat pasand kiya jata hai 😊', 'Sure! For no heat, go with *Garlic* (creamy), *Greek* (a little sweet, honey mustard) or *Mushroom* (creamy). *Garlic + Greek* is a lovely mild pair 😊', ['menu']],
  [/\b(medium spicy|thora spicy|thora teekha|halka teekha|little spicy|bit spicy|normal spicy)\b/, 'Thore teekhe ke liye *Chipotle + Garlic* best hai ⭐ Ye hamara sab se popular combo hai: thora spicy, thora creamy.', 'For a little heat, *Chipotle + Garlic* is perfect ⭐ It’s our most popular combo: a bit spicy, a bit creamy.', ['menu']],
  [/\b(sweet sauce|meetha sauce|sweet wala|honey)\b/, '*Greek* sauce thora meetha hai (honey mustard) 🍯 *Greek + Garlic* try karein, bohat smooth lagta hai.', '*Greek* is the sweet one (honey mustard) 🍯 Try *Greek + Garlic*, it’s really smooth.', ['menu']],
  [/\b(creamy|cheesy|creamy sauce)\b/, 'Creamy pasand hai to *Garlic + Mushroom* lein 🧄 Dono creamy hain, bilkul spicy nahi.', 'If you like creamy, go for *Garlic + Mushroom* 🧄 Both creamy, no heat at all.', ['menu']],
  [/\b(best combo|best combination|konsa combo|kaunsa combo|konsa combination|sauce combo|sauce suggest|konsi sauce|kaunsi sauce|which sauce|best sauce|konse sauce|kaunse sauce|sauce recommend)\b/, 'Hamare customers ke favourite combos 👇\n⭐ *Chipotle + Garlic* – sab se popular, thora spicy\n🔥 *Atomic + Chipotle* – teekha pasand walon ke liye\n🍯 *Garlic + Greek* – mild aur thora meetha\n🧄 *Garlic + Mushroom* – creamy, bina mirch', 'Our customers’ favourite combos 👇\n⭐ *Chipotle + Garlic* – most popular, a little spicy\n🔥 *Atomic + Chipotle* – for spice lovers\n🍯 *Garlic + Greek* – mild and a little sweet\n🧄 *Garlic + Mushroom* – creamy, no heat', ['menu']],
  [/\batomic\b.*\b(kaisi|kaisa|kesi|kesa|kya hai|how|spicy hai|teekhi)\b|\b(kaisi|kaisa|kya hai)\b.*\batomic\b/, '*Atomic* hamari sab se teekhi sauce hai 🌶🌶🌶 green chili wali tez heat. *Chipotle* ke saath iska combo spice lovers ka favourite hai 🔥', '*Atomic* is our hottest sauce 🌶🌶🌶 intense green-chili heat. With *Chipotle* it’s the spice lovers’ favourite 🔥'],
  [/\bchipotle\b.*\b(kaisi|kaisa|kesi|kesa|kya hai|how|spicy hai)\b|\b(kaisi|kaisa|kya hai)\b.*\bchipotle\b/, '*Chipotle* spicy hai 🌶🌶 rich, smoky chili flavour. *Chipotle + Garlic* hamara sab se popular combo hai ⭐', '*Chipotle* is spicy 🌶🌶 with a rich, smoky chili flavour. *Chipotle + Garlic* is our most popular combo ⭐'],
  [/\bgarlic\b.*\b(kaisi|kaisa|kesi|kesa|kya hai|how|spicy hai)\b|\b(kaisi|kaisa|kya hai)\b.*\bgarlic\b/, '*Garlic* creamy hai, strong garlic flavour ke saath 🧄 Zyada tar log isay pasand karte hain, bilkul spicy nahi.', '*Garlic* is creamy with a bold garlic punch 🧄 Most people love it, and it’s not spicy.'],
  [/\bgreek\b.*\b(kaisi|kaisa|kesi|kesa|kya hai|how|spicy hai|sweet)\b|\b(kaisi|kaisa|kya hai)\b.*\bgreek\b/, '*Greek* thori meethi sauce hai 🍯 honey mustard. Spicy nahi. *Garlic* ke saath bohat achi lagti hai.', '*Greek* is a little sweet 🍯 honey mustard, not spicy. Lovely with *Garlic*.'],
  [/\bmushroom\b.*\b(kaisi|kaisa|kesi|kesa|kya hai|how|spicy hai)\b|\b(kaisi|kaisa|kya hai)\b.*\bmushroom\b/, '*Mushroom* sauce creamy aur savoury hai 🍄 spicy nahi. *Garlic + Mushroom* creamy lovers ka combo hai.', '*Mushroom* is creamy and savoury 🍄 not spicy. *Garlic + Mushroom* is the creamy lovers’ pick.'],
  [/\bjalapeno\b.*\b(kaisi|kaisa|kesi|kesa|kya hai|how|spicy hai)\b|\b(kaisi|kaisa|kya hai)\b.*\bjalapeno\b/, '*Jalapeño* sauce tangy hai, halki si mirch ke saath 🌶 Thora kick chahiye, zyada nahi, to ye perfect hai.', '*Jalapeño* is tangy with a mild kick 🌶 Perfect if you want a little heat, not too much.'],
  [/\b(spicy|teekha|tikha|mirch|heat level|spice level|kitna teekha|kitna spicy)\b/, 'Hamari sauces ki heat 👇\n🌶🌶🌶 *Atomic* – bohat teekhi\n🌶🌶 *Chipotle* – spicy\n🌶 *Jalapeño* – halki mirch\n*Garlic* – creamy (sab ki favourite)\n*Greek* – thori meethi\n*Mushroom* – creamy\nSpicy pasand hai to *Atomic + Chipotle* lein 🔥', 'Our sauces by heat 👇\n🌶🌶🌶 *Atomic* – very spicy\n🌶🌶 *Chipotle* – spicy\n🌶 *Jalapeño* – mild kick\n*Garlic* – creamy (everyone’s favourite)\n*Greek* – a little sweet\n*Mushroom* – creamy\nLove heat? Go *Atomic + Chipotle* 🔥', ['menu']],
  [/\b(kitni sauce|kitne sauce|how many sauce|sauces free|free sauce|sauce free)\b/, 'Har burger, wrap aur No Bun item ke saath *2 sauces free* (zaroor select karein) 😊 Crispy Wings ke saath 1, aur Balti ke saath 5.', 'Every burger, wrap and No Bun item comes with *2 free sauces* (pick both) 😊 Crispy Wings get 1, Balti gets 5.'],
  [/\b(extra sauce|aur sauce|zyada sauce|sauce dip|dip|alag sauce|sauce alag)\b/, 'Ji zaroor, kitchen ko bata dete hain ke sauce zyada dalein ✅ Alag se *Sauce dip* bhi Rs {dip} ka mil jata hai, chahiye to bata dein.', 'Sure, we’ll tell the kitchen to add more sauce ✅ A separate *Sauce dip* is also Rs {dip} if you’d like one.', ['menu']],
  [/\b(no sauce|bina sauce|sauce nahi|without sauce)\b/, 'Burger aur wrap ke saath 2 sauces zaroori hain, free hain 😊 Agar sauce pasand nahi to *Garlic + Greek* lein, bohat halki hain. Ya note mein "sauce side pe" likh dein.', 'Burgers and wraps come with 2 free sauces 😊 If you’re not a sauce person, *Garlic + Greek* are the mildest. Or add a note "sauce on the side".'],

  // ---- menu and food ----
  [/\b(full menu|menu dikhao|menu bhejo|menu card|menu please|menu kya|menu dikha|menu send|show menu|send menu|menu chahiye)\b/, 'Ye raha menu 👇', 'Here’s the menu 👇', 'menu'],
  [/\b(best seller|bestseller|famous|popular|sab se acha|sabse acha|kya acha hai|recommend|suggest|kya mangwaun|kya lun|kya loon|what should i)\b/, 'Hamare sab se zyada bikne wale 👇', 'Our best sellers 👇', 'reco'],
  [/\b(new item|naya item|naya kya|new kya|kuch naya|what s new|latest)\b/, '', '', 'specials'],
  [/\b(card|bank|alfalah|meezan|hbl|ubl|mcb|bop|bank of punjab|credit|debit|visa|mastercard)\b.{0,30}\b(discount|off|offer)\b|\b(discount|off|offer)\b.{0,30}\b(card|bank|alfalah|meezan|hbl|ubl|mcb|bop|credit|debit)\b/, 'Abhi koi bank ya card discount nahi hai 🙏 Lekin card ya JazzCash/Easypaisa se pay karein to tax sirf 8% lagta hai (cash pe 16%), to bill kam ho jata hai 👍', 'No bank or card discounts right now 🙏 But paying by card or JazzCash/Easypaisa means only 8% tax instead of 16% on cash, so your bill is lower 👍'],
  [/\b(deal|deals|discount|offer|sale|off hai|promotion|promo)\b/, '', '', 'specials'],
  [/\b(coupon|promo code|voucher|code)\b/, 'Abhi koi coupon code nahi chal raha 🙏 Lekin online payment pe tax kam lagta hai, to wahan bachat hoti hai 😊', 'There’s no coupon code running right now 🙏 But paying online means lower tax, so you save there 😊'],
  [/\b(student|student discount|university)\b/, 'Student discount abhi nahi hai 🙏 Lekin hamare deals check kar lein 👇', 'No student discount right now 🙏 But have a look at our deals 👇', 'specials'],
  [/\b(sasta|cheap|budget|kam paison|kam price|sab se sasta|lowest price)\b/, '', '', 'cheap'],
  [/\b(do log|2 log|2 logon|two people|couple|dono ke liye|hum do)\b/, '2 logon ke liye: 2 *Wehshi Burger* (meal bana lein +Rs {meal}) ya 1 burger + 1 *Crispy Wings* share karein 😊', 'For two: 2 *Wehshi Burgers* (make them meals for +Rs {meal}) or a burger + *Crispy Wings* to share 😊', ['reco', 'menu']],
  [/\b(family|4 log|5 log|char log|paanch log|4 logon|5 logon|group|dost|friends|sharing)\b/, 'Family ya dosto ke liye *Balti* best hai: 36 nuggs + 5 sauces, sharing ke liye 🎉 Saath mein 2 burgers aur drinks laga lein.', 'For a group, *Balti* is perfect: 36 nuggs + 5 sauces for sharing 🎉 Add a couple of burgers and drinks.', ['menu']],
  [/\b(bachon|bacchon|bachay|bache|kids|kid|children|child)\b/, 'Bachon ke liye *Nugg Meal* best hai (nuggs, fries aur drink) 😊 Sauce mild rakhein: *Garlic* ya *Greek*.', 'For kids, the *Nugg Meal* is great (nuggs, fries and a drink) 😊 Keep the sauce mild: *Garlic* or *Greek*.', ['menu']],
  [/\b(veg|vegetarian|vegan|sabzi|bina chicken|without chicken)\b/, 'Hamara menu chicken ka hai 🙏 Abhi koi vegetarian main item nahi hai.', 'Our menu is chicken-based 🙏 There’s no vegetarian main right now.'],
  [/\b(beef|mutton|gosht|fish|machli|prawn)\b/, 'Hamare paas sirf chicken items hain 🍗 Burger, wings, wraps aur nuggs.', 'We serve chicken only 🍗 Burgers, wings, wraps and nuggs.', ['menu']],
  [/\b(halal)\b/, 'Ye sawal bohat important hai 🙏 Main manager se confirm karwa deta hoon taake aap ko bilkul pakki maloomat mile.', 'That’s an important question 🙏 I’ll have the manager confirm so you get an exact answer.', 'offer'],
  [/\b(dessert|meetha|sweet dish|ice cream|cake|brownie|shake)\b/, 'Abhi menu pe koi meetha (dessert) nahi hai 🙏 Hamari speciality burgers, wings aur wraps hain. Thora meetha flavour chahiye to *Greek* sauce try karein 🍯', 'No desserts on the menu right now 🙏 We’re all about burgers, wings and wraps. For a sweet touch, try *Greek* sauce 🍯', ['menu']],
  [/\b(chai|tea|coffee|juice|lassi)\b/, 'Chai/coffee abhi nahi hai 🙏 Drinks mein Coke, Sprite (Rs 200) aur Water (Rs 60) hai.', 'No tea or coffee right now 🙏 Drinks: Coke, Sprite (Rs 200) and Water (Rs 60).'],
  [/\b(drink|drinks|cold drink|coke|pepsi|sprite|pani|water|soft drink)\b/, 'Drinks 🥤 Coke Rs 200 · Sprite Rs 200 · Water Rs 60. Meal mein drink shamil hota hai.', 'Drinks 🥤 Coke Rs 200 · Sprite Rs 200 · Water Rs 60. A meal includes a drink.', ['menu']],
  [/\b(fries|chips)\b/, 'Fries *meal* ke saath milti hain: kisi bhi burger ko meal banayein +Rs {meal} (fries + drink) 🍟 Large fries +Rs {up}.', 'Fries come with a *meal*: make any burger a meal for +Rs {meal} (fries + drink) 🍟 Large fries +Rs {up}.', ['menu']],
  [/\b(meal kya|meal mein|meal me|meal includes|what is meal|meal bana|combo kya)\b/, 'Meal = burger + fries + drink, sirf +Rs {meal} 🍟🥤 Fries ki seasoning: Walayti ya Desi (+Rs 10). Large fries +Rs {up}.', 'A meal = burger + fries + drink for +Rs {meal} 🍟🥤 Fries seasoning: Walayti or Desi (+Rs 10). Large fries +Rs {up}.'],
  [/\b(walayti|desi seasoning|desi masala|seasoning)\b/, 'Fries ki do seasonings: *Walayti* (classic) aur *Desi* (masala wali) 🍟 dono +Rs 10.', 'Two fries seasonings: *Walayti* (classic) and *Desi* (spiced) 🍟 both +Rs 10.'],
  [/\b(add on|addon|add-on|extra cheese|extra topping|toppings|cheese slice|pickles|jalapenos|corn)\b/, 'Add-ons 👇 Cheese, Jalapeños, Shrooms, Pickles, Sweet corn: Rs 70 each · Double patty Rs 600 · Sauce dip Rs 200.', 'Add-ons 👇 Cheese, Jalapeños, Shrooms, Pickles, Sweet corn: Rs 70 each · Double patty Rs 600 · Sauce dip Rs 200.'],
  [/\b(double patty|2 patty|extra patty|do patty)\b/, 'Double patty Rs 600 mein add ho jati hai 💪 Burger ke saath laga doon?', 'A double patty is Rs 600 extra 💪 Shall I add it to your burger?', ['menu']],
  [/\b(wrap size|smol|small wrap|large wrap|wrap kitna bara|wrap kitna bada)\b/, 'Wraps do sizes mein hain: *Smol* aur *Large* 🌯 Bhook zyada ho to Large lein.', 'Wraps come in *Smol* and *Large* 🌯 Go Large if you’re hungry.', ['menu']],
  [/\b(no bun|bina bun|without bun|pro max)\b/, '*No Bun* items mein bun ki jagah crispy fillets hote hain 💪 Wehshi Pro Max aur Fillet Pro Max, Rs 1,400, 2 sauces ke saath.', '*No Bun* items use crispy fillets instead of buns 💪 Wehshi Pro Max and Fillet Pro Max, Rs 1,400, with 2 sauces.', ['menu']],
  [/\b(wehshi aur fillet|fillet aur wehshi|difference|farq|fark)\b/, '*Wehshi* extra-crunchy fillet hai, *Fillet* classic crispy 🍔 Crunch pasand hai to Wehshi, dono Rs 890.', '*Wehshi* is the extra-crunchy fillet, *Fillet* is classic crispy 🍔 Love crunch? Go Wehshi. Both Rs 890.'],
  [/\b(wings kitne|kitne pieces|how many pieces|pieces|piece)\b/, 'Har wings plate mein *8 pieces* 🍗 Nuggs mein 6, aur Balti mein 36 nuggs.', 'Each wings plate has *8 pieces* 🍗 Nuggs come in 6, and Balti has 36.'],
  [/\b(allerg|gluten|egg|anda|dairy|doodh|nuts|peanut)\b/, 'Wings aur nuggs mein gluten aur egg hai, Tanji Wings mein dairy bhi 🙏 Kisi allergy ke liye manager se pakki confirmation le lein.', 'Wings and nuggs contain gluten and egg, Tanji Wings also dairy 🙏 For any allergy, please confirm with the manager.', ['staff']],
  [/\b(calorie|calories|diet|healthy|oil|tel)\b/, 'Is ki exact maloomat mere paas nahi 🙏 Main manager se confirm karwa sakta hoon.', 'I don’t have exact details on that 🙏 I can check with the manager.', ['staff']],
  [/\b(fresh|taza|tazah|frozen)\b/, 'Hamara khana order aane pe garam garam banta hai 🔥 Ingredients ki tafseel ke liye manager se baat karwa sakta hoon.', 'Everything is cooked hot when you order 🔥 For ingredient details I can connect you to the manager.'],

  // ---- delivery, pickup, timings, location ----
  [/\b(delivery (fee|charges?|price|cost|ki price|ka kitna|ke paise|ka kiraya|kitni|kitne|kitna|kia|kya)|charges kitne)\b(?!.*\b(der|dair|time|minute|jaldi)\b)/, 'Delivery fee {feeinfo} hai 🛵 Takreeban {eta_d} lagte hain.', 'Delivery is {feeinfo} 🛵 It takes about {eta_d}.'],
  [/\b(free delivery|delivery free)\b/, '{freeline}', '{freeline_en}'],
  [/\b(delivery time|kitni der|kitni dair|kitna time|how long|kab tak|kitne minute|kitni jaldi)\b/, 'Delivery takreeban *{eta_d}* mein 🛵 Takeaway *{eta_t}* mein tayyar.', 'Delivery takes about *{eta_d}* 🛵 Takeaway is ready in *{eta_t}*.'],
  [/\b(area|ilaqa|ilaka|deliver karte|delivery hoti|delivery deti|do you deliver|deliver to|deliver in)\b/, 'Hum {areas} mein deliver karte hain 🛵 Apna address bhej dein, main confirm kar deta hoon 📍', 'We deliver to {areas} 🛵 Send your address and I’ll confirm 📍'],
  [/\b(minimum order|kam se kam|minimum kitna)\b/, 'Koi minimum order nahi 😊 Delivery fee {feeinfo} hai.', 'No minimum order 😊 Delivery is {feeinfo}.'],
  [/\b(takeaway|take away|pickup|pick up|khud le|khud aa ke|collect)\b/, 'Takeaway bilkul ho sakta hai 🛍 Order tayyar hone mein *{eta_t}*. Checkout pe "Takeaway" select karein.', 'Takeaway is no problem 🛍 Ready in *{eta_t}*. Choose "Takeaway" at checkout.', ['checkout']],
  [/\b(dine in|dine-in|baith ke|bait ke|restaurant mein khana|sitting|seating)\b/, 'Maazrat 🙏 Is branch pe dine-in nahi hai, sirf *delivery* aur *takeaway* 🛵🥡 Order bata dein, main abhi laga deta hoon.', 'Sorry 🙏 there’s no dine-in at this branch, only *delivery* and *takeaway* 🛵🥡 Tell me your order and I’ll place it.'],
  [/\b(reservation|reserve|table book|booking|book table)\b/, 'Table booking ke liye manager se baat karwa deta hoon 🙏', 'For table bookings I’ll connect you to the manager 🙏', 'offer'],
  [/\b(timing|timings|open|khule|khula|band|close|closing|hours|kab tak khule|kab khulte|opening)\b/, 'Hum rozana *{hours}* khule hain 🕛', 'We’re open every day, *{hours}* 🕛'],
  [/\b(jumma|friday|sunday|itwar|weekend|eid)\b/, 'Hum rozana *{hours}* khule hain 🕛 Khaas dino (jaise Eid) ki timing manager se confirm kar lein.', 'We’re open every day, *{hours}* 🕛 For special days like Eid, please confirm with the manager.'],
  [/\b(late night|raat|sehri|2 baje|midnight|abhi khule)\b/, 'Ji, hum raat *2 baje* tak khule hain 🌙 Late night cravings ke liye perfect!', 'Yes, we’re open until *2 am* 🌙 Perfect for late-night cravings!'],
  [/\b(location|kahan ho|kahan hai|address kya|branch|kidhar|where are you|map|pin)\b/, 'Hum *{loc}* mein hain 📍 Branches ki tafseel ke liye manager se baat kar sakte hain.', 'We’re in *{loc}* 📍 For other branches, ask the manager.'],
  [/\b(parking|wifi|wi fi|washroom|ac|smoking)\b/, 'Is ki pakki maloomat manager de sakte hain 🙏 Main un se puchwa deta hoon.', 'The manager can confirm that for you 🙏 Shall I ask them?', ['staff']],
  [/\b(rider number|rider ka number|rider se baat|call rider)\b/, 'Rider ki updates isi chat mein aati rahengi 🛵 Zaroorat ho to manager se baat karwa deta hoon.', 'You’ll get rider updates right here 🛵 If needed, I can connect you to the manager.', ['staff']],
  [/\b(location share|pin share|live location|location bhej)\b/, 'Ji zaroor, location share kar dein ya ghar ka number aur area likh dein 📍', 'Sure, share your location or type your house number and area 📍'],

  // ---- payment and tax ----
  [/\b(tax kyun|tax kyon|why tax|8%|16%|8 percent|16 percent|kam tax|tax kam|online sasta|online cheaper|cash mehnga|mehnga kyun|zyada kyun|zyada kyon|ziada kyun|extra kyun|why more|why expensive|price different|farq kyun)\b/, 'Punjab mein card ya online payment pe tax *8%* hai, cash pe *16%* 🧾 Is liye online pay karne se paise bachte hain.', 'In Punjab, tax is *8%* on card or online payment and *16%* on cash 🧾 So paying online saves you money.'],
  [/\b(tax|gst|sales tax)\b/, 'Prices pe tax shamil hai 🧾 Online/card payment pe sirf *8%*, cash pe *16%*. Checkout pe dono amounts dikh jate hain.', 'Prices include tax 🧾 Only *8%* when paying online/card, *16%* in cash. Checkout shows both amounts.'],
  [/\b(kitna bachega|kitne bachenge|how much save|saving|bachat)\b/, 'Online payment pe takreeban 7% kam dena parta hai 💰 Checkout pe exact bachat dikh jati hai.', 'Paying online is about 7% cheaper 💰 Checkout shows your exact saving.'],
  [/\b(payment method|payment kaise|pay kaise|how to pay|kaise pay|payment options)\b/, 'Payment ke tareeqe 💳 JazzCash, Easypaisa, card ya cash on delivery. Online pay karne pe tax kam lagta hai!', 'You can pay by JazzCash, Easypaisa, card or cash on delivery 💳 Paying online means lower tax!'],
  [/\b(cash on delivery|cod|cash|naqad)\b/, 'Ji, cash on delivery bilkul ho sakta hai 💵 Bas online payment pe tax kam (8% vs 16%) hai.', 'Yes, cash on delivery is fine 💵 Just note online payment has lower tax (8% vs 16%).'],
  [/\b(jazzcash|jazz cash|easypaisa|easy paisa|account number|number pe bhejun|kis number)\b/, 'Order confirm hote hi JazzCash/Easypaisa number aur reference yahin bhej deta hoon 📲 Phir payment ka screenshot bhej dein.', 'Once you confirm the order, I’ll send the JazzCash/Easypaisa number and reference here 📲 Then send the payment screenshot.'],
  [/\b(card|debit card|credit card|visa|mastercard)\b/, 'Card se payment ho sakti hai 💳 Checkout pe "Card" chun lein. Card pe bhi tax sirf 8% hai.', 'You can pay by card 💳 Choose "Card" at checkout. Card payments also get the 8% tax.'],
  [/\b(bank transfer|raast|ibft|bank account)\b/, 'JazzCash, Easypaisa ya card chal jata hai 💳 Bank transfer ke liye manager se confirm kar lein.', 'JazzCash, Easypaisa or card all work 💳 For bank transfer, please confirm with the manager.', ['staff']],
  [/\b(screenshot kaise|screenshot kahan|proof kaise|kaise bhejun|kaise bhejoon)\b/, 'Neeche 📎 dabayein aur payment ka screenshot select kar lein 📸 Kitchen confirm karte hi order shuru ho jayega.', 'Tap 📎 below and pick the payment screenshot 📸 The kitchen starts as soon as it’s confirmed.'],
  [/\b(payment confirm|payment mili|payment mil gayi|paisay mil gaye|confirm hui)\b/, 'Kitchen screenshot check kar ke confirm karti hai ✅ Confirm hote hi yahin message aa jayega.', 'The kitchen checks the screenshot and confirms ✅ You’ll get a message here as soon as it’s done.', 'status'],
  [/\b(receipt|bill|invoice|rasid)\b/, 'Order ki puri tafseel isi chat mein hai 🧾 Printed bill rider ke saath aata hai; kuch aur chahiye to manager se baat karwa deta hoon.', 'Your full order summary is in this chat 🧾 If you need anything else, I can connect you to the manager.'],
  [/\b(split|aadha aadha|half payment)\b/, 'Payment split karne ke liye manager se baat karwa deta hoon 🙏', 'For a split payment I’ll connect you to the manager 🙏', 'offer'],

  // ---- about us, people, misc ----
  [/\b(are you a bot|are you ai|bot ho|robot|insaan ho|real person|ai ho|computer ho)\b/, 'Main {brand} ka WhatsApp assistant hoon 🤖 Order lene aur sawalon ke liye. Jab chahein, manager se baat karwa sakta hoon 🙋', 'I’m {brand}’s WhatsApp assistant 🤖 here to take orders and answer questions. I can connect you to the manager any time 🙋', ['staff']],
  [/\b(job|jobs|naukri|hiring|vacancy|kaam chahiye|cv)\b/, 'Shukriya dilchaspi ka 🙏 Jobs ke liye manager se baat karwa deta hoon.', 'Thanks for your interest 🙏 I’ll connect you to the manager about jobs.', ['staff']],
  [/\b(franchise|partnership|business deal|collab|collaboration|sponsor)\b/, 'Business ke liye manager se seedhi baat karwa deta hoon 🤝', 'For business enquiries I’ll connect you to the manager 🤝', ['staff']],
  [/\b(birthday|anniversary|celebration|surprise)\b/, 'Wah, mubarak ho! 🎉 Khaas arrangement ke liye manager se baat karwa deta hoon. Party ke liye *Balti* bhi zabardast hai!', 'Congratulations! 🎉 For a special arrangement I’ll connect you to the manager. *Balti* is great for parties too!', ['staff', 'menu']],
  [/\b(contact|phone number|call|number do|landline|helpline)\b/, 'Isi WhatsApp pe hum 24/7 jawab dete hain 📱 Manager se baat karni ho to bata dein.', 'You can reach us right here on WhatsApp 📱 Want to talk to the manager?', ['staff']],
  [/\b(instagram|facebook|insta|social media|website|tiktok)\b/, 'Hamari social media ki tafseel manager de denge 😊 Order yahin WhatsApp pe ho jata hai!', 'The manager can share our social pages 😊 You can order right here on WhatsApp!', ['menu']],
  [/\b(suggestion|mashwara|feedback|review|rai)\b/, 'Zaroor batayein! 😊 Aap ki rai seedhi team tak jati hai.', 'Please do! 😊 Your feedback goes straight to the team.'],
  [/\b(abhi order ho sakta|abhi order|order le rahe|open ho abhi|are you open now|taking orders)\b/, 'Ji bilkul, abhi order ho sakta hai 😊 Hum {hours} khule hain. Bataiye kya laaun?', 'Yes, we’re taking orders now 😊 We’re open {hours}. What can I get you?', ['menu']],
  [/\b(price list|rate list|rates|prices|qeemat|keemat|kitne ka hai menu)\b/, 'Saari qeematein menu list mein hain 👇', 'All prices are in the menu list 👇', 'menu'],
  [/\b(iftar|ramzan|ramadan|sehri deal)\b/, 'Hum raat 2 baje tak khule hain 🌙 Ramzan ki khaas deals ke liye manager se confirm kar lein.', 'We’re open until 2 am 🌙 For Ramadan deals, please check with the manager.', ['staff', 'menu']],
  [/\b(gift|gift card|voucher dena|kisi aur ke liye order|send to friend)\b/, 'Kisi aur ke liye order bilkul ho sakta hai 🎁 Checkout pe un ka address likh dein. Gift card ke liye manager se baat karwa deta hoon.', 'You can order for someone else 🎁 Just add their address at checkout. For gift cards, I’ll connect you to the manager.', ['menu']],
  [/^(sorry|maaf|maaf karna|my bad|oops)$/, 'Arey koi baat nahi 😊 Bataiye kya laaun?', 'No worries at all 😊 What can I get you?', ['menu']],
  [/^(wait|ruko|ek minute|1 minute|one sec|hold on|thehro)$/, 'Ji, aaram se 😊 Main yahin hoon.', 'Sure, take your time 😊 I’m right here.'],
  [/\b(spicy burger|teekha burger|hot burger)\b/, 'Teekha burger chahiye? *Wehshi Burger* lein *Atomic + Chipotle* ke saath 🔥 aur Jalapeños add-on (Rs 70). Pakka pasand aayega!', 'Want a spicy burger? Get the *Wehshi Burger* with *Atomic + Chipotle* 🔥 plus Jalapeños (Rs 70). You’ll love it!', ['menu']],
  [/\b(light|halka khana|kam bhook|thori bhook|snack)\b/, 'Halki bhook ke liye *Nuggs* (6 pieces) ya *Smol* wrap perfect hai 😊', 'For a light bite, *Nuggs* (6 pieces) or a *Smol* wrap is perfect 😊', ['menu']],
  [/\b(thank|thanks|shukriya|shukria|jazakallah|jazak allah|thx|ty)\b/, 'Aap ka bohat shukriya! 😊 Aur kuch chahiye to bata dijiye ga.', 'Thank you so much! 😊 Just message if you need anything else.'],
  [/\b(bye|allah hafiz|khuda hafiz|good night|goodbye|see you)\b/, 'Allah Hafiz! 👋 Phir milenge, {brand} hamesha haazir hai.', 'Goodbye! 👋 See you soon at {brand}.'],
  [/^(ok|okay|k|acha|achha|theek|thik|theek hai|thik hai|hmm|g|ji|jee|alright|fine)$/, 'Ji! 😊 Aur kuch laaun?', 'Great! 😊 Anything else I can get you?', ['menu', 'checkout']],
  [/\b(bhook|bhuk|hungry|kuch khilao|kuch khana)\b/, 'Bhook lagi hai? 😋 Hamara *Wehshi Burger* try karein, sab se zyada bikta hai! Ya menu dekh lein 👇', 'Hungry? 😋 Try our *Wehshi Burger*, it’s the best seller! Or have a look at the menu 👇', ['reco', 'menu']],
];

// Fill {tokens} from live settings.
function faqFill(s) {
  const st = S.settings;
  return s.replace(/\{(\w+)\}/g, (m, k) => ({
    fee: rs(st.fee), free: rs(st.freeAbove), feeinfo: rs(st.fee) + (st.freeAbove > 0 ? ' (' + rs(st.freeAbove) + '+ free)' : ''), freeline: st.freeAbove > 0 ? rs(st.freeAbove) + ' se upar ke har order pe delivery *free* 🛵' : 'Abhi free delivery ka offer nahi hai 🙏 Delivery fee ' + rs(st.fee) + ' hai.', freeline_en: st.freeAbove > 0 ? 'Delivery is *free* on every order above ' + rs(st.freeAbove) + ' 🛵' : 'There’s no free delivery offer right now 🙏 Delivery is ' + rs(st.fee) + '.', hours: INFO.hours.replace(/\s*daily$/i, ''), loc: INFO.loc, brand: st.brand,
    areas: areasOf(), eta_d: ETA.delivery, eta_t: ETA.takeaway, meal: MEAL_P, up: UP_P, dip: 200,
  })[k] ?? m);
}

// Returns true if the backup brain answered from the question bank.
function faqAnswer(p, t) {
  const c = convo(p), send = (list) => list.forEach((m) => botSay(p, m));
  const hit = FAQ.find(([re]) => re.test(t));
  if (!hit) return false;
  const [, ur, en, act] = hit;
  const text = ur ? faqFill(L(c, ur, en)) : '';
  const btns = Array.isArray(act) ? act.map((k) => FAQ_BTN[k]).filter(Boolean) : undefined;
  if (act === 'menu') { send(menuMsgs(p)); return true; }
  if (act === 'reco') { onButtonSilent(p, { id: 'reco' }); return true; }
  if (act === 'reorder') { if (S.lastOrderOf[p]) { onButtonSilent(p, { id: 'reorder' }); return true; } send([{ type: 'text', text: L(c, 'Pichla order nahi mila 🙏 Menu se select kar lein 👇', 'I couldn’t find a previous order 🙏 Pick from the menu 👇'), buttons: [FAQ_BTN.menu] }]); return true; }
  if (act === 'offer') { c.offerHO = 'Customer: ' + t.slice(0, 80); commit(); send([{ type: 'text', text: text + '\n' + L(c, 'Kya main aap ko manager se connect kar doon?', 'Shall I connect you to the manager?'), buttons: staffBtns(c) }]); return true; }
  if (act === 'cart') { send([{ type: 'text', text }, ...(c.cart.length ? [cartCard(c)] : [])]); return true; }
  if (act === 'specials') {
    const sl = specialsLine(c);
    c.spShown = true; commit();
    send([{ type: 'text', text: sl ? L(c, 'Aaj ke khaas 👇\n', 'Today’s specials 👇\n') + sl : L(c, 'Abhi koi deal nahi chal rahi 🙏 Lekin online payment pe tax kam lagta hai (8% vs 16%), wahan bachat hai 😊', 'No deals running right now 🙏 But paying online means lower tax (8% vs 16%), so you save there 😊'), buttons: [FAQ_BTN.menu] }]);
    return true;
  }
  if (act === 'cheap') {
    const list = menuItems().filter((i) => avail(i) && i.cat !== 'drinks').sort((a, b) => base(a, 'smol') - base(b, 'smol')).slice(0, 3);
    send([{ type: 'text', text: L(c, 'Budget mein best 👇\n', 'Best on a budget 👇\n') + list.map((i) => `• *${i.name}* – ${rs(base(i, 'smol'))}`).join('\n'), buttons: list.map((i) => ({ id: 'item:' + i.id, t: '➕ ' + i.name.slice(0, 18) })) }]);
    return true;
  }
  if (act === 'status') {
    const o = S.orders.filter((x) => x.phone === p).pop();
    if (!o) { send([{ type: 'text', text: (text ? text + '\n' : '') + L(c, 'Aap ka koi active order nahi mila 🙏 Naya order karna hai?', 'I can’t find an active order 🙏 Want to place one?'), buttons: [FAQ_BTN.menu] }]); return true; }
    const st = { new: L(c, 'kitchen ko mil gaya hai', 'has reached the kitchen'), preparing: L(c, 'ban raha hai 👨‍🍳', 'is being prepared 👨‍🍳'), ready: L(c, 'tayyar hai, pack ho raha hai 📦', 'is ready and being packed 📦'), out: L(c, 'rider ke paas hai, raste mein 🛵', 'is with the rider, on the way 🛵'), done: L(c, 'deliver ho chuka hai ✅', 'has been delivered ✅'), cancelled: L(c, 'cancel ho chuka hai', 'was cancelled') }[o.status] || o.status;
    const pay = o.pay === 'wallet' && !o.paid ? (o.proof ? L(c, '\nPayment screenshot check ho raha hai.', '\nYour payment screenshot is being checked.') : L(c, '\nBas payment ka screenshot bhej dein 📎', '\nJust send the payment screenshot 📎')) : '';
    send([{ type: 'text', text: (text ? text + '\n' : '') + L(c, `Order *#${o.id}* ${st}.`, `Order *#${o.id}* ${st}.`) + pay + (['new', 'preparing', 'ready', 'out'].includes(o.status) ? L(c, `\nAndazan waqt: *${ETA[o.type]}* order se.`, `\nUsual time: *${ETA[o.type]}* from ordering.`) : '') }]);
    return true;
  }
  send([{ type: 'text', text, buttons: btns && btns.length ? btns : undefined }]);
  return true;
}
