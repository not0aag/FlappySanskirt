import type { Opening } from "../core/types";
import { BIRD_H, GROUND_Y } from "./physics";

export const MIN_GAP = 96;
export const PLAY_TOP = 112;

export function openingReachable(opening: Opening, birdH = BIRD_H, playTop = PLAY_TOP): boolean {
  return (
    opening.h >= Math.max(MIN_GAP, birdH + 48) &&
    opening.y >= playTop &&
    opening.y + opening.h <= GROUND_Y - 8
  );
}

export function openingsReachable(openings: Opening[], playTop = PLAY_TOP): boolean {
  if (openings.length === 0) return false;
  if (!openings.every((opening) => openingReachable(opening, BIRD_H, playTop))) return false;
  const sorted = [...openings].sort((a, b) => a.y - b.y);
  for (let i = 1; i < sorted.length; i += 1) {
    const prev = sorted[i - 1] as Opening;
    const next = sorted[i] as Opening;
    if (next.y < prev.y + prev.h + 16) return false;
  }
  return true;
}

export function clampGapY(gapH: number, rawY: number, minY = PLAY_TOP): number {
  const maxY = GROUND_Y - 8 - gapH;
  return Math.max(minY, Math.min(maxY, rawY));
}
