// STARFALL SURVEY — main: boot, fixed-step loop, phase transitions,
// click handling and the screenshot-mode hook. Wires the modules together.
import { VIEW_W, VIEW_H } from './config.js';
import { createGame, stepGame, tryScan, addLog, nearestPlanet } from './world.js';
import { drawGame } from './render.js';
import { createInput, bindInput, screenToWorld } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = VIEW_W * dpr;
  canvas.height = VIEW_H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 1) || 1;
const game = createGame(seed);
const input = createInput();

addLog(game, 'STARFALL SURVEY — six worlds await. Good hunting, Captain.');

function startGame() {
  if (game.phase === 'title') {
    game.phase = 'playing';
    addLog(game, 'Launch! Survey all 6 planets and haul 120 units home.');
  }
}

function restartGame() {
  const fresh = createGame(seed);
  game.world = fresh.world;
  game.ship = fresh.ship;
  game.phase = 'playing';
  game.log = fresh.log;
  game.elapsed = 0;
  game.message = '';
  addLog(game, 'STARFALL SURVEY — six worlds await. Good hunting, Captain.');
  addLog(game, 'Launch! Survey all 6 planets and haul 120 units home.');
}

function onKey(code) {
  if (code === 'Enter' && game.phase === 'title') startGame();
  if ((code === 'KeyP' || code === 'Escape') && (game.phase === 'playing' || game.phase === 'paused')) {
    game.phase = game.phase === 'playing' ? 'paused' : 'playing';
  }
  if (code === 'KeyR' && (game.phase === 'won' || game.phase === 'lost' || game.phase === 'paused')) restartGame();
  if (code === 'KeyE' && game.phase === 'playing') tryScan(game);
}

function onClick(sx, sy) {
  if (game.phase === 'title') { startGame(); return; }
  if (game.phase !== 'playing') return;
  const world = screenToWorld(sx, sy, game.ship);
  const { planet, dist } = nearestPlanet(game.world, world.x, world.y);
  if (planet && dist < 200) {
    // clicked near a planet: fly to it, or scan if already in range
    tryScan(game);
    return;
  }
  game.ship.waypoint = world;
  game.ship.autopilot = true;
}

bindInput(input, canvas, onKey, onClick);

// --- deterministic screenshot mode --------------------------------------
const shot = params.get('shot');
if (shot) {
  if (stageShot(game, shot)) {
    drawGame(ctx, game);
    window.__shotReady = true;
  }
}

// --- live loop -----------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) {
    if (game.messageT > 0) game.messageT -= dt;
    stepGame(game, dt, input.keys);
    drawGame(ctx, game);
  }
  requestAnimationFrame(frame);
}
if (!shot) requestAnimationFrame(frame);

// Test / debug hook: the live state, plus a fixed-step driver for playtests.
window.__starfall = {
  game,
  advance(seconds) {
    const steps = Math.round(seconds * 60);
    for (let i = 0; i < steps; i++) stepGame(game, 1 / 60, input.keys);
    drawGame(ctx, game);
  },
  state() {
    const s = game.ship;
    return {
      phase: game.phase, fuel: +s.fuel.toFixed(1), hull: +s.hull.toFixed(1),
      ore: s.ore, ice: s.ice, gas: s.gas, relics: s.relics,
      surveyed: s.surveyed, x: Math.round(s.x), y: Math.round(s.y),
      log: [...game.log],
    };
  },
};
