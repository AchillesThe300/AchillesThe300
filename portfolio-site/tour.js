// The 60-second tour: the page flies through the best parts by itself, with one big line and three facts for each. Any scroll, Escape or Close gives the page back.
export function createTour(box, { go, still, steps, onEnd = () => {} }) {
  const say = box.querySelector('.say'), facts = box.querySelector('.facts'), bars = box.querySelector('.bars'), hold = box.querySelector('.hold'), root = document.body; let at = -1, left = 0, last = 0, timer = 0, paused = false, undo = null, watching = false;
  bars.replaceChildren(...steps.map(() => { const b = document.createElement('i'); b.append(document.createElement('u')); return b; }));
  const fill = () => [...bars.children].forEach((b, i) => { b.firstChild.style.transform = `scaleX(${i < at ? 1 : i > at ? 0 : 1 - left / steps[at].time})`; });
  function open(i) {
    undo?.(); undo = null; if (i >= steps.length) { stop(true); return; }
    at = i; left = steps[i].time; const q = steps[i]; go(q.to); say.classList.remove('in'); void say.offsetWidth; say.textContent = q.say; say.classList.add('in'); facts.replaceChildren(...(q.facts || []).map(([a, b]) => { const d = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = a; dd.textContent = b; d.append(dt, dd); return d; })); setTimeout(() => { if (at === i && watching) undo = q.act?.() || null; }, q.wait ?? 900); fill();
  }
  function beat() { const now = performance.now(), d = Math.min(400, now - last) / 1000; last = now; if (paused || document.hidden) return; left -= d; if (left <= 0) open(at + 1); else fill(); }
  function pause(on) { paused = on; hold.textContent = on ? 'Continue' : 'Pause'; }
  function start() { if (watching) return; watching = true; root.classList.add('touring'); box.hidden = false; pause(false); last = performance.now(); open(0); timer = setInterval(beat, 100); hold.focus({ preventScroll: true }); }
  function stop(done) { if (!watching) return; watching = false; clearInterval(timer); undo?.(); undo = null; root.classList.remove('touring'); box.hidden = true; at = -1; onEnd(done); }
  hold.addEventListener('click', () => pause(!paused)); box.querySelector('.next').addEventListener('click', () => { pause(false); open(at + 1); }); box.querySelector('.shut').addEventListener('click', () => stop(false));
  for (const e of ['wheel', 'touchmove']) addEventListener(e, () => stop(false), { passive: true }); addEventListener('keydown', e => { if (e.key === 'Escape') stop(false); else if (watching && ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End'].includes(e.key)) stop(false); });
  document.addEventListener('click', e => { if (watching && e.target.closest('header a')) stop(false); }, true);
  return { start, stop, get on() { return watching; } };
}
