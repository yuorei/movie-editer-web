"use client";

import { useTimelineStore, findClipInTracks } from "@/stores/timelineStore";
import { useProjectStore } from "@/stores/projectStore";

const BLEND_MODES = [
  { value: "normal", label: "通常" },
  { value: "multiply", label: "乗算" },
  { value: "screen", label: "スクリーン" },
  { value: "overlay", label: "オーバーレイ" },
  { value: "darken", label: "暗く" },
  { value: "lighten", label: "明るく" },
  { value: "color-dodge", label: "覆い焼きカラー" },
  { value: "color-burn", label: "焼き込みカラー" },
  { value: "hard-light", label: "ハードライト" },
  { value: "soft-light", label: "ソフトライト" },
  { value: "difference", label: "差の絶対値" },
  { value: "exclusion", label: "除外" },
];

export function BlendModeSelector() {
  const selectedClipId = useTimelineStore((s) => s.selectedClipId);
  const currentProject = useProjectStore((s) => s.currentProject);
  const updateCurrentProject = useProjectStore((s) => s.updateCurrentProject);

  const result = selectedClipId && currentProject
    ? findClipInTracks(currentProject.timeline.tracks, selectedClipId)
    : null;
  const clip = result?.clip ?? null;

  if (!clip) return null;

  const handleChange = (mode: string) => {
    if (!selectedClipId) return;
    updateCurrentProject((p) => {
      for (const track of p.timeline.tracks) {
        const c = track.clips.find((c) => c.id === selectedClipId);
        if (c) {
          c.blend_mode = mode;
          break;
        }
      }
    });
  };

  return (
    <div className="space-y-1">
      <label className="text-xs text-muted-foreground">ブレンドモード</label>
      <select
        value={clip.blend_mode ?? "normal"}
        onChange={(e) => handleChange(e.target.value)}
        className="w-full h-8 text-xs border border-border rounded-md px-2 bg-background"
      >
        {BLEND_MODES.map(({ value, label }) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
    </div>
  );
}
