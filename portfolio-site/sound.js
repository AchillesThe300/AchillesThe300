// Quiet sound, made in the browser: no files. Off until the visitor turns it on.
// Outside you hear the engine and the wind. Behind each window you hear that place. The band in the parade plays only when somebody clicks it, also with the sound off.
export function createSound() {
  let ctx = null, out = null, stage = null, rest = 0, beds = {}, timer = 0, on = false, now = { inside: 0, world: null, height: 0, power: 1 };
  const noise = (seconds, brown) => { const n = ctx.sampleRate * seconds, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); let q = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; q = brown ? (q + .02 * w) / 1.02 : w; d[i] = brown ? q * 3.5 : w; }
    const f = Math.floor(ctx.sampleRate * .4); for (let i = 0; i < f; i++) { const k = i / f; d[i] = d[i] * k + d[n - f + i] * (1 - k); } const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.loopEnd = seconds - .4; s.start(); return s; };
  const filter = (type, f, q = .7) => { const x = ctx.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; return x; };
  const gain = v => { const g = ctx.createGain(); g.gain.value = v; return g; };
  const tone = (f, v, type = 'sine') => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.start(); const g = gain(v); o.connect(g); return g; };
  const sway = (param, base, amount, rate) => { const o = ctx.createOscillator(), g = gain(amount); o.frequency.value = rate; param.value = base; o.connect(g); g.connect(param); o.start(); };
  const line = (...parts) => { for (let i = 1; i < parts.length; i++) parts[i - 1].connect(parts[i]); return parts[parts.length - 1]; };
  const bed = (name, ...ends) => { const g = beds[name] = gain(0); ends.forEach(e => e.connect(g)); g.connect(out); };

  function make() {
    ctx = new (window.AudioContext || window.webkitAudioContext)(); out = gain(0); const soft = ctx.createDynamicsCompressor(); out.connect(soft); soft.connect(ctx.destination); stage = gain(.75); stage.connect(soft);
    const deep = noise(5, true), hiss = noise(4, false);
    { const f = filter('lowpass', 150), g = gain(.9); sway(g.gain, .8, .18, .9); bed('engine', line(deep, f, g), tone(46, .10)); }
    { const f = filter('bandpass', 420, .8), g = gain(.12); sway(f.frequency, 430, 190, .07); sway(g.gain, .10, .05, .11); bed('wind', line(hiss, f, g)); }
    bed('space', tone(55, .05), tone(82.4, .035), tone(110.3, .018));
    { const f = filter('bandpass', 300, 2.2), g = gain(.2), low = filter('lowpass', 240); sway(f.frequency, 330, 160, .06); sway(g.gain, .15, .08, .09); bed('mars', line(hiss, f, g), line(deep, low, gain(.35))); }
    { const a = filter('highpass', 900), b = filter('lowpass', 5200), low = filter('lowpass', 420); bed('pho', line(hiss, a, b, gain(.060)), line(deep, low, gain(.14))); }
    { const f = filter('highpass', 3300), g = gain(.05); sway(g.gain, .045, .018, 5.3); const roar = filter('bandpass', 190, .6), r = gain(.4); sway(r.gain, .36, .12, 2.1); bed('wok', line(hiss, f, g), line(deep, roar, r)); }
    { const f = filter('bandpass', 760, .5); bed('gpu', line(hiss, f, gain(.055)), tone(120, .030), tone(240, .012), tone(359, .005)); }
    { const f = filter('lowpass', 320); bed('phone', line(deep, f, gain(.22))); }
    { const f = filter('bandpass', 700, .6), g = gain(.10); sway(g.gain, .085, .035, .23); bed('parade', line(hiss, f, g)); }                       // a crowd, far away
    { const f = filter('lowpass', 420); bed('google', line(deep, f, gain(.20))); }
    let beat = 0; timer = setInterval(() => { if (!on || document.hidden) return; beat++;
      if (now.inside > .7 && (now.world === 'phone' || now.world === 'front') && beat % 9 === 2) ring(); if (now.inside > .7 && now.world === 'wok') crackle(); if (now.inside > .7 && now.world === 'google' && Math.random() < .6) typing(); if (now.inside > .7 && now.world === 'pho' && beat % 2) drop(); }, 1000);
  }
  // a desk phone, far enough away to be polite
  function ring() { const t = ctx.currentTime; for (const at of [0, .5]) for (const f of [660, 830]) { const o = ctx.createOscillator(), g = gain(0); o.frequency.value = f; g.gain.setValueAtTime(0, t + at); g.gain.linearRampToValueAtTime(.022, t + at + .02); g.gain.setValueAtTime(.022, t + at + .28); g.gain.exponentialRampToValueAtTime(.0004, t + at + .42); o.connect(g); g.connect(out); o.start(t + at); o.stop(t + at + .45); } }
  // somebody in the workshop typing
  function typing() { const t = ctx.currentTime; for (let i = 0; i < 7; i++) { const at = t + i * .11 + Math.random() * .07, o = ctx.createOscillator(), g = gain(0); o.type = 'triangle'; o.frequency.value = 1100 + Math.random() * 700; g.gain.setValueAtTime(.010 * Math.random() + .003, at); g.gain.exponentialRampToValueAtTime(.0001, at + .022); o.connect(g); g.connect(out); o.start(at); o.stop(at + .04); } }
  function crackle() { const t = ctx.currentTime; for (let i = 0; i < 4; i++) { const at = t + Math.random(), o = ctx.createOscillator(), g = gain(0); o.type = 'triangle'; o.frequency.value = 1500 + Math.random() * 2600; g.gain.setValueAtTime(.014 * Math.random(), at); g.gain.exponentialRampToValueAtTime(.0001, at + .03); o.connect(g); g.connect(out); o.start(at); o.stop(at + .05); } }
  function drop() { const t = ctx.currentTime + Math.random() * .6, o = ctx.createOscillator(), g = gain(0), f = 900 + Math.random() * 900; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.7, t + .06); g.gain.setValueAtTime(.012, t); g.gain.exponentialRampToValueAtTime(.0001, t + .11); o.connect(g); g.connect(out); o.start(t); o.stop(t + .13); }
  // the call game: a call connects, or it was the wrong department
  function blip(notes, v) { const t = ctx.currentTime; notes.forEach((f, i) => { const o = ctx.createOscillator(), g = gain(0), at = t + i * .11; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + .015); g.gain.exponentialRampToValueAtTime(.0004, at + .32); o.connect(g); g.connect(out); o.start(at); o.stop(at + .36); }); }
  // ---------- the marching band ----------
  let rattle = null;
  function horn(f, long, reed) {            // a saxophone is full and a little rough, a clarinet is round and hollow
    const t = ctx.currentTime, g = gain(0), low = filter('lowpass', reed ? 1500 : 900, reed ? .5 : 1.4), v = reed ? .15 : .17, o = [[reed ? 'square' : 'sawtooth', 1, .5], [reed ? 'triangle' : 'square', 1, .28], ['sine', reed ? 3 : .5, reed ? .10 : .22]], wave = ctx.createOscillator(), bend = gain(0);
    wave.frequency.value = 5.2; bend.gain.setValueAtTime(0, t + .12); bend.gain.linearRampToValueAtTime(f * .008, t + .34); wave.connect(bend); wave.start(t); wave.stop(t + long + .3);
    low.frequency.setValueAtTime(reed ? 900 : 500, t); low.frequency.exponentialRampToValueAtTime(reed ? 2100 : 2700, t + .07); low.frequency.exponentialRampToValueAtTime(reed ? 1500 : 1500, t + long);
    for (const [type, times, loud] of o) { const x = ctx.createOscillator(), l = gain(loud); x.type = type; x.frequency.setValueAtTime(f * times * .975, t); x.frequency.exponentialRampToValueAtTime(f * times, t + .05); bend.connect(x.frequency); line(x, l, low); x.start(t); x.stop(t + long + .3); }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .035); g.gain.linearRampToValueAtTime(v * .72, t + .14); g.gain.setValueAtTime(v * .72, t + Math.max(.15, long - .06)); g.gain.exponentialRampToValueAtTime(.0004, t + long + .16); line(low, g, stage);
  }
  function drum(big) {
    const t = ctx.currentTime, o = ctx.createOscillator(), g = gain(0); o.frequency.setValueAtTime(big ? 120 : 230, t); o.frequency.exponentialRampToValueAtTime(big ? 46 : 150, t + .12); g.gain.setValueAtTime(big ? .55 : .16, t); g.gain.exponentialRampToValueAtTime(.0004, t + (big ? .5 : .14)); line(o, g, stage); o.start(t); o.stop(t + .6);
    if (!rattle) { rattle = ctx.createBuffer(1, ctx.sampleRate * .3, ctx.sampleRate); const d = rattle.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const n = ctx.createBufferSource(), f = filter(big ? 'lowpass' : 'highpass', big ? 300 : 1700), h = gain(0); n.buffer = rattle; h.gain.setValueAtTime(big ? .22 : .17, t); h.gain.exponentialRampToValueAtTime(.0004, t + (big ? .06 : .19)); line(n, f, h, stage); n.start(t); n.stop(t + .28);
  }
  const NOTES = [261.63, 293.66, 329.63, 349.23, 392, 440];
  const to = (g, v) => g.gain.setTargetAtTime(v, ctx.currentTime, .45);
  function mix() {
    if (!ctx) return; const { inside, world, height, power } = now, away = 1 - Math.min(1, inside * 1.15);
    to(beds.engine, away * (.35 + .4 * power) * (1 - .45 * height)); to(beds.wind, away * (1 - height)); to(beds.space, away * height);
    for (const n of ['mars', 'pho', 'wok', 'gpu', 'google', 'phone', 'parade']) to(beds[n], n === (world === 'front' ? 'phone' : world) ? inside : 0);
  }
  return {
    get on() { return on; },
    toggle() { on = !on; if (on && !ctx) make(); if (on) ctx.resume(); out.gain.cancelScheduledValues(0); out.gain.setTargetAtTime(on ? .8 : 0, ctx.currentTime, on ? .5 : .12); if (!on) { clearTimeout(rest); rest = setTimeout(() => { if (!on) ctx.suspend(); }, 700); } mix(); return on; },
    play(name) { if (!on || !ctx) return; if (name === 'ring') ring(); else if (name === 'push') drum(true); else if (name === 'fax') blip([2100, 2100, 2100, 1100, 1650, 1850, 1650, 1850, 1300, 2100, 1300, 2100, 1750, 1850, 1700], .016); else if (name === 'key') blip([1180], .02); else blip(name === 'yes' ? [523, 784, 1047] : [220, 185], .05); },
    // a key on the phone: the two tones a real one makes
    key(k) {
      const i = '123456789*0#'.indexOf(k); if (i < 0) return; if (!ctx) { make(); out.gain.value = 0; } ctx.resume(); clearTimeout(rest); if (!on) rest = setTimeout(() => { if (!on) ctx.suspend(); }, 1500);
      const t = ctx.currentTime + .01; for (const f of [[697, 770, 852, 941][Math.floor(i / 3)], [1209, 1336, 1477][i % 3]]) { const o = ctx.createOscillator(), g = gain(0); o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.045, t + .008); g.gain.setValueAtTime(.045, t + .15); g.gain.linearRampToValueAtTime(0, t + .19); line(o, g, stage); o.start(t); o.stop(t + .2); }
    },
    // one player: 'sax', 'clarinet', 'snare' or 'bass', which note, and how long in seconds
    note(plays, n = 0, long = .5) {
      if (!ctx) { make(); out.gain.value = 0; } ctx.resume(); clearTimeout(rest); if (!on) rest = setTimeout(() => { if (!on) ctx.suspend(); }, 4000);
      if (plays === 'bass' || plays === 'snare') drum(plays === 'bass'); else horn(NOTES[n], long, plays === 'clarinet');
    },
    set(state) { now = state; if (on) mix(); },
    pause(hidden) { if (on) hidden ? ctx.suspend() : ctx.resume(); },
  };
}
