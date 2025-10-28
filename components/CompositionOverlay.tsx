"use client";

import clsx from "clsx";
import styles from "./CompositionOverlay.module.css";

export type OverlayType = "none" | "ruleOfThirds" | "goldenRatio";

export const CompositionOverlay = ({ type }: { type: OverlayType }) => {
  if (type === "none") return null;

  return (
    <div className={clsx(styles.overlay)} aria-hidden>
      {type === "ruleOfThirds" && (
        <>
          <div className={styles.gridLine} style={{ top: "33%" }} />
          <div className={styles.gridLine} style={{ top: "66%" }} />
          <div className={styles.gridLine} style={{ left: "33%" }} />
          <div className={styles.gridLine} style={{ left: "66%" }} />
          <div className={styles.phantomDot} style={{ top: "33%", left: "33%" }} />
          <div className={styles.phantomDot} style={{ top: "33%", left: "66%" }} />
          <div className={styles.phantomDot} style={{ top: "66%", left: "33%" }} />
          <div className={styles.phantomDot} style={{ top: "66%", left: "66%" }} />
        </>
      )}
      {type === "goldenRatio" && (
        <svg className={styles.svg} viewBox="0 0 100 100" preserveAspectRatio="none">
          <path
            d="M0,0 L100,0 L100,100 L0,100 Z"
            fill="none"
            stroke="rgba(255,255,255,0.2)"
            strokeWidth="0.5"
          />
          <path
            d="M0,0 H61.8 V100 H0 Z"
            fill="none"
            stroke="rgba(255,255,255,0.25)"
            strokeWidth="0.4"
          />
          <path
            d="M61.8,0 H100 V38.2 H61.8 Z"
            fill="none"
            stroke="rgba(255,255,255,0.25)"
            strokeWidth="0.4"
          />
          <path
            d="M61.8,38.2 H100 V100 H61.8 Z"
            fill="none"
            stroke="rgba(255,255,255,0.25)"
            strokeWidth="0.4"
          />
          <path
            d="M61.8,61.8 Q61.8,100 100,100"
            fill="none"
            stroke="rgba(255,255,255,0.4)"
            strokeWidth="0.6"
          />
        </svg>
      )}
    </div>
  );
};
