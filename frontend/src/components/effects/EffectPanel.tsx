"use client";

import { useTimelineStore, findClipInTracks } from "@/stores/timelineStore";
import { useProjectStore } from "@/stores/projectStore";
import { Effect, EffectType } from "@/types/timeline";
import { EffectSelector } from "./EffectSelector";
import { Button } from "@/components/ui/button";
import { Trash2, Eye, EyeOff } from "lucide-react";
import { generateId } from "@/lib/utils";

const EFFECT_PARAMS: Record<EffectType, { label: string; params: { key: string; label: string; min: number; max: number; step: number; default: number }[] }> = {
  brightness: { label: "明るさ", params: [{ key: "value", label: "値", min: -1, max: 1, step: 0.05, default: 0 }] },
  contrast: { label: "コントラスト", params: [{ key: "value", label: "値", min: 0, max: 3, step: 0.1, default: 1 }] },
  saturation: { label: "彩度", params: [{ key: "value", label: "値", min: 0, max: 3, step: 0.1, default: 1 }] },
  sepia: { label: "セピア", params: [] },
  monochrome: { label: "モノクロ", params: [] },
  blur: { label: "ぼかし", params: [{ key: "value", label: "強度", min: 1, max: 20, step: 1, default: 5 }] },
  rotate: { label: "回転", params: [{ key: "angle", label: "角度", min: 0, max: 360, step: 1, default: 0 }] },
  crop: {
    label: "クロップ",
    params: [
      { key: "x", label: "X (%)", min: 0, max: 50, step: 1, default: 0 },
      { key: "y", label: "Y (%)", min: 0, max: 50, step: 1, default: 0 },
      { key: "width", label: "幅 (%)", min: 10, max: 100, step: 1, default: 100 },
      { key: "height", label: "高さ (%)", min: 10, max: 100, step: 1, default: 100 },
    ],
  },
  chromakey: { label: "クロマキー", params: [] },
};

export function EffectPanel() {
  const selectedClipId = useTimelineStore((s) => s.selectedClipId);
  const currentProject = useProjectStore((s) => s.currentProject);
  const updateCurrentProject = useProjectStore((s) => s.updateCurrentProject);

  const result = selectedClipId && currentProject
    ? findClipInTracks(currentProject.timeline.tracks, selectedClipId)
    : null;
  const clip = result?.clip ?? null;

  const handleAddEffect = (type: EffectType) => {
    if (!selectedClipId) return;
    const effectDef = EFFECT_PARAMS[type];
    const params: Record<string, number | string | boolean> = {};
    for (const p of effectDef.params) {
      params[p.key] = p.default;
    }
    const effect: Effect = {
      id: generateId(),
      type,
      parameters: params,
      enabled: true,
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

  const handleRemoveEffect = (effectId: string) => {
    if (!selectedClipId) return;
    updateCurrentProject((p) => {
      for (const track of p.timeline.tracks) {
        const c = track.clips.find((c) => c.id === selectedClipId);
        if (c && c.effects) {
          c.effects = c.effects.filter((e) => e.id !== effectId);
          break;
        }
      }
    });
  };

  const handleUpdateParam = (effectId: string, key: string, value: number) => {
    if (!selectedClipId) return;
    updateCurrentProject((p) => {
      for (const track of p.timeline.tracks) {
        const c = track.clips.find((c) => c.id === selectedClipId);
        if (c && c.effects) {
          const effect = c.effects.find((e) => e.id === effectId);
          if (effect) {
            effect.parameters[key] = value;
          }
          break;
        }
      }
    });
  };

  const handleToggleEffect = (effectId: string) => {
    if (!selectedClipId) return;
    updateCurrentProject((p) => {
      for (const track of p.timeline.tracks) {
        const c = track.clips.find((c) => c.id === selectedClipId);
        if (c && c.effects) {
          const effect = c.effects.find((e) => e.id === effectId);
          if (effect) {
            effect.enabled = !effect.enabled;
          }
          break;
        }
      }
    });
  };

  if (!clip) {
    return (
      <div className="p-3">
        <p className="text-xs text-muted-foreground text-center">クリップを選択してください</p>
      </div>
    );
  }

  return (
    <div className="space-y-3 p-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">エフェクト</h3>
        <EffectSelector onSelect={handleAddEffect} />
      </div>
      {(clip.effects ?? []).map((effect) => {
        const def = EFFECT_PARAMS[effect.type];
        return (
          <div key={effect.id} className={`border rounded-md p-2 space-y-2 ${effect.enabled ? "border-border" : "border-border/50 opacity-50"}`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium">{def?.label ?? effect.type}</span>
              <div className="flex items-center gap-0.5">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-5 w-5"
                  onClick={() => handleToggleEffect(effect.id)}
                  title={effect.enabled ? "エフェクトを無効化" : "エフェクトを有効化"}
                >
                  {effect.enabled ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                </Button>
                <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => handleRemoveEffect(effect.id)}>
                  <Trash2 className="w-3 h-3" />
                </Button>
              </div>
            </div>
            {def?.params.map((param) => (
              <div key={param.key} className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs text-muted-foreground">{param.label}</label>
                  <span className="text-xs font-mono">{Number(effect.parameters[param.key] ?? param.default).toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={param.min}
                  max={param.max}
                  step={param.step}
                  value={Number(effect.parameters[param.key] ?? param.default)}
                  onChange={(e) => handleUpdateParam(effect.id, param.key, parseFloat(e.target.value))}
                  className="w-full h-1 accent-primary"
                />
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}
