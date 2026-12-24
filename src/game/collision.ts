import type { BirdState, Gate, Rect } from "../core/types";

export const HIT_INSET = 3;

export function aabb(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function birdHitbox(bird: BirdState, inset = HIT_INSET): Rect {
  return {
    x: bird.x + inset,
    y: bird.y + inset,
    w: Math.max(1, bird.w - inset * 2),
    h: Math.max(1, bird.h - inset * 2),
  };
}

export function gateSolids(gate: Gate, boardHeight: number, groundY: number): Rect[] {
  const solids: Rect[] = [];
  const openings = [...gate.openings].sort((a, b) => a.y - b.y);
  let cursor = 0;
  for (const opening of openings) {
    if (opening.y > cursor) {
      solids.push({ x: gate.x, y: cursor, w: gate.w, h: opening.y - cursor });
    }
    cursor = opening.y + opening.h;
  }
  if (cursor < groundY) {
    solids.push({ x: gate.x, y: cursor, w: gate.w, h: Math.max(boardHeight, groundY) - cursor });
  }
  return solids.filter((rect) => rect.h > 0);
}

export function hitsGate(bird: BirdState, gate: Gate, boardHeight: number, groundY: number): boolean {
  const box = birdHitbox(bird);
  return gateSolids(gate, boardHeight, groundY).some((solid) => aabb(box, solid));
}

export function hitsGround(bird: BirdState, groundY: number): boolean {
  return bird.y + bird.h >= groundY;
}

export function hitsCeiling(bird: BirdState): boolean {
  return bird.y <= 0;
}

export function laneAt(bird: BirdState, gate: Gate): Gate["openings"][number] | null {
  const cy = bird.y + bird.h / 2;
  return gate.openings.find((opening) => cy >= opening.y && cy <= opening.y + opening.h) ?? null;
}
