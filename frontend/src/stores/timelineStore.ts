import { create } from "zustand";
import { immer } from "zustand/middleware/immer";
import { Clip, Track } from "@/types/timeline";
import { generateId } from "@/lib/utils";

export type ToolMode = "select" | "cut";

interface TimelineState {
  currentTime: number;
  isPlaying: boolean;
  zoom: number;
  selectedClipId: string | null;
  toolMode: ToolMode;
  pixelsPerSecond: number;
  isLooping: boolean;
  inPoint: number | null;
  outPoint: number | null;
  playbackRate: number;

  setCurrentTime: (time: number) => void;
  setIsPlaying: (playing: boolean) => void;
  setZoom: (zoom: number) => void;
  setSelectedClipId: (id: string | null) => void;
  setToolMode: (mode: ToolMode) => void;
  setIsLooping: (looping: boolean) => void;
  setInPoint: (point: number | null) => void;
  setOutPoint: (point: number | null) => void;
  setPlaybackRate: (rate: number) => void;
}

export const useTimelineStore = create<TimelineState>()(
  immer((set) => ({
    currentTime: 0,
    isPlaying: false,
    zoom: 1,
    selectedClipId: null,
    toolMode: "select",
    pixelsPerSecond: 50,
    isLooping: false,
    inPoint: null,
    outPoint: null,
    playbackRate: 1,

    setCurrentTime: (time) =>
      set((state) => {
        state.currentTime = time;
      }),
    setIsPlaying: (playing) =>
      set((state) => {
        state.isPlaying = playing;
      }),
    setZoom: (zoom) =>
      set((state) => {
        state.zoom = Math.max(0.1, Math.min(10, zoom));
        state.pixelsPerSecond = 50 * state.zoom;
      }),
    setSelectedClipId: (id) =>
      set((state) => {
        state.selectedClipId = id;
      }),
    setToolMode: (mode) =>
      set((state) => {
        state.toolMode = mode;
      }),
    setIsLooping: (looping) =>
      set((state) => {
        state.isLooping = looping;
      }),
    setInPoint: (point) =>
      set((state) => {
        state.inPoint = point;
      }),
    setOutPoint: (point) =>
      set((state) => {
        state.outPoint = point;
      }),
    setPlaybackRate: (rate) =>
      set((state) => {
        state.playbackRate = rate;
      }),
  }))
);

export function addClipToTimeline(
  clips: Clip[],
  mediaId: string,
  duration: number,
  trackId?: string
): Clip[] {
  const lastClip = clips[clips.length - 1];
  const start = lastClip ? lastClip.end : 0;
  const newClip: Clip = {
    id: generateId(),
    media_id: mediaId,
    track_id: trackId ?? "",
    start,
    end: start + duration,
    trim_start: 0,
    trim_end: duration,
    volume: 1,
    speed: 1,
    fade_in: 0,
    fade_out: 0,
  };
  return [...clips, newClip];
}

/**
 * 動画クリップ追加時に映像(volume=0)と音声(volume=1)を自動分離して配置する。
 * 映像クリップは指定トラック、音声クリップは1つ下のトラック（なければ自動作成）に配置。
 */
export function addVideoClipWithAudio(
  tracks: Track[],
  trackIndex: number,
  mediaId: string,
  duration: number,
  start: number
): string {
  const track = tracks[trackIndex];

  // 映像クリップ (volume=0)
  const videoClip: Clip = {
    id: generateId(),
    media_id: mediaId,
    track_id: track.id,
    start,
    end: start + duration,
    trim_start: 0,
    trim_end: duration,
    volume: 0,
    speed: 1,
    fade_in: 0,
    fade_out: 0,
  };
  track.clips.push(videoClip);

  // 音声用トラックの確保 (1つ下)
  const audioTrackIdx = trackIndex + 1;
  if (audioTrackIdx >= tracks.length) {
    tracks.push({
      id: generateId(),
      name: `オーディオ ${tracks.length + 1}`,
      type: "audio",
      clips: [],
      muted: false,
      solo: false,
    });
  }

  // 音声クリップ (volume=1)
  const audioTrack = tracks[audioTrackIdx];
  if (!audioTrack.type) {
    audioTrack.type = "audio";
  }
  audioTrack.clips.push({
    id: generateId(),
    media_id: mediaId,
    track_id: audioTrack.id,
    start,
    end: start + duration,
    trim_start: 0,
    trim_end: duration,
    volume: 1,
    speed: 1,
    fade_in: 0,
    fade_out: 0,
  });

  return videoClip.id;
}

export function removeClipFromTimeline(clips: Clip[], clipId: string): Clip[] {
  return clips.filter((c) => c.id !== clipId);
}

export function splitClip(clips: Clip[], clipId: string, splitTime: number): Clip[] {
  const idx = clips.findIndex((c) => c.id === clipId);
  if (idx === -1) return clips;

  const clip = clips[idx];
  if (splitTime <= clip.start || splitTime >= clip.end) return clips;

  const relativeTime = splitTime - clip.start;
  const splitPointInSource = clip.trim_start + relativeTime;

  const firstHalf: Clip = {
    ...clip,
    end: splitTime,
    trim_end: splitPointInSource,
  };

  const secondHalf: Clip = {
    ...clip,
    id: generateId(),
    start: splitTime,
    end: clip.end,
    trim_start: splitPointInSource,
    trim_end: clip.trim_end,
  };

  const newClips = [...clips];
  newClips.splice(idx, 1, firstHalf, secondHalf);
  return newClips;
}

/** Get total duration across all tracks */
export function getTotalDuration(tracks: { clips: Clip[] }[]): number {
  let max = 0;
  for (const track of tracks) {
    for (const clip of track.clips) {
      if (clip.end > max) max = clip.end;
    }
  }
  return max;
}

/** Find a clip by id across all tracks */
export function findClipInTracks(
  tracks: { clips: Clip[] }[],
  clipId: string
): { clip: Clip; trackIndex: number } | null {
  for (let i = 0; i < tracks.length; i++) {
    const clip = tracks[i].clips.find((c) => c.id === clipId);
    if (clip) return { clip, trackIndex: i };
  }
  return null;
}
