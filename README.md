# Albryn: The Five Wellsprings

A medieval-fantasy rune-matching battle game for phones. Drag one rune freely around a 6×5 board against the clock. Every match powers up the heroes of that element, who then strike the monster in front of you.

**Play:** open `dist/index.html` on a phone. It is one self-contained file with no network requests, and saves to the browser's local storage. Hold the phone upright and turn the sound on.

## The game
- **World.** Five elements (Ember, Tide, Thorn, Radiance, Gloam), each with a saint, a seat, a virtue and a vice, and its own creatures. Six regions and eighteen dungeons lead to the Eclipse Throne and Vharos, Eater of Wellsprings, a five-phase final boss. The lore is in the in-game Codex.
- **Heroes.** There are twenty heroes. You recruit them through the story and the Chapel, level them with battles and Tomes, and Exalt them at max level with shards and a heart. Each hero has a leader skill and an active power you unleash by tapping their window.
- **Combat.** Runes of three or more of one colour clear, and cascades chain into combos. Five or more connected runes hit every foe, and a full row adds bonus damage. Element advantage doubles damage. Grace runes heal and Blight runes are dead weight. Foes cast wards, binds, veils, haste and board conversions.

## Building
```
npm install
npm run build          # → dist/index.html
```
Everything is drawn procedurally on canvas and all audio is synthesized with Web Audio. There are no image or sound files apart from the embedded fonts.

## Layout
- `src/core/`: pure game logic (board, combat, progression, the bot player, the auto party).
- `src/data/`: elements, heroes, monsters, dungeons, and `tuning.js`, which is written by the calibrator.
- `src/render/`: stained-glass renderer, runes, monster rigs, hero portraits and backdrops.
- `src/battle/`: battle screen (drag, cascades, effects, sequencing).
- `src/ui/`: illuminated-manuscript menus.
- `src/audio/`: synth engine, instruments, the 13 tracks and sound effects.
- `sim/`: headless balance simulator (`balance.mjs`, `calibrate.mjs`, `report.mjs`, `check.mjs`). See `BALANCE.md`.
- `tools/`: build script, galleries, and Playwright phone playtests (`tools/play/`).

## Play

Play it in a phone browser at **https://mchoi95.github.io/albryn/** (hold the phone upright; sound starts after your first tap). The whole game is the single file `dist/index.html`.

## Face references

The hero faces were compared with public-domain stained glass at The Metropolitan Museum of Art (The Cloisters Collection), chiefly *Head of a Saint* (British, 15th century) and *Head of a Woman* (French, ca. 1440–60). See `docs/faces_vs_met.png`.
