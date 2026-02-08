"use client";

import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { useUIStore } from "@/stores/uiStore";
import { useProjectStore } from "@/stores/projectStore";
import { startExport, getExportDownloadUrl } from "@/lib/api/export";
import { saveProject } from "@/lib/api/projects";
import { wsClient } from "@/lib/websocket";
import { Download } from "lucide-react";

export function ExportDialog() {
  const { showExportDialog, setShowExportDialog, exportProgress, setExportProgress, exportStatus, setExportStatus, exportError, setExportError } = useUIStore();
  const currentProject = useProjectStore((s) => s.currentProject);
  const [width, setWidth] = useState(1920);
  const [height, setHeight] = useState(1080);
  const [fps, setFps] = useState(30);
  const [format, setFormat] = useState<"mp4" | "webm">("mp4");
  const [bitrate, setBitrate] = useState(0);
  const [exportFilePath, setExportFilePath] = useState<string | null>(null);

  useEffect(() => {
    if (currentProject) {
      setWidth(currentProject.settings.resolution.width);
      setHeight(currentProject.settings.resolution.height);
      setFps(currentProject.settings.fps);
    }
  }, [currentProject]);

  useEffect(() => {
    wsClient.connect();
    const unsub = wsClient.onMessage((msg) => {
      if (msg.type === "export_progress" && msg.progress !== undefined) {
        setExportProgress(msg.progress * 100);
      } else if (msg.type === "export_complete") {
        setExportStatus("completed");
        setExportProgress(100);
        if (msg.file_path) {
          setExportFilePath(msg.file_path);
        }
      } else if (msg.type === "export_error") {
        setExportStatus("error");
        setExportError(msg.error ?? "エクスポートに失敗しました");
      }
    });
    return () => {
      unsub();
    };
  }, [setExportProgress, setExportStatus, setExportError]);

  const handleExport = async () => {
    if (!currentProject) return;
    setExportStatus("exporting");
    setExportProgress(0);
    setExportError(null);
    setExportFilePath(null);
    try {
      // エクスポート前にプロジェクトを保存（最新データを使うため）
      await saveProject(currentProject.id, currentProject);
      await startExport({
        project_id: currentProject.id,
        resolution: { width, height },
        format,
        fps,
        bitrate: bitrate > 0 ? bitrate : undefined,
      });
    } catch (err) {
      setExportStatus("error");
      setExportError(err instanceof Error ? err.message : "エクスポートに失敗しました");
    }
  };

  const handleDownload = () => {
    if (!exportFilePath) return;
    // Extract export ID from file path
    const fileName = exportFilePath.split("/").pop() ?? "";
    const exportId = fileName.split(".")[0];
    if (exportId) {
      const url = getExportDownloadUrl(exportId);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  };

  const handleClose = () => {
    if (exportStatus !== "exporting") {
      setShowExportDialog(false);
      setExportStatus("idle");
      setExportProgress(0);
      setExportError(null);
      setExportFilePath(null);
    }
  };

  return (
    <Dialog open={showExportDialog} onOpenChange={handleClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>エクスポート</DialogTitle>
          <DialogDescription>出力設定を選択してください</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 mt-4">
          {exportStatus === "idle" && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>幅</Label>
                  <Input type="number" value={width} onChange={(e) => setWidth(Number(e.target.value))} />
                </div>
                <div className="space-y-2">
                  <Label>高さ</Label>
                  <Input type="number" value={height} onChange={(e) => setHeight(Number(e.target.value))} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>FPS</Label>
                <Input type="number" value={fps} onChange={(e) => setFps(Number(e.target.value))} />
              </div>
              <div className="space-y-2">
                <Label>ビットレート (kbps, 0=自動)</Label>
                <Input type="number" value={bitrate} onChange={(e) => setBitrate(Number(e.target.value))} placeholder="0" />
              </div>
              <div className="space-y-2">
                <Label>フォーマット</Label>
                <div className="flex gap-2">
                  {(["mp4", "webm"] as const).map((f) => (
                    <Button key={f} variant={format === f ? "default" : "outline"} size="sm" onClick={() => setFormat(f)}>
                      {f.toUpperCase()}
                    </Button>
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={handleClose}>キャンセル</Button>
                <Button onClick={handleExport}>エクスポート開始</Button>
              </div>
            </>
          )}
          {exportStatus === "exporting" && (
            <div className="space-y-4 py-4">
              <p className="text-sm text-center">エクスポート中...</p>
              <Progress value={exportProgress} />
              <p className="text-xs text-center text-muted-foreground">{exportProgress.toFixed(1)}%</p>
            </div>
          )}
          {exportStatus === "completed" && (
            <div className="space-y-4 py-4 text-center">
              <p className="text-sm text-green-400">エクスポート完了!</p>
              <div className="flex justify-center gap-2">
                {exportFilePath && (
                  <Button onClick={handleDownload}>
                    <Download className="w-4 h-4 mr-2" />
                    ダウンロード
                  </Button>
                )}
                <Button variant="outline" onClick={handleClose}>閉じる</Button>
              </div>
            </div>
          )}
          {exportStatus === "error" && (
            <div className="space-y-4 py-4 text-center">
              <p className="text-sm text-destructive">{exportError}</p>
              <div className="flex justify-center gap-2">
                <Button variant="outline" onClick={handleClose}>閉じる</Button>
                <Button onClick={handleExport}>再試行</Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
