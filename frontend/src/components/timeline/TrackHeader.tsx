"use client";

import { Track } from "@/types/timeline";
import { Button } from "@/components/ui/button";
import { Volume2, VolumeX, Star } from "lucide-react";

interface Props {
  track: Track;
  trackIndex: number;
  onToggleMute: (trackId: string) => void;
  onToggleSolo: (trackId: string) => void;
}

export function TrackHeader({ track, trackIndex, onToggleMute, onToggleSolo }: Props) {
  return (
    <div className="flex items-center gap-1 border-b border-border h-[60px] bg-muted/30">
      <div className="w-1 h-full bg-slate-500 flex-shrink-0" />
      <div className="flex items-center gap-1 flex-1 min-w-0 px-1 py-1">
      <span className="text-xs font-bold text-slate-400 w-4 flex-shrink-0">{trackIndex + 1}</span>
      <span className="text-xs truncate flex-1">{track.name}</span>
      <Button
        variant="ghost"
        size="icon"
        className="h-5 w-5"
        onClick={() => onToggleMute(track.id)}
        title={track.muted ? "ミュート解除" : "ミュート"}
      >
        {track.muted ? (
          <VolumeX className="w-3 h-3 text-red-400" />
        ) : (
          <Volume2 className="w-3 h-3" />
        )}
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="h-5 w-5"
        onClick={() => onToggleSolo(track.id)}
        title={track.solo ? "ソロ解除" : "ソロ"}
      >
        <Star className={`w-3 h-3 ${track.solo ? "text-yellow-400 fill-yellow-400" : ""}`} />
      </Button>
      </div>
    </div>
  );
}
