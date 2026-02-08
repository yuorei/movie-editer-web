"use client";

import { useState, useCallback, useRef } from "react";
import { MenuBar } from "./MenuBar";
import { ToolBar } from "./ToolBar";
import { ExportDialog } from "./ExportDialog";
import { MediaLibrary } from "@/components/media-library/MediaLibrary";
import { PreviewWindow } from "@/components/preview/PreviewWindow";
import { PropertyPanel } from "@/components/properties/PropertyPanel";
import { Timeline } from "@/components/timeline/Timeline";

const MIN_TIMELINE_HEIGHT = 120;
const MAX_TIMELINE_HEIGHT = 600;
const DEFAULT_TIMELINE_HEIGHT = 280;

export function EditorLayout() {
  const [timelineHeight, setTimelineHeight] = useState(DEFAULT_TIMELINE_HEIGHT);
  const isDragging = useRef(false);
  const startY = useRef(0);
  const startHeight = useRef(0);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    isDragging.current = true;
    startY.current = e.clientY;
    startHeight.current = timelineHeight;

    const handleMouseMove = (ev: MouseEvent) => {
      if (!isDragging.current) return;
      const delta = startY.current - ev.clientY;
      const newHeight = Math.min(MAX_TIMELINE_HEIGHT, Math.max(MIN_TIMELINE_HEIGHT, startHeight.current + delta));
      setTimelineHeight(newHeight);
    };

    const handleMouseUp = () => {
      isDragging.current = false;
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
    document.body.style.cursor = "row-resize";
    document.body.style.userSelect = "none";
  }, [timelineHeight]);

  return (
    <div className="h-screen flex flex-col">
      <MenuBar />
      <div className="flex items-center border-b border-border">
        <ToolBar />
      </div>
      <div className="flex flex-1 min-h-0">
        {/* Left: Media Library */}
        <div className="w-64 border-r border-border overflow-hidden">
          <MediaLibrary />
        </div>
        {/* Center: Preview */}
        <div className="flex-1 min-w-0">
          <PreviewWindow />
        </div>
        {/* Right: Properties */}
        <div className="w-56 border-l border-border overflow-hidden">
          <PropertyPanel />
        </div>
      </div>
      {/* Resize handle */}
      <div
        className="h-1.5 bg-border hover:bg-primary/50 cursor-row-resize flex-shrink-0 transition-colors"
        onMouseDown={handleMouseDown}
      />
      {/* Bottom: Timeline */}
      <div className="flex-shrink-0" style={{ height: timelineHeight }}>
        <Timeline />
      </div>
      <ExportDialog />
    </div>
  );
}
