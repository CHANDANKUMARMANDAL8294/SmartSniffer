import type { BuzzerMode } from '../types';

class PiezoBuzzerAudio {
  private ctx: AudioContext | null = null;
  private timer: number | null = null;
  private currentMode: BuzzerMode = 'OFF';
  private muted = false;
  private enabled = true;
  private togglePhase = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
  }

  private playTone(freq: number, durationMs: number, volume = 0.07) {
    if (this.muted || !this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + durationMs / 1000 + 0.02);
  }

  public setState(mode: BuzzerMode, muted: boolean, soundEnabled: boolean) {
    const changed = this.currentMode !== mode || this.muted !== muted || this.enabled !== soundEnabled;
    this.currentMode = mode;
    this.muted = muted;
    this.enabled = soundEnabled;

    if (!changed) return;

    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }

    if (this.muted || !this.enabled || mode === 'OFF') {
      return;
    }

    if (mode === 'INTERMITTENT') {
      this.playTone(1950, 170, 0.055);
      this.timer = window.setInterval(() => {
        this.playTone(1950, 170, 0.055);
      }, 950);
    } else if (mode === 'CONTINUOUS') {
      this.playTone(2350, 220, 0.085);
      this.timer = window.setInterval(() => {
        this.togglePhase = !this.togglePhase;
        this.playTone(this.togglePhase ? 2350 : 1900, 210, 0.085);
      }, 230);
    }
  }

  public stop() {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }
}

export const buzzerAudio = new PiezoBuzzerAudio();
