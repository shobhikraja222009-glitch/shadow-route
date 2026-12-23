// Phase 2: Player Movement and Controls(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const WIDTH = 960;
  const HEIGHT = 540;

  // Game states: "title" | "playing" | "caught" | "complete"
  let gameState = "title";
  let lastTime = 0;
  let elapsed = 0;

  // Input tracking
  const keys = new Set();

  // Player state
  const player = {
    x: 90,
    y: 270,
    radius: 13,
    speed: 220,
    inShadow: false,
    exposure: 0, // 0 = hidden, 1 = caught
  };

  // Playable arena bounds
  const ARENA = { left: 36, right: WIDTH - 36, top: 82, bottom: HEIGHT - 42 };

  // Shadow alcoves (safe cover from sweeping searchlights)
  const shadowZones = [
    { x: 170, y: 120, w: 120, h: 110 },
    { x: 350, y: 315, w: 135, h: 115 },
    { x: 540, y: 130, w: 125, h: 115 },
    { x: 705, y: 300, w: 110, h: 115 },
  ];

  // Sweeping spotlight towers
  const spotlights = [
    { originX: 280, originY: 74, length: 390, spread: 0.17, baseAngle: Math.PI / 2, swing: 0.55, speed: 1.05, phase: 0.2 },
    { originX: 520, originY: 505, length: 380, spread: 0.17, baseAngle: -Math.PI / 2, swing: 0.6, speed: 0.9, phase: 1.7 },
    { originX: 745, originY: 74, length: 390, spread: 0.16, baseAngle: Math.PI / 2, swing: 0.5, speed: 1.2, phase: 3.1 },
  ];

  // Collectible route markers (data shards)
  const initialShards = [
    { x: 230, y: 175 },
    { x: 418, y: 372 },
    { x: 602, y: 187 },
  ];
  let shards = [];

  // Extraction goal on the right side
  const goal = { x: 878, y: 270, radius: 26 };

  // Ambient dust / rain particles
  const particles = Array.from({ length: 48 }, (_, i) => ({
    x: (i * 97) % WIDTH,
    y: (i * 53) % HEIGHT,
    size: 1 + (i % 3) * 0.7,
    speedX: 8 + (i % 5) * 4,
    speedY: 10 + (i % 4) * 5,
    alpha: 0.12 + (i % 4) * 0.06,
  }));

  // Distant skyline silhouette blocks
  const skyline = [
    { x: 0, w: 92, h: 120 },
    { x: 96, w: 68, h: 170 },
    { x: 170, w: 112, h: 98 },
    { x: 288, w: 80, h: 155 },
    { x: 376, w: 128, h: 110 },
    { x: 512, w: 72, h: 182 },
    { x: 590, w: 118, h: 128 },
    { x: 716, w: 88, h: 162 },
    { x: 812, w: 148, h: 115 },
  ];

  function setupCanvasResolution() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = WIDTH * dpr;
    canvas.height = HEIGHT * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function resetGame() {
    player.x = 90;
    player.y = 270;
    player.inShadow = false;
    player.exposure = 0;
    shards = initialShards.map((s) => ({ ...s, collected: false }));
  }

  function startGame() {
    resetGame();
    gameState = "playing";
  }

  function isPointInRect(px, py, rect) {
    return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
  }

  function getSpotlightAngle(light, time) {
    return light.baseAngle + Math.sin(time * light.speed + light.phase) * light.swing;
  }

  function normalizeAngle(angle) {
    while (angle > Math.PI) angle -= Math.PI * 2;
    while (angle < -Math.PI) angle += Math.PI * 2;
    return angle;
  }

  function isPointInSpotlight(px, py, light, time) {
    const dx = px - light.originX;
    const dy = py - light.originY;
    const dist = Math.hypot(dx, dy);
    if (dist > light.length) return false;
    const angleToPoint = Math.atan2(dy, dx);
    const beamAngle = getSpotlightAngle(light, time);
    return Math.abs(normalizeAngle(angleToPoint - beamAngle)) <= light.spread;
  }

  function update(dt) {
    elapsed += dt;

    // Update ambient particles
    for (const p of particles) {
      p.x += p.speedX * dt;
      p.y += p.speedY * dt;
      if (p.x > WIDTH) p.x -= WIDTH;
      if (p.y > HEIGHT) p.y -= HEIGHT;
    }

    if (gameState !== "playing") return;

    // Movement input
    let moveX = 0;
    let moveY = 0;
    if (keys.has("ArrowLeft") || keys.has("KeyA")) moveX -= 1;
    if (keys.has("ArrowRight") || keys.has("KeyD")) moveX += 1;
    if (keys.has("ArrowUp") || keys.has("KeyW")) moveY -= 1;
    if (keys.has("ArrowDown") || keys.has("KeyS")) moveY += 1;

    if (moveX !== 0 || moveY !== 0) {
      const mag = Math.hypot(moveX, moveY);
      player.x += (moveX / mag) * player.speed * dt;
      player.y += (moveY / mag) * player.speed * dt;
    }

    // Clamp player inside arena
    player.x = Math.max(ARENA.left + player.radius, Math.min(ARENA.right - player.radius, player.x));
    player.y = Math.max(ARENA.top + player.radius, Math.min(ARENA.bottom - player.radius, player.y));

    // Check shadow cover
    player.inShadow = shadowZones.some((zone) => isPointInRect(player.x, player.y, zone));

    // Check spotlight detection (shadows shield the player)
    const spotted =
      !player.inShadow &&
      spotlights.some((light) => isPointInSpotlight(player.x, player.y, light, elapsed));

    if (spotted) {
      player.exposure = Math.min(1, player.exposure + dt * 2.4);
      if (player.exposure >= 1) {
        gameState = "caught";
      }
    } else {
      player.exposure = Math.max(0, player.exposure - dt * 1.4);
    }

    // Collect shards
    for (const shard of shards) {
      if (!shard.collected && Math.hypot(player.x - shard.x, player.y - shard.y) < player.radius + 14) {
        shard.collected = true;
      }
    }

    // Check extraction goal
    if (Math.hypot(player.x - goal.x, player.y - goal.y) < player.radius + goal.radius - 4) {
      gameState = "complete";
    }
  }

  function drawBackground() {
    // Sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    sky.addColorStop(0, "#090f1d");
    sky.addColorStop(0.55, "#0d1629");
    sky.addColorStop(1, "#070b14");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Subtle moon glow
    const moonGlow = ctx.createRadialGradient(780, 110, 12, 780, 110, 180);
    moonGlow.addColorStop(0, "rgba(180, 224, 255, 0.22)");
    moonGlow.addColorStop(0.5, "rgba(94, 150, 220, 0.06)");
    moonGlow.addColorStop(1, "rgba(9, 15, 29, 0)");
    ctx.fillStyle = moonGlow;
    ctx.fillRect(580, 0, 380, 300);

    // Skyline silhouettes behind arena
    ctx.fillStyle = "rgba(6, 10, 20, 0.8)";
    for (const b of skyline) {
      ctx.fillRect(b.x, HEIGHT - b.h - 20, b.w, b.h + 20);
    }

    // Subtle street grid lines inside arena
    ctx.save();
    ctx.strokeStyle = "rgba(120, 175, 235, 0.06)";
    ctx.lineWidth = 1;
    for (let x = ARENA.left; x <= ARENA.right; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, ARENA.top);
      ctx.lineTo(x, ARENA.bottom);
      ctx.stroke();
    }
    for (let y = ARENA.top; y <= ARENA.bottom; y += 48) {
      ctx.beginPath();
      ctx.moveTo(ARENA.left, y);
      ctx.lineTo(ARENA.right, y);
      ctx.stroke();
    }
    ctx.restore();

    // Arena frame
    ctx.strokeStyle = "rgba(114, 214, 255, 0.18)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(ARENA.left, ARENA.top, ARENA.right - ARENA.left, ARENA.bottom - ARENA.top);

    // Dashed route guideline leading from start to exit
    ctx.save();
    ctx.setLineDash([8, 12]);
    ctx.strokeStyle = "rgba(114, 214, 255, 0.14)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(90, 270);
    ctx.bezierCurveTo(250, 155, 360, 390, 560, 240);
    ctx.bezierCurveTo(680, 155, 760, 340, goal.x, goal.y);
    ctx.stroke();
    ctx.restore();
  }

  function drawShadowZones() {
    for (const z of shadowZones) {
      ctx.fillStyle = "rgba(3, 6, 12, 0.72)";
      ctx.fillRect(z.x, z.y, z.w, z.h);

      ctx.strokeStyle = "rgba(114, 214, 255, 0.2)";
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 5]);
      ctx.strokeRect(z.x + 1, z.y + 1, z.w - 2, z.h - 2);
      ctx.setLineDash([]);

      ctx.fillStyle = "rgba(150, 190, 230, 0.35)";
      ctx.font = '600 10px "Segoe UI", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText("SHADOW", z.x + z.w / 2, z.y + z.h - 10);
    }
  }

  function drawSpotlights() {
    for (const light of spotlights) {
      const angle = getSpotlightAngle(light, elapsed);
      const startAngle = angle - light.spread;
      const endAngle = angle + light.spread;

      const grad = ctx.createRadialGradient(
        light.originX,
        light.originY,
        8,
        light.originX,
        light.originY,
        light.length
      );
      grad.addColorStop(0, "rgba(255, 224, 148, 0.38)");
      grad.addColorStop(0.55, "rgba(255, 206, 110, 0.14)");
      grad.addColorStop(1, "rgba(255, 206, 110, 0)");

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(light.originX, light.originY);
      ctx.arc(light.originX, light.originY, light.length, startAngle, endAngle);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      // Spotlight emitter node
      ctx.beginPath();
      ctx.arc(light.originX, light.originY, 6, 0, Math.PI * 2);
      ctx.fillStyle = "#ffe29a";
      ctx.fill();
      ctx.restore();
    }
  }

  function drawGoal() {
    const pulse = 1 + Math.sin(elapsed * 3.5) * 0.1;

    ctx.save();
    const glow = ctx.createRadialGradient(goal.x, goal.y, 4, goal.x, goal.y, goal.radius * 1.9);
    glow.addColorStop(0, "rgba(72, 239, 178, 0.35)");
    glow.addColorStop(1, "rgba(72, 239, 178, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(goal.x, goal.y, goal.radius * 1.9, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#48efb2";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(goal.x, goal.y, goal.radius * pulse, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "rgba(72, 239, 178, 0.85)";
    ctx.font = '700 10px "Segoe UI", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText("EXIT", goal.x, goal.y + 4);
    ctx.restore();
  }

  function drawShards() {
    for (let i = 0; i < shards.length; i++) {
      const s = shards[i];
      if (s.collected) continue;
      const bob = Math.sin(elapsed * 4 + i) * 3;

      ctx.save();
      ctx.translate(s.x, s.y + bob);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = "#72d6ff";
      ctx.shadowColor = "rgba(114, 214, 255, 0.8)";
      ctx.shadowBlur = 12;
      ctx.fillRect(-6, -6, 12, 12);
      ctx.restore();
    }
  }

  function drawPlayer() {
    ctx.save();

    // Exposure ring when spotted
    if (player.exposure > 0) {
      ctx.beginPath();
      ctx.arc(
        player.x,
        player.y,
        player.radius + 7,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * player.exposure
      );
      ctx.strokeStyle = "#ff6b6b";
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // Player cloak glow
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
    ctx.fillStyle = player.inShadow ? "#1a283f" : "#dceeff";
    ctx.shadowColor = player.inShadow ? "rgba(114, 214, 255, 0.25)" : "rgba(180, 226, 255, 0.65)";
    ctx.shadowBlur = player.inShadow ? 6 : 14;
    ctx.fill();

    ctx.lineWidth = 2;
    ctx.strokeStyle = player.inShadow ? "#72d6ff" : "#5bb8ff";
    ctx.stroke();

    ctx.restore();
  }

  function drawParticles() {
    for (const p of particles) {
      ctx.fillStyle = `rgba(190, 225, 255, ${p.alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawHud() {
    const collected = shards.filter((s) => s.collected).length;

    ctx.save();
    // Top bar background
    ctx.fillStyle = "rgba(6, 10, 18, 0.72)";
    ctx.fillRect(0, 0, WIDTH, 58);
    ctx.strokeStyle = "rgba(114, 214, 255, 0.16)";
    ctx.beginPath();
    ctx.moveTo(0, 58);
    ctx.lineTo(WIDTH, 58);
    ctx.stroke();

    // Game title in top bar
    ctx.fillStyle = "#e8f3ff";
    ctx.font = '700 20px "Segoe UI", sans-serif';
    ctx.textAlign = "left";
    ctx.fillText("SHADOW ROUTE", 36, 36);

    // Status pill
    const statusText = player.inShadow ? "HIDDEN" : player.exposure > 0 ? "EXPOSED" : "VISIBLE";
    const statusColor = player.inShadow ? "#48efb2" : player.exposure > 0 ? "#ff6b6b" : "#ffd27d";

    ctx.font = '600 13px "Segoe UI", sans-serif';
    ctx.textAlign = "center";
    ctx.fillStyle = statusColor;
    ctx.fillText(`STATUS: ${statusText}`, WIDTH / 2, 34);

    // Shards counter
    ctx.textAlign = "right";
    ctx.fillStyle = "#b8d5f5";
    ctx.fillText(`SHARDS: ${collected} / ${shards.length}`, WIDTH - 36, 34);
    ctx.restore();
  }

  function drawTitleScreen() {
    // Darken arena softly so the title pops clearly
    ctx.fillStyle = "rgba(5, 9, 17, 0.56)";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const pulse = 0.65 + Math.sin(elapsed * 3) * 0.35;

    ctx.save();
    ctx.textAlign = "center";

    // Subtle eyebrow
    ctx.fillStyle = "rgba(114, 214, 255, 0.85)";
    ctx.font = '600 13px "Segoe UI", sans-serif';
    ctx.fillText("2D STEALTH PROTOTYPE", WIDTH / 2, 186);

    // Main Title: Shadow Route
    ctx.font = '800 68px "Segoe UI", sans-serif';
    ctx.fillStyle = "#f0f7ff";
    ctx.shadowColor = "rgba(114, 214, 255, 0.55)";
    ctx.shadowBlur = 28;
    ctx.fillText("SHADOW ROUTE", WIDTH / 2, 256);

    ctx.shadowBlur = 0;

    // Accent divider line
    const lineGrad = ctx.createLinearGradient(WIDTH / 2 - 140, 0, WIDTH / 2 + 140, 0);
    lineGrad.addColorStop(0, "rgba(114, 214, 255, 0)");
    lineGrad.addColorStop(0.5, "rgba(114, 214, 255, 0.9)");
    lineGrad.addColorStop(1, "rgba(114, 214, 255, 0)");
    ctx.strokeStyle = lineGrad;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(WIDTH / 2 - 140, 276);
    ctx.lineTo(WIDTH / 2 + 140, 276);
    ctx.stroke();

    // Subtitle
    ctx.fillStyle = "#a8bdd6";
    ctx.font = '400 18px "Segoe UI", sans-serif';
    ctx.fillText("Slip through the shadows. Evade the beams. Reach the exit.", WIDTH / 2, 314);

    // Start button pill
    const btnW = 240;
    const btnH = 48;
    const btnX = WIDTH / 2 - btnW / 2;
    const btnY = 352;

    ctx.fillStyle = `rgba(72, 198, 255, ${0.18 + pulse * 0.1})`;
    ctx.strokeStyle = `rgba(114, 214, 255, ${0.6 + pulse * 0.35})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(btnX, btnY, btnW, btnH, 24);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#eef7ff";
    ctx.font = '700 15px "Segoe UI", sans-serif';
    ctx.fillText("CLICK OR PRESS ENTER", WIDTH / 2, btnY + 30);

    ctx.restore();
  }

  function drawOverlay(title, subtitle, accentColor) {
    ctx.fillStyle = "rgba(5, 9, 17, 0.68)";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.save();
    ctx.textAlign = "center";

    ctx.fillStyle = accentColor;
    ctx.font = '800 54px "Segoe UI", sans-serif';
    ctx.fillText(title, WIDTH / 2, 244);

    ctx.fillStyle = "#d3e2f2";
    ctx.font = '400 19px "Segoe UI", sans-serif';
    ctx.fillText(subtitle, WIDTH / 2, 286);

    ctx.fillStyle = "rgba(255, 255, 255, 0.78)";
    ctx.font = '600 15px "Segoe UI", sans-serif';
    ctx.fillText("Click or press Enter to play again", WIDTH / 2, 336);
    ctx.restore();
  }

  function render() {
    drawBackground();
    drawShadowZones();
    drawGoal();
    drawShards();
    drawSpotlights();
    drawPlayer();
    drawParticles();

    if (gameState === "title") {
      drawTitleScreen();
    } else {
      drawHud();
      if (gameState === "caught") {
        drawOverlay("SPOTTED", "The spotlight locked onto your position.", "#ff6b6b");
      } else if (gameState === "complete") {
        const collected = shards.filter((s) => s.collected).length;
        drawOverlay(
          "ROUTE CLEARED",
          `Extraction complete (${collected}/${shards.length} shards collected).`,
          "#48efb2"
        );
      }
    }
  }

  function gameLoop(timestamp) {
    const dt = Math.min((timestamp - lastTime) / 1000 || 0, 0.05);
    lastTime = timestamp;

    update(dt);
    render();
    requestAnimationFrame(gameLoop);
  }

  // Event listeners
  window.addEventListener("keydown", (event) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(event.code)) {
      event.preventDefault();
    }
    keys.add(event.code);

    if (event.code === "Enter" && gameState !== "playing") {
      startGame();
    } else if (event.code === "KeyR" && gameState !== "title") {
      startGame();
    }
  });

  window.addEventListener("keyup", (event) => {
    keys.delete(event.code);
  });

  canvas.addEventListener("click", () => {
    if (gameState !== "playing") {
      startGame();
    }
  });

  window.addEventListener("resize", setupCanvasResolution);

  // Initialize and start loop
  setupCanvasResolution();
  resetGame();
  requestAnimationFrame(gameLoop);
})();
