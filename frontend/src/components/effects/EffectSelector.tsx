"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { EffectType } from "@/types/timeline";

interface Props {
  onSelect: (type: EffectType) => void;
}

const EFFECTS: { type: EffectType; label: string }[] = [
  { type: "brightness", label: "明るさ" },
  { type: "contrast", label: "コントラスト" },
  { type: "saturation", label: "彩度" },
  { type: "sepia", label: "セピア" },
  { type: "monochrome", label: "モノクロ" },
  { type: "blur", label: "ぼかし" },
  { type: "rotate", label: "回転" },
];

export function EffectSelector({ onSelect }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setOpen(!open)}>
        <Plus className="w-3 h-3" />
      </Button>
      {open && (
        <div className="absolute right-0 top-full mt-1 bg-background border border-border rounded-md shadow-lg z-50 w-32">
          {EFFECTS.map(({ type, label }) => (
            <button
              key={type}
              className="w-full text-left px-3 py-1.5 text-xs hover:bg-muted transition-colors"
              onClick={() => {
                onSelect(type);
                setOpen(false);
              }}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
