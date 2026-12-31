// Contact: the orange desk phone you can use. Twelve keys go down, the handset lifts, the cord follows and the small display writes back. It has its own light, so it looks the same above any sky.
import * as T from './vendor/three/three.module.min.js';
const mix = (a, b, t) => a + (b - a) * t, ease = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const KEYS = '123456789*0#', FOV = 17, FAR = 6;

export function createPhone({ renderer, show: finish, still, small, redraw }) {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(FOV, 1, .5, 30), hold = new T.Group(), body = new T.Group(); scene.add(hold); hold.add(body); scene.visible = false;
  // light: a warm window at the front left, blue sky light from behind, a soft floor
  { const s = new T.Scene(), panel = (w, h, x, y, z, r, g, b) => { const p = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(r, g, b), side: T.DoubleSide })); p.position.set(x, y, z); p.lookAt(0, 0, 0); s.add(p); };
    s.add(new T.Mesh(new T.SphereGeometry(20, 24, 12), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying float y; void main(){ y = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }', fragmentShader: 'varying float y; void main(){ gl_FragColor = vec4(mix(vec3(.10,.13,.24), vec3(.34,.40,.58), smoothstep(-.6, .9, y)), 1.); }' })));
    panel(8, 6, -8, 8, 7, 5.2, 4.7, 4.1); panel(3, 9, 11, 3, -3, 1.6, 2.6, 5.2); panel(9, 2, 0, 9, -8, 2.2, 2.8, 4.4); panel(.9, 7, 5, 4, 10, 2.6, 2.5, 2.4); panel(10, 6, 0, -9, 5, .55, .30, .16);
    const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(s, .02).texture; pm.dispose(); }
  const key = new T.DirectionalLight(0xfff0dd, 1.7); key.position.set(-2.2, 3.4, 3.2); key.castShadow = true; key.shadow.mapSize.set(small ? 512 : 1024, small ? 512 : 1024); key.shadow.bias = -.0012; key.shadow.normalBias = .012; key.shadow.radius = 4; key.shadow.intensity = .8;
  { const c = key.shadow.camera; c.left = c.bottom = -1.2; c.right = c.top = 1.2; c.near = .5; c.far = 9; } const rim = new T.DirectionalLight(0x7fa8ff, 1.5); rim.position.set(3, 2, -2.6); scene.add(key, key.target, rim);
  // the warm light behind it, and a wave each time it rings
  const glow = new T.Mesh(new T.PlaneGeometry(5, 5), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { on: { value: 0 }, wave: { value: 2 } }, vertexShader: 'varying vec2 p; void main(){ p = position.xy / 2.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'varying vec2 p; uniform float on, wave; void main(){ float d = length(p), a = pow(max(0., 1. - d), 2.4) * .50, r = exp(-pow((d - wave * .9) / .018, 2.)) * max(0., 1. - wave) * .42; gl_FragColor = vec4(vec3(1.,.36,.09) * (a + r) * on, 1.); }' })); glow.renderOrder = -1; scene.add(glow);

  // the display
  const lcd = document.createElement('canvas'); lcd.width = 768; lcd.height = 220; const g = lcd.getContext('2d'), film = new T.CanvasTexture(lcd); film.colorSpace = T.SRGBColorSpace; film.anisotropy = 8; let said = ['', ''];
  function write(a, b = '') {
    said = [a, b]; g.fillStyle = '#1a0d05'; g.fillRect(0, 0, 768, 220);
    const line = (s, y, most, color) => { let n = most; do g.font = `600 ${n}px "Host Grotesk", sans-serif`; while (g.measureText(s).width > 712 && (n -= 2) > 20); g.fillStyle = color; g.fillText(s, 384, y); }; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (b) { line(a, 76, 88, '#ffc98a'); line(b, 162, 58, '#ff9f4a'); } else line(a, 114, 104, '#ffc98a'); film.needsUpdate = true; redraw();
  }

  const part = {}, down = {}, press = new T.Vector3(0, .8229, .5682), cord = { lift: { value: new T.Vector3() } }; let ready = false, want = 0, on = 0, up = 0, lifted = false, hot = null, quiet = 0, ringing = 0, sx = 0, sy = 0, box = [0, 0, 0];
  async function load() {
    if (load.now) return load.now; return load.now = (async () => {
      const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([import('./vendor/three/GLTFLoader.js'), import('./vendor/three/meshopt_decoder.module.js')]), gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder);
      const [model, shade] = await Promise.all([fetch('phone.json').then(r => r.json()).then(j => gl.parseAsync(Uint8Array.from(atob(j.glb), c => c.charCodeAt(0)).buffer, '')), new T.TextureLoader().loadAsync('img/phone-shade.webp')]);
      shade.flipY = false; shade.anisotropy = 4; const std = (color, roughness, more = {}) => finish(new T.MeshPhysicalMaterial({ color, roughness, aoMap: shade, aoMapIntensity: 1, ...more }));
      const LOOK = { OrangeShell: std(0xf0540a, .32, { clearcoat: .55, clearcoatRoughness: .08 }), OrangeDeep: std(0xb8330a, .34, { clearcoat: .4, clearcoatRoughness: .12 }), Key: std(0xf4f0e9, .34, { clearcoat: .3, clearcoatRoughness: .15 }), LineLit: std(0xffd9a0, .4, { emissive: 0xff9a3c, emissiveIntensity: 1.1 }), PhoneDark: std(0x15161a, .42), Ink: std(0x0b0c0f, .5), Paper: std(0xf1ede3, .62), Screen: finish(new T.MeshStandardMaterial({ color: 0x000000, roughness: .16, emissive: 0xffffff, emissiveMap: film, emissiveIntensity: 1.05 })) };
      model.scene.traverse(o => { if (/^(body|handset|cord|screen|key_\d+|line_\d)$/.test(o.name)) part[o.name] = o; });
      // plain coordinates in meters, so parts can move and be clicked
      model.scene.traverse(o => { if (!o.isMesh) return; o.updateMatrix(); const G = o.geometry; for (const n of ['position', 'normal']) { const a = G.attributes[n], f = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { f[i * 3] = a.getX(i); f[i * 3 + 1] = a.getY(i); f[i * 3 + 2] = a.getZ(i); } G.setAttribute(n, new T.BufferAttribute(f, 3)); } G.applyMatrix4(o.matrix); G.boundingBox = G.boundingSphere = null; o.position.set(0, 0, 0); o.quaternion.identity(); o.scale.set(1, 1, 1); });
      model.scene.traverse(o => { if (o.isMesh) { o.material = LOOK[o.material.name] || LOOK.PhoneDark; o.castShadow = o.receiveShadow = true; } });
      // the screen's own coordinates, so the words fill it
      part.screen.traverse(o => { if (!o.isMesh) return; const G = o.geometry; G.computeBoundingBox(); const b = G.boundingBox, P = G.attributes.position, uv = new Float32Array(P.count * 2); for (let i = 0; i < P.count; i++) { uv[i * 2] = (P.getX(i) - b.min.x) / (b.max.x - b.min.x); uv[i * 2 + 1] = (P.getY(i) - b.min.y) / (b.max.y - b.min.y); } G.setAttribute('uv', new T.BufferAttribute(uv, 2)); });
      // the cord hangs from the handset: the higher up, the more it moves along
      const rope = LOOK.OrangeDeep.clone(); rope.onBeforeCompile = q => { LOOK.OrangeDeep.onBeforeCompile(q); q.uniforms.lift = cord.lift; q.vertexShader = 'uniform vec3 lift;\n' + q.vertexShader.replace('#include <project_vertex>', 'transformed += lift * smoothstep(.06, .50, transformed.y);\n#include <project_vertex>'); }; rope.customProgramCacheKey = () => 'cord'; part.cord.traverse(o => { if (o.isMesh) { o.material = rope; o.frustumCulled = false; } });
      const all = new T.Box3().setFromObject(model.scene), c = all.getCenter(new T.Vector3()); model.scene.position.sub(c); body.add(model.scene);
      for (const k in part) { part[k].userData.home = part[k].position.clone(); part[k].traverse(o => o.userData.part = k); }
      await document.fonts?.load('600 40px "Host Grotesk"').catch(() => {}); write(...(said[0] ? said : ['Press a key', 'or lift the handset'])); ready = true; redraw();
    })();
  }

  const ray = new T.Raycaster(), M = new T.Vector2(), V = new T.Vector3();
  return {
    scene, camera, load, write,
    want(v) { want = v; if (v > 0) load(); }, get shown() { return ready && on > .01; }, get spot() { return box; },
    // what is under the pointer: a key's sign, or 'handset'
    at(x, y, W, H) { if (!ready || on < .9) return null; ray.setFromCamera(M.set(x / W * 2 - 1, 1 - y / H * 2), camera); const q = ray.intersectObject(body, true)[0], n = q?.object.userData.part;
      if (n === 'body') { part.key_0.parent.worldToLocal(V.copy(q.point)); let best = .085, near = null; KEYS.split('').forEach((k, i) => { const d = V.distanceTo(part['key_' + i].userData.home); if (d < best) { best = d; near = k; } }); if (near) return near; }      // a click between two keys counts for the nearest one
      return !n ? null : n.startsWith('key_') ? KEYS[+n.slice(4)] : n === 'handset' ? 'handset' : n.startsWith('line_') ? 'handset' : 'phone'; },
    press(k) { const i = KEYS.indexOf(k); if (i >= 0) { down[i] = 1; quiet = 9; } redraw(); }, hover(n) { hot = n; }, lift(v) { lifted = v; quiet = 6; redraw(); },
    update({ dt, clock, W, H, tall, floor, mx, my, spinX, spinY }) {
      on += (want - on) * (still ? 1 : 1 - Math.exp(-dt * 5)); scene.visible = ready && on > .004; if (!scene.visible) return;
      if (camera.aspect !== W / H) { camera.aspect = W / H; camera.updateProjectionMatrix(); }
      // on a computer to the left of the words, on a phone above them
      const free = tall ? Math.max(210, floor - 74) : H, px = tall ? Math.min(W * .74, free * .98) : Math.min(W * .36, H * .70), X = tall ? W * .5 : W * .255, Y = tall ? 74 + free * .49 : H * .475, unit = 2 * Math.tan(FOV * Math.PI / 360) * FAR / H, s = px * unit / 1.32, bob = still ? 0 : Math.sin(clock * .8) * 5;
      box = [X, Y, px]; hold.position.set((X - W / 2) * unit, (H / 2 - Y - bob) * unit - (1 - on) * 1.1, -FAR); hold.scale.setScalar(s * mix(.6, 1, on)); glow.position.copy(hold.position); glow.position.z -= .9; glow.scale.setScalar(s * 1.15);
      hold.rotation.set(.40 + my * .10 + spinY * .010 + (still ? 0 : Math.sin(clock * .53) * .012), .36 + mx * .26 + spinX * .022 + (1 - on) * -1.6 + (still ? 0 : Math.sin(clock * .41) * .03), -.015);
      // it rings twice, then waits
      quiet = Math.max(0, quiet - dt); const beat = clock % 4.6, loud = !still && !quiet && !hot && !lifted && on > .9 ? ease(0, .04, beat) * (1 - ease(.72, .76, beat)) + ease(1.0, 1.04, beat) * (1 - ease(1.72, 1.76, beat)) : 0; ringing += (loud - ringing) * Math.min(1, dt * 24);
      const high = lifted ? 1 : hot === 'handset' ? .34 : 0; up += (high - up) * (still ? 1 : 1 - Math.exp(-dt * 9)); const h = part.handset, home = h.userData.home, shake = Math.sin(clock * 74) * ringing;
      h.position.set(home.x - .05 * up, home.y + .24 * up + Math.abs(shake) * .010, home.z + .07 * up); h.rotation.set(up * -.12, 0, up * .20 + shake * .014);
      V.set(-.47, -.1, 0); cord.lift.value.copy(V).applyEuler(h.rotation).sub(V).add(h.position).sub(home);
      KEYS.split('').forEach((k, i) => { const p = part['key_' + i]; down[i] = Math.max(0, (down[i] || 0) - dt * 4.2); const d = Math.min(1, down[i] * 1.6) * .020 + (hot === k ? .006 : 0); p.position.copy(p.userData.home).addScaledVector(press, -d); });
      glow.material.uniforms.on.value = on * (still ? .8 : .72 + .28 * ringing); glow.material.uniforms.wave.value = still ? 2 : Math.min(2, beat < 1 ? beat / 1.3 : (beat - 1) / 1.3);
    },
  };
}
