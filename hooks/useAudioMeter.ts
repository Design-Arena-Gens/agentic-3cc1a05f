"use client";

import { useEffect, useRef, useState } from "react";

export const useAudioMeter = (stream: MediaStream | null) => {
  const [level, setLevel] = useState(0);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const frameRef = useRef<number>();

  useEffect(() => {
    if (!stream) return;
    if (typeof window === "undefined") return;

    const context = new AudioContext();
    const source = context.createMediaStreamSource(stream);
    const analyser = context.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.8;

    source.connect(analyser);

    analyserRef.current = analyser;

    const data = new Uint8Array(analyser.frequencyBinCount);

    const update = () => {
      analyser.getByteTimeDomainData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i += 1) {
        const value = data[i] - 128;
        sum += value * value;
      }
      const rms = Math.sqrt(sum / data.length);
      const normalized = Math.min(rms / 64, 1);
      setLevel(normalized);
      frameRef.current = requestAnimationFrame(update);
    };

    frameRef.current = requestAnimationFrame(update);

    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
      analyser.disconnect();
      source.disconnect();
      context.close();
    };
  }, [stream]);

  return level;
};
