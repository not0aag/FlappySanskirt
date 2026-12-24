import { describe, expect, it } from "vitest";
import { aabb, birdHitbox, gateSolids, hitsGate, hitsGround, laneAt } from "../src/game/collision";
import { BIRD_H, BIRD_W, BOARD_H, GROUND_Y } from "../src/game/physics";
import type { BirdState, Gate } from "../src/core/types";

const bird = (y: number): BirdState => ({
  x: 45,
  y,
  w: BIRD_W,
  h: BIRD_H,
  vy: 0,
  rot: 0,
  wing: 0,
});

const singleGate = (): Gate => ({
  id: 1,
  x: 40,
  w: 64,
  kind: "single",
  openings: [{ y: 200, h: 160, lane: "single" }],
  labels: [],
  passed: false,
  scored: false,
});

describe("collision", () => {
  it("detects overlapping rectangles and rejects separated ones", () => {
    expect(aabb({ x: 0, y: 0, w: 10, h: 10 }, { x: 9, y: 9, w: 10, h: 10 })).toBe(true);
    expect(aabb({ x: 0, y: 0, w: 10, h: 10 }, { x: 10, y: 0, w: 10, h: 10 })).toBe(false);
  });

  it("lets the bird pass through a single opening and hits the pipe body", () => {
    const gate = singleGate();
    expect(hitsGate(bird(250), gate, BOARD_H, GROUND_Y)).toBe(false);
    expect(hitsGate(bird(40), gate, BOARD_H, GROUND_Y)).toBe(true);
    expect(hitsGate(bird(400), gate, BOARD_H, GROUND_Y)).toBe(true);
  });

  it("treats a choice-gate divider as solid", () => {
    const gate: Gate = {
      ...singleGate(),
      kind: "choice",
      openings: [
        { y: 80, h: 110, lane: "upper" },
        { y: 218, h: 110, lane: "lower" },
      ],
    };
    const solids = gateSolids(gate, BOARD_H, GROUND_Y);
    expect(solids.some((rect) => rect.y === 190 && rect.h === 28)).toBe(true);
    expect(hitsGate(bird(196), gate, BOARD_H, GROUND_Y)).toBe(true);
    expect(hitsGate(bird(120), gate, BOARD_H, GROUND_Y)).toBe(false);
    expect(laneAt(bird(120), gate)?.lane).toBe("upper");
    expect(laneAt(bird(250), gate)?.lane).toBe("lower");
  });

  it("uses an inset hitbox and detects the ground", () => {
    const box = birdHitbox(bird(100));
    expect(box.w).toBe(BIRD_W - 6);
    expect(hitsGround(bird(GROUND_Y - BIRD_H + 1), GROUND_Y)).toBe(true);
    expect(hitsGround(bird(GROUND_Y - BIRD_H - 2), GROUND_Y)).toBe(false);
  });
});
