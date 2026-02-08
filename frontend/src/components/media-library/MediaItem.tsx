"use client";

import { MediaItem as MediaItemType } from "@/types/media";
import { getMediaThumbnailUrl } from "@/lib/api/media";
import { useProjectStore } from "@/stores/projectStore";
import { useTimelineStore, addClipToTimeline, addVideoClipWithAudio } from "@/stores/timelineStore";
import { Film, Music, ImageIcon } from "lucide-react";

interface Props {
  media: MediaItemType;
}

export function MediaItem({ media }: Props) {
  const currentProject = useProjectStore((s) => s.currentProject);
  const updateCurrentProject = useProjectStore((s) => s.updateCurrentProject);
  const setSelectedClipId = useTimelineStore((s) => s.setSelectedClipId);

  const handleAddToTimeline = () => {
    if (!currentProject) return;
    updateCurrentProject((p) => {
      if (p.timeline.tracks.length > 0) {
        if (media.type === "video") {
          // 動画の場合: 映像(volume=0)と音声(volume=1)を自動分離
          const lastClip = p.timeline.tracks[0].clips[p.timeline.tracks[0].clips.length - 1];
          const start = lastClip ? lastClip.end : 0;
          const clipId = addVideoClipWithAudio(p.timeline.tracks, 0, media.id, media.duration, start);
          setSelectedClipId(clipId);
        } else {
          // 音声・画像の場合: 従来通り単一クリップ追加
          p.timeline.tracks[0].clips = addClipToTimeline(
            p.timeline.tracks[0].clips,
            media.id,
            media.duration
          );
          const lastClip = p.timeline.tracks[0].clips[p.timeline.tracks[0].clips.length - 1];
          setSelectedClipId(lastClip.id);
        }
      }
    });
  };

  const thumbnailUrl = currentProject
    ? getMediaThumbnailUrl(media.id, currentProject.id)
    : "";

  const Icon = media.type === "video" ? Film : media.type === "audio" ? Music : ImageIcon;

  const formatDuration = (d: number) => {
    const m = Math.floor(d / 60);
    const s = Math.floor(d % 60);
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData(
      "application/x-media-item",
      JSON.stringify({ id: media.id, type: media.type, duration: media.duration })
    );
    e.dataTransfer.effectAllowed = "copy";
  };

  return (
    <div
      className="group rounded-md overflow-hidden border border-border hover:border-primary/50 cursor-pointer transition-colors"
      onClick={handleAddToTimeline}
      draggable
      onDragStart={handleDragStart}
      title="クリックまたはドラッグでタイムラインに追加"
    >
      <div className="aspect-video bg-muted flex items-center justify-center relative">
        {media.type !== "audio" && thumbnailUrl ? (
          <img
            src={thumbnailUrl}
            alt={media.name}
            className="w-full h-full object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = "none";
            }}
          />
        ) : null}
        <Icon className="w-8 h-8 text-muted-foreground absolute" />
      </div>
      <div className="p-2">
        <p className="text-xs truncate">{media.name}</p>
        {media.duration > 0 && (
          <p className="text-xs text-muted-foreground">{formatDuration(media.duration)}</p>
        )}
      </div>
    </div>
  );
}
