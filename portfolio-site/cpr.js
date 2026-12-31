// Keep the beat: push the heart (or the button) and see your pace. CPR needs 100 to 120 pushes a minute, 30 in a round.
export function createCpr(box, { push, tone, play }) {
  const $ = s => box.querySelector(s), big = $('.rate b'), say = $('.rate span'), needle = $('.pace i'), button = $('#push'), LOW = 60, HIGH = 160;
  let times = [], good = 0, rest = 0, done = false;
  const place = r => needle.style.left = Math.min(100, Math.max(0, (r - LOW) / (HIGH - LOW) * 100)) + '%';
  function calm() { times = []; good = 0; tone(0); box.dataset.pace = ''; if (!done) { big.textContent = 'Your turn'; say.textContent = 'Push to the beat.'; } }
  function hit() {
    const t = performance.now(); if (times.length && t - times[times.length - 1] < 130) return; if (done && !times.length) done = false;
    push(); play(); clearTimeout(rest); rest = setTimeout(calm, 2600); times.push(t); if (times.length > 7) times.shift(); if (done) return;
    if (times.length < 3) { big.textContent = 'Keep going'; say.textContent = 'Finding your pace.'; return; }
    const rate = Math.round(60000 * (times.length - 1) / (t - times[0])), right = rate >= 100 && rate <= 120; place(rate); tone(right ? 1 : -1); box.dataset.pace = right ? 'right' : 'off'; good = right ? good + 1 : good;
    big.textContent = rate + ' a minute'; say.textContent = right ? `Just right. ${good} of 30.` : rate < 100 ? 'Push faster.' : 'Slow down a little.';
    if (good >= 30) { done = true; big.textContent = '30 good pushes'; say.textContent = 'That is one full round of CPR.'; play('yes'); }
  }
  button.addEventListener('pointerdown', e => { if (e.button === 0) hit(); }); button.addEventListener('click', e => { if (e.detail === 0) hit(); });
  return { hit };
}
