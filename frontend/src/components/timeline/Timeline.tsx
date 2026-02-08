"use client";

import { useRef, useState, useEffect, useCallback } from "react";
import dynamic from "next/dynamic";
import { TimeRuler } from "./TimeRuler";
import { PlayHead } from "./PlayHead";
import { TrackHeader } from "./TrackHeader";
import { useTimelineStore, addVideoClipWithAudio } from "@/stores/timelineStore";
import { useProjectStore } from "@/stores/projectStore";
import { useMediaStore } from "@/stores/mediaStore";
import { Button } from "@/components/ui/button";
import { ZoomIn, ZoomOut, Plus, Type } from "lucide-react";
import { generateId } from "@/lib/utils";

const TimelineCanvas = dynamic(
  () => import("./TimelineCanvas").then((mod) => ({ default: mod.TimelineCanvas })),
  { ssr: false }
);

export function Timeline() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(800);
  const { zoom, setZoom, setCurrentTime, pixelsPerSecond } = useTimelineStore();
  const currentProject = useProjectStore((s) => s.currentProject);
  const updateCurrentProject = useProjectStore((s) => s.updateCurrentProject);

  const mediaItems = useMediaStore((s) => s.mediaItems);
  const setSelectedClipId = useTimelineStore((s) => s.setSelectedClipId);

  const tracks = currentProject?.timeline.tracks ?? [];
  const [isDragOver, setIsDragOver] = useState(false);

  // 既存プロジェクトのトラックデータを正規化（不完全なデータの補完・デフォルトトラック追加）
  useEffect(() => {
    if (!currentProject) return;
    const t = currentProject.timeline.tracks;
    let needsUpdate = false;

    // トラックがない場合はデフォルトトラックを追加
    if (t.length === 0) {
      needsUpdate = true;
    }

    // 既存トラックにname/muted/soloが欠落していないかチェック
    for (const track of t) {
      if (!track.name || track.muted === undefined || track.solo === undefined) {
        needsUpdate = true;
        break;
      }
    }

    if (needsUpdate) {
      updateCurrentProject((p) => {
        // 既存トラックの不足フィールドを補完
        for (let i = 0; i < p.timeline.tracks.length; i++) {
          const track = p.timeline.tracks[i];
          if (!track.name) {
            track.name = `トラック ${i + 1}`;
          }
          if (track.muted === undefined) track.muted = false;
          if (track.solo === undefined) track.solo = false;
        }

        // デフォルトトラックが存在しない場合に追加
        if (p.timeline.tracks.length === 0) {
          p.timeline.tracks.push(
            { id: generateId(), name: "トラック 1", clips: [], muted: false, solo: false },
            { id: generateId(), name: "トラック 2", clips: [], muted: false, solo: false },
            { id: generateId(), name: "トラック 3", clips: [], muted: false, solo: false },
          );
        }
      });
    }
  }, [currentProject?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleDragOver = useCallback((e: React.DragEvent) => {
    if (e.dataTransfer.types.includes("application/x-media-item")) {
      e.preventDefault();
      e.dataTransfer.dropEffect = "copy";
      setIsDragOver(true);
    }
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);

      const raw = e.dataTransfer.getData("application/x-media-item");
      if (!raw || !currentProject) return;

      const { id: mediaId, type: mediaType, duration } = JSON.parse(raw) as {
        id: string;
        type: string;
        duration: number;
      };

      const media = mediaItems.find((m) => m.id === mediaId);
      if (!media) return;

      // タイムラインコンテンツ領域からの相対位置を計算
      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - rect.left + (containerRef.current?.scrollLeft ?? 0);
      const y = e.clientY - rect.top + (containerRef.current?.scrollTop ?? 0);

      // ルーラー分の高さ(24px)を差し引いてトラックインデックスを算出
      const RULER_HEIGHT = 24;
      const trackIndex = Math.floor(Math.max(0, y - RULER_HEIGHT) / TRACK_HEIGHT);

      const dropTime = Math.max(0, x / pixelsPerSecond);

      updateCurrentProject((p) => {
        // トラックが存在しなければ自動作成
        while (p.timeline.tracks.length <= trackIndex) {
          const count = p.timeline.tracks.length + 1;
          p.timeline.tracks.push({
            id: generateId(),
            name: `トラック ${count}`,
            clips: [],
            muted: false,
            solo: false,
          });
        }

        if (mediaType === "video") {
          // 動画の場合: 映像(volume=0)と音声(volume=1)を自動分離
          const clipId = addVideoClipWithAudio(p.timeline.tracks, trackIndex, mediaId, duration, dropTime);
          setSelectedClipId(clipId);
        } else {
          // 音声・画像の場合: 従来通り単一クリップ追加
          const track = p.timeline.tracks[trackIndex];
          const clipId = generateId();
          track.clips.push({
            id: clipId,
            media_id: mediaId,
            track_id: track.id,
            start: dropTime,
            end: dropTime + duration,
            trim_start: 0,
            trim_end: duration,
            volume: 1,
            speed: 1,
            fade_in: 0,
            fade_out: 0,
          });
          setSelectedClipId(clipId);
        }
      });
    },
    [currentProject, mediaItems, pixelsPerSecond, updateCurrentProject, setSelectedClipId]
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerWidth(entry.contentRect.width);
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const handleRulerClick = (e: React.MouseEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left + (containerRef.current?.scrollLeft ?? 0);
    setCurrentTime(x / pixelsPerSecond);
  };

  const handleAddTrack = () => {
    updateCurrentProject((p) => {
      const count = p.timeline.tracks.length + 1;
      p.timeline.tracks.push({
        id: generateId(),
        name: `トラック ${count}`,
        clips: [],
        muted: false,
        solo: false,
      });
    });
  };

  const handleAddTextClip = useCallback(() => {
    if (!currentProject) return;
    const { currentTime } = useTimelineStore.getState();
    const duration = 5; // デフォルト5秒

    updateCurrentProject((p) => {
      // 空きトラック（クリップなし）を探す。なければ新規トラック追加
      let trackIdx = p.timeline.tracks.findIndex((t) => t.clips.length === 0);
      if (trackIdx === -1) {
        const count = p.timeline.tracks.length + 1;
        p.timeline.tracks.push({
          id: generateId(),
          name: `トラック ${count}`,
          clips: [],
          muted: false,
          solo: false,
        });
        trackIdx = p.timeline.tracks.length - 1;
      }

      const clipId = generateId();
      p.timeline.tracks[trackIdx].clips.push({
        id: clipId,
        media_id: "",
        track_id: p.timeline.tracks[trackIdx].id,
        start: currentTime,
        end: currentTime + duration,
        trim_start: 0,
        trim_end: duration,
        volume: 1,
        speed: 1,
        fade_in: 0,
        fade_out: 0,
        text_overlays: [
          {
            id: generateId(),
            text: "テキスト",
            font_family: "Arial",
            font_size: 48,
            color: "#ffffff",
            x: 50,
            y: 50,
            start_time: 0,
            end_time: duration,
            bold: false,
            italic: false,
          },
        ],
      });
      setSelectedClipId(clipId);
    });
  }, [currentProject, updateCurrentProject, setSelectedClipId]);

  const handleToggleMute = (trackId: string) => {
    updateCurrentProject((p) => {
      const track = p.timeline.tracks.find((t) => t.id === trackId);
      if (track) track.muted = !track.muted;
    });
  };

  const handleToggleSolo = (trackId: string) => {
    updateCurrentProject((p) => {
      const track = p.timeline.tracks.find((t) => t.id === trackId);
      if (track) track.solo = !track.solo;
    });
  };

  const TRACK_HEIGHT = 60;
  const totalHeight = Math.max(TRACK_HEIGHT, tracks.length * TRACK_HEIGHT) + 24;

  return (
    <div className="flex flex-col h-full bg-muted/50">
      <div className="flex items-center gap-2 px-3 py-1 border-b border-border">
        <span className="text-xs text-muted-foreground mr-2">タイムライン</span>
        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setZoom(zoom - 0.25)}>
          <ZoomOut className="w-3 h-3" />
        </Button>
        <span className="text-xs font-mono w-12 text-center">{(zoom * 100).toFixed(0)}%</span>
        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setZoom(zoom + 0.25)}>
          <ZoomIn className="w-3 h-3" />
        </Button>
        <div className="w-px h-4 bg-border mx-1" />
        <Button variant="ghost" size="sm" className="h-6 text-xs" onClick={handleAddTrack}>
          <Plus className="w-3 h-3 mr-1" />トラック
        </Button>
        <div className="w-px h-4 bg-border mx-1" />
        <Button variant="ghost" size="sm" className="h-6 text-xs" onClick={handleAddTextClip} title="テキストクリップを追加">
          <Type className="w-3 h-3 mr-1" />テキスト
        </Button>
      </div>
      <div className="flex flex-1 overflow-hidden">
        {/* Track headers */}
        <div className="w-[120px] min-w-[120px] border-r border-border overflow-y-auto">
          <div className="h-[24px] border-b border-border" />
          {tracks.map((track, index) => (
            <TrackHeader
              key={track.id}
              track={track}
              trackIndex={index}
              onToggleMute={handleToggleMute}
              onToggleSolo={handleToggleSolo}
            />
          ))}
        </div>
        {/* Timeline content */}
        <div
          ref={containerRef}
          className={`flex-1 overflow-x-auto overflow-y-auto relative transition-colors ${
            isDragOver ? "bg-primary/10 ring-2 ring-inset ring-primary/30" : ""
          }`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <div onClick={handleRulerClick} className="cursor-pointer sticky top-0 z-10">
            <TimeRuler width={Math.max(containerWidth, 2000)} />
          </div>
          <div className="relative">
            <TimelineCanvas width={containerWidth} height={tracks.length * TRACK_HEIGHT} />
            <PlayHead height={totalHeight} />
          </div>
        </div>
      </div>
    </div>
  );
}
