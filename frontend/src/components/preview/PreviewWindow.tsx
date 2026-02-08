"use client";

import { useRef, useEffect, useCallback, useState, useMemo } from "react";
import { useTimelineStore, getTotalDuration } from "@/stores/timelineStore";
import { useProjectStore } from "@/stores/projectStore";
import { useMediaStore } from "@/stores/mediaStore";
import { getMediaFileUrl, getMediaPreviewUrl } from "@/lib/api/media";
import { buildEffectStyles } from "@/lib/effectPreview";
import { PlaybackControls } from "./PlaybackControls";
import { Clip, TextOverlay } from "@/types/timeline";
import { Maximize, Minimize, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useUIStore, PreviewQuality } from "@/stores/uiStore";

export function PreviewWindow() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<number>(0);
  const lastClipRef = useRef<string | null>(null);
  const overlayAreaRef = useRef<HTMLDivElement>(null);
  const videoContainerRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [effectPreviewEnabled, setEffectPreviewEnabled] = useState(true);
  const [draggingOverlayId, setDraggingOverlayId] = useState<string | null>(null);
  const [draggingClipId, setDraggingClipId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });

  const currentTime = useTimelineStore((s) => s.currentTime);
  const isPlaying = useTimelineStore((s) => s.isPlaying);
  const setCurrentTime = useTimelineStore((s) => s.setCurrentTime);
  const setIsPlaying = useTimelineStore((s) => s.setIsPlaying);
  const inPoint = useTimelineStore((s) => s.inPoint);
  const outPoint = useTimelineStore((s) => s.outPoint);
  const currentProject = useProjectStore((s) => s.currentProject);
  const updateCurrentProject = useProjectStore((s) => s.updateCurrentProject);
  const mediaItems = useMediaStore((s) => s.mediaItems);
  const previewQuality = useUIStore((s) => s.previewQuality);
  const setPreviewQuality = useUIStore((s) => s.setPreviewQuality);

  const qualityScale: Record<PreviewQuality, number> = {
    low: 0.25,
    medium: 0.5,
    high: 1,
  };
  const qualityLabel: Record<PreviewQuality, string> = {
    low: "1/4",
    medium: "1/2",
    high: "Full",
  };
  const scale = qualityScale[previewQuality];

  const findActiveClip = useCallback(
    (time: number): Clip | null => {
      if (!currentProject) return null;
      for (const track of currentProject.timeline.tracks) {
        if (track.muted) continue;
        const clip = track.clips.find((c) => {
          if (time < c.start || time >= c.end) return false;
          if (!c.media_id) return false;
          const m = mediaItems.find((mi) => mi.id === c.media_id);
          return m && (m.type === "video" || m.type === "image");
        });
        if (clip) return clip;
      }
      return null;
    },
    [currentProject, mediaItems]
  );

  const getMediaUrl = useCallback(
    (mediaId: string): string | null => {
      if (!currentProject) return null;
      const media = mediaItems.find((m) => m.id === mediaId);
      if (!media) return null;
      // 低/中品質の場合はバックエンド生成のプレビュー動画を使用
      if (previewQuality !== "high" && media.type === "video") {
        return getMediaPreviewUrl(media.id, currentProject.id);
      }
      return getMediaFileUrl(media.id, currentProject.id);
    },
    [currentProject, mediaItems, previewQuality]
  );

  const activeClip = useMemo(() => findActiveClip(currentTime), [currentTime, findActiveClip]);

  // 現在の時間に表示すべきテキストオーバーレイを全トラックから収集（clipId付き）
  const activeTextOverlays = useMemo((): { overlay: TextOverlay; clipId: string }[] => {
    if (!currentProject) return [];
    const result: { overlay: TextOverlay; clipId: string }[] = [];
    for (const track of currentProject.timeline.tracks) {
      if (track.muted) continue;
      for (const clip of track.clips) {
        if (currentTime < clip.start || currentTime >= clip.end) continue;
        if (clip.text_overlays && clip.text_overlays.length > 0) {
          for (const overlay of clip.text_overlays) {
            const clipLocal = currentTime - clip.start;
            // start_time/end_timeが両方0ならクリップ全体で表示
            if (overlay.start_time === 0 && overlay.end_time === 0) {
              result.push({ overlay, clipId: clip.id });
            } else if (clipLocal >= overlay.start_time && clipLocal < overlay.end_time) {
              result.push({ overlay, clipId: clip.id });
            }
          }
        }
      }
    }
    return result;
  }, [currentProject, currentTime]);

  // リアルタイムエフェクトスタイルを計算
  const effectStyles = useMemo(() => {
    if (!effectPreviewEnabled || !activeClip) {
      return { filter: "none", transform: "none", clipPath: undefined };
    }
    const clipLocalTime = currentTime - activeClip.start + activeClip.trim_start;
    return buildEffectStyles(
      activeClip.effects ?? [],
      activeClip.keyframes,
      clipLocalTime
    );
  }, [effectPreviewEnabled, activeClip, currentTime]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (!activeClip) {
      video.pause();
      lastClipRef.current = null;
      return;
    }

    const mediaUrl = getMediaUrl(activeClip.media_id);
    if (!mediaUrl) return;

    const clipLocalTime = currentTime - activeClip.start + activeClip.trim_start;

    if (lastClipRef.current !== activeClip.id) {
      video.src = mediaUrl;
      lastClipRef.current = activeClip.id;
      video.currentTime = clipLocalTime;
    } else {
      const diff = Math.abs(video.currentTime - clipLocalTime);
      if (diff > 0.3) {
        video.currentTime = clipLocalTime;
      }
    }
  }, [currentTime, activeClip, getMediaUrl]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (isPlaying) {
      const rate = useTimelineStore.getState().playbackRate;
      video.playbackRate = rate;
      video.play().catch(() => {});

      let lastFrameTime = performance.now();
      const animate = (now: number) => {
        const delta = (now - lastFrameTime) / 1000;
        lastFrameTime = now;

        const totalDuration = currentProject
          ? getTotalDuration(currentProject.timeline.tracks)
          : 0;

        const state = useTimelineStore.getState();
        const newTime = state.currentTime + delta * state.playbackRate;

        // Range playback: respect in/out points
        const effectiveEnd = state.outPoint ?? totalDuration;
        const effectiveStart = state.inPoint ?? 0;

        if (newTime >= effectiveEnd) {
          const { isLooping } = state;
          if (isLooping) {
            setCurrentTime(effectiveStart);
            animationRef.current = requestAnimationFrame(animate);
          } else {
            setCurrentTime(effectiveEnd);
            setIsPlaying(false);
          }
          return;
        }
        setCurrentTime(newTime);
        animationRef.current = requestAnimationFrame(animate);
      };
      animationRef.current = requestAnimationFrame(animate);
    } else {
      video.pause();
      cancelAnimationFrame(animationRef.current);
    }

    return () => {
      cancelAnimationFrame(animationRef.current);
    };
  }, [isPlaying, currentProject, setCurrentTime, setIsPlaying]);

  // テキストオーバーレイの位置更新
  const updateOverlayPosition = useCallback(
    (overlayId: string, clipId: string, x: number, y: number) => {
      updateCurrentProject((p) => {
        for (const track of p.timeline.tracks) {
          const clip = track.clips.find((c) => c.id === clipId);
          if (clip?.text_overlays) {
            const overlay = clip.text_overlays.find((o) => o.id === overlayId);
            if (overlay) {
              overlay.x = x;
              overlay.y = y;
            }
            break;
          }
        }
      });
    },
    [updateCurrentProject]
  );

  // ドラッグ開始
  const handleOverlayMouseDown = useCallback(
    (e: React.MouseEvent, overlayId: string, clipId: string) => {
      e.preventDefault();
      e.stopPropagation();
      const rect = overlayAreaRef.current?.getBoundingClientRect();
      if (!rect) return;
      const item = activeTextOverlays.find((o) => o.overlay.id === overlayId);
      if (!item) return;
      // マウス位置のパーセンテージ
      const mousePercX = ((e.clientX - rect.left) / rect.width) * 100;
      const mousePercY = ((e.clientY - rect.top) / rect.height) * 100;
      // オフセット = マウス位置% - オーバーレイ位置%
      setDragOffset({
        x: mousePercX - item.overlay.x,
        y: mousePercY - item.overlay.y,
      });
      setDraggingOverlayId(overlayId);
      setDraggingClipId(clipId);
    },
    [activeTextOverlays]
  );

  // ドラッグ中のマウス移動とドラッグ終了（windowレベル）
  useEffect(() => {
    if (!draggingOverlayId || !draggingClipId) return;

    const handleMouseMove = (e: MouseEvent) => {
      const rect = overlayAreaRef.current?.getBoundingClientRect();
      if (!rect) return;
      const rawX = ((e.clientX - rect.left) / rect.width) * 100 - dragOffset.x;
      const rawY = ((e.clientY - rect.top) / rect.height) * 100 - dragOffset.y;
      const x = Math.max(0, Math.min(100, rawX));
      const y = Math.max(0, Math.min(100, rawY));
      updateOverlayPosition(draggingOverlayId, draggingClipId, x, y);
    };

    const handleMouseUp = () => {
      setDraggingOverlayId(null);
      setDraggingClipId(null);
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [draggingOverlayId, draggingClipId, dragOffset, updateOverlayPosition]);

  // ビデオコンテナのサイズを追跡
  useEffect(() => {
    const container = videoContainerRef.current;
    if (!container) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerSize({
          width: entry.contentRect.width,
          height: entry.contentRect.height,
        });
      }
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  // 出力解像度の仮想キャンバスをコンテナに収めるスケールとオフセットを算出
  const canvasLayout = useMemo(() => {
    if (!currentProject || containerSize.width === 0 || containerSize.height === 0) {
      return { scale: 1, left: 0, top: 0 };
    }
    const outputW = currentProject.settings.resolution.width;
    const outputH = currentProject.settings.resolution.height;

    const fitScale = Math.min(
      containerSize.width / outputW,
      containerSize.height / outputH
    );

    return {
      scale: fitScale,
      left: (containerSize.width - outputW * fitScale) / 2,
      top: (containerSize.height - outputH * fitScale) / 2,
    };
  }, [currentProject, containerSize]);

  // Fullscreen change listener
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      await containerRef.current.requestFullscreen();
    } else {
      await document.exitFullscreen();
    }
  };

  const outputW = currentProject?.settings.resolution.width ?? 1920;
  const outputH = currentProject?.settings.resolution.height ?? 1080;

  return (
    <div ref={containerRef} className="flex flex-col h-full bg-background">
      <div ref={videoContainerRef} className="flex-1 checkerboard-bg flex items-center justify-center relative overflow-hidden">
        <video
          ref={videoRef}
          className="max-w-full max-h-full transition-[filter] duration-100"
          style={{
            filter: effectStyles.filter,
            transform: effectStyles.transform,
            clipPath: effectStyles.clipPath,
            width: scale < 1 ? `${scale * 100}%` : undefined,
            imageRendering: scale < 1 ? "auto" : undefined,
            visibility: activeClip ? "visible" : "hidden",
          }}
          playsInline
          muted={false}
        />
        {/* テキストオーバーレイ: 出力解像度の仮想キャンバスをscaleで縮小 */}
        <div
          ref={overlayAreaRef}
          className="absolute pointer-events-none"
          style={{
            width: outputW,
            height: outputH,
            transform: `scale(${canvasLayout.scale})`,
            transformOrigin: "top left",
            left: canvasLayout.left,
            top: canvasLayout.top,
          }}
        >
          {activeTextOverlays.map(({ overlay, clipId }) => (
            <div
              key={overlay.id}
              className={`absolute pointer-events-auto select-none ${
                draggingOverlayId === overlay.id ? "cursor-grabbing" : "cursor-grab"
              }`}
              style={{
                left: `${overlay.x}%`,
                top: `${overlay.y}%`,
                transform: "translate(-50%, -50%)",
                fontFamily: overlay.font_family,
                fontSize: `${overlay.font_size}px`,
                color: overlay.color,
                backgroundColor: overlay.bg_color || "transparent",
                fontWeight: overlay.bold ? "bold" : "normal",
                fontStyle: overlay.italic ? "italic" : "normal",
                textAlign: (overlay.alignment as CanvasTextAlign) || "center",
                whiteSpace: "pre-wrap",
                padding: overlay.bg_color ? "2px 6px" : undefined,
                borderRadius: overlay.bg_color ? "2px" : undefined,
                textShadow: !overlay.bg_color ? "1px 1px 2px rgba(0,0,0,0.8)" : undefined,
                outline: draggingOverlayId === overlay.id ? "2px solid #3b82f6" : undefined,
              }}
              onMouseDown={(e) => handleOverlayMouseDown(e, overlay.id, clipId)}
            >
              {overlay.text}
            </div>
          ))}
        </div>
        {/* エフェクトプレビュー状態インジケーター */}
        {effectPreviewEnabled && activeClip?.effects && activeClip.effects.length > 0 && (
          <div className="absolute bottom-2 left-2 bg-black/60 text-white/80 text-[10px] px-1.5 py-0.5 rounded pointer-events-none">
            FX {activeClip.effects.filter((e) => e.enabled).length}
          </div>
        )}
        <div className="absolute top-2 right-2 flex items-center gap-1">
          {/* プレビュー品質セレクター */}
          <button
            className="h-7 px-1.5 text-[10px] font-mono text-white/70 hover:text-white hover:bg-white/20 rounded"
            onClick={() => {
              const order: PreviewQuality[] = ["low", "medium", "high"];
              const idx = order.indexOf(previewQuality);
              setPreviewQuality(order[(idx + 1) % order.length]);
            }}
            title={`プレビュー品質: ${qualityLabel[previewQuality]}`}
          >
            {qualityLabel[previewQuality]}
          </button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-white/70 hover:text-white hover:bg-white/20"
            onClick={() => setEffectPreviewEnabled(!effectPreviewEnabled)}
            title={effectPreviewEnabled ? "エフェクトプレビューOFF" : "エフェクトプレビューON"}
          >
            {effectPreviewEnabled ? (
              <Eye className="w-4 h-4" />
            ) : (
              <EyeOff className="w-4 h-4" />
            )}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-white/70 hover:text-white hover:bg-white/20"
            onClick={toggleFullscreen}
          >
            {isFullscreen ? (
              <Minimize className="w-4 h-4" />
            ) : (
              <Maximize className="w-4 h-4" />
            )}
          </Button>
        </div>
      </div>
      <PlaybackControls />
    </div>
  );
}
