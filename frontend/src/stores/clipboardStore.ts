import { create } from "zustand";
import { Clip } from "@/types/timeline";

interface ClipboardState {
  copiedClip: Clip | null;
  cutClipId: string | null;
  copyClip: (clip: Clip) => void;
  cutClip: (clip: Clip) => void;
  clearClipboard: () => void;
}

export const useClipboardStore = create<ClipboardState>()((set) => ({
  copiedClip: null,
  cutClipId: null,

  copyClip: (clip) =>
    set({ copiedClip: { ...clip }, cutClipId: null }),

  cutClip: (clip) =>
    set({ copiedClip: { ...clip }, cutClipId: clip.id }),

  clearClipboard: () =>
    set({ copiedClip: null, cutClipId: null }),
}));
