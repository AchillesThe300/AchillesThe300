// Basic Life Support: a heart built from red blood cells. Every push sends a wave through the cells and a beat along the line around it.
import * as T from './vendor/three/three.module.min.js';

const PACE = 60 / 110;                                        // until somebody pushes, it beats 110 times a minute
export function createPulse({ mesh, std, rnd, small, still }) {
  const group = new T.Group(), body = new T.Group(); group.add(body);
  mesh.updateWorldMatrix(true, true); const inv = mesh.matrixWorld.clone().invert(), tri = [], A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3(), M = new T.Matrix4(); let area = 0;
  mesh.traverse(q => { if (!q.isMesh) return; M.multiplyMatrices(inv, q.matrixWorld); const p = q.geometry.attributes.position, ix = q.geometry.index, n = ix ? ix.count : p.count;
    for (let i = 0; i < n; i += 3) { const [a, b, c] = [0, 1, 2].map(k => new T.Vector3().fromBufferAttribute(p, ix ? ix.getX(i + k) : i + k).applyMatrix4(M)); area += B.subVectors(b, a).cross(C.subVectors(c, a)).length() / 2; tri.push([a, b, c, area]); } });
  const box = new T.Box3().setFromPoints(tri.flatMap(t => t.slice(0, 3))), mid = box.getCenter(new T.Vector3()), tall = box.max.y - box.min.y, wide = box.max.x - box.min.x;
  mesh.scale.multiplyScalar(.95); mesh.position.addScaledVector(mid, .05); mesh.traverse(q => { if (q.isMesh) q.material = std(0x5c0704, .55, 0, { envMapIntensity: .5 }); }); body.add(mesh);

  // ---------- the cells: flat discs with a dimple, laid over the heart like scales ----------
  const N = small ? 900 : 1700, FREE = small ? 46 : 90, r = Math.sqrt(area / N / Math.PI) * 1.62, side = [[0, .13], [.30, .15], [.55, .27], [.78, .30], [.94, .19], [1, 0]];
  const disc = new T.LatheGeometry([...side.map(([x, y]) => [x, -y]), ...side.slice(0, -1).reverse()].map(([x, y]) => new T.Vector2(x * r, y * r)), small ? 12 : 16);
  const cells = new T.InstancedMesh(disc, std(0xffffff, .30, 0, { envMapIntensity: 1.1 }), N + FREE), mat = cells.instanceMatrix.array, at = new Float32Array(N * 6), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), way = new T.Vector3(), tint = new T.Color(), size = new T.Vector3();
  cells.frustumCulled = false; body.add(cells);
  for (let i = 0; i < N; i++) {
    const k = ((i + rnd()) / N) * area; let lo = 0, hi = tri.length - 1; while (lo < hi) { const m = lo + hi >> 1; if (tri[m][3] < k) lo = m + 1; else hi = m; }
    const [a, b, c] = tri[lo]; let u = rnd(), w = rnd(); if (u + w > 1) { u = 1 - u; w = 1 - w; } A.copy(a).addScaledVector(B.subVectors(b, a), u).addScaledVector(C.subVectors(c, a), w); way.crossVectors(B, C).normalize(); if (way.dot(C.subVectors(A, mid)) < 0) way.negate();
    at.set([A.x, A.y, A.z, way.x, way.y, way.z], i * 6); way.x += (rnd() - .5) * .95; way.y += (rnd() - .5) * .95 + .25; way.z += (rnd() - .5) * .95; q.setFromUnitVectors(up, way.normalize()); M.compose(A, q, size.setScalar(.82 + rnd() * .36)); cells.setMatrixAt(i, M);
    cells.setColorAt(i, tint.setHSL(.998 + rnd() * .018, .93, .30 + rnd() * .17));
  }
  const free = []; for (let i = 0; i < FREE; i++) { free.push([rnd() * 6.283, .66 + rnd() * .36, rnd() - .5, rnd() * 6.283, .55 + rnd() * .5, rnd() < .5 ? 1 : -1]); cells.setColorAt(N + i, tint.setHSL(.998 + rnd() * .018, .90, .34 + rnd() * .15)); }

  // ---------- the line around the heart: it draws a beat for every push ----------
  const beats = new Array(12).fill(-99), n = small ? 900 : 1700, R = wide * .74, g = new T.BufferGeometry(), a = new Float32Array((n + 1) * 6), ix = [];
  for (let i = 0; i <= n; i++) { a.set([i / n * 6.28319, 1, 0, i / n * 6.28319, -1, 0], i * 6); if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } g.setAttribute('position', new T.BufferAttribute(a, 3)); g.setIndex(ix);
  const u = { time: { value: 0 }, beats: { value: beats }, R: { value: R }, high: { value: tall * .30 }, color: { value: new T.Color(.62, .03, .02) }, show: { value: 0 }, thick: { value: tall * .0105 } };
  const line = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: u,
    vertexShader: `uniform float time, R, high, thick; uniform float beats[12]; varying float late, s;
      float g(float x, float m, float w){ x = (x - m) / w; return exp(-x * x); }
      float ecg(float t){ float y = 0.; for (int i = 0; i < 12; i++) { float x = t - beats[i]; if (x > -.1 && x < .6) y += g(x, .055, .017) - .20 * g(x, .015, .014) - .34 * g(x, .098, .020) + .17 * g(x, .29, .050); } return y * high; }
      const float SPIN = 1.75;
      float ago(float a){ return mod(time * SPIN - a, 6.28319) / SPIN; }
      void main(){ float an = position.x, t = ago(an), e = .012, y = ecg(time - t), d = (ecg(time - t + e) - ecg(time - t - e)) / (2. * e * SPIN * R); vec2 k = normalize(vec2(-d, 1.)) * position.y * thick * (t < .05 ? 1.9 : 1.); late = t; s = position.y;
        an += k.x / R; gl_Position = projectionMatrix * modelViewMatrix * vec4(R * sin(an), y + k.y, R * cos(an), 1.); }`,
    fragmentShader: `uniform vec3 color; uniform float show; varying float late, s; void main(){ float a = (1. - smoothstep(.3, 3.4, late)) * smoothstep(1., .55, abs(s)) * show; gl_FragColor = vec4(mix(color, vec3(1.), .55 * smoothstep(.06, 0., late)), a); }` }));
  line.rotation.set(.20, 0, -.10); line.position.copy(mid); line.frustumCulled = false; line.renderOrder = 3; group.add(line);

  let now = 0, last = -9, mine = -99, press = 0, flow = 0; const FRONT = new T.Vector3(mid.x, mid.y + tall * .08, box.max.z), goal = new T.Color(.62, .03, .02);
  function beat(t) { beats.shift(); beats.push(t); last = t; flow += .09; }
  function lay(clock) {
    const t1 = clock - beats[11], t2 = clock - beats[10], reach = tall * 1.35, f1 = Math.exp(-t1 * 3.4) * .115 * tall, f2 = Math.exp(-t2 * 3.4) * .115 * tall, w = 26 / (tall * tall), slow = Math.sin(clock * 1.1) * .008 * tall;
    for (let i = 0; i < N; i++) { const j = i * 6, x = at[j], y = at[j + 1], z = at[j + 2], d = Math.hypot(x - FRONT.x, y - FRONT.y, z - FRONT.z), p = d - t1 * reach * 1.9, s = d - t2 * reach * 1.9, o = slow + f1 * Math.exp(-p * p * w) + f2 * Math.exp(-s * s * w), k = i * 16; mat[k + 12] = x + at[j + 3] * o; mat[k + 13] = y + at[j + 4] * o; mat[k + 14] = z + at[j + 5] * o; }
    free.forEach(([a0, far, h, p, s, dir], i) => { const a = a0 + (clock * .10 + flow) * s * dir + Math.sin(clock * .7 + p) * .03, lift = h * tall * .95 + Math.sin(a * 2 + p) * tall * .10; A.set(mid.x + Math.sin(a) * wide * far, mid.y + lift, mid.z + Math.cos(a) * wide * far); q.setFromEuler(new T.Euler(clock * .5 * s + p, p * 2, clock * .33 * s)); M.compose(A, q, size.setScalar(.8 + .5 * (s - .5))); cells.setMatrixAt(N + i, M); });
    cells.instanceMatrix.needsUpdate = true;
  }
  lay(-50); const ray = new T.Raycaster(), ball = new T.Sphere(), P = new T.Vector2();
  return {
    group,
    push() { if (still) return; mine = now; beat(now); press = 1; },
    tone(k) { goal.setRGB(...(k > 0 ? [.01, .42, .20] : k < 0 ? [.80, .22, .02] : [.62, .03, .02])); },
    hit(x, y, camera) { ray.setFromCamera(P.set(x, y), camera); ball.set(A.copy(mid).applyMatrix4(group.matrixWorld), tall * .52 * group.scale.x); return ray.ray.intersectsSphere(ball); },
    update(clock, show) {
      group.visible = show > .02; u.show.value = show; if (!group.visible) return; const dt = Math.min(.1, Math.max(0, clock - now)); now = clock; u.time.value = still ? 9 : clock; group.scale.setScalar(.6 + .4 * show);
      if (still) { for (let i = 0; i < 12; i++) beats[i] = 9 - i * PACE; group.rotation.y = -.3; return; }
      if (clock - mine > 3.2 && clock - last > PACE) beat(clock); u.color.value.lerp(goal, .12);
      press *= Math.exp(-dt * 9); const t = clock - last, soft = Math.exp(-((t - .06) ** 2) / .0030); body.scale.set(1 + .05 * soft + .05 * press, 1 + .03 * soft - .02 * press, 1 + .05 * soft - .20 * press); body.rotation.y = -.30 + Math.sin(clock * .5) * .20; lay(clock);
    },
  };
}
