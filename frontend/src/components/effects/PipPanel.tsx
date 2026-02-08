"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useTimelineStore, findClipInTracks } from "@/stores/timelineStore";
import { useProjectStore } from "@/stores/projectStore";
import { processPip } from "@/lib/api/process";

const PRESETS = [
  { name: "右下", x: 70, y: 70, width: 25, height: 25 },
  { name: "右上", x: 70, y: 5, width: 25, height: 25 },
  { name: "左下", x: 5, y: 70, width: 25, height: 25 },
  { name: "左上", x: 5, y: 5, width: 25, height: 25 },
];

export function PipPanel() {
  const [enabled, setEnabled] = useState(false);
  const [x, setX] = useState(70);
  const [y, setY] = useState(70);
  const [width, setWidth] = useState(25);
  const [height, setHeight] = useState(25);
  const [opacity, setOpacity] = useState(1);
  const [applying, setApplying] = useState(false);

  const selectedClipId = useTimelineStore((s) => s.selectedClipId);
  const currentProject = useProjectStore((s) => s.currentProject);
  const updateCurrentProject = useProjectStore((s) => s.updateCurrentProject);

  const clip =
    selectedClipId && currentProject
      ? findClipInTracks(currentProject.timeline.tracks, selectedClipId)?.clip
      : null;

  useEffect(() => {
    if (clip?.pip) {
      setEnabled(clip.pip.enabled);
      setX(clip.pip.x);
      setY(clip.pip.y);
      setWidth(clip.pip.width);
      setHeight(clip.pip.height);
      setOpacity(clip.pip.opacity);
    } else {
      setEnabled(false);
      setX(70);
      setY(70);
      setWidth(25);
      setHeight(25);
      setOpacity(1);
    }
  }, [selectedClipId]);

  const handleApply = async () => {
    if (!selectedClipId || !currentProject) return;
    setApplying(true);
    try {
      const pip = { enabled: true, x, y, width, height, opacity };

      await processPip({
        project_id: currentProject.id,
        clip_id: selectedClipId,
        pip,
      });

      setEnabled(true);
      updateCurrentProject((p) => {
        for (const track of p.timeline.tracks) {
          const c = track.clips.find((c) => c.id === selectedClipId);
          if (c) {
            c.pip = pip;
            break;
          }
        }
      });
    } catch (e) {
      console.error("Failed to apply PiP:", e);
    } finally {
      setApplying(false);
    }
  };

  const handleRemove = () => {
    if (!selectedClipId) return;
    setEnabled(false);
    updateCurrentProject((p) => {
      for (const track of p.timeline.tracks) {
        const c = track.clips.find((c) => c.id === selectedClipId);
        if (c) {
          c.pip = undefined;
          break;
        }
      }
    });
  };

  const applyPreset = (preset: (typeof PRESETS)[number]) => {
    setX(preset.x);
    setY(preset.y);
    setWidth(preset.width);
    setHeight(preset.height);
  };

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold">ピクチャー・イン・ピクチャー</h3>

      <div className="space-y-1">
        <Label className="text-xs">プリセット</Label>
        <div className="grid grid-cols-2 gap-1">
          {PRESETS.map((preset) => (
            <Button
              key={preset.name}
              size="sm"
              variant="outline"
              className="h-6 text-xs"
              onClick={() => applyPreset(preset)}
            >
              {preset.name}
            </Button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <Label className="text-xs">X位置 (%)</Label>
          <Input
            type="number"
            value={x}
            onChange={(e) => setX(parseFloat(e.target.value) || 0)}
            className="h-7 text-xs font-mono"
            min={0}
            max={100}
          />
        </div>
        <div>
          <Label className="text-xs">Y位置 (%)</Label>
          <Input
            type="number"
            value={y}
            onChange={(e) => setY(parseFloat(e.target.value) || 0)}
            className="h-7 text-xs font-mono"
            min={0}
            max={100}
          />
        </div>
        <div>
          <Label className="text-xs">幅 (%)</Label>
          <Input
            type="number"
            value={width}
            onChange={(e) => setWidth(parseFloat(e.target.value) || 0)}
            className="h-7 text-xs font-mono"
            min={5}
            max={100}
          />
        </div>
        <div>
          <Label className="text-xs">高さ (%)</Label>
          <Input
            type="number"
            value={height}
            onChange={(e) => setHeight(parseFloat(e.target.value) || 0)}
            className="h-7 text-xs font-mono"
            min={5}
            max={100}
          />
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between">
          <Label className="text-xs">不透明度</Label>
          <span className="text-xs font-mono">{(opacity * 100).toFixed(0)}%</span>
        </div>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={opacity}
          onChange={(e) => setOpacity(parseFloat(e.target.value))}
          className="w-full h-1 accent-primary"
        />
      </div>

      <div className="flex gap-1">
        <Button
          size="sm"
          className="flex-1 h-7 text-xs"
          onClick={handleApply}
          disabled={!selectedClipId || applying}
        >
          {applying ? "適用中..." : "PiPを適用"}
        </Button>
        {enabled && (
          <Button
            size="sm"
            variant="outline"
            className="h-7 text-xs"
            onClick={handleRemove}
          >
            解除
          </Button>
        )}
      </div>
    </div>
  );
}
