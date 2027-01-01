// Contact: the phone's nine answers, the interview letter that writes itself, and calling.
const TEL = 'tel:+15074978076', MAIL = 'David.Juni.Works@outlook.com';

export function createContact({ sound, still, clean, view }) {
  const $ = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)];
  const buttons = all('#keys button'), answer = $('#answer'), rest = answer.innerHTML; let back = 0, open = null;

  // a key: 1 to 9 give an answer, 0 calls
  function key(k) {
    const phone = view()?.phone, b = buttons.find(q => q.dataset.key === k); phone?.press(k); sound.key(k); clearTimeout(back);
    if (k === '0') { call(); return; }
    if (!b) { phone?.write(k, 'Press 1 to 9, or 0 to call'); return; }
    open = k; const text = document.getElementById('say-' + k); buttons.forEach(q => q.setAttribute('aria-pressed', q === b)); answer.replaceChildren(text.content.cloneNode(true)); if (!still) answer.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.7,.2,1)' });
    phone?.write(b.dataset.short || b.lastChild.textContent.trim(), b.dataset.line);
  }
  buttons.forEach(b => b.addEventListener('click', () => key(b.dataset.key)));
  // the handset goes up, then your own phone app opens
  function call(go = true) { const phone = view()?.phone; phone?.lift(true); phone?.write('Calling David', '(507) 497-8076'); if (go) setTimeout(() => location.href = TEL, still ? 0 : 450); clearTimeout(back); back = setTimeout(() => { phone?.lift(false); phone?.write('Press a key', 'or lift the handset'); }, 5200); }
  all('#contact a[href^="tel:"]').forEach(a => a.addEventListener('click', () => call(false)));

  // ---------- the letter ----------
  const form = $('#invite-form'), days = $('#days'), send = $('#send'), copy = $('#copy'), letter = $('#letter'), named = (d, o) => d.toLocaleDateString('en-US', { timeZone: 'UTC', ...o });
  { const [m, d, y] = new Date().toLocaleDateString('en-US', { timeZone: 'America/New_York' }).split('/').map(Number), day = new Date(Date.UTC(y, m - 1, d)); let made = 0;      // the next five working days, New Year's Day left out
    while (made < 5) { day.setUTCDate(day.getUTCDate() + 1); if (day.getUTCDay() % 6 === 0 || (day.getUTCMonth() === 0 && day.getUTCDate() === 1)) continue;
      const l = document.createElement('label'), i = document.createElement('input'), s = document.createElement('span'), w = document.createElement('small'), n = document.createElement('b'), o = document.createElement('small'); i.type = 'radio'; i.name = 'day'; i.value = named(day, { weekday: 'long', month: 'long', day: 'numeric' }); i.checked = !made++; i.setAttribute('aria-label', i.value);
      w.textContent = named(day, { weekday: 'short' }); n.textContent = day.getUTCDate(); o.textContent = named(day, { month: 'short' }); s.append(w, n, o); l.append(i, s); days.append(l); } }
  const words = () => { const f = new FormData(form), v = n => clean(String(f.get(n) || '')); return { how: v('how'), day: String(f.get('day')), time: v('time'), who: v('who'), place: v('place'), role: v('role') }; };
  let topics = '';                          // what the fax found that is worth talking about
  function compose() {
    const { how, day, time, who, place, role } = words(), article = how === 'in-person' ? 'an' : 'a';
    return { subject: `Interview invitation for David Juni${place ? ` from ${place}` : ''}`, who, place, role,
      body: ['Hi David,', who || place ? `${who ? `I’m ${who}${place ? ` from ${place}` : ''}` : `I’m writing from ${place}`}.` : '', `I’d like to invite you to ${article} ${how} interview${role ? ` for the ${role} role` : ''} on ${day}, in the ${time} (Eastern Time).`, topics && `I’d also like to talk about ${topics}.`, 'Please reply to confirm, or suggest a time that suits you.', who].filter(Boolean) };
  }
  function write() {
    const { subject, body, who, place } = compose(); $('#letter-subject').textContent = subject; $('#letter-body').replaceChildren(...body.map((s, i) => { const p = document.createElement('p'); p.textContent = s; if (who && i === body.length - 1) p.className = 'signed'; return p; }));
    if (!who && !place) { const p = document.createElement('p'); p.className = 'blank'; p.textContent = 'Your name and hospital go here.'; $('#letter-body').children[0].after(p); }
    send.href = `mailto:${MAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body.join('\r\n\r\n'))}`;
  }
  form.addEventListener('input', write); form.addEventListener('submit', e => { e.preventDefault(); send.click(); }); write();
  // the letter takes off, and a clean one slides in
  send.addEventListener('click', () => { sound.play('yes'); if (!still) letter.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(-4%, 6%) rotate(-3deg) scale(.96)', opacity: 1, offset: .22, easing: 'cubic-bezier(.5,0,.9,.5)' }, { transform: 'translate(30%, -150%) rotate(16deg) scale(.42)', opacity: 0, offset: .62 }, { transform: 'translateY(30%)', opacity: 0, offset: .63 }, { transform: 'none', opacity: 1 }], { duration: 2100 }); });
  copy.addEventListener('click', async () => { const { subject, body } = compose(), text = `To: ${MAIL}\nSubject: ${subject}\n\n${body.join('\n\n')}`; try { await navigator.clipboard.writeText(text); copy.textContent = 'Letter copied'; } catch { getSelection().selectAllChildren(letter); copy.textContent = 'Letter selected'; } setTimeout(() => copy.textContent = 'Copy letter', 2500); });

  // paper and card lean toward the pointer
  if (!still && matchMedia('(hover: hover)').matches) for (const q of all('.lean')) { q.addEventListener('pointermove', e => { const r = q.getBoundingClientRect(); q.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 16 + 'deg'); q.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * 12 + 'deg'); }); q.addEventListener('pointerleave', () => { q.style.setProperty('--ry', '0deg'); q.style.setProperty('--rx', '0deg'); }); }
  return { key, call, place(name) { form.elements.place.value = name; write(); }, about(role, list) { form.elements.role.value = role.slice(0, 40).trim(); topics = list; write(); }, get open() { return open; } };
}
