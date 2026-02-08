"use client";

import { useState } from "react";
import { useTimelineStore, findClipInTracks } from "@/stores/timelineStore";
import { useProjectStore } from "@/stores/projectStore";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { generateId } from "@/lib/utils";
import { Effect } from "@/types/timeline";

export function ChromaKeyPanel() {
  const selectedClipId = useTimelineStore((s) => s.selectedClipId);
  const currentProject = useProjectStore((s) => s.currentProject);
  const updateCurrentProject = useProjectStore((s) => s.updateCurrentProject);

  const [color, setColor] = useState("#00ff00");
  const [similarity, setSimilarity] = useState(0.3);
  const [blend, setBlend] = useState(0.1);

  const result = selectedClipId && currentProject
    ? findClipInTracks(currentProject.timeline.tracks, selectedClipId)
    : null;
  const clip = result?.clip ?? null;

  if (!clip) {
    return (
      <div className="p-3">
        <p className="text-xs text-muted-foreground text-center">クリップを選択してください</p>
      </div>
    );
  }

  const handleApply = () => {
    if (!selectedClipId) return;
    const effect: Effect = {
      id: generateId(),
      type: "chromakey",
      enabled: true,
      parameters: { color, similarity, blend },
    };
    updateCurrentProject((p) => {
      for (const track of p.timeline.tracks) {
        const c = track.clips.find((c) => c.id === selectedClipId);
        if (c) {
          if (!c.effects) c.effects = [];
          c.effects.push(effect);
          break;
        }
      }
    });
  };

  return (
    <div className="space-y-3 p-3">
      <h3 className="text-sm font-semibold">クロマキー</h3>
      <div>
        <Label className="text-xs">キーカラー</Label>
        <input
          type="color"
          value={color}
          onChange={(e) => setColor(e.target.value)}
          className="w-full h-8 rounded border border-border"
        />
      </div>
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <Label className="text-xs">類似度</Label>
          <span className="text-xs font-mono">{similarity.toFixed(2)}</span>
        </div>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={similarity}
          onChange={(e) => setSimilarity(parseFloat(e.target.value))}
          className="w-full h-1 accent-primary"
        />
      </div>
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <Label className="text-xs">ブレンド</Label>
          <span className="text-xs font-mono">{blend.toFixed(2)}</span>
        </div>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={blend}
          onChange={(e) => setBlend(parseFloat(e.target.value))}
          className="w-full h-1 accent-primary"
        />
      </div>
      <Button size="sm" className="w-full h-7 text-xs" onClick={handleApply}>
        適用
      </Button>
    </div>
  );
}
