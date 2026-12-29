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
      parTimeSec: 45,
      guardSpeedMultiplier: 0.9,
      visionMultiplier: 0.95,
      description: "Slip past one patrolling sentry using simple corridors and shadow cover.",
      spawn: { col: 1.5, row: 5.5 },
      extraction: { col: 18, row: 4.8, w: 1.2, h: 1.8 },
      walls: [
        // Outer perimeter framing
        { col: 0, row: 0, w: 20, h: 0.4, kind: "wall" },
        { col: 0, row: 10.6, w: 20, h: 0.4, kind: "wall" },
        // Simple entry and mid corridors
        { col: 4.5, row: 0.4, w: 1, h: 3.0, kind: "wall" },
        { col: 4.5, row: 7.6, w: 1, h: 3.0, kind: "wall" },
        { col: 9.8, row: 4.0, w: 1.4, h: 2.6, kind: "obstacle" },
        { col: 14.5, row: 0.4, w: 1, h: 3.2, kind: "wall" },
        { col: 14.5, row: 7.4, w: 1, h: 3.2, kind: "wall" },
      ],
      shadowZones: [
        { col: 2.0, row: 4.2, w: 2.0, h: 2.6 },
        { col: 6.2, row: 7.8, w: 2.8, h: 2.2 },
        { col: 11.8, row: 1.2, w: 2.2, h: 2.6 },
        { col: 15.8, row: 4.4, w: 1.8, h: 2.6 },
      ],
      guards: [
        {
          id: "g1-1",
          waypoints: [
            { col: 8.2, row: 2.2 },
            { col: 8.2, row: 8.6 },
          ],
          speed: 64,
          visionRange: 165,
          visionAngleDeg: 48,
        },
      ],
      objectives: [{ type: "intel", col: 12.9, row: 2.5, label: "Access Log" }],
    },
    {
      id: 2,
      code: "SECTOR 02",
      name: "Archive Hall",
      difficulty: "Normal",
      parTimeSec: 50,
      guardSpeedMultiplier: 1.12,
      visionMultiplier: 1.08,
      description: "Tight archive corridors, compact shadow pockets, and three alternating sentries.",
      spawn: { col: 1.4, row: 9.0 },
      extraction: { col: 18, row: 1.4, w: 1.2, h: 1.6 },
      walls: [
        // Outer perimeter framing
        { col: 0, row: 0, w: 20, h: 0.4, kind: "wall" },
        { col: 0, row: 10.6, w: 20, h: 0.4, kind: "wall" },
        // Archive corridor stacks
        { col: 4, row: 0.4, w: 1, h: 5.2, kind: "wall" },
        { col: 4, row: 7.8, w: 1, h: 2.8, kind: "wall" },
        { col: 8, row: 2.8, w: 1, h: 6.2, kind: "wall" },
        { col: 12, row: 0.4, w: 1, h: 4.2, kind: "wall" },
        { col: 12, row: 6.8, w: 1, h: 3.8, kind: "wall" },
        { col: 16, row: 3.2, w: 1, h: 5.2, kind: "wall" },
        // Tactical cover obstacles
        { col: 6.0, row: 4.8, w: 1.0, h: 1.2, kind: "obstacle" },
        { col: 13.8, row: 5.0, w: 1.0, h: 1.2, kind: "obstacle" },
      ],
      shadowZones: [
        { col: 1.6, row: 2.2, w: 1.6, h: 2.0 },
        { col: 5.6, row: 7.2, w: 1.7, h: 1.8 },
        { col: 9.6, row: 1.4, w: 1.6, h: 1.8 },
        { col: 13.6, row: 8.2, w: 1.7, h: 1.8 },
      ],
      guards: [
        {
          id: "g2-1",
          waypoints: [
            { col: 6.2, row: 1.6 },
            { col: 6.2, row: 9.2 },
          ],
          speed: 82,
          visionRange: 185,
          visionAngleDeg: 54,
        },
        {
          id: "g2-2",
          waypoints: [
            { col: 10.4, row: 9.2 },
            { col: 10.4, row: 1.8 },
          ],
          speed: 86,
          visionRange: 190,
          visionAngleDeg: 56,
        },
        {
          id: "g2-3",
          waypoints: [
            { col: 14.4, row: 1.8 },
            { col: 14.4, row: 9.0 },
          ],
          speed: 88,
          visionRange: 190,
          visionAngleDeg: 54,
        },
      ],
      objectives: [{ type: "keycard", col: 10.4, row: 5.5, label: "Vault Keycard" }],
    },
    {
      id: 3,
      code: "SECTOR 03",
      name: "Warehouse Relay",
      difficulty: "Moderate",
      parTimeSec: 55,
      guardSpeedMultiplier: 1.24,
      visionMultiplier: 1.16,
      description: "Dense warehouse crates, narrow shadow strips, and looping cross-patrol sentries.",
      spawn: { col: 1.4, row: 5.5 },
      extraction: { col: 18, row: 4.9, w: 1.2, h: 1.6 },
      walls: [
        // Outer perimeter framing
        { col: 0, row: 0, w: 20, h: 0.4, kind: "wall" },
        { col: 0, row: 10.6, w: 20, h: 0.4, kind: "wall" },
        // Warehouse crates & relay dividers
        { col: 4, row: 1.8, w: 2, h: 1.2, kind: "obstacle" },
        { col: 4, row: 8.0, w: 2, h: 1.2, kind: "obstacle" },
        { col: 8, row: 3.8, w: 1, h: 3.4, kind: "wall" },
        { col: 11, row: 3.8, w: 1, h: 3.4, kind: "wall" },
        { col: 14, row: 1.8, w: 2, h: 1.2, kind: "obstacle" },
        { col: 14, row: 8.0, w: 2, h: 1.2, kind: "obstacle" },
        { col: 6.2, row: 5.0, w: 1.0, h: 1.0, kind: "obstacle" },
        { col: 12.8, row: 5.0, w: 1.0, h: 1.0, kind: "obstacle" },
      ],
      shadowZones: [
        { col: 2.2, row: 1.2, w: 1.3, h: 2.2 },
        { col: 6.1, row: 3.2, w: 1.4, h: 1.5 },
        { col: 9.3, row: 1.4, w: 1.4, h: 1.8 },
        { col: 12.6, row: 7.4, w: 1.3, h: 1.8 },
        { col: 16.2, row: 4.5, w: 1.2, h: 2.0 },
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
          speed: 92,
          visionRange: 195,
          visionAngleDeg: 58,
        },
        {
          id: "g3-2",
          waypoints: [
            { col: 10.0, row: 1.6 },
            { col: 10.0, row: 9.2 },
          ],
          speed: 96,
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
          speed: 94,
          visionRange: 195,
          visionAngleDeg: 58,
        },
      ],
      objectives: [
        { type: "intel", col: 10.0, row: 5.5, label: "Cipher Core" },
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
      description: "Complex vault chokepoints, four sentries, and scarce shadow pockets.",
      spawn: { col: 1.4, row: 1.8 },
      extraction: { col: 18, row: 8.4, w: 1.2, h: 1.5 },
      walls: [
        // Outer perimeter framing
        { col: 0, row: 0, w: 20, h: 0.4, kind: "wall" },
        { col: 0, row: 10.6, w: 20, h: 0.4, kind: "wall" },
        // Vault chambers & chokepoints
        { col: 3, row: 3.0, w: 4, h: 1, kind: "wall" },
        { col: 3, row: 7.0, w: 4, h: 1, kind: "wall" },
        { col: 9, row: 0.4, w: 1, h: 4.2, kind: "wall" },
        { col: 9, row: 6.8, w: 1, h: 3.8, kind: "wall" },
        { col: 12, row: 3.0, w: 4, h: 1, kind: "wall" },
        { col: 12, row: 7.0, w: 4, h: 1, kind: "wall" },
        // Vault security obstacles
        { col: 5.5, row: 5.0, w: 1.0, h: 1.1, kind: "obstacle" },
        { col: 13.8, row: 5.0, w: 1.0, h: 1.1, kind: "obstacle" },
      ],
      shadowZones: [
        { col: 1.2, row: 4.6, w: 1.5, h: 1.8 },
        { col: 7.2, row: 4.6, w: 1.4, h: 1.7 },
        { col: 16.4, row: 4.6, w: 1.5, h: 1.7 },
      ],
      guards: [
        {
          id: "g4-1",
          waypoints: [
            { col: 2.4, row: 5.5 },
            { col: 8.0, row: 5.5 },
          ],
          speed: 98,
          visionRange: 210,
          visionAngleDeg: 60,
        },
        {
          id: "g4-2",
          waypoints: [
            { col: 11.0, row: 1.8 },
            { col: 11.0, row: 9.2 },
          ],
          speed: 102,
          visionRange: 215,
          visionAngleDeg: 60,
        },
        {
          id: "g4-3",
          waypoints: [
            { col: 17.2, row: 2.0 },
            { col: 17.2, row: 7.8 },
          ],
          speed: 104,
          visionRange: 210,
          visionAngleDeg: 62,
        },
        {
          id: "g4-4",
          waypoints: [
            { col: 12.6, row: 5.5 },
            { col: 16.6, row: 5.5 },
          ],
          speed: 98,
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
      description: "Maximum security core with interlocking patrols and minimal shadow points to the final exit.",
      spawn: { col: 1.4, row: 5.5 },
      extraction: { col: 18.2, row: 4.9, w: 1.1, h: 1.6 },
      walls: [
        // Outer perimeter framing
        { col: 0, row: 0, w: 20, h: 0.4, kind: "wall" },
        { col: 0, row: 10.6, w: 20, h: 0.4, kind: "wall" },
        // Interlocking black site bulkheads
        { col: 4, row: 0.4, w: 1, h: 3.2, kind: "wall" },
        { col: 4, row: 7.4, w: 1, h: 3.2, kind: "wall" },
        { col: 7, row: 3.8, w: 1, h: 3.4, kind: "wall" },
        { col: 10, row: 1.8, w: 1, h: 2.0, kind: "obstacle" },
        { col: 10, row: 7.2, w: 1, h: 2.0, kind: "obstacle" },
        { col: 13, row: 3.8, w: 1, h: 3.4, kind: "wall" },
        { col: 16, row: 0.4, w: 1, h: 3.2, kind: "wall" },
        { col: 16, row: 7.4, w: 1, h: 3.2, kind: "wall" },
      ],
      shadowZones: [
        { col: 2.0, row: 4.7, w: 1.3, h: 1.6 },
        { col: 8.4, row: 4.7, w: 1.2, h: 1.5 },
        { col: 11.4, row: 4.7, w: 1.2, h: 1.5 },
        { col: 14.3, row: 1.4, w: 1.2, h: 1.5 },
      ],
      guards: [
        {
          id: "g5-1",
          waypoints: [
            { col: 5.8, row: 1.8 },
            { col: 5.8, row: 9.2 },
          ],
          speed: 108,
          visionRange: 220,
          visionAngleDeg: 62,
        },
        {
          id: "g5-2",
          waypoints: [
            { col: 8.8, row: 1.8 },
            { col: 12.2, row: 1.8 },
            { col: 12.2, row: 9.2 },
            { col: 8.8, row: 9.2 },
          ],
          speed: 112,
          visionRange: 225,
          visionAngleDeg: 64,
        },
        {
          id: "g5-3",
          waypoints: [
            { col: 15.0, row: 9.2 },
            { col: 15.0, row: 1.8 },
          ],
          speed: 114,
          visionRange: 225,
          visionAngleDeg: 64,
        },
        {
          id: "g5-4",
          waypoints: [
            { col: 17.4, row: 1.8 },
            { col: 17.4, row: 9.2 },
          ],
          speed: 116,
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
