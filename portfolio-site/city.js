// GPU Cloud: what the chip city does for each fact. 0: containers roll in on the wires and fly onto the towers. 1: the big fan spins up and power runs through the towers. 2: a shield closes over the city, the agents work inside and bad traffic bounces off.
import * as T from './vendor/three/three.module.min.js';

// the city stands on the chip: the middle, half its width, the ground and the roofs. The numbers come from blender/world_chip.py (eye 8.6 high).
const MID = [0, -6.3, -46], DOME = 25.5;

export function createCity({ live, mesh, copies, quad, small, still, shared, rnd }) {
  const span = (a, b) => a + (b - a) * rnd(), on = [0, 1, 2].map(() => ({ lit: { value: 0 }, born: { value: -99 } })); let now = -1;
  const ready = (m, i, order) => { const o = m; o.onBeforeRender = () => { const u = on[i].lit; u.value += ((now === i ? 1 : 0) - u.value) * (still ? 1 : .055); }; return o; };

  // ---------- 0: containers ----------
  const n = small ? 18 : 34, way = [], how = [], box = new T.BoxGeometry(2.5, 1.05, 1.15);
  for (let i = 0; i < n; i++) { const q = (i * 5) % 23 - 11; way.push(q * .62, q * 1.18, span(-11.5, 11.5), span(-1.5, 5.5)); how.push((i + rnd() * .5) / n, span(-36, -52), i % 3, rnd()); }
  const cargo = ready(mesh(copies(box, n, { way: [way, 4], how: [how, 4] }), live(
    `attribute vec4 way, how; uniform float time, lit; varying vec3 o, c; varying vec2 u; varying float a; varying vec3 nn;
      vec3 at(float t){ float g = clamp(t / .52, 0., 1.), f = clamp((t - .52) / .48, 0., 1.), z = mix(-5., -31., g), x = mix(way.x, way.y, smoothstep(.12, .55, g)); vec3 p = vec3(x, -7.7, z); f = f * f * (3. - 2. * f); vec3 e = vec3(way.z, way.w, how.y); return mix(p, e, f) + vec3(0., sin(f * 3.1416) * 7.5, 0.); }
      void main(){ float t = fract(how.x + time * .085); vec3 p = at(t), d = normalize(at(t + .01) - p + 1e-5); float h = atan(-d.z, d.x), s = smoothstep(0., .05, t) * smoothstep(1., .93, t) * lit * smoothstep(how.w * .5, how.w * .5 + .4, lit); vec3 q = position * s; q.xz = mat2(cos(h), -sin(h), sin(h), cos(h)) * q.xz; o = position; u = uv; nn = normal; a = s; c = how.z < .5 ? vec3(.36,.95,.10) : how.z < 1.5 ? vec3(.05,.80,.62) : vec3(.86,.96,.80);
        gl_Position = projectionMatrix * viewMatrix * vec4(p + q, 1.); if (s < .01) gl_Position = vec4(3., 3., 3., 1.); }`,
    `varying vec3 o, c, nn; varying vec2 u; varying float a; void main(){ float r, w = opening(r); float rib = .62 + .38 * smoothstep(-.35, .35, sin(o.x * 24.)), side = abs(nn.y) > .5 ? 1. : abs(nn.z) > .5 ? .62 : .44; vec2 e = min(u, 1. - u); float edge = 1. - smoothstep(.0, .06, min(e.x * 2.2, e.y)); vec3 q = c * side * mix(rib, 1., step(.5, abs(nn.y))) * .8 + c * edge * .9; gl_FragColor = vec4(q, a * w); }`, on[0], { blending: T.NormalBlending, depthWrite: true }), 4), 0);

  // ---------- 1: the fan, power in the towers ----------
  const fan = ready(mesh(new T.CircleGeometry(33, 96), live(
    'varying vec2 u; void main(){ u = position.xy / 33.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    `varying vec2 u; uniform float time, lit; void main(){ float r, w = opening(r), d = length(u), q = atan(u.y, u.x) - 1.1 * d + time * 5.2, arm = pow(.5 + .5 * sin(q * 5.), 3.), rim = exp(-pow((d - .975) * 46., 2.)) * (.7 + .9 * pow(.5 + .5 * sin(atan(u.y, u.x) * 3. + time * 7.), 6.)), wave = exp(-pow((d - fract(time * .55)) * 13., 2.)) * (1. - d);
      gl_FragColor = vec4((vec3(.16,.82,.30) * arm * smoothstep(.18, .4, d) * smoothstep(1., .9, d) * .62 + vec3(.55,1.5,.30) * rim + vec3(.30,1.,.35) * wave * .5) * lit * w, 1.); }`, on[1]), 3), 1); fan.position.set(0, 20.4, -116);
  const beams = [], tall = []; for (let i = 0; i < (small ? 26 : 54); i++) { const x = span(-14, 14), z = span(-33, -59), far = Math.max(Math.abs(x), Math.abs(z + 46)); beams.push(x, -6.2, z); tall.push(4 + (15 - far) * .75 + rnd() * 4, rnd(), span(.35, .8), i % 4 ? 0 : 1); }
  const power = ready(mesh(copies(quad, beams.length / 3, { at: [beams, 3], tall: [tall, 4] }), live(
    `attribute vec3 at; attribute vec4 tall; varying vec2 u; varying vec4 k; void main(){ u = uv; k = tall; vec4 q = viewMatrix * vec4(at + vec3(0., uv.y * (tall.x + 9.), 0.), 1.); q.x += position.x * .95; gl_Position = projectionMatrix * q; }`,
    `varying vec2 u; varying vec4 k; uniform float time, lit; void main(){ float r, w = opening(r), x = (u.x - .5) * 2., run = fract(u.y * 1.3 - time * k.z - k.y), e = exp(-x * x * 26.) + .35 * exp(-x * x * 4.); vec3 c = mix(vec3(.40,1.5,.22), vec3(1.6,1.1,.30), k.w); gl_FragColor = vec4(c * e * (.10 + 1.25 * exp(-run * 5.)) * pow(1. - u.y, .8) * lit * w, 1.); }`, on[1], { depthTest: true }), 4), 1);
  const floors = ready(mesh(copies(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), 4, { at: [[0, .25, .5, .75], 1] }), live(
    'attribute float at; uniform float time; varying vec2 u; varying float t; void main(){ t = fract(at + time * .22); u = uv * 2. - 1.; gl_Position = projectionMatrix * viewMatrix * vec4(position.x * 33., -6. + t * 19., -46. + position.z * 33., 1.); }',
    `varying vec2 u; varying float t; uniform float lit; void main(){ float r, w = opening(r), d = max(abs(u.x), abs(u.y)); gl_FragColor = vec4(vec3(.42,1.5,.26) * (exp(-pow((d - .965) * 60., 2.)) + .10 * smoothstep(.6, 1., d)) * smoothstep(0., .1, t) * pow(1. - t, 1.2) * lit * w, 1.); }`, on[1]), 4), 1);

  // ---------- 2: the shield, the agents inside it, and the traffic it stops ----------
  const hits = [], many = 7, dirs = []; for (let i = 0; i < many; i++) { const a = -.15 + (i * 2.2 % 1) * 3.4, b = .22 + rnd() * .75; dirs.push(new T.Vector3(Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b))); hits.push(i / many); }
  const threat = { ...on[2], dirs: { value: dirs }, when: { value: hits } }, cycle = 'float phase(float w){ return fract(time * .17 + w); }';
  const dome = ready(mesh(new T.SphereGeometry(DOME, small ? 48 : 72, small ? 20 : 28, 0, Math.PI * 2, 0, Math.PI / 2), live(
    `varying vec3 o; varying float rim; void main(){ o = normalize(position); vec4 q = modelViewMatrix * vec4(position, 1.); rim = 1. - abs(dot(normalize(normalMatrix * normal), normalize(q.xyz))); gl_Position = projectionMatrix * q; }`,
    `varying vec3 o; varying float rim; uniform float time, lit, born; uniform vec3 dirs[${many}]; uniform float when[${many}]; ${cycle}
      float hex(vec2 p){ const vec2 s = vec2(1., 1.7320508); vec4 h = vec4(floor(p / s), floor((p - vec2(.5, .8660254)) / s)) + .5; vec4 q = vec4(p - h.xy * s, p - (h.zw + .5) * s); vec2 c = dot(q.xy, q.xy) < dot(q.zw, q.zw) ? q.xy : q.zw; c = abs(c); return .5 - max(dot(c, s * .5), c.x); }
      void main(){ float r, w = opening(r), polar = acos(clamp(o.y, 0., 1.)), a = atan(o.z, o.x); vec2 p = vec2(o.x, o.z) / (1. + o.y) * 9.5; float e = hex(p), line = smoothstep(.055, .015, e), cell = .5 + .5 * sin(floor(p.x * 1.3) * 7. + floor(p.y * 1.1) * 13. + time * 1.3);
        float shut = clamp((time - born) * .62, 0., 1.), show = smoothstep(0., .10, shut * 1.75 - polar), front = exp(-pow((shut * 1.75 - polar - .04) * 14., 2.)) * step(shut, .995);
        float hot = 0.; for (int i = 0; i < ${many}; i++) { float t = phase(when[i]) - .62; if (t > 0.) { float d = acos(clamp(dot(o, dirs[i]), -1., 1.)); hot += (exp(-pow((d - t * 1.9) * 15., 2.)) * exp(-t * 7.) * 1.7 + exp(-d * d * 60.) * exp(-t * 14.) * 2.2); } }
        vec3 c = vec3(.30,1.25,.42) * (line * (.16 + .7 * pow(rim, 1.6)) + pow(rim, 3.) * .55 + .035 + .05 * cell * (1. - line)) + vec3(.6,1.7,.5) * front + mix(vec3(1.7,.34,.16), vec3(.5,1.6,.5), .25) * hot * (.35 + line); gl_FragColor = vec4(c * show * lit * w, 1.); }`, threat), 5), 2); dome.position.set(...MID);
  const bad = [], kind = []; for (let i = 0; i < many; i++) for (let k = 0; k < 14; k++) { bad.push(dirs[i].x, dirs[i].y, dirs[i].z); kind.push(i / many, k, rnd()); }
  const dots = (g, v, f, order, u) => { const o = new T.Points(g, live(v, f, u)); o.frustumCulled = false; o.renderOrder = order; return o; }, shape = l => { const g = new T.BufferGeometry(); for (const k in l) g.setAttribute(k, new T.Float32BufferAttribute(l[k][0], l[k][1])); return g; };
  const glow = `varying vec3 k; void main(){ float r, w = opening(r), d = length((gl_PointCoord - .5) * 2.); gl_FragColor = vec4(k * (pow(max(0., 1. - d), 2.2) * .8 + smoothstep(.36, .10, d) * .9) * w, 1.); }`;
  const attack = ready(dots(shape({ position: [bad, 3], kind: [kind, 3] }), `attribute vec3 kind; uniform float time, size, lit; varying vec3 k; ${cycle} void main(){ float t = phase(kind.x) - kind.y * .006; vec3 n = position, side = normalize(vec3(-n.z, .4, n.x)); float in_ = clamp(t / .62, 0., 1.), out_ = max(0., t - .62) / .38; vec3 p = vec3(${MID.map(q => q.toFixed(2)).join(', ')}) + n * ${DOME.toFixed(1)} * (1. + (1. - in_) * 1.7) + (out_ > 0. ? (n * 9. + side * (kind.z - .5) * 26. + vec3(0., -6. * out_, 0.)) * out_ : vec3(0.));
      vec4 q = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; gl_PointSize = clamp((kind.y < .5 ? 2.6 : 1.7 * (1. - kind.y / 16.)) * size / -q.z, 2., 120.); k = vec3(2., .30, .12) * lit * smoothstep(.1, .3, in_) * (1. - smoothstep(0., .8, out_)) * (1. - kind.y / 17.); }`, glow, 6, on[2]), 2);
  const own = [], more = [], tails = 12, agents = small ? 9 : 16; for (let i = 0; i < agents; i++) { const a = span(5, 16), b = span(5, 14), c = span(1, 11), d = rnd() * 6.283, s = span(.35, .62) * (i % 2 ? 1 : -1); for (let k = 0; k < tails; k++) { own.push(a, c, b); more.push(d, s, k, i % 4); } }
  const crew = ready(dots(shape({ position: [own, 3], more: [more, 4] }), `attribute vec4 more; uniform float time, size, lit; varying vec3 k; void main(){ float t = more.x + (time - more.z * .055) * more.y; vec3 p = vec3(sin(t) * position.x, position.y + sin(t * 2.3) * 2.2 + 1., -46. + cos(t * 1.31 + more.x) * position.z);
      vec4 q = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; float f = 1. - more.z / ${tails}.; gl_PointSize = clamp((more.z < .5 ? 2.5 : 1.5 * f) * size / -q.z, 2., 120.); k = (more.w < .5 ? vec3(1.7,1.5,.7) : more.w < 1.5 ? vec3(.4,1.5,1.3) : vec3(.9,1.8,.8)) * f * lit * (more.z < .5 ? 1. : .5); }`, glow, 4, on[2]), 2);

  // no part is drawn while its fact is closed; the first part of each keeps the light going
  const parts = [cargo, fan, power, floors, dome, attack, crew], belongs = [0, 1, 1, 1, 2, 2, 2], show = () => parts.forEach((p, i) => { p.visible = belongs[i] === now || on[belongs[i]].lit.value > .02; });
  const rest = new T.Object3D(); rest.name = 'rest'; show();
  const strike = i => { now = i; on[i].born.value = still ? -99 : shared.time.value; if (still) on.forEach((q, k) => q.lit.value = k === i ? 1 : 0); parts.forEach((p, k) => { if (belongs[k] === i) p.visible = true; }); setTimeout(show, 1800); };
  return { parts, strike, calm: strike, point() {}, hit: () => -1 };
}
