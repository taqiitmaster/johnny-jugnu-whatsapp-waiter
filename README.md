# Orda by Inphint — AI waiter on WhatsApp (concept demo)

Orda answers a cafe's WhatsApp like a good waiter: it shows the menu, takes
custom orders (sauces, add-ons, meals), checks out, and keeps the customer updated.

This repo is a **sales demo**, set up with the Johnny & Jugnu menu as an example. It is an
unofficial concept demo: not affiliated with Johnny & Jugnu, and no real orders or payments happen.

## Screens

| Address | Screen | Password |
|---|---|---|
| `/` | Start page with links to all screens | none |
| `/chat` | Customer WhatsApp (chat with the AI waiter) | none |
| `/kitchen` | Kitchen screen (live orders, payment check) | `KITCHEN_PASSWORD` |
| `/manager` | Manager: live chats (take over, reply, hand back) and customer feedback, with sound alerts | `MANAGER_PASSWORD` |
| `/owner` | Owner panel: sales for today/week/month/year, orders by day, menu (add, edit, delete, deals) | `OWNER_PASSWORD` |

Open each screen in its own tab or window on the same computer: they update each other live.
Live orders and chats are saved in that browser, so screens on different devices do not share orders yet.

## Deploy on Vercel

1. On vercel.com: **Add New → Project → Import** this repo. No build settings needed.
2. Open **Environment Variables** and add:
   - `GEMINI_API_KEY` = your key from aistudio.google.com (the AI waiter)
   - `GROQ_API_KEY` (optional) = backup, used only when Gemini is busy
   - `KITCHEN_PASSWORD` = password for the Kitchen screen
   - `MANAGER_PASSWORD` = password for the Manager screen
   - `OWNER_PASSWORD` = password for the Owner panel
   - `GROQ_MODEL` (optional) = `openai/gpt-oss-120b` (default) or `openai/gpt-oss-20b`
3. Click **Deploy**. After changing a variable later, open **Deployments → ⋯ → Redeploy**.

If you skip the passwords, the defaults are `kitchen123`, `manager123` and `owner123`; change them before showing anyone.
The AI keys and passwords stay on the server (`api/chat.js`, `api/login.js`); the pages never see them.

## How the bot's brain works

1. **Gemini on the server** (`GEMINI_API_KEY`). The server picks the newest Flash model your key can use and moves to the next one if it is busy; Groq is the backup if `GROQ_API_KEY` is set.
   Groq works the same way: if one model hits its free per-minute limit, the server tries the next one (`openai/gpt-oss-20b`, `llama-3.3-70b-versatile`, Llama 4 Scout, Kimi K2, Qwen3: whichever your key can use).
2. If every model is busy, the customer is asked to message again in a minute. There is no rule-based backup brain: every reply comes from the AI.

## Demo tips

- Tap the hint chips above the keyboard, or type freely in Roman Urdu or English.
- "Chatting as" switches between a returning customer (Ali) and a new one (Sara).
- Owner → Menu: rename items and change prices; the WhatsApp menu updates straight away.
- Before each meeting, open `/owner?reset` and sign in to clear live orders and chats.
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

## Rules built in

- Burgers, wraps and No Bun items need exactly 2 sauces before checkout.
- Each customer gets up to 20 AI replies a day; after that the chat goes to the manager automatically. Handing the chat back to the AI resets the count.
- Chats are cleared every Monday at 12 am so stored data stays small. Orders (for the owner's reports) are kept; feedback is kept for 90 days.
- Menu items the owner deletes disappear from WhatsApp straight away; past orders still show them.

## When the AI is unavailable

1. Gemini answers first (2 models tried, 9 seconds each at most).
2. If Gemini fails, Groq answers (add `GROQ_API_KEY` in Vercel).
3. If both fail, the backup brain answers: about 105 common questions in Roman Urdu and English (sauces and spice, combos, delivery, timings, tax, payment, complaints, order status and more), in `js/faq.js`. Its answers use the live settings, so prices and fees stay correct.

## Real WhatsApp (demo)

Orda can answer a real WhatsApp number (Meta's free test number is enough for demos).

1. Vercel → your project → **Storage** → add **Upstash for Redis** (free) and connect it to the project.
2. Vercel → Settings → Environment Variables:
   - `WA_TOKEN` – permanent access token (Meta Business Settings → System users)
   - `WA_PHONE_ID` – "Phone number ID" from Meta → WhatsApp → API Setup
   - `WA_VERIFY_TOKEN` – any secret word you choose
   - `WA_APP_SECRET` – optional, Meta app → Settings → Basic → App secret
3. Meta → WhatsApp → Configuration → Webhook: Callback URL `https://<your-site>/api/wa`, Verify token = your `WA_VERIFY_TOKEN`, then subscribe to **messages**.
4. That's it: the waiter answers WhatsApp 24/7. No screen needs to be open.

How it works: `api/wa.js` receives each message and runs the waiter on the server (`api/_state.js`, which runs the same code as the screens through `api/_engine.js`, plus `js/wa.js` for WhatsApp lists and buttons). Everything (chats, orders, menu, settings) is kept in one shared state in the database; the screens read and change it through `api/state.js`, so the Kitchen, Manager and Owner screens can be on different devices. Replies (the waiter's, the kitchen's updates, the manager's own) only go to people who messaged in the last 24 hours.
