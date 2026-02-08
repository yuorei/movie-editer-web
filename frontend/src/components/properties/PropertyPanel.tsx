"use client";

import { useTimelineStore, findClipInTracks } from "@/stores/timelineStore";
import { useProjectStore } from "@/stores/projectStore";
import { useMediaStore } from "@/stores/mediaStore";
import { formatTime } from "@/lib/utils";
import { Slider } from "@/components/ui/slider";
import { VolumeControl } from "@/components/audio/VolumeControl";
import { AudioFade } from "@/components/audio/AudioFade";
import { Equalizer } from "@/components/audio/Equalizer";
import { NoiseRemoval } from "@/components/audio/NoiseRemoval";
import { Normalize } from "@/components/audio/Normalize";
import { EffectPanel } from "@/components/effects/EffectPanel";
import { TextEditor } from "@/components/text/TextEditor";
import { KeyframeEditor } from "@/components/keyframe/KeyframeEditor";
import { ChromaKeyPanel } from "@/components/effects/ChromaKeyPanel";
import { BlendModeSelector } from "@/components/effects/BlendModeSelector";
import { MaskEditor } from "@/components/effects/MaskEditor";
import { PipPanel } from "@/components/effects/PipPanel";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function PropertyPanel() {
  const selectedClipId = useTimelineStore((s) => s.selectedClipId);
  const currentProject = useProjectStore((s) => s.currentProject);
  const updateCurrentProject = useProjectStore((s) => s.updateCurrentProject);
  const mediaItems = useMediaStore((s) => s.mediaItems);

  const result = selectedClipId && currentProject
    ? findClipInTracks(currentProject.timeline.tracks, selectedClipId)
    : null;
  const clip = result?.clip ?? null;
  const track = result && currentProject
    ? currentProject.timeline.tracks[result.trackIndex]
    : null;
  const isTextClip = clip ? !clip.media_id && (clip.text_overlays?.length ?? 0) > 0 : false;
  const media = clip && clip.media_id ? mediaItems.find((m) => m.id === clip.media_id) : null;

  const updateClipField = (field: string, value: number) => {
    if (!selectedClipId) return;
    updateCurrentProject((p) => {
      for (const track of p.timeline.tracks) {
        const c = track.clips.find((c) => c.id === selectedClipId);
        if (c) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (c as any)[field] = value;
          break;
        }
      }
    });
  };

  return (
    <div className="flex flex-col h-full">
      <div className="p-3 border-b border-border">
        <h2 className="text-sm font-semibold">プロパティ</h2>
      </div>
      <div className="flex-1 overflow-y-auto p-3">
        {clip && isTextClip ? (
          <div className="space-y-4">
            {/* Basic Info */}
            <div className="space-y-2 text-sm">
              <div>
                <p className="text-muted-foreground text-xs">クリップ名</p>
                <p>テキストクリップ</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">タイプ</p>
                <p>テキスト</p>
              </div>
            </div>

            {/* Time Controls */}
            <div className="space-y-2 border-t border-border pt-3">
              <h3 className="text-xs font-semibold text-muted-foreground">タイミング</h3>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label className="text-xs">開始</Label>
                  <Input
                    type="number"
                    value={clip.start.toFixed(2)}
                    onChange={(e) => updateClipField("start", parseFloat(e.target.value) || 0)}
                    className="h-7 text-xs font-mono"
                    step={0.1}
                  />
                </div>
                <div>
                  <Label className="text-xs">終了</Label>
                  <Input
                    type="number"
                    value={clip.end.toFixed(2)}
                    onChange={(e) => updateClipField("end", parseFloat(e.target.value) || 0)}
                    className="h-7 text-xs font-mono"
                    step={0.1}
                  />
                </div>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">長さ</p>
                <p className="font-mono text-sm">{formatTime(clip.end - clip.start)}</p>
              </div>
            </div>

            {/* Text Editor */}
            <div className="border-t border-border pt-3">
              <TextEditor isTextClip />
            </div>
          </div>
        ) : clip && media ? (
          <div className="space-y-4">
            {/* Basic Info */}
            <div className="space-y-2 text-sm">
              <div>
                <p className="text-muted-foreground text-xs">クリップ名</p>
                <p>{media.name}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">タイプ</p>
                <p>{media.type}</p>
              </div>
            </div>

            {/* Time Controls */}
            <div className="space-y-2 border-t border-border pt-3">
              <h3 className="text-xs font-semibold text-muted-foreground">タイミング</h3>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label className="text-xs">開始</Label>
                  <Input
                    type="number"
                    value={clip.start.toFixed(2)}
                    onChange={(e) => updateClipField("start", parseFloat(e.target.value) || 0)}
                    className="h-7 text-xs font-mono"
                    step={0.1}
                  />
                </div>
                <div>
                  <Label className="text-xs">終了</Label>
                  <Input
                    type="number"
                    value={clip.end.toFixed(2)}
                    onChange={(e) => updateClipField("end", parseFloat(e.target.value) || 0)}
                    className="h-7 text-xs font-mono"
                    step={0.1}
                  />
                </div>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">長さ</p>
                <p className="font-mono text-sm">{formatTime(clip.end - clip.start)}</p>
              </div>
            </div>

            {/* Speed */}
            <div className="border-t border-border pt-3">
              <Slider
                label="速度"
                min={0.25}
                max={4}
                step={0.25}
                value={clip.speed ?? 1}
                onChange={(v) => updateClipField("speed", v)}
              />
            </div>

            {/* Audio */}
            <div className="space-y-2 border-t border-border pt-3">
              <h3 className="text-xs font-semibold text-muted-foreground">オーディオ</h3>
              <VolumeControl />
              <AudioFade />
            </div>

            {/* Audio Advanced */}
            <div className="space-y-2 border-t border-border pt-3">
              <h3 className="text-xs font-semibold text-muted-foreground">オーディオ詳細</h3>
              <Equalizer />
              <NoiseRemoval />
              <Normalize />
            </div>

            {/* Effects */}
            <div className="border-t border-border pt-3">
              <EffectPanel />
            </div>

            {/* Text */}
            <div className="border-t border-border pt-3">
              <TextEditor />
            </div>

            {/* Keyframes */}
            <div className="border-t border-border pt-3">
              <KeyframeEditor />
            </div>

            {/* Chroma Key */}
            <div className="border-t border-border pt-3">
              <ChromaKeyPanel />
            </div>

            {/* Blend Mode */}
            <div className="border-t border-border pt-3">
              <BlendModeSelector />
            </div>

            {/* Mask */}
            <div className="border-t border-border pt-3">
              <MaskEditor />
            </div>

            {/* Picture-in-Picture */}
            <div className="border-t border-border pt-3">
              <PipPanel />
            </div>

            {/* Resolution */}
            {media.resolution && (
              <div className="border-t border-border pt-3">
                <p className="text-muted-foreground text-xs">解像度</p>
                <p className="text-sm">{media.resolution.width}x{media.resolution.height}</p>
              </div>
            )}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground text-center mt-8">
            クリップを選択してください
          </p>
        )}
      </div>
    </div>
  );
}
