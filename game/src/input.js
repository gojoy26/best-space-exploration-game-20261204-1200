// STARFALL SURVEY — input: keyboard state, mouse clicks, and the
// screen-to-world mapping the click handler needs. No game logic here.
import { VIEW_W, VIEW_H } from './config.js';

/** Tracks which keys are currently held down. */
export function createInput() {
  return { keys: new Set(), click: null };
}

export function bindInput(input, canvas, onKey, onClick) {
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) {
      input.keys.add(e.code);
      onKey(e.code);
    }
  });
  window.addEventListener('keyup', (e) => input.keys.delete(e.code));
  window.addEventListener('blur', () => input.keys.clear());
  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const sx = (e.clientX - rect.left) * (VIEW_W / rect.width);
    const sy = (e.clientY - rect.top) * (VIEW_H / rect.height);
    onClick(sx, sy);
  });
}

/** Convert a screen point to world coordinates for the current camera. */
export function screenToWorld(sx, sy, ship) {
  const camX = Math.max(VIEW_W / 2, Math.min(4200 - VIEW_W / 2, ship.x)) - VIEW_W / 2;
  const camY = Math.max(VIEW_H / 2, Math.min(3000 - VIEW_H / 2, ship.y)) - VIEW_H / 2;
  return { x: sx + camX, y: sy + camY };
}
