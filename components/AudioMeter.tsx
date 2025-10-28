"use client";

import { motion } from "framer-motion";

export const AudioMeter = ({ level }: { level: number }) => {
  const normalized = Math.min(Math.max(level, 0), 1);
  const segments = 12;
  const activeSegments = Math.round(normalized * segments);

  return (
    <div
      style={{
        display: "flex",
        gap: "0.25rem",
        alignItems: "flex-end",
        justifyContent: "center"
      }}
    >
      {Array.from({ length: segments }).map((_, index) => {
        const isActive = index < activeSegments;
        const height = 6 + (index + 1) * 3;
        const background = isActive
          ? index > segments * 0.75
            ? "var(--danger)"
            : "var(--accent)"
          : "rgba(255,255,255,0.08)";
        return (
          <motion.span
            key={index}
            animate={{
              height,
              opacity: isActive ? 1 : 0.4
            }}
            transition={{ type: "spring", stiffness: 120, damping: 20 }}
            style={{
              display: "inline-block",
              width: "0.3rem",
              borderRadius: "999px",
              background
            }}
          />
        );
      })}
    </div>
  );
};
