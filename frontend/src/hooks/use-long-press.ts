import { useCallback, useRef } from "react";

export function useLongPress(cb: () => void, delay: number) {
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const startPress = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      cb();
      timerRef.current = null;
    }, delay);
  }, [cb, delay]);

  const endPress = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  return {
    onMouseDown: startPress,
    onMouseUp: endPress,
    onMouseLeave: endPress,
    onTouchStart: startPress,
    onTouchEnd: endPress,
  };
}
