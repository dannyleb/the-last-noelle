(() => {
  const cv = document.getElementById('game'), g = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W, H, scale, floor, small, scene, title, dark, dg, t = 0, last = 0, moved = false, hintT = 0, flash = 0, blackout = 0, pulse = 0;
  const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const actor = (id, name, kind, fx, fy, owner) => ({ id, name, kind, fx, fy, owner, x: 0, y: 0, face: 1, mode: 'idle', at: 0, trick: 0, held: false, walking: 0, say: '', sayT: 0, rest: 0, sniff: 0 });
  const noelle = actor('noelle', 'Noelle', 'human', .36, .42), ben = actor('ben', 'Ben', 'human', .66, .5);
  const pen = actor('pen', 'Pen', 'dog', .2, .7, noelle), arch = actor('arch', 'Arch', 'dog', .82, .78, ben);
  const cast = [noelle, ben, pen, arch]; ben.face = -1; arch.face = -1;
  const foe = { on: false, x: 0, y: 0, face: 1, wait: 16, target: null, work: 0, left: 0, fade: 0, leaving: false };
  let candles = [], bits = [], selected = null, celebrated = false;
  const drags = new Map(), keys = new Set();

  // ---------- light: banded, dithered discs, as a 16-bit console would fake them
  const disc = (r, bands, rgb) => { const c = mk(r * 2, r * 2), q = c.getContext('2d'), im = q.createImageData(r * 2, r * 2); for (let y = 0; y < r * 2; y++) for (let x = 0; x < r * 2; x++) { const d = Math.hypot(x - r + .5, (y - r + .5) * 1.25) / r, v = clamp((1 - d) * 1.35, 0, 1) * bands, k = Math.min(bands, Math.floor(v) + (v % 1 > dith(x, y) ? 1 : 0)), i = (y * r * 2 + x) * 4; im.data[i] = rgb[0]; im.data[i + 1] = rgb[1]; im.data[i + 2] = rgb[2]; im.data[i + 3] = k / bands * 255; } q.putImageData(im, 0, 0); return c; };
  const cut = [44, 47, 50].map(r => disc(r, 5, [0, 0, 0])), cutS = disc(34, 4, [0, 0, 0]), glow = [34, 36, 38].map(r => disc(r, 5, [255, 110, 30]));

  function placeCandles() {
    const n = clamp(Math.round(W * (H - floor) / 4300), 9, 16), old = candles; candles = [];
    for (let tries = 0; tries < 3000 && candles.length < n; tries++) {
      const x = rnd(12, W - 12), y = rnd(floor + 14, H - 14), need = tries < 1500 ? 34 : 22;
      if (x > W - 46 && y > H - 40) continue; // keep clear of the sound button
      if (candles.some(c => Math.hypot(c.x - x, (c.y - y) * 1.5) < need)) continue;
      candles.push({ x: x | 0, y: y | 0, h: [6, 9, 13][Math.random() * 3 | 0], lit: old[candles.length] ? old[candles.length].lit : Math.random() < .7, p: Math.random() * 9, cool: 0 });
    }
  }
  function resize() {
    const dpr = window.devicePixelRatio || 1, dw = Math.round(innerWidth * dpr), dh = Math.round(innerHeight * dpr); if (!dw || !dh) return;
    const keep = W ? cast.map(a => [a.x / W, (a.y - floor) / (H - floor)]) : null;
    const oldW = W, oldH = H, oldF = floor;
    scale = Math.max(1, Math.floor(Math.min(dw / 190, dh / 230))); W = Math.ceil(dw / scale); H = Math.ceil(dh / scale); small = W < 340 && H > W * 1.55; // tall phone layout
    if (W === oldW && H === oldH) return;
    cv.width = W; cv.height = H; g.imageSmoothingEnabled = false;
    floor = Math.round(H * (small ? .5 : .56)); scene = paintScene(W, H, floor, small); title = makeTitle(W, small); dark = mk(W, H); dg = dark.getContext('2d');
    cast.forEach((a, i) => { const [x, y] = keep ? keep[i] : [a.fx, a.fy]; a.x = x * W; a.y = floor + y * (H - floor); bound(a); });
    if (W === oldW) candles.forEach(c => c.y = Math.round(floor + (c.y - oldF) * (H - floor) / (oldH - oldF))); else placeCandles(); // keep candles put when only the height changes
    foe.on = false; foe.fade = 0;
  }
  const bound = a => { a.x = clamp(a.x, 14, W - 14); a.y = clamp(a.y, floor + 8, H - 5); };
  const say = (a, s, d = 1.6) => { a.say = s; a.sayT = d; };
  const puff = (x, y, n, cols, sp = 22, up = 18) => { for (let i = 0; i < n; i++) bits.push({ x, y, vx: rnd(-sp, sp), vy: rnd(-up - sp, -up + sp * .3), life: rnd(.4, 1.1), c: cols[Math.random() * cols.length | 0], s: Math.random() < .4 ? 2 : 1, g: 20 }); };
  const heart = a => bits.push({ x: a.x + rnd(-5, 5), y: a.y - (a.kind === 'dog' ? 32 : 54), vx: 0, vy: -12, life: 1.4, heart: 1, g: 0 });

  function light(c) { if (c.lit) return; c.lit = true; c.cool = 1; puff(c.x, c.y - c.h - 2, 6, ['#ffdc9a', '#f07828', '#c8401c']); Sound.play('light'); if (candles.every(k => k.lit) && !celebrated) { celebrated = true; pulse = 4; Sound.play('win'); } }
  function snuff(c) { if (!c.lit) return; c.lit = false; c.cool = 1; celebrated = false; puff(c.x, c.y - c.h - 3, 5, ['#6a5058', '#8a6a68'], 6, 12); Sound.play('out'); if (candles.every(k => !k.lit)) { blackout = 2.2; Sound.play('dark'); } }

  const lines = { noelle: ['Encore!', 'Louder!', 'Two necks!'], ben: ['Lovefool', 'Valentine?', 'Gorgeous'], pen: ['Woof!', 'Bork', 'Awoo'], arch: ['Yip yip!', 'Arf!', 'Snack?'] };
  function trick(a) { a.trick = a.kind === 'dog' ? .7 : 2; say(a, lines[a.id][Math.random() * 3 | 0]); Sound.play({ noelle: 'riff', ben: 'shades', pen: 'bark', arch: 'yip' }[a.id]); if (a.kind === 'dog') { a.rest = 0; heart(a); } }

  // ---------- input: each finger can carry someone
  const at = e => { const b = cv.getBoundingClientRect(); return { x: (e.clientX - b.left) * W / b.width, y: (e.clientY - b.top) * H / b.height }; };
  function pick(p) {
    let best = null, bd = 1e9;
    for (const a of cast) { if (a.held) continue; const hh = a.kind === 'dog' ? 28 : 50, hw = a.kind === 'dog' ? 15 : 13, dx = Math.max(0, Math.abs(p.x - a.x) - hw), dy = Math.max(0, a.y - hh - p.y, p.y - a.y), d = Math.hypot(dx, dy) * 100 + Math.hypot(p.x - a.x, p.y - a.y + hh / 2) - a.y * .01; if (Math.hypot(dx, dy) < 9 && d < bd) { bd = d; best = a; } }
    return best;
  }
  const pickCandle = p => candles.find(c => Math.abs(c.x - p.x) < 10 && p.y > c.y - c.h - 14 && p.y < c.y + 8);
  cv.addEventListener('pointerdown', e => {
    if (e.button) return; const p = at(e), a = pick(p); e.preventDefault(); cv.classList.remove('kb'); cv.focus({ preventScroll: true });
    if (a) { cv.setPointerCapture(e.pointerId); drags.set(e.pointerId, { a, ox: a.x - p.x, oy: a.y - p.y, sx: e.clientX, sy: e.clientY, x: a.x, y: a.y, far: false, t0: t }); a.held = true; a.trick = 0; selected = null; }
    else { const c = pickCandle(p); if (c) c.lit ? snuff(c) : light(c); }
  });
  cv.addEventListener('pointermove', e => {
    const d = drags.get(e.pointerId), p = at(e);
    if (d) { if (!d.far && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 6) { d.far = true; moved = true; Sound.play('grab'); } if (d.far) { d.x = p.x + d.ox; d.y = p.y + d.oy; } }
    else if (e.pointerType === 'mouse') cv.style.cursor = pick(p) ? 'grab' : pickCandle(p) ? 'pointer' : 'default';
    if (d) cv.style.cursor = 'grabbing';
  });
  const drop = e => { const d = drags.get(e.pointerId); if (!d) return; drags.delete(e.pointerId); d.a.held = false; d.a.rest = 0; cv.style.cursor = 'grab'; if (d.far) { puff(d.a.x, d.a.y, 5, ['#8c3a18', '#6a2414'], 16, 8); Sound.play('drop'); } else if (e.type === 'pointerup') trick(d.a); };
  cv.addEventListener('pointerup', drop); cv.addEventListener('pointercancel', drop); cv.addEventListener('contextmenu', e => e.preventDefault());
  const dirs = { arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0], arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1] };
  cv.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase(); cv.classList.add('kb');
    if ('1234'.includes(k)) { selected = cast[k - 1]; say(selected, selected.name); } else if (dirs[k]) { selected = selected || noelle; keys.add(k); moved = true; } else if (k === ' ' || k === 'enter') { if (!e.repeat) trick(selected = selected || noelle); } else return; e.preventDefault();
  });
  cv.addEventListener('blur', () => cv.classList.remove('kb'));
  addEventListener('keyup', e => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => keys.clear());

  // ---------- simulation
  function go(a, tx, ty, sp, dt) { const dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy); if (d < .5) return 0; const m = Math.min(d, sp * dt); a.x += dx / d * m; a.y += dy / d * m; if (Math.abs(dx) > 2) a.face = Math.sign(dx); return m; }
  function update(dt) {
    t += dt; if (moved) hintT += dt; flash = Math.max(0, flash - dt * 2.2); pulse = Math.max(0, pulse - dt); if (blackout) { blackout -= dt; if (blackout <= 0) { blackout = 0; foe.on = false; foe.wait = 14; [...candles].sort(() => Math.random() - .5).slice(0, 4).forEach(light); } }
    for (const d of drags.values()) if (d.far) { const a = d.a, px = a.x; a.x += (d.x - a.x) * Math.min(1, dt * 18); a.y += (d.y - a.y) * Math.min(1, dt * 18); bound(a); if (Math.abs(a.x - px) > .4) a.face = Math.sign(a.x - px); }
    for (const a of cast) {
      a.sayT -= dt; a.trick = Math.max(0, a.trick - dt); a.walking = Math.max(0, a.walking - dt); a.rest += dt;
      if (a.trick && a === noelle && Math.random() < dt * 6) bits.push({ x: a.x + rnd(-12, 16), y: a.y - 34, vx: rnd(-8, 8), vy: -24, life: 1, note: 1, g: 0 });
      if (a === selected && keys.size) { let x = 0, y = 0; keys.forEach(k => { x += dirs[k][0]; y += dirs[k][1]; }); if (x || y) { go(a, a.x + x * 9, a.y + y * 9, 78, dt); bound(a); a.walking = .1; a.rest = 0; a.trick = 0; } }
      else if (a.kind === 'dog' && !a.held && !a.trick) { // trot after your person, otherwise sit, sniff, wag
        const o = a.owner, side = a === pen ? -1 : 1, tx = clamp(o.x + side * 27, 16, W - 16), ty = clamp(o.y + (a === pen ? 7 : 11), floor + 9, H - 5), d = Math.hypot(tx - a.x, ty - a.y);
        if (d > 34) a.follow = true; if (a.follow) { go(a, tx, ty, clamp(d * 2, 46, 150), dt); a.walking = .1; a.rest = 0; if (d < 4) { a.follow = false; a.face = -side; } }
        else if (a.rest > 5 && Math.random() < dt * .2) { a.sniff = 1.6; a.rest = 1; } a.sniff = Math.max(0, a.sniff - dt);
        if (foe.on && foe.fade > .6 && Math.hypot(foe.x - a.x, foe.y - a.y) < 110 && !a.follow) { a.face = Math.sign(foe.x - a.x) || 1; if (Math.random() < dt * .5) { say(a, a === pen ? 'Grrr' : 'Arf!', 1); Sound.play(a === pen ? 'bark' : 'yip'); } }
      }
      for (const c of candles) if (!c.lit && c.cool <= 0 && Math.hypot(c.x - a.x, (c.y - a.y) * 1.3) < 15 && (a.held || a.walking)) light(c);
    }
    if (!noelle.held && !ben.held && Math.hypot(noelle.x - ben.x, noelle.y - ben.y) < 34 && Math.random() < dt * .7) heart(Math.random() < .5 ? noelle : ben);
    for (const c of candles) c.cool -= dt;
    // the snuffer
    if (!foe.on && !blackout) { foe.wait -= dt; if (foe.wait <= 0 && candles.some(c => c.lit)) { const s = Math.random() < .5 ? -1 : 1; Object.assign(foe, { on: true, leaving: false, fade: 0, left: 3, target: null, work: 0, x: s < 0 ? 16 : W - 16, y: rnd(floor + 14, floor + (H - floor) * .5), face: -s }); if (!calm) flash = .7; Sound.play('arrive'); } }
    else if (foe.on && !blackout) {
      foe.fade = clamp(foe.fade + (foe.leaving ? -dt : dt) * .9, 0, 1); if (foe.leaving && !foe.fade) { foe.on = false; foe.wait = rnd(14, 24); }
      if (!foe.leaving && foe.fade > .9) {
        if (!foe.target || !foe.target.lit) { foe.work = 0; foe.target = foe.left > 0 ? candles.filter(c => c.lit).sort((a, b) => Math.hypot(a.x - foe.x, a.y - foe.y) - Math.hypot(b.x - foe.x, b.y - foe.y))[0] : null; if (!foe.target) foe.leaving = true; }
        else { const c = foe.target, sd = foe.x < c.x ? -1 : 1, tx = c.x + sd * 25; if (Math.hypot(tx - foe.x, c.y + 1 - foe.y) > 1.5) go(foe, tx, c.y + 1, 20, dt); else { foe.face = -sd; foe.work += dt; if (foe.work > .9) { snuff(c); foe.left--; foe.target = null; } } }
        for (const a of cast) if ((a.held || a === selected) && Math.hypot(a.x - foe.x, a.y - foe.y) < 24) { puff(foe.x, foe.y - 30, 34, ['#5c181a', '#3a0e12', '#22080c', '#ff5a20'], 46, 20); foe.on = false; foe.wait = rnd(16, 26); Sound.play('poof'); foe.seen = true; say(a.owner || a, a.owner ? 'Good dog!' : 'Not tonight', 1.8); break; }
      }
    }
    if (!calm && Math.random() < dt * 2.2) bits.push({ x: rnd(0, W), y: rnd(0, floor), vx: rnd(6, 18), vy: rnd(8, 16), life: 7, c: ['#8c3a18', '#a8541c', '#6a2414'][Math.random() * 3 | 0], s: 2, g: 0, sway: rnd(0, 6) });
    for (const b of bits) { b.x += (b.vx + (b.sway ? Math.sin(t * 3 + b.sway) * 14 : 0)) * dt; b.y += b.vy * dt; b.vy += b.g * dt; b.life -= dt; } bits = bits.filter(b => b.life > 0 && b.y < H);
  }

  // ---------- drawing
  const draw = (img, x, y, ax, ay, flip) => { x = Math.round(x); y = Math.round(y); if (flip) { g.save(); g.translate(x, 0); g.scale(-1, 1); g.drawImage(img, -ax, y - ay); g.restore(); } else g.drawImage(img, x - ax, y - ay); };
  const shadow = (x, y, w) => { g.fillStyle = 'rgba(4,1,3,.6)'; x = Math.round(x); y = Math.round(y); g.fillRect(x - w, y - 1, w * 2, 3); g.fillRect(x - w + 3, y - 2, w * 2 - 6, 5); };
  function flame(x, y, p, big = 1) {
    const f = calm ? 0 : Math.floor(t * 7 + p) % 4, l = [0, 1, 0, -1][f], h = [8, 9, 8, 7][f] + big * 2;
    g.fillStyle = '#c8401c'; g.fillRect(x - 2, y - h + 4, 5, h - 5); g.fillRect(x - 1, y - h + 2, 3, h - 2); g.fillRect(x + l, y - h - 1, 1, 4);
    g.fillStyle = '#f8942c'; g.fillRect(x - 1, y - h + 4, 3, h - 5); g.fillRect(x, y - h + 2, 1, 2); g.fillStyle = '#ffe8a8'; g.fillRect(x, y - h + 6, 1, h - 7); g.fillRect(x - 1, y - 4, 3, 2);
  }
  function drawCandle(c) {
    const { x, y, h } = c; shadow(x, y, 5); g.fillStyle = '#0c0405'; g.fillRect(x - 3, y - h - 1, 7, h + 2); g.fillStyle = '#b89878'; g.fillRect(x - 2, y - h, 5, h); g.fillStyle = '#ecdcb8'; g.fillRect(x - 2, y - h, 2, h); g.fillStyle = '#7c5844'; g.fillRect(x + 2, y - h + 1, 1, h - 1);
    g.fillStyle = '#ecdcb8'; g.fillRect(x - 3, y - h + 1, 1, 3); g.fillRect(x - 4, y - 1, 9, 2); g.fillStyle = '#140608'; g.fillRect(x, y - h - 2, 1, 2); if (c.lit) flame(x, y - h - 1, c.p);
  }
  function drawActor(a) {
    const dogk = a.kind === 'dog', far = a.held && [...drags.values()].some(d => d.a === a && d.far), up = far ? 4 : 0; let p, f;
    if (a.trick) { p = 'trick'; f = Math.floor(t * 7) % 2; } else if (far) { p = 'held'; f = Math.floor(t * 7) % 2; } else if (a.walking) { p = 'walk'; f = Math.floor(t * 9) % 4; }
    else if (dogk) { if (a.sniff) { p = 'sniff'; f = Math.floor(t * 3) % 2; } else if (a.rest > 1.4) { p = 'sit'; f = Math.floor(t * 4 + a.fx * 9) % 4; } else { p = 'idle'; f = Math.floor(t * 5) % 2; } }
    else if (a === ben && t % 3.7 < .13) { p = 'blink'; f = 0; } else { p = 'idle'; f = Math.floor(t * 1.6 + a.fx * 5) % 2; }
    shadow(a.x, a.y, dogk ? 13 : 11); dogk ? draw(SPR[a.id][p][f], a.x, a.y - up, 21, 40, a.face < 0) : draw(SPR[a.id][p][f], a.x, a.y - up, 28, 62, a.face < 0);
  }
  function bubble(a) {
    if (a.sayT <= 0) return; const w = textW(a.say) + 8, x = Math.round(clamp(a.x - w / 2, 2, W - w - 2)), y = Math.round(a.y - (a.kind === 'dog' ? 42 : 68));
    g.fillStyle = '#0a0304'; g.fillRect(x, y, w, 13); g.fillRect(x + 1, y - 1, w - 2, 15); g.fillStyle = '#ecdcb8'; g.fillRect(x + 1, y, w - 2, 13); g.fillRect(Math.round(a.x) - 1, y + 13, 3, 2); text(g, a.say, x + 4, y + 3, '#4c0a10', null);
  }
  function render() {
    g.drawImage(scene.canvas, 0, 0);
    if (Math.sin(t * .5) > .2 && !foe.on) { const { x, y } = scene.window; g.fillStyle = '#ff5a20'; if (t % 5 > .2) { g.fillRect(x - 3, y, 2, 1); g.fillRect(x + 2, y, 2, 1); } } // someone upstairs
    scene.lights.forEach((l, i) => flame(l.x, l.y, i * 3, 0));
    const items = [...candles.map(c => ({ y: c.y, d: () => drawCandle(c) })), ...cast.map(a => ({ y: a.y + (a.held ? .5 : 0), d: () => drawActor(a) }))];
    if (foe.on) items.push({ y: foe.y, d: () => { shadow(foe.x, foe.y, 14); g.globalAlpha = Math.ceil(foe.fade * 4) / 4; draw(SPR.snuffer[Math.floor(t * 3) % 2], foe.x, foe.y + (foe.work ? Math.sin(Math.min(1, foe.work) * 3.1) * 2 : 0), 26, 76, foe.face < 0); g.globalAlpha = 1; } });
    items.sort((a, b) => a.y - b.y).forEach(i => i.d());
    // darkness, with holes burned in it by every flame
    dg.globalCompositeOperation = 'source-over'; dg.clearRect(0, 0, W, H); dg.fillStyle = `rgba(10,2,8,${blackout ? .97 : .66})`; dg.fillRect(0, floor - (small ? 34 : 30), W, H); if (blackout) dg.fillRect(0, 0, W, floor - (small ? 34 : 30)); else { dg.fillStyle = 'rgba(10,2,8,.22)'; dg.fillRect(0, 0, W, floor - (small ? 34 : 30)); }
    dg.globalCompositeOperation = 'destination-out'; const hole = (im, x, y, a = 1) => { dg.globalAlpha = a; dg.drawImage(im, Math.round(x - im.width / 2), Math.round(y - im.height / 2)); }, fl = p => calm ? 1 : Math.floor(t * 8 + p * 3) % 3;
    const lit = candles.filter(c => c.lit); if (!blackout) { lit.forEach(c => hole(cut[fl(c.p)], c.x, c.y - c.h - 2)); scene.lights.forEach((l, i) => hole(cutS, l.x, l.y)); cast.forEach(a => { const k = a.kind === 'dog' ? 14 : 27; hole(cutS, a.x, a.y - k, .8); if (a.kind !== 'dog') hole(cutS, a.x, a.y - 12, .6); }); if (foe.on) hole(cutS, foe.x, foe.y - 44, .55); }
    dg.globalAlpha = 1; g.drawImage(dark, 0, 0);
    g.globalCompositeOperation = 'lighter'; if (!blackout) { g.globalAlpha = .2; lit.forEach(c => g.drawImage(glow[fl(c.p)], c.x - 36, c.y - c.h - 38)); scene.lights.forEach((l, i) => g.drawImage(glow[0], l.x - 34, l.y - 36)); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    for (const b of bits) { const x = Math.round(b.x), y = Math.round(b.y); if (b.heart) { g.fillStyle = '#0a0304'; g.fillRect(x - 4, y - 1, 9, 4); g.fillRect(x - 2, y - 2, 5, 8); g.fillStyle = '#e24434'; g.fillRect(x - 3, y - 1, 3, 3); g.fillRect(x + 1, y - 1, 3, 3); g.fillRect(x - 2, y, 5, 3); g.fillRect(x - 1, y + 3, 3, 1); g.fillRect(x, y + 4, 1, 1); } else if (b.note) { g.fillStyle = '#ffb45a'; g.fillRect(x, y, 2, 2); g.fillRect(x + 2, y - 5, 1, 7); g.fillRect(x + 3, y - 5, 2, 2); } else { g.fillStyle = b.c; g.fillRect(x, y, b.s, b.s); } }
    if (blackout && blackout < 1.9) { const w = blackout > 1 ? 0 : Math.round((1 - blackout) * 4), y = Math.round(floor * 1.05); g.fillStyle = '#ff5a20'; if (blackout % .9 > .1) for (const s of [-1, 1]) { g.fillRect(W / 2 + s * 18 - 5 - w | 0, y - 2 - w, 10 + w * 2, 5 + w); g.fillRect(W / 2 + s * 18 - 3 | 0, y - 4 - w, 6, 9 + w); } }
    if (flash) { g.globalAlpha = Math.ceil(flash * 4) / 4 * .35; g.fillStyle = '#e24434'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    drawTitle(); cast.forEach(bubble);
    if (!moved || t < 9 || hintT < 2) cast.forEach(a => { if (a.sayT <= 0) text(g, a.name, Math.round(clamp(a.x - textW(a.name) / 2, 2, W - 34)), Math.min(H - 9, Math.round(a.y + 4)), a.kind === 'dog' ? '#e0a068' : '#f4ead8'); });
    let msg = pulse ? ['Every candle is lit.', 'You made it to dawn.'] : blackout ? ['Too dark.'] : !moved ? ['Drag someone', 'to move them'] : hintT > 2.5 && hintT < 7.5 ? ['Tap them for a trick.', 'Keep the candles lit.'] : foe.on && foe.fade > .9 && !foe.leaving && !foe.seen ? ['Drag someone at him!'] : [];
    if (W >= 340 && msg.length > 1) msg = [msg.join(' ')];
    const my = H - 8 - msg.length * 10; msg.forEach((m, i) => text(g, m, Math.round((W - textW(m)) / 2), my + i * 10, '#ffb45a'));
  }
  function drawTitle() {
    const c = title.canvas, x = (W - c.width) >> 1, y = title.y = small ? Math.round(H * .035) : 8; g.drawImage(c, x, y);
    if (pulse && Math.floor(t * 5) % 2 && !calm) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = .4; g.drawImage(c, x, y); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    for (const d of title.drips) { const cyc = calm ? 5 : (t + d.s) % 9, l = Math.round(Math.min(1, cyc / 5) * d.l), dx = x + d.x, dy = y + d.y; g.fillStyle = '#540810'; g.fillRect(dx - 1, dy - 2, 3, l > 2 ? 3 : 1); g.fillStyle = '#7c0c14'; g.fillRect(dx, dy, 1, l); g.fillStyle = '#a41418'; g.fillRect(dx, dy + l, 1, 2); if (cyc > 6) { g.fillStyle = '#7c0c14'; g.fillRect(dx, dy + l + Math.round((cyc - 6) * (cyc - 6) * 16), 1, 2); } }
  }
  // ---------- sound button
  const btn = document.getElementById('sound'), bg = btn.firstElementChild.getContext('2d');
  const icon = on => { bg.clearRect(0, 0, 16, 16); bg.fillStyle = on ? '#ffb45a' : '#a05a40'; bg.fillRect(1, 6, 3, 4); bg.fillRect(4, 5, 1, 6); bg.fillRect(5, 4, 1, 8); bg.fillRect(6, 3, 1, 10); bg.fillRect(7, 2, 1, 12); if (on) { bg.fillRect(10, 6, 1, 4); bg.fillRect(12, 4, 1, 8); bg.fillRect(14, 2, 1, 12); } else { for (let i = 0; i < 5; i++) { bg.fillRect(10 + i, 6 + i, 1, 1); bg.fillRect(14 - i, 6 + i, 1, 1); } } }; icon(false);
  btn.addEventListener('click', () => { const on = Sound.toggle(); btn.setAttribute('aria-pressed', on); icon(on); });
  document.addEventListener('visibilitychange', () => Sound.hide(document.hidden));

  addEventListener('resize', resize); resize();
  function loop(ms) { const dt = Math.min(.05, (ms - last) / 1000 || 0); last = ms; update(dt); render(); requestAnimationFrame(loop); }
  window.__game = { cast, foe, get candles() { return candles; }, get size() { return { W, H, floor, scale }; } }; // handy in the console
  requestAnimationFrame(loop);
})();
