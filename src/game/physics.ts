import type { BirdState } from "../core/types";

/** Original Flappy Bird snapshot used per-frame units at ~60 Hz. */
export const GRAVITY = 0.4;
export const FLAP_VY = -7;
export const PIPE_SPEED = 2;
export const PIPE_INTERVAL_FRAMES = 90;
export const BIRD_W = 34;
export const BIRD_H = 24;
export const BOARD_W = 360;
export const BOARD_H = 640;
export const GROUND_H = 80;
export const GROUND_Y = BOARD_H - GROUND_H;
export const PIPE_W = 64;
export const CLASSIC_GAP = 160;

export function createBird(): BirdState {
  return {
    x: BOARD_W / 8,
    y: BOARD_H / 2,
    w: BIRD_W,
    h: BIRD_H,
    vy: 0,
    rot: 0,
    wing: 0,
  };
}

export function flapBird(bird: BirdState): void {
  bird.vy = FLAP_VY;
}

export function stepBird(bird: BirdState, frames = 1): void {
  bird.vy += GRAVITY * frames;
  bird.y = Math.max(0, bird.y + bird.vy * frames);
  const targetRot = Math.max(-0.45, Math.min(1.15, bird.vy / 10));
  bird.rot += (targetRot - bird.rot) * 0.25 * frames;
  bird.wing = (bird.wing + 0.35 * frames) % (Math.PI * 2);
}

export function hoverBird(bird: BirdState, time: number): void {
  bird.y = BOARD_H / 2 + Math.sin(time * 3) * 6;
  bird.vy = 0;
  bird.rot = Math.sin(time * 3) * 0.08;
  bird.wing = time * 8;
}

export function difficultyScale(streak: number, hard: boolean): {
  speed: number;
  gap: number;
  interval: number;
  choiceChance: number;
} {
  const t = Math.min(24, Math.max(0, streak));
  const speed = PIPE_SPEED * (1 + t * 0.018 + (hard ? 0.12 : 0));
  const gap = Math.max(hard ? 108 : 118, CLASSIC_GAP - t * 1.6 - (hard ? 12 : 0));
  const interval = Math.max(68, PIPE_INTERVAL_FRAMES - t * 0.6);
  const choiceChance = Math.min(0.72, 0.18 + t * 0.02);
  return { speed, gap, interval, choiceChance };
}
