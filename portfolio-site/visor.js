// Hands-on: the visor of the orange suit plays what David saw at IMTS 2026. The suit itself is drawn by blender/world_suit.py; the glass here has the same shape.
import * as T from './vendor/three/three.module.min.js';

const EYE = 12, HEAD = [0, 4.2, EYE + .12], VIS = [1.10, 1.17, 1.10], OPEN = [.93, .77], POW = 2.7;
// one list for each row of the page. part: which piece of the photo the visor shows (left, top, width, height, from 0 to 1). clip: a video, with the photo as its first picture.
export const SEEN = [
  [{ file: 'imts-artemis', part: [.085, 0, .915, 1], say: 'A group photo at the Artemis III wall, next to the Orion crew suit' },
   { file: 'me-artemis', part: [0, .09, 1, .814], say: 'Next to the Orion crew survival suit' },
   { file: 'imts-badge', part: [0, .2484, 1, .6148], say: 'My badge from the Smartforce Student Summit' }],
  [{ file: 'imts-google', part: [0, .1941, 1, .6148], say: 'At Google’s wall: “Where human ingenuity meets Google AI”' }],
  [{ file: 'imts-weldclip-still', clip: 'imts-weldclip', part: [0, .08, 1, .656], say: 'Welding in virtual reality. The weld shows on the screen above.' },
   { file: 'imts-weld', part: [.0242, .4028, .9758, .4588], say: 'Lincoln Electric’s virtual welding trainer' }],
  [{ file: 'imts-race-still', clip: 'imts-race', part: [0, .10, 1, .656], say: 'Driving the racing simulator at the HEIDENHAIN booth' }],
  [{ file: 'imts-fuel', part: [0, .3106, 1, .6148], say: 'What goes into solid rocket fuel, one jar for each part' },
   { file: 'imts-fuel2', part: [0, .2523, 1, .6148], say: 'Aluminum powder, iron oxide and ammonium perchlorate' }],
  [{ file: 'imts-robot', part: [0, 0, 1, 1], say: 'A small robot design, saved in line for the 3D printer' },
   { file: 'imts-fanuc', part: [0, .2174, 1, .6148], say: 'FANUC’s certified robot training' },
   { file: 'imts-makino', part: [.2953, .022, .7047, .5191], say: 'At the Makino booth' },
   { file: 'me-imts', part: [0, .15, 1, .82], say: 'One hundred years of IMTS' }],
];
export const ALBUM = SEEN.flatMap((list, row) => list.map(q => ({ ...q, row })));

const kept = new Map();                                       // pictures already on the graphics card
export function createVisor({ live, mesh, lights, small, still, shared, rnd, draw }) {
  // ---------- the glass ----------
  const N = 72, M = 14, pos = [0, HEAD[2] - EYE, -HEAD[1] + VIS[1] + .02], at = [0, 0], idx = [];
  for (let j = 1; j <= M; j++) for (let i = 0; i < N; i++) {
    const a = i * 2 * Math.PI / N, e = (Math.abs(Math.cos(a) / OPEN[0]) ** POW + Math.abs(Math.sin(a) / OPEN[1]) ** POW) ** (-1 / POW) * .985 * j / M, x = e * Math.cos(a), z = e * Math.sin(a);
    pos.push(x, z + HEAD[2] - EYE, -HEAD[1] + VIS[1] * Math.sqrt(Math.max(0, 1 - (x / VIS[0]) ** 2 - (z / VIS[2]) ** 2)) + .02); at.push(x / OPEN[0], z / OPEN[1]);
    const k = 1 + (j - 1) * N + i, n = 1 + (j - 1) * N + (i + 1) % N; if (j === 1) idx.push(0, k, n); else idx.push(k - N, k, n, k - N, n, n - N);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('at', new T.Float32BufferAttribute(at, 2)); g.setIndex(idx);
  const none = new T.DataTexture(new Uint8Array([2, 4, 9, 255]), 1, 1); none.needsUpdate = true;
  const u = { a: { value: none }, b: { value: none }, pa: { value: new T.Vector4(0, 0, 1, 1) }, pb: { value: new T.Vector4(0, 0, 1, 1) }, k: { value: 1 }, on: { value: 0 }, over: { value: 0 } };
  const glass = mesh(g, live('attribute vec2 at; varying vec2 p; void main(){ p = at; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    `varying vec2 p; uniform sampler2D a, b; uniform vec4 pa, pb; uniform float k, on, over, time;
      void main(){ float r, w = opening(r), R = pow(pow(abs(p.x), 2.7) + pow(abs(p.y), 2.7), 1. / 2.7); vec2 q = .5 + p * (.5 - .045 * (1. - dot(p, p) * .5)); q.y = 1. - q.y;
        vec3 A = texture2D(a, pa.xy + pa.zw * q).rgb, B = texture2D(b, pb.xy + pb.zw * q).rgb; float edge = abs(p.y) - k * 1.1, line = exp(-edge * edge * 700.) * step(k, .995);
        vec3 c = mix(A, B, k >= .995 ? 1. : smoothstep(.03, -.03, edge)); c *= mix(1., .30, smoothstep(.70, 1., R)); c += vec3(.35,.80,1.) * line * .9;
        c += vec3(.55,.75,1.) * .11 * exp(-pow((p.x + p.y * .45 - (fract(time * .07) * 7. - 3.5)) * 2.6, 2.)); c += vec3(.20,.62,1.) * smoothstep(.80, 1., R) * (.16 + .75 * over);
        c += vec3(.75,.85,1.) * .16 * smoothstep(.10, .0, abs(length(p - vec2(-.02, -.28)) - 1.02)) * smoothstep(.25, .85, p.y) * smoothstep(1., .85, R);
        gl_FragColor = vec4(c, on * w * smoothstep(1., .975, R) * mix(.98, .86, smoothstep(.75, 1., R))); }`, u, { blending: T.NormalBlending, depthTest: false }), 6);

  // ---------- what plays ----------
  const WH = small ? [640, 525] : [1024, 840];
  async function get(q) {
    if (kept.has(q.file)) return kept.get(q.file);
    const blob = await fetch(`img/${q.file}.webp`).then(r => { if (!r.ok) throw r.status; return r.blob(); }), full = await createImageBitmap(blob), [x, y, w, h] = q.part;
    const box = document.createElement('canvas'); [box.width, box.height] = WH; box.getContext('2d').drawImage(full, x * full.width, y * full.height, w * full.width, h * full.height, 0, 0, ...WH); full.close?.();
    const t = new T.CanvasTexture(box); t.flipY = false; t.minFilter = T.LinearFilter; t.generateMipmaps = false; t.anisotropy = 4; const it = { t, part: [0, 0, 1, 1] }; kept.set(q.file, it); return it;
  }
  function film(q) {
    if (q.film) return q.film; const v = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, preload: 'auto', src: `clips/${q.clip}.mp4` });
    const t = new T.VideoTexture(v); t.flipY = false; t.generateMipmaps = false; t.minFilter = T.LinearFilter; return q.film = { v, t, part: q.part };
  }
  let row = -1, step = 0, turn = 0, since = 0, seen = 0, last = 0, now = null, wanted = 0;
  const put = (key, it) => { u[key].value = it.t; u['p' + key].value.set(...it.part); };
  async function play(r, s, soft) {
    const list = SEEN[r]; if (!list) return; row = r; step = (s + list.length) % list.length; const mine = ++turn, q = list[step];
    try { const it = await get(q); if (mine !== turn) return; if (now && now !== it) { u.a.value = u.b.value; u.pa.value.copy(u.pb.value); u.k.value = still ? 1 : 0; } put('b', it); now = it; since = 0; u.on.value = still ? 1 : Math.max(u.on.value, .01); wanted = 1; draw(); if (!soft && list.length > 1) get(list[(step + 1) % list.length]).catch(() => {}); } catch (e) { console.warn('A photo could not load', q.file, e); }
  }
  // it runs only while it is on screen: the change from one picture to the next, and the video
  glass.onBeforeRender = () => {
    const t = performance.now(), dt = Math.min(.1, (t - seen) / 1000); seen = t; if (still || row < 0) return;
    if (u.on.value < 1 && wanted) u.on.value = Math.min(1, u.on.value + dt * 2); if (u.k.value < 1) u.k.value = Math.min(1, u.k.value + dt * 1.5); u.over.value += (last - u.over.value) * .12;
    const q = SEEN[row][step]; since += dt;
    if (q.clip) { const f = film(q); if (f.v.paused) f.v.play().catch(() => {}); if (f.v.readyState > 2 && f.v.currentTime > .05 && u.b.value !== f.t && u.k.value >= 1) put('b', f); }
    if (SEEN[row].length > 1 && since > (q.clip ? 9 : 4.6)) { since = -9; play(row, step + 1, true); }
  };
  const rest = setInterval(() => { for (const q of ALBUMS()) if (q.film && !q.film.v.paused && (performance.now() - seen > 400 || SEEN[row]?.[step] !== q)) q.film.v.pause(); }, 500);
  function* ALBUMS() { for (const l of SEEN) yield* l; }
  glass.material.addEventListener('dispose', () => { clearInterval(rest); for (const q of ALBUMS()) q.film?.v.pause(); });

  // ---------- lamps on the helmet and on the launch pad, and the sun on the water ----------
  const list = [[-.83, .92, -3.44, 1.1, .95, .75, .50, 2, .1], [.83, .92, -3.44, 1.1, .95, .75, .50, 2, .1], [44.6, 81.2, -128, 1.9, .16, .08, 9, 1, 0]];
  for (let i = 0; i < (small ? 40 : 110); i++) { const y = 26 + rnd() * 70, x = (rnd() * 2 - 1) * y * 1.1 + 12; list.push([x, -EYE + .3, -y, 1.5, .62 + .3 * rnd(), .42, .02 * y, 0, rnd()]); }

  const ray = new T.Vector3();
  return {
    parts: [glass, lights(list)],
    get step() { return step; }, get row() { return row; },
    strike(i) { play(i, 0); }, calm(i) { play(i, 0); }, point(i) { last = i >= 0 ? 1 : 0; if (still) return; },
    hit(x, y, camera) { ray.set(x * 2 - 1, 1 - y * 2, .5).unproject(camera).sub(camera.position); if (ray.z > -.01) return -1; const k = (-3.25 - camera.position.z) / ray.z, X = (camera.position.x + ray.x * k) / OPEN[0], Y = (camera.position.y + ray.y * k - .12) / OPEN[1]; return Math.abs(X) ** POW + Math.abs(Y) ** POW < 1 ? 0 : -1; },
  };
}
