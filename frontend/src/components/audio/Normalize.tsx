"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useTimelineStore, findClipInTracks } from "@/stores/timelineStore";
import { useProjectStore } from "@/stores/projectStore";
import { processNormalize } from "@/lib/api/process";

export function Normalize() {
  const [targetLevel, setTargetLevel] = useState(-3);
  const [applying, setApplying] = useState(false);

  const selectedClipId = useTimelineStore((s) => s.selectedClipId);
  const currentProject = useProjectStore((s) => s.currentProject);
  const updateCurrentProject = useProjectStore((s) => s.updateCurrentProject);

  const clip =
    selectedClipId && currentProject
      ? findClipInTracks(currentProject.timeline.tracks, selectedClipId)?.clip
      : null;

  useEffect(() => {
    if (clip?.normalize_level && clip.normalize_level !== 0) {
      setTargetLevel(clip.normalize_level);
    } else {
      setTargetLevel(-3);
    }
  }, [selectedClipId]);

  const handleApply = async () => {
    if (!selectedClipId || !currentProject) return;
    setApplying(true);
    try {
      await processNormalize({
        project_id: currentProject.id,
        clip_id: selectedClipId,
        target_level: targetLevel,
      });

      updateCurrentProject((p) => {
        for (const track of p.timeline.tracks) {
          const c = track.clips.find((c) => c.id === selectedClipId);
          if (c) {
            c.normalize_level = targetLevel;
            break;
          }
        }
      });
    } catch (e) {
      console.error("Failed to apply normalize:", e);
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold">音声正規化</h3>
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <Label className="text-xs">目標レベル</Label>
          <span className="text-xs font-mono">{targetLevel}dB</span>
        </div>
        <input
          type="range"
          min={-20}
          max={0}
          step={0.5}
          value={targetLevel}
          onChange={(e) => setTargetLevel(parseFloat(e.target.value))}
          className="w-full h-1 accent-primary"
        />
      </div>
      <Button
        size="sm"
        className="w-full h-7 text-xs"
        onClick={handleApply}
        disabled={!selectedClipId || applying}
      >
        {applying ? "適用中..." : "正規化を適用"}
      </Button>
    </div>
  );
}
