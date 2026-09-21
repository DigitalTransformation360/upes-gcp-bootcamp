// Generates the synthetic BhookLagi dataset for the UPES bootcamp.
// Deterministic: same seed -> same bytes, so lab guides can quote exact numbers.
// Run: node data-gen/generate.js       Output: labs/data/
const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, '..', 'labs', 'data');
const SEED = 20261001;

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
const int = (lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1));
const round2 = (n) => Math.round(n * 100) / 100;
function weighted(pairs) {           // [[value, weight], ...]
  const total = pairs.reduce((a, p) => a + p[1], 0);
  let r = rnd() * total;
  for (const [v, w] of pairs) { r -= w; if (r <= 0) return v; }
  return pairs[pairs.length - 1][0];
}
const pad = (n, w = 2) => String(n).padStart(w, '0');
// IST timestamps, written as BigQuery-friendly 'YYYY-MM-DD HH:MM:SS+05:30'
function ts(day, hour, minute, second) {
  const h = Math.floor(hour);
  return `2026-05-${pad(day)} ${pad(h)}:${pad(minute)}:${pad(second)}+05:30`;
}
function csv(file, header, rows) {
  const body = rows.map((r) => r.map((v) => {
    const s = v === null || v === undefined ? '' : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }).join(',')).join('\n');
  fs.writeFileSync(path.join(OUT, file), `${header.join(',')}\n${body}\n`);
  return rows.length;
}
function ndjson(file, objs) {
  fs.writeFileSync(path.join(OUT, file), `${objs.map((o) => JSON.stringify(o)).join('\n')}\n`);
  return objs.length;
}

fs.mkdirSync(path.join(OUT, 'orders'), { recursive: true });

// ---------------------------------------------------------------- reference data
const AREAS = [
  ['Rajpur Road', 17], ['Clock Tower', 12], ['Bidholi', 11], ['Prem Nagar', 9], ['Clement Town', 8],
  ['Sahastradhara Road', 8], ['Ballupur', 7], ['Jakhan', 7], ['Race Course', 7], ['ISBT', 6],
  ['Patel Nagar', 5], ['Dalanwala', 3],
];
const AREA_NAMES = AREAS.map((a) => a[0]);
// Bidholi is the campus side: it spikes hardest on match nights.
const MATCH_BOOST = { Bidholi: 2.6, 'Clement Town': 1.6, 'Prem Nagar': 1.5, 'Rajpur Road': 1.3, 'Clock Tower': 1.2 };

const CUISINES = ['Momos & Tibetan', 'North Indian', 'Chinese', 'Pizza & Italian', 'Biryani', 'Cafe & Bakery', 'South Indian', 'Street Food', 'Healthy Bowls', 'Desserts'];
const NAME_A = ['Doon', 'Pahadi', 'Ghanta Ghar', 'Mussoorie', 'Rispana', 'Tapkeshwar', 'Malsi', 'Sahib', 'Shikhar', 'Himalaya', 'Robber', 'Cantt', 'Mindrolling', 'Dakpathar', 'Chakrata', 'Sulphur', 'Litchi', 'Basmati', 'Tibetan', 'Guchhupani'];
const NAME_B = { 'Momos & Tibetan': ['Momo', 'Thukpa', 'Dumpling', 'Steam'], 'North Indian': ['Tandoor', 'Dhaba', 'Curry', 'Butter'], Chinese: ['Wok', 'Noodle', 'Hakka', 'Chilli'], 'Pizza & Italian': ['Pizza', 'Pasta', 'Cheese', 'Oven'], Biryani: ['Biryani', 'Handi', 'Dum', 'Kebab'], 'Cafe & Bakery': ['Chai', 'Coffee', 'Bake', 'Cookie'], 'South Indian': ['Dosa', 'Idli', 'Filter', 'Sambar'], 'Street Food': ['Chaat', 'Tikki', 'Golgappa', 'Roll'], 'Healthy Bowls': ['Bowl', 'Salad', 'Protein', 'Green'], Desserts: ['Kulfi', 'Brownie', 'Rabri', 'Scoop'] };
const NAME_C = ['House', 'Corner', 'Junction', 'Point', 'Express', 'Adda', 'Cafe', 'Kitchen', 'Factory', 'Hub', 'Station', 'Co.'];

const ITEMS = {
  'Momos & Tibetan': [['Steam Momos (6)', 90], ['Fried Momos (6)', 110], ['Tandoori Momos (6)', 160], ['Chicken Momos (6)', 140], ['Thukpa', 150], ['Chilli Momos', 170], ['Momo Platter', 240]],
  'North Indian': [['Dal Makhani', 190], ['Shahi Paneer', 240], ['Butter Chicken', 320], ['Aloo Paratha', 80], ['Tandoori Roti', 20], ['Rajma Chawal', 150], ['Kadhai Paneer', 260], ['Chicken Curry', 290]],
  Chinese: [['Veg Hakka Noodles', 160], ['Chicken Fried Rice', 200], ['Chilli Paneer', 230], ['Manchurian Dry', 190], ['Spring Rolls', 140], ['Schezwan Noodles', 180]],
  'Pizza & Italian': [['Margherita Pizza', 220], ['Farmhouse Pizza', 320], ['Paneer Tikka Pizza', 340], ['White Sauce Pasta', 230], ['Garlic Bread', 120], ['Cheese Burst Pizza', 380]],
  Biryani: [['Veg Biryani', 220], ['Chicken Biryani', 290], ['Hyderabadi Dum Biryani', 330], ['Seekh Kebab', 260], ['Chicken Tikka', 280]],
  'Cafe & Bakery': [['Masala Chai', 40], ['Cold Coffee', 130], ['Cappuccino', 150], ['Bun Maska', 60], ['Veg Sandwich', 120], ['Chocolate Croissant', 140], ['Maggi', 70]],
  'South Indian': [['Masala Dosa', 140], ['Plain Dosa', 110], ['Idli Sambar', 100], ['Medu Vada', 90], ['Filter Coffee', 60], ['Uttapam', 150]],
  'Street Food': [['Aloo Tikki', 70], ['Golgappa (8)', 60], ['Veg Roll', 110], ['Egg Roll', 130], ['Chole Bhature', 150], ['Pav Bhaji', 140]],
  'Healthy Bowls': [['Quinoa Bowl', 280], ['Grilled Chicken Bowl', 320], ['Greek Salad', 240], ['Protein Shake', 180], ['Fruit Bowl', 160]],
  Desserts: [['Gulab Jamun (2)', 80], ['Brownie', 140], ['Kulfi', 90], ['Rabri', 120], ['Ice Cream Tub', 260]],
};
const FIRST = ['Aarav', 'Vivaan', 'Aditya', 'Ishaan', 'Kabir', 'Arjun', 'Reyansh', 'Krishna', 'Rohan', 'Yash', 'Ananya', 'Diya', 'Aadhya', 'Saanvi', 'Isha', 'Riya', 'Meera', 'Tanvi', 'Nikita', 'Sneha', 'Rahul', 'Ankit', 'Pooja', 'Neha', 'Shreya', 'Harsh', 'Manav', 'Payal', 'Simran', 'Varun', 'Gaurav', 'Ritika', 'Sanya', 'Devansh', 'Ayush', 'Kritika', 'Nisha', 'Priya', 'Sahil', 'Tarun'];
const LAST = ['Sharma', 'Verma', 'Negi', 'Rawat', 'Bisht', 'Panwar', 'Joshi', 'Nautiyal', 'Bhatt', 'Kandwal', 'Singh', 'Gupta', 'Agarwal', 'Chauhan', 'Thapa', 'Rana', 'Semwal', 'Uniyal', 'Dobhal', 'Kumar'];
const VEHICLES = [['bike', 62], ['ev-scooter', 30], ['cycle', 8]];

// ---------------------------------------------------------------- restaurants + menu
const restaurants = [];
const usedNames = new Set();
for (let i = 1; i <= 120; i += 1) {
  const cuisine = CUISINES[i % CUISINES.length];
  let name;
  do { name = `${pick(NAME_A)} ${pick(NAME_B[cuisine])} ${pick(NAME_C)}`; } while (usedNames.has(name));
  usedNames.add(name);
  const area = weighted(AREAS);
  restaurants.push({
    restaurant_id: `R${pad(i, 4)}`,
    name,
    area,
    cuisine,
    rating: round2(3.4 + rnd() * 1.5),
    is_veg_only: rnd() < 0.35,
    avg_prep_min: int(8, 26),
    lat: round2(30.29 + rnd() * 0.12),
    lng: round2(77.95 + rnd() * 0.16),
    partner_since: `202${int(3, 5)}-${pad(int(1, 12))}-${pad(int(1, 28))}`,
  });
}
csv('restaurants.csv', ['restaurant_id', 'name', 'area', 'cuisine', 'rating', 'is_veg_only', 'avg_prep_min', 'lat', 'lng', 'partner_since'],
  restaurants.map((r) => [r.restaurant_id, r.name, r.area, r.cuisine, r.rating, r.is_veg_only, r.avg_prep_min, r.lat, r.lng, r.partner_since]));

const menu = [];
restaurants.forEach((r) => {
  const base = ITEMS[r.cuisine];
  const extras = ITEMS['Cafe & Bakery'].slice(0, 3);
  const list = [...base, ...(rnd() < 0.5 ? extras : [])];
  list.forEach(([item, price], j) => {
    menu.push({
      item_id: `I${pad(menu.length + 1, 5)}`,
      restaurant_id: r.restaurant_id,
      item_name: item,
      category: r.cuisine,
      price: Math.round(price * (0.85 + rnd() * 0.4)),
      is_veg: !/Chicken|Egg|Kebab|Seekh/.test(item),
      spice_level: int(0, 3),
    });
  });
});
csv('menu_items.csv', ['item_id', 'restaurant_id', 'item_name', 'category', 'price', 'is_veg', 'spice_level'],
  menu.map((m) => [m.item_id, m.restaurant_id, m.item_name, m.category, m.price, m.is_veg, m.spice_level]));
const menuByRest = {};
menu.forEach((m) => { (menuByRest[m.restaurant_id] = menuByRest[m.restaurant_id] || []).push(m); });

// ---------------------------------------------------------------- customers + riders
const customers = [];
for (let i = 1; i <= 6000; i += 1) {
  const f = pick(FIRST);
  const l = pick(LAST);
  customers.push({
    customer_id: `C${pad(i, 5)}`,
    name: `${f} ${l}`,
    phone: `${weighted([[6, 1], [7, 2], [8, 3], [9, 4]])}${int(100000000, 999999999)}`,
    email: `${f.toLowerCase()}.${l.toLowerCase()}${int(1, 99)}@example.com`,
    area: weighted(AREAS),
    joined_on: `202${int(4, 6)}-${pad(int(1, 12))}-${pad(int(1, 28))}`,
    upi_id: `${f.toLowerCase()}${int(10, 99)}@bhookpay`,
    app_version: pick(['4.2.1', '4.3.0', '4.3.1', '5.0.0']),
  });
}
csv('customers.csv', ['customer_id', 'name', 'phone', 'email', 'area', 'joined_on', 'upi_id', 'app_version'],
  customers.map((c) => [c.customer_id, c.name, c.phone, c.email, c.area, c.joined_on, c.upi_id, c.app_version]));

const riders = [];
for (let i = 1; i <= 400; i += 1) {
  const f = pick(FIRST);
  const l = pick(LAST);
  riders.push({
    rider_id: `D${pad(i, 4)}`,
    name: `${f} ${l}`,
    phone: `${weighted([[7, 2], [8, 3], [9, 4]])}${int(100000000, 999999999)}`,
    vehicle: weighted(VEHICLES),
    zone: pick(AREA_NAMES),
    joined_on: `202${int(4, 6)}-${pad(int(1, 12))}-${pad(int(1, 28))}`,
    rating: round2(3.8 + rnd() * 1.2),
  });
}
csv('riders.csv', ['rider_id', 'name', 'phone', 'vehicle', 'zone', 'joined_on', 'rating'],
  riders.map((r) => [r.rider_id, r.name, r.phone, r.vehicle, r.zone, r.joined_on, r.rating]));

// ---------------------------------------------------------------- DPL season + the final
const TEAMS = ['Doon Dragons', 'Mussoorie Mist', 'Rishikesh Rafters', 'Haridwar Hurricanes', 'Nainital Knights', 'Roorkee Rockets'];
const MATCH_DAYS = [3, 8, 12, 16, 20, 24, 27, 31];      // 8 match days in May 2026, final on the 31st
const matches = MATCH_DAYS.map((d, i) => ({
  match_id: `DPL2026-${pad(i + 1)}`,
  match_date: `2026-05-${pad(d)}`,
  venue: d === 31 ? 'Doon Cricket Ground, Dehradun' : pick(['Doon Cricket Ground, Dehradun', 'Mussoorie Hill Ground', 'Rishikesh Riverside Oval']),
  home_team: d === 31 ? 'Doon Dragons' : TEAMS[i % 6],
  away_team: d === 31 ? 'Mussoorie Mist' : TEAMS[(i + 3) % 6],
  start_ts: ts(d, 19, 30, 0),
  winner: d === 31 ? 'Doon Dragons' : TEAMS[(i + (rnd() < 0.5 ? 0 : 3)) % 6],
}));
csv('matches.csv', ['match_id', 'match_date', 'venue', 'home_team', 'away_team', 'start_ts', 'winner'],
  matches.map((m) => [m.match_id, m.match_date, m.venue, m.home_team, m.away_team, m.start_ts, m.winner]));

// Ball-by-ball for the final: 2 innings x 20 overs x 6 balls, ~40s per ball, 90s between overs.
const BATTERS = ['R. Negi', 'A. Rawat', 'S. Bisht', 'K. Panwar', 'M. Joshi', 'T. Nautiyal', 'V. Bhatt', 'H. Rana'];
const BOWLERS = ['P. Semwal', 'G. Uniyal', 'D. Dobhal', 'N. Thapa', 'J. Chauhan'];
const balls = [];
const sixTimes = [];
let clock = 19 * 3600 + 30 * 60;                 // 19:30:00 in seconds
for (let innings = 1; innings <= 2; innings += 1) {
  for (let over = 1; over <= 20; over += 1) {
    for (let ball = 1; ball <= 6; ball += 1) {
      const late = over > 15;                     // more sixes at the death
      const r = rnd();
      const isSix = r < (late ? 0.16 : 0.07);
      const isFour = !isSix && r < (late ? 0.30 : 0.18);
      const isWicket = !isSix && !isFour && rnd() < 0.05;
      const runs = isSix ? 6 : isFour ? 4 : isWicket ? 0 : weighted([[0, 32], [1, 40], [2, 16], [3, 4]]);
      const day = 31;
      const h = Math.floor(clock / 3600);
      const mi = Math.floor((clock % 3600) / 60);
      const se = clock % 60;
      const eventTs = ts(day, h, mi, se);
      balls.push({
        match_id: 'DPL2026-08', innings, over, ball,
        batter: BATTERS[(innings * 3 + over) % BATTERS.length],
        bowler: BOWLERS[(innings * 2 + over) % BOWLERS.length],
        runs, is_four: isFour, is_six: isSix, is_wicket: isWicket, event_ts: eventTs,
      });
      if (isSix) sixTimes.push(clock);
      clock += int(32, 48);
    }
    clock += int(70, 110);
  }
  if (innings === 1) clock += 20 * 60;            // innings break
}
ndjson('ball_events.ndjson', balls);

// ---------------------------------------------------------------- orders
const HOUR_SHAPE = [               // share of a normal day's orders, by hour 0..23
  0.005, 0.002, 0.001, 0.001, 0.001, 0.002, 0.006, 0.014, 0.028, 0.030, 0.028, 0.045,
  0.085, 0.080, 0.045, 0.030, 0.035, 0.050, 0.075, 0.115, 0.125, 0.100, 0.070, 0.027,
];
const PAYMENTS = [['UPI', 62], ['CARD', 18], ['WALLET', 12], ['COD', 8]];
const PROMOS = [['', 70], ['DOON50', 10], ['MATCHDAY', 8], ['FIRST100', 6], ['BIDHOLI20', 6]];
const CHANNELS = [['app', 88], ['web', 12]];

let orderNo = 0;
const allOrders = [];
const dailyCounts = [];
for (let day = 1; day <= 31; day += 1) {
  const date = new Date(Date.UTC(2026, 4, day));
  const dow = date.getUTCDay();                    // 0 Sun .. 6 Sat
  const isMatch = MATCH_DAYS.includes(day);
  const isFinal = day === 31;
  let target = 2000 * (dow === 5 || dow === 6 ? 1.18 : dow === 0 ? 1.08 : 1.0);
  if (isMatch) target *= 1.62;
  if (isFinal) target = 5200;
  target = Math.round(target);
  const rows = [];
  for (let i = 0; i < target; i += 1) {
    // choose hour
    let hour;
    if (isFinal && rnd() < 0.62) hour = weighted([[19, 22], [20, 28], [21, 26], [22, 18], [23, 6]]);
    else if (isMatch && rnd() < 0.45) hour = weighted([[19, 24], [20, 28], [21, 26], [22, 16], [23, 6]]);
    else hour = weighted(HOUR_SHAPE.map((w, h) => [h, w * 1000]));
    let minute = int(0, 59);
    let second = int(0, 59);
    // on the final, pull orders into the ~90s after a six
    if (isFinal && sixTimes.length && hour >= 19 && rnd() < 0.42) {
      const t = sixTimes[Math.floor(rnd() * sixTimes.length)] + int(10, 95);
      hour = Math.floor(t / 3600); minute = Math.floor((t % 3600) / 60); second = t % 60;
      if (hour > 23) { hour = 23; minute = int(0, 59); }
    }
    const area = weighted(AREAS.map(([a, w]) => [a, w * ((isMatch && hour >= 19) ? (MATCH_BOOST[a] || 1) : 1)]));
    const rest = pick(restaurants.filter((r) => r.area === area)) || pick(restaurants);
    const itemCount = weighted([[1, 30], [2, 34], [3, 20], [4, 10], [5, 6]]);
    const items = [];
    for (let k = 0; k < itemCount; k += 1) {
      const mi2 = pick(menuByRest[rest.restaurant_id]);
      items.push({ item_id: mi2.item_id, item_name: mi2.item_name, qty: weighted([[1, 80], [2, 17], [3, 3]]), price: mi2.price });
    }
    const amount = items.reduce((a, it) => a + it.price * it.qty, 0) + 29;   // delivery fee
    const promised = rest.avg_prep_min + int(8, 18);
    const busy = (isMatch && hour >= 19) ? (isFinal ? 1.08 : 1.04) : 1.0;
    const delivered = Math.max(6, Math.round(promised * (0.6 + rnd() * 0.5) * busy));
    const isLate = delivered > promised;
    orderNo += 1;
    const o = {
      order_id: `O${pad(orderNo, 7)}`,
      order_ts: ts(day, hour, minute, second),
      customer_id: pick(customers).customer_id,
      restaurant_id: rest.restaurant_id,
      area,
      item_count: itemCount,
      amount: round2(amount),
      payment_method: weighted(PAYMENTS),
      promo_code: weighted(PROMOS),
      rider_id: pick(riders).rider_id,
      promised_min: promised,
      delivered_min: delivered,
      is_late: isLate,
      rating: rnd() < 0.72 ? (isLate ? int(2, 4) : int(4, 5)) : '',
      channel: weighted(CHANNELS),
      items,
    };
    rows.push(o);
    allOrders.push(o);
  }
  rows.sort((a, b) => a.order_ts.localeCompare(b.order_ts));
  const header = ['order_id', 'order_ts', 'customer_id', 'restaurant_id', 'area', 'item_count', 'amount', 'payment_method', 'promo_code', 'rider_id', 'promised_min', 'delivered_min', 'is_late', 'rating', 'channel'];
  csv(path.join('orders', `orders_2026-05-${pad(day)}.csv`), header, rows.map((o) => header.map((h) => o[h])));
  dailyCounts.push([`2026-05-${pad(day)}`, rows.length, isFinal ? 'FINAL' : isMatch ? 'match' : '']);
}

// nested NDJSON: the last 10 days, with the items array
const nested = allOrders.filter((o) => Number(o.order_ts.slice(8, 10)) >= 22)
  .map((o) => ({ ...o, rating: o.rating === '' ? null : Number(o.rating) }));
ndjson('orders_nested.ndjson', nested);

// deliberately dirty extract for the cleaning lab
const dirtySrc = allOrders.filter((o) => o.order_ts.startsWith('2026-05-24')).slice(0, 2500);
const dirty = [];
dirtySrc.forEach((o, i) => {
  const row = { ...o };
  if (i % 17 === 0) row.area = '';
  if (i % 23 === 0) row.amount = -Math.abs(row.amount);
  if (i % 29 === 0) row.rating = 'NA';
  if (i % 31 === 0) row.order_ts = row.order_ts.replace(/^(\d{4})-(\d{2})-(\d{2}) /, '$3/$2/$1 ').replace('+05:30', '');
  if (i % 37 === 0) row.payment_method = row.payment_method.toLowerCase();
  dirty.push(row);
  if (i % 13 === 0) dirty.push({ ...row });                    // duplicate order_id
});
const dirtyHeader = ['order_id', 'order_ts', 'customer_id', 'restaurant_id', 'area', 'item_count', 'amount', 'payment_method', 'promo_code', 'rider_id', 'promised_min', 'delivered_min', 'is_late', 'rating', 'channel'];
csv('orders_dirty.csv', dirtyHeader, dirty.map((o) => dirtyHeader.map((h) => o[h])));

// a partner's price-update drop, for the event-driven lab
const updates = [];
for (let i = 0; i < 60; i += 1) {
  const m = menu[Math.floor(rnd() * menu.length)];
  updates.push([m.item_id, m.restaurant_id, m.item_name, m.price, Math.round(m.price * (1.05 + rnd() * 0.25)), '2026-05-31']);
}
csv('menu_updates.csv', ['item_id', 'restaurant_id', 'item_name', 'old_price', 'new_price', 'effective_from'], updates);

// ---------------------------------------------------------------- summary for the docs
const stat = {
  orders: allOrders.length,
  days: 31,
  sixes: balls.filter((b) => b.is_six).length,
  balls: balls.length,
  late_pct: round2((allOrders.filter((o) => o.is_late).length / allOrders.length) * 100),
  final_late_pct: round2((allOrders.filter((o) => o.order_ts.startsWith('2026-05-31') && o.is_late).length / allOrders.filter((o) => o.order_ts.startsWith('2026-05-31')).length) * 100),
  payment_mix: Object.fromEntries(PAYMENTS.map(([p]) => [p, round2((allOrders.filter((o) => o.payment_method === p).length / allOrders.length) * 100)])),
  top_areas: AREA_NAMES.map((a) => [a, allOrders.filter((o) => o.area === a).length]).sort((x, y) => y[1] - x[1]).slice(0, 4),
  final_night_orders: allOrders.filter((o) => o.order_ts.startsWith('2026-05-31')).length,
  peak_hour_normal: Math.max(...Array.from({ length: 24 }, (_, h) => allOrders.filter((o) => o.order_ts.startsWith('2026-05-13') && Number(o.order_ts.slice(11, 13)) === h).length)),
  peak_hour_final: Math.max(...Array.from({ length: 24 }, (_, h) => allOrders.filter((o) => o.order_ts.startsWith('2026-05-31') && Number(o.order_ts.slice(11, 13)) === h).length)),
  revenue_total: Math.round(allOrders.reduce((a, o) => a + o.amount, 0)),
  bidholi_final_share: round2((allOrders.filter((o) => o.order_ts.startsWith('2026-05-31') && o.area === 'Bidholi').length / allOrders.filter((o) => o.order_ts.startsWith('2026-05-31')).length) * 100),
  bidholi_normal_share: round2((allOrders.filter((o) => !o.order_ts.startsWith('2026-05-31') && o.area === 'Bidholi').length / allOrders.filter((o) => !o.order_ts.startsWith('2026-05-31')).length) * 100),
};
fs.writeFileSync(path.join(OUT, 'DATA-FACTS.json'), `${JSON.stringify({ seed: SEED, generated: new Date().toISOString().slice(0, 10), daily: dailyCounts, ...stat }, null, 2)}\n`);
console.log(JSON.stringify(stat, null, 2));
