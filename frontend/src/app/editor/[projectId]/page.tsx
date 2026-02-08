"use client";

import { useEffect } from "react";
import { useParams } from "next/navigation";
import { useProjectStore } from "@/stores/projectStore";
import { useMediaStore } from "@/stores/mediaStore";
import { useHistoryStore } from "@/stores/historyStore";
import { getProject } from "@/lib/api/projects";
import { EditorLayout } from "@/components/layout/EditorLayout";
import { MissingMediaAlert } from "@/components/media-library/MissingMediaAlert";
import { CrashRecoveryDialog } from "@/components/project/CrashRecoveryDialog";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import { useAutosave } from "@/hooks/useAutosave";

export default function EditorPage() {
  const params = useParams();
  const projectId = params.projectId as string;
  const { currentProject, setCurrentProject, setLoading } = useProjectStore();
  const { setMediaItems } = useMediaStore();

  useKeyboardShortcuts();
  useAutosave();

  // Push state to history on project changes
  useEffect(() => {
    if (currentProject) {
      useHistoryStore.getState().pushState(currentProject);
    }
  }, [currentProject]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const project = await getProject(projectId);
        setCurrentProject(project);
        setMediaItems(project.media || []);
      } catch (err) {
        console.error("Failed to load project:", err);
      } finally {
        setLoading(false);
      }
    };
    load();
    return () => {
      setCurrentProject(null);
      setMediaItems([]);
      useHistoryStore.getState().clear();
    };
  }, [projectId, setCurrentProject, setMediaItems, setLoading]);

  if (!currentProject) {
    return (
      <div className="h-screen flex items-center justify-center">
        <p className="text-muted-foreground">プロジェクトを読み込み中...</p>
      </div>
    );
  }

  return (
    <>
      <CrashRecoveryDialog projectId={projectId} />
      <MissingMediaAlert projectId={projectId} />
      <EditorLayout />
    </>
  );
}
