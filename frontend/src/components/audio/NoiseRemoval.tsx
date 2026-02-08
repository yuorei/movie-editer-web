"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useTimelineStore, findClipInTracks } from "@/stores/timelineStore";
import { useProjectStore } from "@/stores/projectStore";
import { processNoiseRemoval } from "@/lib/api/process";

export function NoiseRemoval() {
  const [strength, setStrength] = useState(0.5);
  const [applying, setApplying] = useState(false);

  const selectedClipId = useTimelineStore((s) => s.selectedClipId);
  const currentProject = useProjectStore((s) => s.currentProject);
  const updateCurrentProject = useProjectStore((s) => s.updateCurrentProject);

  const clip =
    selectedClipId && currentProject
      ? findClipInTracks(currentProject.timeline.tracks, selectedClipId)?.clip
      : null;

  useEffect(() => {
    if (clip?.noise_removal && clip.noise_removal > 0) {
      setStrength(clip.noise_removal);
    } else {
      setStrength(0.5);
    }
  }, [selectedClipId]);

  const handleApply = async () => {
    if (!selectedClipId || !currentProject) return;
    setApplying(true);
    try {
      await processNoiseRemoval({
        project_id: currentProject.id,
        clip_id: selectedClipId,
        strength,
      });

      updateCurrentProject((p) => {
        for (const track of p.timeline.tracks) {
          const c = track.clips.find((c) => c.id === selectedClipId);
          if (c) {
            c.noise_removal = strength;
            break;
          }
        }
      });
    } catch (e) {
      console.error("Failed to apply noise removal:", e);
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold">ノイズ除去</h3>
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <Label className="text-xs">強度</Label>
          <span className="text-xs font-mono">{(strength * 100).toFixed(0)}%</span>
        </div>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={strength}
          onChange={(e) => setStrength(parseFloat(e.target.value))}
          className="w-full h-1 accent-primary"
        />
      </div>
      <Button
        size="sm"
        className="w-full h-7 text-xs"
        onClick={handleApply}
        disabled={!selectedClipId || applying}
      >
        {applying ? "適用中..." : "ノイズ除去を適用"}
      </Button>
    </div>
  );
}
