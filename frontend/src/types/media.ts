import { Resolution } from "./project";

export type MediaType = "video" | "audio" | "image";

export interface MediaItem {
  id: string;
  project_id: string;
  name: string;
  path: string;
  type: MediaType;
  duration: number;
  resolution?: Resolution;
  size: number;
  mime_type: string;
}
