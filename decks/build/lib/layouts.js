// Slide layouts. Each takes (ctx, spec). Spec fields are documented in ../SPEC.md.
const K = require('./kit');
const { T, C, F, text, box, glyph, arrow, pill, sticker, iconTile, chrome, fitPt, lineCount, isAsset } = K;

const ACCENTS = ['red', 'blue', 'green', 'yellow', 'purple'];
const SENDER_COLORS = [C.red, C.blue, C.green, C.purple, 'C2185B', 'E37400'];

function seeded(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

// ---------- cover ----------
function cover(ctx, s) {
  const { slide, meta } = ctx;
  slide.background = { color: C.dark };
  box(ctx, { x: 0, y: 0, w: 0.16, h: T.H, fill: C.red, r: 0 });
  pill(ctx, 0.8, 0.72, s.pill || `DAY ${meta.day}`, { fill: C.red, color: C.paper, fontSize: 14 });
  if (s.pill2) pill(ctx, 0.8 + K.pillWidth(s.pill || `DAY ${meta.day}`, 14) + 0.15, 0.72, s.pill2, { fill: C.dark2, color: 'D6D6DE', fontSize: 14 });
  text(ctx, s.title, { x: 0.8, y: 1.4, w: 7.5, h: 2.75, fontSize: fitPt(s.title, 7.5, 2.75, 54, 32, { lineH: 1.12, charW: 0.58 }), bold: true, color: C.paper, lineSpacingMultiple: 0.92 });
  if (s.subtitle) text(ctx, s.subtitle, { x: 0.8, y: 4.25, w: 7.2, h: 1.25, fontSize: fitPt(s.subtitle, 7.2, 1.25, 21, 14), color: 'C9C9D2' });
  K.img(ctx, '360dt-logo', 0.8, 5.75, 2.1, 1.05);
  text(ctx, s.brandLine || meta.brandLine || '', { x: 3.1, y: 5.74, w: 5.3, h: 0.5, fontSize: 12.5, color: 'A7A7B1', valign: 'middle' });
  text(ctx, 'Authorized Training Partner', { x: 3.1, y: 6.33, w: 2.0, h: 0.42, fontSize: 10, bold: true, color: 'C9C9D2', valign: 'middle' });
  K.img(ctx, 'anthropic-partner', 5.12, 6.3, 1.38, 1.38 * (112 / 320));
  const icons = s.icons || ['bigquery', 'storage', 'pubsub', 'dataflow', 'airflow', 'datastudio'];
  const rnd = seeded(meta.day * 97 + 13);
  const cols = 3;
  const size = 1.2;
  icons.slice(0, 9).forEach((ic, i) => {
    const cx = 8.85 + (i % cols) * 1.45 + (rnd() - 0.5) * 0.25;
    const cy = 1.0 + Math.floor(i / cols) * 1.5 + (rnd() - 0.5) * 0.25;
    iconTile(ctx, ic, cx, cy, size, { rotate: Math.round((rnd() - 0.5) * 16), line: null, shadow: true });
  });
  (s.stickers || []).forEach((st, i) => sticker(ctx, { x: 8.7 + (i % 2) * 2.1, y: 5.35 + (i > 1 ? 0.75 : 0), text: st, rotate: i % 2 ? 4 : -4, fontSize: 14 }));
}

// ---------- agenda ----------
function agenda(ctx, s) {
  chrome(ctx, s);
  const items = s.items;
  const top = 1.78;
  const rowH = Math.min(0.66, 5.0 / items.length);
  box(ctx, { x: 2.33, y: top + rowH * 0.3, w: 0.03, h: rowH * (items.length - 0.6), fill: C.line, r: 0 });
  items.forEach((it, i) => {
    const y = top + i * rowH;
    const isBreak = ['break', 'lunch'].includes(it.kind);
    text(ctx, it.time, { x: T.X0, y, w: 1.55, h: rowH, fontFace: F.mono, fontSize: 13, color: isBreak ? C.grey2 : C.red, bold: !isBreak, valign: 'middle' });
    box(ctx, { x: 2.265, y: y + rowH / 2 - 0.08, w: 0.16, h: 0.16, shape: 'oval', fill: isBreak ? C.paper : C.red, line: isBreak ? C.grey2 : null });
    if (isBreak) {
      text(ctx, `${it.emoji || (it.kind === 'lunch' ? '🍛' : '☕')}  ${it.title}`, { x: 2.7, y, w: 7, h: rowH, fontSize: 13, color: C.grey, valign: 'middle', italic: true });
      return;
    }
    const titlePt = rowH > 0.58 ? 17 : 15;
    if (it.sub) {
      text(ctx, it.title, { x: 2.7, y: y + 0.02, w: 7.2, h: rowH * 0.55, fontSize: fitPt(it.title, 7.2, rowH * 0.55, titlePt, 11, { lineH: 1.1 }), bold: true, valign: 'bottom' });
      text(ctx, it.sub, { x: 2.7, y: y + rowH * 0.55, w: 7.2, h: rowH * 0.42, fontSize: fitPt(it.sub, 7.2, rowH * 0.42, 12, 9, { lineH: 1.1 }), color: C.grey, valign: 'top' });
    } else {
      text(ctx, it.title, { x: 2.7, y, w: 7.2, h: rowH, fontSize: titlePt, bold: true, valign: 'middle' });
    }
    if (it.lab) pill(ctx, 10.15, y + rowH / 2 - 0.2, `🧪 ${it.lab}`, { fill: it.kind === 'optional' ? C.purpleSoft : C.cream, fontSize: 11, h: 0.4, w: 2.55 });
  });
}

// ---------- section divider ----------
function section(ctx, s) {
  const { slide } = ctx;
  slide.background = { color: C.dark };
  text(ctx, s.num || '', { x: 0.75, y: 0.7, w: 5, h: 2.4, fontSize: 150, bold: true, color: C.red, valign: 'top', lineSpacingMultiple: 0.8 });
  text(ctx, s.title, { x: 0.8, y: 3.2, w: 8.6, h: 1.75, fontSize: fitPt(s.title, 8.6, 1.75, 46, 28, { lineH: 1.1, charW: 0.58 }), bold: true, color: C.paper, valign: 'top', lineSpacingMultiple: 0.92 });
  if (s.subtitle) text(ctx, s.subtitle, { x: 0.8, y: 5.0, w: 8.4, h: 1.0, fontSize: fitPt(s.subtitle, 8.4, 1.0, 20, 13), color: 'B9B9C3' });
  if (s.time) pill(ctx, 0.8, 6.25, `🕘 ${s.time}`, { fill: C.dark2, color: 'D6D6DE', fontSize: 12 });
  if (s.emoji) glyph(ctx, s.emoji, 9.3, 1.55, 3.4);
  if (s.icons) s.icons.slice(0, 3).forEach((ic, i) => iconTile(ctx, ic, 9.55 + i * 1.1, 5.35, 0.95, { line: null }));
  text(ctx, ctx.meta.footer, { x: 0.8, y: 6.97, w: 7.6, h: 0.28, fontSize: 9, color: '6F6F78', valign: 'middle' });
  K.brandMarks(ctx, { dark: true });
}

// ---------- chat story ----------
function chat(ctx, s) {
  chrome(ctx, s);
  const px = T.X0;
  const pw = s.side ? 7.55 : T.CW;
  const py = 1.72;
  const ph = 5.05;
  box(ctx, { x: px, y: py, w: pw, h: ph, fill: C.chatBg, r: 0.2 });
  text(ctx, [
    { text: `${s.groupEmoji || '👥'}  ${s.group || 'Team chat'}`, options: { bold: true, fontSize: 14, color: C.paper, breakLine: true } },
    { text: s.members || '', options: { fontSize: 10, color: 'BFC4C9' } },
  ], { x: px, y: py, w: pw, h: 0.62, fill: { color: '1F2C34' }, shape: ctx.pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.2, margin: [14, 8, 4, 4], valign: 'middle' });
  box(ctx, { x: px, y: py + 0.4, w: pw, h: 0.22, fill: '1F2C34', r: 0 });

  const senders = [...new Set(s.messages.map((m) => m.from))];
  const maxW = Math.min(5.3, pw * 0.72);
  let pt = 13;
  const layoutMsgs = (fontPt) => s.messages.map((m) => {
    const longest = Math.max(...String(m.text).split('\n').map((l) => l.length));
    const w = Math.min(maxW, Math.max(2.2, longest * (fontPt / 72) * 0.56 + 0.45));
    const lines = lineCount(m.text, w - 0.3, fontPt, 0.56);
    const h = 0.3 + lines * (fontPt / 72) * 1.3 + 0.16;
    return { m, w, h };
  });
  let msgs = layoutMsgs(pt);
  const avail = ph - 0.62 - 0.25;
  while (msgs.reduce((a, b) => a + b.h + 0.12, 0) > avail && pt > 9.5) { pt -= 0.5; msgs = layoutMsgs(pt); }
  let y = py + 0.78;
  msgs.forEach(({ m, w, h }, i) => {
    const me = m.side === 'right';
    const x = me ? px + pw - 0.25 - w : px + 0.25;
    const step = s.reveal === false ? 0 : i + 1;
    const color = SENDER_COLORS[senders.indexOf(m.from) % SENDER_COLORS.length];
    text(ctx, [
      { text: m.from, options: { bold: true, fontSize: 10.5, color, breakLine: true } },
      { text: m.text, options: { fontSize: pt, color: C.ink, breakLine: !!m.time } },
      ...(m.time ? [{ text: m.time, options: { fontSize: 8.5, color: C.grey2 } }] : []),
    ], {
      x, y, w, h, fill: { color: me ? C.chatMe : C.paper }, shape: ctx.pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.12,
      margin: [9, 9, 5, 5], valign: 'top', step, shadow: { type: 'outer', blur: 2, offset: 1, angle: 90, color: '000000', opacity: 0.1 },
    });
    y += h + 0.12;
  });
  if (s.side) {
    const step = s.sideStep ?? (s.reveal === false ? 0 : s.messages.length + 1);
    const sx = px + pw + 0.35;
    const sw = T.X1 - sx;
    if (s.side.emoji) glyph(ctx, s.side.emoji, sx + sw / 2 - 0.75, 1.9, 1.5, { step });
    text(ctx, s.side.title || '', { x: sx, y: 3.55, w: sw, h: 1.0, fontSize: fitPt(s.side.title, sw, 1.0, 24, 15, { lineH: 1.15 }), bold: true, align: 'center', step });
    if (s.side.text) text(ctx, s.side.text, { x: sx, y: 4.6, w: sw, h: 2.1, fontSize: fitPt(s.side.text, sw, 2.1, 16, 11), color: C.grey, align: 'center', step });
  }
}

// ---------- cards ----------
function cards(ctx, s) {
  chrome(ctx, s);
  const items = s.cards;
  const n = items.length;
  const cols = s.cols || (n <= 4 ? n : 3);
  const rows = Math.ceil(n / cols);
  const gap = 0.28;
  const top = s.top || T.Y0 + 0.05;
  const totalH = (s.h || (T.Y1 - top - (s.bottomNote ? 0.7 : 0)));
  const cw = (T.CW - gap * (cols - 1)) / cols;
  const ch = (totalH - gap * (rows - 1)) / rows;
  items.forEach((c, i) => {
    const x = T.X0 + (i % cols) * (cw + gap);
    const y = top + Math.floor(i / cols) * (ch + gap);
    const step = s.reveal ? i + 1 : c.step || 0;
    const [strong, soft] = T.tint(c.color || s.color || 'ink');
    box(ctx, { x, y, w: cw, h: ch, fill: c.color || s.color ? soft : C.cream, r: 0.18, step });
    if (c.color || s.color) box(ctx, { x: x + 0.3, y, w: 0.9, h: 0.07, fill: strong, r: 0, step });
    const compact = ch < 2.6;
    const gs = compact ? 0.62 : 0.85;
    glyph(ctx, c.icon || c.emoji, x + 0.28, y + 0.25, gs, { step });
    if (c.tag) pill(ctx, x + cw - K.pillWidth(c.tag, 10) - 0.2, y + 0.3, c.tag, { fontSize: 10, fill: C.paper, step });
    const ty = y + 0.25 + gs + 0.12;
    const titleH = compact ? 0.55 : 0.8;
    text(ctx, c.title, { x: x + 0.28, y: ty, w: cw - 0.5, h: titleH, fontSize: fitPt(c.title, cw - 0.5, titleH, compact ? 18 : 21, 12, { lineH: 1.12 }), bold: true, valign: 'top', step });
    if (c.text) {
      const bh = y + ch - (ty + titleH) - 0.2;
      text(ctx, c.text, { x: x + 0.28, y: ty + titleH, w: cw - 0.5, h: bh, fontSize: fitPt(c.text, cw - 0.5, bh, 16, 10.5), color: '3A3A42', step });
    }
  });
  if (s.bottomNote) sticker(ctx, { x: T.X0, y: T.Y1 - 0.55, w: T.CW, h: 0.55, text: s.bottomNote, rotate: 0, fontSize: 14, step: s.reveal ? n + 1 : 0 });
}

// ---------- icon grid ----------
function grid(ctx, s) {
  chrome(ctx, s);
  const items = s.items;
  const n = items.length;
  const cols = s.cols || (n <= 6 ? 3 : 4);
  const rows = Math.ceil(n / cols);
  const gapX = 0.3;
  const gapY = 0.22;
  const cw = (T.CW - gapX * (cols - 1)) / cols;
  const ch = Math.min(1.6, (T.Y1 - T.Y0 - gapY * (rows - 1)) / rows);
  const top = T.Y0 + Math.max(0, (T.Y1 - T.Y0 - (ch * rows + gapY * (rows - 1))) / 2);
  items.forEach((it, i) => {
    const x = T.X0 + (i % cols) * (cw + gapX);
    const y = top + Math.floor(i / cols) * (ch + gapY);
    const step = s.reveal ? i + 1 : 0;
    box(ctx, { x, y, w: cw, h: ch, fill: it.highlight ? C.yellowSoft : C.cream, r: 0.16, step });
    const ts = Math.min(0.95, ch - 0.35);
    iconTile(ctx, it.icon || it.emoji, x + 0.18, y + (ch - ts) / 2, ts, { step });
    const tx = x + 0.18 + ts + 0.2;
    const tw = cw - (tx - x) - 0.15;
    text(ctx, it.name, { x: tx, y: y + 0.12, w: tw, h: 0.46, fontSize: fitPt(it.name, tw, 0.46, 16, 11, { lineH: 1.1 }), bold: true, valign: 'bottom', step });
    if (it.text) text(ctx, it.text, { x: tx, y: y + 0.6, w: tw, h: ch - 0.7, fontSize: fitPt(it.text, tw, ch - 0.7, 12.5, 9), color: C.grey, step });
  });
}

// ---------- node card used by flow & diagram ----------
function nodeCard(ctx, nd, x, y, w, h, step) {
  const hot = nd.hot;
  box(ctx, { x, y, w, h, fill: nd.fill || C.paper, line: hot ? C.red : C.line, lineW: hot ? 2 : 1, r: 0.16, step, shadow: true });
  const g = nd.icon || nd.emoji;
  const hasSub = !!nd.sub;
  const gs = Math.min(h * (hasSub ? 0.42 : 0.52), w * 0.5, 1.0);
  if (g) glyph(ctx, g, x + (w - gs) / 2, y + 0.14, gs, { step });
  const ly = y + 0.14 + (g ? gs + 0.06 : 0);
  const lh = hasSub ? Math.min(0.5, (y + h - ly) * 0.45) : y + h - ly - 0.08;
  text(ctx, nd.label, { x: x + 0.08, y: ly, w: w - 0.16, h: lh, fontSize: fitPt(nd.label, w - 0.16, lh, 16, 9.5, { lineH: 1.08 }), bold: true, align: 'center', valign: hasSub ? 'top' : 'middle', step });
  if (hasSub) {
    const sy = ly + lh;
    const sh = y + h - sy - 0.08;
    text(ctx, nd.sub, { x: x + 0.08, y: sy, w: w - 0.16, h: sh, fontSize: fitPt(nd.sub, w - 0.16, sh, 12, 8.5, { lineH: 1.1 }), color: C.grey, align: 'center', step });
  }
  if (nd.badge) sticker(ctx, { x: x + w - 0.55, y: y - 0.22, text: nd.badge, fontSize: 11, rotate: 6, step, w: Math.max(0.7, K.pillWidth(nd.badge, 11)) });
}

// ---------- flow (one row) ----------
function flow(ctx, s) {
  chrome(ctx, s);
  const nodes = s.nodes;
  const n = nodes.length;
  const gapA = n >= 6 ? 0.42 : n === 5 ? 0.55 : 0.8;
  const nw = (T.CW - gapA * (n - 1)) / n;
  const nh = s.nodeH || Math.min(2.35, nw * 1.05);
  const y = s.y || (s.caption ? 2.25 : 2.55);
  const labels = [];
  nodes.forEach((nd, i) => {
    const x = T.X0 + i * (nw + gapA);
    const step = s.reveal ? i + 1 : nd.step || 0;
    if (i > 0) {
      const ex = s.edges && s.edges[i - 1];
      arrow(ctx, x - gapA + 0.07, y + nh / 2, x - 0.07, y + nh / 2, { step, color: ex && ex.hot ? C.red : C.ink, width: 2.25 });
      if (ex && ex.label) labels.push({ ex, cx: x - gapA / 2, step });
    }
    nodeCard(ctx, nd, x, y, nw, nh, step);
    if (nd.note) text(ctx, nd.note, { x: x - 0.05, y: y + nh + 0.12, w: nw + 0.1, h: 1.15, fontSize: fitPt(nd.note, nw + 0.1, 1.15, 12.5, 9), color: '3A3A42', align: 'center', step });
  });
  // edge labels last, on a white tag, so narrow gaps never hide them behind a node
  labels.forEach(({ ex, cx, step }) => {
    const lw = Math.max(0.6, String(ex.label).length * (8.5 / 72) * 0.62 + 0.18);
    text(ctx, ex.label, { x: cx - lw / 2, y: y + nh / 2 - 0.42, w: lw, h: 0.26, fontSize: 8.5, fontFace: F.mono, align: 'center', valign: 'middle', color: ex.hot ? C.red : C.grey, fill: { color: C.paper }, step, wrap: false });
  });
  if (s.caption) sticker(ctx, { x: T.X0 + 0.9, y: 5.95, w: T.CW - 1.8, h: 0.62, text: s.caption, rotate: -1, fontSize: fitPt(s.caption, T.CW - 2, 0.6, 16, 11), step: s.reveal ? n + 1 : 0 });
}

// ---------- free diagram ----------
function diagram(ctx, s) {
  chrome(ctx, s);
  const nw = s.nodeW || 1.75;
  const nh = s.nodeH || 1.5;
  const byId = {};
  (s.groups || []).forEach((g) => {
    box(ctx, { x: g.x, y: g.y, w: g.w, h: g.h, fill: g.fill || null, line: g.line || C.grey2, dash: g.dash === false ? 'solid' : 'dash', lineW: 1.25, r: 0.2, step: g.step || 0 });
    if (g.label) pill(ctx, g.x + 0.2, g.y - 0.19, g.label, { fontSize: 10.5, fill: g.labelFill || C.paper, line: C.line, step: g.step || 0 });
  });
  s.nodes.forEach((nd) => {
    const w = nd.w || nw;
    const h = nd.h || nh;
    byId[nd.id] = { x: nd.x - w / 2, y: nd.y - h / 2, w, h, cx: nd.x, cy: nd.y };
  });
  (s.edges || []).forEach((e) => {
    const a = byId[e.from];
    const b = byId[e.to];
    if (!a || !b) throw new Error(`diagram edge ${e.from}->${e.to} missing node`);
    const dx = b.cx - a.cx;
    const dy = b.cy - a.cy;
    let x1; let y1; let x2; let y2;
    if (Math.abs(dx) >= Math.abs(dy) * 1.2) {
      x1 = dx > 0 ? a.x + a.w + 0.06 : a.x - 0.06; y1 = a.cy + (e.offset || 0);
      x2 = dx > 0 ? b.x - 0.06 : b.x + b.w + 0.06; y2 = b.cy + (e.offset || 0);
    } else {
      x1 = a.cx + (e.offset || 0); y1 = dy > 0 ? a.y + a.h + 0.06 : a.y - 0.06;
      x2 = b.cx + (e.offset || 0); y2 = dy > 0 ? b.y - 0.06 : b.y + b.h + 0.06;
    }
    arrow(ctx, x1, y1, x2, y2, { step: e.step || 0, color: e.hot ? C.red : e.color || C.ink, dash: e.dash ? 'dash' : 'solid', width: e.hot ? 2.75 : 2 });
    if (e.label) {
      const lw = Math.max(0.9, K.pillWidth(e.label, 9.5) - 0.15);
      text(ctx, e.label, { x: (x1 + x2) / 2 - lw / 2 + (e.labelDx || 0), y: (y1 + y2) / 2 - 0.17 + (e.labelDy ?? -0.22), w: lw, h: 0.32, fontSize: 9.5, fontFace: F.mono, align: 'center', valign: 'middle', color: e.hot ? C.red : C.ink, fill: { color: C.paper }, step: e.step || 0 });
    }
  });
  s.nodes.forEach((nd) => {
    const b = byId[nd.id];
    nodeCard(ctx, nd, b.x, b.y, b.w, b.h, nd.step || 0);
  });
  (s.notes2 || []).forEach((nt) => text(ctx, nt.text, { x: nt.x, y: nt.y, w: nt.w || 3, h: nt.h || 0.8, fontSize: nt.fontSize || 12, color: nt.color || C.grey, step: nt.step || 0, italic: !!nt.italic, align: nt.align || 'left' }));
  (s.stickers || []).forEach((st) => sticker(ctx, { ...st }));
}

// ---------- compare (2-3 columns) ----------
function compare(ctx, s) {
  chrome(ctx, s);
  const cols = s.cols;
  const n = cols.length;
  const gap = n === 2 ? 0.75 : 0.35;
  const cw = (T.CW - gap * (n - 1)) / n;
  const top = T.Y0 + 0.05;
  const bottom = s.verdict ? 5.85 : T.Y1;
  cols.forEach((c, i) => {
    const x = T.X0 + i * (cw + gap);
    const step = s.reveal ? i + 1 : 0;
    const [strong, soft] = T.tint(c.color || ACCENTS[i % ACCENTS.length]);
    box(ctx, { x, y: top, w: cw, h: bottom - top, fill: C.cream, r: 0.18, step });
    text(ctx, [
      { text: `${c.emoji ? c.emoji + '  ' : ''}${c.title}`, options: { bold: true, fontSize: fitPt(c.title, cw - 0.9, 0.5, 22, 14, { lineH: 1.05 }), color: C.ink, breakLine: !!c.sub } },
      ...(c.sub ? [{ text: c.sub, options: { fontSize: 11.5, color: C.grey } }] : []),
    ], { x, y: top, w: cw, h: 0.95, fill: { color: soft }, shape: ctx.pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.18, margin: [14, 10, 4, 4], valign: 'middle', step });
    box(ctx, { x: x + 0.3, y: top, w: 0.9, h: 0.07, fill: strong, r: 0, step });
    const pts = c.points || [];
    const ph = bottom - top - 1.15;
    const joined = pts.map((p) => `${c.mark || '•'} ${p}`).join('\n');
    const pt = fitPt(joined, cw - 0.55, ph, 17, 10.5, { lineH: 1.45 });
    text(ctx, pts.map((p, j) => ({ text: `${c.mark ? c.mark + '  ' : ''}${p}`, options: { breakLine: j < pts.length - 1, paraSpaceAfter: 6 } })), {
      x: x + 0.28, y: top + 1.12, w: cw - 0.5, h: ph, fontSize: pt, color: '2E2E36', step, lineSpacingMultiple: 1.05,
    });
  });
  if (n === 2) text(ctx, 'VS', { x: T.X0 + cw + gap / 2 - 0.36, y: top + 0.12, w: 0.72, h: 0.72, shape: ctx.pres.shapes.OVAL, fill: { color: C.ink }, color: C.paper, bold: true, fontSize: 15, align: 'center', valign: 'middle' });
  if (s.verdict) sticker(ctx, { x: T.X0 + 0.6, y: 6.02, w: T.CW - 1.2, h: 0.62, text: s.verdict, rotate: -1, fontSize: fitPt(s.verdict, T.CW - 1.4, 0.6, 16, 11), step: s.reveal ? n + 1 : 0 });
}

// ---------- table ----------
function table(ctx, s) {
  chrome(ctx, s);
  const cols = s.columns;
  const rows = s.rows;
  const weights = cols.map((c, i) => Math.max(String(c).length, ...rows.map((r) => String(r[i] ?? '').length * 0.85)) + 6);
  const total = weights.reduce((a, b) => a + b, 0);
  const colW = weights.map((wt) => (wt / total) * T.CW);
  const bodyLen = rows.reduce((a, r) => a + r.join(' ').length, 0);
  const pt = s.fontSize || (rows.length > 7 || bodyLen > 700 ? 11.5 : rows.length > 5 ? 13 : 14.5);
  const tableTop = s.y || T.Y0 + 0.05;
  const avail = (s.note ? 6.0 : T.Y1) - tableTop;
  const rowH = Math.max(0.4, Math.min(0.8, avail / (rows.length + 1)));
  const data = [
    cols.map((c) => ({ text: c, options: { bold: true, color: C.paper, fill: { color: C.ink }, fontSize: pt + 0.5 } })),
    ...rows.map((r, ri) => r.map((cell, ci) => ({
      text: String(cell ?? ''),
      options: {
        bold: ci === 0,
        fill: { color: (s.highlight || []).includes(ri) ? C.yellowSoft : ri % 2 ? C.paper : C.cream },
        color: C.ink,
        fontSize: pt,
      },
    }))),
  ];
  ctx.slide.addTable(data, {
    x: T.X0, y: tableTop, w: T.CW, colW, rowH,
    fontFace: F.body, border: { type: 'solid', pt: 0.75, color: C.line }, valign: 'middle',
    margin: [5, 7, 5, 7], autoPage: false, objectName: ctx.name(s.reveal ? 1 : 0),
  });
  if (s.note) {
    const ny = Math.min(6.12, tableTop + (rows.length + 1) * rowH + 0.3);
    sticker(ctx, { x: T.X0 + 1, y: ny, w: T.CW - 2, h: 0.58, text: s.note, rotate: -1, fontSize: fitPt(s.note, T.CW - 2.2, 0.56, 15, 10.5), step: s.noteStep || 0 });
  }
}

// ---------- stats ----------
function stats(ctx, s) {
  chrome(ctx, s);
  const items = s.stats;
  const n = items.length;
  const gap = 0.3;
  const cw = (T.CW - gap * (n - 1)) / n;
  const top = T.Y0 + 0.25;
  const ch = s.source ? 4.35 : 4.7;
  items.forEach((st, i) => {
    const x = T.X0 + i * (cw + gap);
    const step = s.reveal ? i + 1 : 0;
    const [strong, soft] = T.tint(st.color || (i === 0 ? 'red' : 'ink'));
    box(ctx, { x, y: top, w: cw, h: ch, fill: soft, r: 0.2, step });
    if (st.emoji) glyph(ctx, st.emoji, x + 0.3, top + 0.3, 0.7, { step });
    text(ctx, st.value, { x: x + 0.25, y: top + 1.05, w: cw - 0.5, h: 1.35, fontSize: fitPt(st.value, cw - 0.5, 1.35, 60, 26, { lineH: 1.0, charW: 0.6 }), bold: true, color: strong, valign: 'middle', step });
    text(ctx, st.label, { x: x + 0.25, y: top + 2.45, w: cw - 0.5, h: 0.8, fontSize: fitPt(st.label, cw - 0.5, 0.8, 19, 12, { lineH: 1.1 }), bold: true, step });
    if (st.sub) text(ctx, st.sub, { x: x + 0.25, y: top + 3.25, w: cw - 0.5, h: ch - 3.4, fontSize: fitPt(st.sub, cw - 0.5, ch - 3.4, 14, 9.5), color: '3A3A42', step });
  });
  if (s.source) text(ctx, s.source, { x: T.X0, y: 6.45, w: T.CW, h: 0.35, fontSize: 9.5, color: C.grey2, italic: true, valign: 'middle' });
}

// ---------- code ----------
const KW = {
  sql: /\b(SELECT|FROM|WHERE|GROUP|BY|ORDER|LIMIT|JOIN|LEFT|INNER|ON|AS|CREATE|OR|REPLACE|TABLE|VIEW|PARTITION|CLUSTER|OPTIONS|INSERT|INTO|MERGE|USING|WHEN|MATCHED|NOT|THEN|UPDATE|SET|VALUES|WITH|COUNT|SUM|AVG|MAX|MIN|ROUND|DATE|TIMESTAMP_TRUNC|DATE_TRUNC|EXTRACT|CASE|ELSE|END|AND|IN|IS|NULL|DISTINCT|DESC|ASC|HAVING|UNNEST|CROSS|MODEL|ML|PREDICT|EVALUATE|TRAINING_INFO|SCHEMA|IF|EXISTS|DELETE|TRUE|FALSE|OVER|WINDOW|QUALIFY|ROW_NUMBER|STRUCT|ARRAY|CAST|STRING|INT64|FLOAT64|NUMERIC|BOOL|DECLARE|BEGIN|EXPORT|DATA|LOAD|OVERWRITE|EXTERNAL|FORMAT|URIS|SAFE_CAST|COALESCE|INTERVAL|MINUTE|HOUR|DAY|CURRENT_TIMESTAMP|CURRENT_DATE)\b/gi,
  python: /\b(def|import|from|as|with|for|in|if|elif|else|return|class|lambda|yield|True|False|None|and|or|not|while|try|except|finally|raise|pass|print|async|await|global)\b/g,
  bash: /(^|\s)(gcloud|bq|gsutil|python3?|pip3?|export|echo|cat|curl|cd|ls|mkdir|nano|git|source|jq|head|wc|for|do|done)\b/g,
  yaml: /^(\s*[\w-]+):/gm,
};

function highlight(line, lang) {
  const spans = [];
  const push = (start, end, color, bold) => spans.push({ start, end, color, bold });
  const commentRe = lang === 'sql' ? /--.*$/ : /#.*$/;
  const cm = line.match(commentRe);
  const codePart = cm && !(lang === 'bash' && /["'].*#.*["']/.test(line)) ? line.slice(0, cm.index) : line;
  const strRe = /("[^"]*"|'[^']*'|`[^`]*`)/g;
  let m;
  while ((m = strRe.exec(codePart))) push(m.index, m.index + m[0].length, 'F2C66D');
  const inStr = (i) => spans.some((sp) => i >= sp.start && i < sp.end);
  const kw = KW[lang];
  if (kw) {
    kw.lastIndex = 0;
    while ((m = kw.exec(codePart))) {
      const word = lang === 'bash' ? m[2] : m[1] || m[0];
      const start = lang === 'bash' ? m.index + m[1].length : m.index;
      if (!inStr(start)) push(start, start + word.length, lang === 'yaml' ? '8AB4F8' : 'FF7A70', lang !== 'yaml');
    }
  }
  const numRe = /\b\d+(\.\d+)?\b/g;
  while ((m = numRe.exec(codePart))) if (!inStr(m.index) && !spans.some((sp) => m.index >= sp.start && m.index < sp.end)) push(m.index, m.index + m[0].length, 'B7A4FF');
  if (cm && codePart.length < line.length) push(codePart.length, line.length, '7F8C8D');
  spans.sort((a, b) => a.start - b.start);
  const runs = [];
  let pos = 0;
  for (const sp of spans) {
    if (sp.start < pos) continue;
    if (sp.start > pos) runs.push({ text: line.slice(pos, sp.start), color: 'E8E8EE' });
    runs.push({ text: line.slice(sp.start, sp.end), color: sp.color, bold: sp.bold });
    pos = sp.end;
  }
  if (pos < line.length) runs.push({ text: line.slice(pos), color: 'E8E8EE' });
  if (!runs.length) runs.push({ text: ' ', color: 'E8E8EE' });
  return runs;
}

function code(ctx, s) {
  chrome(ctx, s);
  const callouts = s.callouts || [];
  const full = callouts.length === 0;
  const pw = full ? T.CW : 7.65;
  const px = T.X0;
  const py = T.Y0;
  const ph = T.Y1 - T.Y0;
  box(ctx, { x: px, y: py, w: pw, h: ph, fill: C.code, r: 0.16 });
  ['FF5F57', 'FEBC2E', '28C840'].forEach((col, i) => box(ctx, { x: px + 0.25 + i * 0.24, y: py + 0.2, w: 0.14, h: 0.14, shape: 'oval', fill: col }));
  text(ctx, s.file || s.lang, { x: px + 1.05, y: py + 0.1, w: pw - 1.3, h: 0.34, fontFace: F.mono, fontSize: 10.5, color: '9A9AA6', valign: 'middle' });
  const lines = String(s.code).replace(/\n$/, '').split('\n');
  const maxLen = Math.max(...lines.map((l) => l.length), 10);
  const availH = ph - 0.75;
  const availW = pw - 0.55;
  const pt = Math.max(8.5, Math.min(17, availH / (lines.length * 1.25 / 72), availW / (maxLen * 0.61 / 72)));
  const codeH = Math.min(availH, lines.length * (pt / 72) * 1.25 + 0.1);
  const runs = [];
  lines.forEach((ln, i) => {
    const parts = highlight(ln, s.lang);
    parts.forEach((p, j) => runs.push({ text: p.text, options: { color: p.color, bold: !!p.bold, breakLine: j === parts.length - 1 && i < lines.length - 1 } }));
  });
  text(ctx, runs, { x: px + 0.3, y: py + 0.55 + Math.max(0, (availH - codeH) / 2), w: availW, h: codeH, fontFace: F.mono, fontSize: Math.floor(pt * 2) / 2, color: 'E8E8EE', lineSpacingMultiple: 1.05, wrap: false });
  if (!full) {
    const cx = px + pw + 0.35;
    const cw = T.X1 - cx;
    const each = (ph - 0.1) / callouts.length;
    callouts.forEach((c, i) => {
      const y = py + i * each;
      const step = s.reveal === false ? 0 : i + 1;
      text(ctx, String(i + 1), { x: cx, y: y + 0.04, w: 0.42, h: 0.42, shape: ctx.pres.shapes.OVAL, fill: { color: C.red }, color: C.paper, bold: true, fontSize: 13, align: 'center', valign: 'middle', step });
      const ct = typeof c === 'string' ? c : c.text;
      text(ctx, ct, { x: cx + 0.55, y, w: cw - 0.55, h: each - 0.08, fontSize: fitPt(ct, cw - 0.55, each - 0.08, 15, 10), color: '2E2E36', step });
    });
  }
}

// ---------- quiz ----------
function quiz(ctx, s) {
  chrome(ctx, { ...s, kicker: s.kicker || '⚡ Quick quiz', title: s.title || '' }, { noTitle: !s.title });
  const qy = s.title ? 1.62 : 0.72;
  const qh = s.title ? 1.1 : 1.6;
  text(ctx, s.question, { x: T.X0, y: qy, w: T.CW, h: qh, fontSize: fitPt(s.question, T.CW, qh, 30, 16, { lineH: 1.15 }), bold: true, valign: 'middle' });
  const colors = [C.red, C.blue, C.yellow, C.green];
  const letters = ['A', 'B', 'C', 'D'];
  const top = qy + qh + 0.2;
  const gap = 0.24;
  const tw = (T.CW - gap) / 2;
  const opts = s.options;
  const rows = Math.ceil(opts.length / 2);
  const bottomLimit = s.explain ? 5.65 : 6.6;
  const th = Math.min(1.35, (bottomLimit - top - gap * (rows - 1)) / rows);
  opts.forEach((o, i) => {
    const x = T.X0 + (i % 2) * (tw + gap);
    const y = top + Math.floor(i / 2) * (th + gap);
    const col = colors[i % 4];
    box(ctx, { x, y, w: tw, h: th, fill: col, r: 0.16 });
    text(ctx, letters[i], { x: x + 0.22, y: y + th / 2 - 0.3, w: 0.6, h: 0.6, shape: ctx.pres.shapes.OVAL, fill: { color: C.paper }, color: col, bold: true, fontSize: 18, align: 'center', valign: 'middle' });
    text(ctx, o, { x: x + 1.0, y: y + 0.08, w: tw - 1.2, h: th - 0.16, fontSize: fitPt(o, tw - 1.2, th - 0.16, 20, 11.5, { lineH: 1.15 }), bold: true, color: col === C.yellow ? C.ink : C.paper, valign: 'middle' });
    if (i === s.answer) {
      sticker(ctx, { x: x + tw - 1.75, y: y - 0.2, w: 1.75, h: 0.48, text: '✅ Correct!', fontSize: 13, rotate: 5, step: 1 });
    } else {
      box(ctx, { x, y, w: tw, h: th, fill: C.paper, transparency: 30, r: 0.16, step: 1 });
    }
  });
  if (s.explain) text(ctx, `💡  ${s.explain}`, { x: T.X0, y: 5.82, w: T.CW, h: 0.95, fontSize: fitPt(s.explain, T.CW - 0.5, 0.9, 16, 10.5), fill: { color: C.cream }, shape: ctx.pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.14, margin: [14, 12, 4, 4], valign: 'middle', step: 1 });
}

// ---------- this-or-that poll ----------
function poll(ctx, s) {
  chrome(ctx, { ...s, kicker: s.kicker || '🙋 This or that?' });
  const top = T.Y0 + 0.05;
  const h = s.answer ? 3.85 : 4.8;
  const gap = 0.75;
  const w = (T.CW - gap) / 2;
  [s.left, s.right].forEach((side, i) => {
    const x = T.X0 + i * (w + gap);
    const dark = i === 1;
    box(ctx, { x, y: top, w, h, fill: dark ? C.dark : C.cream, r: 0.22 });
    glyph(ctx, side.emoji || side.icon, x + w / 2 - 0.8, top + 0.35, 1.6);
    text(ctx, side.title, { x: x + 0.3, y: top + 2.05, w: w - 0.6, h: 0.8, fontSize: fitPt(side.title, w - 0.6, 0.8, 28, 16, { lineH: 1.1 }), bold: true, align: 'center', color: dark ? C.paper : C.ink, valign: 'middle' });
    if (side.text) text(ctx, side.text, { x: x + 0.3, y: top + 2.85, w: w - 0.6, h: h - 3.0, fontSize: fitPt(side.text, w - 0.6, h - 3.0, 15, 10), align: 'center', color: dark ? 'C9C9D2' : C.grey });
  });
  text(ctx, 'OR', { x: T.X0 + w + gap / 2 - 0.4, y: top + h / 2 - 0.4, w: 0.8, h: 0.8, shape: ctx.pres.shapes.OVAL, fill: { color: C.red }, color: C.paper, bold: true, fontSize: 16, align: 'center', valign: 'middle' });
  if (s.answer) text(ctx, s.answer, { x: T.X0, y: top + h + 0.25, w: T.CW, h: 0.8, fontSize: fitPt(s.answer, T.CW - 0.6, 0.78, 17, 11), bold: true, fill: { color: C.hi }, shape: ctx.pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.12, align: 'center', valign: 'middle', margin: 6, step: 1 });
}

// ---------- memes (text-and-emoji formats, no copyrighted images) ----------
function meme(ctx, s) {
  const v = s.variant;
  if (v === 'pov') {
    ctx.slide.background = { color: C.dark };
    text(ctx, 'POV:', { x: 0.8, y: 0.8, w: 4, h: 1, fontSize: 40, bold: true, color: C.red });
    text(ctx, s.text, { x: 0.8, y: 1.8, w: 8.2, h: 2.9, fontSize: fitPt(s.text, 8.2, 2.9, 40, 22, { lineH: 1.15 }), bold: true, color: C.paper, lineSpacingMultiple: 0.95 });
    glyph(ctx, s.emoji || '💀', 9.4, 1.4, 3.1);
    if (s.punchline) sticker(ctx, { x: 0.8, y: 5.1, w: 8.2, h: 0.95, text: s.punchline, fontSize: fitPt(s.punchline, 8, 0.9, 22, 13), rotate: -2, step: 1 });
    text(ctx, ctx.meta.footer, { x: 0.8, y: 6.97, w: 7.6, h: 0.28, fontSize: 9, color: '6F6F78', valign: 'middle' });
    K.brandMarks(ctx, { dark: true });
    return;
  }
  chrome(ctx, { ...s, kicker: s.kicker || '😂 Meme break' });
  if (v === 'drake') {
    const rows = [{ emoji: '🙅', text: s.no, fill: C.redSoft }, { emoji: '😎', text: s.yes, fill: C.greenSoft }];
    rows.forEach((r, i) => {
      const y = T.Y0 + 0.05 + i * 2.55;
      box(ctx, { x: T.X0, y, w: 2.4, h: 2.35, fill: r.fill, r: 0.18, step: i });
      glyph(ctx, r.emoji, T.X0 + 0.45, y + 0.45, 1.5, { step: i });
      box(ctx, { x: T.X0 + 2.6, y, w: T.CW - 2.6, h: 2.35, fill: C.cream, r: 0.18, step: i });
      text(ctx, r.text, { x: T.X0 + 2.95, y: y + 0.1, w: T.CW - 3.3, h: 2.15, fontSize: fitPt(r.text, T.CW - 3.3, 2.15, 30, 16, { lineH: 1.15 }), bold: true, valign: 'middle', step: i });
    });
  } else if (v === 'nobody') {
    text(ctx, [
      { text: 'Nobody:', options: { bold: true, breakLine: true } },
      { text: 'Absolutely nobody:', options: { bold: true, breakLine: true } },
      { text: `${s.who}:`, options: { bold: true, color: C.red } },
    ], { x: T.X0, y: T.Y0 + 0.05, w: 6.2, h: 2.2, fontSize: 28, lineSpacingMultiple: 1.1 });
    box(ctx, { x: T.X0, y: 4.1, w: 8.4, h: 2.6, fill: C.cream, r: 0.2, step: 1 });
    text(ctx, s.text, { x: T.X0 + 0.35, y: 4.2, w: 7.7, h: 2.4, fontSize: fitPt(s.text, 7.7, 2.4, 30, 16, { lineH: 1.15 }), bold: true, valign: 'middle', step: 1 });
    glyph(ctx, s.emoji || '🤓', 9.4, 2.5, 3.0, { step: 1 });
  } else if (v === 'expectation') {
    const w = (T.CW - 0.4) / 2;
    [[`✨ Expectation`, s.expectation, s.e1 || '😇', C.greenSoft], [`💀 Reality`, s.reality, s.e2 || '🔥', C.redSoft]].forEach(([h, t, e, fill], i) => {
      const x = T.X0 + i * (w + 0.4);
      box(ctx, { x, y: T.Y0 + 0.05, w, h: 4.95, fill, r: 0.2, step: i });
      text(ctx, h, { x: x + 0.3, y: T.Y0 + 0.25, w: w - 0.6, h: 0.6, fontSize: 24, bold: true, step: i });
      glyph(ctx, e, x + w / 2 - 0.8, T.Y0 + 1.0, 1.6, { step: i });
      text(ctx, t, { x: x + 0.3, y: T.Y0 + 2.8, w: w - 0.6, h: 2.1, fontSize: fitPt(t, w - 0.6, 2.1, 24, 13, { lineH: 1.15 }), bold: true, align: 'center', valign: 'middle', step: i });
    });
  } else if (v === 'flags') {
    const w = (T.CW - 0.4) / 2;
    [['🚩 Red flags', s.red, C.redSoft], ['✅ Green flags', s.green, C.greenSoft]].forEach(([h, list, fill], i) => {
      const x = T.X0 + i * (w + 0.4);
      box(ctx, { x, y: T.Y0 + 0.05, w, h: 4.95, fill, r: 0.2 });
      text(ctx, h, { x: x + 0.3, y: T.Y0 + 0.22, w: w - 0.6, h: 0.6, fontSize: 24, bold: true });
      const each = 3.95 / list.length;
      list.forEach((item, j) => text(ctx, item, { x: x + 0.3, y: T.Y0 + 0.95 + j * each, w: w - 0.6, h: each - 0.06, fontSize: fitPt(item, w - 0.6, each - 0.06, 17, 10.5), color: '2E2E36', valign: 'middle', step: s.reveal ? i * list.length + j + 1 : 0 }));
    });
  } else {
    throw new Error(`unknown meme variant ${v}`);
  }
}

// ---------- lab launch ----------
function lab(ctx, s) {
  const { slide } = ctx;
  slide.background = { color: C.paper };
  text(ctx, `🧪  LAB ${s.id}`, { x: T.X0, y: 0.5, w: 2.35, h: 0.6, fontSize: 18, bold: true, color: C.paper, fill: { color: C.red }, shape: ctx.pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.12, align: 'center', valign: 'middle' });
  if (s.optional) pill(ctx, T.X0 + 2.5, 0.58, '⭐ Optional / bonus', { fill: C.purpleSoft, fontSize: 12 });
  text(ctx, s.title, { x: T.X0, y: 1.25, w: 6.95, h: 1.4, fontSize: fitPt(s.title, 6.95, 1.4, 36, 22, { lineH: 1.1, charW: 0.58 }), bold: true, lineSpacingMultiple: 0.95 });
  let px = T.X0;
  [`⏱ ${s.minutes} min`, s.team ? '👥 Team' : '👤 Solo', s.cost ? `💸 ${s.cost}` : null, s.level ? `📶 ${s.level}` : null].filter(Boolean).forEach((p) => {
    px += pill(ctx, px, 2.78, p, { fontSize: 12, fill: C.cream }) + 0.12;
  });
  text(ctx, "YOU'LL BUILD", { x: T.X0, y: 3.5, w: 4, h: 0.3, fontSize: 11, bold: true, color: C.red, charSpacing: 1.5 });
  const build = s.build || [];
  const n = build.length;
  if (n) {
    const ts = n > 4 ? 0.8 : 0.95;
    const gap = Math.min(0.75, (6.95 - n * ts) / Math.max(1, n - 1));
    build.forEach((b, i) => {
      const x = T.X0 + i * (ts + gap);
      iconTile(ctx, b.icon || b.emoji, x, 3.92, ts);
      text(ctx, b.label, { x: x - 0.35, y: 3.92 + ts + 0.05, w: ts + 0.7, h: 0.5, fontSize: 10, align: 'center', color: '3A3A42', bold: true });
      if (i < n - 1) arrow(ctx, x + ts + 0.06, 3.92 + ts / 2, x + ts + gap - 0.06, 3.92 + ts / 2, { width: 1.75 });
    });
  }
  if (s.done) text(ctx, `✅  Done when: ${s.done}`, { x: T.X0, y: 5.55, w: 6.95, h: 0.78, fontSize: fitPt(s.done, 6.4, 0.75, 15, 10.5), fill: { color: C.greenSoft }, shape: ctx.pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.12, margin: [12, 10, 4, 4], valign: 'middle', bold: true });
  if (s.guide) text(ctx, `📖  Guide → ${s.guide}`, { x: T.X0, y: 6.45, w: 6.95, h: 0.35, fontFace: F.mono, fontSize: 11, color: C.grey, valign: 'middle' });

  const cx = 7.9;
  const cw = T.X1 - cx;
  box(ctx, { x: cx, y: 0.5, w: cw, h: 6.3, fill: C.cream, r: 0.2 });
  text(ctx, 'Steps at a glance', { x: cx + 0.35, y: 0.72, w: cw - 0.7, h: 0.5, fontSize: 19, bold: true });
  const steps = s.steps || [];
  const each = Math.min(1.0, 4.75 / Math.max(1, steps.length));
  steps.forEach((st, i) => {
    const y = 1.35 + i * each;
    text(ctx, String(i + 1), { x: cx + 0.35, y: y + 0.03, w: 0.4, h: 0.4, shape: ctx.pres.shapes.OVAL, fill: { color: C.ink }, color: C.paper, bold: true, fontSize: 12, align: 'center', valign: 'middle' });
    text(ctx, st, { x: cx + 0.9, y, w: cw - 1.2, h: each - 0.05, fontSize: fitPt(st, cw - 1.2, each - 0.05, 14.5, 10), color: '2E2E36', valign: 'top' });
  });
  text(ctx, s.help || '🆘  Stuck for 3+ minutes? Raise a hand. Mentors are walking around.', { x: cx + 0.35, y: 6.15, w: cw - 0.7, h: 0.5, fontSize: 10.5, color: C.grey, valign: 'middle', italic: true });
  text(ctx, ctx.meta.footer, { x: T.X0, y: 6.99, w: 7.9, h: 0.26, fontSize: 9, color: C.grey2, valign: 'middle' });
  K.brandMarks(ctx, { cy: 7.14 });
}

// ---------- recap ----------
function recap(ctx, s) {
  chrome(ctx, { ...s, kicker: s.kicker || '🧠 Recap' });
  const lw = 7.35;
  box(ctx, { x: T.X0, y: T.Y0, w: lw, h: T.Y1 - T.Y0, fill: C.cream, r: 0.2 });
  const pts = s.points;
  const each = Math.min(0.95, 4.7 / pts.length);
  pts.forEach((p, i) => {
    const y = T.Y0 + 0.25 + i * each;
    glyph(ctx, '✅', T.X0 + 0.25, y + 0.02, 0.42, { step: s.reveal ? i + 1 : 0 });
    text(ctx, p, { x: T.X0 + 0.8, y, w: lw - 1.05, h: each - 0.05, fontSize: fitPt(p, lw - 1.05, each - 0.05, 17, 10.5), valign: 'top', step: s.reveal ? i + 1 : 0, color: '2E2E36' });
  });
  const rx = T.X0 + lw + 0.3;
  const rw = T.X1 - rx;
  if (s.exam) {
    const eh = s.next ? 3.45 : T.Y1 - T.Y0;
    box(ctx, { x: rx, y: T.Y0, w: rw, h: eh, fill: C.dark, r: 0.2 });
    text(ctx, [
      { text: '🎯 Exam corner', options: { bold: true, fontSize: 17, color: C.paper, breakLine: true } },
      { text: s.examName || 'Google Cloud Professional Data Engineer', options: { fontSize: 10.5, color: 'A7A7B1' } },
    ], { x: rx + 0.3, y: T.Y0 + 0.18, w: rw - 0.6, h: 0.75 });
    const ex = s.exam.map((e) => `▸ ${e}`).join('\n');
    text(ctx, ex, { x: rx + 0.3, y: T.Y0 + 1.0, w: rw - 0.6, h: eh - 1.15, fontSize: fitPt(ex, rw - 0.6, eh - 1.15, 13.5, 9.5, { lineH: 1.35 }), color: 'E6E6EC', lineSpacingMultiple: 1.1 });
  }
  if (s.next) {
    const ny = s.exam ? T.Y0 + 3.65 : T.Y0;
    const nh = T.Y1 - ny;
    box(ctx, { x: rx, y: ny, w: rw, h: nh, fill: C.redSoft, r: 0.2 });
    text(ctx, '⏭️  Next up', { x: rx + 0.3, y: ny + 0.18, w: rw - 0.6, h: 0.42, fontSize: 14, bold: true, color: C.red });
    text(ctx, s.next, { x: rx + 0.3, y: ny + 0.62, w: rw - 0.6, h: nh - 0.8, fontSize: fitPt(s.next, rw - 0.6, nh - 0.8, 19, 11, { lineH: 1.15 }), bold: true });
  }
}

// ---------- native chart ----------
function chart(ctx, s) {
  chrome(ctx, s);
  const types = { bar: ctx.pres.charts.BAR, line: ctx.pres.charts.LINE, pie: ctx.pres.charts.DOUGHNUT, area: ctx.pres.charts.AREA };
  const cw = s.insight ? 8.25 : T.CW;
  const data = s.series.map((se) => ({ name: se.name, labels: s.labels, values: se.values }));
  const opts = {
    x: T.X0, y: T.Y0, w: cw, h: T.Y1 - T.Y0 - (s.source ? 0.35 : 0),
    barDir: s.horizontal ? 'bar' : 'col',
    chartColors: s.colors || [C.red, '3A3A42', C.blue, C.yellow],
    catAxisLabelFontFace: F.body, valAxisLabelFontFace: F.body, dataLabelFontFace: F.body, legendFontFace: F.body, titleFontFace: F.body,
    catAxisLabelFontSize: 11, valAxisLabelFontSize: 10, dataLabelFontSize: 10,
    catAxisLabelColor: '3A3A42', valAxisLabelColor: C.grey,
    valGridLine: { color: 'ECE7DF', size: 0.75 }, catGridLine: { style: 'none' },
    showLegend: s.series.length > 1, legendPos: 'b', legendFontSize: 11,
    showValue: !!s.showValue, dataLabelColor: C.ink, dataLabelFormatCode: s.format || '#,##0',
    lineSize: 3, lineDataSymbol: 'circle', lineDataSymbolSize: 7,
    valAxisHidden: !!s.hideValAxis,
    holeSize: 55,
  };
  ctx.slide.addChart(types[s.chartType || 'bar'], data, opts);
  if (s.insight) {
    const ix = T.X0 + cw + 0.3;
    const iw = T.X1 - ix;
    box(ctx, { x: ix, y: T.Y0, w: iw, h: T.Y1 - T.Y0, fill: C.cream, r: 0.2, step: s.reveal ? 1 : 0 });
    if (s.insight.emoji) glyph(ctx, s.insight.emoji, ix + iw / 2 - 0.6, T.Y0 + 0.3, 1.2, { step: s.reveal ? 1 : 0 });
    text(ctx, s.insight.title, { x: ix + 0.3, y: T.Y0 + 1.65, w: iw - 0.6, h: 1.1, fontSize: fitPt(s.insight.title, iw - 0.6, 1.1, 22, 13, { lineH: 1.12 }), bold: true, align: 'center', step: s.reveal ? 1 : 0 });
    if (s.insight.text) text(ctx, s.insight.text, { x: ix + 0.3, y: T.Y0 + 2.8, w: iw - 0.6, h: 2.1, fontSize: fitPt(s.insight.text, iw - 0.6, 2.1, 15, 10), color: '3A3A42', align: 'center', step: s.reveal ? 1 : 0 });
  }
  if (s.source) text(ctx, s.source, { x: T.X0, y: T.Y1 - 0.3, w: cw, h: 0.3, fontSize: 9, color: C.grey2, italic: true });
}

// ---------- big statement ----------
function statement(ctx, s) {
  const dark = !!s.dark;
  chrome(ctx, { ...s, title: '' }, { dark, noTitle: true });
  if (s.emoji) glyph(ctx, s.emoji, T.W / 2 - 0.75, 0.95, 1.5);
  const runs = [];
  const str = s.text;
  if (s.highlight && str.includes(s.highlight)) {
    const [a, b] = [str.slice(0, str.indexOf(s.highlight)), str.slice(str.indexOf(s.highlight) + s.highlight.length)];
    if (a) runs.push({ text: a, options: {} });
    runs.push({ text: s.highlight, options: dark ? { color: C.red } : { highlight: C.hi } });
    if (b) runs.push({ text: b, options: {} });
  } else runs.push({ text: str, options: {} });
  text(ctx, runs, { x: 1.0, y: s.emoji ? 2.6 : 1.8, w: T.W - 2, h: 2.6, fontSize: fitPt(str, T.W - 2, 2.6, 42, 22, { lineH: 1.15, charW: 0.58 }), bold: true, align: 'center', valign: 'middle', color: dark ? C.paper : C.ink });
  if (s.sub) text(ctx, s.sub, { x: 1.5, y: 5.3, w: T.W - 3, h: 1.1, fontSize: fitPt(s.sub, T.W - 3, 1.1, 19, 12), align: 'center', color: dark ? 'B9B9C3' : C.grey, step: s.subStep || 0 });
}

// ---------- numbered steps ----------
function steps(ctx, s) {
  chrome(ctx, s);
  const items = s.steps;
  const n = items.length;
  const cw = T.CW / n;
  const cy = T.Y0 + 0.45;
  const cs = 1.05;
  box(ctx, { x: T.X0 + cw / 2, y: cy + cs / 2 - 0.02, w: T.CW - cw, h: 0.05, fill: C.line, r: 0 });
  items.forEach((it, i) => {
    const x = T.X0 + i * cw;
    const step = s.reveal ? i + 1 : 0;
    const active = i === (s.active ?? -1);
    box(ctx, { x: x + cw / 2 - cs / 2, y: cy, w: cs, h: cs, shape: 'oval', fill: active ? C.red : C.paper, line: active ? C.red : C.ink, lineW: 2, step });
    if (it.emoji) glyph(ctx, it.emoji, x + cw / 2 - 0.3, cy + cs / 2 - 0.3, 0.6, { step });
    else text(ctx, String(i + 1), { x: x + cw / 2 - cs / 2, y: cy, w: cs, h: cs, color: active ? C.paper : C.ink, bold: true, fontSize: 26, align: 'center', valign: 'middle', step });
    text(ctx, it.title, { x: x + 0.12, y: cy + cs + 0.28, w: cw - 0.24, h: 0.85, fontSize: fitPt(it.title, cw - 0.24, 0.85, 20, 11, { lineH: 1.1 }), bold: true, align: 'center', step });
    if (it.text) text(ctx, it.text, { x: x + 0.12, y: cy + cs + 1.18, w: cw - 0.24, h: s.caption ? 2.0 : 2.6, fontSize: fitPt(it.text, cw - 0.24, s.caption ? 2.0 : 2.6, 16, 9.5), color: '3A3A42', align: 'center', step });
  });
  if (s.caption) sticker(ctx, { x: T.X0 + 1, y: 6.0, w: T.CW - 2, h: 0.62, text: s.caption, rotate: -1, fontSize: fitPt(s.caption, T.CW - 2.2, 0.6, 16, 11), step: s.reveal ? n + 1 : 0 });
}

// ---------- which-service picker (scenario -> answer reveal) ----------
function picker(ctx, s) {
  chrome(ctx, { ...s, kicker: s.kicker || '🕹️ Pick the service' });
  const rows = s.rows;
  const n = rows.length;
  const gap = 0.16;
  const rh = Math.min(1.05, (T.Y1 - T.Y0 - gap * (n - 1)) / n);
  const lw = 7.3;
  rows.forEach((r, i) => {
    const y = T.Y0 + i * (rh + gap);
    box(ctx, { x: T.X0, y, w: lw, h: rh, fill: C.cream, r: 0.14 });
    glyph(ctx, r.emoji || '❓', T.X0 + 0.18, y + (rh - 0.6) / 2, 0.6);
    text(ctx, r.scenario, { x: T.X0 + 0.95, y: y + 0.05, w: lw - 1.15, h: rh - 0.1, fontSize: fitPt(r.scenario, lw - 1.15, rh - 0.1, 16, 10.5), valign: 'middle', color: '2E2E36' });
    const step = s.reveal === false ? 0 : i + 1;
    arrow(ctx, T.X0 + lw + 0.12, y + rh / 2, T.X0 + lw + 0.72, y + rh / 2, { step, color: C.red, width: 2.25 });
    const ax = T.X0 + lw + 0.85;
    const aw = T.X1 - ax;
    box(ctx, { x: ax, y, w: aw, h: rh, fill: C.paper, line: C.ink, lineW: 1.5, r: 0.14, step });
    const ts = Math.min(0.62, rh - 0.2);
    glyph(ctx, r.icon || r.answerEmoji, ax + 0.15, y + (rh - ts) / 2, ts, { step });
    text(ctx, [
      { text: r.answer, options: { bold: true, fontSize: fitPt(r.answer, aw - 1.0, 0.4, 15, 10.5, { lineH: 1.05 }), breakLine: !!r.why } },
      ...(r.why ? [{ text: r.why, options: { fontSize: 10, color: C.grey } }] : []),
    ], { x: ax + ts + 0.28, y: y + 0.04, w: aw - ts - 0.4, h: rh - 0.08, valign: 'middle', step });
  });
}

// ---------- simple bullets with emoji ----------
function bullets(ctx, s) {
  chrome(ctx, s);
  const items = s.items;
  const withSide = !!s.side;
  const w = withSide ? 7.6 : T.CW;
  const each = Math.min(1.45, (T.Y1 - T.Y0) / items.length);
  const top = T.Y0 + Math.max(0, (T.Y1 - T.Y0 - each * items.length) / 2);
  items.forEach((it, i) => {
    const y = top + i * each;
    const step = s.reveal ? i + 1 : 0;
    const obj = typeof it === 'string' ? { text: it } : it;
    glyph(ctx, obj.emoji || obj.icon || '👉', T.X0, y + 0.05, 0.55, { step });
    const runs = obj.bold
      ? [{ text: `${obj.bold} `, options: { bold: true } }, { text: obj.text || '', options: { color: '3A3A42' } }]
      : [{ text: obj.text, options: { color: '2E2E36' } }];
    const full = `${obj.bold || ''} ${obj.text || ''}`;
    text(ctx, runs, { x: T.X0 + 0.75, y, w: w - 0.8, h: each - 0.06, fontSize: fitPt(full, w - 0.8, each - 0.06, 19, 11), valign: 'middle', step });
  });
  if (withSide) {
    const sx = T.X0 + w + 0.35;
    const sw = T.X1 - sx;
    box(ctx, { x: sx, y: T.Y0, w: sw, h: T.Y1 - T.Y0, fill: s.side.dark ? C.dark : C.cream, r: 0.2 });
    if (s.side.icon || s.side.emoji) glyph(ctx, s.side.icon || s.side.emoji, sx + sw / 2 - 0.7, T.Y0 + 0.35, 1.4);
    text(ctx, s.side.title || '', { x: sx + 0.3, y: T.Y0 + 1.95, w: sw - 0.6, h: 1.0, fontSize: fitPt(s.side.title, sw - 0.6, 1.0, 22, 13, { lineH: 1.12 }), bold: true, align: 'center', color: s.side.dark ? C.paper : C.ink });
    if (s.side.text) text(ctx, s.side.text, { x: sx + 0.3, y: T.Y0 + 3.0, w: sw - 0.6, h: 1.95, fontSize: fitPt(s.side.text, sw - 0.6, 1.95, 15, 10), align: 'center', color: s.side.dark ? 'C9C9D2' : '3A3A42' });
  }
}

module.exports = { cover, agenda, section, chat, cards, grid, flow, diagram, compare, table, stats, code, quiz, poll, meme, lab, recap, chart, statement, steps, picker, bullets, _sticker: sticker };
