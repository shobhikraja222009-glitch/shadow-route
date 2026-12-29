/* ==========================================================================
   Shadow Route — Canvas Renderer (Title Atmosphere & Level Blueprint)
   ========================================================================== */

(function (global) {
  "use strict";

  const { GAME_CONFIG } = global.ShadowRoute;
  const { palette, canvas: canvasCfg } = GAME_CONFIG;

  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.width = canvasCfg.width;
      this.height = canvasCfg.height;
      this.tileSize = canvasCfg.tileSize;
      this.ambientParticles = this._createAmbientParticles(42);
      this.staticFloorCanvas = this._buildStaticFloorCache();
    }

    _buildStaticFloorCache() {
      const off = document.createElement("canvas");
      off.width = this.width;
      off.height = this.height;
      const octx = off.getContext("2d");
      const ts = this.tileSize;

      octx.fillStyle = palette.floorBase;
      octx.fillRect(0, 0, this.width, this.height);

      octx.fillStyle = palette.floorAlt;
      for (let r = 0; r < canvasCfg.gridRows; r += 1) {
        for (let c = 0; c < canvasCfg.gridCols; c += 1) {
          if ((r + c) % 2 === 0) {
            octx.fillRect(c * ts, r * ts, ts, ts);
          }
        }
      }

      octx.strokeStyle = "rgba(96, 145, 190, 0.075)";
      octx.lineWidth = 1;
      octx.beginPath();
      for (let x = 0; x <= this.width; x += ts) {
        octx.moveTo(x + 0.5, 0);
        octx.lineTo(x + 0.5, this.height);
      }
      for (let y = 0; y <= this.height; y += ts) {
        octx.moveTo(0, y + 0.5);
        octx.lineTo(this.width, y + 0.5);
      }
      octx.stroke();
      return off;
    }

    _createAmbientParticles(count) {
      const particles = [];
      for (let i = 0; i < count; i += 1) {
        particles.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          radius: 0.9 + Math.random() * 1.9,
          speedX: (Math.random() - 0.5) * 14,
          speedY: -6 - Math.random() * 10,
          alpha: 0.14 + Math.random() * 0.34,
        });
      }
      return particles;
    }

    updateAmbient(dt) {
      for (let i = 0; i < this.ambientParticles.length; i += 1) {
        const p = this.ambientParticles[i];
        p.x += p.speedX * dt;
        p.y += p.speedY * dt;

        if (p.y < -10) {
          p.y = this.height + 10;
          p.x = Math.random() * this.width;
        }
        if (p.x < -10) p.x = this.width + 10;
        if (p.x > this.width + 10) p.x = -10;
      }
    }

    clear() {
      const ctx = this.ctx;
      ctx.fillStyle = palette.floorBase;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    drawGrid(alphaScale = 1) {
      const ctx = this.ctx;
      const step = this.tileSize;

      ctx.save();
      ctx.strokeStyle = `rgba(96, 145, 190, ${0.075 * alphaScale})`;
      ctx.lineWidth = 1;

      ctx.beginPath();
      for (let x = 0; x <= this.width; x += step) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, this.height);
      }
      for (let y = 0; y <= this.height; y += step) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(this.width, y + 0.5);
      }
      ctx.stroke();
      ctx.restore();
    }

    drawVignette() {
      const ctx = this.ctx;
      const grad = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 0.5,
        this.width * 0.16,
        this.width * 0.5,
        this.height * 0.5,
        this.width * 0.68
      );
      grad.addColorStop(0, "rgba(5, 8, 13, 0)");
      grad.addColorStop(1, "rgba(3, 6, 11, 0.82)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    drawParticles() {
      const ctx = this.ctx;
      ctx.save();
      for (let i = 0; i < this.ambientParticles.length; i += 1) {
        const p = this.ambientParticles[i];
        ctx.fillStyle = `rgba(45, 212, 191, ${p.alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawMenuScene(timeSec) {
      const ctx = this.ctx;
      this.clear();

      // Subtle atmospheric gradient
      const bgGrad = ctx.createLinearGradient(0, 0, this.width, this.height);
      bgGrad.addColorStop(0, "#060b12");
      bgGrad.addColorStop(0.5, "#0a1421");
      bgGrad.addColorStop(1, "#050910");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, this.width, this.height);

      this.drawGrid(1.1);

      // Stylized silhouette walls in background
      ctx.fillStyle = "rgba(18, 30, 46, 0.6)";
      const blocks = [
        [120, 110, 180, 44],
        [120, 110, 44, 160],
        [980, 130, 180, 44],
        [1116, 130, 44, 160],
        [150, 520, 210, 42],
        [920, 500, 210, 42],
      ];
      for (let i = 0; i < blocks.length; i += 1) {
        const [x, y, w, h] = blocks[i];
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = "rgba(96, 145, 190, 0.14)";
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      }

      // Sweeping stealth vision cones
      this._drawSweepingCone(260, 230, 320, Math.sin(timeSec * 0.45) * 0.55 + 0.55, 0.46, "rgba(244, 63, 94, 0.12)");
      this._drawSweepingCone(1040, 470, 340, Math.sin(timeSec * 0.38 + 1.8) * 0.55 - 2.55, 0.44, "rgba(244, 63, 94, 0.11)");
      this._drawSweepingCone(640, 360, 290, timeSec * 0.25, 0.32, "rgba(45, 212, 191, 0.06)");

      // Subtle dashed stealth route path
      ctx.save();
      ctx.strokeStyle = "rgba(45, 212, 191, 0.3)";
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 10]);
      ctx.lineDashOffset = -timeSec * 28;
      ctx.beginPath();
      ctx.moveTo(90, 620);
      ctx.lineTo(310, 620);
      ctx.lineTo(310, 380);
      ctx.lineTo(640, 380);
      ctx.lineTo(640, 180);
      ctx.lineTo(1060, 180);
      ctx.lineTo(1180, 180);
      ctx.stroke();
      ctx.restore();

      // Pulsing extraction beacon at route end
      const pulse = 0.5 + 0.5 * Math.sin(timeSec * 2.6);
      ctx.save();
      ctx.strokeStyle = `rgba(45, 212, 191, ${0.2 + pulse * 0.35})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(1180, 180, 12 + pulse * 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = palette.extractionCore;
      ctx.beginPath();
      ctx.arc(1180, 180, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      this.drawParticles();
      this.drawVignette();
    }

    _drawSweepingCone(x, y, radius, angle, spread, fillStyle) {
      const ctx = this.ctx;
      ctx.save();
      const grad = ctx.createRadialGradient(x, y, 8, x, y, radius);
      grad.addColorStop(0, fillStyle);
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.arc(x, y, radius, angle - spread * 0.5, angle + spread * 0.5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = fillStyle.replace(/0\.\d+\)/, "0.65)");
      ctx.beginPath();
      ctx.arc(x, y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawLevelScene(level, guardStates, player, timeSec) {
      const ctx = this.ctx;
      const ts = this.tileSize;
      // Blit pre-rendered static floor + grid cache (single drawImage instead of 220+ rects)
      if (this.staticFloorCanvas) {
        ctx.drawImage(this.staticFloorCanvas, 0, 0);
      } else {
        this.clear();
        this.drawGrid(1);
      }

      // Shadow zones (safe cover areas with gradients & smooth animation)
      for (let i = 0; i < level.shadowZones.length; i += 1) {
        const z = level.shadowZones[i];
        const x = z.col * ts;
        const y = z.row * ts;
        const w = z.w * ts;
        const h = z.h * ts;
        const cx = x + w * 0.5;
        const cy = y + h * 0.5;
        const zonePulse = 0.5 + 0.5 * Math.sin(timeSec * 2.2 + i * 1.3);

        ctx.save();
        // Multi-stop radial darkness gradient
        const darkGrad = ctx.createRadialGradient(
          cx,
          cy,
          Math.min(w, h) * 0.12,
          cx,
          cy,
          Math.max(w, h) * 0.72
        );
        darkGrad.addColorStop(0, "rgba(2, 5, 10, 0.88)");
        darkGrad.addColorStop(0.7, "rgba(3, 8, 15, 0.72)");
        darkGrad.addColorStop(1, "rgba(8, 22, 32, 0.42)");
        ctx.fillStyle = darkGrad;
        ctx.fillRect(x, y, w, h);

        // Subtle inner teal edge glow when animated
        const rimGrad = ctx.createLinearGradient(x, y, x, y + h);
        rimGrad.addColorStop(0, `rgba(45, 212, 191, ${0.05 + zonePulse * 0.05})`);
        rimGrad.addColorStop(0.5, "rgba(45, 212, 191, 0)");
        rimGrad.addColorStop(1, `rgba(45, 212, 191, ${0.04 + zonePulse * 0.05})`);
        ctx.fillStyle = rimGrad;
        ctx.fillRect(x, y, w, h);

        // Smoothly marching dashed border
        ctx.strokeStyle = `rgba(45, 212, 191, ${0.2 + zonePulse * 0.22})`;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 6]);
        ctx.lineDashOffset = -timeSec * 14;
        ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
        ctx.setLineDash([]);

        // Corner tactical brackets
        const b = 10;
        ctx.strokeStyle = `rgba(45, 212, 191, ${0.42 + zonePulse * 0.3})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, y + b); ctx.lineTo(x, y); ctx.lineTo(x + b, y);
        ctx.moveTo(x + w - b, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + b);
        ctx.moveTo(x, y + h - b); ctx.lineTo(x, y + h); ctx.lineTo(x + b, y + h);
        ctx.moveTo(x + w - b, y + h); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w, y + h - b);
        ctx.stroke();

        // Subtle drifting shadow indicator label
        ctx.fillStyle = `rgba(45, 212, 191, ${0.22 + zonePulse * 0.14})`;
        ctx.font = "600 10px ui-monospace, Consolas, monospace";
        ctx.textAlign = "center";
        ctx.fillText("SHADOW ZONE", cx, y + 16);
        ctx.restore();
      }

      // Extraction zone with glowing beacon
      const ex = level.extraction;
      const pulse = 0.5 + 0.5 * Math.sin(timeSec * 3);
      const exCx = (ex.col + ex.w * 0.5) * ts;
      const exCy = (ex.row + ex.h * 0.5) * ts;
      ctx.save();
      const exGlow = ctx.createRadialGradient(exCx, exCy, 6, exCx, exCy, 84 + pulse * 14);
      exGlow.addColorStop(0, `rgba(45, 212, 191, ${0.24 + pulse * 0.12})`);
      exGlow.addColorStop(1, "rgba(45, 212, 191, 0)");
      ctx.fillStyle = exGlow;
      ctx.beginPath();
      ctx.arc(exCx, exCy, 84 + pulse * 14, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(45, 212, 191, ${0.14 + pulse * 0.1})`;
      ctx.fillRect(ex.col * ts, ex.row * ts, ex.w * ts, ex.h * ts);
      ctx.strokeStyle = palette.extractionCore;
      ctx.lineWidth = 2;
      ctx.strokeRect(ex.col * ts + 1, ex.row * ts + 1, ex.w * ts - 2, ex.h * ts - 2);
      ctx.fillStyle = palette.extractionCore;
      ctx.font = "600 11px ui-monospace, Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillText("EXIT", exCx, exCy + 4);
      ctx.restore();

      // Guard patrol routes & vision cones
      for (let i = 0; i < guardStates.length; i += 1) {
        const g = guardStates[i];
        const def = g.def;

        if (def.waypoints.length > 1) {
          ctx.save();
          ctx.strokeStyle = "rgba(244, 63, 94, 0.16)";
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 6]);
          ctx.beginPath();
          ctx.moveTo(def.waypoints[0].col * ts, def.waypoints[0].row * ts);
          for (let w = 1; w < def.waypoints.length; w += 1) {
            ctx.lineTo(def.waypoints[w].col * ts, def.waypoints[w].row * ts);
          }
          if (def.waypoints.length > 2) ctx.closePath();
          ctx.stroke();
          ctx.restore();
        }

        const halfAngle = ((def.visionAngleDeg * Math.PI) / 180) * 0.5;
        ctx.save();
        const grad = ctx.createRadialGradient(g.x, g.y, 10, g.x, g.y, def.visionRange);
        grad.addColorStop(0, g.alerted ? "rgba(244, 63, 94, 0.34)" : palette.visionFill);
        grad.addColorStop(1, "rgba(244, 63, 94, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(g.x, g.y);
        ctx.arc(g.x, g.y, def.visionRange, g.angle - halfAngle, g.angle + halfAngle);
        ctx.closePath();
        ctx.fill();

        // Crisp cone edge arc
        ctx.strokeStyle = g.alerted ? "rgba(244, 63, 94, 0.7)" : "rgba(244, 63, 94, 0.24)";
        ctx.lineWidth = g.alerted ? 1.8 : 1;
        ctx.beginPath();
        ctx.arc(g.x, g.y, def.visionRange, g.angle - halfAngle, g.angle + halfAngle);
        ctx.stroke();
        ctx.restore();
      }

      // Walls & tactical obstacles (both block player movement and guard vision)
      for (let i = 0; i < level.walls.length; i += 1) {
        const w = level.walls[i];
        const x = w.col * ts;
        const y = w.row * ts;
        const pw = w.w * ts;
        const ph = w.h * ts;

        if (w.kind === "obstacle") {
          // Tactical crate / server obstacle
          ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
          ctx.fillRect(x + 3, y + 6, pw, ph);
          ctx.fillStyle = "#223042";
          ctx.fillRect(x, y, pw, ph);
          ctx.strokeStyle = "rgba(245, 158, 11, 0.35)";
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x + 1, y + 1, pw - 2, ph - 2);
          // Cross-brace panel detail
          ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x + 6, y + 6);
          ctx.lineTo(x + pw - 6, y + ph - 6);
          ctx.moveTo(x + pw - 6, y + 6);
          ctx.lineTo(x + 6, y + ph - 6);
          ctx.stroke();
        } else {
          // Architectural concrete wall with bevel
          ctx.fillStyle = palette.wallSide;
          ctx.fillRect(x, y + 6, pw, ph);
          ctx.fillStyle = palette.wallTop;
          ctx.fillRect(x, y, pw, ph);
          ctx.strokeStyle = palette.wallEdge;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x + 0.5, y + 0.5, pw - 1, ph - 1);
          // Subtle top highlight edge
          ctx.fillStyle = "rgba(255, 255, 255, 0.04)";
          ctx.fillRect(x + 2, y + 2, Math.max(0, pw - 4), 4);
        }
      }

      // Objectives
      for (let i = 0; i < level.objectives.length; i += 1) {
        const obj = level.objectives[i];
        const ox = obj.col * ts;
        const oy = obj.row * ts;
        ctx.save();
        ctx.fillStyle = palette.amber;
        ctx.beginPath();
        ctx.moveTo(ox, oy - 10);
        ctx.lineTo(ox + 10, oy);
        ctx.lineTo(ox, oy + 10);
        ctx.lineTo(ox - 10, oy);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Guards (distinct animated security sentries)
      for (let i = 0; i < guardStates.length; i += 1) {
        this._drawGuard(guardStates[i], timeSec);
      }

      // Player operative
      if (player) {
        this._drawPlayer(player, timeSec);
      }

      this.drawParticles();
      this.drawVignette();
    }

    _drawGuard(g, timeSec) {
      const ctx = this.ctx;
      const wb = typeof g.walkBlend === "number" ? g.walkBlend : (g.animState === "walk" ? 1 : 0);
      const stride = Math.sin(g.animPhase) * wb;
      const bob = Math.abs(Math.sin(g.animPhase)) * 1.2 * wb;

      ctx.save();
      ctx.translate(g.x, g.y);

      // Ground contact shadow
      ctx.fillStyle = "rgba(0, 0, 0, 0.48)";
      ctx.beginPath();
      ctx.ellipse(0, 7, 13, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Alert pulse ring + progress meter arc when noticing or spotting player
      if (g.alertLevel > 0.02) {
        const pct = Math.min(1, g.alertLevel);
        const pulse = 0.5 + 0.5 * Math.sin(timeSec * 10);
        ctx.strokeStyle = pct > 0.65
          ? `rgba(244, 63, 94, ${0.28 + pulse * 0.35})`
          : `rgba(245, 158, 11, ${0.2 + pulse * 0.25})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, 24 + pulse * 4, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = pct > 0.65 ? "#f43f5e" : "#f59e0b";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 21, -Math.PI * 0.5, -Math.PI * 0.5 + pct * Math.PI * 2);
        ctx.stroke();
      }

      ctx.rotate(g.angle);

      // Animated boots
      ctx.fillStyle = "#11161f";
      ctx.beginPath();
      ctx.ellipse(stride * 5, -6, 4.5, 3, 0, 0, Math.PI * 2);
      ctx.ellipse(-stride * 5, 6, 4.5, 3, 0, 0, Math.PI * 2);
      ctx.fill();

      // Heavy armored shoulder pads / torso with subtle bob
      ctx.fillStyle = g.alerted ? "#4c1423" : "#2e1a24";
      ctx.strokeStyle = g.alerted ? "#fb7185" : "#f43f5e";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-8, -11 - bob * 0.2, 16, 22 + bob * 0.4, 5);
      ctx.fill();
      ctx.stroke();

      // Flashlight / scanner mounted on right shoulder
      ctx.fillStyle = "#334155";
      ctx.fillRect(4, 7, 9, 4);
      ctx.fillStyle = g.alerted ? "#fb7185" : "#fde68a";
      ctx.beginPath();
      ctx.arc(13, 9, 2, 0, Math.PI * 2);
      ctx.fill();

      // Security helmet
      ctx.fillStyle = "#1f2937";
      ctx.beginPath();
      ctx.arc(1, 0, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.2)";
      ctx.lineWidth = 1;
      ctx.stroke();

      // Visor strip
      ctx.fillStyle = g.alerted ? "#ff2e63" : "#f59e0b";
      ctx.fillRect(5.5, -4, 3.2, 8);

      ctx.restore();

      // Floating alert indicator (? while noticing, ! when high alert)
      if (g.alertLevel > 0.05) {
        ctx.save();
        ctx.font = "800 16px ui-monospace, Consolas, monospace";
        ctx.textAlign = "center";
        ctx.fillStyle = g.alertLevel > 0.6 ? "#fb7185" : "#fbbf24";
        ctx.fillText(g.alertLevel > 0.6 ? "!" : "?", g.x, g.y - 26);
        ctx.restore();
      }
    }

    _drawPlayer(player, timeSec) {
      const ctx = this.ctx;
      const x = player.x;
      const y = player.y;
      const wb = typeof player.walkBlend === "number" ? player.walkBlend : (player.animState === "walk" ? 1 : 0);
      const stride = Math.sin(player.animPhase) * wb;
      const bob = Math.abs(Math.sin(player.animPhase)) * 1.8 * wb + Math.sin(player.animPhase) * 0.85 * (1 - wb);

      // Subtle fading footstep trail behind walking operative
      if (player.trail && player.trail.length > 0) {
        ctx.save();
        for (let i = 0; i < player.trail.length; i += 1) {
          const t = player.trail[i];
          const alpha = Math.max(0, t.life * (player.inShadow ? 0.16 : 0.28));
          const r = t.radius + (1 - t.life) * 4.5;
          ctx.fillStyle = `rgba(45, 212, 191, ${alpha})`;
          ctx.beginPath();
          ctx.arc(t.x, t.y, r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      ctx.save();
      ctx.translate(x, y);

      // Ground contact shadow
      ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
      ctx.beginPath();
      ctx.ellipse(0, 7, 13, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Stealth visibility ring (dimmer & tighter when in shadow cover, red when detected)
      const idlePulse = 0.5 + 0.5 * Math.sin(timeSec * 3.0);
      const ringRadius = player.inShadow ? 17 + idlePulse * 1.5 : 19 + idlePulse * 2.5;
      if (player.isDetected) {
        ctx.strokeStyle = `rgba(244, 63, 94, ${0.75 + idlePulse * 0.25})`;
        ctx.lineWidth = 2.6;
      } else if (player.inShadow) {
        ctx.strokeStyle = "rgba(45, 212, 191, 0.42)";
        ctx.lineWidth = 1.6;
      } else {
        ctx.strokeStyle = "rgba(45, 212, 191, 0.72)";
        ctx.lineWidth = 2;
      }
      ctx.beginPath();
      ctx.arc(0, 0, ringRadius, 0, Math.PI * 2);
      ctx.stroke();

      // Enter / exit safe zone expanding ripple feedback
      if (player.shadowFeedbackTimer > 0) {
        const progress = 1 - player.shadowFeedbackTimer;
        const rippleR = 16 + progress * 28;
        const rippleAlpha = player.shadowFeedbackTimer * 0.75;
        ctx.strokeStyle =
          player.shadowFeedbackType === "enter"
            ? `rgba(45, 212, 191, ${rippleAlpha})`
            : `rgba(245, 158, 11, ${rippleAlpha})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, rippleR, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Rotate character silhouette to match facing direction
      ctx.rotate(player.facingAngle);

      // Animated boots / feet stride
      const leftFootX = stride * 5.5;
      const rightFootX = -stride * 5.5;
      ctx.fillStyle = "#0b1420";
      ctx.beginPath();
      ctx.ellipse(leftFootX, -6, 4.5, 3, 0, 0, Math.PI * 2);
      ctx.ellipse(rightFootX, 6, 4.5, 3, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cloak / tactical shoulders
      ctx.fillStyle = player.inShadow ? "#101b29" : "#18283b";
      ctx.strokeStyle = player.inShadow ? "rgba(45, 212, 191, 0.45)" : "#2dd4bf";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(-1.5, 0, 9.5 + bob * 0.25, 11.5 - bob * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Shoulder armor / backpack accent
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.roundRect(-9, -6, 6, 12, 2.5);
      ctx.fill();

      // Hooded head
      ctx.fillStyle = player.inShadow ? "#0d1622" : "#1e2f44";
      ctx.beginPath();
      ctx.arc(1.5, 0, 7.2, 0, Math.PI * 2);
      ctx.fill();

      // Crisp stealth visor / goggles pointing forward
      ctx.fillStyle = "#2dd4bf";
      ctx.shadowColor = "rgba(45, 212, 191, 0.9)";
      ctx.shadowBlur = player.inShadow ? 4 : 8;
      ctx.beginPath();
      ctx.ellipse(6.5, -2.7, 1.8, 1.4, 0, 0, Math.PI * 2);
      ctx.ellipse(6.5, 2.7, 1.8, 1.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Subtle forward chevron smoothly fading in with walkBlend
      if (wb > 0.08) {
        ctx.strokeStyle = `rgba(45, 212, 191, ${0.7 * wb})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(13, -4);
        ctx.lineTo(17 + wb * 1.5, 0);
        ctx.lineTo(13, 4);
        ctx.stroke();
      }

      ctx.restore();

      // Floating enter/exit feedback label above player
      if (player.shadowFeedbackTimer > 0) {
        const progress = 1 - player.shadowFeedbackTimer;
        const label = player.shadowFeedbackType === "enter" ? "HIDDEN" : "EXPOSED";
        ctx.save();
        ctx.globalAlpha = player.shadowFeedbackTimer;
        ctx.font = "700 11px ui-monospace, Consolas, monospace";
        ctx.textAlign = "center";
        ctx.fillStyle = player.shadowFeedbackType === "enter" ? "#2dd4bf" : "#f59e0b";
        ctx.fillText(label, x, y - 28 - progress * 10);
        ctx.restore();
      }
    }
  }

  global.ShadowRoute = global.ShadowRoute || {};
  global.ShadowRoute.Renderer = Renderer;
})(window);
