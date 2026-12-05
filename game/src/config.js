// STARFALL SURVEY — configuration: tuning numbers, planet roster, colours.
// One clear job: every number the rest of the game reads lives here.
export const VIEW_W = 1280;
export const VIEW_H = 720;

export const WORLD_W = 4200;
export const WORLD_H = 3000;

export const GOAL_SURVEYS = 6;      // planets that must be fully scanned
export const GOAL_RESOURCE = 120;    // total resource units to bring home
export const START_FUEL = 100;
export const START_HULL = 100;
export const START_CREDITS = 40;

export const THRUST = 260;          // px/s^2 while a thrust key is held
export const DRAG = 0.35;            // velocity damping per second
export const MAX_SPEED = 320;
export const FUEL_BURN = 2.4;        // fuel per second of thrust
export const FUEL_IDLE = 0.15;       // fuel per second just keeping systems on
export const SCAN_RANGE = 150;       // px from a planet centre to scan
export const SCAN_TIME = 3.0;        // seconds a full scan takes
export const DOCK_RANGE = 170;       // px from the home station to dock
export const REFUEL_RATE = 25;       // fuel per second while docked
export const REPAIR_RATE = 12;       // hull per second while docked

// Survey payout per planet: units of each resource the scan yields.
export const PLANETS = [
  { id: 'thalassa', name: 'THALASSA', kind: 'ocean',   x: 620,  y: 520,  r: 74, color: '#3fa7d6', ore: 6,  ice: 22, gas: 4,  relic: 0, blurb: 'World-ocean under a thin sky. Ice shelves glitter.' },
  { id: 'cinder',   name: 'CINDER',   kind: 'volcanic',x: 1500, y: 420,  r: 58, color: '#e0653a', ore: 26, ice: 0,  gas: 8,  relic: 0, blurb: 'Lava plains crack open. Rich veins of ferric ore.' },
  { id: 'pale',     name: 'PALE',     kind: 'ice',     x: 2350, y: 900,  r: 66, color: '#bfe3ea', ore: 4,  ice: 26, gas: 2,  relic: 0, blurb: 'A frozen mirror. Drill sites mark old water ice.' },
  { id: 'verdant',  name: 'VERDANT',  kind: 'garden',  x: 3100, y: 480,  r: 80, color: '#5fb85a', ore: 10, ice: 8,  gas: 6,  relic: 1, blurb: 'Green continents, breathable air. An old beacon hums.' },
  { id: 'gale',     name: 'GALE',     kind: 'gas',     x: 3650, y: 1500, r: 92, color: '#c9a35c', ore: 2,  ice: 4,  gas: 30, relic: 0, blurb: 'A banded giant. Scoop helium from the upper storms.' },
  { id: 'ruin',     name: 'RUIN',     kind: 'ruin',    x: 2900, y: 2150, r: 62, color: '#9b7fd4', ore: 12, ice: 6,  gas: 4,  relic: 2, blurb: 'Dead arcology in orbit. Relics of the First Survey.' },
];

export const HOME = { x: 300, y: 1500, r: 46, name: 'HAVEN STATION' };

export const ASTEROID_BELT = { x0: 1750, x1: 2250, y0: 1200, y1: 1900, count: 26 };

export const COLORS = {
  space: '#070b1a',
  panel: 'rgba(8, 18, 38, 0.88)',
  panelEdge: '#2b4a73',
  text: '#dceaf7',
  dim: '#8fb0cc',
  accent: '#ffd166',
  good: '#6ee7a0',
  bad: '#ff6b6b',
  fuel: '#ffb454',
  hull: '#6ee7a0',
  ore: '#e0653a',
  ice: '#7fd4e8',
  gas: '#c9a35c',
  relic: '#c084fc',
};

export const CONTROLS = [
  ['W A S D / Arrows', 'Thrust the survey ship'],
  ['Mouse click', 'Set a nav waypoint (autopilot)'],
  ['E or click planet', 'Scan when in range'],
  ['P / Esc', 'Pause'],
  ['R', 'Restart after win / loss'],
  ['Enter', 'Start from the title screen'],
];
