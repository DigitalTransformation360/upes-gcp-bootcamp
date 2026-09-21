// Builds one deck: node build.js <specName>   (spec lives in ./specs/<specName>.js)
const fs = require('fs');
const path = require('path');
const PptxGenJS = require('pptxgenjs');
const layouts = require('./lib/layouts');
const { makeCtx, text } = require('./lib/kit');
const { addAnimations } = require('./lib/animate');

async function main() {
  const which = process.argv[2];
  if (!which) throw new Error('usage: node build.js <specName>');
  const specPath = path.join(__dirname, 'specs', `${which}.js`);
  delete require.cache[require.resolve(specPath)];
  const spec = require(specPath);

  const pres = new PptxGenJS();
  pres.layout = 'LAYOUT_WIDE';
  pres.author = '360 Digital Transformation';
  pres.company = '360 Digital Transformation';
  pres.subject = spec.meta.subject || 'Google Cloud Data Engineering';
  pres.title = spec.meta.title;
  pres.theme = { headFontFace: 'Poppins', bodyFontFace: 'Poppins' };

  const warnings = [];
  spec.slides.forEach((s, i) => {
    const fn = layouts[s.type];
    if (!fn) throw new Error(`slide ${i + 1}: unknown layout "${s.type}"`);
    const slide = pres.addSlide();
    const ctx = makeCtx(pres, slide, spec.meta, i + 1, spec.slides.length);
    try {
      fn(ctx, s);
      if (s.sticker) layouts._sticker(ctx, s.sticker);
      // any slide may carry a source line (stats and chart draw their own)
      if (s.source && !['stats', 'chart'].includes(s.type)) {
        text(ctx, `Source: ${s.source}`, { x: 0.6, y: 6.79, w: 8.4, h: 0.18, fontSize: 8.5, italic: true, color: '8A8A93', valign: 'middle', wrap: false });
      }
      if (s.notes) slide.addNotes(s.notes);
      else warnings.push(`slide ${i + 1} (${s.type}): no speaker notes`);
    } catch (err) {
      throw new Error(`slide ${i + 1} (${s.type}): ${err.message}`);
    }
  });

  const raw = await pres.write({ outputType: 'nodebuffer' });
  const { buffer, slides, animated } = await addAnimations(raw);
  const outDir = path.join(__dirname, '..', 'out', '_raw');
  fs.mkdirSync(outDir, { recursive: true });
  const file = path.join(outDir, `${spec.meta.file}.pptx`);
  fs.writeFileSync(file, buffer);
  console.log(`built ${slides} slides (${animated} animated) -> ${file}`);
  if (warnings.length) console.log(`warnings:\n  ${warnings.join('\n  ')}`);
}

main().catch((e) => { console.error(`BUILD FAILED: ${e.message}`); process.exit(1); });
