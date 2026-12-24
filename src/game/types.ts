export type GameStatus = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export type SpeedPreset = 'slow' | 'normal' | 'fast';

export type WallMode = 'solid' | 'wrap';

export type PaletteId = 'olive' | 'amber' | 'slate' | 'ocean' | 'phosphor' | 'sepia';

export type ControlMode = 'auto' | 'tap' | 'dpad';

export type DeviceKind = 'desktop' | 'tablet' | 'mobile';

export type LanguageId =
  | 'fr'
  | 'en'
  | 'es'
  | 'zh'
  | 'hi'
  | 'ar'
  | 'pt'
  | 'bn'
  | 'ru'
  | 'ja';

export interface Point {
  x: number;
  y: number;
}

export interface GameSettings {
  speed: SpeedPreset;
  walls: WallMode;
  palette: PaletteId;
  soundEnabled: boolean;
  musicEnabled: boolean;
  scanlinesEnabled: boolean;
  controlMode: ControlMode;
  language: LanguageId;
}

export interface ScreenPalette {
  id: PaletteId;
  label: string;
  screenBg: string;
  screenGrid: string;
  snakeHead: string;
  snakeBody: string;
  snakeScale: string;
  eyeBg: string;
  foodPrimary: string;
  foodHighlight: string;
  foodLeaf: string;
  bonusPrimary: string;
  bonusSecondary: string;
  ink: string;
  inkMuted: string;
  frameBorder: string;
  swatchBg: string;
  swatchInk: string;
  swatchAccent: string;
}

export interface GameSnapshot {
  status: GameStatus;
  score: number;
  highScore: number;
  isNewRecord: boolean;
  level: number;
  length: number;
  applesEaten: number;
  bonusActive: boolean;
  bonusProgress: number; // 0 to 1
  endReason: 'wall' | 'self' | null;
}
