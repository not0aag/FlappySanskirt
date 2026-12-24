import { describe, expect, it } from "vitest";
import { applyClassicPass, applyLearnPass, emptyRun, medalFor, shareGrid } from "../src/game/scoring";

describe("scoring and streaks", () => {
  it("awards classic medals on the original thresholds", () => {
    expect(medalFor(0)).toBe("none");
    expect(medalFor(10)).toBe("bronze");
    expect(medalFor(20)).toBe("silver");
    expect(medalFor(30)).toBe("gold");
    expect(medalFor(40)).toBe("platinum");
  });

  it("increments classic score and streak together", () => {
    let run = emptyRun(false);
    run = applyClassicPass(run);
    run = applyClassicPass(run);
    expect(run.score).toBe(2);
    expect(run.streak).toBe(2);
    expect(run.bestStreak).toBe(2);
  });

  it("builds a bonus streak on correct gates and clears it on a miss", () => {
    let run = emptyRun(false);
    for (let i = 0; i < 3; i += 1) {
      run = applyLearnPass(run, true, false, "ok").run;
    }
    expect(run.streak).toBe(3);
    expect(run.score).toBe(1 + 1 + 2);
    const miss = applyLearnPass(run, false, false, "no");
    expect(miss.died).toBe(false);
    expect(miss.run.streak).toBe(0);
    expect(miss.run.bestStreak).toBe(3);
    expect(miss.run.score).toBe(run.score);
  });

  it("costs a life on a hard-mode miss and ends the run at zero lives", () => {
    let run = emptyRun(true);
    expect(run.lives).toBe(3);
    run = applyLearnPass(run, false, true, "miss").run;
    expect(run.lives).toBe(2);
    run = applyLearnPass(run, false, true, "miss").run;
    const last = applyLearnPass(run, false, true, "miss");
    expect(last.run.lives).toBe(0);
    expect(last.died).toBe(true);
  });

  it("builds a shareable daily grid from gate results", () => {
    const text = shareGrid(["hit", "hit", "miss", "hit"], 12, "2026-12-24", "daily");
    expect(text).toContain("Akṣara Flight 2026-12-24");
    expect(text).toContain("🟩🟩🟥🟩");
  });
});
