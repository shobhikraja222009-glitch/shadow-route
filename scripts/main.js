/* ==========================================================================
   Shadow Route — Game Initialization System & Main Loop
   ========================================================================== */

(function (global) {
  "use strict";

  const { GAME_CONFIG, GAME_STATES, LEVELS, Player, Renderer } = global.ShadowRoute;

  class ShadowRouteApp {
    constructor() {
      this.canvas = document.getElementById("game-canvas");
      this.titleScreen = document.getElementById("title-screen");
      this.startBtn = document.getElementById("start-btn");
      this.gameHud = document.getElementById("game-hud");
      this.menuBtn = document.getElementById("menu-btn");
      this.hudLevelBadge = document.getElementById("hud-level-badge");
      this.hudLevelName = document.getElementById("hud-level-name");
      this.hudDifficulty = document.getElementById("hud-difficulty");

      if (!this.canvas || !this.canvas.getContext) {
        console.error("[ShadowRoute] Canvas element or 2D context not available.");
        return;
      }

      this.renderer = new Renderer(this.canvas);
      this.player = new Player();
      this.state = GAME_STATES.MENU;
      this.currentLevelIndex = 0;
      this.guardStates = [];
      this.elapsedTime = 0;
      this.lastTimestamp = 0;
      this.rafId = null;

      this._bindEvents();
      this._resizeCanvas();
      this._loadLevel(0);
      this._startLoop();

      console.info(
        `[ShadowRoute] Initialized v${GAME_CONFIG.version} with ${LEVELS.length} planned levels.`
      );
    }

    _bindEvents() {
      window.addEventListener("resize", () => this._resizeCanvas());
      window.addEventListener("blur", () => this.player.resetInput());

      window.addEventListener("keydown", (event) => {
        if (this.state !== GAME_STATES.PLAYING) return;
        if (this.player.setKeyState(event.code, true)) {
          event.preventDefault();
        }
      });

      window.addEventListener("keyup", (event) => {
        this.player.setKeyState(event.code, false);
      });

      if (this.startBtn) {
        this.startBtn.addEventListener("click", () => this.startGame());
      }

      if (this.menuBtn) {
        this.menuBtn.addEventListener("click", () => this.returnToMenu());
      }
    }

    _resizeCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const viewport = this.canvas.parentElement;
      const vw = viewport ? viewport.clientWidth : window.innerWidth;
      const vh = viewport ? viewport.clientHeight : window.innerHeight;

      const logicalW = GAME_CONFIG.canvas.width;
      const logicalH = GAME_CONFIG.canvas.height;
      const scale = Math.min(vw / logicalW, vh / logicalH);

      const cssW = Math.max(1, Math.floor(logicalW * scale));
      const cssH = Math.max(1, Math.floor(logicalH * scale));

      this.canvas.style.width = `${cssW}px`;
      this.canvas.style.height = `${cssH}px`;
      this.canvas.width = Math.floor(logicalW * dpr);
      this.canvas.height = Math.floor(logicalH * dpr);

      const ctx = this.renderer.ctx;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    _loadLevel(index) {
      const safeIndex = Math.max(0, Math.min(index, LEVELS.length - 1));
      this.currentLevelIndex = safeIndex;
      const level = LEVELS[safeIndex];
      const ts = GAME_CONFIG.canvas.tileSize;

      this.guardStates = level.guards.map((def) => {
        const start = def.waypoints[0];
        const next = def.waypoints[1] || start;
        return {
          def,
          x: start.col * ts,
          y: start.row * ts,
          targetIndex: def.waypoints.length > 1 ? 1 : 0,
          angle: Math.atan2((next.row - start.row) * ts, (next.col - start.col) * ts),
        };
      });

      if (this.hudLevelBadge) this.hudLevelBadge.textContent = level.code;
      if (this.hudLevelName) this.hudLevelName.textContent = level.name;
      if (this.hudDifficulty) this.hudDifficulty.textContent = level.difficulty.toUpperCase();

      this.player.spawnAt(level.spawn.col, level.spawn.row);
    }

    _updateGuards(dt) {
      const ts = GAME_CONFIG.canvas.tileSize;
      for (let i = 0; i < this.guardStates.length; i += 1) {
        const g = this.guardStates[i];
        const waypoints = g.def.waypoints;
        if (waypoints.length < 2) continue;

        const target = waypoints[g.targetIndex];
        const tx = target.col * ts;
        const ty = target.row * ts;
        const dx = tx - g.x;
        const dy = ty - g.y;
        const dist = Math.hypot(dx, dy);

        if (dist < 4) {
          g.targetIndex = (g.targetIndex + 1) % waypoints.length;
        } else {
          const step = g.def.speed * dt;
          g.x += (dx / dist) * Math.min(step, dist);
          g.y += (dy / dist) * Math.min(step, dist);
          g.angle = Math.atan2(dy, dx);
        }
      }
    }

    startGame() {
      this.state = GAME_STATES.PLAYING;
      if (this.titleScreen) this.titleScreen.classList.remove("is-visible");
      if (this.gameHud) this.gameHud.hidden = false;
      this._loadLevel(this.currentLevelIndex);
    }

    returnToMenu() {
      this.state = GAME_STATES.MENU;
      this.player.resetInput();
      if (this.titleScreen) this.titleScreen.classList.add("is-visible");
      if (this.gameHud) this.gameHud.hidden = true;
    }

    _tick(timestamp) {
      if (!this.lastTimestamp) this.lastTimestamp = timestamp;
      const rawDt = (timestamp - this.lastTimestamp) / 1000;
      const dt = Math.max(
        GAME_CONFIG.canvas.minDelta,
        Math.min(GAME_CONFIG.canvas.maxDelta, rawDt)
      );
      this.lastTimestamp = timestamp;
      this.elapsedTime += dt;

      if (this.state === GAME_STATES.MENU) {
        this.renderer.updateAmbient(dt);
        this.renderer.drawMenuScene(this.elapsedTime);
      } else if (this.state === GAME_STATES.PLAYING) {
        const level = LEVELS[this.currentLevelIndex];
        this.player.update(dt, level);
        this._updateGuards(dt);
        this.renderer.drawLevelScene(
          level,
          this.guardStates,
          this.player,
          this.elapsedTime
        );
      }

      this.rafId = window.requestAnimationFrame((ts) => this._tick(ts));
    }

    _startLoop() {
      if (this.rafId !== null) window.cancelAnimationFrame(this.rafId);
      this.rafId = window.requestAnimationFrame((ts) => this._tick(ts));
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    global.ShadowRoute.app = new ShadowRouteApp();
  });
})(window);
