# Lullock — the bedtime puzzle that dims you to sleep

[![make.fun · u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/alfian-triadi/lullock-bedtime-puzzle/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/alfian-triadi/lullock-bedtime-puzzle/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

A complete, original, playable web app. One session is one slow rotating
puzzle: turn the ring gently around the sleeping moon until each of its five
dream lights finds its home star. Every light that settles dims the scene a
little and quiets the sound a little. When all five are home, the night is
nearly dark and a short breathing cue — three slow breaths in and out —
closes the session. No score, no timer, no fail state, no fast action.

## How to open it

No install, no network. Serve the `game/` folder with any static server and
open `index.html` in desktop Chrome, for example:

```sh
cd game
python3 -m http.server 8000
# open http://localhost:8000
```

## How to play

- **Drag the ring** with the mouse, or press **← →** (or A / D) to turn it.
  The ring turns slowly and glides to a stop — nothing here rushes.
- A light settles when you turn it onto its faint home star. Five lit moons
  at the top show how many lights are home.
- Sound starts when you press **begin drifting**; the **sound** button
  bottom-right mutes it. All sound is synthesised in the browser (WebAudio);
  there are no audio files.
- When the last light settles, breathe with the circle: in for four seconds,
  out for six, three times. Then goodnight — or **drift again** for a new
  arrangement of the lights.

## Files

- `game/index.html`, `game/style.css` — the page and its calm palette
- `game/src/main.js` — boot, input and the session loop
- `game/src/puzzle.js` — the slow rotating ring and its settling lights
- `game/src/render.js` — the night sky, sleeping moon, ring and breathing circle
- `game/src/audio.js` — the synthesised pad, chimes and breath swell
- `game/src/breath.js` — the closing breathing cue
- `main.ts` — hands `game/` and `screenshots/` in as the entry's dossier
- `screenshots/` — three renders of the app itself: the start, mid-session,
  and the breathing cue

MIT licensed. Built for the make.fun bounty
“Lullock: the bedtime puzzle that dims you to sleep”.
