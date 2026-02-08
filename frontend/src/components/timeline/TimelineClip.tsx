"use client";

import { useState } from "react";
import { Rect, Text, Group, Line } from "react-konva";
import { Clip } from "@/types/timeline";
import { MediaItem } from "@/types/media";
import { ClipWaveform } from "./ClipWaveform";
import { useWaveform } from "@/hooks/useWaveform";

interface Props {
  clip: Clip;
  media: MediaItem | undefined;
  pixelsPerSecond: number;
  trackHeight: number;
  trackIndex: number;
  trackType?: string;
  isSelected: boolean;
  snapEnabled: boolean;
  snapTime: (time: number) => number;
  onSelect: (id: string) => void;
  onDragEnd: (id: string, newStart: number, newTrackIndex: number) => void;
  totalTracks: number;
  onTrimEnd: (id: string, side: "left" | "right", newValue: number) => void;
  projectId: string;
}

const COLORS: Record<string, string> = {
  video: "#4a9eff",
  audio: "#ec4899",
  image: "#ff9944",
  text: "#a855f7",
};

export function TimelineClip({
  clip,
  media,
  pixelsPerSecond,
  trackHeight,
  trackIndex,
  isSelected,
  snapEnabled,
  snapTime: doSnap,
  onSelect,
  onDragEnd,
  onTrimEnd,
  totalTracks,
  projectId,
  trackType,
}: Props) {
  const waveformSamples = useWaveform(clip.media_id, projectId, media?.type);
  const showWaveform = waveformSamples && trackType === "audio";

  const [snapLineX, setSnapLineX] = useState<number | null>(null);
  const x = clip.start * pixelsPerSecond;
  const y = trackIndex * trackHeight + 4;
  const width = (clip.end - clip.start) * pixelsPerSecond;
  const isTextClip = !clip.media_id && (clip.text_overlays?.length ?? 0) > 0;
  const colorKey = isTextClip ? "text" : trackType === "audio" ? "audio" : (media?.type ?? "video");
  const color = COLORS[colorKey] ?? COLORS.video;
  const handleWidth = 6;
  const duration = clip.end - clip.start;

  return (
    <Group
      x={x}
      y={y}
      draggable
      dragBoundFunc={(pos) => {
        let newX = Math.max(0, pos.x);
        if (snapEnabled) {
          const rawStart = newX / pixelsPerSecond;
          const rawEnd = rawStart + duration;
          const snappedStart = doSnap(rawStart);
          const snappedEnd = doSnap(rawEnd);
          const startDist = Math.abs(snappedStart - rawStart);
          const endDist = Math.abs(snappedEnd - rawEnd);
          if (startDist <= endDist && snappedStart !== rawStart) {
            newX = snappedStart * pixelsPerSecond;
            setSnapLineX(newX);
          } else if (snappedEnd !== rawEnd) {
            newX = (snappedEnd - duration) * pixelsPerSecond;
            setSnapLineX(snappedEnd * pixelsPerSecond);
          } else {
            setSnapLineX(null);
          }
        }
        // Y軸はトラック位置にスナップさせる（中間に浮かないようにする）
        const hoveredTrack = Math.round((pos.y - 4) / trackHeight);
        const clampedTrack = Math.max(0, Math.min(totalTracks - 1, hoveredTrack));
        const newY = clampedTrack * trackHeight + 4;
        return { x: newX, y: newY };
      }}
      onDragEnd={(e) => {
        setSnapLineX(null);
        const newStart = e.target.x() / pixelsPerSecond;
        const newTrackIndex = Math.round((e.target.y() - 4) / trackHeight);
        const clampedTrackIndex = Math.max(0, Math.min(totalTracks - 1, newTrackIndex));
        onDragEnd(clip.id, newStart, clampedTrackIndex);
      }}
      onClick={() => onSelect(clip.id)}
      onTap={() => onSelect(clip.id)}
    >
      {/* Snap indicator line */}
      {snapLineX !== null && (
        <Line
          points={[snapLineX - x, -(y), snapLineX - x, trackHeight * 10]}
          stroke="#ffcc00"
          strokeWidth={1}
          dash={[4, 2]}
          listening={false}
        />
      )}
      {/* Main clip body */}
      <Rect
        width={width}
        height={trackHeight - 8}
        fill={color}
        opacity={isSelected ? 1 : 0.75}
        cornerRadius={4}
        stroke={isSelected ? "#fff" : "transparent"}
        strokeWidth={isSelected ? 2 : 0}
      />

      {/* Audio waveform */}
      {showWaveform && media && (
        <ClipWaveform
          samples={waveformSamples}
          clipWidth={width}
          clipHeight={trackHeight - 8}
          trimStart={clip.trim_start}
          clipDuration={clip.end - clip.start}
          mediaDuration={media.duration}
          speed={clip.speed || 1}
        />
      )}

      {/* Clip name label */}
      <Text
        text={isTextClip ? (clip.text_overlays?.[0]?.text ?? "テキスト") : (media?.name ?? "")}
        x={8}
        y={6}
        width={width - 16}
        fontSize={11}
        fill="#fff"
        ellipsis
        wrap="none"
      />

      {/* Volume indicator for audio clips */}
      {clip.volume !== undefined && clip.volume !== 1 && (
        <Text
          text={`${Math.round(clip.volume * 100)}%`}
          x={8}
          y={trackHeight - 22}
          fontSize={9}
          fill="#fff"
          opacity={0.7}
        />
      )}

      {/* Speed indicator */}
      {clip.speed !== undefined && clip.speed !== 1 && (
        <Text
          text={`${clip.speed}x`}
          x={width - 30}
          y={trackHeight - 22}
          fontSize={9}
          fill="#fff"
          opacity={0.7}
        />
      )}

      {/* Left trim handle */}
      <Rect
        x={0}
        y={0}
        width={handleWidth}
        height={trackHeight - 8}
        fill={isSelected ? "#fff" : color}
        opacity={0.5}
        cornerRadius={[4, 0, 0, 4]}
        draggable
        dragBoundFunc={(pos) => ({
          x: pos.x,
          y: y,
        })}
        onDragEnd={(e) => {
          const newX = e.target.x() + x;
          const newStart = newX / pixelsPerSecond;
          onTrimEnd(clip.id, "left", newStart);
          e.target.x(0);
        }}
        onMouseEnter={(e) => {
          const stage = e.target.getStage();
          if (stage) stage.container().style.cursor = "ew-resize";
        }}
        onMouseLeave={(e) => {
          const stage = e.target.getStage();
          if (stage) stage.container().style.cursor = "default";
        }}
      />

      {/* Right trim handle */}
      <Rect
        x={width - handleWidth}
        y={0}
        width={handleWidth}
        height={trackHeight - 8}
        fill={isSelected ? "#fff" : color}
        opacity={0.5}
        cornerRadius={[0, 4, 4, 0]}
        draggable
        dragBoundFunc={(pos) => ({
          x: pos.x,
          y: y,
        })}
        onDragEnd={(e) => {
          const newRightX = e.target.x() + handleWidth + x;
          const newEnd = newRightX / pixelsPerSecond;
          onTrimEnd(clip.id, "right", newEnd);
          e.target.x(width - handleWidth);
        }}
        onMouseEnter={(e) => {
          const stage = e.target.getStage();
          if (stage) stage.container().style.cursor = "ew-resize";
        }}
        onMouseLeave={(e) => {
          const stage = e.target.getStage();
          if (stage) stage.container().style.cursor = "default";
        }}
      />
    </Group>
  );
}
