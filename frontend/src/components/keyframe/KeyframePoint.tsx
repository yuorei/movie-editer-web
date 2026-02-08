"use client";

import { Keyframe, EasingType } from "@/types/timeline";

interface Props {
  keyframe: Keyframe;
  clipDuration: number;
  onUpdate: (updates: Partial<Keyframe>) => void;
  onDelete: () => void;
}

export function KeyframePoint({ keyframe, clipDuration, onUpdate, onDelete }: Props) {
  const position = clipDuration > 0 ? (keyframe.time / clipDuration) * 100 : 0;

  return (
    <div
      className="absolute top-0 h-full group"
      style={{ left: `${position}%`, transform: "translateX(-50%)" }}
    >
      {/* Diamond marker */}
      <div
        className="w-3 h-3 bg-yellow-400 border border-yellow-600 rotate-45 cursor-pointer mx-auto mt-1.5 hover:bg-yellow-300"
        title={`t=${keyframe.time.toFixed(2)}s val=${keyframe.value.toFixed(2)}`}
        onDoubleClick={onDelete}
      />
      {/* Tooltip on hover */}
      <div className="hidden group-hover:block absolute top-full mt-1 left-1/2 -translate-x-1/2 bg-background border border-border rounded p-1 shadow-lg z-50 whitespace-nowrap">
        <div className="text-[10px] space-y-0.5">
          <div className="flex gap-1">
            <span className="text-muted-foreground">値:</span>
            <input
              type="number"
              value={keyframe.value}
              onChange={(e) => onUpdate({ value: parseFloat(e.target.value) || 0 })}
              className="w-12 bg-transparent text-xs border-b border-border"
              step={0.1}
            />
          </div>
          <div className="flex gap-1">
            <span className="text-muted-foreground">補間:</span>
            <select
              value={keyframe.easing}
              onChange={(e) => onUpdate({ easing: e.target.value as EasingType })}
              className="text-[10px] bg-transparent border-b border-border"
            >
              <option value="linear">リニア</option>
              <option value="ease_in">イーズイン</option>
              <option value="ease_out">イーズアウト</option>
              <option value="ease_in_out">イーズインアウト</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}
