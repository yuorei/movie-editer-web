"use client";

import { useTimelineStore } from "@/stores/timelineStore";

interface Props {
  width: number;
  height?: number;
}

export function TimeRuler({ width, height = 24 }: Props) {
  const pixelsPerSecond = useTimelineStore((s) => s.pixelsPerSecond);
  const zoom = useTimelineStore((s) => s.zoom);

  const totalSeconds = Math.ceil(width / pixelsPerSecond);
  const majorInterval = zoom < 0.5 ? 10 : zoom < 2 ? 5 : 1;

  const ticks: { x: number; label: string; major: boolean }[] = [];
  for (let s = 0; s <= totalSeconds; s++) {
    const x = s * pixelsPerSecond;
    if (x > width) break;
    const isMajor = s % majorInterval === 0;
    if (isMajor) {
      const m = Math.floor(s / 60);
      const sec = s % 60;
      ticks.push({
        x,
        label: `${m}:${sec.toString().padStart(2, "0")}`,
        major: true,
      });
    } else if (zoom >= 1) {
      ticks.push({ x, label: "", major: false });
    }
  }

  return (
    <svg width={width} height={height} className="select-none">
      <rect width={width} height={height} fill="#1e1e3a" />
      {ticks.map((tick, i) => (
        <g key={i}>
          <line
            x1={tick.x}
            y1={tick.major ? 0 : height * 0.5}
            x2={tick.x}
            y2={height}
            stroke="#555"
            strokeWidth={tick.major ? 1 : 0.5}
          />
          {tick.major && (
            <text
              x={tick.x + 3}
              y={12}
              fill="#999"
              fontSize={10}
              fontFamily="monospace"
            >
              {tick.label}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}
