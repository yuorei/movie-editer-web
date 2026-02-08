"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useTimelineStore, findClipInTracks } from "@/stores/timelineStore";
import { useProjectStore } from "@/stores/projectStore";
import { processEqualizer } from "@/lib/api/process";

const BANDS = [
  { freq: 60, label: "60Hz" },
  { freq: 250, label: "250Hz" },
  { freq: 1000, label: "1kHz" },
  { freq: 4000, label: "4kHz" },
  { freq: 16000, label: "16kHz" },
];

export function Equalizer() {
  const [values, setValues] = useState<number[]>(BANDS.map(() => 0));
  const [applying, setApplying] = useState(false);

  const selectedClipId = useTimelineStore((s) => s.selectedClipId);
  const currentProject = useProjectStore((s) => s.currentProject);
  const updateCurrentProject = useProjectStore((s) => s.updateCurrentProject);

  const clip =
    selectedClipId && currentProject
      ? findClipInTracks(currentProject.timeline.tracks, selectedClipId)?.clip
      : null;

  useEffect(() => {
    if (clip?.eq_bands && clip.eq_bands.length > 0) {
      const newValues = BANDS.map((band) => {
        const found = clip.eq_bands!.find((b) => b.frequency === band.freq);
        return found ? found.gain : 0;
      });
      setValues(newValues);
    } else {
      setValues(BANDS.map(() => 0));
    }
  }, [selectedClipId]);

  const handleChange = (index: number, value: number) => {
    const newValues = [...values];
    newValues[index] = value;
    setValues(newValues);
  };

  const handleApply = async () => {
    if (!selectedClipId || !currentProject) return;
    setApplying(true);
    try {
      const bands = BANDS.map((band, i) => ({
        frequency: band.freq,
        gain: values[i],
      }));

      await processEqualizer({
        project_id: currentProject.id,
        clip_id: selectedClipId,
        bands,
      });

      updateCurrentProject((p) => {
        for (const track of p.timeline.tracks) {
          const c = track.clips.find((c) => c.id === selectedClipId);
          if (c) {
            c.eq_bands = bands;
            break;
          }
        }
      });
    } catch (e) {
      console.error("Failed to apply equalizer:", e);
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold">イコライザー</h3>
      <div className="flex gap-2 items-end justify-center">
        {BANDS.map((band, i) => (
          <div key={band.freq} className="flex flex-col items-center gap-1">
            <span className="text-[10px] font-mono text-muted-foreground">
              {values[i] > 0 ? "+" : ""}{values[i]}dB
            </span>
            <input
              type="range"
              min={-12}
              max={12}
              step={1}
              value={values[i]}
              onChange={(e) => handleChange(i, parseInt(e.target.value))}
              className="h-16 accent-primary"
              style={{ writingMode: "vertical-lr", direction: "rtl" }}
            />
            <span className="text-[10px] text-muted-foreground">{band.label}</span>
          </div>
        ))}
      </div>
      <Button
        size="sm"
        className="w-full h-7 text-xs"
        onClick={handleApply}
        disabled={!selectedClipId || applying}
      >
        {applying ? "適用中..." : "イコライザーを適用"}
      </Button>
    </div>
  );
}
