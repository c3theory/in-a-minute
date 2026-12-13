# Replacing the world art

The rooms are drawn procedurally by `src/world.js` (original art, no external assets). The app only calls
`World.get(room, age, orient)` and reads `{svg, w, h, hot, feel, hy}`, so hand-made art can replace it without touching `src/app.js`.

- `room`: `gathering reset nook calm make grown together too`; `age`: `young` (2–5) `older` (6–12) `teen` (13–17); `orient`: `portrait` (390×760 reference) or `landscape` (1280×720).
- `svg`: inner SVG markup for a `viewBox="0 0 w h"` (no `<svg>` wrapper). The Gathering Room is fitted with *meet*, other rooms with *slice* (they are backdrops behind the paper sheet).
- `hot` (Gathering only): `[{id, go, label, x, y, w, h}]` in art units. `go` is one of `make nook calm reset grown together needs`. Each becomes a real, labelled `<button>`.
- `feel`: `{x,y,w,h}` rectangle where the 8 check-in buttons are placed (HTML, so labels and targets stay accessible). Leave an area at least ~330×100 (portrait) or ~620×76 (landscape) units.
- Register a pack: `World.register('mypack', {'gathering.young.portrait': {...}, 'calm.teen': {...}})`. Keys are `room.age.orient` or `room.age`; registered scenes win. Add the pack's script before `src/app.js` and to `sw.js` FILES.
- Keep art `aria-hidden`: all meaning is carried by the buttons, not the picture. `tests/world.e2e.test.js` exercises registration.
