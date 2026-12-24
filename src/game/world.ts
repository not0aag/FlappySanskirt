import type {
  BirdState,
  Challenge,
  GameMode,
  Gate,
  Opening,
  Particle,
  Popup,
  RunStats,
} from "../core/types";
import { chance, mulberry32, type Rng } from "../core/rng";
import { generateChallenge } from "../learn/targets";
import { hitsGate, hitsGround, laneAt } from "./collision";
import {
  BOARD_H,
  BOARD_W,
  CLASSIC_GAP,
  GROUND_Y,
  PIPE_W,
  createBird,
  difficultyScale,
  flapBird,
  hoverBird,
  stepBird,
} from "./physics";
import { clampGapY, openingsReachable } from "./reachability";
import { applyClassicPass, applyLearnPass, emptyRun } from "./scoring";

export interface WorldEvent {
  type: "flap" | "score" | "correct" | "wrong" | "hit" | "spawn";
  text?: string;
}

export interface World {
  mode: GameMode;
  rng: Rng;
  bird: BirdState;
  gates: Gate[];
  run: RunStats;
  challenge: Challenge;
  nextChallenge: Challenge;
  time: number;
  spawnTimer: number;
  nextId: number;
  alive: boolean;
  started: boolean;
  hard: boolean;
  speed: number;
  shake: number;
  flash: number;
  particles: Particle[];
  popups: Popup[];
  night: number;
  weather: "clear" | "rain" | "mist";
  groundX: number;
  events: WorldEvent[];
}

function makeOpenings(kind: "single" | "choice", gap: number, rng: Rng, playTop: number): Opening[] {
  if (kind === "single") {
    const h = Math.max(gap, 118);
    const y = clampGapY(h, playTop + rng() * (GROUND_Y - playTop - 16 - h), playTop);
    return [{ y, h, lane: "single" }];
  }
  const laneH = Math.max(100, Math.min(118, gap - 8));
  const divider = 28;
  const total = laneH * 2 + divider;
  const top = clampGapY(total, playTop + rng() * (GROUND_Y - playTop - 16 - total), playTop);
  return [
    { y: top, h: laneH, lane: "upper" },
    { y: top + laneH + divider, h: laneH, lane: "lower" },
  ];
}

function spawnGate(world: World): void {
  const diff = difficultyScale(world.run.streak, world.hard);
  world.speed = world.mode === "classic" ? 2 : diff.speed;
  const preferChoice =
    world.mode !== "classic" && chance(world.rng, world.mode === "sankhya" ? 0.7 : diff.choiceChance);
  const challenge = world.nextId === 1 ? world.challenge : world.nextChallenge;
  const kind =
    world.mode === "classic"
      ? "single"
      : challenge.kindGate === "choice" && (preferChoice || challenge.kind === "compare")
        ? "choice"
        : challenge.kindGate;
  const gap = world.mode === "classic" ? CLASSIC_GAP : diff.gap;
  const playTop = world.mode === "classic" ? 36 : 112;
  let openings = makeOpenings(kind === "choice" ? "choice" : "single", gap, world.rng, playTop);
  if (!openingsReachable(openings, playTop)) {
    openings = makeOpenings("single", Math.max(gap, 128), world.rng, playTop);
  }
  const labels =
    openings.length === 1
      ? challenge.labels
          .filter((item) => item.correct)
          .slice(0, 1)
          .map((item) => ({ ...item, lane: "single" as const, correct: true }))
      : challenge.labels;
  const gate: Gate = {
    id: world.nextId,
    x: BOARD_W + 8,
    w: PIPE_W,
    kind: openings.length === 2 ? "choice" : "single",
    openings,
    labels: labels.length > 0 ? labels : challenge.labels,
    prompt: challenge.prompt,
    promptHi: challenge.promptHi,
    explain: challenge.explain,
    passed: false,
    scored: false,
  };
  world.nextId += 1;
  world.gates.push(gate);
  world.challenge = {
    ...challenge,
    kindGate: gate.kind,
    labels: gate.labels,
  };
  world.nextChallenge = generateChallenge(world.mode, world.rng, world.run.streak, preferChoice);
  world.events.push({ type: "spawn" });
}

export function createWorld(mode: GameMode, seed: number, hard: boolean): World {
  const rng = mulberry32(seed);
  const world: World = {
    mode,
    rng,
    bird: createBird(),
    gates: [],
    run: emptyRun(hard),
    challenge: generateChallenge(mode, rng, 0, false),
    nextChallenge: generateChallenge(mode, rng, 0, false),
    time: 0,
    spawnTimer: 40,
    nextId: 1,
    alive: true,
    started: false,
    hard,
    speed: 2,
    shake: 0,
    flash: 0,
    particles: [],
    popups: [],
    night: 0,
    weather: "clear",
    groundX: 0,
    events: [],
  };
  return world;
}

export function startWorld(world: World): void {
  world.started = true;
  flapBird(world.bird);
  world.events.push({ type: "flap" });
}

export function flapWorld(world: World): void {
  if (!world.alive) return;
  if (!world.started) {
    startWorld(world);
    return;
  }
  flapBird(world.bird);
  burst(world, world.bird.x + 8, world.bird.y + world.bird.h, "#fff6d0", 5);
  world.events.push({ type: "flap" });
}

function burst(world: World, x: number, y: number, color: string, n: number): void {
  for (let i = 0; i < n; i += 1) {
    world.particles.push({
      x,
      y,
      vx: (world.rng() - 0.5) * 3,
      vy: (world.rng() - 0.8) * 3,
      life: 18 + world.rng() * 12,
      maxLife: 28,
      color,
      size: 2 + world.rng() * 2,
    });
  }
}

function crash(world: World): void {
  if (!world.alive) return;
  world.alive = false;
  world.shake = 10;
  world.flash = 8;
  burst(world, world.bird.x + 16, world.bird.y + 12, "#ffdf6b", 16);
  burst(world, world.bird.x + 16, world.bird.y + 12, "#e23d3d", 10);
  world.events.push({ type: "hit" });
}

function resolveGate(world: World, gate: Gate): void {
  gate.passed = true;
  gate.scored = true;
  if (world.mode === "classic") {
    world.run = applyClassicPass(world.run);
    world.run.glyphs.push("hit");
    world.popups.push({
      x: world.bird.x + 28,
      y: world.bird.y - 8,
      text: "+1",
      life: 36,
      color: "#fff6d0",
    });
    world.flash = 3;
    world.events.push({ type: "score", text: "+1" });
    return;
  }

  const lane = laneAt(world.bird, gate);
  const label = gate.labels.find((item) => item.lane === (lane?.lane ?? gate.labels[0]?.lane));
  const correct = Boolean(label?.correct);
  const result = applyLearnPass(world.run, correct, world.hard, gate.explain ?? world.challenge.explain);
  world.run = result.run;
  world.run.glyphs.push(correct ? "hit" : "miss");
  if (label?.glyph) {
    world.run.lastExplain = world.challenge.explain;
  }
  if (correct) {
    world.popups.push({
      x: world.bird.x + 24,
      y: world.bird.y - 10,
      text: `+${result.gained}`,
      life: 40,
      color: "#b8ffce",
    });
    world.flash = 4;
    burst(world, gate.x + 20, (lane?.y ?? 200) + 20, "#ffe08a", 8);
    world.events.push({ type: "correct", text: label?.glyph });
  } else {
    world.popups.push({
      x: world.bird.x + 18,
      y: world.bird.y - 10,
      text: world.hard ? "LIFE" : "STREAK",
      life: 40,
      color: "#ffb0a0",
    });
    world.events.push({ type: "wrong", text: label?.glyph });
    if (result.died) crash(world);
  }
}

export function stepWorld(world: World): void {
  world.events = [];
  world.time += 1;
  world.groundX = (world.groundX + (world.started && world.alive ? world.speed : 0.6)) % 24;
  world.shake = Math.max(0, world.shake - 1);
  world.flash = Math.max(0, world.flash - 1);
  world.night = (Math.sin(world.time / 900) + 1) / 2;
  if (world.time % 1400 === 0) {
    world.weather = world.rng() > 0.66 ? "rain" : world.rng() > 0.5 ? "mist" : "clear";
  }

  if (!world.started) {
    hoverBird(world.bird, world.time / 60);
    tickFx(world);
    return;
  }

  if (world.alive) {
    stepBird(world.bird);
    const diff = difficultyScale(world.run.streak, world.hard);
    world.speed = world.mode === "classic" ? 2 : diff.speed;
    world.spawnTimer += 1;
    const interval = world.mode === "classic" ? 90 : diff.interval;
    if (world.spawnTimer >= interval) {
      spawnGate(world);
      world.spawnTimer = 0;
    }

    for (const gate of world.gates) {
      gate.x -= world.speed;
      if (!gate.passed && world.bird.x > gate.x + gate.w) {
        resolveGate(world, gate);
      }
      if (world.alive && hitsGate(world.bird, gate, BOARD_H, GROUND_Y)) {
        crash(world);
      }
    }
    world.gates = world.gates.filter((gate) => gate.x + gate.w > -8);

    if (hitsGround(world.bird, GROUND_Y) || world.bird.y > BOARD_H) {
      crash(world);
    }
  } else {
    world.bird.vy += 0.4;
    world.bird.y = Math.min(GROUND_Y - world.bird.h, world.bird.y + world.bird.vy);
    world.bird.rot = 1.2;
  }

  tickFx(world);
}

function tickFx(world: World): void {
  for (const p of world.particles) {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.08;
    p.life -= 1;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const popup of world.popups) {
    popup.y -= 0.6;
    popup.life -= 1;
  }
  world.popups = world.popups.filter((popup) => popup.life > 0);
}

export function upcomingGate(world: World): Gate | undefined {
  return world.gates.find((gate) => !gate.passed);
}

export function currentTargetGlyph(world: World): string {
  const gate = upcomingGate(world);
  const labels = gate?.labels ?? world.challenge.labels;
  const correct = labels.find((item) => item.correct);
  return correct?.glyph || gate?.promptHi || world.challenge.promptHi;
}
