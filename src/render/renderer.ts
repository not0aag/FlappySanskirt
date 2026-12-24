import type { Gate, Settings } from "../core/types";
import { BOARD_H, BOARD_W, GROUND_Y } from "../game/physics";
import type { World } from "../game/world";
import { SKIN_TINT, type Sprites } from "./assets";

export interface ViewState {
  skin: string;
  bg: string;
  settings: Settings;
  best: number;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function mix(c1: string, c2: string, t: number): string {
  const p = (hex: string) => [
    Number.parseInt(hex.slice(1, 3), 16),
    Number.parseInt(hex.slice(3, 5), 16),
    Number.parseInt(hex.slice(5, 7), 16),
  ];
  const a = p(c1);
  const b = p(c2);
  const m = a.map((v, i) => Math.round(lerp(v, b[i] as number, t)));
  return `rgb(${m[0]}, ${m[1]}, ${m[2]})`;
}

function drawPixelText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  color: string,
  align: CanvasTextAlign = "left",
  font = "Press Start 2P",
): void {
  ctx.font = `${size}px "${font}", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "top";
  ctx.fillStyle = "#1a1020";
  ctx.fillText(text, x + 2, y + 2);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

export class Renderer {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  sprites: Sprites | null = null;
  scale = 1;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D unavailable");
    this.ctx = ctx;
    this.resize();
  }

  setSprites(sprites: Sprites): void {
    this.sprites = sprites;
  }

  resize(): void {
    const dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
    const parent = this.canvas.parentElement;
    const maxW = parent?.clientWidth ?? window.innerWidth;
    const maxH = parent?.clientHeight ?? window.innerHeight;
    const scale = Math.max(1, Math.floor(Math.min(maxW / BOARD_W, maxH / BOARD_H)));
    const cssW = scale >= 2 ? BOARD_W * scale : Math.min(maxW, (BOARD_W / BOARD_H) * maxH);
    const cssH = cssW * (BOARD_H / BOARD_W);
    this.scale = cssW / BOARD_W;
    this.canvas.style.width = `${cssW}px`;
    this.canvas.style.height = `${cssH}px`;
    this.canvas.width = Math.round(BOARD_W * dpr);
    this.canvas.height = Math.round(BOARD_H * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = this.scale < 2;
  }

  draw(world: World, view: ViewState, phase: string): void {
    const ctx = this.ctx;
    const night = view.settings.reducedMotion ? 0.15 : world.night;
    ctx.save();
    if (world.shake > 0 && !view.settings.reducedMotion) {
      ctx.translate((world.rng() - 0.5) * world.shake, (world.rng() - 0.5) * world.shake);
    }
    this.drawSky(world, view, night);
    this.drawParallax(world, night, view);
    for (const gate of world.gates) this.drawGate(gate, world, view, night);
    this.drawGround(world, night, view);
    this.drawBird(world, view);
    this.drawFx(world);
    this.drawWeather(world, view);
    this.drawHud(world, view, phase);
    if (world.flash > 0) {
      ctx.fillStyle = `rgba(255,255,220,${world.flash * 0.06})`;
      ctx.fillRect(0, 0, BOARD_W, BOARD_H);
    }
    ctx.restore();
  }

  private drawSky(world: World, view: ViewState, night: number): void {
    const ctx = this.ctx;
    if (world.mode === "classic" && this.sprites && view.bg === "day-city") {
      ctx.drawImage(this.sprites.bg, 0, 0, BOARD_W, BOARD_H);
      if (night > 0.45) {
        ctx.fillStyle = `rgba(10, 16, 48, ${(night - 0.45) * 0.85})`;
        ctx.fillRect(0, 0, BOARD_W, BOARD_H);
      }
      return;
    }
    const g = ctx.createLinearGradient(0, 0, 0, BOARD_H);
    if (view.bg === "monsoon") {
      g.addColorStop(0, mix("#6d87a8", "#1a2238", night));
      g.addColorStop(1, mix("#c5d0b8", "#2a3344", night));
    } else if (view.bg === "night-palace") {
      g.addColorStop(0, "#141a38");
      g.addColorStop(1, "#3a2a4a");
    } else {
      g.addColorStop(0, mix("#7ad0ff", "#1b2450", night));
      g.addColorStop(0.7, mix("#f3d7a1", "#3a2d58", night));
      g.addColorStop(1, mix("#e7c48a", "#2a2038", night));
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, BOARD_W, BOARD_H);
    ctx.fillStyle = night > 0.5 ? "#f4f1c8" : "#ffe08a";
    ctx.beginPath();
    ctx.arc(night > 0.5 ? 292 : 64, 72, night > 0.5 ? 16 : 22, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawParallax(world: World, night: number, view: ViewState): void {
    const ctx = this.ctx;
    if (world.mode === "classic" && view.bg === "day-city") return;
    const t = world.time;
    ctx.fillStyle = mix("#d9f3ff", "#2a3358", night);
    for (let i = 0; i < 4; i += 1) {
      const x = ((i * 110 - t * 0.15) % 420) - 40;
      ctx.fillRect(x, 70 + i * 8, 46, 10);
      ctx.fillRect(x + 10, 62 + i * 8, 28, 10);
    }
    ctx.fillStyle = mix("#8fbf7a", "#243848", night);
    ctx.beginPath();
    ctx.moveTo(0, 430);
    for (let x = 0; x <= BOARD_W; x += 20) {
      ctx.lineTo(x, 400 + Math.sin((x + t * 0.2) / 40) * 16);
    }
    ctx.lineTo(BOARD_W, GROUND_Y);
    ctx.lineTo(0, GROUND_Y);
    ctx.fill();
    ctx.fillStyle = mix("#c4a574", "#5a4a68", night);
    for (let i = 0; i < 6; i += 1) {
      const x = ((i * 70 - t * 0.45) % 430) - 30;
      ctx.fillRect(x, 470, 28, 90);
      ctx.fillRect(x + 6, 454, 16, 16);
    }
  }

  private drawGate(gate: Gate, world: World, view: ViewState, night: number): void {
    if (world.mode === "classic") {
      this.drawClassicPipes(gate);
      return;
    }
    const ctx = this.ctx;
    const stone = mix("#c9a36a", "#6d5a78", night);
    const edge = mix("#8a6232", "#3a2c44", night);
    const solidsTop = gate.openings[0]?.y ?? 0;
    ctx.fillStyle = stone;
    ctx.fillRect(gate.x, 0, gate.w, solidsTop);
    ctx.fillStyle = edge;
    ctx.fillRect(gate.x, 0, 4, solidsTop);
    ctx.fillRect(gate.x + gate.w - 4, 0, 4, solidsTop);
    const last = gate.openings[gate.openings.length - 1];
    if (last) {
      const y = last.y + last.h;
      ctx.fillStyle = stone;
      ctx.fillRect(gate.x, y, gate.w, GROUND_Y - y);
      ctx.fillStyle = edge;
      ctx.fillRect(gate.x, y, 4, GROUND_Y - y);
      ctx.fillRect(gate.x + gate.w - 4, y, 4, GROUND_Y - y);
    }
    if (gate.kind === "choice" && gate.openings.length === 2) {
      const upper = gate.openings[0];
      const lower = gate.openings[1];
      if (upper && lower) {
        const y = upper.y + upper.h;
        ctx.fillStyle = mix("#a67c45", "#4a3a55", night);
        ctx.fillRect(gate.x - 4, y, gate.w + 8, lower.y - y);
      }
    }
    for (const label of gate.labels) {
      const opening = gate.openings.find((item) => item.lane === label.lane) ?? gate.openings[0];
      if (!opening) continue;
      const cx = gate.x + gate.w / 2;
      const cy = opening.y + opening.h / 2;
      ctx.fillStyle = label.correct ? "rgba(255, 214, 90, 0.18)" : "rgba(20, 12, 24, 0.18)";
      ctx.fillRect(gate.x + 6, opening.y + 8, gate.w - 12, opening.h - 16);
      ctx.font = '28px "Noto Sans Devanagari", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#1a1020";
      ctx.fillText(label.glyph, cx + 1, cy + 1);
      ctx.fillStyle = "#fff6d8";
      ctx.fillText(label.glyph, cx, cy);
      if (view.settings.colorblind) {
        ctx.strokeStyle = "#fff6d8";
        ctx.lineWidth = 2;
        ctx.beginPath();
        if (label.cue === "circle") ctx.arc(cx, cy + 26, 6, 0, Math.PI * 2);
        else if (label.cue === "diamond") {
          ctx.moveTo(cx, cy + 20);
          ctx.lineTo(cx + 6, cy + 26);
          ctx.lineTo(cx, cy + 32);
          ctx.lineTo(cx - 6, cy + 26);
          ctx.closePath();
        } else ctx.rect(cx - 5, cy + 21, 10, 10);
        ctx.stroke();
      }
    }
    ctx.fillStyle = mix("#e6c36a", "#d8c48a", night);
    ctx.fillRect(gate.x - 6, (gate.openings[0]?.y ?? 40) - 10, gate.w + 12, 10);
    if (last) ctx.fillRect(gate.x - 6, last.y + last.h, gate.w + 12, 10);
  }

  private drawClassicPipes(gate: Gate): void {
    const ctx = this.ctx;
    const opening = gate.openings[0];
    if (!opening || !this.sprites) return;
    const topH = opening.y;
    ctx.drawImage(this.sprites.topPipe, gate.x, topH - 512, gate.w, 512);
    ctx.drawImage(this.sprites.bottomPipe, gate.x, opening.y + opening.h, gate.w, 512);
  }

  private drawGround(world: World, night: number, view: ViewState): void {
    const ctx = this.ctx;
    if (world.mode === "classic" && view.bg === "day-city" && this.sprites) {
      ctx.drawImage(this.sprites.bg, 0, GROUND_Y, BOARD_W, BOARD_H - GROUND_Y, 0, GROUND_Y, BOARD_W, BOARD_H - GROUND_Y);
    }
    ctx.fillStyle = mix("#d2b07a", "#6a5438", night);
    ctx.fillRect(0, GROUND_Y, BOARD_W, BOARD_H - GROUND_Y);
    ctx.fillStyle = mix("#73bf2e", "#2f5a38", night);
    ctx.fillRect(0, GROUND_Y, BOARD_W, 12);
    ctx.fillStyle = mix("#5a8f24", "#24482c", night);
    for (let x = -world.groundX; x < BOARD_W; x += 24) {
      ctx.fillRect(x, GROUND_Y + 12, 12, 6);
    }
    ctx.fillStyle = mix("#c4a060", "#4a3a28", night);
    for (let x = -world.groundX * 1.4; x < BOARD_W; x += 16) {
      ctx.fillRect(x, GROUND_Y + 28, 10, 4);
    }
  }

  private drawBird(world: World, view: ViewState): void {
    const ctx = this.ctx;
    const bird = world.bird;
    ctx.save();
    ctx.translate(bird.x + bird.w / 2, bird.y + bird.h / 2);
    ctx.rotate(bird.rot);
    const bob = Math.sin(bird.wing) * 1.5;
    if (this.sprites) {
      ctx.drawImage(this.sprites.bird, -bird.w / 2, -bird.h / 2 + bob, bird.w, bird.h);
      const tint = SKIN_TINT[view.skin];
      if (tint) {
        ctx.globalCompositeOperation = "source-atop";
        ctx.fillStyle = tint;
        ctx.globalAlpha = 0.35;
        ctx.fillRect(-bird.w / 2, -bird.h / 2 + bob, bird.w, bird.h);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = "source-over";
      }
    } else {
      ctx.fillStyle = "#f2c14e";
      ctx.fillRect(-16, -10, 28, 18);
    }
    ctx.restore();
  }

  private drawFx(world: World): void {
    const ctx = this.ctx;
    for (const p of world.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size);
    }
    ctx.globalAlpha = 1;
    for (const popup of world.popups) {
      drawPixelText(ctx, popup.text, popup.x, popup.y, 8, popup.color);
    }
  }

  private drawWeather(world: World, view: ViewState): void {
    if (view.settings.reducedMotion) return;
    const ctx = this.ctx;
    if (world.weather === "rain" || view.bg === "monsoon") {
      ctx.strokeStyle = "rgba(210,230,255,0.45)";
      ctx.lineWidth = 1;
      for (let i = 0; i < 28; i += 1) {
        const x = (i * 47 + world.time * 3) % BOARD_W;
        const y = (i * 89 + world.time * 8) % BOARD_H;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - 3, y + 10);
        ctx.stroke();
      }
    } else if (world.weather === "mist") {
      ctx.fillStyle = "rgba(230,230,240,0.08)";
      ctx.fillRect(0, 180, BOARD_W, 160);
    }
  }

  private drawHud(world: World, view: ViewState, phase: string): void {
    const ctx = this.ctx;
    drawPixelText(ctx, String(world.run.score), BOARD_W / 2, 18, 16, "#fff6d8", "center");
    if (world.mode !== "classic") {
      drawPixelText(ctx, `S${world.run.streak}`, BOARD_W - 12, 18, 8, "#fff6d8", "right");
    }
    if (world.mode !== "classic" && (phase === "playing" || phase === "ready" || phase === "paused")) {
      ctx.fillStyle = "rgba(18, 12, 28, 0.72)";
      ctx.fillRect(16, 48, BOARD_W - 32, 52);
      ctx.strokeStyle = "#e6c36a";
      ctx.strokeRect(16, 48, BOARD_W - 32, 52);
      const upcoming = world.gates.find((gate) => !gate.passed);
      const prompt = upcoming?.prompt ?? world.challenge.prompt;
      const promptHi = upcoming?.promptHi ?? world.challenge.promptHi;
      drawPixelText(ctx, prompt, BOARD_W / 2, 56, 8, "#ffe08a", "center");
      ctx.font = '20px "Noto Sans Devanagari", sans-serif';
      ctx.textAlign = "center";
      ctx.fillStyle = "#fff6d8";
      ctx.fillText(promptHi, BOARD_W / 2, 86);
      if (world.hard) drawPixelText(ctx, `LIFE ${world.run.lives}`, BOARD_W - 20, 104, 8, "#ffb0a0", "right");
    }
    if (phase === "ready") {
      drawPixelText(ctx, "TAP TO FLY", BOARD_W / 2, 300, 10, "#fff6d8", "center");
    }
    if (phase === "paused") {
      ctx.fillStyle = "rgba(10,8,18,0.45)";
      ctx.fillRect(0, 0, BOARD_W, BOARD_H);
      drawPixelText(ctx, "PAUSED", BOARD_W / 2, 280, 16, "#fff6d8", "center");
    }
    drawPixelText(ctx, `BEST ${view.best}`, 12, 18, 8, "#fff6d8");
  }
}
