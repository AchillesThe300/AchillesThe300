// Hospital wristbands around the rocket, one for each thing a hospital asks an operator for (#reasons). The one you pick opens up, turns its words to you and stops.
import * as T from './vendor/three/three.module.min.js';

const ORANGE = '#d63a00', INK = '#0b1626';
export function createBands(material, { still }) {
  const group = new T.Group(), all = [], hits = []; let held = 0, made = false; const P = new T.Vector3();
  const LONG = 2048, HIGH = 224;
  function print(name, i) {                    // half of the way around: the words in the middle, the bar code and the name beside them
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = LONG; c.height = HIGH; g.fillStyle = '#fff'; g.fillRect(0, 0, LONG, HIGH); g.fillStyle = ORANGE; g.fillRect(0, 0, LONG, 14); g.fillRect(0, HIGH - 14, LONG, 14);
    g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; let size = 124; do { g.font = `700 ${size}px "Host Grotesk", sans-serif`; size -= 4; } while (g.measureText(name).width > 1090); g.fillText(name, LONG / 2, HIGH / 2 + 6);
    let s = 7 + i * 13; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let x = 60; x < 330;) { const w = 4 + Math.floor(r() * 4) * 4; g.fillRect(x, 44, w, HIGH - 88); x += w + 5 + Math.floor(r() * 3) * 4; }
    g.textAlign = 'left'; g.font = '600 54px "Host Grotesk", sans-serif'; g.fillText('Juni, David', 1670, 88); g.font = '500 44px "Host Grotesk", sans-serif'; g.fillStyle = '#46566b'; g.fillText('Operator', 1670, 146);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.wrapS = T.RepeatWrapping; t.repeat.x = 2; return t;
  }
  function make(names) {
    made = true; const shape = new T.CylinderGeometry(1.5, 1.5, .64, 96, 1, true), snap = new T.CylinderGeometry(.17, .17, .10, 24), lining = material(0xdfe6ee, .7); lining.side = T.BackSide;
    names.forEach((name, i) => {
      const hold = new T.Group(), turn = new T.Group(), m = material(0xffffff, .5, 0, { envMapIntensity: .7 }); m.map = print(name, i); m.emissive.set(0xffffff); m.emissiveMap = m.map; m.emissiveIntensity = .1;
      const out = new T.Mesh(shape, m), back = new T.Mesh(shape, lining), pin = material(0xd63a00, .35); out.userData.i = i; turn.add(out, back);
      for (const a of [0, Math.PI]) { const q = new T.Mesh(snap, pin); q.position.set(Math.sin(a) * 1.52, 0, Math.cos(a) * 1.52); q.rotation.x = Math.PI / 2; turn.add(q); }
      turn.rotation.z = 0; hold.rotation.z = -Math.PI / 2; hold.add(turn); group.add(hold); hits.push(out); all.push({ hold, turn, m, near: 0, spin: i * 1.9, i });
    });
  }
  return {
    group, hits, set(names) { this.names = names; }, get held() { return held; }, focus(i) { held = i; },
    update(dt, clock, show, camera, ship, tall) {
      group.visible = show > .01; if (!group.visible || !this.names) return; if (!made) make(this.names);
      ship.updateMatrixWorld(); P.copy(camera.position); ship.worldToLocal(P); const face = Math.atan2(-P.y, P.z) - Math.PI / 2, n = all.length, k = still ? 1 : 1 - Math.exp(-dt * 4.2);
      for (const b of all) {
        const on = b.i === held; b.near += ((on ? 1 : 0) - b.near) * k; const f = b.near * b.near * (3 - 2 * b.near), s = Math.min(1, Math.max(0, show * 1.7 - b.i * .09));
        if (on) { let d = (face - b.spin) % Math.PI; if (d > Math.PI / 2) d -= Math.PI; if (d < -Math.PI / 2) d += Math.PI; b.spin += d * k; } else b.spin += dt * (b.i % 2 ? .34 : -.28);
        const wide = 1 + f * (tall ? .62 : .86) + (1 - s) * 3; b.hold.position.x = ((n - 1) / 2 - b.i) * 1.06 - .35; b.turn.scale.set(wide * Math.max(.001, s), (1 + f * .62) * Math.max(.001, s), wide * Math.max(.001, s)); b.turn.rotation.y = b.spin;
        b.hold.rotation.set(Math.sin(clock * .7 + b.i) * .07 * (1 - f), Math.sin(clock * .55 + b.i * 2.1) * .08 * (1 - f), -Math.PI / 2); const c = .50 + .50 * f; b.m.color.setScalar(c); b.m.emissiveIntensity = .03 + .22 * f;
      }
    },
  };
}
