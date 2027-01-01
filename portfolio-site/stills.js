// The site without 3D graphics: many hospital computers have none. A still picture of every place stands behind the words instead, and everything you can click still works.
// The pictures are taken from the 3D scene itself: tools/stills/. Only the ones you come near are loaded.
const WIDE = 1760, HIGH = 940, GLOBE = { mars: [.103, .69, .081], pho: [.291, .675, .088], wok: [.5, .658, .1], gpu: [.709, .675, .088], google: [.895, .69, .081] };      // where the glass worlds are in their picture, and how big

const ROOM = {wide: {phone: [0.7374, 0.652], mars: [0.6377, 0.6509], pho: [0.5416, 0.6497], wok: [0.4491, 0.6485], gpu: [0.3599, 0.6474], google: [0.2739, 0.6464]}, tall: {phone: [0.5867, 0.4961], mars: [0.3582, 0.4953], pho: [0.1354, 0.4946]}};      // and where the names go under the rocket's windows, in the wide and in the tall picture

export function createStills(sky, tags, rooms = {}) {
  const box = document.createElement('div'), made = new Map(); box.id = 'stills'; box.setAttribute('aria-hidden', 'true'); sky.before(box); let at = ''; const tall = () => innerWidth < 820 || innerWidth / innerHeight < .95, file = shot => shot !== 'hero' ? shot : tall() ? 'rocket-tall' : 'rocket';
  function get(shot) { let i = made.get(shot); if (!i) { i = new Image(...(file(shot) === 'rocket-tall' ? [780, 1520] : [WIDE, HIGH])); i.alt = ''; i.decoding = 'async'; i.src = `img/view-${file(shot)}.webp`; i.className = 'v-' + shot; box.append(i); made.set(shot, i); } return i; }
  function place() {                          // the names go under their glass worlds, wherever the window puts them
    const W = innerWidth, H = box.clientHeight || innerHeight, k = Math.max(W / WIDE, H / HIGH);
    const up = tall(), [w, h] = up ? [780, 1520] : [WIDE, HIGH], K = Math.max(W / w, H / h); for (const n in rooms) { const q = (up ? ROOM.tall : ROOM.wide)[n]; rooms[n].hidden = !q; if (q) rooms[n].style.transform = `translate(${W / 2 + (q[0] - .5) * w * K}px, ${H / 2 + (q[1] - .5) * h * K}px) translateX(-50%)`; }
    for (const n in GLOBE) { const [x, y, r] = GLOBE[n], a = tags[n], R = r * WIDE * k; a.style.transform = `translate(${W / 2 + (x - .5) * WIDE * k}px, ${H / 2 + (y - .5) * HIGH * k + R}px) translateX(-50%)`; a.style.setProperty('--globe', R * 2 + 'px'); }
  }
  addEventListener('resize', () => { const i = made.get('hero'), src = `img/view-${file('hero')}.webp`; if (i && i.getAttribute('src') !== src) i.src = src; place(); }); place();
  return {
    fly(a, b, t) {
      const shot = t < .5 ? a : b; if (b !== a && t > 0) get(b); for (const n in rooms) rooms[n].classList.toggle('on', a === 'hero' && (b === a || t < .1)); if (shot === at) return; at = shot; for (const n in tags) tags[n].classList.toggle('on', shot === 'fleet');
      const show = () => { if (at === shot) for (const [n, i] of made) i.classList.toggle('on', n === shot); }; get(shot).decode().then(show, show);
    },
    soon(shots) { shots.slice(0, 3).forEach(get); },
  };
}
