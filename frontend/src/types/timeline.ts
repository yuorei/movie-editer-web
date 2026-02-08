export type EffectType =
  | "brightness"
  | "contrast"
  | "saturation"
  | "sepia"
  | "monochrome"
  | "crop"
  | "rotate"
  | "chromakey"
  | "blur";

export interface Effect {
  id: string;
  type: EffectType;
  parameters: Record<string, number | string | boolean>;
  enabled: boolean;
}

export type TransitionType =
  | "fade"
  | "dissolve"
  | "wipe_left"
  | "wipe_right"
  | "wipe_up"
  | "wipe_down"
  | "slide_left"
  | "slide_right"
  | "slide_up"
  | "slide_down";

export interface Transition {
  id: string;
  type: TransitionType;
  duration: number;
  clip_a_id: string;
  clip_b_id: string;
}

export interface TextOverlay {
  id: string;
  text: string;
  font_family: string;
  font_size: number;
  color: string;
  bg_color?: string;
  x: number;
  y: number;
  start_time: number;
  end_time: number;
  bold: boolean;
  italic: boolean;
  alignment?: string;
}

export type EasingType = "linear" | "ease_in" | "ease_out" | "ease_in_out";

export interface Keyframe {
  id: string;
  time: number;
  property: string;
  value: number;
  easing: EasingType;
}

export interface EQBand {
  frequency: number;
  gain: number;
}

export interface Mask {
  type: "rectangle" | "ellipse";
  x: number;
  y: number;
  width: number;
  height: number;
  feather: number;
  invert: boolean;
}

export interface PipSettings {
  enabled: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
  opacity: number;
}

export interface Clip {
  id: string;
  media_id: string;
  track_id: string;
  start: number;
  end: number;
  trim_start: number;
  trim_end: number;
  volume: number;
  speed: number;
  fade_in: number;
  fade_out: number;
  effects?: Effect[];
  transitions?: Transition[];
  text_overlays?: TextOverlay[];
  keyframes?: Keyframe[];
  blend_mode?: string;
  eq_bands?: EQBand[];
  noise_removal?: number;
  normalize_level?: number;
  mask?: Mask;
  pip?: PipSettings;
}

export interface Track {
  id: string;
  name: string;
  type?: string;
  clips: Clip[];
  muted: boolean;
  solo: boolean;
}

export interface Timeline {
  tracks: Track[];
}
