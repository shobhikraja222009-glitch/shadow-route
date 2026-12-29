/* ==========================================================================
   Shadow Route — Separate Level Data (5 Planned Playable Sectors)
   Coordinates are expressed in tile units on the 20×11 logical grid.
   ========================================================================== */

(function (global) {
  "use strict";

  const LEVELS = Object.freeze([
    {
      id: 1,
      code: "SECTOR 01",
      name: "Courtyard Entry",
      difficulty: "Easy",
      parTimeSec: 35,
      guardSpeedMultiplier: 1.0,
      visionMultiplier: 1.0,
      description: "Learn patrol timing and shadow cover across the outer courtyard.",
      spawn: { col: 1.5, row: 5.5 },
      extraction: { col: 18, row: 5, w: 1.2, h: 1.8 },
      walls: [
        // Outer perimeter walls framing the sector
        { col: 0, row: 0, w: 20, h: 0.4, kind: "wall" },
        { col: 0, row: 10.6, w: 20, h: 0.4, kind: "wall" },
        // Entry corridor & flank baffles
        { col: 4, row: 0.4, w: 1, h: 3.1, kind: "wall" },
        { col: 4, row: 7.5, w: 1, h: 3.1, kind: "wall" },
        // Tactical cover obstacles (block movement & guard vision)
        { col: 6.5, row: 4.5, w: 1, h: 1.8, kind: "obstacle" },
        { col: 10, row: 3.5, w: 2, h: 3, kind: "wall" },
        { col: 10, row: 8.2, w: 1.2, h: 1.2, kind: "obstacle" },
        // Exit corridor dividers
        { col: 14, row: 0.4, w: 1, h: 3.2, kind: "wall" },
        { col: 14, row: 7.4, w: 1, h: 3.2, kind: "wall" },
        { col: 16.5, row: 4.8, w: 0.9, h: 1.4, kind: "obstacle" },
      ],
      shadowZones: [
        { col: 1.8, row: 1.0, w: 2.0, h: 2.4 },
        { col: 5.2, row: 8.0, w: 2.5, h: 2.2 },
        { col: 12.2, row: 1.2, w: 1.6, h: 2.6 },
        { col: 15.2, row: 7.8, w: 2.2, h: 2.2 },
      ],
      guards: [
        {
          id: "g1-1",
          waypoints: [
            { col: 8, row: 2.5 },
            { col: 8, row: 8.5 },
          ],
          speed: 70,
          visionRange: 170,
          visionAngleDeg: 52,
        },
        {
          id: "g1-2",
          waypoints: [
            { col: 16, row: 2.5 },
            { col: 16, row: 8.5 },
          ],
          speed: 74,
          visionRange: 175,
          visionAngleDeg: 52,
        },
      ],
      objectives: [{ type: "intel", col: 11, row: 2.5, label: "Access Log" }],
    },
    {
      id: 2,
      code: "SECTOR 02",
      name: "Archive Hall",
      difficulty: "Normal",
      parTimeSec: 45,
      guardSpeedMultiplier: 1.12,
      visionMultiplier: 1.08,
      description: "Tight stacks and overlapping sightlines guard the archived manifest.",
      spawn: { col: 1.5, row: 9.0 },
      extraction: { col: 18, row: 1.5, w: 1.2, h: 1.6 },
      walls: [
        { col: 4, row: 1, w: 1, h: 5 },
        { col: 4, row: 8, w: 1, h: 2 },
        { col: 8, row: 3, w: 1, h: 6 },
        { col: 12, row: 1, w: 1, h: 4 },
        { col: 12, row: 7, w: 1, h: 3 },
        { col: 16, row: 3, w: 1, h: 5 },
      ],
      shadowZones: [
        { col: 1.5, row: 2, w: 2, h: 2.5 },
        { col: 5.5, row: 4.5, w: 2, h: 2.2 },
        { col: 9.5, row: 7.2, w: 2, h: 2.5 },
        { col: 13.5, row: 2, w: 2, h: 2 },
      ],
      guards: [
        {
          id: "g2-1",
          waypoints: [
            { col: 6.2, row: 1.8 },
            { col: 6.2, row: 9.2 },
          ],
          speed: 82,
          visionRange: 185,
          visionAngleDeg: 54,
        },
        {
          id: "g2-2",
          waypoints: [
            { col: 10.2, row: 9.0 },
            { col: 10.2, row: 2.0 },
          ],
          speed: 84,
          visionRange: 185,
          visionAngleDeg: 56,
        },
        {
          id: "g2-3",
          waypoints: [
            { col: 14.2, row: 2.2 },
            { col: 14.2, row: 8.8 },
          ],
          speed: 86,
          visionRange: 190,
          visionAngleDeg: 54,
        },
      ],
      objectives: [{ type: "keycard", col: 10.2, row: 5.5, label: "Vault Keycard" }],
    },
    {
      id: 3,
      code: "SECTOR 03",
      name: "Signal Relay",
      difficulty: "Moderate",
      parTimeSec: 55,
      guardSpeedMultiplier: 1.24,
      visionMultiplier: 1.16,
      description: "Cross-patrolling sentries sweep the central relay corridor.",
      spawn: { col: 1.5, row: 5.5 },
      extraction: { col: 18, row: 5.0, w: 1.2, h: 1.6 },
      walls: [
        { col: 4, row: 2, w: 2, h: 1 },
        { col: 4, row: 8, w: 2, h: 1 },
        { col: 8, row: 4, w: 1, h: 3 },
        { col: 11, row: 4, w: 1, h: 3 },
        { col: 14, row: 2, w: 2, h: 1 },
        { col: 14, row: 8, w: 2, h: 1 },
      ],
      shadowZones: [
        { col: 2.2, row: 1.2, w: 1.5, h: 2.2 },
        { col: 6.2, row: 4.5, w: 1.5, h: 2.0 },
        { col: 9.2, row: 1.5, w: 1.6, h: 1.8 },
        { col: 12.4, row: 7.4, w: 1.6, h: 2.0 },
      ],
      guards: [
        {
          id: "g3-1",
          waypoints: [
            { col: 3.2, row: 3.5 },
            { col: 7.2, row: 3.5 },
            { col: 7.2, row: 7.5 },
            { col: 3.2, row: 7.5 },
          ],
          speed: 90,
          visionRange: 195,
          visionAngleDeg: 58,
        },
        {
          id: "g3-2",
          waypoints: [
            { col: 10, row: 1.8 },
            { col: 10, row: 9.2 },
          ],
          speed: 94,
          visionRange: 205,
          visionAngleDeg: 58,
        },
        {
          id: "g3-3",
          waypoints: [
            { col: 12.8, row: 7.5 },
            { col: 16.8, row: 7.5 },
            { col: 16.8, row: 3.5 },
            { col: 12.8, row: 3.5 },
          ],
          speed: 92,
          visionRange: 195,
          visionAngleDeg: 58,
        },
      ],
      objectives: [
        { type: "intel", col: 9.9, row: 5.5, label: "Cipher Core" },
      ],
    },
    {
      id: 4,
      code: "SECTOR 04",
      name: "Sublevel Vault",
      difficulty: "Hard",
      parTimeSec: 65,
      guardSpeedMultiplier: 1.36,
      visionMultiplier: 1.24,
      description: "Narrow chokepoints demand disciplined use of shadow pockets.",
      spawn: { col: 1.5, row: 1.8 },
      extraction: { col: 18, row: 8.5, w: 1.2, h: 1.5 },
      walls: [
        { col: 3, row: 3, w: 4, h: 1 },
        { col: 3, row: 7, w: 4, h: 1 },
        { col: 9, row: 1, w: 1, h: 4 },
        { col: 9, row: 7, w: 1, h: 3 },
        { col: 12, row: 3, w: 4, h: 1 },
        { col: 12, row: 7, w: 4, h: 1 },
      ],
      shadowZones: [
        { col: 1.2, row: 4.5, w: 2.0, h: 2.0 },
        { col: 7.2, row: 4.6, w: 1.6, h: 1.8 },
        { col: 10.4, row: 1.6, w: 1.4, h: 2.0 },
        { col: 16.2, row: 4.4, w: 2.2, h: 2.2 },
      ],
      guards: [
        {
          id: "g4-1",
          waypoints: [
            { col: 2.5, row: 5.5 },
            { col: 8.0, row: 5.5 },
          ],
          speed: 98,
          visionRange: 210,
          visionAngleDeg: 60,
        },
        {
          id: "g4-2",
          waypoints: [
            { col: 11.0, row: 2.0 },
            { col: 11.0, row: 9.0 },
          ],
          speed: 102,
          visionRange: 215,
          visionAngleDeg: 60,
        },
        {
          id: "g4-3",
          waypoints: [
            { col: 17.2, row: 2.2 },
            { col: 17.2, row: 7.8 },
          ],
          speed: 104,
          visionRange: 210,
          visionAngleDeg: 62,
        },
        {
          id: "g4-4",
          waypoints: [
            { col: 13.0, row: 5.5 },
            { col: 16.5, row: 5.5 },
          ],
          speed: 96,
          visionRange: 200,
          visionAngleDeg: 60,
        },
      ],
      objectives: [
        { type: "keycard", col: 5.0, row: 9.2, label: "Override Card" },
        { type: "intel", col: 14.0, row: 1.8, label: "Ledger File" },
      ],
    },
    {
      id: 5,
      code: "SECTOR 05",
      name: "Black Site Core",
      difficulty: "Expert",
      parTimeSec: 80,
      guardSpeedMultiplier: 1.48,
      visionMultiplier: 1.32,
      description: "Maximum security perimeter with interlocking patrols and tight extraction.",
      spawn: { col: 1.4, row: 5.5 },
      extraction: { col: 18.2, row: 5.0, w: 1.1, h: 1.6 },
      walls: [
        { col: 4, row: 1, w: 1, h: 3 },
        { col: 4, row: 7, w: 1, h: 3 },
        { col: 7, row: 4, w: 1, h: 3 },
        { col: 10, row: 2, w: 1, h: 2 },
        { col: 10, row: 7, w: 1, h: 2 },
        { col: 13, row: 4, w: 1, h: 3 },
        { col: 16, row: 1, w: 1, h: 3 },
        { col: 16, row: 7, w: 1, h: 3 },
      ],
      shadowZones: [
        { col: 2.0, row: 1.8, w: 1.6, h: 1.8 },
        { col: 2.0, row: 7.4, w: 1.6, h: 1.8 },
        { col: 8.4, row: 4.7, w: 1.2, h: 1.6 },
        { col: 11.4, row: 4.7, w: 1.2, h: 1.6 },
        { col: 14.2, row: 1.6, w: 1.5, h: 1.8 },
        { col: 14.2, row: 7.6, w: 1.5, h: 1.8 },
      ],
      guards: [
        {
          id: "g5-1",
          waypoints: [
            { col: 5.8, row: 2.0 },
            { col: 5.8, row: 9.0 },
          ],
          speed: 108,
          visionRange: 220,
          visionAngleDeg: 62,
        },
        {
          id: "g5-2",
          waypoints: [
            { col: 8.8, row: 2.0 },
            { col: 12.2, row: 2.0 },
            { col: 12.2, row: 9.0 },
            { col: 8.8, row: 9.0 },
          ],
          speed: 110,
          visionRange: 225,
          visionAngleDeg: 64,
        },
        {
          id: "g5-3",
          waypoints: [
            { col: 15.0, row: 9.0 },
            { col: 15.0, row: 2.0 },
          ],
          speed: 112,
          visionRange: 225,
          visionAngleDeg: 64,
        },
        {
          id: "g5-4",
          waypoints: [
            { col: 17.4, row: 2.0 },
            { col: 17.4, row: 9.0 },
          ],
          speed: 114,
          visionRange: 220,
          visionAngleDeg: 62,
        },
      ],
      objectives: [
        { type: "intel", col: 10.5, row: 5.5, label: "Black Box" },
      ],
    },
  ]);

  global.ShadowRoute = global.ShadowRoute || {};
  global.ShadowRoute.LEVELS = LEVELS;
})(window);
