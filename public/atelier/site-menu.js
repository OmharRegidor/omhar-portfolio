/* Site menu, shared by every Atelier page, at every width. The header shows only the name and a Menu button; the
   page's own header links stay in the HTML (hidden) and the menu is built from them, so it always lists the same
   pages. Opening it clears the words away and leaves the desk in view with its lights down. Pointing at a link looks
   at that part of the room: the live 3D scene on the homepage (it listens for "desk-menu"), a still picture
   everywhere else. Esc, the button, or any link closes it. Under reduced motion the menu simply appears. */
(() => {
  const top = document.querySelector('.top');
  const links = top && top.querySelector('.nav, .top-links');
  if (!links) return;
  const book = top.querySelector('.book');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const T = 320, EASE = 'cubic-bezier(.2, .8, .2, 1)', TALL = '(max-aspect-ratio: 95/100)';
  // The still picture for each link, when the page has no live scene.
  const STILL = { '#work': 'message', '#automations': 'system', '#stack': 'stack', '/gear': 'hero', '#contact': 'contact' };

  const css = `
.top .nav, .top .top-links, .top .book{ display:none !important }
.mm-btn{ display:inline-flex; align-items:center; gap:12px; position:relative; height:44px; margin:0 -10px 0 auto; padding:0 10px 0 14px; border:0; border-radius:10px; background:transparent; color:#F2EDE4; font:600 16px/1 var(--sans, system-ui, sans-serif); cursor:pointer }
.mm-btn .mm-l{ position:relative; display:block; width:22px; height:22px }
.mm-btn i{ position:absolute; left:0; width:22px; height:2px; border-radius:2px; background:currentColor; transition:top 220ms ${EASE} 80ms, rotate 220ms ${EASE} }
.mm-btn i:first-child{ top:6px } .mm-btn i:last-child{ top:14px }
.mm-open .mm-btn i{ top:10px; transition:top 180ms ${EASE}, rotate 260ms ${EASE} 90ms }
.mm-open .mm-btn i:first-child{ rotate:45deg } .mm-open .mm-btn i:last-child{ rotate:-45deg }
.mm-btn:hover{ background:rgb(255 255 255 / .07) }
.mm-btn:focus-visible{ outline:2px solid var(--signal, #FF5B45); outline-offset:2px }
@media (max-width:860px){ .mm-btn .mm-t{ position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%) } }
html.mm-open{ overflow:hidden } html.mm-open.mm-bar{ scrollbar-gutter:stable }
.mm-on .top{ z-index:61; transition:background-color 200ms, border-color 200ms }
.mm-open .top{ background:transparent !important; border-color:transparent !important; box-shadow:none !important; -webkit-backdrop-filter:none !important; backdrop-filter:none !important }
.mm-on .mm-away{ transition:opacity 260ms ease }
.mm-open .mm-away{ opacity:0 !important; pointer-events:none !important }
.mm-panel{ --mm-base:var(--base, #0D0D0D); position:fixed; inset:0; z-index:60; display:grid; grid-template-rows:1fr auto; gap:28px; padding:96px var(--mm-gut, 20px) calc(36px + env(safe-area-inset-bottom)); overflow:hidden auto; color:#F2EDE4; font-family:var(--sans, system-ui, sans-serif); opacity:0; visibility:hidden; transition:opacity 260ms ease, visibility 0s linear ${T}ms }
.mm-open .mm-panel{ opacity:1; visibility:visible; transition:opacity 300ms ease, visibility 0s }
.mm-panel::before{ content:""; position:fixed; inset:0; z-index:-1; pointer-events:none; background:linear-gradient(180deg, color-mix(in srgb, var(--mm-base) 78%, transparent) 0, transparent 120px), linear-gradient(90deg, var(--mm-base) 0, color-mix(in srgb, var(--mm-base) 90%, transparent) 34%, color-mix(in srgb, var(--mm-base) 8%, transparent) 66%), linear-gradient(0deg, color-mix(in srgb, var(--mm-base) 80%, transparent) 0, transparent 30%) }
.mm-room{ position:fixed; inset:0; z-index:-2; background:var(--mm-base) } .mm-room img{ position:absolute; top:0; right:0; width:76%; height:100%; object-fit:cover; opacity:0; transition:opacity 320ms ease } .mm-room img.on{ opacity:1 }
.mm-list{ list-style:none; margin:0; padding:0; align-self:center; justify-self:start }
.mm-list li{ opacity:0; translate:0 16px; transition:opacity 140ms ease, translate 200ms ease }
.mm-open .mm-list li{ opacity:1; translate:0 0; transition:opacity 260ms ease calc(90ms + var(--i) * 40ms), translate 420ms ${EASE} calc(90ms + var(--i) * 40ms) }
.mm-list a{ display:block; padding:.09em 0; color:#F2EDE4; text-decoration:none; font:640 clamp(40px, min(6.4vw, 11vh), 100px)/1.04 var(--wide, "Archivo", Arial, sans-serif); font-stretch:118%; letter-spacing:-.03em; transition:color 180ms ease, translate 260ms ${EASE} }
.mm-list a[aria-current]{ color:var(--signal, #FF5B45) }
.mm-list.picking a{ color:#B9B2A7 } .mm-list.picking a.on{ color:var(--signal, #FF5B45); translate:.16em 0 }
.mm-foot{ display:flex; flex-wrap:wrap; align-items:center; gap:14px 18px; opacity:0; transition:opacity 140ms ease }
.mm-open .mm-foot{ opacity:1; transition:opacity 300ms ease 300ms }
.mm-cap{ display:inline-flex; justify-content:center; align-items:center; min-height:48px; padding:0 20px; border:1px solid #45403A; border-radius:10px; background:#23211F; color:#F2EDE4; font:600 17px/1.2 var(--sans, system-ui, sans-serif); text-decoration:none; box-shadow:0 4px 0 #0a0908, 0 4px 0 1px #45403A; cursor:pointer; touch-action:manipulation; transition:transform 150ms, box-shadow 150ms, background-color 200ms }
.mm-cap:hover{ background:#2E2B28 } .mm-cap:active{ transform:translateY(3px); box-shadow:0 1px 0 #0a0908, 0 1px 0 1px #45403A }
.mm-cap.main{ background:var(--signal, #FF5B45); border-color:var(--signal, #FF5B45); color:var(--signal-ink, #140604); box-shadow:0 4px 0 color-mix(in srgb, var(--signal, #FF5B45) 52%, #000) }
.mm-cap.main:hover{ background:color-mix(in srgb, var(--signal, #FF5B45) 88%, #fff) } .mm-cap.main:active{ box-shadow:0 1px 0 color-mix(in srgb, var(--signal, #FF5B45) 52%, #000) }
.mm-mail{ display:inline-flex; align-items:center; min-height:44px; color:#F2EDE4; font-size:16px; text-underline-offset:4px }
.mm-panel :focus-visible{ outline:2px solid var(--signal, #FF5B45); outline-offset:4px; border-radius:6px }
@media ${TALL}{
  .mm-panel{ gap:20px; padding-top:72px; padding-bottom:calc(22px + env(safe-area-inset-bottom)) }
  .mm-panel::before{ background:linear-gradient(180deg, color-mix(in srgb, var(--mm-base) 78%, transparent) 0, transparent 120px), linear-gradient(0deg, var(--mm-base) 0, color-mix(in srgb, var(--mm-base) 92%, transparent) 48%, color-mix(in srgb, var(--mm-base) 25%, transparent) 78%) }
  .mm-room img{ width:100% } .mm-list{ align-self:end } .mm-list a{ font-size:clamp(34px, min(10.4vw, 7vh), 72px) }
  .mm-foot .mm-cap{ flex:1 1 auto; padding-inline:12px; font-size:16px } .mm-mail{ width:100% }
}
@media (prefers-reduced-motion: reduce){
  .mm-panel, .mm-open .mm-panel, .mm-on .mm-away, .mm-list li, .mm-open .mm-list li, .mm-list a, .mm-foot, .mm-open .mm-foot, .mm-room img, .mm-btn i, .mm-open .mm-btn i{ transition:none }
  .mm-list li, .mm-list.picking a.on{ translate:none }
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
    l.textContent = a.textContent.trim();
    li.append(l); list.append(li);
  });
  const foot = document.createElement('div'); foot.className = 'mm-foot';
  if (book) foot.insertAdjacentHTML('beforeend', `<a class="mm-cap main" href="${book.getAttribute('href')}" target="_blank" rel="noopener">Chat on WhatsApp</a>`);
  foot.insertAdjacentHTML('beforeend', '<button class="mm-cap mm-ask" type="button" data-ask-open aria-haspopup="dialog">Ask Omhar AI</button><a class="mm-mail" href="mailto:omharregidor@gmail.com">omharregidor@gmail.com</a>');
  panel.append(list, foot);
  document.body.append(panel);

  /* the room behind the menu */
  const root = document.documentElement;
  const placeOf = a => { const u = new URL(a.href, location.href); return u.hash || u.pathname; };
  const live = () => root.classList.contains('live') && !!document.getElementById('scene');
  let open = false, room = null, picked = null;
  function still(name) {
    if (!room) { room = document.createElement('div'); room.className = 'mm-room'; room.setAttribute('aria-hidden', 'true'); panel.prepend(room); }
    const src = `/atelier/desk/stills/${root.dataset.event || 'normal'}-${name}${matchMedia(TALL).matches ? '-tall' : ''}.webp`;
    let img = [...room.children].find(n => n.getAttribute('src') === src);
    if (!img) { img = new Image(); img.alt = ''; img.src = src; room.append(img); }
    room.dataset.want = src;
    // The old picture stays until the new one can be drawn, so the room never blinks.
    const show = () => { if (room.dataset.want === src) [...room.children].forEach(n => n.classList.toggle('on', n === img)); };
    if (img.complete) show(); else img.addEventListener('load', show, { once: true });
  }
  const tell = place => dispatchEvent(new CustomEvent('desk-menu', { detail: { open, place } }));
  function pick(a) {
    if (a === picked) return;
    picked = a;
    list.classList.toggle('picking', !!a);
    list.querySelectorAll('a').forEach(n => n.classList.toggle('on', n === a));
    if (!a) return; // the room keeps looking where it was
    if (live()) tell(placeOf(a)); else still(STILL[placeOf(a)] || 'hero');
  }
  list.addEventListener('pointerover', e => { const a = e.target.closest('a'); if (a && open && e.pointerType === 'mouse') pick(a); });
  list.addEventListener('pointerleave', () => pick(null));
  list.addEventListener('focusin', e => { if (open && e.target.matches(':focus-visible')) pick(e.target); });
  list.addEventListener('focusout', () => pick(null));

  /* open and close */
  let inerted = [], away = [], doneT = 0;
  const skip = n => n === panel || n === top || n.contains(top) || n.matches('.scene, .skip, #splash') || ['SCRIPT', 'STYLE', 'LINK', 'TEMPLATE'].includes(n.tagName);

  function setOpen(on, { restoreFocus = true } = {}) {
    if (on === open) return;
    open = on;
    clearTimeout(doneT);
    btn.setAttribute('aria-expanded', String(on));
    btn.setAttribute('aria-label', on ? 'Close menu' : 'Open menu');
    pick(null);
    if (on) {
      if (!live()) still('hero'); else if (room) { room.remove(); room = null; }
      // Everything except the header, the room and the menu is set aside, so Tab stays inside the menu.
      away.forEach(n => n.classList.remove('mm-away'));
      away = [...document.body.children].filter(n => !skip(n));
      inerted = away.filter(n => !n.inert);
      inerted.forEach(n => { n.inert = true; });
      away.forEach(n => n.classList.add('mm-away'));
      // The page keeps its width when its scrollbar goes, and the links line up with the name in the header.
      root.classList.toggle('mm-bar', innerWidth > root.clientWidth);
      panel.style.setProperty('--mm-gut', `${Math.round((top.querySelector('.logo') || top).getBoundingClientRect().left)}px`);
      root.classList.add('mm-on');
      void panel.offsetWidth;
      root.classList.add('mm-open');
      setTimeout(() => { const first = list.querySelector('a'); if (first && open) first.focus({ preventScroll: true }); }, 60);
    } else {
      root.classList.remove('mm-open');
      inerted.forEach(n => { n.inert = false; }); inerted = [];
      if (restoreFocus) btn.focus({ preventScroll: true });
      doneT = setTimeout(() => { away.forEach(n => n.classList.remove('mm-away')); away = []; root.classList.remove('mm-on'); }, reduce.matches ? 0 : T);
    }
    tell(null);
  }
  btn.addEventListener('click', () => setOpen(!open));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && open) setOpen(false); });
  panel.addEventListener('click', e => {
    const a = e.target.closest('a, button');
    if (!a) return;
    if (a.matches('.mm-ask') || a.target === '_blank' || a.protocol === 'mailto:') { setOpen(false, { restoreFocus: false }); return; }
    const url = new URL(a.href, location.href);
    const samePage = url.pathname === location.pathname && url.hash;
    if (!samePage) return; // another page: let the browser go there
    e.preventDefault();
    history.pushState(null, '', url.hash);
    // The page jumps while its words are still hidden, so they come back already in the right place.
    const land = () => document.getElementById(url.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
    land();
    setOpen(false, { restoreFocus: false });
    // Late photos above the section can still push it down, so check once more and land again if it moved.
    setTimeout(() => { const t = document.getElementById(url.hash.slice(1)); if (t && !open && Math.abs(t.getBoundingClientRect().top) > 120) land(); }, 450);
  });
  // Coming back with the browser's Back button must not show the menu still open.
  addEventListener('pageshow', e => { if (e.persisted) setOpen(false, { restoreFocus: false }); });
})();
