"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ArrowRightLeft } from "lucide-react";
import { TransitionType } from "@/types/timeline";

interface Props {
  onSelect: (type: TransitionType, duration: number) => void;
}

const TRANSITIONS: { type: TransitionType; label: string }[] = [
  { type: "fade", label: "フェード" },
  { type: "dissolve", label: "ディゾルブ" },
  { type: "wipe_left", label: "ワイプ(左)" },
  { type: "wipe_right", label: "ワイプ(右)" },
  { type: "wipe_up", label: "ワイプ(上)" },
  { type: "wipe_down", label: "ワイプ(下)" },
  { type: "slide_left", label: "スライド(左)" },
  { type: "slide_right", label: "スライド(右)" },
];

export function TransitionSelector({ onSelect }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <Button variant="ghost" size="sm" className="h-6 text-xs" onClick={() => setOpen(!open)}>
        <ArrowRightLeft className="w-3 h-3 mr-1" />
        トランジション
      </Button>
      {open && (
        <div className="absolute left-0 top-full mt-1 bg-background border border-border rounded-md shadow-lg z-50 w-40">
          {TRANSITIONS.map(({ type, label }) => (
            <button
              key={type}
              className="w-full text-left px-3 py-1.5 text-xs hover:bg-muted transition-colors"
              onClick={() => {
                onSelect(type, 0.5);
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
