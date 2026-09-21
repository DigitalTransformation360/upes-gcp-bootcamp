// Extra data for the Professional ML Engineer track. Reads the core dataset made by generate.js
// and adds: customer reviews (English + Hinglish), a fictional help centre for the support-bot lab,
// and menu-card images (two in Hindi) for the Vision OCR + Translate lab.
// It never rewrites the core files, so every number already quoted from DATA-FACTS.json stays true.
// Run after generate.js:  node data-gen/generate-ml.js
const fs = require('fs');
const path = require('path');

const DATA = path.join(__dirname, '..', 'labs', 'data');
const SEED = 20261002;

function mulberry32(a) {
  return function rnd() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(SEED);
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const pad = (n, w = 2) => String(n).padStart(w, '0');

function readCsv(file) {
  const [head, ...lines] = fs.readFileSync(path.join(DATA, file), 'utf8').trim().split('\n');
  const cols = head.split(',');
  return lines.map((line) => {
    const out = []; let cur = ''; let q = false;
    for (const ch of line) {
      if (ch === '"') q = !q;
      else if (ch === ',' && !q) { out.push(cur); cur = ''; }
      else cur += ch;
    }
    out.push(cur);
    return Object.fromEntries(cols.map((c, i) => [c, out[i]]));
  });
}
function writeCsv(file, header, rows) {
  const esc = (v) => { const s = v === null || v === undefined ? '' : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  fs.writeFileSync(path.join(DATA, file), `${header.join(',')}\n${rows.map((r) => r.map(esc).join(',')).join('\n')}\n`);
}

const restaurants = Object.fromEntries(readCsv('restaurants.csv').map((r) => [r.restaurant_id, r]));
const menu = readCsv('menu_items.csv');
const orders = [];
for (const f of fs.readdirSync(path.join(DATA, 'orders')).sort()) orders.push(...readCsv(path.join('orders', f)));

// ------------------------------------------------------------------ reviews
const DISH = {
  'Momos & Tibetan': ['momos', 'thukpa', 'tandoori momos'], 'North Indian': ['dal makhani', 'paneer', 'butter chicken', 'parathas'],
  Chinese: ['noodles', 'chilli paneer', 'manchurian'], 'Pizza & Italian': ['pizza', 'pasta', 'garlic bread'], Biryani: ['biryani', 'kebabs'],
  'Cafe & Bakery': ['cold coffee', 'chai', 'sandwich'], 'South Indian': ['dosa', 'idli', 'filter coffee'], 'Street Food': ['chole bhature', 'pav bhaji', 'rolls'],
  'Healthy Bowls': ['quinoa bowl', 'salad'], Desserts: ['brownie', 'kulfi', 'gulab jamun'],
};
const EN = {
  5: ['The {dish} was amazing, still hot when it arrived. Ordering again!', 'Super quick delivery and the {dish} tasted fresh. 10/10.', 'Best {dish} in Doon, no debate.', 'Rider was polite and early. {dish} was perfect.'],
  4: ['Good {dish}, packing could be better.', 'Tasty {dish}, a little less spice next time please.', 'Decent portion of {dish} for the price.'],
  3: ['{dish} was okay, nothing special.', 'Average. The {dish} was a bit cold.', 'Fine, but took longer than the app said.'],
  2: ['{dish} arrived cold and soggy.', 'Delivery was late and the {dish} was lukewarm.', 'Missing chutney, {dish} was dry.'],
  1: ['Waited forever, {dish} was cold. Very disappointed.', 'Wrong order and nobody picked up the phone.', 'Late by 40 minutes during the match. Never again.'],
};
const HI = {
  5: ['{dish} ekdum mast tha, garam garam aaya!', 'Bhai kya {dish} tha, full paisa vasool.', 'Delivery fast thi aur {dish} zabardast.'],
  4: ['{dish} accha tha, bas thoda kam teekha chahiye.', 'Taste badhiya, packing thodi weak thi.'],
  3: ['{dish} theek-thaak tha, kuch khaas nahi.', 'Thik hai, par time zyada laga.'],
  2: ['{dish} thanda aaya yaar.', 'Late aaya aur {dish} bhi thanda tha.'],
  1: ['Match ke time pe 40 minute late, {dish} bilkul thanda. Bekaar.', 'Galat order aaya, support ne phone nahi uthaya.'],
};
const LATE_EN = ['Took way longer than promised.', 'Came late during the match.', 'Rider got lost near the clock tower.'];
const LATE_HI = ['Bahut late aaya.', 'Match ke beech mein late ho gaya.'];

const rated = orders.filter((o) => o.rating !== '');
const reviews = [];
for (let i = 0; i < rated.length && reviews.length < 4000; i += 1) {
  if (rnd() > 0.086) continue;                     // ~8.6% of rated orders leave a text review
  const o = rated[i];
  const r = restaurants[o.restaurant_id];
  const rating = Number(o.rating);
  const hinglish = rnd() < 0.35;
  const dish = pick(DISH[r.cuisine] || ['food']);
  let text = pick((hinglish ? HI : EN)[rating]).replace('{dish}', dish);
  text = text.charAt(0).toUpperCase() + text.slice(1);
  if (o.is_late === 'true' && rating <= 3 && rnd() < 0.6) text += ` ${pick(hinglish ? LATE_HI : LATE_EN)}`;
  const ts = o.order_ts.replace(/(\d{2}):(\d{2}):(\d{2})/, (m, h, mi, s) => `${pad(Math.min(23, Number(h) + 1))}:${mi}:${s}`);
  reviews.push([`V${pad(reviews.length + 1, 5)}`, o.order_id, o.customer_id, o.restaurant_id, rating, text, hinglish ? 'hinglish' : 'en', ts]);
}
writeCsv('reviews.csv', ['review_id', 'order_id', 'customer_id', 'restaurant_id', 'rating', 'review_text', 'language', 'created_ts'], reviews);

// ------------------------------------------------------------------ help centre (fictional policies)
const HELP = {
  'late-delivery.md': `# My order is late\n\nEvery order shows a promised delivery time before you pay. If your order arrives **more than 10 minutes after the promised time**, BhookLagi adds credits equal to the delivery fee (₹29) to your wallet automatically, within 2 hours of delivery. You do not need to ask.\n\nOn DPL match nights we add a few minutes to the promised time up front, because riders are busier. We would rather promise honestly than apologise later.\n\nIf an order is more than 45 minutes late, you can cancel it from the order screen for a full refund, even if the restaurant has started cooking.`,
  'refunds.md': `# Refunds\n\n- **UPI and cards:** refunds go back to the original payment method in 3–5 working days.\n- **BhookLagi wallet:** refunds are instant.\n- **Cash on delivery:** refunds are added to your BhookLagi wallet.\n\nWe refund in full for missing items, wrong orders, and orders cancelled by us. For food quality issues, share a photo within 2 hours of delivery from the order screen.`,
  'cancellations.md': `# Cancelling an order\n\nYou can cancel free of charge **within 60 seconds** of placing an order. After the restaurant accepts, cancelling may cost up to 50% of the food value, because the kitchen has started cooking. Orders more than 45 minutes late can always be cancelled for a full refund.`,
  'promo-codes.md': `# Promo codes\n\n| Code | What you get | Rules |\n|---|---|---|\n| DOON50 | ₹50 off | Orders above ₹299, once per day |\n| MATCHDAY | 15% off, up to ₹100 | Only on DPL match days, 7 PM to midnight |\n| FIRST100 | ₹100 off | First order only |\n| BIDHOLI20 | 20% off, up to ₹80 | Deliveries to Bidholi only |\n\nOne code per order. Codes cannot be used with cash on delivery above ₹1,000.`,
  'payment-methods.md': `# Payment methods\n\nWe accept UPI, debit and credit cards, the BhookLagi wallet, and cash on delivery. Cash on delivery is available for orders up to ₹1,000. **BhookLagi will never ask for your UPI PIN, card PIN or OTP** — not on call, not on chat. If someone asks, it is a scam; report it from the help screen.`,
  'match-nights.md': `# DPL match nights\n\nOn DPL match nights orders can rise to several times a normal evening. What we do:\n\n- Add a few minutes to promised delivery times, so the promise is realistic.\n- Bring extra riders to Bidholi, Rajpur Road and Clement Town.\n- **No surge pricing.** The delivery fee stays ₹29.\n\nTip: order before the innings break — that is when kitchens are busiest.`,
  'veg-and-allergens.md': `# Vegetarian food and allergens\n\nRestaurants marked **Pure Veg** cook no meat or egg at all. Other restaurants mark each dish as veg or non-veg. For allergies (nuts, gluten, dairy), add a note to your order and call the restaurant from the order screen — we pass notes on, but the kitchen is responsible for preparing your food safely.`,
  'missing-or-wrong-items.md': `# Missing or wrong items\n\nReport it from the order screen within 2 hours of delivery. Add a photo if you can. We refund the item value in full to your original payment method or wallet — your choice.`,
  'account-and-privacy.md': `# Your account and your data\n\nYou can download or delete your data from Settings → Privacy. We delete order history 30 days after you delete your account, except invoices we must keep by law. We never share your phone number with restaurants; calls to your rider go through a masked number.`,
  'riders.md': `# About our riders\n\nRiders are never penalised for delays caused by traffic, rain or match-night crowds. You can tip your rider in the app after delivery — 100% of the tip goes to the rider. Rate your rider to help us recognise the best ones.`,
  'delivery-areas.md': `# Where we deliver\n\nBhookLagi delivers across Dehradun: Rajpur Road, Clock Tower, Bidholi, Prem Nagar, Clement Town, Sahastradhara Road, Ballupur, Jakhan, Race Course, ISBT, Patel Nagar and Dalanwala. Delivery hours are 7 AM to 1 AM.`,
  'contact-support.md': `# Contacting support\n\nIn-app chat is open 7 AM to 1 AM, every day. Most chats are answered within 3 minutes; on match nights it can take longer. For anything about a live order, use the "Help with this order" button — it shows the agent your order details so you don't have to repeat them.`,
};
const HELP_DIR = path.join(DATA, 'helpcenter');
fs.mkdirSync(HELP_DIR, { recursive: true });
fs.writeFileSync(path.join(HELP_DIR, 'README.md'), '# BhookLagi help centre (fictional)\n\nBhookLagi and these policies are made up for the UPES Google Cloud bootcamp. They are the knowledge base for the support-bot lab.\n');
for (const [f, body] of Object.entries(HELP)) fs.writeFileSync(path.join(HELP_DIR, f), `${body}\n`);

// ------------------------------------------------------------------ menu cards (SVG -> PNG)
const HINDI = {
  'Dal Makhani': 'दाल मखनी', 'Shahi Paneer': 'शाही पनीर', 'Butter Chicken': 'बटर चिकन', 'Aloo Paratha': 'आलू पराठा',
  'Tandoori Roti': 'तंदूरी रोटी', 'Rajma Chawal': 'राजमा चावल', 'Kadhai Paneer': 'कड़ाही पनीर', 'Chicken Curry': 'चिकन करी',
  'Aloo Tikki': 'आलू टिक्की', 'Golgappa (8)': 'गोलगप्पे (8)', 'Veg Roll': 'वेज रोल', 'Egg Roll': 'एग रोल',
  'Chole Bhature': 'छोले भटूरे', 'Pav Bhaji': 'पाव भाजी', 'Masala Chai': 'मसाला चाय', 'Cold Coffee': 'कोल्ड कॉफ़ी', 'Bun Maska': 'बन मस्का',
};
// Menu cards are rendered by headless Edge (Chromium + HarfBuzz). An SVG rasteriser mangles
// Devanagari vowel signs, which would make the OCR lab read garbage.
const { execFileSync } = require('child_process');
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function menuHtml(rest, items, hindi) {
  const font = hindi ? "'Nirmala UI', sans-serif" : "'Poppins', sans-serif";
  const rows = items.map((it) => {
    const name = hindi ? (HINDI[it.item_name] || it.item_name) : it.item_name;
    return `<div class="row"><span class="n">${esc(name)}</span><span class="dots"></span><span class="p">₹${it.price}</span></div>`;
  }).join('');
  const sub = hindi ? `मेन्यू · ${rest.area}` : `${rest.cuisine} · ${rest.area}`;
  const foot = hindi ? 'BhookLagi पर ऑर्डर करें · काल्पनिक रेस्टोरेंट' : 'Order on BhookLagi · fictional restaurant';
  return `<!DOCTYPE html><html lang="${hindi ? 'hi' : 'en'}"><head><meta charset="utf-8"><style>
  html,body{margin:0;width:900px;height:1200px;background:#f6efe3;overflow:hidden}
  .card{position:absolute;inset:40px;border:4px solid #1b1b1f;border-radius:28px;padding:70px 50px 0}
  h1{font:700 50px 'Poppins',sans-serif;color:#1b1b1f;text-align:center;margin:0}
  .sub{font:400 30px ${font};color:#6b6b75;text-align:center;margin:14px 0 22px}
  .bar{width:300px;height:5px;background:#b3261e;margin:0 auto 34px}
  .row{display:flex;align-items:baseline;gap:14px;margin:0 0 30px;font:400 38px ${font};color:#1b1b1f}
  .dots{flex:1;border-bottom:3px dotted #cbbfa9;transform:translateY(-8px)}
  .p{font:700 38px 'Poppins',sans-serif;color:#b3261e}
  .foot{position:absolute;left:0;right:0;bottom:44px;text-align:center;font:400 26px ${font};color:#6b6b75}
  </style></head><body><div class="card"><h1>${esc(rest.name)}</h1><div class="sub">${esc(sub)}</div><div class="bar"></div>${rows}<div class="foot">${esc(foot)}</div></div></body></html>`;
}
const CARD_DIR = path.join(DATA, 'menu-cards');
const CARD_SRC = path.join(CARD_DIR, 'src');
fs.mkdirSync(CARD_SRC, { recursive: true });
const byCuisine = (c) => Object.values(restaurants).filter((r) => r.cuisine === c);
const cardPlan = [
  ['Momos & Tibetan', false], ['Pizza & Italian', false], ['South Indian', false], ['Cafe & Bakery', false],
  ['North Indian', true], ['Street Food', true],
];
const cards = [];
cardPlan.forEach(([cuisine, hindi], i) => {
  const rest = byCuisine(cuisine)[i % byCuisine(cuisine).length];
  const items = menu.filter((m) => m.restaurant_id === rest.restaurant_id).slice(0, 9);
  const base = `menu-${pad(i + 1)}-${hindi ? 'hi' : 'en'}-${rest.restaurant_id}`;
  const file = `${base}.png`;
  const htmlPath = path.join(CARD_SRC, `${base}.html`);
  fs.writeFileSync(htmlPath, menuHtml(rest, items, hindi));
  execFileSync(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--hide-scrollbars', '--force-device-scale-factor=1',
    '--window-size=900,1200', `--screenshot=${path.join(CARD_DIR, file)}`, `file:///${htmlPath.replace(/\\/g, '/')}`], { stdio: 'ignore' });
  cards.push({ file, restaurant_id: rest.restaurant_id, name: rest.name, language: hindi ? 'hi' : 'en', items: items.length });
});

// ------------------------------------------------------------------ facts
const byRating = [1, 2, 3, 4, 5].map((r) => [r, reviews.filter((v) => v[4] === r).length]);
const facts = {
  seed: SEED,
  reviews: reviews.length,
  reviews_hinglish_pct: Math.round((reviews.filter((v) => v[6] === 'hinglish').length / reviews.length) * 1000) / 10,
  reviews_by_rating: Object.fromEntries(byRating),
  helpcenter_articles: Object.keys(HELP).length,
  menu_cards: cards,
};
fs.writeFileSync(path.join(DATA, 'DATA-FACTS-ML.json'), `${JSON.stringify(facts, null, 2)}\n`);
console.log(JSON.stringify({ ...facts, menu_cards: cards.map((c) => c.file) }, null, 2));
