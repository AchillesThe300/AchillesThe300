// The flight: one rocket, one sky and one Earth shared by all four pages.
// Each section of the page names a shot. Scrolling flies the camera from shot to shot.
import * as T from './vendor/three/three.module.min.js';
import { GLTFLoader } from './vendor/three/GLTFLoader.js';
import { MeshoptDecoder } from './vendor/three/meshopt_decoder.module.js';
import { createGlow, DISPLAY } from './glow.js';
import { createGlobes } from './globes.js';
import { createBands } from './bands.js';
import { createPhone } from './phone.js';
import { createWorlds } from './worlds.js';
import { arcs, sunrise } from './arcs.js';
import { createPulse } from './pulse.js';
import { createSmoke, createCalls, createCertificates, createLife, createCrew, createCap } from './extras.js';

const MID = 8.04;                                           // middle of the rocket, so it turns about its center
const LONG = 16.4, MIDDLE = -.5, FORE = .93;      // the rocket from its nozzles to its nose, and where its middle is
const BAY = { google: -4.87, gpu: -3.13, wok: -1.39, pho: .35, mars: 2.09, phone: 3.83 };
const HEART = [3, 11, 0];
const rad = d => d * Math.PI / 180, mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
BAY.parade = BAY.pho; BAY.river = BAY.google; BAY.orion = BAY.gpu; BAY.front = BAY.phone; BAY.control = BAY.gpu;                  // these have no room of their own on the rocket: you fly in through that window
const bay = (name, roll) => [BAY[name] * Math.cos(rad(roll)), BAY[name] * Math.sin(rad(roll)), .3];

// at: what the camera looks at. az, el: from which side and how high. w, h: how much must fit in view.
// night: 0 is morning above the clouds, 1 is space. alt: how far the clouds have dropped away.
// dawn: 1 is sunrise. name: 1 stands the name in the clouds. calls, certs, tags: the call lines, the certificates and the window labels.
// crew: fifteen small rockets follow. cap: a graduation cap on the nose.
// aim: turns the Earth so that Cambridge sits at that spot of the picture (0, 0 is its middle).
// rise: where the sun comes up behind the Earth. With it, calls fly over the Earth to Cambridge.
// earth: [x, y, distance, radius] as seen from the camera. face: latitude and longitude turned to the viewer.
// in: 1 is through the glass, standing in the world behind that window. yaw, pitch: which way you look there. go: how far you have scrolled there.
const base = { side: 'r', in: 0, yaw: 0, pitch: 0, go: 0, az: 0, el: 5, w: 8, h: 8, roll: 0, night: 0, alt: 0, flame: 1, heart: 0, earth: [0, -190, -200, 100], face: [20, -84], dawn: 0, dusk: 0, name: 0, calls: 0, certs: 0, bands: 0, tags: 0, crew: 0, cap: 0, rise: null, lean: 0, sunAz: -14.5 };
const LOW = [6, -109, -150, 100], NEAR = [0, -.55, -9.4, 3.3];
const PIN = [42.374, -71.11];                                // Cambridge, Massachusetts: latitude, longitude
export const SHOTS = {
  hero:     { at: [-.5, .5, 0], side: 'h', az: 12, el: -3, w: 18.4, h: 3, roll: 0, alt: -1.6, sunAz: 7, dawn: 1, dusk: 1, flame: 1.5, name: 1 },
  heroTall: { at: [0, 0, 0], az: 22, el: -3, w: 16, h: 9, roll: 30, alt: -1.6, sunAz: 9, dawn: 1, dusk: 1, flame: 1.5, name: 1 },
  reasons:  { at: [1.55, -.1, 0], az: -8, el: 7, w: 8.6, h: 10.4, roll: 90, night: 1, alt: 66, earth: [10, -112, -150, 100], bands: 1 },
  reasonsTall: { at: [0, -.1, 0], az: -8, el: 7, w: 8.6, h: 10.4, roll: 90, night: 1, alt: 66, earth: [10, -112, -150, 100], bands: 1 },
  papers:   { at: [0, -.1, 0], az: -10, el: 4, w: 9, h: 11.8, roll: 88, alt: 9, sunAz: 8, dawn: 1, dusk: 1, certs: 1 },
  fax:      { at: [-33.5, -15.2, 0], side: 'l', az: -9, el: 9, w: 40, h: 36, roll: 34, night: 1, alt: 90, earth: [-.3, -11.75, -12.6, 13.6], aim: [-.02, -.215], rise: [-.24, .19] },
  faxTall:  { at: [10, -1.5, 0], az: -10, el: 9, w: 40, h: 40, roll: 52, night: 1, alt: 90, earth: [-.4, -11, -12.6, 13.6], aim: [0, -.035], rise: [.3, .16] },
  desk:     { at: bay('phone', 76), az: 13, el: 5, w: 2.6, h: 2.6, roll: 76, alt: 12, flame: .8, dawn: .25, calls: 1 },
  hackathon:{ at: bay('mars', 80), az: 16, el: 9, w: 2.6, h: 2.6, roll: 80, night: 1, alt: 66, earth: LOW },
  cargo:    { at: [-25.6, -13.0, 0], side: 'c', az: -14, el: 7, w: 72, h: 35, roll: 9, night: 1, alt: 62, earth: [6, -131, -150, 100] },
  cargoTall: { at: [-1.25, -.45, 0], az: -30, el: 9, w: 15, h: 10, roll: 40, night: 1, alt: 62, earth: LOW },
  arrive:   { at: [4.6, -6.3, 0], az: -8, el: 10, w: 32, h: 30, roll: 30, night: 1, alt: 90, earth: [-.10, -2.39, -9.6, 3.62], aim: [.085, .02], rise: [.166, .112] },
  arriveTall: { at: [2.6, -3.6, 0], az: -8, el: 10, w: 27, h: 26, roll: 34, night: 1, alt: 90, earth: [.2, -.96, -9.6, 1.43], aim: [.050, -.03], rise: [.092, .036] },

  board:    { at: bay('phone', 84), az: -15, el: 8, w: 2.6, h: 2.6, roll: 84, alt: 12, flame: .7, calls: 1 },
  switch:   { at: bay('phone', 84), az: -15, el: 8, w: 2.6, h: 2.6, roll: 84, alt: 12, flame: .7, calls: 1 },
  phone:    { at: bay('phone', 84), az: -15, el: 8, w: 2.6, h: 2.6, roll: 84, alt: 12, flame: .7, calls: 1 },
  life:     { at: HEART, az: 8, el: 3, w: 3.9, h: 3.7, roll: 60, alt: 14, sunAz: -9, dawn: 1, dusk: 1, heart: 1 },
  nose:     { at: [-.1, .35, 0], az: 24, el: -5, w: 11.8, h: 14, roll: 60, alt: 13, dawn: 1, dusk: 1, crew: 1 },
  noseTall: { at: [-.2, -2.3, 0], az: 14, el: -4, w: 13.4, h: 12.4, roll: 24, alt: 13, dawn: 1, dusk: 1, crew: 1 },
  school:   { at: [2.6, 3.7, 0], az: -20, el: 15, w: 6.2, h: 7, roll: 58, alt: 13, cap: 1 },
  certs:    { at: [0, -.1, 0], az: -8, el: 5, w: 9, h: 11.8, roll: 90, night: 1, alt: 66, earth: [10, -112, -150, 100], certs: 1 },
  hands:    { at: bay('orion', 84), az: 14, el: 6, w: 2.6, h: 2.6, roll: 84, night: 1, alt: 30, flame: .7 },
  skills:   { at: bay('control', 84), az: 14, el: 6, w: 2.6, h: 2.6, roll: 84, night: 1, alt: 60, flame: .7 },
  engines:  { at: [-2.55, -7, 0], az: -36, el: -24, w: 6.4, h: 7, roll: 68, night: 1, alt: 70, earth: [-40, -118, -150, 100], flame: .6 },
  river:    { at: bay('river', 84), az: 14, el: 6, w: 2.6, h: 2.6, roll: 84, alt: 13, dawn: .5, flame: .7 },
  music:    { at: bay('parade', 84), az: -15, el: 8, w: 2.6, h: 2.6, roll: 84, night: 1, alt: 40, flame: .7 },
  newyork:  { at: bay('parade', 84), az: -15, el: 8, w: 2.6, h: 2.6, roll: 84, night: 1, alt: 40, flame: .7 },
  florida:  { at: bay('parade', 84), az: -15, el: 8, w: 2.6, h: 2.6, roll: 84, night: 1, alt: 40, flame: .7 },
  ratings:  { at: bay('parade', 84), az: -15, el: 8, w: 2.6, h: 2.6, roll: 84, night: 1, alt: 40, flame: .7 },
  nationals: { at: bay('parade', 84), az: -15, el: 8, w: 2.6, h: 2.6, roll: 84, night: 1, alt: 40, flame: .7 },
  boa:      { at: bay('parade', 84), az: -15, el: 8, w: 2.6, h: 2.6, roll: 84, night: 1, alt: 40, flame: .7 },

  fleet:    { at: [-1.25, 0, 0], side: 'f', az: -16, el: 10, w: 15.5, h: 3, roll: 8, night: 1, alt: 62, earth: [4, -106, -150, 100], tags: 1 },
  fleetTall: { at: [-1.25, 0, 0], side: 'f', az: -30, el: 9, w: 21, h: 4, roll: 40, night: 1, alt: 62, earth: LOW, tags: 1 },
  mars:     { at: bay('mars', 86), az: -15, el: 8, w: 2.5, h: 2.6, roll: 86, night: 1, alt: 66, earth: LOW },
  pho:      { at: bay('pho', 84), az: 12, el: 13, w: 2.5, h: 2.6, roll: 84, night: 1, alt: 68, earth: LOW },
  wok:      { at: bay('wok', 86), az: -13, el: 12, w: 2.5, h: 2.6, roll: 86, night: 1, alt: 70, earth: LOW },
  gpu:      { at: bay('gpu', 84), az: 14, el: 6, w: 2.5, h: 2.6, roll: 84, night: 1, alt: 72, earth: LOW },
  google:   { at: bay('google', 86), az: -13, el: 10, w: 2.5, h: 2.6, roll: 86, night: 1, alt: 74, earth: LOW },

  contact:  { at: [15, -11.6, 0], side: 'l', az: -10, el: 9, w: 46, h: 40, roll: 38, night: 1, alt: 90, earth: [-.4, -11, -12.6, 13.6], aim: [.01, -.185], rise: [.655, .055] },
  invite:   { at: [15, -11.6, 0], side: 'l', az: -10, el: 9, w: 46, h: 40, roll: 38, night: 1, alt: 90, earth: [-.4, -11.7, -12.6, 13.6], aim: [.05, -.20], rise: [-.22, .19] },
  farewell: { at: [-9, -16.4, 0], az: -14, el: 9, w: 46, h: 40, roll: 14, night: 1, alt: 90, earth: [-.4, -12.3, -12.6, 13.6], aim: [.05, -.36], rise: [.42, .10] },
  contactTall: { at: [10, -1.5, 0], az: -10, el: 9, w: 40, h: 40, roll: 52, night: 1, alt: 90, earth: [-.4, -11, -12.6, 13.6], aim: [.0, -.035], rise: [.3, .16] },
};
function facing([ex, ey, ez, er], [ax, ay]) {                // where the line of sight meets the globe, and the turn that brings Cambridge there
  const n = Math.hypot(ax, ay, 1), d = [ax / n, ay / n, -1 / n], b = d[0] * ex + d[1] * ey + d[2] * ez, t = b - Math.sqrt(b * b - (ex * ex + ey * ey + ez * ez - er * er));
  const p = [(d[0] * t - ex) / er, (d[1] * t - ey) / er, (d[2] * t - ez) / er], la = PIN[0] * Math.PI / 180, turn = Math.asin(p[0] / Math.cos(la));
  return [(Math.atan2(Math.sin(la), Math.cos(la) * Math.cos(turn)) - Math.atan2(p[1], p[2])) * 180 / Math.PI, PIN[1] - turn * 180 / Math.PI];
}
for (const k in SHOTS) { const q = SHOTS[k] = { ...base, ...SHOTS[k] }; if (q.aim) q.face = facing(q.earth, q.aim); }

// Stops that go through the glass: which world, and the way you look at the start and the end of the stop (degrees to the right). Two more numbers: the same on a phone.
export const INSIDE = {
  desk: ['front', -4, 1, -1, 1], hackathon: ['mars', -7, 1, 4, 9], phone: ['phone', -3, -7], board: ['phone', 21, 15, 17, 13], switch: ['phone', 1, -2],
  mars: ['mars', 1, -7, 9, 4], pho: ['pho', -8, 8], wok: ['wok', -12, 11], gpu: ['gpu', 8, -10], google: ['google', -9, 8], river: ['river', 15, 21, 17, 19], hands: ['orion', 3, 6, 3, -2], skills: ['control', -2, 3, -2, 2], music: ['parade', -3, 4, -3, 3], newyork: ['parade', -30, -40, -34, -42], florida: ['parade', 27, 36, 30, 38], ratings: ['parade', 6, 12, 4, 10], boa: ['parade', -18, -26, -28, -36], nationals: ['parade', -18, -26, -28, -36],
};
const NAMES = ['google', 'gpu', 'wok', 'pho', 'mars', 'phone'];

export function createScene(canvas, { still = false, onProgress = () => {}, onSky = () => {}, pin, hint, flash, tags = {}, rooms = {}, pitch, guest = '', asked = false, onSlow = () => {} } = {}) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: !asked });      // drawn by the processor alone it would crawl: then main.js shows pictures
  const card = (() => { const gl = renderer.getContext(), more = gl.getExtension('WEBGL_debug_renderer_info'); return String(gl.getParameter(more ? more.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); })();
  if (!asked && /swiftshader|llvmpipe|softpipe|basic render/i.test(card)) { renderer.dispose(); throw new Error('no graphics card: ' + card); }      // remote desktops and many office computers: the pictures are better there from the first second
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(28, 1, .3, 900);
  const small = matchMedia('(max-width: 819px)').matches;
  const textures = new T.TextureLoader();
  let W = 1, H = 1, dpr = 1;

  // ---------- sky and stars ----------
  const quad = new T.PlaneGeometry(2, 2);
  const dark = { value: 0 };                                  // 1 is the hour before sunrise, when only the engines give light
  const dusk = { value: 0 };                                  // 1 is first light: deep blue above, fire along the clouds
  const sky = new T.Mesh(quad, new T.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { night: { value: 0 }, dark, dusk, dawn: { value: 0 }, horizon: { value: .5 }, aspect: { value: 1 }, sunAt: { value: new T.Vector2(.2, .5) } },
    vertexShader: 'varying vec2 p; void main(){ p = uv; gl_Position = vec4(position.xy, 1., 1.); }',
    fragmentShader: `varying vec2 p; uniform float night, dark, dusk, dawn, horizon, aspect; uniform vec2 sunAt;
      vec3 three(vec3 a, vec3 b, vec3 c, float t){ return t < .5 ? mix(a, b, t*2.) : mix(b, c, t*2.-1.); }
      void main(){
        vec3 top = three(vec3(.565,.690,.815), vec3(.085,.180,.345), vec3(.010,.016,.032), night);
        vec3 mid = three(vec3(.905,.928,.945), vec3(.470,.630,.780), vec3(.022,.040,.078), night);
        vec3 low = three(vec3(.878,.900,.920), vec3(.560,.690,.800), vec3(.014,.022,.044), night);
        float y = p.y - horizon; vec3 rise = mix(vec3(1.,.850,.655), vec3(.945,.930,.925), smoothstep(-.02, .20, y)); rise = mix(rise, vec3(.660,.785,.915), smoothstep(.10, .42, y)); rise = mix(rise, vec3(.330,.545,.820), smoothstep(.36, .95, y));
        vec3 c = y > 0. ? mix(mid, top, 1. - exp(-y*2.3)) : mix(mid, low, 1. - exp(y*5.));
        c = mix(c, y > 0. ? rise : mix(vec3(1.,.850,.655), vec3(.93,.90,.90), 1. - exp(y*5.)), dawn);
        float sun = exp(-3.2 * length((p - vec2(.10, .96)) * vec2(aspect, 1.)));
        c += sun * mix(vec3(.20,.16,.10), vec3(.05,.06,.09), night) * (1. - dawn);
        float d = length((p - sunAt) * vec2(aspect, 1.)); c += dawn * (vec3(1.,.62,.26) * exp(-d * 5.4) * .34 + vec3(1.,.90,.70) * exp(-d * 17.) * .5 + vec3(1.3,1.2,1.) * smoothstep(.040, .034, d));
        if (dusk > 0.) { vec3 e = mix(vec3(1.,.560,.225), vec3(.930,.330,.260), smoothstep(-.02, .13, y)); e = mix(e, vec3(.440,.190,.400), smoothstep(.08, .27, y)); e = mix(e, vec3(.110,.110,.330), smoothstep(.20, .46, y)); e = mix(e, vec3(.022,.035,.130), smoothstep(.38, .80, y)); if (y < 0.) e = mix(vec3(1.,.560,.225), vec3(.30,.16,.30), 1. - exp(y * 7.));
          e += vec3(1.,.50,.16) * exp(-d * 3.4) * .55 + vec3(1.,.82,.50) * exp(-d * 13.) * .7 + vec3(1.4,1.2,.9) * smoothstep(.040, .034, d); c = mix(c, e, dusk); }
        c = mix(c, vec3(.012,.020,.050) + vec3(.10,.10,.15) * exp(-abs(p.y - horizon) * 5.), dark);
        c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 200.;
        gl_FragColor = vec4(c, 1.); }` }));
  sky.frustumCulled = false; sky.renderOrder = -30; scene.add(sky);

  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const starAt = [], starSize = [];
  for (let i = 0; i < (small ? 900 : 1700); i++) {
    const u = rnd() * 2 - 1, a = rnd() * 6.2832, s = Math.sqrt(1 - u * u); starAt.push(400 * s * Math.cos(a), 400 * u, 400 * s * Math.sin(a));
    starSize.push(.7 + 2.1 * rnd() ** 7);
  }
  const starGeo = new T.BufferGeometry(); starGeo.setAttribute('position', new T.Float32BufferAttribute(starAt, 3)); starGeo.setAttribute('size', new T.Float32BufferAttribute(starSize, 1));
  const stars = new T.Points(starGeo, new T.ShaderMaterial({
    depthTest: false, depthWrite: false, blending: T.AdditiveBlending, uniforms: { night: { value: 0 }, dpr: { value: 1 } },
    vertexShader: 'attribute float size; uniform float dpr; varying float s; void main(){ s = size; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_PointSize = (size + .8) * dpr; }',
    fragmentShader: 'uniform float night; varying float s; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(.86,.92,1.) * (1. - smoothstep(.2, 1., d)) * night * (.28 + .3 * s), 1.); }' }));
  stars.frustumCulled = false; stars.renderOrder = -20; scene.add(stars);

  // ---------- Earth, drawn behind everything ----------
  const earth = new T.Group(); scene.add(earth);
  const eu = { nearDay: { value: null }, nearLights: { value: null }, near: { value: 0 }, naDay: { value: null }, naLights: { value: null }, na: { value: 0 }, rise: { value: 0 }, gain: { value: 1 }, day: { value: null }, lights: { value: null }, clouds: { value: null }, sun: { value: new T.Vector3(1, 0, 0) }, show: { value: 0 }, drift: { value: 0 } };
  const globe = new T.Mesh(new T.SphereGeometry(1, small ? 128 : 256, small ? 96 : 192), new T.ShaderMaterial({
    depthTest: false, depthWrite: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: eu,
    vertexShader: 'varying vec2 u; varying vec3 n, v; void main(){ u = uv; vec4 q = modelViewMatrix * vec4(position, 1.); v = normalize(-q.xyz); n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * q; }',
    fragmentShader: `varying vec2 u; varying vec3 n, v; uniform sampler2D day, lights, clouds, nearDay, nearLights, naDay, naLights; uniform vec3 sun; uniform float show, drift, near, na, rise, gain;
      void main(){
        vec3 N = normalize(n); float d = dot(N, sun), lit = smoothstep(-.10, .30, d), rim = 1. - max(0., dot(N, normalize(v)));
        vec3 land = texture2D(day, u).rgb; float c = texture2D(clouds, vec2(u.x + drift, u.y)).r;
        vec3 l = texture2D(lights, u).rgb; float glow = max(0., max(l.r, l.g) - .16);
        vec2 g = vec2((u.x * 360. - 180. + 130.) / 72., (u.y * 180. - 90. - 18.) / 38.), z = smoothstep(vec2(0.), vec2(.08), g) * smoothstep(vec2(0.), vec2(.08), 1. - g); float wide = na * z.x * z.y;               // sharper map of North America
        if (wide > 0.) { land = mix(land, texture2D(naDay, g).rgb * 1.1, wide); vec3 k = texture2D(naLights, g).rgb; glow = mix(glow, pow(max(0., k.r - .13), 1.25) * .72, wide); c *= 1. - .45 * wide; }
        vec2 h = vec2((u.x * 360. - 180. + 79.) / 14., (u.y * 180. - 90. - 38.) / 8.5), q = smoothstep(vec2(0.), vec2(.10), h) * smoothstep(vec2(0.), vec2(.10), 1. - h); float detail = near * q.x * q.y;   // sharper map of the US Northeast
        if (detail > 0.) { land = mix(land, texture2D(nearDay, h).rgb * 1.1, detail); vec3 k = texture2D(nearLights, h).rgb; glow = mix(glow, pow(max(0., k.r - .09), 1.5) * .56, detail); c *= 1. - .55 * detail; }
        vec3 dayCol = mix(land * 1.15, vec3(.96,.98,1.), c * .86) * (.12 + .95 * max(0., d));
        vec3 dark = land * vec3(.10,.15,.27) + vec3(.006,.012,.030) + mix(vec3(1.,.58,.24), vec3(1.,.84,.60), smoothstep(.05, .5, glow)) * glow * 3. * gain * (1. - c * .5) + vec3(.05,.07,.11) * c * .45;
        vec3 col = mix(dark, dayCol, lit);
        col += vec3(.28,.55,1.) * pow(rim, 3.2) * (.20 + .95 * smoothstep(-.35, .5, d));
        col += rise * vec3(1.,.50,.20) * pow(rim, 4.) * pow(max(0., dot(normalize(N.xy + 1e-4), normalize(sun.xy + 1e-4))), 9.) * 1.5;
        gl_FragColor = vec4(col, show * (1. - smoothstep(.965, 1., rim))); }` }));
  globe.renderOrder = -10; globe.frustumCulled = false;
  const halo = new T.Mesh(quad, new T.ShaderMaterial({
    depthTest: false, depthWrite: false, blending: T.AdditiveBlending, uniforms: { sun: eu.sun, show: eu.show, edge: { value: .8 } },
    vertexShader: 'varying vec2 p; void main(){ p = position.xy * 1.25; gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy * 1.25, 0., 1.); }',
    fragmentShader: `varying vec2 p; uniform vec3 sun; uniform float show, edge; void main(){ float r = length(p), o = max(0., r - edge);
      float side = smoothstep(-.7, .8, dot(p / max(r, .001), normalize(sun.xy + 1e-4)) * .9 + .1);
      gl_FragColor = vec4(vec3(.20,.46,1.) * exp(-o * 34.) * smoothstep(edge - .02, edge, r) * (.10 + .75 * side) * show, 1.); }` }));
  halo.renderOrder = -11; halo.frustumCulled = false; earth.add(globe, halo);
  let earthAsked = false;
  function loadEarth() {
    if (earthAsked) return; earthAsked = true;
    const get = (f, srgb) => textures.load(`img/${f}`, t => { t.anisotropy = 8; draw(); });
    eu.day.value = get('earth-day.webp'); eu.lights.value = get('earth-night.webp'); eu.clouds.value = get('earth-clouds.webp');
    for (const k of ['day', 'lights', 'clouds']) eu[k].value.wrapS = T.RepeatWrapping;
  }

  const flights = arcs(PIN), glare = sunrise(); globe.add(flights.group); scene.add(glare.mesh);
  let homeAsked = false;
  function loadHome() {
    if (homeAsked) return; homeAsked = true; let n = 0; const get = f => textures.load(`img/${f}`, t => { t.anisotropy = 8; if (++n === 2) { eu.near.value = still ? 1 : .001; draw(); } });
    eu.nearDay.value = get('home2-day.webp'); eu.nearLights.value = get('home2-night.webp');
    let m = 0; const wide = f => textures.load(`img/${f}`, t => { t.anisotropy = 8; if (++m === 2) { eu.na.value = still ? 1 : .001; draw(); } }); eu.naDay.value = wide('na-day.webp'); eu.naLights.value = wide('na-night.webp');
  }

  // ---------- clouds ----------
  const cu = { map: { value: null }, night: { value: 0 }, lift: { value: 0 }, time: { value: 0 }, glow: { value: 0 }, dawn: { value: 0 }, dark, dusk, engine: { value: new T.Vector3() } };
  const cloudMat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: cu,
    vertexShader: `attribute vec4 spot; attribute vec4 look; uniform float lift, time, glow; uniform vec3 engine; varying vec2 u; varying float far, near, soft; varying vec3 w;
      void main(){ u = vec2((look.y > 0. ? uv.x : 1. - uv.x) * .5 + mod(look.x, 2.) * .5, 1. - (floor(look.x / 2.) + 1. - uv.y) / 3.);
        vec3 c = spot.xyz; c.y -= lift; float span = 26. + abs(c.z) * 2.1; c.x = mod(c.x + time * look.w + span, span * 2.) - span;
        soft = 1. - smoothstep(.86, 1., abs(c.x) / span);
        vec2 blow = c.xy - engine.xy - vec2(0., -3.); float push = exp(-dot(blow, blow) * .035 - c.z * c.z * .02) * glow; c.xy += normalize(blow + 1e-4) * push * 3.4;   // the exhaust pushes the clouds aside
        vec4 q = viewMatrix * vec4(c, 1.); q.xy += position.xy * vec2(.5, .25) * spot.w * 1.0; w = c + vec3(position.xy * vec2(.5,.25) * spot.w, 0.);
        far = smoothstep(40., 185., -q.z); near = smoothstep(2.5, 9., -q.z); soft *= look.z; gl_Position = projectionMatrix * q; }`,
    fragmentShader: `uniform sampler2D map; uniform float night, glow, dawn, dark, dusk; uniform vec3 engine; varying vec2 u; varying float far, near, soft; varying vec3 w;
      void main(){ vec4 t = texture2D(map, u); float a = t.a * near * soft * (1. - smoothstep(.35, .95, night)); if (a < .004) discard;
        float l = pow(t.r, .85);
        vec3 lo = mix(vec3(.640,.705,.775), vec3(.10,.17,.29), night), hi = mix(vec3(1.,.998,.99), vec3(.50,.64,.80), night), haze = mix(vec3(.900,.925,.944), vec3(.30,.44,.62), night);
        lo = mix(lo, vec3(.640,.700,.800), dawn); hi = mix(hi, vec3(1.,.968,.925), dawn); haze = mix(haze, vec3(.990,.905,.810), dawn);
        lo = mix(lo, vec3(.105,.105,.265), dusk); hi = mix(hi, mix(vec3(.560,.330,.480), vec3(1.,.600,.400), far), dusk); haze = mix(haze, vec3(1.,.500,.270), dusk);
        vec3 c = mix(mix(lo, hi, l), haze, far * .82);
        c = mix(c, c * vec3(.070,.095,.185), dark); float fire = min(.92, glow * exp(-mix(.42, .26, dark) * length((w - engine) * vec3(1., .8, .4)))); c = mix(c, mix(vec3(1.,.50,.20), vec3(1.,.90,.68), l) * 1.02, fire);   // the exhaust lights the clouds
        gl_FragColor = vec4(min(c, 1.02) * a, a); }` });
  function cloudLayer(list, order) {
    const g = new T.InstancedBufferGeometry(); g.index = quad.index; g.attributes.position = quad.attributes.position; g.attributes.uv = quad.attributes.uv;
    list.sort((a, b) => a[2] - b[2]);
    g.setAttribute('spot', new T.InstancedBufferAttribute(new Float32Array(list.flatMap(c => c.slice(0, 4))), 4));
    g.setAttribute('look', new T.InstancedBufferAttribute(new Float32Array(list.flatMap(c => c.slice(4))), 4)); g.instanceCount = list.length;
    const m = new T.Mesh(g, cloudMat); m.frustumCulled = false; m.renderOrder = order; scene.add(m); return m;
  }
  const cloud = (x, y, z, s, a = 1) => [x, y, z, s, Math.floor(rnd() * 6), rnd() < .5 ? -1 : 1, a, .10 + rnd() * .12];
  const back = [], front = [];
  for (let i = 0, n = small ? 44 : 64; i < n; i++) { const t = i / (n - 1), z = -(5 + 165 * t ** 1.55), s = 15 + -z * .17 + rnd() * 9; back.push(cloud((rnd() * 2 - 1) * (26 - z * 2.1), -8.4 - rnd() * 2.6 + -z * .012, z, s)); }
  for (let i = 0; i < 13; i++) front.push(cloud(-24 + 48 * (i + rnd() * .7) / 13, -8.9 - rnd() * 1.6, 3.6 + rnd() * 8, 11 + rnd() * 6));
  for (let i = 0; i < 26; i++) back.push(cloud((rnd() * 2 - 1) * 60, 7 + i * 2.5 + rnd() * 4, -(14 + rnd() * 60), 13 + rnd() * 20, .9));
  for (let i = 0; i < 5; i++) front.push(cloud((rnd() * 2 - 1) * 22, 31 + i * 7, 4 + rnd() * 4, 9 + rnd() * 6, .7));
  cloudLayer(back, 1); cloudLayer(front, 5);

  const worlds = createWorlds(renderer, { small, still, puffs: cu.map, draw, guest });

  // ---------- light ----------
  const envScene = new T.Scene(); {
    const m = new T.Mesh(new T.SphereGeometry(20, 32, 16), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying float y; void main(){ y = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: 'varying float y; void main(){ vec3 c = y > 0. ? mix(vec3(.62,.70,.78), vec3(.24,.40,.66), smoothstep(0., .8, y)) : mix(vec3(.62,.70,.78), vec3(.40,.44,.49), smoothstep(0., -.7, y)); gl_FragColor = vec4(c, 1.); }' })); envScene.add(m);
    const panel = (w, h, x, y, z, v) => { const p = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(v, v * .97, v * .92), side: T.DoubleSide })); p.position.set(x, y, z); p.lookAt(0, 0, 0); envScene.add(p); };
    panel(7, 7, -9, 11, 6, 9); panel(16, 1.2, 0, 3.4, 14, 3.2); panel(3, 10, 14, 1, 3, 1.6);
  }
  const spaceScene = new T.Scene(); {                         // in space: black all around, one hard sun, blue light from the Earth below
    spaceScene.add(new T.Mesh(new T.SphereGeometry(20, 32, 16), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 y; void main(){ y = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: 'varying vec3 y; void main(){ vec3 c = vec3(.010,.013,.022) + vec3(.10,.24,.52) * smoothstep(.05, -.75, y.y) + vec3(.10,.13,.20) * pow(max(0., y.z), 3.); gl_FragColor = vec4(c, 1.); }' })));
    const panel = (w, h, x, y, z, v, b) => { const p = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(v, v * (b ? 1.15 : .97), v * (b ? 1.4 : .92)), side: T.DoubleSide })); p.position.set(x, y, z); p.lookAt(0, 0, 0); spaceScene.add(p); };
    panel(5, 5, -9, 11, 6, 14); panel(18, .7, 0, 2.6, 14, 1.6); panel(2.4, 9, 14, 2, 1, 1.5, 1);
  }
  const pm = new T.PMREMGenerator(renderer), skyDay = pm.fromScene(envScene, .015).texture, skySpace = pm.fromScene(spaceScene, .01).texture; scene.environment = skyDay;
  const sun = new T.DirectionalLight(0xfff3e4, 2.2); sun.position.set(-6, 8, 7); scene.add(sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .035; sun.shadow.radius = 3; sun.shadow.intensity = .85;
  { const c = sun.shadow.camera; c.left = c.bottom = -15; c.right = c.top = 15; c.near = 1; c.far = 70; }
  const bounce = new T.DirectionalLight(0x6fa4ff, 0); bounce.position.set(3, -8, 3); scene.add(bounce);

  // ---------- rocket ----------
  const lift = new T.Group(), ship = new T.Group(), hull = new T.Group(); scene.add(lift); lift.add(ship); ship.add(hull); hull.position.x = -MID;
  const C = new T.Vector3(), GLASS = .95, DEEP = -.05; let centred = false;
  const loads = [], lamps = [], title = new T.Group(); let NAMEW = 1, heart = null, life = null, ready = false;
  const smoke = createSmoke(cu, small ? 34 : 64, rnd); scene.add(smoke.mesh);
  const calls = createCalls(rnd); scene.add(calls.mesh);
  const engineAt = new T.Object3D(); engineAt.position.set(-MID - 1.6, 0, 0); ship.add(engineAt);
  const fire = new T.PointLight(0xff7a2a, 0, 9, 1.6); fire.position.set(-MID - 1.5, 0, 0); ship.add(fire);
  const fu = { time: { value: 0 }, power: { value: 1 }, night: cu.night };
  const flameMat = (core) => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: fu,
    vertexShader: 'varying float t; varying vec3 n, v, o; uniform float power; void main(){ t = 1. - uv.y; vec3 p = position; o = p; p.y = mix(0., p.y, .35 + .65 * power); vec4 q = modelViewMatrix * vec4(p,1.); v = normalize(-q.xyz); n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * q; }',
    fragmentShader: `varying float t; varying vec3 n, v, o; uniform float time, power, night;
      float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      void main(){ float f = abs(dot(normalize(n), normalize(v))); float k = ns(vec2(atan(o.x, o.z) * 2.2, t * 7. - time * 9.)) * .6 + ns(vec2(atan(o.x, o.z) * 5., t * 15. - time * 16.)) * .4;
        float a = pow(f, ${core ? '1.3' : '1.9'}) * pow(1. - t, ${core ? '1.1' : '1.5'}) * smoothstep(0., .04, t) * mix(1., .45 + k * 1.1, smoothstep(0., .6, t)) * min(1., power * 1.6);
        vec3 c = ${core ? 'mix(vec3(1.,.80,.46), vec3(1.,.98,.92), a)' : 'mix(vec3(1.,.30,.05), vec3(1.,.66,.26), a)'};
        a *= ${core ? '1.' : 'mix(.72, .85, night)'}; gl_FragColor = vec4(c * a * 1.1, a * mix(.9, .45, night)); }` });
  const plume = (r0, r1, len, core) => { const g = new T.CylinderGeometry(r0, r1, len, 40, 24, true); g.translate(0, -len / 2, 0); const m = new T.Mesh(g, flameMat(core)); m.rotation.z = -Math.PI / 2; m.position.x = -MID - .74; m.renderOrder = 2; ship.add(m); };
  plume(.86, .30, 6.4, false); plume(.62, .10, 4.0, true);
  const glowMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: true, blending: T.AdditiveBlending, uniforms: { power: fu.power, night: cu.night },
    vertexShader: 'varying vec2 p; void main(){ p = position.xy; vec4 q = modelViewMatrix * vec4(0.,0.,0.,1.); q.xy += position.xy * 5.4; gl_Position = projectionMatrix * q; }',
    fragmentShader: 'varying vec2 p; uniform float power, night; void main(){ float d = length(p); gl_FragColor = vec4(vec3(1.,.42,.12) * pow(max(0., 1. - d), 2.6) * power * mix(.38, .62, night), 1.); }' });
  const glow = new T.Mesh(quad, glowMat); glow.position.set(-MID - 1.5, 0, 0); glow.renderOrder = 3; glow.frustumCulled = false; ship.add(glow);

  const show = m => { m.onBeforeCompile = q => { q.fragmentShader = q.fragmentShader.replace('void main() {', DISPLAY + '\nvoid main() {').replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb = onScreen(gl_FragColor.rgb);').replace('#include <colorspace_fragment>', ''); }; return m; };
  const std = (color, roughness, metalness = 0, more = {}) => show(new T.MeshStandardMaterial({ color, roughness, metalness, ...more }));
  const LOOK = {
    Paint: std(0xffffff, .34), Graphite: std(0x23262a, .42, .35), Alu: std(0xb4b8bd, .32, 1), Steel: std(0xb9bdc2, .24, 1), PanelLine: std(0x55595e, .6), Ink: std(0x08090a, .45),
    Name: std(0xf6f8fc, .24, .05, { envMapIntensity: 1.3, emissive: 0xfff1e2, emissiveIntensity: .42 }),
    NameSide: std(0xe8541a, .38, .25, { envMapIntensity: 1.2, emissive: 0xc23a06, emissiveIntensity: .35 }),
    Bell: std(0x6d6763, .27, 1, { side: T.DoubleSide }), PortGlass: std(0x05070a, .04, 0, { envMapIntensity: 1.6 }),
  };

  const certs = createCertificates((...a) => std(...a), (f, ok) => textures.load(f, t => { ok(t); draw(); })); scene.add(certs.group);
  const globes = createGlobes(scene, { textures, still }); globes.changed = () => still && draw();
  const crew = createCrew((...a) => std(...a), rnd), cap = createCap((...a) => std(...a)); const bands = createBands((...a) => std(...a), { still }); const phone = createPhone({ renderer, show, still, small, redraw: () => still && draw() }); ship.add(crew.group, cap.group, bands.group); let tip = 5.6;

  async function load() {
    const names = NAMES, tex = f => new Promise((ok, no) => textures.load(`img/${f}`, t => { t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; step(); ok(t); }, undefined, no));
    let done = 0; const step = () => onProgress(++done / 10);
    const gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder);
    let move = {}; const [model, puffs, paint, walls, ...maps] = await Promise.all([
      fetch('rocket.json').then(r => r.json()).then(j => (move = j.move, gl.parseAsync(Uint8Array.from(atob(j.glb), c => c.charCodeAt(0)).buffer, ''))).then(g => (step(), g)),
      new Promise((ok, no) => textures.load('img/clouds.webp', t => { t.generateMipmaps = true; step(); ok(t); }, undefined, no)),
      tex('hull6.webp'), tex('bay6-walls.webp'), ...names.map(n => tex(`bay6-${n}.webp`)),
    ]);
    cu.map.value = puffs; paint.wrapS = paint.wrapT = T.RepeatWrapping; LOOK.Paint.map = paint;
    const lit = map => std(0x000000, .38, 0, { side: T.DoubleSide, emissive: 0xffffff, emissiveMap: map, envMapIntensity: .55 });
    const parts = {}; model.scene.traverse(o => { if (o.name) parts[o.name] = o; });
    const paintAll = (o, m) => o.traverse(q => { if (q.isMesh) q.material = typeof m === 'function' ? m(q.material) : m; });
    paintAll(parts.out, m => LOOK[m.name] || LOOK.Graphite); paintAll(parts.walls, lit(walls)); hull.add(parts.out, parts.walls);
    parts.out.traverse(q => { if (q.isMesh) q.castShadow = q.receiveShadow = true; });
    const pane = std(0x000000, .04, 0, { transparent: true, blending: T.AdditiveBlending, depthWrite: false, envMapIntensity: 1.1 });
    paintAll(parts.glass, pane); parts.glass.traverse(q => q.renderOrder = 2); hull.add(parts.glass);
    names.forEach((n, i) => {
      const o = parts['load_' + n], turn = new T.Group(); turn.position.set(BAY[n] + MID, 0, -.1); o.position.sub(turn.position); turn.add(o); const own = lit(maps[i]); lamps.push(own);
      for (const k in move) if (move[k].load === n) { const q = parts[k]; q.position.sub(turn.position); paintAll(q, own); turn.add(q); } hull.add(turn); loads.push(turn); paintAll(o, own);
      if (n === 'mars') { const d = parts.dome; d.position.sub(turn.position); const m = show(pane.clone()); m.envMapIntensity = 1.5; paintAll(d, m); d.traverse(q => q.renderOrder = 2); turn.add(d); }
      if (n === 'wok') { const f = parts.flame; f.position.sub(turn.position); paintAll(f, show(new T.MeshBasicMaterial({ color: new T.Color(2.2, .62, .10), transparent: true, opacity: .8, blending: T.AdditiveBlending, depthWrite: false }))); turn.add(f); }
    });
    parts.heart.position.set(0, 0, 0); heart = createPulse({ mesh: parts.heart, std, rnd, small, still }); heart.group.position.set(...HEART); scene.add(heart.group);
    life = createLife(parts, move);
    // the name: one line above the rocket, turned a little so its orange sides show. NAMEW is how wide it is before it is scaled to the window
    let at = 0; for (const n of ['name_david', 'name_juni']) { const o = parts[n], b = move[n].box; paintAll(o, m => LOOK[m.name] || LOOK.Name); o.traverse(q => { if (q.isMesh) q.castShadow = q.receiveShadow = true; }); const g = new T.Group(); g.add(o); g.position.x = at - b[0]; at += b[2] - b[0] + .25; title.add(g); }
    NAMEW = at - .25; scene.add(title);
    tip = new T.Box3().setFromObject(hull).max.x; ready = true;
  }

  // ---------- camera ----------
  const keys = ['x', 'y', 'z', 'az', 'el', 'w', 'h', 'cx', 'cy', 'aw', 'ah', 'roll', 'night', 'alt', 'flame', 'heart', 'ex', 'ey', 'ez', 'er', 'lat', 'lon', 'dawn', 'dusk', 'name', 'calls', 'certs', 'tags', 'crew', 'cap', 'bands', 'in', 'yaw', 'pitch', 'go', 'rise', 'rx', 'ry', 'lean', 'sunAz'];
  const tall = () => W < 820 || W / H < .95;
  const region = side => tall() ? [.5, side === 'b' ? .36 : .26, .98, side === 'b' ? .5 : .42] : side === 'b' ? [.5, .67, .92, .56] : side === 'f' ? [.73, .29, .46, .30] : side === 'h' ? [.5, H < 700 ? .462 : .482, .98, .40] : side === 'c' ? [.5, .50, .96, .98] : side === 'l' ? [.29, .52, .50, .84] : [.72, .52, .54, .86];
  // On a phone the whole rocket stands at a slant between the name and the words, as big as that room allows
  const wider = () => Math.max(0, W / 430 - 1), nameY = () => 121 + 92 * wider(); let words0 = 470;      // wider: an upright tablet gets everything bigger and lower
  const slant = () => { if (pitch?.offsetParent) words0 = pitch.offsetTop; const top = nameY() + 38 * (1 + wider()), low = words0 - 10, wide = W - 12, high = Math.max(150, low - top); let best = null;
    for (let d = 8; d <= 44; d++) { const c = Math.cos(rad(d)), q = Math.sin(rad(d)), w = LONG * FORE * c + q, h = LONG * FORE * q + 1.5 * c, k = Math.min(wide / w, high / h); if (!best || k >= best.k) best = { k, d, w, h }; }
    return { ...SHOTS.heroTall, at: [MIDDLE * Math.cos(rad(best.d)) - .5 * Math.sin(rad(best.d)), MIDDLE * Math.sin(rad(best.d)) - .7 * Math.cos(rad(best.d)), 0], roll: best.d, w: best.w, h: best.h, box: [.5, (top + high / 2) / H, wide / W, high / H] }; };
  // A small or sideways window: the name takes less room, and the rocket lies between it and the words
  const tight = () => !tall() && (W < 1180 || H < 600), nameW = () => tight() ? Math.min(.56, .84 * H / W) : .56, nameLow = () => tight() ? Math.max(60 + .185 * nameW() * W, H >= 600 ? .29 * H : 0) : .305 * H;
  const level = () => { if (pitch?.offsetParent) words0 = pitch.offsetTop; const top = nameLow() + 6, high = Math.max(80, words0 - (H < 480 ? 6 : 30) - top); return { ...SHOTS.hero, h: 3.3, box: [.5, (top + high / 2) / H, .98, high / H] }; };
  const vec = name => { if (tall() && SHOTS[name + 'Tall']) name += 'Tall'; const s = name === 'heroTall' ? slant() : name === 'hero' && tight() ? level() : SHOTS[name], words = H < 700 ? 480 : 545, r = s.box || region(s.side); let e = s.earth; if (r[2] > .9 && e[3] < 50 && !s.aim) e = [-.75, e[1] + .12, e[2] * 1.5, e[3]];   // on a phone, step back so the whole Earth fits
    let face = s.face, up = s.rise || [.4, .1]; if (s.rise && !tall()) { const k = Math.max(.78, Math.min(1.2, W / H / 1.94)); e = [e[0] * k, ...e.slice(1)]; face = facing(e, [s.aim[0] * k, s.aim[1]]); up = [up[0] * k, up[1]]; }      // a wider window spreads the picture out
    return [...s.at, s.az, s.el, s.w, s.h, ...r, s.roll, s.night, s.alt, s.flame, s.heart, ...e, ...face, s.dawn, s.dusk, s.name, s.calls, s.certs, s.tags, s.crew, s.cap, s.bands, 0, 0, 0, 0, s.rise ? 1 : 0, ...up, s.lean, s.sunAz]; };
  // the same stop from the inside: so close to the glass that the window's frame is out of the picture
  const within = (name, go) => { const [w, l, m, tl = l, tm = m] = INSIDE[name], [a, b] = tall() ? [tl, tm] : [l, m], q = vec(name), set = o => { for (const k in o) q[keys.indexOf(k)] = o[k]; }, asp = W / H, up = tall();
    set({ x: 0, y: BAY[w], z: .3, az: 0, el: 0, w: up ? .01 : 1.15 + .325 * asp, h: up ? 1.549 : .01, cx: .5, cy: .5, aw: 1, ah: 1, roll: 90, in: 1, yaw: mix(a, b, go), go }); return q; };
  let goal = null, now = null, pull = 3.2, clock = 0, launch = 1, opening = 0, hurry = false, mx = 0, my = 0, tx = 0, ty = 0, spinX = 0, spinY = 0, dragX = 0, dragY = 0, hot = null;
  let words = 1, world = null, worldShot = null, goalWorld = null, goalShot = null, lookX = 0, lookY = 0, toX = 0, toY = 0, cover = 0, looked = false, open = 1, toFree = 1;
  const Z = new T.Vector3(0, 0, 1), size = new T.Vector2(), V = new T.Vector3(), Q = new T.Quaternion(), M = new T.Matrix4(), E = new T.Vector3(), SUN = new T.Vector3();
  const v = {};
  function place(dt) {
    keys.forEach((k, i) => v[k] = now[i]);
    const show1 = liftoff(), up = 1 - (1 - launch) ** 3, idle = still ? 0 : Math.sin(clock * .7);
    const from = show1 ? show1.back || 0 : (v.name > .5 ? 24 : 15) * (1 - up), way = v.name > .5 ? rad(v.roll) : Math.PI / 2; lift.position.x = -from * Math.cos(way); lift.position.y = (show1?.y || 0) - from * Math.sin(way) + (show1 ? 0 : idle * .07);      // it comes in along its own way
    ship.rotation.x = rad(v.lean); ship.rotation.z = rad(v.roll) + (still ? 0 : Math.sin(clock * .43) * .006);
    loads.forEach((l, i) => { l.rotation.z = -ship.rotation.z; const on = NAMES[i] === hot ? 1 : 0, g = (1 + (.07 + .07 * v.name) * on) * (tall() ? 1 + .2 * v.name : 1), k = Math.min(1, dt * 7); l.scale.setScalar(l.scale.x + (g - l.scale.x) * k); const lamp = lamps[i]; lamp.emissiveIntensity += (1 + ((tall() ? .45 : 0) + .28 * on) * v.name - lamp.emissiveIntensity) * k;
      if (NAMES[i] === 'phone' && v.name > .5 && !still) { const r = clock % 4.8; if (r < 1.1) l.rotation.z += .045 * Math.sin(r * 62) * Math.sin(r / 1.1 * Math.PI); } });      // the cargo stays level whichever way the rocket points
    const fov = camera.fov, tan = Math.tan(rad(fov / 2)), aspect = W / H;
    const dist = Math.max(v.h / (2 * tan * v.ah), v.w / (2 * tan * aspect * v.aw)), out = 1 - ease(.2, .9, v.in), drift = still || held ? 0 : Math.sin(clock * .33) * 3.4 * ease(.6, 1, launch), az = rad(v.az + (mx * 6 + spinX + drift) * out), el = rad(Math.min(60, Math.max(-50, v.el + (my * 3.2 + spinY) * out)));
    camera.position.set(v.x + dist * Math.sin(az) * Math.cos(el), v.y + dist * Math.sin(el), v.z + dist * Math.cos(az) * Math.cos(el));
    if (v.name > .01 || centred) { centred = v.name > .01; C.copy(camera.position); ship.updateWorldMatrix(true, false); ship.worldToLocal(C); const k = (DEEP - C.z) / (GLASS - C.z); loads.forEach((l, i) => { const x = BAY[NAMES[i]]; l.position.x = x + MID + ((C.x + k * (x - C.x)) - x) * v.name; l.position.y = (C.y - k * C.y) * v.name; }); }
    V.set(v.x, v.y, v.z); if (show1) { const q = show1.shake * v.h; V.x += q * (Math.sin(clock * 61) + Math.sin(clock * 37.3)); V.y += q * (Math.sin(clock * 53.7) + Math.sin(clock * 29.1)); } camera.lookAt(V); camera.setViewOffset(W, H, -(v.cx - .5) * W, -(v.cy - .5) * H, W, H); camera.updateMatrixWorld();
    const NAMEAT = tall() ? [.045, nameY() / H, .79] : [.047, nameLow() / H, nameW()]; title.visible = v.name > .01; { const wide = 2 * dist * tan * aspect, high = wide / aspect, k = wide * NAMEAT[2] / NAMEW, turn = rad(SHOTS.hero.az); title.scale.setScalar(k); title.rotation.y = turn - .10; title.position.set(v.x, v.y + high * (v.cy - NAMEAT[1]), v.z); title.position.x += Math.cos(turn) * wide * (NAMEAT[0] - v.cx); title.position.z -= Math.sin(turn) * wide * (NAMEAT[0] - v.cx); } title.position.y += 6 * (1 - (opening ? ease(.60, .94, launch) : ease(0, .55, launch))) + (still ? 0 : Math.sin(clock * .6) * .03);
    camera.updateMatrixWorld(); certs.update(dt, v.certs, az, tall(), camera, still ? 0 : mx, still ? 0 : my); life?.update(clock, still); crew.update(still ? 0 : clock, v.crew, camera, ship); bands.update(still ? 0 : dt, still ? 0 : clock, v.bands, camera, ship, tall()); cap.update(still ? 0 : clock, v.cap, ship.rotation.z, tip);
    calls.mesh.visible = v.calls > .02; calls.uniforms.show.value = v.calls; calls.uniforms.time.value = still ? 4 : clock; calls.uniforms.size.value.set(W, H); if (calls.mesh.visible) calls.mesh.position.set(BAY.phone, 0, 0).applyAxisAngle(Z, ship.rotation.z).add(lift.position);
    const n = v.night, dawn = v.dawn; dusk.value = v.dusk * (1 - (show1?.dark || 0));  sky.material.uniforms.dawn.value = cu.dawn.value = dawn; sky.material.uniforms.night.value = n; cu.night.value = n; cu.lift.value = v.alt; stars.material.uniforms.night.value = Math.max(ease(.45, 1, n), dark.value * .9, dusk.value * .62); stars.position.copy(camera.position);
    V.set(camera.position.x - 300 * Math.sin(az), camera.position.y, camera.position.z - 300 * Math.cos(az)).project(camera); sky.material.uniforms.horizon.value = Math.min(1.4, Math.max(-.6, V.y * .5 + .5 - .01)); sky.material.uniforms.aspect.value = aspect;
    V.set(camera.position.x + 300 * Math.sin(rad(v.sunAz)), camera.position.y + 16, camera.position.z - 300 * Math.cos(rad(v.sunAz))).project(camera); sky.material.uniforms.sunAt.value.set(V.x * .5 + .5, V.y * .5 + .5);
    fu.power.value = show1 ? show1.power : v.flame * (1 + .5 * (1 - up)); cu.glow.value = (.6 + .3 * v.name) * fu.power.value; engineAt.getWorldPosition(cu.engine.value); fire.intensity = (26 + 60 * (show1?.dark || 0)) * fu.power.value; smoke.uniforms.power.value = fu.power.value; smoke.mesh.visible = n < .5; smoke.uniforms.back.value.set(-Math.cos(ship.rotation.z), -Math.sin(ship.rotation.z) * Math.cos(ship.rotation.x), -Math.sin(ship.rotation.z) * Math.sin(ship.rotation.x));
    const dim = dark.value = show1?.dark || 0; onSky(Math.max(dim, dusk.value, mix(n, 1, ease(.25, .7, v.in)))); scene.environment = n > .5 ? skySpace : skyDay; scene.environmentIntensity = n > .5 ? mix(.55, 1.05, n * 2 - 1) : mix(mix(.92, .78, dawn), .35, n * 2) * (1 - .90 * dim) * (1 - .52 * dusk.value);
    sun.intensity = mix(mix(2.2, 3.3, dawn), 3.4, n) * (1 - .97 * dim); sun.color.setRGB(1, mix(mix(.905, .66, dawn), .97, n), mix(mix(.80, .36, dawn), .93, n)); bounce.intensity = mix(0, .8, n) + .35 * dim + .9 * dusk.value;
    sun.target.position.set(v.er < 50 && n > .9 ? 0 : Math.max(-4, Math.min(4, v.x)), 0, 0); sun.position.set(mix(-12, -21, dawn), mix(16, 6.5, dawn), mix(14, 11, dawn)).add(sun.target.position); sun.shadow.intensity = mix(.62, .95, n);
    // Earth hangs in front of the camera, whatever the camera is doing
    const show = ease(.5, 1, n); eu.show.value = show; earth.visible = show > .001; if (n > .02) loadEarth(); if (n > .5 && (v.er < 50)) loadHome(); for (const k of ['near', 'na']) if (eu[k].value && eu[k].value < 1) eu[k].value = Math.min(1, eu[k].value + dt * 1.6);
    const rise = eu.rise.value = show * ease(.35, 1, v.rise); flights.group.visible = glare.mesh.visible = rise > .002; flights.uniforms.show.value = glare.uniforms.show.value = rise; flights.uniforms.time.value = still ? 5.2 : clock; flights.uniforms.view.value.set(W, H); const close = v.er / Math.max(.1, Math.hypot(v.ex, v.ey, v.ez) - v.er), calm = 1 - .5 * ease(1, 3.5, close); eu.gain.value = 1 - .40 * ease(1, 3.5, close); flights.uniforms.show.value *= calm; flights.ring.scale.setScalar(Math.max(.2, Math.min(1.7, .52 / close)));
    if (rise > .002) { glare.mesh.position.set(v.rx, v.ry, -1).multiplyScalar(12).applyMatrix4(camera.matrixWorld); glare.mesh.quaternion.copy(camera.quaternion); glare.mesh.scale.setScalar(12 * (tall() ? .16 : .34) * (.6 + .4 * rise)); }
    if (earth.visible) {
      E.set(v.ex, v.ey, v.ez); earth.position.copy(E).applyMatrix4(camera.matrixWorld); earth.scale.setScalar(v.er); earth.quaternion.copy(camera.quaternion);
      const la = rad(v.lat), lo = rad(v.lon); globe.quaternion.setFromEuler(new T.Euler(la, -lo - Math.PI / 2, 0, 'XYZ'));
      SUN.set(.86, .26, v.er > 50 ? -.12 : mix(-.16, -.42, ease(4, 12, v.er))).normalize(); if (v.rise > 0) SUN.lerp(V.set(v.rx, v.ry, -1).normalize(), v.rise).normalize(); eu.sun.value.copy(SUN); const D = E.length(), s = v.er / D; halo.quaternion.identity(); halo.position.set(0, 0, 0);
      halo.lookAt(camera.position); halo.scale.setScalar(1.25 / Math.sqrt(Math.max(.02, 1 - s * s))); halo.material.uniforms.edge.value = .8; 
    }
    heart?.update(clock, v.heart);
    globes.update({ show: v.tags * ease(.9, 1, launch), dt, clock, W, H, tall: tall(), floor: words * H, camera, cx: v.cx, cy: v.cy, hot, mx, my, from: (n, out) => out.set(BAY[n], 0, .6).applyAxisAngle(Z, ship.rotation.z).add(lift.position) });
    phone.update({ dt, clock, W, H, tall: tall(), floor: words * H, mx, my, spinX, spinY });
    if (globes.deep && globes.waited > 1 && (cover === 2 || globes.waited > 6)) globes.done();
    if (pin) {
      const on = v.er < 50 && show > .96 && goal && Math.abs(v.er - goal[keys.indexOf('er')]) < .12;
      if (on) { const la = rad(PIN[0]), lo = rad(PIN[1]); V.set(Math.cos(la) * Math.cos(lo), Math.sin(la), -Math.cos(la) * Math.sin(lo)); globe.updateWorldMatrix(true, false); V.applyMatrix4(globe.matrixWorld).project(camera); const x = (V.x * .5 + .5) * W; pin.classList.toggle('under', W < 820); pin.classList.toggle('left', W >= 820 && x > W - 225); pin.style.transform = `translate(${x.toFixed(1)}px, ${((.5 - V.y * .5) * H).toFixed(1)}px)`; }
      pin.classList.toggle('on', !!on);
    }
  }
  // The first seconds on Home. You stand under the engines while they light, the rocket climbs over you, and its fire fills the
  // screen. When the light clears you are above the clouds, and it comes up through them next to the name.
  const OPEN = 5, CUT = .50, NIGHT = window.__N ?? .34;                                  // seconds in all, and the moment behind the light
  function liftoff() {
    const on = opening && launch < 1; if (flash) { const f = on ? Math.max(0, 1 - Math.abs(launch - CUT) / (launch < CUT ? .10 : .17)) : 0; flash.style.opacity = (f * f * (3 - 2 * f)).toFixed(3); } document.documentElement.classList.toggle('opening', on && launch < CUT); if (!on) return null;
    const t = launch * OPEN, up = tall();
    if (launch < CUT) {
      const go = Math.max(0, t - 1.15), lit = ease(.10, .30, t) * (.42 + .18 * Math.sin(t * 47) * Math.sin(t * 31)) + ease(.75, 1.15, t) * .85;
      Object.assign(v, { x: -.62, y: -8.7 + go * go * 1.5, z: 0, az: 34 - t * 7, el: -27 + t * 3, w: up ? 5.4 : 8.4, h: up ? 6.6 : 6.2, roll: 87, alt: -4, name: 0, night: NIGHT, dawn: 1 });
      return { dark: 1, y: go * go * 6.2, power: lit * (1 + go * .35), shake: .0012 * ease(.1, .3, t) + .0052 * ease(.75, 1.3, t) };
    }
    const k = 1 - (1 - (launch - CUT) / (1 - CUT)) ** 3; v.az += 15 * (1 - k); v.el -= 7 * (1 - k); v.w *= 1 - .16 * (1 - k); v.h *= 1 - .16 * (1 - k);
    return { back: 24 * (1 - k), power: v.flame * (1 + .7 * (1 - k)), shake: .0032 * (1 - k) ** 2 };
  }
  // the world behind the glass: where you stand and look in there
  function enter(dt) {
    if (!world) { cover = 0; return; }
    const k = still ? 1 : 1 - Math.exp(-dt * 7); lookX += (toX - lookX) * k; lookY += (toY - lookY) * k; open += (toFree - open) * (still ? 1 : 1 - Math.exp(-dt * 5)); if (v.in < .12) toX = toY = 0;
    const up = tall(), sway = still ? 0 : 1, inside = ease(.3, 1, v.in);
    cover = worlds.aim({ name: world, x: BAY[world], main: camera, ship: ship.matrixWorld, inside: v.in, W, H, w: size.x, h: size.y, time: clock, dt, tall: up,
      yaw: (v.yaw + lookX + mx * 5) * inside - v.az * .8 * (1 - inside), pitch: (v.pitch - (up ? 6 * (1 - ease(.5, .95, open)) : 0) + lookY + my * 3) * inside - v.el * .8 * (1 - inside),
      lean: [mx * .7 + sway * Math.sin(clock * .31) * .30, my * .5 + sway * Math.sin(clock * .43) * .16, (inside - 1) * 1.1 + v.go * .75], cx: up ? .5 : .67, cy: up ? mix(.29, .47, ease(.45, .95, open)) : .5, floor: up ? Math.max(.62, Math.min(1, open + .06)) : 1 });
    if (hint) hint.classList.toggle('on', cover === 2 && !looked && open > .45 && v.in > .97);
  }
  // the names under the glass worlds
  function label() {
    const on = v.tags > .93 && !globes.deep; for (const n in tags) { const el = tags[n], b = globes.spot(n); el.classList.toggle('on', on && !!b); if (!on || !b) continue; el.style.transform = `translate(calc(${b.x.toFixed(1)}px - 50%), ${(b.y + b.r).toFixed(1)}px)`; }
  }
  // the names under the rocket's windows on the first screen
  function names() {
    const on = v.name > .9 && launch > .93 && v.in < .05; for (const n in rooms) { const el = rooms[n]; if (!on) { el.classList.remove('on'); continue; }
if (tall()) { V.set(BAY[n], 1.1, 0).applyMatrix4(ship.matrixWorld).project(camera); const gap = 2 + 8 / Math.tan(Math.max(.2, ship.rotation.z)), x = (V.x * .5 + .5) * W - gap, y = (.5 - V.y * .5) * H, left = x > el.offsetWidth; if (!left) V.set(BAY[n], -.8, 0).applyMatrix4(ship.matrixWorld).project(camera); el.classList.add('on'); el.style.transform = left ? `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-100%, -50%)` : `translate(${((V.x * .5 + .5) * W + gap).toFixed(1)}px, ${((.5 - V.y * .5) * H).toFixed(1)}px) translate(0, -50%)`; continue; }      // on a phone: beside the slanted rocket, like steps
      V.set(BAY[n], -1.16, GLASS).applyMatrix4(ship.matrixWorld).project(camera); const x = (V.x * .5 + .5) * W, y = (.5 - V.y * .5) * H, half = el.offsetWidth / 2; el.classList.toggle('on', x > half + 4 && x < W - half - 4); el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translateX(-50%)`; }
  }
  // ---------- drawing, with glow where the device can keep up ----------
  let shine = createGlow(renderer, small);
  function paint() { label(); names(); if (shine) { const n = Math.max(v.night, v.in); shine.uniforms.night.value = n; shine.cut = mix(1.03, .96, n); shine.uniforms.time.value = clock; shine.uniforms.amount.value = mix(mix(mix(.55, .75, v.dawn), .85, v.night), .50, ease(.3, .9, v.in)); shine.render(both); } else { renderer.setRenderTarget(null); both(); } }
  function both() {                                            // the sky and the rocket first, unless the world covers them
    if (cover < 2) renderer.render(scene, camera); if (phone.scene.visible) { renderer.autoClear = false; renderer.clearDepth(); renderer.render(phone.scene, phone.camera); renderer.autoClear = true; } if (!cover) return;
    renderer.autoClear = false; if (cover === 2) renderer.clear(); else renderer.clearDepth(); renderer.render(worlds.scene, worlds.camera); renderer.autoClear = true;
  }
  function draw() { if (!ready || !now) return; if (still) { world = goalWorld || world; worldShot = goalShot || worldShot; } place(0); enter(0); paint(); }

  // ---------- running ----------
  let last = 0, stopped = false, heavy = 0; const IN = keys.indexOf('in');
  function frame(t) {
    if (stopped) return; requestAnimationFrame(frame); if (!ready || !goal || document.hidden) { last = t; return; }
    const raw = (t - last) / 1000, dt = Math.min(.05, raw); last = t; clock += dt; cu.time.value = clock; fu.time.value = clock; eu.drift.value = clock * .00035;
    if (launch < 1) launch = Math.min(1, launch + dt / (hurry ? .9 : opening ? OPEN : 3.4));
    // one window at a time: leave the world you are in through its glass before going into another one
    let to = goal, fast = pull; if (goalWorld && goalWorld !== world) { if (world && now[IN] > .06) { to = vec(worldShot); fast = 4.6; } else { world = goalWorld; worldShot = goalShot; } }
    const k = 1 - Math.exp(-dt * fast); now = now.map((a, i) => a + (to[i] - a) * k); mx += (tx - mx) * k; my += (ty - my) * k; if (!held) { dragX *= Math.exp(-dt * 2.2); dragY *= Math.exp(-dt * 2.2); } spinX += (dragX - spinX) * Math.min(1, dt * 8); spinY += (dragY - spinY) * Math.min(1, dt * 8);
    // While you scroll, the picture may be drawn with fewer dots to stay smooth. Half a second after you stop, it is drawn again with every dot your screen has.
    const calm = clock - stirred > .5 && !held && launch === 1 && cover !== 1 && restOk; if (calm !== resting && (resting || most() > dpr * 1.06)) { resting = calm; restTimes = []; dots(calm ? most() : dpr); }
    place(dt); enter(dt); paint();
    if (resting) { if (raw < 3) restTimes.push(raw); if (restTimes.length >= 20) { const mid = restTimes.sort((a, b) => a - b)[10]; restTimes = []; if (mid > .07) { restOk = resting = false; dots(dpr); paint(); } } return; }
    if (cover !== wasCover) { wasCover = cover; times = []; spent = 0; }                       // the flight through the glass draws both sides, so it doesn't count
    if (raw > .3) { crawl++; weary += Math.min(raw, 3); } else crawl = weary = 0;                 // six pictures in a row that took a third of a second each, or three that took four seconds: nothing in tune() can save that
    if (!asked && (crawl > 5 || (crawl > 2 && weary > 4))) { onSlow(); return; }
    if (raw < 3 && cover !== 1 && launch === 1) { spent += raw; times.push(raw); }
    if (times.length >= 45 || (spent > 1.5 && times.length >= 9)) { const mid = times.sort((a, b) => a - b)[times.length >> 1]; times = []; spent = 0; settled = true; tune(mid); }   // the middle one, so a single hiccup while loading doesn't count
  }
  // Keep it smooth: draw fewer pixels on a slower phone or laptop. A phone in low power mode, or a page inside another page, is held at 30 pictures
  // a second whatever it draws. So every cut is checked: if it didn't make things faster, the sharp picture comes back and stays.
  let crawl = 0, weary = 0, stirred = 0, resting = false, restOk = true, restTimes = [], wasCover = 0, slow = 0, spent = 0, times = [], settled = false, limit = .026, cut = null;
  function tune(t) {
    if (cut) { const c = cut; cut = null; if (c.cover !== cover) { c.undo(); slow = 0; return; } if (t > c.t * .88) { c.undo(); limit = Math.max(limit, t * 1.25); slow = 0; return; } }
    if (t > .085) {                                         // no graphics card, as on many office computers: drop the extras at once
      if (!asked && t > .13 && ++heavy > 2 && (dpr <= .5 || t > .4)) { onSlow(); return; }      // still a slide show with the least there is to draw
      if (shine) { shine.free(); shine = null; } if (sun.castShadow) { sun.castShadow = false; sharp(Math.min(dpr, 1)); } else if (dpr > .5) sharp(Math.max(.5, dpr * .75));
    } else if (t > limit && ++slow > 1) {
      slow = 0; const was = dpr, low = small ? 1.3 : 1;
      if (dpr > low + .05) { cut = { t, cover, undo: () => sharp(was) }; sharp(Math.max(low, dpr * .8)); }
      else if (shine) { shine.free(); shine = null; cut = { t, cover, undo: () => { shine = createGlow(renderer, small); sharp(dpr); } }; }
      else if (!small && dpr > .76) { cut = { t, cover, undo: () => sharp(was) }; sharp(Math.max(.75, dpr * .85)); }
    }
  }
  const most = () => { const own = devicePixelRatio || 1; return Math.max(Math.min(own, 1), Math.min(own, small ? 2.6 : 2, Math.sqrt(5.6e6 / (W * H)))); };
  function sharp(q) { dpr = q; if (!resting) { dots(q); if (ready && now) paint(); } }                       // a new size empties the canvas, so draw at once
  function dots(dpr) { renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); renderer.getDrawingBufferSize(size); shine?.size(size.x, size.y); stars.material.uniforms.dpr.value = dpr; }
  function resize() {
    W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight; if (!settled) dpr = still ? most() : Math.min(devicePixelRatio || 1, small ? 2 : 1.75);
    dots(resting ? most() : dpr); camera.aspect = W / H; camera.updateProjectionMatrix();
  }
  resize();
  if (!still) addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { tx = e.clientX / W * 2 - 1; ty = 1 - e.clientY / H * 2; } }, { passive: true });

  // Drag to look around. Outside, with the mouse, the rocket turns and swings back. Inside a world, with a finger or the mouse, you look around and stay.
  let held = false, moved = 0, px = 0, py = 0;
  const grab = e => { const inside = v.in > .6; if ((still && !inside) || (!inside && e.pointerType !== 'mouse') || e.button || !e.isPrimary || e.target.closest('a, button, .text, header, dialog')) return; held = true; moved = 0; px = e.clientX; py = e.clientY; };
  const drag = e => {
    if (!held || !e.isPrimary) return; const x = e.clientX - px, y = e.clientY - py; px = e.clientX; py = e.clientY; moved += Math.abs(x) + Math.abs(y); if (moved > 6) getSelection()?.removeAllRanges();
    if (v.in > .6) { const s = 150 / H; toX = Math.max(-85, Math.min(85, toX - x * s)); toY = Math.max(-26, Math.min(26, toY + y * s * .7)); if (moved > 30) looked = true; if (still) draw(); }
    else { dragX = Math.max(-75, Math.min(75, dragX - x * .22)); dragY = Math.max(-28, Math.min(34, dragY + y * .16)); }
  };
  const drop = () => held = false; addEventListener('pointerdown', grab); addEventListener('pointermove', drag, { passive: true }); addEventListener('pointerup', drop); addEventListener('pointercancel', drop); addEventListener('blur', drop);
  addEventListener('keydown', e => { const d = { ArrowLeft: -14, ArrowRight: 14 }[e.key]; if (!d || !(v.in > .6) || e.altKey || e.metaKey || e.ctrlKey || document.querySelector('dialog[open]')) return; toX = Math.max(-85, Math.min(85, toX + d)); looked = true; if (still) draw(); });

  const ray = new T.Raycaster(), box = new T.Box3();
  return {
    stop() { stopped = true; now = null; try { renderer.dispose(); renderer.forceContextLoss(); } catch {} },
    load, resize, soon: shots => { if (shots.includes('fleet')) globes.want(); return worlds.soon([...new Set(shots.map(n => INSIDE[n]?.[0]).filter(Boolean))]); },
    // fly: shot a, shot b and how far between them; quick jumps when motion is turned off
    // Between two worlds the way goes out through one window and in through the next. go: how far along stop a you have scrolled. free: how much of the screen is above the words.
    fly(a, b, t, speed = 3.2, go = 0, free = 1) {
      phone.want((a === 'contact' ? 1 - ease(.1, .6, t) : 0) + (b === 'contact' && b !== a ? ease(.4, .9, t) : 0)); if (goal) stirred = clock; toFree = free; words = free; hurry = a !== 'hero' || t > .04;              // whoever scrolls or leaves doesn't have to wait for the opening
      const wa = INSIDE[a]?.[0], wb = INSIDE[b]?.[0], path = [], long = [];
      if (a === b || t <= 0) path.push(wa ? within(a, go) : vec(a)); else if (t >= 1) path.push(wb ? within(b, 0) : vec(b));
      else if (wa && wa === wb) { path.push(within(a, 1), within(b, 0)); long.push(1); }
      else { if (wa) { path.push(within(a, 1)); long.push(.8); } path.push(vec(a)); long.push(wa && wb ? .7 : 1); path.push(vec(b)); if (wb) { path.push(within(b, 0)); long.push(.8); } if (!wa && !wb) long.length = 1; }
      let i = 0, q = t * long.reduce((x, y) => x + y, 0); while (i < long.length - 1 && q > long[i]) q -= long[i++];
      const A = path[i], B = path[i + 1]; goal = B ? A.map((x, j) => mix(x, B[j], Math.min(1, q / long[i]))) : A;
      const near = goal[IN] > .001 ? (B && B[IN] > A[IN] ? b : a) : null, at = t >= 1 ? b : near; goalWorld = at && INSIDE[at] ? INSIDE[at][0] : null; goalShot = goalWorld ? at : null; worlds.want([...new Set([wa, wb].filter(Boolean))]);
      pull = speed; if (!now || still) now = goal.slice(); if (still) draw();
    },
    thingAt: (x, y) => ready && now && v.in > .9 && world ? worlds.thing(world, x / W, y / H) : -1, point: i => world && worlds.point(world, i), strike: (n, i, quiet) => worlds.strike(n, i, quiet), step: n => worlds.step(n),
    // turn to look at something: how many degrees to the right it stands
    face(yaw) { if (v.in > .5) { toX = yaw - v.yaw; toY = 0; looked = true; } },
    phone, phoneAt: (x, y) => ready && now ? phone.at(x, y, W, H) : null, call: i => worlds.call(i), roomAt: (x, y) => ready && now && v.in > .9 ? worlds.room(x / W, y / H) : -1, get inside() { return v.in || 0; }, get world() { return world; }, get height() { return v.night || 0; }, get power() { return v.flame || 0; },
    start({ intro = false, full = false } = {}) { if (still) { draw(); return; } if (intro) { launch = 0; opening = full ? 1 : 0; } last = performance.now(); requestAnimationFrame(frame); },
    get dragged() { return moved > 6; }, get dragging() { return held && moved > 6; },
    hover(n) { hot = n; },
    // into one of the glass worlds. go: moves the page to its section
    dive(n, go) { if (still || !(v.tags > .5) || !globes.spot(n)) return false; worlds.want([n]); return globes.dive(n, () => { go(); now = goal.slice(); world = goalWorld; worldShot = goalShot; lookX = lookY = toX = toY = 0; }); }, focus(i) { certs.focus(i); if (still) draw(); },
    // the hospital wristbands
   
    sign(words) { worlds.sign(words); },
    asks(list) { bands.set(list); }, ask(i) { bands.focus(i); if (still) draw(); }, askAt(x, y) { if (!ready || !now || v.bands < .6) return -1; ray.setFromCamera(new T.Vector2(x / W * 2 - 1, 1 - y / H * 2), camera); const q = ray.intersectObjects(bands.hits, false)[0]; return q ? q.object.userData.i : -1; },
    // which certificate is under the pointer, if any
    certAt(x, y) { if (!ready || !now || v.certs < .6) return -1; ray.setFromCamera(new T.Vector2(x / W * 2 - 1, 1 - y / H * 2), camera); const q = ray.intersectObjects([...certs.cards, hull], true)[0]; return q && q.object.userData.i !== undefined ? q.object.userData.i : -1; },
    // the screens on the Skills stop
    skill(i) { worlds.strike('control', i); },
    // the heart: push it, color its line (1 is the right pace, -1 is not), and find out if it is under the pointer
    crew(k) { crew.fly(k); }, push() { heart?.push(); }, tone(k) { heart?.tone(k); }, heartAt(x, y) { return !!(ready && now && v.heart > .6 && heart.hit(x / W * 2 - 1, 1 - y / H * 2, camera)); },
    // which bay is under the pointer, if any
    bayAt(x, y) {
      if (!ready || !now || v.certs > .6 || v.bands > .5 || v.in > .3) return null; ray.setFromCamera(new T.Vector2(x / W * 2 - 1, 1 - y / H * 2), camera); if (v.tags > .5) return globes.at(x, y); const r = ray.ray.clone(); ship.updateMatrixWorld(); r.applyMatrix4(M.copy(ship.matrixWorld).invert());
      for (const n in BAY) { box.min.set(BAY[n] - .8, -.8, -1); box.max.set(BAY[n] + .8, .8, 1); if (r.intersectsBox(box)) return n; } return null;
    },
  };
}
