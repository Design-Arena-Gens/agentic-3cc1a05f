"use client";

import Image from "next/image";
import { useCallback, useMemo, useState } from "react";
import { AutoEditingSuite } from "../components/AutoEditingSuite";
import { AccessibilityPanel, type AccessibilitySettings } from "../components/AccessibilityPanel";
import { CameraExperience, type RecordedClip } from "../components/CameraExperience";
import { SceneInsights } from "../components/SceneInsights";
import type { OverlayType } from "../components/CompositionOverlay";
import { useVoiceAssistant } from "../hooks/useVoiceAssistant";
import type { ProSettingsSuggestion, SceneInference } from "../lib/sceneAnalysis";
import styles from "./page.module.css";

const overlayOptions: { label: string; value: OverlayType }[] = [
  { label: "Off", value: "none" },
  { label: "Rule of Thirds", value: "ruleOfThirds" },
  { label: "Golden Ratio", value: "goldenRatio" }
];

export default function HomePage() {
  const [overlay, setOverlay] = useState<OverlayType>("ruleOfThirds");
  const [proMode, setProMode] = useState(true);
  const [clips, setClips] = useState<RecordedClip[]>([]);
  const [snapshots, setSnapshots] = useState<string[]>([]);
  const [suggestion, setSuggestion] = useState<ProSettingsSuggestion | null>(null);
  const [inference, setInference] = useState<SceneInference | null>(null);
  const [settings, setSettings] = useState<AccessibilitySettings>({
    fontScale: 1,
    highContrast: false,
    buttonPosition: "right",
    haptics: true,
    voice: true
  });
  const [recordingState, setRecordingState] = useState<"idle" | "recording" | "processing">("idle");
  const [externalCommand, setExternalCommand] = useState<"capture" | "record" | "stop" | null>(null);

  const handleClipReady = useCallback((clip: RecordedClip) => {
    setClips((prev) => [clip, ...prev].slice(0, 12));
  }, []);

  const handlePhotoCapture = useCallback((blob: Blob) => {
    const url = URL.createObjectURL(blob);
    setSnapshots((prev) => [url, ...prev].slice(0, 6));
  }, []);

  const voiceHandlers = useMemo(
    () => ({
      onCapture: () => setExternalCommand("capture"),
      onStartRecording: () => setExternalCommand("record"),
      onStopRecording: () => setExternalCommand("stop"),
      onTogglePro: () => setProMode((value) => !value),
      onSwitchOverlay: () =>
        setOverlay((current) => {
          const index = overlayOptions.findIndex((item) => item.value === current);
          const next = overlayOptions[(index + 1) % overlayOptions.length];
          return next.value;
        })
    }),
    [setExternalCommand, setProMode, setOverlay]
  );

  const { isListening, lastCommand } = useVoiceAssistant(settings.voice, voiceHandlers);

  const voiceStatus = useMemo(() => {
    if (!settings.voice) return "Voice off";
    if (!isListening) return "Calibrating";
    if (lastCommand === "none") return "Listening";
    return `Heard: ${lastCommand}`;
  }, [isListening, lastCommand, settings.voice]);

  const layoutClass = useMemo(() => {
    if (settings.highContrast) return `${styles.page} ${styles.highContrast}`;
    return styles.page;
  }, [settings.highContrast]);

  return (
    <main className={layoutClass}>
      <header className={styles.hero}>
        <div>
          <h1>LumenCam</h1>
          <p>AI-orchestrated capture that guides every frame toward cinematic polish.</p>
        </div>
        <div className={styles.actions}>
          <button type="button" onClick={() => setProMode((value) => !value)}>
            {proMode ? "Disable Pro Mode" : "Enable Pro Mode"}
          </button>
          <div className={styles.overlaySwitch}>
            {overlayOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setOverlay(option.value)}
                data-active={overlay === option.value}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className={styles.grid}>
        <CameraExperience
          overlay={overlay}
          proMode={proMode}
          onSuggestion={(value, raw) => {
            setSuggestion(value);
            setInference(raw);
          }}
          onClipReady={handleClipReady}
          onPhotoCapture={handlePhotoCapture}
          haptics={settings.haptics}
          controlPosition={settings.buttonPosition}
          fontScale={settings.fontScale}
          highContrast={settings.highContrast}
          voiceStatus={voiceStatus}
          voiceActive={settings.voice && isListening}
          onRecordingStateChange={setRecordingState}
          externalCommand={externalCommand}
          onExternalCommandConsumed={() => setExternalCommand(null)}
        />

        <div className={styles.sidebar}> 
          <SceneInsights inference={inference} suggestion={suggestion} />
          <AccessibilityPanel settings={settings} onChange={setSettings} />
          <section className={styles.snapshots} aria-label="Captured photos">
            <header>
              <h2>Snapshots</h2>
              <span>{snapshots.length}</span>
            </header>
            {snapshots.length === 0 ? (
              <p>No stills captured yet.</p>
            ) : (
              <div className={styles.snapshotGrid}>
                {snapshots.map((url) => (
                  <div key={url} className={styles.snapshotItem}>
                    <Image
                      src={url}
                      alt="Captured still preview"
                      fill
                      sizes="120px"
                      unoptimized
                    />
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      <AutoEditingSuite clips={clips} />

      <footer className={styles.footer}>
        <div>
          <strong>Recording State</strong>
          <span>{recordingState}</span>
        </div>
        <div>
          <strong>Voice Command</strong>
          <span>{voiceStatus}</span>
        </div>
      </footer>
    </main>
  );
}
