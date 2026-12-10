export interface Direction { x: number; y: number }

/** Keep diagonal movement at the same speed while preserving analog input. */
export function clampDirection(x: number, y: number): Direction {
  const length = Math.hypot(x, y);
  return length > 1 ? { x: x / length, y: y / length } : { x, y };
}

/** Convert a pointer's displacement to an analog direction inside a round pad. */
export function joystickDirection(dx: number, dy: number, radius: number): Direction {
  if (radius <= 0 || Math.hypot(dx, dy) < radius * 0.12) return { x: 0, y: 0 };
  return clampDirection(dx / radius, dy / radius);
}
