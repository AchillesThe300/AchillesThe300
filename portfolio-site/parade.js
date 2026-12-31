// The parade: the live parts of the street (confetti, fireworks, flashes, running lights) and the band you can play.
// Clicking a player lights that person up and sends the note into the air. The sound itself is made in sound.js.
import * as T from './vendor/three/three.module.min.js';

// every player from left to right: how far right and how far away (meters), what they play, and where the sound comes out (right, up, forward). A drum sends out a ring, the others also a note. The numbers come from blender/world_parade.py.
export const BAND = [
  { x: -3.20, d: 6.6, plays: 'sax', note: 0, bell: [-3.12, -.60, -5.91], tint: [1., .30, .18] },
  { x: -2.75, d: 8.5, plays: 'clarinet', note: 1, bell: [-2.67, -.74, -7.86], tint: [.30, .52, 1.] },
  { x: -1.22, d: 5.7, plays: 'sax', note: 2, bell: [-1.20, -.60, -5.0], tint: [1., .58, .12] },
  { x: -1.12, d: 9.6, plays: 'snare', note: 0, bell: [-1.10, -.62, -9.14], tint: [.20, .80, 1.] },
  { x: 0, d: 7.6, plays: 'bass', note: 0, bell: [0, -.68, -6.88], tint: [1., .96, .88] },
  { x: 1.12, d: 9.6, plays: 'snare', note: 1, bell: [1.10, -.62, -9.14], tint: [1., .40, .74] },
  { x: 1.22, d: 5.7, plays: 'sax', note: 3, bell: [1.16, -.60, -5.01], tint: [1., .88, .22] },
  { x: 2.75, d: 8.5, plays: 'clarinet', note: 4, bell: [2.67, -.74, -7.86], tint: [.72, .40, 1.] },
  { x: 3.20, d: 6.6, plays: 'sax', note: 5, bell: [3.08, -.60, -5.91], tint: [.30, .92, .40] },
];
const COLORS = [[.95, .16, .10], [1., .62, .06], [.14, .46, .98], [.14, .74, .36], [.94, .92, .88], [.92, .24, .56]];

export function createParade({ live, mesh, copies, quad, lights, small, still, shared, rnd }) {
  const span = (a, b) => a + (b - a) * rnd(), MANY = 14, KINDS = 4;

  // ---------- what happens when somebody plays ----------
  const pen = document.createElement('canvas'), g = pen.getContext('2d'); pen.width = 256; pen.height = 128; g.fillStyle = '#fff'; g.strokeStyle = '#fff';
  const head = (x, y) => { g.save(); g.translate(x, y); g.rotate(-.35); g.beginPath(); g.ellipse(0, 0, 17, 12, 0, 0, 7); g.fill(); g.restore(); };
  head(42, 98); g.fillRect(53, 24, 6, 72); g.beginPath(); g.moveTo(56, 24); g.bezierCurveTo(60, 46, 90, 48, 80, 80); g.bezierCurveTo(82, 60, 66, 56, 56, 52); g.fill();
  head(160, 100); head(214, 92); g.fillRect(171, 30, 6, 68); g.fillRect(225, 22, 6, 68); g.beginPath(); g.moveTo(171, 30); g.lineTo(231, 22); g.lineTo(231, 38); g.lineTo(171, 46); g.fill();
  const glyphs = new T.CanvasTexture(pen); glyphs.colorSpace = T.NoColorSpace;
  const at = new Float32Array(MANY * KINDS * 3), tint = new Float32Array(MANY * KINDS * 3), how = new Float32Array(MANY * KINDS * 3).fill(-99), shape = copies(quad, MANY * KINDS, { at: [at, 3], tint: [tint, 3], how: [how, 3] });
  const plays = mesh(shape, live(
    `attribute vec3 at, tint, how; uniform float time; varying vec2 u; varying vec3 c; varying float k, a, s;
      void main(){ float t = time - how.x; k = how.y; s = how.z; c = tint; u = position.xy * 2.; vec3 p = at; vec2 e = position.xy; float life = k < 1.5 ? 2.6 : k < 2.5 ? .8 : 1.3; a = step(0., t) * step(t, life);
        if (k < 1.5) { float q = t - k * .16, way = k < .5 ? -1. : 1.; a *= smoothstep(0., .10, q) * smoothstep(life, life - .9, t); p += vec3(way * (.16 + .34 * q) + sin(q * 3.4 + s * 9.) * .12, .30 + 1.35 * q - .17 * q * q, .45); float z = .62 * (1. - .55 * exp(-q * 9.)) * (.9 + .25 * k), r = sin(q * 2.8 + s * 5.) * .28; e = mat2(cos(r), sin(r), -sin(r), cos(r)) * e * z; }
        else if (k < 2.5) { a *= pow(1. - t / life, 1.6); e *= .5 + 2.9 * sqrt(max(0., t)); p.z += .3; }
        else { a *= exp(-t * 2.6); e *= vec2(2.3, 8.6); p.y += 2.35; }
        if (a < .003) { gl_Position = vec4(3., 3., 3., 1.); return; } vec4 v = viewMatrix * vec4(p, 1.); v.xy += e; gl_Position = projectionMatrix * v; }`,
    `uniform sampler2D map; varying vec2 u; varying vec3 c; varying float k, a, s;
      void main(){ float r, w = opening(r), f; vec3 q = c;
        if (k < 1.5) { vec2 m = vec2((u.x * .5 + .5) * .5 + step(.5, fract(s * 3. + k * .5)) * .5, u.y * .5 + .5); f = texture2D(map, m).r; float glow = max(0., 1. - length(u)); q = mix(c, vec3(1.), .22 * f) * f * 1.25 + c * glow * glow * .28; f = 1.; }
        else if (k < 2.5) { float d = length(u); f = smoothstep(.14, 0., abs(d - .82)) * .55 + smoothstep(.82, .2, d) * .05; }
        else { float y = u.y * .5 + .5, x = abs(u.x) / mix(.95, .34, y); f = smoothstep(1., .15, x) * smoothstep(1., .55, y) * smoothstep(0., .05, y) * .17; }
        gl_FragColor = vec4(q * f * a * w, 1.); }`, { map: { value: glyphs } }, { depthTest: false }), 7);
  let turn = 0;
  function strike(i) {
    const p = BAND[i], n = turn++ % MANY, drum = p.plays === 'bass' || p.plays === 'snare', now = shared.time.value - (still ? .35 : 0);
    for (let k = 0; k < KINDS; k++) { const q = n * KINDS + k; at.set(p.bell, q * 3); tint.set(p.tint, q * 3); how.set([drum && k < 2 ? -99 : now, k, (turn * .37) % 1], q * 3); }
    for (const [name, data] of [['at', at], ['tint', tint], ['how', how]]) { const b = shape.attributes[name]; b.array.set(data); b.needsUpdate = true; }
    if (still) setTimeout(() => { how.fill(-99); shape.attributes.how.array.set(how); shape.attributes.how.needsUpdate = true; }, 1200);
  }
  // the light on the player you point at
  const spot = { place: { value: new T.Vector3() }, lit: { value: 0 } }; let over = -1;
  const beam = mesh(quad, live(
    `uniform vec3 place; varying vec2 u; void main(){ u = position.xy * 2.; vec4 v = viewMatrix * vec4(place + vec3(0., 2.2, 0.), 1.); v.xy += position.xy * vec2(2.5, 8.4); gl_Position = projectionMatrix * v; }`,
    `uniform float lit; varying vec2 u; void main(){ float r, w = opening(r), y = u.y * .5 + .5, x = abs(u.x) / mix(.95, .30, y); gl_FragColor = vec4(vec3(1.,.90,.72) * smoothstep(1., .1, x) * smoothstep(1., .5, y) * smoothstep(0., .05, y) * .15 * lit * w, 1.); }`, spot, { depthTest: false }), 6);
  beam.onBeforeRender = () => { spot.lit.value += ((over >= 0 ? 1 : 0) - spot.lit.value) * .16; };

  // ---------- paper in the air ----------
  const many = small ? 90 : 210, where = [], paint = []; for (let i = 0; i < many; i++) { where.push(span(-9.5, 9.5), rnd(), -span(2.2, 15), rnd()); paint.push(...COLORS[i % 6]); }
  const paper = mesh(copies(quad, many, { at: [where, 4], tint: [paint, 3] }), live(
    `attribute vec4 at; attribute vec3 tint; uniform float time; varying vec3 c; varying float a; void main(){ float t = fract(at.y + time * (.050 + .045 * at.w)), k = at.w * 60., f = cos(time * (1.6 + 2.2 * at.w) + k), r = k + time * (.5 + at.w); vec3 p = vec3(at.x + sin(time * .7 + k) * .35 + t * .6, 6.4 - 8.2 * t, at.z);
      vec2 e = position.xy * vec2(.135, .080 * max(.14, abs(f))); e = mat2(cos(r), sin(r), -sin(r), cos(r)) * e; vec4 v = viewMatrix * vec4(p, 1.); v.xy += e; gl_Position = projectionMatrix * v; c = tint * (.62 + .42 * abs(f)); a = smoothstep(0., .06, t) * smoothstep(1., .95, t); }`,
    `varying vec3 c; varying float a; void main(){ float r, w = opening(r); gl_FragColor = vec4(c, a * w); }`, {}, { blending: T.NormalBlending }), 5);

  // ---------- fireworks: most over the castle, two far down the avenue ----------
  const SKY = [[33, 27, -47], [47, 24, -36], [22, 33, -52], [55, 31, -22], [39, 38, -38], [12, 36, -56], [-3, 38, -55], [62, 20, -8]].slice(0, small ? 6 : 8), each = small ? 60 : 110, f = { position: [], base: [], tint: [], how: [] };
  SKY.forEach((c, b) => { const glow = [[2.2, .62, .30], [.55, 1.1, 2.4], [2.3, 1.6, .5], [2.1, .45, 1.3], [.6, 2., .9], [1.7, 1.7, 2.1]][b % 6]; for (let i = 0; i < each; i++) { const y = 1 - 2 * (i + .5) / each, q = i * 2.39996, r = Math.sqrt(1 - y * y), l = .82 + .18 * rnd(); f.position.push(Math.cos(q) * r * l, y * l, Math.sin(q) * r * l); f.base.push(...c); f.tint.push(...glow); f.how.push(b * .377, 3.6 + (b % 3) * .7, rnd()); } });
  const sparks = new T.BufferGeometry(); for (const k in f) sparks.setAttribute(k, new T.Float32BufferAttribute(f[k], 3));
  const works = new T.Points(sparks, live(
    `attribute vec3 base, tint, how; uniform float time, size; varying vec3 c; float h(float n){ return fract(sin(n) * 43758.5); }
      void main(){ float q = time / how.y + how.x, n = floor(q), t = fract(q) * how.y, id = how.x * 91. + n * 7.3; vec3 mid = base + (vec3(h(id), h(id + 1.7), h(id + 3.1)) - .5) * vec3(11., 7., 4.);
        vec3 p = mid + position * (7. + 4. * h(id + 5.)) * (1. - exp(-2.4 * t)) - vec3(0., .85 * t * t, 0.); vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; float tail = .55 + .45 * sin(time * 26. + how.z * 90.) * smoothstep(.7, 1.8, t);
        c = mix(tint, vec3(2.), exp(-t * 6.)) * exp(-t * 1.25) * smoothstep(how.y, how.y - .8, t) * tail; gl_PointSize = clamp((.62 + .5 * how.z) * size / -v.z, 2., 60.); }`,
    `varying vec3 c; void main(){ float r, w = opening(r), d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(c * (pow(max(0., 1. - d), 2.) * .9 + smoothstep(.36, .10, d)) * w, 1.); }`)); works.frustumCulled = false; works.renderOrder = 3;

  // ---------- the theater's sign, the banner, and phones that take pictures ----------
  const list = [], sign = (x, d, a, from, wide, front, highs, n) => { for (const h of highs) for (let i = 0; i < n; i += small ? 2 : 1) { const l = from + wide * i / (n - 1); list.push([x + Math.cos(a) * l - Math.sin(a) * front, h - 1.9, -(d + Math.sin(a) * l + Math.cos(a) * front), 1.5, .86, .34, .42, 3, (h > 6 ? i : n - i) * 6 / n]); } };
  sign(-11.1, 13.2, .95, -4.3, 8.6, -1.36, [6.5, 4.2], 46); sign(10.9, 16.2, -.80, -4.2, 8.4, -.22, [6.78, 5.0], 42);
  for (let i = 0; i < (small ? 18 : 40); i++) list.push([(i % 2 ? 1 : -1) * span(7.1, 8.1), span(-.25, .25), -span(4, 34), 1.7, 1.8, 2.1, 1.1, 4, rnd()]);

  const ray = new T.Vector3();
  return {
    parts: [works, lights(list), paper, beam, plays], strike,
    point(i) { over = i; if (i >= 0) spot.place.value.set(BAND[i].bell[0], -.1, -BAND[i].d + .4); },
    // which player is at this spot of the screen (0 to 1 from the left and the top), or -1
    hit(x, y, camera) { let best = -1; ray.set(x * 2 - 1, 1 - y * 2, .5).unproject(camera).sub(camera.position); if (ray.z > -.01) return -1; BAND.forEach((p, i) => { const t = (-p.d + .3 - camera.position.z) / ray.z, a = camera.position.x + ray.x * t, b = camera.position.y + ray.y * t; if (Math.abs(a - p.x) < (p.plays === 'bass' ? .62 : .56) && b > -1.95 && b < .85 && (best < 0 || p.d < BAND[best].d)) best = i; }); return best; },
  };
}
