// Drawing primitives shared by every layout. Every primitive accepts `step`:
// step > 0 names the shape rv<step>_<n>, and animate.js turns those into click-to-reveal builds.
const fs = require('fs');
const path = require('path');
const T = require('./theme');
const { C, F } = T;

const ASSETS = path.join(__dirname, '..', '..', 'assets');

function assetPath(key) {
  if (!key) return null;
  for (const dir of ['icons', 'logos']) {
    const p = path.join(ASSETS, dir, `${key}.png`);
    if (fs.existsSync(p)) return p;
  }
  return null;
}

function pngSize(file) {
  const b = fs.readFileSync(file);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}

// Pick the largest font size (pt) whose estimated wrapped height fits the box.
function fitPt(text, w, h, max, min = 10, o = {}) {
  const charW = o.charW || 0.55;
  const lineH = o.lineH || 1.28;
  const lines = String(text ?? '').split('\n');
  for (let pt = max; pt > min; pt -= 0.5) {
    const cw = (pt / 72) * charW;
    const perLine = Math.max(1, Math.floor((w - 0.12) / cw));
    let n = 0;
    for (const l of lines) n += Math.max(1, Math.ceil((l.length * 1.08) / perLine));
    if (n * (pt / 72) * lineH + 0.08 <= h) return pt;
  }
  return min;
}

// Estimated wrapped line count for a given size.
function lineCount(text, w, pt, charW = 0.55) {
  const perLine = Math.max(1, Math.floor((w - 0.12) / ((pt / 72) * charW)));
  return String(text ?? '').split('\n').reduce((n, l) => n + Math.max(1, Math.ceil((l.length * 1.08) / perLine)), 0);
}

function makeCtx(pres, slide, meta, n, total) {
  let k = 0;
  return {
    pres, slide, meta, n, total,
    name: (step) => (step ? `rv${step}_${++k}` : `el_${++k}`),
    maxStep: 0,
  };
}

function track(ctx, step) {
  if (step && step > ctx.maxStep) ctx.maxStep = step;
}

function text(ctx, str, o = {}) {
  track(ctx, o.step);
  const opts = {
    x: o.x, y: o.y, w: o.w, h: o.h,
    fontFace: o.fontFace || F.body,
    fontSize: o.fontSize || 16,
    color: o.color || C.ink,
    bold: !!o.bold,
    italic: !!o.italic,
    align: o.align || 'left',
    valign: o.valign || 'top',
    margin: o.margin ?? 0,
    lineSpacingMultiple: o.lineSpacingMultiple || 1.0,
    objectName: ctx.name(o.step),
    fit: 'none',
    wrap: o.wrap ?? true,
  };
  for (const key of ['charSpacing', 'fill', 'shape', 'rectRadius', 'line', 'rotate', 'shadow', 'highlight', 'paraSpaceAfter', 'bullet', 'underline', 'hyperlink']) {
    if (o[key] !== undefined) opts[key] = o[key];
  }
  if (o.fill && typeof o.fill === 'string') opts.fill = { color: o.fill };
  if (o.line && typeof o.line === 'string') opts.line = { color: o.line, width: 1 };
  ctx.slide.addText(str, opts);
}

function box(ctx, o = {}) {
  track(ctx, o.step);
  const shape = o.r === 0 || o.shape === 'rect' ? ctx.pres.shapes.RECTANGLE
    : o.shape === 'oval' ? ctx.pres.shapes.OVAL : ctx.pres.shapes.ROUNDED_RECTANGLE;
  const opts = {
    x: o.x, y: o.y, w: o.w, h: o.h,
    fill: o.fill ? { color: o.fill, transparency: o.transparency || 0 } : { type: 'none' },
    line: o.line ? { color: o.line, width: o.lineW || 1, dashType: o.dash || 'solid' } : { type: 'none' },
    objectName: ctx.name(o.step),
  };
  if (shape === ctx.pres.shapes.ROUNDED_RECTANGLE) opts.rectRadius = o.r ?? 0.16;
  if (o.rotate) opts.rotate = o.rotate;
  if (o.shadow) opts.shadow = { type: 'outer', blur: 8, offset: 2, angle: 90, color: '000000', opacity: 0.12 };
  ctx.slide.addShape(shape, opts);
}

function img(ctx, key, x, y, w, h, o = {}) {
  const file = assetPath(key);
  if (!file) throw new Error(`missing asset: ${key}`);
  track(ctx, o.step);
  const s = pngSize(file);
  const scale = Math.min(w / s.w, h / s.h);
  const iw = s.w * scale;
  const ih = s.h * scale;
  const opts = { path: file, x: x + (w - iw) / 2, y: y + (h - ih) / 2, w: iw, h: ih, objectName: ctx.name(o.step) };
  if (o.transparency) opts.transparency = o.transparency;
  if (o.rotate) opts.rotate = o.rotate;
  ctx.slide.addImage(opts);
}

function isAsset(key) {
  return !!assetPath(key);
}

// Emoji or icon key, centred in a square.
function glyph(ctx, g, x, y, size, o = {}) {
  if (!g) return;
  if (isAsset(g)) return img(ctx, g, x, y, size, size, o);
  text(ctx, g, { x, y, w: size, h: size, fontFace: F.emoji, fontSize: Math.round(size * 72 * 0.62), align: 'center', valign: 'middle', step: o.step, rotate: o.rotate });
}

function arrow(ctx, x1, y1, x2, y2, o = {}) {
  track(ctx, o.step);
  const x = Math.min(x1, x2);
  const y = Math.min(y1, y2);
  const w = Math.max(Math.abs(x2 - x1), 0.0001);
  const h = Math.max(Math.abs(y2 - y1), 0.0001);
  ctx.slide.addShape(ctx.pres.shapes.LINE, {
    x, y, w, h,
    flipH: x2 < x1,
    flipV: y2 < y1,
    line: { color: o.color || C.ink, width: o.width || 2, endArrowType: o.noHead ? undefined : 'triangle', dashType: o.dash || 'solid', beginArrowType: o.both ? 'triangle' : undefined },
    objectName: ctx.name(o.step),
  });
}

function pillWidth(str, pt) {
  return Math.max(0.6, String(str).length * (pt / 72) * 0.6 + 0.42);
}

function pill(ctx, x, y, str, o = {}) {
  const pt = o.fontSize || 12;
  const w = o.w || pillWidth(str, pt);
  const h = o.h || (pt / 72) * 1.9;
  text(ctx, str, {
    x, y, w, h, fontSize: pt, bold: o.bold ?? true, color: o.color || C.ink,
    fill: { color: o.fill || C.cream }, shape: ctx.pres.shapes.ROUNDED_RECTANGLE, rectRadius: h / 2,
    align: 'center', valign: 'middle', margin: 2, step: o.step, rotate: o.rotate,
    line: o.line ? { color: o.line, width: 1 } : undefined,
    fontFace: o.fontFace,
  });
  return w;
}

function sticker(ctx, o) {
  const pt = o.fontSize || 15;
  const w = o.w || Math.min(4.6, pillWidth(o.text, pt) + 0.2);
  const h = o.h || Math.max(0.55, lineCount(o.text, w, pt) * (pt / 72) * 1.35 + 0.2);
  text(ctx, o.text, {
    x: o.x, y: o.y, w, h, fontSize: pt, bold: true, color: o.color || C.ink,
    fill: { color: o.fill || C.hi }, shape: ctx.pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.1,
    align: 'center', valign: 'middle', margin: 4, rotate: o.rotate ?? -3, step: o.step,
    shadow: { type: 'outer', blur: 6, offset: 2, angle: 90, color: '000000', opacity: 0.18 },
  });
}

function iconTile(ctx, g, x, y, size, o = {}) {
  box(ctx, { x, y, w: size, h: size, fill: o.fill || C.paper, line: o.line ?? C.line, r: size * 0.22, step: o.step, rotate: o.rotate, shadow: o.shadow });
  const pad = size * 0.2;
  glyph(ctx, g, x + pad, y + pad, size - pad * 2, { step: o.step, rotate: o.rotate });
}

// Standard slide frame: kicker, title, footer, page number.
function chrome(ctx, s, o = {}) {
  const dark = !!o.dark;
  ctx.slide.background = { color: dark ? C.dark : (s.bg || C.paper) };
  if (s.kicker) {
    text(ctx, String(s.kicker).toUpperCase(), { x: T.X0, y: 0.34, w: 10, h: 0.32, fontSize: 11, bold: true, color: C.red, charSpacing: 1.5 });
  }
  if (s.title && !o.noTitle) {
    const tw = o.titleW || T.CW;
    text(ctx, s.title, { x: T.X0, y: 0.64, w: tw, h: 0.95, fontSize: fitPt(s.title, tw, 0.95, 32, 20, { lineH: 1.15 }), bold: true, color: dark ? C.paper : C.ink, valign: 'top', lineSpacingMultiple: 0.95 });
  }
  if (!o.noFooter) {
    box(ctx, { x: T.X0, y: 7.08, w: 0.32, h: 0.06, fill: C.red, r: 0 });
    text(ctx, ctx.meta.footer, { x: T.X0 + 0.45, y: 6.97, w: 7.9, h: 0.28, fontSize: 9, color: dark ? '8C8C96' : C.grey2, valign: 'middle' });
    brandMarks(ctx, { dark });
  }
}

// Branding on every slide, bottom right: "Authorized Training Partner" + the official Anthropic/Claude
// lockup, the 360DT logo, and the page number. Both logo files carry their own light chip, so they
// read on white and dark slides alike.
function brandMarks(ctx, o = {}) {
  const dark = !!o.dark;
  const cy = o.cy || 7.12;
  const lockW = 0.98;
  const lockH = lockW * (112 / 320);
  const logoH = 0.36;
  const logoW = logoH * (502 / 250);
  const numX = 12.36;
  const logoX = numX - 0.08 - logoW;
  const lockX = logoX - 0.14 - lockW;
  text(ctx, 'Authorized Training Partner', { x: lockX - 1.62, y: cy - 0.13, w: 1.55, h: 0.26, fontSize: 7.5, bold: true, color: dark ? 'A7A7B1' : C.grey, align: 'right', valign: 'middle' });
  img(ctx, 'anthropic-partner', lockX, cy - lockH / 2, lockW, lockH);
  img(ctx, '360dt-logo', logoX, cy - logoH / 2, logoW, logoH);
  text(ctx, `${ctx.n}`, { x: numX, y: cy - 0.14, w: 0.37, h: 0.28, fontSize: 9, color: dark ? '8C8C96' : C.grey2, align: 'right', valign: 'middle' });
}

module.exports = { T, C, F, assetPath, isAsset, pngSize, fitPt, lineCount, makeCtx, text, box, img, glyph, arrow, pill, pillWidth, sticker, iconTile, chrome, brandMarks };
