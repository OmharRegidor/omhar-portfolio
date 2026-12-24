# omhar-portfolio

Personal portfolio site: a real-time 3D desk you scroll through, with n8n automations, projects and an AI chat.

**Live:** https://omharregidor.vercel.app

## What's in here

- All content lives in `content/*.ts` (typed by Zod schemas in `content/schemas.ts`)
- Per-project case studies in `content/projects/<slug>.mdx`
- Section components hide cleanly in production when their data is empty
- Chat route at `/api/chat` (rate-limited via Upstash), used by the "Ask Omhar AI" panel on the public pages
- CI on GitHub Actions: lint, typecheck, placeholder-string scan, audit, vitest, build, Playwright e2e, axe-core a11y

## Tech stack

**What visitors see**

| Tool | What it does |
|---|---|
| Three.js | Draws the 3D desk, laptop, machine and keyboard |
| GSAP + ScrollTrigger | Ties the 3D camera to the scroll |
| HTML, CSS, TypeScript | The three main pages (`public/atelier`, `src/desk`), without a framework |
| SVG | The n8n workflow boards |
| Cuelume | Click and typing sounds |
| Archivo, Atkinson Hyperlegible Next, IBM Plex Mono | Main fonts |

**The app around it**

| Tool | What it does |
|---|---|
| Next.js 16, React 19 | Serve the site and build the resume page |
| Tailwind CSS 4 | Styles the React parts |

**Chat and safety**

| Tool | What it does |
|---|---|
| Groq, Google Gemini | AI services the chat can use; prepared answers are the fallback |
| Upstash Redis | Limits how many messages one person can send |
| Zod | Checks that incoming data is valid |

**Building, testing and hosting**

| Tool | What it does |
|---|---|
| pnpm, esbuild | Install packages, bundle the 3D code |
| ESLint, Vitest, Playwright, axe | Code checks, unit tests, browser tests, accessibility tests |
| GitHub Actions | Runs the tests on every push |
| Vercel | Hosts the site and updates it from `main` |

## Setup + how to edit

See [`CONTRIBUTING.md`](./CONTRIBUTING.md).

## Design + implementation docs

- Spec: [`docs/superpowers/specs/2026-05-10-portfolio-design.md`](./docs/superpowers/specs/2026-05-10-portfolio-design.md)
- Plan: [`docs/superpowers/plans/2026-05-10-personal-portfolio.md`](./docs/superpowers/plans/2026-05-10-personal-portfolio.md)
