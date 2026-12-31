// The worlds behind the windows. Each one is a picture drawn all around one standing point, wrapped on a shape that
// knows how far away everything is, so near things slide past far things when you move. Rain, steam, fire and lights are live.
import * as T from './vendor/three/three.module.min.js';
import { createParade } from './parade.js';
import { createBooks } from './books.js';
import { createCity } from './city.js';
import { createShift } from './shift.js';
import { createLaunch } from './launch.js';
import { createControl } from './control.js';
import { createWow } from './wow.js';
import { createBalloons } from './balloon.js';
import { createVisor } from './visor.js';
import { createStreet } from './street.js';

const rad = d => d * Math.PI / 180, mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const WIDE = 240, HIGH = 120;                                 // how much of the world the picture covers, in degrees
const way = (u, v, r = 1) => { const a = rad((u - .5) * WIDE), b = rad((.5 - v) * HIGH); return [Math.sin(a) * Math.cos(b) * r, Math.sin(b) * r, -Math.cos(a) * Math.cos(b) * r]; };

// file: the picture's name (a new picture gets a new name, so nobody sees an old one). zoom: below 1 brings everything closer. step: how far you can lean, in meters. tip: how far the view tips up or down. tallZoom, tallTip: the same on a phone. Things below are placed from where you stand: right, up, forward (-z).
const PLACE = {
  mars:  { file: 'mars2', step: .55, zoom: .76, tip: 1.5, tallZoom: 1.16, tallTip: 1 },
  pho:   { file: 'bowl', step: .75, zoom: 1.0, tip: -5, tallZoom: 1.55, tallTip: -17, steam: [[.9, -2.1, -6.4, 4.4, 1.7], [2.6, -2.1, -8.2, 4.2, 1.7], [-1.9, -2.1, -6.6, 3.6, 1.4]] },
  wok:   { file: 'dragon', step: .6, zoom: 1.12, tip: 15, tallZoom: 2.1, tallTip: 19, fire: [[0, -2.12, -8.2, 4.6, 2.6], [0, -.95, -8.2, 5.0, 6.8], [0, -.95, -8.2, 2.7, 8.6]] },
  gpu:   { file: 'chip', step: 1.1, zoom: .98, tip: 5, tallZoom: 1.45, tallTip: -4 },
  google:{ file: 'campus', step: .9, zoom: 1.2, tip: 14, tallZoom: 1.75, tallTip: 4 },
  parade:{ file: 'street', step: .5, zoom: .92, tip: 7, tallZoom: 1.2, tallTip: 2 },
  river: { file: 'books', step: .9, zoom: .96, tip: 9, tallZoom: 1.3, tallTip: 9 },
  orion: { file: 'orion', step: .16, zoom: .76, tip: 3.2, tallZoom: 1.12, tallTip: 4 },
  control: { file: 'control', step: .5, zoom: 1.0, tip: 0, tallZoom: 1.1, tallTip: -2.4 },
  front: { file: 'front', step: .5, zoom: 1.34, tip: -9.6, tallZoom: 1.5, tallTip: -9 },
  phone: { file: 'hospital', step: .16, zoom: .92, tip: 4, tallZoom: 1.14, tallTip: 7, steam: [[.70, -.44, -.92, .16, .28]] },
};

// Only what is inside the window's opening shows. Every world material shares this.
const OPENING = `
  uniform mat4 toShip; uniform vec3 eyeAt; uniform float bay, show; uniform vec2 view;
  float opening(out float rim) {
    vec4 q = toShip * vec4(gl_FragCoord.xy / view * 2. - 1., 1., 1.); vec3 d = q.xyz / q.w - eyeAt; float a = dot(d.yz, d.yz), b = dot(eyeAt.yz, d.yz), c = dot(eyeAt.yz, eyeAt.yz) - 1., k = b * b - a * c;
    if (k < 0.) { rim = 1.; return 0.; } vec3 h = eyeAt + d * (-b - sqrt(k)) / a; vec2 e = abs(h.xy - vec2(bay, 0.)) - .55; rim = length(max(e, 0.)) + min(max(e.x, e.y), 0.) - .20;
    return smoothstep(.006, -.012, rim) * step(0., h.z) * show;
  }`;

// the trails of the apps on campus, as blender/world_campus.py prints them
const TRAILS = [[[1.95,-1.55,-17.53],[1.95,5.36,-17.53],[1.44,9.82,-24.47],[0.71,14.41,-21.35],0],[[-3.86,-1.55,-7.6],[-3.86,0.46,-7.6],[-3.65,0.66,-11.39],[-3.67,2.12,-10.67],1],[[3.86,-1.55,-7.6],[3.86,0.45,-7.6],[3.99,0.9,-10.79],[3.95,2.42,-10.23],0],[[-1.95,-1.55,-17.53],[-1.95,2.08,-17.53],[-0.2,3.58,-15.43],[-0.03,6.0,-13.77],3],[[-5.57,-1.6,-10.46],[-5.57,-0.59,-10.46],[-7.27,-0.79,-10.95],[-7.31,0.01,-10.81],2],[[5.57,-1.6,-10.46],[5.57,-0.48,-10.46],[7.47,-0.7,-11.08],[7.48,0.2,-10.95],1],[[-5.48,-1.55,-14.06],[-5.48,1.41,-14.06],[-7.44,3.2,-14.92],[-7.17,5.29,-13.77],0],[[5.48,-1.55,-14.06],[5.48,1.56,-14.06],[7.93,3.28,-14.36],[7.51,5.53,-13.31],3],[[-4.3,-1.55,-15.98],[-4.3,3.0,-15.98],[-3.7,6.07,-18.64],[-3.52,9.22,-16.75],2],[[4.3,-1.55,-15.98],[4.3,3.16,-15.98],[3.85,6.31,-18.95],[3.88,9.6,-17.03],1],[[-5.85,-1.55,-12.26],[-5.85,1.45,-12.26],[-11.52,0.58,-13.79],[-11.46,2.84,-12.9],0],[[5.85,-1.55,-12.26],[5.85,1.61,-12.26],[11.73,0.74,-13.12],[11.66,3.23,-12.55],3],[[-4.89,-1.55,-8.77],[-4.89,5.18,-8.77],[-14.4,3.67,-19.71],[-13.71,8.6,-17.49],2],[[4.89,-1.55,-8.77],[4.89,5.23,-8.77],[14.42,3.66,-19.36],[13.85,8.75,-17.38],1]];
export function createWorlds(renderer, { small, still, puffs, draw, guest }) {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(70, 1, .05, 200);
  const shared = { toShip: { value: new T.Matrix4() }, eyeAt: { value: new T.Vector3() }, bay: { value: 0 }, show: { value: 0 }, view: { value: new T.Vector2(1, 1) }, time: { value: 0 }, size: { value: 1 }, pick: { value: -1 }, sent: { value: 0 } };
  const kept = {}, made = {}, most = small ? 2 : 3; let order = 0;
  const live = (vertexShader, fragmentShader, uniforms = {}, more = {}) => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader, fragmentShader: OPENING + fragmentShader, uniforms: { ...shared, ...uniforms }, ...more });
  const quad = new T.PlaneGeometry(1, 1);
  const copies = (shape, n, attrs) => { const g = new T.InstancedBufferGeometry(); g.setIndex(shape.index.clone()); for (const k in shape.attributes) g.setAttribute(k, shape.attributes[k].clone()); for (const k in attrs) g.setAttribute(k, new T.InstancedBufferAttribute(new Float32Array(attrs[k][0]), attrs[k][1])); g.instanceCount = n; return g; };
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const mesh = (g, m, order) => { const o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = order; return o; };

  // ---------- the moving parts ----------
  function steam(list) {
    const n = small ? 9 : 14, at = [], more = []; for (const [x, y, z, tall, wide] of list) for (let i = 0; i < n; i++) { at.push(x, y, z, (i + rnd() * .7) / n); more.push(tall, wide, rnd() * 6.283, Math.floor(rnd() * 6)); }
    return mesh(copies(quad, list.length * n, { at: [at, 4], more: [more, 4] }), live(
      `attribute vec4 at, more; uniform float time; varying vec2 u; varying float a; void main(){ float t = fract(at.w + time * .16), k = more.z + time * .25; u = vec2(uv.x * .5 + mod(more.w, 2.) * .5, 1. - (floor(more.w / 2.) + 1. - uv.y) / 3.);
        vec3 c = at.xyz + vec3(sin(more.z + t * 3.) * .10 * more.y, t * more.x, cos(more.z * 2.) * .08 * more.y); vec4 q = viewMatrix * vec4(c, 1.); q.xy += mat2(cos(k), -sin(k), sin(k), cos(k)) * position.xy * more.y * (.28 + .95 * t); a = smoothstep(0., .18, t) * pow(1. - t, 1.4); gl_Position = projectionMatrix * q; }`,
      `uniform sampler2D map; varying vec2 u; varying float a; void main(){ float r, w = opening(r); vec4 t = texture2D(map, u); gl_FragColor = vec4(vec3(1.,.93,.84) * t.a * (.35 + .65 * t.r) * a * .16 * w, 1.); }`, { map: puffs }), 4);
  }
  // glowing things that travel: [from, to, color, size, trips a second, where it starts, sway]. Sky lanterns, sparks, ideas.
  function drift(list) {
    const at = [], to = [], tint = [], how = []; for (const [a, b, c, big, speed, when, sway] of list) { at.push(...a); to.push(...b); tint.push(...c); how.push(big, speed, when, sway); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(at, 3)); g.setAttribute('to', new T.Float32BufferAttribute(to, 3)); g.setAttribute('tint', new T.Float32BufferAttribute(tint, 3)); g.setAttribute('how', new T.Float32BufferAttribute(how, 4));
    const o = new T.Points(g, live(
      `attribute vec3 to, tint; attribute vec4 how; uniform float time, size; varying vec3 c; void main(){ float t = fract(how.z + time * how.y), k = how.z * 60. + time * .7; vec3 p = mix(position, to, t) + how.w * vec3(sin(k + t * 5.), sin(k * .7) * .3, cos(k * .8 + t * 4.)); vec4 q = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; gl_PointSize = clamp(how.x * size / -q.z, 2., 160.); c = tint * smoothstep(0., .12, t) * smoothstep(1., .72, t) * (.82 + .18 * sin(time * 5. + how.z * 90.)); }`,
      `varying vec3 c; void main(){ float r, w = opening(r); vec2 p = (gl_PointCoord - .5) * 2.; float d = length(p); gl_FragColor = vec4(c * (pow(max(0., 1. - d), 2.2) * .8 + smoothstep(.30, .14, d) * .9) * w, 1.); }`)); o.frustumCulled = false; o.renderOrder = 4; return o;
  }
  // roads of light: [points, color, width, trips a second, where it starts]. Every road lies flat, and bright pieces of data run along it.
  function roads(list) {
    const pos = [], along = [], tint = [], how = [], idx = [];
    for (const [path, c, wide, speed, when] of list) { let far = 0; path.forEach((p, i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1; if (i) far += Math.hypot(p[0] - path[i - 1][0], p[2] - path[i - 1][2]);
      for (const s of [-1, 1]) { pos.push(p[0] - dz / l * wide * s, p[1], p[2] + dx / l * wide * s); along.push(far, s); tint.push(...c); how.push(speed, when); } const n = pos.length / 3; if (i) idx.push(n - 4, n - 3, n - 2, n - 3, n - 1, n - 2); }); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('along', new T.Float32BufferAttribute(along, 2)); g.setAttribute('tint', new T.Float32BufferAttribute(tint, 3)); g.setAttribute('how', new T.Float32BufferAttribute(how, 2)); g.setIndex(idx);
    return mesh(g, live(
      `attribute vec2 along, how; attribute vec3 tint; varying vec2 u, k; varying vec3 c; void main(){ u = along; k = how; c = tint; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
      `varying vec2 u, k; varying vec3 c; uniform float time; void main(){ float r, w = opening(r), d = fract((u.x - time * k.x) / 26. + k.y) * 26., run = exp(-max(0., 26. - d) * .42) + .6 * exp(-abs(d - 12.) * .9), e = exp(-u.y * u.y * 5.) + .8 * exp(-u.y * u.y * 40.); gl_FragColor = vec4(c * run * e * w, 1.); }`), 4);
  }
  // lights that race up the trails of the apps on campus, and the engines that carry them: [start, bend, bend, end, color]
  function launches(paths) {
    const TINT = [[.40, .80, 2.], [2., .55, .42], [2., 1.35, .35], [.45, 1.7, .65]], a = { position: [], b: [], c: [], d: [], tint: [], how: [] };
    const add = (p, tint, ...how) => { a.position.push(...p[0]); a.b.push(...p[1]); a.c.push(...p[2]); a.d.push(...p[3]); a.tint.push(...tint); a.how.push(...how); };
    paths.forEach((p, j) => { for (let i = 0; i < 3; i++) for (let n = 0; n < 8; n++) add(p, TINT[p[4]].map(q => q * .8 * (1 - n / 8)), .42 * (1 - n * .075), .20 + .013 * (j % 5), i / 3 + j * .137 - n * .011, 0); for (const q of [0, 1]) add(p, q ? [1.3, .95, .55] : [1.3, .42, .10], q ? .6 : 1.5, 0, j * .37 + q, 1); });
    const g = new T.BufferGeometry(); for (const k in a) g.setAttribute(k, new T.Float32BufferAttribute(a[k], k === 'how' ? 4 : 3));
    const o = new T.Points(g, live(
      `attribute vec3 b, c, d, tint; attribute vec4 how; uniform float time, size; varying vec3 k; void main(){ float t = how.w > .5 ? 1. : fract(how.z + time * how.y), s = 1. - t; vec3 p = position * s*s*s + b * 3.*t*s*s + c * 3.*t*t*s + d * t*t*t; vec4 q = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; float f = how.w > .5 ? .72 + .28 * sin(time * 23. + how.z * 40.) * sin(time * 14.3 + how.z * 17.) : smoothstep(0., .05, t) * smoothstep(1., .93, t); gl_PointSize = clamp(how.x * size / -q.z, 2., 200.); k = tint * f; }`,
      `varying vec3 k; void main(){ float r, w = opening(r), d = length((gl_PointCoord - .5) * 2.); gl_FragColor = vec4(k * (pow(max(0., 1. - d), 2.2) * .7 + smoothstep(.34, .10, d) * .8) * w, 1.); }`)); o.frustumCulled = false; o.renderOrder = 4; return o;
  }
  function dust() {
    const n = small ? 170 : 340, at = []; for (let i = 0; i < n; i++) at.push(rnd() * 22, rnd() * 5, -(1.2 + 13 * rnd()), rnd());
    return mesh(copies(quad, n, { at: [at, 4] }), live(
      `attribute vec4 at; uniform float time; varying vec2 p; varying float a; void main(){ float x = mod(at.x + time * (.5 + at.w * .7), 22.) - 11., y = at.y - 1.55 + sin(time * .5 + at.w * 40.) * .22; p = position.xy * 2.; vec4 q = viewMatrix * vec4(x, y, at.z, 1.); q.xy += position.xy * (.018 + .030 * at.w); a = (.25 + .75 * at.w) * smoothstep(.8, 2., -q.z) * (1. - smoothstep(8., 11., abs(x))); gl_Position = projectionMatrix * q; }`,
      `varying vec2 p; varying float a; void main(){ float r, w = opening(r); gl_FragColor = vec4(vec3(1.,.70,.44) * pow(max(0., 1. - length(p)), 1.5) * a * .62 * w, 1.); }`), 4);
  }
  function fire(list) {
    const g = new T.CylinderGeometry(.33, .17, .30, 48, 10, true).translate(0, .15, 0), group = new T.Group();
    list.forEach(([x, y, z, wide = 1, high = 1], i) => { for (const [s, t] of [[1, 0], [.80, 3]]) { const o = mesh(g, live(
      'varying vec3 o; varying float t; void main(){ o = position; t = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      `varying vec3 o; varying float t; uniform float time, own, many; float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
        void main(){ float r, w = opening(r), a = atan(o.x, o.z), k = ns(vec2(abs(a) * 5. * many + own * 7., t * 2.4 - time * 3.4)) * .62 + ns(vec2(abs(a) * 11. * many + own * 3., t * 5. - time * 6.4)) * .38; float f = smoothstep(t * .92, t * .92 + .22, k * .98) * (1. - t * t);
          vec3 c = mix(vec3(1.,.22,.02), vec3(1.,.74,.26), smoothstep(.15, .75, f)); c = mix(vec3(.16,.34,1.), c, smoothstep(0., .16, t)); gl_FragColor = vec4(c * f * (many > 1.5 ? .50 : 1.15) * w, 1.); }`, { own: { value: i * 5 + t }, many: { value: wide > 2 ? 2 : 1 } }), 3); o.position.set(x, y, z); o.scale.set(s * wide, high, s * wide); group.add(o); } });
    const n = 26, at = []; for (const [x, y, z, wide = 1] of list) for (let i = 0; i < n; i++) { const a = rnd() * 6.283; at.push(x + Math.cos(a) * .3 * wide, y + .1, z + Math.sin(a) * .3 * wide, rnd()); }
    group.add(mesh(copies(quad, list.length * n, { at: [at, 4] }), live(
      `attribute vec4 at; uniform float time; varying vec2 p; varying float a; void main(){ float t = fract(time * (.35 + at.w * .4) + at.w * 7.); p = position.xy * 2.; vec3 c = at.xyz + vec3(sin(time * 2. + at.w * 60.) * .10 * t, t * (.5 + at.w * .7), .1 * t); vec4 q = viewMatrix * vec4(c, 1.); q.xy += position.xy * .016; a = (1. - t) * step(.35, fract(at.w * 17.)); gl_Position = projectionMatrix * q; }`,
      `varying vec2 p; varying float a; void main(){ float r, w = opening(r); gl_FragColor = vec4(vec3(1.6,.62,.14) * max(0., 1. - length(p)) * a * w, 1.); }`), 5));
    return group;
  }
  // small lights. kind 0 flickers like a busy server, 1 flashes in turn like an ambulance, 2 breathes slowly, 3 runs along the row, 4 is a camera's flash
  function lights(list) {
    const at = [], tint = [], how = []; for (const [x, y, z, r, g, b, big, kind, when] of list) { at.push(x, y, z); tint.push(r, g, b); how.push(big, kind, when); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(at, 3)); g.setAttribute('tint', new T.Float32BufferAttribute(tint, 3)); g.setAttribute('how', new T.Float32BufferAttribute(how, 3));
    const o = new T.Points(g, live(
      `attribute vec3 tint, how; uniform float time, size; varying vec3 c; float h(float n){ return fract(sin(n) * 43758.5); }
        void main(){ vec4 q = viewMatrix * vec4(position, 1.); q.xyz *= .985; gl_Position = projectionMatrix * q; gl_PointSize = clamp(how.x * size / -q.z, 2., 160.);
          float on = how.y < .5 ? step(.45, h(floor(time * (3. + 5. * how.z)) + how.z * 91.)) : how.y < 1.5 ? pow(max(0., sin(time * 7.5 + how.z * 3.1416)), 3.) : how.y < 2.5 ? .45 + .55 * sin(time * 1.4 + how.z * 6.283) : how.y < 3.5 ? .22 + .95 * pow(.5 + .5 * sin(time * 2.6 - how.z * 6.283), 3.) : pow(max(0., 1. - fract(time * .21 + how.z) * 22.), 2.); c = tint * on; }`,
      `varying vec3 c; void main(){ float r, w = opening(r), d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(c * (pow(max(0., 1. - d), 2.2) * .9 + smoothstep(.30, .12, d) * .9) * w, 1.); }`), {}); o.frustumCulled = false; o.renderOrder = 4; return o;
  }
  // fifty calls a day: a light runs from the phone into the room that needs it, and the room lights up when the call lands
  const ROOM = [[0, 1], [4, 0], [2, 1], [1, 1], [1, 0], [1, 2], [4, 1], [3, 1], [3, 0], [0, 2]].map(([c, f]) => [-6.8 + 3.4 * c, -3.5 + 3 * f + 1.38 - 1.32]);   // radiology, pharmacy, code team, surgery, emergency, maternity, security, laboratory, patient information, children
  function calls(from = [0, -.36, -.98], over = {}, far = from[2] < -2) {
    const steps = 60, pos = [], idx = [], f = [], c = [], s = [], group = new T.Group(), timing = `float head = fract(k.x + time * k.y) * 1.5, mine = step(abs(k.x * 10. - pick), .5), free = step(pick, -.5);`;
    for (let i = 0; i <= steps; i++) { pos.push(i / steps, -1, 0, i / steps, 1, 0); if (i < steps) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } const strip = new T.BufferGeometry(); strip.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); strip.setIndex(idx);
    ROOM.forEach(([x, y], i) => { f.push(...from); c.push(x, y, -13.6); s.push(i / ROOM.length, .15 + rnd() * .07); });
    group.add(mesh(copies(strip, ROOM.length, { f: [f, 3], c: [c, 3], s: [s, 2] }), live(
      `attribute vec3 f, c; attribute vec2 s; uniform vec2 view; uniform float pick; varying float t, e; varying vec2 k; vec3 at(float t){ float q = 1. - t; vec3 b = ${far ? 'vec3(c.x * .34, f.y + 3.4, -6.2), g = vec3(c.x * .92, c.y + 2.2, -9.6)' : 'vec3(c.x * .16, .75, -2.4), g = vec3(c.x * .86, c.y + 1.9, -10.)'}; return f*q*q*q + b*3.*q*q*t + g*3.*q*t*t + c*t*t*t; }
        void main(){ t = position.x * position.x * .4 + position.x * .6; e = position.y; k = s; vec4 p = projectionMatrix * viewMatrix * vec4(at(t), 1.), q = projectionMatrix * viewMatrix * vec4(at(t + .01), 1.); vec2 d = normalize((q.xy / q.w - p.xy / p.w) * view + 1e-5); p.xy += vec2(-d.y, d.x) * e * (3.2 + 2.2 * step(abs(s.x * 10. - pick), .5)) / view * 2. * p.w; gl_Position = p; }`,
      `varying float t, e; varying vec2 k; uniform float time, pick, sent; void main(){ ${timing} float r, w = opening(r), d = head - t, run = d > 0. ? exp(-d * 7.) : exp(d * 90.);
        float far = (time - sent) * 1.7 - t, lit = far > 0. ? .9 + 2.6 * exp(-far * 5.) : 0.; vec3 tint = mix(vec3(1.7,.60,.16), vec3(.45,1.7,.85), mine); run = mix(run * (free > .5 ? 1.25 : .10), lit, mine);
        float core = 1. - smoothstep(.18, .42, abs(e)); gl_FragColor = vec4(tint * ((1. - e * e) * .55 + core * .8) * (.05 + run) * smoothstep(0., .02, t) * w, 1.); }`, over), 5));
    const at = [], how = []; ROOM.forEach(([x, y], i) => { at.push(x, y, -13.0); how.push(s[i * 2], s[i * 2 + 1]); });
    group.add(mesh(copies(quad, ROOM.length, { at: [at, 3], s: [how, 2] }), live(
      `attribute vec3 at; attribute vec2 s; varying vec2 p, k; void main(){ p = position.xy * 2.; k = s; gl_Position = projectionMatrix * viewMatrix * vec4(at + vec3(position.x * 3.24, position.y * 2.72, 0.), 1.); }`,
      `varying vec2 p, k; uniform float time, pick, sent; void main(){ ${timing} float r, w = opening(r), d = head - 1., land = d > 0. ? exp(-d * 7.) : 0., since = (time - sent) - .62, on = since > 0. ? .42 + .8 * exp(-since * 3.) : 0.; vec2 q = 1. - smoothstep(vec2(.90, .86), vec2(1.), abs(p)); float edge = 1. - smoothstep(0., .16, min((1. - abs(p.x)) * 1.2, 1. - abs(p.y)));
        float a = mix(land * free * .62, on, mine); vec3 tint = mix(vec3(1.,.50,.16), vec3(.30,1.,.55), mine); gl_FragColor = vec4(tint * a * (.42 + edge * .9) * max(q.x * q.y, edge * .5) * w, 1.); }`, over), 4));
    return group;
  }
  // the letters on the hospital's roof. A link made for one employer (?for=Name) writes that name here.
  const lit = { value: -99 }; let roofWords = guest || 'Your Hospital', relights = new Set();   // lit: when a visitor typed a new name
  function roof(big = .953, on = lit) {
    const c = document.createElement('canvas'), g = c.getContext('2d'), map = new T.CanvasTexture(c); c.width = small ? 1024 : 2048; c.height = c.width / 8; map.colorSpace = T.NoColorSpace; map.generateMipmaps = true; map.anisotropy = 4;
    const write = () => { const words = roofWords, h = c.height; let size = h * .78; g.font = `700 ${size}px "Host Grotesk", sans-serif`; size *= Math.min(1, c.width * .93 / g.measureText(words).width); g.font = `700 ${size}px "Host Grotesk", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, c.width, h); g.globalCompositeOperation = 'lighter';
      g.fillStyle = '#00f'; g.shadowColor = '#00f'; g.shadowBlur = h * .16; g.fillText(words, c.width / 2, h * .53); g.fillText(words, c.width / 2, h * .53); g.shadowBlur = 0; g.fillStyle = '#f00'; g.fillText(words, c.width / 2, h * .53); map.needsUpdate = true; draw(); };
    relights.add(write); write(); document.fonts?.load('700 40px "Host Grotesk"').then(write).catch(() => {});
    const m = mesh(new T.PlaneGeometry(10.6, 1.325), live('varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      `uniform sampler2D map; uniform float time, lit; varying vec2 u; void main(){ float r, w = opening(r); vec4 t = texture2D(map, u); float on = .94 + .06 * sin(time * 2.1 + u.x * 9.), age = (time - lit) * 1.1 - u.x; on *= age > .5 ? 1. + .9 * exp(-(age - .5) * 2.4) : age < 0. ? 0. : step(.45, fract(sin(floor(age * 26.) * 12.99 + floor(u.x * 14.)) * 43758.5)); gl_FragColor = vec4((vec3(1.,.93,.82) * t.r * 1.25 + vec3(1.,.36,.07) * t.b * .85) * on * w, 1.); }`, { map: { value: map }, lit: on }), 6); m.position.set(0, 4.84 + (big - .953) * .6, -13.0); m.scale.setScalar(big); return m;
  }
  // the heartbeat line on the alarm screen: a = where the screen stands around you, r = how far away
  function heartbeat() {
    const a = .86, r = 1.28, w = .74, h = w * 760 / 1280, m = mesh(new T.PlaneGeometry(w * 1224 / 1280, w * 180 / 1280), live(
      'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      `varying vec2 u; uniform float time; float beat(float x){ x = fract(x); return .10 * exp(-pow((x - .22) * 26., 2.)) - .12 * exp(-pow((x - .34) * 70., 2.)) + .78 * exp(-pow((x - .37) * 74., 2.)) - .22 * exp(-pow((x - .405) * 70., 2.)) + .17 * exp(-pow((x - .60) * 16., 2.)); }
        void main(){ float r, w = opening(r), x = u.x * 3.4, now = fract(time * .24), y = .30 + beat(x) * .8, s = (beat(x + .012) - beat(x - .012)) * .8 / (.024 / 3.4) * .147, d = abs(u.y - y) / sqrt(1. + s * s * .9), old = fract(now - u.x); vec3 c = vec3(.15,1.,.55) * (smoothstep(.035, .010, d) + .35 * exp(-d * 26.)) * pow(1. - old, 1.3); c += vec3(.02,.10,.06) * (step(.96, fract(u.x * 24.)) + step(.94, fract(u.y * 5.))) * .5; gl_FragColor = vec4(c * w, 1.); }`), 4);
    m.position.set(r * Math.sin(a) - .005, .785 - 1.32 + .20 + h / 2 + h * (.5 - 650 / 760), -(r * Math.cos(a) * .86) - .02 + .034); m.rotation.y = -a; return m;
  }

  // a world with one big moment: the button and a click anywhere in it start it
  const tallWorld = () => innerWidth < 820 || innerWidth / innerHeight < .95;
  const wow = (w, kind) => { const q = createWow(kind, { live, mesh, copies, quad, small, still, shared, rnd }); w.play = { ...q, point() {}, hit: () => -1 }; return q.parts; };
  const span = (a, b) => a + (b - a) * rnd(), MORE = {
    // lanterns leave the bowl for the night sky, and the boats' lamps breathe
    pho: w => [...wow(w, 'pho'), lights([[-2.19, -1.50, -5.12, 1.5, .62, .18, .55, 2, 0], [2.83, -1.54, -5.06, 1.5, .62, .18, .55, 2, .4], [-2.72, -1.66, -9.7, 1.5, .62, .18, .5, 2, .7], [2.92, -1.66, -10.1, 1.5, .62, .18, .5, 2, .2], [3.87, -1.70, -6.34, 1.5, .62, .18, .5, 2, .55]]),
      drift(Array.from({ length: small ? 16 : 26 }, (_, i) => { const x = span(-5.5, 5.5), z = -span(7, 14); return [[x, -1.4, z], [x * 1.25 + span(-1, 1), span(4.5, 7.5), z - 2], [[1.7, .72, .22], [1.7, .42, .16], [1.5, .95, .45]][i % 3], span(.30, .52), span(.018, .034), rnd(), .22]; }))],
    // sparks fly up around the dragon
    wok: w => [...wow(w, 'wok'), drift(Array.from({ length: small ? 60 : 120 }, () => { const a = rnd() * 6.283, d = span(.4, 2.1), x = d * Math.sin(a), z = -8.2 + d * Math.cos(a), k = span(1.2, 2.2); return [[x, -.7, z], [x * k, span(3.5, 7.5), -8.2 + (z + 8.2) * k], [2.2, span(.55, 1.05), .16], span(.05, .12), span(.09, .22), rnd(), span(.10, .30)]; }))],
    // the hospital across the street: calls come in by themselves
    front: w => { w.play = createStreet({ live, mesh, copies, quad, small, still, shared, rooms: ROOM, calls, tall: tallWorld, draw }); return [...w.play.parts, roof(1.16, w.play.lit), lights([[-6.44, -3.10, -14.16, 1.6, .10, .08, 1.7, 1, 0], [-6.44, -3.10, -14.88, .16, .42, 1.8, 1.7, 1, 1], [-8.62, -2.77, -8.92, 1.6, .10, .08, 2.6, 1, 0], [-8.62, -2.77, -9.92, .16, .42, 1.8, 2.6, 1, 1], [-6.7, 7.35, -15.02, 1.7, .10, .06, 1.6, 2, 0], [9.6, 5.9, -15.1, 1.7, .12, .06, .9, 1, .5], [-1.35, .62, -16.6, .14, .36, 1.7, 2.6, 1, 0], [1.35, .62, -16.6, .14, .36, 1.7, 2.6, 1, 1]])]; },
    // six groups of skills on the screens of mission control
    control: w => { w.play = createControl({ live, mesh, copies, quad, small, still, shared, draw }); w.play.calm(kept.control ?? 0); return w.play.parts; },
    // my three jobs in the hospital
    phone: w => { w.play = createShift({ live, mesh, copies, quad, small, still, shared, rnd }); w.play.strike(kept.phone ?? -1); return w.play.parts; },
    // data runs along the wires into the chip, and out again
    gpu: w => { const out = [], y = -8.52, C = [[.45, 1.5, .55], [.25, 1.4, .9], [.9, 1.6, .5]]; for (let q = -14; q <= 14; q++) { const a = q * .62, b = q * 1.18, z = 9.5 + Math.abs(q) * .72, p = [[a, y, -3], [a, y, -z], [b, y, -(z + Math.abs(b - a))], [b, y, -24.5]]; out.push([q % 2 ? p : p.reverse(), C[(q + 14) % 3], q % 3 ? .12 : .2, span(7, 15), rnd()]); } w.play = createCity({ live, mesh, copies, quad, small, still, shared, rnd }); w.play.calm(kept.gpu ?? 0); return [roads(out), ...w.play.parts]; },
    // confetti, fireworks, and a band that plays when you click it
    parade: w => { const kit = { live, mesh, copies, quad, lights, small, still, shared, rnd }, band = w.play = createParade(kit), paper = createWow('parade', kit), sky = createWow('florida', kit), big = createBalloons(kit, [['1 of 10', '#ffb414'], ['210', '#2e8dff'], ['3.5M', '#eef1f7'], ['50M', '#22b866'], ['1st', '#ffb414'], ['3rd', '#ff8a3c'], ['2nd', '#eef1f7']].map(([text, tint]) => ({ text, tint, at: tallWorld() ? [-5.2, .85, -6.9] : [-3.3, 3.75, -8.4], wide: tallWorld() ? 4.4 : 5.2 }))), one = band.strike; band.strike = i => i === 100 ? paper.strike() : i === 101 ? sky.strike() : i >= 199 ? big.strike(i - 200) : one(i); if (kept.parade >= 200) band.strike(kept.parade); return [...band.parts, ...paper.parts, ...sky.parts, ...big.parts]; },
    mars: w => wow(w, 'mars'),
    // a flock of books, and the light on the school you picked
    orion: w => { w.play = createVisor({ live, mesh, lights, small, still, shared, rnd, draw }); w.play.calm(kept.orion ?? 0); return w.play.parts; },
    river: w => { w.play = createBooks({ live, mesh, copies, lights, small, still, shared, rnd }); if (kept.river >= 0) w.play.calm(kept.river); return w.play.parts; },
    // every app climbs into the night on its own trail, and drops sparks
    google: w => [...(w.play = createLaunch({ live, mesh, copies, quad, small, still, shared, rnd })).parts, launches(TRAILS), drift(TRAILS.flatMap(p => Array.from({ length: small ? 3 : 6 }, () => { const [x, y, z] = p[3]; return [[x, y, z], [x + span(-.5, .5), y - span(1.4, 3.2), z + span(-.4, .4)], [2., span(.6, 1.1), .25], span(.05, .11), span(.35, .7), rnd(), .05]; })))],
  };

  // ---------- one world ----------
  function build(name) {
    const p = PLACE[name], w = made[name] = { name, used: ++order, fade: 0, group: new T.Group(), uniforms: { map: { value: null }, near: { value: null }, box: { value: new T.Vector4(0, 0, 1, 1) }, sharp: { value: 0 } } };
    w.group.visible = false; scene.add(w.group);
    const file = p.file || name, picture = f => fetch(`worlds/${f}.webp`).then(r => { if (!r.ok) throw r; return r.blob(); }).then(b => window.createImageBitmap ? createImageBitmap(b) : new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(b); }));
    const wrap = pic => { const t = new T.Texture(pic); t.flipY = false; t.anisotropy = 8; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; renderer.initTexture(t); pic.close?.(); return t; };      // it is on the graphics card now, so the copy in memory can go
    const full = picture(file); let first = true;      // a small copy of the picture comes first, so you stand in the right place at once, and the full one takes its place
    Promise.all([picture(`${file}-tiny`).catch(() => { first = false; return full; }), fetch(`worlds/${file}.json`).then(r => r.json())]).then(([pic, j]) => {
      if (w.gone) { pic.close?.(); return; }
      w.map = w.uniforms.map.value = wrap(pic); if (first) full.then(pic => { if (w.gone) { pic.close?.(); return; } const old = w.map; w.map = w.uniforms.map.value = wrap(pic); old.dispose(); draw(); }).catch(() => {});
      const n = j.near?.[small ? 'phone' : 'big']; if (n) picture(`${file}-near${small ? '-phone' : ''}`).then(pic => { if (w.gone) { pic.close?.(); return; } w.near = w.uniforms.near.value = wrap(pic); w.uniforms.box.value.set(...n); w.uniforms.sharp.value = still ? 1 : .001; draw(); }).catch(() => {});      // the middle of the picture again, much sharper
      const raw = Uint8Array.from(atob(j.far), c => c.charCodeAt(0)), q = new Uint16Array(raw.buffer), pos = new Float32Array(j.w * j.h * 3), uv = new Float32Array(j.w * j.h * 2), idx = new Uint32Array((j.w - 1) * (j.h - 1) * 6);
      let k = 0; for (let y = 0; y < j.h; y++) for (let x = 0; x < j.w; x++) { const i = y * j.w + x, u = x / (j.w - 1), v = y / (j.h - 1), r = 1 / Math.max(q[i] / 65535 * j.most, 1 / 70), d = way(u, v, r); pos.set(d, i * 3); uv[i * 2] = u; uv[i * 2 + 1] = v; if (x < j.w - 1 && y < j.h - 1) { idx.set([i, i + j.w, i + 1, i + 1, i + j.w, i + j.w + 1], k); k += 6; } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(new T.BufferAttribute(idx, 1));
      w.group.add(mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, uniforms: { ...shared, ...w.uniforms, warm: { value: { front: .12, phone: .10, pho: .14, wok: .05, gpu: .34, mars: .24, google: .06, parade: .08, river: .06, orion: .06, control: .12 }[name] } },
        vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: `${OPENING} varying vec2 u; uniform sampler2D map, near; uniform vec4 box; uniform float warm, sharp; void main(){ float r, w = opening(r); if (w < .002) discard; vec3 c = texture2D(map, u).rgb;
          vec2 q = (u - box.xy) / (box.zw - box.xy), k = smoothstep(vec2(0.), vec2(.05), q) * smoothstep(vec2(0.), vec2(.05), 1. - q); if (sharp * k.x * k.y > 0.) c = mix(c, texture2D(near, q).rgb, sharp * k.x * k.y);
          float p = max(c.r, max(c.g, c.b)); c *= 1. + warm * smoothstep(.80, 1., p);
          c *= mix(.55, 1., smoothstep(0., -.10, r)) * smoothstep(0., .012, u.x) * smoothstep(1., .988, u.x); gl_FragColor = vec4(c, w); }` }), 0));
      if (p.steam) w.group.add(steam(p.steam)); if (p.fire) w.group.add(fire(p.fire));
      if (MORE[name]) w.group.add(...MORE[name](w)); if (name === 'mars') { const wheel = []; for (let i = 0; i < 64; i++) { const a = i * Math.PI / 32, x = 9.4 * Math.cos(a), t = .42; wheel.push([27 + x * Math.cos(t) + .9 * Math.sin(t), 11.4 + 9.4 * Math.sin(a) - 1.61, -(49 + x * Math.sin(t) - .9 * Math.cos(t)), 1.7, .74, .26, .95, 3, i * 4 / 64]); } w.group.add(dust(), lights(wheel)); }
      if (name === 'phone') { const city = []; for (let i = 0; i < 26; i++) { const q = -1.5 + rnd() * 3; if (Math.abs(q) > .62) city.push([60 * Math.sin(q), -3 + rnd() * 7, -60 * Math.cos(q), 1., .66, .32, .8, 2, rnd()]); }
        w.group.add(calls(), heartbeat(), roof(), lights([[-6.44, -3.10, -14.16, 1.6, .10, .08, 1.7, 1, 0], [-6.44, -3.10, -14.88, .16, .42, 1.8, 1.7, 1, 1], [-13.4, -2.77, -8.62, 1.6, .10, .08, 2.4, 1, 0], [-13.4, -2.77, -9.62, .16, .42, 1.8, 2.4, 1, 1], [-1.35, .62, -16.6, .14, .36, 1.7, 2.6, 1, 0], [1.35, .62, -16.6, .14, .36, 1.7, 2.6, 1, 1], [-6.7, 7.35, -15.02, 1.7, .10, .06, 1.6, 2, 0], [9.6, 5.9, -15.1, 1.7, .12, .06, .9, 1, .5], [.137, -.375, -.99, 1.5, .55, .15, .11, 2, 0], ...city])); }
      if (j.spots.length) w.group.add(lights(j.spots.map(([u, v, r, a, b, c]) => [...way(u, v, r * .985), a / 255 * 1.1, b / 255 * 1.1, c / 255 * 1.1, .045, 0, rnd()])));
      w.ready = true; if (still) { w.fade = 1; draw(); }
    }).catch(e => { console.warn('A world could not load', name, e); w.failed = true; });
    return w;
  }
  const ahead = new Set();
  let asked = []; renderer.domElement.addEventListener('webglcontextrestored', () => { for (const n in made) drop(made[n]); asked.forEach(build); });
  function drop(w) { w.gone = true; scene.remove(w.group); w.group.traverse(o => { if (o.material) o.material.dispose(); if (o.geometry && o.geometry !== quad) o.geometry.dispose(); }); w.map?.dispose(); w.near?.dispose(); delete made[w.name]; }

  // ---------- which one shows, and from where ----------
  const inv = new T.Matrix4(), P = new T.Vector3(), C = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
  return {
    camera, scene, places: PLACE,
    want(names) { asked = names; for (const n of names) { if (made[n]) made[n].used = ++order; else build(n); } const all = Object.values(made).sort((a, b) => b.used - a.used); for (const w of all.slice(Math.max(most, names.length))) if (!w.group.visible) drop(w); },
    has: n => !!made[n]?.ready,
    // fetch the pictures of a page before you get there, one after the other, so that a world is ready when you fly in
    async soon(names) { await Promise.all(names.filter(n => !made[n] && !ahead.has(n)).flatMap(n => { const f = PLACE[n].file || n; return [`${f}-tiny.webp`, `${f}.json`]; }).map(q => fetch(`worlds/${q}`).then(r => r.blob()).catch(() => {}))); for (const n of names) { if (made[n] || ahead.has(n)) continue; ahead.add(n); const f = PLACE[n].file || n; for (const q of [`${f}.webp`, ...(f === n ? [] : [`${f}-near${small ? '-phone' : ''}.webp`])]) await fetch(`worlds/${q}`, { priority: 'low' }).then(r => r.blob()).catch(() => {}); } },
    // which hospital room is under the pointer, or -1
    room(x, y) { const w = made.phone; if (!w?.group.visible || shared.show.value < .9) return -1; P.set(x * 2 - 1, 1 - y * 2, .5).unproject(camera).sub(camera.position); if (P.z > -.01) return -1; const t = (-13.2 - camera.position.z) / P.z, a = camera.position.x + P.x * t, b = camera.position.y + P.y * t; return ROOM.findIndex(([c, d]) => Math.abs(a - c) < 1.62 && Math.abs(b - d) < 1.36); },
    // the things you can click in a world (the band, the books): which one is under the pointer, which one gets the light, and which one goes
    thing(name, x, y) { const w = made[name]; return w?.play && w.group.visible && shared.show.value > .9 ? w.play.hit(x, y, camera) : -1; },
    sign(words) { roofWords = words || 'Your Hospital'; lit.value = still ? -99 : shared.time.value; if (!still) made.front?.play?.power(); relights.forEach(f => f()); },
    step: name => made[name]?.play?.step ?? 0, point(name, i) { made[name]?.play?.point(i); }, strike(name, i, quiet) { kept[name] = i; const p = made[name]?.play; if (!p) return; quiet && p.calm ? p.calm(i) : p.strike(i); draw(); if (still) setTimeout(draw, 1250); },
    call(i) { shared.pick.value = i; shared.sent.value = still ? 2 : shared.time.value; draw(); },      // light one line from the phone, or none with -1
    // main: the outside camera. ship: the rocket's place. inside: 0 outside the glass, 1 inside. eye: where to stand and look.
    // Answers how much of the screen the world covers: 0 nothing, 1 a part, 2 all of it.
    aim({ name, x, main, ship, inside, W, H, w, h, time, dt, yaw, pitch, lean, cx, cy, floor, tall }) {
      for (const n in made) made[n].group.visible = false;
      const it = made[name]; if (!it?.ready || inside < .01) { if (it) it.fade = still ? 1 : 0; return 0; }
      it.fade = Math.min(1, it.fade + (still ? 1 : dt * 2.4)); it.group.visible = true; const crisp = it.uniforms.sharp; if (crisp.value > 0 && crisp.value < 1) crisp.value = Math.min(1, crisp.value + dt * 1.5);
      shared.time.value = still ? 4 : time; it.play?.tick?.(time, inside, !tall || cy > .42); shared.view.value.set(w, h); shared.bay.value = x; shared.show.value = ease(.02, .42, inside) * it.fade;
      inv.copy(ship).invert(); shared.toShip.value.copy(inv).multiply(main.matrixWorld).multiply(main.projectionMatrixInverse); shared.eyeAt.value.copy(main.position).applyMatrix4(inv);
      // the world's own wide camera: seen from outside, the view is squeezed into the window; inside, it opens up
      P.set(x, 0, 1).applyMatrix4(ship); const away = P.distanceTo(main.position); P.project(main);
      const k = ease(.25, 1, inside), full = Math.tan(rad(tall ? 39 : 31)), seen = 1.5 / (.49866 * away), goal = 1.5 / (tall ? 1.2 : 1.2 * H / W), spread = Math.min(3.2, full * Math.max(1, (goal / seen) ** .62)) * mix(1, (tall && PLACE[name].tallZoom) || PLACE[name].zoom || 1, k);
      const ox = mix(P.x * .5 + .5, cx, k), oy = mix(.5 - P.y * .5, cy, k); camera.fov = Math.atan(spread) * 2 * 180 / Math.PI; camera.aspect = W / H; camera.setViewOffset(W, H, -(ox - .5) * W, -(oy - .5) * H, W, H);
      const s = PLACE[name].step, deg = 180 / Math.PI, side = 118 - Math.atan(2 * spread * W / H * Math.max(ox, 1 - ox)) * deg;      // never look past the edge of the picture
      yaw = Math.max(-side, Math.min(side, yaw)); pitch = Math.max(Math.atan(2 * spread * Math.max(0, floor - oy)) * deg - 59, Math.min(59 - Math.atan(2 * spread * oy) * deg, pitch + ((tall && PLACE[name].tallTip) || PLACE[name].tip))); camera.rotation.set(rad(pitch), rad(-yaw), 0, 'YXZ'); camera.position.set(lean[0] * s + Math.sin(rad(yaw)) * s * .35, lean[1] * s * .5, -lean[2] * s); camera.updateMatrixWorld(); shared.size.value = h / (2 * spread);
      if (shared.show.value < .999) return 1;
      const e = shared.eyeAt.value; for (const [a, b] of C) { P.set(a, b, 1).applyMatrix4(shared.toShip.value).sub(e); const A = P.y * P.y + P.z * P.z, B = e.y * P.y + e.z * P.z, D = B * B - A * (e.y * e.y + e.z * e.z - 1); if (D < 0) return 1; const t = (-B - Math.sqrt(D)) / A, X = Math.abs(e.x + P.x * t - x), Y = Math.abs(e.y + P.y * t); if (Math.max(X, Y) > .73 || (X > .55 && Y > .55 && Math.hypot(X - .55, Y - .55) > .18)) return 1; }
      return 2;
    },
  };
}
