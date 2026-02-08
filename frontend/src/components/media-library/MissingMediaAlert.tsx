"use client";

import { useState, useEffect } from "react";
import { AlertTriangle } from "lucide-react";
import { validateMedia, MissingMediaItem } from "@/lib/api/media";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface Props {
  projectId: string;
}

export function MissingMediaAlert({ projectId }: Props) {
  const [missing, setMissing] = useState<MissingMediaItem[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    validateMedia(projectId)
      .then((res) => {
        if (res.missing && res.missing.length > 0) {
          setMissing(res.missing);
          setOpen(true);
        }
      })
      .catch(() => {});
  }, [projectId]);

  if (missing.length === 0) return null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-yellow-500" />
            メディアが見つかりません
          </DialogTitle>
          <DialogDescription>
            以下のメディアファイルが元の場所に見つかりませんでした。ファイルが移動または削除された可能性があります。
          </DialogDescription>
        </DialogHeader>
        <div className="mt-3 max-h-60 overflow-y-auto space-y-2">
          {missing.map((m) => (
            <div
              key={m.id}
              className="text-xs p-2 border border-yellow-500/30 bg-yellow-500/5 rounded-md"
            >
              <p className="font-medium text-foreground">{m.name}</p>
              <p className="text-muted-foreground mt-0.5 break-all">{m.path}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 flex justify-end">
          <Button variant="secondary" size="sm" onClick={() => setOpen(false)}>
            閉じる
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
