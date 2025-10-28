"use client";

import clsx from "clsx";
import { motion } from "framer-motion";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import type { RecordedClip } from "./CameraExperience";
import styles from "./AutoEditingSuite.module.css";

const filterPresets = [
  {
    id: "pure",
    label: "Pure",
    description: "True-to-life balance for documentary shots",
    filter: "contrast(1.02) saturation(1.05)"
  },
  {
    id: "noir",
    label: "Noir",
    description: "High contrast monochrome with soft fade",
    filter: "grayscale(1) contrast(1.35) brightness(1.1)"
  },
  {
    id: "sunset",
    label: "Eclipse",
    description: "Cinematic warmth with teal shadows",
    filter: "contrast(1.12) saturate(1.18) hue-rotate(-8deg)"
  },
  {
    id: "midnight",
    label: "Midnight",
    description: "Cool tones and lifted blacks for night scenes",
    filter: "brightness(0.9) contrast(1.08) saturate(0.9) hue-rotate(12deg)"
  }
];

const aspectRatios = [
  { id: "2.39:1", label: "2.39:1", value: 2.39 },
  { id: "16:9", label: "16:9", value: 16 / 9 },
  { id: "9:16", label: "9:16", value: 9 / 16 },
  { id: "1:1", label: "1:1", value: 1 }
];

export type AutoEditingSuiteProps = {
  clips: RecordedClip[];
};

export const AutoEditingSuite = ({ clips }: AutoEditingSuiteProps) => {
  const [selectedClipIndex, setSelectedClipIndex] = useState(0);
  const [presetId, setPresetId] = useState("pure");
  const [grain, setGrain] = useState(12);
  const [tone, setTone] = useState(0);
  const [vignette, setVignette] = useState(25);
  const [ratio, setRatio] = useState("2.39:1");
  const [playbackMuted, setPlaybackMuted] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const clip = clips[selectedClipIndex];
  const preset = filterPresets.find((item) => item.id === presetId) ?? filterPresets[0];
  const ratioValue = aspectRatios.find((item) => item.id === ratio)?.value ?? 2.39;

  const filterString = useMemo(() => {
    const toneFilter = `hue-rotate(${tone}deg)`;
    return `${preset.filter} ${toneFilter}`;
  }, [preset.filter, tone]);

  useEffect(() => {
    setIsPlaying(false);
    setPlaybackMuted(true);
  }, [clip?.url]);

  const handlePlayToggle = () => {
    const video = videoRef.current;
    if (!video) return;
    if (isPlaying) {
      video.pause();
      setIsPlaying(false);
    } else {
      video.play();
      setIsPlaying(true);
    }
  };

  return (
    <section className={styles.suite} aria-label="Cinematic auto-editing suite">
      <header className={styles.header}>
        <div>
          <h2>Cinematic Edits</h2>
          <p>Fine-tune clips with AI-guided presets and aspect controls.</p>
        </div>
        <span className={styles.clipCount}>{clips.length} clip{clips.length === 1 ? "" : "s"}</span>
      </header>

      {clips.length === 0 ? (
        <div className={styles.emptyState}>
          <p>Record your first shot to unlock the editing suite.</p>
        </div>
      ) : (
        <div className={styles.content}>
          <div className={styles.previewColumn}>
            <div
              className={styles.previewSurface}
              style={{
                aspectRatio: `${ratioValue}`,
                filter: filterString
              }}
            >
              <motion.video
                key={clip.url}
                src={clip.url}
                ref={videoRef}
                muted={playbackMuted}
                loop
                playsInline
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onClick={handlePlayToggle}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover"
                }}
              />
              <div
                className={styles.previewOverlay}
                style={{
                  background: `radial-gradient(circle at center, transparent 0%, rgba(0,0,0,${vignette / 100}) 75%)`
                }}
              >
                <div
                  className={styles.grain}
                  style={{ opacity: grain / 100 }}
                />
              </div>
            </div>
            <div className={styles.previewToolbar}>
              <button type="button" onClick={() => setPlaybackMuted((m) => !m)}>
                {playbackMuted ? "Unmute" : "Mute"}
              </button>
              <button type="button" onClick={handlePlayToggle}>
                {isPlaying ? "Pause" : "Play"}
              </button>
              <button
                type="button"
                onClick={() => navigator.clipboard?.writeText(clip.url)}
              >
                Share Link
              </button>
            </div>
          </div>

          <div className={styles.controlsColumn}>
            <section className={styles.controlBlock}>
              <h3>Preset</h3>
              <div className={styles.presetGrid}>
                {filterPresets.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={clsx(styles.presetCard, item.id === presetId && styles.active)}
                    onClick={() => setPresetId(item.id)}
                  >
                    <span>{item.label}</span>
                    <p>{item.description}</p>
                  </button>
                ))}
              </div>
            </section>

            <section className={styles.controlBlock}>
              <h3>Aspect</h3>
              <div className={styles.segmented}>
                {aspectRatios.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    className={clsx(option.id === ratio && styles.activeSegment)}
                    onClick={() => setRatio(option.id)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </section>

            <section className={styles.controlBlock}>
              <h3>Fine Controls</h3>
              <label>
                Grain
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={grain}
                  onChange={(event) => setGrain(Number(event.target.value))}
                />
              </label>
              <label>
                Tone Shift
                <input
                  type="range"
                  min={-20}
                  max={20}
                  value={tone}
                  onChange={(event) => setTone(Number(event.target.value))}
                />
              </label>
              <label>
                Vignette
                <input
                  type="range"
                  min={0}
                  max={60}
                  value={vignette}
                  onChange={(event) => setVignette(Number(event.target.value))}
                />
              </label>
            </section>

            <section className={styles.controlBlock}>
              <h3>Clips</h3>
              <div className={styles.clipScroller}>
                {clips.map((item, index) => (
                  <button
                    key={item.url}
                    type="button"
                    className={clsx(styles.clipCard, index === selectedClipIndex && styles.selectedClip)}
                    onClick={() => setSelectedClipIndex(index)}
                  >
                  {item.thumbnail ? (
                    <div className={styles.thumbWrap}>
                      <Image
                        src={item.thumbnail}
                        alt="Clip thumbnail"
                        fill
                        sizes="64px"
                        unoptimized
                      />
                    </div>
                  ) : (
                    <div className={styles.noThumb}>Clip {index + 1}</div>
                  )}
                    <span>{new Date(item.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                    <span>{item.duration.toFixed(1)}s</span>
                  </button>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}
    </section>
  );
};
