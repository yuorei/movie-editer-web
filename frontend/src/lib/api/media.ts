import { MediaItem } from "@/types/media";
import { apiUpload, apiDelete } from "./client";

export function uploadMedia(projectId: string, file: File): Promise<MediaItem> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("project_id", projectId);
  return apiUpload<MediaItem>("/media/upload", formData);
}

export function deleteMedia(mediaId: string, projectId: string): Promise<void> {
  return apiDelete(`/media/${mediaId}?project_id=${projectId}`);
}

export function getMediaThumbnailUrl(mediaId: string, projectId: string): string {
  return `/api/media/${mediaId}/thumbnail?project_id=${projectId}`;
}

export function getMediaFileUrl(mediaId: string, projectId: string): string {
  return `/api/media/${mediaId}/file?project_id=${projectId}`;
}

export function getMediaPreviewUrl(mediaId: string, projectId: string): string {
  return `/api/media/${mediaId}/preview?project_id=${projectId}`;
}

export async function getMediaWaveform(mediaId: string, projectId: string): Promise<{ samples: number[] }> {
  const res = await fetch(`/api/media/${mediaId}/waveform?project_id=${projectId}`);
  if (!res.ok) {
    throw new Error("Failed to fetch waveform");
  }
  return res.json();
}

export interface MissingMediaItem {
  id: string;
  name: string;
  path: string;
}

export async function validateMedia(projectId: string): Promise<{ missing: MissingMediaItem[] }> {
  const res = await fetch(`/api/media/validate?project_id=${projectId}`);
  if (!res.ok) {
    throw new Error("Failed to validate media");
  }
  return res.json();
}
