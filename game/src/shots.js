// STARFALL SURVEY — shots: deterministic staged scenes for screenshots.
// ?shot=start|play|scan|end&seed=1 poses the game, then sets
// window.__shotReady so the screenshot driver knows the frame is done.
import { addLog } from './world.js';

function placeShipNear(game, planet, dx, dy) {
  game.ship.x = planet.x + dx;
  game.ship.y = planet.y + dy;
  game.ship.vx = 0; game.ship.vy = 0;
  game.ship.angle = Math.atan2(-dy, -dx);
}

/** Pose the game for one named shot. Returns true when the shot is known. */
export function stageShot(game, name) {
  const world = game.world;
  const verdant = world.planets.find((p) => p.id === 'verdant');
  const cinder = world.planets.find((p) => p.id === 'cinder');
  const thalassa = world.planets.find((p) => p.id === 'thalassa');
  const pale = world.planets.find((p) => p.id === 'pale');
  if (name === 'start') {
    game.phase = 'title';
    placeShipNear(game, thalassa, 260, 120);
    return true;
  }
  if (name === 'play') {
    game.phase = 'playing';
    placeShipNear(game, cinder, 210, 150);
    game.ship.fuel = 78; game.ship.hull = 92;
    game.ship.ore = 18; game.ship.ice = 12; game.ship.gas = 6; game.ship.credits = 96;
    game.ship.waypoint = { x: verdant.x, y: verdant.y - 140 };
    game.ship.autopilot = true;
    thalassa.surveyed = true; game.ship.surveyed = 1;
    addLog(game, 'SURVEYED THALASSA — +6 ore, +22 ice, +4 gas (+47 cr)');
    addLog(game, 'Autopilot set — VERDANT. Next: scan the garden world.');
    return true;
  }
  if (name === 'scan') {
    game.phase = 'playing';
    placeShipNear(game, verdant, -150, -130);
    game.ship.fuel = 61; game.ship.hull = 88;
    game.ship.ore = 24; game.ship.ice = 34; game.ship.gas = 14; game.ship.credits = 142;
    game.ship.scanning = verdant; game.ship.scanT = 1.9;
    thalassa.surveyed = true; cinder.surveyed = true; pale.surveyed = true;
    game.ship.surveyed = 3;
    addLog(game, 'Scanning VERDANT… hold position. 63%');
    addLog(game, 'SURVEYED PALE — +4 ore, +26 ice, +2 gas (+47 cr)');
    addLog(game, 'SURVEYED CINDER — +26 ore, +0 ice, +8 gas (+49 cr)');
    addLog(game, 'SURVEYED THALASSA — +6 ore, +22 ice, +4 gas (+47 cr)');
    return true;
  }
  if (name === 'end') {
    game.phase = 'won';
    placeShipNear(game, world.planets.find((p) => p.id === 'ruin'), 200, 120);
    for (const p of world.planets) p.surveyed = true;
    game.ship.surveyed = 6;
    game.ship.ore = 60; game.ship.ice = 66; game.ship.gas = 52; game.ship.relics = 3;
    game.ship.credits = 412; game.ship.fuel = 22; game.ship.hull = 74;
    game.elapsed = 742;
    addLog(game, 'SURVEYED RUIN — +12 ore, +6 ice, +4 gas, +2 RELIC (+97 cr)');
    addLog(game, 'RELIC recovered on RUIN — the First Survey left a marker.');
    addLog(game, 'All six worlds surveyed. The Starfall chart is complete.');
    return true;
  }
  return false;
}
