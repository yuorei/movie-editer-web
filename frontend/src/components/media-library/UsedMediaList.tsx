"use client";

import { useProjectStore } from "@/stores/projectStore";
import { useMediaStore } from "@/stores/mediaStore";
import { Film, Music, ImageIcon } from "lucide-react";

export function UsedMediaList() {
  const currentProject = useProjectStore((s) => s.currentProject);
  const mediaItems = useMediaStore((s) => s.mediaItems);

  if (!currentProject) return null;

  // Collect all media IDs used in the timeline
  const usedMediaIds = new Set<string>();
  for (const track of currentProject.timeline.tracks) {
    for (const clip of track.clips) {
      usedMediaIds.add(clip.media_id);
    }
  }

  const usedMedia = mediaItems.filter((m) => usedMediaIds.has(m.id));

  if (usedMedia.length === 0) {
    return (
      <div className="p-3">
        <p className="text-xs text-muted-foreground text-center">使用メディアなし</p>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <h3 className="text-xs font-semibold text-muted-foreground px-3 pt-2">使用中のメディア</h3>
      {usedMedia.map((media) => {
        const Icon = media.type === "video" ? Film : media.type === "audio" ? Music : ImageIcon;
        const count = currentProject.timeline.tracks.reduce(
          (sum, track) => sum + track.clips.filter((c) => c.media_id === media.id).length,
          0
        );
        return (
          <div key={media.id} className="flex items-center gap-2 px-3 py-1 text-xs hover:bg-muted/50">
            <Icon className="w-3 h-3 text-muted-foreground" />
            <span className="flex-1 truncate">{media.name}</span>
            <span className="text-muted-foreground">{count}x</span>
          </div>
        );
      })}
    </div>
  );
}
