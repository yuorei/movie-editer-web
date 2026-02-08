"use client";

import { useCallback } from "react";
import { Upload } from "lucide-react";
import { uploadMedia } from "@/lib/api/media";
import { useMediaStore } from "@/stores/mediaStore";
import { useProjectStore } from "@/stores/projectStore";

export function MediaUploader() {
  const { uploading, setUploading, addMediaItem } = useMediaStore();
  const { currentProject, updateCurrentProject } = useProjectStore();

  const handleFiles = useCallback(
    async (files: FileList | null) => {
      if (!files || !currentProject) return;
      setUploading(true);
      try {
        for (const file of Array.from(files)) {
          const media = await uploadMedia(currentProject.id, file);
          addMediaItem(media);
          updateCurrentProject((p) => {
            p.media.push(media);
          });
        }
      } catch (err) {
        console.error("Upload failed:", err);
      } finally {
        setUploading(false);
      }
    },
    [currentProject, setUploading, addMediaItem, updateCurrentProject]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      handleFiles(e.dataTransfer.files);
    },
    [handleFiles]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
  }, []);

  return (
    <div
      className="border-2 border-dashed border-border rounded-lg p-4 text-center hover:border-primary/50 transition-colors cursor-pointer"
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onClick={() => {
        const input = document.createElement("input");
        input.type = "file";
        input.multiple = true;
        input.accept = "video/*,audio/*,image/*";
        input.onchange = () => handleFiles(input.files);
        input.click();
      }}
    >
      <Upload className="w-6 h-6 mx-auto mb-2 text-muted-foreground" />
      <p className="text-sm text-muted-foreground">
        {uploading ? "アップロード中..." : "ファイルをドラッグ&ドロップ、またはクリック"}
      </p>
    </div>
  );
}
