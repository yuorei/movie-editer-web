"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTimelineStore, findClipInTracks } from "@/stores/timelineStore";
import { useProjectStore } from "@/stores/projectStore";
import { TextOverlay } from "@/types/timeline";
import { generateId } from "@/lib/utils";
import { Trash2, Pencil } from "lucide-react";

interface TextEditorProps {
  isTextClip?: boolean;
}

export function TextEditor({ isTextClip = false }: TextEditorProps) {
  const selectedClipId = useTimelineStore((s) => s.selectedClipId);
  const currentProject = useProjectStore((s) => s.currentProject);
  const updateCurrentProject = useProjectStore((s) => s.updateCurrentProject);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [fontFamily, setFontFamily] = useState("Arial");
  const [fontSize, setFontSize] = useState(32);
  const [color, setColor] = useState("#ffffff");
  const [bgColor, setBgColor] = useState("");
  const [posX, setPosX] = useState(50);
  const [posY, setPosY] = useState(50);
  const [bold, setBold] = useState(false);
  const [italic, setItalic] = useState(false);

  // 選択中クリップのtext_overlaysを取得
  const overlays: TextOverlay[] = (() => {
    if (!selectedClipId || !currentProject) return [];
    const result = findClipInTracks(currentProject.timeline.tracks, selectedClipId);
    return result?.clip.text_overlays ?? [];
  })();

  const resetForm = useCallback(() => {
    setEditingId(null);
    setText("");
    setFontFamily("Arial");
    setFontSize(32);
    setColor("#ffffff");
    setBgColor("");
    setPosX(50);
    setPosY(50);
    setBold(false);
    setItalic(false);
  }, []);

  // クリップ切り替え時: テキストクリップなら既存オーバーレイをロード、それ以外はリセット
  useEffect(() => {
    if (isTextClip && overlays.length > 0) {
      loadOverlay(overlays[0]);
    } else {
      resetForm();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedClipId, isTextClip]);

  // ストアの値が外部（ドラッグ等）から変更された場合にローカルstateを同期
  useEffect(() => {
    if (!editingId) return;
    const current = overlays.find((o) => o.id === editingId);
    if (current && (current.x !== posX || current.y !== posY)) {
      setPosX(current.x);
      setPosY(current.y);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [overlays, editingId]);

  const loadOverlay = (overlay: TextOverlay) => {
    setEditingId(overlay.id);
    setText(overlay.text);
    setFontFamily(overlay.font_family);
    setFontSize(overlay.font_size);
    setColor(overlay.color);
    setBgColor(overlay.bg_color || "");
    setPosX(overlay.x);
    setPosY(overlay.y);
    setBold(overlay.bold);
    setItalic(overlay.italic);
  };

  // テキストクリップの場合、フォーム変更を即座にストアに反映
  const saveToStore = useCallback((overrides: Partial<{
    text: string; fontFamily: string; fontSize: number; color: string;
    bgColor: string; posX: number; posY: number; bold: boolean; italic: boolean;
  }>) => {
    if (!isTextClip || !selectedClipId || !editingId) return;
    const overlayData: TextOverlay = {
      id: editingId,
      text: (overrides.text ?? text).trim(),
      font_family: overrides.fontFamily ?? fontFamily,
      font_size: overrides.fontSize ?? fontSize,
      color: overrides.color ?? color,
      bg_color: (overrides.bgColor ?? bgColor) || undefined,
      x: overrides.posX ?? posX,
      y: overrides.posY ?? posY,
      start_time: 0,
      end_time: 0,
      bold: overrides.bold ?? bold,
      italic: overrides.italic ?? italic,
    };
    updateCurrentProject((p) => {
      for (const track of p.timeline.tracks) {
        const clip = track.clips.find((c) => c.id === selectedClipId);
        if (clip && clip.text_overlays) {
          const idx = clip.text_overlays.findIndex((o) => o.id === editingId);
          if (idx !== -1) {
            clip.text_overlays[idx] = overlayData;
          }
          break;
        }
      }
    });
  }, [isTextClip, selectedClipId, editingId, text, fontFamily, fontSize, color, bgColor, posX, posY, bold, italic, updateCurrentProject]);

  // isTextClip用のonChangeハンドラ群
  const handleTextChange = (v: string) => { setText(v); if (isTextClip) saveToStore({ text: v }); };
  const handleFontFamilyChange = (v: string) => { setFontFamily(v); if (isTextClip) saveToStore({ fontFamily: v }); };
  const handleFontSizeChange = (v: number) => { setFontSize(v); if (isTextClip) saveToStore({ fontSize: v }); };
  const handleColorChange = (v: string) => { setColor(v); if (isTextClip) saveToStore({ color: v }); };
  const handleBgColorChange = (v: string) => { setBgColor(v); if (isTextClip) saveToStore({ bgColor: v }); };
  const handlePosXChange = (v: number) => { setPosX(v); if (isTextClip) saveToStore({ posX: v }); };
  const handlePosYChange = (v: number) => { setPosY(v); if (isTextClip) saveToStore({ posY: v }); };
  const handleBoldChange = () => { const next = !bold; setBold(next); if (isTextClip) saveToStore({ bold: next }); };
  const handleItalicChange = () => { const next = !italic; setItalic(next); if (isTextClip) saveToStore({ italic: next }); };

  const handleSave = () => {
    if (!selectedClipId || !text.trim()) return;

    const overlay: TextOverlay = {
      id: editingId || generateId(),
      text: text.trim(),
      font_family: fontFamily,
      font_size: fontSize,
      color,
      bg_color: bgColor || undefined,
      x: posX,
      y: posY,
      start_time: 0,
      end_time: 0,
      bold,
      italic,
    };

    updateCurrentProject((p) => {
      for (const track of p.timeline.tracks) {
        const clip = track.clips.find((c) => c.id === selectedClipId);
        if (clip) {
          if (!clip.text_overlays) clip.text_overlays = [];
          if (editingId) {
            const idx = clip.text_overlays.findIndex((o) => o.id === editingId);
            if (idx !== -1) {
              clip.text_overlays[idx] = overlay;
            }
          } else {
            clip.text_overlays.push(overlay);
          }
          break;
        }
      }
    });

    resetForm();
  };

  const handleDelete = (overlayId: string) => {
    if (!selectedClipId) return;
    updateCurrentProject((p) => {
      for (const track of p.timeline.tracks) {
        const clip = track.clips.find((c) => c.id === selectedClipId);
        if (clip && clip.text_overlays) {
          clip.text_overlays = clip.text_overlays.filter((o) => o.id !== overlayId);
          break;
        }
      }
    });
    if (editingId === overlayId) {
      resetForm();
    }
  };

  if (!selectedClipId) {
    return (
      <div className="p-3">
        <p className="text-xs text-muted-foreground text-center">クリップを選択してください</p>
      </div>
    );
  }

  return (
    <div className="space-y-3 p-3">
      <h3 className="text-sm font-semibold">テキスト / 字幕</h3>

      {/* 既存テキストオーバーレイ一覧（テキストクリップ以外のみ表示） */}
      {!isTextClip && overlays.length > 0 && (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">テキスト一覧</p>
          {overlays.map((overlay) => (
            <div
              key={overlay.id}
              className={`flex items-center gap-1 p-1.5 rounded text-xs border ${
                editingId === overlay.id
                  ? "border-primary bg-primary/10"
                  : "border-border hover:bg-muted/50"
              }`}
            >
              <span className="flex-1 truncate">{overlay.text}</span>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 shrink-0"
                onClick={() => loadOverlay(overlay)}
                title="編集"
              >
                <Pencil className="w-3 h-3" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 shrink-0 text-destructive hover:text-destructive"
                onClick={() => handleDelete(overlay.id)}
                title="削除"
              >
                <Trash2 className="w-3 h-3" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {/* 編集フォーム */}
      <div className="space-y-2">
        <div>
          <Label className="text-xs">テキスト</Label>
          <Input
            value={text}
            onChange={(e) => handleTextChange(e.target.value)}
            placeholder="テキストを入力..."
            className="h-8 text-xs"
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <Label className="text-xs">フォント</Label>
            <select
              value={fontFamily}
              onChange={(e) => handleFontFamilyChange(e.target.value)}
              className="w-full h-8 text-xs border border-border rounded-md px-2 bg-background"
            >
              <option value="Arial">Arial</option>
              <option value="Helvetica">Helvetica</option>
              <option value="Times New Roman">Times New Roman</option>
              <option value="Courier New">Courier New</option>
              <option value="sans-serif">Sans-serif</option>
            </select>
          </div>
          <div>
            <Label className="text-xs">サイズ</Label>
            <Input
              type="number"
              value={fontSize}
              onChange={(e) => handleFontSizeChange(parseInt(e.target.value) || 32)}
              className="h-8 text-xs"
              min={8}
              max={200}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <Label className="text-xs">文字色</Label>
            <input
              type="color"
              value={color}
              onChange={(e) => handleColorChange(e.target.value)}
              className="w-full h-8 rounded border border-border"
            />
          </div>
          <div>
            <Label className="text-xs">背景色</Label>
            <input
              type="color"
              value={bgColor || "#000000"}
              onChange={(e) => handleBgColorChange(e.target.value)}
              className="w-full h-8 rounded border border-border"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <Label className="text-xs">X位置 (%)</Label>
            <Input
              type="number"
              value={posX}
              onChange={(e) => handlePosXChange(parseFloat(e.target.value) || 0)}
              className="h-8 text-xs"
              min={0}
              max={100}
              step={0.1}
            />
            <input
              type="range"
              value={posX}
              onChange={(e) => handlePosXChange(parseFloat(e.target.value))}
              min={0}
              max={100}
              step={0.1}
              className="w-full h-1.5 mt-1"
            />
          </div>
          <div>
            <Label className="text-xs">Y位置 (%)</Label>
            <Input
              type="number"
              value={posY}
              onChange={(e) => handlePosYChange(parseFloat(e.target.value) || 0)}
              className="h-8 text-xs"
              min={0}
              max={100}
              step={0.1}
            />
            <input
              type="range"
              value={posY}
              onChange={(e) => handlePosYChange(parseFloat(e.target.value))}
              min={0}
              max={100}
              step={0.1}
              className="w-full h-1.5 mt-1"
            />
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            variant={bold ? "default" : "outline"}
            size="sm"
            className="h-7 text-xs"
            onClick={handleBoldChange}
          >
            B
          </Button>
          <Button
            variant={italic ? "default" : "outline"}
            size="sm"
            className="h-7 text-xs italic"
            onClick={handleItalicChange}
          >
            I
          </Button>
        </div>
        {!isTextClip && (
          <div className="flex gap-2">
            {editingId && (
              <Button
                variant="outline"
                size="sm"
                className="flex-1 h-7 text-xs"
                onClick={resetForm}
              >
                キャンセル
              </Button>
            )}
            <Button
              size="sm"
              className="flex-1 h-7 text-xs"
              onClick={handleSave}
              disabled={!text.trim()}
            >
              {editingId ? "テキストを更新" : "テキストを追加"}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
