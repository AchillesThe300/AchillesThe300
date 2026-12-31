// Everything that lives around the rocket: exhaust smoke, call lines, certificates and the moving cargo.
import * as T from './vendor/three/three.module.min.js';

const rad = d => d * Math.PI / 180, ease = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const plane = new T.PlaneGeometry(2, 2);
function copies(shape, count, attrs) {
  const g = new T.InstancedBufferGeometry(); g.index = shape.index; for (const k in shape.attributes) g.setAttribute(k, shape.attributes[k]);
  for (const k in attrs) g.setAttribute(k, new T.InstancedBufferAttribute(new Float32Array(attrs[k][0]), attrs[k][1])); g.instanceCount = count; return g;
}

// ---------- exhaust smoke: puffs leave the engine, grow and thin out. There is none in space. ----------
export function createSmoke(cu, count, rnd) {
  const seed = []; for (let i = 0; i < count; i++) seed.push((i + rnd() * .6) / count, rnd() * 6.283, Math.floor(rnd() * 6), rnd());
  const u = { map: cu.map, night: cu.night, dawn: cu.dawn, dark: cu.dark, time: cu.time, engine: cu.engine, back: { value: new T.Vector3(0, -1, 0) }, power: { value: 1 } };
  const m = new T.Mesh(copies(plane, count, { seed: [seed, 4] }), new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: u,
    vertexShader: `attribute vec4 seed; uniform vec3 engine, back; uniform float time, power; varying vec2 u; varying float a, hot;
      void main(){ float age = fract(seed.x + time * .115), way = 3.4 + 25. * pow(age, 1.15); vec3 side = normalize(cross(back, vec3(.2, .1, 1.))), other = cross(back, side);
        vec3 c = engine + back * way + (side * cos(seed.y) + other * sin(seed.y)) * (.15 + 2.6 * age * (.35 + .65 * seed.w));
        float s = (1.5 + 7.2 * pow(age, .8)) * (.75 + .5 * seed.w), q = seed.y + time * (.10 + .12 * seed.w) * (seed.w > .5 ? 1. : -1.);
        u = vec2(uv.x * .5 + mod(seed.z, 2.) * .5, 1. - (floor(seed.z / 2.) + 1. - uv.y) / 3.);
        vec4 p = viewMatrix * vec4(c, 1.); vec2 k = position.xy * vec2(.5, .34) * s; p.xy += mat2(cos(q), -sin(q), sin(q), cos(q)) * k;
        a = smoothstep(0., .07, age) * pow(1. - age, 1.5) * smoothstep(2.5, 8., -p.z) * min(1., power * 1.3); hot = exp(-way * .16); gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform sampler2D map; uniform float night, dawn, dark; varying vec2 u; varying float a, hot;
      void main(){ vec4 t = texture2D(map, u); float k = t.a * a * .62 * (1. - smoothstep(.12, .5, night)); if (k < .004) discard; float l = pow(t.r, .9);
        vec3 c = mix(mix(vec3(.60,.66,.74), vec3(.66,.64,.74), dawn), mix(vec3(1.), vec3(1.,.93,.85), dawn), l); c = mix(c, c * vec3(.10,.12,.21), dark); c = mix(c, mix(vec3(.95,.38,.12), vec3(1.05,.82,.52), l), min(.9, hot * (1.5 + dark * 1.6)));
        gl_FragColor = vec4(c * k, k); }` }));
  m.frustumCulled = false; m.renderOrder = 1.5; return { mesh: m, uniforms: u };
}

// ---------- fifty calls a day: thin orange lines leave the phone, a light runs along each ----------
export function createCalls(rnd) {
  const n = 50, steps = 56, pos = [], idx = []; for (let i = 0; i <= steps; i++) { pos.push(i / steps, -1, 0, i / steps, 1, 0); if (i < steps) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  const strip = new T.BufferGeometry(); strip.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); strip.setIndex(idx);
  const f = [], b = [], g = [], c = [], s = [];
  for (let i = 0; i < n; i++) {
    const a = rad(-34 + 158 * ((i + .5 + (rnd() - .5) * .6) / n)), x = Math.cos(a), y = Math.sin(a), far = 7 + rnd() * 5;   // a fan that leaves the side with the words alone
    f.push(x * .50, .20 + .10 * Math.max(0, y) - .12 * Math.abs(x), .16 + rnd() * .06); b.push(x * .42, .22 + y * .30, 1.55); g.push(x * 1.7, y * 1.6, 2.1 + rnd() * .5); c.push(x * far, y * far * .9, 1 + rnd() * 2.5); s.push(rnd(), .10 + rnd() * .10);
  }
  const u = { time: { value: 0 }, show: { value: 0 }, size: { value: new T.Vector2(1, 1) } };
  const m = new T.Mesh(copies(strip, n, { f: [f, 3], b: [b, 3], g: [g, 3], c: [c, 3], s: [s, 2] }), new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: u,
    vertexShader: `attribute vec3 f, b, g, c; attribute vec2 s; uniform vec2 size; varying float t, e; varying vec2 k;
      vec3 at(float t){ float q = 1. - t; return f * q*q*q + b * 3.*q*q*t + g * 3.*q*t*t + c * t*t*t; }
      void main(){ t = position.x; e = position.y; k = s; vec4 p = projectionMatrix * modelViewMatrix * vec4(at(t), 1.), q = projectionMatrix * modelViewMatrix * vec4(at(t + .02), 1.);
        vec2 d = normalize((q.xy / q.w - p.xy / p.w) * size + 1e-5); p.xy += vec2(-d.y, d.x) * e * 1.9 / size * 2. * p.w; gl_Position = p; }`,
    fragmentShader: `uniform float time, show; varying float t, e; varying vec2 k;
      void main(){ float edge = 1. - smoothstep(.25, 1., abs(e)), head = fract(k.x + time * k.y) * 1.35, d = head - t, run = d > 0. ? exp(-d * 13.) : exp(d * 120.);
        float grow = smoothstep(t - .02, t + .02, show * 1.05), a = edge * grow * (1. - smoothstep(.72, 1., t)) * smoothstep(0., .05, t) * (.34 + .95 * run);
        gl_FragColor = vec4(mix(vec3(.84,.22,0.), vec3(1.7,.80,.34), run) * a, min(1., a)); }` }));
  m.frustumCulled = false; m.renderOrder = 4; return { mesh: m, uniforms: u };
}

// ---------- fifteen small rockets fly behind the big one: one for each student in the workshops ----------
export function createCrew(material, rnd) {
  const group = new T.Group(), n = 15, seats = [], q = new T.Object3D(), turn = g => g.rotateZ(-Math.PI / 2);
  const white = turn(new T.LatheGeometry([[0, -.36], [.10, -.36], [.135, -.28], [.15, -.05], [.145, .12], [.115, .30], [.06, .45], [0, .52]].map(p => new T.Vector2(...p)), 24));
  const dark = [turn(new T.CylinderGeometry(.153, .153, .05, 24).translate(0, .06, 0)), turn(new T.CylinderGeometry(.075, .115, .10, 20, 1).translate(0, -.40, 0))];
  for (let i = 0; i < 3; i++) dark.push(turn(new T.BoxGeometry(.20, .24, .024).applyMatrix4(new T.Matrix4().makeShear(0, 0, -.9, 0, 0, 0)).translate(.19, -.30, 0).rotateY(i * Math.PI * 2 / 3)));
  const eye = turn(new T.SphereGeometry(.055, 16, 12).translate(0, .20, .105));
  const hot = turn(new T.ConeGeometry(.085, .95, 20, 8, true).rotateX(Math.PI).translate(0, -.90, 0));
  const fire = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { time: { value: 0 } },
    vertexShader: `varying float t; void main(){ t = clamp((-.43 - position.x) / .95, 0., 1.); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    fragmentShader: `varying float t; void main(){ float a = pow(1. - t, 1.4) * .8; vec3 c = mix(vec3(1.7,1.15,.62), vec3(1.05,.34,.06), smoothstep(0., .55, t)); gl_FragColor = vec4(c * a, a * .85); }` });
  const body = material(0xf4f6f8, .38, .05), trim = material(0x16202c, .45, .3), glass = material(0x0c1826, .12, .2);
  const meshes = [[white, body], ...dark.map(g => [g, trim]), [eye, glass], [hot, fire]].map(([g, m]) => { const k = new T.InstancedMesh(g, m, n); k.castShadow = m !== fire; k.frustumCulled = false; if (m === fire) k.renderOrder = 3; group.add(k); return k; });
  // Four ways to fly, one for each row of the list: a ring around the big rocket, a clock, nine of ten in the air, and a V behind one leader.
  // right, up and near are the directions of the screen, along points to where the big rocket flies.
  for (let i = 0; i < n; i++) seats.push({ p: rnd() * 6.28, s: .92 + rnd() * .3, speed: 1.9 + rnd() * 1.5, at: new T.Vector3(-14 - i * .4, 0, 0), q: new T.Quaternion(), size: 1 });
  const right = new T.Vector3(), up = new T.Vector3(), near = new T.Vector3(), along = new T.Vector3(1, 0, 0), side = new T.Vector3(), goal = new T.Vector3(), head = new T.Vector3(), move = new T.Vector3(), turn2 = new T.Quaternion(), inv = new T.Quaternion(), X = new T.Vector3(1, 0, 0), HAND = [12, 13, 14];
  const flat = (x, y, z) => goal.set(0, 0, 0).addScaledVector(right, x).addScaledVector(up, y).addScaledVector(near, z);
  const WAYS = [
    (i, t) => { const a = i / n * 6.2832 + t * .42, c = Math.cos(a), s = Math.sin(a); flat(-.2, .1, .4).addScaledVector(side, c * 4.1).addScaledVector(along, s * 1.75).addScaledVector(near, s * 3.1); head.set(0, 0, 0).addScaledVector(side, -s * 4.1).addScaledVector(along, c * 1.75).addScaledVector(near, c * 3.1).normalize(); return .92; },
    (i, t) => { if (i < 12) { const a = i / 12 * 6.2832; flat(Math.sin(a) * 3.9, Math.cos(a) * 3.9, 2.4); head.copy(right).multiplyScalar(Math.sin(a)).addScaledVector(up, Math.cos(a)); return i % 3 ? .74 : 1.2; }
      const a = t * .7, k = HAND.indexOf(i); flat(Math.sin(a) * (.35 + k * 1.05), Math.cos(a) * (.35 + k * 1.05), 2.7); head.copy(right).multiplyScalar(Math.sin(a)).addScaledVector(up, Math.cos(a)); return 1.05; },
    (i, t) => { if (i > 9) { const a = (i - 10) * 1.2566 + t * .4; goal.set(-4.6 - .5 * (i % 2), Math.cos(a) * 1.5, Math.sin(a) * 1.5); head.copy(X); return .55; }
      const x = -4.2 + (i % 5) * 2.1, on = i !== 7; flat(x, (i < 5 ? 2.6 : -1.7) + (on ? .22 * Math.sin(t * 1.3 + i) : -1.5), 2.3); head.copy(up); return on ? 1.35 : 1; },
    (i, t) => { const k = Math.ceil(i / 2), s = i % 2 ? 1 : -1; goal.copy(along).multiplyScalar(3.9 - k * .98).addScaledVector(side, s * k * .60).addScaledVector(near, 2.2); goal.addScaledVector(side, .05 * Math.sin(t * 1.4 + i)); head.copy(along); return i ? .9 : 1.7; },
  ];
  let way = 0, before = 0, first = true;
  return { group, fly(k) { way = k; }, update(clock, show, camera, ship) {
    group.visible = show > .01; const dt = Math.min(.1, Math.max(0, clock - before)); before = clock; if (!group.visible) { first = true; return; }
    ship.getWorldQuaternion(inv).invert(); right.set(1, 0, 0).applyQuaternion(camera.quaternion).applyQuaternion(inv); up.set(0, 1, 0).applyQuaternion(camera.quaternion).applyQuaternion(inv); near.set(0, 0, 1).applyQuaternion(camera.quaternion).applyQuaternion(inv); side.crossVectors(near, X).normalize();
    seats.forEach((c, i) => {
      let size = WAYS[way](i, clock || 2); goal.y += Math.sin(clock * .8 + c.p) * .05; const snap = !clock || (first && show > .99), k = snap ? 1 : 1 - Math.exp(-dt * c.speed);
      move.copy(goal).sub(c.at); const far = move.length(); c.at.addScaledVector(move, k); if (far > .6 && !snap) head.normalize().lerp(move.divideScalar(far), Math.min(.85, (far - .6) * .5)); turn2.setFromUnitVectors(X, head.normalize()); c.q.slerp(turn2, snap ? 1 : 1 - Math.exp(-dt * 5)); c.size += (size - c.size) * k;
      q.position.copy(c.at); q.position.x -= (1 - ease(i * .03, i * .03 + .55, show)) * 9; q.quaternion.copy(c.q); q.scale.setScalar(Math.max(.001, ease(i * .03, i * .03 + .55, show) * c.s * c.size * 1.25)); q.updateMatrix(); meshes.forEach(m => m.setMatrixAt(i, q.matrix));
    }); first = false; meshes.forEach(m => m.instanceMatrix.needsUpdate = true);
  } };
}

// ---------- a graduation cap for the nose of the rocket ----------
export function createCap(material) {
  const group = new T.Group(), cloth = material(0x10294a, .72), gold = material(0xe3b54e, .38, .35), part = (g, m, x = 0) => { const k = new T.Mesh(g, m); k.position.y = x; k.castShadow = k.receiveShadow = true; return k; };
  const hat = new T.Group(); hat.rotation.z = -Math.PI / 2; group.add(hat);
  hat.add(part(new T.CylinderGeometry(.50, .60, .46, 48, 1, true), cloth, -.25), part(new T.BoxGeometry(1.95, .055, 1.95), cloth), part(new T.CylinderGeometry(.07, .08, .06, 20), gold, .05));
  hat.children[0].material.side = T.DoubleSide; const board = hat.children[1]; board.rotation.y = .5;
  const end = new T.Vector3(.86, .035, .80).applyAxisAngle(new T.Vector3(0, 1, 0), .5), cord = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(0, .06, 0), end.clone().multiplyScalar(.5).setY(.045), end]), 24, .018, 8), gold); hat.add(cord);
  const tassel = new T.Group(); tassel.position.copy(end); hat.add(tassel);
  tassel.add(part(new T.CylinderGeometry(.018, .018, .30, 8), gold, -.15), part(new T.SphereGeometry(.055, 16, 12), gold, -.31), part(new T.CylinderGeometry(.045, .085, .36, 20), gold, -.50));
  return { group, update(clock, show, roll, tip) {
    group.visible = show > .01; if (!group.visible) return; const s = ease(0, .9, show); group.position.x = tip - .02 + (1 - s) * 3.4; group.scale.setScalar(Math.max(.001, .35 + .65 * s)); group.rotation.x = (1 - s) * 2.4;
    tassel.rotation.z = Math.PI / 2 - roll + Math.sin(clock * 1.5) * .10;   // hangs straight down and sways
  } };
}

// ---------- certificates: the real papers, in a spiral around the rocket ----------
const PAPER = [[4, 4, 469, 504], [1540, 1028, 504, 389], [4, 1540, 504, 389], [516, 4, 504, 389], [1028, 4, 504, 389], [1540, 4, 504, 389], [4, 516, 504, 389], [516, 516, 504, 356], [1028, 516, 504, 389], [1540, 516, 504, 389], [4, 1028, 504, 389], [516, 1028, 504, 316], [1028, 1028, 504, 301]];
// the same order as the list in index.html
const FILES = ['aha-basic-life-support', 'nasa-space-apps-challenge-2026', 'nasa-open-science-essentials', 'google-it-support', 'google-cybersecurity', 'google-data-analytics', 'google-advanced-data-analytics', 'harvard-crimson-case-competition-2026', 'harvard-law-zero-l', 'harvard-title-ix-training', 'harvard-mental-well-being', 'servsafe-alcohol', 'food-service-employee'];
export function createCertificates(material, texture) {
  const group = new T.Group(), cards = [], n = PAPER.length, sharp = []; let turn = 0, held = 0, asked = false, swing = 0, px = 0, py = 0;
  const mat = material(0xffffff, .55, 0, { envMapIntensity: .8 }), rim = material(0xe9edf1, .5);
  PAPER.forEach(([x, y, w, h], i) => {
    const k = 2.15 / Math.sqrt(w * h) * 1.0, g = new T.BoxGeometry(w * k, h * k, .035), uv = g.attributes.uv;
    for (let j = 16; j < 20; j++) uv.setXY(j, (x + uv.getX(j) * w) / 2048, 1 - (y + (1 - uv.getY(j)) * h) / 2048);
    const m = new T.Mesh(g, [rim, rim, rim, rim, mat, rim]); m.castShadow = m.receiveShadow = true; m.userData = { i, near: 0, w: w * k, h: h * k }; group.add(m); cards.push(m);
  });
  // the certificate in front gets its own big picture, so every word on it can be read
  function read(i) {
    if (sharp[i]) return; sharp[i] = true; const c = cards[i];
    texture(`img/cert-${FILES[i]}.webp`, t => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const m = material(0xdcdcdc, .8, 0, { envMapIntensity: .5 }); m.map = t; const g = new T.BoxGeometry(c.userData.w, c.userData.h, .035); c.geometry.dispose(); c.geometry = g; c.material = [rim, rim, rim, rim, m, rim]; });
  }
  const A = new T.Vector3(), Q = new T.Quaternion(), R = new T.Quaternion(), E = new T.Euler();
  return {
    group, cards, get held() { return held; },
    load() { if (asked) return; asked = true; texture('img/certs2.webp', t => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; mat.map = t; mat.needsUpdate = true; }); },
    focus(i) { if (i < 0 || i === held) return; swing = i > held ? 1 : -1; held = i; read(i); read((i + 1) % n); },
    update(dt, show, side, tall, camera, mx = 0, my = 0) {
      group.visible = show > .01; if (show > .001) { this.load(); read(held); } if (!group.visible) return;
      const gap = rad(360 / 5.5), k = 1 - Math.exp(-dt * 3.4), P = camera.projectionMatrix.elements; turn += dt * .16; swing *= Math.exp(-dt * 2.6); px += (mx - px) * (dt ? k : 0); py += (my - py) * (dt ? k : 0);
      cards.forEach((c, i) => {
        const u = c.userData; u.near += ((held === i ? 1 : 0) - u.near) * (dt ? k : 1); const f = u.near, a = i * gap + turn, r = tall ? 2.3 : 2.75, s = ease(i * .035, i * .035 + .55, show);
        c.position.set(Math.sin(a) * r * s, ((n - 1) / 2 - i) * .69, Math.cos(a) * r * s); c.rotation.set(0, a, 0); c.scale.setScalar(Math.max(.001, s)); c.renderOrder = 0;
        if (f < .002) return;
        // in front: big, facing you, leaning a little with the mouse. It swings in from the side it came from.
        const g = f * f * (3 - 2 * f) * ease(.35, 1, show), far = Math.max(u.h * P[5] / (tall ? .74 : 1.12), u.w * P[0] / (tall ? 1.72 : .92)), X = tall ? 0 : .37, Y = tall ? .40 : -.06;
        A.set((X + P[8]) / P[0] * far, (Y + P[9]) / P[5] * far, -far).applyMatrix4(camera.matrixWorld); c.position.lerp(A, g); c.position.y += Math.sin(g * Math.PI) * .5;
        E.set(-.06 + py * .16, -.16 + px * .3 + swing * 1.5 * (1 - g), .02); R.setFromEuler(E); Q.copy(camera.quaternion).multiply(R); c.quaternion.slerp(Q, g);
      });
    },
  };
}

// ---------- the cargo is alive ----------
const vapor = `varying vec2 u; uniform float time, seed, strength; float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
  float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }`;
export function createLife(parts, move) {
  const time = { value: 0 }, bits = {}, lamps = [];
  for (const n of ['fan_l', 'fan_r', 'handset', 'food_a', 'food_b', 'food_c', 'rover']) if (parts[n]) bits[n] = { o: parts[n], at: parts[n].position.clone(), q: parts[n].quaternion.clone(), axis: move[n].axis && new T.Vector3(...move[n].axis).normalize() };
  function steam(into, w, h, y, z, strength, seed) {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time, seed: { value: seed }, strength: { value: strength } },
      vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `${vapor} void main(){ float y = u.y, x = u.x - .5 + (ns(vec2(y * 2.2 - time * .35, seed)) - .5) * .5 * y;
        float n = ns(vec2(x * 7. + seed, y * 3.2 - time * .55)) * .6 + ns(vec2(x * 15., y * 7. - time * .9 + seed)) * .4;
        float a = smoothstep(.34, .78, n) * smoothstep(0., .16, y) * pow(1. - y, 1.1) * (1. - smoothstep(.12, .46, abs(x))); gl_FragColor = vec4(1., .985, .96, a * strength); }` }));
    m.position.set(0, y, z); m.renderOrder = 1; into.add(m);
  }
  function lamp(into, x, y, z, size, color, beat) {
    const m = new T.Mesh(plane, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { on: { value: 0 }, color: { value: new T.Color(...color) } },
      vertexShader: `varying vec2 p; void main(){ p = position.xy; vec4 q = modelViewMatrix * vec4(0.,0.,0.,1.); q.xy += position.xy * ${size.toFixed(3)}; gl_Position = projectionMatrix * q; }`,
      fragmentShader: 'varying vec2 p; uniform vec3 color; uniform float on; void main(){ gl_FragColor = vec4(color * pow(max(0., 1. - length(p)), 2.4) * on, 1.); }' }));
    m.position.set(x, y, z); m.renderOrder = 2; into.add(m); lamps.push([m.material.uniforms.on, beat]);
  }
  if (parts.load_pho) { steam(parts.load_pho, .95, .85, .24, .12, .85, 1.7); steam(parts.load_pho, .8, .75, .20, -.12, .7, 7.1); }
  if (parts.load_wok) steam(parts.load_wok, .9, .6, .34, .05, .6, 4.2);
  if (parts.load_gpu) lamp(parts.load_gpu, -.027, -.158, .11, .34, [.30, 1, .12], t => .34 + .22 * Math.sin(t * 2.1));
  if (parts.load_phone) lamp(parts.load_phone, .41, -.203, -.007 + .05, .16, [1, .62, .25], t => (t * 1.6 % 1 < .5 ? 1 : .12));
  if (parts.load_mars) lamp(parts.load_mars, -.24, -.22, .16, .20, [1, .62, .28], t => .30 + .08 * Math.sin(t * 1.3));
  const flame = parts.flame, spin = new T.Quaternion(), tip = new T.Euler();
  return {
    update(t, still) {
      time.value = still ? 3 : t; for (const [on, beat] of lamps) on.value = beat(still ? .1 : t); if (still) return;
      for (const n of ['fan_l', 'fan_r']) { const b = bits[n]; if (b) b.o.quaternion.copy(b.q).premultiply(spin.setFromAxisAngle(b.axis, -t * (n === 'fan_l' ? 7.5 : 7.1))); }
      if (bits.handset) { const p = t % 3.6, on = (p < .55 || (p > .8 && p < 1.35)) ? 1 : 0, b = bits.handset; b.o.position.set(b.at.x, b.at.y + on * (.016 + .008 * Math.sin(t * 71)), b.at.z); b.o.quaternion.copy(b.q).premultiply(spin.setFromEuler(tip.set(0, 0, on * .022 * Math.sin(t * 57)))); }
      ['food_a', 'food_b', 'food_c'].forEach((n, i) => { const b = bits[n]; if (!b) return; const p = Math.max(0, Math.sin(t * 2.5 - i * .75)); b.o.position.set(b.at.x + .02 * p, b.at.y + .15 * p * p, b.at.z); b.o.quaternion.copy(b.q).premultiply(spin.setFromEuler(tip.set(.12 * p, 0, -.10 * p))); });
      if (flame) flame.scale.set(1, 1 + .16 * Math.sin(t * 19) + .12 * Math.sin(t * 31 + 1), 1);
      if (bits.rover) { const b = bits.rover, w = t * .5; b.o.position.set(b.at.x + .045 * Math.sin(w), b.at.y + .0025 * Math.sin(t * 9), b.at.z + .03 * Math.sin(w * .7)); b.o.quaternion.copy(b.q).premultiply(spin.setFromEuler(tip.set(.012 * Math.sin(t * 5), .22 * Math.sin(w * .8), 0))); }
    },
  };
}
