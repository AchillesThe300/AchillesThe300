// Home, first screen: a ring of glass cards flies around the rocket, one for each proof (.honors in index.html). A click on a card opens its page.
import * as T from './vendor/three/three.module.min.js';

const W = 768;
export function createHonors({ still, open }) {
  const group = new T.Group(), hits = [], all = [], tilt = new T.Group(); let spin = .35, speed = 1, hot = -1; group.add(tilt); group.visible = false;
  const u = { show: { value: 0 }, time: { value: 0 } };
  function print([big, small], tall) {                  // on a phone the small words take two lines, so they can be read
    const H = tall ? 470 : 300;
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = H; g.textAlign = 'center'; g.textBaseline = 'middle';
    let s = tall ? 190 : 146; do { g.font = `700 ${s}px "Host Grotesk", sans-serif`; s -= 4; } while (g.measureText(big).width > W - 90); g.fillStyle = '#ffffff'; g.fillText(big, W / 2, tall ? 135 : 112);
    g.fillStyle = '#ffd9b8'; const w = small.split(' '); let cut = w.length, best = 1e9; if (tall) for (let i = 1; i < w.length; i++) { const d = Math.max(w.slice(0, i).join(' ').length, w.slice(i).join(' ').length); if (d < best) { best = d; cut = i; } }
    const rows = [w.slice(0, cut).join(' '), w.slice(cut).join(' ')].filter(Boolean); s = tall ? 86 : 56; do { g.font = `600 ${s}px "Host Grotesk", sans-serif`; s -= 2; } while (Math.max(...rows.map(r => g.measureText(r).width)) > W - 70); rows.forEach((r, i) => g.fillText(r, W / 2, (tall ? 285 : 226) + i * 92));
    const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; t.anisotropy = 8; return t;
  }
  function make(list, tall) {
    const R = 1, span = 2 * Math.PI / list.length * .80, shape = new T.CylinderGeometry(R, R, 1, 24, 1, true, -span / 2, span);
    list.forEach((words, i) => {
      const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { ...u, map: { value: print(words, tall) }, on: { value: 0 }, wide: { value: 2 } },
        vertexShader: 'varying vec2 k; varying float front; void main(){ k = uv; vec4 q = modelViewMatrix * vec4(position, 1.); vec3 n = normalize(normalMatrix * normal); front = dot(n, normalize(-q.xyz)); gl_Position = projectionMatrix * q; }',
        fragmentShader: `uniform sampler2D map; uniform float show, time, on, wide; varying vec2 k; varying float front;
          void main(){ vec2 p = (k - .5) * vec2(wide, 1.), b = vec2(wide, 1.) * .5 - .17; float d = length(max(abs(p) - b, 0.)) - .15; float body = smoothstep(.012, -.012, d); if (body < .01) discard;
            float edge = smoothstep(.035, .0, abs(d + .018)), face = smoothstep(.02, .30, front); vec4 t = texture2D(map, k);
            float gleam = exp(-pow((p.x - p.y * .5 - mix(-3., 5., fract(time * .11))) * 3.2, 2.)) * .22;
            vec3 glass = mix(vec3(.040,.070,.165), vec3(.105,.125,.27), k.y) + vec3(.95,.36,.10) * on * .55; vec3 c = glass + gleam * vec3(1.,.86,.7); c = mix(c, vec3(1.,.62,.32) * 1.05, edge * (.75 + .25 * on)); c = mix(c, t.rgb, t.a * face);
            float a = body * mix(.30, mix(.84, .96, on), face); a = max(a, edge * body * mix(.40, .95, face)); gl_FragColor = vec4(c, a * show); }` });
      const card = new T.Mesh(shape, m), hold = new T.Group(); card.userData.i = i; card.renderOrder = 6; hold.rotation.y = i / list.length * Math.PI * 2; hold.add(card); tilt.add(hold); hits.push(card); all.push({ card, m, near: 0, hold, span });
    });
  }
  return {
    group, hits, set(list) { this.list = list; }, hover(i) { hot = i; }, get hot() { return hot; },
    update(dt, clock, show, camera, tall) {
      group.visible = show > .01; if (!group.visible || !this.list) return; if (!all.length) make(this.list, tall); u.show.value = show * show * (3 - 2 * show); u.time.value = still ? 2.2 : clock;
      const R = tall ? 9.6 : 8.7, high = tall ? 3.7 : 1.95, k = still ? 1 : 1 - Math.exp(-dt * 8); speed += ((hot >= 0 ? 0 : 1) - speed) * Math.min(1, dt * 5); if (!still) spin -= dt * .16 * speed;
      group.position.set(0, tall ? 2.7 : 5.12, 0); tilt.rotation.set((tall ? 6 : 2.2) * Math.PI / 180, 0, (tall ? -5 : -2.6) * Math.PI / 180); tilt.rotation.y = 0;
      all.forEach((b, i) => { b.near += ((i === hot ? 1 : 0) - b.near) * k; b.m.uniforms.on.value = b.near; b.hold.rotation.y = i / all.length * Math.PI * 2 + spin; const s = 1 + b.near * .06, r = R * (1 + (1 - u.show.value) * .7); b.card.scale.set(r * s, high * s, r * s); b.m.uniforms.wide.value = b.span * R / high; });
    },
  };
}
