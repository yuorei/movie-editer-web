import { ExportRequest } from "@/types/api";
import { apiPost } from "./client";

export function startExport(req: ExportRequest): Promise<{ message: string }> {
  return apiPost<{ message: string }>("/export", req);
}

export function getExportDownloadUrl(exportId: string): string {
  return `http://localhost:8080/api/export/${exportId}/download`;
}
