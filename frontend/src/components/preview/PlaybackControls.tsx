"use client";

import { useTimelineStore, getTotalDuration } from "@/stores/timelineStore";
import { Button } from "@/components/ui/button";
import { Play, Pause, SkipBack, SkipForward, Repeat, LogIn, LogOut } from "lucide-react";
import { formatTime } from "@/lib/utils";
import { useProjectStore } from "@/stores/projectStore";

export function PlaybackControls() {
  const {
    currentTime,
    isPlaying,
    isLooping,
    inPoint,
    outPoint,
    playbackRate,
    setIsPlaying,
    setCurrentTime,
    setIsLooping,
    setInPoint,
    setOutPoint,
    setPlaybackRate,
  } = useTimelineStore();
  const currentProject = useProjectStore((s) => s.currentProject);

  const totalDuration = currentProject
    ? getTotalDuration(currentProject.timeline.tracks)
    : 0;

  const handleSetInPoint = () => {
    setInPoint(currentTime);
  };

  const handleSetOutPoint = () => {
    setOutPoint(currentTime);
  };

  const handleClearRange = () => {
    setInPoint(null);
    setOutPoint(null);
  };

  const handlePlayRange = () => {
    if (inPoint !== null) {
      setCurrentTime(inPoint);
    }
    setIsPlaying(true);
  };

  return (
    <div className="flex items-center gap-1 p-2 border-t border-border flex-wrap">
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={() => setCurrentTime(inPoint ?? 0)}
        >
          <SkipBack className="w-4 h-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={() => setIsPlaying(!isPlaying)}
        >
          {isPlaying ? (
            <Pause className="w-4 h-4" />
          ) : (
            <Play className="w-4 h-4" />
          )}
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={() => setCurrentTime(outPoint ?? totalDuration)}
        >
          <SkipForward className="w-4 h-4" />
        </Button>
        <Button
          variant={isLooping ? "secondary" : "ghost"}
          size="icon"
          className="h-7 w-7"
          onClick={() => setIsLooping(!isLooping)}
          title="ループ再生"
        >
          <Repeat className="w-3.5 h-3.5" />
        </Button>
        {/* 再生速度セレクター */}
        <button
          className="h-7 px-1.5 text-[10px] font-mono rounded hover:bg-muted transition-colors"
          onClick={() => {
            const rates = [0.25, 0.5, 1, 1.5, 2, 4];
            const idx = rates.indexOf(playbackRate);
            setPlaybackRate(rates[(idx + 1) % rates.length]);
          }}
          title="再生速度を切り替え"
        >
          {playbackRate}x
        </button>
      </div>

      <span className="text-xs font-mono text-muted-foreground mx-1">
        {formatTime(currentTime)} / {formatTime(totalDuration)}
      </span>

      <div className="flex items-center gap-1 ml-auto">
        <Button
          variant={inPoint !== null ? "secondary" : "ghost"}
          size="sm"
          className="h-6 text-[10px] px-1.5 gap-0.5"
          onClick={handleSetInPoint}
          title="イン点を設定"
        >
          <LogIn className="w-3 h-3" />
          {inPoint !== null ? formatTime(inPoint) : "In"}
        </Button>
        <Button
          variant={outPoint !== null ? "secondary" : "ghost"}
          size="sm"
          className="h-6 text-[10px] px-1.5 gap-0.5"
          onClick={handleSetOutPoint}
          title="アウト点を設定"
        >
          <LogOut className="w-3 h-3" />
          {outPoint !== null ? formatTime(outPoint) : "Out"}
        </Button>
        {(inPoint !== null || outPoint !== null) && (
          <>
            <Button
              variant="ghost"
              size="sm"
              className="h-6 text-[10px] px-1.5"
              onClick={handlePlayRange}
              title="範囲再生"
            >
              範囲再生
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-6 text-[10px] px-1.5"
              onClick={handleClearRange}
              title="範囲解除"
            >
              解除
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
