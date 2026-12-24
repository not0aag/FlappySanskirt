import "./styles.css";
import { Chiptune } from "./audio/synth";
import { dailySeed, utcDateKey } from "./core/rng";
import { FixedLoop } from "./core/loop";
import type { GameMode, Phase, SaveData } from "./core/types";
import { medalFor, shareGrid } from "./game/scoring";
import { createWorld, flapWorld, stepWorld, type World } from "./game/world";
import { masteryGlyphs } from "./learn/content";
import { loadSprites } from "./render/assets";
import { Renderer } from "./render/renderer";
import {
  loadSave,
  noteMastery,
  recordScore,
  writeSave,
} from "./progress/storage";
import { ACHIEVEMENTS, UNLOCKABLES, evaluateAchievements, evaluateUnlocks } from "./progress/unlocks";

const MODE_LABEL: Record<GameMode, string> = {
  classic: "Classic Flight",
  aksara: "Aksara Gate",
  sankhya: "Sankhya Run",
  drill: "Lipi Drill",
  daily: "Daily Flight",
};

class GameApp {
  private save: SaveData = loadSave();
  private audio = new Chiptune(this.save.settings);
  private phase: Phase = "title";
  private mode: GameMode = "classic";
  private world: World = createWorld("classic", Date.now(), this.save.settings.hard);
  private renderer: Renderer;
  private loop: FixedLoop;
  private root: HTMLElement;
  private overlay: HTMLElement;
  private lastShare = "";
  private overAt = 0;
  private copyNote = "";

  constructor(root: HTMLElement) {
    this.root = root;
    this.root.innerHTML = `
      <div class="shell">
        <aside class="side" id="side-left"></aside>
        <div class="stage">
          <canvas id="board" width="360" height="640" aria-label="Akṣara Flight playfield"></canvas>
          <div class="overlay interactive" id="overlay"></div>
          <div class="touch-hint">SPACE / TAP / X</div>
        </div>
        <aside class="side" id="side-right"></aside>
      </div>
    `;
    const canvas = this.root.querySelector("#board") as HTMLCanvasElement;
    this.overlay = this.root.querySelector("#overlay") as HTMLElement;
    this.renderer = new Renderer(canvas);
    this.loop = new FixedLoop(
      () => this.update(),
      () => this.draw(),
    );
    this.bind(canvas);
    this.renderChrome();
    this.showTitle();
    this.loop.start();
    void this.boot();
  }

  private async boot(): Promise<void> {
    try {
      const sprites = await loadSprites();
      this.renderer.setSprites(sprites);
    } catch (error) {
      console.error(error);
    }
    await document.fonts.ready;
  }

  private bind(canvas: HTMLCanvasElement): void {
    const flap = (event?: Event) => {
      event?.preventDefault();
      void this.audio.unlock();
      if (this.phase === "title" || this.phase === "gameover") return;
      if (this.phase === "paused") return;
      if (this.phase === "ready" || this.phase === "playing") {
        this.phase = "playing";
        flapWorld(this.world);
        this.audio.flap();
        this.overlay.classList.add("hidden");
        this.overlay.classList.remove("interactive");
      }
    };
    canvas.addEventListener("pointerdown", flap);
    window.addEventListener("keydown", (event) => {
      if (event.repeat) return;
      if (event.code === "Space" || event.code === "ArrowUp" || event.code === "KeyX") {
        if (this.phase === "gameover") {
          event.preventDefault();
          if (performance.now() - this.overAt > 500) this.begin(this.mode);
          return;
        }
        flap(event);
      }
      if (event.code === "KeyP" || event.code === "Escape") {
        if (this.phase === "playing") this.pause();
        else if (this.phase === "paused") this.resume();
      }
      if (event.code === "KeyM") this.toggleMute();
    });
    window.addEventListener("resize", () => this.renderer.resize());
  }

  private seedFor(mode: GameMode): number {
    if (mode === "daily") return dailySeed();
    return (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
  }

  private begin(mode: GameMode): void {
    this.mode = mode;
    this.world = createWorld(mode, this.seedFor(mode), this.save.settings.hard);
    this.phase = "ready";
    this.overlay.classList.add("hidden");
    this.overlay.classList.remove("interactive");
    this.audio.swoosh();
    if (!this.save.settings.mute) this.audio.startMusic();
    this.renderChrome();
  }

  private pause(): void {
    this.phase = "paused";
    this.audio.stopMusic();
    this.showPause();
  }

  private resume(): void {
    this.phase = "playing";
    this.overlay.classList.add("hidden");
    if (!this.save.settings.mute) this.audio.startMusic();
  }

  private toggleMute(): void {
    this.save.settings.mute = !this.save.settings.mute;
    this.audio.setSettings(this.save.settings);
    writeSave(this.save);
    if (this.save.settings.mute) this.audio.stopMusic();
    else if (this.phase === "playing") this.audio.startMusic();
    this.renderChrome();
  }

  private update(): void {
    if (this.phase === "title" || this.phase === "gameover" || this.phase === "paused") {
      if (this.phase === "title") stepWorld(this.world);
      return;
    }
    if (this.phase === "ready") {
      stepWorld(this.world);
      return;
    }
    stepWorld(this.world);
    for (const event of this.world.events) {
      if (event.type === "score") this.audio.score();
      if (event.type === "correct") {
        this.audio.correct();
        if (event.text) this.save = noteMastery(this.save, event.text, true);
      }
      if (event.type === "wrong") {
        this.audio.wrong();
        if (event.text) this.save = noteMastery(this.save, event.text, false);
      }
      if (event.type === "hit") this.audio.hit();
    }
    if (!this.world.alive) this.finish();
  }

  private finish(): void {
    this.phase = "gameover";
    this.overAt = performance.now();
    this.copyNote = "";
    this.audio.stopMusic();
    const medal = medalFor(this.world.run.score);
    const date = utcDateKey();
    this.save = recordScore(this.save, this.mode, this.world.run.score, this.world.run.bestStreak, date);
    const unlocks = evaluateUnlocks(this.save, this.mode, this.world.run.score, this.world.run.bestStreak, medal);
    const achievements = evaluateAchievements(
      this.save,
      this.mode,
      this.world.run.score,
      this.world.run.bestStreak,
      this.world.run.correct,
    );
    this.save.unlocks = [...this.save.unlocks, ...unlocks];
    this.save.achievements = [...this.save.achievements, ...achievements];
    this.lastShare = shareGrid(this.world.run.glyphs, this.world.run.score, date, this.mode);
    if (this.mode === "daily") {
      this.save.daily = {
        date,
        score: this.world.run.score,
        streak: this.world.run.bestStreak,
        share: this.lastShare,
      };
    }
    writeSave(this.save);
    this.showGameOver(unlocks, achievements, medal);
    this.renderChrome();
  }

  private draw(): void {
    this.renderer.draw(
      this.world,
      {
        skin: this.save.selectedSkin,
        bg: this.save.selectedBg,
        settings: this.save.settings,
        best: this.save.best[this.mode],
      },
      this.phase === "title" ? "ready" : this.phase,
    );
  }

  private renderChrome(): void {
    const left = this.root.querySelector("#side-left");
    const right = this.root.querySelector("#side-right");
    if (left) {
      left.innerHTML = `
        <div class="brand">AKSARA FLIGHT</div>
        <p class="deva">अक्षर</p>
        <p class="small muted">Read the gate. Hold the streak. One button, classic pipes.</p>
        <p class="small">Best classic ${this.save.best.classic}</p>
        <p class="small">Best Aksara ${this.save.best.aksara}</p>
        <p class="small">Best Sankhya ${this.save.best.sankhya}</p>
      `;
    }
    if (right) {
      right.innerHTML = `
        <h2>TODAY</h2>
        <p class="small">${utcDateKey()}</p>
        <p class="small">${this.save.daily?.date === utcDateKey() ? `Daily best ${this.save.daily.score}` : "Daily run open"}</p>
        <h2>SOUND</h2>
        <p class="small">${this.save.settings.mute ? "Muted" : "Chiptune on"} · M to toggle</p>
        <p class="small">P / Esc pauses</p>
      `;
    }
  }

  private show(html: string): void {
    this.overlay.classList.remove("hidden");
    this.overlay.classList.add("interactive");
    this.overlay.innerHTML = `<div class="overlay-card">${html}</div>`;
  }

  private showTitle(): void {
    this.phase = "title";
    this.world = createWorld("classic", 1, this.save.settings.hard);
    this.show(`
      <div class="brand">A RETRO LIPI ARCADE</div>
      <h1>AKSARA<br/>FLIGHT</h1>
      <p class="deva">अ आ इ · क ख ग</p>
      <p class="small muted">Classic pipe physics. Sanskrit gates. Read fast, fly true.</p>
      <div class="menu">
        <button data-mode="classic">Classic Flight</button>
        <button data-mode="aksara">Aksara Gate</button>
        <button data-mode="sankhya">Sankhya Numbers</button>
        <button data-mode="drill">Vowel & Matra Drill</button>
        <button data-mode="daily">Daily Run</button>
        <button class="secondary" data-screen="stats">Mastery & Scores</button>
        <button class="ghost" data-screen="settings">Settings</button>
      </div>
      <p class="small muted">Made by Alen · began as FlapBird</p>
    `);
    this.overlay.querySelectorAll("[data-mode]").forEach((button) => {
      button.addEventListener("click", () => {
        void this.audio.unlock();
        this.begin((button as HTMLElement).dataset.mode as GameMode);
      });
    });
    this.overlay.querySelector("[data-screen=stats]")?.addEventListener("click", () => this.showStats());
    this.overlay.querySelector("[data-screen=settings]")?.addEventListener("click", () => this.showSettings());
  }

  private showPause(): void {
    this.show(`
      <h2>PAUSED</h2>
      <div class="menu">
        <button data-act="resume">Resume</button>
        <button class="secondary" data-act="menu">Title</button>
      </div>
    `);
    this.overlay.querySelector("[data-act=resume]")?.addEventListener("click", () => this.resume());
    this.overlay.querySelector("[data-act=menu]")?.addEventListener("click", () => this.showTitle());
  }

  private showGameOver(unlocks: string[], achievements: string[], medal: string): void {
    const unlockNames = unlocks
      .map((id) => UNLOCKABLES.find((item) => item.id === id)?.name ?? id)
      .join(", ");
    const featNames = achievements
      .map((id) => ACHIEVEMENTS.find((item) => item.id === id)?.name ?? id)
      .join(", ");
    const explain =
      this.world.run.lastExplain ||
      (this.mode === "classic" ? "Classic flight: thread the pipes and chase a medal." : "");
    this.show(`
      <h2>GAME OVER</h2>
      <p class="medal">${medal === "none" ? "NO MEDAL" : medal.toUpperCase()}</p>
      <p>SCORE ${this.world.run.score}</p>
      <p class="small">BEST ${this.save.best[this.mode]} · STREAK ${this.world.run.bestStreak}</p>
      <p class="small">${MODE_LABEL[this.mode]}</p>
      <p class="small muted">${explain}</p>
      ${unlockNames ? `<p class="small">Unlocked: ${unlockNames}</p>` : ""}
      ${featNames ? `<p class="small">Feat: ${featNames}</p>` : ""}
      <div class="menu">
        <button data-act="retry">Fly Again</button>
        <button class="secondary" data-act="share">${this.copyNote || "Copy Result"}</button>
        <button class="ghost" data-act="menu">Title</button>
      </div>
      <p class="small muted">Made by Alen</p>
    `);
    this.overlay.querySelector("[data-act=retry]")?.addEventListener("click", () => this.begin(this.mode));
    this.overlay.querySelector("[data-act=menu]")?.addEventListener("click", () => this.showTitle());
    this.overlay.querySelector("[data-act=share]")?.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(this.lastShare);
        this.copyNote = "Copied";
      } catch {
        this.copyNote = "Copy failed";
      }
      this.showGameOver(unlocks, achievements, medal);
    });
  }

  private showStats(): void {
    const cells = masteryGlyphs()
      .map((glyph) => {
        const cell = this.save.mastery[glyph];
        const ratio = cell && cell.seen > 0 ? cell.correct / cell.seen : 0;
        const cls = !cell ? "" : ratio >= 0.8 ? "hot" : "mid";
        return `<div class="cell ${cls}" title="${glyph}">${glyph}</div>`;
      })
      .join("");
    const boards = (["classic", "aksara", "sankhya", "drill", "daily"] as GameMode[])
      .map((mode) => {
        const rows = this.save.leaderboards[mode]
          .slice(0, 3)
          .map((row) => `<div class="small">${row.score} · streak ${row.streak}</div>`)
          .join("") || `<div class="small muted">No runs yet</div>`;
        return `<p class="small">${MODE_LABEL[mode]}</p>${rows}`;
      })
      .join("");
    const feats = ACHIEVEMENTS.map((item) => {
      const got = this.save.achievements.includes(item.id);
      return `<div class="small">${got ? "◆" : "◇"} ${item.name}</div>`;
    }).join("");
    this.show(`
      <h2>MASTERY</h2>
      <div class="grid">${cells}</div>
      <h2>LEDGERS</h2>
      ${boards}
      <h2>FEATS</h2>
      ${feats}
      <div class="menu"><button data-act="menu">Back</button></div>
    `);
    this.overlay.querySelector("[data-act=menu]")?.addEventListener("click", () => this.showTitle());
  }

  private showSettings(): void {
    const skins = UNLOCKABLES.filter((item) => item.kind === "skin")
      .map((item) => {
        const open = this.save.unlocks.includes(item.id);
        return `<button class="${this.save.selectedSkin === item.id ? "" : "secondary"}" data-skin="${item.id}" ${open ? "" : "disabled"}">${open ? item.name : `${item.name} (locked)`}</button>`;
      })
      .join("");
    const bgs = UNLOCKABLES.filter((item) => item.kind === "bg")
      .map((item) => {
        const open = this.save.unlocks.includes(item.id);
        return `<button class="${this.save.selectedBg === item.id ? "" : "secondary"}" data-bg="${item.id}" ${open ? "" : "disabled"}">${open ? item.name : `${item.name} (locked)`}</button>`;
      })
      .join("");
    this.show(`
      <h2>SETTINGS</h2>
      <label class="toggle">Mute <input type="checkbox" data-set="mute" ${this.save.settings.mute ? "checked" : ""}/></label>
      <label class="toggle">Hard mode <input type="checkbox" data-set="hard" ${this.save.settings.hard ? "checked" : ""}/></label>
      <label class="toggle">Reduced motion <input type="checkbox" data-set="reducedMotion" ${this.save.settings.reducedMotion ? "checked" : ""}/></label>
      <label class="toggle">Shape cues <input type="checkbox" data-set="colorblind" ${this.save.settings.colorblind ? "checked" : ""}/></label>
      <label class="toggle">Volume <input type="range" min="0" max="1" step="0.05" data-set="volume" value="${this.save.settings.volume}"/></label>
      <h2>SKINS</h2>
      <div class="menu">${skins}</div>
      <h2>SKIES</h2>
      <div class="menu">${bgs}</div>
      <div class="menu"><button data-act="menu">Back</button></div>
    `);
    this.overlay.querySelectorAll("[data-set]").forEach((input) => {
      input.addEventListener("change", () => {
        const el = input as HTMLInputElement;
        const key = el.dataset.set as keyof SaveData["settings"];
        if (key === "volume") this.save.settings.volume = Number(el.value);
        else if (key === "mute" || key === "hard" || key === "reducedMotion" || key === "colorblind") {
          this.save.settings[key] = el.checked;
        }
        this.audio.setSettings(this.save.settings);
        writeSave(this.save);
      });
    });
    this.overlay.querySelectorAll("[data-skin]").forEach((button) => {
      button.addEventListener("click", () => {
        this.save.selectedSkin = (button as HTMLElement).dataset.skin ?? "classic-bird";
        writeSave(this.save);
        this.showSettings();
      });
    });
    this.overlay.querySelectorAll("[data-bg]").forEach((button) => {
      button.addEventListener("click", () => {
        this.save.selectedBg = (button as HTMLElement).dataset.bg ?? "day-city";
        writeSave(this.save);
        this.showSettings();
      });
    });
    this.overlay.querySelector("[data-act=menu]")?.addEventListener("click", () => this.showTitle());
  }
}

const root = document.getElementById("app");
if (!root) throw new Error("Missing #app");
new GameApp(root);
