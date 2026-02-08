"use client";

import { useState, useEffect } from "react";
import { useProjectStore } from "@/stores/projectStore";
import { useMediaStore } from "@/stores/mediaStore";
import { getProjectHistory, restoreAutosave } from "@/lib/api/projects";
import { History, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface HistoryEntry {
  id: string;
  timestamp: string;
  file_path: string;
}

export function ProjectHistory() {
  const currentProject = useProjectStore((s) => s.currentProject);
  const setCurrentProject = useProjectStore((s) => s.setCurrentProject);
  const setMediaItems = useMediaStore((s) => s.setMediaItems);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [restoring, setRestoring] = useState<string | null>(null);

  useEffect(() => {
    if (!currentProject) return;
    setLoading(true);
    getProjectHistory(currentProject.id)
      .then(setHistory)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [currentProject?.id]);

  const handleRestore = async (entry: HistoryEntry) => {
    if (!currentProject) return;
    if (!confirm("この時点の状態に復元しますか？現在の編集内容は上書きされます。")) return;

    setRestoring(entry.id);
    try {
      const project = await restoreAutosave(currentProject.id, entry.file_path);
      setCurrentProject(project);
      setMediaItems(project.media || []);
    } catch (err) {
      console.error("Failed to restore:", err);
    } finally {
      setRestoring(null);
    }
  };

  if (!currentProject) return null;

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <History className="w-4 h-4 text-muted-foreground" />
        <h3 className="text-sm font-semibold">変更履歴</h3>
      </div>
      {loading ? (
        <p className="text-xs text-muted-foreground">読み込み中...</p>
      ) : history.length === 0 ? (
        <p className="text-xs text-muted-foreground">履歴がありません</p>
      ) : (
        <div className="space-y-1">
          {history.map((entry) => (
            <div
              key={entry.id}
              className="text-xs p-2 border border-border rounded-md hover:bg-muted/50 transition-colors flex items-center justify-between"
            >
              <p className="font-mono text-muted-foreground">
                {new Date(entry.timestamp).toLocaleString("ja-JP")}
              </p>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 shrink-0"
                disabled={restoring === entry.id}
                onClick={() => handleRestore(entry)}
                title="この時点に復元"
              >
                <RotateCcw className={`w-3 h-3 ${restoring === entry.id ? "animate-spin" : ""}`} />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
