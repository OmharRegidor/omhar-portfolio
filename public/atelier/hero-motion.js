/* Homepage motion hero (styles in hero-motion.css). Brings the headline in once the splash has gone, rolls the
   grey word every 2.2 seconds, drifts the copy up and to the left as the page scrolls, and moves the photo a
   little with the mouse. Under reduced motion the first word stays and nothing drifts. */
(() => {
  const hero = document.querySelector('header.hero');
  const copy = hero && hero.querySelector('.hero-copy');
  const media = hero && hero.querySelector('.hero-media');
  const words = hero ? [...hero.querySelectorAll('.hx-roll b')] : [];
  if (!copy || !media || !words.length) return;
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const HOLD = 2200;

  // The headline comes in when the splash closes (or at once when there is none).
  const go = () => root.classList.add('hx-go');
  const waiting = () => root.dataset.splash === 'open';
  if (!waiting() || reduce.matches) go();
  else {
    const watch = new MutationObserver(() => { if (!waiting()) { go(); watch.disconnect(); } });
    watch.observe(root, { attributes: true, attributeFilter: ['data-splash'] });
    setTimeout(go, 9000);
  }

  // The rolling word. Only the shown word is read out; the others are hidden from screen readers.
  let wi = 0, rollT = 0;
  const roll = () => {
    const prev = words[wi];
    prev.classList.remove('on'); prev.classList.add('off'); prev.setAttribute('aria-hidden', 'true');
    setTimeout(() => prev.classList.remove('off'), 900);
    wi = (wi + 1) % words.length;
    words[wi].classList.add('on'); words[wi].removeAttribute('aria-hidden');
  };
  const play = () => { clearInterval(rollT); if (!reduce.matches && !document.hidden) rollT = setInterval(roll, HOLD); };
  play();
  document.addEventListener('visibilitychange', play);
  reduce.addEventListener('change', play);

  // Drift on scroll, and a small pull towards the mouse.
  let px = 0, py = 0, raf = 0;
  const draw = () => {
    raf = 0;
    if (reduce.matches) { copy.style.transform = copy.style.opacity = media.style.transform = ''; return; }
    const h = hero.offsetHeight;
    if (scrollY > h * 1.2) return;
    const t = Math.min(1, Math.max(0, scrollY / h));
    copy.style.transform = `translate(${(-8 * t).toFixed(2)}vw, ${(-14 * t).toFixed(2)}vh) rotate(${(-3 * t).toFixed(2)}deg)`;
    copy.style.opacity = String(Math.max(0, 1 - t * 1.4));
    media.style.transform = `translate(${(px * 14).toFixed(1)}px, ${(py * 10 + scrollY * 0.25).toFixed(1)}px) scale(${(1.04 + t * 0.12).toFixed(3)})`;
  };
  const ask = () => { if (!raf) raf = requestAnimationFrame(draw); };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    px = e.clientX / innerWidth - 0.5; py = e.clientY / innerHeight - 0.5; ask();
  }, { passive: true });
  draw();
})();
