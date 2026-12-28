// The 3D view of the colony. It reads the mission and draws it; it never changes it.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mat, puffMap, makeModule, makeGhost, makeSite, makeScaffold, makeTunnel, makeLander, makeRover, makePerson } from './models.js';

const { PI, sin, cos, max, min, abs, hypot, floor, random, exp } = Math;
const clamp = (v, a = 0, b = 1) => max(a, min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export const DAY_END = 0.68; // The sun sets at this point of the sol.
const PEOPLE_SCALE = 1.55;

// ---------- where things stand ----------
export const SLOTS = [
  ...[-19.5, -6.5, 6.5, 19.5].map((x) => ({ x, z: -17.5, face: 0, door: [x, -13.2], lane: -11 })),
  ...[-15, -5, 5, 15].map((x) => ({ x, z: -5.4, face: PI, door: [x, -9.6], lane: -11 })),
  ...[-15, -5, 5, 15].map((x) => ({ x, z: 6.4, face: 0, door: [x, 10.6], lane: 12.2 })),
];
const LANDER = [-27, 4.5];
const LINEUP = [-13, 19];

// ---------- noise ----------
const hash = (x, y) => { const s = sin(x * 127.1 + y * 311.7) * 43758.5453; return s - floor(s); };
function noise(x, y) {
  const xi = floor(x), yi = floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return lerp(lerp(hash(xi, yi), hash(xi + 1, yi), u), lerp(hash(xi, yi + 1), hash(xi + 1, yi + 1), u), v);
}
function fbm(x, y, o = 4) { let a = 0.5, s = 0; for (let i = 0; i < o; i++) { s += a * noise(x, y); x = x * 2.03 + 17; y = y * 2.03 + 9; a *= 0.5; } return s; }
function cracks(x, y) { // distance to the edge between frost polygons
  const xi = floor(x), yi = floor(y); let d1 = 9, d2 = 9;
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) {
    const d = hypot(xi + i + hash(xi + i, yi + j) - x, yi + j + hash(yi + j, xi + i) - y);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  return d2 - d1;
}
const terrace = (h, step) => { const k = h / step, i = floor(k); return (i + smooth(0.55, 1, k - i)) * step; };

// ---------- the three landing sites ----------
const SITE_LOOK = {
  jezero: {
    ground: ['#a9643f', '#8a4a31', '#c08a62'], rock: ['#6e4534', '#8a5a42', '#b08a6a'], horizon: '#d9ab7f', zenith: '#8d6a55',
    height(x, z, r) {
      let h = 0;
      const front = z + 26 * noise(x * 0.013 + 4, 2) - 10;
      const cap = smooth(-86, -128, front) * (24 + 9 * fbm(x * 0.02, z * 0.02));
      const cut = smooth(0.3, 0.46, noise(x * 0.0105 + 8.6, z * 0.004 + 1));
      h += terrace(cap * cut, 4.6) + cap * cut * 0.12;
      h += smooth(230, 360, r) * (34 + 34 * fbm(x * 0.008, z * 0.008));
      return h;
    },
    tint(c, h, slope, x, z, look) { if (h > 4) { c.lerp(look[2], 0.35 + 0.35 * sin(h * 1.7)); if (slope > 0.75) c.multiplyScalar(0.78); } },
  },
  arcadia: {
    ground: ['#b98662', '#9c6a4e', '#e6ded6'], rock: ['#7c5a48', '#a98570', '#d8d3cc'], horizon: '#dcbd9c', zenith: '#93796a',
    height(x, z, r) {
      const hills = smooth(110, 210, r) * 20 * smooth(0.5, 0.8, noise(x * 0.012 + 3, z * 0.012 + 7));
      return hills - smooth(26, 60, r) * smooth(0.09, 0, cracks(x * 0.075, z * 0.075)) * 0.55 + smooth(260, 380, r) * 20 * fbm(x * 0.01, z * 0.01);
    },
    tint(c, h, slope, x, z, look, r) {
      const frost = smooth(0.52, 0.72, fbm(x * 0.03 + 5, z * 0.03, 3)) * smooth(20, 44, r);
      const edge = smooth(0.14, 0, cracks(x * 0.075, z * 0.075)) * smooth(22, 40, r);
      c.lerp(look[2], clamp(frost * 0.62 + edge * 0.7, 0, 0.85));
    },
  },
  gale: {
    ground: ['#b56d43', '#955336', '#cf9668'], rock: ['#4e4440', '#74523f', '#a27557'], horizon: '#dfb283', zenith: '#96705a',
    height(x, z, r) {
      // Mount Sharp, with its layers and gullies.
      const d = hypot((x + 95) * 0.8, z + 330), a = Math.atan2(z + 330, x + 95);
      let m = 128 * Math.pow(max(0, 1 - d / 270), 1.18);
      m -= m * 0.2 * noise(a * 16, d * 0.012);
      let h = lerp(m, terrace(m, 7), 0.62);
      const band = smooth(-62, -78, z) * smooth(-128, -100, z);
      h += band * 3.4 * Math.pow(abs(sin(x * 0.085 + 2.2 * noise(x * 0.03, z * 0.05) + z * 0.05)), 1.4);
      return h + smooth(250, 380, r) * smooth(-60, 120, x) * (46 + 24 * fbm(x * 0.01, z * 0.01));
    },
    tint(c, h, slope, x, z, look) {
      const band = smooth(-58, -76, z) * smooth(-130, -104, z);
      c.lerp(new THREE.Color('#3b302d'), band * 0.82);
      if (h > 6 && band < 0.5) c.lerp(look[2], 0.3 + 0.3 * sin(h * 0.9));
    },
  },
};
const RADIUS = 440;
function groundHeight(look, x, z) {
  const r = hypot(x, z * 1.05);
  const open = smooth(38, 84, r);
  if (!open) return 0;
  return open * ((fbm(x * 0.014 + 3, z * 0.014 + 8) - 0.45) * 9 + (fbm(x * 0.06, z * 0.06, 3) - 0.45) * 1.5) + smooth(38, 70, r) * look.height(x, z, r);
}

// A tileable gravel texture and its bump, made once.
function gravel() {
  const N = 512, H = new Float32Array(N * N);
  const tile = (x, y, p) => {
    const xi = floor(x), yi = floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const k = (i, j) => hash((i + p) % p + p * 3.1, (j + p) % p + p * 1.7);
    return lerp(lerp(k(xi, yi), k(xi + 1, yi), u), lerp(k(xi, yi + 1), k(xi + 1, yi + 1), u), v);
  };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let s = 0, a = 0.5;
    for (const p of [8, 16, 32, 64, 128]) { s += a * tile(x / N * p, y / N * p, p); a *= 0.58; }
    H[y * N + x] = s * 0.55;
  }
  for (let i = 0; i < 1500; i++) {
    const cx = random() * N, cy = random() * N, r = 1.5 + Math.pow(random(), 4) * 9, top = 0.05 + r * 0.03;
    for (let y = -Math.ceil(r); y <= r; y++) for (let x = -Math.ceil(r); x <= r; x++) {
      const d = hypot(x, y) / r; if (d >= 1) continue;
      const k = ((floor(cy) + y + N) % N) * N + (floor(cx) + x + N) % N; H[k] += Math.sqrt(1 - d * d) * top;
    }
  }
  const make = (paint, srgb) => {
    const c = document.createElement('canvas'); c.width = c.height = N;
    const g = c.getContext('2d'), im = g.createImageData(N, N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4, p = paint(x, y); im.data[i] = p[0]; im.data[i + 1] = p[1]; im.data[i + 2] = p[2]; im.data[i + 3] = 255; }
    g.putImageData(im, 0, 0);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const at = (x, y) => H[((y + N) % N) * N + (x + N) % N];
  return {
    map: make((x, y) => { const v = 178 + at(x, y) * 92; return [v, v - 2, v - 5]; }, true),
    normal: make((x, y) => { const dx = (at(x - 1, y) - at(x + 1, y)) * 3.4, dy = (at(x, y + 1) - at(x, y - 1)) * 3.4, l = hypot(dx, dy, 1); return [(dx / l * 0.5 + 0.5) * 255, (dy / l * 0.5 + 0.5) * 255, (1 / l * 0.5 + 0.5) * 255]; }),
  };
}

const SKY_VERT = 'varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position,1.); gl_Position = p.xyww; }';
const SKY_FRAG = `
varying vec3 vDir; uniform vec3 sun, horizon, zenith; uniform float day, dusk, dust, aurora, time;
float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x), mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x), f.y); }
void main(){
  vec3 d = normalize(vDir); float h = max(d.y, 0.);
  float s = max(dot(d, normalize(sun)), 0.);
  vec3 col = mix(zenith, horizon, pow(1.-h, 3.2)) * (.06 + .94*day);
  // On Mars the glow around a low sun is blue: fine dust scatters blue light forward.
  vec3 blue = vec3(.36,.58,.92);
  col = mix(col, blue*(.55+.5*pow(s,6.)), dusk * pow(s, 3.2) * .88 * (1.-dust*.7));
  col += blue * pow(s, 60.) * dusk * 1.1 * (1.-dust*.8);
  col += vec3(1.,.93,.82) * (pow(s, 1600.)*22. + pow(s, 180.)*.5*day) * (1.-dust*.92) * smoothstep(-.03,.02,sun.y);
  col += vec3(.012,.016,.034) * (1.-day) * (1.2 - h*.6);
  col = mix(col, vec3(.44,.23,.11) * (.05 + .95*day), dust * (.62 + .3*(1.-h)));
  if (aurora > .01) {
    float a = atan(d.x, -d.z), w = n2(vec2(a*3. + time*.05, time*.08))*.22;
    float curtain = smoothstep(.12+w,.2+w,d.y) * smoothstep(.75,.25,d.y) * (.35 + .65*n2(vec2(a*26., time*.35)));
    col += vec3(.12,.85,.42) * curtain * aurora * (1.-day*.94) * .55;
  }
  gl_FragColor = vec4(col, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// ---------- the world ----------
export function createWorld(canvas, { quality = 'auto', calm = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  const small = matchMedia('(max-width: 800px), (pointer: coarse)').matches;
  let level = quality === 'high' ? 3 : quality === 'low' ? 1 : small ? 2 : 3; // 3 bloom, 2 sharp, 1 soft

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xd9ab7f, 0.0032);
  const camera = new THREE.PerspectiveCamera(36, 1, 0.3, 1400);
  const controls = new OrbitControls(camera, canvas);
  Object.assign(controls, { enableDamping: true, dampingFactor: 0.07, minDistance: 20, maxDistance: 150, minPolarAngle: 0.35, maxPolarAngle: 1.46, zoomSpeed: 0.7, rotateSpeed: 0.55, panSpeed: 0.7, screenSpacePanning: false });

  // Light
  const sun = new THREE.DirectionalLight(0xffe4c8, 3);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(level >= 3 ? 4096 : 2048);
  Object.assign(sun.shadow.camera, { left: -46, right: 46, top: 40, bottom: -40, near: 20, far: 260 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; sun.shadow.radius = 3;
  scene.add(sun, sun.target);
  const sky = new THREE.HemisphereLight(0xe8c4a0, 0x8a4c32, 0.9); scene.add(sky);
  const night = new THREE.DirectionalLight(0x7f9bd8, 0); night.position.set(-30, 60, 50); scene.add(night);
  const lamps = [[-10, 5, 0.5], [10, 5, 0.5], [0, 4, 13]].map((p) => { const l = new THREE.PointLight(0xffb870, 0, 34, 1.7); l.position.set(...p); scene.add(l); return l; });
  const pink = new THREE.PointLight(0xff86d2, 0, 22, 1.8); scene.add(pink);

  // Sky
  const skyU = { sun: { value: V(0, 1, 0) }, horizon: { value: new THREE.Color() }, zenith: { value: new THREE.Color() }, day: { value: 1 }, dusk: { value: 0 }, dust: { value: 0 }, aurora: { value: 0 }, time: { value: 0 } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), new THREE.ShaderMaterial({ uniforms: skyU, vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false }));
  dome.frustumCulled = false; dome.renderOrder = -10; scene.add(dome);
  const starPos = [], starCol = [];
  for (let i = 0; i < 1900; i++) {
    const a = random() * PI * 2, y = Math.pow(random(), 0.8), r = Math.sqrt(1 - y * y), b = 0.35 + Math.pow(random(), 5) * 2.2;
    starPos.push(cos(a) * r * 850, y * 850 + 8, sin(a) * r * 850); const w = random(); starCol.push(b, b * (0.9 + w * 0.1), b * (0.8 + w * 0.3));
  }
  starPos.push(230, 250, -760); starCol.push(3.4, 4.2, 6); // Earth, the bright blue one
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3)); starGeo.setAttribute('color', new THREE.Float32BufferAttribute(starCol, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ size: 2.1, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  stars.frustumCulled = false; stars.renderOrder = -9; scene.add(stars);

  // Reflections for metal and glass, from a small painted sky.
  {
    const s = new THREE.Scene(), g = new THREE.SphereGeometry(10, 32, 16), c = [], p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 10, x = p.getX(i) / 10; const k = new THREE.Color('#5c2f1e').lerp(new THREE.Color('#e9c39a'), smooth(-0.08, 0.06, y)).lerp(new THREE.Color('#a78371'), smooth(0.15, 1, y)); const hot = Math.pow(max(0, x * 0.5 + y * 0.8), 14) * 9; c.push(k.r + hot, k.g + hot * 0.92, k.b + hot * 0.8); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(s, 0.02).texture; pm.dispose();
  }

  // Ground
  const tex = gravel();
  const G = 230, plane = new THREE.PlaneGeometry(2, 2, G, G); plane.rotateX(-PI / 2);
  const spread = (u) => Math.sign(u) * (abs(u) * 60 + Math.pow(abs(u), 3) * (RADIUS - 60));
  {
    const p = plane.attributes.position, uv = plane.attributes.uv;
    for (let i = 0; i < p.count; i++) { const x = spread(p.getX(i)), z = spread(p.getZ(i)); p.setXYZ(i, x, 0, z); uv.setXY(i, x / 9, z / 9); }
    plane.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.count * 3), 3));
  }
  const ground = new THREE.Mesh(plane, new THREE.MeshStandardMaterial({ map: tex.map, normalMap: tex.normal, normalScale: new THREE.Vector2(1.1, 1.1), vertexColors: true, roughness: 0.97, metalness: 0, envMapIntensity: 0.35 }));
  ground.receiveShadow = true; scene.add(ground);

  // Worn paths and tire tracks, painted on a sheet over the flat ground.
  {
    const c = document.createElement('canvas'); c.width = 1536; c.height = 1280; const g = c.getContext('2d');
    const X = (x) => (x + 42) / 84 * c.width, Z = (z) => (z + 36) / 70 * c.height, k = c.width / 84;
    g.lineCap = g.lineJoin = 'round';
    const line = (pts, w, col) => { g.strokeStyle = col; g.lineWidth = w * k; g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.stroke(); };
    const lanes = [[[-21.5, -11], [21.5, -11], [21.5, 12.2], [-21.5, 12.2], [-21.5, -11]], ...SLOTS.map((s) => [[s.x, s.lane], s.door]), [[-21.5, 6], [-24.5, 7.6]]];
    for (const [w, a] of [[3.6, 0.05], [2.7, 0.07], [1.8, 0.1]]) for (const l of lanes) line(l, w, `rgba(70,34,22,${a})`);
    for (let i = 0; i < 2600; i++) { const l = lanes[floor(random() * 5) % lanes.length], j = floor(random() * (l.length - 1)), t = random(), x = lerp(l[j][0], l[j + 1][0], t) + (random() - 0.5) * 1.8, z = lerp(l[j][1], l[j + 1][1], t) + (random() - 0.5) * 1.8; g.fillStyle = 'rgba(48,24,16,.32)'; g.beginPath(); g.ellipse(X(x), Z(z), 0.17 * k, 0.09 * k, random() * 3, 0, 7); g.fill(); }
    for (const s of SLOTS) { const r = g.createRadialGradient(X(s.x), Z(s.z), 2 * k, X(s.x), Z(s.z), 5 * k); r.addColorStop(0, 'rgba(66,34,24,.34)'); r.addColorStop(1, 'rgba(66,34,24,0)'); g.fillStyle = r; g.fillRect(X(s.x - 5), Z(s.z - 5), 10 * k, 10 * k); }
    const b = g.createRadialGradient(X(LANDER[0]), Z(LANDER[1]), k, X(LANDER[0]), Z(LANDER[1]), 9 * k); b.addColorStop(0, 'rgba(34,18,14,.6)'); b.addColorStop(1, 'rgba(34,18,14,0)'); g.fillStyle = b; g.fillRect(X(LANDER[0] - 9), Z(LANDER[1] - 9), 18 * k, 18 * k);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(84, 70), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.rotation.x = -PI / 2; m.position.set(0, 0.02, -1); m.receiveShadow = true; scene.add(m);
  }

  // Rocks
  const rocks = [];
  for (let v = 0; v < 4; v++) {
    const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = 0.62 + 0.62 * noise(x * 1.5 + v * 9 + 20, y * 1.5 + z * 1.3 + 20) + 0.14 * noise(x * 5 + 40, z * 5 + y * 4 + 40); p.setXYZ(i, x * k, y * k * 0.78, z * k); }
    g.computeVertexNormals();
    const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true, envMapIntensity: 0.3 }), 300);
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); rocks.push(m);
  }

  let siteId = null, look = null;
  function setSite(id) {
    if (id === siteId) return;
    siteId = id; look = SITE_LOOK[id];
    const cols = look.ground.map((h) => new THREE.Color(h)), c = new THREE.Color();
    const p = plane.attributes.position, col = plane.attributes.color;
    for (let i = 0; i < p.count; i++) p.setY(i, groundHeight(look, p.getX(i), p.getZ(i)));
    plane.computeVertexNormals();
    const n = plane.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = hypot(x, z);
      c.copy(cols[0]).lerp(cols[1], clamp(fbm(x * 0.022 + 6, z * 0.022 + 2) * 1.9 - 0.4)).lerp(cols[2], clamp(fbm(x * 0.07 + 30, z * 0.07, 3) - 0.42) * 0.9);
      look.tint(c, y, 1 - n.getY(i), x, z, cols, r);
      col.setXYZ(i, c.r * 1.28, c.g * 1.28, c.b * 1.28);
    }
    p.needsUpdate = col.needsUpdate = n.needsUpdate = true;
    const rc = look.rock.map((h) => new THREE.Color(h)), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
    rocks.forEach((m, v) => {
      for (let i = 0; i < m.count; i++) {
        let x, z, s;
        do {
          const a = random() * PI * 2, r = 8 + Math.pow(random(), 1.5) * 175; x = cos(a) * r; z = sin(a) * r;
          s = 0.1 + Math.pow(random(), 7) * 2.6;
          if (r > 60) s *= 1 + r / 90;
        } while ((abs(x) < 25 && z > -23 && z < 15.5 && s > 0.16) || (hypot(x - LANDER[0], z - LANDER[1]) < 6) || (hypot(x - LINEUP[0], z - LINEUP[1]) < 11 && s > 0.14) || SLOTS.some((k) => hypot(k.x - x, k.z - z) < 4) || (abs(z - 0.5) < 2 && abs(x) < 19));
        const slab = id === 'jezero' && random() < 0.45;
        E.set(random() * 0.5, random() * 6.28, random() * 0.5); Q.setFromEuler(E);
        M.compose(V(x, groundHeight(look, x, z) + s * 0.12, z), Q, V(s * (0.8 + random() * 0.5), s * (slab ? 0.32 : 0.75 + random() * 0.4), s));
        m.setMatrixAt(i, M);
        c.copy(rc[floor(random() * 2)]).lerp(rc[2], slab ? 0.75 : random() * 0.35); m.setColorAt(i, c);
      }
      m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true;
    });
  }

  // Colony structures that are always there
  const base = new THREE.Group(); scene.add(base);
  const spine = makeTunnel(33); spine.position.set(0, 0, 0.5); base.add(spine);
  const hub = new THREE.Mesh(new THREE.SphereGeometry(1.75, 36, 20, 0, PI * 2, 0, PI / 2), mat.panel); hub.position.set(0, 0.5, 0.5); hub.castShadow = hub.receiveShadow = true; base.add(hub);
  const hubTop = new THREE.Mesh(new THREE.SphereGeometry(0.7, 24, 12, 0, PI * 2, 0, PI / 2), mat.window); hubTop.position.set(0, 2.05, 0.5); hubTop.scale.y = 0.6; base.add(hubTop);
  const slotView = SLOTS.map((s, i) => {
    const g = new THREE.Group(); g.position.set(s.x, 0, s.z); scene.add(g);
    const pad = makeSite(i < 4); g.add(pad);
    let link = null;
    if (i >= 4) { const L = 2.6; link = makeTunnel(L, 0.8); link.rotation.y = PI / 2; link.position.set(s.x, 0, i < 8 ? -1.6 : 2.6); link.visible = false; scene.add(link); }
    const pick = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.3, 4.4, 12), new THREE.MeshBasicMaterial({ visible: false })); pick.position.y = 2.2; pick.userData.slot = i; g.add(pick);
    return { g, pad, link, pick, id: null, model: null, scaffold: null, grow: 0, target: 1, building: false };
  });
  const lander = makeLander(); lander.position.set(LANDER[0], 0, LANDER[1]); lander.rotation.y = 0.9; scene.add(lander);
  const rover = makeRover(); rover.scale.setScalar(1.15); scene.add(rover);
  const route = new THREE.CatmullRomCurve3([[-31, 19], [-14, 26], [10, 24], [31, 18], [35, 0], [31, -23], [8, -28], [-14, -27], [-32, -20], [-37, 2]].map(([x, z]) => V(x, 0, z)), true);
  let roverAt = 0.2;

  const ring = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.95, 40), new THREE.MeshBasicMaterial({ color: 0x9fd0ff, transparent: true, opacity: 0.95, depthWrite: false }));
  ring.rotation.x = -PI / 2; ring.visible = false; scene.add(ring);
  const slotRing = new THREE.Mesh(new THREE.RingGeometry(3.6, 3.85, 64), new THREE.MeshBasicMaterial({ color: 0x9fd0ff, transparent: true, opacity: 0.9, depthWrite: false }));
  slotRing.rotation.x = -PI / 2; slotRing.position.y = 0.09; slotRing.visible = false; scene.add(slotRing);

  // Dust: puffs that rise and fade, and grains on the wind
  const puffs = Array.from({ length: 70 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffMap, color: 0xc98d63, transparent: true, opacity: 0, depthWrite: false })); s.visible = false; scene.add(s); return { s, life: 0, v: V(0, 0, 0), size: 1, a: 0.4 }; });
  let puffAt = 0;
  function puff(x, y, z, { v = [0, 0.4, 0], size = 1.4, life = 1.6, a = 0.4 } = {}) {
    const p = puffs[puffAt = (puffAt + 1) % puffs.length]; p.life = p.full = life; p.size = size; p.a = a; p.v.set(...v); p.s.position.set(x, y, z); p.s.visible = true;
  }
  const grains = 700, gp = new Float32Array(grains * 3);
  for (let i = 0; i < grains; i++) { gp[i * 3] = (random() - 0.5) * 130; gp[i * 3 + 1] = random() * 26; gp[i * 3 + 2] = (random() - 0.5) * 100; }
  const grainGeo = new THREE.BufferGeometry(); grainGeo.setAttribute('position', new THREE.BufferAttribute(gp, 3));
  const wind = new THREE.Points(grainGeo, new THREE.PointsMaterial({ map: puffMap, color: 0xe0a878, size: 0.5, transparent: true, opacity: 0.1, depthWrite: false })); wind.frustumCulled = false; scene.add(wind);
  const sheets = Array.from({ length: 12 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffMap, color: 0xb87444, transparent: true, opacity: 0, depthWrite: false })); s.scale.set(70, 34, 1); s.position.set((random() - 0.5) * 160, 6 + random() * 14, (random() - 0.5) * 80); scene.add(s); return s; });

  // ---------- modules ----------
  let mission = null;
  function showModule(i, id, building, instant) {
    const v = slotView[i];
    if (v.id !== id) {
      if (v.model) { v.g.remove(v.model); if (!instant) for (let k = 0; k < 12; k++) burst(SLOTS[i], 3); }
      v.model = null; v.id = id;
      if (id) {
        v.model = makeModule(id); v.model.rotation.y = SLOTS[i].face; v.model.userData.phase = random() * 9; v.g.add(v.model);
        v.grow = instant ? 1 : 0.02; if (!instant) for (let k = 0; k < 14; k++) burst(SLOTS[i], 3.4);
      }
      if (v.link) v.link.visible = !!id;
    }
    if (building && !v.scaffold) { v.scaffold = makeScaffold(); v.g.add(v.scaffold); }
    if (!building && v.scaffold) { v.g.remove(v.scaffold); v.scaffold = null; for (let k = 0; k < 8; k++) burst(SLOTS[i], 3); }
    v.building = building; v.target = building ? 0.5 : 1;
    v.pad.visible = !id || i < 4;
  }
  const burst = (s, r) => { const a = random() * PI * 2; puff(s.x + cos(a) * r, 0.5, s.z + sin(a) * r, { v: [cos(a) * 1.6, 0.6 + random() * 0.6, sin(a) * 1.6], size: 2 + random() * 2, life: 1.4 + random(), a: 0.42 }); };

  // ---------- people ----------
  const walkers = new Map();
  const lineup = new THREE.Group(); scene.add(lineup);
  function homeSlot() { const i = mission ? mission.grid.findIndex((s) => s && s.id === 'quarters' && s.ready <= mission.sol) : -1; return i; }
  function doorOf(slot, k = 0) {
    if (slot < 0) return { p: [LANDER[0] + 3 + (k % 3), LANDER[1] + 4], lane: 12.2 };
    const s = SLOTS[slot], o = ((k % 4) - 1.5) * 1.25; return { p: [s.door[0] + o, s.door[1] + (s.face ? -0.3 : 0.3) * (k % 2)], lane: s.lane };
  }
  function pathTo(w, slot, k) {
    const to = doorOf(slot, k), at = w.g.position, pts = [];
    const from = w.lane;
    pts.push([at.x, from]);
    if (from !== to.lane) { const side = (at.x + to.p[0]) / 2 < 0 ? -21.5 : 21.5; pts.push([side + (random() - 0.5), from], [side + (random() - 0.5), to.lane]); }
    pts.push([to.p[0], to.lane + (random() - 0.5) * 0.8], to.p);
    w.path = pts; w.lane = to.lane; w.slot = slot;
  }
  function chooseSlot(c, k) {
    const ready = mission.grid.map((s, i) => [s, i]).filter(([s]) => s);
    const of = (...ids) => ready.filter(([s]) => ids.includes(s.id)).map(([, i]) => i);
    const pool = { farming: of('hydro'), power: of('solar', 'nuclear'), isru: of('isru'), rest: of('quarters') }[c.job] || ready.filter(([, i]) => i >= 4 || random() < 0.4).map(([, i]) => i);
    return pool.length ? pool[floor(random() * pool.length)] : homeSlot();
  }
  function syncCrew(instant) {
    const names = new Set(mission.crew.map((c) => c.name));
    for (const [n, w] of walkers) if (!names.has(n)) { scene.remove(w.g); walkers.delete(n); }
    mission.crew.forEach((c, k) => {
      let w = walkers.get(c.name);
      if (!w) {
        const g = new THREE.Group(), body = makePerson(c); g.add(body); g.scale.setScalar(PEOPLE_SCALE);
        const d = instant ? doorOf(chooseSlot(c, k), k) : { p: [LANDER[0] + 2.5, LANDER[1] + 3.5 + k * 0.6], lane: 12.2 };
        g.position.set(d.p[0], 0, d.p[1]); scene.add(g);
        w = { g, body, path: [], lane: d.lane, wait: random() * 2 + k * 0.7, slot: -1, inside: false, phase: random() * 9, walk: 0 }; walkers.set(c.name, w);
      }
      w.crew = c; w.k = k;
      if (w.job !== c.job) { w.job = c.job; w.wait = min(w.wait, 0.3); if (w.inside) { w.inside = false; w.g.visible = true; } }
    });
  }
  function moveCrew(dt, t, env) {
    for (const w of walkers.values()) {
      const shelter = env.shelter, kidSpeed = w.crew.kid ? 1.15 : 1;
      if (w.inside) { if (!shelter && w.crew.job !== 'rest') { w.inside = false; w.g.visible = !hideCrew; w.wait = random() * 3; } w.body.userData.pose(t, 0); continue; }
      w.g.visible = !hideCrew;
      if (w.path.length) {
        const [x, z] = w.path[0], dx = x - w.g.position.x, dz = z - w.g.position.z, d = hypot(dx, dz), step = dt * 3.1 * kidSpeed * clamp(env.speed, shelter ? 1 : 0, 3);
        if (d <= max(step, 0.12)) w.path.shift(); else {
          w.g.position.x += dx / d * step; w.g.position.z += dz / d * step;
          const want = Math.atan2(dx, dz); let turn = want - w.g.rotation.y; turn = Math.atan2(sin(turn), cos(turn)); w.g.rotation.y += turn * clamp(dt * 8);
        }
        w.walk = lerp(w.walk, step > 0 ? 1 : 0, clamp(dt * 6)); w.phase += dt * min(1.6, env.speed) * kidSpeed;
        if (!w.path.length) { const s = SLOTS[w.slot]; if (s) w.g.rotation.y = Math.atan2(s.x - w.g.position.x, s.z - w.g.position.z); w.wait = 5 + random() * 8; if ((shelter || w.crew.job === 'rest') && w.slot === w.home) { w.inside = true; w.g.visible = false; } }
      } else {
        w.walk = lerp(w.walk, 0, clamp(dt * 6)); w.wait -= dt * max(0.001, env.speed);
        const home = homeSlot();
        if (shelter && w.slot !== home) { w.home = home; pathTo(w, home, w.k); }
        else if (shelter || (w.crew.job === 'rest' && w.slot === home)) { w.home = home; w.inside = true; w.g.visible = false; }
        else if (w.wait <= 0) { w.home = home; pathTo(w, chooseSlot(w.crew, w.k), w.k); }
      }
      w.body.userData.pose(t * 0.35 + w.phase, w.walk);
    }
  }
  let hideCrew = false;

  /** Match the view to the mission. */
  function sync(m, instant = false) {
    mission = m; setSite(m.site);
    m.grid.forEach((s, i) => showModule(i, s ? s.id : null, !!s && s.ready > m.sol, instant));
    syncCrew(instant);
    const h = m.grid.findIndex((s) => s && s.id === 'hydro' && s.ready <= m.sol);
    pink.userData.on = h >= 0; if (h >= 0) pink.position.set(SLOTS[h].x, 3, SLOTS[h].z);
  }

  // ---------- people on show while you choose your crew ----------
  let shown = '';
  function setLineup(people) {
    const key = JSON.stringify(people); if (key === shown) return; shown = key;
    lineup.clear();
    const n = people.length;
    people.forEach((p, i) => {
      const g = makePerson(p); const x = (i - (n - 1) / 2) * 1.75;
      g.scale.multiplyScalar(PEOPLE_SCALE); g.position.set(LINEUP[0] + x, 0, LINEUP[1] - abs(i - (n - 1) / 2) * 0.35); g.rotation.y = -x * 0.09; g.userData.phase = i * 1.3;
      lineup.add(g);
    });
    lineup.userData.since = now;
  }

  // ---------- camera ----------
  let W = 1, H = 1, inset = { l: 0, r: 0, t: 0, b: 0 }, mode = 'title', tween = null, now = 0;
  const freeSize = () => [max(140, W - inset.l - inset.r), max(140, H - inset.t - inset.b)];
  function shot(name) {
    const [fw, fh] = freeSize(), k = Math.tan(camera.fov * PI / 360), tall = fw / fh < 0.95;
    const from = (tx, ty, tz, azim, polar, halfW, halfH) => { const d = max(halfW / (k * fw / H), halfH / (k * fh / H)); return { t: V(tx, ty, tz), p: V(tx + sin(azim) * sin(polar) * d, ty + cos(polar) * d, tz + cos(azim) * sin(polar) * d) }; };
    if (name === 'title') return from(-3, tall ? 5 : 6.5, 0, 0.62, 1.44, tall ? 15 : 25, 11);
    if (name === 'crew') { const n = max(1, lineup.children.length); return from(LINEUP[0], 1.62, LINEUP[1], 0.12, 1.5, 1.2 + n * 0.78, 1.95); }
    if (name === 'site') return from(0, 9, -26, 0.16, 1.42, 40, 20);
    if (name === 'landing') return from(LANDER[0] + 5, 6, LANDER[1], 0.5, 1.47, 16, 12);
    return tall ? from(-1, 0, -4, 0.98, 0.86, 16.5, 20) : from(-1, 0, -4.4, 0.24, 0.98, 24, 15.5);
  }
  function setMode(name, { cut = false, time = 1.8 } = {}) {
    mode = name; const s = shot(name);
    lineup.visible = name === 'crew';
    controls.enabled = name === 'play';
    if (cut || calm) { camera.position.copy(s.p); controls.target.copy(s.t); tween = null; }
    else tween = { t: 0, time, p0: camera.position.clone(), t0: controls.target.clone(), ...s };
  }
  function resize(w, h, ins = inset) {
    W = max(1, w); H = max(1, h); inset = ins;
    renderer.setPixelRatio(min(window.devicePixelRatio || 1, level === 1 ? 1 : 2)); renderer.setSize(W, H, false);
    composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(W, H);
    camera.aspect = W / H; camera.setViewOffset(W, H, (inset.r - inset.l) / 2, (inset.b - inset.t) / 2, W, H); camera.updateProjectionMatrix();
  }
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.4, 0.55, 1.0); composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // ---------- landing ----------
  let landing = null;
  function land(done) {
    if (calm) { done(); return; }
    hideCrew = true; landing = { t: 0, done, touched: false };
    slotView.forEach((v) => { if (v.model) { v.model.visible = false; } }); base.visible = false;
    lander.position.y = 74; lander.userData.flame.visible = true; setMode('landing', { cut: true });
  }
  function endLanding() {
    if (!landing) return; const { done } = landing; landing = null;
    lander.position.y = 0; lander.userData.flame.visible = false; base.visible = true; hideCrew = false;
    slotView.forEach((v) => { if (v.model) { v.model.visible = true; v.grow = 0.02; } });
    done();
  }
  function runLanding(dt) {
    const L = landing; L.t += dt; const T = 4.6, k = clamp(L.t / T);
    lander.position.y = 74 * Math.pow(1 - k, 2.1);
    const f = lander.userData.flame; f.visible = k < 0.995; f.scale.set(0.9 + random() * 0.25, 0.75 + random() * 0.4, 0.9 + random() * 0.25);
    if (lander.position.y < 22 && k < 1) for (let i = 0; i < 3; i++) { const a = random() * PI * 2, s = 7 + random() * 8; puff(LANDER[0] + cos(a) * 2, 0.8, LANDER[1] + sin(a) * 2, { v: [cos(a) * s, 0.8 + random() * 1.6, sin(a) * s], size: 4 + random() * 5, life: 1.8 + random(), a: 0.5 }); }
    controls.target.y = lerp(6, 6 + lander.position.y * 0.55, 1);
    if (L.t > T + 1.1) endLanding();
  }

  // ---------- each frame ----------
  const S = V(0, 1, 0), horizonNow = new THREE.Color(), dustColor = new THREE.Color('#8a4f2c'), nightFog = new THREE.Color('#0b0c14'), blueFog = new THREE.Color('#7f93b0');
  const env = { day: 1, sun: S, running: true, shelter: false, speed: 1 };
  let dustNow = 0, auroraNow = 0, warmNow = 0, slow = 0, frames = 0;

  function sunAt(clock) {
    const a = clock < DAY_END ? PI * clock / DAY_END : PI + PI * (clock - DAY_END) / (1 - DAY_END);
    S.set(cos(a), sin(a) * (clock < DAY_END ? 0.95 : 0.6), 0.36 - 0.92 * Math.pow(abs(cos(a)), 1.5)).normalize();
  }

  function frame(dt, { clock = 0.3, dust = 0, flare = 0, speed = 1, ratio = 1, playing = false } = {}) {
    dt = min(dt, 0.1); now += dt; const t = now;
    if (mode === 'crew') S.set(0.42, 0.55, 0.72).normalize(); else sunAt(clock);
    if (mode === 'landing') S.set(-0.62, 0.42, 0.5).normalize();
    const day = smooth(-0.1, 0.24, S.y), dusk = smooth(0.42, 0.06, S.y) * smooth(-0.24, -0.02, S.y);
    dustNow = lerp(dustNow, dust > 0 ? 1 : 0, clamp(dt * 0.7)); auroraNow = lerp(auroraNow, flare > 0 ? 1 : 0, clamp(dt * 0.8)); warmNow = lerp(warmNow, 1 - day, clamp(dt * 3));
    Object.assign(env, { day, speed, running: ratio > 0.3 && speed > 0, shelter: playing && (S.y < -0.02 || dust > 0 || flare > 0) });

    skyU.sun.value.copy(S); skyU.day.value = day; skyU.dusk.value = dusk; skyU.dust.value = dustNow; skyU.aurora.value = auroraNow; skyU.time.value = t;
    skyU.horizon.value.set(look.horizon); skyU.zenith.value.set(look.zenith);
    horizonNow.set(look.horizon).multiplyScalar(0.94 * day + 0.03).lerp(blueFog, dusk * 0.22).lerp(nightFog, (1 - day) * 0.72).lerp(dustColor.clone().multiplyScalar(0.06 + 0.94 * day), dustNow * 0.8);
    scene.fog.color.copy(horizonNow); scene.fog.density = 0.0027 + dustNow * 0.0105 + dusk * 0.0006;
    sun.position.copy(S).multiplyScalar(130); sun.intensity = 3.7 * smooth(-0.02, 0.2, S.y) * (1 - dustNow * 0.72);
    sun.color.set(0xffe6cc).lerp(new THREE.Color(0xffb98a), dusk * 0.75);
    sky.intensity = 0.16 + 1.05 * day + dustNow * 0.25 * day; sky.color.set(0xe9c7a4).lerp(new THREE.Color(0x5f7fc0), 1 - day); sky.groundColor.set(0x8a4c32).lerp(new THREE.Color(0x1d1c28), 1 - day);
    night.intensity = 0.55 * (1 - day); scene.environmentIntensity = 0.12 + 0.5 * day;
    stars.material.opacity = smooth(0.35, 0, day) * (1 - dustNow); stars.rotation.y = clock * 0.6;
    renderer.toneMappingExposure = 1.02 + (1 - day) * 0.35;

    // Lights inside come on at dusk, and falter when power runs short.
    const flicker = ratio < 1 ? 0.35 + 0.5 * ratio * (sin(t * 23) * sin(t * 7.3) > -0.2 ? 1 : 0.35) : 1;
    const lit = clamp(warmNow + dusk * 0.7 + dustNow * 0.6);
    mat.window.emissiveIntensity = (0.12 + 2.3 * lit) * flicker; mat.grow.emissiveIntensity = (0.9 + 1.9 * lit) * flicker; mat.beacon.emissiveIntensity = sin(t * 3.4) > 0.55 ? 5 : 0.7;
    for (const l of lamps) l.intensity = 62 * lit * flicker * (base.visible ? 1 : 0); pink.intensity = pink.userData.on ? 60 * lit * flicker : 0;
    bloom.strength = 0.22 + 0.34 * (1 - day) + dusk * 0.12;

    for (const [i, v] of slotView.entries()) if (v.model) {
      v.grow += (v.target - v.grow) * clamp(dt * 3.2); const s = v.grow;
      v.model.scale.set(0.55 + 0.45 * min(1, s * 1.4), s, 0.55 + 0.45 * min(1, s * 1.4));
      if (v.model.userData.tick) v.model.userData.tick(speed ? t + v.model.userData.phase : v.model.userData.phase, { ...env, running: env.running && !v.building });
      if (v.id === 'isru' && !v.building && env.running && random() < dt * 2.2) puff(SLOTS[i].x - 0.5, 0.5, SLOTS[i].z, { size: 1.1, life: 1.4, a: 0.3 });
    }

    if (mission) moveCrew(dt, t, env);
    lineup.children.forEach((g, i) => g.userData.pose(t + g.userData.phase, 0, i === 0 || lineup.children.length > 1 ? clamp(sin((t - (lineup.userData.since || 0)) * 1.1 - i * 0.5) * 2) * (t - (lineup.userData.since || 0) < 3.1 + i * 0.5 ? 1 : 0) : 0));

    // Rover patrol
    const roll = dt * min(2, speed) * (env.shelter ? 0 : 1); roverAt = (roverAt + roll * 0.0105) % 1;
    const rp = route.getPointAt(roverAt), rd = route.getTangentAt(roverAt); rp.y = groundHeight(look, rp.x, rp.z);
    rover.position.copy(rp); rover.rotation.y = Math.atan2(-rd.z, rd.x); rover.userData.wheels.forEach((w) => { w.rotation.z -= roll * 4.2; });
    rover.visible = mode !== 'crew';
    if (roll && random() < dt * 5) puff(rp.x - rd.x * 2.4, 0.4, rp.z - rd.z * 2.4, { size: 1.5, life: 1.9, a: 0.24, v: [-rd.x, 0.5, -rd.z] });

    for (const p of puffs) if (p.life > 0) { p.life -= dt; const k = 1 - p.life / p.full; p.s.position.addScaledVector(p.v, dt); p.v.multiplyScalar(1 - dt * 1.3); p.s.scale.setScalar(p.size * (0.5 + k * 1.7)); p.s.material.opacity = p.a * (1 - k) * min(1, k * 8) * (0.3 + 0.7 * day); if (p.life <= 0) p.s.visible = false; }
    const gust = (1.4 + dustNow * 24) * dt * (speed ? 1 : 0.15);
    for (let i = 0; i < grains; i++) { let x = gp[i * 3] + gust * (0.6 + (i % 7) / 9); if (x > 65) x -= 130; gp[i * 3] = x; gp[i * 3 + 1] += sin(t * 1.3 + i) * dt * 0.25; }
    grainGeo.attributes.position.needsUpdate = true; wind.material.opacity = (0.1 + dustNow * 0.5) * (0.25 + 0.75 * day); wind.material.size = 0.32 + dustNow * 0.5;
    for (const s of sheets) { s.position.x += gust * 0.9; if (s.position.x > 95) s.position.x -= 190; s.material.opacity = dustNow * 0.2 * (0.15 + 0.85 * day); s.visible = dustNow > 0.02; }

    if (ringOf) { const w = walkers.get(ringOf); ring.visible = !!w && w.g.visible && mode === 'play'; if (w) ring.position.set(w.g.position.x, 0.1, w.g.position.z); }
    if (landing) runLanding(dt);
    if (tween) {
      tween.t += dt / tween.time; const k = smooth(0, 1, tween.t);
      camera.position.lerpVectors(tween.p0, tween.p, k); controls.target.lerpVectors(tween.t0, tween.t1 || tween.t2 || s2(tween), k);
      if (tween.t >= 1) tween = null; camera.lookAt(controls.target);
    } else if (mode === 'title' && !calm) { const s = shot('title'), a = sin(t * 0.06) * 0.1, d = s.p.clone().sub(s.t).applyAxisAngle(V(0, 1, 0), a); camera.position.copy(s.t).add(d); controls.target.copy(s.t); camera.lookAt(s.t); }
    else if (mode === 'play') { controls.target.x = clamp(controls.target.x, -24, 24); controls.target.z = clamp(controls.target.z, -24, 20); controls.target.y = clamp(controls.target.y, 0, 5); controls.update(); const g = groundHeight(look, camera.position.x, camera.position.z) + 1.4; if (camera.position.y < g) camera.position.y = g; }
    else camera.lookAt(controls.target);

    if (level >= 3) composer.render(dt); else renderer.render(scene, camera);

    // Step quality down if the device cannot keep up.
    if (quality === 'auto' && dt > 0 && document.visibilityState === 'visible') {
      slow = lerp(slow, dt, 0.04); frames++;
      if (frames > 110 && slow > 0.03 && level > 1) { level--; frames = 0; slow = 0.016; if (level === 1) { sun.shadow.mapSize.setScalar(1024); sun.shadow.map?.dispose(); sun.shadow.map = null; } resize(W, H); }
    }
  }
  const s2 = (tw) => tw.target;

  // ---------- pointing at things ----------
  const ray = new THREE.Raycaster(), q = V(0, 0, 0);
  function toScreen(x, y, z) { q.set(x, y, z).project(camera); return { x: (q.x + 1) / 2 * W, y: (1 - q.y) / 2 * H, on: q.z < 1 }; }
  function pick(px, py) {
    let best = null, near = 24;
    for (const w of walkers.values()) if (w.g.visible) { const p = toScreen(w.g.position.x, 1.5, w.g.position.z), d = hypot(p.x - px, p.y - py); if (d < near) { near = d; best = { person: w.k }; } }
    if (best) return best;
    ray.setFromCamera(new THREE.Vector2(px / W * 2 - 1, 1 - py / H * 2), camera);
    const hit = ray.intersectObjects(slotView.map((v) => v.pick), false)[0];
    return hit ? { slot: hit.object.userData.slot } : null;
  }
  let ringOf = null, ghost = null, ghostKey = '';
  function setGhost(id, slot) {
    const key = id && slot != null ? id + slot : ''; if (key === ghostKey) return; ghostKey = key;
    if (ghost) { scene.remove(ghost); ghost = null; }
    if (key) { ghost = makeGhost(id); ghost.position.set(SLOTS[slot].x, 0.02, SLOTS[slot].z); ghost.rotation.y = SLOTS[slot].face; scene.add(ghost); }
  }

  // ---------- small pictures of modules and people ----------
  const studio = new THREE.Scene(); studio.environment = scene.environment; studio.environmentIntensity = 0.75;
  { const k = new THREE.DirectionalLight(0xfff1e0, 3.2); k.position.set(5, 7, 6); const f = new THREE.DirectionalLight(0xbcd3ff, 0.9); f.position.set(-6, 3, 4); studio.add(k, f, new THREE.HemisphereLight(0xffffff, 0xa06a4c, 0.8)); }
  const studioCam = new THREE.PerspectiveCamera(26, 1, 0.1, 100);
  function snapshot(obj, w, h, pos, target) {
    studio.add(obj); studioCam.aspect = w / h; studioCam.position.set(...pos); studioCam.lookAt(...target); studioCam.updateProjectionMatrix();
    const pr = renderer.getPixelRatio(); renderer.setPixelRatio(1); renderer.setSize(w, h, false); renderer.setClearColor(0, 0); renderer.toneMappingExposure = 1; mat.window.emissiveIntensity = 0.9; mat.grow.emissiveIntensity = 1.2;
    renderer.render(studio, studioCam);
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(canvas, 0, 0);
    studio.remove(obj); renderer.setPixelRatio(pr); renderer.setSize(W, H, false);
    return c;
  }
  const modulePhoto = (id) => { const o = makeModule(id); if (o.userData.tick) for (let i = 0; i < 60; i++) o.userData.tick(1, { day: 1, sun: V(-0.5, 0.7, 0.6), running: false }); return snapshot(o, 320, 240, [9.5, 7.4, 14], [0, id === 'solar' ? 1.2 : 2.0, 0]); };
  const personPhoto = (p) => snapshot(makePerson({ ...p, kid: false }), 160, 160, [0.6, 1.72, 2.5], [0, 1.6, 0]);

  setSite('jezero');
  resize(canvas.clientWidth || 800, canvas.clientHeight || 600);

  return {
    sync, setSite, setMode, setLineup, setGhost, frame, resize, pick, land, skipLanding: endLanding, modulePhoto, personPhoto,
    get landing() { return !!landing; }, get mode() { return mode; }, get level() { return level; },
    clearCrew() { for (const w of walkers.values()) scene.remove(w.g); walkers.clear(); mission = null; },
    selectPerson(name) { ringOf = name; if (!name) ring.visible = false; },
    selectSlot(i) { slotRing.visible = i != null; if (i != null) { slotRing.position.x = SLOTS[i].x; slotRing.position.z = SLOTS[i].z; } },
    slotScreen(i, h = 0) { return toScreen(SLOTS[i].x, h, SLOTS[i].z); },
    personScreen(name) { const w = walkers.get(name); return w && w.g.visible ? toScreen(w.g.position.x, (w.crew.kid ? 2.5 : 3.6), w.g.position.z) : null; },
    dispose() { renderer.dispose(); },
  };
}
