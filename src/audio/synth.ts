import type { Settings } from "../core/types";

type Wave = OscillatorType;

export class Chiptune {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicTimer: number | null = null;
  private step = 0;
  private playingMusic = false;
  settings: Settings;

  constructor(settings: Settings) {
    this.settings = settings;
  }

  setSettings(settings: Settings): void {
    this.settings = settings;
    if (this.master) {
      this.master.gain.value = settings.mute ? 0 : settings.volume;
    }
    if (settings.mute) this.stopMusic();
  }

  async unlock(): Promise<void> {
    if (!this.ctx) {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.settings.mute ? 0 : this.settings.volume;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") await this.ctx.resume();
  }

  private envGain(duration: number, peak = 0.18): GainNode | null {
    if (!this.ctx || !this.master) return null;
    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    gain.connect(this.master);
    return gain;
  }

  private tone(freq: number, duration: number, type: Wave = "square", peak = 0.16, slide?: number): void {
    if (!this.ctx || this.settings.mute) return;
    const osc = this.ctx.createOscillator();
    const gain = this.envGain(duration, peak);
    if (!gain) return;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    if (slide) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slide), this.ctx.currentTime + duration);
    }
    osc.connect(gain);
    osc.start();
    osc.stop(this.ctx.currentTime + duration + 0.02);
  }

  flap(): void {
    this.tone(420, 0.08, "square", 0.12, 240);
  }

  score(): void {
    this.tone(660, 0.09, "square", 0.12);
    this.tone(880, 0.12, "triangle", 0.1);
  }

  correct(): void {
    this.tone(523, 0.08, "square", 0.12);
    this.tone(659, 0.1, "square", 0.11);
    this.tone(784, 0.14, "triangle", 0.1);
  }

  wrong(): void {
    this.tone(220, 0.16, "sawtooth", 0.1, 140);
  }

  hit(): void {
    this.tone(180, 0.28, "sawtooth", 0.16, 60);
    this.tone(90, 0.32, "square", 0.12, 40);
  }

  swoosh(): void {
    this.tone(300, 0.18, "triangle", 0.08, 900);
  }

  startMusic(): void {
    if (this.settings.mute || this.playingMusic) return;
    this.playingMusic = true;
    this.step = 0;
    const scale = [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25];
    const melody = [0, 2, 4, 7, 4, 2, 5, 4, 0, 4, 7, 5, 7, 4, 2, 0];
    const bass = [0, 0, 4, 4, 5, 5, 4, 0];
    const tick = () => {
      if (!this.playingMusic || !this.ctx) return;
      const m = melody[this.step % melody.length] ?? 0;
      const b = bass[this.step % bass.length] ?? 0;
      const lead = scale[m] ?? scale[0] ?? 261.63;
      const low = (scale[b] ?? scale[0] ?? 261.63) / 2;
      this.tone(lead, 0.16, "square", 0.045);
      if (this.step % 2 === 0) this.tone(low, 0.22, "triangle", 0.05);
      this.step += 1;
      this.musicTimer = window.setTimeout(tick, 180);
    };
    tick();
  }

  stopMusic(): void {
    this.playingMusic = false;
    if (this.musicTimer !== null) {
      window.clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
