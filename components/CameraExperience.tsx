"use client";

import clsx from "clsx";
import { motion } from "framer-motion";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAudioMeter } from "../hooks/useAudioMeter";
import { useDeviceStabilizer, StabilizationMode } from "../hooks/useDeviceStabilizer";
import { useHaptics } from "../hooks/useHaptics";
import {
  buildSuggestion,
  inferScene,
  ProSettingsSuggestion,
  SceneInference
} from "../lib/sceneAnalysis";
import styles from "./CameraExperience.module.css";
import { AudioMeter } from "./AudioMeter";
import { CompositionOverlay, OverlayType } from "./CompositionOverlay";

export type RecordedClip = {
  url: string;
  thumbnail: string | null;
  createdAt: number;
  duration: number;
  mimeType: string;
};

export type CameraExperienceProps = {
  overlay: OverlayType;
  proMode: boolean;
  onSuggestion: (suggestion: ProSettingsSuggestion, inference: SceneInference) => void;
  onClipReady: (clip: RecordedClip) => void;
  onPhotoCapture?: (photo: Blob) => void;
  haptics: boolean;
  controlPosition: "left" | "center" | "right";
  fontScale: number;
  highContrast: boolean;
  voiceStatus?: string;
  voiceActive: boolean;
  onRecordingStateChange?: (state: "idle" | "recording" | "processing") => void;
  externalCommand?: "capture" | "record" | "stop" | null;
  onExternalCommandConsumed?: () => void;
};

const RECORDING_MIME_TYPES = [
  "video/webm;codecs=vp9,opus",
  "video/webm;codecs=vp8,opus",
  "video/webm",
  "video/mp4"
];

const selectMimeType = () => {
  if (typeof MediaRecorder === "undefined") return "video/webm";
  return RECORDING_MIME_TYPES.find((type) => MediaRecorder.isTypeSupported(type)) ?? "video/webm";
};

export const CameraExperience = ({
  overlay,
  proMode,
  onSuggestion,
  onClipReady,
  onPhotoCapture,
  haptics,
  controlPosition,
  fontScale,
  highContrast,
  voiceStatus,
  voiceActive,
  onRecordingStateChange,
  externalCommand,
  onExternalCommandConsumed
}: CameraExperienceProps) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const captureCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [initializing, setInitializing] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [stabilization, setStabilization] = useState<StabilizationMode>("soft");
  const [inference, setInference] = useState<SceneInference | null>(null);
  const [suggestion, setSuggestion] = useState<ProSettingsSuggestion | null>(null);
  const [cameraFacing, setCameraFacing] = useState<"environment" | "user">("environment");
  const [canRecord, setCanRecord] = useState(true);
  const stabilizerTransform = useDeviceStabilizer(stabilization);
  const triggerHaptic = useHaptics(haptics);
  const startTimeRef = useRef<number | null>(null);
  const timerRef = useRef<number>();
  const [captureFlash, setCaptureFlash] = useState(false);
  const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null);
  const [focusStatus, setFocusStatus] = useState("Continuous AF");
  const [stabilizationLabel, setStabilizationLabel] = useState("Soft");
  const [permissionGranted, setPermissionGranted] = useState(false);
  const analysisLockRef = useRef(false);

  const audioLevel = useAudioMeter(streamRef.current);

  useEffect(() => {
    const canvas = document.createElement("canvas");
    captureCanvasRef.current = canvas;
  }, []);

  const stopTracks = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  const setupStream = useCallback(
    async (facingMode: "environment" | "user") => {
      setInitializing(true);
      setError(null);
      stopTracks();

      try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Camera access is unavailable in this browser.");
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode,
          width: { ideal: 1920 },
          height: { ideal: 1080 },
          frameRate: { ideal: 60, max: 120 }
        },
        audio: {
          noiseSuppression: true,
          echoCancellation: true,
          autoGainControl: true
        }
      });

      streamRef.current = stream;
      setPermissionGranted(true);

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      setInitializing(false);
    } catch (err) {
      console.error(err);
      setError((err as Error).message);
      setInitializing(false);
      setCanRecord(false);
    }
    },
    [stopTracks]
  );

  useEffect(() => {
    setupStream(cameraFacing);
    return () => {
      stopTracks();
    };
  }, [cameraFacing, setupStream, stopTracks]);

  useEffect(() => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = captureCanvasRef.current;
    if (!canvas) return;

    let interval: number;

    const analyze = () => {
      if (!video.videoWidth || !video.videoHeight) return;
      if (!canvas) return;
      if (analysisLockRef.current) return;
      analysisLockRef.current = true;

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const newInference = inferScene(imageData.data, canvas.width, canvas.height);
      setInference(newInference);
      const newSuggestion = buildSuggestion(newInference);
      setSuggestion(newSuggestion);
      onSuggestion(newSuggestion, newInference);
      analysisLockRef.current = false;
    };

    const onReady = () => {
      setDimensions({ width: video.videoWidth, height: video.videoHeight });
      interval = window.setInterval(analyze, 1200);
    };

    if (video.readyState >= 2) {
      onReady();
    } else {
      video.addEventListener("loadeddata", onReady, { once: true });
    }

    return () => {
      if (interval) clearInterval(interval);
      analysisLockRef.current = false;
    };
  }, [onSuggestion]);

  useEffect(() => {
    if (stabilization === "off") {
      setStabilizationLabel("Off");
    } else if (stabilization === "soft") {
      setStabilizationLabel("Soft");
    } else {
      setStabilizationLabel("Pro");
    }
  }, [stabilization]);

  const toggleFacing = useCallback(async () => {
    triggerHaptic();
    setCameraFacing((prev) => (prev === "environment" ? "user" : "environment"));
  }, [triggerHaptic]);

  const toggleStabilization = useCallback(() => {
    triggerHaptic();
    setStabilization((prev) => {
      if (prev === "off") return "soft";
      if (prev === "soft") return "pro";
      return "off";
    });
  }, [triggerHaptic]);

  const capturePhoto = useCallback(async () => {
    const canvas = captureCanvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;
    if (!video.videoWidth) return;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    setCaptureFlash(true);
    triggerHaptic([30, 40, 30]);
    setTimeout(() => setCaptureFlash(false), 180);

    canvas.toBlob((blob) => {
      if (blob) {
        onPhotoCapture?.(blob);
      }
    }, "image/jpeg", 0.92);
  }, [onPhotoCapture, triggerHaptic]);

  const handleRecordingTick = useCallback(() => {
    if (!startTimeRef.current) return;
    setRecordingTime((Date.now() - startTimeRef.current) / 1000);
    timerRef.current = window.setTimeout(handleRecordingTick, 200);
  }, []);

  const startRecording = useCallback(() => {
    if (!streamRef.current || !canRecord) return;
    if (isRecording) return;
    if (typeof MediaRecorder === "undefined") {
      setError("Recording is not supported in this environment.");
      return;
    }

    triggerHaptic([60, 40, 60]);

    const mimeType = selectMimeType();
    const recorder = new MediaRecorder(streamRef.current, {
      mimeType,
      videoBitsPerSecond: 6_000_000
    });

    recorderRef.current = recorder;
    chunksRef.current = [];
    startTimeRef.current = Date.now();
    setRecordingTime(0);
    setIsRecording(true);
    onRecordingStateChange?.("recording");

    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        chunksRef.current.push(event.data);
      }
    };

    recorder.onstop = () => {
      onRecordingStateChange?.("processing");
      const blob = new Blob(chunksRef.current, { type: mimeType });
      chunksRef.current = [];
      const url = URL.createObjectURL(blob);
      const startedAt = startTimeRef.current;
      const duration = startedAt ? (Date.now() - startedAt) / 1000 : 0;
      startTimeRef.current = null;

      const canvas = captureCanvasRef.current;
      const videoEl = videoRef.current;
      let thumbnail: string | null = null;
      if (canvas && videoEl && videoEl.videoWidth) {
        canvas.width = videoEl.videoWidth;
        canvas.height = videoEl.videoHeight;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
          thumbnail = canvas.toDataURL("image/jpeg", 0.6);
        }
      }

      onClipReady({
        url,
        thumbnail,
        createdAt: Date.now(),
        duration,
        mimeType
      });
      setIsRecording(false);
      setRecordingTime(0);
      onRecordingStateChange?.("idle");
      triggerHaptic(80);
    };

    recorder.start(1000);
    handleRecordingTick();
  }, [
    canRecord,
    handleRecordingTick,
    isRecording,
    onClipReady,
    onRecordingStateChange,
    triggerHaptic
  ]);

  const stopRecording = useCallback(() => {
    if (!isRecording) return;
    recorderRef.current?.stop();
    if (timerRef.current) window.clearTimeout(timerRef.current);
  }, [isRecording]);

  useEffect(() => {
    if (!isRecording) return;
    const handleVisibility = () => {
      if (document.hidden) stopRecording();
    };

    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [isRecording, stopRecording]);

  useEffect(() => {
    const focusInterval = window.setInterval(() => {
      setFocusStatus((prev) => (prev === "Continuous AF" ? "Object Locked" : "Continuous AF"));
    }, 5000);

    return () => clearInterval(focusInterval);
  }, []);

  useEffect(() => {
    if (!isRecording && timerRef.current) {
      window.clearTimeout(timerRef.current);
    }
  }, [isRecording]);

  useEffect(() => {
    if (!externalCommand) return;
    switch (externalCommand) {
      case "capture":
        capturePhoto();
        break;
      case "record":
        if (!isRecording) startRecording();
        break;
      case "stop":
        if (isRecording) stopRecording();
        break;
      default:
        break;
    }
    onExternalCommandConsumed?.();
  }, [externalCommand, isRecording, capturePhoto, startRecording, stopRecording, onExternalCommandConsumed]);

  const formattedTime = useMemo(() => {
    const minutes = Math.floor(recordingTime / 60)
      .toString()
      .padStart(2, "0");
    const seconds = Math.floor(recordingTime % 60)
      .toString()
      .padStart(2, "0");
    return `${minutes}:${seconds}`;
  }, [recordingTime]);

  return (
    <div
      className={clsx(styles.wrapper, highContrast && styles.highContrast)}
      style={{ fontSize: `${fontScale}rem` }}
    >
      <div className={styles.cameraSurface}>
        <div className={styles.videoShell} style={{ transform: stabilizerTransform }}>
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            className={styles.video}
          />
          <CompositionOverlay type={overlay} />
          {captureFlash && <div className={styles.flashOverlay} />}
          <div className={styles.topIndicators}>
            <motion.span animate={{ opacity: isRecording ? [0.2, 1, 0.2] : 1 }} transition={{ repeat: isRecording ? Infinity : 0, duration: 1.2 }}>
              {isRecording ? "REC" : "STANDBY"}
            </motion.span>
            <span>{formattedTime}</span>
            <span>{focusStatus}</span>
            <span>{stabilizationLabel} Stabilization</span>
          </div>
          {permissionGranted ? (
            <div className={styles.voiceStatus} data-active={voiceActive}>
              <span className={styles.voiceDot} />
              <span>{voiceActive ? voiceStatus ?? "Listening" : "Voice Control Off"}</span>
            </div>
          ) : (
            <div className={styles.permissionWarning}>Grant camera & microphone access</div>
          )}
        </div>

        <div className={clsx(styles.controlRail, styles[controlPosition])}>
          <button
            type="button"
            onClick={toggleFacing}
            className={styles.secondaryButton}
            aria-label="Switch Camera"
          >
            ↺
          </button>

          <button
            type="button"
            onClick={capturePhoto}
            className={styles.secondaryButton}
            aria-label="Capture Photo"
          >
            ⌾
          </button>

          <button
            type="button"
            onClick={toggleStabilization}
            className={styles.secondaryButton}
            aria-label="Toggle Stabilization"
          >
            {stabilization === "off" ? "∅" : stabilization === "soft" ? "≈" : "✦"}
          </button>
        </div>

        <div className={styles.captureControls}>
          <motion.button
            type="button"
            onClick={isRecording ? stopRecording : startRecording}
            className={clsx(styles.recordButton, isRecording && styles.recording)}
            whileTap={{ scale: 0.92 }}
            aria-pressed={isRecording}
            aria-label={isRecording ? "Stop recording" : "Start recording"}
          >
            <span />
          </motion.button>
          <div className={styles.audioMeterPanel}>
            <span className={styles.panelLabel}>Audio</span>
            <AudioMeter level={audioLevel} />
          </div>
        </div>
      </div>

      <aside className={styles.readoutPanel}>
        <div className={styles.metaSection}>
          <div>
            <span className={styles.metaLabel}>Resolution</span>
            <span className={styles.metaValue}>
              {dimensions ? `${dimensions.width} × ${dimensions.height}` : "--"}
            </span>
          </div>
          <div>
            <span className={styles.metaLabel}>Stabilization</span>
            <span className={styles.metaValue}>{stabilizationLabel}</span>
          </div>
          <div>
            <span className={styles.metaLabel}>Overlay</span>
            <span className={styles.metaValue}>
              {overlay === "ruleOfThirds" ? "Rule of Thirds" : overlay === "goldenRatio" ? "Golden Ratio" : "Off"}
            </span>
          </div>
        </div>

        {proMode && suggestion && inference && (
          <div className={styles.proSuggestion}>
            <header>
              <h3>Pro Mode</h3>
              <span>{inference.scene.toUpperCase()}</span>
            </header>
            <ul>
              <li>
                <span>ISO</span>
                <span>{suggestion.iso}</span>
              </li>
              <li>
                <span>Aperture</span>
                <span>{suggestion.aperture}</span>
              </li>
              <li>
                <span>Shutter</span>
                <span>{suggestion.shutter}</span>
              </li>
              <li>
                <span>WB</span>
                <span>{suggestion.whiteBalance}</span>
              </li>
              <li>
                <span>Exposure</span>
                <span>{suggestion.exposureComp >= 0 ? "+" : ""}{suggestion.exposureComp.toFixed(1)} EV</span>
              </li>
              <li>
                <span>Stabilization</span>
                <span>{suggestion.stabilization}</span>
              </li>
            </ul>
          </div>
        )}

        {error && <div className={styles.errorBanner}>{error}</div>}
        {initializing && <div className={styles.loader}>Initializing camera feed…</div>}
      </aside>
    </div>
  );
};
