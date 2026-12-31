// Giant parade balloons in the shape of a number. The letters are drawn once, then puffed up: the farther from the edge, the higher.
import * as T from './vendor/three/three.module.min.js';

const W = 512, H = 224;
function puff(text) {                 // how high the balloon stands at every point, 0 is outside
  const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); c.width = W; c.height = H; let size = 190; do { g.font = `800 ${size}px "Host Grotesk", sans-serif`; size -= 4; } while (g.measureText(text).width > W - 70);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 20; g.fillStyle = g.strokeStyle = '#fff'; g.fillText(text, W / 2, H / 2 + 8); g.strokeText(text, W / 2, H / 2 + 8);
  const a = g.getImageData(0, 0, W, H).data, d = new Float32Array(W * H); for (let i = 0; i < d.length; i++) d[i] = a[i * 4 + 3] > 127 ? 1e6 : 0;
  const line = (n, at, step) => { const f = new Float32Array(n), v = new Int32Array(n), z = new Float32Array(n + 1); for (let q = 0; q < n; q++) f[q] = d[at + q * step]; let k = 0; v[0] = 0; z[0] = -1e9; z[1] = 1e9; for (let q = 1; q < n; q++) { let s; do { const r = v[k]; s = (f[q] + q * q - f[r] - r * r) / (2 * q - 2 * r); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = 1e9; } k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[at + q * step] = (q - v[k]) ** 2 + f[v[k]]; } };
  for (let x = 0; x < W; x++) line(H, x, W); for (let y = 0; y < H; y++) line(W, y * W, 1);
  let top = 0; for (let i = 0; i < d.length; i++) { d[i] = Math.sqrt(d[i]); top = Math.max(top, d[i]); } top *= .92; for (let i = 0; i < d.length; i++) { const q = 1 - Math.min(1, d[i] / top); d[i] = Math.sqrt(1 - q * q); }
  const e = new Float32Array(d); for (let n = 0; n < 3; n++) { for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; e[i] = (d[i] * 4 + (d[i - 1] + d[i + 1] + d[i - W] + d[i + W]) * 2 + d[i - W - 1] + d[i - W + 1] + d[i + W - 1] + d[i + W + 1]) / 16; } d.set(e); }
  const t = new T.DataTexture(Uint16Array.from(d, T.DataUtils.toHalfFloat), W, H, T.RedFormat, T.HalfFloatType); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t;
}
export function createBalloons({ live, mesh, copies, quad, still, shared }, items) {
  const own = { map: { value: null }, born: { value: -99 }, gone: { value: -1 }, tint: { value: new T.Color() }, at: { value: new T.Vector3() }, wide: { value: 4.6 } }, kept = []; let shown = -1;
  const place = `uniform vec3 at; uniform float time, born, gone, wide; float up(){ float t = time - born, k = 1. - exp(-t * 3.2) * cos(t * 7.); return max(.001, k) * smoothstep(0., .12, t) * (gone > 0. ? smoothstep(.5, 0., time - gone) : 1.); } vec3 sway(){ return at + vec3(sin(time * .8) * .10, sin(time * 1.1) * .10 + (gone > 0. ? 3. * max(0., time - gone) : 0.), 0.); }`;
  const balloon = mesh(quad, live(`${place} varying vec2 u; varying float k; void main(){ k = up(); u = uv; vec4 q = viewMatrix * vec4(sway(), 1.); float r = sin(time * .7) * .05 + .03; q.xy += mat2(cos(r), sin(r), -sin(r), cos(r)) * position.xy * vec2(1., ${(H / W).toFixed(4)}) * wide * k; gl_Position = born < -50. ? vec4(3., 3., 3., 1.) : projectionMatrix * q; }`,
    `uniform sampler2D map; uniform vec3 tint; uniform float time; varying vec2 u; varying float k; float h(vec2 q){ return texture2D(map, vec2(q.x, 1. - q.y)).r; }
      void main(){ float r, w = opening(r), z = h(u); if (z < .02) discard; vec2 e = vec2(1.6 / ${W}., 1.6 / ${H}.); vec3 n = normalize(vec3(h(u - vec2(e.x, 0.)) - h(u + vec2(e.x, 0.)), h(u - vec2(0., e.y)) - h(u + vec2(0., e.y)), .085));
        float sun = max(0., dot(n, normalize(vec3(-.45, .75, .55)))), rim = pow(1. - n.z, 2.), shine = pow(max(0., dot(n, normalize(vec3(-.35, .62, .75)))), 42.), low = max(0., -n.y);
        vec3 c = tint * (.58 + .80 * sun) + tint * vec3(.5, .3, .7) * low * .35 + vec3(1., .82, .62) * rim * .20 + vec3(1.) * shine * .85; gl_FragColor = vec4(c, smoothstep(.02, .22, z) * w); }`, own, { blending: T.NormalBlending }), 5);
  const end = []; for (const [x, y, z] of [[-1.7, -4.2, 1.2], [-.2, -4.4, .2], [1.5, -4.3, 1.4]]) end.push(x, y, z);
  const ropes = mesh(copies(quad, 3, { end: [end, 3] }), live(`attribute vec3 end; ${place} varying float a; void main(){ float s = position.y + .5; vec3 p = mix(sway() + vec3(end.x * .8, -.3 * wide * .3, 0.), at + end, 1. - s); p.y -= sin(s * 3.1416) * .16; vec4 q = projectionMatrix * viewMatrix * vec4(p, 1.); q.x += position.x * .0026 * q.w; a = smoothstep(.2, 1., up()) * (.25 + .5 * s); gl_Position = born < -50. ? vec4(3., 3., 3., 1.) : q; }`, `varying float a; void main(){ float r, w = opening(r); gl_FragColor = vec4(.96, .93, .86, a * w); }`, own, { blending: T.NormalBlending }), 4);
  return { parts: [ropes, balloon], strike(i) {
    const now = shared.time.value; if (i < 0) { if (shown >= 0) own.gone.value = now; shown = -1; return; } if (i === shown) return; shown = i; const q = items[i]; kept[i] ||= puff(q.text);
    own.map.value = kept[i]; own.tint.value.set(q.tint); own.at.value.set(...q.at); own.wide.value = q.wide || 4.6; own.gone.value = -1; own.born.value = still ? now - 9 : now;
  } };
}
