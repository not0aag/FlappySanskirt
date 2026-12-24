import { describe, expect, it } from "vitest";
import { dailySeed, hashString, mulberry32, utcDateKey } from "../src/core/rng";
import { generateChallenge } from "../src/learn/targets";
import { createWorld, startWorld, stepWorld } from "../src/game/world";

describe("seeded RNG", () => {
  it("repeats the same sequence for the same seed", () => {
    const a = mulberry32(123456);
    const b = mulberry32(123456);
    const seqA = Array.from({ length: 8 }, () => a());
    const seqB = Array.from({ length: 8 }, () => b());
    expect(seqA).toEqual(seqB);
    expect(seqA[0]).not.toBe(mulberry32(123457)());
  });

  it("hashes daily dates stably in UTC", () => {
    const date = new Date("2026-12-24T23:15:00Z");
    expect(utcDateKey(date)).toBe("2026-12-24");
    expect(dailySeed(date)).toBe(hashString("aksara-flight-2026-12-24"));
    expect(dailySeed(date)).toBe(dailySeed(new Date("2026-12-24T00:00:01Z")));
    expect(dailySeed(date)).not.toBe(dailySeed(new Date("2026-12-25T00:00:00Z")));
  });

  it("replays the same daily challenge stream from one seed", () => {
    const seed = dailySeed(new Date("2026-12-24T12:00:00Z"));
    const left = mulberry32(seed);
    const right = mulberry32(seed);
    const a = Array.from({ length: 12 }, (_, i) => generateChallenge("daily", left, i, i % 2 === 0));
    const b = Array.from({ length: 12 }, (_, i) => generateChallenge("daily", right, i, i % 2 === 0));
    expect(a.map((item) => item.prompt + item.promptHi)).toEqual(b.map((item) => item.prompt + item.promptHi));
  });

  it("replays gate layout for a seeded world", () => {
    const run = () => {
      const world = createWorld("daily", 77, false);
      startWorld(world);
      for (let i = 0; i < 220; i += 1) stepWorld(world);
      return world.gates.map((gate) => ({ x: Math.round(gate.x), y: gate.openings[0]?.y, glyph: gate.labels[0]?.glyph }));
    };
    expect(run()).toEqual(run());
  });
});
