// The backdrop, painted once per resize as three layers that scroll at different speeds:
// sky (still), far (towers and treeline, half speed) and near (fence, ivy wall, graves, ground).
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const dith = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + .5) / 16;
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

function paintScene(W, H, floor, small, WW) {
  const MW = W + Math.round((WW - W) * .5), layers = [mk(W, H), mk(MW, H), mk(WW, H)], cx = layers.map(c => c.getContext('2d', { willReadFrequently: true }));
  let g = cx[0]; const r = rng(1984), px = (col, x, y, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x | 0, y | 0, w | 0, h | 0); };
  const lights = [];
  // sky, with the eclipse corona
  const sky = ['#08020a', '#12040c', '#22070f', '#3a0c12', '#581412', '#7c2212', '#a43a16'].map(hex);
  const mx = Math.round(W * (small ? .24 : .2)), my = Math.round(floor * (small ? .56 : .59)), mr = small ? 19 : 18;
  const im = g.createImageData(W, floor + 2);
  for (let y = 0; y < floor + 2; y++) for (let x = 0; x < W; x++) {
    const dist = Math.hypot(x - mx, y - my);
    let v = Math.pow(y / floor, 1.7) * 3.6 + Math.max(0, 1 - (dist - mr) / 52) * 2.6 + Math.sin(x * .045 + Math.sin(y * .16) * 2 + y * .07) * .35;
    v = Math.max(0, Math.min(5.99, v)); const k = sky[Math.floor(v) + (v % 1 > dith(x, y) ? 1 : 0)], i = (y * W + x) * 4;
    im.data[i] = k[0]; im.data[i + 1] = k[1]; im.data[i + 2] = k[2]; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  for (let i = 0; i < W * floor / 700; i++) { const x = r() * W, y = r() * floor * .6; if (Math.hypot(x - mx, y - my) > mr + 24) px(r() > .7 ? '#d88a6a' : '#6a2c2a', x, y); }
  for (let y = -mr - 4; y <= mr + 4; y++) for (let x = -mr - 4; x <= mr + 4; x++) {
    const d = Math.hypot(x, y); if (d < mr) px('#070205', mx + x, my + y); else if (d < mr + 1.4) px('#ffdc9a', mx + x, my + y); else if (d < mr + 2.6) px('#f07828', mx + x, my + y); else if (d < mr + 4 && dith(x + 64, y + 64) < .55) px('#c8401c', mx + x, my + y);
  }
  px('#fff4d0', mx + mr * .7 - 1, my - mr * .72 - 1, 3, 3); px('#ffdc9a', mx + mr * .7 - 3, my - mr * .72, 7, 1); px('#ffdc9a', mx + mr * .7, my - mr * .72 - 3, 1, 7);
  // far treeline
  g = cx[1];
  for (let x = 0; x < MW; x++) { const h = 14 + Math.sin(x * .09) * 4 + Math.abs(((x * 7) % 11) - 5) * 1.6 + r() * 3; px('#180609', x, floor - 22 - h, 1, h + 24); }

  const wallH = small ? 34 : 30, wy = floor - wallH, ivy = ['#3c1410', '#642014', '#8c3416', '#3a3414', '#a8541c'], stone = ['#2a1416', '#3a1c1b', '#4a2721', '#5e3528', '#140809'];
  const blocks = (x0, y0, w, h, bh, inside = () => true, light = 0) => {
    px(stone[4], x0, y0, 0, 0);
    for (let y = y0, row = 0; y < y0 + h; y += bh, row++) for (let x = x0 - (row % 2 ? 5 : 0) - r() * 4; x < x0 + w;) {
      const bw = 7 + r() * 8 | 0, k = Math.min(3, (r() * 2.6 | 0) + (r() < light ? 1 : 0));
      for (let yy = y; yy < Math.min(y + bh, y0 + h); yy++) for (let xx = Math.ceil(x); xx < x + bw; xx++) {
        if (xx < x0 || xx >= x0 + w || !inside(xx, yy)) continue;
        const ed = yy === y + bh - 1 || xx >= x + bw - 1, hi = yy === y || xx === Math.ceil(x);
        px(ed ? stone[4] : hi ? stone[Math.min(3, k + 1)] : stone[k], xx, yy); if (!ed && r() < .04) px(stone[Math.max(0, k - 1)], xx, yy);
      }
      x += bw;
    }
  };
  // towers
  const tower = (tx) => {
  const tw = small ? 62 : 74, th = small ? floor * .5 : Math.min(floor * .5, 112), tyy = Math.round(floor - wallH - th + 14);
  const win = [[tx + tw * .2 | 0, tyy + 17, 11, 20], [tx + tw * .6 | 0, tyy + 20, 15, 18]];
  blocks(tx, tyy, tw, floor - tyy, 6, (x, y) => {
    const t = (y - tyy); if (t < 9 && ((x - tx) % 14) > 8 ) return false; // battlements
    if (t < 4 + Math.abs(Math.sin(x * .6)) * 5 && x > tx + tw * .62) return false; // crumbled side
    const taper = Math.max(0, 5 - t / 12); if (t > 12 && (x < tx + 4 - taper * .4 || x > tx + tw - 5)) return false;
    return true;
  }, .5);
  win.forEach(([x, y, w, h], i) => { for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) { if (i === 0 && yy < w / 2 && Math.hypot(xx - w / 2 + .5, yy - w / 2) > w / 2) continue; px(i ? (dith(x + xx, y + yy) < .45 ? '#581412' : '#3a0c12') : '#070205', x + xx, y + yy); } px(stone[3], x - 2, y + h, w + 4, 2); px(stone[4], x - 2, y + h + 2, w + 4, 1); });
  // tower shading on the side away from the eclipse
  for (let y = tyy; y < floor; y++) for (let x = tx + tw * .55 | 0; x < tx + tw; x++) { const a = (x - tx - tw * .5) / (tw * .62); const q = g.getImageData(x, y, 1, 1).data; if (q[3] && dith(x, y) < a * .8 && q[0] < 110 && y > tyy + 12) px('#12070a', x, y); }
  for (let i = 0; i < 46; i++) { const x = tx + r() * tw * .7, y = floor - wallH - 22 + r() * 24; px(ivy[r() * 5 | 0], x, y, 2 + r() * 2, 2); }
  return { x: win[0][0] + 5, y: win[0][1] + 9 };
  };
  const window = tower(Math.round(W * (small ? .68 : .74) - (small ? 31 : 37)));
  for (let x = W * 1.45; x < MW - 40; x += W * .9) tower(Math.round(x));
  g = cx[2]; W = WW; // everything from here on is the near layer, as wide as the world
  // iron fence, then the wall in front
  for (let x = 2; x < W; x += 7) { px('#0c0406', x, wy - 17, 2, 18); px('#0c0406', x - 1, wy - 18, 4, 1); px('#0c0406', x, wy - 20, 2, 2); px('#4a1a16', x, wy - 16, 1, 14); }
  for (let x = 0; x < W; x++) { px('#0c0406', x, wy - 13, 1, 2); px('#0c0406', x, wy - 4, 1, 2); }
  blocks(0, wy, W, wallH, 7, undefined, .2);
  for (let x = 0; x < W; x += 12) { px(stone[2], x, wy - 2, 11, 3); px(stone[3], x, wy - 2, 11, 1); }
  // niches with candles that never go out
  const nn = Math.max(2, Math.round(W / 110)); for (let i = 0; i < nn; i++) { const x = Math.round((i + .5) * W / nn + (r() - .5) * 24), y = wy + 9; px('#070205', x - 5, y + 2, 11, 14); px('#070205', x - 4, y, 9, 2); px(stone[3], x - 7, y + 16, 15, 2); px('#d8c3a0', x - 1, y + 10, 3, 6); px('#a07a58', x + 1, y + 10, 1, 6); lights.push({ x, y: y + 10 }); }
  // ivy
  for (let v = 0; v < W / 9; v++) { let x = r() * W, y = wy - 3; if (lights.some(l => Math.abs(l.x - x) < 11)) continue; const n = 8 + r() * wallH * 1.1; for (let i = 0; i < n; i++) { y += r() * 1.3; x += (r() - .5) * 2.4; if (y > floor - 3) break; px('#1c0a0a', x, y); if (r() < .75) { const k = ivy[r() * 5 | 0], a = x + (r() - .5) * 6; px(k, a, y, 2, 2); px(ivy[0], a + 1, y + 1); } } }

  // ground
  const gr = ['#1c0b0b', '#2a1110', '#3a1a14', '#4c2418'].map(hex), gi = g.createImageData(W, H - floor);
  for (let y = 0; y < H - floor; y++) for (let x = 0; x < W; x++) {
    const sc = 1 + y / (H - floor), v = Math.max(0, Math.min(2.99, 1.3 + Math.sin(x * .05 / sc + y * .11) * .7 + Math.sin(x * .13 - y * .23) * .4 - (y < 5 ? (5 - y) * .3 : 0)));
    const k = gr[Math.floor(v) + (v % 1 > dith(x, y) ? 1 : 0)], i = (y * W + x) * 4; gi.data[i] = k[0]; gi.data[i + 1] = k[1]; gi.data[i + 2] = k[2]; gi.data[i + 3] = 255;
  }
  g.putImageData(gi, 0, floor);
  // flagstones
  for (let i = 0; i < W * (H - floor) / 2600; i++) { const y = floor + 10 + r() * (H - floor - 16), x = r() * W, w = 14 + r() * 14 | 0, h = 5 + r() * 4 | 0; px('#140809', x - 1, y + 1, w + 2, h); px('#4a2a22', x, y, w, h - 1); px('#6a4030', x + 1, y, w - 2, 1); px('#38201c', x + w * .4, y + 2, w * .6 - 1, h - 3); }
  // leaves and twigs
  const leaf = ['#6a2414', '#8c3a18', '#a8541c', '#4c180e', '#c06a28', '#54101a'];
  for (let i = 0; i < W * (H - floor) / 46; i++) { const y = floor + 2 + r() * (H - floor), x = r() * W, k = leaf[r() * 6 | 0]; px(k, x, y, 2, 1); if (r() < .6) px(k, x + 1, y + 1); if (r() < .3) px('#160707', x, y + 1); }
  for (let i = 0; i < W / 14; i++) { let x = r() * W, y = floor + 8 + r() * (H - floor - 10); for (let j = 0; j < 8 + r() * 8; j++) { px('#160808', x, y, 2, 1); px('#5a3424', x, y - 1); x += 1; if (r() < .3) y += r() < .5 ? 1 : -1; } }
  // bare tree
  const V = layers[0].width, trX = small ? 4 : Math.round(V * .045), tree = (x, y, a, l, w, n) => { for (let i = 0; i < l; i++) { x += Math.cos(a); y += Math.sin(a); a += (r() - .5) * .2; const q = Math.max(1, w * (1 - i / l * .45)); px('#0e0506', x - q / 2, y, q + 1, 1.5); if (q > 2) px('#5a2418', x + q / 2 - 1, y, 1, 1); } if (n) for (let k = 0; k < (n > 2 ? 3 : 2); k++) tree(x, y, a + (k - .7) * .65 + (r() - .5) * .4, l * (.55 + r() * .25), w * .52, n - 1); };
  for (let x = trX, i = 0; x < W - 130; x += V * (.95 + r() * .4), i++) tree(x, floor + 9, i ? -1.75 + r() * .5 : -1.48, floor * (small ? .3 : .38) * (i ? .7 + r() * .3 : 1), small ? 9 : 11, 4);
  // headstones against the wall
  const stones = []; for (let v = 0; v * V < W - 150; v++) (small ? [.4, .9] : [.3, .52, .93]).forEach(f => stones.push(Math.round((v + f) * V + (v ? (r() - .5) * 40 : 0))));
  stones.filter(x => x < W - 110).forEach((x, i) => { const y = floor + 7 + i % 2 * 3, h = 19 - i % 3 * 2, w = 15; for (let yy = 0; yy < h; yy++) { const ins = yy < 4 ? [5, 3, 1, 1][yy] : 0; px('#0c0506', x + ins - 1, y - h + yy, w - ins * 2 + 2, 1); px('#54403c', x + ins, y - h + yy, w - ins * 2, 1); px('#80645a', x + ins, y - h + yy, 2, 1); px('#36262a', x + w - ins - 3, y - h + yy, 3, 1); } px('#2a1a1c', x + 6, y - h + 5, 2, 8); px('#2a1a1c', x + 4, y - h + 7, 6, 2); px('#0c0506', x - 2, y, w + 4, 1); });
  return { sky: layers[0], far: layers[1], near: layers[2], lights: lights.filter(l => l.x < W - 90 || l.x > W - 22), window, gate: { x: W - 54, y: floor } };
}

// Title lettering: blade-shaped polygons on a 20x28 grid, so it stays crisp pixels at any size.
const GLYPH = {
  T: [[0,2,20,0,18,7,13,6,12,21,10,28,8,21,7,6,1,9]],
  H: [[1,0,7,1,6,21,4,28,1,22],[14,1,20,0,19,22,16,28,14,21],[5,12,15,10,15,15,5,16]],
  E: [[1,1,7,1,7,27,2,28],[6,1,19,0,16,6,6,6],[6,12,16,10,14,15,6,16],[6,22,20,20,17,27,6,27]],
  L: [[1,0,7,1,7,27,2,28],[6,22,20,19,17,27,6,27]],
  A: [[10,0,13,1,20,24,19,28,14,23,13,20,7,20,6,23,2,28,0,25], [10.5,7,12,15,8.5,15]],
  S: [[19,0,17,8,13,5,9,5,7,8,9,10,16,13,19,17,18,23,13,27,6,27,0,28,2,19,6,22,11,22,13,20,12,18,5,14,2,10,3,4,8,1]],
  N: [[1,1,6,1,6,21,4,28,1,22],[1,1,6,0,20,23,19,28,14,25,4,9],[14,2,18,0,20,3,20,24,14,17]],
  O: [[10,0,16,3,20,9,20,19,16,25,10,28,4,25,0,19,0,9,5,3],[10,5,13,8,14,12,14,17,12,21,10,23,7,20,6,16,6,11,8,7]]
};
const inPoly = (p, x, y) => { let o = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > y) !== (p[j + 1] > y) && x < (p[j] - p[i]) * (y - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) o = !o; return o; };
function word(s, k) {
  const adv = 22.5 * k, w = Math.ceil(s.split('').reduce((a, ch) => a + (ch === ' ' ? adv * .5 : adv), 0)) + 4, h = Math.ceil(28 * k) + 6, c = mk(w, h), g = c.getContext('2d', { willReadFrequently: true }); let ox = 3;
  const ramp = ['#e8642c', '#e0401c', '#c82018', '#a41418', '#7c0c14', '#540810'];
  for (const ch of s) { if (ch === ' ') { ox += adv * .5; continue; }
    const P = GLYPH[ch], hole = ch === 'A' || ch === 'O';
    for (let y = 0; y < 28 * k; y++) for (let x = 0; x < 20 * k; x++) {
      const gx = (x + .5) / k, gy = (y + .5) / k; if (hole ? !(inPoly(P[0], gx, gy) && !inPoly(P[1], gx, gy)) : !P.some(p => inPoly(p, gx, gy))) continue;
      const v = Math.min(4.99, gy / 28 * 5); g.fillStyle = ramp[Math.floor(v) + (v % 1 > dith(x, y) ? 1 : 0)]; g.fillRect(Math.round(ox) + x, 2 + y, 1, 1);
    } ox += adv; }
  // rusted highlight on upper-left edges
  const im = g.getImageData(0, 0, w, h), a = im.data, on = (x, y) => x >= 0 && y >= 0 && a[(y * w + x) * 4 + 3] > 0, hi = [];
  for (let y = 0; y < h * .62; y++) for (let x = 0; x < w; x++) if (on(x, y) && !on(x, y - 1)) hi.push([x, y]);
  g.fillStyle = '#ffb45a'; hi.forEach(([x, y]) => g.fillRect(x, y, 1, 1));
  return c;
}
function makeTitle(W, small) {
  const k2 = Math.min(1.75, (W - 14) / 139) * (small ? 1 : .94), kk = small ? k2 : Math.min(k2, 1.15), one = !small;
  const a = word(one ? 'THE LAST NOELLE' : 'THE LAST', one ? Math.min(1.12, (W - 24) / 320) : kk * .72), b = one ? null : word('NOELLE', kk);
  const w = Math.max(a.width, b ? b.width : 0) + 4, h = a.height + (b ? b.height - 2 : 0) + 4, c = mk(w, h), g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(a, (w - a.width) >> 1, 2); if (b) g.drawImage(b, (w - b.width) >> 1, a.height);
  outline(c, [60, 8, 12]); outline(c, [6, 1, 3]);
  // drips start where the lettering ends
  const d = g.getImageData(0, 0, w, h).data, r = rng(13), drips = [];
  for (let i = 0; i < 400 && drips.length < (one ? 13 : 9); i++) { const x = 3 + r() * (w - 6) | 0; if (drips.some(q => Math.abs(q.x - x) < 8)) continue; for (let y = h - 3; y > h * .4; y--) { const o = (y * w + x) * 4; if (d[o + 3] && d[o] > 70) { drips.push({ x, y, l: 3 + r() * 11, s: r() * 9 }); break; } } }
  return { canvas: c, drips };
}
