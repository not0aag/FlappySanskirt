import { describe, expect, it } from "vitest";
import { mulberry32 } from "../src/core/rng";
import type { GameMode } from "../src/core/types";
import { openingsReachable } from "../src/game/reachability";
import { createWorld, startWorld, stepWorld } from "../src/game/world";
import { challengeIsValid, generateChallenge } from "../src/learn/targets";

const MODES: GameMode[] = ["aksara", "sankhya", "drill", "daily"];

describe("target generation", () => {
  it("always includes a correct reachable answer", () => {
    for (const mode of MODES) {
      const rng = mulberry32(20261224);
      for (let streak = 0; streak < 30; streak += 1) {
        for (const choice of [false, true]) {
          const challenge = generateChallenge(mode, rng, streak, choice);
          expect(challengeIsValid(challenge), `${mode} streak ${streak}`).toBe(true);
          expect(challenge.labels.some((label) => label.correct)).toBe(true);
        }
      }
    }
  });

  it("keeps exact questions uniquely answered", () => {
    const rng = mulberry32(99);
    for (let i = 0; i < 40; i += 1) {
      const challenge = generateChallenge("aksara", rng, i, true);
      if (challenge.kind === "exact") {
        expect(challenge.labels.filter((label) => label.correct)).toHaveLength(1);
      }
    }
  });

  it("spawns gates whose openings stay reachable and labeled", () => {
    const world = createWorld("aksara", 42, false);
    startWorld(world);
    for (let i = 0; i < 400; i += 1) stepWorld(world);
    expect(world.gates.length).toBeGreaterThan(0);
    for (const gate of world.gates) {
      expect(openingsReachable(gate.openings, 112)).toBe(true);
      expect(gate.openings.every((opening) => opening.y >= 112)).toBe(true);
      expect(gate.labels.some((label) => label.correct)).toBe(true);
      expect(gate.labels).toHaveLength(gate.openings.length);
    }
  });
});
