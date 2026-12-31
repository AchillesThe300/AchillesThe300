// Education: the live parts of the river at sunrise. A flock of small books flies past, the water glitters, and the school you pick lights up and sends more books into the air.
import * as T from './vendor/three/three.module.min.js';

// every school's book: right, away, how it is turned, width, height, thickness. The numbers come from blender/world_river.py.
const EYE = 2.3, GROUND = 1.12, HOUSES = [[-9.6, 27.5, .20, 6.6, 9.2, 2.6], [-1.2, 25.6, .04, 6.4, 8.4, 2.4], [8.1, 24.6, -.16, 8.2, 12.6, 3.4], [18, 25.4, -.42, 6.8, 9.6, 2.7]];
const COVER = [[.03, .34, .36], [.10, .24, .14], [.70, .04, .08], [.10, .14, .46], [.90, .50, .08], [.46, .12, .40]];
// a spot on the front of a book: a to the right of its middle, b above the ground, c in front of the cover
const spot = (i, a, b, c = 0) => { const [x, y, t, , , d] = HOUSES[i], f = -d / 2 - c; return [x + a * Math.cos(t) - f * Math.sin(t), GROUND + b - EYE, -(y + a * Math.sin(t) + f * Math.cos(t))]; };
// how far to the right you turn to face it
export const facing = HOUSES.map(([x, y]) => Math.atan2(x, y) * 180 / Math.PI);

export function createBooks({ live, mesh, copies, lights, small, still, shared, rnd }) {
  const span = (a, b) => a + (b - a) * rnd(), open = new T.PlaneGeometry(1, 1, 2, 1), many = small ? 16 : 30, extra = small ? 14 : 26, at = [], how = [], tint = [];
  for (let i = 0; i < many + extra; i++) { const free = i < many; at.push(span(0, 6.283), free ? span(.55, 1.15) : span(.5, 1), free ? span(6.4, 13.5) : span(5, 11)); how.push(free ? 0 : 1, span(.62, 1.1), rnd()); tint.push(...COVER[i % 6]); }
  const sent = { from: { value: new T.Vector3(0, 0, -20) }, born: { value: -99 } };
  const flock = mesh(copies(open, many + extra, { at: [at, 3], how: [how, 3], tint: [tint, 3] }), live(
    `attribute vec3 at, how, tint; uniform float time, born; uniform vec3 from; varying vec2 u; varying vec3 c; varying float a, lamp;
      vec3 way(float t){ if (how.x < .5) { float q = at.x + t * (.085 + .03 * how.z); return vec3(5. + 25. * at.y * cos(q), at.z + 1.1 * sin(q * 3. + how.z * 9.), -21. + 9. * at.y * sin(q)); }
        float s = t - born - how.z * .55, r = (1. - exp(-s * 1.1)) * 6.5 * at.y, q = at.x + s * .9; return from + vec3(cos(q) * r, at.z * (1. - exp(-s * .9)) * .95, abs(sin(q)) * r * .75); }
      void main(){ vec3 p = way(time), d = way(time + .06) - p; float s = time - born - how.z * .55; a = how.x < .5 ? 1. : smoothstep(0., .25, s) * smoothstep(4.6, 3.2, s); if (a < .01) { gl_Position = vec4(3., 3., 3., 1.); return; }
        u = position.xy + .5; c = tint; float beat = sin(time * (7. + 4. * how.z) + how.z * 40.), f = .28 + .62 * beat, l = abs(position.x), side = sign(position.x), h = atan(d.x, d.z), lean = clamp(d.y * 1.6, -.5, .5);
        vec3 b = vec3(side * l * cos(f), l * sin(f) - .06 * beat, position.y * .72) * (how.x < .5 ? 1.25 : 1.) * how.y; b.yz = mat2(cos(lean), sin(lean), -sin(lean), cos(lean)) * b.yz; b.xz = mat2(cos(h), -sin(h), sin(h), cos(h)) * b.xz;
        lamp = .74 + .26 * sin(f) * side; gl_Position = projectionMatrix * viewMatrix * vec4(p + b, 1.); }`,
    `varying vec2 u; varying vec3 c; varying float a, lamp; void main(){ float r, w = opening(r); vec2 e = min(u, 1. - u); float page = step(.045, min(e.x, e.y * .8)), ink = step(.5, fract(u.y * 9.)) * step(.12, e.x) * step(.14, e.y) * step(.05, abs(u.x - .5)), fold = smoothstep(.0, .10, abs(u.x - .5));
        vec3 q = mix(c, mix(vec3(.98,.92,.82), vec3(.74,.64,.56), ink * .55) * mix(.72, 1., fold), page * float(gl_FrontFacing)); gl_FragColor = vec4((q * lamp + vec3(.10,.04,.03)) * vec3(1.,.95,.90), a * w); }`, sent, { blending: T.NormalBlending, depthWrite: false }), 5);

  // ---------- a frame of light around a book: one for the school you picked, one for the book under the pointer ----------
  const M = 1.5, halo = strength => {
    const g = new T.BufferGeometry(), lit = { lit: { value: 0 }, box: { value: new T.Vector2(1, 1) } }; g.setAttribute('position', new T.BufferAttribute(new Float32Array(12), 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2)); g.setIndex([0, 1, 2, 1, 3, 2]);
    const m = mesh(g, live('varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      `uniform float time, lit; uniform vec2 box; varying vec2 u; void main(){ float r, w = opening(r); vec2 half_ = box * .5, p = (u - .5) * (box + 3.), q = abs(p) - half_; float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.), out_ = exp(-max(d, 0.) * 2.6) * step(0., d) * .50, line = exp(-d * d * 60.) * .95, in_ = exp(d * 1.3) * step(d, 0.) * .13;
        float run = pow(.5 + .5 * sin(atan(p.y, p.x) * 2. - time * 2.2), 4.), sweep = exp(-pow((p.x + p.y * .35 - (fract(time * .16) * 3. - 1.) * box.x) * 1.1, 2.)) * step(d, 0.) * .13;
        gl_FragColor = vec4(vec3(1.,.70,.30) * (out_ * .8 + line * (.5 + .7 * run) + in_ + sweep) * lit * smoothstep(-half_.y - .3, -half_.y + 2.2, p.y) * w, 1.); }`, lit, { depthTest: false }), 4);
    let on = -1; m.onBeforeRender = () => { lit.lit.value += ((on >= 0 ? strength : 0) - lit.lit.value) * (still ? 1 : .09); };
    return { m, to(i) { if (i === on) return; if (i >= 0) { const [, , , W, H] = HOUSES[i], p = g.attributes.position; [[-1, 0], [1, 0], [-1, 1], [1, 1]].forEach(([a, b], k) => p.setXYZ(k, ...spot(i, a * (W / 2 + M), b ? H + M : -M, .12))); p.needsUpdate = true; lit.box.value.set(W, H); lit.lit.value = still ? strength : 0; } on = i; } };
  };
  const chosen = halo(1), over = halo(.6); let mine = -1;

  // ---------- the sun on the water, and the lamps on the bank ----------
  const list = []; for (let i = 0; i < (small ? 70 : 170); i++) { const y = span(5, 19.5), x = span(-1, 1) * (6 + y * 1.25) + 4, warm = rnd(); list.push([x, -EYE + .02, -y, 1.7, .85 + .4 * warm, .42 + .6 * warm * warm, .07 + .009 * y, 0, rnd()]); }
  for (const x of [-27, -20.4, -13.8, -5.2, 3, 12.8, 20.6, 28, 35]) list.push([x, 1.9, -21.5, 1.0, .62, .26, 1.5, 2, rnd() * .3]);

  const ray = new T.Vector3();
  return {
    parts: [lights(list), chosen.m, over.m, flock],
    // light a school, and send books up from its roof
    strike(i) { mine = i; chosen.to(i); over.to(-1); sent.from.value.set(...spot(i, 0, HOUSES[i][4] * .55, .8)); sent.born.value = still ? shared.time.value - 1.6 : shared.time.value; },
    calm(i) { mine = i; chosen.to(i); },
    point(i) { over.to(i === mine ? -1 : i); },
    // which book is at this spot of the screen (0 to 1 from the left and the top), or -1
    hit(x, y, camera) {
      ray.set(x * 2 - 1, 1 - y * 2, .5).unproject(camera).sub(camera.position); const o = camera.position;
      return HOUSES.findIndex(([, , t, W, H], i) => { const [cx, cy, cz] = spot(i, 0, 0), n = [-Math.sin(t), Math.cos(t)], k = ((cx - o.x) * n[0] + (cz - o.z) * n[1]) / (ray.x * n[0] + ray.z * n[1]); if (!(k > 0)) return false; const X = o.x + ray.x * k - cx, Z = o.z + ray.z * k - cz, a = X * Math.cos(t) - Z * Math.sin(t), b = o.y + ray.y * k - cy; return Math.abs(a) < W / 2 + .2 && b > -.2 && b < H + 1.8; });
    },
  };
}
