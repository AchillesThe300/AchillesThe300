// The five windows on Home. Each one is a picture with depth behind glass, so it moves like a real view when you move.
// The window you point at opens wide. Without 3D the same windows show plain pictures (see .bays in styles.css).
export function createWall(wall, { still }) {
  const canvas = wall.querySelector('canvas'), items = [...wall.querySelectorAll('li')], gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' });
  let on = 0, seen = false, touched = 0, turned = 0, frame = 0, last = 0, mx = 0, my = 0, gx = 0, gy = 0; const wins = items.map((li, i) => ({ li, a: li.firstElementChild, name: li.dataset.world, open: i ? 0 : 1, has: 0 }));
  const pick = i => { if (i === on) return; on = i; items.forEach((li, k) => li.classList.toggle('on', k === i)); wake(); };

  // ---------- pointing, tapping and the keyboard ----------
  const busy = () => { touched = performance.now(); };
  wins.forEach(({ li, a }, i) => {
    li.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { busy(); pick(i); } }); a.addEventListener('focus', () => { if (a.matches(':focus-visible')) { busy(); pick(i); } });
    a.addEventListener('click', e => { busy(); if (i !== on) { e.preventDefault(); pick(i); } });      // a finger opens the window first, and goes in with the second tap
  });
  wall.addEventListener('pointermove', busy, { passive: true });
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { gx = e.clientX / innerWidth * 2 - 1; gy = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; turned = performance.now(); if (seen) { load(); wake(); } }, { threshold: .15 }).observe(wall);

  // ---------- drawing ----------
  let prog, at = {}, ok = false, asked = false;
  const VERT = 'attribute vec2 p; uniform vec4 box; uniform vec2 view; varying vec2 q; void main(){ q = p * box.zw; vec2 s = (box.xy + q) / view * 2. - 1.; gl_Position = vec4(s.x, -s.y, 0., 1.); }';
  const FRAG = `precision highp float; varying vec2 q; uniform sampler2D map; uniform vec4 box; uniform vec2 lean, glint; uniform float round, px, open, has, scale;
    vec2 pic(vec2 u){ return clamp(u, vec2(.004), vec2(.996)); }
    vec3 look(vec2 u){ u = pic(u); return texture2D(map, vec2(u.x * .5, u.y)).rgb; } float near(vec2 u){ u = pic(u); return texture2D(map, vec2(u.x * .5 + .5, u.y)).r; }
    void main(){ vec2 h = box.zw * .5, c = q - h, e = abs(c) - h + round; float d = length(max(e, 0.)) + min(max(e.x, e.y), 0.) - round, a = smoothstep(px, -px, d); if (a <= 0.) discard;
      vec2 u = c / (vec2(1.6, 1.) * scale) + .5, g = u; for (int i = 0; i < 7; i++) g = u + lean * (near(g) - .40);
      vec3 col = look(g); float l = dot(col, vec3(.3, .6, .1)); col = mix(mix(vec3(l), col, .72) * .66, col, open);
      float y = q.y / box.w; col *= 1. - .62 * smoothstep(.34, 0., y) - (.10 + .64 * open) * smoothstep(min(.52, 1. - 165. / box.w), 1. - 34. / box.w, y);
      col *= mix(.42, 1., smoothstep(0., -26., d)); float s = (c.x + c.y * .55) / h.y - glint.x; col += vec3(.75, .86, 1.) * (.07 * smoothstep(.34, .30, abs(s)) + .05 * smoothstep(.10, .07, abs(s - .52)));
      col += vec3(.8, .9, 1.) * .30 * smoothstep(-3.2, -.6, d) * (.35 + .65 * smoothstep(1., 0., y));
      gl_FragColor = vec4(mix(vec3(.02, .03, .05), col, has) * a, a); }`;
  function setup() {
    const make = (kind, src) => { const s = gl.createShader(kind); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); return s; };
    prog = gl.createProgram(); gl.attachShader(prog, make(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, make(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog); gl.useProgram(prog);
    for (const n of ['box', 'view', 'lean', 'glint', 'round', 'px', 'open', 'has', 'scale']) at[n] = gl.getUniformLocation(prog, n);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); const p = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); ok = true;
  }
  function load() {
    if (asked || !ok) return; asked = true;
    wins.forEach(w => { const i = new Image(); i.onload = () => { if (!ok) return; w.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, w.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, i); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); w.has = still ? 1 : .01; wake(); }; i.src = `img/window-${w.name}.webp`; });
  }
  const wake = () => { if (!frame && ok && seen) { last = performance.now(); frame = requestAnimationFrame(draw); } };
  function draw(now) {
    frame = 0; if (!seen || !ok || gl.isContextLost()) return; const dt = Math.min(.05, (now - last) / 1000), t = now / 1000; last = now;
    if (!still && now - touched > 9000 && now - turned > 4600 && !document.hidden) { turned = now; pick((on + 1) % wins.length); } if (now - touched < 9000) turned = now;
    const r = wall.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1), W = Math.round(r.width * k), H = Math.round(r.height * k); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    mx += (gx - mx) * Math.min(1, dt * 5); my += (gy - my) * Math.min(1, dt * 5); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform2f(at.view, r.width, r.height); gl.uniform1f(at.px, .75 / k);
    let moving = !still; wins.forEach((w, i) => {
      const b = w.li.getBoundingClientRect(), x = b.left - r.left, y = b.top - r.top, side = ((x + b.width / 2) / r.width - .5) * 2, o = i === on ? 1 : 0; w.open += (o - w.open) * (still ? 1 : Math.min(1, dt * 5)); if (Math.abs(o - w.open) > .002) moving = true; if (w.has) w.has = Math.min(1, w.has + dt * 2.2);
      const cover = Math.max(b.width / 1.6, b.height) * (1.20 - .06 * w.open), drift = still ? 0 : 1;
      gl.uniform4f(at.box, x, y, b.width, b.height); gl.uniform1f(at.round, Math.min(parseFloat(getComputedStyle(w.li).borderTopLeftRadius) || 0, b.height / 2)); gl.uniform1f(at.open, w.open); gl.uniform1f(at.has, w.has); gl.uniform1f(at.scale, cover);
      gl.uniform2f(at.lean, mx * .050 + drift * Math.sin(t * .5 + i * 1.3) * .026, my * .034 + drift * Math.cos(t * .41 + i) * .012); gl.uniform2f(at.glint, -side * .5 - mx * .55 + .2, 0);
      if (w.tex) gl.bindTexture(gl.TEXTURE_2D, w.tex); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    });
    if (moving || wins.some(w => w.has > 0 && w.has < 1)) frame = requestAnimationFrame(draw);
  }
  if (gl) try {
    setup(); wall.classList.add('deep');
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); ok = false; asked = false; wins.forEach(w => { w.tex = null; w.has = 0; }); wall.classList.remove('deep'); }); canvas.addEventListener('webglcontextrestored', () => { setup(); wall.classList.add('deep'); if (seen) { load(); wake(); } });
    addEventListener('resize', wake);
  } catch (e) { console.warn('The windows show plain pictures instead.', e); }
}
