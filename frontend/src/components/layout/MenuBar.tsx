"use client";

import { useRouter } from "next/navigation";
import { useProjectStore } from "@/stores/projectStore";
import { useUIStore } from "@/stores/uiStore";
import { useHistoryStore } from "@/stores/historyStore";
import { useClipboardStore } from "@/stores/clipboardStore";
import { useTimelineStore, removeClipFromTimeline, findClipInTracks } from "@/stores/timelineStore";
import { saveProject } from "@/lib/api/projects";
import { generateId } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuCheckboxItem,
  DropdownMenuShortcut,
} from "@/components/ui/dropdown-menu";
import { Film, Save, Download } from "lucide-react";

export function MenuBar() {
  const router = useRouter();
  const currentProject = useProjectStore((s) => s.currentProject);
  const updateCurrentProject = useProjectStore((s) => s.updateCurrentProject);
  const setCurrentProject = useProjectStore((s) => s.setCurrentProject);
  const { setShowExportDialog, snapEnabled, setSnapEnabled, gridEnabled, setGridEnabled } = useUIStore();
  const { selectedClipId, setSelectedClipId, zoom, setZoom, currentTime } = useTimelineStore();

  const handleSave = async () => {
    if (!currentProject) return;
    try {
      await saveProject(currentProject.id, currentProject);
    } catch (err) {
      console.error("Save failed:", err);
    }
  };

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

  const handleCut = () => {
    if (!selectedClipId || !currentProject) return;
    const result = findClipInTracks(currentProject.timeline.tracks, selectedClipId);
    if (result) {
      useClipboardStore.getState().cutClip(result.clip);
      updateCurrentProject((p) => {
        for (const track of p.timeline.tracks) {
          track.clips = removeClipFromTimeline(track.clips, selectedClipId);
        }
      });
      setSelectedClipId(null);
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

  const handleDelete = () => {
    if (!selectedClipId) return;
    updateCurrentProject((p) => {
      for (const track of p.timeline.tracks) {
        track.clips = removeClipFromTimeline(track.clips, selectedClipId);
      }
    });
    setSelectedClipId(null);
  };

  return (
    <div className="flex items-center gap-1 px-2 py-1 border-b border-border bg-background">
      {/* ファイルメニュー */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm" className="text-xs">
            ファイル
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuItem onSelect={() => router.push("/")}>
            新規プロジェクト
            <DropdownMenuShortcut>⌘N</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={handleSave}>
            保存
            <DropdownMenuShortcut>⌘S</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setShowExportDialog(true)}>
            エクスポート
            <DropdownMenuShortcut>⌘E</DropdownMenuShortcut>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* 編集メニュー */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm" className="text-xs">
            編集
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuItem
            onSelect={handleUndo}
            disabled={!useHistoryStore.getState().canUndo()}
          >
            元に戻す
            <DropdownMenuShortcut>⌘Z</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={handleRedo}
            disabled={!useHistoryStore.getState().canRedo()}
          >
            やり直し
            <DropdownMenuShortcut>⌘⇧Z</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={handleCopy} disabled={!selectedClipId}>
            コピー
            <DropdownMenuShortcut>⌘C</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={handleCut} disabled={!selectedClipId}>
            カット
            <DropdownMenuShortcut>⌘X</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={handlePaste}
            disabled={!useClipboardStore.getState().copiedClip}
          >
            ペースト
            <DropdownMenuShortcut>⌘V</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={handleDelete} disabled={!selectedClipId}>
            削除
            <DropdownMenuShortcut>Del</DropdownMenuShortcut>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* 表示メニュー */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm" className="text-xs">
            表示
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuItem onSelect={() => setZoom(zoom + 0.2)}>
            ズームイン
            <DropdownMenuShortcut>⌘+</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setZoom(zoom - 0.2)}>
            ズームアウト
            <DropdownMenuShortcut>⌘-</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setZoom(1)}>
            ズームリセット
            <DropdownMenuShortcut>⌘0</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuCheckboxItem
            checked={snapEnabled}
            onCheckedChange={setSnapEnabled}
          >
            スナップ
          </DropdownMenuCheckboxItem>
          <DropdownMenuCheckboxItem
            checked={gridEnabled}
            onCheckedChange={setGridEnabled}
          >
            グリッド
          </DropdownMenuCheckboxItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* 右側: プロジェクト名 + 保存 + エクスポート */}
      <div className="flex-1" />
      <Film className="w-4 h-4 text-primary" />
      <span className="font-semibold text-xs truncate max-w-[200px]">
        {currentProject?.name ?? "Movie Editor"}
      </span>
      <div className="w-px h-5 bg-border mx-1" />
      <Button variant="ghost" size="sm" onClick={handleSave}>
        <Save className="w-4 h-4 mr-1" />
        <span className="text-xs">保存</span>
      </Button>
      <Button variant="default" size="sm" onClick={() => setShowExportDialog(true)}>
        <Download className="w-4 h-4 mr-1" />
        <span className="text-xs">エクスポート</span>
      </Button>
    </div>
  );
}
