"use client";

import { useTimelineStore } from "@/stores/timelineStore";

interface Props {
  height: number;
}

export function PlayHead({ height }: Props) {
  const currentTime = useTimelineStore((s) => s.currentTime);
  const pixelsPerSecond = useTimelineStore((s) => s.pixelsPerSecond);

  const x = currentTime * pixelsPerSecond;

  return (
    <div
      className="absolute top-0 pointer-events-none z-20"
      style={{ left: x, height }}
    >
      <div className="w-0 h-0 border-l-[6px] border-r-[6px] border-t-[8px] border-l-transparent border-r-transparent border-t-red-500 -translate-x-[6px]" />
      <div className="w-[2px] bg-red-500 -translate-x-[1px]" style={{ height: height - 8 }} />
    </div>
  );
}
