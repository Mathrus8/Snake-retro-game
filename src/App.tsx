/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import {
  Check,
  HelpCircle,
  Music,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { DPad } from './components/DPad';
import { TutorialOverlay } from './components/TutorialOverlay';
import { SnakeEngine } from './game/engine';
import {
  detectBrowserLanguage,
  getLanguageDir,
  isLanguageId,
  LANGUAGE_LIST,
  TRANSLATIONS,
} from './game/i18n';
import { PALETTE_ORDER, SPEED_CONFIG } from './game/palettes';
import { PALETTE_CLASSES } from './game/themeClasses';
import type {
  ControlMode,
  DeviceKind,
  Direction,
  GameSettings,
  GameSnapshot,
  LanguageId,
  PaletteId,
  SpeedPreset,
  WallMode,
} from './game/types';

const STORAGE_HIGH_SCORE_KEY = 'snake_retro_high_score';
const STORAGE_SETTINGS_KEY = 'snake_retro_settings';
const STORAGE_TUTORIAL_KEY = 'snake_retro_tutorial_seen';

const DEFAULT_SETTINGS: GameSettings = {
  speed: 'normal',
  walls: 'solid',
  palette: 'olive',
  soundEnabled: true,
  musicEnabled: true,
  scanlinesEnabled: true,
  controlMode: 'auto',
  language: 'fr',
};

function loadHighScore(): number {
  try {
    const raw = localStorage.getItem(STORAGE_HIGH_SCORE_KEY);
    const parsed = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function loadTutorialSeen(): boolean {
  try {
    return localStorage.getItem(STORAGE_TUTORIAL_KEY) === '1';
  } catch {
    return false;
  }
}

function loadSettings(): GameSettings {
  const detectedLang = detectBrowserLanguage();
  try {
    const raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS, language: detectedLang };
    const parsed = JSON.parse(raw) as Partial<GameSettings> & {
      touchControls?: 'auto' | 'on' | 'off';
    };

    let controlMode: ControlMode = DEFAULT_SETTINGS.controlMode;
    if (
      parsed.controlMode === 'auto' ||
      parsed.controlMode === 'tap' ||
      parsed.controlMode === 'dpad'
    ) {
      controlMode = parsed.controlMode;
    } else if (parsed.touchControls === 'on') {
      controlMode = 'dpad';
    } else if (parsed.touchControls === 'off') {
      controlMode = 'tap';
    }

    return {
      speed:
        parsed.speed === 'slow' || parsed.speed === 'normal' || parsed.speed === 'fast'
          ? parsed.speed
          : DEFAULT_SETTINGS.speed,
      walls:
        parsed.walls === 'solid' || parsed.walls === 'wrap'
          ? parsed.walls
          : DEFAULT_SETTINGS.walls,
      palette:
        parsed.palette && PALETTE_ORDER.includes(parsed.palette)
          ? parsed.palette
          : DEFAULT_SETTINGS.palette,
      soundEnabled:
        typeof parsed.soundEnabled === 'boolean'
          ? parsed.soundEnabled
          : DEFAULT_SETTINGS.soundEnabled,
      musicEnabled:
        typeof parsed.musicEnabled === 'boolean'
          ? parsed.musicEnabled
          : DEFAULT_SETTINGS.musicEnabled,
      scanlinesEnabled:
        typeof parsed.scanlinesEnabled === 'boolean'
          ? parsed.scanlinesEnabled
          : DEFAULT_SETTINGS.scanlinesEnabled,
      controlMode,
      language: isLanguageId(parsed.language) ? parsed.language : detectedLang,
    };
  } catch {
    return { ...DEFAULT_SETTINGS, language: detectedLang };
  }
}

function detectDeviceKind(): DeviceKind {
  if (typeof window === 'undefined') return 'desktop';
  const hasTouch =
    window.matchMedia?.('(pointer: coarse)').matches ||
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0;

  if (!hasTouch) return 'desktop';
  const shortSide = Math.min(window.innerWidth, window.innerHeight);
  return shortSide >= 600 ? 'tablet' : 'mobile';
}

const SPEED_OPTIONS: SpeedPreset[] = ['slow', 'normal', 'fast'];
const CONTROL_OPTIONS: ControlMode[] = ['auto', 'tap', 'dpad'];

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<SnakeEngine | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const didSwipeRef = useRef<boolean>(false);
  const prevScoreRef = useRef<number>(0);
  const shakeTimerRef = useRef<number | null>(null);

  const [settings, setSettings] = useState<GameSettings>(loadSettings);
  const [deviceKind, setDeviceKind] = useState<DeviceKind>(detectDeviceKind);
  const [scorePopKey, setScorePopKey] = useState(0);
  const [isShaking, setIsShaking] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState<boolean>(() => !loadTutorialSeen());
  const [tutorialFromTitle, setTutorialFromTitle] = useState<boolean>(() => !loadTutorialSeen());
  const [snapshot, setSnapshot] = useState<GameSnapshot>(() => ({
    status: 'TITLE_MENU',
    score: 0,
    highScore: loadHighScore(),
    isNewRecord: false,
    level: 1,
    length: 3,
    applesEaten: 0,
    bonusActive: false,
    bonusProgress: 0,
    endReason: null,
  }));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const initialHighScore = loadHighScore();
    const engine = new SnakeEngine(canvas, loadSettings(), initialHighScore, {
      onSnapshot: (next) => {
        if (next.score > prevScoreRef.current && next.status === 'PLAYING') {
          setScorePopKey((k) => k + 1);
        }
        prevScoreRef.current = next.score;
        setSnapshot(next);
      },
      onHighScoreChange: (best) => {
        try {
          localStorage.setItem(STORAGE_HIGH_SCORE_KEY, String(best));
        } catch {
          // Ignore storage quota issues
        }
      },
      onImpact: () => {
        if (shakeTimerRef.current !== null) {
          window.clearTimeout(shakeTimerRef.current);
        }
        setIsShaking(true);
        shakeTimerRef.current = window.setTimeout(() => {
          setIsShaking(false);
          shakeTimerRef.current = null;
        }, 250);
      },
    });

    engineRef.current = engine;
    engine.startLoop();

    return () => {
      if (shakeTimerRef.current !== null) {
        window.clearTimeout(shakeTimerRef.current);
        shakeTimerRef.current = null;
      }
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.updateSettings(settings);
    document.documentElement.lang = settings.language;
    document.documentElement.dir = getLanguageDir(settings.language);
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota issues
    }
  }, [settings]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInteractive =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA');
      if (isInteractive) return;

      const key = e.key.toLowerCase();
      const engine = engineRef.current;
      if (!engine) return;

      if (key === 'escape') {
        if (tutorialOpen) {
          e.preventDefault();
          closeTutorial(false);
          return;
        }
        if (settingsOpen) {
          e.preventDefault();
          setSettingsOpen(false);
          return;
        }
      }

      if (settingsOpen || tutorialOpen) return;

      let dir: Direction | null = null;
      if (key === 'arrowup' || key === 'w' || key === 'z') dir = 'UP';
      else if (key === 'arrowdown' || key === 's') dir = 'DOWN';
      else if (key === 'arrowleft' || key === 'a' || key === 'q') dir = 'LEFT';
      else if (key === 'arrowright' || key === 'd') dir = 'RIGHT';

      if (dir) {
        e.preventDefault();
        engine.queueDirection(dir);
        return;
      }

      if (key === ' ' || key === 'p') {
        e.preventDefault();
        if (snapshot.status === 'PLAYING' || snapshot.status === 'PAUSED') {
          engine.togglePause();
        } else {
          engine.startGame();
        }
        return;
      }

      if (key === 'enter') {
        if (snapshot.status === 'TITLE_MENU' || snapshot.status === 'GAME_OVER') {
          e.preventDefault();
          engine.startGame();
        } else if (snapshot.status === 'PAUSED') {
          e.preventDefault();
          engine.togglePause();
        }
        return;
      }

      if (key === 'm') {
        e.preventDefault();
        setSettings((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
        return;
      }

      if (key === 'n') {
        e.preventDefault();
        setSettings((prev) => ({ ...prev, musicEnabled: !prev.musicEnabled }));
      }
    };

    window.addEventListener('keydown', handleKeyDown, { passive: false });
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [snapshot.status, settingsOpen, tutorialOpen]);

  useEffect(() => {
    const handleResize = () => {
      engineRef.current?.handleResize();
      setDeviceKind(detectDeviceKind());
    };
    const handleVisibilityChange = () => {
      if (document.hidden) {
        engineRef.current?.pauseIfPlaying();
      }
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const handleDirection = (dir: Direction) => {
    engineRef.current?.queueDirection(dir);
  };

  // Mouse click-to-steer on PC (left click directly steers toward pointer)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (settingsOpen || tutorialOpen) return;
    if (snapshot.status !== 'PLAYING') return;
    if (e.pointerType === 'mouse' && e.button === 0) {
      engineRef.current?.steerTowardClientPoint(e.clientX, e.clientY);
    }
  };

  // Touch swipe + clean tap-to-steer on mobile & tablet
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (settingsOpen || tutorialOpen || e.touches.length !== 1) return;
    didSwipeRef.current = false;
    touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (settingsOpen || tutorialOpen) return;
    const start = touchStartRef.current;
    if (!start || e.touches.length !== 1) return;

    const currentX = e.touches[0].clientX;
    const currentY = e.touches[0].clientY;
    const dx = currentX - start.x;
    const dy = currentY - start.y;
    const threshold = 24;

    if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;

    didSwipeRef.current = true;
    if (Math.abs(dx) > Math.abs(dy)) {
      handleDirection(dx > 0 ? 'RIGHT' : 'LEFT');
    } else {
      handleDirection(dy > 0 ? 'DOWN' : 'UP');
    }
    touchStartRef.current = { x: currentX, y: currentY };
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const wasSwipe = didSwipeRef.current;
    touchStartRef.current = null;
    didSwipeRef.current = false;

    if (settingsOpen || tutorialOpen || snapshot.status !== 'PLAYING') return;
    if (!wasSwipe && e.changedTouches.length === 1) {
      const touch = e.changedTouches[0];
      engineRef.current?.steerTowardClientPoint(touch.clientX, touch.clientY);
    }
  };

  const updateSpeed = (speed: SpeedPreset) => setSettings((prev) => ({ ...prev, speed }));
  const updateWalls = (walls: WallMode) => setSettings((prev) => ({ ...prev, walls }));
  const updatePalette = (palette: PaletteId) => setSettings((prev) => ({ ...prev, palette }));
  const updateLanguage = (language: LanguageId) => setSettings((prev) => ({ ...prev, language }));
  const updateControlMode = (controlMode: ControlMode) =>
    setSettings((prev) => ({ ...prev, controlMode }));
  const toggleSound = () =>
    setSettings((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  const toggleMusic = () =>
    setSettings((prev) => ({ ...prev, musicEnabled: !prev.musicEnabled }));
  const toggleScanlines = () =>
    setSettings((prev) => ({ ...prev, scanlinesEnabled: !prev.scanlinesEnabled }));

  const openSettingsPanel = () => {
    engineRef.current?.pauseIfPlaying();
    setSettingsOpen(true);
  };

  const openTutorial = (fromTitle = false) => {
    engineRef.current?.pauseIfPlaying();
    setSettingsOpen(false);
    setTutorialFromTitle(fromTitle);
    setTutorialOpen(true);
  };

  const closeTutorial = (startPlaying = false) => {
    try {
      localStorage.setItem(STORAGE_TUTORIAL_KEY, '1');
    } catch {
      // Ignore storage quota issues
    }
    setTutorialOpen(false);
    if (startPlaying) {
      engineRef.current?.startGame();
    }
  };

  const theme = PALETTE_CLASSES[settings.palette];
  const tr = TRANSLATIONS[settings.language];
  const isPlaying = snapshot.status === 'PLAYING';
  const isPaused = snapshot.status === 'PAUSED';
  const isGameOver = snapshot.status === 'GAME_OVER';
  const isTitle = snapshot.status === 'TITLE_MENU';

  // Auto mode: D-Pad shown on tablets by default; Tap/Click-to-steer on mobile & PC
  const showDPad =
    settings.controlMode === 'dpad' ||
    (settings.controlMode === 'auto' && deviceKind === 'tablet');

  const activeControlSummary =
    deviceKind === 'mobile'
      ? tr.controlSummaryMobile
      : deviceKind === 'tablet'
        ? tr.controlSummaryTablet
        : tr.controlSummaryDesktop;

  const speedLabels: Record<SpeedPreset, string> = {
    slow: tr.speedSlow,
    normal: tr.speedNormal,
    fast: tr.speedFast,
  };

  const controlLabels: Record<ControlMode, string> = {
    auto: tr.controlAuto,
    tap: tr.controlTap,
    dpad: tr.controlDpad,
  };

  return (
    <div
      className={`fixed inset-0 h-dvh w-dvw overflow-hidden select-none transition-colors duration-200 ${theme.root}`}
    >
      {/* Full-screen Game Canvas Stage */}
      <div
        className={`relative h-full w-full touch-none ${isShaking ? 'animate-shake' : ''}`}
        onPointerDown={handlePointerDown}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={() => {
          touchStartRef.current = null;
          didSwipeRef.current = false;
        }}
      >
        <canvas
          ref={canvasRef}
          className="pixel-canvas block h-full w-full"
          aria-label={tr.canvasLabel}
        />

        {settings.scanlinesEnabled && (
          <div
            aria-hidden="true"
            className="lcd-scanlines pointer-events-none absolute inset-0"
          />
        )}
      </div>

      {/* Integrated Translucent Top HUD Strip (locked LTR so controls never jump on RTL switch) */}
      <header
        dir="ltr"
        className="hud-top-safe pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-2 pb-2"
      >
        <div
          className={`pointer-events-auto flex items-baseline gap-3 sm:gap-5 rounded-lg border px-3 py-1.5 backdrop-blur-[3px] ${theme.hudSurface}`}
        >
          <div className="flex items-baseline gap-1.5 leading-none">
            <span className={`font-pixel text-[11px] font-semibold tracking-wider ${theme.muted}`}>
              {tr.score}
            </span>
            <span
              key={scorePopKey}
              className={`font-mono text-lg sm:text-xl font-bold tabular-nums origin-left ${
                scorePopKey > 0 ? 'animate-score-pop' : ''
              }`}
            >
              {String(snapshot.score).padStart(4, '0')}
            </span>
          </div>

          <span className={`h-3.5 w-px self-center border-l ${theme.divider}`} aria-hidden="true" />

          <div className="flex items-baseline gap-1.5 leading-none">
            <span className={`font-pixel text-[11px] font-semibold tracking-wider ${theme.muted}`}>
              {tr.record}
            </span>
            <span className="font-mono text-sm sm:text-base font-bold tabular-nums">
              {String(snapshot.highScore).padStart(4, '0')}
            </span>
          </div>

          <div className="hidden sm:flex items-baseline gap-1.5 leading-none">
            <span className={`h-3.5 w-px self-center border-l mr-2 ${theme.divider}`} aria-hidden="true" />
            <span className={`font-pixel text-[11px] font-semibold tracking-wider ${theme.muted}`}>
              {tr.levelShort}
            </span>
            <span className="font-mono text-sm sm:text-base font-bold tabular-nums">
              {snapshot.level}
            </span>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5">
          {(isPlaying || isPaused) && (
            <button
              type="button"
              onClick={() => engineRef.current?.togglePause()}
              title={isPaused ? tr.resume : tr.pause}
              aria-label={isPaused ? tr.resume : tr.pause}
              className={`inline-flex h-10 w-10 items-center justify-center rounded-lg border backdrop-blur-[3px] transition-colors ${theme.hudBtn}`}
            >
              {isPaused ? (
                <Play className="h-4 w-4 fill-current" />
              ) : (
                <Pause className="h-4 w-4" />
              )}
            </button>
          )}

          {!isTitle && (
            <button
              type="button"
              onClick={() => engineRef.current?.startGame()}
              title={tr.replay}
              aria-label={tr.replay}
              className={`inline-flex h-10 w-10 items-center justify-center rounded-lg border backdrop-blur-[3px] transition-colors ${theme.hudBtn}`}
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          )}

          <button
            type="button"
            onClick={toggleMusic}
            title={settings.musicEnabled ? tr.muteMusic : tr.unmuteMusic}
            aria-label={settings.musicEnabled ? tr.muteMusic : tr.unmuteMusic}
            aria-pressed={settings.musicEnabled}
            className={`relative inline-flex h-10 w-10 items-center justify-center rounded-lg border backdrop-blur-[3px] transition-colors ${theme.hudBtn}`}
          >
            <Music className={`h-4 w-4 ${settings.musicEnabled ? '' : 'opacity-45'}`} />
            {!settings.musicEnabled && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute h-[1.75px] w-5 -rotate-45 rounded-full bg-current opacity-85"
              />
            )}
          </button>

          <button
            type="button"
            onClick={toggleSound}
            title={settings.soundEnabled ? tr.muteSfx : tr.unmuteSfx}
            aria-label={settings.soundEnabled ? tr.muteSfx : tr.unmuteSfx}
            aria-pressed={settings.soundEnabled}
            className={`inline-flex h-10 w-10 items-center justify-center rounded-lg border backdrop-blur-[3px] transition-colors ${theme.hudBtn}`}
          >
            {settings.soundEnabled ? (
              <Volume2 className="h-4 w-4" />
            ) : (
              <VolumeX className="h-4 w-4 opacity-50" />
            )}
          </button>

          <button
            type="button"
            onClick={openSettingsPanel}
            title={tr.settings}
            aria-label={tr.settingsAndControlsAria}
            className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border px-2.5 backdrop-blur-[3px] transition-colors ${theme.hudBtn}`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span className="hidden sm:inline font-pixel text-sm font-semibold whitespace-nowrap">
              {tr.settings}
            </span>
          </button>
        </div>
      </header>

      {/* Translucent Floating Touch D-Pad (shown by default on tablets or when user selects D-Pad) */}
      {showDPad && isPlaying && !settingsOpen && !tutorialOpen && (
        <div
          dir="ltr"
          className="hud-bottom-safe pointer-events-none fixed inset-x-0 bottom-0 z-20 flex justify-center sm:justify-end"
        >
          <div className="pointer-events-auto">
            <DPad
              onDirection={handleDirection}
              palette={settings.palette}
              language={settings.language}
              disabled={!isPlaying}
            />
          </div>
        </div>
      )}

      {/* TITLE_MENU Overlay */}
      {isTitle && !settingsOpen && !tutorialOpen && (
        <div
          className={`fixed inset-0 z-10 flex flex-col items-center justify-center p-6 text-center backdrop-blur-[1px] ${theme.overlayBg}`}
        >
          <h1 className="font-pixel text-6xl sm:text-7xl md:text-8xl font-bold tracking-tight leading-none">
            {tr.gameTitle}
          </h1>
          <p className={`mt-3 max-w-[34ch] text-sm sm:text-base font-medium ${theme.muted}`}>
            {tr.titleSubtitle}
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => engineRef.current?.startGame()}
              className={`inline-flex items-center gap-2.5 rounded-lg px-9 py-3 font-pixel text-xl font-bold transition-transform duration-150 active:scale-95 whitespace-nowrap ${theme.primaryBtn}`}
            >
              <Play className="h-5 w-5 fill-current" />
              {tr.play}
            </button>
            <button
              type="button"
              onClick={() => openTutorial(true)}
              className={`inline-flex items-center gap-2 rounded-lg px-5 py-3 font-pixel text-lg font-bold transition-colors whitespace-nowrap ${theme.secondaryBtn}`}
            >
              <HelpCircle className="h-4 w-4" />
              {tr.tutorial}
            </button>
          </div>
        </div>
      )}

      {/* PAUSED Overlay */}
      {isPaused && !settingsOpen && !tutorialOpen && (
        <div
          className={`fixed inset-0 z-10 flex flex-col items-center justify-center p-6 text-center backdrop-blur-[2px] ${theme.overlayBg}`}
        >
          <h2 className="font-pixel text-5xl sm:text-6xl font-bold leading-none">
            {tr.pause}
          </h2>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => engineRef.current?.togglePause()}
              className={`inline-flex items-center gap-2 rounded-lg px-7 py-3 font-pixel text-lg font-bold transition-transform duration-150 active:scale-95 whitespace-nowrap ${theme.primaryBtn}`}
            >
              <Play className="h-4 w-4 fill-current" />
              {tr.resume}
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.startGame()}
              className={`inline-flex items-center gap-2 rounded-lg px-6 py-3 font-pixel text-lg font-bold transition-colors whitespace-nowrap ${theme.secondaryBtn}`}
            >
              <RotateCcw className="h-4 w-4" />
              {tr.replay}
            </button>
            <button
              type="button"
              onClick={() => openTutorial(false)}
              className={`inline-flex items-center gap-2 rounded-lg px-5 py-3 font-pixel text-lg font-bold transition-colors whitespace-nowrap ${theme.secondaryBtn}`}
            >
              <HelpCircle className="h-4 w-4" />
              {tr.tutorial}
            </button>
          </div>
        </div>
      )}

      {/* GAME_OVER Overlay */}
      {isGameOver && !settingsOpen && !tutorialOpen && (
        <div
          className={`fixed inset-0 z-10 flex flex-col items-center justify-center p-6 text-center backdrop-blur-[2px] ${theme.overlayBg}`}
        >
          <h2 className="font-pixel text-5xl sm:text-6xl font-bold leading-none">
            {tr.gameOver}
          </h2>
          <p className={`mt-2 text-sm sm:text-base font-medium ${theme.muted}`}>
            {snapshot.endReason === 'wall' ? tr.hitWall : tr.hitSelf}
          </p>

          <div className="mt-6 flex items-baseline justify-center gap-8 font-mono tabular-nums">
            <div>
              <div className={`text-xs font-medium ${theme.muted}`}>{tr.score}</div>
              <div className="text-4xl sm:text-5xl font-bold">{snapshot.score}</div>
            </div>
            <div className={`h-10 w-px border-l ${theme.divider}`} />
            <div>
              <div className={`text-xs font-medium ${theme.muted}`}>{tr.apples}</div>
              <div className="text-4xl sm:text-5xl font-bold">{snapshot.applesEaten}</div>
            </div>
          </div>

          {snapshot.isNewRecord && (
            <div className="mt-4 inline-flex items-center gap-1.5 font-pixel text-base font-bold">
              <Trophy className="h-4 w-4" />
              {tr.newRecord}
            </div>
          )}

          <button
            type="button"
            onClick={() => engineRef.current?.startGame()}
            className={`mt-7 inline-flex items-center gap-2 rounded-lg px-9 py-3 font-pixel text-xl font-bold transition-transform duration-150 active:scale-95 whitespace-nowrap ${theme.primaryBtn}`}
          >
            <RotateCcw className="h-4 w-4" />
            {tr.replay}
          </button>
        </div>
      )}

      {/* First-time / Replayable Tutorial Overlay (starts with Language step) */}
      {tutorialOpen && (
        <TutorialOverlay
          palette={settings.palette}
          deviceKind={deviceKind}
          language={settings.language}
          onLanguageChange={updateLanguage}
          showStartButton={tutorialFromTitle && isTitle}
          onClose={(start) => closeTutorial(Boolean(start))}
        />
      )}

      {/* Unified Slide-Over Settings & Controls Panel */}
      {settingsOpen && (
        <div
          className="fixed inset-0 z-40 flex items-end sm:items-stretch sm:justify-end bg-black/35 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={tr.settingsAndControlsAria}
          onClick={() => setSettingsOpen(false)}
        >
          <aside
            className={`w-full sm:w-[348px] max-h-[88dvh] sm:max-h-full overflow-y-auto rounded-t-2xl sm:rounded-none sm:border-l border-t sm:border-t-0 p-5 sm:p-6 shadow-2xl backdrop-blur-md flex flex-col gap-5 ${theme.panelBg}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-pixel text-2xl font-bold leading-none">
                {tr.settings}
              </h2>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                aria-label={tr.closeSettings}
                className={`inline-flex h-10 w-10 items-center justify-center rounded-lg border transition-colors ${theme.hudBtn}`}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Speed & FPS */}
            <div className="flex flex-col gap-2">
              <div className="flex items-baseline justify-between text-xs font-medium">
                <span>{tr.speed}</span>
                <span className={`font-mono tabular-nums ${theme.muted}`} dir="ltr">
                  {SPEED_CONFIG[settings.speed].targetFps} FPS
                </span>
              </div>
              <div
                className={`grid grid-cols-3 gap-1 rounded-lg border p-1 ${theme.segmentBg}`}
                role="radiogroup"
                aria-label={tr.speedAria}
              >
                {SPEED_OPTIONS.map((preset) => {
                  const active = settings.speed === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => updateSpeed(preset)}
                      className={`rounded-md px-2.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                        active ? theme.segmentActive : theme.segmentIdle
                      }`}
                    >
                      {speedLabels[preset]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Walls */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-medium">{tr.walls}</span>
              <div
                className={`grid grid-cols-2 gap-1 rounded-lg border p-1 ${theme.segmentBg}`}
                role="radiogroup"
                aria-label={tr.wallsAria}
              >
                {(
                  [
                    { id: 'solid', label: tr.wallsSolid },
                    { id: 'wrap', label: tr.wallsWrap },
                  ] as const
                ).map((opt) => {
                  const active = settings.walls === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => updateWalls(opt.id)}
                      className={`rounded-md px-2.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                        active ? theme.segmentActive : theme.segmentIdle
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Control Style */}
            <div className="flex flex-col gap-2">
              <div className="flex items-baseline justify-between gap-2 text-xs font-medium">
                <span>{tr.controls}</span>
                <span className={`truncate text-[11px] ${theme.muted}`}>
                  {settings.controlMode === 'auto'
                    ? activeControlSummary
                    : settings.controlMode === 'dpad'
                      ? tr.controlSummaryDpad
                      : tr.controlSummaryTap}
                </span>
              </div>
              <div
                className={`grid grid-cols-3 gap-1 rounded-lg border p-1 ${theme.segmentBg}`}
                role="radiogroup"
                aria-label={tr.controlsAria}
              >
                {CONTROL_OPTIONS.map((opt) => {
                  const active = settings.controlMode === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => updateControlMode(opt)}
                      className={`rounded-md px-2 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                        active ? theme.segmentActive : theme.segmentIdle
                      }`}
                    >
                      {controlLabels[opt]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Language Picker (10 major global languages) */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-medium">{tr.language}</span>
              <div
                className="grid grid-cols-2 gap-1.5"
                role="radiogroup"
                aria-label={tr.languageAria}
              >
                {LANGUAGE_LIST.map((lang) => {
                  const active = settings.language === lang.id;
                  return (
                    <button
                      key={lang.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      lang={lang.id}
                      dir={lang.dir}
                      onClick={() => updateLanguage(lang.id)}
                      className={`flex items-center justify-between gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors ${
                        active
                          ? `${theme.segmentActive} border-transparent`
                          : `${theme.segmentBg} ${theme.segmentIdle}`
                      }`}
                    >
                      <span className="truncate">{lang.nativeName}</span>
                      {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Screen Palette (6 retro themes) */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-medium">{tr.themes}</span>
              <div
                className="grid grid-cols-3 gap-1.5"
                role="radiogroup"
                aria-label={tr.themesAria}
              >
                {PALETTE_ORDER.map((pid) => {
                  const palCls = PALETTE_CLASSES[pid];
                  const active = settings.palette === pid;
                  return (
                    <button
                      key={pid}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => updatePalette(pid)}
                      className={`flex flex-col items-center gap-1.5 rounded-lg border px-2 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                        active
                          ? `${theme.segmentActive} border-transparent`
                          : `${theme.segmentBg} ${theme.segmentIdle}`
                      }`}
                    >
                      <span
                        className={`flex h-4 w-7 items-center justify-center rounded-sm border ${palCls.swatch}`}
                      >
                        <span className={`h-1.5 w-3 rounded-[1px] ${palCls.swatchDot}`} />
                      </span>
                      <span>{tr.themeNames[pid]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Audio & Visual Toggles */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-medium">{tr.audioAndDisplay}</span>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  aria-pressed={settings.musicEnabled}
                  onClick={toggleMusic}
                  className={`rounded-lg border px-1.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    settings.musicEnabled
                      ? `${theme.segmentActive} border-transparent`
                      : `${theme.segmentBg} ${theme.segmentIdle}`
                  }`}
                >
                  {tr.music} {settings.musicEnabled ? tr.on : tr.off}
                </button>
                <button
                  type="button"
                  aria-pressed={settings.soundEnabled}
                  onClick={toggleSound}
                  className={`rounded-lg border px-1.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    settings.soundEnabled
                      ? `${theme.segmentActive} border-transparent`
                      : `${theme.segmentBg} ${theme.segmentIdle}`
                  }`}
                >
                  {tr.sfx} {settings.soundEnabled ? tr.on : tr.off}
                </button>
                <button
                  type="button"
                  aria-pressed={settings.scanlinesEnabled}
                  onClick={toggleScanlines}
                  className={`rounded-lg border px-1.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    settings.scanlinesEnabled
                      ? `${theme.segmentActive} border-transparent`
                      : `${theme.segmentBg} ${theme.segmentIdle}`
                  }`}
                >
                  {tr.scanlines} {settings.scanlinesEnabled ? tr.on : tr.off}
                </button>
              </div>
            </div>

            {/* Replay Tutorial Button */}
            <button
              type="button"
              onClick={() => openTutorial(false)}
              className={`w-full inline-flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition-colors ${theme.secondaryBtn}`}
            >
              <HelpCircle className="h-4 w-4" />
              {tr.replayTutorial}
            </button>

            <div className={`border-t pt-4 flex flex-col gap-1.5 text-xs ${theme.divider} ${theme.muted}`}>
              <p>{tr.controlsHelpDesktop}</p>
              <p>{tr.controlsHelpTouch}</p>
            </div>

            {snapshot.highScore > 0 && (
              <div className={`border-t pt-4 flex items-center justify-between text-xs ${theme.divider}`}>
                <span className="font-mono tabular-nums">
                  {tr.recordLabel}{settings.language === 'fr' ? ' :' : ':'} {snapshot.highScore}
                </span>
                <button
                  type="button"
                  onClick={() => engineRef.current?.resetHighScore()}
                  className="underline underline-offset-2 opacity-80 hover:opacity-100"
                >
                  {tr.resetRecord}
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              className={`mt-auto w-full rounded-lg py-2.5 font-pixel text-base font-bold transition-colors ${theme.primaryBtn}`}
            >
              {tr.close}
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}
