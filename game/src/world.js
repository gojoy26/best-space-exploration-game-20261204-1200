// STARFALL SURVEY — world: seeded RNG, system layout, ship physics,
// scanning, docking, hazards and the win/lose rules. No drawing here.
import {
  WORLD_W, WORLD_H, PLANETS, HOME, ASTEROID_BELT, GOAL_SURVEYS, GOAL_RESOURCE,
  START_FUEL, START_HULL, START_CREDITS, THRUST, DRAG, MAX_SPEED, FUEL_BURN,
  FUEL_IDLE, SCAN_RANGE, SCAN_TIME, DOCK_RANGE, REFUEL_RATE, REPAIR_RATE,
} from './config.js';

/** mulberry32 — small deterministic PRNG so seed=1 always builds the same sky. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Build the star system: stars, planets (from config), asteroids, dust. */
export function createWorld(seed) {
  const rng = makeRng(seed);
  const stars = [];
  for (let i = 0; i < 520; i++) {
    stars.push({ x: rng() * WORLD_W, y: rng() * WORLD_H, r: 0.6 + rng() * 1.7, tw: rng() * Math.PI * 2 });
  }
  const planets = PLANETS.map((p) => ({
    ...p, surveyed: false, scanProgress: 0, angle: rng() * Math.PI * 2,
  }));
  const asteroids = [];
  for (let i = 0; i < ASTEROID_BELT.count; i++) {
    asteroids.push({
      x: ASTEROID_BELT.x0 + rng() * (ASTEROID_BELT.x1 - ASTEROID_BELT.x0),
      y: ASTEROID_BELT.y0 + rng() * (ASTEROID_BELT.y1 - ASTEROID_BELT.y0),
      r: 10 + rng() * 22, spin: (rng() - 0.5) * 0.6, rot: rng() * Math.PI * 2,
    });
  }
  return { seed, rng, stars, planets, asteroids, time: 0 };
}

export function createShip() {
  return {
    x: HOME.x + 130, y: HOME.y + 60, vx: 0, vy: 0, angle: -0.4,
    fuel: START_FUEL, hull: START_HULL, credits: START_CREDITS,
    ore: 0, ice: 0, gas: 0, relics: 0,
    surveyed: 0, docked: false, scanning: null, scanT: 0,
    waypoint: null, autopilot: false,
  };
}

export function createGame(seed = 1) {
  return {
    world: createWorld(seed),
    ship: createShip(),
    phase: 'title', // title | playing | paused | won | lost
    log: [],
    elapsed: 0,
    message: '',
    messageT: 0,
  };
}

export function totalResource(ship) {
  return ship.ore + ship.ice + ship.gas;
}

export function addLog(game, text) {
  game.log.unshift(text);
  if (game.log.length > 7) game.log.pop();
}

export function nearestPlanet(world, x, y) {
  let best = null; let bestD = Infinity;
  for (const p of world.planets) {
    const d = Math.hypot(p.x - x, p.y - y) - p.r;
    if (d < bestD) { bestD = d; best = p; }
  }
  return { planet: best, dist: bestD };
}

/** One fixed simulation step. `keys` is a Set of active key codes. */
export function stepGame(game, dt, keys) {
  const { world, ship } = game;
  if (game.phase !== 'playing') return;
  world.time += dt;
  game.elapsed += dt;

  // --- thrust from keys -------------------------------------------------
  let ax = 0; let ay = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) ay -= 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) ay += 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) ax -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) ax += 1;
  const manual = ax !== 0 || ay !== 0;

  // --- autopilot: steer toward the clicked waypoint --------------------
  if (ship.autopilot && ship.waypoint && !manual) {
    const dx = ship.waypoint.x - ship.x;
    const dy = ship.waypoint.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (d < 24) { ship.autopilot = false; ship.waypoint = null; }
    else { ax = dx / d; ay = dy / d; }
  }

  const thrusting = (ax !== 0 || ay !== 0) && ship.fuel > 0;
  if (thrusting) {
    const len = Math.hypot(ax, ay) || 1;
    ship.vx += (ax / len) * THRUST * dt;
    ship.vy += (ay / len) * THRUST * dt;
    ship.angle = Math.atan2(ay, ax);
    ship.fuel = Math.max(0, ship.fuel - FUEL_BURN * dt);
  } else {
    ship.fuel = Math.max(0, ship.fuel - FUEL_IDLE * dt);
  }

  // drag + speed cap + world bounds (soft bounce)
  ship.vx *= Math.max(0, 1 - DRAG * dt);
  ship.vy *= Math.max(0, 1 - DRAG * dt);
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > MAX_SPEED) { ship.vx *= MAX_SPEED / speed; ship.vy *= MAX_SPEED / speed; }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  if (ship.x < 20) { ship.x = 20; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD_W - 20) { ship.x = WORLD_W - 20; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 20) { ship.y = 20; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD_H - 20) { ship.y = WORLD_H - 20; ship.vy = -Math.abs(ship.vy) * 0.5; }

  // --- asteroids: spin, and a hard hit costs hull ----------------------
  for (const a of world.asteroids) {
    a.rot += a.spin * dt;
    const d = Math.hypot(a.x - ship.x, a.y - ship.y);
    if (d < a.r + 14) {
      ship.hull = Math.max(0, ship.hull - 18 * dt * 10 * 0.1);
      ship.vx += (ship.x - a.x) / (d || 1) * 120 * dt;
      ship.vy += (ship.y - a.y) / (d || 1) * 120 * dt;
      if (!game._hitCd || game._hitCd <= 0) {
        addLog(game, 'HULL STRIKE — asteroid impact! Hull damaged.');
        game._hitCd = 2;
      }
    }
  }
  if (game._hitCd > 0) game._hitCd -= dt;

  // --- docking at Haven Station: refuel + repair -----------------------
  const homeD = Math.hypot(HOME.x - ship.x, HOME.y - ship.y);
  ship.docked = homeD < DOCK_RANGE;
  if (ship.docked) {
    const wasLow = ship.fuel < 99;
    ship.fuel = Math.min(100, ship.fuel + REFUEL_RATE * dt);
    ship.hull = Math.min(100, ship.hull + REPAIR_RATE * dt);
    if (wasLow && ship.fuel >= 99.9) addLog(game, 'Docked at HAVEN STATION — tanks full, hull patched.');
  }

  // --- scanning: hold E (or click) inside range to fill the scan -------
  const { planet, dist } = nearestPlanet(world, ship.x, ship.y);
  const inRange = planet && dist < SCAN_RANGE;
  if (ship.scanning && (!inRange || ship.scanning !== planet)) {
    ship.scanning = null; ship.scanT = 0; // drifted out of range: scan resets
  }
  if (ship.scanning === planet && inRange && !planet.surveyed) {
    ship.scanT += dt;
    if (ship.scanT >= SCAN_TIME) completeScan(game, planet);
  }

  // --- lose conditions --------------------------------------------------
  if (ship.hull <= 0) { endGame(game, 'lost', 'Hull destroyed in the belt. The survey ends here.'); return; }
  if (ship.fuel <= 0 && speed < 4 && !ship.docked) {
    endGame(game, 'lost', 'Out of fuel, adrift between the stars. The survey ends here.');
  }
}

function completeScan(game, planet) {
  const ship = game.ship;
  planet.surveyed = true;
  planet.scanProgress = 1;
  ship.surveyed += 1;
  ship.ore += planet.ore; ship.ice += planet.ice; ship.gas += planet.gas;
  ship.relics += planet.relic;
  const earned = 15 + planet.ore + planet.ice + planet.gas + planet.relic * 25;
  ship.credits += earned;
  ship.scanning = null; ship.scanT = 0;
  addLog(game, `SURVEYED ${planet.name} — +${planet.ore} ore, +${planet.ice} ice, +${planet.gas} gas${planet.relic ? `, +${planet.relic} RELIC` : ''} (+${earned} cr)`);
  if (planet.relic) addLog(game, `RELIC recovered on ${planet.name} — the First Survey left a marker.`);
  game.message = `${planet.name} SURVEYED`;
  game.messageT = 2.5;
  if (ship.surveyed >= GOAL_SURVEYS && totalResource(ship) >= GOAL_RESOURCE) {
    endGame(game, 'won', 'All six worlds surveyed. The Starfall chart is complete.');
  }
}

export function tryScan(game) {
  const { planet, dist } = nearestPlanet(game.world, game.ship.x, game.ship.y);
  if (!planet) return;
  if (planet.surveyed) { game.message = `${planet.name} already surveyed`; game.messageT = 1.5; return; }
  if (dist < SCAN_RANGE) {
    game.ship.scanning = planet; game.ship.scanT = 0;
    addLog(game, `Scanning ${planet.name}… hold position.`);
  } else {
    game.ship.waypoint = { x: planet.x, y: planet.y - planet.r - 40 };
    game.ship.autopilot = true;
    game.message = `Autopilot set — ${planet.name}`;
    game.messageT = 1.5;
  }
}

function endGame(game, phase, text) {
  game.phase = phase;
  addLog(game, text);
  game.message = '';
}
