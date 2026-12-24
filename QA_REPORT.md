# QA Report — Snake Retro

**Date**: December 24, 2026  
**Scope**: Code audit, automated sanity checks (grid logic, i18n, audio), TypeScript check (`tsc --noEmit`), and production build (`vite build`).

## Summary

- **Overall status**: Passed (0 build errors, 0 TypeScript errors, 0 i18n or audio-pattern mismatches)
- **Issues found and fixed**: **5**

## Checks Performed

| Area | Test | Result |
| :--- | :--- | :--- |
| **Build & Typing** | `tsc --noEmit` + `vite build` | Passed |
| **Title Demo Loop** | Verified zero overlaps, out-of-bounds points, or gaps across **1,056 grid sizes** (`12×12` to `55×35`) | 0 issues |
| **Internationalization (10 languages)** | Key parity, non-empty strings, and all 6 theme names across `fr`, `en`, `es`, `zh`, `hi`, `ar`, `pt`, `bn`, `ru`, `ja` | 0 errors |
| **RTL (Arabic)** | Locked `dir="ltr"` on the top HUD and D-Pad grid so directional arrows stay physically accurate | Passed |
| **8-bit Audio (Web Audio API)** | Verified matching length (32 steps) and valid note frequencies in `MELODY_PATTERN`, `BASS_PATTERN`, and `ARP_PATTERN` | 0 errors |
| **Controls & Platforms** | Input isolation across mouse, touch, D-Pad, and keyboard (Arrows, ZQSD, WASD) | Passed |
| **Repository Cleanup** | Removed `.env.example` and unused AI/server packages; standardized code comments and internal error messages to English | Passed |

## Issues Fixed

1. **Instant self-collision on resize / screen rotation (`src/game/engine.ts`)**  
   - *Cause*: Clamping each snake segment independently could stack multiple segments on the same cell when the viewport shrank.  
   - *Fix*: Shift the entire snake rigidly inward when it fits inside the new grid bounds; otherwise deduplicate overlapping segments before pausing.

2. **Audio burst after stalls and trailing notes on mute (`src/game/sound.ts`)**  
   - *Cause*: After a tab stall or delayed `AudioContext` resume, the lookahead scheduler fired all overdue notes at once; muting left already-scheduled notes briefly audible.  
   - *Fix*: Snap `nextNoteTime` forward when lagging behind by more than 100 ms, and smoothly ramp `musicGain` down on stop / back up on start.

3. **Snake tongue peeking through solid walls (`src/game/engine.ts`)**  
   - *Cause*: Food-proximity detection used modulo wrapping even in `solid` wall mode.  
   - *Fix*: Only wrap coordinates in `wrap` mode and enforce strict bounds checks in `solid` mode.

4. **Food / bonus spawning on a full grid (`src/game/engine.ts`)**  
   - *Cause*: `spawnEmptyCell()` fell back to `{ x: 0, y: 0 }` when no free cell remained.  
   - *Fix*: Return `null` when the board is full so items never spawn on top of the snake.

5. **Colon spacing across languages (`src/App.tsx`)**  
   - *Cause*: French-style space before `:` was applied to all languages in the Settings high-score footer.  
   - *Fix*: Keep the preceding space only for French (`fr`).

## Known Limitations / Recommended Manual Device Testing

- Visual rendering, haptics, and audio latency on physical iOS Safari and Android Chrome devices (especially first-gesture audio unlocking).
- System font rendering for non-Latin scripts (`zh`, `hi`, `ar`, `bn`, `ja`) across different operating systems.
- End-to-end playthrough reaching a completely filled grid.
