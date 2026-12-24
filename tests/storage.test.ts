import { describe, expect, it } from "vitest";
import { defaultSave, migrateSave, recordScore } from "../src/progress/storage";

describe("save migration", () => {
  it("returns defaults for empty or broken payloads", () => {
    expect(migrateSave(null).version).toBe(2);
    expect(migrateSave("nope").best.classic).toBe(0);
  });

  it("migrates a v1 classic high score and mute flag", () => {
    const migrated = migrateSave({ version: 1, best: 17, muted: true });
    expect(migrated.version).toBe(2);
    expect(migrated.best.classic).toBe(17);
    expect(migrated.best.aksara).toBe(0);
    expect(migrated.settings.mute).toBe(true);
    expect(migrated.unlocks).toContain("classic-bird");
  });

  it("keeps v2 boards sorted and clamped", () => {
    const migrated = migrateSave({
      version: 2,
      best: { classic: 4, aksara: 11 },
      leaderboards: {
        classic: [
          { score: 3, streak: 3, date: "a" },
          { score: 9, streak: 2, date: "b" },
        ],
      },
      settings: { volume: 4, mute: false },
    });
    expect(migrated.leaderboards.classic[0]?.score).toBe(9);
    expect(migrated.settings.volume).toBe(1);
    expect(migrated.best.aksara).toBe(11);
  });

  it("records a new best without dropping older modes", () => {
    const save = defaultSave();
    save.best.classic = 8;
    const next = recordScore(save, "aksara", 14, 6, "2026-12-24");
    expect(next.best.aksara).toBe(14);
    expect(next.best.classic).toBe(8);
    expect(next.leaderboards.aksara[0]?.score).toBe(14);
    expect(next.runs).toBe(1);
  });
});
