// Every sprite is drawn in code: ASCII pixel maps plus small posed parts, then outlined.
// Change a letter in a map or a colour in PAL and the sprite changes with it.
const PAL = {
  // hair (Noelle)      hair (Ben)          skin
  h:'#2b1a22', H:'#5a3640', c:'#4a2818', C:'#7a4526', s:'#f0b48c', S:'#c67c5c', d:'#8e4c40',
  // beard              glasses / eyes      bandana
  b:'#b8481c', B:'#e2742c', D:'#7c2a14', g:'#140c14', G:'#8a5a78', e:'#5aa0c8', w:'#f4ead8', r:'#b01c20', R:'#e24434', q:'#701018',
  // clothes
  k:'#2c2632', K:'#463c4e', l:'#1c1720', j:'#26242e', J:'#3c3a48', t:'#141018',
  // prints
  x:'#d8ccc0', y:'#c8d030', o:'#e0702c',
  // dogs
  p:'#f2ece4', P:'#c8bcc0', O:'#948490', n:'#1a1216', i:'#e8a0a0', u:'#78c8f0', v:'#5c3018',
  a:'#e0a068', A:'#b87444', E:'#885030', f:'#d8f020', F:'#90a818', T:'#2c9088', U:'#1c5c60', z:'#d87878',
  // gold, cream, blonde
  Y:'#e8b840', W:'#f4ecd0', V:'#c8b890', L:'#e8d8a0', M:'#b09868', m:'#a84848'
};
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

const ART = {
  guitar: ['...WW....WW..', '.WWWWW.WWWWW.', 'WWWWtttttWW..', 'WWWtYYtttt...', 'WWWtttttttt..', 'WWWWtttWW....', 'WWWWtttWW....', 'WWWtYYttttt..', 'WWYtttttttt..', 'WYWYtttttWWW.', '.VWWVWWWWWW..', '..VVV..VVV...'],
  shades: ['......MLLLLM......', '....MLLMMMMLLM....', '...MLMhhhhhhMLM...', '..MLMhhhhhhhhMLM..', '..LLMssssssssMLL..', 'W.LMssssssssssML.W', 'WWWWWWWssssWWWWWWW', '.WggggWWWWWWggggW.', '.LWgGggWssWgGggWL.', '.LLWWWWssssWWWWLL.', '.MLLbbssssssbbLLM.', '..LLbbbmmmmbbbLL..', '..MLLbbbbbbbbLLM..', '...MLLbbbbbbLLM...'],
  noelleHead: [
    '......hhhhhhh.....',
    '....hhHHHHhhhhh...',
    '...hhHHhhhhhhhhh..',
    '..hhHHhhhhhhhhhhh.',
    '..hHHhhhhhhhhhhhh.',
    '.hhHhhhsssssshhhhh',
    '.hhHhhssssssssshhh',
    '.hhhhsssssssssshhh',
    '.hhhggggggsgggggHh',
    '.hhhgGGggggGGgggHh',
    '.hhhgGggggsGgggshh',
    '.hhhsgggssssgggshh',
    '.hhhssssssSsssshhh',
    '.hhhSsssssssssshhh',
    '.hhhhSsssmmmsshhhh',
    '.hhHhhSssssssShhh.',
    '.hhHhh.SSSSSS.hhh.',
    '.hhhh...SSSS..hhh.',
    '..hhh...SSSS..hh..'],
  benHead: [
    '......rRRRRrr.....',
    '....rRRRRRRrrrr...',
    '...rRRRRRRrrrrrr..',
    '..rRRxRRRrrxrrrrr.',
    '..rRRRRRrrrrrrrrq.',
    '.qrrrrrrrrrrrrrrqq',
    '.cqqqqqqqqqqqqqqcc',
    '.cCcssssssssssscCc',
    'cCccsDDDssssDDDscc',
    'cCcsswegssssegwscc',
    'ccCssssssSsssssScc',
    '.cCbsssssSSsssbbcc',
    'cCcbBbbssxxsbbbbcC',
    'cCcbBBBBbbbbBBbbcC',
    '.ccbBBBmmmmmBBbDcc',
    'YcCbBBBBBBBBBbbDcC',
    '.ccDbBBBBBBBbbDDc.',
    '.cC.DbbBBBbbbDDCc.',
    '..c..DDbbbbDDD.cc.',
    '.......DDDDD......'],
  wigHead: [
    '......hhhhhhh.....',
    '....hhMMMMhhhhM...',
    '...hMLLMhhhMLLMM..',
    '..MMLLMhhhhhMLLMM.',
    '..MLLMMhMhMhMMLLM.',
    '.MMLLMshsshssMMLLM',
    '.MLLMssssssssssLLM',
    'WWLLMsssssssssMWWM',
    'WgWWWWWWssWWWWWgWM',
    'MWggGggWWWWgGggWLM',
    'LMWggggWssWggggWLM',
    'MLLWWWWsSSsWWWWLLM',
    'LLMbbbssxxssbbbMLL',
    'MLLbBBBbbbbBBbbLLM',
    'LLMbBBmmmmmmBbDMLL',
    'MLLbBBBBBBBBbbDLLM',
    'LLMDbBBBBBBbbDDMLL',
    'MLL.DbbBBbbbDD.LLM',
    '.LM..DDbbbbDD..MLL',
    '.MLL...DDDD...LLM.',
    '..ML..........LM..'],
  noelleTorso: [
    '....KKSSSSkk....',
    '..KKKKKSSkkkkk..',
    '.KKKKKKkkkkkkkk.',
    '.KKKxKxxxkxkxkk.',
    '.KKKkxkxkxxkkkk.',
    '.KKkkkqrrqkkkkk.',
    '.KkkkqrRRrqkkkk.',
    '.KkkkrRxxRrkkkl.',
    '.KkkkrxqqxrkkklL'.replace('L','.'),
    '.KkkkqrxxrqkkkL.'.replace('L','l'),
    '.KkkkkqrrqkkkkL.'.replace('L','l'),
    '..kkkkkkkkkkkl..',
    '..kkkkkkkkkkll..',
    '..lllllllllll...'],
  benTorso: [
    '...KKKKKKKKKk...',
    '..KKkKKKKkkkkk..',
    '.KKKkkxkkxkkkkk.',
    '.KKwwkkxwxkwwkk.',
    '.KKwwkkwwkkwwkk.',
    '.KkkkwwkkwwkkKk.',
    '.KkkkwwkkyywkKk.',
    '.KkwwkkyyyykykL.'.replace('L','l'),
    '.KkwwkkwyykyyLL.'.replace(/L/g,'l'),
    '.KkkkwwkyywyklL.'.replace('L','l'),
    '.KkkkwwkyykkklL.'.replace('L','l'),
    '.kkkkkkkkkkkkll.',
    '.kkkkkkkkkkklll.',
    '..llllllllllll..'],
  // Dogs face right. Legs are drawn separately so they can walk.
  penHead: [
    '..PP.........PP...',
    '.PiipP.....PPiiP..',
    'PiiippPppppppiiiP.',
    '.PPipppppppppiPP..',
    '...PpppppppppP....',
    '...Pppppppppppp...',
    '...PpuuppppvvppP..',
    '...PpunppppnvppP..',
    '...PppppppppppP...',
    '....PpppnnnpppP...',
    '....PPppnnnpppP...',
    '.....PPppnpppP....',
    '......PnnnnnP.....',
    '.......PzzP.......'],
  archHead: [
    '...AA.......AA....',
    '...AiA.....AiA....',
    '..AiiaA...AaiiA...',
    '..AiiaA...AaiiA...',
    '..AaiaaawwaaaiA...',
    '...AaaaawwaaaaA...',
    '...AaaaawwaaaaaA..',
    '..AaanaawwaanaaA..',
    '..AaavaawwaavaaA..',
    '..EaaaawwwwaaaaE..',
    '...EaawwwwwwaaE...',
    '....EwwwiiiwwE....',
    '.....PwwziiwP.....',
    '......PwwwwP......',
    '.......PPPP.......'],
  penBody: [
    '....pppppppppppp....',
    '..pppppppppppppTTp..',
    '.ppppppppppppppTTpp.',
    'ppppppppppppppTTTppp',
    'pppppppppppppTToTppp',
    'PppppppppppppTTTpppP',
    'PPppppppppppPUTTpppP',
    '.PPPPPPppPPPPPUPPPP.',
    '..PPOO.....OOPUUPP..'],
  archBody: [
    '....aaaaaaaaaafff...',
    '..aaaaaaaaaaaffffa..',
    '.aaaaaaaaaaaafwffaa.',
    'aaaaaaaaaaaaffwfffaa',
    'aaaaaaaaaaaaffwfffwa',
    'AaaaaaaaaaaaFfwffwww',
    'AAaaaaaaaaaAFFwfwwwP',
    '.AAAAAAaaAAAAFFFwwP.',
    '..AAEE.....EEAFFP...'],
  penSit: [
    '.......ppppp......',
    '......pppppppp....',
    '.....pppTTTTTpp...',
    '.....ppTTTTTTTp...',
    '....pppTTToTTTp...',
    '....ppppTTTTTpP...',
    '...pppppppppppP...',
    '..ppppppppppppP...',
    '..pppppppppPppP...',
    '.ppppPppppPPppP...',
    '.pppPppPppPPppP...',
    '.pppPppPppPPppP...',
    '.PppPppPppPPppP...',
    '.PPppppPpppPpppP..'],
  archSit: [
    '.......aaaaa......',
    '......aaawwaaa....',
    '.....aaffffffa....',
    '.....affffwfffa...',
    '....aaffffwfffa...',
    '....aaaffwwffFA...',
    '...aaaaawwwwaaA...',
    '..aaaaaaawwaaaA...',
    '..aaaaaaaaaAaaA...',
    '.aaaaAaaaaAAaaA...',
    '.aaaAaaAaaAAaaA...',
    '.aaaAaaAaaAAaaA...',
    '.AaaAwwAwwAAwwA...',
    '.AAwwwwAwwwAwwwP..']
};

function plot(g, rows, x, y) {
  rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = PAL[r[i]]; if (c) { g.fillStyle = c; g.fillRect(x + i, y + j, 1, 1); } } });
}
const R = (g, c, x, y, w, h) => { g.fillStyle = PAL[c] || c; g.fillRect(x, y, w, h); };

function outline(src, col = [9, 3, 6]) {
  const { width: w, height: h } = src, g = src.getContext('2d', { willReadFrequently: true }), im = g.getImageData(0, 0, w, h), a = im.data;
  const on = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) on[i] = a[i * 4 + 3] > 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (!on[i] && ((x && on[i - 1]) || (x < w - 1 && on[i + 1]) || (y && on[i - w]) || (y < h - 1 && on[i + w]))) {
      a[i * 4] = col[0]; a[i * 4 + 1] = col[1]; a[i * 4 + 2] = col[2]; a[i * 4 + 3] = 255;
    }
  }
  g.putImageData(im, 0, 0); return src;
}

function guitar(g, x, y) { // white double-neck, gold hardware
  for (let i = 0; i < 17; i++) { // necks rise to the right
    const yy = y - Math.floor(i / 3);
    R(g, 'v', x + 11 + i, yy + 1, 1, 2); R(g, 'v', x + 11 + i, yy + 7, 1, 2);
    if (i % 3 === 0) { R(g, 'W', x + 11 + i, yy + 1, 1, 1); R(g, 'W', x + 11 + i, yy + 7, 1, 1); }
  }
  R(g, 'W', x + 28, y - 6, 4, 4); R(g, 'W', x + 28, y, 4, 4); R(g, 'Y', x + 29, y - 7, 2, 1); R(g, 'Y', x + 29, y + 4, 2, 1);
  plot(g, ART.guitar, x, y - 1);
}

function person(who, pose, f) {
  const c = mk(60, 66), g = c.getContext('2d', { willReadFrequently: true }), nb = who === 'noelle', cx = 28, base = 62;
  const swing = [0, 2, 0, -2][f % 4], walk = pose === 'walk' || pose === 'panic', held = pose === 'held' || pose === 'panic', bob = walk ? (f % 2 ? 0 : 1) : pose === 'idle' ? (f ? 1 : 0) : 0;
  const ty = base - 33 + bob, legW = nb ? 5 : 6;
  // legs
  [[-1, cx - 6 - (nb ? 0 : 1)], [1, cx + 1]].forEach(([side, lx]) => {
    const sw = walk ? swing * side : held ? (f % 2 ? side : -side) * 1 : 0, lift = walk && sw > 0 ? 2 : 0, top = base - 20 + bob;
    const bot = base - 4 - lift + (held ? (f % 2 ? (side > 0 ? 1 : 0) : (side > 0 ? 0 : 1)) : 0);
    R(g, 'j', lx, top, legW, 7); R(g, 'J', lx + 1, top, 2, 7);
    R(g, 'j', lx + sw, top + 7, legW, bot - top - 7); R(g, 'J', lx + sw + 1, top + 7, 2, bot - top - 7);
    if (nb) { R(g, 's', lx + sw + 1, top + 7, 3, 2); R(g, 'S', lx + sw + 1, top + 9, 2, 1); } // ripped knees
    else R(g, 'l', lx + sw + legW - 1, top + 6, 1, bot - top - 6);
    R(g, 't', lx + sw, bot, legW, 4); R(g, 't', lx + sw + 1, bot + 1, legW + 1, 3); R(g, nb ? 'K' : 'x', lx + sw, bot + 3, legW + 2, 1);
  });
  // far arm, torso, near arm
  const arm = (x, sw, up) => {
    if (up) { R(g, 'k', x, ty - 8, 4, 11); R(g, 'K', x, ty - 8, 1, 11); R(g, 's', x, ty - 12, 4, 4); R(g, 'S', x + 3, ty - 12, 1, 4); }
    else { R(g, 'k', x, ty + 2, 4, 6); R(g, 'k', x + sw, ty + 7, 4, 5); R(g, 'K', x, ty + 2, 1, 6); R(g, 's', x + sw, ty + 12, 4, 3); R(g, 'S', x + sw + 2, ty + 14, 2, 1); if (!nb) R(g, 'x', x + sw + 1, ty + 13, 1, 1); }
  };
  arm(cx - 11, walk ? -swing : 0, held); arm(cx + 7, walk ? swing : 0, held);
  if (nb) plot(g, ART.noelleTorso, cx - 8, ty); else { plot(g, ART.benTorso, cx - 8, ty); }
  // head
  const hy = ty - 16;
  if (nb) { plot(g, ART.noelleHead, cx - 9, hy - 1); }
  else if (pose === 'trick' || who === 'wig') plot(g, ART.wigHead, cx - 9, hy - 2);
  else {
    [[-10, 11], [-11, 13], [-9, 15], [-11, 16], [-10, 18], [7, 12], [8, 14], [7, 16], [8, 18]].forEach(([x, y], i) => { R(g, 'c', cx + x, hy + y, 3, 3); R(g, 'C', cx + x + i % 2, hy + y, 2, 1); }); // curls
    plot(g, ART.benHead, cx - 9, hy - 3); if (pose === 'blink') { R(g, 'S', cx - 5, hy + 6, 3, 1); R(g, 'S', cx + 3, hy + 6, 3, 1); } }
  if (nb && pose === 'trick') { guitar(g, cx - 9, ty + 5 + (f % 2)); R(g, 's', cx - 3, ty + 8 + (f % 2) * 2, 4, 3); R(g, 'k', cx - 8, ty + 5, 5, 4); R(g, 's', cx + 9 + (f % 2) * 2, ty + 3, 3, 4); }
  return outline(c);
}

function dog(who, pose, f) {
  const c = mk(48, 44), g = c.getContext('2d', { willReadFrequently: true }), pen = who === 'pen', base = 40, m = pen ? 'p' : 'a', sh = pen ? 'P' : 'A', paw = pen ? 'p' : 'w';
  const head = pen ? ART.penHead : ART.archHead;
  if (pose === 'sit') {
    const wag = f % 2; R(g, m, 7 - wag, base - 5 - wag, 5, 2); R(g, sh, 5 - wag, base - 7 - wag, 3, 2); if (!pen) R(g, 'w', 4 - wag, base - 8 - wag, 2, 2);
    plot(g, pen ? ART.penSit : ART.archSit, 10, base - 14); plot(g, head, 11, base - 27 + (f === 3 ? 1 : 0));
  } else {
    const walk = pose === 'walk', held = pose === 'held', legH = pen ? 9 : 7, by = base - legH - 8, sw = [0, 2, 0, -2][f % 4], bob = walk && f % 2 ? -1 : 0;
    [[8, 1, 0], [23, -1, 0], [11, -1, 1], [26, 1, 1]].forEach(([x, s, near]) => {
      const d = walk ? sw * s : held ? (f % 2 ? s : -s) : 0, l = walk && d > 0 ? 1 : 0;
      R(g, near ? m : sh, x, by + 6, 4, 4); R(g, near ? m : sh, x + d, by + 9, 3, legH - 2 - l); R(g, near ? paw : sh, x + d, base - 2 - l, 4, 2);
    });
    const wag = f % 2; // tail
    R(g, m, 4 - wag, by - 2, 3, 5); R(g, m, 3 - wag, by - 6, 2, 5); R(g, pen ? 'P' : 'w', 3 - wag + (wag ? -1 : 1), by - 8, 2, 2);
    plot(g, pen ? ART.penBody : ART.archBody, 6, by + bob); plot(g, head, 22, by - 10 + bob + (pose === 'sniff' ? 6 : 0));
  }
  if (pose === 'trick' && pen) R(g, 'z', 31, base - 15, 3, 4);
  return outline(c);
}

function snufferSprite(f) { // hooded figure with a long brass candle snuffer
  const c = mk(60, 80), g = c.getContext('2d', { willReadFrequently: true }), cx = 26, base = 76;
  const A = '#3a0e12', B = '#5c181a', C = '#22080c', K = '#0a0406';
  for (let y = 0; y < 50; y++) { const w = 7 + Math.floor(y / 6) + (y > 44 ? (y + f) % 2 : 0); R(g, A, cx - w, base - 50 + y, w * 2, 1); R(g, B, cx - w, base - 50 + y, 2 + (y >> 4), 1); R(g, C, cx + w - 4, base - 50 + y, 4, 1); if (y > 14) R(g, C, cx - 1 + (f ? 1 : 0), base - 50 + y, 2, 1); }
  [[3, 4], [5, 7], [7, 9], [8, 10], [9, 10], [9, 10], [10, 11], [10, 11], [10, 11], [10, 11], [10, 11], [10, 11], [9, 11], [9, 10], [9, 9], [8, 9]].forEach(([l, r], i) => { R(g, A, cx - l, base - 67 + i, l + r, 1); R(g, B, cx - l, base - 67 + i, 2, 1); });
  R(g, K, cx - 4, base - 62, 12, 11); R(g, K, cx - 3, base - 63, 10, 13);
  R(g, '#ff5a20', cx - 1, base - 58, 2, 2); R(g, '#ff5a20', cx + 5, base - 58, 2, 2);
  R(g, A, cx + 8, base - 42, 8, 6); R(g, C, cx + 8, base - 37, 8, 2); R(g, '#b8a088', cx + 15, base - 42, 4, 5); // arm, hand
  R(g, '#8a5a20', cx + 16, base - 64, 2, 62); R(g, 'Y', cx + 16, base - 64, 1, 62);
  R(g, '#8a5a20', cx + 16, base - 65, 10, 2); R(g, 'Y', cx + 23, base - 63, 4, 2); R(g, 'Y', cx + 22, base - 61, 6, 2); R(g, '#8a5a20', cx + 21, base - 59, 8, 2);
  return outline(c, [40, 6, 8]);
}

const SPR = { noelle: {}, ben: {}, pen: {}, arch: {}, snuffer: [] };
for (const w of ['noelle', 'ben', 'wig']) SPR[w] = {
  idle: [0, 1].map(f => person(w, 'idle', f)), blink: [person(w, 'blink', 0)], walk: [0, 1, 2, 3].map(f => person(w, 'walk', f)), panic: [0, 1, 2, 3].map(f => person(w, 'panic', f)),
  held: [0, 1].map(f => person(w, 'held', f)), trick: [0, 1].map(f => person(w, 'trick', f))
};
for (const w of ['pen', 'arch']) SPR[w] = Object.fromEntries([['idle', 2], ['sit', 4], ['walk', 4], ['held', 2], ['sniff', 2], ['trick', 2]].map(([p, n]) => [p, Array.from({ length: n }, (_, f) => dog(w, p, f))]));
SPR.snuffer = [0, 1].map(snufferSprite);

// 5x7 pixel font, one byte per column
const FONT = (() => {
  const d = { A:'7e1111117e', B:'7f49494936', C:'3e41414122', D:'7f4141221c', E:'7f49494941', F:'7f09090901', G:'3e4149497a', H:'7f0808087f', I:'00417f4100', J:'2040413f01', K:'7f08142241', L:'7f40404040', M:'7f020c027f', N:'7f0408107f', O:'3e4141413e', P:'7f09090906', Q:'3e4151215e', R:'7f09192946', S:'4649494931', T:'01017f0101', U:'3f4040403f', V:'1f2040201f', W:'3f4038403f', X:'6314081463', Y:'0708700807', Z:'6151494543', '!':'00005f0000', '.':'0060600000', ',':'0050300000', "'":'0005030000', '?':'0201510906', '&':'3649552250', '-':'0808080808', 0:'3e5149453e', 5:'2745454539', 6:'3c4a494930', 7:'0171090503', 8:'3649494936', 9:'064949291e', '/':'2010080402', ':':'0000360000', '+':'08083e0808', '>':'0041221408', 1:'00427f4000', 2:'4261514946', 3:'2141454b31', 4:'1814127f10' };
  return Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v.match(/../g).map(b => parseInt(b, 16))]));
})();
const textW = s => s.length * 6 - 1;
function text(g, s, x, y, col, shade = '#0a0304') {
  s = s.toUpperCase();
  for (const [dx, dy, c] of shade ? [[-1, 0, shade], [1, 0, shade], [0, -1, shade], [0, 1, shade], [1, 1, shade], [0, 0, col]] : [[0, 0, col]]) {
    g.fillStyle = c;
    for (let i = 0; i < s.length; i++) { const q = FONT[s[i]]; if (q) for (let a = 0; a < 5; a++) for (let b = 0; b < 7; b++) if (q[a] >> b & 1) g.fillRect(x + i * 6 + a + dx, y + b + dy, 1, 1); }
  }
}
