"use client";

import { useEffect, useRef, useState } from "react";
import { getMediaWaveform } from "@/lib/api/media";

interface Props {
  width: number;
  height: number;
  color?: string;
  mediaId?: string;
  projectId?: string;
}

export function AudioWaveform({ width, height, color = "#44cc88", mediaId, projectId }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [samples, setSamples] = useState<number[] | null>(null);

  useEffect(() => {
    if (!mediaId || !projectId) {
      setSamples(null);
      return;
    }

    let cancelled = false;
    getMediaWaveform(mediaId, projectId)
      .then((data) => {
        if (!cancelled) {
          setSamples(data.samples);
        }
      })
      .catch(() => {
        // Fallback: keep null to use pseudo waveform
        if (!cancelled) {
          setSamples(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [mediaId, projectId]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = width;
    canvas.height = height;

    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.4;

    const barWidth = 2;
    const gap = 1;
    const centerY = height / 2;
    const totalBars = Math.floor(width / (barWidth + gap));

    if (samples && samples.length > 0) {
      // Use real waveform data
      for (let i = 0; i < totalBars; i++) {
        const sampleIndex = Math.floor((i / totalBars) * samples.length);
        const value = samples[Math.min(sampleIndex, samples.length - 1)];
        const amplitude = value * centerY * 0.9;
        const x = i * (barWidth + gap);
        ctx.fillRect(x, centerY - amplitude, barWidth, amplitude * 2);
      }
    } else {
      // Fallback: pseudo-random waveform
      for (let x = 0; x < width; x += barWidth + gap) {
        const amplitude = Math.random() * centerY * 0.8;
        ctx.fillRect(x, centerY - amplitude, barWidth, amplitude * 2);
      }
    }
  }, [width, height, color, samples]);

  return <canvas ref={canvasRef} className="block" />;
}
