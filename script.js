// Phase 2: Player Movement and Controls | Phase 3: 5-Level Progression System
(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const WIDTH = 960;
  const HEIGHT = 540;

  // Playable arena bounds (shared across all 5 levels)
  const ARENA = { left: 36, right: WIDTH - 36, top: 82, bottom: HEIGHT - 42 };

  // Game states: "title" | "playing" | "caught" | "levelComplete" | "victory"
  let gameState = "title";
  let lastTime = 0;
  let elapsed = 0;
  let caughtReason = "spotlight"; // "spotlight" | "guard"

  // Progression tracking
  let currentLevelIndex = 0;
  const completedLevels = new Set();
  const levelBestShards = {}; // levelIndex -> best collected count
  let runStartTime = 0;
  let runElapsedTime = 0;

  // Input tracking
  const keys = new Set();

  // Player state (Phase 2: smooth velocity, facing direction, animations)
  const player = {
    x: 90,
    y: 290,
    vx: 0,
    vy: 0,
    radius: 14,
    maxSpeed: 225,
    accel: 1900,
    friction: 1700,
    angle: 0, // radians; 0 = facing right (East)
    speedRatio: 0, // 0..1 relative to maxSpeed
    walkCycle: 0,
    idlePhase: 0,
    moving: false,
    stepTimer: 0,
    inShadow: false,
    exposure: 0, // 0 = hidden, 1 = caught
  };

  // Active level data (cloned on load)
  let currentLevel = null;
  let shadowZones = [];
  let obstacles = [];
  let spotlights = [];
  let guards = [];
  let shards = [];
  let goal = { x: 874, y: 290, radius: 26 };
  let footPuffs = [];

  // Complete 5-level progression design
  const LEVELS = [
    {
      name: "Shadow Training",
      subtitle: "Hide inside shadow zones and slip past the patrolling guard.",
      start: { x: 90, y: 290 },
      goal: { x: 874, y: 290, radius: 26 },
      routePath: [
        [90, 290],
        [255, 290],
        [435, 195],
        [630, 290],
        [874, 290],
      ],
      shadowZones: [
        { x: 185, y: 225, w: 140, h: 130 },
        { x: 560, y: 225, w: 140, h: 130 },
      ],
      obstacles: [
        { x: 375, y: 120, w: 40, h: 90, type: "wall" },
        { x: 375, y: 375, w: 40, h: 90, type: "wall" },
      ],
      guards: [
        {
          waypoints: [
            { x: 465, y: 145 },
            { x: 465, y: 435 },
          ],
          speed: 70,
          pause: 0.7,
          visionRange: 140,
          visionSpread: 0.36,
        },
      ],
      spotlights: [],
      shards: [
        { x: 255, y: 290 },
        { x: 630, y: 290 },
      ],
    },
    {
      name: "Guard Patrol",
      subtitle: "Observe intersecting patrol routes and time your crossings.",
      start: { x: 88, y: 290 },
      goal: { x: 874, y: 290, radius: 26 },
      routePath: [
        [88, 290],
        [232, 172],
        [487, 405],
        [722, 177],
        [874, 290],
      ],
      shadowZones: [
        { x: 170, y: 120, w: 125, h: 105 },
        { x: 420, y: 350, w: 135, h: 110 },
        { x: 660, y: 125, w: 125, h: 105 },
      ],
      obstacles: [
        { x: 195, y: 325, w: 80, h: 75, type: "crate" },
        { x: 405, y: 140, w: 38, h: 115, type: "wall" },
        { x: 645, y: 325, w: 85, h: 75, type: "block" },
      ],
      guards: [
        {
          waypoints: [
            { x: 340, y: 135 },
            { x: 340, y: 445 },
          ],
          speed: 82,
          pause: 0.55,
          visionRange: 140,
          visionSpread: 0.36,
        },
        {
          waypoints: [
            { x: 470, y: 285 },
            { x: 755, y: 285 },
          ],
          speed: 92,
          pause: 0.5,
          visionRange: 145,
          visionSpread: 0.35,
        },
        {
          waypoints: [
            { x: 815, y: 430 },
            { x: 815, y: 145 },
          ],
          speed: 78,
          pause: 0.6,
          visionRange: 130,
          visionSpread: 0.35,
        },
      ],
      spotlights: [],
      shards: [
        { x: 232, y: 172 },
        { x: 487, y: 405 },
        { x: 722, y: 177 },
      ],
    },
    {
      name: "Spotlight Challenge",
      subtitle: "Weave past obstacles and stay concealed under sweeping beams.",
      start: { x: 90, y: 270 },
      goal: { x: 874, y: 270, radius: 26 },
      routePath: [
        [90, 270],
        [225, 175],
        [412, 372],
        [602, 187],
        [874, 270],
      ],
      shadowZones: [
        { x: 165, y: 120, w: 120, h: 110 },
        { x: 345, y: 315, w: 135, h: 115 },
        { x: 540, y: 130, w: 125, h: 115 },
        { x: 705, y: 300, w: 110, h: 115 },
      ],
      obstacles: [
        { x: 185, y: 335, w: 88, h: 68, type: "crate" },
        { x: 295, y: 245, w: 28, h: 52, type: "block" },
        { x: 392, y: 132, w: 34, h: 122, type: "wall" },
        { x: 575, y: 318, w: 42, h: 118, type: "wall" },
        { x: 735, y: 135, w: 72, h: 72, type: "block" },
      ],
      guards: [],
      spotlights: [
        { originX: 272, originY: 74, length: 400, spread: 0.16, baseAngle: Math.PI / 2, swing: 0.48, speed: 1.1, phase: 0.2 },
        { originX: 475, originY: 505, length: 395, spread: 0.16, baseAngle: -Math.PI / 2, swing: 0.62, speed: 0.95, phase: 1.6 },
        { originX: 675, originY: 74, length: 400, spread: 0.16, baseAngle: Math.PI / 2, swing: 0.54, speed: 1.25, phase: 3.0 },
        { originX: 805, originY: 505, length: 330, spread: 0.14, baseAngle: -Math.PI / 2, swing: 0.42, speed: 1.35, phase: 0.9 },
      ],
      shards: [
        { x: 225, y: 175 },
        { x: 412, y: 372 },
        { x: 602, y: 187 },
      ],
    },
    {
      name: "The Dangerous Corridor",
      subtitle: "Thread narrow hallways guarded by patrols and searchlights.",
      start: { x: 84, y: 155 },
      goal: { x: 874, y: 425 },
      routePath: [
        [84, 155],
        [312, 154],
        [454, 294],
        [340, 432],
        [695, 433],
        [874, 425],
      ],
      shadowZones: [
        { x: 255, y: 110, w: 115, h: 88 },
        { x: 405, y: 254, w: 98, h: 80 },
        { x: 185, y: 390, w: 110, h: 86 },
        { x: 640, y: 390, w: 110, h: 86 },
      ],
      obstacles: [
        { x: 145, y: 220, w: 280, h: 28, type: "wall" },
        { x: 505, y: 220, w: 315, h: 28, type: "wall" },
        { x: 110, y: 340, w: 185, h: 28, type: "wall" },
        { x: 385, y: 340, w: 325, h: 28, type: "wall" },
        { x: 752, y: 274, w: 44, h: 42, type: "crate" },
      ],
      guards: [
        {
          waypoints: [
            { x: 440, y: 148 },
            { x: 785, y: 148 },
          ],
          speed: 95,
          pause: 0.45,
          visionRange: 150,
          visionSpread: 0.36,
        },
        {
          waypoints: [
            { x: 145, y: 294 },
            { x: 685, y: 294 },
          ],
          speed: 100,
          pause: 0.5,
          visionRange: 155,
          visionSpread: 0.34,
        },
        {
          waypoints: [
            { x: 345, y: 432 },
            { x: 605, y: 432 },
          ],
          speed: 88,
          pause: 0.5,
          visionRange: 140,
          visionSpread: 0.35,
        },
      ],
      spotlights: [
        { originX: 465, originY: 74, length: 340, spread: 0.14, baseAngle: Math.PI / 2, swing: 0.48, speed: 1.15, phase: 0.4 },
        { originX: 780, originY: 505, length: 300, spread: 0.15, baseAngle: -Math.PI / 2, swing: 0.48, speed: 1.25, phase: 2.1 },
      ],
      shards: [
        { x: 312, y: 154 },
        { x: 454, y: 294 },
        { x: 695, y: 433 },
      ],
    },
    {
      name: "Final Extraction",
      subtitle: "Master shadow timing against overlapping guards and beams.",
      start: { x: 82, y: 290 },
      goal: { x: 874, y: 290, radius: 26 },
      routePath: [
        [82, 290],
        [209, 158],
        [477, 290],
        [734, 158],
        [874, 290],
      ],
      shadowZones: [
        { x: 155, y: 112, w: 108, h: 92 },
        { x: 155, y: 376, w: 108, h: 92 },
        { x: 420, y: 238, w: 115, h: 104 },
        { x: 680, y: 112, w: 108, h: 92 },
        { x: 680, y: 376, w: 108, h: 92 },
      ],
      obstacles: [
        { x: 325, y: 175, w: 36, h: 90, type: "wall" },
        { x: 325, y: 315, w: 36, h: 90, type: "wall" },
        { x: 590, y: 175, w: 36, h: 90, type: "wall" },
        { x: 590, y: 315, w: 36, h: 90, type: "wall" },
      ],
      guards: [
        {
          waypoints: [
            { x: 290, y: 130 },
            { x: 290, y: 450 },
          ],
          speed: 96,
          pause: 0.4,
          visionRange: 140,
          visionSpread: 0.36,
        },
        {
          waypoints: [
            { x: 385, y: 135 },
            { x: 645, y: 135 },
          ],
          speed: 104,
          pause: 0.4,
          visionRange: 140,
          visionSpread: 0.35,
        },
        {
          waypoints: [
            { x: 645, y: 445 },
            { x: 385, y: 445 },
          ],
          speed: 104,
          pause: 0.4,
          visionRange: 140,
          visionSpread: 0.35,
        },
        {
          waypoints: [
            { x: 650, y: 440 },
            { x: 650, y: 140 },
          ],
          speed: 96,
          pause: 0.4,
          visionRange: 140,
          visionSpread: 0.36,
        },
      ],
      spotlights: [
        { originX: 342, originY: 74, length: 390, spread: 0.14, baseAngle: Math.PI / 2, swing: 0.45, speed: 1.25, phase: 0.0 },
        { originX: 478, originY: 505, length: 390, spread: 0.14, baseAngle: -Math.PI / 2, swing: 0.52, speed: 1.15, phase: 1.5 },
        { originX: 790, originY: 74, length: 420, spread: 0.14, baseAngle: Math.PI / 2, swing: 0.42, speed: 1.35, phase: 2.7 },
      ],
      shards: [
        { x: 209, y: 158 },
        { x: 477, y: 290 },
        { x: 734, y: 158 },
        { x: 734, y: 422 },
      ],
    },
  ];

  // Ambient dust / mist particles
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

  function createGuardInstance(def) {
    const start = def.waypoints[0];
    const next = def.waypoints[1] || start;
    const initAngle = Math.atan2(next.y - start.y, next.x - start.x);
    return {
      x: start.x,
      y: start.y,
      radius: 14,
      waypoints: def.waypoints.map((w) => ({ ...w })),
      targetIndex: def.waypoints.length > 1 ? 1 : 0,
      speed: def.speed,
      pauseDuration: def.pause ?? 0.5,
      pauseTimer: 0,
      angle: initAngle,
      visionRange: def.visionRange,
      visionSpread: def.visionSpread,
      walkCycle: 0,
      moving: true,
      alerting: false,
    };
  }

  function loadLevel(index) {
    currentLevelIndex = Math.max(0, Math.min(LEVELS.length - 1, index));
    currentLevel = LEVELS[currentLevelIndex];

    shadowZones = currentLevel.shadowZones.map((z) => ({ ...z }));
    obstacles = currentLevel.obstacles.map((o) => ({ ...o }));
    spotlights = currentLevel.spotlights.map((l) => ({ ...l }));
    guards = currentLevel.guards.map(createGuardInstance);
    shards = currentLevel.shards.map((s) => ({ ...s, collected: false }));
    goal = { radius: 26, ...currentLevel.goal };

    player.x = currentLevel.start.x;
    player.y = currentLevel.start.y;
    player.vx = 0;
    player.vy = 0;
    player.angle = 0;
    player.speedRatio = 0;
    player.walkCycle = 0;
    player.idlePhase = 0;
    player.moving = false;
    player.stepTimer = 0;
    player.inShadow = false;
    player.exposure = 0;
    caughtReason = "spotlight";
    footPuffs = [];
  }

  function startNewRun(levelIndex = 0) {
    if (levelIndex === 0) {
      runStartTime = elapsed;
    }
    loadLevel(levelIndex);
    gameState = "playing";
  }

  function restartCurrentLevel() {
    loadLevel(currentLevelIndex);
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

  function getFacingLabel(rad) {
    const deg = ((rad * 180) / Math.PI + 360) % 360;
    const dirs = ["E", "SE", "S", "SW", "W", "NW", "N", "NE"];
    return dirs[Math.round(deg / 45) % 8];
  }

  function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${String(secs).padStart(2, "0")}`;
  }

  // Fast slab ray-vs-AABB intersection returning distance <= maxDist
  function rayRectDistance(ox, oy, dx, dy, maxDist, rect) {
    let tmin = 0;
    let tmax = maxDist;

    if (Math.abs(dx) < 1e-8) {
      if (ox < rect.x || ox > rect.x + rect.w) return maxDist;
    } else {
      let tx1 = (rect.x - ox) / dx;
      let tx2 = (rect.x + rect.w - ox) / dx;
      if (tx1 > tx2) [tx1, tx2] = [tx2, tx1];
      tmin = Math.max(tmin, tx1);
      tmax = Math.min(tmax, tx2);
      if (tmin > tmax) return maxDist;
    }

    if (Math.abs(dy) < 1e-8) {
      if (oy < rect.y || oy > rect.y + rect.h) return maxDist;
    } else {
      let ty1 = (rect.y - oy) / dy;
      let ty2 = (rect.y + rect.h - oy) / dy;
      if (ty1 > ty2) [ty1, ty2] = [ty2, ty1];
      tmin = Math.max(tmin, ty1);
      tmax = Math.min(tmax, ty2);
      if (tmin > tmax) return maxDist;
    }

    return tmin >= 0 && tmin <= maxDist ? tmin : maxDist;
  }

  function getVisionRayDistance(ox, oy, angle, maxDist) {
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    let best = maxDist;
    for (const rect of obstacles) {
      const hit = rayRectDistance(ox, oy, dx, dy, best, rect);
      if (hit < best) best = hit;
    }
    return best;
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

  function isPlayerSeenByGuard(guard) {
    const dx = player.x - guard.x;
    const dy = player.y - guard.y;
    const dist = Math.hypot(dx, dy);

    // Direct body bump always alerts the guard
    if (dist < player.radius + guard.radius - 2) return true;

    // Shadow zones protect from distant vision cones
    if (player.inShadow) return false;
    if (dist > guard.visionRange) return false;

    const angleToPlayer = Math.atan2(dy, dx);
    if (Math.abs(normalizeAngle(angleToPlayer - guard.angle)) > guard.visionSpread) {
      return false;
    }

    // Walls block guard line of sight
    const rayDist = getVisionRayDistance(guard.x, guard.y, angleToPlayer, dist);
    return rayDist >= dist - player.radius * 0.45;
  }

  function resolveCircleRect(circle, rect) {
    const closestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.w));
    const closestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.h));
    const dx = circle.x - closestX;
    const dy = circle.y - closestY;
    const distSq = dx * dx + dy * dy;
    const r = circle.radius;

    if (distSq >= r * r) return false;

    if (distSq > 1e-8) {
      const dist = Math.sqrt(distSq);
      const nx = dx / dist;
      const ny = dy / dist;
      const overlap = r - dist;
      circle.x += nx * overlap;
      circle.y += ny * overlap;

      // Remove velocity pushing directly into the wall so sliding feels crisp
      const velAlongNormal = circle.vx * nx + circle.vy * ny;
      if (velAlongNormal < 0) {
        circle.vx -= velAlongNormal * nx;
        circle.vy -= velAlongNormal * ny;
      }
    } else {
      const left = circle.x - rect.x;
      const right = rect.x + rect.w - circle.x;
      const top = circle.y - rect.y;
      const bottom = rect.y + rect.h - circle.y;
      const minPen = Math.min(left, right, top, bottom);
      if (minPen === left) {
        circle.x = rect.x - r;
        if (circle.vx > 0) circle.vx = 0;
      } else if (minPen === right) {
        circle.x = rect.x + rect.w + r;
        if (circle.vx < 0) circle.vx = 0;
      } else if (minPen === top) {
        circle.y = rect.y - r;
        if (circle.vy > 0) circle.vy = 0;
      } else {
        circle.y = rect.y + rect.h + r;
        if (circle.vy < 0) circle.vy = 0;
      }
    }
    return true;
  }

  function clampPlayerToArena() {
    if (player.x < ARENA.left + player.radius) {
      player.x = ARENA.left + player.radius;
      if (player.vx < 0) player.vx = 0;
    } else if (player.x > ARENA.right - player.radius) {
      player.x = ARENA.right - player.radius;
      if (player.vx > 0) player.vx = 0;
    }

    if (player.y < ARENA.top + player.radius) {
      player.y = ARENA.top + player.radius;
      if (player.vy < 0) player.vy = 0;
    } else if (player.y > ARENA.bottom - player.radius) {
      player.y = ARENA.bottom - player.radius;
      if (player.vy > 0) player.vy = 0;
    }
  }

  function updateGuards(dt) {
    for (const guard of guards) {
      if (guard.waypoints.length < 2) {
        guard.moving = false;
        continue;
      }

      if (guard.pauseTimer > 0) {
        guard.pauseTimer -= dt;
        guard.moving = false;
        // Subtle scanning look-around while paused at waypoint
        guard.angle = normalizeAngle(guard.angle + Math.sin(elapsed * 2.2) * dt * 0.45);
        continue;
      }

      const target = guard.waypoints[guard.targetIndex];
      const dx = target.x - guard.x;
      const dy = target.y - guard.y;
      const dist = Math.hypot(dx, dy);

      if (dist <= guard.speed * dt + 1) {
        guard.x = target.x;
        guard.y = target.y;
        guard.targetIndex = (guard.targetIndex + 1) % guard.waypoints.length;
        guard.pauseTimer = guard.pauseDuration;
        guard.moving = false;
      } else {
        const desiredAngle = Math.atan2(dy, dx);
        const diff = normalizeAngle(desiredAngle - guard.angle);
        guard.angle = normalizeAngle(guard.angle + diff * Math.min(1, dt * 8));

        guard.x += (dx / dist) * guard.speed * dt;
        guard.y += (dy / dist) * guard.speed * dt;
        guard.walkCycle += dt * 7.5;
        guard.moving = true;
      }
    }
  }

  function freezePlayerMovement() {
    player.vx = 0;
    player.vy = 0;
    player.speedRatio = 0;
    player.moving = false;
  }

  function update(dt) {
    elapsed += dt;
    player.idlePhase += dt;

    // Update ambient particles
    for (const p of particles) {
      p.x += p.speedX * dt;
      p.y += p.speedY * dt;
      if (p.x > WIDTH) p.x -= WIDTH;
      if (p.y > HEIGHT) p.y -= HEIGHT;
    }

    // Fade subtle movement trail puffs
    for (let i = footPuffs.length - 1; i >= 0; i--) {
      const puff = footPuffs[i];
      puff.life -= dt;
      puff.radius += dt * 10;
      if (puff.life <= 0) footPuffs.splice(i, 1);
    }

    // Keep guards patrolling subtly on the title screen for live atmosphere
    if (gameState === "title") {
      updateGuards(dt);
      return;
    }

    if (gameState !== "playing") return;

    // Update patrolling guards
    updateGuards(dt);

    // Read movement input (WASD + all four Arrow Keys)
    let inputX = 0;
    let inputY = 0;
    if (keys.has("ArrowLeft") || keys.has("KeyA")) inputX -= 1;
    if (keys.has("ArrowRight") || keys.has("KeyD")) inputX += 1;
    if (keys.has("ArrowUp") || keys.has("KeyW")) inputY -= 1;
    if (keys.has("ArrowDown") || keys.has("KeyS")) inputY += 1;

    const hasInput = inputX !== 0 || inputY !== 0;

    if (hasInput) {
      const mag = Math.hypot(inputX, inputY);
      const targetVx = (inputX / mag) * player.maxSpeed;
      const targetVy = (inputY / mag) * player.maxSpeed;
      const maxDelta = player.accel * dt;
      const dvx = targetVx - player.vx;
      const dvy = targetVy - player.vy;
      const dvMag = Math.hypot(dvx, dvy);
      if (dvMag <= maxDelta) {
        player.vx = targetVx;
        player.vy = targetVy;
      } else {
        player.vx += (dvx / dvMag) * maxDelta;
        player.vy += (dvy / dvMag) * maxDelta;
      }
    } else {
      const speed = Math.hypot(player.vx, player.vy);
      const drop = player.friction * dt;
      if (speed <= drop) {
        player.vx = 0;
        player.vy = 0;
      } else {
        const scale = (speed - drop) / speed;
        player.vx *= scale;
        player.vy *= scale;
      }
    }

    // Track previous position to calculate true displacement
    const prevX = player.x;
    const prevY = player.y;

    player.x += player.vx * dt;
    player.y += player.vy * dt;

    // Resolve collisions against solid obstacles (2 passes for crisp corners)
    for (let pass = 0; pass < 2; pass++) {
      clampPlayerToArena();
      for (const rect of obstacles) {
        resolveCircleRect(player, rect);
      }
    }
    clampPlayerToArena();

    const movedDist = Math.hypot(player.x - prevX, player.y - prevY);
    const effectiveSpeed = dt > 0 ? movedDist / dt : 0;
    player.speedRatio = Math.min(1, effectiveSpeed / player.maxSpeed);
    player.moving = effectiveSpeed > 8;

    // Smoothly rotate player toward input direction
    if (hasInput) {
      const targetAngle = Math.atan2(inputY, inputX);
      const diff = normalizeAngle(targetAngle - player.angle);
      player.angle = normalizeAngle(player.angle + diff * Math.min(1, dt * 16));
    }

    // Advance walking animation & subtle footstep dust trail
    if (player.moving) {
      player.walkCycle += dt * (4.5 + player.speedRatio * 8.5);
      player.stepTimer -= dt;
      if (player.stepTimer <= 0) {
        player.stepTimer = 0.14;
        const backX = -Math.cos(player.angle) * 10;
        const backY = -Math.sin(player.angle) * 10;
        const side = Math.sin(player.walkCycle) >= 0 ? 1 : -1;
        const perpX = -Math.sin(player.angle) * 5 * side;
        const perpY = Math.cos(player.angle) * 5 * side;
        footPuffs.push({
          x: player.x + backX + perpX,
          y: player.y + backY + perpY,
          radius: 3.2,
          life: 0.38,
          maxLife: 0.38,
        });
      }
    } else {
      player.stepTimer = 0.05;
      const neutral = Math.round(player.walkCycle / Math.PI) * Math.PI;
      player.walkCycle += (neutral - player.walkCycle) * Math.min(1, dt * 10);
    }

    // Check shadow cover
    player.inShadow = shadowZones.some((zone) => isPointInRect(player.x, player.y, zone));

    // Check spotlight detection
    const spottedByLight =
      !player.inShadow &&
      spotlights.some((light) => isPointInSpotlight(player.x, player.y, light, elapsed));

    // Check guard detection (with wall occlusion & shadow protection)
    let spottedByGuard = false;
    for (const guard of guards) {
      const sees = isPlayerSeenByGuard(guard);
      guard.alerting = sees;
      if (sees) spottedByGuard = true;
    }

    if (spottedByLight || spottedByGuard) {
      caughtReason = spottedByGuard ? "guard" : "spotlight";
      const rate = spottedByGuard ? 2.8 : 2.4;
      player.exposure = Math.min(1, player.exposure + dt * rate);
      if (player.exposure >= 1) {
        gameState = "caught";
        freezePlayerMovement();
      }
    } else {
      player.exposure = Math.max(0, player.exposure - dt * 1.45);
    }

    // Collect shards
    for (const shard of shards) {
      if (!shard.collected && Math.hypot(player.x - shard.x, player.y - shard.y) < player.radius + 14) {
        shard.collected = true;
      }
    }

    // Check extraction goal
    if (Math.hypot(player.x - goal.x, player.y - goal.y) < player.radius + goal.radius - 4) {
      const collected = shards.filter((s) => s.collected).length;
      completedLevels.add(currentLevelIndex);
      levelBestShards[currentLevelIndex] = Math.max(levelBestShards[currentLevelIndex] || 0, collected);
      freezePlayerMovement();

      if (currentLevelIndex < LEVELS.length - 1) {
        gameState = "levelComplete";
      } else {
        runElapsedTime = Math.max(0, elapsed - runStartTime);
        gameState = "victory";
      }
    }
  }

  function drawBackground() {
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
    ctx.strokeStyle = "rgba(114, 214, 255, 0.22)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(ARENA.left, ARENA.top, ARENA.right - ARENA.left, ARENA.bottom - ARENA.top);

    // Dashed route guideline for the active level
    if (currentLevel && currentLevel.routePath.length >= 2) {
      ctx.save();
      ctx.setLineDash([8, 12]);
      ctx.strokeStyle = "rgba(114, 214, 255, 0.13)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      const [first, ...rest] = currentLevel.routePath;
      ctx.moveTo(first[0], first[1]);
      for (const pt of rest) {
        ctx.lineTo(pt[0], pt[1]);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawShadowZones() {
    for (const z of shadowZones) {
      ctx.fillStyle = "rgba(3, 6, 12, 0.74)";
      ctx.fillRect(z.x, z.y, z.w, z.h);

      ctx.strokeStyle = "rgba(72, 239, 178, 0.22)";
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 5]);
      ctx.strokeRect(z.x + 1, z.y + 1, z.w - 2, z.h - 2);
      ctx.setLineDash([]);

      ctx.fillStyle = "rgba(150, 210, 200, 0.4)";
      ctx.font = '600 10px "Segoe UI", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText("SHADOW", z.x + z.w / 2, z.y + z.h - 10);
    }
  }

  function drawGuardCones() {
    const rays = 18;
    for (const guard of guards) {
      const startAngle = guard.angle - guard.visionSpread;
      const step = (guard.visionSpread * 2) / rays;

      const grad = ctx.createRadialGradient(
        guard.x,
        guard.y,
        8,
        guard.x,
        guard.y,
        guard.visionRange
      );

      if (guard.alerting) {
        grad.addColorStop(0, "rgba(255, 92, 92, 0.48)");
        grad.addColorStop(0.6, "rgba(255, 72, 72, 0.22)");
        grad.addColorStop(1, "rgba(255, 72, 72, 0)");
      } else {
        grad.addColorStop(0, "rgba(255, 130, 92, 0.34)");
        grad.addColorStop(0.6, "rgba(255, 108, 72, 0.13)");
        grad.addColorStop(1, "rgba(255, 108, 72, 0)");
      }

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(guard.x, guard.y);
      for (let i = 0; i <= rays; i++) {
        const a = startAngle + i * step;
        const d = getVisionRayDistance(guard.x, guard.y, a, guard.visionRange);
        ctx.lineTo(guard.x + Math.cos(a) * d, guard.y + Math.sin(a) * d);
      }
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.restore();
    }
  }

  function drawGuards() {
    for (const guard of guards) {
      // Subtle patrol track dots
      if (guard.waypoints.length >= 2) {
        ctx.save();
        ctx.setLineDash([3, 7]);
        ctx.strokeStyle = "rgba(255, 122, 95, 0.14)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(guard.waypoints[0].x, guard.waypoints[0].y);
        for (let i = 1; i < guard.waypoints.length; i++) {
          ctx.lineTo(guard.waypoints[i].x, guard.waypoints[i].y);
        }
        ctx.stroke();
        ctx.restore();
      }

      const stride = guard.moving ? Math.sin(guard.walkCycle) * 4 : 0;
      const bodyColor = guard.alerting ? "#4d1f26" : "#2f2026";
      const rimColor = guard.alerting ? "#ff5b5b" : "#ff8d6b";

      ctx.save();
      // Contact shadow
      ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
      ctx.beginPath();
      ctx.ellipse(guard.x + 2, guard.y + 4, 13, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(guard.x, guard.y);
      ctx.rotate(guard.angle);

      // Feet
      ctx.fillStyle = "#170e12";
      ctx.beginPath();
      ctx.ellipse(stride, -6, 4.2, 2.5, 0, 0, Math.PI * 2);
      ctx.ellipse(-stride, 6, 4.2, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Armored shoulders (distinct angular silhouette)
      ctx.fillStyle = bodyColor;
      ctx.strokeStyle = rimColor;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.roundRect(-9, -11.5, 18, 23, 5);
      ctx.fill();
      ctx.stroke();

      // Helmet
      ctx.fillStyle = guard.alerting ? "#6b262e" : "#402830";
      ctx.beginPath();
      ctx.arc(1, 0, 7.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Guard scanner visor
      ctx.fillStyle = guard.alerting ? "#ff4a4a" : "#ffae6b";
      ctx.shadowColor = guard.alerting ? "rgba(255, 74, 74, 0.9)" : "rgba(255, 140, 80, 0.7)";
      ctx.shadowBlur = 9;
      ctx.fillRect(4.5, -4, 3.8, 8);
      ctx.shadowBlur = 0;

      ctx.restore();
    }
  }

  function drawObstacles() {
    for (const o of obstacles) {
      ctx.save();

      ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
      ctx.fillRect(o.x + 5, o.y + 6, o.w, o.h);

      const bodyGrad = ctx.createLinearGradient(o.x, o.y, o.x, o.y + o.h);
      bodyGrad.addColorStop(0, "#1c283d");
      bodyGrad.addColorStop(1, "#101827");
      ctx.fillStyle = bodyGrad;
      ctx.fillRect(o.x, o.y, o.w, o.h);

      ctx.fillStyle = "rgba(148, 198, 255, 0.14)";
      ctx.fillRect(o.x, o.y, o.w, 4);

      ctx.save();
      ctx.beginPath();
      ctx.rect(o.x + 4, o.y + 6, o.w - 8, o.h - 10);
      ctx.clip();
      ctx.strokeStyle = "rgba(120, 165, 220, 0.09)";
      ctx.lineWidth = 1.5;
      for (let d = -o.h; d < o.w + o.h; d += 12) {
        ctx.beginPath();
        ctx.moveTo(o.x + d, o.y);
        ctx.lineTo(o.x + d - o.h, o.y + o.h);
        ctx.stroke();
      }
      ctx.restore();

      ctx.strokeStyle = "rgba(114, 178, 240, 0.34)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(o.x + 0.5, o.y + 0.5, o.w - 1, o.h - 1);

      if (o.type === "crate" || o.type === "block") {
        ctx.strokeStyle = "rgba(114, 178, 240, 0.16)";
        ctx.lineWidth = 1;
        ctx.strokeRect(o.x + 8, o.y + 8, o.w - 16, o.h - 16);
      }

      ctx.restore();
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
      ctx.restore();
    }
  }

  function drawSpotlightEmitters() {
    for (const light of spotlights) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(light.originX, light.originY, 6, 0, Math.PI * 2);
      ctx.fillStyle = "#ffe29a";
      ctx.shadowColor = "rgba(255, 226, 154, 0.65)";
      ctx.shadowBlur = 10;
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

  function drawFootPuffs() {
    for (const puff of footPuffs) {
      const alpha = (puff.life / puff.maxLife) * 0.24;
      ctx.fillStyle = player.inShadow
        ? `rgba(72, 239, 178, ${alpha})`
        : `rgba(155, 210, 255, ${alpha})`;
      ctx.beginPath();
      ctx.arc(puff.x, puff.y, puff.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPlayer() {
    const stride = Math.sin(player.walkCycle) * player.speedRatio;
    const armSwing = -stride * 4.5;
    const footSlide = stride * 5.2;
    const idleBreath = Math.sin(player.idlePhase * 3.1) * (1 - player.speedRatio * 0.7);
    const bodyBob = Math.abs(Math.sin(player.walkCycle)) * player.speedRatio * 0.9;
    const scalePulse = 1 + idleBreath * 0.035 + bodyBob * 0.03;

    const accentColor =
      player.exposure > 0 ? "#ff6b6b" : player.inShadow ? "#48efb2" : "#72d6ff";
    const cloakFill = player.inShadow ? "#111c2c" : "#1e2e46";
    const cloakRim = player.inShadow ? "rgba(72, 239, 178, 0.8)" : "rgba(150, 215, 255, 0.88)";
    const hoodFill = player.inShadow ? "#172538" : "#273b58";

    ctx.save();

    if (player.exposure > 0) {
      ctx.beginPath();
      ctx.arc(
        player.x,
        player.y,
        player.radius + 9,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * player.exposure
      );
      ctx.strokeStyle = "#ff6b6b";
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius + 4 + idleBreath * 0.8, 0, Math.PI * 2);
    ctx.strokeStyle = player.inShadow
      ? "rgba(72, 239, 178, 0.25)"
      : "rgba(114, 214, 255, 0.22)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    ctx.beginPath();
    ctx.ellipse(player.x + 2, player.y + 4, player.radius * 0.95, player.radius * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(player.x, player.y);
    ctx.rotate(player.angle);
    ctx.scale(scalePulse, scalePulse);

    ctx.strokeStyle = accentColor;
    ctx.globalAlpha = 0.35 + player.speedRatio * 0.45;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(player.radius + 2, -4);
    ctx.lineTo(player.radius + 6.5, 0);
    ctx.lineTo(player.radius + 2, 4);
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.fillStyle = "#0b121e";
    ctx.strokeStyle = "rgba(140, 185, 230, 0.35)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(footSlide, -6.5, 4.8, 2.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-footSlide, 6.5, 4.8, 2.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const swaySpeed = player.moving ? 9.5 : 3.2;
    const swayAmp = player.moving ? 4.8 : 2.1;
    const tailWave = Math.sin(player.idlePhase * swaySpeed) * swayAmp;
    ctx.fillStyle = player.inShadow ? "rgba(72, 239, 178, 0.55)" : "rgba(114, 214, 255, 0.65)";
    ctx.beginPath();
    ctx.moveTo(-6, -2.5);
    ctx.quadraticCurveTo(-13, tailWave * 0.6, -18 - player.speedRatio * 3, tailWave);
    ctx.quadraticCurveTo(-12, tailWave * 0.4 + 3, -6, 2.5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#2b405f";
    ctx.strokeStyle = cloakRim;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(2 + armSwing, -10.5, 4.4, 2.8, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(2 - armSwing, 10.5, 4.4, 2.8, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = cloakFill;
    ctx.strokeStyle = cloakRim;
    ctx.lineWidth = 1.8;
    ctx.shadowColor = player.inShadow
      ? "rgba(72, 239, 178, 0.28)"
      : "rgba(114, 214, 255, 0.45)";
    ctx.shadowBlur = player.inShadow ? 8 : 12;
    ctx.beginPath();
    ctx.ellipse(-1, 0, 10, 11.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.fillStyle = hoodFill;
    ctx.strokeStyle = cloakRim;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.quadraticCurveTo(6, -7.5, -2.5, -7);
    ctx.quadraticCurveTo(-8.5, -4, -9, 0);
    ctx.quadraticCurveTo(-8.5, 4, -2.5, 7);
    ctx.quadraticCurveTo(6, 7.5, 8, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = accentColor;
    ctx.shadowColor = accentColor;
    ctx.shadowBlur = 9 + Math.sin(player.idlePhase * 4) * 2;
    ctx.beginPath();
    ctx.moveTo(6.8, 0);
    ctx.lineTo(3.2, -4.4);
    ctx.lineTo(1.8, -2.6);
    ctx.lineTo(4.2, 0);
    ctx.lineTo(1.8, 2.6);
    ctx.lineTo(3.2, 4.4);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.strokeStyle = "rgba(215, 238, 255, 0.3)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-7.5, 0);
    ctx.lineTo(1.2, 0);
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
    ctx.fillStyle = "rgba(6, 10, 18, 0.82)";
    ctx.fillRect(0, 0, WIDTH, 60);
    ctx.strokeStyle = "rgba(114, 214, 255, 0.16)";
    ctx.beginPath();
    ctx.moveTo(0, 60);
    ctx.lineTo(WIDTH, 60);
    ctx.stroke();

    // Game title + Level name (left)
    ctx.fillStyle = "#e8f3ff";
    ctx.font = '700 18px "Segoe UI", sans-serif';
    ctx.textAlign = "left";
    ctx.fillText("SHADOW ROUTE", 36, 28);

    ctx.fillStyle = "rgba(114, 214, 255, 0.85)";
    ctx.font = '600 11px "Segoe UI", sans-serif';
    ctx.fillText(`LVL ${currentLevelIndex + 1}/5 · ${currentLevel.name.toUpperCase()}`, 36, 46);

    // Status pill (center) + level progress pips below it
    const statusText = player.inShadow ? "HIDDEN" : player.exposure > 0 ? "EXPOSED" : "VISIBLE";
    const statusColor = player.inShadow ? "#48efb2" : player.exposure > 0 ? "#ff6b6b" : "#ffd27d";

    ctx.font = '600 13px "Segoe UI", sans-serif';
    ctx.textAlign = "center";
    ctx.fillStyle = statusColor;
    ctx.fillText(`STATUS: ${statusText}`, WIDTH / 2, 26);

    // 5-level progress pips
    const pipGap = 18;
    const pipStartX = WIDTH / 2 - ((LEVELS.length - 1) * pipGap) / 2;
    for (let i = 0; i < LEVELS.length; i++) {
      const px = pipStartX + i * pipGap;
      const py = 43;
      const isCurrent = i === currentLevelIndex;
      const isDone = completedLevels.has(i);

      ctx.beginPath();
      ctx.arc(px, py, isCurrent ? 5 : 3.5, 0, Math.PI * 2);
      if (isDone) {
        ctx.fillStyle = "#48efb2";
        ctx.fill();
      } else if (isCurrent) {
        ctx.fillStyle = "#72d6ff";
        ctx.fill();
      } else {
        ctx.fillStyle = "rgba(160, 190, 225, 0.25)";
        ctx.fill();
      }
      if (isCurrent) {
        ctx.strokeStyle = "rgba(220, 245, 255, 0.85)";
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    }

    // Shards counter (right)
    ctx.textAlign = "right";
    ctx.font = '600 13px "Segoe UI", sans-serif';
    ctx.fillStyle = "#b8d5f5";
    ctx.fillText(`SHARDS: ${collected} / ${shards.length}`, WIDTH - 36, 28);

    const hazardText =
      guards.length > 0 && spotlights.length > 0
        ? `${guards.length} GUARDS · ${spotlights.length} BEAMS`
        : guards.length > 0
        ? `${guards.length} ${guards.length === 1 ? "GUARD" : "GUARDS"}`
        : `${spotlights.length} BEAMS`;
    ctx.font = '600 10px "Segoe UI", sans-serif';
    ctx.fillStyle = "rgba(165, 192, 220, 0.55)";
    ctx.fillText(hazardText, WIDTH - 36, 46);

    // Compact bottom telemetry bar
    const stateLabel = player.moving ? "MOVING" : "IDLE";
    const px = Math.round(player.x);
    const py = Math.round(player.y);
    const facing = getFacingLabel(player.angle);
    ctx.font = '600 11px "Segoe UI", sans-serif';
    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(155, 190, 225, 0.65)";
    ctx.fillText(`STATE: ${stateLabel}`, ARENA.left, HEIGHT - 16);

    ctx.textAlign = "center";
    ctx.fillText(`FACING: ${facing}`, WIDTH / 2, HEIGHT - 16);

    ctx.textAlign = "right";
    ctx.fillText(`POS: ${px}, ${py}`, ARENA.right, HEIGHT - 16);

    ctx.restore();
  }

  function drawTitleScreen() {
    ctx.fillStyle = "rgba(5, 9, 17, 0.58)";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const pulse = 0.65 + Math.sin(elapsed * 3) * 0.35;

    ctx.save();
    ctx.textAlign = "center";

    ctx.fillStyle = "rgba(114, 214, 255, 0.88)";
    ctx.font = '600 13px "Segoe UI", sans-serif';
    ctx.fillText("5-LEVEL STEALTH PROGRESSION · PHASE 3", WIDTH / 2, 180);

    ctx.font = '800 68px "Segoe UI", sans-serif';
    ctx.fillStyle = "#f0f7ff";
    ctx.shadowColor = "rgba(114, 214, 255, 0.55)";
    ctx.shadowBlur = 28;
    ctx.fillText("SHADOW ROUTE", WIDTH / 2, 250);
    ctx.shadowBlur = 0;

    const lineGrad = ctx.createLinearGradient(WIDTH / 2 - 140, 0, WIDTH / 2 + 140, 0);
    lineGrad.addColorStop(0, "rgba(114, 214, 255, 0)");
    lineGrad.addColorStop(0.5, "rgba(114, 214, 255, 0.9)");
    lineGrad.addColorStop(1, "rgba(114, 214, 255, 0)");
    ctx.strokeStyle = lineGrad;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(WIDTH / 2 - 140, 270);
    ctx.lineTo(WIDTH / 2 + 140, 270);
    ctx.stroke();

    ctx.fillStyle = "#a8bdd6";
    ctx.font = '400 18px "Segoe UI", sans-serif';
    ctx.fillText("Slip through the shadows. Evade guards and beams. Escape all 5 sectors.", WIDTH / 2, 308);

    const btnW = 248;
    const btnH = 48;
    const btnX = WIDTH / 2 - btnW / 2;
    const btnY = 346;

    ctx.fillStyle = `rgba(72, 198, 255, ${0.18 + pulse * 0.1})`;
    ctx.strokeStyle = `rgba(114, 214, 255, ${0.6 + pulse * 0.35})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(btnX, btnY, btnW, btnH, 24);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#eef7ff";
    ctx.font = '700 15px "Segoe UI", sans-serif';
    ctx.fillText("START LEVEL 1 (ENTER)", WIDTH / 2, btnY + 30);

    ctx.fillStyle = "rgba(165, 195, 225, 0.65)";
    ctx.font = '500 12px "Segoe UI", sans-serif';
    ctx.fillText("Press 1–5 anytime to jump directly to any level", WIDTH / 2, 422);

    ctx.restore();
  }

  function drawOverlay(eyebrow, title, subtitle, promptText, accentColor) {
    ctx.fillStyle = "rgba(5, 9, 17, 0.72)";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.save();
    ctx.textAlign = "center";

    if (eyebrow) {
      ctx.fillStyle = "rgba(180, 215, 245, 0.8)";
      ctx.font = '600 13px "Segoe UI", sans-serif';
      ctx.fillText(eyebrow, WIDTH / 2, 194);
    }

    ctx.fillStyle = accentColor;
    ctx.font = '800 50px "Segoe UI", sans-serif';
    ctx.fillText(title, WIDTH / 2, 246);

    ctx.fillStyle = "#d3e2f2";
    ctx.font = '400 18px "Segoe UI", sans-serif';
    ctx.fillText(subtitle, WIDTH / 2, 288);

    ctx.fillStyle = "rgba(255, 255, 255, 0.84)";
    ctx.font = '600 15px "Segoe UI", sans-serif';
    ctx.fillText(promptText, WIDTH / 2, 340);
    ctx.restore();
  }

  function render() {
    drawBackground();
    drawShadowZones();
    drawGoal();
    drawShards();
    drawGuardCones();
    drawSpotlights();
    drawObstacles();
    drawGuards();
    drawFootPuffs();
    drawPlayer();
    drawSpotlightEmitters();
    drawParticles();

    if (gameState === "title") {
      drawTitleScreen();
    } else {
      drawHud();
      if (gameState === "caught") {
        const msg =
          caughtReason === "guard"
            ? "A patrolling guard caught sight of you."
            : "The spotlight locked onto your position.";
        drawOverlay(
          `LEVEL ${currentLevelIndex + 1} · ${currentLevel.name.toUpperCase()}`,
          "SPOTTED",
          msg,
          "Click or press Enter to retry this level",
          "#ff6b6b"
        );
      } else if (gameState === "levelComplete") {
        const collected = shards.filter((s) => s.collected).length;
        const nextLevel = LEVELS[currentLevelIndex + 1];
        drawOverlay(
          `LEVEL ${currentLevelIndex + 1} OF ${LEVELS.length} COMPLETE`,
          currentLevel.name.toUpperCase(),
          `Shards collected: ${collected}/${shards.length} · Next: ${nextLevel.name}`,
          `Click or press Enter for Level ${currentLevelIndex + 2}`,
          "#48efb2"
        );
      } else if (gameState === "victory") {
        const totalPossible = LEVELS.reduce((sum, lvl) => sum + lvl.shards.length, 0);
        const totalBest = LEVELS.reduce((sum, _, idx) => sum + (levelBestShards[idx] || 0), 0);
        drawOverlay(
          "ALL 5 LEVELS CLEARED",
          "MISSION COMPLETE",
          `Total shards: ${totalBest}/${totalPossible} · Run time: ${formatTime(runElapsedTime)}`,
          "Click or press Enter to play again from Level 1",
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

  function handleAdvanceAction() {
    if (gameState === "title") {
      startNewRun(0);
    } else if (gameState === "caught") {
      restartCurrentLevel();
    } else if (gameState === "levelComplete") {
      loadLevel(currentLevelIndex + 1);
      gameState = "playing";
    } else if (gameState === "victory") {
      startNewRun(0);
    }
  }

  // Event listeners
  window.addEventListener("keydown", (event) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(event.code)) {
      event.preventDefault();
    }
    keys.add(event.code);

    if (event.code === "Enter" && gameState !== "playing") {
      handleAdvanceAction();
    } else if (event.code === "KeyR" && gameState !== "title") {
      restartCurrentLevel();
    } else if (event.code.startsWith("Digit")) {
      const num = parseInt(event.code.slice(5), 10);
      if (num >= 1 && num <= LEVELS.length) {
        if (gameState === "title") runStartTime = elapsed;
        loadLevel(num - 1);
        gameState = "playing";
      }
    }
  });

  window.addEventListener("keyup", (event) => {
    keys.delete(event.code);
  });

  window.addEventListener("blur", () => {
    keys.clear();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) keys.clear();
  });

  canvas.addEventListener("click", () => {
    if (gameState !== "playing") {
      handleAdvanceAction();
    }
  });

  window.addEventListener("resize", setupCanvasResolution);

  // Initialize Level 1 and start loop
  setupCanvasResolution();
  loadLevel(0);
  requestAnimationFrame(gameLoop);
})();
