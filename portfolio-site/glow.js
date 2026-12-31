// Light that spills: bright things (fire, sun, city lights, orange lines) glow softly over what is around them.
// The picture is drawn into memory first, the bright parts are blurred at five sizes, then both go to the screen.
import * as T from './vendor/three/three.module.min.js';

// Turns light into screen color inside every solid material, so that the picture looks the same with or without the glow.
// Values a little above 1 are kept: they are what glows.
export const DISPLAY = `
  vec3 onScreen(vec3 c) {
    float lo = min(c.r, min(c.g, c.b)); c -= lo < .08 ? lo - 6.25 * lo * lo : .04;
    float p = max(c.r, max(c.g, c.b)), over = 0.;
    if (p > .76) { float q = 1. - .0576 / (p - .52); over = min(1.4, max(0., p - 1.1) * .35); c *= q / p; c = mix(c, vec3(q), 1. - 1. / (.15 * (p - q) + 1.)); }
    c = max(c, 0.); c = mix(c * 12.92, 1.055 * pow(c, vec3(.41666)) - .055, step(.0031308, c));
    return c * (1. + over);
  }`;

export function createGlow(renderer, small) {
  const ok = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
  if (!ok) return null;
  const half = { type: T.HalfFloatType, depthBuffer: false, magFilter: T.LinearFilter, minFilter: T.LinearFilter };
  const full = new T.WebGLRenderTarget(4, 4, { ...half, depthBuffer: true, samples: small ? 2 : 4 }), N = small ? 4 : 5;
  const steps = Array.from({ length: N }, () => new T.WebGLRenderTarget(4, 4, half));
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new T.Scene(), quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
  const vert = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const mat = (frag, uniforms, more) => new T.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, ...more });
  const tap = 'varying vec2 u; uniform sampler2D map; uniform vec2 px; vec3 s(float x, float y){ return min(texture2D(map, u + px * vec2(x, y)).rgb, vec3(4.)); }';
  const down = mat(`${tap} uniform float cut; void main(){
      vec3 c = s(0.,0.) * .125 + (s(-1.,-1.) + s(1.,-1.) + s(-1.,1.) + s(1.,1.)) * .125 + (s(-2.,0.) + s(2.,0.) + s(0.,-2.) + s(0.,2.)) * .0625 + (s(-2.,-2.) + s(2.,-2.) + s(-2.,2.) + s(2.,2.)) * .03125;
      if (cut > 0.) { float p = max(c.r, max(c.g, c.b)), sat = p - min(c.r, min(c.g, c.b)); c *= smoothstep(cut, cut + .35, p + sat * .22); }
      gl_FragColor = vec4(c, 1.); }`, { map: { value: null }, px: { value: new T.Vector2() }, cut: { value: 0 } });
  const up = mat(`${tap} uniform float gain; void main(){ gl_FragColor = vec4((s(0.,0.) * 4. + (s(-1.,0.) + s(1.,0.) + s(0.,-1.) + s(0.,1.)) * 2. + s(-1.,-1.) + s(1.,-1.) + s(-1.,1.) + s(1.,1.)) / 16. * gain, 1.); }`,
    { map: { value: null }, px: { value: new T.Vector2() }, gain: { value: 1 } }, { blending: T.AdditiveBlending, transparent: true });
  const last = mat(`varying vec2 u; uniform sampler2D map, glow; uniform float amount, night, time; uniform vec2 size;
      void main(){ vec3 c = texture2D(map, u).rgb, g = texture2D(glow, u).rgb * amount;
        c = 1. - (1. - min(c, 1.)) * exp(-g * 1.15);
        vec2 q = (u - .5) * vec2(min(1., size.x / size.y), 1.); c *= 1. - mix(.10, .30, night) * smoothstep(.12, .62, dot(q, q) * 1.6);
        float n = fract(sin(dot(gl_FragCoord.xy + fract(time) * 61., vec2(12.9898, 78.233))) * 43758.5453) - .5;
        gl_FragColor = vec4(c + n * mix(.012, .020, night), 1.); }`, { map: { value: full.texture }, glow: { value: steps[0].texture }, amount: { value: .7 }, night: { value: 0 }, time: { value: 0 }, size: { value: new T.Vector2(1, 1) } });
  const pass = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(scene, cam); };
  return {
    uniforms: last.uniforms, cut: 1,
    size(w, h) { full.setSize(w, h); last.uniforms.size.value.set(w, h); steps.forEach((t, i) => t.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1)))); },
    render(paint) {
      renderer.setRenderTarget(full); paint();
      const auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.autoClear = false;
      let from = full; steps.forEach((t, i) => { down.uniforms.map.value = from.texture; down.uniforms.px.value.set(1 / from.width, 1 / from.height); down.uniforms.cut.value = i ? 0 : this.cut; pass(down, t); from = t; });
      for (let i = N - 1; i > 0; i--) { up.uniforms.map.value = steps[i].texture; up.uniforms.px.value.set(1 / steps[i].width, 1 / steps[i].height); up.uniforms.gain.value = .95; pass(up, steps[i - 1]); }
      pass(last, null); renderer.autoClear = true; renderer.shadowMap.autoUpdate = auto;
    },
    free() { full.dispose(); steps.forEach(t => t.dispose()); },
  };
}
