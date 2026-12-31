// Calls fly over the night side of the Earth to Cambridge: a light runs along each line, and a ring opens where it lands.
import * as T from './vendor/three/three.module.min.js';
const FROM = [[34.05, -118.24], [37.77, -122.42], [47.61, -122.33], [39.74, -104.99], [32.78, -96.80], [29.76, -95.37], [41.88, -87.63], [44.98, -93.27], [25.76, -80.19], [33.75, -84.39], [38.04, -84.50], [33.45, -112.07], [43.65, -79.38], [39.10, -94.58]];
const at = ([a, o]) => { const la = a * Math.PI / 180, lo = o * Math.PI / 180; return new T.Vector3(Math.cos(la) * Math.cos(lo), Math.sin(la), -Math.cos(la) * Math.sin(lo)); };
export function arcs(home) {
  const uniforms = { time: { value: 0 }, show: { value: 0 }, view: { value: new T.Vector2(1, 1) } }, group = new T.Group(), H = at(home), N = 72;
  const flat = { depthTest: false, depthWrite: false, transparent: true, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms };
  const pos = [], next = [], how = [], idx = [], p = new T.Vector3(), q = new T.Vector3();
  FROM.forEach((c, n) => {
    const A = at(c), w = A.angleTo(H), up = .035 + .17 * w, point = (t, o) => o.copy(A).multiplyScalar(Math.sin((1 - t) * w)).addScaledVector(H, Math.sin(t * w)).divideScalar(Math.sin(w)).multiplyScalar(1.001 + up * Math.sin(Math.PI * t));
    const first = pos.length / 3, phase = (n * .618) % 1, speed = .15 + .09 * ((n * .37) % 1);
    for (let i = 0; i <= N; i++) { point(i / N, p); point(i / N + .004, q); for (const e of [-1, 1]) { pos.push(p.x, p.y, p.z); next.push(q.x, q.y, q.z); how.push(i / N, e, phase, speed); } if (i < N) { const k = first + i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('next', new T.Float32BufferAttribute(next, 3)); g.setAttribute('how', new T.Float32BufferAttribute(how, 4)); g.setIndex(idx);
  const lines = new T.Mesh(g, new T.ShaderMaterial({ ...flat,
    vertexShader: `attribute vec3 next; attribute vec4 how; uniform vec2 view; uniform float time; varying float e, t, run, seen;
      void main(){ t = how.x; e = how.y; float head = fract(how.z + time * how.w) * 1.45, d = head - t; run = d > 0. ? exp(-d * 6.5) : exp(d * 110.);
        vec3 P = (modelViewMatrix * vec4(position, 1.)).xyz, C = (modelViewMatrix * vec4(0., 0., 0., 1.)).xyz; float R = length((modelViewMatrix * vec4(1., 0., 0., 0.)).xyz), b = dot(normalize(P), C), k = R * R - dot(C, C) + b * b; seen = k > 0. && length(P) > b - sqrt(k) + R * .02 ? 0. : 1.;      // the globe hides what is behind it
        vec4 a = projectionMatrix * vec4(P, 1.), c = projectionMatrix * modelViewMatrix * vec4(next, 1.); vec2 s = normalize((c.xy / c.w - a.xy / a.w) * view + 1e-5); a.xy += vec2(-s.y, s.x) * e * (1.7 + 3.6 * run) / view * 2. * a.w; gl_Position = a; }`,
    fragmentShader: `varying float e, t, run, seen; uniform float show; void main(){ float w = 1. - e * e; vec3 c = mix(vec3(1.,.36,.08), vec3(1.,.86,.66), run * run); gl_FragColor = vec4(c * w * (.20 + 1.5 * run) * smoothstep(0., .03, t) * seen * show, 1.); }` }));
  const ring = new T.Mesh(new T.PlaneGeometry(.26, .26), new T.ShaderMaterial({ ...flat,
    vertexShader: 'varying vec2 p; void main(){ p = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 p; uniform float time, show; void main(){ float r = length(p), s = 0.; for (float i = 0.; i < 3.; i++) { float f = fract(time * .42 + i / 3.); s += exp(-pow((r - f * .92) * 26., 2.)) * (1. - f) * (1. - f); } gl_FragColor = vec4((vec3(1.,.44,.12) * s * 1.5 + vec3(1.,.62,.30) * exp(-r * 9.) * 1.2) * show * smoothstep(1., .9, r), 1.); }` }));
  ring.position.copy(H).multiplyScalar(1.002); ring.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), H);
  for (const o of [lines, ring]) { o.frustumCulled = false; o.renderOrder = -8; group.add(o); }
  return { group, uniforms, ring };
}
// the sun coming up behind the edge of the Earth
export function sunrise() {
  const uniforms = { show: { value: 0 } };
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: T.AdditiveBlending, uniforms,
    vertexShader: 'varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 p; uniform float show; void main(){ float r = length(p), a = atan(p.y, p.x), edge = smoothstep(1., .55, r);
      vec3 c = vec3(1.,.97,.90) * 2.6 * exp(-r * r * 900.) + vec3(1.,.74,.42) * .85 * exp(-r * 15.) + vec3(1.,.46,.16) * .20 * exp(-r * 4.4);
      c += vec3(1.,.80,.56) * (pow(abs(cos(a * 3. + .35)), 90.) * .55 + pow(abs(cos(a * 2. + 1.1)), 160.) * .30) * exp(-r * 7.5);
      c += vec3(.55,.74,1.) * exp(-abs(p.y) * 150.) * exp(-abs(p.x) * 3.6) * .55;
      gl_FragColor = vec4(c * edge * show, 1.); }` }));
  mesh.frustumCulled = false; mesh.renderOrder = -7; return { mesh, uniforms };
}
