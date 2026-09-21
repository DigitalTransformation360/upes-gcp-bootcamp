// Design tokens for the UPES x 360DT GCP decks: poster-style white / ink / 360DT red,
// with soft category tints for cards. No navy.
module.exports = {
  W: 13.333,
  H: 7.5,
  X0: 0.6,          // content left
  X1: 12.733,       // content right
  CW: 12.133,       // content width
  Y0: 1.72,         // content top (below title)
  Y1: 6.78,         // content bottom (above footer)
  F: { head: 'Poppins', body: 'Poppins', mono: 'JetBrains Mono', emoji: 'Segoe UI Emoji' },
  C: {
    ink: '111111',
    paper: 'FFFFFF',
    cream: 'F7F3EC',
    sand: 'EDE6DA',
    line: 'E2DCD2',
    grey: '6B6B75',
    grey2: '9A9AA3',
    dark: '0F0F12',
    dark2: '1C1C22',
    code: '16161C',
    red: 'E5342A',
    redSoft: 'FDE8E6',
    blue: '1A73E8',
    blueSoft: 'E8F0FE',
    green: '188038',
    greenSoft: 'E6F4EA',
    yellow: 'F9AB00',
    yellowSoft: 'FEF6DD',
    purple: '7B4DFF',
    purpleSoft: 'EFE9FF',
    hi: 'FFE14D',
    chatBg: 'EFE7DB',
    chatMe: 'D8F8CF',
  },
  // accent name -> [strong, soft]
  tint(name) {
    const c = module.exports.C;
    const map = {
      red: [c.red, c.redSoft], blue: [c.blue, c.blueSoft], green: [c.green, c.greenSoft],
      yellow: [c.yellow, c.yellowSoft], purple: [c.purple, c.purpleSoft], ink: [c.ink, c.cream],
    };
    return map[name] || [c.red, c.cream];
  },
};
