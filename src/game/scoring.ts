import type { GameMode, Medal, RunStats } from "../core/types";

export function medalFor(score: number): Medal {
  if (score >= 40) return "platinum";
  if (score >= 30) return "gold";
  if (score >= 20) return "silver";
  if (score >= 10) return "bronze";
  return "none";
}

export function emptyRun(hard: boolean): RunStats {
  return {
    score: 0,
    streak: 0,
    bestStreak: 0,
    correct: 0,
    wrong: 0,
    passed: 0,
    lives: hard ? 3 : 1,
    lastExplain: "",
    glyphs: [],
  };
}

export function applyClassicPass(run: RunStats): RunStats {
  const next = { ...run, glyphs: run.glyphs.slice() };
  next.passed += 1;
  next.score += 1;
  next.streak += 1;
  next.bestStreak = Math.max(next.bestStreak, next.streak);
  return next;
}

export function applyLearnPass(
  run: RunStats,
  correct: boolean,
  hard: boolean,
  explain: string,
): { run: RunStats; died: boolean; gained: number } {
  const next = { ...run, glyphs: run.glyphs.slice() };
  next.passed += 1;
  next.lastExplain = explain;
  if (correct) {
    next.correct += 1;
    next.streak += 1;
    next.bestStreak = Math.max(next.bestStreak, next.streak);
    const gained = 1 + Math.min(5, Math.floor(next.streak / 3));
    next.score += gained;
    return { run: next, died: false, gained };
  }
  next.wrong += 1;
  next.streak = 0;
  if (hard) {
    next.lives -= 1;
    return { run: next, died: next.lives <= 0, gained: 0 };
  }
  return { run: next, died: false, gained: 0 };
}

export function shareGrid(glyphs: string[], score: number, date: string, mode: GameMode): string {
  const cells = glyphs
    .slice(-20)
    .map((mark) => (mark === "hit" ? "🟩" : mark === "miss" ? "🟥" : "⬛"))
    .join("");
  return `Akṣara Flight ${date}\n${mode}  ${score}\n${cells || "⬛"}`;
}
