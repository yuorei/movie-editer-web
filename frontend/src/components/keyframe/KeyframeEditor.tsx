"use client";

import { useTimelineStore, findClipInTracks } from "@/stores/timelineStore";
import { useProjectStore } from "@/stores/projectStore";
import { Keyframe, EasingType } from "@/types/timeline";
import { KeyframePoint } from "./KeyframePoint";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { generateId } from "@/lib/utils";
import { getKeyframeProperties } from "@/lib/interpolate";

const PROPERTIES = [
  { value: "opacity", label: "不透明度" },
  { value: "x", label: "X位置" },
  { value: "y", label: "Y位置" },
  { value: "scale", label: "スケール" },
  { value: "rotation", label: "回転" },
];

export function KeyframeEditor() {
  const selectedClipId = useTimelineStore((s) => s.selectedClipId);
  const currentTime = useTimelineStore((s) => s.currentTime);
  const currentProject = useProjectStore((s) => s.currentProject);
  const updateCurrentProject = useProjectStore((s) => s.updateCurrentProject);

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

  const keyframes = clip.keyframes ?? [];
  const properties = getKeyframeProperties(keyframes);

  const handleAddKeyframe = (property: string) => {
    if (!selectedClipId) return;
    const relativeTime = currentTime - clip.start;
    const kf: Keyframe = {
      id: generateId(),
      time: relativeTime,
      property,
      value: property === "opacity" ? 1 : property === "scale" ? 1 : 0,
      easing: "linear",
    };

    updateCurrentProject((p) => {
      for (const track of p.timeline.tracks) {
        const c = track.clips.find((c) => c.id === selectedClipId);
        if (c) {
          if (!c.keyframes) c.keyframes = [];
          c.keyframes.push(kf);
          break;
        }
      }
    });
  };

  const handleUpdateKeyframe = (kfId: string, updates: Partial<Keyframe>) => {
    if (!selectedClipId) return;
    updateCurrentProject((p) => {
      for (const track of p.timeline.tracks) {
        const c = track.clips.find((c) => c.id === selectedClipId);
        if (c && c.keyframes) {
          const kf = c.keyframes.find((k) => k.id === kfId);
          if (kf) {
            if (updates.value !== undefined) kf.value = updates.value;
            if (updates.easing !== undefined) kf.easing = updates.easing;
            if (updates.time !== undefined) kf.time = updates.time;
          }
          break;
        }
      }
    });
  };

  const handleDeleteKeyframe = (kfId: string) => {
    if (!selectedClipId) return;
    updateCurrentProject((p) => {
      for (const track of p.timeline.tracks) {
        const c = track.clips.find((c) => c.id === selectedClipId);
        if (c && c.keyframes) {
          c.keyframes = c.keyframes.filter((k) => k.id !== kfId);
          break;
        }
      }
    });
  };

  const clipDuration = clip.end - clip.start;

  return (
    <div className="space-y-3 p-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">キーフレーム</h3>
      </div>

      {PROPERTIES.map(({ value: prop, label }) => {
        const propKfs = keyframes.filter((kf) => kf.property === prop);

        return (
          <div key={prop} className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">{label}</span>
              <Button
                variant="ghost"
                size="icon"
                className="h-5 w-5"
                onClick={() => handleAddKeyframe(prop)}
                title="キーフレームを追加"
              >
                <Plus className="w-3 h-3" />
              </Button>
            </div>
            {/* Keyframe timeline bar */}
            <div className="relative h-6 bg-muted rounded-sm">
              {propKfs.map((kf) => (
                <KeyframePoint
                  key={kf.id}
                  keyframe={kf}
                  clipDuration={clipDuration}
                  onUpdate={(updates) => handleUpdateKeyframe(kf.id, updates)}
                  onDelete={() => handleDeleteKeyframe(kf.id)}
                />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
