import { create } from "zustand";
import { getMediaWaveform } from "@/lib/api/media";

interface WaveformEntry {
  samples: number[];
  status: "loading" | "loaded" | "error";
}

interface WaveformState {
  waveforms: Record<string, WaveformEntry>;
  fetchWaveform: (mediaId: string, projectId: string) => void;
}

export const useWaveformStore = create<WaveformState>((set, get) => ({
  waveforms: {},
  fetchWaveform: (mediaId: string, projectId: string) => {
    const existing = get().waveforms[mediaId];
    if (existing) return; // 重複呼び出しガード

    set((state) => ({
      waveforms: {
        ...state.waveforms,
        [mediaId]: { samples: [], status: "loading" },
      },
    }));

    getMediaWaveform(mediaId, projectId)
      .then((data) => {
        set((state) => ({
          waveforms: {
            ...state.waveforms,
            [mediaId]: { samples: data.samples, status: "loaded" },
          },
        }));
      })
      .catch(() => {
        set((state) => ({
          waveforms: {
            ...state.waveforms,
            [mediaId]: { samples: [], status: "error" },
          },
        }));
      });
  },
}));
