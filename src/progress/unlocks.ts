import type { GameMode, SaveData } from "../core/types";

export interface Unlockable {
  id: string;
  name: string;
  kind: "skin" | "bg";
  hint: string;
}

export const UNLOCKABLES: Unlockable[] = [
  { id: "classic-bird", name: "Classic Bird", kind: "skin", hint: "Ready from the first flight" },
  { id: "saffron-bird", name: "Saffron Finch", kind: "skin", hint: "Reach a streak of 5" },
  { id: "peacock-bird", name: "Mayura", kind: "skin", hint: "Score 20 in Akṣara Gate" },
  { id: "gold-hamsa", name: "Golden Hamsa", kind: "skin", hint: "Earn a platinum medal" },
  { id: "day-city", name: "River City", kind: "bg", hint: "Ready from the first flight" },
  { id: "night-palace", name: "Night Palace", kind: "bg", hint: "Score 15 in any learning mode" },
  { id: "monsoon", name: "Monsoon Ghats", kind: "bg", hint: "Finish a daily run" },
];

export const ACHIEVEMENTS: { id: string; name: string; hint: string }[] = [
  { id: "first-flight", name: "First Flight", hint: "Finish any run" },
  { id: "first-akshara", name: "First Akṣara", hint: "Clear a correct letter gate" },
  { id: "streak-10", name: "Unbroken 10", hint: "Hold a streak of 10" },
  { id: "bronze", name: "Bronze Wing", hint: "Score 10" },
  { id: "gold", name: "Golden Wing", hint: "Score 30" },
  { id: "daily", name: "Sunrise Run", hint: "Complete the daily challenge" },
  { id: "sankhya", name: "Saṅkhyā Eye", hint: "Score 12 in Numbers" },
  { id: "scholar", name: "Lipi Scholar", hint: "See 20 distinct glyphs" },
];

export function evaluateUnlocks(
  save: SaveData,
  mode: GameMode,
  score: number,
  streak: number,
  medal: string,
): string[] {
  const gained: string[] = [];
  const grant = (id: string) => {
    if (!save.unlocks.includes(id) && !gained.includes(id)) gained.push(id);
  };
  if (streak >= 5) grant("saffron-bird");
  if (mode === "aksara" && score >= 20) grant("peacock-bird");
  if (medal === "platinum") grant("gold-hamsa");
  if (mode !== "classic" && score >= 15) grant("night-palace");
  if (mode === "daily") grant("monsoon");
  return gained;
}

export function evaluateAchievements(
  save: SaveData,
  mode: GameMode,
  score: number,
  streak: number,
  correct: number,
): string[] {
  const gained: string[] = [];
  const grant = (id: string) => {
    if (!save.achievements.includes(id) && !gained.includes(id)) gained.push(id);
  };
  grant("first-flight");
  if (correct > 0) grant("first-akshara");
  if (streak >= 10) grant("streak-10");
  if (score >= 10) grant("bronze");
  if (score >= 30) grant("gold");
  if (mode === "daily") grant("daily");
  if (mode === "sankhya" && score >= 12) grant("sankhya");
  if (Object.keys(save.mastery).length >= 20) grant("scholar");
  return gained;
}
