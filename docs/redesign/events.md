# Events

Everything about an event lives in `src/desk/events`. The core scene never needs to change.

## Change an event
Open `src/desk/events/config.ts`. Dates, colours, light, words, buttons and the priority are all there.
Seasons switch by date only, visitors have no buttons for them.
Dates are Batangas dates, first day and last day included. When two events overlap, the higher priority wins.

## Add an event
1. Copy an entry in `config.ts`, then give it a new id, dates and priority.
2. Add its 3D props in `src/desk/events/<id>.ts`. `halloween.ts` is a good one to copy. Point `load` at it.
   For a glow, use `world.accent` and not a new light. A new light makes the whole scene stutter.
3. Add an icon at `public/atelier/desk/icons/<id>.svg`.
4. Run the site, then `pnpm stills <id>` to take its stills and share image.

## Useful links while working
- `/?event=halloween` shows an event on any day.
- `&hour=18.5` shows the desk at half past six in the evening.
- `&still` shows the version without 3D. `&quality=2` forces the best quality, `0` the lightest.

## Swap a model
Put a GLB file in `public/atelier/desk/models` and add its address to `MODELS` in `src/desk/world.ts`.

## Add a silent demo clip
Set `data-clip="/path/to/clip.mp4"` on the project's empty slot in `index.html`.

## Sound
`src/desk/sound.ts` holds every click, scroll and transition sound, made in code by Cuelume (MIT, no audio files).
Sound starts with the visitor's first click or key press, because browsers block it before that. The switch in the header turns it off, and that choice is remembered. Set `ON_BY_DEFAULT` to false to start with it off.

## Laptop screen
`SCENES` in `src/desk/session.ts` holds the real server code and the attacks that play on the laptop. A unit test fails if the code no longer matches the project, so copy the new lines in. Any button a visitor presses types the code faster. Run `pnpm stills` after changing it.
`setTheme` changes the character of all of them. The choices are `mech`, `default`, `press` and `bubble`.
