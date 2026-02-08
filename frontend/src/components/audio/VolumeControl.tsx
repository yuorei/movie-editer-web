"use client";

import { useTimelineStore, findClipInTracks } from "@/stores/timelineStore";
import { useProjectStore } from "@/stores/projectStore";
import { Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";

export function VolumeControl() {
  const selectedClipId = useTimelineStore((s) => s.selectedClipId);
  const currentProject = useProjectStore((s) => s.currentProject);
  const updateCurrentProject = useProjectStore((s) => s.updateCurrentProject);

  const result = selectedClipId && currentProject
    ? findClipInTracks(currentProject.timeline.tracks, selectedClipId)
    : null;
  const clip = result?.clip ?? null;

  if (!clip) return null;

  const volume = clip.volume ?? 1;
  const isMuted = volume === 0;

  const handleVolumeChange = (newVolume: number) => {
    if (!selectedClipId) return;
    updateCurrentProject((p) => {
      for (const track of p.timeline.tracks) {
        const c = track.clips.find((c) => c.id === selectedClipId);
        if (c) {
          c.volume = newVolume;
          break;
        }
      }
    });
  };

  const toggleMute = () => {
    handleVolumeChange(isMuted ? 1 : 0);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={toggleMute}>
          {isMuted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
        </Button>
        <input
          type="range"
          min={0}
          max={2}
          step={0.01}
          value={volume}
          onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
          className="flex-1 h-1 accent-primary"
        />
        <span className="text-xs font-mono w-10 text-right">{Math.round(volume * 100)}%</span>
      </div>
    </div>
  );
}
