/* Site menu, shared by every Atelier page, at every width. The header shows only the name and a Menu button; the
   page's own header links stay in the HTML (hidden) and the menu is built from them, so it always lists the same
   pages. Opening it, the black menu slides in from the top-left corner while the whole page slides out to the
   bottom-right along the same diagonal, tilting as it goes. The header stays, and the button's two lines turn into
   a cross. Esc, the button, or any link closes it. Under reduced motion the menu simply appears. */
(() => {
  const top = document.querySelector('.top');
  const links = top && top.querySelector('.nav, .top-links');
  if (!links) return;
  const book = top.querySelector('.book');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const T = 900, EASE = 'cubic-bezier(.77, 0, .18, 1)';

  const css = `
.top .nav, .top .top-links, .top .book{ display:none !important }
.mm-btn{ display:inline-flex; align-items:center; gap:12px; position:relative; height:44px; margin:0 -10px 0 auto; padding:0 10px 0 14px; border:0; background:transparent; color:#FFFFFF; font:500 13px/1 var(--sans, system-ui, sans-serif); letter-spacing:.16em; text-transform:uppercase; cursor:pointer }
.mm-btn .mm-l{ position:relative; display:block; width:22px; height:22px }
.mm-btn i{ position:absolute; left:0; width:22px; height:1.5px; border-radius:2px; background:currentColor; transition:top 320ms var(--ease, ease) 120ms, rotate 320ms var(--ease, ease) }
.mm-btn i:first-child{ top:7px } .mm-btn i:last-child{ top:15px }
.mm-open .mm-btn i{ top:11px; transition:top 280ms var(--ease, ease), rotate 360ms var(--ease, ease) 140ms }
.mm-open .mm-btn i:first-child{ rotate:45deg } .mm-open .mm-btn i:last-child{ rotate:-45deg }
.mm-btn:focus-visible{ outline:2px solid #FFFFFF; outline-offset:2px }
@media (max-width:860px){ .mm-btn .mm-t{ position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%) } }
html.mm-on{ background:#0D0D0D } html.mm-on body{ background:#0D0D0D } html.mm-open{ overflow:hidden }
.mm-on .top{ z-index:61 }
.mm-open .top{ background:transparent !important; box-shadow:none !important; -webkit-backdrop-filter:none !important; backdrop-filter:none !important }
.mm-on .mm-away{ transition:transform ${T}ms ${EASE}; will-change:transform }
.mm-open .mm-away{ transform:translate(100vw, 100vh) rotate(8deg) }
.mm-on .mm-hide{ opacity:0 !important; pointer-events:none !important; transition:opacity 200ms ease }
.mm-panel{ position:fixed; inset:0; z-index:60; display:grid; grid-template-rows:1fr auto; gap:32px; padding:clamp(96px, 14vh, 140px) clamp(24px, 7vw, 120px) calc(clamp(28px, 5vh, 48px) + env(safe-area-inset-bottom)); overflow-y:auto; background:#0D0D0D; color:#FFFFFF; font-family:var(--sans, system-ui, sans-serif); visibility:hidden; translate:-104vw -104vh; rotate:-8deg; transition:translate ${T}ms ${EASE}, rotate ${T}ms ${EASE}, visibility 0s linear ${T}ms }
.mm-open .mm-panel{ visibility:visible; translate:0 0; rotate:0deg; transition:translate ${T}ms ${EASE}, rotate ${T}ms ${EASE}, visibility 0s }
.mm-list{ list-style:none; margin:0; padding:0; align-self:center }
.mm-list li > a{ translate:-14vw -10vh; rotate:-6deg; opacity:0; transition:translate 200ms ease, rotate 200ms ease, opacity 150ms ease }
.mm-open .mm-list li > a{ translate:0 0; rotate:0deg; opacity:1; transition:translate ${T}ms ${EASE} calc(260ms + var(--i) * 70ms), rotate ${T}ms ${EASE} calc(260ms + var(--i) * 70ms), opacity 400ms ease calc(260ms + var(--i) * 70ms) }
.mm-list a{ display:flex; align-items:baseline; gap:clamp(14px, 2vw, 28px); padding:clamp(6px, .9vw, 12px) 0; color:#FFFFFF; text-decoration:none; font:300 clamp(40px, 7.2vw, 108px)/1 var(--display, system-ui, sans-serif); letter-spacing:-0.045em; transition:color 200ms ease }
.mm-list a:hover{ color:rgb(255 255 255 / .6) }
.mm-list a small{ min-width:26px; font:500 12px/1 var(--sans, system-ui, sans-serif); letter-spacing:.18em; color:rgb(255 255 255 / .45) }
.mm-list a[aria-current]{ font-family:var(--serif, "Instrument Serif", Georgia, serif); font-style:italic; font-weight:400 }
.mm-list a[aria-current] small{ color:#FFFFFF }
.mm-foot{ display:flex; flex-wrap:wrap; align-items:center; gap:14px 28px; opacity:0; translate:-30px -20px; transition:opacity 200ms ease, translate 200ms ease }
.mm-open .mm-foot{ opacity:1; translate:0 0; transition:opacity 500ms ease 700ms, translate 800ms ${EASE} 700ms }
.mm-book{ display:inline-flex; justify-content:center; align-items:center; gap:10px; min-height:52px; padding:0 26px; border-radius:999px; background:#FFFFFF; color:#111111; text-decoration:none; font-size:14px; font-weight:600; letter-spacing:.14em; text-transform:uppercase }
.mm-book .icon{ width:1.15em; height:1.15em; flex-shrink:0 }
.mm-ask{ display:inline-flex; justify-content:center; align-items:center; gap:10px; min-height:52px; padding:0 22px; border:1px solid rgb(255 255 255 / .3); border-radius:999px; background:transparent; color:#FFFFFF; font:inherit; font-size:15px; cursor:pointer }
.mm-ask i{ width:8px; height:8px; border-radius:50%; background:#FFFFFF }
.mm-mail{ padding:6px 0; color:rgb(255 255 255 / .7); font-size:14px; text-underline-offset:3px }
.mm-panel :focus-visible{ outline:2px solid #FFFFFF; outline-offset:3px }
@media (max-width:860px){ .mm-foot{ display:grid } .mm-mail{ justify-self:center } }
@media (prefers-reduced-motion: reduce){
  .mm-panel, .mm-open .mm-panel{ translate:none; rotate:none; opacity:0; transition:opacity 1ms, visibility 0s linear 1ms }
  .mm-open .mm-panel{ opacity:1; transition:opacity 1ms }
  .mm-open .mm-away{ transform:none }
  .mm-list li > a, .mm-foot, .mm-open .mm-list li > a, .mm-open .mm-foot{ translate:none; rotate:none; opacity:1; transition:none }
  .mm-btn i, .mm-open .mm-btn i{ transition:none }
}`;
  document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`);

  /* button, at the right of the header */
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'mm-btn';
  btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'mm-panel'); btn.setAttribute('aria-label', 'Open menu');
  btn.innerHTML = '<span class="mm-t" aria-hidden="true">Menu</span><span class="mm-l" aria-hidden="true"><i></i><i></i></span>';
  top.append(btn);

  /* panel, built from the header links */
  const panel = document.createElement('nav');
  panel.className = 'mm-panel'; panel.id = 'mm-panel'; panel.setAttribute('aria-label', 'Site menu');
  const list = document.createElement('ul'); list.className = 'mm-list';
  [...links.querySelectorAll('a')].forEach((a, i) => {
    const li = document.createElement('li'); li.style.setProperty('--i', i);
    const l = document.createElement('a');
    l.href = a.getAttribute('href');
    if (a.hasAttribute('aria-current')) l.setAttribute('aria-current', a.getAttribute('aria-current'));
    l.innerHTML = `<small aria-hidden="true">${String(i + 1).padStart(2, '0')}</small><span></span>`;
    l.querySelector('span').textContent = a.textContent.trim();
    li.append(l); list.append(li);
  });
  const foot = document.createElement('div'); foot.className = 'mm-foot';
  if (book) foot.insertAdjacentHTML('beforeend', `<a class="mm-book" href="${book.getAttribute('href')}" target="_blank" rel="noopener">Chat on WhatsApp <svg class="icon" aria-hidden="true" focusable="false"><use href="/atelier/icons.svg#i-arrow-right"/></svg></a>`);
  foot.insertAdjacentHTML('beforeend', '<button class="mm-ask" type="button" data-ask-open aria-haspopup="dialog"><i aria-hidden="true"></i>Ask Omhar AI</button><a class="mm-mail" href="mailto:omharregidor@gmail.com">omharregidor@gmail.com</a>');
  panel.append(list, foot);
  document.body.append(panel);

  /* open and close */
  const root = document.documentElement;
  let open = false, inerted = [], moved = [], hidden = [], doneT = 0;
  const skip = n => n === panel || n === top || n.contains(top) || n.matches('.skip, #splash') || ['SCRIPT', 'STYLE', 'LINK', 'TEMPLATE'].includes(n.tagName);

  // Everything on the page except the header and the menu slides away as one piece. Each block turns around the
  // middle of the screen, so they move together. Fixed bits (chat bubble, greeting) fade out instead.
  function setAside() {
    const cx = innerWidth / 2, cy = innerHeight / 2;
    [...document.body.children].forEach(n => {
      if (skip(n)) return;
      if (getComputedStyle(n).position === 'fixed') { n.classList.add('mm-hide'); hidden.push(n); return; }
      const r = n.getBoundingClientRect();
      n.style.transformOrigin = `${(cx - r.left).toFixed(1)}px ${(cy - r.top).toFixed(1)}px`;
      n.classList.add('mm-away'); moved.push(n);
    });
  }
  function putBack() {
    moved.forEach(n => { n.classList.remove('mm-away'); n.style.transformOrigin = ''; });
    hidden.forEach(n => n.classList.remove('mm-hide'));
    moved = []; hidden = [];
    root.classList.remove('mm-on');
  }

  function setOpen(on, { restoreFocus = true, then } = {}) {
    if (on === open) return;
    open = on;
    clearTimeout(doneT);
    btn.setAttribute('aria-expanded', String(on));
    btn.setAttribute('aria-label', on ? 'Close menu' : 'Open menu');
    if (on) {
      if (!root.classList.contains('mm-on')) { root.classList.add('mm-on'); setAside(); }
      void panel.offsetWidth;
      root.classList.add('mm-open');
      // Everything except the header and the menu is set aside, so Tab stays inside the menu.
      inerted = [...document.body.children].filter(n => !skip(n) && !n.inert);
      inerted.forEach(n => { n.inert = true; });
      setTimeout(() => { const first = list.querySelector('a'); if (first && open) first.focus({ preventScroll: true }); }, reduce.matches ? 0 : 500);
    } else {
      root.classList.remove('mm-open');
      inerted.forEach(n => { n.inert = false; }); inerted = [];
      if (restoreFocus) btn.focus({ preventScroll: true });
      doneT = setTimeout(() => { putBack(); if (then) then(); }, reduce.matches ? 0 : T);
    }
  }
  btn.addEventListener('click', () => setOpen(!open));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && open) setOpen(false); });
  panel.addEventListener('click', e => {
    const a = e.target.closest('a, button');
    if (!a) return;
    if (a.matches('.mm-ask')) { setOpen(false, { restoreFocus: false }); return; }
    if (a.target === '_blank' || a.protocol === 'mailto:') { setOpen(false, { restoreFocus: false }); return; }
    const url = new URL(a.href, location.href);
    const samePage = url.pathname === location.pathname && url.hash;
    if (!samePage) return; // another page: let the browser go there
    e.preventDefault();
    history.pushState(null, '', url.hash);
    // The page slides back first, then jumps to the section (the slide is the movement).
    setOpen(false, {
      restoreFocus: false,
      // Two frames later the page has dropped its tilt, so the section is measured where it really is.
      then: () => {
        const go = () => document.getElementById(url.hash.slice(1))?.scrollIntoView({ behavior: 'auto' });
        requestAnimationFrame(() => requestAnimationFrame(go));
        // Late photos above the section can still push it down, so check once more and land again if it moved.
        setTimeout(() => { const t = document.getElementById(url.hash.slice(1)); if (t && Math.abs(t.getBoundingClientRect().top) > 120) go(); }, 450);
      },
    });
  });
})();
