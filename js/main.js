(() => {
  const cv = document.getElementById('game'), g = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W, H, scale, floor, small, scene, title, dark, dg, t = 0, last = 0, moved = false, hintT = 0, flash = 0, blackout = 0, ambient = 5, WW = 0, cam = 0, night = 1, need = 0, gate = null, won = 0, caught = false, beatT = 0, pans = new Map();
  const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const actor = (id, name, kind, fx, fy, owner) => ({ id, name, kind, fx, fy, owner, x: 0, y: 0, face: 1, mode: 'idle', at: 0, trick: 0, held: false, walking: 0, say: '', sayT: 0, rest: 0, sniff: 0 });
  const noelle = actor('noelle', 'Noelle', 'human', .36, .24), ben = actor('ben', 'Ben', 'human', .66, .3);
  const pen = actor('pen', 'Pen', 'dog', .2, .34, noelle), arch = actor('arch', 'Arch', 'dog', .82, .38, ben);
  const cast = [noelle, ben, pen, arch]; ben.face = -1; arch.face = -1;
  const foe = { on: false, x: 0, y: 0, face: 1, wait: 14, target: null, work: 0, time: 0, fade: 0, leaving: false, seen: false, count: 0, stun: 0, charm: 0, kind: 'foe', say: '', sayT: 0 };
  // Tap tricks that matter: Noelle's riff freezes him, Ben's wig makes him forget what he came for.
  const RIFF = { wait: 7, hold: 3.2, reach: 150 }, WIG = { wait: 9, hold: 6, reach: 80 }, power = { riff: 0, wig: 0, worn: 0, ring: -1, hit: 0 }, HIT = { wait: 2.5, hold: 1.6, push: 34 };
  let leader = noelle;
  let candles = [], bits = [], selected = null;
  const drags = new Map(), keys = new Set();

  // ---------- light: banded, dithered discs, as a 16-bit console would fake them
  const disc = (r, bands, rgb) => { const c = mk(r * 2, r * 2), q = c.getContext('2d'), im = q.createImageData(r * 2, r * 2); for (let y = 0; y < r * 2; y++) for (let x = 0; x < r * 2; x++) { const d = Math.hypot(x - r + .5, (y - r + .5) * 1.25) / r, v = clamp((1 - d) * 1.35, 0, 1) * bands, k = Math.min(bands, Math.floor(v) + (v % 1 > dith(x, y) ? 1 : 0)), i = (y * r * 2 + x) * 4; im.data[i] = rgb[0]; im.data[i + 1] = rgb[1]; im.data[i + 2] = rgb[2]; im.data[i + 3] = k / bands * 255; } q.putImageData(im, 0, 0); return c; };
  const cut = [44, 47, 50].map(r => disc(r, 5, [0, 0, 0])), cutS = disc(34, 4, [0, 0, 0]), glow = [34, 36, 38].map(r => disc(r, 5, [255, 110, 30]));

  function placeCandles() {
    const n = clamp(Math.round(WW * (H - floor) / 6000), 20, 44), old = candles; candles = [];
    for (let tries = 0; tries < 6000 && candles.length < n; tries++) {
      const x = rnd(12, WW - 12), y = rnd(floor + 14, H - 24), gap = tries < 3000 ? 34 : 22;
      if (candles.some(c => Math.hypot(c.x - x, (c.y - y) * 1.5) < gap)) continue;
      candles.push({ x: x | 0, y: y | 0, h: [6, 9, 13][Math.random() * 3 | 0], lit: old[candles.length] ? old[candles.length].lit : Math.random() < (x < W ? .6 : .2), p: Math.random() * 9, cool: 0 });
    }
    need = Math.min(candles.length - 2, Math.round(candles.length * .55) + night - 1); // how many must burn at once to open the gate
  }
  function resize() {
    const dpr = window.devicePixelRatio || 1, dw = Math.round(innerWidth * dpr), dh = Math.round(innerHeight * dpr); if (!dw || !dh) return;
    const keep = W ? cast.map(a => [a.x / WW, (a.y - floor) / (H - floor)]) : null;
    const oldW = W, oldH = H, oldF = floor;
    scale = Math.max(1, Math.floor(Math.min(dw / 190, dh / 230))); W = Math.ceil(dw / scale); H = Math.ceil(dh / scale); small = W < 340 && H > W * 1.55; // tall phone layout
    if (W === oldW && H === oldH) return;
    cv.width = W; cv.height = H; g.imageSmoothingEnabled = false;
    floor = Math.round(H * (small ? .5 : .56)); WW = Math.max(W * 2, Math.min(W * 4, 2000)); scene = paintScene(W, H, floor, small, WW); gate = { ...scene.gate, open: gate ? gate.open : false, t: 0 }; title = makeTitle(W, small); dark = mk(W, H); dg = dark.getContext('2d');
    cast.forEach((a, i) => { const [x, y] = keep ? keep[i] : [a.fx * W / WW, a.fy]; a.x = x * WW; a.y = floor + y * (H - floor); bound(a); });
    if (W === oldW) candles.forEach(c => c.y = Math.round(floor + (c.y - oldF) * (H - floor) / (oldH - oldF))); else placeCandles(); // keep candles put when only the height changes
    foe.on = false; foe.fade = 0; cam = clamp(leader.x - W / 2, 0, WW - W); Splash.resize(W, H, scene);
  }
  function toStart() { for (const d of drags.values()) d.a.held = false; drags.clear(); cast.forEach(a => { a.x = a.fx * W; a.y = floor + a.fy * (H - floor); a.follow = a.trick = 0; bound(a); }); cam = 0; leader = noelle; foe.on = false; foe.wait = 12; power.riff = power.wig = power.worn = power.hit = 0; power.ring = -1; }
  const pan = x => ((x - cam) / W * 2 - 1) * .7;
  const bound = a => { a.x = clamp(a.x, 14, WW - 14); a.y = clamp(a.y, floor + 8, H - 15); };
  const say = (a, s, d = 1.6) => { a.say = s; a.sayT = d; };
  const puff = (x, y, n, cols, sp = 22, up = 18) => { for (let i = 0; i < n; i++) bits.push({ x, y, vx: rnd(-sp, sp), vy: rnd(-up - sp, -up + sp * .3), life: rnd(.4, 1.1), c: cols[Math.random() * cols.length | 0], s: Math.random() < .4 ? 2 : 1, g: 20 }); };
  const heart = a => bits.push({ x: a.x + rnd(-5, 5), y: a.y - (a.kind === 'dog' ? 32 : 54), vx: 0, vy: -12, life: 1.4, heart: 1, g: 0 });

  function light(c) { if (c.lit) return; c.lit = true; c.cool = 1; puff(c.x, c.y - c.h - 2, 6, ['#ffdc9a', '#f07828', '#c8401c']); Sound.play('light', pan(c.x)); if (!gate.open && candles.filter(k => k.lit).length >= need) { gate.open = true; gate.t = t; Sound.play('gate'); } }
  function snuff(c) { if (!c.lit) return; c.lit = false; c.cool = 1; puff(c.x, c.y - c.h - 3, 5, ['#6a5058', '#8a6a68'], 6, 12); Sound.play('out', pan(c.x)); if (!blackout && candles.every(k => !k.lit)) { caught = false; blackout = 2.2; Sound.play('dark'); } }

  const lines = { noelle: ['Agilé!', 'Louder, Agilé!', 'Two necks!'], ben: ['Lovefool', 'Valentine?', 'Gorgeous'], pen: ['Woof!', 'Bork', 'Awoo'], arch: ['Yip yip!', 'Arf!', 'Snack?'] };
  function trick(a) {
    if (a === noelle) { if (power.riff > 0) return busy(a, 'Tuning up'); power.riff = RIFF.wait; power.ring = 0; }
    if (a === ben) { if (power.wig > 0) return busy(a, 'Wig needs air'); power.wig = WIG.wait; power.worn = WIG.hold; }
    a.trick = a.kind === 'dog' ? .7 : 2; if (a === noelle && !named) { named = true; say(a, 'Agilé (it must be Italian)', 2.4); } else say(a, lines[a.id][Math.random() * 3 | 0]); Sound.play({ noelle: 'riff', ben: 'shades', pen: 'woof', arch: 'yip' }[a.id], pan(a.x), .15); if (a.kind === 'dog') { a.rest = 0; heart(a); } }

  let named = false; // the guitar introduces itself once
  const busy = (a, s) => { say(a, s, 1); Sound.play('talk', pan(a.x), .3, a === noelle ? 1.25 : .8); };
  // corner buttons, so a second thumb can use them mid-run
  const buttons = () => { const k = W / innerWidth, s = Math.max(22, Math.ceil(48 * k)), x = W - s - Math.ceil(10 * k), y = H - Math.ceil(64 * k) - s; return [{ a: ben, x, y, s, left: power.wig / WIG.wait }, { a: noelle, x, y: y - s - 4, s, left: power.riff / RIFF.wait }]; };
  const pickButton = p => moved ? buttons().find(b => p.x - Math.round(cam) >= b.x - 2 && p.y >= b.y - 2 && p.y <= b.y + b.s + 2) : null;

  // ---------- input: each finger can carry someone
  const at = e => { const b = cv.getBoundingClientRect(); return { x: (e.clientX - b.left) * W / b.width + Math.round(cam), y: (e.clientY - b.top) * H / b.height }; };
  function pick(p) {
    let best = null, bd = 1e9;
    for (const a of cast) { if (a.held) continue; const hh = a.kind === 'dog' ? 28 : 50, hw = a.kind === 'dog' ? 15 : 13, dx = Math.max(0, Math.abs(p.x - a.x) - hw), dy = Math.max(0, a.y - hh - p.y, p.y - a.y), d = Math.hypot(dx, dy) * 100 + Math.hypot(p.x - a.x, p.y - a.y + hh / 2) - a.y * .01; if (Math.hypot(dx, dy) < 9 && d < bd) { bd = d; best = a; } }
    return best;
  }
  const pickCandle = p => candles.find(c => Math.abs(c.x - p.x) < 10 && p.y > c.y - c.h - 14 && p.y < c.y + 8);
  cv.addEventListener('pointerdown', e => {
    if (e.button || blackout || won) return; const p = at(e); e.preventDefault(); cv.classList.remove('kb'); cv.focus({ preventScroll: true });
    if (Splash.active) { Splash.tap(p.x - Math.round(cam), p.y); return; }
    const b = pickButton(p); if (b) { if (!b.a.held) trick(b.a); else { b.a.held = false; trick(b.a); b.a.held = true; } return; } const a = pick(p);
    if (a) { cv.setPointerCapture(e.pointerId); drags.set(e.pointerId, { a, ox: a.x - p.x, oy: a.y - p.y, sx: e.clientX, sy: e.clientY, x: a.x - cam, y: a.y, far: false }); a.held = true; a.trick = 0; selected = null; }
    else { const c = pickCandle(p); if (c && !c.lit) { if (cast.some(q => Math.hypot(q.x - c.x, q.y - c.y) < 48)) light(c); else busy(leader, 'Too far'); } else if (!c) { // a tap lights a candle only when someone is close enough to reach it
      cv.setPointerCapture(e.pointerId); pans.set(e.pointerId, { x: e.clientX, cam }); } } // empty ground: drag to look around
  });
  cv.addEventListener('pointermove', e => {
    const d = drags.get(e.pointerId), p = at(e), q = pans.get(e.pointerId); if (Splash.active) { cv.style.cursor = Splash.hot(p.x - Math.round(cam), p.y) ? 'pointer' : 'default'; return; } if (q) { cam = clamp(q.cam - (e.clientX - q.x) * W / innerWidth, 0, WW - W); return; }
    if (d) { if (!d.far && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 6) { d.far = true; moved = true; Sound.play('grab', pan(d.a.x), .04, d.a.kind === 'dog' ? 1.35 : 1); } if (d.far) { d.x = p.x + d.ox - cam; d.y = p.y + d.oy; } }
    else if (e.pointerType === 'mouse') cv.style.cursor = pickButton(p) ? 'pointer' : pick(p) ? 'grab' : pickCandle(p) ? 'pointer' : 'default';
    if (d) cv.style.cursor = 'grabbing';
  });
  const drop = e => { pans.delete(e.pointerId); const d = drags.get(e.pointerId); if (!d) return; drags.delete(e.pointerId); d.a.held = false; d.a.rest = 0; cv.style.cursor = 'grab'; if (d.far) { puff(d.a.x, d.a.y, 5, ['#8c3a18', '#6a2414'], 16, 8); Sound.play('drop', pan(d.a.x), .04, d.a.kind === 'dog' ? 1.3 : 1); } else if (e.type === 'pointerup') trick(d.a); };
  cv.addEventListener('pointerup', drop); cv.addEventListener('pointercancel', drop); cv.addEventListener('contextmenu', e => e.preventDefault());
  const dirs = { arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0], arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1] };
  addEventListener('keydown', e => {
    if (e.target.closest && e.target.closest('button')) return; if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase(); cv.classList.add('kb');
    if (Splash.active) { if (!e.repeat && Splash.key(k)) e.preventDefault(); return; }
    if (blackout || won) { if (dirs[k]) keys.add(k); return; }
    if (k && '1234'.includes(k)) { selected = cast[k - 1]; say(selected, selected.name); } else if (dirs[k]) { selected = selected || noelle; keys.add(k); moved = true; } else if (k === ' ' || k === 'enter') { if (!e.repeat) trick(selected = selected || noelle); } else return; e.preventDefault();
  });
  cv.addEventListener('blur', () => cv.classList.remove('kb'));
  addEventListener('keyup', e => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => keys.clear());

  // ---------- simulation
  function go(a, tx, ty, sp, dt) { const dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy); if (d < .5) return 0; const m = Math.min(d, sp * dt); a.x += dx / d * m; a.y += dy / d * m; if (Math.abs(dx) > 2) a.face = Math.sign(dx); return m; }
  function update(dt) {
    t += dt; if (moved) hintT += dt; flash = Math.max(0, flash - dt * 2.2); if (blackout) { blackout -= dt; if (blackout <= 0) { blackout = 0; toStart(); if (candles.filter(c => c.lit).length < 4) [...candles].sort(() => Math.random() - .5).slice(0, 4).forEach(light); } }
    if (blackout || won) { if (won && (won -= dt) <= 0) { won = 0; night++; gate.open = false; candles = []; placeCandles(); toStart(); } for (const a of cast) a.walking = 0; moveBits(dt); return; }
    for (const d of drags.values()) if (d.far) { // they run to your finger, and the world scrolls when you reach the edge of the screen
      const a = d.a, px = a.x, zone = W * .28, push = d.x < zone ? d.x / zone - 1 : d.x > W - zone ? 1 - (W - d.x) / zone : 0; cam = clamp(cam + clamp(push, -1, 1) * 135 * dt, 0, WW - W);
      const dx = d.x + cam - a.x, dy = d.y - a.y, dist = Math.hypot(dx, dy), m = Math.min(dist * Math.min(1, dt * 16), (a.kind === 'dog' ? 230 : 170) * dt); if (dist > .5) { a.x += dx / dist * m; a.y += dy / dist * m; } bound(a); if (m > 18 * dt) a.walking = .12; if (Math.abs(a.x - px) > .4) a.face = Math.sign(a.x - px); if (a === ben && a.walking) a.trick = 0; if (a.kind === 'human') leader = a;
    }
    foe.sayT -= dt; for (const k of ['riff', 'wig', 'worn', 'hit']) power[k] = Math.max(0, power[k] - dt);
    if (power.ring >= 0) { power.ring += dt * 320; if (foe.on && !foe.leaving && !foe.stun && foe.fade > .5 && Math.hypot(foe.x - noelle.x, foe.y - noelle.y) < Math.min(power.ring, RIFF.reach)) { foe.stun = RIFF.hold; foe.target = null; puff(foe.x, foe.y - 50, 12, ['#ffb45a', '#ffe8a8'], 30, 10); Sound.play('stun', pan(foe.x)); } if (power.ring > RIFF.reach) power.ring = -1; }
    for (const a of cast) {
      a.sayT -= dt; a.trick = Math.max(0, a.trick - dt); a.walking = Math.max(0, a.walking - dt); a.rest += dt;
      if (a.trick && a === noelle && Math.random() < dt * 6) bits.push({ x: a.x + rnd(-12, 16), y: a.y - 34, vx: rnd(-8, 8), vy: -24, life: 1, note: 1, g: 0 });
      if (a === selected && keys.size) { let x = 0, y = 0; keys.forEach(k => { x += dirs[k][0]; y += dirs[k][1]; }); if (x || y) { go(a, a.x + x * 9, a.y + y * 9, 110, dt); bound(a); a.walking = .1; a.rest = 0; a.trick = 0; if (a.kind === 'human') leader = a; } cam += (clamp(a.x - W / 2, 0, WW - W) - cam) * Math.min(1, dt * 5); }
      else if (a.kind === 'human' && a !== leader && !a.held && !a.trick) { const tx = clamp(leader.x - leader.face * 26, 16, WW - 16), ty = leader.y + 5, d = Math.hypot(tx - a.x, ty - a.y); if (d > clamp(W * .5, 95, 170)) a.follow = true; if (a.follow) { go(a, tx, ty, clamp(d * 1.5, 60, 150), dt); bound(a); a.walking = .1; if (d < 5) a.follow = false; } } // nobody gets left behind
      else if (a.kind === 'dog' && !a.held && !a.trick) { // trot after your person, otherwise sit, sniff, wag
        const o = a.owner, side = a === pen ? -1 : 1, tx = clamp(o.x + side * 27, 16, WW - 16), ty = clamp(o.y + (a === pen ? 7 : 11), floor + 9, H - 15), d = Math.hypot(tx - a.x, ty - a.y);
        if (d > 34) a.follow = true; if (a.follow) { go(a, tx, ty, clamp(d * 2, 46, 210), dt); a.walking = .1; a.rest = 0; if (d < 4) { a.follow = false; a.face = -side; } }
        else if (a.rest > 5 && Math.random() < dt * .2) { a.sniff = 1.6; a.rest = 1; } a.sniff = Math.max(0, a.sniff - dt);
        if (foe.on && foe.fade > .6 && Math.hypot(foe.x - a.x, foe.y - a.y) < 110 && !a.follow) { a.face = Math.sign(foe.x - a.x) || 1; if (Math.random() < dt * .5) { say(a, a === pen ? 'Grrr' : 'Arf!', 1); Sound.play(a === pen ? 'growl' : 'yip', pan(a.x), .5); } }
      }
      for (const c of candles) if (!c.lit && c.cool <= 0 && Math.hypot(c.x - a.x, (c.y - a.y) * 1.3) < 15 && (a.held || a.walking)) light(c);
    }
    if (!noelle.held && !ben.held && Math.hypot(noelle.x - ben.x, noelle.y - ben.y) < 34 && Math.random() < dt * .7) { heart(Math.random() < .5 ? noelle : ben); Sound.play('heart', pan(noelle.x), .6); }
    for (const c of candles) c.cool -= dt;
    // footsteps in the leaves, his heavier tread, and the odd crow or gust of wind
    for (const a of [...cast, foe]) { const d = Math.hypot(a.x - (a.px ?? a.x), a.y - (a.py ?? a.y)); a.px = a.x; a.py = a.y; if (d > 60 || (a === foe && !foe.on)) { a.gait = 0; continue; } a.gait = (a.gait || 0) + d; if (a.gait > (a === foe ? 13 : a.kind === 'dog' ? 11 : 17)) { a.gait = 0; Sound.play(a === foe ? 'tread' : a.kind === 'dog' ? 'paw' : 'step', pan(a.x), a === foe ? .4 : .09); } }
    if ((ambient -= dt) < 0) { ambient = rnd(7, 15); Sound.play(Math.random() < .4 ? 'crow' : 'wind', rnd(-.7, .7)); }
    reaper(dt);
    // both at the open gate: out
    if (gate.open && Math.abs(leader.x - gate.x) < 20 && leader.y < floor + 30) { won = 5; foe.on = false; Sound.play('win'); for (let i = 0; i < 6; i++) heart(i % 2 ? noelle : ben); for (const d of drags.values()) d.a.held = false; drags.clear(); }
    moveBits(dt);
  }
  // He hunts whoever is closest. Lit candles distract him, dogs scare him off, and he is quicker every night.
  function reaper(dt) {
    if (!foe.on) {
      foe.wait -= dt; if (foe.wait > 0 || !moved) return;
      let s = Math.random() < .75 ? -1 : 1, x = s < 0 ? cam - 14 : cam + W + 14; if (x < 10 || x > WW - 10) { s = -s; x = s < 0 ? cam - 14 : cam + W + 14; }
      Object.assign(foe, { on: true, leaving: false, fade: 0, time: 32, stun: 0, charm: 0, count: foe.count + 1, target: null, work: 0, x, y: clamp(leader.y, floor + 16, H - 20), face: -s }); if (!calm) flash = .7; Sound.play('thunder'); Sound.play('rev', pan(foe.x)); return;
    }
    foe.time -= dt; if (foe.time < 0) foe.leaving = true;
    foe.fade = clamp(foe.fade + (foe.leaving ? -dt : dt) * .9, 0, 1); if (foe.leaving) { if (!foe.fade) { foe.on = false; foe.wait = rnd(8, 14); } return; }
    if (foe.fade < .9) return;
    const shoo = () => { for (const a of [pen, arch]) if ((a.held || a === selected) && Math.hypot(a.x - foe.x, a.y - foe.y) < 26) { puff(foe.x, foe.y - 30, 34, ['#5c181a', '#3a0e12', '#22080c', '#ff5a20'], 46, 20); foe.on = false; foe.wait = rnd(12, 18); foe.seen = true; Sound.play('poof', pan(foe.x)); Sound.play(a === pen ? 'woof' : 'yip', pan(a.x), .15); say(a.owner, 'Good dog!', 1.8); return true; } };
    // drag Noelle or Ben into him and they swing: he's knocked back and dazed for a moment
    const whack = () => { if (power.hit > 0) return false; for (const a of [noelle, ben]) if ((a.held || a === selected) && Math.hypot(a.x - foe.x, (a.y - foe.y) * 1.3) < 27) { const d = Math.sign(foe.x - a.x) || 1; foe.x = clamp(foe.x + d * HIT.push, 14, WW - 14); foe.stun = HIT.hold; foe.target = null; foe.work = 0; power.hit = HIT.wait; a.trick = .35; a.face = d; puff(foe.x - d * 12, foe.y - 40, 16, ['#ffe8a8', '#ffb45a', '#ece0c4'], 34, 14); Sound.play('whack', pan(foe.x)); say(a, a === noelle ? ['Back off!', 'Encore!', 'Take that!'][foe.count % 3] : ['Not today!', 'Beat it!', 'Nope!'][foe.count % 3], 1); return true; } return false; };
    if (foe.stun) { foe.stun = Math.max(0, foe.stun - dt); shoo(); return; }
    if (whack()) return;
    if (power.worn > 0 && Math.hypot(ben.x - foe.x, ben.y - foe.y) < WIG.reach) { // smitten: he just stands there
      if (!foe.charm) { foe.charm = 1; say(foe, ['Hello...', 'Who is she?', 'Wow'][foe.count % 3], 2); Sound.play('charm', pan(foe.x)); } foe.face = Math.sign(ben.x - foe.x) || 1; foe.target = null; foe.work = 0; if (Math.random() < dt * 2.5) bits.push({ x: foe.x + rnd(-8, 8), y: foe.y - 70, vx: 0, vy: -12, life: 1.4, heart: 1, g: 0 }); shoo(); return;
    } foe.charm = 0;
    const prey = power.worn > 0 || Math.hypot(noelle.x - foe.x, noelle.y - foe.y) < Math.hypot(ben.x - foe.x, ben.y - foe.y) ? noelle : ben, far = Math.hypot(prey.x - foe.x, prey.y - foe.y);
    if (foe.target && !foe.target.lit) { foe.target = null; foe.work = 0; }
    if (!foe.target && far > 30) foe.target = candles.find(c => c.lit && Math.hypot(c.x - foe.x, (c.y - foe.y) * 1.4) < 38) || null;
    const v = foe.x < cam - 40 || foe.x > cam + W + 40 ? 105 : Math.min(72, 30 + night * 7);
    if (foe.target) { const c = foe.target, sd = foe.x < c.x ? -1 : 1, tx = c.x + sd * 25; if (Math.hypot(tx - foe.x, c.y + 1 - foe.y) > 1.5) go(foe, tx, c.y + 1, v, dt); else { foe.face = -sd; foe.work += dt; Sound.play('rev', pan(foe.x), 1.5, 1.3); if (foe.work > .8) { snuff(c); foe.target = null; foe.work = 0; } } }
    else { foe.work = 0; go(foe, prey.x, prey.y + 1, v, dt); }
    if (far < 160) Sound.play('idle', pan(foe.x), .5); if (far < 130 && (beatT -= dt) < 0) { beatT = .45 + far / 130 * .7; Sound.play('beat'); }
    if (far < 70 && prey.sayT <= 0 && Math.random() < dt * 1.2) { say(prey, ['Run!', 'Nope nope nope', 'Behind us!'][Math.random() * 3 | 0], 1.2); Sound.play('talk', pan(prey.x), .3, prey === noelle ? 1.25 : .8); }
    if (shoo()) return;
    if (Math.abs(prey.x - foe.x) < 13 && Math.abs(prey.y - foe.y) < 11) { caught = true; blackout = 2.6; foe.on = false; for (const d of drags.values()) d.a.held = false; drags.clear(); Sound.play('dark'); }
  }
  function moveBits(dt) {
    if (!calm && Math.random() < dt * 2.2) bits.push({ x: cam + rnd(-20, W), y: rnd(0, floor), vx: rnd(6, 18), vy: rnd(8, 16), life: 7, c: ['#8c3a18', '#a8541c', '#6a2414'][Math.random() * 3 | 0], s: 2, g: 0, sway: rnd(0, 6) });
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
    const dogk = a.kind === 'dog', far = a.held && [...drags.values()].some(d => d.a === a && d.far), up = far && !a.walking ? 4 : 0; let p, f;
    if (a.trick) { p = 'trick'; f = Math.floor(t * 7) % 2; } else if (a.walking) { p = !dogk && foe.on && !foe.stun && !foe.charm && Math.hypot(foe.x - a.x, foe.y - a.y) < 100 ? 'panic' : 'walk'; f = Math.floor(t * 11) % 4; } else if (far) { p = 'held'; f = Math.floor(t * 7) % 2; }
    else if (dogk) { if (a.sniff) { p = 'sniff'; f = Math.floor(t * 3) % 2; } else if (a.rest > 1.4) { p = 'sit'; f = Math.floor(t * 4 + a.fx * 9) % 4; } else { p = 'idle'; f = Math.floor(t * 5) % 2; } }
    else if (a === ben && t % 3.7 < .13) { p = 'blink'; f = 0; } else { p = 'idle'; f = Math.floor(t * 1.6 + a.fx * 5) % 2; }
    shadow(a.x, a.y, dogk ? 13 : 11); dogk ? draw(SPR[a.id][p][f], a.x, a.y - up, 21, 40, a.face < 0) : draw(SPR[a === ben && power.worn > 0 && (power.worn > 1 || t % .2 < .12) ? 'wig' : a.id][a === ben && p === 'trick' && !power.worn ? 'idle' : p][f], a.x, a.y - up, 28, 62, a.face < 0);
  }
  function bubble(a) {
    if (a.sayT <= 0) return; const w = textW(a.say) + 8, ax = Math.round(a.x - cam); if (ax < -10 || ax > W + 10) return; const x = Math.round(clamp(ax - w / 2, 2, W - w - 2)), y = Math.round(a.y - (a.kind === 'dog' ? 42 : a === foe ? 84 : 68));
    g.fillStyle = '#0a0304'; g.fillRect(x, y, w, 13); g.fillRect(x + 1, y - 1, w - 2, 15); g.fillStyle = '#ecdcb8'; g.fillRect(x + 1, y, w - 2, 13); g.fillRect(ax - 1, y + 13, 3, 2); text(g, a.say, x + 4, y + 3, '#4c0a10', null);
  }
  function render() {
    const cx = Math.round(cam), seen = x => x > cx - 60 && x < cx + W + 60;
    g.drawImage(scene.sky, 0, 0); g.drawImage(scene.far, Math.round(cam * .5), 0, W, H, 0, 0, W, H);
    if (Math.sin(t * .5) > .2 && !foe.on) { const y = scene.window.y, x = scene.window.x - Math.round(cam * .5); g.fillStyle = '#ff5a20'; if (t % 5 > .2) { g.fillRect(x - 3, y, 2, 1); g.fillRect(x + 2, y, 2, 1); } } // someone upstairs
    g.drawImage(scene.near, cx, 0, W, H, 0, 0, W, H); g.save(); g.translate(-cx, 0); drawGate();
    scene.lights.forEach((l, i) => seen(l.x) && flame(l.x, l.y, i * 3, 0));
    const items = [...candles.filter(c => seen(c.x)).map(c => ({ y: c.y, d: () => drawCandle(c) })), ...cast.map(a => ({ y: a.y + (a.held ? .5 : 0), d: () => drawActor(a) }))];
    if (foe.on) items.push({ y: foe.y, d: () => { shadow(foe.x, foe.y, 14); g.globalAlpha = Math.ceil(foe.fade * 4) / 4; draw(SPR.snuffer[foe.stun ? 0 : Math.floor(t * 3) % 2], foe.x + (foe.stun && !calm ? Math.floor(t * 20) % 2 * 2 - 1 : 0), foe.y + (foe.work ? Math.sin(Math.min(1, foe.work) * 3.1) * 2 : 0), 22, 80, foe.face < 0); g.globalAlpha = 1; if (foe.stun) for (let i = 0; i < 4; i++) { const q = t * 4 + i * 1.57; g.fillStyle = i % 2 ? '#ffb45a' : '#ffe8a8'; g.fillRect(Math.round(foe.x + Math.cos(q) * 15), Math.round(foe.y - 72 + Math.sin(q) * 4), 3, 1); g.fillRect(Math.round(foe.x + Math.cos(q) * 15) + 1, Math.round(foe.y - 73 + Math.sin(q) * 4), 1, 3); } } });
    items.sort((a, b) => a.y - b.y).forEach(i => i.d()); g.restore();
    // darkness, with holes burned in it by every flame
    dg.globalCompositeOperation = 'source-over'; dg.clearRect(0, 0, W, H); dg.fillStyle = `rgba(10,2,8,${blackout ? .97 : won ? .3 : .66})`; dg.fillRect(0, floor - (small ? 34 : 30), W, H); if (blackout) dg.fillRect(0, 0, W, floor - (small ? 34 : 30)); else { dg.fillStyle = 'rgba(10,2,8,.22)'; dg.fillRect(0, 0, W, floor - (small ? 34 : 30)); }
    dg.save(); dg.translate(-cx, 0); dg.globalCompositeOperation = 'destination-out'; const hole = (im, x, y, a = 1) => { dg.globalAlpha = a; dg.drawImage(im, Math.round(x - im.width / 2), Math.round(y - im.height / 2)); }, fl = p => calm ? 1 : Math.floor(t * 8 + p * 3) % 3;
    const lit = candles.filter(c => c.lit && seen(c.x)); if (!blackout) { lit.forEach(c => hole(cut[fl(c.p)], c.x, c.y - c.h - 2)); scene.lights.forEach((l, i) => seen(l.x) && hole(cutS, l.x, l.y)); if (gate.open) hole(cut[2], gate.x, floor - 10); cast.forEach(a => { const k = a.kind === 'dog' ? 14 : 27; hole(cutS, a.x, a.y - k, .8); if (a.kind !== 'dog') hole(cutS, a.x, a.y - 12, .6); }); if (foe.on) hole(cutS, foe.x, foe.y - 44, .55); }
    dg.globalAlpha = 1; dg.restore(); g.drawImage(dark, 0, 0); g.save(); g.translate(-cx, 0);
    g.globalCompositeOperation = 'lighter'; if (!blackout) { g.globalAlpha = .2; lit.forEach(c => g.drawImage(glow[fl(c.p)], c.x - 36, c.y - c.h - 38)); scene.lights.forEach((l, i) => seen(l.x) && g.drawImage(glow[0], l.x - 34, l.y - 36)); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    if (power.ring >= 0) for (const [o, c] of [[0, '#ffb45a'], [7, '#c8401c']]) { const r = power.ring - o; if (r > 4) { g.fillStyle = c; for (let i = 0; i < 90; i++) { const q = i / 90 * 6.283; g.fillRect(Math.round(noelle.x + Math.cos(q) * r), Math.round(noelle.y - 26 + Math.sin(q) * r * .6), 2, 2); } } } // shockwave
    for (const b of bits) { const x = Math.round(b.x), y = Math.round(b.y); if (b.heart) { g.fillStyle = '#0a0304'; g.fillRect(x - 4, y - 1, 9, 4); g.fillRect(x - 2, y - 2, 5, 8); g.fillStyle = '#e24434'; g.fillRect(x - 3, y - 1, 3, 3); g.fillRect(x + 1, y - 1, 3, 3); g.fillRect(x - 2, y, 5, 3); g.fillRect(x - 1, y + 3, 3, 1); g.fillRect(x, y + 4, 1, 1); } else if (b.note) { g.fillStyle = '#ffb45a'; g.fillRect(x, y, 2, 2); g.fillRect(x + 2, y - 5, 1, 7); g.fillRect(x + 3, y - 5, 2, 2); } else { g.fillStyle = b.c; g.fillRect(x, y, b.s, b.s); } }
    g.restore();
    if (foe.on && foe.fade > .5 && (foe.x < cam - 8 || foe.x > cam + W + 8) && t % .8 > .15) { const x = foe.x < cam ? 4 : W - 12, y = Math.round(foe.y - 56); g.fillStyle = '#0a0304'; g.fillRect(x - 3, y - 4, 15, 11); g.fillStyle = '#ff5a20'; g.fillRect(x, y, 3, 3); g.fillRect(x + 6, y, 3, 3); } // he is just off screen
    if (blackout && blackout < 1.9) { const w = blackout > 1 ? 0 : Math.round((1 - blackout) * 4), y = Math.round(floor * 1.05); g.fillStyle = '#ff5a20'; if (blackout % .9 > .1) for (const s of [-1, 1]) { g.fillRect(W / 2 + s * 18 - 5 - w | 0, y - 2 - w, 10 + w * 2, 5 + w); g.fillRect(W / 2 + s * 18 - 3 | 0, y - 4 - w, 6, 9 + w); } }
    if (flash) { g.globalAlpha = Math.ceil(flash * 4) / 4 * .35; g.fillStyle = '#e24434'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    drawTitle(); if (!blackout) { cast.forEach(bubble); if (foe.on) bubble(foe); }
    if (!moved || hintT < 1.5) cast.forEach(a => { if (a.sayT <= 0) text(g, a.name, Math.round(a.x - cam - textW(a.name) / 2), Math.min(H - 9, Math.round(a.y + 4)), a.kind === 'dog' ? '#e0a068' : '#f4ead8'); });
    if (moved && !blackout && !won) drawButtons();
    const count = candles.filter(c => c.lit).length;
    let msg = won ? ['You made it out.', 'Night ' + (night + 1) + ' is next.'] : blackout ? [caught ? 'He got you.' : 'Too dark.'] : !moved ? ['Drag someone', 'to move them'] : foe.on && foe.fade > .5 && !foe.leaving && foe.time > 25 && foe.count < 4 ? foe.count === 1 ? ['Run! Or drag', 'someone into him.'] : foe.count === 2 ? ['Guitar stuns him.', 'Wig charms him.'] : ['Dogs scare him off.', 'People knock him back.'] : gate.open && t - gate.t < 6 ? ['The gate is open!', 'Run right.'] : hintT > 2 && hintT < 7 ? ['Walk into candles', 'to light them.'] : hintT > 7 && hintT < 12 && !gate.open ? ['Light ' + need + ' to open', 'the gate.'] : [];
    if (W >= 340 && msg.length > 1) msg = [msg.join(' ')];
    const my = H - 22 - msg.length * 10; msg.forEach((m, i) => text(g, m, Math.round((W - textW(m)) / 2), my + i * 10, '#ffb45a'));
    if (moved && !blackout && !won) text(g, gate.open ? (t % 1 < .7 || calm ? 'Gate open >>' : 'Gate open') : 'Night ' + night + '  Candles ' + count + '/' + need, 6, H - 12, gate.open ? '#ffb45a' : '#e0a068');
  }
  function drawButtons() {
    for (const b of buttons()) { const { x, y, s, left } = b, m = x + (s >> 1), n = y + (s >> 1), ready = left <= 0; g.fillStyle = '#0a0304'; g.fillRect(x - 1, y - 1, s + 2, s + 2); g.fillStyle = ready ? '#c8401c' : '#5c1a10'; g.fillRect(x, y, s, s); g.fillStyle = '#1c080c'; g.fillRect(x + 1, y + 1, s - 2, s - 2);
      if (b.a === noelle) { plot(g, ART.guitar, m - 9, n - 4); for (let i = 0; i < 8; i++) { g.fillStyle = '#8a5a38'; g.fillRect(m + 1 + i, n - 2 - (i >> 1), 1, 2); g.fillRect(m + 1 + i, n + 3 - (i >> 1), 1, 2); } g.fillStyle = '#f4ecd0'; g.fillRect(m + 8, n - 7, 2, 3); g.fillRect(m + 8, n - 2, 2, 3); } else plot(g, ART.shades, m - 9, n - 7);
      if (!ready) { g.fillStyle = 'rgba(10,3,4,.72)'; g.fillRect(x + 1, y + 1, s - 2, Math.round((s - 2) * left)); } }
  }
  function drawGate() { // two stone posts and an iron gate that swings open onto dawn
    const x = gate.x, b = floor + 3, h = 46, o = gate.open ? clamp((t - gate.t) / 1.2, 0, 1) : 0; if (x + 40 < cam || x - 40 > cam + W) return;
    g.fillStyle = '#070205'; g.fillRect(x - 18, b - h, 36, h); if (o) ['#581412', '#a43a16', '#f07828', '#ffdc9a'].forEach((c, i) => { g.fillStyle = c; g.fillRect(x - 17, b - Math.round(h * o * (.95 - i * .24)), 34, Math.round(h * o * (.95 - i * .24))); });
    const w = Math.round(17 * (1 - o * .75)); g.fillStyle = '#1a0a0c'; for (const s of [-1, 1]) { for (let i = 0; i <= 3; i++) { const bx = s < 0 ? x - 18 + Math.round(i * w / 3) : x + 17 - Math.round(i * w / 3); g.fillStyle = '#2c1618'; g.fillRect(bx, b - h - 3 + i, 2, h + 2 - i); g.fillStyle = '#6a3028'; g.fillRect(bx, b - h - 3 + i, 1, h - i); } g.fillStyle = '#2c1618'; for (const q of [8, 24, 40]) g.fillRect(s < 0 ? x - 18 : x + 18 - w, b - q, w, 2); }
    for (const s of [-27, 18]) { g.fillStyle = '#0c0406'; g.fillRect(x + s - 1, b - h - 11, 11, h + 12); for (let i = 0; i < 8; i++) { g.fillStyle = ['#4a2721', '#3a1c1b', '#5e3528'][i % 3]; g.fillRect(x + s, b - 6 - i * 7, 9, 6); g.fillStyle = '#6e4030'; g.fillRect(x + s, b - 6 - i * 7, 9, 1); } g.fillStyle = '#5e3528'; g.fillRect(x + s - 2, b - h - 13, 13, 4); if (gate.open) flame(x + s + 4, b - h - 14, s); }
  }
  function drawTitle() {
    const c = title.canvas, x = (W - c.width) >> 1, y = title.y = small ? Math.round(H * .035) : 8; g.drawImage(c, x, y);
    if (won && Math.floor(t * 5) % 2 && !calm) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = .4; g.drawImage(c, x, y); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    for (const d of title.drips) { const cyc = calm ? 5 : (t + d.s) % 9, l = Math.round(Math.min(1, cyc / 5) * d.l), dx = x + d.x, dy = y + d.y; g.fillStyle = '#540810'; g.fillRect(dx - 1, dy - 2, 3, l > 2 ? 3 : 1); g.fillStyle = '#7c0c14'; g.fillRect(dx, dy, 1, l); g.fillStyle = '#a41418'; g.fillRect(dx, dy + l, 1, 2); if (cyc > 6) { g.fillStyle = '#7c0c14'; g.fillRect(dx, dy + l + Math.round((cyc - 6) * (cyc - 6) * 16), 1, 2); } }
  }
  // ---------- sound button
  const btn = document.getElementById('sound'), bg = btn.firstElementChild.getContext('2d');
  const icon = on => { bg.clearRect(0, 0, 16, 16); bg.fillStyle = on ? '#ffb45a' : '#a05a40'; bg.fillRect(1, 6, 3, 4); bg.fillRect(4, 5, 1, 6); bg.fillRect(5, 4, 1, 8); bg.fillRect(6, 3, 1, 10); bg.fillRect(7, 2, 1, 12); if (on) { bg.fillRect(10, 6, 1, 4); bg.fillRect(12, 4, 1, 8); bg.fillRect(14, 2, 1, 12); } else { for (let i = 0; i < 5; i++) { bg.fillRect(10 + i, 6 + i, 1, 1); bg.fillRect(14 - i, 6 + i, 1, 1); } } };
  const show = () => { btn.setAttribute('aria-pressed', Sound.on); icon(Sound.on); }; show();
  for (const e of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(e, () => Sound.unlock(), true);
  btn.addEventListener('click', () => { Sound.toggle(); show(); });
  document.addEventListener('visibilitychange', () => Sound.hide(document.hidden));

  let settle; addEventListener('resize', () => { clearTimeout(settle); settle = setTimeout(resize, 120); }); resize(); // repainting the world is slow, so wait until the window settles
  let fadeIn = 1.8; if (!Splash.active) Sound.scene('game'); Sound.early();
  function loop(ms) { const dt = Math.min(.05, (ms - last) / 1000 || 0); last = ms; if (Splash.active) { Splash.update(dt); Splash.render(g); } else { update(dt); render(); if (fadeIn > 0) { fadeIn -= dt; g.globalAlpha = clamp(Math.ceil(fadeIn / 1.8 * 8) / 8, 0, 1); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; } } requestAnimationFrame(loop); }
  window.__game = { cast, foe, power, get candles() { return candles; }, get state() { return { cam, WW, night, need, won, blackout, caught, open: gate.open, gx: gate.x }; }, get size() { return { W, H, floor, scale }; } }; // handy in the console
  requestAnimationFrame(loop);
})();
