// "Try my job": five calls come in, and the visitor sends each one to the right department.
// The calls are made up. Each department is one of the lights that leave the phone in the call room (`to` in worlds.js).
const PLACES = [['Emergency', 4], ['Pharmacy', 1], ['Radiology', 0], ['Security', 6], ['Patient information', 8], ['Code team', 2]];
const CALLS = [
  ['My father just arrived by ambulance. Where can I find him?', 0], ['I’m two minutes away with my son. I think he broke his arm.', 0],
  ['I’m a nurse on 3 West. When will my patient’s medicine be ready?', 1], ['Can I pick up my prescription tonight?', 1],
  ['I need to move my X-ray appointment to Friday.', 2], ['Is my MRI scan at nine or at ten tomorrow?', 2],
  ['Someone is shouting in the lobby and won’t leave.', 3], ['I think my car was broken into in the parking garage.', 3],
  ['My grandmother was admitted today. Which room is she in?', 4], ['When can I visit my sister on the second floor?', 4],
];
const URGENT = [['A patient on 3 West has stopped breathing!', 5], ['Room 214! My patient’s heart has stopped!', 5]];
const pick = list => list[Math.floor(Math.random() * list.length)];

// call(i) lights the line to place i in the 3D room, call(-1) puts all lines back. play(name) makes a sound if sound is on.
// The start of Experience: calls come in by themselves, a light runs to the right room, and a click on any room sends one there.
export const DESK = [['My X-ray is at nine. Where do I go?', 'Radiology'], ['I’m a nurse on 3 West. Is my patient’s medicine ready?', 'Pharmacy'], ['Room 214! My patient’s heart has stopped!', 'The code team is on the way'], ['My dad is in surgery. Who can tell me how he is?', 'Surgery'], ['I’m two minutes away with my son. He can’t breathe well.', 'Emergency'],
  ['My sister just had her baby! Which room is she in?', 'Maternity'], ['Someone is shouting in the lobby and won’t leave.', 'Security'], ['Are my patient’s blood results back?', 'Laboratory'], ['My grandmother was admitted today. Can I see her?', 'Patient information'], ['Can I say good night to my daughter?', 'Children’s floor']];
const TURNS = [1, 5, 8, 2, 7, 4, 6, 3];
export function createDesk(box, { call, still }) {
  const say = box.querySelector('.ringing'), to = box.querySelector('.sent'); let on = false, n = 0, wait = 0;
  function put(i, hold) { clearTimeout(wait); const [words, place] = DESK[i]; box.classList.remove('done'); void box.offsetWidth; say.textContent = `“${words}”`; to.textContent = place.includes(' is ') ? place : `Connected to ${place}`; box.classList.toggle('urgent', i === 2);
    wait = setTimeout(() => { call(i); box.classList.add('done'); if (!still || hold) wait = setTimeout(next, hold ? 6500 : 4300); }, still ? 0 : 1500); }
  function next() { if (on) put(TURNS[n++ % TURNS.length]); }
  return { pick: i => { if (on) put(i, true); }, get on() { return on; }, show(yes) { if (yes === on) return; on = yes; clearTimeout(wait); if (yes) next(); else call(-1); } };
}

export function createGame(box, { call, play, resume, settle }) {
  const $ = s => box.querySelector(s), title = $('h2'), say = $('.say'), note = $('.note'), board = $('.board'), acts = $('.acts'), begin = $('.acts button');
  const words = title.textContent; let round = [], at = 0, first = 0, clean = true, since = 0, wait = 0;
  const keys = PLACES.map(([name], i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = name; b.addEventListener('click', () => answer(i, b)); board.append(b); return b; });
  const again = document.createElement('button'); again.type = 'button'; again.className = 'plain'; again.textContent = 'Play again'; again.addEventListener('click', start);
  const paper = resume.cloneNode(true); paper.className = 'go';

  function start() {
    const kinds = [0, 1, 2, 3, 4].sort(() => Math.random() - .5).slice(0, 4);
    round = [...kinds.map(k => pick(CALLS.filter(c => c[1] === k))), pick(URGENT)]; at = first = 0; since = performance.now();
    title.textContent = words; box.classList.add('busy'); board.hidden = false; acts.hidden = true; next(); keys[0].focus({ preventScroll: true }); settle();
  }
  function next() {
    clean = true; wait = 0; call(-1); play('ring'); box.classList.toggle('urgent', at === round.length - 1);
    for (const b of keys) { b.disabled = false; b.className = ''; } say.textContent = `“${round[at][0]}”`; note.textContent = `Call ${at + 1} of ${round.length}`;
  }
  function answer(i, b) {
    if (wait) return;
    if (i !== round[at][1]) { clean = false; b.disabled = true; b.className = 'no'; note.textContent = `Not ${PLACES[i][0]}. Try another.`; play('no'); return; }
    if (clean) first++; b.className = 'yes'; note.textContent = `Connected to ${PLACES[i][0]}`; call(PLACES[i][1]); play('yes');
    wait = setTimeout(() => ++at < round.length ? next() : done(), 1500);
  }
  function done() {
    const s = Math.round((performance.now() - since) / 1000); wait = 0; call(-1); box.classList.remove('busy', 'urgent'); board.hidden = true;
    title.textContent = first === round.length ? 'Every call got through' : 'All five calls connected';
    say.textContent = `You took ${s} seconds and got ${first} of ${round.length} right on the first try. I do this more than 50 times a day.`; note.textContent = '';
    acts.replaceChildren(paper, again); acts.hidden = false; again.focus({ preventScroll: true }); settle();
  }
  begin.addEventListener('click', start);
}
