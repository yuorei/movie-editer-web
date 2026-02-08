"use client";

import { Rect, Text, Group } from "react-konva";
import { TextOverlay } from "@/types/timeline";

interface Props {
  overlay: TextOverlay;
  x: number;
  y: number;
  width: number;
  height: number;
}

export function TextClip({ overlay, x, y, width, height }: Props) {
  return (
    <Group x={x} y={y}>
      <Rect
        width={width}
        height={height}
        fill="#a855f7"
        opacity={0.6}
        cornerRadius={2}
      />
      <Text
        text={overlay.text}
        x={4}
        y={height / 2 - 5}
        width={width - 8}
        fontSize={10}
        fill="#fff"
        ellipsis
        wrap="none"
      />
    </Group>
  );
}
