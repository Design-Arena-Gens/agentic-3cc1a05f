"use client";

import { useMemo } from "react";
import type { ProSettingsSuggestion, SceneInference } from "../lib/sceneAnalysis";
import styles from "./SceneInsights.module.css";

export type SceneInsightsProps = {
  inference: SceneInference | null;
  suggestion: ProSettingsSuggestion | null;
};

export const SceneInsights = ({ inference, suggestion }: SceneInsightsProps) => {
  const descriptors = useMemo(() => {
    if (!inference) return [];

    const items = [] as { label: string; value: string }[];

    if (inference.brightness < 0.3) {
      items.push({ label: "Low-light", value: "Enable tripod or boost ISO" });
    } else if (inference.brightness > 0.75) {
      items.push({ label: "Bright", value: "Consider ND filter" });
    }

    if (inference.contrast > 0.6) {
      items.push({ label: "High contrast", value: "Bracket exposure" });
    }

    if (Math.abs(inference.temperature) > 0.3) {
      items.push({
        label: inference.temperature > 0 ? "Warm scene" : "Cool scene",
        value: inference.temperature > 0 ? "Lean cooler WB" : "Add warmth"
      });
    }

    return items;
  }, [inference]);

  return (
    <section className={styles.panel} aria-label="Scene insights">
      <header>
        <h2>Scene Intelligence</h2>
        <span>{inference ? inference.scene.toUpperCase() : "--"}</span>
      </header>
      {suggestion && (
        <div className={styles.suggestionRow}>
          <span>Suggested ISO</span>
          <strong>{suggestion.iso}</strong>
          <span>Aperture</span>
          <strong>{suggestion.aperture}</strong>
          <span>Shutter</span>
          <strong>{suggestion.shutter}</strong>
        </div>
      )}
      <div className={styles.metrics}>
        <div>
          <span>Brightness</span>
          <div className={styles.bar}>
            <div style={{ width: `${(inference?.brightness ?? 0) * 100}%` }} />
          </div>
        </div>
        <div>
          <span>Contrast</span>
          <div className={styles.bar}>
            <div style={{ width: `${(inference?.contrast ?? 0) * 100}%` }} />
          </div>
        </div>
        <div>
          <span>Temperature</span>
          <div className={styles.bar}>
            <div style={{ width: `${((inference?.temperature ?? 0) + 1) * 50}%` }} />
          </div>
        </div>
      </div>
      {descriptors.length > 0 && (
        <ul className={styles.flags}>
          {descriptors.map((item) => (
            <li key={item.label}>
              <strong>{item.label}</strong>
              <span>{item.value}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
