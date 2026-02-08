import { Resolution } from "./project";

export interface ApiError {
  error: string;
}

export interface ExportRequest {
  project_id: string;
  resolution: Resolution;
  format: "mp4" | "webm";
  fps: number;
  bitrate?: number;
}

export interface WSMessage {
  type: "export_progress" | "export_complete" | "export_error";
  project_id?: string;
  progress?: number;
  file_path?: string;
  error?: string;
}
