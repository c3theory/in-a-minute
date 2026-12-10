# Connected rooms — checkpoint
Done: `src/world.js` procedural art (3 ages × portrait/landscape × 8 scenes, replaceable via `World.register`); stage + hotspot buttons; six-room dock; Places dialog; Escape→hub; needs basket + Together in the hub; felt-face check-in (words only for teens); flow steps routed Activity→Nook→Making→Activity; per-age themes (clubhouse, dark studio with Caveat OFL font); wheel skins + pointer tick; room transition with reduced-motion fallback; tests migrated to `#go-*` dock ids + `tests/world.e2e.test.js`.
Not done / known cosmetic: teen portrait Gathering tag overlaps (Making vs Quiet Garden), young feel grid overlaps rug tags slightly.
Test evidence: full suite 106/106 pass (97 existing, migrated to the dock, + 9 new world tests), incl. axe on all ages.
Next: founder acceptance testing (FOUNDER-ACCEPTANCE.md). Feature freeze in effect.
