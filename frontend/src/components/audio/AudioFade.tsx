"use client";

import { useTimelineStore, findClipInTracks } from "@/stores/timelineStore";
import { useProjectStore } from "@/stores/projectStore";
import { Label } from "@/components/ui/label";

export function AudioFade() {
  const selectedClipId = useTimelineStore((s) => s.selectedClipId);
  const currentProject = useProjectStore((s) => s.currentProject);
  const updateCurrentProject = useProjectStore((s) => s.updateCurrentProject);

  const result = selectedClipId && currentProject
    ? findClipInTracks(currentProject.timeline.tracks, selectedClipId)
    : null;
  const clip = result?.clip ?? null;

  if (!clip) return null;

  const handleFadeChange = (type: "fade_in" | "fade_out", value: number) => {
    if (!selectedClipId) return;
    updateCurrentProject((p) => {
      for (const track of p.timeline.tracks) {
        const c = track.clips.find((c) => c.id === selectedClipId);
        if (c) {
          c[type] = value;
          break;
        }
      }
    });
  };

  return (
    <div className="space-y-2">
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <Label className="text-xs">フェードイン</Label>
          <span className="text-xs font-mono">{(clip.fade_in ?? 0).toFixed(1)}s</span>
        </div>
        <input
          type="range"
          min={0}
          max={5}
          step={0.1}
          value={clip.fade_in ?? 0}
          onChange={(e) => handleFadeChange("fade_in", parseFloat(e.target.value))}
          className="w-full h-1 accent-primary"
        />
      </div>
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <Label className="text-xs">フェードアウト</Label>
          <span className="text-xs font-mono">{(clip.fade_out ?? 0).toFixed(1)}s</span>
        </div>
        <input
          type="range"
          min={0}
          max={5}
          step={0.1}
          value={clip.fade_out ?? 0}
          onChange={(e) => handleFadeChange("fade_out", parseFloat(e.target.value))}
          className="w-full h-1 accent-primary"
        />
      </div>
    </div>
  );
}
