// Post-processes the generated .pptx: shapes named rv<step>_<n> become click-to-reveal
// entrance animations (fade), and every slide gets a subtle fade transition.
// PowerPoint reveals them one click at a time, which keeps quizzes and diagrams interactive.
const JSZip = require('jszip');

function buildTiming(groups) {
  let id = 2;
  const clicks = groups.map((spids) => {
    const outerId = ++id;
    const innerId = ++id;
    const effects = spids.map((spid, i) => {
      const effId = ++id;
      const setId = ++id;
      const fadeId = ++id;
      return `<p:par><p:cTn id="${effId}" presetID="10" presetClass="entr" presetSubtype="0" fill="hold" nodeType="${i === 0 ? 'clickEffect' : 'withEffect'}">`
        + '<p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>'
        + `<p:set><p:cBhvr><p:cTn id="${setId}" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn>`
        + `<p:tgtEl><p:spTgt spid="${spid}"/></p:tgtEl><p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr>`
        + '<p:to><p:strVal val="visible"/></p:to></p:set>'
        + `<p:animEffect transition="in" filter="fade"><p:cBhvr><p:cTn id="${fadeId}" dur="400"/><p:tgtEl><p:spTgt spid="${spid}"/></p:tgtEl></p:cBhvr></p:animEffect>`
        + '</p:childTnLst></p:cTn></p:par>';
    }).join('');
    return `<p:par><p:cTn id="${outerId}" fill="hold"><p:stCondLst><p:cond delay="indefinite"/></p:stCondLst><p:childTnLst>`
      + `<p:par><p:cTn id="${innerId}" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>${effects}</p:childTnLst></p:cTn></p:par>`
      + '</p:childTnLst></p:cTn></p:par>';
  }).join('');
  return '<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>'
    + '<p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst>'
    + clicks
    + '</p:childTnLst></p:cTn>'
    + '<p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst>'
    + '<p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst>'
    + '</p:seq></p:childTnLst></p:cTn></p:par></p:tnLst></p:timing>';
}

async function addAnimations(buf) {
  const zip = await JSZip.loadAsync(buf);
  const slides = Object.keys(zip.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f));
  let animated = 0;
  for (const file of slides) {
    let xml = await zip.file(file).async('string');
    const steps = new Map();
    const re = /<p:cNvPr[^>]*id="(\d+)"[^>]*name="rv(\d+)_[^"]*"/g;
    let m;
    while ((m = re.exec(xml))) {
      const step = Number(m[2]);
      if (!steps.has(step)) steps.set(step, []);
      steps.get(step).push(m[1]);
    }
    const ordered = [...steps.keys()].sort((a, b) => a - b).map((k) => steps.get(k));
    const timing = ordered.length ? buildTiming(ordered) : '';
    if (timing) animated += 1;
    const transition = '<p:transition spd="med"><p:fade/></p:transition>';
    if (!xml.includes('</p:clrMapOvr>')) throw new Error(`${file}: no clrMapOvr to anchor timing`);
    xml = xml.replace('</p:clrMapOvr>', `</p:clrMapOvr>${transition}${timing}`);
    zip.file(file, xml);
  }
  const out = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
  return { buffer: out, slides: slides.length, animated };
}

module.exports = { addAnimations };
