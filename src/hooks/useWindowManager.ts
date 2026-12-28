import { useCallback, useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import type { WindowPosition, WindowSize } from "../components/FloatingWindow";
import { clampPosition, fitWindow } from "./windowLayout";

export interface WindowDefaults {
  width: number;
  height: number;
  position: WindowPosition;
}

export interface OpenWindow<K extends string> {
  key: K;
  position: WindowPosition;
  size: WindowSize;
  zIndex: number;
  minimized: boolean;
  maximized: boolean;
}

const TASKBAR_HEIGHT = 48;

/** Verwaltet offene Fenster: Position, Größe, Reihenfolge, Minimieren. */
export function useWindowManager<K extends string>(
  defaults: Record<K, WindowDefaults>,
  desktopRef: RefObject<HTMLElement | null>,
) {
  const [windows, setWindows] = useState<OpenWindow<K>[]>([]);
  const nextZIndexRef = useRef(10);

  const getDesktopSize = useCallback((): WindowSize => {
    // Vor dem ersten Rendern gibt es noch kein Desktop-Element.
    return {
      width: desktopRef.current?.clientWidth ?? window.innerWidth,
      height:
        desktopRef.current?.clientHeight ?? window.innerHeight - TASKBAR_HEIGHT,
    };
  }, [desktopRef]);

  const patch = useCallback((key: K, change: Partial<OpenWindow<K>>) => {
    setWindows((prev) =>
      prev.map((win) => (win.key === key ? { ...win, ...change } : win)),
    );
  }, []);

  const create = useCallback(
    (key: K): OpenWindow<K> => {
      const { width, height, position } = defaults[key];
      return {
        key,
        ...fitWindow(position, { width, height }, getDesktopSize()),
        zIndex: nextZIndexRef.current++,
        minimized: false,
        maximized: false,
      };
    },
    [defaults, getDesktopSize],
  );

  const open = useCallback(
    (key: K) => {
      const fresh = create(key);
      setWindows((prev) =>
        prev.some((win) => win.key === key)
          ? prev.map((win) =>
              win.key === key
                ? { ...win, minimized: false, zIndex: fresh.zIndex }
                : win,
            )
          : [...prev, fresh],
      );
    },
    [create],
  );

  /** Schließt alles und öffnet nur diese Fenster, das letzte liegt oben. */
  const resetTo = useCallback(
    (keys: K[]) => setWindows(keys.map(create)),
    [create],
  );

  const close = useCallback((key: K) => {
    setWindows((prev) => prev.filter((win) => win.key !== key));
  }, []);

  const focus = useCallback(
    (key: K) => patch(key, { zIndex: nextZIndexRef.current++ }),
    [patch],
  );

  const minimize = useCallback(
    (key: K) => patch(key, { minimized: true }),
    [patch],
  );

  const toggleMaximize = useCallback((key: K) => {
    const zIndex = nextZIndexRef.current++;
    setWindows((prev) =>
      prev.map((win) =>
        win.key === key ? { ...win, maximized: !win.maximized, zIndex } : win,
      ),
    );
  }, []);

  const move = useCallback(
    (key: K, position: WindowPosition) =>
      patch(key, { position: clampPosition(position, getDesktopSize()) }),
    [patch, getDesktopSize],
  );

  const resize = useCallback(
    (key: K, size: WindowSize) => patch(key, { size }),
    [patch],
  );

  // Wird das Browserfenster kleiner, rücken die Fenster zurück ins Sichtfeld.
  useEffect(() => {
    function handleResize() {
      const desktop = getDesktopSize();
      setWindows((prev) =>
        prev.map((win) => ({
          ...win,
          ...fitWindow(win.position, win.size, desktop),
        })),
      );
    }
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [getDesktopSize]);

  const topZIndex = windows
    .filter((win) => !win.minimized)
    .reduce((max, win) => Math.max(max, win.zIndex), -Infinity);

  return {
    windows,
    topZIndex,
    open,
    resetTo,
    close,
    focus,
    minimize,
    toggleMaximize,
    move,
    resize,
  };
}
