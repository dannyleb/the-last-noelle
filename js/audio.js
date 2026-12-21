// SNES-style sound. Every effect is rendered in code to a short low-rate sample, crunched to a few
// bits, then played with stereo panning through one shared echo, the way the console's sound chip did it.
const SAMPLES = (() => {
  const SR = 22050, TAU = Math.PI * 2;
  const osc = () => { let p = Math.random(); return f => (p = (p + f / SR) % 1); };
  const low = () => { let y = 0; return (x, c) => (y += (1 - Math.exp(-TAU * c / SR)) * (x - y)); };
  const sq = (p, d = .5) => p < d ? 1 : -1, saw = p => p * 2 - 1, tri = p => 1 - Math.abs(p * 4 - 2), sin = p => Math.sin(p * TAU), nz = () => Math.random() * 2 - 1;
  const dec = (t, k, a = .004) => t < 0 ? 0 : Math.min(1, t / a) * Math.exp(-t * k), hz = n => 440 * Math.pow(2, (n - 69) / 12);
  const mix = (a, b, v) => a + (b - a) * Math.max(0, Math.min(1, v));
  function render(len, make, bits = 40) {
    const n = Math.floor(len * SR), o = new Float32Array(n), f = make(); let pk = .0001, dc = 0;
    for (let i = 0; i < n; i++) { const x = f(i / SR); dc += (x - dc) * .004; o[i] = x - dc; pk = Math.max(pk, Math.abs(o[i])); }
    for (let i = 0; i < n; i++) o[i] = Math.round(o[i] / pk * bits) / bits * Math.min(1, (n - i) / 180);
    return o;
  }
  // a run of plucked notes: [semitone, start time]
  const notes = (list, wave, k) => () => { const v = list.map(() => osc()); return t => list.reduce((s, [n, at], i) => t < at ? s : s + wave(v[i](hz(n))) * dec(t - at, k), 0); };
  const bark = (lo, hi, starts, grit) => () => { const a = osc(), l = low(), m = low(); return t => { let s = 0; for (const b of starts) { const u = t - b; if (u < 0 || u > .15) continue; const f = u < .035 ? mix(lo, hi, u / .035) : mix(hi, lo * .6, (u - .035) / .11); s = Math.tanh((saw(a(f)) * 1.6 + nz() * grit) * 2) * Math.sin(Math.PI * Math.min(1, u / .15)) ** .6; } return l(s, hi * 4) - m(s, lo * .7) * .6; }; };
  const bell = (f, k) => { const p = [1, 2.0, 2.76, 5.4, .5].map(() => osc()); return t => [1, 2.0, 2.76, 5.4, .5].reduce((s, r, i) => s + sin(p[i](f * r)) * [1, .6, .5, .25, .7][i] * dec(t, k * (1 + i * .5)), 0); };
  // name: [volume, pitch wobble, seconds, recipe]
  const D = {
    step: [.2, .16, .13, () => { const h = low(), b = osc(); let g = 0; return t => { if (Math.random() < .03) g = Math.random(); g *= .994; const n = nz(); return (n - h(n, 1800)) * (g + .25) * dec(t, 28) + sin(b(mix(130, 60, t / .06))) * .5 * dec(t, 60); }; }],
    paw: [.1, .2, .07, () => { const h = low(); return t => { const n = nz(); return (n - h(n, 2600)) * dec(t, 60); }; }],
    grab: [.26, .04, .16, () => { const a = osc(); return t => sq(a(mix(220, 760, t / .12)), .25) * dec(t, 10); }],
    drop: [.5, .06, .26, () => { const a = osc(), l = low(); return t => sin(a(mix(210, 45, t / .12))) * dec(t, 15) + l(nz(), 1500) * .9 * dec(t, 20); }],
    light: [.42, .05, .7, () => { const l = low(), c = notes([[76, .07], [83, .13], [88, .19]], p => tri(p) * .5 + sin(p) * .3, 7)(); return t => l(nz(), mix(500, 4200, t / .12)) * .9 * dec(t, 13, .05) + c(t) * .55; }],
    out: [.42, .08, .5, () => { const l = low(), h = low(), a = osc(); return t => { const n = l(nz(), mix(6500, 900, t / .4)); return (n - h(n, 500)) * dec(t, 8) + sq(a(mix(420, 90, t / .2)), .25) * .22 * dec(t, 14); }; }],
    woof: [.6, .05, .42, bark(150, 330, [0, .22], .5)],
    yip: [.42, .06, .32, bark(430, 900, [0, .16], .2)],
    growl: [.5, .08, .9, () => { const a = osc(), b = osc(), l = low(); return t => l(Math.tanh(saw(a(78 + Math.sin(t * 9) * 9)) * 2 + nz() * .5) * (.55 + .45 * sin(b(27))), 750) * Math.sin(Math.PI * Math.min(1, t / .9)); }],
    talk: [.2, .1, .3, () => { const a = osc(), n = [0, 4, 2, 7, 3]; return t => { const i = Math.floor(t / .055); return i > 4 ? 0 : sq(a(hz(60 + n[i])), .25) * dec(t - i * .055, 26); }; }],
    heart: [.26, .03, .5, notes([[81, 0], [88, .08]], p => sin(p) + tri(p) * .4, 8)],
    riff: [.6, 0, 2, () => { // double-neck power chords
      const seq = [[40, 0], [40, .13], [43, .26], [40, .39], [46, .52], [45, .65], [43, .78], [40, .95]], v = [osc(), osc(), osc(), osc()], l = low(), m = low();
      return t => { let i = seq.length - 1; while (i && t < seq[i][1]) i--; const [n, at] = seq[i], u = t - at, last = i === 7, f = hz(n) * (last ? 1 + Math.sin(t * 34) * .012 * Math.min(1, u * 2) : 1); const s = saw(v[0](f)) + saw(v[1](f * 1.498)) * .8 + saw(v[2](f * 2.006)) * .6 + (last ? saw(v[3](f * 4)) * .5 * Math.min(1, u * 2) : 0), o = l(Math.tanh(s * 5) * dec(u, last ? 2.4 : 8), 3400); return o - m(o, 90); }; }],
    shades: [.36, 0, .9, () => { const a = osc(), b = osc(), c = notes([[76, .1], [80, .16], [83, .22], [88, .28]], p => sq(p, .25) * .4, 6)(); return t => (sin(a(mix(2400, 4300, t / .1))) + sin(b(mix(3100, 5600, t / .1)))) * .5 * dec(t, 11) + c(t); }],
    arrive: [.8, 0, 2.8, () => { const g = bell(98, 1.3), a = [0, 1, 6].map(osc), l = low(); return t => g(t) * .8 + l(a.reduce((s, o, i) => s + saw(o(hz(56 + [0, 1, 6][i]) * (1 + Math.sin(t * 38) * .006))), 0), mix(300, 2600, t / 1.1)) * .5 * Math.min(1, t / .5) * Math.exp(-Math.max(0, t - 1) * 2.4); }],
    tread: [.55, .08, .3, () => { const a = osc(), l = low(); return t => sin(a(mix(95, 36, t / .1))) * dec(t, 13) + l(nz(), 500) * dec(t, 26); }],
    beat: [.6, .02, .5, () => { const a = osc(); return t => { const u = t < .2 ? t : t - .2; return sin(a(mix(88, 40, u / .1))) * dec(u, 22) * (t < .2 ? 1 : .75); }; }],
    gate: [.7, 0, 2.4, () => { const b = bell(147, 1.5), c = bell(220, 1.8), a = osc(), l = low(); return t => b(t) + (t > .35 ? c(t - .35) : 0) + l(saw(a(mix(90, 210, t / 1.2) + Math.sin(t * 60) * 12)), 1500) * .4 * Math.sin(Math.PI * Math.min(1, t / 1.2)); }],
    stun: [.5, .04, 1.1, () => { const a = osc(), b = osc(), l = low(); return t => l(sq(a(mix(1500, 130, Math.sqrt(t)) * (1 + .3 * sin(b(34)))), .25), 3800) * dec(t, 3.4); }],
    charm: [.42, 0, 1.3, notes([[72, 0], [76, .06], [79, .12], [83, .18], [84, .24], [88, .3], [91, .36], [96, .44]], p => tri(p) * .7 + sin(p) * .4, 4)],
    knob: [.75, .05, .16, () => { const a = osc(), h = low(); return t => { const n = nz(), u = t < .045 ? t : t - .045; return (n - h(n, 900)) * dec(u, 110, .001) + sin(a(mix(260, 90, u / .04))) * dec(u, 45, .001); }; }],
    deny: [.5, .03, .22, () => { const a = osc(), l = low(); return t => { const u = t % .1; return t > .2 ? 0 : sin(a(130)) * dec(u, 40, .001) + l(nz(), 1400) * dec(u, 60, .001); }; }],
    tape: [.8, 0, .95, () => { const a = osc(), l = low(), h = low(); return t => { const sl = t < .5 ? l(nz(), 1700) * .5 * Math.sin(Math.PI * t / .5) : 0; let s = sl; for (const [at, f, v] of [[.5, 150, 1], [.68, 95, 1.2], [.82, 210, .6]]) { const u = t - at; if (u >= 0 && u < .14) { const n = nz(); s += v * (sin(a(mix(f * 1.6, f, u / .03))) * dec(u, 30, .001) + (n - h(n, 1200)) * .5 * dec(u, 70, .001)); } } return s; }; }],
    reel: [.34, 0, 2, () => { const a = osc(), b = osc(), l = low(); return t => l(saw(a(mix(60, 172, t / .7))) * .6 + sq(b(mix(90, 258, t / .7)), .3) * .25 + nz() * .35, 1100) * Math.min(1, t * 6) * Math.min(1, (2 - t) * 2); }],
    whack: [.75, .05, .32, () => { const a = osc(), l = low(), h = low(); return t => { const n = nz(); return sin(a(mix(190, 48, t / .08))) * dec(t, 16) + (n - h(n, 1800)) * dec(t, 45, .001) * .9 + l(nz(), 900) * dec(t, 22) * .5; }; }],
    rev: [.6, .04, 1.4, () => { const a = osc(), b = osc(), l = low(), h = low(); return t => { const rpm = t < .25 ? mix(28, 70, t / .25) : t < .9 ? mix(70, 96, (t - .25) / .65) : mix(96, 30, (t - .9) / .5), s = saw(a(rpm * 2)) * (.6 + .4 * sq(b(rpm), .3)) + nz() * .35, o = l(Math.tanh(s * 3), 2400); return (o - h(o, 120)) * Math.min(1, t * 8); }; }],
    idle: [.3, .06, .5, () => { const a = osc(), b = osc(), l = low(); return t => l(Math.tanh((saw(a(52)) * (.5 + .5 * sq(b(26), .35)) + nz() * .3) * 3), 1300) * Math.sin(Math.PI * t / .5); }],
    poof: [.7, .03, 1, () => { const l = low(), a = osc(), b = osc(); return t => l(nz(), mix(5200, 250, t / .6)) * 1.2 * dec(t, 4.5) + sq(a(mix(900, 50, Math.sqrt(t / .7)) * (1 + .12 * sin(b(21)))), .5) * .4 * dec(t, 5); }],
    thunder: [.7, .1, 2.4, () => { const l = low(), k = low(); let r = 1; return t => { if (Math.random() < .0012) r = .6 + Math.random() * .8; r *= .99992; return k(l(nz(), mix(2600, 130, t / .35)), 1800) * r * dec(t, 1.5); }; }],
    dark: [.75, 0, 2, () => { const v = [62, 63, 68, 69, 74, 75].map(n => [osc(), n]), l = low(), b = osc(); return t => l(v.reduce((s, [o, n]) => s + saw(o(hz(n) * (1 - t * .05))), 0), 4200) * .22 * dec(t % .34 < .3 ? t : 9, 1.1) * (t < 1 ? 1 : .7) + sin(b(mix(120, 30, t / .5))) * dec(t, 3); }],
    win: [.5, 0, 2.6, notes([[57, 0], [64, .14], [69, .28], [73, .42], [76, .56], [81, .74], [73, .74], [69, .74]], p => sq(p, .25) * .35 + tri(p) * .6, 2.2)],
    crow: [.22, .12, .8, () => { const a = osc(), l = low(), h = low(); return t => { const u = t % .38; if (t > .76 || u > .24) return 0; const s = l(Math.tanh(saw(a(mix(760, 520, u / .24))) * 2 + nz() * 1.1), 2600); return (s - h(s, 600)) * Math.sin(Math.PI * u / .24); }; }],
    wind: [.2, .2, 4, () => { const l = low(), k = low(); return t => { const n = nz(); return (l(n, 520 + Math.sin(t * 1.7) * 240) - k(n, 220)) * Math.sin(Math.PI * t / 4) ** 2; }; }]
  };
  const cache = {}; return { SR, names: Object.keys(D), vol: n => D[n][0], wobble: n => D[n][1], get: n => cache[n] || (cache[n] = render(D[n][2], D[n][3])) };
})();

const Sound = (() => {
  let ac, sfx, music, speaker, snow, hum, mode = 'tv', on = true, timer, step = 0, next = 0; const bufs = {}, lastAt = {}, hz = n => 440 * Math.pow(2, (n - 69) / 12);
  try { on = localStorage.getItem('last-noelle-sound') !== 'off'; } catch (e) {}
  function build() {
    ac = new (window.AudioContext || window.webkitAudioContext)(); const out = ac.createDynamicsCompressor(), wet = ac.createGain(), d = ac.createDelay(1), fb = ac.createGain(), f = ac.createBiquadFilter(), send = ac.createGain();
    sfx = ac.createGain(); sfx.gain.value = .9; music = ac.createGain(); music.gain.value = .5; out.connect(ac.destination); sfx.connect(out); speaker = ac.createBiquadFilter(); speaker.type = 'lowpass'; speaker.frequency.value = mode === 'game' ? 18000 : 900; music.connect(speaker); speaker.connect(out);
    d.delayTime.value = .128; fb.gain.value = .42; f.type = 'lowpass'; f.frequency.value = 2600; send.gain.value = .4; wet.gain.value = .75; // the echo unit
    sfx.connect(send); speaker.connect(send); send.connect(d); d.connect(f); f.connect(fb); fb.connect(d); f.connect(wet); wet.connect(out);
    // television: a loop of static and a test tone, both silent until a channel asks for them
    const b = ac.createBuffer(1, 2 * SAMPLES.SR, SAMPLES.SR), n = b.getChannelData(0), s = ac.createBufferSource(), tf = ac.createBiquadFilter(), o = ac.createOscillator(); for (let i = 0; i < n.length; i++) n[i] = Math.round((Math.random() * 2 - 1) * 7) / 7;
    s.buffer = b; s.loop = true; tf.type = 'bandpass'; tf.frequency.value = 2600; tf.Q.value = .35; snow = ac.createGain(); snow.gain.value = 0; hum = ac.createGain(); hum.gain.value = 0; o.type = 'square'; o.frequency.value = 660; s.connect(tf); tf.connect(snow); snow.connect(out); o.connect(hum); hum.connect(out); s.start(); o.start();
  }
  function tone(n, t, len, type, vol, cut) {
    const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(); o.type = type; o.frequency.value = hz(n); f.type = 'lowpass'; f.frequency.value = cut;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(f); f.connect(g); g.connect(music); o.start(t); o.stop(t + len + .05);
  }
  const arp = [57, 64, 60, 69, 57, 65, 60, 68], bass = [33, 33, 29, 28];
  function tick() {
    if (mode === 'tv') { next = ac.currentTime + .05; step = 0; return; } // no score until the tape plays
    if (next < ac.currentTime - .5) next = ac.currentTime + .05;
    while (next < ac.currentTime + .25) {
      const bar = Math.floor(step / 16) % 4, i = step % 16;
      if (i % 2 === 0) tone(arp[i / 2] + (bar === 2 ? -4 : bar === 3 ? -1 : 0), next, .28, 'square', .035, 1300);
      if (i % 4 === 0) { tone(bass[bar], next, .42, 'sawtooth', .11, 260); tone(bass[bar] + 12, next, .12, 'square', .03, 500); }
      if (i === 0 && bar % 2 === 0) [57, 60, 64].forEach(n => tone(n + (bar ? -4 : 0), next, 4.2, 'sawtooth', .016, 700));
      step++; next += .145;
    }
  }
  function start() { if (!ac) build(); if (ac.state !== 'running') ac.resume(); if (!timer) { next = ac.currentTime + .08; timer = setInterval(tick, 60); } }
  function stop() { clearInterval(timer); timer = 0; if (ac) ac.suspend(); }
  // render the samples in small pieces so the first one plays without a hitch
  const queue = [...SAMPLES.names]; (function warm() { const n = queue.shift(); if (n) { SAMPLES.get(n); setTimeout(warm, 12); } })();
  return {
    get on() { return on; }, get info() { return { state: ac ? ac.state : 'none', mode, snow: snow ? snow.gain.value : 0 }; },
    unlock() { if (on && (!ac || ac.state !== 'running' || !timer)) start(); }, // browsers only allow sound after a tap, click or key
    toggle() { on = !on; on ? start() : stop(); try { localStorage.setItem('last-noelle-sound', on ? 'on' : 'off'); } catch (e) {} return on; },
    early() { if (on) { try { start(); } catch (e) {} } }, // some browsers allow sound straight away; the rest wait for the first tap
    tv(v, h) { if (!ac) return; snow.gain.setTargetAtTime(v * .2, ac.currentTime, .015); hum.gain.setTargetAtTime(h * .018, ac.currentTime, .015); },
    scene(m) { mode = m; if (ac) speaker.frequency.setTargetAtTime(m === 'game' ? 18000 : 900, ac.currentTime, .9); },
    hide(h) { if (!on || !ac) return; h ? stop() : start(); },
    play(n, pan = 0, gap = .04, pitch = 1) {
      if (!on || !ac || !timer) return; const t = ac.currentTime; if (t - (lastAt[n] || -9) < gap) return; lastAt[n] = t;
      if (!bufs[n]) { const a = SAMPLES.get(n); bufs[n] = ac.createBuffer(1, a.length, SAMPLES.SR); bufs[n].getChannelData(0).set(a); }
      const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = bufs[n]; s.playbackRate.value = pitch * (1 + (Math.random() * 2 - 1) * SAMPLES.wobble(n)); g.gain.value = SAMPLES.vol(n); s.connect(g);
      if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = Math.max(-.8, Math.min(.8, pan)); g.connect(p); p.connect(sfx); } else g.connect(sfx);
      s.start();
    }
  };
})();
