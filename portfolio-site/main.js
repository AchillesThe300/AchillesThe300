// Pages, scrolling and small helpers. The 3D view is in scene.js.
import { createScene } from './scene.js';
import { createSound } from './sound.js';
import { createGame, createDesk } from './game.js';
import { createWall } from './windows.js';
import { BAND } from './parade.js';
import { facing } from './books.js';
import { createCpr } from './cpr.js';
import { ALBUM } from './visor.js';
import { createTour } from './tour.js';
import { createContact } from './contact.js';
import { createFax } from './fax.js';
import { createStills } from './stills.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.documentElement.classList.add('js');
$$('.stop').forEach(s => s.classList.add(s.dataset.tone));

history.scrollRestoration = 'manual';
// A link made for one employer: ?for=Mass%20General greets them by name, on the page and on the hospital's roof. links.html makes these links.
// On Home a visitor can type the name too (#sign).
const nameOnly = s => (s || '').normalize('NFC').replace(/\s+/g, ' ').replace(/[^\p{L}\p{N} &'’.,-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 40), plainWords = new Map($$('[data-for]').map(q => [q, q.textContent])), guest = nameOnly(new URLSearchParams(location.search).get('for'));
function greet(name) { document.documentElement.classList.toggle('guest', !!name); for (const [q, words] of plainWords) q.textContent = name ? q.dataset.for.replaceAll('{name}', name) : words; }
if (guest) {
  greet(guest);
  for (const a of document.querySelectorAll('a[href^="mailto:"]')) a.href = a.href.split('?')[0] + '?subject=' + encodeURIComponent('Communication Operator for ' + guest);
  document.title = 'David Juni for ' + guest;
}
const hint = $('#hint'), upright = matchMedia('(max-width: 819px), (max-aspect-ratio: 19/20)'); const deskBox = $('#desk'); let desk = null, view = null, stills = null, page = null, stops = [], spans = [];

// ---------- which page ----------
function measure() {
  const H = innerHeight;
  spans = stops.map(s => { const r = s.getBoundingClientRect(), top = r.top + scrollY, bottom = top + r.height, mid = (top + bottom) / 2; return r.height > H ? [top + H / 2, bottom - H / 2] : [mid, mid]; });
  stops.forEach(s => s.id && (s.style.scrollMarginTop = s.getBoundingClientRect().top + scrollY - landing(s) + 'px'));   // the browser's own jump to a #link lands there too
}
// where to stop so that a section's words are in full view
function landing(s) {
  const letter = upright.matches && s.querySelector('#letter'); if (letter) return letter.getBoundingClientRect().top + scrollY - 104;      // on a phone the letter comes first, so you see it write itself
  const r = s.querySelector('.text').getBoundingClientRect(), H = innerHeight, sheet = getComputedStyle(s).alignItems === 'end';
  if (upright.matches && s.querySelector('.story')) return r.top + scrollY - Math.max(H * .4, H - r.height - 14);      // on a phone you land on the project's world, and its story comes up under it
  return r.top + scrollY - (r.height > H - 110 ? 96 : sheet ? H - r.height - 14 : Math.max((H - r.height) / 2, Math.min(92, H - r.height - 12)));
}
let leap = false;
function show(hash, first) {
  if (hash === '#my-certificates') hash = '#certificates';
  const spot = document.getElementById(hash.slice(1)) || $('#home'), next = spot.closest('.page') || $('#home'), changed = next !== page;
  if (changed) {
    page = next; document.body.dataset.page = page.id; $$('.page').forEach(p => p.classList.toggle('on', p === page)); stops = [...page.querySelectorAll('.stop')];
    $$('nav a').forEach(a => a.hash === '#' + page.id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    const h = page.querySelector('h1'); h.tabIndex = -1; if (!first) h.focus({ preventScroll: true });
  }
  measure();
  const at = spot !== page && stops.includes(spot) ? landing(spot) : 0;
  scrollTo({ top: at, behavior: changed || still || leap ? 'instant' : 'smooth' }); update(changed && !first ? 2.3 : 3.2);  if (changed && !first) setTimeout(ahead, 1200);
}

// ---------- scroll position to camera shot ----------
let speed = 3.2, slowUntil = 0; const compact = matchMedia('(min-width: 820px) and (max-height: 760px)');
function update(k) {
  if (typeof k === 'number') { speed = k; slowUntil = performance.now() + 1600; } else if (performance.now() > slowUntil) speed = 3.8;
  const y = scrollY + innerHeight / 2; let i = 0; while (i < spans.length - 1 && y > spans[i + 1][0]) i++;
  const a = stops[i], b = stops[Math.min(i + 1, stops.length - 1)], from = spans[i][1], to = (spans[i + 1] || spans[i])[0];
  let t = y <= from || to <= from ? 0 : Math.min(1, (y - from) / (to - from)); t = Math.min(1, Math.max(0, (t - .12) / .76)); t = t * t * (3 - 2 * t);
  const spill = Math.max(0, a.offsetHeight - innerHeight); $('#rooms').classList.toggle('off', scrollY > 24);      // on a small phone the first screen is longer than the window
  for (const q of stops) q.style.opacity = q === a && a !== b && q.matches('.hero') ? Math.max(0, 1 - Math.max(0, scrollY - spill) / innerHeight * 4).toFixed(3) : q === a && a !== b && t > 0 && q.id !== 'certificates' ? Math.max(0, 1 - t * 3.2).toFixed(3) : '';   // the words clear the view during a flight
  for (const q of [a, b]) {                        // words fade out before they slide under the menu
    const w = q.querySelector('.text'), shaded = q.matches('.world, .bare, .dawn') && w.id !== 'game';                  // where the picture is only shaded, each piece fades by itself, so the shade stays whole
    for (const c of shaded ? w.children : [w]) { const cut = (compact.matches ? 56 : 74) - c.getBoundingClientRect().top; c.classList.toggle('cut', cut > 0); c.style.maskImage = c.style.webkitMaskImage = cut > 0 ? `linear-gradient(transparent ${cut}px, #000 ${cut + 46}px)` : ''; }
  }
  const go = spans[i][1] > spans[i][0] ? Math.min(1, Math.max(0, (y - spans[i][0]) / (spans[i][1] - spans[i][0]))) : 0;   // how far along a tall stop
  const card = (t < .5 ? a : b).querySelector('.text').getBoundingClientRect().top; hint.style.bottom = upright.matches && card < innerHeight * .84 ? innerHeight - card + 16 + 'px' : '';   // the hint rides on top of the words
  offer(t < .3 ? a : t > .85 ? b : null, card);
  document.body.classList.toggle('sunrise', a.dataset.shot === 'hero' && t < .3);   // the sky is dark enough there, the menu needs no shade
  view?.fly(a.dataset.shot, b.dataset.shot, t, speed, go, t > .3 && t < .5 ? 1 : Math.min(1, card / innerHeight)); stills?.fly(a.dataset.shot, b.dataset.shot, t);
  desk?.show(stops[0].contains(deskBox) && y < spans[0][1] + innerHeight * .25);
  if (!sky) setTone((t < .5 ? a : b).dataset.tone);
}
// the glass button in the picture: one big moment for the world you are in
const wow = $('#wow'); let wowAt = null;
function offer(stop, card) { const words = stop?.dataset.wow || ''; if (stop !== wowAt) { wowAt = stop; wow.classList.toggle('on', !!words); if (words) wow.classList.toggle('show', !!stop.closest('#music')); if (words) { wow.textContent = words; wow.hidden = false; } } if (words) { wow.style.bottom = upright.matches ? innerHeight - card + 14 + 'px' : ''; wow.classList.toggle('on', !upright.matches || card > 190); if (upright.matches) hint.style.bottom = innerHeight - card + 76 + 'px'; } }
function burst() { const shot = wowAt?.dataset.shot, name = { hackathon: 'mars', newyork: 'parade', florida: 'parade' }[shot] || shot; if (!wowAt?.dataset.wow) return; view?.strike(name, shot === 'florida' ? 101 : 100); sound.play('push'); if (shot === 'florida' && sound.on) [500, 900, 1300, 1700].forEach(t => setTimeout(() => sound.play('push'), t)); }
wow.addEventListener('click', burst);
function ahead() { stills?.soon(stops.map(q => q.dataset.shot)); if (view && !navigator.connection?.saveData) view.soon(stops.map(q => q.dataset.shot)); }                   // the rooms of this page, before you reach them
function setTone(tone) { if (!document.body.classList.contains(tone)) { document.body.classList.remove('day', 'night'); document.body.classList.add(tone); } }
// once the 3D runs, the menu and the words follow the real color of the sky (0 is day, 1 is space)
let sky = false, dusk = -1;
function onSky(n) {
  n = Math.round(n * 100) / 100; if (n === dusk) return; dusk = n; sky = true; setTone(n > .5 ? 'night' : 'day');
  const fade = (a, b) => { const x = Math.min(1, Math.max(0, (n - a) / (b - a))); return x * x * (3 - 2 * x); };
  document.body.style.setProperty('--by-day', 1 - fade(.12, .45)); document.body.style.setProperty('--by-night', fade(.5, .82));
}
let asked = false; const soon = () => { if (!asked) { asked = true; requestAnimationFrame(() => { asked = false; update(); }); } };
addEventListener('scroll', soon, { passive: true });
addEventListener('hashchange', () => show(location.hash));
let width = innerWidth; const fit = () => { view?.resize(); measure(); update(); };
addEventListener('resize', () => { if (innerWidth !== width || matchMedia('(pointer: fine)').matches) { width = innerWidth; fit(); } });
document.addEventListener('click', e => {        // a second click on the same link still goes there
  const a = e.target.closest('a[href^="#"]'); if (a && a.hash === location.hash) { e.preventDefault(); show(a.hash); }
});

// ---------- small helpers ----------
const clock = $('#clock'), tick = () => { clock.textContent = ', where it’s ' + new Date().toLocaleTimeString('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit' }); };
tick(); setInterval(tick, 15000);

// The resume buttons download a PDF. Inside Claude's preview a page can't do that alone: it asks the viewer to save the file,
// and if that isn't offered, the button goes to a web address that downloads the same file.
let saver = null; const inPreview = !!window.claude?.use;
if (inPreview) window.claude.use('downloads').then(d => saver = d).catch(() => {});
if (inPreview) document.addEventListener('click', e => {
  const a = e.target.closest('a[download]'); if (!a?.dataset.web) return;
  const file = a.getAttribute('href').split('/').pop(), web = () => { a.href = a.dataset.web; a.removeAttribute('download'); };
  if (!saver) { web(); return; }
  e.preventDefault(); fetch(a.href).then(q => { if (!q.ok) throw q; return q.blob(); }).then(data => saver.save({ filename: file, data })).catch(err => { if (err?.code !== 'declined' && err?.code !== 'rate_limited') web(); });
});

// A list with one open row. go(row, number, mine): what the 3D does with it. every: how many milliseconds until it moves on by itself, until somebody picks.
function rows(list, go, every) {
  const all = [...list.children]; let now = 0, chosen = false;
  const pick = (i, mine = true) => { if (mine) chosen = true; now = (i + all.length) % all.length; all.forEach((li, k) => { const on = k === now; li.classList.toggle('on', on); li.firstElementChild.setAttribute('aria-expanded', on); }); go(all[now], now, mine); };
  all.forEach(li => { const b = document.createElement('b'); b.textContent = li.firstElementChild.textContent; b.setAttribute('aria-hidden', 'true'); li.lastElementChild.prepend(b); });      // the open row's name, printed big on its plate
  all.forEach((li, i) => li.firstElementChild.addEventListener('click', () => pick(i)));
  if (every && !still) { let there = false; new IntersectionObserver(([e]) => there = e.isIntersecting, { threshold: .6 }).observe(list); setInterval(() => { if (there && !chosen && !document.hidden) pick(now + 1, false); }, every); }
  return Object.assign(pick, { all });
}
// Skills: the open row is what the giant screen of mission control shows
const pickSkill = rows($('#groups'), (li, i) => view?.skill(i), 5200), skills = pickSkill.all;
// Schools: the open row turns you to that school's book, lights it up and sends small books into the air
const pickSchool = rows($('#schools'), li => { const i = +li.dataset.book; view?.strike('river', i); view?.face(facing[i]); }), schools = pickSchool.all;

// Founder: every row makes the fifteen small rockets fly another way
const pickCrew = rows($('#crew'), (li, i) => view?.crew(i), 6000);
// My shift: the open row is what the hospital does. Calls go to one room after another, the alarms turn red, or the code team runs.
const shift = $('#shift'), LOOK = [10, 47, 6], TALL = [2, 53, -9]; let duty = 0, onShift = false, room = 0;
const work = () => { if (!onShift || !view) return; view.strike('phone', duty); if (duty === 0) { view.call(room); room = (room + 3) % 10; } else if (duty === 1) view.call(6); else view.call(2); };
const pickShift = rows(shift, (li, i, mine) => { duty = i; work(); view?.face((upright.matches ? TALL : LOOK)[i]); }, 6500);
new IntersectionObserver(([e]) => { if (e.isIntersecting === onShift) return; onShift = e.isIntersecting; if (onShift) { work(); if (duty) view?.face((upright.matches ? TALL : LOOK)[duty]); } else { view?.strike('phone', -1); view?.call(-1); } }, { threshold: .5 }).observe(shift);
if (!still) setInterval(() => { if (onShift && duty === 0 && !document.hidden) work(); }, 1700);
// The three projects: each chapter looks at another part of its world. Nothing turns until you choose.
for (const [name, looks] of [['#mars-story', [2, 9, -9, 5]], ['#pho-story', [-7, 8, 0, 5]], ['#wok-story', [-9, 9, 0, 5]]]) rows($(name), (li, i, mine) => { if (mine && !upright.matches) view?.face(looks[i]); });
// GPU Cloud: the open row is what the chip city does. Google Program: one more app takes off.
rows($('#chip'), (li, i) => view?.strike('gpu', i), 7500);
let flown = 0; $('#launch').addEventListener('click', () => { flown++; view?.strike('google', 0); sound.play('yes'); $('#sky-count').textContent = flown === 1 ? 'Your app is in the sky. Launch another one.' : `You launched ${flown} apps.`; });
// Hands-on: the open row plays in the visor. A click on the visor, or the button, opens the photos and videos big.
const pickSeen = rows($('#seen'), (li, i) => view?.strike('orion', i), 9500), seen = pickSeen.all, album = $('#album'); let leaf = 0;
function showLeaf(i) {
  leaf = (i + ALBUM.length) % ALBUM.length; const q = ALBUM[leaf], box = album.querySelector('.shot'), it = document.createElement(q.clip ? 'video' : 'img');
  if (q.clip) Object.assign(it, { src: `clips/${q.clip}.mp4`, poster: `img/${q.file}.webp`, muted: true, loop: true, playsInline: true, controls: true, autoplay: !still }); else it.src = `img/${q.file}.webp`;
  if (q.clip) it.setAttribute('aria-label', q.say); else it.alt = q.say; box.replaceChildren(it); $('#album-name').textContent = seen[q.row].firstElementChild.textContent; $('#album-say').textContent = q.say; if (!album.open) { album.showModal(); $('#album-next').focus(); }
}
const openAlbum = () => { const r = Math.max(0, seen.findIndex(li => li.classList.contains('on'))); pickSeen(r); showLeaf(ALBUM.findIndex(q => q.row === r) + (view?.step?.('orion') ?? 0)); };
$('#album-open').addEventListener('click', openAlbum); $('#album-next').addEventListener('click', () => showLeaf(leaf + 1)); $('#album-back').addEventListener('click', () => showLeaf(leaf - 1)); $('#album-close').addEventListener('click', () => album.close());
album.addEventListener('keydown', e => { if (e.target.matches?.('video')) return; if (e.key === 'ArrowRight') showLeaf(leaf + 1); if (e.key === 'ArrowLeft') showLeaf(leaf - 1); });
album.addEventListener('click', e => { if (e.target === album) album.close(); }); album.addEventListener('close', () => album.querySelector('.shot').replaceChildren());

// Music: a click on a player plays one note. The button lets the whole band play the start of an old song that belongs to everybody.
const SONG = [[0, 1], [2, 1], [3, 1], [4, 5], [0, 1], [2, 1], [3, 1], [4, 5], [0, 1], [2, 1], [3, 1], [4, 2], [2, 2], [0, 2], [2, 2], [1, 5], [2, 1], [2, 1], [1, 1], [0, 3], [0, 1], [2, 2], [4, 2], [4, 1], [3, 4], [2, 1], [3, 1], [4, 2], [2, 2], [0, 2], [1, 2], [0, 4]];     // which note (0 is C), and how many beats
const bandButton = $('#band'), BEAT = .27; let song = [];
function strike(i, long) { const p = BAND[i]; if (!p) return; sound.note(p.plays, p.note, long); view?.strike('parade', i); }
function stopBand() { song.forEach(clearTimeout); song = []; bandButton.textContent = 'Play the whole band'; }
function playBand() {
  stopBand(); bandButton.textContent = 'Stop the band'; let t = .05; const at = (when, go) => song.push(setTimeout(go, when * 1000)), voice = n => BAND.findIndex(p => p.note === n && !/bass|snare/.test(p.plays));
  for (const [n, beats] of SONG) { const long = beats * BEAT; at(t, () => strike(voice(n), long * .86)); t += long; }
  for (let b = 3, side = 0; b * BEAT < t - .3; b++) { if ((b - 3) % 2 === 0) at(.05 + b * BEAT, () => strike(4)); else { const who = side++ % 2 ? 5 : 3; at(.05 + b * BEAT, () => strike(who)); } }
  at(t + .6, stopBand);
}
bandButton.addEventListener('click', () => song.length ? stopBand() : playBand());
new IntersectionObserver(([e]) => { if (!e.isIntersecting) stopBand(); }).observe($('#music'));

createWall($('#bays'), { still });

// moving previews play only while they are on screen
if (!still) {
  const watch = new IntersectionObserver(list => list.forEach(({ target, isIntersecting }) => isIntersecting ? target.play().catch(() => {}) : target.pause()), { threshold: .4 });
  $$('video').forEach(q => watch.observe(q));
}

// ---------- certificates: open one up close, step through all of them ----------
const paper = $('#paper'), papers = $$('.papers [data-cert]'); let shown = 0;
const key = a => a.href.split('/').pop().replace('.pdf', '');
const which = $('#which'), countOf = $('#cert-count'); let front = 0, picked = false;
function hold(i, mine = true) {           // the certificate that flies to the front
  if (mine) picked = true; front = (i + papers.length) % papers.length; const a = papers[front]; papers.forEach((q, k) => k === front ? q.setAttribute('aria-current', 'true') : q.removeAttribute('aria-current'));
  which.firstElementChild.textContent = a.querySelector('b').textContent; which.children[1].textContent = a.dataset.why; which.lastElementChild.textContent = a.querySelector('.from').textContent; countOf.textContent = `${front + 1} of ${papers.length}`; view?.focus(front); if (stills) { const big = $('#cert-front'), file = `img/cert-${key(a)}.webp`; if (big.getAttribute('src') !== file) { big.src = file; if (mine && !still) big.animate([{ transform: 'rotateY(50deg) scale(.9)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' }); } }
}
function showPaper(i) {
  shown = (i + papers.length) % papers.length; const a = papers[shown], img = paper.querySelector('img'), name = a.querySelector('b').textContent;
  img.src = `img/cert-${key(a)}.webp`; img.alt = `${name} certificate for David Juni`; $('#paper-name').textContent = name; $('#paper-from').textContent = a.querySelector('.from').textContent;
  $('#paper-pdf').href = a.href; const v = a.dataset.verify; $('#paper-check').hidden = !v; if (v) $('#paper-check').href = v; else $('#paper-check').removeAttribute('href');
  if (!paper.open) paper.showModal(); hold(shown);
}
document.addEventListener('click', e => { const a = e.target.closest('[data-cert]'); if (a && !e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); const i = papers.findIndex(q => q.href === a.href); if (a.closest('.papers') && i !== front && (view || stills)) hold(i); else showPaper(i); } });
$('#cert-big').addEventListener('click', () => showPaper(front)); $('#cert-next').addEventListener('click', () => hold(front + 1)); $('#cert-back').addEventListener('click', () => hold(front - 1)); hold(0, false);
if (!still) { let there = false; new IntersectionObserver(([e]) => there = e.isIntersecting, { threshold: .5 }).observe(which); setInterval(() => { if (there && !picked && !paper.open && !document.hidden && !tour.on) hold(front + 1, false); }, 4600); }
$('#paper-next').addEventListener('click', () => showPaper(shown + 1)); $('#paper-back').addEventListener('click', () => showPaper(shown - 1)); $('#paper-close').addEventListener('click', () => paper.close());
paper.addEventListener('keydown', e => { if (e.key === 'ArrowRight') showPaper(shown + 1); if (e.key === 'ArrowLeft') showPaper(shown - 1); });
paper.addEventListener('click', e => { if (e.target === paper) paper.close(); });

// ---------- what hospitals ask for: the list in the page, the wristbands around the rocket and the big words are always at the same one ----------
const asks = $$('.asks li'), askBox = $('#ask'), askGo = $('#ask-go'); let askAt = 0, askShown = 0, askPicked = false; const askView = $('#ask-view'), PROOF = ['parade', 'calls', 'alarms', 'heart', 'skills', 'shield', 'team', 'award'];
function ask(i, mine = true) {
  if (mine) askPicked = true; askAt = (i + asks.length) % asks.length; const [b, t, a] = asks[askAt].children; askBox.firstElementChild.textContent = b.textContent; askBox.lastElementChild.textContent = t.textContent;
  if (askShown !== askAt) { askShown = askAt; const im = askView.firstElementChild; im.src = `img/proof-${PROOF[askAt]}.webp`; askView.setAttribute('href', a.getAttribute('href')); if (!still) im.animate([{ opacity: 0, transform: 'scale(1.25)' }, { opacity: 1, transform: 'none' }], { duration: 650, easing: 'cubic-bezier(.2,.8,.2,1)' }); }
  askGo.textContent = a.textContent; askGo.setAttribute('href', a.getAttribute('href')); $('#ask-count').textContent = `${askAt + 1} of ${asks.length}`; view?.ask(askAt);
}
$('#ask-next').addEventListener('click', () => ask(askAt + 1)); $('#ask-back').addEventListener('click', () => ask(askAt - 1));
document.addEventListener('click', e => { const a = e.target.closest('[data-ask]'); if (a) ask(+a.dataset.ask); }, true);
if (!still) { let there = false; new IntersectionObserver(([e]) => there = e.isIntersecting, { threshold: .5 }).observe(askBox); setInterval(() => { if (there && !askPicked && !document.hidden && !tour.on) ask(askAt + 1, false); }, 5200); }

// ---------- New York: march the real route, one number balloon at every stop ----------
const route = $('#route'), steps = $$('#route li'), wayDone = $('#route .done'), me = $('#route .me'), STOPS = [0, .42, .68, 1], TURN = [-35, -31, -39, -35]; let stepNow = 0, walking = 0, walked = 0;
function walkTo(k) { walked = k; const l = wayDone.getTotalLength(), p = wayDone.getPointAtLength(k * l); me.setAttribute('cx', p.x); me.setAttribute('cy', p.y); wayDone.style.strokeDashoffset = 1 - k; }
let lifted = null; function balloon(who, n) { if (n) { lifted = who; view?.strike('parade', n); } else if (lifted === who) { lifted = null; view?.strike('parade', 199); } }   // the number balloon belongs to the section on screen
function march(i) {
  stepNow = (i + steps.length) % steps.length; steps.forEach((li, k) => li.classList.toggle('on', k === stepNow)); $('#march').textContent = stepNow === steps.length - 1 ? 'March Again' : 'Keep Marching';
  balloon(route, 200 + stepNow); cancelAnimationFrame(walking); const from = walked, to = STOPS[stepNow], t0 = performance.now(); if (still) { walkTo(to); return; }
  const go = t => { const k = Math.min(1, (t - t0) / 1500); walkTo(from + (to - from) * k * k * (3 - 2 * k)); if (k < 1) walking = requestAnimationFrame(go); }; walking = requestAnimationFrame(go);
}
$('#march').addEventListener('click', () => { march(stepNow + 1); view?.face(TURN[stepNow]); [4, 3, 4, 5].forEach((p, k) => setTimeout(() => strike(p), k * 260)); if (stepNow === steps.length - 1) setTimeout(burst, 700); });
new IntersectionObserver(([e]) => { if (e.isIntersecting) march(stepNow); else balloon(route); }, { threshold: .4 }).observe(route); walkTo(0);
const years = $('#years'), yearly = [205, 206, 205]; let year = 0;
$$('#years button').forEach((b, i) => b.addEventListener('click', () => { year = i; $$('#years button').forEach((o, n) => o.setAttribute('aria-pressed', n === i)); $$('#said p').forEach((p, n) => p.classList.toggle('on', n === i)); balloon(years, yearly[i]); view?.strike('parade', 100); sound.play('yes'); }));
new IntersectionObserver(([e]) => balloon(years, e.isIntersecting ? yearly[year] : 0), { threshold: .4 }).observe(years);
const medals = $('#medals'); new IntersectionObserver(([e]) => balloon(medals, e.isIntersecting ? 204 : 0), { threshold: .4 }).observe(medals);

// ---------- Florida: three instruments, three times the highest rating ----------
$$('#judges button').forEach(b => { let n = 0; b.addEventListener('click', () => { const who = BAND.map((p, i) => i).filter(i => BAND[i].plays === b.dataset.plays && BAND[i].x > 0); $$('#judges button').forEach(q => q.classList.toggle('on', q === b)); (b.dataset.plays === 'snare' ? [0, 160, 320, 480] : [0, 300, 600]).forEach(t => setTimeout(() => strike(who[n++ % who.length], .3), t)); }); });

// ---------- sound: off until asked for ----------
const sound = createSound(), speaker = $('#sound');
// The button effect: whatever you can click goes down under the finger, stays down long enough to be seen, and springs back
{ const spring = b => { if (!still) b.animate([{ translate: '0 4px', filter: 'brightness(1.3)' }, { translate: '0 -4px', filter: 'brightness(1.14)', offset: .5 }, { translate: '0 0', filter: 'none' }], { duration: 300, easing: 'ease-out' }); };
  addEventListener('pointerdown', e => { const b = e.button === 0 && e.target.closest?.('a, button, .picks label'); if (!b || b.disabled) return;
    const from = performance.now(); b.classList.add('down'); sound.play('key');
    const up = e => { removeEventListener('pointerup', up); removeEventListener('pointercancel', up); setTimeout(() => { b.classList.remove('down'); if (e.type === 'pointerup') spring(b); }, Math.max(0, 130 - performance.now() + from)); };
    addEventListener('pointerup', up); addEventListener('pointercancel', up); }, { passive: true });
  addEventListener('click', e => { if (!e.detail && e.isTrusted) { const b = e.target.closest?.('a, button'); if (b) spring(b); } }); }
speaker.addEventListener('click', () => { const on = sound.toggle(); speaker.setAttribute('aria-pressed', on); speaker.title = on ? 'Turn sound off' : 'Turn sound on'; });
createGame($('#game'), { settle: () => { measure(); const at = landing($('#try-my-job')); if (Math.abs(at - scrollY) > 8) scrollTo({ top: at, behavior: still ? 'instant' : 'smooth' }); update(); }, call: i => view?.call(i), play: name => sound.play(name), resume: $('.hero .resumes .go') });
const cpr = createCpr($('#cpr'), { push: () => view?.push(), tone: k => view?.tone(k), play: name => sound.play(name || 'push') });
const contact = createContact({ sound, still, clean: nameOnly, view: () => view }); if (guest) contact.place(guest);
createFax({ still, sound, busy: () => tour.on || !!document.querySelector('dialog[open]'), who: () => nameOnly($('#sign-name').value) || guest, go: to => { if (location.hash === to) show(to); else location.hash = to; }, invite: (role, topics) => contact.about(role, topics) });
addEventListener('keydown', e => { if (page?.id === 'contact' && /^[0-9*#]$/.test(e.key) && !e.metaKey && !e.ctrlKey && !e.altKey && !e.target.closest('input, dialog') && view?.phone.shown) contact.key(e.key); });
desk = createDesk(deskBox, { still, call: i => view?.call(i) });
setInterval(() => { if (sound.on && view) sound.set({ inside: view.inside, world: view.world, height: view.height, power: view.power }); }, 200);
document.addEventListener('visibilitychange', () => { if (document.hidden) stopBand(); sound.pause(document.hidden); });

$('#sign').addEventListener('submit', e => { e.preventDefault(); const box = $('#sign-name'), name = nameOnly(box.value); box.value = name; greet(name); contact.place(name); view?.sign(name); sound.play('yes'); box.blur(); });
// ---------- the 60-second tour ----------
const every = (ms, go) => { go(); const t = setInterval(go, ms); return () => clearInterval(t); };
const jump = to => { leap = true; if (location.hash !== to) history.replaceState(null, '', to); show(to); leap = false; };
const tour = createTour($('#tour'), { still, go: jump, onEnd: () => { measure(); update(); }, steps: [
  { to: '#experience', time: 5.5, say: 'I run a hospital switchboard.', facts: [['50+ calls a day', 'for patients, families and staff'], ['CommonSpirit Health', 'Communication Operator'], ['August 2026', 'to present']] },
  { to: '#operator', time: 5, say: 'I respond when seconds count.', facts: [['Security and medical', 'alarms I monitor'], ['Emergency codes', 'alerting the correct team'], ['Every shift', 'calls, alarms and codes together']], act: () => { pickShift(2); } },
  { to: '#basic-life-support', time: 5, say: 'I’m certified in Basic Life Support.', facts: [['CPR and AED', 'American Heart Association'], ['Two evaluations', 'knowledge and hands-on skills'], ['June 2027', 'renewal date']], act: () => every(545, () => { view?.push(); view?.tone(1); }) },
  { to: '#education', time: 5, say: 'I study business administration at Harvard Extension School.', facts: [['Honor roll', 'Bachelor of Liberal Arts, 2030'], ['Harvard Law School Online', 'Zero-L, July 2025'], ['Summa Cum Laude', 'high school Honors Diploma']] },
  { to: '#certificates', time: 5, say: 'I hold 13 professional certificates.', facts: [['4 from Google', 'IT, cybersecurity and data'], ['2 from NASA', 'open science and Space Apps'], ['3 from Harvard', 'law, Title IX and well-being']], act: () => every(1500, () => hold(front + 1, false)) },
  { to: '#hands-on', time: 4.5, say: 'I learn new technology hands-on.', facts: [['IMTS 2026', 'Chicago technology show'], ['Virtual welding', 'Lincoln Electric trainer'], ['Racing simulator', 'HEIDENHAIN booth']], act: () => { pickSeen(0); } },
  { to: '#wall-life', time: 5.5, say: 'I built a Mars simulation for NASA’s Hackathon.', facts: [['Solo project', 'designed and built alone'], ['18 datasets', 'from five space agencies'], ['Galactic Problem Solver', 'NASA certificate, 2026']], act: burst },
  { to: '#developer-groups', time: 5, say: 'I founded a Google developer community at Harvard.', facts: [['15+ students', 'trained in 90-minute workshops'], ['90% of apps', 'built there are live online'], ['Case mentor', 'The Harvard Crimson, 2026']], act: () => { let i = 1; return every(2600, () => pickCrew(i++)); } },
  { to: '#new-york', time: 5, say: 'I performed in the Macy’s Thanksgiving Day Parade.', facts: [['1 of 10 bands', 'chosen from 175+ applicants'], ['3.5 million', 'spectators on the route'], ['50 million', 'viewers on national TV']], act: () => { burst(); if (sound.on) playBand(); } },
  { to: '#bands-of-america', time: 5, say: 'My band won its class at Bands of America.', facts: [['1st in Class AA', 'Dayton Regional, 2015'], ['3 national semifinals', 'in a row, 2016 to 2018'], ['2nd in Kentucky', '4 years in a row']] },
  { to: '#florida', time: 4.5, say: 'And in the Walt Disney World Parade.', facts: [['Florida, 2016', 'selected by audition'], ['Three instruments', 'saxophone, clarinet and drums'], ['Distinguished', 'Kentucky’s highest rating']], act: () => { burst(); return stopBand; } },
  { to: '#reasons', time: 5, say: 'I meet 8 qualifications hospitals ask for.', facts: [['Call routing', 'and alarm monitoring'], ['Emergency response', 'and privacy'], ['Communication', 'and teamwork']], act: () => every(1200, () => ask(askAt + 1, false)) },
  { to: '#contact', time: 1.2, say: '' },
] });
$('#watch').addEventListener('click', () => tour.start());

// ---------- start ----------
function first() { try { const seen = sessionStorage.getItem('launched'); sessionStorage.setItem('launched', '1'); return !seen; } catch { return true; } }   // the long opening plays once, a reload gets the short one
show(location.hash || '#home', true);
document.fonts?.ready.then(() => { measure(); update(); });
// Without 3D graphics, or with far too little of it, still pictures take its place. ?3d in the address asks for 3D all the same.
const tags = Object.fromEntries($$('#tags a').map(a => [a.dataset.bay, a])), rooms = Object.fromEntries($$('#rooms a').map(a => [a.dataset.bay, a])), asked3d = new URLSearchParams(location.search).has('3d');
function pictures(why) {
  if (stills) return; console.info('Showing pictures instead of 3D:', why); const old = view; view = null; old?.stop();
  stills = createStills($('#sky'), tags, rooms); document.documentElement.classList.remove('ready', 'opening'); document.documentElement.classList.add('flat'); document.body.classList.remove('diving'); document.body.style.cursor = '';
  speaker.hidden = true; if (sound.on) sound.toggle(); sky = false; document.body.removeAttribute('style');
  const q = new URLSearchParams(location.search); q.set('3d', '1'); $('#turn-3d').addEventListener('click', e => { e.currentTarget.href = '?' + q + location.hash; }); measure(); update(); ahead(); hold(front, false);
}
try {
  view = createScene($('#sky'), { asked: asked3d, onSlow: () => pictures('this computer draws it too slowly'), still, guest, onSky, pin: $('#pin'), hint, flash: $('#flash'), tags, rooms, pitch: $('.hero .pitch'), onProgress: p => $('#load').style.setProperty('--done', p) });
  view.strike('river', 2, true); view.strike('orion', 0, true); view.asks(asks.map(li => li.firstElementChild.textContent)); view.ask(askAt); update(); await document.fonts?.load('600 40px "Host Grotesk"').catch(() => {}); await view.load();
  document.documentElement.classList.add('ready'); update(); ahead(); view?.start({ intro: page.id === 'home' && scrollY < 40, full: first() });
  const hear = (type, go, how) => addEventListener(type, e => { if (view) go(e); }, how);
  const SPOT = { pho: '#pho-saigon', wok: '#golden-wok', mars: '#wall-life', gpu: '#gpu-cloud', google: '#google-developer-groups', phone: '#experience' };
  const click = { control: i => { pickSkill(i < 6 ? i : skills.findIndex(li => li.classList.contains('on')) + 1); sound.play('yes'); }, parade: i => strike(i, .55), river: i => { pickSchool(schools.findIndex(li => +li.dataset.book === i)); sound.play('yes'); }, orion: () => { openAlbum(); sound.play('yes'); }, front: i => { view.strike('front', i); sound.play('yes'); } }, big = e => wowAt?.dataset.wow && view.inside > .9 && (upright.matches ? e.clientY < innerHeight * .45 : e.clientX > innerWidth * .46);
  // The first screen: while nobody points at a window, one after another lights up, the hospital phone first
  let aimed = null, turn = 0; const order = Object.keys(rooms), lit = bay => { for (const n in rooms) rooms[n].classList.toggle('hot', n === bay); };
  if (!still) setInterval(() => { if (!view || aimed || document.hidden || page.id !== 'home' || scrollY > innerHeight * .3) return; const bay = order[turn++ % order.length]; view.hover(bay); lit(bay); }, 2400);
  const free = e => !e.target.closest('a, button, .text, header, dialog');
  const over = e => { if (!free(e)) return {}; if (page.id === 'contact') { const dial = view.phoneAt(e.clientX, e.clientY); return dial && dial !== 'phone' ? { dial } : {}; } const band = view.askAt(e.clientX, e.clientY); if (band >= 0) return { band }; const cert = view.certAt(e.clientX, e.clientY); if (view.heartAt(e.clientX, e.clientY)) return { heart: true }; const thing = view.thingAt(e.clientX, e.clientY); if (thing >= 0) return { thing }; const room = desk.on ? view.roomAt(e.clientX, e.clientY) : -1; return cert >= 0 ? { cert } : room >= 0 ? { room } : { bay: view.bayAt(e.clientX, e.clientY) }; };
  hear('pointermove', e => {
    if (e.pointerType !== 'mouse') return; if (view.dragging) { document.body.style.cursor = 'grabbing'; return; }
    const o = over(e), tag = e.target.closest('#tags a'); document.body.style.cursor = o.dial || o.bay || o.band >= 0 || o.cert >= 0 || o.room >= 0 || o.thing >= 0 || o.heart ? 'pointer' : ''; view.phone.hover(o.dial || null); aimed = o.bay || tag?.dataset.bay || e.target.closest('#rooms a')?.dataset.bay || null; view.hover(aimed); lit(aimed); view.point(o.thing ?? -1); $$('#tags a').forEach(a => a.classList.toggle('hot', a.dataset.bay === o.bay));
  }, { passive: true });
  hear('click', e => { if (view.dragged) return; const o = over(e); if (o.dial) { if (o.dial === 'handset') contact.call(); else contact.key(o.dial); return; } if (o.heart) return; if (getSelection().toString()) return; if (o.band >= 0) { ask(o.band); sound.play('yes'); return; } if (o.cert >= 0) { if (o.cert === front) showPaper(o.cert); else { hold(o.cert); sound.play('yes'); } } else if (o.thing >= 0) click[view.world]?.(o.thing); else if (o.room >= 0) { desk.pick(o.room); sound.play('yes'); } else if (o.bay) into(o.bay); else if (free(e) && big(e)) burst(); });
  hear('pointerdown', e => { if (e.button === 0 && e.pointerType === 'mouse' && over(e).heart) cpr.hit(); }); hear('click', e => { if (e.pointerType !== 'mouse' && !view.dragged && over(e).heart) cpr.hit(); });
  // a click on a glass world flies into it, and the page jumps to its section behind the picture
  const into = bay => { const go = () => { document.body.classList.remove('diving'); leap = true; history.pushState(null, '', SPOT[bay]); show(SPOT[bay]); leap = false; }; if (view.dive(bay, go)) { document.body.classList.add('diving'); view.hover(null); sound.play?.('yes'); } else location.hash = SPOT[bay]; };
  $('#rooms').addEventListener('click', () => sound.play?.('yes'));
  $('#tags').addEventListener('click', e => { if (!view) return; const a = e.target.closest('a'); if (!a || e.metaKey || e.ctrlKey) return; e.preventDefault(); into(a.dataset.bay); });
} catch (err) {
  pictures(err.message);
}
