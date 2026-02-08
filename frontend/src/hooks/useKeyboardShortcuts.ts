"use client";

import { useEffect } from "react";
import { useTimelineStore, removeClipFromTimeline, findClipInTracks, splitClip } from "@/stores/timelineStore";
import { useProjectStore } from "@/stores/projectStore";
import { useHistoryStore } from "@/stores/historyStore";
import { useClipboardStore } from "@/stores/clipboardStore";
import { useUIStore } from "@/stores/uiStore";
import { saveProject } from "@/lib/api/projects";
import { generateId } from "@/lib/utils";

export function useKeyboardShortcuts() {
  const { setIsPlaying, isPlaying, selectedClipId, setSelectedClipId, setCurrentTime, currentTime, zoom, setZoom } =
    useTimelineStore();
  const { currentProject, updateCurrentProject, setCurrentProject } = useProjectStore();
  const { setShowExportDialog } = useUIStore();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if user is typing in an input
      const target = e.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable) {
        return;
      }

      const ctrl = e.ctrlKey || e.metaKey;

      // Space - toggle play/pause
      if (e.code === "Space") {
        e.preventDefault();
        setIsPlaying(!isPlaying);
        return;
      }

      // Delete/Backspace - delete selected clip
      if ((e.key === "Delete" || e.key === "Backspace") && selectedClipId) {
        e.preventDefault();
        updateCurrentProject((p) => {
          for (const track of p.timeline.tracks) {
            track.clips = removeClipFromTimeline(track.clips, selectedClipId);
          }
        });
        setSelectedClipId(null);
        return;
      }

      // Ctrl+Z - Undo
      if (ctrl && e.key === "z" && !e.shiftKey) {
        e.preventDefault();
        const restored = useHistoryStore.getState().undo();
        if (restored) setCurrentProject(restored);
        return;
      }

      // Ctrl+Y or Ctrl+Shift+Z - Redo
      if ((ctrl && e.key === "y") || (ctrl && e.key === "z" && e.shiftKey)) {
        e.preventDefault();
        const restored = useHistoryStore.getState().redo();
        if (restored) setCurrentProject(restored);
        return;
      }

      // Ctrl+S - Save
      if (ctrl && e.key === "s") {
        e.preventDefault();
        if (currentProject) {
          saveProject(currentProject.id, currentProject).catch(console.error);
        }
        return;
      }

      // Ctrl+E - Export dialog
      if (ctrl && e.key === "e") {
        e.preventDefault();
        setShowExportDialog(true);
        return;
      }

      // Ctrl+C - Copy
      if (ctrl && e.key === "c" && selectedClipId && currentProject) {
        e.preventDefault();
        const result = findClipInTracks(currentProject.timeline.tracks, selectedClipId);
        if (result) {
          useClipboardStore.getState().copyClip(result.clip);
        }
        return;
      }

      // Ctrl+X - Cut
      if (ctrl && e.key === "x" && selectedClipId && currentProject) {
        e.preventDefault();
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
        return;
      }

      // Ctrl+V - Paste
      if (ctrl && e.key === "v") {
        e.preventDefault();
        const { copiedClip, cutClipId } = useClipboardStore.getState();
        if (!copiedClip || !currentProject) return;

        updateCurrentProject((p) => {
          if (p.timeline.tracks.length === 0) return;
          // If it was a cut, remove the original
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
        return;
      }

      // Left arrow - move playhead back
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setCurrentTime(Math.max(0, currentTime - (e.shiftKey ? 1 : 1 / 30)));
        return;
      }

      // Right arrow - move playhead forward
      if (e.key === "ArrowRight") {
        e.preventDefault();
        setCurrentTime(currentTime + (e.shiftKey ? 1 : 1 / 30));
        return;
      }

      // Ctrl+= or Ctrl++ - Zoom in
      if (ctrl && (e.key === "=" || e.key === "+")) {
        e.preventDefault();
        setZoom(zoom + 0.2);
        return;
      }

      // Ctrl+- - Zoom out
      if (ctrl && e.key === "-") {
        e.preventDefault();
        setZoom(zoom - 0.2);
        return;
      }

      // Ctrl+0 - Zoom reset
      if (ctrl && e.key === "0") {
        e.preventDefault();
        setZoom(1);
        return;
      }

      // + zoom in (without ctrl)
      if (!ctrl && (e.key === "=" || e.key === "+")) {
        e.preventDefault();
        setZoom(zoom + 0.25);
        return;
      }

      // - zoom out (without ctrl)
      if (!ctrl && e.key === "-") {
        e.preventDefault();
        setZoom(zoom - 0.25);
        return;
      }

      // S - Split at playhead
      if (!ctrl && e.key === "s" && selectedClipId && currentProject) {
        e.preventDefault();
        updateCurrentProject((p) => {
          for (const track of p.timeline.tracks) {
            const hasClip = track.clips.some((c) => c.id === selectedClipId);
            if (hasClip) {
              track.clips = splitClip(track.clips, selectedClipId, currentTime);
              break;
            }
          }
        });
        return;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isPlaying, selectedClipId, currentProject, currentTime, zoom, setIsPlaying, setSelectedClipId, setCurrentTime, setZoom, updateCurrentProject, setCurrentProject, setShowExportDialog]);
}
