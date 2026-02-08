import { create } from "zustand";
import { immer } from "zustand/middleware/immer";
import { Project } from "@/types/project";

interface ProjectState {
  projects: Project[];
  currentProject: Project | null;
  loading: boolean;
  setProjects: (projects: Project[]) => void;
  setCurrentProject: (project: Project | null) => void;
  setLoading: (loading: boolean) => void;
  updateCurrentProject: (updater: (project: Project) => void) => void;
}

export const useProjectStore = create<ProjectState>()(
  immer((set) => ({
    projects: [],
    currentProject: null,
    loading: false,
    setProjects: (projects) =>
      set((state) => {
        state.projects = projects;
      }),
    setCurrentProject: (project) =>
      set((state) => {
        state.currentProject = project;
      }),
    setLoading: (loading) =>
      set((state) => {
        state.loading = loading;
      }),
    updateCurrentProject: (updater) =>
      set((state) => {
        if (state.currentProject) {
          updater(state.currentProject);
        }
      }),
  }))
);
