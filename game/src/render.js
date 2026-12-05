// STARFALL SURVEY — render: everything drawn on the canvas.
// Camera, starfield, planets, station, asteroids, ship, HUD, minimap,
// discovery log, title / pause / win / lose screens. No game logic here.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, HOME, ASTEROID_BELT, COLORS, GOAL_SURVEYS, GOAL_RESOURCE } from './config.js';
import { totalResource } from './world.js';

function cameraFor(game) {
  const ship = game.ship;
  const cx = Math.max(VIEW_W / 2, Math.min(WORLD_W - VIEW_W / 2, ship.x));
  const cy = Math.max(VIEW_H / 2, Math.min(WORLD_H - VIEW_H / 2, ship.y));
  return { x: cx - VIEW_W / 2, y: cy - VIEW_H / 2 };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBar(ctx, x, y, w, h, frac, color, label, value) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`${label} ${value}`, x + 4, y + h - 4);
}

function drawPlanet(ctx, p, time) {
  const grad = ctx.createRadialGradient(p.x - p.r * 0.35, p.y - p.r * 0.35, p.r * 0.1, p.x, p.y, p.r);
  grad.addColorStop(0, lighten(p.color));
  grad.addColorStop(1, p.color);
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  // surface bands for character
  ctx.save();
  ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.clip();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 5;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + i * p.r * 0.38, p.r * 1.05, p.r * 0.16, 0.12, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (p.kind === 'gas') {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r * 1.35, p.r * 0.2, -0.25, 0, Math.PI * 2); ctx.stroke();
  }
  if (p.kind === 'ruin') {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillRect(p.x - 18, p.y - 6, 36, 4);
    ctx.fillRect(p.x - 8, p.y - 16, 5, 20);
  }
  ctx.restore();
  // atmosphere ring
  ctx.strokeStyle = p.color; ctx.globalAlpha = 0.45; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 4, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = 1;
  // name tag
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 13px monospace'; ctx.textAlign = 'center';
  ctx.fillText(p.name, p.x, p.y - p.r - 12);
  ctx.font = '11px monospace'; ctx.fillStyle = COLORS.dim;
  ctx.fillText(p.surveyed ? '✓ SURVEYED' : 'unsurveyed — fly close & scan', p.x, p.y - p.r - 26);
  if (p.surveyed) {
    ctx.strokeStyle = COLORS.good; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 9, 0, Math.PI * 2); ctx.stroke();
  } else {
    // pulsing beacon so the player can spot the next target
    const pulse = 0.5 + 0.5 * Math.sin(time * 2 + p.angle);
    ctx.strokeStyle = `rgba(255, 209, 102, ${0.25 + 0.45 * pulse})`;
    ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 14 + pulse * 6, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
}

function lighten(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 255) + 90);
  const g = Math.min(255, ((n >> 8) & 255) + 90);
  const b = Math.min(255, (n & 255) + 90);
  return `rgb(${r},${g},${b})`;
}

function drawStation(ctx, time) {
  ctx.save();
  ctx.translate(HOME.x, HOME.y);
  ctx.rotate(Math.sin(time * 0.4) * 0.05);
  ctx.fillStyle = '#c8d6e5';
  ctx.fillRect(-34, -10, 68, 20);
  ctx.fillStyle = '#5b7fa6';
  ctx.fillRect(-52, -4, 18, 8);
  ctx.fillRect(34, -4, 18, 8);
  ctx.fillStyle = COLORS.accent;
  ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.fillStyle = COLORS.text; ctx.font = 'bold 13px monospace'; ctx.textAlign = 'center';
  ctx.fillText(HOME.name, HOME.x, HOME.y - 62);
  ctx.font = '11px monospace'; ctx.fillStyle = COLORS.dim;
  ctx.fillText('dock here — refuel & repair', HOME.x, HOME.y - 48);
}

function drawShip(ctx, ship, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  const thrusting = Math.hypot(ship.vx, ship.vy) > 30;
  if (thrusting) {
    // Deterministic flicker from game time (no Math.random): the same
    // seed and the same moment always render the same flame.
    const flick = 14 + 8 * Math.abs(Math.sin(time * 23));
    ctx.fillStyle = '#ff9f43';
    ctx.beginPath();
    ctx.moveTo(-14, -5); ctx.lineTo(-14 - flick, 0); ctx.lineTo(-14, 5); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#e8eef7';
  ctx.beginPath();
  ctx.moveTo(18, 0); ctx.lineTo(-12, -10); ctx.lineTo(-7, 0); ctx.lineTo(-12, 10); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3d6fb4';
  ctx.fillRect(-6, -3, 10, 6);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(4, 0, 3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // waypoint marker
  if (ship.waypoint) {
    ctx.strokeStyle = COLORS.accent; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(ship.waypoint.x, ship.waypoint.y, 10 + 3 * Math.sin(time * 4), 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ship.waypoint.x - 14, ship.waypoint.y); ctx.lineTo(ship.waypoint.x + 14, ship.waypoint.y);
    ctx.moveTo(ship.waypoint.x, ship.waypoint.y - 14); ctx.lineTo(ship.waypoint.x, ship.waypoint.y + 14);
    ctx.stroke();
  }
}

function drawScanBeam(ctx, game) {
  const ship = game.ship;
  const p = ship.scanning;
  if (!p) return;
  ctx.strokeStyle = 'rgba(110, 231, 160, 0.8)';
  ctx.lineWidth = 2; ctx.setLineDash([8, 6]);
  ctx.beginPath(); ctx.moveTo(ship.x, ship.y); ctx.lineTo(p.x, p.y); ctx.stroke();
  ctx.setLineDash([]);
  const frac = ship.scanT / 3.0;
  ctx.fillStyle = COLORS.text; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center';
  ctx.fillText(`SCANNING ${Math.round(frac * 100)}%`, p.x, p.y - p.r - 62);
  ctx.fillStyle = COLORS.panel; ctx.fillRect(p.x - 60, p.y - p.r - 58, 120, 16);
  ctx.fillStyle = COLORS.good; ctx.fillRect(p.x - 58, p.y - p.r - 56, 116 * frac, 12);
}

function drawMinimap(ctx, game) {
  const mw = 210, mh = 150, mx = VIEW_W - mw - 14, my = 14;
  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, mx, my, mw, mh, 8); ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge; ctx.stroke();
  const sx = mw / WORLD_W, sy = mh / WORLD_H;
  ctx.fillStyle = COLORS.accent;
  ctx.fillRect(mx + HOME.x * sx - 3, my + HOME.y * sy - 3, 6, 6);
  for (const p of game.world.planets) {
    ctx.fillStyle = p.surveyed ? COLORS.good : p.color;
    ctx.beginPath(); ctx.arc(mx + p.x * sx, my + p.y * sy, p.surveyed ? 4 : 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(mx + game.ship.x * sx, my + game.ship.y * sy, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.strokeRect(mx + (mx === 0 ? 0 : 0), my, 0, 0);
  ctx.fillStyle = COLORS.dim; ctx.font = '11px monospace'; ctx.textAlign = 'left';
  ctx.fillText('STAR CHART', mx + 6, my + mh - 8);
}

function drawHud(ctx, game) {
  const ship = game.ship;
  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, 12, 12, 300, 132, 8); ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge; ctx.stroke();
  ctx.fillStyle = COLORS.text; ctx.font = 'bold 15px monospace'; ctx.textAlign = 'left';
  ctx.fillText('STARFALL SURVEY', 24, 34);
  drawBar(ctx, 24, 44, 276, 16, ship.fuel / 100, COLORS.fuel, 'FUEL', `${Math.round(ship.fuel)}%`);
  drawBar(ctx, 24, 64, 276, 16, ship.hull / 100, ship.hull < 30 ? COLORS.bad : COLORS.hull, 'HULL', `${Math.round(ship.hull)}%`);
  ctx.font = '13px monospace'; ctx.fillStyle = COLORS.text;
  ctx.fillText(`⛏ ORE ${ship.ore}   ❄ ICE ${ship.ice}   ◉ GAS ${ship.gas}   ✦ RELIC ${ship.relics}`, 24, 100);
  ctx.fillText(`TOTAL ${totalResource(ship)} / ${GOAL_RESOURCE}   ◆ ${ship.credits} cr`, 24, 120);
  ctx.fillText(`SURVEYED ${ship.surveyed} / ${GOAL_SURVEYS} planets`, 24, 138);

  // discovery log — bottom left, always visible
  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, 12, VIEW_H - 178, 430, 166, 8); ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge; ctx.stroke();
  ctx.fillStyle = COLORS.accent; ctx.font = 'bold 12px monospace';
  ctx.fillText('— DISCOVERY LOG —', 24, VIEW_H - 156);
  ctx.font = '12px monospace';
  game.log.forEach((line, i) => {
    ctx.fillStyle = i === 0 ? COLORS.text : COLORS.dim;
    ctx.fillText(line.slice(0, 58), 24, VIEW_H - 136 + i * 18);
  });

  if (ship.docked) {
    ctx.fillStyle = COLORS.good; ctx.font = 'bold 13px monospace';
    ctx.fillText('⬢ DOCKED — refuelling & repairing', 24, 164);
  }
  if (game.message && game.messageT > 0) {
    ctx.fillStyle = COLORS.accent; ctx.font = 'bold 16px monospace'; ctx.textAlign = 'center';
    ctx.fillText(game.message, VIEW_W / 2, 60);
    ctx.textAlign = 'left';
  }
  drawMinimap(ctx, game);
  ctx.fillStyle = COLORS.dim; ctx.font = '11px monospace'; ctx.textAlign = 'right';
  ctx.fillText('WASD thrust · click waypoint · E scan · P pause', VIEW_W - 14, VIEW_H - 14);
  ctx.textAlign = 'left';
}

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(4, 8, 20, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = COLORS.accent; ctx.font = 'bold 54px monospace'; ctx.textAlign = 'center';
  ctx.fillText('STARFALL SURVEY', VIEW_W / 2, 190);
  ctx.fillStyle = COLORS.text; ctx.font = '20px monospace';
  ctx.fillText('Chart six unmapped worlds. Bring home 120 units of resource.', VIEW_W / 2, 232);
  ctx.font = '15px monospace'; ctx.fillStyle = COLORS.dim;
  ctx.fillText('Fly with WASD or arrows. Click anywhere to set an autopilot waypoint.', VIEW_W / 2, 266);
  ctx.fillText('Fly close to a planet and press E to scan it. Dock at HAVEN STATION', VIEW_W / 2, 290);
  ctx.fillText('to refuel and repair. Mind the asteroid belt — and your fuel gauge.', VIEW_W / 2, 314);
  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, VIEW_W / 2 - 260, 350, 520, 150, 10); ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge; ctx.stroke();
  ctx.fillStyle = COLORS.text; ctx.font = 'bold 14px monospace'; ctx.textAlign = 'left';
  ctx.fillText('MISSION BRIEF', VIEW_W / 2 - 240, 380);
  ctx.font = '13px monospace'; ctx.fillStyle = COLORS.dim;
  const lines = [
    '• 6 planets: THALASSA · CINDER · PALE · VERDANT · GALE · RUIN',
    '• Scan each world in range — a scan takes 3 seconds.',
    '• Resources: ore, ice, gas — plus relics on VERDANT & RUIN.',
    '• Survey all 6 and haul 120 units to complete the chart.',
  ];
  lines.forEach((l, i) => ctx.fillText(l, VIEW_W / 2 - 240, 406 + i * 22));
  ctx.fillStyle = COLORS.good; ctx.font = 'bold 18px monospace'; ctx.textAlign = 'center';
  ctx.fillText('— press ENTER or click to launch —', VIEW_W / 2, 560);
  ctx.textAlign = 'left';
}

function drawEnd(ctx, game) {
  const won = game.phase === 'won';
  ctx.fillStyle = won ? 'rgba(6, 26, 14, 0.78)' : 'rgba(26, 6, 6, 0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = won ? COLORS.good : COLORS.bad;
  ctx.font = 'bold 48px monospace'; ctx.textAlign = 'center';
  ctx.fillText(won ? 'CHART COMPLETE!' : 'SURVEY LOST', VIEW_W / 2, 220);
  ctx.fillStyle = COLORS.text; ctx.font = '18px monospace';
  ctx.fillText(game.log[0] || '', VIEW_W / 2, 262);
  const ship = game.ship;
  ctx.font = '16px monospace';
  ctx.fillText(`Planets surveyed: ${ship.surveyed} / ${GOAL_SURVEYS}    Resources hauled: ${totalResource(ship)} / ${GOAL_RESOURCE}`, VIEW_W / 2, 310);
  ctx.fillText(`Ore ${ship.ore} · Ice ${ship.ice} · Gas ${ship.gas} · Relics ${ship.relics} · Credits ${ship.credits}`, VIEW_W / 2, 340);
  ctx.fillText(`Mission time: ${Math.floor(game.elapsed / 60)}:${String(Math.floor(game.elapsed % 60)).padStart(2, '0')}`, VIEW_W / 2, 370);
  ctx.fillStyle = COLORS.accent; ctx.font = 'bold 17px monospace';
  ctx.fillText('Press R to fly again', VIEW_W / 2, 430);
  ctx.textAlign = 'left';
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(4, 8, 20, 0.66)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = COLORS.text; ctx.font = 'bold 40px monospace'; ctx.textAlign = 'center';
  ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2 - 10);
  ctx.font = '16px monospace'; ctx.fillStyle = COLORS.dim;
  ctx.fillText('Press P or Esc to resume · R to restart', VIEW_W / 2, VIEW_H / 2 + 26);
  ctx.textAlign = 'left';
}

export function drawGame(ctx, game) {
  const time = game.world.time;
  ctx.fillStyle = COLORS.space;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const cam = cameraFor(game);
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  // starfield with a slow twinkle
  for (const s of game.world.stars) {
    ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(time * 0.7 + s.tw));
    ctx.fillStyle = '#cfe4ff';
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  ctx.globalAlpha = 1;
  // the sun, top-left of the system
  const sun = ctx.createRadialGradient(240, 240, 10, 240, 240, 130);
  sun.addColorStop(0, '#fff3c4'); sun.addColorStop(0.4, '#ffb454'); sun.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.fillStyle = sun;
  ctx.beginPath(); ctx.arc(240, 240, 130, 0, Math.PI * 2); ctx.fill();
  // asteroid belt band
  ctx.fillStyle = 'rgba(160, 150, 130, 0.10)';
  ctx.fillRect(ASTEROID_BELT.x0, ASTEROID_BELT.y0, ASTEROID_BELT.x1 - ASTEROID_BELT.x0, ASTEROID_BELT.y1 - ASTEROID_BELT.y0);
  ctx.fillStyle = COLORS.dim; ctx.font = '12px monospace'; ctx.textAlign = 'center';
  ctx.fillText('— ASTEROID BELT —', (ASTEROID_BELT.x0 + ASTEROID_BELT.x1) / 2, ASTEROID_BELT.y0 - 8);
  ctx.textAlign = 'left';
  for (const a of game.world.asteroids) {
    ctx.save();
    ctx.translate(a.x, a.y); ctx.rotate(a.rot);
    ctx.fillStyle = '#8d8578';
    ctx.beginPath();
    ctx.moveTo(-a.r, -a.r * 0.5); ctx.lineTo(-a.r * 0.4, -a.r); ctx.lineTo(a.r * 0.8, -a.r * 0.4);
    ctx.lineTo(a.r, a.r * 0.6); ctx.lineTo(-a.r * 0.3, a.r); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  drawStation(ctx, time);
  for (const p of game.world.planets) drawPlanet(ctx, p, time);
  drawScanBeam(ctx, game);
  drawShip(ctx, game.ship, time);
  ctx.restore();

  drawHud(ctx, game);
  if (game.phase === 'title') drawTitle(ctx, game);
  else if (game.phase === 'paused') drawPaused(ctx);
  else if (game.phase === 'won' || game.phase === 'lost') drawEnd(ctx, game);
}
