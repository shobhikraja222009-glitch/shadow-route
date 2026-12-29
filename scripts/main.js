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
      this.hudStealthStatus = document.getElementById("hud-stealth-status");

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
        const initAngle = Math.atan2((next.row - start.row) * ts, (next.col - start.col) * ts);
        return {
          def,
          x: start.col * ts,
          y: start.row * ts,
          targetIndex: def.waypoints.length > 1 ? 1 : 0,
          angle: initAngle,
          targetAngle: initAngle,
          animPhase: Math.random() * Math.PI * 2,
          animState: "walk",
          pauseTimer: 0,
          alerted: false,
        };
      });

      if (this.hudLevelBadge) this.hudLevelBadge.textContent = level.code;
      if (this.hudLevelName) this.hudLevelName.textContent = level.name;
      if (this.hudDifficulty) this.hudDifficulty.textContent = level.difficulty.toUpperCase();

      this.player.spawnAt(level.spawn.col, level.spawn.row);
    }

    _updateGuards(dt) {
      const ts = GAME_CONFIG.canvas.tileSize;
      const turnRate = 4.2; // radians per second for smooth turning

      for (let i = 0; i < this.guardStates.length; i += 1) {
        const g = this.guardStates[i];
        const waypoints = g.def.waypoints;
        if (waypoints.length < 2) continue;

        if (g.pauseTimer > 0) {
          g.pauseTimer = Math.max(0, g.pauseTimer - dt);
          g.animState = "idle";
          g.animPhase += dt * 2.2;
        } else {
          const target = waypoints[g.targetIndex];
          const tx = target.col * ts;
          const ty = target.row * ts;
          const dx = tx - g.x;
          const dy = ty - g.y;
          const dist = Math.hypot(dx, dy);

          if (dist < 4) {
            g.targetIndex = (g.targetIndex + 1) % waypoints.length;
            const nextWp = waypoints[g.targetIndex];
            g.targetAngle = Math.atan2(
              (nextWp.row - target.row) * ts,
              (nextWp.col - target.col) * ts
            );
            g.pauseTimer = 0.55;
            g.animState = "idle";
          } else {
            g.targetAngle = Math.atan2(dy, dx);
            const step = g.def.speed * dt;
            g.x += (dx / dist) * Math.min(step, dist);
            g.y += (dy / dist) * Math.min(step, dist);
            g.animState = "walk";
            g.animPhase += dt * 7.5 * (g.def.speed / 75);
          }
        }

        // Smooth shortest-arc turning toward targetAngle
        let diff = g.targetAngle - g.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const maxTurn = turnRate * dt;
        if (Math.abs(diff) <= maxTurn) {
          g.angle = g.targetAngle;
        } else {
          g.angle += Math.sign(diff) * maxTurn;
        }
      }
    }

    _updateDetection(level) {
      // Safe zone protection: guards cannot detect the player while hidden in a shadow zone
      if (this.player.inShadow) {
        for (let i = 0; i < this.guardStates.length; i += 1) {
          this.guardStates[i].alerted = false;
        }
        this.player.isDetected = false;
        this._updateStealthHud();
        return;
      }

      let detected = false;
      for (let i = 0; i < this.guardStates.length; i += 1) {
        const sees = this._canGuardSeePlayer(this.guardStates[i], this.player, level.walls);
        this.guardStates[i].alerted = sees;
        if (sees) detected = true;
      }

      this.player.isDetected = detected;
      this._updateStealthHud();
    }

    _canGuardSeePlayer(guard, player, walls) {
      const dx = player.x - guard.x;
      const dy = player.y - guard.y;
      const dist = Math.hypot(dx, dy);
      if (dist > guard.def.visionRange) return false;

      const angleToPlayer = Math.atan2(dy, dx);
      let diff = angleToPlayer - guard.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;

      const halfCone = ((guard.def.visionAngleDeg * Math.PI) / 180) * 0.5;
      if (Math.abs(diff) > halfCone) return false;

      // Simple ray-march line-of-sight check against walls
      const ts = GAME_CONFIG.canvas.tileSize;
      const steps = Math.max(4, Math.ceil(dist / 12));
      for (let s = 1; s < steps; s += 1) {
        const t = s / steps;
        const px = guard.x + dx * t;
        const py = guard.y + dy * t;
        for (let w = 0; w < walls.length; w += 1) {
          const wall = walls[w];
          const wx = wall.col * ts;
          const wy = wall.row * ts;
          if (px >= wx && px <= wx + wall.w * ts && py >= wy && py <= wy + wall.h * ts) {
            return false;
          }
        }
      }
      return true;
    }

    _updateStealthHud() {
      if (!this.hudStealthStatus) return;
      this.hudStealthStatus.classList.remove("is-hidden", "is-exposed", "is-alert");
      if (this.player.isDetected) {
        this.hudStealthStatus.textContent = "SPOTTED";
        this.hudStealthStatus.classList.add("is-alert");
      } else if (this.player.inShadow) {
        this.hudStealthStatus.textContent = "HIDDEN";
        this.hudStealthStatus.classList.add("is-hidden");
      } else {
        this.hudStealthStatus.textContent = "EXPOSED";
        this.hudStealthStatus.classList.add("is-exposed");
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
        this._updateDetection(level);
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
