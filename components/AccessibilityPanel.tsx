"use client";

import clsx from "clsx";
import styles from "./AccessibilityPanel.module.css";

export type AccessibilitySettings = {
  fontScale: number;
  highContrast: boolean;
  buttonPosition: "left" | "center" | "right";
  haptics: boolean;
  voice: boolean;
};

export type AccessibilityPanelProps = {
  settings: AccessibilitySettings;
  onChange: (settings: AccessibilitySettings) => void;
};

const fontScaleOptions = [
  { label: "S", value: 0.92 },
  { label: "M", value: 1 },
  { label: "L", value: 1.12 },
  { label: "XL", value: 1.25 }
];

export const AccessibilityPanel = ({ settings, onChange }: AccessibilityPanelProps) => {
  const handleToggle = (key: keyof AccessibilitySettings) => {
    onChange({
      ...settings,
      [key]: !settings[key]
    });
  };

  return (
    <section className={styles.drawer} aria-label="Accessibility settings">
      <header className={styles.header}>
        <div>
          <h2>Adaptive Controls</h2>
          <p>Personalize the interface for comfort and clarity.</p>
        </div>
      </header>

      <div className={styles.grid}>
        <div className={styles.block}>
          <h3>Font Scale</h3>
          <div className={styles.segmented}>
            {fontScaleOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                className={clsx(settings.fontScale === option.value && styles.active)}
                onClick={() => onChange({ ...settings, fontScale: option.value })}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.block}>
          <h3>Contrast</h3>
          <button
            type="button"
            onClick={() => handleToggle("highContrast")}
            className={clsx(styles.toggle, settings.highContrast && styles.enabled)}
          >
            {settings.highContrast ? "High Contrast" : "Standard"}
          </button>
        </div>

        <div className={styles.block}>
          <h3>Button Layout</h3>
          <div className={styles.segmented}>
            {["left", "center", "right"].map((pos) => (
              <button
                key={pos}
                type="button"
                className={clsx(settings.buttonPosition === pos && styles.active)}
                onClick={() => onChange({ ...settings, buttonPosition: pos as AccessibilitySettings["buttonPosition"] })}
              >
                {pos}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.block}>
          <h3>Haptic Feedback</h3>
          <button
            type="button"
            onClick={() => handleToggle("haptics")}
            className={clsx(styles.toggle, settings.haptics && styles.enabled)}
          >
            {settings.haptics ? "Enabled" : "Disabled"}
          </button>
        </div>

        <div className={styles.block}>
          <h3>Voice Control</h3>
          <button
            type="button"
            onClick={() => handleToggle("voice")}
            className={clsx(styles.toggle, settings.voice && styles.enabled)}
          >
            {settings.voice ? "Listening" : "Muted"}
          </button>
        </div>
      </div>
    </section>
  );
};
