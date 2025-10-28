import { useCallback } from "react";

export const useHaptics = (enabled: boolean) => {
  return useCallback(
    (pattern: number | number[] = 25) => {
      if (!enabled) return;
      if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
      navigator.vibrate(pattern);
    },
    [enabled]
  );
};
