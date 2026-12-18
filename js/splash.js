// The way in: an old TV, a stiff channel knob, and a VCR with a hand-labelled tape hanging out of it.
// Tune to channel 3, push the tape, and the game fades up.
const Splash = (() => {
  const SW = 108, SH = 84, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CHANNELS = [2, 3, 4, 5, 6, 7, 8, 9], LABEL = {
    t: [6, [[2, 1], [2, 9], [3, 10], [4, 9]], [[0, 4], [4, 3]]], h: [6, [[1, 0], [1, 10]], [[1, 6], [3, 4], [4, 5], [4, 10]]], e: [6, [[0, 7], [4, 6], [3, 4], [1, 4], [0, 7], [1, 10], [4, 9]]],
    l: [4, [[1, 0], [1, 9], [2, 10]]], a: [7, [[4, 4], [1, 4], [0, 7], [1, 10], [3, 9], [4, 4]], [[4, 4], [4, 9], [5, 10]]], s: [6, [[4, 4], [1, 4], [1, 6], [4, 8], [3, 10], [0, 10]]],
    N: [9, [[0, 10], [1, 0], [6, 10], [7, 0]]], o: [6, [[2, 4], [0, 6], [0, 8], [2, 10], [4, 8], [4, 5], [2, 4]]], ' ': [4]
  };
  const MINI = { 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001001010010', 8: '111101111101111', 9: '111101111001111' };
  let active = location.hash !== '#skip', W, H, scene, room, x0, y0, t = 0, ch = 7, turnT = 9, spin = 0, phase = 'tune', pt = 0, nudge = 0, note = '', noteT = 0, dust;
  const px = (g, c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, w | 0, h | 0); };
  const scr = mk(SW, SH), q = scr.getContext('2d');
  const snow = Array.from({ length: 6 }, () => { const c = mk(SW + 20, SH + 20), g = c.getContext('2d'), im = g.createImageData(SW + 20, SH + 20); for (let i = 0; i < im.data.length; i += 4) { const v = [18, 60, 110, 165, 225][Math.random() ** 1.3 * 5 | 0]; im.data[i] = v; im.data[i + 1] = v * .96; im.data[i + 2] = v; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); return c; });
  const halo = rgb => { const r = 120, c = mk(r * 2, r * 2), g = c.getContext('2d'), im = g.createImageData(r * 2, r * 2); for (let y = 0; y < r * 2; y++) for (let x = 0; x < r * 2; x++) { const v = Math.max(0, 1 - Math.hypot(x - r, y - r) / r) * 6, i = (y * r * 2 + x) * 4; im.data.set(rgb, i); im.data[i + 3] = Math.min(6, Math.floor(v) + (v % 1 > dith(x, y) ? 1 : 0)) * 42; } g.putImageData(im, 0, 0); return c; };
  const halos = { grey: halo([150, 140, 150]), blue: halo([50, 70, 220]), red: halo([200, 60, 30]) }, warm = halo([255, 120, 40]);
  const tape = (() => { // spine of the cassette, with red marker on a white label
    const c = mk(108, 16), g = c.getContext('2d'); px(g, '#0c0a0c', 0, 0, 108, 16); px(g, '#2c262c', 1, 1, 106, 14); px(g, '#4c444a', 1, 1, 106, 1); px(g, '#ece4d4', 5, 2, 98, 13); px(g, '#fffaf0', 5, 2, 98, 1); px(g, '#c4b8a4', 5, 14, 98, 1); px(g, '#c4b8a4', 102, 3, 1, 11); px(g, '#d8ccb8', 7, 13, 92, 1);
    let x = 12; for (const k of 'the last Noelle') { const [adv, ...lines] = LABEL[k], up = (x * 7 % 3 === 0) ? 1 : 0; for (const pass of [1, 0]) for (const l of lines) for (let i = 1; i < l.length; i++) { const [ax, ay] = l[i - 1], [bx, by] = l[i], n = Math.max(Math.abs(bx - ax), Math.abs(by - ay), 1); for (let s = 0; s <= n; s++) px(g, pass ? '#e08a88' : '#c40e18', pass + Math.round(x + ax + (bx - ax) * s / n), Math.round(2 + up * .5 + ay + (by - ay) * s / n)); } x += adv; }
    return c;
  })();

  function resize(w, h, sc) {
    W = w; H = h; scene = sc; x0 = (W - 180) >> 1; y0 = Math.round((H - 212) * .5) + 28; room = mk(W, H);
    const g = room.getContext('2d'), r = rng(77), base = y0 + 168;
    // panelled wall
    for (let x = -4; x < W; x += 17) { const k = r() * 3 | 0; px(g, ['#1e0f0c', '#24120d', '#1a0d0b'][k], x, 0, 17, base); for (let i = 0; i < base / 5; i++) px(g, r() < .5 ? '#160a09' : '#2b1710', x + 2 + r() * 13, r() * base, 1, 4 + r() * 16); px(g, '#0a0405', x, 0, 1, base); px(g, '#341b13', x + 1, 0, 1, base); }
    px(g, '#120807', 0, base - 12, W, 12); px(g, '#3a1e15', 0, base - 12, W, 1);
    // shag carpet
    for (let y = base; y < H; y++) for (let x = 0; x < W; x++) px(g, ['#2a100c', '#3a1610', '#1c0a09', '#4a2014'][(dith(x, y) * 2 + r() * 2) | 0], x, y); for (let i = 0; i < W * (H - base) / 22; i++) px(g, r() < .5 ? '#5c2a18' : '#160706', r() * W, base + r() * (H - base), 1, 2);
    const wood = (x, y, w, h) => { px(g, '#0a0304', x - 1, y - 1, w + 2, h + 2); px(g, '#5a3018', x, y, w, h); for (let j = 0; j < h; j++) { let i = 0; while (i < w) { const l = 5 + r() * 30; if (r() < .6) px(g, ['#6e3e20', '#47240f', '#643619', '#502a13'][r() * 4 | 0], x + i, y + j, Math.min(l, w - i), 1); i += l; } } px(g, '#9a6238', x, y, w, 1); px(g, '#33180a', x, y + h - 1, w, 1); };
    // stand, with an open bay for the VCR
    px(g, '#080304', x0 - 4, base + 2, 188, 5); px(g, '#080304', x0 - 2, y0 + 112, 184, 56); wood(x0 - 4, y0 + 113, 188, 6); wood(x0 - 3, y0 + 120, 6, 42); wood(x0 + 177, y0 + 120, 6, 42); wood(x0 - 4, y0 + 162, 188, 6); px(g, '#1a0c0a', x0 + 4, y0 + 160, 172, 2);
    // television
    for (const s of [-1, 1]) for (let i = 0; i < 46; i++) { px(g, '#0a0304', x0 + 84 + s * (4 + i * .8) - 1, y0 - 4 - i * .55, 3, 2); px(g, '#a89c94', x0 + 84 + s * (4 + i * .8), y0 - 4 - i * .55, 1, 1); } px(g, '#0a0304', x0 + 70, y0 - 7, 28, 7); px(g, '#2c2426', x0 + 71, y0 - 6, 26, 6); px(g, '#584a48', x0 + 71, y0 - 6, 26, 1);
    for (const s of [-1, 1]) px(g, '#c8bcb0', x0 + 84 + s * 41, y0 - 30, 2, 2);
    wood(x0, y0, 180, 108); px(g, '#0a0304', x0 + 8, y0 + 108, 14, 5); px(g, '#0a0304', x0 + 158, y0 + 108, 14, 5);
    px(g, '#9a8c80', x0 + 6, y0 + 6, 122, 96); px(g, '#5c5048', x0 + 7, y0 + 7, 121, 95); px(g, '#171214', x0 + 8, y0 + 8, 118, 92); px(g, '#0a0708', x0 + 11, y0 + 10, 112, 88);
    px(g, '#9a8c80', x0 + 132, y0 + 6, 43, 96); px(g, '#5c5048', x0 + 133, y0 + 7, 42, 95); px(g, '#221c1e', x0 + 133, y0 + 7, 41, 94);
    for (let i = 0; i < 7; i++) { px(g, '#0a0708', x0 + 138, y0 + 76 + i * 3, 31, 1); px(g, '#3a3032', x0 + 138, y0 + 77 + i * 3, 31, 1); }
    CHANNELS.forEach((n, i) => { const a = i * Math.PI / 4 - Math.PI / 2, dx = Math.round(x0 + 153 + Math.cos(a) * 17) - 1, dy = Math.round(y0 + 28 + Math.sin(a) * 16) - 2; for (let k = 0; k < 15; k++) if (MINI[n][k] === '1') px(g, n === 3 ? '#ff6a3a' : '#d8ccc0', dx + k % 3, dy + (k / 3 | 0)); });
    disk(g, x0 + 145, y0 + 62, 5); disk(g, x0 + 161, y0 + 62, 5); px(g, '#e8dcd0', x0 + 145, y0 + 58, 1, 4); px(g, '#e8dcd0', x0 + 163, y0 + 60, 2, 1);
    // VCR
    const vx = x0 + 8, vy = y0 + 122; px(g, '#0a0304', vx - 1, vy - 1, 166, 39); px(g, '#2b2729', vx, vy, 164, 37); px(g, '#5a5254', vx, vy, 164, 1); px(g, '#1b1719', vx, vy + 31, 164, 6); px(g, '#0a0304', vx + 5, vy + 37, 12, 2); px(g, '#0a0304', vx + 147, vy + 37, 12, 2);
    px(g, '#0c090b', vx + 6, vy + 3, 114, 20); px(g, '#050304', vx + 8, vy + 5, 110, 17); px(g, '#0a0708', vx + 125, vy + 4, 34, 13); for (let i = 0; i < 5; i++) { px(g, '#0c090b', vx + 125 + i * 7, vy + 22, 6, 5); px(g, i === 2 ? '#7c2a14' : '#6a6062', vx + 125 + i * 7, vy + 21, 5, 4); px(g, i === 2 ? '#c8502c' : '#948888', vx + 125 + i * 7, vy + 21, 5, 1); }
    // candles either side when there is room
    dust = []; for (const [x, h] of W > 250 ? [[x0 - 20, 15], [x0 - 31, 9], [x0 + 199, 12]] : H > 330 ? [[18, 14], [29, 8], [W - 22, 11]] : []) { const y = W > 250 ? base + 9 : base + 26; px(g, '#0c0405', x - 3, y - h - 1, 7, h + 2); px(g, '#b89878', x - 2, y - h, 5, h); px(g, '#ecdcb8', x - 2, y - h, 2, h); px(g, '#ecdcb8', x - 4, y - 1, 9, 2); dust.push({ x, y: y - h }); }
  }
  function disk(g, cx, cy, r) { for (let y = -r - 1; y <= r + 1; y++) for (let x = -r - 1; x <= r + 1; x++) { const d = Math.hypot(x, y); if (d > r + 1.2) continue; const s = (x + y) / r; px(g, d > r ? '#080405' : d > r - 1.6 ? (s < 0 ? '#a89c94' : '#4c4244') : s < -.5 ? '#6a5e5c' : s < .5 ? '#4a4042' : '#332b2d', cx + x, cy + y); } }

  // ---------- what's on
  const snowAt = a => { q.globalAlpha = a; q.drawImage(snow[Math.floor(t * (calm ? 3 : 18)) % 6], -(Math.random() * 20 | 0) * (calm ? 0 : 1), -(Math.random() * 20 | 0) * (calm ? 0 : 1)); q.globalAlpha = 1; };
  const big = (s, x, y, c) => { q.save(); q.translate(x, y); q.scale(2, 2); text(q, s, 0, 0, c, '#04100a'); q.restore(); };
  function screen() {
    const f = Math.floor(t * 6) % 2; q.fillStyle = '#000'; q.fillRect(0, 0, SW, SH); let glow = 'grey';
    if (phase === 'play' || phase === 'fade') { // the tape
      const s = phase === 'play' ? pt : pt + 4; glow = 'red'; const mx = Math.round(W * (W < 340 && H > W * 1.55 ? .24 : .2)), sky = scene.sky, gx = Math.max(0, Math.min(sky.width - SW, mx - 34)), gy = Math.max(0, scene.gate.y - 34 - 78);
      q.drawImage(sky, gx, gy, SW, SH, 0, 0, SW, SH); q.drawImage(scene.near, 0, scene.gate.y - 56, SW, 60, 0, 32, SW, 60); q.drawImage(SPR.snuffer[f], Math.round(112 - s * 15), 18);
      if (s > 1) { const a = card.a, b = card.b; q.drawImage(a, (SW - a.width) >> 1, 5); q.drawImage(b, (SW - b.width) >> 1, 4 + a.height); }
      if (s < .7) snowAt(1 - s); for (let i = 0; i < 2; i++) { const y = Math.round((s * (26 + i * 17) + i * 50) % (SH + 14)) - 10; q.drawImage(scr, 0, Math.max(0, y), SW, 6, i ? -5 : 6, Math.max(0, y), SW, 6); q.globalAlpha = .55; q.drawImage(snow[f], 0, 0, SW, 3, 0, y, SW, 3); q.globalAlpha = 1; } if (s < 2.6) big('Play >', 6, SH - 20, '#e8f4e8'); else snowAt(.06);
    } else if (phase === 'load') { glow = 'blue'; px(q, '#101c8c', 0, 0, SW, SH); if (pt > 1) { snowAt(Math.min(1, (pt - 1) * 2)); } else big('Ch 3', 8, 8, '#8cf0a0'); }
    else {
      if (ch === 3) { glow = 'blue'; px(q, '#101c8c', 0, 0, SW, SH); px(q, '#1626a8', 0, (t * 22) % (SH + 20) - 20, SW, 14); if (phase === 'tune' && t % 1.4 < 1) { text(q, 'Insert tape', (SW - 65) >> 1, 48, '#e8ecff', '#0a1260'); } snowAt(.05); }
      else if (ch === 8) { ['#b0a8a0', '#a89830', '#309898', '#309040', '#983090', '#a03020', '#2838a0'].forEach((c, i) => px(q, c, i * 15.5, 0, 16, 60)); px(q, '#181418', 0, 60, SW, 24); px(q, '#d8d0c8', 22, 60, 22, 24); px(q, '#402058', 44, 60, 22, 24); snowAt(.3); }
      else if (ch === 9) { snowAt(1); q.globalAlpha = .62; q.drawImage(SPR.snuffer[f], 26 + Math.round(Math.sin(t * 2) * 2), 10); q.globalAlpha = 1; px(q, '#ff5a20', 51 + Math.round(Math.sin(t * 2) * 2), 28, 2, 2); px(q, '#ff5a20', 57 + Math.round(Math.sin(t * 2) * 2), 28, 2, 2); snowAt(.22); }
      else if (ch === 2) { glow = 'red'; px(q, '#22070f', 0, 0, SW, SH); for (let y = -22; y < 22; y++) { const w = Math.sqrt(484 - y * y); px(q, y < -4 ? '#c8401c' : '#a43a16', 60 - w, 38 + y, w * 2, 1); } const bx = (t * 22) % 140 - 16, by = 34 + Math.sin(t * 3) * 7; px(q, '#080204', bx, by, 4, 4); for (const s of [-1, 1]) { px(q, '#080204', bx + 2 + s * 5 - 3, by + (f ? -2 : 1), 6, 2); px(q, '#080204', bx + 2 + s * 9 - 2, by + (f ? -4 : 3), 4, 2); } for (let x = 0; x < SW; x++) px(q, '#080204', x, 70 - Math.abs((x * 7) % 13 - 6), 1, 30); snowAt(.22); }
      else if (ch === 5) { glow = 'red'; px(q, f ? '#5c1030' : '#401050', 0, 0, SW, SH); for (let i = 0; i < 6; i++) px(q, f ? '#8c2040' : '#602070', i * 20 + (t * 20 % 20), 0, 8, SH); q.drawImage(SPR.noelle.trick[f], 26, 16); snowAt(.2); }
      else if (ch === 4) { const v = (t * 30) % SH; for (const o of [0, -SH]) { q.drawImage(scene.near, 10, scene.gate.y - 44, SW, SH, 0, v + o, SW, SH); px(q, '#000', 0, v + o - 4, SW, 5); } snowAt(.35); }
      else snowAt(1);
      if (turnT < .22) snowAt(1); if (turnT < 1.6 || (ch !== 3 && t % 5 < 2.2)) big(String(ch), 88, 6, '#8cf0a0');
    }
    q.fillStyle = 'rgba(0,0,0,.26)'; for (let y = 1; y < SH; y += 2) q.fillRect(0, y, SW, 1); // scanlines
    q.fillStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < 16; i++) q.fillRect(8 + i, 6 + i, 22 - i, 1);
    q.fillStyle = '#0a0708'; [9, 6, 4, 3, 2, 2, 1, 1, 1].forEach((n, i) => { for (const y of [i, SH - 1 - i]) { q.fillRect(0, y, n, 1); q.fillRect(SW - n, y, n, 1); } });
    return glow;
  }
  const card = (() => { const a = word('THE LAST', .42), b = word('NOELLE', .7); for (const c of [a, b]) outline(c, [10, 2, 4]); return { a, b }; })();

  function render(g) {
    const glow = screen(), vx = x0 + 8, vy = y0 + 122; g.save();
    if (phase === 'fade' && !calm) { const z = 1 + pt * pt * .5; g.translate(x0 + 67, y0 + 54); g.scale(z, z); g.translate(-x0 - 67, -y0 - 54); }
    g.drawImage(room, 0, 0);
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = (calm ? .2 : .18 + Math.random() * .035) * (turnT < .12 ? .4 : 1); g.drawImage(halos[glow], x0 + 67 - 170, y0 + 60 - 150, 340, 300); g.globalAlpha = .16; dust.forEach(c => g.drawImage(warm, c.x - 34, c.y - 36, 68, 68)); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    // a sagging string of holiday lights, half of them dead
    for (let x = 0, ly = 0; x < W; x++) { const u = (x % 92) / 92, y = Math.round(5 + Math.sin(u * Math.PI) * 11); px(g, '#0c0506', x, y); if (x % 13 === 6) { const i = x / 13 | 0, on = i % 5 !== 2 && (calm || Math.sin(t * 1.3 + i * 2.4) > -.6), k = [['#e24434', '#701018'], ['#ffb45a', '#6a3a18'], ['#c8401c', '#4c180e']][i % 3]; if (on) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = .13; g.drawImage(warm, x - 13, y - 10, 28, 28); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; } px(g, '#1a3018', x, y + 1, 2, 1); px(g, on ? k[0] : k[1], x, y + 2, 2, 3); } }
    dust.forEach((c, i) => { const f = calm ? 0 : Math.floor(t * 7 + i * 2) % 3 - 1; px(g, '#c8401c', c.x - 1, c.y - 7, 3, 6); px(g, '#c8401c', c.x + f, c.y - 10, 1, 4); px(g, '#f8942c', c.x - 1, c.y - 5, 2, 4); px(g, '#ffe8a8', c.x, c.y - 4, 1, 3); });
    g.drawImage(scr, x0 + 13, y0 + 12);
    // channel knob
    const kx = x0 + 153, ky = y0 + 28; disk(g, kx, ky, 11); const a = (CHANNELS.indexOf(ch) - Math.max(0, spin) * 4) * Math.PI / 4 - Math.PI / 2; for (let i = -5; i <= 10; i++) for (const o of [-2, -1, 0, 1, 2]) px(g, Math.abs(o) === 2 ? '#1a1416' : i > 5 && !o ? '#ff6a3a' : o < 0 ? '#c8bcb4' : '#8a7e7a', Math.round(kx + Math.cos(a) * i - Math.sin(a) * o), Math.round(ky + Math.sin(a) * i + Math.cos(a) * o));
    if (phase === 'tune' && ch !== 3 && t % 1.2 < .6) { g.fillStyle = '#ff6a3a'; for (const [x, y, w, h] of [[135, 9, 6, 1], [135, 9, 1, 6], [166, 9, 6, 1], [171, 9, 1, 6], [135, 48, 6, 1], [135, 43, 1, 6], [166, 48, 6, 1], [171, 43, 1, 6]]) g.fillRect(x0 + x, y0 + y, w, h); }
    // the tape, sliding into the slot
    const inn = phase === 'tune' ? 0 : phase === 'push' ? Math.min(1, pt / .55) : 1, ext = Math.round(10 * (1 - inn)) - (nudge > 0 ? Math.round(Math.abs(Math.sin(nudge * 22)) * 3) : 0), sx = vx + 9, sy = vy + 5;
    if (ext > 0) { px(g, '#0a0708', sx + 2, sy + ext + 16, 108, 3); for (let i = 0; i < ext; i++) px(g, i % 3 ? '#231e23' : '#342d34', sx + Math.round((ext - i) * .25), sy + i, 108 - Math.round((ext - i) * .5), 1); }
    if (phase === 'tune' || phase === 'push') g.drawImage(tape, sx, sy + ext); if (phase === 'push') { const d = Math.max(0, (pt - .5) / .3); px(g, '#120d10', sx - 1, sy, 110, Math.round(17 * Math.min(1, d))); } else if (phase !== 'tune') { px(g, '#1c1619', sx - 1, sy, 110, 17); px(g, '#3c3438', sx - 1, sy, 110, 1); px(g, '#0c090b', sx - 1, sy + 13, 110, 1); }
    if (phase === 'tune' && ch === 3 && t % 1.2 < .6) { g.fillStyle = '#ffb45a'; g.fillRect(sx - 2, sy + ext - 1, 112, 1); g.fillRect(sx - 2, sy + ext + 16, 112, 1); g.fillRect(sx - 2, sy + ext - 1, 1, 18); g.fillRect(sx + 109, sy + ext - 1, 1, 18); }
    const clock = phase === 'tune' ? (t % 1 < .55 ? '12:00' : '') : phase === 'push' ? '--' : phase === 'load' ? 'Load' : 'Play'; text(g, clock, vx + 142 - (textW(clock) >> 1), vy + 7, '#ff6a3a', '#3a0c08');
    if (phase === 'play' || phase === 'fade') px(g, '#ff3a20', vx + 125, vy + 29, 2, 2);
    g.restore();
    const msg = phase !== 'tune' ? '' : noteT > 0 ? note : ch === 3 ? 'Push the tape in' : 'Turn to channel 3'; if (msg) text(g, msg, (W - textW(msg)) >> 1, Math.min(H - 12, y0 + (H > 330 ? 202 : 174)), '#ffb45a');
    if (phase === 'fade') { g.globalAlpha = Math.min(1, Math.ceil(pt / 1.3 * 8) / 8); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  }

  // ---------- doing things
  const go = p => { phase = p; pt = 0; }, tell = s => { document.getElementById('status').textContent = s; };
  const level = () => phase === 'tune' ? ({ 3: .03, 2: .3, 5: .3, 8: .35, 4: .5 }[ch] || 1) : phase === 'push' ? .03 : phase === 'load' ? (pt > 1 ? .5 : .03) : phase === 'play' ? Math.max(.07, .5 - pt) : .04;
  function turn() { if (phase !== 'tune') return; ch = CHANNELS[(CHANNELS.indexOf(ch) + 1) % 8]; turnT = 0; spin = .25; noteT = 0; Sound.play('knob', .4); tell('Channel ' + ch); }
  function push() { if (phase !== 'tune') return; if (ch !== 3) { nudge = .3; note = 'Needs channel 3 first'; noteT = 2; Sound.play('deny'); tell(note); return; } go('push'); Sound.play('tape'); tell('Tape loading'); }
  const on = (x, y) => x > x0 + 129 && x < x0 + 180 && y > y0 && y < y0 + 72 ? 'knob' : x > x0 + 2 && x < x0 + 178 && y > y0 + 116 && y < y0 + 166 ? 'tape' : null;
  return {
    get active() { return active; }, get state() { return { ch, phase, knob: [x0 + 153, y0 + 28], tape: [x0 + 60, y0 + 138] }; }, resize, render,
    hot: (x, y) => phase === 'tune' && !!on(x, y), tap(x, y) { const o = on(x, y); if (o === 'knob') turn(); else if (o === 'tape') push(); },
    key(k) { if (k === ' ' || k === 'enter') ch === 3 ? push() : turn(); else if (k.startsWith('arrow')) turn(); else return false; return true; },
    update(dt) {
      t += dt; pt += dt; turnT += dt; spin = Math.max(0, spin - dt * 3); nudge = Math.max(0, nudge - dt); noteT -= dt; Sound.tv(level(), phase === 'tune' && ch === 8 ? 1 : 0);
      if (phase === 'push' && pt > .85) { go('load'); Sound.play('reel'); } else if (phase === 'load' && pt > 1.6) { go('play'); Sound.scene('tape'); } else if (phase === 'play' && pt > 4) go('fade'); else if (phase === 'fade' && pt > 1.5) { active = false; Sound.tv(0, 0); Sound.scene('game'); tell('The game has started. Night 1.'); }
    }
  };
})();
