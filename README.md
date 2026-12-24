# Akṣara Flight

A crisp retro pixel-art Flappy Bird arcade for learning Sanskrit letters and numbers.

Read the gate. Hold the streak. One button, classic pipes.

This repository began as a broken git submodule pointer to [`not0aag/FlapBird`](https://github.com/not0aag/FlapBird) at commit `274e03b`. The original snapshot had no `.gitmodules` mapping, so a recursive clone could not resolve it. Those classic files now live in [`vendor/flappybird/`](vendor/flappybird/), and the playable game is a self-contained Vite + TypeScript app.

Akṣara Flight is an arcade literacy drill: Devanagari akṣaras and Saṅkhyā numerals carved into the gates. It is not a word-builder and not a vocabulary expedition.

## Screenshots

![Title screen](docs/screenshots/title.png)

![Classic Flight](docs/screenshots/classic.png)

![Akṣara Gate](docs/screenshots/aksara.png)

![Saṅkhyā Numbers](docs/screenshots/sankhya.png)

![Mobile title](docs/screenshots/mobile.png)

## Play

```bash
npm ci
npm run dev
```

Then open the local URL Vite prints. A production build is static:

```bash
npm run build
npm run preview
```

Deploy the `dist/` folder to any static host.

## Modes

| Mode | What you do |
| --- | --- |
| **Classic Flight** | Original pipe run with medals, best score, and instant restart. |
| **Akṣara Gate** | A banner names a letter (`क`, `आ`, …). Fly the matching gate. Later gates split into upper and lower paths. |
| **Saṅkhyā Numbers** | Digits `०–९` and words such as `एक`, `पञ्च`. Targets include “pass the largest” and “pass the even number”. |
| **Lipi Drill** | Category reads: vowel, consonant, aspirated, voiced, or a mātrā form such as `का`. |
| **Daily Flight** | One UTC date seed for everyone. Copy a local emoji grid after the run. |

Hard mode gives three lives. A wrong learning gate costs a life. Classic crashes still end the run.

## Controls

| Action | Input |
| --- | --- |
| Flap | Space, Arrow Up, X, click, or tap |
| Pause | P or Esc |
| Mute | M |
| Restart after crash | Space / tap **Fly Again** |

The cabinet scales for desktop and portrait phones, including 390×844. Settings include volume, reduced motion, and shape cues on gate labels.

## Scoring and progress

- Classic: +1 per gate. Medals at 10 / 20 / 30 / 40.
- Learning modes: a correct gate scores 1 plus a streak bonus. A wrong gate clears the streak.
- Local bests, per-mode leaderboards, unlockable bird palettes and skies, feats, and an akṣara mastery grid all live in `localStorage`.

## Development

```bash
npm ci
npm run lint
npm test
npm run build
```

Unit tests cover collision, scoring and streaks, target validity and reachability, daily-seed determinism, and save migration.

## Credits

- Original Flappy Bird snapshot and sprites: Alen, from the vendored `FlapBird` files. In-game credit: **Made by Alen**.
- New gates, skies, UI, synthesis, and Sanskrit drill design are original to this project.
- Fonts: [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P) and [Noto Sans Devanagari](https://fonts.google.com/noto/specimen/Noto+Sans+Devanagari), both SIL Open Font License.

No runtime dependency on the FlapBird repository remains.
