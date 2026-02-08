"use client";

import { useTimelineStore, type ToolMode, removeClipFromTimeline, splitClip, findClipInTracks } from "@/stores/timelineStore";
import { useProjectStore } from "@/stores/projectStore";
import { useUIStore } from "@/stores/uiStore";
import { useHistoryStore } from "@/stores/historyStore";
import { useClipboardStore } from "@/stores/clipboardStore";
import { Button } from "@/components/ui/button";
import { generateId } from "@/lib/utils";
import {
  MousePointer2,
  Scissors,
  Trash2,
  Magnet,
  Grid3X3,
  Undo2,
  Redo2,
  Copy,
  ClipboardPaste,
  SplitSquareHorizontal,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

export function ToolBar() {
  const { toolMode, setToolMode, selectedClipId, setSelectedClipId, currentTime, zoom, setZoom } = useTimelineStore();
  const { currentProject, updateCurrentProject, setCurrentProject } = useProjectStore();
  const { snapEnabled, setSnapEnabled, gridEnabled, setGridEnabled } = useUIStore();

  const tools: { mode: ToolMode; icon: React.ReactNode; label: string }[] = [
    { mode: "select", icon: <MousePointer2 className="w-4 h-4" />, label: "選択" },
    { mode: "cut", icon: <Scissors className="w-4 h-4" />, label: "カット" },
  ];

  const handleUndo = () => {
    const restored = useHistoryStore.getState().undo();
    if (restored) setCurrentProject(restored);
  };

  const handleRedo = () => {
    const restored = useHistoryStore.getState().redo();
    if (restored) setCurrentProject(restored);
  };

  const handleCopy = () => {
    if (!selectedClipId || !currentProject) return;
    const result = findClipInTracks(currentProject.timeline.tracks, selectedClipId);
    if (result) {
      useClipboardStore.getState().copyClip(result.clip);
    }
  };

  const handlePaste = () => {
    const { copiedClip, cutClipId } = useClipboardStore.getState();
    if (!copiedClip || !currentProject) return;
    updateCurrentProject((p) => {
      if (p.timeline.tracks.length === 0) return;
      if (cutClipId) {
        for (const track of p.timeline.tracks) {
          track.clips = removeClipFromTimeline(track.clips, cutClipId);
        }
      }
      const duration = copiedClip.end - copiedClip.start;
      const newClip = {
        ...copiedClip,
        id: generateId(),
        start: currentTime,
        end: currentTime + duration,
      };
      p.timeline.tracks[0].clips.push(newClip);
    });
    useClipboardStore.getState().clearClipboard();
  };

  const handleDeleteClip = () => {
    if (!selectedClipId) return;
    updateCurrentProject((p) => {
      for (const track of p.timeline.tracks) {
        track.clips = removeClipFromTimeline(track.clips, selectedClipId);
      }
    });
    setSelectedClipId(null);
  };

  const handleSplit = () => {
    if (!selectedClipId || !currentProject) return;
    updateCurrentProject((p) => {
      for (const track of p.timeline.tracks) {
        const hasClip = track.clips.some((c) => c.id === selectedClipId);
        if (hasClip) {
          track.clips = splitClip(track.clips, selectedClipId, currentTime);
          break;
        }
      }
    });
  };

  const canUndo = useHistoryStore.getState().canUndo();
  const canRedo = useHistoryStore.getState().canRedo();
  const hasCopied = !!useClipboardStore.getState().copiedClip;
  const zoomPercent = Math.round(zoom * 100);

  return (
    <div className="flex items-center gap-1 px-2 py-1">
      {/* Undo/Redo グループ */}
      <Button
        variant="ghost"
        size="sm"
        onClick={handleUndo}
        disabled={!canUndo}
        title="元に戻す (Ctrl+Z)"
      >
        <Undo2 className="w-4 h-4" />
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={handleRedo}
        disabled={!canRedo}
        title="やり直し (Ctrl+Shift+Z)"
      >
        <Redo2 className="w-4 h-4" />
      </Button>

      <div className="w-px h-6 bg-border mx-1" />

      {/* ツールモード選択 */}
      {tools.map(({ mode, icon, label }) => (
        <Button
          key={mode}
          variant={toolMode === mode ? "default" : "ghost"}
          size="sm"
          onClick={() => setToolMode(mode)}
          title={label}
        >
          {icon}
          <span className="ml-1 text-xs">{label}</span>
        </Button>
      ))}

      <div className="w-px h-6 bg-border mx-1" />

      {/* クリップ操作グループ */}
      <Button
        variant="ghost"
        size="sm"
        onClick={handleCopy}
        disabled={!selectedClipId}
        title="コピー (Ctrl+C)"
      >
        <Copy className="w-4 h-4" />
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={handlePaste}
        disabled={!hasCopied}
        title="ペースト (Ctrl+V)"
      >
        <ClipboardPaste className="w-4 h-4" />
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={handleDeleteClip}
        disabled={!selectedClipId}
        title="削除 (Delete)"
      >
        <Trash2 className="w-4 h-4" />
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={handleSplit}
        disabled={!selectedClipId}
        title="分割"
      >
        <SplitSquareHorizontal className="w-4 h-4" />
        <span className="ml-1 text-xs">分割</span>
      </Button>

      <div className="w-px h-6 bg-border mx-1" />

      {/* スナップ/グリッド */}
      <Button
        variant={snapEnabled ? "default" : "ghost"}
        size="sm"
        onClick={() => setSnapEnabled(!snapEnabled)}
        title="スナップ"
      >
        <Magnet className="w-4 h-4" />
      </Button>
      <Button
        variant={gridEnabled ? "default" : "ghost"}
        size="sm"
        onClick={() => setGridEnabled(!gridEnabled)}
        title="グリッド"
      >
        <Grid3X3 className="w-4 h-4" />
      </Button>

      <div className="w-px h-6 bg-border mx-1" />

      {/* ズームコントロール */}
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setZoom(zoom - 0.2)}
        title="ズームアウト (Ctrl+-)"
      >
        <ZoomOut className="w-4 h-4" />
      </Button>
      <span className="text-xs text-muted-foreground w-10 text-center select-none">
        {zoomPercent}%
      </span>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setZoom(zoom + 0.2)}
        title="ズームイン (Ctrl+=)"
      >
        <ZoomIn className="w-4 h-4" />
      </Button>
    </div>
  );
}
