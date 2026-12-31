// The opening of Projects: five glass worlds float out of the rocket's windows. Each one is a picture with depth inside a ball of glass,
// so it turns a little when you move. Click one and it grows until you are inside.
import * as T from './vendor/three/three.module.min.js';
const ease = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const ORDER = ['mars', 'pho', 'wok', 'gpu', 'google'];
const RIM = { mars: [1., .55, .30], pho: [1., .62, .28], wok: [1., .36, .14], gpu: [.36, 1., .50], google: [.45, .68, 1.] };

export function createGlobes(scene, { textures, still }) {
  const group = new T.Group(), quad = new T.PlaneGeometry(2.6, 2.6), balls = {}; let asked = false, dive = null; scene.add(group);
  const veil = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { a: { value: 0 } }, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'uniform float a; void main(){ gl_FragColor = vec4(.010, .014, .028, a); }' }));
  veil.frustumCulled = false; veil.renderOrder = 20; veil.visible = false; group.add(veil);
  ORDER.forEach((n, i) => {
    const m = new T.Mesh(quad, new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
      uniforms: { map: { value: null }, lean: { value: new T.Vector2() }, rim: { value: new T.Vector3(...RIM[n]) }, has: { value: 0 }, grow: { value: 0 }, hot: { value: 0 }, px: { value: .01 } },
      vertexShader: 'varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec2 p; uniform sampler2D map; uniform vec2 lean; uniform vec3 rim; uniform float has, grow, hot, px;
        vec2 inside(vec2 q){ return clamp(q * .5 + .5, .004, .996); }
        vec3 look(vec2 q){ q = inside(q); return texture2D(map, vec2(q.x * .5, q.y)).rgb; } float near(vec2 q){ q = inside(q); return texture2D(map, vec2(q.x * .5 + .5, q.y)).r; }
        void main(){ float r = length(p), body = smoothstep(1. + px, 1. - px, r), z = sqrt(max(0., 1. - r * r)); vec3 n = vec3(p, z), c = vec3(0.);
          float air = exp(-max(0., r - 1.) * 9.) * (1. - body) * (.20 + .34 * hot) * smoothstep(1.3, 1.1, r);
          if (body > 0.) {
            vec2 q = p * (.86 + .10 * r * r), g = q; for (int i = 0; i < 6; i++) g = q + lean * (near(g) - .42);
            c = look(g); float e = 1. - grow;
            c = mix(c, look(-p * .62) * 1.15, smoothstep(.90, .985, r) * .80 * e);                    // thick glass shows the world upside down at its edge
            c *= mix(1., .62, smoothstep(.50, .96, r) * e); float fres = pow(1. - z, 2.6);
            c += rim * fres * (.42 + .30 * hot) * e * (.55 - .45 * n.y) + vec3(.55, .74, 1.) * fres * .55 * e * (.5 + .5 * n.y);
            vec2 a = n.xy * mat2(.906, .423, -.423, .906), b = abs(a - vec2(-.12, .74)) - vec2(.26, .075); float s = 1. - smoothstep(0., .06, length(max(b, 0.)) + min(max(b.x, b.y), 0.));
            c += vec3(.95, .98, 1.) * (s * .30 + .26 * exp(-dot(n.xy - vec2(.56, -.60), n.xy - vec2(.56, -.60)) * 90.)) * e;
          }
          c = mix(rim * .05, c, max(has, 0.)); gl_FragColor = vec4(c * body + rim * air, max(body, air * .5)); }` }));
    m.frustumCulled = false; m.renderOrder = 21 + i; m.visible = false; group.add(m); balls[n] = { m, u: m.material.uniforms, big: 1, x: 0, y: 0, r: 0, e: 0 };
  });
  const A = new T.Vector3(), B = new T.Vector3();
  // where each world rests on the screen, in pixels: a row on a computer, a five on a phone
  function slots(W, H, tall, floor) {
    if (tall) { const top = 92, zone = Math.max(300, floor - top - 6), r = Math.min(W * .172, zone * .165), step = (zone - 2 * r - 30) / 2, x = [.255, .745, .5, .255, .745], y = [0, 0, 1, 2, 2]; return x.map((q, i) => [q * W, top + r + y[i] * step, r]); }
    const top = Math.max(250, Math.min(H * .43, 400)), r = Math.min(W * .087, (H - top - 84) / 2.25), k = [.90, 1, 1.13, 1, .90], gap = (Math.min(W * .95, r * 12.4) - 9.86 * r) / 4, mid = top + (H - top - 74) / 2; let x = (W - 9.86 * r - 4 * gap) / 2;
    return k.map((s, i) => { x += r * s; const c = [x, mid + r * [.10, .02, -.10, .02, .10][i], r * s]; x += r * s + gap; return c; });
  }
  return {
    get diving() { return dive?.n || null; }, get deep() { return !!dive; },
    want() { if (asked) return; asked = true; for (const n of ORDER) textures.load(`img/orb-${n}.webp`, t => { t.colorSpace = T.NoColorSpace; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; balls[n].u.map.value = t; balls[n].got = true; this.changed?.(); }); },
    // fly into one: go() is called when it fills the view, and done() when the real world has taken over
    dive(n, go) { if (dive || !balls[n]) return false; dive = { n, t: 0, go }; return true; }, done() { dive = null; }, get waited() { return dive ? dive.t : 0; },
    at(x, y) { for (const n of ORDER) { const b = balls[n]; if (b.m.visible && b.e > .8 && Math.hypot(x - b.x, y - b.y) < b.r * 1.03) return n; } return null; },
    spot: n => balls[n],
    // show: 0 in the rocket, 1 out. from: where a world's window is. floor: where the words begin on a phone.
    update({ show, dt, clock, W, H, tall, floor, camera, cx, cy, from, hot, mx, my }) {
      group.visible = show > .01 || !!dive; if (!group.visible) return; this.want();
      const unit = 2 * Math.tan(camera.fov * Math.PI / 360) / H, deep = 9, rest = slots(W, H, tall, floor), at = (sx, sy, out) => out.set((sx - cx * W) * unit * deep, (cy * H - sy) * unit * deep, -deep).applyMatrix4(camera.matrixWorld);
      if (dive) { dive.t += still ? 9 : dt / .82; if (dive.t >= 1 && dive.go) { const g = dive.go; dive.go = null; g(); } } const s = dive ? ease(0, 1, dive.t) : 0, more = dive ? Math.max(0, dive.t - 1) : 0;
      veil.visible = s > 0; veil.material.uniforms.a.value = ease(.25, .95, s);
      ORDER.forEach((n, i) => {
        const b = balls[n], me = dive?.n === n; if (dive && !me && s >= 1) { b.m.visible = false; return; }
        const e = b.e = me ? 1 : ease(.10 + .07 * i, .64 + .07 * i, show) * (1 - ease(0, .5, s)); b.m.visible = e > .004; if (!b.m.visible) return;
        let [sx, sy, r] = rest[i]; sy += still ? 0 : Math.sin(clock * .7 + i * 1.7) * r * .035; b.big += ((hot === n && !dive ? 1.09 : 1) - b.big) * Math.min(1, dt * 9); r *= b.big;
        if (me) { const X = tall ? W * .5 : W * .67, Y = tall ? H * .29 : H * .5; sx += (X - sx) * s; sy += (Y - sy) * s; r += ((tall ? H * .36 : H * .62) - r) * s ** 1.6; r *= 1 + more * .55; }
        b.x = sx; b.y = sy; b.r = r; at(sx, sy, A); if (e < 1) { from(n, B); B.sub(camera.position); B.multiplyScalar(deep / Math.max(.1, B.length())).add(camera.position); A.lerp(B, 1 - e); }
        b.m.position.copy(A); b.m.quaternion.copy(camera.quaternion); b.m.scale.setScalar(r * unit * deep * (.12 + .88 * e)); b.m.renderOrder = me ? 40 : 21 + i;
        const u = b.u; u.px.value = 1.2 / Math.max(8, r * devicePixelRatio); u.hot.value += ((hot === n ? 1 : 0) - u.hot.value) * Math.min(1, dt * 8); u.grow.value = me ? ease(.55, 1, s) : 0; if (b.got) u.has.value = Math.min(1, u.has.value + (still ? 1 : dt * 2.5));
        u.lean.value.set(mx * .085 + (still ? .03 : Math.sin(clock * .55 + i * 1.3) * .045), my * .06 + (still ? 0 : Math.cos(clock * .43 + i) * .022));
      });
    },
  };
}
