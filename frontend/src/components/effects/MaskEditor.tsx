"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useTimelineStore, findClipInTracks } from "@/stores/timelineStore";
import { useProjectStore } from "@/stores/projectStore";
import { processMask } from "@/lib/api/process";

export function MaskEditor() {
  const [maskType, setMaskType] = useState<"rectangle" | "ellipse">("rectangle");
  const [x, setX] = useState(0);
  const [y, setY] = useState(0);
  const [width, setWidth] = useState(400);
  const [height, setHeight] = useState(300);
  const [feather, setFeather] = useState(0);
  const [invert, setInvert] = useState(false);
  const [applying, setApplying] = useState(false);

  const selectedClipId = useTimelineStore((s) => s.selectedClipId);
  const currentProject = useProjectStore((s) => s.currentProject);
  const updateCurrentProject = useProjectStore((s) => s.updateCurrentProject);

  const clip =
    selectedClipId && currentProject
      ? findClipInTracks(currentProject.timeline.tracks, selectedClipId)?.clip
      : null;

  useEffect(() => {
    if (clip?.mask) {
      setMaskType(clip.mask.type);
      setX(clip.mask.x);
      setY(clip.mask.y);
      setWidth(clip.mask.width);
      setHeight(clip.mask.height);
      setFeather(clip.mask.feather);
      setInvert(clip.mask.invert);
    } else {
      setMaskType("rectangle");
      setX(0);
      setY(0);
      setWidth(400);
      setHeight(300);
      setFeather(0);
      setInvert(false);
    }
  }, [selectedClipId]);

  const handleApply = async () => {
    if (!selectedClipId || !currentProject) return;
    setApplying(true);
    try {
      const mask = { type: maskType, x, y, width, height, feather, invert };

      await processMask({
        project_id: currentProject.id,
        clip_id: selectedClipId,
        mask,
      });

      updateCurrentProject((p) => {
        for (const track of p.timeline.tracks) {
          const c = track.clips.find((c) => c.id === selectedClipId);
          if (c) {
            c.mask = mask;
            break;
          }
        }
      });
    } catch (e) {
      console.error("Failed to apply mask:", e);
    } finally {
      setApplying(false);
    }
  };

  const handleRemove = () => {
    if (!selectedClipId) return;
    updateCurrentProject((p) => {
      for (const track of p.timeline.tracks) {
        const c = track.clips.find((c) => c.id === selectedClipId);
        if (c) {
          c.mask = undefined;
          break;
        }
      }
    });
  };

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold">マスク</h3>

      <div className="space-y-1">
        <Label className="text-xs">形状</Label>
        <div className="flex gap-1">
          <Button
            size="sm"
            variant={maskType === "rectangle" ? "default" : "outline"}
            className="h-6 text-xs flex-1"
            onClick={() => setMaskType("rectangle")}
          >
            矩形
          </Button>
          <Button
            size="sm"
            variant={maskType === "ellipse" ? "default" : "outline"}
            className="h-6 text-xs flex-1"
            onClick={() => setMaskType("ellipse")}
          >
            楕円
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <Label className="text-xs">X</Label>
          <Input
            type="number"
            value={x}
            onChange={(e) => setX(parseFloat(e.target.value) || 0)}
            className="h-7 text-xs font-mono"
          />
        </div>
        <div>
          <Label className="text-xs">Y</Label>
          <Input
            type="number"
            value={y}
            onChange={(e) => setY(parseFloat(e.target.value) || 0)}
            className="h-7 text-xs font-mono"
          />
        </div>
        <div>
          <Label className="text-xs">幅</Label>
          <Input
            type="number"
            value={width}
            onChange={(e) => setWidth(parseFloat(e.target.value) || 0)}
            className="h-7 text-xs font-mono"
          />
        </div>
        <div>
          <Label className="text-xs">高さ</Label>
          <Input
            type="number"
            value={height}
            onChange={(e) => setHeight(parseFloat(e.target.value) || 0)}
            className="h-7 text-xs font-mono"
          />
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between">
          <Label className="text-xs">フェザー</Label>
          <span className="text-xs font-mono">{feather}px</span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={feather}
          onChange={(e) => setFeather(parseInt(e.target.value))}
          className="w-full h-1 accent-primary"
        />
      </div>

      <label className="flex items-center gap-2 text-xs cursor-pointer">
        <input
          type="checkbox"
          checked={invert}
          onChange={(e) => setInvert(e.target.checked)}
          className="accent-primary"
        />
        マスクを反転
      </label>

      <div className="flex gap-1">
        <Button
          size="sm"
          className="flex-1 h-7 text-xs"
          onClick={handleApply}
          disabled={!selectedClipId || applying}
        >
          {applying ? "適用中..." : "マスクを適用"}
        </Button>
        {clip?.mask && (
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
