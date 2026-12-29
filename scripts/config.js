/* ==========================================================================
   Shadow Route — Core Game Configuration
   ========================================================================== */

(function (global) {
  "use strict";

  const GAME_STATES = Object.freeze({
    MENU: "menu",
    PLAYING: "playing",
    PAUSED: "paused",
    CAUGHT: "caught",
    LEVEL_COMPLETE: "level_complete",
  });

  const GAME_CONFIG = Object.freeze({
    title: "Shadow Route",
    version: "0.1.0",

    // Logical canvas coordinate space (scaled responsively with DPR)
    canvas: Object.freeze({
      width: 1280,
      height: 720,
      tileSize: 64,
      gridCols: 20,
      gridRows: 11,
      minDelta: 0.001,
      maxDelta: 0.05,
    }),

    // Stealth & movement tuning defaults
    player: Object.freeze({
      radius: 14,
      walkSpeed: 195,
      crouchSpeed: 105,
      sprintSpeed: 265,
      acceleration: 1400,
      friction: 1600,
      turnSpeed: 12,
      walkCycleSpeed: 11,
      idlePulseSpeed: 2.8,
      shadowVisibilityMultiplier: 0.45,
    }),

    // Progressive difficulty scaling baselines
    difficulty: Object.freeze({
      baseGuardSpeed: 72,
      baseVisionRange: 175,
      baseVisionAngleDeg: 54,
      speedScalePerLevel: 0.12,
      visionScalePerLevel: 0.08,
      alertDecayRate: 0.35,
    }),

    // Minimum planned levels requirement
    minPlannedLevels: 5,

    // Visual palette for canvas rendering
    palette: Object.freeze({
      void: "#05080d",
      floorBase: "#0b131e",
      floorAlt: "#0e1724",
      gridLine: "rgba(96, 145, 190, 0.08)",
      shadowZone: "rgba(3, 6, 11, 0.62)",
      shadowBorder: "rgba(45, 212, 191, 0.16)",
      wallTop: "#1a2636",
      wallSide: "#101824",
      wallEdge: "rgba(130, 175, 215, 0.22)",
      extractionGlow: "rgba(45, 212, 191, 0.28)",
      extractionCore: "#2dd4bf",
      playerCore: "#e6eef7",
      playerRing: "#2dd4bf",
      guardCore: "#f43f5e",
      visionFill: "rgba(244, 63, 94, 0.16)",
      visionEdge: "rgba(244, 63, 94, 0.48)",
      routeLine: "rgba(45, 212, 191, 0.35)",
      amber: "#f59e0b",
    }),
  });

  global.ShadowRoute = global.ShadowRoute || {};
  global.ShadowRoute.GAME_STATES = GAME_STATES;
  global.ShadowRoute.GAME_CONFIG = GAME_CONFIG;
})(window);
