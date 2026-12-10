# Orda — AI waiter on WhatsApp (concept demo)

Orda answers a cafe's WhatsApp like a good waiter: it shows the menu, takes
custom orders (sauces, add-ons, meals), checks out, and keeps the customer updated.

This repo is a **sales demo**, set up with the Johnny & Jugnu menu as an example. It is an
unofficial concept demo: not affiliated with Johnny & Jugnu, and no real orders or payments happen.

## What's inside

- **WhatsApp screen** – customer chat with the AI waiter, menu picture, sauce/add-on picker, checkout.
- **Kitchen screen** – live order board with sound: Accept → Ready → Rider left → Delivered.
- **Owner dashboard** – sales today/month/year, best sellers, busiest hours, all orders,
  chats with "take over", customers, menu editor (prices, sold out), settings.

All three run in one page (`index.html`, with the code in `js/`). On a laptop, the phone sits on the left and
Kitchen/Owner on the right. On a phone, use the bottom tabs.

## Deploy on Vercel

1. Push this folder to GitHub.
2. On vercel.com: **Add New → Project → Import** this repo. No build settings needed.
3. Before deploying, open **Environment Variables** and add:
   - `GROQ_API_KEY` = your key from console.groq.com
   - `GROQ_MODEL` (optional) = `openai/gpt-oss-120b` (default) or `openai/gpt-oss-20b`
4. Click **Deploy**. Changing variables later needs a **Redeploy**.

The key stays on the server (`api/chat.js`); the page never sees it.

## How the bot's brain works

1. **Groq on the server** (when `GROQ_API_KEY` is set) – default on Vercel.
2. **Groq key typed in Settings** – fallback, stored only in that browser.
3. **Offline brain** – built-in rules, so the demo never freezes if the AI is slow,
   rate-limited (free plan ≈ 8,000 tokens/minute) or offline.

## Demo tips

- Tap the hint chips above the keyboard, or type freely in Roman Urdu or English.
- "Chatting as" switches between a returning customer (Ali) and a new one (Sara).
- Owner → Menu: rename items and change prices to show a prospect *their own* menu.
- Owner → Settings → Reset demo clears live orders and chats before each meeting.
- Reports include about 5 months of made-up sample history so charts aren't empty.

## What the waiter does (v2)

- Talks like a real waiter: warm, short replies in the customer's language, asks "Aur kuch, sir?" after each item, suggests one upsell (meal, drink or dip).
- Promotes **new items** and **deals** once per chat. Set them in Owner → Menu (tick *New*, or type a % off). Demo examples: Tanji Wings is new, Balti is 10% off.
- **Online payment:** after the order, the customer sends a payment screenshot with 📎. It appears on the kitchen ticket. The kitchen taps **✓ Payment received, start** (order moves to Preparing and the customer gets a message) or **Not received** (the customer is asked to resend).
- **Feedback:** after delivery the bot asks for a star rating and a comment. Both show in Owner → Overview.

## How Groq usage is kept low

The AI is only called when the customer asks something or orders in free text. These are handled with fixed messages and use no AI at all:
order type, address, table number, payment method, "yes, confirm", "I've paid", payment screenshots, feedback comments, "menu", "thanks", every button tap, and every kitchen status update (accepted, payment received, ready, rider left, delivered).
Each AI call sends only the last 10 messages, and replies are capped at 600 tokens.
