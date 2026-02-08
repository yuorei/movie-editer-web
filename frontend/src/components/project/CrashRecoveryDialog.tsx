"use client";

import { useState, useEffect } from "react";
import { useProjectStore } from "@/stores/projectStore";
import { useMediaStore } from "@/stores/mediaStore";
import { getProjectHistory, restoreAutosave } from "@/lib/api/projects";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AlertTriangle } from "lucide-react";

interface Props {
  projectId: string;
}

export function CrashRecoveryDialog({ projectId }: Props) {
  const currentProject = useProjectStore((s) => s.currentProject);
  const setCurrentProject = useProjectStore((s) => s.setCurrentProject);
  const setMediaItems = useMediaStore((s) => s.setMediaItems);
  const [open, setOpen] = useState(false);
  const [autosaveEntry, setAutosaveEntry] = useState<{
    id: string;
    timestamp: string;
    file_path: string;
  } | null>(null);
  const [restoring, setRestoring] = useState(false);

  useEffect(() => {
    if (!currentProject) return;

    getProjectHistory(projectId)
      .then((history) => {
        if (!history || history.length === 0) return;

        const latest = history[0];
        const autosaveTime = new Date(latest.timestamp).getTime();
        const projectTime = new Date(currentProject.updated_at).getTime();

        // オートセーブがプロジェクトの保存日時より5秒以上新しい場合は復旧を提案
        if (autosaveTime > projectTime + 5000) {
          setAutosaveEntry(latest);
          setOpen(true);
        }
      })
      .catch(() => {});
  }, [projectId]); // currentProjectの初回ロード時のみ

  const handleRestore = async () => {
    if (!autosaveEntry) return;
    setRestoring(true);
    try {
      const project = await restoreAutosave(projectId, autosaveEntry.file_path);
      setCurrentProject(project);
      setMediaItems(project.media || []);
      setOpen(false);
    } catch (err) {
      console.error("Failed to restore:", err);
    } finally {
      setRestoring(false);
    }
  };

  if (!autosaveEntry) return null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-yellow-500" />
            未保存の変更が見つかりました
          </DialogTitle>
          <DialogDescription>
            前回の編集セッションで保存されなかった変更が見つかりました。復旧しますか？
          </DialogDescription>
        </DialogHeader>
        <div className="mt-2 text-xs text-muted-foreground">
          <p>オートセーブ日時: {new Date(autosaveEntry.timestamp).toLocaleString("ja-JP")}</p>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={() => setOpen(false)}>
            無視する
          </Button>
          <Button size="sm" onClick={handleRestore} disabled={restoring}>
            {restoring ? "復旧中..." : "復旧する"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
