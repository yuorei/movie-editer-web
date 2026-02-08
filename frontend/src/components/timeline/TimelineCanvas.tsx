"use client";

import { useCallback } from "react";
import { Stage, Layer, Line, Rect } from "react-konva";
import { TimelineClip } from "./TimelineClip";
import { useTimelineStore, splitClip as splitClipFn, getTotalDuration } from "@/stores/timelineStore";
import { useProjectStore } from "@/stores/projectStore";
import { useMediaStore } from "@/stores/mediaStore";
import { useUIStore } from "@/stores/uiStore";
import { snapTime as doSnapTime } from "@/lib/snap";
import { KonvaEventObject } from "konva/lib/Node";

interface Props {
  width: number;
  height: number;
}

const TRACK_HEIGHT = 60;

export function TimelineCanvas({ width, height }: Props) {
  const pixelsPerSecond = useTimelineStore((s) => s.pixelsPerSecond);
  const currentTime = useTimelineStore((s) => s.currentTime);
  const selectedClipId = useTimelineStore((s) => s.selectedClipId);
  const setSelectedClipId = useTimelineStore((s) => s.setSelectedClipId);
  const setCurrentTime = useTimelineStore((s) => s.setCurrentTime);
  const toolMode = useTimelineStore((s) => s.toolMode);
  const currentProject = useProjectStore((s) => s.currentProject);
  const updateCurrentProject = useProjectStore((s) => s.updateCurrentProject);
  const mediaItems = useMediaStore((s) => s.mediaItems);
  const snapEnabled = useUIStore((s) => s.snapEnabled);
  const gridEnabled = useUIStore((s) => s.gridEnabled);

  const tracks = currentProject?.timeline.tracks ?? [];

  const handleSelect = useCallback(
    (id: string) => {
      setSelectedClipId(id);
    },
    [setSelectedClipId]
  );

  const handleDragEnd = useCallback(
    (clipId: string, newStart: number, newTrackIndex: number) => {
      updateCurrentProject((p) => {
        // 移動元のトラックとクリップを探す
        let sourceTrackIdx = -1;
        let clipData: (typeof p.timeline.tracks)[0]["clips"][0] | null = null;
        for (let i = 0; i < p.timeline.tracks.length; i++) {
          const idx = p.timeline.tracks[i].clips.findIndex((c) => c.id === clipId);
          if (idx !== -1) {
            sourceTrackIdx = i;
            clipData = p.timeline.tracks[i].clips[idx];
            break;
          }
        }
        if (!clipData || sourceTrackIdx === -1) return;

        const targetTrackIdx = Math.max(0, Math.min(p.timeline.tracks.length - 1, newTrackIndex));
        const targetTrack = p.timeline.tracks[targetTrackIdx];
        const sourceTrack = p.timeline.tracks[sourceTrackIdx];

        const duration = clipData.end - clipData.start;
        const candidateStart = Math.max(0, newStart);
        const candidateEnd = candidateStart + duration;

        // オーバーラップチェック（移動先トラック上の他クリップとの重複を検出）
        const hasOverlap = targetTrack.clips.some((c) => {
          if (c.id === clipId) return false;
          return candidateStart < c.end && candidateEnd > c.start;
        });

        if (hasOverlap) {
          // オーバーラップする場合は移動をキャンセル（元の位置のまま）
          return;
        }

        // トラック間移動の場合、トラックタイプが一致しなければキャンセル
        if (sourceTrackIdx !== targetTrackIdx && sourceTrack.type !== targetTrack.type) {
          return;
        }

        // トラック間移動の場合、元トラックからクリップを削除して移動先に追加
        if (sourceTrackIdx !== targetTrackIdx) {
          sourceTrack.clips = sourceTrack.clips.filter((c) => c.id !== clipId);
          clipData.track_id = targetTrack.id;
          targetTrack.clips.push(clipData);
        }

        // 位置を更新
        clipData.start = candidateStart;
        clipData.end = candidateEnd;
      });
    },
    [updateCurrentProject]
  );

  const handleTrimEnd = useCallback(
    (clipId: string, side: "left" | "right", newValue: number) => {
      updateCurrentProject((p) => {
        for (const track of p.timeline.tracks) {
          const clip = track.clips.find((c) => c.id === clipId);
          if (!clip) continue;
          if (side === "left") {
            const diff = newValue - clip.start;
            clip.start = newValue;
            clip.trim_start += diff;
          } else {
            const diff = newValue - clip.end;
            clip.end = newValue;
            clip.trim_end += diff;
          }
          break;
        }
      });
    },
    [updateCurrentProject]
  );

  const handleStageClick = useCallback(
    (e: KonvaEventObject<MouseEvent>) => {
      const stage = e.target.getStage();
      if (!stage) return;
      const pos = stage.getPointerPosition();
      if (!pos) return;

      const clickTime = pos.x / pixelsPerSecond;
      const trackIndex = Math.floor(pos.y / TRACK_HEIGHT);

      if (toolMode === "cut") {
        const track = tracks[trackIndex];
        if (!track) return;
        const clickedClip = track.clips.find(
          (c) => clickTime >= c.start && clickTime < c.end
        );
        if (clickedClip) {
          updateCurrentProject((p) => {
            p.timeline.tracks[trackIndex].clips = splitClipFn(
              p.timeline.tracks[trackIndex].clips,
              clickedClip.id,
              clickTime
            );
          });
        }
      } else {
        if (e.target === stage) {
          setSelectedClipId(null);
          setCurrentTime(clickTime);
        }
      }
    },
    [toolMode, pixelsPerSecond, tracks, updateCurrentProject, setSelectedClipId, setCurrentTime]
  );

  const makeSnapFn = useCallback(
    (excludeClipId: string) => (time: number) =>
      doSnapTime(time, tracks, excludeClipId, currentTime),
    [tracks, currentTime]
  );

  const totalDuration = getTotalDuration(tracks);
  const canvasWidth = Math.max(width, (totalDuration + 10) * pixelsPerSecond);
  const canvasHeight = Math.max(height, tracks.length * TRACK_HEIGHT);

  // グリッド線を生成
  const gridLines: { x: number }[] = [];
  if (gridEnabled) {
    const zoom = useTimelineStore.getState().zoom;
    const gridInterval = zoom < 0.5 ? 10 : zoom < 2 ? 5 : 1;
    const totalSeconds = Math.ceil(canvasWidth / pixelsPerSecond);
    for (let s = 0; s <= totalSeconds; s += gridInterval) {
      gridLines.push({ x: s * pixelsPerSecond });
    }
  }

  return (
    <Stage
      width={canvasWidth}
      height={canvasHeight}
      onClick={handleStageClick}
      style={{ cursor: toolMode === "cut" ? "crosshair" : "default" }}
    >
      <Layer>
        {/* Grid lines */}
        {gridLines.map((line, i) => (
          <Line
            key={`grid-${i}`}
            points={[line.x, 0, line.x, canvasHeight]}
            stroke="#ffffff10"
            strokeWidth={1}
            listening={false}
          />
        ))}
        {/* Track background bands */}
        {tracks.map((_, i) => (
          <Rect
            key={`track-bg-${i}`}
            x={0}
            y={i * TRACK_HEIGHT}
            width={canvasWidth}
            height={TRACK_HEIGHT}
            fill={i % 2 === 0 ? "rgba(255,255,255,0.015)" : "rgba(0,0,0,0.04)"}
            listening={false}
          />
        ))}
        {/* Track separator lines */}
        {tracks.map((_, i) => (
          <Line
            key={`track-sep-${i}`}
            points={[0, (i + 1) * TRACK_HEIGHT, canvasWidth, (i + 1) * TRACK_HEIGHT]}
            stroke="rgba(255,255,255,0.06)"
            strokeWidth={1}
            listening={false}
          />
        ))}
        {tracks.map((track, trackIndex) =>
          track.clips.map((clip) => (
            <TimelineClip
              key={clip.id}
              clip={clip}
              media={mediaItems.find((m) => m.id === clip.media_id)}
              pixelsPerSecond={pixelsPerSecond}
              trackHeight={TRACK_HEIGHT}
              trackIndex={trackIndex}
              trackType={track.type}
              isSelected={clip.id === selectedClipId}
              snapEnabled={snapEnabled}
              snapTime={makeSnapFn(clip.id)}
              onSelect={handleSelect}
              onDragEnd={handleDragEnd}
              onTrimEnd={handleTrimEnd}
              totalTracks={tracks.length}
              projectId={currentProject?.id ?? ""}
            />
          ))
        )}
      </Layer>
    </Stage>
  );
}
