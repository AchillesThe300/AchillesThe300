// Professional Skills: mission control (blender/world_control.py). Six small screens, one for every group of skills. The one you pick
// plays on the giant screen as a live scene made of those skills. The words are the ones in index.html.
import * as T from './vendor/three/three.module.min.js';

const BIG = { x: 0, y: .95, z: -13.97, w: 11.6, h: 5.2 }, SMALL = { x: -4.875, step: 1.95, y: -2.53, z: -13.97, w: 1.80, h: 1.12 };
const GROUPS = [
  ['Hospital', '50+', 'calls a day', ['Switchboard', 'Alarm monitoring', 'Emergency code response'], '#ff6a2b'],
  ['People', '90', 'minute workshops', ['Workshop delivery', 'Mentoring'], '#ffb52e'],
  ['IT and security', '2', 'Google certificates', ['Networking', 'Linux', 'System administration', 'SIEM tools', 'Intrusion detection'], '#39d98a'],
  ['Data', '18', 'datasets in Wall-Life', ['Spreadsheets', 'SQL', 'Tableau', 'Python', 'Statistics', 'Regression analysis', 'Predictive modeling'], '#4aa8ff'],
  ['AI and cloud', 'GPU', 'computing for AI', ['NVIDIA NGC', 'NemoClaw', 'Google Cloud', 'Firebase', 'Cloudflare Workers'], '#86e02c'],
  ['Web and apps', '3', 'live projects', ['HTML', 'CSS', 'JavaScript', 'Flutter', 'Git'], '#ff7ab0'],
];
const FONT = '"Host Grotesk", sans-serif', PI2 = Math.PI * 2, ease = x => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3, wave = (n, k) => { const s = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
// one heartbeat, x from 0 to 1
const beat = x => .10 * Math.exp(-(((x - .20) / .030) ** 2)) - .16 * Math.exp(-(((x - .335) / .012) ** 2)) + Math.exp(-(((x - .37) / .014) ** 2)) - .28 * Math.exp(-(((x - .405) / .014) ** 2)) + .20 * Math.exp(-(((x - .60) / .050) ** 2));

export function createControl({ live, mesh, copies, quad, small, still, shared, draw }) {
  const W = 1856, H = 832, K = small ? .56 : 1, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W * K; c.height = H * K;
  const map = new T.CanvasTexture(c); map.colorSpace = T.NoColorSpace; map.generateMipmaps = true; map.anisotropy = 4;
  const sites = ['mars', 'pho', 'wok'].map(n => { const i = new Image(); i.src = `img/site-${n}.webp`; return i; });
  let now = 0, born = -99, last = -99;

  const write = (s, x, y, size, color = '#fff', weight = 700, align = 'left') => { g.font = `${weight} ${size}px ${FONT}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(s, x, y); return g.measureText(s).width; };
  const pill = (s, x, y, size, color, on = 1, align = 'left') => { g.font = `600 ${size}px ${FONT}`; const w = g.measureText(s).width + size * 1.5, h = size * 1.75, l = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x; g.save(); g.globalAlpha *= on; g.beginPath(); g.roundRect(l, y - h / 2, w, h, h / 2); g.fillStyle = 'rgba(4,10,26,.92)'; g.fill(); g.lineWidth = 3; g.strokeStyle = color; g.stroke(); write(s, l + size * .75, y + 2, size, '#fff', 600); g.restore(); return w; };
  const glow = (x, y, r, color, a = 1) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, color); q.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.globalAlpha *= a; g.globalCompositeOperation = 'lighter'; g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); };
  const line = (pts, color, w, a = 1) => { g.save(); g.globalAlpha *= a; g.strokeStyle = color; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); g.restore(); };

  // the scenes. t: the clock. s: seconds since this one came on. L, R, U, D: the room they have
  const L = 560, R = 1796, U = 60, D = 772, SCENE = [
    // calls light up a switchboard, the alarm line beats, and the code team's line runs
    (t, s, color, names) => names.forEach((n, r) => {
      const y = U + 118 + r * 238, on = ease((s - r * .18) * 1.8); g.save(); g.globalAlpha = on; g.beginPath(); g.roundRect(L, y - 104, R - L, 208, 26); g.fillStyle = 'rgba(40,84,170,.20)'; g.fill();
      if (r === 0) for (let i = 0; i < 24; i++) for (let j = 0; j < 3; j++) { const b = wave(i * 3 + j, Math.floor(t * .7 + wave(i, j) * 9)), x = L + 52 + i * 49, q = y - 6 + j * 36; g.beginPath(); g.arc(x, q, 11, 0, PI2); g.fillStyle = b > .86 ? '#ffb52e' : b > .62 ? '#39d98a' : 'rgba(150,185,255,.20)'; g.fill(); if (b > .86) glow(x, q, 34, '#ffb52e', .5 + .4 * Math.sin(t * 9)); }
      else { const hot = r === 2, tint = hot ? '#ff4a3d' : '#39d98a', speed = hot ? .42 : .22, head = (t * speed) % 1, pts = [], wide = R - L - 60; for (let i = 0; i <= 320; i++) { const u = i / 320, gap = (u - head + 1) % 1; pts.push([L + 30 + u * wide, y + 34 - (hot ? 82 : 66) * beat((u * (hot ? 7 : 4)) % 1), gap]); }
        for (let i = 0; i < 320; i += 4) { const a = pts[i][2]; if (a < .05) continue; line(pts.slice(i, i + 5), tint, 6, Math.min(1, a * 1.1 + .1)); } const p = pts[Math.min(320, Math.floor(head * 320))]; glow(p[0], p[1], 46, tint, 1); }
      write(n, L + 34, y - 66, 42); g.restore();
    }),
    // a room of people listens, one more light after the other
    (t, s, color, names) => {
      const x0 = (L + R) / 2, y0 = U + 90; g.save(); g.globalAlpha = ease(s * 2); const beam = g.createLinearGradient(0, y0, 0, D); beam.addColorStop(0, 'rgba(255,190,80,.34)'); beam.addColorStop(1, 'rgba(255,190,80,0)'); g.fillStyle = beam; g.beginPath(); g.moveTo(x0 - 60, y0); g.lineTo(x0 + 60, y0); g.lineTo(R - 20, D); g.lineTo(L + 20, D); g.fill(); g.restore();
      const who = (x, y, k, tint, a) => { g.save(); g.globalAlpha = a; g.fillStyle = tint; g.beginPath(); g.arc(x, y - 34 * k, 19 * k, 0, PI2); g.fill(); g.beginPath(); g.roundRect(x - 34 * k, y - 10 * k, 68 * k, 56 * k, [30 * k, 30 * k, 10 * k, 10 * k]); g.fill(); g.restore(); };
      let i = 0; [[4, 330, 290], [5, 452, 262], [6, 586, 226]].forEach(([n, y, gap], r) => { for (let j = 0; j < n; j++, i++) { const x = x0 + (j - (n - 1) / 2) * gap * .82, a = ease((s - .3 - i * .10) * 2.4), up = .5 + .5 * Math.sin(t * 1.5 - i * .75); line([[x0, y0 + 50], [x, y - 60]], '#ffb52e', 2.5, a * (.10 + .30 * up)); if (up > .8) glow(x, y - 30, 90, '#ffb52e', (up - .8) * 2.4 * a); who(x, y, 1 + r * .16, `rgb(${120 + 135 * up},${150 + 40 * up},${230 - 170 * up})`, a); } });
      who(x0, y0 + 2, 1.7, '#ff6a2b', ease(s * 3)); glow(x0, y0 - 20, 170, '#ff6a2b', .5); pill(names[0], x0 - 120, y0 - 6, 38, color, ease((s - .5) * 2), 'right'); pill(names[1], x0 + 120, y0 - 6, 38, color, ease((s - .7) * 2));
    },
    // a network behind a wall of light: green traffic goes through, red traffic is stopped
    (t, s, color, names) => {
      const hub = [(L + R) / 2 + 60, (U + D) / 2], P = [[L + 560, U + 88], [R - 190, U + 88], [R - 190, D - 88], [L + 560, D - 88]], label = [names[0], names[2], names[4], names[3]], wall = L + 210;
      P.forEach((p, i) => { const a = ease((s - i * .12) * 2); line([hub, p], '#39d98a', 5, .45 * a); for (let k = 0; k < 3; k++) { const u = (t * .32 + k / 3 + i * .13) % 1, x = hub[0] + (p[0] - hub[0]) * u, y = hub[1] + (p[1] - hub[1]) * u; glow(x, y, 26, '#8dffc4', a); } });
      g.save(); g.globalAlpha = ease((s - .3) * 2); for (let i = -4; i <= 4; i++) { const y = hub[1] + i * 78, near = Math.max(0, 1 - Math.abs(((t * .5 + wave(1, Math.floor(t * .5))) % 1) - .62) * 5) * Math.exp(-(((y - hitY(t)) / 90) ** 2)); g.beginPath(); for (let k = 0; k < 6; k++) { const q = k * Math.PI / 3; g.lineTo(wall + 44 * Math.sin(q), y + 44 * Math.cos(q)); } g.closePath(); g.fillStyle = `rgba(57,217,138,${.14 + .6 * near})`; g.fill(); g.lineWidth = 4; g.strokeStyle = '#39d98a'; g.stroke(); }
      const u = (t * .5) % 1, x = u < .6 ? L - 20 + (wall - 50 - L) * (u / .6) : wall - 70 - 130 * (u - .6) / .4, y = hitY(t); g.globalAlpha *= u < .6 ? 1 : 1 - (u - .6) / .4; glow(x, y, 60, '#ff3b30'); g.fillStyle = '#ff5a4d'; g.beginPath(); g.arc(x, y, 13, 0, PI2); g.fill(); g.restore();
      line([[wall + 50, hub[1]], [hub[0] - 90, hub[1]]], '#39d98a', 5, .45); { const q = (t * .5) % 1; glow(wall + 50 + (hub[0] - wall - 140) * q, hub[1], 30, '#8dffc4'); }
      glow(...hub, 210, '#39d98a', .45); g.beginPath(); g.roundRect(hub[0] - 118, hub[1] - 84, 236, 168, 26); g.fillStyle = '#0b2430'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#39d98a'; g.stroke(); write(names[1], hub[0], hub[1] - 20, 50, '#fff', 700, 'center'); for (let i = 0; i < 7; i++) { g.fillStyle = wave(i, Math.floor(t * 5 + i * .3)) > .4 ? '#39d98a' : 'rgba(57,217,138,.25)'; g.beginPath(); g.arc(hub[0] - 66 + i * 22, hub[1] + 40, 7, 0, PI2); g.fill(); }
      P.forEach((p, i) => pill(label[i], ...p, 36, color, ease((s - .3 - i * .12) * 2), 'center'));
    },
    // points find their line, and the line goes on into the future
    (t, s, color, names) => {
      const X = u => L + 60 + u * (R - L - 130), Y = u => D - 70 - u * 520, grow = ease((s - .2) * .7); for (let i = 0; i <= 6; i++) { line([[L + 30, U + 40 + i * 104], [R, U + 40 + i * 104]], '#7fb2ff', 2, .14); line([[X(i / 6), U + 20], [X(i / 6), D]], '#7fb2ff', 2, .10); }
      for (let i = 0; i < 130; i++) { const u = wave(i, 1), v = u + (wave(i, 2) + wave(i, 3) - 1) * .34 * (1 - .35 * u); if (u > grow * 1.02) continue; const a = .30 + .4 * wave(i, 5) + .25 * Math.sin(t * 2 + i); g.save(); g.globalAlpha = Math.max(.1, a); g.fillStyle = '#4aa8ff'; g.beginPath(); g.arc(X(u), Math.min(D - 10, Y(v)), 6 + 6 * wave(i, 4), 0, PI2); g.fill(); g.restore(); }
      g.save(); g.globalAlpha = .20 * grow; g.fillStyle = '#ff6a2b'; g.beginPath(); g.moveTo(X(0), Y(.02) + 20); g.lineTo(X(grow), Y(grow) - 26 - 60 * grow); g.lineTo(X(grow), Y(grow) + 26 + 60 * grow); g.lineTo(X(0), Y(0) + 34); g.fill(); g.restore();
      line([[X(0), Y(0)], [X(grow), Y(grow)]], '#ff7a3d', 9); { const q = (t * .22) % 1; if (q < grow) glow(X(q), Y(q), 60, '#ffb27d'); }
      names.forEach((n, i) => { const u = .06 + i * .142, a = ease((s - .3 - i * .16) * 2.2), over = i % 2 || i > 5, y = Y(u); g.save(); g.globalAlpha = a; g.fillStyle = '#fff'; g.beginPath(); g.arc(X(u), y, 14, 0, PI2); g.fill(); g.restore(); pill(n, X(u) + (over ? -14 : 14), y + (over ? i > 5 ? -80 : -58 : 58), 33, color, a, over ? 'right' : 'left'); });
    },
    // five racks of processors at work
    (t, s, color, names) => names.forEach((n, r) => {
      const y = U + 66 + r * 146, a = ease((s - r * .12) * 2); g.save(); g.globalAlpha = a; g.beginPath(); g.roundRect(L, y - 60, R - L, 122, 20); g.fillStyle = 'rgba(28,66,60,.42)'; g.fill(); write(n, L + 32, y + 2, 40);
      for (let i = 0; i < 19; i++) for (let j = 0; j < 3; j++) { const x = L + 470 + i * 40, q = y - 32 + j * 32, b = Math.max(0, Math.sin(t * 2.4 - i * .38 + r * 1.1 + j * .5)) ** 3, z = .16 + .84 * b * (.55 + .45 * wave(i + j * 19, r)); g.fillStyle = r === 1 ? `rgba(255,${120 + 70 * b},60,${z})` : `rgba(${118 + 90 * b},${200 + 50 * b},${40 + 90 * b},${z})`; g.beginPath(); g.roundRect(x, q - 12, 31, 24, 6); g.fill(); }
      const q = (t * .45 + r * .21) % 1; glow(L + 470 + q * 760, y, 74, r === 1 ? '#ff8a3c' : '#a6ff4d', .55); g.restore();
    }),
    // the three real websites, one after the other, with the tools they are made of
    (t, s, color, names) => {
      const x = L + 40, w = R - L - 80, h = 520, y = U + 6, i = Math.floor(s / 2.4) % 3, u = (s / 2.4) % 1; g.save(); g.globalAlpha = ease(s * 2.4); g.beginPath(); g.roundRect(x, y, w, h + 54, 24); g.fillStyle = '#101a36'; g.fill(); ['#ff5f57', '#febc2e', '#28c840'].forEach((q, k) => { g.fillStyle = q; g.beginPath(); g.arc(x + 36 + k * 32, y + 27, 9, 0, PI2); g.fill(); }); write(['Wall-Life', 'Pho Saigon', 'Golden Wok'][i], x + w / 2, y + 29, 30, '#dfe8ff', 600, 'center');
      g.beginPath(); g.roundRect(x, y + 54, w, h, [0, 0, 24, 24]); g.clip(); const show = (p, dx) => { if (!p.naturalWidth) return; const k = Math.max(w / p.naturalWidth, h / p.naturalHeight) * 1.04, a = p.naturalWidth * k, b = p.naturalHeight * k; g.drawImage(p, x + (w - a) / 2 + dx, y + 54 + (h - b) / 2, a, b); }; const slide = ease((u - .82) / .18); show(sites[i], -slide * w); if (slide > 0) show(sites[(i + 1) % 3], (1 - slide) * w); g.restore();
      g.font = `600 36px ${FONT}`; const wide = names.map(n => g.measureText(n).width + 54), gap = Math.min(30, (w - wide.reduce((a, b) => a + b)) / 4); let at = x + (w - wide.reduce((a, b) => a + b) - gap * 4) / 2; names.forEach((n, k) => { pill(n, at, D - 34, 36, color, ease((s - .3 - k * .1) * 2.4)); at += wide[k] + gap; });
    },
  ];
  const hitY = t => (U + D) / 2 + (wave(3, Math.floor(t * .5)) - .5) * 460;

  function paint(at) {
    const t = Math.max(0, at) || 0;
    const [name, much, what, names, color] = GROUPS[now], s = still ? 9.2 : Math.max(0, t - born) || 0; g.setTransform(K, 0, 0, K, 0, 0); const back = g.createLinearGradient(0, 0, W, H); back.addColorStop(0, '#0a1838'); back.addColorStop(1, '#050b1e'); g.fillStyle = back; g.fillRect(0, 0, W, H); glow(260, 420, 620, color, .20);
    SCENE[now](still ? 4.3 : t, s, color, names); g.globalAlpha = 1;
    g.save(); const a = ease(s * 2.6); g.globalAlpha = a; g.translate((1 - a) * -50, 0); const words = name.split(' '), lines = words.length > 1 ? [words.slice(0, -1).join(' '), words.at(-1)] : words, size = lines.length > 1 ? 88 : 104; lines.forEach((l, i) => write(l, 64, 118 + i * 90, size)); g.fillStyle = color; g.fillRect(64, 118 + lines.length * 90 - 22, 120 * a, 10);
    write(much, 58, 566, much.length > 2 ? 200 : 250, color, 700); g.font = `600 48px ${FONT}`; const out = ['']; for (const w of what.split(' ')) { const q = `${out.at(-1)} ${w}`.trim(); if (g.measureText(q).width > 420) out.push(w); else out[out.length - 1] = q; } out.forEach((l, i) => write(l, 64, 706 + i * 54 - (out.length - 1) * 8, 48, '#fff', 600)); g.restore(); map.needsUpdate = true;
  }

  // the small screens: one picture with six parts
  const mini = document.createElement('canvas'), m = mini.getContext('2d'), k = small ? .7 : 1; mini.width = 6 * 324 * k; mini.height = 202 * k; const minis = new T.CanvasTexture(mini); minis.colorSpace = T.NoColorSpace; minis.anisotropy = 4;
  function icons() {
    m.setTransform(k, 0, 0, k, 0, 0); GROUPS.forEach(([name, , , , color], i) => {
      const x = i * 324, b = m.createLinearGradient(x, 0, x + 324, 202); b.addColorStop(0, '#12265a'); b.addColorStop(1, '#0a1536'); m.fillStyle = b; m.fillRect(x, 0, 324, 202); m.save(); m.translate(x + 162, 74); m.strokeStyle = m.fillStyle = color; m.lineWidth = 9; m.lineCap = m.lineJoin = 'round'; m.beginPath();
      if (i === 0) { m.moveTo(-84, 8); m.lineTo(-34, 8); m.lineTo(-18, -34); m.lineTo(6, 42); m.lineTo(24, 8); m.lineTo(84, 8); m.stroke(); }
      if (i === 1) [-54, 0, 54].forEach(q => { const u = q ? 1 : 1.3; m.beginPath(); m.arc(q, -20 * u, 14 * u, 0, PI2); m.fill(); m.beginPath(); m.roundRect(q - 24 * u, 2 * u - 4, 48 * u, 32 * u, [22, 22, 6, 6]); m.fill(); });
      if (i === 2) { m.moveTo(0, -46); m.lineTo(44, -30); m.quadraticCurveTo(44, 26, 0, 46); m.quadraticCurveTo(-44, 26, -44, -30); m.closePath(); m.stroke(); m.beginPath(); m.moveTo(-18, 0); m.lineTo(-4, 14); m.lineTo(20, -14); m.stroke(); }
      if (i === 3) { [[-66, 26], [-28, 46], [10, 62], [48, 84]].forEach(([q, h]) => m.fillRect(q - 1, 42 - h, 24, h)); }
      if (i === 4) { m.strokeRect(-30, -30, 60, 60); m.fillRect(-13, -13, 26, 26); m.lineWidth = 7; for (const q of [-18, 0, 18]) for (const s of [-1, 1]) { m.beginPath(); m.moveTo(q, s * 32); m.lineTo(q, s * 47); m.moveTo(s * 32, q); m.lineTo(s * 47, q); m.stroke(); } }
      if (i === 5) { m.moveTo(-34, -30); m.lineTo(-68, 4); m.lineTo(-34, 38); m.moveTo(34, -30); m.lineTo(68, 4); m.lineTo(34, 38); m.moveTo(12, -40); m.lineTo(-12, 48); m.stroke(); }
      m.restore(); m.font = `700 38px ${FONT}`; m.textAlign = 'center'; m.textBaseline = 'middle'; m.fillStyle = '#fff'; m.fillText(name, x + 162, 164);
    }); minis.needsUpdate = true;
  }
  const own = { map: { value: map }, minis: { value: minis }, now: { value: 0 }, over: { value: -1 }, born: { value: -99 } };
  const wall = mesh(new T.PlaneGeometry(BIG.w, BIG.h), live('varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    `varying vec2 u; uniform sampler2D map; uniform float time, born; void main(){ float r, w = opening(r), s = time - born, x = s * 1.9 - .02; vec2 q = u; float edge = exp(-pow((u.x - x) * 26., 2.)); q.x += edge * .012; vec3 c = texture2D(map, q).rgb; c *= mix(.16, 1., smoothstep(x, x - .02, u.x)); c += vec3(2.2, .62, .14) * edge * step(s, .7);
      vec2 g = abs(fract(u * vec2(12., 5.4)) - .5); c *= 1. - .22 * smoothstep(.488, .497, max(g.x, g.y)); c *= .94 + .10 * smoothstep(1., .2, length(u - .5) * 1.3); gl_FragColor = vec4(c * 1.04, w); }`, own, { blending: T.NormalBlending }), 3); wall.position.set(BIG.x, BIG.y, BIG.z);
  const at = [], id = []; for (let i = 0; i < 6; i++) { at.push(SMALL.x + SMALL.step * i, SMALL.y, SMALL.z); id.push(i); }
  const row = mesh(copies(quad, 6, { at: [at, 3], id: [id, 1] }), live(`attribute vec3 at; attribute float id; varying vec2 u; varying float k, sel; uniform float now, over; void main(){ u = uv; k = id; sel = max(1. - step(.5, abs(id - now)), .55 * (1. - step(.5, abs(id - over)))); gl_Position = projectionMatrix * viewMatrix * vec4(at + vec3(position.xy * vec2(${SMALL.w}, ${SMALL.h}) * (1. + .07 * sel), .05 * sel), 1.); }`,
    `varying vec2 u; varying float k, sel; uniform sampler2D minis; void main(){ float r, w = opening(r); vec3 c = texture2D(minis, vec2((u.x + k) / 6., u.y)).rgb * mix(.72, 1.1, sel); vec2 e = min(u, 1. - u) * vec2(${SMALL.w}, ${SMALL.h}); float f = 1. - smoothstep(.05, .062, min(e.x, e.y)); c = mix(c, vec3(1.15, .36, .06), f * smoothstep(.3, 1., sel)); gl_FragColor = vec4(c, w); }`, own, { blending: T.NormalBlending }), 4);
  // light runs from the small screen into the big one, and the big one shines on the room
  const beam = mesh(new T.PlaneGeometry(1, 1), live('varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    'varying vec2 u; uniform float time, born; void main(){ float r, w = opening(r), s = time - born, a = exp(-s * 2.6) * step(0., s), x = abs(u.x - .5) * 2.; gl_FragColor = vec4(vec3(2.4, .75, .18) * a * pow(max(0., 1. - x), 3.) * smoothstep(0., .1, u.y) * smoothstep(1., .6, u.y) * w, 1.); }', own), 5); beam.scale.set(2.6, 1.5, 1);
  const shine = mesh(new T.PlaneGeometry(19, 11), live('varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    `varying vec2 p; uniform float time, born; void main(){ float r, w = opening(r); vec2 q = max(abs(p) - vec2(${BIG.w / 2}, ${BIG.h / 2}), 0.); float d = length(q), out_ = smoothstep(0., .02, d); gl_FragColor = vec4((vec3(.10, .24, .62) + vec3(1.3, .42, .10) * exp(-(time - born) * 2.)) * .42 * exp(-d * 1.5) * out_ * w, 1.); }`, own), 2); shine.position.set(BIG.x, BIG.y, BIG.z + .02);

  const set = (i, t) => { now = i; own.now.value = i; own.born.value = born = t; beam.position.set(SMALL.x + SMALL.step * i, -1.86, BIG.z + .1); paint(Math.max(0, t)); };
  icons(); set(0, -99); document.fonts?.load(`700 40px ${FONT}`).then(() => { icons(); paint(shared.time.value); draw(); }).catch(() => {}); if (still) sites.forEach(i => i.addEventListener('load', () => { paint(4); draw(); }));
  const P = new T.Vector3();
  return {
    parts: [shine, wall, row, beam],
    tick(t) { if (still) return; const gap = t - born < 2.2 ? 1 / 30 : small ? 1 / 10 : 1 / 16; if (t - last < gap) return; last = t; paint(t); },
    point(i) { own.over.value = i > 5 ? -1 : i; }, strike(i) { set(i, still ? 0 : shared.time.value); last = -99; }, calm(i) { set(i, -99); },
    // which small screen is under the pointer. 6 is the giant one, -1 is none
    hit(x, y, camera) { P.set(x * 2 - 1, 1 - y * 2, .5).unproject(camera).sub(camera.position); if (P.z > -.01) return -1; const t = (BIG.z - camera.position.z) / P.z, a = camera.position.x + P.x * t, b = camera.position.y + P.y * t; if (Math.abs(b - SMALL.y) < SMALL.h * .62) { const i = Math.round((a - SMALL.x) / SMALL.step); if (i >= 0 && i < 6 && Math.abs(a - SMALL.x - i * SMALL.step) < 1) return i; } return Math.abs(a - BIG.x) < BIG.w / 2 && Math.abs(b - BIG.y) < BIG.h / 2 ? 6 : -1; },
  };
}
