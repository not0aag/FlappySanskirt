export type GameMode = "classic" | "aksara" | "sankhya" | "drill" | "daily";

export type Phase = "title" | "ready" | "playing" | "paused" | "gameover";

export type Medal = "none" | "bronze" | "silver" | "gold" | "platinum";

export type Lane = "single" | "upper" | "lower";

export type CueShape = "circle" | "diamond" | "square";

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface BirdState {
  x: number;
  y: number;
  w: number;
  h: number;
  vy: number;
  rot: number;
  wing: number;
}

export interface GateLabel {
  glyph: string;
  iast: string;
  hint: string;
  correct: boolean;
  lane: Lane;
  cue: CueShape;
  value?: number;
}

export interface Opening {
  y: number;
  h: number;
  lane: Lane;
}

export interface Gate {
  id: number;
  x: number;
  w: number;
  kind: "single" | "choice";
  openings: Opening[];
  labels: GateLabel[];
  prompt?: string;
  promptHi?: string;
  explain?: string;
  passed: boolean;
  scored: boolean;
}

export interface Challenge {
  prompt: string;
  promptHi: string;
  explain: string;
  kind: "survive" | "exact" | "category" | "compare";
  labels: GateLabel[];
  kindGate: "single" | "choice";
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface Popup {
  x: number;
  y: number;
  text: string;
  life: number;
  color: string;
}

export interface Settings {
  mute: boolean;
  volume: number;
  reducedMotion: boolean;
  colorblind: boolean;
  hard: boolean;
}

export interface ModeScore {
  score: number;
  streak: number;
  date: string;
}

export interface MasteryCell {
  seen: number;
  correct: number;
}

export interface DailyRecord {
  date: string;
  score: number;
  streak: number;
  share: string;
}

export interface SaveData {
  version: number;
  best: Record<GameMode, number>;
  leaderboards: Record<GameMode, ModeScore[]>;
  mastery: Record<string, MasteryCell>;
  unlocks: string[];
  achievements: string[];
  settings: Settings;
  daily: DailyRecord | null;
  selectedSkin: string;
  selectedBg: string;
  runs: number;
}

export interface RunStats {
  score: number;
  streak: number;
  bestStreak: number;
  correct: number;
  wrong: number;
  passed: number;
  lives: number;
  lastExplain: string;
  glyphs: string[];
}
