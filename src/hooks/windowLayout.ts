import type { WindowPosition, WindowSize } from "../components/FloatingWindow";

const MARGIN = 8;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(value, max));
}

/** Verkleinert und verschiebt ein Fenster so, dass es ganz sichtbar ist. */
export function fitWindow(
  position: WindowPosition,
  size: WindowSize,
  desktop: WindowSize,
): { position: WindowPosition; size: WindowSize } {
  const width = Math.min(size.width, Math.max(0, desktop.width - 2 * MARGIN));
  const height = Math.min(size.height, Math.max(0, desktop.height - 2 * MARGIN));
  return {
    size: { width, height },
    position: {
      x: clamp(position.x, 0, Math.max(0, desktop.width - width - MARGIN)),
      y: clamp(position.y, 0, Math.max(0, desktop.height - height - MARGIN)),
    },
  };
}

/** Beim Ziehen darf ein Fenster überstehen, die Titelleiste bleibt greifbar. */
export function clampPosition(
  position: WindowPosition,
  desktop: WindowSize,
): WindowPosition {
  return {
    x: clamp(position.x, 0, Math.max(0, desktop.width - 120)),
    y: clamp(position.y, 0, Math.max(0, desktop.height - 40)),
  };
}
