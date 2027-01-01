# Cobra Cannon!

**Play:** https://extr3me-cobra.github.io/cobra-cannons/ (playing with friends needs a key)

A 3D turn-based cannon duel for 1 to 4 players (everyone for themselves, or two against two) on islands that blow apart. It runs in the browser, on phones and PCs, and they
can play each other. The name is a working title. Inspired by an old pirate artillery game; the code, art and sound here are our own.

## What is where

* `docs/`: the game. No build step: these files are what is served.
  * `sim.js`: the rules (ground, shots, weapons, damage, gold, computer players). No graphics, no network.
  * `isle.js`: the map Epstein's Island: Little Saint James, a real island in the U.S. Virgin Islands. Coast, ponds, roads, houses and palms: © OpenStreetMap contributors, under the [ODbL](https://www.openstreetmap.org/copyright), and so is the data in this file. Heights: U.S. Geological Survey (3DEP), public domain.
  * `host.js`: runs a match (turns, time limit, winner). Only on the host's device.
  * `net.js`: signing in, rooms, and links between devices.
  * `view.js`: the 3D picture. `sound.js`: the sounds.
  * `music.mp3` (menu) and `music/` (one song for each map): our own, written as notes in `tools/song.js` and played into the files by `node tools/music.mjs`.
  * `home.js`: on a phone's browser, the page that says how to put the game on the Home Screen. Computers never see it.
  * `main.js` and `index.html`: screens and controls.
  * `lib/three.js`: the parts of three.js (MIT licence, `lib/LICENSE`) the game uses, made by `tools/three.sh`.
  * `diag.js`: the play log of a device, sent to the `diag` branch of the library; read with `tools/diag.mjs`. `awake.js`: keeps the screen on. `update.js`: new versions, also in the middle of a match.
* `tests/`: `node --test tests/sim.test.mjs` for the rules; with Playwright, `node tests/solo.mjs <folder for pictures>` and
  `node tests/online.mjs duel`, `four`, `back` (coming back to a match) or `update` (a new version mid-match) with a stand-in for the library.

## How online play works

The host's device works out every shot and sends the others the list of what happened, then the exact state, so screens cannot drift
apart. Devices talk directly (WebRTC). They find each other through small
files in the private repository `cobra-cannons-library`, on its `rooms` branch, which are deleted when the room closes. The key is a fine-grained GitHub token for that
one repository with "Contents: Read and write". It is this game's own: Cobra Keys has another, and neither touches the other's. An invite link is
the game's address followed by `#key=THE_KEY`. There is no relay server: two devices on strict networks may not connect.

Before every push run `sh tools/stamp.sh`, so phones never mix old and new files. Raise `VERSION` in `net.js` when a change makes old and new copies unable to play together.

How to work on it, test it and read the logs: `CLAUDE.md`.
