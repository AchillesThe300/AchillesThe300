// Home: the hospital across the wet street (blender/world_front.py). The rooms light up one after the other, the orange phone rings,
// a speech bubble says who is calling, and a green light runs to the right room. A click on a room calls it. The calls are made up.
import * as T from './vendor/three/three.module.min.js';
import { DESK } from './game.js';

const ORDER = [9, 0, 5, 7, 2, 3, 8, 4, 6, 1], GROUND = -5.12, PHONE = [0, -7.1];
export function createStreet({ live, mesh, copies, quad, small, still, shared, rooms, calls, tall, draw }) {
  const own = { pick: { value: -1 }, sent: { value: 0 }, rang: { value: -99 }, power: { value: still ? -99 : 1e6 }, said: { value: -99 } }, lit = { value: still ? -99 : 1e6 };      // lit: when the letters on the roof come on
  let n = 0, next = 0, state = 'wait', now = -1, started = false;

  // the rooms are dark until the power comes on, floor by floor
  const at = [], when = []; for (let f = 0; f < 3; f++) for (let c = 0; c < 5; c++) { at.push(-6.8 + 3.4 * c, -3.5 + 3 * f + 1.38 - 1.32, -12.96); when.push(.25 + f * .42 + Math.abs(c - 2) * .13 + ((c * 7 + f * 3) % 5) * .035); }
  const dark = mesh(copies(quad, 15, { at: [at, 3], when: [when, 1] }), live(
    'attribute vec3 at; attribute float when; varying vec2 p; varying float k; void main(){ p = position.xy * 2.; k = when; gl_Position = projectionMatrix * viewMatrix * vec4(at + vec3(position.x * 3.30, position.y * 2.80, 0.), 1.); }',
    `varying vec2 p; varying float k; uniform float time, power; void main(){ float r, w = opening(r), age = time - power - k, on = age < 0. ? 0. : age > .42 ? 1. : step(.42, fract(sin(floor(age * 24.) * 12.99 + floor(k * 100. + .5) * 7.7) * 43758.5)) * .8; gl_FragColor = vec4(.008, .012, .035, .94 * (1. - on) * w); }`, own, { blending: T.NormalBlending }), 3);

  // the phone rings: rings of light run over the wet road
  const wave = mesh(new T.PlaneGeometry(13, 13).rotateX(-Math.PI / 2), live(
    'varying vec2 p; void main(){ p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    `varying vec2 p; uniform float time, rang, sent, pick; void main(){ float r, w = opening(r), d = length(p), age = time - rang, s = 0.; for (float i = 0.; i < 3.; i++) { float a = age - i * .42; if (a > 0.) s += exp(-pow((d - 1.9 - a * 2.9) * 4.5, 2.)) * exp(-a * 1.5); }
      float hit = time - sent, g = pick > -.5 && hit > 0. ? exp(-pow((d - 1.9 - hit * 4.) * 4., 2.)) * exp(-hit * 2.2) : 0.; gl_FragColor = vec4((vec3(1.8,.62,.14) * s + vec3(.35,1.7,.8) * g) * smoothstep(6.4, 3.2, d) * w, 1.); }`, own), 3); wave.position.set(PHONE[0], GROUND, PHONE[1]);

  // the speech bubble
  const c = document.createElement('canvas'), g = c.getContext('2d'), map = new T.CanvasTexture(c), K = small ? .75 : 1; c.width = 1200 * K; c.height = 480 * K; map.colorSpace = T.NoColorSpace; map.generateMipmaps = true; map.anisotropy = 4;
  const lines = (words, wide) => { const out = ['']; for (const w of words.split(' ')) { const t = `${out.at(-1)} ${w}`.trim(); if (g.measureText(t).width > wide && out.at(-1)) out.push(w); else out[out.length - 1] = t; } return out; };
  function plate(dy, color) { g.fillStyle = color; g.beginPath(); g.roundRect(70, 22 + dy, 1104, 400, 58); g.fill(); g.beginPath(); g.moveTo(90, 206 + dy); g.lineTo(6, 330 + dy); g.lineTo(90, 312 + dy); g.fill(); }
  function write() {
    const [words, place] = DESK[now < 0 ? 0 : now], done = state === 'done'; g.setTransform(K, 0, 0, K, 0, 0); g.clearRect(0, 0, 1200, 480); for (let i = 26; i > 0; i -= 2) plate(i, done ? '#12804f' : '#d63900'); plate(0, '#fffaf3');
    g.textAlign = 'left'; g.textBaseline = 'alphabetic'; let size = 88, l; do { size -= 4; g.font = `700 ${size}px "Host Grotesk", sans-serif`; l = lines(`“${words}”`, 1010); } while (l.length > 3 || l.length * size * 1.16 > 262); g.fillStyle = '#0b1626'; const top = 66 + (262 - l.length * size * 1.16) / 2 + size * .86; l.forEach((t, i) => g.fillText(t, 122, top + i * size * 1.16));
    const tint = done ? '#0d7a49' : '#c23300'; g.fillStyle = tint; g.beginPath(); g.arc(143, 372, 15, 0, 7); g.fill(); g.font = '700 56px "Host Grotesk", sans-serif'; g.fillText(done ? (place.includes(' is ') ? place : `Connected to ${place}`) : 'Ringing', 176, 389); map.needsUpdate = true; draw();
  }
  const bubble = mesh(new T.PlaneGeometry(1, .4), live(
    'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    'uniform sampler2D map; varying vec2 u; void main(){ float r, w = opening(r); vec4 t = texture2D(map, u); if (t.a < .01) discard; gl_FragColor = vec4(t.rgb / max(t.a, .01) * min(t.a, 1.), t.a * w); }', { map: { value: map } }, { blending: T.NormalBlending, depthTest: false }), 8);
  const room = Math.min(1, Math.max(.72, innerWidth / innerHeight / 1.92)), spot = tall() ? { x: 0, y: -5.55, z: -6.3, wide: 4.6 } : { x: 1.15 + 2.6 * room, y: -3.92, z: -7.3, wide: 5.2 * room };      // a narrower window gets a smaller bubble
  bubble.position.set(spot.x, spot.y, spot.z); bubble.rotation.set(-.16, tall() ? 0 : -.20, 0); bubble.visible = still; bubble.scale.setScalar(spot.wide);

  function ring(i, t) { now = i; state = 'ring'; own.pick.value = -1; own.rang.value = own.said.value = t; next = t + 2.1; write(); }
  function connect(t) { state = 'done'; own.pick.value = now; own.sent.value = t; next = t + 4.2; write(); }
  const on = t => { own.power.value = t; lit.value = t + 1.5; state = 'wait'; own.pick.value = -1; next = t + 2.6; };
  if (still) { now = 9; state = 'done'; own.pick.value = 9; own.sent.value = 2; } write(); document.fonts?.load('700 40px "Host Grotesk"').then(write).catch(() => {});
  const P = new T.Vector3(), lines3d = calls([PHONE[0], -3.72, PHONE[1]], { pick: own.pick, sent: own.sent }); lines3d.visible = still;
  return {
    lit, parts: [lines3d, dark, wave, bubble], power: () => on(shared.time.value),
    tick(t, seen, clear) {      // clear: 0 while the words cover the phone
      if (still) { bubble.visible = clear; return; } if (!started) { if (seen < .6) return; started = true; on(t); }
      if (t > next) { if (state === 'ring') connect(t); else ring(ORDER[n++ % ORDER.length], t); }
      lines3d.visible = t > own.power.value + 1.7;
      const k = state === 'wait' ? Math.max(0, 1 - (t - own.power.value) * 4) : Math.min(1, (t - own.said.value) * 4.5), pop = 1 + .10 * Math.sin(Math.min(1, k) * Math.PI); bubble.visible = clear && now >= 0 && k > .02 && (state !== 'wait'); bubble.scale.setScalar(spot.wide * k * pop); bubble.position.y = spot.y + Math.sin(t * 1.3) * .04; bubble.rotation.z = state === 'ring' ? Math.sin(t * 34) * .010 * Math.max(0, 1 - (t - own.rang.value)) : 0;
    },
    point() {}, strike(i) { if (still) { now = i; connect(2); own.sent.value = 2; return; } ring(i, shared.time.value); next = shared.time.value + .9; },
    // which room is under the pointer, or -1
    hit(x, y, camera) { P.set(x * 2 - 1, 1 - y * 2, .5).unproject(camera).sub(camera.position); if (P.z > -.01) return -1; const t = (-13.2 - camera.position.z) / P.z, a = camera.position.x + P.x * t, b = camera.position.y + P.y * t; return rooms.findIndex(([c, d]) => Math.abs(a - c) < 1.62 && Math.abs(b - d) < 1.36); },
  };
}
