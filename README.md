# Snake Retro

A full-screen retro pixel-art Snake game built with **React**, **TypeScript**, **Tailwind CSS**, and **HTML5 Canvas 2D**. It runs 100% locally in the browser with no backend, no database, and no API keys required.

## Features

- **Edge-to-edge responsive grid** — Dynamically adapts its dimensions (`cols × rows`) to fill phones, tablets, and desktops cleanly, with safe-area support.
- **Smooth interpolation & adaptive FPS** — Fluid sub-cell movement paced at **30 FPS** in *Slow* and *Normal* modes and **60 FPS** in *Fast* mode.
- **Synthesized 8-bit audio (Web Audio API)** — Looping chiptune background music whose tempo accelerates with your level, plus retro sound effects, both independently toggleable.
- **6 retro screen themes** — *Olive*, *Amber*, *Slate*, *Ocean*, *Terminal*, and *Sepia*, plus an optional LCD scanlines toggle.
- **Adaptive cross-platform controls**:
  - **PC**: Mouse click-to-steer, **Arrow keys**, **ZQSD**, or **WASD**.
  - **Mobile**: Tap where you want to go or swipe anywhere on screen.
  - **Tablet**: Translucent on-screen D-Pad enabled by default (tap/swipe still work).
  - Switch anytime between **Auto**, **Tap**, and **D-Pad** in Settings.
- **10 major languages** — French, English, Spanish, Chinese, Hindi, Arabic (with **RTL** layout support while keeping the HUD and D-Pad logically oriented), Portuguese, Bengali, Russian, and Japanese. Auto-detects the browser language on first visit, selectable on step 1 of the tutorial or anytime in Settings.
- **First-time & replayable tutorial** — Short 4-step guide (Language → Controls → Scoring → Walls & Pause) accessible from the title screen, pause menu, and settings panel.
- **Classic arcade rules** — Bonus star spawns every 5 apples for 3× points, selectable **Solid** or **Wrap** borders, and persistent high score/settings via `localStorage`.

## Keyboard Shortcuts

| Key | Action |
| :--- | :--- |
| `Arrow keys` / `WASD` / `ZQSD` | Steer the snake |
| `Left click` | Steer toward pointer |
| `Space` / `P` | Pause / Resume (or Start) |
| `Enter` | Start / Resume |
| `M` | Toggle sound effects |
| `N` | Toggle background music |
| `Escape` | Close Settings or Tutorial |

## Getting Started

```bash
# Install dependencies
npm install

# Start the development server (port 3000)
npm run dev

# Type-check with TypeScript
npm run lint

# Build for production
npm run build

# Preview the production build locally
npm run preview
```

## Tech Stack

- **React 19** + **TypeScript**
- **Vite 8**
- **Tailwind CSS v4**
- **HTML5 Canvas 2D** (pixel-crisp rendering)
- **Web Audio API** (zero external audio files)
- **Lucide React** (UI icons)

## Project Structure

```text
src/
├── App.tsx                  # Shell, HUD, overlays, settings panel, input handling
├── index.css                # Tailwind v4 tokens, safe-area helpers, animations
├── main.tsx                 # React entry point
├── components/
│   ├── DPad.tsx             # Translucent touch directional pad (LTR-locked)
│   └── TutorialOverlay.tsx  # 4-step guide starting with language selection
└── game/
    ├── engine.ts            # Canvas 2D loop, interpolation, physics, particles
    ├── i18n.ts              # Translations for 10 languages & RTL helper
    ├── palettes.ts          # 6 retro color palettes & speed presets
    ├── sound.ts             # Web Audio chiptune music sequencer & SFX
    ├── themeClasses.ts      # Theme-to-Tailwind utility class tokens
    └── types.ts             # Shared TypeScript types
```

## Privacy & Persistence

All progress and preferences are saved exclusively in your browser's `localStorage`:
- `snake_retro_high_score`
- `snake_retro_settings`
- `snake_retro_tutorial_seen`

The only external requests are optional Google Fonts (`Pixelify Sans`, `DM Sans`, `JetBrains Mono`), with clean local system font fallbacks when offline.

## Deployment (GitHub Pages)

This repository includes a GitHub Actions workflow (`.github/workflows/deploy.yml`) that type-checks, builds, and deploys the game automatically on every push to `main`:

1. Open your repository on GitHub.
2. Go to **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions**.

## Quality Assurance

See [QA_REPORT.md](./QA_REPORT.md) for the full code audit, automated checks, and resolved edge cases.

## License

Apache-2.0
