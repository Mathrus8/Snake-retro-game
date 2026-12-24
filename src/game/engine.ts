import { SCREEN_PALETTES, SPEED_CONFIG } from './palettes';
import { retroSound } from './sound';
import type {
  Direction,
  GameSettings,
  GameSnapshot,
  GameStatus,
  Point,
  ScreenPalette,
} from './types';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  life: number;
  maxLife: number;
}

interface TapRipple {
  x: number;
  y: number;
  life: number;
  maxLife: number;
}

const BONUS_DURATION_MS = 6500;
const APPLES_PER_LEVEL = 5;
const APPLES_PER_BONUS = 5;
const MIN_COLS = 12;
const MIN_ROWS = 12;
const TOP_HUD_RESERVE_PX = 56;
const SIDE_EDGE_MARGIN_PX = 8;
const BOTTOM_EDGE_MARGIN_PX = 8;

const OPPOSITE: Record<Direction, Direction> = {
  UP: 'DOWN',
  DOWN: 'UP',
  LEFT: 'RIGHT',
  RIGHT: 'LEFT',
};

const DELTA: Record<Direction, Point> = {
  UP: { x: 0, y: -1 },
  DOWN: { x: 0, y: 1 },
  LEFT: { x: -1, y: 0 },
  RIGHT: { x: 1, y: 0 },
};

function buildDemoPath(cols: number, rows: number): Point[] {
  const path: Point[] = [];
  const left = Math.max(1, Math.floor(cols * 0.14));
  const right = Math.min(cols - 2, Math.floor(cols * 0.86));
  const top = Math.max(1, Math.floor(rows * 0.2));
  const bottom = Math.min(rows - 2, Math.floor(rows * 0.8));

  if (right - left < 4 || bottom - top < 4) {
    return [
      { x: 1, y: 1 },
      { x: 2, y: 1 },
      { x: 2, y: 2 },
      { x: 1, y: 2 },
    ];
  }

  const midY = Math.floor((top + bottom) / 2);
  const topMid = Math.max(top + 1, Math.floor((top + midY) / 2));
  const botMid = Math.min(bottom - 1, Math.floor((midY + bottom) / 2));

  // Neat closed serpentine loop scaled to the whole viewport
  for (let x = left; x <= right; x++) path.push({ x, y: top });
  for (let y = top + 1; y <= topMid; y++) path.push({ x: right, y });
  for (let x = right - 1; x >= left + 2; x--) path.push({ x, y: topMid });
  for (let y = topMid + 1; y <= botMid; y++) path.push({ x: left + 2, y });
  for (let x = left + 3; x <= right; x++) path.push({ x, y: botMid });
  for (let y = botMid + 1; y <= bottom; y++) path.push({ x: right, y });
  for (let x = right - 1; x >= left; x--) path.push({ x, y: bottom });
  for (let y = bottom - 1; y >= top + 1; y--) path.push({ x: left, y });

  return path;
}

export class SnakeEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onSnapshot: (snapshot: GameSnapshot) => void;
  private onHighScoreChange: (highScore: number) => void;
  private onImpact?: () => void;

  private settings: GameSettings;
  private highScore: number;

  // Dynamic full-viewport geometry
  private viewW = 400;
  private viewH = 400;
  private cellSize = 24;
  private cols = 16;
  private rows = 16;
  private offsetX = 0;
  private offsetY = 0;
  private demoPath: Point[] = [];

  private status: GameStatus = 'TITLE_MENU';
  private snake: Point[] = [];
  private prevSnake: Point[] = [];
  private grewLastStep = false;
  private lastRenderAlpha = 1;
  private direction: Direction = 'RIGHT';
  private inputQueue: Direction[] = [];
  private food: Point = { x: 8, y: 8 };
  private bonus: { point: Point; remainingMs: number } | null = null;

  private score = 0;
  private isNewRecord = false;
  private level = 1;
  private applesEaten = 0;
  private endReason: 'wall' | 'self' | null = null;

  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private ripples: TapRipple[] = [];

  private rafId: number | null = null;
  private lastTime = 0;
  private accumulator = 0;
  private renderAccumulator = 0;
  private elapsedMs = 0;
  private demoIndex = 6;
  private demoAccumulator = 0;

  constructor(
    canvas: HTMLCanvasElement,
    settings: GameSettings,
    initialHighScore: number,
    callbacks: {
      onSnapshot: (snapshot: GameSnapshot) => void;
      onHighScoreChange: (highScore: number) => void;
      onImpact?: () => void;
    },
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Failed to initialize 2D canvas context.');
    }
    this.ctx = context;
    this.settings = { ...settings };
    this.highScore = initialHighScore;
    this.onSnapshot = callbacks.onSnapshot;
    this.onHighScoreChange = callbacks.onHighScoreChange;
    this.onImpact = callbacks.onImpact;

    retroSound.setEnabled(settings.soundEnabled);
    retroSound.setMusicEnabled(settings.musicEnabled);
    retroSound.setMusicActive(false);
    this.configureLayout();
    this.initDemoScene();
    this.emitSnapshot();
  }

  private pickCellSize(width: number, height: number): number {
    const shortEdge = Math.min(width, height);
    if (shortEdge < 430) return 24;
    if (shortEdge < 640) return 26;
    if (shortEdge < 850) return 30;
    if (shortEdge < 1050) return 34;
    return 38;
  }

  private configureLayout(): void {
    const rect = this.canvas.getBoundingClientRect();
    const viewW = Math.max(280, Math.round(rect.width || window.innerWidth));
    const viewH = Math.max(280, Math.round(rect.height || window.innerHeight));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.viewW = viewW;
    this.viewH = viewH;

    this.canvas.width = Math.round(viewW * dpr);
    this.canvas.height = Math.round(viewH * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = false;

    const topReserve = this.getTopSafeReserve();
    const bottomReserve = this.getBottomSafeReserve();
    const leftReserve = this.getSideSafeReserve('left');
    const rightReserve = this.getSideSafeReserve('right');

    const availW = Math.max(200, viewW - leftReserve - rightReserve - SIDE_EDGE_MARGIN_PX * 2);
    const availH = Math.max(200, viewH - topReserve - bottomReserve - BOTTOM_EDGE_MARGIN_PX);

    let cell = this.pickCellSize(viewW, viewH);
    let cols = Math.floor(availW / cell);
    let rows = Math.floor(availH / cell);

    if (cols < MIN_COLS || rows < MIN_ROWS) {
      cell = Math.max(
        14,
        Math.floor(Math.min(availW / MIN_COLS, availH / MIN_ROWS)),
      );
      cols = Math.max(MIN_COLS, Math.floor(availW / cell));
      rows = Math.max(MIN_ROWS, Math.floor(availH / cell));
    }

    this.cellSize = cell;
    this.cols = cols;
    this.rows = rows;

    const boardW = cols * cell;
    const boardH = rows * cell;
    this.offsetX = Math.floor(leftReserve + (viewW - leftReserve - rightReserve - boardW) / 2);
    this.offsetY = Math.floor(topReserve + (viewH - topReserve - bottomReserve - boardH) / 2);

    this.demoPath = buildDemoPath(cols, rows);
  }

  private getCssInset(prop: string): number {
    if (typeof window === 'undefined') return 0;
    const raw = getComputedStyle(this.canvas).getPropertyValue(prop);
    const parsed = parseFloat(raw);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  private getTopSafeReserve(): number {
    return TOP_HUD_RESERVE_PX + this.getCssInset('--safe-top');
  }

  private getBottomSafeReserve(): number {
    return this.getCssInset('--safe-bottom');
  }

  private getSideSafeReserve(side: 'left' | 'right'): number {
    return this.getCssInset(side === 'left' ? '--safe-left' : '--safe-right');
  }

  handleResize(): void {
    const prevCols = this.cols;
    const prevRows = this.rows;
    const prevW = this.viewW;
    const prevH = this.viewH;

    this.configureLayout();

    if (this.viewW === prevW && this.viewH === prevH) return;

    if (this.status === 'TITLE_MENU') {
      this.demoIndex = this.demoIndex % Math.max(1, this.demoPath.length);
      this.initDemoScene();
    } else if (prevCols !== this.cols || prevRows !== this.rows) {
      // Shift active snake inward cleanly on shrink to avoid stacked segments / instant self-collision
      const outOfBounds = this.snake.some(
        (s) => s.x < 0 || s.x >= this.cols || s.y < 0 || s.y >= this.rows,
      );
      if (outOfBounds && this.snake.length > 0) {
        let minX = Infinity;
        let maxX = -Infinity;
        let minY = Infinity;
        let maxY = -Infinity;
        for (const s of this.snake) {
          if (s.x < minX) minX = s.x;
          if (s.x > maxX) maxX = s.x;
          if (s.y < minY) minY = s.y;
          if (s.y > maxY) maxY = s.y;
        }
        const spanW = maxX - minX + 1;
        const spanH = maxY - minY + 1;
        if (spanW <= this.cols && spanH <= this.rows) {
          let shiftX = 0;
          let shiftY = 0;
          if (maxX >= this.cols) shiftX = this.cols - 1 - maxX;
          else if (minX < 0) shiftX = -minX;
          if (maxY >= this.rows) shiftY = this.rows - 1 - maxY;
          else if (minY < 0) shiftY = -minY;

          const shiftPt = (pt: Point): Point => ({ x: pt.x + shiftX, y: pt.y + shiftY });
          this.snake = this.snake.map(shiftPt);
          this.prevSnake = this.prevSnake.map(shiftPt);
        } else {
          const clampPt = (pt: Point): Point => ({
            x: Math.max(0, Math.min(this.cols - 1, pt.x)),
            y: Math.max(0, Math.min(this.rows - 1, pt.y)),
          });
          // Deduplicate any overlapping tail segments when the new viewport is smaller than the snake
          const seen = new Set<string>();
          const safeSnake: Point[] = [];
          for (const seg of this.snake) {
            const clamped = clampPt(seg);
            const key = `${clamped.x},${clamped.y}`;
            if (!seen.has(key)) {
              seen.add(key);
              safeSnake.push(clamped);
            }
          }
          this.snake = safeSnake.length > 0 ? safeSnake : [{ x: 0, y: 0 }];
          this.prevSnake = this.snake.map((s) => ({ ...s }));
        }
        this.lastRenderAlpha = 1;
        this.pauseIfPlaying();
      }
      if (this.food.x >= this.cols || this.food.y >= this.rows) {
        const nextFood = this.spawnEmptyCell();
        if (nextFood) this.food = nextFood;
      }
      if (
        this.bonus &&
        (this.bonus.point.x >= this.cols || this.bonus.point.y >= this.rows)
      ) {
        const nextBonus = this.spawnEmptyCell();
        this.bonus = nextBonus ? { ...this.bonus, point: nextBonus } : null;
      }
    }

    this.render();
  }

  private initDemoScene(): void {
    const pathLen = this.demoPath.length;
    this.snake = [];
    this.prevSnake = [];
    const segCount = Math.min(8, Math.max(4, Math.floor(pathLen / 8)));
    for (let i = 0; i < segCount; i++) {
      const idx = (this.demoIndex - i + pathLen) % pathLen;
      const prevIdx = (this.demoIndex - 1 - i + pathLen) % pathLen;
      this.snake.push({ ...this.demoPath[idx] });
      this.prevSnake.push({ ...this.demoPath[prevIdx] });
    }
    this.direction = this.computeDirection(this.snake[1], this.snake[0]);
    this.grewLastStep = false;
    this.demoAccumulator = 0;
    this.food = {
      x: Math.floor(this.cols / 2),
      y: Math.floor(this.rows / 2),
    };
    this.bonus = null;
    this.particles = [];
    this.floatingTexts = [];
  }

  private computeDirection(from: Point, to: Point): Direction {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    if (dx === 1 || dx < -1) return 'RIGHT';
    if (dx === -1 || dx > 1) return 'LEFT';
    if (dy === 1 || dy < -1) return 'DOWN';
    return 'UP';
  }

  startLoop(): void {
    if (this.rafId !== null) return;
    this.lastTime = performance.now();
    this.renderAccumulator = 0;
    this.render();
    const tick = (now: number) => {
      const rawDt = now - this.lastTime;
      const dt = Math.min(rawDt, 100);
      this.lastTime = now;

      this.update(dt);
      const targetFps = SPEED_CONFIG[this.settings.speed].targetFps;
      const intervalMs = 1000 / targetFps;
      this.renderAccumulator += dt;
      // 1ms tolerance avoids minor rAF jitter skipping a v-blank on 60 Hz panels
      if (this.renderAccumulator + 1 >= intervalMs) {
        this.renderAccumulator =
          targetFps >= 60 ? 0 : Math.max(0, this.renderAccumulator - intervalMs);
        this.render();
      }

      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  destroy(): void {
    retroSound.setMusicActive(false);
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  updateSettings(next: GameSettings): void {
    this.settings = { ...next };
    this.renderAccumulator = 0;
    retroSound.setEnabled(next.soundEnabled);
    retroSound.setMusicEnabled(next.musicEnabled);
    this.render();
  }

  resetHighScore(): void {
    this.highScore = 0;
    this.isNewRecord = false;
    this.onHighScoreChange(0);
    this.emitSnapshot();
  }

  startGame(): void {
    this.configureLayout();
    const startX = Math.max(4, Math.floor(this.cols * 0.3));
    const startY = Math.floor(this.rows * 0.5);

    this.status = 'PLAYING';
    this.snake = [
      { x: startX, y: startY },
      { x: startX - 1, y: startY },
      { x: startX - 2, y: startY },
    ];
    this.prevSnake = [
      { x: startX - 1, y: startY },
      { x: startX - 2, y: startY },
      { x: Math.max(0, startX - 3), y: startY },
    ];
    this.grewLastStep = false;
    this.lastRenderAlpha = 0;
    this.direction = 'RIGHT';
    this.inputQueue = [];
    this.score = 0;
    this.isNewRecord = false;
    this.level = 1;
    this.applesEaten = 0;
    this.endReason = null;
    this.bonus = null;
    this.particles = [];
    this.floatingTexts = [];
    this.ripples = [];
    this.accumulator = 0;
    this.food = this.spawnEmptyCell() ?? { x: Math.min(this.cols - 1, startX + 3), y: startY };

    retroSound.setMusicTempoByLevel(1);
    retroSound.resetMusicPhrase();
    retroSound.setMusicActive(true);
    retroSound.playStart();
    this.emitSnapshot();
    this.render();
  }

  pauseIfPlaying(): void {
    if (this.status === 'PLAYING') {
      this.status = 'PAUSED';
      retroSound.setMusicActive(false);
      this.emitSnapshot();
      this.render();
    }
  }

  togglePause(): void {
    if (this.status === 'PLAYING') {
      this.status = 'PAUSED';
      retroSound.setMusicActive(false);
      retroSound.playPause();
      this.emitSnapshot();
      this.render();
    } else if (this.status === 'PAUSED') {
      this.status = 'PLAYING';
      this.lastTime = performance.now();
      retroSound.setMusicActive(true);
      retroSound.playResume();
      this.emitSnapshot();
      this.render();
    }
  }

  returnToTitle(): void {
    this.status = 'TITLE_MENU';
    retroSound.setMusicActive(false);
    this.endReason = null;
    this.bonus = null;
    this.particles = [];
    this.floatingTexts = [];
    this.initDemoScene();
    this.emitSnapshot();
    this.render();
  }

  queueDirection(dir: Direction): void {
    if (this.status !== 'PLAYING') return;

    const reference =
      this.inputQueue.length > 0
        ? this.inputQueue[this.inputQueue.length - 1]
        : this.direction;

    if (dir === reference || dir === OPPOSITE[reference]) return;

    if (this.inputQueue.length < 2) {
      this.inputQueue.push(dir);
    } else {
      this.inputQueue[1] = dir;
    }
  }

  /**
   * Steers the snake smoothly toward a screen-space click or tap position.
   * Used for mouse click-to-steer on PC and tap-to-steer on mobile/tablet.
   */
  steerTowardClientPoint(clientX: number, clientY: number): void {
    if (this.status !== 'PLAYING' || this.snake.length === 0) return;

    const rect = this.canvas.getBoundingClientRect();
    const localX = clientX - rect.left;
    const localY = clientY - rect.top;

    // Show crisp pixel tap feedback right where the user clicked/tapped
    this.ripples.push({
      x: localX,
      y: localY,
      life: 260,
      maxLife: 260,
    });

    const head = this.snake[0];
    const headX = this.offsetX + head.x * this.cellSize + this.cellSize / 2;
    const headY = this.offsetY + head.y * this.cellSize + this.cellSize / 2;

    const dx = localX - headX;
    const dy = localY - headY;
    if (Math.hypot(dx, dy) < this.cellSize * 0.35) return;

    const currentDir =
      this.inputQueue.length > 0
        ? this.inputQueue[this.inputQueue.length - 1]
        : this.direction;

    const horizDir: Direction = dx >= 0 ? 'RIGHT' : 'LEFT';
    const vertDir: Direction = dy >= 0 ? 'DOWN' : 'UP';
    const primary: Direction = Math.abs(dx) >= Math.abs(dy) ? horizDir : vertDir;
    const secondary: Direction = Math.abs(dx) >= Math.abs(dy) ? vertDir : horizDir;

    if (primary !== OPPOSITE[currentDir]) {
      this.queueDirection(primary);
    } else if (secondary !== OPPOSITE[currentDir]) {
      this.queueDirection(secondary);
    }
  }

  private getCurrentStepMs(): number {
    const preset = SPEED_CONFIG[this.settings.speed];
    const reduction = (this.level - 1) * preset.stepMs;
    return Math.max(preset.minMs, preset.baseMs - reduction);
  }

  private update(dt: number): void {
    this.elapsedMs += dt;
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      this.ripples[i].life -= dt;
      if (this.ripples[i].life <= 0) {
        this.ripples.splice(i, 1);
      }
    }

    if (this.status === 'TITLE_MENU') {
      const demoStepMs = 175;
      this.demoAccumulator += dt;
      while (this.demoAccumulator >= demoStepMs && this.demoPath.length > 0) {
        this.demoAccumulator -= demoStepMs;
        this.prevSnake = this.snake.map((s) => ({ ...s }));
        this.demoIndex = (this.demoIndex + 1) % this.demoPath.length;
        const head = { ...this.demoPath[this.demoIndex] };
        const prevHead = this.snake[0];
        this.direction = this.computeDirection(prevHead, head);
        this.snake.unshift(head);
        this.snake.pop();
        this.grewLastStep = false;
        if (head.x === this.food.x && head.y === this.food.y) {
          const nextFood = this.spawnEmptyCell();
          if (nextFood) this.food = nextFood;
        }
      }
      this.lastRenderAlpha = Math.max(0, Math.min(1, this.demoAccumulator / demoStepMs));
      return;
    }

    if (this.status !== 'PLAYING') return;

    if (this.bonus) {
      this.bonus.remainingMs -= dt;
      if (this.bonus.remainingMs <= 0) {
        this.bonus = null;
        this.emitSnapshot();
      }
    }

    this.accumulator += dt;
    const stepMs = this.getCurrentStepMs();

    while (this.accumulator >= stepMs && this.status === 'PLAYING') {
      this.accumulator -= stepMs;
      this.stepSimulation();
    }

    if (this.status === 'PLAYING') {
      const nextStepMs = this.getCurrentStepMs();
      this.lastRenderAlpha = Math.max(0, Math.min(1, this.accumulator / nextStepMs));
    }
  }

  private stepSimulation(): void {
    if (this.inputQueue.length > 0) {
      const next = this.inputQueue.shift()!;
      if (next !== OPPOSITE[this.direction]) {
        this.direction = next;
      }
    }

    const head = this.snake[0];
    const move = DELTA[this.direction];
    let nextX = head.x + move.x;
    let nextY = head.y + move.y;

    if (this.settings.walls === 'wrap') {
      nextX = (nextX + this.cols) % this.cols;
      nextY = (nextY + this.rows) % this.rows;
    } else if (nextX < 0 || nextX >= this.cols || nextY < 0 || nextY >= this.rows) {
      this.triggerGameOver('wall', head);
      return;
    }

    const willEatApple = nextX === this.food.x && nextY === this.food.y;
    const willEatBonus =
      this.bonus !== null &&
      nextX === this.bonus.point.x &&
      nextY === this.bonus.point.y;

    const checkLength =
      willEatApple || willEatBonus ? this.snake.length : this.snake.length - 1;
    for (let i = 0; i < checkLength; i++) {
      if (this.snake[i].x === nextX && this.snake[i].y === nextY) {
        this.triggerGameOver('self', { x: nextX, y: nextY });
        return;
      }
    }

    const oldSnake = this.snake.map((s) => ({ ...s }));
    const newHead = { x: nextX, y: nextY };
    this.prevSnake = oldSnake;
    this.grewLastStep = willEatApple || willEatBonus;
    this.snake.unshift(newHead);

    const palette = this.getPalette();

    if (willEatApple) {
      this.applesEaten += 1;
      const gained = SPEED_CONFIG[this.settings.speed].pointsPerApple;
      this.addScore(gained);

      this.spawnBurst(newHead, palette.foodPrimary, 7);
      this.spawnFloatingText(newHead, `+${gained}`);
      retroSound.playEat(this.applesEaten % 10);

      const newLevel = Math.floor(this.applesEaten / APPLES_PER_LEVEL) + 1;
      if (newLevel > this.level) {
        this.level = newLevel;
        retroSound.setMusicTempoByLevel(this.level);
        retroSound.playLevelUp();
      }

      if (this.applesEaten % APPLES_PER_BONUS === 0 && !this.bonus) {
        const bonusCell = this.spawnEmptyCell(new Set([`${newHead.x},${newHead.y}`]));
        if (bonusCell) {
          this.bonus = {
            point: bonusCell,
            remainingMs: BONUS_DURATION_MS,
          };
        }
      }

      const nextFood = this.spawnEmptyCell();
      if (nextFood) {
        this.food = nextFood;
      }
      this.emitSnapshot();
    } else if (willEatBonus && this.bonus) {
      const gained = SPEED_CONFIG[this.settings.speed].pointsPerApple * 3;
      this.addScore(gained);
      this.spawnBurst(newHead, palette.bonusPrimary, 12);
      this.spawnFloatingText(newHead, `+${gained}`);
      retroSound.playBonus();
      this.bonus = null;
      this.emitSnapshot();
    } else {
      this.snake.pop();
    }
  }

  private addScore(points: number): void {
    this.score += points;
    if (this.score > this.highScore) {
      this.highScore = this.score;
      this.isNewRecord = true;
      this.onHighScoreChange(this.highScore);
    }
  }

  private triggerGameOver(reason: 'wall' | 'self', point: Point): void {
    this.status = 'GAME_OVER';
    this.endReason = reason;
    this.lastRenderAlpha = 1;
    this.bonus = null;
    const palette = this.getPalette();
    this.spawnBurst(point, palette.snakeHead, 16);
    retroSound.setMusicActive(false);
    retroSound.playGameOver();
    this.onImpact?.();
    this.emitSnapshot();
    this.render();
  }

  private spawnEmptyCell(extraBlocked?: Set<string>): Point | null {
    const occupied = new Set<string>(extraBlocked);
    for (const seg of this.snake) {
      occupied.add(`${seg.x},${seg.y}`);
    }
    if (this.bonus) {
      occupied.add(`${this.bonus.point.x},${this.bonus.point.y}`);
    }
    if (this.food) {
      occupied.add(`${this.food.x},${this.food.y}`);
    }

    const free: Point[] = [];
    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < this.cols; x++) {
        if (!occupied.has(`${x},${y}`)) {
          free.push({ x, y });
        }
      }
    }

    if (free.length === 0) {
      return null;
    }
    return free[Math.floor(Math.random() * free.length)];
  }

  private spawnBurst(cell: Point, color: string, count: number): void {
    const cx = cell.x * this.cellSize + this.cellSize / 2;
    const cy = cell.y * this.cellSize + this.cellSize / 2;
    const u = this.cellSize / 20;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const speed = (48 + Math.random() * 88) * u;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 320 + Math.random() * 140,
        maxLife: 460,
        size: Math.max(3, Math.round((Math.random() > 0.45 ? 4.5 : 3) * u)),
        color,
      });
    }
  }

  private spawnFloatingText(cell: Point, text: string): void {
    this.floatingTexts.push({
      x: cell.x * this.cellSize + this.cellSize / 2,
      y: Math.max(16, cell.y * this.cellSize),
      text,
      life: 620,
      maxLife: 620,
    });
  }

  private updateParticles(dt: number): void {
    const sec = dt / 1000;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * sec;
      p.y += p.vy * sec;
      p.vx *= 0.92;
      p.vy *= 0.92;
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  private updateFloatingTexts(dt: number): void {
    const sec = dt / 1000;
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y -= 36 * sec;
      ft.life -= dt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  private getPalette(): ScreenPalette {
    return SCREEN_PALETTES[this.settings.palette];
  }

  private emitSnapshot(): void {
    this.onSnapshot({
      status: this.status,
      score: this.score,
      highScore: this.highScore,
      isNewRecord: this.isNewRecord,
      level: this.level,
      length: this.snake.length,
      applesEaten: this.applesEaten,
      bonusActive: this.bonus !== null,
      bonusProgress: this.bonus
        ? Math.max(0, Math.min(1, this.bonus.remainingMs / BONUS_DURATION_MS))
        : 0,
      endReason: this.endReason,
    });
  }

  private render(): void {
    const ctx = this.ctx;
    const p = this.getPalette();
    const cs = this.cellSize;
    const boardW = this.cols * cs;
    const boardH = this.rows * cs;

    // 1. Edge-to-edge full-screen LCD background
    ctx.fillStyle = p.screenBg;
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    // Subtle full-screen outer margin texture slightly tinted
    ctx.fillStyle = p.screenGrid;
    ctx.globalAlpha = 0.4;
    ctx.fillRect(0, 0, this.viewW, this.viewH);
    ctx.globalAlpha = 1;

    // 2. Playable grid surface
    ctx.fillStyle = p.screenBg;
    ctx.fillRect(this.offsetX, this.offsetY, boardW, boardH);

    // Subtle retro checker cells
    ctx.fillStyle = p.screenGrid;
    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < this.cols; x++) {
        if ((x + y) % 2 === 0) {
          ctx.fillRect(
            this.offsetX + x * cs + 1,
            this.offsetY + y * cs + 1,
            cs - 2,
            cs - 2,
          );
        }
      }
    }

    // Crisp playable area boundary (solid hairline vs dashed wrap hint)
    ctx.save();
    ctx.strokeStyle = p.inkMuted;
    ctx.lineWidth = this.settings.walls === 'wrap' ? 1.5 : 2;
    ctx.globalAlpha = this.settings.walls === 'wrap' ? 0.35 : 0.45;
    if (this.settings.walls === 'wrap') {
      ctx.setLineDash([Math.max(6, cs * 0.35), Math.max(6, cs * 0.35)]);
    }
    ctx.strokeRect(
      this.offsetX + 0.5,
      this.offsetY + 0.5,
      boardW - 1,
      boardH - 1,
    );
    ctx.restore();

    // Clip gameplay sprites strictly inside the playable grid
    ctx.save();
    ctx.beginPath();
    ctx.rect(this.offsetX, this.offsetY, boardW, boardH);
    ctx.clip();
    ctx.translate(this.offsetX, this.offsetY);

    // 3. Apple sprite
    this.drawApple(this.food, p);

    // 4. Bonus star
    if (this.bonus) {
      this.drawBonus(this.bonus.point, this.bonus.remainingMs, p);
    }

    // 5. Smooth interpolated Snake
    this.drawSnake(p, this.lastRenderAlpha);

    // 6. Particles
    for (const part of this.particles) {
      const alpha = Math.max(0, part.life / part.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = part.color;
      ctx.fillRect(
        Math.round(part.x - part.size / 2),
        Math.round(part.y - part.size / 2),
        part.size,
        part.size,
      );
    }
    ctx.globalAlpha = 1;

    // 7. Floating pixel score popups
    if (this.floatingTexts.length > 0) {
      const fontSize = Math.max(13, Math.round(cs * 0.62));
      ctx.font = `700 ${fontSize}px "Pixelify Sans", "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const ft of this.floatingTexts) {
        const alpha = Math.max(0, Math.min(1, (ft.life / ft.maxLife) * 1.4));
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.screenBg;
        ctx.fillText(ft.text, Math.round(ft.x) + 1, Math.round(ft.y) + 1);
        ctx.fillStyle = p.ink;
        ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
      }
      ctx.globalAlpha = 1;
    }

    ctx.restore();

    // 8. Bonus countdown bar cleanly across the top edge of the playable field
    if (this.bonus && this.status === 'PLAYING') {
      const ratio = Math.max(0, Math.min(1, this.bonus.remainingMs / BONUS_DURATION_MS));
      ctx.fillStyle = p.screenGrid;
      ctx.fillRect(this.offsetX, this.offsetY, boardW, 4);
      ctx.fillStyle = p.bonusPrimary;
      ctx.fillRect(this.offsetX, this.offsetY, Math.round(boardW * ratio), 4);
    }

    // 9. Subtle pixel ripple where user clicked or tapped to steer
    if (this.ripples.length > 0) {
      ctx.save();
      ctx.strokeStyle = p.ink;
      ctx.lineWidth = 2;
      for (const r of this.ripples) {
        const progress = 1 - r.life / r.maxLife;
        const size = 8 + progress * (this.cellSize * 1.1);
        ctx.globalAlpha = Math.max(0, (1 - progress) * 0.45);
        ctx.strokeRect(
          Math.round(r.x - size / 2),
          Math.round(r.y - size / 2),
          Math.round(size),
          Math.round(size),
        );
      }
      ctx.restore();
    }
  }

  private drawApple(point: Point, p: ScreenPalette): void {
    const ctx = this.ctx;
    const cs = this.cellSize;
    const u = cs / 20;
    const px = point.x * cs;
    const py = point.y * cs;
    const pulse = Math.sin(this.elapsedMs * 0.007) > 0.35 ? u : 0;

    // Stem & leaf
    ctx.fillStyle = p.foodLeaf;
    ctx.fillRect(px + 9 * u, py + 2 * u - pulse, 2 * u, 3 * u);
    ctx.fillRect(px + 11 * u, py + 2 * u - pulse, 3 * u, 2 * u);

    // Apple body
    ctx.fillStyle = p.foodPrimary;
    ctx.fillRect(px + 5 * u, py + 6 * u - pulse, 10 * u, 9 * u);
    ctx.fillRect(px + 4 * u, py + 7 * u - pulse, 12 * u, 7 * u);
    ctx.fillRect(px + 6 * u, py + 5 * u - pulse, 8 * u, 11 * u);

    // Highlight
    ctx.fillStyle = p.foodHighlight;
    ctx.fillRect(px + 6 * u, py + 7 * u - pulse, 2 * u, 3 * u);
    ctx.fillRect(px + 7 * u, py + 6 * u - pulse, 2 * u, 1 * u);
  }

  private drawBonus(point: Point, remainingMs: number, p: ScreenPalette): void {
    const ctx = this.ctx;
    if (remainingMs < 2000 && Math.floor(this.elapsedMs / 110) % 2 === 0) {
      return;
    }
    const cs = this.cellSize;
    const u = cs / 20;
    const px = point.x * cs;
    const py = point.y * cs;
    const bob = Math.sin(this.elapsedMs * 0.012) > 0 ? 0 : u;

    ctx.fillStyle = p.bonusPrimary;
    ctx.fillRect(px + 8 * u, py + 2 * u + bob, 4 * u, 16 * u);
    ctx.fillRect(px + 2 * u, py + 8 * u + bob, 16 * u, 4 * u);
    ctx.fillRect(px + 5 * u, py + 5 * u + bob, 10 * u, 10 * u);

    ctx.fillStyle = p.bonusSecondary;
    ctx.fillRect(px + 7 * u, py + 7 * u + bob, 6 * u, 6 * u);

    ctx.fillStyle = p.screenBg;
    ctx.fillRect(px + 9 * u, py + 9 * u + bob, 2 * u, 2 * u);
  }

  private drawSegmentConnector(from: Point, to: Point, color: string): void {
    const ctx = this.ctx;
    const cs = this.cellSize;
    const pad = 2 * (cs / 20);
    const segSize = cs - pad * 2;
    const x1 = from.x * cs + pad;
    const y1 = from.y * cs + pad;
    const x2 = to.x * cs + pad;
    const y2 = to.y * cs + pad;

    const minX = Math.min(x1, x2);
    const minY = Math.min(y1, y2);
    const w = Math.abs(x2 - x1) + segSize;
    const h = Math.abs(y2 - y1) + segSize;

    ctx.fillStyle = color;
    ctx.fillRect(minX, minY, w, h);
  }

  private getWrapStep(from: Point, to: Point): { dx: number; dy: number; wrapped: boolean } {
    let dx = to.x - from.x;
    let dy = to.y - from.y;
    let wrapped = false;
    if (dx > 1) {
      dx -= this.cols;
      wrapped = true;
    } else if (dx < -1) {
      dx += this.cols;
      wrapped = true;
    }
    if (dy > 1) {
      dy -= this.rows;
      wrapped = true;
    } else if (dy < -1) {
      dy += this.rows;
      wrapped = true;
    }
    return { dx, dy, wrapped };
  }

  private drawSnake(p: ScreenPalette, alpha: number): void {
    const ctx = this.ctx;
    const cs = this.cellSize;
    const u = cs / 20;
    const pad = 2 * u;
    const segSize = cs - pad * 2;
    const len = this.snake.length;
    if (len === 0) return;

    const hasPrev = this.prevSnake.length > 0 && len >= 2;
    const t = Math.max(0, Math.min(1, alpha));

    // 1. Static inner body bridges from neck (snake[1]) to tail anchor
    for (let i = 1; i < len - 1; i++) {
      const a = this.snake[i];
      const b = this.snake[i + 1];
      if (Math.abs(a.x - b.x) + Math.abs(a.y - b.y) !== 1) continue;
      this.drawSegmentConnector(a, b, p.snakeBody);
    }

    // 2. Smoothly retracting tail
    if (hasPrev && !this.grewLastStep) {
      const prevTail = this.prevSnake[this.prevSnake.length - 1];
      const curTail = this.snake[len - 1];
      const step = this.getWrapStep(prevTail, curTail);
      if (step.wrapped) {
        const exitPt = { x: prevTail.x + step.dx * t, y: prevTail.y + step.dy * t };
        const edgeOut = { x: prevTail.x + step.dx, y: prevTail.y + step.dy };
        this.drawSegmentConnector(exitPt, edgeOut, p.snakeBody);
        this.drawTailTip(exitPt, p);

        const enterPt = { x: curTail.x - step.dx * (1 - t), y: curTail.y - step.dy * (1 - t) };
        this.drawSegmentConnector(enterPt, curTail, p.snakeBody);
        this.drawTailTip(enterPt, p);
      } else {
        const tailPt = { x: prevTail.x + step.dx * t, y: prevTail.y + step.dy * t };
        this.drawSegmentConnector(tailPt, curTail, p.snakeBody);
        this.drawTailTip(tailPt, p);
      }
    } else {
      this.drawTailTip(this.snake[len - 1], p);
    }

    // 3. Smooth inner pixel scales gliding from prevSnake[i] -> snake[i]
    for (let i = len - 1; i >= 1; i--) {
      const cur = this.snake[i];
      const prev = hasPrev && i < this.prevSnake.length ? this.prevSnake[i] : cur;
      const step = this.getWrapStep(prev, cur);

      if (i === len - 1 && !this.grewLastStep) continue;

      const drawScaleAt = (pt: Point) => {
        const sx = pt.x * cs;
        const sy = pt.y * cs;
        ctx.fillStyle = p.snakeBody;
        ctx.fillRect(sx + pad, sy + pad, segSize, segSize);
        ctx.fillStyle = p.snakeScale;
        ctx.fillRect(sx + 7 * u, sy + 7 * u, 6 * u, 6 * u);
      };

      if (step.wrapped) {
        drawScaleAt({ x: prev.x + step.dx * t, y: prev.y + step.dy * t });
        drawScaleAt({ x: cur.x - step.dx * (1 - t), y: cur.y - step.dy * (1 - t) });
      } else {
        drawScaleAt({ x: prev.x + step.dx * t, y: prev.y + step.dy * t });
      }
    }

    // 4. Smooth head connector + expressive pixel head
    const curHead = this.snake[0];
    const prevHead = hasPrev ? this.prevSnake[0] : curHead;
    const headStep = this.getWrapStep(prevHead, curHead);
    const neck = len >= 2 ? this.snake[1] : curHead;

    if (headStep.wrapped) {
      const exitHead = { x: prevHead.x + headStep.dx * t, y: prevHead.y + headStep.dy * t };
      this.drawSegmentConnector(neck, exitHead, p.snakeBody);
      this.drawHeadAt(exitHead, curHead, p);

      const enterHead = {
        x: curHead.x - headStep.dx * (1 - t),
        y: curHead.y - headStep.dy * (1 - t),
      };
      const enterEdge = {
        x: curHead.x - headStep.dx,
        y: curHead.y - headStep.dy,
      };
      this.drawSegmentConnector(enterEdge, enterHead, p.snakeBody);
      this.drawHeadAt(enterHead, curHead, p);
    } else {
      const headPt = { x: prevHead.x + headStep.dx * t, y: prevHead.y + headStep.dy * t };
      this.drawSegmentConnector(neck, headPt, p.snakeBody);
      this.drawHeadAt(headPt, curHead, p);
    }
  }

  private drawTailTip(pt: Point, p: ScreenPalette): void {
    const ctx = this.ctx;
    const cs = this.cellSize;
    const u = cs / 20;
    const sx = pt.x * cs;
    const sy = pt.y * cs;
    ctx.fillStyle = p.snakeBody;
    ctx.fillRect(sx + 4 * u, sy + 4 * u, cs - 8 * u, cs - 8 * u);
    ctx.fillStyle = p.snakeScale;
    ctx.fillRect(sx + 7 * u, sy + 7 * u, cs - 14 * u, cs - 14 * u);
  }

  private drawHeadAt(renderPt: Point, logicHead: Point, p: ScreenPalette): void {
    const ctx = this.ctx;
    const cs = this.cellSize;
    const u = cs / 20;
    const hx = renderPt.x * cs;
    const hy = renderPt.y * cs;

    ctx.fillStyle = p.snakeHead;
    ctx.fillRect(hx + 2 * u, hy + 1 * u, cs - 4 * u, cs - 2 * u);
    ctx.fillRect(hx + 1 * u, hy + 2 * u, cs - 2 * u, cs - 4 * u);

    ctx.fillStyle = p.snakeScale;
    ctx.fillRect(hx + 5 * u, hy + 5 * u, cs - 10 * u, cs - 10 * u);
    ctx.fillStyle = p.snakeHead;
    ctx.fillRect(hx + 6 * u, hy + 6 * u, cs - 12 * u, cs - 12 * u);

    const eyes = this.getEyePositions(this.direction);
    ctx.fillStyle = p.eyeBg;
    for (const e of eyes) {
      ctx.fillRect(hx + e.x * u, hy + e.y * u, 4 * u, 4 * u);
    }
    ctx.fillStyle = p.snakeHead;
    for (const e of eyes) {
      ctx.fillRect(hx + (e.x + e.pupilX) * u, hy + (e.y + e.pupilY) * u, 2 * u, 2 * u);
    }

    const d = DELTA[this.direction];
    let nextX = logicHead.x + d.x;
    let nextY = logicHead.y + d.y;
    if (this.settings.walls === 'wrap') {
      nextX = (nextX + this.cols) % this.cols;
      nextY = (nextY + this.rows) % this.rows;
    }
    const inBounds = nextX >= 0 && nextX < this.cols && nextY >= 0 && nextY < this.rows;
    const nearFood =
      inBounds &&
      ((nextX === this.food.x && nextY === this.food.y) ||
        (this.bonus && nextX === this.bonus.point.x && nextY === this.bonus.point.y));

    if (nearFood && this.status === 'PLAYING') {
      ctx.fillStyle = p.foodPrimary;
      if (this.direction === 'RIGHT') ctx.fillRect(hx + cs - u, hy + 9 * u, 3 * u, 2 * u);
      if (this.direction === 'LEFT') ctx.fillRect(hx - 2 * u, hy + 9 * u, 3 * u, 2 * u);
      if (this.direction === 'UP') ctx.fillRect(hx + 9 * u, hy - 2 * u, 2 * u, 3 * u);
      if (this.direction === 'DOWN') ctx.fillRect(hx + 9 * u, hy + cs - u, 2 * u, 3 * u);
    }
  }

  private getEyePositions(
    dir: Direction,
  ): Array<{ x: number; y: number; pupilX: number; pupilY: number }> {
    switch (dir) {
      case 'RIGHT':
        return [
          { x: 12, y: 4, pupilX: 2, pupilY: 1 },
          { x: 12, y: 12, pupilX: 2, pupilY: 1 },
        ];
      case 'LEFT':
        return [
          { x: 4, y: 4, pupilX: 0, pupilY: 1 },
          { x: 4, y: 12, pupilX: 0, pupilY: 1 },
        ];
      case 'UP':
        return [
          { x: 4, y: 4, pupilX: 1, pupilY: 0 },
          { x: 12, y: 4, pupilX: 1, pupilY: 0 },
        ];
      case 'DOWN':
        return [
          { x: 4, y: 12, pupilX: 1, pupilY: 2 },
          { x: 12, y: 12, pupilX: 1, pupilY: 2 },
        ];
    }
  }
}
