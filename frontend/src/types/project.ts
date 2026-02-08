export interface Resolution {
  width: number;
  height: number;
}

export interface ProjectSettings {
  resolution: Resolution;
  fps: number;
  duration: number;
}

export interface Project {
  id: string;
  version: string;
  name: string;
  created_at: string;
  updated_at: string;
  settings: ProjectSettings;
  media: import("./media").MediaItem[];
  timeline: import("./timeline").Timeline;
}

export interface CreateProjectRequest {
  name: string;
  resolution: Resolution;
  fps: number;
}
