import { useEffect } from "react";
import { useWaveformStore } from "@/stores/waveformStore";
import { MediaType } from "@/types/media";

export function useWaveform(
  mediaId: string | undefined,
  projectId: string,
  mediaType: MediaType | undefined
): number[] | null {
  const waveform = useWaveformStore((s) =>
    mediaId ? s.waveforms[mediaId] : undefined
  );
  const fetchWaveform = useWaveformStore((s) => s.fetchWaveform);

  useEffect(() => {
    if (!mediaId || !projectId || mediaType === "image") return;
    if (!waveform) {
      fetchWaveform(mediaId, projectId);
    }
  }, [mediaId, projectId, mediaType, waveform, fetchWaveform]);

  if (!waveform || waveform.status !== "loaded") return null;
  return waveform.samples;
}
