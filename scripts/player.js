/* ==========================================================================
   Shadow Route — Player Entity, Controls, Physics & Animation State
   ========================================================================== */

(function (global) {
  "use strict";

  const { GAME_CONFIG } = global.ShadowRoute;

  const KEY_MAP = Object.freeze({
    ArrowUp: "up",
    KeyW: "up",
    ArrowDown: "down",
    KeyS: "down",
    ArrowLeft: "left",
    KeyA: "left",
    ArrowRight: "right",
    KeyD: "right",
  });

  function normalizeAngleDiff(diff) {
    let d = diff;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  class Player {
    constructor() {
      const cfg = GAME_CONFIG.player;
      this.radius = cfg.radius;
      this.walkSpeed = cfg.walkSpeed;
      this.acceleration = cfg.acceleration;
      this.friction = cfg.friction;
      this.turnSpeed = cfg.turnSpeed;
      this.walkCycleSpeed = cfg.walkCycleSpeed;
      this.idlePulseSpeed = cfg.idlePulseSpeed;

      this.x = 0;
      this.y = 0;
      this.vx = 0;
      this.vy = 0;

      this.facingAngle = 0;
      this.targetAngle = 0;
      this.animState = "idle";
      this.animPhase = 0;
      this.walkBlend = 0;
      this.footstepTimer = 0;
      this.trail = [];
      this.isMoving = false;
      this.inShadow = false;
      this.shadowBlend = 0;
      this.shadowFeedbackTimer = 0;
      this.shadowFeedbackType = null;
      this.isDetected = false;

      this.keys = {
        up: false,
        down: false,
        left: false,
        right: false,
      };
    }

    spawnAt(col, row) {
      const ts = GAME_CONFIG.canvas.tileSize;
      this.x = col * ts;
      this.y = row * ts;
      this.vx = 0;
      this.vy = 0;
      this.facingAngle = 0;
      this.targetAngle = 0;
      this.animState = "idle";
      this.animPhase = 0;
      this.walkBlend = 0;
      this.footstepTimer = 0;
      this.trail = [];
      this.isMoving = false;
      this.inShadow = false;
      this.shadowBlend = 0;
      this.shadowFeedbackTimer = 0;
      this.shadowFeedbackType = null;
      this.isDetected = false;
      this.resetInput();
    }

    setKeyState(code, isDown) {
      const action = KEY_MAP[code];
      if (!action) return false;
      this.keys[action] = isDown;
      return true;
    }

    resetInput() {
      this.keys.up = false;
      this.keys.down = false;
      this.keys.left = false;
      this.keys.right = false;
    }

    update(dt, level) {
      // Read directional input
      let inputX = 0;
      let inputY = 0;
      if (this.keys.left) inputX -= 1;
      if (this.keys.right) inputX += 1;
      if (this.keys.up) inputY -= 1;
      if (this.keys.down) inputY += 1;

      const hasInput = inputX !== 0 || inputY !== 0;

      if (hasInput) {
        const len = Math.hypot(inputX, inputY);
        const dirX = inputX / len;
        const dirY = inputY / len;

        const targetVx = dirX * this.walkSpeed;
        const targetVy = dirY * this.walkSpeed;

        this.vx = this._moveToward(this.vx, targetVx, this.acceleration * dt);
        this.vy = this._moveToward(this.vy, targetVy, this.acceleration * dt);

        this.targetAngle = Math.atan2(dirY, dirX);
      } else {
        this.vx = this._moveToward(this.vx, 0, this.friction * dt);
        this.vy = this._moveToward(this.vy, 0, this.friction * dt);
      }

      // Smoothly rotate facing direction
      const angleDiff = normalizeAngleDiff(this.targetAngle - this.facingAngle);
      const maxTurn = this.turnSpeed * dt;
      if (Math.abs(angleDiff) <= maxTurn) {
        this.facingAngle = this.targetAngle;
      } else {
        this.facingAngle += Math.sign(angleDiff) * maxTurn;
      }

      // Integrate position
      this.x += this.vx * dt;
      this.y += this.vy * dt;

      // Resolve wall collisions (circle vs AABB)
      if (level && level.walls) {
        this._resolveWallCollisions(level.walls);
      }

      // Clamp to canvas boundaries
      const maxW = GAME_CONFIG.canvas.width - this.radius;
      const maxH = GAME_CONFIG.canvas.height - this.radius;
      if (this.x < this.radius) {
        this.x = this.radius;
        if (this.vx < 0) this.vx = 0;
      } else if (this.x > maxW) {
        this.x = maxW;
        if (this.vx > 0) this.vx = 0;
      }

      if (this.y < this.radius) {
        this.y = this.radius;
        if (this.vy < 0) this.vy = 0;
      } else if (this.y > maxH) {
        this.y = maxH;
        if (this.vy > 0) this.vy = 0;
      }

      // Update animation state & phase with smooth idle/walk cross-fade
      const speed = Math.hypot(this.vx, this.vy);
      this.isMoving = speed > 8;
      const targetWalkBlend = this.isMoving ? Math.min(1, speed / this.walkSpeed) : 0;
      this.walkBlend += (targetWalkBlend - this.walkBlend) * Math.min(1, dt * 10);

      if (this.isMoving) {
        this.animState = "walk";
        const speedRatio = Math.min(1.2, speed / this.walkSpeed);
        this.animPhase += dt * this.walkCycleSpeed * speedRatio;

        // Spawn subtle footstep dust trail while walking
        this.footstepTimer -= dt;
        if (this.footstepTimer <= 0) {
          this.trail.push({
            x: this.x - Math.cos(this.facingAngle) * 6,
            y: this.y - Math.sin(this.facingAngle) * 6,
            life: 1.0,
            radius: 3.2,
          });
          if (this.trail.length > 8) this.trail.shift();
          this.footstepTimer = 0.14;
        }
      } else {
        this.animState = "idle";
        this.animPhase += dt * this.idlePulseSpeed;
        this.footstepTimer = 0;
      }

      // Fade existing trail puffs
      for (let i = this.trail.length - 1; i >= 0; i -= 1) {
        this.trail[i].life -= dt * 2.4;
        if (this.trail[i].life <= 0) this.trail.splice(i, 1);
      }

      // Detect if inside any shadow cover zone
      const wasInShadow = this.inShadow;
      this.inShadow = Boolean(level && level.shadowZones && this._isInShadowZone(level.shadowZones));

      // Trigger enter/exit feedback transition
      if (this.inShadow !== wasInShadow) {
        this.shadowFeedbackTimer = 1.0;
        this.shadowFeedbackType = this.inShadow ? "enter" : "exit";
        if (this.inShadow) {
          this.isDetected = false;
        }
      }

      // Smoothly blend shadow visual state and decay transition feedback
      const targetBlend = this.inShadow ? 1 : 0;
      this.shadowBlend += (targetBlend - this.shadowBlend) * Math.min(1, dt * 8);
      if (this.shadowFeedbackTimer > 0) {
        this.shadowFeedbackTimer = Math.max(0, this.shadowFeedbackTimer - dt * 1.6);
      }
    }

    _moveToward(current, target, maxDelta) {
      if (Math.abs(target - current) <= maxDelta) return target;
      return current + Math.sign(target - current) * maxDelta;
    }

    _resolveWallCollisions(walls) {
      const ts = GAME_CONFIG.canvas.tileSize;
      const r = this.radius;

      for (let i = 0; i < walls.length; i += 1) {
        const w = walls[i];
        const rx = w.col * ts;
        const ry = w.row * ts;
        const rw = w.w * ts;
        const rh = w.h * ts;

        const closestX = Math.max(rx, Math.min(this.x, rx + rw));
        const closestY = Math.max(ry, Math.min(this.y, ry + rh));

        const dx = this.x - closestX;
        const dy = this.y - closestY;
        const distSq = dx * dx + dy * dy;

        if (distSq < r * r) {
          if (distSq > 0.0001) {
            const dist = Math.sqrt(distSq);
            const overlap = r - dist;
            this.x += (dx / dist) * overlap;
            this.y += (dy / dist) * overlap;
          } else {
            // Fallback if center is strictly inside the rectangle
            const leftPen = this.x - rx;
            const rightPen = rx + rw - this.x;
            const topPen = this.y - ry;
            const bottomPen = ry + rh - this.y;
            const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
            if (minPen === leftPen) this.x = rx - r;
            else if (minPen === rightPen) this.x = rx + rw + r;
            else if (minPen === topPen) this.y = ry - r;
            else this.y = ry + rh + r;
          }
        }
      }
    }

    _isInShadowZone(zones) {
      const ts = GAME_CONFIG.canvas.tileSize;
      for (let i = 0; i < zones.length; i += 1) {
        const z = zones[i];
        const x = z.col * ts;
        const y = z.row * ts;
        const w = z.w * ts;
        const h = z.h * ts;
        if (this.x >= x && this.x <= x + w && this.y >= y && this.y <= y + h) {
          return true;
        }
      }
      return false;
    }
  }

  global.ShadowRoute = global.ShadowRoute || {};
  global.ShadowRoute.Player = Player;
})(window);
