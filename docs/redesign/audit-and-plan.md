# Redesign: the desk that runs the business

## Audit (before any change)
- Next.js 16 app. The three public pages are static HTML in `public/atelier`, served at `/`, `/gear` and `/automations` by rewrites in `next.config.ts`. No React runs on them.
- Content is real server-sent HTML with JSON-LD (Person, ProfessionalService, ItemList, FAQPage). Noesis was missing from the JSON-LD, `llms.txt` and the "10 live web projects" line.
- Events: `seasonal.js` shows a small corner strip 7 days either side of 4 dates, with the birthday on November 11. The hero swaps to a costume photo.
- Animation in use: full-screen splash, hero photo rotation, point portrait, pinned card deck, endless tool rows, autoplaying testimonials, mouse follower, glass filter.
- The CSP allows same-site scripts only, and `Permissions-Policy` blocked the microphone.
- Tests: Vitest and Playwright. Many end to end tests pin the old hero, splash and deck.
- Links checked on 23 Dec 2026: all answer, except the Video Generator server, which refused connections.

## Design plan
**Concept.** A customer's message lands on my real desk, and you follow it through the machine until it is a finished order.

**Signal colour.** The one coloured thing on the real desk is the small red pointing stick on the old black laptop. That red, `#FF5B45`, is the signal: the message, live data and the main action. Nothing else in the normal theme is coloured. Each event swaps it.

**Palette.** Base `#0D0D0D`, raised `#161514`, line `#2E2B28`, text `#F2EDE4`, quiet text `#B4ADA2`.

**Type.** Archivo at its widest setting for headings, because it reads like the nameplate on a piece of equipment. Atkinson Hyperlegible Next for text, because it was drawn for legibility. IBM Plex Mono only for real data (node names, times, frame rate).

**Light.** One key light from the desk lamp, screen glow, and the window, which follows the real time in Batangas. Filmic tone mapping. Bloom only on things that emit light.

**The one moment.** The camera goes through the laptop screen and the machine opens into five physical layers, with one small block of light falling through them.

**Made mine, not anyone's.** The gear is the gear on `/gear`, 80 keys included. The window shows a Batangas ridge line. The parol is Filipino. The events are the proof of skill, not an ornament.

## Decisions
- Vanilla Three.js and GSAP, since the pages have no React. Source in `src/desk`, bundled by esbuild to `public/atelier/desk/js`.
- One config, `src/desk/events/config.ts`. The build writes its dates and colours into a tiny script in the page head, so the event is known before the first paint.
- Featured five: Noesis, Tidewell, Video Generator, Agad, Creator Finder.
- New Year is its own event from Dec 30 to Jan 2. It sits inside the Christmas season and wins by priority, then Christmas returns until Jan 6.
