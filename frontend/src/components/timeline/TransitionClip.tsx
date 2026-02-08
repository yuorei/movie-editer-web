"use client";

import { Rect, Text, Group } from "react-konva";
import { Transition } from "@/types/timeline";

interface Props {
  transition: Transition;
  x: number;
  y: number;
  width: number;
  height: number;
}

const TRANSITION_LABELS: Record<string, string> = {
  fade: "F",
  dissolve: "D",
  wipe_left: "WL",
  wipe_right: "WR",
  wipe_up: "WU",
  wipe_down: "WD",
  slide_left: "SL",
  slide_right: "SR",
  slide_up: "SU",
  slide_down: "SD",
};

export function TransitionClip({ transition, x, y, width, height }: Props) {
  return (
    <Group x={x} y={y}>
      <Rect
        width={width}
        height={height}
        fill="#fbbf24"
        opacity={0.6}
        cornerRadius={2}
      />
      <Text
        text={TRANSITION_LABELS[transition.type] ?? "T"}
        x={2}
        y={height / 2 - 5}
        fontSize={10}
        fill="#000"
        fontStyle="bold"
      />
    </Group>
  );
}
