import { create } from "zustand";
import { Project } from "@/types/project";

interface HistoryEntry {
  state: string; // JSON serialized project state
}

interface HistoryState {
  undoStack: HistoryEntry[];
  redoStack: HistoryEntry[];
  pushState: (project: Project) => void;
  undo: () => Project | null;
  redo: () => Project | null;
  canUndo: () => boolean;
  canRedo: () => boolean;
  clear: () => void;
}

const MAX_HISTORY = 50;

export const useHistoryStore = create<HistoryState>()((set, get) => ({
  undoStack: [],
  redoStack: [],

  pushState: (project) => {
    const serialized = JSON.stringify(project);
    set((state) => ({
      undoStack: [...state.undoStack.slice(-MAX_HISTORY + 1), { state: serialized }],
      redoStack: [],
    }));
  },

  undo: () => {
    const { undoStack } = get();
    if (undoStack.length < 2) return null;

    const current = undoStack[undoStack.length - 1];
    const previous = undoStack[undoStack.length - 2];

    set((state) => ({
      undoStack: state.undoStack.slice(0, -1),
      redoStack: [...state.redoStack, current],
    }));

    return JSON.parse(previous.state) as Project;
  },

  redo: () => {
    const { redoStack } = get();
    if (redoStack.length === 0) return null;

    const next = redoStack[redoStack.length - 1];

    set((state) => ({
      redoStack: state.redoStack.slice(0, -1),
      undoStack: [...state.undoStack, next],
    }));

    return JSON.parse(next.state) as Project;
  },

  canUndo: () => get().undoStack.length >= 2,
  canRedo: () => get().redoStack.length > 0,
  clear: () => set({ undoStack: [], redoStack: [] }),
}));
