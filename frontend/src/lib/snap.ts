import { Clip } from "@/types/timeline";

const SNAP_THRESHOLD = 0.1; // seconds

export interface SnapPoint {
  time: number;
  type: "clip_start" | "clip_end" | "playhead";
}

/** Collect all snap points from tracks */
export function getSnapPoints(
  tracks: { clips: Clip[] }[],
  excludeClipId?: string
): SnapPoint[] {
  const points: SnapPoint[] = [];
  for (const track of tracks) {
    for (const clip of track.clips) {
      if (clip.id === excludeClipId) continue;
      points.push({ time: clip.start, type: "clip_start" });
      points.push({ time: clip.end, type: "clip_end" });
    }
  }
  return points;
}

/** Find the nearest snap point within threshold */
export function findNearestSnap(
  time: number,
  snapPoints: SnapPoint[],
  threshold: number = SNAP_THRESHOLD
): number | null {
  let nearest: number | null = null;
  let minDist = threshold;

  for (const point of snapPoints) {
    const dist = Math.abs(time - point.time);
    if (dist < minDist) {
      minDist = dist;
      nearest = point.time;
    }
  }

  return nearest;
}

/** Snap a time value to the nearest point */
export function snapTime(
  time: number,
  tracks: { clips: Clip[] }[],
  excludeClipId?: string,
  playheadTime?: number,
  threshold: number = SNAP_THRESHOLD
): number {
  const points = getSnapPoints(tracks, excludeClipId);
  if (playheadTime !== undefined) {
    points.push({ time: playheadTime, type: "playhead" });
  }

  const snapped = findNearestSnap(time, points, threshold);
  return snapped ?? time;
}
