import type { GameMode, ModeScore, SaveData, Settings } from "../core/types";

export const SAVE_KEY = "aksara-flight-save";
export const SAVE_VERSION = 2;

export const DEFAULT_SETTINGS: Settings = {
  mute: false,
  volume: 0.7,
  reducedMotion: false,
  colorblind: false,
  hard: false,
};

const MODES: GameMode[] = ["classic", "aksara", "sankhya", "drill", "daily"];

export function defaultSave(): SaveData {
  return {
    version: SAVE_VERSION,
    best: { classic: 0, aksara: 0, sankhya: 0, drill: 0, daily: 0 },
    leaderboards: { classic: [], aksara: [], sankhya: [], drill: [], daily: [] },
    mastery: {},
    unlocks: ["classic-bird", "day-city"],
    achievements: [],
    settings: { ...DEFAULT_SETTINGS },
    daily: null,
    selectedSkin: "classic-bird",
    selectedBg: "day-city",
    runs: 0,
  };
}

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function migrateBoard(raw: unknown): ModeScore[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((entry) => {
      if (!entry || typeof entry !== "object") return null;
      const item = entry as Record<string, unknown>;
      return {
        score: asNumber(item.score),
        streak: asNumber(item.streak),
        date: typeof item.date === "string" ? item.date : "",
      };
    })
    .filter((entry): entry is ModeScore => Boolean(entry))
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);
}

export function migrateSave(raw: unknown): SaveData {
  const base = defaultSave();
  if (!raw || typeof raw !== "object") return base;
  const data = raw as Record<string, unknown>;
  const version = asNumber(data.version, 1);

  if (version <= 1) {
    const bestClassic = asNumber(data.best ?? data.highScore ?? data.bestScore);
    base.best.classic = bestClassic;
    if (typeof data.muted === "boolean") base.settings.mute = data.muted;
    base.version = SAVE_VERSION;
    return base;
  }

  const best = (data.best && typeof data.best === "object" ? data.best : {}) as Record<string, unknown>;
  for (const mode of MODES) {
    base.best[mode] = asNumber(best[mode], base.best[mode]);
  }

  const boards = (data.leaderboards && typeof data.leaderboards === "object"
    ? data.leaderboards
    : {}) as Record<string, unknown>;
  for (const mode of MODES) {
    base.leaderboards[mode] = migrateBoard(boards[mode]);
  }

  if (data.mastery && typeof data.mastery === "object") {
    for (const [glyph, cell] of Object.entries(data.mastery as Record<string, unknown>)) {
      if (!cell || typeof cell !== "object") continue;
      const item = cell as Record<string, unknown>;
      base.mastery[glyph] = { seen: asNumber(item.seen), correct: asNumber(item.correct) };
    }
  }

  if (Array.isArray(data.unlocks)) {
    base.unlocks = [...new Set([...base.unlocks, ...data.unlocks.filter((item) => typeof item === "string")])];
  }
  if (Array.isArray(data.achievements)) {
    base.achievements = data.achievements.filter((item) => typeof item === "string");
  }

  const settings = (data.settings && typeof data.settings === "object" ? data.settings : {}) as Record<
    string,
    unknown
  >;
  base.settings = {
    mute: typeof settings.mute === "boolean" ? settings.mute : base.settings.mute,
    volume: Math.max(0, Math.min(1, asNumber(settings.volume, base.settings.volume))),
    reducedMotion:
      typeof settings.reducedMotion === "boolean" ? settings.reducedMotion : base.settings.reducedMotion,
    colorblind: typeof settings.colorblind === "boolean" ? settings.colorblind : base.settings.colorblind,
    hard: typeof settings.hard === "boolean" ? settings.hard : base.settings.hard,
  };

  if (data.daily && typeof data.daily === "object") {
    const daily = data.daily as Record<string, unknown>;
    if (typeof daily.date === "string") {
      base.daily = {
        date: daily.date,
        score: asNumber(daily.score),
        streak: asNumber(daily.streak),
        share: typeof daily.share === "string" ? daily.share : "",
      };
    }
  }

  if (typeof data.selectedSkin === "string") base.selectedSkin = data.selectedSkin;
  if (typeof data.selectedBg === "string") base.selectedBg = data.selectedBg;
  base.runs = asNumber(data.runs);
  base.version = SAVE_VERSION;
  return base;
}

export function loadSave(storage: Pick<Storage, "getItem"> | null = globalThis.localStorage): SaveData {
  if (!storage) return defaultSave();
  try {
    const raw = storage.getItem(SAVE_KEY);
    if (!raw) return defaultSave();
    return migrateSave(JSON.parse(raw) as unknown);
  } catch {
    return defaultSave();
  }
}

export function writeSave(
  save: SaveData,
  storage: Pick<Storage, "setItem"> | null = globalThis.localStorage,
): void {
  if (!storage) return;
  storage.setItem(SAVE_KEY, JSON.stringify({ ...save, version: SAVE_VERSION }));
}

export function recordScore(save: SaveData, mode: GameMode, score: number, streak: number, date: string): SaveData {
  const next: SaveData = {
    ...save,
    best: { ...save.best, [mode]: Math.max(save.best[mode], score) },
    leaderboards: {
      ...save.leaderboards,
      [mode]: [...save.leaderboards[mode], { score, streak, date }]
        .sort((a, b) => b.score - a.score || b.streak - a.streak)
        .slice(0, 8),
    },
    runs: save.runs + 1,
  };
  return next;
}

export function noteMastery(save: SaveData, glyph: string, correct: boolean): SaveData {
  if (!glyph) return save;
  const prev = save.mastery[glyph] ?? { seen: 0, correct: 0 };
  return {
    ...save,
    mastery: {
      ...save.mastery,
      [glyph]: {
        seen: prev.seen + 1,
        correct: prev.correct + (correct ? 1 : 0),
      },
    },
  };
}
