// Makes a link and three short messages for one employer. Nothing you type leaves this page.
const $ = s => document.querySelector(s), form = $('form'), site = new URL('./', location.href).href;
const clean = v => v.normalize('NFC').replace(/[^\p{L}\p{N} &'’.,-]/gu, '').replace(/\s+/g, ' ').trim();
function write() {
  const who = clean(form.who.value).slice(0, 40), person = clean(form.person.value), job = clean(form.job.value) || 'Communication Operator'; $('#out').hidden = !who; if (!who) return;
  const link = `${site}?for=${encodeURIComponent(who).replaceAll('%20', '+').replaceAll("'", '%27')}`, hello = person ? `Hello ${person},` : 'Hello,';
  $('#link').textContent = $('#open').href = link;
  $('#email').textContent = `${hello}

I applied for the ${job} job at ${who}, and I made this page for you:
${link}

I run the switchboard at CommonSpirit Health. I answer 50+ calls a day, watch the security and medical alarms, and alert the code team in an emergency. On the page you can try my job yourself. It takes one minute.

My resume is attached. Could we talk for ten minutes this week?

Thank you,
David Juni`;
  const long = `Hi${person ? ' ' + person : ''}, I’m a hospital switchboard operator and I applied to ${who}. I made you a page where you can try my job: ${link}`; $('#note').textContent = long.length <= 200 ? long : `Hi, I’m a hospital operator. I made this for ${who}: ${link}`;
  $('#call').textContent = `Good morning, this is David Juni. I applied for the ${job} job at ${who}. I run the switchboard at CommonSpirit Health, with 50+ calls a day. I also sent you a page I made for ${who}. Is there a good time this week to talk with the hiring manager?`;
  $('#mail').href = `mailto:?subject=${encodeURIComponent(`${job} at ${who}: try my job in one minute`)}&body=${encodeURIComponent($('#email').textContent)}`;
}
form.addEventListener('input', write); form.addEventListener('submit', e => e.preventDefault());
for (const b of document.querySelectorAll('[data-copy]')) { const words = b.textContent; b.addEventListener('click', async () => { try { await navigator.clipboard.writeText($('#' + b.dataset.copy).textContent); b.textContent = 'Copied'; } catch { getSelection().selectAllChildren($('#' + b.dataset.copy)); b.textContent = 'Press copy now'; } setTimeout(() => b.textContent = words, 1600); }); }
write();
