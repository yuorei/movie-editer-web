"use client";

import { useMemo } from "react";
import { Line } from "react-konva";

interface Props {
  samples: number[];
  clipWidth: number;
  clipHeight: number;
  trimStart: number;
  clipDuration: number;
  mediaDuration: number;
  speed: number;
}

export function ClipWaveform({
  samples,
  clipWidth,
  clipDuration,
  clipHeight,
  trimStart,
  mediaDuration,
  speed,
}: Props) {
  const points = useMemo(() => {
    if (samples.length === 0 || mediaDuration <= 0 || clipWidth < 4) return null;

    // トリム範囲のサンプルを特定
    const sourceStart = trimStart;
    const sourceEnd = trimStart + clipDuration * (speed || 1);
    const startIdx = Math.floor((sourceStart / mediaDuration) * samples.length);
    const endIdx = Math.ceil((sourceEnd / mediaDuration) * samples.length);
    const visibleSamples = samples.slice(
      Math.max(0, startIdx),
      Math.min(samples.length, endIdx)
    );

    if (visibleSamples.length === 0) return null;

    // 描画ポイント数をクリップ幅/2に制限
    const numPoints = Math.min(visibleSamples.length, Math.max(2, Math.floor(clipWidth / 2)));
    const step = visibleSamples.length / numPoints;

    // 波形の描画領域: 上下10%マージン、中央80%を使用
    const margin = clipHeight * 0.1;
    const halfHeight = (clipHeight - margin * 2) / 2;
    const baseline = clipHeight / 2;

    // 閉じたポリゴンの頂点を生成 (上辺: 左→右, 下辺: 右→左のミラー波形)
    const pts: number[] = [];

    // 上辺 (baseline から上方向): 左から右へ
    for (let i = 0; i < numPoints; i++) {
      const sampleIdx = Math.min(
        Math.floor(i * step),
        visibleSamples.length - 1
      );
      const raw = visibleSamples[sampleIdx];
      // sqrt スケーリングで静かな部分を強調 + 最小振幅を確保
      const amplitude = Math.max(0.03, Math.sqrt(raw));
      const x = (i / (numPoints - 1)) * clipWidth;
      const y = baseline - amplitude * halfHeight;
      pts.push(x, y);
    }

    // 下辺 (baseline から下方向): 右から左へ
    for (let i = numPoints - 1; i >= 0; i--) {
      const sampleIdx = Math.min(
        Math.floor(i * step),
        visibleSamples.length - 1
      );
      const raw = visibleSamples[sampleIdx];
      const amplitude = Math.max(0.03, Math.sqrt(raw));
      const x = (i / (numPoints - 1)) * clipWidth;
      const y = baseline + amplitude * halfHeight;
      pts.push(x, y);
    }

    return pts;
  }, [samples, clipWidth, clipHeight, trimStart, clipDuration, mediaDuration, speed]);

  if (!points) return null;

  return (
    <Line
      points={points}
      closed
      fill="rgba(255, 255, 255, 0.5)"
      stroke="rgba(255, 255, 255, 0.8)"
      strokeWidth={1}
      listening={false}
    />
  );
}
