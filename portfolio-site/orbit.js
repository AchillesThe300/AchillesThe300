// Skills: six satellites on one track around the rocket. The one in front opens its solar wings, and every skill is a panel on them.
import * as T from './vendor/three/three.module.min.js';
const ease = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;
const TINT = ['#ff6a3d', '#ffc23d', '#58d8ff', '#7ea2ff', '#7dff9b', '#ff8ad8'];

export function createOrbit(material, { renderer, still }) {
  const group = new T.Group(), sats = [], A = new T.Vector3(); let turn = 0, goal = 0, built = null, list = [], opened = 0; group.visible = false;
  const paint = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
  // crinkled gold foil
  const foil = (() => { const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, n, n); let s = 9; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 520; i++) { const x = r() * n, y = r() * n, a = r() * 6.28, l = 12 + r() * 46, q = g.createLinearGradient(x, y, x + Math.cos(a + 1.57) * 9, y + Math.sin(a + 1.57) * 9), v = r() > .5 ? 255 : 0; q.addColorStop(0, `rgba(${v},${v},${v},.34)`); q.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = q; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.lineTo(x + Math.cos(a + .7) * l * .7, y + Math.sin(a + .7) * l * .7); g.fill(); } const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; return t; })();
  const look = { foil: material(0xffa02e, .34, 1, { bumpMap: foil, bumpScale: 3.2, envMapIntensity: 1.5, emissive: 0x4a2204 }), white: material(0xf1f3f5, .42, .05), dark: material(0x14181f, .45, .4), alu: material(0xc9ced4, .26, 1, { envMapIntensity: 1.3 }), back: material(0xd9dce0, .5, .2) };
  const box = (w, h, d, r = .05) => { const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r; s.absarc(x, y, r, 0, Math.PI / 2); s.absarc(-x, y, r, Math.PI / 2, Math.PI); s.absarc(-x, -y, r, Math.PI, Math.PI * 1.5); s.absarc(x, -y, r, Math.PI * 1.5, Math.PI * 2); const g = new T.ExtrudeGeometry(s, { depth: d - r, bevelThickness: r / 2, bevelSize: r / 2, bevelSegments: 3, curveSegments: 5 }); g.translate(0, 0, -(d - r) / 2); return g; };
  const add = (to, g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); to.add(o); return o; };
  const words = (g, s, x, y, w, size, tall) => { let rows = [s]; const fit = q => { g.font = `600 ${q}px "Host Grotesk", sans-serif`; return Math.max(...rows.map(r => g.measureText(r).width)) <= w; }; if (s.includes(' ')) { const p = s.split(' '); let best = [s, ''], len = 1e9; for (let i = 1; i < p.length; i++) { const a = p.slice(0, i).join(' '), b = p.slice(i).join(' '), l = Math.max(a.length, b.length); if (l < len) { len = l; best = [a, b]; } } rows = best; } while (!fit(size) && size > 30) size -= 2; g.textAlign = 'center'; g.textBaseline = 'middle'; rows.forEach((r, i) => g.fillText(r, x, y + (i - (rows.length - 1) / 2) * size * 1.06 + size * .04)); };

  // two panels side by side: blue solar cells, and a skill written across them in light
  function panels(pair, up, tint) {
    const W = up ? 1088 : 512, H = up ? 256 : 512, at = up ? [[272, 128], [816, 128]] : [[256, 128], [256, 384]];
    const draw = lit => (g, w, h) => { g.fillStyle = lit ? '#000' : '#0a1740'; g.fillRect(0, 0, w, h);
      at.forEach(([x, y], i) => { const X = x - 256 + 10, Y = y - 128 + 10, a = 492, b = 236, s = pair[i];
        if (!lit) { const q = g.createLinearGradient(X, Y, X + a, Y + b); q.addColorStop(0, '#16307e'); q.addColorStop(.5, '#0f2262'); q.addColorStop(1, '#1b3d96'); g.fillStyle = q; g.fillRect(X, Y, a, b); g.strokeStyle = 'rgba(190,212,255,.34)'; g.lineWidth = 2; for (let k = 0; k <= 8; k++) { g.beginPath(); g.moveTo(X + a * k / 8, Y); g.lineTo(X + a * k / 8, Y + b); g.stroke(); } for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(X, Y + b * k / 4); g.lineTo(X + a, Y + b * k / 4); g.stroke(); } if (s) { g.fillStyle = 'rgba(5,12,38,.78)'; g.fillRect(X, Y, a, b); } g.strokeStyle = '#c7ccd3'; g.lineWidth = 8; g.strokeRect(X - 4, Y - 4, a + 8, b + 8); }
        else if (s) { g.fillStyle = '#fff'; words(g, s, x, y, 450, up ? 92 : 78); g.fillStyle = tint; g.fillRect(X, Y + b - 9, a, 9); } }); };
    return material(0xffffff, .22, .35, { map: paint(W, H, draw(false)), emissive: 0xffffff, emissiveMap: paint(W, H, draw(true)), emissiveIntensity: 1.05, envMapIntensity: .9 });
  }
  function make(d, i, up) {
    const s = new T.Group(), core = new T.Group(), tint = TINT[i % 6], wings = []; s.add(core);
    add(core, box(1.06, 1.16, .92, .07), look.foil); add(core, box(1.14, .12, 1.0, .04), look.white, 0, .60); add(core, box(1.14, .12, 1.0, .04), look.white, 0, -.60);
    const plate = material(0xffffff, .4, 0, { map: paint(512, 256, (g, w, h) => { g.fillStyle = '#f4f6f8'; g.fillRect(0, 0, w, h); g.fillStyle = tint; g.fillRect(0, h - 26, w, 26); g.fillStyle = '#0b1424'; words(g, d.name, w / 2, h / 2 - 14, 460, 118); }), emissive: 0xffffff, emissiveIntensity: .16 }); plate.emissiveMap = plate.map; add(core, new T.PlaneGeometry(.98, .49), plate, 0, .02, .502); add(core, box(1.02, .53, .03, .03), look.dark, 0, .02, .48);
    const dish = new T.Group(); dish.position.set(.10, .74, .12); dish.rotation.set(.75, .35, 0); core.add(dish); add(dish, new T.LatheGeometry(Array.from({ length: 14 }, (_, k) => { const r = .40 * k / 13; return new T.Vector2(r, .16 + r * r * .85); }), 40), material(0xf6f7f9, .35, .05, { side: T.DoubleSide })); add(dish, new T.CylinderGeometry(.03, .05, .2, 12), look.alu, 0, .08); add(dish, new T.CylinderGeometry(.012, .012, .34, 8), look.alu, 0, .34); add(dish, new T.SphereGeometry(.04, 16, 12), look.dark, 0, .51);
    add(core, new T.CylinderGeometry(.10, .19, .24, 24, 1, true), material(0x8b7f78, .3, 1, { side: T.DoubleSide }), 0, -.77); for (const q of [-1, 1]) add(core, new T.CylinderGeometry(.055, .055, .16, 16), look.dark, q * .34, .70, .30).rotation.x = .5;
    const lamp = new T.Mesh(new T.SphereGeometry(.035, 12, 10), new T.MeshBasicMaterial({ color: new T.Color(tint).multiplyScalar(2.4) })); lamp.position.set(-.42, .70, .42); core.add(lamp);
    // four pairs of panels, the skills nearest to the middle first
    const n = d.skills.length, cell = [[], [], [], []], order = up ? [[1, 0], [1, 1], [2, 0], [2, 1], [0, 0], [0, 1], [3, 0], [3, 1]] : [[1, 0], [2, 0], [1, 1], [2, 1], [0, 0], [3, 0], [0, 1], [3, 1]];
    const used = order.slice(0, n).sort((a, b) => up ? a[0] - b[0] || a[1] - b[1] : a[1] - b[1] || a[0] - b[0]); used.forEach(([c, r], k) => cell[c][r] = d.skills[k]);
    const a = up ? .84 : 1.66, b = up ? 3.40 : 1.66;                       // along the wing, and across it
    for (const side of [-1, 1]) {
      const arm = new T.Group(); core.add(arm); add(arm, new T.CylinderGeometry(.035, .035, up && side > 0 ? .72 : .34, 12), look.alu, 0, 0).rotation.z = up ? 0 : Math.PI / 2; arm.children[0].position[up ? 'y' : 'x'] = side * (up ? (side > 0 ? 1.0 : .80) : .68); let hold = arm, off = up ? (side > 0 ? 1.34 : .92) : .82; const hinges = [];
      for (let k = 0; k < 2; k++) { const h = new T.Group(); h.position[up ? 'y' : 'x'] = side * off; hold.add(h); const c = up ? (side > 0 ? 1 - k : 2 + k) : (side > 0 ? 2 + k : 1 - k), body = add(h, box(up ? b : a - .04, up ? a - .04 : b, .05, .03), look.back); body.position[up ? 'y' : 'x'] = side * a / 2; const face = add(h, new T.PlaneGeometry(up ? b - .05 : a - .09, up ? a - .09 : b - .05), panels(cell[c], up, tint)); face.position[up ? 'y' : 'x'] = side * a / 2; face.position.z = .052; hinges.push(h); hold = h; off = a; }
      wings.push({ side, hinges });
    }
    s.traverse(o => { o.userData.sat = i; }); return { s, core, wings, lamp, tint, up, open: 0, x: 0, y: 0, r: 0 };
  }
  // the track they fly on, with a signal running along it
  const track = new T.Mesh(new T.BufferGeometry(), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { time: { value: 0 }, show: { value: 0 } },
    vertexShader: 'attribute float t; varying float k; void main(){ k = t; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying float k; uniform float time, show; void main(){ float d = fract(k * 3. - time * .16), run = exp(-(1. - d) * 9.); gl_FragColor = vec4((vec3(.22,.42,.95) * .42 + vec3(.6,.85,1.5) * run) * show, 1.); }' })); track.frustumCulled = false; track.renderOrder = 1; group.add(track);

  function build(up) { for (const q of sats) { group.remove(q.s); q.s.traverse(o => { if (o.isMesh && !Object.values(look).includes(o.material)) { o.material.map?.dispose(); o.material.emissiveMap?.dispose(); o.material.dispose(); } o.geometry?.dispose(); }); } sats.length = 0; list.forEach((d, i) => { const q = make(d, i, up); sats.push(q); group.add(q.s); }); built = up; }
  return {
    group, get now() { return ((goal % list.length) + list.length) % list.length; },
    set(skills) { list = skills; }, soon(up) { if (list.length && built !== up) build(up); },
    // turn the track the short way round until this one is in front
    pick(i) { const n = list.length; let d = ((i - goal) % n + n) % n; if (d > n / 2) d -= n; goal += d; },
    hit(ray, x, y) { if (!group.visible || opened < .5) return -1; const q = ray.intersectObjects(sats.map(q => q.s), true)[0]; return q ? q.object.userData.sat : sats.findIndex(q => q.open < .2 && Math.hypot(q.x - x, q.y - y) < 34); },
    update({ show, dt, clock, W, H, tall, camera, cx, cy, mx, my, spinX, spinY, floor }) {
      group.visible = show > .01 && list.length > 0; if (!group.visible) return; if (built !== tall) build(tall);
      turn += (goal - turn) * (still ? 1 : 1 - Math.exp(-dt * 4.2)); opened = show; const deep = 14, unit = 2 * Math.tan(camera.fov * Math.PI / 360) / H * deep, n = list.length, to = (sx, sy, z = 0) => A.set((sx - cx * W) * unit, (cy * H - sy) * unit, -deep - z);
      // on a computer to the right of the words, on a phone above them
      const free = tall ? Math.max(260, floor - 84) : H, X = tall ? W / 2 : W * .735, Y = tall ? 84 + free * .575 : H * .615, px = tall ? Math.min(W * .245, free * .152) : Math.min(W * .0555, H * .150), RX = tall ? W * .40 : W * .215, RY = tall ? free * .47 : H * .42, side = show * show;
      group.position.copy(camera.position); group.quaternion.copy(camera.quaternion);
      sats.forEach((q, i) => {
        const th = (i - turn) / n * Math.PI * 2, c = Math.cos(th), f = (1 + c) / 2, front = ease(.80, .995, f), idle = still ? 0 : 1; q.open += ((front * ease(.72, 1, show)) - q.open) * (still ? 1 : Math.min(1, dt * 6));
        const sx = X + RX * Math.sin(th) + (1 - side) * W * .5, sy = Y - RY * (1 - c) / 2 + idle * Math.sin(clock * .6 + i * 2.1) * 4, size = px * mix(.46, 1, front) * mix(.82, 1, f); q.x = sx; q.y = sy; q.r = size * (front > .5 ? 3.6 : .9);
        to(sx, sy, (1 - f) * 3); q.s.position.copy(A); q.s.scale.setScalar(size * unit * (1 + (1 - f) * 3 / deep)); const calm = mix(1, .30, front);
        q.s.rotation.set(mix(.42, .10, front) + (my * -.16 - spinY * .012) * front + idle * Math.sin(clock * .5 + i) * .10 * calm, mix(-.7 + i, tall ? -.10 : -.20, front) + (mx * .34 + spinX * .034) * front + idle * (clock * .16 * (1 - front) + Math.sin(clock * .37 + i) * .10 * front), (tall ? .03 : .075) * front + mix(.4, 0, front) * Math.sin(i * 2.) + idle * Math.sin(clock * .43 + i) * .03);
        q.wings.forEach(({ side: w, hinges }) => hinges.forEach((h, k) => { const o = ease(k * .30, .70 + k * .30, q.open), t = (1 - o) * (k ? -Math.PI * .985 : Math.PI * .5) * w; h.rotation[q.up ? 'x' : 'y'] = q.up ? -t * -1 : -t * -1 * -1; })); q.lamp.visible = still || Math.sin(clock * 3 + i) > -.3;
      });
      // the track itself
      const N = 160, w = tall ? 1.1 : 1.3, pos = new Float32Array((N + 1) * 6); for (let k = 0; k <= N; k++) { const th = k / N * Math.PI * 2, c = Math.cos(th), sx = X + RX * Math.sin(th) + (1 - side) * W * .5, sy = Y - RY * (1 - c) / 2, tx = RX * c, ty = -RY / 2 * Math.sin(th), l = Math.hypot(tx, ty) || 1; for (const s of [-1, 1]) { to(sx - ty / l * w * s, sy + tx / l * w * s, (1 - (1 + c) / 2) * 3 + .9); pos.set([A.x, A.y, A.z], k * 6 + (s > 0 ? 3 : 0)); } }
      const g = track.geometry; if (!g.index) { const t = [], idx = []; for (let k = 0; k <= N; k++) { t.push(k / N, k / N); if (k < N) idx.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2); } g.setAttribute('t', new T.Float32BufferAttribute(t, 1)); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setIndex(idx); } else { g.attributes.position.array.set(pos); g.attributes.position.needsUpdate = true; }
      track.material.uniforms.time.value = still ? 1 : clock; track.material.uniforms.show.value = ease(.5, 1, show);
    },
  };
}
