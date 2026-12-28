// Every object on Mars is built here from simple shapes: no downloaded models.
import * as THREE from 'three';

const { PI, sin, cos, random } = Math;
const TAU = PI * 2;

// ---------- textures drawn in code ----------

function canvasTexture(w, h, draw, { repeat, srgb = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  t.anisotropy = 8;
  return t;
}

// Painted panels, with seams, fasteners and dust that settles toward the ground.
const panelMap = canvasTexture(1024, 512, (g, w, h) => {
  g.fillStyle = '#eceae5'; g.fillRect(0, 0, w, h);
  for (let x = 0; x < 8; x++) for (let y = 0; y < 4; y++) {
    const v = 226 + random() * 18;
    g.fillStyle = `rgb(${v},${v - 2},${v - 7})`;
    g.fillRect(x * 128 + 2, y * 128 + 2, 124, 124);
    g.fillStyle = 'rgba(70,60,55,.5)';
    for (const [a, b] of [[10, 10], [118, 10], [10, 118], [118, 118]]) g.fillRect(x * 128 + a, y * 128 + b, 3, 3);
  }
  g.strokeStyle = 'rgba(60,52,48,.55)'; g.lineWidth = 2;
  for (let x = 0; x <= 8; x++) { g.beginPath(); g.moveTo(x * 128, 0); g.lineTo(x * 128, h); g.stroke(); }
  for (let y = 0; y <= 4; y++) { g.beginPath(); g.moveTo(0, y * 128); g.lineTo(w, y * 128); g.stroke(); }
  const dust = g.createLinearGradient(0, h, 0, h * 0.35);
  dust.addColorStop(0, 'rgba(158,92,58,.62)'); dust.addColorStop(1, 'rgba(158,92,58,0)');
  g.fillStyle = dust; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(140,85,58,${random() * 0.14})`; g.fillRect(random() * w, random() * h, 1 + random() * 3, 6 + random() * 40); }
});

const fabricMap = canvasTexture(1024, 512, (g, w, h) => {
  g.fillStyle = '#e9e5dc'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 4) { g.fillStyle = `rgba(90,80,70,${0.05 + random() * 0.05})`; g.fillRect(0, y, w, 1); }
  for (let x = 0; x < w; x += 64) { g.fillStyle = 'rgba(80,70,62,.28)'; g.fillRect(x, 0, 3, h); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(x + 3, 0, 2, h); }
  const dust = g.createLinearGradient(0, h, 0, h * 0.25);
  dust.addColorStop(0, 'rgba(160,94,60,.6)'); dust.addColorStop(1, 'rgba(160,94,60,0)');
  g.fillStyle = dust; g.fillRect(0, 0, w, h);
});

const cellMap = canvasTexture(512, 512, (g, w, h) => {
  g.fillStyle = '#0b1530'; g.fillRect(0, 0, w, h);
  for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) {
    const s = g.createLinearGradient(x * 64, y * 64, x * 64 + 64, y * 64 + 64);
    s.addColorStop(0, '#17306a'); s.addColorStop(1, '#0d1d47');
    g.fillStyle = s; g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60);
    g.fillStyle = 'rgba(190,205,235,.35)';
    for (const k of [20, 42]) g.fillRect(x * 64 + 2, y * 64 + k, 60, 1);
  }
  g.fillStyle = 'rgba(200,205,215,.55)';
  for (let i = 0; i <= 8; i++) { g.fillRect(i * 64 - 1, 0, 2, h); g.fillRect(0, i * 64 - 1, w, 2); }
});

const hazardMap = canvasTexture(256, 32, (g, w, h) => {
  g.fillStyle = '#e7a913'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1a19';
  for (let x = -32; x < w; x += 32) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 16, h); g.lineTo(x + 32, 0); g.lineTo(x + 16, 0); g.fill(); }
}, { repeat: [3, 1] });

export const puffMap = canvasTexture(128, 128, (g) => {
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(0.4, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
});

// ---------- shared materials ----------

const std = (o) => new THREE.MeshStandardMaterial(o);
export const mat = {
  panel: std({ map: panelMap, roughness: 0.62, metalness: 0.05 }),
  fabric: std({ map: fabricMap, roughness: 0.92 }),
  white: std({ color: 0xe8e6e1, roughness: 0.6 }),
  grey: std({ color: 0x8b8d90, roughness: 0.55, metalness: 0.5 }),
  dark: std({ color: 0x26282b, roughness: 0.6, metalness: 0.45 }),
  gold: std({ color: 0xd9a03a, roughness: 0.32, metalness: 1 }),
  steel: std({ color: 0xc9ccd1, roughness: 0.28, metalness: 1 }),
  orange: std({ color: 0xe2571e, roughness: 0.6 }),
  blue: std({ color: 0x2b6cb8, roughness: 0.55 }),
  green: std({ color: 0x2f9a5a, roughness: 0.6 }),
  soil: std({ color: 0x4a2c1d, roughness: 1 }),
  cells: std({ map: cellMap, roughness: 0.22, metalness: 0.55, emissive: 0x0a1a44, emissiveIntensity: 0.25 }),
  hazard: std({ map: hazardMap, roughness: 0.6 }),
  glass: new THREE.MeshPhysicalMaterial({ color: 0xdff0f5, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false, clearcoat: 1 }),
  ice: std({ color: 0xdfeef5, roughness: 0.25, metalness: 0.05 }),
  // These three glow. The world turns them up after sunset.
  window: std({ color: 0x1c2229, roughness: 0.15, metalness: 0.3, emissive: 0xffc27a, emissiveIntensity: 0.4 }),
  grow: std({ color: 0xffe9f6, emissive: 0xff7fd0, emissiveIntensity: 0.8 }),
  beacon: std({ color: 0xff5a2a, emissive: 0xff4a1a, emissiveIntensity: 1.5 }),
  leaf: std({ color: 0xffffff, roughness: 0.75 }),
};

// ---------- small building helpers ----------

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (r1, r2, h, n = 24, open = false) => new THREE.CylinderGeometry(r1, r2, h, n, 1, open);
const sph = (r, a = 24, b = 16, ...rest) => new THREE.SphereGeometry(r, a, b, ...rest);

function put(parent, geo, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}

/** A straight strut between two points. */
function strut(parent, a, b, r, material, n = 8) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const m = put(parent, cyl(r, r, A.distanceTo(B), n), material);
  m.position.copy(A).add(B).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize());
  return m;
}

function pipe(parent, points, r, material) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.12);
  return put(parent, new THREE.TubeGeometry(curve, 40, r, 10), material);
}

/** Round porthole with a steel rim, facing outward at angle a. */
function porthole(parent, a, radius, y, r = 0.36, tilt = 0) {
  const g = new THREE.Group();
  g.position.set(sin(a) * radius, y, cos(a) * radius);
  g.rotation.set(0, a, 0);
  const inner = new THREE.Group(); inner.rotation.x = -tilt; g.add(inner);
  put(inner, new THREE.TorusGeometry(r, 0.07, 10, 24), mat.grey);
  put(inner, new THREE.CircleGeometry(r, 24), mat.window, 0, 0, 0.02);
  parent.add(g);
}

/** Pressure door with a porch light and two steps, facing +z. */
function door(parent, z, stripe = mat.orange) {
  const g = new THREE.Group(); g.position.z = z;
  put(g, box(1.7, 2.3, 0.9), mat.white, 0, 1.25, 0);
  put(g, box(1.15, 1.8, 0.08), mat.grey, 0, 1.15, 0.47);
  put(g, new THREE.CircleGeometry(0.24, 20), mat.window, 0, 1.55, 0.52);
  put(g, box(1.74, 0.16, 0.94), stripe, 0, 2.2, 0);
  put(g, box(0.5, 0.09, 0.12), mat.window, 0, 2.0, 0.5);
  put(g, box(1.5, 0.16, 0.5), mat.dark, 0, 0.1, 0.7);
  parent.add(g);
  return g;
}

function feet(parent, r, n = 6) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + PI / n;
    strut(parent, [sin(a) * r * 0.9, 0.75, cos(a) * r * 0.9], [sin(a) * r * 1.12, 0.05, cos(a) * r * 1.12], 0.07, mat.grey);
    put(parent, cyl(0.24, 0.3, 0.1, 12), mat.dark, sin(a) * r * 1.12, 0.05, cos(a) * r * 1.12);
  }
}

// ---------- the seven modules ----------
// Each faces +z with its door. `tick(t, env)` runs its moving parts.

function solar() {
  const g = new THREE.Group();
  const wings = [];
  for (const x of [-1.95, 1.95]) {
    put(g, cyl(0.42, 0.55, 0.24, 20), mat.dark, x, 0.12, 0);
    put(g, cyl(0.1, 0.13, 2.0, 12), mat.steel, x, 1.1, 0);
    const head = new THREE.Group(); head.position.set(x, 2.1, 0); g.add(head);
    const wing = new THREE.Group(); head.add(wing);
    put(wing, box(0.18, 0.18, 4.7), mat.grey, 0, -0.1, 0);
    for (const z of [-1.62, 0, 1.62]) {
      put(wing, box(3.5, 0.07, 1.52), mat.steel, 0, 0, z);
      put(wing, new THREE.PlaneGeometry(3.38, 1.42), mat.cells, 0, 0.045, z, -PI / 2);
    }
    wings.push(wing);
  }
  put(g, box(0.9, 0.7, 0.6), mat.white, 0, 0.35, 1.7);
  put(g, box(0.5, 0.06, 0.02), mat.window, 0, 0.52, 2.01);
  pipe(g, [[-1.95, 0.1, 0.3], [-0.9, 0.08, 1.3], [0, 0.12, 1.6]], 0.05, mat.dark);
  pipe(g, [[1.95, 0.1, 0.3], [0.9, 0.08, 1.3], [0, 0.12, 1.6]], 0.05, mat.dark);
  g.userData.tick = (t, env) => {
    // The wings follow the sun, then lie flat for the night.
    const roll = env.day > 0.05 ? -env.sun.x * 0.75 : 0, pitch = env.day > 0.05 ? Math.max(-0.5, Math.min(0.6, env.sun.z * 0.6 + 0.18)) : 0;
    for (const w of wings) { w.rotation.z += (roll - w.rotation.z) * 0.03; w.rotation.x += (pitch - w.rotation.x) * 0.03; }
  };
  return g;
}

function nuclear() {
  const g = new THREE.Group();
  put(g, cyl(1.5, 1.75, 0.5, 32), mat.grey, 0, 0.25, 0);
  put(g, cyl(1.56, 1.56, 0.2, 40, true), mat.hazard, 0, 0.44, 0);
  put(g, cyl(0.62, 0.8, 1.5, 24), mat.dark, 0, 1.2, 0);
  put(g, cyl(0.5, 0.5, 0.5, 24), mat.gold, 0, 2.15, 0);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; strut(g, [sin(a) * 0.5, 2.3, cos(a) * 0.5], [sin(a) * 0.4, 4.2, cos(a) * 0.4], 0.05, mat.steel); }
  put(g, cyl(0.42, 0.42, 1.3, 20), mat.steel, 0, 3.2, 0);
  // The umbrella of radiators that Kilopower uses to shed heat.
  const crown = new THREE.Group(); crown.position.y = 4.35; g.add(crown);
  const n = 16;
  for (let i = 0; i < n; i++) {
    const p = new THREE.Group(); p.rotation.y = i / n * TAU; crown.add(p);
    const s = new THREE.Shape(); s.moveTo(-0.12, 0); s.lineTo(0.12, 0); s.lineTo(0.5, 2.5); s.lineTo(-0.5, 2.5); s.closePath();
    const blade = put(p, new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false }), mat.white, 0, 0, 0.3); blade.rotation.x = PI / 2 - 0.42;
    strut(p, [0, 0.02, 0.35], [0, 1.0, 2.55], 0.035, mat.steel, 6);
  }
  put(g, sph(0.12, 12, 8), mat.beacon, 0, 5.05, 0);
  put(g, cyl(0.05, 0.05, 0.7, 8), mat.steel, 0, 4.7, 0);
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU, b = (i + 1) / 8 * TAU, r = 3.05;
    put(g, cyl(0.06, 0.06, 0.95, 8), mat.orange, sin(a) * r, 0.48, cos(a) * r);
    strut(g, [sin(a) * r, 0.8, cos(a) * r], [sin(b) * r, 0.8, cos(b) * r], 0.02, mat.dark, 5);
  }
  return g;
}

function isru() {
  const g = new THREE.Group();
  const top = 4.6;
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    strut(g, [x * 1.35 - 0.5, 0, z * 1.35], [x * 0.35 - 0.5, top, z * 0.35], 0.09, mat.orange);
    put(g, cyl(0.24, 0.3, 0.12, 12), mat.dark, x * 1.35 - 0.5, 0.06, z * 1.35);
  }
  for (let k = 0; k < 4; k++) {
    const y = 0.6 + k * 1.05, r = 1.35 - (y / top), r2 = 1.35 - ((y + 1.05) / top);
    const p = [[-r, -r], [r, -r], [r, r], [-r, r]], q = [[-r2, -r2], [r2, -r2], [r2, r2], [-r2, r2]];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      strut(g, [p[i][0] - 0.5, y, p[i][1]], [p[j][0] - 0.5, y, p[j][1]], 0.045, mat.grey, 6);
      if (k < 3) strut(g, [p[i][0] - 0.5, y, p[i][1]], [q[j][0] - 0.5, y + 1.05, q[j][1]], 0.035, mat.grey, 6);
    }
  }
  put(g, box(1.0, 0.35, 1.0), mat.dark, -0.5, top + 0.1, 0);
  const drill = new THREE.Group(); drill.position.x = -0.5; g.add(drill);
  put(drill, cyl(0.1, 0.1, 3.4, 12), mat.steel, 0, 2.6, 0);
  put(drill, cyl(0.34, 0.34, 0.6, 16), mat.white, 0, 3.5, 0);
  for (let i = 0; i < 7; i++) put(drill, new THREE.TorusGeometry(0.17, 0.035, 6, 14, PI * 1.6), mat.grey, 0, 1 + i * 0.2, 0, PI / 2 + 0.2, 0, i);
  put(drill, new THREE.ConeGeometry(0.2, 0.5, 14), mat.gold, 0, 0.7, 0, PI);
  put(g, new THREE.ConeGeometry(0.85, 0.42, 18), mat.soil, -0.5, 0.18, 0);
  for (const [x, z, s] of [[1.9, -0.95, 0.78], [1.9, 0.85, 0.78]]) {
    put(g, sph(s, 28, 18), mat.ice, x, 1.35, z);
    put(g, cyl(0.6, 0.72, 0.6, 18), mat.grey, x, 0.4, z);
    put(g, new THREE.TorusGeometry(s + 0.02, 0.04, 8, 32), mat.steel, x, 1.35, z, PI / 2);
  }
  pipe(g, [[-0.2, 0.7, 0.5], [0.5, 0.5, 0.9], [1.3, 0.8, 0.9]], 0.08, mat.steel);
  pipe(g, [[1.9, 2.1, 0.85], [1.9, 2.5, 0], [1.9, 2.1, -0.95]], 0.06, mat.steel);
  const chunk = new THREE.IcosahedronGeometry(0.2, 0);
  for (let i = 0; i < 14; i++) { const a = random() * TAU, r = random() * 0.7; const m = put(g, chunk, mat.ice, -1.1 + sin(a) * r, 0.12 + (0.7 - r) * 0.4, 2.1 + cos(a) * r * 0.7, random() * 3, random() * 3); m.scale.setScalar(0.6 + random()); }
  g.userData.tick = (t, env) => { if (env.running) { drill.rotation.y = t * 5; drill.position.y = sin(t * 0.7) * 0.28; } };
  return g;
}

const leafColors = [0x4f9a3d, 0x6cb648, 0x3c7f3a, 0x8cc456, 0x5aa845].map((c) => new THREE.Color(c));
function hydro() {
  const g = new THREE.Group();
  const R = 3.0, base = 0.75;
  put(g, cyl(R + 0.12, R + 0.2, base, 40), mat.panel, 0, base / 2, 0);
  put(g, cyl(R + 0.24, R + 0.24, 0.14, 40), mat.green, 0, base + 0.02, 0);
  put(g, new THREE.CircleGeometry(R, 40), mat.white, 0, base + 0.03, 0, -PI / 2);
  // Geodesic frame: the upper half of a subdivided icosahedron.
  const ico = new THREE.IcosahedronGeometry(R, 2);
  const p = ico.attributes.position;
  const frame = [], panes = [], seen = new Set();
  const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < p.count; i += 3) {
    for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(p, i + k);
    if (v.some((q) => q.y < -0.02)) continue;
    for (const q of v) panes.push(q.x, q.y, q.z);
    for (let k = 0; k < 3; k++) {
      const a = v[k], b = v[(k + 1) % 3];
      const key = [a, b].map((q) => q.toArray().map((n) => n.toFixed(2)).join()).sort().join('|');
      if (!seen.has(key)) { seen.add(key); frame.push([a.clone(), b.clone()]); }
    }
  }
  const pane = new THREE.BufferGeometry();
  pane.setAttribute('position', new THREE.Float32BufferAttribute(panes, 3)); pane.computeVertexNormals();
  const dome = put(g, pane, mat.glass, 0, base, 0); dome.castShadow = false; dome.renderOrder = 2;
  const ribs = new THREE.InstancedMesh(cyl(0.035, 0.035, 1, 6), mat.white, frame.length);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  frame.forEach(([a, b], i) => {
    const d = b.clone().sub(a), len = d.length();
    Q.setFromUnitVectors(up, d.normalize());
    M.compose(a.add(b).multiplyScalar(0.5).setY(a.y + base), Q, new THREE.Vector3(1, len, 1));
    ribs.setMatrixAt(i, M);
  });
  ribs.castShadow = true; g.add(ribs);
  // Rows of crops under grow lights.
  const spots = [];
  for (const x of [-1.6, -0.55, 0.55, 1.6]) {
    const len = 2 * Math.sqrt(R * R - x * x) - 1.2;
    put(g, box(0.72, 0.28, len), mat.white, x, base + 0.42, 0);
    put(g, box(0.6, 0.06, len - 0.1), mat.soil, x, base + 0.57, 0);
    const bar = put(g, box(0.1, 0.06, len * 0.8), mat.grow, x, base + 1.75, 0); bar.castShadow = false;
    for (let z = -len / 2 + 0.2; z < len / 2 - 0.1; z += 0.3) for (const o of [-0.17, 0.17]) spots.push([x + o, z]);
  }
  const plants = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.17, 1), mat.leaf, spots.length * 2);
  spots.forEach(([x, z], i) => {
    const h = 0.7 + random() * 0.7;
    for (let k = 0; k < 2; k++) {
      M.compose(new THREE.Vector3(x + (random() - 0.5) * 0.08, base + 0.66 + k * 0.17 * h, z), Q.setFromAxisAngle(up, random() * 6), new THREE.Vector3(h * (k ? 0.75 : 1.05), h * 0.95, h * (k ? 0.75 : 1.05)));
      plants.setMatrixAt(i * 2 + k, M); plants.setColorAt(i * 2 + k, leafColors[Math.floor(random() * 5)]);
    }
  });
  plants.castShadow = true; g.add(plants);
  door(g, R + 0.15, mat.green);
  return g;
}

function eclss() {
  const g = new THREE.Group();
  put(g, box(5.4, 0.3, 4.2), mat.dark, 0, 0.3, 0);
  feet(g, 2.6, 6);
  put(g, box(2.5, 2.3, 3.2), mat.panel, -1.25, 1.6, 0);
  put(g, box(2.54, 0.2, 3.24), mat.blue, -1.25, 2.45, 0);
  for (const [z, m] of [[-1.05, mat.white], [0.05, mat.steel], [1.15, mat.white]]) {
    put(g, new THREE.CapsuleGeometry(0.48, 1.35, 8, 24), m, 1.35, 1.62, z);
    put(g, new THREE.TorusGeometry(0.49, 0.035, 8, 28), mat.blue, 1.35, 1.95, z, PI / 2);
    put(g, new THREE.TorusGeometry(0.49, 0.035, 8, 28), mat.blue, 1.35, 1.2, z, PI / 2);
    pipe(g, [[1.35, 2.7, z], [1.35, 3.02, z], [0.5, 3.02, z], [-0.4, 2.98, z], [-0.4, 2.7, z]], 0.07, mat.steel);
  }
  const fans = [];
  for (const z of [-0.75, 0.75]) {
    put(g, cyl(0.6, 0.6, 0.3, 28, true), mat.grey, -1.5, 2.9, z);
    const f = new THREE.Group(); f.position.set(-1.5, 2.92, z); g.add(f);
    for (let i = 0; i < 5; i++) { const b = put(f, box(0.52, 0.02, 0.17), mat.dark, 0, 0, 0, 0.35); b.position.set(cos(i / 5 * TAU) * 0.29, 0, sin(i / 5 * TAU) * 0.29); b.rotation.y = -i / 5 * TAU; }
    put(f, cyl(0.1, 0.1, 0.1, 12), mat.steel);
    fans.push(f);
  }
  for (let i = 0; i < 6; i++) put(g, box(0.05, 1.5, 2.6), mat.white, -2.75 - i * 0.1, 1.6, 0);
  const d = door(g, 1.95, mat.blue); d.position.x = -1.25;
  put(g, box(0.9, 0.45, 0.05), mat.window, -0.2, 2.0, 1.62);
  g.userData.tick = (t, env) => { for (const f of fans) f.rotation.y += env.running ? 0.22 : 0.01; };
  return g;
}

function quarters() {
  const g = new THREE.Group();
  // An inflatable home: fabric bulging between straps.
  const pts = [];
  const H = 4.3;
  for (let i = 0; i <= 80; i++) {
    const t = i / 80, y = 0.6 + t * H;
    const shell = Math.pow(1 - Math.pow(Math.abs(t * 2 - 0.86) / 1.16, 3.4), 0.42);
    const bulge = 0.1 * Math.abs(sin(t * PI * 6));
    pts.push(new THREE.Vector2(Math.max(0.02, 2.72 * shell + bulge * shell), y));
  }
  put(g, new THREE.LatheGeometry(pts, 48), mat.fabric);
  put(g, cyl(2.55, 2.75, 0.5, 40), mat.grey, 0, 0.55, 0);
  feet(g, 2.7, 8);
  put(g, cyl(0.85, 1.15, 0.36, 28), mat.white, 0, 4.86, 0);
  put(g, sph(0.72, 24, 12, 0, TAU, 0, PI / 2), mat.window, 0, 5.0, 0);
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.35; if (Math.abs(((a + PI) % TAU) - PI) > 0.5) porthole(g, a, 2.76, 1.75); porthole(g, a + 0.2, 2.66, 3.25, 0.32, 0.12); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; const s = put(g, box(0.1, 0.05, 0.1), mat.orange, sin(a) * 1.05, 4.72, cos(a) * 1.05); s.castShadow = false; }
  door(g, 2.75, mat.orange);
  // Something human by the door: a planter and two folding chairs.
  put(g, box(0.9, 0.34, 0.34), mat.dark, 1.75, 0.17, 3.3);
  for (let i = 0; i < 5; i++) { const s = put(g, sph(0.13, 8, 6), mat.green, 1.42 + i * 0.16, 0.42 + (i % 2) * 0.06, 3.3); s.castShadow = false; }
  return g;
}

function commons() {
  const g = new THREE.Group();
  put(g, cyl(2.95, 3.05, 1.35, 48), mat.panel, 0, 0.95, 0);
  put(g, cyl(2.9, 2.9, 0.95, 48), mat.window, 0, 2.05, 0);
  for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; put(g, box(0.13, 1.0, 0.12), mat.white, sin(a) * 2.93, 2.05, cos(a) * 2.93, 0, a); }
  put(g, cyl(3.12, 3.12, 0.24, 48), mat.white, 0, 2.62, 0);
  put(g, cyl(3.14, 3.14, 0.1, 48), mat.blue, 0, 2.52, 0);
  const roof = put(g, sph(3.05, 48, 16, 0, TAU, 0, PI / 2), mat.panel, 0, 2.7, 0); roof.scale.y = 0.36;
  put(g, sph(0.95, 28, 12, 0, TAU, 0, PI / 2), mat.window, 0, 3.55, 0).scale.y = 0.5;
  put(g, new THREE.TorusGeometry(0.95, 0.08, 10, 32), mat.grey, 0, 3.6, 0, PI / 2);
  feet(g, 2.95, 8);
  door(g, 2.95, mat.blue);
  // Clinic marking: a six-pointed star of life shape.
  for (let i = 0; i < 3; i++) put(g, box(0.16, 0.72, 0.03), mat.blue, 1.62, 0.98, 2.62, 0, 0.56, i / 3 * PI);
  const mast = new THREE.Group(); mast.position.set(-1.6, 3.2, -1.2); g.add(mast);
  put(mast, cyl(0.05, 0.07, 2.4, 10), mat.steel, 0, 1.0, 0);
  const dish = new THREE.Group(); dish.position.y = 2.25; dish.rotation.x = -0.7; mast.add(dish);
  put(dish, sph(0.8, 28, 10, 0, TAU, 0, 0.95), mat.white, 0, -0.72, 0, 0).material.side = THREE.DoubleSide;
  strut(dish, [0, -0.6, 0], [0, 0.35, 0], 0.025, mat.dark, 6);
  g.userData.tick = (t) => { mast.rotation.y = sin(t * 0.12) * 1.2; };
  return g;
}

const makers = { solar, nuclear, isru, hydro, eclss, quarters, commons };
export function makeModule(id) {
  const g = makers[id]();
  g.userData.id = id;
  return g;
}

/** A see-through copy, shown before you build. */
export function makeGhost(id) {
  const g = makers[id]();
  const m = new THREE.MeshBasicMaterial({ color: 0x9fd0ff, transparent: true, opacity: 0.32, depthWrite: false });
  g.traverse((o) => { if (o.isMesh) { o.material = m; o.castShadow = o.receiveShadow = false; } });
  return g;
}

// ---------- everything else in the colony ----------

export function makeSite(surface) {
  const g = new THREE.Group();
  if (surface) {
    put(g, box(6.6, 0.12, 5.6), std({ color: 0x9a6a50, roughness: 1 }), 0, 0.02, 0).castShadow = false;
    for (const [x, z] of [[-3.1, -2.6], [3.1, -2.6], [3.1, 2.6], [-3.1, 2.6]]) {
      put(g, cyl(0.07, 0.07, 0.8, 8), mat.orange, x, 0.4, z); put(g, sph(0.1, 10, 8), mat.beacon, x, 0.84, z);
    }
  } else {
    put(g, cyl(3.1, 3.25, 0.16, 48), std({ color: 0x9a6a50, roughness: 1 }), 0, 0.04, 0).castShadow = false;
    put(g, new THREE.TorusGeometry(2.9, 0.07, 8, 56), mat.grey, 0, 0.16, 0, PI / 2);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; put(g, cyl(0.12, 0.16, 0.34, 10), mat.dark, sin(a) * 2.9, 0.2, cos(a) * 2.9); }
  }
  return g;
}

export function makeScaffold() {
  const g = new THREE.Group(), r = 3.5, h = 4.4;
  const c = [[-r, -r], [r, -r], [r, r], [-r, r]];
  for (let i = 0; i < 4; i++) {
    const [x, z] = c[i], [x2, z2] = c[(i + 1) % 4];
    strut(g, [x, 0, z], [x, h, z], 0.07, mat.steel);
    for (const y of [1.6, h]) strut(g, [x, y, z], [x2, y, z2], 0.05, mat.orange, 6);
    strut(g, [x, 0.2, z], [x2, 1.6, z2], 0.035, mat.grey, 6);
    put(g, sph(0.12, 10, 8), mat.beacon, x, h + 0.1, z);
  }
  return g;
}

/** Pressurized tunnel of length L along x, with ribs and small windows. */
export function makeTunnel(L, r = 0.95) {
  const g = new THREE.Group();
  const y = 1.25;
  const tube = put(g, cyl(r, r, L, 28), mat.fabric, 0, y, 0, 0, 0, PI / 2); tube.rotation.y = 0;
  const n = Math.max(2, Math.round(L / 1.25));
  for (let i = 0; i <= n; i++) put(g, new THREE.TorusGeometry(r + 0.02, 0.07, 8, 28), mat.grey, -L / 2 + (i / n) * L, y, 0, 0, PI / 2);
  for (let i = 0; i < n; i++) if (L > 4) for (const s of [1, -1]) put(g, box(0.5, 0.22, 0.04), mat.window, -L / 2 + ((i + 0.5) / n) * L, y + 0.32, s * (r - 0.05), s * -0.35);
  for (let i = 0; i <= n; i += 2) for (const s of [1, -1]) strut(g, [-L / 2 + (i / n) * L, 0.6, s * 0.5], [-L / 2 + (i / n) * L, 0, s * 1.0], 0.06, mat.dark, 6);
  return g;
}

export function makeLander() {
  const g = new THREE.Group();
  put(g, cyl(1.9, 2.1, 1.6, 8), mat.gold, 0, 2.6, 0);
  put(g, cyl(1.5, 1.85, 2.2, 28), mat.panel, 0, 4.5, 0);
  put(g, sph(1.5, 28, 12, 0, TAU, 0, PI / 2), mat.white, 0, 5.6, 0).scale.y = 0.62;
  put(g, cyl(1.53, 1.53, 0.18, 28), mat.orange, 0, 5.35, 0);
  for (const a of [0, 1.1, -1.1]) porthole(g, a, 1.68, 4.55, 0.32, 0.12);
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * TAU + PI / 4, s = sin(a), c = cos(a);
    strut(g, [s * 1.9, 3.1, c * 1.9], [s * 3.7, 0.2, c * 3.7], 0.13, mat.steel);
    strut(g, [s * 1.7, 1.9, c * 1.7], [s * 3.4, 0.5, c * 3.4], 0.08, mat.grey);
    put(g, cyl(0.55, 0.65, 0.16, 20), mat.dark, s * 3.75, 0.1, c * 3.75);
  }
  for (const [x, z] of [[-0.75, 0], [0.75, 0], [0, 0.75], [0, -0.75]]) put(g, cyl(0.22, 0.5, 0.9, 20, true), mat.dark, x, 1.45, z);
  // Ladder down to the surface.
  for (const x of [-0.3, 0.3]) strut(g, [x, 3.6, 1.95], [x, 0.1, 3.0], 0.05, mat.steel, 6);
  for (let i = 0; i < 9; i++) { const t = i / 8; strut(g, [-0.3, 3.4 - t * 3.1, 2.0 + t * 0.93], [0.3, 3.4 - t * 3.1, 2.0 + t * 0.93], 0.035, mat.steel, 6); }
  const flame = new THREE.Mesh(new THREE.ConeGeometry(1.1, 9, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xffc98a, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  flame.position.y = -3.6; flame.rotation.x = PI; flame.visible = false; g.add(flame);
  g.userData.flame = flame;
  return g;
}

export function makeRover() {
  const g = new THREE.Group();
  put(g, box(3.6, 0.35, 1.9), mat.dark, 0, 0.95, 0);
  const cab = put(g, new THREE.CapsuleGeometry(0.95, 1.7, 10, 24), mat.white, 0.1, 1.85, 0, 0, 0, PI / 2); cab.scale.z = 1.02;
  put(g, sph(0.8, 24, 14, 0, PI, 0.5, 1.5), mat.window, 1.25, 1.95, 0, 0, PI / 2);
  put(g, box(1.5, 0.5, 1.7), mat.orange, -1.35, 1.4, 0);
  put(g, new THREE.PlaneGeometry(1.7, 1.5), mat.cells, -0.2, 2.86, 0, -PI / 2);
  put(g, cyl(0.03, 0.03, 1.3, 6), mat.steel, -1.5, 2.4, 0.5);
  const wheels = [];
  const wheel = cyl(0.52, 0.52, 0.42, 22);
  for (const x of [-1.45, 0, 1.45]) for (const z of [-1.15, 1.15]) {
    const w = new THREE.Group(); w.position.set(x, 0.52, z); g.add(w);
    put(w, wheel, mat.grey, 0, 0, 0, PI / 2);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; put(w, box(0.12, 0.05, 0.46), mat.dark, cos(a) * 0.52, sin(a) * 0.52, 0, 0, 0, a + PI / 2); }
    wheels.push(w);
  }
  for (const z of [-0.55, 0.55]) put(g, sph(0.13, 12, 8), mat.window, 1.85, 1.2, z);
  g.userData.wheels = wheels;
  return g;
}

// ---------- people ----------

const suit = std({ color: 0xf0eee8, roughness: 0.78 });
const suitJoint = std({ color: 0xb9b5ac, roughness: 0.85 });
const visorGlass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.03, transparent: true, opacity: 0.16, clearcoat: 1, depthWrite: false });
const boot = std({ color: 0x3a3c40, roughness: 0.8 });

/** An astronaut. The stripe color tells people apart, as on real spacewalk suits. */
export function makePerson({ skin = '#dca67a', stripe = '#d8342a', hair = 'short', hairColor = '#1c1410', kid = false }) {
  const g = new THREE.Group();
  const s = std({ color: stripe, roughness: 0.6 }), sk = std({ color: skin, roughness: 0.65 }), hr = std({ color: hairColor, roughness: 0.9 });
  const body = new THREE.Group(); g.add(body);
  const limb = (parent, x, y, len, r) => {
    const j = new THREE.Group(); j.position.set(x, y, 0); parent.add(j);
    put(j, new THREE.CapsuleGeometry(r, len, 6, 14), suit, 0, -len / 2, 0);
    return j;
  };
  const legs = [-0.15, 0.15].map((x) => {
    const j = limb(body, x, 0.86, 0.56, 0.125);
    put(j, cyl(0.142, 0.142, 0.09, 16), s, 0, -0.28, 0);
    put(j, box(0.24, 0.17, 0.4), boot, 0, -0.74, 0.06);
    return j;
  });
  const torso = put(body, new THREE.CapsuleGeometry(0.27, 0.36, 8, 20), suit, 0, 1.14, 0); torso.scale.z = 0.82;
  put(body, box(0.3, 0.2, 0.1), suitJoint, 0, 1.12, 0.22);
  put(body, box(0.06, 0.05, 0.03), s, -0.08, 1.16, 0.28); put(body, box(0.06, 0.05, 0.03), mat.blue, 0.03, 1.16, 0.28);
  put(body, box(0.5, 0.66, 0.24), suit, 0, 1.2, -0.3);
  put(body, box(0.52, 0.09, 0.25), s, 0, 1.36, -0.3);
  put(body, cyl(0.21, 0.23, 0.09, 24), mat.grey, 0, 1.5, 0);
  const arms = [-0.35, 0.35].map((x) => {
    const j = limb(body, x, 1.36, 0.46, 0.1);
    j.rotation.z = x > 0 ? 0.16 : -0.16;
    put(j, cyl(0.116, 0.116, 0.08, 16), s, 0, -0.14, 0);
    put(j, sph(0.11, 12, 10), boot, 0, -0.6, 0);
    return j;
  });
  const head = new THREE.Group(); head.position.y = 1.72; body.add(head);
  put(head, sph(0.155, 22, 18), sk).scale.set(0.94, 1.08, 0.98);
  for (const x of [-0.055, 0.055]) { const e = put(head, sph(0.017, 8, 8), mat.dark, x, 0.02, 0.143); e.castShadow = false; }
  put(head, sph(0.022, 8, 8), sk, 0, -0.018, 0.155);
  const smile = put(head, new THREE.TorusGeometry(0.045, 0.007, 6, 14, PI * 0.7), mat.dark, 0, -0.045, 0.142, 0, 0, PI + PI * 0.15); smile.castShadow = false;
  if (hair === 'curly') {
    for (let i = 0; i < 26; i++) { const a = random() * TAU, u = 0.15 + random() * 0.85; const r = Math.sqrt(1 - u * u); const z = cos(a) * r; if (z > 0.55 && u < 0.6) continue; put(head, sph(0.05, 8, 6), hr, sin(a) * r * 0.15, u * 0.15 + 0.015, z * 0.15 - 0.01); }
  } else {
    put(head, sph(0.168, 22, 14, 0, TAU, 0, PI * 0.46), hr, 0, 0.018, -0.014, -0.22).scale.set(0.98, 1.05, 1);
    if (hair === 'long') { put(head, sph(0.15, 18, 14), hr, 0, -0.03, -0.055).scale.set(1.02, 1.1, 0.75); put(head, sph(0.07, 12, 10), hr, 0, 0.02, -0.18); }
  }
  // Clear helmet with a white shell behind it.
  const glass = put(head, sph(0.27, 30, 22), visorGlass); glass.castShadow = false; glass.renderOrder = 3;
  const shell = put(head, sph(0.285, 30, 18, 0, PI, 0, PI), suit, 0, 0, -0.02, 0, PI); shell.material.side = THREE.DoubleSide;
  put(head, new THREE.TorusGeometry(0.283, 0.02, 8, 40), s, 0, 0, -0.02);
  for (const x of [-0.27, 0.27]) put(head, box(0.05, 0.08, 0.1), mat.window, x, 0.1, 0.02);
  g.scale.setScalar(kid ? 0.68 : 1);

  /** speed 0 stands and breathes, 1 walks; wave raises a hand. */
  g.userData.pose = (t, speed, wave = 0) => {
    const a = sin(t * 7.5) * 0.62 * speed;
    legs[0].rotation.x = a; legs[1].rotation.x = -a;
    arms[0].rotation.x = -a * 0.8; arms[1].rotation.x = a * 0.8 * (1 - wave);
    arms[1].rotation.z = 0.16 + wave * (2.5 + sin(t * 6) * 0.22);
    body.position.y = speed ? Math.abs(cos(t * 7.5)) * 0.05 * speed : sin(t * 1.6) * 0.006;
    body.rotation.x = 0.08 * speed;
  };
  g.userData.pose(0, 0);
  return g;
}
