// The site without 3D graphics: many hospital computers have none. A still picture of every place stands behind the words instead, and everything you can click still works.
// The pictures are taken from the 3D scene itself: tools/stills/. Only the ones you come near are loaded.
const WIDE = 1760, HIGH = 940, GLOBE = { mars: [.103, .69, .081], pho: [.291, .675, .088], wok: [.5, .658, .1], gpu: [.709, .675, .088], google: [.895, .69, .081] };      // where the glass worlds are in their picture, and how big

const ROOM = { wide: { phone: [.7377, .6541], mars: [.6348, .6529], pho: [.5359, .6516], wok: [.4407, .6504], gpu: [.3489, .6493], google: [.2605, .6481] },
  tall: { phone: [.6887, .2486, -100], mars: [.5885, .292, -100], pho: [.49, .3347, -100], wok: [.3931, .3767, -100], gpu: [.2982, .4179, -100], google: [.3456, .5158, 0] } };      // and where the names go: under the rocket's windows in the wide picture, beside them in the tall one

export function createStills(sky, tags, rooms = {}) {
  const box = document.createElement('div'), made = new Map(); box.id = 'stills'; box.setAttribute('aria-hidden', 'true'); sky.before(box); let at = ''; const tall = () => innerWidth < 820 || innerWidth / innerHeight < .95, file = shot => shot !== 'hero' ? shot : tall() ? 'rocket-tall-2' : 'rocket-2';
  function get(shot) { let i = made.get(shot); if (!i) { i = new Image(...(file(shot) === 'rocket-tall-2' ? [780, 1520] : [WIDE, HIGH])); i.alt = ''; i.decoding = 'async'; i.src = `img/view-${file(shot)}.webp`; i.className = 'v-' + shot; box.append(i); made.set(shot, i); } return i; }
  function place() {                          // the names go under their glass worlds, wherever the window puts them
    const W = innerWidth, H = box.clientHeight || innerHeight, k = Math.max(W / WIDE, H / HIGH);
    const up = tall(), [w, h] = up ? [780, 1520] : [WIDE, HIGH], K = Math.max(W / w, H / h), lie = up ? W >= 600 || H <= 700 ? .3 : .5 : H < 480 ? 1 : .5; for (const n in rooms) { const q = (up ? ROOM.tall : ROOM.wide)[n]; rooms[n].hidden = !q; if (q) rooms[n].style.transform = `translate(${W / 2 + (q[0] - .5) * w * K}px, ${(H - h * K) * lie + q[1] * h * K}px) ${up ? `translate(${q[2]}%, -50%)` : 'translateX(-50%)'}`; }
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
