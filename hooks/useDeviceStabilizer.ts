"use client";

import { useEffect, useRef, useState } from "react";

export type StabilizationMode = "off" | "soft" | "pro";

export const useDeviceStabilizer = (mode: StabilizationMode) => {
  const [transform, setTransform] = useState("none");
  const smoothingRef = useRef({ x: 0, y: 0 });
  const targetRef = useRef({ x: 0, y: 0 });
  const rafRef = useRef<number>();

  useEffect(() => {
    if (mode === "off") {
      setTransform("none");
      return;
    }

    const handleMotion = (event: DeviceMotionEvent) => {
      const gamma = event.rotationRate?.gamma ?? 0;
      const beta = event.rotationRate?.beta ?? 0;
      const intensity = mode === "pro" ? 0.015 : 0.03;
      targetRef.current = {
        x: targetRef.current.x + gamma * intensity,
        y: targetRef.current.y + beta * intensity
      };
    };

    const update = () => {
      smoothingRef.current = {
        x: smoothingRef.current.x * 0.85 + targetRef.current.x * 0.15,
        y: smoothingRef.current.y * 0.85 + targetRef.current.y * 0.15
      };

      setTransform(
        `translate3d(${(-smoothingRef.current.x).toFixed(2)}px, ${(-smoothingRef.current.y).toFixed(2)}px, 0)`
      );
      rafRef.current = requestAnimationFrame(update);
    };

    window.addEventListener("devicemotion", handleMotion);
    rafRef.current = requestAnimationFrame(update);

    return () => {
      window.removeEventListener("devicemotion", handleMotion);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      setTransform("none");
    };
  }, [mode]);

  return transform;
};
