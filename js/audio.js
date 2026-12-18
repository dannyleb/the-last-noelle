// Synth score and effects, all generated. Nothing plays until the sound button is pressed.
const Sound = (() => {
  let ac, out, on = false, timer, step = 0, next = 0;
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  function tone(n, t, len, type, vol, cut = 1800, slide = 0) {
    const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
    o.type = type; o.frequency.setValueAtTime(hz(n), t); if (slide) o.frequency.exponentialRampToValueAtTime(hz(n + slide), t + len);
    f.type = 'lowpass'; f.frequency.value = cut; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0008, t + len);
    o.connect(f).connect(g).connect(out); o.start(t); o.stop(t + len + .05);
  }
  function noise(t, len, vol, freq, type = 'bandpass') {
    const b = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = type; f.frequency.value = freq; g.gain.value = vol; s.connect(f).connect(g).connect(out); s.start(t);
  }
  const arp = [57, 64, 60, 69, 57, 65, 60, 68], bass = [33, 33, 29, 28];
  function tick() {
    while (next < ac.currentTime + .25) {
      const bar = Math.floor(step / 16) % 4, i = step % 16;
      if (i % 2 === 0) tone(arp[i / 2 % 8] + (bar === 2 ? -4 : bar === 3 ? -1 : 0), next, .28, 'square', .035, 1300);
      if (i % 4 === 0) { tone(bass[bar], next, .42, 'sawtooth', .11, 260); tone(bass[bar] + 12, next, .12, 'square', .03, 500); }
      if (i === 0 && bar % 2 === 0) [57, 60, 64].forEach(n => tone(n + (bar ? -4 : 0), next, 4.2, 'sawtooth', .016, 700));
      step++; next += .145;
    }
  }
  const fx = {
    light: t => { noise(t, .18, .25, 2600); tone(76, t + .03, .3, 'triangle', .08); tone(83, t + .09, .35, 'triangle', .06); },
    out: t => noise(t, .4, .22, 700),
    grab: t => tone(52, t, .09, 'square', .06, 1200, 7), drop: t => tone(45, t, .12, 'square', .08, 700, -7),
    bark: t => { tone(58, t, .09, 'sawtooth', .16, 1400, -9); tone(56, t + .15, .11, 'sawtooth', .16, 1300, -10); }, yip: t => { tone(68, t, .08, 'sawtooth', .12, 2200, -6); tone(70, t + .13, .09, 'sawtooth', .12, 2200, -8); },
    riff: t => [40, 40, 52, 40, 51, 40, 47, 46].forEach((n, i) => [n, n + 7].forEach(m => tone(m, t + i * .13, i === 7 ? .8 : .16, 'sawtooth', .1, 2400))),
    shades: t => [64, 67, 71, 74].forEach((n, i) => tone(n, t + i * .09, .4, 'square', .05)),
    arrive: t => { tone(38, t, 2.2, 'sawtooth', .16, 400, -2); tone(80, t, 1.8, 'sawtooth', .03, 2500, 1); tone(81, t, 1.8, 'sawtooth', .03, 2500, -1); },
    poof: t => { noise(t, .6, .35, 900); tone(60, t, .5, 'square', .09, 1400, -24); },
    dark: t => [74, 75, 80, 81].forEach(n => tone(n, t, 1.6, 'sawtooth', .07, 3400)), win: t => [57, 64, 69, 73, 76].forEach((n, i) => tone(n, t + i * .13, 1.6, 'triangle', .1))
  };
  return {
    play(n) { if (on) fx[n](ac.currentTime + .01); },
    toggle() {
      on = !on;
      if (on) { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = .8; const c = ac.createDynamicsCompressor(); out.connect(c).connect(ac.destination); } ac.resume(); next = ac.currentTime + .08; step = 0; timer = setInterval(tick, 60); }
      else { clearInterval(timer); ac.suspend(); }
      return on;
    },
    hide(h) { if (on) { if (h) { clearInterval(timer); ac.suspend(); } else { ac.resume(); next = ac.currentTime + .08; timer = setInterval(tick, 60); } } }
  };
})();
