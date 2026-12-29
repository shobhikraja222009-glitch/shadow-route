/* ==========================================================================
   Shadow Route — Game Initialization System & Main Loop
   ========================================================================== */

(function (global) {
  "use strict";

  const { GAME_CONFIG, GAME_STATES, LEVELS, AudioEngine, Player, Renderer } = global.ShadowRoute;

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
      this.hudTimer = document.getElementById("hud-timer");
      this.hudScore = document.getElementById("hud-score");
      this.caughtScreen = document.getElementById("caught-screen");
      this.caughtEyebrow = document.getElementById("caught-eyebrow");
      this.caughtHeading = document.getElementById("caught-heading");
      this.caughtStatus = document.getElementById("caught-status");
      this.retryBtn = document.getElementById("retry-btn");
      this.caughtMenuBtn = document.getElementById("caught-menu-btn");
      this.victoryScreen = document.getElementById("victory-screen");
      this.victoryHeading = document.getElementById("victory-heading");
      this.victoryStatus = document.getElementById("victory-status");
      this.victoryScore = document.getElementById("victory-score");
      this.victoryTime = document.getElementById("victory-time");
      this.nextLevelBtn = document.getElementById("next-level-btn");
      this.victoryMenuBtn = document.getElementById("victory-menu-btn");
      this.levelsScreen = document.getElementById("levels-screen");
      this.levelsBtn = document.getElementById("levels-btn");
      this.levelsBackBtn = document.getElementById("levels-back-btn");
      this.levelsGrid = document.getElementById("levels-grid");
      this.howtoScreen = document.getElementById("howto-screen");
      this.howtoBtn = document.getElementById("howto-btn");
      this.howtoBackBtn = document.getElementById("howto-back-btn");
      this.muteBtn = document.getElementById("mute-btn");
      this.volumeSlider = document.getElementById("volume-slider");
      this.pauseScreen = document.getElementById("pause-screen");
      this.pauseBtn = document.getElementById("pause-btn");
      this.resumeBtn = document.getElementById("resume-btn");
      this.pauseRetryBtn = document.getElementById("pause-retry-btn");
      this.pauseMenuBtn = document.getElementById("pause-menu-btn");

      if (!this.canvas || !this.canvas.getContext) {
        console.error("[ShadowRoute] Canvas element or 2D context not available.");
        return;
      }

      this.renderer = new Renderer(this.canvas);
      this.audio = AudioEngine ? new AudioEngine() : null;
      this.player = new Player();
      this.state = GAME_STATES.MENU;
      this.currentLevelIndex = 0;
      this.unlockedCount = this._loadUnlockedCount();
      this.completedLevels = this._loadCompletedLevels();
      this.guardStates = [];
      this.elapsedTime = 0;
      this.levelTime = 0;
      this.timeRemaining = 0;
      this.score = 0;
      this.penaltyCooldown = 0;
      this.penaltyFlashTimer = 0;
      this.lastTimestamp = 0;
      this.rafId = null;

      this._bindEvents();
      this._buildLevelsGrid();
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
        if (event.code === "Escape" || event.code === "KeyP") {
          if (this.state === GAME_STATES.PLAYING) {
            this.pauseGame();
            event.preventDefault();
            return;
          }
          if (this.state === GAME_STATES.PAUSED) {
            this.resumeGame();
            event.preventDefault();
            return;
          }
        }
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

      if (this.retryBtn) {
        this.retryBtn.addEventListener("click", () => this.retryLevel());
      }

      if (this.caughtMenuBtn) {
        this.caughtMenuBtn.addEventListener("click", () => this.returnToMenu());
      }

      if (this.nextLevelBtn) {
        this.nextLevelBtn.addEventListener("click", () => this.nextLevel());
      }

      if (this.victoryMenuBtn) {
        this.victoryMenuBtn.addEventListener("click", () => this.returnToMenu());
      }

      if (this.levelsBtn) {
        this.levelsBtn.addEventListener("click", () => {
          this._buildLevelsGrid();
          this._showOverlay(this.levelsScreen);
        });
      }

      if (this.levelsBackBtn) {
        this.levelsBackBtn.addEventListener("click", () => this.returnToMenu());
      }

      if (this.howtoBtn) {
        this.howtoBtn.addEventListener("click", () => this._showOverlay(this.howtoScreen));
      }

      if (this.howtoBackBtn) {
        this.howtoBackBtn.addEventListener("click", () => this.returnToMenu());
      }

      if (this.muteBtn && this.audio) {
        this.muteBtn.addEventListener("click", () => {
          const muted = this.audio.toggleMute();
          this.muteBtn.textContent = muted ? "MUTE" : "SFX";
          this.muteBtn.classList.toggle("is-muted", muted);
        });
      }

      if (this.volumeSlider && this.audio) {
        this.volumeSlider.addEventListener("input", (event) => {
          this.audio.setVolume(Number(event.target.value) / 100);
        });
      }

      if (this.pauseBtn) {
        this.pauseBtn.addEventListener("click", () => this.pauseGame());
      }

      if (this.resumeBtn) {
        this.resumeBtn.addEventListener("click", () => this.resumeGame());
      }

      if (this.pauseRetryBtn) {
        this.pauseRetryBtn.addEventListener("click", () => this.retryLevel());
      }

      if (this.pauseMenuBtn) {
        this.pauseMenuBtn.addEventListener("click", () => this.returnToMenu());
      }
    }

    pauseGame() {
      if (this.state !== GAME_STATES.PLAYING) return;
      this.state = GAME_STATES.PAUSED;
      this.player.resetInput();
      this._showOverlay(this.pauseScreen);
    }

    resumeGame() {
      if (this.state !== GAME_STATES.PAUSED) return;
      this.state = GAME_STATES.PLAYING;
      this.lastTimestamp = 0;
      this._showOverlay(null);
    }

    _loadUnlockedCount() {
      try {
        const raw = Number(global.localStorage.getItem("shadow_route_unlocked") || "1");
        return Math.max(1, Math.min(LEVELS.length, Number.isFinite(raw) ? raw : 1));
      } catch (_err) {
        return 1;
      }
    }

    _loadCompletedLevels() {
      try {
        const raw = JSON.parse(global.localStorage.getItem("shadow_route_completed") || "[]");
        return new Set(Array.isArray(raw) ? raw : []);
      } catch (_err) {
        return new Set();
      }
    }

    _saveProgress() {
      try {
        global.localStorage.setItem("shadow_route_unlocked", String(this.unlockedCount));
        global.localStorage.setItem(
          "shadow_route_completed",
          JSON.stringify(Array.from(this.completedLevels))
        );
      } catch (_err) {
        // Ignore storage quota / privacy mode errors
      }
    }

    _buildLevelsGrid() {
      if (!this.levelsGrid) return;
      this.levelsGrid.innerHTML = "";
      LEVELS.forEach((level, index) => {
        const isUnlocked = index < this.unlockedCount;
        const isCleared = this.completedLevels.has(level.id);

        const card = document.createElement("button");
        card.type = "button";
        card.className = `level-card${isUnlocked ? "" : " is-locked"}`;
        card.disabled = !isUnlocked;

        let badgeHtml = "";
        if (isCleared) {
          badgeHtml = `<span class="level-card-badge is-cleared">CLEARED</span>`;
        } else if (!isUnlocked) {
          badgeHtml = `<span class="level-card-badge is-locked">LOCKED</span>`;
        }

        card.innerHTML = `
          <span class="level-card-code">${level.code}</span>
          <span class="level-card-name">${level.name}</span>
          <span class="level-card-meta">${level.difficulty.toUpperCase()} · PAR ${level.parTimeSec}s</span>
          ${badgeHtml}
        `;

        if (isUnlocked) {
          card.addEventListener("click", () => {
            this.currentLevelIndex = index;
            this.startGame();
          });
        }
        this.levelsGrid.appendChild(card);
      });
    }

    _showOverlay(targetOverlay) {
      const overlays = [
        this.titleScreen,
        this.levelsScreen,
        this.howtoScreen,
        this.pauseScreen,
        this.caughtScreen,
        this.victoryScreen,
      ];
      overlays.forEach((el) => {
        if (!el) return;
        el.classList.toggle("is-visible", el === targetOverlay);
      });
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
          walkBlend: 1,
          pauseTimer: 0,
          alerted: false,
          alertLevel: 0,
        };
      });

      if (this.hudLevelBadge) this.hudLevelBadge.textContent = level.code;
      if (this.hudLevelName) this.hudLevelName.textContent = level.name;
      if (this.hudDifficulty) this.hudDifficulty.textContent = level.difficulty.toUpperCase();

      this.levelTime = 0;
      this.timeRemaining = level.parTimeSec || 45;
      this.penaltyCooldown = 0;
      this.penaltyFlashTimer = 0;
      this.player.spawnAt(level.spawn.col, level.spawn.row);
      this._updateHudStats();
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
          g.animPhase += dt * 2.4;
          g.walkBlend += (0 - g.walkBlend) * Math.min(1, dt * 8);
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
            g.walkBlend += (1 - g.walkBlend) * Math.min(1, dt * 8);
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

    _updateDetection(level, dt) {
      const decayRate = GAME_CONFIG.difficulty.alertDecayRate || 0.35;
      let anyAlerted = false;
      let maxAlert = 0;

      for (let i = 0; i < this.guardStates.length; i += 1) {
        const g = this.guardStates[i];
        // Safe zone protection: guards cannot detect the player while hidden in a shadow zone
        const sees = !this.player.inShadow && this._canGuardSeePlayer(g, this.player, level.walls);

        if (sees) {
          g.alerted = true;
          const dist = Math.hypot(this.player.x - g.x, this.player.y - g.y);
          const proximity = 1 - Math.min(1, dist / g.def.visionRange);
          const fillRate = 0.75 + proximity * 1.15;
          g.alertLevel = Math.min(1, g.alertLevel + fillRate * dt);
          anyAlerted = true;
        } else {
          g.alerted = false;
          g.alertLevel = Math.max(0, g.alertLevel - decayRate * dt);
        }

        if (g.alertLevel > maxAlert) maxAlert = g.alertLevel;
      }

      this.player.isDetected = anyAlerted;
      this.maxAlert = maxAlert;

      // Apply score penalty while actively detected by a guard
      if (anyAlerted) {
        if (this.audio) this.audio.playAlert(maxAlert > 0.6);
        this.penaltyCooldown -= dt;
        if (this.penaltyCooldown <= 0) {
          this.score = Math.max(0, this.score - 50);
          this.penaltyCooldown = 1.0;
          this.penaltyFlashTimer = 0.45;
        }
      } else {
        this.penaltyCooldown = Math.max(0, this.penaltyCooldown - dt);
      }

      if (this.penaltyFlashTimer > 0) {
        this.penaltyFlashTimer = Math.max(0, this.penaltyFlashTimer - dt);
      }

      this._updateStealthHud();
      this._updateHudStats();

      if (maxAlert >= 1) {
        this._triggerCaught();
      }
    }

    _updateHudStats() {
      if (this.hudTimer) {
        const secs = Math.max(0, Math.ceil(this.timeRemaining));
        const m = String(Math.floor(secs / 60)).padStart(2, "0");
        const s = String(secs % 60).padStart(2, "0");
        this.hudTimer.textContent = `${m}:${s}`;
        this.hudTimer.classList.toggle("is-warning", secs <= 15 && secs > 8);
        this.hudTimer.classList.toggle("is-critical", secs <= 8);
      }

      if (this.hudScore) {
        this.hudScore.textContent = `SCORE ${this.score}`;
        this.hudScore.classList.toggle("is-penalty", this.penaltyFlashTimer > 0);
      }
    }

    _checkExitReached(level) {
      const ts = GAME_CONFIG.canvas.tileSize;
      const ex = level.extraction;
      const x = ex.col * ts;
      const y = ex.row * ts;
      const w = ex.w * ts;
      const h = ex.h * ts;

      if (
        this.player.x >= x &&
        this.player.x <= x + w &&
        this.player.y >= y &&
        this.player.y <= y + h
      ) {
        this._triggerVictory(level);
      }
    }

    _triggerVictory(level) {
      this.state = GAME_STATES.LEVEL_COMPLETE;
      this.player.resetInput();
      if (this.audio) this.audio.playVictory();

      const timeBonus = Math.max(0, Math.round(this.timeRemaining * 25));
      const baseScore = 500 + level.id * 100;
      const stealthBonus = this.maxAlert < 0.05 ? 250 : 0;
      const levelScore = baseScore + timeBonus + stealthBonus;
      this.score += levelScore;

      // Mark sector cleared & unlock the next sector
      this.completedLevels.add(level.id);
      if (this.currentLevelIndex + 2 > this.unlockedCount) {
        this.unlockedCount = Math.min(LEVELS.length, this.currentLevelIndex + 2);
      }
      this._saveProgress();
      this._buildLevelsGrid();

      const isFinalLevel = this.currentLevelIndex >= LEVELS.length - 1;
      if (this.victoryHeading) {
        this.victoryHeading.textContent = isFinalLevel ? "MISSION COMPLETE" : "SECTOR CLEARED";
      }
      if (this.victoryStatus) {
        this.victoryStatus.textContent = isFinalLevel
          ? `All ${LEVELS.length} sectors infiltrated and cleared cleanly.`
          : `${level.name} extracted cleanly. Ready for the next sector.`;
      }
      if (this.victoryScore) this.victoryScore.textContent = String(this.score);
      if (this.victoryTime) this.victoryTime.textContent = `${this.levelTime.toFixed(1)}s`;
      if (this.nextLevelBtn) {
        this.nextLevelBtn.textContent = isFinalLevel ? "Play Again" : "Next Sector";
      }
      if (this.victoryScreen) this.victoryScreen.classList.add("is-visible");
    }

    nextLevel() {
      if (this.victoryScreen) this.victoryScreen.classList.remove("is-visible");
      if (this.currentLevelIndex >= LEVELS.length - 1) {
        this.score = 0;
        this._loadLevel(0);
      } else {
        this._loadLevel(this.currentLevelIndex + 1);
      }
      this.state = GAME_STATES.PLAYING;
      if (this.gameHud) this.gameHud.hidden = false;
    }

    _triggerCaught(reason = "detected") {
      this.state = GAME_STATES.CAUGHT;
      this.player.resetInput();
      if (this.audio) this.audio.playDefeat();
      if (reason === "timeout") {
        if (this.caughtEyebrow) this.caughtEyebrow.textContent = "MISSION FAILED";
        if (this.caughtHeading) this.caughtHeading.textContent = "TIME EXPIRED";
        if (this.caughtStatus) {
          this.caughtStatus.textContent = "The extraction window closed before you reached the exit.";
        }
      } else {
        if (this.caughtEyebrow) this.caughtEyebrow.textContent = "COVER BLOWN";
        if (this.caughtHeading) this.caughtHeading.textContent = "DETECTED";
        if (this.caughtStatus) {
          this.caughtStatus.textContent =
            "A security sentry spotted you outside shadow cover. Time your move and stay in the dark.";
        }
      }
      this._showOverlay(this.caughtScreen);
    }

    retryLevel() {
      this._showOverlay(null);
      this.maxAlert = 0;
      this.penaltyCooldown = 0;
      this.penaltyFlashTimer = 0;
      this.lastTimestamp = 0;
      this.state = GAME_STATES.PLAYING;
      this._loadLevel(this.currentLevelIndex);
      if (this.gameHud) this.gameHud.hidden = false;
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
      if (this.audio) this.audio.startMusic();
      this._showOverlay(null);
      if (this.gameHud) this.gameHud.hidden = false;
      this._loadLevel(this.currentLevelIndex);
    }

    returnToMenu() {
      this.state = GAME_STATES.MENU;
      this.player.resetInput();
      this._showOverlay(this.titleScreen);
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

      if (this.state === GAME_STATES.MENU) {
        this.elapsedTime += dt;
        this.renderer.updateAmbient(dt);
        this.renderer.drawMenuScene(this.elapsedTime);
      } else if (this.state === GAME_STATES.PLAYING) {
        this.elapsedTime += dt;
        const level = LEVELS[this.currentLevelIndex];
        this.levelTime += dt;
        this.timeRemaining = Math.max(0, this.timeRemaining - dt);
        this.renderer.updateAmbient(dt);
        this.player.update(dt, level);
        if (this.player.isMoving && this.audio) {
          this.audio.playFootstep(this.player.inShadow);
        }
        this._updateGuards(dt);
        this._updateDetection(level, dt);
        if (this.state === GAME_STATES.PLAYING && this.timeRemaining <= 0) {
          this._triggerCaught("timeout");
        }
        if (this.state === GAME_STATES.PLAYING) {
          this._checkExitReached(level);
        }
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
