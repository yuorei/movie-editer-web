import { create } from "zustand";
import { immer } from "zustand/middleware/immer";

export type PreviewQuality = "low" | "medium" | "high";

interface UIState {
  showExportDialog: boolean;
  exportProgress: number;
  exportStatus: "idle" | "exporting" | "completed" | "error";
  exportError: string | null;
  snapEnabled: boolean;
  gridEnabled: boolean;
  previewQuality: PreviewQuality;
  setShowExportDialog: (show: boolean) => void;
  setExportProgress: (progress: number) => void;
  setExportStatus: (status: UIState["exportStatus"]) => void;
  setExportError: (error: string | null) => void;
  setSnapEnabled: (enabled: boolean) => void;
  setGridEnabled: (enabled: boolean) => void;
  setPreviewQuality: (quality: PreviewQuality) => void;
}

export const useUIStore = create<UIState>()(
  immer((set) => ({
    showExportDialog: false,
    exportProgress: 0,
    exportStatus: "idle",
    exportError: null,
    snapEnabled: true,
    gridEnabled: false,
    previewQuality: "high",
    setShowExportDialog: (show) =>
      set((state) => {
        state.showExportDialog = show;
      }),
    setExportProgress: (progress) =>
      set((state) => {
        state.exportProgress = progress;
      }),
    setExportStatus: (status) =>
      set((state) => {
        state.exportStatus = status;
      }),
    setExportError: (error) =>
      set((state) => {
        state.exportError = error;
      }),
    setSnapEnabled: (enabled) =>
      set((state) => {
        state.snapEnabled = enabled;
      }),
    setGridEnabled: (enabled) =>
      set((state) => {
        state.gridEnabled = enabled;
      }),
    setPreviewQuality: (quality) =>
      set((state) => {
        state.previewQuality = quality;
      }),
  }))
);
