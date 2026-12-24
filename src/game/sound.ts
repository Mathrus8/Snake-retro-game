/**
 * Synthesized 8-bit chiptune sound effects and looping background music
 * powered by the Web Audio API (no external assets required).
 */

const NOTE_FREQ: Record<string, number> = {
  C3: 130.81,
  D3: 146.83,
  E3: 164.81,
  F3: 174.61,
  G3: 196.0,
  A3: 220.0,
  B3: 246.94,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
  A5: 880.0,
};

// 32 eighth-note steps (4 bars of 4/4) — upbeat classic retro arcade loop in A minor / C major
const MELODY_PATTERN: Array<string | null> = [
  'E5', null, 'C5', 'D5', 'E5', null, 'G5', null,
  'F5', 'E5', 'D5', 'C5', 'D5', null, null, null,
  'E5', null, 'A4', 'C5', 'D5', null, 'E5', 'D5',
  'C5', 'B4', 'A4', 'B4', 'C5', null, null, null,
];

const BASS_PATTERN: Array<string | null> = [
  'A3', null, 'E3', null, 'A3', null, 'E3', null,
  'F3', null, 'C3', null, 'G3', null, 'D3', null,
  'A3', null, 'E3', null, 'F3', null, 'C3', null,
  'D3', null, 'E3', null, 'A3', null, 'E3', null,
];

const ARP_PATTERN: Array<string | null> = [
  'A4', 'C5', 'E5', 'C5', 'A4', 'C5', 'E5', 'C5',
  'F4', 'A4', 'C5', 'A4', 'G4', 'B4', 'D5', 'B4',
  'A4', 'C5', 'E5', 'C5', 'F4', 'A4', 'C5', 'A4',
  'D4', 'F4', 'A4', 'F4', 'E4', 'G4', 'B4', 'E4',
];

class RetroSound {
  private ctx: AudioContext | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxEnabled = true;
  private musicEnabled = true;

  private musicTimer: number | null = null;
  private musicPlaying = false;
  private nextNoteTime = 0;
  private stepIndex = 0;
  private tempoBpm = 132;

  setEnabled(enabled: boolean): void {
    this.sfxEnabled = enabled;
  }

  setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    if (!enabled) {
      this.stopMusicLoop();
    } else if (this.musicPlaying) {
      this.startMusicLoop();
    }
  }

  setMusicTempoByLevel(level: number): void {
    // Gently accelerate arcade tension as level climbs, capped comfortably
    this.tempoBpm = Math.min(168, 128 + (level - 1) * 4);
  }

  setMusicActive(active: boolean): void {
    this.musicPlaying = active;
    if (active && this.musicEnabled) {
      this.startMusicLoop();
    } else {
      this.stopMusicLoop();
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      // Gentle low-pass filter warms square-wave music so it never feels harsh
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1950;
      const gain = this.ctx.createGain();
      gain.gain.value = 0.24;
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      this.musicFilter = filter;
      this.musicGain = gain;
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        // Ignore autoplay restrictions before user gesture
      });
    }
    return this.ctx;
  }

  private startMusicLoop(): void {
    if (this.musicTimer !== null || !this.musicEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (this.musicGain) {
      this.musicGain.gain.cancelScheduledValues(ctx.currentTime);
      this.musicGain.gain.setTargetAtTime(0.24, ctx.currentTime, 0.015);
    }

    this.nextNoteTime = ctx.currentTime + 0.04;
    this.musicTimer = window.setInterval(() => {
      this.scheduleMusicAhead();
    }, 25);
  }

  private stopMusicLoop(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.ctx && this.musicGain) {
      this.musicGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.musicGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.01);
    }
  }

  private scheduleMusicAhead(): void {
    if (!this.ctx || !this.musicFilter || !this.musicEnabled || !this.musicPlaying) return;
    if (this.ctx.state !== 'running') return;

    // Prevent a burst of stacked notes if the tab stalled or AudioContext resumed late
    if (this.nextNoteTime < this.ctx.currentTime - 0.1) {
      this.nextNoteTime = this.ctx.currentTime + 0.04;
    }

    const lookaheadSec = 0.12;
    const eighthSec = 60 / this.tempoBpm / 2;

    while (this.nextNoteTime < this.ctx.currentTime + lookaheadSec) {
      const i = this.stepIndex % MELODY_PATTERN.length;
      const t = this.nextNoteTime;

      const mel = MELODY_PATTERN[i];
      if (mel && NOTE_FREQ[mel]) {
        this.scheduleMusicNote(NOTE_FREQ[mel], t, eighthSec * 0.85, 'square', 0.11);
      }

      const bass = BASS_PATTERN[i];
      if (bass && NOTE_FREQ[bass]) {
        this.scheduleMusicNote(NOTE_FREQ[bass], t, eighthSec * 0.9, 'triangle', 0.2);
      }

      const arp = ARP_PATTERN[i];
      if (arp && NOTE_FREQ[arp]) {
        this.scheduleMusicNote(NOTE_FREQ[arp], t, eighthSec * 0.48, 'square', 0.032);
      }

      this.nextNoteTime += eighthSec;
      this.stepIndex = (this.stepIndex + 1) % MELODY_PATTERN.length;
    }
  }

  private scheduleMusicNote(
    freq: number,
    startTime: number,
    duration: number,
    type: OscillatorType,
    volume: number,
  ): void {
    if (!this.ctx || !this.musicFilter) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.musicFilter);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.015);
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'square',
    volume = 0.06,
    delay = 0,
    slideTo?: number,
  ): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.015);
  }

  resetMusicPhrase(): void {
    this.stepIndex = 0;
  }

  playStart(): void {
    this.playTone(330, 0.07, 'square', 0.05, 0);
    this.playTone(440, 0.07, 'square', 0.05, 0.07);
    this.playTone(587.33, 0.12, 'square', 0.06, 0.14);
  }

  playEat(streak = 0): void {
    const pitchBoost = Math.min(streak, 8) * 24;
    this.playTone(460 + pitchBoost, 0.055, 'square', 0.055, 0, 690 + pitchBoost);
    this.playTone(690 + pitchBoost, 0.06, 'square', 0.045, 0.05);
  }

  playBonus(): void {
    this.playTone(523.25, 0.06, 'square', 0.06, 0);
    this.playTone(659.25, 0.06, 'square', 0.06, 0.055);
    this.playTone(783.99, 0.06, 'square', 0.06, 0.11);
    this.playTone(1046.5, 0.14, 'square', 0.065, 0.165);
  }

  playLevelUp(): void {
    this.playTone(392, 0.07, 'triangle', 0.08, 0.08);
    this.playTone(523.25, 0.07, 'triangle', 0.08, 0.15);
    this.playTone(659.25, 0.14, 'triangle', 0.09, 0.22);
  }

  playPause(): void {
    this.playTone(320, 0.06, 'square', 0.04, 0, 220);
  }

  playResume(): void {
    this.playTone(260, 0.06, 'square', 0.04, 0, 390);
  }

  playGameOver(): void {
    this.playTone(260, 0.14, 'sawtooth', 0.06, 0, 180);
    this.playTone(190, 0.16, 'sawtooth', 0.06, 0.14, 120);
    this.playTone(125, 0.28, 'sawtooth', 0.065, 0.29, 68);
  }
}

export const retroSound = new RetroSound();
