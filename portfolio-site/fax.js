// Home: the fax machine. It reads a job posting (match.js), prints the short answer on its own paper, and lays the whole fax on the table.
// Nothing leaves the browser. Words from a posting are only ever put on the page as text.
import { read, EXAMPLES } from './match.js';

const el = (tag, name, ...kids) => { const e = document.createElement(tag); if (name) e.className = name; e.append(...kids.filter(k => k !== '' && k != null)); return e; };
const WORDS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'], count = n => WORDS[n] || String(n), big = s => s[0].toUpperCase() + s.slice(1), small = s => /^(CPR|IT |Microsoft)/.test(s) ? s : s[0].toLowerCase() + s.slice(1);
const listed = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const GROUPS = [['yes', 'I have this'], ['part', 'In progress, or partly'], ['talk', 'Let’s talk about this']];

export function createFax({ still, sound, busy, who, go, invite }) {
  const $ = s => document.querySelector(s), form = $('#fax-form'), box = $('#posting'), machine = $('#machine'), slot = $('#slot'), sheet = $('#strip'), shows = $('#fax-says'), paper = $('#whole-fax'), full = $('#fax-full'), again = $('#fax-again'), picks = [...form.elements.example];
  let last = null, running = 0;

  const example = () => picks.find(p => p.checked);
  const fill = name => { box.value = EXAMPLES[name]; box.scrollTop = 0; };
  fill(example().value); picks.forEach(p => p.addEventListener('change', () => { fill(p.value); sound.play('key'); }));
  box.addEventListener('focus', () => { if (example()) box.select(); });                       // the example is marked, so a paste takes its place
  box.addEventListener('input', () => { const p = example(); if (p && box.value !== EXAMPLES[p.value]) p.checked = false; });
  form.addEventListener('submit', e => { e.preventDefault(); send(); }); $('#start').addEventListener('click', () => send());
  for (const b of [slot, again]) b.addEventListener('click', () => { if (last?.found.length && !running) lay(); });

  function note(...lines) { sheet.replaceChildren(el('b', '', lines[0]), ...lines.slice(1).map(s => el('p', '', s))); }
  function send() {
    if (running) return; const r = read(box.value), to = who(); last = r; again.hidden = true;
    if (!r.found.length) { shows.textContent = r.words ? 'Can’t read it' : 'No page'; note(r.words ? 'I found no requirements in that text.' : 'The page is empty.', 'Paste the part of the posting that lists the duties and the requirements.'); feed(3, () => {}); return; }
    const lines = el('ul', ''); for (const f of r.found) lines.append(el('li', f.kind, f.title));
    sheet.replaceChildren(el('p', 'head', el('span', '', 'From David Juni'), el('span', '', 'To ' + (to || 'you'))), el('b', '', r.role || 'Your job posting'), lines, el('p', 'sum', `${r.yes} of ${r.found.length} today`)); write(r, to);
    sheet.style.fontSize = ''; const room = slot.clientHeight / sheet.offsetHeight; if (room < 1.06) sheet.style.fontSize = Math.max(.6, room * .95) + 'em';      // the whole list stays in view
    shows.textContent = 'Reading';
    if (matchMedia('(max-width: 819px), (max-aspect-ratio: 19/20)').matches) scrollTo({ top: scrollY + machine.getBoundingClientRect().bottom - innerHeight + 18, behavior: still ? 'instant' : 'smooth' });
    feed(r.found.length + 4, () => { shows.textContent = `${r.yes} of ${r.found.length}`; again.hidden = false; const q = machine.getBoundingClientRect(); if (q.bottom > 120 && q.top < innerHeight * .9 && !busy()) lay(); });
  }
  // the paper comes up line by line
  function feed(lines, done) {
    if (still) { done(); return; }
    const time = lines * 170; running = 1; machine.classList.add('on'); sound.play('fax');
    sheet.animate([{ transform: 'translateY(101%)' }, { transform: 'none' }], { duration: time, delay: 500, easing: `steps(${lines * 2}, end)`, fill: 'backwards' });
    setTimeout(() => { machine.classList.remove('on'); sound.play('yes'); setTimeout(() => { running = 0; done(); }, 650); }, time + 500);
  }

  // the whole fax, to read, print, copy or answer
  function write(r, to) {
    const rest = [r.part && `${big(count(r.part))} ${r.part === 1 ? 'is' : 'are'} in progress or partly there.`, r.talk && `${big(count(r.talk))} we should talk about.`].filter(Boolean).join(' ');
    const day = new Date().toLocaleDateString('en-US', { timeZone: 'America/New_York', month: 'long', day: 'numeric', year: 'numeric' }), head = el('dl', '');
    for (const [k, v] of [['From', 'David Juni, Communication Operator'], ['To', to || 'The hiring team'], ['About', r.role || 'Your job posting'], ['Date', day], ['Call', '(507) 497-8076']]) head.append(el('div', '', el('dt', '', k), el('dd', '', v)));
    const title = el('h2', '', r.yes === r.found.length ? `I found ${r.yes} things in your posting. I bring every one.` : r.yes ? `I found ${r.found.length} things in your posting. I bring ${r.yes} today.` : `I found ${r.found.length} ${r.found.length === 1 ? 'thing' : 'things'} in your posting. Let’s talk.`); title.id = 'fax-title';
    const meter = el('p', 'meter', ...r.found.map(f => el('i', f.kind))); meter.setAttribute('aria-hidden', 'true'); full.replaceChildren(head, title, meter); if (rest) full.append(el('p', 'rest', rest));
    for (const [kind, name] of GROUPS) {
      const these = r.found.filter(f => f.kind === kind); if (!these.length) continue; const list = el('ul', kind);
      for (const f of these) { const a = f.link ? el('a', '', f.label) : ''; if (a) a.setAttribute('href', f.link); list.append(el('li', '', el('div', 'asked', el('b', '', f.title), el('q', '', f.said)), el('p', '', f.answer, a && ' ', a))); }
      full.append(el('h3', '', name), list);
    }
    full.append(el('p', 'end', 'davidjuniportfolio.org reads a posting by its key words, in your own browser. It can miss things, so please ask me.'));
  }
  function lay() { full.scrollTop = 0; if (!paper.open) paper.showModal(); full.focus({ preventScroll: true }); if (!still) paper.animate([{ transform: 'translate(16vw, 30vh) scale(.34) rotate(5deg)', opacity: 0 }, { opacity: 1, offset: .3 }, { transform: 'none', opacity: 1 }], { duration: 620, easing: 'cubic-bezier(.2,.8,.2,1)' }); }
  const text = () => [`David Juni and your posting${last.role ? `: ${last.role}` : ''}`, '(507) 497-8076, David.Juni.Works@outlook.com, https://davidjuniportfolio.org', ...GROUPS.flatMap(([kind, name]) => { const q = last.found.filter(f => f.kind === kind); return q.length ? ['', name, ...q.map(f => `- ${f.title}: ${f.answer}`)] : []; })].join('\n');
  paper.addEventListener('click', e => { if (e.target === paper) { paper.close(); return; } const a = e.target.closest('a[href^="#"]'); if (a) { e.preventDefault(); paper.close(); go(a.getAttribute('href')); } });
  $('#fax-close').addEventListener('click', () => paper.close()); $('#fax-print').addEventListener('click', () => print());
  $('#fax-copy').addEventListener('click', async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(text()); b.textContent = 'Copied'; } catch { getSelection().selectAllChildren(full); b.textContent = 'Selected'; } setTimeout(() => b.textContent = 'Copy', 2400); });
  $('#fax-invite').addEventListener('click', () => { paper.close(); invite(last.role, listed(last.found.filter(f => f.kind !== 'yes').slice(0, 5).map(f => small(f.title)))); go('#invite'); });
  return { send, get open() { return paper.open; } };
}
