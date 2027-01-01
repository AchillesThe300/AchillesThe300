// The site without 3D graphics: many hospital computers have none. A still picture of every place stands behind the words instead, and everything you can click still works.
// The pictures are taken from the 3D scene itself: tools/stills/. Only the ones you come near are loaded.
const WIDE = 1760, HIGH = 940, GLOBE = { mars: [.103, .69, .081], pho: [.291, .675, .088], wok: [.5, .658, .1], gpu: [.709, .675, .088], google: [.895, .69, .081] };      // where the glass worlds are in their picture, and how big

export function createStills(sky, tags) {
  const box = document.createElement('div'), made = new Map(); box.id = 'stills'; box.setAttribute('aria-hidden', 'true'); sky.before(box); let at = '';
  function get(shot) { let i = made.get(shot); if (!i) { i = new Image(WIDE, HIGH); i.alt = ''; i.decoding = 'async'; i.src = `img/view-${shot}.webp`; i.className = 'v-' + shot; box.append(i); made.set(shot, i); } return i; }
  function place() {                          // the names go under their glass worlds, wherever the window puts them
    const W = innerWidth, H = box.clientHeight || innerHeight, k = Math.max(W / WIDE, H / HIGH);
    for (const n in GLOBE) { const [x, y, r] = GLOBE[n], a = tags[n], R = r * WIDE * k; a.style.transform = `translate(${W / 2 + (x - .5) * WIDE * k}px, ${H / 2 + (y - .5) * HIGH * k + R}px) translateX(-50%)`; a.style.setProperty('--globe', R * 2 + 'px'); }
  }
  addEventListener('resize', place); place();
  return {
    fly(a, b, t) {
      const shot = t < .5 ? a : b; if (b !== a && t > 0) get(b); if (shot === at) return; at = shot; for (const n in tags) tags[n].classList.toggle('on', shot === 'fleet');
      const show = () => { if (at === shot) for (const [n, i] of made) i.classList.toggle('on', n === shot); }; get(shot).decode().then(show, show);
    },
    soon(shots) { shots.slice(0, 3).forEach(get); },
  };
}
